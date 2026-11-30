import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { buildLayout } from './layouts.js';

// =====================================================================
// 远近分级（LOD）+ 合批：几百座院子同时摆出来也不卡
// · bake(key)：把一种院子烤成两份——
//     full：近看的精模，同材质的构件合成一块（几百次绘制 → 几十次）；门、窗、字牌单独留着
//     low ：远看的简模（台基、墙、屋面、前脸一块、窗纸一条），每座院子几千个三角形
// · 城里：每种院子的简模用实例化（InstancedMesh）一次画完所有同款院子；
//   镜头附近最多 NEAR 座换成精模（共用几何，不额外占内存）
// =====================================================================
const norm = g => { const n = g.index ? g.toNonIndexed() : g; for (const k of Object.keys(n.attributes)) if (!['position', 'normal', 'uv'].includes(k)) n.deleteAttribute(k); if (!n.attributes.uv) n.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(n.attributes.position.count * 2), 2)); return n; };

export function bake(key, M) {
  const { K, name } = buildLayout(key, M);
  K.root.updateMatrixWorld(true);
  const byMat = new Map(), inter = [];
  K.root.traverse(o => {
    if (!o.isMesh || !o.visible) return;
    if (o.userData.door || o.userData.win || o.userData.text) { inter.push(o); return; }
    if (!byMat.has(o.material)) byMat.set(o.material, []);
    byMat.get(o.material).push(norm(o.geometry.clone().applyMatrix4(o.matrixWorld)));
  });
  const full = new THREE.Group(); let tris = 0;
  for (const [m, gs] of byMat) { const g = mergeGeometries(gs); tris += g.attributes.position.count / 3; const mesh = new THREE.Mesh(g, m); mesh.castShadow = m !== M.paper; mesh.receiveShadow = true; full.add(mesh); }
  for (const o of inter) { const ud = o.userData; o.userData = {}; const c = o.clone(); o.userData = ud; o.matrixWorld.decompose(c.position, c.quaternion, c.scale); c.castShadow = true; full.add(c); tris += o.geometry.attributes.position.count / 3; }
  const low = {}; let lowTris = 0;
  for (const k in K.low) { low[k] = mergeGeometries(K.low[k].map(norm)); lowTris += low[k].attributes.position.count / 3; }
  return { key, name, full, low, box: new THREE.Box3().setFromObject(K.root), tris: Math.round(tris), lowTris: Math.round(lowTris), lamps: K.lamps };
}

export function buildCity(scene, M, { keys = ['yijin', 'liangjin', 'sanhe', 'yaoyuan', 'pumian'], rows = 8, width = 230, near = 8, nearDist = 90, seed = 3 } = {}) {
  const protos = Object.fromEntries(keys.map(k => [k, bake(k, M)]));
  let r = seed; const rnd = () => (r = (r * 16807) % 2147483647) / 2147483647;
  // 一排一排摆院子，排与排之间留 8 米的街，院与院之间留 3 米的巷
  const lots = []; let z = 0;
  for (let row = 0; row < rows; row++) {
    let x = -width / 2, depth = 0;
    while (true) {
      const key = keys[Math.floor(rnd() * keys.length)], p = protos[key], s = p.box.getSize(new THREE.Vector3());
      if (x + s.x > width / 2) break;
      const ox = x - p.box.min.x, oz = z - p.box.min.z;
      lots.push({ key, x: ox, z: oz, c: new THREE.Vector3(ox + (p.box.min.x + p.box.max.x) / 2, 0, oz + (p.box.min.z + p.box.max.z) / 2) });
      x += s.x + 3; depth = Math.max(depth, s.z);
    }
    z += depth + 8;
  }
  const root = new THREE.Group(); scene.add(root);
  // 简模：每种院子 × 每种材质 一个 InstancedMesh
  const inst = {}, m4 = new THREE.Matrix4();
  for (const key of keys) {
    const mine = lots.filter(l => l.key === key); inst[key] = [];
    mine.forEach((l, i) => l.slot = i);
    for (const k in protos[key].low) {
      const im = new THREE.InstancedMesh(protos[key].low[k], M[k], mine.length);
      mine.forEach((l, i) => im.setMatrixAt(i, m4.makeTranslation(l.x, 0, l.z)));
      im.castShadow = im.receiveShadow = true; im.computeBoundingSphere(); root.add(im); inst[key].push(im);
    }
  }
  const hide = (l, on) => { for (const im of inst[l.key]) { im.setMatrixAt(l.slot, on ? m4.makeScale(0, 0, 0) : m4.makeTranslation(l.x, 0, l.z)); im.instanceMatrix.needsUpdate = true; } };
  // 近处换精模
  const active = new Map();
  function update(cam) {
    const p = cam.position;
    const want = cam.position.y < 70 ? lots.map(l => [l, Math.hypot(l.c.x - p.x, l.c.z - p.z)]).filter(([, d]) => d < nearDist).sort((a, b) => a[1] - b[1]).slice(0, near).map(([l]) => l) : [];
    const ws = new Set(want);
    for (const [l, g] of active) if (!ws.has(l)) { root.remove(g); active.delete(l); hide(l, false); }
    for (const l of want) if (!active.has(l)) { const g = protos[l.key].full.clone(); g.position.set(l.x, 0, l.z); root.add(g); active.set(l, g); hide(l, true); }
  }
  const box = new THREE.Box3(); for (const l of lots) box.union(protos[l.key].box.clone().translate(new THREE.Vector3(l.x, 0, l.z)));
  return { root, lots, protos, update, active, box };
}
