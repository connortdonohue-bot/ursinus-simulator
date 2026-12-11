// landmarks/patterson.js: Patterson Field, the football, soccer, lacrosse and track stadium (built from the
// OSM grandstand, w1580819398, but it draws the whole bowl).
//
// Sources: the OSM pitch outline (an oval of about 169 x 97 m, frame below), the 2024 LiDAR (a flat bowl about 7.6 m
// below campus), the Ursinus athletics facilities page (turf and track replaced in summer 2023; football, soccer,
// lacrosse and track) and the tour's "Patterson Field" panorama: green turf with white football lines and blue
// lacrosse lines, a red track, yellow football goalposts, a soccer goal, a red bear's-head logo at midfield (drawn here as the Ursinus shield instead), black
// banners on the fence ("URSINUS COLLEGE", "THIS IS BEAR COUNTRY", "URSINUS ATHLETICS"), the home grandstand in
// alternating gold and red sections under a cream press box signed "URSINUS" and "HOME OF THE BEARS", low aluminium
// visitor bleachers, a scoreboard behind the west end and tall light poles. Guesses: the number of lanes (6), where
// the poles and scoreboard stand, and the visitor bleachers' size. The midfield shield is drawn here, not
// copied from the college's bear artwork.
import { MAT, makeKit, collideRects } from './kit.js';

const TURF = '#3f8a3c', TURF_D = '#377d35', TRACK = '#b24a3b', WHITE = '#f2f2ee', GOLD = '#e0b13a', RED = '#a3243a';
const BLUE = '#5c8fd6', DARK = '#1e1f22', ALU = '#b9bec4', CREAM = '#e6dcc4', YEL = '#f3cf2b';
const ANGLE = -0.4589;
const CV = -10;                    // the track's centre line, in v
const STR = 84.39 / 2, R0 = 36.5;  // half the straight, inner radius
const LANES = 6, LW = 1.22;

// a point on an oval of radius r around the track: t runs 0..1 once round
function oval(r, n = 72) {
  const pts = [], L = 4 * STR + 2 * Math.PI * r;
  for (let i = 0; i < n; i++) {
    let d = (i / n) * L;
    if (d < 2 * STR) { pts.push([-STR + d, CV - r]); continue; } d -= 2 * STR;
    if (d < Math.PI * r) { const a = -Math.PI / 2 + d / r; pts.push([STR + r * Math.cos(a), CV + r * Math.sin(a)]); continue; } d -= Math.PI * r;
    if (d < 2 * STR) { pts.push([STR - d, CV + r]); continue; } d -= 2 * STR;
    const a = Math.PI / 2 + d / r; pts.push([-STR + r * Math.cos(a), CV + r * Math.sin(a)]);
  }
  return pts;
}

export default function patterson(ctx) {
  const k = makeKit(ctx, { origin: [216.9, -299.6], angle: ANGLE });
  const { box, prism, quad, cyl, sign } = k;
  const { building } = ctx;
  const G = ctx.heightAt(216.9, -299.6) - building.base;   // the bowl's level, in the model's y
  const flat = (u0, v0, u1, v1, y, hex) => quad([u0, y, v0], [u1, y, v0], [u1, y, v1], [u0, y, v1], hex, MAT.plain);

  // ---- track and infield
  const RO = R0 + LANES * LW;
  prism(oval(RO + 4), G - 2, G + 0.02, '#7d7f78', MAT.concrete, 0);          // apron
  prism(oval(RO), G - 2, G + 0.05, TRACK, MAT.plain);
  prism(oval(R0), G - 2, G + 0.07, TURF, MAT.plain);
  for (let l = 1; l < LANES; l++) {                                           // lane lines
    const o = oval(R0 + l * LW, 96);
    for (let i = 0; i < o.length; i++) {
      const [a, b] = [o[i], o[(i + 1) % o.length]], dx = b[0] - a[0], dz = b[1] - a[1], L = Math.hypot(dx, dz), nx = -dz / L * 0.03, nz = dx / L * 0.03;
      quad([a[0] - nx, G + 0.06, a[1] - nz], [b[0] - nx, G + 0.06, b[1] - nz], [b[0] + nx, G + 0.06, b[1] + nz], [a[0] + nx, G + 0.06, a[1] + nz], WHITE, MAT.plain);
    }
  }
  // football field: 100 yd between goal lines, 10-yd end zones, 53 1/3 yd wide
  const YD = 0.9144, HL = 50 * YD, EZ = 60 * YD, HW = 26.67 * YD, y = G + 0.085;
  for (let i = 0; i < 12; i++) flat(-EZ + i * 10 * YD, CV - HW, -EZ + (i + 1) * 10 * YD, CV + HW, y - 0.005, i % 2 ? TURF : TURF_D); // mowing stripes
  flat(-EZ, CV - HW - 0.06, EZ, CV - HW + 0.06, y, WHITE); flat(-EZ, CV + HW - 0.06, EZ, CV + HW + 0.06, y, WHITE);
  for (let yd = -60; yd <= 60; yd += 5) {
    if (Math.abs(yd) === 55) continue;
    flat(yd * YD - 0.06, CV - HW, yd * YD + 0.06, CV + HW, y, WHITE);
    if (Math.abs(yd) < 50) for (let j = 1; j < 5; j++) for (const hv of [-HW + 0.6, -3.08, 3.08 - 0.6, HW - 1.2]) flat((yd + j) * YD - 0.05, CV + hv, (yd + j) * YD + 0.05, CV + hv + 0.6, y, WHITE);
  }
  flat(-0.08, CV - HW, 0.08, CV + HW, y + 0.003, GOLD);                                                       // gold 50-yard line
  flat(-HL, CV + 7.5, HL, CV + 7.62, y + 0.002, BLUE); flat(-HL, CV - 7.62, HL, CV - 7.5, y + 0.002, BLUE);       // lacrosse lines

  // ---- goalposts and soccer goals
  for (const s of [-1, 1]) {
    const gu = s * (EZ + 0.4);
    box(gu - 0.12, CV - 0.12, gu + 0.12, CV + 0.12, G, G + 3.05, YEL, MAT.plain);
    box(gu - 0.08, CV - 2.82, gu + 0.08, CV + 2.82, G + 3.0, G + 3.15, YEL, MAT.plain);
    for (const sv of [-1, 1]) box(gu - 0.06, CV + sv * 2.82 - 0.06, gu + 0.06, CV + sv * 2.82 + 0.06, G + 3.0, G + 9.1, YEL, MAT.plain);
    const su = s * (HL + 1);                                                  // soccer goal on the goal line
    for (const sv of [-1, 1]) box(su - 0.06, CV + sv * 3.66 - 0.06, su + 0.06, CV + sv * 3.66 + 0.06, G, G + 2.44, WHITE, MAT.plain);
    box(su - 0.06, CV - 3.72, su + 0.06, CV + 3.72, G + 2.38, G + 2.5, WHITE, MAT.plain);
    quad([su + s * 1.8, G, CV - 3.66], [su + s * 1.8, G, CV + 3.66], [su, G + 2.44, CV + 3.66], [su, G + 2.44, CV - 3.66], '#dfe3e6', MAT.rail, 0.2);
  }

  // ---- fence with banners on both sides of the track
  for (const sv of [-1, 1]) {
    const fv = CV + sv * (RO + 3.2);
    box(-STR - 6, fv - 0.04, STR + 6, fv + 0.04, G, G + 1.3, DARK, MAT.plain);
    box(-STR - 6, fv - 0.03, STR + 6, fv + 0.03, G + 1.3, G + 2.2, ALU, MAT.rail, 0.12);
  }
  const fvH = CV + RO + 3.2, face = 'v0';
  sign('URSINUS COLLEGE', -40, G + 0.65, fvH, face, 14, 0.9, { color: GOLD, font: "'Anton', Impact, sans-serif" });
  sign('THIS IS BEAR COUNTRY', -14, G + 0.65, fvH, face, 18, 0.9, { color: GOLD, font: "'Anton', Impact, sans-serif" });
  sign('URSINUS ATHLETICS', 30, G + 0.65, fvH, face, 16, 0.9, { color: GOLD, font: "'Anton', Impact, sans-serif" });

  // ---- home grandstand: 12 rows in five gold and red sections, a front wall, the press box on top
  const H0 = 41.8, ROWS = 12, RD = 0.82, RH = 0.44, gu0 = -18.6, gu1 = 12.1;
  box(gu0, H0, gu1, H0 + 0.4, G, G + 1.2, '#8f8a80', MAT.concrete);
  for (let r = 0; r < ROWS; r++) {
    const v0 = H0 + r * RD, yy = G + 1.0 + r * RH;
    for (let sct = 0; sct < 5; sct++) {
      const u0 = gu0 + (gu1 - gu0) * sct / 5 + 0.25, u1 = gu0 + (gu1 - gu0) * (sct + 1) / 5 - 0.25;
      box(u0, v0, u1, v0 + RD, G, yy, sct % 2 ? RED : GOLD, MAT.plain, 0, { skip: ['b'] });
    }
    box(gu0, v0, gu0 + 0.25, v0 + RD, G, yy + 0.05, '#8f8a80', MAT.concrete);          // aisles
    box(gu1 - 0.25, v0, gu1, v0 + RD, G, yy + 0.05, '#8f8a80', MAT.concrete);
  }
  const top = G + 1.0 + ROWS * RH, vb = H0 + ROWS * RD;
  box(gu0, vb, gu1, vb + 2.2, G, top, '#8f8a80', MAT.concrete);                         // back walkway
  box(gu0, vb + 2.1, gu1, vb + 2.2, top, top + 1.05, ALU, MAT.rail, 0.12);
  for (let u = gu0 + 2; u < gu1; u += 4) box(u - 0.15, vb + 1.8, u + 0.15, vb + 2.1, G, top, '#7d786f', MAT.concrete); // under-stand posts
  // press box
  const p0 = -7.5, p1 = 8.5, pv0 = vb - 0.4, pv1 = vb + 4.4, py = top;
  box(p0, pv0, p1, pv1, py, py + 3.4, CREAM, MAT.plain, 0, { top: '#9a9a96', topMat: MAT.plain });
  box(p0 + 0.6, pv0 - 0.06, p1 - 0.6, pv0, py + 1.0, py + 2.4, '#3b4752', MAT.glass, 1.6);
  box(p0 - 0.3, pv0 - 0.35, p1 + 0.3, pv1 + 0.3, py + 3.4, py + 3.6, '#7d7a72', MAT.plain);
  box(p0 + 2, pv0 - 0.1, p1 - 2, pv0, py + 3.6, py + 4.6, '#6a1424', MAT.plain);
  sign('URSINUS', (p0 + p1) / 2, py + 4.1, pv0 - 0.1, 'v0', 6.5, 0.85, { color: GOLD, font: "'Anton', Impact, sans-serif" });
  sign('HOME OF THE BEARS', (p0 + p1) / 2, py + 0.5, pv0, 'v0', 11, 0.75, { color: GOLD, bg: '#4a0f1a', font: "'Anton', Impact, sans-serif" });
  box(p0 - 0.4, pv0 - 1.2, p1 + 0.4, pv0 - 1.1, py, py + 1.0, ALU, MAT.rail, 0.12);

  // ---- visitor bleachers on the far side (aluminium)
  const V0 = CV - RO - 5.2;
  for (let r = 0; r < 8; r++) box(-15, V0 - (r + 1) * 0.8, 15, V0 - r * 0.8, G, G + 0.5 + r * 0.38, r % 2 ? '#a9aeb3' : ALU, MAT.metal, 0.6, { skip: ['b'] });
  box(-15, V0 - 6.5, 15, V0 - 6.4, G + 3.5, G + 4.5, ALU, MAT.rail, 0.12);

  // ---- light poles, scoreboard, team benches
  for (const [u, v] of [[-62, CV + RO + 6], [0, CV + RO + 7.5], [62, CV + RO + 6], [-62, CV - RO - 6], [0, CV - RO - 13], [62, CV - RO - 6]]) {
    cyl(u, v, 0.32, G, G + 24, '#8e9398', MAT.metal, 8);
    const out = v > CV ? 1 : -1;
    box(u - 1.8, v - 0.4 * out - 0.25, u + 1.8, v - 0.4 * out + 0.25, G + 23.2, G + 25.4, '#3a3d40', MAT.rail, 0.45);
    box(u - 1.8, v - 0.4 * out - 0.3, u + 1.8, v - 0.4 * out + 0.3, G + 23.4, G + 23.6, '#2a2c2f', MAT.plain);
  }
  const su = -(STR + R0 + LANES * LW + 6);
  for (const dv of [-2.5, 2.5]) box(su - 0.25, CV + dv - 0.25, su + 0.25, CV + dv + 0.25, G, G + 5, '#55585c', MAT.metal);
  box(su - 0.5, CV - 4.5, su + 0.1, CV + 4.5, G + 4.5, G + 8.5, DARK, MAT.plain);
  box(su - 0.5, CV - 4.5, su + 0.1, CV + 4.5, G + 8.5, G + 9.6, '#6a1424', MAT.plain);
  sign('URSINUS', su + 0.1, G + 9.05, CV, 'u1', 6, 0.9, { color: GOLD, font: "'Anton', Impact, sans-serif" });
  sign('HOME 00  GUEST 00', su + 0.1, G + 6.6, CV, 'u1', 7.5, 1.2, { color: '#ffb02e' });
  for (const s of [-1, 1]) box(s * 12 - 10, CV + HW + 3.2, s * 12 + 10, CV + HW + 3.8, G + 0.3, G + 0.75, ALU, MAT.metal, 0.6); // team benches

  collideRects(building, k, [[gu0, H0, gu1, vb + 2.2], [-15, V0 - 6.5, 15, V0]]);
  const group = k.mesh();
  group.add(midfieldMark(ctx.THREE, k, G + 0.1, building.base));
  return group;
}

// The midfield mark: the Ursinus shield (red, gold rim, white "U") over an "URSINUS" wordmark, painted flat on the
// turf and drawn on a canvas so it stays crisp. Its top points away from the home stand, so it reads from there.
function midfieldMark(THREE, k, y, base) {
  const S = 1024, cv = document.createElement('canvas'); cv.width = cv.height = S;
  const g = cv.getContext('2d'), tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 8;
  const shield = (x, t, w, h) => {                      // flat top, straight sides, curving to a point
    g.beginPath(); g.moveTo(x - w / 2, t); g.lineTo(x + w / 2, t); g.lineTo(x + w / 2, t + h * 0.5);
    g.bezierCurveTo(x + w / 2, t + h * 0.8, x + w * 0.18, t + h * 0.92, x, t + h);
    g.bezierCurveTo(x - w * 0.18, t + h * 0.92, x - w / 2, t + h * 0.8, x - w / 2, t + h * 0.5); g.closePath();
  };
  const draw = () => {
    g.clearRect(0, 0, S, S);
    shield(512, 40, 640, 760); g.fillStyle = '#111111'; g.fill();          // black outline
    shield(512, 64, 592, 706); g.fillStyle = '#fcb034'; g.fill();          // gold rim
    shield(512, 92, 536, 642); g.fillStyle = '#98012e'; g.fill();          // Ursinus red
    g.fillStyle = '#ffffff'; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.font = "520px 'Anton', Impact, 'Arial Black', sans-serif"; g.fillText('U', 512, 400);
    g.font = "150px 'Anton', Impact, 'Arial Black', sans-serif";
    g.lineWidth = 16; g.strokeStyle = '#111111'; g.strokeText('URSINUS', 512, 905);
    g.fillStyle = '#fcb034'; g.fillText('URSINUS', 512, 905);
    tex.needsUpdate = true;
  };
  draw(); if (document.fonts) document.fonts.ready.then(draw);
  const geo = new THREE.PlaneGeometry(19, 19); geo.rotateX(-Math.PI / 2);
  const mat = new THREE.MeshBasicMaterial({ map: tex, transparent: true, alphaTest: 0.4, color: 0xdcdcdc,
    polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2, depthWrite: false });
  const m = new THREE.Mesh(geo, mat), [x, z] = k.W(0, CV);
  m.position.set(x, y, z); m.rotation.y = -ANGLE; m.renderOrder = 1;
  return m;
}
