// landmarks/kaleidoscope.js: the Kaleidoscope Performing Arts Center (2005).
//
// Sources: the 2024 LiDAR (tools/lidar_frame.py w244908932: a fly tower of about 23 m, a thin 25 m slab along its
// north-east edge, a 12-13 m theatre block on the west, a 13 m bar running east, and a broad roof that falls from
// about 13 m in the west to 5 m in the east over the auditorium) and the tour's plaza panorama:
// the signature tile-clad slab lifted on four concrete columns over a glass lobby ("The Kaleidoscope" over the
// doors), a fieldstone pier, a split-face grey block fly tower with a vertical light slot, and low fieldstone walls.
// Which face of the slab the photo shows, and the exact edges of the grass roof, are a reading of the LiDAR: guesses.
import { MAT, makeKit } from './kit.js';

const STONE = '#7f7a74', BLOCK = '#9c9a95', TILE = '#a59f97', CONC = '#c3bfb6', GLASS_F = '#3a4148', METAL = '#6d7176', DARK = '#2c3035';

const MAIN = [[-24.1, 24.0], [-28.8, 23.6], [-32.4, -0.1], [-27.9, -0.6], [-33.1, -30.1], [19.1, -30.1], [25.3, 8.3], [53.1, 7.8], [54.2, 13.8], [27.3, 18.2], [27.5, 21.9], [-22.2, 29.6]];
const WEST = [[-21.9, 10.2], [-25.7, 11.8], [-27.4, 8.1], [-26.4, 6.1], [-28.1, 2.3], [-26.7, -2.5], [-31.7, -25.3], [-29.7, -29.3], [-16.3, -28.3], [-16.0, -19.7], [-20.5, -12.4], [-20.1, -3.8], [-17.1, 0.1], [-18.6, 6.3]];
const EAST = [[51.7, 13.9], [37.1, 16.4], [29.3, 16.1], [23.2, 19.6], [2.0, 23.3], [-0.2, 18.7], [-1.1, 14.3], [-0.7, 11.5], [4.5, 10.0], [3.6, 5.6], [-0.7, 0.1], [14.7, -2.9], [17.3, 10.2], [26.5, 10.7], [38.8, 8.7], [48.7, 10.0], [52.9, 10.5]];

export default function kaleidoscope(ctx) {
  const k = makeKit(ctx, { origin: [-81.4, -244.6], angle: 0.6577 });
  const { box, quad, tri, prism, windows, sign } = k;

  // ---- the auditorium (north-west): fieldstone walls under a shallow standing-seam metal roof. The LiDAR
  // roof continues east at 5-9 m; the tour photo shows open lawn in front of the lobby, so it stops at u = -17.5 here
  // (a guess, made in favour of the photo).
  const yAt = u => 13 - (u + 33) / 20 * 5, A0 = -30, A1 = -17.5, U1 = -17.5;
  quad([-33.6, yAt(-33) + 0.2, A0 - 0.6], [U1 + 0.6, yAt(U1), A0 - 0.6], [U1 + 0.6, yAt(U1), A1 + 0.3], [-33.6, yAt(-33) + 0.2, A1 + 0.3], METAL, MAT.seam);
  box(-33.8, A0 - 0.8, U1 + 0.8, A0 - 0.4, -1.5, 3, STONE, MAT.fieldstone, 0, { top: CONC, topMat: MAT.concrete }); // garden wall
  for (const v of [A0, A1]) quad([-33, -1.5, v], [U1, -1.5, v], [U1, yAt(U1), v], [-33, yAt(-33), v], STONE, MAT.fieldstone);
  quad([-33, -1.5, A0], [-33, -1.5, A1], [-33, 13, A1], [-33, 13, A0], STONE, MAT.fieldstone);
  quad([U1, -1.5, A0], [U1, -1.5, A1], [U1, yAt(U1), A1], [U1, yAt(U1), A0], STONE, MAT.fieldstone);
  windows([-33, A0, U1, A1], 'u1', -28, -19, 1.2, 2.2, 1.6, 3.0, { frame: DARK, sill: false });

  // stone bases under the block volumes
  prism(WEST, -1.5, 5, STONE, MAT.fieldstone, 0, { noTop: true });
  prism(EAST, -1.5, 5, STONE, MAT.fieldstone, 0, { noTop: true });
  box(-14.1, -5.2, -6, 6.5, -1.5, 5, STONE, MAT.fieldstone, 0, { skip: ['b', 't'] });
  box(-9, -2, 19, 8, -1.5, 5, STONE, MAT.fieldstone, 0, { skip: ['b', 't'] });
  box(-9, -15, 13, -2, -1.5, 5, STONE, MAT.fieldstone, 0, { skip: ['b', 't'] });

  // ---- theatre house (west, 12.6 m) and the middle block (12 m): split-face block over the stone
  prism(WEST, 5, 12.6, BLOCK, MAT.block, 0, { top: '#808387', topMat: MAT.plain });
  box(-14.1, -5.2, -6, 6.5, 5, 12.3, BLOCK, MAT.block, 0, { top: '#808387', topMat: MAT.plain });
  box(-9, -2, 19, 8, 5, 12, BLOCK, MAT.block, 0, { top: '#808387', topMat: MAT.plain });
  windows([-9, -2, 19, 8], 'u1', -1, 7, 7, 3, 2.2, 2.6, { frame: DARK, sill: false, mullion: 1.1 });

  // ---- the east bar (13.3 m): stone base, grey block above, a ribbon of windows, a low metal-roofed wing in front
  prism(EAST, 5, 13.3, BLOCK, MAT.block, 0, { top: '#808387', topMat: MAT.plain });
  for (const [a, b] of [[[17.3, 10.2], [26.5, 10.7]], [[26.5, 10.7], [38.8, 8.7]], [[38.8, 8.7], [48.7, 10.0]]]) {
    const L = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.floor(L / 2.6);
    for (let i = 0; i < n; i++) { // windows sitting on the bar's north face
      const t0 = (i + 0.2) / n, t1 = (i + 0.8) / n, p0 = [a[0] + (b[0] - a[0]) * t0, a[1] + (b[1] - a[1]) * t0 - 0.12], p1 = [a[0] + (b[0] - a[0]) * t1, a[1] + (b[1] - a[1]) * t1 - 0.12];
      quad([p0[0], 7.2, p0[1]], [p1[0], 7.2, p1[1]], [p1[0], 10.6, p1[1]], [p0[0], 10.6, p0[1]], GLASS_F, MAT.glass, 1.2);
    }
  }
  // low east wing (LiDAR 4-5 m, u 19-25): stone walls, a shallow standing-seam metal roof
  box(19, -24, 25, 8, -1.5, 3.8, STONE, MAT.fieldstone, 0, { skip: ['b', 't'] });
  quad([18.4, 3.6, -24.6], [25.8, 4.6, -24.6], [25.8, 4.6, 8.6], [18.4, 3.6, 8.6], METAL, MAT.seam);
  windows([19, -24, 25, 8], 'u1', -22, 6, 1.0, 2.0, 1.6, 4.0, { frame: DARK, sill: false });

  // ---- fly tower: split-face block, a cream vertical slot near its north-east corner
  box(-9, -15, 13, -2, 5, 22.6, BLOCK, MAT.block, 0, { top: '#85878a', topMat: MAT.plain });
  box(10.6, -15.15, 11.3, -14.9, 6, 22.6, '#e3ddcf', MAT.plain);
  box(13, -14.4, 13.25, -13.7, 6, 22.6, '#e3ddcf', MAT.plain);
  box(-9.1, -15.1, 13.1, -1.9, 22.6, 22.9, CONC, MAT.concrete);                  // cap

  // ---- the tiled slab, lifted high on four thick concrete columns over the glass lobby, standing just left of the
  // fly tower as the photo shows it (LiDAR: 25 m along the tower's north-east edge)
  const S0 = -14.5, S1 = -3.5;
  box(S0, -19.2, S1, -16.6, 9.2, 25.4, TILE, MAT.tile, 0, { skip: [], top: CONC, topMat: MAT.concrete });
  box(S0 - 0.2, -19.4, S1 + 0.2, -16.4, 8.9, 9.2, CONC, MAT.concrete, 0, { skip: [] });   // concrete sill under it
  box(S0 + 0.3, -19.1, S1 - 0.3, -16.7, 25.4, 25.8, CONC, MAT.concrete, 0);                // and its stepped cap
  for (const u of [S0 + 0.6, S1 - 2.0]) for (const v of [-19.1, -17.9]) box(u, v, u + 1.4, v + 1.2, 0, 8.9, CONC, MAT.concrete);
  // glass lobby under and behind the slab, with the fieldstone pier in front of it
  box(S0 + 1.5, -17.2, S1 + 3, -12, 0, 7.6, GLASS_F, MAT.glass, 1.3, { top: METAL, topMat: MAT.plain });
  box(S0 + 1.2, -17.5, S1 + 3.3, -12, 7.6, 8.0, METAL, MAT.metal);
  box(S1 - 3.6, -20.4, S1 - 1.1, -18.2, 0, 7.4, STONE, MAT.fieldstone, 0, { top: '#6f6c69', topMat: MAT.plain });
  const dc = (S0 + S1) / 2 - 1;
  box(dc - 1.4, -17.35, dc + 1.4, -17.2, 0, 2.5, '#20252a', MAT.plain);                  // doors
  box(dc - 1.3, -17.45, dc - 0.05, -17.3, 0.05, 2.45, GLASS_F, MAT.glass, 0);
  box(dc + 0.05, -17.45, dc + 1.3, -17.3, 0.05, 2.45, GLASS_F, MAT.glass, 0);
  box(dc - 3, -17.4, dc + 3, -17.22, 2.75, 3.35, '#4a4f55', MAT.metal);                  // sign band
  sign('The Kaleidoscope', dc, 3.05, -17.4, 'v0', 5.4, 0.48, { color: '#e9e6df', weight: '600' });
  // paving in front of the lobby
  box(-16, -26, 0, -17.2, -0.6, 0.1, '#c8c2b5', MAT.concrete, 0, { skip: ['b'] });

  return k.mesh();
}
