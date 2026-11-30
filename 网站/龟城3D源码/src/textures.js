import * as THREE from 'three';

// 可复现的伪随机
let _seed = 12345;
export function rnd() { _seed = (_seed * 16807) % 2147483647; return (_seed - 1) / 2147483646; }
export function setSeed(s) { _seed = s; }

function canvas(w, h) { const c = document.createElement('canvas'); c.width = w; c.height = h; return [c, c.getContext('2d')]; }

function tex(c, repeat = true, srgb = true) {
  const t = new THREE.CanvasTexture(c);
  if (repeat) { t.wrapS = t.wrapT = THREE.RepeatWrapping; }
  if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  return t;
}

function noise(ctx, w, h, amt) {
  const img = ctx.getImageData(0, 0, w, h); const d = img.data;
  for (let i = 0; i < d.length; i += 4) { const n = (rnd() - 0.5) * amt; d[i] += n; d[i + 1] += n; d[i + 2] += n; }
  ctx.putImageData(img, 0, 0);
}

// 青砖：贴图覆盖 2m × 2m
export function brickTexture(base = [128, 126, 121]) {
  const W = 512, [c, g] = canvas(W, W);
  g.fillStyle = '#b9b4aa'; g.fillRect(0, 0, W, W); // 白灰缝
  const rows = 16, bh = W / rows, bw = bh * 4;
  const [bump, bg] = canvas(W, W); bg.fillStyle = '#000'; bg.fillRect(0, 0, W, W);
  for (let r = 0; r < rows; r++) {
    const off = (r % 2) * bw / 2;
    for (let x = -bw; x < W + bw; x += bw) {
      const v = (rnd() - 0.5) * 22;
      const col = base.map(k => Math.max(0, Math.min(255, k + v + (rnd() - 0.5) * 6)));
      g.fillStyle = `rgb(${col[0]},${col[1]},${col[2]})`;
      g.fillRect(x + off + 1.5, r * bh + 1.5, bw - 3, bh - 3);
      bg.fillStyle = `rgb(${200 + rnd() * 55 | 0},0,0)`; bg.fillStyle = '#ccc';
      bg.fillRect(x + off + 1.5, r * bh + 1.5, bw - 3, bh - 3);
    }
  }
  noise(g, W, W, 18);
  return { map: tex(c), bump: tex(bump, true, false) };
}

// 石材（条石、台面）
export function stoneTexture(base = [150, 146, 138], tiles = 4) {
  const W = 512, [c, g] = canvas(W, W);
  g.fillStyle = '#6d6a64'; g.fillRect(0, 0, W, W);
  const s = W / tiles;
  for (let i = 0; i < tiles; i++) for (let j = 0; j < tiles; j++) {
    const v = (rnd() - 0.5) * 20; const col = base.map(k => k + v);
    g.fillStyle = `rgb(${col.join(',')})`;
    const off = (j % 2) * s / 2;
    g.fillRect(i * s + off + 2 - (off ? s : 0) * 0, j * s + 2, s - 4, s - 4);
    g.fillRect(i * s + off + 2 - W, j * s + 2, s - 4, s - 4);
  }
  noise(g, W, W, 26);
  return tex(c);
}

// 琉璃筒瓦：沿 v 方向一垄一垄；贴图覆盖 2m 宽 × 2m 长
export function tileTexture(main = [44, 92, 74], edge = null) {
  const W = 512, [c, g] = canvas(W, W);
  const [b, bg] = canvas(W, W);
  const rows = 8; const w = W / rows; // 每垄 0.25m
  for (let i = 0; i < rows; i++) {
    const x0 = i * w;
    // 板瓦（凹）
    const grd = g.createLinearGradient(x0, 0, x0 + w, 0);
    const m = main.map(k => k * 0.62);
    grd.addColorStop(0, `rgb(${m})`); grd.addColorStop(0.5, `rgb(${main.map(k => k * 0.8)})`); grd.addColorStop(1, `rgb(${m})`);
    g.fillStyle = grd; g.fillRect(x0, 0, w, W);
    // 筒瓦（凸）
    const cx = x0 + w / 2, cw = w * 0.42;
    const g2 = g.createLinearGradient(cx - cw / 2, 0, cx + cw / 2, 0);
    g2.addColorStop(0, `rgb(${main.map(k => k * 0.55)})`);
    g2.addColorStop(0.35, `rgb(${main.map(k => Math.min(255, k * 1.35))})`);
    g2.addColorStop(0.55, `rgb(${main.map(k => Math.min(255, k * 1.1))})`);
    g2.addColorStop(1, `rgb(${main.map(k => k * 0.5)})`);
    g.fillStyle = g2; g.fillRect(cx - cw / 2, 0, cw, W);
    const bb = bg.createLinearGradient(x0, 0, x0 + w, 0);
    bb.addColorStop(0, '#222'); bb.addColorStop(0.3, '#555'); bb.addColorStop(0.5, '#fff'); bb.addColorStop(0.7, '#555'); bb.addColorStop(1, '#222');
    bg.fillStyle = bb; bg.fillRect(x0, 0, w, W);
    // 筒瓦接缝
    for (let y = (i % 2) * 20; y < W; y += 40) {
      g.fillStyle = 'rgba(0,0,0,0.35)'; g.fillRect(cx - cw / 2, y, cw, 2.5);
      bg.fillStyle = '#333'; bg.fillRect(cx - cw / 2, y, cw, 3);
    }
  }
  noise(g, W, W, 10);
  return { map: tex(c), bump: tex(b, true, false) };
}

// 彩画（旋子彩画风格）：一张对应一个开间的额枋
export function caihuaTexture(variant = 0) {
  const W = 1024, H = 128, [c, g] = canvas(W, H);
  const blue = '#1f4f7a', green = '#2a7a5e', gold = '#e0b440', dark = '#13283a';
  const A = variant % 2 ? green : blue, B = variant % 2 ? blue : green;
  g.fillStyle = A; g.fillRect(0, 0, W, H);
  // 箍头
  for (const x of [0, W - 70]) { g.fillStyle = B; g.fillRect(x, 0, 70, H); g.fillStyle = gold; g.fillRect(x + 30, 0, 10, H); }
  // 旋子花
  const rose = (cx, cy, r) => {
    for (let k = 3; k >= 1; k--) {
      g.beginPath(); g.arc(cx, cy, r * k / 3, 0, Math.PI * 2);
      g.fillStyle = k % 2 ? B : A; g.fill(); g.lineWidth = 3; g.strokeStyle = '#f2efe6'; g.stroke();
    }
    for (let a = 0; a < 12; a++) {
      const t = a / 12 * Math.PI * 2;
      g.beginPath(); g.ellipse(cx + Math.cos(t) * r * 0.75, cy + Math.sin(t) * r * 0.75, r * 0.22, r * 0.1, t, 0, Math.PI * 2);
      g.strokeStyle = '#f2efe6'; g.lineWidth = 2; g.stroke();
    }
    g.beginPath(); g.arc(cx, cy, r * 0.18, 0, Math.PI * 2); g.fillStyle = gold; g.fill();
  };
  rose(140, H / 2, 50); rose(W - 140, H / 2, 50);
  // 枋心
  g.fillStyle = dark; g.beginPath();
  g.moveTo(230, H / 2); g.lineTo(270, 12); g.lineTo(W - 270, 12); g.lineTo(W - 230, H / 2); g.lineTo(W - 270, H - 12); g.lineTo(270, H - 12); g.closePath(); g.fill();
  g.strokeStyle = gold; g.lineWidth = 5; g.stroke();
  // 枋心内金色卷草
  g.strokeStyle = gold; g.lineWidth = 3;
  for (let x = 300; x < W - 300; x += 46) {
    g.beginPath(); g.arc(x, H / 2, 16, Math.PI * 0.2, Math.PI * 1.7); g.stroke();
    g.beginPath(); g.arc(x + 23, H / 2, 10, Math.PI * 1.2, Math.PI * 2.7); g.stroke();
  }
  g.fillStyle = '#f2efe6'; g.fillRect(0, 0, W, 4); g.fillRect(0, H - 4, W, 4);
  return tex(c, false);
}

// 平板枋 / 垫板：小连续纹样
export function bandTexture(colA = '#b53a2a', colB = '#e0b440') {
  const W = 512, H = 64, [c, g] = canvas(W, H);
  g.fillStyle = colA; g.fillRect(0, 0, W, H);
  g.strokeStyle = colB; g.lineWidth = 4;
  for (let x = 0; x < W; x += 32) { g.strokeRect(x + 6, 14, 20, 36); }
  return tex(c);
}

// 隔扇窗：一扇；横向排几扇用 repeat
export function windowTexture() {
  const W = 256, H = 512, [c, g] = canvas(W, H);
  const red = '#8e2418';
  g.fillStyle = red; g.fillRect(0, 0, W, H);
  // 格心（菱花/方格）区域
  const x0 = 22, y0 = 26, x1 = W - 22, y1 = H * 0.66;
  g.fillStyle = '#e9d9a8'; g.fillRect(x0, y0, x1 - x0, y1 - y0); // 窗纸
  g.save(); g.beginPath(); g.rect(x0, y0, x1 - x0, y1 - y0); g.clip();
  g.strokeStyle = '#b8321f'; g.lineWidth = 5;
  for (let k = -H; k < H; k += 26) {
    g.beginPath(); g.moveTo(x0 + k, y0); g.lineTo(x0 + k + H, y0 + H); g.stroke();
    g.beginPath(); g.moveTo(x1 - k, y0); g.lineTo(x1 - k - H, y0 + H); g.stroke();
  }
  g.fillStyle = '#d9a640';
  for (let y = y0 + 13; y < y1; y += 26) for (let x = x0 + (((y - y0 - 13) / 26) % 2 ? 13 : 0); x < x1; x += 26) { g.beginPath(); g.arc(x, y, 3, 0, 7); g.fill(); }
  g.restore();
  g.strokeStyle = '#5a140c'; g.lineWidth = 8; g.strokeRect(x0, y0, x1 - x0, y1 - y0);
  // 绦环板 + 裙板
  g.fillStyle = '#6e1a10'; g.fillRect(x0, y1 + 16, x1 - x0, 30);
  g.fillRect(x0, y1 + 62, x1 - x0, H - y1 - 84);
  g.strokeStyle = '#d9a640'; g.lineWidth = 3;
  g.strokeRect(x0 + 10, y1 + 72, x1 - x0 - 20, H - y1 - 104);
  g.strokeRect(x0 + 10, y1 + 22, x1 - x0 - 20, 18);
  noise(g, W, H, 10);
  return tex(c);
}

// 匾额
export function plaqueTexture(text, vertical = false) {
  const W = vertical ? 160 : 512, H = vertical ? 400 : 180, [c, g] = canvas(W, H);
  g.fillStyle = '#d4a63a'; g.fillRect(0, 0, W, H);
  g.fillStyle = '#16324f'; g.fillRect(14, 14, W - 28, H - 28);
  g.strokeStyle = '#f0d27a'; g.lineWidth = 4; g.strokeRect(22, 22, W - 44, H - 44);
  g.fillStyle = '#f2cf5a'; g.textAlign = 'center'; g.textBaseline = 'middle';
  g.font = `bold ${vertical ? 110 : (text.length > 3 ? 92 : 110)}px "KaiTi","STKaiti","SimSun","Songti SC",serif`;
  if (vertical) { [...text].forEach((ch, i) => g.fillText(ch, W / 2, H / 2 + (i - (text.length - 1) / 2) * 130)); }
  else g.fillText(text, W / 2, H / 2 + 6);
  return tex(c, false);
}

// 木地板
export function woodTexture(base = [120, 78, 44]) {
  const W = 256, [c, g] = canvas(W, W);
  for (let i = 0; i < 8; i++) {
    const v = (rnd() - 0.5) * 24; g.fillStyle = `rgb(${base.map(k => k + v)})`; g.fillRect(0, i * 32, W, 31);
    g.fillStyle = 'rgba(0,0,0,0.12)';
    for (let k = 0; k < 6; k++) g.fillRect(0, i * 32 + rnd() * 30, W, 1);
  }
  noise(g, W, W, 14);
  return tex(c);
}

// 椽子（檐下）：蓝绿相间的椽头
export function rafterTexture() {
  const W = 256, H = 256, [c, g] = canvas(W, H);
  g.fillStyle = '#3c2c22'; g.fillRect(0, 0, W, H);
  for (let i = 0; i < 8; i++) {
    const x = i * 32; const grd = g.createLinearGradient(x, 0, x + 32, 0);
    grd.addColorStop(0, '#1d3f33'); grd.addColorStop(0.5, '#2f6b57'); grd.addColorStop(1, '#1d3f33');
    g.fillStyle = grd; g.fillRect(x + 4, 0, 24, H);
  }
  noise(g, W, H, 10);
  return tex(c);
}

// 天空渐变（夜景用）
export function gradientTexture(top, bottom) {
  const [c, g] = canvas(4, 256);
  const grd = g.createLinearGradient(0, 0, 0, 256); grd.addColorStop(0, top); grd.addColorStop(1, bottom);
  g.fillStyle = grd; g.fillRect(0, 0, 4, 256);
  return tex(c, false);
}

// 屋面/墙面 UV：按世界尺寸做盒式投影（单位 m / scale）
export function boxUV(geom, scale = 2) {
  const pos = geom.attributes.position, nor = geom.attributes.normal;
  const uv = new Float32Array(pos.count * 2);
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i), y = pos.getY(i), z = pos.getZ(i);
    const nx = Math.abs(nor.getX(i)), ny = Math.abs(nor.getY(i)), nz = Math.abs(nor.getZ(i));
    let u, v;
    if (ny >= nx && ny >= nz) { u = x; v = z; } else if (nx >= nz) { u = z; v = y; } else { u = x; v = y; }
    uv[i * 2] = u / scale; uv[i * 2 + 1] = v / scale;
  }
  geom.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  return geom;
}

// 城门门扇：红漆 + 金色门钉 + 包铁条
export function doorTexture() {
  const W = 256, H = 512, [c, g] = canvas(W, H);
  g.fillStyle = '#7f1d12'; g.fillRect(0, 0, W, H);
  for (let i = 0; i < 18; i++) { g.fillStyle = `rgba(0,0,0,${0.05 + rnd() * 0.08})`; g.fillRect(0, i * 29, W, 2); }
  g.fillStyle = '#3b2a22'; for (const y of [40, H / 2 - 10, H - 60]) g.fillRect(0, y, W, 18);
  for (let r = 0; r < 9; r++) for (let k = 0; k < 5; k++) {
    const x = 30 + k * 49, y = 70 + r * 46;
    const grd = g.createRadialGradient(x - 4, y - 4, 2, x, y, 13);
    grd.addColorStop(0, '#fff2b0'); grd.addColorStop(0.4, '#d9a83c'); grd.addColorStop(1, '#6b4a14');
    g.fillStyle = grd; g.beginPath(); g.arc(x, y, 12, 0, 7); g.fill();
  }
  noise(g, W, H, 12);
  return tex(c, false);
}

// ———— 老街石板路：一行一行宽窄不一的长条石板，缝里是土；贴图覆盖 8m × 8m ————
// 返回 { map, bump }：bump 是凹凸贴图（石板高、缝低、边角磨圆），让路面有起伏，不再像一张平整的方格纸
export function flagstoneTexture() {
  const W = 1024, [c, g] = canvas(W, W), [b, bg] = canvas(W, W);
  g.fillStyle = '#6a5e50'; g.fillRect(0, 0, W, W);            // 缝里的土
  bg.fillStyle = '#000'; bg.fillRect(0, 0, W, W);
  // 行高 0.35–0.65m，加起来正好一张图的高度（上下能接上）
  let hs = []; while (hs.reduce((a, h) => a + h, 0) < W) hs.push(45 + rnd() * 38);
  const k = W / hs.reduce((a, h) => a + h, 0); hs = hs.map(h => h * k);
  let y = 0;
  for (const h of hs) {
    let x = rnd() * W, x0 = x;
    while (x < x0 + W) {
      const w = Math.min(64 + rnd() * 110, x0 + W - x); if (w < 20) break;
      const t = rnd(), warm = rnd() < 0.3;
      const base = warm ? [164, 148, 124] : rnd() < 0.2 ? [128, 124, 116] : [152, 143, 128];   // 偏暖的青灰石，少数发黄、少数发深
      const v = (t - 0.5) * 28, col = base.map(q => Math.round(q + v));
      const gap = 2.5 + rnd() * 2.5, rr = 6 + rnd() * 6;
      for (const dx of [0, -W]) {
        const sx = x + dx + gap, sy = y + gap, sw = w - 2 * gap, sh = h - 2 * gap;
        g.fillStyle = `rgb(${col})`; g.beginPath(); g.roundRect(sx, sy, sw, sh, rr); g.fill();
        // 石板中间被脚踩得亮一点、边上积土发暗
        const gr = g.createRadialGradient(sx + sw / 2, sy + sh / 2, 2, sx + sw / 2, sy + sh / 2, Math.max(sw, sh) * 0.7);
        gr.addColorStop(0, 'rgba(255,250,240,0.10)'); gr.addColorStop(0.7, 'rgba(0,0,0,0)'); gr.addColorStop(1, 'rgba(70,55,40,0.28)');
        g.fillStyle = gr; g.beginPath(); g.roundRect(sx, sy, sw, sh, rr); g.fill();
        // 凹凸：石板白、边缘渐暗（磨圆）
        const hb = Math.round(170 + rnd() * 70);
        bg.fillStyle = `rgb(${hb},${hb},${hb})`; bg.beginPath(); bg.roundRect(sx, sy, sw, sh, rr); bg.fill();
        bg.strokeStyle = `rgba(0,0,0,0.35)`; bg.lineWidth = 5; bg.beginPath(); bg.roundRect(sx + 2, sy + 2, sw - 4, sh - 4, rr); bg.stroke();
        // 偶尔一道裂纹
        if (rnd() < 0.18) { const cx = sx + rnd() * sw, cy = sy; g.strokeStyle = 'rgba(60,50,40,0.6)'; bg.strokeStyle = 'rgba(0,0,0,0.8)'; for (const ctx of [g, bg]) { ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(cx, cy); ctx.lineTo(cx + (rnd() - 0.5) * 30, cy + sh * 0.5); ctx.lineTo(cx + (rnd() - 0.5) * 40, cy + sh); ctx.stroke(); } }
      }
      x += w;
    }
    y += h;
  }
  // 零星的泥点、碎石
  for (let i = 0; i < 1800; i++) { const r = rnd() * 2.2 + 0.4; g.fillStyle = `rgba(${rnd() < 0.5 ? '90,75,60' : '200,190,175'},${0.25 + rnd() * 0.35})`; g.beginPath(); g.arc(rnd() * W, rnd() * W, r, 0, 7); g.fill(); }
  noise(g, W, W, 18);
  const map = tex(c), bump = tex(b, true, false);
  return { map, bump };
}

// ———— 黄土地：压实的土路面，深浅不一的斑块、小石子、零星枯草；贴图覆盖 20m × 20m ————
export function earthTexture() {
  const W = 1024, [c, g] = canvas(W, W);
  g.fillStyle = '#b39d7b'; g.fillRect(0, 0, W, W);
  const blob = (x, y, r, col) => { for (const dx of [-W, 0, W]) for (const dy of [-W, 0, W]) { const gr = g.createRadialGradient(x + dx, y + dy, 0, x + dx, y + dy, r); gr.addColorStop(0, col); gr.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = gr; g.fillRect(x + dx - r, y + dy - r, 2 * r, 2 * r); } };
  for (let i = 0; i < 60; i++) blob(rnd() * W, rnd() * W, 60 + rnd() * 180, rnd() < 0.5 ? 'rgba(150,128,96,0.16)' : 'rgba(204,188,156,0.18)');
  for (let i = 0; i < 25; i++) blob(rnd() * W, rnd() * W, 30 + rnd() * 70, 'rgba(130,112,86,0.14)');
  for (let i = 0; i < 4000; i++) { const r = rnd() * 2 + 0.3; g.fillStyle = `rgba(${rnd() < 0.5 ? '118,98,72' : '206,192,165'},${0.15 + rnd() * 0.3})`; g.beginPath(); g.arc(rnd() * W, rnd() * W, r, 0, 7); g.fill(); }
  // 零星枯草
  for (let i = 0; i < 70; i++) { const x = rnd() * W, y = rnd() * W; g.strokeStyle = rnd() < 0.5 ? 'rgba(128,122,70,0.55)' : 'rgba(150,135,85,0.5)'; g.lineWidth = 1.2; for (let j = 0; j < 9; j++) { const a = -Math.PI / 2 + (rnd() - 0.5) * 1.6, l = 5 + rnd() * 9; g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l); g.stroke(); } }
  noise(g, W, W, 14);
  return tex(c);
}
