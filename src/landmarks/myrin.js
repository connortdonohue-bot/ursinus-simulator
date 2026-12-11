// landmarks/myrin.js: Myrin Library (1970).
//
// Sources: the 2024 LiDAR (tools/lidar_frame.py w244908911: a flat-roofed block of about 13 m, with projecting
// central bays front and back; the higher returns around it are trees) and the tour's library panoramas: coursed
// rubble stone in blue-grey, brown and rust, cream concrete pilasters framing narrow window bays on the projecting
// bays, solid stone side wings with rows of slit windows, a metal coping, a curved cantilevered concrete canopy on one
// thick column over the entrance, "MYRIN LIBRARY" on one dark plaque, and broad concrete steps and terraces.
// The entrance is on the north-east face (v0), as Connor confirmed; the old south-west placement was wrong.
import { MAT, makeKit } from './kit.js';

const STONE = '#857563', CREAM = '#ddd4c2', GLASS_F = '#2c3236', DARK = '#2d2f31', COPING = '#9da1a3', CONC = '#cfcabf';

export default function myrin(ctx) {
  const k = makeKit(ctx, { origin: [-32.5, -55.0], angle: 0.4815 });
  const { box, windows, sign, cyl, quad } = k;
  const H = 13.0, FL = 4.3;
  const MAIN = [-20.6, -15.0, 21.3, 14.7], BAY = [-11.5, -17.8, 12.4, 17.2];

  box(MAIN[0], MAIN[1], MAIN[2], MAIN[3], -1.5, H, STONE, MAT.coursed, 0, { top: '#8f9194', topMat: MAT.plain });
  box(BAY[0], BAY[1], BAY[2], BAY[3], -1.5, H + 0.3, STONE, MAT.coursed, 0, { top: '#8f9194', topMat: MAT.plain });
  box(MAIN[0] - 0.15, MAIN[1] - 0.15, MAIN[2] + 0.15, MAIN[3] + 0.15, H - 0.35, H + 0.05, COPING, MAT.metal, 2);
  box(BAY[0] - 0.15, BAY[1] - 0.15, BAY[2] + 0.15, BAY[3] + 0.15, H - 0.05, H + 0.4, COPING, MAT.metal, 2);
  box(-3, -4, 4, 3, H, H + 2.4, '#a8a39a', MAT.ashlar, 0, { top: '#8f9194', topMat: MAT.plain });    // penthouse
  box(6, -9, 7.4, -7.6, H, H + 3.2, STONE, MAT.coursed);                                               // chimney

  // projecting bays, both long faces: cream pilasters framing narrow window bays, stone panels between
  for (const side of ['v0', 'v1']) {
    const v = side === 'v0' ? BAY[1] : BAY[3], s = side === 'v0' ? -1 : 1;
    for (let i = 0; i < 4; i++) {
      const u0 = BAY[0] + 0.6 + i * 6.0;
      for (const du of [0, 2.2]) box(u0 + du, Math.min(v, v + s * 0.35), u0 + du + 0.5, Math.max(v, v + s * 0.35), 0, H - 0.05, CREAM, MAT.concrete);
      box(u0 + 0.5, Math.min(v, v + s * 0.12), u0 + 2.2, Math.max(v, v + s * 0.12), 0.3, H - 0.4, CREAM, MAT.concrete);  // spandrel field
      for (let f = 0; f < 3; f++) windows([u0 + 0.5, BAY[1] - 0.12, u0 + 2.2, BAY[3] + 0.12], side, u0 + 0.5, u0 + 2.2, f * FL + 0.9, 2.3, 1.15, 1.7, { frame: DARK, glass: GLASS_F, sill: false });
    }
  }
  // side wings and ends: rows of slit windows in the stone
  const slits = (rect, side, t0, t1) => { for (let f = 0; f < 3; f++) windows(rect, side, t0, t1, f * FL + 1.4, 1.7, 0.28, 1.45, { frame: '#6d665e', glass: '#24282b', sill: false }); };
  slits(MAIN, 'v0', -20, -12.2); slits(MAIN, 'v0', 13.2, 20.6); slits(MAIN, 'v1', -20, -12.2); slits(MAIN, 'v1', 13.2, 20.6);
  slits(MAIN, 'u0', -14, 14); slits(MAIN, 'u1', -14, 14);

  // the entrance (north-east face, v = -17.8, per Connor): doors, the curved canopy on its column, the plaque, steps
  // and terraces. Built with v mirrored: m(v) puts what was at +v on the far face.
  const m = v => -v - 0.6, mb = (u0, v0, u1, v1, ...r) => box(u0, Math.min(m(v0), m(v1)), u1, Math.max(m(v0), m(v1)), ...r);
  mb(-9.6, 17.2, -6.8, 17.35, 0, 2.7, DARK, MAT.plain);
  mb(-9.45, 17.3, -8.25, 17.42, 0.05, 2.6, GLASS_F, MAT.glass, 0); mb(-8.15, 17.3, -6.95, 17.42, 0.05, 2.6, GLASS_F, MAT.glass, 0);
  const cv = [], N = 10; // canopy outline: straight back edge, a curved front edge, thin at the tips
  for (let i = 0; i <= N; i++) { const t = i / N, u = -11.6 + t * 10.6; cv.push([u, 17.2 + 2.2 + 0.9 * Math.sin(t * Math.PI)]); }
  for (let i = 0; i < N; i++) {
    const [ua, va] = cv[i], [ub, vb] = cv[i + 1];
    quad([ua, 3.9, m(17.2)], [ub, 3.9, m(17.2)], [ub, 3.9, m(vb)], [ua, 3.9, m(va)], CREAM, MAT.concrete);
    quad([ua, 3.55, m(17.2)], [ub, 3.55, m(17.2)], [ub, 3.7, m(vb)], [ua, 3.7, m(va)], CREAM, MAT.concrete);
    quad([ua, 3.7, m(va)], [ub, 3.7, m(vb)], [ub, 3.9, m(vb)], [ua, 3.9, m(va)], CREAM, MAT.concrete);
  }
  cyl(-2.4, m(19.2), 0.45, 0, 3.6, CREAM, MAT.concrete, 10);
  mb(-11.9, 17.0, -1.8, 18.0, 4.6, 5.3, '#2a2c2e', MAT.plain);                             // one plaque over the doors
  sign('MYRIN LIBRARY', -6.85, 4.95, m(18.0), 'v0', 9.6, 0.6, { color: '#d9e3e0', font: "'Times New Roman', Georgia, serif", weight: 'bold' });
  mb(-13, 17.2, 4, 21.5, -0.8, 0.45, CONC, MAT.concrete, 0, { skip: ['b'] });              // landing
  mb(-13, 21.5, 4, 22.4, -0.8, 0.3, CONC, MAT.concrete, 0, { skip: ['b'] });               // steps
  mb(-13, 22.4, 4, 23.3, -0.8, 0.15, CONC, MAT.concrete, 0, { skip: ['b'] });
  mb(4.5, 17.4, 12, 20, -0.8, 0.9, CONC, MAT.concrete, 0, { skip: ['b'] });                // seating terraces
  mb(4.5, 20, 12, 22.6, -0.8, 0.45, CONC, MAT.concrete, 0, { skip: ['b'] });
  for (const u of [-13, 4]) mb(u, 17.4, u + 0.06, 21.5, 0.45, 1.5, DARK, MAT.rail);
  return k.mesh();
}
