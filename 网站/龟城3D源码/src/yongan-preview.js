import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { makeMaterials } from './materials.js';
import { loadBuilding } from './glb.js';
import { photoReady } from './buildings/yongan-photo.js';
import temple from './buildings/yongansi.js';

// 机位：[镜头位置], [看哪里], 视角, 选项（in 殿内 / north 从北面看 / all 显示整座寺院 / hide 临时拿掉的层 / wide 画面必须装下的宽度，米）
// 大殿中心 (0, 0, -21)，台基面高 1.5，前檐柱在 z=-13.5，后墙在 z=-28.5
const Z = -21;
const views = {
  '大殿': [[7.5, 3.9, 9], [0, 6.2, Z], 46, { wide: 37 }],
  '正面': [[0, 3.6, 13], [0, 6.0, Z], 42, { wide: 31 }],
  '「莊」': [[9.6, 3.7, -6.6], [9.6, 3.7, -13.5], 38, { wide: 5.2, tall: 5.4 }],
  '「嚴」': [[-9.6, 3.7, -6.6], [-9.6, 3.7, -13.5], 38, { wide: 5.2, tall: 5.4 }],
  '「虎嘯」': [[-6.8, 3.6, -36.5], [-6.8, 3.7, -28.5], 40, { north: 1, wide: 9.6, tall: 5.2 }],
  '「龍吟」': [[6.8, 3.6, -36.5], [6.8, 3.7, -28.5], 40, { north: 1, wide: 9.6, tall: 5.2 }],
  '殿匾': [[0, 5.2, -7.6], [0, 6.62, -12.5], 24, { wide: 1.9 }],
  '隔扇对联': [[0, 3.4, -6.2], [0, 3.6, -13.5], 42, { wide: 6.4 }],
  '翼角斗栱': [[16.2, 3.2, -7.2], [11.6, 7.1, -13.4], 46],
  '补间斗栱': [[5.6, 4.6, -7.6], [4.4, 6.9, -13.2], 34],
  '正脊': [[-2, 13.4, -8], [-1.6, 12.4, Z], 40, { wide: 7 }],
  '八仙脊人': [[-2.7, 13.1, -13.6], [-2.6, 12.7, Z], 24, { wide: 4.6 }],
  '龙吻': [[-6.6, 13.6, -15.6], [-4.8, 12.7, Z], 30],
  '殿内': [[0.6, 3.3, -14.6], [-3.4, 4.7, -28], 78, { in: 1 }],
  '梁架': [[-3.6, 3.4, -15], [-7.4, 7.7, -23], 76, { in: 1 }],
  '双藻井': [[0, 4.3, -20.2], [0.001, 9.4, -20.21], 74, { in: 1 }],
  '天宫楼阁': [[0.6, 6.7, -19.8], [-2.5, 8.1, -20.6], 60, { in: 1 }],
  '壁画巡看': [null, null, 40, { in: 1, walk: 1 }],
  '壁画细看': [null, null, 40, { in: 1, walk: 1, near: 1 }],
  '全寺': [[46, 40, 74], [0, 2, 2], 44, { all: 1, wide: 66 }],
  '山门': [[2.5, 2.7, 57], [0, 3.6, 40], 50, { all: 1, wide: 18 }],
};
// 壁画一段一段看：西壁 → 北壁（十大明王）→ 东壁 → 南壁两小幅，按殿内顺时针走
const YC = 1.5 + 1.0 + 1.625;
function stops(near) {
  const out = [], w = near ? 1.55 : 3.4, h = near ? 1.55 : 3.4, rows = near ? [0.85, -0.85] : [0];
  const run = (name, len, f) => { const n = Math.max(1, Math.round(len / (near ? 1.7 : 3.55))); for (let i = 0; i < n; i++) for (const r of rows) out.push({ name, at: f((i + 0.5) / n * len - len / 2), y: YC + r, w, h, i: i + 1, n, r: near ? (r > 0 ? '上' : '下') : '' }); };
  const X = 11.7, N = Z - 7.2, S = Z + 7.2;
  run('西壁', 14.3, s => [-X, Z - s, 1, 0]);
  run('北壁西段 · 明王', 9.3, s => [-7 + s, N, 0, 1]); run('北壁东段 · 明王', 9.3, s => [7 + s, N, 0, 1]);
  run('东壁', 14.3, s => [X, Z + s, -1, 0]);
  run('南壁东端', 4.25, s => [9.5 - s, S, 0, -1]); run('南壁西端', 4.25, s => [-9.5 - s, S, 0, -1]);
  return out;
}

async function preview() {
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(40, 1, 0.05, 500);
  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
  renderer.setPixelRatio(Math.min(2, devicePixelRatio)); renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap; renderer.shadowMap.autoUpdate = false;
  document.body.prepend(renderer.domElement);
  const controls = new OrbitControls(camera, renderer.domElement); Object.assign(controls, { maxDistance: 160, minDistance: 0.25, screenSpacePanning: true });
  const sun = new THREE.DirectionalLight(0xfff0dc, 2.6); sun.castShadow = true; sun.shadow.mapSize.set(4096, 4096); sun.shadow.normalBias = 0.03; sun.shadow.camera.far = 170;
  const sky = new THREE.HemisphereLight(0xf4f8ff, 0xb8a88c, 1.25); scene.add(sun, sun.target, sky);
  const ground = new THREE.Mesh(new THREE.CircleGeometry(130, 64), new THREE.MeshStandardMaterial({ color: '#a39a86', roughness: 1 })); ground.rotation.x = -Math.PI / 2; ground.position.y = -0.04; ground.receiveShadow = true; scene.add(ground);
  const lamps = [[-7.5, 4.4, -20.5], [7.5, 4.4, -20.5], [0, 4.2, -18.5]].map(p => { const l = new THREE.PointLight(0xfff0de, 30, 18, 1.6); l.position.set(...p); scene.add(l); return l; });
  const M = makeMaterials(), file = location.protocol === 'file:';
  const { layers, source } = await loadBuilding(temple, M, file ? null : 'models/yongansi.glb?v=__VER__', '__VER__');
  const mats = new Set();
  layers.forEach(l => { scene.add(l.group); l.group.traverse(o => { if (o.isMesh) [].concat(o.material).forEach(m => mats.add(m)); }); });
  const rest = layers.filter(l => /院落|山门|天王|戏台|配殿|后院/.test(l.name));
  const small = document.querySelector('small'), tag = document.querySelector('output'), step = document.querySelector('aside'), nav = document.querySelector('nav');
  small.textContent = '正在加载实物照片贴图…';
  await photoReady([...mats]);
  const render = () => renderer.render(scene, camera);
  controls.addEventListener('change', render);
  let cur, idx = 0;
  function show(name) {
    if (name !== cur) idx = 0; cur = name;
    let [p, t, fov, o = {}] = views[name];
    let wide = o.wide || 0, tall = 0, dist;
    if (o.walk) {
      const list = stops(o.near); idx = (idx + list.length) % list.length; const s = list[idx], [x, z, nx, nz] = s.at;
      wide = s.w; tall = s.h; t = [x, s.y, z]; dist = Math.max(tall / 2 / Math.tan(fov * Math.PI / 360), wide / 2 / Math.tan(fov * Math.PI / 360) / camera.aspect);
      p = [x + nx * dist, s.y, z + nz * dist]; step.querySelector('span').textContent = `${s.name} ${s.i}/${s.n}${s.r}`;
    }
    camera.fov = fov;
    if (o.in && !o.walk) camera.fov = Math.min(100, camera.aspect < 1 ? fov * 1.2 : fov);
    camera.updateProjectionMatrix();
    const P = new THREE.Vector3(...p), T = new THREE.Vector3(...t);
    if (wide && !o.walk) { const need = Math.max(wide / camera.aspect, o.tall || 0) / 2 / Math.tan(fov * Math.PI / 360), d = P.distanceTo(T); if (need > d) P.sub(T).multiplyScalar(need / d).add(T); }
    camera.setViewOffset(innerWidth, innerHeight, 0, nav.offsetHeight / 2, innerWidth, innerHeight);   // 画面往上让一点，别被底下按钮挡住
    camera.position.copy(P); controls.target.copy(T);
    rest.forEach(l => l.group.visible = !!o.all);
    const r = o.all ? 66 : 30; Object.assign(sun.shadow.camera, { left: -r, right: r, top: r, bottom: -r }); sun.shadow.camera.updateProjectionMatrix();
    sun.target.position.set(0, 4, o.all ? 2 : Z); sun.position.set(-26, 46, o.north ? -74 : (o.all ? 60 : 30));
    lamps.forEach(l => l.visible = !!o.in); sky.intensity = o.in ? 0.75 : 1.5;
    step.hidden = !o.walk; tag.hidden = !o.in; tag.textContent = o.walk ? '壁画 · 实物照片拼接校正' : '殿内 · 梁架尺寸为推算';
    document.querySelector('header').hidden = name !== '大殿';
    for (const b of nav.children) b.setAttribute('aria-pressed', String(b.textContent === name));
    renderer.shadowMap.needsUpdate = true; controls.update(); render();
  }
  const go = d => { idx += d; show(cur); };
  step.firstElementChild.onclick = () => go(-1); step.lastElementChild.onclick = () => go(1);
  addEventListener('keydown', e => { if (!step.hidden && ['ArrowLeft', 'ArrowRight'].includes(e.key)) go(e.key === 'ArrowLeft' ? -1 : 1); });
  for (const name of Object.keys(views)) { const b = document.createElement('button'); b.textContent = name; b.onclick = () => show(name); nav.append(b); }
  const resize = () => { camera.aspect = innerWidth / innerHeight; renderer.setSize(innerWidth, innerHeight); show(cur || '大殿'); };
  addEventListener('resize', resize); resize();
  small.textContent = '拖动旋转 · 滚轮缩放 · 右键平移'; document.body.dataset.model = source;
}
preview().catch(e => { document.querySelector('small').textContent = e.message; console.error(e); });
