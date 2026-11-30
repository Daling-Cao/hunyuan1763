import * as THREE from 'three';

// =====================================================================
// 细部：窗棂花样、木条、文字牌（匾额、招牌、幌子、对联）
// =====================================================================

// —— 窗棂花样 ——
// 返回线段 [ax, ay, bx, by]，坐标在面板里（0..w, 0..h）。木条按这些线段摆。
// grid 方格 · mashan 码三箭 · denglong 灯笼框 · bubu 步步锦 · binglie 冰裂纹 · huiwen 回纹（横披、栏板用）
export const PATTERNS = { grid: '方格', mashan: '码三箭', denglong: '灯笼框', bubu: '步步锦', binglie: '冰裂纹', huiwen: '回纹' };
export function pattern(name, w, h, seed = 1) {
  const S = [], H = (y, a = 0, b = w) => S.push([a, y, b, y]), V = (x, a = 0, b = h) => S.push([x, a, x, b]);
  const div = (L, u) => Math.max(1, Math.round(L / u));
  if (name === 'mashan') {               // 竖棂三根一组，横棂三道
    const g = div(w, 0.36); for (let i = 0; i < g; i++) { const c = w * (i + 0.5) / g; for (const o of [-0.045, 0, 0.045]) V(c + o); }
    for (const t of [0.22, 0.5, 0.78]) H(h * t);
  } else if (name === 'denglong') {      // 当中一个大空框（糊纸透亮），四周一圈短棂
    const m = Math.min(0.16, Math.min(w, h) * 0.22), x0 = m, x1 = w - m, y0 = m, y1 = h - m;
    H(y0, x0, x1); H(y1, x0, x1); V(x0, y0, y1); V(x1, y0, y1);
    const nx = div(x1 - x0, 0.12), ny = div(y1 - y0, 0.12);
    for (let i = 1; i < nx; i++) { const x = x0 + (x1 - x0) * i / nx; V(x, 0, y0); V(x, y1, h); }
    for (let j = 1; j < ny; j++) { const y = y0 + (y1 - y0) * j / ny; H(y, 0, x0); H(y, x1, w); }
    for (const [x, y] of [[x0, y0], [x1, y0], [x0, y1], [x1, y1]]) { H(y, x - m / 2, x + m / 2); V(x, y - m / 2, y + m / 2); }
    const cx = w / 2, cy = h / 2, r = Math.min(x1 - x0, y1 - y0) * 0.12;   // 当中一朵小团花（十字）
    H(cy, cx - r, cx + r); V(cx, cy - r, cy + r);
  } else if (name === 'bubu') {          // 步步锦：一圈套一圈的框，圈与圈之间用短棂（卧蚕）错开连接，中间留一块透亮
    const s = Math.min(0.085, Math.min(w, h) / 5); let k = 1;
    while ((k + 1) * s * 2 < Math.min(w, h)) {
      const a = k * s, b = w - k * s, c = k * s, d = h - k * s;
      H(c, a, b); H(d, a, b); V(a, c, d); V(b, c, d);
      const pa = (k - 1) * s;   // 连到外一圈
      if (k % 2) { for (const x of [a + (b - a) * 0.3, a + (b - a) * 0.7]) { V(x, pa, c); V(x, d, h - pa); } }
      else { for (const y of [c + (d - c) * 0.3, c + (d - c) * 0.7]) { H(y, pa, a); H(y, b, w - pa); } }
      k++;
    }
  } else if (name === 'binglie') {       // 冰裂纹：随机切开的多边形
    let r = seed * 9301 + 49297; const rnd = () => (r = (r * 9301 + 49297) % 233280) / 233280;
    let polys = [[[0, 0], [w, 0], [w, h], [0, h]]];
    const n = Math.round(w * h / 0.022);
    for (let it = 0; it < n; it++) {
      polys.sort((p, q) => area(q) - area(p)); const P = polys.shift();
      const [cx, cy] = centroid(P), ang = rnd() * Math.PI, dx = Math.cos(ang), dy = Math.sin(ang);
      const ox = cx + (rnd() - 0.5) * 0.06, oy = cy + (rnd() - 0.5) * 0.06;
      const [A, B, seg] = splitPoly(P, ox, oy, dx, dy); if (!seg) { polys.push(P); continue; }
      S.push(seg); polys.push(A, B);
    }
  } else if (name === 'huiwen') {        // 回纹：一溜钩子
    const u = Math.max(0.16, h * 0.9), n = div(w, u), uw = w / n;
    H(h * 0.12); H(h * 0.88);
    for (let i = 0; i < n; i++) {
      const x = i * uw;
      V(x + uw * 0.15, h * 0.12, h * 0.75); H(h * 0.75, x + uw * 0.15, x + uw * 0.75); V(x + uw * 0.75, h * 0.35, h * 0.75); H(h * 0.35, x + uw * 0.45, x + uw * 0.75);
    }
  } else {                               // 方格
    const nx = div(w, 0.13), ny = div(h, 0.13);
    for (let i = 1; i < nx; i++) V(w * i / nx); for (let j = 1; j < ny; j++) H(h * j / ny);
  }
  if (!S.length && name !== 'grid') return pattern('grid', w, h, seed);
  return S;
}
function area(P) { let a = 0; for (let i = 0; i < P.length; i++) { const [x0, y0] = P[i], [x1, y1] = P[(i + 1) % P.length]; a += x0 * y1 - x1 * y0; } return Math.abs(a / 2); }
function centroid(P) { let x = 0, y = 0; for (const p of P) { x += p[0]; y += p[1]; } return [x / P.length, y / P.length]; }
function splitPoly(P, ox, oy, dx, dy) {   // 用直线切凸多边形
  const side = p => (p[0] - ox) * dy - (p[1] - oy) * dx, A = [], B = [], cut = [];
  for (let i = 0; i < P.length; i++) {
    const p = P[i], q = P[(i + 1) % P.length], sp = side(p), sq = side(q);
    (sp >= 0 ? A : B).push(p);
    if ((sp > 0 && sq < 0) || (sp < 0 && sq > 0)) { const t = sp / (sp - sq), m = [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t]; A.push(m); B.push(m); cut.push(m); }
  }
  if (cut.length !== 2 || A.length < 3 || B.length < 3 || area(A) < 0.004 || area(B) < 0.004) return [P, P, null];
  return [A, B, [cut[0][0], cut[0][1], cut[1][0], cut[1][1]]];
}

// 一根木条：面板平面里从 (ax,ay) 到 (bx,by)，宽 w，进深方向厚 dep；返回放在 z=0 平面的几何（之后再整体平移）
export function barGeo(ax, ay, bx, by, w, dep) {
  const L = Math.hypot(bx - ax, by - ay); const g = new THREE.BoxGeometry(L + w * 0.6, w, dep);
  g.rotateZ(Math.atan2(by - ay, bx - ax)); g.translate((ax + bx) / 2, (ay + by) / 2, 0); return g.toNonIndexed();
}

// —— 文字牌 ——
// kind: plaque 横匾（右起）· vplaque 竖匾 · flag 幌子 · couplet 对联（一条，竖写）· hengpi 横批 · sign 白底招牌
const FONT = '"KaiTi","STKaiti","Kaiti SC","楷体","Noto Serif CJK SC","Noto Serif CJK TC","SimSun",serif';
export function drawText(kind, text, w, h) {
  const PX = 256, cw = Math.max(64, Math.round(w * PX)), ch = Math.max(64, Math.round(h * PX));
  const c = document.createElement('canvas'); c.width = cw; c.height = ch; const g = c.getContext('2d');
  const chars = [...String(text || '').replace(/\s/g, '')];
  const vertical = kind === 'vplaque' || kind === 'flag' || kind === 'couplet';
  const pal = {
    plaque: ['#1d1510', '#c9a24a', '#e2c06a'], vplaque: ['#1d1510', '#c9a24a', '#e2c06a'], sign: ['#eee6d2', '#5b2f20', '#20160f'],
    flag: ['#f1ece0', '#2e4a7a', '#1a1a1a'], couplet: ['#b3261e', '#b3261e', '#1a1210'], hengpi: ['#b3261e', '#b3261e', '#1a1210'],
  }[kind] || ['#1d1510', '#c9a24a', '#e2c06a'];
  g.fillStyle = pal[0]; g.fillRect(0, 0, cw, ch);
  if (kind === 'couplet' || kind === 'hengpi') {   // 红纸：一点洒金
    for (let i = 0; i < cw * ch / 900; i++) { g.fillStyle = `rgba(230,190,90,${0.15 + Math.random() * 0.25})`; g.fillRect(Math.random() * cw, Math.random() * ch, 2, 2); }
  } else if (kind === 'flag') {
    const b = Math.min(cw, ch) * 0.08; g.fillStyle = pal[1]; g.fillRect(0, 0, cw, b); g.fillRect(0, 0, b, ch); g.fillRect(cw - b, 0, b, ch);
    for (let x = 0; x < cw; x += b * 1.6) { g.beginPath(); g.moveTo(x, ch - b * 1.2); g.lineTo(x + b * 0.8, ch); g.lineTo(x + b * 1.6, ch - b * 1.2); g.fill(); }   // 底边牙子
  } else {                                          // 匾：一圈边框
    const b = Math.min(cw, ch) * 0.09; g.strokeStyle = pal[1]; g.lineWidth = b * 0.55; g.strokeRect(b * 0.5, b * 0.5, cw - b, ch - b);
    g.lineWidth = b * 0.12; g.strokeRect(b * 1.1, b * 1.1, cw - b * 2.2, ch - b * 2.2);
  }
  if (chars.length) {
    g.fillStyle = pal[2]; g.textAlign = 'center'; g.textBaseline = 'middle';
    const pad = (kind === 'flag' ? 0.16 : 0.14) * Math.min(cw, ch);
    if (vertical) {
      const fs = Math.min(cw - pad * 2, (ch - pad * 2) / chars.length * 0.92); g.font = `bold ${fs}px ${FONT}`;
      chars.forEach((t, i) => g.fillText(t, cw / 2, pad + (ch - pad * 2) * (i + 0.5) / chars.length));
    } else {                                        // 横写：清代匾额从右往左读
      const fs = Math.min(ch - pad * 2, (cw - pad * 2) / chars.length * 0.92); g.font = `bold ${fs}px ${FONT}`;
      const order = kind === 'sign' ? chars : chars.slice().reverse();
      order.forEach((t, i) => g.fillText(t, pad + (cw - pad * 2) * (i + 0.5) / chars.length, ch / 2 + fs * 0.04));
    }
  }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
}

// —— 窗花（大同一带的剪纸，贴在窗纸上）——
// v: 0 团花 · 1 菱形「福」· 2 四角花 · 3 双鱼
export function drawPapercut(v) {
  const N = 256, c = document.createElement('canvas'); c.width = c.height = N; const g = c.getContext('2d'), m = N / 2;
  g.fillStyle = '#c4221a';
  const cut = f => { g.save(); g.globalCompositeOperation = 'destination-out'; g.fillStyle = '#000'; f(); g.restore(); };
  const ell = (x, y, rx, ry, a = 0) => { g.beginPath(); g.ellipse(x, y, rx, ry, a, 0, Math.PI * 2); g.fill(); };
  if (v === 0) {
    g.beginPath(); g.arc(m, m, N * 0.47, 0, Math.PI * 2); g.fill();
    cut(() => { for (let k = 0; k < 8; k++) { const a = k * Math.PI / 4; ell(m + Math.cos(a) * N * 0.3, m + Math.sin(a) * N * 0.3, N * 0.1, N * 0.045, a); ell(m + Math.cos(a + 0.39) * N * 0.4, m + Math.sin(a + 0.39) * N * 0.4, N * 0.025, N * 0.025); } g.beginPath(); g.arc(m, m, N * 0.12, 0, Math.PI * 2); g.fill(); });
    for (let k = 0; k < 6; k++) { const a = k * Math.PI / 3; ell(m + Math.cos(a) * N * 0.06, m + Math.sin(a) * N * 0.06, N * 0.05, N * 0.022, a); }
  } else if (v === 1) {
    g.beginPath(); g.moveTo(m, N * 0.02); g.lineTo(N * 0.98, m); g.lineTo(m, N * 0.98); g.lineTo(N * 0.02, m); g.closePath(); g.fill();
    cut(() => { g.font = `bold ${N * 0.46}px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('福', m, m + N * 0.02); for (const [x, y] of [[m, N * 0.12], [N * 0.88, m], [m, N * 0.88], [N * 0.12, m]]) ell(x, y, N * 0.03, N * 0.03); });
  } else if (v === 2) {
    g.fillRect(N * 0.06, N * 0.06, N * 0.88, N * 0.88);
    cut(() => { g.fillRect(N * 0.16, N * 0.16, N * 0.68, N * 0.68); });
    for (const [x, y] of [[N * 0.11, N * 0.11], [N * 0.89, N * 0.11], [N * 0.11, N * 0.89], [N * 0.89, N * 0.89]]) for (let k = 0; k < 5; k++) { const a = k * Math.PI * 2 / 5; ell(x + Math.cos(a) * N * 0.06, y + Math.sin(a) * N * 0.06, N * 0.05, N * 0.025, a); }
    g.beginPath(); g.arc(m, m, N * 0.2, 0, Math.PI * 2); g.fill();
    cut(() => { for (let k = 0; k < 4; k++) { const a = k * Math.PI / 2 + Math.PI / 4; ell(m + Math.cos(a) * N * 0.1, m + Math.sin(a) * N * 0.1, N * 0.07, N * 0.03, a); } });
  } else {
    for (const s of [-1, 1]) {   // 双鱼头尾相对
      const y = m + s * N * 0.2; ell(m, y, N * 0.3, N * 0.13);
      g.beginPath(); g.moveTo(m - s * N * 0.26, y); g.lineTo(m - s * N * 0.46, y - N * 0.13); g.lineTo(m - s * N * 0.46, y + N * 0.13); g.closePath(); g.fill();
      cut(() => { ell(m + s * N * 0.18, y - N * 0.03, N * 0.025, N * 0.025); for (let i = 0; i < 4; i++) for (let j = -1; j <= 1; j++) ell(m + s * N * (0.06 - i * 0.07), y + j * N * 0.05, N * 0.022, N * 0.02); });
    }
    ell(m, m, N * 0.07, N * 0.07);
  }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}
// 木纹贴图
export function woodGrain(base) {
  const N = 256, c = document.createElement('canvas'); c.width = c.height = N; const g = c.getContext('2d');
  g.fillStyle = base; g.fillRect(0, 0, N, N);
  let r = 7; const rnd = () => (r = (r * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < 70; i++) { const y = rnd() * N, a = 0.04 + rnd() * 0.07; g.strokeStyle = rnd() < 0.5 ? `rgba(0,0,0,${a})` : `rgba(255,230,200,${a * 0.6})`; g.lineWidth = 0.6 + rnd() * 1.6; g.beginPath(); g.moveTo(0, y); for (let x = 0; x <= N; x += 16) g.lineTo(x, y + Math.sin(x * 0.03 + i) * 2.5); g.stroke(); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; return t;
}
