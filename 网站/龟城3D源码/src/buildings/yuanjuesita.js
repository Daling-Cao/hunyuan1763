import * as THREE from 'three';
import * as T from '../textures.js';
import { eaveRing, gableRoof } from '../roof.js';
import { box, cyl, columnsRect, beamRect, wallsRect, wallWithHoles, doorPair, openBays } from '../parts.js';

// 圆觉寺释迦舍利砖塔（俗称「小寺塔」）—— 石桥北巷
// 依据：
//   维基百科「圆觉寺砖塔」：九层密檐、高 30 余米、等边八角；基座高 4 米，四层砖雕（狮子兽面、莲瓣、乐伎舞伎及十余种乐器）；
//     塔身第一层八面仿木门窗：三面装饰门（北门有「妇人半掩门」浮雕），四面直棂窗。
//   中国网（新浪收藏 2015）：须弥座斗拱每边转角铺作一朵，束腰柱雕金刚力士，上置平座，平座斗拱五铺作双抄、用 45 度斜拱；
//     第一层正南开门通塔心室，残存明代壁画和游人题记；第二层以上八层低矮、急速上收，八角各设短柱，叠涩椽飞、檐瓦；
//     塔刹铁凤鸟首向西、随风旋转；明成化五年（1469）、万历四年（1576）、清咸丰九年（1859）修葺。
//   百度百科：莲花式铁刹；基座砖雕舞乐人像 40 个。携程游记：刹由覆钵、相轮、宝盖、圆光、宝珠组成，尖端立翔凤。
//   搜狐「新证｜浑源释迦塔」：顺治州志「金正隆三年僧玄真建」；塔第一层南面有「天会三年」（1125）题记，或早于方志所记。
//   寺院格局：乾隆《浑源州志》木刻图「圆觉寺」（本项目 古图/拼合/图07_圆觉寺.jpg）——南面三座门楼、塔居院中、
//     两侧长配殿紧贴塔身、塔后带前廊正殿、西侧独立跨院及大殿；遗产数据库/知乎：第九层突然增高，塔刹下设叠涩基座、
//     仰莲受花；古迹寻游博客：八、九层檐之间一圈塔形佛龛 16 个；直奉战争时奉军破坏，后日军拆毁殿宇山门。
// 估算之处：各层具体尺寸按「高 30 余米、基座 4 米」和照片比例推定；寺院殿堂已毁、无图，为示意。
// 本地坐标：塔心在原点，+z 朝南。

// 2026-11-10 照实拍照片精修（知乎「山西导览：浑源永安寺-浑源圆觉寺塔-浑源文庙」图 16–19）：
//   · 塔身是风化成土黄、赭色的砖，须弥座砖雕灰褐，最下面一圈青灰素砖台；
//   · 第一层塔身比原来估的高（面宽 ≈ 1.22 × 层高），四正面是券门（门上有带小檐的题记龛），四斜面是破子棂窗；
//   · 平座、第一层檐下的砖雕斗拱又大又密；平座上没有栏杆；
//   · 二层以上的檐一层紧挨一层，檐角只微微起翘，轮廓微微外鼓；
//   · 塔刹：仰莲、覆钵之上是一只镂空铁球，再上细刹杆、宝盖、宝珠、铁凤。
const OCT = Math.PI / 8;                 // 让八角形的一个面正对南方
const R1 = 4.3;                          // 第一层塔身外接圆半径
const YB = 5.5;                          // 塔身起始高（素砖台 1.5 + 两道束腰 3.0 + 平座斗拱 1.0）
const H1 = 6.5;                          // 第一层塔身高（照片上：塔身面宽 ≈ 1.22 × 层高）
const NU = 8;                            // 第一层以上的密檐层数
const at = (o, x = 0, y = 0, z = 0, ry = 0) => { o.position.set(x, y, z); o.rotation.y = ry; return o; };
const apo = r => r * Math.cos(OCT);      // 外接圆半径 → 边心距
const faceDir = k => new THREE.Vector3(Math.sin(k * Math.PI / 4), 0, Math.cos(k * Math.PI / 4)); // 第 k 面朝向（0 = 南）

function canvasTex(w, h, draw, repeat = false) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  if (repeat) t.wrapS = t.wrapT = THREE.RepeatWrapping;
  return t;
}
const rng = seed => { let s = seed; return () => ((s = s * 16807 % 2147483647) - 1) / 2147483646; };
const BR = '#7f7163', BR_D = '#4b4239', BR_L = '#a09180';   // 须弥座砖雕：灰褐色
const OC = '#a98d68', OC_D = '#5e4c3a', OC_L = '#c4a983';   // 塔身：风化成土黄、赭色的砖

// 砖雕带的通用底：砖缝 + 风化
function brickBase(g, W, H, seed) {
  const r = rng(seed); g.fillStyle = BR; g.fillRect(0, 0, W, H);
  g.strokeStyle = 'rgba(60,56,52,0.35)'; g.lineWidth = 1;
  for (let y = 0; y < H; y += 16) { g.beginPath(); g.moveTo(0, y); g.lineTo(W, y); g.stroke(); }
  for (let i = 0; i < 400; i++) { g.fillStyle = `rgba(${r() > 0.5 ? '255,255,255' : '0,0,0'},${0.04 + r() * 0.06})`; g.fillRect(r() * W, r() * H, 3 + r() * 10, 2 + r() * 5); }
}
const relief = (g, fill) => { g.fillStyle = BR_D; g.save(); g.translate(3, 3); fill(); g.restore(); g.fillStyle = '#8f8172'; fill(); };

// 第一道束腰：每面正中一个兽面，两侧卧狮
const beastTex = () => canvasTex(512, 128, (g, W, H) => {
  brickBase(g, W, H, 3);
  relief(g, () => { g.beginPath(); g.arc(W / 2, H / 2, 40, 0, 7); g.fill(); });
  g.fillStyle = BR_D; for (const dx of [-14, 14]) { g.beginPath(); g.arc(W / 2 + dx, H / 2 - 8, 7, 0, 7); g.fill(); }
  g.beginPath(); g.ellipse(W / 2, H / 2 + 16, 18, 8, 0, 0, 7); g.fill();
  for (const s of [-1, 1]) relief(g, () => { const cx = W / 2 + s * 150; g.beginPath(); g.ellipse(cx, H * 0.62, 70, 26, 0, 0, 7); g.fill(); g.beginPath(); g.arc(cx + s * -60, H * 0.42, 24, 0, 7); g.fill(); });
});
// 莲瓣带
const lotusTex = (up = false) => canvasTex(512, 96, (g, W, H) => {
  brickBase(g, W, H, up ? 9 : 5);
  for (let i = 0; i < 9; i++) relief(g, () => { const x = (i + 0.5) * W / 9; g.beginPath(); if (up) { g.moveTo(x - 26, H); g.quadraticCurveTo(x - 26, 10, x, 4); g.quadraticCurveTo(x + 26, 10, x + 26, H); } else { g.moveTo(x - 26, 0); g.quadraticCurveTo(x - 26, H - 10, x, H - 4); g.quadraticCurveTo(x + 26, H - 10, x + 26, 0); } g.fill(); });
});
// 第二道束腰：每面三个壸门，门里各坐一位乐伎或舞伎，壸门之间立着雕花蜀柱（照片）
const musicTex = () => canvasTex(512, 176, (g, W, H) => {
  brickBase(g, W, H, 7);
  g.fillStyle = BR_D; g.fillRect(0, 0, W, 10); g.fillRect(0, H - 10, W, 10);
  for (let i = 0; i < 3; i++) {
    const cx = (i + 0.5) * W / 3, w = 58, top = 26, bot = H - 22;
    g.fillStyle = '#51463c'; g.beginPath(); g.moveTo(cx - w, bot); g.lineTo(cx - w, top + 36);
    g.quadraticCurveTo(cx - w, top + 8, cx - w * 0.45, top + 12); g.quadraticCurveTo(cx - w * 0.15, top + 12, cx, top - 4);
    g.quadraticCurveTo(cx + w * 0.15, top + 12, cx + w * 0.45, top + 12); g.quadraticCurveTo(cx + w, top + 8, cx + w, top + 36); g.lineTo(cx + w, bot); g.fill();
    g.strokeStyle = BR_L; g.lineWidth = 4; g.stroke();
    const x = cx, base = bot - 4;
    relief(g, () => { g.beginPath(); g.ellipse(x, base - 34, 17, 32, 0, 0, 7); g.fill(); g.beginPath(); g.arc(x, base - 76, 11, 0, 7); g.fill(); g.beginPath(); g.ellipse(x, base - 6, 30, 9, 0, 0, 7); g.fill(); });
    g.strokeStyle = BR_L; g.lineWidth = 5; g.lineCap = 'round'; g.beginPath();
    if (i === 0) { g.ellipse(x + 15, base - 40, 9, 19, 0.5, 0, 7); g.moveTo(x + 9, base - 56); g.lineTo(x + 30, base - 84); }                                  // 琵琶
    if (i === 1) { g.moveTo(x - 10, base - 54); g.quadraticCurveTo(x - 46, base - 96, x - 40, base - 34); g.moveTo(x + 10, base - 54); g.quadraticCurveTo(x + 48, base - 92, x + 40, base - 30); } // 长袖舞
    if (i === 2) { g.moveTo(x - 30, base - 68); g.lineTo(x + 30, base - 60); }                                                                                 // 横笛
    g.stroke();
  }
  for (const cx of [0, W / 3, 2 * W / 3, W]) { g.fillStyle = BR_L; g.fillRect(cx - 14, 12, 28, H - 24); g.fillStyle = BR_D; g.beginPath(); g.arc(cx, H / 2, 9, 0, 7); g.fill(); g.fillRect(cx - 9, H / 2 + 16, 18, 5); }
});
// 塔身砖面底色（和塔身的砖融在一起）
function ochreBase(g, W, H, seed) {
  const r = rng(seed); g.fillStyle = OC; g.fillRect(0, 0, W, H);
  g.strokeStyle = 'rgba(70,52,36,0.28)'; g.lineWidth = 1;
  for (let y = 0; y < H; y += 12) { g.beginPath(); g.moveTo(0, y); g.lineTo(W, y); g.stroke(); }
  for (let i = 0; i < 500; i++) { g.fillStyle = `rgba(${r() > 0.5 ? '255,235,200' : '40,25,10'},${0.04 + r() * 0.07})`; g.fillRect(r() * W, r() * H, 3 + r() * 12, 2 + r() * 5); }
}
// 斜面：上面两个小方孔，中间破子棂窗，下面一块小嵌板（照片上四个斜面都是这样）
const windowTex = () => canvasTex(384, 592, (g, W, H) => {
  ochreBase(g, W, H, 11);
  g.fillStyle = '#2a211a'; for (const x of [W * 0.3, W * 0.7]) g.fillRect(x - 9, H * 0.13, 18, 18);
  const x0 = W * 0.16, x1 = W * 0.84, y0 = H * 0.3, y1 = H * 0.53;
  g.fillStyle = OC_D; g.fillRect(x0 - 14, y0 - 14, x1 - x0 + 28, y1 - y0 + 28);
  g.fillStyle = OC_L; g.fillRect(x0 - 8, y0 - 8, x1 - x0 + 16, y1 - y0 + 16);
  g.fillStyle = '#30261d'; g.fillRect(x0, y0, x1 - x0, y1 - y0);
  g.fillStyle = OC; const n = 11; for (let i = 0; i < n; i++) { const x = x0 + (i + 0.5) * (x1 - x0) / n; g.fillRect(x - 6, y0, 12, y1 - y0); g.fillStyle = OC_L; g.fillRect(x - 6, y0, 4, y1 - y0); g.fillStyle = OC; }
  g.fillStyle = OC_L; g.fillRect(x0 - 26, y1 + 14, x1 - x0 + 52, 12);                      // 窗台
  g.fillStyle = OC_D; g.fillRect(W * 0.4, H * 0.66, W * 0.2, H * 0.11); g.fillStyle = OC; g.fillRect(W * 0.4 + 6, H * 0.66 + 6, W * 0.2 - 12, H * 0.11 - 12);
});
// 正面：券门。上面一方带小屋檐的题记龛，券脸两道线脚；
// kind = 'open' 真门（黑洞洞的门洞）；'closed' 假门（券心板 + 两扇板门）；'half' 一扇半开，门缝里探出一位妇人
const archDoorTex = kind => canvasTex(384, 640, (g, W, H) => {
  ochreBase(g, W, H, kind.length * 7);
  const cx = W / 2;
  // 题记龛
  g.fillStyle = OC_D; g.beginPath(); g.moveTo(cx - 44, 52); g.lineTo(cx, 30); g.lineTo(cx + 44, 52); g.fill();
  g.fillRect(cx - 34, 52, 68, 86); g.fillStyle = OC_L; g.fillRect(cx - 26, 60, 52, 70); g.fillStyle = OC_D; g.fillRect(cx - 18, 68, 36, 54);
  g.fillStyle = OC_L; g.fillRect(cx - 40, 138, 80, 8);
  // 券门
  const R = W * 0.27, sp = H * 0.52;
  const arch = (r, col, lw) => { g.strokeStyle = col; g.lineWidth = lw; g.beginPath(); g.moveTo(cx - r, H); g.lineTo(cx - r, sp); g.arc(cx, sp, r, Math.PI, 0); g.lineTo(cx + r, H); g.stroke(); };
  arch(R + 30, OC_D, 10); arch(R + 19, OC_L, 12); arch(R + 7, OC_D, 8);
  g.fillStyle = OC_D; for (let i = 0; i <= 12; i++) { const a = Math.PI + i * Math.PI / 12; g.beginPath(); g.arc(cx + Math.cos(a) * (R + 19), sp + Math.sin(a) * (R + 19), 4, 0, 7); g.fill(); }   // 券脸上的一圈花饰
  g.fillStyle = kind === 'open' ? '#15110e' : OC_D; g.beginPath(); g.moveTo(cx - R, H); g.lineTo(cx - R, sp); g.arc(cx, sp, R, Math.PI, 0); g.lineTo(cx + R, H); g.fill();
  if (kind !== 'open') {
    g.fillStyle = OC; g.beginPath(); g.arc(cx, sp, R - 8, Math.PI, 0); g.fill();           // 券心板
    g.fillStyle = OC_L; g.fillRect(cx - R, sp, 2 * R, 12);                                  // 门额
    const dw = R - 6, top = sp + 16;
    const leaf = x => { g.fillStyle = '#8f7556'; g.fillRect(x, top, dw, H - top - 8); g.strokeStyle = OC_D; g.lineWidth = 3; g.strokeRect(x + 5, top + 5, dw - 10, H - top - 18); g.fillStyle = OC_D; for (let y = top + 34; y < H - 30; y += 40) for (let k = 0; k < 3; k++) { g.beginPath(); g.arc(x + 18 + k * (dw - 36) / 2, y, 5, 0, 7); g.fill(); } };
    leaf(cx - R + 4);
    if (kind === 'half') {
      g.fillStyle = '#17120e'; g.fillRect(cx + 2, top, dw * 0.5, H - top - 8);
      g.fillStyle = '#8f7556'; g.fillRect(cx + 2 + dw * 0.5, top, dw * 0.5, H - top - 8);
      g.fillStyle = OC_D; const x = cx + 26; g.save(); g.translate(3, 3); g.beginPath(); g.arc(x, top + 60, 15, 0, 7); g.ellipse(x - 2, top + 150, 17, 72, 0, 0, 7); g.fill(); g.restore();
      g.fillStyle = OC_L; g.beginPath(); g.arc(x, top + 60, 15, 0, 7); g.fill(); g.beginPath(); g.ellipse(x - 2, top + 150, 17, 72, 0, 0, 7); g.fill(); g.beginPath(); g.ellipse(x - 2, top + 42, 17, 10, 0, 0, 7); g.fill();
    } else leaf(cx + 2);
  }
});
// 塔心室明代壁画（示意）
const muralTex = () => canvasTex(1024, 256, (g, W, H) => {
  const r = rng(77); g.fillStyle = '#b9a785'; g.fillRect(0, 0, W, H);
  for (let i = 0; i < 8; i++) {
    const x = (i + 0.5) * W / 8;
    g.fillStyle = 'rgba(200,150,60,0.6)'; g.beginPath(); g.arc(x, 90, 46, 0, 7); g.fill();
    g.fillStyle = ['#8e3a2a', '#3e6a58', '#4a5a7a'][i % 3]; g.beginPath(); g.ellipse(x, 160, 34, 70, 0, 0, 7); g.fill();
    g.fillStyle = '#e2c9a3'; g.beginPath(); g.arc(x, 84, 18, 0, 7); g.fill();
  }
  for (let i = 0; i < 900; i++) { g.fillStyle = `rgba(80,70,60,${r() * 0.25})`; g.fillRect(r() * W, r() * H, 2 + r() * 14, 1 + r() * 4); } // 剥落、游人题记
});

function mats(M) {
  const std = o => { const m = new THREE.MeshStandardMaterial(o); M._all && M._all.push(m); return m; };
  const K = {};
  const brick = T.brickTexture([124, 119, 112]);
  K.brick = std({ map: brick.map, bumpMap: brick.bump, bumpScale: 1.2, roughness: 0.95 });           // 最下面的素砖台：青灰
  const body = T.brickTexture([170, 142, 106]);
  K.body = std({ map: body.map, bumpMap: body.bump, bumpScale: 1.2, roughness: 0.95 }); K.body.userData.tile = true;   // 塔身：土黄
  const carve = T.brickTexture([118, 102, 86]);
  K.carve = std({ map: carve.map, bumpMap: carve.bump, bumpScale: 1.0, roughness: 0.95 }); K.carve.userData.tile = true; // 斗拱、密檐间的矮墙：深褐
  const tile = T.tileTexture([74, 68, 62]);
  K.tile = std({ map: tile.map, bumpMap: tile.bump, bumpScale: 2, roughness: 0.8, side: THREE.DoubleSide });
  K.under = std({ color: '#51463c', roughness: 0.95 });
  K.dg = std({ color: '#7a6652', roughness: 0.95 });        // 砖雕斗拱
  K.tierWall = std({ color: '#665848', roughness: 0.95 });  // 密檐之间的矮墙
  K.col = std({ color: '#a88c68', roughness: 0.95 });       // 角柱
  K.brick.userData.tile = true; K.tile.userData.tile = true;
  const band = (tex) => { tex.wrapS = THREE.RepeatWrapping; tex.repeat.set(8, 1); return std({ map: tex, roughness: 0.92 }); };
  K.beast = band(beastTex()); K.lotusDown = band(lotusTex(false)); K.lotusUp = band(lotusTex(true)); K.music = band(musicTex());
  K.window = std({ map: windowTex(), roughness: 0.9 });
  K.door = std({ map: archDoorTex('closed'), roughness: 0.9 });
  K.doorHalf = std({ map: archDoorTex('half'), roughness: 0.9 });
  K.realDoor = std({ map: archDoorTex('open'), roughness: 0.9 });
  for (const m of [K.window, K.door, K.doorHalf, K.realDoor]) { m.polygonOffset = true; m.polygonOffsetFactor = -2; m.polygonOffsetUnits = -4; }
  K.mural = std({ map: muralTex(), roughness: 0.9, side: THREE.BackSide });
  K.iron = std({ color: '#3a3836', roughness: 0.5, metalness: 0.65 });
  K.ironRust = std({ color: '#5a4434', roughness: 0.6, metalness: 0.4 });
  K.bronze = std({ color: '#5f6a4c', roughness: 0.45, metalness: 0.6 });
  K.figure = std({ color: '#7a6c5e', roughness: 0.95 });
  return K;
}

// 八角棱柱/棱台（UV 按米计，砖、瓦贴图不被拉伸）
function oct(rBot, rTop, h, y0, mat, open = false) {
  const geo = new THREE.CylinderGeometry(rTop, rBot, h, 8, 1, open);
  if (mat.userData.tile) { const uv = geo.attributes.uv, per = 16 * Math.max(rBot, rTop) * Math.sin(OCT); for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * per / 2, uv.getY(i) * h / 2); }
  const m = new THREE.Mesh(geo, mat); m.rotation.y = OCT; m.position.y = y0 + h / 2; return m;
}

// 八角屋檐：叠涩（几层外挑的砖）+ 斜坡瓦面 + 八个翘角 + 风铃
function eave(g, K, M, rBody, rOut, y, corbel, slope, bells, rTop = rBody * 0.97) {
  let r = rBody;
  for (let i = 0; i < corbel; i++) { const rr = rBody + (rOut - rBody) * 0.55 * (i + 1) / corbel; g.add(oct(rr, rr, 0.13, y + i * 0.13, K.under)); r = rr; }
  const yt = y + corbel * 0.13;
  g.add(oct(rOut, rOut, 0.12, yt, K.under));                                   // 檐口
  g.add(oct(rOut + 0.05, rTop, slope, yt + 0.12, K.tile, true));                // 瓦面
  for (let k = 0; k < 8; k++) {
    const a = (k + 0.5) * Math.PI / 4, cx = Math.sin(a) * rOut, cz = Math.cos(a) * rOut;  // 角在两面之间
    const ridge = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.1, Math.hypot(rOut - rTop, slope) + 0.2, 6), K.under);
    const mid = new THREE.Vector3(Math.sin(a) * (rOut + rTop) / 2, yt + 0.12 + slope / 2 + 0.06, Math.cos(a) * (rOut + rTop) / 2);
    ridge.position.copy(mid); ridge.lookAt(new THREE.Vector3(Math.sin(a) * rTop, yt + 0.12 + slope + 0.06, Math.cos(a) * rTop)); ridge.rotateX(Math.PI / 2); g.add(ridge);
    const tip = new THREE.Mesh(new THREE.ConeGeometry(0.08, 0.3, 6), K.under); tip.position.set(cx * 1.02, yt + 0.16, cz * 1.02); tip.rotation.set(Math.cos(a) * 1.2, 0, -Math.sin(a) * 1.2);   // 檐角只微微起翘（照片）
    g.add(tip);
    if (bells) {
      const b = new THREE.Group();
      b.add(at(new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.25, 4), K.bronze), 0, -0.12, 0));
      b.add(at(new THREE.Mesh(new THREE.ConeGeometry(0.09, 0.2, 8, 1, true), K.bronze), 0, -0.32, 0));
      b.add(at(new THREE.Mesh(new THREE.BoxGeometry(0.01, 0.16, 0.08), K.bronze), 0, -0.5, 0)); // 风摆
      b.position.set(cx * 1.0, yt, cz * 1.0); g.add(b);
    }
  }
  return yt + 0.12 + slope;
}


// 沿八角形一圈的砖雕斗拱：8 个转角（45° 斜拱）+ 8 个补间，每朵朝外出跳
function octBrackets(R, y, sc, mat) {
  const g = new THREE.Group();
  const parts = [ // [出跳, 高, 长(径向), 宽(切向), 厚]
    [0, 0.1, 0.34, 0.34, 0.2], [0.25, 0.27, 0.9, 0.14, 0.15], [0, 0.27, 0.14, 0.95, 0.15],
    [0.45, 0.44, 1.2, 0.14, 0.15], [0.5, 0.44, 0.14, 1.2, 0.15], [0.62, 0.6, 1.35, 0.14, 0.15], [0.62, 0.6, 0.14, 1.4, 0.15]];
  for (let k = 0; k < 16; k++) {
    const corner = k % 2 === 0, a = corner ? (k / 2 + 0.5) * Math.PI / 4 : ((k - 1) / 2 + 1) * Math.PI / 4;
    const r = corner ? R : R * Math.cos(OCT);
    const set = new THREE.Group();
    for (const [n, h, ln, lt, th] of parts) set.add(box(lt * sc, th * sc, ln * sc, mat, 0, h * sc, n * sc));
    set.position.set(Math.sin(a) * r, y, Math.cos(a) * r); set.rotation.y = a; g.add(set);
  }
  return g;
}

// 简化的殿（已毁的寺院建筑用）
function hall(o, M) {
  const g = new THREE.Group(); const yb = o.base;
  const MW = { ...M, column: M.wood, caihua0: M.wood, caihua1: M.beamRaw, band: M.beamRaw, tile: M.tileGrey, ridge: M.ridgeGrey, eaveEdge: M.eaveGrey };
  g.add(box(2 * o.hx + 1.4, yb, 2 * o.hz + 1.4, M.stone, 0, yb / 2, 0));
  // 台基高过一步，就在开门的开间前后砌踏步（步行时能走上去）
  if (yb > 0.45) {
    const bw = 2 * o.hx / o.bx, n = Math.ceil(yb / 0.3), mid = Math.floor(o.bx / 2);
    const fr = o.doors ? o.doors[0] : (o.solid && !o.solid({ ang: 0, i: mid }) ? [mid] : []), bk = o.doors ? o.doors[1] : [];
    for (const [list, sg] of [[fr, 1], [bk, -1]]) for (const i of list) for (let k = 0; k < n; k++)
      g.add(box(bw * 0.8, yb * (n - k) / n, 0.32, M.stone, -o.hx + (i + 0.5) * bw, yb * (n - k) / n / 2, sg * (o.hz + 0.7 + 0.16 + k * 0.32)));
  }
  g.add(columnsRect(o.hx, o.hz, o.bx, o.bz, yb, o.colH, 0.22, MW));
  { const w = wallsRect(o.hx, o.hz, o.bx, o.bz, yb + 0.1, o.colH - 0.6, MW, { solidSides: o.solid }); const mid = Math.floor(o.bx / 2); openBays(w, o.hx, o.hz, o.bx, yb + 0.1, o.colH - 0.7, M.gateDoor, o.solid({ ang: 0, i: mid }) ? [] : [mid], []); g.add(w); }   // 正中一间的门敞开
  g.add(beamRect(o.hx, o.hz, o.bx, o.bz, yb + o.colH - 0.42, 0.42, 0.26, MW));
  const y0 = yb + o.colH;
  if (o.xieshan) {
    g.add(eaveRing({ WoX: o.hx + 1.4, WoZ: o.hz + 1.4, WiX: o.hx - 0.6, WiZ: o.hz - 0.9, yo: y0 + 0.3, yi: y0 + 1.1, flare: 0.45, lift: 0.5 }, MW));
    g.add(gableRoof({ half: o.hx - 0.7, w: o.hz - 0.5, y0: y0 + 1.05, y1: y0 + 2.6, axis: 'x' }, MW));
  } else g.add(gableRoof({ half: o.hx + 0.3, w: o.hz + 1.3, y0: y0 + 0.15, y1: y0 + 0.15 + (o.hz + 1.3) * 0.55, axis: 'x', thick: 0.2 }, MW));
  return g;
}

function build(M, K = mats(M)) {   // K 可以从外面传进来（导出 GLB 时要知道哪个材质叫什么）
  const layers = [];
  const Lay = (name, desc, fn) => { const g = new THREE.Group(); g.name = name; fn(g); layers.push({ group: g, name, desc }); };

  Lay('圆觉寺院落（已毁）', '圆觉寺俗称「小寺」（永安寺是「大寺」）。这组寺院照乾隆《浑源州志》（1763）的木刻图「圆觉寺」复原：前面并排三座小门楼，塔立在院子正中，两侧各一排长长的配殿紧贴着塔，塔后是带前廊的正殿；寺的西边另有一个带围墙的跨院，院里一座大殿。先是直奉战争时军队进驻、大肆破坏，1930 年代末日军又把殿宇、山门全部拆毁，只剩砖塔。殿堂的尺寸是按图估的。', g => {
    const wall = (x0, z0, x1, z1, h = 3.2) => { const l = Math.hypot(x1 - x0, z1 - z0), ang = Math.atan2(x1 - x0, z1 - z0); g.add(at(box(0.7, h, l, M.wall), (x0 + x1) / 2, h / 2, (z0 + z1) / 2, ang)); g.add(at(box(1.1, 0.3, l + 0.3, M.ridgeGrey), (x0 + x1) / 2, h + 0.15, (z0 + z1) / 2, ang)); };
    const MW = { ...M, tile: M.tileGrey, ridge: M.ridgeGrey, eaveEdge: M.eaveGrey };
    // 尺度按木刻图量：塔高约 31 米 ≈ 图上 670 像素 → 主院宽约 48 米；配殿离塔约 8 米，正殿宽约 22 米
    const XW = 24, ZF = 27, ZB = -32;                 // 主院东西半宽、南墙、北墙
    g.add(box(2 * XW, 0.12, ZF - ZB, M.paving, 0, 0.06, (ZF + ZB) / 2));
    g.add(box(20, 0.12, 34, M.paving, -XW - 10, 0.06, -15));
    const tr = new THREE.Shape(); tr.moveTo(-14, 0); tr.lineTo(14, 0); tr.lineTo(17, 4.5); tr.lineTo(-17, 4.5); tr.lineTo(-14, 0);
    const tg = new THREE.ExtrudeGeometry(tr, { depth: 0.4, bevelEnabled: false }); tg.rotateX(Math.PI / 2); tg.translate(0, 0.4, ZF + 0.1); g.add(new THREE.Mesh(tg, M.stone));
    g.add(box(3.2, 0.06, ZF - 7, M.path, 0, 0.13, (ZF + 7) / 2));            // 山门到塔的甬道
    g.add(box(3.2, 0.06, 9, M.path, 0, 0.13, -11.5));                        // 塔到正殿
    // 主院院墙：北、东、西；西墙中段开小门通西跨院
    wall(XW, ZF, XW, ZB); wall(-XW, ZB, XW, ZB); wall(-XW, ZF, -XW, -14); wall(-XW, -17.5, -XW, ZB);
    const sgate = (x, z, ry) => { const sg = new THREE.Group(); sg.add(wallWithHoles(3.4, 3.4, 1.6, [{ x: 0, w: 1.5, h: 2.4 }], M.brick, T.boxUV)); { const dp = doorPair(1.5, 2.4, M.gateDoor, 1.35, 0.1); dp.position.z = 0.5; sg.add(dp); } sg.add(gableRoof({ half: 1.9, w: 1.3, y0: 3.4, y1: 4.4, axis: 'x' }, MW)); g.add(at(sg, x, 0, z, ry)); };
    sgate(-XW, -15.75, -Math.PI / 2);
    // 南面：三座门楼 + 连墙
    const gates = [[-9, 4.4, 0.95], [0, 5.4, 1.1], [9, 4.4, 0.95]];
    const edges = [-XW]; for (const [x, w] of gates) edges.push(x - w / 2, x + w / 2); edges.push(XW);
    for (let i = 0; i < edges.length; i += 2) wall(edges[i], ZF, edges[i + 1], ZF, 2.8);
    for (const [x, w, s2] of gates) {
      const gh = new THREE.Group(), H = 4.0 * s2, d = 2.6;
      const sh = new THREE.Shape(); sh.moveTo(-w / 2, 0); sh.lineTo(w / 2, 0); sh.lineTo(w / 2, H); sh.lineTo(-w / 2, H); sh.lineTo(-w / 2, 0);
      const hole = new THREE.Path(), aw = w * 0.24, sp = H * 0.48; hole.moveTo(-aw, 0); hole.lineTo(-aw, sp); hole.absarc(0, sp, aw, Math.PI, 0, true); hole.lineTo(aw, 0); hole.lineTo(-aw, 0); sh.holes.push(hole);
      const geo = new THREE.ExtrudeGeometry(sh, { depth: d, bevelEnabled: false }); geo.translate(0, 0, -d / 2); geo.computeVertexNormals(); T.boxUV(geo, 2); gh.add(new THREE.Mesh(geo, M.brick));
      { const dp = doorPair(2 * aw, sp + aw * 0.8, M.gateDoor, 1.35, 0.12); dp.position.z = 0.4; gh.add(dp); }   // 门扇向寺里推开
      gh.add(box(w * 0.45, 0.4, 0.08, M.plaqueBlank, 0, H * 0.86, d / 2 + 0.05));
      gh.add(eaveRing({ WoX: w / 2 + 1.0, WoZ: d / 2 + 0.9, WiX: w / 2 - 0.5, WiZ: 0.5, yo: H + 0.1, yi: H + 0.8, flare: 0.45, lift: 0.55 }, MW));
      gh.add(gableRoof({ half: w / 2 - 0.55, w: 0.55, y0: H + 0.75, y1: H + 1.7, axis: 'x' }, MW));
      g.add(at(gh, x, 0.4, ZF));
    }
    // 东西配殿：两排长殿，前檐一排廊柱，面朝院心，与塔之间留出宽阔的院子
    for (const sx of [-1, 1]) {
      const pd = hall({ hx: 17, hz: 3.0, bx: 9, bz: 2, base: 0.7, colH: 3.8, solid: e => e.ang !== 0 }, M);
      pd.children[2].scale.z = 0.767; pd.children[2].position.z = -0.7;          // 前墙退进去，前檐柱外留出廊子
      g.add(at(pd, sx * 19.5, 0, 3.0, sx > 0 ? -Math.PI / 2 : Math.PI / 2));
    }
    // 正殿：五开间，前出廊，歇山顶，前有踏步
    const zd = -23.5; const main = hall({ hx: 11, hz: 4.2, bx: 5, bz: 2, base: 1.2, colH: 4.8, xieshan: true, solid: e => !(e.ang === 0 && e.i >= 1 && e.i <= 3) }, M);
    main.add(columnsRect(11, 5.6, 5, 1, 1.2, 4.8, 0.22, { ...M, column: M.wood })); g.add(at(main, 0, 0, zd));
    for (let i = 0; i < 5; i++) g.add(box(5, 1.2 * (5 - i) / 5, 0.4, M.stone, 0, 0.6 * (5 - i) / 5, zd + 6.5 + i * 0.4));
    // 西跨院：在主院西北，独立院墙，南墙开门，院里一座坐北朝南的大殿
    const XW2 = -XW - 20;
    wall(XW2, 2, XW2, ZB); wall(XW2, ZB, -XW, ZB); wall(XW2, 2, -XW - 11.8, 2); wall(-XW - 8.2, 2, -XW, 2);
    sgate(-XW - 10, 2, 0);
    g.add(at(hall({ hx: 7.5, hz: 3.8, bx: 5, bz: 2, base: 1.0, colH: 4.4, xieshan: true, solid: e => !(e.ang === 0 && e.i >= 1 && e.i <= 3) }, M), -XW - 10, 0, -22));
    g.add(box(2.4, 0.06, 15, M.path, -XW - 10, 0.13, -9));
  });

  Lay('素砖台与第一道束腰（狮子兽面）', '塔最下面是一圈一人多高的青灰色素砖台，微微往里收。台上是须弥座的第一道「束腰」：每一面正中雕一个兽面，两边各卧一头狮子，上下用几层砖一层层挑出来（叫「叠涩」），最上面压一圈莲瓣。', g => {
    g.add(oct(6.2, 6.2, 0.2, 0, K.brick));
    g.add(oct(6.1, 5.9, 1.3, 0.2, K.brick));
    let y = 1.5; for (const r of [5.75, 5.6]) { g.add(oct(r, r, 0.12, y, K.carve)); y += 0.12; }
    g.add(oct(5.4, 5.4, 0.78, y, K.beast)); y += 0.78;
    g.add(oct(5.5, 5.85, 0.3, y, K.lotusUp)); y += 0.3;
    g.add(oct(5.95, 5.95, 0.18, y, K.carve)); y += 0.18;                       // → 3.0
    const sec = new THREE.Mesh(new THREE.PlaneGeometry(12.4, y), M.section); at(sec, -0.02, y / 2, 0, Math.PI / 2); sec.name = 'section'; sec.visible = false; g.add(sec);
  });

  const Y2 = 3.0;
  Lay('第二道束腰（乐伎舞伎）', '再往上是第二道束腰：每一面开三个「壸门」（花瓣形的小龛），龛里各雕一位乐伎或舞伎，八面合起来有几十位——有的甩长袖跳舞，有的抱琵琶、敲羯鼓、吹横笛，能认出编钟、排箫、古琴、檀板、腰鼓等十几种乐器，是研究北方民族歌舞的好材料。壸门之间立着雕花的小柱，转角的柱子雕成金刚力士，用肩膀扛着上面的平座。', g => {
    let y = Y2;
    for (const r of [5.7, 5.4]) { g.add(oct(r, r, 0.13, y, K.carve)); y += 0.13; }
    g.add(oct(5.05, 5.05, 1.06, y, K.music));
    for (let k = 0; k < 8; k++) { const a = (k + 0.5) * Math.PI / 4, r = 5.08; const f = new THREE.Group();
      f.add(at(new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.22, 0.68, 8), K.figure), 0, 0.34, 0)); f.add(at(new THREE.Mesh(new THREE.SphereGeometry(0.14, 8, 6), K.figure), 0, 0.8, 0));
      for (const s of [-1, 1]) { const arm = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 0.42, 6), K.figure); arm.position.set(s * 0.21, 0.84, 0); arm.rotation.z = s * 0.5; f.add(arm); }
      f.position.set(Math.sin(a) * r, y + 0.03, Math.cos(a) * r); g.add(f); }
    y += 1.06;
    g.add(oct(5.2, 5.3, 0.18, y, K.carve));                                     // → 4.5
  });

  const Y3 = 4.5;
  Lay('平座斗拱', '须弥座顶上用砖做出一圈「平座」，像一圈挑出去的阳台，下面全靠砖雕的斗拱托着。每面正中一朵、转角各一朵，转角处用 45 度斜着伸出的斜拱，这是辽金时代的特色做法。照片上平座顶面是光的，没有栏杆。', g => {
    g.add(oct(4.95, 4.95, 0.7, Y3, K.carve));
    g.add(octBrackets(4.95, Y3, 0.85, K.dg));
    g.add(oct(5.5, 5.6, 0.14, Y3 + 0.66, K.carve));
    g.add(oct(5.6, 5.6, 0.2, Y3 + 0.8, K.body));                               // → 5.5
    g.add(oct(R1 + 0.35, R1 + 0.2, 0.22, YB, K.body));                         // 塔身脚下一圈地栿
  });

  Lay('第一层塔身（门窗）', '塔身第一层最高，有六米多，砖已经风化成土黄色。八面都用砖雕仿木门窗：四个正面是券门——正南是真门，可以走进塔心室；东、西、北三面是假门，北面那扇雕成半开着，门缝里探出一位妇人（「妇人半掩门」）。每座券门上面还有一方带小屋檐的题记龛。四个斜面是破子棂窗，窗上有两个小方孔，窗下嵌一块小方板。转角立着砖砌的圆柱，柱头上架阑额。明代成化五年（1469）知州关宗修塔时，把题记刻在碣上嵌进塔身。', g => {
    const body = oct(R1, R1 * 0.975, H1, YB, K.body, true); g.add(body);
    // 塔心室墙内皮（剖开时看得到）
    const inner = oct(1.8, 1.8, H1, YB, K.under, true); inner.material = K.under.clone(); inner.material.side = THREE.BackSide; g.add(inner);
    const cap = oct(R1, R1, 0.1, YB + H1 - 0.05, K.body); g.add(cap);
    for (let k = 0; k < 8; k++) {                                            // 角柱
      const a = (k + 0.5) * Math.PI / 4, r = R1 - 0.06;
      g.add(cyl(0.24, H1 - 0.5, K.col, Math.sin(a) * r, YB, Math.cos(a) * r, 12));
    }
    g.add(oct(R1 + 0.06, R1 + 0.06, 0.38, YB + H1 - 0.72, K.carve));           // 阑额
    g.add(oct(R1 + 0.2, R1 + 0.2, 0.16, YB + H1 - 0.34, K.carve));             // 普拍枋
    const faceW = 2 * R1 * Math.sin(OCT);
    for (let k = 0; k < 8; k++) {
      const n = faceDir(k), d = apo(R1) * 0.99 + 0.03, card = k % 2 === 0, ry = k * Math.PI / 4;
      const mat = k === 0 ? K.realDoor : k === 4 ? K.doorHalf : card ? K.door : K.window;
      const w = faceW * (card ? 0.7 : 0.8), h = card ? 5.0 : 4.6, yc = YB + 0.25 + h / 2;
      const p = new THREE.Mesh(new THREE.PlaneGeometry(w, h), mat); p.position.set(n.x * d, yc, n.z * d); p.rotation.y = ry; g.add(p);
      const f = new THREE.Group(); f.position.set(n.x * d, YB + 0.25, n.z * d); f.rotation.y = ry; g.add(f);
      if (card) {                                                            // 券脸做成真的凸起，题记龛也是凸出的小屋
        const R = w * 0.27 + w * 0.05, sp = h * (1 - 0.52);
        const hood = new THREE.Mesh(new THREE.TorusGeometry(R, 0.07, 6, 20, Math.PI), K.carve); hood.position.set(0, sp, 0.02); f.add(hood);
        for (const sx of [-1, 1]) f.add(box(0.14, sp, 0.1, K.carve, sx * R, sp / 2, 0.02));
        f.add(box(0.42, 0.62, 0.1, K.carve, 0, h * 0.85, 0.03));
        const rf = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.36, 0.16, 4), K.under); rf.rotation.y = Math.PI / 4; rf.scale.z = 0.4; rf.position.set(0, h * 0.85 + 0.4, 0.06); f.add(rf);
        f.add(box(2 * R + 0.5, 0.14, 0.3, K.carve, 0, -0.03, 0.12));              // 门槛石
      } else {
        const ww = w * 0.68 + 0.3, wy = h * (1 - 0.415);
        for (const sy of [-1, 1]) f.add(box(ww, 0.09, 0.1, K.carve, 0, wy + sy * (h * 0.115 + 0.1), 0.03));
        for (const sx of [-1, 1]) f.add(box(0.09, h * 0.23 + 0.2, 0.1, K.carve, sx * ww / 2, wy, 0.03));
      }
    }
    for (const s of [-1, 1]) { const sec = new THREE.Mesh(new THREE.PlaneGeometry(apo(R1) - 1.7, H1), M.section); at(sec, -0.02, YB + H1 / 2, s * (apo(R1) + 1.7) / 2, Math.PI / 2); sec.name = 'section'; sec.visible = false; g.add(sec); }
  });

  Lay('塔心室与明代壁画', '从南门进去是一间小小的八角形塔心室。原来供的佛像早已毁掉，墙上还残留着明代的壁画，以及历代游人写下的题记。塔心室上面是实心的，二层以上没有楼梯可登。', g => {
    const room = oct(1.75, 1.75, 3.6, YB, K.mural, true); g.add(room);
    g.add(oct(1.75, 0.4, 1.0, YB + 3.6, K.under));
    g.add(oct(1.2, 1.2, 0.5, YB, K.brick));                                    // 佛座（像已毁）
  });

  // 第一层檐以上：八层密檐。檐口半径从 5.65 收到 3.4，越往上收得越快（轮廓微微外鼓）
  const rEave = i => R1 + 1.35 - 2.25 * Math.pow(i / NU, 1.5);
  const rBodyT = i => rEave(i) - (1.05 - 0.03 * i);
  let yTop;
  Lay('第一层斗拱与大檐', '第一层塔身顶上出挑一圈又大又密的砖雕斗拱，一朵挨着一朵，托起最宽大的第一层塔檐。檐角只是微微上翘，角下挂着风铃，风一吹叮当作响。', g => {
    const y0 = YB + H1 - 0.18;
    g.add(octBrackets(R1 + 0.05, y0, 1.2, K.dg));
    g.add(oct(R1 + 1.0, R1 + 1.05, 0.18, y0 + 0.92, K.carve));                  // 撩檐枋
    yTop = eave(g, K, M, R1 + 1.05, rEave(0), y0 + 1.1, 2, 0.55, true, rBodyT(1));
  });

  Lay('二至九层密檐', '第二层往上，塔身一下子变得很矮，一层紧挨一层，檐与檐之间只露出一条窄窄的砖墙，越往上收得越快，塔檐层层叠叠——这就是「密檐塔」。每层都用砖叠出椽子、飞椽，再铺檐瓦。据文字记载，最上面一层塔身稍高，一圈砌着 16 个小小的塔形佛龛。', g => {
    let y = yTop;
    for (let i = 1; i <= NU; i++) {
      const last = i === NU, r = rBodyT(i), hb = last ? 0.95 : 0.42;
      if (last) for (let k = 0; k < 16; k++) {
        const a = k * Math.PI / 8, n = new THREE.Vector3(Math.sin(a), 0, Math.cos(a)), d = (k % 2 ? r : apo(r)) * 0.98 + 0.02;
        const ni = new THREE.Group();
        ni.add(box(0.4, 0.5, 0.14, K.dg, 0, 0.3, 0));
        ni.add(at(new THREE.Mesh(new THREE.PlaneGeometry(0.2, 0.3), K.under.clone()), 0, 0.28, 0.075)); ni.children[1].material.color.set('#241d17');
        ni.add(at(new THREE.Mesh(new THREE.ConeGeometry(0.28, 0.26, 4), K.under), 0, 0.68, 0)); ni.children[2].rotation.y = Math.PI / 4;
        ni.position.set(n.x * d, y + 0.05, n.z * d); ni.rotation.y = a; g.add(ni);
      }
      g.add(oct(r, r * 0.995, hb, y, K.tierWall));
      for (let k = 0; k < 8; k++) { const a = (k + 0.5) * Math.PI / 4; g.add(cyl(0.1, hb, K.tierWall, Math.sin(a) * (r - 0.02), y, Math.cos(a) * (r - 0.02), 8)); }
      y = eave(g, K, M, r, rEave(i), y + hb, 3, 0.5, i % 2 === 1, last ? r * 0.92 : rBodyT(i + 1));
    }
    yTop = y;
  });

  Lay('塔顶与刹座', '最上面一层檐收成一个八角攒尖的塔顶，顶上用砖一层层叠出刹座，托住铁刹。', g => {
    const r = rBodyT(NU) * 0.92;
    g.add(oct(r + 0.05, 0.55, 1.5, yTop - 0.02, K.tile, true));
    for (let k = 0; k < 8; k++) { const a = (k + 0.5) * Math.PI / 4; const ridge = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.09, Math.hypot(r - 0.5, 1.5), 6), K.under); ridge.position.set(Math.sin(a) * (r + 0.55) / 2, yTop + 0.78, Math.cos(a) * (r + 0.55) / 2); ridge.lookAt(new THREE.Vector3(0, yTop + 1.5 + 0.9, 0)); ridge.rotateX(Math.PI / 2); g.add(ridge); }
    yTop += 1.4;
    for (const [rr, h] of [[0.75, 0.22], [0.6, 0.22]]) { g.add(oct(rr, rr, h, yTop, K.carve)); yTop += h; }   // 刹座
  });

  Lay('铁刹', '刹座上是铁铸的塔刹：最下面是仰莲式的「受花」和覆钵，上面托着一只镂空的大铁球（圆光），再往上一根细细的刹杆，穿着宝盖和宝珠，直指天空。', g => {
    let y = yTop;
    const lotus = new THREE.Mesh(new THREE.CylinderGeometry(0.62, 0.34, 0.32, 16), K.iron); lotus.position.y = y + 0.16; g.add(lotus);
    for (let i = 0; i < 10; i++) { const a = i / 10 * Math.PI * 2; const p = new THREE.Mesh(new THREE.SphereGeometry(0.16, 8, 6), K.iron); p.scale.set(0.6, 1, 0.35); p.position.set(Math.cos(a) * 0.56, y + 0.3, Math.sin(a) * 0.56); p.rotation.y = -a; g.add(p); }
    y += 0.32;
    const bowl = new THREE.Mesh(new THREE.SphereGeometry(0.36, 14, 8, 0, Math.PI * 2, 0, Math.PI / 2), K.iron); bowl.position.y = y; g.add(bowl); y += 0.3;
    g.add(cyl(0.05, 3.6, K.iron, 0, y, 0, 8));                                   // 刹杆
    const RS = 0.5; y += 0.2 + RS;                                             // 镂空铁球：几道经圈、纬圈
    for (let i = 0; i < 4; i++) { const m = new THREE.Mesh(new THREE.TorusGeometry(RS, 0.03, 5, 24), K.iron); m.rotation.y = i * Math.PI / 4; m.position.y = y; g.add(m); }
    for (const [dy, rr] of [[0, RS], [0.3, 0.4], [-0.3, 0.4]]) { const m = new THREE.Mesh(new THREE.TorusGeometry(rr, 0.03, 5, 24), K.iron); m.rotation.x = Math.PI / 2; m.position.y = y + dy; g.add(m); }
    g.add(at(new THREE.Mesh(new THREE.SphereGeometry(0.16, 10, 8), K.ironRust), 0, y, 0));
    y += RS + 0.45;
    const um = new THREE.Mesh(new THREE.ConeGeometry(0.34, 0.16, 12, 1, true), K.iron); um.position.y = y; g.add(um);          // 宝盖
    y += 0.45; g.add(box(0.5, 0.03, 0.03, K.iron, 0, y, 0)); g.add(box(0.03, 0.03, 0.5, K.iron, 0, y, 0));                     // 十字横杆
    y += 0.4; for (const rr of [0.1, 0.07]) { const sph = new THREE.Mesh(new THREE.SphereGeometry(rr, 10, 8), K.iron); sph.position.y = y; g.add(sph); y += 0.3; }
    yTop = yTop + 0.62 + 3.6;
  });

  Lay('铁凤凰（候风鸟）', '刹杆顶上立着一只铁铸的凤凰，平时头朝西。它能随风转动，指出风从哪里来，也能引雷。这样的「候风鸟」实物非常少见，被认为是我国保存最古老的风向标之一。（模型里它会慢慢随风转。）', g => {
    const ph = new THREE.Group();
    const body = new THREE.Mesh(new THREE.SphereGeometry(0.22, 12, 8), K.ironRust); body.scale.set(1.7, 0.9, 0.8); ph.add(body);
    const neck = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([new THREE.Vector3(0.3, 0.05, 0), new THREE.Vector3(0.5, 0.3, 0), new THREE.Vector3(0.48, 0.55, 0)]), 12, 0.06, 6), K.ironRust); ph.add(neck);
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.09, 10, 8), K.ironRust); head.position.set(0.52, 0.6, 0); ph.add(head);
    const beak = new THREE.Mesh(new THREE.ConeGeometry(0.035, 0.14, 6), K.ironRust); beak.rotation.z = -Math.PI / 2; beak.position.set(0.66, 0.6, 0); ph.add(beak);
    const crest = new THREE.Mesh(new THREE.ConeGeometry(0.03, 0.18, 5), K.ironRust); crest.position.set(0.48, 0.74, 0); crest.rotation.z = 0.5; ph.add(crest);
    for (const s of [-1, 1]) { const sh = new THREE.Shape(); sh.moveTo(0, 0); sh.quadraticCurveTo(-0.2, 0.25, -0.55, 0.32); sh.quadraticCurveTo(-0.3, 0.1, -0.35, 0.0); sh.lineTo(0, 0); const w = new THREE.Mesh(new THREE.ShapeGeometry(sh), K.ironRust); w.material.side = THREE.DoubleSide; w.position.set(0.1, 0.05, s * 0.12); w.rotation.x = s * 0.5; ph.add(w); }
    for (let i = 0; i < 3; i++) { const sh = new THREE.Shape(); sh.moveTo(0, 0); sh.quadraticCurveTo(-0.5, 0.05 + i * 0.08, -1.0, 0.25 + i * 0.12); sh.lineTo(-0.95, 0.15 + i * 0.12); sh.quadraticCurveTo(-0.45, -0.02 + i * 0.05, 0, -0.06); const tl = new THREE.Mesh(new THREE.ShapeGeometry(sh), K.ironRust); tl.position.set(-0.3, 0, (i - 1) * 0.05); ph.add(tl); }
    for (const s of [-1, 1]) ph.add(at(new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 0.22, 4), K.ironRust), s * 0.03, -0.25, 0));
    // 头朝西（-x）：凤凰模型头朝 +x，转 180°
    const pivot = new THREE.Group(); pivot.add(ph); ph.rotation.y = Math.PI; ph.position.y = 0.35; pivot.position.y = yTop;
    const t0 = performance.now();
    body.onBeforeRender = () => { const t = (performance.now() - t0) / 1000; pivot.rotation.y = 0.5 * Math.sin(t * 0.21) + 0.25 * Math.sin(t * 0.53); };
    g.add(pivot);
  });

  layers.forEach(l => l.group.traverse(o => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } }));
  return { layers, height: yTop + 1 };
}

export default {
  mats: mats,                 // 这座建筑自己的材质（加载 GLB 时按名字换回来）
  walkStart: [0, 0, 33],              // 步行游览的出发点（本地坐标）
  id: 'yuanjuesita',
  name: '圆觉寺塔',
  era: '金正隆三年（1158）建（或更早）；寺毁于 1930 年代末，塔现存，全国重点文物保护单位',
  rotY: 0,
  footprint: [-46, -34, 26, 33],   // 寺院实际占地（本地坐标 x0, z0, x1, z1），民居要让开
  aliases: ['yuanjuesi'],       // 寺院也做在这个模型里，名录里的「圆觉寺」同样算已重建
  cutAxis: 'x',                 // 沿南北中线剖开，看塔心室
  build,
  cam: { near: [-26, 40, 74], targetY: 6, explode: [-56, 56, 104], explodeTargetY: 28 },
  nightLights: { r: 14, h: 20 },
  // 夜景灯串：每层塔檐檐口 [外接圆半径, 高度]（本地坐标，和上面 build 的算法一致）
  nightRings() {
    const rEave = i => R1 + 1.35 - 2.25 * Math.pow(i / NU, 1.5), out = [];
    let yt = YB + H1 - 0.18 + 1.1 + 2 * 0.13; out.push([rEave(0), yt]); let y = yt + 0.12 + 0.55;
    for (let i = 1; i <= NU; i++) { const hb = i === NU ? 0.95 : 0.42; yt = y + hb + 3 * 0.13; out.push([rEave(i), yt]); y = yt + 0.12 + 0.5; }
    return out;
  },
  shadowR: 60,
};
