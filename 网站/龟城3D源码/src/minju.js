import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { makeMaterials, makeKit, hall, updateDoors, toggleDoor } from '../民居样板/src/kit.js';
import { buildLayout, backToilet } from '../民居样板/src/layouts.js';
import { PUMIAN, PUMIAN_TL, PUDIAN, FANGUAN, CHAGUAN, DANGPU, ZUOFANG, CUFANG, YOUFANG, RANFANG, CHEDIAN } from '../民居样板/src/types.js';
import { tx } from '../民居样板/src/signs.js';
import { STREETS } from '../民居样板/src/streetdb.js';
import { footprint, satOverlap, polyDistToSeg } from '../民居样板/src/plan.js';
import { WIND } from '../民居样板/src/trees.js';
import { makePlan } from '../民居样板/src/plan.js';
import { POND } from '../民居样板/src/streetdb.js';
import { W, GATES as CITY_GATES } from './city.js';

// =====================================================================
// 龟城的民居和树（2026-11-19 起取代 houses.js 的统一四合院）
// · 院子：民居样板的九种院落（layouts.js），按 民居样板/src/plan.js 的街坊规划摆放
// · 远处：每种院子一份简模，InstancedMesh 一次画完；近处（镜头或步行的人附近）换成精模
// · 精模的门是活的（E 键、点击开关）；步行碰撞用精模本身（collide.js 的 setDynamic），
//   还是简模的院子整块挡人
// · 树：晋北五种树，远处简模实例化，近处换真树（会随风动）
// 对外接口和旧的 houses.js 一样：blocked / nearestDoor / toggle / doorMeshes / pick / update / mats
// =====================================================================
export const KEYS = ['yijin', 'liangjin', 'pumian', 'sanhe', 'yaoyuan', 'jie', 'dazhai', 'nongjia', 'chedian', 'muchang', 'yangji'];
// —— 东西大街两侧的铺子：民居样板里的单座铺面房型，各带招牌、幌子、货架 ——
// 名字（title）沿用原来城内小铺的叫法，路人掌柜吆喝时用
const T = id => tx('type.' + id), J = id => tx('jie.' + id), D = id => tx('dajie.' + id);
export const SHOPS = {
  zahuo: ['杂货铺', K => hall(K, PUMIAN, { sign: J('1.sign'), flag: J('1.flag'), goods: 'zahuo', lanterns: true, pattern: 'mashan', seed: 41 })],
  jiu: ['酒铺', K => hall(K, PUMIAN_TL, { sign: J('2.sign'), flag: J('2.flag'), goods: 'jiu', lanterns: true, pattern: 'bubu', seed: 42 })],
  chashi: ['茶食铺', K => hall(K, PUDIAN, { sign: J('3.sign'), flag: J('3.flag'), goods: 'chashi', lanterns: true, pattern: 'denglong', seed: 43 })],
  yao: ['药铺', K => hall(K, PUMIAN, { sign: J('4.sign'), flag: J('4.flag'), goods: 'yao', lanterns: true, pattern: 'binglie', seed: 44 })],
  ke: ['客店', K => (hall(K, PUMIAN_TL, { sign: J('6.sign'), flag: J('6.flag'), goods: 'ke', lanterns: true, pattern: 'denglong', seed: 45 }), backToilet(K))],
  bu: ['布铺', K => hall(K, { ...PUDIAN, roof: 'xuanshan' }, { sign: D('bu.sign'), flag: D('bu.flag'), goods: 'zahuo', lanterns: true, pattern: 'bubu', seed: 46 })],
  liang: ['米粮铺', K => hall(K, PUDIAN, { sign: D('liang.sign'), flag: D('liang.flag'), goods: 'zahuo', pattern: 'grid', seed: 47 })],
  xie: ['鞋铺', K => hall(K, { ...PUMIAN, roof: 'xuanshan' }, { sign: D('xie.sign'), flag: D('xie.flag'), goods: 'zahuo', lanterns: true, pattern: 'denglong', seed: 48 })],
  fanguan: ['食肆', K => (hall(K, FANGUAN, { sign: T('fanguan.sign'), flag: T('fanguan.flag'), lanterns: true, pattern: 'mashan', seed: 49 }), backToilet(K))],
  chaguan: ['茶馆', K => (hall(K, CHAGUAN, { sign: T('chaguan.sign'), flag: T('chaguan.flag'), lanterns: true, pattern: 'bubu', seed: 50 }), backToilet(K))],
  dangpu: ['当铺', K => hall(K, DANGPU, { sign: T('dangpu.sign'), seed: 51 })],
  tie: ['铁器铺', K => hall(K, { ...ZUOFANG, roof: 'xuanshan' }, { goods: 'tie', sign: J('5.sign'), flag: J('5.flag'), lanterns: true, pattern: 'grid', seed: 52 })],
  cu: ['醋坊', K => hall(K, CUFANG, { sign: T('cufang.sign'), flag: T('cufang.flag'), seed: 53 })],
  you: ['油坊', K => hall(K, YOUFANG, { sign: T('youfang.sign'), flag: T('youfang.flag'), seed: 54 })],
  ran: ['染坊', K => hall(K, RANFANG, { sign: T('ranfang.sign'), flag: T('ranfang.flag'), seed: 55 })],
  // 西关街玩法店：平房铺面，屋里空着，摆设由 game.js 放
  bingqi: ['兵器铺', K => hall(K, { ...PUDIAN, interior() {} }, { sign: tx('xiguan.bingqi.sign'), flag: tx('xiguan.bingqi.flag'), lanterns: true, pattern: 'grid', seed: 57 })],
  chengyi: ['成衣铺', K => hall(K, { ...PUDIAN, roof: 'xuanshan', interior() {} }, { sign: tx('xiguan.chengyi.sign'), flag: tx('xiguan.chengyi.flag'), lanterns: true, pattern: 'bubu', seed: 58 })],
  jiazhou: ['甲胄铺', K => hall(K, { ...PUDIAN, interior() {} }, { sign: tx('xiguan.jiazhou.sign'), flag: tx('xiguan.jiazhou.flag'), lanterns: true, pattern: 'mashan', seed: 59 })],
  mo: ['磨坊', K => hall(K, ZUOFANG, { goods: 'mo', pattern: 'grid', seed: 62 })],
  doufu: ['豆腐坊', K => hall(K, ZUOFANG, { goods: 'doufu', flag: tx('nongjia.doufu.flag'), pattern: 'grid', seed: 63 })],
  chedian: ['车马大店', K => (hall(K, CHEDIAN, { sign: tx('chedian.sign'), couplet: tx('chedian.gate.couplet'), lanterns: [-2.4, 2.4], pattern: 'grid', seed: 56 }), backToilet(K))],
};
// 哪一段街开什么铺子（推定）：城门口车马店、铁匠、粮店、客店；钟楼—鼓楼一带茶馆、饭馆、药铺、布铺；
// 中间段杂货、酒、茶食和醋油染作坊；当铺开在当铺巷口
// VR 省性能：身边只换少量精细民居和树（setMinjuLite(true)）
let LITE = false; export function setMinjuLite(v) { LITE = !!v; }
const SPECIAL_SHOPS = ['bingqi', 'chengyi', 'jiazhou', 'mo', 'doufu'];   // 不上东西大街（西关街玩法店、城外作坊）
const MIX_GATE = { chedian: 3, tie: 2, liang: 2, ke: 2, fanguan: 1.5, zahuo: 1, you: 0.8 };
const MIX_MID = { zahuo: 2, jiu: 1.5, chashi: 1.5, bu: 1, liang: 1.2, cu: 1.3, you: 1.2, ran: 1.2, tie: 0.8, yao: 1, xie: 1, ke: 0.8 };
const MIX_CENTER = { chaguan: 2, fanguan: 2, yao: 2, bu: 2, zahuo: 1.5, jiu: 1.5, chashi: 2, xie: 1.5, ke: 1 };
const norm = g => { const n = g.index ? g.toNonIndexed() : g; for (const k of Object.keys(n.attributes)) if (!['position', 'normal', 'uv'].includes(k)) n.deleteAttribute(k); if (!n.attributes.uv) n.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(n.attributes.position.count * 2), 2)); return n; };

// 一种院子烤成：精模（同材质合并、门单独留着能转）+ 简模 + 门的资料
function bakeProto(key, M) {
  let K, name;
  if (key.startsWith('s_')) { K = makeKit(M); name = SHOPS[key.slice(2)][0]; SHOPS[key.slice(2)][1](K); } else ({ K, name } = buildLayout(key, M));
  K.root.updateMatrixWorld(true);
  const low = {};
  for (const k in K.low) low[k] = mergeGeometries(K.low[k].map(norm));
  const box = new THREE.Box3().setFromObject(K.root);
  const doors = K.doors.map(d => {
    const base = new THREE.Quaternion();
    d.pivot.matrixWorld.decompose(new THREE.Vector3(), base, new THREE.Vector3());
    return { base, sign: d.sign, pair: d.group ? K.doors.indexOf(d.group) : -1,
      rect: d.rect ? [d.rect.x0, d.rect.x1, d.rect.z0, d.rect.z1] : null,
      center: d.center ? [d.center.x, d.center.y, d.center.z] : null };
  });
  const lamps = K.lamps.map((position, i) => ({ position, facing: K.lampFacing[i] }));
  let full;
  return { key, name, low, doors, lamps,
    box: { x0: box.min.x, x1: box.max.x, z0: box.min.z, z1: box.max.z, hz0: K.hallZ0 ?? box.min.z },
    get full() {
      if (!full) {
        full = bakeFull(K, M, name);
        K = null;
      }
      return full;
    },
  };
}

function bakeFull(K, M, name) {
  const pivots = new Set(K.doors.map(d => d.pivot));
  const underDoor = o => { for (let p = o; p; p = p.parent) if (pivots.has(p)) return true; return false; };
  const shown = o => { for (let p = o; p; p = p.parent) if (!p.visible) return false; return true; };
  const byMat = new Map(), inter = [];
  K.root.traverse(o => {
    if (!o.isMesh || !shown(o) || underDoor(o)) return;
    if (o.userData.win || o.userData.text) { inter.push(o); return; }
    if (!byMat.has(o.material)) byMat.set(o.material, []);
    byMat.get(o.material).push(norm(o.geometry.clone().applyMatrix4(o.matrixWorld)));
  });
  const full = new THREE.Group(); full.name = name;
  for (const [m, gs] of byMat) { const g = mergeGeometries(gs); g.computeBoundingBox(); const mesh = new THREE.Mesh(g, m); mesh.castShadow = m !== M.paper; mesh.receiveShadow = true; if (m.userData.depth) mesh.customDepthMaterial = m.userData.depth; full.add(mesh); }
  for (const o of inter) { const ud = o.userData; o.userData = {}; const c = o.clone(); o.userData = ud; o.matrixWorld.decompose(c.position, c.quaternion, c.scale); c.castShadow = true; full.add(c); }
  // 门：门轴节点保留，开门就绕它转
  K.doors.forEach((d, i) => {
    const node = new THREE.Group(); d.pivot.matrixWorld.decompose(node.position, node.quaternion, node.scale); node.userData.doorIdx = i;
    for (const ch of d.pivot.children) { const ud = ch.userData; ch.userData = {}; const c = ch.clone(); ch.userData = ud; node.add(c); }
    full.add(node);
  });
  return full;
}

// obstacles：外加障碍，矩形 [x0,z0,x1,z1]；water：池塘用的材质
// 沿东西大街两侧摆铺子：门脸朝街，沿街一家挨一家；退后的深浅、楼的高低、偶尔留一条夹道，错落着来
// 让开：城门口、各条巷口、精细建筑和地标、州衙前的摊位
function streetShops(boxes, obst, mainWidth, rnd) {
  const main = STREETS[0], pts = main.px.map(p => { const v = W(...p); return [v.x, v.y]; });
  const lanes = STREETS.slice(1).map(s => s.px.map(p => { const v = W(...p); return [v.x, v.y]; }).map((q, i, a) => q)).map((ps, i) => ({ pts: ps, half: STREETS[i + 1].width / 2 }));
  const gates = CITY_GATES.filter(g => g.id !== 'nanmen').map(g => { const v = W(...g.px); return [v.x, v.y]; });
  const out = [], half = mainWidth / 2, pick = w => { const ks = Object.keys(w); let t = rnd() * ks.reduce((a, k) => a + w[k], 0); for (const k of ks) { t -= w[k]; if (t <= 0) return k; } return ks[0]; };
  const mixAt = px => px < 520 || px > 1620 ? MIX_GATE : px > 760 && px < 1380 ? MIX_CENTER : MIX_MID;
  const ok = fp => !obst.some(o => satOverlap(fp, o)) && !out.some(o => satOverlap(fp, o.fp)) && !gates.some(g => fp.some(p => Math.hypot(p[0] - g[0], p[1] - g[1]) < 26))
    && lanes.every(l => l.pts.every((a, i) => i === l.pts.length - 1 || polyDistToSeg(fp, a, l.pts[i + 1]) > l.half + 1.2))
    && pts.every((a, i) => i === pts.length - 1 || polyDistToSeg(fp, a, pts[i + 1]) > half + 0.25);
  const want = (k, px, side) => k === 'dangpu' ? Math.abs(px - 760) < 40 && side < 0 : true;   // 当铺：南侧当铺巷口
  for (const side of [1, -1]) {   // 1 北侧（门朝南）、-1 南侧（门朝北）
    const recent = []; let lastSet = -1, count = {};
    let placedDang = false;
    for (let i = 0; i < pts.length - 1; i++) {
      const a = pts[i], b = pts[i + 1], L = Math.hypot(b[0] - a[0], b[1] - a[1]), d = [(b[0] - a[0]) / L, (b[1] - a[1]) / L];
      const ang = Math.atan2(d[1], d[0]), ry = side > 0 ? -ang : Math.PI - ang;
      const f = [Math.sin(ry), Math.cos(ry)], ax = [Math.cos(ry), -Math.sin(ry)];   // 门脸朝向、房子本地 x 轴
      for (let t = 1; t < L - 2;) {
        const px = (a[0] + d[0] * t) / 0.6 + 1067.5;
        let k = !placedDang && want('dangpu', px, side) ? 'dangpu' : pick(mixAt(px));
        for (let n = 0; n < 6 && (recent.includes(k) || (count[k] || 0) >= 5); n++) k = pick(mixAt(px));
        const bx = boxes['s_' + k], w = bx.x1 - bx.x0;
        if (t + w > L + 1) break;
        // 退后：0.4～2.6 米，和上一家不一样（门脸一进一出）
        let set; do set = [0.4, 1.0, 1.7, 2.6][Math.floor(rnd() * 4)]; while (set === lastSet);
        const c = [a[0] + d[0] * (t + w / 2), a[1] + d[1] * (t + w / 2)], off = half + set + bx.z1, cx = (bx.x0 + bx.x1) / 2;
        // 北侧门脸朝 -n（朝街），f 就是门脸方向：房子原点 = 街心 − f·off − 本地 x 轴·cx
        const lx = c[0] - f[0] * off - ax[0] * cx * (side > 0 ? 1 : 1), lz = c[1] - f[1] * off - ax[1] * cx;
        const fp = footprint(bx, lx, lz, ry, 0.15);
        if (ok(fp)) {
          const vx = lx + ax[0] * (bx.x1 - 1.0) + f[0] * (bx.z1 + 1.0), vz = lz + ax[1] * (bx.x1 - 1.0) + f[1] * (bx.z1 + 1.0);
          out.push({ key: 's_' + k, kind: k, title: SHOPS[k][0], x: lx, z: lz, ry, zone: 'shop', fp, side, vendor: { x: vx, z: vz, yaw: ry }, px, py: (c[1]) / 0.78 + 667.5 });
          if (k === 'dangpu') placedDang = true;
          recent.push(k); if (recent.length > 2) recent.shift(); count[k] = (count[k] || 0) + 1; lastSet = set;
          t += w + (rnd() < 0.35 ? 1.2 + rnd() * 1.6 : 0.3);   // 偶尔留一条夹道
        } else t += 1.5;
      }
    }
  }
  return out;
}

// 先把所有院子、铺子烤好（西关街要用铺子的尺寸来排，所以单独一步）
export function bakeMinju() {
  const t0 = performance.now(), M = makeMaterials();
  const SK = Object.keys(SHOPS).map(k => 's_' + k);
  const P = Object.fromEntries([...KEYS, ...SK].map(k => [k, bakeProto(k, M)]));
  const boxes = Object.fromEntries([...KEYS, ...SK].map(k => [k, P[k].box]));
  return { M, P, boxes, SK, ms: performance.now() - t0 };
}

// 西关街的位置和城里的街坊布局在导出时一起确定。
export function planNeighborhood(baked, extraLots, obstacles, mainWidth = 13) {
  const { boxes } = baked, SK = baked.SK.filter(k => !SPECIAL_SHOPS.includes(k.slice(2)));
  const extraObst = obstacles.map(([x0, z0, x1, z1]) => [[x0, z0], [x1, z0], [x1, z1], [x0, z1]]);
  let rs = 977; const rnd = () => (rs = (rs * 16807) % 2147483647) / 2147483647;
  const shops = streetShops(boxes, extraObst, mainWidth, rnd);
  const shopDepth = Math.max(...SK.map(k => boxes[k].z1 - boxes[k].z0)) + 3;
  // 城外关厢摆什么（据史料）：
  // · 顺成街：顺治年间「设立市廛」的商贸主街——杂货、布、酒、茶食、饭馆、客店、鞋铺、车马店
  // · 木市街：木材交易得名——木料场；周围有「羊集巷」「当巷」——牲口集一处、当铺；西门通应县的大道——车马店、铁匠、粮店
  // · 西关堡南门道（沙河一带）：顺治十七年令民「在州城西门外的沙河一带筑舍定居，开办作坊」——醋、油、染、磨、豆腐、铁匠作坊
  // · 南关街：商住街道——杂货、粮店、茶食、小院
  const frontMix = {
    '顺成街': () => ({ s_zahuo: 2, s_bu: 2, s_jiu: 1.2, s_chashi: 1.2, s_fanguan: 1.2, s_ke: 1.5, s_xie: 1, chedian: 1.5, jie: 1, pumian: 1 }),
    '木市街': (t, c) => ({ muchang: 3, yangji: c.yangji ? 0 : 8, s_dangpu: (c.s_dangpu || 0) >= 2 ? 0 : 1.2, chedian: 2, s_tie: 1.2, s_liang: 1, nongjia: 1 }),
    '西关堡南门道': () => ({ s_cu: 2, s_you: 2, s_ran: 2, s_mo: 1.5, s_doufu: 1.5, s_tie: 1 }),
    '南关街': () => ({ s_zahuo: 1.5, s_liang: 1.5, s_chashi: 1, pumian: 1, nongjia: 2, sanhe: 1 }),
  };
  const plan = makePlan(boxes, { extraObst: [...extraObst, ...shops.map(s => s.fp), ...extraLots.map(l => l.fp)], mainWidth, streetShops: false, shopDepth, frontMix });
  return { plan, shops };
}

export function buildMinju(scene, { baked, treeModels, loadHouse, loadTrees, layout, extraLots = [], water = null }) {
  const t0 = performance.now() - baked.ms;
  const { M, P, boxes } = baked;
  const { plan, shops } = layout;
  const lots = [...extraLots, ...shops, ...plan.lots], trees = plan.trees;
  for (const k of baked.SK) if (!KEYS.includes(k)) KEYS.push(k);
  const root = new THREE.Group(); root.name = '民居（街坊规划）'; scene.add(root);
  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), UP = new THREE.Vector3(0, 1, 0), ONE = new THREE.Vector3(1, 1, 1), ZERO3 = new THREE.Vector3(0, 0, 0);
  const lotMat = l => m4.compose(new THREE.Vector3(l.x, 0, l.z), q.setFromAxisAngle(UP, l.ry), ONE);
  // 简模
  const inst = {};
  for (const k of KEYS) {
    const mine = lots.filter(l => l.key === k); mine.forEach((l, i) => l.slot = i); inst[k] = [];
    if (!mine.length) continue;
    for (const mk in P[k].low) { const im = new THREE.InstancedMesh(P[k].low[mk], M[mk], mine.length); mine.forEach((l, i) => im.setMatrixAt(i, lotMat(l))); im.castShadow = im.receiveShadow = true; im.computeBoundingSphere(); im.userData.lotKey = k; root.add(im); inst[k].push(im); }
  }
  lots.forEach((l, i) => { l.i = i; const b = boxes[l.key], c = Math.cos(l.ry), s = Math.sin(l.ry), lx = (b.x0 + b.x1) / 2, lz = (b.z0 + b.z1) / 2; l.cx = l.x + lx * c + lz * s; l.cz = l.z - lx * s + lz * c; l.c = c; l.s = s; });
  const hideLot = (l, on) => { for (const im of inst[l.key]) { im.setMatrixAt(l.slot, on ? m4.makeScale(0, 0, 0) : lotMat(l)); im.instanceMatrix.needsUpdate = true; } };
  const toLocal = (l, x, z) => { const dx = x - l.x, dz = z - l.z; return [dx * l.c - dz * l.s, dx * l.s + dz * l.c]; };
  // 按 40 米格子查院子
  const G = 40, grid = new Map(), gk = (x, z) => Math.floor(x / G) + ',' + Math.floor(z / G);
  for (const l of lots) { const xs = l.fp.map(p => p[0]), zs = l.fp.map(p => p[1]); for (let a = Math.floor(Math.min(...xs) / G); a <= Math.floor(Math.max(...xs) / G); a++) for (let b = Math.floor(Math.min(...zs) / G); b <= Math.floor(Math.max(...zs) / G); b++) { const k = a + ',' + b; if (!grid.has(k)) grid.set(k, []); grid.get(k).push(l); } }
  const inFp = (fp, x, z, pad) => { const [a, b, c] = fp, ux = b[0] - a[0], uz = b[1] - a[1], vx = c[0] - b[0], vz = c[1] - b[1], L1 = Math.hypot(ux, uz), L2 = Math.hypot(vx, vz), px = x - a[0], pz = z - a[1], s = (px * ux + pz * uz) / L1, t = (px * vx + pz * vz) / L2; return s > -pad && s < L1 + pad && t > -pad && t < L2 + pad; };

  // —— 精模：镜头/步行的人附近换上 ——
  const active = new Map();   // lot → { g, nodes: [门节点] }
  const doorMeshes = [];
  const dyn = { roots: [], changed: false };
  const state = l => l.door || (l.door = { open: new Float32Array(P[l.key].doors.length), target: new Uint8Array(P[l.key].doors.length) });
  const setDoorNode = (l, n, i) => { const D = P[l.key].doors[i]; n.quaternion.copy(D.base).multiply(q.setFromAxisAngle(UP, D.sign * 1.45 * state(l).open[i])); };
  function swapIn(l) {
    const g = P[l.key].full.clone(); g.userData.lot = l.i; g.position.set(l.x, 0, l.z); g.rotation.y = l.ry; root.add(g);
    const nodes = []; g.traverse(o => { if (o.userData.doorIdx !== undefined) nodes[o.userData.doorIdx] = o; });
    nodes.forEach((n, i) => { setDoorNode(l, n, i); n.traverse(m => { if (m.isMesh) { m.userData._lot = l.i; m.userData._door = i; } }); });
    active.set(l, { g, nodes }); hideLot(l, true);
  }
  function swapOut(l) { const a = active.get(l); root.remove(a.g); active.delete(l); hideLot(l, false); }
  const animating = new Set();
  let lastLod = 0;
  // —— 选中细看的那一座：现场重新盖一遍（带分层、门、屋里每件家具），盖在原地，原来的简模/精模藏起来 ——
  const insp = { lot: null, K: null };
  const inspDoorMeshes = () => insp.K ? insp.K.doors.flatMap((d, i) => { const out = []; d.pivot.traverse(m => { if (m.isMesh) { m.userData._door = i; m.userData._insp = true; out.push(m); } }); return out; }) : [];
  const toLot = (l, p) => [l.x + p[0] * l.c + p[2] * l.s, l.z - p[0] * l.s + p[2] * l.c];   // 院子本地坐标 → 世界
  // —— 树 ——
  const TK = ['yang', 'liu', 'yu', 'huai', 'zao'], tInst = {};
  for (const k of TK) {
    const mine = trees.filter(t => t.kind === k); mine.forEach((t, i) => { t.slot = i; t.sc = 0.85 + ((i * 7919) % 100) / 330; }); tInst[k] = [];
    for (const mesh of treeModels.get(k + '_low').children) {
      const im = new THREE.InstancedMesh(mesh.geometry, mesh.material, Math.max(1, mine.length));
      im.count = mine.length;
      mine.forEach(t => im.setMatrixAt(t.slot, m4.compose(new THREE.Vector3(t.x, 0, t.z), q.setFromAxisAngle(UP, t.slot), new THREE.Vector3(t.sc, t.sc, t.sc))));
      im.castShadow = im.receiveShadow = true;
      im.computeBoundingSphere();
      root.add(im); tInst[k].push(im);
    }
  }
  const tActive = new Map();
  const requested = new Set();
  function requestDetail(key, load) {
    if (requested.has(key)) return;
    requested.add(key);
    load().then(() => { lastLod = 0; }).catch(error => console.warn('近景模型读取失败：' + key, error));
  }
  const setTree = (t, hide) => { for (const im of tInst[t.kind]) { im.setMatrixAt(t.slot, hide ? m4.makeScale(0, 0, 0) : m4.compose(new THREE.Vector3(t.x, 0, t.z), q.setFromAxisAngle(UP, t.slot), new THREE.Vector3(t.sc, t.sc, t.sc))); im.instanceMatrix.needsUpdate = true; } };
  // —— 西北隅水塘 ——
  if (water) { const pc = W(...POND.px), g = new THREE.CircleGeometry(1, 40); g.scale(POND.rx, POND.rz, 1); g.rotateX(-Math.PI / 2); const m = new THREE.Mesh(g, water); m.position.set(pc.x, 0.07, pc.y); m.receiveShadow = true; m.name = '西北隅水塘'; root.add(m); }

  const api = {
    plan, lots, trees, shops, protos: P, mats: M, doorMeshes, dyn, count: lots.length, root,
    // 院门在哪（世界坐标）、往外是哪个方向：离院子外沿最近的那扇落地门
    gate(l) {
      const pr = P[l.key], b = pr.box; let best = null, bd = 1e9;
      pr.doors.forEach((D, i) => {
        if (!D.center || D.center[1] > 2.2) return; const [x, , z] = D.center;
        for (const [d, nx, nz] of [[x - b.x0, -1, 0], [b.x1 - x, 1, 0], [z - b.z0, 0, -1], [b.z1 - z, 0, 1]]) if (d < bd) { bd = d; best = { i, x, z, nx, nz }; }
      });
      if (!best) return { x: l.x, z: l.z, nx: 0, nz: 1, i: -1 };
      return { x: l.x + best.x * l.c + best.z * l.s, z: l.z - best.x * l.s + best.z * l.c, nx: best.nx * l.c + best.nz * l.s, nz: -best.nx * l.s + best.nz * l.c, i: best.i };
    },
    buildMs: 0,
    // 平面阻挡：还是简模的院子整块挡；换成精模的由碰撞模型挡
    blocked(x, z, rad = 0.3) {
      for (const l of grid.get(gk(x, z)) || []) if (!active.has(l) && l !== insp.lot && inFp(l.fp, x, z, rad - 0.2)) return true;
      return false;
    },
    nearestDoor(x, z, maxDist = 2.4) {
      let best = null;
      if (insp.K) insp.K.doors.forEach((D, i) => { if (!D.center || D.center.y > 2.2) return; const [wx, wz] = toLot(insp.lot, [D.center.x, 0, D.center.z]), d = Math.hypot(wx - x, wz - z); if (d < maxDist && (!best || d < best.dist)) best = { house: 'insp', door: i, dist: d, open: D.target === 1 }; });
      for (const [l] of active) { const [lx, lz] = toLocal(l, x, z); P[l.key].doors.forEach((D, i) => { if (!D.center || D.center[1] > 2) return; const d = Math.hypot(lx - D.center[0], lz - D.center[2]); if (d < maxDist && (!best || d < best.dist)) best = { house: l.i, door: i, dist: d, open: state(l).target[i] === 1 }; }); }
      return best;
    },
    toggle(house, door) {
      if (house === 'insp') { const d = insp.K.doors[door]; toggleDoor(d); const m = d.rect ? d : d.group; return !!m.target; }
      const l = lots[house], D = P[l.key].doors; let i = door; if (!D[i].rect && D[i].pair >= 0) i = D[i].pair;
      const st = state(l), t = st.target[i] ? 0 : 1;
      for (const k of [i, D[i].pair]) if (k >= 0) { st.target[k] = t; animating.add(l.i + ':' + k); }
      return t === 1;
    },
    pick(mesh) { return mesh.userData._insp ? { house: 'insp', door: mesh.userData._door } : { house: mesh.userData._lot, door: mesh.userData._door }; },
    // 点到的是哪一座：简模（实例化）或精模
    lotFromHit(hit) {
      const o = hit.object;
      if (o.isInstancedMesh && o.userData.lotKey) return lots.find(l => l.key === o.userData.lotKey && l.slot === hit.instanceId) || null;
      for (let p = o; p; p = p.parent) if (p.userData.lot !== undefined) return lots[p.userData.lot];
      return null;
    },
    buildKit(l) { if (l.key.startsWith('s_')) { const K = makeKit(M); SHOPS[l.key.slice(2)][1](K); return K; } return buildLayout(l.key, M).K; },
    inspect(l, K) {
      this.uninspect();
      if (active.has(l)) swapOut(l);
      insp.lot = l; insp.K = K; hideLot(l, true);
      K.root.position.set(l.x, 0, l.z); K.root.rotation.y = l.ry; K.root.userData.lot = l.i; root.add(K.root);
      const dm = inspDoorMeshes(); doorMeshes.push(...dm);
      dyn.roots = [...active.values()].map(a => a.g).concat(K.root); dyn.changed = true;   // 这一座的墙、门、家具都按「会动的」来碰撞（门会开关、拆解后还会复原）
      return K.root;
    },
    uninspect() {
      if (!insp.lot) return; const l = insp.lot; root.remove(insp.K.root);
      for (let i = doorMeshes.length - 1; i >= 0; i--) if (doorMeshes[i].userData._insp) doorMeshes.splice(i, 1);
      insp.lot = null; insp.K = null; hideLot(l, false); lastLod = 0;
      dyn.roots = [...active.values()].map(a => a.g); dyn.changed = true;
    },
    get inspected() { return insp.lot; },
    get inspectedKit() { return insp.K; },
    setNight(dark) { M.paper.emissive.set(dark ? '#ffae55' : '#3a3020'); M.paper.emissiveIntensity = dark ? 1.1 : 0.25; },
    invalidateLod() { lastLod = 0; },
    // focus：步行时传人的位置；鸟瞰/环视时以画面注视中心 target（controls.target）为圆心切换近景精模
    update(dt, cam, focus = null, target = null) {
      WIND.time.value += dt;
      let moved = false;
      if (insp.K && insp.K.doors.some(d => d.open !== d.target)) { updateDoors(insp.K.doors, dt); moved = true; }
      for (const key of animating) {
        const [li, di] = key.split(':').map(Number), l = lots[li], st = state(l);
        const t = st.target[di]; st.open[di] = Math.max(0, Math.min(1, st.open[di] + Math.sign(t - st.open[di]) * dt * 2.5));
        const a = active.get(l); if (a && a.nodes[di]) setDoorNode(l, a.nodes[di], di);
        moved = true; if (st.open[di] === t) animating.delete(key);
      }
      const now = performance.now(); if (now - lastLod < 120) return moved; lastLod = now;
      const viewCenter = focus || target || cam;
      const camDist = target ? cam.distanceTo(target) : cam.y;
      const low = Boolean(focus) || camDist < 480 || cam.y < 280;
      const R = focus ? (LITE ? 60 : 125) : 220, N = focus ? (LITE ? 10 : 30) : 36;
      const want = low ? lots.filter(l => l !== insp.lot).map(l => [l, Math.hypot(l.cx - viewCenter.x, l.cz - viewCenter.z)]).filter(([, d]) => d < R).sort((a, b) => a[1] - b[1]).slice(0, N).map(([l]) => l) : [];
      const ws = new Set(want); let changed = false;
      for (const [l] of active) if (!ws.has(l)) { swapOut(l); changed = true; }
      for (const l of want) {
        if (active.has(l)) continue;
        if (!P[l.key].full) { requestDetail(l.key, () => loadHouse(l.key)); continue; }
        swapIn(l); changed = true;
      }
      if (changed) {
        doorMeshes.length = 0; for (const [, a] of active) for (const n of a.nodes) n.traverse(m => { if (m.isMesh) doorMeshes.push(m); }); doorMeshes.push(...inspDoorMeshes());
        dyn.roots = [...active.values()].map(a => a.g); if (insp.K) dyn.roots.push(insp.K.root); dyn.changed = true; moved = true;
      }
      // 树
      const tw = low ? trees.map(t => [t, Math.hypot(t.x - viewCenter.x, t.z - viewCenter.z)]).filter(([, d]) => d < (focus ? (LITE ? 40 : 80) : 150)).sort((a, b) => a[1] - b[1]).slice(0, LITE ? 14 : 48).map(([t]) => t) : [];
      const ts = new Set(tw);
      for (const [t, g] of tActive) if (!ts.has(t)) { root.remove(g); tActive.delete(t); setTree(t, false); moved = true; }
      for (const t of tw) {
        if (tActive.has(t)) continue;
        const model = treeModels.get(t.kind + '_' + (t.slot % 3 + 1));
        if (!model) { requestDetail('trees', loadTrees); continue; }
        const g = model.clone(); g.name = '树';
        g.position.set(t.x, 0, t.z); g.rotation.y = t.slot; g.scale.setScalar(t.sc);
        root.add(g); tActive.set(t, g); setTree(t, true); moved = true;
      }
      return moved;
    },
  };
  api.buildMs = Math.round(performance.now() - t0);
  return api;
}
