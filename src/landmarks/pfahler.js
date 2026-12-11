// landmarks/pfahler.js: Pfahler Hall of Science (1932, renovated and extended 1998).
//
// Sources: the 2024 LiDAR (tools/lidar_frame.py w244908923: a three-storey range of 15-17 m under hipped roofs to about
// 20 m, the cupola peaking at 30 m over the east front, and the 1998 flat-roofed addition of 17 m to the west) and the
// tour's "Pfahler Hall" panorama. East front: brown fieldstone wings with limestone trim, a smooth limestone centre
// pavilion with a full entablature, two columns in antis between pilasters around the doors, three storeys of
// windows, a broad flight of steps with cheek walls, and over it a stepped limestone tower: a square base, a round
// drum ringed by a balustrade with oculi, an open belfry with arched windows, and a finial. Roofs are slate.
// Guesses: the back elevations and the addition's details (not in the tour), and the tower's exact proportions.
import { MAT, makeKit } from './kit.js';

const STONE = '#7f6f5f', LIME = '#d6cfbf', LIME_D = '#c4bcaa', SLATE = '#4b4f55', GLASS_F = '#2f3a42', FRAME = '#2a2c2e';

export default function pfahler(ctx) {
  const k = makeKit(ctx, { origin: [-149.1, -83.0], angle: 0.4936 });
  const { box, prism, gable, windows, cyl, quad } = k;
  const EAVE = 14.2;

  // ---- masses: east range along the front, the back range, the 1998 addition (west)
  const FRONT = [3.5, -29.8, 14.7, 27.2], BACK = [-14.8, -26.9, 3.5, 24.7], ADD = [-26.0, -12.1, -14.8, 9.4];
  for (const [r, ridge] of [[FRONT, 19.4], [BACK, 18.8]]) {
    box(r[0], r[1], r[2], r[3], -1.6, EAVE, STONE, MAT.fieldstone, 0, { top: SLATE, topMat: MAT.plain });
    box(r[0] - 0.25, r[1] - 0.25, r[2] + 0.25, r[3] + 0.25, EAVE - 0.7, EAVE, LIME, MAT.ashlar);        // cornice
    gable(r[0], r[1], r[2], r[3], EAVE, ridge, 'v', SLATE, MAT.shingle, 0.5, null, (r[2] - r[0]) / 2);
  }
  box(ADD[0], ADD[1], ADD[2], ADD[3], -1.6, 15.6, STONE, MAT.fieldstone, 0, { top: '#8b8d8f', topMat: MAT.plain });
  box(ADD[0] - 0.2, ADD[1] - 0.2, ADD[2], ADD[3] + 0.2, 15.0, 15.8, LIME, MAT.ashlar);
  box(-22.7, -16.9, -14.8, -12.1, -1.6, 12, STONE, MAT.fieldstone);
  box(-3, -30.5, 3.5, -26.9, -1.6, 12.6, STONE, MAT.fieldstone, 0, { top: '#8b8d8f', topMat: MAT.plain });

  // ---- windows with limestone surrounds: three floors and a basement row on every face of the stone ranges
  const win = (rect, side, t0, t1, n = 3) => {
    for (let f = 0; f < n; f++) windows(rect, side, t0, t1, 1.2 + f * 4.1, 2.3, 1.35, 3.1, { frame: LIME, glass: GLASS_F, fw: 0.16, sillCol: LIME_D, mullion: 0.68 });
    windows(rect, side, t0, t1, -0.9, 0.8, 1.2, 3.1, { frame: LIME_D, glass: GLASS_F, sill: false });
  };
  win(FRONT, 'u1', -28.5, -8.5); win(FRONT, 'u1', 8.5, 26);
  win(FRONT, 'v0', 4.5, 13.7); win(FRONT, 'v1', 4.5, 13.7);
  win(BACK, 'v0', -13.5, 2.5); win(BACK, 'v1', -13.5, 2.5); win(BACK, 'u0', -25.5, -12.8); win(BACK, 'u0', 9.8, 23.5);
  for (const s of ['v0', 'v1', 'u0']) win(ADD, s, s === 'u0' ? -11 : -25, s === 'u0' ? 8.5 : -15.5, 3);

  // ---- the limestone centre pavilion on the east front
  const PU0 = 14.7, PU1 = 16.0, PV = 6.6;
  box(PU0 - 0.2, -PV, PU1, PV, -1.6, 15.6, LIME, MAT.ashlar, 0, { top: '#8b8d8f', topMat: MAT.plain });
  box(PU0 - 0.2, -PV - 0.3, PU1 + 0.35, PV + 0.3, 14.4, 15.8, LIME_D, MAT.ashlar);                   // entablature
  box(PU0 - 0.2, -PV - 0.15, PU1 + 0.5, PV + 0.15, 8.6, 9.2, LIME_D, MAT.ashlar);                    // belt over the portico
  for (const v of [-PV + 0.5, PV - 0.5]) box(PU1, v - 0.55, PU1 + 0.35, v + 0.55, -0.2, 8.6, LIME_D, MAT.ashlar);  // pilasters
  for (const v of [-2.1, 2.1]) cyl(PU1 + 0.2, v, 0.42, -0.2, 8.6, LIME, MAT.ashlar, 12);                       // columns in antis
  box(PU1, -1.2, PU1 + 0.08, 1.2, 0, 3.4, FRAME, MAT.plain);                                    // doors
  box(PU1 + 0.06, -1.05, PU1 + 0.12, -0.05, 0.05, 3.2, GLASS_F, MAT.glass, 0); box(PU1 + 0.06, 0.05, PU1 + 0.12, 1.05, 0.05, 3.2, GLASS_F, MAT.glass, 0);
  box(PU1 + 0.06, -1.2, PU1 + 0.12, 1.2, 3.5, 4.5, GLASS_F, MAT.glass, 0.6);
  box(PU1 + 0.1, -0.25, PU1 + 0.5, 0.25, 4.7, 5.0, '#2b2b2b', MAT.metal);                                    // lantern                        // transom
  for (const v of [-4.4, 4.4]) windows([PU0, -PV, PU1, PV], 'u1', v - 1, v + 1, 1.3, 2.4, 1.3, 2, { frame: FRAME, glass: GLASS_F, sill: false, mullion: 0.65 });
  for (const v of [-4.4, -1.45, 1.45, 4.4]) for (const y of [5.3, 10.2]) windows([PU0, -PV, PU1, PV], 'u1', v - 0.8, v + 0.8, y, 2.4, 1.2, 1.6, { frame: FRAME, glass: GLASS_F, sill: false, mullion: 0.6 });
  // steps and cheek walls
  for (let i = 0; i < 8; i++) box(PU1, -4.4, PU1 + 6.2 - i * 0.72, 4.4, -1.6, -0.9 + i * 0.17, '#bdb7ab', MAT.concrete);
  for (const v of [-4.9, 4.9]) box(PU1, v - 0.5, PU1 + 6.6, v + 0.5, -1.6, 0.6, '#bdb7ab', MAT.concrete);

  box(11.7, -4.6, PU1, 4.6, 15.6, 17.4, LIME, MAT.ashlar, 0, { top: LIME_D, topMat: MAT.ashlar });   // stepped attic over the pavilion
  // ---- the tower: square base, drum with balustrade and oculi, belfry with arched windows, cap and finial
  const TU = 8.4, TV = 0;
  box(TU - 3.3, TV - 3.3, TU + 3.3, TV + 3.3, EAVE, 20.6, LIME, MAT.ashlar, 0, { top: LIME_D, topMat: MAT.ashlar });
  box(TU - 3.55, TV - 3.55, TU + 3.55, TV + 3.55, 20.2, 20.8, LIME_D, MAT.ashlar);
  cyl(TU, TV, 2.9, 20.8, 23.4, LIME, MAT.ashlar, 16);
  for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2 + Math.PI / 4; cyl(TU + Math.cos(a) * 2.92, TV + Math.sin(a) * 2.92, 0.38, 21.7, 21.72, '#3b3f44', MAT.plain, 10); }
  cyl(TU, TV, 3.2, 23.4, 23.55, LIME_D, MAT.ashlar, 16);
  for (let i = 0; i < 24; i++) { const a = i / 24 * Math.PI * 2; cyl(TU + Math.cos(a) * 3.05, TV + Math.sin(a) * 3.05, 0.09, 23.55, 24.35, LIME, MAT.ashlar, 5, false); }
  cyl(TU, TV, 3.2, 24.35, 24.5, LIME_D, MAT.ashlar, 16);
  box(TU - 1.6, TV - 1.6, TU + 1.6, TV + 1.6, 23.55, 28.2, LIME, MAT.ashlar);
  for (const [s, du, dv] of [['u1', 1, 0], ['u0', -1, 0], ['v1', 0, 1], ['v0', 0, -1]]) {
    const cu = TU + du * 1.62, cv = TV + dv * 1.62, n = s[0] === 'u';
    quad([cu, 25, cv - (n ? 0.55 : 0) ], [cu, 25, cv + (n ? 0.55 : 0)], [cu, 26.8, cv + (n ? 0.55 : 0)], [cu, 26.8, cv - (n ? 0.55 : 0)], '#1f2327', MAT.plain);
    if (!n) quad([cu - 0.55, 25, cv], [cu + 0.55, 25, cv], [cu + 0.55, 26.8, cv], [cu - 0.55, 26.8, cv], '#1f2327', MAT.plain);
    // round arch head
    const g = 8; for (let i = 0; i < g; i++) {
      const a0 = Math.PI * i / g, a1 = Math.PI * (i + 1) / g, p = a => [Math.cos(a) * 0.55, 26.8 + Math.sin(a) * 0.55];
      const [x0, y0] = p(a0), [x1, y1] = p(a1);
      if (n) k.tri([cu, 26.8, cv], [cu, y0, cv + x0], [cu, y1, cv + x1], '#1f2327', MAT.plain);
      else k.tri([cu, 26.8, cv], [cu + x0, y0, cv], [cu + x1, y1, cv], '#1f2327', MAT.plain);
    }
  }
  box(TU - 1.85, TV - 1.85, TU + 1.85, TV + 1.85, 28.2, 28.6, LIME_D, MAT.ashlar);
  box(TU - 1.2, TV - 1.2, TU + 1.2, TV + 1.2, 28.6, 29.4, LIME, MAT.ashlar);
  cyl(TU, TV, 0.45, 29.4, 30.0, LIME_D, MAT.ashlar, 8);
  cyl(TU, TV, 0.06, 30.0, 31.6, '#3b3f44', MAT.metal, 4);

  // ---- front walk
  box(PU1 + 6.2, -1.6, PU1 + 30, 1.6, -0.6, 0.04, '#c9c4ba', MAT.concrete, 0, { skip: ['b'] });
  return k.mesh();
}
