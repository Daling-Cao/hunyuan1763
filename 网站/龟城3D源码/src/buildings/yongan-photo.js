import * as THREE from 'three';

// 永安寺的实物照片贴图（壁画、大字、匾额、对联、彩画、脊饰）
// 来源：维基共享资源 Category:Yong'an Temple (Hunyuan)，作者 Patrick20242023，CC BY-SA 4.0。
// 本项目做过透视校正、多张拼接、去除现场照明不均和偏色；署名与改动说明见 CREDITS.md。
// 文件放在 models/yongansi/*.webp；双击 HTML 打开（file://）时改读 models/yongansi-photo.offline.js。
export const PHOTO_VER = '20261227a';
const cache = new Map();
let offline = null;

function offlineData() {
  return offline ||= new Promise((ok, no) => {
    if (window.hunyuanYonganPhoto) return ok(window.hunyuanYonganPhoto);
    const s = document.createElement('script'); s.src = `models/yongansi-photo.offline.js?v=${PHOTO_VER}`;
    s.onload = () => ok(window.hunyuanYonganPhoto || {}); s.onerror = () => no(new Error('读不到永安寺照片贴图')); document.head.append(s);
  });
}

const LITE = typeof matchMedia === 'function' && matchMedia('(pointer: coarse)').matches;   // 手机、平板：大图缩一半，省显存
async function load(name) {
  const im = new Image(); im.decoding = 'async';
  im.src = location.protocol === 'file:' ? (await offlineData())[name] : `models/yongansi/${name}.webp?v=${PHOTO_VER}`;
  await im.decode();
  if (!LITE || im.naturalWidth < 1500) return im;
  const c = document.createElement('canvas'); c.width = im.naturalWidth >> 1; c.height = im.naturalHeight >> 1;
  c.getContext('2d').drawImage(im, 0, 0, c.width, c.height); return c;
}

// 给材质挂一张照片：图到了再生效，没到之前用底色顶着，不会先黑一下
export function photo(mat, name, { wrap = 0, bump = 0, glow = 0, rep = null } = {}) {
  mat.userData.photo = name;
  if (typeof Image === 'undefined') return mat;                 // 导出 GLB 时在 Node 里运行，不需要图
  if (!cache.has(name)) {
    const t = new THREE.Texture(); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
    cache.set(name, { t, p: load(name).then(im => { t.image = im; t.needsUpdate = true; }) });
  }
  const { t, p } = cache.get(name);
  if (rep) t.repeat.set(1 / rep[0], 1 / rep[1]);   // 一幅贴图实际多宽、多高（米）
  if (wrap) t.wrapS = t.wrapT = wrap;
  mat.userData.ready = p.then(() => {
    mat.map = t; mat.color.set(mat.userData.tint || '#ffffff');
    if (bump) { mat.bumpMap = t; mat.bumpScale = bump; }
    if (glow) { mat.emissiveMap = t; mat.emissive.set('#ffffff'); mat.emissiveIntensity = glow; }
    mat.needsUpdate = true;
  }).catch(e => console.warn(`永安寺贴图 ${name}：${e.message || e}`));
  return mat;
}
export const photoReady = mats => Promise.all(mats.map(m => m.userData?.ready).filter(Boolean));
