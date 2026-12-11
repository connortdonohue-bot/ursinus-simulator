// landmarks/idc.js: the Innovation and Discovery Center (opened 2022), the four-storey science building beside
// Thomas Hall.
//
// Sources: the 2024 LiDAR (tools/lidar_frame.py L1235: a block of about 22 x 28 m, roof about 17 m, a rooftop screen
// to about 19 m; OSM has no footprint for it, so the outline is traced from the LiDAR) and the tour's Discovery Plaza
// panorama: copper-tan metal panels with vertical seams, tall narrow windows running through two floors, louvred
// bays on the top floor, a recessed glass ground floor with dark frames, a white entrance canopy box, a rooftop
// louvre screen and the plaza's dark stone donor wall. Which face holds the entrance is a guess.
import { MAT, makeKit } from './kit.js';

const PANEL = '#a87e66', GLASS_F = '#2f383f', DARK = '#272b30', WHITE = '#e9e8e4', LOUVRE = '#5b4a40', STONE = '#4f4a46';
const FOOT = [[7.9, 12.8], [2.7, 15.8], [-8.1, 15.0], [-9.6, 12.4], [-9.6, -11.8], [9.6, -12.4], [11.6, -8.9], [12.3, 4.5], [11.7, 9.4], [7.8, 10.5]];

export default function idc(ctx) {
  const k = makeKit(ctx, { origin: [-163.5, -122.0], angle: 0.5191 });
  const { box, prism, windows, sign, quad } = k;
  const R = [-9.6, -12.3, 12, 15.4]; // the footprint's box, for laying out the facades

  // recessed glass ground floor, panels above, a thin dark top edge
  box(R[0] + 0.8, R[1] + 0.8, R[2] - 0.8, R[3] - 0.8, -1.5, 4.4, GLASS_F, MAT.glass, 1.8, { skip: ['b', 't'] });
  box(R[0] + 0.85, R[1] + 0.85, R[2] - 0.85, R[3] - 0.85, -1.5, 0.3, '#3c3f43', MAT.plain, 0, { skip: ['b', 't'] });
  prism(FOOT, 4.4, 17.2, PANEL, MAT.metal, 0.45, { top: '#8a8d90', topMat: MAT.plain });
  quad(...[[R[0], 4.4, R[1]], [R[2], 4.4, R[1]], [R[2], 4.4, R[3]], [R[0], 4.4, R[3]]], '#d8d6d0', MAT.plain); // soffit over the glass
  box(R[0] - 0.1, R[1] - 0.1, R[2] + 0.1, R[3] + 0.1, 17.0, 17.4, DARK, MAT.metal, 0, { top: '#8a8d90', topMat: MAT.plain });
  box(R[0] - 0.12, R[1] - 0.12, R[2] + 0.12, R[3] + 0.12, 4.35, 4.6, DARK, MAT.metal, 0, { skip: ['b'] });
  // tall two-floor windows (floors 2-3), the louvred top floor, on the three free faces
  for (const [side, t0, t1] of [['u1', -11, 14], ['v0', -8, 5], ['v1', -7, 10]]) {
    windows(R, side, t0, t1, 5.0, 7.0, 1.4, 4.2, { frame: DARK, glass: GLASS_F, mullion: 0.7, sill: false });
    windows(R, side, t0 + 2.1, t1 + 2.1, 13.0, 3.2, 2.0, 4.2, { frame: '#3e342e', glass: LOUVRE, mullion: 0.25, sill: false });
  }
  // a big glass corner bay (the photo's right edge), the white entrance canopy box, the donor wall
  box(5.5, R[1] - 0.25, 12.2, R[1] + 0.1, 4.6, 16.6, GLASS_F, MAT.glass, 1.4);                 // glass corner bay
  box(6.5, R[1] - 4.2, 12.4, R[1], 3.0, 4.4, WHITE, MAT.plain, 0, { skip: [] });             // entrance canopy box
  box(6.8, R[1] - 4.1, 7.3, R[1] - 3.9, 0, 3.0, WHITE, MAT.plain);
  box(-8, R[1] - 7.2, 6, R[1] - 6.6, 0, 1.0, STONE, MAT.plain, 0, { top: '#3c3936', topMat: MAT.plain }); // donor wall
  sign('The Spencer Foreman, M.D. \u201957 & Sandra L. Foreman Discovery Plaza', -1, 0.65, R[1] - 7.2, 'v0', 9, 0.32, { color: '#e2ded6' });
  box(-9, R[1] - 6.6, 12, R[1], -0.5, 0.08, '#b9b2a6', MAT.paving, 0, { skip: ['b'] });          // plaza paving
  // rooftop: mechanical screen set back from the edge
  box(-4, -7, 8, 10, 17.4, 19.2, '#6e6c69', MAT.metal, 0.18, { top: '#7a7c7e', topMat: MAT.plain });
  return k.mesh();
}
