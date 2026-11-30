import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { PointerLockControls } from 'three/addons/controls/PointerLockControls.js';
import { updateDoors, toggleDoor, setWindow } from './kit.js';
import { buildLayout, LAYOUTS, buildType, TYPES } from './layouts.js';
import { GLTFExporter } from 'three/addons/exporters/GLTFExporter.js';
import { WIND } from './trees.js';
import { makeEnv } from './env.js';
import { openKangDemo } from './kangdemo.js';

const renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true });
renderer.setPixelRatio(Math.min(devicePixelRatio, 2)); renderer.setSize(innerWidth, innerHeight);
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap; renderer.localClippingEnabled = true;
renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.05;
document.body.appendChild(renderer.domElement);

const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(55, innerWidth / innerHeight, 0.05, 500);

const QS = new URLSearchParams(location.search), TYPE = QS.get('type'), LAY = TYPE ? '' : (QS.get('lay') || 'yijin');
const { K, spawn, name: NAME } = TYPE ? buildType(TYPE) : buildLayout(LAY); scene.add(K.root);
const GATE = { x: spawn[0], z: spawn[1] };
document.getElementById('lays').innerHTML = Object.entries(LAYOUTS).map(([k, [n]]) => `<a href="?lay=${k}" class="${k === LAY ? 'on' : ''}">${n}</a>`).join('');
document.getElementById('types').innerHTML = Object.entries(TYPES).map(([k, [n]]) => `<a href="?type=${k}" class="${k === TYPE ? 'on' : ''}">${n}</a>`).join('');
if (TYPE) document.getElementById('typesBox').open = true;
// —— 导出模型：整座房子（含屋里家具、门窗，门扇是单独的节点）存成一个 .glb ——
async function glbBuffer() { return new GLTFExporter().parseAsync(K.root, { binary: true, onlyVisible: true }); }
document.getElementById('glb').onclick = async () => {
  const buf = await glbBuffer(), a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([buf], { type: 'model/gltf-binary' })); a.download = `浑源民居_${NAME}.glb`; a.click();
};
window.__glb = async () => { const u8 = new Uint8Array(await glbBuffer()); let s = ''; for (let i = 0; i < u8.length; i += 32768) s += String.fromCharCode.apply(null, u8.subarray(i, i + 32768)); return btoa(s); };
window.__name = () => NAME;
// —— 文字：读浏览器里存的改动 ——
const store = { get(k) { try { return localStorage.getItem(k); } catch { return null; } }, set(k, v) { try { localStorage.setItem(k, v); } catch { } }, del(k) { try { localStorage.removeItem(k); } catch { } } };
for (const e of K.texts) { e.def = e.text; const v = store.get('hytext:' + e.id); if (v != null && v !== e.text) e.set(v); }
const ground = new THREE.Mesh(new THREE.PlaneGeometry(300, 300), K.M.earth); ground.rotation.x = -Math.PI / 2; ground.receiveShadow = true;
{ const uv = ground.geometry.attributes.uv; for (let i = 0; i < uv.array.length; i++) uv.array[i] *= 75; }
scene.add(ground);
const bb = new THREE.Box3().setFromObject(K.root), ctr = bb.getCenter(new THREE.Vector3()); ctr.y = 0;
const env = makeEnv(scene, renderer, K.M, { lamps: K.lamps, center: ctr, radius: Math.max(22, bb.getSize(new THREE.Vector3()).length() / 2) });
const tm = document.getElementById('time'), tl = document.getElementById('timeLabel');
const showTime = () => { env.set(+tm.value); const h = Math.floor(+tm.value), m = Math.round((+tm.value - h) * 60); tl.textContent = `${h}:${String(m).padStart(2, '0')}`; };
tm.oninput = showTime; showTime();
for (const g of K.root.children) if (g.name !== '院子') { const c = new THREE.Box3().setFromObject(g).getCenter(new THREE.Vector3()); const l = new THREE.PointLight('#ffe2b0', 4, 8, 1.6); l.position.set(c.x, 2.4, c.z); scene.add(l); if (new THREE.Box3().setFromObject(g).max.y > 8) { const u = l.clone(); u.position.y = 5.6; scene.add(u); } }

// —— 逐层搭建（全院同名的层一起长）——
const layers = K.layers(), slider = document.getElementById('layer'), info = document.getElementById('info');
slider.max = layers.length; slider.value = layers.length;
function showLayers(n) {
  n = Math.min(n, layers.length); layers.forEach((l, i) => l.groups.forEach(g => g.visible = i < n));
  const l = layers[Math.max(0, n - 1)];
  info.innerHTML = n === 0 ? '空地' : `<b>${n}/${layers.length} · ${l.name}</b><br>${l.desc}`;
}
slider.oninput = () => showLayers(+slider.value); showLayers(layers.length);

// —— 揭顶：只画 2.6 米以下，从上面看各屋布局 ——
const cut = new THREE.Plane(new THREE.Vector3(0, -1, 0), 2.6); let cutOn = false;
const mats = new Set(); K.root.traverse(o => o.isMesh && mats.add(o.material));
function setCut(on) { cutOn = on; for (const m of mats) { m.clippingPlanes = on ? [cut] : null; m.needsUpdate = true; } document.getElementById('cut').classList.toggle('on', on); }
document.getElementById('cut').onclick = () => setCut(!cutOn);
document.getElementById('kangBtn').onclick = () => openKangDemo(K.M, { L: 2.7, W: 1.85 });

// —— 镜头 ——
const orbit = new OrbitControls(camera, renderer.domElement); orbit.target.set(0, 1.5, 6); orbit.enableDamping = true;
camera.position.set(20, 18, 32);
if (TYPE) { const sz = bb.getSize(new THREE.Vector3()), c0 = bb.getCenter(new THREE.Vector3()), r = Math.max(2.5, sz.x, sz.z, sz.y * 1.2); orbit.target.set(c0.x, Math.min(1.5, sz.y / 2), c0.z); camera.position.set(c0.x + r * 0.7, r * 0.55 + 1, c0.z + r * 0.95); }
const walk = new PointerLockControls(camera, renderer.domElement); let walking = false;
const P = { x: 0, z: 0, y: 0 };   // 脚的位置
function setWalk(on) {
  walking = on; orbit.enabled = !on;
  if (on) { Object.assign(P, { x: GATE.x, z: GATE.z, y: 0 }); camera.position.set(P.x, 1.6, P.z); camera.lookAt(P.x, 1.6, P.z - 10); walk.lock(); }
  else { walk.unlock(); camera.position.set(20, 18, 32); orbit.target.set(0, 1.5, 6); }
  document.getElementById('walk').classList.toggle('on', on);
}
walk.addEventListener('unlock', () => { if (walking) setWalk(false); });
document.getElementById('walk').onclick = () => setWalk(!walking);

// —— 碰撞：墙、柱、炕挡人；关着的门挡人；台基、踏跺能站 ——
const RAD = 0.25;
const inRect = (r, x, z, pad = 0) => x > r.x0 - pad && x < r.x1 + pad && z > r.z0 - pad && z < r.z1 + pad;
function floorAt(x, z, y = 0) { let h = 0; for (const f of K.floors) if (inRect(f, x, z, 0.03) && f.top > h && f.top <= y + 0.5) h = f.top; return h; }   // 脚下最高、又迈得上去的面（楼上楼下分得开）
function blocked(x, z, y) {
  const f = floorAt(x, z, y);
  const top = Math.max(f, y) + 0.3;
  for (const s of K.solids) if (s.y1 > top && s.y0 < top + 1.4 && inRect(s, x, z, RAD)) return true;
  for (const d of K.doors) if (d.rect && d.open < 0.6 && d.rect.y1 > top && d.rect.y0 < top + 1.4 && inRect(d.rect, x, z, RAD)) return true;
  return false;
}
const keys = {};
addEventListener('keydown', e => { keys[e.code] = true; if (e.code === 'KeyE') nearestDoor(); });
addEventListener('keyup', e => keys[e.code] = false);
function nearestDoor() {
  let best = null, bd = 2.2; for (const d of K.doors) if (d.center && Math.abs(d.center.y - P.y) < 1.2) { const n = Math.hypot(d.center.x - P.x, d.center.z - P.z); if (n < bd) { bd = n; best = d; } }
  if (best) toggleDoor(best); return best;
}
const ray = new THREE.Raycaster();
renderer.domElement.addEventListener('click', e => {
  ray.setFromCamera(walking ? new THREE.Vector2(0, 0) : new THREE.Vector2(e.clientX / innerWidth * 2 - 1, -e.clientY / innerHeight * 2 + 1), camera);
  const hit = ray.intersectObjects(K.root.children, true).find(h => h.object.visible && (!cutOn || h.point.y < 2.6));
  if (!hit || (walking && hit.distance > 3.5)) return;
  const u = hit.object.userData;
  if (u.door) toggleDoor(u.door);
  else if (u.win) u.win.target = u.win.target ? 0 : 1;
  else if (u.text) editText(u.text);
  else if (u.kang) { if (walking) walk.unlock(); openKangDemo(K.M, u.kang); }
});

const clock = new THREE.Clock(), fw = new THREE.Vector3(), rt = new THREE.Vector3();
function step(dx, dz) { if (!blocked(P.x + dx, P.z, P.y)) P.x += dx; if (!blocked(P.x, P.z + dz, P.y)) P.z += dz; }   // 分轴走：贴着墙能滑过去
function loop() {
  if (window.__kangOpen) { clock.getDelta(); requestAnimationFrame(loop); return; }   // 火炕讲解开着时，后面这个场景先停下
  const dt = Math.min(clock.getDelta(), 0.05); WIND.time.value += dt;
  if (walking) {
    const sp = (keys.ShiftLeft ? 4.5 : 2.2) * dt;
    camera.getWorldDirection(fw); fw.y = 0; fw.normalize(); rt.set(-fw.z, 0, fw.x);
    let dx = 0, dz = 0;
    if (keys.KeyW) { dx += fw.x; dz += fw.z; } if (keys.KeyS) { dx -= fw.x; dz -= fw.z; }
    if (keys.KeyD) { dx += rt.x; dz += rt.z; } if (keys.KeyA) { dx -= rt.x; dz -= rt.z; }
    const n = Math.hypot(dx, dz); if (n > 0) step(dx * sp / n, dz * sp / n);
    const f = floorAt(P.x, P.z, P.y); P.y += (f - P.y) * Math.min(1, dt * 12);
    camera.position.set(P.x, P.y + 1.6, P.z);
  } else orbit.update();
  updateDoors(K.doors, dt);
  for (const w of K.windows) if (w.open !== w.target) { w.open += Math.sign(w.target - w.open) * Math.min(Math.abs(w.target - w.open), dt * 2); setWindow(w); }
  renderer.render(scene, camera); requestAnimationFrame(loop);
}
loop();
addEventListener('resize', () => { camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix(); renderer.setSize(innerWidth, innerHeight); });

// —— 截图、走路自测用 ——
window.__view = (px, py, pz, tx, ty, tz) => { orbit.target.set(tx, ty, tz); camera.position.set(px, py, pz); orbit.update(); renderer.render(scene, camera); };
window.__layers = n => { slider.value = n; showLayers(n); };
window.__cut = setCut; window.__openDoors = () => K.doors.forEach(d => { d.target = d.open = 1; d.pivot.rotation.y = d.sign * 1.45; });
window.__walk = (x, z, path) => {   // path: [[dx, dz, 步数, 先按E?]]
  Object.assign(P, { x, z, y: floorAt(x, z, 0) }); const log = [];
  for (const [dx, dz, n, e] of path) { if (e) { const d = nearestDoor(); if (d) { const m = d.rect ? d : d.group; for (const q of [m, m.group]) { q.open = q.target; } } } for (let i = 0; i < n; i++) { step(dx, dz); P.y = floorAt(P.x, P.z, P.y); } log.push([+P.x.toFixed(2), +P.z.toFixed(2), +P.y.toFixed(2)]); }
  return log;
};
window.__info = () => ({ layers: layers.map(l => l.name), doors: K.doors.length, solids: K.solids.length, floors: K.floors.length });
window.__hit = (x, z, y = 0) => K.solids.filter(s => s.y1 > y + 0.3 && s.y0 < y + 1.7 && inRect(s, x, z, RAD)).concat(K.doors.filter(d => d.rect && d.open < 0.6 && inRect(d.rect, x, z, RAD)).map(d => ({door: d.rect})));
window.__floorAt = floorAt; window.__floorsAt = (x, z) => K.floors.filter(f => inRect(f, x, z));
window.__stats = () => { let t = 0, m = 0; K.root.traverse(o => { if (o.isMesh) { m++; t += (o.geometry.index ? o.geometry.index.count : o.geometry.attributes.position.count) / 3; } }); return { tris: Math.round(t), meshes: m, calls: renderer.info.render.calls }; };
window.__time = h => { tm.value = h; showTime(); };
window.__kangDemo = () => openKangDemo(K.M, { L: 2.7, W: 1.85 });
window.__grid = (x0, x1, z0, z1, st) => {   // 走得通的地图：每格 [脚下高度, 挡不挡]（门都当开着）
  const out = [];
  for (let z = z0; z < z1; z += st) { const row = []; for (let x = x0; x < x1; x += st) {
    const f = floorAt(x, z, 0.6), top = f + 0.3; let b = 0;
    for (const s of K.solids) if (s.y1 > top && s.y0 < top + 1.4 && inRect(s, x, z, 0)) { b = 1; break; }
    row.push([+f.toFixed(2), b]); } out.push(row); }
  return out;
};
window.__doorsInfo = () => K.doors.filter(d => d.rect).map(d => ({ x0: d.rect.x0, x1: d.rect.x1, z0: d.rect.z0, z1: d.rect.z1, y: d.center.y, kind: d.kind || '' }));
{ const w = document.createElement('div'); w.id = 'winds'; w.style.margin = '6px 0'; const WN = ['无风', '微风', '大风', '狂风'];
  w.innerHTML = '风：' + WN.map((n, i) => `<button data-w="${i}" style="padding:1px 6px;margin-right:3px">${n}</button>`).join('');
  const set = v => { WIND.strength.value = v; w.querySelectorAll('button').forEach(b => b.classList.toggle('on', +b.dataset.w === v)); };
  w.onclick = e => { if (e.target.dataset.w) set(+e.target.dataset.w); }; set(1); document.getElementById('info').after(w); window.__wind = set; }
window.__ready = true;

// —— 改字：点招牌、幌子、门匾、对联 ——
const ed = document.getElementById('editor'), edIn = document.getElementById('edText'), edT = document.getElementById('edTitle');
let cur = null;
const KIND = { plaque: '匾 / 招牌（横写，从右往左排）', flag: '幌子', couplet: '对联（上联|下联）', vplaque: '竖匾', hengpi: '横批' };
function editText(e) { if (walking) walk.unlock(); cur = e; edT.textContent = `${KIND[e.kind] || '文字'} · ${e.id}`; edIn.value = e.text; ed.style.display = 'block'; edIn.focus(); }
document.getElementById('edOk').onclick = () => { if (!cur) return; cur.set(edIn.value.trim()); store.set('hytext:' + cur.id, cur.text); ed.style.display = 'none'; };
document.getElementById('edReset').onclick = () => { if (!cur) return; cur.set(cur.def); store.del('hytext:' + cur.id); ed.style.display = 'none'; };
document.getElementById('edCancel').onclick = () => { ed.style.display = 'none'; };
edIn.addEventListener('keydown', e => { e.stopPropagation(); if (e.key === 'Enter') document.getElementById('edOk').click(); });
document.getElementById('export').onclick = () => {
  const lines = K.texts.map(e => `  '${e.id}': '${String(e.text).replace(/'/g, "\\'")}',`).join('\n');
  edT.textContent = '把下面这些行粘进 src/signs.js 的 TEXTS 里，替换同名的行'; edIn.value = lines; cur = null; ed.style.display = 'block'; edIn.select();
};
window.__texts = () => K.texts.map(e => [e.id, e.text]);
window.__setText = (id, t) => { const e = K.texts.find(x => x.id === id); e.set(t); };
