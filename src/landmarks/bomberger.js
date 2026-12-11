// landmarks/bomberger.js: Bomberger Memorial Hall (1891-92, Frank R. Watson, Richardsonian Romanesque).
//
// v1, blocked in from the notes in ursinus-styles/ursinus-landmarks.md, not yet from photos:
// - Main block: the real OSM footprint extruded in rough Pennsylvania blue marble, with a stone base and a dark slate
//   roof built as two stepped, inset tiers (reads as a steep hip roof from the ground).
// - Tower: square, at the footprint's corner nearest Main Street (GUESS: which corner and the size), with arched
//   belfry openings and the steep pyramidal cap in orange Spanish tile (archive). Height about 32 m (GUESS).
// - Round-arched entry on the tower's street face (GUESS: placement).
// One merged geometry, one draw call, well under the 20k-triangle budget.
const MARBLE = '#7f8a8c', MARBLE_DARK = '#6b7577', BASE = '#5d6466', SLATE = '#3f434a', TILE = '#b5552f', DARK = '#23262b', TRIM = '#c9c6bb';

export default function bomberger({ THREE, building, paint, mergeGeometries, material }) {
  const parts = [];
  const y0 = building.base, eave = Math.max(10, building.h - 4.5);
  const outer = building.rings[0];
  let cx = 0, cz = 0; for (const [x, z] of outer) { cx += x; cz += z; } cx /= outer.length; cz /= outer.length;

  // footprint shape in local coords (centre at 0,0); Shape's y becomes -z after rotateX(-PI/2)... so we pass -z
  const shapeOf = (k, dy = 0) => {
    const s = new THREE.Shape();
    outer.forEach(([x, z], i) => { const px = (x - cx) * k, pz = -(z - cz) * k; i ? s.lineTo(px, pz) : s.moveTo(px, pz); });
    s.closePath();
    return s;
  };
  const slab = (k, y, h, col) => parts.push(paint(new THREE.ExtrudeGeometry(shapeOf(k), { depth: h, bevelEnabled: false }).rotateX(-Math.PI / 2).translate(0, y, 0), col));

  slab(1.0, -1.5, 2.4, BASE);                 // stone base, sunk into the slope
  slab(0.995, 0.9, eave - 0.9, MARBLE);       // walls
  slab(1.02, eave - 0.6, 0.6, TRIM);          // cornice band
  slab(1.03, eave, 1.2, SLATE);               // roof tiers: a stepped hip
  slab(0.85, eave + 1.2, 1.6, SLATE);
  slab(0.66, eave + 2.8, 1.6, SLATE);
  slab(0.45, eave + 4.4, 1.2, SLATE);

  // tower at the outline vertex nearest Main Street (largest z = furthest south), pulled in so it overlaps the block
  let best = outer[0]; for (const p of outer) if (p[1] > best[1]) best = p;
  const T = 7.5, tx = (best[0] - cx) * 0.86, tz = (best[1] - cz) * 0.86, H = 25;
  const at = g => g.translate(tx, 0, tz);
  const box = (w, h, d, y, col, ox = 0, oz = 0) => parts.push(paint(at(new THREE.BoxGeometry(w, h, d).translate(ox, y + h / 2, oz)), col));
  box(T + 0.8, 2.4, T + 0.8, -1.5, BASE);
  box(T, H - 0.9, T, 0.9, MARBLE_DARK);
  box(T + 0.4, 0.5, T + 0.4, eave - 0.6, TRIM);
  box(T + 0.6, 0.7, T + 0.6, H, TRIM);
  // belfry openings: two tall dark arched recesses on each face (boxes plus half-cylinder heads), a hair proud
  const arch = (w, h, y, face, off) => {
    const d = 0.12, nx = [0, 1, 0, -1][face], nz = [1, 0, -1, 0][face], px = off * nz, pz = -off * nx;
    const g1 = new THREE.BoxGeometry(face % 2 ? d : w, h, face % 2 ? w : d).translate(0, y + h / 2, 0);
    const g2 = new THREE.CylinderGeometry(w / 2, w / 2, d, 10, 1, false, 0, Math.PI).rotateX(Math.PI / 2).rotateZ(-Math.PI / 2).rotateY(face % 2 ? Math.PI / 2 : 0).translate(0, y + h, 0);
    for (const g of [g1, g2]) parts.push(paint(at(g.translate(nx * (T / 2 + 0.02) + px, 0, nz * (T / 2 + 0.02) + pz)), DARK));
  };
  for (let f = 0; f < 4; f++) { arch(1.3, 3.2, H - 6, f, -1.5); arch(1.3, 3.2, H - 6, f, 1.5); arch(0.8, 1.6, H * 0.45, f, 0); }
  // round-arched entry on the street (south) face of the tower
  arch(2.6, 2.6, 0.9, 0, 0);
  // steep pyramidal cap in orange tile, with a small finial
  const cap = 9;
  parts.push(paint(at(new THREE.ConeGeometry((T + 1.2) * Math.SQRT1_2, cap, 4, 1).rotateY(Math.PI / 4).translate(0, H + 0.7 + cap / 2, 0)), TILE));
  box(0.25, 1.6, 0.25, H + 0.7 + cap - 0.3, DARK);

  const geo = mergeGeometries(parts.map(g => { g = g.index ? g.toNonIndexed() : g; for (const k of Object.keys(g.attributes)) if (!['position', 'normal', 'color'].includes(k)) g.deleteAttribute(k); return g; }));
  geo.computeVertexNormals();
  const mesh = new THREE.Mesh(geo, material);
  mesh.position.set(cx, y0, cz);
  return mesh;
}
