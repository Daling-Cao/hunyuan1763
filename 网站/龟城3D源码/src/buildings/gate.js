import * as THREE from 'three';
import * as T from '../textures.js';
import { eaveRing, gableRoof, dougongBand } from '../roof.js';
import { box, cyl, columnsRect, beamRect, wallsRect, archBlock, doorPair } from '../parts.js';

// 通用城门生成器：城台+门洞、城门门额、垛口、马道、瓮城（墙头与主城墙相连）、瓮城门楼、石桥、重檐歇山城楼。
// 本地坐标：城墙沿 x 方向，+z 朝城外，-z 朝城内。各城门在 buildings/*.js 里传参数定制。
export function buildGate(M0, o) {
  const H = 12.5, TW = o.TW ?? 13, TD = 6, AW = o.AW ?? 2.4, SP = o.SP ?? 4.6;
  const TH = o.TH ?? 4.5, R = TW + TH, WH = H, ZC = 5;
  const plaque = o.plaque, towerPlaque = o.towerPlaque;
  const M = { ...M0, tile: M0.tileGrey, ridge: M0.ridgeGrey, eaveEdge: M0.eaveGrey, beast: M0.ridgeGrey };
  const P = (t) => typeof t === 'function' ? t(o) : t; // 文字可按城门定制
  const layers = [];
  const L = (name, desc, fn) => { const g = new THREE.Group(); g.name = name; fn(g); layers.push({ group: g, name, desc }); };

  // ① 城台与门洞
  L('城台与门洞', '城门所在的这一段城墙特别厚实，叫「城台」。万历二年（1574）给土城包上青砖：城高四丈（约 12.8 米），墙基厚三丈五尺。中间开一个半圆拱的门洞，东西大街从这里出城。', g => {
    const blk = archBlock(TW, TD, H, AW, SP, M.brick, T.boxUV); g.add(blk);
    for (const s of [-1, 1]) g.add(box(TW - AW + 0.2, 1.0, 2 * TD + 0.3, M.stone, s * (AW + (TW - AW) / 2 - 0.1), 0.5, 0)); // 石基
    g.add(box(2 * TW + 0.3, 0.25, 2 * TD + 0.3, M.brickDark, 0, H - 0.5));
    for (const s of [-1, 1]) { // 拱券石
      const arc = new THREE.Mesh(new THREE.TorusGeometry(AW + 0.3, 0.3, 6, 28, Math.PI), M.stone); arc.position.set(0, SP, s * (TD + 0.02)); arc.scale.z = 0.4; g.add(arc);
    }
    g.add(box(2 * AW, 0.06, 2 * TD + 0.4, M.paving, 0, 0.12, 0));
    const sec = new THREE.Shape(); sec.moveTo(-TD, SP + AW); sec.lineTo(TD, SP + AW); sec.lineTo(TD, H); sec.lineTo(-TD, H);
    const sm = new THREE.Mesh(new THREE.ShapeGeometry(sec), M.section); T.boxUV(sm.geometry, 1.2); sm.rotation.y = -Math.PI / 2; sm.position.x = 0.02 * (o.capSide ?? 1); sm.name = 'section'; sm.visible = false; g.add(sm);
  });

  // ② 城门与门额
  L(`城门与门额「${o.gateName}」`, `门洞里装两扇厚木门，外包铁皮、钉满门钉，天黑擂鼓后就关上。门洞上方嵌着石刻门额「${o.gateName}」——${o.nameNote}`, g => {
    for (const s of [-1, 1]) {
      const leaf = new THREE.Group(); const d = box(AW - 0.05, SP + 1.6, 0.22, M.gateDoor, -s * (AW - 0.05) / 2, (SP + 1.6) / 2, 0);
      leaf.add(d); leaf.position.set(s * AW, 0, 2.2); leaf.rotation.y = -s * 1.15; g.add(leaf);
    }
    g.add(box(2 * AW + 0.4, 0.4, 0.5, M.stoneDark, 0, SP + 1.75, 2.2)); // 门楣
    const pl = new THREE.Mesh(new THREE.PlaneGeometry(3.4, 1.15), plaque); pl.position.set(0, SP + AW + 1.4, TD + 0.2); g.add(pl);
    g.add(box(3.8, 1.5, 0.16, M.stoneDark, 0, SP + AW + 1.4, TD + 0.08)); // 石框，前表面在 TD+0.16，牌子在它前面 4 厘米
  });

  // ③ 垛口与宇墙
  L('垛口与宇墙', '城台外沿一排凹凸的「垛口」，守城兵躲在凸起的垛子后面，从缺口射箭。全城一共 707 个垛口。里侧矮墙叫「宇墙」，防止人掉下去。', g => {
    g.add(box(2 * TW, 0.9, 0.7, M.brick, 0, H + 0.45, TD - 0.35));
    const n = 11; for (let i = 0; i < n; i++) { const x = -TW + 1.0 + i * (2 * TW - 2) / (n - 1); g.add(box(1.5, 1.0, 0.7, M.brick, x, H + 1.4, TD - 0.35)); }
    g.add(box(2 * TW, 1.0, 0.5, M.brick, 0, H + 0.5, -TD + 0.25));
    g.add(box(2 * TW - 1.2, 0.08, 2 * TD - 1.2, M.stone, 0, H + 0.04, 0)); // 海墁
    g.add(box(4, 0.9, 0.6, M.brick, -TW - 2, H + 0.45, -4.7)); // 城墙宇墙开口在这一侧多出来的一段，补上
  });

  // ④ 马道
  // 沿城墙里侧：顶上一段 4 米平台与城头平齐（宇墙在此开口），再顺墙斜下 34 米到地面；外沿砌一道随坡的宇墙
  const RL = 4, RS = 34, Z0 = -9, Z1 = -5, RW = Z1 - Z0;
  L('马道', '城墙里侧斜着砌一条坡道，叫「马道」，兵丁和战马从这里直接跑上城头。坡面铺石条，顶上有一小段平台，城头的宇墙在这里留个口子，人马就能上墙。', g => {
    const prof = (y0) => { const sh = new THREE.Shape(); sh.moveTo(TW, y0); sh.lineTo(TW + RL + RS, y0); sh.lineTo(TW + RL, H); sh.lineTo(TW, H); sh.lineTo(TW, y0); return sh; };
    const body = new THREE.ExtrudeGeometry(prof(0), { depth: RW, bevelEnabled: false }); body.translate(0, 0, Z0); body.computeVertexNormals(); T.boxUV(body, 2);
    g.add(new THREE.Mesh(body, M.brick));
    // 坡面石条 + 平台铺地（略高于砖体，免得闪烁）
    const ang = Math.atan2(H, RS), len = Math.hypot(H, RS);
    const slab = box(len, 0.08, RW - 0.5, M.paving); slab.rotation.z = -ang;
    slab.position.set(TW + RL + RS / 2 - Math.sin(ang) * 0.06, H / 2 + Math.cos(ang) * 0.06, Z0 + (RW + 0.5) / 2); g.add(slab);
    g.add(box(RL, 0.08, RW - 0.5, M.paving, TW + RL / 2, H + 0.05, Z0 + (RW + 0.5) / 2));
    // 防滑横条（礓磋）
    for (let i = 1; i < 22; i++) {
      const t = i / 22, x = TW + RL + RS * t, y = H * (1 - t);
      const r = box(0.12, 0.08, RW - 0.6, M.stoneDark, x, y + 0.1, Z0 + (RW + 0.5) / 2); r.rotation.z = -ang; g.add(r);
    }
    // 随坡宇墙：一片平行四边形墙，两头齐平
    const rs = new THREE.Shape(); const hh = 1.0;
    rs.moveTo(TW, H); rs.lineTo(TW + RL, H); rs.lineTo(TW + RL + RS, 0); rs.lineTo(TW + RL + RS, hh); rs.lineTo(TW + RL, H + hh); rs.lineTo(TW, H + hh); rs.lineTo(TW, H);
    const rg = new THREE.ExtrudeGeometry(rs, { depth: 0.45, bevelEnabled: false }); rg.translate(0, 0, Z0); rg.computeVertexNormals(); T.boxUV(rg, 2);
    g.add(new THREE.Mesh(rg, M.brick));
    g.add(box(0.5, hh + 0.3, 0.5, M.brick, TW + RL + RS - 0.25, (hh + 0.3) / 2, Z0 + 0.22)); // 坡脚收头墩
    // 平台靠城台一头：下面就是门洞出口的地面，必须有挡墙（从马道外沿宇墙转角接到城台里皮）
    g.add(box(0.45, hh, -TD - Z0, M.brick, TW + 0.225, H + hh / 2, (Z0 - TD) / 2));
  });

  if (o.weng !== 'quan') {
  // ⑤ 瓮城
  L('瓮城', '城门外再围一圈半圆形的小城墙，就是「瓮城」。敌人就算攻破外门，也会被困在这个「大瓮」里，城上四面放箭，叫「瓮中捉鳖」。', g => {
    const gap = 0.18; // 正中留门的角度（弧度）
    for (const [a0, a1] of [[0, Math.PI / 2 - gap], [Math.PI / 2 + gap, Math.PI]]) {
      const sh = new THREE.Shape(); const N = 24;
      for (let i = 0; i <= N; i++) { const a = a0 + (a1 - a0) * i / N; const p = [Math.cos(a) * R, -(ZC + Math.sin(a) * R)]; i ? sh.lineTo(...p) : sh.moveTo(...p); }
      for (let i = N; i >= 0; i--) { const a = a0 + (a1 - a0) * i / N; sh.lineTo(Math.cos(a) * (R - TH), -(ZC + Math.sin(a) * (R - TH))); }
      const geo = new THREE.ExtrudeGeometry(sh, { depth: WH, bevelEnabled: false }); geo.rotateX(-Math.PI / 2); geo.computeVertexNormals(); T.boxUV(geo, 2);
      g.add(new THREE.Mesh(geo, M.brick));
    }
    const gb = archBlock(4.2, TH / 2 + 0.4, WH, 2.0, 3.6, M.brick, T.boxUV); gb.position.z = ZC + R - TH / 2; g.add(gb);
    const arc = new THREE.Mesh(new THREE.TorusGeometry(2.25, 0.25, 6, 24, Math.PI), M.stone); arc.position.set(0, 3.6, ZC + R + 0.42); arc.scale.z = 0.4; g.add(arc);
    const dp = doorPair(4.0, 5.0, M.gateDoor, 1.35, 0.18); dp.position.set(0, 0, ZC + R - TH / 2 + 0.3); g.add(dp); // 瓮城门：两扇门向城里推开
    const sec = new THREE.Shape(); sec.moveTo(-(TH / 2 + 0.4), 5.6); sec.lineTo(TH / 2 + 0.4, 5.6); sec.lineTo(TH / 2 + 0.4, WH); sec.lineTo(-(TH / 2 + 0.4), WH);
    const sm = new THREE.Mesh(new THREE.ShapeGeometry(sec), M.section); sm.rotation.y = -Math.PI / 2; sm.position.set(0.02 * (o.capSide ?? 1), 0, ZC + R - TH / 2); sm.name = 'section'; sm.visible = false; g.add(sm);
  });

  // ⑥ 瓮城垛口
  L('瓮城垛口', '瓮城墙头同样有垛口和宇墙，弧形排开，从三个方向都能射击。', g => {
    const im = []; const N = 30;
    for (let i = 0; i <= N; i++) { const a = Math.PI * i / N; if (Math.abs(a - Math.PI / 2) < 0.25) continue; im.push(a); }
    for (const a of im) { const b = box(1.3, 1.0, 0.6, M.brick, Math.cos(a) * (R - 0.3), WH + 1.4, ZC + Math.sin(a) * (R - 0.3)); b.rotation.y = -a + Math.PI / 2; g.add(b); }
    const ring = (r0, r1, h, y) => { const sh = new THREE.Shape(); const N2 = 40; for (let i = 0; i <= N2; i++) { const a = Math.PI * i / N2; const p = [Math.cos(a) * r1, -(ZC + Math.sin(a) * r1)]; i ? sh.lineTo(...p) : sh.moveTo(...p); } for (let i = N2; i >= 0; i--) { const a = Math.PI * i / N2; sh.lineTo(Math.cos(a) * r0, -(ZC + Math.sin(a) * r0)); } const geo = new THREE.ExtrudeGeometry(sh, { depth: h, bevelEnabled: false }); geo.rotateX(-Math.PI / 2); geo.translate(0, y, 0); geo.computeVertexNormals(); T.boxUV(geo, 2); return new THREE.Mesh(geo, M.brick); };
    g.add(ring(R - 0.6, R, 0.9, WH)); g.add(ring(R - TH, R - TH + 0.45, 1.0, WH));
  });

  // ⑦ 瓮城门楼
  L('瓮城门楼', '瓮城正面的门洞上也盖一座小门楼，单檐歇山顶。州志图上东门外画的正是这座带翘角的小楼。', g => {
    const y0 = WH, z0 = ZC + R - TH / 2;
    const sub = new THREE.Group(); sub.position.set(0, 0, z0);
    sub.add(box(9.6, 0.3, 5.6, M.stone, 0, y0 + 0.15, 0));
    sub.add(columnsRect(4.2, 2.2, 3, 1, y0 + 0.3, 3.4, 0.18, M));
    sub.add(wallsRect(3.9, 1.9, 3, 1, y0 + 0.3, 2.9, M, { solidSides: e => Math.abs(e.ang) === Math.PI / 2 }));
    sub.add(beamRect(4.2, 2.2, 3, 1, y0 + 3.2, 0.4, 0.26, M));
    sub.add(dougongBand({ hx: 4.2, hz: 2.2, perX: 6, perZ: 3, y: y0 + 3.68, s: 0.45 }, M));
    sub.add(eaveRing({ WoX: 5.7, WoZ: 3.7, WiX: 3.6, WiZ: 1.6, yo: y0 + 4.1, yi: y0 + 5.0, flare: 0.5, lift: 0.55 }, M));
    sub.add(gableRoof({ half: 3.5, w: 1.75, y0: y0 + 4.95, y1: y0 + 6.6, axis: 'x' }, M));
    g.add(sub);
  });
  } else {
    // 瓮圈（南门这种：只有一道半圆矮墙，门开在侧面，没有瓮城门楼）
    const QH = o.quanH ?? 7, QA = o.quanAngle ?? 0.55, QM = R - TH / 2, QG = 3 / QM;
    const ring = (a0, a1, r0, r1, h, y = 0) => {
      const sh = new THREE.Shape(); const N = 28;
      for (let i = 0; i <= N; i++) { const a = a0 + (a1 - a0) * i / N; const p = [Math.cos(a) * r1, -(ZC + Math.sin(a) * r1)]; i ? sh.lineTo(...p) : sh.moveTo(...p); }
      for (let i = N; i >= 0; i--) { const a = a0 + (a1 - a0) * i / N; sh.lineTo(Math.cos(a) * r0, -(ZC + Math.sin(a) * r0)); }
      const geo = new THREE.ExtrudeGeometry(sh, { depth: h, bevelEnabled: false }); geo.rotateX(-Math.PI / 2); geo.translate(0, y, 0); geo.computeVertexNormals(); T.boxUV(geo, 2);
      return new THREE.Mesh(geo, M.brick);
    };
    L('瓮圈与侧门', o.quanText ?? '城门外砌一道半圆形的矮墙，叫「瓮圈」。它的门不正对城门，而是开在侧面：进出的人要先从侧门进瓮圈，再拐个弯才进城门，敌人没法直冲进来。', g => {
      g.add(ring(0, QA - QG, R - TH, R, QH)); g.add(ring(QA + QG, Math.PI, R - TH, R, QH));
      const gb = archBlock(3, TH / 2 + 0.3, QH, 1.5, 2.7, M.brick, T.boxUV);
      const gx = Math.cos(QA) * QM, gz = ZC + Math.sin(QA) * QM;
      gb.position.set(gx, 0, gz); gb.rotation.y = Math.atan2(Math.cos(QA), Math.sin(QA)); g.add(gb);
      { const w = new THREE.Group(); const dp = doorPair(3.0, 4.0, M.gateDoor, 1.35, 0.16); dp.position.z = 0.3; w.add(dp); w.position.set(gx, 0, gz); w.rotation.y = gb.rotation.y; g.add(w); } // 侧门敞开
      g.add(box(2 * AW + 1, 0.06, R - TH - TD + 1, M.paving, 0, 0.13, (TD + R - TH + ZC) / 2));
      const path = box(QM - 1, 0.06, 3, M.paving, Math.cos(QA) * QM / 2, 0.135, ZC + Math.sin(QA) * QM / 2); path.rotation.y = -QA; g.add(path);
      // 登瓮圈的小台阶（贴城台外皮）
      const st = new THREE.Shape(); st.moveTo(-4, 0); st.lineTo(-(R - TH), 0); st.lineTo(-(R - TH), QH); st.lineTo(-(R - TH) + 1.2, QH); st.lineTo(-4, 0);
      const sg = new THREE.ExtrudeGeometry(st, { depth: 1.6, bevelEnabled: false }); sg.translate(0, 0, TD); sg.computeVertexNormals(); T.boxUV(sg, 2); g.add(new THREE.Mesh(sg, M.brick));
      const rl = new THREE.Shape(); rl.moveTo(-4, 0); rl.lineTo(-(R - TH) + 1.2, QH); rl.lineTo(-(R - TH), QH); rl.lineTo(-(R - TH), QH + 0.9); rl.lineTo(-(R - TH) + 1.2, QH + 0.9); rl.lineTo(-4, 0.9); rl.lineTo(-4, 0);
      const rg = new THREE.ExtrudeGeometry(rl, { depth: 0.35, bevelEnabled: false }); rg.translate(0, 0, TD + 1.6); rg.computeVertexNormals(); T.boxUV(rg, 2); g.add(new THREE.Mesh(rg, M.brick));
    });
    L('瓮圈垛口', '瓮圈墙头一圈垛口，守兵从城门东侧的小台阶登上来。', g => {
      for (let i = 0; i <= 26; i++) {
        const a = Math.PI * i / 26; if (Math.abs(a - QA) < QG + 0.1) continue;
        const b = box(1.2, 0.9, 0.5, M.brick, Math.cos(a) * (R - 0.25), QH + 1.35, ZC + Math.sin(a) * (R - 0.25)); b.rotation.y = -a + Math.PI / 2; g.add(b);
      }
      g.add(ring(0, QA - QG, R - 0.5, R, 0.9, QH)); g.add(ring(QA + QG, Math.PI, R - 0.5, R, 0.9, QH));
    });
  }

  // ⑧ 护城河石桥
  if (o.bridge !== false) L('护城河石桥', '瓮城门外是护城河（州志：深七尺、宽二丈），过河靠一座石桥。', g => {
    const z0 = ZC + R, z1 = ZC + R + 34;
    const deck = box(7, 0.7, z1 - z0, M.stone, 0, 0.75, (z0 + z1) / 2); g.add(deck);
    for (let i = 1; i <= 3; i++) g.add(box(7, 1.1 * i / 4, 0.45, M.stone, 0, 1.1 * i / 8, z1 + 1.35 - (i - 1) * 0.45));   // 桥头台阶（步行时能走上桥）
    for (const s of [-1, 1]) {
      g.add(box(0.35, 0.8, z1 - z0, M.stoneDark, s * 3.3, 1.5, (z0 + z1) / 2));
      for (let z = z0 + 1; z < z1; z += 2.5) g.add(box(0.45, 1.2, 0.45, M.stoneDark, s * 3.3, 1.7, z));
    }
  });

  if (o.extraLayers) for (const ex of o.extraLayers) L(ex.name, ex.desc, g => ex.build(g, M, { H, TW, TD, R, TH, ZC }));

  // 城楼尺寸
  const y1 = H + 0.4;                 // 城楼地面
  const EX = 7.2, EZ = 4.6;           // 檐柱（回廊）半宽
  const JX = 5.4, JZ = 2.9;           // 金柱半宽
  const h1 = 4.4, y2 = y1 + h1 + 1.3, h2 = 3.4;

  // ⑨ 台明与檐柱
  L('城楼台明与檐柱', '城台顶上先砌一层石台基（台明），四周一圈红色檐柱围成回廊，守城的人可以绕着楼走一圈瞭望。', g => {
    g.add(box(2 * EX + 2, 0.4, 2 * EZ + 2, M.stone, 0, H + 0.2, 0));
    g.add(columnsRect(EX, EZ, 5, 3, y1, h1, 0.24, M));
  });

  // ⑩ 金柱与隔扇
  L('金柱与隔扇门窗', '回廊里面是城楼正身，三开间。前后正中开门，其余是隔扇窗；两山（两头）是实墙。粗大的金柱一直通到二层。', g => {
    g.add(columnsRect(JX, JZ, 3, 2, y1, y2 + h2 - y1, 0.28, M));
    g.add(wallsRect(JX, JZ, 3, 2, y1 + 0.2, h1 - 0.6, M, { solidSides: e => Math.abs(e.ang) === Math.PI / 2 }));
  });

  // ⑪ 一层额枋与斗拱
  L('一层额枋与斗拱', '檐柱顶上架彩画额枋，再排一圈斗拱，把下层屋檐挑出去。', g => {
    g.add(beamRect(EX, EZ, 5, 3, y1 + h1 - 0.5, 0.5, 0.3, M));
    g.add(dougongBand({ hx: EX, hz: EZ, perX: 10, perZ: 6, y: y1 + h1 + 0.12, s: 0.55 }, M));
  });

  // ⑫ 下檐
  L('下檐', '第一重屋檐，灰色筒瓦，四角起翘。城楼多用灰瓦，只有庙宇、钟鼓楼这类才舍得用琉璃。', g => {
    g.add(eaveRing({ WoX: EX + 1.7, WoZ: EZ + 1.7, WiX: JX + 0.05, WiZ: JZ + 0.05, yo: y1 + h1 + 0.75, yi: y2 + 0.2, flare: 0.55, lift: 0.6 }, M));
  });

  // ⑬ 二层楼身
  L('二层楼身', o.towerText ?? '二层坐在金柱上，比一层小一圈，四面隔扇窗。守城时这里是指挥和瞭望的地方。', g => {
    g.add(box(2 * JX + 0.4, 0.25, 2 * JZ + 0.4, M.wood, 0, y2 - 0.1));
    g.add(wallsRect(JX, JZ, 3, 2, y2 + 0.1, h2 - 0.6, M));
    g.add(beamRect(JX, JZ, 3, 2, y2 + h2 - 0.5, 0.45, 0.28, M));
    if (towerPlaque) { const tp = new THREE.Mesh(new THREE.PlaneGeometry(3.0, 0.9), towerPlaque); tp.position.set(0, y2 + h2 - 1.05, JZ + 0.12); g.add(tp); } // 城楼匾额（朝城外）
  });

  // ⑭ 二层斗拱
  L('二层斗拱', '第二圈斗拱托着上层屋顶。', g => {
    g.add(dougongBand({ hx: JX, hz: JZ, perX: 6, perZ: 4, y: y2 + h2 + 0.08, s: 0.5 }, M));
  });

  // ⑮ 梁架
  const yR0 = y2 + h2 + 1.05, yR1 = yR0 + 2.6;
  L('屋顶梁架', '屋顶里的木构架：五架梁、三架梁、瓜柱一层层把屋脊顶起来，檩条横着搭在上面，椽子和瓦再铺在檩条上。', g => {
    for (const x of [-JX, -JX / 3, JX / 3, JX]) {
      g.add(box(0.28, 0.4, 2 * JZ + 0.4, M.beamRaw, x, yR0 - 0.4, 0));
      g.add(box(0.24, 0.32, JZ * 1.1, M.beamRaw, x, yR0 + 0.75, 0));
      for (const z of [-JZ * 0.55, JZ * 0.55]) g.add(box(0.2, 1.0, 0.2, M.beamRaw, x, yR0 + 0.15, z));
      g.add(box(0.2, 1.4, 0.2, M.beamRaw, x, yR0 + 1.55, 0));
    }
    for (const [z, y] of [[0, yR1 - 0.15], [JZ * 0.55, yR0 + 1.0], [-JZ * 0.55, yR0 + 1.0], [JZ, yR0 + 0.1], [-JZ, yR0 + 0.1]]) {
      const c = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.13, 2 * JX + 1.2, 10), M.beamRaw); c.rotation.z = Math.PI / 2; c.position.set(0, y, z); g.add(c);
    }
  });

  // ⑯ 歇山顶
  L('上檐 · 歇山顶', '最上面是歇山顶：下半截四面坡，上半截两面坡，两头留出三角形的山花。这是城楼最常见的屋顶。', g => {
    g.add(eaveRing({ WoX: JX + 1.9, WoZ: JZ + 1.9, WiX: JX - 0.3, WiZ: JZ - 0.25, yo: yR0 - 0.75, yi: yR0 + 0.2, flare: 0.6, lift: 0.7 }, M));
    g.add(gableRoof({ half: JX - 0.4, w: JZ - 0.1, y0: yR0 + 0.1, y1: yR1, axis: 'x' }, M));
  });

  layers.forEach(l => l.group.traverse(o => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } }));
  return { layers, height: yR1 + 1 };
}

