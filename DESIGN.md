# Ursinus Simulator: v1 design notes

A walkable 3D Ursinus College campus in the browser. Built on the MIT-licensed campus toolkit from
stanford-simulator-main/toolkit (see LICENSE). No Stanford game code, data, shaders or UI were copied.

## Run it

```sh
cd ~/ursinus-simulator
python3 tools/serve.py 5390
# open http://127.0.0.1:5390/
```

Desktop: click to look, WASD to walk, Shift to run, Space to jump. Phone: left thumb walks (push far to run),
right thumb looks, plus Run and Jump buttons. URL options: `?spawn=x,z`, `?yaw=radians`, `?nostart`.

## v2 (2026-12-11): LiDAR and the campus tour

- Terrain, building heights, roof shapes and tree positions now come from the 2024 USGS 3DEP LiDAR
  (PA_17County_2024, about 12 points per m2). Tiles live outside the repo in ~/ursinus-lidar (1.4 GB).
- About 1,500 buildings with no OSM outline were traced from the LiDAR roofs (ids `L<n>`), including the
  North/Richter/New Hall group and the IDC and Thomas block. Which traced block is which hall is a guess.
- Multi-level flat roofs are split into parts (ids `<osm id>p<n>`), e.g. the Kaleidoscope's 24 m fly tower.
- Materials per building were checked against the official interactive tour (massinteract.com/ursinus-college):
  brown fieldstone (BPS, the Quad, Ritter), tan stone (Myrin, Pfahler), light grey stone (Bomberger), dark slate
  (Schellhase), glass and white panels (Wismer), red brick (Olin, Reimert, North/Richter/New). Tour photos were
  used only as reference; none are copied into the game.
- Bomberger rebuilt: tower at the west corner (LiDAR top 28.6 m), steep south front gable, round turret.

Rebuild order: `fetch_campus.py` → `ursinus_names.py` → copy to `data/ursinus-osm.json` →
`.venv/bin/python tools/lidar_grids.py ~/ursinus-lidar` → `.venv/bin/python tools/lidar_apply.py` →
`ursinus_names.py` again (applies data/ursinus-fixes.json).

## Rebuild the map data

```sh
python3 tools/fetch_campus.py --name ursinus --center 40.1919928,-75.4570794 --radius 1500
python3 tools/ursinus_names.py
```

Origin is the centroid of Bomberger Hall's OSM footprint (way 244903357). The box is 3 km square. Local metres:
+x east, +z south. `ursinus_names.py` copies names from OSM points onto unnamed footprints, flags buildings
inside the Ursinus College outline as campus (`"c": 1`), and applies `data/ursinus-fixes.json`.

## What is in v1

| Piece | Where | Status |
|---|---|---|
| 770 buildings, 1,022 paths, fields and woods from OSM | data/ursinus.json | real data |
| Terrain | Open-Meteo 90 m DEM | coarse; LiDAR upgrade is next |
| Brick campus, stone Myrin/Berman/Kaleidoscope, marble Bomberger | src/look.js, data/ursinus-fixes.json | colours are guesses |
| Main Street houses: painted colours, gable roofs | src/buildings.js | colour mix is a guess |
| Bomberger Hall landmark with orange-tile tower | src/landmarks/bomberger.js | blocked in, not from photos |
| LOVE statue | src/props.js | position from OSM; look is a guess |
| Bear statue | src/props.js | position, size and pose are guesses |
| Spawn at Schellhase Commons, facing north | src/main.js | real footprint |
| Campus shade trees | src/trees.js | density is a guess |
| Title screen, place banners, minimap, touch controls | index.html, src/touch.js, src/minimap.js | brand colours and fonts |

## Guesses to check (most important first)

1. Bomberger's tower: which corner, size (7.5 m square, about 34 m to the tip) and the roof form.
2. Wall colours: brick `#9a4a37`, stone `#8f8676`, marble `#7f8a8c`, Main Street house mix.
3. Building heights: most come from the toolkit's guess by type and size, not from LiDAR.
4. Bear statue location and pose; LOVE statue colours.
5. Tree density on campus lawns.

## Known gaps in OpenStreetMap

No footprints or names for New Hall, the Innovation and Discovery Center, Thomas Hall or Richter-North Hall
(its name point sits outside any footprint). Beardwood/Paisley/Stauffer share one footprint, as do Brodbeck,
Curtis and Wilkinson. The "Ace Bailey Tennis Courts" footprint looks like an indoor building.

## Licences and brand

- Code: MIT (toolkit). Map data: © OpenStreetMap contributors, ODbL. Elevation: Open-Meteo, CC BY 4.0.
- Fonts: Anton (Google Fonts, OFL). Oak Sans is copied from the brand kit into fonts/; check its web licence
  before publishing.
- No Ursinus logo or seal is used. Check with College Communications before publishing anything official.
- three.js loads from unpkg at a pinned version; vendor it into the repo before shipping to GitHub Pages.

## Next steps

1. LiDAR terrain, building heights and trees (data-guide/collegeville-data-guide.md).
2. Model the priority landmarks from photos: Schellhase, Olin, Wismer, Kaleidoscope, the athletic fields.
3. Draw missing footprints (New Hall, IDC, Thomas).
4. Vendor three.js, then publish to GitHub Pages (only after Connor says go).

## v3 (detail and movement)
- Walk 6 m/s, sprint 11 (Shift), bike 17 (B key or Bike button). Camera 4 m behind, FOV 58 (72 on phones).
- Places menu (P key or button) jumps to any named campus building.
- Facade shader: per-building wall material (brick coursing, fieldstone, ashlar, clapboard, curtain wall, stucco), arched stone windows with mullions and sills, shutters on houses, doors with canopies and steps, slate/shingle roof courses, chimneys and rooftop units. Detail fades with distance.
- Frame time about 3.6 ms on the Mac.
