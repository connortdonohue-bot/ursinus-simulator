#!/usr/bin/env python3
"""Step 2 of the LiDAR pass: use ~/ursinus-lidar/grids.npz (from lidar_grids.py) to improve data/ursinus.json.

  .venv/bin/python tools/lidar_apply.py ~/ursinus-lidar/grids.npz

1. Terrain: a bare-earth model from the ground returns (lowest per 1 m cell, gaps filled from the nearest ground,
   lightly smoothed), resampled to a 4 m grid and re-zeroed so Bomberger's origin is y = 0. Replaces the 90 m
   Open-Meteo grid.
2. Heights and roofs: for each OSM footprint, the height above ground (HAG) of the top returns inside it (shrunk
   1 m). Roof top = 97th percentile, eave = 15th percentile of roof cells. A roof with more than ~1.8 m between
   eave and top is pitched; it is gabled if the ends of the long axis stand as tall as the ridge, else hipped.
3. Missing buildings: patches of "roof-like" cells (HAG > 2.5 m, dense returns, thin vertical spread) of 40 m2 or
   more that no OSM footprint covers. Leaf-off trees scatter their returns over many metres, roofs do not. Each
   patch is traced to an outline and simplified. Ids are "L<n>".
4. Trees: local maxima of the canopy (non-roof cells above 5 m), at least ~4 m apart, within 1,100 m of the origin.
   Written as data.ltrees = [x, z, height, ...].
"""
import json, math, os, sys
import numpy as np
from scipy import ndimage as ndi

HERE = os.path.dirname(os.path.abspath(__file__))
DATA = os.path.join(HERE, '..', 'data', 'ursinus.json')
SRC = os.path.join(HERE, '..', 'data', 'ursinus-osm.json')  # the OSM-only data (fetch_campus.py + ursinus_names.py)
g = np.load(os.path.expanduser(sys.argv[1] if len(sys.argv) > 1 else '~/ursinus-lidar/grids.npz'))
gmin, smax, smin, n1 = g['gmin'], g['smax'], g['smin'], g['n1'].astype(np.int32)
X0, Z0 = float(g['x0']), float(g['z0'])
D, W = gmin.shape
d = json.load(open(SRC))

# ---- 1. bare-earth terrain
have = np.isfinite(gmin)
idx = ndi.distance_transform_edt(~have, return_distances=False, return_indices=True)
dtm = gmin[tuple(idx)]
dtm = ndi.median_filter(dtm, 3)
dtm = ndi.gaussian_filter(dtm, 1.0)
cx, cz = int(-X0), int(-Z0)
y0 = float(dtm[cz, cx])
STEP = 4
ter = dtm[::STEP, ::STEP] - y0
d['terrain'] = {'x0': X0, 'z0': Z0, 'dx': STEP, 'dz': STEP, 'nx': ter.shape[1], 'nz': ter.shape[0],
                'h': [round(float(v), 2) for v in ter.ravel()]}
print(f'terrain {ter.shape[1]}x{ter.shape[0]} at {STEP} m, origin ground {y0:.1f} m ASL, relief {ter.min():.1f}..{ter.max():.1f}')

# ---- height above ground and roof-like cells
top = np.where(np.isfinite(smax), smax, dtm)
hag = top - dtm
spread = np.where(np.isfinite(smin), top - smin, 99)
roofish = (hag > 2.5) & (n1 >= 4) & (spread < 1.5)
roofish = ndi.binary_opening(roofish, iterations=1)
# roof slope: pitched roofs slope everywhere, flat roofs (even multi-level ones) are level between their steps
sm = ndi.median_filter(top, 3)
gz, gx = np.gradient(sm)
slope = np.hypot(gx, gz)


def raster(rings):
    """Boolean mask of cells whose centres fall inside the polygon (even-odd over all rings) and its bbox offset."""
    xs = [x for r in rings for x in r[0::2]]; zs = [z for r in rings for z in r[1::2]]
    i0 = max(0, int(math.floor(min(xs) - X0))); i1 = min(W, int(math.ceil(max(xs) - X0)) + 1)
    j0 = max(0, int(math.floor(min(zs) - Z0))); j1 = min(D, int(math.ceil(max(zs) - Z0)) + 1)
    if i1 <= i0 or j1 <= j0: return None, 0, 0
    px = X0 + np.arange(i0, i1) + 0.5; pz = Z0 + np.arange(j0, j1) + 0.5
    PX, PZ = np.meshgrid(px, pz)
    m = np.zeros(PX.shape, bool)
    for r in rings:
        n = len(r) // 2
        for k in range(n):
            ax, az, bx, bz = r[2 * k], r[2 * k + 1], r[2 * ((k + 1) % n)], r[2 * ((k + 1) % n) + 1]
            if az == bz: continue
            c = ((az > PZ) != (bz > PZ)) & (PX < (bx - ax) * (PZ - az) / (bz - az) + ax)
            m ^= c
    return m, i0, j0


def obb(r):
    pts = list(zip(r[0::2], r[1::2])); best = None
    for k in range(len(pts)):
        (ax, az), (bx, bz) = pts[k], pts[(k + 1) % len(pts)]
        L = math.hypot(bx - ax, bz - az)
        if L < 0.5: continue
        ux, uz = (bx - ax) / L, (bz - az) / L
        s = [p[0] * ux + p[1] * uz for p in pts]; t = [-p[0] * uz + p[1] * ux for p in pts]
        A = (max(s) - min(s)) * (max(t) - min(t))
        if not best or A < best[0]: best = (A, ux, uz, (max(s) + min(s)) / 2, (max(t) + min(t)) / 2, max(s) - min(s), max(t) - min(t))
    A, ux, uz, sc, tc, L, Wd = best
    if Wd > L: ux, uz, L, Wd = -uz, ux, Wd, L; sc, tc = tc, -sc  # long axis first (re-expressed below)
    return ux, uz, L, Wd

# ---- 2. heights and roof shapes for OSM footprints
covered = np.zeros((D, W), bool)
changed = pitched = 0
parts = []  # (mask, i0, j0, height, parent) of upper roof levels, traced after the trace() helper exists
for b in d['buildings']:
    m, i0, j0 = raster(b['rings'])
    if m is None or not m.any(): continue
    covered[j0:j0 + m.shape[0], i0:i0 + m.shape[1]] |= ndi.binary_dilation(m, iterations=2)
    core = ndi.binary_erosion(m, iterations=1)
    if core.sum() < 6: core = m
    h = hag[j0:j0 + m.shape[0], i0:i0 + m.shape[1]][core]
    rf = roofish[j0:j0 + m.shape[0], i0:i0 + m.shape[1]][core]
    if rf.sum() < max(5, 0.3 * core.sum()): continue          # no clear roof under it (demolished, or trees)
    hr = h[rf]
    topv = float(np.percentile(hr, 97)); eave = float(np.percentile(hr, 15))
    if topv < 2.5: continue
    b['h'] = round(topv, 1); b['lidar'] = 1; changed += 1
    b.pop('roof', None); b.pop('eave', None)
    rise = topv - eave
    sl = slope[j0:j0 + m.shape[0], i0:i0 + m.shape[1]][core][rf]
    sloped = float(np.median(sl)) > 0.22
    if not sloped and rise > 3.0:
        # flat roofs at two levels: the low part covers the footprint, the high part becomes its own block
        lo_h = float(np.percentile(hr, 25)); cut = lo_h + 2.5
        hi = np.zeros_like(m); hi[core] = (h > cut) & rf
        hi = ndi.binary_opening(hi, iterations=1)
        lab2, n2 = ndi.label(hi)
        b['h'] = round(float(np.median(hr[hr <= cut])) if (hr <= cut).any() else lo_h, 1)
        for q in range(1, n2 + 1):
            comp = lab2 == q
            if comp.sum() < 30: continue
            parts.append((comp, i0, j0, float(np.percentile(hag[j0:j0 + m.shape[0], i0:i0 + m.shape[1]][comp], 90)), b))
        continue
    if not sloped and rise > 1.8:
        b['h'] = round(float(np.percentile(hr, 80)), 1)
    if sloped and rise > 1.8 and eave > 2.2:
        # gable or hip: how tall are the two ends of the long axis, compared with the ridge?
        r = b['rings'][0]; ux, uz, L, Wd = obb(r)
        cxb, czb = sum(r[0::2]) / (len(r) // 2), sum(r[1::2]) / (len(r) // 2)
        jj, ii = np.nonzero(core)
        px = X0 + i0 + ii + 0.5 - cxb; pz = Z0 + j0 + jj + 0.5 - czb
        s = px * ux + pz * uz; t = -px * uz + pz * ux
        span = max(1e-3, s.max() - s.min())
        ends = (np.abs(t) < Wd * 0.2) & ((s - s.min() < span * 0.12) | (s.max() - s < span * 0.12))
        endh = float(np.median(h[ends])) if ends.sum() >= 3 else eave
        b['roof'] = 'gabled' if endh > eave + 0.65 * rise else 'hipped'
        b['eave'] = round(eave, 1); pitched += 1
print(f'heights from LiDAR for {changed} of {len(d["buildings"])} footprints; {pitched} pitched roofs')

# ---- 3. missing buildings
def trace(mask):
    """Outer boundary of a binary mask along cell edges, as a list of corner points (cell units)."""
    m = np.pad(mask, 1)
    edges = {}
    H, Wm = m.shape
    ys, xs = np.nonzero(m)
    for y, x in zip(ys, xs):  # counter-clockwise edges with the solid on the left (x right, y down => clockwise on screen)
        if not m[y - 1, x]: edges[(x, y)] = (x + 1, y)
        if not m[y, x + 1]: edges[(x + 1, y)] = (x + 1, y + 1)
        if not m[y + 1, x]: edges[(x + 1, y + 1)] = (x, y + 1)
        if not m[y, x - 1]: edges[(x, y + 1)] = (x, y)
    loops = []
    while edges:
        start, nxt = edges.popitem(); loop = [start]
        cur = nxt
        while cur != start and cur in edges:
            loop.append(cur); cur = edges.pop(cur)
        loops.append(loop)
    best = max(loops, key=len)
    return [(x - 1, y - 1) for x, y in best]

def dp(pts, eps):
    if len(pts) < 3: return pts
    a, b = np.array(pts[0], float), np.array(pts[-1], float)
    ab = b - a; L = np.hypot(*ab) or 1
    dists = [abs(ab[0] * (p[1] - a[1]) - ab[1] * (p[0] - a[0])) / L for p in pts[1:-1]]
    k = int(np.argmax(dists)) + 1
    if dists[k - 1] > eps: return dp(pts[:k + 1], eps)[:-1] + dp(pts[k:], eps)
    return [pts[0], pts[-1]]

def simplify_ring(pts, eps):
    k = max(range(len(pts)), key=lambda i: (pts[i][0] - pts[0][0]) ** 2 + (pts[i][1] - pts[0][1]) ** 2)
    a = dp(pts[:k + 1], eps); b = dp(pts[k:] + [pts[0]], eps)
    return a[:-1] + b[:-1]

for q, (comp, i0, j0, hq, parent) in enumerate(parts):
    ring = simplify_ring(trace(comp), 1.0)
    if len(ring) < 4: continue
    xy = [(X0 + i0 + x, Z0 + j0 + y) for x, y in ring]
    a2 = sum(xy[i][0] * xy[(i + 1) % len(xy)][1] - xy[(i + 1) % len(xy)][0] * xy[i][1] for i in range(len(xy)))
    if a2 < 0: xy.reverse()
    nb = {'id': f'{parent["id"]}p{q}', 'h': round(hq, 1), 'rings': [[round(c, 1) for p in xy for c in p]], 'lidar': 1, 'part': 1}
    for k in ('name', 'c', 'st', 'kind'):
        if k in parent: nb[k] = parent[k]
    d['buildings'].append(nb)
print(f'{len(parts)} upper roof levels split into parts')

lab, n = ndi.label(roofish & ~covered)
added = 0
for k, sl in enumerate(ndi.find_objects(lab), start=1):
    comp = lab[sl] == k
    area = int(comp.sum())
    if area < 40: continue
    comp = ndi.binary_closing(np.pad(comp, 2), iterations=2)[2:-2, 2:-2]
    comp = ndi.binary_fill_holes(comp)
    j0, i0 = sl[0].start, sl[1].start
    hh = hag[sl][comp]
    if np.percentile(hh, 50) < 3.0: continue
    pts = trace(comp)
    ring = simplify_ring(pts, 1.2)
    if len(ring) < 4: continue
    # cell corners -> local metres; make it counter-clockwise in x/z the way fetch_campus.py orients outer rings
    xy = [(X0 + i0 + x, Z0 + j0 + y) for x, y in ring]
    a2 = sum(xy[i][0] * xy[(i + 1) % len(xy)][1] - xy[(i + 1) % len(xy)][0] * xy[i][1] for i in range(len(xy)))
    if a2 < 0: xy.reverse()
    topv = float(np.percentile(hh, 97)); eave = float(np.percentile(hh, 15))
    nb = {'id': f'L{k}', 'h': round(topv, 1), 'rings': [[round(c, 1) for p in xy for c in p]], 'lidar': 1, 'traced': 1}
    if topv - eave > 1.8 and eave > 2.2: nb['roof'] = 'hipped'; nb['eave'] = round(eave, 1)
    d['buildings'].append(nb); added += 1
print(f'added {added} buildings traced from LiDAR (no OSM footprint)')

# ---- 4. trees
tree = (hag > 5) & ~roofish & ~ndi.binary_dilation(covered | roofish, iterations=2)
chm = ndi.gaussian_filter(np.where(tree, hag, 0), 1.5)
peaks = (chm == ndi.maximum_filter(chm, size=9)) & (chm > 5)
jj, ii = np.nonzero(peaks)
xs = X0 + ii + 0.5; zs = Z0 + jj + 0.5
near = np.hypot(xs, zs) < 1100
lt = []
for x, z, j, i in zip(xs[near], zs[near], jj[near], ii[near]):
    lt += [round(float(x), 1), round(float(z), 1), round(float(min(30, hag[j, i])), 1)]
d['ltrees'] = lt
print(f'{len(lt) // 3} trees from the canopy within 1.1 km')
d['credits'] = [c for c in d['credits'] if 'Open-Meteo' not in c] + ['LiDAR: USGS 3DEP PA_17County_2024 via PASDA (public domain)']
json.dump(d, open(DATA, 'w'), separators=(',', ':'))
print('wrote', DATA, os.path.getsize(DATA) // 1024, 'KB')
