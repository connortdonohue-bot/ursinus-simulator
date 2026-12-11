#!/usr/bin/env python3
"""Ursinus-specific clean-up of data/ursinus.json, run after fetch_campus.py.

  python3 tools/ursinus_names.py            # reads and rewrites data/ursinus.json

1. Names: many Ursinus buildings are named in OSM only by a point (node) placed on the footprint, not on the
   footprint itself (Ritter, the dorms, the IDC...). This sends one Overpass query for named nodes on campus and
   copies each name onto the unnamed footprint that contains it.
2. Campus flag: every building inside the "Ursinus College" outline gets "c": 1, so the renderer can give campus
   buildings the brick and stone look and leave the town in painted clapboard.
3. Small fixes from data/ursinus-fixes.json (hand-kept; each entry says if it is a guess).

Standard library only, generic User-Agent.
"""
import json, os, sys, time, urllib.parse, urllib.request

HERE = os.path.dirname(os.path.abspath(__file__))
DATA = os.path.join(HERE, '..', 'data', 'ursinus.json')
FIXES = os.path.join(HERE, '..', 'data', 'ursinus-fixes.json')
OVERPASS = 'https://overpass-api.de/api/interpreter'


def inside(rings, x, z):
    c = False
    for r in rings:
        n = len(r) // 2
        for i in range(n):
            x1, z1, x2, z2 = r[2 * i], r[2 * i + 1], r[2 * ((i + 1) % n)], r[2 * ((i + 1) % n) + 1]
            if (z1 > z) != (z2 > z) and x < (x2 - x1) * (z - z1) / (z2 - z1) + x1: c = not c
    return c


def main():
    d = json.load(open(DATA))
    lat0, lon0 = d['center']
    kx, kz = 111320.0 * __import__('math').cos(__import__('math').radians(lat0)), 110574.0
    proj = lambda lat, lon: ((lon - lon0) * kx, -(lat - lat0) * kz)

    # 1. names from nodes (within ~900 m of the centre: campus plus Main Street)
    s, n = lat0 - 900 / kz, lat0 + 900 / kz
    w, e = lon0 - 900 / kx, lon0 + 900 / kx
    q = f'[out:json][timeout:90][bbox:{s},{w},{n},{e}];node["name"];out;'
    cache = os.path.join(HERE, '..', 'data', 'ursinus-nodes.json')
    nodes = json.load(open(cache)) if os.path.exists(cache) else None
    for attempt in range(0 if nodes is not None else 6):
        try:
            req = urllib.request.Request(OVERPASS, data=urllib.parse.urlencode({'data': q}).encode(), headers={'User-Agent': 'campus-toolkit/1.0'})
            nodes = json.loads(urllib.request.urlopen(req, timeout=120).read())['elements']
            json.dump(nodes, open(cache, 'w'))
            break
        except Exception as ex:
            if attempt == 5: raise
            print(f'  Overpass busy ({ex}); retrying in 20 s', file=sys.stderr); time.sleep(20)
    named = 0
    for nd in nodes:
        t = nd.get('tags', {})
        if t.get('highway') or t.get('place') or t.get('railway'): continue
        x, z = proj(nd['lat'], nd['lon'])
        for b in d['buildings']:
            if not b.get('name') and inside(b['rings'], x, z):
                b['name'] = t['name']; named += 1; break

    # 2. campus flag
    campus = [a for a in d['areas'] if a.get('name') == 'Ursinus College']
    flagged = 0
    for b in d['buildings']:
        r = b['rings'][0]
        cx = sum(r[0::2]) / (len(r) // 2); cz = sum(r[1::2]) / (len(r) // 2)
        if any(inside(a['rings'], cx, cz) for a in campus): b['c'] = 1; flagged += 1
        else: b.pop('c', None)

    # 3. hand fixes
    fixed = 0
    if os.path.exists(FIXES):
        fx = json.load(open(FIXES)).get('buildings', {})
        for b in d['buildings']:
            f = fx.get(b['id']) or fx.get(b['id'].split('p')[0])
            if f:
                b.update({k: v for k, v in f.items() if not k.startswith('_')}); fixed += 1

    json.dump(d, open(DATA, 'w'), separators=(',', ':'))
    print(f'named {named} footprints from nodes, {flagged} campus buildings, {fixed} hand fixes')


if __name__ == '__main__':
    main()
