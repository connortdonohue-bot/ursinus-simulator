// minimap.js: a north-up map in the corner. The whole campus is drawn once to an offscreen canvas (1 px per 2 m);
// each frame copies a window around the player into the visible canvas and draws the player arrow on top.
import { palette } from './look.js';
import { toPts } from './geom.js';

const MPP = 2; // metres per offscreen pixel
const COL = { grass: '#cfe3bd', park: '#c6ddb2', wood: '#9fc08a', pitch: '#a9d48f', paving: '#e4e0d8', water: '#9cc3d6' };

export function installMinimap({ data, player }) {
  const view = document.getElementById('minimap');
  if (!view) return () => {};
  const t = data.terrain, W = Math.ceil(t.dx * (t.nx - 1) / MPP), H = Math.ceil(t.dz * (t.nz - 1) / MPP);
  const off = document.createElement('canvas'); off.width = W; off.height = H;
  const c = off.getContext('2d');
  const X = x => (x - t.x0) / MPP, Z = z => (z - t.z0) / MPP;
  const ring = r => { r.forEach(([x, z], i) => i ? c.lineTo(X(x), Z(z)) : c.moveTo(X(x), Z(z))); c.closePath(); };
  c.fillStyle = '#eef0e6'; c.fillRect(0, 0, W, H);
  for (const k of ['grass', 'park', 'wood', 'pitch', 'paving', 'water']) {
    c.fillStyle = COL[k];
    for (const a of data.areas) if (a.k === k) { c.beginPath(); a.rings.map(toPts).forEach(ring); c.fill('evenodd'); }
  }
  c.lineCap = c.lineJoin = 'round';
  for (const p of data.paths) {
    const pts = toPts(p.p);
    c.strokeStyle = p.k === 'road' ? '#ffffff' : '#ffffffaa'; c.lineWidth = Math.max(1, p.w / MPP + (p.k === 'road' ? 1 : 0));
    c.beginPath(); pts.forEach(([x, z], i) => i ? c.lineTo(X(x), Z(z)) : c.moveTo(X(x), Z(z))); c.stroke();
  }
  for (const b of data.buildings) {
    c.fillStyle = b.c ? '#98012E' : '#9a958c';
    c.beginPath(); b.rings.map(toPts).forEach(ring); c.fill('evenodd');
  }

  const v = view.getContext('2d'), S = view.width, span = 360 / MPP; // shows ~360 m across
  let last = 0;
  return now => {
    if (now - last < 100) return; last = now;
    const p = player.pos, px = X(p.x), pz = Z(p.z);
    v.clearRect(0, 0, S, S);
    v.drawImage(off, px - span / 2, pz - span / 2, span, span, 0, 0, S, S);
    // the player: a gold arrow pointing where the camera faces
    const a = -player.state.camYaw;
    v.save(); v.translate(S / 2, S / 2); v.rotate(a);
    v.fillStyle = '#FCB034'; v.strokeStyle = '#000'; v.lineWidth = 1.5;
    v.beginPath(); v.moveTo(0, -9); v.lineTo(6, 6); v.lineTo(0, 3); v.lineTo(-6, 6); v.closePath(); v.fill(); v.stroke();
    v.restore();
  };
}
