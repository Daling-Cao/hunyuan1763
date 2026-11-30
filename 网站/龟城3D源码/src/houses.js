import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import * as T from './textures.js';

// 标准四合院：全城民居都复用这一个模型（实例化）。
// 墙有厚度、窗是实体窗框加窗纸、每扇门都能开；院子和每间屋都能走进去。屋里暂时是空的。
// 本地坐标：x 向东，z 向南；院门开在东南角（北方四合院的习惯）。
const WT = 0.3;                         // 墙厚
const LOT = { x0: -9.6, x1: 9.6, z0: -10.4, z1: 11.2 };

// —— 几何小工具：把一堆盒子收集到按材质分的桶里 ——
function makeBuckets() { const b = { wall: [], roof: [], wood: [], paper: [], stone: [] }; return b; }
function addBox(list, w, h, d, x, y, z, ry = 0, rz = 0, rx = 0) {
  const g = new THREE.BoxGeometry(w, h, d);
  if (rx) g.rotateX(rx); if (rz) g.rotateZ(rz); if (ry) g.rotateY(ry);
  g.translate(x, y, z); list.push(g);
}

// 一堵带门窗洞的墙。axis='x'：墙沿 x 方向、位于 z=p；axis='z'：沿 z 方向、位于 x=p。
// ops: [{c, w, sill, head, door}]；返回这堵墙落地部分的碰撞矩形和门洞
function wall(B, col, axis, p, a0, a1, h, ops = [], face = 1) {
  const put = (list, along, len, y0, y1, t = WT, off = 0) => {
    if (len <= 0.01 || y1 - y0 <= 0.01) return;
    if (axis === 'x') addBox(list, len, y1 - y0, t, along, (y0 + y1) / 2, p + off);
    else addBox(list, t, y1 - y0, len, p + off, (y0 + y1) / 2, along);
  };
  const rect = (b0, b1) => axis === 'x' ? [b0, p - WT / 2, b1, p + WT / 2] : [p - WT / 2, b0, p + WT / 2, b1];
  ops = [...ops].sort((u, v) => u.c - v.c);
  let cur = a0;
  for (const o of ops) {
    const s = o.c - o.w / 2, e = o.c + o.w / 2;
    put(B.wall, (cur + s) / 2, s - cur, 0, h); if (s > cur) col.walls.push(rect(cur, s));
    put(B.wall, o.c, o.w, o.head, h);                       // 洞口上方
    if (o.door) {
      col.doorRects.push(rect(s, e));
      // 防闪烁：门框不能和墙的门洞面、门洞顶面贴在同一平面上——门框往洞里伸 1.5 厘米，门楣往下伸 2 厘米；
      // 门洞顶就是墙顶（院门）时，门楣整个放在墙帽下面
      const lt = o.head >= h - 0.01 ? [o.head - 0.08, o.head - 0.005] : [o.head - 0.02, o.head + 0.12];
      put(B.wood, o.c, o.w + 0.16, lt[0], lt[1], WT + 0.06);       // 门楣
      for (const q of [s - 0.025, e + 0.025]) put(B.wood, q, 0.08, 0, lt[0], WT + 0.06);
      put(B.stone, o.c, o.w, 0, 0.1, WT + 0.1);             // 门槛
    } else {
      put(B.wall, o.c, o.w, 0, o.sill); col.walls.push(rect(s, e));
      // 实体窗：四边窗框 + 中间竖棂横棂 + 窗纸
      // 防闪烁：窗框四根木条首尾相接、不互相穿插；竖棂、横棂粗细不同，交叉处的面不在同一平面
      put(B.wood, o.c, o.w, o.sill, o.sill + 0.08, WT + 0.08); put(B.wood, o.c, o.w, o.head - 0.08, o.head, WT + 0.08);
      for (const q of [s + 0.04, e - 0.04]) put(B.wood, q, 0.08, o.sill + 0.08, o.head - 0.08, WT + 0.06);   // 窗框比墙面凸出 3 厘米以上
      const n = Math.max(2, Math.round(o.w / 0.4));
      for (let i = 1; i < n; i++) put(B.wood, s + o.w * i / n, 0.04, o.sill + 0.08, o.head - 0.08, 0.1);
      for (const y of [o.sill + (o.head - o.sill) / 3, o.sill + (o.head - o.sill) * 2 / 3]) put(B.wood, o.c, o.w - 0.16, y - 0.02, y + 0.02, 0.07);
      put(B.paper, o.c, o.w - 0.1, o.sill + 0.06, o.head - 0.06, 0.02);
    }
    cur = e;
  }
  put(B.wall, (cur + a1) / 2, a1 - cur, 0, h); if (a1 > cur) col.walls.push(rect(cur, a1));
}

// 一间屋：四面厚墙 + 两坡硬山屋顶。front: 朝院子的那一面 'S' | 'N' | 'E' | 'W'
function room(B, col, doors, cx, cz, w, d, h, front, nWin) {
  const x0 = cx - w / 2, x1 = cx + w / 2, z0 = cz - d / 2, z1 = cz + d / 2;
  const alongX = front === 'S' || front === 'N';
  const len = alongX ? w : d, c0 = alongX ? cx : cz;
  const ops = [{ c: c0, w: 1.1, head: 2.25, door: true }];
  for (let i = 1; i <= nWin; i++) for (const s of [-1, 1]) ops.push({ c: c0 + s * (len / 2 - 0.3) * i / (nWin + 0.35), w: 1.5, sill: 0.95, head: 2.35 });
  const fz = front === 'S' ? z1 - WT / 2 : z0 + WT / 2, fx = front === 'E' ? x1 - WT / 2 : x0 + WT / 2;
  wall(B, col, 'x', z0 + WT / 2, x0, x1, h, front === 'N' ? ops : []);
  wall(B, col, 'x', z1 - WT / 2, x0, x1, h, front === 'S' ? ops : []);
  wall(B, col, 'z', x0 + WT / 2, z0 + WT, z1 - WT, h, front === 'W' ? ops : []);
  wall(B, col, 'z', x1 - WT / 2, z0 + WT, z1 - WT, h, front === 'E' ? ops : []);
  // 门扇（单扇，向屋里开）
  const dr = col.doorRects.pop(); const id = doors.length;
  const D = { rect: dr, w: 1.1, h: 2.15, group: id };
  if (front === 'S') Object.assign(D, { hx: c0 - 0.55, hz: fz, base: 0, swing: Math.PI / 2 });
  if (front === 'N') Object.assign(D, { hx: c0 - 0.55, hz: fz, base: 0, swing: -Math.PI / 2 });
  if (front === 'E') Object.assign(D, { hx: fx, hz: c0 - 0.55, base: -Math.PI / 2, swing: -Math.PI / 2 });
  if (front === 'W') Object.assign(D, { hx: fx, hz: c0 - 0.55, base: -Math.PI / 2, swing: Math.PI / 2 });
  doors.push(D);
  // 地面（青砖墁地）与台明
  addBox(B.stone, w + 0.5, 0.12, d + 0.5, cx, 0.0, cz);
  // 屋顶：两坡，檐口挑出；山墙砌到屋脊
  const span = alongX ? d : w, rise = span * 0.3, ov = 0.55, slope = Math.hypot(span / 2 + ov, rise * (span / 2 + ov) / (span / 2));
  const ang = Math.atan2(rise, span / 2);
  for (const s of [-1, 1]) {
    const mid = s * (span / 2 + ov) / 2, y = h + rise * (1 - ((span / 2 + ov) / 2) / (span / 2)) + 0.1;
    // 防闪烁：两面屋坡在屋脊处互相穿插，两头的端面会叠在同一平面上——让其中一面短 6 厘米，端面错开
    const L2 = (alongX ? w : d) + 0.5 - (s > 0 ? 0.06 : 0);
    if (alongX) addBox(B.roof, L2, 0.16, slope, cx, y, cz + mid, 0, 0, s * ang);
    else addBox(B.roof, slope, 0.16, L2, cx + mid, y, cz, 0, -s * ang);
  }
  if (alongX) addBox(B.roof, w + 0.6, 0.28, 0.3, cx, h + rise + 0.22, cz); else addBox(B.roof, 0.3, 0.28, d + 0.6, cx, h + rise + 0.22, cz);
  for (const s of [-1, 1]) { // 山尖
    const sh = new THREE.Shape(); sh.moveTo(-span / 2, 0); sh.lineTo(span / 2, 0); sh.lineTo(0, rise); sh.lineTo(-span / 2, 0);
    const g = new THREE.ExtrudeGeometry(sh, { depth: WT, bevelEnabled: false }); g.translate(0, h, -WT / 2);
    if (alongX) { g.rotateY(Math.PI / 2); g.translate(cx + s * (w / 2 - WT / 2), 0, cz); } else g.translate(cx, 0, cz + s * (d / 2 - WT / 2));
    const ng = g.index ? g.toNonIndexed() : g; ng.computeVertexNormals(); T.boxUV(ng, 2); B.wall.push(ng);
  }
  // 檩条（屋里抬头能看见）
  for (const f of [-0.5, 0, 0.5]) { const y = h + rise * (1 - Math.abs(f)) - 0.05; if (alongX) addBox(B.wood, w - 0.2, 0.16, 0.16, cx, y, cz + f * span / 2 * 0.98); else addBox(B.wood, 0.16, 0.16, d - 0.2, cx + f * span / 2 * 0.98, y, cz); }
}

// 生成标准四合院的几何（按材质合并）、门的参数、碰撞矩形
export function makeSiheyuan() {
  const B = makeBuckets(), col = { walls: [], doorRects: [] }, doors = [];
  room(B, col, doors, 0, -7.2, 13, 5.6, 3.3, 'S', 2);      // 正房（北，朝南）
  room(B, col, doors, -7.2, 1.4, 4.4, 8, 3.0, 'E', 1);      // 西厢房
  room(B, col, doors, 7.2, 1.4, 4.4, 8, 3.0, 'W', 1);       // 东厢房
  room(B, col, doors, -2.2, 8.9, 11, 4.2, 2.9, 'N', 2);     // 倒座房（南，朝北）
  // 院墙 + 东南角院门
  const GX = 7.2, GW = 1.7;
  wall(B, col, 'x', LOT.z0, LOT.x0, LOT.x1, 2.5);
  wall(B, col, 'x', LOT.z1, LOT.x0, LOT.x1, 2.5, [{ c: GX, w: GW, head: 2.5, door: true }]);
  wall(B, col, 'z', LOT.x0, LOT.z0, LOT.z1, 2.5); wall(B, col, 'z', LOT.x1, LOT.z0, LOT.z1, 2.5);
  const gr = col.doorRects.pop(); const gid = doors.length;
  doors.push({ rect: gr, w: GW / 2, h: 2.4, hx: GX - GW / 2, hz: LOT.z1, base: 0, swing: Math.PI / 2, group: gid, gate: true });
  doors.push({ rect: null, w: GW / 2, h: 2.4, hx: GX + GW / 2, hz: LOT.z1, base: Math.PI, swing: -Math.PI / 2, group: gid, gate: true });
  // 门楼小顶、墙帽、院内铺地、影壁
  for (const s of [-1, 1]) addBox(B.roof, GW + 1.4 - (s > 0 ? 0.06 : 0), 0.14, 1.1, GX, 2.95, LOT.z1 + s * 0.42, 0, 0, s * 0.5);   // 两坡一长一短，端面错开
  addBox(B.roof, GW + 1.5, 0.2, 0.22, GX, 3.25, LOT.z1);
  // 墙帽：东西两道缩短，不和南北两道在墙角叠在一起（叠在一起的两个顶面会闪）
  for (const [w, d, x, z] of [[19.5, 0.5, 0, LOT.z0], [19.5, 0.5, 0, LOT.z1], [0.5, 21.6 - 1.04, LOT.x0, 0.4], [0.5, 21.6 - 1.04, LOT.x1, 0.4]]) addBox(B.roof, w, 0.12, d, x, 2.56, z);
  addBox(B.stone, 19, 0.06, 21.4, 0, 0.0, 0.4);
  addBox(B.wall, 0.3, 2.2, 2.6, 5.4, 1.1, 8.9); col.walls.push([5.25, 7.6, 5.55, 10.2]); // 影壁：进门先看到它，要拐弯才进院
  const geo = {}; for (const k in B) { const m = mergeGeometries(B[k].map(g => { const n = g.index ? g.toNonIndexed() : g; if (!n.attributes.uv) T.boxUV(n, 2); return n; }), false); if (k === 'wall' || k === 'roof' || k === 'stone') T.boxUV(m, k === 'roof' ? 1.2 : 2); geo[k] = m; }
  const leaf = new THREE.BoxGeometry(1, 1, 0.07); leaf.translate(0.5, 0.5, 0);
  return { geo, leaf, doors, walls: col.walls };
}

// 把四合院实例化到全城。sector：按 150 米一格分区，每区一组 InstancedMesh，
// 远处的区显示「简模」（一个盒子加屋顶），近处才显示带门窗的精细模型——这就是远近分级（LOD）。
export function buildHouses(scene, lots) {
  const proto = makeSiheyuan();
  const brick = T.brickTexture([112, 108, 102]), tile = T.tileTexture([78, 80, 82]);
  const mats = {
    wall: new THREE.MeshStandardMaterial({ map: brick.map, roughness: 0.95 }),
    roof: new THREE.MeshStandardMaterial({ map: tile.map, bumpMap: tile.bump, bumpScale: 2, roughness: 0.8 }),
    wood: new THREE.MeshStandardMaterial({ color: '#6b3b25', roughness: 0.8 }),
    paper: new THREE.MeshStandardMaterial({ color: '#e9dfc4', roughness: 1, emissive: '#000000' }),
    stone: new THREE.MeshStandardMaterial({ map: T.stoneTexture([128, 124, 116], 6), roughness: 0.95 }),
    door: new THREE.MeshStandardMaterial({ color: '#5a2418', roughness: 0.7 }),
    loBody: new THREE.MeshStandardMaterial({ color: '#77706a', roughness: 0.95 }),
    loRoof: new THREE.MeshStandardMaterial({ color: '#3d3f42', roughness: 0.85 }),
  };
  // 简模：整个院子一块（院墙体 + 四个屋顶的大概形状）
  const loB = [], loR = [];
  for (const [cx, cz, w, d, h] of [[0, -7.2, 13, 5.6, 3.3], [-7.2, 1.4, 4.4, 8, 3.0], [7.2, 1.4, 4.4, 8, 3.0], [-2.2, 8.9, 11, 4.2, 2.9]]) {
    addBox(loB, w, h, d, cx, h / 2, cz);
    const ax = w > d, span = ax ? d : w, rise = span * 0.3;
    const sh = new THREE.Shape(); sh.moveTo(-span / 2 - 0.5, 0); sh.lineTo(span / 2 + 0.5, 0); sh.lineTo(0, rise + 0.25); sh.lineTo(-span / 2 - 0.5, 0);
    const L = (ax ? w : d) + 0.5; const g = new THREE.ExtrudeGeometry(sh, { depth: L, bevelEnabled: false }); g.translate(0, h, -L / 2);
    if (ax) g.rotateY(Math.PI / 2); g.translate(cx, 0, cz); loR.push(g.index ? g.toNonIndexed() : g);
  }
  for (const [w, d, x, z] of [[19.5, 0.3, 0, LOT.z0], [19.5, 0.3, 0, LOT.z1], [0.3, 21.6 - 0.62, LOT.x0, 0.4], [0.3, 21.6 - 0.62, LOT.x1, 0.4]]) addBox(loB, w, 2.5, d, x, 1.25, z);   // 四角不重叠
  const loBody = mergeGeometries(loB.map(g => g.index ? g.toNonIndexed() : g), false), loRoof = mergeGeometries(loR, false); loRoof.computeVertexNormals();

  const SEC = 150, sectors = new Map();
  lots.forEach((l, i) => { const k = Math.floor(l.x / SEC) + ',' + Math.floor(l.z / SEC); if (!sectors.has(k)) sectors.set(k, []); sectors.get(k).push(i); });
  const ND = proto.doors.length, m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), UP = new THREE.Vector3(0, 1, 0), one = new THREE.Vector3(1, 1, 1);
  const houseM = lots.map(l => new THREE.Matrix4().compose(new THREE.Vector3(l.x, 0.06, l.z), new THREE.Quaternion().setFromAxisAngle(UP, -l.rot), one));
  const open = new Float32Array(lots.length * ND), target = new Uint8Array(lots.length * ND);
  const list = []; const doorMeshes = [];
  const leafM = new THREE.Matrix4(), tmpS = new THREE.Vector3(), tmpP = new THREE.Vector3();
  const setDoor = (im, slot, hi, di) => {
    const d = proto.doors[di], a = d.base + d.swing * open[hi * ND + di];
    leafM.compose(tmpP.set(d.hx, 0.08, d.hz), q.setFromAxisAngle(UP, a), tmpS.set(d.w, d.h, 1));
    im.setMatrixAt(slot, m4.multiplyMatrices(houseM[hi], leafM));
  };
  for (const [k, ids] of sectors) {
    const hi = new THREE.Group(), lo = new THREE.Group(); const c = new THREE.Vector3();
    ids.forEach(i => c.add(new THREE.Vector3(lots[i].x, 0, lots[i].z))); c.multiplyScalar(1 / ids.length);
    for (const key of ['wall', 'roof', 'wood', 'paper', 'stone']) {
      const im = new THREE.InstancedMesh(proto.geo[key], mats[key], ids.length);
      ids.forEach((h, s) => im.setMatrixAt(s, houseM[h])); im.castShadow = key !== 'paper'; im.receiveShadow = true; im.computeBoundingSphere(); hi.add(im);
    }
    const dm = new THREE.InstancedMesh(proto.leaf, mats.door, ids.length * ND); dm.castShadow = true;
    ids.forEach((h, s) => { for (let d = 0; d < ND; d++) setDoor(dm, s * ND + d, h, d); });
    dm.computeBoundingSphere(); dm.userData.ids = ids; hi.add(dm); doorMeshes.push(dm);
    const lb = new THREE.InstancedMesh(loBody, mats.loBody, ids.length), lr = new THREE.InstancedMesh(loRoof, mats.loRoof, ids.length);
    ids.forEach((h, s) => { lb.setMatrixAt(s, houseM[h]); lr.setMatrixAt(s, houseM[h]); const v = 0.85 + lots[h].tint * 0.3; lb.setColorAt(s, new THREE.Color(v, v, v)); lr.setColorAt(s, new THREE.Color(v, v, v)); });
    lb.castShadow = lr.castShadow = true; lb.receiveShadow = lr.receiveShadow = true; lb.computeBoundingSphere(); lr.computeBoundingSphere(); lo.add(lb, lr);
    hi.visible = false; scene.add(hi, lo); list.push({ hi, lo, c, dm, ids });
  }
  const slotOf = new Map(); list.forEach(s => s.ids.forEach((h, i) => slotOf.set(h, [s.dm, i])));

  // —— 碰撞：按 24 米网格查附近的院子 ——
  const grid = new Map(); const gk = (x, z) => Math.round(x / 24) + ',' + Math.round(z / 26);
  lots.forEach((l, i) => { const k = gk(l.x, l.z); if (!grid.has(k)) grid.set(k, []); grid.get(k).push(i); });
  const near = (x, z) => { const out = []; const gx = Math.round(x / 24), gz = Math.round(z / 26); for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) { const v = grid.get((gx + a) + ',' + (gz + b)); if (v) out.push(...v); } return out; };
  const toLocal = (i, x, z) => { const l = lots[i], dx = x - l.x, dz = z - l.z, cs = Math.cos(l.rot), sn = Math.sin(l.rot); return [dx * cs + dz * sn, -dx * sn + dz * cs]; };
  const hitRect = (r, x, z, rad) => x > r[0] - rad && x < r[2] + rad && z > r[1] - rad && z < r[3] + rad;
  const animating = new Set();
  const api = {
    proto, lots, mats, list, doorMeshes, count: lots.length, open, target, ND,
    blocked(x, z, rad = 0.3) {
      for (const i of near(x, z)) {
        const [lx, lz] = toLocal(i, x, z); if (lx < LOT.x0 - 1 || lx > LOT.x1 + 1 || lz < LOT.z0 - 1 || lz > LOT.z1 + 1) continue;
        for (const r of proto.walls) if (hitRect(r, lx, lz, rad)) return true;
        for (let d = 0; d < ND; d++) { const D = proto.doors[d]; if (D.rect && open[i * ND + D.group] < 0.7 && hitRect(D.rect, lx, lz, rad)) return true; }
      }
      return false;
    },
    // 离 (x,z) 最近、在 maxDist 以内的门：返回 {house, door, dist}
    nearestDoor(x, z, maxDist = 2.4) {
      let best = null;
      for (const i of near(x, z)) { const [lx, lz] = toLocal(i, x, z); for (let d = 0; d < ND; d++) { const D = proto.doors[d]; if (!D.rect) continue; const cx = (D.rect[0] + D.rect[2]) / 2, cz = (D.rect[1] + D.rect[3]) / 2, dist = Math.hypot(lx - cx, lz - cz); if (dist < maxDist && (!best || dist < best.dist)) best = { house: i, door: d, dist, open: target[i * ND + d] === 1 }; } }
      return best;
    },
    toggle(house, door) { const g = proto.doors[door].group; for (let d = 0; d < ND; d++) if (proto.doors[d].group === g) { const k = house * ND + d; target[k] = target[k] ? 0 : 1; animating.add(k); } return target[house * ND + g] === 1; },
    pick(mesh, instanceId) { const ids = mesh.userData.ids; return { house: ids[Math.floor(instanceId / ND)], door: instanceId % ND }; },
    update(dt, cam) {
      let moved = false;
      for (const k of animating) {
        const t = target[k], v = open[k] + Math.sign(t - open[k]) * dt * 2.6; open[k] = Math.max(0, Math.min(1, v));
        const h = Math.floor(k / ND), d = k % ND, [dm, slot] = slotOf.get(h); setDoor(dm, slot * ND + d, h, d); dm.instanceMatrix.needsUpdate = true; moved = true;
        if (open[k] === t) animating.delete(k);
      }
      for (const s of list) { const near = Math.hypot(cam.x - s.c.x, cam.z - s.c.z) < 230 && cam.y < 260; if (s.hi.visible !== near) { s.hi.visible = near; s.lo.visible = !near; moved = true; } }
      return moved;
    },
  };
  return api;
}
