import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';
import { mergeStatic } from './merge.js';

// 精细建筑按需与并发流式加载（支持 HTTP GLB 与 file:// 离线 .offline.js，大建筑自动跨帧分片防掉帧）
export function flatMats(M, L) {
  const out = {};
  const walk = (o, p) => {
    for (const k of Object.keys(o)) {
      if (k.startsWith('_')) continue;
      const v = o[k]; if (!v || typeof v !== 'object') continue;
      if (v.isMaterial) { if (!(p + k in out)) out[p + k] = v; }
      else if (!v.isTexture && (Array.isArray(v) || Object.getPrototypeOf(v) === Object.prototype)) walk(v, p + k + '.');
    }
  };
  walk(M, 'M:'); if (L) walk(L, 'L:');
  return out;
}

export const OVERRIDES = ['color', 'emissive', 'roughness', 'metalness', 'side', 'transparent', 'opacity', 'polygonOffset', 'polygonOffsetFactor', 'polygonOffsetUnits', 'flatShading', 'alphaTest', 'depthWrite'];
export const getProp = (m, k) => (m[k] && m[k].isColor) ? m[k].getHex() : m[k];

const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);

function fresh(src) {
  const g = new THREE.BufferGeometry();
  for (const k of Object.keys(src.attributes)) {
    const a = src.attributes[k], n = a.count, s = a.itemSize;
    if (!a.normalized && a.array instanceof Float32Array && !a.isInterleavedBufferAttribute) {
      g.setAttribute(k, new THREE.BufferAttribute(a.array.slice(), s));
    } else {
      const arr = new Float32Array(n * s), get = [a.getX, a.getY, a.getZ, a.getW];
      for (let i = 0; i < n; i++) for (let c = 0; c < s; c++) arr[i * s + c] = get[c].call(a, i);
      g.setAttribute(k, new THREE.BufferAttribute(arr, s));
    }
  }
  if (src.index) g.setIndex(new THREE.BufferAttribute(src.index.array.slice(), 1));
  for (const gr of src.groups) g.addGroup(gr.start, gr.count, gr.materialIndex);
  g.setDrawRange(src.drawRange.start, src.drawRange.count);
  return g;
}

async function fromGltf(scene, table) {
  const cache = new Map();
  const fix = m => {
    if (cache.has(m)) return cache.get(m);
    const u = m.userData || {}; let r = m;
    if (u.mk) {
      const base = table[u.mk];
      if (!base) console.warn('GLB 里的材质在网页里找不到：', u.mk);
      else if (u.over && Object.keys(u.over).length) { r = base.clone(); for (const k in u.over) { if (r[k] && r[k].isColor) r[k].setHex(u.over[k]); else r[k] = u.over[k]; } }
      else r = base;
    } else if (u.p) { for (const k in u.p) { if (r[k] && r[k].isColor) r[k].setHex(u.p[k]); else r[k] = u.p[k]; } r.needsUpdate = true; }
    if (u.mk && r !== m) r.userData = { ...(r.userData || {}), mk: u.mk };   // 记下原来的材质名（夜景认屋脊用）
    cache.set(m, r); return r;
  };
  const nodes = [];
  scene.traverse(o => nodes.push(o));
  let sliceStart = performance.now();
  for (let idx = 0; idx < nodes.length; idx++) {
    const o = nodes[idx];
    const u = o.userData;
    if (u.nm !== undefined) o.name = u.nm;
    if (u.hid) o.visible = false;
    if (o.isMesh) {
      o.material = Array.isArray(o.material) ? o.material.map(fix) : fix(o.material);
      o.castShadow = !!u.cs; o.receiveShadow = !!u.rs;
      o.geometry = fresh(o.geometry);
      if (!o.isInstancedMesh && !o.children.length) {
        o.updateMatrix(); o.geometry.applyMatrix4(o.matrix);
        o.position.set(0, 0, 0); o.quaternion.identity(); o.scale.set(1, 1, 1); o.updateMatrix();
      }
      o.geometry.computeBoundingBox(); o.geometry.computeBoundingSphere();
      if (performance.now() - sliceStart > 10) {
        await new Promise(r => setTimeout(r, 0));
        sliceStart = performance.now();
      }
    }
  }
  const layers = [];
  for (const g of [...scene.children]) if (g.userData.layer) layers.push({ group: g, name: g.userData.name, desc: g.userData.desc });
  return layers;
}

async function openOfflineGlb(id, ver) {
  const script = document.createElement('script');
  script.src = `models/${id}.offline.js${ver ? '?v=' + ver : ''}`;
  try {
    await new Promise((resolve, reject) => {
      script.onload = resolve;
      script.onerror = () => reject(new Error('无法读取离线建筑模型：' + id));
      document.head.append(script);
    });
    const b64 = window.hunyuanOfflineModels?.[id];
    if (!b64) throw new Error('离线建筑数据为空：' + id);
    delete window.hunyuanOfflineModels[id];
    const bin = atob(b64), bytes = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
    return await loader.parseAsync(bytes.buffer, '');
  } finally {
    script.remove();
  }
}

export async function loadBuilding(def, M, url, glbVer = '') {
  const L = def.mats ? def.mats(M) : null;
  if (url) {
    try {
      const gltf = await loader.loadAsync(url);
      return { layers: await fromGltf(gltf.scene, flatMats(M, L)), source: 'glb' };
    } catch (e) { console.warn(`${def.name}：GLB 读不到（${e.message || e}），改为备用加载`); }
  } else if (location.protocol === 'file:' && !new URLSearchParams(location.search).has('noglb')) {
    try {
      const gltf = await openOfflineGlb(def.id, glbVer);
      return { layers: await fromGltf(gltf.scene, flatMats(M, L)), source: 'glb' };
    } catch (e) { console.warn(`${def.name}：离线副本未命中（${e.message || e}），改为现场生成`); }
  }
  const { layers } = L ? def.build(M, L) : def.build(M);
  layers.forEach(l => mergeStatic(l.group));
  return { layers, source: 'build' };
}
