import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { CSS2DRenderer, CSS2DObject } from 'three/addons/renderers/CSS2DRenderer.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { makeMaterials } from './kit.js';
import { bake } from './city.js';
import { makeEnv } from './env.js';
import { buildTree, lowTree, WIND } from './trees.js';
import { MAP, W, GATES, LANDMARKS, TOWERS, POND, CONF_TEXT, CONF_COLOR, SRC } from './streetdb.js';
import { makePlan, ZONES, offsetPoly, inPoly } from './plan.js';

// =====================================================================
// 浑源龟城 · 街巷与住宅复原规划（按史料重排的全城）
// 院子是民居样板里的九种院落（精模/简模远近切换），树是晋北五种树（近处真树、远处简模）
// =====================================================================
const $ = id => document.getElementById(id);
const renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true });
renderer.setPixelRatio(Math.min(devicePixelRatio, 2)); renderer.setSize(innerWidth, innerHeight);
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap; renderer.toneMapping = THREE.ACESFilmicToneMapping;
document.body.appendChild(renderer.domElement);
const css = new CSS2DRenderer(); css.setSize(innerWidth, innerHeight); Object.assign(css.domElement.style, { position: 'fixed', top: 0, left: 0, pointerEvents: 'none' }); document.body.appendChild(css.domElement);
const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(50, innerWidth / innerHeight, 0.5, 4000);
const M = makeMaterials();
const params = new URLSearchParams(location.search);
const t0 = performance.now();

// —— 1. 九种院子先烤好，量出占地 ——
const KEYS = ['yijin', 'liangjin', 'pumian', 'sanhe', 'yaoyuan', 'jie', 'dazhai', 'nongjia', 'chedian'];
const P = Object.fromEntries(KEYS.map(k => [k, bake(k, M)]));
const boxes = Object.fromEntries(KEYS.map(k => { const b = P[k].box; return [k, { x0: b.min.x, x1: b.max.x, z0: b.min.z, z1: b.max.z }]; }));
const plan = makePlan(boxes, { seed: +(params.get('seed') || 11) });
window.__plan = plan;

// —— 2. 地面、古图 ——
const flat = (g, y) => { g.rotateX(-Math.PI / 2); g.translate(0, y, 0); return g; };
const earthTex = M.earth.map.clone(); earthTex.wrapS = earthTex.wrapT = THREE.RepeatWrapping; earthTex.repeat.set(800, 800); earthTex.needsUpdate = true;
const ground = new THREE.Mesh(flat(new THREE.PlaneGeometry(3200, 3200), 0), new THREE.MeshStandardMaterial({ map: earthTex, color: '#d9ccb2', roughness: 1 })); ground.receiveShadow = true; scene.add(ground);
const mapTex = new THREE.TextureLoader().load(document.getElementById('mapimg').src); mapTex.colorSpace = THREE.SRGBColorSpace;
const mw = MAP.w * MAP.sx, mh = MAP.h * MAP.sz, mc = W(MAP.w / 2, MAP.h / 2);
const mapPlane = new THREE.Mesh(flat(new THREE.PlaneGeometry(mw, mh), 0.5), new THREE.MeshBasicMaterial({ map: mapTex, transparent: true, opacity: 0.85, depthWrite: false }));
mapPlane.position.set(mc[0], 0, mc[1]); mapPlane.visible = false; mapPlane.renderOrder = 5; scene.add(mapPlane);

// —— 3. 城墙、城门、护城河、西关堡、水塘、沙河 ——
const wallMat = M.brick, water = new THREE.MeshStandardMaterial({ color: '#4a6f78', roughness: 0.2, metalness: 0.15 });
const extrudeQuad = (pts, y0, h, mat) => {
  const sh = new THREE.Shape(pts.map(p => new THREE.Vector2(p[0], -p[1]))); const g = new THREE.ExtrudeGeometry(sh, { depth: h, bevelEnabled: false });
  g.rotateX(-Math.PI / 2); g.translate(0, y0, 0); const uv = g.attributes.uv, pos = g.attributes.position;
  for (let i = 0; i < uv.count; i++) uv.setXY(i, (pos.getX(i) + pos.getZ(i)) / 3, pos.getY(i) / 3);
  const m = new THREE.Mesh(g, mat); m.castShadow = m.receiveShadow = true; scene.add(m); return m;
};
const OCT = plan.OCT, OUT0 = OCT, IN10 = offsetPoly(OCT, 10);
const gatePts = GATES.slice(0, 3).map(g => ({ ...g, p: W(...g.px) }));
for (let i = 0; i < 8; i++) {
  const a = OUT0[i], b = OUT0[(i + 1) % 8], c = IN10[(i + 1) % 8], d = IN10[i];
  const ab = [b[0] - a[0], b[1] - a[1]], L = Math.hypot(...ab);
  // 这条边上有没有城门：有就切开 16 米
  const cuts = gatePts.map(g => { const t = ((g.p[0] - a[0]) * ab[0] + (g.p[1] - a[1]) * ab[1]) / (L * L); const q = [a[0] + ab[0] * t, a[1] + ab[1] * t]; return Math.hypot(q[0] - g.p[0], q[1] - g.p[1]) < 25 && t > 0 && t < 1 ? t : null; }).filter(t => t != null);
  let segs = [[0, 1]]; for (const t of cuts) { const h = 8 / L; segs = segs.flatMap(([s, e]) => t > s && t < e ? [[s, t - h], [t + h, e]] : [[s, e]]); }
  const lerp = (p, q, t) => [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t];
  for (const [s, e] of segs) { extrudeQuad([lerp(a, b, s), lerp(a, b, e), lerp(d, c, e), lerp(d, c, s)], 0, 10.5, wallMat); }
}
// 城门：两座墩台 + 门洞上的过梁 + 城楼
const darkM = new THREE.MeshBasicMaterial({ color: '#1e1a17' }), redM = new THREE.MeshStandardMaterial({ color: '#8f2a1d', roughness: 0.8 }), roofM = M.tile;
const boxAt = (w, h, d, x, y, z, mat, ry = 0, parent = scene) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat); m.position.set(x, y, z); m.rotation.y = ry; m.castShadow = m.receiveShadow = true; parent.add(m); return m; };
const hipRoof = (w, d, h) => { const g = new THREE.ConeGeometry(Math.SQRT1_2, 1, 4, 1); g.rotateY(Math.PI / 4); g.scale(w, h, d); g.translate(0, h / 2, 0); return g; };
function tower(x, z, ry, { w = 16, d = 10, base = 10.5, storeys = 2, h = 4.2 } = {}) {
  const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = ry; scene.add(g); let y = base;
  for (let s = 0; s < storeys; s++) { const k = 1 - s * 0.18; boxAt(w * k, h, d * k, 0, y + h / 2, 0, redM, 0, g); const r = new THREE.Mesh(hipRoof(w * k + 3, d * k + 3, s === storeys - 1 ? 3.2 : 1.4), roofM); r.position.y = y + h; r.castShadow = true; g.add(r); y += h + (s === storeys - 1 ? 0 : 0.8); }
  return g;
}
for (const g of gatePts) {
  const ang = g.id === 'nanmen' ? 0 : Math.PI / 2;   // 城墙方向
  const grp = new THREE.Group(); grp.position.set(g.p[0], 0, g.p[1]); grp.rotation.y = ang; scene.add(grp);
  for (const s of [-1, 1]) boxAt(5, 10.5, 14, s * 5.5, 5.25, -5, wallMat, 0, grp);
  boxAt(16, 4, 14, 0, 8.5, -5, wallMat, 0, grp);
  const t = tower(0, 0, 0, { w: 16, d: 9 }); grp.add(t); t.position.set(0, 0, -5);
}
// 护城河（城门处架桥）
{ const A = offsetPoly(OCT, -40), B = offsetPoly(OCT, -50); for (let i = 0; i < 8; i++) { const m = extrudeQuad([A[i], A[(i + 1) % 8], B[(i + 1) % 8], B[i]], -0.3, 0.32, water); m.castShadow = false; }
  for (const g of gatePts) { const out = g.id === 'ximen' ? [-1, 0] : g.id === 'dongmen' ? [1, 0] : [0, 1]; boxAt(out[0] ? 16 : 8, 0.6, out[0] ? 8 : 16, g.p[0] + out[0] * 45, 0.3, g.p[1] + out[1] * 45, M.stone); } }
// 西关堡（城图上西门外的长方形围墙）：北墙整段，西墙给顺成街留口，南墙给木市街方向留口；东边就是城壕
{ const c = [[120, 545], [345, 545], [345, 860], [120, 860]].map(p => W(...p));
  const line = (a, b, gaps = []) => { const L = Math.hypot(b[0] - a[0], b[1] - a[1]), d = [(b[0] - a[0]) / L, (b[1] - a[1]) / L]; let segs = [[0, L]];
    for (const [gc, gw] of gaps) segs = segs.flatMap(([s, e]) => gc > s && gc < e ? [[s, gc - gw], [gc + gw, e]] : [[s, e]]);
    for (const [s, e] of segs) if (e - s > 0.5) boxAt(e - s, 6, 2.4, a[0] + d[0] * (s + e) / 2, 3, a[1] + d[1] * (s + e) / 2, M.adobe, -Math.atan2(d[1], d[0])); };
  line(c[0], [c[1][0] - 52, c[1][1]]); line(c[3], [c[2][0] - 52, c[2][1]], [[W(262, 0)[0] - c[3][0], 6]]); line(c[0], c[3], [[W(0, 690)[1] - c[0][1], 6]]); }
// 西北隅水塘、沙河
{ const pc = W(...POND.px); const g = new THREE.CircleGeometry(1, 40); g.scale(POND.rx, POND.rz, 1); const m = new THREE.Mesh(flat(g, 0.05), water); m.position.set(pc[0], 0, pc[1]); m.receiveShadow = true; scene.add(m);
  const rv = new THREE.Mesh(flat(new THREE.PlaneGeometry(16, 1400), 0.05), water); rv.position.set(W(40, 0)[0], 0, 120); scene.add(rv);
  boxAt(18, 0.7, 9, W(40, 0)[0], 0.35, W(0, 690)[1], M.stone); }

// —— 4. 街道 ——
const ribbon = (pts, width, y) => {
  const pos = [], uv = [], idx = [];
  for (let i = 0; i < pts.length; i++) {
    const a = pts[Math.max(0, i - 1)], b = pts[Math.min(pts.length - 1, i + 1)], L = Math.hypot(b[0] - a[0], b[1] - a[1]), n = [-(b[1] - a[1]) / L * width / 2, (b[0] - a[0]) / L * width / 2];
    for (const s of [1, -1]) { const x = pts[i][0] + n[0] * s, z = pts[i][1] + n[1] * s; pos.push(x, y, z); uv.push(x / 2.2, z / 2.2); }
    if (i) { const k = (i - 1) * 2; idx.push(k, k + 2, k + 1, k + 1, k + 2, k + 3); }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals();
  if (g.attributes.normal.getY(0) < 0) { g.setIndex(idx.map((v, i) => idx[i - (i % 3) + (2 - (i % 3))])); g.computeVertexNormals(); }
  return g;
};
const stMat = { main: M.path.clone(), lane: M.earth.clone(), market: M.path.clone(), alley: M.earth.clone() };
stMat.main.color.set('#e6ddd0'); stMat.market.color.set('#d8cbb8'); stMat.lane.color.set('#c9b48f'); stMat.alley.color.set('#b9a27c');
for (const [k, m] of Object.entries(stMat)) { m.polygonOffset = true; m.polygonOffsetFactor = -1 - (k === 'main' ? 3 : k === 'market' ? 2 : k === 'lane' ? 1 : 0); m.polygonOffsetUnits = -2; }
const allStreets = [...plan.streets.map(s => ({ ...s })), ...plan.alleys.map((a, i) => ({ id: 'al_' + i, name: a.name || '无名小巷', cls: 'alley', width: a.width, pts: [[a.x0, a.z], [a.x1, a.z]], conf: { name: a.name ? 'confirmed' : 'illustrative', geom: 'illustrative' }, src: a.name ? ['han', 'art'] : ['art'], note: a.name ? `三级巷：名称有据，在哪个街坊是推测。${a.tnote || ''}` : '院门开在这条小巷里。史料只说「号称 72 条巷」，这条巷的位置、宽窄是为了院子能进出而补的。' }))];
const streetMeshes = [];
for (const s of allStreets) {
  const y = { main: 0.08, market: 0.07, lane: 0.06, alley: 0.04 }[s.cls];
  const m = new THREE.Mesh(ribbon(s.pts, s.width, y), stMat[s.cls]); m.receiveShadow = true; m.userData.street = s; scene.add(m); streetMeshes.push(m);
}
// 证据等级：街心一条彩线
const evid = new THREE.Group(); evid.visible = false; scene.add(evid);
for (const s of allStreets) {
  const col = new THREE.Color(CONF_COLOR[s.conf.geom]);
  const g = ribbon(s.pts, s.cls === 'alley' ? 1.2 : 2.4, 0.6); const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ color: col, depthWrite: false, transparent: true, opacity: 0.9 })); m.renderOrder = 6; evid.add(m);
}
// 过街牌楼（六座，按城图位置）
for (const px of [575, 760, 975, 1150, 1385, 1540]) {
  const p = W(px, 690 + (px > 1000 ? 5 : 3)); const g = new THREE.Group(); g.position.set(p[0], 0, p[1]); scene.add(g);
  for (const z of [-4.5, -1.6, 1.6, 4.5]) { const h = Math.abs(z) > 3 ? 5 : 6.5; const c = new THREE.Mesh(new THREE.CylinderGeometry(0.25, 0.25, h, 8), redM); c.position.set(0, h / 2, z); g.add(c); }
  const r = new THREE.Mesh(hipRoof(2.2, 4.8, 1.2), M.green); r.rotation.y = Math.PI / 2; r.position.y = 6.5; g.add(r);
  for (const s of [-1, 1]) { const r2 = new THREE.Mesh(hipRoof(1.8, 3.8, 0.9), M.green); r2.rotation.y = Math.PI / 2; r2.position.set(0, 5, s * 3.1); g.add(r2); }
}

// —— 5. 地标：示意体块（精细模型在龟城3D 里）——
const greenRoof = M.green;
for (const l of LANDMARKS) {
  const a = W(l.r[0], l.r[1]), b = W(l.r[2], l.r[3]), cx = (a[0] + b[0]) / 2, cz = (a[1] + b[1]) / 2, w = b[0] - a[0], d = b[1] - a[1];
  for (const [x, z, ww, dd] of [[cx, a[1], w, 0.8], [cx, b[1], w, 0.8], [a[0], cz, 0.8, d], [b[0], cz, 0.8, d]]) boxAt(ww, 3.2, dd, x, 1.6, z, redM);
  const n = l.tower ? 1 : Math.max(1, Math.min(3, Math.round(d / 35)));
  for (let i = 0; i < n; i++) { const z = a[1] + d * (i + 1) / (n + 1), hw = Math.min(w * 0.55, 24), hd = Math.min(d / (n + 1) * 0.7, 13);
    boxAt(hw, 5.5, hd, cx, 2.75, z, redM); const r = new THREE.Mesh(hipRoof(hw + 3, hd + 3, 3.5), l.kind === 'temple' ? greenRoof : roofM); r.position.set(cx, 5.5, z); r.castShadow = true; scene.add(r); }
  if (l.tower && l.id === 'yuanjuesi') { const g = new THREE.Group(); let y = 0; for (let k = 0; k < 10; k++) { const r = 4.6 - k * 0.3; const m = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.8, r, k ? 2 : 8, 8), M.brickLight); m.position.y = y + (k ? 1 : 4); m.castShadow = true; g.add(m); y += k ? 2 : 8; } const p = W(1185, 470); g.position.set(p[0], 0, p[1]); scene.add(g); }
  if (l.tower && l.id === 'yuhuangge') tower(cx, cz + 6, 0, { w: 13, d: 11, base: 4, storeys: 3, h: 4.2 });
}
for (const t of TOWERS) { const p = W(...t.px); boxAt(t.size, 7, t.size, p[0], 3.5, p[1], wallMat); const a = new THREE.Mesh(new THREE.PlaneGeometry(4, 5), darkM); a.position.set(p[0] - t.size / 2 - 0.02, 2.5, p[1]); a.rotation.y = -Math.PI / 2; scene.add(a); const a2 = a.clone(); a2.position.x = p[0] + t.size / 2 + 0.02; a2.rotation.y = Math.PI / 2; scene.add(a2); tower(p[0], p[1], 0, { w: t.size - 4, d: t.size - 4, base: 7, storeys: t.id === 'gulou' ? 3 : 2, h: 3.4 }); }
{ const c = W(1075, 165); boxAt(24, 16, 20, c[0], 8, c[1] + 8, wallMat); tower(c[0], c[1] + 8, 0, { w: 14, d: 10, base: 16, storeys: 2, h: 4 }); }

// —— 6. 院子：远处简模实例化，近处精模 ——
const lots = plan.lots, cityRoot = new THREE.Group(); scene.add(cityRoot);
const inst = {}, m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), UP = new THREE.Vector3(0, 1, 0), ONE = new THREE.Vector3(1, 1, 1), ZERO = new THREE.Vector3(0, 0, 0);
const lotMat = l => m4.compose(new THREE.Vector3(l.x, 0, l.z), q.setFromAxisAngle(UP, l.ry), ONE);
for (const k of KEYS) {
  const mine = lots.filter(l => l.key === k); mine.forEach((l, i) => l.slot = i); inst[k] = [];
  if (!mine.length) continue;
  for (const mk in P[k].low) { const im = new THREE.InstancedMesh(P[k].low[mk], M[mk], mine.length); mine.forEach((l, i) => im.setMatrixAt(i, lotMat(l))); im.castShadow = im.receiveShadow = true; im.computeBoundingSphere(); cityRoot.add(im); inst[k].push(im); }
}
lots.forEach(l => { const b = boxes[l.key], c = Math.cos(l.ry), s = Math.sin(l.ry), lx = (b.x0 + b.x1) / 2, lz = (b.z0 + b.z1) / 2; l.c = new THREE.Vector3(l.x + lx * c + lz * s, 0, l.z - lx * s + lz * c); });
const hideLot = (l, on) => { for (const im of inst[l.key]) { im.setMatrixAt(l.slot, on ? m4.makeScale(0, 0, 0) : lotMat(l)); im.instanceMatrix.needsUpdate = true; } };
const active = new Map(), NEAR = +(params.get('near') || 10);
function updateLots(cam, tgt) {
  const want = cam.position.y < 90 ? lots.map(l => [l, Math.hypot(l.c.x - tgt.x, l.c.z - tgt.z) * 0.6 + Math.hypot(l.c.x - cam.position.x, l.c.z - cam.position.z) * 0.4]).filter(([, d]) => d < 110).sort((a, b) => a[1] - b[1]).slice(0, NEAR).map(([l]) => l) : [];
  const ws = new Set(want);
  for (const [l, g] of active) if (!ws.has(l)) { cityRoot.remove(g); active.delete(l); hideLot(l, false); }
  for (const l of want) if (!active.has(l)) { const g = P[l.key].full.clone(); g.position.set(l.x, 0, l.z); g.rotation.y = l.ry; cityRoot.add(g); active.set(l, g); hideLot(l, true); }
}
// 分区色块（「只看地块」时显示）
const zoneLayer = (() => {
  const pos = [], col = [];
  for (const l of lots) { const c = new THREE.Color(ZONES[l.zone].color), f = l.fp; for (const i of [0, 1, 2, 0, 2, 3]) { pos.push(f[i][0], 0.3, f[i][1]); col.push(c.r, c.g, c.b); } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.computeVertexNormals();
  const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide, transparent: true, opacity: 0.8 })); m.visible = false; scene.add(m); return m;
})();

// —— 7. 树：远处简模实例化，近处真树 ——
const TK = ['yang', 'liu', 'yu', 'huai', 'zao'], trees = plan.trees, tInst = {}, tProto = {};
for (const k of TK) {
  const mine = trees.filter(t => t.kind === k); mine.forEach((t, i) => t.slot = i); tInst[k] = [];
  const B = lowTree(k, 0, 0);
  for (const mk in B) { const im = new THREE.InstancedMesh(mergeGeometries(B[mk]), M[mk], Math.max(1, mine.length)); im.count = mine.length; mine.forEach((t, i) => { t.s = 0.85 + ((i * 7919) % 100) / 330; im.setMatrixAt(i, m4.compose(new THREE.Vector3(t.x, 0, t.z), q.setFromAxisAngle(UP, i), new THREE.Vector3(t.s, t.s, t.s))); }); im.castShadow = true; im.computeBoundingSphere(); scene.add(im); tInst[k].push(im); }
  tProto[k] = [1, 2, 3].map(seed => { const t = buildTree(k, 0, 0, seed), g = new THREE.Group(); for (const mk in t.B) { if (!t.B[mk].length) continue; const mesh = new THREE.Mesh(mergeGeometries(t.B[mk]), M[mk]); mesh.castShadow = true; mesh.receiveShadow = true; if (M[mk].userData.depth) mesh.customDepthMaterial = M[mk].userData.depth; g.add(mesh); } return g; });
}
const tActive = new Map();
function updateTrees(cam, tgt) {
  const want = cam.position.y < 90 ? trees.map(t => [t, Math.hypot(t.x - tgt.x, t.z - tgt.z)]).filter(([, d]) => d < 70).sort((a, b) => a[1] - b[1]).slice(0, 40).map(([t]) => t) : [];
  const ws = new Set(want);
  const setT = (t, hide) => { for (const im of tInst[t.kind]) { im.setMatrixAt(t.slot, hide ? m4.makeScale(0, 0, 0) : m4.compose(new THREE.Vector3(t.x, 0, t.z), q.setFromAxisAngle(UP, t.slot), new THREE.Vector3(t.s, t.s, t.s))); im.instanceMatrix.needsUpdate = true; } };
  for (const [t, g] of tActive) if (!ws.has(t)) { scene.remove(g); tActive.delete(t); setT(t, false); }
  for (const t of want) if (!tActive.has(t)) { const g = tProto[t.kind][t.slot % 3].clone(); g.position.set(t.x, 0, t.z); g.rotation.y = t.slot; g.scale.setScalar(t.s); scene.add(g); tActive.set(t, g); setT(t, true); }
}

// —— 8. 名字标签 ——
const labels = [];
const label = (text, x, y, z, cls, minH = 0, maxH = 1e9) => { const d = document.createElement('div'); d.className = 'lab ' + cls; d.textContent = text; const o = new CSS2DObject(d); o.position.set(x, y, z); scene.add(o); labels.push({ o, d, minH, maxH, cls }); return o; };
for (const s of allStreets) {
  if (s.cls === 'alley' && s.name === '无名小巷') continue;
  const p = s.pts, mid = s.cls === 'main' ? W(1140, 692) : p[Math.floor((p.length - 1) / 2)], nxt = s.cls === 'main' ? mid : p[Math.floor((p.length - 1) / 2) + 1] || mid;
  const m = s.cls === 'alley' ? [(p[0][0] + p[1][0]) / 2, p[0][1]] : [(mid[0] + nxt[0]) / 2, (mid[1] + nxt[1]) / 2];
  label(s.name + (s.cls === 'alley' ? '（位置推测）' : ''), m[0], 3, m[1], 'st ' + s.cls, 0, s.cls === 'alley' ? 420 : 1e9);
}
for (const l of LANDMARKS) { const a = W(l.r[0], l.r[1]), b = W(l.r[2], l.r[3]); label(l.name, (a[0] + b[0]) / 2, 14, (a[1] + b[1]) / 2, 'lm'); }
for (const t of TOWERS) { const p = W(...t.px); label(t.name, p[0], 26, p[1], 'lm'); }
for (const g of GATES) { const p = W(...g.px); label(g.name, p[0], 28, p[1] + (g.id === 'beijige' ? 8 : 0), 'lm'); }
{ const p = W(...POND.px); label('水塘', p[0], 4, p[1], 'st lane'); label('西关堡', W(160, 600)[0], 8, W(160, 600)[1], 'lm'); label('沙河（示意）', W(40, 0)[0], 4, -150, 'st lane'); }
for (const l of lots) if (l.famous) label(l.famous + '（位置推测）', l.c.x, 15, l.c.z, 'fam');

// —— 9. 镜头、天光、交互 ——
const ctr = new THREE.Vector3(0, 0, 40);
const env = makeEnv(scene, renderer, M, { center: ctr.clone(), radius: 90, maxLights: 0 });
const orbit = new OrbitControls(camera, renderer.domElement); orbit.enableDamping = true; orbit.maxPolarAngle = Math.PI * 0.48; orbit.maxDistance = 1800;
const VIEWS = {
  all: [[60, 760, 820], [0, 0, 40]],
  shiqiao: [[40, 22, 60], [3, 2, 16]],
  north: [[-60, 120, 40], [20, 0, -160]],
  nanying: [[420, 60, 150], [345, 0, 80]],
  xiguan: [[-480, 70, 120], [-560, 0, 30]],
  mushi: [[-420, 60, 360], [-520, 0, 280]],
};
const fly = { to: null };
const go = k => { const [p, t] = VIEWS[k]; fly.to = { p: new THREE.Vector3(...p), t: new THREE.Vector3(...t) }; };
camera.position.set(...VIEWS.all[0]); orbit.target.set(...VIEWS.all[1]);
document.querySelectorAll('[data-go]').forEach(b => b.onclick = () => go(b.dataset.go));
const tm = $('time'), tl = $('timeLabel');
const showTime = () => { env.set(+tm.value); tl.textContent = `${Math.floor(+tm.value)}:${String(Math.round((+tm.value % 1) * 60)).padStart(2, '0')}`; }; tm.oninput = showTime; showTime();
scene.fog.near = 400; scene.fog.far = 2600;
const layer = (id, fn) => { const el = $(id); const f = () => fn(el.checked); el.onchange = f; f(); };
layer('lyMap', v => mapPlane.visible = v);
layer('lyEvid', v => { evid.visible = v; $('legEvid').style.display = v ? 'block' : 'none'; });
layer('lyNames', v => labels.forEach(l => l.o.visible = v));
layer('lyZone', v => { zoneLayer.visible = v; cityRoot.visible = !v; $('legZone').style.display = v ? 'block' : 'none'; });
$('legZone').innerHTML = Object.values(ZONES).map(z => `<div><i style="background:${z.color}"></i>${z.name}</div>`).join('');
$('legEvid').innerHTML = [['map', '按城图描'], ['inferred', '推断（名称有据，位置推断）'], ['illustrative', '艺术补足 / 位置示意']].map(([k, t]) => `<div><i style="background:${CONF_COLOR[k]}"></i>${t}</div>`).join('');
// WASD
const keys = {}; addEventListener('keydown', e => keys[e.code] = true); addEventListener('keyup', e => keys[e.code] = false);
// 点击：查街、查院子、查地标
const ray = new THREE.Raycaster(), ndc = new THREE.Vector2(), info = $('info'), hl = new THREE.Group(); scene.add(hl);
const zh = { main: '一级：东西大街', lane: '二级巷（直通大街的南北巷）', alley: '三级巷 / 胡同（东西向，院门开在这里）', market: '关厢商街' };
const segD = (p, a, b) => { const ab = [b[0] - a[0], b[1] - a[1]], t = Math.max(0, Math.min(1, ((p[0] - a[0]) * ab[0] + (p[1] - a[1]) * ab[1]) / (ab[0] ** 2 + ab[1] ** 2))); return Math.hypot(p[0] - a[0] - ab[0] * t, p[1] - a[1] - ab[1] * t); };
let down = null; renderer.domElement.addEventListener('pointerdown', e => down = [e.clientX, e.clientY]);
renderer.domElement.addEventListener('pointerup', e => {
  if (!down || Math.hypot(e.clientX - down[0], e.clientY - down[1]) > 4) return;
  ndc.set(e.clientX / innerWidth * 2 - 1, -(e.clientY / innerHeight) * 2 + 1); ray.setFromCamera(ndc, camera);
  const hit = new THREE.Vector3(); if (!ray.ray.intersectPlane(new THREE.Plane(new THREE.Vector3(0, 1, 0), 0), hit)) return;
  const p = [hit.x, hit.z]; hl.clear();
  let best = null, bd = 1e9; for (const s of allStreets) for (let i = 0; i < s.pts.length - 1; i++) { const d = segD(p, s.pts[i], s.pts[i + 1]) - s.width / 2; if (d < bd) { bd = d; best = s; } }
  if (best && bd < 1.2) {
    const s = best; hl.add(new THREE.Mesh(ribbon(s.pts, s.width + 1.5, 0.7), new THREE.MeshBasicMaterial({ color: '#ffd23f', transparent: true, opacity: 0.55, depthWrite: false })));
    const lenM = s.pts.reduce((a, q, i) => i ? a + Math.hypot(q[0] - s.pts[i - 1][0], q[1] - s.pts[i - 1][1]) : 0, 0);
    info.innerHTML = `<b>${s.name}</b>${s.modern ? `（今 ${s.modern}）` : ''}<br>${zh[s.cls]} · 长约 ${Math.round(lenM)} 米 · 示意宽 ${s.width} 米<br>` +
      `名称：<span class="tag" style="background:${CONF_COLOR[s.conf.name]}">${CONF_TEXT[s.conf.name]}</span> 走向位置：<span class="tag" style="background:${CONF_COLOR[s.conf.geom]}">${CONF_TEXT[s.conf.geom]}</span>` +
      (s.note ? `<br>${s.note}` : '') + `<br><span class="src">依据：${(s.src || []).map(k => SRC[k]).join('；')}</span>`;
    return;
  }
  const lot = lots.find(l => inPoly(p, l.fp));
  if (lot) { const Z = ZONES[lot.zone]; hl.add(new THREE.Mesh(new THREE.ShapeGeometry(new THREE.Shape(lot.fp.map(q => new THREE.Vector2(q[0], -q[1])))).rotateX(-Math.PI / 2).translate(0, 0.5, 0), new THREE.MeshBasicMaterial({ color: '#ffd23f', transparent: true, opacity: 0.45, depthWrite: false })));
    info.innerHTML = `<b>${lot.famous || P[lot.key].name}</b>${lot.famous ? `（${P[lot.key].name}）` : ''}<br>分区：<span class="tag" style="background:${Z.color}">${Z.name}</span>${lot.street ? ` · 临 ${lot.street}` : ''}<br>${lot.fnote || Z.note}<br><span class="src">院子形制：晋北清末民居示意复原（民居样板）；这一座摆在这里是规划推定，不是实测户址。</span>`; return; }
  const lm = LANDMARKS.find(l => { const a = W(l.r[0], l.r[1]), b = W(l.r[2], l.r[3]); return p[0] > a[0] && p[0] < b[0] && p[1] > a[1] && p[1] < b[1]; });
  if (lm) { info.innerHTML = `<b>${lm.name}</b><br>${lm.note || ''}<br><span class="src">位置按乾隆州城全图；这里只是体块示意，精细模型在龟城3D。</span>`; return; }
  info.innerHTML = '点街道、院子或古建筑看说明。';
});
const st = $('stats'); const counts = {}; for (const l of lots) counts[l.key] = (counts[l.key] || 0) + 1;
const zc = {}; for (const l of lots) zc[l.zone] = (zc[l.zone] || 0) + 1;
const named = allStreets.filter(s => s.name !== '无名小巷').length, buildMs = Math.round(performance.now() - t0);
$('summary').innerHTML = `院子 <b>${lots.length}</b> 座（城内 ${lots.filter(l => l.zone !== 'guan2').length}、关厢 ${zc.guan2 || 0}）· 树 ${trees.length} 棵<br>街巷 ${allStreets.length} 条，有名字的 ${named} 条<br>` +
  Object.entries(counts).map(([k, n]) => `${P[k].name} ${n}`).join('、');
let frames = 0, last = performance.now(), lastUp = 0;
const f = new THREE.Vector3(), rt = new THREE.Vector3(), clk = new THREE.Clock();
function loop() {
  const now = performance.now(), dt = Math.min(clk.getDelta(), 0.1); WIND.time.value += dt;
  if (fly.to) { camera.position.lerp(fly.to.p, 0.07); orbit.target.lerp(fly.to.t, 0.07); if (camera.position.distanceTo(fly.to.p) < 0.5) fly.to = null; }
  camera.getWorldDirection(f); f.y = 0; f.normalize(); rt.set(-f.z, 0, f.x);
  const sp = (keys.ShiftLeft ? 60 : 18) * dt * Math.max(1, camera.position.y / 25); const mv = new THREE.Vector3();
  if (keys.KeyW) mv.add(f); if (keys.KeyS) mv.sub(f); if (keys.KeyD) mv.add(rt); if (keys.KeyA) mv.sub(rt);
  if (mv.lengthSq()) { mv.normalize().multiplyScalar(sp); camera.position.add(mv); orbit.target.add(mv); fly.to = null; }
  orbit.update();
  if (now - lastUp > 200) { lastUp = now; updateLots(camera, orbit.target); updateTrees(camera, orbit.target); env.follow(orbit.target.clone().setY(0)); scene.fog.near = 400; scene.fog.far = 2600;
    const h = camera.position.y; for (const l of labels) l.d.style.display = h >= l.minH && h <= l.maxH ? '' : 'none'; }
  renderer.render(scene, camera); css.render(scene, camera);
  frames++; if (now - last > 600) { const fps = Math.round(frames * 1000 / (now - last)); frames = 0; last = now; st.textContent = `每秒 ${fps} 帧 · 绘制 ${renderer.info.render.calls} 次 · ${(renderer.info.render.triangles / 1e6).toFixed(2)} 百万三角形 · 精模 ${active.size} 座 · 生成 ${buildMs} 毫秒`; }
  requestAnimationFrame(loop);
}
loop();
addEventListener('resize', () => { camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix(); renderer.setSize(innerWidth, innerHeight); css.setSize(innerWidth, innerHeight); });
window.__view = (px, py, pz, tx, ty, tz) => { fly.to = null; orbit.target.set(tx, ty, tz); camera.position.set(px, py, pz); orbit.update(); updateLots(camera, orbit.target); updateTrees(camera, orbit.target); env.follow(orbit.target.clone().setY(0)); scene.fog.near = 400; scene.fog.far = 2600; const h = py; for (const l of labels) l.d.style.display = h >= l.minH && h <= l.maxH ? '' : 'none'; renderer.render(scene, camera); css.render(scene, camera); };
window.__set = (id, v) => { const el = $(id); el.checked = v; el.onchange(); };
window.__time = h => { tm.value = h; showTime(); };
window.__ready = true;
