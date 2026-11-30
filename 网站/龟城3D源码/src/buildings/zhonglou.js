import * as THREE from 'three';
import * as T from '../textures.js';
import { eaveRing, gableRoof, dougongBand } from '../roof.js';
import { box, columnsRect, beamRect, wallsRect, archBlock } from '../parts.js';

// 钟楼 —— 东西大街西段，与鼓楼东西相望
// 依据：韩众城《浑源古城的历史传承及遗存》（四）：万历《城池图》东西大街正中已标钟楼；
//       「城内东西大街穿过钟楼和鼓楼楼洞」；上世纪五十年代与鼓楼先后拆除。
//       乾隆《州城全图》：钟楼画作券洞墩台上的两层楼阁，与鼓楼同式。
// 楼已无存、亦无照片，尺寸与形制按州志图及晋北明清钟楼常制推定（墩台券洞 + 重檐歇山楼阁 + 悬钟）。
// 本地坐标：券洞沿 z 穿过（rotY 使其对准东西大街）。
const HB = 6.5, BW = 4.8, AW = 1.8, SP = 3.0;  // 墩台高、半宽、洞半宽、起拱
const EX = 3.9, JX = 2.7;                       // 一层檐柱、二层（金柱）半宽
const y1 = HB + 0.25, h1 = 3.6, y2 = y1 + h1 + 1.15, h2 = 2.7;

function build(M) {
  const layers = [];
  const L = (name, desc, fn) => { const g = new THREE.Group(); g.name = name; fn(g); layers.push({ group: g, name, desc }); };

  L('墩台与券洞', '钟楼也「骑」在东西大街上：下面是青砖墩台，正中一个券洞，车马行人从楼下穿过。它在鼓楼西边，两座楼一东一西，把大街分成三段。', g => {
    g.add(archBlock(BW, BW, HB, AW, SP, M.brick, T.boxUV));
    for (const s of [-1, 1]) g.add(box(BW - AW + 0.15, 0.6, 2 * BW + 0.2, M.stone, s * (AW + (BW - AW) / 2), 0.3, 0));
    for (const s of [-1, 1]) { const a = new THREE.Mesh(new THREE.TorusGeometry(AW + 0.22, 0.22, 6, 24, Math.PI), M.stone); a.position.set(0, SP, s * (BW + 0.02)); a.scale.z = 0.4; g.add(a); }
    g.add(box(2 * BW + 0.3, 0.18, 2 * BW + 0.3, M.brickDark, 0, HB - 0.3));
    g.add(box(2 * BW + 0.5, 0.18, 2 * BW + 0.5, M.brickDark, 0, HB - 0.12));
    g.add(box(2 * AW, 0.05, 2 * BW + 0.2, M.paving, 0, 0.12, 0));
    const sec = new THREE.Shape(); sec.moveTo(-BW, SP + AW); sec.lineTo(BW, SP + AW); sec.lineTo(BW, HB); sec.lineTo(-BW, HB);
    const sm = new THREE.Mesh(new THREE.ShapeGeometry(sec), M.section); T.boxUV(sm.geometry, 1.2); sm.rotation.y = -Math.PI / 2; sm.position.x = 0.02; sm.name = 'section'; sm.visible = false; g.add(sm);
  });

  L('登楼台阶', '墩台一侧贴墙砌一道石阶，打钟的人从这里上到楼上。', g => {
    const X0 = -BW - 1.5, run = 8.4;
    const sh = new THREE.Shape(); sh.moveTo(BW - run, 0); sh.lineTo(BW, HB); sh.lineTo(BW, 0); sh.lineTo(BW - run, 0);
    // 沿 z 方向上升：shape 的 x → z，挤出方向 → x
    const geo = new THREE.ExtrudeGeometry(sh, { depth: 1.5, bevelEnabled: false }); geo.rotateY(-Math.PI / 2); geo.translate(X0 + 1.5, 0, 0);
    // rotateY(-90°)：(x,y,z)→(-z, y, x)，所以 shape 的 x 变成 z，挤出 [0,1.5] 变成 x∈[-1.5,0]
    geo.computeVertexNormals(); T.boxUV(geo, 2); g.add(new THREE.Mesh(geo, M.brick));
    const n = 30; for (let i = 0; i < n; i++) { const t = (i + 1) / n; g.add(box(1.3, 0.05, run / n + 0.02, M.stone, X0 + 0.75, HB * t + 0.03, BW - run + run * t - run / n / 2)); }
    const r = new THREE.Shape(); r.moveTo(BW - run, 0); r.lineTo(BW, HB); r.lineTo(BW, HB + 0.9); r.lineTo(BW - run, 0.9); r.lineTo(BW - run, 0);
    const rg = new THREE.ExtrudeGeometry(r, { depth: 0.25, bevelEnabled: false }); rg.rotateY(-Math.PI / 2); rg.translate(X0 + 0.25, 0, 0); rg.computeVertexNormals(); T.boxUV(rg, 2); g.add(new THREE.Mesh(rg, M.brick));
  });

  L('台顶宇墙', '台顶四周砌矮宇墙，只在台阶上来的那个角留一个口子。', g => {
    g.add(box(2 * BW - 0.6, 0.06, 2 * BW - 0.6, M.stone, 0, HB + 0.03, 0));
    g.add(box(2 * BW, 0.9, 0.4, M.brick, 0, HB + 0.45, -BW + 0.2));
    g.add(box(2 * BW, 0.9, 0.4, M.brick, 0, HB + 0.45, BW - 0.2));
    g.add(box(0.4, 0.9, 2 * BW, M.brick, BW - 0.2, HB + 0.45, 0));
    g.add(box(0.4, 0.9, 2 * BW - 1.9, M.brick, -BW + 0.2, HB + 0.45, -0.95)); // 西沿留口（z 靠 +BW 一端）
  });

  L('一层柱子与门窗', '台上盖一座方形楼阁，四面各三开间，周围一圈红柱。朝台阶的一面开门。', g => {
    g.add(box(2 * EX + 1.0, 0.25, 2 * EX + 1.0, M.stone, 0, HB + 0.12, 0));
    g.add(columnsRect(EX, EX, 3, 3, y1, h1, 0.2, M));
    g.add(columnsRect(JX, JX, 3, 3, y1, y2 + h2 - y1, 0.24, M));
    g.add(wallsRect(JX, JX, 3, 3, y1 + 0.15, h1 - 0.5, M));
  });

  L('大铁钟', '楼里木架上吊着一口大铁钟，旁边挂一根撞木。清晨撞钟，城门开启；傍晚擂鼓，城门关闭——这就是「晨钟暮鼓」。（钟的大小是推想的，原钟下落不明。）', g => {
    const iron = new THREE.MeshStandardMaterial({ color: '#3a3936', roughness: 0.45, metalness: 0.6 });
    const prof = [[0.0, 0], [0.95, 0], [0.98, 0.12], [0.88, 0.3], [0.78, 0.7], [0.74, 1.2], [0.7, 1.55], [0.55, 1.75], [0.3, 1.85], [0.0, 1.88]].map(([r, y]) => new THREE.Vector2(r, y));
    const bell = new THREE.Mesh(new THREE.LatheGeometry(prof, 32), iron); bell.position.set(0, y1 + 0.9, 0); g.add(bell);
    for (let i = 0; i < 3; i++) { const b = new THREE.Mesh(new THREE.TorusGeometry(0.78 - i * 0.02, 0.025, 6, 32), iron); b.rotation.x = Math.PI / 2; b.position.set(0, y1 + 1.4 + i * 0.25, 0); g.add(b); }
    const knob = new THREE.Mesh(new THREE.TorusGeometry(0.18, 0.06, 8, 16), iron); knob.position.set(0, y1 + 2.9, 0); g.add(knob);
    for (const s of [-1, 1]) g.add(box(0.22, 3.2, 0.22, M.beamRaw, s * 1.4, y1 + 1.6, 0));
    g.add(box(3.1, 0.26, 0.26, M.beamRaw, 0, y1 + 3.1, 0));
    const log = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.13, 1.8, 10), M.wood); log.rotation.z = Math.PI / 2; log.position.set(1.95, y1 + 1.3, 0); g.add(log);
    for (const dx of [1.4, 2.5]) g.add(box(0.03, 1.8, 0.03, M.beamRaw, dx, y1 + 2.2, 0));
  });

  L('一层斗拱与下檐', '檐柱上架彩画额枋和斗拱，挑出第一重屋檐，四角起翘。', g => {
    g.add(beamRect(EX, EX, 3, 3, y1 + h1 - 0.45, 0.45, 0.28, M));
    g.add(dougongBand({ half: EX, y: y1 + h1 + 0.1, perSide: 6, s: 0.5 }, M));
    g.add(eaveRing({ Wo: EX + 1.5, Wi: JX + 0.05, yo: y1 + h1 + 0.65, yi: y2 + 0.2, flare: 0.55, lift: 0.65 }, M));
  });

  L('二层楼身', '二层小一圈，四面隔扇窗，额枋上挂着匾「鐘樓」。', g => {
    g.add(box(2 * JX + 0.4, 0.22, 2 * JX + 0.4, M.wood, 0, y2 - 0.1));
    g.add(wallsRect(JX, JX, 3, 3, y2 + 0.1, h2 - 0.55, M));
    g.add(beamRect(JX, JX, 3, 3, y2 + h2 - 0.42, 0.42, 0.26, M));
    for (const s of [-1, 1]) { const p = new THREE.Mesh(new THREE.PlaneGeometry(1.7, 0.6), M.plaqueZL); p.position.set(0, y2 + h2 - 0.85, s * (JX + 0.14)); if (s < 0) p.rotation.y = Math.PI; g.add(p); }
  });

  L('二层斗拱', '第二圈斗拱托着屋顶。', g => {
    g.add(dougongBand({ half: JX, y: y2 + h2 + 0.06, perSide: 4, s: 0.45 }, M));
  });

  const yR0 = y2 + h2 + 0.95, yR1 = yR0 + 1.9;
  L('屋顶梁架', '屋顶里的梁、瓜柱和檩条。', g => {
    for (const x of [-JX, 0, JX]) { g.add(box(0.24, 0.34, 2 * JX, M.beamRaw, x, yR0 - 0.35, 0)); g.add(box(0.2, 1.2, 0.2, M.beamRaw, x, yR0 + 0.75, 0)); }
    for (const [z, y] of [[0, yR1 - 0.12], [JX * 0.5, yR0 + 0.7], [-JX * 0.5, yR0 + 0.7]]) { const c = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 2 * JX + 0.8, 8), M.beamRaw); c.rotation.z = Math.PI / 2; c.position.set(0, y, z); g.add(c); }
  });

  L('歇山顶', '最上面是歇山顶，绿琉璃瓦、正脊两端立鸱吻。', g => {
    g.add(eaveRing({ Wo: JX + 1.6, Wi: JX - 0.35, yo: yR0 - 0.7, yi: yR0 + 0.15, flare: 0.55, lift: 0.7 }, M));
    g.add(gableRoof({ half: JX - 0.45, w: JX - 0.4, y0: yR0 + 0.05, y1: yR1, axis: 'x' }, M));
  });

  layers.forEach(l => l.group.traverse(o => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } }));
  return { layers, height: yR1 + 1 };
}

export default {
  walkStart: [0, 0, 22],              // 步行游览的出发点（本地坐标）
  id: 'zhonglou',
  name: '钟楼',
  era: '明万历以前已建；1950 年代拆除；未复建，按州志图复原',
  rotY: Math.PI / 2,               // 券洞对准东西大街
  build,
  cam: { near: [36, 12, 9], targetY: 8, explode: [56, 30, 16], explodeTargetY: 18 },
  nightLights: { r: 13, h: 10 },
  plaza: [26, 18],
};
