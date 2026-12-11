// buildings.js: every ordinary building, extruded from its OSM footprint.
//
// - Each building stands on a level pad: the median ground height along its outline. Walls start below the lowest
//   ground point so nothing floats on a slope; facade details are measured from the pad so doors and floors line up.
// - Flat roofs get a parapet. roof:shape gabled / hipped / pyramidal get a simple pitched roof over the footprint's
//   minimum-area rectangle (only when the footprint is close to that rectangle; otherwise flat).
// - Everything is batched into ~250 m chunks: one merged geometry and one draw call per chunk, all sharing ONE
//   ShaderMaterial. The shader draws windows, floor lines, a base course and a cornice band from per-vertex attributes
//   (no textures, no extra geometry), and fades the detail out with distance before it can shimmer.
// - Landmark ids (src/landmarks/) are skipped here; they still collide via their footprint.
import * as THREE from 'three';
import { U, LIGHT, FOG, palette } from './look.js';
import { toPts, hash, area, Grid, inside } from './geom.js';

const CHUNK = 250;
const SMALL = new Set(['house', 'detached', 'semidetached_house', 'terrace', 'bungalow', 'shed', 'garage', 'hut', 'cabin']);

// Per vertex: position, normal, color, aFac (u along the wall, v above the pad, wall top above the pad, kind),
// aStyle (floor height, window width, bay width, span of whole bays). kind 0 = roof, 1 = facade, 2 = plain wall.
class Batch {
  constructor() { this.P = []; this.N = []; this.C = []; this.F = []; this.S = []; this.M = []; this.cur = [0, -1]; } // cur: [material id, door u or -1]
  tri(verts, n, col, fac = [], style = NO_STYLE) { // verts: [[x, y, z], [u, v]?]
    for (const [p, uv] of verts) {
      this.P.push(...p); this.N.push(...n); this.C.push(...col);
      this.F.push(uv ? uv[0] : 0, uv ? uv[1] : 0, fac[0] ?? 0, fac[1] ?? 0); this.S.push(...style); this.M.push(this.cur[0], this.cur[1]);
    }
  }
  quad(a, b, c, d, n, col, fac, style) { this.tri([a, b, c, a, c, d], n, col, fac, style); }
  mesh(material) {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.P, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(this.N, 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(this.C, 3));
    g.setAttribute('aFac', new THREE.Float32BufferAttribute(this.F, 4));
    g.setAttribute('aStyle', new THREE.Float32BufferAttribute(this.S, 4));
    g.setAttribute('aMat', new THREE.Float32BufferAttribute(this.M, 2));
    g.computeBoundingSphere();
    return new THREE.Mesh(g, material);
  }
}
const NO_STYLE = [3.6, 0, 1, 0];
const rgb = (hex, k = 1) => { const c = new THREE.Color(hex); return [c.r * k, c.g * k, c.b * k]; };

// Outward wall normal of edge a->b (outer rings are counter-clockwise in x/z, holes the other way; fetch_campus.py
// orients them), so this points away from the solid for both.
const outward = (a, b) => { const dx = b[0] - a[0], dz = b[1] - a[1], L = Math.hypot(dx, dz) || 1; return [dz / L, 0, -dx / L]; };

// Miter-offset a ring by d metres toward its solid side.
function inset(r, d) {
  return r.map((p, i) => {
    const n1 = outward(r[(i - 1 + r.length) % r.length], p), n2 = outward(p, r[(i + 1) % r.length]);
    let mx = n1[0] + n2[0], mz = n1[2] + n2[2]; const ml = Math.hypot(mx, mz) || 1; mx /= ml; mz /= ml;
    const k = d / Math.max(0.5, mx * n1[0] + mz * n1[2]);
    return [p[0] - mx * k, p[1] - mz * k];
  });
}

// A box standing on y0, centred on (cx, cz), long side along (ux, uz): half sizes hl x hd, height h. Plain walls.
function block(B, cx, cz, ux, uz, hl, hd, y0, h, col) {
  const vx = -uz, vz = ux, y1 = y0 + h;
  const c = (s, t) => [cx + ux * s + vx * t, cz + uz * s + vz * t];
  const p = [c(-hl, -hd), c(hl, -hd), c(hl, hd), c(-hl, hd)];
  for (let i = 0; i < 4; i++) {
    const a = p[i], b = p[(i + 1) % 4], dx = b[0] - a[0], dz = b[1] - a[1], L = Math.hypot(dx, dz) || 1;
    const n = [-dz / L, 0, dx / L];
    B.quad([[a[0], y0, a[1]]], [[b[0], y0, b[1]]], [[b[0], y1, b[1]]], [[a[0], y1, a[1]]], n, col, [0, 2]);
  }
  B.quad([[p[0][0], y1, p[0][1]]], [[p[1][0], y1, p[1][1]]], [[p[2][0], y1, p[2][1]]], [[p[3][0], y1, p[3][1]]], [0, 1, 0], col, [0, 2]);
}

// Walls of one ring from y0 to y1. Window bays are centred on each wall, so corners never cut a window in half.
// doors: a set of edge indices that get an entrance in their middle bay, with a canopy and a step in front.
function walls(B, r, y0, y1, base, top, col, kind, style, doors = null, trimCol = null) {
  const bay = style[2];
  for (let i = 0; i < r.length; i++) {
    const a = r[i], b = r[(i + 1) % r.length], L = Math.hypot(b[0] - a[0], b[1] - a[1]);
    if (L < 0.05) continue;
    const count = Math.max(0, Math.floor((L - 1) / bay)), o = (L - count * bay) / 2, st = [style[0], style[1], bay, count * bay];
    const v0 = y0 - base, v1 = y1 - base;
    const door = doors && doors.has(i) && count >= 1 ? Math.floor(count / 2) * bay + bay / 2 : -1;
    B.cur[1] = door;
    const n = outward(a, b);
    B.quad([[a[0], y0, a[1]], [-o, v0]], [[b[0], y0, b[1]], [L - o, v0]], [[b[0], y1, b[1]], [L - o, v1]], [[a[0], y1, a[1]], [-o, v1]],
      n, col, [top, kind], st);
    B.cur[1] = -1;
    if (door >= 0 && trimCol) { // canopy over the door and a stone step, as small boxes standing out from the wall
      const t = (o + door) / L, px = a[0] + (b[0] - a[0]) * t, pz = a[1] + (b[1] - a[1]) * t, ux = (b[0] - a[0]) / L, uz = (b[1] - a[1]) / L;
      const kind0 = B.cur[0]; B.cur[0] = 0;
      block(B, px + n[0] * 0.6, pz + n[2] * 0.6, ux, uz, 1.4, 0.6, base + 2.75, 0.22, trimCol);
      block(B, px + n[0] * 0.55, pz + n[2] * 0.55, ux, uz, 1.3, 0.55, base - 0.4, 0.55, rgb('#a8a296'));
      B.cur[0] = kind0;
    }
  }
}

function cap(B, rings, y, col) {
  const V = THREE.Vector2, contour = rings[0].map(p => new V(p[0], p[1])), holes = rings.slice(1).map(r => r.map(p => new V(p[0], p[1])));
  const all = [contour, ...holes].flat();
  for (const f of THREE.ShapeUtils.triangulateShape(contour, holes)) B.tri(f.map(i => [[all[i].x, y, all[i].y]]), [0, 1, 0], col);
}

// Minimum-area rectangle over the convex hull edges: [cx, cz, ux, uz (long axis), L, W].
function obb(r) {
  let best = null;
  for (let i = 0; i < r.length; i++) {
    const a = r[i], b = r[(i + 1) % r.length], L = Math.hypot(b[0] - a[0], b[1] - a[1]);
    if (L < 0.5) continue;
    const ux = (b[0] - a[0]) / L, uz = (b[1] - a[1]) / L;
    let s0 = Infinity, s1 = -Infinity, t0 = Infinity, t1 = -Infinity;
    for (const p of r) { const s = p[0] * ux + p[1] * uz, t = -p[0] * uz + p[1] * ux; s0 = Math.min(s0, s); s1 = Math.max(s1, s); t0 = Math.min(t0, t); t1 = Math.max(t1, t); }
    if (!best || (s1 - s0) * (t1 - t0) < best.A) best = { A: (s1 - s0) * (t1 - t0), ux, uz, s: (s0 + s1) / 2, t: (t0 + t1) / 2, L: s1 - s0, W: t1 - t0 };
  }
  const { ux, uz, s, t } = best, cx = s * ux - t * uz, cz = s * uz + t * ux;
  return best.L >= best.W ? [cx, cz, ux, uz, best.L, best.W, best.A] : [cx, cz, -uz, ux, best.W, best.L, best.A];
}

// Gabled, hipped or pyramidal roof over the rectangle, ridge along the long axis, 0.4 m overhang.
function pitchedRoof(B, box, shape, eave, rise, wallCol, roofCol, base) {
  const [cx, cz, ux, uz, L0, W0] = box, ov = 0.4, L = L0 / 2 + ov, W = W0 / 2 + ov;
  const at = (s, t, y) => [cx + ux * s - uz * t, eave + y, cz + uz * s + ux * t];
  const half = shape === 'gabled' ? L : shape === 'pyramidal' ? 0 : Math.max(0, L - W);
  const ridge = rise * (W / (W0 / 2)); // the overhang continues the slope down past the eave line
  const yE = rise - ridge;
  const face = (a, b, c, d) => { // planar quad (or triangle when c == d), normal from its corners
    const e1 = new THREE.Vector3(...b).sub(new THREE.Vector3(...a)), e2 = new THREE.Vector3(...c).sub(new THREE.Vector3(...a));
    let n = e1.cross(e2).normalize(); if (n.y < 0) n.negate();
    B.tri([[a], [b], [c]], n.toArray(), roofCol);
    if (c !== d) B.tri([[a], [c], [d]], n.toArray(), roofCol);
  };
  const r0 = at(-half, 0, rise), r1 = at(half, 0, rise);
  face(at(-L, -W, yE), at(L, -W, yE), r1, r0);
  face(at(L, W, yE), at(-L, W, yE), r0, r1);
  if (shape === 'gabled') { // gable end walls, on the wall plane
    for (const sgn of [-1, 1]) {
      const a = at(sgn * L0 / 2, -W0 / 2, 0), b = at(sgn * L0 / 2, W0 / 2, 0), c = at(sgn * L0 / 2, 0, rise);
      B.tri([[a, [0, a[1] - base]], [b, [0, b[1] - base]], [c, [0, c[1] - base]]], [ux * sgn, 0, uz * sgn], wallCol, [0, 2]);
    }
  } else {
    face(at(L, -W, yE), at(L, W, yE), r1, r1);
    face(at(-L, W, yE), at(-L, -W, yE), r0, r0);
  }
}

export function buildBuildings(data, heightAt, skip = new Set()) {
  const chunks = new Map(), grid = new Grid(16), records = [];
  let extruded = 0;
  for (const b of data.buildings) {
    const rings = b.rings.map(toPts), outer = rings[0];
    // level pad: median ground along the outline (sampled every ~4 m)
    const g = [];
    for (let i = 0; i < outer.length; i++) {
      const p = outer[i], q = outer[(i + 1) % outer.length], n = Math.max(1, Math.ceil(Math.hypot(q[0] - p[0], q[1] - p[1]) / 4));
      for (let k = 0; k < n; k++) g.push(heightAt(p[0] + (q[0] - p[0]) * k / n, p[1] + (q[1] - p[1]) * k / n));
    }
    g.sort((x, y) => x - y);
    const base = g[g.length >> 1], foot = g[0] - 0.6, top = base + b.h;
    let x0 = Infinity, z0 = Infinity, x1 = -Infinity, z1 = -Infinity;
    for (const [x, z] of outer) { x0 = Math.min(x0, x); z0 = Math.min(z0, z); x1 = Math.max(x1, x); z1 = Math.max(z1, z); }
    const rec = { id: b.id, name: b.name, rings, base, top, h: b.h, box: [x0, z0, x1, z1] };
    records.push(rec);
    grid.add(rec, x0, z0, x1, z1);
    if (skip.has(b.id) || skip.has(String(b.id).replace(/p\d+$/, ''))) continue; // a landmark replaces its roof-level parts too
    extruded++;

    const key = `${Math.floor((x0 + x1) / 2 / CHUNK)},${Math.floor((z0 + z1) / 2 / CHUNK)}`;
    if (!chunks.has(key)) chunks.set(key, new Batch());
    const B = chunks.get(key), j = hash(b.id);
    // Ursinus wall styles: a named style, else brick on campus, else a painted house colour for small town
    // buildings, else the town default. Each building jitters its value a little.
    const ar = Math.abs(area(outer));
    const small = SMALL.has(b.kind) || (!b.c && ar < 260 && b.h < 12);
    const wallHex = b.st ? palette.styles[b.st] : b.c ? palette.styles.fieldstone
      : small ? palette.houses[Math.floor(hash(b.id + 'h') * palette.houses.length)] : palette.wall;
    const wc = new THREE.Color(wallHex), whsl = {}; wc.getHSL(whsl);
    const wall = new THREE.Color().setHSL(whsl.h, whsl.s, whsl.l + (j - 0.5) * 2 * palette.wallJitter).toArray();
    // facade grammar: floor height from levels, window size and rhythm varied per building
    const fh = b.lv ? Math.min(5, Math.max(2.8, (b.h - 1.5) / b.lv)) : small ? 2.9 : 3.6;
    const glassy = palette.glassy.includes(b.st);
    const ww = glassy ? 2.6 : small ? 1.0 : 1.2 + hash(b.id + 'w') * 0.8, style = [fh, ww, ww + (glassy ? 0.25 : small ? 1.8 : 1.1 + hash(b.id + 'b') * 1.4), 0];

    // wall material for the shader: 0 paint/stucco, 1 brick, 2 rough stone, 3 cut stone, 4 clapboard, 5 curtain wall
    const mat = b.st ? (palette.mats[b.st] ?? 0) : b.c ? 2 : small ? (wallHex === palette.houses[2] ? 1 : 4) : 0;
    B.cur[0] = mat;
    // entrances on the longest wall, and on the second longest for big buildings (not on LiDAR roof-level parts)
    const edges = outer.map((p, i) => [Math.hypot(outer[(i + 1) % outer.length][0] - p[0], outer[(i + 1) % outer.length][1] - p[1]), i]).sort((x, y) => y[0] - x[0]);
    const doors = b.part ? null : new Set(edges.slice(0, ar > 600 ? 2 : 1).filter(e => e[0] > 4).map(e => e[1]));
    const trimCol = rgb(small ? palette.trim : mat === 1 ? '#d8d2c6' : '#6c6863');
    const roofShape = b.roof || (small ? 'gabled' : null); // houses get a gable even when OSM has no roof:shape
    const box = roofShape ? obb(outer) : null;
    const pitched = box && rings.length === 1 && area(outer) / box[6] > 0.72;
    // LiDAR gives the measured eave; else a pitch of 28-35 degrees over the short side
    const riseOf = bx => b.eave != null ? Math.max(1, b.h - b.eave) : Math.min(bx[5] / 2 * Math.tan(THREE.MathUtils.degToRad(small ? 35 : 28)), b.h * 0.45);
    if (b.roof && !pitched && rings.length === 1 && b.eave != null) {
      // pitched roof over an irregular footprint: a hip "skirt" from the outline at the eave up to an inset outline
      const rise = Math.max(1, b.h - b.eave), eave = top - rise;
      const halfW = Math.max(1.5, 2 * Math.abs(area(outer)) / outer.reduce((L, p, i) => L + Math.hypot(outer[(i + 1) % outer.length][0] - p[0], outer[(i + 1) % outer.length][1] - p[1]), 0));
      const inn = inset(outer, Math.min(halfW * 0.85, rise / Math.tan(THREE.MathUtils.degToRad(25))));
      rings.forEach((r, k) => walls(B, r, foot, eave, base, eave - base, wall, 1, style, k ? null : doors, trimCol));
      const rc = rgb(palette.roofPitched, 0.92 + j * 0.16);
      for (let i = 0; i < outer.length; i++) {
        const n = (i + 1) % outer.length, a = outer[i], c = outer[n], ia = inn[i], ic = inn[n];
        const e1 = new THREE.Vector3(c[0] - a[0], 0, c[1] - a[1]), e2 = new THREE.Vector3(ia[0] - a[0], rise, ia[1] - a[1]);
        const nn = e1.clone().cross(e2).normalize(); if (nn.y < 0) nn.negate();
        B.quad([[a[0], eave, a[1]]], [[c[0], eave, c[1]]], [[ic[0], top, ic[1]]], [[ia[0], top, ia[1]]], nn.toArray(), rc);
      }
      cap(B, [inn], top, rc);
    } else if (pitched) {
      const rise = riseOf(box), eave = top - rise;
      rings.forEach((r, k) => walls(B, r, foot, eave, base, eave - base, wall, 1, style, k ? null : doors, trimCol));
      if (small && box[4] > 6) { const [bx, bz, ux, uz, L] = box, d = L * 0.28 * (j < 0.5 ? 1 : -1); // a brick chimney
        const m0 = B.cur[0]; B.cur[0] = 0; block(B, bx + ux * d, bz + uz * d, ux, uz, 0.35, 0.35, eave, rise + 1.1, rgb('#8a4434')); B.cur[0] = m0; }
      pitchedRoof(B, box, roofShape, eave, rise, wall, rgb(palette.roofPitched, 0.92 + j * 0.16), base);
    } else if (area(outer) > 80) { // flat roof with a 0.7 m parapet
      const par = top + 0.7, trim = rgb(palette.trim), ins = rings.map(r => inset(r, 0.3));
      rings.forEach((r, k) => walls(B, r, foot, par, base, par - base, wall, 1, style, k ? null : doors, trimCol));
      for (const r of ins) walls(B, [...r].reverse(), top, par, base, 0, trim, 2, NO_STYLE); // inner face, facing the roof
      rings.forEach((r, k) => { const s = ins[k]; // parapet top
        for (let i = 0; i < r.length; i++) { const n = (i + 1) % r.length;
          B.quad([[r[i][0], par, r[i][1]]], [[r[n][0], par, r[n][1]]], [[s[n][0], par, s[n][1]]], [[s[i][0], par, s[i][1]]], [0, 1, 0], trim); } });
      cap(B, ins, top, rgb(palette.roof, 0.94 + j * 0.12));
      if (ar > 300 && !small) { // rooftop units: a few grey boxes where the roof has room
        const m0 = B.cur[0]; B.cur[0] = 0;
        for (let k = 0, put = 0; k < 12 && put < Math.min(4, ar / 500 + 1); k++) {
          const x = x0 + (x1 - x0) * (0.2 + 0.6 * hash(b.id + 'u' + k)), z = z0 + (z1 - z0) * (0.2 + 0.6 * hash(b.id + 'v' + k));
          if (!inside(ins, x, z) || !inside(ins, x + 3, z + 3) || !inside(ins, x - 3, z - 3)) continue;
          block(B, x, z, 1, 0, 1.2 + hash(b.id + k) * 1.5, 1 + hash(b.id + 'w' + k), top, 1.1 + hash(b.id + 'h' + k), rgb('#b4b7b9')); put++;
        }
        B.cur[0] = m0;
      }
    } else {
      rings.forEach((r, k) => walls(B, r, foot, top, base, top - base, wall, 1, style, k ? null : doors, trimCol));
      cap(B, rings, top, rgb(palette.roof));
    }
  }

  const material = buildingMaterial(), group = new THREE.Group();
  let triangles = 0;
  for (const B of chunks.values()) { const m = B.mesh(material); triangles += B.P.length / 9; group.add(m); }
  return { group, grid, records, material, stats: { buildings: extruded, chunks: chunks.size, drawCalls: chunks.size, triangles } };
}

// The ONE material for every extruded building. Restyle the facade here (window shapes, bands, glass) or add more
// window types keyed on an extra attribute; keep it a single shared material.
function buildingMaterial() {
  return new THREE.ShaderMaterial({
    side: THREE.DoubleSide,
    vertexColors: true,
    uniforms: { ...U, uTrim: { value: new THREE.Color(palette.trim) }, uBase: { value: new THREE.Color(palette.base) }, uGlass: { value: new THREE.Color(palette.glass) } },
    vertexShader: /* glsl */`
      attribute vec4 aFac, aStyle; attribute vec2 aMat;
      varying vec3 vWorld, vN, vCol; varying vec4 vFac, vStyle; varying vec2 vMat;
      void main() {
        vWorld = position; vN = normal; vCol = color; vFac = aFac; vStyle = aStyle; vMat = aMat;
        gl_Position = projectionMatrix * viewMatrix * vec4(position, 1.0);
      }`,
    // Facade detail, all procedural (no textures): per-material wall surface (brick coursing, fieldstone, cut stone,
    // clapboard), framed windows with sills, lintels and mullions (arched heads on stone buildings, shutters on
    // houses), entrances with a frame and transom, and slate or shingle courses on pitched roofs. Everything fine
    // fades to its average colour with distance (fwidth) so nothing shimmers.
    fragmentShader: /* glsl */`${LIGHT}${FOG}
      uniform vec3 uTrim, uBase, uGlass, uSkyMid;
      varying vec3 vWorld, vN, vCol; varying vec4 vFac, vStyle; varying vec2 vMat;
      float h12(vec2 p) { vec3 q = fract(vec3(p.xyx) * .1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
      vec2 h22(vec2 p) { return vec2(h12(p), h12(p + 17.3)); }
      // irregular stones: distance to the nearest cell edge (mortar) and the cell id
      vec3 stones(vec2 p) {
        vec2 i = floor(p), f = fract(p); float d1 = 9., d2 = 9.; vec2 id = vec2(0);
        for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) {
          vec2 g = vec2(x, y), o = 0.15 + 0.7 * h22(i + g), r = g + o - f; float d = dot(r, r);
          if (d < d1) { d2 = d1; d1 = d; id = i + g; } else if (d < d2) d2 = d;
        }
        return vec3(sqrt(d2) - sqrt(d1), id);
      }
      vec3 wallSurface(vec3 col, float mat, float u, float v, float det) {
        if (mat < 0.5) { // paint / stucco: faint mottling
          return col * (1.0 + det * 0.05 * (h12(floor(vec2(u, v) * 3.0)) - 0.5));
        } else if (mat < 1.5) { // brick: 21.5 x 7.7 cm courses, running bond, pale mortar, per-brick tone
          float row = floor(v / 0.077), uu = u / 0.215 + 0.5 * mod(row, 2.0);
          float fw = fwidth(v / 0.077) + 1e-4, mx = min(fract(v / 0.077), fract(uu) * 2.8);
          float mortar = 1.0 - smoothstep(0.08, 0.08 + fw * 1.5, mx);
          vec3 b = col * (0.86 + 0.26 * h12(vec2(floor(uu), row)));
          return mix(col, mix(b, vec3(0.62, 0.6, 0.55), mortar * 0.7), det);
        } else if (mat < 2.5) { // fieldstone: irregular stones in brown and grey, dark recessed joints
          vec3 c = stones(vec2(u * 2.1, v * 3.0));
          float k = h12(c.yz), fw = fwidth(u * 2.1) + 1e-4;
          vec3 st = col * (0.72 + 0.5 * k);
          st = mix(st, vec3(dot(st, vec3(0.33))), 0.35 * h12(c.yz + 3.1)); // some stones greyer
          float joint = 1.0 - smoothstep(0.05, 0.05 + fw * 2.0, c.x);
          return mix(col, mix(st, col * 0.45, joint * 0.8), det);
        } else if (mat < 3.5) { // cut stone (ashlar): 45 cm courses, 0.6-1.2 m blocks, thin joints
          float row = floor(v / 0.45), uu = u / (0.6 + 0.6 * h12(vec2(row, 3.0))) + h12(vec2(row, 7.0));
          float fw = fwidth(v / 0.45) + 1e-4, j = min(fract(v / 0.45), fract(uu) * 2.0);
          float joint = 1.0 - smoothstep(0.04, 0.04 + fw * 2.0, j);
          vec3 b = col * (0.92 + 0.14 * h12(vec2(floor(uu), row)));
          return mix(col, mix(b, col * 0.72, joint * 0.7), det);
        } else if (mat < 4.5) { // clapboard: 18 cm boards, each shadowed under the lap above
          float f = fract(v / 0.18);
          return mix(col, col * (0.84 + 0.18 * smoothstep(0.0, 0.35, f)), det);
        }
        // curtain wall: spandrel panels between the glass rows
        return col * (1.0 - det * 0.04 * step(0.5, fract(v / 0.9)));
      }
      void main() {
        vec3 n = normalize(vN), col = vCol;
        float u = vFac.x, v = vFac.y, top = vFac.z, kind = vFac.w, mat = vMat.x, door = vMat.y;
        float fwv = max(fwidth(u), fwidth(v)) + 1e-4;
        float det = 1.0 - smoothstep(0.08, 0.35, fwv);  // fine detail fades with distance
        if (kind < 0.5) {
          // roofs: slate / shingle courses on pitched faces, gravel mottling on flat ones
          if (n.y < 0.97) {
            float y = vWorld.y / 0.26, along = (vWorld.x * n.z - vWorld.z * n.x) / 0.32 + 0.5 * mod(floor(y), 2.0);
            float ln = 1.0 - smoothstep(0.0, 0.12 + fwidth(y), fract(y)), gap = 1.0 - smoothstep(0.0, 0.08 + fwidth(along), fract(along));
            col *= 1.0 - det * (0.18 * ln + 0.08 * gap) + det * 0.08 * (h12(vec2(floor(along), floor(y))) - 0.5);
          } else col *= 1.0 + det * 0.08 * (h12(floor(vWorld.xz * 2.0)) - 0.5);
        } else {
          float edge = 1.0 - smoothstep(0.55 - fwv, 0.55 + fwv, v);
          if (kind < 1.5) col = wallSurface(col, mat, u, v, det);
          col = mix(col, uBase * (mat > 1.5 && mat < 3.5 ? 0.85 : 1.0), edge); // base course
          if (kind < 1.5) {
            col = mix(col, uTrim * (mat == 1.0 || mat == 4.0 ? 1.0 : 0.82), smoothstep(top - 0.5 - fwv, top - 0.5 + fwv, v)); // cornice band
            float fh = vStyle.x, ww = vStyle.y, bay = vStyle.z, span = vStyle.w;
            float fl = floor(v / fh), fy = v - fl * fh;
            col *= 1.0 - 0.06 * det * step(0.5, fl) * (1.0 - smoothstep(0.05, 0.05 + fwv, abs(fy - 0.06))) * step(mat, 0.5); // floor lines (stucco only)
            float wh = fh * (mat > 4.5 ? 0.72 : 0.52), cx = (fract(u / bay) - 0.5) * bay, cy = fy - fh * 0.3 - wh * 0.5;
            vec2 q = abs(vec2(cx, cy)) - vec2(ww, wh) * 0.5;
            float d = max(q.x, q.y);
            bool arched = mat > 1.5 && mat < 3.5 && ww < 2.2;
            if (arched && cy > wh * 0.5 - ww * 0.5) d = length(vec2(cx, cy - (wh * 0.5 - ww * 0.5))) - ww * 0.5; // round head
            float on = step(0.0, u) * step(u, span) * step(0.6, v) * step(v, top - 0.9);
            float inDoor = door >= 0.0 && abs(u - door) < bay * 0.5 && fl < 0.5 ? 1.0 : 0.0;
            on *= 1.0 - inDoor;
            float glass = (1.0 - smoothstep(-fwv, fwv, d + 0.06)) * on;
            float frame = (1.0 - smoothstep(-fwv, fwv, d - 0.07)) * on - glass;
            // mullions: a vertical bar, and a meeting rail at 60 % height (sash windows)
            float bars = (1.0 - smoothstep(0.03, 0.03 + fwv, abs(cx))) + (1.0 - smoothstep(0.03, 0.03 + fwv, abs(cy - wh * 0.1)));
            bars = clamp(bars, 0.0, 1.0) * glass * det * (mat > 4.5 ? 0.0 : 1.0);
            // sill below and (square windows) a lintel above, both a bit wider than the window
            float sill = on * det * step(abs(cx), ww * 0.5 + 0.1) * step(abs(cy + wh * 0.5 + 0.07), 0.07);
            float lint = on * det * (arched ? 0.0 : 1.0) * step(abs(cx), ww * 0.5 + 0.12) * step(abs(cy - wh * 0.5 - 0.1), 0.1) * step(0.5, mat) * step(mat, 3.5);
            // shutters on clapboard houses
            float shut = on * det * step(3.5, mat) * step(mat, 4.5) * step(ww * 0.5 + 0.05, abs(cx)) * step(abs(cx), ww * 0.5 + 0.45) * step(abs(cy), wh * 0.5);
            vec3 trim = mat > 0.5 && mat < 3.5 ? mix(col, uTrim, 0.65) : uTrim;
            vec3 g = mix(uGlass, uSkyMid, 0.25 + 0.25 * smoothstep(-wh * 0.5, wh * 0.5, cy));
            g = mix(g, uSkyMid, 0.3 * pow(1.0 - abs(dot(n, normalize(cameraPosition - vWorld))), 2.0));
            vec3 near = mix(mix(col, uTrim, frame), g, glass);
            near = mix(near, uTrim, bars);
            near = mix(near, trim * 1.05, clamp(sill + lint, 0.0, 1.0));
            near = mix(near, vec3(0.13, 0.2, 0.16), shut);
            // entrance: a frame, a door (Ursinus red on campus, dark green on houses) and a glass transom
            if (inDoor > 0.5) {
              float dx = abs(u - door), dw = mat > 4.5 ? 1.6 : 0.95;
              float frm = step(dx, dw + 0.15) * step(v, 3.0), dr = step(dx, dw) * step(v, 2.35), tr = step(dx, dw) * step(2.45, v) * step(v, 2.9);
              vec3 dc = mat > 3.5 && mat < 4.5 ? vec3(0.12, 0.2, 0.15) : mat > 4.5 ? g : vec3(0.42, 0.06, 0.1);
              near = mix(near, trim, frm); near = mix(near, dc * (1.0 - 0.15 * step(abs(dx - dw * 0.5), 0.02)), dr); near = mix(near, g, tr);
            }
            vec3 far = mix(col, uGlass, on * ww * wh / (bay * fh) * 0.8);
            col = mix(far, near, max(det, 0.35));
          }
        }
        gl_FragColor = vec4(fog(twoTone(col, n, 1.0), vWorld), 1.0);
        #include <colorspace_fragment>
      }`,
  });
}
