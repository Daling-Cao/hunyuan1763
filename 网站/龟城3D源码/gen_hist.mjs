import { HISTORY } from './src/history.js';
import fs from 'fs';
for (const [id, h] of Object.entries(HISTORY)) {
  if (!h.intro || !Array.isArray(h.items) || !h.items.length) throw new Error(`${id} 历史内容不完整`);
  const refs = new Set((h.sources || []).map(s => s.id));
  for (const item of h.items) for (const ref of item.refs || [])
    if (!refs.has(ref)) throw new Error(`${id} 历史事件缺少来源 ${ref}`);
}
fs.mkdirSync('dist', { recursive: true });
fs.writeFileSync('dist/hist.js', '// 由 龟城3D源码/src/history.js 自动生成，请改那边后运行 build.py\nwindow.HUNYUAN_HISTORY = ' + JSON.stringify(HISTORY, null, 1) + ';\n');
console.log(Object.keys(HISTORY).join(','));
