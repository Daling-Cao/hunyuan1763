// WebXR 头显支持（2026-12-01）
// ---------------------------------------------------------------
// 戴头显（Quest、Pico、Vision Pro 等）进入龟城：只在游戏模式里有「🥽 VR」按钮（游戏工具栏），按一下进入沉浸模式。
// 进去以后是游戏里的第一人称，退出游戏时 VR 也一起退出；人和建筑 1:1 大小，碰撞、上台阶都沿用原来的步行逻辑。
//
// 手柄操作：
//   · 左摇杆：走（推到底走得快）；按住左手握把 或 按下左摇杆：跑
//   · 右摇杆左右扳一下：转身 30°（一下一下转，不晕）
//   · 扳机（左右都行）：互动 = 电脑上的 E（开门、揭榜、跟掌柜买东西、打招呼……），对准离你最近的门或人
//   · 右手握把：推人 / 拿着兵器时砍（= 电脑上的 F）
//   · A / X：跳
//   · B / Y：白天 → 夜晚 → 同步浑源时间，轮流切换
//   · 在房间里真的走几步，人也跟着走（同样会被墙挡住）
//
// 做法：不移动镜头，而是移动 XR 的「参考空间原点」（getOffsetReferenceSpace），
// 这样 camera.position 始终是世界坐标，城里其它用到镜头位置的代码（NPC、阴影、门的远近）都不用改。
// ---------------------------------------------------------------
import * as THREE from 'three';

export function createXR({ renderer, camera, player, walk, step, button, canEnter = () => true, onEnter, onExit }) {
  if (!navigator.xr || !button) return null;
  renderer.xr.enabled = true;
  renderer.xr.setReferenceSpaceType('local-floor');
  if (renderer.xr.setFoveation) renderer.xr.setFoveation(1);   // 视野边缘降一点分辨率，头显上更流畅
  renderer.xr.setFramebufferScaleFactor(0.75);                  // 头显画面分辨率 75%：Quest 上差别不大，帧率高很多

  navigator.xr.isSessionSupported('immersive-vr').then(ok => { if (ok) button.hidden = false; }).catch(() => {});

  let session = null, baseRef = null, rigYaw = 0, lastHead = null, snapArmed = true, saved = null;
  const prevBtn = new Map();
  const T = new THREE.Matrix4(), R = new THREE.Matrix4(), M = new THREE.Matrix4();
  const P = new THREE.Vector3(), Q = new THREE.Quaternion(), S = new THREE.Vector3();
  const head = new THREE.Vector3(), headQ = new THREE.Quaternion(), f = new THREE.Vector3(), d = new THREE.Vector3();
  const lastW = new THREE.Vector3(1e9, 0, 0); let lastYaw = 1e9;
  const DZ = 0.15, dz = v => Math.abs(v) < DZ ? 0 : (v - Math.sign(v) * DZ) / (1 - DZ);
  const key = k => { dispatchEvent(new KeyboardEvent('keydown', { key: k })); dispatchEvent(new KeyboardEvent('keyup', { key: k })); };

  async function enter() {
    if (!canEnter()) return;
    let s;
    try { s = await navigator.xr.requestSession('immersive-vr', { optionalFeatures: ['local-floor', 'bounded-floor', 'hand-tracking'] }); }
    catch (e) { console.warn('VR 启动失败', e); alert('头显没能进入 VR：' + (e && e.message || e)); return; }
    saved = { fp: player.fp, fov: camera.fov };
    onEnter();
    player.fp = true;                            // VR 里永远第一人称，看不见自己的小人
    s.addEventListener('end', ended);
    await renderer.xr.setSession(s);
    session = s; baseRef = renderer.xr.getReferenceSpace();
    rigYaw = player.camYaw; lastHead = null; lastW.set(1e9, 0, 0); lastYaw = 1e9;
    button.classList.add('on'); button.textContent = '🥽 退出 VR';
  }
  // 头显里点不到顶栏的「☀ 白天 / 🌙 夜晚 / 🕐 同步」，用手柄 B / Y 轮流切（还是点顶栏那几个按钮，设置照样记住）
  function cycleDayNight() {
    const bs = [...document.querySelectorAll('[data-daynight]')]; if (!bs.length) return;
    const order = ['day', 'night', 'sync'], curr = (bs.find(b => b.classList.contains('on')) || {}).dataset?.daynight || 'sync';
    const next = order[(order.indexOf(curr) + 1) % order.length], b = bs.find(b => b.dataset.daynight === next); b && b.click();
  }
  function ended() {
    session = null; baseRef = null; lastHead = null; prevBtn.clear();
    walk.touchIn.x = walk.touchIn.y = 0; walk.touchIn.run = false;
    if (saved) { player.fp = saved.fp; camera.fov = saved.fov; saved = null; }
    camera.zoom = 1; camera.updateProjectionMatrix();
    button.classList.remove('on'); button.textContent = '🥽 VR';
    dispatchEvent(new Event('resize'));
    onExit && onExit();
  }
  button.onclick = () => session ? session.end() : enter();

  // 每帧在 walk.update 之前调用：读头显、读手柄，把输入交给原来的步行控制
  function update() {
    if (!session) return;
    const frame = renderer.xr.getFrame(); if (!frame || !baseRef) return;
    const pose = frame.getViewerPose(baseRef); if (!pose) return;
    const p = pose.transform.position, o = pose.transform.orientation;
    head.set(p.x, p.y, p.z); headQ.set(o.x, o.y, o.z, o.w);

    // 1. 真人在房间里走动：把这一步也当成走路，过碰撞检查（墙挡住就走不过去）
    if (lastHead) {
      d.set(head.x - lastHead.x, 0, head.z - lastHead.z);
      if (d.lengthSq() > 1e-8 && d.length() < 0.5) {
        d.applyAxisAngle(THREE.Object3D.DEFAULT_UP, rigYaw);
        const pp = player.pos;
        let gy = step(pp, pp.x + d.x, pp.z); if (gy !== null) { pp.x += d.x; player.gy = gy; }
        gy = step(pp, pp.x, pp.z + d.z); if (gy !== null) { pp.z += d.z; player.gy = gy; }
      }
    }
    lastHead = (lastHead || new THREE.Vector3()).copy(head);

    // 2. 朝向：往前走 = 头看的方向
    f.set(0, 0, -1).applyQuaternion(headQ);
    player.camYaw = rigYaw + Math.atan2(-f.x, -f.z); player.camPitch = 0;

    // 3. 手柄
    const tin = walk.touchIn; tin.x = 0; tin.y = 0; tin.run = false;
    for (const src of session.inputSources) {
      const gp = src.gamepad; if (!gp) continue;
      const ax = gp.axes.length >= 4 ? 2 : 0, x = dz(gp.axes[ax] || 0), y = dz(gp.axes[ax + 1] || 0);
      const b = i => !!(gp.buttons[i] && gp.buttons[i].pressed);
      const prev = prevBtn.get(src) || [], now = gp.buttons.map(x => x.pressed); prevBtn.set(src, now);
      const hit = i => now[i] && !prev[i];
      if (hit(0)) key('e');                            // 扳机 = E
      if (hit(4)) key(' ');                            // A / X = 跳
      if (hit(5)) cycleDayNight();
      if (src.handedness === 'right' && hit(1)) key('f');   // 右手握把 = F：推人 / 砍                     // B / Y = 白天 → 夜晚 → 同步 轮流切
      if (src.handedness === 'right') {
        if (Math.abs(x) > 0.7) { if (snapArmed) { rigYaw -= Math.sign(x) * Math.PI / 6; snapArmed = false; } }
        else if (Math.abs(x) < 0.3) snapArmed = true;
      } else {                                         // 左手（或只有一只手柄时）走路
        tin.x = x; tin.y = y; tin.run = b(1) || b(3);
      }
    }
  }

  // 每帧在 walk.update 之后调用：把 XR 原点挪到人脚下，让头正好在人的位置上
  function place() {
    if (!session || !baseRef) return;
    const hx = lastHead ? lastHead.x : 0, hz = lastHead ? lastHead.z : 0;
    const c = Math.cos(rigYaw), s = Math.sin(rigYaw);
    const wx = player.pos.x - (hx * c + hz * s), wz = player.pos.z - (-hx * s + hz * c), wy = player.camY ?? player.pos.y;
    if (Math.abs(wx - lastW.x) + Math.abs(wy - lastW.y) + Math.abs(wz - lastW.z) < 1e-4 && rigYaw === lastYaw) return;
    lastW.set(wx, wy, wz); lastYaw = rigYaw;
    T.makeTranslation(wx, wy, wz).multiply(R.makeRotationY(rigYaw));
    M.copy(T).invert().decompose(P, Q, S);
    renderer.xr.setReferenceSpace(baseRef.getOffsetReferenceSpace(new XRRigidTransform({ x: P.x, y: P.y, z: P.z }, { x: Q.x, y: Q.y, z: Q.z, w: Q.w })));
  }

  return { update, place, end() { if (session) session.end(); }, get presenting() { return !!session; } };
}
