import * as THREE from 'three';
// =====================================================================
// 晋北常见的五种树（示意复原，力求像真的）
//   yang 杨树：主干笔直通天（十三四米），侧枝斜着往上收，树冠又高又窄；树皮灰白，带一个个黑色菱形皮孔
//   liu  柳树：干粗矮，几根大枝往上斜，枝梢一根根细条垂下来，像帘子；叶子黄绿，细长
//   yu   榆树：干不高就分成几根大杈，往四外又往上撒开，树冠宽大、枝条细密；叶子小、深绿；树皮黑褐，纵裂
//   huai 槐树：干粗，树冠圆满，羽状复叶，颜色中绿；树皮深灰，纵裂
//   zao  枣树：矮小，枝条一折一折地拐弯，叶子小而亮，树冠稀疏；树皮黑褐、裂成小块
// 做法：树干、树枝一节一节递归长出来（带粗细、弯曲、向光/下垂）；叶子是一片片“叶片卡”
// （画好一簇真叶子的透明贴图，两片十字交叉），法线朝树冠外，看着有体积。
// =====================================================================

const canvas = (w, h, fn) => { const c = document.createElement('canvas'); c.width = w; c.height = h; fn(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t; };
let seedR = 1; const R = () => (seedR = (seedR * 16807) % 2147483647) / 2147483647;
const hsl = (h, s, l, a = 1) => `hsla(${h},${s}%,${l}%,${a})`;

// —— 叶子贴图：每种树一簇真叶子 ——
function leafShape(g, len, wid, tipSharp = 0.5, base = 0.3) {   // 以 (0,0) 为叶柄，沿 +x 长出去
  g.beginPath(); g.moveTo(0, 0);
  g.bezierCurveTo(len * base, -wid, len * (1 - tipSharp * 0.5), -wid * 0.8, len, 0);
  g.bezierCurveTo(len * (1 - tipSharp * 0.5), wid * 0.8, len * base, wid, 0, 0); g.closePath();
}
function drawLeaf(g, x, y, ang, len, wid, col, opt = {}) {
  g.save(); g.translate(x, y); g.rotate(ang);
  const gr = g.createLinearGradient(0, -wid, 0, wid); gr.addColorStop(0, col[0]); gr.addColorStop(1, col[1]);
  leafShape(g, len, wid, opt.tip ?? 0.5, opt.base ?? 0.3); g.fillStyle = gr; g.fill();
  g.strokeStyle = 'rgba(30,40,15,0.35)'; g.lineWidth = Math.max(0.6, wid * 0.08); g.stroke();
  g.beginPath(); g.moveTo(len * 0.05, 0); g.lineTo(len * 0.92, 0); g.strokeStyle = col[2] || 'rgba(220,230,170,0.45)'; g.lineWidth = Math.max(0.5, wid * 0.08); g.stroke();   // 叶脉
  g.restore();
}
const twig = (g, pts, w, col = '#4a3a2a') => { g.beginPath(); g.moveTo(...pts[0]); for (const p of pts.slice(1)) g.lineTo(...p); g.strokeStyle = col; g.lineWidth = w; g.lineCap = 'round'; g.stroke(); };

const LEAF = {
  yang: (g, w, h) => {   // 杨树：三角状卵形大叶，正面绿、背面发白，叶柄长
    twig(g, [[w * 0.5, h * 0.98], [w * 0.48, h * 0.55], [w * 0.52, h * 0.1]], 3);
    for (let i = 0; i < 16; i++) {
      const t = i / 16, y = h * (0.92 - t * 0.82), s = i % 2 ? 1 : -1, x = w * 0.5 + s * 4;
      const back = R() < 0.3, L = 40 + R() * 18, hue = 85 + R() * 12;
      twig(g, [[x, y], [x + s * 14, y - 8]], 1.4, '#6b7a3a');
      drawLeaf(g, x + s * 14, y - 8, (s > 0 ? -0.5 : Math.PI + 0.5) + (R() - 0.5) * 0.6, L, L * 0.55, back ? [hsl(80, 18, 72), hsl(80, 14, 62)] : [hsl(hue, 48, 38 + R() * 8), hsl(hue, 50, 26 + R() * 6)], { tip: 0.7, base: 0.15 });
    }
  },
  yu: (g, w, h) => {   // 榆树：小椭圆叶，一根细枝两边排开，很密
    for (let b = 0; b < 5; b++) {
      const x0 = w * (0.1 + b * 0.2), sway = (R() - 0.5) * 40;
      twig(g, [[x0, h * 0.98], [x0 + sway * 0.5, h * 0.5], [x0 + sway, h * 0.05]], 2);
      for (let i = 0; i < 18; i++) {
        const t = i / 18, y = h * (0.94 - t * 0.88), x = x0 + sway * (1 - y / h), s = i % 2 ? 1 : -1, L = 26 + R() * 10;
        drawLeaf(g, x, y, (s > 0 ? -0.4 : Math.PI + 0.4) + (R() - 0.5) * 0.5, L, L * 0.48, [hsl(92 + R() * 12, 40, 40 + R() * 9), hsl(100, 42, 28 + R() * 5)], { tip: 0.6 });
      }
    }
  },
  huai: (g, w, h) => {   // 槐树：羽状复叶，一根叶轴两边一对一对小叶
    for (let k = 0; k < 8; k++) {
      const x0 = w * (0.1 + R() * 0.8), y0 = h * (0.6 + R() * 0.38), a = -Math.PI / 2 + (R() - 0.5) * 1.4, L = 120 + R() * 50;
      const ex = x0 + Math.cos(a) * L, ey = y0 + Math.sin(a) * L; twig(g, [[x0, y0], [ex, ey]], 1.5, '#5b6b30');
      for (let i = 1; i <= 7; i++) {
        const t = i / 7.5, px = x0 + (ex - x0) * t, py = y0 + (ey - y0) * t, l = 19 + R() * 5;
        for (const s of [-1, 1]) drawLeaf(g, px, py, a + s * 1.2, l, l * 0.5, [hsl(88 + R() * 10, 45, 40 + R() * 9), hsl(95, 45, 28)], { tip: 0.4, base: 0.4 });
      }
      drawLeaf(g, ex, ey, a, 20, 10, [hsl(90, 42, 36), hsl(95, 45, 25)], { tip: 0.4, base: 0.4 });
    }
  },
  zao: (g, w, h) => {   // 枣树：之字形小枝，卵圆小叶，油亮
    for (let b = 0; b < 4; b++) {
      let x = w * (0.14 + b * 0.24), y = h * 0.98; const pts = [[x, y]];
      for (let i = 0; i < 7; i++) { x += (i % 2 ? 1 : -1) * 10; y -= h * 0.13; pts.push([x, y]); }
      twig(g, pts, 2, '#5a3a24');
      for (let i = 1; i < pts.length; i++) for (const s of [-1, 1]) if (R() < 0.85) { const L = 22 + R() * 7; drawLeaf(g, pts[i][0], pts[i][1], (s > 0 ? -0.6 : Math.PI + 0.6) + (R() - 0.5) * 0.5, L, L * 0.55, [hsl(86 + R() * 10, 55, 42 + R() * 8), hsl(92, 55, 28)], { tip: 0.45, base: 0.35, }); }
    }
  },
  liu: (g, w, h) => {   // 柳条：一根细长垂条，两边一片片披针形细叶往下斜
    twig(g, [[w * 0.5, 0], [w * 0.53, h * 0.5], [w * 0.5, h]], 2.4, '#6e5a30');
    for (let i = 0; i < 44; i++) {
      const t = i / 44, y = h * (0.01 + t * 0.95), s = i % 2 ? 1 : -1, L = (58 - t * 16) + R() * 12;
      drawLeaf(g, w * 0.5 + s * 1.5, y, Math.PI / 2 + s * (0.5 + R() * 0.45), L, L * 0.13, [hsl(66 + R() * 16, 55, 46 + R() * 12), hsl(78, 52, 32 + R() * 8)], { tip: 0.85, base: 0.2 });
    }
  },
  liuC: (g, w, h) => {   // 柳树树冠里的短枝簇（顶上、里面用）
    for (let b = 0; b < 7; b++) {
      const x0 = w * (0.08 + b * 0.14); twig(g, [[x0, 0], [x0 + 8, h * 0.95]], 1.6, '#7a6a3a');
      for (let i = 0; i < 20; i++) { const t = i / 20, y = h * (0.04 + t * 0.9), s = i % 2 ? 1 : -1, L = 34 + R() * 10; drawLeaf(g, x0 + 8 * t, y, Math.PI / 2 + s * (0.6 + R() * 0.3), L, L * 0.16, [hsl(70 + R() * 12, 52, 44 + R() * 10), hsl(78, 50, 30)], { tip: 0.8 }); }
    }
  },
};

// —— 树皮贴图 ——
function bark(base, kind) {
  return canvas(128, 256, (g, w, h) => {
    g.fillStyle = base; g.fillRect(0, 0, w, h);
    if (kind === 'yang') {   // 灰白光滑，带黑色菱形皮孔、横纹
      for (let i = 0; i < 260; i++) { g.fillStyle = `rgba(255,255,250,${R() * 0.12})`; g.fillRect(R() * w, R() * h, 2 + R() * 6, 1 + R() * 2); }
      for (let i = 0; i < 14; i++) { const x = R() * w, y = R() * h, s = 4 + R() * 7; g.fillStyle = 'rgba(40,38,34,0.75)'; g.beginPath(); g.moveTo(x, y - s); g.lineTo(x + s * 0.7, y); g.lineTo(x, y + s); g.lineTo(x - s * 0.7, y); g.fill(); }
      for (let i = 0; i < 40; i++) { g.fillStyle = 'rgba(60,58,50,0.35)'; g.fillRect(R() * w, R() * h, 6 + R() * 10, 1); }
      return;
    }
    const deep = kind === 'zao' ? 0 : 1;
    for (let i = 0; i < (kind === 'zao' ? 0 : 26); i++) {   // 纵向裂沟
      let x = R() * w; g.beginPath(); g.moveTo(x, 0);
      for (let y = 0; y <= h; y += 16) { x += (R() - 0.5) * 7; g.lineTo(x, y); }
      g.strokeStyle = `rgba(15,10,6,${0.45 + R() * 0.3})`; g.lineWidth = 1.5 + R() * 2.5 * deep; g.stroke();
    }
    if (kind === 'zao') for (let y = 0; y < h; y += 10 + R() * 6) for (let x = 0; x < w; x += 8 + R() * 8) { g.strokeStyle = 'rgba(15,10,6,0.6)'; g.lineWidth = 1.5; g.strokeRect(x, y, 8 + R() * 6, 9 + R() * 5); }   // 小块状开裂
    for (let i = 0; i < 400; i++) { const v = R() < 0.5 ? 0 : 255; g.fillStyle = `rgba(${v},${v},${v},${R() * 0.08})`; g.fillRect(R() * w, R() * h, 2, 3); }
  });
}

// —— 刮风：在显卡里让树动起来（越高摆得越大；叶子另外哆嗦；柳条下梢甩得最厉害）——
// WIND.strength：0 无风 · 1 微风 · 2 大风 · 3 狂风；每帧把 WIND.time 加上秒数
export const WIND = { time: { value: 0 }, strength: { value: 1 }, dir: { value: new THREE.Vector2(1, 0.35).normalize() } };
function windPatch(kind) {
  return sh => {
    sh.uniforms.wTime = WIND.time; sh.uniforms.wStr = WIND.strength; sh.uniforms.wDir = WIND.dir;
    sh.vertexShader = 'uniform float wTime; uniform float wStr; uniform vec2 wDir;\n' + sh.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
    {
      vec3 wp = (modelMatrix * vec4(transformed, 1.0)).xyz;
      float h = max(wp.y, 0.0), ph = wp.x * 0.13 + wp.z * 0.11;
      float gust = 0.55 + 0.45 * sin(wTime * 0.33 + ph * 0.2) * sin(wTime * 0.19 + 1.3);          // 一阵一阵的
      float sway = (sin(wTime * 1.2 + ph) * 0.55 + sin(wTime * 2.3 + ph * 1.7) * 0.2 + 0.6) * gust;
      vec2 off = wDir * pow(h / 10.0, 1.8) * wStr * 0.32 * sway;
      ${kind !== 'bark' ? `off += vec2(sin(wTime * 7.0 + wp.x * 4.0 + wp.y * 3.0), cos(wTime * 6.3 + wp.z * 4.0 + wp.y * 2.0)) * 0.035 * wStr * (0.4 + gust);   // 叶子哆嗦` : ''}
      ${kind === 'strand' ? `float t = pow(1.0 - uv.y, 1.4);
      off += (wDir * (0.6 + 0.5 * sin(wTime * 1.7 + ph * 3.0)) + vec2(-wDir.y, wDir.x) * 0.35 * sin(wTime * 2.4 + ph * 5.0)) * t * 0.75 * wStr * (0.3 + gust);   // 柳条甩起来` : ''}
      transformed.xz += off; transformed.y -= dot(off, off) * 0.12;
    }`);
  };
}
function windify(mat, kind) {
  mat.onBeforeCompile = windPatch(kind); mat.customProgramCacheKey = () => 'wind-' + kind;
  const dm = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, map: mat.map, alphaTest: mat.alphaTest || 0, side: mat.side });
  dm.onBeforeCompile = windPatch(kind); dm.customProgramCacheKey = () => 'wind-depth-' + kind;
  mat.userData.depth = dm;   // 影子也跟着动：网格的 customDepthMaterial 用它
  return mat;
}

// —— 材质：树皮 tb_*、叶片 tl_* ——
export function treeMaterials() {
  seedR = 12345;
  // 叶簇贴图画完以后用一个毛边的圆把外形裁圆：远看不会露出方方的卡片边
  const blobMask = (g, W, H) => { g.globalCompositeOperation = 'destination-in'; g.beginPath(); const n = 22; for (let i = 0; i <= n; i++) { const a = i / n * Math.PI * 2, rr = 0.5 * (0.78 + R() * 0.2); const px = W / 2 + Math.cos(a) * W * rr, py = H / 2 + Math.sin(a) * H * rr; i ? g.lineTo(px, py) : g.moveTo(px, py); } g.fillStyle = '#000'; g.fill(); g.globalCompositeOperation = 'source-over'; };
  const leaf = (fn, w = 256, h = 256, mask = true) => { const map = canvas(w, h, (g, W, H) => { g.clearRect(0, 0, W, H); fn(g, W, H); if (mask) blobMask(g, W, H); }); return new THREE.MeshStandardMaterial({ map, emissiveMap: map, emissive: '#ffffff', emissiveIntensity: 0.14, alphaTest: 0.45, side: THREE.DoubleSide, roughness: 0.75, metalness: 0 }); };
  const bk = (c, k) => { const t = bark(c, k); t.wrapS = t.wrapT = THREE.RepeatWrapping; return new THREE.MeshStandardMaterial({ map: t, roughness: 1 }); };
  const liuM = (m) => { m.alphaTest = 0.3; return m; };
  const out = {
    tb_yang: bk('#b8b5a6', 'yang'), tb_liu: bk('#6b5e4c'), tb_yu: bk('#5e5044'), tb_huai: bk('#655e56'), tb_zao: bk('#4b3a2c', 'zao'),
    tl_yang: leaf(LEAF.yang), tl_liu: liuM(leaf(LEAF.liu, 128, 512, false)), tl_liuC: leaf(LEAF.liuC), tl_yu: leaf(LEAF.yu), tl_huai: leaf(LEAF.huai), tl_zao: leaf(LEAF.zao),
  };
  for (const k in out) windify(out[k], k.startsWith('tb_') ? 'bark' : k === 'tl_liu' ? 'strand' : 'leaf');
  return out;
}

// —— 每种树的长法 ——
// L[级] = { len 长, ang 和母枝的夹角（度）, kids 枝端分几杈, side 沿途每米长几根侧枝, trop 向上(+)/下垂(-), wig 弯曲, taper 末端粗细比 }
const SPEC = {
  yang: { leafFrom: 1, H: 14, r0: 0.3, crownStart: 2.6, leaf: 0.95, leafDense: 2.6, levels: 2,
    L: [{ len: 13.5, trop: 0.9, wig: 0.03, side: 2.2, sideAng: 32, kids: 0, taper: 0.06 },
        { len: 2.6, ang: 32, trop: 0.35, wig: 0.15, side: 2.0, sideAng: 38, kids: 2, taper: 0.25 },
        { len: 0.9, ang: 35, trop: 0.2, wig: 0.25, kids: 0, taper: 0.4 }] },
  yu: { leafFrom: 2, H: 10, r0: 0.4, leaf: 1.1, leafDense: 4, levels: 3,
    L: [{ len: 3.0, trop: 0.4, wig: 0.08, kids: 4, kidAng: 38, taper: 0.7 },
        { len: 4.8, ang: 44, trop: 0.2, wig: 0.15, side: 0.7, sideAng: 45, kids: 2, taper: 0.45 },
        { len: 2.4, ang: 42, trop: 0.05, wig: 0.22, side: 1.2, sideAng: 48, kids: 2, taper: 0.4 },
        { len: 1.1, ang: 45, trop: -0.12, wig: 0.3, kids: 0, taper: 0.4 }] },
  huai: { leafFrom: 2, H: 9, r0: 0.38, leaf: 1.2, leafDense: 5, levels: 3,   // 树冠圆满、密实
    L: [{ len: 2.4, trop: 0.5, wig: 0.06, kids: 5, kidAng: 40, taper: 0.7 },
        { len: 2.8, ang: 40, trop: 0.3, wig: 0.15, side: 0.9, sideAng: 50, kids: 2, taper: 0.45 },
        { len: 1.6, ang: 48, trop: 0.1, wig: 0.22, side: 1.2, sideAng: 52, kids: 2, taper: 0.4 },
        { len: 0.8, ang: 48, trop: 0.0, wig: 0.25, kids: 0, taper: 0.4 }] },
  zao: { leafFrom: 2, H: 5.5, r0: 0.18, leaf: 0.85, leafDense: 4.5, levels: 3, zig: 0.55,
    L: [{ len: 1.7, trop: 0.4, wig: 0.15, kids: 3, kidAng: 45, taper: 0.7 },
        { len: 2.4, ang: 45, trop: 0.15, wig: 0.25, side: 0.6, sideAng: 55, kids: 2, taper: 0.45 },
        { len: 1.4, ang: 50, trop: 0.05, wig: 0.35, side: 0.9, sideAng: 55, kids: 2, taper: 0.4 },
        { len: 0.6, ang: 55, trop: 0.0, wig: 0.4, kids: 0, taper: 0.4 }] },
  liu: { leafFrom: 2, H: 8, r0: 0.38, leaf: 0.8, leafDense: 4.5, levels: 2, weep: true,
    L: [{ len: 2.6, trop: 0.4, wig: 0.1, kids: 5, kidAng: 33, taper: 0.7 },
        { len: 4.2, ang: 33, trop: 0.35, wig: 0.12, side: 0.9, sideAng: 45, kids: 3, taper: 0.4 },
        { len: 1.7, ang: 55, trop: -0.15, wig: 0.25, kids: 0, taper: 0.35 }] },
};

const UP = new THREE.Vector3(0, 1, 0);
function rotateAway(d, ang, az) {   // 从方向 d 偏开 ang 度，绕 d 转 az
  const t = Math.abs(d.y) < 0.9 ? UP : new THREE.Vector3(1, 0, 0);
  const p = new THREE.Vector3().crossVectors(d, t).normalize();
  p.applyAxisAngle(d, az);
  return d.clone().applyAxisAngle(p, THREE.MathUtils.degToRad(ang)).normalize();
}

// 返回 { B: {材质名: [几何]}, center, rTrunk }；坐标是世界坐标（x, 0, z 处种下）
export function buildTree(kind, x, z, seed = 1) {
  const S = SPEC[kind]; seedR = Math.floor(Math.abs(x * 7919 + z * 104729 + seed * 31)) % 2147483646 + 1; for (let i = 0; i < 5; i++) R();
  const B = { ['tb_' + kind]: [], ['tl_' + kind]: [] }; if (kind === 'liu') B.tl_liuC = [];
  const leafPts = [];
  const seg = (a, b, r1, r2) => {
    const L = a.distanceTo(b), rs = r1 > 0.12 ? 9 : r1 > 0.04 ? 6 : 4;
    const q = new THREE.CylinderGeometry(r2, r1, L * 1.02, rs, 1, true); q.translate(0, L / 2, 0);
    const uv = q.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * Math.max(1, Math.round(r1 * 2 * Math.PI / 0.35)), uv.getY(i) * L / 0.9);
    q.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(UP, b.clone().sub(a).normalize())); q.translate(a.x, a.y, a.z);
    B['tb_' + kind].push(q.toNonIndexed());
  };
  const card = (p, d, size, mat = 'tl_' + kind) => {   // 两片十字交叉的叶片卡，沿着 d 方向长出去
    const along = d.clone(), side = new THREE.Vector3().crossVectors(along, UP); if (side.lengthSq() < 1e-4) side.set(1, 0, 0); side.normalize();
    const roll = R() * Math.PI;
    for (const extra of [0, Math.PI / 2]) {
      const q = new THREE.PlaneGeometry(size, size); q.translate(0, size * 0.42, 0);
      q.rotateY(roll + extra);
      q.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(UP, along));
      q.translate(p.x, p.y, p.z); B[mat].push(q.toNonIndexed());
    }
    leafPts.push(p.clone());
  };
  // 柳条：从枝上垂下来，先往外一点再往下，四节的带子（两条十字交叉）
  const strand = (p, out) => {
    const tipY = 0.7 + R() * 1.8, len = Math.min(5.5, Math.max(1.2, p.y - tipY)), wd = 0.42, n = 5, pts = [];
    const o = out.clone().setY(0).normalize();
    for (let i = 0; i <= n; i++) { const t = i / n; pts.push(new THREE.Vector3(p.x + o.x * (0.35 * Math.sin(t * 1.6)) * (1 + R() * 0.3), Math.max(0.5, p.y - len * t * t * 0.4 - len * t * 0.6), p.z + o.z * (0.35 * Math.sin(t * 1.6)))); }
    for (const rot of [0, Math.PI / 2]) {
      const sideV = new THREE.Vector3(-o.z, 0, o.x).applyAxisAngle(UP, rot).multiplyScalar(wd / 2), pos = [], uvs = [];
      for (let i = 0; i < n; i++) {
        const a = pts[i], b = pts[i + 1], v0 = i / n, v1 = (i + 1) / n;
        const quad = [[a, -1, v0], [b, -1, v1], [b, 1, v1], [a, -1, v0], [b, 1, v1], [a, 1, v0]];
        for (const [P, s, v] of quad) { pos.push(P.x + sideV.x * s, P.y, P.z + sideV.z * s); uvs.push(s > 0 ? 1 : 0, 1 - v); }
      }
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2)); g.computeVertexNormals();
      B.tl_liu.push(g);
    }
    leafPts.push(pts[2]);
  };
  function grow(p, d, lvl, r0, lenScale = 1) {
    const P = S.L[lvl], len = P.len * lenScale * (0.85 + R() * 0.3), n = Math.max(2, Math.round(len / (lvl ? 0.45 : 0.7)));
    let pos = p.clone(), dir = d.clone(); const r1 = r0 * P.taper; let zigS = 1;
    for (let i = 1; i <= n; i++) {
      const t = i / n;
      dir.add(new THREE.Vector3((R() - 0.5) * P.wig, (R() - 0.5) * P.wig, (R() - 0.5) * P.wig)).add(new THREE.Vector3(0, P.trop * 0.12, 0));
      if (S.zig && lvl >= 1) { dir.applyAxisAngle(UP, zigS * S.zig * 0.5); zigS = -zigS; }   // 枣树：一折一折
      dir.normalize();
      const np = pos.clone().addScaledVector(dir, len / n), ra = r0 + (r1 - r0) * (i - 1) / n, rb = r0 + (r1 - r0) * t;
      if (ra > 0.008) seg(pos, np, ra, rb);
      // 沿途长侧枝
      const start = lvl === 0 ? (S.crownStart ?? 0) : 0.15 * len;
      if (lvl < S.levels && P.side && pos.y > start && (lvl > 0 || np.y > start)) {
        let m = P.side * len / n; while (m > 0) { if (R() < m) { const hf = lvl === 0 ? Math.pow(Math.max(0.12, 1 - np.y / S.H), 0.8) : 1; grow(np, rotateAway(dir, P.sideAng + (R() - 0.5) * 12, R() * Math.PI * 2), lvl + 1, Math.max(0.02, rb * 0.55), hf * (lvl === 0 ? 1.15 : 0.85)); } m -= 1; }
      }
      // 叶子：最后两级沿途挂叶片卡
      if (S.weep && lvl >= 1 && np.y > 3.4) { card(np, rotateAway(dir, 40, R() * 6.28), 1.6, 'tl_liuC'); if (lvl === 1 && R() < 0.6) strand(np, new THREE.Vector3(np.x - x, 0, np.z - z)); }
      if (lvl >= S.leafFrom) {
        const k = S.leafDense * len / n; let m = k; while (m > 0) { if (R() < m) { if (S.weep && lvl === S.levels) strand(np, new THREE.Vector3(np.x - x, 0, np.z - z)); else card(np, rotateAway(dir, 30 + R() * 50, R() * 6.28), S.leaf * (0.75 + R() * 0.5)); } m -= 1; }
      }
      pos = np;
    }
    if (lvl < S.levels && P.kids) {
      const az0 = R() * Math.PI * 2;
      for (let k = 0; k < P.kids; k++) grow(pos, rotateAway(dir, (P.kidAng ?? S.L[lvl + 1].ang) + (R() - 0.5) * 14, az0 + k * Math.PI * 2 / P.kids + (R() - 0.5) * 0.5), lvl + 1, r1 * (P.kids > 2 ? 0.75 : 0.8));
    } else if (lvl === S.levels) {
      if (S.weep) { for (let k = 0; k < 5; k++) strand(pos, new THREE.Vector3(pos.x - x + (R() - 0.5), 0, pos.z - z + (R() - 0.5))); card(pos, dir, 0.9, 'tl_liuC'); }
      else for (let k = 0; k < 2; k++) card(pos, rotateAway(dir, 20 + R() * 30, R() * 6.28), S.leaf * (0.9 + R() * 0.4));
    }
  }
  const lean = new THREE.Vector3((R() - 0.5) * 0.08, 1, (R() - 0.5) * 0.08).normalize();
  grow(new THREE.Vector3(x, 0, z), lean, 0, S.r0);
  // 根部稍微放大一圈（根颈）
  const flare = new THREE.CylinderGeometry(S.r0 * 1.05, S.r0 * 1.45, 0.45, 10, 1, true); flare.translate(x, 0.22, z); B['tb_' + kind].push(flare.toNonIndexed());
  // 叶片法线一律朝树冠外：看起来像一团有体积的叶子，而不是一片片纸
  const c = new THREE.Vector3(); for (const p of leafPts) c.add(p); c.divideScalar(Math.max(1, leafPts.length)); c.y -= kind === 'yang' ? 0 : 0.8;
  for (const m of Object.keys(B)) if (m.startsWith('tl_')) for (const g of B[m]) {
    const pa = g.attributes.position, nr = new Float32Array(pa.count * 3), v = new THREE.Vector3();
    for (let i = 0; i < pa.count; i++) {
      v.set(pa.getX(i) - c.x, (pa.getY(i) - c.y) * (kind === 'yang' ? 0.35 : 1), pa.getZ(i) - c.z).normalize(); v.y = v.y * 0.7 + 0.3; v.normalize();
      nr[i * 3] = v.x; nr[i * 3 + 1] = v.y; nr[i * 3 + 2] = v.z;
    }
    g.setAttribute('normal', new THREE.BufferAttribute(nr, 3));
  }
  return { B, center: c, r: S.r0 };
}

// 远看的简模：树干 + 一两团冠（形状按树种）
export function lowTree(kind, x, z) {
  const B = {}, put = (m, g) => (B[m] ||= []).push(g.index ? g.toNonIndexed() : g);
  const S = { yang: [6.5, 1.5, 9, 3.2], liu: [2.6, 3.4, 4.8, 0.85], yu: [3.0, 4.2, 6.2, 0.6], huai: [2.6, 3.6, 5.6, 0.75], zao: [1.7, 2.0, 3.6, 0.8] }[kind];
  const t = new THREE.CylinderGeometry(S[0] > 5 ? 0.12 : 0.18, 0.3, S[0], 5); t.translate(x, S[0] / 2, z); put('tb_' + kind, t);
  const f = new THREE.IcosahedronGeometry(S[1], 1); f.scale(1, S[3], 1); f.translate(x, S[2], z); put('lw_' + kind, f);
  return B;
}
export const LOWCOL = { lw_yang: '#6a8c42', lw_liu: '#9aab4e', lw_yu: '#3d5530', lw_huai: '#4f6b38', lw_zao: '#5b7a34' };
