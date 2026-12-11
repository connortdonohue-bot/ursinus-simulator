#!/usr/bin/env python3
"""Look at the LiDAR around one building, to model it by hand.

  .venv/bin/python tools/lidar_peek.py <building id> [margin m] [out.png]

Writes a PNG of height above ground (1 m cells, 8 px each, hillshaded, footprint in red, 10 m grid in white, north
up, +x right) and prints the footprint, the box and a coarse height table, all in the game's local metres.
"""
import json, math, os, sys
import numpy as np
from scipy import ndimage as ndi
from PIL import Image, ImageDraw

HERE = os.path.dirname(os.path.abspath(__file__))
bid = sys.argv[1]; M = float(sys.argv[2]) if len(sys.argv) > 2 else 15
out = sys.argv[3] if len(sys.argv) > 3 else f'/tmp/peek-{bid}.png'
g = np.load(os.path.expanduser('~/ursinus-lidar/grids.npz'))
gmin, smax = g['gmin'], g['smax']; X0, Z0 = float(g['x0']), float(g['z0'])
d = json.load(open(os.path.join(HERE, '..', 'data', 'ursinus.json')))
b = next(b for b in d['buildings'] if b.get('id') == bid)
xs = [x for r in b['rings'] for x in r[0::2]]; zs = [z for r in b['rings'] for z in r[1::2]]
x0, x1, z0, z1 = min(xs) - M, max(xs) + M, min(zs) - M, max(zs) + M
i0, i1, j0, j1 = int(x0 - X0), int(x1 - X0), int(z0 - Z0), int(z1 - Z0)
have = np.isfinite(gmin)
idx = ndi.distance_transform_edt(~have, return_distances=False, return_indices=True)
dtm = ndi.gaussian_filter(ndi.median_filter(gmin[tuple(idx)], 3), 1.0)
win = (slice(j0, j1), slice(i0, i1))
top = np.where(np.isfinite(smax[win]), smax[win], dtm[win]); hag = np.clip(top - dtm[win], 0, 40)
gz, gx = np.gradient(top); shade = np.clip(0.75 + 0.5 * (gx - gz) / 1.5, 0.3, 1.2)
v = np.clip(hag / max(8, hag.max()), 0, 1)
rgb = np.stack([v * 255, (0.25 + 0.75 * v) * 200, (1 - v) * 120 + 60], -1) * shade[..., None]
S = 8; img = Image.fromarray(np.clip(rgb, 0, 255).astype(np.uint8)).resize(((i1 - i0) * S, (j1 - j0) * S), Image.NEAREST)
dr = ImageDraw.Draw(img)
P = lambda x, z: ((x - X0 - i0) * S, (z - Z0 - j0) * S)
for gxl in range(int(math.ceil(x0 / 10)) * 10, int(x1), 10): dr.line([P(gxl, z0), P(gxl, z1)], fill=(255, 255, 255), width=1); dr.text(P(gxl + 0.3, z0 + 0.3), str(gxl), fill=(255, 255, 255))
for gzl in range(int(math.ceil(z0 / 10)) * 10, int(z1), 10): dr.line([P(x0, gzl), P(x1, gzl)], fill=(255, 255, 255), width=1); dr.text(P(x0 + 0.3, gzl + 0.3), str(gzl), fill=(255, 255, 255))
for r in b['rings']:
    pts = [P(r[k], r[k + 1]) for k in range(0, len(r), 2)]; dr.line(pts + [pts[0]], fill=(255, 0, 0), width=2)
img.save(out)
print(bid, b.get('name'), 'h', b.get('h'), 'box', [round(v) for v in (x0 + M, z0 + M, x1 - M, z1 - M)])
print('rings', [[round(v, 1) for v in r] for r in b['rings']])
print('height table (5 m cells, rows = z from', round(z0), ')')
for jj in range(0, j1 - j0, 5):
    print(f'{z0 + jj:7.0f} ' + ' '.join(f'{hag[jj:jj + 5, ii:ii + 5].max():3.0f}' for ii in range(0, i1 - i0, 5)))
print(out)
