// 导出街巷数据库：node export.mjs → dist/街巷数据库.json（复制到 数据/）
import fs from 'fs';
const { STREETS, TERTIARY, LANDMARKS, GATES, TOWERS, POND, BIG_HOUSES, SRC, CONF_TEXT, W } = await import('./src/streetdb.js');
const out = {
  说明: '浑源古城历史街巷数据库（第一版）。坐标：州城全图像素 px，以及换算后的米 m（x 向东、z 向南，原点在图中心，与龟城3D 一致）。证据等级 name=名称，geom=走向位置。',
  证据等级: CONF_TEXT, 来源: SRC,
  街巷: STREETS.map(s => ({ id: s.id, historical_name: s.name, modern_name: s.modern || null, road_class: s.cls, side: s.side || null, width_m_示意: s.width, period: '清代（乾隆城图）—民国，待核', confidence: s.conf, source: (s.src || []).map(k => SRC[k]), note: s.note || '', geometry_px: s.px, geometry_m: s.px.map(p => W(...p).map(v => +v.toFixed(1))) })),
  三级巷_名称有据位置推测: TERTIARY,
  城门: GATES, 地标: LANDMARKS, 钟鼓楼: TOWERS, 水塘: POND, 有名大院: BIG_HOUSES,
};
fs.mkdirSync('dist', { recursive: true }); fs.writeFileSync('dist/街巷数据库.json', JSON.stringify(out, null, 1)); console.log('ok 街巷数据库.json', out.街巷.length, '条');
