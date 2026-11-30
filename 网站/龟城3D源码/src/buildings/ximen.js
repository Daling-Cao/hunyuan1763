import * as THREE from 'three';
import * as T from '../textures.js';
import { eaveRing, gableRoof } from '../roof.js';
import { box, columnsRect, archBlock } from '../parts.js';
import { buildGate } from './gate.js';

// 西门 · 平川门 —— 全城规格最高的城门
// 依据（韩众城《浑源古城的历史传承及遗存》所引万历、乾隆《浑源州志》）：
//   · 西城门额题「平川」，城楼额题「八水环清」（万历志）；
//   · 东西两门「护以瓮城，外又为月城」（万历志）；
//   · 乾隆《州城全图》：瓮城门与城门正对；瓮城外有内、外两道矩形月城——
//     内月城为长条形，包住整个瓮城，东墙即西城墙，西、南、北各开一门，南北墙约为西墙的四分之一；
//     外月城近正方形，接在内月城西墙中段外，南、西、北三面墙各约为内月城西墙之半，各开一门，其东门即内月城西门。
//   · 1937 年 9 月 15 日日军用大炮轰开的就是这座西门；1945 年 10 月拆城。
// 尺寸按州志图比例与上述文字推算；月城墙高、门楼样式属合理推测。
const TW = 16, TH = 5, R = TW + TH, ZC = 5;
const GZ = 12;                // 瓮城门与内月城西墙之间留出的通道
const ZI = ZC + R + GZ;       // 内月城西墙
const XL = 2 * (ZI - ZC);     // 内月城半长：西墙长 = 4 × 南北墙
const XO = XL / 2;            // 外月城半宽：三面墙各为内月城西墙之半
const ZO = ZI + 2 * XO;       // 外月城西墙
const YH = 7, YT = 3;         // 月城墙高、厚

// 一段直墙（含外沿垛口），从 (x0,z0) 到 (x1,z1)
function wall(g, M, x0, z0, x1, z1, outward) {
  const L = Math.hypot(x1 - x0, z1 - z0), ang = Math.atan2(x1 - x0, z1 - z0) - Math.PI / 2;
  const w = box(L, YH, YT, M.brick, (x0 + x1) / 2, YH / 2, (z0 + z1) / 2); w.rotation.y = ang; g.add(w);
  const n = Math.max(1, Math.floor(L / 2.8));
  const ox = Math.sin(ang + Math.PI / 2) * 0, nx = outward[0], nz = outward[1];
  for (let i = 0; i < n; i++) {
    const t = (i + 0.5) / n; const m = box(1.3, 0.9, 0.5, M.brick, x0 + (x1 - x0) * t + nx * (YT / 2 - 0.25), YH + 0.45, z0 + (z1 - z0) * t + nz * (YT / 2 - 0.25));
    m.rotation.y = ang; g.add(m);
  }
}
// 月城门：券门墩 + 小门楼。axis='x' 表示门洞沿 x 方向穿过
function gateHouse(g, M, x, z, axis, withHouse = true) {
  const gb = archBlock(3.6, YT / 2 + 0.6, YH, 1.8, 2.9, M.brick, T.boxUV); gb.position.set(x, 0, z); if (axis === 'x') gb.rotation.y = Math.PI / 2; g.add(gb);
  if (!withHouse) return;
  const h = new THREE.Group(); h.position.set(x, YH, z); if (axis === 'x') h.rotation.y = Math.PI / 2;
  h.add(box(6.4, 0.25, 3.6, M.stone, 0, 0.12, 0));
  h.add(columnsRect(2.6, 1.3, 2, 1, 0.25, 2.6, 0.15, M));
  h.add(box(5.0, 2.2, 2.2, M.wall, 0, 1.4, 0));
  h.add(eaveRing({ WoX: 3.9, WoZ: 2.6, WiX: 2.2, WiZ: 0.9, yo: 2.85, yi: 3.6, flare: 0.35, lift: 0.4 }, M));
  h.add(gableRoof({ half: 2.1, w: 1.0, y0: 3.55, y1: 4.7, axis: 'x' }, M));
  g.add(h);
}

const extraLayers = [
  {
    name: '内月城',
    desc: '瓮城外面又包了一道长条形的城墙，叫「内月城」，东边就借用大城墙。它像一圈环形通道绕着瓮城：西、南、北各开一门，从三个方向来的人马都先进到这里，再穿过瓮城门、城门进城。敌人要进城，得先过月城，再过瓮城，最后才到城门——一关套一关。',
    build: (g, M) => {
      wall(g, M, -XL, ZI, -3.8, ZI, [0, 1]); wall(g, M, 3.8, ZI, XL, ZI, [0, 1]);          // 西墙，正中开门
      gateHouse(g, M, 0, ZI, 'z', false);
      g.add(box(7, 0.06, GZ + 2, M.paving, 0, 0.13, ZC + R + GZ / 2));                    // 瓮城门到月城西门的路
      for (const s of [-1, 1]) {                                                          // 月城里的环形通道
        g.add(box(XL - R + 2, 0.06, 6, M.paving, s * (R + (XL - R) / 2), 0.13, (ZC + ZI) / 2));
        g.add(box(R + 2, 0.06, 6, M.paving, s * (R / 2), 0.13, ZC + R + GZ / 2));
        g.add(box(6, 0.06, ZI - ZC - GZ - 2, M.paving, s * (R + 2), 0.13, (ZC + ZI) / 2 - 4));
        g.add(box(24, 0.06, 6, M.paving, s * (XL + 12), 0.13, (ZC + ZI) / 2));            // 南、北门外的路
      }
      for (const s of [-1, 1]) {                                                          // 南、北墙，正中开门
        const zm = (ZC + ZI) / 2;
        wall(g, M, s * XL, ZC, s * XL, zm - 3.8, [s, 0]); wall(g, M, s * XL, zm + 3.8, s * XL, ZI + YT / 2, [s, 0]);
        gateHouse(g, M, s * XL, zm, 'x', false);
      }
    },
  },
  {
    name: '外月城',
    desc: '内月城西边再接一座方方正正的「外月城」，南、西、北三面各开一门，进出西门的车马都从这里分流。整套城门有城门、瓮城、内月城、外月城四道关，是浑源城规格最高的一座门。',
    build: (g, M) => {
      for (const s of [-1, 1]) {
        const zm = (ZI + ZO) / 2;
        wall(g, M, s * XO, ZI, s * XO, zm - 3.8, [s, 0]); wall(g, M, s * XO, zm + 3.8, s * XO, ZO + YT / 2, [s, 0]);
        gateHouse(g, M, s * XO, zm, 'x', false);
      }
      wall(g, M, -XO - YT / 2, ZO, -3.8, ZO, [0, 1]); wall(g, M, 3.8, ZO, XO + YT / 2, ZO, [0, 1]);
      gateHouse(g, M, 0, ZO, 'z', false);
      // 外月城里和门外的路面
      g.add(box(7, 0.06, ZO - ZI + 30, M.paving, 0, 0.13, (ZI + ZO + 30) / 2));
      for (const s of [-1, 1]) g.add(box(XO + 24, 0.06, 6, M.paving, s * (XO + 24) / 2, 0.135, (ZI + ZO) / 2));
    },
  },
  {
    name: '月城门楼',
    desc: '州志图上，月城的每座门上都画着一座小门楼。这里在六座月城门上各盖一座单开间的小楼。',
    build: (g, M) => {
      const zmI = (ZC + ZI) / 2, zmO = (ZI + ZO) / 2;
      for (const s of [-1, 1]) { gateHouse(g, M, s * XL, zmI, 'x'); gateHouse(g, M, s * XO, zmO, 'x'); }
      gateHouse(g, M, 0, ZO, 'z'); gateHouse(g, M, 0, ZI, 'z');
      // 只保留门楼（门墩已在前两层里），删掉这里重复生成的门墩
      g.children = g.children.filter(c => !(c.isMesh && c.geometry.type === 'ExtrudeGeometry'));
    },
  },
];

export default {
  walkStart: [0, 0, 118],              // 步行游览的出发点（本地坐标）
  id: 'ximen',
  name: '平川门',
  era: '明万历二年（1574）包砖；1937 年被日军炮轰；1945 年拆城，按州志复原',
  rotY: -Math.PI / 2,              // 本地 +z 朝西（城外）
  build: M => buildGate(M, {
    TW, TH, gateName: '平川', nameNote: '出西门是一马平川的浑河谷地。1937 年 9 月 15 日，日军就是用大炮轰开这座门攻进县城的。',
    plaque: M.plaquePC, towerPlaque: M.plaqueBSHQ, bridge: false,
    towerText: '二层坐在金柱上，比一层小一圈，四面隔扇窗，朝城外挂着楼匾「八水环清」（万历州志所记）。',
    extraLayers,
  }),
  cam: { near: [-125, 70, 105], targetY: 4, explode: [-175, 100, 150], explodeTargetY: 26 },
  nightLights: { r: 70, h: 16 },
  wallGap: TW,
  parapetGap: TW + 4,
  outerGap: R,
  moatGap: XO + 4,
};
