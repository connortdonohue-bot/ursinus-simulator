// landmarks/bomberger.js: Bomberger Memorial Hall (1891-92, Frank R. Watson, Richardsonian Romanesque).
//
// v2. Sources: the 2024 LiDAR (tower top 28.6 m above ground at the west corner, about (-18.5, 6.5); front gable
// peak on the south side near (1, 21); main ridge about 19 m, eaves about 11 m) and the official interactive tour
// (light grey rough stone, grey slate roof, a steep front gable with a big group of arched windows over a
// round-arched entry with red doors, a square tower left of the gable with a red-brown pyramidal cap, a round
// turret on the right).
// One merged geometry, one draw call. v3: drawn with the landmark kit's material, so the stone is rock-faced ashlar
// and the roofs show slate courses.
import { MAT, landmarkMaterial } from './kit.js';
const STONE = '#a39f96', STONE_D = '#8f8b83', TRIM = '#c4c0b6', SLATE = '#55575b', CAP = '#9c4a35', DARK = '#2a2d33', DOOR = '#8e1c22';

export default function bomberger({ THREE, building, paint, mergeGeometries, material }) {
  const parts = [];
  const outer = building.rings[0];
  let cx = 0, cz = 0; for (const [x, z] of outer) { cx += x; cz += z; } cx /= outer.length; cz /= outer.length;
  const L = ([x, z]) => [x - cx, z - cz]; // world -> local
  const EAVE = 11, RIDGE = Math.max(16, Math.min(20, building.h));
  const SURF = { [STONE]: MAT.ashlar, [STONE_D]: MAT.ashlar, [SLATE]: MAT.shingle, [CAP]: MAT.shingle, [DARK]: MAT.glass };
  const add = (g, col) => {
    g = paint(g, col); const n = g.attributes.position.count, m = new Float32Array(n * 2);
    for (let i = 0; i < n; i++) m[i * 2] = SURF[col] ?? MAT.plain;
    g.setAttribute('aM', new THREE.BufferAttribute(m, 2)); parts.push(g);
  };

  // ---- main block: footprint walls to the eave, base course, cornice
  const shape = (k = 1) => { const s = new THREE.Shape(); outer.map(L).forEach(([x, z], i) => i ? s.lineTo(x * k, -z * k) : s.moveTo(x * k, -z * k)); s.closePath(); return s; };
  const slab = (k, y, h, col) => add(new THREE.ExtrudeGeometry(shape(k), { depth: h, bevelEnabled: false }).rotateX(-Math.PI / 2).translate(0, y, 0), col);
  slab(1.01, -1.5, 2.6, STONE_D);
  slab(1.0, 1.1, EAVE - 1.1, STONE);
  slab(1.015, EAVE - 0.4, 0.45, TRIM);

  // ---- hipped slate roof: skirt from the outline at the eave up to an inset outline at the ridge
  const ring = outer.map(L), n = ring.length;
  let A = 0, P = 0; for (let i = 0; i < n; i++) { const a = ring[i], b = ring[(i + 1) % n]; A += a[0] * b[1] - b[0] * a[1]; P += Math.hypot(b[0] - a[0], b[1] - a[1]); }
  const sgn = Math.sign(A) || 1;
  const k = Math.min(0.8, 1 - Math.min(9, Math.abs(A) / P * 1.6) / 30); // shrink toward the centroid
  const top = ring.map(([x, z]) => [x * 0.3, z * 0.3]);
  const pos = [];
  for (let i = 0; i < n; i++) {
    const a = ring[i], b = ring[(i + 1) % n], c = top[(i + 1) % n], d = top[i];
    const q = [[a[0], EAVE, a[1]], [b[0], EAVE, b[1]], [c[0], RIDGE, c[1]], [d[0], RIDGE, d[1]]];
    for (const t of [0, 1, 2, 0, 2, 3, 0, 2, 1, 0, 3, 2]) pos.push(...q[t]); // both windings: seen from any side
  }
  const roof = new THREE.BufferGeometry(); roof.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  add(roof, SLATE);
  add(new THREE.ExtrudeGeometry(new THREE.Shape(top.map(([x, z]) => new THREE.Vector2(x, -z))), { depth: 0.2, bevelEnabled: false }).rotateX(-Math.PI / 2).translate(0, RIDGE, 0), SLATE);

  const g0 = parts.length;
  // ---- south front gable (LiDAR peak near (1, 21)): a gable wall with a steep slate gable roof behind it
  const [gx, gz] = L([1, 18]), GW = 15, GP = 22.5, GD = 14;
  const gable = new THREE.Shape(); gable.moveTo(-GW / 2, 0); gable.lineTo(GW / 2, 0); gable.lineTo(GW / 2, EAVE); gable.lineTo(0, GP); gable.lineTo(-GW / 2, EAVE); gable.closePath();
  add(new THREE.ExtrudeGeometry(gable, { depth: GD, bevelEnabled: false }).translate(gx, 0, gz - GD + 2.2), STONE);
  for (const s of [-1, 1]) { // the two slopes of the gable roof, a little proud
    const len = Math.hypot(GW / 2, GP - EAVE) + 0.6, g = new THREE.BoxGeometry(len, 0.35, GD + 0.6);
    g.rotateZ(s * Math.atan2(GP - EAVE, GW / 2)).translate(gx - s * GW / 4, (EAVE + GP) / 2 + 0.25, gz - GD / 2 + 2.2);
    add(g, SLATE);
  }
  // front face details (z = front of the gable): arched window group, rose-ish oculus, round-arched entry
  const fz = gz + 2.25;
  const archWin = (x, y, w, h, col = DARK) => {
    add(new THREE.BoxGeometry(w, h, 0.12).translate(gx + x, y + h / 2, fz), col);
    add(new THREE.CylinderGeometry(w / 2, w / 2, 0.12, 12, 1, false, Math.PI / 2, Math.PI).rotateX(Math.PI / 2).translate(gx + x, y + h, fz), col);
  };
  archWin(0, 9.5, 2.2, 5.2); archWin(-2.4, 9.5, 1.5, 4.2); archWin(2.4, 9.5, 1.5, 4.2);
  archWin(-5.2, 4.5, 1.0, 2.2); archWin(5.2, 4.5, 1.0, 2.2);
  add(new THREE.BoxGeometry(5.2, 0.5, 0.5).translate(gx, 8.6, fz + 0.15), TRIM);           // string course
  // projecting entrance porch: a small stone gable with a deep round arch over the red doors (tour photo)
  const PW = 7.4, PD = 3.6, PE = 5.2, PP = 8.2, pz = fz + PD;
  const porch = new THREE.Shape(); porch.moveTo(-PW / 2, 0); porch.lineTo(PW / 2, 0); porch.lineTo(PW / 2, PE); porch.lineTo(0, PP); porch.lineTo(-PW / 2, PE); porch.closePath();
  const hole = new THREE.Path(); hole.moveTo(-1.8, 0.2); hole.lineTo(1.8, 0.2); hole.lineTo(1.8, 3.0); hole.absarc(0, 3.0, 1.8, 0, Math.PI, false); hole.lineTo(-1.8, 0.2); porch.holes.push(hole);
  add(new THREE.ExtrudeGeometry(porch, { depth: PD, bevelEnabled: false, curveSegments: 10 }).translate(gx, 0, fz), STONE);
  for (const s of [-1, 1]) {
    const len = Math.hypot(PW / 2, PP - PE) + 0.4, g = new THREE.BoxGeometry(len, 0.3, PD + 0.4);
    g.rotateZ(s * Math.atan2(PP - PE, PW / 2)).translate(gx - s * PW / 4, (PE + PP) / 2 + 0.2, fz + PD / 2);
    add(g, SLATE);
  }
  add(new THREE.BoxGeometry(3.6, 2.9, 0.1).translate(gx, 1.55, fz + 0.6), DOOR);              // the red doors, set back
  add(new THREE.CylinderGeometry(1.8, 1.8, 0.1, 12, 1, false, Math.PI / 2, Math.PI).rotateX(Math.PI / 2).translate(gx, 3.0, fz + 0.6), DARK); // fanlight
  add(new THREE.BoxGeometry(PW + 1.2, 0.5, 2.4).translate(gx, 0.0, pz + 1.0), STONE_D);        // front steps
  add(new THREE.BoxGeometry(PW + 2.2, 0.5, 1.4).translate(gx, -0.4, pz + 2.6), STONE_D);

  // turn the gable to face along the real front (the footprint's south-west facade runs at about 29.5 degrees) and
  // stand it against that facade, about 12 m right of the tower, a little proud of the wall (tour photo)
  { const phi = -0.515, n = [Math.sin(phi), Math.cos(phi)], [fx, fz2] = L([-12.1 + n[0] * 0.6, 17.4 + n[1] * 0.6]);
    for (let i = g0; i < parts.length; i++) parts[i].translate(-gx, 0, -gz).rotateY(phi).translate(fx - n[0] * 2.25, 0, fz2 - n[1] * 2.25); }

  // ---- tower at the west corner (LiDAR top 28.6 m at about (-18.5, 6.5))
  const [tx, tz] = L([-18.5, 6.5]), T = 6, TH = 21, CAPH = 7.6;
  const tb = (w, h, d, y, col, ox = 0, oz = 0) => add(new THREE.BoxGeometry(w, h, d).translate(tx + ox, y + h / 2, tz + oz), col);
  tb(T + 0.6, 2.6, T + 0.6, -1.5, STONE_D);
  tb(T, TH - 1.1, T, 1.1, STONE);
  tb(T + 0.4, 0.45, T + 0.4, EAVE - 0.4, TRIM);
  tb(T + 0.5, 0.6, T + 0.5, TH, TRIM);
  for (let f = 0; f < 4; f++) { // paired arched belfry openings on every face
    const nx = [0, 1, 0, -1][f], nz = [1, 0, -1, 0][f];
    for (const o of [-1.2, 1.2]) {
      const px = nx * (T / 2 + 0.03) + o * nz, pz = nz * (T / 2 + 0.03) - o * nx, w = 1.1, h = 3.4, y = TH - 5;
      add(new THREE.BoxGeometry(nz ? w : 0.1, h, nz ? 0.1 : w).translate(tx + px, y + h / 2, tz + pz), DARK);
      add(new THREE.CylinderGeometry(w / 2, w / 2, 0.1, 10, 1, false, Math.PI / 2, Math.PI).rotateX(Math.PI / 2).rotateY(nz ? 0 : Math.PI / 2).translate(tx + px, y + h, tz + pz), DARK);
    }
  }
  add(new THREE.ConeGeometry((T + 1.0) * Math.SQRT1_2, CAPH, 4, 1).rotateY(Math.PI / 4).translate(tx, TH + 0.6 + CAPH / 2, tz), CAP);
  tb(0.2, 1.4, 0.2, TH + 0.6 + CAPH - 0.3, DARK);

  // ---- round turret right of the front (east end of the south facade)
  const [rx, rz] = L([8.5, 18.5]);
  add(new THREE.CylinderGeometry(2.4, 2.5, 13.5, 16).translate(rx, 13.5 / 2 - 1, rz), STONE);
  add(new THREE.ConeGeometry(2.8, 5, 16).translate(rx, 12.5 + 2.5, rz), SLATE);

  const geo = mergeGeometries(parts.map(g => { g = g.index ? g.toNonIndexed() : g; for (const k of Object.keys(g.attributes)) if (!['position', 'color', 'aM'].includes(k)) g.deleteAttribute(k); return g; }));
  geo.computeVertexNormals();
  const mesh = new THREE.Mesh(geo, landmarkMaterial()); void material;
  mesh.position.set(cx, building.base, cz);
  return mesh;
}
