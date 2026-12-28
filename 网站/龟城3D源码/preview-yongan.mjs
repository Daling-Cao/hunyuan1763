// 在导出建筑后运行 node preview-yongan.mjs，生成与网站 models 同级的独立审模页 dist/永安寺.html。
import { build } from 'esbuild';
import fs from 'node:fs';
import { createHash } from 'node:crypto';
const ver = createHash('sha256').update(fs.readFileSync('dist/models/yongansi.glb')).digest('hex').slice(0, 10);
const result = await build({ entryPoints: ['src/yongan-preview.js'], bundle: true, minify: true, write: false });
const script = result.outputFiles[0].text.replaceAll('__VER__', ver).replaceAll('</script>', '<\\/script>');
fs.writeFileSync('dist/永安寺.html', `<!doctype html><html lang="zh-CN"><meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1"><title>浑源志 · 永安寺</title>
<style>
[hidden]{display:none!important}
body{margin:0;overflow:hidden;background:linear-gradient(#a9c0d2,#e6e4dc 80%,#cfc7b8);color:#322a21;font-family:system-ui}
canvas{display:block}
header{position:fixed;left:3vw;top:max(4vh,84px);pointer-events:none}
h1{font:600 clamp(24px,3vw,46px) serif;letter-spacing:.13em;margin:.2em 0}
header span{letter-spacing:.18em;color:#774327;font-size:13px}
nav{position:fixed;bottom:1.5vh;left:50%;transform:translateX(-50%);display:flex;flex-wrap:wrap;width:max-content;max-width:96vw;justify-content:center;gap:4px}
output{position:fixed;top:14px;left:16px;background:#30251edb;color:#fff4dc;padding:8px 13px;border-radius:4px;font-size:13px}
aside{position:fixed;top:14px;right:16px;background:#fffcf2eb;border-radius:6px;font-size:14px}aside span{display:inline-block;text-align:center;min-width:150px}aside button{font-size:22px;padding:4px 14px}
button{border:none;border-radius:4px;padding:9px 9px;background:#fffcf2ed;color:#412d21;cursor:pointer}
button[aria-pressed=true],button:hover{background:#713e29;color:white}
footer{position:fixed;left:16px;top:52px;text-shadow:0 0 4px #fff8;background:#fffcf2b8;padding:3px 7px;border-radius:4px;font-size:11px;color:#4a3c30;}footer a{color:inherit}
@media(max-width:680px){footer{left:8px;right:8px;top:54px;font-size:10px}button{padding:6px 8px;font-size:12px}header{top:84px}h1{font-size:18px}header span{font-size:10px}small{font-size:11px}aside span{min-width:110px;font-size:12px}}
</style><body><header><span>浑源志 · 元延祐二年（1315）</span><h1>永安寺 · 传法正宗之殿</h1><small>正在加载模型…</small></header><nav></nav><output hidden></output><aside hidden><button aria-label="上一段">‹</button><span></span><button aria-label="下一段">›</button></aside>
<footer>实物照片：Patrick20242023，<a href="https://commons.wikimedia.org/wiki/Category:Yong%27an_Temple_(Hunyuan)">维基共享资源</a>，CC BY-SA 4.0，经校正拼接</footer>
<script>${script}</script></body></html>`);
console.log('✓ dist/永安寺.html');
