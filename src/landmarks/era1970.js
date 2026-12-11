// landmarks/era1970.js: Thomas Hall (1970), Corson Hall (1970) and Sprankle Hall.
//
// The tour has no exterior views of these three, so they are modelled from the 2024 LiDAR (tools/lidar_frame.py) and
// the OSM footprints. Thomas and Corson were built the same year as Myrin Library and share its look here: coursed
// blue-grey, brown and rust rubble stone, cream concrete pilasters and spandrels, slit windows, and flat roofs with a
// metal coping. Sprankle Hall is a two-storey brick block under a gabled roof (the LiDAR shows the ridge). All three
// are guesses in their details: window rhythm, entrances, and Sprankle's front side.
import { MAT, makeKit } from './kit.js';

const STONE = '#857563', CREAM = '#ddd4c2', GLASS_F = '#2c3236', DARK = '#2d2f31', COPING = '#9da1a3', ROOF = '#8f9194';

// a flat-roofed stone block with cream pilaster bays on its long faces and slit windows on its ends
function block1970(k, [u0, v0, u1, v1], h, { bays = ['v0', 'v1'], slits = ['u0', 'u1'], floors = 3 } = {}) {
  const { box, windows } = k, FL = (h - 1) / floors;
  box(u0, v0, u1, v1, -1.6, h, STONE, MAT.coursed, 0, { top: ROOF, topMat: MAT.plain });
  box(u0 - 0.15, v0 - 0.15, u1 + 0.15, v1 + 0.15, h - 0.4, h + 0.08, COPING, MAT.metal, 2);
  for (const side of bays) {
    const along = side[0] === 'v', a0 = along ? u0 : v0, a1 = along ? u1 : v1, fixed = { u0, u1, v0, v1 }[side], s = side.endsWith('0') ? -1 : 1;
    const n = Math.floor((a1 - a0 - 2) / 4.2), off = (a1 - a0 - n * 4.2) / 2;
    for (let i = 0; i < n; i++) {
      const t = a0 + off + i * 4.2, pil = (t0, t1, d) => along
        ? box(t0, Math.min(fixed, fixed + s * d), t1, Math.max(fixed, fixed + s * d), 0, h - 0.4, CREAM, MAT.concrete)
        : box(Math.min(fixed, fixed + s * d), t0, Math.max(fixed, fixed + s * d), t1, 0, h - 0.4, CREAM, MAT.concrete);
      pil(t, t + 0.45, 0.3);
      if (i % 2 === 0) {
        pil(t + 0.45, t + 4.2, 0.025);
        for (let f = 0; f < floors; f++) windows([u0, v0, u1, v1], side, t + 0.8, t + 3.9, 0.9 + f * FL, FL * 0.55, 0.95, 1.55, { frame: DARK, glass: GLASS_F, sill: false });
      } else for (let f = 0; f < floors; f++) windows([u0, v0, u1, v1], side, t + 1.4, t + 3.3, 1.2 + f * FL, FL * 0.42, 0.3, 0.95, { frame: '#6d665e', glass: '#24282b', sill: false });
      if (i === n - 1) pil(t + 4.2, t + 4.65, 0.3);
    }
  }
  for (const side of slits) {
    const along = side[0] === 'v', a0 = along ? u0 : v0, a1 = along ? u1 : v1;
    for (let f = 0; f < floors; f++) windows([u0, v0, u1, v1], side, a0 + 1.5, a1 - 1.5, 1.2 + f * FL, FL * 0.42, 0.3, 1.5, { frame: '#6d665e', glass: '#24282b', sill: false });
  }
}
// a flat canopy and glass doors on one face of a rect, centred at t
function entry(k, [u0, v0, u1, v1], side, t, w = 3.2) {
  const { box } = k, fixed = { u0, u1, v0, v1 }[side], s = side.endsWith('0') ? -1 : 1, onV = side[0] === 'v';
  const B = (a0, a1, d0, d1, y0, y1, hex, mat, p = 0) => onV
    ? box(a0, Math.min(fixed + s * d0, fixed + s * d1), a1, Math.max(fixed + s * d0, fixed + s * d1), y0, y1, hex, mat, p)
    : box(Math.min(fixed + s * d0, fixed + s * d1), a0, Math.max(fixed + s * d0, fixed + s * d1), a1, y0, y1, hex, mat, p);
  B(t - w / 2, t + w / 2, 0, 0.12, 0, 2.8, DARK, MAT.plain);
  B(t - w / 2 + 0.1, t + w / 2 - 0.1, 0.1, 0.16, 0.05, 2.7, GLASS_F, MAT.glass, 0.8);
  B(t - w / 2 - 1, t + w / 2 + 1, 0, 2.6, 3.2, 3.55, CREAM, MAT.concrete);
  B(t - w / 2 - 1.2, t + w / 2 + 1.2, 0, 3.6, -0.6, 0.15, '#c9c4ba', MAT.concrete);
}

export function thomas(ctx) {
  const k = makeKit(ctx, { origin: [-191.0, -116.5], angle: 0.5586 });
  // LiDAR: flat roofs at 11-12 m over u -12..10, v -28..26, a 13 m stair/penthouse core near u 0
  const A = [-6.8, -26.9, 5.8, -12], B = [-10.5, -12, 10.3, 3.5], C = [-8.4, 3.5, 11, 24];
  block1970(k, A, 10.8, { bays: ['u0', 'u1'], slits: ['v0'] });
  block1970(k, B, 11.4, { bays: ['u0'], slits: [] });
  block1970(k, C, 11.6, { bays: ['u0', 'u1'], slits: ['v1'] });
  k.box(-2.5, -4, 3, 10, 11.4, 13.4, '#a8a39a', MAT.ashlar, 0, { top: ROOF, topMat: MAT.plain });       // penthouse
  entry(k, B, 'u0', -4); entry(k, C, 'v1', 1.3);
  return k.mesh();
}

export function corson(ctx) {
  const k = makeKit(ctx, { origin: [108.0, 54.1], angle: 0.4404 });
  // LiDAR: three flat-roofed blocks, 9-10 m (west), 11-12 m (middle and east), 12-14 m (north tower)
  k.prism([[-8.5, -3.8], [-7.6, -19.1], [4.7, -17.4], [5.0, -6.7], [15.4, -6.2], [15.4, 13.1], [4.0, 13.1], [3.0, 21.3], [-8.5, 20.7], [-8.3, 9.1], [-6.1, 9.5], [-7.0, 6.7], [-9.6, 5.7], [-9.4, -1.0], [-5.4, -1.4], [-5.9, -3.5]],
    -1.6, 8.8, STONE, MAT.coursed, 0, { top: ROOF, topMat: MAT.plain });
  block1970(k, [-7.6, -19.1, 4.7, -6.7], 11.2, { bays: ['u0', 'u1'], slits: ['v0'] });
  block1970(k, [5.0, -6.2, 15.4, 13.1], 12, { bays: ['u1'], slits: ['v0', 'v1'] });
  block1970(k, [-8.5, 9.1, 3.0, 20.7], 12.6, { bays: ['u0'], slits: ['v1'] });
  block1970(k, [-9.4, -1.0, -5.4, 5.7], 9.2, { bays: [], slits: ['u0'], floors: 2 });
  entry(k, [-9.4, -1.0, -5.4, 5.7], 'u0', 2.3, 3.6);
  return k.mesh();
}

export function sprankle(ctx) {
  const k = makeKit(ctx, { origin: [162.2, 66.7], angle: 0.7255 });
  const { box, gable, windows } = k, R = [-11.3, -4.3, 11.0, 4.6], BRICK = '#8a4a3a', TRIM = '#efece4';
  box(R[0], R[1], R[2], R[3], -1.6, 6.0, BRICK, MAT.brick, 0, { top: '#555', topMat: MAT.plain });
  box(R[0] - 0.1, R[1] - 0.1, R[2] + 0.1, R[3] + 0.1, 5.7, 6.0, TRIM, MAT.plain);
  gable(R[0], R[1], R[2], R[3], 6.0, 9.2, 'u', '#4c4f54', MAT.shingle, 0.45, [BRICK, MAT.brick]);
  for (const s of ['v0', 'v1']) for (const y of [0.9, 3.6]) windows(R, s, R[0] + 0.8, R[2] - 0.8, y, 1.6, 1.0, 2.5, { frame: TRIM, glass: GLASS_F, mullion: 0.5 });
  for (const s of ['u0', 'u1']) for (const y of [0.9, 3.6, 6.6]) windows(R, s, R[1] + 1.2, R[3] - 1.2, y, y > 6 ? 1.0 : 1.6, 1.0, 3, { frame: TRIM, glass: GLASS_F, mullion: 0.5 });
  // front door (south-east long side, a guess) with a small gabled portico and steps
  box(-0.8, R[3], 0.8, R[3] + 0.1, 0, 2.4, '#6b1d24', MAT.wood);
  box(-1.4, R[3], 1.4, R[3] + 1.8, -0.6, 0.3, '#c9c4ba', MAT.concrete);
  for (const u of [-1.2, 1.2]) box(u - 0.1, R[3] + 1.5, u + 0.1, R[3] + 1.7, 0.3, 2.8, TRIM, MAT.plain);
  gable(-1.5, R[3], 1.5, R[3] + 1.9, 2.8, 3.6, 'v', '#4c4f54', MAT.shingle, 0.15, [TRIM, MAT.plain]);
  for (const u of [-9, 9]) box(u - 0.5, -0.4, u + 0.5, 0.5, 8, 10.2, BRICK, MAT.brick);                 // chimneys
  return k.mesh();
}
