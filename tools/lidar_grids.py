#!/usr/bin/env python3
"""Step 1 of the LiDAR pass: read the PA_17County_2024 tiles and write raster grids in the game's local frame.

  .venv/bin/python tools/lidar_grids.py ~/ursinus-lidar        # writes ~/ursinus-lidar/grids.npz

Survey facts (checked): LAS 1.4, EPSG:6565 (NAD83(2011) / PA South, US survey feet) + NAVD88 heights in US survey
feet; classes 1 (unclassified), 2 (ground), 7 and 18 (noise). There is no building or vegetation class, so
everything above ground is class 1 and later steps tell roofs from trees by how flat and dense the returns are.

Grids, 1 m cells over the data's bbox (x east, z south, origin Bomberger, y = metres above sea level):
  gmin   lowest ground (class 2) return per cell, NaN where none
  smax   highest class 1/2 return per cell
  smin   lowest class 1 return per cell (with smax: vertical spread, roofs are thin and trees are not)
  n1     number of class 1 returns per cell
Code is ours (Python, MIT like the rest); the method follows the campus toolkit README's advice.
"""
import glob, json, math, os, sys
import numpy as np, laspy
from pyproj import Transformer

FT = 0.3048006096012192
HERE = os.path.dirname(os.path.abspath(__file__))
data = json.load(open(os.path.join(HERE, '..', 'data', 'ursinus.json')))
LAT0, LON0 = data['center']
KX, KZ = 111320.0 * math.cos(math.radians(LAT0)), 110574.0
t = data['terrain']
X0, Z0 = t['x0'], t['z0']
W = int(round(t['dx'] * (t['nx'] - 1))); D = int(round(t['dz'] * (t['nz'] - 1)))
tr = Transformer.from_crs('EPSG:6565', 'EPSG:4326', always_xy=True)

gmin = np.full((D, W), np.inf, np.float32); smax = np.full((D, W), -np.inf, np.float32)
smin = np.full((D, W), np.inf, np.float32); n1 = np.zeros((D, W), np.uint16)

files = sorted(glob.glob(os.path.join(os.path.expanduser(sys.argv[1] if len(sys.argv) > 1 else '~/ursinus-lidar'), '*.laz')))
for k, f in enumerate(files):
    with laspy.open(f) as fh:
        for pts in fh.chunk_iterator(3_000_000):
            c = np.asarray(pts.classification)
            keep = (c == 1) | (c == 2)
            if not keep.any(): continue
            lon, lat = tr.transform(np.asarray(pts.x)[keep], np.asarray(pts.y)[keep])
            x = (lon - LON0) * KX; z = -(lat - LAT0) * KZ; y = (np.asarray(pts.z)[keep] * FT).astype(np.float32)
            cl = c[keep]
            i = np.floor(x - X0).astype(np.int64); j = np.floor(z - Z0).astype(np.int64)
            ok = (i >= 0) & (i < W) & (j >= 0) & (j < D)
            i, j, y, cl = i[ok], j[ok], y[ok], cl[ok]
            idx = j * W + i
            np.maximum.at(smax.ravel(), idx, y)
            g = cl == 2
            np.minimum.at(gmin.ravel(), idx[g], y[g])
            u = ~g
            np.minimum.at(smin.ravel(), idx[u], y[u])
            np.add.at(n1.ravel(), idx[u], 1)
    print(f'{k + 1}/{len(files)} {os.path.basename(f)}', flush=True)

for a in (gmin, smax, smin): a[~np.isfinite(a)] = np.nan
out = os.path.join(os.path.dirname(files[0]), 'grids.npz')
np.savez_compressed(out, gmin=gmin, smax=smax, smin=smin, n1=n1, x0=X0, z0=Z0)
print('wrote', out, gmin.shape, 'ground cover', float(np.isfinite(gmin).mean()))
