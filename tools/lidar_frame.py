#!/usr/bin/env python3
"""Print a building's footprint and LiDAR heights in its own frame, to model it by hand (src/landmarks/).

  .venv/bin/python tools/lidar_frame.py <building id> [cell m] [margin m]

The frame: origin at the footprint's bbox centre, u along the longest edge's direction (angle printed, radians, of
u in world x/z), v = u rotated +90 degrees (world: x = ox + u cos a - v sin a, z = oz + u sin a + v cos a).
Heights are above the ground (max per cell), in metres.
"""
import json, math, os, sys
import numpy as np
from scipy import ndimage as ndi
HERE = os.path.dirname(os.path.abspath(__file__))
bid = sys.argv[1]; C = float(sys.argv[2]) if len(sys.argv) > 2 else 2; M = float(sys.argv[3]) if len(sys.argv) > 3 else 6
g = np.load(os.path.expanduser('~/ursinus-lidar/grids.npz'))
gmin, smax = g['gmin'], g['smax']; X0, Z0 = float(g['x0']), float(g['z0'])
d = json.load(open(os.path.join(HERE, '..', 'data', 'ursinus.json')))
bs = [b for b in d['buildings'] if b.get('id') == bid or b.get('id', '').startswith(bid + 'p')]
r = bs[0]['rings'][0]; pts = list(zip(r[0::2], r[1::2]))
best = max(((math.hypot(b[0] - a[0], b[1] - a[1]), math.atan2(b[1] - a[1], b[0] - a[0])) for a, b in zip(pts, pts[1:] + pts[:1])))
a = best[1] % (math.pi / 2)
if len(sys.argv) > 4: a = float(sys.argv[4])
allp = [(x, z) for b in bs for rr in b['rings'] for x, z in zip(rr[0::2], rr[1::2])]
ox = (min(p[0] for p in allp) + max(p[0] for p in allp)) / 2; oz = (min(p[1] for p in allp) + max(p[1] for p in allp)) / 2
ca, sa = math.cos(a), math.sin(a)
loc = lambda x, z: ((x - ox) * ca + (z - oz) * sa, -(x - ox) * sa + (z - oz) * ca)
print(f'{bid} origin ({ox:.1f}, {oz:.1f}) angle {a:.4f} rad ({math.degrees(a):.1f} deg)')
for b in bs:
    print(b['id'], b.get('name'), 'h', b.get('h'), 'base?', b.get('roof'))
    for rr in b['rings']: print('  ', ' '.join(f'({u:.1f},{v:.1f})' for u, v in (loc(x, z) for x, z in zip(rr[0::2], rr[1::2]))))
have = np.isfinite(gmin)
idx = ndi.distance_transform_edt(~have, return_distances=False, return_indices=True)
dtm = ndi.gaussian_filter(ndi.median_filter(gmin[tuple(idx)], 3), 1.0)
top = np.where(np.isfinite(smax), smax, dtm); hag = top - dtm
L = [loc(x, z) for x, z in allp]
u0, u1 = min(p[0] for p in L) - M, max(p[0] for p in L) + M; v0, v1 = min(p[1] for p in L) - M, max(p[1] for p in L) + M
print(f'u {u0:.0f}..{u1:.0f}, v {v0:.0f}..{v1:.0f}; rows v, columns u every {C} m')
us = np.arange(u0, u1, C)
print('      ' + ''.join(f'{u:4.0f}' for u in us))
for v in np.arange(v0, v1, C):
    row = []
    for u in us:
        vals = []
        for du in np.linspace(0, C, 3, endpoint=False):
            for dv in np.linspace(0, C, 3, endpoint=False):
                x = ox + (u + du) * ca - (v + dv) * sa; z = oz + (u + du) * sa + (v + dv) * ca
                i, j = int(x - X0), int(z - Z0); vals.append(hag[j, i])
        row.append(max(vals))
    print(f'{v:5.0f} ' + ''.join(f'{h:4.0f}' if h > 1.5 else '   .' for h in row))
print('ground at origin', round(float(dtm[int(oz - Z0), int(ox - X0)]), 2))
