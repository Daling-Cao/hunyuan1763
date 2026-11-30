import * as THREE from 'three';
import { kangHouse as kangHouse0 } from './kang.js';
// 火炕：登记成能点选的一件，点开能拆开看构造
const kangHouse = (C, extra, k) => (C.named ? C.named('火炕', '晋北人家睡觉、取暖的炕：灶里烧火，热烟从炕面底下的炕洞走一遍，把整铺炕烤热，再从烟囱出去。点「拆开看」看里面的构造。', () => kangHouse0(C, extra, k), { kang: { L: k.x1 - k.x0, W: k.d1 - k.d0 } }) : kangHouse0(C, extra, k));
// 浑源民居 · 房型剖面（大同一带做法，示意复原）。每一份交给 kit.js 的 hall() 就能盖出一座房子。

// =====================================================================
// 三种房子的剖面（大同一带做法，示意复原）
// =====================================================================
const win = (x0, x1) => ({ t: 'win', x0, x1 }), door = (x0, x1) => ({ t: 'door', x0, x1 }), pier = (x0, x1) => ({ t: 'pier', x0, x1 });

// 正房：三开间前出廊，卷棚「鹌鹑檐」——前坡长、后坡短；后檐墙封护檐
export const ZHENGFANG = {
  name: '正房（北房）', h0: 0.45, bays: [3.0, 3.3, 3.0], chimneys: [[-3.6, 4.6], [3.6, 4.6]],
  purlins: [[0, 3.0], [1.2, 3.6], [2.6, 4.51], [3.5, 5.185], [4.1, 5.185], [5.0, 4.51], [6.0, 3.6]], arc: [3.5, 4.1, 0.12],
  eave: -0.85, slabBack: 6.5, gableFront: -0.55, back: { mode: 'eave', d0: 5.75, d1: 6.35 },
  cols: [[0, 2.58, 0.13], [1.2, 3.08, 0.14], [6.0, 3.08, 0.14]],
  beams: [[-0.22, 1.2, 2.58, 2.93, 0.13], [0, 1.2, 2.0, 2.2, 0.09], [1.0, 6.2, 3.08, 3.53, 0.15], [2.45, 5.15, 4.04, 4.44, 0.13], [3.33, 4.27, 4.8, 5.115, 0.12]],
  posts: [[2.6, 3.53, 4.04, 0.1], [5.0, 3.53, 4.04, 0.1], [3.5, 4.44, 4.8, 0.09], [4.1, 4.44, 4.8, 0.09]],
  ties: [[2.32, 2.62, -0.1, 0.1], [2.62, 2.87, -0.03, 0.03], [4.12, 4.38, 2.57, 2.63], [4.12, 4.38, 4.97, 5.03]],
  facade: { d: 1.2, sill: 0.85, top: 3.0, openings: [win(-4.45, -1.79), win(-1.51, -0.64), door(-0.64, 0.64), win(0.64, 1.51), win(1.79, 4.45)] },
  platformFront: -1.0, steps: [[-1.25, 1.25]], plasterTop: 3.0,
  interior(c) {
    const { b, box, cylV, solid, GI } = c, X1 = 1.65, BW0 = 5.75;
    for (const s of [-1, 1]) {
      const a = s > 0 ? X1 - 0.06 : -X1 - 0.06, e = a + 0.12;
      box(b('plaster'), a, e, 0, 3.08, 1.34, 3.25); box(b('plaster'), a, e, 0, 3.08, 4.25, BW0); box(b('plaster'), a, e, 2.1, 3.08, 3.25, 4.25);   // 门洞开在炕后头，宽一米
      solid(a, e, 1.34, 3.25); solid(a, e, 4.25, BW0); box(b('wood'), a - 0.02, e + 0.02, 2.05, 2.12, 3.2, 4.3);
      const k0 = s > 0 ? X1 + 0.06 : -GI + 0.015, k1 = s > 0 ? GI - 0.015 : -X1 - 0.06;   // 火炕
      kangHouse(c, c.extra, { x0: k0, x1: k1, d0: 1.375, d1: 3.18, head: s > 0 ? 'x0' : 'x1', fire: s > 0 ? 'zao' : 'kou' });   // 东屋的炕头隔墙就是堂屋的灶
    }
    box(b('wood'), 2.6, 3.4, 0.9, 0.95, 1.9, 2.5); for (const dx of [2.65, 3.35]) for (const dd of [1.95, 2.45]) box(b('wood'), dx - 0.03, dx + 0.03, 0.64, 0.9, dd - 0.03, dd + 0.03);
    box(b('brick'), 0.95, X1 - 0.06, 0, 0.75, 2.3, 3.15); cylV(b('iron'), 0.26, 1.27, 0.75, 0.85, 2.72); solid(0.95, X1, 2.3, 3.15, 0, 0.8);   // 灶在炕头后半截，离屋门一米多
    tiaoan(c, 0, 5.47, 2.4); table(c, 0, 4.72);   // 堂屋：靠后墙条案，前面八仙桌、两把椅子
    box(b('cloth'), -0.5, 0.5, 1.6, 2.6, BW0 - 0.03, BW0 - 0.015);
  },
};

// 厢房：单坡向院里（山西常见），不设廊；「三间二房」——三间屋子当中一道墙隔成两个一间半，两扇门挨着隔墙开
export const XIANGFANG = {
  name: '厢房', h0: 0.3, bays: [3.0, 3.0, 3.0], chimneys: [[-3.5, 3.2], [3.5, 3.2]],
  purlins: [[0, 3.1], [1.4, 3.8], [2.8, 4.64], [3.95, 5.445]], arc: null,
  eave: -0.75, slabBack: 4.35, gableFront: -0.45, back: { mode: 'parapet', d0: 3.75, d1: 4.35 },
  cols: [[0, 2.65, 0.13], [3.95, 2.65, 0.14]],
  beams: [[-0.2, 4.15, 2.63, 3.03, 0.14], [1.4, 2.8, 3.4, 3.65, 0.08], [2.8, 3.95, 4.15, 4.45, 0.08]],
  posts: [[1.4, 3.03, 3.73, 0.1], [2.8, 3.03, 4.57, 0.1], [3.95, 3.03, 5.375, 0.12]],
  ties: [],
  facade: { d: 0, sill: 0.8, top: 2.5, openings: [win(-4.3, -1.63), door(-1.37, -0.36), pier(-0.36, 0.36), door(0.36, 1.37), win(1.63, 4.3)] },
  platformFront: -0.95, steps: [[-1.5, 1.5]], plasterTop: 2.6,
  interior(c) {
    const { b, box, extX, solid, line, samples, GI } = c;
    extX(b('plaster'), [[0.175, 0], [3.75, 0], ...samples(0.175, 3.75).reverse().map(d => [d, line(d)])], -0.06, 0.06);   // 当中隔墙，一直顶到椽子
    solid(-0.06, 0.06, 0.175, 3.75);
    for (const s of [-1, 1]) {   // 两间屋，各一铺炕（靠外头那间的前窗下）、一个躺柜
      const k0 = s > 0 ? 1.75 : -GI + 0.015, k1 = s > 0 ? GI - 0.015 : -1.75;
      kangHouse(c, c.extra, { x0: k0, x1: k1, d0: 0.175, d1: 2.03, head: s > 0 ? 'x0' : 'x1', fire: 'kou' });
      const c0 = s > 0 ? 0.25 : -1.65, c1 = c0 + 1.4;
      box(b('wood'), c0, c1, 0, 0.75, 3.15, 3.73); box(b('iron'), c0 + 0.6, c0 + 0.8, 0.6, 0.68, 3.14, 3.15); solid(c0, c1, 3.15, 3.73, 0, 0.8);
    }
  },
};

// 倒座（南房）：卷棚，不出廊；前坡长后坡短，后墙临街封护檐
export const DAOZUO = {
  name: '倒座（南房）', h0: 0.3, bays: [3.0, 3.3, 3.0], chimneys: [[-3.6, 3.1]],
  purlins: [[0, 3.1], [1.3, 3.75], [2.3, 4.45], [2.9, 4.45], [3.9, 3.75]], arc: [2.3, 2.9, 0.1],
  eave: -0.75, slabBack: 4.5, gableFront: -0.45, back: { mode: 'eave', d0: 3.7, d1: 4.3 },
  cols: [[0, 2.65, 0.13], [3.9, 2.65, 0.14]],
  beams: [[-0.2, 4.1, 2.63, 3.03, 0.14], [1.15, 4.05, 3.28, 3.68, 0.12], [2.15, 3.05, 4.08, 4.38, 0.11]],
  posts: [[1.3, 3.03, 3.28, 0.1], [3.9, 3.03, 3.28, 0.1], [2.3, 3.68, 4.08, 0.08], [2.9, 3.68, 4.08, 0.08]],
  ties: [],
  facade: { d: 0, sill: 0.8, top: 2.5, openings: [win(-4.45, -1.78), win(-1.52, -0.6), door(-0.6, 0.6), win(0.6, 1.52), win(1.78, 4.45)] },
  platformFront: -0.95, steps: [[-1.0, 1.0]], plasterTop: 2.6,
  interior(c) {
    const { b, box, cylV, solid, GI } = c, X1 = 1.65, BW0 = 3.7;
    for (const s of [-1, 1]) {
      const a = s > 0 ? X1 - 0.06 : -X1 - 0.06, e = a + 0.12;
      box(b('plaster'), a, e, 0, 2.63, 0.175, 2.3); box(b('plaster'), a, e, 0, 2.63, 3.2, BW0); box(b('plaster'), a, e, 2.1, 2.63, 2.3, 3.2);
      solid(a, e, 0.175, 2.3); solid(a, e, 3.2, BW0);
    }
    // 西间：书房，一铺炕、一张桌
    kangHouse(c, c.extra, { x0: -GI + 0.015, x1: -1.71, d0: 0.175, d1: 1.98, head: 'x1', fire: 'kou' });
    box(b('wood'), -3.6, -2.4, 0.78, 0.82, 2.9, 3.6); for (const x of [-3.55, -2.45]) for (const d of [2.95, 3.55]) box(b('wood'), x - 0.03, x + 0.03, 0, 0.78, d - 0.03, d + 0.03); solid(-3.6, -2.4, 2.9, 3.6, 0, 0.9);
    // 东间：库房，粮缸、口袋
    for (const [x, d] of [[2.3, 3.2], [3.0, 3.25], [3.7, 3.2], [3.9, 2.4]]) { cylV(b('jar'), 0.32, x, 0, 0.75, d); solid(x - 0.32, x + 0.32, d - 0.32, d + 0.32, 0, 0.8); }
    for (const [x, d] of [[2.2, 1.0], [2.6, 0.9], [2.4, 1.3]]) box(b('straw'), x - 0.2, x + 0.2, 0, 0.55, d - 0.15, d + 0.15);
  },
};


const shop = (x0, x1) => ({ t: 'shop', x0, x1 });

// 二层楼房（正房做楼）：硬山两坡带正脊；通柱，楼上住人、楼下堂屋；西头一部木楼梯
export const LOUFANG = {
  name: '二层楼房', h0: 0.45, bays: [3.0, 3.3, 3.0], ridge: true, chimneys: [[3.6, 4.5]],
  purlins: [[0, 5.9], [1.35, 6.575], [2.7, 7.52], [4.05, 6.575], [5.4, 5.9]], arc: null,
  eave: -0.9, slabBack: 5.95, gableFront: -0.4, back: { mode: 'eave', d0: 5.25, d1: 5.85 },
  cols: [[0, 5.38, 0.15], [5.4, 5.38, 0.15]],
  beams: [[-0.2, 5.6, 5.38, 5.83, 0.15], [1.2, 4.2, 6.105, 6.505, 0.13]],
  posts: [[1.35, 5.83, 6.105, 0.1], [4.05, 5.83, 6.105, 0.1], [2.7, 6.505, 7.45, 0.1]],
  ties: [],
  facades: [
    { d: 0, base: 0, sill: 0.85, top: 2.55, openings: [win(-4.45, -1.8), win(-1.5, -0.64), door(-0.64, 0.64), win(0.64, 1.5), win(1.8, 4.45)] },
    { d: 0, base: 3.3, sill: 4.0, top: 5.3, sillKind: 'board', openings: [win(-4.45, -1.8), win(-1.5, 1.5), win(1.8, 4.45)] },
  ],
  upper: { y: 3.3, hole: [-4.45, -3.45, 1.0, 4.9], stair: { x0: -4.43, x1: -3.5, d0: 1.0, d1: 4.9 } },
  platformFront: -0.95, steps: [[-1.2, 1.2]], plasterTop: 2.8,
  interior(c) {
    const { b, box, solid, U, GI } = c, y = U.y, top = y - 0.44;
    for (const s of [-1, 1]) {   // 楼下两道隔墙，门洞开在当中
      const a = s * 1.65 - 0.06, e = a + 0.12;
      box(b('plaster'), a, e, 0, top, 0.175, 2.6); box(b('plaster'), a, e, 0, top, 3.5, 5.25); box(b('plaster'), a, e, 2.1, top, 2.6, 3.5);
      box(b('wood'), a - 0.02, e + 0.02, 2.05, 2.12, 2.55, 3.55); solid(a, e, 0.175, 2.6); solid(a, e, 3.5, 5.25);
    }
    kangHouse(c, c.extra, { x0: 1.71, x1: GI - 0.015, d0: 0.175, d1: 1.98, head: 'x0', fire: 'kou' });
    table(c, 0, 3.2); tiaoan(c, 0, 4.95, 2.4);
    // 楼上：东头一张架子床，西头几口箱子，当中一张桌
    bed(c, 3.2, 3.6, y); chest(c, -2.6, 2.0, y); chest(c, -1.6, 2.0, y); chest(c, -2.1, 2.0, y + 0.55);   // 箱子别挡着楼梯口
    table(c, 0.6, 2.6, y);
  },
};

// 耳房：正房两头一间小屋，矮一些；这里做成伙房（灶台、风箱、水缸、碗柜）
export const ERFANG = {
  name: '耳房', h0: 0.3, bays: [3.0], chimneys: [[-0.45, 2.95]],
  purlins: [[0, 3.0], [1.1, 3.55], [1.9, 4.1], [2.4, 4.1], [3.3, 3.55]], arc: [1.9, 2.4, 0.08],
  eave: -0.65, slabBack: 3.85, gableFront: -0.4, back: { mode: 'eave', d0: 3.1, d1: 3.7 },
  cols: [[0, 2.55, 0.12], [3.3, 2.55, 0.12]],
  beams: [[-0.2, 3.5, 2.53, 2.93, 0.13], [1.0, 3.45, 3.15, 3.48, 0.11], [1.75, 2.55, 3.73, 4.03, 0.1]],
  posts: [[1.1, 2.93, 3.15, 0.09], [3.3, 2.93, 3.15, 0.09], [1.9, 3.48, 3.73, 0.08], [2.4, 3.48, 3.73, 0.08]],
  ties: [],
  facade: { d: 0, sill: 0.8, top: 2.4, openings: [win(-1.3, -0.5), door(-0.5, 0.5), win(0.5, 1.3)] },
  platformFront: -0.85, steps: [[-0.6, 0.6]], plasterTop: 2.4,
  interior(c) {
    const { b, box, cylV, solid } = c;
    box(b('brick'), -1.28, -0.2, 0, 0.75, 2.2, 3.08); cylV(b('iron'), 0.28, -0.75, 0.75, 0.86, 2.6); box(b('brick'), -0.6, -0.3, 0.75, 2.3, 2.85, 3.08);   // 灶台、锅、烟道
    box(b('wood'), -0.15, 0.35, 0, 0.45, 2.55, 3.05);                                                                      // 风箱
    cylV(b('jar'), 0.35, 0.95, 0, 0.8, 2.6); box(b('wood'), 0.85, 1.28, 0, 1.6, 0.4, 1.4);                                   // 水缸、碗柜
    solid(-1.3, 0.35, 2.2, 3.1, 0, 1); solid(0.6, 1.3, 2.25, 2.95, 0, 1); solid(0.85, 1.3, 0.4, 1.4, 0, 1.6);
  },
};

// 铺面楼：临街两层，楼下铺面（柜台临街、铺板卸下靠在一头），楼上存货；后墙开门通后院
export const PUMIAN = {
  name: '铺面楼', h0: 0.3, bays: [3.3, 3.3, 3.3], ridge: true,
  purlins: LOUFANG.purlins, arc: null,
  eave: -0.9, slabBack: 5.95, gableFront: -0.4, back: { mode: 'eave', d0: 5.25, d1: 5.85, door: [-0.6, 0.6, 2.3] },
  cols: LOUFANG.cols, beams: LOUFANG.beams, posts: LOUFANG.posts, ties: [],
  facades: [
    { d: 0, base: 0, sill: 0.95, top: 2.55, openings: [shop(-4.75, -1.8), shop(-1.5, -0.7), door(-0.7, 0.7), shop(0.7, 1.5), shop(1.8, 4.75)] },
    { d: 0, base: 3.3, sill: 4.0, top: 5.3, sillKind: 'board', openings: [win(-4.75, -1.8), win(-1.5, 1.5), win(1.8, 4.75)] },
  ],
  upper: { y: 3.3, hole: [-4.75, -3.75, 1.0, 4.9], stair: { x0: -4.73, x1: -3.8, d0: 1.0, d1: 4.9 } },
  sign: [-1.3, 1.3, 2.7, 3.2], flag: [4.3, 2.4],
  platformFront: -0.95, steps: [[-1.2, 1.2]], plasterTop: 2.8,
  interior(c) {
    const { b, box, solid, U } = c, y = U.y;
    goods(c, c.P.goods || 'zahuo', [[-3.6, -0.85], [0.85, 4.6]], 4.7, 5.23, [-3.4, -0.9, 1.7, 3.8]);
    box(b('wood'), 2.6, 4.0, 0, 0.85, 2.0, 2.6); box(b('woodRaw'), 2.55, 4.05, 0.85, 0.9, 1.95, 2.65); solid(2.6, 4.0, 2.0, 2.6, 0, 0.9);   // 账桌
    box(b('gateDoor'), 3.0, 3.35, 0.9, 0.93, 2.1, 2.3);                                       // 算盘
    // 楼上存货：口袋、箱子
    for (let i = 0; i < 6; i++) box(b('straw'), 1.0 + (i % 3) * 0.5, 1.45 + (i % 3) * 0.5, y, y + 0.5 + Math.floor(i / 3) * 0.45, 4.3, 5.2);
    solid(1.0, 2.45, 4.3, 5.2, y, y + 1);
    chest(c, -1.6, 2.2, y); chest(c, -0.6, 2.2, y); chest(c, 3.6, 2.0, y);
  },
};

// 车马棚：单坡、前面敞开，后墙高；里面马槽、一辆大车、一垛草
export const PENG = {
  name: '车马棚', h0: 0.15, bays: [3.0, 3.0],
  purlins: [[0, 2.9], [1.4, 3.5], [2.6, 4.2]], arc: null,
  eave: -0.7, slabBack: 3.05, gableFront: -0.35, back: { mode: 'parapet', d0: 2.45, d1: 3.05 },
  cols: [[0, 2.45, 0.12], [2.6, 2.45, 0.12]],
  beams: [[-0.2, 2.85, 2.43, 2.83, 0.13], [1.4, 2.6, 3.15, 3.38, 0.07]],
  posts: [[1.4, 2.83, 3.43, 0.09], [2.6, 2.83, 4.13, 0.1]],
  ties: [],
  facade: { d: 0, sill: 0, top: 2.3, openings: [] },
  platformFront: -0.9, steps: [], plasterTop: 0,
  interior(c) {
    const { b, box, cylX, solid } = c;
    box(b('stone'), 0.2, 2.7, 0, 0.7, 1.75, 2.4); box(b('earth'), 0.3, 2.6, 0.55, 0.62, 1.85, 2.3); solid(0.2, 2.7, 1.75, 2.4, 0, 0.7);   // 马槽
    box(b('woodRaw'), -2.4, -1.0, 0.62, 0.72, 0.3, 2.2); for (const x of [-2.45, -0.95]) box(b('woodRaw'), x - 0.04, x + 0.04, 0.72, 1.0, 0.3, 2.2);   // 大车车厢
    for (const x of [-2.55, -0.85]) cylX(b('wood'), 0.62, x - 0.04, x + 0.04, 0.62, 1.3, 20);   // 车轮
    for (const x of [-2.1, -1.3]) box(b('woodRaw'), x - 0.04, x + 0.04, 0.55, 0.62, -0.9, 0.3);  // 车辕
    solid(-2.6, -0.8, -0.9, 2.2, 0, 1.3);
    box(b('straw'), 0.4, 2.6, 0, 1.1, 1.0, 1.75); solid(0.4, 2.6, 1.0, 1.75, 0, 1.1);   // 草垛挨着马槽
  },
};

// —— 家具小件（各房型共用）——
function table(c, x, d, y = 0) {   // 八仙桌 + 两把椅子
  const { b, box, solid } = c;
  box(b('wood'), x - 0.48, x + 0.48, y + 0.78, y + 0.82, d - 0.48, d + 0.48);
  for (const dx of [-0.44, 0.44]) for (const dd of [-0.44, 0.44]) box(b('wood'), x + dx - 0.03, x + dx + 0.03, y, y + 0.78, d + dd - 0.03, d + dd + 0.03);
  for (const s of [-1, 1]) { const cx = x + s * 0.85; box(b('wood'), cx - 0.24, cx + 0.24, y + 0.45, y + 0.49, d - 0.22, d + 0.22); box(b('wood'), cx - 0.24, cx + 0.24, y + 0.49, y + 1.05, d + 0.2, d + 0.24); for (const dx of [-0.21, 0.21]) for (const dd of [-0.19, 0.2]) box(b('wood'), cx + dx - 0.02, cx + dx + 0.02, y, y + 0.45, d + dd - 0.02, d + dd + 0.02); }
  solid(x - 0.5, x + 0.5, d - 0.5, d + 0.5, y, y + 0.85); for (const s of [-1, 1]) solid(x + s * 0.85 - 0.24, x + s * 0.85 + 0.24, d - 0.22, d + 0.24, y, y + 1.05);
}
function tiaoan(c, x, d, w) { const { b, box, solid } = c; box(b('wood'), x - w / 2, x + w / 2, 0.95, 1.0, d - 0.22, d + 0.22); for (const s of [-1, 1]) for (const dd of [-0.18, 0.18]) box(b('wood'), x + s * (w / 2 - 0.05) - 0.03, x + s * (w / 2 - 0.05) + 0.03, 0, 0.95, d + dd - 0.03, d + dd + 0.03); solid(x - w / 2, x + w / 2, d - 0.22, d + 0.22, 0, 1); }
function chest(c, x, d, y = 0) { const { b, box, solid } = c; box(b('cloth'), x - 0.45, x + 0.45, y, y + 0.5, d - 0.3, d + 0.3); box(b('iron'), x - 0.06, x + 0.06, y + 0.3, y + 0.42, d - 0.31, d - 0.3); solid(x - 0.45, x + 0.45, d - 0.3, d + 0.3, y, y + 0.5); }
function bed(c, x, d, y = 0) {   // 架子床
  const { b, box, solid } = c, w = 2.0, dp = 1.3;
  box(b('wood'), x - w / 2, x + w / 2, y + 0.4, y + 0.5, d - dp / 2, d + dp / 2); box(b('cloth'), x - w / 2 + 0.05, x + w / 2 - 0.05, y + 0.5, y + 0.6, d - dp / 2 + 0.05, d + dp / 2 - 0.05);
  for (const dx of [-w / 2, w / 2 - 0.06]) for (const dd of [-dp / 2, dp / 2 - 0.06]) box(b('wood'), x + dx, x + dx + 0.06, y, y + 2.1, d + dd, d + dd + 0.06);
  box(b('wood'), x - w / 2, x + w / 2, y + 2.05, y + 2.15, d - dp / 2, d + dp / 2);
  solid(x - w / 2, x + w / 2, d - dp / 2, d + dp / 2, y, y + 2.1);
}
function shelf(c, x0, x1, d0, d1, y = 0, kind = 'zahuo') {   // 货架 + 货（按行当）
  const { b, box, cylV } = c, dm = (d0 + d1) / 2;
  for (const x of [x0, (x0 + x1) / 2, x1 - 0.05]) box(b('wood'), x, x + 0.05, y, y + 2.2, d0, d1);
  for (const yy of [0.5, 1.15, 1.8]) {
    box(b('wood'), x0, x1, y + yy - 0.04, y + yy, d0, d1);
    let i = 0;
    for (let x = x0 + 0.25; x < x1 - 0.2; x += 0.45, i++) {
      if (kind === 'jiu') { cylV(b('jar'), 0.15, x, y + yy, y + yy + 0.36, dm, 12); cylV(b('cloth'), 0.1, x, y + yy + 0.36, y + yy + 0.41, dm, 10); }
      else if (kind === 'chashi') { box(b('woodRaw'), x - 0.18, x + 0.18, y + yy, y + yy + 0.08, d0 + 0.05, d1 - 0.05); cylV(b('cake'), 0.05, x - 0.08, y + yy + 0.08, y + yy + 0.12, dm, 8); cylV(b('bun'), 0.05, x + 0.08, y + yy + 0.08, y + yy + 0.12, dm, 8); }
      else if (kind === 'shu') { for (let k = 0; k < 5; k++) box(b(k % 3 === 0 ? 'cloth' : k % 3 === 1 ? 'paper' : 'woodRaw'), x - 0.2 + k * 0.08, x - 0.13 + k * 0.08, y + yy, y + yy + 0.26 + (k % 2) * 0.04, d0 + 0.05, d1 - 0.05); }   // 线装书一函一函
      else if (kind === 'dang' || kind === 'ke') { box(b(i % 3 === 0 ? 'cloth' : i % 3 === 1 ? 'straw' : 'woodRaw'), x - 0.17, x + 0.17, y + yy, y + yy + 0.25 + (i % 2) * 0.08, d0 + 0.06, d1 - 0.06); }   // 包袱、箱匣
      else cylV(b(i % 3 === 0 ? 'cloth' : i % 3 === 1 ? 'jar' : 'straw'), 0.14, x, y + yy, y + yy + 0.32, dm, 10);
    }
  }
  c.solid(x0, x1, d0, d1, y, y + 2.2);
}

// 铺面楼（带挑廊）：楼上一道木挑廊，栏板回纹；招牌挂在挑廊底下
export const PUMIAN_TL = {
  ...PUMIAN, name: '铺面楼（挑廊）', balcony: { depth: 1.0 }, eave: -1.35, gableFront: -1.15,
  facades: [PUMIAN.facades[0], { ...PUMIAN.facades[1], openings: [win(-4.75, -1.8), win(-1.5, -0.64), door(-0.64, 0.64), win(0.64, 1.5), win(1.8, 4.75)] }],
  sign: [-1.25, 1.25, 2.42, 2.84], signD: -1.0, flag: [4.3, 2.3],
};

// 平房铺面：卷棚、一层；柜台临街
export const PUDIAN = {
  ...DAOZUO, name: '平房铺面',
  facade: { d: 0, sill: 0.95, top: 2.5, openings: [shop(-4.45, -1.78), shop(-1.52, -0.6), door(-0.6, 0.6), shop(0.6, 1.52), shop(1.78, 4.45)] },
  sign: [-1.1, 1.1, 2.6, 3.02], flag: [3.9, 2.3], steps: [[-1.0, 1.0]],
  interior(c) {
    const { b, box, solid } = c;
    goods(c, c.P.goods || 'zahuo', [[-4.2, -0.8], [0.8, 4.2]], 3.12, 3.68, [1.0, 4.4, 0.2, 2.5]);
    box(b('wood'), -3.6, -2.2, 0, 0.85, 1.4, 2.0); box(b('woodRaw'), -3.65, -2.15, 0.85, 0.9, 1.35, 2.05); solid(-3.6, -2.2, 1.4, 2.0, 0, 0.9);
    box(b('gateDoor'), -3.1, -2.75, 0.9, 0.93, 1.5, 1.7);
  },
};

// 囤顶房：晋北乡间常见的平顶房，屋面草泥略鼓，不铺瓦；墙矮、檐短
export const TUNFANG = {
  name: '囤顶房', h0: 0.3, bays: [3.0, 3.3, 3.0], roof: 'tun', chimneys: [[-3.4, 3.2], [3.4, 3.2], [1.3, 2.4]],
  purlins: [[0, 3.0], [1.4, 3.1], [2.8, 3.16], [4.2, 3.1], [5.6, 3.0]], arc: null,
  eave: -0.45, slabBack: 6.1, gableFront: -0.3, back: { mode: 'eave', d0: 5.4, d1: 6.0 },
  cols: [[0, 2.55, 0.13], [5.6, 2.55, 0.13]],
  beams: [[-0.2, 5.8, 2.55, 2.93, 0.14]],
  posts: [[1.4, 2.93, 3.03, 0.08], [2.8, 2.93, 3.09, 0.08], [4.2, 2.93, 3.03, 0.08]],
  ties: [],
  facade: { d: 0, sill: 0.8, top: 2.4, openings: [win(-4.45, -1.78), win(-1.52, -0.6), door(-0.6, 0.6), win(0.6, 1.52), win(1.78, 4.45)] },
  platformFront: -0.8, steps: [[-1.0, 1.0]], plasterTop: 2.4,
  interior(c) {
    const { b, box, cylV, solid, GI } = c;
    for (const s of [-1, 1]) {
      const a = s * 1.65 - 0.06, e = a + 0.12;
      box(b('plaster'), a, e, 0, 2.55, 0.175, 3.6); box(b('plaster'), a, e, 0, 2.55, 4.5, 5.4); box(b('plaster'), a, e, 2.1, 2.55, 3.6, 4.5);
      solid(a, e, 0.175, 3.6); solid(a, e, 4.5, 5.4);
      const k0 = s > 0 ? 1.71 : -GI + 0.015, k1 = s > 0 ? GI - 0.015 : -1.71;
      kangHouse(c, c.extra, { x0: k0, x1: k1, d0: 0.175, d1: 2.08, head: s > 0 ? 'x0' : 'x1', fire: s > 0 ? 'zao' : 'kou' });
    }
    box(b('brick'), 0.95, 1.59, 0, 0.75, 1.2, 2.05); cylV(b('iron'), 0.26, 1.27, 0.75, 0.85, 1.62); solid(0.95, 1.65, 1.2, 2.05, 0, 0.8);   // 灶在炕头后半截，离门远一点
    cylV(b('jar'), 0.38, -1.1, 0, 0.8, 4.9); solid(-1.5, -0.7, 4.5, 5.3, 0, 0.8);
    tiaoan(c, 0.3, 5.1, 1.6);
  },
};

// 三孔锢窑
export const YAO3 = { name: '锢窑（三孔）', n: 3, span: 3.2, pier: 0.9, spring: 2.1, depth: 6.6, back: 0.6, cover: 0.75, h0: 0.3, roofGap: [5.2, 6.5], roofGrain: true };

// —— 铺子里的货：按行当摆 ——
// kind: zahuo 杂货 · jiu 酒 · yao 药 · chashi 茶食点心 · dang 当铺 · ke 客店
// zones: 靠后墙的货架 [x0,x1]（进深 d0..d1）；fl: 店堂里空着的一块地 [x0,x1,d0,d1]
function goods(c, kind, zones, d0, d1, fl) {
  const { b, box, cylV, solid } = c, [fx0, fx1, fd0, fd1] = fl;
  const jarCap = (x, y, d, r, h) => { cylV(b('jar'), r, x, y, y + h, d, 12); cylV(b('cloth'), r * 0.75, x, y + h, y + h + 0.06, d, 10); };
  if (kind === 'yao') {   // 百子柜：一面墙的小抽屉，上面摆药罐
    for (const [x0, x1] of zones) {
      box(b('wood'), x0, x1, 0, 2.1, d0, d1); solid(x0, x1, d0, d1, 0, 2.2);
      const nx = Math.round((x1 - x0) / 0.32), ny = 7;
      for (let i = 0; i < nx; i++) for (let j = 0; j < ny; j++) {
        const x = x0 + (x1 - x0) * (i + 0.5) / nx, y = 0.35 + j * 0.24;
        box(b('woodRaw'), x - (x1 - x0) / nx / 2 + 0.02, x + (x1 - x0) / nx / 2 - 0.02, y - 0.1, y + 0.1, d0 - 0.015, d0);
        box(b('gold'), x - 0.02, x + 0.02, y - 0.015, y + 0.015, d0 - 0.035, d0 - 0.015);
      }
      for (let x = x0 + 0.25; x < x1 - 0.1; x += 0.5) cylV(b('jar'), 0.13, x, 2.1, 2.42, (d0 + d1) / 2, 10);
    }
    box(b('woodRaw'), fx0, fx0 + 1.4, 0, 0.8, fd0, fd0 + 0.6); cylV(b('iron'), 0.12, fx0 + 0.4, 0.8, 0.82, fd0 + 0.3, 12); box(b('iron'), fx0 + 0.39, fx0 + 0.41, 0.82, 1.2, fd0 + 0.29, fd0 + 0.31);   // 碾药的台子、戥子
    solid(fx0, fx0 + 1.4, fd0, fd0 + 0.6, 0, 0.85);
    return;
  }
  for (const [x0, x1] of zones) shelf(c, x0, x1, d0, d1, 0, kind);
  if (kind === 'jiu') {   // 大酒坛一排，一张酒桌两条凳
    for (let i = 0; i < 3; i++) { const x = fx1 - 0.45 - i * 0.85; jarCap(x, 0, fd1 - 0.4, 0.36, 0.85); solid(x - 0.38, x + 0.38, fd1 - 0.8, fd1, 0, 0.9); }
    bench(c, (fx0 + fx1) / 2, fd0 + 0.6);
  } else if (kind === 'chashi') {   // 点心铺：案板上一屉屉点心
    box(b('wood'), fx0, fx1, 0, 0.85, fd0, fd0 + 0.7); solid(fx0, fx1, fd0, fd0 + 0.7, 0, 0.9);
    for (let x = fx0 + 0.3; x < fx1 - 0.25; x += 0.55) { box(b('woodRaw'), x - 0.24, x + 0.24, 0.85, 0.9, fd0 + 0.1, fd0 + 0.6); for (const dx of [-0.12, 0, 0.12]) for (const dd of [0.22, 0.48]) cylV(b(Math.round(x * 10) % 2 ? 'bun' : 'cake'), 0.05, x + dx, 0.9, 0.95, fd0 + dd, 8); }
  } else if (kind === 'dang') {   // 当铺：一道高柜台隔开，上面木栅
    box(b('wood'), fx0 - 0.3, fx1, 0, 1.45, fd0, fd0 + 0.4); solid(fx0 - 0.3, fx1, fd0, fd0 + 0.4, 0, 2.4);
    for (let x = fx0 - 0.25; x < fx1; x += 0.18) box(b('wood'), x - 0.015, x + 0.015, 1.45, 2.3, fd0 + 0.15, fd0 + 0.2);
    box(b('wood'), fx0 - 0.3, fx1, 2.3, 2.38, fd0 + 0.1, fd0 + 0.25);
  } else if (kind === 'ke') {   // 客店：两张方桌、条凳
    bench(c, (fx0 + fx1) / 2, (fd0 + fd1) / 2);
  } else {   // 杂货：地上箩筐、扫帚
    for (let i = 0; i < 4; i++) { const x = fx0 + 0.35 + i * 0.6; cylV(b('straw'), 0.24, x, 0, 0.38, fd1 - 0.35, 12); cylV(b(i % 2 ? 'bun' : 'jar'), 0.18, x, 0.3, 0.42, fd1 - 0.35, 10); }
    solid(fx0, fx0 + 2.5, fd1 - 0.6, fd1 - 0.1, 0, 0.45);
    for (let i = 0; i < 3; i++) { const x = fx1 - 0.2 - i * 0.15; box(b('woodRaw'), x - 0.015, x + 0.015, 0.3, 1.4, fd0 + 0.1, fd0 + 0.13); box(b('straw'), x - 0.08, x + 0.08, 0, 0.32, fd0 + 0.06, fd0 + 0.17); }
  }
}
function bench(c, x, d, y = 0) {   // 方桌 + 两条长凳
  const { b, box, solid } = c;
  box(b('wood'), x - 0.45, x + 0.45, y + 0.76, y + 0.8, d - 0.45, d + 0.45); for (const dx of [-0.41, 0.41]) for (const dd of [-0.41, 0.41]) box(b('wood'), x + dx - 0.03, x + dx + 0.03, y, y + 0.76, d + dd - 0.03, d + dd + 0.03);
  for (const s of [-1, 1]) { box(b('woodRaw'), x - 0.55, x + 0.55, y + 0.42, y + 0.46, d + s * 0.7 - 0.12, d + s * 0.7 + 0.12); for (const dx of [-0.48, 0.48]) box(b('woodRaw'), x + dx - 0.03, x + dx + 0.03, y, y + 0.42, d + s * 0.7 - 0.08, d + s * 0.7 + 0.08); }
  solid(x - 0.5, x + 0.5, d - 0.5, d + 0.5, y, y + 0.82);
}

const panel = (x0, x1) => ({ t: 'panel', x0, x1 }), vent = (x0, x1) => ({ t: 'vent', x0, x1 }), lan = (x0, x1) => ({ t: 'lan', x0, x1 }), opn = (x0, x1) => ({ t: 'open', x0, x1 });

// 三层看家楼：大院角上的高楼，楼下存东西，二楼住人，三楼瞭望、挂一面铜锣，有动静就敲；每层一部楼梯
const LIFT = 2.95;
export const KANJIALOU = {
  name: '看家楼（三层）', h0: 0.45, bays: [3.3, 3.3], ridge: true,
  purlins: LOUFANG.purlins.map(([d, y]) => [d, y + LIFT]), arc: null,
  eave: -0.9, slabBack: 5.95, gableFront: -0.4, back: { mode: 'eave', d0: 5.25, d1: 5.85 },
  cols: [[0, 5.38 + LIFT, 0.16], [5.4, 5.38 + LIFT, 0.16]],
  beams: [[-0.2, 5.6, 5.38 + LIFT, 5.83 + LIFT, 0.15], [1.2, 4.2, 6.105 + LIFT, 6.505 + LIFT, 0.13]],
  posts: [[1.35, 5.83 + LIFT, 6.105 + LIFT, 0.1], [4.05, 5.83 + LIFT, 6.105 + LIFT, 0.1], [2.7, 6.505 + LIFT, 7.45 + LIFT, 0.1]],
  ties: [],
  facades: [
    { d: 0, base: 0, sill: 0.85, top: 2.5, openings: [win(-3.1, -2.25), door(-2.25, -1.0), win(-1.0, -0.15), win(0.15, 3.1)] },
    { d: 0, base: 3.2, sill: 3.95, top: 5.5, sillKind: 'board', openings: [win(-3.1, -0.15), win(0.15, 3.1)] },
    { d: 0, base: 6.2, sill: 6.95, top: 8.3, sillKind: 'board', openings: [win(-3.1, -0.15), win(0.15, 3.1)] },
  ],
  uppers: [
    { y: 3.2, hole: [-3.1, -2.1, 1.0, 4.9], stair: { x0: -3.08, x1: -2.15, d0: 1.0, d1: 4.9 } },
    { y: 6.2, hole: [2.1, 3.1, 1.0, 4.9], stair: { x0: 2.15, x1: 3.08, d0: 1.0, d1: 4.9 } },
  ],
  platformFront: -0.95, steps: [[-2.4, -0.85]], plasterTop: 2.6, chimneys: [],
  interior(c) {
    const { b, box, cylX, solid } = c;
    for (let i = 0; i < 4; i++) box(b('straw'), 0.6 + (i % 2) * 0.6, 1.15 + (i % 2) * 0.6, 0, 0.5 + Math.floor(i / 2) * 0.45, 4.2, 5.1);   // 楼下：粮食口袋、农具
    solid(0.6, 1.75, 4.2, 5.1, 0, 1); chest(c, 2.4, 4.7, 0);
    for (let i = 0; i < 4; i++) box(b('woodRaw'), 2.9 - i * 0.12, 2.94 - i * 0.12, 0, 1.6, 1.0, 1.04);
    bed(c, 0.8, 4.4, 3.2); chest(c, -1.4, 1.6, 3.2); table(c, 0.6, 2.4, 3.2);                          // 二楼住人
    const y = 6.2;                                                                                       // 三楼：瞭望、铜锣
    box(b('wood'), -1.4, -0.6, y, y + 1.8, 3.0, 3.06); box(b('wood'), -1.5, -0.5, y + 1.75, y + 1.82, 2.9, 3.16);
    const gong = new THREE.CylinderGeometry(0.28, 0.28, 0.03, 24); gong.rotateX(Math.PI / 2); gong.translate(-1.0, y + 1.35 + c.h0, -3.1); b('gold').push(gong.toNonIndexed());
    box(b('woodRaw'), -0.45, -0.4, y + 0.9, y + 1.4, 3.05, 3.1); table(c, 0.4, 1.8, y);
    solid(-1.5, -0.5, 2.9, 3.2, y, y + 2);
  },
};

// 过厅（穿堂）：前后都开门，从前院穿过去就是后院
export const GUOTING = {
  ...DAOZUO, name: '过厅', chimneys: [], back: { ...DAOZUO.back, door: [-0.6, 0.6, 2.3] }, steps: [[-1.0, 1.0]],
  interior(c) {
    const { b, box, solid } = c;
    for (const s of [-1, 1]) {   // 两边各一张八仙桌、靠墙一张条案，当中留出穿堂的路
      table(c, s * 2.9, 1.7); tiaoan(c, s * 2.9, 3.4, 1.8);
      box(b('plaster'), s * 1.65 - 0.06, s * 1.65 + 0.06, 0, 2.63, 0.175, 0.9); solid(s * 1.65 - 0.06, s * 1.65 + 0.06, 0.175, 0.9);   // 半截隔断
    }
  },
};

// 屋宇式大门（门楼）：一间房那么大的大门，门开在当中一排柱子上，前后都有廊；门外一对抱鼓石，门上四个门簪、一块门匾
export const MENLOU = {
  name: '大门（屋宇式）', h0: 0.45, bays: [3.6], ridge: true,
  purlins: [[0, 3.3], [1.1, 3.85], [2.2, 4.6], [3.3, 3.85], [4.4, 3.3]], arc: null,
  eave: -0.8, slabBack: 5.2, gableFront: -0.35, back: { mode: 'open', d0: 4.4, d1: 4.75 },
  cols: [[0, 2.88, 0.14], [2.2, 4.42, 0.15], [4.4, 2.88, 0.14]],
  beams: [[-0.2, 2.2, 2.88, 3.23, 0.13], [2.2, 4.6, 2.88, 3.23, 0.13]],
  posts: [[1.1, 3.23, 3.78, 0.09], [3.3, 3.23, 3.78, 0.09]],
  ties: [[2.48, 2.88, -0.1, 0.1], [2.48, 2.88, 4.3, 4.5], [2.88, 3.17, -0.03, 0.03], [2.88, 3.17, 4.37, 4.43]],
  facade: { d: 2.2, sill: 0, top: 3.0, openings: [panel(-1.6, -0.82), { t: 'door', x0: -0.82, x1: 0.82, kind: 'ban' }, panel(0.82, 1.6)] },
  sign: [-0.62, 0.62, 3.3, 3.85], signD: 2.2,
  platformFront: -0.95, steps: [[-1.0, 1.0]], backSteps: [[-1.0, 1.0]], plasterTop: 0, chimneys: [],
  interior() {},
};

// 抄手游廊：一溜廊子，柱子之间上挂楣子、下设坐凳栏杆，连着各屋，下雨不湿脚
export const YOULANG = {
  name: '游廊', h0: 0.3, bays: [2.0, 2.0], flush: true, noGables: true,
  purlins: [[0, 2.9], [0.55, 3.2], [1.05, 3.2], [1.6, 2.9]], arc: [0.55, 1.05, 0.06],
  eave: -0.5, slabBack: 2.1, gableFront: -0.3, back: { mode: 'open', d0: 1.6, d1: 1.75 },
  cols: [[0, 2.5, 0.11], [1.6, 2.5, 0.11]],
  beams: [[-0.2, 1.8, 2.5, 2.83, 0.11]], posts: [[0.55, 2.83, 3.13, 0.07], [1.05, 2.83, 3.13, 0.07]],
  ties: [[2.2, 2.45, 1.5, 1.7], [2.45, 2.77, 1.57, 1.63]],
  facade: { d: 0, sill: 0, top: 2.2, openings: [lan(-1.89, -0.11), opn(0.11, 1.89)] },
  platformFront: -0.35, platformX: 2.0, steps: [], plasterTop: 0, chimneys: [],
  interior(c) {   // 背面一侧也挂楣子
    const { b, box } = c;
    c.lattice(b('wood'), 'denglong', -1.89, -0.11, 1.82, 2.2, 1.6, 9, 0.022, 0.03); c.lattice(b('wood'), 'denglong', 0.11, 1.89, 1.82, 2.2, 1.6, 10, 0.022, 0.03);
    box(b('wood'), -1.89, 1.89, 1.8, 1.84, 1.57, 1.63);
  },
};

// 绣楼：二层，楼上一道挑廊，小姐的闺房（绣架、架子床、梳妆台）
export const XIULOU = {
  ...LOUFANG, name: '绣楼', balcony: { depth: 1.0 }, eave: -1.35, gableFront: -1.15,
  facades: [LOUFANG.facades[0], { ...LOUFANG.facades[1], openings: [win(-4.45, -1.8), win(-1.5, -0.64), door(-0.64, 0.64), win(0.64, 1.5), win(1.8, 4.45)] }],
  interior(c) {
    LOUFANG.interior(c);
    const { b, box, solid } = c, y = 3.3;
    box(b('wood'), -0.9, 0.5, y + 0.7, y + 0.76, 3.9, 4.6); for (const x of [-0.85, 0.45]) box(b('wood'), x - 0.03, x + 0.03, y, y + 0.7, 3.95, 4.55);   // 绣架
    box(b('cloth'), -0.75, 0.35, y + 0.76, y + 0.77, 4.0, 4.5); solid(-0.9, 0.5, 3.9, 4.6, y, y + 0.8);
    box(b('wood'), 2.0, 2.6, y, y + 0.8, 1.0, 1.4); box(b('iron'), 2.15, 2.45, y + 0.8, y + 1.2, 1.15, 1.18); solid(2.0, 2.6, 1.0, 1.4, y, y + 1);   // 梳妆台、铜镜
  },
};

// 作坊：平房，前面门窗，里面按行当摆：mo 磨坊 · doufu 豆腐坊 · tie 铁匠铺
export const ZUOFANG = {
  ...DAOZUO, name: '作坊', chimneys: [[-3.0, 2.8]], sign: [-1.1, 1.1, 2.6, 3.02], flag: [3.9, 2.3],
  facade: { d: 0, sill: 0.8, top: 2.5, openings: [win(-4.45, -1.78), win(-1.52, -0.6), door(-0.6, 0.6), win(0.6, 1.52), win(1.78, 4.45)] },
  interior(c) { workshop(c, c.P.goods || 'mo'); },
};

// 仓房：台基垫得高（防潮），墙上只开高处的小气窗；里面一个个粮囤
export const CANGFANG = {
  ...DAOZUO, name: '仓房', h0: 0.9, chimneys: [], steps: [[-0.8, 0.8]], platformFront: -0.95,
  facade: { d: 0, sill: 0.8, top: 2.5, openings: [vent(-4.45, -0.6), { t: 'door', x0: -0.6, x1: 0.6, kind: 'ban', nolian: true, nogu: true }, vent(0.6, 4.45)] },
  interior(c) {
    const { b, cylV, box, solid } = c;
    for (const [x, d] of [[-3.75, 2.95], [-2.45, 3.0], [2.45, 3.0], [3.75, 2.95]]) { cylV(b('straw'), 0.62, x, 0, 1.7, d, 18); cylV(b('mud'), 0.56, x, 1.7, 1.78, d, 16); solid(x - 0.64, x + 0.64, d - 0.64, d + 0.64, 0, 1.8); }   // 粮囤：靠后墙两头各两个，当中走人
    for (let i = 0; i < 5; i++) box(b('straw'), -3.9 + i * 0.5, -3.5 + i * 0.5, 0, 0.55, 0.25, 0.75);
    box(b('wood'), 3.4, 3.9, 0, 0.3, 0.3, 0.8); solid(-3.9, -1.5, 0.175, 0.75, 0, 0.6); solid(-4.45, -3.9, 0.175, 0.9, 0, 0.6);   // 斗
  },
};

function workshop(c, kind) {
  const { b, box, cylV, cylX, solid } = c;
  if (kind === 'mo') {   // 磨坊：当中一盘大石磨，木杠子让驴拉；四周口袋、箩筛
    cylV(b('stone'), 0.85, -2.3, 0, 0.55, 2.2, 24); cylV(b('stone'), 0.68, -2.3, 0.55, 0.85, 2.2, 24); cylV(b('stone'), 0.95, -2.3, 0.0, 0.08, 2.2, 24);
    box(b('woodRaw'), -2.3, -0.5, 0.75, 0.82, 2.16, 2.24); box(b('woodRaw'), -0.6, -0.5, 0.2, 0.82, 2.1, 2.3);   // 拉磨的杠子（驴绕着磨转）
    solid(-3.25, -1.35, 1.25, 3.7, 0, 0.9);   // 磨后头到墙这一截放驴套、笸箩，不走人
    for (let i = 0; i < 6; i++) box(b('straw'), 1.4 + (i % 3) * 0.5, 1.85 + (i % 3) * 0.5, 0, 0.5 + Math.floor(i / 3) * 0.45, 3.1, 3.68);
    solid(1.4, 2.9, 3.1, 3.7, 0, 1); cylV(b('straw'), 0.3, 3.9, 0, 0.18, 0.7, 16); cylV(b('woodRaw'), 0.32, 3.9, 0.18, 0.28, 0.7, 16);
  } else if (kind === 'doufu') {   // 豆腐坊：小石磨磨豆浆、大灶锅煮浆、木架子压豆腐、案板上一屉屉豆腐
    cylV(b('stone'), 0.42, -3.9, 0, 0.7, 3.15, 18); cylV(b('stone'), 0.36, -3.9, 0.7, 0.9, 3.15, 18); box(b('woodRaw'), -3.9, -3.2, 0.82, 0.86, 3.13, 3.17); solid(-4.45, -3.35, 2.6, 3.7, 0, 0.9);   // 小石磨在墙角
    box(b('brick'), 3.0, 4.44, 0, 0.8, 2.5, 3.69); cylV(b('iron'), 0.5, 3.7, 0.8, 0.9, 3.1, 20); cylV(b('woodRaw'), 0.52, 3.7, 0.9, 0.93, 3.1, 20); solid(3.0, 4.45, 2.5, 3.7, 0, 0.9);   // 煮浆的大灶贴着山墙
    box(b('woodRaw'), -2.1, -1.1, 0, 0.6, 2.7, 3.5); box(b('wood'), -2.15, -1.05, 0.6, 0.66, 2.65, 3.55); box(b('wood'), -1.65, -1.55, 0.66, 1.5, 3.05, 3.15); box(b('woodRaw'), -2.4, -0.8, 1.2, 1.28, 3.06, 3.14); solid(-2.15, -1.05, 2.65, 3.55, 0, 1.3);
    box(b('wood'), 2.1, 4.4, 0, 0.8, 0.2, 0.8); for (let i = 0; i < 3; i++) { box(b('woodRaw'), 2.2 + i * 0.75, 2.8 + i * 0.75, 0.8, 0.86, 0.25, 0.75); box(b('bun'), 2.25 + i * 0.75, 2.75 + i * 0.75, 0.86, 0.92, 0.3, 0.7); }
    solid(2.1, 4.45, 0.175, 0.8, 0, 0.9);   // 案板贴着前墙
    for (const x of [-0.9, 0.2]) cylV(b('jar'), 0.3, x, 0, 0.7, 3.3); solid(-1.2, 0.5, 3.0, 3.6, 0, 0.7);
  } else {   // 铁匠铺：砖砌火炉（炉膛里炭火）、风箱、铁砧、淬火水槽、墙上挂铁器
    box(b('brick'), -4.44, -2.5, 0, 0.8, 2.4, 3.69); box(b('lantern'), -3.55, -2.85, 0.8, 0.84, 2.7, 3.1); solid(-4.45, -2.5, 2.4, 3.7, 0, 0.9);
    box(b('brick'), -3.7, -2.7, 1.6, 2.0, 2.6, 3.4); box(b('brick'), -3.4, -3.0, 2.0, 2.63, 2.8, 3.2);   // 烟罩
    for (const x of [-3.75, -2.65]) box(b('brick'), x - 0.05, x + 0.05, 0.84, 1.6, 2.95, 3.35);
    box(b('woodRaw'), -2.4, -1.4, 0, 0.55, 2.8, 3.3); box(b('woodRaw'), -1.45, -1.1, 0.35, 0.4, 3.03, 3.07); solid(-2.4, -1.4, 2.8, 3.3, 0, 0.6);   // 风箱
    cylV(b('woodRaw'), 0.25, -2.0, 0, 0.5, 1.6, 12); box(b('iron'), -2.25, -1.7, 0.5, 0.72, 1.5, 1.7); box(b('iron'), -1.7, -1.5, 0.62, 0.7, 1.55, 1.65); solid(-2.3, -1.6, 1.3, 1.9, 0, 0.75);   // 铁砧
    box(b('stone'), -0.9, 0.0, 0, 0.5, 3.0, 3.5); box(b('pit'), -0.85, -0.05, 0.5, 0.51, 3.05, 3.45); solid(-0.9, 0.0, 3.0, 3.5, 0, 0.55);   // 淬火水槽
    box(b('wood'), 1.0, 4.2, 1.6, 1.66, 3.55, 3.68); for (let i = 0; i < 8; i++) box(b('iron'), 1.15 + i * 0.38, 1.21 + i * 0.38, 1.0 + (i % 3) * 0.12, 1.6, 3.6, 3.64);   // 墙上挂的镰刀、锄头
    box(b('wood'), 2.3, 4.4, 0, 0.8, 0.2, 0.8); for (let i = 0; i < 5; i++) box(b('iron'), 2.45 + i * 0.37, 2.65 + i * 0.37, 0.8, 0.86, 0.35, 0.65); solid(2.3, 4.45, 0.175, 0.8, 0, 0.9);
  }
}


// =====================================================================
// 第三批：城里普通人家、大户五间正房、饭馆茶馆、当铺、醋坊油坊染坊、大车店、靠崖土窑、书房
// =====================================================================

// 隔墙一直砌到椽子底，中间留个门洞（d 方向从 g0 到 g1）
function partition(c, x, d0, d1, g0, g1, mat = 'plaster') {
  const { b, extX, solid, line, samples, box } = c, a = x - 0.06, e = x + 0.06;
  const up = (p, q, y0) => extX(b(mat), [[p, y0], [q, y0], ...samples(p, q).reverse().map(d => [d, line(d)])], a, e);
  if (g1 <= g0) { up(d0, d1, 0); solid(a, e, d0, d1); return; }   // 不开门洞
  if (g0 > d0) up(d0, g0, 0); if (d1 > g1) up(g1, d1, 0); up(g0, g1, 2.0); box(b('wood'), a - 0.02, e + 0.02, 1.95, 2.02, g0 - 0.05, g1 + 0.05);
  solid(a, e, d0, g0); solid(a, e, g1, d1);
}

// 一面坡土房：城里穷人家最多的房子。土坯墙，单坡草泥顶，前低后高；一明两暗三小间
export const YIMIANPO = {
  name: '一面坡土房', h0: 0.2, bays: [2.7, 2.7, 2.7], wall: 'adobe', roof: 'tun', chimneys: [[-2.6, 3.0], [0.8, 3.5]],
  purlins: [[0, 2.85], [1.2, 3.1], [2.4, 3.35], [3.6, 3.6]], arc: null,
  eave: -0.5, slabBack: 4.25, gableFront: -0.3, back: { mode: 'eave', d0: 3.6, d1: 4.1 },
  cols: [[0, 2.5, 0.11]],
  beams: [[-0.15, 3.85, 2.5, 2.72, 0.11]], posts: [[1.2, 2.72, 2.97, 0.07], [2.4, 2.72, 3.22, 0.07]], ties: [],
  facade: { d: 0, sill: 0.75, top: 2.2, openings: [win(-3.85, -1.55), win(-1.2, -0.55), door(-0.55, 0.55), win(0.55, 1.2), win(1.55, 3.85)] },
  platformFront: -0.7, steps: [], plasterTop: 2.4, pattern: 'grid',
  interior(c) {
    const { b, box, cylV, solid, GI } = c;
    for (const s of [-1, 1]) {
      partition(c, s * 1.35, 0.175, 3.6, 2.0, 2.85, 'mud');   // 门洞开在炕后头
      kangHouse(c, c.extra, { x0: s > 0 ? 1.41 : -GI + 0.015, x1: s > 0 ? GI - 0.015 : -1.41, d0: 0.175, d1: 1.95, head: s > 0 ? 'x0' : 'x1', fire: 'kou' });
    }
    // 堂屋：灶靠后墙，旁边风箱、水缸；进门是空的
    box(b('adobe'), 0.35, 1.29, 0, 0.72, 2.9, 3.59); cylV(b('iron'), 0.26, 0.82, 0.72, 0.82, 3.24); box(b('adobe'), 0.65, 1.0, 0.72, 2.6, 3.35, 3.59); solid(0.35, 1.29, 2.9, 3.6, 0, 0.8);
    box(b('wood'), -0.15, 0.3, 0, 0.42, 3.1, 3.55); solid(-0.15, 0.3, 3.1, 3.6, 0, 0.45);
    cylV(b('jar'), 0.3, -0.85, 0, 0.7, 3.25); solid(-1.15, -0.55, 2.95, 3.6, 0, 0.75);
    chest(c, 3.35, 3.25); cylV(b('jar'), 0.32, -2.2, 0, 0.75, 3.2); cylV(b('straw'), 0.3, -3.2, 0, 0.6, 3.2); solid(-3.55, -1.85, 2.85, 3.6, 0, 0.8);
  },
};

// 五间正房：大户人家的正房，五开间带前廊；明间堂屋，两次间住人，两梢间是套间（西套间卧房、东套间库房）
export const WUJIAN = {
  ...ZHENGFANG, name: '正房（五间）', bays: [3.0, 3.0, 3.3, 3.0, 3.0], chimneys: [[-6.1, 4.6], [-3.1, 4.6], [3.6, 4.6]], ridge: false,
  facade: { d: 1.2, sill: 0.85, top: 3.0, openings: [win(-7.45, -4.79), win(-4.51, -1.79), win(-1.51, -0.64), door(-0.64, 0.64), win(0.64, 1.51), win(1.79, 4.51), win(4.79, 7.45)] },
  steps: [[-1.25, 1.25]],
  interior(c) {
    const { b, box, cylV, solid, GI } = c;
    for (const s of [-1, 1]) for (const x of [1.65, 4.65]) partition(c, s * x, 1.34, 5.75, 3.25, 4.25);
    kangHouse(c, c.extra, { x0: 1.71, x1: 4.59, d0: 1.375, d1: 3.18, head: 'x0', fire: 'zao' });      // 东次间：炕头连堂屋的灶
    kangHouse(c, c.extra, { x0: -4.59, x1: -1.71, d0: 1.375, d1: 3.18, head: 'x1', fire: 'kou' });
    kangHouse(c, c.extra, { x0: -GI + 0.015, x1: -4.71, d0: 1.375, d1: 3.18, head: 'x1', fire: 'kou' });   // 西套间
    box(b('brick'), 0.95, 1.59, 0, 0.75, 2.3, 3.15); cylV(b('iron'), 0.26, 1.27, 0.75, 0.85, 2.72); solid(0.95, 1.65, 2.3, 3.15, 0, 0.8);
    tiaoan(c, 0, 5.47, 2.4); table(c, 0, 4.72); box(b('cloth'), -0.5, 0.5, 1.6, 2.6, 5.72, 5.735);
    chest(c, 3.1, 5.3); chest(c, -3.1, 5.3); chest(c, -6.6, 5.3); chest(c, -5.6, 5.3);
    for (const x of [5.4, 6.3]) chest(c, x, 5.3); chest(c, 5.85, 5.3, 0.5); shelf(c, 6.0, 7.4, 3.4, 3.9, 0, 'zahuo');   // 东套间：库房
    for (const [x, d] of [[5.3, 1.9], [6.1, 1.8], [6.9, 1.9]]) { cylV(b('jar'), 0.32, x, 0, 0.75, d); solid(x - 0.33, x + 0.33, d - 0.33, d + 0.33, 0, 0.8); }
  },
};

// 饭馆 / 茶馆：两层带挑廊。饭馆楼下临街一个卖包子馒头的窗口，后墙灶房；茶馆楼下茶炉，楼上有说书的台子
const eat = (kind) => function (c) {
  const { b, box, cylV, solid, U } = c, y = U.y;
  if (kind === 'fan') {
    box(b('brick'), 2.2, 4.73, 0, 0.8, 4.45, 5.24); for (const x of [2.9, 4.0]) { cylV(b('iron'), 0.42, x, 0.8, 0.9, 4.85, 20); }   // 后墙一溜大灶，两口大锅
    for (let k = 0; k < 4; k++) cylV(b('woodRaw'), 0.36, 4.0, 0.9 + k * 0.14, 1.02 + k * 0.14, 4.85, 16);   // 一摞笼屉
    solid(2.2, 4.75, 4.45, 5.25, 0, 0.9);
    box(b('wood'), 4.15, 4.73, 0, 0.85, 2.6, 4.0); box(b('woodRaw'), 4.15, 4.73, 0.85, 0.9, 2.6, 4.0); solid(4.15, 4.75, 2.6, 4.0, 0, 0.9);   // 案板
    bench(c, -2.2, 2.0); bench(c, -2.2, 3.95); bench(c, 1.7, 2.6);
  } else {
    box(b('brick'), 3.6, 4.73, 0, 1.3, 4.2, 5.24); for (const x of [3.85, 4.4]) { cylV(b('iron'), 0.14, x, 1.3, 1.62, 4.5, 12); cylV(b('iron'), 0.13, x, 1.3, 1.6, 4.95, 12); }   // 茶炉：四把大铜壶
    solid(3.6, 4.75, 4.2, 5.25, 0, 1.4);
    box(b('wood'), 2.2, 3.4, 0, 0.95, 4.7, 5.24); for (let k = 0; k < 6; k++) cylV(b('jar'), 0.06, 2.35 + k * 0.2, 0.95, 1.07, 4.95, 8); solid(2.2, 3.4, 4.7, 5.25, 0, 1);   // 茶具柜
    bench(c, -2.2, 2.0); bench(c, -2.2, 3.95); bench(c, 1.6, 1.9); bench(c, 1.6, 3.95);
    // 楼上说书台：后墙当中垫高一块，一张桌一把椅
    box(b('wood'), -1.0, 1.0, y, y + 0.35, 4.3, 5.24); c.floor(-1.0, 1.0, 4.3, 5.25, y + 0.35);
    box(b('red'), -0.4, 0.4, y + 0.35, y + 1.15, 4.5, 4.9); solid(-0.4, 0.4, 4.5, 4.9, y + 0.35, y + 1.2);
  }
  // 楼上雅座
  bench(c, -1.7, 2.4, y); bench(c, 1.2, 2.0, y); if (kind === 'fan') bench(c, 1.2, 4.1, y); else bench(c, 3.2, 2.8, y);
};
export const FANGUAN = {
  ...PUMIAN_TL, name: '饭馆（两层）', chimneys: [[3.5, 4.9]],
  facades: [{ ...PUMIAN.facades[0], openings: [win(-4.75, -1.8), win(-1.5, -0.7), door(-0.7, 0.7), win(0.7, 1.5), shop(1.8, 4.75)] }, PUMIAN_TL.facades[1]],
  interior: eat('fan'),
};
export const CHAGUAN = {
  ...PUMIAN_TL, name: '茶馆（两层）', chimneys: [[4.15, 4.9]],
  facades: [{ ...PUMIAN.facades[0], openings: [win(-4.75, -1.8), win(-1.5, -0.7), door(-0.7, 0.7), win(0.7, 1.5), win(1.8, 4.75)] }, PUMIAN_TL.facades[1]],
  interior: eat('cha'),
};

// 当铺：墙厚窗高，高处只开带铁棂的小窗；门里一道一人多高的柜台，上面木栅，柜台后头一排排架子
export const DANGPU = {
  ...DAOZUO, name: '当铺', h0: 0.45, chimneys: [], steps: [[-1.0, 1.0]],
  facade: { d: 0, sill: 0.8, top: 2.5, openings: [vent(-4.45, -0.7), { t: 'door', x0: -0.7, x1: 0.7, kind: 'ban', nolian: true, nogu: true }, vent(0.7, 4.45)] },
  sign: [-1.1, 1.1, 2.62, 3.02],
  interior(c) {
    goods(c, 'dang', [], 0, 0, [-4.15, 3.0, 1.6, 3.5]);
    shelf(c, -4.2, -0.4, 3.12, 3.68, 0, 'dang'); chest(c, 1.0, 3.3); chest(c, 2.0, 3.3); chest(c, 1.5, 3.3, 0.5);
  },
};

// 作坊再添三种：醋坊、油坊、染坊
export const CUFANG = { ...ZUOFANG, name: '醋坊', interior(c) { workshop2(c, 'cu'); } };
export const YOUFANG = { ...ZUOFANG, name: '油坊', chimneys: [[3.9, 2.8]], interior(c) { workshop2(c, 'you'); } };
export const RANFANG = { ...ZUOFANG, name: '染坊', chimneys: [[3.9, 2.8]], interior(c) { workshop2(c, 'ran'); } };
function workshop2(c, kind) {
  const { b, box, cylV, cylX, solid } = c;
  const vat = (x, d, r, h, liquid = 'dye', y = 0) => { cylV(b('jar'), r, x, y, y + h, d, 18); cylV(b(liquid), r * 0.86, x, y + h - 0.06, y + h - 0.05, d, 16); };
  if (kind === 'cu') {   // 醋坊：后墙两溜大缸发醅；前窗下砖台上淋醋缸，底下接醋的小缸；山墙边熏醅的灶
    for (const x of [-4.0, -3.15, -2.3, -1.45, 1.45, 2.3]) { vat(x, 3.25, 0.38, 0.9, 'mud'); solid(x - 0.4, x + 0.4, 2.85, 3.7, 0, 0.95); }
    for (const s of [-1, 1]) { const xa = s < 0 ? -4.44 : 2.9, xb = s < 0 ? -2.9 : 4.44; box(b('brick'), xa, xb, 0, 0.6, 0.175, 1.5); solid(xa, xb, 0.175, 1.5, 0, 0.65); }
    for (const x of [-4.0, -3.3]) vat(x, 0.85, 0.3, 0.6, 'dye', 0.6);   // 淋缸
    cylV(b('jar'), 0.2, -2.55, 0, 0.45, 0.85); solid(-2.8, -2.3, 0.6, 1.1, 0, 0.5);
    for (const x of [3.3, 4.0]) { vat(x, 0.85, 0.3, 0.35, 'mud', 0.6); }   // 熏醅：砖台下烧火，缸半埋在台里
    box(b('pit'), 3.4, 3.9, 0.05, 0.35, 1.49, 1.51);
    box(b('brick'), 2.75, 4.44, 0, 0.8, 2.85, 3.69); cylV(b('iron'), 0.45, 3.6, 0.8, 0.9, 3.27, 18); solid(2.75, 4.45, 2.85, 3.7, 0, 0.9);   // 蒸料的大灶
  } else if (kind === 'you') {   // 油坊：后墙一架木榨（掏空的大圆木，打楔子挤油）；山墙边炒籽的大锅灶；几口油缸
    for (const x of [-4.2, -0.2]) { box(b('woodRaw'), x - 0.15, x + 0.15, 0, 2.4, 3.0, 3.6); }
    cylX(b('bark'), 0.32, -4.4, 0.0, 0.95, 3.3, 14); box(b('woodRaw'), -4.4, 0.0, 0, 0.6, 3.1, 3.5);
    for (let k = 0; k < 5; k++) box(b('wood'), -2.6 + k * 0.22, -2.48 + k * 0.22, 0.95, 1.4, 3.15, 3.45);   // 楔子
    box(b('woodRaw'), -4.4, 0.0, 2.2, 2.35, 3.2, 3.4); cylV(b('stone'), 0.18, -2.0, 1.4, 1.95, 2.9, 12);   // 撞杆、吊着的撞锤
    solid(-4.45, 0.15, 2.85, 3.7, 0, 2.4);
    box(b('brick'), 3.1, 4.44, 0, 0.8, 1.2, 2.7); cylV(b('iron'), 0.55, 3.75, 0.8, 0.9, 1.95, 20); solid(3.1, 4.45, 1.2, 2.7, 0, 0.9);
    for (const x of [0.75, 1.5, 2.25]) { vat(x, 3.3, 0.32, 0.8, 'jar'); } solid(0.4, 2.6, 2.95, 3.7, 0, 0.85);
    for (let i = 0; i < 4; i++) box(b('straw'), -4.3 + i * 0.5, -3.85 + i * 0.5, 0, 0.5, 0.25, 0.75); solid(-4.45, -2.3, 0.175, 0.8, 0, 0.55);   // 油籽口袋
  } else {   // 染坊：后墙三口大染缸（靛蓝），山墙边煮布的大锅灶；梁上搭竿晾布
    for (const x of [-3.9, -2.6, -1.3]) { vat(x, 3.15, 0.5, 0.85); solid(x - 0.52, x + 0.52, 2.63, 3.7, 0, 0.9); }
    box(b('brick'), 3.1, 4.44, 0, 0.8, 0.175, 1.6); cylV(b('iron'), 0.6, 3.75, 0.8, 0.92, 0.9, 20); cylV(b('dye'), 0.55, 3.75, 0.88, 0.89, 0.9, 18); solid(3.1, 4.45, 0.175, 1.6, 0, 0.9);
    for (const d of [1.2, 2.2]) { cylX(b('woodRaw'), 0.03, -4.4, 2.8, 2.25, d, 6); for (let x = -4.1; x < 2.6; x += 0.9) box(b('blue'), x, x + 0.6, 1.75, 2.25, d - 0.01, d + 0.01); }
    cylV(b('woodRaw'), 0.04, 0.6, 0, 1.5, 3.3, 6); box(b('blue'), 0.9, 2.6, 0, 0.5, 3.0, 3.6); solid(0.9, 2.6, 3.0, 3.7, 0, 0.55);   // 叠好的布
  }
}

// 大车店：临街门脸当中一间是大车进出的门洞，两边账房、伙房；后院马厩、大通铺
export const CHEDIAN = {
  ...DAOZUO, name: '大车店门脸', h0: 0.15, bays: [3.3, 3.6, 3.3], chimneys: [[-3.6, 3.1], [3.6, 3.1]],
  back: { ...DAOZUO.back, door: [-1.45, 1.45, 2.6] }, steps: [],
  facade: { d: 0, sill: 0.8, top: 2.6, openings: [win(-4.95, -2.05), { t: 'door', x0: -1.6, x1: 1.6, kind: 'ban', nolian: true, nogu: true }, win(2.05, 4.95)] },
  sign: [-1.25, 1.25, 2.75, 3.12],
  interior(c) {
    const { b, box, solid, GI } = c;
    for (const s of [-1, 1]) partition(c, s * 1.8, 0.175, 3.7, 2.0, 2.9);   // 门洞两边的墙，靠后开门进屋
    kangHouse(c, c.extra, { x0: -GI + 0.015, x1: -1.86, d0: 0.175, d1: 1.98, head: 'x1', fire: 'kou' });   // 西屋账房：炕、账桌
    box(b('wood'), -4.88, -3.7, 0, 0.85, 2.85, 3.6); solid(-4.9, -3.7, 2.85, 3.7, 0, 0.9);
    box(b('brick'), 3.6, 4.89, 0, 0.75, 2.9, 3.69); c.cylV(b('iron'), 0.32, 4.25, 0.75, 0.85, 3.3); solid(3.6, 4.9, 2.9, 3.7, 0, 0.8);   // 东屋伙房：大灶靠山墙
    for (const x of [2.5, 3.15]) { c.cylV(b('jar'), 0.28, x, 0, 0.75, 3.38); } solid(2.2, 3.45, 3.08, 3.7, 0, 0.8);
    kangHouse(c, c.extra, { x0: 1.86, x1: GI - 0.015, d0: 0.175, d1: 1.98, head: 'x0', fire: 'kou' });
  },
};
export const MAJIU = {
  ...PENG, name: '马厩（长槽）', bays: [3.0, 3.0, 3.0, 3.0],
  interior(c) {
    const { b, box, cylV, solid, GI } = c;
    box(b('stone'), -GI + 0.3, GI - 0.3, 0, 0.7, 1.75, 2.4); box(b('earth'), -GI + 0.4, GI - 0.4, 0.55, 0.62, 1.85, 2.3); solid(-GI + 0.3, GI - 0.3, 1.75, 2.4, 0, 0.7);   // 一溜长马槽
    for (let x = -GI + 1.2; x < GI - 0.8; x += 1.6) { cylV(b('woodRaw'), 0.06, x, 0, 1.3, 1.45, 8); box(b('iron'), x - 0.05, x + 0.05, 1.0, 1.06, 1.38, 1.52); }   // 拴马桩
    box(b('straw'), -GI, -GI + 1.2, 0, 1.3, 0.3, 1.6); solid(-GI, -GI + 1.2, 0.3, 1.6, 0, 1.3);
  },
};
export const TONGPU = {
  ...DAOZUO, name: '大通铺客房', bays: [3.0, 3.0, 3.0, 3.0], chimneys: [[-3.0, 3.6], [3.0, 3.6]],
  facade: { d: 0, sill: 0.8, top: 2.5, openings: [win(-5.8, -3.15), door(-2.85, -1.85), win(-1.55, -0.13), win(0.13, 1.55), door(1.85, 2.85), win(3.15, 5.8)] },
  steps: [[-2.95, -1.75], [1.75, 2.95]],
  interior(c) {
    const { b, solid, GI } = c;
    partition(c, 0, 0.175, 3.7, 1, 0, 'plaster');   // 当中一道隔墙（不开门），两间各一铺通炕
    for (const s of [-1, 1]) {
      kangHouse(c, c.extra, { x0: s > 0 ? 0.06 : -GI + 0.015, x1: s > 0 ? GI - 0.015 : -0.06, d0: 1.95, d1: 3.69, head: s > 0 ? 'x1' : 'x0', fire: 'kou', back: true });
      c.box(b('cloth'), s * 1.2 - 0.6, s * 1.2 + 0.6, 0.64, 0.84, 3.1, 3.6);   // 炕上叠的被褥
    }
  },
};

// 靠崖土窑：黄土崖上直接挖进去的两孔窑，窑口砖砌一圈碹脸；上面就是土崖
export const KAOYA = { name: '靠崖土窑（两孔）', n: 2, span: 3.0, pier: 1.2, spring: 1.9, depth: 7.0, back: 0.4, cover: 1.0, h0: 0.15, mat: 'earth', baseMat: 'mud', cliff: true };

// 书房：大户人家旁院的两间小屋，前出廊；一间书房（书案、书架），一间卧房（炕）
export const SHUFANG = {
  ...ZHENGFANG, name: '书房', bays: [3.0, 3.0], chimneys: [[2.0, 4.6]],
  facade: { d: 1.2, sill: 0.85, top: 3.0, openings: [win(-2.8, -1.3), door(-1.3, -0.14), win(0.14, 2.8)] },
  steps: [[-1.4, -0.05]],
  interior(c) {
    const { b, box, solid, GI } = c;
    partition(c, 0, 1.34, 5.75, 3.25, 4.25);
    kangHouse(c, c.extra, { x0: 0.06, x1: GI - 0.015, d0: 1.375, d1: 3.18, head: 'x1', fire: 'kou' });
    box(b('wood'), -2.4, -1.0, 0.8, 0.85, 2.3, 3.0); for (const x of [-2.35, -1.05]) for (const d of [2.35, 2.95]) box(b('wood'), x - 0.03, x + 0.03, 0, 0.8, d - 0.03, d + 0.03); solid(-2.4, -1.0, 2.3, 3.0, 0, 0.9);   // 书案
    box(b('paper'), -2.1, -1.6, 0.85, 0.86, 2.5, 2.8); box(b('pit'), -1.4, -1.25, 0.85, 0.88, 2.5, 2.65);   // 纸、砚台
    box(b('wood'), -1.95, -1.45, 0.45, 0.49, 3.1, 3.5); box(b('wood'), -1.95, -1.45, 0.49, 1.05, 3.48, 3.52); solid(-1.95, -1.45, 3.1, 3.55, 0, 1.05);   // 椅子
    shelf(c, -GI + 0.05, -0.65, 5.15, 5.7, 0, 'shu'); chest(c, 2.0, 5.3);
    box(b('paper'), -1.9, -1.1, 1.5, 2.6, 5.12, 5.13);   // 墙上一幅字
  },
};


// =====================================================================
// 家具起名字：龟城3D 里点一下屋里的东西，就知道它叫什么、做什么用
// =====================================================================
const nm = (name, desc, f, extra) => (c, ...a) => (c.named ? c.named(name, desc, () => f(c, ...a), extra) : f(c, ...a));
table = nm('八仙桌、太师椅', '堂屋正中的八仙桌，两边各一把椅子。待客、吃饭、议事都在这儿，主位在上首。', table);
tiaoan = nm('条案', '靠后墙的长条案，上面供祖先牌位、香炉，讲究的人家摆「东瓶西镜」，取「平平静静」之意。', tiaoan);
chest = nm('衣箱', '放衣裳、被褥的木箱，前面一把铜锁扣。', chest);
bed = nm('架子床', '四角立柱、顶上有架子的床，可以挂帐子。晋北人家多睡炕，架子床多见于大户人家或楼上。', bed);
shelf = nm('货架、书架', '一层层的木架子：铺子里摆货，书房里放书。', shelf);
bench = nm('方桌、长凳', '饭馆、茶馆、客店里常见的方桌，配两条长凳，一桌能坐四个人。', bench);
const GOODS = { yao: ['百子柜', '药铺一面墙的小抽屉，一格一味药，柜上摆药罐；前面有碾药的台子和戥子。'], jiu: ['酒坛、酒桌', '一排大酒坛，零打散酒；一张酒桌两条凳，过路人站着喝一碗也行。'], chashi: ['点心案子', '茶食铺的案板，一屉屉点心摆在上面。'], dang: ['当铺高柜台', '当铺的柜台比人还高，上面再加木栅，当东西的人得踮着脚把东西递上去。'], ke: ['客店陈设', '客店里的桌凳、货箱。'], zahuo: ['货架', '杂货铺的货架，摆着日用杂货。'] };
goods = (f => (c, kind, ...a) => (c.named ? c.named(...(GOODS[kind] || GOODS.zahuo), () => f(c, kind, ...a), { split: true }) : f(c, kind, ...a)))(goods);
const WORK = { mo: ['磨坊家什', '大石磨、驴拉的杠子、粮食口袋和箩筛。'], doufu: ['豆腐坊家什', '磨豆浆的小石磨、煮浆的大锅灶、压豆腐的木架、摆豆腐的案板。'], tie: ['铁匠铺家什', '砖砌火炉、风箱、铁砧、淬火水槽，墙上挂着打好的铁器。'] };
workshop = (f => (c, kind) => (c.named ? c.named(...(WORK[kind] || WORK.tie), () => f(c, kind), { split: true }) : f(c, kind)))(workshop);
const WORK2 = { cu: ['醋坊家什', '一溜发醅的大缸、淋醋的缸、熏醅的砖台、蒸料的大灶。'], you: ['油坊家什', '木榨（掏空的大圆木，打楔子挤油）、撞杆撞锤、炒籽的大锅、油缸、油籽口袋。'], ran: ['染坊家什', '靛蓝大染缸、煮布的锅灶、梁上搭竿晾布、叠好的布。'] };
workshop2 = (f => (c, kind) => (c.named ? c.named(...(WORK2[kind] || WORK2.ran), () => f(c, kind), { split: true }) : f(c, kind)))(workshop2);
partition = (f => (c, ...a) => (c.named ? c.named(null, '', () => f(c, ...a)) : f(c, ...a)))(partition);   // 隔墙不算家具
// 玩法里「添置家具」用：单件家具的画法（c = { b, box, solid, named }）
export const FURN = { table, tiaoan, chest, bed, bench };
