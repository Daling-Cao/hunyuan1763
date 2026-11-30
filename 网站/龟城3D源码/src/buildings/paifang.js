import * as THREE from 'three';
import { eaveRing } from '../roof.js';
import { box } from '../parts.js';
import { W, MAIN_ST, PAIFANG, PLACES } from '../city.js';

// 东西大街上的六座过街牌楼
// 依据：乾隆《州城全图》东西大街上画有六座过街牌楼（万历《城池图》上尚无）；新中国成立时已拆除（韩众城文四）。
//       牌楼名称、匾文均失考；城内至今有小巷名「石牌楼」。
// 形制按北方明清木牌楼常制推定：三间四柱三楼，夹杆石、戗柱稳固，绿琉璃瓦庑殿顶。
// 六座位置取自州志图，每座按所在处大街的走向摆正。

// 求大街在横坐标 px 处的位置与走向
function onStreet(px) {
  for (let i = 0; i < MAIN_ST.length - 1; i++) {
    const [x0, y0] = MAIN_ST[i], [x1, y1] = MAIN_ST[i + 1];
    if (px >= x0 && px <= x1) { const t = (px - x0) / (x1 - x0); const a = W(x0, y0), b = W(x1, y1); return { p: a.clone().lerp(b, t), ang: Math.atan2(b.y - a.y, b.x - a.x) }; }
  }
  return { p: W(px, 690), ang: 0 };
}

function build(M) {
  const P0 = W(760, 690);            // 本建筑的根位置（=名录标签位置）
  const spots = PAIFANG.map(px => { const s = onStreet(px); return { x: s.p.x - P0.x, z: s.p.y - P0.y, ang: s.ang }; });
  const layers = [];
  // 每层把六座的同一部件放在一起，这样拆解、搭建时六座一起动
  const L = (name, desc, part) => {
    const g = new THREE.Group(); g.name = name;
    for (const s of spots) { const one = new THREE.Group(); one.position.set(s.x, 0, s.z); one.rotation.y = -s.ang; part(one); g.add(one); }
    layers.push({ group: g, name, desc });
  };
  const ZC = 2.1, ZS = 6.0;          // 中柱、边柱离街心的距离（牌楼横跨街道，沿本地 z 排开）
  const HC = 7.4, HS = 6.0;          // 中柱、边柱高

  L('夹杆石与戗柱', '牌楼是木头的，又高又薄，风一吹就晃。所以每根柱子脚下用两块大石头夹住（夹杆石），前后再斜撑一根戗柱，像人叉开腿站稳。', g => {
    for (const z of [-ZS, -ZC, ZC, ZS]) {
      g.add(box(1.1, 1.5, 1.0, M.stone, 0, 0.75, z));
      g.add(box(1.25, 0.18, 1.15, M.stoneDark, 0, 1.55, z));
      for (const s of [-1, 1]) { const c = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.11, 4.0, 8), M.beamRaw); c.position.set(s * 1.3, 1.85, z); c.rotation.z = s * 0.62; g.add(c); }
    }
  });

  L('立柱', '四根红漆立柱分出三个开间：中间一间最宽，车马从这里过；两边两间窄，走行人。', g => {
    for (const z of [-ZS, -ZC, ZC, ZS]) { const h = Math.abs(z) < 3 ? HC : HS; const c = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.28, h, 14), M.column); c.position.set(0, h / 2, z); g.add(c); }
  });

  L('额枋与花板', '柱子之间架上下两道彩画额枋，中间镶一条镂空的花板，把四根柱子连成一个整体。', g => {
    g.add(box(0.36, 0.5, 2 * ZC + 0.5, M.caihua0, 0, 5.85, 0));
    g.add(box(0.3, 0.4, 2 * ZC + 0.4, M.caihua1, 0, 4.85, 0));
    g.add(box(0.12, 0.55, 2 * ZC, M.band, 0, 5.32, 0));
    for (const s of [-1, 1]) {
      g.add(box(0.32, 0.42, ZS - ZC + 0.4, M.caihua1, 0, 4.75, s * (ZC + ZS) / 2));
      g.add(box(0.28, 0.34, ZS - ZC + 0.3, M.caihua0, 0, 4.0, s * (ZC + ZS) / 2));
      g.add(box(0.1, 0.38, ZS - ZC, M.band, 0, 4.38, s * (ZC + ZS) / 2));
    }
  });

  L('匾额', '中间一楼下面嵌着匾。六座牌楼原来都题了字，可惜匾文没有留下记载，这里只画空匾。', g => {
    for (const s of [-1, 1]) { const p = new THREE.Mesh(new THREE.PlaneGeometry(2.6, 0.85), M.plaqueBlank); p.rotation.y = s * Math.PI / 2; p.position.set(s * 0.2, 6.6, 0); g.add(p); }
    g.add(box(0.3, 0.95, 2.75, M.gold, 0, 6.6, 0));
  });

  L('斗拱', '每一「楼」的屋檐下都排着一溜小斗拱，把屋檐挑出去。', g => {
    const row = (y, z0, z1, n) => { for (let i = 0; i < n; i++) { const z = z0 + (z1 - z0) * (i + 0.5) / n; g.add(box(0.9, 0.16, 0.16, M.dougongTeal, 0, y, z)); g.add(box(0.2, 0.18, 0.2, M.dougongTeal, 0, y - 0.15, z)); g.add(box(1.3, 0.14, 0.14, M.dougongBlue, 0, y + 0.16, z)); } };
    row(7.2, -ZC - 0.3, ZC + 0.3, 7);
    for (const s of [-1, 1]) row(5.1, s * (ZC + 0.3), s * (ZS + 0.3), 5);
  });

  L('楼顶', '三座小屋顶就是三「楼」：中间高、两边低。绿色琉璃瓦，在大街上远远就能看见。', g => {
    g.add(eaveRing({ WoX: 1.25, WoZ: ZC + 0.9, WiX: 0.05, WiZ: ZC - 0.7, yo: 7.5, yi: 8.55, flare: 0.35, lift: 0.35, corner: 0.3, thick: 0.16 }, M));
    g.add(box(0.26, 0.32, 2 * ZC - 1.2, M.ridge, 0, 8.68, 0));
    for (const s of [-1, 1]) {
      const r = eaveRing({ WoX: 1.1, WoZ: (ZS - ZC) / 2 + 0.8, WiX: 0.05, WiZ: (ZS - ZC) / 2 - 0.6, yo: 5.45, yi: 6.35, flare: 0.3, lift: 0.3, corner: 0.3, thick: 0.15 }, M);
      r.position.z = s * (ZC + ZS) / 2; g.add(r);
      g.add(box(0.24, 0.3, ZS - ZC - 1.0, M.ridge, 0, 6.47, s * (ZC + ZS) / 2));
    }
  });

  layers.forEach(l => l.group.traverse(o => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } }));
  return { layers, height: 9 };
}

export default {
  id: 'paifang',
  name: '过街牌楼',
  era: '乾隆以前建；1949 年以前已拆除；未复建，按州志图复原',
  rotY: 0,
  build,
  cam: { near: [24, 5.5, 5], targetY: 5, explode: [40, 20, 9], explodeTargetY: 11 },
  nightLights: { r: 10, h: 6 },
};
