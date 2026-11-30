import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { CSS2DRenderer, CSS2DObject } from 'three/addons/renderers/CSS2DRenderer.js';
import { GLTFExporter } from 'three/addons/exporters/GLTFExporter.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { treeMaterials, buildTree, WIND } from './trees.js';

// 一页看全部的树：五种并排，每种再种一棵不同长相的（同一种树每棵都不一样）
const TREES = [
  ['yang', '杨树', '又高又直（十二三米），灰白树皮上一个个黑色菱形皮孔；侧枝斜着往上收，树冠细高。城边、道旁、院后最多。'],
  ['liu', '柳树', '干粗矮，几根大枝往上斜，满树细长柳条垂到离地一两米，叶子黄绿细长。井边、河边、院里常见。'],
  ['yu', '榆树', '干不高就分成几根大杈往四外撒开，树冠宽大不规整，叶子小而密、深绿；树皮黑褐纵裂。村口、庙前的老树多是它。'],
  ['huai', '槐树', '国槐：树冠圆满密实，羽状复叶，树皮深灰纵裂。大户院里、衙署庙前常种，取“三槐”吉意。'],
  ['zao', '枣树', '矮小（五米上下），枝条一折一折地拐弯，叶子小而亮，树冠稀疏；树皮裂成小块。晋北院里最常见的果树。'],
];
const renderer = new THREE.WebGLRenderer({ antialias: true }); renderer.setPixelRatio(Math.min(devicePixelRatio, 2)); renderer.setSize(innerWidth, innerHeight);
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap; renderer.toneMapping = THREE.ACESFilmicToneMapping; document.body.appendChild(renderer.domElement);
const labels = new CSS2DRenderer(); labels.setSize(innerWidth, innerHeight); Object.assign(labels.domElement.style, { position: 'fixed', top: 0, left: 0, pointerEvents: 'none' }); document.body.appendChild(labels.domElement);
const scene = new THREE.Scene(); scene.background = new THREE.Color('#bcd0dc'); scene.fog = new THREE.Fog('#bcd0dc', 70, 160);
const camera = new THREE.PerspectiveCamera(50, innerWidth / innerHeight, 0.1, 400);
scene.add(new THREE.HemisphereLight('#dfe9f2', '#7a6a50', 1.1));
const sun = new THREE.DirectionalLight('#fff3dd', 2.4); sun.position.set(30, 45, 25); sun.castShadow = true; sun.shadow.mapSize.set(4096, 4096);
Object.assign(sun.shadow.camera, { left: -45, right: 45, top: 30, bottom: -30, far: 150 }); sun.shadow.bias = -0.0004; scene.add(sun);
const gc = document.createElement('canvas'); gc.width = gc.height = 256; { const g = gc.getContext('2d'); g.fillStyle = '#9c8a66'; g.fillRect(0, 0, 256, 256); for (let i = 0; i < 4000; i++) { const v = 120 + Math.random() * 60; g.fillStyle = `rgba(${v},${v - 12},${v - 40},.35)`; g.fillRect(Math.random() * 256, Math.random() * 256, 2, 2); } }
const gt = new THREE.CanvasTexture(gc); gt.wrapS = gt.wrapT = THREE.RepeatWrapping; gt.repeat.set(40, 40); gt.colorSpace = THREE.SRGBColorSpace;
const ground = new THREE.Mesh(new THREE.PlaneGeometry(300, 300), new THREE.MeshStandardMaterial({ map: gt, roughness: 1 })); ground.rotation.x = -Math.PI / 2; ground.receiveShadow = true; scene.add(ground);

const M = treeMaterials(), root = new THREE.Group(); root.name = '晋北常见树木'; scene.add(root);
const X = [-30, -15, 0, 15, 28], spots = [];
TREES.forEach(([k, name], i) => {
  for (const [dz, seed] of [[0, 1], [-12, 7]]) {   // 前排一棵、后排再一棵（长相不一样）
    const t = buildTree(k, X[i] + (dz ? 3 : 0), dz, seed), g = new THREE.Group(); g.name = name + (dz ? '（二）' : '');
    for (const m in t.B) { if (!t.B[m].length) continue; const mesh = new THREE.Mesh(mergeGeometries(t.B[m]), M[m]); mesh.castShadow = true; mesh.receiveShadow = true; mesh.customDepthMaterial = M[m].userData.depth; g.add(mesh); }
    root.add(g);
    if (!dz) { const bb = new THREE.Box3().setFromObject(g), d = document.createElement('div'); d.className = 'lab'; d.textContent = name; const o = new CSS2DObject(d); o.position.set(X[i], bb.max.y + 0.8, 0); scene.add(o); spots.push({ x: X[i], h: bb.max.y }); }
  }
});
const orbit = new OrbitControls(camera, renderer.domElement); orbit.enableDamping = true; orbit.maxPolarAngle = Math.PI / 2 - 0.03;
camera.position.set(4, 7.5, 50); orbit.target.set(4, 4.5, -3);
let fly = null;
const btns = document.getElementById('btns'), desc = document.getElementById('desc');
const show = i => {
  [...btns.children].forEach((b, j) => b.classList.toggle('on', j === i + 1));
  if (i < 0) { desc.textContent = '五种树并排（每种前后两棵，长相各不相同）。'; fly = { p: new THREE.Vector3(4, 7.5, 50), t: new THREE.Vector3(4, 4.5, -3) }; return; }
  const s = spots[i]; desc.textContent = TREES[i][2]; fly = { p: new THREE.Vector3(s.x + s.h * 0.35, s.h * 0.45, s.h * 1.25 + 4), t: new THREE.Vector3(s.x, s.h * 0.45, 0) };
};
btns.innerHTML = '<button>全部</button>' + TREES.map(t => `<button>${t[1]}</button>`).join('');
[...btns.children].forEach((b, j) => b.onclick = () => show(j - 1)); show(-1);
document.getElementById('glb').onclick = async () => { const buf = await new GLTFExporter().parseAsync(root, { binary: true }); const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([buf])); a.download = '晋北常见树木.glb'; a.click(); };
addEventListener('resize', () => { camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix(); renderer.setSize(innerWidth, innerHeight); labels.setSize(innerWidth, innerHeight); });
const winds = document.getElementById('winds'), WN = ['无风', '微风', '大风', '狂风'];
winds.innerHTML = '风：' + WN.map((n, i) => `<button data-w="${i}">${n}</button>`).join('');
const setWind = w => { WIND.strength.value = w; [...winds.querySelectorAll('button')].forEach(b => b.classList.toggle('on', +b.dataset.w === w)); };
winds.onclick = e => { if (e.target.dataset.w) setWind(+e.target.dataset.w); }; setWind(1);
const clk = new THREE.Clock();
(function loop() {
  WIND.time.value += Math.min(clk.getDelta(), 0.1);
  if (fly) { camera.position.lerp(fly.p, 0.06); orbit.target.lerp(fly.t, 0.06); if (camera.position.distanceTo(fly.p) < 0.05) fly = null; }
  orbit.update(); renderer.render(scene, camera); labels.render(scene, camera); requestAnimationFrame(loop);
})();
window.__show = show; window.__wind = setWind; window.__wt = t => { WIND.time.value = t; }; window.__ready = true;
