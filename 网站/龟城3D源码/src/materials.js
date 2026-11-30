import * as THREE from 'three';
import * as T from './textures.js';

// 所有精细建筑共用的材质（琉璃瓦、青砖、彩画、斗拱……）
export function makeMaterials() {
  const brick = T.brickTexture([122, 120, 116]);
  const tile = T.tileTexture([46, 96, 78]);
  const M = {};
  const std = (o) => { const m = new THREE.MeshStandardMaterial(o); M._all.push(m); return m; };
  M._all = [];
  M.brick = std({ map: brick.map, bumpMap: brick.bump, bumpScale: 1.5, roughness: 0.92 });
  M.brickDark = std({ color: '#7d7a74', map: brick.map, roughness: 0.95 });
  M.section = std({ color: '#9a8f80', map: T.brickTexture([150, 120, 100]).map, roughness: 1, side: THREE.DoubleSide });
  M.stone = std({ map: T.stoneTexture([168, 164, 154], 3), roughness: 0.85 });
  M.paving = std({ map: T.stoneTexture([140, 136, 128], 6), roughness: 0.9 });
  M.tile = std({ map: tile.map, bumpMap: tile.bump, bumpScale: 3, roughness: 0.38, metalness: 0.05, side: THREE.DoubleSide });
  M.rafter = std({ map: T.rafterTexture(), roughness: 0.8, side: THREE.DoubleSide });
  M.eaveEdge = std({ color: '#244c3f', roughness: 0.4, side: THREE.DoubleSide });
  M.ridge = std({ color: '#2f6e58', roughness: 0.35, metalness: 0.05 });
  M.ridgeGold = std({ color: '#d8a93a', roughness: 0.35, metalness: 0.4 });
  M.beast = std({ color: '#c99a35', roughness: 0.4, metalness: 0.2 });
  M.gable = std({ map: T.bandTexture('#9b2a1c', '#d9a640'), roughness: 0.7, side: THREE.DoubleSide });
  M.bofeng = std({ color: '#7c2016', roughness: 0.7 });
  M.column = std({ color: '#a3291b', roughness: 0.55 });
  M.wood = std({ map: T.woodTexture(), roughness: 0.8 });
  M.beamRaw = std({ color: '#8a5a32', roughness: 0.85 });
  M.window = std({ map: T.windowTexture(), roughness: 0.75, side: THREE.DoubleSide });
  M.wall = std({ color: '#9c2a1d', roughness: 0.8, side: THREE.DoubleSide });
  M.caihua0 = std({ map: T.caihuaTexture(0), roughness: 0.6 });
  M.caihua1 = std({ map: T.caihuaTexture(1), roughness: 0.6 });
  M.band = std({ map: T.bandTexture('#a12c1e', '#e0b440'), roughness: 0.6 });
  M.dougong = std({ color: '#ffffff', roughness: 0.6 });
  M.gold = std({ color: '#d9a83c', roughness: 0.3, metalness: 0.65 });
  M.drumBody = std({ color: '#8f1d12', roughness: 0.35 });
  M.drumHead = std({ color: '#d8c8a2', roughness: 0.9 });
  M.door = std({ color: '#8e2216', roughness: 0.6 });
  M.plaqueH = std({ map: T.plaqueTexture('鼓樓'), roughness: 0.5 });
  M.plaqueV = std({ map: T.plaqueTexture('鼓樓', true), roughness: 0.5, side: THREE.DoubleSide });
  // 城楼用灰筒瓦（琉璃只用在剪边、脊上）
  const tileG = T.tileTexture([96, 98, 100]);
  M.tileGrey = std({ map: tileG.map, bumpMap: tileG.bump, bumpScale: 3, roughness: 0.75, side: THREE.DoubleSide });
  M.ridgeGrey = std({ color: '#55595b', roughness: 0.7 });
  M.eaveGrey = std({ color: '#3f4446', roughness: 0.7, side: THREE.DoubleSide });
  M.gateDoor = std({ map: T.doorTexture(), roughness: 0.5, metalness: 0.1 });
  M.plaqueWH = std({ map: T.plaqueTexture('望恒'), roughness: 0.5 });
  M.plaqueGHSJ = std({ map: T.plaqueTexture('拱護神京'), roughness: 0.5 });
  M.plaquePC = std({ map: T.plaqueTexture('平川'), roughness: 0.5 });
  M.plaqueBSHQ = std({ map: T.plaqueTexture('八水環清'), roughness: 0.5 });
  M.plaqueYC = std({ map: T.plaqueTexture('引翠'), roughness: 0.5 });
  M.plaqueBJG = std({ map: T.plaqueTexture('北極閣'), roughness: 0.5 });
  M.plaqueZL = std({ map: T.plaqueTexture('鐘樓'), roughness: 0.5 });
  M.plaqueBlank = std({ map: T.plaqueTexture(''), roughness: 0.5, side: THREE.DoubleSide });
  M.dougongTeal = std({ color: '#2f7a5b', roughness: 0.6 });
  M.dougongBlue = std({ color: '#2c5f86', roughness: 0.6 });
  M.stoneDark = std({ map: T.stoneTexture([120, 116, 108], 2), roughness: 0.9 });
  M.wallBrick = M.brick;
  // 地面分层（防闪烁）：城里地面 earth -1、街道 -2、建筑前广场 -2.5、院内铺地 -3.5、甬道 -5。
  // 斜着看时 polygonOffset 会把面往镜头方向「拉」几十厘米，所以叠在一起的地面必须靠它排好先后，而不是只差几厘米高度。
  M.paving.polygonOffset = true; M.paving.polygonOffsetFactor = -3.5; M.paving.polygonOffsetUnits = -4;
  M.path = M.stone.clone(); M.path.polygonOffset = true; M.path.polygonOffsetFactor = -5; M.path.polygonOffsetUnits = -6; M._all.push(M.path);
  M.plaza = M.paving.clone(); M.plaza.polygonOffsetFactor = -2.5; M.plaza.polygonOffsetUnits = -3; M._all.push(M.plaza);
  // 匾额都是贴在墙/石框前的薄片：加深度偏移，防止和后面的面打架闪烁
  for (const k of ['plaqueH', 'plaqueV', 'plaqueWH', 'plaqueGHSJ', 'plaquePC', 'plaqueBSHQ', 'plaqueYC', 'plaqueBJG', 'plaqueZL', 'plaqueBlank']) { M[k].polygonOffset = true; M[k].polygonOffsetFactor = -2; M[k].polygonOffsetUnits = -4; }
  // 合并时按世界坐标重铺贴图（见 merge.js）：砖、石贴图都是 2 米见方
  for (const k of ['brick', 'brickDark', 'stone', 'stoneDark', 'paving', 'path', 'plaza', 'section']) M[k].userData.worldUV = 2;
  return M;
}

