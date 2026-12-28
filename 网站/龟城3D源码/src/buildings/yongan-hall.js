import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { boxUV } from '../textures.js';
import { box, cyl } from '../parts.js';
import { photo } from './yongan-photo.js';
import SHAPES from './yongan-shapes.js';

// 传法正宗之殿（元延祐二年，1315）精修模型
// 尺寸推算：「莊」字实测高 376 厘米（恒山风景名胜区管理中心《永安寺殿宇外壁大字探究及其他》），以它作标尺量正面照片：
//   梢间约 4.8 米、砖墙高约 4.3 米；明间约 5.2、次间约 4.5 米；出檐约 2 米；正脊到檐口高差约 4.5 米。
//   壁画平均高 3.245 米、总面积约 187 平方米（百度百科），反推山墙内净长约 14.4 米，与进深 15 米相合。
// 构架：六架椽屋，四椽栿对后乳栿用三柱，减去前槽金柱；斗栱五铺作单抄单下昂、重栱计心造（中国文物网）。
// 没有测绘图：柱径、梁断面、斗栱分件、天花标高仍是照片估算，误差可能到二三十厘米。
export const PB = 1.5;
const XS = [-12, -7.1, -2.6, 2.6, 7.1, 12], ZS = [-7.5, -2.5, 2.5, 7.5];
const HX = 12, HZ = 7.5, WH = 4.3;
const DB = PB + 4.87;                         // 普拍枋顶 = 斗栱底
const OV = 2.0, WOX = HX + OV, WOZ = HZ + OV; // 出檐
const WIX = 5.0;                              // 正脊半长
const YO = PB + 6.0, YR = PB + 10.5;          // 檐口、正脊底
const LIFT = 0.62, FLARE = 0.28;              // 翼角起翘、出翘
const at = (o, x = 0, y = 0, z = 0, ry = 0) => { o.position.set(x, y, z); o.rotation.y = ry; return o; };
const V = (x, y, z) => new THREE.Vector3(x, y, z);
const rng = seed => { let s = seed; return () => ((s = s * 16807 % 2147483647) - 1) / 2147483646; };

// ———————————————— 材质 ————————————————
export function hallMats(M) {
  const std = o => { const m = new THREE.MeshStandardMaterial(o); M._all && M._all.push(m); return m; };
  const D = THREE.DoubleSide, MR = THREE.MirroredRepeatWrapping, R = THREE.RepeatWrapping;
  const K = {};
  // 壁画：殿里很暗，加一点点自发光，像手电照着看
  for (const n of ['west1', 'west2', 'east1', 'east2', 'northW', 'northE', 'southW', 'southE']) K[n] = photo(std({ color: '#75654d', roughness: 0.92 }), n, { glow: 0.3 });
  for (const n of ['wall_zhuang', 'wall_yan', 'wall_huxiao', 'wall_longyin']) K[n] = photo(std({ color: '#b5a283', roughness: 0.96 }), n, { bump: 1.6 });
  K.ochre = photo(std({ color: '#b5a283', roughness: 0.96 }), 'ochre', { wrap: MR, bump: 1.2, rep: [0.82, 3.44] }); K.ochre.userData.worldUV = 1; K.ochre.userData.tint = '#f3e8d6';
  K.plaque = photo(std({ color: '#2a4fb0', roughness: 0.55 }), 'plaque', { bump: 0.8 });
  K.cplR = photo(std({ color: '#14181f', roughness: 0.45 }), 'cpl_r'); K.cplL = photo(std({ color: '#14181f', roughness: 0.45 }), 'cpl_l');
  // 木：timber 横纹（旧灰木），wood 竖纹（门扇柱子）
  K.timber = photo(std({ color: '#6a6052', roughness: 0.93 }), 'timber', { wrap: MR, bump: 1, rep: [1.5, 0.33] }); K.timber.userData.worldUV = 1; K.timber.userData.tint = '#efe6d8';
  K.timberD = photo(std({ color: '#4a4239', roughness: 0.94 }), 'timber', { wrap: MR }); K.timberD.userData.worldUV = 1; K.timberD.userData.tint = '#8f8373';
  K.wood = photo(std({ color: '#5f5143', roughness: 0.88 }), 'wood', { wrap: MR, bump: 0.8, rep: [0.62, 0.95] }); K.wood.userData.worldUV = 1; K.wood.userData.tint = '#fff4e6';
  K.woodDk = std({ color: '#2b241e', roughness: 0.95 });
  K.iron = std({ color: '#39352f', roughness: 0.5, metalness: 0.6 });
  // 殿内
  K.lacquer = std({ color: '#64231b', roughness: 0.5 });
  K.colBase = std({ color: '#a08a6c', roughness: 0.9 });
  K.rafterIn = std({ color: '#3a464c', roughness: 0.9 });
  K.board = std({ color: '#87473a', roughness: 0.95, side: D });
  K.plaster = std({ color: '#b3a68e', roughness: 0.96, side: D });
  K.plasterD = std({ color: '#4a4741', roughness: 0.95 });
  K.dado = std({ color: '#77716a', roughness: 0.95 });
  K.dadoRed = std({ color: '#5b322a', roughness: 0.92 });
  K.dadoIn = std({ color: '#4a463f', roughness: 0.95 });
  K.beam = photo(std({ color: '#3f6b58', roughness: 0.72 }), 'beam', { glow: 0.16 });
  K.green = photo(std({ color: '#47683f', roughness: 0.8 }), 'greenwood', { wrap: MR, glow: 0.12, rep: [1.2, 0.1] }); K.green.userData.worldUV = 1;
  K.red = std({ color: '#8c3229', roughness: 0.75, emissive: '#2a0d09' });
  for (const n of ['coffer', 'coffer2', 'panel_long', 'tri', 'hexdragon', 'disc']) K[n] = photo(std({ color: '#2f4a38', roughness: 0.75 }), n, { glow: 0.3 });
  K.mini = std({ color: '#ffffff', roughness: 0.75, emissive: '#10140f' });
  K.miniTip = std({ color: '#d5cb9a', roughness: 0.7, emissive: '#25221a' });
  // 屋面
  K.tubeY = std({ map: tubeTex([238, 158, 98], 5), roughness: 0.34, metalness: 0.04 });
  K.tubeB = std({ map: tubeTex([44, 132, 138], 9), roughness: 0.34, metalness: 0.04 });
  K.panY = std({ map: panTex([158, 116, 78], 3), roughness: 0.6, side: D });
  K.panB = std({ map: panTex([34, 88, 92], 4), roughness: 0.6, side: D });
  K.turq = std({ map: tubeTex([64, 176, 176], 13), roughness: 0.3, metalness: 0.04 });
  K.ridgeP = photo(std({ color: '#2f7f83', roughness: 0.4 }), 'ridge', { wrap: R, bump: 1.4 });
  K.ridgeH = photo(std({ color: '#2f7f83', roughness: 0.4 }), 'hip', { wrap: R, bump: 1.4 });
  K.ridgeset = photo(std({ color: '#7c7046', roughness: 0.42 }), 'ridgeset', { bump: 1.2 });
  // 贴在构件表面的薄片（大字砖面、彩画、脊饰、对联）离底子只有一两厘米，远看会闪：固定先后次序
  for (const [n, k] of [['wall_zhuang', 2], ['wall_yan', 2], ['wall_huxiao', 2], ['wall_longyin', 2], ['beam', 2], ['ridgeP', 2], ['ridgeset', 3], ['cplL', 2], ['cplR', 2], ['red', 2], ['dadoIn', 2], ['dado', 3]])
    Object.assign(K[n], { polygonOffset: true, polygonOffsetFactor: -k, polygonOffsetUnits: -k * 3 });
  return K;
}
function canvas(w, h, draw) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; return t;
}
// 筒瓦：一节一节，每节颜色略有不同，接缝发暗，瓦背一道高光
function tubeTex(base, seed) {
  return canvas(256, 512, (g, W, H) => {
    const r = rng(seed * 7919 + 1);
    for (let i = 0; i < 8; i++) for (let j = 0; j < 8; j++) {
      const k = 0.84 + r() * 0.34, w = r() < 0.16 ? 34 : 0, x = i * 32, y = j * 64;
      g.fillStyle = `rgb(${base.map(c => Math.min(255, c * k + w) | 0).join(',')})`; g.fillRect(x, y, 32, 64);
      for (let q = 0; q < 26; q++) { g.fillStyle = `rgba(${r() < 0.5 ? '40,26,16' : '255,238,210'},${r() * 0.16})`; g.fillRect(x + r() * 28, y + r() * 60, 2 + r() * 8, 1 + r() * 5); }
      g.fillStyle = 'rgba(30,20,14,0.62)'; g.fillRect(x, y, 32, 3); g.fillStyle = 'rgba(255,240,215,0.25)'; g.fillRect(x, y + 4, 32, 3);
    }
  });
}
// 板瓦：一片压一片的弧线
function panTex(base, seed) {
  return canvas(256, 256, (g, W, H) => {
    const r = rng(seed * 104729 + 3); g.fillStyle = `rgb(${base})`; g.fillRect(0, 0, W, H);
    for (let j = 0; j < 16; j++) for (let i = 0; i < 4; i++) {
      const k = 0.72 + r() * 0.5; g.fillStyle = `rgb(${base.map(c => Math.min(255, c * k) | 0).join(',')})`;
      g.beginPath(); g.ellipse(i * 64 + 32, j * 16, 34, 13, 0, 0, Math.PI); g.fill();
      g.strokeStyle = 'rgba(24,17,12,0.75)'; g.lineWidth = 3; g.beginPath(); g.ellipse(i * 64 + 32, j * 16, 34, 13, 0, 0, Math.PI); g.stroke();
    }
  });
}

// ———————————————— 照片抠形的立体件 ————————————————
// 轮廓拉伸成实体，正反两面都贴照片；w 为整幅宽度（米），底边中点在原点
function carved(name, w, depth, mat, bevel = 0) {
  const s = SHAPES[name], h = w / s.a, P = ([u, v]) => new THREE.Vector2((u - 0.5) * w, v * h);
  const sh = new THREE.Shape(s.o.map(P)); for (const q of s.h) sh.holes.push(new THREE.Path(q.map(P)));
  const g = new THREE.ExtrudeGeometry(sh, { depth: depth - 2 * bevel, bevelEnabled: bevel > 0, bevelThickness: bevel, bevelSize: bevel, bevelOffset: -bevel, bevelSegments: 2 });
  g.translate(0, 0, -depth / 2 + bevel);
  const p = g.attributes.position, uv = g.attributes.uv, [rx, ry, rw, rh] = s.r, m = 0.012;
  for (let i = 0; i < p.count; i++) uv.setXY(i, rx + rw * THREE.MathUtils.clamp(p.getX(i) / w + 0.5, m, 1 - m), ry + rh * THREE.MathUtils.clamp(p.getY(i) / h, m, 1 - m));
  return new THREE.Mesh(g, mat);
}

// ———————————————— 屋面曲面 ————————————————
const prof = v => YO + (YR - YO) * (0.58 * v + 0.42 * v * v);
const hipX = v => WOX + (WIX - WOX) * Math.pow(v, 1.08);              // 推山：戗脊略向外弯
const hipZ = v => WOZ * (1 - v);
const corner = (e, v) => { const t = Math.max(0, 1 - e / 4.6); return t * t * Math.pow(1 - v, 2.1); };
// side 0 南 1 东 2 北 3 西；s 沿檐方向的坐标（米），v 从檐口 0 到脊 1；dy 法向近似取竖直偏移
function roofP(side, s, v, dy = 0) {
  const along = side % 2 ? hipZ(v) : hipX(v), out = side % 2 ? hipX(v) : hipZ(v), c = corner(Math.max(0, along - Math.abs(s)), v);
  const d = out + FLARE * c, y = prof(v) + LIFT * c + dy, ss = s + Math.sign(s) * FLARE * c;
  return side === 0 ? V(ss, y, d) : side === 1 ? V(d, y, -ss) : side === 2 ? V(-ss, y, -d) : V(-d, y, ss);
}
const vEnd = (side, s) => {                                           // 这一垄瓦走到哪里碰上戗脊
  const a = Math.abs(s); if (side % 2) return Math.min(1, 1 - a / WOZ); if (a <= WIX) return 1;
  let lo = 0, hi = 1; for (let i = 0; i < 24; i++) { const m = (lo + hi) / 2; hipX(m) > a ? lo = m : hi = m; } return lo;
};
function sheet(side, dy, nu, nv, flip, uvS, v0 = 0) {
  const pos = [], uv = [], idx = [];
  for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) {
    const v = v0 + (1 - v0) * j / nv, u = i / nu * 2 - 1, k = Math.sign(u) * Math.pow(Math.abs(u), 0.8), s = k * (side % 2 ? hipZ(v) : hipX(v)), p = roofP(side, s, v, dy);
    pos.push(p.x, p.y, p.z); uv.push(s / uvS, v * 11 / uvS);
  }
  for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const a = j * (nu + 1) + i, b = a + 1, c = a + nu + 1, d = c + 1; flip ? idx.push(a, c, b, b, c, d) : idx.push(a, b, c, b, d, c); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals(); return g;
}
// 沿一条折线扫出半圆筒瓦
function tube(pts, r, seed, seg = 4, full = false) {
  const pos = [], uv = [], idx = [], n = pts.length, T = V(), S = V(), N = V(); let L = 0; const a0 = full ? 0 : -0.15, a1 = full ? 2 * Math.PI : Math.PI + 0.15, u0 = (seed % 8) / 8;
  for (let i = 0; i < n; i++) {
    T.subVectors(pts[Math.min(n - 1, i + 1)], pts[Math.max(0, i - 1)]).normalize(); S.crossVectors(T, V(0, 1, 0)).normalize(); N.crossVectors(S, T);
    if (i) L += pts[i].distanceTo(pts[i - 1]);
    for (let k = 0; k <= seg; k++) { const a = a0 + (a1 - a0) * k / seg, c = Math.cos(a) * r, d = Math.sin(a) * r; pos.push(pts[i].x + S.x * c + N.x * d, pts[i].y + S.y * c + N.y * d, pts[i].z + S.z * c + N.z * d); uv.push(u0 + 0.006 + k / seg * 0.113, L / 2.9 + (seed * 37 % 8) / 8); }
  }
  for (let i = 0; i < n - 1; i++) for (let k = 0; k < seg; k++) { const a = i * (seg + 1) + k, b = a + 1, c = a + seg + 1, d = c + 1; idx.push(a, b, c, b, d, c); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals(); return g;
}
const inst = (geo, mat, list, cols) => {
  const im = new THREE.InstancedMesh(geo, mat, list.length); list.forEach((m, i) => { im.setMatrixAt(i, m); if (cols) im.setColorAt(i, cols[i]); });
  im.instanceMatrix.needsUpdate = true; if (cols) im.instanceColor.needsUpdate = true; return im;
};
const mat4 = (p, ry = 0, s = V(1, 1, 1), rx = 0, rz = 0) => new THREE.Matrix4().compose(p, new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz, 'YXZ')), s);
// 一根从 a 到 b 的构件（圆椽、方椽、槫）：单位柱体沿 y
const stick = (a, b, w, d = w) => { const v = b.clone().sub(a), q = new THREE.Quaternion().setFromUnitVectors(V(0, 1, 0), v.clone().normalize()); return new THREE.Matrix4().compose(a.clone().add(b).multiplyScalar(0.5), q, V(w, v.length(), d)); };

// ———————————————— 斗栱（五铺作单抄单下昂） ————————————————
const C = 0.18, Z = 0.25, W = 0.125, J = 0.42;   // 材高、足材、材宽、每跳
function armProfile(len, h = C) {                 // 栱：下端三瓣卷杀
  const a = len / 2; return [[-a, h], [-a, h * 0.5], [-a + 0.035, h * 0.24], [-a + 0.09, h * 0.07], [-a + 0.17, 0], [a - 0.17, 0], [a - 0.09, h * 0.07], [a - 0.035, h * 0.24], [a, h * 0.5], [a, h]];
}
function bracketUnit() {                          // 本地：+z 向外，x 沿檐
  const list = [], ext = (pts, w) => { const g = new THREE.ExtrudeGeometry(new THREE.Shape(pts.map(p => new THREE.Vector2(...p))), { depth: w, bevelEnabled: false }); g.translate(0, 0, -w / 2); return g; };
  const armX = (len, y, z) => { const g = ext(armProfile(len), W); g.translate(0, y, z); list.push(g); };
  const dou = (x, y, z, w = 0.215, h = 0.13) => {   // 斗：耳平方、欹向里收
    const a = new THREE.BoxGeometry(w, h * 0.6, w); a.translate(x, y + h * 0.7, z); list.push(a);
    const b = new THREE.CylinderGeometry(w * 0.7071, w * 0.52, h * 0.4, 4, 1); b.rotateY(Math.PI / 4); b.translate(x, y + h * 0.2, z); list.push(b);
  };
  dou(0, 0, 0, 0.4, 0.24);
  const y1 = 0.15, y2 = y1 + Z, y3 = y2 + Z, y4 = y3 + Z;
  // 华栱（外一跳、里一跳）
  { const g = ext(armProfile(2 * J + 0.2), W); g.rotateY(Math.PI / 2); g.translate(0, y1, 0); list.push(g); }
  // 里转第二跳华栱
  { const a = -2 * J - 0.1, g = ext([[a, C], [a, C * 0.5], [a + 0.04, C * 0.22], [a + 0.16, 0], [0, 0], [0, C]], W); g.rotateY(-Math.PI / 2); g.translate(0, y2, 0); list.push(g); }
  // 下昂：昂身斜下，昂嘴琴面微凸
  { const g = ext([[-0.75, y3 + 0.13], [-0.75, y3 - 0.05], [0.86, y2 - 0.085], [1.2, y2 - 0.185], [1.235, y2 - 0.15], [1.02, y2 + 0.02], [0.92, y2 + 0.075], [0.2, y3 - 0.075]], W); g.rotateY(-Math.PI / 2); list.push(g); }
  // 耍头（蚂蚱头）
  { const g = ext([[-1.0, C], [-1.0, 0], [1.02, 0], [1.16, 0.05], [1.12, 0.1], [1.2, 0.13], [1.12, C]], W); g.rotateY(-Math.PI / 2); g.translate(0, y3, 0); list.push(g); }
  // 泥道重栱、外跳重栱、令栱
  armX(0.92, y1, 0); armX(1.46, y2, 0); armX(0.92, y2, J); armX(1.46, y3, J); armX(1.08, y3, 2 * J);
  armX(0.92, y2, -J); armX(1.08, y3, -2 * J);
  for (const [l, y, z] of [[0.92, y1, 0], [1.46, y2, 0], [0.92, y2, J], [1.46, y3, J], [1.08, y3, 2 * J], [0.92, y2, -J], [1.08, y3, -2 * J]]) for (const s of [-1, 0, 1]) dou(s * (l / 2 - 0.1), y + C - 0.045, z);
  dou(0, y1 + C - 0.04, J, 0.23); dou(0, y1 + C - 0.04, -J, 0.23); dou(0, y2 + C - 0.02, 2 * J, 0.23); dou(0, y2 + C - 0.04, -2 * J, 0.23);
  const g = mergeGeometries(list.map(q => { const n = q.index ? q.toNonIndexed() : q; return n; })); boxUV(g, 1); return g;
}
const DGH = 0.15 + 3 * Z + 0.02;                  // 斗栱顶（橑檐枋底）

// ———————————————— 各层 ————————————————
export function buildHall(Lay, K, M, ZH) {
  const layer = (n, d, fn) => Lay(n, d, g => { const h = new THREE.Group(); h.position.z = ZH; fn(h); g.add(h); });
  const nodes = [];                               // 斗栱位置：柱头、每间补间一朵
  for (const [side, arr] of [[0, XS], [1, ZS], [2, XS], [3, ZS]]) for (let i = 0; i < arr.length; i++) {
    if (i) nodes.push([side, (arr[i - 1] + arr[i]) / 2]); if (i && i < arr.length - 1) nodes.push([side, arr[i]]);
  }
  const onSide = ([side, s]) => side === 0 ? [s, HZ, 0] : side === 1 ? [HX, -s, Math.PI / 2] : side === 2 ? [-s, -HZ, Math.PI] : [-HX, s, -Math.PI / 2];

  layer('大殿台基', '传法正宗殿坐在比月台再高一步的砖石台基上。元延祐二年（1315），是在金代大殿的旧台基上重新盖起来的。殿里方砖墁地。', g => {
    g.add(box(2 * HX + 3.4, PB - 0.18, 2 * HZ + 4.6, M.brick, 0, (PB - 0.18) / 2, 0));
    g.add(box(2 * HX + 3.6, 0.18, 2 * HZ + 4.8, M.stone, 0, PB - 0.09, 0));
    g.add(box(2 * HX - 0.6, 0.03, 2 * HZ - 0.5, M.paving, 0, PB + 0.015, 0));
    const sec = at(new THREE.Mesh(new THREE.PlaneGeometry(2 * HZ + 4.6, PB), M.section), -0.02, PB / 2, 0, Math.PI / 2); sec.name = 'section'; sec.visible = false; g.add(sec);
  });

  layer('柱网（减柱造）与额枋', '大殿面阔五间、进深三间。外圈一共十六根檐柱，正面看得见四根，两头和后面的柱子都砌在厚砖墙里，只露出柱头。殿里只留后排四根朱漆金柱，前排的金柱全去掉了——这叫「减柱造」，是金元时候的做法，好让佛前空出一大片地方做法事。柱头之间连着阑额，上面压一道扁平的普拍枋。', g => {
    for (const x of XS) for (const z of [HZ, -HZ]) g.add(cyl(0.25, 4.72, K.wood, x, PB, z, 18));
    for (const z of [-2.5, 2.5]) for (const x of [HX, -HX]) g.add(cyl(0.25, 4.72, K.wood, x, PB, z, 18));
    for (const x of XS.slice(1, 5)) g.add(cyl(0.42, 0.1, M.stone, x, PB + 0.02, HZ, 18));
    for (const x of XS.slice(1, 5)) {             // 金柱：柱脚漆皮剥落露出木头，箍一道铁箍（照片）
      g.add(cyl(0.3, 5.6, K.lacquer, x, PB + 0.75, -2.5, 22), cyl(0.305, 0.68, K.colBase, x, PB + 0.08, -2.5, 22), cyl(0.315, 0.05, K.iron, x, PB + 0.72, -2.5, 22), cyl(0.5, 0.08, M.stone, x, PB + 0.02, -2.5, 22));
    }
    for (const s of [1, -1]) {
      g.add(box(2 * HX, 0.38, 0.2, K.timber, 0, PB + 4.51, s * HZ), box(2 * HX + 0.75, 0.17, 0.42, K.timber, 0, PB + 4.785, s * HZ));
      g.add(box(0.2, 0.38, 2 * HZ, K.timber, s * HX, PB + 4.51, 0), box(0.42, 0.166, 2 * HZ + 0.75, K.timber, s * HX, PB + 4.785, 0));
      for (const t of [1, -1]) g.add(box(0.75, 0.3, 0.18, K.timber, s * (HX + 0.36), PB + 4.5, t * HZ), box(0.18, 0.3, 0.75, K.timber, s * HX, PB + 4.5, t * (HZ + 0.36)));  // 阑额出头
    }
  });

  layer('砖墙与大字', '两头梢间、两侧和后面都是一尺多厚的土黄砖墙。正面东边一个「莊」、西边一个「嚴」，字高 3.76 米，先写在墙上，再沿笔画剔出一圈凹边，看着像凸出来；「莊」字旁刻「古雅绝伦」「壬午夏月」，「嚴」字旁落款「太原龍山段士逹書」，下面两方印。后墙自西向东是「虎嘯龍吟」，张煖书，款刻「大清乾隆上章困敦」即乾隆四十五年（1780）。墙面直接用实物照片校正后贴上，砖缝、水渍、款识都是真的。（「嚴」字左边被树枝挡住的一条，用同一面墙的砖补齐。）', g => {
    const T = 0.56, yc = PB + WH / 2, E = HX + T / 2;
    const q = (w, m, x, z, ry) => g.add(at(new THREE.Mesh(new THREE.PlaneGeometry(w, WH), m), x, yc, z, ry));
    for (const s of [1, -1]) {
      const x0 = 7.36, x1 = E; g.add(box(x1 - x0, WH, T, K.ochre, s * (x0 + x1) / 2, yc, HZ));                       // 正面梢间
      q(x1 - x0, s > 0 ? K.wall_zhuang : K.wall_yan, s * (x0 + x1) / 2, HZ + T / 2 + 0.012, 0);
      g.add(box(T, WH - 0.004, 2 * HZ - T, K.ochre, s * HX, yc, 0));                                                   // 山墙
      const b0 = 1.75; g.add(box(E - b0, WH, T, K.ochre, s * (E + b0) / 2, yc, -HZ));                                  // 后墙
      q(E - 2.6, s < 0 ? K.wall_huxiao : K.wall_longyin, s * (E + 2.6) / 2, -HZ - T / 2 - 0.012, Math.PI);
    }
  });

  layer('隔扇门、匾额与对联', '正面当中三间全是木隔扇：次间每间六扇，明间四扇夹着敞开的门口。每扇上半截是斜方格棂子，下半截是素木裙板，没有上漆，风吹日晒成灰褐色。明间两根柱子上挂黑底金字对联：「永傳法殿堂莊嚴水陸六道四生百衆，安淨土佛陀普渡天地三界十方萬靈」。檐下正中是蓝底金字竖匾「傳法正宗之殿」，字是元初名僧雪庵溥光写的；两边小字记着延祐二年建殿和明万历、嘉靖、清乾隆几次重修。（原匾已毁，今匾为后来补做。）', g => {
    const bars = [], z = HZ;
    const leaf = (w, x, zz = z, ry = 0) => {
      const f = at(new THREE.Group(), x, PB + 0.26, zz, ry), H = 3.44, s = 0.075, t = 0.07; g.add(f); f.updateMatrixWorld(true);
      for (const k of [-1, 1]) f.add(box(s, H, t, K.wood, k * (w - s) / 2 * 0.985, H / 2, 0));
      for (const [y, h] of [[0.04, 0.08], [0.31, 0.07], [1.12, 0.07], [1.36, 0.07], [3.16, 0.07], [H - 0.04, 0.08]]) f.add(box(w - 2 * s, h, t * 0.9, K.wood, 0, y, 0));
      for (const [y, h] of [[0.175, 0.2], [0.715, 0.74], [1.24, 0.17], [3.28, 0.17]]) f.add(box(w - 2 * s, h, 0.028, K.wood, 0, y, -0.004), box(w - 2 * s - 0.09, h - 0.09, 0.044, K.wood, 0, y, -0.002));
      const bw = w - 2 * s, y0 = 1.395, y1 = 3.125, bh = y1 - y0, st = 0.112; f.matrix.compose(f.position, f.quaternion, f.scale);
      for (const d of [1, -1]) for (let c = -bh - bw; c < bh + bw; c += st) {                                            // 斜方格棂条
        const P = []; const add = (px, py) => { if (px >= -bw / 2 - 1e-6 && px <= bw / 2 + 1e-6 && py >= -1e-6 && py <= bh + 1e-6 && !P.some(o => Math.hypot(o[0] - px, o[1] - py) < 1e-4)) P.push([px, py]); };
        add(-bw / 2, c - d * bw / 2 * 1); add(bw / 2, c + d * bw / 2); add(-d * c, 0); add(d * (bh - c), bh);
        if (P.length < 2) continue; const [a, b] = P, len = Math.hypot(a[0] - b[0], a[1] - b[1]); if (len < 0.03) continue;
        bars.push(new THREE.Matrix4().multiplyMatrices(f.matrix, new THREE.Matrix4().compose(V((a[0] + b[0]) / 2, y0 + (a[1] + b[1]) / 2, d * 0.006), new THREE.Quaternion().setFromAxisAngle(V(0, 0, 1), Math.atan2(b[1] - a[1], b[0] - a[0])), V(len, 0.021, 0.022))));
      }
    };
    for (const [x0, x1, n, open] of [[-7.1, -2.6, 6, 0], [2.6, 7.1, 6, 0], [-2.6, 2.6, 6, 1]]) {
      const c = (x0 + x1) / 2, w = x1 - x0 - 0.5;
      g.add(box(w, 0.24, 0.2, K.wood, c, PB + 0.12, z), box(w, 0.16, 0.18, K.wood, c, PB + 3.78, z), box(w, 0.44, 0.07, K.wood, c, PB + 4.08, z));  // 地栿、门额、走马板
      if (open) { for (const s of [-1, 1]) g.add(box(0.3, 0.02, 0.6, M.stone, c + s * 0.4, PB + 0.04, z + 0.3)); }
      const jam = 0.22, lw = (w - 2 * jam) / n;
      for (const s of [-1, 1]) g.add(box(jam, 3.7, 0.14, K.wood, c + s * (w - jam) / 2, PB + 1.95, z));
      for (let i = 0; i < n; i++) {
        const x = c - w / 2 + jam + lw * (i + 0.5);
        if (open && (i === 2 || i === 3)) { const s = i === 2 ? -1 : 1; leaf(lw - 0.03, c + s * (lw - 0.02), z - lw / 2 - 0.05, s * 1.45); } else leaf(lw - 0.012, x);
      }
    }
    g.add(inst(new THREE.BoxGeometry(1, 1, 1), K.wood, bars));
    // 后门：两扇板门
    g.add(box(3.6, 0.2, 0.3, K.wood, 0, PB + 0.1, -HZ), box(3.6, 0.7, 0.2, K.wood, 0, PB + 3.95, -HZ));
    for (const s of [-1, 1]) { g.add(box(0.25, 3.5, 0.3, K.wood, s * 1.62, PB + 1.85, -HZ), box(1.48, 3.42, 0.08, K.wood, s * 0.745, PB + 1.9, -HZ)); for (const y of [0.6, 1.9, 3.1]) g.add(box(1.4, 0.1, 0.05, K.wood, s * 0.745, PB + y, -HZ - 0.06)); }
    // 对联、匾
    for (const [x, m] of [[2.6, K.cplR], [-2.6, K.cplL]]) { g.add(box(0.37, 3.34, 0.045, K.woodDk, x, PB + 2.05, z + 0.285)); g.add(at(new THREE.Mesh(new THREE.PlaneGeometry(0.35, 3.3), m), x, PB + 2.05, z + 0.314)); }
    const pq = carved('plaque', 1.78, 0.16, K.plaque, 0.02); pq.rotation.x = 0.2; pq.position.set(0, PB + 3.98, z + 1.0); g.add(pq);
    for (const s of [-1, 1]) g.add(inst(new THREE.CylinderGeometry(1, 1, 1, 6), K.iron, [stick(V(s * 0.55, PB + 5.72, z + 0.96), V(s * 0.55, PB + 6.05, z + 0.86), 0.012)]));
  });

  layer('斗栱（五铺作单抄单下昂）', '柱头上坐着硕大的斗栱，柱头一朵、每间当中补一朵，一圈三十二朵。做法是「五铺作单抄单下昂」：第一跳伸出华栱，第二跳是斜伸出来的昂，昂嘴像鸟喙一样往下探；横着的瓜子栱、慢栱、令栱层层叠在上面，把屋檐托出去。里面也伸出两跳，托着梁。木头没有上彩，是灰褐色的老木色。斗栱之间的栱眼壁是抹灰的，边缘顺着栱的弧线弯成云头样子。', g => {
    const unit = bracketUnit(), list = [], cols = [], r = rng(17), c = () => new THREE.Color().setScalar(0.78 + r() * 0.3);
    for (const n of nodes) { const [x, z, ry] = onSide(n); list.push(mat4(V(x, DB, z), ry)); cols.push(c()); }
    for (const [sx, sz] of [[1, 1], [1, -1], [-1, -1], [-1, 1]]) {                                                       // 转角：两面各一朵，加 45 度角栱、角昂
      const x = sx * HX, z = sz * HZ, a = sz > 0 ? 0 : Math.PI, b = sx > 0 ? Math.PI / 2 : -Math.PI / 2;
      list.push(mat4(V(x, DB + 0.002, z), a), mat4(V(x, DB + 0.004, z), b), mat4(V(x, DB + 0.006, z), Math.atan2(sx, sz), V(0.72, 1, 1.4142))); cols.push(c(), c(), c());
    }
    g.add(inst(unit, K.timber, list, cols));
    const yT = DB + DGH;                                                                                                 // 枋子：柱头枋、罗汉枋、橑檐枋
    for (const s of [1, -1]) for (const [o, y, h, w] of [[0, DB + 0.62, 0.17, 0.12], [0, DB + 0.87, 0.2, 0.12], [J, DB + 0.87, 0.17, 0.11], [2 * J, yT, 0.21, 0.16], [-2 * J, DB + 0.87, 0.17, 0.11]]) {
      g.add(box(2 * (HX + o) + 0.3, h, w, K.timber, 0, y + h / 2, s * (HZ + o)), box(w, h - 0.004, 2 * (HZ + o) + 0.3, K.timber, s * (HX + o), y + h / 2, 0));
    }
    // 栱眼壁：两朵斗栱之间，云头形抹灰
    for (const [side, arr] of [[0, XS], [1, ZS], [2, XS], [3, ZS]]) { const p = []; arr.forEach((a, i) => { if (i) p.push((arr[i - 1] + a) / 2); p.push(a); });
      for (let i = 1; i < p.length; i++) {
        const w = p[i] - p[i - 1], h = w / 2, sh = new THREE.Shape(), [x, z, ry] = onSide([side, (p[i] + p[i - 1]) / 2]);
        sh.moveTo(-h + 0.2, 0); sh.quadraticCurveTo(-h + 0.4, 0.05, -h + 0.52, 0.2); sh.quadraticCurveTo(-h + 0.56, 0.32, -h + 0.72, 0.36); sh.quadraticCurveTo(-h + 0.8, 0.4, -h + 0.8, 0.6);
        sh.lineTo(h - 0.8, 0.6); sh.quadraticCurveTo(h - 0.8, 0.4, h - 0.72, 0.36); sh.quadraticCurveTo(h - 0.56, 0.32, h - 0.52, 0.2); sh.quadraticCurveTo(h - 0.4, 0.05, h - 0.2, 0);
        const e = new THREE.ExtrudeGeometry(sh, { depth: 0.05, bevelEnabled: true, bevelThickness: 0.012, bevelSize: 0.012, bevelSegments: 1 }); e.translate(0, 0, -0.025); g.add(at(new THREE.Mesh(e, K.plaster), x, DB, z, ry));
        g.add(at(box(w, 0.62, 0.03, K.timberD), x, DB + 0.31, z, ry));
      } }
  });

  const purl = [[HZ, 0], [5, 0], [2.5, 0], [0, 0], [-2.5, 0], [-5, 0], [-HZ, 0]].map(([z]) => z), roofAt = z => prof(1 - Math.abs(z) / WOZ);
  layer('梁架（四椽栿对乳栿）', '抬头不吊天花的几间，能一直看到屋顶底下的木架子，叫「彻上明造」。前面一根四椽栿有十米长，从前檐柱一直搭到后排金柱上；后面短的是乳栿。梁上立短柱、垫驼峰，托着平梁；最顶上一根蜀柱，两边斜撑着叉手，顶住脊槫。明间两根大梁通身彩画，绿地上两条金龙隔着火珠相对，满布牡丹；其余的梁彩画已经褪得只剩木色。', g => {
    const yb = DB + 0.6, pl = [];
    for (const x of XS.slice(1, 5)) {
      const mid = Math.abs(x) < 3, m = mid ? K.green : K.timber;
      g.add(box(0.42, 0.56, 10.3, m, x, yb + 0.28, 2.6), box(0.34, 0.46, 5.4, m, x, yb + 0.23, -5.1));
      if (mid) for (const s of [1, -1]) {            // 梁侧彩画：正反两面
        const p = new THREE.Mesh(new THREE.PlaneGeometry(9.3, 0.46), K.beam); g.add(at(p, x + s * 0.222, yb + 0.3, 2.75, s * Math.PI / 2));
      }
      const y2 = roofAt(2.5) - 1.05; g.add(box(0.32, 0.42, 5.7, K.timber, x, y2 + 0.21, 0));                              // 平梁
      if (!mid) for (const z of [2.5]) g.add(box(0.28, y2 - yb - 0.56, 0.28, K.timber, x, (y2 + yb + 0.56) / 2, z));
      g.add(box(0.3, y2 - yb - 0.3, 0.3, K.timber, x, (y2 + yb + 0.3) / 2, -2.5));
      for (const z of [5, -5]) { const y5 = roofAt(5) - 0.62, b0 = yb + (z > 0 ? 0.56 : 0.46); g.add(box(0.26, y5 - b0, 0.26, K.timber, x, (y5 + b0) / 2, z), box(0.24, 0.2, 0.9, K.timber, x, b0 + 0.1, z)); }
      const yr = roofAt(0) - 0.62; g.add(box(0.26, yr - y2 - 0.42, 0.26, K.timber, x, (yr + y2 + 0.42) / 2, 0), box(0.22, 0.2, 1.1, K.timber, x, y2 + 0.52, 0));
      for (const s of [1, -1]) pl.push(stick(V(x, y2 + 0.45, s * 2.0), V(x, yr - 0.02, s * 0.16), 0.16, 0.2));          // 叉手
    }
    for (const s of [1, -1]) for (const z of [2.5, -2.5]) g.add(box(5.2, 0.42, 0.32, K.timber, s * 9.5, yb + 0.21 + 0.04, z));   // 丁栿
    g.add(inst(new THREE.BoxGeometry(1, 1, 1), K.timber, pl));
    const round = [];                                                                                                    // 槫
    for (const z of purl.slice(1, 6)) { const h = hipX(1 - Math.abs(z) / WOZ) - 0.1, y = roofAt(z) - 0.45; round.push(stick(V(-h, y, z), V(h, y, z), 0.17)); g.add(box(2 * h - 0.4, 0.2, 0.11, K.timber, 0, y - 0.27, z)); }
    for (const s of [1, -1]) for (const z of [5, 2.5]) { const v = 1 - z / WOZ, x = s * (hipX(v) - 0.05), y = roofAt(z) - 0.45; round.push(stick(V(x, y, -z), V(x, y, z), 0.17)); }
    for (const sx of [1, -1]) for (const sz of [1, -1]) for (const [a, b] of [[0.04, 0.35], [0.35, 0.68], [0.68, 0.985]]) {   // 角梁、续角梁
      const p = v => { const q = roofP(sz > 0 ? 0 : 2, sz > 0 ? sx * hipX(v) : -sx * hipX(v), v, -0.42); return q; }; round.push(stick(p(a), p(b), 0.13, 0.17)); }
    g.add(inst(new THREE.CylinderGeometry(1, 1, 1, 12), K.timber, round));
  });

  layer('天花与双藻井', '明间佛像头顶上另装一层彩画天花，绿框红线分成一格一格，格里圆光中画着牡丹。南边凹进去一座长六角形藻井，井心画二龙戏珠；北边是一口方井套着八角井，四壁密密排满小斗栱，井心圆光里，几条沥粉贴金的龙绕着一朵大莲花。这是元代原物，画心全部用实物照片。', g => {
    const y = PB + 7.36, flat = (geo, m, x, z, yy, ry = 0) => { geo.rotateX(Math.PI / 2); const o = at(new THREE.Mesh(geo, m), x, yy, z, ry); g.add(o); return o; };
    const bar = (x0, z0, x1, z1, yy, w = 0.09, h = 0.1, m = K.green) => { const l = Math.hypot(x1 - x0, z1 - z0), o = box(l + w * 0.4, h, w, m, (x0 + x1) / 2, yy + h / 2 - 0.05, (z0 + z1) / 2); o.rotation.y = -Math.atan2(z1 - z0, x1 - x0); g.add(o); };
    const cell = (x, z, w, d, m, yy = y, ry = 0) => { flat(new THREE.PlaneGeometry(w, d), m, x, z, yy, ry); for (const s of [-1, 1]) { g.add(box(w + 0.04, 0.045, 0.022, K.red, x, yy - 0.004, z + s * d / 2), box(0.022, 0.045, d + 0.04, K.red, x + s * w / 2, yy - 0.004, z)); } };
    const poly = (pts, m, yy, uvOf) => { const s = new THREE.ShapeGeometry(new THREE.Shape(pts.map(p => new THREE.Vector2(p[0], -p[1])))); s.rotateX(-Math.PI / 2); const p = s.attributes.position, u = s.attributes.uv, ix = s.index.array; for (let i = 0; i < p.count; i++) u.setXY(i, ...uvOf(p.getX(i), p.getZ(i))); for (let i = 0; i < ix.length; i += 3) { const t = ix[i]; ix[i] = ix[i + 1]; ix[i + 1] = t; } s.computeVertexNormals(); g.add(at(new THREE.Mesh(s, m), 0, yy, 0)); };
    const arms = [], tips = [], cols = [], green = new THREE.Color('#5c7552'), blue = new THREE.Color('#47628a'); let k = 0;
    const put = (x, z, ry, yy, s) => { const m = mat4(V(x, yy, z), ry, V(s, s, s)); arms.push(m); tips.push(m); cols.push(k++ % 2 ? blue : green); };
    const XW = 2.32;
    // ① 六角井一段：z 从 1.42 到 3.72
    const zc = 2.57, hx = [[-1.5, 0], [-0.78, -0.78], [0.78, -0.78], [1.5, 0], [0.78, 0.78], [-0.78, 0.78]].map(([a, b]) => [a, b + zc]);
    for (const s of [-1, 1]) for (let i = 0; i < 4; i++) cell(s * 1.99, 1.72 + i * 0.567, 0.47, 0.47, i % 2 ? K.coffer : K.coffer2);
    for (const s of [-1, 1]) for (let i = 0; i < 3; i++) cell((i - 1) * 1.1, zc + s * 0.99, 0.98, 0.23, K.panel_long, y, s > 0 ? Math.PI : 0);
    for (const s of [-1, 1]) for (const t of [-1, 1]) poly([[s * 1.6, zc + t * 0.8], [s * 0.86, zc + t * 0.8], [s * 1.6, zc + t * 0.03]], K.tri, y, (px, pz) => [0.02 + 0.76 * (1.6 - s * px) / 0.76, 0.98 - 0.76 * (0.8 - t * (pz - zc)) / 0.8]);
    for (const x of [-2.27, -1.67, 1.67, 2.27]) bar(x, 1.42, x, 3.72, y); for (const z of [1.42, 3.72]) bar(-XW, z, XW, z, y, 0.16, 0.16); for (const s of [-1, 1]) { bar(-1.67, zc + s * 0.84, 1.67, zc + s * 0.84, y); for (const x of [-0.55, 0.55]) bar(x, zc + s * 0.84, x, zc + s * 1.15, y); for (let i = 0; i < 3; i++) bar(s * 1.67, 2.0 + i * 0.567, s * 2.27, 2.0 + i * 0.567, y); }
    const well = (P, cx, cz, y0, h, inner, n, sc) => {                                                                    // 井壁：红地 + 一圈小斗栱
      for (let i = 0; i < P.length; i++) {
        const a = P[i], b = P[(i + 1) % P.length], l = Math.hypot(b[0] - a[0], b[1] - a[1]), mx = (a[0] + b[0]) / 2, mz = (a[1] + b[1]) / 2, ry = Math.atan2(cx - mx, cz - mz) , nx = -(b[1] - a[1]) / l, nz = (b[0] - a[0]) / l, sg = (cx - mx) * nx + (cz - mz) * nz > 0 ? 1 : -1, r2 = Math.atan2(nx * sg, nz * sg);
        const w = new THREE.Mesh(new THREE.PlaneGeometry(l, h), K.red); g.add(at(w, mx, y0 + h / 2, mz, r2)); bar(a[0], a[1], b[0], b[1], y0, 0.08, 0.1);
        const c = Math.max(2, Math.round(l / n)); for (let j = 0; j < c; j++) { const t = (j + 0.5) / c; put(a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, r2, y0 + 0.05, sc); }
        void ry;
      }
    };
    well(hx, 0, zc, y, 0.42, 0, 0.3, 0.9);
    const hi = hx.map(([a, b]) => [a * 0.8, (b - zc) * 0.74 + zc]); poly(hi, K.hexdragon, y + 0.4, (px, pz) => [0.5 + px / 2.4, 0.5 + (pz - zc) / 1.154 * -1]);
    for (let i = 0; i < 6; i++) { const a = hi[i], b = hi[(i + 1) % 6]; bar(a[0], a[1], b[0], b[1], y + 0.36, 0.05, 0.07, K.red); }
    // ② 方井 + 八角井一段：z 从 -2.3 到 1.32
    const oz = -0.58, hs = 1.42;
    for (let i = 0; i < 8; i++) cell(-1.99 + i * 0.5686, 1.08, 0.46, 0.4, i % 2 ? K.coffer : K.coffer2);
    for (const s of [-1, 1]) for (let i = 0; i < 6; i++) cell(s * 1.99, 0.6 - i * 0.53, 0.46, 0.43, i % 2 ? K.coffer2 : K.coffer);
    for (const s of [-1, 1]) { bar(s * 2.27, 1.35, s * 2.27, -2.3, y); bar(s * 1.6, 0.84, s * 1.6, -2.3, y); for (let i = 0; i < 6; i++) bar(s * 1.6, 0.335 - i * 0.53, s * 2.27, 0.335 - i * 0.53, y); }
    bar(-XW, 0.84, XW, 0.84, y); bar(-1.6, -2.02, 1.6, -2.02, y); for (let i = 1; i < 8; i++) bar(-2.27 + i * 0.5686, 0.84, -2.27 + i * 0.5686, 1.35, y);
    for (const s of [-1, 1]) g.add(box(0.16, 0.05, 2.86, K.green, s * 1.51, y, oz)); g.add(box(3.1, 0.05, 0.05, K.green, 0, y, 0.82));
    const sq = [[-hs, oz - hs], [hs, oz - hs], [hs, oz + hs], [-hs, oz + hs]]; well(sq, 0, oz, y, 0.5, 0, 0.27, 1.05);
    const y2 = y + 0.5, R = 1.08, oc = Array.from({ length: 8 }, (_, i) => { const a = Math.PI / 8 + i * Math.PI / 4; return [Math.cos(a) * R, oz + Math.sin(a) * R]; }), ap = R * Math.cos(Math.PI / 8), hf = R * Math.sin(Math.PI / 8);
    for (const s of [-1, 1]) for (const t of [-1, 1]) { cell(s * 1.17, oz + t * 1.17, 0.4, 0.4, K.coffer, y2);
      for (const sw of [0, 1]) { const Q = sw ? (a, b) => [s * a, oz + t * b] : (a, b) => [s * b, oz + t * a]; poly([Q(0.95, ap - 0.02), Q(hf, ap - 0.02), Q(0.95, 0.5)], K.tri, y2 + 0.002, (px, pz) => [0.03 + 0.5 * Math.abs(px) , 0.97 - 0.5 * Math.abs(pz - oz)]); }
      bar(s * 0.95, oz + t * 0.95, s * 0.95, oz + t * hs, y2, 0.06); bar(s * 0.95, oz + t * 0.95, s * hs, oz + t * 0.95, y2, 0.06); }
    for (const s of [-1, 1]) { flat(new THREE.PlaneGeometry(1.9, hs - ap), K.green, 0, oz + s * (hs + ap) / 2, y2 + 0.012); flat(new THREE.PlaneGeometry(hs - ap, 1.9), K.green, s * (hs + ap) / 2, oz, y2 + 0.012); }
    well(oc, 0, oz, y2, 0.46, 0, 0.27, 1.0);
    { const d = new THREE.CircleGeometry(0.98, 8, Math.PI / 8); const p = d.attributes.position, u = d.attributes.uv; for (let i = 0; i < p.count; i++) u.setXY(i, 0.5 + p.getX(i) / 2.0, 0.5 + p.getY(i) / 2.0); flat(d, K.disc, 0, oz, y2 + 0.44); }
    for (let i = 0; i < 9; i++) put(-2.0 + i * 0.5, -2.36, Math.PI, y - 0.42, 1.15);                                       // 北面一排
    g.add(box(4.7, 0.5, 0.05, K.red, 0, y - 0.2, -2.33), box(5.0, 0.12, 0.2, K.green, 0, y - 0.48, -2.38));

    // 天宫楼阁：明间东西两根大梁上各一座
    const yb = DB + 0.6 + 0.56, z0 = -2.2, z1 = 3.7, balls = [], raft = [], posts = [];
    for (const s of [-1, 1]) {
      const X = s * 2.6, fx = X - s * 0.16, ry = -s * Math.PI / 2, n = 24, dz = (z1 - z0) / n, zz = (z0 + z1) / 2, L = z1 - z0;
      g.add(box(0.34, 0.05, L + 0.2, K.red, X, yb + 0.03, zz), box(0.3, 0.06, L + 0.24, K.green, X, yb + 0.36, zz), box(0.05, 0.3, L, K.red, X, yb + 0.2, zz));
      for (let i = 0; i < n; i++) { put(fx, z0 + (i + 0.5) * dz, ry, yb + 0.05, 0.78); put(X + s * 0.16, z0 + (i + 0.5) * dz, -ry, yb + 0.05, 0.78); }
      const c0 = yb + 0.39, c1 = c0 + 0.6;                                                                                // 立柱、阁内隔断
      for (let i = 0; i <= 13; i++) { const z = z0 + 0.06 + i * (L - 0.12) / 13; posts.push(stick(V(fx - s * 0.02, c0, z), V(fx - s * 0.02, c1, z), 0.02), stick(V(X + s * 0.18, c0, z), V(X + s * 0.18, c1, z), 0.02)); if (i < 13) g.add(box(0.03, 0.44, 0.1, K.red, X, c0 + 0.22, z)); }
      g.add(box(0.02, 0.42, L, K.timberD, X, c0 + 0.21, zz), box(0.03, 0.18, L, K.red, X, c0 + 0.51, zz), box(0.4, 0.06, L + 0.1, K.green, X, c1 + 0.03, zz), box(0.05, 0.36, L, K.red, X, c1 + 0.22, zz));
      for (let i = 0; i < n; i++) { put(fx, z0 + (i + 0.5) * dz, ry, c1 + 0.05, 1.05); put(X + s * 0.16, z0 + (i + 0.5) * dz, -ry, c1 + 0.05, 1.05); }
      const seg = [[z0, z0 + 0.72, 0], [z0 + 0.72, z0 + 2.0, 1], [z0 + 2.0, z0 + 2.5, 0], [z0 + 2.5, z0 + 4.0, 1], [z0 + 4.0, z0 + 4.5, 0], [z0 + 4.5, z1, 1]];        // 三座翘角小屋顶，低檐相连
      for (const [a, b, hi2] of seg) { const m = Math.round((b - a) / 0.062); for (let i = 0; i <= m; i++) { const t = i / m, u = Math.abs(t * 2 - 1), z = a + (b - a) * t, y3 = c1 + 0.42 + (hi2 ? 0.1 + 0.16 * u ** 4 : 0), e = hi2 ? 0.05 * u ** 4 : 0; for (const q of [1, -1]) { const x0 = X, xo = X + q * (0.44 + (hi2 ? 0.05 : 0) + e); raft.push(stick(V(x0, y3 + 0.16, z), V(xo, y3, z), 0.017)); balls.push(mat4(V(xo, y3 + 0.02, z), 0, V(0.021, 0.021, 0.021))); } } }
      for (const [a, b, hi2] of seg) if (hi2) { g.add(box(0.05, 0.08, b - a - 0.1, K.green, X, c1 + 0.72, (a + b) / 2)); }
    }
    g.add(inst(new THREE.CylinderGeometry(1, 1, 1, 5), K.red, raft), inst(new THREE.CylinderGeometry(1, 1, 1, 7), K.red, posts), inst(new THREE.IcosahedronGeometry(1, 0), K.miniTip, balls));
    // 小斗栱：四层，越往上挑得越远；栱头点白
    const A = [], T = [], b = (w, h, d, x, yy, z, l) => { const q = new THREE.BoxGeometry(w, h, d); q.translate(x, yy, z); l.push(q); };
    for (let i = 0; i < 4; i++) { const yy = 0.05 + i * 0.075, n = 0.03 + i * 0.045, w = 0.085 + i * 0.022; b(w * 2, 0.034, 0.03, 0, yy, n, A); b(0.032, 0.034, n + 0.09, 0, yy, n / 2 + 0.02, A); for (const s of [-1, 1]) b(0.03, 0.03, 0.036, s * w, yy + 0.028, n, T); b(0.036, 0.03, 0.03, 0, yy + 0.004, n + 0.075, T); }
    g.add(inst(mergeGeometries(A), K.mini, arms, cols), inst(mergeGeometries(T), K.miniTip, tips));
  });

  layer('四壁真迹（水陆画与十大明王）', '殿内四壁的画全部是实物照片，一面墙用四五张照片按墙面透视校正、拼成整幅。北墙门两边是十大明王：西边自西向东是大轮、降三世、不动尊、甘露军吒利、大力，东边是马首、步掷、无能胜、大笑、焰鬘德迦，个个三头六臂，骑着狮、龙、象、牛、虎，头顶圆光里坐着各自的本尊。东墙是天上：日月五星、二十八宿、历代帝后贤臣；西墙是地府水府：五岳、四海龙王、十殿阎君、横死的孤魂。八百多个人物分三层列队，每队前头一面幡写着名号，旁边红条上写着出钱画画的「信士某某」。墙脚发白、剥落的地方是真实的残损，没有补画。', g => {
    const y0 = PB + 1.0, H = 3.25, yc = y0 + H / 2, inX = HX - 0.28, inZ = HZ - 0.28;
    const q = (w, m, x, z, ry, u0 = 0, u1 = 1) => { const p = new THREE.PlaneGeometry(w, H); const u = p.attributes.uv; for (let i = 0; i < 4; i++) u.setX(i, u0 + (u1 - u0) * u.getX(i)); g.add(at(new THREE.Mesh(p, m), x, yc, z, ry)); };
    const L = 14.3; q(L / 2, K.west1, -inX + 0.025, L / 4, Math.PI / 2); q(L / 2, K.west2, -inX + 0.025, -L / 4, Math.PI / 2);
    q(L / 2, K.east1, inX - 0.025, -L / 4, -Math.PI / 2); q(L / 2, K.east2, inX - 0.025, L / 4, -Math.PI / 2);
    q(9.3, K.northW, -(inX - 0.07 - 4.65), -inZ + 0.025, 0); q(9.3, K.northE, inX - 0.07 - 4.65, -inZ + 0.025, 0);
    q(4.25, K.southW, -(inX - 0.07 - 2.125), inZ - 0.025, Math.PI); q(4.25, K.southE, inX - 0.07 - 2.125, inZ - 0.025, Math.PI);
    // 画下碱墙：青砖台面、红边、小柱分格
    const dado = (w, x, z, ry) => { const d = at(new THREE.Group(), x, PB, z, ry); g.add(d); d.add(box(w, 0.86, 0.12, K.dadoRed, 0, 0.46, 0.06), box(w, 0.13, 0.24, K.dado, 0, 0.9, 0.12), box(w, 0.1, 0.18, K.dado, 0, 0.08, 0.09)); const n = Math.round(w / 0.62); for (let i = 0; i <= n; i++) d.add(box(0.075, 0.7, 0.05, K.dado, -w / 2 + w * i / n * 0.996 + 0.02, 0.48, 0.135)); for (let i = 0; i < n; i++) d.add(box(w / n - 0.13, 0.56, 0.02, K.dadoIn, -w / 2 + w * (i + 0.5) / n, 0.48, 0.125)); };
    dado(2 * inZ, -inX, 0, Math.PI / 2); dado(2 * inZ, inX, 0, -Math.PI / 2);
    for (const s of [-1, 1]) { dado(inX - 1.8, s * (inX + 1.8) / 2, -inZ, 0); dado(inX - 7.4, s * (inX + 7.4) / 2, inZ, Math.PI); }
  });

  layer('椽子与望板', '槫上密密钉着圆椽，檐口外面再接一排方的飞椽，把屋檐挑得更远。椽子上铺红色望板，再抹泥、铺瓦。到了转角，椽子像扇面一样散开，跟着翼角往上翘。', g => {
    const rIn = [], rOut = [], fly = [], dyR = -0.235, seg = [[0.205, 0.475], [0.475, 0.737], [0.737, 1]];
    for (let side = 0; side < 4; side++) {
      const half = side % 2 ? WOZ : WOX, st = 0.3, n = Math.floor((half - 0.1) / st);
      for (let i = -n; i <= n; i++) {
        const s = i * st, ve = vEnd(side, s); if (ve > 0.1) {
          const e = 0.075, m = Math.min(0.205, ve);
          rOut.push(stick(roofP(side, s, e, dyR), roofP(side, s, m, dyR), 0.062)); fly.push(stick(roofP(side, s, 0.012, dyR + 0.075), roofP(side, s, 0.1, dyR + 0.09), 0.085, 0.085));
          for (const [a, b] of seg) if (ve > a + 0.02) rIn.push(stick(roofP(side, s, a, dyR), roofP(side, s, Math.min(b, ve), dyR), 0.06));
        }
      }
      g.add(new THREE.Mesh(sheet(side, -0.155, 36, 14, true, 1), K.board));
      const pts = []; for (let i = 0; i <= 40; i++) pts.push(roofP(side, (i / 20 - 1) * half, 0.004, -0.115)); g.add(new THREE.Mesh(tube(pts, 0.045, 1, 4, true), K.board));            // 连檐
    }
    g.add(inst(new THREE.CylinderGeometry(1, 1, 1, 8), K.timber, rOut), inst(new THREE.BoxGeometry(1, 1, 1), K.timber, fly), inst(new THREE.CylinderGeometry(1, 1, 1, 6), K.rafterIn, rIn));
  });

  layer('庑殿顶（琉璃瓦）', '屋顶是最尊贵的单檐庑殿顶——前后左右四面坡。前坡九十多垄橙黄琉璃筒瓦，一节一节深浅不一，是历代修补、日晒褪色的结果；檐口一圈孔雀蓝瓦当和滴水。另外三面铺孔雀蓝琉璃。黄琉璃本是皇家才用的颜色，乾隆州志特意解释：殿上供着「皇帝万岁」牌位，文武官在这里朝贺，用黄瓦也说得过去。', g => {
    const heads = [], drips = [], r = rng(5);
    for (let side = 0; side < 4; side++) {
      const Y = side === 0, half = side % 2 ? WOZ : WOX, st = 0.285, n = Math.floor(half / st), geos = [], alt = [];
      g.add(new THREE.Mesh(sheet(side, 0, 40, 16, false, 1.14), Y ? K.panY : K.panB));
      for (let i = -n; i < n; i++) {
        const s = (i + 0.5) * st, ve = vEnd(side, s); if (ve < 0.03) continue;
        const m = Math.max(3, Math.round(15 * ve)), pts = []; for (let j = 0; j <= m; j++) pts.push(roofP(side, s, ve * j / m, 0.035));
        geos.push(tube(pts, 0.078, i + n + (r() * 97 | 0), 5));
        const p = pts[0], a = side * Math.PI / 2; heads.push(mat4(p.clone().add(V(Math.sin(a) * 0.012, 0.012, Math.cos(a) * 0.012)), a, V(1, 1, 1), Math.PI / 2 + 0.12));
        const q = roofP(side, s + st / 2, 0, -0.045); if (Math.abs(s + st / 2) < half - 0.1) drips.push(mat4(q.add(V(Math.sin(a) * 0.02, 0, Math.cos(a) * 0.02)), a));
        void alt;
      }
      g.add(new THREE.Mesh(mergeGeometries(geos), Y ? K.tubeY : K.tubeB));
    }
    g.add(inst(new THREE.CylinderGeometry(0.086, 0.086, 0.055, 12), K.turq, heads));
    const ds = new THREE.Shape(); ds.moveTo(-0.1, 0.05); ds.quadraticCurveTo(-0.1, -0.05, 0, -0.1); ds.quadraticCurveTo(0.1, -0.05, 0.1, 0.05); ds.quadraticCurveTo(0, 0.0, -0.1, 0.05);
    g.add(inst(new THREE.ExtrudeGeometry(ds, { depth: 0.022, bevelEnabled: false }), K.turq, drips));
  });

  layer('正脊、龙吻与宝刹', '正脊和戗脊用孔雀蓝琉璃一块块拼成，堆塑着凤凰、行龙、牡丹和莲花。脊两头各盘着一条张口回望的琉璃龙，龙身绕成一圈；脊上站着十个琉璃小人，据说是八仙等神仙。正中的宝刹下面是狮子和大象驮着宝瓶，三根刹杆顶上是铁丝盘成的火焰宝珠。这些脊饰的样子全部从实物照片取形。', g => {
    const RH = 0.62, y = YR - 0.06, face = (w, h, m, x, yy, z, ry, ru) => { const p = new THREE.PlaneGeometry(w, h), u = p.attributes.uv; for (let i = 0; i < 4; i++) u.setX(i, u.getX(i) * ru); g.add(at(new THREE.Mesh(p, m), x, yy, z, ry)); };
    g.add(box(2 * WIX + 0.2, RH, 0.3, K.turq, 0, y + RH / 2, 0), box(2 * WIX + 0.3, 0.07, 0.42, K.turq, 0, y + 0.05, 0), box(2 * WIX, 0.07, 0.36, K.turq, 0, y + RH + 0.02, 0));
    for (const s of [1, -1]) face(2 * WIX, RH, K.ridgeP, 0, y + RH / 2, s * 0.163, s > 0 ? 0 : Math.PI, 1.0);
    for (const s of [-1, 1]) g.add(at(carved('chiwen', 1.2, 0.42, K.ridgeset, 0.07), s * (WIX - 0.12), y, 0, s > 0 ? Math.PI : 0));
    for (let i = 0; i < 10; i++) { const x = (i < 5 ? -1 : 1) * (i < 5 ? 3.75 - i * 0.68 : 1.03 + (i - 5) * 0.68), f = carved('fig' + i, 0.32, 0.17, K.ridgeset, 0.035); g.add(at(f, x, y + RH + 0.05, 0)); }
    // 宝刹
    g.add(box(0.9, 0.16, 0.44, K.turq, 0, y + RH + 0.09, 0));
    g.add(at(carved('lionL', 0.62, 0.3, K.ridgeset, 0.05), -0.62, y + RH + 0.05, 0), at(carved('elephR', 0.62, 0.3, K.ridgeset, 0.05), 0.62, y + RH + 0.05, 0), at(carved('shaM', 0.7, 0.34, K.ridgeset, 0.05), 0, y + RH + 0.12, 0));
    const lathe = (pts, x, yy, s) => { const q = new THREE.Mesh(new THREE.LatheGeometry(pts.map(([r, h]) => new THREE.Vector2(r * s, h * s)), 14), K.turq); g.add(at(q, x, yy, 0)); };
    const vase = [[0, 0], [0.09, 0], [0.07, 0.05], [0.2, 0.18], [0.21, 0.28], [0.1, 0.4], [0.07, 0.46], [0.17, 0.5], [0.18, 0.54], [0.06, 0.58], [0.05, 0.68], [0.15, 0.78], [0.16, 0.86], [0.08, 0.97], [0.12, 1.0], [0.03, 1.06], [0, 1.1]];
    lathe(vase, 0, y + RH + 0.85, 1.05); lathe(vase, -0.62, y + RH + 0.6, 0.8); lathe(vase, 0.62, y + RH + 0.6, 0.8);
    const wire = (x, yy, s) => { const w = pts => g.add(at(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map(([a, b]) => V(a * s, b * s, 0))), 34, 0.011, 5), K.iron), x, yy, 0));
      w([[0, 0], [0, 0.2]]); for (const q of [-1, 1]) { w([[0, 0.05], [q * 0.18, 0.16], [q * 0.27, 0.3], [q * 0.2, 0.42], [q * 0.17, 0.52], [q * 0.08, 0.66], [0, 0.84]]); w([[0, 0.2], [q * 0.11, 0.26], [q * 0.09, 0.4], [0, 0.6]]); w([[0, 0.12], [q * 0.17, 0.27], [q * 0.12, 0.35]]); } };
    wire(0, y + RH + 1.98, 1.05); wire(-0.62, y + RH + 1.45, 0.85); wire(0.62, y + RH + 1.45, 0.85);
    // 四条戗脊：上段高脊堆花，垂兽以下是低脊，立走兽，脊头套兽
    for (const sx of [1, -1]) for (const sz of [1, -1]) {
      const P = (v, dy) => roofP(sz > 0 ? 0 : 2, (sz > 0 ? sx : -sx) * hipX(v), v, dy), v1 = 0.24, n = 26, pos = [], uv = [], idx = [], hR = 0.44, w = 0.15; let Lg = 0, pv = null;
      for (let i = 0; i <= n; i++) { const v = v1 + (0.985 - v1) * i / n, p = P(v, 0), q = P(Math.min(1, v + 0.01), 0), d = q.sub(p).setY(0).normalize(), S = V(-d.z, 0, d.x); if (pv) Lg += p.distanceTo(pv); pv = p; for (const [a, b] of [[-1, 0], [-1, 1], [1, 1], [1, 0]]) { pos.push(p.x + S.x * a * w, p.y + b * hR - 0.02, p.z + S.z * a * w); } uv.push(Lg / 3.2, 0, Lg / 3.2, 0.96, Lg / 3.2, 0.99, Lg / 3.2, 0); }
      for (let i = 0; i < n; i++) for (let k = 0; k < 3; k++) { const a = i * 4 + k, b = a + 1, c = a + 4, d = c + 1; idx.push(a, b, c, b, d, c); }
      const hg = new THREE.BufferGeometry(); hg.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); hg.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); hg.setIndex(idx); const ng = hg.toNonIndexed(); ng.computeVertexNormals(); g.add(new THREE.Mesh(ng, K.ridgeH));
      const cap = [], low = []; for (let i = 0; i <= 24; i++) cap.push(P(v1 + (0.985 - v1) * i / 24, hR)); for (let i = 0; i <= 10; i++) low.push(P(v1 * i / 10, 0.1));
      g.add(new THREE.Mesh(tube(cap, 0.1, 2, 6), K.turq), new THREE.Mesh(tube(low, 0.14, 3, 6), K.turq));
      const dirAt = v => { const a = P(v, 0), b = P(v + 0.03, 0); return Math.atan2(-(b.z - a.z), b.x - a.x); };
      const be = carved('chuishou', 1.0, 0.24, K.ridgeset, 0.04), p0 = P(v1 - 0.02, 0.02); g.add(at(be, p0.x, p0.y, p0.z, dirAt(v1)));
      for (const [i, v] of [[1, 0.06], [4, 0.115], [7, 0.17]]) { const p = P(v, 0.22), f = carved('fig' + i, 0.24, 0.12, K.ridgeset, 0.025); g.add(at(f, p.x, p.y, p.z, dirAt(v) + Math.PI)); }
      const t = P(0, 0.02), a = Math.atan2(sx, sz), sh = carved('chuishou', 0.62, 0.2, K.ridgeset, 0.03); g.add(at(sh, t.x + Math.sin(a) * 0.05, t.y - 0.18, t.z + Math.cos(a) * 0.05, dirAt(0.01)));
    }
  });
}
export const HALL_TOP = YR;
