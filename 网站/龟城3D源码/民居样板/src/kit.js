import { kangHouse } from './kang.js';
import { treeMaterials, LOWCOL } from './trees.js';
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { pattern, barGeo, drawText, drawPapercut, woodGrain } from './detail.js';

// =====================================================================
// 浑源（晋北·大同一带）清末民居 · 构件工具箱
// ---------------------------------------------------------------------
// 每座房子用一份「剖面」数据描述：几根檩、在哪、多高；柱、梁、瓜柱的位置。
// 其余（椽、望板、瓦面、山墙、后墙、门窗、墀头、博缝……）都从这份数据推出来，
// 所以构件之间严丝合缝；墙、屋面都是有厚度的实体。
// 房子本地坐标：x 横向（面宽），y 向上（台基顶 = 0），d = 从前檐柱往后量的进深。
// 本地 z = -d（房子正面朝本地 +z）；整座房子用 place {x, z, ry} 摆进院子。
// 同名的「层」在全院合成一层，逐层搭建时整个院子一起长出来。
// =====================================================================

// —— 几何 ——
const flat = g => { const n = g.index ? g.toNonIndexed() : g; for (const k of Object.keys(n.attributes)) if (!['position', 'normal', 'uv'].includes(k)) n.deleteAttribute(k); return n; };
function worldUV(g, s = 1) {   // 按真实尺寸铺贴图（在世界坐标里算，所以转了方向的房子砖缝也对）
  const p = g.attributes.position, uv = new Float32Array(p.count * 2);
  const a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3(), n = new THREE.Vector3();
  for (let i = 0; i < p.count; i += 3) {
    a.fromBufferAttribute(p, i); b.fromBufferAttribute(p, i + 1); c.fromBufferAttribute(p, i + 2);
    n.subVectors(c, b).cross(a.clone().sub(b)); const ax = Math.abs(n.x), ay = Math.abs(n.y), az = Math.abs(n.z);
    for (let k = 0; k < 3; k++) {
      const x = p.getX(i + k), y = p.getY(i + k), z = p.getZ(i + k);
      const [u, v] = ax >= ay && ax >= az ? [z, y] : ay >= az ? [x, z] : [x, y];
      uv[(i + k) * 2] = u * s; uv[(i + k) * 2 + 1] = v * s;
    }
  }
  g.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); return g;
}

// —— 材质 ——
function canvasTex(w, h, draw) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; t.wrapS = t.wrapT = THREE.RepeatWrapping; return t;
}
const rnd = (() => { let s = 7; return () => (s = (s * 16807) % 2147483647) / 2147483647; })();
const brickTex = (base, mortar = '#8f8b84') => canvasTex(256, 256, (g, w, h) => {
  g.fillStyle = mortar; g.fillRect(0, 0, w, h); const bh = h / 8;
  for (let r = 0; r < 8; r++) for (let k = -1; k < 5; k++) { const bw = w / 4, x = k * bw + (r % 2) * bw / 2, v = base + (rnd() - 0.5) * 18; g.fillStyle = `rgb(${v},${v - 2},${v - 6})`; g.fillRect(x + 2, r * bh + 2, bw - 4, bh - 4); }
});
const speck = (bg, lo, hi, n = 600, a = 0.35) => canvasTex(128, 128, (g, w, h) => { g.fillStyle = bg; g.fillRect(0, 0, w, h); for (let i = 0; i < n; i++) { const v = lo + rnd() * (hi - lo); g.fillStyle = `rgba(${v},${v},${v - 6},${a})`; g.fillRect(rnd() * w, rnd() * h, 2, 2); } });
export function makeMaterials() {
  const std = o => new THREE.MeshStandardMaterial({ roughness: 0.9, ...o });
  return {
    brick: std({ map: brickTex(112) }), brickLight: std({ color: '#9c968c' }),
    stone: std({ map: speck('#a7a39a', 140, 190, 900) }),
    floor: std({ map: canvasTex(128, 128, (g, w, h) => { g.fillStyle = '#6f6c66'; g.fillRect(0, 0, w, h); for (let i = 0; i < 2; i++) for (let j = 0; j < 2; j++) { const v = 118 + rnd() * 16; g.fillStyle = `rgb(${v},${v - 3},${v - 8})`; g.fillRect(i * 64 + 2, j * 64 + 2, 60, 60); } }) }),
    path: std({ map: canvasTex(128, 128, (g, w, h) => { g.fillStyle = '#6a665f'; g.fillRect(0, 0, w, h); for (let r = 0; r < 4; r++) for (let k = -1; k < 3; k++) { const v = 105 + rnd() * 18; g.fillStyle = `rgb(${v},${v - 2},${v - 6})`; g.fillRect(k * 64 + (r % 2) * 32 + 2, r * 32 + 2, 60, 28); } }) }),
    earth: std({ map: speck('#8b7b62', 100, 150, 1400, 0.25), roughness: 1 }),
    plaster: std({ color: '#e8e2d4' }),
    wood: std({ map: woodGrain('#5b2f20'), roughness: 0.72 }), woodRaw: std({ map: woodGrain('#7d5b3d') }), purlin: std({ map: woodGrain('#6a4028'), roughness: 0.8 }),
    bark: std({ map: woodGrain('#4a3a2c'), roughness: 1 }), leaf: std({ color: '#4f6b38', roughness: 0.9, flatShading: true }), leaf2: std({ color: '#6a7f3e', roughness: 0.9, flatShading: true }),
    ...treeMaterials(), ...Object.fromEntries(Object.entries(LOWCOL).map(([k, c]) => [k, std({ color: c, roughness: 0.9, flatShading: true })])),
    // 第三批树：杨树（灰白树皮、亮绿）、柳树（黄绿、垂条两面都看得见）、榆树（深色树皮、墨绿）
    barkW: std({ map: woodGrain('#aaa595'), roughness: 1 }), barkU: std({ map: woodGrain('#3b3027'), roughness: 1 }),
    leafY: std({ color: '#6e9440', roughness: 0.85, flatShading: true }), leafY2: std({ color: '#8eab5c', roughness: 0.85, flatShading: true }),
    leafL: std({ color: '#a6b552', roughness: 0.9, flatShading: true, side: THREE.DoubleSide }), leafL2: std({ color: '#8c9f45', roughness: 0.9, flatShading: true, side: THREE.DoubleSide }),
    leafU: std({ color: '#3a5230', roughness: 0.95, flatShading: true }), leafU2: std({ color: '#4b6338', roughness: 0.95, flatShading: true }),
    lantern: std({ color: '#c0251b', emissive: '#a01810', emissiveIntensity: 0.55, roughness: 0.6 }), gold: std({ color: '#c9a24a', roughness: 0.45, metalness: 0.4 }), bun: std({ color: '#e9d7b0', roughness: 0.9 }), cake: std({ color: '#b5763a', roughness: 0.8 }),
    ...Object.fromEntries([0, 1, 2, 3].map(v => ['hua' + v, new THREE.MeshStandardMaterial({ map: drawPapercut(v), transparent: true, alphaTest: 0.4, roughness: 0.9 })])),
    gateDoor: std({ color: '#2b1d17', roughness: 0.6 }),
    tile: std({ map: speck('#4c4e51', 60, 90, 300, 0.5), roughness: 0.85 }),
    paper: std({ color: '#efe5c8', roughness: 1, emissive: '#3a3020', emissiveIntensity: 0.25 }),
    mat: std({ color: '#c3a466' }), iron: std({ color: '#2a2a2a', roughness: 0.5, metalness: 0.3 }), cloth: std({ color: '#7d2d24' }),
    straw: std({ color: '#b89a5a', roughness: 1 }), jar: std({ color: '#3d2c22', roughness: 0.5 }),
    green: std({ color: '#2f5a4a', roughness: 0.7 }), mud: std({ map: speck('#8a7357', 110, 160, 1600, 0.3), roughness: 1 }), adobe: std({ map: speck('#a08562', 120, 175, 1600, 0.3), roughness: 1 }), blue: std({ color: '#2b3f6b', roughness: 0.9, side: THREE.DoubleSide }), dye: std({ color: '#141c33', roughness: 0.25 }), red: std({ color: '#8a2a1e', roughness: 0.7 }), pit: std({ color: '#1a1612', roughness: 1 }),
  };
}
const UVS = { wood: 1.3, woodRaw: 1.3, purlin: 1.3, bark: 1.5, barkW: 1.5, barkU: 1.5, mud: 0.4, adobe: 0.4, brick: 1, brickLight: 1, stone: 0.8, floor: 1.6, path: 1.4, earth: 0.25, tile: 2 };

// —— 工具箱：一个院子（或一条街）共用一个 ——
export function makeKit(M = makeMaterials()) {
  const K = { M, root: new THREE.Group(), stack: new Map(), doors: [], windows: [], texts: [], solids: [], floors: [], lamps: [], lampFacing: [], low: {}, items: [], halls: [] };
  K.root.name = '浑源民居';
  // 全院共用的搭建顺序（同名的层合成一层）
  for (const n of ['台基', '柱子', '梁架', '楼板、楼梯', '檩、垫板、枋', '椽子', '望板', '苫背、瓦面', '屋脊', '山墙、后墙', '墀头、博缝、排山', '槛墙', '门窗', '屋里', '院墙、大门、影壁']) K.stack.set(n, { desc: '', groups: [] });
  K.layers = () => [...K.stack.entries()].filter(([, v]) => v.groups.length).map(([name, v]) => ({ name, desc: v.desc, groups: v.groups }));
  return K;
}

// 开始一座房子：返回这座房子的作图工具
export function begin(K, name, { x = 0, z = 0, ry = 0, h0 = 0.45 } = {}) {
  const g = new THREE.Group(); g.name = name; g.position.set(x, 0, z); g.rotation.y = ry; K.root.add(g); g.updateMatrixWorld(true);
  const mw = g.matrixWorld, tmp = new THREE.Vector3();
  const toWorld = (lx, ld) => tmp.set(lx, 0, -ld).applyMatrix4(mw).clone();
  const rectW = (x0, x1, d0, d1) => { const ps = [toWorld(x0, d0), toWorld(x1, d1)]; return { x0: Math.min(ps[0].x, ps[1].x), x1: Math.max(ps[0].x, ps[1].x), z0: Math.min(ps[0].z, ps[1].z), z1: Math.max(ps[0].z, ps[1].z) }; };
  const C = { K, g, h0, M: K.M };
  // 远处看的简模：fn(b) 往桶里放几何（本房子的坐标），自动换成世界坐标存进 K.low
  C.lowL = fn => { const B = {}; fn(k => (B[k] ||= [])); for (const k in B) for (const q of B[k]) (K.low[k] ||= []).push(q.applyMatrix4(mw)); };
  C.box = (list, x0, x1, y0, y1, d0, d1) => { const q = new THREE.BoxGeometry(x1 - x0, y1 - y0, d1 - d0); q.translate((x0 + x1) / 2, (y0 + y1) / 2 + h0, -(d0 + d1) / 2); list.push(flat(q)); };
  C.cylV = (list, r, x, y0, y1, d, seg = 16) => { const q = new THREE.CylinderGeometry(r, r * 1.03, y1 - y0, seg); q.translate(x, (y0 + y1) / 2 + h0, -d); list.push(flat(q)); };
  C.cylX = (list, r, x0, x1, y, d, seg = 14) => { const q = new THREE.CylinderGeometry(r, r, x1 - x0, seg); q.rotateZ(Math.PI / 2); q.translate((x0 + x1) / 2, y + h0, -d); list.push(flat(q)); };
  C.extX = (list, poly, x0, x1) => {   // (d, y) 多边形沿 x 拉伸
    const sh = new THREE.Shape(poly.map(([d, y]) => new THREE.Vector2(-d, y + h0)));
    const q = new THREE.ExtrudeGeometry(sh, { depth: x1 - x0, bevelEnabled: false, curveSegments: 1 }); q.rotateY(-Math.PI / 2); q.translate(x1, 0, 0); list.push(flat(q));
  };
  C.extD = (list, poly, d0, d1) => {   // (x, y) 多边形沿进深拉伸
    const sh = new THREE.Shape(poly.map(([x, y]) => new THREE.Vector2(x, y + h0)));
    const q = new THREE.ExtrudeGeometry(sh, { depth: d1 - d0, bevelEnabled: false, curveSegments: 6 }); q.translate(0, 0, -d1); list.push(flat(q));
  };
  // 碰撞体（挡人）与可以站的面
  C.solid = (x0, x1, d0, d1, y0 = 0, y1 = 3) => {
    const r = { ...rectW(x0, x1, d0, d1), y0: y0 + h0, y1: y1 + h0 }; K.solids.push(r);
    // 屋里的陈设登记成「能点选的东西」：家具函数用 C.named 起名字；没起名字的算「屋里陈设」
    // 院子里的东西（茅厕之类）起名字时带 any:true 也登记
    if ((K.curLayer === '屋里' || (K.named && K.named.extra && K.named.extra.any)) && K.named !== false) {
      const n = K.named;
      if (n && !n.split && n.item) { const it = n.item; it.x0 = Math.min(it.x0, r.x0); it.x1 = Math.max(it.x1, r.x1); it.z0 = Math.min(it.z0, r.z0); it.z1 = Math.max(it.z1, r.z1); it.y0 = Math.min(it.y0, r.y0); it.y1 = Math.max(it.y1, r.y1); }
      else { const it = { ...r, name: n ? n.name : '屋里陈设', desc: n ? n.desc : '桌椅、柜子、灶台、缸瓮这些屋里的陈设（示意复原）。', house: name, layer: K.curLayer, ...(n && n.extra) }; K.items.push(it); if (n) n.item = it; }
    }
    return r;
  };
  // 给一件家具起名字：fn 里登记的碰撞体合成一件（split：每块各算一件，同一个名字）；name=null 表示不算家具（比如隔墙）
  C.named = (nm, desc, fn, extra = {}) => {
    if (K.named !== undefined && K.named !== null) return fn();   // 外层已经起了名字，就归外层
    K.named = nm === null ? false : { name: nm, desc, split: !!extra.split, extra: extra.split ? { ...extra, split: undefined } : extra, item: null };
    try { return fn(); } finally { K.named = null; }
  };
  C.floor = (x0, x1, d0, d1, top) => K.floors.push({ ...rectW(x0, x1, d0, d1), top: top + h0 });
  // 一层：fn(b, extra)，b('材质名') 拿到这一层这种材质的几何桶
  C.L = (name, desc, fn) => {
    const B = {}, extra = new THREE.Group(); const prevL = K.curLayer; K.curLayer = name; try { fn(k => (B[k] ||= []), extra); } finally { K.curLayer = prevL; }
    const sub = new THREE.Group(); sub.name = name;
    for (const k in B) { const geo = mergeGeometries(B[k], false); if (UVS[k]) worldUV(geo, UVS[k]); const m = new THREE.Mesh(geo, K.M[k]); m.castShadow = k !== 'paper'; m.receiveShadow = true; if (K.M[k].userData.depth) m.customDepthMaterial = K.M[k].userData.depth; sub.add(m); }
    sub.add(extra); g.add(sub);
    if (!K.stack.has(name)) K.stack.set(name, { desc, groups: [] }); const st = K.stack.get(name); if (!st.desc) st.desc = desc; st.groups.push(sub);
  };
  // —— 文字牌（匾、招牌、幌子、对联）：登记到 K.texts，预览页里点一下就能改字 ——
  C.textReg = (id, kind, text) => {
    let e = K.texts.find(t => t.id === id);
    if (!e) {
      e = { id, kind, text, parts: [], set(t) { e.text = t; const seg = String(t).split('|'); for (const p of e.parts) { const old = p.mesh.material.map; p.mesh.material.map = drawText(p.kind, seg[p.part] ?? seg[0], p.w, p.h); p.mesh.material.needsUpdate = true; old?.dispose(); } } };
      K.texts.push(e);
    }
    return e;
  };
  C.textPlane = (parent, e, { part = 0, kind = e.kind, w, h, x, y, z, ry = 0, both = false }) => {
    const seg = String(e.text).split('|');
    for (const side of both ? [0, 1] : [0]) {
      const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshStandardMaterial({ map: drawText(kind, seg[part] ?? seg[0], w, h), roughness: 0.8 }));
      m.material.userData.modelSign = [kind, seg[part] ?? seg[0], w, h];
      m.position.set(x, y, z); m.rotation.y = ry + side * Math.PI; m.userData.text = e; parent.add(m);
      e.parts.push({ mesh: m, part, kind, w, h });
    }
  };
  // 窗花：贴在窗纸上，外面里面都看得见
  C.chuanghua = (b, x, y, dc, size, v) => {
    for (const [d, ry] of [[dc + 0.021, 0], [dc + 0.036, Math.PI]]) { const q = new THREE.PlaneGeometry(size, size).toNonIndexed(); q.rotateY(ry); q.translate(x, y + h0, -d); b('hua' + (v % 4)).push(q); }
  };
  // 红灯笼：一根吊钩、上下金箍、底下穗子
  C.lantern = (b, x, y, d, s = 1) => {
    K.lamps.push(new THREE.Vector3(x, y + h0, -d).applyMatrix4(mw));
    K.lampFacing.push(new THREE.Vector3(0, 0, 1).transformDirection(mw));
    const q = new THREE.SphereGeometry(0.2 * s, 14, 10); q.scale(1, 1.15, 1); q.translate(x, y + h0, -d); b('lantern').push(flat(q));
    for (const yy of [y + 0.22 * s, y - 0.22 * s]) C.cylV(b('gold'), 0.09 * s, x, yy - 0.025 * s, yy + 0.025 * s, d, 12);
    C.cylV(b('iron'), 0.008, x, y + 0.245 * s, y + 0.5 * s, d, 5); C.box(b('gold'), x - 0.02 * s, x + 0.02 * s, y - 0.45 * s, y - 0.245 * s, d - 0.02 * s, d + 0.02 * s);
  };
  C.cylZ = (list, r, x, y, d0, d1, seg = 10) => { const q = new THREE.CylinderGeometry(r, r, d1 - d0, seg); q.rotateX(Math.PI / 2); q.translate(x, y + h0, -(d0 + d1) / 2); list.push(flat(q)); };
  // 木条网（窗棂、栏板）：面板 [x0,x1]×[y0,y1]，立在进深 dc 处
  C.lattice = (list, pat, x0, x1, y0, y1, dc, seed = 1, w = 0.022, dep = 0.035) => {
    for (const [ax, ay, bx, by] of pattern(pat, x1 - x0, y1 - y0, seed)) { const q = barGeo(x0 + ax, y0 + ay, x0 + bx, y0 + by, w, dep); q.translate(0, h0, -dc); list.push(q); }
  };
  // 一扇窗：框 + 花样 + 里面糊纸
  C.sash = (wood, paper, pat, x0, x1, y0, y1, dc, seed) => {
    C.box(wood, x0, x1, y0, y0 + 0.045, dc - 0.03, dc + 0.03); C.box(wood, x0, x1, y1 - 0.045, y1, dc - 0.03, dc + 0.03);
    C.box(wood, x0, x0 + 0.045, y0 + 0.045, y1 - 0.045, dc - 0.03, dc + 0.03); C.box(wood, x1 - 0.045, x1, y0 + 0.045, y1 - 0.045, dc - 0.03, dc + 0.03);
    C.lattice(wood, pat, x0 + 0.045, x1 - 0.045, y0 + 0.045, y1 - 0.045, dc, seed);
    C.box(paper, x0 + 0.03, x1 - 0.03, y0 + 0.03, y1 - 0.03, dc + 0.025, dc + 0.032);
  };
  // 支窗：上沿装合页，点一下往外支起来（独立的物体）
  C.zhiWindow = (extra, pat, x0, x1, y0, y1, dc, seed, open = 0) => {
    const wood = [], paper = [];
    C.sash(wood, paper, pat, x0, x1, y0, y1, dc, seed);
    const pv = new THREE.Group(); pv.position.set(0, y1 + h0, -(dc - 0.03));
    for (const q of [...wood, ...paper]) q.translate(0, -(y1 + h0), dc - 0.03);
    const wm = new THREE.Mesh(mergeGeometries(wood), K.M.wood), pm = new THREE.Mesh(mergeGeometries(paper), K.M.paper);
    wm.castShadow = true; pv.add(wm, pm); extra.add(pv);
    const stick = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 1, 6), K.M.woodRaw);   // 支杆
    extra.add(stick);
    const win = { pivot: pv, open, target: open, stick, len: y1 - y0, x: (x0 + x1) / 2, sill: y0 + h0, z: -(dc - 0.03) };
    pv.traverse(o => { if (o.isMesh) o.userData.win = win; });
    K.windows.push(win); setWindow(win); return win;
  };
  // 门扇：门轴在 (hx, 进深 hd)，宽 w、高 h，sign=+1 向 +x 伸。kind: 'geshan' 五抹隔扇 / 'ban' 板门（门钉、门钹）
  C.door = (extra, { hx, hd, y0, w, h, sign, kind = 'geshan', mat, openSign = 1, pat = 'grid', seed = 1 }) => {
    const parts = [], paper = [], iron = [], dir = sign;
    const lb = (a, c, ya, yb, za, zb, list = parts) => { const q = new THREE.BoxGeometry(Math.abs(c - a), yb - ya, zb - za); q.translate(dir * (a + c) / 2, (ya + yb) / 2, (za + zb) / 2); list.push(flat(q)); };
    if (kind === 'ban') {
      lb(0.005, w - 0.005, 0, h, -0.04, 0.04);
      for (const y of [0.35, h / 2, h - 0.35]) lb(0.02, w - 0.02, y - 0.05, y + 0.05, -0.06, -0.04);   // 屋里一面的穿带
      for (let i = 0; i < 3; i++) for (let j = 0; j < 5; j++) { const q = new THREE.SphereGeometry(0.025, 6, 4); q.translate(dir * (0.12 + i * (w - 0.24) / 2), 0.4 + j * (h - 0.8) / 4, 0.045); iron.push(flat(q)); }   // 门钉
      const mx = dir * (w - 0.16), my = h * 0.47;   // 门钹：一块圆铁板、一个环
      const disc = new THREE.CylinderGeometry(0.085, 0.085, 0.012, 18); disc.rotateX(Math.PI / 2); disc.translate(mx, my, 0.047); iron.push(flat(disc));
      const ring = new THREE.TorusGeometry(0.055, 0.008, 6, 18); ring.translate(mx, my - 0.06, 0.06); iron.push(flat(ring));
    } else {   // 五抹隔扇：下绦环板、裙板、中绦环板、格心（花样）、上抹头
      const T = 0.022, st = 0.055, x0 = st, x1 = w - st;
      lb(0.005, st, 0, h, -T, T); lb(w - st, w - 0.005, 0, h, -T, T);
      const qb = Math.min(0.85, h * 0.36), rails = [0, 0.2, qb, qb + 0.18, h - 0.06];
      for (const y of rails) lb(st, w - st, y, y + 0.06, -T, T);
      const panel = (ya, yb) => { lb(x0, x1, ya, yb, -0.01, 0.01); lb(x0 + 0.04, x1 - 0.04, ya + 0.035, yb - 0.035, -0.016, 0.016); };   // 板心凸起一层
      panel(0.06, 0.2); panel(0.26, qb); panel(qb + 0.06, qb + 0.18);
      for (const [ax, ay, bx, by] of pattern(pat, x1 - x0, h - 0.06 - (qb + 0.24), seed)) {
        const q = barGeo(dir * (x0 + ax), qb + 0.24 + ay, dir * (x0 + bx), qb + 0.24 + by, 0.02, 0.03); parts.push(q);
      }
      lb(0.04, w - 0.04, qb + 0.22, h - 0.04, -0.031, -0.026, paper);
    }
    const pivot = new THREE.Group(); pivot.position.set(hx, y0 + h0, -hd);
    const wm = new THREE.Mesh(mergeGeometries(parts), mat || K.M.wood); wm.castShadow = true; pivot.add(wm);
    if (paper.length) pivot.add(new THREE.Mesh(mergeGeometries(paper), K.M.paper));
    if (iron.length) pivot.add(new THREE.Mesh(mergeGeometries(iron), K.M.iron));
    extra.add(pivot);
    const door = { pivot, open: 0, target: 0, sign: sign * openSign, group: null, rect: null, w, h, dir, kind };
    pivot.traverse(o => { if (o.isMesh) o.userData.door = door; });
    K.doors.push(door); return door;
  };
  // 一对门扇，门洞 [x0,x1]，同开同关；挡人的矩形在门洞。couplet: 门上贴对联（文字条目，'上联|下联'）
  C.pairDoor = (extra, o) => {
    const w = (o.x1 - o.x0) / 2;
    const a = C.door(extra, { ...o, hx: o.x0, w, sign: 1 }), b = C.door(extra, { ...o, hx: o.x1, w, sign: -1, seed: (o.seed || 1) + 1 });
    a.group = b; b.group = a; a.rect = rectW(o.x0, o.x1, o.hd - 0.12, o.hd + 0.12); a.rect.y0 = h0 + o.y0 - 0.1; a.rect.y1 = h0 + o.y0 + o.h;
    a.center = toWorld((o.x0 + o.x1) / 2, o.hd); a.center.y = h0 + o.y0;
    if (o.couplet) {   // 从外面看：右扇（x 大的一扇）贴上联、左扇贴下联
      const e = o.couplet, zf = (o.kind === 'ban' ? 0.047 : 0.03);
      [a, b].forEach((d, i) => C.textPlane(d.pivot, e, { part: 1 - i, kind: 'couplet', w: Math.min(0.26, w * 0.45), h: o.h * 0.62, x: d.dir * w * 0.52, y: o.h * 0.56, z: zf }));
    }
    return a;
  };
  return C;
}

// 支窗的开合（含支杆）
export function setWindow(win) {
  const ang = 0.95 * win.open; win.pivot.rotation.x = -ang;
  const bz = win.z + win.len * Math.sin(ang), by = win.pivot.position.y - win.len * Math.cos(ang);
  win.stick.visible = win.open > 0.05;
  if (win.stick.visible) { const dy = by - win.sill, dz = bz - win.z; const L = Math.hypot(dy, dz); win.stick.scale.y = L; win.stick.position.set(win.x, win.sill + dy / 2, win.z + dz / 2); win.stick.rotation.set(Math.atan2(dz, dy), 0, 0); }
}



// =====================================================================
// 通用「木构架 + 青砖硬山」房子（一层或两层）
// S: 剖面数据，见 types.js。可选项：
//   facades: [{d, base, sill, top, openings, sillKind}]  多层门窗（楼房），不写就用 facade
//   upper:   {y, hole:[x0,x1,d0,d1], stair:{x0,x1,d0,d1}}  二层楼板、楼梯洞、楼梯（沿进深往后上）
//   ridge:   true  硬山双坡，有正脊
//   back.door: [x0, x1, 高]  后墙开门（铺面通后院）
// 门窗 openings 的种类：win 窗、door 隔扇门、pier 砖垛、shop 铺面柜台、open 敞开（棚子）
// =====================================================================
export function hall(K, S, place) {
  const C = begin(K, S.name, { ...place, h0: S.h0 }), { box, cylV, cylX, extX, L } = C;
  K.halls.push({ name: S.name, S, x: place?.x || 0, z: place?.z || 0, ry: place?.ry || 0, floors: 1 + ((S.uppers || []).length || (S.upper ? 1 : 0)) || 1 });   // 院里有哪些房子（说明卡用）
  const W = S.bays.reduce((a, b) => a + b, 0), xs = [-W / 2]; for (const b of S.bays) xs.push(xs.at(-1) + b);
  const GI = W / 2 - 0.2, GO = W / 2 + 0.3, frames = xs;
  const PR = 0.13, WM = S.wall || 'brick';   // WM：山墙、后墙、槛墙用的材料（砖 / 土坯）
  // 椽底线（= 檩顶），前后按坡延出；卷棚段用罗锅椽拱起
  const P = S.purlins.map(([d, y]) => [d, y + PR]);
  const slope = (i, j) => (P[j][1] - P[i][1]) / (P[j][0] - P[i][0]);
  const PT = [[S.eave, P[0][1] + slope(0, 1) * (S.eave - P[0][0])], ...P, [S.slabBack, P.at(-1)[1] + slope(P.length - 2, P.length - 1) * (S.slabBack - P.at(-1)[0])]];
  const line = d => {
    if (S.arc && d > S.arc[0] && d < S.arc[1]) { const [a, b2, hh] = S.arc; return PT.find(p => p[0] === a)[1] + hh * Math.sin(Math.PI * (d - a) / (b2 - a)); }
    let i = 0; while (i < PT.length - 2 && d > PT[i + 1][0]) i++;
    const [a, ya] = PT[i], [b2, yb] = PT[i + 1]; return ya + (yb - ya) * (d - a) / (b2 - a);
  };
  const samples = (d0, d1) => { const s = new Set([d0, d1]); for (const [d] of PT) if (d > d0 && d < d1) s.add(d); if (S.arc) for (let k = 1; k < 16; k++) { const d = S.arc[0] + (S.arc[1] - S.arc[0]) * k / 16; if (d > d0 && d < d1) s.add(d); } return [...s].sort((a, b) => a - b); };
  const band = (d0, d1, o0, o1) => { const ds = samples(d0, d1); return [...ds.map(d => [d, line(d) + o0]), ...ds.slice().reverse().map(d => [d, line(d) + o1])]; };
  const FL = S.facades || [{ base: 0, ...S.facade }], F = FL.at(-1), BK = S.back, GD0 = S.gableFront, BD1 = BK.d1;
  const roofEnd = BK.mode === 'parapet' ? BK.d0 + 0.45 : S.slabBack;
  const U = S.upper || (S.uppers && S.uppers[0]);
  place = place || {};
  const PAT = place.pattern || S.pattern || 'grid', TOP = place.topPattern || S.topPattern || 'huiwen';
  let seed = (place.seed || 1) * 37;
  const XS = S.roof === 'xuanshan', TUN = S.roof === 'tun', FL2 = !!S.flush, XR = XS ? GO + 0.55 : FL2 ? W / 2 - 0.15 : GI;   // flush：屋面正好到两头（游廊一节接一节）   // 悬山：屋面挑出山墙；囤顶：泥背平顶

  L('台基', '先砌台基：青砖包砌，四边压阶条石，上面墁方砖；门前踏跺。', b => {
    const px = S.platformX ?? GO + 0.2, d0 = S.platformFront, d1 = BD1 + 0.2, top = -0.12, bot = -S.h0;   // platformX：游廊这种一节接一节的，台基正好到两头
    box(b(S.baseMat || 'brick'), -px, px, bot, top, d0, d1);
    box(b('stone'), -px - 0.03, px + 0.03, top, 0, d0 - 0.03, d0 + 0.32); box(b('stone'), -px - 0.03, px + 0.03, top, 0, d1 - 0.35, d1 + 0.03);
    for (const s of [-1, 1]) box(b('stone'), s > 0 ? px - 0.32 : -px - 0.03, s > 0 ? px + 0.03 : -px + 0.32, top, 0, d0 + 0.32, d1 - 0.35);
    box(b('floor'), -px + 0.32, px - 0.32, top, 0, d0 + 0.32, d1 - 0.35);
    C.floor(-px, px, d0, d1, 0);
    const n = Math.round(S.h0 / 0.15);
    for (const [x0, x1] of S.steps) for (let k = 1; k < n; k++) {
      const dd = d0 - 0.03 - (n - k) * 0.3; box(b('stone'), x0, x1, bot, bot + k * 0.15, dd, d0 - 0.03);
      C.floor(x0, x1, dd, d0, bot + k * 0.15);
    }
    for (const [bx0, bx1] of S.backSteps || (BK.door ? [BK.door] : [])) for (let k = 1; k < n; k++) {   // 后门外也有踏跺
      const [x0, x1] = [bx0, bx1], dd = d1 + 0.03 + (n - k) * 0.3; box(b('stone'), x0 - 0.2, x1 + 0.2, bot, bot + k * 0.15, d1 + 0.03, dd);
      C.floor(x0 - 0.2, x1 + 0.2, d1, dd, bot + k * 0.15);
    }
  });

  L('柱子', '柱顶石上立柱。两头山面的柱子以后会砌进山墙里，后排柱子砌进后墙。楼房用通柱，一根从地面直通到房顶。', b => {
    for (const x of frames) for (const [d, top, r] of S.cols) {
      box(b('stone'), x - r - 0.08, x + r + 0.08, 0, 0.06, d - r - 0.08, d + r + 0.08); cylV(b('wood'), r, x, 0.06, top + 0.04, d);
      C.solid(x - r, x + r, d - r, d + r, 0, top);
    }
  });

  L('梁架', '每一缝架一榀梁：大梁上立瓜柱，一层层托起上面的梁和檩。', b => {
    for (const x of frames) {
      for (const [d0, d1, y0, y1, hw] of S.beams) box(b('wood'), x - hw, x + hw, y0, y1, d0, d1);
      for (const [d, y0, y1, hw] of S.posts) box(b('wood'), x - hw, x + hw, y0, y1, d - hw, d + hw);
    }
  });

  const UPS = S.uppers || (S.upper ? [S.upper] : []);
  if (UPS.length) L('楼板、楼梯', '楼房：每缝柱子间穿一根承重梁，上面密排楞木，再铺楼板；每层靠山墙留一个楼梯口，木楼梯一步一步往上走，楼梯口围一圈栏杆。', b => UPS.forEach((U, ui) => {
    const y = U.y, yb = ui ? UPS[ui - 1].y : 0, d0 = F.d + 0.175, d1 = BK.d0, [hx0, hx1, hd0, hd1] = U.hole;
    for (const x of frames) box(b('wood'), x - 0.14, x + 0.14, y - 0.44, y - 0.14, F.d - 0.18, BK.d0 + 0.25);   // 承重
    for (let d = d0 + 0.15; d < d1 - 0.05; d += 0.45) {   // 楞木，楼梯口那一段断开
      const segs = d > hd0 && d < hd1 ? [[-GI, hx0], [hx1, GI]] : [[-GI, GI]];
      for (const [a, c] of segs) if (c - a > 0.05) box(b('woodRaw'), a, c, y - 0.14, y - 0.04, d - 0.05, d + 0.05);
    }
    const plank = (a, c, e, f) => { if (c - a > 0.01 && f - e > 0.01) { box(b('woodRaw'), a, c, y - 0.04, y, e, f); C.floor(a, c, e, f, y); } };
    plank(-GI, GI, d0, hd0); plank(-GI, hx0, hd0, hd1); plank(hx1, GI, hd0, hd1); plank(-GI, GI, hd1, d1);
    // 楼梯：从下一层的楼面（或地面）走上来：两根斜梁 + 踏板 + 踢板
    const st = U.stair, hgt = y - yb, n = Math.round(hgt / 0.2), rise = hgt / n, run = (st.d1 - st.d0) / n;
    for (let k = 1; k <= n; k++) {
      const e = st.d0 + (k - 1) * run, f = e + run, top = yb + k * rise;
      box(b('woodRaw'), st.x0, st.x1, top - 0.04, top, e - 0.02, f); box(b('woodRaw'), st.x0, st.x1, top - rise, top - 0.04, e - 0.02, e + 0.01);
      C.floor(st.x0, st.x1, e, f, top);
    }
    for (const x of [st.x0 + 0.04, st.x1 - 0.04]) { const poly = [[st.d0, yb], [st.d0 + 0.3, yb], [st.d1, y - 0.25], [st.d1, y], [st.d1 - 0.2, y]]; extX(b('wood'), poly, x - 0.04, x + 0.04); }
    const open = st.x0 <= -GI + 0.1 ? st.x1 + 0.03 : st.x0 - 0.03, at = d => yb + (d - st.d0) / (st.d1 - st.d0) * hgt;
    const re = hd1 - 0.5;   // 扶手在最上面半米收住：上到顶可以侧身迈上楼板
    for (let k = 0; k <= 6; k++) { const d = st.d0 + 0.1 + (re - st.d0 - 0.1) * k / 6, yy = at(d); box(b('wood'), open - 0.025, open + 0.025, yy, yy + 0.95, d - 0.025, d + 0.025); }
    extX(b('wood'), [[st.d0 + 0.1, yb + 0.95], [re, at(re) + 0.95], [re, at(re) + 1.0], [st.d0 + 0.1, yb + 1.0]], open - 0.03, open + 0.03);
    C.solid(open - 0.04, open + 0.04, st.d0 + 0.1, re, yb, y + 1.0);
    C.solid(st.x0, st.x1, st.d1, st.d1 + 0.05, yb, y - 0.5);   // 楼梯底下的挡板：不能钻到楼梯下面
    box(b('woodRaw'), st.x0, st.x1, yb, y - 0.25, st.d1 - 0.02, st.d1 + 0.03);
    for (let k = 0; k <= 4; k++) { const x = hx0 + (hx1 - hx0) * k / 4; box(b('wood'), x - 0.025, x + 0.025, y, y + 0.95, hd0 - 0.05, hd0); }   // 楼梯口前沿的栏杆
    box(b('wood'), hx0, hx1, y + 0.92, y + 0.98, hd0 - 0.06, hd0 + 0.01);
    C.solid(hx0, hx1, hd0 - 0.06, hd0 + 0.01, y, y + 1);
    if (S.balcony && ui === 0) {   // 挑廊：承重梁挑出来，铺板、围栏杆
      const dp = S.balcony.depth, dd = -dp;
      for (const x of frames) box(b('wood'), x - 0.12, x + 0.12, y - 0.36, y - 0.06, dd - 0.08, F.d + 0.6);
      box(b('woodRaw'), -GI, GI, y - 0.06, y, dd, F.d - 0.1); C.floor(-GI, GI, dd, F.d + 0.2, y);
      box(b('wood'), -GI, GI, y - 0.3, y - 0.06, dd - 0.06, dd);   // 挂檐板
      for (let k = 0, n2 = Math.round(2 * GI / 1.0); k <= n2; k++) { const x = -GI + 0.04 + (2 * GI - 0.08) * k / n2; box(b('wood'), x - 0.04, x + 0.04, y, y + 1.0, dd + 0.01, dd + 0.09); }
      box(b('wood'), -GI, GI, y + 0.95, y + 1.02, dd, dd + 0.1); box(b('wood'), -GI, GI, y + 0.1, y + 0.16, dd + 0.02, dd + 0.08);
      C.lattice(b('wood'), 'huiwen', -GI, GI, y + 0.2, y + 0.88, dd + 0.05, 3, 0.03, 0.03);
      C.solid(-GI, GI, dd - 0.02, dd + 0.1, y, y + 1.05);
    }
  }));

  L('檩、垫板、枋', '檩从这头山墙通到那头山墙；檩下加垫板和枋，把柱子连成一体，也把门窗上面的缝封死。', b => {
    for (const [d, y] of S.purlins) cylX(b('purlin'), PR, -XR - 0.15, XR + 0.15, y, d);   // 悬山的檩头伸出山墙
    for (const [y0, y1, d0, d1] of S.ties) box(b('wood'), -GI, GI, y0, y1, d0, d1);
    const yp = S.purlins.find(p => p[0] === F.d)[1];
    for (let i = 0; i < FL.length - 1; i++) box(b('wood'), -GI, GI, FL[i].top, FL[i + 1].base, F.d - 0.1, F.d + 0.1);   // 楼层之间的腰枋、走马板
    if (!S.balcony) for (let i = 0; i < FL.length - 1; i++) {   // 腰檐：楼上楼下之间挑出一道小瓦檐
      const y0 = FL[i + 1].base - 0.08, d = F.d - 0.1, poly = (o0, o1) => [[-0.85, y0 + o0], [d, y0 + 0.42 + o0], [d, y0 + 0.42 + o1], [-0.85, y0 + o1]];
      extX(b('woodRaw'), poly(-0.05, 0), -GI, GI); extX(b('tile'), poly(0, 0.12), -GO, GO);
      for (let x = -GI + 0.15; x <= GI - 0.14; x += 0.25) extX(b('tile'), poly(0.12, 0.18), x - 0.06, x + 0.06);
      for (const x of frames) box(b('wood'), x - 0.07, x + 0.07, y0 - 0.3, y0 - 0.05, -0.8, d);   // 挑木
    }
    box(b('wood'), -GI, GI, F.top, F.top + 0.3, F.d - 0.1, F.d + 0.1);              // 门窗上面的枋
    box(b('wood'), -GI, GI, F.top + 0.3, yp - PR, F.d - 0.03, F.d + 0.03);           // 垫板，一直顶到檩底
  });

  L('椽子', '檩上钉椽，从后墙一直挑出前檐。卷棚顶最高处用弯的罗锅椽，所以没有屋脊。', b => {
    const n = Math.round((2 * XR - 0.1) / 0.29);
    for (let i = 0; i <= n; i++) { const x = -XR + 0.05 + (2 * XR - 0.1) * i / n; extX(b('woodRaw'), band(S.eave, roofEnd - 0.15, 0, 0.08), x - 0.04, x + 0.04); }
    box(b('woodRaw'), -GI, GI, line(F.d) - 0.02, line(F.d) + 0.09, F.d - 0.015, F.d + 0.015);   // 闸挡板：封住檩上椽子之间的空档
  });

  L('望板', '椽子上满铺望板，屋面从此是一整块。', b => extX(b('woodRaw'), band(S.eave, roofEnd - 0.15, 0.08, 0.11), -XR - 0.15, XR + 0.15));

  L('苫背、瓦面', TUN ? '望板上铺苇箔，再抹厚厚的草泥，中间略鼓（囤顶），不铺瓦；前檐留两个出水嘴。' : '望板上抹泥灰苫背，再铺灰瓦，一垄一垄。', b => {
    const xr = XS ? XR + 0.2 : FL2 ? W / 2 : GO + 0.02;
    if (TUN) {
      extX(b('mud'), band(S.eave, roofEnd, 0.11, 0.36), -GO - 0.02, GO + 0.02);
      extX(b('brickLight'), band(S.eave, S.eave + 0.12, 0.05, 0.38), -GO - 0.02, GO + 0.02);   // 檐口压一道砖
      for (const x of [-GI * 0.5, GI * 0.5]) { const y = line(S.eave) + 0.25; box(b('stone'), x - 0.09, x + 0.09, y - 0.06, y + 0.06, S.eave - 0.45, S.eave + 0.3); }   // 出水嘴
      return;
    }
    extX(b('tile'), band(S.eave, roofEnd, 0.11, 0.24), -xr, xr);
    for (let x = -xr + 0.15; x <= xr - 0.14; x += 0.25) if (XS || FL2 || Math.abs(x) < GI - 0.13) extX(b('tile'), band(S.eave, roofEnd, 0.24, 0.31), x - 0.06, x + 0.06);
    if (XS) for (const s of [-1, 1]) extX(b('tile'), band(S.eave, roofEnd, 0.24, 0.34), s > 0 ? xr - 0.14 : -xr, s > 0 ? xr : -xr + 0.14);   // 边垄
    // 檐口：每垄瓦头一个圆瓦当，两垄之间一个尖滴水
    const ends = [[S.eave, -1]]; if (BK.mode !== 'parapet') ends.push([roofEnd, 1]);
    for (const [de, s] of ends) {
      const y = line(de), dd = de + s * 0.0;
      for (let x = -xr + 0.15; x <= xr - 0.14; x += 0.25) {
        if (!XS && !FL2 && Math.abs(x) >= GI - 0.13) continue;
        C.cylZ(b('tile'), 0.065, x, y + 0.275, dd + (s < 0 ? -0.035 : 0), dd + (s < 0 ? 0 : 0.035), 10);
        const q = new THREE.BoxGeometry(0.13, 0.09, 0.03); q.translate(x + 0.125, y + 0.17 + S.h0, -(dd + s * 0.012)); b('tile').push(flat(q));
      }
    }
  });

  if (S.ridge) L('屋脊', '两坡顶在最高处压一道正脊，两头翘起蝎子尾。', b => {
    const pd = S.purlins.reduce((a, p) => p[1] > a[1] ? p : a)[0], y = line(pd), E = XS ? XR + 0.2 : GO;
    box(b('tile'), -E - 0.05, E + 0.05, y + 0.15, y + 0.58, pd - 0.17, pd + 0.17);
    box(b('brickLight'), -E, E, y + 0.58, y + 0.64, pd - 0.13, pd + 0.13);
    for (let x = -E + 0.6; x < E - 0.5; x += 0.55) box(b('brickLight'), x - 0.18, x + 0.18, y + 0.3, y + 0.46, pd - 0.175, pd + 0.175);   // 脊身花砖
    for (const s of [-1, 1]) { const x = s * (E - 0.05); box(b('tile'), x - 0.14, x + 0.14, y + 0.58, y + 0.95, pd - 0.12, pd + 0.12); box(b('tile'), x + s * 0.12 - 0.08, x + s * 0.12 + 0.08, y + 0.95, y + 1.12, pd - 0.08, pd + 0.08); }
  });

  if (S.chimneys) L('苫背、瓦面', '', b => {   // 烟囱：炕和灶的烟从这里出去
    for (const [x, d] of S.chimneys) { const y = line(d); box(b('brick'), x - 0.24, x + 0.24, y - 0.2, y + 1.0, d - 0.24, d + 0.24); box(b('tile'), x - 0.3, x + 0.3, y + 1.0, y + 1.08, d - 0.3, d + 0.3); box(b('brick'), x - 0.14, x + 0.14, y + 1.08, y + 1.22, d - 0.14, d + 0.14); box(b('pit'), x - 0.1, x + 0.1, y + 1.221, y + 1.23, d - 0.1, d + 0.1); }
  });
  if (place.lanterns) L('门窗', '', b => {   // 门口挂一对红灯笼
    const de = Math.max(S.eave + 0.35, (S.balcony ? -S.balcony.depth + 0.25 : -0.5)), y = (S.balcony ? U.y - 0.85 : line(de) - 0.55);
    for (const x of place.lanterns === true ? [-1.0, 1.0] : place.lanterns) C.lantern(b, x, y, de);
  });
  L('山墙、后墙', '两头砌青砖山墙，一直砌到屋面以上，把柱子、檩头都包在里面；后墙不开窗，挡北风，也挡贼。', (b, extra) => {
    const gable = [[GD0, 0], [BD1, 0], ...samples(GD0, BD1).reverse().map(d => [d, line(d) + (XS ? 0.11 : 0.30)])];   // 悬山：墙砌到望板底
    if (!S.noGables) for (const s of [-1, 1]) { extX(b(WM), gable, s > 0 ? GI : -GO, s > 0 ? GO : -GI); C.solid(s > 0 ? GI : -GO, s > 0 ? GO : -GI, GD0, BD1, 0, 9); }
    const [bx0, bx1, bh] = BK.door || [0, 0, 0];
    const xr = BK.mode === 'open' ? [] : BK.door ? [[-GI, bx0, 0], [bx0, bx1, bh], [bx1, GI, 0]] : [[-GI, GI, 0]];   // open：后面敞开（门楼、游廊）
    for (const [a, c, y0] of xr) {
      if (BK.mode === 'parapet') box(b(WM), a, c, y0, line(BD1) + 0.35, BK.d0, BD1);
      else extX(b(WM), [[BK.d0, y0], [BD1, y0], ...samples(BK.d0, BD1).reverse().map(d => [d, line(d) + 0.11])], a, c);   // 封护檐：砌到瓦底
      if (!y0) C.solid(a, c, BK.d0, BD1, 0, 9);
    }
    if (BK.mode === 'parapet') { const top = line(BD1) + 0.35; box(b(WM === 'adobe' ? 'mud' : 'tile'), -GO - 0.05, GO + 0.05, top, top + 0.12, BK.d0 - 0.08, BD1 + 0.08); }
    if (BK.door) {
      const hd = (BK.d0 + BD1) / 2; box(b('wood'), bx0 - 0.06, bx1 + 0.06, bh - 0.12, bh, BK.d0 - 0.02, BD1 + 0.02);
      box(b('stone'), bx0, bx1, 0, 0.12, BK.d0, BD1);
      C.pairDoor(extra, { x0: bx0, x1: bx1, hd, y0: 0.12, h: bh - 0.13, kind: 'ban', mat: K.M.gateDoor, openSign: -1 });
    }
    if (S.plasterTop && BK.mode !== 'open') {
      for (const s of [-1, 1]) box(b('plaster'), s > 0 ? GI - 0.015 : -GI, s > 0 ? GI : -GI + 0.015, 0, S.plasterTop, F.d + 0.175, BK.d0);
      for (const [a, c, y0] of xr) box(b('plaster'), a, c, y0, S.plasterTop, BK.d0 - 0.015, BK.d0);
    }
  });

  if (XS) L('墀头、博缝、排山', '悬山：屋面挑出山墙，檩头外面钉木博缝板，挡风雨。', b => {
    for (const s of [-1, 1]) extX(b('wood'), band(S.eave, roofEnd, -0.16, 0.3), s > 0 ? XR + 0.15 : -XR - 0.2, s > 0 ? XR + 0.2 : -XR - 0.15);
  });
  else if (!S.noGables) L('墀头、博缝、排山', '山墙前端出挑的墀头托住檐口；山墙顶上贴博缝砖、盖排山瓦。', b => {
    const yt = line(GD0 - 0.25) + 0.09;
    for (const s of [-1, 1]) {
      const xr = s > 0 ? [GI - 0.03, GO + 0.05] : [-GO - 0.05, -GI + 0.03];
      extX(b(WM === 'adobe' ? 'mud' : 'brickLight'), band(S.eave, roofEnd, 0, 0.30), ...(s > 0 ? [GO, GO + 0.04] : [-GO - 0.04, -GO]));
      extX(b(WM === 'adobe' ? 'mud' : 'tile'), band(GD0 - 0.05, BD1, 0.30, 0.37), xr[0] - 0.02, xr[1] + 0.02);
      if (WM !== 'adobe') for (const [k, dd] of [[0, 0.07], [1, 0.15], [2, 0.23]]) box(b('brickLight'), ...xr, yt - 0.54 + k * 0.18, yt - 0.36 + k * 0.18, GD0 - dd, GD0 + 0.05);
    }
  });

  L('槛墙', '门窗下砌矮槛墙（楼上是木裙板）。', b => {
    for (const Fl of FL) for (const o of Fl.openings) {
      const y0 = Fl.base, wood = Fl.sillKind === 'board';
      if (o.t === 'win') { box(b(wood ? 'wood' : WM), o.x0, o.x1, y0, Fl.sill, Fl.d - (wood ? 0.06 : 0.175), Fl.d + (wood ? 0.06 : 0.175)); C.solid(o.x0, o.x1, Fl.d - 0.2, Fl.d + 0.2, y0, y0 + 3); }
      if (o.t === 'pier') { box(b(WM), o.x0, o.x1, y0, Fl.top, Fl.d - 0.175, Fl.d + 0.175); C.solid(o.x0, o.x1, Fl.d - 0.2, Fl.d + 0.2, y0, y0 + 3); }
      if (o.t === 'door') box(b('stone'), o.x0, o.x1, y0, y0 + 0.08, Fl.d - 0.1, Fl.d + 0.1);
      if (o.t === 'panel') { box(b('wood'), o.x0, o.x1, y0, Fl.top, Fl.d - 0.05, Fl.d + 0.05); for (const y of [y0 + 0.5, (y0 + Fl.top) / 2, Fl.top - 0.5]) box(b('wood'), o.x0 + 0.05, o.x1 - 0.05, y - 0.04, y + 0.04, Fl.d - 0.07, Fl.d + 0.07); C.solid(o.x0, o.x1, Fl.d - 0.1, Fl.d + 0.1, y0, y0 + 3); }   // 余塞板
      if (o.t === 'vent') {   // 仓房：整面砖墙，高处一个带铁棂的小气窗
        const v0 = Fl.top - 0.85, v1 = Fl.top - 0.35, m = (o.x0 + o.x1) / 2, w = Math.min(0.5, (o.x1 - o.x0) / 2 - 0.1);
        box(b('brick'), o.x0, o.x1, y0, v0, Fl.d - 0.175, Fl.d + 0.175); box(b('brick'), o.x0, o.x1, v1, Fl.top, Fl.d - 0.175, Fl.d + 0.175);
        box(b('brick'), o.x0, m - w, v0, v1, Fl.d - 0.175, Fl.d + 0.175); box(b('brick'), m + w, o.x1, v0, v1, Fl.d - 0.175, Fl.d + 0.175);
        box(b('pit'), m - w, m + w, v0, v1, Fl.d + 0.1, Fl.d + 0.12); for (let x = m - w + 0.08; x < m + w; x += 0.1) box(b('iron'), x - 0.01, x + 0.01, v0, v1, Fl.d - 0.02, Fl.d + 0.0);
        C.solid(o.x0, o.x1, Fl.d - 0.2, Fl.d + 0.2, y0, y0 + 3);
      }
      if (o.t === 'lan' || o.t === 'open') {   // 游廊：檐下倒挂楣子；lan 再加一道坐凳栏杆（能坐）
        C.lattice(b('wood'), 'denglong', o.x0, o.x1, Fl.top - 0.38, Fl.top, Fl.d, seed + 5, 0.022, 0.03);
        box(b('wood'), o.x0, o.x1, Fl.top - 0.4, Fl.top - 0.36, Fl.d - 0.03, Fl.d + 0.03);
        for (const x of [o.x0 + 0.03, o.x1 - 0.03]) box(b('wood'), x - 0.03, x + 0.03, Fl.top - 0.6, Fl.top - 0.38, Fl.d - 0.025, Fl.d + 0.025);   // 花牙子
        if (o.t === 'lan') { box(b('wood'), o.x0, o.x1, 0.42, 0.48, Fl.d - 0.17, Fl.d + 0.17); C.lattice(b('wood'), 'huiwen', o.x0, o.x1, 0.06, 0.42, Fl.d, seed + 7, 0.02, 0.03); C.solid(o.x0, o.x1, Fl.d - 0.17, Fl.d + 0.17, 0, 0.48); }
      }
      if (o.t === 'shop') {   // 铺面：柜台临街，上面敞开，白天卸下的铺板靠在一头
        box(b('wood'), o.x0, o.x1, 0, 0.95, Fl.d - 0.05, Fl.d + 0.4); box(b('woodRaw'), o.x0 - 0.02, o.x1 + 0.02, 0.95, 1.0, Fl.d - 0.12, Fl.d + 0.45);
        for (let k = 0; k < 4; k++) box(b('woodRaw'), o.x1 - 0.32 + k * 0.07, o.x1 - 0.27 + k * 0.07, 1.0, Fl.top - 0.15, Fl.d + 0.3, Fl.d + 0.33);
        box(b('wood'), o.x0, o.x1, Fl.top - 0.12, Fl.top, Fl.d - 0.06, Fl.d + 0.06);   // 铺面上槛（铺板槽）
        for (const x of [o.x0, o.x1 - 0.06]) box(b('wood'), x, x + 0.06, 0.95, Fl.top - 0.12, Fl.d - 0.05, Fl.d + 0.05);
        C.solid(o.x0, o.x1, Fl.d - 0.12, Fl.d + 0.45, 0, 3);
      }
    }
  });

  L('门窗', '满面开窗：上面支窗能往外支起来（点一下试试），下面摘窗，最上一排横披；窗棂各有花样，里面糊纸。门是五抹隔扇门，门外立帘架，冬天挂棉门帘。', (b, extra) => {
    let first = true;
    for (const Fl of FL) {
      // 中槛（门顶）：门洞净高至少 2 米，人戴着帽子进门不碰头；檐口太低放不下横披时，门就开到檐下横梁（2026-11-30）
      const DC = Fl.d, s0 = Fl.sill, T = Fl.top, mid = Math.min(T - 0.14, Math.max(T - 0.32, Fl.base + 2.0)), B0 = Fl.base;
      const sash = (x0, x1, y0, y1, p = PAT) => C.sash(b('wood'), b('paper'), p, x0, x1, y0, y1, DC, ++seed);
      for (const o of Fl.openings) {
        const { x0, x1 } = o;
        if (o.t === 'win') {
          box(b('wood'), x0, x1, s0, s0 + 0.1, DC - 0.06, DC + 0.06); box(b('wood'), x0, x1, T - 0.12, T, DC - 0.06, DC + 0.06);
          box(b('wood'), x0, x0 + 0.08, s0 + 0.1, T - 0.12, DC - 0.05, DC + 0.05); box(b('wood'), x1 - 0.08, x1, s0 + 0.1, T - 0.12, DC - 0.05, DC + 0.05);
          box(b('wood'), x0 + 0.08, x1 - 0.08, mid - 0.08, mid, DC - 0.05, DC + 0.05);
          const ym = (s0 + 0.1 + mid - 0.08) / 2; box(b('wood'), x0 + 0.08, x1 - 0.08, ym - 0.025, ym + 0.025, DC - 0.04, DC + 0.04);
          const cols = (x1 - x0) > 1.3 ? 2 : 1, cw = (x1 - x0 - 0.16) / cols;
          for (let c = 0; c < cols; c++) {
            const a = x0 + 0.08 + c * cw + (c > 0 ? 0.03 : 0), e = x0 + 0.08 + (c + 1) * cw - (c < cols - 1 ? 0.03 : 0);
            if (c > 0) box(b('wood'), a - 0.06, a, s0 + 0.1, mid - 0.08, DC - 0.045, DC + 0.045);
            ++seed; C.zhiWindow(extra, PAT, a, e, ym + 0.03, mid - 0.085, DC, seed, (seed * 7) % 10 < 3 ? 1 : 0);   // 支窗：有几扇白天支着
            sash(a, e, s0 + 0.1, ym - 0.025);                                                                    // 摘窗
            const hs = Math.min(0.3, e - a - 0.14, ym - s0 - 0.25); if (hs > 0.12 && (seed * 13) % 10 < 6) C.chuanghua(b, (a + e) / 2, (s0 + 0.1 + ym) / 2, DC, hs, seed);   // 窗花
          }
          sash(x0 + 0.08, x1 - 0.08, mid, T - 0.12, TOP);                                                         // 横披
        } else if (o.t === 'door') {
          for (const [xa, xb] of [[x0, x0 + 0.09], [x1 - 0.09, x1]]) box(b('wood'), xa, xb, B0 + 0.08, T - 0.12, DC - 0.06, DC + 0.06);
          box(b('wood'), x0, x1, B0 + 0.08, B0 + 0.16, DC - 0.07, DC + 0.07);            // 门槛
          box(b('wood'), x0 + 0.09, x1 - 0.09, mid - 0.08, mid, DC - 0.06, DC + 0.06);   // 中槛
          box(b('wood'), x0, x1, T - 0.12, T, DC - 0.06, DC + 0.06);
          if (o.kind === 'ban') {   // 板门（大门）：上面走马板，中槛上四个门簪，门外一对抱鼓石
            box(b('wood'), x0 + 0.09, x1 - 0.09, mid, T - 0.12, DC - 0.03, DC + 0.03);
            for (let i = 0; i < 4; i++) { const x = x0 + 0.09 + (x1 - x0 - 0.18) * (i + 0.5) / 4; C.cylZ(b('wood'), 0.07, x, mid - 0.04, DC - 0.22, DC - 0.06, 6); C.cylZ(b('gold'), 0.055, x, mid - 0.04, DC - 0.235, DC - 0.22, 12); }
            if (!o.nogu) for (const x of [x0 - 0.12, x1 + 0.12]) { box(b('stone'), x - 0.13, x + 0.13, B0, B0 + 0.4, DC - 0.6, DC - 0.06); C.cylZ(b('stone'), 0.3, x, B0 + 0.68, DC - 0.42, DC - 0.18, 18); C.solid(x - 0.14, x + 0.14, DC - 0.62, DC - 0.05, B0, B0 + 1); }
          } else sash(x0 + 0.09, x1 - 0.09, mid, T - 0.12, TOP);
          if (!o.nolian && o.kind !== 'ban') {   // 帘架：门外两根立杆、一道横杆
            for (const x of [x0 - 0.04, x1 + 0.04]) box(b('wood'), x - 0.03, x + 0.03, B0 + 0.16, mid + 0.12, DC - 0.17, DC - 0.11);
            box(b('wood'), x0 - 0.1, x1 + 0.1, mid + 0.06, mid + 0.14, DC - 0.17, DC - 0.11);
            for (const x of [x0 - 0.04, x1 + 0.04]) box(b('iron'), x - 0.015, x + 0.015, mid + 0.1, mid + 0.13, DC - 0.11, DC - 0.06);
          }
          const cp = first && B0 === 0 && place.couplet ? C.textReg(place.couplet.id, 'couplet', place.couplet.text) : null;
          C.pairDoor(extra, { x0: x0 + 0.09, x1: x1 - 0.09, hd: DC, y0: B0 + 0.16, h: mid - 0.08 - B0 - 0.16 - 0.01, pat: PAT, seed: ++seed, couplet: cp, ...(o.kind === 'ban' ? { kind: 'ban', mat: K.M.gateDoor } : {}) });
          if (B0 === 0) first = false;
        }
      }
    }
    if (S.sign) {   // 铺面招牌：黑底金字横匾，字可以随时改
      const [x0, x1, y0, y1] = S.sign, sd = S.signD ?? F.d;
      box(b('wood'), x0 - 0.07, x1 + 0.07, y0 - 0.07, y1 + 0.07, sd - 0.19, sd - 0.11);
      if (S.signD != null) for (const x of [x0 + 0.2, x1 - 0.2]) box(b('iron'), x - 0.01, x + 0.01, y1 + 0.07, U ? U.y - 0.3 : y1 + 0.3, sd - 0.16, sd - 0.14);   // 吊钩
      if (place.sign) C.textPlane(extra, C.textReg(place.sign.id, 'plaque', place.sign.text), { w: x1 - x0, h: y1 - y0, x: (x0 + x1) / 2, y: (y0 + y1) / 2 + S.h0, z: -(sd - 0.19) + 0.004 });
    }
    if (S.flag && place.flag) {   // 幌子：门边挑出一根木杆，下面挂布招
      const [x, y] = S.flag, d0 = F.d - 0.15;
      box(b('wood'), x - 0.04, x + 0.04, y - 0.04, y + 0.04, d0 - 1.0, d0 + 0.1); box(b('wood'), x - 0.03, x + 0.03, y - 0.5, y, d0 - 0.02, d0 + 0.05);
      box(b('woodRaw'), x - 0.02, x + 0.02, y - 0.12, y - 0.08, d0 - 0.95, d0 - 0.2);
      C.textPlane(extra, C.textReg(place.flag.id, 'flag', place.flag.text), { w: 0.62, h: 1.5, x, y: y - 0.85 + S.h0, z: -(d0 - 0.58), ry: Math.PI / 2, both: true });
    }
  });

  C.lowL(b => {   // 简模：台基、山墙后墙、一整块前脸（窗纸一条）、屋面、正脊、烟囱
    const px = GO + 0.2; box(b(S.baseMat || 'brick'), -px, px, -S.h0, 0, S.platformFront, BD1 + 0.2);
    const gable = [[GD0, 0], [BD1, 0], ...samples(GD0, BD1).reverse().map(d => [d, line(d) + (XS ? 0.11 : 0.30)])];
    if (!S.noGables) for (const s of [-1, 1]) extX(b(WM), gable, s > 0 ? GI : -GO, s > 0 ? GO : -GI);
    if (BK.mode !== 'open') extX(b(WM), [[BK.d0, 0], [BD1, 0], ...samples(BK.d0, BD1).reverse().map(d => [d, line(d) + 0.11])], -GI, GI);
    const yp = S.purlins.find(p => p[0] === F.d)[1];
    box(b('wood'), -GI, GI, 0, yp, F.d - 0.12, F.d + 0.12);
    for (const Fl of FL) if (Fl.openings.length) box(b('paper'), -GI + 0.3, GI - 0.3, Fl.sill + 0.08, Fl.top - 0.15, F.d - 0.14, F.d - 0.12);
    const xr = XS ? XR + 0.2 : FL2 ? W / 2 : GO + 0.02;
    extX(b(TUN ? 'mud' : 'tile'), band(S.eave, roofEnd, 0.05, TUN ? 0.36 : 0.3), -xr, xr);
    if (S.ridge) { const pd = S.purlins.reduce((a, p) => p[1] > a[1] ? p : a)[0]; box(b('tile'), -xr, xr, line(pd) + 0.15, line(pd) + 0.6, pd - 0.17, pd + 0.17); }
    for (const [x, d] of S.chimneys || []) box(b('brick'), x - 0.24, x + 0.24, line(d), line(d) + 1.1, d - 0.24, d + 0.24);
  });
  L('屋里', '屋里隔墙、火炕、灶台和家具。', (b, extra) => S.interior({ ...C, b, extra, GI, GO, line, samples, F, BK, U, P: place }));
  return C;
}

export function updateDoors(doors, dt) {
  for (const d of doors) { if (d.open === d.target) continue; d.open += Math.sign(d.target - d.open) * Math.min(Math.abs(d.target - d.open), dt * 2.5); d.pivot.rotation.y = d.sign * 1.45 * d.open; }
}
export function toggleDoor(d) { const m = d.rect ? d : d.group; const t = m.target ? 0 : 1; for (const x of [m, m.group]) if (x) x.target = t; }


// =====================================================================
// 锢窑（砖拱窑洞）：晋北、晋中常见。几孔砖拱并排，拱顶上覆土成平顶，前面砌女儿墙；
// 每孔前脸是木窑脸：一边门、一边窗，上面半圆的扇面窗。
// S: {n 孔数, span 拱跨, pier 窑腿宽, spring 起拱高, depth 进深, back 后墙厚, cover 拱顶覆土, h0}
// =====================================================================
export function yaodong(K, S, place = {}) {
  const C = begin(K, S.name, { ...place, h0: S.h0 }), { box, L } = C, h0 = S.h0;
  K.halls.push({ name: S.name, S, x: place.x || 0, z: place.z || 0, ry: place.ry || 0, floors: 1, yao: true });
  const { n, span, pier, spring, depth, back, cover } = S, r = span / 2;
  const W = n * span + (n + 1) * pier, Y = spring + r + cover, D1 = depth + back;
  const xc = i => -W / 2 + pier + r + i * (span + pier);
  const PAT = place.pattern || S.pattern || 'denglong';
  let seed = (place.seed || 1) * 53;
  const archPath = (P, cx, rr, inset = 0, y0 = 0) => { P.moveTo(cx - rr, y0); P.lineTo(cx - rr, spring); P.absarc(cx, spring, rr, Math.PI, 0, true); P.lineTo(cx + rr, y0); P.lineTo(cx - rr, y0); };
  const extrudeShape = (list, shape, d0, d1) => { const q = new THREE.ExtrudeGeometry(shape, { depth: d1 - d0, bevelEnabled: false, curveSegments: 24 }); q.translate(0, h0, -d1); list.push(flat(q)); };

  L('台基', '先砌台基，窑前一溜砖铺的窑台，每孔门前一步台阶。', b => {
    const px = W / 2 + 0.2, d0 = -0.9, d1 = D1 + 0.2, top = -0.12, bot = -h0;
    box(b(S.baseMat || 'brick'), -px, px, bot, top, d0, d1); box(b('stone'), -px - 0.03, px + 0.03, top, 0, d0 - 0.03, d0 + 0.32); box(b(S.cliff ? 'mud' : 'floor'), -px, px, top, 0, d0 + 0.32, d1);
    C.floor(-px, px, d0, d1, 0);
    for (let i = 0; i < n; i++) { const x = xc(i) - r + 0.62; box(b('stone'), x - 0.6, x + 0.6, bot, bot + 0.15, d0 - 0.33, d0 - 0.03); C.floor(x - 0.6, x + 0.6, d0 - 0.33, d0, bot + 0.15); }
  });

  L('山墙、后墙', '用砖一孔一孔发券：窑腿砌到起拱高，再用砖砌成半圆的拱，几孔并排，后面砌死；拱里抹白灰。', b => {
    const sh = new THREE.Shape([new THREE.Vector2(-W / 2, 0), new THREE.Vector2(W / 2, 0), new THREE.Vector2(W / 2, Y), new THREE.Vector2(-W / 2, Y)]);
    for (let i = 0; i < n; i++) { const p = new THREE.Path(); archPath(p, xc(i), r); sh.holes.push(p); }
    extrudeShape(b(S.mat || 'brick'), sh, 0, depth);
    box(b(S.mat || 'brick'), -W / 2, W / 2, 0, Y, depth, D1);
    if (S.cliff) for (let i = 0; i < n; i++) {   // 土窑：窑口用砖砌一圈碹脸，防土塌
      const ring = new THREE.Shape(), c = xc(i), R1 = r + 0.36; ring.moveTo(c - R1, 0); ring.lineTo(c - R1, spring); ring.absarc(c, spring, R1, Math.PI, 0, true); ring.lineTo(c + R1, 0); ring.lineTo(c + r, 0); ring.lineTo(c + r, spring); ring.absarc(c, spring, r, 0, Math.PI, false); ring.lineTo(c - r, 0); ring.lineTo(c - R1, 0);
      extrudeShape(b('brick'), ring, -0.06, 0.3);
    }
    for (let i = 0; i < n; i++) {   // 拱里的白灰：一层薄壳
      const lin = (ax, ay, bx, by) => { const q = barGeo(ax, ay, bx, by, 0.02, depth - 0.35); q.translate(0, h0, -(depth + 0.35) / 2); b('plaster').push(q); };
      const c = xc(i), rr = r - 0.012, m = 24;
      lin(c - rr, 0, c - rr, spring); lin(c + rr, 0, c + rr, spring);
      for (let k = 0; k < m; k++) { const t0 = Math.PI * k / m, t1 = Math.PI * (k + 1) / m; lin(c + rr * Math.cos(t0), spring + rr * Math.sin(t0), c + rr * Math.cos(t1), spring + rr * Math.sin(t1)); }
      box(b('plaster'), xc(i) - r, xc(i) + r, 0, spring, depth - 0.015, depth);
      C.solid(xc(i) + r, xc(i) + r + pier, 0, D1, 0, Y); if (i === 0) C.solid(-W / 2, xc(0) - r, 0, D1, 0, Y);   // 只挡到窑顶，上了窑顶能走
    }
    C.solid(-W / 2, W / 2, depth, D1, 0, Y);
  });

  if (S.cliff) L('苫背、瓦面', '靠崖土窑：窑是在黄土崖上直接挖进去的，窑顶上面就是几丈厚的黄土崖，崖顶长着草；烟道从崖顶钻出来。', b => {
    const E = 3.2, top = Y + 3.2, back = D1 + 7;
    const XC = W / 2 + 0.8;
    C.extX(b('earth'), [[0, Y], [0, top - 0.4], [0.6, top], [3.0, top + 0.9], [back, top + 1.6], [back, 0], [D1, 0], [D1, Y]], -XC, XC);   // 窑顶上的崖
    for (const s of [-1, 1]) {   // 两边的崖往外斜下去，像山坡
      C.extD(b('earth'), s > 0 ? [[W / 2, 0], [XC + E + 2.5, 0], [XC + E, 1.2], [XC, top + 0.9], [W / 2, Y]] : [[-W / 2, Y], [-XC, top + 0.9], [-XC - E, 1.2], [-XC - E - 2.5, 0], [-W / 2, 0]], -0.02, back);
      C.solid(s > 0 ? W / 2 : -XC - E - 1.5, s > 0 ? XC + E + 1.5 : -W / 2, 0, back, 0, 20);
    }
    C.extX(b('leaf2'), [[0.6, top + 0.02], [3.0, top + 0.92], [back, top + 1.62], [back, top + 1.7], [3.0, top + 1.0], [0.6, top + 0.1]], -XC, XC);   // 崖顶的草
    for (let i = 0; i < n; i++) { const x = xc(i) + r - 0.45; box(b('adobe'), x - 0.2, x + 0.2, top + 0.5, top + 1.6, 3.4, 3.8); box(b('pit'), x - 0.1, x + 0.1, top + 1.6, top + 1.61, 3.5, 3.7); }   // 崖顶的烟囱
    C.solid(-W / 2, W / 2, depth, back, 0, 20);
  });
  else L('苫背、瓦面', '拱顶上填土拍实，抹草泥成平顶（可以晒粮食）；前面砌女儿墙，砖花透空。', b => {
    box(b('mud'), -W / 2 - 0.05, W / 2 + 0.05, Y, Y + 0.16, -0.12, D1 + 0.05);
    for (const [k, dd] of [[0, 0.04], [1, 0.08], [2, 0.12]]) box(b('brickLight'), -W / 2 - dd, W / 2 + dd, Y - 0.36 + k * 0.12, Y - 0.24 + k * 0.12, -dd, 0.3);   // 冰盘檐
    const yp = Y + 0.16, hp = 0.62;   // 女儿墙
    box(b('brick'), -W / 2, W / 2, yp, yp + 0.18, -0.1, 0.2); box(b('brick'), -W / 2, W / 2, yp + hp - 0.15, yp + hp, -0.1, 0.2);
    for (let x = -W / 2; x < W / 2 - 0.01; x += 0.5) { box(b('brick'), x, x + 0.12, yp + 0.18, yp + hp - 0.15, -0.1, 0.2); box(b('brick'), x + 0.18, x + 0.44, yp + 0.3, yp + 0.36, -0.1, 0.2); box(b('brick'), x + 0.28, x + 0.34, yp + 0.18, yp + hp - 0.15, -0.1, 0.2); }
    box(b('brick'), W / 2 - 0.12, W / 2, yp + 0.18, yp + hp - 0.15, -0.1, 0.2);
    box(b('tile'), -W / 2 - 0.04, W / 2 + 0.04, yp + hp, yp + hp + 0.08, -0.14, 0.24);
    const gap = S.roofGap;   // 东头留一个口子，接上窑顶的砖梯
    for (const s of [-1, 1]) {
      const xa = s > 0 ? W / 2 - 0.25 : -W / 2, xb = s > 0 ? W / 2 : -W / 2 + 0.25;
      const segs = s > 0 && gap ? [[0.2, gap[0]], [gap[1], D1]] : [[0.2, D1]];
      for (const [d0, d1] of segs) { box(b('brick'), xa, xb, yp, yp + 0.35, d0, d1); C.solid(xa, xb, d0, d1, yp, yp + 0.6); }
    }
    box(b('brick'), -W / 2, W / 2, yp, yp + 0.35, D1 - 0.25, D1); C.solid(-W / 2, W / 2, D1 - 0.25, D1, yp, yp + 0.6);
    C.solid(-W / 2, W / 2, -0.1, 0.2, yp, yp + 1.0); C.floor(-W / 2, W / 2, -0.1, D1, yp);   // 窑顶能走：前面女儿墙挡着
    for (let i = 0; i < n; i++) { const x = xc(i) + r - 0.45, d = 2.75; box(b('brick'), x - 0.24, x + 0.24, yp - 0.1, yp + 1.0, d - 0.24, d + 0.24); box(b('tile'), x - 0.3, x + 0.3, yp + 1.0, yp + 1.08, d - 0.3, d + 0.3); C.solid(x - 0.25, x + 0.25, d - 0.25, d + 0.25, yp, yp + 1.2); }   // 炕的烟囱
    if (S.roofGrain) box(b('straw'), -W / 2 + 1.2, -W / 2 + 4.6, yp, yp + 0.04, 1.5, 4.5);   // 窑顶晒的粮食
  });

  C.lowL(b => {
    box(b(S.baseMat || 'brick'), -W / 2 - 0.2, W / 2 + 0.2, -h0, 0, -0.9, D1 + 0.2); box(b(S.mat || 'brick'), -W / 2, W / 2, 0, Y, 0.02, D1);
    if (S.cliff) { box(b('earth'), -W / 2 - 3.2, W / 2 + 3.2, 0, Y + 4, 0.02, D1 + 7); }
    else { box(b('mud'), -W / 2, W / 2, Y, Y + 0.16, -0.12, D1); box(b('brick'), -W / 2, W / 2, Y + 0.16, Y + 0.78, -0.1, 0.2); }
    for (let i = 0; i < n; i++) { box(b('wood'), xc(i) - r, xc(i) + r, 0, spring + r * 0.6, 0, 0.02); box(b('paper'), xc(i) - r + 0.2, xc(i) + r - 0.2, 0.8, spring + r * 0.5, -0.01, 0); }
  });
  const parts = [];   // 每孔窑脸的分法：左边门，右边窗
  for (let i = 0; i < n; i++) { const c = xc(i), a = c - r, e = c + r; parts.push({ c, a, e, door: [a + 0.1, a + 1.15], win: [a + 1.15, e - 0.02] }); }
  const DC = 0.3;

  L('槛墙', '窗下砌矮槛墙。', b => { for (const p of parts) { box(b('brick'), p.win[0], p.win[1], 0, 0.75, DC - 0.17, DC + 0.17); C.solid(p.win[0], p.win[1], DC - 0.2, DC + 0.2, 0, 3); } });

  L('门窗', '窑脸：下半截一边门、一边支摘窗，上半截一整面半圆扇面窗，放射的窗棂像扇骨；里面糊纸，窑里亮堂。', (b, extra) => {
    const wd = b('wood'), pp = b('paper');
    const bar = (ax, ay, bx, by, w = 0.03, dep = 0.05, dc = DC) => { const q = barGeo(ax, ay, bx, by, w, dep); q.translate(0, h0, -dc); wd.push(q); };
    for (const p of parts) {
      const { c, a, e } = p, R2 = r - 0.02, cy = spring + 0.02;
      box(wd, a, e, spring - 0.06, spring + 0.04, DC - 0.06, DC + 0.06);   // 腰槛（起拱处一道横木）
      // 半圆扇面窗：外框、放射棂、两道弧
      const arc = (rr, w, dep) => { const m = 18; for (let k = 0; k < m; k++) { const t0 = Math.PI * k / m, t1 = Math.PI * (k + 1) / m; bar(c + rr * Math.cos(t0), cy + rr * Math.sin(t0), c + rr * Math.cos(t1), cy + rr * Math.sin(t1), w, dep); } };
      arc(R2 - 0.03, 0.07, 0.09); arc(R2 * 0.3, 0.03, 0.04); arc(R2 * 0.64, 0.025, 0.035);
      for (let k = 1; k < 10; k++) { const t = Math.PI * k / 10; bar(c + R2 * 0.3 * Math.cos(t), cy + R2 * 0.3 * Math.sin(t), c + (R2 - 0.05) * Math.cos(t), cy + (R2 - 0.05) * Math.sin(t), 0.022, 0.035); }
      for (let k = 1; k < 20; k += 2) { const t = Math.PI * k / 20; bar(c + R2 * 0.64 * Math.cos(t), cy + R2 * 0.64 * Math.sin(t), c + (R2 - 0.05) * Math.cos(t), cy + (R2 - 0.05) * Math.sin(t), 0.018, 0.03); }
      const fan = new THREE.Shape(); fan.moveTo(c - R2, cy); fan.absarc(c, cy, R2, Math.PI, 0, true); fan.lineTo(c - R2, cy);
      const fq = new THREE.ExtrudeGeometry(fan, { depth: 0.007, bevelEnabled: false, curveSegments: 24 }); fq.translate(0, h0, -(DC + 0.032)); pp.push(flat(fq));
      // 门
      const [d0, d1] = p.door;
      for (const [xa, xb] of [[d0, d0 + 0.08], [d1 - 0.08, d1]]) box(wd, xa, xb, 0.08, spring - 0.06, DC - 0.06, DC + 0.06);
      box(wd, d0, d1, 0.08, 0.16, DC - 0.07, DC + 0.07); box(b('stone'), d0, d1, 0, 0.08, DC - 0.12, DC + 0.12);
      for (const x of [d0 - 0.03, d1 + 0.03]) box(wd, x - 0.03, x + 0.03, 0.16, spring - 0.06, DC - 0.17, DC - 0.11);   // 帘架
      box(wd, d0 - 0.08, d1 + 0.08, spring - 0.14, spring - 0.08, DC - 0.17, DC - 0.11);
      C.pairDoor(extra, { x0: d0 + 0.08, x1: d1 - 0.08, hd: DC, y0: 0.16, h: spring - 0.06 - 0.17, pat: PAT, seed: ++seed, couplet: i0(p) ? C.textReg(place.couplet.id, 'couplet', place.couplet.text) : null });
      // 窗：支窗 + 摘窗
      const [w0, w1] = p.win, s0 = 0.75, top = spring - 0.06, ym = (s0 + 0.1 + top) / 2;
      box(wd, w0, w1, s0, s0 + 0.1, DC - 0.06, DC + 0.06);
      box(wd, w1 - 0.08, w1, s0 + 0.1, top, DC - 0.05, DC + 0.05); box(wd, w0, w1, ym - 0.025, ym + 0.025, DC - 0.04, DC + 0.04);
      ++seed; C.zhiWindow(extra, PAT, w0 + 0.02, w1 - 0.08, ym + 0.03, top - 0.005, DC, seed, seed % 3 === 0 ? 1 : 0);
      C.sash(wd, pp, PAT, w0 + 0.02, w1 - 0.08, s0 + 0.1, ym - 0.025, DC, ++seed);
      C.chuanghua(b, (w0 + w1 - 0.06) / 2, (s0 + 0.1 + ym) / 2, DC, 0.3, seed); C.chuanghua(b, c, cy + R2 * 0.45, DC, 0.34, seed + 1);   // 窗花
    }
  });
  function i0(p) { return place.couplet && p === parts[Math.floor(n / 2)]; }   // 当中那孔门上贴对联

  L('屋里', '窑里：窗前一铺炕，炕头连着灶；窑掌（最里头）放躺柜、水缸、粮囤。', (b, extra) => {
    for (const p of parts) {
      const k0 = p.win[0] - 0.05, k1 = p.e - 0.01;
      kangHouse(C, extra, { x0: k0, x1: k1, d0: DC + 0.18, d1: 2.38, head: 'x1', fire: 'zao' });
      // 灶：靠窑腿（窗那一侧的墙），挨着炕头，烟走炕里再从窑顶烟囱出去；门这一侧留出过道
      box(b('brick'), p.e - 0.85, p.e - 0.02, 0, 0.75, 2.38, 3.1); C.cylV(b('iron'), 0.25, p.e - 0.43, 0.75, 0.85, 2.74); box(b('wood'), p.e - 1.25, p.e - 0.88, 0, 0.42, 2.5, 2.95); C.solid(p.e - 1.3, p.e, 2.38, 3.1, 0, 0.8);
      box(b('wood'), p.c - 0.75, p.c + 0.75, 0, 0.8, depth - 0.65, depth - 0.05); C.solid(p.c - 0.75, p.c + 0.75, depth - 0.65, depth, 0, 0.85);
      C.cylV(b('jar'), 0.32, p.a + 0.4, 0, 0.75, depth - 1.2); C.cylV(b('straw'), 0.42, p.e - 0.5, 0, 1.0, depth - 1.0);
      C.solid(p.a, p.a + 0.75, depth - 1.55, depth - 0.85, 0, 1); C.solid(p.e - 0.95, p.e, depth - 1.45, depth - 0.55, 0, 1);
    }
  });
  return { C, W, Y, D1 };
}
