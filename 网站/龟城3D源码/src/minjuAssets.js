import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';
import { makeMaterials } from '../民居样板/src/kit.js';
import { drawText } from '../民居样板/src/detail.js';
import { makeCityMaterials } from './city.js';

const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);

async function openModel(id, version) {
  if (!version) throw new Error('缺少模型版本：' + id);
  if (location.protocol !== 'file:') return loader.loadAsync(`models/${id}.glb?v=${version}`);
  const script = document.createElement('script');
  script.src = `models/${id}.offline.js?v=${version}`;
  try {
    await new Promise((resolve, reject) => {
      script.onload = resolve;
      script.onerror = () => reject(new Error('无法打开离线模型：' + id));
      document.head.append(script);
    });
    const data = atob(window.hunyuanOfflineModels[id]);
    delete window.hunyuanOfflineModels[id];
    const bytes = new Uint8Array(data.length);
    for (let i = 0; i < data.length; i++) bytes[i] = data.charCodeAt(i);
    return await loader.parseAsync(bytes.buffer, '');
  } finally {
    script.remove();
  }
}

export async function loadMinjuAssets() {
  const start = performance.now();
  const { assets, city, houses, shopKeys } = window.hunyuanMinjuAssets;
  const open = id => openModel(id, assets[id]);
  const [trees, overview, cityModel, jars] = await Promise.all(['trees', 'minju-overview', 'city-base', 'shop-jars'].map(open));
  const M = makeMaterials(), signMaterials = new Map();
  function restore(mesh) {
    const { key, sign } = mesh.material.userData;
    if (key && M[key]) mesh.material = M[key];
    else if (sign) {
      const id = JSON.stringify(sign);
      if (!signMaterials.has(id)) {
        signMaterials.set(id, new THREE.MeshStandardMaterial({ map: drawText(...sign), roughness: 0.8 }));
      }
      mesh.material = signMaterials.get(id);
    } else throw new Error('预制模型材质缺失：' + key);
    mesh.castShadow = mesh.userData.castShadow ?? true;
    mesh.receiveShadow = mesh.userData.receiveShadow ?? true;
    mesh.customDepthMaterial = mesh.material.userData.depth;
  }
  function restoreGroup(group) {
    group.traverse(o => { if (o.isMesh) restore(o); });
    return group;
  }
  const treeModels = new Map(trees.scene.children.map(group => [group.name, restoreGroup(group)]));
  const jarModels = new Map(jars.scene.children.map(group => {
    group.traverse(mesh => {
      if (!mesh.isMesh) return;
      if (mesh.material.userData.sign) restore(mesh);
      else mesh.castShadow = mesh.receiveShadow = true;
    });
    return [group.name, group];
  }));
  const P = {}, boxes = {};
  for (const group of overview.scene.children) {
    const meta = houses[group.name];
    if (!meta) throw new Error('预制模型没有房型资料：' + group.name);
    const low = Object.fromEntries(group.children.map(mesh => [mesh.material.userData.key, mesh.geometry]));
    const doors = meta.doors.map(d => ({ ...d, base: new THREE.Quaternion().fromArray(d.base) }));
    P[group.name] = { ...meta, doors, low, full: null };
    boxes[group.name] = meta.box;
  }
  // Cache by type. If a file is missing, leave the overview model in place.
  const pending = new Map();
  function prepare(id, attach) {
    if (!pending.has(id)) pending.set(id, open(id).then(attach));
    return pending.get(id);
  }
  const loadHouse = key => prepare('minju-' + key, ({ scene }) => {
    P[key].full = restoreGroup(scene.children[0]);
  });
  const loadTrees = () => prepare('trees-details', ({ scene }) => {
    for (const group of scene.children) treeModels.set(group.name, restoreGroup(group));
  });
  function attachCity(scene, materials, mapTexture) {
    const CM = makeCityMaterials(materials, mapTexture);
    const models = { M: materials, CM };
    const root = cityModel.scene.children[0];
    let mapPlane, earth;
    root.traverse(mesh => {
      if (!mesh.isMesh) return;
      const [table, key] = mesh.material.userData.key.split(':');
      mesh.material = models[table][key];
      mesh.castShadow = mesh.userData.castShadow;
      mesh.receiveShadow = mesh.userData.receiveShadow;
      mesh.visible = mesh.userData.visible;
      if (mesh.userData.role === 'map') mapPlane = mesh;
      if (mesh.userData.role === 'earth') earth = mesh;
    });
    if (!mapPlane || !earth) throw new Error('预制城市场景缺少地面');
    scene.add(root);
    const labels = city.labels.map(l => ({ ...l, pos: new THREE.Vector3(l.pos.x, l.pos.y, l.pos.z) }));
    const streets = city.streets.map(line => line.map(p => new THREE.Vector2(p.x, p.y)));
    return { ...city, city: root, CM, mapPlane, earth, labels, streets };
  }
  return { baked: { M, P, boxes, SK: shopKeys, ms: performance.now() - start }, treeModels, jarModels,
    loadHouse, loadTrees, attachCity, layout: window.hunyuanCityLayout };
}
