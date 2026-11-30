import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { boxUV } from './textures.js';

// 「合批」：把一个组里所有静态小网格按材质合并成少数几个大网格，减少每帧的绘制次数（draw call）。
// 不合并：InstancedMesh、名为 section 的剖面、userData.keep 标记的网格（门、可切换显示的东西等）。
export function mergeStatic(root) {
  root.updateMatrixWorld(true);
  const inv = new THREE.Matrix4().copy(root.matrixWorld).invert();
  const buckets = new Map(); // material → [geometry]
  const remove = [];
  root.traverse(o => {
    if (!o.isMesh || o.isInstancedMesh || o.name === 'section' || o.userData.keep || Array.isArray(o.material)) return;
    let p = o.parent, kept = false; while (p && p !== root) { if (p.userData.keep) { kept = true; break; } p = p.parent; }
    if (kept) return;
    const g = normalize(o.geometry).applyMatrix4(new THREE.Matrix4().multiplyMatrices(inv, o.matrixWorld));
    // 防闪烁：砖、石、铺地这类材质按「整座建筑的坐标」重新铺贴图。这样两块同材质的砌体互相穿插时，
    // 重合的那部分面贴图完全一样，叠在一起也看不出闪；砖的大小也不再随盒子大小被拉伸。
    if (o.material.userData.worldUV) boxUV(g, o.material.userData.worldUV);
    if (!buckets.has(o.material)) buckets.set(o.material, []);
    buckets.get(o.material).push(g); remove.push(o);
  });
  for (const o of remove) o.parent.remove(o);
  let n = 0;
  for (const [mat, list] of buckets) {
    // 每块最多约 60 万个顶点，太大的分几块
    for (let i = 0; i < list.length;) {
      const chunk = []; let v = 0;
      while (i < list.length && (v === 0 || v + list[i].attributes.position.count < 600000)) { v += list[i].attributes.position.count; chunk.push(list[i++]); }
      const merged = mergeGeometries(chunk, false);
      if (!merged) continue;
      merged.computeBoundingSphere();
      const m = new THREE.Mesh(merged, mat); m.castShadow = m.receiveShadow = true; m.userData.merged = true;
      root.add(m); n++;
    }
    list.forEach(g => g.dispose());
  }
  return n;
}

// 统一属性：只留 position / normal / uv，全部改成带索引的
function normalize(src) {
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', src.attributes.position.clone());
  if (src.attributes.normal) g.setAttribute('normal', src.attributes.normal.clone());
  const cnt = src.attributes.position.count;
  g.setAttribute('uv', src.attributes.uv ? src.attributes.uv.clone() : new THREE.Float32BufferAttribute(new Float32Array(cnt * 2), 2));
  if (src.index) g.setIndex(src.index.clone());
  else { const idx = new (cnt > 65535 ? Uint32Array : Uint16Array)(cnt); for (let i = 0; i < cnt; i++) idx[i] = i; g.setIndex(new THREE.BufferAttribute(idx, 1)); }
  if (!g.attributes.normal) g.computeVertexNormals();
  // 合并要求索引类型一致：一律用 32 位
  if (!(g.index.array instanceof Uint32Array)) g.setIndex(new THREE.BufferAttribute(Uint32Array.from(g.index.array), 1));
  return g;
}
