// landmarks/wismer.js: Wismer Center, the dining and student-life building between Olin and the LOVE statue.
//
// Sources: the 2024 LiDAR (tools/lidar_frame.py w244903358: a three-storey block of about 13 m on the west, a two- to
// three-storey main block of 8-11 m along the north, and a long one-storey front of 4-7 m toward Olin) and the tour's
// "Wismer Center" and "Olin Hall and Wismer Center" panoramas. North (patio) side: pale beige panels, long bands of
// glass with mullions on the upper floor, a cantilevered upper storey with a soffit, leaning glass bays at ground level,
// a rust-steel sculpture by the doors, a paved patio with picnic tables, a round tree bed and a small hipped pavilion.
// South (plaza) side: a one-storey aluminium storefront with red, green, yellow, teal and pale blue panels, glass
// doors, a beige fascia over a deep overhang and fieldstone piers at the ends. Panel order and bay sizes are a guess.
import { MAT, makeKit } from './kit.js';

const BEIGE = '#d6cbb5', BEIGE_D = '#c3b79f', GLASS_F = '#33404a', ALU = '#c9cdd0', STONE = '#857563', CONC = '#bdb6aa', DARK = '#2d3034';
const PANELS = ['#c8262e', '#7cc242', '#f2c21b', '#2aa6a0', '#bfe3e6', '#e8eef0', '#7cc242', '#c8262e', '#9fd6d9'];
const OUT = [[-39.8, 3.4], [-39.2, -14.0], [-22.4, -13.7], [-22.7, -9.1], [-16.4, -8.5], [-11.8, -18.6], [-2.2, -23.6], [10.6, -25.3], [21.7, -24.3], [29.4, -17.1], [35.1, -6.7], [38.1, 5.9], [31.9, 17.8], [24.8, 24.9], [13.3, 30.7], [1.1, 28.9], [-8.8, 24.6], [-18.2, 14.5], [-20.0, 3.4]];

export default function wismer(ctx) {
  const k = makeKit(ctx, { origin: [51.0, -118.7], angle: 0.6495 });
  const { box, prism, quad, windows, cyl, gable } = k;
  // Wismer sits in a slope: the plaza storefront (south) is a full storey above the patio (north).
  const ox = 51.0, oz = -118.7, ca = Math.cos(0.6495), sa = Math.sin(0.6495);
  const lvl = (u, v) => ctx.heightAt(ox + u * ca - v * sa, oz + u * sa + v * ca) - ctx.building.base;
  const F = Math.max(0, (lvl(13, 31.5) + lvl(-9, 25.5) + lvl(25, 26)) / 3), N = lvl(10, -30);

  // ---- one-storey base over the whole footprint
  prism(OUT, -1.5, F + 4.4, BEIGE, MAT.metal, 1.6, { top: '#9a9a96', topMat: MAT.plain });
  // the plaza storefront along the south-facing edges: aluminium bays, coloured panels, glass doors, a deep fascia
  const front = OUT.slice(11).concat([OUT[0]]).slice(0, 7); // (38.1, 5.9) round to (-18.2, 14.5)
  let bay = 0;
  for (let i = 0; i + 1 < front.length; i++) {
    const [a, b] = [front[i], front[i + 1]], L = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.max(1, Math.round(L / 1.6));
    const nx = (b[1] - a[1]) / L, nz = -(b[0] - a[0]) / L, o = 0.12;                          // outward normal
    for (let j = 0; j < n; j++, bay++) {
      const t0 = j / n, t1 = (j + 1) / n, p = (t, d) => [a[0] + (b[0] - a[0]) * t + nx * d, a[1] + (b[1] - a[1]) * t + nz * d];
      const [p0, p1] = [p(t0 + 0.04 / n, o + 0.06), p(t1 - 0.04 / n, o + 0.06)], [f0, f1] = [p(t0, o), p(t1, o)];
      const door = i === 2 && j % 5 < 2;
      const panel = !door && (bay * 5 + i) % 3 !== 2 ? PANELS[bay % PANELS.length] : null;
      quad([f0[0], F, f0[1]], [f1[0], F, f1[1]], [f1[0], F + 3.9, f1[1]], [f0[0], F + 3.9, f0[1]], ALU, MAT.plain);   // mullions behind
      quad([p0[0], F + 0.06, p0[1]], [p1[0], F + 0.06, p1[1]], [p1[0], F + (panel ? 1.6 : 3.82), p1[1]], [p0[0], F + (panel ? 1.6 : 3.82), p0[1]], panel || GLASS_F, panel ? MAT.plain : MAT.glass, 0);
      if (panel) quad([p0[0], F + 1.64, p0[1]], [p1[0], F + 1.64, p1[1]], [p1[0], F + 3.82, p1[1]], [p0[0], F + 3.82, p0[1]], (bay % 2) ? GLASS_F : PANELS[(bay + 3) % PANELS.length], (bay % 2) ? MAT.glass : MAT.plain, 0);
      const q = t => p(t, 2.4);
      const [g0, g1] = [q(t0), q(t1)];                                                          // overhang
      quad([f0[0], F + 4.0, f0[1]], [f1[0], F + 4.0, f1[1]], [g1[0], F + 4.0, g1[1]], [g0[0], F + 4.0, g0[1]], '#e6e2d8', MAT.plain);
      quad([g0[0], F + 4.0, g0[1]], [g1[0], F + 4.0, g1[1]], [g1[0], F + 4.7, g1[1]], [g0[0], F + 4.7, g0[1]], BEIGE, MAT.metal, 1.6);
      quad([f0[0], F + 4.7, f0[1]], [f1[0], F + 4.7, f1[1]], [g1[0], F + 4.7, g1[1]], [g0[0], F + 4.7, g0[1]], '#9a9a96', MAT.plain);
    }
  }
  for (const [u, v] of [[-19.6, 10.5], [35.6, 11.5]]) box(u - 1, v - 1, u + 1, v + 1, -1.5, F + 5.4, STONE, MAT.coursed, 0, { top: CONC, topMat: MAT.plain }); // stone piers

  // pink herringbone plaza in front of the storefront (toward Olin)
  box(-18, 14, 40, 46, F - 0.7, F + 0.07, '#c4998a', MAT.paving, 0, { skip: ['b'] });

  // ---- dining hall clerestory over the middle of the front (LiDAR 7 m)
  box(-6, 0, 22, 19, F + 4.4, F + 7.2, BEIGE, MAT.metal, 1.6, { top: '#9a9a96', topMat: MAT.plain });
  windows([-6, 0, 22, 19], 'v1', -5, 21, F + 5.0, 1.6, 2.2, 2.6, { frame: ALU, glass: GLASS_F, sill: false, mullion: 0 });

  // ---- main block along the north: 8.6 m west of u = -4, 11.2 m east of it; glass upper floor, cantilevered north
  box(-20, -24, -4, 0, 4.4, 8.6, BEIGE, MAT.metal, 1.6, { top: '#9a9a96', topMat: MAT.plain });
  box(-4, -26.6, 33, 3, 4.4, 11.2, BEIGE, MAT.metal, 1.6, { top: '#9a9a96', topMat: MAT.plain });
  quad([-4, 4.39, -26.6], [33, 4.39, -26.6], [33, 4.39, -23.5], [-4, 4.39, -23.5], '#e6e2d8', MAT.plain);      // soffit
  box(-3.6, -26.75, 32.6, -26.6, 5.0, 10.4, GLASS_F, MAT.glass, 1.5);                     // glass bands, both floors
  box(-3.6, -26.8, 32.6, -26.6, 7.6, 8.0, BEIGE_D, MAT.plain);                            // floor band
  box(-19.6, -24.15, -4.4, -24, 5.0, 8.0, GLASS_F, MAT.glass, 1.5);
  box(33, -20, 33.15, 0, 5.0, 10.4, GLASS_F, MAT.glass, 1.5);
  box(6, -27.2, 12, -24, 4.4, 12.6, BEIGE_D, MAT.metal, 1.6, { top: '#9a9a96', topMat: MAT.plain }); // stair tower
  box(6.8, -27.35, 11.2, -27.2, 5, 12, GLASS_F, MAT.glass, 1.4);
  // leaning glass bays at ground level under the cantilever
  for (let i = 0; i < 9; i++) {
    const u0 = -2 + i * 3.6, u1 = u0 + 3.3;
    quad([u0, N + 0.3, -25.5], [u1, N + 0.3, -25.5], [u1, N + 3.9, -26.4], [u0, N + 3.9, -26.4], GLASS_F, MAT.glass, 0);
  }
  box(-4, -25.4, 33, 3, -1.5, 4.4, BEIGE_D, MAT.metal, 1.6);                              // ground storey under the cantilever
  box(-2.5, -25.7, 31, -25.4, -1.5, N + 0.3, CONC, MAT.concrete);
  quad([-3, N + 4.3, -25.4], [32, N + 4.3, -25.4], [32, N + 3.7, -29.2], [-3, N + 3.7, -29.2], '#eeece6', MAT.plain); // white awning

  // ---- west block: three storeys (13 m), ribbon windows, a glass corner
  box(-40, -14, -23, 3, -1.5, 13, BEIGE, MAT.metal, 1.6, { top: '#9a9a96', topMat: MAT.plain });
  for (let f = 0; f < 3; f++) for (const s of ['u0', 'v0', 'v1']) windows([-40, -14, -23, 3], s, s[0] === 'u' ? -13 : -39, s[0] === 'u' ? 2 : -24, 1.0 + f * 4.0, 2.0, 2.6, 2.9, { frame: ALU, glass: GLASS_F, sill: false, mullion: 1.3 });

  // ---- the north patio: pavers, round tree bed, picnic tables, a small hipped pavilion, the rust-steel sculpture
  box(-8, -44, 34, -24, N - 0.6, N + 0.08, '#bfae98', MAT.paving, 0, { skip: ['b'] });
  cyl(24, -34, 3.2, N + 0.08, N + 0.14, '#6b5444', MAT.plain, 16); k.tree(24, -34, 10);
  for (const [u, v] of [[12, -33], [17, -38], [31, -40]]) {
    box(u - 1.1, v - 0.45, u + 1.1, v + 0.45, N + 0.72, N + 0.8, '#9c6a4f', MAT.plain, 0, { skip: [] });
    for (const s of [-1, 1]) box(u - 1.1, v + s * 0.75 - 0.15, u + 1.1, v + s * 0.75 + 0.15, N + 0.42, N + 0.48, '#9c6a4f', MAT.plain, 0, { skip: [] });
  }
  for (const du of [0, 0.9]) box(1 + du, -27.6, 1.35 + du, -27.3, N, N + 3.4, '#7a3f22', MAT.plain);  // sculpture
  return k.mesh();
}

// The small hipped pavilion on the patio (OSM w1125470132): beige walls with louvred panels, a dark shingle roof.
const PAV = [[-3.9, -28.8], [-5.3, -38.8], [5.4, -40.4], [6.9, -30.5]];
export function wismerPavilion(ctx) {
  const k = makeKit(ctx, { origin: [51.0, -118.7], angle: 0.6495 });
  k.prism(PAV, -0.8, 2.9, BEIGE_D, MAT.plain);
  const cu = PAV.reduce((t, p) => t + p[0], 0) / 4, cv = PAV.reduce((t, p) => t + p[1], 0) / 4;
  const out = PAV.map(([u, v]) => [cu + (u - cu) * 1.14, cv + (v - cv) * 1.14]);
  for (let i = 0; i < 4; i++) {
    const [a, b] = [out[i], out[(i + 1) % 4]];
    k.tri([a[0], 2.8, a[1]], [b[0], 2.8, b[1]], [cu, 4.7, cv], '#5f5e5a', MAT.shingle);
    k.tri([a[0], 2.8, a[1]], [b[0], 2.8, b[1]], [PAV[(i + 1) % 4][0], 2.9, PAV[(i + 1) % 4][1]], '#e6e2d8', MAT.plain);
    k.tri([a[0], 2.8, a[1]], [PAV[(i + 1) % 4][0], 2.9, PAV[(i + 1) % 4][1]], [PAV[i][0], 2.9, PAV[i][1]], '#e6e2d8', MAT.plain);
    // two pale louvred panels on each wall
    const [p, q] = [PAV[i], PAV[(i + 1) % 4]], L = Math.hypot(q[0] - p[0], q[1] - p[1]), nu = (q[1] - p[1]) / L, nv = -(q[0] - p[0]) / L;
    for (const t of [0.3, 0.7]) {
      const at = d => [p[0] + (q[0] - p[0]) * (t + d / L) - nu * 0.06, p[1] + (q[1] - p[1]) * (t + d / L) - nv * 0.06];
      const [l, r] = [at(-1.2), at(1.2)];
      k.quad([l[0], 0.9, l[1]], [r[0], 0.9, r[1]], [r[0], 2.3, r[1]], [l[0], 2.3, l[1]], '#ece8de', MAT.metal, 0.12);
    }
  }
  return k.mesh();
}
