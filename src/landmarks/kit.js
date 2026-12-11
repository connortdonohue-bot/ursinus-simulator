// landmarks/kit.js: a small modelling kit for hand-built landmarks, plus their shared textured material.
//
// Model in the building's own frame: u along its main axis, v across it, y up from the level pad (building.base).
// makeKit(ctx, { origin: [x, z], angle }) maps (u, v) to world x/z as x = ox + u cos a - v sin a, z = oz + u sin a +
// v cos a (tools/lidar_frame.py prints a footprint and its LiDAR heights in exactly this frame).
//
// Every part carries a colour and a surface id (MAT). The material draws the surface procedurally from world
// position (brick coursing, fieldstone, cedar siding, glass with mullions, metal panels...), so a plain box reads as
// the right material with no textures and few triangles. Signs (lettering) go to a second mesh with a canvas atlas.
// Budget per landmark: <= 20k triangles, <= 3 draw calls (the body, the signs).
import * as THREE from 'three';
import { U, LIGHT, FOG, palette } from '../look.js';

export const MAT = { plain: 0, brick: 1, fieldstone: 2, ashlar: 3, wood: 4, glass: 5, metal: 6, tile: 7, seam: 8, concrete: 9, grass: 10, block: 11, paving: 12, shingle: 13, rail: 14, coursed: 15 };

let shared = null;
export function landmarkMaterial() {
  if (shared) return shared;
  shared = new THREE.ShaderMaterial({
    side: THREE.DoubleSide,
    vertexColors: true,
    uniforms: { ...U, uGlass: { value: new THREE.Color(palette.glass) } },
    vertexShader: /* glsl */`
      attribute vec2 aM;
      varying vec3 vCol, vN, vWorld; varying vec2 vM;
      void main() {
        vCol = color; vM = aM;
        vec4 wp = modelMatrix * vec4(position, 1.0); vWorld = wp.xyz;
        vN = normalize(mat3(modelMatrix) * normal);
        gl_Position = projectionMatrix * viewMatrix * wp;
      }`,
    fragmentShader: /* glsl */`${LIGHT}${FOG}
      uniform vec3 uGlass, uSkyMid, uSkyTop;
      varying vec3 vCol, vN, vWorld; varying vec2 vM;
      float h12(vec2 p) { vec3 q = fract(vec3(p.xyx) * .1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
      vec2 h22(vec2 p) { return vec2(h12(p), h12(p + 17.3)); }
      vec3 stones(vec2 p) {
        vec2 i = floor(p), f = fract(p); float d1 = 9., d2 = 9.; vec2 id = vec2(0);
        for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) {
          vec2 g = vec2(x, y), o = 0.15 + 0.7 * h22(i + g), r = g + o - f; float d = dot(r, r);
          if (d < d1) { d2 = d1; d1 = d; id = i + g; } else if (d < d2) d2 = d;
        }
        return vec3(sqrt(d2) - sqrt(d1), id);
      }
      float line(float x, float w, float fw) { return 1.0 - smoothstep(w, w + fw, abs(x)); }
      void main() {
        vec3 n = normalize(vN); if (!gl_FrontFacing) n = -n;
        vec3 col = vCol; float m = vM.x, p = vM.y;
        // planar coordinates: along the wall and up for walls, x/z for flat faces
        bool flr = abs(n.y) > 0.7;
        float u = flr ? vWorld.x : dot(vWorld.xz, normalize(vec2(-n.z, n.x) + 1e-5)), v = flr ? vWorld.z : vWorld.y;
        float fw = max(fwidth(u), fwidth(v)) + 1e-4, det = 1.0 - smoothstep(0.06, 0.3, fw);
        if (m < 0.5) {
          col *= 1.0 + det * 0.04 * (h12(floor(vec2(u, v) * 2.0)) - 0.5);
        } else if (m < 1.5) { // brick, running bond
          float row = floor(v / 0.077), uu = u / 0.215 + 0.5 * mod(row, 2.0), mx = min(fract(v / 0.077), fract(uu) * 2.8);
          float mortar = 1.0 - smoothstep(0.08, 0.08 + fwidth(v / 0.077) * 1.5, mx);
          vec3 b = col * (0.84 + 0.3 * h12(vec2(floor(uu), row)));
          col = mix(col, mix(b, vec3(0.66, 0.63, 0.58), mortar * 0.75), det);
        } else if (m < 2.5) { // fieldstone: grey, brown and rust stones, deep joints
          vec3 c = stones(vec2(u * 3.0, v * 4.6)); float k = h12(c.yz), k2 = h12(c.yz + 3.1);
          vec3 st = col * (0.62 + 0.6 * k);
          st = mix(st, st * vec3(1.18, 0.98, 0.82), step(0.72, k2)); // some warm, rusty stones
          st = mix(st, vec3(dot(st, vec3(0.33))), 0.4 * step(k2, 0.35));
          float joint = 1.0 - smoothstep(0.05, 0.05 + fwidth(u * 3.0) * 2.0, c.x);
          col = mix(col, mix(st, col * 0.42, joint * 0.85), det);
        } else if (m < 3.5) { // ashlar / cast stone
          float row = floor(v / 0.6), uu = u / 1.2 + 0.5 * mod(row, 2.0), j = min(fract(v / 0.6), fract(uu) * 2.0);
          float joint = 1.0 - smoothstep(0.03, 0.03 + fwidth(v / 0.6) * 2.0, j);
          col = mix(col, mix(col * (0.93 + 0.12 * h12(vec2(floor(uu), row))), col * 0.75, joint * 0.7), det);
        } else if (m < 4.5) { // cedar siding: 14 cm boards, each its own tone, a dark reveal between them
          float b = v / 0.14, row = floor(b), seg = floor(u / 3.7 + h12(vec2(row, 1.0)));
          float t = h12(vec2(row, seg));
          vec3 c = col * (0.72 + 0.55 * t) * vec3(1.0, 0.94 + 0.1 * h12(vec2(row, seg + 9.0)), 0.9 + 0.15 * t);
          float rev = 1.0 - smoothstep(0.06, 0.06 + fwidth(b) * 1.5, fract(b));
          col = mix(col, mix(c, col * 0.35, rev * 0.8), det);
        } else if (m < 5.5) { // glass: sky reflection, mullions every p m, transoms every 3.6 m
          vec3 vd = normalize(vWorld - cameraPosition), r = reflect(vd, n);
          vec3 sky = mix(uSkyMid, uSkyTop, clamp(r.y * 1.5, 0.0, 1.0));
          float fr = 0.25 + 0.6 * pow(1.0 - abs(dot(vd, n)), 3.0);
          vec3 g = mix(uGlass * 0.55, sky * 0.9, r.y > 0.0 ? fr : fr * 0.4);
          g *= 0.9 + 0.2 * h12(floor(vec2(u / max(p, 1.0), v / 3.6)));
          float mul = p > 0.0 ? max(line(fract(u / p + 0.5) - 0.5, 0.045 / p, fw / p), line(fract(v / 3.6 + 0.5) - 0.5, 0.03, fw / 3.6)) : 0.0;
          gl_FragColor = vec4(fog(mix(g, col, mul * det), vWorld), 1.0);
          #include <colorspace_fragment>
          return;
        } else if (m < 6.5) { // metal panel: vertical seams every p m, horizontal joints every 1.2 m
          float s = max(line(fract(u / max(p, 0.3) + 0.5) - 0.5, 0.02, fw), line(fract(v / 1.2 + 0.5) - 0.5, 0.01, fw) * 0.6);
          col = mix(col, col * 0.7, s * det);
        } else if (m < 7.5) { // the Kaleidoscope's slab: pale grey tiles, each with a weathered rust panel inside
          vec2 q = vec2(u / 0.95, v / 1.35); vec2 id = floor(q), f = fract(q); float k = h12(id), k2 = h12(id + 5.0);
          vec2 c = abs(f - 0.5 - (h22(id) - 0.5) * vec2(0.1, 0.08)) - vec2(0.28 + 0.1 * k2, 0.33 + 0.08 * k);
          float rust = 1.0 - smoothstep(-0.04, 0.04, max(c.x, c.y));
          vec3 rc = mix(vec3(0.36, 0.26, 0.21), vec3(0.5, 0.38, 0.3), k) * (0.8 + 0.35 * h12(floor(q * vec2(3.0, 4.0))));
          float joint = max(line(f.x, 0.012, fwidth(q.x)), line(f.y, 0.012, fwidth(q.y)));
          vec3 t = mix(col * (0.95 + 0.1 * k2), rc, rust * (0.65 + 0.35 * k));
          col = mix(mix(col, rc, 0.4), mix(t, col * 0.65, joint * 0.5), det);
        } else if (m < 8.5) { // standing seam roof
          col = mix(col, col * 0.78, line(fract(u / 0.5 + 0.5) - 0.5, 0.04, fwidth(u / 0.5)) * det);
        } else if (m < 9.5) { // concrete: faint form joints and tie holes
          float j = max(line(fract(u / 1.2 + 0.5) - 0.5, 0.008, fw), line(fract(v / 0.6 + 0.5) - 0.5, 0.008, fw));
          col = mix(col * (0.97 + 0.06 * h12(floor(vec2(u, v) * 0.8))), col * 0.85, j * det);
        } else if (m < 10.5) { // grass
          col *= 0.85 + 0.3 * h12(floor(vWorld.xz * 3.0)) * det;
        } else if (m < 11.5) { // split-face block, 40 x 20 cm
          float row = floor(v / 0.2), uu = u / 0.4 + 0.5 * mod(row, 2.0), j = min(fract(v / 0.2), fract(uu) * 2.0);
          float joint = 1.0 - smoothstep(0.05, 0.05 + fwidth(v / 0.2) * 1.5, j);
          col = mix(col, mix(col * (0.88 + 0.22 * h12(vec2(floor(uu), row))), col * 0.7, joint * 0.6), det);
        } else if (m < 12.5) { // pavers with darker bands
          float row = floor(v / 0.1), uu = u / 0.2 + 0.5 * mod(row, 2.0), j = min(fract(v / 0.1), fract(uu) * 2.0);
          col = mix(col, col * (0.85 + 0.3 * h12(vec2(floor(uu), row))) * (1.0 - 0.3 * (1.0 - smoothstep(0.06, 0.06 + fwidth(v / 0.1), j))), det);
        } else if (m < 13.5) { // asphalt shingles
          float y = (flr ? v : vWorld.y) / 0.14, along = u / 0.33 + 0.5 * mod(floor(y), 2.0);
          float ln = 1.0 - smoothstep(0.0, 0.12 + fwidth(y), fract(y));
          col *= 1.0 - det * 0.16 * ln + det * 0.1 * (h12(vec2(floor(along), floor(y))) - 0.5);
        } else if (m > 14.5) { // coursed rubble stone: rows of mixed height, blue-grey, brown and rust stones
          float rh = 0.24, row = floor(v / rh), rr = h12(vec2(row, 4.0));
          float sl = 0.35 + 0.6 * h12(vec2(row, 8.0)), uu = u / sl + rr * 7.0, id = floor(uu);
          float k = h12(vec2(id, row)), k2 = h12(vec2(id, row) + 2.7);
          vec3 st = col * (0.7 + 0.55 * k);
          st = mix(st, vec3(0.42, 0.44, 0.47) * (0.8 + 0.5 * k), step(0.55, k2) * 0.8);   // blue-grey stones
          st = mix(st, col * vec3(1.25, 0.95, 0.75), step(0.88, k2));                    // rusty ones
          float j = min(fract(v / rh) * 2.2, fract(uu) * 4.0);
          float joint = 1.0 - smoothstep(0.08, 0.08 + fwidth(v / rh) * 2.0, j);
          col = mix(col * 0.9, mix(st, vec3(0.7, 0.68, 0.64), joint * 0.7), det);
        } else { // railing: vertical pickets every 12 cm (alpha cut)
          if (det > 0.3 && fract(u / 0.12) > 0.35 && fract(v / 1.0) > 0.08 && fract(v / 1.0) < 0.92) discard;
        }
        gl_FragColor = vec4(fog(twoTone(col, n, 1.0), vWorld), 1.0);
        #include <colorspace_fragment>
      }`,
  });
  return shared;
}

export function makeKit({ building }, { origin, angle = 0 }) {
  const [ox, oz] = origin, ca = Math.cos(angle), sa = Math.sin(angle);
  const W = (u, v) => [ox + u * ca - v * sa, oz + u * sa + v * ca];
  const P = [], N = [], C = [], M = [];
  const col3 = hex => { const c = new THREE.Color(hex); return [c.r, c.g, c.b]; };
  let tris = 0;

  // a quad from 4 local points [u, y, v] (any winding: the material is two-sided)
  function quad(a, b, c, d, hex, mat = 0, param = 0) {
    const pts = [a, b, c, d].map(([u, y, v]) => { const [x, z] = W(u, v); return [x, y, z]; });
    const ab = [0, 1, 2].map(i => pts[1][i] - pts[0][i]), ac = [0, 1, 2].map(i => pts[2][i] - pts[0][i]);
    let n = [ab[1] * ac[2] - ab[2] * ac[1], ab[2] * ac[0] - ab[0] * ac[2], ab[0] * ac[1] - ab[1] * ac[0]];
    const L = Math.hypot(...n) || 1; n = n.map(x => x / L);
    const rgb = col3(hex);
    for (const i of [0, 1, 2, 0, 2, 3]) { P.push(...pts[i]); N.push(...n); C.push(...rgb); M.push(mat, param); }
    tris += 2;
  }
  function tri(a, b, c, hex, mat = 0, param = 0) { quad(a, b, c, c, hex, mat, param); tris -= 1; }

  // axis-aligned box in the local frame. skip: faces to leave out, e.g. 'b' (bottom), 't', 'u0', 'u1', 'v0', 'v1'
  function box(u0, v0, u1, v1, y0, y1, hex, mat = 0, param = 0, opts = {}) {
    const s = new Set(opts.skip || ['b']), top = opts.top ?? hex, tm = opts.topMat ?? (mat === MAT.glass ? MAT.plain : mat);
    if (!s.has('t')) quad([u0, y1, v0], [u1, y1, v0], [u1, y1, v1], [u0, y1, v1], top, tm, param);
    if (!s.has('b')) quad([u0, y0, v0], [u1, y0, v0], [u1, y0, v1], [u0, y0, v1], top, tm, param);
    if (!s.has('v0')) quad([u0, y0, v0], [u1, y0, v0], [u1, y1, v0], [u0, y1, v0], hex, mat, param);
    if (!s.has('v1')) quad([u0, y0, v1], [u1, y0, v1], [u1, y1, v1], [u0, y1, v1], hex, mat, param);
    if (!s.has('u0')) quad([u0, y0, v0], [u0, y0, v1], [u0, y1, v1], [u0, y1, v0], hex, mat, param);
    if (!s.has('u1')) quad([u1, y0, v0], [u1, y0, v1], [u1, y1, v1], [u1, y1, v0], hex, mat, param);
  }
  // box centred at (cu, cv), length along direction rot (radians in the local frame), depth across it
  function obox(cu, cv, len, dep, rot, y0, y1, hex, mat = 0, param = 0) {
    const cu_ = Math.cos(rot), su = Math.sin(rot), pt = (a, b) => [cu + a * cu_ - b * su, cv + a * su + b * cu_];
    const c = [pt(-len / 2, -dep / 2), pt(len / 2, -dep / 2), pt(len / 2, dep / 2), pt(-len / 2, dep / 2)];
    prism(c, y0, y1, hex, mat, param);
  }
  // extruded polygon [[u, v], ...]: walls and a top cap
  function prism(pts, y0, y1, hex, mat = 0, param = 0, opts = {}) {
    for (let i = 0; i < pts.length; i++) { const a = pts[i], b = pts[(i + 1) % pts.length]; quad([a[0], y0, a[1]], [b[0], y0, b[1]], [b[0], y1, b[1]], [a[0], y1, a[1]], hex, mat, param); }
    if (opts.noTop) return;
    const ix = THREE.ShapeUtils.triangulateShape(pts.map(([u, v]) => new THREE.Vector2(u, v)), []);
    for (const [a, b, c] of ix) tri([pts[a][0], y1, pts[a][1]], [pts[b][0], y1, pts[b][1]], [pts[c][0], y1, pts[c][1]], opts.top ?? hex, opts.topMat ?? (mat === MAT.glass ? 0 : mat), param);
  }
  function cyl(cu, cv, r, y0, y1, hex, mat = 0, seg = 10, cap = true) {
    for (let i = 0; i < seg; i++) {
      const a = (i / seg) * Math.PI * 2, b = ((i + 1) / seg) * Math.PI * 2;
      const pa = [cu + Math.cos(a) * r, cv + Math.sin(a) * r], pb = [cu + Math.cos(b) * r, cv + Math.sin(b) * r];
      quad([pa[0], y0, pa[1]], [pb[0], y0, pb[1]], [pb[0], y1, pb[1]], [pa[0], y1, pa[1]], hex, mat);
      if (cap) tri([cu, y1, cv], [pa[0], y1, pa[1]], [pb[0], y1, pb[1]], hex, mat);
    }
  }
  // gable roof over a rectangle; ridge along 'u' or 'v'; hip > 0 pulls the ridge ends in (a hipped roof)
  function gable(u0, v0, u1, v1, eave, ridge, along, hex, mat = MAT.shingle, o = 0.6, wall = null, hip = 0) {
    if (along === 'u') {
      const vm = (v0 + v1) / 2, a0 = u0 - o, a1 = u1 + o, r0 = u0 + hip, r1 = u1 - hip, dy = (ridge - eave) / ((v1 - v0) / 2) * o;
      quad([a0, eave - dy, v0 - o], [a1, eave - dy, v0 - o], [r1, ridge, vm], [r0, ridge, vm], hex, mat);
      quad([a0, eave - dy, v1 + o], [a1, eave - dy, v1 + o], [r1, ridge, vm], [r0, ridge, vm], hex, mat);
      if (hip > 0) { tri([a0, eave - dy, v0 - o], [a0, eave - dy, v1 + o], [r0, ridge, vm], hex, mat); tri([a1, eave - dy, v0 - o], [a1, eave - dy, v1 + o], [r1, ridge, vm], hex, mat); }
      else if (wall) for (const uu of [u0, u1]) tri([uu, eave, v0], [uu, eave, v1], [uu, ridge, vm], wall[0], wall[1]);
    } else {
      const um = (u0 + u1) / 2, a0 = v0 - o, a1 = v1 + o, r0 = v0 + hip, r1 = v1 - hip, dy = (ridge - eave) / ((u1 - u0) / 2) * o;
      quad([u0 - o, eave - dy, a0], [u0 - o, eave - dy, a1], [um, ridge, r1], [um, ridge, r0], hex, mat);
      quad([u1 + o, eave - dy, a0], [u1 + o, eave - dy, a1], [um, ridge, r1], [um, ridge, r0], hex, mat);
      if (hip > 0) { tri([u0 - o, eave - dy, a0], [u1 + o, eave - dy, a0], [um, ridge, r0], hex, mat); tri([u0 - o, eave - dy, a1], [u1 + o, eave - dy, a1], [um, ridge, r1], hex, mat); }
      else if (wall) for (const vv of [v0, v1]) tri([u0, eave, vv], [u1, eave, vv], [um, ridge, vv], wall[0], wall[1]);
    }
  }
  // punched windows on one face of a rectangle: side 'u0' | 'u1' | 'v0' | 'v1', running from t0 to t1 along it.
  // Each is a framed pane a little proud of the wall (frame, glass, sill); returns the count.
  function windows(rect, side, t0, t1, y0, h, w, spacing, opts = {}) {
    const [u0, v0, u1, v1] = rect, fixed = { u0, u1, v0, v1 }[side], s = side.endsWith('0') ? -1 : 1, onU = side[0] === 'u';
    const frame = opts.frame ?? '#e8e4da', fr = opts.fw ?? 0.09, mull = opts.mullion ?? 0;
    const k = Math.max(1, Math.floor((t1 - t0) / spacing)), off = (t1 - t0 - k * spacing) / 2;
    const at = (t, d, y0_, y1_, ww, hex, mat, param = 0) => {
      const a = fixed + s * d;
      if (onU) box(Math.min(fixed, a), t - ww / 2, Math.max(fixed, a), t + ww / 2, y0_, y1_, hex, mat, param, { skip: ['b', side === 'u0' ? 'u1' : 'u0'] });
      else box(t - ww / 2, Math.min(fixed, a), t + ww / 2, Math.max(fixed, a), y0_, y1_, hex, mat, param, { skip: ['b', side === 'v0' ? 'v1' : 'v0'] });
    };
    for (let i = 0; i < k; i++) {
      const t = t0 + off + spacing * (i + 0.5);
      at(t, 0.06, y0 - fr, y0 + h + fr, w + fr * 2, frame, MAT.plain);
      at(t, 0.1, y0, y0 + h, w, opts.glass ?? '#3a4650', MAT.glass, mull);
      if (opts.sill !== false) at(t, 0.16, y0 - fr - 0.12, y0 - fr, w + fr * 2 + 0.15, opts.sillCol ?? frame, MAT.plain);
    }
    return k;
  }

  // any three.js geometry built in local coordinates (x = u, y = up, z = v)
  function geom(g, hex, mat = 0, param = 0) {
    g = g.index ? g.toNonIndexed() : g; g.computeVertexNormals();
    const p = g.attributes.position, n = g.attributes.normal, rgb = col3(hex);
    for (let i = 0; i < p.count; i++) {
      const [x, z] = W(p.getX(i), p.getZ(i)); P.push(x, p.getY(i), z);
      N.push(n.getX(i) * ca - n.getZ(i) * sa, n.getY(i), n.getX(i) * sa + n.getZ(i) * ca); C.push(...rgb); M.push(mat, param);
    }
    tris += p.count / 3;
  }
  // a broadleaf tree: trunk and a lumpy crown, height h
  function tree(u, v, h, hex = '#5d7f3c') {
    cyl(u, v, 0.18 + h * 0.012, 0, h * 0.45, '#5a4636', 0, 6, false);
    const r = h * 0.24, g = new THREE.IcosahedronGeometry(r, 1); const pos = g.attributes.position;
    for (let i = 0; i < pos.count; i++) { const k = 0.85 + 0.3 * Math.abs(Math.sin(pos.getX(i) * 3.1 + pos.getZ(i) * 2.3 + pos.getY(i))); pos.setXYZ(i, pos.getX(i) * k + u, pos.getY(i) * k * 0.85 + h - r * 0.9, pos.getZ(i) * k + v); }
    geom(g, hex, MAT.plain);
  }

  // ---- signs: lettering drawn into a canvas atlas, shown on a second mesh
  const SW = 2048, signs = [], ops = [];
  const canvas = document.createElement('canvas'); canvas.width = SW; canvas.height = 1024;
  const g2 = canvas.getContext('2d');
  let row = 0;
  // text centred at local (u, y, v) on a face whose outward normal is the local direction `face` ('u0'...), w x h m
  function sign(text, u, y, v, face, w, h, opts = {}) {
    const H = opts.tall ? 512 : 128; // canvas rows: 128 px tall for a line of text, 512 for a big glyph
    if (row + H > 1024) return;
    const y0 = row; row += H;
    const pw = Math.min(SW, Math.round(H * w / h)); // keep the sign's aspect: this many canvas px across
    const draw = () => {
      g2.clearRect(0, y0, SW, H);
      if (opts.bg) { g2.fillStyle = opts.bg; g2.fillRect(0, y0, pw, H); }
      g2.fillStyle = opts.color || '#ffffff'; g2.textAlign = 'center'; g2.textBaseline = 'middle';
      const fs = H * (opts.size || 0.8); g2.font = `${opts.weight || ''} ${fs}px ${opts.font || "'Oak Sans', 'Helvetica Neue', Arial, sans-serif"}`;
      const tw = g2.measureText(text).width, k = Math.min(1, (pw - 8) / tw);
      g2.save(); g2.translate(pw / 2, y0 + H / 2 + H * 0.04); g2.scale(k, 1); g2.fillText(text, 0, 0); g2.restore();
    };
    ops.push(draw); draw();
    const d = 0.12 + (opts.out || 0), s = face.endsWith('0') ? -1 : 1, hw = w / 2;
    let a, b; // a: the left end as seen from outside, b: the right end
    if (face[0] === 'u') { const uu = u + s * d; a = [uu, v + hw * s]; b = [uu, v - hw * s]; }
    else { const vv = v + s * d; a = [u - hw * s, vv]; b = [u + hw * s, vv]; }
    const pts = [[...W(...a), y - h / 2], [...W(...b), y - h / 2], [...W(...b), y + h / 2], [...W(...a), y + h / 2]];
    signs.push({ pts, u1: pw / SW, v0: 1 - (y0 + H) / 1024, v1: 1 - y0 / 1024 });
  }

  function mesh() {
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
    geo.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3));
    geo.setAttribute('color', new THREE.Float32BufferAttribute(C, 3));
    geo.setAttribute('aM', new THREE.Float32BufferAttribute(M, 2));
    geo.computeBoundingSphere();
    const body = new THREE.Mesh(geo, landmarkMaterial());
    const group = new THREE.Group(); group.add(body); group.position.y = building.base;
    if (signs.length) {
      const sp = [], uv = [];
      for (const s of signs) {
        const q = s.pts.map(([x, z, y]) => [x, y, z]);
        for (const i of [0, 1, 2, 0, 2, 3]) sp.push(...q[i]);
        uv.push(0, s.v0, s.u1, s.v0, s.u1, s.v1, 0, s.v0, s.u1, s.v1, 0, s.v1);
      }
      const sg = new THREE.BufferGeometry();
      sg.setAttribute('position', new THREE.Float32BufferAttribute(sp, 3)); sg.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
      const tex = new THREE.CanvasTexture(canvas); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 4;
      document.fonts?.ready.then(() => { for (const f of ops) f(); tex.needsUpdate = true; });
      group.add(new THREE.Mesh(sg, new THREE.MeshBasicMaterial({ map: tex, transparent: true, alphaTest: 0.3, side: THREE.DoubleSide, depthWrite: false })));
    }
    return group;
  }
  return { W, quad, tri, box, obox, prism, cyl, gable, windows, sign, geom, tree, mesh, get tris() { return tris; } };
}

// Replace a landmark's collision outline with a set of rectangles in the kit's frame (e.g. to open a courtyard).
export function collideRects(building, kit, rects) {
  building.rings = rects.map(([u0, v0, u1, v1]) => [kit.W(u0, v0), kit.W(u1, v0), kit.W(u1, v1), kit.W(u0, v1)]);
}
