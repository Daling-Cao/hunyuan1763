import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';
import * as SkeletonUtils from 'three/addons/utils/SkeletonUtils.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

// 人物素材库
// ---------------------------------------------------------------
// 人物不再用代码画，改用现成的免费素材：
//   Quaternius「Ultimate Animated Character Pack」（CC0 公共领域，可商用、可修改、不必署名）
//   https://quaternius.com/packs/ultimatedanimatedcharacter.html
// 原素材是现代服装（T 恤、厨师服、白大褂……），这里按清代城里人重新上色：
//   靛蓝、灰、褐、黑的土布衣裳，黑头发，肤色换成黄皮肤，白大褂改成长衫，安全帽、礼帽去掉，主角加一顶瓜皮帽。
// 所有人物共用同一套骨骼，走、跑、站的动作各一份（男、女分开），省流量。
//
// 数据在 models/people-data.js（打包时由 pack_people.mjs 生成，GLB 转成 base64），
// 用 <script> 读进来，所以双击打开（file://）也能用。
// ---------------------------------------------------------------

const C = {
  hair: '#1b1714', grey: '#bdb9b1', ind: '#2f4664', blu: '#3f5f86', gry: '#5d6166', brn: '#6b4a33', blk: '#262420',
  tan: '#a08a68', wht: '#ddd5c4', grn: '#4f5f4b', red: '#7a2f2b', lbl: '#8ba1b5', pur: '#5b4257', face: '#1f1711', robe: '#34557f',
};
const SKINS = ['#e2b48c', '#d8a77d', '#cc986f', '#e9c3a0'];
// [模型, 性别, 颜色（按材质名）, 隐藏的材质]
export const VARIANTS = [
  ['Kimono_Male', 'M', { Clothes: C.ind, Band: C.blk }],                     // 长衫
  ['Casual_Male', 'M', { Shirt: C.blu, Pants: C.blk, Belt: C.blk }],         // 短褂
  ['Kimono_Female', 'F', { Clothes: C.lbl, Band: C.ind }],
  ['Worker_Male', 'M', { Shirt: C.wht, Vest: C.blk, Pants: C.ind }, ['Hat']], // 白布褂外罩坎肩
  ['Doctor_Male_Old', 'M', { Main: C.ind, Black: C.blk, Brown: C.blk, Hair: C.grey }], // 老先生，长袍
  ['Casual2_Female', 'F', { Shirt: C.pur, Pants: C.blk, Belt: C.blk }],
  ['Casual_Bald', 'M', { Shirt: C.tan, Pants: C.brn, Belt: C.blk }],         // 光头脚夫
  ['Casual3_Male', 'M', { Shirt: C.gry, Pants: C.blk, Belt: C.blk }],
  ['Doctor_Female_Old', 'F', { Main: C.brn, Black: C.blk, Brown: C.blk, Hair: C.grey }],
  ['Kimono_Male', 'M', { Clothes: C.gry, Band: C.blk }],
  ['Chef_Male', 'M', { Clothes: C.wht, DarkClothes: C.gry, Band: C.blk }],   // 伙计
  ['Casual_Female', 'F', { Shirt: C.grn, Pants: C.blk, Belt: C.blk }],
  ['OldClassy_Male', 'M', { Shirt: C.brn, Detail: C.brn, Pants: C.blk, Belt: C.blk, Hair: C.grey }, ['Hat']],
  ['Casual2_Male', 'M', { Shirt: C.wht, Pants: C.ind, Belt: C.blk }],
  ['Worker_Female', 'F', { Shirt: C.lbl, Vest: C.ind, Pants: C.blk }, ['Hat']],
  ['Kimono_Male', 'M', { Clothes: C.brn, Band: C.tan }],
  ['Casual3_Female', 'F', { Shirt: C.red, Pants: C.blk, Belt: C.blk }],
  ['Doctor_Male_Young', 'M', { Main: C.gry, Black: C.blk, Brown: C.blk }],
  ['Kimono_Female', 'F', { Clothes: C.red, Band: C.blk }],
  ['Chef_Female', 'F', { Clothes: C.wht, DarkClothes: C.blk, Band: C.ind }],
];
// 主角：蓝布长袍、黑里衣，头戴瓜皮帽
export const PLAYER_VARIANT = ['Doctor_Male_Young', 'M', { Main: C.robe, Black: C.blk, Brown: C.blk }];

const HEIGHT = { M: 1.68, F: 1.58 };   // 原素材高约 3 个单位，缩到真人身高

let lib = null;
let startPeople;
const firstPaint = new Promise(resolve => { startPeople = resolve; });
export function allowPeopleLoading() { startPeople(); }

export function loadPeople() {
  if (lib) return lib;
  lib = (async () => {
    await firstPaint;
    if (!window.__HUNYUAN_PEOPLE) await new Promise((ok, fail) => {
      const s = document.createElement('script');
      s.src = 'models/people-data.js?v=__PEOPLEVER__';
      s.onload = ok; s.onerror = () => fail(new Error('人物素材 models/people-data.js 读不到'));
      document.head.appendChild(s);
    });
    const data = window.__HUNYUAN_PEOPLE.files, loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
    let sliceStarted = performance.now();
    const parse = async name => {
      if (performance.now() - sliceStarted > 24) {
        await new Promise(resolve => setTimeout(resolve, 0));
        sliceStarted = performance.now();
      }
      const b = atob(data[name]), u = new Uint8Array(b.length);
      for (let i = 0; i < b.length; i++) u[i] = b.charCodeAt(i);
      return loader.parseAsync(u.buffer, '');
    };
    const models = {};
    const animals = {}, items = {};
    for (const n of Object.keys(data)) if (n.startsWith('animal_')) animals[n.slice(7)] = await parse(n);
      else if (n.startsWith('item_')) items[n.slice(5)] = await parse(n);
      else if (!n.startsWith('anim_')) models[n] = await parse(n);
    const clips = {};
    for (const g of ['M', 'F']) {
      const a = await parse('anim_' + g); clips[g] = {};
      for (const c of a.animations) clips[g][c.name] = c;
    }
    for (const g of [...Object.values(animals), ...Object.values(items)]) g.scene.traverse(o => { if (o.isMesh) (Array.isArray(o.material) ? o.material : [o.material]).forEach(m => { m.userData.noWeather = true; }); });
    return { models, clips, animals, items };
  })();
  lib.catch(e => console.warn(e.message));
  return lib;
}

// 所有人物共用一个材质：颜色写在顶点上，一个人只要画一次（原来每种颜色画一次）
const mat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.88, metalness: 0 });
mat.name = 'people'; mat.userData.noWeather = true;   // 人身上不积雪（会动的东西积雪很怪）
const variantCache = new Map();

// 做出一种人（模型 + 配色）的「母版」：几块按材质分开的网格合成一块，顶点染色
function master(L, v, skinIdx) {
  const key = v[0] + JSON.stringify(v[2]) + (v[3] || '') + skinIdx;
  if (variantCache.has(key)) return variantCache.get(key);
  const [model, sex, colors, hide = []] = v;
  const src = SkeletonUtils.clone(L.models[model].scene);
  src.updateMatrixWorld(true);
  const parts = []; let skel = null, bind = null, host = null;
  src.traverse(o => {
    if (!o.isSkinnedMesh) return;
    const name = o.material.name;
    if (hide.includes(name)) return;
    host = host || o; skel = o.skeleton; bind = o.bindMatrix;
    const g = o.geometry.clone();
    for (const k of Object.keys(g.attributes)) if (!['position', 'normal', 'skinIndex', 'skinWeight'].includes(k)) g.deleteAttribute(k);
    // 量化过的顶点还原成普通浮点，合并时才对得上
    for (const k of ['position', 'normal', 'skinWeight']) { const a = g.attributes[k]; if (a.normalized || !(a.array instanceof Float32Array)) { const f = new Float32Array(a.count * a.itemSize); for (let i = 0; i < a.count; i++) for (let c = 0; c < a.itemSize; c++) f[i * a.itemSize + c] = a.getComponent(i, c); g.setAttribute(k, new THREE.BufferAttribute(f, a.itemSize)); } }
    { const a = g.attributes.skinIndex; if (!(a.array instanceof Uint16Array)) g.setAttribute('skinIndex', new THREE.BufferAttribute(Uint16Array.from(a.array), 4)); }
    const hex = name === 'Skin' ? SKINS[skinIdx % SKINS.length] : name === 'Face' ? C.face : name === 'Hair' ? (colors.Hair || C.hair) : (colors[name] || '#' + o.material.color.getHexString());
    const col = new THREE.Color(hex), n = g.attributes.position.count, arr = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) col.toArray(arr, i * 3);
    g.setAttribute('color', new THREE.BufferAttribute(arr, 3));
    if (!g.index) g.setIndex([...Array(n).keys()]);
    parts.push(g);
  });
  const geo = mergeGeometries(parts, false);
  const mesh = new THREE.SkinnedMesh(geo, mat);
  mesh.name = 'body'; mesh.frustumCulled = false;
  host.parent.add(mesh); mesh.position.copy(host.position); mesh.quaternion.copy(host.quaternion); mesh.scale.copy(host.scale);
  mesh.bind(skel, bind);
  const drop = []; src.traverse(o => { if (o.isSkinnedMesh && o !== mesh) drop.push(o); }); drop.forEach(o => o.removeFromParent());
  const root = new THREE.Group(); root.add(src);
  // 原地量身高（站立姿势），缩放到真人身高，脚底放在 y=0
  const box = new THREE.Box3(); src.updateMatrixWorld(true);
  const p = new THREE.Vector3(), pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i += 3) { mesh.getVertexPosition(i, p); p.applyMatrix4(mesh.matrixWorld); box.expandByPoint(p); }
  const s = HEIGHT[sex] / (box.max.y - box.min.y);
  src.scale.multiplyScalar(s); src.position.y = -box.min.y * s;
  const out = { root, sex };
  variantCache.set(key, out);
  return out;
}

// 造一个会动的人：返回 { object, mixer, play(name) }
export function spawn(L, v, skinIdx = 0) {
  const m = master(L, v, skinIdx);
  const object = SkeletonUtils.clone(m.root);
  object.traverse(o => { if (o.isMesh) { o.castShadow = false; o.receiveShadow = false; o.frustumCulled = false; } });
  const mixer = new THREE.AnimationMixer(object), clips = L.clips[m.sex], actions = {};
  let cur = null;
  // once：只放一遍、停在最后一帧（摔倒、挥刀、跳）；reverse：倒着放（摔倒的动作倒放 = 爬起来）
  function play(name, fade = 0.25, timeScale = 1, once = false, reverse = false) {
    const clip = clips[name] || clips.Idle;
    let a = actions[name]; if (!a) a = actions[name] = mixer.clipAction(clip);
    a.setLoop(once ? THREE.LoopOnce : THREE.LoopRepeat, once ? 1 : Infinity); a.clampWhenFinished = once;
    if (cur === a && !once) { a.timeScale = timeScale; return a; }
    a.reset(); a.timeScale = reverse ? -timeScale : timeScale; if (reverse) a.time = clip.duration;
    a.play(); if (cur && cur !== a && fade > 0) cur.crossFadeTo(a, fade, false); else if (cur && cur !== a) cur.stop();
    cur = a; return a;
  }
  const dur = name => (clips[name] || clips.Idle).duration;
  return { object, mixer, play, dur, sex: m.sex };
}

// 瓜皮帽：六瓣黑缎小帽 + 红结子，挂在头骨上
export function addSkullcap(object) {
  let head = null; object.traverse(o => { if (o.isBone && o.name === 'Head' && !head) head = o; });
  if (!head) return;
  const g = new THREE.Group(); g.name = '瓜皮帽';
  const black = new THREE.MeshStandardMaterial({ color: '#141414', roughness: 0.55 }), red = new THREE.MeshStandardMaterial({ color: '#a3261c', roughness: 0.6 });
  black.userData.noWeather = red.userData.noWeather = true;
  const dome = new THREE.Mesh(new THREE.SphereGeometry(1, 18, 9, 0, Math.PI * 2, 0, Math.PI / 2), black); dome.scale.y = 0.78; g.add(dome);
  const rim = new THREE.Mesh(new THREE.CylinderGeometry(1.01, 1.01, 0.16, 18), black); rim.position.y = 0.04; g.add(rim);
  const knot = new THREE.Mesh(new THREE.SphereGeometry(0.17, 10, 8), red); knot.position.y = 0.8; g.add(knot);
  g.position.set(0, 0.72, 0.03); g.scale.setScalar(0.72);   // 头骨坐标里的位置（骨骼原本按 1:1.9 缩放过）
  head.add(g);
  g.userData.head = head;
  return g;
}

// 牲口：马、驴（Quaternius「Ultimate Animated Animals」，CC0）。按身高缩放，返回 { object, mixer, play }
const animalCache = new Map();
export function spawnAnimal(L, name, height) {
  const src = L.animals[name]; if (!src) return null;
  let m = animalCache.get(name + height);
  if (!m) {
    const o = SkeletonUtils.clone(src.scene); o.updateMatrixWorld(true);
    const box = new THREE.Box3(), p = new THREE.Vector3();
    o.traverse(c => { if (c.isSkinnedMesh) { const pos = c.geometry.attributes.position; for (let i = 0; i < pos.count; i += 2) { c.getVertexPosition(i, p); p.applyMatrix4(c.matrixWorld); box.expandByPoint(p); } } });
    const s = height / (box.max.y - box.min.y); o.scale.multiplyScalar(s); o.position.y = -box.min.y * s;
    const root = new THREE.Group(); root.add(o); m = { root, len: (box.max.z - box.min.z) * s }; animalCache.set(name + height, m);
  }
  const object = SkeletonUtils.clone(m.root);
  object.traverse(o => { if (o.isMesh) { o.castShadow = false; o.frustumCulled = false; } });
  const mixer = new THREE.AnimationMixer(object), actions = {}; let cur = null;
  const play = (n, fade = 0.3) => {
    const clip = src.animations.find(c => c.name === n) || src.animations[0];
    const a = actions[n] || (actions[n] = mixer.clipAction(clip)); if (cur === a) return;
    a.reset().play(); if (cur) cur.crossFadeTo(a, fade, false); cur = a;
  };
  return { object, mixer, play, len: m.len };
}

// 兵器、盾牌（KayKit「Adventurers」，CC0）：复制一件，缩放 s 倍。原点在握把处，刃朝 +y
export function spawnItem(L, name, s = 0.5) {
  const src = L.items[name]; if (!src) return null;
  const o = src.scene.clone(true); o.scale.setScalar(s); o.name = name;
  o.traverse(c => { if (c.isMesh) { c.castShadow = true; c.receiveShadow = true; } });
  return o;
}
