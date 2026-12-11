// landmarks/schellhase.js: Schellhase Commons (opened 2023), the student centre east of Bomberger.
//
// Sources: the 2024 LiDAR (tools/lidar_frame.py w1255050687: a one-storey wing of about 5 m on the north-east, a
// two-storey main block of 8-9 m with an 11 m clerestory box, a two-storey south-west wing, and an entrance plaza cut
// into the north-west side facing Bomberger) and the official virtual tour's plaza panorama: horizontal cedar
// siding, a dark grey metal fascia with a deep pale soffit, full-height glass on the upper floor, a fieldstone tower,
// a maroon panel with a big gold "U" over the glass entry, white "SCHELLHASE COMMONS" letters on the cedar, a roof
// terrace with dark metal pergola fins, and a paved plaza with red and grey bands. Layout of the faces within the
// plaza is from the photos, positions to the metre are a guess.
import { MAT, makeKit, collideRects } from './kit.js';

const CEDAR = '#a4683f', FASCIA = '#3b3f44', SOFFIT = '#c9ccce', GLASS_F = '#2f3439', STONE = '#7d7a76', MAROON = '#6e1a2b', PAVE = '#b9a894', BAND_R = '#8a4a3c', BAND_G = '#7d7f80', DARK = '#2b2e33';

export default function schellhase(ctx) {
  const { building } = ctx;
  const k = makeKit(ctx, { origin: [79.2, 116.3], angle: 0.6252 });
  const { box, quad, windows, sign, cyl } = k;

  // A two-storey modern block: cedar ground floor with big windows, glass upper floor, dark fascia with a soffit.
  function block2(u0, v0, u1, v1, H, faces) {
    box(u0, v0, u1, v1, -1.5, 0.45, STONE, MAT.fieldstone, 0, { skip: ['b', 't'] });   // stone base course
    box(u0, v0, u1, v1, 0.45, 4.3, CEDAR, MAT.wood, 0, { skip: ['b', 't'] });          // ground floor in cedar
    box(u0 + 0.05, v0 + 0.05, u1 - 0.05, v1 - 0.05, 4.3, H - 1.3, GLASS_F, MAT.glass, 1.6, { skip: ['b', 't'] }); // glass upper floor
    box(u0 - 0.15, v0 - 0.15, u1 + 0.15, v1 + 0.15, 4.25, 4.55, FASCIA, MAT.metal, 0, { skip: ['b'] }); // floor band
    box(u0 - 1.1, v0 - 1.1, u1 + 1.1, v1 + 1.1, H - 1.3, H, FASCIA, MAT.metal, 1.5, { top: '#55585c', topMat: MAT.plain }); // fascia
    quad([u0 - 1.1, H - 1.31, v0 - 1.1], [u1 + 1.1, H - 1.31, v0 - 1.1], [u1 + 1.1, H - 1.31, v1 + 1.1], [u0 - 1.1, H - 1.31, v1 + 1.1], SOFFIT, MAT.plain); // soffit
    const rect = [u0, v0, u1, v1];
    for (const [side, t0, t1] of faces) windows(rect, side, t0, t1, 0.9, 2.8, 2.6, 3.4, { frame: DARK, mullion: 1.3, sill: false });
  }

  // ---- main block (two storeys, 8.5-9 m) and the south-west wing
  block2(-3, -24.7, 15.7, 20.1, 9, [['u1', -23, 18], ['v0', 0, 14], ['v1', 0, 14]]);
  block2(-17.8, 7, -3, 24, 8.6, [['v1', -16, -4], ['u0', 9, 22]]);
  box(3, -16, 9, -8, 9, 11.2, FASCIA, MAT.metal, 0.6);                       // clerestory box on the roof
  box(3.1, -15.9, 8.9, -8.1, 9.3, 10.9, GLASS_F, MAT.glass, 1.0, { skip: ['b', 't'] });
  for (const [u, v] of [[10, 0], [12, -18], [6, 14]]) box(u, v, u + 2.5, v + 1.6, 9, 10.2, '#8d9093', MAT.metal, 0.4); // rooftop units

  // ---- one-storey north-east wing with the roof terrace and its pergola
  box(-14.5, -23.3, -3, -8.7, -1.5, 0.4, STONE, MAT.fieldstone, 0, { skip: ['b', 't'] });
  box(-14.5, -23.3, -3, -8.7, 0.4, 4.0, CEDAR, MAT.wood, 0, { skip: ['b', 't'] });
  box(-15.9, -24.7, -3, -7.3, 4.0, 5.2, FASCIA, MAT.metal, 1.5, { top: '#66696c', topMat: MAT.plain });
  quad([-15.9, 3.99, -24.7], [-3, 3.99, -24.7], [-3, 3.99, -7.3], [-15.9, 3.99, -7.3], SOFFIT, MAT.plain);
  windows([-14.5, -23.3, -3, -8.7], 'u0', -22, -10, 0.8, 2.7, 2.4, 3.0, { frame: DARK, mullion: 1.2, sill: false });
  windows([-14.5, -23.3, -3, -8.7], 'v0', -13, -4, 0.8, 2.7, 2.4, 3.0, { frame: DARK, mullion: 1.2, sill: false });
  box(-9.2, -8.75, -7.2, -8.55, 0, 2.7, GLASS_F, MAT.glass, 1.0);           // glass door on the plaza side
  box(-10, -8.6, -6.4, -6.6, 2.9, 3.15, DARK, MAT.metal);                    // its cantilevered canopy
  for (let i = 0; i < 9; i++) { const v = -21.5 + i * 1.5; box(-14, v, -4, v + 0.18, 6.6, 7.0, DARK, MAT.metal); } // pergola fins
  for (const [u, v] of [[-13.8, -21.8], [-13.8, -9.6], [-4.4, -21.8], [-4.4, -9.6]]) box(u, v, u + 0.2, v + 0.2, 5.2, 6.6, DARK, MAT.metal);
  box(-14.6, -22.1, -13.6, -9.5, 5.2, 6.2, '#9aa0a3', MAT.glass, 0); // glass guard rail
  // the main block's terrace door (upper floor, onto the pergola)
  box(-3.3, -20, -3.0, -11, 5.2, 7.5, GLASS_F, MAT.glass, 1.5);

  // ---- the plaza face: fieldstone tower, maroon "U" panel, glass entry vestibule
  box(-5.6, 2.6, -1.2, 7.2, -1.5, 10.2, STONE, MAT.fieldstone, 0, { top: '#6c6a67', topMat: MAT.plain });
  box(-3.3, -7.6, -3.0, -2.4, 4.5, 9, MAROON, MAT.metal, 2.6);              // maroon panel, upper floor
  box(-3.25, -7.6, -3.0, -2.4, 0.45, 4.3, MAROON, MAT.metal, 2.6);
  sign('U', -3.1, 4.6, -5.0, 'u0', 4.6, 5.6, { color: '#fcb034', font: "'Anton', Impact, sans-serif", out: 0.15, tall: true, size: 1.0 });
  box(-6.2, -2.2, -3, 2.4, 0, 4.4, GLASS_F, MAT.glass, 1.15, { top: FASCIA, topMat: MAT.metal });   // vestibule
  box(-6.6, -2.6, -3, 2.8, 4.4, 4.9, FASCIA, MAT.metal);
  box(-6.25, -0.9, -6.15, 0.9, 0, 2.5, '#20252a', MAT.plain);               // its doors (dark frames)
  box(-6.3, -0.85, -6.2, -0.05, 0.05, 2.45, GLASS_F, MAT.glass, 0);
  box(-6.3, 0.05, -6.2, 0.85, 0.05, 2.45, GLASS_F, MAT.glass, 0);

  // ---- lettering on the cedar (both sides of the plaza) and on the main block's street side
  sign('SCHELLHASE COMMONS', -10.5, 2.4, 7, 'v0', 10.5, 1.15, { font: "'Josefin Sans', 'Oak Sans', 'Futura', 'Century Gothic', sans-serif", weight: '600' });
  sign('SCHELLHASE COMMONS', 15.7, 2.4, -2, 'u1', 11, 1.2, { font: "'Josefin Sans', 'Oak Sans', 'Futura', 'Century Gothic', sans-serif", weight: '600' });

  // ---- low canopy along the south-west end (LiDAR: about 4 m over v 23-27)
  box(-2, 21, 16, 27, 3.7, 4.0, FASCIA, MAT.metal, 1.0, { top: '#5c5f63', topMat: MAT.plain });
  for (const u of [-1.5, 5.5, 12.5]) box(u, 26.4, u + 0.25, 26.65, 0, 3.7, DARK, MAT.metal);

  // ---- the plaza: pavers with red and grey bands, stone planter walls, lamp posts with disc heads
  box(-24, -8.6, -3, 6.9, -0.6, 0.12, PAVE, MAT.paving, 0, { skip: ['b'] });
  for (const [a, col] of [[-12.2, BAND_R], [-12.9, BAND_G], [-13.6, BAND_R]]) quad([a, 0.14, -8.6], [a + 0.5, 0.14, -8.6], [a + 0.5, 0.14, 6.9], [a, 0.14, 6.9], col, MAT.paving);
  box(-17, -8.6, -15.6, -3, 0, 0.9, STONE, MAT.fieldstone, 0, { top: '#9a948c', topMat: MAT.plain });
  box(-17, 2.5, -15.6, 6.9, 0, 0.9, STONE, MAT.fieldstone, 0, { top: '#9a948c', topMat: MAT.plain });
  for (const [u, v] of [[-19, -6], [-19, 5], [-22, -0.5]]) { cyl(u, v, 0.09, 0, 5.2, DARK, MAT.metal, 6); cyl(u, v, 0.45, 5.2, 5.32, '#4a4d52', MAT.metal, 12); }

  // collision: the three solid blocks (the plaza and the terrace stay walkable)
  collideRects(building, k, [[-3, -24.7, 15.7, 20.1], [-17.8, 7, -3, 24], [-14.5, -23.3, -3, -8.7], [-5.6, 2.6, -3, 7], [-6.2, -2.2, -3, 2.4]]);
  return k.mesh();
}
