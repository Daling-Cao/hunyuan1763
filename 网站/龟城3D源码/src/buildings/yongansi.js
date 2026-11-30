import * as THREE from 'three';
import * as T from '../textures.js';
import { eaveRing, gableRoof, dougongBand, surface } from '../roof.js';
import { box, cyl, columnsRect, beamRect, wallsRect, wallWithHoles, doorPair, openBays } from '../parts.js';

// 永安寺（俗称「大寺」）—— 鼓楼北巷，坐北朝南
// 依据：
//   宿白《浑源古建筑调查简报》；维基百科「永安寺 (浑源)」及条目配图（大殿正面、匾额、转角铺作、「龍吟」墙、殿内藻井）；
//   澎湃新闻·浑源县文旅局图文（2024）；网易号游记（2024，屋面琉璃颜色、正背立面开门）；新浪博客「自驾秋游晋北（四十）」（山门）
// 现状（照片）：
//   · 大殿：木作不施油饰，呈灰褐旧木色；梢间实墙为土黄砖墙，西「嚴」东「莊」两个深色大字（凸起剔地，月溪和尚立、太原龙山段士达书）；
//     明间、次间装隔扇门；明间两柱挂黑底金字对联；檐下正中悬蓝底金字竖匾「傳法正宗之殿」，木雕框、金色云龙雕饰；
//     前坡橙黄琉璃、孔雀蓝瓦当剪边，正脊垂脊蓝绿色堆花，两端龙形鸱吻，正中高宝刹；斗拱硕大；前有通宽大月台，正中台阶。
//   · 殿内：绿地彩画梁，大梁上一排「天宫楼阁」小斗拱和栏杆，其上两个八角藻井，井心画龙。
//   · 山门：灰砖墙开三门，中门上悬蓝底竖匾「永安禪寺」，两旁黑底金字对联（草书，未能辨认），门前一对石狮；
//     两翼墙各有一方琉璃团龙壁、一座拱门；屋面黄琉璃绿剪边，正脊中央立琉璃小楼阁。
// 估算之处：天王殿、配殿、朵殿尺寸按照片和常制估算；铁佛殿、元碑、经幢今已不存，为示意；壁画画面是示意。
//   大殿对联有几个字被红布条挡住，暂以「□」留空。
// 本地坐标：+z 朝南（寺门方向），-z 朝北；大殿中心在 z = ZH。

const ZH = -21;                       // 大殿中心
const HX = 12, HZ = 7.5;              // 大殿柱网半宽（面阔约 24 米、进深约 15 米）
const PB = 1.5, CH = 5.0;             // 台基高、檐柱高（照片比例）
const DG = 1.15;                      // 斗拱尺度
const YO = PB + CH + 1.55;            // 檐口高
const WOX = HX + 3.0, WOZ = HZ + 3.0; // 出檐
const WIX = WOX - WOZ + 1.6;          // 正脊半长（庑殿「推山」）
const YR = YO + 4.6;                  // 正脊高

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

// 土黄砖墙
const ochreWallTex = () => canvasTex(512, 512, (g, W, H) => {
  const r = rng(11); g.fillStyle = '#c8b38a'; g.fillRect(0, 0, W, H);
  for (let y = 0; y < H; y += 16) for (let x = (y / 16) % 2 ? -16 : 0; x < W; x += 32) {
    const k = 0.92 + r() * 0.12; g.fillStyle = `rgb(${200 * k},${181 * k},${140 * k})`; g.fillRect(x + 1, y + 1, 30, 14);
  }
  g.fillStyle = 'rgba(120,100,70,0.12)'; for (let i = 0; i < 40; i++) { g.beginPath(); g.ellipse(r() * W, r() * H, 20 + r() * 60, 10 + r() * 40, 0, 0, 7); g.fill(); }
}, { repeat: true });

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

// 琉璃团龙壁
const dragonPanelTex = () => canvasTex(512, 320, (g, W, H) => {
  g.fillStyle = '#c99b2e'; g.fillRect(0, 0, W, H);
  g.fillStyle = '#2b6a52'; g.fillRect(16, 16, W - 32, H - 32);
  const r = rng(5); for (let i = 0; i < 60; i++) { g.fillStyle = `rgba(${40 + r() * 40},${120 + r() * 60},${110 + r() * 60},0.6)`; g.beginPath(); g.arc(16 + r() * (W - 32), 16 + r() * (H - 32), 6 + r() * 16, 0, 7); g.fill(); }
  g.strokeStyle = '#e0b33c'; g.lineWidth = 16; g.lineCap = 'round'; g.beginPath();
  for (let t = 0; t <= 1; t += 0.02) { const a = t * Math.PI * 3.2, rr = 30 + 85 * t; const x = W / 2 + Math.cos(a) * rr * 1.25, y = H / 2 + Math.sin(a) * rr * 0.75; t ? g.lineTo(x, y) : g.moveTo(x, y); } g.stroke();
  g.fillStyle = '#f0c850'; g.beginPath(); g.arc(W / 2, H / 2, 26, 0, 7); g.fill();
  g.fillStyle = '#d24a2a'; g.beginPath(); g.arc(W / 2, H / 2, 12, 0, 7); g.fill();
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

// 殿内天花：绿地方格，格心莲花
const ceilTex = () => canvasTex(512, 512, (g, W, H) => {
  g.fillStyle = '#2f4a38'; g.fillRect(0, 0, W, H);
  const n = 4, c = W / n;
  for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) {
    const x = i * c, y = j * c; g.fillStyle = '#3d5e46'; g.fillRect(x + 6, y + 6, c - 12, c - 12);
    g.fillStyle = '#7a2a22'; g.beginPath(); g.arc(x + c / 2, y + c / 2, c * 0.36, 0, 7); g.fill();
    for (let k = 0; k < 8; k++) { const a = k * Math.PI / 4; g.fillStyle = k % 2 ? '#e8c1a8' : '#d98a7a'; g.beginPath(); g.ellipse(x + c / 2 + Math.cos(a) * c * 0.2, y + c / 2 + Math.sin(a) * c * 0.2, c * 0.12, c * 0.06, a, 0, 7); g.fill(); }
    g.fillStyle = '#e3b84e'; g.beginPath(); g.arc(x + c / 2, y + c / 2, c * 0.07, 0, 7); g.fill();
  }
  g.strokeStyle = '#b8892f'; g.lineWidth = 5; for (let i = 0; i <= n; i++) { g.beginPath(); g.moveTo(i * c, 0); g.lineTo(i * c, H); g.moveTo(0, i * c); g.lineTo(W, i * c); g.stroke(); }
}, { repeat: true });

// 藻井井心：蓝地团龙
const dragonDiscTex = seed => canvasTex(512, 512, (g, W, H) => {
  g.fillStyle = '#2a3f5e'; g.fillRect(0, 0, W, H);
  g.fillStyle = '#3d6a54'; g.beginPath(); g.arc(W / 2, H / 2, 240, 0, 7); g.fill();
  g.fillStyle = '#25427a'; g.beginPath(); g.arc(W / 2, H / 2, 200, 0, 7); g.fill();
  const r = rng(seed); g.strokeStyle = '#d8a23a'; g.lineWidth = 18; g.lineCap = 'round'; g.beginPath();
  for (let t = 0; t <= 1; t += 0.02) { const a = t * Math.PI * 3 + r(), rr = 30 + 140 * t; const x = W / 2 + Math.cos(a) * rr, y = H / 2 + Math.sin(a) * rr; t ? g.lineTo(x, y) : g.moveTo(x, y); } g.stroke();
  g.fillStyle = '#c5432e'; g.beginPath(); g.arc(W / 2, H / 2, 28, 0, 7); g.fill();
  g.fillStyle = 'rgba(230,200,120,0.8)'; for (let i = 0; i < 40; i++) { const a = r() * 7, d = 205 + r() * 30; g.beginPath(); g.arc(W / 2 + Math.cos(a) * d, H / 2 + Math.sin(a) * d, 6, 0, 7); g.fill(); }
});

// 绿地彩画梁
const beamPaintTex = () => canvasTex(1024, 128, (g, W, H) => {
  g.fillStyle = '#3c5a44'; g.fillRect(0, 0, W, H);
  const r = rng(3);
  for (let i = 0; i < 70; i++) { g.fillStyle = ['#b2412e', '#d8a85a', '#2d4f7c', '#e6d6b0'][i % 4]; g.beginPath(); g.ellipse(r() * W, 20 + r() * (H - 40), 10 + r() * 14, 6 + r() * 8, r() * 3, 0, 7); g.fill(); }
  g.fillStyle = '#c9a24a'; g.fillRect(0, 0, W, 8); g.fillRect(0, H - 8, W, 8);
  g.fillStyle = '#7a2a22'; g.fillRect(0, 0, 70, H); g.fillRect(W - 70, 0, 70, H);
}, { repeat: true });

// 水陆画（示意）：上中下三层，一队一队的神祇人物举着幡往前走
const muralTex = seed => canvasTex(2048, 512, (g, W, H) => {
  const r = rng(seed);
  const bg = g.createLinearGradient(0, 0, 0, H); bg.addColorStop(0, '#7f9277'); bg.addColorStop(1, '#a8916a'); g.fillStyle = bg; g.fillRect(0, 0, W, H);
  const robes = ['#a3352a', '#2f6b5a', '#e4dcc6', '#2d4f7c', '#c98a2e', '#6b3f6e', '#3b6e8f'];
  for (let row = 0; row < 3; row++) {
    const y0 = row * H / 3 + 14, hh = H / 3 - 28; let x = 16;
    while (x < W - 80) {
      const n = 4 + Math.floor(r() * 6);
      g.fillStyle = '#e2d39c'; g.fillRect(x, y0 + 4, 22, 46); g.fillStyle = '#3a2a1a'; g.fillRect(x + 10, y0 + 50, 2, 40);
      for (let i = 0; i < n; i++) {
        const fx = x + 34 + i * 20 + r() * 5, fy = y0 + 14 + r() * 10, fh = hh - 24;
        g.fillStyle = robes[Math.floor(r() * robes.length)]; g.beginPath(); g.ellipse(fx, fy + fh * 0.62, 10, fh * 0.4, 0, 0, Math.PI * 2); g.fill();
        if (row === 0) { g.strokeStyle = '#e6c25a'; g.lineWidth = 2; g.beginPath(); g.arc(fx, fy + 10, 13, 0, Math.PI * 2); g.stroke(); }
        g.fillStyle = '#ebd2ac'; g.beginPath(); g.arc(fx, fy + 10, 7, 0, Math.PI * 2); g.fill();
        g.fillStyle = '#1d1a18'; g.fillRect(fx - 7, fy, 14, 5);
      }
      x += 34 + n * 20 + 26 + r() * 18;
    }
    if (row < 2) { g.strokeStyle = 'rgba(244,236,214,0.75)'; g.lineWidth = 5; const y = (row + 1) * H / 3; g.beginPath(); for (let x2 = 0; x2 <= W; x2 += 36) { g.moveTo(x2, y); g.arc(x2 + 18, y, 18, Math.PI, 0); } g.stroke(); }
  }
  g.fillStyle = 'rgba(238,204,92,0.85)'; for (let i = 0; i < 700; i++) g.fillRect(r() * W, r() * H, 2.5, 2.5);
});

// 后壁十大明王（示意）
const mingwangTex = () => canvasTex(2048, 512, (g, W, H) => {
  g.fillStyle = '#6f7d63'; g.fillRect(0, 0, W, H);
  const bodies = ['#26396b', '#2f5e4e', '#6b2a2a', '#3b3b5c', '#24525e'];
  for (let i = 0; i < 10; i++) {
    const cx = (i + 0.5) * W / 10;
    const fl = g.createRadialGradient(cx, H * 0.5, 20, cx, H * 0.5, 210); fl.addColorStop(0, '#f2b14a'); fl.addColorStop(0.6, '#c8442a'); fl.addColorStop(1, 'rgba(120,30,20,0)');
    g.fillStyle = fl; g.beginPath(); g.ellipse(cx, H * 0.5, 98, 225, 0, 0, Math.PI * 2); g.fill();
    g.fillStyle = '#6b4a2e'; g.beginPath(); g.ellipse(cx, H * 0.9, 80, 34, 0, 0, Math.PI * 2); g.fill();
    g.strokeStyle = bodies[i % 5]; g.lineWidth = 12; g.lineCap = 'round';
    for (const [a, b] of [[-1, -0.5], [1, -0.5], [-1.3, 0.1], [1.3, 0.1], [-0.9, 0.5], [0.9, 0.5]]) { g.beginPath(); g.moveTo(cx, H * 0.48); g.lineTo(cx + a * 62, H * 0.48 + b * 100); g.stroke(); }
    g.fillStyle = bodies[i % 5]; g.beginPath(); g.ellipse(cx, H * 0.6, 46, 120, 0, 0, Math.PI * 2); g.fill();
    for (const dx of [-26, 0, 26]) { g.beginPath(); g.arc(cx + dx, H * 0.27 - (dx ? 0 : 12), 18, 0, Math.PI * 2); g.fill(); }
    g.fillStyle = 'rgba(240,215,140,0.9)'; g.beginPath(); g.arc(cx - 74, 54, 22, 0, Math.PI * 2); g.fill();
    g.fillStyle = '#c03a2a'; g.beginPath(); g.ellipse(cx - 74, 66, 9, 14, 0, 0, Math.PI * 2); g.fill();
    g.fillStyle = '#ebd2ac'; g.beginPath(); g.arc(cx - 74, 48, 6, 0, Math.PI * 2); g.fill();
  }
  const r = rng(99); g.fillStyle = 'rgba(238,204,92,0.9)'; for (let i = 0; i < 500; i++) g.fillRect(r() * W, r() * H, 2.5, 2.5);
});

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
  L.rafterEnd = std({ color: '#6e6254', roughness: 0.9 });
  const ow = ochreWallTex(); ow.repeat.set(4, 3); L.ochre = std({ map: ow, roughness: 0.95, side: THREE.DoubleSide });
  L.dark = std({ color: '#141210', roughness: 1 });
  L.mural = [1, 2, 3, 4].map(k => std({ map: muralTex(k * 977), roughness: 0.85, side: THREE.DoubleSide }));
  L.mingwang = std({ map: mingwangTex(), roughness: 0.85, side: THREE.DoubleSide });
  L.plaque = std({ map: vPlaqueTex('傳法正', '宗之殿'), roughness: 0.45 });
  L.plaqueGate = std({ map: vPlaqueTex('永安', '禪寺', false), roughness: 0.45 });
  L.plaqueTW = std({ map: vPlaqueTex('天王殿', '', false), roughness: 0.45 });
  L.frame = std({ color: '#9b6a45', roughness: 0.6 });
  L.cpl = {
    hallR: std({ map: coupletTex('永傳法殿堂莊嚴水陸六道四生□衆'), roughness: 0.5 }),
    hallL: std({ map: coupletTex('安淨土佛陀普渡天地三界□□□'), roughness: 0.5 }),
    gateR: std({ map: coupletTex('□□□□□□□□□□□', true), roughness: 0.5 }),
    gateL: std({ map: coupletTex('□□□□□□□□□□□□', true), roughness: 0.5 }),
  };
  L.chars = {};
  for (const [c, s] of [['莊', null], ['嚴', null], ['虎', null], ['嘯', null], ['龍', null], ['吟', null], ['法', null], ['相', null]])
    L.chars[c] = std({ map: charTex(c, s), transparent: true, alphaTest: 0.08, roughness: 0.9 });
  for (const m of [L.plaque, L.plaqueGate, L.plaqueTW, ...Object.values(L.cpl), ...Object.values(L.chars)]) { m.polygonOffset = true; m.polygonOffsetFactor = -2; m.polygonOffsetUnits = -4; }
  L.dragonPanel = std({ map: dragonPanelTex(), roughness: 0.3, metalness: 0.1 });
  L.ceil = std({ map: ceilTex(), roughness: 0.7 });
  const bp = beamPaintTex(); L.beamPaint = std({ map: bp, roughness: 0.7 });
  L.zj = std({ color: '#3a5c44', roughness: 0.6, side: THREE.DoubleSide });
  L.zjRed = std({ color: '#8a2e24', roughness: 0.6, side: THREE.DoubleSide });
  L.disc = [1, 2].map(k => std({ map: dragonDiscTex(k * 31), roughness: 0.6 }));
  L.colRed = std({ color: '#5e2a22', roughness: 0.75 });
  L.clay = std({ color: '#b8875a', roughness: 0.8 });
  L.clayRed = std({ color: '#9b3324', roughness: 0.7 });
  L.iron = std({ color: '#3b3a37', roughness: 0.45, metalness: 0.6 });
  L.lion = std({ color: '#5a5754', roughness: 0.95 });
  // 寺内各殿统一用旧木色、灰砖墙、灰瓦
  L.W = { ...M, column: L.woodCol, caihua0: L.wood, caihua1: L.woodDark, band: L.woodDark, window: L.lattice, wall: M.brick };
  L.grey = { ...L.W, tile: M.tileGrey, ridge: M.ridgeGrey, eaveEdge: M.eaveGrey };
  L.hallWall = { ...L.W, wall: L.ochre };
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

  Lay('山门（永安禪寺）', '山门是一座灰砖墙的门殿，开三道门。中门上挂蓝底金字竖匾「永安禪寺」，两旁一副黑底金字对联（草书，这里只画示意），门前蹲着一对石狮。屋顶铺黄琉璃瓦、绿琉璃剪边，正脊中央立一座琉璃小楼阁。门里原有哼、哈二将塑像，早已不在。', g => {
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
      const dp = doorPair(dw, dh, L.door, 1.35, 0.12); dp.position.set(x, b, hz - 0.85); s.add(dp);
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
      s.add(box(3.6, 2.3, 0.1, L.dragonPanel, sx * (x0 + 5.6), 2.1, hz + 0.3));
      s.add(box(3.9, 2.6, 0.08, L.ridgeY, sx * (x0 + 5.6), 2.1, hz + 0.26));
    }
    g.add(at(s, 0, 0, 36.2));
  });

  Lay('护法天王殿', '进山门，第一座殿是护法天王殿。照片上它面阔三间，正面三间都装着棂花隔扇门，木头没有上漆，是灰褐的旧木色；明间檐下挂蓝底金字竖匾「天王殿」，两根檐柱上挂一副黑底金字对联（字没认出来，只画示意）。殿前一道带垂带的石台阶，台阶旁立着全国重点文物保护单位的石碑。殿后墙上原来写着「法相」两个大字，如今只剩一个「相」字。', g => {
    const hx = 7.8, hz = 4.5, yb = 1.1, colH = 4.8, bw = 2 * hx / 3;
    const s = hall({ hx, hz, bx: 3, bz: 3, base: yb, colH, dg: 0.55, r: 0.26, solid: e => e.ang !== 0 && !(Math.abs(e.ang - Math.PI) < 1e-6 && (e.i === 0 || e.i === 2)), doors: [[1], [0, 2]], roofM: L.grey }, MW);
    for (const [c, x] of [['法', -0.0], ['相', 0.0]]) if (c === '相') s.add(at(plane(2.6, 2.6, L.chars[c]), x, yb + 2.7, -hz - 0.18, Math.PI));
    s.add(at(hangPlaque(L.plaqueTW, L, M, 0.95, 1.5), 0, yb + colH - 0.55, hz + 0.45));
    for (const [sx, m] of [[1, L.cpl.gateR], [-1, L.cpl.gateL]]) s.add(at(plane(0.34, 2.9, m), sx * bw / 2, yb + 2.3, hz + 0.29));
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
    g.add(at(tb, -10.5, PB - 0.13, z0 + 3.5));
    const jc = new THREE.Group(); let y = 0;
    for (const [r, h] of [[1.0, 0.4], [0.8, 0.35], [0.42, 2.6], [0.75, 0.3], [0.5, 0.6], [0.6, 0.25], [0.34, 0.6], [0.18, 0.5]]) { const m = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.92, r, h, 8), M.stone); m.position.y = y + h / 2; jc.add(m); y += h; }
    g.add(at(jc, 10.5, PB - 0.13, z0 + 3.5));
  });

  Lay('大殿台基', '传法正宗殿坐在比月台再高一步的砖石台基上。元延祐二年（1315），是在金代大殿的旧台基上重新盖起来的。', g => {
    g.add(box(2 * HX + 3.4, PB - 0.18, 2 * HZ + 4.6, M.brick, 0, (PB - 0.18) / 2, ZH));   // 砖砌到石板底下为止，顶面不和石板顶面重合
    g.add(box(2 * HX + 3.6, 0.18, 2 * HZ + 4.8, M.stone, 0, PB - 0.09, ZH));
    const sec = at(plane(2 * HZ + 4.6, PB, M.section), -0.02, PB / 2, ZH, Math.PI / 2); sec.name = 'section'; sec.visible = false; g.add(sec);
  });

  Lay('柱网（减柱造）', '大殿面阔五间、进深三间，四周一圈檐柱，都是不施油漆的老木头。殿里只留了后排四根金柱，前排的金柱全去掉了——这叫「减柱造」，是金元时候的做法，好让殿前留出一大片空地做法事。', g => {
    const c = columnsRect(HX, HZ, 5, 3, PB, CH, 0.36, MW); c.position.z = ZH; g.add(c);
    for (const x of [-7.2, -2.4, 2.4, 7.2]) g.add(cyl(0.4, CH + 2.0, L.colRed, x, PB, ZH - 2.5));
    const b = beamRect(HX, HZ, 5, 3, PB + CH - 0.55, 0.55, 0.38, MW); b.position.z = ZH; g.add(b);
    g.add(box(2 * HX + 0.6, 0.3, 0.55, L.woodDark, 0, PB + CH + 0.1, ZH + HZ)); // 普拍枋
  });

  Lay('门窗、匾额、对联与大字', '正面中间三间装灰褐色的隔扇门，正中两扇敞开。两头梢间是土黄砖墙，西边一个「嚴」、东边一个「莊」，每字四米来高，是元代住持月溪和尚请太原龙山段士达写的，笔画剔出凹边，看上去像凸出墙面。明间两根柱子上挂一副黑底金字对联（几个字被红布条挡住，这里留空）。檐下正中悬一块蓝底金字竖匾「傳法正宗之殿」，字是元初名僧雪庵溥光的，匾框雕着金龙（原匾已毁，今天的是照原字补做的）。后墙四个大字「虎嘯龍吟」，是清乾隆年间浑源人张煖写的。', g => {
    const w = wallsRect(HX, HZ, 5, 3, PB + 0.1, CH - 0.6, L.hallWall, { solidSides: e => !(e.ang === 0 && e.i >= 1 && e.i <= 3) }); openBays(w, HX, HZ, 5, PB + 0.1, CH - 0.8, L.door, [2], []); w.position.z = ZH; g.add(w);
    const yc = PB + 0.1 + (CH - 0.6) / 2;
    for (const [c, x] of [['莊', 9.6], ['嚴', -9.6]]) g.add(at(plane(3.9, 3.9, L.chars[c]), x, yc, ZH + HZ + 0.13));   // 墙厚 0.3 米，外皮在柱中线外 0.09 米；字贴在外皮前 4 厘米
    for (const [c, x] of [['虎', -9.6], ['嘯', -4.8], ['龍', 4.8], ['吟', 9.6]]) g.add(at(plane(3.7, 3.7, L.chars[c]), x, yc, ZH - HZ - 0.13, Math.PI));
    g.add(at(plane(2.6, 3.8, L.door), 0, PB + 1.9, ZH - HZ - 0.03, Math.PI));
    for (const [x, m] of [[2.4, L.cpl.hallR], [-2.4, L.cpl.hallL]]) g.add(at(plane(0.42, 3.4, m), x, PB + 0.7 + 1.7, ZH + HZ + 0.38));
    g.add(at(hangPlaque(L.plaque, L, M, 1.25, 1.65), 0, PB + CH + 0.25, ZH + HZ + 1.85));
  });

  Lay('斗拱（五铺作）', '柱头上一圈硕大的斗拱，做法是「五铺作单抄单下昂」：一层华拱、一层斜伸出去的昂，把屋檐托出去三米来远。斗拱的用料和做法都照着金代的规矩，木头没有上彩，是灰褐色的老木色。', g => {
    const d = weather(dougongBand({ hx: HX, hz: HZ, perX: 10, perZ: 6, y: PB + CH + 0.25, s: DG }, MW)); d.position.z = ZH; g.add(d);
    // 栱眼壁（斗拱之间的白灰墙）
    for (const [w2, x, z, ry] of [[2 * HX, 0, HZ, 0], [2 * HX, 0, -HZ, Math.PI], [2 * HZ, HX, 0, Math.PI / 2], [2 * HZ, -HX, 0, -Math.PI / 2]]) g.add(at(plane(w2, 0.75, M.stone), x, PB + CH + 0.65, ZH + z * 0.985, ry));
  });

  Lay('梁架与天宫楼阁', '屋顶下面是一层层的梁和檩条，「进深六椽」。明间的大梁通身绿地彩画，梁上托着一排小小的斗拱和栏杆，还有三座迷你屋顶，叫「天宫楼阁」——好像天上的宫殿缩小了搬进殿里。', g => {
    const zr = z => { const v = 1 - Math.abs(z) / WOZ; return YO + (YR - YO) * (0.3 * v + 0.7 * v * v); };
    const yB = PB + CH + 1.4;
    for (const x of [-12, -7.2, -2.4, 2.4, 7.2, 12]) {
      const xx = Math.sign(x) * Math.min(Math.abs(x), WIX + 3.2);
      g.add(box(0.46, 0.66, 2 * HZ, Math.abs(x) < 3 ? L.beamPaint : L.wood, xx, yB, ZH));
      if (Math.abs(x) > WIX) continue;                       // 两山（推山处）只有一道大梁
      g.add(box(0.38, 0.52, 2 * HZ * 0.5, L.wood, xx, zr(HZ * 0.62) - 0.75, ZH));
      g.add(box(0.32, 0.44, 2 * HZ * 0.22, L.wood, xx, zr(HZ * 0.3) - 0.75, ZH));
      for (const z of [-HZ * 0.45, HZ * 0.45]) g.add(box(0.26, zr(HZ * 0.62) - 0.75 - yB, 0.26, L.wood, xx, (zr(HZ * 0.62) - 0.75 + yB) / 2, ZH + z));
      g.add(box(0.24, YR - zr(HZ * 0.3) - 0.2, 0.24, L.wood, xx, (YR + zr(HZ * 0.3) - 0.75) / 2 - 0.2, ZH));
    }
    for (const z of [0, HZ * 0.3, -HZ * 0.3, HZ * 0.62, -HZ * 0.62, HZ, -HZ]) {
      const half = WIX + Math.abs(z) * (WOX - WIX) / WOZ - 1.2;
      const p = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.15, 2 * half, 8), L.wood); p.rotation.z = Math.PI / 2; p.position.set(0, zr(z) - 0.6, ZH + z); g.add(p);
    }
    // 明间前大梁 + 天宫楼阁（东西向，横跨明间，在藻井前）
    const zb = ZH - 2.5, yb = PB + CH + 0.55, span = 4.8;
    g.add(box(2 * HX - 1, 0.6, 0.5, L.beamPaint, 0, yb, zb));
    const tg = new THREE.Group();
    for (let i = 0; i < 24; i++) { const x = -span / 2 + (i + 0.5) * span / 24; tg.add(box(0.1, 0.12, 0.14, M.gold, x, 0.36, 0)); tg.add(box(0.16, 0.06, 0.18, L.ridgeB, x, 0.45, 0)); tg.add(box(0.12, 0.06, 0.12, M.gold, x, 0.52, 0)); }
    for (let i = 0; i <= 16; i++) tg.add(box(0.04, 0.5, 0.04, L.zjRed, -span / 2 + i * span / 16, 0.85, 0.05));
    tg.add(box(span, 0.05, 0.06, L.zjRed, 0, 1.1, 0.05));
    for (const x of [-1.6, 0, 1.6]) { for (const s of [-1, 1]) { const r = box(1.1, 0.05, 0.4, L.ridgeB, x, 1.45, s * 0.12); r.rotation.x = s * 0.5; tg.add(r); } tg.add(box(1.0, 0.08, 0.06, L.ridgeY, x, 1.56, 0)); for (let i = 0; i < 6; i++) tg.add(box(0.06, 0.1, 0.1, M.gold, x - 0.4 + i * 0.16, 1.27, 0.2)); }
    g.add(at(tg, 0, yb, zb + 0.05));
  });

  Lay('天花与双藻井', '明间梁上另装一层天花，绿地方格里画着莲花。正中并排凹进去两座八角形藻井，一层层斗拱往上收，井心各画一条团龙。这是元代原物，在山西也很少见。', g => {
    const y = PB + CH + 1.0, za = ZH - 2.5, zb = ZH + HZ - 0.3, cz = (za + zb) / 2;
    const ce = plane(4.8, zb - za, L.ceil); ce.rotation.x = Math.PI / 2; ce.position.set(0, y, cz); ce.material.map.repeat.set(1, 2); g.add(ce);
    g.add(box(0.2, 0.3, zb - za, L.beamPaint, 0, y - 0.15, cz));
    [-1, 1].forEach((s, k) => {
      const c = cz + s * (zb - za) / 4; let r = 1.75, yy = y;
      for (let j = 0; j < 4; j++) {
        const ring = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.82, r, 0.42, 8, 1, true), j % 2 ? L.zj : L.zjRed); ring.position.set(0, yy + 0.21, c); g.add(ring);
        for (let q = 0; q < 16; q++) { const a = q / 16 * Math.PI * 2; g.add(box(0.12, 0.16, 0.12, M.gold, Math.cos(a) * r * 0.9, yy + 0.08, c + Math.sin(a) * r * 0.9)); } // 一圈小斗拱
        yy += 0.42; r *= 0.8;
      }
      const top = new THREE.Mesh(new THREE.CircleGeometry(r, 16), L.disc[k]); top.rotation.x = Math.PI / 2; top.position.set(0, yy, c); g.add(top);
    });
  });

  Lay('满墙水陆画', '殿内四壁画满了水陆画，一百七八十平方米，八百多个人物：天上的日月星宿、地上的帝王将相、地下的鬼魂，佛、道、儒三教的神祇分成一队一队，举着幡朝佛走去，来接受超度。后墙正中是十大明王，每尊的左上角画着它安详的「本尊」。壁画年代有元、明、清乾隆几种说法。（这里的画面是示意。）', g => {
    const y0 = PB + 0.4, h = CH - 0.9, in_ = 0.32;
    const pl = (w, mat, x, z, ry) => g.add(at(plane(w, h, mat), x, y0 + h / 2, z, ry));
    pl(2 * HX - 6.4, L.mingwang, 0, ZH - HZ + in_, 0);
    pl(2 * HZ - 0.8, L.mural[0], -HX + in_, ZH, Math.PI / 2);
    pl(2 * HZ - 0.8, L.mural[1], HX - in_, ZH, -Math.PI / 2);
    for (const sx of [-1, 1]) pl(4.2, L.mural[2 + (sx > 0)], sx * 9.6, ZH + HZ - in_, Math.PI);
  });

  Lay('庑殿顶（黄蓝琉璃）', '屋顶是最尊贵的单檐庑殿顶——前后左右四面坡。朝南的前坡铺橙黄琉璃瓦，檐口一圈孔雀蓝瓦当；另外三面铺孔雀蓝琉璃，后坡正中拼出一块菱形黄瓦。檐下是一根根圆椽、方飞椽，椽头雕着花。黄琉璃本是皇家才用的颜色，一座地方寺院用它，十分少见。', g => {
    const Mh = { ...M, tile: L.tileB, eaveEdge: L.turq, ridge: L.ridgeB, beast: L.ridgeY, rafter: L.wood };
    const r = eaveRing({ WoX: WOX, WoZ: WOZ, WiX: WIX, WiZ: 0.06, yo: YO, yi: YR, flare: 0.7, lift: 0.75, corner: 0.26, thick: 0.34 }, Mh);
    r.children[0].material = L.tileY;
    const P = r.userData.P;
    for (let k = 0; k < 4; k++) r.add(new THREE.Mesh(surface((u, v) => P(k, u, v * 0.06, 0.035), 48, 1, (u, v) => [(-1 + 2 * u) * 20, v], true), L.turq)); // 瓦当一圈
    r.add(new THREE.Mesh(surface((s, t) => P(2, 0.5 + (s - t) * 0.09, 0.25 + (s + t) * 0.28, 0.035), 8, 8, (s, t) => [s * 2, t * 2], true), L.tileY));
    // 椽头一排（前后檐）
    { const N = 110, geo = new THREE.CylinderGeometry(0.075, 0.075, 0.1, 8); const im = new THREE.InstancedMesh(geo, L.rafterEnd, 2 * N); const m4 = new THREE.Matrix4(), q = new THREE.Quaternion().setFromEuler(new THREE.Euler(Math.PI / 2, 0, 0)), q2 = new THREE.Quaternion().setFromEuler(new THREE.Euler(Math.PI / 2, 0, Math.PI / 2)), one = new THREE.Vector3(1, 1, 1); let n = 0;
      for (const k of [0, 2]) for (let i = 0; i < N; i++) { const p = P(k, (i + 0.5) / N, 0.01, -0.36, -0.12); m4.compose(p, q, one); im.setMatrixAt(n++, m4); }
      r.add(im); }
    // 粗壮的垂脊（蓝绿堆花）
    for (let k = 0; k < 4; k++) {
      const pts = []; for (let i = 0; i <= 18; i++) pts.push(P(k, 1, i / 18, 0.3));
      const cv = new THREE.CatmullRomCurve3(pts);
      r.add(new THREE.Mesh(new THREE.TubeGeometry(cv, 40, 0.3, 8, false), L.ridgeB));
      for (let i = 2; i < 17; i++) { const q = cv.getPoint(i / 18); const f = new THREE.Mesh(new THREE.SphereGeometry(0.09, 6, 5), i % 2 ? L.ridgeY : L.ridgeG); f.position.copy(q).add(new THREE.Vector3(0, 0.26, 0)); r.add(f); }
      const tip = cv.getPoint(0.02); const dr = new THREE.Mesh(new THREE.ConeGeometry(0.22, 0.6, 6), L.ridgeY); dr.position.copy(tip).add(new THREE.Vector3(0, 0.15, 0)); r.add(dr);
    }
    r.position.z = ZH; g.add(r);
  });

  Lay('正脊、龙吻与宝刹', '正脊又高又厚，蓝绿琉璃上堆满黄色花饰和小人物；两头各蹲一条张口吞脊的黄琉璃龙（鸱吻），正中立着一座高高的琉璃宝刹，顶上分出三支尖。', g => {
    const rg = new THREE.Group();
    rg.add(box(2 * WIX + 1.2, 1.2, 0.62, L.ridgeB, 0, YR + 0.45, 0));
    rg.add(box(2 * WIX + 1.2, 0.18, 0.68, L.ridgeY, 0, YR + 1.08, 0));
    for (let i = 0; i < 30; i++) { const x = -WIX + (i + 0.5) * 2 * WIX / 30; const fl = new THREE.Mesh(new THREE.SphereGeometry(i % 3 ? 0.11 : 0.15, 8, 6), i % 3 ? L.ridgeY : L.ridgeG); fl.scale.set(1.3, 1, 0.5); fl.position.set(x, YR + 0.35 + (i % 2) * 0.25, 0.32); rg.add(fl); const fl2 = fl.clone(); fl2.position.z = -0.32; rg.add(fl2); }
    for (let i = 0; i < 10; i++) { const x = -WIX + 0.8 + i * (2 * WIX - 1.6) / 9; if (Math.abs(x) < 1.2) continue; const fg = new THREE.Group(); fg.add(at(new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.16, 0.42, 8), L.ridgeY), 0, 0.21, 0)); fg.add(at(new THREE.Mesh(new THREE.SphereGeometry(0.09, 8, 6), L.ridgeB), 0, 0.5, 0)); rg.add(at(fg, x, YR + 1.17, 0)); }
    for (const e of [1, -1]) {
      const cw = new THREE.Group();
      cw.add(box(0.9, 1.9, 0.6, L.ridgeY, 0, 0.95, 0));
      const neck = new THREE.Mesh(new THREE.TorusGeometry(0.75, 0.22, 8, 18, Math.PI * 1.15), L.ridgeY); neck.position.set(0.15, 2.0, 0); neck.rotation.z = -0.3; cw.add(neck);
      const head = new THREE.Mesh(new THREE.SphereGeometry(0.38, 12, 8), L.ridgeY); head.scale.set(1.3, 0.9, 0.8); head.position.set(-0.55, 2.4, 0); cw.add(head);
      const fin = box(0.15, 0.9, 0.5, L.ridgeB, 0.55, 2.7, 0); fin.rotation.z = 0.4; cw.add(fin);
      at(cw, e * (WIX + 0.6), YR + 0.1, 0, e > 0 ? 0 : Math.PI); rg.add(cw);
    }
    let y = YR + 1.15;
    for (const [rr, h, m] of [[0.75, 0.45, L.ridgeY], [0.5, 1.0, L.ridgeB], [0.7, 0.3, L.ridgeY], [0.42, 0.6, L.ridgeB], [0.55, 0.25, L.ridgeY], [0.3, 0.6, M.gold]]) { const c = new THREE.Mesh(new THREE.CylinderGeometry(rr * 0.85, rr, h, 8), m); c.position.y = y + h / 2; rg.add(c); y += h; }
    for (const s of [-1, 0, 1]) { const sp = new THREE.Mesh(new THREE.ConeGeometry(0.12, 0.9, 6), M.gold); sp.position.set(s * 0.4, y + 0.45 - Math.abs(s) * 0.2, 0); rg.add(sp); }
    for (const s of [-1, 1]) { const st = new THREE.Mesh(new THREE.ConeGeometry(0.16, 1.3, 6), L.ridgeB); st.position.set(s * 0.9, YR + 1.8, 0); rg.add(st); }
    rg.position.z = ZH; g.add(rg);
  });

  layers.forEach(l => l.group.traverse(o => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } }));
  return { layers, height: YR + 5 };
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
