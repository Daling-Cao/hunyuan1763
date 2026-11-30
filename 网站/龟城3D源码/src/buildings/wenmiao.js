import * as THREE from 'three';
import * as T from '../textures.js';
import { eaveRing, gableRoof, dougongBand, surface } from '../roof.js';
import { box, cyl, columnsRect, beamRect, wallsRect, wallWithHoles, doorPair, openBays, archBlock } from '../parts.js';
import { at, plane, canvasTex, FONT, rng, charTex, vPlaqueTex, hall as hall0, chuidai, lion, hangPlaque } from './yongansi.js';

// 浑源州文庙（学宫）—— 西大街路北，坐北朝南，「庙学合一」：前面祭孔，后面办学
// 依据：
//   乾隆《浑源州志》（1763）木刻「学宫图」（本项目 古图/拼合/图04_学宫图.jpg）—— 整体布局照这张图：
//     中轴线从南到北：照壁、大成坊、棂星门、泮池、戟门、圣殿（大成殿，两旁各一座小殿）、明伦堂（两旁小房）、敬一亭（两旁长房）、尊经阁；
//     两侧：东庑、西庑，进德斋（东）、修业斋（西）；东边：魁星楼、文昌阁、乡贤祠、名宦祠、崇圣祠、东宅；西边：西宅。
//   山西文化资源网「浑源文庙」：大成殿面宽五间 27.6 米、进深三间 14.6 米；前檐明间、次间各四扇六抹隔扇，梢间、两山、后檐清水砖墙；
//     后檐砖墙刻「忠、孝、节、义」四个大字；殿前月台长约 13 米、宽约 6 米、高约 1.5 米，月台下有二龙戏珠御路；琉璃瓦件同永安寺基本一致；
//     殿内减柱造，前槽金柱全部减去；尊经阁下层为砖砌窑洞。
//   国保档案（第七批，7-0947-3-174）及博雅旅游网：大成殿单檐庑殿顶，檐下三踩单昂斗栱，前后檐平身科各两攒，梁架六架梁对单步梁。
//   新浪博客「山西大同浑源文庙」：尊经阁二层，下层砖券窑洞三孔、仿木砖雕檐；上层木构面阔三间、进深四椽、单檐硬山顶；大成殿黄、绿琉璃瓦。
//   百度百科「浑源文庙」：主院南北长 140 米、东西宽 80 米；戟门、大成殿、尊经阁和东西庑是明清原物，
//     泮池泮桥、明伦堂、敬一亭等是 2009—2015 年复建；戟门前的照壁、大成坊、棂星门已毁，基址压在西大街下面。
// 估算之处（没有测绘图，照片我也没能逐张核对）：
//   · 除大成殿、月台以外，各建筑的尺寸都是按木刻图的比例和常制估的；主院按 64 × 91 米做（比实际略小，好放进城里这块地）。
//   · 大成殿屋顶：国保档案、百度百科说庑殿顶，个别文章说歇山顶；这里按庑殿顶做。黄瓦绿剪边的具体排法是照永安寺推的。
//   · 木构件的颜色：只知道隔扇门窗是暗红色；柱子、彩画按明清官式估。院墙、照壁用青砖，是估的。
//   · 照壁、大成坊、棂星门、魁星楼、文昌阁、崇圣祠、名宦祠、乡贤祠、东宅、西宅今天都不在了，样子只有木刻图上的轮廓。
//   · 殿内孔子神位：现在殿内是空的；这里按明嘉靖以后文庙通行的做法摆了一座木主（牌位）。
// 本地坐标：+z 朝南（西大街方向），-z 朝北；原点是 city.js 里文庙地块的中心。

const ZH = -10;                        // 大成殿中心
const HX = 12.4, HZ = 6.3;             // 大成殿柱网半宽（面宽 27.6 米、进深 14.6 米是连墙和台明的总尺寸）
const PB = 1.5, CH = 4.6;              // 台基高（同月台）、檐柱高
const DG = 0.75;                       // 斗拱尺度（三踩，比永安寺的五铺作小）
const YO = PB + CH + 1.05;             // 檐口高
const WOX = HX + 2.3, WOZ = HZ + 2.3;  // 出檐
const WIX = WOX - WOZ + 1.2;           // 正脊半长
const YR = YO + 4.3;                   // 正脊高
const XM = 32, ZS = 19, ZN = -72;      // 主院：半宽、南墙（戟门一线）、北墙
const XF = 22, ZF = 39;                // 前院（泮池院）：半宽、南墙（棂星门一线）
const WH = 3.6;                        // 院墙高

const yuluTex = () => canvasTex(256, 512, (g, W, H) => {
  g.fillStyle = '#a9a69c'; g.fillRect(0, 0, W, H);
  const r = rng(71); for (let i = 0; i < 1400; i++) { g.fillStyle = `rgba(${r() < 0.5 ? '60,58,52' : '225,222,212'},${r() * 0.14})`; g.fillRect(r() * W, r() * H, 2 + r() * 5, 2 + r() * 5); }
  g.strokeStyle = '#6f6c64'; g.lineWidth = 7; g.strokeRect(12, 12, W - 24, H - 24);
  g.lineCap = 'round';
  for (const s of [-1, 1]) {            // 两条龙（示意）：身子弯弯曲曲朝中间的宝珠
    g.strokeStyle = '#77736a'; g.lineWidth = 20; g.beginPath(); g.moveTo(W / 2 + s * 70, H - 60);
    g.bezierCurveTo(W / 2 + s * 130, H - 170, W / 2 - s * 40, H - 250, W / 2 + s * 78, H / 2 + 10);
    g.bezierCurveTo(W / 2 + s * 130, H / 2 - 70, W / 2 + s * 20, 150, W / 2 + s * 46, 96); g.stroke();
    g.fillStyle = '#6a665e'; g.beginPath(); g.ellipse(W / 2 + s * 40, 84, 22, 15, s * 0.5, 0, 7); g.fill();
    for (let i = 0; i < 5; i++) { g.beginPath(); g.arc(W / 2 + s * (96 - i * 9), H - 120 - i * 66, 9, 0, 7); g.fill(); }
  }
  g.fillStyle = '#8c887e'; g.beginPath(); g.arc(W / 2, 62, 20, 0, 7); g.fill(); g.strokeStyle = '#66625a'; g.lineWidth = 4; g.stroke();
  for (let i = 0; i < 9; i++) { g.strokeStyle = 'rgba(100,96,88,0.7)'; g.lineWidth = 5; g.beginPath(); g.arc(30 + i * 26, H - 26, 13, Math.PI, 0); g.stroke(); }   // 海水江崖
});
const tabletTex = () => canvasTex(160, 512, (g, W, H) => {
  g.fillStyle = '#8c1d14'; g.fillRect(0, 0, W, H); g.strokeStyle = '#e2b955'; g.lineWidth = 8; g.strokeRect(8, 8, W - 16, H - 16);
  g.fillStyle = '#f0cf6a'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = `bold 50px ${FONT}`;
  [...'至聖先師孔子神位'].forEach((c, i) => g.fillText(c, W / 2, 46 + i * 60));
});
const steleTex = () => canvasTex(256, 512, (g, W, H) => {
  g.fillStyle = '#4b4944'; g.fillRect(0, 0, W, H);
  const r = rng(5); g.fillStyle = 'rgba(205,200,188,0.5)';
  for (let c = 0; c < 9; c++) for (let i = 0; i < 26; i++) if (r() > 0.12) g.fillRect(W - 34 - c * 25, 40 + i * 17, 12, 11);   // 一行行碑文（示意）
});

function mats(M) {
  const std = o => { const m = new THREE.MeshStandardMaterial(o); M._all && M._all.push(m); return m; };
  const K = {};
  const yel = T.tileTexture([226, 150, 50]);
  K.tileY = std({ map: yel.map, bumpMap: yel.bump, bumpScale: 3, roughness: 0.32, metalness: 0.08, side: THREE.DoubleSide });   // 黄琉璃
  K.edgeG = std({ color: '#2f8a57', roughness: 0.3, metalness: 0.05, side: THREE.DoubleSide });                                 // 绿琉璃瓦当、滴水
  K.ridgeG = std({ color: '#2f7d52', roughness: 0.35, metalness: 0.05 });
  K.ridgeY = std({ color: '#d9a03a', roughness: 0.35, metalness: 0.15 });
  K.water = std({ color: '#3f6f66', roughness: 0.1, metalness: 0.25 });
  K.yulu = std({ map: yuluTex(), roughness: 0.85 });
  K.tablet = std({ map: tabletTex(), roughness: 0.5 });
  K.stele = std({ map: steleTex(), roughness: 0.9 });
  K.frame = std({ color: '#9b6a45', roughness: 0.6 });
  K.lion = std({ color: '#5a5754', roughness: 0.95 });
  K.plaque = std({ map: vPlaqueTex('大成殿', '', false), roughness: 0.45 });
  K.pl = {};
  for (const [k, t] of Object.entries({ fang: '大成坊', lingxing: '櫺星門', ji: '戟門', minglun: '明倫堂', jingyi: '敬一亭', zunjing: '尊經閣', wenchang: '文昌閣', kuixing: '魁星樓', chongsheng: '崇聖祠', minghuan: '名宦祠', xiangxian: '鄉賢祠', jinde: '進德', xiuye: '修業' }))
    K.pl[k] = std({ map: T.plaqueTexture(t), roughness: 0.5, side: THREE.DoubleSide });
  K.chars = {};
  for (const c of '忠孝節義') K.chars[c] = std({ map: charTex(c, null), transparent: true, alphaTest: 0.08, roughness: 0.9 });
  for (const m of [K.plaque, K.tablet, ...Object.values(K.pl), ...Object.values(K.chars)]) { m.polygonOffset = true; m.polygonOffsetFactor = -2; m.polygonOffsetUnits = -4; }
  K.water.polygonOffset = true; K.water.polygonOffsetFactor = -5; K.water.polygonOffsetUnits = -6;   // 要排在院内铺地（-3.5）前面，否则斜着看水面会被铺地盖住
  // 大成殿、戟门：红柱、彩画、绿琉璃；实墙是清水青砖
  K.main = { ...M, wall: M.brick };
  // 其余房屋：灰瓦、青砖墙
  K.grey = { ...M, wall: M.brick, tile: M.tileGrey, ridge: M.ridgeGrey, eaveEdge: M.eaveGrey, beast: M.ridgeGrey };
  return K;
}

function build(M, K = mats(M)) {   // K 可以从外面传进来（导出 GLB 时要知道哪个材质叫什么）
  const layers = [];
  const Lay = (name, desc, fn) => { const g = new THREE.Group(); g.name = name; fn(g); layers.push({ group: g, name, desc }); };
  const hall = (o, MM = K.grey) => hall0({ paint: true, doorMat: M.door, ...o }, MM);
  // 横匾挂在一座 hall 的正面额枋上（o 是这座 hall 的参数）
  const sign = (s, mat, o, w = 2.0) => { s.add(at(plane(w, w * 0.35, mat), 0, o.base + o.colH - 0.21, o.hz + 0.17)); return s; };
  // 院墙：从 (x0,z0) 到 (x1,z1)，holes = [{ t: 离起点多远, w, h, arch }] 是真的挖空的门洞
  const wallTo = (g, x0, z0, x1, z1, holes = [], h = WH) => {
    const len = Math.hypot(x1 - x0, z1 - z0), ry = Math.atan2(-(z1 - z0), x1 - x0), cx = (x0 + x1) / 2, cz = (z0 + z1) / 2;
    const w = holes.length ? wallWithHoles(len, h, 0.8, holes.map(o => ({ x: o.t - len / 2, w: o.w ?? 1.8, h: o.h ?? 2.9, arch: o.arch ?? true })), M.brick, T.boxUV) : box(len, h, 0.8, M.brick, 0, h / 2, 0);
    if (holes.length) g.add(at(w, cx, 0, cz, ry)); else { w.position.set(cx, h / 2, cz); w.rotation.y = ry; g.add(w); }
    g.add(at(box(len + 0.4, 0.35, 1.3, M.ridgeGrey), cx, h + 0.17, cz, ry));
  };
  const stele = (h = 2.6) => { const s = new THREE.Group(); s.add(box(1.5, 0.5, 0.9, M.stone, 0, 0.25, 0)); s.add(box(1.05, h, 0.26, K.stele, 0, 0.5 + h / 2, 0)); s.add(box(1.2, 0.45, 0.34, M.stoneDark, 0, 0.5 + h + 0.22, 0)); return s; };

  Lay('院落与院墙', '文庙也叫「学宫」，是祭祀孔子的地方，也是浑源州的官办学校——前面是庙，后面是学，叫「庙学合一」。一条中轴线从南边的照壁一直通到最北的尊经阁，重要的建筑都排在这条线上，左右对称。东边另有一组院子，是魁星楼、文昌阁、几座祠堂和学官住的「东宅」；西边是「西宅」。整体布局照乾隆《浑源州志》（1763）的木刻「学宫图」复原。', g => {
    g.add(box(2 * XM, 0.14, ZS - ZN, M.paving, 0, 0.07, (ZS + ZN) / 2));               // 主院
    g.add(box(2 * XF, 0.14, ZF - ZS, M.paving, 0, 0.07, (ZF + ZS) / 2));               // 泮池院
    g.add(box(30, 0.14, 21, M.paving, 0, 0.07, ZF + 10.5));                           // 门前（大成坊、照壁）
    g.add(box(44, 0.14, 100, M.paving, 54, 0.07, -10));                               // 东院
    g.add(box(30, 0.14, 46, M.paving, -47, 0.07, -20));                               // 西宅
    for (const [za, zb] of [[ZF + 16.5, 33.2], [24.8, 22.6], [15.4, 7.0], [-23, -29.6]]) g.add(box(3.2, 0.06, za - zb, M.path, 0, 0.17, (za + zb) / 2));   // 甬道
    // 主院
    wallTo(g, XM, ZS, XM, ZN, [{ t: ZS - 13 }, { t: ZS + 26 }]);                        // 东墙：通东院的两道小门
    wallTo(g, -XM, ZS, -XM, ZN, [{ t: ZS + 32 }]);                                     // 西墙：通西宅
    wallTo(g, -XM, ZN, XM, ZN);
    for (const sx of [-1, 1]) wallTo(g, sx * 7.3, ZS, sx * XM, ZS, [{ t: 4.7 }]);       // 戟门两旁的掖门
    wallTo(g, -XM, -23.5, XM, -23.5, [{ t: 14.5 }, { t: XM, w: 2.4, h: 3.1 }, { t: 2 * XM - 14.5 }]);   // 大成殿院与明伦堂院之间：中门和两道旁门
    // 泮池院
    for (const sx of [-1, 1]) { wallTo(g, sx * XF, ZS + 0.4, sx * XF, ZF); wallTo(g, sx * 5.85, ZF, sx * XF, ZF); }
    // 东院
    wallTo(g, 76, 40, 76, -60); wallTo(g, XM, -60, 76, -60);
    wallTo(g, XM, 40, 47.2, 40); wallTo(g, 52.8, 40, 76, 40); wallTo(g, XM, 40, XM, ZS);
    wallTo(g, XM, 20, 45.8, 20); wallTo(g, 54.2, 20, 76, 20);
    wallTo(g, XM, -22, 76, -22, [{ t: 14 }]);
    // 西宅
    wallTo(g, -62, 3, -62, -43); wallTo(g, -62, -43, -XM, -43); wallTo(g, -62, 3, -XM, 3, [{ t: 15 }]);
    // 碑：文庙里历代重修碑很多，这里立四通示意
    for (const [x, z] of [[-9, 12], [9, 12], [-12, -27.5], [12, -27.5]]) g.add(at(stele(), x, 0.14, z));
  });

  Lay('照壁', '最南边是一道又长又高的照壁，挡在大门正前方。文庙的照壁有个好听的名字叫「万仞宫墙」，意思是孔子的学问像几丈高的宫墙，不进门就看不到里面的好。木刻图上照壁的屋脊两头有龙形的鸱吻。原物早已不在，基址压在今天的西大街下面。', g => {
    const s = new THREE.Group();
    s.add(box(23, 0.5, 1.8, M.stone, 0, 0.25, 0));
    s.add(box(22, 4.6, 1.2, M.brick, 0, 2.8, 0));
    for (const [w, h, x, y] of [[9, 0.22, 0, 4.2], [9, 0.22, 0, 1.6], [0.22, 2.38, -4.39, 2.9], [0.22, 2.38, 4.39, 2.9]]) s.add(box(w, h, 1.28, M.stone, x, y, 0));   // 方心的石边框（两面各凸出 4 厘米）
    s.add(box(22.4, 0.3, 1.6, M.ridgeGrey, 0, 5.25, 0));
    s.add(gableRoof({ half: 11.2, w: 1.25, y0: 5.42, y1: 6.25, axis: 'x', thick: 0.14 }, M));
    g.add(at(s, 0, 0, ZF + 19));
  });

  Lay('大成坊', '照壁后面是一座木牌坊「大成坊」，三间四柱，上面盖三个小屋顶。明崇祯年间，知州原孕岱自己掏俸禄买地扩建学宫，建了「云路」「大成」「腾蛟起凤」三座牌坊，这是正中的一座。牌坊前蹲一对石狮（示意）。', g => {
    const s = new THREE.Group();
    for (const [x, h] of [[-6.6, 5.4], [-2.6, 6.6], [2.6, 6.6], [6.6, 5.4]]) { s.add(cyl(0.28, h, M.column, x, 0, 0)); s.add(box(1.0, 1.15, 1.7, M.stone, x, 0.575, 0)); }
    for (const y of [4.9, 6.05]) s.add(box(5.2, 0.42, 0.3, y > 5 ? M.caihua1 : M.caihua0, 0, y, 0));
    s.add(box(3.1, 0.73, 0.14, M.wall, 0, 5.475, 0));
    for (const sg of [1, -1]) s.add(at(plane(2.5, 0.68, K.pl.fang), 0, 5.475, sg * 0.11, sg > 0 ? 0 : Math.PI));
    for (const sx of [-1, 1]) for (const y of [4.0, 4.9]) s.add(box(4.0, 0.36, 0.26, y > 4.5 ? M.caihua0 : M.caihua1, sx * 4.6, y, 0));
    s.add(box(6.0, 0.3, 1.0, M.band, 0, 6.55, 0)); s.add(gableRoof({ half: 3.2, w: 1.3, y0: 6.75, y1: 7.6, axis: 'x', thick: 0.14 }, M));
    for (const sx of [-1, 1]) { s.add(box(4.4, 0.26, 0.9, M.band, sx * 4.7, 5.32, 0)); s.add(at(gableRoof({ half: 2.3, w: 1.1, y0: 5.5, y1: 6.15, axis: 'x', thick: 0.12 }, M), sx * 4.7, 0, 0)); }
    for (const sx of [-1, 1]) s.add(at(lion(K, M), sx * 9.2, 0, 2.2));
    g.add(at(s, 0, 0.14, ZF + 9));
  });

  Lay('棂星门', '棂星门是文庙的第一道正门：四根石柱冲天而立，中间三道栅栏门。「棂星」是古人说的天上管文运的星，用它给门起名，是说进了这道门就是读书人的地方。木刻图上三道门都装着竖条的栅栏。原物已毁。', g => {
    const s = new THREE.Group();
    for (const x of [-5.6, -2.0, 2.0, 5.6]) { s.add(box(0.5, 5.3, 0.5, M.stone, x, 0.9 + 2.65, 0)); s.add(box(0.95, 0.24, 0.72, M.stone, x, 5.35, 0)); s.add(box(0.8, 0.9, 1.3, M.stoneDark, x, 0.45, 0)); }
    for (const y of [3.95, 4.75]) s.add(box(3.5, 0.4, 0.36, M.stone, 0, y, 0));
    for (const sx of [-1, 1]) for (const y of [3.5, 4.2]) s.add(box(3.1, 0.34, 0.32, M.stone, sx * 3.8, y, 0));
    for (const sg of [1, -1]) s.add(at(plane(1.75, 0.61, K.pl.lingxing), 0, 4.35, sg * 0.05, sg > 0 ? 0 : Math.PI));
    s.add(box(1.9, 0.44, 0.06, M.stoneDark, 0, 4.35, 0));
    for (const [x, w, h] of [[0, 3.1, 3.4], [-3.8, 2.7, 3.0], [3.8, 2.7, 3.0]]) { const dp = doorPair(w, h, M.window, 1.35, 0.07); dp.position.set(x, 0.03, 0.1); dp.rotation.y = Math.PI; s.add(dp); }   // 栅栏门朝里（北）推开
    g.add(at(s, 0, 0.14, ZF));
  });

  Lay('泮池与泮桥', '棂星门里是一个长圆形的水池，叫「泮池」，池上架一座小石桥。古时候考中秀才，要到文庙来拜孔子，从桥上走过去，叫「入泮」；所以进州学读书也叫「游泮」。现在的泮池和桥是 2009—2015 年照原样复建的。', g => {
    const s = new THREE.Group(), A = 7, R = 3;
    const half = (sx, r0, r1, y0, h) => {
      const sh = new THREE.Shape(); sh.moveTo(sx * 1.5, r1); sh.lineTo(sx * A, r1);
      sh.absarc(sx * A, 0, r1, Math.PI / 2, -Math.PI / 2, sx > 0); sh.lineTo(sx * 1.5, -r1); sh.lineTo(sx * 1.5, -r0); sh.lineTo(sx * A, -r0);
      sh.absarc(sx * A, 0, r0, -Math.PI / 2, Math.PI / 2, sx < 0); sh.lineTo(sx * 1.5, r0); sh.lineTo(sx * 1.5, r1);
      const geo = new THREE.ExtrudeGeometry(sh, { depth: h, bevelEnabled: false, curveSegments: 16 }); geo.rotateX(-Math.PI / 2); geo.translate(0, y0, 0); T.boxUV(geo, 2);
      return new THREE.Mesh(geo, M.stone);
    };
    for (const sx of [-1, 1]) { s.add(half(sx, R, R + 0.42, 0, 0.45)); s.add(half(sx, R + 0.12, R + 0.3, 0.45, 0.62)); s.add(half(sx, R + 0.06, R + 0.36, 1.07, 0.12)); }
    const ws = new THREE.Shape(); ws.moveTo(-A, R); ws.lineTo(A, R); ws.absarc(A, 0, R, Math.PI / 2, -Math.PI / 2, true); ws.lineTo(-A, -R); ws.absarc(-A, 0, R, -Math.PI / 2, Math.PI / 2, true);
    const water = new THREE.Mesh(new THREE.ShapeGeometry(ws, 16), K.water); water.rotation.x = -Math.PI / 2; water.position.y = 0.22; s.add(water);   // 水面比桥的第一段（0.3）低，不和桥面重合
    // 桥：五段，中间高（每段升 0.3 米，能走上去）
    const hs = [0.3, 0.6, 0.86, 0.6, 0.3], seg = 1.6, z0 = -seg * 2;
    hs.forEach((h, i) => { const z = z0 + i * seg; s.add(box(3, h, seg, M.stone, 0, h / 2, z)); for (const sx of [-1, 1]) { s.add(box(0.16, 0.78, seg - 0.04, M.stone, sx * 1.4, h + 0.39, z)); s.add(box(0.24, 1.0, 0.24, M.stone, sx * 1.4, h + 0.5, z - seg / 2 + 0.14)); } });
    for (const sx of [-1, 1]) s.add(box(0.24, 1.0, 0.24, M.stone, sx * 1.4, 0.8, seg * 2.5 - 0.14));
    g.add(at(s, 0, 0.14, 29));
  });

  Lay('戟门', '过了泮桥是戟门，三开间，是明清原物。古时候大官、贵人的门前要排列一种叫「戟」的兵器当仪仗，孔子被尊为「文宣王」，他的庙门前也立戟，所以叫戟门。平常只开旁边的小门（掖门），中间的大门只在祭孔的日子打开。屋顶的瓦色是估的。', g => {
    const o = { hx: 6.6, hz: 3.4, bx: 3, bz: 2, base: 0.75, colH: 4.2, dg: 0.45, r: 0.24, open: true, doors: [[0, 1, 2], [0, 1, 2]], roofM: M };
    const s = hall(o, K.main), dz = [[-4.4, 2.4, 3.0], [0, 3.0, 3.2], [4.4, 2.4, 3.0]];
    s.add(at(wallWithHoles(2 * o.hx, o.colH - 0.5, 0.3, dz.map(([x, w, h]) => ({ x, w, h })), M.wall, T.boxUV), 0, o.base, 0));   // 门装在中柱一线
    for (const [x, w, h] of dz) { const dp = doorPair(w, h, M.gateDoor, 1.35, 0.1); dp.position.set(x, o.base, -0.22); s.add(dp); }
    for (const sx of [-1, 1]) s.add(box(0.3, o.colH - 0.5, 2 * o.hz - 0.5, M.brick, sx * o.hx, o.base + (o.colH - 0.5) / 2, 0));
    sign(s, K.pl.ji, o, 1.9);
    g.add(at(s, 0, 0, ZS));
  });

  Lay('东庑、西庑和两座耳殿', '大成殿院子的东西两边各有一排长长的房子，叫「庑」（wǔ）。里面供的是孔子的学生和历代有名的儒家学者的牌位——他们陪着孔子一起受祭。元朝皇庆初年，州判刘世忠「创建文庙正殿两庑」，就是指大成殿和这两排房。东西庑是明清原物。大殿两旁各有一座小殿，是照木刻图补的，今天已经没有了。', g => {
    for (const sx of [-1, 1]) {
      g.add(at(hall({ hx: 13.5, hz: 3, bx: 9, bz: 1, base: 0.5, colH: 3.6, r: 0.24, solid: e => e.ang !== 0, doors: [[1, 4, 7], []] }), sx * 26.5, 0, -5, -sx * Math.PI / 2));
      g.add(at(hall({ hx: 2.8, hz: 2.6, bx: 3, bz: 1, base: 0.9, colH: 3.4, r: 0.24, solid: e => e.ang !== 0, doors: [[1], []] }), sx * 18.8, 0, ZH));
    }
  });

  const z0 = ZH + HZ + 2.3, z1 = z0 + 6, HY = PB - 0.13;   // 月台南北范围、月台面高
  Lay('月台与御路', '大成殿前面伸出一座月台，长约 13 米、宽约 6 米、高约 1.5 米，祭孔的时候在上面奏乐、跳「佾舞」。月台正面中间斜铺着一块刻着「二龙戏珠」的石板，叫「御路」，人不能踩，要从两边的台阶上下。老话说，只有考中了的学子才有资格从御路上走过。（龙的图样是示意。）', g => {
    g.add(box(13, PB - 0.2, z1 - z0, M.brick, 0, (PB - 0.2) / 2, (z0 + z1) / 2));
    g.add(box(13.2, 0.14, z1 - z0 + 0.2, M.stone, 0, PB - 0.2, (z0 + z1) / 2 + 0.1));
    for (const sx of [-1, 1]) for (let i = 0; i < 5; i++) g.add(box(2.2, HY * (5 - i) / 5, 0.4, M.stone, sx * 2.05, HY * (5 - i) / 10, z1 + 0.3 + i * 0.4));
    const len = Math.hypot(2.0, HY), yl = box(1.8, 0.16, len, K.yulu, 0, HY / 2 - 0.02, z1 + 1.1); yl.rotation.x = Math.atan2(HY, 2.0); g.add(yl);
    g.add(at(chuidai(6.3, HY, 2.0, M.stone), 0, 0, z1 + 0.1));
    const sec = at(plane(z1 - z0, PB - 0.2, M.section), -0.02, (PB - 0.2) / 2, (z0 + z1) / 2, Math.PI / 2); sec.name = 'section'; sec.visible = false; g.add(sec);
  });

  Lay('大成殿台基', '大成殿坐在一米五高的砖石台基上，和月台连成一片。「大成」出自孟子称赞孔子的话「孔子之谓集大成」——把前人的学问都汇集起来了。', g => {
    g.add(box(2 * HX + 3.4, PB - 0.18, 2 * HZ + 4.6, M.brick, 0, (PB - 0.18) / 2, ZH));
    g.add(box(2 * HX + 3.6, 0.18, 2 * HZ + 4.8, M.stone, 0, PB - 0.09, ZH));
    const sec = at(plane(2 * HZ + 4.6, PB, M.section), -0.02, PB / 2, ZH, Math.PI / 2); sec.name = 'section'; sec.visible = false; g.add(sec);
  });

  Lay('柱网（减柱造）', '大成殿面宽五间、进深三间。殿里前排的金柱全都去掉了，只留后排四根——这叫「减柱造」，是金、元时候流行的做法，好让殿里更宽敞。所以这座殿虽然是明代重建的，却还带着金元的老样子。', g => {
    const c = columnsRect(HX, HZ, 5, 3, PB, CH, 0.32, M); c.position.z = ZH; g.add(c);
    for (const x of [-7.44, -2.48, 2.48, 7.44]) g.add(cyl(0.36, CH + 1.5, M.column, x, PB, ZH - HZ / 3));
    const b = beamRect(HX, HZ, 5, 3, PB + CH - 0.5, 0.5, 0.34, M); b.position.z = ZH; g.add(b);
  });

  Lay('门窗、匾额与「忠孝節義」', '正面中间三间各装四扇暗红色的隔扇门，两头的梢间、两侧山墙和后墙都是磨砖对缝的青砖墙。后墙上刻着「忠、孝、節、義」四个大字，和旁边永安寺墙上的大字是同一时期的风格。檐下的竖匾「大成殿」是示意。', g => {
    const w = wallsRect(HX, HZ, 5, 3, PB + 0.1, CH - 0.6, K.main, { solidSides: e => !(e.ang === 0 && e.i >= 1 && e.i <= 3) }); openBays(w, HX, HZ, 5, PB + 0.1, CH - 0.8, M.door, [2], []); w.position.z = ZH; g.add(w);
    const yc = PB + 0.1 + (CH - 0.6) / 2;
    for (const [c, x] of [['忠', -9.92], ['孝', -4.96], ['節', 4.96], ['義', 9.92]]) g.add(at(plane(3.3, 3.3, K.chars[c]), x, yc, ZH - HZ - 0.13, Math.PI));   // 贴在墙外皮前 4 厘米
    g.add(at(hangPlaque(K.plaque, K, M, 0.95, 1.5), 0, PB + CH + 0.1, ZH + HZ + 1.25));
  });

  Lay('孔子神位与供案', '殿里正中供奉孔子。明嘉靖九年（1530）朝廷规定，各地文庙不再塑像，改供写着「至聖先師孔子神位」的木牌位。今天殿里是空的，这里按那时的规矩摆了神龛、牌位和供桌（示意）。', g => {
    const s = new THREE.Group();
    s.add(box(4.2, 0.9, 2.0, M.stone, 0, 0.45, 0));
    s.add(box(3.4, 3.2, 0.2, M.wall, 0, 2.5, -0.7));
    for (const sx of [-1, 1]) s.add(cyl(0.12, 3.2, M.column, sx * 1.6, 0.9, 0.5));
    s.add(box(3.7, 0.4, 1.6, M.band, 0, 4.3, -0.1)); s.add(box(3.9, 0.12, 1.8, M.gold, 0, 4.56, -0.1));
    s.add(box(0.9, 2.2, 0.14, M.column, 0, 2.75, -0.3)); s.add(at(plane(0.74, 2.0, K.tablet), 0, 2.75, -0.19)); s.add(box(1.3, 0.7, 0.5, M.gold, 0, 1.25, -0.3));
    s.add(box(2.6, 0.12, 1.0, M.wood, 0, 1.0, 2.2)); for (const sx of [-1, 1]) for (const sz of [-1, 1]) s.add(box(0.12, 0.94, 0.12, M.wood, sx * 1.2, 0.47, 2.2 + sz * 0.4));
    for (const x of [-0.8, 0, 0.8]) s.add(cyl(x ? 0.1 : 0.2, x ? 0.4 : 0.3, M.gold, x, 1.06, 2.2, 10));
    g.add(at(s, 0, PB, ZH - 3.4));
  });

  Lay('斗拱（三踩单昂）', '柱头上一圈斗拱，做法是「三踩单昂」：只往外挑一层，比永安寺大殿的斗拱小一号。前后檐每两根柱子之间还各加两朵（平身科），转角的斗拱里有两只拱连在一起的「鸳鸯交手拱」。', g => {
    const d = dougongBand({ hx: HX, hz: HZ, perX: 15, perZ: 6, y: PB + CH + 0.2, s: DG }, M); d.position.z = ZH; g.add(d);
    for (const [w2, x, z, ry] of [[2 * HX, 0, HZ, 0], [2 * HX, 0, -HZ, Math.PI], [2 * HZ, HX, 0, Math.PI / 2], [2 * HZ, -HX, 0, -Math.PI / 2]]) g.add(at(plane(w2, 0.55, M.stone), x, PB + CH + 0.5, ZH + z * 0.985, ry));
  });

  const zr = z => { const v = 1 - Math.abs(z) / WOZ; return YO + (YR - YO) * (0.3 * v + 0.7 * v * v); };
  Lay('梁架', '屋顶下面一层层的梁和檩条。大梁是「六架梁对单步梁」：一根长长的六架梁从前檐一直伸到后排金柱，后面再接一根短短的单步梁。梁又粗又直，几百年压下来一点没变形。', g => {
    const yB = PB + CH + 1.0;
    for (const x of [-12.4, -7.44, -2.48, 2.48, 7.44, 12.4]) {
      const xx = Math.sign(x) * Math.min(Math.abs(x), WIX + 2.6);
      g.add(box(0.44, 0.62, 2 * HZ, M.beamRaw, xx, yB, ZH));
      if (Math.abs(x) > WIX) continue;
      g.add(box(0.36, 0.5, 2 * HZ * 0.5, M.beamRaw, xx, zr(HZ * 0.62) - 0.75, ZH));
      g.add(box(0.3, 0.42, 2 * HZ * 0.22, M.beamRaw, xx, zr(HZ * 0.3) - 0.75, ZH));
      for (const z of [-HZ * 0.45, HZ * 0.45]) g.add(box(0.24, zr(HZ * 0.62) - 0.75 - yB, 0.24, M.beamRaw, xx, (zr(HZ * 0.62) - 0.75 + yB) / 2, ZH + z));
      g.add(box(0.22, YR - zr(HZ * 0.3) - 0.2, 0.22, M.beamRaw, xx, (YR + zr(HZ * 0.3) - 0.75) / 2 - 0.2, ZH));
    }
    for (const z of [0, HZ * 0.3, -HZ * 0.3, HZ * 0.62, -HZ * 0.62, HZ, -HZ]) {
      const half = WIX + Math.abs(z) * (WOX - WIX) / WOZ - 1.2;
      const p = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 2 * half, 8), M.beamRaw); p.rotation.z = Math.PI / 2; p.position.set(0, zr(z) - 0.6, ZH + z); g.add(p);
    }
  });

  Lay('庑殿顶（黄绿琉璃）', '屋顶是等级最高的单檐庑殿顶——前后左右四面坡、五条脊。瓦是黄琉璃，檐口镶一圈绿琉璃（叫「剪边」），瓦件和隔壁永安寺的几乎一样。一座州里的文庙用上庑殿顶和黄琉璃，是很高的规格。', g => {
    const Mh = { ...M, tile: K.tileY, eaveEdge: K.edgeG, ridge: K.ridgeG, beast: K.ridgeY };
    const r = eaveRing({ WoX: WOX, WoZ: WOZ, WiX: WIX, WiZ: 0.06, yo: YO, yi: YR, flare: 0.6, lift: 0.65, corner: 0.26, thick: 0.3 }, Mh);
    const P = r.userData.P;
    for (let k = 0; k < 4; k++) r.add(new THREE.Mesh(surface((u, v) => P(k, u, v * 0.13, 0.04), 48, 2, (u, v) => [(-1 + 2 * u) * (k % 2 ? WOZ : WOX) / 2, v * 0.6], true), M.tile));   // 绿剪边
    for (let k = 0; k < 4; k++) {       // 粗垂脊
      const pts = []; for (let i = 0; i <= 18; i++) pts.push(P(k, 1, i / 18, 0.28));
      const cv = new THREE.CatmullRomCurve3(pts);
      r.add(new THREE.Mesh(new THREE.TubeGeometry(cv, 40, 0.26, 8, false), K.ridgeG));
      for (let i = 2; i < 17; i += 2) { const q = cv.getPoint(i / 18); const f = new THREE.Mesh(new THREE.SphereGeometry(0.09, 6, 5), K.ridgeY); f.position.copy(q).add(new THREE.Vector3(0, 0.24, 0)); r.add(f); }
    }
    r.position.z = ZH; g.add(r);
  });

  Lay('正脊与鸱吻', '正脊是绿琉璃的，上面堆着黄色的花饰，两头各有一只张嘴吞脊的龙形鸱吻，正中立一座小宝顶。传说鸱吻是龙的儿子，喜欢东张西望、能喷水，放在屋脊上可以防火。', g => {
    const rg = new THREE.Group();
    rg.add(box(2 * WIX + 1.0, 0.95, 0.56, K.ridgeG, 0, YR + 0.35, 0));
    rg.add(box(2 * WIX + 1.0, 0.16, 0.62, K.ridgeY, 0, YR + 0.9, 0));
    for (let i = 0; i < 22; i++) { const x = -WIX + (i + 0.5) * 2 * WIX / 22; for (const sz of [-1, 1]) { const fl = new THREE.Mesh(new THREE.SphereGeometry(0.12, 8, 6), K.ridgeY); fl.scale.set(1.3, 1, 0.5); fl.position.set(x, YR + 0.3 + (i % 2) * 0.2, sz * 0.29); rg.add(fl); } }
    for (const e of [1, -1]) {
      const cw = new THREE.Group();
      cw.add(box(0.8, 1.6, 0.54, K.ridgeG, 0, 0.8, 0));
      const neck = new THREE.Mesh(new THREE.TorusGeometry(0.62, 0.19, 8, 18, Math.PI * 1.15), K.ridgeY); neck.position.set(0.12, 1.7, 0); neck.rotation.z = -0.3; cw.add(neck);
      const head = new THREE.Mesh(new THREE.SphereGeometry(0.32, 12, 8), K.ridgeY); head.scale.set(1.3, 0.9, 0.8); head.position.set(-0.46, 2.0, 0); cw.add(head);
      at(cw, e * (WIX + 0.5), YR + 0.05, 0, e > 0 ? 0 : Math.PI); rg.add(cw);
    }
    let y = YR + 0.98;
    for (const [rr, h, m] of [[0.55, 0.35, K.ridgeY], [0.36, 0.7, K.ridgeG], [0.48, 0.22, K.ridgeY], [0.2, 0.6, M.gold]]) { const c = new THREE.Mesh(new THREE.CylinderGeometry(rr * 0.85, rr, h, 8), m); c.position.y = y + h / 2; rg.add(c); y += h; }
    rg.position.z = ZH; g.add(rg);
  });

  Lay('明伦堂与进德、修业两斋', '大成殿后面就是学校了。正中的明伦堂是讲堂，学官在这里给生员（秀才）讲课。「明伦」是说读书要先明白做人的道理。东边的「进德斋」、西边的「修业斋」是学生自习的教室，名字出自《易经》的「君子进德修业」。现在的明伦堂是 2009—2015 年复建的。', g => {
    const o = { hx: 9.5, hz: 4.6, bx: 5, bz: 2, base: 0.9, colH: 4.3, dg: 0.5, r: 0.26, solid: e => !(e.ang === 0 && e.i >= 1 && e.i <= 3), doors: [[2], []] };
    const s = sign(hall(o), K.pl.minglun, o, 2.2); s.add(at(chuidai(2 * o.hx / 5 * 0.8, o.base, 0.96, M.stone), 0, 0, o.hz + 0.86)); g.add(at(s, 0, 0, -36));
    for (const sx of [-1, 1]) {
      g.add(at(hall({ hx: 3.4, hz: 3, bx: 3, bz: 1, base: 0.6, colH: 3.4, r: 0.24, solid: e => e.ang !== 0, doors: [[1], []] }), sx * 15.6, 0, -36.6));
      const z = { hx: 7, hz: 2.8, bx: 5, bz: 1, base: 0.5, colH: 3.4, r: 0.24, solid: e => e.ang !== 0, doors: [[2], []] };
      g.add(at(sign(hall(z), sx > 0 ? K.pl.jinde : K.pl.xiuye, z, 1.4), sx * 26.5, 0, -36, -sx * Math.PI / 2));
    }
  });

  Lay('敬一亭', '明嘉靖皇帝写过一篇教训读书人的文章《敬一箴》，下令全国的学校都刻成石碑、盖亭子保护起来，所以各地学宫里都有一座「敬一亭」。木刻图上它是一座带台阶的殿，两旁各连一排长房。亭里的碑是示意。', g => {
    const o = { hx: 6, hz: 4, bx: 3, bz: 2, base: 0.9, colH: 4.2, dg: 0.45, r: 0.24, solid: e => e.ang !== 0, doors: [[1], []] };
    const s = sign(hall(o), K.pl.jingyi, o, 2.0); s.add(at(stele(2.8), 0, o.base, -1.6)); g.add(at(s, 0, 0, -51));
    for (const sx of [-1, 1]) g.add(at(hall({ hx: 6.5, hz: 2.8, bx: 5, bz: 1, base: 0.5, colH: 3.3, r: 0.24, solid: e => e.ang !== 0, doors: [[2], []] }), sx * 16.4, 0, -52));
  });

  Lay('尊经阁', '最北头的尊经阁是学校的图书馆，收藏儒家经书和朝廷颁发的书。它是清代的砖木楼阁：下层是三孔砖砌的窑洞，檐口用砖雕仿出木头的椽子和斗拱；上层才是木结构，三开间、硬山顶。从东边的砖台阶上楼。', g => {
    const s = new THREE.Group(), W2 = 6.5, D2 = 4.0, H = 5.0, AX = [-4.2, 0, 4.2], HT = H + 0.12;
    s.add(at(wallWithHoles(2 * W2, H, 0.8, AX.map(x => ({ x, w: 2.6, h: 3.4, arch: true })), M.brick, T.boxUV), 0, 0, D2 - 0.4));   // 三孔窑洞，门洞是真的挖空的
    s.add(box(2 * W2, H, 0.8, M.brick, 0, H / 2, -D2 + 0.4));
    for (const x of [-W2 + 0.4, -2.1, 2.1, W2 - 0.4]) s.add(box(Math.abs(x) > 3 ? 0.8 : 0.6, 4.2, 2 * D2 - 1.6, M.brick, x, 2.1, 0));
    s.add(box(2 * W2, 0.8, 2 * D2 - 1.6, M.brick, 0, 4.6, 0));
    s.add(box(2 * W2 + 0.3, 0.26, 2 * D2 + 0.3, M.brickDark, 0, 4.55, 0));                              // 仿木砖雕檐（示意：一道挑出的砖檐）
    for (let i = 0; i < 40; i++) s.add(box(0.1, 0.1, 0.14, M.brickDark, -W2 + 0.2 + i * (2 * W2 - 0.4) / 39, 4.36, D2 + 0.1));   // 砖雕椽头
    s.add(box(2 * W2, 0.12, 2 * D2, M.stone, 0, H + 0.06, 0));                                         // 楼面
    const zt = D2 - 1.3;                                                                               // 楼梯口（东南角）北沿
    for (const [w, d, x, z] of [[2 * W2, 0.3, 0, D2 - 0.15], [2 * W2, 0.3, 0, -D2 + 0.15], [0.3, 2 * D2 - 0.6, -W2 + 0.15, 0], [0.3, zt + D2 - 0.3, W2 - 0.15, (zt - D2 + 0.3) / 2]]) s.add(box(w, 0.9, d, M.brick, x, HT + 0.45, z));   // 宇墙
    const o = { hx: 5.2, hz: 2.4, bx: 3, bz: 1, base: 0.15, colH: 3.3, r: 0.24, solid: e => e.ang !== 0, doors: [[1], []] };
    s.add(at(sign(hall(o), K.pl.zunjing, o, 1.9), 0, HT, -0.7));
    // 东侧砖台阶：从北往南上，17 步
    const n = 17, rise = HT / n, run = 0.36;
    for (let i = 0; i < n; i++) s.add(box(1.6, rise * (n - i), run, M.brick, W2 + 0.8, rise * (n - i) / 2, zt - (i + 0.5) * run));
    s.add(box(1.6, HT, 1.3, M.brick, W2 + 0.8, HT / 2, zt + 0.65));
    { const len = Math.hypot(n * run, HT), b = box(0.26, 0.9, len, M.brick, W2 + 1.47, HT / 2 + 0.5, zt - n * run / 2); b.rotation.x = -Math.atan2(HT, n * run); s.add(b); }
    s.add(box(0.26, 0.9, 1.3, M.brick, W2 + 1.47, HT + 0.45, zt + 0.65)); s.add(box(1.6, 0.9, 0.26, M.brick, W2 + 0.8, HT + 0.45, zt + 1.17));
    g.add(at(s, 0, 0.14, -66.5));
  });

  Lay('魁星楼与文昌阁', '东院最南边是魁星楼和文昌阁，一前一后，都盖在砖砌的门洞上，人从楼下穿过去。魁星和文昌帝君是民间传说里管考试、管文运的神，读书人考试前都来拜一拜。知州张述龄修好学宫后，百姓还在文昌阁里给他塑了像。两座楼今天都不在了，样子照木刻图。', g => {
    // 魁星楼
    const k = new THREE.Group();
    k.add(archBlock(2.8, 2.8, 4.2, 1.1, 1.7, M.brick, T.boxUV));
    k.add(box(6.0, 0.15, 6.0, M.stone, 0, 4.275, 0));
    k.add(eaveRing({ Wo: 3.7, Wi: 1.98, yo: 4.55, yi: 5.3, flare: 0.4, lift: 0.4, thick: 0.16 }, K.grey));
    k.add(columnsRect(1.8, 1.8, 1, 1, 4.35, 3.5, 0.16, M));
    k.add(wallsRect(1.8, 1.8, 1, 1, 5.35, 1.9, M));
    k.add(beamRect(1.8, 1.8, 1, 1, 7.45, 0.4, 0.24, M));
    k.add(eaveRing({ Wo: 3.2, Wi: 0.06, yo: 8.05, yi: 10.4, flare: 0.5, lift: 0.55, thick: 0.18 }, K.grey));
    k.add(cyl(0.22, 0.5, M.ridgeGrey, 0, 10.35, 0, 8)); { const b = new THREE.Mesh(new THREE.SphereGeometry(0.3, 12, 8), M.gold); b.position.y = 11.05; k.add(b); }
    k.add(at(plane(1.6, 0.56, K.pl.kuixing), 0, 3.55, 2.84));
    g.add(at(k, 50, 0.14, 40));
    // 文昌阁
    const w = new THREE.Group();
    w.add(archBlock(4.2, 3.2, 5.0, 1.4, 2.0, M.brick, T.boxUV));
    w.add(box(8.6, 0.15, 6.6, M.stone, 0, 5.075, 0));
    for (const [bw, bd, x, z] of [[8.6, 0.3, 0, 3.15], [8.6, 0.3, 0, -3.15], [0.3, 6.0, 4.15, 0], [0.3, 6.0, -4.15, 0]]) w.add(box(bw, 0.8, bd, M.brick, x, 5.55, z));
    const o = { hx: 3.0, hz: 2.0, bx: 3, bz: 1, base: 0.15, colH: 3.0, dg: 0.4, r: 0.24, solid: e => e.ang !== 0 };
    w.add(at(sign(hall(o), K.pl.wenchang, o, 1.5), 0, 5.15, 0));
    g.add(at(w, 50, 0.14, 20));
  });

  Lay('崇圣祠、名宦祠、乡贤祠', '文昌阁东边是一个小院，三座祠堂：北边的崇圣祠供奉孔子的五代祖先；东边的名宦祠纪念在浑源做过好事的官员；南边的乡贤祠纪念浑源本地品德高尚的人。把他们请进学宫，是给读书的后生们做榜样。原物已毁，位置照木刻图。', g => {
    const a = { hx: 4.8, hz: 2.8, bx: 3, bz: 1, base: 0.6, colH: 3.6, dg: 0.4, r: 0.24, solid: e => e.ang !== 0, doors: [[1], []] };
    g.add(at(sign(hall(a), K.pl.chongsheng, a, 1.7), 64, 0, -13));
    const b = { hx: 4, hz: 2.4, bx: 3, bz: 1, base: 0.5, colH: 3.3, r: 0.24, solid: e => e.ang !== 0, doors: [[1], []] };
    g.add(at(sign(hall(b), K.pl.minghuan, b, 1.5), 72.3, 0, -1, -Math.PI / 2));
    g.add(at(sign(hall(b), K.pl.xiangxian, b, 1.5), 64, 0, 12, Math.PI));
  });

  Lay('东宅与西宅（儒学）', '管学校的官员叫「学正」和「训导」，他们就住在学宫两旁的院子里：东边的东宅、西边的西宅。城图上文庙东边标的「儒学」就是这一片。都是普通的青砖灰瓦院落，原物不存，按木刻图上的位置示意。', g => {
    const yard = (cx, cz, wEast) => {
      const n = { hx: 6.2, hz: 2.7, bx: 3, bz: 1, base: 0.5, colH: 3.3, r: 0.24, solid: e => e.ang !== 0, doors: [[1], []] };
      g.add(at(hall(n), cx, 0, cz - 15));
      const s = { hx: 6, hz: 2.5, bx: 3, bz: 1, base: 0.5, colH: 3.1, r: 0.24, solid: e => e.ang !== 0, doors: [[1], []] };
      g.add(at(hall(s), cx - wEast, 0, cz, Math.PI / 2)); g.add(at(hall(s), cx + wEast, 0, cz, -Math.PI / 2));
    };
    yard(56, -40, 15.2); yard(-47, -22, 10.8);
  });

  layers.forEach(l => l.group.traverse(o => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } }));
  return { layers, height: YR + 4 };
}

export default {
  mats,                               // 这座建筑自己的材质（加载 GLB 时按名字换回来）
  walkStart: [0, 0, 53],              // 步行游览的出发点：照壁和大成坊之间
  id: 'wenmiao',
  name: '文庙',
  era: '始建于辽金以前；明成化八年（1472）重建；现存，全国重点文物保护单位',
  rotY: 0,
  cutAxis: 'x',                       // 沿南北中轴线剖开
  build,
  cam: { near: [84, 84, 132], targetY: 0, explode: [118, 128, 160], explodeTargetY: 26 },
  nightLights: { r: 30, h: 10 },
  shadowR: 80,
  footprint: [-63, -73, 77, 60],      // 实际占地（本地坐标 x0, z0, x1, z1），民居和树要让开
  aliases: ['ruxue'],                 // 城图上的「儒学」（学官的东宅）也做在这个模型里
};
