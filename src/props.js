// props.js: small hand-placed campus props that are not buildings. All merged into ONE mesh with the shared material.
//
// Positions are local metres (+x east, +z south, origin Bomberger Hall). Each says where it comes from.
// - LOVE statue: OSM way 774641298 ("Love Statue", tourism=artwork), centre at about (48, -165). Letter colours and
//   facing are a GUESS until checked against a photo.
// - Bear statue: "outside Schellhase Commons at the campus entrance" (landmark notes). Exact spot, size and pose are
//   from the tour: a bronze bear on a rough stone in the Schellhase entrance plaza. Pose is a guess.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { paint, solidMaterial } from './look.js';

export const PROPS = {
  love: { x: 48, z: -165, yaw: 0 },
  bear: { x: 70.9, z: 109.1, yaw: 0.6252 + Math.PI / 2 }, // in the Schellhase plaza (tour photo)
};

function clean(g) {
  g = g.index ? g.toNonIndexed() : g;
  for (const k of Object.keys(g.attributes)) if (!['position', 'normal', 'color'].includes(k)) g.deleteAttribute(k);
  return g;
}

// Block letters L, O (tilted), V, E on a plinth, built from boxes on a 1 m grid. ~3.6 m wide.
function love() {
  const parts = [], s = 0.9, d = 0.45, RED = '#c8102e', INNER = '#1d4f91', PLINTH = '#8d877c';
  const cell = (cx, cy, col, ox, oy, tilt = 0) => {
    const g = new THREE.BoxGeometry(s / 3, s / 3, d).translate(cx * s / 3 - s / 2 + s / 6, cy * s / 3 + s / 6, 0);
    if (tilt) g.rotateZ(tilt);
    parts.push(paint(g.translate(ox, oy, 0), col));
  };
  const glyph = (rows, ox, oy, tilt) => rows.forEach((row, j) => [...row].forEach((c, i) => { if (c === '#') cell(i, rows.length - 1 - j, RED, ox, oy, tilt); }));
  const L = ['#..', '#..', '###'], O = ['###', '#.#', '###'], V = ['#.#', '#.#', '.#.'], E = ['###', '##.', '###'];
  parts.push(paint(new THREE.BoxGeometry(2.2, 0.8, 0.8).translate(0, 0.4, 0), PLINTH));
  glyph(L, -0.48, 0.8 + s, 0); glyph(O, 0.48, 0.8 + s + 0.05, -0.3);
  glyph(V, -0.48, 0.8, 0); glyph(E, 0.48, 0.8, 0);
  parts.push(paint(new THREE.BoxGeometry(1.9, 0.02, d * 0.9).translate(0, 0.8 + s, 0), INNER)); // seam between rows
  return parts;
}

// A standing-on-all-fours bear from capsules and spheres, on a stone plinth. ~2.4 m long.
function bear() {
  const parts = [], BR = '#6b4f2e', DK = '#4a3720', PL = '#9a9184';
  parts.push(paint(new THREE.BoxGeometry(3.0, 1.0, 1.6).translate(0, 0.5, 0), PL));
  const y = 1.0;
  parts.push(paint(new THREE.CapsuleGeometry(0.55, 1.2, 4, 10).rotateZ(Math.PI / 2).translate(0, y + 1.05, 0), BR)); // body
  parts.push(paint(new THREE.SphereGeometry(0.62, 12, 8).translate(-0.45, y + 1.15, 0), BR));                        // shoulder hump
  parts.push(paint(new THREE.SphereGeometry(0.4, 12, 8).translate(-1.2, y + 1.05, 0), BR));                          // head
  parts.push(paint(new THREE.CapsuleGeometry(0.16, 0.25, 3, 8).rotateZ(Math.PI / 2).translate(-1.6, y + 0.95, 0), DK)); // snout
  for (const sz of [-1, 1]) parts.push(paint(new THREE.SphereGeometry(0.12, 8, 6).translate(-1.15, y + 1.42, sz * 0.25), DK)); // ears
  for (const [lx, lz] of [[-0.6, 0.3], [-0.6, -0.3], [0.6, 0.3], [0.6, -0.3]])
    parts.push(paint(new THREE.CapsuleGeometry(0.2, 0.55, 3, 8).translate(lx, y + 0.42, lz), BR));                   // legs
  return parts;
}

export function buildProps(heightAt) {
  const all = [];
  const place = (parts, { x, z, yaw }) => {
    const y = heightAt(x, z);
    for (const g of parts) all.push(clean(g.rotateY(yaw).translate(x, y, z)));
  };
  place(love(), PROPS.love);
  place(bear(), PROPS.bear);
  const geo = mergeGeometries(all);
  geo.computeVertexNormals();
  const mesh = new THREE.Mesh(geo, solidMaterial());
  return { mesh, stats: { props: Object.keys(PROPS), triangles: geo.attributes.position.count / 3 } };
}
