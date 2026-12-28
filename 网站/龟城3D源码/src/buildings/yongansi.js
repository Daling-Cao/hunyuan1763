import * as THREE from 'three';
import * as T from '../textures.js';
import { gableRoof, dougongBand } from '../roof.js';
import { box, columnsRect, beamRect, wallsRect, wallWithHoles, doorPair, openBays } from '../parts.js';

import { buildHall, hallMats, PB, HALL_TOP } from './yongan-hall.js';
import { photo } from './yongan-photo.js';

// 永安寺（俗称「大寺」）—— 鼓楼北巷，坐北朝南
// 2026-12-27 大殿整座重做（见 yongan-hall.js），壁画、大字、匾联、彩画、脊饰改用实物照片贴图（见 yongan-photo.js）。
// 依据：
//   维基共享资源 Category:Yong'an Temple (Hunyuan) 的实物照片（Patrick20242023，2024，CC BY-SA 4.0）；
//   恒山风景名胜区管理中心《永安寺殿宇外壁大字探究及其他》（大字尺寸、款识）；中国文物网「浑源永安寺」（斗栱、梁架做法）；
//   宿白《浑源古建筑调查简报》；维基百科「永安寺 (浑源)」；澎湃新闻·浑源县文旅局图文（2024）；新浪博客「自驾秋游晋北（四十）」（山门）
// 估算之处：没有测绘图，大殿以「莊」字实高 3.76 米作标尺从照片推算；天王殿、配殿、朵殿按照片和常制估算；
//   铁佛殿、元碑、经幢今已不存，为示意。山门对联为草书，直接贴照片，不强作释文。
// 本地坐标：+z 朝南（寺门方向），-z 朝北；大殿中心在 z = ZH。

const ZH = -21;                       // 大殿中心
const HX = 12, HZ = 7.5;              // 大殿柱网半宽

const at = (o, x = 0, y = 0, z = 0, ry = 0) => { o.position.set(x, y, z); o.rotation.y = ry; return o; };
const plane = (w, h, m) => new THREE.Mesh(new THREE.PlaneGeometry(w, h), m);

function canvasTex(w, h, draw, opt = {}) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  if (opt.repeat) { t.wrapS = t.wrapT = THREE.RepeatWrapping; }
  return t;
}
const FONT = '"KaiTi","STKaiti","Noto Serif CJK SC","SimSun","Songti SC",serif';
const rng = seed => { let s = seed; return () => ((s = s * 16807 % 2147483647) - 1) / 2147483646; };

// 墙上的大字：透明底，深灰色，边缘斑驳（剔地凸字、年久风化）
// 墙上的大字要用同一种字体。电脑上的楷体常常缺繁体字（嚴、嘯、龍……），缺的字浏览器会悄悄换成宋体，
// 结果一面墙上两种字体。这里挑出第一种「这几个字全都有」的字体，所有大字统一用它。
const WALL_CHARS = '莊嚴虎嘯龍吟法相忠孝節義';   // 全城墙上的大字用同一种字体（文庙的「忠孝節義」也算在内）
let _wallFont = null;
function wallFont() {
  if (_wallFont) return _wallFont;
  const c = document.createElement('canvas'); c.width = c.height = 48; const g = c.getContext('2d', { willReadFrequently: true });
  const draw = (font, ch) => { g.clearRect(0, 0, 48, 48); g.font = `40px ${font}`; g.textBaseline = 'top'; g.fillText(ch, 4, 2); return g.getImageData(0, 0, 48, 48).data.join(); };
  const has = (f, ch) => draw(`"${f}", serif`, ch) !== draw('serif', ch) || draw(`"${f}", sans-serif`, ch) !== draw('sans-serif', ch);
  for (const f of ['DFKai-SB', 'BiauKai', 'Kaiti TC', 'KaiTi', 'STKaiti', 'Noto Serif CJK TC', 'Noto Serif CJK SC', 'Songti TC', 'SimSun', 'Microsoft YaHei'])
    if ([...WALL_CHARS].every(ch => has(f, ch))) return (_wallFont = `"${f}", serif`);
  return (_wallFont = 'serif');
}
const charTex = (ch, sign) => canvasTex(512, 512, (g, W, H) => {
  g.fillStyle = 'rgba(52,50,48,0.92)'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = `900 430px ${wallFont()}`;
  g.shadowColor = 'rgba(40,38,36,0.9)'; g.shadowBlur = 6; g.fillText(ch, W / 2, H / 2 + 14); g.shadowBlur = 0;
  const r = rng(ch.charCodeAt(0)); g.globalCompositeOperation = 'destination-out';
  for (let i = 0; i < 900; i++) { g.fillStyle = `rgba(0,0,0,${0.15 + r() * 0.5})`; g.fillRect(r() * W, r() * H, 2 + r() * 6, 1 + r() * 3); }
  g.globalCompositeOperation = 'source-over';
  if (sign) { g.fillStyle = 'rgba(52,50,48,0.8)'; g.font = `28px ${FONT}`; [...sign].forEach((c, i) => g.fillText(c, sign.side > 0 ? W - 22 : 22, 70 + i * 32)); }
});

// 竖匾：蓝地金字，右行「傳法正」、左行「宗之殿」，两边小字题记
const vPlaqueTex = (right, left, notes = true) => canvasTex(512, 680, (g, W, H) => {
  g.fillStyle = '#1f3f93'; g.fillRect(0, 0, W, H);
  const gr = g.createRadialGradient(W / 2, H / 2, 50, W / 2, H / 2, 420); gr.addColorStop(0, 'rgba(255,255,255,0.06)'); gr.addColorStop(1, 'rgba(0,0,0,0.25)'); g.fillStyle = gr; g.fillRect(0, 0, W, H);
  g.fillStyle = '#efc24a'; g.strokeStyle = '#8a5d14'; g.lineWidth = 4; g.textAlign = 'center'; g.textBaseline = 'middle';
  const n = Math.max(right.length, left.length), fs = Math.min(150, 560 / n);
  g.font = `bold ${fs}px ${FONT}`;
  const ys = i => n <= 2 ? H / 2 + (i - (n - 1) / 2) * 230 : 100 + i * (H - 200) / (n - 1);
  const xr = left ? W * 0.66 : W / 2;   // 只有一行字的匾（如「天王殿」）居中
  [...right].forEach((c, i) => { const y = ys(i); g.strokeText(c, xr, y); g.fillText(c, xr, y); });
  [...left].forEach((c, i) => { const y = ys(i); g.strokeText(c, W * 0.34, y); g.fillText(c, W * 0.34, y); });
  if (notes) { g.font = `18px ${FONT}`; g.fillStyle = '#e8d9a8'; for (const x of [W - 34, 34, 60]) for (let i = 0; i < 26; i++) g.fillText('·', x, 40 + i * 23); }
});

// 对联：黑底金字竖条；「□」处留空（被遮挡、看不清）；cursive=true 时只画示意笔画
const coupletTex = (text, cursive = false) => canvasTex(96, 840, (g, W, H) => {
  g.fillStyle = '#121214'; g.fillRect(0, 0, W, H);
  g.strokeStyle = '#3a3a3e'; g.lineWidth = 3; g.strokeRect(4, 4, W - 8, H - 8);
  g.fillStyle = '#e2b955'; g.textAlign = 'center'; g.textBaseline = 'middle';
  const n = text.length, step = (H - 60) / n, fs = Math.min(70, step * 0.9);
  if (cursive) {
    const r = rng(text.length * 97); g.strokeStyle = '#e2b955'; g.lineWidth = 6; g.lineCap = 'round';
    for (let i = 0; i < n; i++) { const y = 30 + step * (i + 0.5); g.beginPath(); g.moveTo(W / 2 - 18 + r() * 8, y - 18); for (let k = 0; k < 4; k++) g.quadraticCurveTo(W / 2 + (r() - 0.5) * 50, y + (r() - 0.5) * 30, W / 2 + (r() - 0.5) * 36, y - 16 + k * 11); g.stroke(); }
    return;
  }
  g.font = `bold ${fs}px ${FONT}`;
  [...text].forEach((c, i) => { if (c !== '□') g.fillText(c, W / 2, 30 + step * (i + 0.5)); });
});

// 木板门（钉满门钉）
const doorTex = () => canvasTex(256, 256, (g, W, H) => {
  g.fillStyle = '#6b4a32'; g.fillRect(0, 0, W, H);
  g.fillStyle = 'rgba(40,25,15,0.5)'; for (let x = 0; x < W; x += 32) g.fillRect(x, 0, 2, H);
  g.fillStyle = '#2b1d14'; g.fillRect(W / 2 - 2, 0, 4, H);
  for (let y = 22; y < H; y += 26) for (let x = 18; x < W; x += 26) { if (Math.abs(x - W / 2) < 10) continue; g.fillStyle = '#3a2a1c'; g.beginPath(); g.arc(x, y, 5, 0, 7); g.fill(); g.fillStyle = '#8a6a44'; g.beginPath(); g.arc(x - 1, y - 1, 2, 0, 7); g.fill(); }
  g.fillStyle = '#b08a3a'; for (const s of [-1, 1]) { g.beginPath(); g.arc(W / 2 + s * 22, H * 0.52, 10, 0, 7); g.fill(); }
});

// 隔扇（棂条格子）
const latticeTex = () => canvasTex(128, 256, (g, W, H) => {
  g.fillStyle = '#4a4038'; g.fillRect(0, 0, W, H);
  g.fillStyle = '#1d1a17'; for (let y = 14; y < H * 0.62; y += 12) for (let x = 14; x < W - 14; x += 12) g.fillRect(x, y, 8, 8);
  g.fillStyle = '#3c342d'; g.fillRect(10, H * 0.68, W - 20, H * 0.26);
  g.strokeStyle = '#2a241f'; g.lineWidth = 4; g.strokeRect(4, 4, W - 8, H - 8); g.strokeRect(10, H * 0.68, W - 20, H * 0.26);
}, { repeat: true });

function makeLocalMats(M) {
  const std = o => { const m = new THREE.MeshStandardMaterial(o); M._all && M._all.push(m); return m; };
  const yel = T.tileTexture([226, 150, 50]), blu = T.tileTexture([40, 132, 140]);
  const L = {};
  L.tileY = std({ map: yel.map, bumpMap: yel.bump, bumpScale: 3, roughness: 0.32, metalness: 0.08, side: THREE.DoubleSide });
  L.tileB = std({ map: blu.map, bumpMap: blu.bump, bumpScale: 3, roughness: 0.34, metalness: 0.06, side: THREE.DoubleSide });
  L.turq = std({ color: '#3fb3b5', roughness: 0.3, metalness: 0.05, side: THREE.DoubleSide });
  L.ridgeB = std({ color: '#2f8f8c', roughness: 0.35, metalness: 0.05 });
  L.ridgeY = std({ color: '#d9a03a', roughness: 0.35, metalness: 0.15 });
  L.ridgeG = std({ color: '#3f8a4c', roughness: 0.4 });
  // 旧木色（不施油饰）
  L.wood = std({ color: '#5d5248', roughness: 0.9 });
  L.woodDark = std({ color: '#463d36', roughness: 0.92 });
  L.woodCol = std({ color: '#544a42', roughness: 0.88 });
  L.lattice = std({ map: latticeTex(), roughness: 0.85, side: THREE.DoubleSide });
  L.door = std({ map: doorTex(), roughness: 0.7 });
  L.plaqueGate = photo(std({ color: '#1f2f9a', roughness: 0.45 }), 'gate_plaque');
  L.plaqueTW = std({ map: vPlaqueTex('天王殿', '', false), roughness: 0.45 });
  L.frame = std({ color: '#9b6a45', roughness: 0.6 });
  L.cpl = {
    gateR: photo(std({ color: '#121214', roughness: 0.5 }), 'gate_cpl_r'),
    gateL: photo(std({ color: '#121214', roughness: 0.5 }), 'gate_cpl_l'),
  };
  L.cpl.twR = std({ map: coupletTex('□□□□□□□□□□□', true), roughness: 0.5 }); L.cpl.twL = std({ map: coupletTex('□□□□□□□□□□□□', true), roughness: 0.5 });
  L.chars = {};
  for (const c of ['相'])
    L.chars[c] = std({ map: charTex(c, null), transparent: true, alphaTest: 0.08, roughness: 0.9 });
  for (const m of [L.plaqueGate, L.plaqueTW, ...Object.values(L.cpl), ...Object.values(L.chars)]) { m.polygonOffset = true; m.polygonOffsetFactor = -2; m.polygonOffsetUnits = -4; }
  L.dragonW = photo(std({ color: '#2b5a34', roughness: 0.3, metalness: 0.05 }), 'dragon_w', { bump: 1.5 }); L.dragonE = photo(std({ color: '#2b5a34', roughness: 0.3, metalness: 0.05 }), 'dragon_e', { bump: 1.5 });
  for (const m of [L.dragonW, L.dragonE]) Object.assign(m, { polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -6 });
  L.gateDoor = photo(std({ color: '#6b4030', roughness: 0.7 }), 'gate_door', { bump: 1 });
  L.H = hallMats(M);   // 大殿
  L.clay = std({ color: '#b8875a', roughness: 0.8 });
  L.clayRed = std({ color: '#9b3324', roughness: 0.7 });
  L.iron = std({ color: '#3b3a37', roughness: 0.45, metalness: 0.6 });
  L.lion = std({ color: '#5a5754', roughness: 0.95 });
  // 寺内各殿统一用旧木色、灰砖墙、灰瓦
  L.W = { ...M, column: L.woodCol, caihua0: L.wood, caihua1: L.woodDark, band: L.woodDark, window: L.lattice, wall: M.brick };
  L.grey = { ...L.W, tile: M.tileGrey, ridge: M.ridgeGrey, eaveEdge: M.eaveGrey };
  return L;
}

// 斗拱改成旧木色
function weather(im) {
  const c = new THREE.Color();
  for (let i = 0; i < im.count; i++) { const k = 0.8 + ((i * 37) % 17) / 60; c.set('#4f453c').multiplyScalar(k); im.setColorAt(i, c); }
  im.instanceColor.needsUpdate = true; return im;
}

let L_DOOR = null;   // 殿门材质（build 时赋值；别的建筑借用 hall() 时用 o.doorMat 传自己的）
// 一座普通的殿（柱网 + 墙 + 额枋 + 可选斗拱 + 两坡屋顶），正面朝 +z
function hall(o, MM) {
  const g = new THREE.Group(); const yb = o.base;
  g.add(box(2 * o.hx + 1.4, yb, 2 * o.hz + 1.4, MM.stone, 0, yb / 2, 0));
  // 台基高过一步，就在开门的开间前后砌踏步（步行时能走上去）
  if (yb > 0.45) {
    const bw = 2 * o.hx / o.bx, n = Math.ceil(yb / 0.3), mid = Math.floor(o.bx / 2);
    const fr = o.doors ? o.doors[0] : (o.solid && !o.solid({ ang: 0, i: mid }) ? [mid] : []), bk = o.doors ? o.doors[1] : [];
    for (const [list, sg] of [[fr, 1], [bk, -1]]) for (const i of list) for (let k = 0; k < n; k++)
      g.add(box(bw * 0.8, yb * (n - k) / n, 0.32, MM.stone, -o.hx + (i + 0.5) * bw, yb * (n - k) / n / 2, sg * (o.hz + 0.7 + 0.16 + k * 0.32)));
  }
  g.add(columnsRect(o.hx, o.hz, o.bx, o.bz, yb, o.colH, o.r ?? 0.22, MM));
  if (!o.open) { const w = wallsRect(o.hx, o.hz, o.bx, o.bz, yb + 0.1, o.colH - 0.6, MM, { solidSides: o.solid }); if (o.doors) openBays(w, o.hx, o.hz, o.bx, yb + 0.1, o.colH - 0.7, o.doorMat || L_DOOR, o.doors[0], o.doors[1]); g.add(w); }
  g.add(beamRect(o.hx, o.hz, o.bx, o.bz, yb + o.colH - 0.42, 0.42, 0.26, MM));
  let y0 = yb + o.colH;
  if (o.dg) { const d = dougongBand({ hx: o.hx, hz: o.hz, perX: o.bx, perZ: o.bz, y: y0 + 0.05, s: o.dg }, MM); g.add(o.paint ? d : weather(d)); y0 += o.dg * 0.8; }   // paint：保留彩画颜色（文庙）
  const w = o.hz + (o.over ?? 1.3);
  const rf = gableRoof({ half: o.hx + 0.3, w, y0: y0 + 0.15, y1: y0 + 0.15 + (o.rise ?? w * 0.55), axis: 'x', thick: 0.2 }, o.roofM || MM);
  if (o.juan) rf.children.splice(-3, 3); // 卷棚：没有正脊和鸱吻
  g.add(rf);
  return g;
}

// 泥塑人像（简化）
// 垂带：台阶两侧的斜石条。台阶宽 w、总高 h、总进深 run，最上一步的前沿在 z = 0，向 +z 往下走
function chuidai(w, h, run, mat) {
  const g = new THREE.Group(), len = Math.hypot(h, run), ang = Math.atan2(h, run);
  for (const sx of [-1, 1]) { const b = box(0.38, 0.3, len + 0.2, mat, sx * (w / 2 + 0.19), h / 2 + 0.06, run / 2); b.rotation.x = ang; g.add(b); }
  return g;
}

function figure(h, robe, L) {
  const g = new THREE.Group();
  const body = new THREE.Mesh(new THREE.CylinderGeometry(h * 0.13, h * 0.2, h * 0.62, 12), robe); body.position.y = h * 0.31; g.add(body);
  const chest = new THREE.Mesh(new THREE.SphereGeometry(h * 0.15, 12, 10), robe); chest.position.y = h * 0.66; chest.scale.set(1.2, 0.9, 0.9); g.add(chest);
  const head = new THREE.Mesh(new THREE.SphereGeometry(h * 0.09, 12, 10), L.clay); head.position.y = h * 0.84; g.add(head);
  return g;
}

// 石狮（蹲坐）
function lion(L, M) {
  const g = new THREE.Group();
  g.add(box(1.0, 0.7, 1.3, M.stoneDark, 0, 0.35, 0));
  const body = new THREE.Mesh(new THREE.SphereGeometry(0.45, 14, 10), L.lion); body.scale.set(0.9, 1.25, 1.05); body.position.set(0, 1.15, -0.1); g.add(body);
  const mane = new THREE.Mesh(new THREE.SphereGeometry(0.42, 14, 10), L.lion); mane.position.set(0, 1.75, 0.08); g.add(mane);
  const face = new THREE.Mesh(new THREE.SphereGeometry(0.26, 12, 8), L.lion); face.scale.set(1, 0.85, 0.8); face.position.set(0, 1.72, 0.42); g.add(face);
  for (const s of [-1, 1]) g.add(box(0.2, 0.6, 0.22, L.lion, s * 0.22, 1.0, 0.38));
  return g;
}

// 竖匾：木雕框 + 云头 + 金饰，略向前倾
function hangPlaque(mat, L, M, w, h) {
  const g = new THREE.Group();
  const board = plane(w, h, mat); board.position.z = 0.06; g.add(board);
  const f = 0.13 * w;
  for (const [bw, bh, x, y] of [[w + 2 * f, f, 0, h / 2 + f / 2], [w + 2 * f, f * 0.9, 0, -h / 2 - f * 0.45], [f, h, -w / 2 - f / 2, 0], [f, h, w / 2 + f / 2, 0]]) g.add(box(bw, bh, 0.12, L.frame, x, y, 0.02));
  for (const s of [-1, 1]) for (let i = 0; i < 5; i++) g.add(box(f * 0.45, h * 0.12, 0.05, M.gold, s * (w / 2 + f / 2), -h * 0.35 + i * h * 0.18, 0.1)); // 两侧金龙（示意）
  // 云头帽
  const sh = new THREE.Shape(); const cw = w / 2 + f * 2.6, ch = f * 1.4;
  sh.moveTo(-cw, 0); sh.quadraticCurveTo(-cw - f * 0.6, ch * 0.5, -cw + f * 0.2, ch); sh.lineTo(cw - f * 0.2, ch); sh.quadraticCurveTo(cw + f * 0.6, ch * 0.5, cw, 0); sh.lineTo(-cw, 0);
  const cap = new THREE.Mesh(new THREE.ExtrudeGeometry(sh, { depth: 0.1, bevelEnabled: false }), L.frame); cap.position.set(0, h / 2 + f * 0.9, -0.03); g.add(cap);
  const pearl = new THREE.Mesh(new THREE.SphereGeometry(f * 0.35, 12, 8), M.gold); pearl.position.set(0, h / 2 + f * 1.55, 0.1); g.add(pearl);
  for (const s of [-1, 1]) { const fl = box(w * 0.32, f * 0.25, 0.04, M.gold, s * w * 0.2, h / 2 + f * 1.55, 0.1); fl.rotation.z = s * 0.15; g.add(fl); }
  for (const s of [-1, 1]) g.add(box(f * 0.8, f * 1.6, 0.1, L.frame, s * (w / 2 + f * 0.4), -h / 2 - f * 1.5, 0.02)); // 下垂的匾脚
  g.rotation.x = -0.1;
  return g;
}

function build(M, L = makeLocalMats(M)) {   // L 可以从外面传进来（导出 GLB 时要知道哪个材质叫什么）
  const MW = L.W; L_DOOR = L.door;
  const layers = [];
  const Lay = (name, desc, fn) => { const g = new THREE.Group(); g.name = name; fn(g); layers.push({ group: g, name, desc }); };

  Lay('院落与院墙', '永安寺坐北朝南，南北约 80 米、东西约 50 米，围成前、中、后三进院子。一条石铺甬道从山门笔直通到大殿，所有殿堂都排在这条中轴线上，左右对称。', g => {
    g.add(box(48, 0.14, 82, M.paving, 0, 0.07, -1));
    g.add(box(3.6, 0.06, 76, M.path, 0, 0.17, 1));
    const wall = (x0, z0, x1, z1) => { const l = Math.hypot(x1 - x0, z1 - z0), ang = Math.atan2(x1 - x0, z1 - z0);
      const w = at(box(0.8, 3.6, l, M.brick), (x0 + x1) / 2, 1.8, (z0 + z1) / 2, ang); const c = at(box(1.3, 0.35, l + 0.4, M.ridgeGrey), (x0 + x1) / 2, 3.75, (z0 + z1) / 2, ang); g.add(w, c); };
    wall(-24, 39.6, -24, -42); wall(24, 39.6, 24, -42); wall(-24, -42, 24, -42);
    wall(-24, 16, -8.4, 16); wall(8.4, 16, 24, 16);             // 前院与中院之间（中间是天王殿）
    wall(-24, -32.5, -1.8, -32.5); wall(1.8, -32.5, 24, -32.5); // 中院与后院之间
  });

  Lay('山门（永安禪寺）', '山门是一座灰砖墙的门殿，开三道门。中门上挂蓝底金字竖匾「永安禪寺」，两旁一副黑底金字草书对联，两翼墙上各嵌一方二龙戏珠琉璃壁；匾、对联、龙壁都用实物照片贴上。门前蹲着一对石狮。屋顶铺黄琉璃瓦、绿琉璃剪边，正脊中央立一座琉璃小楼阁。门里原有哼、哈二将塑像，早已不在。', g => {
    const s = new THREE.Group(); const hx = 8.6, hz = 3.4, b = 0.9, H = 4.0;
    s.add(box(2 * hx + 1.6, b, 2 * hz + 2.2, M.stone, 0, b / 2, 0.3));
    for (const x of [-5.6, 0, 5.6]) for (let i = 0; i < 4; i++) s.add(box(x ? 3 : 4.4, b * (4 - i) / 4, 0.4, M.stone, x, b * (4 - i) / 8, hz + 1.4 + 0.2 + i * 0.4));
    // 前后墙真的开门洞，三道门都敞开，门扇向里推开
    const doors = [[0, 2.4, 2.8], [-5.6, 2.0, 2.5], [5.6, 2.0, 2.5]];
    const fw = wallWithHoles(2 * hx, H, 0.8, doors.map(([x, w, h]) => ({ x, w, h })), M.brick, T.boxUV); fw.position.set(0, b, hz - 0.4); s.add(fw);
    const bw = wallWithHoles(2 * hx, H, 0.8, [{ x: 0, w: 2.4, h: 2.8 }], M.brick, T.boxUV); bw.position.set(0, b, -hz + 0.4); s.add(bw);
    for (const sx of [-1, 1]) s.add(box(0.8, H, 2 * hz - 1.6, M.brick, sx * (hx - 0.4), b + H / 2, 0));
    s.add(box(2 * hx - 1.6, 0.3, 2 * hz - 1.6, L.woodDark, 0, b + H - 0.15, 0));       // 天花
    for (const [x, dw, dh] of doors) {
      for (const sx of [-1, 1]) s.add(box(0.22, dh + 0.25, 0.14, L.wood, x + sx * (dw / 2 + 0.11), b + (dh + 0.25) / 2, hz + 0.07)); // 门框
      s.add(box(dw + 0.66, 0.25, 0.14, L.wood, x, b + dh + 0.12, hz + 0.07));
      const dp = doorPair(dw, dh, L.gateDoor, 1.35, 0.12); dp.position.set(x, b, hz - 0.85); s.add(dp);
    }
    { const dp = doorPair(2.4, 2.8, L.door, 1.35, 0.12); dp.position.set(0, b, -hz + 0.85); dp.rotation.y = Math.PI; s.add(dp); }
    s.add(box(2 * hx + 0.4, 0.45, 2 * hz + 0.4, L.woodDark, 0, b + H + 0.22, 0));
    s.add(weather(dougongBand({ hx, hz, perX: 8, perZ: 3, y: b + H + 0.45, s: 0.42 }, MW)));
    const yr = b + H + 0.85;
    s.add(gableRoof({ half: hx + 0.5, w: hz + 1.4, y0: yr, y1: yr + 2.1, axis: 'x', thick: 0.22 }, { ...MW, tile: L.tileY, eaveEdge: L.ridgeG, ridge: L.ridgeG }));
    // 正脊上的琉璃小楼阁
    const tw = new THREE.Group(); tw.add(box(1.4, 0.7, 0.6, L.ridgeY, 0, 0.35, 0)); tw.add(box(1.0, 0.5, 0.5, L.ridgeG, 0, 0.95, 0)); tw.add(box(1.2, 0.12, 0.6, L.ridgeY, 0, 1.25, 0)); tw.add(box(0.5, 0.4, 0.4, L.ridgeY, 0, 1.5, 0));
    s.add(at(tw, 0, yr + 2.4, 0));
    s.add(at(hangPlaque(L.plaqueGate, L, M, 1.2, 1.4), 0, b + 3.75, hz + 0.3));
    for (const [x, m] of [[1.55, L.cpl.gateR], [-1.55, L.cpl.gateL]]) s.add(at(plane(0.32, 2.4, m), x, b + 1.6, hz + 0.03));
    for (const sx of [-1, 1]) { const f = figure(3.0, L.clayRed, L); at(f, sx * 3.0, b, -0.5); f.rotation.y = -sx * 0.6; s.add(f); }
    for (const sx of [-1, 1]) s.add(at(lion(L, M), sx * 3.9, b, hz + 0.9));
    // 两翼墙：琉璃团龙壁 + 拱门，墙头小琉璃顶
    for (const sx of [-1, 1]) {
      const x0 = hx, x1 = 24, xm = sx * (x0 + x1) / 2, len = x1 - x0, wh = 3.6;
      const ax = sx * (x0 + 1.7);
      const ww = wallWithHoles(len, wh, 0.9, [{ x: ax - xm, w: 1.8, h: 3.3, arch: true }], M.brick, T.boxUV); ww.position.set(xm, 0, hz - 0.2); s.add(ww);
      const dp = doorPair(1.8, 2.4, L.door, 1.35, 0.1); dp.position.set(ax, 0, hz - 0.5); s.add(dp);   // 拱门敞开
      s.add(box(len, 0.35, 1.1, L.woodDark, xm, wh + 0.15, hz - 0.2));
      const wr = gableRoof({ half: len / 2, w: 0.9, y0: wh + 0.3, y1: wh + 0.95, axis: 'x', thick: 0.12 }, { ...MW, tile: L.tileY, eaveEdge: L.ridgeG, ridge: L.ridgeG });
      s.add(at(wr, xm, 0, hz - 0.2));
      s.add(box(3.86, 2.56, 0.08, L.ridgeY, sx * (x0 + 5.6), 2.1, hz + 0.28), at(plane(3.8, 2.5, sx < 0 ? L.dragonW : L.dragonE), sx * (x0 + 5.6), 2.1, hz + 0.335));
    }
    g.add(at(s, 0, 0, 36.2));
  });

  Lay('护法天王殿', '进山门，第一座殿是护法天王殿。照片上它面阔三间，正面三间都装着棂花隔扇门，木头没有上漆，是灰褐的旧木色；明间檐下挂蓝底金字竖匾「天王殿」，两根檐柱上挂一副黑底金字对联（字没认出来，只画示意）。殿前一道带垂带的石台阶，台阶旁立着全国重点文物保护单位的石碑。殿后墙上原来写着「法相」两个大字，如今只剩一个「相」字。', g => {
    const hx = 7.8, hz = 4.5, yb = 1.1, colH = 4.8, bw = 2 * hx / 3;
    const s = hall({ hx, hz, bx: 3, bz: 3, base: yb, colH, dg: 0.55, r: 0.26, solid: e => e.ang !== 0 && !(Math.abs(e.ang - Math.PI) < 1e-6 && (e.i === 0 || e.i === 2)), doors: [[1], [0, 2]], roofM: L.grey }, MW);
    for (const [c, x] of [['法', -0.0], ['相', 0.0]]) if (c === '相') s.add(at(plane(2.6, 2.6, L.chars[c]), x, yb + 2.7, -hz - 0.18, Math.PI));
    s.add(at(hangPlaque(L.plaqueTW, L, M, 0.95, 1.5), 0, yb + colH - 0.55, hz + 0.45));
    for (const [sx, m] of [[1, L.cpl.twR], [-1, L.cpl.twL]]) s.add(at(plane(0.34, 2.9, m), sx * bw / 2, yb + 2.3, hz + 0.29));
    s.add(at(chuidai(bw * 0.8, yb, 0.32 * Math.ceil(yb / 0.3), M.stone), 0, 0, hz + 0.7 + 0.16));
    // 文保碑
    const st = new THREE.Group(); st.add(box(1.7, 0.35, 0.6, M.stone, 0, 0.17, 0)); st.add(box(1.4, 1.0, 0.22, M.stoneDark, 0, 0.85, 0)); s.add(at(st, 5.6, 0, hz + 3.2));
    g.add(at(s, 0, 0, 16));
  });

  Lay('三间戏台', '天王殿背后伸出一座三开间的卷棚小戏台，台口朝北，正对大殿——戏是唱给佛看的。办水陆法会、庙会的时候，全城人都挤到中院里来。', g => {
    const s = hall({ hx: 4.8, hz: 2.4, bx: 3, bz: 1, base: 1.4, colH: 3.4, open: true, juan: true, over: 1.0, rise: 1.3, roofM: L.grey }, MW);
    s.add(box(9.6, 3.4, 0.3, M.brick, 0, 1.4 + 1.7, -2.3));
    g.add(at(s, 0, 0, 9.0, Math.PI));
  });

  Lay('东西配殿', '中院东西两边各有一排配殿，面朝院子。它们和山门、天王殿一样，都是明清时候盖的。', g => {
    for (const sx of [-1, 1]) g.add(at(hall({ hx: 7, hz: 3.2, bx: 5, bz: 2, base: 0.7, colH: 3.9, solid: e => e.ang !== 0, roofM: L.grey }, MW), sx * 19.2, 0, -1, sx > 0 ? -Math.PI / 2 : Math.PI / 2));
  });

  Lay('东西朵殿', '大殿两侧各贴着一座小殿，叫「朵殿」，像大殿的两只耳朵。', g => {
    for (const sx of [-1, 1]) g.add(at(hall({ hx: 3.2, hz: 4.2, bx: 3, bz: 3, base: 0.9, colH: 3.8, solid: e => !(e.ang === 0 && e.i === 1), roofM: L.grey }, MW), sx * 19.8, 0, ZH - 1));
  });

  Lay('后院与铁佛殿（已毁）', '乾隆《浑源州志》记载，大殿后面还有一进后院，最北端是铁佛殿。后院和铁佛殿早已不存，这里按常见形制示意。', g => {
    const s = hall({ hx: 6, hz: 3.4, bx: 3, bz: 2, base: 0.9, colH: 4.2, dg: 0.45, solid: e => !(e.ang === 0 && e.i === 1), roofM: L.grey }, MW);
    const fo = new THREE.Group();
    fo.add(box(1.8, 0.8, 1.4, M.stone, 0, 0.4, 0));
    const body = new THREE.Mesh(new THREE.SphereGeometry(0.75, 14, 10), L.iron); body.scale.set(1.1, 1.0, 0.8); body.position.y = 1.4; fo.add(body);
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.32, 12, 10), L.iron); head.position.y = 2.35; fo.add(head);
    s.add(at(fo, 0, 0.9, -0.8));
    g.add(at(s, 0, 0, -37.4));
  });

  const z0 = ZH + HZ + 2.3, z1 = z0 + 7;   // 月台南北范围
  Lay('大月台与台阶', '大殿前面是一座几乎和大殿一样宽的大月台，灰砖包边、石板铺面，正中一道宽台阶。月台两边原来立着一座元代石碑（驮碑的是一只石龟）和一座元代石经幢，都在文革中被毁，这里按记载补出。', g => {
    g.add(box(2 * HX + 5, PB - 0.2, z1 - z0, M.brick, 0, (PB - 0.2) / 2, (z0 + z1) / 2));
    g.add(box(2 * HX + 5.2, 0.14, z1 - z0 + 0.2, M.stone, 0, PB - 0.2, (z0 + z1) / 2));
    for (let i = 0; i < 7; i++) g.add(box(5.0, (PB - 0.2) * (7 - i) / 7, 0.4, M.stone, 0, (PB - 0.2) * (7 - i) / 14, z1 + 0.2 + i * 0.4));
    g.add(at(chuidai(5.0, PB - 0.2, 2.8, M.stone), 0, 0, z1));   // 照片：台阶两侧是宽宽的斜石条（垂带）
    const sec = at(plane(z1 - z0, PB - 0.2, M.section), -0.02, (PB - 0.2) / 2, (z0 + z1) / 2, Math.PI / 2); sec.name = 'section'; sec.visible = false; g.add(sec);
    const tb = new THREE.Group();
    const shell = new THREE.Mesh(new THREE.SphereGeometry(1, 16, 10), M.stoneDark); shell.scale.set(0.9, 0.45, 1.5); shell.position.y = 0.35; tb.add(shell);
    const hd = new THREE.Mesh(new THREE.SphereGeometry(0.32, 12, 8), M.stoneDark); hd.position.set(0, 0.45, 1.6); tb.add(hd);
    tb.add(box(1.3, 2.8, 0.36, M.stone, 0, 2.1, 0));
    const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.66, 0.66, 0.4, 16, 1, false, 0, Math.PI), M.stone); cap.rotation.z = Math.PI / 2; cap.rotation.y = Math.PI / 2; cap.position.y = 3.5; tb.add(cap);
    g.add(at(tb, -13.2, PB - 0.13, z1 - 2.2));
    const jc = new THREE.Group(); let y = 0;
    for (const [r, h] of [[1.0, 0.4], [0.8, 0.35], [0.42, 2.6], [0.75, 0.3], [0.5, 0.6], [0.6, 0.25], [0.34, 0.6], [0.18, 0.5]]) { const m = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.92, r, h, 8), M.stone); m.position.y = y + h / 2; jc.add(m); y += h; }
    g.add(at(jc, 13.2, PB - 0.13, z1 - 2.2));
  });

  buildHall(Lay, L.H, M, ZH);

  layers.forEach(l => l.group.traverse(o => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } }));
  return { layers, height: HALL_TOP + 5 };
}

export default {
  mats: makeLocalMats,                 // 这座建筑自己的材质（加载 GLB 时按名字换回来）
  walkStart: [0, 0, 47],              // 步行游览的出发点（本地坐标）
  id: 'yongansi',
  name: '永安寺',
  era: '金代始建；元初重建，大殿 1315 年；现存，全国重点文物保护单位',
  rotY: 0,
  cutAxis: 'x',                 // 沿南北中轴线剖开，能看到大殿里的壁画和藻井
  build,
  cam: { near: [64, 62, 104], targetY: 0, explode: [92, 100, 126], explodeTargetY: 24 },
  nightLights: { r: 26, h: 10 },
  shadowR: 60,
  plaza: [62, 104],
  footprint: [-31, -52, 31, 52],
};

// 这些小工具别的建筑也用（文庙 wenmiao.js）
export { at, plane, canvasTex, FONT, rng, charTex, vPlaqueTex, coupletTex, hall, chuidai, lion, hangPlaque };
