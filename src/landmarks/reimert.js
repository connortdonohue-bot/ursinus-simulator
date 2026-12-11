// landmarks/reimert.js: Reimert Hall, the suite-style residence hall built round an interior courtyard.
//
// Sources: the 2024 LiDAR (tools/lidar_frame.py w771964284: three gabled wings, west, north and south, of about
// 9 m eaves and 12-13 m ridges in a U round a tree-filled courtyard, closed on the east by a lower two-storey block
// with a 10 m ridge) and the tour's two courtyard panoramas: orange-red brick, three storeys of rooms opening onto
// open galleries (white columns, white railings, a pale soffit), tall brick stair piers with open white steel stairs,
// grey shingle roofs with brick chimneys, blue round picnic tables, red benches and a lamp post. OSM maps the hall as
// one solid outline; the courtyard and its two corner passages (north-east, south-east) are walkable here. Where the
// stairs and piers stand along each gallery is a guess.
import { MAT, makeKit, collideRects } from './kit.js';

const BRICK = '#b0603c', WHITE = '#ece9e1', SOFFIT = '#dcd9d0', ROOF = '#6d6c68', GLASS_F = '#30363c', DARK = '#3a3d40', CONC = '#c9c4ba';
const DOORS = ['#3f8f8a', '#2f6f9f', '#8fb7a2', '#c7c2b4', '#3f8f8a'];

export default function reimert(ctx) {
  const { building } = ctx;
  const k = makeKit(ctx, { origin: [-183.1, -193.2], angle: 0.5326 });
  const { box, windows, gable, cyl, quad } = k;
  const F = 3.0; // floor to floor

  // One wing: a brick body, an open gallery along its courtyard side, a shingle roof over both.
  // gallery side: 'u1' | 'v0' | 'v1' (the face of the wing that looks into the courtyard)
  function wing(rect, side, floors, eave, ridge, along, opts = {}) {
    const [u0, v0, u1, v1] = rect, G = 2.2, H = floors * F;
    const body = [...rect];
    if (side === 'u1') body[2] -= G; else if (side === 'v0') body[1] += G; else if (side === 'v1') body[3] -= G; else if (side === 'u0') body[0] += G;
    box(body[0], body[1], body[2], body[3], -1.5, H + 0.2, BRICK, MAT.brick, 0, { skip: ['b', 't'] });
    box(u0, v0, u1, v1, H + 0.2, eave, BRICK, MAT.brick, 0, { skip: ['b', 't'] });      // frieze under the eave
    box(u0 - 0.05, v0 - 0.05, u1 + 0.05, v1 + 0.05, eave - 0.35, eave, WHITE, MAT.plain, 0, { skip: ['b', 't'] }); // white fascia
    quad([u0 - 0.6, eave - 0.36, v0 - 0.6], [u1 + 0.6, eave - 0.36, v0 - 0.6], [u1 + 0.6, eave - 0.36, v1 + 0.6], [u0 - 0.6, eave - 0.36, v1 + 0.6], SOFFIT, MAT.plain);
    gable(u0, v0, u1, v1, eave, ridge, along, ROOF, MAT.shingle, 0.6, [BRICK, MAT.brick], opts.hip || 0);
    // outer faces: punched windows on every floor
    const outer = ['u0', 'u1', 'v0', 'v1'].filter(s => s !== side && !(opts.blind || []).includes(s));
    for (const s of outer) {
      const onU = s[0] === 'u', t0 = onU ? body[1] : body[0], t1 = onU ? body[3] : body[2];
      for (let f = 0; f < floors; f++) windows(body, s, t0 + 1, t1 - 1, f * F + 0.95, 1.35, 1.15, 3.3, { frame: WHITE, glass: GLASS_F, sillCol: CONC });
    }
    // gallery: floor slabs with white edges, railings, columns; doors and windows on the body wall behind it
    const gal = [...rect]; // the strip between body and the rect edge
    if (side === 'u1') gal[0] = body[2]; else if (side === 'v0') gal[3] = body[1]; else if (side === 'v1') gal[1] = body[3]; else gal[2] = body[0];
    const onU = side[0] === 'u', t0 = onU ? v0 : u0, t1 = onU ? v1 : u1, L = t1 - t0, edge = side.endsWith('0') ? (onU ? u0 : v0) : (onU ? u1 : v1);
    const strip = (a, b, y0, y1, col, mat, d0 = 0, d1 = 0.25) => { // a band along the gallery's outer edge, depth d0..d1 inside
      const s = side.endsWith('0') ? 1 : -1, e0 = edge + s * d0, e1 = edge + s * d1;
      if (onU) box(Math.min(e0, e1), a, Math.max(e0, e1), b, y0, y1, col, mat, 0, { skip: [] });
      else box(a, Math.min(e0, e1), b, Math.max(e0, e1), y0, y1, col, mat, 0, { skip: [] });
    };
    box(gal[0], gal[1], gal[2], gal[3], -0.4, 0.12, CONC, MAT.concrete, 0, { skip: ['b'] });   // ground-floor walk
    for (let f = 1; f < floors; f++) {
      box(gal[0], gal[1], gal[2], gal[3], f * F - 0.25, f * F, SOFFIT, MAT.concrete, 0, { skip: [] });
      strip(t0, t1, f * F - 0.3, f * F + 0.02, WHITE, MAT.plain, -0.02, 0.2);
      strip(t0, t1, f * F + 0.02, f * F + 1.05, WHITE, MAT.rail, 0.05, 0.08);              // pickets
      strip(t0, t1, f * F + 1.0, f * F + 1.08, WHITE, MAT.plain, 0.02, 0.12);              // top rail
    }
    const nc = Math.max(2, Math.round(L / 4.6));
    for (let i = 0; i <= nc; i++) { const t = t0 + 0.2 + (L - 0.4) * i / nc; strip(t - 0.15, t + 0.15, 0, eave - 0.35, WHITE, MAT.plain, 0.05, 0.35); }
    // doors and windows on the body wall under the gallery
    const bodySide = side; // the body's face toward the gallery has the same name
    for (let f = 0; f < floors; f++) {
      const n = Math.floor((L - 2) / 4.6);
      for (let i = 0; i < n; i++) {
        const t = t0 + 1 + (i + 0.5) * (L - 2) / n, dc = DOORS[(i + f) % DOORS.length];
        const fixed = { u0: body[0], u1: body[2], v0: body[1], v1: body[3] }[bodySide], s = bodySide.endsWith('0') ? -1 : 1;
        const a = fixed, b = fixed + s * 0.08;
        if (onU) { box(Math.min(a, b), t - 1.6, Math.max(a, b), t - 0.65, f * F + 0.05, f * F + 2.15, dc, MAT.plain); }
        else { box(t - 1.6, Math.min(a, b), t - 0.65, Math.max(a, b), f * F + 0.05, f * F + 2.15, dc, MAT.plain); }
        windows(body, bodySide, t - 0.2, t + 1.9, f * F + 0.95, 1.2, 1.3, 2.1, { frame: DARK, glass: GLASS_F, sill: false });
      }
    }
  }

  // ---- the U (three storeys) and the lower east block (two storeys)
  wing([-26, -16, -14, 24], 'u1', 3, 9.2, 12.6, 'v');
  wing([-14, -16, 22, -6], 'v1', 3, 9.2, 12.8, 'u', { blind: ['u0'] });
  wing([-14, 12, 22, 23], 'v0', 3, 9.2, 12.8, 'u', { blind: ['u0'] });
  wing([24, -4, 38, 10], 'u0', 2, 6.2, 10, 'v', { hip: 3 });

  // ---- brick stair piers with open white stairs, on the courtyard side
  const stair = (u, v, dir) => { // dir: +1 / -1 along u; a pier, then flights up to each gallery beside it
    box(u - 1.2, v - 1.2, u + 1.2, v + 1.2, -1.5, 10.2, BRICK, MAT.brick, 0, { top: '#8f4a2f', topMat: MAT.plain });
    for (let f = 0; f < 2; f++) {
      const y0 = f * F, y1 = y0 + F, a = u + dir * 1.3, b = u + dir * 6.3, vv = v - 1.1;
      quad([a, y0 + 0.02, vv - 1.1], [b, y1, vv - 1.1], [b, y1, vv + 0.1], [a, y0 + 0.02, vv + 0.1], '#e4e1da', MAT.plain);
      for (const e of [vv - 1.15, vv + 0.15]) { quad([a, y0 + 1.0, e], [b, y1 + 1.0, e], [b, y1 + 0.92, e], [a, y0 + 0.92, e], WHITE, MAT.plain); quad([a, y0 + 0.02, e], [b, y1, e], [b, y1 - 0.25, e], [a, y0 - 0.23, e], WHITE, MAT.plain); }
      quad([b, y1, vv - 1.1], [b + 1.2, y1, vv - 1.1], [b + 1.2, y1, vv + 0.1], [b, y1, vv + 0.1], '#e4e1da', MAT.plain); // landing
    }
  };
  stair(-6, -3.2, 1); stair(12, -3.2, -1); stair(-6, 9.5, 1); stair(12, 9.5, -1);

  // ---- chimneys
  for (const [u, v, h] of [[-20, -10, 14], [6, -11, 14.2], [6, 17.5, 14.2], [31, 3, 11.4]]) box(u - 0.6, v - 0.6, u + 0.6, v + 0.6, 9, h, BRICK, MAT.brick, 0, { top: '#4a4542', topMat: MAT.plain });

  // ---- the courtyard: concrete walks, mulch beds, tables, benches, a lamp post
  box(-13.8, -3.8, 23.8, 11.8, -0.5, 0.05, '#a89a86', MAT.plain, 0, { skip: ['b'] });
  box(-13.8, 1, 23.8, 5, 0.05, 0.1, CONC, MAT.concrete, 0, { skip: ['b'] });
  box(14, -3.8, 18, 11.8, 0.05, 0.1, CONC, MAT.concrete, 0, { skip: ['b'] });
  box(-10, -3.6, 8, 0.8, 0.05, 0.35, '#9d9184', MAT.concrete, 0, { skip: ['b'] });       // raised tree beds
  box(-10, 5.2, 8, 11.4, 0.05, 0.35, '#9d9184', MAT.concrete, 0, { skip: ['b'] });
  for (const [u, v] of [[15, -1.5], [17.5, 2.5], [15.2, 8.5], [20.5, 7]]) {       // blue round picnic tables
    cyl(u, v, 0.08, 0, 0.72, DARK, MAT.plain, 6); cyl(u, v, 0.6, 0.72, 0.78, '#2f63c9', MAT.plain, 12);
    for (const a of [0, 2.1, 4.2]) cyl(u + Math.cos(a) * 0.95, v + Math.sin(a) * 0.95, 0.3, 0.42, 0.47, '#2f63c9', MAT.plain, 8);
  }
  for (const [u, v] of [[20, 1.5], [21, 4.5]]) box(u - 0.8, v - 0.25, u + 0.8, v + 0.25, 0.42, 0.5, '#b83a3a', MAT.plain, 0, { skip: [] }); // red benches
  for (const [u, v, h] of [[-8, -1.5, 15], [1.5, -1.5, 14], [-3, 8.5, 15], [5.5, 8.2, 13]]) k.tree(u, v, h); // LiDAR canopy
  cyl(18.5, 3, 0.1, 0, 4.2, '#1f2226', MAT.metal, 8); cyl(18.5, 3, 0.25, 4.2, 4.8, '#f0eee6', MAT.plain, 8);

  // collision: the four bodies and the piers; the courtyard, galleries and corner passages stay open
  collideRects(building, k, [[-26, -16, -16.2, 24], [-16.2, -16, 22, -8.2], [-16.2, 14.2, 22, 23], [26.2, -4, 38, 10],
    [-7.2, -4.4, -4.8, -2], [10.8, -4.4, 13.2, -2], [-7.2, 8.3, -4.8, 10.7], [10.8, 8.3, 13.2, 10.7]]);
  return k.mesh();
}
