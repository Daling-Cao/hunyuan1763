import * as THREE from 'three';
import * as T from '../textures.js';
import { eaveRing, gableRoof, dougongBand } from '../roof.js';
import { box, cyl, columnsRect, beamRect, wallsRect, archBlock, doorPair, wallWithHoles, openBays } from '../parts.js';

// 北极阁（真武庙 / 玄武庙）—— 北城墙正中的「虚门」
// 依据：
//   · 百度百科「浑源龟城」：北城墙正中建北极阁（内祀真武大帝），不设通行门，为虚门；
//     阁内塑一脚踩龟、一脚踏蛇的真武大帝像；阁后墙下一株粗大的白枸杞树，枝伸出城墙外，象征龟尾。
//   · 韩众城《浑源古城的历史传承及遗存》：乾隆时北城墙中段的真武大帝庙「相当于一座规格高级的城楼」，城内有台阶可上；
//     石桥巷是全城中轴线，北端止于真武庙。
//   · 乾隆《州城全图》：城内贴北城墙砌一座大砖台，台前正中一道长阶，通到台身上的小券门（门上有门罩）；
//     台顶有院墙、山门和东西配房，正中是两层重檐的阁，顶有宝顶。
//   · 乾隆《浑源州志》图版《北极阁》（古图/拼合/图08_北极阁.jpg，2026-11-11 按此图修改）：
//     - 台阶不是从台前直直伸出去，而是贴着台身南面斜着往上爬：脚下一座小门楼，爬到台身大半腰的券门，券门外有带屋顶的门罩；
//     - 台顶三面（东、北、西）是一人多高、带垛口的砖墙，像一座小城；朝城里一面是矮院墙，墙上正中一座门楼、两边各一座小门；
//     - 院子东西各有一座两层小楼，下层是券门，和两边城墙顶的马道相通（州志卷首图说「东西两侧各添一座两层角楼」）；
//     - 东西两侧是配房；正中的阁两层重檐，上层歇山，正脊中间宝顶、两边各一座小宝塔、两头鸱吻。
//     木刻图不讲比例，各部分尺寸仍是估的。
// 台高取与城墙同高（图上台顶与墙顶平齐），阁的开间、层高按晋北明清楼阁常制推定。
// 本地坐标：城墙沿 x，-z 朝城外（北），+z 朝城内（南）。城墙厚 z∈[-5,5]。
const H = 12.5;
const TX = 15, ZF = 19;          // 台：半宽、前沿（向城内伸出）
const DX = 1.6;                  // 台内梯道半宽
const YD = 8;                    // 台身券门门槛高（外台阶通到这里）
const ZS0 = 8, ZS1 = 16.2;       // 台内梯道：顶端出口 z、底端 z
const ZC0 = 13.5;                  // 梯道顶上方的盖板起点（盖板 z∈[ZC0, ZF-0.6]）
const SW = 3.0, PT = 0.45;       // 贴墙磴道：踏步宽、外侧栏墙厚（磴道 z∈[ZF, ZF+SW]，栏墙再往外 PT）
const LX0 = -2.4, LX1 = 2.2;     // 券门前的平台 x 范围；磴道从 LX1 往东往下
const SLOPE = 0.72, XF = LX1 + YD / SLOPE;   // 磴道坡度、脚下 x
const WT = 0.6, WH = 3.0;        // 台顶垛墙：厚、高（再加垛口 0.9）
const ZW = 16;                   // 台顶前院墙（三座门楼）中线 z；墙外到台边是一条窄平台
const XI = TX - WT;              // 东西垛墙内皮

function build(M0) {
  const M = M0; // 庙宇用琉璃（默认材质）
  const layers = [];
  const L = (name, desc, fn) => { const g = new THREE.Group(); g.name = name; fn(g); layers.push({ group: g, name, desc }); };
  const brick = (x0, x1, y0, y1, z0, z1) => { const b = box(x1 - x0, y1 - y0, z1 - z0, M.brick, (x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2); T.boxUV(b.geometry, 2); return b; };
  // 剖切面（沿 x=0 切开时显示），pts 为 [z, y] 多边形
  const cap = (g, pts) => {
    const sh = new THREE.Shape(); pts.forEach(([z, y], i) => i ? sh.lineTo(-z, y) : sh.moveTo(-z, y));
    const m = new THREE.Mesh(new THREE.ShapeGeometry(sh), M.section); T.boxUV(m.geometry, 1.2);
    m.rotation.y = Math.PI / 2; m.position.x = -0.03; m.name = 'section'; m.visible = false; g.add(m);
  };

  // ① 高台
  L('高台（墩台）', '北城墙不开城门，而是在城墙里侧贴着砌起一座大砖台，和城墙一样高（约 12.5 米），上面建庙。从城外看，它就像一座只有城楼、没有门洞的城门，叫「虚门」——乌龟城的北边是玄武的位置，所以不开门。', g => {
    g.add(brick(-TX, -DX, 0, H, -5, ZF)); g.add(brick(DX, TX, 0, H, -5, ZF));
    g.add(brick(-DX, DX, 0, YD, -5, ZF));            // 梯道下面的实心
    g.add(brick(-DX, DX, YD, H, -5, ZS0));           // 梯道后面的实心
    g.add(brick(-DX, DX, 11.7, H, ZC0, ZF - 0.6));   // 梯道口上的盖板
    // 台口两道挑出的砖檐：只沿四周砌一圈（原来是整块板，正好横在台里暗梯的头顶上，人上不去）
    for (const [e, y] of [[0.2, H - 0.4], [0.35, H - 0.2]]) {
      g.add(box(2 * TX + 2 * e, 0.2, 0.5 + e, M.brickDark, 0, y, ZF - 0.5 + (0.5 + e) / 2));   // 里皮不和券门墙的里皮重合
      g.add(box(2 * TX + 2 * e, 0.2, 0.6 + e, M.brickDark, 0, y, -5 - e + (0.6 + e) / 2));
      for (const s of [-1, 1]) g.add(box(0.6 + e, 0.2, ZF - 5 - 1.2 + 0.0, M.brickDark, s * (TX - 0.6 + (0.6 + e) / 2), y, (ZF - 0.6 + -5 + 0.6) / 2));
    }
    g.add(box(2 * TX + 0.4, 0.8, ZF + 5.4, M.stone, 0, 0.4, (ZF - 5) / 2)); // 石基
    cap(g, [[-5, 0], [ZF, 0], [ZF, YD], [ZS0, YD], [ZS0, H], [-5, H]]);
    cap(g, [[ZC0, 11.7], [ZF - 0.6, 11.7], [ZF - 0.6, H], [ZC0, H]]);
  });

  // ② 登台梯道
  L('登台磴道与券门', '州志里的《北极阁》图画得很清楚：台阶不是直直伸出来的，而是贴着高台的南墙斜着往上爬。从东边脚下的小门楼进去，一路往西上，爬到台身大半腰的一个小券门，门外有带屋顶的门罩。钻进券门，台子肚子里还有一段暗梯，从院子里冒出来。', g => {
    // 券门前的平台
    g.add(brick(LX0, LX1, 0, YD, ZF, ZF + SW));
    g.add(box(LX1 - LX0, 0.08, SW - 0.1, M.stone, (LX0 + LX1) / 2, YD + 0.04, ZF + 0.1 + (SW - 0.1) / 2));
    // 贴着台身往东下去的磴道：每级一个实心石块（台阶下面是实的）
    const n = Math.round(YD / 0.2), r = (XF - LX1) / n;
    for (let k = 0; k < n; k++) { const top = YD * (n - k) / n; g.add(box(r, top, SW, M.stone, LX1 + (k + 0.5) * r, top / 2, ZF + SW / 2)); }
    // 外侧栏墙：顺着台阶斜上去，高出踏步约 1 米
    { const sh = new THREE.Shape(); sh.moveTo(LX0 - PT, 0); sh.lineTo(XF + 0.3, 0); sh.lineTo(XF + 0.3, 0.9); sh.lineTo(LX1, YD + 1.0); sh.lineTo(LX0 - PT, YD + 1.0); sh.lineTo(LX0 - PT, 0);
      const pg = new THREE.ExtrudeGeometry(sh, { depth: PT, bevelEnabled: false }); pg.translate(0, 0, ZF + SW); pg.computeVertexNormals(); T.boxUV(pg, 2); g.add(new THREE.Mesh(pg, M.brick)); }
    g.add(brick(LX0 - PT, LX0, 0, YD + 1.0, ZF, ZF + SW));   // 平台西头的栏墙
    // 磴道脚下的小门楼（门朝东）
    { const fg = new THREE.Group(); fg.position.set(XF + 0.9, 0, ZF + SW / 2);
      for (const sz of [-1, 1]) { fg.add(cyl(0.16, 3.3, M.column, 0, 0, sz * 1.3)); fg.add(box(0.4, 0.5, 0.4, M.stone, 0, 0.25, sz * 1.3)); }
      fg.add(box(0.3, 0.4, 3.4, M.caihua0, 0, 3.1, 0));
      fg.add(gableRoof({ half: 2.1, w: 0.95, y0: 3.3, y1: 4.0, axis: 'z' }, M));
      const pq = new THREE.Mesh(new THREE.PlaneGeometry(1.6, 0.5), M.plaqueBJG); pq.rotation.y = Math.PI / 2; pq.position.set(0.17, 2.6, 0); fg.add(pq);
      g.add(fg); }
    // 台身券门 + 门罩
    const door = archBlock(DX, 0.3, H - YD, 1.1, 1.9, M.brick, T.boxUV); door.position.set(0, YD, ZF - 0.3); g.add(door);
    g.add(box(2 * DX + 0.2, 0.08, ZF - ZS1 + 0.2, M.stone, 0, YD + 0.04, (ZF + ZS1) / 2));
    { const dp = doorPair(2.2, 2.9, M.gateDoor, 1.35, 0.12); dp.position.set(0, YD, ZF - 0.7); g.add(dp); }   // 券门两扇门向台里推开
    const hood = new THREE.Group(); hood.position.set(0, 0, ZF + 0.5);
    hood.add(gableRoof({ half: 1.9, w: 0.75, y0: YD + 3.35, y1: YD + 3.95, axis: 'x' }, M));
    for (const s of [-1, 1]) { hood.add(box(0.12, 0.5, 0.9, M.column, s * 1.6, YD + 3.1, -0.1)); hood.add(cyl(0.12, 3.25, M.column, s * 1.75, YD + 0.08, 0.2)); }   // 门罩两根柱子落在平台上
    g.add(hood);
    // 台内暗梯
    const m = 20;
    for (let i = 0; i < m; i++) { const t = (i + 0.5) / m, top = YD + (H - YD) * (i + 1) / m; g.add(box(2 * DX - 0.1, top - YD, (ZS1 - ZS0) / m + 0.05, M.stoneDark, 0, (top + YD) / 2, ZS1 - (ZS1 - ZS0) * t)); } // 实心踏步
    // 梯道两侧填实到梯级下（剖开时看得到）
    cap(g, [[ZS1, YD], [ZS0, H], [ZS0, YD]]);
  });

  // ③ 台顶垛墙
  L('台顶垛墙', '台顶东、北、西三面围着一人多高、带垛口的砖墙，看上去就像台上又筑了一座小城——州志图里北极阁身后那一排高高的垛口就是它。暗梯出口四周围着矮栏墙，免得人掉下去。', g => {
    // 台面铺地（留出梯道口）
    g.add(box(2 * XI, 0.08, ZS0 + 4.4, M.stone, 0, H + 0.04, (ZS0 - 4.4) / 2));
    g.add(box(2 * XI, 0.08, ZF - 0.6 - ZC0, M.stone, 0, H + 0.04, (ZC0 + ZF - 0.6) / 2));
    for (const s of [-1, 1]) g.add(box(XI - DX - 0.1, 0.08, ZC0 - ZS0, M.stone, s * (DX + 0.1 + (XI - DX - 0.1) / 2), H + 0.04, (ZS0 + ZC0) / 2));
    for (const s of [-1, 1]) g.add(box(WT, 0.08, 2, M.stone, s * (XI + WT / 2), H + 0.04, 0));   // 东西券门洞里的地面
    const crenel = (x0, x1, z0, z1, along) => {        // 一段墙顶的垛口
      const L0 = along === 'x' ? x1 - x0 : z1 - z0, k = Math.max(1, Math.round(L0 / 2.0));
      for (let i = 0; i < k; i++) { const t = (i + 0.5) / k; const x = along === 'x' ? x0 + t * (x1 - x0) : (x0 + x1) / 2, z = along === 'x' ? (z0 + z1) / 2 : z0 + t * (z1 - z0);
        g.add(box(along === 'x' ? 1.1 : WT, 0.9, along === 'x' ? WT : 1.1, M.brick, x, H + WH + 0.45, z)); }
    };
    // 北墙（就是北城墙的外皮往上加高）
    g.add(brick(-TX, TX, H, H + WH, -5, -5 + WT)); crenel(-TX, TX, -5, -5 + WT, 'x');
    // 东西墙：正中开一个门洞，通两边城墙顶的马道
    for (const s of [-1, 1]) {
      const xa = s < 0 ? -TX : XI, xb = s < 0 ? -XI : TX;
      g.add(brick(xa, xb, H, H + WH, -5 + WT, -1)); g.add(brick(xa, xb, H, H + WH, 1, ZW + WT / 2));
      g.add(brick(xa, xb, H + 2.5, H + WH, -1, 1));
      crenel(xa, xb, -5 + WT, ZW + WT / 2, 'z');
    }
    // 前院墙以南：台边窄平台的矮宇墙
    g.add(box(2 * TX, 0.9, 0.5, M.brick, 0, H + 0.45, ZF - 0.25));
    for (const s of [-1, 1]) g.add(box(0.5, 0.9, ZF - 0.5 - ZW - WT / 2, M.brick, s * (TX - 0.25), H + 0.45, (ZF - 0.5 + ZW + WT / 2) / 2));
    // 梯道口栏墙
    for (const s of [-1, 1]) g.add(box(0.3, 0.9, ZC0 - ZS0, M.brick, s * (DX + 0.15), H + 0.45, (ZS0 + ZC0) / 2));
    g.add(box(2 * DX + 0.6, 0.9, 0.3, M.brick, 0, H + 0.45, ZC0 + 0.15));
  });

  // 台顶建筑布置
  const Y0 = H + 0.08;
  const AZ = -0.6;                     // 阁中心 z
  const EX = 6.4, EZ = 3.7;            // 阁檐柱（回廊）半宽
  const JX = 4.6, JZ = 2.2;            // 阁金柱半宽
  const y1 = Y0 + 0.5, h1 = 4.0, y2 = y1 + h1 + 1.2, h2 = 3.2;

  // ④ 前院墙与门楼
  L('前院墙与三座门楼', '台顶朝城里的一面是一道矮院墙，墙上正中一座门楼、两边各一座小门，门都朝南——从城里石桥巷一路往北望，最先看见的就是这一排门楼和后面高高的阁。出了门是台边一条窄窄的平台，可以俯看全城。', g => {
    const fw = wallWithHoles(2 * XI, 2.8, WT, [{ x: 0, w: 2.6, h: 2.6 }, { x: -6.5, w: 1.5, h: 2.2, arch: true }, { x: 6.5, w: 1.5, h: 2.2, arch: true }], M.wall, T.boxUV);
    fw.position.set(0, H, ZW); g.add(fw);
    g.add(box(2 * XI, 0.25, WT + 0.3, M.ridgeGrey, 0, H + 2.8 + 0.125, ZW));
    // 正中门楼：前后各两根柱子，上面一座小歇山
    const cg = new THREE.Group(); cg.position.set(0, H + 0.08, ZW);
    cg.add(columnsRect(1.7, 1.0, 1, 1, 0, 3.4, 0.17, M));
    for (const z of [-1, 1]) cg.add(box(3.4, 0.42, 0.24, M.caihua0, 0, 3.11, z));      // 额枋：前后两根高、左右两根矮，顶面不在同一高度
    for (const x of [-1.7, 1.7]) cg.add(box(0.22, 0.34, 2.0, M.caihua1, x, 3.07, 0));
    cg.add(eaveRing({ WoX: 2.7, WoZ: 2.0, WiX: 1.5, WiZ: 0.8, yo: 3.45, yi: 4.0, flare: 0.35, lift: 0.4 }, M));
    cg.add(gableRoof({ half: 1.5, w: 0.85, y0: 3.95, y1: 4.8, axis: 'x' }, M));
    g.add(cg);
    // 两边小门：门上一道门罩
    for (const s of [-1, 1]) g.add(at(gableRoof({ half: 1.4, w: 0.75, y0: H + 2.95, y1: H + 3.55, axis: 'x' }, M), s * 6.5, 0, ZW));
    for (const [x, w, h] of [[0, 2.6, 2.6], [-6.5, 1.5, 2.2], [6.5, 1.5, 2.2]]) {
      const dp = doorPair(w, Math.min(h, 2.2), M.gateDoor, 1.35, 0.1); dp.position.set(x, H + 0.08, ZW + WT / 2 + 0.05); g.add(dp);   // 门向外（台边平台）推开：院里正中背后是暗梯口的栏墙，门往里开会把路堵上
    }
  });

  // ⑤ 东西角楼
  L('东西角楼', '院子东西两头各一座两层小楼：下层是砖砌的券门，穿过去就是两边城墙顶上的马道，守城兵可以从这里绕过来；上层是一座小亭子。州志图里阁左边那座带圆门的小楼就是西角楼。上层放什么图上看不清，这里按常见做法东边挂钟、西边架鼓（示意）。', g => {
    for (const s of [-1, 1]) {
      const t = new THREE.Group(); t.position.set(s * (XI - 1.5), 0, 0);
      const ab = archBlock(1.8, 1.5, 3.0, 0.9, 1.6, M.brick, T.boxUV); ab.rotation.y = Math.PI / 2; ab.position.y = H; t.add(ab);
      t.add(box(3.0, 0.2, 3.6, M.brickDark, 0, H + 3.1, 0));
      t.add(columnsRect(1.1, 1.1, 1, 1, H + 3.2, 2.3, 0.13, M));
      t.add(beamRect(1.1, 1.1, 1, 1, H + 3.2 + 2.0, 0.32, 0.2, M));
      for (const [w, d, x, z] of [[2.2, 0.08, 0, 1.1], [2.2, 0.08, 0, -1.1], [0.08, 2.2, 1.1, 0], [0.08, 2.2, -1.1, 0]]) t.add(box(w, 0.06, d, M.wood, x, H + 3.9, z));   // 栏杆扶手
      t.add(eaveRing({ WoX: 2.0, WoZ: 2.0, WiX: 0.95, WiZ: 0.95, yo: H + 5.55, yi: H + 6.15, flare: 0.35, lift: 0.4 }, M));
      t.add(gableRoof({ half: 0.95, w: 0.9, y0: H + 6.1, y1: H + 6.9, axis: 'x' }, M));
      if (s > 0) {   // 东：钟
        const pts = [[0, 0], [0.55, 0], [0.5, 0.2], [0.42, 0.7], [0.3, 0.95], [0.08, 1.05], [0, 1.05]].map(([r, y]) => new THREE.Vector2(r, y));
        const bell = new THREE.Mesh(new THREE.LatheGeometry(pts, 18), M.stoneDark); bell.position.y = H + 3.85; t.add(bell);
        t.add(box(1.8, 0.14, 0.14, M.beamRaw, 0, H + 5.0, 0));
      } else {       // 西：鼓
        const drum = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.55, 0.7, 20), M.column); drum.rotation.z = Math.PI / 2; drum.position.y = H + 4.15; t.add(drum);
        for (const x of [-0.25, 0.25]) t.add(box(0.1, 0.9, 0.1, M.beamRaw, x, H + 3.6, 0));
      }
      g.add(t);
    }
  });

  // ⑥ 配房
  L('东西配房', '阁前院子东西两边各一排配房，门窗朝着院子，给看庙的道士住，也放祭祀用的东西。', g => {
    for (const s of [-1, 1]) {
      const p = new THREE.Group(); p.position.set(s * 10.4, 0, 9.0);
      p.add(box(5.0, 0.3, 8.6, M.stone, 0, Y0 + 0.15, 0));
      p.add(box(4.0, 3.0, 7.6, M.wall, 0, Y0 + 1.8, 0));
      const w = new THREE.Mesh(new THREE.PlaneGeometry(6.6, 2.2), M.window); w.rotation.y = -s * Math.PI / 2; w.position.set(-s * 2.06, Y0 + 1.8, 0); g.add(p); p.add(w);   // 窗片离墙面 6 厘米，不贴面闪烁
      p.add(gableRoof({ half: 4.0, w: 2.6, y0: Y0 + 3.2, y1: Y0 + 4.9, axis: 'z' }, M));
    }
  });

  // ⑦ 阁一层
  L('北极阁一层', '主阁三开间、四周带回廊，正中一间开着门。一层正中供着真武大帝。', g => {
    const a = new THREE.Group(); a.position.z = AZ;
    a.add(box(2 * EX + 1.6, 0.5, 2 * EZ + 0.2, M.stone, 0, Y0 + 0.25, 0));
    a.add(columnsRect(EX, EZ, 5, 3, y1, h1, 0.22, M));
    a.add(columnsRect(JX, JZ, 3, 2, y1, y2 + h2 - y1, 0.26, M));
    a.add(openBays(trimSides(wallsRect(JX, JZ, 3, 2, y1 + 0.2, h1 - 0.6, M, { solidSides: e => e.z < 0 || Math.abs(e.ang) === Math.PI / 2 })), JX, JZ, 3, y1 + 0.2, h1 - 0.6, M.door, [1]));   // 正中一间开门，走得进去
    g.add(a);
  });

  // ⑦ 真武大帝像
  L('真武大帝像', '阁里供的是北方之神真武大帝（玄武）：披发、黑袍、仗剑，一只脚踩着乌龟，一只脚踏着蛇——龟蛇合起来就是「玄武」。整座龟城就是围着这个故事建的。', g => {
    const k = new THREE.Group(); k.position.set(0, Y0 + 0.5, AZ - 0.6);
    const black = new THREE.MeshStandardMaterial({ color: '#1d1f24', roughness: 0.5 });
    const gold = M.gold, skin = new THREE.MeshStandardMaterial({ color: '#d8b48c', roughness: 0.6 });
    k.add(box(2.6, 1.1, 1.8, M.stone, 0, 0.55, 0));                          // 须弥座
    k.add(box(2.2, 0.15, 1.6, gold, 0, 1.15, 0));
    const robe = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.95, 1.9, 20), black); robe.position.set(0, 2.15, 0); k.add(robe);
    const lap = box(1.5, 0.5, 1.2, black, 0, 1.45, 0.35); k.add(lap);
    const belt = new THREE.Mesh(new THREE.TorusGeometry(0.62, 0.05, 6, 20), gold); belt.rotation.x = Math.PI / 2; belt.position.set(0, 2.3, 0); k.add(belt);
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.36, 20, 14), skin); head.position.set(0, 3.38, 0.02); k.add(head);
    const hair = new THREE.Mesh(new THREE.SphereGeometry(0.4, 20, 14, 0, Math.PI * 2, 0, Math.PI * 0.62), black); hair.position.set(0, 3.42, -0.06); k.add(hair);
    const beard = new THREE.Mesh(new THREE.ConeGeometry(0.2, 0.55, 12), black); beard.rotation.x = Math.PI; beard.position.set(0, 3.0, 0.24); k.add(beard);
    const sword = box(0.06, 1.7, 0.06, new THREE.MeshStandardMaterial({ color: '#c9cfd6', metalness: 0.8, roughness: 0.25 }), 0.75, 2.2, 0.55); sword.rotation.z = 0.15; k.add(sword);
    for (const s of [-1, 1]) { const f = box(0.3, 0.2, 0.55, black, s * 0.4, 1.32, 0.95); k.add(f); }
    // 左脚下的龟
    const turtle = new THREE.Group(); turtle.position.set(-0.42, 1.25, 1.05);
    const shell = new THREE.Mesh(new THREE.SphereGeometry(0.42, 18, 10, 0, Math.PI * 2, 0, Math.PI / 2), new THREE.MeshStandardMaterial({ color: '#3d4a2e', roughness: 0.5 })); shell.scale.set(1, 0.6, 1.2); turtle.add(shell);
    const th = new THREE.Mesh(new THREE.SphereGeometry(0.13, 12, 8), new THREE.MeshStandardMaterial({ color: '#5a6640' })); th.position.set(0, 0.06, 0.55); turtle.add(th);
    k.add(turtle);
    // 右脚下的蛇
    const pts = []; for (let i = 0; i <= 40; i++) { const t = i / 40; pts.push(new THREE.Vector3(0.4 + Math.cos(t * 9) * 0.32 * (1 - t * 0.5), 1.22 + t * 0.15, 1.05 + Math.sin(t * 9) * 0.32 * (1 - t * 0.5))); }
    k.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 80, 0.06, 6), new THREE.MeshStandardMaterial({ color: '#2f5b3a', roughness: 0.4 })));
    g.add(k);
  });

  // ⑧ 一层斗拱 + 下檐
  L('一层斗拱与下檐', '回廊柱顶架彩画额枋和斗拱，挑出第一重屋檐。庙宇用的是绿琉璃瓦，比城楼的灰瓦华丽。', g => {
    const a = new THREE.Group(); a.position.z = AZ;
    a.add(beamRect(EX, EZ, 5, 3, y1 + h1 - 0.5, 0.5, 0.3, M));
    a.add(dougongBand({ hx: EX, hz: EZ, perX: 10, perZ: 6, y: y1 + h1 + 0.12, s: 0.52 }, M));
    a.add(eaveRing({ WoX: EX + 1.6, WoZ: EZ + 1.6, WiX: JX + 0.05, WiZ: JZ + 0.05, yo: y1 + h1 + 0.72, yi: y2 + 0.2, flare: 0.55, lift: 0.65 }, M));
    g.add(a);
  });

  // ⑨ 阁二层（含匾额）
  L('北极阁二层', '二层四面隔扇窗，正面挂匾「北極閣」。站在这里往南看，石桥巷一条直线通到南门——这就是全城的中轴线。', g => {
    const a = new THREE.Group(); a.position.z = AZ;
    a.add(box(2 * JX + 0.4, 0.25, 2 * JZ + 0.4, M.wood, 0, y2 - 0.1));
    a.add(trimSides(wallsRect(JX, JZ, 3, 2, y2 + 0.1, h2 - 0.6, M)));
    a.add(beamRect(JX, JZ, 3, 2, y2 + h2 - 0.5, 0.45, 0.28, M));
    const p = new THREE.Mesh(new THREE.PlaneGeometry(2.8, 0.85), M.plaqueBJG); p.position.set(0, y2 + h2 - 1.0, JZ + 0.14); a.add(p);
    g.add(a);
  });

  // ⑩ 二层斗拱
  L('二层斗拱', '第二圈斗拱托着上层屋顶。', g => {
    const a = new THREE.Group(); a.position.z = AZ;
    a.add(dougongBand({ hx: JX, hz: JZ, perX: 6, perZ: 4, y: y2 + h2 + 0.08, s: 0.48 }, M));
    g.add(a);
  });

  // ⑪ 梁架
  const yR0 = y2 + h2 + 1.0, yR1 = yR0 + 2.3;
  L('屋顶梁架', '屋顶里面的木梁架：一层层梁和瓜柱把屋脊顶起来。', g => {
    const a = new THREE.Group(); a.position.z = AZ;
    for (const x of [-JX, -JX / 3, JX / 3, JX]) {
      a.add(box(0.26, 0.38, 2 * JZ + 0.3, M.beamRaw, x, yR0 - 0.4, 0));
      a.add(box(0.22, 0.3, JZ, M.beamRaw, x, yR0 + 0.65, 0));
      a.add(box(0.2, 1.2, 0.2, M.beamRaw, x, yR0 + 1.4, 0));
    }
    for (const [z, y] of [[0, yR1 - 0.15], [JZ * 0.5, yR0 + 0.9], [-JZ * 0.5, yR0 + 0.9]]) { const c = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, 2 * JX + 1, 10), M.beamRaw); c.rotation.z = Math.PI / 2; c.position.set(0, y, z); a.add(c); }
    g.add(a);
  });

  // ⑫ 歇山顶 + 宝顶
  L('上檐歇山顶与宝顶', '最上面是歇山顶。州志图上北极阁的正脊站着三件东西：正中一个尖尖的宝顶，两边各一座小宝塔，屋脊两头是鸱吻。', g => {
    const a = new THREE.Group(); a.position.z = AZ;
    a.add(eaveRing({ WoX: JX + 1.8, WoZ: JZ + 1.8, WiX: JX - 0.3, WiZ: JZ - 0.25, yo: yR0 - 0.75, yi: yR0 + 0.2, flare: 0.6, lift: 0.75 }, M));
    a.add(gableRoof({ half: JX - 0.4, w: JZ - 0.1, y0: yR0 + 0.1, y1: yR1, axis: 'x' }, M));
    const pts = [[0, 0], [0.32, 0], [0.34, 0.15], [0.2, 0.3], [0.3, 0.55], [0.18, 0.8], [0.1, 0.95], [0.16, 1.1], [0.05, 1.4], [0, 1.5]].map(([r, y]) => new THREE.Vector2(r, y));
    const b = new THREE.Mesh(new THREE.LatheGeometry(pts, 20), M.gold); b.position.set(0, yR1 + 0.3, 0); a.add(b);
    // 正脊上宝顶两边各一座小宝塔（州志图上屋脊站着三件东西）
    const tp = [[0, 0], [0.22, 0], [0.22, 0.35], [0.32, 0.38], [0.14, 0.62], [0.2, 0.66], [0.08, 0.9], [0.03, 1.15], [0, 1.15]].map(([r, y]) => new THREE.Vector2(r, y));
    for (const x of [-1.7, 1.7]) { const tw = new THREE.Mesh(new THREE.LatheGeometry(tp, 8), M.gold); tw.position.set(x, yR1 + 0.25, 0); a.add(tw); }
    g.add(a);
  });

  // ⑬ 白枸杞（龟尾）
  L('白枸杞树 · 龟尾', '阁后靠北墙长着一株粗大的白枸杞树，树枝越过垛墙伸出城外。老百姓说：南门外的黑石龟头是乌龟的头，这棵树就是乌龟的尾巴。', g => {
    const bark = new THREE.MeshStandardMaterial({ color: '#6b5a48', roughness: 0.95 });
    const leaf = new THREE.MeshStandardMaterial({ color: '#7f9a52', roughness: 0.9, flatShading: true });
    const flower = new THREE.MeshStandardMaterial({ color: '#f4f1e8', roughness: 0.8 });
    const base = new THREE.Vector3(12.2, H + 0.08, -3.75);
    const trunk = new THREE.CatmullRomCurve3([base, base.clone().add(V(0.3, 2.2, -0.1)), base.clone().add(V(0.6, 4.3, -0.4)), base.clone().add(V(1.0, 4.8, -1.4)), base.clone().add(V(1.6, 4.5, -3.4)), base.clone().add(V(2.2, 3.9, -5.6))]);   // 先长高，越过台顶的垛墙再伸出城外
    g.add(new THREE.Mesh(new THREE.TubeGeometry(trunk, 30, 0.28, 8), bark));
    const tips = [];
    const branch = (from, to, r) => { g.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([from, from.clone().lerp(to, 0.5).add(V(0, 0.4, 0)), to]), 12, r, 6), bark)); tips.push(to); };
    const p1 = trunk.getPoint(0.55), p2 = trunk.getPoint(0.8), p3 = trunk.getPoint(1);
    branch(p1, p1.clone().add(V(-1.5, 1.6, 0.4)), 0.12); branch(p2, p2.clone().add(V(1.6, 1.3, -0.5)), 0.12);
    branch(p3, p3.clone().add(V(-0.8, -0.8, -2.2)), 0.1); branch(p3, p3.clone().add(V(1.4, -1.6, -1.6)), 0.09); branch(p2, p2.clone().add(V(-1.2, 0.3, -2.8)), 0.1);
    T.setSeed(99);
    for (const t of [...tips, p1, p2, p3]) for (let i = 0; i < 4; i++) {
      const c = new THREE.Mesh(new THREE.IcosahedronGeometry(0.7 + T.rnd() * 0.5, 0), leaf); c.position.copy(t).add(V((T.rnd() - 0.5) * 1.6, (T.rnd() - 0.3) * 1.0, (T.rnd() - 0.5) * 1.6)); g.add(c);
      for (let j = 0; j < 3; j++) { const f = new THREE.Mesh(new THREE.SphereGeometry(0.08, 6, 4), flower); f.position.copy(c.position).add(V((T.rnd() - 0.5) * 1.2, (T.rnd() - 0.2) * 0.8, (T.rnd() - 0.5) * 1.2)); g.add(f); }
    }
  });

  layers.forEach(l => l.group.traverse(o => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } }));
  return { layers, height: yR1 + 2 };
}
const V = (x, y, z) => new THREE.Vector3(x, y, z);
const at = (o, x, y, z) => { o.position.set(x, y, z); return o; };
// wallsRect 的山面（左右两侧）墙片两头各缩进 d：转角处不再和正面墙片的端面重叠闪烁，缩出来的缝正好藏在角柱里
function trimSides(g, d = 0.2) {
  for (const m of g.children) if (m.isMesh && Math.abs(Math.abs(m.rotation.y) - Math.PI / 2) < 1e-6) { const L = m.geometry.parameters.width; m.scale.x = (L - 2 * d) / L; }
  return g;
}

export default {
  id: 'beijige',
  name: '北极阁',
  era: '北城墙正中的真武庙（虚门）；1945 年随城墙拆毁，按州志复原',
  rotY: 0,                          // 本地 +z 朝南（城内）
  build,
  cam: { near: [42, 30, 64], targetY: 12, explode: [80, 62, 112], explodeTargetY: 30 },
  cutAxis: 'x',                     // 沿中轴线（x=0）剖开，看台里的暗梯
  walkStart: [XF + 4, 0, ZF + SW / 2],   // 步行出发点：磴道脚下小门楼的东边
  footprint: [-TX - 1, -6, XF + 3, ZF + SW + PT + 1],
  nightLights: { r: 30, h: 16 },
  wallGap: TX,
  parapetGap: TX,
  outerGap: TX,
};
