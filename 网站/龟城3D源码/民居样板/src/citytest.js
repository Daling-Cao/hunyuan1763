import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { makeMaterials } from './kit.js';
import { buildCity } from './city.js';
import { makeEnv } from './env.js';

// 全城试验：几十座院子一起摆，看远近分级以后流不流畅
const renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true });
renderer.setPixelRatio(Math.min(devicePixelRatio, 2)); renderer.setSize(innerWidth, innerHeight);
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping; document.body.appendChild(renderer.domElement);
const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(55, innerWidth / innerHeight, 0.1, 1200);
const M = makeMaterials();
const params = new URLSearchParams(location.search), rows = +(params.get('rows') || 8);
const t0 = performance.now();
const city = buildCity(scene, M, { rows });
const buildMs = Math.round(performance.now() - t0);
const ctr = city.box.getCenter(new THREE.Vector3()); ctr.y = 0;
const ground = new THREE.Mesh(new THREE.PlaneGeometry(800, 800), M.earth); ground.rotation.x = -Math.PI / 2; ground.receiveShadow = true;
{ const uv = ground.geometry.attributes.uv; for (let i = 0; i < uv.array.length; i++) uv.array[i] *= 200; }
ground.position.copy(ctr); scene.add(ground);
const env = makeEnv(scene, renderer, M, { center: ctr.clone(), radius: 70, maxLights: 0 });
scene.fog.far = 600;
const orbit = new OrbitControls(camera, renderer.domElement); orbit.enableDamping = true; orbit.maxPolarAngle = Math.PI * 0.49;
orbit.target.copy(ctr); camera.position.set(ctr.x + 60, 120, ctr.z + city.box.getSize(new THREE.Vector3()).z * 0.7);
// WASD 平移
const keys = {}; addEventListener('keydown', e => keys[e.code] = true); addEventListener('keyup', e => keys[e.code] = false);
const tm = document.getElementById('time'), tl = document.getElementById('timeLabel');
const showTime = () => { env.set(+tm.value); tl.textContent = `${Math.floor(+tm.value)}:${String(Math.round((+tm.value % 1) * 60)).padStart(2, '0')}`; }; tm.oninput = showTime; showTime();
document.getElementById('down').onclick = () => { const l = city.lots[Math.floor(city.lots.length / 2)]; orbit.target.copy(l.c); camera.position.set(l.c.x + 18, 9, l.c.z + 26); };
document.getElementById('up').onclick = () => { orbit.target.copy(ctr); camera.position.set(ctr.x + 60, 120, ctr.z + 160); };
const st = document.getElementById('stats'); const P = city.protos;
let frames = 0, last = performance.now(), fps = 0;
const f = new THREE.Vector3(), rt = new THREE.Vector3();
function loop() {
  const now = performance.now();
  camera.getWorldDirection(f); f.y = 0; f.normalize(); rt.set(-f.z, 0, f.x);
  const sp = (keys.ShiftLeft ? 60 : 20) * 0.016 * Math.max(1, camera.position.y / 30); const mv = new THREE.Vector3();
  if (keys.KeyW) mv.add(f); if (keys.KeyS) mv.sub(f); if (keys.KeyD) mv.add(rt); if (keys.KeyA) mv.sub(rt);
  if (mv.lengthSq()) { mv.normalize().multiplyScalar(sp); camera.position.add(mv); orbit.target.add(mv); }
  orbit.update(); city.update(camera); env.follow(orbit.target.clone().setY(0));
  renderer.render(scene, camera);
  frames++; if (now - last > 500) { fps = Math.round(frames * 1000 / (now - last)); frames = 0; last = now;
    st.innerHTML = `院子 ${city.lots.length} 座 · 精模 ${city.active.size} 座<br>每秒 ${fps} 帧 · 绘制 ${renderer.info.render.calls} 次 · 三角形 ${(renderer.info.render.triangles / 1e6).toFixed(2)} 百万<br>生成用了 ${buildMs} 毫秒<br>` +
      Object.values(P).map(p => `${p.name}：精模 ${(p.tris / 1000).toFixed(0)}k / 简模 ${(p.lowTris / 1000).toFixed(1)}k 三角形`).join('<br>'); }
  requestAnimationFrame(loop);
}
loop();
addEventListener('resize', () => { camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix(); renderer.setSize(innerWidth, innerHeight); });
window.__view = (px, py, pz, tx, ty, tz) => { orbit.target.set(tx, ty, tz); camera.position.set(px, py, pz); orbit.update(); city.update(camera); env.follow(orbit.target.clone().setY(0)); renderer.render(scene, camera); };
window.__ctr = () => [ctr.x, ctr.z, city.lots.length, buildMs]; window.__time = h => { tm.value = h; showTime(); };
window.__stats = () => st.innerText; window.__lot = i => city.lots[i].c.toArray();
window.__ready = true;
