// landmarks/berman.js: the Philip and Muriel Berman Museum of Art: the 1921 stone library and its 1989 addition.
//
// Sources: the tour's "Berman Museum" panorama and the 2024 LiDAR (tools/lidar_frame.py w244910130: an 11-12 m
// hipped/gabled core, 9-10 m to the north, a 4-5 m wing to the south, a 12-14 m round drum). The front: a curved,
// one-storey white addition raised on a plinth, with a dark granite frame around glass doors, banner panels, a slate
// roof sweeping up to a white drum, broad steps with a centre rail, a white retaining wall lettered "BERMAN MUSEUM
// OF ART", and beside it the old library's grey fieldstone gable with an arched window and white sash windows. A paved
// plaza with a flower bed and a tall dark stone sculpture faces it. Guesses: how the old library's roofs meet, the
// back of the building, and the drum's size.
import { MAT, makeKit } from './kit.js';

const STONE = '#77716a', WHITE = '#ece9e2', GRANITE = '#55585a', SLATE = '#4a4e54', TRIM = '#f1efe9', GLASS_F = '#2f3a42';

export default function berman(ctx) {
  const k = makeKit(ctx, { origin: [65.7, 8.2], angle: 0.4706 });
  const { box, gable, windows, quad, cyl, sign, tri } = k;
  const FL = 2.4;                                   // the addition's floor, up the steps from the plaza

  // ---- the 1921 library: a stone hall with a gable to each end, and a cross-wing whose gable faces the plaza
  const HALL = [-12, -17.9, 13.6, -0.5], WING = [4.5, -0.5, 15.2, 12.2];
  box(HALL[0], HALL[1], HALL[2], HALL[3], -1.6, 8.4, STONE, MAT.fieldstone);
  gable(HALL[0], HALL[1], HALL[2], HALL[3], 8.4, 12.4, 'u', SLATE, MAT.shingle, 0.45, [STONE, MAT.fieldstone]);
  box(WING[0], WING[1], WING[2], WING[3], -1.6, 7.2, STONE, MAT.fieldstone);
  gable(WING[0], WING[1], WING[2], WING[3], 7.2, 11.2, 'v', SLATE, MAT.shingle, 0.45, [STONE, MAT.fieldstone]);
  for (const s of ['v0']) for (const y of [1.4, 5.2]) windows(HALL, s, -10.5, 12, y, 2.2, 1.15, 3.2, { frame: TRIM, glass: GLASS_F, mullion: 0.55 });
  for (const s of ['u0', 'u1']) windows(HALL, s, -16.5, -2, 1.4, 2.2, 1.15, 3, { frame: TRIM, glass: GLASS_F, mullion: 0.55 });
  windows(WING, 'u1', 0, 11, 1.4, 2.2, 1.15, 3, { frame: TRIM, glass: GLASS_F, mullion: 0.55 });
  // the plaza gable: two sash windows and an arched window above
  windows(WING, 'v1', 6.6, 13.2, FL + 0.6, 2.0, 1.15, 3.3, { frame: TRIM, glass: GLASS_F, mullion: 0.55 });
  const au = (WING[0] + WING[2]) / 2, av = WING[3] + 0.08;
  box(au - 0.85, WING[3], au + 0.85, av + 0.04, 6.4, 8.4, TRIM, MAT.plain);
  box(au - 0.7, WING[3], au + 0.7, av + 0.1, 6.5, 8.4, GLASS_F, MAT.glass, 0.35);
  for (let i = 0; i < 10; i++) {
    const a0 = Math.PI * i / 10, a1 = Math.PI * (i + 1) / 10;
    tri([au, 8.4, av + 0.1], [au + Math.cos(a0) * 0.7, 8.4 + Math.sin(a0) * 0.7, av + 0.1], [au + Math.cos(a1) * 0.7, 8.4 + Math.sin(a1) * 0.7, av + 0.1], GLASS_F, MAT.glass);
    tri([au + Math.cos(a0) * 0.7, 8.4 + Math.sin(a0) * 0.7, av + 0.06], [au + Math.cos(a1) * 0.7, 8.4 + Math.sin(a1) * 0.7, av + 0.06], [au + Math.cos((a0 + a1) / 2) * 0.88, 8.4 + Math.sin((a0 + a1) / 2) * 0.88, av + 0.06], TRIM, MAT.plain);
  }
  box(14.6, -12, 15.8, -10.8, 8, 14.2, STONE, MAT.fieldstone);                                          // chimney

  // ---- the 1989 addition: a curved white front on a plinth, a slate roof sweeping up to a white drum
  const N = 16, U0 = -17.8, U1 = 4.5, BACK = -0.5, front = t => 15.4 + 2.5 * Math.sin(t * Math.PI);  // v of the front
  const pts = [];
  for (let i = 0; i <= N; i++) { const t = i / N; pts.push([U0 + (U1 - U0) * t, front(t)]); }
  for (let i = 0; i < N; i++) {
    const [ua, va] = pts[i], [ub, vb] = pts[i + 1];
    quad([ua, -1.6, va], [ub, -1.6, vb], [ub, FL, vb], [ua, FL, va], WHITE, MAT.concrete);                // plinth
    quad([ua, FL, va], [ub, FL, vb], [ub, FL + 5.4, vb], [ua, FL + 5.4, va], WHITE, MAT.plain);           // stucco wall
    quad([ua, FL + 5.4, va], [ub, FL + 5.4, vb], [ub, FL + 5.9, vb + 0.35], [ua, FL + 5.9, va + 0.35], '#9ea1a3', MAT.metal, 0.8); // metal eave
    quad([ua, FL + 5.9, va + 0.35], [ub, FL + 5.9, vb + 0.35], [ub, FL + 8.6, 4], [ua, FL + 8.6, 4], SLATE, MAT.shingle);
  }
  for (const [u, v] of [[U0, front(0)], [U1, front(1)]]) quad([u, -1.6, v], [u, -1.6, BACK], [u, FL + 8.6, BACK], [u, FL + 5.9, v], WHITE, MAT.plain);
  quad([U0, FL + 8.6, 4], [U1, FL + 8.6, 4], [U1, FL + 8.6, BACK], [U0, FL + 8.6, BACK], '#8f9194', MAT.plain);
  cyl(-7.4, 1.0, 6.2, FL + 5, FL + 11.2, WHITE, MAT.plain, 24);                                         // drum
  cyl(-7.4, 1.0, 6.4, FL + 11.0, FL + 11.4, '#b9bcbe', MAT.metal, 24);
  // the entrance: a dark granite frame around glass doors, banner panels either side
  const eu = -6.7, ev = front((eu - U0) / (U1 - U0)) + 0.05;
  box(eu - 2.6, ev - 0.2, eu + 2.6, ev + 0.25, FL, FL + 5.4, GRANITE, MAT.ashlar);
  box(eu - 1.7, ev + 0.2, eu + 1.7, ev + 0.3, FL, FL + 3.9, '#c7cbcc', MAT.plain);
  box(eu - 1.5, ev + 0.25, eu + 1.5, ev + 0.36, FL + 0.05, FL + 2.6, GLASS_F, MAT.glass, 0.75);
  box(eu - 1.5, ev + 0.25, eu + 1.5, ev + 0.36, FL + 2.75, FL + 3.8, GLASS_F, MAT.glass, 0.5);
  for (const [du, col] of [[-6.4, '#f4f2ee'], [5.0, '#7a1f45']]) {
    const u = eu + du, v = front((u - U0) / (U1 - U0)) + 0.06;
    box(u - 1.25, v - 0.1, u + 1.25, v + 0.06, FL + 1.2, FL + 4.6, '#2a2a2a', MAT.plain);
    box(u - 1.15, v - 0.05, u + 1.15, v + 0.1, FL + 1.3, FL + 4.5, col, MAT.plain);
  }
  // steps with a centre rail, the lettered retaining wall, the plaza
  for (let i = 0; i < 10; i++) box(eu - 6.5 - i * 0.25, ev - 1, eu + 6.5 + i * 0.25, ev + 0.6 + i * 0.42, -1.6, FL - i * 0.24, '#bcb6aa', MAT.concrete, 0, { skip: ['b'] });
  quad([eu, FL + 1.0, ev + 0.4], [eu, 0.95, ev + 4.6], [eu, 0.85, ev + 4.6], [eu, FL + 0.9, ev + 0.4], '#c9cdd0', MAT.metal);   // centre rail
  for (const t of [0.1, 0.5, 0.9]) box(eu - 0.04, ev + 0.4 + t * 4.2 - 0.04, eu + 0.04, ev + 0.4 + t * 4.2 + 0.04, FL - t * 2.4 - 0.2, FL + 0.95 - t * (FL - 0.05), '#c9cdd0', MAT.metal);
  box(4.5, 12.2, 16, 13, -1.6, 1.4, WHITE, MAT.concrete);
  sign('BERMAN MUSEUM OF ART', 10.6, 0.8, 13.0, 'v1', 7.5, 0.42, { color: '#2a2a2a', font: "'Oak Sans', 'Helvetica Neue', Arial, sans-serif", weight: '600' });
  box(-22, 17.5, 20, 40, -0.6, 0.06, '#c9a596', MAT.paving, 0, { skip: ['b'] });
  cyl(-4, 31, 5.5, 0.06, 0.3, '#4a3a2e', MAT.plain, 20);
  for (let i = 0; i < 60; i++) { const a = i * 2.39996, r = 1.3 + 3.9 * Math.sqrt(i / 60); cyl(-4 + Math.cos(a) * r, 31 + Math.sin(a) * r, 0.32, 0.3, 0.5, i % 6 ? '#e7c024' : '#b3242a', MAT.plain, 5); }
  box(-4.6, 30.5, -3.4, 31.5, 0.3, 1.2, '#7d6a5a', MAT.fieldstone);
  box(-4.3, 30.65, -3.5, 31.25, 1.2, 6.4, '#3d4044', MAT.ashlar);                                    // sculpture
  return k.mesh();
}
