import * as THREE from 'three';

// 闪烁（z-fighting）检查：找出朝向相同、彼此距离不到 tol 米、又在平面上互相重叠的面。
// 用法：网址加 ?zcheck=1，打开后看浏览器控制台；或在控制台运行 window.zcheck()。
// 以后每加一座建筑都跑一次，结果应该是空的。
export function zcheck(scene, { tol = 0.02, minArea = 0.02, cell = 2 } = {}) {
  const tris = []; // {n, d, a:[u0,v0,u1,v1] 平面内包围盒, src, mat, p}
  const va = new THREE.Vector3(), vb = new THREE.Vector3(), vc = new THREE.Vector3(), e1 = new THREE.Vector3(), e2 = new THREE.Vector3(), n = new THREE.Vector3();
  const mw = new THREE.Matrix4(), im = new THREE.Matrix4();
  const visible = o => { for (let p = o; p; p = p.parent) if (!p.visible) return false; return true; };
  let src = 0;
  scene.updateMatrixWorld(true);
  scene.traverse(o => {
    if (!o.isMesh || !visible(o) || o.name === 'section') return;
    const mats = Array.isArray(o.material) ? o.material : [o.material];
    if (mats.every(m => m.polygonOffset && m.polygonOffsetFactor <= -2)) return;   // 已经专门排好先后的（匾额、铺地分层）
    const g = o.geometry, pos = g.attributes.position; if (!pos) return;
    const idx = g.index, triCount = idx ? idx.count / 3 : pos.count / 3;
    const insts = o.isInstancedMesh ? Math.min(o.count, 2) : 1;                 // 实例化的四合院：查前两座就够（模型都一样）
    for (let k = 0; k < insts; k++) {
      if (o.isInstancedMesh) { o.getMatrixAt(k, im); mw.multiplyMatrices(o.matrixWorld, im); } else mw.copy(o.matrixWorld);
      const id = src++;
      for (let t = 0; t < triCount; t++) {
        const i0 = idx ? idx.getX(t * 3) : t * 3, i1 = idx ? idx.getX(t * 3 + 1) : t * 3 + 1, i2 = idx ? idx.getX(t * 3 + 2) : t * 3 + 2;
        va.fromBufferAttribute(pos, i0).applyMatrix4(mw); vb.fromBufferAttribute(pos, i1).applyMatrix4(mw); vc.fromBufferAttribute(pos, i2).applyMatrix4(mw);
        e1.subVectors(vb, va); e2.subVectors(vc, va); n.crossVectors(e1, e2); const area = n.length() / 2; if (area < minArea) continue; n.normalize();
        if (n.y < -0.9 && Math.max(va.y, vb.y, vc.y) < 0.05) continue;   // 贴在地上、朝下的底面，看不见
        // 平面内两根轴
        const ax = Math.abs(n.y) > 0.9 ? [0, 2] : Math.abs(n.x) > Math.abs(n.z) ? [2, 1] : [0, 1];
        const c = [va, vb, vc].map(v => [v.getComponent(ax[0]), v.getComponent(ax[1])]);
        tris.push({ m: mats[0], n: n.clone(), d: n.dot(va), c, box: [Math.min(c[0][0], c[1][0], c[2][0]), Math.min(c[0][1], c[1][1], c[2][1]), Math.max(c[0][0], c[1][0], c[2][0]), Math.max(c[0][1], c[1][1], c[2][1])], src: id, mat: (mats[0].name || mats[0].color?.getHexString?.() || '?'), obj: o.name || o.parent?.name || '', p: va.clone(), area });
      }
    }
  });
  // 按（朝向，平面位置）分桶
  const key = (t, dd = 0) => `${Math.round(t.n.x * 20)},${Math.round(t.n.y * 20)},${Math.round(t.n.z * 20)}|${Math.floor(t.d / tol) + dd}`;
  const buckets = new Map();
  for (const t of tris) { const k = key(t); if (!buckets.has(k)) buckets.set(k, []); buckets.get(k).push(t); }
  const ov = (a, b) => Math.max(0, Math.min(a[2], b[2]) - Math.max(a[0], b[0])) * Math.max(0, Math.min(a[3], b[3]) - Math.max(a[1], b[1]));
  // 「埋住」的面：和另一个朝向相反的面贴在一起（两块东西叠放的接触面），从外面看不见，不算
  const okey = t => `${Math.round(-t.n.x * 20)},${Math.round(-t.n.y * 20)},${Math.round(-t.n.z * 20)}|`;
  for (const t of tris) {
    for (const dd of [-1, 0, 1]) { const list = buckets.get(okey(t) + (Math.floor(-t.d / tol) + dd)); if (!list) continue;
      for (const u of list) if (Math.abs(u.d + t.d) < 0.003 && ov(t.box, u.box) > 0 && centroidIn(t.c, u.c)) { t.buried = true; break; }
      if (t.buried) break; }
  }
  const hits = new Map();
  const ovX = (a, b) => Math.max(0, Math.min(a[2], b[2]) - Math.max(a[0], b[0])) * Math.max(0, Math.min(a[3], b[3]) - Math.max(a[1], b[1]));
  for (const [k, list] of buckets) {
    const other = [...list, ...(buckets.get(key(list[0], 1)) || [])];
    const grid = new Map();
    for (const t of other) for (let gx = Math.floor(t.box[0] / cell); gx <= Math.floor(t.box[2] / cell); gx++) for (let gy = Math.floor(t.box[1] / cell); gy <= Math.floor(t.box[3] / cell); gy++) { const gk = gx + ',' + gy; if (!grid.has(gk)) grid.set(gk, []); grid.get(gk).push(t); }
    const seen = new Set();
    for (const cellList of grid.values()) {
      if (cellList.length > 400) continue;
      for (let i = 0; i < cellList.length; i++) for (let j = i + 1; j < cellList.length; j++) {
        const a = cellList[i], b = cellList[j]; if (a.buried || b.buried) continue;
        if (a.m === b.m && (!a.m.map || a.m.userData.worldUV)) continue;   // 同一种材质、贴图按世界坐标铺：重合的面一模一样，看不出闪   // 同一种纯色材质：两个面颜色、光照完全一样，叠在一起也看不出闪
        if (Math.abs(a.d - b.d) >= tol) continue;
        const o = ov(a.box, b.box); if (o < 0.04 || !(triOverlap(a.c, b.c) || triOverlap(b.c, a.c))) continue;
        const pk = a.src < b.src ? a.src + '-' + b.src : b.src + '-' + a.src; if (seen.has(pk + i + j)) continue; seen.add(pk + i + j);
        const name = [a.mat + (a.obj ? '@' + a.obj : ''), b.mat + (b.obj ? '@' + b.obj : '')].sort().join('  ×  ');
        const h = hits.get(name) || { n: 0, area: 0, gap: 1, at: null }; h.n++; h.area += o; h.gap = Math.min(h.gap, Math.abs(a.d - b.d)); h.at = h.at || [a.p.x.toFixed(1), a.p.y.toFixed(2), a.p.z.toFixed(1)].join(','); if (!h.ex) h.ex = [a.src, b.src, a.n.toArray().map(v => +v.toFixed(2)), +a.d.toFixed(3), +b.d.toFixed(3), a.box.map(v => +v.toFixed(2)), b.box.map(v => +v.toFixed(2)), a.obj, b.obj]; hits.set(name, h);
      }
    }
  }
  const rep = [...hits.entries()].sort((x, y) => y[1].area - x[1].area).map(([k, v]) => ({ pair: k, count: v.n, area: +v.area.toFixed(1), minGap: +v.gap.toFixed(3), at: v.at, ex: v.ex }));
  console.log('zcheck:', tris.length, 'triangles,', rep.length, 'problem pairs'); console.table(rep.slice(0, 60));
  return rep;
}

// a 的重心和往三个角收一点的三个点，有没有落在 b 里面（相邻的两个三角形只共边，不会被算进来）
function triOverlap(a, b) {
  const cx = (a[0][0] + a[1][0] + a[2][0]) / 3, cy = (a[0][1] + a[1][1] + a[2][1]) / 3;
  const pts = [[cx, cy], ...a.map(v => [cx + (v[0] - cx) * 0.7, cy + (v[1] - cy) * 0.7])];
  const s = (p, q, r) => (p[0] - r[0]) * (q[1] - r[1]) - (q[0] - r[0]) * (p[1] - r[1]);
  const inside = p => { const d1 = s(p, b[0], b[1]), d2 = s(p, b[1], b[2]), d3 = s(p, b[2], b[0]); const e = 1e-6; return (d1 > e && d2 > e && d3 > e) || (d1 < -e && d2 < -e && d3 < -e); };
  return pts.some(inside);
}

function centroidIn(a, b) {
  const p = [(a[0][0] + a[1][0] + a[2][0]) / 3, (a[0][1] + a[1][1] + a[2][1]) / 3];
  const s = (p, q, r) => (p[0] - r[0]) * (q[1] - r[1]) - (q[0] - r[0]) * (p[1] - r[1]);
  const d1 = s(p, b[0], b[1]), d2 = s(p, b[1], b[2]), d3 = s(p, b[2], b[0]);
  return (d1 >= 0 && d2 >= 0 && d3 >= 0) || (d1 <= 0 && d2 <= 0 && d3 <= 0);
}
