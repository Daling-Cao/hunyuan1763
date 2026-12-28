// 在导出建筑后运行 node preview-yuanjue.mjs，生成与网站 models 同级的独立审模页。
import {build} from 'esbuild';
import fs from 'node:fs';
import {createHash} from 'node:crypto';
const ver=createHash('sha256').update(fs.readFileSync('dist/models/yuanjuesita.glb')).digest('hex').slice(0,10);
const result=await build({entryPoints:['src/yuanjue-preview.js'],bundle:true,minify:true,write:false});
const script=result.outputFiles[0].text.replaceAll('__VER__',ver).replaceAll('</script>', '<\\/script>');
fs.writeFileSync('dist/圆觉寺塔.html',`<!doctype html><html lang="zh-CN"><meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1"><title>浑源志 · 圆觉寺塔</title>
<style>
body{margin:0;overflow:hidden;background:linear-gradient(#bacbd4,#eae6dc 80%,#d1c9bb);color:#322a21;font-family:system-ui}
header{position:fixed;left:3vw;top:4vh;pointer-events:none}
h1{font:600 clamp(24px,3vw,46px) serif;letter-spacing:.13em;margin:.2em 0}
span{letter-spacing:.18em;color:#774327;font-size:13px}
nav{position:fixed;bottom:1.5vh;left:50%;transform:translateX(-50%);display:flex;flex-wrap:wrap;width:max-content;max-width:96vw;justify-content:center;gap:4px}
output{position:fixed;top:14px;left:16px;background:#30251edb;color:#fff4dc;padding:8px 13px;border-radius:4px;font-size:13px}aside{position:fixed;top:14px;right:16px;background:#fffcf2eb;border-radius:6px}aside span{display:inline-block;text-align:center;min-width:72px}aside button{font-size:22px;padding:4px 14px}button{border:none;border-radius:4px;padding:9px 9px;background:#fffcf2ed;color:#412d21;cursor:pointer}
button[aria-pressed=true],button:hover{background:#713e29;color:white}
@media(max-width:680px){button{padding:7px 10px}header{top:12px}h1{font-size:18px}span{font-size:10px}small{font-size:11px}}
</style><body><header><span>浑源志 · 金代砖塔</span><h1>圆觉寺塔</h1><small>正在加载模型…</small></header><nav></nav><output hidden>塔心室壁画 · 示意复原</output>
<script>${script}</script></body></html>`);

