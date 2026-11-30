// =====================================================================
// 浑源古城 · 历史街巷数据库（第一版，2026-11-19）
// 依据：资料/古城街巷与居民分布.md、资料/浑源古街道修复.md；
//       坐标沿用龟城3D（src/city.js）的《州城全图》像素坐标，换算成米后两边能对上。
//
// 证据等级（conf）分两项写：
//   name  名称：confirmed 有据（韩众城整理的州志/老城街巷表） / inferred 推断 / illustrative 艺术补足
//   geom  走向和位置：map 按城图描 / inferred 按排序与地标推断 / illustrative 示意（补足）
// 改街道就改这里，重新打包即可；数据也会导出到 数据/街巷数据库.json
// =====================================================================

// 州城全图（2000×1377 像素）→ 世界坐标（米）。图上方为北（-z）。与 龟城3D 的 city.js 完全一致。
export const MAP = { cx: 1067.5, cy: 667.5, sx: 0.6, sz: 0.78, w: 2000, h: 1377 };
export const W = (px, py) => [(px - MAP.cx) * MAP.sx, (py - MAP.cy) * MAP.sz];

// 城墙外缘八边形（按图描，同龟城3D）
export const OCT_PX = [[735, 165], [1400, 160], [1790, 525], [1790, 810], [1460, 1172], [680, 1172], [345, 860], [345, 470]];

export const SRC = {
  han: '韩众城《浑源古城的历史传承及遗存（四）：古城的街道系统》',
  qianlong: '乾隆《浑源州志》州城全图（1763）',
  shunzhi: '顺治年间知州张崇德开城壕官地（州志，韩众城（七）转引）',
  baike: '百度百科《浑源龟城》',
  infer: '按街巷排序、地标和地形推断',
  art: '艺术补足：史料未载，为了街坊能走通而加',
};

// —— 城门 ——
export const GATES = [
  { id: 'ximen', name: '平川门（西门）', px: [345, 690], note: '原有城门，自古最重要；外有月城、瓮城。今「沙河桥」十字路口东侧。' },
  { id: 'dongmen', name: '望恒门（东门）', px: [1790, 670], note: '原有城门。今永安西街东端（俗称「红绿灯」岗西侧）。' },
  { id: 'nanmen', name: '引翠门（南门）', px: [1065, 1172], note: '明万历二十九年（1601）增辟。今穆岳小学主楼以西、石桥南巷南端。' },
  { id: 'beijige', name: '真武庙（北面不开门）', px: [1075, 165], note: '本应开北门的位置建真武庙（北极阁），今大操场北门附近。' },
];

// —— 地标（与龟城3D 相同的占地范围，像素矩形 [x0,y0,x1,y1]）——
export const LANDMARKS = [
  { id: 'yongansi', name: '永安寺', r: [1245, 295, 1375, 470], kind: 'temple', note: '元代传法正宗殿及壁画，国保。在鼓楼北巷北端。' },
  { id: 'yuanjuesi', name: '圆觉寺（塔）', r: [1140, 440, 1210, 520], kind: 'temple', tower: true, note: '金正隆三年（1158）八角九级密檐砖塔，永安寺西。' },
  { id: 'zhouzhi', name: '州署（州衙）', r: [920, 430, 1080, 650], kind: 'office', note: '大街北侧，坐北朝南、左文右武、前朝后寝；占地约 3.25 万㎡。' },
  { id: 'wenmiao', name: '文庙', r: [635, 440, 750, 570], kind: 'temple', note: '始建于辽，国保，永安西街路北。' },
  { id: 'ruxue', name: '儒学', r: [758, 470, 830, 560], kind: 'office' },
  { id: 'chenghuangmiao', name: '城隍庙', r: [790, 340, 880, 430], kind: 'temple' },
  { id: 'yuhuangge', name: '玉皇阁', r: [1155, 780, 1250, 885], kind: 'temple', tower: true, note: '石桥东南，志书称其为「城中央」。' },
  { id: 'huoshenmiao', name: '火神庙', r: [1515, 850, 1590, 925], kind: 'temple' },
  { id: 'dusi', name: '都司', r: [1245, 965, 1355, 1075], kind: 'office', note: '武职衙署。' },
  { id: 'mashenmiao', name: '马神庙（南马王庙）', r: [730, 890, 805, 970], kind: 'temple', note: '南马庙巷因它得名。' },
  { id: 'cangfang1', name: '仓房', r: [1450, 500, 1500, 540], kind: 'office' },
  { id: 'cangfang2', name: '仓房', r: [1230, 555, 1275, 590], kind: 'office', note: '后仓巷可能因它得名（推断）。' },
  { id: 'guanshu', name: '吏目署', r: [1095, 545, 1170, 600], kind: 'office', note: '司衙门圪洞巷可能指这一带（推断）。' },
];
export const TOWERS = [
  { id: 'zhonglou', name: '钟楼', px: [865, 690], size: 13, h: 16, note: '骑街，东西大街从楼洞穿过。' },
  { id: 'gulou', name: '鼓楼', px: [1280, 690], size: 14, h: 17, note: '始建于金，三层楼阁，高约 17 米；近年在鼓楼北巷原址复建。' },
];
// 全城最低的西北隅长期有水塘（有据），水坑巷、大水坑巷因此得名
export const POND = { name: '西北隅水塘', px: [520, 420], rx: 38, rz: 26, note: '地势东高西低、南高北低，雨水汇于西北隅，长期有水塘。' };

// —— 一级：东西大街（与龟城3D 的 MAIN_ST 相同，只截到两座城门之间）——
const MAIN = { id: 'st_main', name: '东西大街', modern: '永安西街', cls: 'main', width: 10, px: [[345, 690], [420, 690], [560, 700], [700, 690], [865, 690], [1000, 680], [1072, 688], [1140, 695], [1280, 690], [1440, 700], [1600, 685], [1740, 670], [1790, 670]],
  conf: { name: 'confirmed', geom: 'map' }, src: ['qianlong', 'han'], note: '城市主骨架，穿钟楼、鼓楼楼洞直通东西两门，把城分成南北两半；有六座过街牌楼。石桥在大街与石桥巷相交处，是城市中心坐标。' };

// —— 二级巷：直接连大街的南北巷。名称和东→西的顺序有据，每条巷的确切位置按地标推断 ——
const N = (id, name, px, extra = {}) => ({ id, name, cls: 'lane', width: 5, px, conf: { name: 'confirmed', geom: 'inferred' }, src: ['han', 'infer'], side: 'N', ...extra });
const S = (id, name, px, extra = {}) => ({ ...N(id, name, px, extra), side: 'S' });
const LANES = [
  // 北城（东→西）
  N('st_budai', '布袋巷', [[1640, 692], [1648, 600], [1632, 520], [1640, 455]], { note: '「布袋」多指口小肚大、走不通的死胡同，这里做成北头不通（推断）。' }),
  N('st_dashitou', '大石头巷', [[1520, 696], [1514, 590], [1526, 460], [1516, 330]]),
  N('st_qingyongxing', '庆永兴巷', [[1405, 697], [1398, 585], [1410, 430], [1400, 228]], { note: '今有传统民居与街巷保护修缮。' }),
  N('st_gulou_n', '鼓楼北巷', [[1280, 690], [1285, 600], [1300, 478]], { conf: { name: 'confirmed', geom: 'map' }, src: ['han', 'qianlong'], note: '北头到永安寺（今鼓楼在此巷原址复建）。' }),
  N('st_shiqiao_n', '石桥北巷', [[1072, 688], [1088, 600], [1088, 420], [1077, 215]], { width: 6, conf: { name: 'confirmed', geom: 'map' }, src: ['han', 'qianlong'], note: '石桥巷北段：全城南北中轴线，北端到真武庙。' }),
  N('st_zhonglou_n', '钟楼北巷', [[865, 690], [860, 560], [880, 438]], { conf: { name: 'confirmed', geom: 'map' }, src: ['han', 'qianlong'], note: '北头顶到城隍庙，成丁字。' }),
  N('st_shuikeng', '水坑巷', [[600, 700], [592, 580], [565, 470]], { note: '通向西北隅水塘（推断）。' }),
  N('st_ximen_n', '西门北巷', [[440, 693], [446, 580], [470, 470]]),
  // 南城（东→西）
  S('st_nanying', '南营巷', [[1640, 686], [1650, 790], [1632, 930]], { note: '古为驻兵之地，明清武衙门所在；住有张府、薛家大院等大户。' }),
  S('st_hongpailou', '红牌楼巷', [[1445, 700], [1440, 820], [1455, 960], [1450, 1110]]),
  S('st_gulou_s', '鼓楼南巷', [[1280, 690], [1275, 800], [1290, 960]], { conf: { name: 'confirmed', geom: 'map' }, src: ['han', 'qianlong'], note: '南头到都司。' }),
  S('st_shiqiao_s', '石桥南巷', [[1072, 688], [1060, 820], [1075, 950], [1065, 1100], [1065, 1172]], { width: 6, conf: { name: 'confirmed', geom: 'map' }, src: ['han', 'qianlong'], note: '石桥巷南段，全城中轴线，南端到引翠门。' }),
  S('st_zhengfu_s', '政府南巷', [[975, 683], [968, 800], [985, 950], [975, 1110]], { conf: { name: 'inferred', geom: 'inferred' }, note: '在州衙南，两侧多高规格老宅院。「政府」显然是近现代名称，清代叫法待考（另有「衙门南巷」的说法）。' }),
  S('st_zhonglou_s', '钟楼南巷', [[865, 690], [870, 820], [852, 1000], [860, 1110]], { conf: { name: 'confirmed', geom: 'map' }, src: ['han', 'qianlong'] }),
  S('st_dangpu', '当铺巷', [[745, 692], [752, 800], [742, 884]], { note: '巷名说明有当铺（推断）；南头顶到马神庙。' }),
  S('st_shipailou', '石牌楼巷', [[600, 700], [610, 850], [640, 1050]]),
  S('st_ximen_s', '西门南巷', [[455, 692], [450, 800], [466, 930]]),
];

// —— 关厢（城外）——
const OUTER = [
  { id: 'st_shuncheng', name: '顺成街', modern: '西关街', cls: 'market', width: 8, px: [[345, 690], [250, 692], [120, 688], [70, 690]], conf: { name: 'confirmed', geom: 'inferred' }, src: ['shunzhi', 'han'],
    note: '顺治年间知州张崇德令居民在沙河左右盖房经商，西关堡内东西街命名「顺成街」（取「和顺平成」），民国改称西关街。西门正西的商贸主街。' },
  { id: 'st_mushi', name: '木市街', cls: 'market', width: 8, px: [[345, 870], [280, 930], [210, 1000], [130, 1090]], conf: { name: 'confirmed', geom: 'inferred' }, src: ['han'],
    note: '西关堡南面的西南—东北斜街。旧时恒山森林茂盛，在此交易木材得名；也是西门通往应县的大道。清至民国周边聚居一两万乡民，前店后居。' },
  { id: 'st_xiguan_link', name: '西关堡南门道', cls: 'lane', width: 6, px: [[252, 692], [250, 790], [262, 885]], conf: { name: 'illustrative', geom: 'illustrative' }, src: ['art'], note: '把顺成街和木市街连起来，史料未载。' },
  { id: 'st_nanguan', name: '南关街', cls: 'market', width: 7, px: [[1065, 1172], [1062, 1240], [1070, 1330]], conf: { name: 'confirmed', geom: 'inferred' }, src: ['han'], note: '南门外的商住街道。' },
  { id: 'st_dongguan', name: '东关路', cls: 'lane', width: 6, px: [[1790, 670], [1880, 668], [1960, 660]], conf: { name: 'illustrative', geom: 'illustrative' }, src: ['art'] },
];

// —— 三级巷（以东西向为主）：名称有据，具体在哪个街坊是推测，网站上一律注明「位置推测」——
// at：大致在哪（像素），程序把最近的一条东西小巷叫这个名字
export const TERTIARY = [
  { name: '老井圪洞巷', side: 'N', at: [500, 600] },
  { name: '郭家巷', side: 'N', at: [1460, 610], note: '大姓聚居（推断）。' },
  { name: '后仓巷', side: 'N', at: [1300, 540], note: '可能在仓房后头（推断）。' },
  { name: '司衙门圪洞巷', side: 'N', at: [1140, 520], note: '巷名说明附近有衙门（推断）。' },
  { name: '马号门巷', side: 'N', at: [1000, 400], note: '马号：官府养马处，可能在州衙后（推断）。' },
  { name: '二神庙前巷', side: 'N', at: [700, 640] },
  { name: '李家圆巷', side: 'N', at: [1560, 520] },
  { name: '孙家巷', side: 'N', at: [700, 400] },
  { name: '小水坑巷', side: 'N', at: [470, 520] },
  { name: '小南巷', side: 'S', at: [1110, 1060] },
  { name: '小牌楼巷', side: 'S', at: [1500, 780] },
  { name: '栗家巷', side: 'S', at: [1030, 1080], note: '栗家府（栗毓美）所在，在政府南巷与石桥南巷之间的南城（据本地人指认，2026-11-29 改）。' },
  { name: '小井巷', side: 'S', at: [700, 1030] },
  { name: '姚家巷', side: 'S', at: [920, 880], note: '近年有街巷改造。' },
  { name: '唐角巷', side: 'S', at: [520, 800] },
  { name: '南马庙巷', side: 'S', at: [800, 1010], note: '马神庙南（推断）。' },
  { name: '陈家巷', side: 'S', at: [1180, 960], note: '近年有街巷改造。' },
];

// 有名的大院：史料说了在哪条巷的放那儿；麻家大院按游记「文庙附近」；田家大院没查到位置，放在政府南巷一带（随机推测）
export const BIG_HOUSES = [
  { name: '薛家大院（薛国仁）', near: [1680, 800], note: '在南营巷一带，今为废址。位置在巷内哪一段为推测。' },
  { name: '张府', near: [1690, 880], note: '南营巷大户。位置推测。' },
  { name: '栗家府（栗毓美）', near: [995, 1030], exact: true, note: '清道光年间河东河道总督，浑源顶级四合院（主院右首附配院），县保。位置据本地人指认：在政府南巷、石桥南巷之间，田家大院以南（2026-11-29 由东南城改到此处）。' },
  { name: '麻家大院（麻席珍）', near: [690, 610], note: '房屋 73 间，院套院、宅相连，省保，今锦茂草堂博物馆。游记称从文庙往城里走不远即到，具体位置为推测。' },
  { name: '田家大院（田应璜）', near: [1000, 840], note: '县保。没查到在哪条巷，放在州衙南的政府南巷一带，纯属推测。' },
];

// 富户大院区（推定）：史料没有明说富人住哪一片，按三条线索划三处，区里多摆三进大院（三连院）、两进院
// r：半径（米）
export const RICH_QUARTERS = [
  { name: '南营巷一带', px: [1610, 840], r: 105, note: '南营巷明清为武衙门所在，住有张府、薛家大院等大户（有据）。' },
  { name: '州衙南·政府南巷两侧', px: [985, 830], r: 75, note: '政府南巷在州衙南，两侧多高规格老宅院（有据）。' },
  { name: '文庙、儒学一带', px: [640, 615], r: 85, note: '麻家大院在文庙附近（游记）；学宫周边多读书做官人家（推断）。' },
];

export const STREETS = [MAIN, ...LANES, ...OUTER];
export const CONF_TEXT = { confirmed: '有据', map: '按城图描', inferred: '推断', illustrative: '艺术补足' };
export const CONF_COLOR = { map: '#2e8b57', confirmed: '#2e8b57', inferred: '#e08a1e', illustrative: '#8a8a8a' };
