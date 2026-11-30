import * as THREE from 'three';

// 街上的人随身带的东西：独轮车、扁担挑子、怀里抱的货、马车/驴车的车身。
// 都是几个盒子、圆柱拼的低面数道具（人和牲口用的是现成素材，见 people.js），尺寸按真实大小（米）。
// 本地坐标：人/牲口面朝 +z，原点在脚下。

const cache = new Map();
const mat = (c, r = 0.9) => { if (!cache.has(c)) cache.set(c, new THREE.MeshStandardMaterial({ color: c, roughness: r })); return cache.get(c); };
const B = (w, h, d, c, x, y, z) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat(c)); m.position.set(x, y, z); return m; };
const C = (r, h, c, x, y, z, seg = 10) => { const m = new THREE.Mesh(new THREE.CylinderGeometry(r, r, h, seg), mat(c)); m.position.set(x, y, z); return m; };
const sackGeo = new THREE.SphereGeometry(1, 8, 6);
const sack = (c, x, y, z, s = 1) => { const m = new THREE.Mesh(sackGeo, mat(c, 1)); m.scale.set(0.3 * s, 0.22 * s, 0.24 * s); m.position.set(x, y, z); return m; };
const wheel = (r, w, c) => { const g = new THREE.Group(); const t = new THREE.Mesh(new THREE.TorusGeometry(r, 0.045, 6, 16), mat(c)); t.rotation.y = Math.PI / 2; g.add(t);
  for (let k = 0; k < 4; k++) { const s = B(w * 0.6, r * 2, 0.04, c, 0, 0, 0); s.rotation.x = k * Math.PI / 4; g.add(s); } g.add(C(0.07, w, c, 0, 0, 0, 8).rotateZ(Math.PI / 2)); return g; };
const WOOD = '#7a5a3a', DARK = '#4a3828', SACK = '#c9b07a', STRAW = '#b89a5a';

// 怀里抱/肩上扛的货：麻袋、木箱、竹筐
export function carried(kind = 0) {
  const g = new THREE.Group(); g.name = '货';
  if (kind % 3 === 0) g.add(sack(SACK, 0, 0, 0, 1.1));
  else if (kind % 3 === 1) { g.add(B(0.5, 0.36, 0.38, WOOD, 0, 0, 0)); g.add(B(0.52, 0.04, 0.4, DARK, 0, 0.1, 0)); }
  else { g.add(C(0.24, 0.3, STRAW, 0, 0, 0, 10)); g.add(sack('#6f8a4a', 0, 0.14, 0, 0.6)); }
  return g;
}

// 扁担挑子：扁担横在肩上（前后方向），两头各吊一只筐
export function shoulderPole(seed = 0) {
  const g = new THREE.Group(); g.name = '扁担挑子';
  g.add(B(0.06, 0.04, 1.9, DARK, 0, 0, 0));
  for (const z of [-0.85, 0.85]) {
    for (const x of [-0.12, 0.12]) g.add(B(0.01, 0.55, 0.01, '#3a3028', x, -0.3, z));
    g.add(C(0.24, 0.26, STRAW, 0, -0.62, z, 10));
    g.add(seed % 2 ? sack(SACK, 0, -0.45, z, 0.7) : C(0.2, 0.08, '#c98f45', 0, -0.47, z, 10));
  }
  return g;
}

// 独轮车：人在后面推，轮子在前；返回 { group, wheels }
export function barrow(seed = 0) {
  const g = new THREE.Group(); g.name = '独轮车';
  for (const x of [-0.28, 0.28]) { const h = B(0.06, 0.06, 1.55, WOOD, x, 0.52, 0.85); h.rotation.x = 0.22; g.add(h); }   // 车把（后高前低）
  g.add(B(0.62, 0.06, 0.8, WOOD, 0, 0.42, 1.05));   // 车板
  const w = wheel(0.3, 0.1, DARK); w.position.set(0, 0.3, 1.5); g.add(w);
  for (const x of [-0.18, 0.18]) g.add(sack(seed % 2 ? SACK : '#a88a5c', x, 0.62, 1.05, 0.95));
  if (seed % 3 === 0) g.add(sack(SACK, 0, 0.82, 1.0, 0.9));
  return { group: g, wheels: [w] };
}

// 大车：两轮车身在后，车辕伸到前面套牲口；返回 { group, wheels }
export function cart(seed = 0, shaftLen = 1.6) {
  const g = new THREE.Group(); g.name = '大车';
  g.add(B(1.4, 0.1, 2.2, WOOD, 0, 0.82, -1.9));
  for (const x of [-0.7, 0.7]) g.add(B(0.06, 0.32, 2.2, DARK, x, 1.0, -1.9));
  g.add(B(1.4, 0.32, 0.06, DARK, 0, 1.0, -3.0));
  for (const x of [-0.42, 0.42]) { const s = B(0.08, 0.08, shaftLen + 1.4, WOOD, x, 0.85, -0.85 + shaftLen / 2 - 0.3); g.add(s); }   // 车辕
  const wheels = [];
  for (const x of [-0.82, 0.82]) { const w = wheel(0.62, 0.14, DARK); w.position.set(x, 0.62, -2.0); g.add(w); wheels.push(w); }
  g.add(C(0.06, 1.8, DARK, 0, 0.62, -2.0, 6).rotateZ(Math.PI / 2));   // 车轴
  const load = seed % 3;
  if (load === 0) for (let k = 0; k < 6; k++) g.add(sack(SACK, -0.35 + (k % 2) * 0.7, 1.1 + (k > 3 ? 0.3 : 0), -1.2 - Math.floor(k / 2) * 0.6, 1.2));
  else if (load === 1) for (let k = 0; k < 4; k++) g.add(C(0.28, 0.6, '#4a3527', -0.35 + (k % 2) * 0.7, 1.17, -1.4 - Math.floor(k / 2) * 0.9, 10));
  else { const h = B(1.3, 0.7, 2.0, '#c8b06a', 0, 1.22, -1.9); h.material = mat('#c8b06a', 1); g.add(h); }   // 一车干草
  return { group: g, wheels };
}
