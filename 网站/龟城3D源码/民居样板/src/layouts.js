import { kangHouse as kangHouse0 } from './kang.js';
const kangHouse = (C, extra, k) => (C.named ? C.named('火炕', '晋北人家睡觉、取暖的炕：灶里烧火，热烟从炕面底下的炕洞走一遍，把整铺炕烤热，再从烟囱出去。点「拆开看」看里面的构造。', () => kangHouse0(C, extra, k), { kang: { L: k.x1 - k.x0, W: k.d1 - k.d0 } }) : kangHouse0(C, extra, k));
import * as THREE from 'three';
import { makeKit, begin, hall, yaodong } from './kit.js';
import { ZHENGFANG, XIANGFANG, DAOZUO, LOUFANG, ERFANG, PUMIAN, PENG, PUMIAN_TL, PUDIAN, TUNFANG, YAO3, KANJIALOU, GUOTING, MENLOU, YOULANG, XIULOU, ZUOFANG, CANGFANG,
  YIMIANPO, WUJIAN, FANGUAN, CHAGUAN, DANGPU, CUFANG, YOUFANG, RANFANG, CHEDIAN, MAJIU, TONGPU, KAOYA, SHUFANG } from './types.js';
import { tx } from './signs.js';
import { buildTree, lowTree } from './trees.js';

// =====================================================================
// 浑源民居 · 院落组合（示意复原）
// 世界坐标：x 向东，z 向南（米）。四种院子：
//   yijin    一进四合院：北房、东西厢、倒座、东南随墙门、座山影壁
//   liangjin 两进院：后院二层楼房带两个耳房（伙房）、东西厢；垂花门隔开前院；前院倒座、车马棚、门内影壁
//   pumian   铺面后宅：临街二层铺面楼，后门通后院；后院正房、两间厢房、车马棚；铺子旁边一条过道走侧门
//   sanhe    窄三合院：北房、一溜东厢，西边鸡窝柴垛茅厕
// =====================================================================

// 两间的小厢房（三合院、铺面后院用）
const XIANG2 = {
  ...XIANGFANG, name: '厢房（两间）', bays: [3.0, 3.0],
  facade: { d: 0, sill: 0.8, top: 2.5, openings: [{ t: 'win', x0: -2.8, x1: -1.9 }, { t: 'door', x0: -1.9, x1: -0.95 }, { t: 'win', x0: -0.95, x1: -0.13 }, { t: 'win', x0: 0.13, x1: 2.8 }] },
  steps: [[-2.0, -0.85]],
  interior(c) {
    const { b, box, solid, GI } = c;
    kangHouse(c, c.extra, { x0: 0.2, x1: GI - 0.015, d0: 0.175, d1: 2.03, head: 'x0', fire: 'kou' });
    box(b('wood'), -2.6, -1.2, 0, 0.75, 3.15, 3.73); solid(-2.6, -1.2, 3.15, 3.73, 0, 0.8);
    box(b('cloth'), 0.8, 1.7, 0.64, 1.1, 1.4, 1.9);   // 炕上叠的被褥
  },
};

// —— 院子里的东西：墙、门、影壁、甬路…… 都用世界坐标 (x, z) ——
function yard(K) {
  const ground = [], walls = [], low = [];
  const Y = begin(K, '院子', { h0: 0 }), { box } = Y, D = z => -z;
  const bx = (b, k, x0, x1, y0, y1, z0, z1) => box(b(k), x0, x1, y0, y1, D(z1), D(z0));
  const solid = (x0, x1, z0, z1, y0 = 0, y1 = 4) => Y.solid(x0, x1, D(z1), D(z0), y0, y1);
  const opt2 = o => (o && o.couplet ? Y.textReg(o.couplet.id, 'couplet', o.couplet.text) : null);
  const T = {
    path: (x0, x1, z0, z1) => ground.push(b => bx(b, 'path', x0, x1, 0, 0.03, z0, z1)),
    wall: (x0, x1, z0, z1, H = 3.2, mat = 'brick') => (low.push(b => bx(b, mat, x0, x1, 0, H + 0.14, z0, z1)), walls.push(b => { bx(b, mat, x0, x1, 0, H, z0, z1); bx(b, mat === 'adobe' ? 'mud' : 'tile', x0 - 0.06, x1 + 0.06, H, H + 0.14, z0 - 0.06, z1 + 0.06); solid(x0, x1, z0, z1); })),
    // 随墙门：开在一道东西向的墙上（墙中线 z），门朝南
    gate: (x, z, w = 1.3, opt = {}) => (low.push(b => { bx(b, 'brick', x - 0.75 - w / 2, x + 0.75 + w / 2, 0, 3.6, z - 0.35, z + 0.35); bx(b, 'tile', x - 1.2 - w / 2 + 0.4, x + 1.2 + w / 2 - 0.4, 3.6, 4.2, z - 1.0, z + 1.0); bx(b, 'gateDoor', x - w / 2, x + w / 2, 0, 2.5, z + 0.35, z + 0.37); }), walls.push((b, extra) => {
      const g0 = x - w / 2, g1 = x + w / 2, zf = z - 0.35, zb = z + 0.35;
      for (const [a, c] of [[x - 0.8 - w / 2 + 0.05, g0], [g1, x + 0.8 + w / 2 - 0.05]]) { bx(b, 'brick', a, c, 0, 3.45, zf, zb); solid(a, c, zf, zb); }
      bx(b, 'brick', g0, g1, 2.62, 3.45, zf, zb); bx(b, 'wood', g0 - 0.05, g1 + 0.05, 2.5, 2.62, z - 0.1, z + 0.1);
      for (const xx of [x - 0.3, x + 0.3]) Y.cylV(b('wood'), 0.06, xx, 2.52, 2.6, D(z - 0.19));   // 门簪
      bx(b, 'stone', g0 - 0.02, g1 + 0.02, 0, 0.12, z - 0.07, z + 0.07);
      for (const xx of [g0 - 0.12, g1 + 0.12]) bx(b, 'stone', xx - 0.11, xx + 0.11, 0, 0.5, z - 0.4, z + 0.4);     // 门墩石
      bx(b, 'brickLight', x - 0.95 - w / 2, x + 0.95 + w / 2, 3.45, 3.6, zf - 0.12, zb + 0.12);                       // 冰盘檐
      const ridge = 4.12;
      for (const s of [-1, 1]) { const Hr = 1.15, drop = 0.55, ang = Math.atan2(drop, Hr), q = new THREE.BoxGeometry(w + 1.2, 0.14, Math.hypot(Hr, drop) + 0.05); q.rotateX(s * ang); q.translate(x, ridge - 0.1 - drop / 2, z + s * Hr / 2); b('tile').push(q.toNonIndexed()); }
      bx(b, 'tile', x - w / 2 - 0.65, x + w / 2 + 0.65, ridge - 0.12, ridge + 0.1, z - 0.12, z + 0.12);
      for (const s of [-1, 1]) { const xx = x + s * (w / 2 + 0.57); bx(b, 'tile', xx - 0.1, xx + 0.1, ridge - 0.05, ridge + 0.32, z - 0.11, z + 0.11); bx(b, 'tile', xx + s * 0.06 - 0.06, xx + s * 0.06 + 0.06, ridge + 0.32, ridge + 0.42, z - 0.09, z + 0.09); }   // 蚰蜒头
      Y.pairDoor(extra, { x0: g0, x1: g1, hd: D(z), y0: 0.12, h: 2.36, kind: 'ban', mat: K.M.gateDoor, couplet: opt.couplet && Y.textReg(opt.couplet.id, 'couplet', opt.couplet.text) });
      if (opt.lanterns) for (const s of [-1, 1]) Y.lantern(b, x + s * 1.05, 2.85, D(zb + 0.55));   // 门口一对红灯笼
      if (opt.plaque) {   // 门匾：挂在门楼正面
        bx(b, 'wood', x - 0.62, x + 0.62, 2.7, 3.36, zb, zb + 0.05);
        Y.textPlane(extra, Y.textReg(opt.plaque.id, 'plaque', opt.plaque.text), { w: 1.12, h: 0.54, x, y: 3.03, z: zb + 0.054 });
      }
    })),
    // 水井：石井圈、木架、辘轳
    well: (x, z) => walls.push(b => {
      Y.cylV(b('stone'), 0.6, x, 0, 0.55, D(z), 20); Y.cylV(b('pit'), 0.42, x, 0.55, 0.56, D(z), 16);
      for (const s of [-1, 1]) bx(b, 'woodRaw', x + s * 0.75 - 0.06, x + s * 0.75 + 0.06, 0, 1.45, z - 0.06, z + 0.06);
      Y.cylX(b('woodRaw'), 0.12, x - 0.7, x + 0.7, 1.3, D(z), 12); Y.cylX(b('iron'), 0.025, x + 0.7, x + 0.95, 1.3, D(z), 6);
      bx(b, 'woodRaw', x + 0.92, x + 0.97, 1.0, 1.3, z - 0.025, z + 0.025);
      Y.cylV(b('woodRaw'), 0.13, x, 0.6, 0.85, D(z - 0.2), 10);   // 水桶
      solid(x - 0.8, x + 0.8, z - 0.6, z + 0.6, 0, 1.5);
    }),
    // 院里的树：kind 'huai' 槐树 / 'zao' 枣树 / 'yang' 杨树 / 'liu' 柳树 / 'yu' 榆树（trees.js 里一节一节长出来）
    tree: (x, z, kind = 'huai') => {
      low.push(b => { const L = lowTree(kind, x, z); for (const m in L) b(m).push(...L[m]); });
      walls.push(b => { const t = buildTree(kind, x, z); for (const m in t.B) b(m).push(...t.B[m]); solid(x - t.r - 0.05, x + t.r + 0.05, z - t.r - 0.05, z + t.r + 0.05, 0, 3); });
    },
    // 砖砌露天台阶（上窑顶），沿 z 方向：从 z0（地面）往 z1 走高到 top
    stair: (x0, x1, z0, z1, top) => walls.push(b => {
      const n = Math.round(top / 0.2), rise = top / n, run = (z1 - z0) / n;
      for (let k = 1; k <= n; k++) { const za = z0 + (k - 1) * run, zb = za + run; bx(b, 'brick', x0, x1, 0, k * rise - 0.05, Math.min(za, zb), Math.max(za, zb)); bx(b, 'stone', x0 - 0.02, x1 + 0.02, k * rise - 0.05, k * rise, Math.min(za, zb), Math.max(za, zb)); Y.floor(x0, x1, D(Math.max(za, zb)), D(Math.min(za, zb)), k * rise); }
      solid(x0 - 0.3, x0, Math.min(z0, z1), Math.max(z0, z1), 0.3, top + 1);   // 靠院子一侧挡一下，不会从半空掉下去
    }),
    lantern: (x, y, z) => walls.push(b => Y.lantern(b, x, y, D(z))),
    landing: (x0, x1, z0, z1, top) => walls.push(b => { bx(b, 'brick', x0, x1, 0, top - 0.05, z0, z1); bx(b, 'stone', x0, x1, top - 0.05, top, z0, z1); Y.floor(x0, x1, D(z1), D(z0), top); solid(x1, x1 + 0.08, z0, z1, top, top + 1); }),
    // 柴门：土坯墙上的木栅门（两根木柱、一道横梁、两扇门）
    chaimen: (x, z, w = 1.4, opt = {}) => walls.push((b, extra) => {
      for (const s of [-1, 1]) { bx(b, 'woodRaw', x + s * (w / 2 + 0.08) - 0.08, x + s * (w / 2 + 0.08) + 0.08, 0, 2.3, z - 0.08, z + 0.08); solid(x + s * (w / 2 + 0.08) - 0.08, x + s * (w / 2 + 0.08) + 0.08, z - 0.08, z + 0.08); }
      bx(b, 'woodRaw', x - w / 2 - 0.25, x + w / 2 + 0.25, 2.2, 2.32, z - 0.08, z + 0.08);
      Y.pairDoor(extra, { x0: x - w / 2, x1: x + w / 2, hd: D(z), y0: 0.05, h: 1.6, kind: 'ban', mat: K.M.woodRaw, couplet: opt2(opt) });
    }),
    // 羊圈：土坯矮墙围一圈，南面留口；北头一溜草棚，里面石槽、草料
    pen: (x0, x1, z0, z1) => walls.push(b => {
      const H = 1.2, t = 0.3, g0 = (x0 + x1) / 2 - 0.5, g1 = g0 + 1.0;
      for (const [a, c, e, f] of [[x0, x1, z0, z0 + t], [x0, x0 + t, z0, z1], [x1 - t, x1, z0, z1], [x0, g0, z1 - t, z1], [g1, x1, z1 - t, z1]]) { bx(b, 'adobe', a, c, 0, H, e, f); bx(b, 'mud', a - 0.03, c + 0.03, H, H + 0.06, e - 0.03, f + 0.03); solid(a, c, e, f, 0, H); }
      for (const x of [x0 + 0.4, (x0 + x1) / 2, x1 - 0.4]) bx(b, 'woodRaw', x - 0.06, x + 0.06, 0, 1.75, z0 + 1.9, z0 + 2.02);
      const q = new THREE.BoxGeometry(x1 - x0, 0.12, 2.3); q.rotateX(-0.25); q.translate((x0 + x1) / 2, 1.95, z0 + 1.05); b('straw').push(q.toNonIndexed());
      bx(b, 'stone', x0 + 0.5, x1 - 0.5, 0, 0.45, z0 + 0.4, z0 + 0.75); solid(x0 + 0.5, x1 - 0.5, z0 + 0.4, z0 + 0.75, 0, 0.5);
      bx(b, 'straw', x0 + 0.4, x0 + 1.4, 0, 0.7, z0 + 1.0, z0 + 1.7); solid(x0 + 0.4, x0 + 1.4, z0 + 1.0, z0 + 1.7, 0, 0.7);
    }),
    // 菜园：矮土埂围着，一垄一垄菜
    garden: (x0, x1, z0, z1) => walls.push(b => {
      const t = 0.18, g0 = (x0 + x1) / 2 - 0.4, g1 = g0 + 0.8;
      for (const [a, c, e, f] of [[x0, x1, z0, z0 + t], [x0, x0 + t, z0, z1], [x1 - t, x1, z0, z1], [x0, g0, z1 - t, z1], [g1, x1, z1 - t, z1]]) { bx(b, 'mud', a, c, 0, 0.28, e, f); solid(a, c, e, f, 0, 0.3); }
      let k = 0;
      for (let z = z0 + 0.5; z < z1 - 0.4; z += 0.65) {
        bx(b, 'mud', x0 + 0.35, x1 - 0.35, 0, 0.12, z - 0.17, z + 0.17); solid(x0 + 0.35, x1 - 0.35, z - 0.17, z + 0.17, 0, 0.12);
        for (let x = x0 + 0.5; x < x1 - 0.4; x += 0.32) { const f = new THREE.IcosahedronGeometry(0.11 + ((k++ * 7) % 5) * 0.012, 0); f.scale(1, 0.7, 1); f.translate(x, 0.2, z); b(k % 3 ? 'leaf2' : 'leaf').push(f.index ? f.toNonIndexed() : f); }
      }
    }),
    // 碾子：大石盘上一个石碾滚，木框套着绕中轴转
    nianzi: (x, z) => walls.push(b => {
      Y.cylV(b('stone'), 1.25, x, 0, 0.45, D(z), 28); Y.cylV(b('woodRaw'), 0.06, x, 0.45, 1.3, D(z), 8);
      Y.cylX(b('stone'), 0.32, x + 0.15, x + 1.05, 0.77, D(z), 18);
      for (const dz of [-0.4, 0.4]) bx(b, 'woodRaw', x - 0.05, x + 1.25, 0.72, 0.8, z + dz - 0.04, z + dz + 0.04);
      bx(b, 'woodRaw', x + 1.2, x + 1.28, 0.72, 0.8, z - 0.4, z + 0.4);
      solid(x - 1.25, x + 1.25, z - 1.25, z + 1.25, 0, 1.0);
    }),
    // 晒的粮食（摊在地上）
    grain: (x0, x1, z0, z1) => ground.push(b => bx(b, 'straw', x0, x1, 0, 0.04, z0, z1)),
    // 座山影壁：贴在一面朝南的山墙上（墙面在 zFace，影壁往南凸）
    yingbiGable: (x0, x1, zFace) => (low.push(b => bx(b, 'brickLight', x0, x1, 0, 3.4, zFace, zFace + 0.34)), walls.push(b => yingbiBody(b, x0, x1, zFace, zFace + 0.34, false))),
    // 独立影壁：两面都做
    yingbiFree: (x0, x1, zc) => (low.push(b => bx(b, 'brickLight', x0, x1, 0, 3.4, zc - 0.17, zc + 0.17)), walls.push(b => yingbiBody(b, x0, x1, zc - 0.17, zc + 0.17, true))),
    // 垂花门：开在一道东西向的墙上，朝南
    chui: (x, z, opt = {}) => walls.push((b, extra) => {
      const w = 1.7, cx = 0.95, H = 3.25;
      bx(b, 'stone', x - 1.35, x + 1.35, 0, 0.15, z - 0.75, z + 0.75); Y.floor(x - 1.35, x + 1.35, D(z + 0.75), D(z - 0.75), 0.15);
      for (const s of [-1, 1]) { Y.cylV(b('red'), 0.13, x + s * cx, 0.15, H, D(z)); solid(x + s * cx - 0.13, x + s * cx + 0.13, z - 0.13, z + 0.13); }
      for (const s of [-1, 1]) bx(b, 'red', x + s * cx - 0.11, x + s * cx + 0.11, H - 0.35, H, z - 1.0, z + 1.0);   // 麻叶抱头梁，前后挑出
      for (const zz of [-0.85, 0.85]) {
        bx(b, 'green', x - cx - 0.1, x + cx + 0.1, H - 0.55, H - 0.35, z + zz - 0.07, z + zz + 0.07);   // 檐枋
        bx(b, 'red', x - cx + 0.12, x + cx - 0.12, H - 0.85, H - 0.55, z + zz - 0.03, z + zz + 0.03);   // 花板
        for (const s of [-1, 1]) { Y.cylV(b('red'), 0.08, x + s * cx, H - 0.95, H - 0.35, D(z + zz)); const q = new THREE.SphereGeometry(0.12, 10, 8); q.scale(1, 1.3, 1); q.translate(x + s * cx, H - 1.0, z + zz); b('green').push(q.toNonIndexed()); }   // 垂柱、垂莲
      }
      bx(b, 'green', x - cx, x + cx, H - 0.35, H - 0.15, z - 0.07, z + 0.07);
      for (const s of [-1, 1]) Y.cylX(b('purlin'), 0.1, x - 1.5, x + 1.5, H + 0.05, D(z + s * 0.85));
      // 卷棚悬山顶
      const prof = [], n = 18, R = 1.35, top = H + 0.75;
      for (let i = 0; i <= n; i++) { const t = -1 + 2 * i / n, zz = z + t * R; prof.push([zz, top - 0.6 * Math.pow(Math.abs(t), 1.6)]); }
      const poly = (o0, o1) => [...prof.map(([zz, y]) => [D(zz), y + o0]), ...prof.slice().reverse().map(([zz, y]) => [D(zz), y + o1])];
      Y.extX(b('woodRaw'), poly(-0.22, -0.12), x - 1.55, x + 1.55); Y.extX(b('tile'), poly(-0.12, 0.0), x - 1.6, x + 1.6);
      for (let xx = x - 1.45; xx <= x + 1.46; xx += 0.24) Y.extX(b('tile'), poly(0, 0.07), xx - 0.05, xx + 0.05);
      // 屏门四扇（绿），往北推开
      Y.pairDoor(extra, { x0: x - cx + 0.13, x1: x + cx - 0.13, hd: D(z), y0: 0.15, h: H - 0.95 - 0.15, kind: 'ban', mat: K.M.green });
      if (opt.plaque) { bx(b, 'wood', x - 0.62, x + 0.62, H - 0.82, H - 0.4, z + 0.12, z + 0.16); Y.textPlane(extra, Y.textReg(opt.plaque.id, 'plaque', opt.plaque.text), { w: 1.12, h: 0.34, x, y: H - 0.61, z: z + 0.165 }); }
    }),
    coop: (x0, x1, z0, z1) => walls.push(b => { bx(b, 'brick', x0, x1, 0, 0.95, z0, z1); bx(b, 'tile', x0 - 0.1, x1, 0.95, 1.05, z0, z1 + 0.15); bx(b, 'pit', (x0 + x1) / 2 - 0.15, (x0 + x1) / 2 + 0.15, 0.05, 0.4, z1, z1 + 0.02); solid(x0, x1, z0, z1 + 0.15, 0, 1.1); }),
    pile: (x0, z0) => walls.push(b => { for (let i = 0; i < 6; i++) bx(b, 'straw', x0 + (i % 3) * 0.32, x0 + 0.3 + (i % 3) * 0.32, 0, 1.1 - Math.floor(i / 3) * 0.3, z0 + Math.floor(i / 3) * 0.4, z0 + 0.95); solid(x0, x0 + 0.95, z0, z0 + 0.95, 0, 1.2); }),
    jar: (x, z) => walls.push(b => { Y.cylV(b('jar'), 0.42, x, 0, 0.85, D(z)); solid(x - 0.45, x + 0.45, z - 0.45, z + 0.45, 0, 1); }),
    mill: (x, z) => walls.push(b => { Y.cylV(b('stone'), 0.55, x, 0, 0.75, D(z)); Y.cylV(b('stone'), 0.45, x, 0.75, 0.95, D(z)); solid(x - 0.55, x + 0.55, z - 0.55, z + 0.55, 0, 1); }),
    // 茅厕（旱厕）：矮砖墙（或土坯墙）围一圈，open 那一面留口（'n' = -z 北面，'s' = +z 南面）；
    // 里面挖坑、坑上架两块踏石，墙角埋一口粪缸，墙上靠一把长柄粪勺。pub：客店、饭馆、大车店给客人用的大茅房，两个坑位，中间一道矮隔墙，上面搭草棚遮雨雪
    // 依据：北方旧式院落多在院子角落设露天旱厕，定期由「掏粪的」进院掏走；具体做法为示意
    toilet: (x0, x1, z0, z1, opt = {}) => walls.push(b => Y.named(opt.pub ? '旱厕（客人用）' : '茅厕', opt.pub
      ? '客店、饭馆、大车店后院给客人和车夫用的旱厕：几个坑位并排，坑上架踏石，上面搭草棚。城里没有公共厕所，过路的人也常借店里的茅房。粪由掏粪的定期来掏，拉出城卖给种地的人做肥料（示意复原）。'
      : '院子角落的露天旱厕：矮墙围着，地上一个粪坑，坑上架两块踏石，人蹲在上面。夜里和冬天在屋里用尿盆、夜壶，早上倒进来。掏粪的隔几天推着粪车来敲门，进院把粪掏走（示意复原）。', () => {
      const t = 0.24, H = opt.pub ? 1.9 : 1.7, mat = opt.mat || 'brick', top = mat === 'adobe' ? 'mud' : 'tile';
      const south = opt.open === 's', zo = south ? z1 : z0, zc = south ? z0 : z1;   // zo：留口那一面，zc：封死那一面
      const cx = (x0 + x1) / 2, gw = opt.pub ? 0.9 : 0.7, gap = [cx - gw / 2, cx + gw / 2];
      const wall = (a, c, e, f) => { bx(b, mat, a, c, 0, H, Math.min(e, f), Math.max(e, f)); bx(b, top, a - 0.03, c + 0.03, H, H + 0.07, Math.min(e, f) - 0.03, Math.max(e, f) + 0.03); solid(a, c, Math.min(e, f), Math.max(e, f), 0, 2); };
      wall(x0, x1, zc, zc + (south ? t : -t));
      for (const [a, c] of [[x0, x0 + t], [x1 - t, x1]]) wall(a, c, z0 + (south ? 0 : t), z1 - (south ? t : 0));
      for (const [a, c] of [[x0 + t, gap[0]], [gap[1], x1 - t]]) wall(a, c, zo, zo + (south ? -t : t));
      // 坑位：坑（深色）+ 两块踏石；大茅房两个坑位、中间一道矮隔墙
      const ia = x0 + t, ib = x1 - t, za = Math.min(zc, zo) + t, zb = Math.max(zc, zo) - t, zm = south ? za + 0.35 : zb - 0.35;   // 坑靠里墙
      const pits = opt.pub ? [ia + (ib - ia) * 0.27, ia + (ib - ia) * 0.73] : [cx];
      for (const px of pits) {
        bx(b, 'pit', px - 0.32, px + 0.32, 0.0, 0.015, zm - 0.28, zm + 0.28);
        for (const s of [-1, 1]) bx(b, 'stone', px + s * 0.2 - 0.12, px + s * 0.2 + 0.12, 0, 0.1, zm - 0.4, zm + 0.4);
      }
      if (opt.pub) { bx(b, mat, cx - 0.06, cx + 0.06, 0, 1.2, za, (za + zb) / 2 + 0.3); }
      // 粪缸：埋在墙角，只露缸口
      const jx = ib - 0.4, jz = south ? zb - 0.45 : za + 0.45;
      Y.cylV(b('jar'), 0.38, jx, 0, 0.22, D(jz), 16); Y.cylV(b('pit'), 0.31, jx, 0.221, 0.23, D(jz), 14);
      // 长柄粪勺靠在墙上
      { const q = new THREE.CylinderGeometry(0.025, 0.025, 1.9, 6); q.rotateZ(0.22); q.translate(ia + 0.25, 0.95, (za + zb) / 2); b('woodRaw').push(q.toNonIndexed()); Y.cylV(b('wood'), 0.12, ia + 0.05, 0.02, 0.2, D((za + zb) / 2), 10); }
      if (opt.pub) {   // 草棚：四根木杆撑一片草顶
        for (const xx of [x0 + 0.1, x1 - 0.1]) for (const zz of [z0 + 0.1, z1 - 0.1]) bx(b, 'woodRaw', xx - 0.05, xx + 0.05, H, 2.45, zz - 0.05, zz + 0.05);
        const q = new THREE.BoxGeometry(x1 - x0 + 0.5, 0.1, z1 - z0 + 0.6); q.rotateX(south ? -0.12 : 0.12); q.translate(cx, 2.5, (z0 + z1) / 2); b('straw').push(q.toNonIndexed());
      }
      solid(ia + 0.1, ib - 0.1, za + 0.1, zb - 0.1, 0, 0.12);   // 让人能点到「茅厕」这一件（矮矮一层，不挡人）
    }, { any: true })),
    // 天地爷龛：贴在一面朝南的墙上（墙面在 z），砖砌小龛、小瓦顶，里面贴红纸神位，下面一块香台
    shrine: (x, z, text) => walls.push((b, extra) => {
      bx(b, 'brick', x - 0.5, x + 0.5, 1.0, 2.3, z, z + 0.32); bx(b, 'pit', x - 0.32, x + 0.32, 1.25, 2.05, z + 0.32, z + 0.33);
      bx(b, 'brickLight', x - 0.58, x + 0.58, 2.3, 2.38, z, z + 0.42); bx(b, 'tile', x - 0.66, x + 0.66, 2.38, 2.5, z, z + 0.52); bx(b, 'tile', x - 0.7, x + 0.7, 2.5, 2.6, z + 0.02, z + 0.14);
      bx(b, 'stone', x - 0.45, x + 0.45, 1.0, 1.08, z, z + 0.5); Y.cylV(b('iron'), 0.08, x, 1.08, 1.2, D(z + 0.38), 10);   // 香台、香炉
      if (text) Y.textPlane(extra, Y.textReg(text.id, 'couplet', text.text), { w: 0.22, h: 0.7, x, y: 1.65, z: z + 0.335 });
      solid(x - 0.5, x + 0.5, z, z + 0.5, 0, 2.3);
    }),
    // 土地庙：墙角一座小砖庙，一人来高，瓦顶，龛里土地爷土地奶奶，门前石香案
    tudimiao: (x, z, couplet) => walls.push((b, extra) => {
      const zf = z + 0.45, zb = z - 0.55;
      bx(b, 'stone', x - 0.75, x + 0.75, 0, 0.3, zb - 0.1, zf + 0.15);
      bx(b, 'brick', x - 0.6, x + 0.6, 0.3, 0.55, zb, zf); bx(b, 'brick', x - 0.6, x + 0.6, 0.3, 1.6, zb, zb + 0.15);
      for (const s of [-1, 1]) bx(b, 'brick', s > 0 ? x + 0.32 : x - 0.6, s > 0 ? x + 0.6 : x - 0.32, 0.3, 1.6, zb, zf);
      bx(b, 'brick', x - 0.6, x + 0.6, 1.35, 1.6, zb, zf); bx(b, 'red', x - 0.32, x + 0.32, 0.55, 1.35, zb + 0.15, zb + 0.16);
      for (const dx of [-0.13, 0.13]) { Y.cylV(b(dx < 0 ? 'cloth' : 'green'), 0.09, x + dx, 0.55, 0.9, D(z - 0.15), 10); const h = new THREE.SphereGeometry(0.07, 10, 8); h.translate(x + dx, 0.97, z - 0.15); b('bun').push(h.toNonIndexed()); }
      bx(b, 'brickLight', x - 0.68, x + 0.68, 1.6, 1.7, zb - 0.06, zf + 0.06);
      for (const s of [-1, 1]) { const Hr = 0.62, drop = 0.38, q = new THREE.BoxGeometry(1.6, 0.1, Math.hypot(Hr, drop) + 0.05); q.rotateX(s * Math.atan2(drop, Hr)); q.translate(x, 2.05 - drop / 2, (zf + zb) / 2 + s * Hr / 2); b('tile').push(q.toNonIndexed()); }
      bx(b, 'tile', x - 0.85, x + 0.85, 2.0, 2.14, (zf + zb) / 2 - 0.08, (zf + zb) / 2 + 0.08);
      bx(b, 'stone', x - 0.4, x + 0.4, 0, 0.62, zf + 0.25, zf + 0.6); Y.cylV(b('iron'), 0.09, x, 0.62, 0.78, D(zf + 0.42), 10);
      if (couplet) for (const i of [0, 1]) Y.textPlane(extra, Y.textReg(couplet.id, 'couplet', couplet.text), { part: 1 - i, w: 0.16, h: 0.7, x: x + (i ? 0.46 : -0.46), y: 0.98, z: zf + 0.005 });
      solid(x - 0.75, x + 0.75, zb - 0.1, zf + 0.6, 0, 1.7);
    }),
    // 井亭：井上盖一座小亭，四根柱、卷棚瓦顶，下雨天也能打水
    jingting: (x, z) => {
      T.well(x, z);
      walls.push(b => {
        const ax = 1.3, az = 1.1, H = 2.55;
        for (const sx of [-1, 1]) for (const sz of [-1, 1]) { Y.cylV(b('red'), 0.09, x + sx * ax, 0, H, D(z + sz * az)); bx(b, 'stone', x + sx * ax - 0.16, x + sx * ax + 0.16, 0, 0.1, z + sz * az - 0.16, z + sz * az + 0.16); solid(x + sx * ax - 0.1, x + sx * ax + 0.1, z + sz * az - 0.1, z + sz * az + 0.1); }
        for (const sz of [-1, 1]) bx(b, 'wood', x - ax - 0.1, x + ax + 0.1, H - 0.25, H, z + sz * az - 0.07, z + sz * az + 0.07);
        for (const sx of [-1, 1]) bx(b, 'wood', x + sx * ax - 0.07, x + sx * ax + 0.07, H - 0.25, H, z - az - 0.1, z + az + 0.1);
        const prof = [], n = 14, R = az + 0.55, top = H + 0.6;
        for (let i = 0; i <= n; i++) { const t = -1 + 2 * i / n; prof.push([z + t * R, top - 0.55 * Math.pow(Math.abs(t), 1.5)]); }
        const poly = (o0, o1) => [...prof.map(([zz, y]) => [D(zz), y + o0]), ...prof.slice().reverse().map(([zz, y]) => [D(zz), y + o1])];
        Y.extX(b('woodRaw'), poly(-0.2, -0.1), x - ax - 0.45, x + ax + 0.45); Y.extX(b('tile'), poly(-0.1, 0.02), x - ax - 0.5, x + ax + 0.5);
        for (let xx = x - ax - 0.4; xx <= x + ax + 0.41; xx += 0.25) Y.extX(b('tile'), poly(0.02, 0.08), xx - 0.05, xx + 0.05);
      });
    },
    // 晾布架：两根高杆、几道横竿，上面搭着长长的靛蓝布；旁边一块踹布的元宝石
    liangbu: (x0, x1, z) => walls.push(b => {
      const H = 5.2;
      for (const x of [x0, x1]) { Y.cylV(b('woodRaw'), 0.09, x, 0, H, D(z), 8); solid(x - 0.12, x + 0.12, z - 0.12, z + 0.12, 0, H); for (const s of [-1, 1]) { const q = new THREE.CylinderGeometry(0.04, 0.04, 2.2, 6); q.rotateX(s * 0.45); q.translate(x, 0.95, z + s * 0.48); b('woodRaw').push(q.toNonIndexed()); } }
      for (const y of [H - 0.2, H - 1.4]) Y.cylX(b('woodRaw'), 0.04, x0, x1, y, D(z), 6);
      for (let x = x0 + 0.4; x < x1 - 0.3; x += 0.75) { const top = (Math.round(x * 10) % 2) ? H - 0.2 : H - 1.4; bx(b, 'blue', x, x + 0.5, 1.6, top, z - 0.01, z + 0.01); }
    }),
    yuanbao: (x, z) => walls.push(b => {   // 元宝石：底下一块凹槽石，上面一块元宝形大石，人站在上面左右踩，把布碾平碾亮
      bx(b, 'stone', x - 0.5, x + 0.5, 0, 0.2, z - 0.45, z + 0.45); bx(b, 'pit', x - 0.4, x + 0.4, 0.2, 0.21, z - 0.3, z + 0.3);
      const q = new THREE.CylinderGeometry(0.42, 0.42, 0.9, 16, 1, false, 0, Math.PI); q.rotateZ(Math.PI / 2); q.rotateX(Math.PI); q.translate(x, 0.65, z); b('stone').push(q.toNonIndexed());
      bx(b, 'stone', x - 0.5, x + 0.5, 0.62, 0.7, z - 0.42, z + 0.42); solid(x - 0.5, x + 0.5, z - 0.45, z + 0.45, 0, 0.7);
    }),
    // 大车：两个大木轮、车厢、两根车辕（朝 +z）
    cart: (x, z) => walls.push(b => {
      bx(b, 'woodRaw', x - 0.7, x + 0.7, 0.62, 0.72, z - 0.95, z + 0.95); for (const s of [-1, 1]) bx(b, 'woodRaw', x + s * 0.7 - 0.04, x + s * 0.7 + 0.04, 0.72, 1.0, z - 0.95, z + 0.95);
      for (const s of [-1, 1]) { Y.cylX(b('wood'), 0.62, x + s * 0.82 - 0.05, x + s * 0.82 + 0.05, 0.62, D(z), 20); Y.cylX(b('iron'), 0.08, x + s * 0.75, x + s * 0.92, 0.62, D(z), 8); }
      Y.cylX(b('woodRaw'), 0.05, x - 0.9, x + 0.9, 0.62, D(z), 8);
      for (const s of [-1, 1]) bx(b, 'woodRaw', x + s * 0.4 - 0.04, x + s * 0.4 + 0.04, 0.55, 0.62, z + 0.95, z + 2.3);
      solid(x - 0.9, x + 0.9, z - 0.95, z + 0.95, 0, 1.3);
    }),
    // 木料垛：一层层横放的原木（木料场用），x0..x1 是木头长度方向
    logs: (x0, x1, z0, z1, rows = 3) => { const r = 0.2, n = Math.max(2, Math.floor((z1 - z0) / (2 * r + 0.02))), h = rows * 2 * r * 0.9;
      low.push(b => bx(b, 'woodRaw', x0, x1, 0, h, z0, z1));
      walls.push(b => {
        for (let row = 0; row < rows; row++) { const m = n - row, off = row * r; for (let i = 0; i < m; i++) { const z = z0 + off + r + i * (2 * r + 0.02); if (z > z1 - r + 0.01) break; Y.cylX(b((i + row) % 3 ? 'woodRaw' : 'bark'), r * (0.85 + ((i * 7 + row) % 5) * 0.04), x0 + (i % 2) * 0.15, x1 - ((i + 1) % 2) * 0.2, r + row * 2 * r * 0.88, D(z), 10); } }
        for (const x of [x0 + 0.4, x1 - 0.4]) bx(b, 'woodRaw', x - 0.08, x + 0.08, 0, 0.12, z0 - 0.1, z1 + 0.1);   // 垫木
        solid(x0, x1, z0, z1, 0, h);
      }); },
    // 石槽：饮牲口的长石槽
    shicao: (x0, x1, z0, z1) => walls.push(b => { bx(b, 'stone', x0, x1, 0, 0.6, z0, z1); bx(b, 'dye', x0 + 0.08, x1 - 0.08, 0.5, 0.52, z0 + 0.08, z1 - 0.08); solid(x0, x1, z0, z1, 0, 0.6); }),
    finish() {
      Y.L('台基', '先平院子：甬路墁青砖，其余是夯实的土院。', b => ground.forEach(f => f(b)));
      Y.L('院墙、大门、影壁', '最后砌院墙补齐四角，开大门，立影壁；鸡窝、柴垛、水缸、石磨、茅厕各就各位。', (b, extra) => walls.forEach(f => f(b, extra)));
      Y.lowL(b => { low.forEach(f => f(b)); ground.forEach(f => f(b)); });
    },
  };
  function yingbiBody(b, x0, x1, za, zb, two) {   // 须弥座 + 方砖心 + 瓦顶
    const ya = 0.7, yb = 3.1;
    bx(b, 'stone', x0 - 0.1, x1 + 0.1, 0, ya, za - (two ? 0.1 : 0), zb + 0.1);
    bx(b, 'brickLight', x0, x1, ya, yb, za, zb);
    for (const [zf, s] of two ? [[zb, 1], [za, -1]] : [[zb, 1]]) {
      bx(b, 'floor', x0 + 0.3, x1 - 0.3, ya + 0.3, yb - 0.3, s > 0 ? zf - 0.05 : zf - 0.02, s > 0 ? zf + 0.02 : zf + 0.05);
      for (const [a, c] of [[x0 + 0.24, x0 + 0.3], [x1 - 0.3, x1 - 0.24]]) bx(b, 'brick', a, c, ya + 0.24, yb - 0.24, zf - 0.05, zf + 0.05);
      for (const y of [ya + 0.24, yb - 0.3]) bx(b, 'brick', x0 + 0.24, x1 - 0.24, y, y + 0.06, zf - 0.05, zf + 0.05);
    }
    bx(b, 'brickLight', x0 - 0.12, x1 + 0.12, yb, yb + 0.16, za - (two ? 0.12 : 0), zb + 0.12);
    bx(b, 'tile', x0 - 0.22, x1 + 0.22, yb + 0.16, yb + 0.32, za - (two ? 0.25 : 0), zb + 0.25);
    if (two) bx(b, 'tile', x0 - 0.25, x1 + 0.25, yb + 0.32, yb + 0.5, (za + zb) / 2 - 0.1, (za + zb) / 2 + 0.1);
    solid(x0 - 0.1, x1 + 0.1, za - (two ? 0.1 : 0), zb + 0.1);
  }
  return T;
}
const E = -Math.PI / 2, Wd = Math.PI / 2, S = Math.PI;   // 朝西（东厢）、朝东（西厢）、朝北（倒座）

// 院子尺寸放宽：甬路、过道、门口都留够一个人从容走过（一般 ≥1.2 米），不留只能侧身挤的死角
const er = w => ({ ...ERFANG, bays: [w], name: '耳房' });   // 耳房按空当量宽度，正好贴到院墙

// —— 一进四合院 ——
function yijin(K) {
  const T = yard(K);
  hall(K, ZHENGFANG, { x: 0, z: 0, pattern: 'bubu', couplet: tx('yijin.zheng.couplet'), seed: 1 });
  hall(K, XIANGFANG, { x: 5.0, z: 7.5, ry: E, pattern: 'denglong', seed: 2 }); hall(K, XIANGFANG, { x: -5.0, z: 7.5, ry: Wd, pattern: 'denglong', seed: 3 });
  hall(K, DAOZUO, { x: 0, z: 17.0, ry: S, pattern: 'mashan', seed: 4 });
  T.path(-0.8, 0.8, 1.9, 15.7); T.path(-3.75, -0.8, 6.9, 8.1); T.path(0.8, 3.75, 6.9, 8.1); T.path(5.5, 8.35, 12.7, 20.8); T.path(0.8, 5.5, 13.2, 14.4);
  for (const s of [-1, 1]) {
    const [xa, xb] = s > 0 ? [8.85, 9.35] : [-9.35, -8.85];
    T.wall(xa, xb, -6.35, 2.7); T.wall(xa, xb, 12.3, 21.3);
    T.wall(s > 0 ? 4.95 : -8.85, s > 0 ? 8.85 : -4.95, -6.35, -5.85);
  }
  T.wall(-8.85, -4.95, 20.8, 21.3); T.wall(4.95, 5.5, 20.8, 21.3); T.wall(8.3, 8.85, 20.8, 21.3);
  T.gate(6.9, 21.05, 1.3, { plaque: tx('yijin.gate.plaque'), couplet: tx('yijin.gate.couplet'), lanterns: true }); T.yingbiGable(5.7, 8.7, 12.3);
  T.coop(7.6, 8.85, -5.85, -4.7); T.pile(6.6, -5.8); T.jar(-8.1, -5.0); T.mill(-6.5, -4.3); T.toilet(-8.85, -7.15, -2.6, -0.7, { open: 's' });
  T.tree(-2.6, 4.2, 'huai'); T.tree(2.6, 11.0, 'zao');
  T.finish();
  return { spawn: [6.9, 24.5] };
}

// —— 两进院 ——
function liangjin(K) {
  const T = yard(K);
  hall(K, LOUFANG, { x: 0, z: 0, pattern: 'binglie', seed: 5 });
  hall(K, er(3.3), { x: -6.9, z: -2.15, pattern: 'grid', seed: 6 }); hall(K, er(3.3), { x: 6.9, z: -2.15, pattern: 'grid', seed: 7 });
  hall(K, XIANGFANG, { x: 5.0, z: 7.3, ry: E, pattern: 'bubu', seed: 8 }); hall(K, XIANGFANG, { x: -5.0, z: 7.3, ry: Wd, pattern: 'bubu', seed: 9 });
  hall(K, DAOZUO, { x: -1.0, z: 22.5, ry: S, pattern: 'mashan', seed: 10 });
  hall(K, PENG, { x: -5.8, z: 17.6, ry: Wd });
  T.path(-0.8, 0.8, 1.85, 13.0); T.path(-3.75, -0.8, 6.7, 7.9); T.path(0.8, 3.75, 6.7, 7.9);
  T.path(-0.8, 0.8, 14.5, 19.6); T.path(-1.8, 5.6, 19.6, 20.6); T.path(4.0, 5.6, 20.6, 26.2); T.path(5.6, 8.05, 24.3, 26.3);
  for (const s of [-1, 1]) { const [xa, xb] = s > 0 ? [8.85, 9.35] : [-9.35, -8.85]; T.wall(xa, xb, -5.85, 2.5); T.wall(xa, xb, 12.1, 26.8); }
  T.wall(-8.85, -5.95, 26.3, 26.8); T.wall(3.95, 5.2, 26.3, 26.8); T.wall(8.0, 8.85, 26.3, 26.8);
  T.wall(-8.85, -1.25, 13.5, 14.0); T.wall(1.25, 8.85, 13.5, 14.0); T.chui(0, 13.75, { plaque: tx('liangjin.chui.plaque') });
  T.gate(6.6, 26.55, 1.3, { plaque: tx('liangjin.gate.plaque'), couplet: tx('liangjin.gate.couplet'), lanterns: true }); T.yingbiFree(5.7, 8.85, 23.9);
  T.toilet(-8.85, -7.1, 24.3, 26.3); T.pile(-6.95, 25.2);
  T.coop(7.6, 8.85, 14.0, 15.1); T.jar(8.3, 17.6); T.mill(-3.4, 17.6);
  T.tree(2.6, 3.3, 'huai'); T.tree(-2.6, 10.4, 'zao'); T.tree(3.4, 17.4, 'zao');
  T.finish();
  return { spawn: [6.6, 30] };
}

// —— 铺面后宅 ——
function pumian(K) {
  const T = yard(K);
  hall(K, PUMIAN, { x: 0, z: 0, sign: tx('pumian.sign'), flag: tx('pumian.flag'), seed: 11, goods: 'zahuo', lanterns: true });
  hall(K, ZHENGFANG, { x: 0, z: -20, pattern: 'denglong', seed: 12 });
  hall(K, XIANG2, { x: -5.0, z: -12.0, ry: Wd, pattern: 'bubu', seed: 13 });
  hall(K, PENG, { x: 6.3, z: -12.0, ry: E });
  T.path(-14, 14, 1.0, 7.0); T.path(-0.8, 0.8, -18.1, -6.3); T.path(5.6, 9.3, -6.6, 0); T.path(0.8, 5.6, -7.6, -6.6);
  for (const s of [-1, 1]) { const [xa, xb] = s > 0 ? [9.35, 9.85] : [-9.85, -9.35]; T.wall(xa, xb, -26.35, -15.3); T.wall(xa, xb, -8.7, 0.25); T.wall(s > 0 ? 4.95 : -9.35, s > 0 ? 9.35 : -4.95, -26.35, -25.85); }
  T.wall(-9.35, -5.25, -0.25, 0.25); T.wall(5.45, 6.05, -0.25, 0.25); T.wall(8.75, 9.35, -0.25, 0.25);
  T.wall(5.25, 5.45, -5.85, 0.25, 3.2);
  T.gate(7.4, 0.0, 1.2, { couplet: tx('pumian.gate.couplet') });
  T.coop(-9.35, -8.1, -25.85, -24.7); T.jar(8.9, -25.4); T.mill(-7.0, -21.6);
  T.toilet(-9.35, -7.55, -2.25, -0.25); T.pile(-6.2, -1.2); T.well(2.8, -10.0); T.tree(-2.4, -16.2, 'zao');
  T.finish();
  return { spawn: [0, 9] };
}

// —— 窄三合院（正房做悬山）——
function sanhe(K) {
  const T = yard(K);
  hall(K, { ...ZHENGFANG, roof: 'xuanshan', name: '正房（悬山）' }, { x: 0, z: 0, pattern: 'binglie', seed: 14 });
  hall(K, XIANG2, { x: 5.0, z: 6.2, ry: E, pattern: 'denglong', seed: 15 });
  T.path(-0.8, 0.8, 1.9, 10.4); T.path(0.8, 5.85, 10.4, 11.6); T.path(5.85, 8.75, 9.9, 14.75);
  T.wall(9.35, 9.85, -6.35, 2.9); T.wall(9.35, 9.85, 9.5, 15.25);
  T.wall(-7.8, -7.3, -6.35, 15.25);
  T.wall(4.95, 9.35, -6.35, -5.85, 2.6); T.wall(-7.3, -4.95, -6.35, -5.85, 2.6);   // 悬山屋面挑出来，北墙矮一些
  T.wall(-7.3, 5.9, 14.75, 15.25); T.wall(8.7, 9.35, 14.75, 15.25);
  T.gate(7.3, 15.0, 1.3, { plaque: tx('sanhe.gate.plaque') }); T.yingbiGable(6.0, 8.9, 9.5);
  T.coop(-7.3, -5.95, 4.0, 5.3); T.pile(-7.3, 5.5); T.toilet(-7.3, -5.55, 12.7, 14.75); T.jar(-6.6, 2.6); T.tree(-2.4, 8.6, 'huai');
  T.finish();
  return { spawn: [7.3, 18.5] };
}

// —— 乡间窑院：三孔锢窑 + 囤顶房 + 车马棚，土坯院墙 ——
function yaoyuan(K) {
  const T = yard(K);
  yaodong(K, YAO3, { x: 0, z: 0, pattern: 'denglong', couplet: tx('yaoyuan.yao.couplet'), seed: 16 });
  hall(K, TUNFANG, { x: 3.8, z: 7.0, ry: E, pattern: 'mashan', seed: 17 });
  hall(K, PENG, { x: -4.75, z: 5.2, ry: Wd });
  T.path(-0.7, 0.7, 1.25, 15.0);
  T.wall(-8.3, -7.8, -7.2, 15.5, 2.6, 'adobe'); T.wall(9.8, 10.3, -7.2, 15.5, 2.6, 'adobe');
  T.wall(6.6, 9.8, -7.2, -6.7, 2.6, 'adobe'); T.wall(-7.8, -6.6, -7.2, -6.7, 2.6, 'adobe');
  T.wall(-7.8, -1.45, 15.0, 15.5, 2.6, 'adobe'); T.wall(1.45, 9.8, 15.0, 15.5, 2.6, 'adobe');
  T.gate(0, 15.25, 1.3, { couplet: tx('yaoyuan.gate.couplet') });
  T.well(-2.0, 12.4); T.mill(2.6, 13.2); T.grain(-2.2, 1.6, 3.0, 5.8);
  T.coop(-7.8, -6.6, 10.6, 11.8); T.pile(-7.8, 11.95); T.toilet(8.0, 9.8, 13.0, 15.0); T.jar(9.35, -1.0); T.pile(8.85, -3.2);
  T.stair(6.9, 7.9, 0.6, -5.3, YAO3.h0 + 2.1 + 1.6 + 0.75 + 0.16); T.landing(6.6, 7.9, -6.45, -5.3, 4.91);   // 东头砖梯上窑顶
  T.tree(-2.2, 9.2, 'zao');
  T.finish();
  return { spawn: [0, 19] };
}

// —— 一条街：两边铺面，招牌、幌子各不同 ——
function jie(K) {
  const T = yard(K);
  hall(K, PUMIAN, { x: -16, z: 0, sign: tx('jie.1.sign'), flag: tx('jie.1.flag'), goods: 'zahuo', lanterns: true, pattern: 'mashan', seed: 21 });
  hall(K, PUMIAN_TL, { x: -5.5, z: 0, sign: tx('jie.2.sign'), flag: tx('jie.2.flag'), goods: 'jiu', lanterns: true, pattern: 'bubu', seed: 22 });
  hall(K, PUDIAN, { x: 4.7, z: 0, sign: tx('jie.3.sign'), flag: tx('jie.3.flag'), goods: 'chashi', lanterns: true, pattern: 'denglong', seed: 23 });
  hall(K, PUMIAN, { x: 14.9, z: 0, sign: tx('jie.4.sign'), flag: tx('jie.4.flag'), goods: 'yao', lanterns: true, pattern: 'binglie', seed: 24 });
  hall(K, { ...ZUOFANG, roof: 'xuanshan', name: '铁匠铺（悬山）' }, { x: -10, z: 14, ry: S, sign: tx('jie.5.sign'), flag: tx('jie.5.flag'), goods: 'tie', lanterns: true, pattern: 'grid', seed: 25 });
  hall(K, PUMIAN_TL, { x: 7, z: 14, ry: S, sign: tx('jie.6.sign'), flag: tx('jie.6.flag'), goods: 'ke', lanterns: true, pattern: 'denglong', seed: 26 });
  T.path(-22, 21, 1.3, 12.7);
  T.wall(-4.65, 1.55, 17.8, 18.3); T.wall(-4.85, -4.65, 13.4, 18.3); T.wall(1.55, 1.75, 13.4, 18.3);   // 对面两家之间的小院，墙紧贴两家山墙
  T.well(-2.0, 9.6); T.jar(-0.6, 2.6); T.jar(10.3, 2.4); T.toilet(-0.4, 1.55, 15.6, 17.8, { pub: true });   // 对面小院里的茅房：客店、铺子伙计和客人都用
  T.finish();
  return { spawn: [0, 7] };
}


// —— 三进大院：屋宇式大门、倒座、垂花门、东西厢房、过厅、绣楼带耳房和游廊；东边跨院：看家楼、仓房、磨坊，场院里晒粮 ——
function dazhai(K) {
  const T = yard(K);
  hall(K, MENLOU, { x: 7.05, z: 33.6, sign: tx('dazhai.gate.plaque'), couplet: tx('dazhai.gate.couplet'), lanterns: true, seed: 31 });
  hall(K, DAOZUO, { x: -2.0, z: 29.5, ry: S, pattern: 'mashan', seed: 32 });
  hall(K, XIANGFANG, { x: 5.0, z: 15.0, ry: E, pattern: 'bubu', seed: 33 }); hall(K, XIANGFANG, { x: -5.0, z: 15.0, ry: Wd, pattern: 'bubu', seed: 34 });
  hall(K, GUOTING, { x: 0, z: 8.0, pattern: 'denglong', seed: 35 });
  hall(K, XIULOU, { x: 0, z: -3.0, pattern: 'binglie', seed: 36 });
  hall(K, er(3.8), { x: -7.15, z: -5.15, seed: 37 }); hall(K, er(3.8), { x: 7.15, z: -5.15, seed: 38 });
  for (const zc of [-1.9, 2.1]) { hall(K, YOULANG, { x: 7.6, z: zc, ry: E, seed: 39 }); hall(K, YOULANG, { x: -7.6, z: zc, ry: Wd, seed: 40 }); }
  hall(K, KANJIALOU, { x: 12.75, z: -4.75, ry: E, pattern: 'mashan', seed: 41 });
  hall(K, CANGFANG, { x: 14.3, z: 5.0, ry: E, seed: 42 });
  hall(K, ZUOFANG, { x: 14.3, z: 19.0, ry: E, goods: 'mo', seed: 43 });
  // 甬路
  T.path(-0.8, 0.8, -1.7, 3.2); T.path(-0.8, 0.8, 9.2, 20.4); T.path(-3.75, -0.8, 14.4, 15.6); T.path(0.8, 3.75, 14.4, 15.6);
  T.path(-0.8, 0.8, 22.1, 26.9); T.path(-3.0, 8.05, 26.9, 27.9); T.path(6.05, 8.05, 27.9, 28.4); T.path(8.2, 10.2, 23.6, 25.4);
  T.path(10.1, 11.5, -0.6, 33.3);
  // 院墙
  T.wall(-9.85, -9.35, -8.85, 33.8); T.wall(18.6, 19.1, -8.85, 33.8);
  T.wall(9.35, 9.85, -8.85, 23.4); T.wall(9.35, 9.85, 25.6, 33.8);
  T.wall(-9.35, -6.95, 33.3, 33.8); T.wall(2.95, 4.95, 33.3, 33.8); T.wall(9.85, 12.35, 33.3, 33.8); T.wall(15.65, 18.6, 33.3, 33.8);
  T.wall(-9.35, -1.25, 21.0, 21.5); T.wall(1.25, 9.35, 21.0, 21.5); T.chui(0, 21.25, { plaque: tx('dazhai.chui.plaque') });
  T.wall(-9.35, -4.95, 8.0, 8.5); T.wall(4.95, 9.35, 8.0, 8.5);
  T.wall(9.85, 18.6, -8.85, -8.35);
  T.yingbiFree(5.95, 8.15, 26.0);
  T.gate(14.0, 33.55, 1.8, {});
  T.grain(10.2, 12.9, 1.0, 9.0); T.well(13.5, 12.0); T.toilet(16.8, 18.6, 24.3, 26.3, { open: 's' }); T.nianzi(14.2, 28.2); T.pile(17.4, 30.6); T.tree(11.6, 16.4, 'huai');
  T.tree(-2.6, 12.4, 'huai'); T.tree(2.6, 0.8, 'zao'); T.tree(7.1, 6.0, 'zao'); T.tree(-7.1, 6.0, 'zao'); T.jar(-8.9, 21.95); T.mill(-7.6, 22.1);
  T.finish();
  return { spawn: [7.05, 37] };
}

// —— 农家院：囤顶正房、豆腐坊、羊圈、菜园、碾子、水井，土坯墙、柴门 ——
function nongjia(K) {
  const T = yard(K);
  hall(K, TUNFANG, { x: 0, z: 0, pattern: 'mashan', couplet: tx('nongjia.house.couplet'), seed: 51 });
  hall(K, ZUOFANG, { x: 4.7, z: 7.0, ry: E, goods: 'doufu', flag: tx('nongjia.doufu.flag'), pattern: 'grid', seed: 52 });
  T.path(-0.6, 0.6, 1.1, 16.5);
  T.wall(-9.5, -9.0, -6.0, 17.0, 2.4, 'adobe'); T.wall(9.0, 9.5, -6.0, 17.0, 2.4, 'adobe');
  T.wall(-9.0, -4.95, -6.0, -5.5, 2.4, 'adobe'); T.wall(4.95, 9.0, -6.0, -5.5, 2.4, 'adobe');
  T.wall(-9.0, -0.9, 16.5, 17.0, 2.4, 'adobe'); T.wall(0.9, 9.0, 16.5, 17.0, 2.4, 'adobe');
  T.chaimen(0, 16.75, 1.4, { couplet: tx('nongjia.gate.couplet') });
  T.pen(-9.0, -5.0, 1.8, 7.8); T.garden(-8.8, -5.0, 9.0, 14.6);
  T.nianzi(-2.6, 10.5); T.grain(-4.0, -1.4, 12.2, 14.6); T.well(2.2, 14.0);
  T.coop(-4.4, -3.2, 15.2, 16.4); T.pile(6.0, 14.5); T.toilet(7.3, 9.0, 14.6, 16.5); T.jar(-1.6, 1.6);
  T.tree(-3.0, 3.5, 'zao'); T.tree(3.0, 13.0, 'huai');
  T.finish();
  return { spawn: [0, 20] };
}

// —— 大车店：临街门脸，当中门洞走大车；后院宽敞，东边长马厩，北边大通铺，井亭、饮马石槽，西边草料棚、停车 ——
function chedian(K) {
  const T = yard(K);
  hall(K, CHEDIAN, { x: 0, z: 0, sign: tx('chedian.sign'), couplet: tx('chedian.gate.couplet'), lanterns: [-2.4, 2.4], pattern: 'grid', seed: 61 });
  hall(K, TONGPU, { x: 0, z: -22.0, pattern: 'mashan', seed: 62 });
  hall(K, MAJIU, { x: 8.0, z: -12.5, ry: E });
  hall(K, PENG, { x: -8.0, z: -12.5, ry: Wd });
  T.path(-14, 14, 1.0, 7.0); T.path(-1.5, 1.5, -18.0, -4.6);
  T.wall(11.05, 11.55, -26.3, 0.25); T.wall(-11.55, -11.05, -26.3, 0.25);
  T.wall(5.4, 11.05, -0.25, 0.25); T.wall(-11.05, -5.4, -0.25, 0.25);
  T.wall(6.3, 11.05, -26.3, -25.8); T.wall(-11.05, -6.3, -26.3, -25.8);
  T.jingting(-4.4, -7.4); T.shicao(-5.8, -3.0, -10.4, -9.8);
  T.cart(-4.4, -19.0); T.cart(-1.3, -19.0); T.pile(-10.0, -24.8); T.pile(-10.0, -23.6);
  T.toilet(7.0, 11.05, -25.8, -22.9, { pub: true, open: 's' }); T.jar(10.5, -4.2);   // 后院东北角：住店的车夫、客人用的大茅房 T.tree(4.4, -16.5, 'huai');
  T.finish();
  return { spawn: [0, 6] };
}

// —— 木料场（木市街）：临街一道矮土墙、当中敞口进车；里面一垛垛原木、锯木棚、柜房、大车 ——
// 依据：木市街「旧时恒山一带森林茂盛，人们便在这一带买卖木材」（韩众城引地方传说）；场院布置为推定
function muchang(K) {
  const T = yard(K);
  hall(K, PUDIAN, { x: -5.6, z: -8.6, sign: tx('muchang.sign'), flag: tx('muchang.flag'), lanterns: true, pattern: 'grid', seed: 71 });
  hall(K, PENG, { x: 6.2, z: -9.4 });
  T.wall(-12.2, -11.7, -15.0, 10.0, 2.4, 'adobe'); T.wall(11.7, 12.2, -15.0, 10.0, 2.4, 'adobe'); T.wall(-11.7, 11.7, -15.0, -14.5, 2.4, 'adobe');
  T.wall(-11.7, -3.2, 9.5, 10.0, 2.0, 'adobe'); T.wall(3.2, 11.7, 9.5, 10.0, 2.0, 'adobe');
  T.logs(-10.8, -3.6, -5.6, -2.8); T.logs(-10.8, -3.6, 0.6, 3.4, 2); T.logs(3.6, 10.8, -5.6, -2.8, 2); T.logs(3.6, 10.8, 0.6, 3.4);
  T.cart(9.4, 6.2); T.cart(-9.4, 6.2); T.pile(-11.3, -14.2); T.pile(9.8, -14.2); T.toilet(9.9, 11.7, -12.6, -10.6, { open: 's', mat: 'adobe' });
  T.tree(-10.8, 8.2, 'yang');
  T.finish();
  return { spawn: [0, 13] };
}

// —— 牲口集（羊集巷一带）：几圈羊圈、饮牲口的石槽、拴牲口的车、草棚 ——
// 依据：木市街周围有「羊集巷」（韩众城）；巷名说明有牲口集市，场子怎么摆为推定
function yangji(K) {
  const T = yard(K);
  hall(K, PENG, { x: 0, z: -9.6 });
  T.pen(-13.5, -6.5, -9.0, -3.0); T.pen(6.5, 13.5, -9.0, -3.0); T.pen(-13.5, -6.5, 1.0, 7.0); T.pen(6.5, 13.5, 1.0, 7.0);
  T.shicao(-3.6, -0.8, -1.6, -1.0); T.shicao(0.8, 3.6, -1.6, -1.0); T.shicao(-1.4, 1.4, 4.4, 5.0);
  T.cart(-4.4, 8.6); T.cart(4.4, 8.6); T.toilet(7.2, 9.6, 8.0, 10.4, { pub: true, mat: 'adobe' });   // 赶集的人用的茅房 T.pile(-2.2, -8.0); T.pile(1.2, -8.0); T.well(0, 1.8);
  T.tree(-11.5, 10.0, 'yu'); T.tree(11.5, 10.0, 'huai');
  T.finish();
  return { spawn: [0, 13] };
}

// =====================================================================
// 单体：一座一座单拿出来看、导出模型（?type=…）
// 房子都放在原点、面朝南（+z）；小件放在原点附近
// =====================================================================
const one = (S, place = {}) => K => { hall(K, S, { x: 0, z: 0, ...place }); return { spawn: [0, 8] }; };
const yo = (S, place = {}) => K => { yaodong(K, S, { x: 0, z: 0, ...place }); return { spawn: [0, 9] }; };
const item = fn => K => { const T = yard(K); fn(T); T.finish(); return { spawn: [0, 5] }; };
const tt = id => tx('type.' + id);
export const TYPES = {
  zhengfang: ['正房（三间）', one(ZHENGFANG, { pattern: 'bubu', seed: 1 })],
  wujian: ['正房（五间）', one(WUJIAN, { pattern: 'bubu', seed: 2 })],
  xiangfang: ['厢房', one(XIANGFANG, { pattern: 'denglong', seed: 3 })],
  xiang2: ['厢房（两间）', one(XIANG2, { pattern: 'denglong', seed: 4 })],
  daozuo: ['倒座', one(DAOZUO, { pattern: 'mashan', seed: 5 })],
  erfang: ['耳房（伙房）', one(ERFANG, { seed: 6 })],
  loufang: ['二层楼房', one(LOUFANG, { pattern: 'binglie', seed: 7 })],
  xiulou: ['绣楼', one(XIULOU, { pattern: 'binglie', seed: 8 })],
  kanjialou: ['看家楼（三层）', one(KANJIALOU, { pattern: 'mashan', seed: 9 })],
  guoting: ['过厅', one(GUOTING, { pattern: 'denglong', seed: 10 })],
  shufang: ['书房', one(SHUFANG, { pattern: 'binglie', seed: 11 })],
  tunfang: ['囤顶房', one(TUNFANG, { pattern: 'mashan', seed: 12 })],
  yimianpo: ['一面坡土房', one(YIMIANPO, { seed: 13 })],
  yao3: ['锢窑（三孔）', yo(YAO3, { pattern: 'denglong', seed: 14 })],
  kaoya: ['靠崖土窑', yo(KAOYA, { pattern: 'grid', seed: 15 })],
  menlou: ['屋宇式大门', one(MENLOU, { sign: tx('dazhai.gate.plaque'), couplet: tx('dazhai.gate.couplet'), lanterns: true, seed: 16 })],
  youlang: ['游廊（一节）', one(YOULANG, { seed: 17 })],
  peng: ['车马棚', one(PENG)],
  majiu: ['马厩（长槽）', one(MAJIU)],
  cangfang: ['仓房', one(CANGFANG, { seed: 18 })],
  pumian: ['铺面楼', one(PUMIAN, { sign: tx('pumian.sign'), flag: tx('pumian.flag'), goods: 'zahuo', lanterns: true, seed: 19 })],
  pumian_tl: ['铺面楼（挑廊）', one(PUMIAN_TL, { sign: tx('jie.2.sign'), flag: tx('jie.2.flag'), goods: 'jiu', lanterns: true, pattern: 'bubu', seed: 20 })],
  pudian: ['平房铺面', one(PUDIAN, { sign: tx('jie.3.sign'), flag: tx('jie.3.flag'), goods: 'chashi', lanterns: true, seed: 21 })],
  fanguan: ['饭馆', one(FANGUAN, { sign: tt('fanguan.sign'), flag: tt('fanguan.flag'), lanterns: true, pattern: 'mashan', seed: 22 })],
  chaguan: ['茶馆', one(CHAGUAN, { sign: tt('chaguan.sign'), flag: tt('chaguan.flag'), lanterns: true, pattern: 'bubu', seed: 23 })],
  dangpu: ['当铺', one(DANGPU, { sign: tt('dangpu.sign'), seed: 24 })],
  mofang: ['磨坊', one(ZUOFANG, { goods: 'mo', seed: 25 })],
  doufu: ['豆腐坊', one(ZUOFANG, { goods: 'doufu', flag: tx('nongjia.doufu.flag'), seed: 26 })],
  tiepu: ['铁匠铺', one(ZUOFANG, { goods: 'tie', sign: tx('jie.5.sign'), flag: tx('jie.5.flag'), seed: 27 })],
  cufang: ['醋坊', one(CUFANG, { sign: tt('cufang.sign'), flag: tt('cufang.flag'), seed: 28 })],
  youfang: ['油坊', one(YOUFANG, { sign: tt('youfang.sign'), flag: tt('youfang.flag'), seed: 29 })],
  ranfang: ['染坊', one(RANFANG, { sign: tt('ranfang.sign'), flag: tt('ranfang.flag'), seed: 30 })],
  chedian: ['大车店门脸', one(CHEDIAN, { sign: tx('chedian.sign'), couplet: tx('chedian.gate.couplet'), lanterns: [-2.4, 2.4], seed: 31 })],
  tongpu: ['大通铺客房', one(TONGPU, { pattern: 'mashan', seed: 32 })],
  gate: ['随墙门', item(T => { T.wall(-3.5, -1.45, -0.25, 0.25); T.wall(1.45, 3.5, -0.25, 0.25); T.gate(0, 0, 1.3, { plaque: tx('yijin.gate.plaque'), couplet: tx('yijin.gate.couplet'), lanterns: true }); })],
  chui: ['垂花门', item(T => { T.wall(-3.5, -1.25, -0.25, 0.25); T.wall(1.25, 3.5, -0.25, 0.25); T.chui(0, 0, { plaque: tx('liangjin.chui.plaque') }); })],
  yingbi: ['影壁（独立）', item(T => T.yingbiFree(-1.5, 1.5, 0))],
  shrine: ['天地爷龛', item(T => { T.wall(-1.2, 1.2, -0.5, 0, 2.8); T.shrine(0, 0, tt('shrine.text')); })],
  tudimiao: ['土地庙', item(T => T.tudimiao(0, 0, tt('tudi.couplet')))],
  jingting: ['井亭', item(T => T.jingting(0, 0))],
  well: ['水井', item(T => T.well(0, 0))],
  liangbu: ['晾布架、元宝石', item(T => { T.liangbu(-3, 3, 0); T.yuanbao(0, 2.2); })],
  cart: ['大车', item(T => T.cart(0, 0))],
  shicao: ['饮马石槽', item(T => T.shicao(-1.4, 1.4, -0.3, 0.3))],
  coop: ['鸡窝', item(T => T.coop(-0.7, 0.7, -0.6, 0.6))],
  toilet: ['茅厕', item(T => T.toilet(-0.9, 0.9, -1.0, 1.0))],
  nianzi: ['碾子', item(T => T.nianzi(0, 0))],
  mill: ['石磨', item(T => T.mill(0, 0))],
  pen: ['羊圈', item(T => T.pen(-2, 2, -1.5, 3.5))],
  pile: ['柴垛', item(T => T.pile(-0.5, -0.5))],
  huai: ['槐树', item(T => T.tree(0, 0, 'huai'))],
  zao: ['枣树', item(T => T.tree(0, 0, 'zao'))],
  yang: ['杨树', item(T => T.tree(0, 0, 'yang'))],
  liu: ['柳树', item(T => T.tree(0, 0, 'liu'))],
  yu: ['榆树', item(T => T.tree(0, 0, 'yu'))],
  trees: ['五种树并排', item(T => { T.tree(-17, 0, 'yang'); T.tree(-9.5, 0, 'liu'); T.tree(0, 0, 'yu'); T.tree(9.5, 0, 'huai'); T.tree(16.5, 0, 'zao'); })],
};
export function buildType(key, M) { const K = makeKit(M); const [name, fn] = TYPES[key] || TYPES.zhengfang; const info = fn(K); return { K, name, ...info }; }

// 单座铺子（客店、食肆、茶馆、车马大店）后面补一个给客人用的旱厕：贴着后墙外，矮墙围起来，口朝铺子
export function backToilet(K, { w = 3.6, d = 2.6, gapBehind = 1.2, x = 0 } = {}) {
  K.root.updateMatrixWorld(true); const bb = new THREE.Box3().setFromObject(K.root);
  const T = yard(K), z1 = bb.min.z - gapBehind, z0 = z1 - d; K.hallZ0 = bb.min.z;   // 铺子本身的后墙（西关街按它算屋里范围）
  T.toilet(x - w / 2, x + w / 2, z0, z1, { pub: true, open: 's' }); T.path(x - 0.5, x + 0.5, z1, bb.min.z + 0.05);
  T.finish();
}

export const LAYOUTS = {
  yijin: ['一进四合院', yijin], liangjin: ['两进院', liangjin], pumian: ['铺面后宅', pumian], sanhe: ['窄三合院', sanhe],
  yaoyuan: ['乡间窑院', yaoyuan], jie: ['铺面街', jie], dazhai: ['三进大院', dazhai], nongjia: ['农家院', nongjia], chedian: ['大车店', chedian], muchang: ['木料场', muchang], yangji: ['牲口集', yangji],
};
export function buildLayout(key, M) { const K = makeKit(M); const [name, fn] = LAYOUTS[key] || LAYOUTS.yijin; const info = fn(K); return { K, name, ...info }; }
