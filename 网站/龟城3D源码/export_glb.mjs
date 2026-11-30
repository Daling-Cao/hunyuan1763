// 打包时运行（build.py 会自动调用）：把每座精细建筑预先生成好，存成 dist/models/<id>.glb
// 用法：node export_glb.mjs            全部导出
//       node export_glb.mjs yongansi   只导出一座
//
// GLB 里只有形状，材质只记名字（见 src/glb.js 开头的说明），所以这里不需要真的画贴图，
// 下面用一个假的 canvas 顶替就行。导出后会马上读回来核对一遍：每一层的三角形数和范围都要和原来一样。

// ———— Node 里没有浏览器的 canvas / FileReader，给个替身 ————
const ctx = new Proxy({}, {
  get(t, k) {
    if (k in t) return t[k];
    if (k === 'getImageData' || k === 'createImageData') return (x, y, w, h) => ({ data: new Uint8ClampedArray((w || x) * (h || y) * 4) });
    if (k === 'measureText') return s => ({ width: String(s).length * 10 });
    if (/^create.*(Gradient|Pattern)$/.test(k)) return () => ({ addColorStop() {} });
    return () => {};
  },
  set(t, k, v) { t[k] = v; return true; },
});
globalThis.document = { createElement: () => ({ width: 1, height: 1, style: {}, getContext: () => ctx }) };
globalThis.window = globalThis; globalThis.self = globalThis;
globalThis.FileReader = class {
  readAsArrayBuffer(b) { b.arrayBuffer().then(r => { this.result = r; this.onload?.({ target: this }); this.onloadend?.({ target: this }); }); }
  readAsDataURL(b) { b.arrayBuffer().then(r => { this.result = `data:${b.type || 'application/octet-stream'};base64,` + Buffer.from(r).toString('base64'); this.onload?.({ target: this }); this.onloadend?.({ target: this }); }); }
};

import fs from 'node:fs';
import path from 'node:path';
const THREE = await import('three');
const { GLTFExporter } = await import('three/addons/exporters/GLTFExporter.js');
const { GLTFLoader } = await import('three/addons/loaders/GLTFLoader.js');
const { MeshoptDecoder } = await import('three/addons/libs/meshopt_decoder.module.js');
const { NodeIO, Logger } = await import('@gltf-transform/core');
const { EXTMeshoptCompression, KHRMeshQuantization, EXTMeshGPUInstancing } = await import('@gltf-transform/extensions');
const { dedup, prune, reorder, quantize } = await import('@gltf-transform/functions');
const { MeshoptEncoder, MeshoptDecoder: MD2 } = await import('meshoptimizer');
const { makeMaterials } = await import('./src/materials.js');
const { mergeStatic } = await import('./src/merge.js');
const { DETAILED } = await import('./src/registry.js');
const { HISTORY } = await import('./src/history.js');
const { flatMats, OVERRIDES, getProp } = await import('./src/glb.js');

// 建筑接入时必须同步补历史；构件 desc、era 不代替历史卡。
for (const def of DETAILED) {
  const h = HISTORY[def.id];
  if (!h?.intro || !Array.isArray(h.items) || !h.items.length)
    throw new Error(`${def.name} (${def.id}) 缺少历史简介或时间线，请补 src/history.js`);
}

const OUT = 'dist/models';
fs.mkdirSync(OUT, { recursive: true });
await MeshoptEncoder.ready; await MD2.ready;
const io = new NodeIO().registerExtensions([EXTMeshoptCompression, KHRMeshQuantization, EXTMeshGPUInstancing])
  .registerDependencies({ 'meshopt.encoder': MeshoptEncoder, 'meshopt.decoder': MD2 });
const quiet = new Logger(Logger.Verbosity.ERROR);
const warn0 = console.warn; console.warn = (...a) => { if (!String(a[0]).includes('normalized normal')) warn0(...a); };
const only = process.argv.slice(2);
const M = makeMaterials();
const DEF = new THREE.MeshStandardMaterial();

// 一座建筑现场生成后每层的「指纹」：三角形数、包围盒
function stats(layers) {
  return layers.map(l => {
    l.group.updateMatrixWorld(true);
    let tri = 0; const box = new THREE.Box3();
    l.group.traverse(o => {
      if (!o.isMesh || !o.visible) return;
      const g = o.geometry, n = (g.index ? g.index.count : g.attributes.position.count) / 3;
      tri += n * (o.isInstancedMesh ? o.count : 1);
      if (o.isInstancedMesh) { const m = new THREE.Matrix4(); g.computeBoundingBox(); for (let i = 0; i < o.count; i++) { o.getMatrixAt(i, m); box.union(g.boundingBox.clone().applyMatrix4(m).applyMatrix4(o.matrixWorld)); } }
      else box.expandByObject(o, true);
    });
    return { name: l.name, tri: Math.round(tri), box };
  });
}

let fail = 0;
for (const def of DETAILED) {
  if (only.length && !only.includes(def.id)) continue;
  const t0 = performance.now();
  const L = def.mats ? def.mats(M) : null;
  const { layers } = L ? def.build(M, L) : def.build(M);
  layers.forEach(l => mergeStatic(l.group));
  const before = stats(layers);

  // ———— 材质换成「名字」 ————
  const table = flatMats(M, L), byMat = new Map(), byMap = new Map();
  for (const [k, m] of Object.entries(table)) { if (!byMat.has(m)) byMat.set(m, k); if (m.map && !byMap.has(m.map)) byMap.set(m.map, k); }
  const proxies = new Map(); const unknown = new Set();
  const proxy = m => {
    if (proxies.has(m)) return proxies.get(m);
    const u = {}; let k = byMat.get(m);
    if (!k && m.map) k = byMap.get(m.map);           // 克隆出来的（同一张贴图，改了颜色、正反面等）
    if (k) { u.mk = k; const b = table[k]; const over = {}; for (const p of OVERRIDES) if (getProp(m, p) !== getProp(b, p)) over[p] = getProp(m, p); if (Object.keys(over).length) u.over = over; }
    else {
      if (m.map || m.type !== 'MeshStandardMaterial') unknown.add(`${m.type} ${m.name || ''}${m.map ? '（有贴图）' : ''}`);
      const p = {}; for (const q of OVERRIDES) if (q !== 'color' && q !== 'roughness' && q !== 'metalness' && getProp(m, q) !== getProp(DEF, q)) p[q] = getProp(m, q);
      if (Object.keys(p).length) u.p = p;
    }
    const x = new THREE.MeshStandardMaterial({ name: k || m.name || '', color: m.color || 0xffffff, roughness: m.roughness ?? 1, metalness: m.metalness ?? 0, side: m.side === THREE.DoubleSide ? THREE.DoubleSide : THREE.FrontSide });
    if (m.emissive) x.emissive.copy(m.emissive);
    x.userData = u; proxies.set(m, x); return x;
  };
  const scene = new THREE.Scene();
  for (const l of layers) {
    l.group.userData = { ...l.group.userData, layer: 1, name: l.name, desc: l.desc };
    scene.add(l.group);
  }
  scene.traverse(o => {
    if (o === scene) return;
    o.userData.nm = o.name; if (!o.visible) o.userData.hid = 1;
    if (o.isMesh) { o.userData.cs = o.castShadow ? 1 : 0; o.userData.rs = o.receiveShadow ? 1 : 0; o.material = Array.isArray(o.material) ? o.material.map(proxy) : proxy(o.material); }
  });
  if (unknown.size) console.warn(`  ${def.id}：这些材质不在材质表里，只保存了颜色：`, [...unknown].join('，'));

  // ———— 写 GLB，再压缩 ————
  const raw = await new GLTFExporter().parseAsync(scene, { binary: true, onlyVisible: false });
  const doc = await io.readBinary(new Uint8Array(raw)); doc.setLogger(quiet);
  // 顶点压成 16 位整数：误差 = 网格大小 ÷ 65535。一座建筑一两百米，误差不到 2 毫米；
  // 但过街牌楼六座散在全城（几百米），误差会到 4–5 毫米，离防闪烁的 2 厘米太近，所以位置不压缩。
  const span = before.reduce((m, s) => s.box.isEmpty() ? m : Math.max(m, ...['x', 'y', 'z'].map(c => s.box.max[c] - s.box.min[c])), 0);
  await doc.transform(dedup(), prune({ keepLeaves: true, keepAttributes: true, keepExtras: true }), reorder({ encoder: MeshoptEncoder }),
    quantize({ pattern: span > 200 ? /^(NORMAL|TEXCOORD_0)$/ : /^(POSITION|NORMAL|TEXCOORD_0)$/, quantizePosition: 16, quantizeNormal: 10, quantizeTexcoord: 14 }));
  doc.createExtension(EXTMeshoptCompression).setRequired(true).setEncoderOptions({ method: EXTMeshoptCompression.EncoderMethod.QUANTIZE });
  const glb = await io.writeBinary(doc);
  const file = path.join(OUT, def.id + '.glb');
  fs.writeFileSync(file, glb);
  fs.writeFileSync(path.join(OUT, def.id + '.offline.js'),
    `window.hunyuanOfflineModels ||= {};window.hunyuanOfflineModels[${JSON.stringify(def.id)}] = "${Buffer.from(glb).toString('base64')}";\n`);

  // ———— 读回来核对 ————
  const ab = glb.buffer.slice(glb.byteOffset, glb.byteOffset + glb.byteLength);
  const gltf = await new Promise((ok, no) => new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).parse(ab, '', ok, no));
  gltf.scene.traverse(o => { if (o.userData.hid) o.visible = false; });
  const back = [...gltf.scene.children].filter(g => g.userData.layer).map(g => ({ group: g, name: g.userData.name }));
  const after = stats(back);
  const problems = [];
  if (after.length !== before.length) problems.push(`层数 ${before.length} → ${after.length}`);
  before.forEach((b, i) => {
    const a = after[i]; if (!a) return;
    if (a.name !== b.name) problems.push(`第 ${i + 1} 层名字变了：${b.name} → ${a.name}`);
    if (a.tri !== b.tri) problems.push(`「${b.name}」三角形 ${b.tri} → ${a.tri}`);
    const d = Math.max(...['min', 'max'].flatMap(k => ['x', 'y', 'z'].map(c => Math.abs(a.box[k][c] - b.box[k][c]))));
    if (!(d < 0.02)) problems.push(`「${b.name}」范围偏了 ${d.toFixed(3)} 米`);
  });
  const missing = new Set(); gltf.scene.traverse(o => { if (o.isMesh) for (const m of [].concat(o.material)) if (m.userData.mk && !table[m.userData.mk]) missing.add(m.userData.mk); });
  if (missing.size) problems.push('材质名对不上：' + [...missing].join('，'));
  if (problems.length) { fail++; console.error(`✗ ${def.id}：\n   ` + problems.join('\n   ')); }
  console.log(`${problems.length ? '✗' : '✓'} ${def.id.padEnd(12)} ${span.toFixed(0).padStart(4)} 米 ${(glb.byteLength / 1024).toFixed(0).padStart(6)} KB  ${before.length} 层  ${before.reduce((n, s) => n + s.tri, 0)} 个三角形  ${(performance.now() - t0) | 0} ms`);
}
if (fail) { console.error(`有 ${fail} 座建筑核对不过，没有通过。`); process.exit(1); }
