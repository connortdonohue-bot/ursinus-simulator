// landmarks/bakes.js: the Floy Lewis Bakes Center (2001), wrapped around Helfferich Hall (1972).
//
// Sources: the 2024 LiDAR (tools/lidar_frame.py w1255050688: the Helfferich gym box at 11-12 m, a ring of 6 m
// wings, a 7-8 m round glass pavilion at the east corner, 8-9 m blocks at the north) and the tour's "Floy Lewis Bakes
// Center" panoramas: beige precast walls with long ribbons of glass, the gym's upper walls in ribbed beige metal
// panels, a two-storey round glass fitness pavilion under a thin flat disc roof, "FLOY LEWIS BAKES CENTER" in
// lettering on the parapet, and a main entrance of glass doors under a white steel frame with louvred panels and a
// flagpole, on herringbone paving. Guesses: the north and west elevations (not in the tour), mullion spacing.
import { MAT, makeKit } from './kit.js';

const PRE = '#d8ccb4', PRE_D = '#c9bca2', RIB = '#d9d0bd', GLASS_F = '#33424c', WHITE = '#f1f1ee', ROOF = '#9a9a96';
const OUT = [[-15.0, 13.7], [-53.2, 13.5], [-53.2, -32.4], [-21.2, -31.2], [-21.2, -46.7], [-5.5, -46.9], [-5.5, -56.9], [-0.2, -56.7], [-0.1, -51.0], [4.5, -50.9], [5.2, -51.9], [7.8, -52.2], [8.6, -51.5], [8.5, -46.5], [11.1, -46.6], [12.1, -45.4], [11.9, -32.2], [34.7, -32.3], [34.6, -31.0], [37.3, -30.8], [36.9, -15.3], [28.1, -15.2], [27.5, 6.9], [38.8, 7.3], [38.4, 13.6], [33.2, 13.9], [33.1, 35.5], [21.6, 38.4], [10.3, 38.1], [9.9, 47.7], [1.1, 47.9], [0.0, 50.5], [-8.7, 50.4], [-8.5, 47.7], [-15.8, 48.0], [-17.1, 46.7], [-17.4, 41.1], [-15.2, 41.0], [-15.1, 33.4], [-16.2, 32.2], [-16.1, 30.0], [-15.0, 29.1]];
const ROT = [32.4, 46.6], RR = 11.2;

export default function bakes(ctx) {
  const k = makeKit(ctx, { origin: [14.0, -296.0], angle: 1.0760 });
  const { box, prism, quad, cyl, sign } = k;

  // ---- one-storey precast ring (6 m) and its glass ribbons
  prism(OUT, -1.6, 6.0, PRE, MAT.concrete, 0, { top: ROOF, topMat: MAT.plain });
  for (let i = 0; i < OUT.length; i++) {
    const a = OUT[i], b = OUT[(i + 1) % OUT.length], L = Math.hypot(b[0] - a[0], b[1] - a[1]);
    if (L < 6) continue;
    const nx = -(b[1] - a[1]) / L, nz = (b[0] - a[0]) / L, o = -0.08;   // the ring runs clockwise: outward is -normal
    const p = (t, y) => [a[0] + (b[0] - a[0]) * t + nx * o, y, a[1] + (b[1] - a[1]) * t + nz * o];
    const t0 = 1.2 / L, t1 = 1 - 1.2 / L;
    quad(p(t0, 0.5), p(t1, 0.5), p(t1, 3.4), p(t0, 3.4), GLASS_F, MAT.glass, 1.5);
    const q = (t, y) => [a[0] + (b[0] - a[0]) * t + nx * o * 1.5, y, a[1] + (b[1] - a[1]) * t + nz * o * 1.5];
    quad(q(0, 5.2), q(1, 5.2), q(1, 6.1), q(0, 6.1), PRE_D, MAT.concrete);                          // parapet band
  }

  // ---- Helfferich gym: a tall box, ribbed metal above the precast
  const GYM = [-52.3, -28.0, 13.6, 12.8];
  box(GYM[0], GYM[1], GYM[2], GYM[3], 5.8, 11.8, RIB, MAT.metal, 0.35, { top: ROOF, topMat: MAT.plain });
  box(GYM[0] - 0.1, GYM[1] - 0.1, GYM[2] + 0.1, GYM[3] + 0.1, 5.8, 6.6, PRE_D, MAT.concrete);
  box(GYM[0] - 0.1, GYM[1] - 0.1, GYM[2] + 0.1, GYM[3] + 0.1, 11.4, 11.9, '#c9c3b6', MAT.plain);
  // north blocks (pool and courts): 8.5-9 m
  box(-21.2, -46.7, 11.9, -32.2, 5.8, 9.0, RIB, MAT.metal, 0.35, { top: ROOF, topMat: MAT.plain });
  box(11.9, -32.2, 34.7, -15.3, 5.8, 8.0, PRE, MAT.concrete, 0, { top: ROOF, topMat: MAT.plain });
  // the two-storey glass fitness wing on the south side (LiDAR 8 m at the east end)
  box(21.6, 30, 33.1, 38.4, 5.8, 8.2, PRE, MAT.concrete, 0, { top: ROOF, topMat: MAT.plain });

  // ---- the round glass pavilion with its disc roof
  const seg = 28;
  for (let i = 0; i < seg; i++) {
    const a0 = i / seg * Math.PI * 2, a1 = (i + 1) / seg * Math.PI * 2;
    const p = (a, r, y) => [ROT[0] + Math.cos(a) * r, y, ROT[1] + Math.sin(a) * r];
    quad(p(a0, RR, 0.4), p(a1, RR, 0.4), p(a1, RR, 7.4), p(a0, RR, 7.4), GLASS_F, MAT.glass, 1.25);
    quad(p(a0, RR, 3.6), p(a1, RR, 3.6), p(a1, RR + 0.12, 3.9), p(a0, RR + 0.12, 3.9), WHITE, MAT.plain);
  }
  cyl(ROT[0], ROT[1], RR, -1.6, 0.4, PRE_D, MAT.concrete, seg);
  cyl(ROT[0], ROT[1], RR + 1.6, 7.4, 7.85, WHITE, MAT.plain, seg);
  cyl(ROT[0], ROT[1], RR - 1.5, 7.85, 8.4, ROOF, MAT.plain, seg);

  // ---- lettering and the main entrance (east notch)
  sign('FLOY LEWIS BAKES CENTER', 33.25, 4.45, 24.5, 'u1', 16, 0.8, { color: '#3d3a35', font: "'Oak Sans', 'Helvetica Neue', Arial, sans-serif", weight: '600' });
  box(38.4, 7.6, 38.55, 13.3, 0, 3.1, '#bfc4c6', MAT.plain);
  for (let i = 0; i < 4; i++) box(38.5, 7.9 + i * 1.35, 38.62, 9.1 + i * 1.35, 0.05, 2.9, GLASS_F, MAT.glass, 0.6);
  box(38.5, 7.6, 38.62, 13.3, 3.2, 5.6, GLASS_F, MAT.glass, 1.4);
  for (const v of [5.4, 15.6]) box(44.6, v - 0.15, 44.9, v + 0.15, -0.4, 7.2, WHITE, MAT.plain);       // steel frame
  box(38.4, 5.2, 45.1, 15.8, 6.9, 7.3, WHITE, MAT.plain);
  for (let i = 0; i < 6; i++) box(42.8 + i * 0.36, 6, 42.98 + i * 0.36, 15, 5.0 - i * 0.1, 6.9, '#e7e9ea', MAT.metal, 0.3);  // louvres
  cyl(46.5, 17.8, 0.09, 0, 13, '#c9cdd0', MAT.metal, 6);                                               // flagpole
  box(36, -4, 60, 28, -0.6, 0.06, '#c49d8a', MAT.paving, 0, { skip: ['b'] });                          // entrance plaza
  return k.mesh();
}
