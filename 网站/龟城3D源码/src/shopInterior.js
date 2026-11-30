import * as THREE from 'three';
import { box, cyl } from './parts.js';
import { mergeStatic } from './merge.js';

// 所有铺子的货架组：只有步行、走到 35 米以内才画（铺子里的东西从街上、天上本来就看不见）
export const goodsGroups = [];
const _c = new THREE.Vector3();
export function updateShopGoods(camPos, walking) {
  for (const g of goodsGroups) {
    if (!g.userData.c) { g.updateWorldMatrix(true, false); g.userData.c = g.getWorldPosition(new THREE.Vector3()); }
    g.visible = walking && g.userData.c.distanceToSquared(camPos) < 35 * 35;
  }
}

// 铺子里面：货架和货物、能开关的店门
// ---------------------------------------------------------------
// · shopGoods：靠后墙一排三层货架，两侧墙各一个矮货架，按店的种类摆货（布匹、粮袋、酒坛、鞋、铁器……）。
//   全是简单的盒子、圆柱，合并后一家店只占几次绘制。货物种类和摆法是推定示意。
// · makeShopDoors：每家店门口一对木门，走到门口按 E（或用准星点门）开关；关着的门挡人。
//   门扇不进碰撞模型（collide.js 跳过 noCollide），挡不挡人由这里按门的开合自己判断。
// ---------------------------------------------------------------

const mats = new WeakMap();
function goodsMats(M) {
  if (mats.has(M)) return mats.get(M);
  const mk = (c, r = 0.9) => { const m = new THREE.MeshStandardMaterial({ color: c, roughness: r }); M._all.push(m); return m; };
  const o = {
    shelf: mk('#5e4733'), dark: mk('#3b2f25'),
    cloth: ['#3f5f86', '#9b3b2e', '#c9b27e', '#5d7a55', '#e3dccb', '#2d2f3a', '#a4683c'].map(c => mk(c, 1)),
    jar: mk('#4a3527', 0.6), jarLight: mk('#8c6a45', 0.7), lid: mk('#a8322a', 0.8), paper: mk('#d8c9a2', 1),
    sack: mk('#c6af77', 1), grain: mk('#d9b54a', 1), bean: mk('#7a4b2c', 1), rice: mk('#efe6cf', 1),
    iron: mk('#5a5c5e', 0.45), shoe: mk('#1f1d1b', 0.8), sole: mk('#e7e0d0', 1), wood: mk('#8d6f4b'), plank: mk('#b08b5c'),
    food: mk('#c98f45', 0.8), bun: mk('#efe5d2', 1), green: mk('#6f8a4a', 1), basket: mk('#a8864f', 1),
  };
  mats.set(M, o); return o;
}
const G = {   // 共用的几何体
  sack: new THREE.SphereGeometry(1, 8, 6), ball: new THREE.SphereGeometry(1, 8, 6),
  jar: new THREE.CylinderGeometry(0.6, 0.45, 1, 10), bolt: new THREE.CylinderGeometry(1, 1, 1, 10),
};

// g：店的组（本地坐标正面朝 +z），hx/hz：半宽/半深，base：地面高，h：墙高
export function shopGoods(g, M, { kind, hx, hz, h, base, seed = 0, sides = true, sc = [1, 1, 1] }) {
  const m = goodsMats(M), grp = new THREE.Group(); grp.name = '货架与货物'; g.add(grp);
  // 店整体被缩放过（城内铺子 0.68×0.9×0.68）时，货架按真实尺寸摆，免得坛子被压扁
  grp.scale.set(1 / sc[0], 1 / sc[1], 1 / sc[2]); hx *= sc[0]; hz *= sc[2]; base *= sc[1];
  const add = o => (grp.add(o), o);
  const rot = (o, x, y, z) => (o.rotation.set(x, y, z), o);
  const backZ = -hz + 0.5, W = Math.min(hx * 2 - 1.2, 9), tiers = [0.55, 1.25, 1.95];
  // 后墙货架：立柱 + 三层板
  for (const k of [-1, -0.33, 0.33, 1]) add(box(0.09, 2.45, 0.6, m.shelf, k * W / 2, base + 1.22, backZ));
  for (const y of tiers) add(box(W, 0.07, 0.62, m.shelf, 0, base + y, backZ));
  add(box(W, 0.07, 0.62, m.shelf, 0, base + 2.42, backZ));
  // 两侧矮货架
  const side = [];
  for (const s of (sides ? [-1, 1] : [])) {
    const x = s * (hx - 0.55), L = Math.min(hz * 1.1, 4);
    for (const y of [0.45, 1.05]) add(box(0.6, 0.07, L, m.shelf, x, base + y, -0.4));
    for (const dz of [-L / 2, L / 2]) add(box(0.6, 1.1, 0.08, m.shelf, x, base + 0.55, -0.4 + dz));
    side.push({ x, L });
  }
  // 在一层板上按间隔摆东西：fn(x, y, z, i)
  const along = (len, step, fn) => { const n = Math.max(1, Math.floor(len / step)); for (let i = 0; i < n; i++) fn(-len / 2 + step * (i + 0.5), i); };
  const shelves = fn => {
    for (const [ti, y] of tiers.entries()) along(W - 0.3, 0.55, (x, i) => fn(x, base + y + 0.035, backZ, i + ti * 7, 'back'));
    for (const s of side) for (const y of [0.45, 1.05]) along(s.L - 0.3, 0.55, (z, i) => fn(s.x, base + y + 0.035, -0.4 + z, i + 3, 'side'));
  };
  const jar = (x, y, z, sc, mat, lid) => { const j = add(new THREE.Mesh(G.jar, mat)); j.scale.set(sc, sc * 1.1, sc); j.position.set(x, y + sc * 0.55, z); if (lid) { const l = add(new THREE.Mesh(G.ball, lid)); l.scale.set(sc * 0.55, sc * 0.18, sc * 0.55); l.position.set(x, y + sc * 1.12, z); } };
  const bolt = (x, y, z, mat, dir) => { const b = add(new THREE.Mesh(G.bolt, mat)); b.scale.set(0.12, 0.5, 0.12); b.position.set(x, y + 0.12, z); dir === 'back' ? rot(b, Math.PI / 2, 0, 0) : rot(b, 0, 0, Math.PI / 2); };
  const sack = (x, y, z, mat, s = 1) => { const b = add(new THREE.Mesh(G.sack, mat)); b.scale.set(0.22 * s, 0.26 * s, 0.2 * s); b.position.set(x, y + 0.24 * s, z); };
  const parcel = (x, y, z, w, hh, d, mat) => add(box(w, hh, d, mat, x, y + hh / 2, z));

  if (kind === '布铺') {
    shelves((x, y, z, i, w) => { for (let k = -1; k <= 1; k += 2) bolt(w === 'back' ? x + k * 0.13 : x, y, w === 'back' ? z : z + k * 0.13, m.cloth[(i * 3 + k + seed + 7) % m.cloth.length], w); });
  } else if (/粮/.test(kind)) {
    shelves((x, y, z, i) => sack(x, y, z, [m.sack, m.grain, m.rice, m.bean][(i + seed) % 4], 0.9));
    for (let k = 0; k < 6; k++) sack(-hx * 0.4 + (k % 3) * 0.55, base + (k > 2 ? 0.45 : 0), -hz + 1.6 + (k > 2 ? 0.1 : 0), m.sack, 1.6);
  } else if (/酒/.test(kind)) {
    shelves((x, y, z, i) => jar(x, y, z, 0.28, i % 3 ? m.jar : m.jarLight, m.lid));
    for (let k = 0; k < 4; k++) jar(-hx * 0.5 + k * 0.9, base, -hz + 1.7, 0.7, m.jar, m.paper);
  } else if (/油盐/.test(kind)) {
    shelves((x, y, z, i) => i % 2 ? jar(x, y, z, 0.25, m.jarLight, m.paper) : parcel(x, y, z, 0.32, 0.28, 0.3, m.paper));
  } else if (kind === '鞋铺') {
    shelves((x, y, z, i) => { for (const k of [-0.07, 0.07]) { parcel(x + k, y, z, 0.11, 0.08, 0.28, i % 4 ? m.shoe : m.cloth[i % 7]); parcel(x + k, y, z, 0.12, 0.03, 0.29, m.sole); } });
  } else if (kind === '铁器铺') {
    shelves((x, y, z, i) => i % 3 === 0 ? jar(x, y, z, 0.25, m.iron) : parcel(x, y, z, 0.42, 0.06, 0.25, m.iron));
    for (let k = 0; k < 6; k++) add(rot(box(0.05, 1.3, 0.05, m.wood, -hx + 0.25, base + 0.75, -1.5 + k * 0.35), 0, 0, 0.18));   // 靠墙的锄把、镰刀把
  } else if (kind === '木作铺') {
    shelves((x, y, z, i) => i % 2 ? parcel(x, y, z, 0.45, 0.05, 0.35, m.plank) : parcel(x, y, z, 0.3, 0.25, 0.3, m.wood));
    for (let k = 0; k < 5; k++) add(rot(box(0.25, 2.2, 0.05, m.plank, hx - 0.4, base + 1.1, -2 + k * 0.3), 0, 0, -0.12));
  } else if (/食|面|茶/.test(kind)) {
    shelves((x, y, z, i) => {
      if (i % 3 === 0) jar(x, y, z, 0.24, m.jarLight, m.paper);
      else { add(cyl(0.22, 0.05, m.basket, x, y, z, 10)); for (const k of [-0.08, 0.08]) { const b = add(new THREE.Mesh(G.ball, i % 2 ? m.bun : m.food)); b.scale.set(0.08, 0.06, 0.08); b.position.set(x + k, y + 0.09, z); } }
    });
  } else if (kind === '客店') {
    shelves((x, y, z, i) => i % 2 ? jar(x, y, z, 0.24, m.jar, m.lid) : parcel(x, y, z, 0.35, 0.2, 0.3, m.cloth[(i + seed) % 7]));
  } else {   // 杂货铺等
    shelves((x, y, z, i) => [() => jar(x, y, z, 0.22, m.jarLight, m.paper), () => parcel(x, y, z, 0.3, 0.22, 0.3, m.paper), () => add(cyl(0.2, 0.18, m.basket, x, y, z, 10)), () => parcel(x, y, z, 0.25, 0.32, 0.22, m.cloth[(i + seed) % 7])][(i + seed) % 4]());
  }
  // 柜台：店里正中偏后，掌柜站柜台后面
  add(box(Math.min(3.2, W * 0.5), 1.0, 0.65, m.dark, 0, base + 0.5, -hz + 2.0));
  add(box(Math.min(3.4, W * 0.52), 0.06, 0.75, m.shelf, 0, base + 1.03, -hz + 2.0));
  grp.traverse(o => { if (o.isMesh) { o.castShadow = false; o.receiveShadow = true; } });
  mergeStatic(grp); grp.userData.keep = true; grp.visible = false; goodsGroups.push(grp);   // 一家店合成几块，整组按距离显示
  return grp;
}

// ===== 店门 =====
export function makeShopDoors(M) {
  const doorMat = new THREE.MeshStandardMaterial({ color: '#5b3a24', roughness: 0.75 }); M._all.push(doorMat);
  const bandMat = new THREE.MeshStandardMaterial({ color: '#2e2a26', roughness: 0.5, metalness: 0.2 }); M._all.push(bandMat);
  const doors = [], meshes = [];
  const leafGeo = new THREE.BoxGeometry(1, 1, 1), bandGeo = new THREE.BoxGeometry(1, 1, 1);
  const P = new THREE.Vector3(), Q = new THREE.Vector3();
  return {
    doors, meshes,
    // 在店 g 的本地坐标 (x, y, z) 处装一对门：门洞宽 w、高 h，门往 -z（店里）推开
    add(g, x, y, z, w, h, info = {}) {
      const frame = new THREE.Group(); frame.position.set(x, y, z); frame.userData.keep = true; frame.userData.noCollide = true; frame.name = '店门';
      const d = { frame, leaves: [], open: false, ang: 0, w, info };
      for (const s of [-1, 1]) {
        const hinge = new THREE.Group(); hinge.position.set(s * w / 2, 0, 0); frame.add(hinge);
        const leaf = new THREE.Mesh(leafGeo, doorMat); leaf.scale.set(w / 2 - 0.03, h - 0.04, 0.07); leaf.position.set(-s * w / 4, h / 2, 0); hinge.add(leaf);
        for (const yy of [0.25, 0.75]) { const b = new THREE.Mesh(bandGeo, bandMat); b.scale.set(w / 2 - 0.06, 0.06, 0.09); b.position.set(-s * w / 4, h * yy, 0); hinge.add(b); }
        leaf.userData.door = d; meshes.push(leaf);
        d.leaves.push({ hinge, s });
      }
      g.add(frame); doors.push(d); return d;
    },
    // 位置算好以后调一次：记下门在世界里的位置（判断挡人、找最近的门）
    finalize() {
      for (const d of doors) {
        d.frame.updateWorldMatrix(true, false);
        d.c = d.frame.getWorldPosition(new THREE.Vector3());
        d.a = d.frame.localToWorld(P.set(-d.w / 2, 0, 0)).clone(); d.b = d.frame.localToWorld(Q.set(d.w / 2, 0, 0)).clone();
      }
    },
    nearest(pos, r = 2.2) { let b = null, bd = r * r; for (const d of doors) { if (!d.c) continue; const k = (d.c.x - pos.x) ** 2 + (d.c.z - pos.z) ** 2; if (k < bd && Math.abs(d.c.y - pos.y) < 2) { bd = k; b = d; } } return b; },
    toggle(d) { d.open = !d.open; },
    // 关着（开得不够大）的门：走到门洞线 0.3 米以内就挡住
    blocks(nx, nz, rad = 0.3) {
      for (const d of doors) {
        if (!d.a || d.ang > 1.0) continue;
        const ax = d.b.x - d.a.x, az = d.b.z - d.a.z, L2 = ax * ax + az * az;
        const t = Math.max(0, Math.min(1, ((nx - d.a.x) * ax + (nz - d.a.z) * az) / L2));
        const px = d.a.x + ax * t - nx, pz = d.a.z + az * t - nz;
        if (px * px + pz * pz < rad * rad) return true;
      }
      return false;
    },
    update(dt, cam) {
      let moving = false;
      for (const d of doors) {
        if (cam && d.c) d.frame.visible = d.c.distanceToSquared(cam) < 90 * 90;   // 远处的门不画
        const want = d.open ? 1.45 : 0; if (Math.abs(want - d.ang) < 1e-3) continue;
        d.ang += Math.sign(want - d.ang) * Math.min(Math.abs(want - d.ang), dt * 2.6); moving = true;
        for (const l of d.leaves) l.hinge.rotation.y = -l.s * d.ang;
      }
      return moving;
    },
  };
}
