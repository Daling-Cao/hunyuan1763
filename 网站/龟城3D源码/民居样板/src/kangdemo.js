import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { CSS2DRenderer, CSS2DObject } from 'three/addons/renderers/CSS2DRenderer.js';
import { buildKangDetail } from './kang.js';

// =====================================================================
// 火炕讲解：剖开看构造，一步一步演示从烧火到排烟
// openKangDemo(M, { L, W })：全屏打开；关掉回到原来的页面
// =====================================================================
const STEPS = [
  { t: '火炕的构造', d: '火炕是晋北人家冬天取暖、睡觉的地方。它不是实心的：炕面底下是一条条空的「炕洞」，灶里烧火的热烟从炕洞里走一遍，把整铺炕烤热，最后从烟囱出去。一顿饭的火，既做了饭，又暖了炕。点「下一步」一步步看。',
    v: 'all', reach: -1, labels: ['灶门', '灶膛', '锅', '风箱', '喉眼', '落灰坑', '炕洞', '洞墙', '炕坯', '烟道口', '烟囱', '闸板'] },
  { t: '1 抱柴点火', d: '柴火放进灶膛，架在炉箅子上点着。炉箅子底下是空的：风从下面进来，烧完的灰从缝里漏下去。', v: 'fire', fire: 1, reach: -1, labels: ['灶门', '灶膛', '炉箅子'] },
  { t: '2 拉风箱', d: '风箱是一只长木箱，里面一块活塞板。拉杆一推一拉，风就从箱口吹进灶膛（蓝色小点是吹进去的风），火越烧越旺。', v: 'bellows', fire: 1, bellows: 1, reach: -1, labels: ['风箱', '风箱拉杆', '灶膛'] },
  { t: '3 烧锅做饭', d: '火苗舔着锅底，锅里做饭、烧水。做饭的火和烧炕的火是同一把火，一点柴都不浪费。', v: 'pot', fire: 1, bellows: 1, steam: 1, reach: 2, labels: ['锅', '灶膛'] },
  { t: '4 热烟进喉眼', d: '灶膛靠炕的那面墙上有个口，叫「喉眼」。烟囱一直往上抽，热烟就被吸进炕里，不会从灶门倒冒出来。', v: 'throat', fire: 1, bellows: 1, steam: 1, reach: 4, labels: ['喉眼', '灶膛'] },
  { t: '5 落灰坑', d: '进了炕头先是一个比地面还低的坑。热烟在这里撞上一道矮挡墙，速度慢下来，烟里带的灰就落进坑里，炕洞不容易堵。过几年掏一次灰。', v: 'pit', fire: 1, bellows: 1, steam: 1, reach: 5, ash: 1, labels: ['落灰坑', '挡墙', '喉眼'] },
  { t: '6 走炕洞', d: '热烟分进一条条炕洞，从炕头往炕梢走。洞墙用土坯立着砌，上面盖一块块炕坯。热烟把炕坯从下往上烤热，泥面、炕席也跟着热起来——看炕席颜色慢慢变暖。', v: 'chan', fire: 1, bellows: 1, steam: 1, reach: 8, ash: 1, heat: 1, labels: ['炕洞', '洞墙', '炕坯', '炕头', '炕梢'] },
  { t: '7 进烟囱', d: '走到炕梢，烟已经凉了不少。炕梢后墙上有个烟道口，烟从这里拐进烟囱。烟囱越高、里面的烟越热，往上抽得越有劲。', v: 'chim', fire: 1, bellows: 1, steam: 1, reach: 12, ash: 1, heat: 1, labels: ['烟道口', '烟囱', '闸板'] },
  { t: '8 房顶冒烟', d: '烟从房顶的烟囱口冒出去。冬天清早，家家房顶冒烟，就是在烧火做饭、烧炕。', v: 'smoke', fire: 1, bellows: 1, steam: 1, reach: 13, ash: 1, heat: 1, smoke: 1, labels: ['烟囱', '房顶'] },
  { t: '9 炕热了', d: '炕头离灶近，最热，一般让老人、孩子睡；炕梢温和一些。整铺炕像一块大暖砖，烧一阵能热好几个钟头。', v: 'heat', fire: 1, steam: 1, reach: 13, ash: 1, heat: 2, smoke: 1, labels: ['炕头', '炕梢', '炕席'] },
  { t: '10 封火保温', d: '晚上火快灭了，把烟囱里的闸板推进去，烟道关住，热气就留在炕洞里，一夜炕都是温的。要等灶里的火烧尽了才能关闸板，不然烟会倒灌进屋，煤烟中毒很危险。', v: 'damper', fire: 0.25, reach: 13, slow: 1, ash: 1, heat: 2, damper: 1, labels: ['闸板', '烟囱'] },
];

export function openKangDemo(M, { L = 2.7, W = 1.85, standalone = false } = {}) {
  window.__kangOpen = true;
  const box = document.createElement('div'); box.id = 'kangDemo';
  box.innerHTML = `<style>
  #kangDemo{position:fixed;inset:0;z-index:50;background:#2a2622;font-family:"Microsoft YaHei","PingFang SC",sans-serif}
  #kangDemo .panel{position:absolute;left:14px;top:14px;width:360px;background:rgba(30,26,22,.9);color:#f1e8d6;padding:12px 14px;border-radius:8px;font-size:14px;line-height:1.7;z-index:3}
  #kangDemo h2{font-size:17px;margin:0 0 4px}#kangDemo .d{min-height:118px}
  #kangDemo button{background:#5b2f20;color:#f6ead0;border:1px solid #8a5a3c;border-radius:5px;padding:5px 10px;margin:6px 6px 0 0;cursor:pointer;font-size:13px}
  #kangDemo button.on{background:#a8572f}#kangDemo .bar{display:flex;gap:3px;margin-top:8px}#kangDemo .bar i{flex:1;height:5px;background:#5a4a3c;border-radius:2px;cursor:pointer}#kangDemo .bar i.on{background:#e0a050}
  #kangDemo .lab{color:#fff;background:rgba(40,30,20,.82);border:1px solid #c9a24a;border-radius:4px;padding:1px 6px;font-size:13px;white-space:nowrap;pointer-events:none;transform:translateY(-14px)}
  #kangDemo .lab.hi{background:#a8572f;border-color:#ffd27a}
  #kangDemo .close{position:absolute;right:14px;top:14px;z-index:3}
  </style>
  <div class="panel"><h2></h2><div class="d"></div>
  <div><button data-a="prev">◀ 上一步</button><button data-a="next">下一步 ▶</button><button data-a="play">自动播放</button></div>
  <div><button data-a="cut" class="on">剖开</button><button data-a="names">全部名称</button></div><div class="bar"></div>
  <div style="opacity:.65;font-size:12px;margin-top:6px">左键转、右键平移、滚轮缩放。示意复原：晋北一带常见的条洞炕。</div></div>
  ${standalone ? '' : '<button class="close" data-a="close">✕ 关闭讲解</button>'}`;
  document.body.appendChild(box);
  const renderer = new THREE.WebGLRenderer({ antialias: true }); renderer.setPixelRatio(Math.min(devicePixelRatio, 2)); renderer.setSize(innerWidth, innerHeight);
  renderer.localClippingEnabled = true; renderer.shadowMap.enabled = true; renderer.toneMapping = THREE.ACESFilmicToneMapping;
  box.appendChild(renderer.domElement);
  const labR = new CSS2DRenderer(); labR.setSize(innerWidth, innerHeight); Object.assign(labR.domElement.style, { position: 'absolute', top: '0', left: '0', pointerEvents: 'none', zIndex: 2 }); box.appendChild(labR.domElement);
  const scene = new THREE.Scene(); scene.background = new THREE.Color('#3a342e');
  const camera = new THREE.PerspectiveCamera(45, innerWidth / innerHeight, 0.02, 100);
  scene.add(new THREE.HemisphereLight('#f4ece0', '#4a4038', 1.2));
  const key = new THREE.DirectionalLight('#fff4e0', 1.8); key.position.set(3, 6, 5); key.castShadow = true; key.shadow.mapSize.set(2048, 2048); Object.assign(key.shadow.camera, { left: -5, right: 5, top: 5, bottom: -5 }); scene.add(key);
  const K = buildKangDetail(M, { L, W }); scene.add(K.root);
  const fireLight = new THREE.PointLight('#ff8a30', 0, 3, 1.5); fireLight.position.set(-0.5, 0.4, K.zc); scene.add(fireLight);

  // —— 火苗 ——
  const flames = new THREE.Group(), fm = new THREE.MeshStandardMaterial({ color: '#ffb030', emissive: '#ff6a00', emissiveIntensity: 2, transparent: true, opacity: 0.85 });
  for (let i = 0; i < 7; i++) { const c = new THREE.Mesh(new THREE.ConeGeometry(0.05 + Math.random() * 0.03, 0.25, 8), fm); c.position.set(-0.68 + i * 0.06, 0.36, K.zc - 0.15 + (i % 3) * 0.12); c.userData.ph = Math.random() * 6; flames.add(c); }
  scene.add(flames);
  // —— 粒子：一张圆点贴图 ——
  const dot = (() => { const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d'); const gr = g.createRadialGradient(32, 32, 0, 32, 32, 32); gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.fillRect(0, 0, 64, 64); return new THREE.CanvasTexture(c); })();
  const points = (n, size, color = null) => {
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(new Float32Array(n * 3), 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(new Float32Array(n * 3).fill(1), 3));
    const m = new THREE.PointsMaterial({ size, map: dot, vertexColors: true, transparent: true, depthWrite: false, opacity: 0.95 }); if (color) m.color.set(color);
    const p = new THREE.Points(g, m); p.frustumCulled = false; scene.add(p); return p;
  };
  // 热烟：每条炕洞一条折线
  const polys = K.paths.map(pts => { const cum = [0]; for (let i = 1; i < pts.length; i++) cum.push(cum[i - 1] + pts[i].distanceTo(pts[i - 1])); return { pts, cum }; });
  const at = (pl, s, out) => { const { pts, cum } = pl; let i = 1; while (i < cum.length - 1 && cum[i] < s) i++; const t = Math.min(1, Math.max(0, (s - cum[i - 1]) / (cum[i] - cum[i - 1]))); return out.copy(pts[i - 1]).lerp(pts[i], t); };
  const NG = 520, gas = points(NG, 0.1), gs = Array.from({ length: NG }, (_, i) => ({ c: i % polys.length, s: -Math.random() * 3, v: 0.9 + Math.random() * 0.4, j: new THREE.Vector3((Math.random() - 0.5) * 0.08, (Math.random() - 0.5) * 0.06, (Math.random() - 0.5) * 0.08) }));
  const air = points(60, 0.045, '#8fd0ff'), as = Array.from({ length: 60 }, () => ({ s: Math.random() * 1.2 }));
  const airPl = (() => { const pts = K.air, cum = [0]; for (let i = 1; i < pts.length; i++) cum.push(cum[i - 1] + pts[i].distanceTo(pts[i - 1])); return { pts, cum }; })();
  const smoke = points(160, 0.22), sm = Array.from({ length: 160 }, () => ({ t: Math.random() * 4 }));
  const steam = points(60, 0.09), st = Array.from({ length: 60 }, () => ({ t: Math.random() * 2 }));
  const ashP = points(50, 0.03, '#b8b2a8'), ap = Array.from({ length: 50 }, () => ({ t: Math.random() }));
  const cHot = new THREE.Color(1, 0.85, 0.35), cMid = new THREE.Color(1, 0.45, 0.12), cCool = new THREE.Color(0.7, 0.35, 0.22), cGrey = new THREE.Color(0.62, 0.6, 0.58), tmpC = new THREE.Color(), v3 = new THREE.Vector3();
  const colAt = f => f < 0.25 ? tmpC.copy(cHot).lerp(cMid, f / 0.25) : f < 0.65 ? tmpC.copy(cMid).lerp(cCool, (f - 0.25) / 0.4) : tmpC.copy(cCool).lerp(cGrey, Math.min(1, (f - 0.65) / 0.2));

  // —— 名称标注 ——
  const labels = {};
  for (const [name, p] of Object.entries(K.anchors)) { const el = document.createElement('div'); el.className = 'lab'; el.textContent = name; const o = new CSS2DObject(el); o.position.copy(p); scene.add(o); labels[name] = o; }

  // —— 镜头 ——
  const orbit = new OrbitControls(camera, renderer.domElement); orbit.enableDamping = true;
  const VIEWS = {
    all: [[L / 2 + 2.4, 2.6, W + 3.0], [L / 2 - 0.6, 0.5, W / 2]], fire: [[-0.3, 1.0, W + 1.5], [-0.5, 0.35, K.zc]], bellows: [[-1.3, 1.3, W + 1.6], [-1.2, 0.3, K.zc]],
    pot: [[-0.1, 1.7, W + 1.2], [-0.48, 0.75, K.zc]], throat: [[0.7, 1.3, W + 1.1], [0.05, 0.3, K.zc]], pit: [[1.0, 1.1, W + 0.9], [0.3, 0.0, K.zc]],
    chan: [[L / 2, 2.2, W + 1.7], [L / 2, 0.3, W / 2]], chim: [[L + 0.9, 1.7, 2.3], [L - 0.3, 1.0, -0.25]], smoke: [[L + 2.6, 3.4, 3.2], [L - 0.25, 3.3, -0.25]],
    heat: [[L / 2, 2.8, W + 2.2], [L / 2, 0.6, W / 2]], damper: [[L + 0.7, 1.75, 1.6], [L - 0.25, 1.2, -0.3]],
  };
  let camGoal = null;
  const goView = v => { const [p, t] = VIEWS[v]; camGoal = { p: new THREE.Vector3(...p), t: new THREE.Vector3(...t), k: 0 }; };
  camera.position.set(...VIEWS.all[0]); orbit.target.set(...VIEWS.all[1]);
  orbit.addEventListener('start', () => camGoal = null);

  // —— 剖开 / 合上 ——
  let cutOn = true, allNames = false;
  function setCut(on) {
    cutOn = on; for (const [m, pl] of K.mats.values()) { m.clippingPlanes = on ? [pl] : null; m.needsUpdate = true; }
    for (const n of ['炕墙', '泥面', '炕席', '炕沿']) K.parts[n].visible = !on || n === '炕席' && false;
    K.parts['炕席'].visible = !on; box.querySelector('[data-a=cut]').classList.toggle('on', on); box.querySelector('[data-a=cut]').textContent = on ? '剖开' : '合上';
  }
  // —— 步骤 ——
  let step = 0, playing = false, stepTime = 0;
  const bar = box.querySelector('.bar'); bar.innerHTML = STEPS.map((_, i) => `<i data-i="${i}"></i>`).join('');
  function go(i) {
    step = Math.max(0, Math.min(STEPS.length - 1, i)); stepTime = 0; const S = STEPS[step];
    box.querySelector('h2').textContent = S.t; box.querySelector('.d').textContent = S.d; goView(S.v);
    [...bar.children].forEach((e, k) => e.classList.toggle('on', k <= step));
    for (const [n, o] of Object.entries(labels)) { o.visible = allNames || S.labels.includes(n); o.element.classList.toggle('hi', S.labels.includes(n) && step > 0); }
    if (step === 9) heat = Math.max(heat, 0.75);
  }
  box.addEventListener('click', e => {
    const a = e.target.dataset.a, i = e.target.dataset.i;
    if (i != null) { playing = false; go(+i); }
    if (a === 'prev') { playing = false; go(step - 1); } if (a === 'next') { playing = false; go(step + 1); }
    if (a === 'play') { playing = !playing; if (playing && step === STEPS.length - 1) go(0); e.target.classList.toggle('on', playing); }
    if (a === 'cut') setCut(!cutOn);
    if (a === 'names') { allNames = !allNames; e.target.classList.toggle('on', allNames); go(step); }
    if (a === 'close') close();
  });
  // —— 炕席热度 ——
  let heat = 0, drawnHeat = -1, damperOpen = 0.33;
  const hc = K.heat.canvas, hg = hc.getContext('2d');
  function drawHeat() {
    hg.fillStyle = '#c3a466'; hg.fillRect(0, 0, hc.width, hc.height);
    hg.strokeStyle = 'rgba(120,90,40,.35)'; hg.lineWidth = 1; for (let x = 0; x < hc.width; x += 6) { hg.beginPath(); hg.moveTo(x, 0); hg.lineTo(x + 30, hc.height); hg.stroke(); }   // 席纹
    for (let x = 0; x < hc.width; x++) { const f = x / hc.width, t = heat * (1 - 0.55 * f); hg.fillStyle = `rgba(${230},${Math.round(120 - 70 * t)},${40},${0.62 * t})`; hg.fillRect(x, 0, 1, hc.height); }
    K.heat.tex.needsUpdate = true; drawnHeat = heat;
  }
  drawHeat(); setCut(true); go(0);

  const clock = new THREE.Clock(); let alive = true, T = 0;
  function loop() {
    if (!alive) return;
    const dt = Math.min(clock.getDelta(), 0.05); T += dt; stepTime += dt; const S = STEPS[step];
    if (playing && stepTime > (step === 0 ? 9 : 8)) { if (step < STEPS.length - 1) go(step + 1); else { playing = false; box.querySelector('[data-a=play]').classList.remove('on'); } }
    if (camGoal) { camGoal.k = Math.min(1, camGoal.k + dt * 1.2); const e = 1 - Math.pow(1 - camGoal.k, 3); camera.position.lerp(camGoal.p, e * 0.15 + 0.02); orbit.target.lerp(camGoal.t, e * 0.15 + 0.02); if (camGoal.k >= 1 && camera.position.distanceTo(camGoal.p) < 0.01) camGoal = null; }
    orbit.update();
    // 火
    const fire = S.fire || 0; flames.visible = fire > 0;
    flames.children.forEach(c => { const f = 0.75 + 0.35 * Math.sin(T * 9 + c.userData.ph) + 0.15 * Math.sin(T * 23 + c.userData.ph * 2); c.scale.set(fire, fire * f * (S.bellows ? 1.3 : 1), fire); c.position.y = 0.23 + 0.12 * fire * f; });
    fm.color.set(fire < 0.5 ? '#c03010' : '#ffb030'); fireLight.intensity = fire * (3 + Math.sin(T * 13) * 0.8) * (S.bellows ? 1.4 : 1);
    // 风箱
    K.piston.position.x = S.bellows ? Math.sin(T * 3) * 0.22 : 0;
    // 闸板：开 = 拉出来
    damperOpen += ((S.damper ? 0 : 0.33) - damperOpen) * Math.min(1, dt * 2); K.damper.position.x = damperOpen;
    // 热烟
    const reachIdx = S.reach, slow = S.slow ? 0.12 : 1;
    const pos = gas.geometry.attributes.position, col = gas.geometry.attributes.color;
    for (let i = 0; i < NG; i++) {
      const g = gs[i], pl = polys[g.c], total = pl.cum.at(-1), lim = reachIdx < 0 ? -1 : pl.cum[Math.min(reachIdx, pl.cum.length - 1)];
      if (lim < 0 || fire <= 0 && !S.slow) { pos.setXYZ(i, 0, -50, 0); continue; }
      g.s += dt * g.v * slow; const sMax = S.damper ? Math.min(lim, pl.cum[11]) : lim;
      if (g.s > sMax) g.s = -Math.random() * (sMax > 3 ? 1.2 : 0.4);
      if (g.s < 0) { pos.setXYZ(i, 0, -50, 0); continue; }
      at(pl, g.s, v3).add(g.j); pos.setXYZ(i, v3.x, v3.y, v3.z); const c = colAt(g.s / total); col.setXYZ(i, c.r, c.g, c.b);
    }
    pos.needsUpdate = col.needsUpdate = true;
    // 风
    const ap2 = air.geometry.attributes.position; const aT = airPl.cum.at(-1);
    for (let i = 0; i < as.length; i++) { if (!S.bellows) { ap2.setXYZ(i, 0, -50, 0); continue; } as[i].s = (as[i].s + dt * 0.7) % aT; at(airPl, as[i].s, v3); ap2.setXYZ(i, v3.x, v3.y + (Math.random() - 0.5) * 0.03, v3.z + (Math.random() - 0.5) * 0.06); }
    ap2.needsUpdate = true;
    // 烟囱口的烟
    const sp = smoke.geometry.attributes.position, sc = smoke.geometry.attributes.color;
    for (let i = 0; i < sm.length; i++) { const q = sm[i]; if (!S.smoke) { sp.setXYZ(i, 0, -50, 0); continue; } q.t += dt; if (q.t > 4) q.t = 0; const t = q.t; sp.setXYZ(i, K.chimTop.x + t * 0.25 + Math.sin(i + t) * 0.08 * t, K.chimTop.y + t * 0.55, K.chimTop.z + Math.cos(i * 1.7) * 0.07 * t); const g2 = 0.55 + t * 0.08; sc.setXYZ(i, g2, g2, g2); }
    sp.needsUpdate = sc.needsUpdate = true;
    // 锅上的热气
    const tp = steam.geometry.attributes.position;
    for (let i = 0; i < st.length; i++) { const q = st[i]; if (!S.steam) { tp.setXYZ(i, 0, -50, 0); continue; } q.t += dt * 0.8; if (q.t > 2) q.t = 0; const a = i * 2.4; tp.setXYZ(i, K.potTop.x + Math.cos(a) * 0.2 + q.t * 0.05, K.potTop.y + q.t * 0.45, K.potTop.z + Math.sin(a) * 0.2); }
    tp.needsUpdate = true;
    // 落灰
    const pp = ashP.geometry.attributes.position;
    for (let i = 0; i < ap.length; i++) { const q = ap[i]; if (!S.ash || fire <= 0.3) { pp.setXYZ(i, 0, -50, 0); continue; } q.t += dt * 0.6; if (q.t > 1) q.t = 0; pp.setXYZ(i, 0.2 + (i % 7) * 0.04, 0.3 - q.t * 0.38, 0.25 + (i % 11) / 11 * (W - 0.5)); }
    pp.needsUpdate = true;
    K.root.getObjectByName('垫土').children.at(-1).scale.y = 0.03 + Math.min(0.05, T * 0.0004);
    // 炕热
    if (S.heat) heat = Math.min(1, heat + dt * (S.heat === 2 ? 0.12 : 0.06) * (S.damper ? 0 : 1)); else if (step < 6) heat = Math.max(0, heat - dt * 0.2);
    if (Math.abs(heat - drawnHeat) > 0.01) drawHeat();
    renderer.render(scene, camera); labR.render(scene, camera);
    requestAnimationFrame(loop);
  }
  loop();
  const onResize = () => { camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix(); renderer.setSize(innerWidth, innerHeight); labR.setSize(innerWidth, innerHeight); };
  addEventListener('resize', onResize);
  const stopKeys = e => e.stopPropagation(); box.addEventListener('keydown', stopKeys);
  function close() { alive = false; window.__kangOpen = false; removeEventListener('resize', onResize); renderer.dispose(); box.remove(); }
  
  window.__kangGo = go; window.__kangCut = setCut; window.__kangView = (p, t) => { camGoal = null; camera.position.set(...p); orbit.target.set(...t); };
  return { close, go };
}
