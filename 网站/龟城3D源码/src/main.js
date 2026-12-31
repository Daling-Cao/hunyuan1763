import {makeGuide} from './wenmiao-guide.js';
import { createPerformanceMonitor } from './performanceMonitor.js';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { CSS2DRenderer, CSS2DObject } from 'three/addons/renderers/CSS2DRenderer.js';
import { Sky } from 'three/addons/objects/Sky.js';
import { makeMaterials } from './materials.js';
import { W } from './city.js';
import { mergeStatic } from './merge.js';
import { buildMinju, setMinjuLite } from './minju.js';
import { loadMinjuAssets } from './minjuAssets.js';
import { placeShopJars } from './shopJars.js';
import { makePlayer, walkController } from './player.js';
import { allowPeopleLoading } from './people.js';
import { makeCollider } from './collide.js';
import { zcheck } from './zcheck.js';
import { GLTFExporter } from 'three/addons/exporters/GLTFExporter.js';
import { loadBuilding } from './glb.js';
import { DETAILED, GROUPS } from './registry.js';
import { HISTORY } from './history.js';
import { makeWeather } from './weather.js';
import { buildCommerce } from './commerce.js';
import { makeShopDoors, updateShopGoods } from './shopInterior.js';
import { createGame, HOUSE_PRICE } from './game.js';
import { createLandmarkNight } from './landmarkNight.js';
import { createTouch, IS_TOUCH } from './touch.js';
import { createXR } from './xr.js';
import { buildNPCs, bubbleTexture } from './npcs.js';
import { buildWestStreet } from './westStreet.js';
import { buildStreetSigns } from './streetSigns.js';
import { buildFenche, FENCHE_NOTE } from './fenche.js';
import { createQuests } from './quests.js';
import { createHaul } from './haul.js';
import { inPoly as inPolyPt } from '../民居样板/src/plan.js';
import { RICH_QUARTERS } from '../民居样板/src/streetdb.js';
import { openKangDemo } from '../民居样板/src/kangdemo.js';
import { describeHouse } from '../民居样板/src/desc.js';
import { FURN } from '../民居样板/src/types.js';
import { begin } from '../民居样板/src/kit.js';

async function startCity() {
const $ = id => document.getElementById(id);
const T0 = performance.now(); window.__t = {}; const mark = k => (window.__t[k] = Math.round(performance.now() - T0));
const status = $('loading');
status.textContent = '正在读取龟城模型…';
status.classList.remove('hide');
const assets = await loadMinjuAssets();
const { baked } = assets;
mark('preparedModels');
status.classList.add('hide');
const V = (x, y, z) => new THREE.Vector3(x, y, z);
const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setPixelRatio(Math.min(devicePixelRatio, IS_TOUCH ? 1 : 1.5));
// 自动降分辨率：连续卡（每帧超过约 24 毫秒）就把画面分辨率调低一点，流畅了再慢慢调回去。电脑好的不受影响。
const PR_MAX = Math.min(devicePixelRatio, IS_TOUCH ? 1.25 : 1.5); let prNow = IS_TOUCH ? Math.min(PR_MAX, 1) : PR_MAX,   // 手机、平板：画面分辨率压低一点，省电不发烫
  frameT = 0, frameN = 0;
function autoRes(dt) {
  if (renderer.xr.isPresenting) return;   // 头显里分辨率由 XR 自己管
  frameT += Math.min(dt, 0.1); frameN++; if (frameT < 2) return;
  const avg = frameT / frameN * 1000; frameT = 0; frameN = 0;
  let next = prNow;
  if (avg > 24 && prNow > 0.6) next = Math.max(0.6, prNow - 0.15); else if (avg < 14 && prNow < PR_MAX) next = Math.min(PR_MAX, prNow + 0.1);
  if (next !== prNow) { prNow = next; renderer.setPixelRatio(prNow); renderer.setSize(innerWidth, innerHeight); }
}
window.__res = () => prNow;
renderer.setSize(innerWidth, innerHeight);
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap; renderer.shadowMap.autoUpdate = false; // 场景是静态的：只在有东西动时才重画阴影
let shadowDirty = 2; window.__dirty = () => (shadowDirty = 2);
renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 0.55;
renderer.localClippingEnabled = true;
$('app').appendChild(renderer.domElement);
const labelRenderer = new CSS2DRenderer();
labelRenderer.setSize(innerWidth, innerHeight); labelRenderer.domElement.className = 'labels';
$('app').appendChild(labelRenderer.domElement);

const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(42, innerWidth / innerHeight, 0.5, 9000);
const controls = new OrbitControls(camera, renderer.domElement);
controls.enableDamping = true; controls.maxPolarAngle = Math.PI * 0.495; controls.minDistance = 6; controls.maxDistance = 2600;

// ———— 天空与光照 ————
const sky = new Sky(); sky.scale.setScalar(8000); scene.add(sky);
const su = sky.material.uniforms; su.turbidity.value = 2.2; su.rayleigh.value = 2.4; su.mieCoefficient.value = 0.003; su.mieDirectionalG.value = 0.86;   // 晴天：天更蓝（白云由 weather.js 的云层画）
const sun = new THREE.Vector3();
const dir = new THREE.DirectionalLight('#fff3e2', 2.6); dir.castShadow = true; dir.shadow.mapSize.set(IS_TOUCH ? 1024 : 2048, IS_TOUCH ? 1024 : 2048); dir.shadow.bias = -0.0004; dir.shadow.normalBias = 0.04;
scene.add(dir, dir.target);
const hemi = new THREE.HemisphereLight('#cfe0ff', '#8a7660', 0.55); scene.add(hemi);
const pmrem = new THREE.PMREMGenerator(renderer);
let envDay, envNight;
function setSun(elev, azim) { sun.setFromSphericalCoords(1, THREE.MathUtils.degToRad(90 - elev), THREE.MathUtils.degToRad(azim)); su.sunPosition.value.copy(sun); }
function makeEnv() { const s = new THREE.Scene(); s.add(sky.clone()); return pmrem.fromScene(s).texture; }
scene.environmentIntensity = 0.55;
scene.fog = new THREE.Fog('#c9d6e3', 900, 4200);

// ———— 古城 + 精细建筑 ————
mark('renderer+sky'); const M = makeMaterials(); mark('materials');
for (const k in M) if (M[k] && M[k].isMaterial && !M[k].name) M[k].name = k;   // 材质起名，闪烁检查报告里认得出
const mapTex = new THREE.TextureLoader().load(window.MAP_DATA_URL); mapTex.colorSpace = THREE.SRGBColorSpace; mapTex.anisotropy = 8;
const detailedIds = new Set(DETAILED.map(d => d.id));
// 别名：一个模型同时算作名录里的另一项（圆觉寺的寺院和塔做在一起）
const aliasOf = {}; for (const d of DETAILED) for (const a of d.aliases || []) aliasOf[a] = d.id;
for (const a in aliasOf) detailedIds.add(a);
const { city, labels, mapPlane, earth, wall, solids, CM, streets, commerceAvoid } = assets.attachCity(scene, M, mapTex);
for (const k in CM) if (CM[k]?.isMaterial && !CM[k].name) CM[k].name = 'city.' + k;
mark('city');
const shopDoors=makeShopDoors(M);   // 西关街和城内所有铺子的门（E 开关）
const westStreet=buildWestStreet(scene,M,shopDoors,baked);mergeStatic(westStreet.root);
// 民居和大街铺子：按街坊规划（民居样板/src/plan.js）摆；大街两侧铺子用民居样板的铺面房型（minju.js）
// 让开精细建筑、地标、西关街，以及州衙门前的空地和摊位
const houses = buildMinju(scene, { ...assets, extraLots: westStreet.lots, water: CM.water });
const commerce=buildCommerce(scene,M,commerceAvoid,shopDoors,houses.shops);solids.push(...commerce.solids);mergeStatic(commerce.root);
const shopJars = placeShopJars(scene, houses, assets.jarModels, solids);
shopDoors.finalize();
const npcStreets = streets.slice();   // 路人只走大街和南北巷（东西小巷太窄）
const signs = buildStreetSigns(scene, { alleys: houses.plan.alleys, avoid: commerceAvoid });   // 街名：地图上标名字，路口立木头指路牌
mark('houses');
labels.push({id:'weststreet',text:'西关街 · 漫游景点',pos:westStreet.center.clone().setY(14),kind:'place',note:'清末至民国前期商业环境推定复原，点击直接进入街内步行。'});
const npcs=buildNPCs(scene,M,commerce,westStreet,npcStreets);
const fenche = buildFenche(scene, houses);   // 掏粪的：推着粪车在小巷里挨家掏茅厕
const weather = makeWeather({ scene, camera, controls, sky, dir, hemi, CM, city, skip: [mapPlane.material], renderer, hideForCover: () => [npcs.root, player.g, mapPlane] }); const info = {}; for (const l of labels) info[l.id] = l;

// 精细建筑按需加载：打开页面时先不生成，用到哪座（选中、走近、后台空闲时）才加载哪座。
// 网页放在服务器上（http://）时读预先生成好的 models/<id>.glb；双击打开（file://）读不了旁边的文件，就现场生成。
// 网址加 ?noglb=1 可以强制现场生成（改了建筑源码、还没重新导出 GLB 时用来对比）。
const GLB_VER = '__GLBVER__';                                         // build.py 换成这次导出的版本号，浏览器缓存才会更新
const useGlb = location.protocol !== 'file:' && !new URLSearchParams(location.search).get('noglb');
const built = {}; // id → { def, root, layers, P, ready, loading }
for (const def of DETAILED) {
  const at = info[def.id]; if (!at) { console.warn('city.js 里找不到位置：', def.id); continue; }
  const P = V(at.pos.x, 0, at.pos.z);
  const root = new THREE.Group(); root.position.copy(P); root.rotation.y = def.rotY ?? at.rotY ?? 0; scene.add(root);
  if (def.plaza) { const pz = new THREE.Mesh(new THREE.PlaneGeometry(...def.plaza), M.paving); pz.rotation.x = -Math.PI / 2; pz.position.set(P.x, 0.11, P.z); pz.receiveShadow = true; scene.add(pz); }
  built[def.id] = { def, root, layers: [], P, cut: false, curLayer: -1, exploded: false, ready: false, loading: null };
}
const totalBuilt = Object.keys(built).length;
let doneBuilt = 0, colDirty = false;
const loadingNow = new Set();
const failedBuildings = new Set(); let lastLoadMs = null;
// 步行碰撞用的静态网格：选中细看的那座民居（temp）不在这里，它按「会动的」算（minju.js 的 dyn）
const colRoots = () => [westStreet.root, commerce.root, signs.root, ...Object.values(built).filter(b => !b.def.temp).map(b => b.root)];
function showLoading() {
  const el = $('loading'); const names = [...loadingNow].map(id => built[id].def.name);
  el.classList.toggle('hide', !names.length);
  if (names.length) el.textContent = `正在加载古建 (${doneBuilt}/${totalBuilt})：${names.slice(0, 3).join('、')}${names.length > 3 ? '…' : ''}`;
}
const afterPaint = () => new Promise(resolve => requestAnimationFrame(resolve));
let attachChain = Promise.resolve();
function ensure(id) {
  const b = built[id]; if (!b) return Promise.resolve(null);
  if (!b.loading) {
    failedBuildings.delete(id); loadingNow.add(id); showLoading();
    const t0 = performance.now();
    b.loading = window.__hunyuanLoadModel(b.def.id, url => loadBuilding(b.def, M, url, GLB_VER), useGlb ? `models/${b.def.id}.glb?v=${GLB_VER}` : null)
      .then(res => {
        // 网络下载与几何解码并行完成，挂入场景按每帧一座排队，避免同帧上传多份网格造成卡顿
        attachChain = attachChain.then(async () => {
          const { layers, source } = res;
          layers.forEach(l => { b.root.add(l.group); l.off = 0; l.drop = 0; l.shown = true; });
          b.layers = layers; b.curLayer = layers.length - 1; b.ready = true; b.source = source;
          if (!b.def.temp) { doneBuilt++; lastLoadMs = performance.now() - t0; }
          streetLighting.register(b.root); landmarkNight.register(b);
          window.__t['load_' + id] = Math.round(performance.now() - t0) + (source === 'glb' ? ' glb' : ' build');
          shadowDirty = 2;
          if (walk.active) colDirty = true;
          await afterPaint();
        });
        return attachChain.then(() => b);
      })
      .catch(e => { failedBuildings.add(id); console.error(b.def.name, '加载失败', e); b.loading = null; return null; })
      .finally(() => { loadingNow.delete(id); showLoading(); });
  }
  return b.loading;
}
// 4 路并发流式预加载：无人工休眠、不被鼠标/键盘操作打断；优先加载视线/人物附近与核心地标，随后自动预热民居精模
const coreLandmarks = new Set(['gulou', 'zhonglou', 'paifang', 'ximen', 'dongmen', 'nanmen', 'beijige']);
const largeModels = new Set(['wenmiao', 'zhouzhi']);
let preloading = false;
async function preloadMinjuDetails() {
  try { assets.loadTrees(); } catch {}
  const houseKeys = [...new Set(houses.lots.map(l => l.key))];
  let idx = 0;
  const worker = async () => {
    while (idx < houseKeys.length) {
      const key = houseKeys[idx++];
      if (houses.protos[key]?.full) continue;
      try { await assets.loadHouse(key); houses.invalidateLod?.(); } catch {}
      await afterPaint();
    }
  };
  await Promise.all([worker(), worker(), worker()]);
  mark('allMinjuLoaded');
  window.__allMinjuReady = true;
}
async function preload() {
  if (preloading) return;
  preloading = true;
  try {
    const pickNext = () => {
      const from = walk.active ? player.pos : controls.target;
      const left = Object.values(built).filter(b => !b.def.temp && !b.loading).sort((a, c) => {
        const da = a.P.distanceTo(from), dc = c.P.distanceTo(from);
        if (walk.active) {
          const nearA = da <= 260 ? 0 : 1, nearC = dc <= 260 ? 0 : 1;
          if (nearA !== nearC) return nearA - nearC;
        }
        const prio = b => largeModels.has(b.def.id) ? 2 : coreLandmarks.has(b.def.id) ? 0 : 1;
        const pa = prio(a), pc = prio(c);
        if (pa !== pc) return pa - pc;
        return da - dc;
      });
      return left[0] || null;
    };
    const worker = async () => {
      while (true) {
        const nextB = pickNext();
        if (!nextB) break;
        await ensure(nextB.def.id);
      }
    };
    await Promise.all([worker(), worker(), worker(), worker()]);
    mark('allBuildingsLoaded');
    window.__allBuildingsReady = true;
    void preloadMinjuDetails();
  } finally {
    preloading = false;
  }
}

mark('detailed');
// 夜景灯（跟着当前建筑走）
const nightLights = new THREE.Group(); scene.add(nightLights); nightLights.visible = false;
const spots = [];
for (const [sx, sz] of [[1, 1], [-1, 1], [1, -1], [-1, -1]]) { const sp = new THREE.SpotLight('#ffe2b8', 900, 60, 0.6, 0.6, 1.6); nightLights.add(sp, sp.target); spots.push([sp, sx, sz]); }
const innerLight = new THREE.PointLight('#ffcf7a', 60, 14, 1.5); nightLights.add(innerLight);
function placeNightLights(b) {
  const nl = b?.def.nightLights || { r: 14, h: 13 }; const P = b ? b.P : V(0, 0, 0);
  for (const [sp, sx, sz] of spots) { sp.position.set(P.x + sx * nl.r, 1, P.z + sz * nl.r); sp.target.position.set(P.x, nl.h, P.z); sp.distance = nl.r * 4.5; sp.intensity = 900 * Math.pow(nl.r / 14, 1.7); sp.angle = 0.5; sp.penumbra = 0.9; }
  innerLight.position.set(P.x, nl.h * 0.75, P.z);
}

// ———— 标签 ————
const labelObjs = {};
for (const l of labels) {
  const isDone = detailedIds.has(l.id);
  const el = document.createElement('div'); el.className = 'lbl ' + (isDone ? 'main' : l.kind); el.textContent = l.text;
  el.addEventListener('click', () => select(l.id));
  const o = new CSS2DObject(el); o.position.copy(l.pos); scene.add(o); labelObjs[l.id] = o;
}
// 地名标签：离得远只显示几座大地标，镜头拉近了才显示其余的（免得满屏都是字）
const DEBUG = new URLSearchParams(location.search).has('debug'); if (DEBUG) document.body.classList.add('debug');
const MAJOR = new Set(['gulou', 'zhonglou', 'wenmiao', 'zhouzhi', 'yuanjuesita', 'yongansi', 'dongmen', 'ximen', 'nanmen', 'beijige', 'weststreet']);
let labelsOn = true, labelNear = null;
function applyLabels() { for (const [id, o] of Object.entries(labelObjs)) o.visible = labelsOn && (labelNear || MAJOR.has(id)); }
function setLabels(v) { labelsOn = v; applyLabels(); }
function labelLOD() { const near = camera.position.y < 330; if (near !== labelNear) { labelNear = near; applyLabels(); } }

// ———— 名录 ————
const order = []; const seen = new Set();
for (const g of GROUPS) { const ids = g.ids.filter(id => info[id]); ids.forEach(i => seen.add(i)); order.push({ title: g.title, ids }); }
const rest = labels.map(l => l.id).filter(id => !seen.has(id)); if (rest.length) order.push({ title: '其它', ids: rest });
const total = order.reduce((n, g) => n + g.ids.length, 0);
$('progress').textContent = `已重建 ${detailedIds.size} / ${total} 座`;
$('progressBar').style.width = (100 * detailedIds.size / total) + '%';
const listEl = $('list');
for (const g of order) {
  const h = document.createElement('div'); h.className = 'grp'; h.textContent = g.title; listEl.appendChild(h);
  for (const id of g.ids) {
    const it = document.createElement('div'); it.className = 'item' + (detailedIds.has(id) ? ' done' : ''); it.dataset.id = id;
    it.innerHTML = `<span>${info[id].text}</span><i>${id==='weststreet'?'可漫游':detailedIds.has(id) ? '已重建' : '示意'}</i>`;
    it.onclick = () => select(id); listEl.appendChild(it);
  }
}
$('listToggle').onclick = () => document.body.classList.toggle('listOpen');

// ———— 动画工具 ————
const tweens = [];
const ease = t => t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
const bounce = t => { const n1 = 7.5625, d1 = 2.75; if (t < 1 / d1) return n1 * t * t; if (t < 2 / d1) return n1 * (t -= 1.5 / d1) * t + 0.75; if (t < 2.5 / d1) return n1 * (t -= 2.25 / d1) * t + 0.9375; return n1 * (t -= 2.625 / d1) * t + 0.984375; };
function tween(dur, fn, ez = ease, done) { tweens.push({ t0: performance.now(), dur, fn, ez, done }); }
function fly(pos, target, dur = 1800) { const p0 = camera.position.clone(), t0 = controls.target.clone(); tween(dur, k => { camera.position.lerpVectors(p0, pos, k); controls.target.lerpVectors(t0, target, k); }); }
let shadowRange = 520;
function setShadowRange(r, center) {
  shadowRange = r;
  shadowDirty = 2;
  const c = dir.shadow.camera; c.left = c.bottom = -r; c.right = c.top = r; c.near = 1; c.far = r * 6; c.updateProjectionMatrix();
  dir.target.position.copy(center); dir.position.copy(center).addScaledVector(sun, r * 3);
}

// ———— 视角状态 ————
let mode = 'city', cur = null, curId = null, mapOn = true, showLabels = true, night = false, autoRot = false, playTimer = null, building = false;
function syncMap() { mapPlane.visible = mapOn && mode === 'city'; earth.visible = !mapPlane.visible; }
function markList() { listEl.querySelectorAll('.item').forEach(e => e.classList.toggle('sel', e.dataset.id === curId)); }
function camFor(b) { const c = b.def.cam, e = b.exploded; const o = e ? c.explode : c.near, tc = c.tc || [0, 0]; return [b.P.clone().add(V(...o)), b.P.clone().add(V(tc[0], e ? c.explodeTargetY : c.targetY, tc[1]))]; }

function goCity() {
  stopPlay(); stopWalk(); mode = 'city'; cur = null; curId = null; markList();
  setShadowRange(520, V(0, 0, 0)); fly(V(260, 560, 820), V(10, 0, 30), 2200);
  document.body.classList.remove('tower', 'sketch'); setLabels(showLabels); $('card').classList.add('hide'); syncMap();
}
function focusCommerce(outside=false){
  if(outside)return overviewWestStreet();
  goCity();tweens.length=0;
  const c=outside?commerce.center:commerce.cityCenter;setShadowRange(outside?180:370,c);fly(c.clone().add(outside?V(180,160,220):V(180,210,320)),c.clone().add(V(0,3,0)),1600);
  $('card').classList.remove('hide','mini');$('card').classList.add('notabs');
  $('cardT').textContent=outside?'西关市井':'城内商业街';$('cardN').textContent='商业范围与店铺示意';
  $('cardD').textContent=outside?'州志记沙河两侧设市廛、命名顺成街。城外食肆、客店、杂货铺及棚摊为推定场景。':'沿东西大街分段设置'+commerce.interiors.length+'家铺子：城门口多车马大店、铁匠铺、粮店、客店；钟楼到鼓楼一带多茶馆、饭馆、药铺、布庄；中段杂货、酒、茶食和醋、油、染作坊；当铺开在当铺巷口。州衙门前留空地，设'+commerce.stalls.length+'座棚摊。铺面房子是晋北清末铺面楼的示意复原，门脸退后深浅不一、楼房平房相间；店址、字号、类型分配均为推定，不是1763年实测原貌。铺子避开古建筑、城门和巷口。';
  $('bname').textContent='商业生活 · 场景推定';setTab('struct');
  history.replaceState(null,'',outside?'?scene=commerce-west':'?scene=commerce');
}
$('bCommerce').onclick=()=>focusCommerce();$('bCommerceWest').onclick=()=>focusCommerce(true);
$('bNPCs').onclick=()=>{npcPref=!npcPref;if(!walk.active)npcs.root.visible=npcPref;$('bNPCs').classList.toggle('on',npcPref);$('bNPCs').textContent=npcPref?'街上人物 · 显示中':'街上人物 · 已隐藏';};
function showFencheCard() {
  $('card').classList.remove('hide', 'mini'); $('card').classList.add('notabs'); setTab('struct');
  $('cardT').textContent = '掏粪的'; $('cardN').textContent = `粪车 · 城里共 ${fenche.carts.length} 辆在小巷里走 · 示意`; $('bname').textContent = '人物与生活 · 场景示意';
  $('cardD').textContent = FENCHE_NOTE + ' 院子里的「茅厕」、客店饭馆大车店后面的「旱厕」点进院子以后都能点开看。';
}
$('bFenche').onclick = () => {
  goCity(); tweens.length = 0; const c = fenche.near(controls.target); if (!c) return;
  const p = c.pos.clone(); setShadowRange(50, p); fly(p.clone().add(V(9, 6.5, 11)), p.clone().add(V(0, 1, 0)), 1500); showFencheCard();
};
$('bNPCNear').onclick=()=>{
  goCity();tweens.length=0;npcPref=true;npcs.root.visible=true;$('bNPCs').classList.add('on');$('bNPCs').textContent='街上人物 · 显示中';
  const c=npcs.near();setShadowRange(55,c);fly(c.clone().add(V(5,3.8,7)),c.clone().add(V(0,1,0)),1500);
  $('card').classList.remove('hide','mini');$('card').classList.add('notabs');setTab('struct');
  $('cardT').textContent='市井百姓';$('cardN').textContent=npcs.actors.length+'名街上行人 · 人物素材 Quaternius（CC0）';
  $('cardD').textContent='城内人物与西关街行人、商贩共同组成市井场景。人物采用 Quaternius 免费人物素材（CC0），按清代城里人重新上色，衣装、发饰及活动为推定示意；当前没有人物对话和交易，西关街可按E查看店铺说明。';
  $('bname').textContent='人物与生活 · 场景示意';
};
function select(id, flying = false) {
  if(id==='weststreet')return startWestStreet();
  if (aliasOf[id]) id = aliasOf[id];
  if (walk.active && built[id]) return startWalkAt(id);
  stopPlay(); stopWalk(); curId = id; markList(); document.body.classList.remove('listOpen', 'findOpen');
  const b = built[id];
  if (b && !b.ready) {                                       // 还没加载：镜头先飞过去，加载好了再接着
    mode = 'tower'; cur = null; setShadowRange(40, b.P);
    const [p, t] = camFor(b); fly(p, t, 2400); setLabels(false); $('card').classList.add('hide');
    ensure(id).then(r => { if (r && curId === id && mode === 'tower' && !walk.active) select(id, true); });
    return;
  }
  if (b) {
    mode = 'tower'; cur = b; setShadowRange(b.def.shadowR || 40, b.def.shadowC || b.P); placeNightLights(b);
    if (!flying) { const [p, t] = camFor(b); fly(p, t, 2400); }
    document.body.classList.add('tower'); document.body.classList.remove('sketch'); setLabels(false);
    $('bExplode').textContent = b.exploded ? '合拢' : '拆解（爆炸图）'; $('bExplode').classList.toggle('on', b.exploded); $('bCut').classList.toggle('on', b.cut);
    showLayer(b.curLayer >= 0 ? b.curLayer : null); setTimeout(syncMap, 1200);
    $('bname').textContent = `${b.def.name} · ${b.def.era || ''}`; setTab(fillHistory(id) ? 'hist' : 'struct');
    if (!b.def.temp) history.replaceState(null, '', '?b=' + id);
    if (b.def.temp) { houseHint(); $('paneHist').prepend(houseActions()); }
  } else {
    mode = 'sketch'; cur = null; const l = info[id];
    setShadowRange(140, V(l.pos.x, 0, l.pos.z));
    fly(V(l.pos.x + 70, 75, l.pos.z + 95), V(l.pos.x, 4, l.pos.z), 2000);
    document.body.classList.remove('tower'); document.body.classList.add('sketch'); setLabels(showLabels); syncMap();
    $('card').classList.remove('hide'); $('cardT').textContent = l.text; $('cardN').textContent = '示意 · 待重建';
    $('cardD').textContent = (l.note ? l.note + ' ' : '') + '现在只是按州志图摆的示意体块，还没有精细重建。';
    $('bname').textContent = l.text; setTab(fillHistory(id) ? 'hist' : 'struct');
  }
}


// ———— 步行模式 ————
const player = makePlayer(scene);
const inPoly = (poly, x, z) => { let c = false; for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) { const a = poly[i], b = poly[j]; if (((a.y > z) !== (b.y > z)) && (x < (b.x - a.x) * (z - a.y) / (b.y - a.y) + a.x)) c = !c; } return c; };
const gateAt = id => info[id] ? info[id].pos : null;
// 平面上的阻挡：四合院、还没重建的示意体块、城墙（只有城门洞能过）
function blocked2D(x, z, rad = 0.3) {
  if (houses.blocked(x, z, rad)) return true;
  for (const r of solids) if (x > r[0] - rad && x < r[2] + rad && z > r[1] - rad && z < r[3] + rad) return true;
  if (inPoly(wall.outer, x, z) && !inPoly(wall.inner, x, z)) {
    for (const [id, ax, hw] of [['ximen', 'z', 2.0], ['dongmen', 'z', 2.0], ['nanmen', 'x', 1.4]]) { const g = gateAt(id); if (g && Math.abs(ax === 'z' ? z - g.z : x - g.x) < hw - rad && Math.hypot(x - g.x, z - g.z) < 14) return false; }
    return true;
  }
  return false;
}
// 精细建筑：用真实模型做碰撞（collide.js）
const col = makeCollider();
const dirTmp = new THREE.Vector3();
function stepTo(from, nx, nz) {
  if (blocked2D(nx, nz)||shopDoors.blocks(nx,nz)||(gameMode&&(npcs.blocksMove(from,nx,nz)||fenche.blocks(from,nx,nz)))) return null;
  const dx = nx - from.x, dz = nz - from.z, len = Math.hypot(dx, dz);
  if (len > 1e-6 && col.wall(from, dx / len, dz / len, len + 0.3)) return null;
  const g = col.ground(nx, nz, from.y + col.STEP);
  return g > from.y + col.STEP ? null : g;
}
function camDist(eye, d, max) {
  let t = col.ray(eye, d, max);
  dirTmp.copy(d).setY(0); const h = dirTmp.length() || 1;
  for (let s = 0.35; s < Math.min(t, max); s += 0.35) if (blocked2D(eye.x + d.x * s, eye.z + d.z * s, 0.12)) { t = s; break; }   // 四合院的墙不在碰撞模型里，按平面再查一遍
  return t;
}
// 游戏模式：只有在游戏里才有人物、任务、铜钱和饥饿；逛城是一座空城
let gameMode = false, npcPref = true;
let nearHaul = null, nearQuest = null, nearBuy = null, nearFen = null, nearDoor = null,nearWestShop=null,nearNPC=null,nearShopDoor=null,nearSpecial=null; let game = null; const ray = new THREE.Raycaster(), ndc = new THREE.Vector2(); let lastShadow = new THREE.Vector3(1e9, 0, 0);
const walk = walkController({
  player, camera, dom: renderer.domElement, step: stepTo, camDist,
  onNear() { nearQuest = quests ? quests.near(player.pos) : null; nearHaul = !nearQuest && haul ? haul.near(player.pos) : null; if (nearHaul) nearQuest = null; nearBuy = nearQuest || nearHaul ? null : shopKindAt(player.pos); nearShopDoor=shopDoors.nearest(player.pos,2.0); nearSpecial=(!nearShopDoor&&game)?game.shopAt(player.pos):null; nearWestShop=westStreet.nearestShop(player.pos.x,player.pos.z); if(nearWestShop){const r=nearWestShop.rect;if(!(player.pos.x>r[0]&&player.pos.x<r[2]&&player.pos.z>r[1]&&player.pos.z<r[3]))nearWestShop=null;} if(nearShopDoor)nearWestShop=null; nearDoor = nearShopDoor?null:houses.nearestDoor(player.pos.x, player.pos.z); if(nearDoor&&nearDoor.dist<1.3)nearBuy=null; else if(nearBuy)nearDoor=null; nearNPC = (!nearWestShop&&!nearDoor&&!nearShopDoor&&!nearSpecial)?npcs.nearest(player.pos,2.2):null; nearFen = (!nearWestShop&&!nearDoor&&!nearShopDoor&&!nearSpecial&&!nearNPC)?fenche.nearest(player.pos):null; if (!gameMode) { nearQuest = nearHaul = nearBuy = nearSpecial = nearNPC = nearFen = null; }   // 逛城：没有任务、买卖、搭话
    const p = $('prompt'); p.classList.toggle('hide', !nearHaul&&!nearQuest&&!nearBuy&&!nearDoor&&!nearWestShop&&!nearNPC&&!nearShopDoor&&!nearSpecial&&!nearFen); if(nearHaul)p.innerHTML=`🛒 按 <b>E</b> ${nearHaul}`;else if(nearQuest)p.innerHTML=`📜 按 <b>E</b> ${nearQuest}`;else if(nearBuy&&!nearShopDoor&&!nearSpecial)p.innerHTML=nearBuy.kind==='木料场'?'按 <b>E</b> 找木匠：买木料、定做家具、装车':nearBuy.kind==='牲口集'?'按 <b>E</b> 买马、买骡子、租毛驴（牲口集）':nearBuy.kind==='车马行'?'按 <b>E</b> 买大车、租大车（大车店）':`按 <b>E</b> 跟掌柜买东西（${nearBuy.kind}）`;else if(nearFen)p.innerHTML='按 <b>E</b> 跟掏粪的聊两句';else if(nearSpecial)p.innerHTML=`按 <b>E</b> 跟掌柜买东西（${nearSpecial.kind}）`;else if(nearShopDoor)p.innerHTML=`按 <b>E</b> ${nearShopDoor.open?'关上':'推开'}${nearShopDoor.info.kind||'铺子'}的门`;else if(nearWestShop)p.innerHTML=`按 <b>E</b> 看看这家${nearWestShop.kind}`;else if (nearDoor) p.innerHTML = `按 <b>E</b> ${nearDoor.open ? '关门' : '开门'}`;else if(nearNPC)p.innerHTML=`按 <b>E</b> 和${nearNPC.role==='vendor'?'掌柜':'路人'}打个招呼`; },
  onUse() { if(nearHaul&&haul){haul.use();return;} if(nearQuest&&quests){quests.use();return;} if(nearBuy&&!nearShopDoor&&!nearSpecial&&game){game.openKind(nearBuy.kind,player.pos);return;} if(nearFen){fenche.chat(nearFen);showFencheCard();return;} if(nearShopDoor){shopDoors.toggle(nearShopDoor);return;} if(nearSpecial&&game){game.openShop(nearSpecial);return;} if(nearWestShop){showWestShop(nearWestShop);return;}if(nearNPC&&!nearDoor){npcs.greet(nearNPC);return;}if (nearDoor) { houses.toggle(nearDoor.house, nearDoor.door); } },
  onPadStart() { if (!walk.active) startWalk(); },
  onPadBack() { if (walk.active) { stopWalk(); goCity(); } },
  onClickDoor(e) { ndc.set(e.clientX / innerWidth * 2 - 1, -(e.clientY / innerHeight) * 2 + 1); ray.setFromCamera(ndc, camera); ray.far = 12; const sh = ray.intersectObjects(shopDoors.meshes, false)[0]; const hit = ray.intersectObjects(houses.doorMeshes.filter(d => d.parent.visible), false)[0]; if (sh && (!hit || sh.distance < hit.distance)) { shopDoors.toggle(sh.object.userData.door); return true; } if (hit) { const d = houses.pick(hit.object, hit.instanceId); houses.toggle(d.house, d.door); return true; } ray.far = 7; const it = pickItem(7); if (it) { showItem(it); return true; } return false; },
  onAction() { game && gameMode && game.action(); },
  onBag() { game && gameMode && game.openBag(); },
  onPadMenu(i) { game && gameMode && game.padMenu(i); },
});
createTouch({ walk });   // 手机、平板：摇杆和按钮
// 两种步行：逛城（从鼓楼西边的大街出发）／逛某一座建筑（直接站到它门前）
game = createGame({ player, walk, npcs, westStreet, isGame: () => gameMode });
// —— 进了哪家铺子（大街两侧的铺面、西关街、木料场）：能买东西就返回货单 ——
function shopKindAt(pos) {
  const pt = [pos.x, pos.z];
  for (const l of houses.shops) if (inPolyPt(pt, l.fp)) { const k = game.catalogFor(houses.protos[l.key]?.name); if (k) return { kind: k, l }; }
  const ws = westStreet.nearestShop(pos.x, pos.z);
  if (ws && !ws.special) { const r = ws.rect; if (pos.x > r[0] && pos.x < r[2] && pos.z > r[1] && pos.z < r[3]) { const k = game.catalogFor(ws.kind); if (k) return { kind: k, ws }; } }
  const LOTSHOP = { muchang: '木料场', yangji: '牲口集', chedian: '车马行' };   // 城外关厢：木料场、牲口集、大车店
  for (const l of houses.lots) if (LOTSHOP[l.key] && Math.hypot(pos.x - l.cx, pos.z - l.cz) < 22 && inPolyPt(pt, l.fp)) return { kind: LOTSHOP[l.key], l };
  return null;
}
// 某类铺子都在哪（任务里「去买……」指路用）：大街铺面、西关街铺子门口、木料场院门
function shopsOf(kind) {
  const out = [];
  for (const l of houses.shops) if (game.catalogFor(houses.protos[l.key]?.name) === kind) { const g = houses.gate(l); out.push(V(g.x + g.nx * 1.4, 0, g.z + g.nz * 1.4)); }
  for (const w of westStreet.shops) if (!w.special && game.catalogFor(w.kind) === kind) out.push(w.front.clone());
  const LK = { 木料场: 'muchang', 牲口集: 'yangji', 车马行: 'chedian' }[kind];
  if (LK) for (const l of houses.lots) if (l.key === LK) { const g = houses.gate(l); out.push(V(g.x + g.nx * 1.4, 0, g.z + g.nz * 1.4)); }
  return out;
}
// 精细建筑门前（walkStart 那个点）
function frontOf(id) {
  const b = built[id]; if (!b) return null;
  const c = b.def.cam?.near || [0, 0, 20], ws = b.def.walkStart || [c[0] * 0.6, 0, c[2] * 0.6];
  const ry = b.root.rotation.y, cs = Math.cos(ry), sn = Math.sin(ry);
  return V(b.P.x + ws[0] * cs + ws[2] * sn, 0, b.P.z - ws[0] * sn + ws[2] * cs);
}
// 站到某个点上开始步行（任务「带我去」）
function walkToPoint(p) {
  enterWalk(); walkWhere = null; curId = null; markList();
  const yaw = Math.atan2(p.x - controls.target.x, p.z - controls.target.z) || 0, x = p.x + Math.sin(yaw) * 2.5, z = p.z + Math.cos(yaw) * 2.5, y = col.ground(x, z, 3);
  walk.start(x, z, yaw, y); player.camPitch = 0.12; camera.position.set(x + Math.sin(yaw) * 6, y + 3, z + Math.cos(yaw) * 6);
  setShadowRange(70, V(x, 0, z)); lastShadow.set(x, 0, z); walkHud();
}
function showStoryCard(title, text) {
  $('card').classList.remove('hide', 'mini'); $('card').classList.add('notabs'); setTab('struct');
  $('cardT').textContent = '📜 ' + title; $('cardN').textContent = '任务完成'; $('bname').textContent = '任务簿 · 州志故事';
  $('cardD').textContent = text;
}
// 州署大门旁边的告示牌：门前那个点往旁边挪 6 米，牌面朝外
const boardSpot = (() => {
  const b = built.zhouzhi, f = frontOf('zhouzhi'); const out = V(f.x - b.P.x, 0, f.z - b.P.z).normalize(), side = V(out.z, 0, -out.x);
  return { pos: f.clone().addScaledVector(side, 6).addScaledVector(out, -1.0), yaw: Math.atan2(out.x, out.z), parent: signs.root };
})();
const quests = createQuests({ game, houses, westStreet, built, scene, frontOf, shopsOf, onCard: showStoryCard, walkTo: walkToPoint, board: boardSpot, isGame: () => gameMode });
window.__quests = quests;
const haul = createHaul({ scene, game, player, walk, houses, isGame: () => gameMode }); window.__haul = haul;
// 城外：牲口集、大车店（买车租车）
function goLot(kind, msg) {
  const from = walk.active ? player.pos : controls.target; let best = null, bd = 1e9;
  for (const p of shopsOf(kind)) { const d = p.distanceTo(from); if (d < bd) { bd = d; best = p; } }
  if (!best) { game.toast('没找到'); return; } walkToPoint(best); game.toast(msg, 3.5);
}
$('bMule').onclick = () => goLot('牲口集', '到了城外的牲口集：进去按 E 买马、买骡子、租毛驴');
$('bCart').onclick = () => goLot('车马行', '到了城外关厢的大车店：进院按 E 买大车、租大车'); window.__nb = () => nearBuy && { kind: nearBuy.kind, l: nearBuy.l && nearBuy.l.key };
game.on(k => { if (k === 'home' || k === 'furn') { refreshHouseCard(); furnishHome(); } });
$('bQuest').onclick = () => quests.open();
$('bBoard').onclick = () => quests.goBoard();
$('bHome').onclick = () => goHome();
$('bWork').onclick = () => goWorkshop();
$('bBag').onclick = () => game.openBag();
let walkWhere = null;
// ———— 游戏模式 ————
// 逛城：空城，只有自己；游戏：街上有人，有任务、铜钱、饥饿、买卖、推人
function applyWorld(walking) {
  const people = walking ? gameMode : npcPref;
  npcs.root.visible = people; fenche.root.visible = walking ? gameMode : true;
  if (game) game.look(gameMode);
}
function leaveGame() {
  if (window.__xr) window.__xr.end();   // 退出游戏时 VR 一起退出
  gameMode = false; document.body.classList.remove('game');
  if (game) game.close(); if (quests) quests.close();
}
function startGame() {
  $('gameHelp').classList.remove('open');
  gameMode = true; document.body.classList.add('game'); document.body.classList.remove('ctrlOpen', 'listOpen', 'streetOpen');
  $('card').classList.add('hide');
  if (quests.goActive()) game.toast('接着做手上的活：跟着头顶的红圈走', 3.5);
  else { quests.goBoard(); game.toast('还没有活儿：这里是州署门前的告示牌，走近按 E 揭榜', 4.5); }
  applyWorld(true); walk.setPaused(false);
}
function endGame() { if (!gameMode) return; leaveGame(); goCity(); }
function gameHelp(show = true) { $('gameStart').textContent = gameMode ? '继续玩' : '▶ 开始游戏'; $('gameHelp').classList.toggle('open', show); if (show && walk.active) walk.setPaused(true); else if (!show && walk.active) walk.setPaused(false); }
$('bGame').onclick = () => gameHelp(true);
$('gameStart').onclick = () => { if (gameMode) gameHelp(false); else startGame(); };
$('gameCancel').onclick = () => gameHelp(false);
$('bGameHelp').onclick = () => gameHelp(true);
$('bGameExit').onclick = () => endGame();
npcs.setWorldBlocker((from,nx,nz)=>{
  if(blocked2D(nx,nz,.36)||shopDoors.blocks(nx,nz,.36))return true;
  const dx=nx-from.x,dz=nz-from.z,len=Math.hypot(dx,dz);
  return walk.active&&len>1e-6&&col.wall(from,dx/len,dz/len,len+.36);
});
// NPC 脚下的地面：步行时用碰撞模型量（台基、台阶、月台），不步行时就按街面
npcs.setGround((x,z,y)=>walk.active?col.ground(x,z,y+col.STEP):null);
function resetForWalk() {
  for (const b of Object.values(built)) {
    if (!b.ready) continue;                     // 拆开的合拢、剖开的复原、没搭完的补齐，墙和门才在原位
    if (b.cut) setCut(b, false);
    b.exploded = false; b.layers.forEach(l => { l.off = 0; l.drop = 0; l.shown = true; applyLayer(l); }); b.curLayer = b.layers.length - 1;
  }
  col.refresh(colRoots()); houses.dyn.changed = true;
}
function enterWalk() {
  stopPlay(); tweens.length = 0; mode = 'walk'; cur = null; markList(); controls.enabled = false;
  document.body.classList.remove('tower', 'sketch', 'listOpen', 'ctrlOpen'); document.body.classList.add('walk'); camera.near = 0.25; camera.far = 2500; camera.updateProjectionMatrix(); setLabels(false); $('card').classList.add('hide'); syncMap();   // 近裁剪面别太小：0.12 时远处深度精度不够，地面会闪
  if (!walk.active) resetForWalk();
  lastShadow.set(1e9, 0, 0);
  applyWorld(true);
}
function walkHud() {
  if(walkWhere==='weststreet'){
    $('walkmode').innerHTML='正在逛：<b>西关街</b> · 清末至民国前期示意 · <a id="westOverview">街区鸟瞰</a> · <a id="toCity">返回龟城</a>';
    $('westOverview').onclick=()=>overviewWestStreet();$('toCity').onclick=()=>goCity();return;
  }
  $('walkmode').innerHTML = walkWhere ? `正在逛：<b>${built[walkWhere].def.name}</b> · <a id="toCity">改成逛城</a>` : '正在<b>逛城</b> · 按 Esc 放开鼠标，点「🔍 找地方」里一座已重建的建筑，就能直接站到它门前';
  if (walkWhere === 'wenmiao') {
    const guide = document.createElement('a');
    guide.textContent = '复原说明'; guide.href = '#';
    guide.onclick = e => { e.preventDefault(); templeGuide.openIndex(); };
    $('walkmode').append(' · ',guide,'（Esc 放开鼠标）');
  }
  const a = $('toCity'); if (a) a.onclick = () => startWalk();
}
function startWalk() {
  enterWalk(); walkWhere = null; curId = null; markList();
  const s = info.gulou.pos; walk.start(s.x - 40, s.z + 1.5, -Math.PI / 2, 0); camera.position.set(s.x - 34, 4, s.z + 1.5); walkHud();
}
function startWestStreet(){
  enterWalk();walkWhere='weststreet';curId='weststreet';markList();document.body.classList.remove('listOpen');
  const p=westStreet.entry;walk.start(p.x,p.z,Math.PI/2,col.ground(p.x,p.z,1));player.fp=true;player.camPitch=.05;
  camera.position.set(p.x,1.7,p.z);setShadowRange(85,p);lastShadow.copy(p);walkHud();
  history.replaceState(null,'','?scene=weststreet');
}
function overviewWestStreet(){
  goCity();tweens.length=0;curId='weststreet';markList();const c=westStreet.center;
  setShadowRange(290,c);fly(c.clone().add(V(205,180,235)),c.clone().add(V(0,3,0)),1700);
  $('card').classList.remove('hide','mini');$('bname').textContent='西关街 · 整体漫游景点';
  $('cardT').textContent='西关街';$('cardN').textContent='36间铺面 · 穿廊 · 客店后院 · 棚摊';
  $('cardD').textContent='点击“进入西关街”直接从街口步行。WASD走路，鼠标拖动看周围，靠近店门按E查看店铺说明。大街两侧铺面开门可入，客店有可穿行的后院；楼上暂只表达外观。';
  fillHistory('weststreet');setTab('hist');history.replaceState(null,'','?scene=weststreet&view=overview');
}
function showWestShop(s){
  $('card').classList.remove('hide','mini');$('card').classList.add('notabs');setTab('struct');
  $('cardT').textContent=s.kind;$('cardN').textContent='普通经营类型 · 店址与外观推定';$('bname').textContent='西关街 · 逛店';
  $('cardD').textContent=(s.upper?'客店：楼下设桌凳待客、楼上是客房，可以上楼看看。':s.kind.includes('食')?'店里设桌凳，表现吃饭、歇脚的普通食肆。':'店内用柜台、货箱或货坛表现普通铺面经营。')+' 招牌字号是编的，没有采用真实老字号；经营品类和具体位置均为场景推定。';
}
// ———— 地图上的去处：富户大院区、有名的大院、木料场、牲口集（点一下看依据）————
function showPlaceCard(title, sub, note) { $('card').classList.remove('hide', 'mini'); $('card').classList.add('notabs'); setTab('struct'); $('cardT').textContent = title; $('cardN').textContent = sub; $('bname').textContent = '城里城外'; $('cardD').textContent = note; }
const placeLabels = [];
{ const add = (text, x, z, cls, title, sub, note, y = 12) => { const el = document.createElement('div'); el.className = 'lbl spot ' + cls; el.textContent = text; el.addEventListener('click', () => showPlaceCard(title, sub, note)); const o = new CSS2DObject(el); o.position.set(x, y, z); scene.add(o); placeLabels.push(o); };
  for (const q of RICH_QUARTERS) { const p = W(...q.px); add(q.name + ' · 富户区', p.x, p.y, 'rich', q.name, '富户大院区（推定）', q.note, 26); }
  // 城根小户（穷人家多的地方）：把 bian 区的院子按 150 米一格归堆，院子多的格子标一个
  { const cells = new Map(); for (const l of houses.lots) if (l.zone === 'bian') { const k = Math.floor(l.cx / 150) + ',' + Math.floor(l.cz / 150); const c = cells.get(k) || { n: 0, x: 0, z: 0 }; c.n++; c.x += l.cx; c.z += l.cz; cells.set(k, c); }
    [...cells.values()].filter(c => c.n >= 6).sort((a, b) => b.n - a.n).slice(0, 6).forEach(c => add('城根小户 · 贫户区', c.x / c.n, c.z / c.n, 'poor', '城根小户', '贫苦人家聚居区（推定）', '城墙根一带多小院、土坯房、一面坡土房，住的多是小手艺人、做小买卖的和贫苦人家（推断：城壕城基后来开放为官地，由百姓自行筑屋）。', 20)); }
  for (const l of houses.lots) {
    if (l.famous) add(l.famous, l.cx, l.cz, 'fam', l.famous, houses.protos[l.key].name + ' · 位置推测', l.fnote);
    else if (l.key === 'muchang') add('木料场', l.cx, l.cz, 'mkt', '木料场（木市街）', '木材交易 · 场院布置推定', '木市街是西关堡南面的斜街，传说旧时恒山一带森林茂盛，人们在这一带买卖木材，因而得名（韩众城《浑源古城的历史传承及遗存（四）》）。木垛、锯木棚、柜房的摆法为推定。');
    else if (l.key === 'yangji') add('牲口集', l.cx, l.cz, 'mkt', '牲口集（羊集巷一带）', '牲口买卖 · 推定', '木市街周围有「羊集巷」「当巷」「锣柜巷」等几十条巷子（韩众城）。从巷名推断这一带有牲口集、当铺；羊圈、石槽、草棚的摆法为推定。');
  }
}
let placeOn = null;
// ———— 街巷：选一条街就到那儿（鸟瞰时飞过去、亮一下这条街；逛城时站到街口、面朝街里）————
const stHL = new THREE.Mesh(new THREE.BufferGeometry(), new THREE.MeshBasicMaterial({ color: '#ffcf3a', transparent: true, opacity: 0.55, depthWrite: false })); stHL.renderOrder = 7; stHL.visible = false; scene.add(stHL); let stHLt = 0;
function highlightStreet(st) {
  const pos = [], idx = [], P = st.pts, hw = st.width / 2 + 0.6;
  P.forEach((p, i) => { const a = P[Math.max(0, i - 1)], b = P[Math.min(P.length - 1, i + 1)], L = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, nx = -(b[1] - a[1]) / L, nz = (b[0] - a[0]) / L; pos.push(p[0] + nx * hw, 0.35, p[1] + nz * hw, p[0] - nx * hw, 0.35, p[1] - nz * hw); if (i) { const k = (i - 1) * 2; idx.push(k, k + 1, k + 2, k + 1, k + 3, k + 2); } });
  stHL.geometry.dispose(); const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); stHL.geometry = g; stHL.material.side = THREE.DoubleSide; stHL.visible = true; stHLt = performance.now();
}
function showStreetCard(st) {
  $('card').classList.remove('hide', 'mini'); $('card').classList.add('notabs'); setTab('struct');
  const len = Math.round(st.pts.reduce((a, q, i) => i ? a + Math.hypot(q[0] - st.pts[i - 1][0], q[1] - st.pts[i - 1][1]) : 0, 0));
  $('cardT').textContent = st.name + (st.modern ? `（今${st.modern}）` : ''); $('cardN').textContent = st.group + ` · 约 ${len} 米`; $('bname').textContent = '街巷';
  $('cardD').innerHTML = `名称：${signs.CONF_TEXT[st.conf.name]}；走向位置：${signs.CONF_TEXT[st.conf.geom]}。${st.note}<br><small style="color:#7a6a55">依据：${st.src.join('；')}</small>`;
}
function goStreet(st) {
  document.body.classList.remove('streetOpen'); highlightStreet(st); showStreetCard(st);
  const sp = st.spot || st.pts[0], d = st.dir || (() => { const a = st.pts[0], b = st.pts[1], L = Math.hypot(b[0] - a[0], b[1] - a[1]); return [(b[0] - a[0]) / L, (b[1] - a[1]) / L]; })();
  if (walk.active) {   // 逛城：站到街口（指路牌旁边），面朝街里
    const x = sp[0] + d[0] * 1.5 - d[1] * (st.width / 2 - 1.2), z = sp[1] + d[1] * 1.5 + d[0] * (st.width / 2 - 1.2);
    player.pos.set(x, col.ground(x, z, 3), z); player.gy = player.pos.y; player.camY = player.pos.y; player.camYaw = Math.atan2(-d[0], -d[1]); player.yaw = Math.atan2(d[0], d[1]);
    return;
  }
  if (mode !== 'city') { stopPlay(); mode = 'city'; cur = null; curId = null; markList(); document.body.classList.remove('tower', 'sketch'); setLabels(showLabels); syncMap(); }
  tweens.length = 0;
  const P = st.pts, xs = P.map(p => p[0]), zs = P.map(p => p[1]), cx = (Math.min(...xs) + Math.max(...xs)) / 2, cz = (Math.min(...zs) + Math.max(...zs)) / 2;
  const span = Math.max(Math.max(...xs) - Math.min(...xs), Math.max(...zs) - Math.min(...zs)), h = Math.max(45, Math.min(420, span * 0.55));
  const ew = Math.max(...xs) - Math.min(...xs) > Math.max(...zs) - Math.min(...zs);   // 东西向的街从南边看，南北向的从东边看
  setShadowRange(Math.max(90, span * 0.6), V(cx, 0, cz));
  fly(V(cx + (ew ? 0 : h * 0.9), h, cz + (ew ? h * 0.9 : 0)), V(cx, 0, cz), 1600);
}
{ const box = $('streetList'), groups = {};
  for (const st of signs.streets) (groups[st.group] ||= []).push(st);
  for (const [g, list] of Object.entries(groups)) {
    const h = document.createElement('div'); h.className = 'grp'; h.textContent = g; box.appendChild(h);
    for (const st of list) { const it = document.createElement('div'); it.className = 'item st'; it.innerHTML = `<span>${st.name}</span><i class="${st.guess ? 'guess' : ''}">${st.guess ? '推测' : st.conf.geom === 'map' ? '城图' : '推断'}</i>`; it.onclick = () => goStreet(st); box.appendChild(it); }
  }
}
$('bWestStreet').onclick=()=>startWestStreet();$('bWestOverview').onclick=()=>overviewWestStreet();
function startWalkAt(id) {
  const b = built[id]; if (!b) return startWalk();
  if (!b.ready) { curId = id; markList(); ensure(id).then(r => { if (r && curId === id) startWalkAt(id); }); return; }
  enterWalk(); walkWhere = id; curId = id; markList();
  // 出发点：建筑自己写的 walkStart（本地坐标 [x, y, z]）；没写的就站在镜头方向上、离中心 60% 的地方
  const c = b.def.cam.near, ws = b.def.walkStart || [c[0] * 0.6, 0, c[2] * 0.6];
  const ry = b.root.rotation.y, cs = Math.cos(ry), sn = Math.sin(ry);
  const x = b.P.x + ws[0] * cs + ws[2] * sn, z = b.P.z - ws[0] * sn + ws[2] * cs;
  const yaw = b.def.walkYaw ?? Math.atan2(x - b.P.x, z - b.P.z);                // 面朝建筑
  const y = col.ground(x, z, 3);
  walk.start(x, z, yaw, y); player.camPitch = 0.12; camera.position.set(x + Math.sin(yaw) * 6, y + 3, z + Math.cos(yaw) * 6);
  setShadowRange(70, V(x, 0, z)); lastShadow.set(x, 0, z); walkHud();
}
function stopWalk() { if (!walk.active) return; if (game) game.close(); if (gameMode) leaveGame(); walk.stop(); applyWorld(false); walkWhere = null; camera.near = 0.5; camera.far = 9000; camera.updateProjectionMatrix(); controls.enabled = true; document.body.classList.remove('walk'); $('prompt').classList.add('hide'); }
// 🥽 VR 头显：进入时直接变成逛城第一人称（xr.js）
const xr = createXR({ renderer, camera, player, walk, step: stepTo, button: $('bVR'),
  canEnter: () => gameMode,   // VR 只在游戏模式里能进（按钮也只在游戏工具栏里）
  onEnter() { $('gameHelp').classList.remove('open'); walk.setPaused(false); vrPerf(true); },
  onExit() { vrPerf(false); } });
// VR 省性能（头显要左右眼各画一遍、每秒 72 帧）：关阴影、只看 450 米、身边少换精细民居、60 米外的人不画
let vrSave = null;
function vrPerf(on) {
  if (on && !vrSave) {
    vrSave = { cast: dir.castShadow, far: camera.far, fn: scene.fog.near, ff: scene.fog.far };
    dir.castShadow = false; camera.far = 450; setMinjuLite(true); npcs.setViewDist(60);
  } else if (!on && vrSave) {
    dir.castShadow = vrSave.cast; camera.far = vrSave.far; scene.fog.near = vrSave.fn; scene.fog.far = vrSave.ff;
    camera.updateProjectionMatrix(); setMinjuLite(false); npcs.setViewDist(200); shadowDirty = 2; vrSave = null;
  }
}
window.__xr = xr;
$('bWalk').onclick = () => (walk.active && !walkWhere) ? goCity() : startWalk();
$('bWalkB').onclick = () => { const id = curId && built[curId] ? curId : walkWhere; if (id) startWalkAt(id); };
$('bGlb').onclick = () => { if (!cur) return; new GLTFExporter().parse(cur.root, buf => { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([buf], { type: 'model/gltf-binary' })); a.download = cur.def.id + '.glb'; a.click(); }, err => console.warn(err), { binary: true }); };

// ———— 说明卡：历史 / 结构 两个标签 ————
function setTab(which) { $('card').classList.toggle('hist', which === 'hist'); $('tabHist').classList.toggle('on', which === 'hist'); $('tabStruct').classList.toggle('on', which !== 'hist'); }
$('tabHist').onclick = () => { $('card').classList.remove('mini'); setTab('hist'); }; $('tabStruct').onclick = () => { $('card').classList.remove('mini'); setTab('struct'); };
$('tabMin').onclick = () => { const c = $('card'); c.classList.toggle('mini'); $('tabMin').textContent = c.classList.contains('mini') ? '▴' : '▾'; };
function fillHistory(id) {
  const h = HISTORY[id] || built[id]?.def.hist; const has = !!h;
  $('card').classList.toggle('notabs', !has && !built[id]);
  if (!has) return false;
  $('intro').textContent = h.intro;
  const tl = $('tl'); tl.innerHTML = '';
  $('paneHist').querySelector('.hbuy')?.remove();
  let hx = $('hextra'); if (!hx) { hx = document.createElement('div'); hx.id = 'hextra'; tl.after(hx); }
  hx.innerHTML = h.html || ''; hx.hidden = !h.html;   // 民居：整体结构、一座一座一层一层
  const sources = h.sources || [];
  const sourceLink = (source, label) => {
    const a = document.createElement('a'); a.href = source.url; a.textContent = label;
    a.target = '_blank'; a.rel = 'noopener noreferrer'; a.title = source.title;
    return a;
  };
  for (const it of h.items) {
    const li = document.createElement('li'); li.className = 'k-' + it.k;
    const b = document.createElement('b'); b.textContent = it.t; li.appendChild(b);
    li.appendChild(document.createTextNode(it.s));
    for (const id of it.refs || []) {
      const n = sources.findIndex(s => s.id === id);
      if (n >= 0) li.appendChild(sourceLink(sources[n], ` [${n + 1}]`));
    }
    tl.appendChild(li);
  }
  const refs = $('histSources'); refs.innerHTML = ''; refs.hidden = !sources.length;
  if (sources.length) {
    const title = document.createElement('strong'); title.textContent = '史料与查阅来源'; refs.appendChild(title);
    const list = document.createElement('ol');
    sources.forEach(s => {
      const li = document.createElement('li'); li.appendChild(sourceLink(s, s.title));
      if (s.note) { const note = document.createElement('small'); note.textContent = s.note; li.appendChild(note); }
      list.appendChild(li);
    });
    refs.appendChild(list);
    const date = document.createElement('small'); date.textContent = `资料核查：${h.checked || '2026-11-11'}。未查明的年代与对应关系在正文标注。`; refs.appendChild(date);
  }
  $('paneHist').scrollTop = 0; return true;
}

// ———— 拆解 / 搭建（作用于当前建筑） ————
const GAP = 2.6;
const targetOff = (b, i) => b.exploded ? i * GAP * (1 + i * 0.02) : 0;
const applyLayer = l => { for (const g of l.groups || [l.group]) { g.position.y = l.off + l.drop; g.visible = l.shown; } if (l.onApply) l.onApply(l); shadowDirty = 1; };
function toggleExplode() {
  const b = cur; if (!b) return; setTab('struct'); b.exploded = !b.exploded; const n = b.layers.length;
  b.layers.forEach((l, i) => { const from = l.off, to = targetOff(b, i); setTimeout(() => tween(900, k => { l.off = from + (to - from) * k; applyLayer(l); }), (b.exploded ? i : n - 1 - i) * 60); });
  $('bExplode').textContent = b.exploded ? '合拢' : '拆解（爆炸图）'; $('bExplode').classList.toggle('on', b.exploded);
  const [p, t] = camFor(b); fly(p, t, 1400);
}
function dropIn(b, i) { const l = b.layers[i]; l.shown = true; l.drop = 22; applyLayer(l); tween(950, k => { l.drop = (1 - k) * 22; applyLayer(l); }, bounce); }
function liftOut(b, i) { const l = b.layers[i]; tween(450, k => { l.drop = k * 22; applyLayer(l); }, t => t * t, () => { l.shown = false; l.drop = 0; applyLayer(l); }); }
function next() { setTab('struct'); const b = cur; if (!b || b.curLayer >= b.layers.length - 1) return false; b.curLayer++; dropIn(b, b.curLayer); showLayer(b.curLayer); return true; }
function prev() { setTab('struct'); const b = cur; if (!b || b.curLayer < 0) return; liftOut(b, b.curLayer); b.curLayer--; showLayer(b.curLayer >= 0 ? b.curLayer : null); }
function play() { stopPlay(); $('bPlay').textContent = '⏸ 暂停'; building = true; const step = () => { if (!next()) { stopPlay(); return; } playTimer = setTimeout(step, 1500); }; step(); }
function startBuild() { const b = cur; if (!b) return; b.layers.forEach(l => { l.shown = false; applyLayer(l); }); b.curLayer = -1; showLayer(null); play(); }
function stopPlay() { clearTimeout(playTimer); building = false; $('bPlay').textContent = '▶ 逐层搭建'; }
function showLayer(i) {
  const b = cur; const c = $('card'); if (!b) return; c.classList.remove('hide'); const n = b.layers.length;
  if (i === null) { $('cardT').textContent = `${b.def.name} · 空地，准备开工`; $('cardD').textContent = '按「下一层」或「逐层搭建」，从最底下开始一层层把它盖起来。'; $('cardN').textContent = `0 / ${n}`; return; }
  const l = b.layers[i]; $('cardT').textContent = l.name; $('cardD').textContent = l.desc; $('cardN').textContent = `${b.def.name} · ${i + 1} / ${n}`;
}

// ———— 剖切（每座建筑沿自己的中线切开） ————
function setCut(b, on) {
  b.cut = on; const plane = b.def.cutY ? new THREE.Plane(V(0, -1, 0), b.def.cutY) : b.def.cutAxis === 'x' ? new THREE.Plane(V(-1, 0, 0), b.P.x) : new THREE.Plane(V(0, 0, -1), b.P.z);   // 民居：齐窗台上面水平切开，从上往下看屋里
  b.root.traverse(o => {
    if (o.name === 'section') o.visible = on;
    if (o.isMesh) {
      if (on && !o.userData.ownMat) { o.material = o.material.clone(); o.userData.ownMat = true; }
      if (o.userData.ownMat) { o.material.clippingPlanes = on ? [plane] : []; o.material.clipShadows = true; o.material.needsUpdate = true; }
    }
  });
}
function toggleCut() { if (!cur) return; setTab('struct'); setCut(cur, !cur.cut); $('bCut').classList.toggle('on', cur.cut); }

// ———— 每一座民居、铺子都能点：点中就现场把它重新盖一遍（分层、门、屋里每件家具），可以拆解、剖开、走进去 ————
// 屋里的桌椅板凳、床、炕、柜子也能点；点到炕可以「拆开看火炕」（民居样板/src/kangdemo.js）
const CUT_Y = 1.9;
const pickBoxMat = new THREE.MeshBasicMaterial({ visible: false });
const itemHL = new THREE.Box3Helper(new THREE.Box3(), 0xffd24a); itemHL.material.depthTest = false; itemHL.renderOrder = 9; itemHL.visible = false;
let pickG = null;
function inspectHouse(l) {
  if (!l) return;
  if (houses.inspected === l && built.house) return select('house');
  const t0 = performance.now();
  const K = houses.buildKit(l);
  K.root.updateMatrixWorld(true);
  const box = new THREE.Box3().setFromObject(K.root);              // 院子本地坐标（还没放到地上）
  const root = houses.inspect(l, K);
  // 每层：一个名字下可能有好几座房子的同一层，一起动
  const layers = K.layers().map(x => ({ name: x.name, desc: x.desc || '', groups: x.groups, off: 0, drop: 0, shown: true }));
  // 家具（还有院里的茅厕）：每件一个看不见的盒子，点它就知道是哪件；跟着自己那一层一起升降、显隐
  pickG = new THREE.Group(); pickG.name = 'pick'; root.add(pickG);
  const sub = {};
  for (const it of K.items) {
    const ln = it.layer || '屋里'; if (!sub[ln]) { sub[ln] = new THREE.Group(); sub[ln].name = 'pick:' + ln; pickG.add(sub[ln]); }
    const w = Math.max(0.05, it.x1 - it.x0), h = Math.max(0.05, it.y1 - it.y0), d = Math.max(0.05, it.z1 - it.z0);
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), pickBoxMat); m.position.set((it.x0 + it.x1) / 2, (it.y0 + it.y1) / 2, (it.z0 + it.z1) / 2); m.userData.item = it; sub[ln].add(m);
  }
  pickG.add(itemHL); itemHL.visible = false;
  for (const x of layers) if (sub[x.name]) { const g = sub[x.name]; x.onApply = y => { g.position.y = y.off + y.drop; g.visible = y.shown; }; }
  // 大门朝哪边：离院子外沿最近的那扇落地门；镜头从门外看，走进去也从门外出发
  const edge = c => { const ds = [[c.x - box.min.x, -1, 0], [box.max.x - c.x, 1, 0], [c.z - box.min.z, 0, -1], [box.max.z - c.z, 0, 1]]; return ds.sort((a, b) => a[0] - b[0])[0]; };
  let gate = null, gd = 1e9;
  for (const D of K.doors) { if (!D.center || D.center.y > 2.2) continue; const e = edge(D.center); if (e[0] < gd) { gd = e[0]; gate = { c: D.center, n: [e[1], e[2]] }; } }
  const ctr = box.getCenter(new THREE.Vector3()), size = box.getSize(new THREE.Vector3());
  const nLoc = gate ? gate.n : [0, 1];
  const ry = l.ry, cs = Math.cos(ry), sn = Math.sin(ry), rot = (x, z) => [x * cs + z * sn, -x * sn + z * cs];
  const f = rot(nLoc[0], nLoc[1]), cW = rot(ctr.x, ctr.z);
  const S = Math.max(size.x, size.z, 8), n = layers.length;
  const ws = gate ? [gate.c.x + nLoc[0] * 2.2, 0, gate.c.z + nLoc[1] * 2.2] : [ctr.x + nLoc[0] * (S / 2 + 2), 0, ctr.z + nLoc[1] * (S / 2 + 2)];
  const name = l.famous || houses.protos[l.key]?.name || '民居';
  const D = describeHouse(l.key, K, { name: houses.protos[l.key]?.name, famous: l.famous });   // 年代、结构、一座一座一层一层
  for (const x of layers) x.desc = D.layer(x.name, x.groups);
  const old = built.house; if (old && old.cut) setCut(old, false);
  built.house = {
    def: { id: 'house', name, era: (D.title !== name ? D.title + ' · ' : '') + '清末示意复原', temp: true, cutY: CUT_Y, hist: { intro: D.intro, items: D.items, sources: D.sources, html: D.html, checked: '2026-11-19' },
      cam: { near: [cW[0] + f[0] * S * 0.95 - f[1] * S * 0.35, S * 0.8, cW[1] + f[1] * S * 0.95 + f[0] * S * 0.35], targetY: 1.5, tc: cW,
        explode: [cW[0] + f[0] * S * 1.15 - f[1] * S * 0.4, S * 0.9 + n * GAP * 0.6, cW[1] + f[1] * S * 1.15 + f[0] * S * 0.4], explodeTargetY: n * GAP * 0.45 },
      walkStart: ws, walkYaw: Math.atan2(f[0], f[1]), inDir: [-f[0], -f[1]], shadowR: Math.max(30, S * 0.9), shadowC: V(l.x + cW[0], 0, l.z + cW[1]), nightLights: { r: S * 0.6, h: 5 } },
    root, layers, P: V(l.x, 0, l.z), cut: false, curLayer: layers.length - 1, exploded: false, ready: true, loading: Promise.resolve(), lot: l, K, box
  };
  furnishHome();
  built.house.loading = Promise.resolve(built.house);
  window.__t.inspect = Math.round(performance.now() - t0);
  shadowDirty = 2;
  if (walk.active) { walkWhere = 'house'; walkHud(); } else select('house');
}
// —— 买院子、我的家、添置家具 ——
function houseActions() {
  const b = built.house, el = document.createElement('div'); el.className = 'hbuy'; if (!b || !game) return el;
  el.style.cssText = 'margin:6px 0 8px;display:flex;gap:6px;flex-wrap:wrap;align-items:center';
  const btn = (t, f) => { const x = document.createElement('button'); x.textContent = t; x.style.cssText = 'width:auto;margin:0;padding:4px 12px;font-size:13px'; x.onclick = f; el.appendChild(x); return x; };
  const home = game.S.home, price = HOUSE_PRICE[b.lot.key];
  if (home && home.i === b.lot.i) {
    const s = document.createElement('b'); s.textContent = '🏠 这是你的家'; s.style.color = '#9b2a1c'; el.appendChild(s);
    btn('🪚 去木工坊定做家具', () => goWorkshop());
    if (game.S.orders.length) { const s2 = document.createElement('small'); s2.textContent = '木匠正在做：' + game.S.orders.map(o => o.name).join('、'); s2.style.color = '#7a6a55'; el.appendChild(s2); }
    btn('🚶 走进家门', () => startWalkAt('house'));
  } else if (price) {
    btn(`🏠 买下这座${b.def.name}（${game.fmt(price)} 文）`, () => { if (game.buyHouse(b.lot, b.def.name)) { refreshHouseCard(); } });
    const s = document.createElement('small'); s.textContent = `身上 ${game.fmt(game.S.money)} 文${home ? ' · 买了新的，旧家就不算你的了' : ''}`; s.style.color = '#7a6a55'; el.appendChild(s);
  }
  return el;
}
function refreshHouseCard() {
  if (cur && cur.def.temp) { $('paneHist').querySelector('.hbuy')?.remove(); $('paneHist').prepend(houseActions()); }
  if (cur && cur.def.temp && !$('card').classList.contains('hist')) houseHint();
}
// 自己家里：买的家具摆在院当中（一溜排开）
function furnishHome() {
  const b = built.house; if (!b || !game || !game.S.home || game.S.home.i !== b.lot.i) return;
  const old = b.K.root.getObjectByName('新添的家具'); if (old) old.parent.remove(old);
  const list = game.S.furn; if (!list.length) return;
  const cx = (b.box.min.x + b.box.max.x) / 2, cz = (b.box.min.z + b.box.max.z) / 2, W = { table: 2.4, tiaoan: 2.0, chest: 1.2, bed: 2.4, bench: 2.4 };
  const total = list.reduce((a, k) => a + W[k], 0);
  const C = begin(b.K, '新添的家具', { x: cx - total / 2, z: cz, h0: 0 });
  C.L('屋里', '', bk => { const c = { b: bk, box: C.box, solid: C.solid }; let x = 0; for (const k of list) { x += W[k] / 2; if (k === 'tiaoan') FURN.tiaoan(c, x, 0, 1.6); else FURN[k](c, x, 0); x += W[k] / 2; } });
  houses.dyn.changed = true; shadowDirty = 2;
}
// 地图上「我的家」
let homeTag = null;
function homeMark() {
  const h = game && game.S.home; if (!h) { if (homeTag) homeTag.visible = false; return; }
  if (!homeTag) { homeTag = new THREE.Sprite(new THREE.SpriteMaterial({ transparent: true, depthTest: false, depthWrite: false, toneMapped: false, fog: false })); homeTag.renderOrder = 11; scene.add(homeTag); homeTag.userData.k = ''; }
  const l = houses.lots[h.i]; if (!l) return;
  if (homeTag.userData.k !== h.i + '') { const t = bubbleTexture('🏠 我的家'); homeTag.material.map = t.t; homeTag.material.needsUpdate = true; homeTag.userData.aspect = t.aspect; homeTag.userData.k = h.i + ''; }
  homeTag.visible = true; homeTag.position.set(l.cx, 9, l.cz);
  const d = camera.position.distanceTo(homeTag.position), s = Math.max(1.2, d * 0.035); homeTag.scale.set(s * homeTag.userData.aspect, s, 1);
}
// 最近的木料场（木工坊）：走到院门口
function goWorkshop() {
  const from = walk.active ? player.pos : controls.target; let best = null, bd = 1e9;
  for (const p of shopsOf('木料场')) { const d = p.distanceTo(from); if (d < bd) { bd = d; best = p; } }
  if (!best) { game.toast('城里没找到木料场'); return; }
  walkToPoint(best); game.toast('到了木料场：进院按 E 找木匠定做家具', 3);
}
function goHome() {
  const h = game.S.home; if (!h) { game.toast('还没有家：鸟瞰时点一座院子，卡片上能买下来'); return; }
  const l = houses.lots[h.i], g = houses.gate(l); walkToPoint(V(g.x + g.nx * 1.4, 0, g.z + g.nz * 1.4));
}
function houseHint() {
  const b = built.house; if (!b) return;
  const k = b.K.items.length, kang = b.K.items.filter(i => i.kang).length;
  $('cardT').textContent = b.def.name; $('cardN').textContent = `${b.layers.length} 层 · 屋里 ${k} 件陈设${kang ? ` · ${kang} 铺火炕` : ''}`;
  queueMicrotask(() => { if (cur === b) $('cardD').prepend(houseActions()); });
  $('cardD').textContent = '「拆解」把它一层层分开看；「剖切」把房顶削掉，从上往下看屋里；「下一层／逐层搭建」从台基一层层盖起来；「走进去」站到大门外步行进院、进屋（E 开门）。屋里的桌椅板凳、床、柜子、炕都能直接点，点到炕可以拆开看里面的构造。';
}
// 点中的是哪件家具（被墙挡住的不算；剖开时房顶以上不挡）
function pickItem(far = Infinity) {
  const b = built.house; if (!b || !pickG) return null;
  ray.far = far;
  const boxes = pickG.children.filter(g => g.visible && g.isGroup).flatMap(g => g.children);
  const hb = ray.intersectObjects(boxes, false)[0]; if (!hb) return null;
  const vis = m => { for (let p = m; p; p = p.parent) if (!p.visible) return false; return true; };
  for (const h of ray.intersectObject(b.root, true)) {
    if (h.distance >= hb.distance - 0.12) break;
    if (!h.object.isMesh || !vis(h.object) || h.object.userData.item) continue;
    if (b.cut && h.point.y - b.P.y > CUT_Y) continue;
    return null;
  }
  return hb.object;
}
function showItem(m) {
  const it = m.userData.item, b = built.house;
  const pp = m.geometry.parameters; itemHL.box.setFromCenterAndSize(m.position.clone().add(m.parent.position), V(pp.width + 0.06, pp.height + 0.06, pp.depth + 0.06)); itemHL.visible = true;
  $('card').classList.remove('hide', 'mini'); $('card').classList.add('notabs'); setTab('struct');
  $('cardT').textContent = it.name; $('cardN').textContent = `${b.def.name} · ${it.layer && it.layer !== '屋里' ? '院里' : '屋里陈设'}（示意复原）`;
  $('cardD').innerHTML = '';
  $('cardD').appendChild(document.createTextNode(it.desc || ''));
  if (it.kang) {
    const bt = document.createElement('button'); bt.className = 'kangBtn'; bt.textContent = '🔥 拆开看火炕：炕洞、烟道怎么走'; bt.style.cssText = 'display:block;margin-top:8px;padding:6px 10px;border:0;border-radius:6px;background:#b5502c;color:#fff;cursor:pointer;font-size:14px';
    bt.onclick = () => { if (document.pointerLockElement) document.exitPointerLock(); openKangDemo(houses.mats, it.kang); };
    $('cardD').appendChild(bt);
  }
}
// 鸟瞰／细看时点一下（拖动转镜头不算）
{
  let down = null;
  renderer.domElement.addEventListener('pointerdown', e => { down = e.button === 0 ? [e.clientX, e.clientY, performance.now()] : null; });
  renderer.domElement.addEventListener('pointerup', e => {
    if (!down || walk.active || window.__kangOpen) return;
    const moved = Math.hypot(e.clientX - down[0], e.clientY - down[1]), dt = performance.now() - down[2]; down = null;
    if (moved > 6 || dt > 600) return;
    ndc.set(e.clientX / innerWidth * 2 - 1, -(e.clientY / innerHeight) * 2 + 1); ray.setFromCamera(ndc, camera);
    if (cur && cur.def.temp) { const m = pickItem(); if (m) return showItem(m); }
    ray.far = Infinity;
    { const fh = ray.intersectObject(fenche.root, true)[0]; if (fh && fenche.fromObject(fh.object)) { const others0 = ray.intersectObjects([houses.root, commerce.root], true)[0]; if (!others0 || others0.distance > fh.distance) return showFencheCard(); } }
    const others = [westStreet.root, commerce.root, ...Object.values(built).filter(b => !b.def.temp && b.ready).map(b => b.root)];
    const hits = ray.intersectObjects([houses.root, ...others], true);
    for (const h of hits) {
      let inHouses = false; for (let p = h.object; p; p = p.parent) if (p === houses.root) { inHouses = true; break; }
      if (!inHouses) { if (!h.object.visible) continue; const bid = builtIdOf(h.object); if (bid && cur !== built[bid]) select(bid); break; }   // 点中已重建的古建：选中它
      const l = houses.lotFromHit(h); if (!l) continue;              // 树、水塘：接着往后找
      if (cur && cur.def.temp && houses.inspected === l) { itemHL.visible = false; houseHint(); $('card').classList.remove('notabs'); return; }
      itemHL.visible = false; inspectHouse(l); return;
    }
  });
}

// ———— 昼夜 / 其它 ————
const glowMats = () => { const s = new Set(['window', 'column', 'caihua0', 'caihua1', 'dougong', 'wall', 'band', 'gable'].map(k => M[k])); Object.values(built).forEach(b => b.root.traverse(o => { if (o.isMesh && o.userData.ownMat && o.material.name) s.add(o.material); })); return s; };
['window', 'column', 'caihua0', 'caihua1', 'dougong', 'wall', 'band', 'gable'].forEach(k => M[k].name = k);
const renderLightingPreview = window.hunyuanLightingPreview.connect(THREE, renderer, houses, () => assets.loadHouse('yijin'));
const landmarkNight = createLandmarkNight(scene);   // 重点古建筑：地面投光、屋脊灯带、塔檐灯串
const streetLighting = window.hunyuanNight.create(THREE, scene, camera, npcs, houses, westStreet, streets[0]);
window.__dirty = () => {
  shadowDirty = 2;
  streetLighting.register(npcs.root);
  streetLighting.register(fenche.root);
  streetLighting.register(player.g);
};
function applyEnvironment(solar, conditions, local) {
  streetLighting.set(solar, conditions, local);
  const nightChanged = night !== solar.night;
  night = solar.night;
  weather.set(conditions?.kind ?? 'sun');
  setSun(Math.max(-12, solar.elevation), solar.azimuth);
  hemi.color.set('#cfe0ff'); hemi.groundColor.set('#8a7660');
  if (night) { if (!envNight) envNight = makeEnv(); scene.environment = envNight; scene.environmentIntensity = 0.25; dir.intensity = 0.15; dir.color.set('#9fb4ff'); hemi.intensity = 0.21; renderer.toneMappingExposure = 0.9; scene.fog.color.set('#0c1424'); }
  else { if (!envDay) { setSun(38, 145); envDay = makeEnv(); setSun(solar.elevation, solar.azimuth); } scene.environment = envDay; scene.environmentIntensity = 0.55; dir.intensity = 2.6; dir.color.set('#fff3e2'); hemi.intensity = 0.55; renderer.toneMappingExposure = 0.55; scene.fog.color.set('#c9d6e3'); }
  if (!night) dir.intensity *= 0.38 + 0.62 * THREE.MathUtils.smoothstep(solar.elevation, 0, 24);
  weather.apply(night, conditions);
  setShadowRange(shadowRange, dir.target.position);
  if (!nightChanged) return;
  placeNightLights(cur || built.gulou);
  houses.setNight(night);
  landmarkNight.set(night);
  // 只有窗户纸透出屋里的灯光；墙、柱、彩画不再自己发橙光（原来的颜色靠地面投光照出来）
  for (const m of glowMats()) { const win = m.name === 'window'; m.emissive = new THREE.Color(night && win ? '#ffb45a' : '#000000'); m.emissiveIntensity = night && win ? 0.6 : 0; if (m.name === 'window') m.emissiveMap = night ? m.map : null; m.needsUpdate = true; }
}
function toggleMap() { mapOn = !mapOn; syncMap(); $('bMap').classList.toggle('on', mapOn); }
function toggleLabels() { showLabels = !showLabels; if (mode !== 'tower') setLabels(showLabels); $('bLabels').classList.toggle('on', showLabels); }
function toggleRot() { autoRot = !autoRot; controls.autoRotate = autoRot; controls.autoRotateSpeed = 0.8; $('bRot').classList.toggle('on', autoRot); }

const firstDetailed = () => DETAILED[0] && select(DETAILED[0].id);
$('bCity').onclick = goCity; $('bTower').onclick = () => (curId && built[curId]) ? select(curId) : firstDetailed();
$('bExplode').onclick = toggleExplode;
$('bPlay').onclick = () => { if (!cur) return; building ? stopPlay() : (cur.curLayer >= cur.layers.length - 1 ? startBuild() : play()); };
$('bNext').onclick = () => { stopPlay(); next(); }; $('bPrev').onclick = () => { stopPlay(); prev(); };
$('bCut').onclick = toggleCut; $('bMap').onclick = toggleMap; $('bLabels').onclick = toggleLabels; $('bRot').onclick = toggleRot;
addEventListener('keydown', e => {
  if (!cur || e.target.closest?.('.wm-pin,#wm-index,#wm-toggle')) return;
  if (e.key === ' ') { e.preventDefault(); toggleExplode(); }
  if (e.key === 'ArrowRight') $('bNext').onclick(); if (e.key === 'ArrowLeft') $('bPrev').onclick();
});

// ———— 精简界面（2026-11-29）————
// 顶上：标题（点了回全景）· 🔍找地方（名录 + 街巷合在一起，能搜）· 🚶逛城 · 🎮游戏；调试菜单只在 ?debug=1 时出现
$('title').onclick = () => { if (!document.body.classList.contains('game')) goCity(); };
$('bWalkTop').onclick = () => (walk.active ? goCity() : startWalk());
$('bGameTop').onclick = () => gameHelp(true);
$('findList').appendChild($('list')); $('findStreets').appendChild($('streetList'));
$('bFind').onclick = () => { document.body.classList.toggle('findOpen'); document.body.classList.remove('gearOpen'); if (document.body.classList.contains('findOpen')) setTimeout(() => $('findQ').focus(), 50); };
$('findBody').addEventListener('click', e => { if (e.target.closest('.item')) setTimeout(() => document.body.classList.remove('findOpen'), 0); });
$('findQ').addEventListener('input', () => {
  const q = $('findQ').value.trim();
  for (const box of [$('list'), $('streetList')]) {
    let grp = null, any = false;
    const close = () => { if (grp) grp.classList.toggle('nomatch', !any); };
    for (const el of box.children) {
      if (el.classList.contains('grp')) { close(); grp = el; any = false; continue; }
      const hit = !q || el.textContent.includes(q); el.classList.toggle('nomatch', !hit); if (hit) any = true;
    }
    close();
  }
});
// ⚙：古图底图、地名标签两个开关
$('gearPanel').append($('bMap'), $('bLabels'));
$('bGear').onclick = () => { document.body.classList.toggle('gearOpen'); document.body.classList.remove('findOpen'); };
// 卡片上的四个按钮 + 逐层滑杆
$('cardActs').addEventListener('click', e => {
  const a = e.target.closest('button')?.dataset.a; if (!a) return;
  if (a === 'walk') $('bWalkB').onclick(); else if (a === 'explode') toggleExplode(); else if (a === 'build') $('bPlay').onclick(); else if (a === 'cut') toggleCut();
  syncCardActs(0, true);
});
$('lbPlay').onclick = () => { $('bPlay').onclick(); syncCardActs(0, true); };
$('lbRange').addEventListener('input', () => {
  const b = cur; if (!b) return; stopPlay(); const want = +$('lbRange').value;
  while (b.curLayer + 1 < want && next()) {}
  while (b.curLayer + 1 > want && b.curLayer >= 0) prev();
});
let actsT = 0;
function syncCardActs(now, force = false) {
  if (!force && now - actsT < 250) return; actsT = now;
  const b = mode === 'tower' ? cur : null, q = s => $('cardActs').querySelector(`[data-a="${s}"]`);
  const layered = !!b && (b.exploded || building || b.curLayer < b.layers.length - 1);
  document.body.classList.toggle('layers', layered);
  if (!b) return;
  q('explode').textContent = b.exploded ? '💥 合拢' : '💥 拆开看'; q('explode').classList.toggle('on', b.exploded);
  q('build').textContent = building ? '⏸ 暂停' : '▶ 看它怎么盖起来'; q('build').classList.toggle('on', building);
  q('cut').classList.toggle('on', !!b.cut); q('walk').style.display = b.def.temp ? 'none' : '';
  const r = $('lbRange'); r.max = b.layers.length; if (document.activeElement !== r) r.value = b.curLayer + 1;
  $('lbTxt').textContent = `${b.curLayer + 1} / ${b.layers.length} 层`; $('lbPlay').textContent = building ? '⏸' : '▶';
}
// 双击一座已重建的古建：直接拆开（爆炸图）；再双击合拢
let builtRoots = null;
function builtIdOf(o) {
  builtRoots ||= new Map(); for (const [k, b] of Object.entries(built)) if (!b.def.temp && b.root) builtRoots.set(b.root, k);
  for (let p = o; p; p = p.parent) if (builtRoots.has(p)) return builtRoots.get(p);
  return null;
}
renderer.domElement.addEventListener('dblclick', e => {
  if (walk.active || window.__kangOpen) return;
  ndc.set(e.clientX / innerWidth * 2 - 1, -(e.clientY / innerHeight) * 2 + 1); ray.setFromCamera(ndc, camera); ray.far = Infinity;
  const roots = Object.values(built).filter(b => !b.def.temp && b.ready).map(b => b.root);
  const h = ray.intersectObjects(roots, true).find(h => h.object.visible); if (!h) return;
  const id = builtIdOf(h.object); if (!id) return; const b = built[id];
  if (cur === b) toggleExplode();
  else { select(id); setTimeout(() => { if (cur === b && !b.exploded) toggleExplode(); }, 1500); }
});

// ———— 启动 ————
camera.position.set(260, 560, 820); controls.target.set(10, 0, 30); setShadowRange(520, V(0, 0, 0));
const q = new URLSearchParams(location.search);
const startId = aliasOf[q.get('b')] || q.get('b');
const startUp = () => {
  const b = built[startId];
  if (b && q.get('explode')) { b.exploded = true; b.layers.forEach((l, i) => { l.off = targetOff(b, i); applyLayer(l); }); }
  if (b && q.get('build')) { const n = +q.get('build'); b.layers.forEach((l, i) => { l.shown = i < n; applyLayer(l); }); b.curLayer = n - 1; }
  select(startId);
  if (q.get('instant')) { tweens.length = 0; const [p, t] = b ? camFor(b) : [V(info[startId].pos.x + 70, 75, info[startId].pos.z + 95), V(info[startId].pos.x, 4, info[startId].pos.z)]; camera.position.copy(p); controls.target.copy(t); syncMap(); }
  if (b && q.get('cut')) toggleCut();
  if (b && q.get('cam')) { tweens.length = 0; const v = q.get('cam').split(',').map(Number); camera.position.copy(b.P).add(V(v[0], v[1], v[2])); controls.target.copy(b.P).add(V(v[4] ?? 0, v[3] ?? 10, v[5] ?? 0)); }
};
let firstLoad = Promise.resolve();
if (startId && info[startId]) { if (built[startId]) { const [p, t] = camFor(built[startId]); camera.position.copy(p); controls.target.copy(t); firstLoad = ensure(startId); } firstLoad.then(startUp); }
if (q.get('scene') === 'commerce' && !startId) $('bCommerce').onclick();
if (q.get('scene') === 'commerce-west' && !startId) $('bCommerceWest').onclick();
if(q.get('scene')==='weststreet'&&!startId){if(q.get('view')==='overview')overviewWestStreet();else startWestStreet();}
window.hunyuanEnvironment.start($('hunyuan-clock'), $('hunyuan-date'), $('hunyuan-lunar'), $('hunyuan-shichen'), $('hunyuan-weather'), applyEnvironment);
if (q.get('walkb')) { const wid = aliasOf[q.get('walkb')] || q.get('walkb'); firstLoad = ensure(wid); startWalkAt(wid); }
window.zcheck = o => zcheck(scene, o); window.__controls = controls; window.__houses = houses; window.__npcs = npcs; window.__doors = shopDoors; window.__game = game; window.__fenche = fenche; window.__inspectHouse = l => inspectHouse(l); window.__renderer = renderer; window.__scene = scene; window.__camera = camera; window.__walk = walk; window.__player = player; window.__col = col; window.__stepTo = stepTo;
if (q.get('walk')) { startWalk(); const w = q.get('walk').split(',').map(Number); if (w.length >= 2) { player.pos.set(w[0], 0.1, w[1]); player.camYaw = w[2] ?? Math.PI; player.camPitch = w[3] ?? 0.28; } window.__houses = houses; window.__walk = walk; window.__player = player; }

addEventListener('resize', () => { camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix(); renderer.setSize(innerWidth, innerHeight); labelRenderer.setSize(innerWidth, innerHeight); });
const performanceMonitor = createPerformanceMonitor({ renderer, readState: () => ({
  ready: doneBuilt, total: totalBuilt,
  loading: [...loadingNow].filter(id => !built[id].def.temp).length,
  failed: [...failedBuildings].filter(id => !built[id].def.temp).length,
  lastLoadMs, elapsedMs: performance.now() - T0,
  npcTotal: npcs.actors.length, npcShown: npcs.root.visible,
  npcVisible: npcs.root.visible ? npcs.actors.filter(a => a.group.visible).length : 0,
}) });
let lastT = performance.now(), lastShadowDraw = -Infinity;
const templeGuide = makeGuide({camera,onOpen:open=>{if(walk.active) walk.setPaused(open);}});
function loop(now) {
  if (templeGuide.dialog.open) { performanceMonitor.pause(); lastT = now; return; }
  if (window.__kangOpen) { performanceMonitor.pause(); lastT = now; return; }   // 火炕讲解开着：主场景先停下
  const frameSeconds = Math.max(0, (now - lastT) / 1000); lastT = now;
  const dt = Math.min(0.05, frameSeconds);
  npcs.update(dt,camera.position,walk.active?player.pos:null,camera);
  fenche.update(Math.min(dt, 0.1), camera.position);
  haul.update(Math.min(dt, 0.1));
  quests.update(dt, camera.position, walk.active ? player.pos : null, player.camYaw + Math.PI);
  homeMark();
  updateShopGoods(camera.position, walk.active);
  autoRes(frameSeconds);
  walk.pollPad();
  if (game) game.update(dt);
  if (walk.active) { if (colDirty) { colDirty = false; col.refresh(colRoots()); } if (xr && xr.presenting) xr.update(); const mv = walk.update(dt); if (xr && xr.presenting) xr.place(); if (mv) shadowDirty = 1; if (player.pos.distanceTo(lastShadow) > 18) { lastShadow.copy(player.pos); setShadowRange(70, player.pos.clone()); } }
  if (houses.update(dt, camera.position, walk.active ? player.pos : null, controls.target)) shadowDirty = 2;
  signs.updateLabels(showLabels && !walk.active && mode !== 'tower', camera.position.y);
  if (labelsOn && mode === 'city' && !walk.active) labelLOD();
  syncCardActs(now);
  { const on = showLabels && !walk.active && mode !== 'tower' && camera.position.y > 25 && camera.position.y < 900; if (on !== placeOn) { placeOn = on; placeLabels.forEach(o => o.visible = on); } }
  if (stHL.visible && performance.now() - stHLt > 12000) stHL.visible = false;
  if (houses.dyn.changed) {
    houses.dyn.changed = false;
    col.setDynamic(houses.dyn.roots);
    houses.dyn.roots.forEach(streetLighting.register);
  }
  if (shopDoors.update(dt, camera.position)) shadowDirty = 2;
  weather.update(dt, walk.active ? null : controls.target);
  for (let i = tweens.length - 1; i >= 0; i--) { const tw = tweens[i]; const k = Math.min(1, (now - tw.t0) / tw.dur); tw.fn(tw.ez(k)); if (k >= 1) { tweens.splice(i, 1); tw.done && tw.done(); } }
  if (!walk.active) {
    controls.update();
    // 近裁剪面跟着镜头距离走：俯瞰全城时镜头离地上千米，near 还是 0.5 的话远处深度精度不够，地面会闪
    const nd = THREE.MathUtils.clamp(camera.position.distanceTo(controls.target) * 0.01, 0.5, 12);
    if (Math.abs(camera.near - nd) > nd * 0.1) { camera.near = nd; camera.updateProjectionMatrix(); }
  }
  if (vrSave && scene.fog.far > 440) { scene.fog.far = 440; scene.fog.near = Math.min(scene.fog.near, 160); }   // VR：雾挡住 450 米外被裁掉的地方（天气变化时也压住）
  if (renderLightingPreview()) { performanceMonitor.frame(now); return; }
  if (shadowDirty > 0 && (!walk.active || now - lastShadowDraw >= 80)) {
    renderer.shadowMap.needsUpdate = true;
    shadowDirty--;
    lastShadowDraw = now;
  }
  nightLights.visible = night && mode === 'tower' && !!cur;
  streetLighting.update(dt);
  const showShopJars = camera.position.y < 150;
  if (shopJars.visible !== showShopJars) {
    shopJars.visible = showShopJars;
    shadowDirty = 2;
  }
  renderer.render(scene, camera); if (!renderer.xr.isPresenting) labelRenderer.render(scene, camera);
  const wm = built.wenmiao;
  templeGuide.update({
    root:wm?.root, walking:walk.active,
    active:!!wm?.ready && !renderer.xr.isPresenting && !gameMode &&
      (walk.active ? walkWhere==='wenmiao'||(!walkWhere&&player.pos.distanceToSquared(wm.P)<10201) : mode==='tower'&&cur===wm),
    suppress:wm?.cut||wm?.exploded||building||wm?.curLayer<wm?.layers.length-1
  });
  performanceMonitor.frame(now);
}
renderer.setAnimationLoop(loop);   // 用 setAnimationLoop：普通网页和 VR 头显都走这一个循环
mark('end'); requestAnimationFrame(() => {
  mark('firstFrame');
  firstLoad.then(() => { mark('firstBuilding'); window.__ready = true; preload(); });
  setTimeout(allowPeopleLoading, 150);
});
window.__built = built; window.__ensure = ensure;
window.__r = renderer; window.__scene = scene;
}

startCity().catch(error => {
  console.error(error);
  const status = document.getElementById('loading');
  status.textContent = '无法读取龟城模型，请检查 models 文件夹后重新打开。';
  status.classList.remove('hide');
});
