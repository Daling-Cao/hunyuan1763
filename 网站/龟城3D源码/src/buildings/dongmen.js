import { buildGate } from './gate.js';

// 东门 · 望恒门
// 依据：乾隆《浑源州志》卷二「城池」——万历二年（1574）包砖，城高四丈、基厚三丈五尺、顶厚二丈；
//       东门额题「望恒」，楼额「拱护神京」；外有瓮城，乾隆图上瓮城有门楼、开门与城门正对。
//       （门额、楼额据韩众城《浑源古城的历史传承及遗存》所引万历、乾隆州志）
// 城楼形制（三开间、重檐歇山、灰筒瓦）参照州志图「二层楼阁」的画法与晋北明代城楼通行做法，属合理推测。
const TW = 13;
export default {
  walkStart: [0, 0, 62],              // 步行游览的出发点（本地坐标）
  id: 'dongmen',
  name: '望恒门',
  era: '明万历二年（1574）包砖；1945 年拆城，按州志复原',
  rotY: Math.PI / 2,               // 本地 +z 朝东（城外）
  build: M => buildGate(M, {
    TW, gateName: '望恒', nameNote: '出东门就能遥望北岳恒山。',
    plaque: M.plaqueWH, towerPlaque: M.plaqueGHSJ,
    towerText: '二层坐在金柱上，比一层小一圈，四面隔扇窗，朝城外挂着楼匾「拱护神京」。守城时这里是指挥和瞭望的地方。',
  }),
  cam: { near: [66, 32, 50], targetY: 10, explode: [110, 60, 95], explodeTargetY: 28 },
  nightLights: { r: 42, h: 16 },
  wallGap: TW,                      // 城墙在这里留出的缺口半长（让给城台）
  parapetGap: TW + 4,               // 城墙内侧宇墙的开口半长（马道平台从这里上墙）
  outerGap: TW + 4.5,               // 城墙外侧垛口的开口半长（瓮城墙头从这里接上主城墙）
};
