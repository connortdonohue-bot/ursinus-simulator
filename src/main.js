// main.js: load one baked campus (data/<name>.json, pick it with ?data=<name>; default: the offline sample),
// build the world in stages while the HTML loading bar moves, then run the loop.
//
// The world, in drawing terms: sky dome, terrain (one mesh + far plane), building chunks (one draw call per 250 m),
// landmarks, tree cells (one InstancedMesh per prototype per cell), the player. Everything shares the uniforms and
// shader chunks in look.js.
import * as THREE from 'three';
import { makeHeightField, buildTerrain } from './terrain.js';
import { paintGround } from './ground.js';
import { buildBuildings } from './buildings.js';
import { buildTrees } from './trees.js';
import { buildSky } from './sky.js';
import { createPlayer } from './player.js';
import { installDebug } from './debug.js';
import { LANDMARKS, buildLandmarks } from './landmarks/index.js';
import { toPts, inside, area } from './geom.js';
import { buildProps } from './props.js';
import { installTouch } from './touch.js';
import { installMinimap } from './minimap.js';

const $ = id => document.getElementById(id);
const bar = (p, text) => { $('bar').style.transform = `scaleX(${p})`; if (text) $('status').textContent = text; };
const tick = () => new Promise(r => setTimeout(r, 0)); // let the bar paint between build stages
const fail = msg => { $('status').textContent = msg; $('loading').classList.add('error'); throw new Error(msg); };

async function load(name) { // streamed, so the bar moves while the file downloads
  const res = await fetch(`data/${encodeURIComponent(name)}.json`).catch(() => null);
  if (!res || !res.ok) fail(`Could not load data/${name}.json. Run tools/fetch_campus.py first (see README).`);
  const total = +res.headers.get('Content-Length') || 0, reader = res.body.getReader(), parts = [];
  for (let got = 0; ;) {
    const { done, value } = await reader.read();
    if (done) break;
    parts.push(value); got += value.length;
    if (total) bar(0.4 * got / total);
  }
  return JSON.parse(await new Blob(parts).text());
}

async function main() {
  const canvas = $('view');
  if (!canvas.getContext('webgl2')) fail('This needs WebGL 2. Try a recent Chrome, Firefox or Safari.');
  const params = new URLSearchParams(location.search);
  const name = params.get('data') || 'ursinus';
  const phone = matchMedia('(pointer: coarse)').matches;
  bar(0.02, `Loading ${name}`);
  const data = await load(name);
  const credits = data.credits || [];
  $('credit').textContent = [...(credits.some(c => c.includes('OpenStreetMap')) ? [] : ['© OpenStreetMap contributors']), ...credits].join(' · ');
  const slow = setTimeout(() => bar(0.6, 'Still building: big campuses take a while'), 12000);

  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(devicePixelRatio, phone ? 1.5 : 2)); // phone preset: fewer pixels
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(55, 1, 0.3, 9000);

  bar(0.45, 'Terrain and ground'); await tick();
  const field = makeHeightField(data.terrain), { heightAt } = field;
  const ground = paintGround(data, field, renderer);
  scene.add(buildTerrain(field, ground.texture));

  bar(0.6, 'Buildings'); await tick();
  const buildings = buildBuildings(data, heightAt, new Set(Object.keys(LANDMARKS)));
  const landmarks = buildLandmarks(buildings.records, heightAt);
  scene.add(buildings.group, landmarks.group);
  const props = name === 'ursinus' ? buildProps(heightAt) : null;
  if (props) scene.add(props.mesh);

  bar(0.8, 'Trees and sky'); await tick();
  const trees = buildTrees(data, heightAt, buildings, ground);
  const sky = buildSky();
  scene.add(trees.group, sky.mesh);

  const player = createPlayer({ camera, dom: canvas, heightAt, buildings });
  scene.add(player.rig);
  // spawn: Schellhase Commons, on its campus (north) side, looking north up the walk toward Bomberger.
  // ?spawn=x,z overrides (local metres). Else the nearest free point to the target (spiral search).
  const sch = buildings.records.find(b => b.name === 'Schellhase Commons');
  let [sx, sz] = params.get('spawn')?.split(',').map(Number) || (sch ? [(sch.box[0] + sch.box[2]) / 2 - 8, sch.box[1] - 6] : [0, 0]);
  for (let k = 0, a = 0; k < 400; k++, a += 0.7) {
    const r = k * 0.8, x = sx + Math.cos(a) * r, z = sz + Math.sin(a) * r;
    if (!buildings.grid.at(x, z).some(b => inside(b.rings, x, z))) { player.go(x, z); break; }
  }
  player.look(params.has('yaw') ? +params.get('yaw') : 0.25, -0.12);
  installTouch({ player, dom: canvas });

  // Places: quick travel to any named campus building (button, or the P key). Lands you on the nearest free
  // ground in front of the building, facing it.
  const places = [...new Map(buildings.records.filter(b => b.name && data.buildings.find(d => d.id === b.id)?.c)
    .map(b => [b.name, b])).values()].sort((a, b) => a.name.localeCompare(b.name));
  const list = $('places-list');
  const goTo = b => {
    const cx = (b.box[0] + b.box[2]) / 2, cz = (b.box[1] + b.box[3]) / 2, r = Math.hypot(b.box[2] - b.box[0], b.box[3] - b.box[1]) / 2 + 22;
    for (let k = 0; k < 64; k++) { // walk round the building looking for a free spot, starting from the south
      const a = Math.PI / 2 + k * 0.4, x = cx + Math.cos(a) * r, z = cz + Math.sin(a) * r;
      const free = (px, pz) => !buildings.grid.at(px, pz).some(o => inside(o.rings, px, pz));
      const ux = (x - cx) / r, uz = (z - cz) / r; // the camera sits behind the player, so keep that clear too
      if (free(x, z) && free(x + ux * 5, z + uz * 5) && free(x - ux * 6, z - uz * 6)) { player.go(x, z); player.look(Math.atan2(x - cx, z - cz), -0.1); break; }
    }
    $('places').classList.remove('open');
  };
  for (const b of places) { const li = document.createElement('button'); li.textContent = b.name; li.onclick = () => goTo(b); list.appendChild(li); }
  const togglePlaces = () => { $('places').classList.toggle('open'); if ($('places').classList.contains('open')) document.exitPointerLock?.(); };
  $('btn-places').onclick = togglePlaces;
  $('btn-bike').onclick = () => player.toggleBike();
  addEventListener('keydown', e => { if (e.code === 'KeyP' && !e.repeat) togglePlaces(); if (e.code === 'Escape') $('places').classList.remove('open'); });
  const minimap = installMinimap({ data, player });

  // place names: the smallest named area under the player, at most 4 times a second
  const named = data.areas.filter(a => a.name).map(a => ({ name: a.name, rings: a.rings.map(toPts) })).map(a => ({ ...a, size: Math.abs(area(a.rings[0])) })).sort((a, b) => a.size - b.size);
  let placeAt = 0;
  const place = t => {
    if (t - placeAt < 250) return; placeAt = t;
    const p = player.pos, b = buildings.grid.at(p.x, p.z).find(b => b.name && inside(b.rings, p.x, p.z));
    const txt = b?.name || named.find(a => inside(a.rings, p.x, p.z))?.name || '';
    if ($('place').textContent !== txt) $('place').textContent = txt;
  };

  const resize = () => {
    const w = innerWidth || 1280, h = innerHeight || 800; // a hidden pane can report 0x0
    renderer.setSize(w, h); camera.aspect = w / h; camera.updateProjectionMatrix();
  };
  addEventListener('resize', resize); resize();

  const frame = dt => {
    player.update(dt);
    const fc = window.toolkit?.freeCam; // debug: a free camera { pos: [x, y, z], at: [x, y, z] }
    if (fc) { camera.position.set(...fc.pos); camera.lookAt(...fc.at); }
    sky.update(camera.position); trees.update(camera.position);
    place(performance.now()); minimap(performance.now());
    renderer.render(scene, camera);
  };
  const info = { name, buildings: buildings.stats, landmarks: landmarks.stats, props: props?.stats, trees: trees.stats };
  installDebug({ renderer, frame, player, heightAt, info });
  console.info('toolkit: built', info);

  let last = performance.now();
  renderer.setAnimationLoop(t => { frame(Math.min(0.1, (t - last) / 1000)); last = t; });
  clearTimeout(slow);
  bar(1, 'Ready');
  $('loading').classList.add('ready');
  const start = () => { $('loading').classList.add('done'); if (!phone) canvas.requestPointerLock?.(); canvas.focus(); };
  $('start').addEventListener('click', start);
  if (params.has('nostart')) { start(); $('loading').style.display = 'none'; }
}

main().catch(e => { console.error(e); if (!$('loading').classList.contains('error')) fail(`Something went wrong: ${e.message}`); });
