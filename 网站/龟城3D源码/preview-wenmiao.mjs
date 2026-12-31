import fs from 'node:fs';
import {build} from 'esbuild';
const ver=fs.readFileSync('dist/wenmiao-ver.txt','utf8').trim();
const js=(await build({entryPoints:['src/wenmiao-preview.js'],bundle:true,minify:true,write:false})).outputFiles[0].text.replaceAll('</script>', '<\\/script>');
fs.writeFileSync('dist/文庙.html',`<!doctype html><html lang="zh-CN"><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>浑源州学 · 乾隆二十八年</title>
<style>
*{box-sizing:border-box}body{margin:0;overflow:hidden;background:linear-gradient(#8da9be,#e6e2d5 65%);color:#fff7dd;font:14px/1.6 "Microsoft YaHei",sans-serif}canvas{display:block}
header,nav,aside{position:fixed;z-index:1}header{left:0;top:0;padding:24px 28px 56px;width:100%;background:linear-gradient(#181811aa,transparent);pointer-events:none;text-shadow:0 1px 5px #231909}
h1{font:600 31px SimSun,serif;letter-spacing:.13em;margin:4px 0 8px}small{letter-spacing:.21em;color:#ffe9b1}p{margin:0;max-width:37em}
nav,aside{display:flex;gap:4px;background:#1f241ff0;border:1px solid #fff3;border-radius:6px;padding:5px;max-width:96vw}nav{bottom:15px;left:50%;transform:translateX(-50%);flex-wrap:wrap;width:max-content;max-width:min(96vw,1100px);justify-content:center;max-height:92px;overflow-y:auto;scrollbar-width:thin}aside{right:18px;top:18px}
button,a{font:inherit;font-size:13px;border:0;border-radius:3px;padding:6px 10px;background:transparent;color:inherit;cursor:pointer;text-decoration:none}
button[aria-pressed=true],button:hover,a:hover{background:#e8c78d;color:#292318}
body.night{background:linear-gradient(#101626,#42465a)}
@media(max-width:700px){header{padding:10px 14px 30px}h1{font-size:21px;margin:0 0 2px}p{font-size:12px}aside{top:8px;right:7px;gap:0;padding:2px}header{padding-top:46px}small{display:none}button,a{font-size:12px;padding:5px}nav{bottom:7px;max-height:83px}small{font-size:9px}}
</style><body><header><small>浑源志　/　乾隆二十八年</small><h1>浑源州学</h1><p>正在载入文庙模型…</p></header>
<aside><button id="night">夜景</button><button id="cut">剖切</button><a href="龟城3D.html?b=wenmiao&instant=1">进城</a></aside><nav></nav>
<script src="models/wenmiao-site-loader-${ver}.js"></script><script>${js}</script></body></html>`);

import {notes,sources} from './src/wenmiao-notes.js';
// 普通 HTML 供慢网或不支持 WebGL 的设备使用，和两处 3D 说明牌共用同一组文字。
const illustration={'学宫全院':'全院','泮池':'泮池','戟门':'入泮','大成殿':'大成殿','先师木主':'先师','讲席与书案':'书案'};
function figure(name){
 const key=illustration[name];
 if(!key)return '';
 const path=new URL('../../docs/wenmiao/'+key+'.jpg',import.meta.url);
 if(!fs.existsSync(path))return '';
 return '<figure><img width="1680" height="1060" loading="lazy" alt="'+key+'的三维复原图" src="data:image/jpeg;base64,'+fs.readFileSync(path).toString('base64')+'"><figcaption>三维复原图　·　'+key+'</figcaption></figure>';
}
const refLink=id=>{
 const [title,url]=sources[id];
 return url?'<a target="_blank" rel="noopener noreferrer" href="'+url+'">'+title+'</a>':'<span>'+title+'</span>';
};
const number=i=>String(i+1).padStart(2,'0');
fs.writeFileSync('dist/文庙复原说明.html',`<!doctype html><html lang="zh-CN"><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>文庙复原说明 · 浑源志</title>
<style>
*{box-sizing:border-box}html{scroll-padding-top:72px}body{margin:0;background:#f9f5eb;color:#322a20;font:16px/1.88 "Microsoft YaHei",sans-serif}a{color:#24584d;text-underline-offset:4px}a:hover{color:#9e3923}header{background:#1b332f;color:#f9e3b2;position:sticky;top:0;z-index:1}header div,main{max-width:1080px;padding:0 24px;margin:auto}header div{display:flex;align-items:center;min-height:54px;gap:22px;font-size:14px}header b{margin-right:auto;letter-spacing:3px}header a{color:inherit;text-decoration:none}header a:hover{color:white}h1,h2,h3{font-family:SimSun,serif;line-height:1.42;margin:0}h1{font-size:clamp(32px,5vw,47px);letter-spacing:.08em}h2{font-size:26px;margin:6px 0 15px}h3{font-size:19px;color:#23483f}section{margin:38px 0 30px;border-bottom:1px solid #c9b698;padding-bottom:10px}small{color:#98402a;letter-spacing:2px}main>div{display:grid;grid-template-columns:220px minmax(0,1fr);gap:44px}nav{max-height:calc(100vh - 105px);position:sticky;top:72px;overflow:auto;align-self:start;padding:5px 0 22px;scrollbar-width:thin}nav a{display:block;color:#54452f;text-decoration:none;padding:3px 6px;font-size:14px}nav a:hover,article:target h2{color:#963921}em{font:13px Georgia,serif;color:#994530;letter-spacing:1px;margin-right:12px}article{padding:10px 0 38px;margin-bottom:26px;border-bottom:1px solid #c9b698}p{margin:10px 0}article p b{margin-right:12px;color:#28594b}article p+p b{color:#973823}figure{margin:19px 0 11px}img{width:100%;height:auto;display:block;border-radius:4px}figcaption{font-size:12px;color:#766348;text-align:right}footer{display:flex;flex-wrap:wrap;gap:5px 14px;font-size:13px;color:#79654d;margin:13px 0 15px}.jump{display:inline-block;color:white;background:#29544b;padding:5px 14px;border-radius:4px;text-decoration:none;font-size:14px}.jump:hover{background:#8c3928;color:white}
@media(max-width:750px){main,header div{padding:0 16px}header div{gap:12px;font-size:13px}main>div{display:block}nav{position:static;max-height:none;display:grid;grid-template-columns:1fr 1fr;border-bottom:1px solid #d6c7ae;margin-bottom:24px}nav a{padding:4px 0;font-size:13px}section{margin:22px 0 14px}em{margin-right:6px}h2{font-size:23px}}
</style>
<body><header><div><b>浑源志</b><a href="#目录">地点目录</a><a href="文庙.html">进文庙</a><a href="index.html">回城图</a></div></header>
<main><section><small>乾隆二十八年　·　1763</small><h1>浑源文庙复原说明</h1>
<p>从泮桥走到尊经阁，沿途看一看州志画了什么、今天还留下什么，以及哪些地方只能推测。图中展示的是复原模型。每一处都可以回到三维场景中细看。</p></section>
<div><nav id="目录" aria-label="地点目录">${notes.map((n,i)=>'<a href="#'+n.name+'"><em>'+number(i)+'</em>'+n.name+'</a>').join('')}</nav>
<div>${notes.map((n,i)=>'<article id="'+n.name+'"><small>'+number(i)+'　/　'+n.name+'</small><h2>'+n.question+'</h2>'+figure(n.name)+'<p><b>依据</b>'+n.record+'</p><p><b>推定</b>'+n.inference+'</p><footer>'+n.refs.map(refLink).join('')+'</footer><a class="jump" href="文庙.html#'+n.view+'">在三维场景中查看　↗</a></article>').join('')}</div>
</div></main></body></html>`);
