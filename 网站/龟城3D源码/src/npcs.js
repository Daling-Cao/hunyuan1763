import * as THREE from 'three';
import { W, MAIN_ST } from './city.js';
import { loadPeople, spawn, spawnAnimal, VARIANTS } from './people.js';
import { carried, shoulderPole, barrow, cart } from './streetProps.js';
import { sweptPersonHit } from './peopleCollision.js';

// 街上的人（像游戏里的 NPC）
// ---------------------------------------------------------------
// 人物是现成的免费素材（Quaternius，CC0，见 people.js），按清代城里人重新上色。
//
// · 路网：大街、各条小巷（city.js 的 streets）连成一张网，西关街单独一张。
//   行人在网上随便逛：走到路口随机拐弯，靠自己那一侧走（相向的人自然分开），偶尔停下来四处看看。
// · 避让：每个人看身边 1.6 米内的人，往旁边让；正面相遇都往自己右手边偏。真被挡住就换个角度试，
//   挡久了换一侧走，再久就掉头 —— 不会几个人顶在一起卡死。主角也算一个「人」，他们会绕开你。
// · 店铺：掌柜站在铺子门口吆喝；路过的人有时走到摊前，和掌柜一问一答（头顶冒对话气泡）。
//   两个闲逛的人碰上了，也会停下来聊两句。
// · 走到 NPC 跟前按 E，他会转过来跟你打招呼。
// · 热闹：小孩跑来跑去、蹦跳；脚夫抱着麻袋木箱；挑夫挑扁担；有人推独轮车；大街上有人牵着马车、驴车走。
//   每种人用几个圆（a.circ：[离身体中心往前多远, 半径]）表示占的地方，车子长，就用一串圆。
// 对话内容、吆喝都是示意，不是史料。
// ---------------------------------------------------------------

const R = 0.34;                 // 人的半径（米）
const NEAR = 1.6;               // 开始让路的距离
const rnd = (a, b) => a + Math.random() * (b - a);
const pick = arr => arr[Math.floor(Math.random() * arr.length)];

const CRIES = {
  食肆: ['浑源凉粉，来一碗！', '刚出锅的油糕！', '进来坐坐，歇歇脚'],
  面食铺: ['莜面栲栳栳，热乎的！', '刀削面，现削现煮！'],
  茶食铺: ['点心果子，新做的！', '进来喝碗茶吧'],
  布铺: ['上好的细布，扯几尺？', '新到的花布！'],
  杂货铺: ['针头线脑，样样都有', '看看吧，便宜嘞'],
  油盐铺: ['胡麻油，新榨的！', '盐、醋、酱都有'],
  米粮铺: ['新下来的小米！', '黄米、莜麦，管够'],
  粮铺: ['新下来的小米！', '谷子、豆子都有'],
  酒铺: ['浑源老酒，香！', '打二两尝尝？'],
  铁器铺: ['镰刀锄头，结实耐用！', '修锅补铁咯！'],
  鞋铺: ['千层底布鞋！', '试试，合脚不要钱'],
  客店: ['住店吗？干净炕！', '客官里边请！'],
  木作铺: ['桌椅板凳，都能做', '上好的榆木！'],
  _: ['客官，看看吧！', '走过路过，进来瞧瞧'],
};
const cryOf = kind => CRIES[kind] || CRIES[Object.keys(CRIES).find(k => kind && kind.includes(k.replace('铺', ''))) || '_'];
const DEALS = [
  [['这个怎么卖？', 0], ['三文钱一个。', 1], ['来两个。', 0], ['好嘞，您拿好！', 1]],
  [['掌柜的，便宜点吧？', 0], ['小本生意，给您少一文。', 1], ['行，就它了。', 0]],
  [['掌柜的，生意好啊！', 0], ['托您的福！', 1], ['改天再来。', 0], ['慢走啊！', 1]],
  [['有新货吗？', 0], ['刚从大同进的。', 1], ['我看看……', 0]],
  [['给我包上一斤。', 0], ['好嘞，称足了！', 1]],
];
const CHATS = [
  [['吃了没？', 0], ['刚吃过，你呢？', 1], ['也吃了。', 0]],
  [['今儿天不错啊。', 0], ['是啊，出来转转。', 1]],
  [['上哪儿去？', 0], ['上街买点东西。', 1]],
  [['听说城隍庙要唱戏了！', 0], ['真的？那得去看看。', 1]],
  [['过两天去恒山上香不？', 0], ['去！一块儿走。', 1]],
  [['好久不见！', 0], ['家里都好吧？', 1], ['都好，都好。', 0]],
];
const OUCH = ['哎哟！', '你推我干嘛！', '没长眼啊！', '干什么呀！', '哎呀，摔死我了'];
const HURT = ['救命啊！', '好汉饶命！', '快跑啊！', '别砍我！'];
const SCARED = ['快跑啊！', '有人动刀了！', '妈呀！'];
const KID = ['来追我呀！', '嘻嘻，追不上！', '等等我！', '我先到的！', '快跑！', '哈哈哈！'];
const GREET = ['您好！', '吃了吗您？', '头回来浑源吧？', '这位客官，面生啊。', '城里的凉粉好吃，尝尝去！', '鼓楼那边热闹！', '慢慢逛啊。'];

// —— 对话气泡：画在小画布上的贴图，同一句话只画一次 ——
const bubbleTex = new Map();
export function bubbleTexture(text) {
  if (bubbleTex.has(text)) return bubbleTex.get(text);
  const c = document.createElement('canvas'), x = c.getContext('2d'), fs = 34, font = `bold ${fs}px "Noto Serif SC","Songti SC","SimSun",serif`;
  x.font = font; const w = Math.ceil(x.measureText(text).width) + 36; c.width = w; c.height = 74; x.font = font;
  x.fillStyle = 'rgba(255,250,236,.95)'; x.strokeStyle = '#8b6b3d'; x.lineWidth = 3;
  const r = 16; x.beginPath(); x.moveTo(r, 2); x.lineTo(w - r, 2); x.quadraticCurveTo(w - 2, 2, w - 2, r); x.lineTo(w - 2, 56 - r); x.quadraticCurveTo(w - 2, 56, w - r, 56);
  x.lineTo(w / 2 + 9, 56); x.lineTo(w / 2, 72); x.lineTo(w / 2 - 9, 56); x.lineTo(r, 56); x.quadraticCurveTo(2, 56, 2, 56 - r); x.lineTo(2, r); x.quadraticCurveTo(2, 2, r, 2); x.closePath();
  x.fill(); x.stroke(); x.fillStyle = '#3a2a1a'; x.textBaseline = 'middle'; x.fillText(text, 18, 30);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  const out = { t, aspect: w / 74 }; bubbleTex.set(text, out); return out;
}

export function buildNPCs(scene, M, commerce, westStreet = null, streets = null) {
  const root = new THREE.Group(); root.name = '市井百姓（服饰与活动推定）'; scene.add(root);
  const actors = [];
  let worldBlocked = () => false, groundAt = null;

  // ===== 路网 =====
  // 节点：{ p: Vector2(x,z), y, half（可走的半宽）, nb: [邻居], line }
  function makeGraph(lines) {
    const nodes = [], ends = [];
    const add = (p, y, half, line) => { const n = { p: p.clone(), y, half, nb: [], line }; nodes.push(n); return n; };
    const link = (a, b) => { if (a !== b && !a.nb.includes(b)) { a.nb.push(b); b.nb.push(a); } };
    lines.forEach(({ pts, y, half }, li) => {
      let prev = add(pts[0], y, half, li); ends.push(prev);
      for (let i = 1; i < pts.length; i++) {   // 每段切成 ≤12 米一节，路口都能落在节点附近
        const a = pts[i - 1], b = pts[i], n = Math.max(1, Math.ceil(a.distanceTo(b) / 12));
        for (let k = 1; k <= n; k++) { const q = add(a.clone().lerp(b, k / n), y, half, li); link(prev, q); prev = q; }
      }
      ends.push(prev);
    });
    // 每条路的头尾接到最近的别的路上（路口）
    for (const e of ends) {
      let best = null, bd = 14;
      for (const n of nodes) if (n.line !== e.line) { const d = n.p.distanceTo(e.p); if (d < bd) { bd = d; best = n; } }
      if (best) link(e, best);
    }
    return nodes;
  }
  const G = {};
  G.city = { nodes: makeGraph((streets && streets.length ? streets : [MAIN_ST.map(p => W(...p))]).map((pts, i) => ({ pts, y: 0.16, half: i === 0 ? 5.0 : 2.0 }))) };
  if (westStreet) G.west = { nodes: makeGraph([{ pts: [new THREE.Vector2(-925, westStreet.center.z), new THREE.Vector2(-582, westStreet.center.z)], y: 0.15, half: 6.0 }]) };

  // ===== 人 =====
  const KINDS = {   // 速度、占地的圆、缩放
    walk: { speed: [0.85, 1.25], circ: [[0, R]] },
    kid: { speed: [2.0, 2.8], circ: [[0, 0.24]], scale: 0.64 },
    runner: { speed: [2.6, 3.2], circ: [[0, R]] },
    porter: { speed: [0.8, 1.0], circ: [[0.1, R]] },
    pole: { speed: [0.8, 1.0], circ: [[0, R], [0.85, 0.3], [-0.85, 0.3]] },
    barrow: { speed: [0.75, 0.95], circ: [[0, R], [1.05, 0.42], [1.5, 0.3]] },
    cart: { speed: [1.1, 1.4], circ: [[2.0, 0.55], [1.0, 0.65], [-0.9, 0.85], [-2.2, 0.85]] },
  };
  function person(role, kind = 'walk') {
    const g = new THREE.Group(); g.name = role === 'vendor' ? '掌柜' : { walk: '行人', kid: '小孩', runner: '跑腿的', porter: '脚夫', pole: '挑夫', barrow: '推独轮车的', cart: '大车' }[kind]; root.add(g);
    const K = KINDS[kind];
    const a = { group: g, role, kind, idx: actors.length, body: null, anim: '', yaw: 0, state: role === 'vendor' ? 'stand' : 'walk', t: 0, stuck: 0, speed: rnd(...K.speed), talk: null, bubble: null, acc: 0, cool: rnd(0, 20), circ: K.circ, roll: 0 };
    if (K.scale) g.scale.setScalar(K.scale);
    actors.push(a); return a;
  }

  // 掌柜：站在铺子门口
  function sy(x) { for (let k = 1; k < MAIN_ST.length; k++) { const a = MAIN_ST[k - 1], b = MAIN_ST[k]; if (x >= a[0] && x <= b[0]) return a[1] + (b[1] - a[1]) * (x - a[0]) / (b[0] - a[0]); } return 690; }
  const vendors = [];
  function addVendor(x, y, z, yaw, kind, graph) {
    const a = person('vendor'); a.group.position.set(x, y, z); a.yaw = yaw; a.baseY = y;
    a.kind = kind; a.graph = graph; a.home = new THREE.Vector3(x, y, z); a.homeYaw = yaw; a.cry = rnd(3, 15);
    a.spot = new THREE.Vector3(x + Math.sin(yaw) * 1.25, y, z + Math.cos(yaw) * 1.25);   // 顾客站的位置：掌柜正前方
    a.customer = null; vendors.push(a); return a;
  }
  for (const [j, s] of commerce.interiors.entries()) {
    if (j % 2) continue;
    if (s.vendor) { addVendor(s.vendor.x, 0.16, s.vendor.z, s.vendor.yaw, s.title || '', 'city'); continue; }   // 新铺子：站在门脸一侧
    const q = W(s.px, s.py), south = s.py > sy(s.px), dir = south ? -1 : 1;
    addVendor(q.x + 2.4, 0.16, q.y + dir * 5.9, south ? Math.PI : 0, s.title || '', 'city');   // 站在门边，不挡门
  }
  if (westStreet) for (const v of westStreet.vendorSpots) {
    let kind = '', bd = 1e9; for (const s of westStreet.shops) { const d = Math.hypot(s.x - v.x, s.z - v.z); if (d < bd) { bd = d; kind = s.kind; } }
    addVendor(v.x, 0.15, v.z, v.yaw, kind, 'west');
  }
  // 兵器铺、成衣铺、甲胄铺：掌柜站在柜台后面（铺子里），路人不来这儿买
  if (westStreet) for (const sh of westStreet.shops) if (sh.special && sh.group) {
    sh.group.updateWorldMatrix(true, false);
    const p = sh.group.localToWorld(new THREE.Vector3(0, 0.18, -sh.hz + 1.15));
    const v = addVendor(p.x, 0.18, p.z, sh.group.rotation.y, sh.kind, 'west'); v.inside = true; v.cry = 1e9;
  }

  // 去下一个节点时站的点：节点 + 往右手边偏一点（按路宽）
  const tmp2 = new THREE.Vector2();
  function target(a, node) {
    tmp2.copy(node.p).sub(a.from.p); const l = tmp2.length() || 1, half = Math.min(a.from.half, node.half);
    return new THREE.Vector2(node.p.x - tmp2.y / l * a.lat * half, node.p.y + tmp2.x / l * a.lat * half);
  }
  const nearestNode = (gname, x, z) => { let b = null, bd = 1e9; for (const n of G[gname].nodes) { const d = (n.p.x - x) ** 2 + (n.p.y - z) ** 2; if (d < bd) { bd = d; b = n; } } return b; };

  // 行人：撒在路网上
  const wide = n => n.half >= 5;   // 大车只走大街
  function spawnWalkers(gname, count, kind = 'walk') {
    const N = G[gname].nodes.filter(n => n.nb.length && (kind !== 'cart' || (wide(n) && n.nb.some(wide))));
    for (let i = 0; i < count; i++) {
      const a = person('walker', kind); a.graph = gname;
      a.lat = Math.random() < 0.85 ? rnd(0.35, 0.95) : rnd(0, 0.3);   // 靠自己那一侧走（0 = 路中间，1 = 路边）
      if (kind === 'cart') a.lat = rnd(0.35, 0.5);
      for (let tries = 0; tries < 40; tries++) {
        a.from = pick(N); a.to = pick(kind === 'cart' ? a.from.nb.filter(wide) : a.from.nb);
        const t = target(a, a.to), q = a.from.p.clone().lerp(t, Math.random());
        a.group.position.set(q.x, a.from.y, q.y); a.baseY = a.from.y;
        if (!actors.some(o => o !== a && o.group.position.distanceTo(a.group.position) < (kind === 'cart' || o.kind === 'cart' ? 5 : 1.4))) break;
      }
      a.yaw = Math.atan2(a.to.p.x - a.from.p.x, a.to.p.y - a.from.p.y);
    }
  }
  for (const [k, n] of [['cart', 4], ['walk', 44], ['kid', 10], ['porter', 6], ['pole', 5], ['barrow', 4], ['runner', 3]]) spawnWalkers('city', n, k);
  if (G.west) for (const [k, n] of [['cart', 2], ['walk', 14], ['kid', 4], ['porter', 3], ['pole', 2], ['barrow', 2], ['runner', 1]]) spawnWalkers('west', n, k);
  // 身上的东西（不依赖人物素材，先放上）
  for (const a of actors) {
    if (a.kind === 'porter') { const c = carried(a.idx); c.position.set(0, 0.86, 0.36); a.group.add(c); }
    else if (a.kind === 'pole') { const c = shoulderPole(a.idx); c.position.set(0.2, 1.08, 0); a.group.add(c); }
    else if (a.kind === 'barrow') { const b = barrow(a.idx); a.group.add(b.group); a.wheels = b.wheels; a.wheelR = 0.3; }
    else if (a.kind === 'cart') { const c = cart(a.idx); a.group.add(c.group); a.wheels = c.wheels; a.wheelR = 0.62; }
  }

  // ===== 空间格子：只和附近的人比较 =====
  const grid = new Map(), CELL = 4;
  const cellKey = (cx, cz) => (cx + 5000) * 100000 + cz + 5000;
  function rebuildGrid() { grid.clear(); for (const a of actors) { const p = a.group.position, k = cellKey(Math.floor(p.x / CELL), Math.floor(p.z / CELL)); let c = grid.get(k); if (!c) grid.set(k, c = []); c.push(a); } }
  function neighbours(x, z, out) {
    out.length = 0; const cx = Math.floor(x / CELL), cz = Math.floor(z / CELL);
    for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) { const c = grid.get(cellKey(cx + i, cz + j)); if (c) for (const o of c) out.push(o); }
    return out;
  }

  // ===== 对话 =====
  let elapsed = 0, playerPos = null, fleeFrom = null;
  let sayHook = null;
  function say(a, text, dur = 2.4) {
    if (sayHook) sayHook(a, text);
    if (!a.bubble) { a.bubble = new THREE.Sprite(new THREE.SpriteMaterial({ transparent: true, depthWrite: false, toneMapped: false, fog: false })); a.bubble.renderOrder = 10; a.bubble.position.y = 2.25; a.group.add(a.bubble); }
    const b = bubbleTexture(text); a.bubble.material.map = b.t; a.bubble.material.needsUpdate = true;
    a.bubble.scale.set(0.58 * b.aspect, 0.58, 1); a.bubble.userData.until = elapsed + dur; a.bubble.userData.on = true;
  }
  function startTalk(a, b, script, after) {
    const s = { a, b, script, i: 0, next: elapsed + 0.5, after };
    for (const p of [a, b]) { p.state = 'talk'; p.talk = s; p.stuck = 0; }
  }
  function endTalk(s) {
    for (const p of [s.a, s.b]) { p.talk = null; p.state = p.role === 'vendor' ? 'stand' : 'walk'; p.stuck = 0; }
    s.after && s.after();
  }
  function updateTalks() {
    for (const a of actors) {
      const s = a.talk; if (!s || s.a !== a || elapsed < s.next) continue;
      if (s.i >= s.script.length) { endTalk(s); continue; }
      const [text, who] = s.script[s.i++]; say(who ? s.b : s.a, text, 2.3); s.next = elapsed + 2.6;
    }
  }

  // ===== 走路、避让 =====
  const nb = [], v2 = new THREE.Vector2(), sep = new THREE.Vector2();
  const ANG = [0, 0.45, -0.45, 0.9, -0.9, 1.4, -1.4];
  // 占地的圆：在 (x,z)、朝 yaw 时每个圆的中心（一维数组：x, z, r, x, z, r …）
  function circlesAt(a, x, z, yaw, out) {
    out.length = 0; const s = Math.sin(yaw), c = Math.cos(yaw), k = a.group.scale.x;
    for (const [f, r] of a.circ) out.push(x + s * f * k, z + c * f * k, r * (k < 1 ? 1 : k));
    return out;
  }
  const cA = [], cB = [], cO = [];
  // 两组圆之间最小的「缝」（负数 = 重叠）
  function gap(A, Bc) { let m = 1e9; for (let i = 0; i < A.length; i += 3) for (let j = 0; j < Bc.length; j += 3) { const d = Math.hypot(A[i] - Bc[j], A[i + 1] - Bc[j + 1]) - A[i + 2] - Bc[j + 2]; if (d < m) m = d; } return m; }
  function collides(a, nx, nz, nyaw) {
    // 和别人：只拦「越挤越近」的移动，已经挨着的可以往外退
    const p = a.group.position;
    circlesAt(a, nx, nz, nyaw, cA); circlesAt(a, p.x, p.z, a.yaw, cB);
    for (const o of nb) {
      if (o === a) continue; const q = o.group.position;
      circlesAt(o, q.x, q.z, o.yaw, cO);
      const after = gap(cA, cO); if (after >= 0) continue;
      if (after < gap(cB, cO) - 1e-4) return true;
    }
    if (playerPos) { cO.length = 0; cO.push(playerPos.x, playerPos.z, 0.34); const after = gap(cA, cO); if (after < 0 && after < gap(cB, cO) - 1e-4) return true; }
    return false;
  }
  function turnTo(a, want, rate, dt) { let dy = want - a.yaw; dy = Math.atan2(Math.sin(dy), Math.cos(dy)); a.yaw += dy * Math.min(1, dt * rate); }
  function face(a, x, z, dt) { turnTo(a, Math.atan2(x - a.group.position.x, z - a.group.position.z), 5, dt); }

  function steer(a, tx, tz, dt, speedMul = 1) {
    const p = a.group.position;
    v2.set(tx - p.x, tz - p.z); const dist = v2.length(); if (dist < 1e-3) return 0; v2.divideScalar(dist);
    // 分开：身边的人往外推；前面有人就往右手边让
    sep.set(0, 0); let crowd = 0;
    const myR = a.circ[0][1], look = a.kind === 'cart' ? 2.2 : 0;   // 大车看的是车头前面
    const hx = p.x + v2.x * look, hz = p.z + v2.y * look;
    const push = (q, r) => {
      const dx = hx - q.x, dz = hz - q.z, dd = Math.hypot(dx, dz), d = dd - (r - R) - (myR - R);
      if (d > NEAR || dd < 1e-4) return;
      const w = Math.min(1, (NEAR - d) / NEAR); sep.x += dx / dd * w * 1.3; sep.y += dz / dd * w * 1.3; crowd += w;
      if (-(dx * v2.x + dz * v2.y) / dd > 0.4) { sep.x += -v2.y * w; sep.y += v2.x * w; }
    };
    const pp = { x: 0, z: 0 };
    for (const o of nb) if (o !== a) { circlesAt(o, o.group.position.x, o.group.position.z, o.yaw, cO); for (let i = 0; i < cO.length; i += 3) { pp.x = cO[i]; pp.z = cO[i + 1]; push(pp, cO[i + 2]); } }
    if (playerPos) push(playerPos, 0.34);
    v2.add(sep); if (v2.lengthSq() < 1e-6) v2.set(tx - p.x, tz - p.z); v2.normalize();
    const sp = Math.min(a.speed * speedMul * Math.max(0.4, 1 - crowd * 0.3), dist / dt);
    // 真挡住了：换几个角度试，越偏走得越慢
    for (const ang of ANG) {
      const c = Math.cos(ang), s = Math.sin(ang), dx = v2.x * c - v2.y * s, dz = v2.x * s + v2.y * c;
      const step = sp * dt * (ang ? Math.cos(ang) * 0.85 : 1), nx = p.x + dx * step, nz = p.z + dz * step;
      const want = Math.atan2(dx, dz), dyaw = Math.atan2(Math.sin(want - a.yaw), Math.cos(want - a.yaw));
      const ny = a.kind === 'cart' ? a.yaw + Math.max(-dt * 1.2, Math.min(dt * 1.2, dyaw)) : a.yaw;   // 大车慢慢拐
      if (collides(a, nx, nz, ny) || worldBlocked(p, nx, nz)) continue;
      // 脚下的高度：台基、台阶能走上去（一步最多 0.6 米，大车 0.25 米），太高就当墙绕开；不会再陷进台基里
      let gy = a.baseY ?? p.y;
      if (groundAt) { const g = groundAt(nx, nz, p.y); if (g !== null) { gy = Math.max(a.baseY ?? 0, g); if (gy - p.y > (a.kind === 'cart' ? 0.25 : 0.6)) continue; } }
      p.x = nx; p.z = nz; p.y = gy > p.y ? gy : Math.max(gy, p.y - dt * 6); if (a.kind === 'cart') a.yaw = ny; else turnTo(a, want, 8, dt);
      a.roll += step;
      return step / dt;
    }
    return 0;
  }

  // 被推倒、被砍倒：往后滑一下、躺几秒，再爬起来（摔倒动作倒着放）；被砍的爬起来就跑
  function updateDown(a, dt) {
    const p = a.group.position;
    if (a.kb && a.kb.lengthSq() > 1e-4) {
      const nx = p.x + a.kb.x * dt, nz = p.z + a.kb.y * dt;
      if (!collides(a, nx, nz, a.yaw) && !worldBlocked(p, nx, nz)) { p.x = nx; p.z = nz; }
      a.kb.multiplyScalar(Math.exp(-dt * 5));
    }
    a.t -= dt;
    if (a.t < 1.1 && !a.rising && a.body) { a.rising = true; a.body.play('Death', 0.05, 1.6, true, true); }   // 倒放 = 爬起来
    if (a.t < 0) {
      a.rising = false; a.anim = '';
      if (a.hard && a.role === 'walker') { a.state = 'flee'; a.t = 4; say(a, pick(HURT), 2); }
      else { a.state = a.role === 'vendor' ? 'stand' : 'walk'; say(a, pick(OUCH), 2.2); }
    }
    return 0;
  }
  function updateWalker(a, dt) {
    const p = a.group.position;
    if (a.cool > 0) a.cool -= dt;
    if (a.state === 'down') return updateDown(a, dt);
    if (a.state === 'flee') {   // 往离主角远的方向跑
      a.t -= dt; if (a.t < 0 || !fleeFrom) { a.state = 'walk'; a.from = nearestNode(a.graph, p.x, p.z); a.to = pick(a.from.nb) || a.from; return 0; }
      const dx = p.x - fleeFrom.x, dz = p.z - fleeFrom.z, l = Math.hypot(dx, dz) || 1;
      const sp0 = a.speed; a.speed = 2.8; const m = steer(a, p.x + dx / l * 3, p.z + dz / l * 3, dt); a.speed = sp0; a.fleeing = true; return m;
    }
    a.fleeing = false;
    if (a.state === 'pause') { a.t -= dt; turnTo(a, a.lookYaw, 3, dt); if (a.t < 0) a.state = 'walk'; return 0; }
    if (a.state === 'play') { a.t -= dt; if (a.t < 0) a.state = 'walk'; return 0; }   // 小孩原地蹦跳
    if (a.kind === 'kid' && Math.random() < dt * 0.04) say(a, pick(KID), 1.8);   // 小孩边跑边喊
    if (a.state === 'talk') { const o = a.talk.a === a ? a.talk.b : a.talk.a; face(a, o.group.position.x, o.group.position.z, dt); return 0; }
    if (a.state === 'greet') { a.t -= dt; if (playerPos) face(a, playerPos.x, playerPos.z, dt); if (a.t < 0) a.state = 'walk'; return 0; }
    let tx, tz;
    if (a.state === 'shop') { tx = a.shop.spot.x; tz = a.shop.spot.z; }
    else { const t = target(a, a.to); tx = t.x; tz = t.y; }
    const moved = steer(a, tx, tz, dt, a.state === 'shop' ? 0.9 : 1);
    const dist = Math.hypot(tx - p.x, tz - p.z);
    if (a.state === 'shop') {
      if (dist < 0.4) {   // 到摊前了：和掌柜说话
        const v = a.shop; a.shop = null;
        startTalk(a, v, pick(DEALS), () => { v.customer = null; a.cool = rnd(40, 90); a.from = nearestNode(a.graph, p.x, p.z); a.to = pick(a.from.nb) || a.from; });
        return 0;
      }
      if (moved < 0.1) { a.stuck += dt; if (a.stuck > 5) { a.shop.customer = null; a.shop = null; a.state = 'walk'; a.stuck = 0; a.cool = 30; } }
      return moved;
    }
    // 到路口（或已经走过了节点）：随机拐弯
    const ex = a.to.p.x - a.from.p.x, ez = a.to.p.y - a.from.p.y;
    if (dist < 1.2 || ((tx - p.x) * ex + (tz - p.z) * ez < 0 && dist < 4)) {
      const opts = a.to.nb.filter(n => n !== a.from && (a.kind !== 'cart' || wide(n)));
      const back = a.from; a.from = a.to; a.to = opts.length ? pick(opts) : back;   // 死胡同就掉头
      const r = Math.random();
      if (a.kind === 'kid') { if (r < 0.25) { a.state = 'play'; a.t = rnd(2, 4.5); } }
      else if (a.kind !== 'walk') { if (r < 0.05 && a.kind !== 'cart') { a.state = 'pause'; a.t = rnd(1.5, 4); a.lookYaw = a.yaw + rnd(-1, 1); } }
      else if (r < 0.07) { a.state = 'pause'; a.t = rnd(1.5, 5); a.lookYaw = a.yaw + rnd(-2, 2); }
      else if (r < 0.3 && !(a.cool > 0)) {   // 附近有空着的掌柜，就过去看看
        const v = vendors.find(v => v.graph === a.graph && !v.inside && !v.customer && !v.talk && v.spot.distanceToSquared(p) < 28 * 28);
        if (v) { v.customer = a; a.shop = v; a.state = 'shop'; a.stuck = 0; }
      }
    }
    // 挡住了：先换一侧走，再掉头；绝不一直顶着
    if (moved < 0.15) a.stuck += dt; else a.stuck = Math.max(0, a.stuck - dt * 2);
    if (a.stuck > 1.0 && !a.relat) { a.lat = -a.lat * rnd(0.4, 1); a.relat = true; }
    if (a.stuck > (a.kind === 'cart' ? 6 : 2.5)) { const f = a.from; a.from = a.to; a.to = f; a.stuck = 0; a.relat = false; }
    if (a.stuck === 0) a.relat = false;
    return moved;
  }

  function updateVendor(a, dt) {
    // 掌柜站的地方有台基（铺子门口的石台）：第一次在步行里算到时，把人放到台面上
    if (groundAt && !a.gfix) { const g = groundAt(a.home.x, a.home.z, a.baseY); if (g !== null) { const y = Math.max(a.baseY, g); if (y - a.baseY < 1) { a.home.y = y; a.spot.y = y; if (a.state !== 'down') a.group.position.y = y; } } a.gfix = true; }
    if (a.state === 'down') { updateDown(a, dt); if (a.state === 'stand') { a.group.position.copy(a.home); } return; }
    if (a.state === 'talk') { const o = a.talk.a === a ? a.talk.b : a.talk.a; face(a, o.group.position.x, o.group.position.z, dt); return; }
    if (a.state === 'greet') { a.t -= dt; if (playerPos) face(a, playerPos.x, playerPos.z, dt); if (a.t < 0) a.state = 'stand'; return; }
    turnTo(a, a.homeYaw, 3, dt);
    if ((a.cry -= dt) < 0) { a.cry = rnd(9, 22); if (!a.customer) say(a, pick(cryOf(a.kind)), 2.6); }
  }

  // 两个闲逛的人碰上了，偶尔停下聊两句
  let chatCheck = 0;
  function maybeChat() {
    for (const a of actors) {
      if (a.role !== 'walker' || a.kind !== 'walk' || a.state !== 'walk' || a.cool > 0 || Math.random() > 0.05) continue;
      const p = a.group.position; neighbours(p.x, p.z, nb);
      const b = nb.find(o => o !== a && o.role === 'walker' && o.kind === 'walk' && o.state === 'walk' && !(o.cool > 0) && o.group.position.distanceTo(p) < 2.4);
      if (b) { startTalk(a, b, pick(CHATS), () => { a.cool = b.cool = rnd(40, 80); }); return; }
    }
  }

  // 说话时：右手抬起来、小臂往上弯（像在比划），说完慢慢放下。头不动，保持平视。
  // 只在动画刚算完的那一帧叠上去（动画每帧都会重写骨骼），所以不会越转越多。
  const bonesOf = a => a._bones || (a._bones = (() => { const o = {}; a.body.object.traverse(b => { if (b.isBone) o[b.name] = b; }); return o; })());
  const AX = new THREE.Vector3(0, 0, 1), qU = new THREE.Quaternion(), qL = new THREE.Quaternion();
  // 注意：素材的站立动作里有的骨骼没有关键帧，动画不会每帧重写它们，所以上一帧叠的角度要先撤掉再叠新的，
  // 否则会越叠越多（之前胳膊疯狂转圈就是这个原因）。
  function ungesture(a) {
    if (!a._ga) return; const B = bonesOf(a);
    B.UpperArmR.quaternion.multiply(qU.setFromAxisAngle(AX, -a._ga[0]));
    B.LowerArmR.quaternion.multiply(qL.setFromAxisAngle(AX, -a._ga[1]));
    a._ga = null;
  }
  function gesture(a, dt) {
    const talking = a.bubble && a.bubble.userData.on;
    a.gw = (a.gw || 0) + ((talking ? 1 : 0) - (a.gw || 0)) * Math.min(1, dt * 5);
    if (a.gw < 0.01) return;
    const B = bonesOf(a); if (!B.UpperArmR || !B.LowerArmR) return;
    a._ga = [0.65 * a.gw, 0.85 * a.gw];
    B.UpperArmR.quaternion.multiply(qU.setFromAxisAngle(AX, a._ga[0]));
    B.LowerArmR.quaternion.multiply(qL.setFromAxisAngle(AX, a._ga[1]));
  }

  const frustum = new THREE.Frustum(), pm = new THREE.Matrix4(), sph = new THREE.Sphere();
  let viewR = 200;   // 多远以内的人才画（VR 里调小）
  function update(dt, cameraPos, pPos = null, camera = null) {
    dt = Math.max(0, Math.min(dt, 0.1)); elapsed += dt; playerPos = pPos;
    if (!root.visible || dt === 0) return;
    rebuildGrid();
    if ((chatCheck -= dt) < 0) { chatCheck = 0.5; maybeChat(); }
    updateTalks();
    if (camera) { camera.updateMatrixWorld(); pm.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse); frustum.setFromProjectionMatrix(pm); }
    for (const a of actors) {
      const g = a.group, p = g.position, d2 = cameraPos ? cameraPos.distanceToSquared(p) : 0;
      neighbours(p.x, p.z, nb);
      const moved = a.role === 'walker' ? updateWalker(a, dt) : (updateVendor(a, dt), 0);
      g.rotation.y = a.yaw;
      // 只画看得见的：在镜头视野里、200 米以内（再远只有一两个像素）。看不见的也不算动画
      sph.center.set(p.x, p.y + 1, p.z); sph.radius = a.kind === 'cart' ? 3.5 : 1.6;
      g.visible = !cameraPos || (d2 < viewR * viewR && (!camera || frustum.intersectsSphere(sph)));
      if (a.bubble) { const u = a.bubble.userData; if (u.on && elapsed > u.until) u.on = false; a.bubble.visible = u.on && d2 < 40 * 40; }
      if (a.wheels && moved) for (const w of a.wheels) w.rotation.x = a.roll / a.wheelR;
      if (!g.visible || !a.body) continue;
      if (a.state === 'down') { a.body.mixer.timeScale = 1; a.body.mixer.update(dt); continue; }
      const mov = moved > 0.15, carry = a.kind === 'porter' || a.kind === 'barrow';
      const want = mov ? (a.kind === 'kid' || a.kind === 'runner' || a.fleeing ? 'Run' : carry ? 'Walk_Carry' : 'Walk') : a.state === 'play' ? 'Jump' : carry ? 'Walk_Carry' : 'Idle';
      if (want !== a.anim) { a.anim = want; a.body.play(want, 0.3); if (a.animal) a.animal.play(mov ? 'Walk' : Math.random() < 0.5 ? 'Eating' : 'Idle'); }
      const sc = g.scale.x;
      a.body.mixer.timeScale = !mov ? (carry ? 0.0001 : 1) : want === 'Run' ? Math.max(0.6, moved / sc / 2.6) : Math.max(0.6, moved / sc * 1.05);   // 抱着东西站住时定格在抱的姿势
      if (a.animal) a.animal.mixer.timeScale = mov ? Math.max(0.5, moved * 0.9) : 1;
      // 近处每帧动，远处隔几帧动一次，省电脑
      a.acc += dt;
      if (a.acc >= (d2 < 70 * 70 ? 0 : d2 < 160 * 160 ? 0.12 : 0.3)) { ungesture(a); a.body.mixer.update(a.acc); if (a.animal) a.animal.mixer.update(a.acc); if (d2 < 40 * 40) gesture(a, a.acc); a.acc = 0; }
    }
  }

  loadPeople().then(L => {
    for (const a of actors) {
      a.body = spawn(L, VARIANTS[(a.idx * 7 + 3) % VARIANTS.length], a.idx); a.group.add(a.body.object); a.anim = '';
      a.body.mixer.update(Math.random() * 1.3);
      if (a.kind === 'cart') {   // 牵牲口的人走在牲口头旁边；牲口在车辕中间
        a.body.object.position.set(0.95, 0, 1.6);
        const an = spawnAnimal(L, a.idx % 2 ? 'Donkey' : 'Horse', a.idx % 2 ? 1.45 : 1.85);
        if (an) { an.object.position.set(0, 0, 0.9); a.group.add(an.object); a.animal = an; an.play('Walk'); an.mixer.update(Math.random()); }
      }
    }
    window.__dirty && window.__dirty();
  }).catch(e => console.warn('街上人物没有加载：', e.message));

  return {
    root, actors, update, setViewDist(r) { viewR = r; },
    blocksMove: (from, nx, nz) => {
      if (!root.visible) return false;
      const t = new THREE.Vector3();
      for (const a of actors) { const q = a.group.position; if ((q.x - nx) ** 2 + (q.z - nz) ** 2 > 36) continue;
        for (const [f, r] of a.circ) { t.set(q.x + Math.sin(a.yaw) * f, q.y, q.z + Math.cos(a.yaw) * f); if (sweptPersonHit(from, nx, nz, t, 0.32 + r)) return true; } }
      return false;
    },
    setWorldBlocker: fn => { worldBlocked = fn; },
    setGround: fn => { groundAt = fn; },   // (x, z, 现在的脚高) → 地面高度；null = 不知道（不在步行时）
    onSay: fn => { sayHook = fn; },
    near: () => vendors[0]?.group.position.clone() || commerce.cityCenter.clone(),
    // 主角身边的 NPC（按 E 打招呼用）
    nearest(pos, r = 2.2) { if (!root.visible) return null; let b = null, bd = r * r; for (const a of actors) { const d = a.group.position.distanceToSquared(pos); if (d < bd) { bd = d; b = a; } } return b; },
    // 主角面前 reach 米内、左右 cone 弧度内的人（推人、挥兵器用），近的在前
    inFront(pos, yaw, reach, cone = 0.9) {
      const out = [];
      for (const a of actors) {
        if (a.kind === 'cart' || a.state === 'down' || !root.visible) continue;
        const q = a.group.position, dx = q.x - pos.x, dz = q.z - pos.z, d = Math.hypot(dx, dz);
        if (d > reach || Math.abs(q.y - pos.y) > 1.5) continue;
        let da = Math.atan2(dx, dz) - yaw; da = Math.atan2(Math.sin(da), Math.cos(da));
        if (d < 0.5 || Math.abs(da) < cone) out.push([d, a]);
      }
      return out.sort((x, y) => x[0] - y[0]).map(x => x[1]);
    },
    // 把一个人推倒 / 砍倒（hard）。不流血，躺一会儿会自己爬起来
    knock(a, from, hard = false) {
      if (a.kind === 'cart' || a.state === 'down') return false;
      if (a.talk) endTalk(a.talk);
      if (a.shop) { a.shop.customer = null; a.shop = null; }
      const q = a.group.position, dx = q.x - from.x, dz = q.z - from.z, l = Math.hypot(dx, dz) || 1;
      a.state = 'down'; a.hard = hard; a.t = hard ? 4.2 : 3.0; a.rising = false; a.stuck = 0;
      a.kb = new THREE.Vector2(dx / l, dz / l).multiplyScalar(hard ? 3.2 : 2.6);
      a.yaw = Math.atan2(-dx, -dz);   // 脸朝着推他的人，往后倒
      if (a.body) a.body.play('Death', 0.08, 1.5, true);
      say(a, hard ? pick(HURT) : pick(['哎哟！', '哎——！', '啊！']), 1.6);
      return true;
    },
    // 有人动刀：附近的人都吓跑
    scare(from, r = 9) {
      fleeFrom = from.clone();
      let n = 0;
      for (const a of actors) {
        if (a.role !== 'walker' || a.kind === 'cart' || a.state === 'down') continue;
        if (a.group.position.distanceTo(from) > r) continue;
        if (a.talk) endTalk(a.talk);
        if (a.shop) { a.shop.customer = null; a.shop = null; }
        a.state = 'flee'; a.t = 3 + Math.random() * 2; if (n++ < 2) say(a, pick(SCARED), 1.8);
      }
    },
    greet(a) {
      if (a.talk || a.state === 'down') return;
      a.state = 'greet'; a.t = 3; a.stuck = 0;
      say(a, a.role === 'vendor' ? pick(cryOf(a.kind)) : pick(GREET), 2.8);
    },
  };
}
