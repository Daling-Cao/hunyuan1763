// 把 people/ 里的人物素材（GLB）打包成 dist/models/people-data.js，网页用 <script> 读（双击打开也能用）
// 素材来源：Quaternius「Ultimate Animated Character Pack」，CC0 公共领域。处理：只留网格（动作另存 anim_M / anim_F），压缩。
import fs from 'fs'; import crypto from 'crypto';
const files = {}, h = crypto.createHash('sha1');
for (const f of fs.readdirSync('people').filter(f => f.endsWith('.glb')).sort()) {
  const b = fs.readFileSync('people/' + f); h.update(b); files[f.replace('.glb', '')] = b.toString('base64');
}
fs.mkdirSync('dist/models', { recursive: true });
fs.writeFileSync('dist/models/people-data.js', '/* 人物素材：Quaternius Ultimate Animated Character Pack（CC0），由 pack_people.mjs 生成 */\nwindow.__HUNYUAN_PEOPLE=' + JSON.stringify({ files }) + ';\n');
const ver = h.digest('hex').slice(0, 10);
fs.writeFileSync('dist/people-ver.txt', ver);
console.log('people-data.js', Math.round(fs.statSync('dist/models/people-data.js').size / 1024), 'KB  版本', ver);
