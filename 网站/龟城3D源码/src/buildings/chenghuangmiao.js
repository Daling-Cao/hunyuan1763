import * as THREE from 'three';
import * as T from '../textures.js';
import { gableRoof } from '../roof.js';
import { box, cyl, wallWithHoles, doorPair } from '../parts.js';
import { at, plane, coupletTex, hall as hall0, chuidai, lion, hangPlaque } from './yongansi.js';

// 浑源州城隍庙 —— 文庙东北、州治西北，坐北朝南
// 依据：
//   乾隆《浑源州志》（1763）《州城全图》（本项目 古图/拼合/图02_州城全图.jpg）：城隍庙画成一个长方形院子，
//     院里前后排着三座殿（前面一座最宽），院门正南的街上立着一座三开间的牌楼。模型的位置、朝向、三进的格局照这张图。
//   明洪武三年（1370）定城隍祀典，令府、州、县城隍庙「依各该地公廨起盖」——照本地衙门的样子盖：
//     前有大门，中有正堂（大殿），后有寝宅（寝宫），两廊是各司。浑源是州，城隍庙就是一座「阴间的州衙」。
//     （张传勇《明清城隍神的等级性及其表达》，南开学报 2020-3）
//   山西现存的明清州县城隍庙（平遥、榆次、太谷等）通行的配置：庙前牌楼、山门、倒座乐楼（戏台）、东西廊房、
//     献殿连大殿、后院寝宫和东西配殿。殿里的大算盘、「不由人算」也是山西城隍庙常见的陈设。
// 估算之处（目前没找到浑源城隍庙的照片、测绘或州志里的文字记载）：
//   · 除了「三座殿 + 一座牌楼 + 围墙」以外，乐楼、廊房、献殿、配殿、旗杆、香炉都是按山西州县城隍庙的常制补的；
//   · 所有尺寸都是估的：院子按 40 × 56 米做，比城图上的地块略小，好给西南边的文庙东院让路；
//   · 匾额、对联的文字是城隍庙常用的（示意），不是浑源这座庙的原物；塑像只是示意。
//   · 这座庙今天已经不在了，什么时候拆的还没查到。
// 本地坐标：+z 朝南（庙门方向），-z 朝北；原点是 city.js 里城隍庙地块的中心。

const XW = 20, ZS = 18, ZN = -38, ZM = -27;   // 院墙：半宽、南墙（山门一线）、北墙、中墙（大殿后）
const WH = 3.4;                               // 院墙高
const ZH = -19.5, HX = 9, HZ = 4.2;           // 城隍殿：中心、柱网半宽（五间）、半进深
const PB = 1.2, CH = 4.6;                     // 月台/台基高、檐柱高
const ZX = -11.2;                             // 献殿中心
const Z0 = -14.6, Z1 = -7.9;                  // 献殿月台南北边（北边紧接大殿台基）

function mats(M) {
  const std = o => { const m = new THREE.MeshStandardMaterial(o); M._all && M._all.push(m); return m; };
  const L = {};
  L.frame = std({ color: '#7a2a1c', roughness: 0.6 });
  L.clay = std({ color: '#c99a6c', roughness: 0.8 });
  L.face = std({ color: '#e0b48a', roughness: 0.75 });
  L.faceRed = std({ color: '#a83a26', roughness: 0.7 });   // 红脸判官
  L.robeRed = std({ color: '#8f2418', roughness: 0.7 });
  L.robeGreen = std({ color: '#2f5a3c', roughness: 0.75 });
  L.robeBlack = std({ color: '#26231f', roughness: 0.8 });
  L.robeYellow = std({ color: '#b98a2c', roughness: 0.7 });
  L.lacquer = std({ color: '#5a1a12', roughness: 0.45 });  // 供桌、神龛
  L.curtain = std({ color: '#c79a32', roughness: 0.85, side: THREE.DoubleSide });
  L.iron = std({ color: '#33322f', roughness: 0.45, metalness: 0.6 });
  L.lion = std({ color: '#6a6660', roughness: 0.95 });
  L.bead = std({ color: '#2a1a12', roughness: 0.5 });
  L.plaque = {
    gate: std({ map: T.plaqueTexture('城隍廟'), roughness: 0.5 }),
    fang: std({ map: T.plaqueTexture('福善禍淫'), roughness: 0.5, side: THREE.DoubleSide }),
    stage: std({ map: T.plaqueTexture('樂樓'), roughness: 0.5 }),
    hall: std({ map: T.plaqueTexture('城隍殿'), roughness: 0.5 }),
    suan: std({ map: T.plaqueTexture('不由人算'), roughness: 0.5 }),
    qin: std({ map: T.plaqueTexture('寢宮'), roughness: 0.5 }),
  };
  L.cpl = {
    hallR: std({ map: coupletTex('做個好人心正身安魂夢穩'), roughness: 0.5 }),
    hallL: std({ map: coupletTex('行些善事天知地鑒鬼神欽'), roughness: 0.5 }),
  };
  for (const m of [...Object.values(L.plaque), ...Object.values(L.cpl)]) { m.polygonOffset = true; m.polygonOffsetFactor = -2; m.polygonOffsetUnits = -4; }
  L.green = { ...M };                                                                // 正殿、山门、牌楼：绿琉璃
  L.grey = { ...M, tile: M.tileGrey, ridge: M.ridgeGrey, eaveEdge: M.eaveGrey };     // 乐楼、廊房、配殿：灰瓦
  return L;
}

// 借永安寺的 hall()：殿门统一用红漆板门
const hall = (o, MM, L, M) => hall0({ doorMat: M.door, paint: true, ...o }, MM);
// 坐在自己砌的台基上的殿：去掉 hall() 自带的台基，整体抬高（献殿、大殿合用一座连通的月台，台面不能重叠）
function hallOn(o, MM, L, M, y) { const g = hall({ ...o, base: 0 }, MM, L, M); g.remove(g.children[0]); g.position.y = y; return g; }

// 泥塑：站像 / 坐像（示意）
function person(h, robe, face, L, hat = true) {
  const g = new THREE.Group();
  const body = new THREE.Mesh(new THREE.CylinderGeometry(h * 0.13, h * 0.21, h * 0.62, 12), robe); body.position.y = h * 0.31; g.add(body);
  const chest = new THREE.Mesh(new THREE.SphereGeometry(h * 0.15, 12, 10), robe); chest.position.y = h * 0.66; chest.scale.set(1.25, 0.9, 0.9); g.add(chest);
  const head = new THREE.Mesh(new THREE.SphereGeometry(h * 0.085, 12, 10), face); head.position.y = h * 0.84; g.add(head);
  if (hat) { g.add(box(h * 0.16, h * 0.09, h * 0.15, L.robeBlack, 0, h * 0.93, -h * 0.01)); for (const s of [-1, 1]) g.add(box(h * 0.12, h * 0.02, h * 0.03, L.robeBlack, s * h * 0.13, h * 0.94, -h * 0.05)); } // 乌纱帽两翅
  return g;
}
function seated(h, robe, face, L) {
  const g = new THREE.Group();
  g.add(box(h * 0.62, h * 0.32, h * 0.5, L.lacquer, 0, h * 0.16, -h * 0.05));              // 宝座
  g.add(box(h * 0.62, h * 0.5, h * 0.08, L.lacquer, 0, h * 0.57, -h * 0.28));              // 靠背
  const lap = box(h * 0.42, h * 0.14, h * 0.36, robe, 0, h * 0.39, h * 0.05); g.add(lap);
  const p = person(h * 0.78, robe, face, L); p.position.set(0, h * 0.25, -h * 0.08); g.add(p);
  return g;
}

function build(M, L = mats(M)) {
  const layers = [];
  const Lay = (name, desc, fn) => { const g = new THREE.Group(); g.name = name; fn(g); layers.push({ group: g, name, desc }); };
  // 东西墙：墙身两头各多出 0.4 米包住拐角，墙帽再长一点；南北墙：墙身、墙帽都只到东西墙的内皮，免得顶面重叠闪烁
  const wallZ = (g, x, z0, z1) => {
    g.add(box(0.8, WH, z0 - z1 + 0.8, M.brick, x, WH / 2, (z0 + z1) / 2));
    g.add(box(1.3, 0.3, z0 - z1 + 1.3, M.ridgeGrey, x, WH + 0.15, (z0 + z1) / 2));
  };
  const wallX = (g, x0, x1, z) => {          // x0 < x1，已经是内皮
    g.add(box(x1 - x0, WH, 0.8, M.brick, (x0 + x1) / 2, WH / 2, z));
    const c0 = Math.max(x0, -XW + 0.65), c1 = Math.min(x1, XW - 0.65);
    g.add(box(c1 - c0, 0.3, 1.3, M.ridgeGrey, (c0 + c1) / 2, WH + 0.15, z));
  };

  Lay('院落与院墙', '城隍庙坐北朝南，一圈青砖院墙围成前后两进院子：前院大、后院小，一条石甬道从庙门笔直通到大殿。乾隆《浑源州志》的城图上，城隍庙就画在文庙的东北边，院里前后三座殿，门外一座牌楼。明朝规定，城隍庙要照本地衙门的样子盖——所以它就像一座「阴间的州衙」。', g => {
    g.add(box(2 * XW, 0.14, ZS - ZN, M.paving, 0, 0.07, (ZS + ZN) / 2));
    g.add(box(3.0, 0.06, 12.0, M.path, 0, 0.17, -0.6));                 // 乐楼和献殿之间的甬道
    wallZ(g, -XW, ZS, ZN); wallZ(g, XW, ZS, ZN); wallX(g, -XW + 0.4, XW - 0.4, ZN);
    wallX(g, -XW + 0.4, -6.5, ZS); wallX(g, 6.5, XW - 0.4, ZS);           // 南墙（中间是山门）
    // 中墙：大殿背后，把后院隔开；中间一道拱门、两边各一道小门，门都开着
    const holes = [{ x: 0, w: 2.2, h: 2.9, arch: true }, { x: -11, w: 1.6, h: 2.5 }, { x: 11, w: 1.6, h: 2.5 }];
    const mw = wallWithHoles(2 * XW - 0.8, WH, 0.8, holes, M.brick, T.boxUV); mw.position.set(0, 0, ZM); g.add(mw);
    g.add(box(2 * XW - 1.3, 0.3, 1.3, M.ridgeGrey, 0, WH + 0.15, ZM));
    for (const o of holes) { const dp = doorPair(o.w, Math.min(o.h, 2.5), M.door, 1.35, 0.08); dp.position.set(o.x, 0, ZM - 0.45); dp.rotation.y = Math.PI; g.add(dp); }
  });

  Lay('庙前牌楼与旗杆', '庙门外的街口立着一座三开间、四根柱子的木牌楼，城图上画得清清楚楚。牌楼中间的匾写「福善禍淫」——出自《尚书》「天道福善祸淫」：做好事的得福，做坏事的遭殃，正是城隍爷管的事（匾上的字是示意）。庙门两边各竖一根铁旗杆，庙门口蹲一对石狮。', g => {
    g.add(box(24, 0.12, 13.6, M.plaza, 0, 0.06, 25.2));
    g.add(box(3.0, 0.06, 13.0, M.path, 0, 0.15, 25.5));
    const pf = new THREE.Group(), zp = 29;
    for (const x of [-5.4, -1.9, 1.9, 5.4]) {
      const h = Math.abs(x) < 3 ? 7.0 : 5.6;
      pf.add(cyl(0.26, h, M.column, x, 0, 0));
      for (const s of [-1, 1]) pf.add(box(0.5, 1.4, 0.36, M.stone, x, 0.7, s * 0.45));   // 夹杆石
    }
    for (const [x0, x1, y] of [[-1.9, 1.9, 7.0], [-5.4, -1.9, 5.6], [1.9, 5.4, 5.6]]) {
      const w = x1 - x0, xc = (x0 + x1) / 2;
      pf.add(box(w + 0.3, 0.45, 0.4, M.caihua0, xc, y - 0.9, 0));      // 枋头藏进柱子里，不和柱面打架
      pf.add(box(w + 0.3, 0.3, 0.34, M.caihua1, xc, y - 2.0, 0));
      pf.add(box(w + 0.3, 0.3, 0.9, M.band, xc, y - 0.55, 0));
      pf.add(at(gableRoof({ half: w / 2 + 0.6, w: 1.3, y0: y - 0.35, y1: y + 0.45, axis: 'x', thick: 0.14 }, L.green), xc, 0, 0));
    }
    pf.add(at(plane(1.85, 0.66, L.plaque.fang), 0, 5.51, 0.08));     // 匾挂在上下两道枋之间
    pf.add(at(plane(1.85, 0.66, L.plaque.fang), 0, 5.51, -0.08, Math.PI));
    pf.add(box(1.95, 0.72, 0.1, L.frame, 0, 5.51, 0));
    g.add(at(pf, 0, 0, zp));
    for (const sx of [-1, 1]) {
      g.add(at(lion(L, M), sx * 2.35, 0, ZS + 4.4));
      const fg = new THREE.Group(); fg.add(box(1.2, 0.5, 1.2, M.stone, 0, 0.25, 0));
      fg.add(cyl(0.14, 11, L.iron, 0, 0.5, 0, 10));
      for (const y of [4.5, 8.0]) fg.add(box(0.9, 0.25, 0.9, L.iron, 0, y, 0));   // 旗斗
      g.add(at(fg, sx * 8.5, 0, ZS + 5.0));
    }
  });

  Lay('山门（城隍廟）', '庙门是三开间的门屋，正中一道大门，左右两道小门，门上挂「城隍廟」匾。旧时每逢城隍爷生日、清明、七月十五、十月初一，城里要办庙会，门前挤满了赶会、烧香、看戏的人。', g => {
    const s = new THREE.Group(); const hx = 6.5, hz = 3, b = 0.6, H = 4.0;
    s.add(box(2 * hx + 1.2, b, 2 * hz + 1.6, M.stone, 0, b / 2, 0));
    const doors = [[0, 2.4, 3.0], [-4.3, 1.5, 2.4], [4.3, 1.5, 2.4]];
    for (const [x, w] of doors) for (const sg of [1, -1]) for (let i = 0; i < 2; i++) s.add(box(w + 0.8, b * (2 - i) / 2, 0.4, M.stone, x, b * (2 - i) / 4, sg * (hz + 0.8 + 0.2 + i * 0.4)));
    const fw = wallWithHoles(2 * hx, H, 0.8, doors.map(([x, w, h]) => ({ x, w, h })), M.wall, T.boxUV); fw.position.set(0, b, hz - 0.4); s.add(fw);
    const bw = wallWithHoles(2 * hx, H, 0.8, doors.map(([x, w, h]) => ({ x, w, h })), M.wall, T.boxUV); bw.position.set(0, b, -hz + 0.4); s.add(bw);
    for (const sx of [-1, 1]) s.add(box(0.8, H, 2 * hz - 1.6, M.wall, sx * (hx - 0.4), b + H / 2, 0));
    s.add(box(2 * hx - 1.6, 0.3, 2 * hz - 1.6, M.beamRaw, 0, b + H - 0.15, 0));
    for (const [x, dw, dh] of doors) {
      const dp = doorPair(dw, dh, M.gateDoor, 1.35, 0.12); dp.position.set(x, b, hz - 0.85); s.add(dp);
      for (const sx of [-1, 1]) s.add(box(0.2, dh + 0.2, 0.14, M.beamRaw, x + sx * (dw / 2 + 0.1), b + (dh + 0.2) / 2, hz + 0.07));
      s.add(box(dw + 0.6, 0.22, 0.14, M.beamRaw, x, b + dh + 0.11, hz + 0.07));
    }
    s.add(box(2 * hx + 0.4, 0.45, 2 * hz + 0.4, M.caihua0, 0, b + H + 0.22, 0));
    const yr = b + H + 0.45;
    s.add(gableRoof({ half: hx + 0.5, w: hz + 1.4, y0: yr, y1: yr + 2.2, axis: 'x', thick: 0.2 }, L.green));
    s.add(at(plane(2.1, 0.75, L.plaque.gate), 0, b + 3.6, hz + 0.05));
    g.add(at(s, 0, 0, ZS));
  });

  Lay('乐楼（戏台）', '进了庙门回头看，山门背后就是一座戏台，叫「乐楼」。台口朝北，正对着大殿——戏是演给城隍爷看的，老百姓站在院子里跟着看。台子比地面高出一人来高，东边有台阶上下。', g => {
    const hx = 4.8, hz = 2.6, yb = 1.6, z = 9;
    const s = hall({ hx, hz, bx: 3, bz: 1, base: yb, colH: 3.6, open: true, dg: 0.42, roofM: L.grey }, M, L, M);
    s.add(box(2 * hx + 0.1, 3.6, 0.3, M.wall, 0, yb + 1.8, -hz - 0.05));                        // 后墙（台后）
    for (const sx of [-1, 1]) s.add(box(0.3, 3.6, 1.6, M.wall, sx * (hx + 0.05), yb + 1.8, -hz + 0.75));   // 八字小山墙
    s.add(box(2 * hx - 0.6, 3.0, 0.12, L.curtain, 0, yb + 1.5, -hz + 1.3));                    // 隔开前后台的帐幔（示意）
    for (const sx of [-1, 1]) s.add(box(1.0, 2.1, 0.13, L.robeRed, sx * 2.8, yb + 1.05, -hz + 1.38));   // 上下场门（出将、入相）
    s.add(at(plane(1.9, 0.68, L.plaque.stage), 0, yb + 3.0, hz + 0.18));
    for (let k = 0; k < 6; k++) s.add(box(0.36, yb * (6 - k) / 6, 1.8, M.stone, -(hx + 0.7 + 0.18 + k * 0.36), yb * (6 - k) / 12, 0.9));   // 东侧台阶
    g.add(at(s, 0, 0, z, Math.PI));
  });

  Lay('东西廊房（二十四司）', '前院东西两边各有一排长长的廊房。城隍庙既然是「阴间衙门」，廊房里就照衙门的六房分出各「司」——善恶司、速报司、功过司……民间常说「二十四司」，每司塑一位判官，记着城里每个人的善事和坏事（塑像是示意）。', g => {
    for (const sx of [-1, 1]) {
      const s = hall({ hx: 8, hz: 2.4, bx: 5, bz: 2, base: 0.5, colH: 3.6, r: 0.25, solid: e => e.ang !== 0 || e.i === 0 || e.i === 4, doors: [[2], []], roofM: L.grey }, M, L, M);
      for (let i = 0; i < 5; i++) { const p = person(1.5, i % 2 ? L.robeGreen : L.robeBlack, L.face, L); p.position.set(-6.4 + i * 3.2, 0.5, -1.4); s.add(p); s.add(box(1.4, 0.4, 0.6, L.lacquer, -6.4 + i * 3.2, 0.7, -0.6)); }
      g.add(at(s, sx * 16.3, 0, 1, sx > 0 ? -Math.PI / 2 : Math.PI / 2));
    }
  });

  Lay('香炉', '院子正中一座铁香炉。来烧香的人在这里插上香，再进殿磕头。', g => {
    const s = new THREE.Group();
    s.add(box(1.8, 0.4, 1.8, M.stone, 0, 0.2, 0));
    const pot = new THREE.Mesh(new THREE.CylinderGeometry(0.75, 0.6, 0.9, 16), L.iron); pot.position.y = 0.95; s.add(pot);
    for (let i = 0; i < 3; i++) { const a = i * Math.PI * 2 / 3; s.add(box(0.14, 0.5, 0.14, L.iron, Math.cos(a) * 0.5, 0.45, Math.sin(a) * 0.5)); }
    for (const sx of [-1, 1]) s.add(box(0.12, 0.4, 0.4, L.iron, sx * 0.8, 1.45, 0));
    // 炉顶小亭
    s.add(cyl(0.08, 0.9, L.iron, 0, 1.4, 0, 8));
    const cap = new THREE.Mesh(new THREE.ConeGeometry(0.7, 0.5, 4), L.iron); cap.rotation.y = Math.PI / 4; cap.position.y = 2.5; s.add(cap);
    g.add(at(s, 0, 0, -3.4));
  });

  Lay('月台与献殿', '大殿前接出一座三开间、四面敞开的卷棚小殿，叫「献殿」，是摆供品、行祭礼的地方。新知州到任，头一件事就是来城隍庙祭拜、立誓——阳间的官和阴间的官，一起管这座城。献殿正中吊着一把大算盘，匾上写「不由人算」：人算不如天算，你打的小算盘，城隍爷这里另有一本账。', g => {
    g.add(box(2 * 6.9, PB - 0.15, Z1 - Z0, M.brick, 0, (PB - 0.15) / 2, (Z0 + Z1) / 2));
    g.add(box(2 * 7.0, 0.15, Z1 - Z0 + 0.1, M.stone, 0, PB - 0.075, (Z0 + Z1) / 2 + 0.05));
    for (let k = 0; k < 4; k++) g.add(box(4.0, PB * (4 - k) / 4, 0.36, M.stone, 0, PB * (4 - k) / 8, Z1 + 0.1 + 0.18 + k * 0.36));
    g.add(at(chuidai(4.0, PB, 1.44, M.stone), 0, 0, Z1 + 0.1));
    const sec = at(plane(Z1 - Z0, PB - 0.15, M.section), -0.02, (PB - 0.15) / 2, (Z0 + Z1) / 2, Math.PI / 2); sec.name = 'section'; sec.visible = false; g.add(sec);
    g.add(at(hallOn({ hx: 6, hz: 2.4, bx: 3, bz: 1, colH: 4.0, open: true, juan: true, over: 1.0, rise: 1.4, roofM: L.green }, M, L, M, PB), 0, 0, ZX));
    // 大算盘
    const ab = new THREE.Group(), aw = 2.6, ah = 1.0;
    for (const [w, h, x, y] of [[aw, 0.1, 0, ah / 2], [aw, 0.1, 0, -ah / 2], [0.1, ah, -aw / 2, 0], [0.1, ah, aw / 2, 0], [aw, 0.06, 0, ah * 0.2]]) ab.add(box(w, h, 0.1, L.lacquer, x, y, 0));
    for (let i = 0; i < 13; i++) {
      const x = -aw / 2 + (i + 1) * aw / 14; ab.add(box(0.02, ah, 0.02, M.gold, x, 0, 0));
      for (let k = 0; k < 2; k++) ab.add(box(0.13, 0.09, 0.12, L.bead, x, ah * 0.42 - k * 0.1, 0));
      for (let k = 0; k < 5; k++) ab.add(box(0.13, 0.09, 0.12, L.bead, x, -ah * 0.42 + k * 0.1, 0));
    }
    for (const sx of [-1, 1]) ab.add(box(0.03, 1.0, 0.03, L.iron, sx * 1.0, ah / 2 + 0.5, 0));
    ab.add(at(plane(1.9, 0.68, L.plaque.suan), 0, -ah / 2 - 0.45, 0.02));
    g.add(at(ab, 0, PB + 3.25, ZX + 0.6));
  });

  Lay('城隍殿', '大殿五开间，红柱、彩画、绿琉璃瓦，坐在比院子高出一米多的台基上，是全庙最大的殿。正面三间开门，两根柱子上挂一副城隍庙里最常见的对联：「做個好人心正身安魂夢穩，行些善事天知地鑒鬼神欽」（示意）。檐下挂「城隍殿」匾。', g => {
    g.add(box(2 * (HX + 1.0), PB - 0.15, Z0 - (ZH - HZ - 0.9), M.brick, 0, (PB - 0.15) / 2, (Z0 + ZH - HZ - 0.9) / 2));
    g.add(box(2 * (HX + 1.1), 0.15, Z0 - (ZH - HZ - 1.0), M.stone, 0, PB - 0.075, (Z0 + ZH - HZ - 1.0) / 2));
    const zb = ZH - HZ - 0.9;                                                             // 台基北边
    for (const sx of [-1, 1]) for (let k = 0; k < 4; k++) g.add(box(0.36, PB * (4 - k) / 4, 2.4, M.stone, sx * (HX + 1.1 + 0.18 + k * 0.36), PB * (4 - k) / 8, ZH - 2));   // 东西两侧台阶
    const sec = at(plane(Z0 - zb, PB - 0.15, M.section), -0.02, (PB - 0.15) / 2, (Z0 + zb) / 2, Math.PI / 2); sec.name = 'section'; sec.visible = false; g.add(sec);
    const s = hallOn({ hx: HX, hz: HZ, bx: 5, bz: 3, colH: CH, dg: 0.55, r: 0.3, solid: e => e.ang !== 0 || e.i === 0 || e.i === 4, doors: [[1, 2, 3], []], roofM: L.green, over: 1.5 }, M, L, M, PB);
    s.add(at(plane(2.6, 0.92, L.plaque.hall), 0, CH + 0.25, HZ + 0.85));
    for (const [x, m] of [[1.8, L.cpl.hallR], [-1.8, L.cpl.hallL]]) s.add(at(plane(0.36, 3.2, m), x, 0.2 + 1.85, HZ + 0.32));
    g.add(at(s, 0, 0, ZH));
  });

  Lay('殿里：城隍爷与判官', '殿里正中坐着城隍爷，穿红袍、戴乌纱，就像一位知州坐堂。他管的是城里「看不见的事」：谁做了好事、谁做了坏事，死后都要到他这里过堂。两边站着判官，一个红脸、一个黑脸，手里拿着生死簿和笔。明朝洪武二年给天下城隍封了爵位，州城隍封「侯」；第二年又取消封号，只称「浑源州城隍之神」。（塑像是示意。）', g => {
    const z = ZH - 1.9, y = PB;
    g.add(box(6.4, 0.9, 2.2, M.stone, 0, y + 0.45, z - 0.2));                                  // 神台
    g.add(box(6.0, 0.08, 0.06, M.gold, 0, y + 0.75, z - 0.2 + 1.1 + 0.03));
    const sh = new THREE.Group();
    sh.add(box(3.4, 0.2, 1.6, L.lacquer, 0, 0.1, 0));
    for (const sx of [-1, 1]) sh.add(box(0.2, 3.4, 0.2, L.lacquer, sx * 1.6, 1.7, 0.7));
    sh.add(box(3.6, 0.35, 0.3, L.lacquer, 0, 3.5, 0.7));
    sh.add(box(3.2, 3.3, 0.1, L.lacquer, 0, 1.75, -0.75));
    for (const sx of [-1, 1]) { const c = box(0.9, 2.6, 0.04, L.curtain, sx * 1.15, 2.0, 0.66); c.rotation.y = sx * 0.3; sh.add(c); }
    sh.add(at(seated(2.6, L.robeRed, L.face, L), 0, 0.2, 0.1));
    g.add(at(sh, 0, y + 0.9, z - 0.2));
    for (const [sx, face, robe] of [[-1, L.faceRed, L.robeGreen], [1, L.robeBlack, L.robeBlack]]) {
      const p = person(2.3, robe, face, L); p.position.set(sx * 4.2, y, z + 0.9); p.rotation.y = -sx * 0.35; g.add(p);
      g.add(box(0.5, 0.06, 0.35, L.robeYellow, sx * 4.2 - sx * 0.35, y + 1.45, z + 1.2));      // 生死簿
    }
    g.add(box(3.0, 0.95, 1.0, L.lacquer, 0, y + 0.475, z + 2.4));                               // 供桌
    for (const x of [-1, 0, 1]) g.add(cyl(0.12, 0.3, M.gold, x, y + 0.95, z + 2.4, 10));        // 香炉、烛台
  });

  Lay('后院：寝宫与东西配殿', '穿过大殿后面的门进后院。正北是寝宫，城隍爷和城隍奶奶住在这里——前殿办公、后宅休息，和州衙「前衙后宅」一模一样。东西两边是配殿，常供土地、财神一类的小神（示意）。后院小而安静，平常只有来求子、求平安的妇女进来上香。', g => {
    const s = hall({ hx: 6, hz: 3.2, bx: 3, bz: 2, base: 0.6, colH: 4.0, r: 0.25, dg: 0.42, solid: e => !(e.ang === 0), doors: [[0, 1, 2], []], roofM: L.green }, M, L, M);
    s.add(at(plane(1.9, 0.68, L.plaque.qin), 0, 0.6 + 3.65, 3.2 + 0.4));
    g.add(at(s, 0, 0, -33));
    for (const sx of [-1, 1]) g.add(at(hall({ hx: 3.6, hz: 2.4, bx: 3, bz: 2, base: 0.5, colH: 3.4, r: 0.25, solid: e => !(e.ang === 0 && e.i === 1), doors: [[1], []], roofM: L.grey }, M, L, M), sx * 15.5, 0, -32.5, sx > 0 ? -Math.PI / 2 : Math.PI / 2));
  });

  Lay('寝宫里：城隍爷和城隍奶奶', '寝宫里挂着黄色的帐幔，城隍爷和城隍奶奶并排坐着，按「男左女右」，城隍爷在东、城隍奶奶在西。（塑像是示意。）', g => {
    const y = 0.6, z = -33 - 1.5;
    g.add(box(5.6, 0.6, 1.8, L.lacquer, 0, y + 0.3, z));
    for (const sx of [-1, 1]) g.add(box(0.15, 3.2, 0.15, L.lacquer, sx * 2.7, y + 1.6, z + 0.85));
    g.add(box(5.6, 0.3, 0.15, L.lacquer, 0, y + 3.2, z + 0.85));
    for (const sx of [-1, 1]) { const c = box(1.0, 2.5, 0.04, L.curtain, sx * 2.2, y + 1.9, z + 0.8); c.rotation.y = sx * 0.25; g.add(c); }
    g.add(at(seated(2.0, L.robeRed, L.face, L), 1.0, y + 0.6, z));         // 东：城隍爷
    g.add(at(seated(1.85, L.robeYellow, L.face, L), -1.0, y + 0.6, z));    // 西：城隍奶奶
    g.add(box(2.4, 0.85, 0.8, L.lacquer, 0, y + 0.425, z + 1.8));
  });

  return { layers };
}

export default {
  mats,
  walkStart: [0, 0, 36],              // 步行游览的出发点：牌楼南边的街上
  id: 'chenghuangmiao',
  name: '城隍庙',
  era: '始建年代待考；乾隆州志（1763）城图上有；今已不存',
  rotY: 0,
  cutAxis: 'x',                       // 沿南北中轴线剖开
  build,
  cam: { near: [54, 50, 84], targetY: 0, explode: [80, 86, 110], explodeTargetY: 20 },
  nightLights: { r: 22, h: 9 },
  shadowR: 50,
  footprint: [-22, -40, 22, 34],      // 实际占地（本地坐标 x0, z0, x1, z1），民居和树要让开
};
