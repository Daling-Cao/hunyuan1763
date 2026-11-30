import * as THREE from 'three';
import { loadPeople, spawn, VARIANTS } from './people.js';
import { bubbleTexture } from './npcs.js';

// 掏粪的（粪夫）和粪车
// ---------------------------------------------------------------
// 旧时城里没有下水道，家家院角一个旱厕（茅厕），屋里夜里用尿盆、夜壶。粪是值钱的肥料：
// 掏粪的推着粪车走街串巷，挨家敲门，挑着两只粪桶进院，用长柄粪勺把茅坑掏干净，挑出来倒进车上的大粪桶，
// 车满了拉出城，晒成粪干卖给种地的人。北京清末到民国有「粪夫」「粪道」（哪条胡同归谁掏，可以买卖）的记载；
// 浑源没查到专门的记载，这里按北方城市的一般做法示意。
//
// 做法：从街坊规划的东西小巷（plan.alleys）里挑几条院门多的巷子，每条一辆粪车。
// 一家一家：拉车到门口 → 放下车、挑起空桶 → 敲门（「掏茅子的来啦！」）→ 院门开着就进院（精模的院门会真的推开）
// → 在院里待一阵 → 挑着满桶出来 → 倒进车上的大桶 → 关上院门 → 拉到下一家。巷子走到头，掉头拉出去，歇一会儿再来。
// 人物素材同 npcs.js（Quaternius，CC0）；人物没加载出来时先用一个简单的小人代替。
// ---------------------------------------------------------------

const rnd = (a, b) => a + Math.random() * (b - a);
const pick = a => a[Math.floor(Math.random() * a.length)];
const KNOCK = ['掏茅子的来啦！', '掏粪的来了——开门嘞！', '大娘，掏茅子！', '掏茅房的，开开门！'];
const INSIDE = ['好嘞，这就掏', '这茅坑又满了', '您忙您的'];
const POUR = ['又是一挑', '这家的粪肥实', '倒进去喽'];
const CHAT = ['俺们这行叫「掏茅子的」，一条巷子归一家掏，别人不能抢。', '这车满了拉出城，晒成粪干，卖给庄户人上地。', '天不亮就出来了，赶在人家做早饭前掏完。', '粪是好东西，庄稼一枝花，全靠粪当家！'];
export const FENCHE_NOTE = '旧时城里没有下水道，各家院角是露天旱厕，夜里用尿盆、夜壶，早上倒进茅坑。掏粪的（北方俗称「掏茅子的」「粪夫」）推着粪车走街串巷，挨家敲门，挑着粪桶进院，用长柄粪勺掏干净，倒进车上的大桶；车满了拉出城，晒成粪干卖给农户做肥料。北京清末到民国有「粪夫」「粪道」（哪条胡同归谁掏，可以世袭、买卖）的记载；浑源未查到专门记载，此处按北方城市的一般做法示意，人物衣着、路线均为推定。';

const mats = {};
const mat = (c, r = 0.9) => mats[c] || (mats[c] = new THREE.MeshStandardMaterial({ color: c, roughness: r }));
const box = (w, h, d, c, x, y, z) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat(c)); m.position.set(x, y, z); m.castShadow = true; return m; };
const cyl = (r, h, c, x, y, z, seg = 14, r2 = r) => { const m = new THREE.Mesh(new THREE.CylinderGeometry(r, r2, h, seg), mat(c)); m.position.set(x, y, z); m.castShadow = true; return m; };
const WOOD = '#6e5236', DARK = '#3d2e20', IRON = '#2c2a28', MUCK = '#3b3020';

// 粪桶（挑的那种）：木桶、两道铁箍、提梁
function bucket(full) {
  const g = new THREE.Group();
  g.add(cyl(0.2, 0.42, WOOD, 0, 0.21, 0, 12, 0.17));
  for (const y of [0.08, 0.34]) g.add(cyl(0.205, 0.03, IRON, 0, y, 0, 12));
  const top = cyl(0.19, 0.01, MUCK, 0, 0.36, 0, 12); top.visible = !!full; top.name = 'muck'; g.add(top);
  for (const s of [-1, 1]) g.add(box(0.02, 0.4, 0.02, DARK, s * 0.2, 0.55, 0));
  g.add(box(0.42, 0.02, 0.02, DARK, 0, 0.75, 0));
  return g;
}
// 粪车：人站在车辕当中往前拉（本地原点在人脚下，人朝 +z），后面两个大木轮，车上横放一只大粪桶
function buildCart() {
  const g = new THREE.Group(); g.name = '粪车';
  const body = new THREE.Group(); body.position.z = -1.55; g.add(body);
  const wheels = [];
  for (const s of [-1, 1]) {
    const w = new THREE.Group(); w.position.set(s * 0.62, 0.48, 0);
    const rim = new THREE.Mesh(new THREE.TorusGeometry(0.46, 0.04, 6, 18), mat(DARK)); rim.rotation.y = Math.PI / 2; w.add(rim);
    for (let k = 0; k < 4; k++) { const sp = box(0.04, 0.9, 0.04, WOOD, 0, 0, 0); sp.rotation.x = k * Math.PI / 4; w.add(sp); }
    body.add(w); wheels.push(w);
  }
  body.add(cyl(0.04, 1.36, IRON, 0, 0.48, 0, 6).rotateZ(Math.PI / 2));
  body.add(box(0.95, 0.06, 1.5, WOOD, 0, 0.6, 0.1));   // 车板
  for (const s of [-1, 1]) { const sh = box(0.07, 0.07, 2.6, WOOD, s * 0.36, 0.72, 1.05); sh.rotation.x = -0.1; body.add(sh); }   // 车辕，前头到人手边
  // 大粪桶：横放的木桶，几道铁箍，顶上一个方口带盖
  const tank = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.42, 1.25, 16), mat(WOOD)); tank.rotation.x = Math.PI / 2; tank.position.set(0, 1.08, 0.05); tank.castShadow = true; body.add(tank);
  for (const z of [-0.5, -0.1, 0.3, 0.6]) { const h = new THREE.Mesh(new THREE.CylinderGeometry(0.43, 0.43, 0.04, 16), mat(IRON)); h.rotation.x = Math.PI / 2; h.position.set(0, 1.08, z); body.add(h); }
  body.add(box(0.36, 0.06, 0.36, DARK, 0, 1.52, 0.05));   // 桶口盖
  body.add(box(0.06, 0.06, 0.4, IRON, 0, 1.57, 0.05));
  // 长柄粪勺搁在车上
  const ladle = new THREE.Group(); ladle.add(cyl(0.025, 2.0, '#8a6a46', 0, 0, 0, 6)); ladle.add(cyl(0.12, 0.16, WOOD, 0, -1.02, 0.06, 10));
  ladle.rotation.x = Math.PI / 2 - 0.12; ladle.position.set(0.5, 1.2, -0.1); body.add(ladle);
  // 放空桶、扁担的位置（车尾）
  const rest = new THREE.Group(); rest.position.set(0, 0.63, -0.75); body.add(rest);
  return { g, wheels, rest };
}
// 扁担挑子：两只桶，扁担搭在右肩上（人朝 +z，扁担前后方向）
function buildPole() {
  const g = new THREE.Group(); g.name = '扁担粪桶';
  g.add(box(0.06, 0.04, 1.8, DARK, 0, 0, 0));
  const bs = [];
  for (const z of [-0.8, 0.8]) { for (const x of [-0.1, 0.1]) g.add(box(0.01, 0.42, 0.01, '#3a3028', x, -0.21, z)); const b = bucket(false); b.position.set(0, -1.17, z); g.add(b); bs.push(b); }
  return { g, bs };
}
// 人物没加载出来时的替身小人：深蓝短褂、黑裤、草帽
function fallbackMan() {
  const g = new THREE.Group(); g.name = '替身';
  for (const s of [-1, 1]) g.add(box(0.13, 0.8, 0.15, '#2a2a2a', s * 0.1, 0.4, 0));
  g.add(box(0.42, 0.62, 0.24, '#2e3f5c', 0, 1.1, 0));
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.12, 10, 8), mat('#c9a17a')); head.position.set(0, 1.55, 0); g.add(head);
  g.add(cyl(0.24, 0.05, '#b89a5a', 0, 1.66, 0, 12));
  return g;
}

export function buildFenche(scene, houses, { count = 6 } = {}) {
  const root = new THREE.Group(); root.name = '掏粪的（示意）'; scene.add(root);
  const P = houses.protos, lots = houses.lots;
  // —— 每种院子的院门：离院子外沿最近的那扇落地门（本地坐标、往外的方向）——
  const gateCache = {};
  function gateOf(key) {
    if (key in gateCache) return gateCache[key];
    const pr = P[key], b = pr.box; let best = null, bd = 1e9;
    pr.doors.forEach((D, i) => {
      if (!D.center || D.center[1] > 2.2) return; const [x, , z] = D.center;
      for (const [d, nx, nz] of [[x - b.x0, -1, 0], [b.x1 - x, 1, 0], [z - b.z0, 0, -1], [b.z1 - z, 0, 1]]) if (d < bd) { bd = d; best = { i, x, z, nx, nz }; }
    });
    return (gateCache[key] = bd < 2.5 ? best : null);
  }
  const toW = (l, x, z) => [l.x + x * l.c + z * l.s, l.z - x * l.s + z * l.c];
  // —— 每条小巷：门开在这条巷子里的院子 ——
  const routes = [];
  for (const a of houses.plan.alleys) {
    const stops = [];
    for (const l of lots) {
      if (l.key.startsWith('s_') || !P[l.key]) continue;
      const gt = gateOf(l.key); if (!gt) continue;
      const [gx, gz] = toW(l, gt.x, gt.z), n = [gt.nx * l.c + gt.nz * l.s, -gt.nx * l.s + gt.nz * l.c];
      if (gx < a.x0 + 1.5 || gx > a.x1 - 1.5 || Math.abs(gz - a.z) > a.width / 2 + 2.2 || n[1] * (a.z - gz) <= 0 || Math.abs(n[1]) < 0.7) continue;
      stops.push({ l, door: gt.i, gx, gz, n });
    }
    if (stops.length >= 3) { stops.sort((p, q) => p.gx - q.gx); routes.push({ a, stops }); }
  }
  routes.sort((p, q) => q.stops.length - p.stops.length);
  const chosen = [];
  for (const r of routes) { const c = [(r.a.x0 + r.a.x1) / 2, r.a.z]; if (chosen.every(o => Math.hypot(o.c[0] - c[0], o.c[1] - c[1]) > 140)) { chosen.push({ ...r, c }); if (chosen.length >= count) break; } }

  // —— 车和人 ——
  const carts = chosen.map((r, k) => {
    const cart = buildCart(); root.add(cart.g);
    const man = new THREE.Group(); man.name = '掏粪的'; root.add(man);
    const fb = fallbackMan(); man.add(fb);
    const pole = buildPole(); pole.g.position.set(0.22, 1.42, 0); pole.g.visible = false; man.add(pole.g);
    const restPole = { g: new THREE.Group() }; for (const x of [-0.24, 0.24]) { const b = bucket(false); b.position.set(x, 0, 0); restPole.g.add(b); } { const bar = box(1.8, 0.04, 0.06, DARK, 0, 0.78, 0); restPole.g.add(bar); } cart.rest.add(restPole.g);   // 车尾：两只空桶、扁担横搁在桶梁上
    const dir = k % 2 ? -1 : 1, list = dir > 0 ? r.stops : r.stops.slice().reverse();
    const c = {
      r, cart, man, fb, pole, restPole, body: null, anim: '', dir, list, i: 0, state: 'pull', t: 0, roll: 0, yaw: dir > 0 ? Math.PI / 2 : -Math.PI / 2,
      pos: new THREE.Vector3(dir > 0 ? r.a.x0 + 2 : r.a.x1 - 2, 0.16, r.a.z), target: null, bubble: null, until: 0, opened: false, idx: k,
    };
    // 从巷子里随便哪一家开始，免得几辆车步调一样
    c.i = Math.floor(Math.random() * Math.max(1, list.length - 1));
    const s0 = list[c.i]; c.pos.x = s0.gx - dir * 6; c.cart.g.position.copy(c.pos);
    return c;
  });

  let elapsed = 0;
  function say(c, text, dur = 2.6) {
    if (!c.bubble) { c.bubble = new THREE.Sprite(new THREE.SpriteMaterial({ transparent: true, depthWrite: false, toneMapped: false, fog: false })); c.bubble.renderOrder = 10; c.bubble.position.y = 2.3; c.man.add(c.bubble); }
    const b = bubbleTexture(text); c.bubble.material.map = b.t; c.bubble.material.needsUpdate = true; c.bubble.scale.set(0.58 * b.aspect, 0.58, 1); c.until = elapsed + dur; c.bubble.visible = true;
  }
  const doorOpen = (l, i) => !!(l.door && l.door.target[i]);
  function setDoor(c, s, open) {   // 精模在场的院子：院门真的推开 / 关上
    if (houses.inspected === s.l) return;
    if (doorOpen(s.l, s.door) !== open) { houses.toggle(s.l.i, s.door); if (open) c.opened = true; }
  }
  // 朝 (tx, tz) 走；返回是否到了
  function walkTo(o, pos, tx, tz, sp, dt, turn = true) {
    const dx = tx - pos.x, dz = tz - pos.z, d = Math.hypot(dx, dz);
    if (d < 0.05) return true;
    const st = Math.min(d, sp * dt); pos.x += dx / d * st; pos.z += dz / d * st;
    if (turn) o.yaw = Math.atan2(dx, dz);
    o.moved = st / Math.max(dt, 1e-4); return d - st < 0.05;
  }
  const carryPole = (c, on) => { c.pole.g.visible = on; c.restPole.g.visible = !on; };
  const fillPole = (c, full) => { for (const b of c.pole.bs) b.getObjectByName('muck').visible = full; };
  function update(dt, camPos) {
    elapsed += dt;
    for (const c of carts) {
      c.moved = 0; c.manMoved = 0; const manPos = c.mp || (c.mp = new THREE.Vector3());
      const s = c.list[c.i], laneZ = c.r.a.z + Math.sign(s ? s.gz - c.r.a.z : 1) * Math.max(0, Math.min(0.9, c.r.a.width / 2 - 0.9));
      if (c.state === 'pull') {   // 拉着车到下一家门口（车停在门旁边一点，不挡门）
        const tx = s.gx - c.dir * 1.6;
        const arrived = walkTo(c, c.pos, tx, laneZ, 0.85, dt);
        c.roll += c.moved * dt;
        if (arrived) { c.state = 'knock'; c.t = 0; c.yaw = c.dir > 0 ? Math.PI / 2 : -Math.PI / 2; carryPole(c, true); manPos.copy(c.pos); }
        else manPos.copy(c.pos);
      } else if (c.state === 'knock') {   // 挑起空桶走到门口，敲门
        const kx = s.gx + s.n[0] * 0.75, kz = s.gz + s.n[1] * 0.75;
        if (c.t === 0) { const m = { yaw: c.manYaw }; if (walkTo(m, manPos, kx, kz, 1.0, dt)) { c.t = 0.001; say(c, '咚咚咚——' + pick(KNOCK), 2.8); } c.manYaw = m.yaw; c.manMoved = m.moved || 0; }
        else { c.manYaw = Math.atan2(-s.n[0], -s.n[1]); c.t += dt; if (c.t > 1.6) setDoor(c, s, true); if (c.t > 3.2) { c.state = 'enter'; c.t = 0; if (Math.random() < 0.5) say(c, pick(INSIDE), 2); } }
      } else if (c.state === 'enter') {   // 进院（进门几步就看不见了）
        const ix = s.gx - s.n[0] * 2.6, iz = s.gz - s.n[1] * 2.6; const m = { yaw: c.manYaw };
        if (walkTo(m, manPos, ix, iz, 0.9, dt)) { c.state = 'inside'; c.t = rnd(7, 11); c.man.visible = false; }
        c.manYaw = m.yaw; c.manMoved = m.moved || 0;
      } else if (c.state === 'inside') {   // 在院里掏茅坑
        c.t -= dt; if (c.t < 0) { c.state = 'out'; c.man.visible = true; fillPole(c, true); }
      } else if (c.state === 'out') {   // 挑着满桶出来，走到车边
        const ox = c.pos.x - c.dir * 1.0, oz = c.pos.z + (s.gz > c.r.a.z ? 1 : -1) * 0.75; const m = { yaw: c.manYaw };
        const kx = s.gx + s.n[0] * 0.9, kz = s.gz + s.n[1] * 0.9;
        if (!c.passed) { if (walkTo(m, manPos, kx, kz, 0.8, dt)) { c.passed = true; setDoor(c, s, false); } }
        else if (walkTo(m, manPos, ox, oz, 0.8, dt)) { c.state = 'pour'; c.t = 0; c.passed = false; say(c, pick(POUR), 2); }
        c.manYaw = m.yaw; c.manMoved = m.moved || 0;
      } else if (c.state === 'pour') {   // 倒进车上的大桶：两只桶一前一后倾一下
        c.manYaw = Math.atan2(c.pos.x - c.dir * 1.55 - manPos.x, c.pos.z - manPos.z); c.t += dt;
        const k = Math.sin(Math.min(1, c.t / 2.4) * Math.PI); c.pole.bs[0].rotation.x = k * 1.1; c.pole.bs[1].rotation.x = -k * 1.1;
        if (c.t > 1.4) fillPole(c, false);
        if (c.t > 2.6) { c.pole.bs.forEach(b => b.rotation.x = 0); c.state = 'back'; }
      } else if (c.state === 'back') {   // 回到车辕当中，放下扁担，拉车走
        const m = { yaw: c.manYaw }; if (walkTo(m, manPos, c.pos.x, c.pos.z, 1.0, dt)) {
          carryPole(c, false); c.i++;
          if (c.i >= c.list.length) { c.state = 'leave'; say(c, '这条巷子掏完了，拉出城去喽！', 3); }
          else c.state = 'pull';
        }
        c.manYaw = m.yaw; c.manMoved = m.moved || 0;
      } else if (c.state === 'leave') {   // 拉到巷子头，歇一会儿掉头再来
        const ex = c.dir > 0 ? c.r.a.x1 - 1.5 : c.r.a.x0 + 1.5;
        if (walkTo(c, c.pos, ex, c.r.a.z, 0.85, dt)) { c.state = 'rest'; c.t = rnd(25, 45); }
        c.roll += c.moved * dt; manPos.copy(c.pos);
      } else if (c.state === 'rest') {
        c.t -= dt; if (c.t < 0) { c.dir = -c.dir; c.list = c.list.slice().reverse(); c.i = 0; c.state = 'pull'; }
      }
      // 摆位置
      c.cart.g.position.copy(c.pos); c.cart.g.rotation.y = c.yaw;
      for (const w of c.cart.wheels) w.rotation.x = c.roll / 0.46;
      const pulling = c.state === 'pull' || c.state === 'leave' || c.state === 'rest';
      if (pulling) { c.man.position.copy(c.pos); c.man.rotation.y = c.yaw; }
      else { c.man.position.copy(manPos); c.man.rotation.y = c.manYaw ?? c.yaw; }
      if (c.bubble && elapsed > c.until) c.bubble.visible = false;
      // 远了不画、不放动画
      const d2 = camPos ? camPos.distanceToSquared(c.pos) : 0, vis = d2 < 230 * 230;
      c.cart.g.visible = vis; if (c.state !== 'inside') c.man.visible = vis;
      if (c.body && vis) {
        const mv = pulling ? c.moved > 0.1 : c.manMoved > 0.1;
        const want = mv ? (pulling ? 'Walk_Carry' : 'Walk') : (pulling ? 'Walk_Carry' : 'Idle');
        if (want !== c.anim) { c.anim = want; c.body.play(want, 0.3); }
        c.body.mixer.timeScale = mv ? 0.9 : (pulling ? 0.0001 : 1);
        c.body.mixer.update(dt);
      }
    }
  }

  loadPeople().then(L => {
    for (const c of carts) {
      c.body = spawn(L, VARIANTS[(c.idx * 5 + 2) % VARIANTS.length], 3 + c.idx); c.man.add(c.body.object); c.man.remove(c.fb);
    }
  }).catch(e => console.warn('掏粪的人物没有加载：', e.message));

  return {
    root, carts, update,
    // 挡路：车身和人各算一个圆
    blocks(from, nx, nz) {
      for (const c of carts) {
        const s = Math.sin(c.yaw), co = Math.cos(c.yaw);
        const pts = [[c.pos.x - s * 1.55, c.pos.z - co * 1.55, 0.85]];
        if (c.man.visible) pts.push([c.man.position.x, c.man.position.z, 0.34]);
        for (const [x, z, r] of pts) { const d = Math.hypot(nx - x, nz - z); if (d < r + 0.3 && d < Math.hypot(from.x - x, from.z - z)) return true; }
      }
      return false;
    },
    nearest(pos, r = 2.6) { let b = null, bd = r; for (const c of carts) { if (!c.man.visible) continue; const d = c.man.position.distanceTo(pos); if (d < bd) { bd = d; b = c; } } return b; },
    chat(c) { say(c, pick(CHAT), 4); },
    near(from) { let b = carts[0], bd = 1e9; for (const c of carts) { const d = c.pos.distanceTo(from); if (d < bd) { bd = d; b = c; } } return b; },
    fromObject(o) { for (let p = o; p; p = p.parent) for (const c of carts) if (p === c.cart.g || p === c.man) return c; return null; },
  };
}
