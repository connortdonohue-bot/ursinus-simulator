// landmarks/index.js: the registry of hand-built landmarks. One builder file per landmark, keyed here by the id of
// the map building it replaces (OSM "w<way id>" / "r<relation id>", or "s<n>" in the offline sample). The extruded
// building with that id is skipped (buildings.js), its footprint still blocks the player, and the builder's merged
// mesh stands in its place. See README.md in this folder for the workflow and the budget.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { palette, paint, solidMaterial } from '../look.js';
import exampleTower from './example.js';
import bomberger from './bomberger.js';
import schellhase from './schellhase.js';
import kaleidoscope from './kaleidoscope.js';
import reimert from './reimert.js';
import myrin from './myrin.js';
import idc from './idc.js';
import wismer, { wismerPavilion } from './wismer.js';
import patterson from './patterson.js';
import pfahler from './pfahler.js';
import bakes from './bakes.js';
import berman from './berman.js';
import { thomas, corson, sprankle } from './era1970.js';

export const LANDMARKS = {
  s4: exampleTower,     // "Tower" in data/sample.json (offline sample only)
  w244903357: bomberger, // Bomberger Memorial Hall
  w1255050687: schellhase, // Schellhase Commons
  w244908911: myrin, // Myrin Library
  w244903358: wismer, // Wismer Center (its parts p0, p1 too)
  w1125470132: wismerPavilion, // the patio pavilion behind Wismer
  L1235: idc, // Innovation and Discovery Center (outline traced from LiDAR)
  w1580819398: patterson, // Patterson Field: the grandstand id carries the whole stadium
  w1255050688: bakes, // Floy Lewis Bakes Center and Helfferich Hall (its part p18 too)
  w244910130: berman, // Berman Museum of Art
  w244908923: pfahler, // Pfahler Hall of Science
  L1227: thomas, // Thomas Hall (outline traced from LiDAR)
  w244910136: corson, // Corson Hall
  w244910152: sprankle, // Sprankle Hall
  w771964284: reimert, // Reimert Hall (courtyard)
  w244908932: kaleidoscope, // The Kaleidoscope (its parts p3-p6 are skipped too)
};

export function buildLandmarks(records, heightAt) {
  const material = solidMaterial(), group = new THREE.Group(), built = [];
  for (const rec of records) {
    const build = LANDMARKS[rec.id];
    if (!build) continue;
    try {
      const obj = build({ THREE, building: rec, heightAt, palette, paint, mergeGeometries, material });
      obj.name = `landmark:${rec.id}`;
      group.add(obj);
      built.push(rec.id);
    } catch (e) { console.warn(`landmark ${rec.id} failed to build:`, e); } // a silent failure is easy to miss: check toolkit.info.landmarks
  }
  let triangles = 0, drawCalls = 0;
  group.traverse(o => { if (o.isMesh) { drawCalls++; const g = o.geometry; triangles += (g.index ? g.index.count : g.attributes.position.count) / 3; } });
  return { group, stats: { landmarks: built, drawCalls, triangles } };
}
