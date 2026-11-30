import * as THREE from 'three';
import * as T from '../textures.js';
import { box, cyl, columnsRect, beamRect, doorPair, wallWithHoles } from '../parts.js';
import { eaveRing, gableRoof, dougongBand } from '../roof.js';
import { at, plane, hall } from './yongansi.js';

// 主依据：光绪《浑源州续志》卷首《上帝阁》专图，两张为同图的左右半。
// https://www.shidianguji.com/book/NLG312001067618/chapter/1la74kqhg2p77?version=7
// 图示：四道收分檐口、柱廊隔扇、中央台阶、两翼廊房、前部门屋、券洞台座上的小亭及围墙。
// 四道檐口不等于四层楼：采用三层楼身+短阁顶围护的构造解释，内部梯道属游览推定。
// 小亭是否钟鼓楼、前缘大块墙体是否照壁均待考。背面、尺寸、材色非测绘复原。
// 乾隆城图仅用于全城定位；+z朝南，主阁居后。扩大占地但不侵入东侧鼓楼南巷。
const Z = -22, BASE = 1.2, F2 = 7.5, F3 = 13.3;
const A = { hx: 10.3, hz: 8.4, bx: 5, bz: 3, y: BASE, h: 5.0 };
const B = { hx: 8.3, hz: 6.7, bx: 3, bz: 3, y: F2, h: 4.6 };
const C = { hx: 6.0, hz: 4.5, bx: 3, bz: 2, y: F3, h: 3.2 };
function mats(M) {
  const std = p => { const m = new THREE.MeshStandardMaterial(p); M._all?.push(m); return m; };
  return {
    plaster: std({ color: '#d4cbb7', roughness: 0.95 }),
    timber: std({ color: '#713d2c', roughness: 0.75 }),
    frame: std({ color: '#496154', roughness: 0.8 }),
    shadow: std({ color: '#39352f', roughness: 1 }),
    window: std({ map: T.windowTexture(), color: '#b6a184', roughness: 0.8 }),
    plaque: std({ map: T.plaqueTexture('上帝閣'), roughness: 0.7,
      polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4 }),
  };
}
function build(M, L = mats(M)) {
  const layers = [];
  const MM = { ...M, column: L.timber, wall: L.plaster, window: L.window,
    tile: M.tileGrey, ridge: M.ridgeGrey, ridgeGold: M.ridgeGrey, beast: M.ridgeGrey,
    eaveEdge: M.eaveGrey, gable: L.plaster, bofeng: L.timber };
  const layer = (name, desc, fn) => { const group = new THREE.Group(); group.name = name; fn(group); layers.push({ group, name, desc }); };
  const top = (g, mesh) => { mesh.position.z += Z; g.add(mesh); };
  function slab(g, p) {
    g.add(box(p.hx * 2 + 1.4, p.base, p.hz * 2 + 1.4, M.stone, p.x ?? 0, p.base / 2, p.z));
    const n = Math.ceil(p.base / 0.3), sw = 2 * p.hx / (p.bx ?? 3) * 0.8;
    for (const s of p.through ? [-1, 1] : [1]) for (let i = 0; i < n; i++) {
      const h = p.base * (n - i) / n;
      g.add(box(sw, h, 0.36, M.stone, p.x ?? 0, h / 2, p.z + s * (p.hz + 0.88 + i * 0.36)));
    }
  }
  function frame(g, p, open = false) {
    top(g, columnsRect(p.hx, p.hz, p.bx, p.bz, p.y, p.h, 0.26, MM));
    // 正背面满装隔扇：比山墙端面外凸7厘米，端部由圆柱遮住，避免共面。
    const bw = 2 * p.hx / p.bx, height = p.h - 0.7;
    for (const s of [-1, 1]) for (let i = 0; i < p.bx; i++) {
      const x = -p.hx + (i + 0.5) * bw, z = Z + s * (p.hz + 0.14);
      if (open && s === 1 && i === Math.floor(p.bx / 2))
        g.add(at(doorPair(bw - 0.25, height, M.wood), x, p.y + 0.12, z));
      else g.add(box(bw - 0.16, height, 0.14, L.window, x, p.y + 0.12 + height / 2, z));
    }
    for (const s of [-1, 1]) g.add(box(0.3, height, 2 * p.hz - 0.36, L.plaster, s * p.hx, p.y + 0.12 + height / 2, Z));
    top(g, beamRect(p.hx, p.hz, p.bx, p.bz, p.y + p.h - 0.42, 0.42, 0.28, MM));
    for (const s of [-1, 1]) for (let i = 0; i < p.bx; i++) {
      const cx = -p.hx + (i + 0.5) * bw;
      for (const sg of [-1, 1]) {
        const b = box(Math.hypot(bw * 0.7, 0.34), 0.07, 0.055, L.frame, cx, p.y + p.h - 0.2, Z + s * (p.hz + 0.22));
        b.rotation.z = sg * Math.atan2(0.34, bw * 0.7); g.add(b);
      }
    }
  }
  function brackets(g, p, s) { top(g, dougongBand({ hx: p.hx, hz: p.hz, perX: p.bx, perZ: p.bz, y: p.y + p.h + 0.05, s }, MM)); }
  function waist(g, o) { top(g, eaveRing({ flare: 0.55, lift: 0.62, thick: 0.22, ...o }, MM)); }
  function simpleHall(o) { return hall({ bx: 3, bz: 2, base: 0.45, colH: 3.1, r: 0.25, doorMat: M.wood, roofM: MM, paint: true,
    solid: e => Math.abs(Math.sin(e.ang)) > 0.5 || e.i === 0 || e.i === (o.bx ?? 3) - 1, ...o }, MM); }
  function wall(g, axis, len, x, z) {
    const w = axis === 'x' ? len : 0.65, d = axis === 'x' ? 0.65 : len;
    g.add(box(w, 0.65, d, M.brick, x, 0.325, z)); g.add(box(w, 2.1, d, L.plaster, x, 1.7, z));
    const cap = gableRoof({ half: len / 2 - 0.2, w: 0.62, y0: 2.92, y1: 3.35, thick: 0.12 }, MM);
    cap.remove(...cap.children.slice(-2));
    g.add(at(cap, x, 0, z, axis === 'z' ? Math.PI / 2 : 0));
  }
  layer('两进院落铺地与甬道', '以光绪《上帝阁图》两半合看，补出主阁前院及前部院落。总尺寸为推定，乾隆城图只用于全城定位。', g => {
    g.add(box(59.2, 0.1, 72.2, M.paving, 0, 0.14, -0.5)); g.add(box(3.0, 0.06, 41, M.stone, 0, 0.22, 10.5));
  });
  layer('围墙：砖脚、粉墙与瓦帽', '按图补砖石墙脚、素墙面及覆瓦墙帽。图外背面的做法仍为推定。', g => {
    for (const s of [-1, 1]) wall(g, 'z', 73.6, s * 30, -0.5); wall(g, 'x', 59.35, 0, -37);
    for (const s of [-1, 1]) wall(g, 'x', 29.65 - 5.4, s * (29.65 + 5.4) / 2, 36);
  });
  layer('前部门屋台基与踏步', '专图前部门屋设真实前后通道与踏步，绝对尺寸为推定。', g => slab(g, { hx: 5.2, hz: 2.5, z: 36, base: 0.6, through: true }));
  layer('前部门屋柱梁与门扇', '三开间门屋，中央前后门打开。上帝阁匾额仅作模型识别，不声称复原原匾。', g => {
    const h = simpleHall({ hx: 5.2, hz: 2.5, base: 0.6, colH: 3.6, doors: [[1], [1]] });
    h.remove(h.children[0]); h.children.filter(m => m.isMesh && m.geometry?.type === 'BoxGeometry').forEach(m => h.remove(m)); h.remove(h.children[h.children.length - 1]);
    h.add(at(plane(2.2, 0.72, L.plaque), 0, 3.35, 2.9)); g.add(at(h, 0, 0, 36));
  });
  layer('前部门屋灰瓦屋顶', '前门屋面单独拆解，补出瓦垄、正脊和檐口；颜色为推定。', g => g.add(at(gableRoof({ half: 5.5, w: 3.8, y0: 4.35, y1: 6.1 }, MM), 0, 0, 36)));
  layer('前部照壁式墙体', '图前缘大块覆瓦墙体暂按照壁解释，原用途待考；须绕墙入院。', g => {
    g.add(box(11.6, 0.65, 0.85, M.brick, 0, 0.325, 44.5)); g.add(box(11.6, 2.55, 0.7, L.plaster, 0, 1.925, 44.5));
    g.add(at(gableRoof({ half: 5.8, w: 0.85, y0: 3.45, y1: 4.05 }, MM), 0, 0, 44.5));
  });
  layer('内院门屋与前后通道', '两院间按图补门屋。中央前后开门，与侧房共同界定主阁前院。', g => g.add(at(simpleHall({ hx: 5, hz: 2.3, base: 0.6, colH: 3.6, doors: [[1], [1]] }), 0, 0, 12)));
  layer('前院东西横向侧房', '按图补横向侧房；不擅自称为献殿、戏台或特定神殿。', g => {
    for (const s of [-1, 1]) g.add(at(simpleHall({ hx: 5.8, hz: 2.6, doors: [[1], []], colH: 2.9 }), s * 12.2, 0, 12));
  });
  layer('东西高台：四面券洞', '图示券洞台座与其上小亭作两侧对应解释，是否钟鼓楼待考。台座四壁真实挖空，内部贯通。', g => {
    for (const s of [-1, 1]) {
      const p = new THREE.Group();
      for (const side of [-1, 1]) {
        p.add(at(wallWithHoles(5.6, 4.1, 0.7, [{ x: 0, w: 1.6, h: 2.8, arch: true }], L.plaster, T.boxUV), 0, 0, side * 2.8));
        p.add(at(wallWithHoles(4.9, 4.1, 0.7, [{ x: 0, w: 1.6, h: 2.8, arch: true }], L.plaster, T.boxUV), side * 2.8, 0, 0, Math.PI / 2));
      }
      for (const x of [-2.8, 2.8]) for (const z of [-2.8, 2.8]) p.add(box(0.7, 4.1, 0.7, L.plaster, x, 2.05, z));
      p.add(box(6.6, 0.25, 6.6, M.stone, 0, 4.225)); p.add(box(1.6, 0.05, 6.5, M.paving, 0, 0.25)); g.add(at(p, s * 22, 0, 12));
    }
  });
  layer('高台小亭：柱梁与栏板', '四柱托顶，台顶补矮栏。登台方式未明，不虚构外部楼梯或钟鼓。', g => {
    for (const s of [-1, 1]) { const p = new THREE.Group(); p.add(columnsRect(1.45, 1.45, 1, 1, 4.35, 2.1, 0.16, MM)); p.add(beamRect(1.45, 1.45, 1, 1, 6.12, 0.3, 0.2, MM));
      for (const sg of [-1, 1]) { p.add(box(5.7, 0.55, 0.2, L.plaster, 0, 4.625, sg * 2.75)); p.add(box(0.2, 0.55, 5.3, L.plaster, sg * 2.75, 4.625)); }
      g.add(at(p, s * 22, 0, 12)); }
  });
  layer('高台小亭：四坡起翘顶', '小亭四坡收向小宝顶，区别于普通侧房屋顶。', g => {
    for (const s of [-1, 1]) { g.add(at(eaveRing({ Wo: 2.6, Wi: 0.12, yo: 6.65, yi: 8.15, flare: 0.3, lift: 0.35 }, MM), s * 22, 0, 12)); g.add(cyl(0.2, 0.2, M.ridgeGrey, s * 22, 8.15, 12));
      const t = new THREE.Mesh(new THREE.ConeGeometry(0.18, 0.5, 8), M.ridgeGrey); t.position.set(s * 22, 8.6, 12); g.add(t); }
  });
  layer('左右长廊：柱网、隔扇与屋面', '主阁两侧较长廊房，门窗朝院内，多个开间可进入。用途和房间分隔为推定。', g => {
    for (const s of [-1, 1]) g.add(at(simpleHall({ hx: 11.5, hz: 2.5, bx: 7, base: 0.45, colH: 3.0, doors: [[1, 3, 5], []] }), s * 26, 0, -7, s > 0 ? -Math.PI / 2 : Math.PI / 2));
  });
  layer('后部两翼短房', '图示主阁侧后短房与长廊相邻，保留屋面间隙，避免屋顶穿插。', g => { for (const s of [-1, 1]) g.add(at(simpleHall({ hx: 4.8, hz: 3.2, base: 0.45, doors: [[1], []], colH: 3.1 }), s * 22, 0, -29)); });
  layer('主阁石台基与中央踏步', '按图补宽台基和中央踏步，砖主体与石台面分开，台阶可实际登上。', g => {
    g.add(box(23.2, 1.0, 19.2, M.brick, 0, 0.5, Z)); g.add(box(23.5, 0.2, 19.5, M.stone, 0, 1.1, Z));
    for (let i = 0; i < 4; i++) { const h = BASE * (4 - i) / 4; g.add(box(4.7, h, 0.4, M.stone, 0, h / 2, Z + 9.95 + i * 0.4)); }
  });
  layer('主阁底层：五开间柱网与隔扇', '较宽五开间立面，中央开门；保留柱列、隔扇及檐下交叉装饰带。尺度与色彩为推定。', g => frame(g, A, true));
  layer('楼内木梯与二层楼板', '西侧木梯通二层，楼板留真实梯口。室内路线为游览推定，专图没有室内测绘。', g => {
    top(g, box(13.9, 0.22, 13.4, M.wood, 1.35, F2 - 0.11));
    for (const s of [-1, 1]) top(g, box(2.7, 0.22, 2.7, M.wood, -6.95, F2 - 0.11, s * 5.35));
    for (let i = 0; i < 24; i++) { const h = BASE + (F2 - BASE) * (i + 1) / 24; g.add(box(1.4, h - BASE, 8 / 24, M.wood, -6.8, (h + BASE) / 2, Z + 4 - (i + 0.5) * 8 / 24)); }
  });
  layer('第一重檐：斗拱与梁枋', '宽柱网托第一道檐口，柱头斗拱与彩画为推定。', g => brackets(g, A, 0.52));
  layer('第一重檐：宽大四面腰檐', '最宽的第一道檐口四角起翘，屋面向二层楼身内收。', g => waist(g, { WoX: 12.3, WoZ: 10.5, WiX: 8.5, WiZ: 6.9, yo: 6.75, yi: 8.55 }));
  layer('主阁二层：楼身与外缘栏板', '第二层明显内收，三开间满装隔扇，外缘浅栏板强调层层收分。', g => {
    frame(g, B);
    for (const s of [-1, 1]) {
      g.add(box(18, 0.22, 0.7, M.wood, 0, F2 - 0.11, Z + s * 7.05));
      g.add(box(0.7, 0.22, 13.4, M.wood, s * 8.65, F2 - 0.11, Z));
      g.add(box(18, 0.4, 0.18, L.plaster, 0, F2 + 0.3, Z + s * 7.3));
      g.add(box(0.18, 0.4, 14.4, L.plaster, s * 8.9, F2 + 0.3, Z));
    }
  });
  layer('二层木梯与三层楼板', '二层东侧木梯通三层；楼板保留上下梯口，内部仍为推定。', g => {
    top(g, box(9.6, 0.22, 9, M.wood, -1.2, F3 - 0.11)); for (const s of [-1, 1]) top(g, box(2.4, 0.22, 1.5, M.wood, 4.8, F3 - 0.11, s * 3.75));
    for (let i = 0; i < 22; i++) { const h = F2 + (F3 - F2) * (i + 1) / 22; g.add(box(1.4, h - F2, 6 / 22, M.wood, 4.8, (h + F2) / 2, Z + 3 - (i + 0.5) * 6 / 22)); }
  });
  layer('第二重檐：斗拱', '第二道檐口的斗拱独立成层。', g => brackets(g, B, 0.46));
  layer('第二重檐：四面腰檐', '第二道屋檐比下檐收小，继续向第三层楼身内收。', g => waist(g, { WoX: 10.15, WoZ: 8.5, WiX: 6.2, WiZ: 4.7, yo: 12.65, yi: 14.55 }));
  layer('主阁三层：柱网与围护', '第三道檐口下较小楼身。三层是模型的构造解释，不把四檐直接当成四层。', g => frame(g, C));
  layer('第三重檐：斗拱', '小一圈的柱网与斗拱托第三道檐口。', g => brackets(g, C, 0.4));
  layer('第三重檐：上部腰檐', '第三道檐口与顶层小屋顶之间保留图示短围护。', g => waist(g, { WoX: 7.65, WoZ: 6.15, WiX: 4.5, WiZ: 3.2, yo: 17.05, yi: 18.65 }));
  layer('阁顶短围护：拱形小窗', '上部拱形小开口以厚墙、真实开洞和深色内衬表现，空间用途待考。', g => {
    for (const s of [-1, 1]) {
      g.add(at(wallWithHoles(8.6, 1.35, 0.24, [-2.6, 0, 2.6].map(x => ({ x, w: 1.1, h: 1, arch: true })), L.plaster, T.boxUV), 0, 18.25, Z + s * 3));
      g.add(at(wallWithHoles(5.76, 1.35, 0.24, [-1.4, 1.4].map(x => ({ x, w: 1, h: 1, arch: true })), L.plaster, T.boxUV), s * 4.3, 18.25, Z, Math.PI / 2));
    }
    g.add(box(8.7, 0.25, 6.25, M.stone, 0, 18.125, Z)); g.add(box(7.8, 1.15, 5.1, L.shadow, 0, 18.825, Z)); g.add(box(8.7, 0.2, 6.25, L.frame, 0, 19.7, Z));
  });
  layer('第四重檐：顶层四坡屋面', '最上方屋顶单独补出，和前三道檐口形成图中的四重檐轮廓。', g => waist(g, { WoX: 5.85, WoZ: 4.55, WiX: 2.1, WiZ: 0.12, yo: 20.1, yi: 23.25, flare: 0.4, lift: 0.5 }));
  layer('屋脊、脊端饰与中央小宝顶', '按图补正脊、两端卷曲脊饰与中央小塔状构件，纹样及含义不作考定。', g => {
    g.add(box(4.55, 0.38, 0.42, M.ridgeGrey, 0, 23.4, Z));
    for (const s of [-1, 1]) { const c = new THREE.Mesh(new THREE.TorusGeometry(0.48, 0.13, 8, 20, Math.PI * 1.4), M.ridgeGrey); c.position.set(s * 2, 23.85, Z); c.rotation.y = s > 0 ? 0 : Math.PI; g.add(c); }
    g.add(box(0.95, 0.22, 0.9, M.stone, 0, 23.7, Z)); g.add(box(0.55, 0.8, 0.55, L.plaster, 0, 24.2, Z));
    g.add(at(eaveRing({ Wo: 0.64, Wi: 0.1, yo: 24.65, yi: 25, flare: 0.08, lift: 0.1, thick: 0.08 }, MM), 0, 0, Z)); g.add(cyl(0.12, 0.3, M.ridgeGrey, 0, 25, Z));
  });
  layers.forEach(l => l.group.traverse(m => { if (m.isMesh) m.castShadow = m.receiveShadow = true; }));
  return { layers };
}
export default {
  id: 'yuhuangge', name: '玉皇阁', mats, build,
  era: '依光绪《上帝阁》专图扩建；四重檐及院落复原示意', rotY: 0, cutAxis: 'x',
  walkStart: [-9, 0, 49], footprint: [-32, -38, 32, 46],
  cam: { near: [-73, 63, 103], targetY: 6, explode: [-105, 138, 155], explodeTargetY: 42 },
  shadowR: 65, nightLights: { r: 29, h: 11 },
};
