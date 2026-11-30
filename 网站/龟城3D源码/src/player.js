import * as THREE from 'three';
import { loadPeople, spawn, spawnItem, addSkullcap, PLAYER_VARIANT } from './people.js';

// 主角：现成的人物素材（Quaternius，CC0），默认蓝布长袍、黑里衣，加一顶瓜皮帽（见 people.js）。
// 站着放「Idle」，走路「Walk」，跑「Run」，跳「Jump」；推人「Punch」、挥兵器「SwordSlash」只放一遍再回到走/站。
// 能换衣服（setOutfit）、右手拿兵器、左手拿盾（equip）。素材万一读不到，才退回下面那个用代码画的老小人。
const HAND = {   // 兵器、盾挂在手骨上的角度和大小（按截图调过）
  weapon: { bone: 'FistR', rot: [2.0, 0, 0], size: 0.5 },
  weapon2: { bone: 'FistR', rot: [2.0, 0, 0], size: 0.55 },
  shield: { bone: 'FistL', rot: [0, 0, 0], size: 0.5 },
};
function makeBlob() {
  const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d');
  const gr = x.createRadialGradient(32, 32, 0, 32, 32, 32); gr.addColorStop(0, 'rgba(0,0,0,0.5)'); gr.addColorStop(0.55, 'rgba(0,0,0,0.3)'); gr.addColorStop(1, 'rgba(0,0,0,0)');
  x.fillStyle = gr; x.fillRect(0, 0, 64, 64);
  const mat = new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(c), transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
  mat.userData.noWeather = true;
  const m = new THREE.Mesh(new THREE.PlaneGeometry(0.95, 0.95), mat); m.rotation.x = -Math.PI / 2; m.renderOrder = 2; m.visible = false; m.name = '主角影子';
  m.raycast = () => {};   // 点门、选东西时别点到它
  return m;
}
export function makePlayer(scene) {
  const g = new THREE.Group(); g.name = '主角'; g.visible = false; scene.add(g);
  const P = { g, legs: [], arms: [], pos: g.position, yaw: 0, camYaw: Math.PI, camPitch: 0.28, phase: 0, gy: 0, fp: false, vy: 0, air: false, pose() {} };
  let L = null, body = null, state = '', actUntil = 0, clock = 0, outfit = PLAYER_VARIANT, cap = true;
  const held = { weapon: null, shield: null };   // { name, obj }
  // 主角脚下的影子：用一块贴地的软影子，每帧跟着人走。
  // （以前主角自己往阴影图里投影，可阴影图为了省力只每 0.08 秒重画一次，人一走帽子、身上的自影就一跳一跳的）
  P.blob = makeBlob(); scene.add(P.blob);
  P.pose = (phase, speed, dt) => {
    clock += dt; if (!body) return;
    let want = P.air ? 'Jump' : speed === 0 ? 'Idle' : speed > 1.5 ? 'Run' : 'Walk';
    if (clock < actUntil) want = state;   // 推人、挥刀还没放完
    if (want !== state) { state = want; want === 'Jump' ? body.play('Jump', 0.1, 1.4, true) : body.play(want, 0.2, want === 'Walk' ? 1.25 : want === 'Run' ? 1.1 : 1); }
    body.mixer.update(dt);
  };
  // 只放一遍的动作：Punch（推）、SwordSlash（砍）。返回动作长度（秒）
  P.act = (name, speed = 1.3) => { if (!body || clock < actUntil) return 0; state = name; body.play(name, 0.08, speed, true); const d = body.dur(name) / speed; actUntil = clock + d * 0.85; return d; };
  P.busy = () => clock < actUntil;
  function bone(n) { let b = null; body.object.traverse(o => { if (o.isBone && o.name === n && !b) b = o; }); return b; }
  function attach(slot) {
    const h = held[slot]; if (!h || !body) return;
    const cfg = slot === 'shield' ? HAND.shield : /2handed/.test(h.name) ? HAND.weapon2 : HAND.weapon;
    const b = bone(cfg.bone); if (!b) return;
    if (!h.obj) h.obj = spawnItem(L, h.name, 1);
    body.object.updateMatrixWorld(true); const ws = new THREE.Vector3(); b.getWorldScale(ws);
    h.obj.scale.setScalar(cfg.size / ws.x); h.obj.rotation.set(...cfg.rot); h.obj.position.set(0, 0, 0); b.add(h.obj);
  }
  // 拿上 / 放下兵器、盾：slot = 'weapon' | 'shield'，name = 素材名（如 sword_1handed），null = 放下
  P.equip = (slot, name) => {
    const h = held[slot]; if (h && h.obj) h.obj.removeFromParent();
    held[slot] = name ? { name, obj: null } : null; if (L && body) attach(slot);
  };
  P.holding = slot => held[slot] && held[slot].name;
  // 换衣服：variant 同 people.js 的 VARIANTS 一行；withCap：戴不戴瓜皮帽
  P.setOutfit = (variant, withCap = true) => {
    outfit = variant; cap = withCap; if (!L) return;
    if (body) { for (const s of ['weapon', 'shield']) if (held[s] && held[s].obj) held[s].obj.removeFromParent(); body.object.removeFromParent(); }
    body = spawn(L, variant, 0); if (cap) addSkullcap(body.object);
    body.object.traverse(o => { if (o.isMesh) o.castShadow = false; });   // 不进阴影图（见上面 P.blob）；照样接收房子的影子
    g.add(body.object); body.play('Idle', 0); state = 'Idle'; actUntil = 0;
    attach('weapon'); attach('shield');
  };
  loadPeople().then(lib => { L = lib; P.setOutfit(outfit, cap); }).catch(e => {
    console.warn('主角素材读不到，改用代码画的小人：', e.message);
    const old = makeDrawnPlayer(scene); scene.remove(old.g); old.g.visible = true; g.add(old.g); P.pose = old.pose; P.legs = old.legs; P.arms = old.arms;
  });
  return P;
}

// 小人 + 步行模式：WASD / 方向键走路，Shift 跑，鼠标拖动转视角，走到门口按 E（或点门）开关门。
//
// 小人是一位清代（乾隆年间）的浑源城里人：瓜皮帽、脑后一条辫子，蓝布长袍外罩一件黑马褂，袖口是马蹄袖，
// 脚下黑布鞋、白鞋底。全部用代码画（不用外部模型文件），身体分成能转动的关节：
//   髋 → 大腿 → 小腿 → 脚，肩 → 上臂 → 小臂 → 手，脖子 → 头。
// 走路时腿迈步、膝盖弯、胳膊前后甩、身子上下起伏，长袍下摆跟着腿摆，辫子跟着晃；站着不动时轻轻呼吸。
// 人的正面朝本地 +z（walkController 用 atan2(dx, dz) 转身）。
const V2 = (x, y) => new THREE.Vector2(x, y);
// LatheGeometry 要求轮廓点从下往上排，面才朝外；这里写的时候从上往下写，统一倒过来
const up = pts => (pts[0][1] > pts[pts.length - 1][1] ? [...pts].reverse() : pts).map(([r, y]) => V2(r, y));
function lathe(pts, mat, seg = 20, sz = 1) { const g = new THREE.LatheGeometry(up(pts), seg); g.scale(1, 1, sz); g.computeVertexNormals(); return new THREE.Mesh(g, mat); }
const cap = (r, len, mat, seg = 10) => new THREE.Mesh(new THREE.CapsuleGeometry(r, len, 4, seg), mat);
const ball = (r, mat, sx = 1, sy = 1, sz = 1) => { const m = new THREE.Mesh(new THREE.SphereGeometry(r, 16, 12), mat); m.scale.set(sx, sy, sz); return m; };
const put = (o, x, y, z) => { o.position.set(x, y, z); return o; };

function makeDrawnPlayer(scene) {
  const M = c => new THREE.MeshStandardMaterial({ color: c, roughness: 0.85 });
  const skin = M('#e3b68f'), robe = M('#34557f'), jacket = M('#22252d'), trouser = M('#3a3836'), shoe = M('#1b1a19'), sole = M('#e9e3d7'), hair = M('#16130f'), hat = M('#141414'), red = M('#a3261c'), eye = M('#1a1410'), lip = M('#b3705a');
  jacket.roughness = 0.75; hat.roughness = 0.6;
  const g = new THREE.Group();
  const HIP = 0.93;
  const hips = put(new THREE.Group(), 0, HIP, 0); g.add(hips);

  // —— 身子：长袍（腰以上被马褂盖住），马褂罩在外面 ——
  const torso = new THREE.Group(); hips.add(torso);
  torso.add(lathe([[0.001, 0.56], [0.06, 0.555], [0.15, 0.5], [0.19, 0.44], [0.185, 0.3], [0.165, 0.14], [0.16, 0.0], [0.165, -0.06]], robe, 20, 0.72));
  torso.add(lathe([[0.075, 0.585], [0.09, 0.56], [0.165, 0.515], [0.205, 0.45], [0.2, 0.3], [0.182, 0.13], [0.182, -0.02], [0.2, -0.17], [0.19, -0.19]], jacket, 22, 0.74));   // 马褂（略大一圈，不和长袍面重合）
  for (let i = 0; i < 5; i++) { const y = 0.48 - i * 0.11; torso.add(put(ball(0.012, sole), 0, y, 0.137 + 0.013 * y / 0.48)); }   // 马褂前襟一排白扣子
  // —— 长袍下摆：从腰到脚面，走路时按两条腿的摆动逐点变形 ——
  const skirtGeo = new THREE.LatheGeometry(up([[0.168, 0.0], [0.19, -0.2], [0.23, -0.45], [0.26, -0.68], [0.275, -0.8], [0.0, -0.805]]), 28); skirtGeo.scale(1, 1, 0.82);
  const skirt = new THREE.Mesh(skirtGeo, robe); hips.add(skirt);
  const sp = skirtGeo.attributes.position, base = sp.array.slice();

  // —— 腿 ——
  const legs = [], knees = [], feet = [];
  for (const s of [-1, 1]) {
    const leg = put(new THREE.Group(), s * 0.095, 0, 0); hips.add(leg);
    leg.add(put(cap(0.07, 0.32, trouser), 0, -0.22, 0));
    const knee = put(new THREE.Group(), 0, -0.44, 0); leg.add(knee);
    knee.add(put(cap(0.058, 0.3, trouser), 0, -0.2, 0));
    const foot = put(new THREE.Group(), 0, -0.43, 0); knee.add(foot);
    const sh = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.07, 0.24, 1, 1, 1), shoe); sh.position.set(0, -0.02, 0.05); foot.add(sh);
    foot.add(put(ball(0.05, shoe, 1, 0.75, 1), 0, -0.02, 0.165));
    foot.add(put(new THREE.Mesh(new THREE.BoxGeometry(0.106, 0.025, 0.27), sole), 0, -0.065, 0.06));
    legs.push(leg); knees.push(knee); feet.push(foot);
  }

  // —— 胳膊：马褂短袖 + 长袍长袖、马蹄袖口 ——
  const arms = [], elbows = [];
  for (const s of [-1, 1]) {
    const arm = put(new THREE.Group(), s * 0.205, 0.465, 0); torso.add(arm);
    arm.add(put(ball(0.066, jacket, 1, 0.85, 0.9), 0, -0.01, 0));
    arm.add(lathe([[0.072, 0], [0.074, -0.12], [0.072, -0.28], [0.0, -0.285]], jacket, 12));
    const elbow = put(new THREE.Group(), 0, -0.27, 0); arm.add(elbow);
    elbow.add(lathe([[0.062, 0.03], [0.064, -0.12], [0.072, -0.22], [0.085, -0.25], [0.0, -0.252]], robe, 12));   // 长袍袖子
    const cuff = lathe([[0.072, -0.2], [0.092, -0.24], [0.098, -0.27], [0.06, -0.272]], sole, 12); elbow.add(cuff);   // 马蹄袖口（白里子翻出来）
    const hand = put(new THREE.Group(), 0, -0.3, 0.01); elbow.add(hand);
    hand.add(put(ball(0.042, skin, 0.75, 1.15, 0.6), 0, -0.02, 0));
    hand.add(put(ball(0.016, skin, 1, 1.6, 1), s * -0.035, -0.0, 0.02));   // 大拇指
    arms.push(arm); elbows.push(elbow);
  }

  // —— 头：脸、眉眼、鼻子、耳朵，瓜皮帽，辫子 ——
  const neck = put(new THREE.Group(), 0, 0.57, 0); torso.add(neck);
  neck.add(put(new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.052, 0.09, 12), skin), 0, 0.03, 0));
  const head = put(new THREE.Group(), 0, 0.17, 0.005); neck.add(head);
  head.add(ball(0.105, skin, 0.92, 1.12, 1.0));
  for (const s of [-1, 1]) {
    head.add(put(ball(0.012, eye, 1.3, 0.9, 0.6), s * 0.036, 0.012, 0.094));
    const br = new THREE.Mesh(new THREE.BoxGeometry(0.038, 0.007, 0.01), hair); br.position.set(s * 0.037, 0.04, 0.097); br.rotation.z = s * -0.18; head.add(br);
    head.add(put(ball(0.022, skin, 0.5, 1.0, 0.8), s * 0.098, 0.0, 0.0));     // 耳朵
  }
  head.add(put(ball(0.018, skin, 0.75, 1.15, 0.9), 0, -0.012, 0.1));         // 鼻子
  head.add(put(ball(0.022, lip, 1.3, 0.35, 0.5), 0, -0.058, 0.093));
  head.add(put(ball(0.103, hair, 0.94, 0.78, 1.0), 0, 0.03, -0.012));           // 后脑头发（前额剃光，帽子盖住头顶）
  const cap0 = new THREE.Mesh(new THREE.SphereGeometry(0.104, 18, 10, 0, Math.PI * 2, 0, Math.PI / 2), hat); cap0.scale.set(0.97, 0.85, 1.03); cap0.position.y = 0.045; head.add(cap0);   // 瓜皮帽
  const brim = put(new THREE.Mesh(new THREE.CylinderGeometry(0.104, 0.106, 0.03, 18), hat), 0, 0.04, 0); brim.scale.set(0.98, 1, 1.04); head.add(brim);   // 帽檐一圈
  head.add(put(ball(0.018, red), 0, 0.137, 0));                                 // 帽顶红结子
  // 辫子：一节一节串起来，末端红穗子；走路时整根往后甩
  const braid = put(new THREE.Group(), 0, 0.0, -0.09); head.add(braid);
  let seg = braid; const braidSegs = [];
  for (let i = 0; i < 7; i++) { const b = put(new THREE.Group(), 0, i === 0 ? 0 : -0.075, 0); seg.add(b); b.add(put(ball(0.024 - i * 0.0018, hair, 1, 2.1, 0.9), 0, -0.035, 0)); braidSegs.push(b); seg = b; }
  const tassel = put(new THREE.Mesh(new THREE.ConeGeometry(0.018, 0.08, 8), red), 0, -0.1, 0); tassel.rotation.x = Math.PI; seg.add(tassel);   // 辫梢红穗子
  braidSegs[0].rotation.x = 0.35;

  g.traverse(o => { if (o.isMesh) o.castShadow = false; }); g.visible = false; scene.add(g);

  // 摆姿势：phase 是步伐相位，speed 0 = 站着，1 = 走，2 = 跑
  let breathe = 0, sway = 0;
  function pose(phase, speed, dt) {
    const A = speed === 0 ? 0 : speed > 1.5 ? 0.62 : 0.42;   // 穿长袍步子不能迈太大
    const s = Math.sin(phase), c = Math.cos(phase);
    for (let i = 0; i < 2; i++) {
      const sg = i === 0 ? 1 : -1, ls = s * sg, lc = c * sg;
      legs[i].rotation.x = -ls * A;                                            // 往前迈是负角（绕 x 轴，脚朝 +z）
      knees[i].rotation.x = A ? Math.max(0, lc) * A * 0.9 + 0.06 : 0.04;       // 腿往前摆时膝盖微弯（弯多了小腿会从袍子后面戳出来）
      feet[i].rotation.x = A ? -Math.max(0, -ls) * 0.3 : 0;
      arms[i].rotation.x = ls * A * 0.8; arms[i].rotation.z = -(i === 0 ? -1 : 1) * 0.08;
      elbows[i].rotation.x = -(0.15 + (speed > 1.5 ? 0.9 : 0.2) * (0.6 + 0.4 * ls));
    }
    breathe += dt * 1.6;
    hips.position.y = HIP - (A ? (1 - Math.abs(c)) * 0.035 * A * 2 : 0) + (A ? 0 : Math.sin(breathe) * 0.004);
    torso.rotation.y = A ? s * 0.08 * A : 0; torso.rotation.x = speed > 1.5 ? 0.12 : A ? 0.03 : 0;
    torso.scale.set(1, 1 + (A ? 0 : Math.sin(breathe) * 0.008), 1);
    head.rotation.y = -torso.rotation.y * 0.6;
    sway += ((A ? 0.5 + A : 0.35) - sway) * Math.min(1, dt * 4);
    braidSegs[0].rotation.x = sway + Math.sin(phase * 2) * 0.06 * A; for (let i = 1; i < braidSegs.length; i++) braidSegs[i].rotation.x = -0.04 + Math.sin(phase * 2 - i * 0.6) * 0.05 * A;
    // 长袍下摆：左边的点跟左腿、右边的点跟右腿往前后摆，越往下摆得越多
    const a = sp.array;
    for (let k = 0; k < a.length; k += 3) {
      const x = base[k], y = base[k + 1], z = base[k + 2];
      const wl = 1 - THREE.MathUtils.smoothstep(x, -0.08, 0.08), wr = 1 - wl;     // x<0 那边跟 i=0（左腿 s=-1）
      const ang = -(legs[0].rotation.x * wl + legs[1].rotation.x * wr);       // 往前为正
      const d = -y;                                                             // 离腰多远
      a[k] = x; a[k + 1] = y + Math.abs(ang) * d * 0.08; a[k + 2] = z + Math.sin(ang) * d * 1.2 * (0.7 + 0.3 * Math.abs(z) / 0.25);
    }
    sp.needsUpdate = true; skirtGeo.computeVertexNormals();
  }
  pose(0, 0, 0);
  return { g, legs, arms, pose, pos: g.position, yaw: 0, camYaw: Math.PI, camPitch: 0.28, phase: 0, gy: 0, fp: false };
}

// step(from, nx, nz)：能走到 (nx,nz) 就返回那里的地面高度，走不过去返回 null
// camDist(eye, dir, max)：从眼睛朝镜头方向，最远能退多远而不钻进墙里
export function walkController({ player, camera, dom, step, camDist, onNear, onUse, onClickDoor, onPadStart, onPadBack, onAction, onBag, onPadMenu }) {
  const keys = new Set(); let active = false, drag = null, paused = false;
  const jump = () => { if (!player.air && player.pos.y - player.gy < 0.08) { player.vy = 5.0; player.air = true; } };
  // 游戏手柄（PS4 / PS5 / Xbox，浏览器的「标准布局」）：
  //   左摇杆走（推得越多走得越快）· 右摇杆转视角 · 按住 R2/RT 或按下左摇杆 跑
  //   ×/A = 跳 · □/X = E（开门、看店、买东西、打招呼）· ○/B = 推人 / 拿着兵器时砍 · △/Y = 切第一人称
  //   按住 L2/LT 镜头抬高俯视 · Options/Menu = 行囊（没在步行时 = 开始逛城）· Share/View = 回到鸟瞰
  //   商店、行囊面板打开时：十字键上下选、×/A 确定、○/B 关掉（onPadMenu 接管）
  // 手柄要先按任意键浏览器才认得到。用手柄时不需要锁鼠标。
  const pad = { lx: 0, ly: 0, rx: 0, ry: 0, run: false, prev: [], seen: false, id: '', stat: [], ra: null };
  const DZ = 0.16, dz = v => Math.abs(v) < DZ ? 0 : (v - Math.sign(v) * DZ) / (1 - DZ);
  // 右摇杆在哪两个轴上：浏览器认成「标准手柄」时是 2、3；
  // 不是标准布局时（有的 PS4 手柄、驱动会这样），各家顺序不一样，扳机键也可能占一个轴。
  // 这里边用边认：哪个轴（0、1 以外）被推到过正负两边，就是摇杆；只往一边走、平时停在 -1 的是扳机，不用。
  function rightAxes(g) {
    if (g.mapping === 'standard') return [2, 3];
    const st = pad.stat;
    for (let i = 0; i < g.axes.length; i++) { const v = g.axes[i], o = st[i] || (st[i] = { min: 0, max: 0, low: 0 }); o.min = Math.min(o.min, v); o.max = Math.max(o.max, v); if (v <= -0.97) o.low++; }   // low：停在 -1 的次数多 = 扳机
    const sticks = []; for (let i = 2; i < g.axes.length; i++) { const o = st[i]; if (o && o.min < -0.5 && o.max > 0.5 && o.max < 1.1 && o.low < 90) sticks.push(i); }   // 取值超过 1.1 的是十字键帽子轴，不算摇杆
    if (sticks.length >= 2) return sticks.slice(0, 2);
    if (/054c|sony|wireless controller|dualsense|dualshock/i.test(g.id) && g.axes.length >= 6) return [2, 5];   // PS4 常见：右摇杆在 2、5
    return g.axes.length >= 6 ? [2, 5] : [2, 3];   // 还没认出来：先按最常见的布局猜
  }
  // 按键统一成「标准布局」的编号：0 ×/A、1 ○/B、2 □/X、3 △/Y、6 L2、7 R2、8 Share、9 Options、10 L3、12–15 十字键上下左右。
  // PS4/PS5 手柄不是标准布局时（Sony，054c）原始编号是 0 □、1 ×、2 ○、3 △，十字键是一个「帽子」轴（停着时约 1.29），这里换算过来。
  function logical(g) {
    const raw = i => !!(g.buttons[i] && (g.buttons[i].pressed || g.buttons[i].value > 0.5));
    const L = [];
    if (g.mapping === 'standard') { for (let i = 0; i < 17; i++) L[i] = raw(i); }
    else {
      const sony = /054c|sony|wireless controller|dualsense|dualshock/i.test(g.id);
      const map = sony ? { 0: 1, 1: 2, 2: 0, 3: 3 } : { 0: 0, 1: 1, 2: 2, 3: 3 };
      for (let i = 0; i < 17; i++) L[i] = raw(i in map ? map[i] : i);
      for (let i = 12; i < 16; i++) L[i] = false;
      if (sony) { L[12] = false; L[13] = false; }
      // 十字键：找帽子轴（取值会超过 1.1 的那个轴）
      let hat = -1; for (let i = 0; i < g.axes.length; i++) { const o = pad.stat[i]; if (o && o.max > 1.1) hat = i; }
      if (hat < 0 && g.axes.length > 9) hat = 9;
      const v = hat >= 0 ? g.axes[hat] : 2;
      if (v <= 1.1) {   // 8 个方向：-1 上，-0.43 右，0.14 下，0.71 左（中间值是斜向）
        const k = Math.round((v + 1) / (2 / 7)) % 8;   // 0 上 1 右上 2 右 3 右下 4 下 5 左下 6 左 7 左上
        L[12] = k === 7 || k === 0 || k === 1; L[15] = k >= 1 && k <= 3; L[13] = k >= 3 && k <= 5; L[14] = k >= 5 && k <= 7;
      }
    }
    return L;
  }
  function pollPad() {
    const gps = navigator.getGamepads ? navigator.getGamepads() : []; let g = null;
    for (const x of gps) if (x && x.connected && x.axes.length >= 4) { g = x; break; }
    if (!g) { pad.lx = pad.ly = pad.rx = pad.ry = 0; pad.run = false; return; }
    if (!pad.seen || pad.id !== g.id) {
      pad.seen = true; pad.id = g.id; pad.stat = []; document.body.classList.add('pad');
      const el = document.getElementById('padname'); if (el) el.textContent = `（${g.id.replace(/\(.*$/, '').trim().slice(0, 28) || '手柄'}${g.mapping === 'standard' ? '' : ' · 非标准布局'}）`;
    }
    const [ax, ay] = rightAxes(g);
    pad.lx = dz(g.axes[0]); pad.ly = dz(g.axes[1]); pad.rx = dz(g.axes[ax] || 0); pad.ry = dz(g.axes[ay] || 0);
    const L = logical(g);
    const b = i => L[i];
    const hit = i => L[i] && !pad.prev[i];   // 刚按下的那一下
    pad.run = b(7) || b(10);
    pad.high = b(6);   // 按住 L2/LT：镜头抬高往下看（俯视）
    if (paused) {
      // 菜单里：十字键上下，或者左摇杆上下（按住会自动连续往下翻），×/A 确定，○/B 或 Options 关
      if (onPadMenu) {
        for (const i of [0, 1, 9, 12, 13]) if (hit(i)) onPadMenu(i);
        const dir = pad.ly < -0.6 ? 12 : pad.ly > 0.6 ? 13 : 0, now = performance.now();
        if (dir && (dir !== pad.navDir || now > pad.navNext)) { onPadMenu(dir); pad.navNext = now + (dir !== pad.navDir ? 420 : 160); }
        pad.navDir = dir;
      }
    }
    else if (active) { if (hit(0)) jump(); if (hit(2)) onUse(); if (hit(1) && onAction) onAction(); if (hit(3)) player.fp = !player.fp; if (hit(9) && onBag) onBag(); if (hit(8) && onPadBack) onPadBack(); }
    else if ((hit(9) || hit(0)) && onPadStart) onPadStart();
    pad.prev = L;
  }
  const kd = e => { if (!active || paused) return; const k = e.key.toLowerCase(); keys.add(k); if (e.repeat) return; if (k === 'e') onUse(); if (k === 'v') player.fp = !player.fp; if (k === ' ') jump(); if (k === 'f' && onAction) onAction(); if (k === 'i' && onBag) onBag(); if ([' ', 'arrowup', 'arrowdown', 'arrowleft', 'arrowright'].includes(k)) e.preventDefault(); };
  const ku = e => keys.delete(e.key.toLowerCase());
  addEventListener('keydown', kd); addEventListener('keyup', ku); addEventListener('blur', () => keys.clear());
  // 鼠标：进入步行就把鼠标锁住（鼠标指针消失），不用按着，鼠标往哪边移，视角就往哪边转；
  // 按 Esc 放开鼠标（去点菜单），再点一下画面又锁上。锁着的时候点击 = 点屏幕正中的准星（开关门）。
  // 浏览器不让锁的时候（比如网址直接进步行），退回老办法：按住鼠标拖动。
  const locked = () => document.pointerLockElement === dom;
  const lock = () => { try { const r = dom.requestPointerLock({ unadjustedMovement: true }); if (r && r.catch) r.catch(e => { if (e && e.name === 'NotSupportedError') try { const r2 = dom.requestPointerLock(); r2 && r2.catch && r2.catch(() => {}); } catch (e2) {} }); } catch (e) {} };
  document.addEventListener('pointerlockchange', () => { document.body.classList.toggle('locked', locked()); keys.clear(); });
  // 镜头上下：-1.25（仰头约 70°，能看天）到 1.2（俯视）
  const PMIN = -1.25, PMAX = 1.2;
  const turn = (dx, dy, k) => { player.camYaw -= dx * k; player.camPitch = Math.max(PMIN, Math.min(PMAX, player.camPitch + dy * k * 0.75)); };
  dom.addEventListener('pointerdown', e => {
    if (!active || e.button !== 0) return;
    if (locked()) { if (!onClickDoor({ clientX: innerWidth / 2, clientY: innerHeight / 2 }) && onAction) onAction(); return; }   // 准星对着门 = 开门，否则 = 推人/砍
    drag = { x: e.clientX, y: e.clientY, moved: 0, id: e.pointerId, touch: e.pointerType === 'touch' };
  });
  addEventListener('pointermove', e => {
    if (!active) return;
    if (locked()) { turn(e.movementX, e.movementY, 0.0024); return; }
    if (!drag || e.pointerId !== drag.id) return;   // 只认按下的那根手指（另一根手指在摇杆上）
    const dx = e.clientX - drag.x, dy = e.clientY - drag.y; drag.x = e.clientX; drag.y = e.clientY; drag.moved += Math.abs(dx) + Math.abs(dy); turn(dx, dy, drag.touch ? 0.0055 : 0.006);
  });
  // 没锁的时候：轻点一下画面 = 锁上鼠标；拖动 = 照旧转视角
  // 触屏：轻点一下 = 点手指下面的门、东西（手机上没有鼠标锁定）
  const release = e => { if (!drag || e.pointerId !== drag.id) return; if (active && e.type === 'pointerup' && e.target === dom) { if (drag.touch) { if (drag.moved < 10) onClickDoor({ clientX: e.clientX, clientY: e.clientY }); } else if (drag.moved < 5) lock(); } drag = null; };
  addEventListener('pointerup', release); addEventListener('pointercancel', release);
  const fwd = new THREE.Vector3(), tgt = new THREE.Vector3();
  const touchIn = { x: 0, y: 0, run: false };   // 触屏摇杆（touch.js 写进来）
  return {
    touchIn,
    get active() { return active; },
    start(x, z, yaw = Math.PI, y = 0) { active = true; lock(); player.pos.set(x, y, z); player.gy = y; player.camY = y; player.camD = undefined; player.air = false; player.vy = 0; player.g.visible = true; player.camYaw = yaw; player.yaw = yaw; keys.clear(); },
    stop() { active = false; player.g.visible = false; if (player.blob) player.blob.visible = false; keys.clear(); if (locked()) document.exitPointerLock(); },
    // 返回这一帧人有没有动
    pollPad,
    setPaused(v) { paused = v; keys.clear(); if (v && locked()) document.exitPointerLock(); },
    get paused() { return paused; },
    update(dt) {
      if (!active) return false;
      if (paused) { player.pose(player.phase, 0, dt); return false; }
      let f = (keys.has('w') || keys.has('arrowup') ? 1 : 0) - (keys.has('s') || keys.has('arrowdown') ? 1 : 0);
      let r = (keys.has('d') ? 1 : 0) - (keys.has('a') ? 1 : 0), mag = 1;
      if (!f && !r && (pad.lx || pad.ly)) { f = -pad.ly; r = pad.lx; mag = Math.min(1, Math.hypot(f, r)); }   // 手柄左摇杆
      if (!f && !r && (touchIn.x || touchIn.y)) { f = -touchIn.y; r = touchIn.x; mag = Math.min(1, Math.hypot(f, r)); }   // 触屏摇杆
      // 手柄右摇杆：左右转镜头、上下抬低镜头（推得越多转得越快）
      if (pad.rx || pad.ry) { player.camYaw -= pad.rx * Math.abs(pad.rx) * dt * 3.0; player.camPitch = Math.max(PMIN, Math.min(PMAX, player.camPitch + pad.ry * Math.abs(pad.ry) * dt * 1.8)); }
      if (pad.high) player.camPitch = Math.min(1.2, player.camPitch + dt * 1.5);
      const running = keys.has('shift') || pad.run || touchIn.run;
      if (keys.has('arrowleft')) player.camYaw += dt * 1.8; if (keys.has('arrowright')) player.camYaw -= dt * 1.8;
      let moved = false;
      if (f || r) {
        // 镜头在人身后：前进方向 = 镜头朝向
        const sy = Math.sin(player.camYaw), cy = Math.cos(player.camYaw);
        let dx = -sy * f + cy * r, dz = -cy * f - sy * r; const n = Math.hypot(dx, dz); dx /= n; dz /= n;
        const sp = (running ? 7.5 : 3.6) * (player.speedMul || 1) * Math.max(0.35, mag) * dt, p = player.pos;   // speedMul：鞋子、饿了（game.js）
        // 分轴移动：撞墙时能贴着墙滑；能走过去就顺便拿到新位置的地面高度（上台阶、下台基）
        let gy = step(p, p.x + dx * sp, p.z); if (gy !== null) { p.x += dx * sp; player.gy = gy; }
        gy = step(p, p.x, p.z + dz * sp); if (gy !== null) { p.z += dz * sp; player.gy = gy; }
        const want = Math.atan2(dx, dz); let d = want - player.yaw; d = Math.atan2(Math.sin(d), Math.cos(d)); player.yaw += d * (1 - Math.exp(-dt * 12));
        player.phase += dt * (running ? 14 : 9); moved = true;
      } else player.phase = 0;
      // 上台阶直接迈上去；往下走（下台基、下台阶）稍微有个落下的过程
      { const p = player.pos;
        if (player.air) { p.y += player.vy * dt; player.vy -= 16 * dt; if (p.y <= player.gy && player.vy < 0) { p.y = player.gy; player.air = false; player.vy = 0; } }   // 跳：抛物线，落地停
        // 上下台阶：不再一下跳到新高度，按每秒最多 4 米平滑过去（一级台阶约 0.04 秒），人和镜头就不会一顿一顿
        else if (player.gy >= p.y) p.y = Math.min(player.gy, p.y + dt * 4); else p.y = Math.max(player.gy, p.y - dt * 4);
        // 镜头跟随的高度再单独平滑一次（约 0.15 秒跟上），台阶上的小起伏传不到画面
        player.camY = player.camY === undefined ? p.y : player.camY + (p.y - player.camY) * (1 - Math.exp(-dt * 7)); }
      player.moving = moved; player.g.rotation.y = player.yaw;
      player.pose(player.phase, moved ? (running ? 2 : 1) : 0, dt);   // 迈腿、甩胳膊、长袍下摆跟着摆
      // 跟随镜头：从远到近试，镜头不钻进墙里
      tgt.set(player.pos.x, player.camY + 1.55, player.pos.z);
      const sy = Math.sin(player.camYaw), cy = Math.cos(player.camYaw), cp = Math.cos(player.camPitch), spt = Math.sin(player.camPitch);
      fwd.set(sy * cp, spt, cy * cp);
      // 镜头后面被台阶、墙挡住时要拉近：拉近要快（不穿墙），退回去要慢，免得在台阶上一远一近来回闪
      const want = player.fp ? 0 : Math.min(6.4, camDist(tgt, fwd, 6.8) - 0.4);
      player.camD = player.camD === undefined || player.fp ? want : want < player.camD ? want : player.camD + (want - player.camD) * (1 - Math.exp(-dt * 2.5));
      const dist = player.camD;
      // 按 V 切第一人称；地方太窄（屋里、窄巷）镜头拉不开时也自动换成第一人称，从小人眼睛往前看
      const fp = player.fp || (player.autoFp ? dist < 1.9 : dist < 1.4); player.autoFp = !player.fp && fp; player.g.visible = !fp;
      if (player.blob) { const b = player.blob, h = Math.max(0, player.pos.y - player.gy), k = 1 / (1 + h * 0.9); b.visible = !fp; b.position.set(player.pos.x, player.gy + 0.02, player.pos.z); b.scale.setScalar(k); b.material.opacity = k; }   // 跳起来影子变小变淡   // 自动第一人称加一点回差，免得来回切
      if (fp) { fwd.set(tgt.x, player.camY + 1.62, tgt.z); camera.position.copy(fwd); tgt.set(camera.position.x - sy * cp, camera.position.y - spt, camera.position.z - cy * cp); camera.lookAt(tgt); }
      else {
        // 仰头时镜头往人身边靠、贴着地面往上看（不钻到地下去）
        const d2 = spt < 0 ? dist * (1 + 0.55 * spt) : dist;
        fwd.set(tgt.x + sy * cp * d2, Math.max(player.camY + 0.35, tgt.y + 0.25 + spt * d2), tgt.z + cy * cp * d2);
        // 镜头直接放到该在的位置（不再慢慢追）：以前镜头位置慢慢追、看的点却是人的实时位置，
        // 两者一快一慢，帧时间一有波动，人在画面里就前后一抖一抖的，转视角也发飘
        camera.position.copy(fwd);
        if (spt < 0) { const up = Math.min(1.2, -spt * 1.6); tgt.y += up * 2.2; }   // 往上看的时候，看的点也抬高，天才进画面
        camera.lookAt(tgt);
      }
      onNear();
      return moved;
    },
  };
}
