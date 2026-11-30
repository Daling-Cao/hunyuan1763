import * as THREE from 'three';
import * as T from './textures.js';
import { eaveRing } from './roof.js';
import {clipRoadGeometry} from './roadSurface.js';
import { STREETS } from '../民居样板/src/streetdb.js';

// 州城全图（2000×1377 像素）→ 世界坐标（米）。图上方为北（-z）。
export const MAP = { cx: 1067.5, cy: 667.5, sx: 0.6, sz: 0.78, w: 2000, h: 1377 };
export const W = (px, py) => new THREE.Vector2((px - MAP.cx) * MAP.sx, (py - MAP.cy) * MAP.sz);

// 城墙外缘八边形（按图描）
const OCT = [[735, 165], [1400, 160], [1790, 525], [1790, 810], [1460, 1172], [680, 1172], [345, 860], [345, 470]].map(p => W(...p));

export const PLACES = {
  gulou: { px: [1280, 690], name: '鼓楼' },
  zhonglou: { px: [865, 690], name: '钟楼' },
};
export const LANDMARKS = [
  {id:'qingyuanlou',name:'晴远楼（清末）',r:[208,768,232,782],halls:1,note:'照片拟合的清末砖木小楼。政府资料记永安西街南侧，地方史记西关牌楼巷；此处为西关方向示意定位，非1763年城图原有建筑，尚未落实地籍坐标。'},
  { id: 'yongansi', name: '永安寺', r: [1245, 295, 1375, 470], halls: 3, note: '金代始建、元代重建，传法正宗殿是元代原物，殿内满墙明代水陆壁画。' },
  { id: 'yuanjuesi', name: '圆觉寺', r: [1140, 440, 1210, 520], halls: 1, pagoda: [1185, 470], note: '寺里的砖塔建于金正隆三年（1158），九级八角密檐，塔尖铁凤凰能随风转动。' },
  { id: 'zhouzhi', name: '州治', r: [920, 430, 1080, 650], halls: 4, note: '依乾隆《州治图》复原多进院落、大堂、二堂、内署、后楼和东西书房；尺寸、构造与色彩为推定。' },
  { id: 'wenmiao', name: '文庙', r: [635, 440, 750, 570], halls: 3, note: '祭祀孔子的地方，旁边就是州学（儒学）。' },
  { id: 'ruxue', name: '儒学', r: [758, 470, 830, 560], halls: 2 },
  { id: 'chenghuangmiao', name: '城隍庙', r: [790, 340, 880, 430], halls: 2, note: '供奉城隍神——管一座城「看不见的事」的「阴间知州」。州志城图上画着三座殿、门前一座牌楼；今已不存。' },
  { id: 'yuhuangge', name: '玉皇阁', r: [1155, 780, 1250, 885], halls: 2, tall: true, note: '定位依乾隆城图，形制改依光绪《上帝阁》专图：四重檐主阁、两翼廊房、前部门屋及高台小亭。尺寸、内部结构、用途及材色仍待考。' },
  { id: 'huoshenmiao', name: '火神庙', r: [1515, 850, 1590, 925], halls: 2, note: '城图示围院内南门殿、中殿与北端小殿。按图复原示意，尺寸、构造与色彩待考。' },
  { id: 'dusi', name: '都司', r: [1245, 965, 1355, 1075], halls: 2, note: '依城图复原围院、大门、中堂、北房与东西厢房；尺寸、构造与色彩为推定。' },
  { id: 'mashenmiao', name: '马神庙', r: [730, 890, 805, 970], halls: 2, note: '城图示单院、南门殿和北侧正殿。按图复原示意，尺寸、构造与色彩待考。' },
  { id: 'cangfang1', name: '仓房（东北）', r: [1450, 500, 1500, 540], halls: 1, note: '城图东北部独立仓房；建筑尺寸和内部构造为推定。' },
  { id: 'cangfang2', name: '仓房（中东）', r: [1230, 555, 1275, 590], halls: 1, note: '城图中东部独立仓房，与东北仓房分别建模；尺寸、构造为推定。' },
  { id: 'guanshu', name: '吏目署', r: [1095, 545, 1170, 600], halls: 1, note: '原条目泛称官署，核对城图字样校正为吏目署；门屋、后堂与围院按图复原示意。' },
];
export const GATES = [
  { id: 'ximen', name: '平川门（西门）', px: [345, 690], dir: [-1, 0], weng: true, note: '1937 年 9 月日军就是用炮轰开这座西门进城的。' },
  { id: 'dongmen', name: '望恒门（东门）', px: [1790, 670], dir: [1, 0], weng: true, note: '「望恒」——出东门遥望北岳恒山。' },
  { id: 'nanmen', name: '引翠门（南门）', px: [1065, 1172], dir: [0, 1], weng: true, note: '明万历二十九年（1601）才开的南门。' },
];
// 东西大街（蛇形），经过钟楼、鼓楼楼洞
export const MAIN_ST = [[300, 690], [420, 690], [560, 700], [700, 690], [865, 690], [1000, 680], [1140, 695], [1280, 690], [1440, 700], [1600, 685], [1740, 670], [1840, 670]];
// 南北巷与城外关厢街：统一从街巷数据库（民居样板/src/streetdb.js）来，名称、证据等级都在那里
// 2026-11-19 前这里是 10 条按图大致描的巷子；现在是北城 8 条、南城 9 条（东→西顺序有据）加西关顺成街、木市街、南关街
export const LANES = STREETS.slice(1).map(s => ({ name: s.name, px: s.px, width: s.width }));
export const PAIFANG = [575, 760, 975, 1150, 1385, 1540];

function offsetPoly(pts, d) { // 凸多边形内缩 d（pts 顺时针于图面 → 在 xz 平面）
  const n = pts.length, lines = [];
  // 判定朝向
  let area = 0; for (let i = 0; i < n; i++) { const a = pts[i], b = pts[(i + 1) % n]; area += a.x * b.y - b.x * a.y; }
  const s = area > 0 ? 1 : -1;
  for (let i = 0; i < n; i++) {
    const a = pts[i], b = pts[(i + 1) % n]; const dir = b.clone().sub(a).normalize();
    const nrm = new THREE.Vector2(-dir.y, dir.x).multiplyScalar(s * d); // 向内
    lines.push([a.clone().add(nrm), dir]);
  }
  const out = [];
  for (let i = 0; i < n; i++) {
    const [p1, d1] = lines[(i + n - 1) % n], [p2, d2] = lines[i];
    const den = d1.x * d2.y - d1.y * d2.x; const t = ((p2.x - p1.x) * d2.y - (p2.y - p1.y) * d2.x) / den;
    out.push(p1.clone().addScaledVector(d1, t));
  }
  return out;
}
const toShape = (pts) => { const s = new THREE.Shape(); pts.forEach((p, i) => i ? s.lineTo(p.x, -p.y) : s.moveTo(p.x, -p.y)); s.closePath(); return s; };
const toPath = (pts) => { const s = new THREE.Path(); pts.forEach((p, i) => i ? s.lineTo(p.x, -p.y) : s.moveTo(p.x, -p.y)); s.closePath(); return s; };
function ringMesh(outer, inner, y0, h, mat) {
  const sh = toShape(outer); sh.holes.push(toPath([...inner].reverse()));
  const g = new THREE.ExtrudeGeometry(sh, { depth: h, bevelEnabled: false });
  g.rotateX(-Math.PI / 2); g.translate(0, y0, 0); g.computeVertexNormals(); T.boxUV(g, 2);
  const m = new THREE.Mesh(g, mat); m.castShadow = m.receiveShadow = true; return m;
}

// 简单殿堂屋顶（庑殿/歇山的简化：四坡）
function hipRoofGeo() {
  // 单位：x∈[-0.5,0.5], z∈[-0.5,0.5], y∈[0,1]；脊长 0.4
  const r = 0.3;
  const v = [-0.5, 0, -0.5, 0.5, 0, -0.5, 0.5, 0, 0.5, -0.5, 0, 0.5, -r + 0.1, 1, 0, r - 0.1, 1, 0];
  const idx = [0, 4, 1, 4, 5, 1, 1, 5, 2, 2, 5, 3, 5, 4, 3, 3, 4, 0];
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(v, 3)); g.setIndex(idx);
  const ng = g.toNonIndexed(); ng.computeVertexNormals(); return ng;
}
function gableRoofGeo() {
  const v = [-0.5, 0, -0.5, 0.5, 0, -0.5, 0.5, 0, 0.5, -0.5, 0, 0.5, -0.5, 1, 0, 0.5, 1, 0];
  const idx = [0, 4, 1, 4, 5, 1, 2, 5, 3, 5, 4, 3, 0, 3, 4, 1, 5, 2];
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(v, 3)); g.setIndex(idx);
  const ng = g.toNonIndexed(); ng.computeVertexNormals(); return ng;
}

// 小楼阁（城楼、角楼、钟楼等）
export function pavilion(o, CM, M) {
  const { w = 10, d = 7, storeys = 2, h = 4, base = 0, roof = 'hip' } = o;
  const g = new THREE.Group(); let y = base;
  for (let s = 0; s < storeys; s++) {
    const sw = w * (1 - s * 0.18), sd = d * (1 - s * 0.18);
    const body = new THREE.Mesh(new THREE.BoxGeometry(sw, h, sd), CM.redwall); body.position.y = y + h / 2; g.add(body);
    // 柱
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) { const c = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.22, h, 8), CM.column); c.position.set(sx * sw / 2, y + h / 2, sz * sd / 2); g.add(c); }
    const band = new THREE.Mesh(new THREE.BoxGeometry(sw + 0.3, 0.5, sd + 0.3), CM.caihua); band.position.y = y + h - 0.2; g.add(band);   // 顶面高出楼身 5 厘米，不和楼身顶面重合
    y += h;
    if (s < storeys - 1) {
      const er = new THREE.Mesh(new THREE.CylinderGeometry(0.5, Math.SQRT1_2, 1, 4, 1, true), CM.roof);
      er.rotation.y = Math.PI / 4; er.scale.set(sw * 1.25 + 2.5, 1.4, sd * 1.25 + 2.5); er.position.y = y - 0.2; g.add(er);
      y += 0.3;
    }
  }
  const rw = w * (1 - (storeys - 1) * 0.18) + 3, rd = d * (1 - (storeys - 1) * 0.18) + 3;
  const rf = new THREE.Mesh(roof === 'hip' ? CM.hipGeo : CM.gableGeo, CM.roof); rf.scale.set(rw, rd * 0.45, rd); rf.position.y = y - 0.2; g.add(rf);
  const ridge = new THREE.Mesh(new THREE.BoxGeometry(rw * 0.42, 0.4, 0.4), CM.ridge); ridge.position.y = y - 0.2 + rd * 0.45; g.add(ridge);
  g.traverse(m => { if (m.isMesh) { m.castShadow = true; m.receiveShadow = true; } });
  return g;
}

export function makeCityMaterials(M, mapTexture) {
  T.setSeed(777);
  const CM = {};
  const brick = T.brickTexture([118, 115, 110]);
  CM.wall = new THREE.MeshStandardMaterial({ map: brick.map, bumpMap: brick.bump, bumpScale: 1, roughness: 0.95 });
  CM.wallTop = new THREE.MeshStandardMaterial({ map: T.stoneTexture([125, 122, 116], 8), roughness: 0.95 });
  CM.redwall = new THREE.MeshStandardMaterial({ color: '#8f2a1d', roughness: 0.8 });
  CM.column = new THREE.MeshStandardMaterial({ color: '#a3291b', roughness: 0.6 });
  CM.caihua = new THREE.MeshStandardMaterial({ map: T.caihuaTexture(0), roughness: 0.6 });
  CM.roof = new THREE.MeshStandardMaterial({ color: '#3d4446', roughness: 0.6, side: THREE.DoubleSide });
  CM.roofGreen = new THREE.MeshStandardMaterial({ color: '#2f6553', roughness: 0.45, side: THREE.DoubleSide });
  CM.ridge = new THREE.MeshStandardMaterial({ color: '#2c3133', roughness: 0.6 });
  CM.house = new THREE.MeshStandardMaterial({ color: '#7d746a', roughness: 0.95 });
  CM.houseRoof = new THREE.MeshStandardMaterial({ color: '#3f4042', roughness: 0.8, side: THREE.DoubleSide });
  { const fs = T.flagstoneTexture(); CM.street = new THREE.MeshStandardMaterial({ map: fs.map, bumpMap: fs.bump, bumpScale: 2.5, vertexColors: true, roughness: 0.92, polygonOffset: true, polygonOffsetFactor: -2 }); }   // 老石板路：宽窄不一的长条石，路边积土发黄
  CM.water = new THREE.MeshStandardMaterial({ color: '#3d6b78', roughness: 0.15, metalness: 0.2, transparent: true, opacity: 0.88 });
  CM.dark = new THREE.MeshBasicMaterial({ color: '#1e1a17' });
  CM.tree = new THREE.MeshStandardMaterial({ color: '#4f6b35', roughness: 1, flatShading: true });
  CM.trunk = new THREE.MeshStandardMaterial({ color: '#5a4330', roughness: 1 });
  CM.pagoda = new THREE.MeshStandardMaterial({ map: T.brickTexture([150, 140, 125]).map, roughness: 0.9 });
  // 原 M 中的琉璃瓦也给城里重要建筑用
  CM.tile = M.tile; CM.rafter = M.rafter; CM.eaveEdge = M.eaveEdge; CM.beast = M.beast;

  // 地面：城外黄土，城内铺古图（可开关）
  // 地面分层（防闪烁）：城外黄土 -0.10（再往后推一点）→ 城内地面 / 古图 -0.03 → 建筑、台基从 0 起 → 街道 0.06 → 院内铺地 0.09 起
  const earthTex = T.earthTexture(), earthTexOut = earthTex.clone(); earthTex.repeat.set(1 / 20, 1 / 20); earthTexOut.repeat.set(300, 300);   // 黄土地贴图：一张盖 20m
  CM.ground = new THREE.MeshStandardMaterial({ map: earthTexOut, color: '#d8cdb8', roughness: 1, polygonOffset: true, polygonOffsetFactor: 2, polygonOffsetUnits: 4 });
  CM.map = new THREE.MeshStandardMaterial({ map: mapTexture, color: '#efe2c2', roughness: 1, transparent: true, opacity: 1, polygonOffset: true, polygonOffsetFactor: -1 });
  CM.earth = new THREE.MeshStandardMaterial({ map: earthTex, roughness: 1, polygonOffset: true, polygonOffsetFactor: -1 });
  return CM;
}

export function buildCity(scene, M, mapTexture, detailed = new Set(), wallGaps = {}, footprints = {}) {
  const city = new THREE.Group(); scene.add(city);
  const CM = makeCityMaterials(M, mapTexture);
  CM.hipGeo = hipRoofGeo(); CM.gableGeo = gableRoofGeo();
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(6000, 6000), CM.ground);
  ground.position.y = -0.1; ground.rotation.x = -Math.PI / 2; ground.receiveShadow = true; ground.userData.keep = true; city.add(ground);
  const mw = MAP.w * MAP.sx, mh = MAP.h * MAP.sz;
  const mapPlane = new THREE.Mesh(new THREE.PlaneGeometry(mw, mh), CM.map);
  mapPlane.rotation.x = -Math.PI / 2; const mc = W(MAP.w / 2, MAP.h / 2); mapPlane.position.set(mc.x, -0.03, mc.y); mapPlane.receiveShadow = true; mapPlane.userData.keep = true; city.add(mapPlane);
  const earth = new THREE.Mesh(new THREE.ShapeGeometry(toShape(OCT)), CM.earth);
  earth.rotation.x = -Math.PI / 2; earth.position.y = -0.03; earth.receiveShadow = true; earth.visible = false; earth.userData.keep = true; city.add(earth);

  // 城墙：外缘八边形，基厚 10m，高 12.5m（城高四丈）。精细重建的城门处留缺口，让给城台。
  const wallCenterPre = offsetPoly(OCT, 5);
  const gaps = []; // {edge, t0, t1}（按外缘边的参数）
  const GAP_AT = [...GATES, { id: 'beijige', px: [1075, 165] }];
  for (const gt of GAP_AT) if (wallGaps[gt.id]) {
    const p = W(...gt.px); let best = null, bd = 1e9;
    for (let i = 0; i < OCT.length; i++) {
      const a = wallCenterPre[i], b = wallCenterPre[(i + 1) % OCT.length], ab = b.clone().sub(a);
      const t = Math.max(0, Math.min(1, p.clone().sub(a).dot(ab) / ab.lengthSq())); const d = a.clone().addScaledVector(ab, t).distanceTo(p);
      if (d < bd) { bd = d; best = { edge: i, t, len: ab.length() }; }
    }
    const wg = wallGaps[gt.id]; const h = wg.wall / best.len, hp = (wg.parapet ?? wg.wall) / best.len, ho = (wg.outer ?? wg.wall) / best.len, hm = (wg.moat ?? 0) / best.len;
    gaps.push({ edge: best.edge, t0: best.t - h, t1: best.t + h, p0: best.t - hp, p1: best.t + hp, o0: best.t - ho, o1: best.t + ho, m0: best.t - hm, m1: best.t + hm });
  }
  // 两个等距多边形之间的一圈墙，按边分段，跳过缺口
  const band = (dOut, dIn, y0, h, mat, kind = 'wall') => {
    const A = offsetPoly(OCT, dOut), B = offsetPoly(OCT, dIn); const n = OCT.length;
    for (let i = 0; i < n; i++) {
      const segs = [[0, 1]];
      for (const gp of gaps.filter(g => g.edge === i)) { const last = segs.pop(); const a0 = kind === 'inner' ? gp.p0 : kind === 'outer' ? gp.o0 : kind === 'moat' ? gp.m0 : gp.t0, a1 = kind === 'inner' ? gp.p1 : kind === 'outer' ? gp.o1 : kind === 'moat' ? gp.m1 : gp.t1; if (a1 <= a0) { segs.push(last); continue; } segs.push([last[0], a0], [a1, last[1]]); }
      for (const [t0, t1] of segs) {
        // 端点：缺口处切成垂直于墙的直线；多边形角点处用斜接
        const P = (poly, t, isGapEnd) => {
          if (!isGapEnd) return poly[(i + (t > 0.5 ? 1 : 0)) % n].clone();
          const c0 = wallCenterPre[i], c1 = wallCenterPre[(i + 1) % n], c = c0.clone().lerp(c1, t);
          const dir = c1.clone().sub(c0).normalize(); const a = poly[i], b = poly[(i + 1) % n];
          const tt = c.clone().sub(a).dot(dir); return a.clone().addScaledVector(dir, tt);
        };
        const g0 = t0 > 0, g1 = t1 < 1;
        const pts = [P(A, 0, g0 && true) , P(A, 1, g1), P(B, 1, g1), P(B, 0, g0)];
        if (g0) { pts[0] = P(A, t0, true); pts[3] = P(B, t0, true); }
        if (g1) { pts[1] = P(A, t1, true); pts[2] = P(B, t1, true); }
        const sh = toShape(pts); const geo = new THREE.ExtrudeGeometry(sh, { depth: h, bevelEnabled: false });
        geo.rotateX(-Math.PI / 2); geo.translate(0, y0, 0); geo.computeVertexNormals(); T.boxUV(geo, 2);
        const m = new THREE.Mesh(geo, mat); m.castShadow = m.receiveShadow = true; city.add(m);
      }
    }
  };
  band(0, 10, 0, 12.5, CM.wall);          // 墙身
  band(0.6, 9.4, 12.5, 0.05, CM.wallTop); // 海墁
  band(9.4, 10, 12.5, 0.9, CM.wall, 'inner'); // 宇墙（马道处开口更宽）
  band(0, 0.7, 12.5, 0.6, CM.wall, 'outer'); // 垛墙下段（瓮城相接处断开）
  const inGap = (i, t) => gaps.some(g => g.edge === i && t > g.o0 - 0.004 && t < g.o1 + 0.004);
  // 垛口
  const outerTop = offsetPoly(OCT, 0.35); const merl = [];
  for (let i = 0; i < outerTop.length; i++) {
    const a = outerTop[i], b = outerTop[(i + 1) % outerTop.length]; const L = a.distanceTo(b); const n = Math.floor(L / 3.4);
    const ang = Math.atan2(b.y - a.y, b.x - a.x);
    for (let k = 0; k < n; k++) { const t = (k + 0.5) / n; if (inGap(i, t)) continue; merl.push([a.clone().lerp(b, t), ang]); }
  }
  const mim = new THREE.InstancedMesh(new THREE.BoxGeometry(2.0, 1.8, 0.7), CM.wall, merl.length);
  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion();
  merl.forEach(([p, ang], i) => { q.setFromAxisAngle(new THREE.Vector3(0, 1, 0), -ang); m4.compose(new THREE.Vector3(p.x, 12.5 + 0.9, p.y), q, new THREE.Vector3(1, 1, 1)); mim.setMatrixAt(i, m4); });
  mim.castShadow = true; city.add(mim);

  // 护城河（分段，西门外月城处断开）
  band(-50, -40, 0.0, 0.1, CM.water, 'moat');

  const labels = [];
  const avoidLater = [];
  const wallCenter = offsetPoly(OCT, 5);
  const snapToWall = (px) => { // 求墙中心线上离该点最近处
    const p = W(...px); let best = null, bd = 1e9;
    for (let i = 0; i < wallCenter.length; i++) {
      const a = wallCenter[i], b = wallCenter[(i + 1) % wallCenter.length]; const ab = b.clone().sub(a);
      const t = Math.max(0, Math.min(1, p.clone().sub(a).dot(ab) / ab.lengthSq())); const c = a.clone().addScaledVector(ab, t);
      const dd = c.distanceTo(p); if (dd < bd) { bd = dd; best = { c, ang: Math.atan2(ab.y, ab.x) }; }
    }
    return best;
  };

  // 城门：门洞 + 城楼 + 瓮城
  for (const gt of GATES) {
    const s = snapToWall(gt.px); const c = s.c;
    if (detailed.has(gt.id)) { labels.push({ id: gt.id, text: gt.name, pos: new THREE.Vector3(c.x, 34, c.y), note: gt.note, kind: 'gate', rotY: -s.ang }); continue; }
    if (!detailed.has(gt.id)) { const pv = pavilion({ w: 16, d: 9, storeys: 2, h: 4.2, base: 12.5 }, CM, M); pv.position.set(c.x, 0, c.y); pv.rotation.y = -s.ang; city.add(pv); }
    // 门洞（外、内两面的黑色拱形）
    const ash = new THREE.Shape(); ash.moveTo(-3, 0); ash.lineTo(-3, 4.5); ash.absarc(0, 4.5, 3, Math.PI, 0, true); ash.lineTo(3, 0);
    for (const side of [-1, 1]) {
      const a = new THREE.Mesh(new THREE.ShapeGeometry(ash), CM.dark);
      const nrm = new THREE.Vector2(gt.dir[0], gt.dir[1]).multiplyScalar(side * 5.05);
      a.position.set(c.x + nrm.x, 0.05, c.y + nrm.y); a.rotation.y = Math.atan2(gt.dir[0] * side, gt.dir[1] * side); city.add(a);
    }
    // 瓮城（半圆）
    if (gt.weng) {
      const R = 18, th = 4.5; const out = [], inn = [];
      const dirA = Math.atan2(gt.dir[1], gt.dir[0]);
      for (let i = 0; i <= 24; i++) { const a = dirA - Math.PI / 2 + Math.PI * i / 24; out.push(new THREE.Vector2(c.x + Math.cos(a) * R, c.y + Math.sin(a) * R)); }
      for (let i = 24; i >= 0; i--) { const a = dirA - Math.PI / 2 + Math.PI * i / 24; inn.push(new THREE.Vector2(c.x + Math.cos(a) * (R - th), c.y + Math.sin(a) * (R - th))); }
      const sh = toShape([...out, ...inn]);
      const geo = new THREE.ExtrudeGeometry(sh, { depth: 10.5, bevelEnabled: false }); geo.rotateX(-Math.PI / 2); geo.computeVertexNormals(); T.boxUV(geo, 2);
      const wm = new THREE.Mesh(geo, CM.wall); wm.castShadow = wm.receiveShadow = true; city.add(wm);
      // 瓮城门洞（侧开）
      const side = new THREE.Vector2(-gt.dir[1], gt.dir[0]);
      const ap = new THREE.Vector2(c.x, c.y).addScaledVector(new THREE.Vector2(...gt.dir), R * 0.72).addScaledVector(side, R * 0.69);
      const a = new THREE.Mesh(new THREE.ShapeGeometry(ash), CM.dark); a.scale.setScalar(0.8);
      a.position.set(ap.x, 0.05, ap.y); a.rotation.y = Math.atan2(side.x, side.y) + 0.0; city.add(a);
      // 桥
      const br = new THREE.Mesh(new THREE.BoxGeometry(7, 1.2, 30), CM.wallTop);
      const bp = new THREE.Vector2(c.x, c.y).addScaledVector(new THREE.Vector2(...gt.dir), 46);
      br.position.set(bp.x, 0.6, bp.y); br.rotation.y = Math.atan2(gt.dir[0], gt.dir[1]); city.add(br);
    }
    labels.push({ id: gt.id, text: gt.name, pos: new THREE.Vector3(c.x, 30, c.y), note: gt.note, kind: 'gate', rotY: -s.ang });
  }
  // 西关外城（图上西门外的长方形围墙）——西门精细重建后由它的内外月城取代
  if (!detailed.has('ximen')) {
    const pts = [[345, 545], [120, 545], [120, 860], [345, 860]].map(p => W(...p));
    for (let i = 0; i < 3; i++) {
      const a = pts[i], b = pts[i + 1]; const L = a.distanceTo(b);
      const wm = new THREE.Mesh(new THREE.BoxGeometry(L, 6, 3), CM.wall); wm.position.set((a.x + b.x) / 2, 3, (a.y + b.y) / 2);
      wm.rotation.y = -Math.atan2(b.y - a.y, b.x - a.x); wm.castShadow = true; city.add(wm);
    }
    labels.push({ id: 'xiguan', text: '西关', pos: new THREE.Vector3(W(230, 700).x, 12, W(230, 700).y), kind: 'minor' });
  }
  // 角楼
  for (const px of [[745, 140], [945, 120], [1165, 130], [1375, 135], [375, 395], [1750, 405], [445, 885], [1690, 885], [715, 1120], [1415, 1120]]) {
    const s = snapToWall(px); const pv = pavilion({ w: 7, d: 6, storeys: 2, h: 3.2, base: 12.5 }, CM, M);
    pv.position.set(s.c.x, 0, s.c.y); pv.rotation.y = -s.ang; city.add(pv);
  }
  // 北极阁（玄武庙）：北城墙正中的高台楼阁
  {
    const s = snapToWall([1075, 165]);
    if (!detailed.has('beijige')) {
      const plat = new THREE.Mesh(new THREE.BoxGeometry(26, 18, 22), CM.wall); plat.position.set(s.c.x, 9, s.c.y + 4); plat.castShadow = true; city.add(plat);
      const pv = pavilion({ w: 16, d: 12, storeys: 3, h: 4.5, base: 18 }, CM, M); pv.position.set(s.c.x, 0, s.c.y + 4); city.add(pv);
    }
    if (detailed.has('beijige')) avoidLater.push([s.c.x - 18, s.c.y - 6, s.c.x + 18, s.c.y + 38]); // 高台+台前长阶留出空地
    labels.push({ id: 'beijige', text: '北极阁', pos: new THREE.Vector3(s.c.x, 48, s.c.y + (detailed.has('beijige') ? 0 : 4)), note: '龟城不开北门，北城墙正中只建玄武庙（北极阁），是一座「虚门」。', kind: 'place' });
  }

  // 街道：先铺主街，支路裁去交叉口覆盖区。
  const roadCoverage=[];
  const ribbon = (pxs, width) => {
    const pts = pxs.map(p => W(...p)); const pos = [], uv = [], idx = [], col = []; let acc = 0;
    for (let i = 0; i < pts.length; i++) {
      const a = pts[Math.max(0, i - 1)], b = pts[Math.min(pts.length - 1, i + 1)];
      const d = b.clone().sub(a).normalize(); const n = new THREE.Vector2(-d.y, d.x).multiplyScalar(width / 2);
      if (i) acc += pts[i].distanceTo(pts[i - 1]);
      // 横向 5 列顶点：两边颜色往黄土过渡（路边积土），车辙处略暗，沿路再加点深浅变化，让长街不显得一模一样
      const v = 0.94 + Math.sin(acc * 0.11 + width) * 0.03 + Math.sin(acc * 0.037) * 0.03;
      for (const [t, tint] of [[0, [1.0, 0.9, 0.74]], [0.12, [1.0, 0.96, 0.88]], [0.3, [0.93, 0.92, 0.9]], [0.5, [1.0, 1.0, 1.0]], [0.7, [0.93, 0.92, 0.9]], [0.88, [1.0, 0.96, 0.88]], [1, [1.0, 0.9, 0.74]]]) {
        pos.push(pts[i].x + n.x * (1 - 2 * t), 0.06, pts[i].y + n.y * (1 - 2 * t)); uv.push(t * width / 8, acc / 8); col.push(...tint.map(c => c * v));
      }
      if (i) { const k = (i - 1) * 7; for (let j = 0; j < 6; j++) idx.push(k + j, k + j + 1, k + 7 + j, k + j + 1, k + 7 + j + 1, k + 7 + j); }
    }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setIndex(idx); g.computeVertexNormals();
    // 确保朝上
    if (g.attributes.normal.getY(0) < 0) { g.setIndex(idx.map((v, i) => idx[i - (i % 3) + (2 - (i % 3))])); g.computeVertexNormals(); }
    const clipped=clipRoadGeometry(g,roadCoverage);g.dispose();
    const m = new THREE.Mesh(clipped, CM.street);m.name='单层石板街道'; m.receiveShadow = true; m.userData.keep = true; city.add(m); return pts;   // keep：合批会丢掉顶点颜色
  };
  const streets = [ribbon(MAIN_ST, 13)]; for (const l of LANES) streets.push(ribbon(l.px, l.width));
  // 后铺的路（街坊里的东西小巷）：米制坐标，同样裁掉已铺路面的重叠部分
  const addRoad = (ptsM, width) => { const pts = ribbon(ptsM.map(([x, z]) => [x / MAP.sx + MAP.cx, z / MAP.sz + MAP.cy]), width); streets.push(pts); return pts; };

  // 过街牌楼（六座）
  for (const px of (detailed.has('paifang') ? [] : PAIFANG)) {
    const p = W(px, 690 + (px > 1000 ? 5 : 3)); const g = new THREE.Group();
    for (const z of [-5.5, -2, 2, 5.5]) { const c = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.3, z * z > 10 ? 5.5 : 7, 10), CM.column); c.position.set(0, (z * z > 10 ? 5.5 : 7) / 2, z); g.add(c); }
    for (const [z0, z1, y, w] of [[-2, 2, 7, 1], [-5.5, -2, 5.5, 0.8], [2, 5.5, 5.5, 0.8]]) {
      const bm = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.7, z1 - z0 + 1), CM.caihua); bm.position.set(0, y - 0.6, (z0 + z1) / 2); g.add(bm);
      const rf = new THREE.Mesh(CM.hipGeo, CM.roofGreen); rf.scale.set(2.2, 1.1 * w, z1 - z0 + 2.2); rf.rotation.y = Math.PI / 2; rf.scale.set(z1 - z0 + 2.2, 1.1 * w, 2.2); rf.position.set(0, y, (z0 + z1) / 2); g.add(rf);
    }
    g.position.set(p.x, 0, p.y); g.traverse(m => { if (m.isMesh) m.castShadow = true; }); city.add(g);
  }
  labels.push({ id: 'paifang', text: '过街牌楼（六座）', pos: new THREE.Vector3(W(760, 690).x, 14, W(760, 690).y), kind: 'minor', note: '乾隆志图上东西大街有六座过街牌楼，解放前已拆。' });

  // 地标建筑群
  const avoid = [...avoidLater]; const solidsL = [];
  for (const lm of LANDMARKS) {
    const a = W(lm.r[0], lm.r[1]), b = W(lm.r[2], lm.r[3]); const cx = (a.x + b.x) / 2, cz = (a.y + b.y) / 2, w = b.x - a.x, d = b.y - a.y;
    avoid.push([a.x - 6, a.y - 6, b.x + 6, b.y + 6]);
    // 只有还没精细重建的示意体块整块挡人；重建好的建筑用真实模型判断碰撞（门开着就能进）
    if (!detailed.has(lm.id) && !(lm.pagoda && detailed.has('yuanjuesita'))) solidsL.push([a.x, a.y, b.x, b.y]);
    // 精细建筑的真实占地（本地坐标 [x0, z0, x1, z1]）：民居和树都要让开
    const fp = (id, px, pz) => { const f = footprints[id]; if (f) avoid.push([px + f[0] - 13, pz + f[1] - 13, px + f[2] + 13, pz + f[3] + 13]); };
    fp(lm.id, cx, cz);
    // 圆觉寺：寺院（门楼、配殿、正殿、西跨院）和塔一起做在 buildings/yuanjuesita.js 里，塔重建后这里不再画示意体块
    if (lm.pagoda && detailed.has('yuanjuesita')) {
      const p = W(...lm.pagoda); fp('yuanjuesita', p.x, p.y);
      labels.push({ id: lm.id, text: lm.name.trim(), pos: new THREE.Vector3(p.x - 30, 10, p.y - 10), note: '圆觉寺，俗称「小寺」。木构殿堂 1930 年代末被日军拆毁，只剩砖塔；模型按乾隆州志木刻图复原。', kind: 'minor' });
      labels.push({ id: 'yuanjuesita', text: '圆觉寺塔', pos: new THREE.Vector3(p.x, 40, p.y), note: lm.note, kind: 'place' });
      continue;
    }
    if (detailed.has(lm.id)) { labels.push({ id: lm.id, text: lm.name.trim(), pos: new THREE.Vector3(cx, 14, cz), note: lm.note, kind: 'place' }); continue; }
    // 院墙
    for (const [x, z, ww, dd] of [[cx, a.y, w, 1], [cx, b.y, w, 1], [a.x, cz, 1, d], [b.x, cz, 1, d]]) {
      const m = new THREE.Mesh(new THREE.BoxGeometry(ww, 3.2, dd), CM.redwall); m.position.set(x, 1.6, z); m.castShadow = true; city.add(m);
    }
    const n = lm.halls; const hw = Math.min(w * 0.6, 26), hd = Math.min(d / (n + 1), 14);
    for (let i = 0; i < n; i++) {
      const z = a.y + d * (i + 1) / (n + 1); const big = i === n - 1 || n === 1;
      const ww = hw * (big ? 1 : 0.8), dd = hd * (big ? 1 : 0.8), hh = lm.tall && big ? 12 : 6;
      const body = new THREE.Mesh(new THREE.BoxGeometry(ww, hh, dd), CM.redwall); body.position.set(cx, hh / 2, z); city.add(body);
      const rf = new THREE.Mesh(CM.hipGeo, lm.name.includes('寺') || lm.name.includes('庙') || lm.name === '文庙' ? CM.roofGreen : CM.roof);
      rf.scale.set(ww + 3, dd * 0.55, dd + 3); rf.position.set(cx, hh, z); city.add(rf);
      body.castShadow = rf.castShadow = true; body.receiveShadow = true;
      // 两侧配殿
      if (n > 1 && i > 0) for (const s of [-1, 1]) {
        const sb = new THREE.Mesh(new THREE.BoxGeometry(6, 4.5, dd * 0.9), CM.redwall); sb.position.set(cx + s * (w / 2 - 6), 2.25, z - dd * 0.2); sb.castShadow = true; city.add(sb);
        const sr = new THREE.Mesh(CM.gableGeo, CM.roof); sr.scale.set(8, 2.4, dd * 0.9 + 1.6); sr.rotation.y = Math.PI / 2; sr.scale.set(dd * 0.9 + 1.6, 2.4, 8); sr.position.set(cx + s * (w / 2 - 6), 4.5, z - dd * 0.2); city.add(sr);
      }
    }
    if (lm.pagoda) labels.push({ id: lm.id, text: lm.name.trim(), pos: new THREE.Vector3(cx + 14, 12, cz + 10), note: '圆觉寺，俗称「小寺」。', kind: 'minor' });
    if (lm.pagoda && detailed.has('yuanjuesita')) { const p = W(...lm.pagoda); labels.push({ id: 'yuanjuesita', text: '圆觉寺塔', pos: new THREE.Vector3(p.x, 40, p.y), note: lm.note, kind: 'place' }); }
    else if (lm.pagoda) {
      const p = W(...lm.pagoda); const g = new THREE.Group(); let y = 0;
      const base = new THREE.Mesh(new THREE.CylinderGeometry(5, 5.4, 4, 8), CM.pagoda); base.position.y = 2; g.add(base); y = 4;
      const body = new THREE.Mesh(new THREE.CylinderGeometry(3.6, 3.8, 6, 8), CM.pagoda); body.position.y = y + 3; g.add(body); y += 6;
      for (let k = 0; k < 9; k++) {
        const r = 4.6 - k * 0.32; const e = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.85, r, 0.6, 8), CM.pagoda); e.position.y = y + 0.3; g.add(e);
        const s = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.72, r * 0.75, 1.3, 8), CM.pagoda); s.position.y = y + 1.25; g.add(s); y += 1.9;
      }
      const sp = new THREE.Mesh(new THREE.ConeGeometry(0.6, 4, 8), M.gold); sp.position.y = y + 2; g.add(sp);
      g.position.set(p.x, 0, p.y); g.traverse(m => { if (m.isMesh) m.castShadow = true; }); city.add(g);
      labels.push({ id: 'yuanjuesita', text: '圆觉寺塔', pos: new THREE.Vector3(p.x, y + 8, p.y), note: lm.note, kind: 'place' });
    } else labels.push({ id: lm.id, text: lm.name.trim(), pos: new THREE.Vector3(cx, (lm.tall ? 20 : 12), cz), note: lm.note, kind: lm.note ? 'place' : 'minor' });
  }

  // 钟楼（已拆，按图上位置示意）
  if (!detailed.has('zhonglou')) {
    const p = W(...PLACES.zhonglou.px);
    const base = new THREE.Mesh(new THREE.BoxGeometry(10, 6.5, 10), CM.wall); base.position.set(p.x, 3.25, p.y); base.castShadow = true; city.add(base);
    const ash = new THREE.Shape(); ash.moveTo(-1.8, 0); ash.lineTo(-1.8, 3); ash.absarc(0, 3, 1.8, Math.PI, 0, true); ash.lineTo(1.8, 0);
    for (const s of [-1, 1]) { const a = new THREE.Mesh(new THREE.ShapeGeometry(ash), CM.dark); a.position.set(p.x + s * 5.02, 0.05, p.y); a.rotation.y = s * Math.PI / 2; city.add(a); }
    const pv = pavilion({ w: 8, d: 8, storeys: 2, h: 3.6, base: 6.5 }, CM, M); pv.position.set(p.x, 0, p.y); city.add(pv);
  }
  { const p = W(...PLACES.zhonglou.px); avoid.push([p.x - 16, p.y - 16, p.x + 16, p.y + 16]);
    labels.push({ id: 'zhonglou', text: '钟楼', pos: new THREE.Vector3(p.x, 26, p.y), note: '钟楼在鼓楼西边，同样骑在东西大街上。1950 年代拆除，至今未复建；这里按州志图上的位置示意。', kind: 'place' }); }
  { const p = W(...PLACES.gulou.px); avoid.push([p.x - 18, p.y - 18, p.x + 18, p.y + 18]);
    labels.push({ id: 'gulou', text: '鼓楼', pos: new THREE.Vector3(p.x, 34, p.y), note: '骑街而建的鼓楼，东西大街从楼下券洞穿过。原楼 1950 年代拆除，近年在鼓楼北巷原址新建。', kind: 'place' }); }

  // 民居、树：2026-11-19 起由 minju.js 按街坊规划摆（这里不再随机撒四合院和球形树）
  const lots = [];

  const solids = solidsL; // 寺庙官署院落（暂时整块不可进）
  return { city, labels, mapPlane, earth, CM, lots, wall: { outer: OCT, inner: offsetPoly(OCT, 10) }, solids, streets, addRoad, avoid };
}
