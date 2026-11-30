import * as THREE from 'three';

// 通用构件（长方形平面版）：柱网、额枋、隔扇、门洞墩台……
export const box = (w, h, d, m, x = 0, y = 0, z = 0) => { const o = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); o.position.set(x, y, z); return o; };
export const cyl = (r, h, m, x, y, z, seg = 14) => { const o = new THREE.Mesh(new THREE.CylinderGeometry(r, r * 1.04, h, seg), m); o.position.set(x, y + h / 2, z); return o; };
const span = (h, n) => { const a = []; for (let i = 0; i <= n; i++) a.push(-h + 2 * h * i / n); return a; };

// 四周一圈的「边」：每条边给出 (中心, 朝向角, 长度)
function edges(hx, hz, bx, bz) {
  const out = [];
  for (const [sgn, ang] of [[1, 0], [-1, Math.PI]]) { const xs = span(hx, bx); for (let i = 0; i < bx; i++) out.push({ x: (xs[i] + xs[i + 1]) / 2, z: sgn * hz, ang, L: 2 * hx / bx, i }); }
  for (const [sgn, ang] of [[1, Math.PI / 2], [-1, -Math.PI / 2]]) { const zs = span(hz, bz); for (let i = 0; i < bz; i++) out.push({ x: sgn * hx, z: (zs[i] + zs[i + 1]) / 2, ang, L: 2 * hz / bz, i }); }
  return out;
}

export function columnsRect(hx, hz, bx, bz, y, h, r, M) {
  const g = new THREE.Group(); const seen = new Set();
  const add = (x, z) => { const k = x.toFixed(2) + ',' + z.toFixed(2); if (seen.has(k)) return; seen.add(k); g.add(cyl(r, h, M.column, x, y, z)); g.add(cyl(r * 1.5, 0.2, M.stone, x, y, z)); };
  for (const x of span(hx, bx)) { add(x, hz); add(x, -hz); }
  for (const z of span(hz, bz)) { add(hx, z); add(-hx, z); }
  return g;
}

export function beamRect(hx, hz, bx, bz, y, h, d, M) {
  const g = new THREE.Group();
  for (const e of edges(hx, hz, bx, bz)) { const b = box(e.L, h, d, e.i % 2 ? M.caihua1 : M.caihua0); b.rotation.y = e.ang; b.position.set(e.x, y + h / 2, e.z); g.add(b); }
  for (const [w, dd, x, z] of [[2 * hx + d, d * 1.3, 0, hz], [2 * hx + d, d * 1.3, 0, -hz], [d * 1.3, 2 * hz + d, hx, 0], [d * 1.3, 2 * hz + d, -hx, 0]]) g.add(box(w, 0.12, dd, M.band, x, y + h + 0.06, z));
  return g;
}

// 隔扇墙。doors: 哪些开间做成板门（如 {front: [1]} 表示 +z 面中间一间）
export function wallsRect(hx, hz, bx, bz, y, h, M, opts = {}) {
  const g = new THREE.Group();
  for (const e of edges(hx, hz, bx, bz)) {
    const solid = opts.solidSides && opts.solidSides(e);
    const geo = new THREE.BoxGeometry(e.L, h, solid ? 0.3 : 0.16); // 实体墙 / 实体隔扇（有厚度，不透光）
    if (!solid) { const uv = geo.attributes.uv; for (let j = 0; j < uv.count; j++) uv.setX(j, uv.getX(j) * Math.max(2, Math.round(e.L / 0.9))); }
    const p = new THREE.Mesh(geo, solid ? M.wall : M.window); p.rotation.y = e.ang;
    const n = new THREE.Vector3(Math.sin(e.ang), 0, Math.cos(e.ang));
    p.position.set(e.x - n.x * 0.06, y + h / 2, e.z - n.z * 0.06); g.add(p);
  }
  return g;
}

// 带券洞的墩台（洞沿 z 方向穿过）。返回 mesh；hw 半宽(x), hd 半深(z), H 高, aw 洞半宽, spring 起拱高
export function archBlock(hw, hd, H, aw, spring, mat, uvFn) {
  const shape = new THREE.Shape();
  shape.moveTo(-hw, 0); shape.lineTo(hw, 0); shape.lineTo(hw, H); shape.lineTo(-hw, H); shape.lineTo(-hw, 0);
  const hole = new THREE.Path(); hole.moveTo(-aw, 0); hole.lineTo(-aw, spring); hole.absarc(0, spring, aw, Math.PI, 0, true); hole.lineTo(aw, 0); hole.lineTo(-aw, 0);
  shape.holes.push(hole);
  const geo = new THREE.ExtrudeGeometry(shape, { depth: 2 * hd, bevelEnabled: false, curveSegments: 28 });
  geo.translate(0, 0, -hd); geo.computeVertexNormals(); uvFn && uvFn(geo, 2);
  return new THREE.Mesh(geo, mat);
}

// 带门洞的墙（门洞真的挖空，可以看穿/穿过）。墙沿 x、厚度沿 z，底边中点在原点。
// holes: [{ x, w, h, arch }] —— arch=true 时洞顶是半圆拱（h 为洞的总高）
export function wallWithHoles(len, h, depth, holes, mat, uvFn) {
  const sh = new THREE.Shape(); sh.moveTo(-len / 2, 0); sh.lineTo(len / 2, 0); sh.lineTo(len / 2, h); sh.lineTo(-len / 2, h); sh.lineTo(-len / 2, 0);
  for (const o of holes) {
    const p = new THREE.Path(), a = o.w / 2;
    p.moveTo(o.x - a, 0);
    if (o.arch) { const sp = Math.max(0.1, o.h - a); p.lineTo(o.x - a, sp); p.absarc(o.x, sp, a, Math.PI, 0, true); }
    else { p.lineTo(o.x - a, o.h); p.lineTo(o.x + a, o.h); }
    p.lineTo(o.x + a, 0); p.lineTo(o.x - a, 0); sh.holes.push(p);
  }
  const geo = new THREE.ExtrudeGeometry(sh, { depth, bevelEnabled: false, curveSegments: 20 });
  geo.translate(0, 0, -depth / 2); geo.computeVertexNormals(); uvFn && uvFn(geo, 2);
  return new THREE.Mesh(geo, mat);
}

// 一对推开的门扇：门洞宽 w、高 h，门轴在两侧，向 -z（里面）推开 ang 弧度。底边中点在原点。
export function doorPair(w, h, mat, ang = 1.35, thick = 0.1) {
  const g = new THREE.Group();
  for (const s of [-1, 1]) {
    const hinge = new THREE.Group(); hinge.position.set(s * w / 2, 0, 0);
    const leaf = new THREE.Mesh(new THREE.BoxGeometry(w / 2 - 0.02, h, thick), mat); leaf.position.set(-s * w / 4, h / 2, 0);
    hinge.add(leaf); hinge.rotation.y = s * ang; g.add(hinge);
  }
  return g;
}

// 把 wallsRect 生成的墙里某几间换成敞开的门（去掉那一间的隔扇/墙面，装一对推开的门扇）。
// walls：wallsRect 的返回值；front / back：要开门的开间序号（正面 +z、背面 -z，从 -x 数起）
export function openBays(walls, hx, hz, bx, y, h, mat, front = [], back = []) {
  const bw = 2 * hx / bx, drop = [];
  for (const i of front) drop.push(i);
  for (const i of back) drop.push(bx + i);
  drop.sort((a, b) => b - a).forEach(k => walls.remove(walls.children[k]));
  for (const [list, z, ry] of [[front, hz, 0], [back, -hz, Math.PI]]) for (const i of list) {
    const dp = doorPair(bw - 0.5, h, mat, 1.35, 0.08); dp.position.set(-hx + (i + 0.5) * bw, y, z - Math.cos(ry) * 0.05); dp.rotation.y = ry; walls.add(dp);
  }
  return walls;
}
