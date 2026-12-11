// landmarks/berman.js: the Philip and Muriel Berman Museum of Art: the 1921 stone library and its 1989 addition.
//
// Sources: the tour's "Berman Museum" panorama and the 2024 LiDAR (tools/lidar_frame.py w244910130: an 11-12 m
// hipped/gabled core, 9-10 m to the north, a 4-5 m wing to the south, a 12-14 m round drum). The back (south): a curved,
// one-storey white addition raised on a plinth, with a dark granite frame around glass doors, banner panels, a slate
// roof sweeping up to a white drum, broad steps with a centre rail, a white retaining wall lettered "BERMAN MUSEUM
// OF ART", and beside it the old library's grey fieldstone gable with an arched window and white sash windows. A paved
// plaza with a flower bed and a tall dark stone sculpture faces it. Guesses: how the old library's roofs meet, the
// back of the building, and the drum's size.
// Orientation (checked against the tour's "Sculpture Garden" view, where Bomberger stands to the right of the portico):
// the 1921 pedimented entrance faces v0 (south, toward Main Street, after Connor had it turned round) onto a terrace that is the roof of a curved glass gallery facing
// Main Street (from Connor's photo); the curved 1989 addition and the flower-bed plaza are
// the back (south, v1).
import { MAT, makeKit } from './kit.js';

const STONE = '#77716a', WHITE = '#ece9e2', GRANITE = '#55585a', SLATE = '#4a4e54', TRIM = '#f1efe9', GLASS_F = '#2f3a42';

export default function berman(ctx) {
  // turned 180 degrees about the footprint centre: Connor confirmed the glass gallery faces the other way
  const k = makeKit(ctx, { origin: [66.64, 1.95], angle: 3.6122 });
  const { box, gable, windows, quad, cyl, sign, tri } = k;
  const FL = 2.4;                                   // the addition's floor, up the steps from the plaza

  // ---- the 1921 library: a stone hall with a gable to each end, and a cross-wing whose gable faces the plaza
  const HALL = [-12, -17.9, 13.6, -0.5], WING = [4.5, -0.5, 15.2, 12.2];
  const lvl = (u, v) => { const a = 3.6122, [x, z] = [66.64 + u * Math.cos(a) - v * Math.sin(a), 1.95 + u * Math.sin(a) + v * Math.cos(a)]; return ctx.heightAt(x, z) - ctx.building.base; };
  let T = Infinity; for (let u = -16; u <= 18; u += 2) T = Math.min(T, lvl(u, -19.9 - 10.5 * (1 - ((u - 0.8) / 17.5) ** 2)));
  T = Math.max(-1, T); const G = T + 4.6;   // street level along the gallery front            // street level in front; the museum floor (gallery roof)
  box(HALL[0], HALL[1], HALL[2], HALL[3], -1.6, G + 6.0, STONE, MAT.fieldstone);
  box(HALL[0] - 0.2, HALL[1] - 0.2, HALL[2] + 0.2, HALL[3] + 0.2, G + 5.5, G + 6.0, TRIM, MAT.plain);       // white cornice
  gable(HALL[0], HALL[1], HALL[2], HALL[3], G + 6.0, G + 8.6, 'u', SLATE, MAT.shingle, 0.5, null, 5);        // hipped
  for (const u of [-10.6, 12.2]) box(u - 0.7, -10, u + 0.7, -8.6, G + 6, G + 9.8, STONE, MAT.fieldstone);   // end chimneys
  box(WING[0], WING[1], WING[2], WING[3], -1.6, 7.2, STONE, MAT.fieldstone);
  gable(WING[0], WING[1], WING[2], WING[3], 7.2, 11.2, 'v', SLATE, MAT.shingle, 0.45, [STONE, MAT.fieldstone]);
  for (const s of ['u0', 'u1']) windows(HALL, s, -16.5, -2, G + 1.0, 2.6, 1.3, 3, { frame: TRIM, glass: GLASS_F, mullion: 0.65 });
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
  buildFront(k, HALL, T, G);
  return k.mesh();
}

// The front (north) face: the 1921 library's pedimented entrance pavilion over a terrace with sloped skylights.
// From the tour's "Sculpture Garden" panorama: white pilasters and cornice, "Berman Museum of Art" on the frieze, a
// clock in the pediment, a stone arch around a fanlight over white double doors, round-arched windows along the
// stone front, a granite-paved terrace with a walk between glass skylights to the galleries below, steel rails and
// sculpture on plinths.
function buildFront(k, HALL, S, T) {   // S: street level, T: the museum floor on the terrace
  const { box, quad, tri, cyl, sign, gable } = k, V = HALL[1];
  const arch = (u, v, y, w, h, frame = true) => {             // a round-headed window on the v0 face at v
    const r = w / 2, top = y + h - r;
    if (frame) box(u - r - 0.14, v - 0.07, u + r + 0.14, v, y - 0.14, top, TRIM, MAT.plain);
    box(u - r, v - 0.12, u + r, v - 0.05, y, top, '#3a4650', MAT.glass, 0.5);
    for (let i = 0; i < 10; i++) {
      const a0 = Math.PI * i / 10, a1 = Math.PI * (i + 1) / 10, P = (a, rr, d) => [u + Math.cos(a) * rr, top + Math.sin(a) * rr, v - d];
      tri(P(0, 0, 0.12), P(a0, r, 0.12), P(a1, r, 0.12), '#3a4650', MAT.glass);
      if (frame) quad(P(a0, r, 0.07), P(a1, r, 0.07), P(a1, r + 0.3, 0.07), P(a0, r + 0.3, 0.07), '#6f6860', MAT.ashlar);  // stone voussoirs
    }
  };
  for (const u of [-10.6, -8.3, -6.0, 8.3, 10.6, 12.9]) arch(u, V, T + 1.2, 1.5, 3.4);
  // entrance pavilion
  const P0 = -4.4, P1 = 6.0, PV = -19.8, EAVE = T + 6.0, cu = (P0 + P1) / 2;
  box(P0, PV, P1, V, -1.6, EAVE, '#6f675e', MAT.fieldstone);
  for (const u of [P0, P1 - 1.1]) box(u, PV - 0.2, u + 1.1, PV + 0.3, T, EAVE - 0.9, TRIM, MAT.plain);           // pilasters
  box(P0 - 0.3, PV - 0.45, P1 + 0.3, V, EAVE - 1.6, EAVE, TRIM, MAT.plain);                                       // entablature
  sign('Berman Museum of Art', cu, EAVE - 0.95, PV - 0.45, 'v0', 8.2, 0.75, { color: '#2b2b2b', font: "'Oak Sans', 'Helvetica Neue', Arial, sans-serif", weight: '600' });
  // pediment with a clock
  quad([P0 - 0.3, EAVE, PV - 0.45], [P1 + 0.3, EAVE, PV - 0.45], [cu, EAVE + 2.7, PV - 0.45], [cu, EAVE + 2.7, PV - 0.45], '#e9e5dc', MAT.plain);
  gable(P0 - 0.3, PV - 0.45, P1 + 0.3, V + 2, EAVE, EAVE + 2.7, 'v', SLATE, MAT.shingle, 0.35);
  for (let i = 0; i < 20; i++) {                                                                               // clock face
    const a0 = i / 20 * Math.PI * 2, a1 = (i + 1) / 20 * Math.PI * 2, C = (a, r, d) => [cu + Math.cos(a) * r, EAVE + 1.2 + Math.sin(a) * r, PV - d];
    tri(C(0, 0, 0.5), C(a0, 0.5, 0.5), C(a1, 0.5, 0.5), '#f6f4ef', MAT.plain);
    quad(C(a0, 0.5, 0.49), C(a1, 0.5, 0.49), C(a1, 0.62, 0.49), C(a0, 0.62, 0.49), '#2b2b2b', MAT.plain);
  }
  for (const [d, len] of [[0, 0.4], [Math.PI / 2, 0.3]]) quad([cu - 0.03, EAVE + 1.2, PV - 0.53], [cu + 0.03, EAVE + 1.2, PV - 0.53], [cu + Math.sin(d) * len + 0.03, EAVE + 1.2 + Math.cos(d) * len, PV - 0.53], [cu + Math.sin(d) * len - 0.03, EAVE + 1.2 + Math.cos(d) * len, PV - 0.53], '#222', MAT.plain);
  // the stone arch, fanlight and white doors
  const AW = 3.6, ar = AW / 2, ay = T + 3.1;
  for (let i = 0; i < 14; i++) {
    const a0 = Math.PI * i / 14, a1 = Math.PI * (i + 1) / 14, Q = (a, rr, d) => [cu + Math.cos(a) * rr, ay + Math.sin(a) * rr, PV - d];
    quad(Q(a0, ar, 0.06), Q(a1, ar, 0.06), Q(a1, ar + 0.55, 0.06), Q(a0, ar + 0.55, 0.06), '#6a625a', MAT.ashlar);
    tri(Q(0, 0, 0.08), Q(a0, ar, 0.08), Q(a1, ar, 0.08), '#3a4650', MAT.glass);
    if (i % 2 === 0) quad(Q(a0, 0.3, 0.1), Q(a0, ar, 0.1), Q(a0 + 0.02, ar, 0.1), Q(a0 + 0.02, 0.3, 0.1), TRIM, MAT.plain);
  }
  box(cu - ar, PV - 0.1, cu + ar, PV, T, ay, TRIM, MAT.plain);
  box(cu - 1.0, PV - 0.16, cu + 1.0, PV - 0.08, T + 0.05, T + 2.9, '#f2f0ea', MAT.wood);
  for (const du of [-0.5, 0.5]) box(cu + du - 0.32, PV - 0.2, cu + du + 0.32, PV - 0.14, T + 1.3, T + 2.7, '#3a4650', MAT.glass, 0);
  for (const du of [-1.6, 1.6]) box(cu + du - 0.35, PV - 0.16, cu + du + 0.35, PV - 0.08, T + 0.3, T + 3.3, '#3a4650', MAT.glass, 0.35);
  box(P1 + 0.3, V - 0.12, P1 + 2.1, V - 0.04, T + 1.6, T + 5.2, '#2f5a3e', MAT.plain);                        // banner
  // the curved glass gallery under the terrace (seen from Main Street): full-height glass on a white base, a mural
  // inside, a white roof edge with a steel rail, uplights; steps up to the terrace on the west end
  const cv = u => -19.9 - 10.5 * (1 - ((u - 0.8) / 17.5) ** 2), N = 22, MUR = ['#5f8f6a', '#b8665e', '#c9aa5e', '#5f7fa8', '#7f9f5f', '#9a5f72', '#c48a5a', '#4f8f8a'];
  const cp = [];
  for (let i = 0; i <= N; i++) { const u = -16.7 + 35 * i / N; cp.push([u, cv(u)]); }
  k.prism([...cp, [18.3, PV], [-16.7, PV]], T - 0.35, T, '#f3f2ee', MAT.plain, 0, { top: '#b9b6ae', topMat: MAT.concrete });   // the gallery roof = terrace
  for (let i = 0; i < N; i++) {
    const [ua, va] = cp[i], [ub, vb] = cp[i + 1], L = Math.hypot(ub - ua, vb - va), nu = (vb - va) / L, nv = -(ub - ua) / L;  // outward
    box(ua - nu * 2.2 - 0.12, va - nv * 2.2 - 0.12, ua - nu * 2.2 + 0.12, va - nv * 2.2 + 0.12, S, T - 0.35, '#f3f2ee', MAT.plain);  // inner columns
    quad([ua - nu * 0.05, S + 0.35, va - nv * 0.05], [ub - nu * 0.05, S + 0.35, vb - nv * 0.05], [ub - nu * 0.05, T - 0.3, vb - nv * 0.05], [ua - nu * 0.05, T - 0.3, va - nv * 0.05], '#8fa9b0', MAT.glass, 0.8);
    quad([ua - nu * 0.1, T - 0.3, va - nv * 0.1], [ub - nu * 0.1, T - 0.3, vb - nv * 0.1], [ub - nu * 0.1, T + 0.1, vb - nv * 0.1], [ua - nu * 0.1, T + 0.1, va - nv * 0.1], '#f3f2ee', MAT.plain);  // roof edge
    quad([ua - nu * 0.05, S - 2.5, va - nv * 0.05], [ub - nu * 0.05, S - 2.5, vb - nv * 0.05], [ub - nu * 0.05, S + 0.35, vb - nv * 0.05], [ua - nu * 0.05, S + 0.35, va - nv * 0.05], '#d9d6cf', MAT.concrete);
    box(ua - 0.05, va - 0.05, ua + 0.05, va + 0.05, T + 0.1, T + 1.1, '#c9cdd0', MAT.metal);                    // rail posts
    quad([ua, T + 1.05, va], [ub, T + 1.05, vb], [ub, T + 1.12, vb], [ua, T + 1.12, va], '#c9cdd0', MAT.metal);
    box(ua + nu * 0.4 - 0.08, va + nv * 0.4 - 0.08, ua + nu * 0.4 + 0.08, va + nv * 0.4 + 0.08, S, S + 0.12, '#fff3c4', MAT.plain);   // uplights
  }
  for (let i = 0; i < 11; i++) box(-21.5 + i * 0.4, -26.5, -16.2, -22.5, S - 1.6, S + (i + 1) * (T - S) / 11, '#bdb7ab', MAT.concrete);  // west steps
  // terrace on the gallery roof: a walk to the doors between sloped skylights
  for (const [u0, u1] of [[-13, -2.6], [4.2, 15]]) {
    quad([u0, T + 0.06, -27.5], [u1, T + 0.06, -27.5], [u1, T + 1.0, -22.5], [u0, T + 1.0, -22.5], '#9fc4c9', MAT.glass, 1.2);
    box(u0, -22.5, u1, -21.9, T, T + 1.0, '#c9c4ba', MAT.concrete);
  }
  box(-12.5, -22.6, -5.5, -21.0, T, T + 0.6, '#c9c4ba', MAT.concrete); box(7.5, -22.6, 14.5, -21.0, T, T + 0.6, '#c9c4ba', MAT.concrete);  // planters
  box(9.5, -26.5, 11, -25, T, T + 1.0, '#d4cfc5', MAT.concrete);                                               // plinth
  for (const [du, dv, h] of [[0, 0, 1.9], [0.45, 0.2, 1.7], [-0.4, 0.3, 1.8], [0.1, -0.35, 1.6]]) cyl(10.25 + du, -25.75 + dv, 0.2, T + 1.0, T + 1.0 + h, '#3b3530', MAT.plain, 6);
}
