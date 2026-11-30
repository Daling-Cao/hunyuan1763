import fs from 'node:fs/promises';
import path from 'node:path';
import crypto from 'node:crypto';
import * as THREE from 'three';
import { GLTFExporter } from 'three/addons/exporters/GLTFExporter.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { NodeIO } from '@gltf-transform/core';
import { EXTMeshoptCompression, EXTMeshGPUInstancing } from '@gltf-transform/extensions';
import { dedup, reorder, weld } from '@gltf-transform/functions';
import { MeshoptEncoder, MeshoptDecoder } from 'meshoptimizer';
import { bakeMinju, planNeighborhood } from './src/minju.js';
import { buildTree, lowTree } from './民居样板/src/trees.js';
import { buildCity, W } from './src/city.js';
import { makeMaterials } from './src/materials.js';
import { buildWestStreet } from './src/westStreet.js';
import { makeShopDoors } from './src/shopInterior.js';
import { mergeStatic } from './src/merge.js';
import { DETAILED } from './src/registry.js';
import { bakeShopJars } from './src/shopJars.js';

// Only geometry goes into these files. The website supplies its shared materials.
const context = new Proxy({}, {
  get(target, key) {
    if (key in target) return target[key];
    if (key === 'measureText') return text => ({ width: text.length * 10 });
    if (key === 'getImageData' || key === 'createImageData') {
      return (a, b, w = a, h = b) => ({ data: new Uint8ClampedArray(w * h * 4) });
    }
    if (/^create.*Gradient$/.test(key)) return () => ({ addColorStop() {} });
    return () => {};
  },
});
globalThis.document = { createElement: () => ({ width: 1, height: 1, style: {}, getContext: () => context }) };
globalThis.FileReader = class {
  readAsArrayBuffer(blob) { blob.arrayBuffer().then(result => { this.result = result; this.onloadend?.(); }); }
};

const out = process.argv[2] || 'dist/models';
await fs.mkdir(out, { recursive: true });
await Promise.all([MeshoptEncoder.ready, MeshoptDecoder.ready]);
const io = new NodeIO().registerExtensions([EXTMeshoptCompression, EXTMeshGPUInstancing])
  .registerDependencies({ 'meshopt.encoder': MeshoptEncoder, 'meshopt.decoder': MeshoptDecoder });
const exporter = new GLTFExporter();
const tags = new Map();
function taggedMaterial(key, sign) {
  const id = JSON.stringify([key, sign]);
  if (!tags.has(id)) {
    const mat = new THREE.MeshStandardMaterial();
    mat.userData = { key, sign };
    tags.set(id, mat);
  }
  return tags.get(id);
}

const manifest = { assets: {}, houses: {} };
async function save(id, scene) {
  const uncompressed = await exporter.parseAsync(scene, { binary: true, onlyVisible: false });
  const doc = await io.readBinary(new Uint8Array(uncompressed));
  await doc.transform(weld(), dedup(), reorder({ encoder: MeshoptEncoder }));
  doc.createExtension(EXTMeshoptCompression).setRequired(true)
    .setEncoderOptions({ method: EXTMeshoptCompression.EncoderMethod.FILTER });
  const bytes = Buffer.from(await io.writeBinary(doc));
  const version = crypto.createHash('sha256').update(bytes).digest('hex').slice(0, 12);
  await fs.writeFile(path.join(out, id + '.glb'), bytes);
  await fs.writeFile(path.join(out, id + '.offline.js'),
    `window.hunyuanOfflineModels ||= {};window.hunyuanOfflineModels[${JSON.stringify(id)}] = "${bytes.toString('base64')}";\n`);
  manifest.assets[id] = version;
  console.log(id, Math.round(bytes.length / 1024), 'KiB', version);
}

await save('shop-jars', bakeShopJars());

const trees = new THREE.Scene(), nearTrees = new THREE.Scene();
for (const kind of ['yang', 'liu', 'yu', 'huai', 'zao']) {
  for (const variant of ['low', 1, 2, 3]) {
    const group = new THREE.Group();
    group.name = kind + '_' + variant;
    const parts = variant === 'low' ? lowTree(kind, 0, 0) : buildTree(kind, 0, 0, variant).B;
    for (const [key, partsForMaterial] of Object.entries(parts)) {
      if (partsForMaterial.length) group.add(new THREE.Mesh(mergeGeometries(partsForMaterial), taggedMaterial(key)));
    }
    (variant === 'low' ? trees : nearTrees).add(group);
  }
}
await save('trees', trees);
await save('trees-details', nearTrees);

const baked = bakeMinju();
const { M, P, SK } = baked;
const cityScene = new THREE.Scene();
const cityMats = makeMaterials();
const detailed = new Set(DETAILED.flatMap(d => [d.id, ...(d.aliases || [])]));
const footprints = Object.fromEntries(DETAILED.filter(d => d.footprint).map(d => [d.id, d.footprint]));
const wallGaps = Object.fromEntries(DETAILED.filter(d => d.wallGap).map(d => [d.id, {
  wall: d.wallGap, parapet: d.parapetGap, outer: d.outerGap, moat: d.moatGap,
}]));
const { city, labels, mapPlane, earth, wall, solids, CM, streets, addRoad, avoid } =
  buildCity(cityScene, cityMats, null, detailed, wallGaps, footprints);
mergeStatic(city);
const commerceAvoid = [...solids];
for (const d of DETAILED) {
  const label = labels.find(l => l.id === d.id);
  if (!label || !d.footprint) continue;
  const [x0, z0, x1, z1] = d.footprint;
  const angle = d.rotY ?? label.rotY ?? 0, c = Math.cos(angle), s = Math.sin(angle);
  const pts = [[x0, z0], [x1, z0], [x1, z1], [x0, z1]]
    .map(([x, z]) => [label.pos.x + x * c + z * s, label.pos.z - x * s + z * c]);
  const xs = pts.map(p => p[0]), zs = pts.map(p => p[1]);
  commerceAvoid.push([Math.min(...xs), Math.min(...zs), Math.max(...xs), Math.max(...zs)]);
}
const west = buildWestStreet(new THREE.Scene(), cityMats, makeShopDoors(cityMats), baked);
mergeStatic(west.root);
const wsBox = new THREE.Box3().setFromObject(west.root);
const a = W(915, 640), b = W(1085, 676);
const stallRects = [930, 970, 1010, 1045].map(x => {
  const q = W(x, 663);
  return [q.x - 5, q.y - 4.5, q.x + 5, q.y + 4.5];
});
const layout = planNeighborhood(baked, west.lots, [
  ...commerceAvoid.map(([x0, z0, x1, z1]) => [x0 - 4, z0 - 4, x1 + 4, z1 + 4]),
  ...avoid, [a.x, a.y, b.x, b.y], ...stallRects,
  [wsBox.min.x - 6, wsBox.min.z - 6, wsBox.max.x + 6, wsBox.max.z + 6],
]);
manifest.city = { labels, wall, solids, streets: streets.slice(), commerceAvoid };
const cityMatKeys = new Map();
for (const [prefix, materials] of [['M', cityMats], ['CM', CM]]) {
  for (const [key, material] of Object.entries(materials)) {
    if (material?.isMaterial && !cityMatKeys.has(material)) cityMatKeys.set(material, prefix + ':' + key);
  }
}
for (const alley of layout.plan.alleys) addRoad([[alley.x0, alley.z], [alley.x1, alley.z]], alley.width);
mapPlane.userData.role = 'map';
earth.userData.role = 'earth';
city.traverse(o => {
  if (!o.isMesh) return;
  const key = cityMatKeys.get(o.material);
  if (!key) throw new Error('Unknown city material: ' + o.material.name);
  o.material = taggedMaterial(key);
  Object.assign(o.userData, { castShadow: o.castShadow, receiveShadow: o.receiveShadow, visible: o.visible });
});
await save('city-base', cityScene);
await fs.writeFile(path.join(out, 'city-layout.js'), `window.hunyuanCityLayout = ${JSON.stringify(layout)};\n`);
manifest.shopKeys = SK;
const keyByMaterial = new Map(Object.entries(M).map(([key, mat]) => [mat, key]));
const overview = new THREE.Scene();
for (const [key, proto] of Object.entries(P)) {
  const { name, box, doors, lamps } = proto;
  manifest.houses[key] = { name, box, doors: doors.map(d => ({ ...d, base: d.base.toArray() })), lamps };
  const low = new THREE.Group();
  low.name = key;
  for (const [material, geometry] of Object.entries(proto.low)) low.add(new THREE.Mesh(geometry, taggedMaterial(material)));
  overview.add(low);
  const full = proto.full;
  full.name = key;
  full.traverse(o => {
    if (!o.isMesh) return;
    const matKey = keyByMaterial.get(o.material);
    const sign = o.material.userData.modelSign;
    if (!matKey && !sign) throw new Error(`Unknown house material in ${key}: ${o.material.name}`);
    o.material = taggedMaterial(matKey, sign);
    o.userData = { castShadow: o.castShadow, receiveShadow: o.receiveShadow };
  });
  const detail = new THREE.Scene();
  detail.add(full);
  await save('minju-' + key, detail);
}
await save('minju-overview', overview);
await fs.writeFile(path.join(out, 'minju-assets.js'), `window.hunyuanMinjuAssets = ${JSON.stringify(manifest)};\n`);
