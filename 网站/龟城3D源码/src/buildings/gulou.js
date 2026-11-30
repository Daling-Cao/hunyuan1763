import * as THREE from 'three';
import * as T from '../textures.js';
import { eaveRing, gableRoof, dougongBand } from '../roof.js';

// 鼓楼尺寸（米，依照片比例估算）
export const D = {
  B: 5.6, HB: 7.2,               // 墩台半宽、高
  archW: 2.0, archSpring: 3.4,   // 券洞半宽、起拱高（拱顶 5.4）
  W2: 4.2, y2: 7.2, h2: 3.8,     // 二层楼身半宽、底高、高
  W3: 3.0, y3: 12.4, h3: 2.2,    // 三层
};

const box = (w, h, d, m, x = 0, y = 0, z = 0) => { const o = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); o.position.set(x, y, z); return o; };
const cyl = (r, h, m, x, y, z, seg = 14) => { const o = new THREE.Mesh(new THREE.CylinderGeometry(r, r * 1.04, h, seg), m); o.position.set(x, y + h / 2, z); return o; };

// 沿方形四边，按开间位置放东西
function ringPositions(half, bays) {
  // 返回每条边上的柱位（含角柱）
  const ps = []; for (let i = 0; i <= bays; i++) ps.push(-half + 2 * half * i / bays);
  return ps;
}

function columnsRing(half, bays, y, h, r, M) {
  const g = new THREE.Group(); const ps = ringPositions(half, bays);
  const seen = new Set();
  for (const a of ps) for (const b of [-half, half]) {
    for (const [x, z] of [[a, b], [b, a]]) {
      const key = `${x.toFixed(2)},${z.toFixed(2)}`; if (seen.has(key)) continue; seen.add(key);
      g.add(cyl(r, h, M.column, x, y, z));
      g.add(cyl(r * 1.5, 0.18, M.stone, x, y, z)); // 柱础
    }
  }
  return g;
}

// 每开间一块彩画额枋
function beamRing(half, bays, y, h, d, M) {
  const g = new THREE.Group(); const ps = ringPositions(half, bays); const L = 2 * half / bays;
  for (let k = 0; k < 4; k++) for (let i = 0; i < bays; i++) {
    const c = (ps[i] + ps[i + 1]) / 2;
    const b = box(L, h, d, i % 2 ? M.caihua1 : M.caihua0);
    const ang = k * Math.PI / 2; b.rotation.y = ang;
    b.position.set(Math.sin(ang) * half + Math.cos(ang) * c, y + h / 2, Math.cos(ang) * half - Math.sin(ang) * c);
    g.add(b);
  }
  // 平板枋
  for (let k = 0; k < 4; k++) {
    const b = box(2 * half + d, 0.12, d * 1.3, M.band); const ang = k * Math.PI / 2; b.rotation.y = ang;
    b.position.set(Math.sin(ang) * half, y + h + 0.06, Math.cos(ang) * half); g.add(b);
  }
  return g;
}

// 隔扇墙：每开间放窗
function windowWalls(half, bays, y, h, M, plaqueSide = null) {
  const g = new THREE.Group(); const ps = ringPositions(half, bays); const L = 2 * half / bays;
  for (let k = 0; k < 4; k++) for (let i = 0; i < bays; i++) {
    const c = (ps[i] + ps[i + 1]) / 2; const ang = k * Math.PI / 2;
    const leaves = 4;
    const geo = new THREE.BoxGeometry(L, h - 0.1, 0.16);
    const uv = geo.attributes.uv; for (let j = 0; j < uv.count; j++) uv.setX(j, uv.getX(j) * leaves);
    const mat = M.window;
    const p = new THREE.Mesh(geo, mat); p.rotation.y = ang;
    const inset = half - 0.06;
    p.position.set(Math.sin(ang) * inset + Math.cos(ang) * c, y + h / 2 + 0.05, Math.cos(ang) * inset - Math.sin(ang) * c);
    g.add(p);
    // 门框 / 抱框
    for (const s of [-1, 1]) {
      const f = box(0.12, h, 0.2, M.column); f.rotation.y = ang;   // 抱框比隔扇厚，前后面错开 2 厘米
      const cc = c + s * (L / 2 - 0.2);
      f.position.set(Math.sin(ang) * inset + Math.cos(ang) * cc, y + h / 2, Math.cos(ang) * inset - Math.sin(ang) * cc); g.add(f);
    }
  }
  return g;
}

function addPlaque(g, mat, w, h, x, y, z, rotY) { const p = new THREE.Mesh(new THREE.PlaneGeometry(w, h), mat); p.position.set(x, y, z); p.rotation.y = rotY; g.add(p); }

function buildTower(M) {
  const layers = [];
  const L = (name, desc, build) => { const g = new THREE.Group(); g.name = name; build(g); layers.push({ group: g, name, desc }); };
  const { B, HB, archW, archSpring, W2, y2, h2, W3, y3, h3 } = D;

  // ① 墩台
  L('墩台与券洞', '青砖砌筑的高台，底下开一个半圆拱的门洞（券洞）。东西大街就从洞里穿过，车马行人从楼下走，所以叫「骑街楼」。', g => {
    const shape = new THREE.Shape();
    shape.moveTo(-B, 0); shape.lineTo(B, 0); shape.lineTo(B, HB); shape.lineTo(-B, HB); shape.lineTo(-B, 0);
    const hole = new THREE.Path();
    hole.moveTo(-archW, 0); hole.lineTo(-archW, archSpring); hole.absarc(0, archSpring, archW, Math.PI, 0, true); hole.lineTo(archW, 0); hole.lineTo(-archW, 0);
    shape.holes.push(hole);
    const geo = new THREE.ExtrudeGeometry(shape, { depth: 2 * B, bevelEnabled: false, curveSegments: 24 });
    geo.translate(0, 0, -B); geo.rotateY(Math.PI / 2); geo.computeVertexNormals(); T.boxUV(geo, 2);
    const m = new THREE.Mesh(geo, M.brick); g.add(m);
    // 石基座
    for (const s of [-1, 1]) {
      const sb = box(2 * B + 0.3, 0.7, B - archW + 0.15, M.stone, 0, 0.35, s * (archW + (B - archW) / 2 + 0.05)); g.add(sb);
    }
    // 拱券石圈
    for (const s of [-1, 1]) {
      const arc = new THREE.Mesh(new THREE.TorusGeometry(archW + 0.25, 0.25, 6, 24, Math.PI), M.stone);
      arc.position.set(s * (B + 0.02), archSpring, 0); arc.rotation.y = Math.PI / 2; arc.scale.z = 0.4; g.add(arc);
      // 洞口红门（敞开贴在洞壁）
      for (const t of [-1, 1]) g.add(box(archW * 0.95, archSpring + 0.6, 0.1, M.door, s * (B - 0.6 - archW * 0.48), (archSpring + 0.6) / 2, t * (archW - 0.08)));
    }
    // 叠涩檐口
    g.add(box(2 * B + 0.3, 0.18, 2 * B + 0.3, M.brickDark, 0, HB - 0.36));
    g.add(box(2 * B + 0.5, 0.18, 2 * B + 0.5, M.brickDark, 0, HB - 0.18));
    // 券洞里的路面
    g.add(box(2 * B + 0.2, 0.05, 2 * archW, M.paving, 0, 0.12, 0));
    // 剖切面（只在剖切模式显示）
    const sec = new THREE.Shape(); sec.moveTo(-B, archSpring + archW); sec.lineTo(B, archSpring + archW); sec.lineTo(B, HB); sec.lineTo(-B, HB); sec.lineTo(-B, archSpring + archW);
    const sg = new THREE.ShapeGeometry(sec); T.boxUV(sg, 1.2);
    const sm = new THREE.Mesh(sg, M.section); sm.name = 'section'; sm.visible = false; sm.position.z = -0.01; g.add(sm);
  });

  // ② 下檐斗拱与额枋
  L('下檐斗拱', '墩台顶上一圈彩画额枋，上面排着斗拱。斗拱是一层层木块（斗）和木臂（栱）叠起来的，把屋檐挑出去，又能在地震时像弹簧一样缓冲。', g => {
    g.add(beamRing(B - 0.1, 3, HB - 0.05, 0.42, 0.3, M));
    g.add(dougongBand({ half: B - 0.1, y: HB + 0.45, perSide: 6, s: 0.62, out: 1 }, M));
  });

  // ③ 下檐屋面
  L('下檐（第一重檐）', '绿色琉璃瓦铺的腰檐，围着墩台顶一圈。檐角向上翘起，叫「起翘」，角上的小兽是「走兽」，用来护住瓦钉。', g => {
    g.add(eaveRing({ Wo: B + 1.15, Wi: W2 + 0.05, yo: HB + 1.0, yi: HB + 2.0, flare: 0.55, lift: 0.55 }, M));
  });

  // ④ 二层楼板与大鼓
  L('二层楼板与大鼓', '楼里铺着木楼板，正中放一面大鼓。古时候按时辰击鼓报时：「晨钟暮鼓」，傍晚擂鼓，城门就要关了。', g => {
    g.add(box(2 * W2 + 0.4, 0.25, 2 * W2 + 0.4, M.wood, 0, y2 + 0.12));
    // 楼板下的楞木
    for (let i = -3; i <= 3; i++) g.add(box(0.2, 0.25, 2 * W2, M.beamRaw, i * 1.2, y2 - 0.12));
    // 大鼓 + 鼓架
    const drum = new THREE.Group();
    const body = new THREE.Mesh(new THREE.CylinderGeometry(0.95, 0.95, 1.1, 32, 1, true), M.drumBody);
    const bulge = new THREE.Mesh(new THREE.SphereGeometry(1.0, 32, 16), M.drumBody); bulge.scale.set(1, 0.6, 1);
    drum.add(bulge);
    for (const s of [-1, 1]) {
      const head = new THREE.Mesh(new THREE.CircleGeometry(0.9, 32), M.drumHead); head.position.y = s * 0.6; head.rotation.x = -s * Math.PI / 2; drum.add(head);
      const ring = new THREE.Mesh(new THREE.TorusGeometry(0.9, 0.04, 6, 32), M.gold); ring.position.y = s * 0.57; ring.rotation.x = Math.PI / 2; drum.add(ring);
    }
    drum.add(body); drum.rotation.z = Math.PI / 2; drum.position.set(0, y2 + 1.55, 0); g.add(drum);
    const st = new THREE.Group();
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) st.add(box(0.12, 1.2, 0.12, M.column, sx * 0.55, y2 + 0.85, sz * 0.75));
    st.add(box(1.3, 0.12, 0.12, M.column, 0, y2 + 1.0, 0.75)); st.add(box(1.3, 0.12, 0.12, M.column, 0, y2 + 1.0, -0.75));
    g.add(st);
    // 鼓槌
    for (const s of [-1, 1]) { const b = box(0.06, 0.06, 0.7, M.wood, 0.9 * s, y2 + 1.1, 0.95); b.rotation.x = 0.3; g.add(b); }
    // 楼梯（通三层）
    const steps = 14;
    for (let i = 0; i < steps; i++) g.add(box(0.9, 0.06, 0.32, M.wood, 2.3 + 0, y2 + 0.3 + i * (y3 - y2 - 0.4) / steps, -3.6 + i * 0.32 * 0.85));
    for (const s of [-1, 1]) {
      const rail = box(0.08, 0.08, 5.3, M.beamRaw, 2.3 + s * 0.48, (y2 + y3) / 2 + 0.2, -1.6); rail.rotation.x = -Math.atan2(y3 - y2, steps * 0.32 * 0.85); g.add(rail);
    }
  });

  // ⑤ 通柱（金柱）
  L('金柱（通柱）', '楼里四根粗大的金柱从二层一直通到三层，是整座楼的「脊梁骨」。外圈檐柱只管二层，三层就坐在这几根通柱上。', g => {
    g.add(columnsRing(W3, 1, y2 + 0.25, y3 - y2 + h3 - 0.25, 0.26, M));
  });

  // ⑥ 二层檐柱与隔扇
  L('二层檐柱与隔扇窗', '二层四面各三开间，红色檐柱之间装满菱花格的隔扇窗，窗格里糊纸，阳光透进来是暖黄色的。', g => {
    g.add(columnsRing(W2, 3, y2 + 0.25, h2 - 0.25, 0.2, M));
    g.add(windowWalls(W2, 3, y2 + 0.25, h2 - 0.75, M));
    // 横匾
    for (const s of [-1, 1]) addPlaque(g, M.plaqueH, 2.0, 0.7, s * (W2 + 0.22), y2 + h2 - 0.9, 0, s > 0 ? Math.PI / 2 : -Math.PI / 2);
  });

  // ⑦ 二层额枋 + 斗拱
  L('二层额枋与斗拱', '檐柱顶上架着画满彩画的额枋（蓝绿底子、金色线条叫「旋子彩画」），再往上是第二圈斗拱。', g => {
    g.add(beamRing(W2, 3, y2 + h2 - 0.5, 0.5, 0.32, M));
    g.add(dougongBand({ half: W2, y: y2 + h2 + 0.12, perSide: 6, s: 0.6, out: 1 }, M));
  });

  // ⑧ 中檐
  L('中檐（第二重檐）', '第二重檐挑得最远、翘得最高，从下往上看像鸟展开翅膀，这就是「如鸟斯革，如翚斯飞」。', g => {
    g.add(eaveRing({ Wo: W2 + 1.75, Wi: W3 + 0.05, yo: y2 + h2 + 0.75, yi: y3 + 0.35, flare: 0.75, lift: 0.95, corner: 0.36 }, M));
  });

  // ⑨ 三层楼板与承重梁
  L('三层楼板与承重梁', '两根大梁搭在金柱上，上面铺楼板，三层就「坐」在这里。', g => {
    for (const s of [-1, 1]) g.add(box(2 * W3 + 0.3, 0.45, 0.35, M.beamRaw, 0, y3 - 0.1, s * W3));
    for (const s of [-1, 1]) g.add(box(0.35, 0.45, 2 * W3 + 0.3, M.beamRaw, s * W3, y3 - 0.1, 0));
    g.add(box(2 * W3 + 0.2, 0.2, 2 * W3 + 0.2, M.wood, 0, y3 + 0.2));
    // 楼梯口
    g.add(box(1.0, 0.22, 1.2, M.beamRaw, 2.3, y3 + 0.21, 0.9));
  });

  // ⑩ 三层楼身
  L('三层楼身', '最上面一层小一些，四面也是隔扇窗，四周檐柱之间挂着彩画额枋。', g => {
    g.add(windowWalls(W3, 3, y3 + 0.3, h3 - 0.75, M));   // 隔扇窗顶到额枋底为止，不和额枋重叠（防闪烁）
    g.add(beamRing(W3, 3, y3 + h3 - 0.45, 0.42, 0.28, M));
  });

  // ⑪ 三层斗拱
  L('三层斗拱', '第三圈斗拱托着最上面的屋顶。从下到上三圈斗拱，越往上越小越密。', g => {
    g.add(dougongBand({ half: W3, y: y3 + h3 + 0.05, perSide: 4, s: 0.55, out: 1 }, M));
  });

  // ⑫ 顶檐下半
  L('上檐（第三重檐）', '屋顶的下半部分是四面坡，四个角高高翘起。', g => {
    g.add(eaveRing({ Wo: W3 + 1.6, Wi: W3 - 0.25, yo: y3 + h3 + 0.7, yi: y3 + h3 + 1.75, flare: 0.65, lift: 0.85, corner: 0.38 }, M));
  });

  // ⑬ 梁架
  const yR0 = y3 + h3 + 1.65, yR1 = yR0 + 2.1;
  L('屋顶梁架', '屋顶里面是木头搭的三角形梁架：大梁上立短柱（瓜柱），短柱再托小梁，一层层把屋脊顶起来。瓦片全压在这些木头上。', g => {
    for (const ax of ['x', 'z']) for (const s of [-1, 0, 1]) {
      const span = 2 * (W3 - 0.2);
      const a = (w, h, d, y, off) => ax === 'x' ? box(w, h, d, M.beamRaw, 0, y, off) : box(d, h, w, M.beamRaw, off, y, 0);
      g.add(a(span, 0.32, 0.26, yR0 - 0.55, s * 1.2));            // 五架梁
      g.add(a(span * 0.55, 0.26, 0.22, yR0 + 0.45, s * 1.2));     // 三架梁
      const post = (h, y, off2) => ax === 'x' ? box(0.2, h, 0.2, M.beamRaw, off2, y, s * 1.2) : box(0.2, h, 0.2, M.beamRaw, s * 1.2, y, off2);
      g.add(post(1.0, yR0 - 0.05, span * 0.27)); g.add(post(1.0, yR0 - 0.05, -span * 0.27));
      g.add(post(1.2, yR0 + 1.1, 0));                               // 脊瓜柱
    }
    // 檩条
    for (const ax of ['x', 'z']) for (const [off, y] of [[0, yR1 - 0.1], [1.0, yR0 + 0.75], [-1.0, yR0 + 0.75], [2.0, yR0 + 0.05], [-2.0, yR0 + 0.05]]) {
      const c = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, 2 * W3 + 0.6, 10), M.beamRaw);
      if (ax === 'x') { c.rotation.z = Math.PI / 2; c.position.set(0, y, off); } else { c.rotation.x = Math.PI / 2; c.position.set(off, y, 0); }
      g.add(c);
    }
  });

  // ⑭ 十字歇山屋面
  L('十字歇山顶', '最上面是两个歇山顶十字交叉，四面都有一个三角形的山花，正面山花上挂着竖匾「鼓樓」。这种屋顶很华丽，一般用在角楼、钟鼓楼上。', g => {
    const w = W3 - 0.22;   // 两个歇山顶十字交叉：一个的檐口不能和另一个的山花在同一平面（防闪烁）
    g.add(gableRoof({ half: W3 - 0.1, w, y0: yR0 - 0.05, y1: yR1, axis: 'x', plaque: M.plaqueV }, M));
    g.add(gableRoof({ half: W3 - 0.1, w, y0: yR0 - 0.05, y1: yR1, axis: 'z' }, M));
  });

  // ⑮ 宝顶
  L('宝顶', '十字脊交汇的地方立着一个葫芦形宝顶，是整座楼的最高点，离地约 21 米。', g => {
    const pts = [];
    const prof = [[0, 0], [0.35, 0], [0.38, 0.12], [0.22, 0.25], [0.3, 0.45], [0.42, 0.65], [0.3, 0.9], [0.14, 1.0], [0.2, 1.15], [0.24, 1.3], [0.15, 1.45], [0.04, 1.62], [0.05, 1.85], [0, 1.95]];
    for (const [r, y] of prof) pts.push(new THREE.Vector2(r, y));
    const lathe = new THREE.Mesh(new THREE.LatheGeometry(pts, 24), M.gold); lathe.position.y = yR1 + 0.3; g.add(lathe);
    g.add(cyl(0.45, 0.35, M.ridge, 0, yR1 + 0.02, 0));
  });

  layers.forEach((l, i) => {
    l.group.traverse(o => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
    l.index = i;
  });
  return { layers, height: yR1 + 2.3 };
}

// ———— 注册信息：主程序靠这个对象认识这座建筑 ————
export default {
  id: 'gulou',
  name: '鼓楼',
  era: '约建于明末清初；1950 年代拆除；近年原址新建',
  rotY: 0,                       // 券洞东西向，大街从楼下穿过
  build: buildTower,
  cam: { near: [30, 14, 34], targetY: 12, explode: [62, 40, 70], explodeTargetY: 29 },
  nightLights: { r: 14, h: 13 },
  plaza: [34, 22],
};
