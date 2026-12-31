import {Vector3} from 'three';
import {notes, sources} from './wenmiao-notes.js';

const byName = new Map(notes.map(n=>[n.name,n]));
// 近景优先标出眼前的实物。室内外共用一篇说明时，另取室内挂点。
const closeups = {
 '入泮':['泮桥','泮池','戟门'], '砖券':['桥下砖券','泮桥'], '泮池':[['泮池',5.81,.61,29.72],'泮桥','桥下砖券','戟门'],
 '大成殿':['大成殿','月台方炉','庭园'], '正脊':['琉璃正脊'],
 '祀典':['先师木主',['四配与十二哲',5.38,3.8,-11.3],'钟磬与祭器'],
 '先师':['先师木主'], '坐像比照':['先师木主'], '东序':['四配与十二哲'],
 '东庑':[['东西两庑',28.39,2.38,-5]], '庭园':['庭园'],
 '明伦堂':['明伦堂'], '讲席':[['讲席与书案',0,2.12,-38.7]],
 '敬一亭':[['敬一亭',.51,2.94,-52.25]], '尊经阁':['尊经阁'],
 '藏书':[['尊经阁',.6,6.83,-68.58]], '东院':['文昌阁','魁星楼','崇圣祠','名宦祠','乡贤祠'],
 '崇圣祠':[['崇圣祠',65,2.81,-14.13]], '学官宅':[['学官宅',56.65,1.77,-55]],
 '檐下':['檐椽与粉墙'], '月台':['月台方炉','大成殿'], '书案':['讲席与书案'],
 '名宦祠':[['名宦祠',73.5,2.69,-.38]], '乡贤祠':[['乡贤祠',63.26,2.65,13.2]],
 '魁星楼':[['魁星楼',50.51,6.1,39.16]], '文昌阁':[['文昌阁',50.51,7.07,19.18]], '雅乐':['钟磬与祭器']
};
const overview=['泮桥','大成殿','明伦堂','尊经阁','崇圣祠','文昌阁','照壁与门坊','学官宅','东西两庑'];
const css=`
.wm-pins{position:fixed;inset:0;pointer-events:none;z-index:1;overflow:hidden}
.wm-pins .wm-pin{position:absolute;left:0;top:0;width:max-content;display:flex;align-items:center;gap:6px;pointer-events:auto;background:#202e29f5;color:#ffedc5;border:1px solid #d5b275;border-radius:4px;padding:5px 9px;margin:0;font:14px/1.5 "Microsoft YaHei",sans-serif;box-shadow:0 2px 6px #0005;cursor:pointer}
.wm-pin::before{content:"";width:6px;height:6px;background:#ecc278;transform:rotate(45deg)}
.wm-pin::after{content:"";position:absolute;left:50%;top:100%;height:17px;width:2px;background:#e6c382;box-shadow:0 1px 3px #312012}
.wm-pins .wm-pin:is(:hover,:focus-visible){color:#fff;background:#863823;outline:2px solid #f7d99a}
.wm-pins [hidden],#wm-index[hidden],#wm-toggle[hidden],.wm-reader [hidden]{display:none!important}
dialog.wm-reader{background:#fcf6e8;color:#35291d;border:1px solid #c9ab7f;border-radius:10px;width:min(560px,94vw);max-width:94vw;max-height:88dvh;box-sizing:border-box;padding:0;box-shadow:0 20px 60px #0005;font:15px/1.8 "Microsoft YaHei",sans-serif;text-align:left;overflow:hidden}
.wm-reader[open]{display:flex;flex-direction:column}
.wm-reader::backdrop{background:#0d14186b}
.wm-reader .wm-head,.wm-reader .wm-foot{display:flex;gap:8px;align-items:center;flex-wrap:wrap;padding:12px 18px;background:#eee3cd}
.wm-reader .wm-head{background:#20332e;color:#ffe8b1}
.wm-reader .wm-head strong{font:600 19px/1.5 SimSun,serif;letter-spacing:2px;margin-right:auto}
.wm-reader button,.wm-reader select,.wm-reader .wm-go{display:inline-block;width:auto;font:14px/1.6 "Microsoft YaHei",sans-serif;padding:6px 11px;border:1px solid #b79767;border-radius:5px;background:#fff9eb;color:#402e1e;cursor:pointer;margin:0;text-decoration:none}
.wm-reader .wm-x{background:transparent;color:inherit;border-color:#857d61}
.wm-reader button:hover,.wm-reader .wm-go:hover{background:#f2d394;color:#392718}
.wm-reader .wm-go{margin-left:auto;background:#873921;color:white}
.wm-reader .wm-scroll{overflow:auto;overscroll-behavior:contain;padding:7px 23px 20px;min-height:0;touch-action:pan-y}
.wm-reader article+article{border-top:1px solid #c9b692;margin-top:24px;padding-top:10px}
.wm-reader h2{color:#7d3928;font:600 23px/1.45 SimSun,serif;letter-spacing:1px;margin:12px 0 6px}
.wm-reader h3{color:#243f36;font:600 17px/1.6 "Microsoft YaHei",sans-serif;margin:0 0 10px}
.wm-reader p{margin:8px 0;font:inherit;color:inherit;max-width:none;text-shadow:none}
.wm-reader p b{color:#315d4e;margin-right:10px}
.wm-reader p+p b{color:#914322}
.wm-reader .wm-refs{display:flex;flex-wrap:wrap;gap:4px 12px;border-top:1px solid #dcc9a7;padding-top:10px;margin-top:14px;font-size:13px;color:#67563e}
.wm-reader .wm-refs a{color:#345b4f;font:inherit;background:transparent;text-decoration:underline;text-underline-offset:3px;padding:0}
.wm-reader .wm-refs a:hover{color:#873921}
@media(max-width:600px){.wm-reader .wm-head,.wm-reader .wm-foot{padding:9px 12px;gap:5px}.wm-reader .wm-scroll{padding:6px 16px 14px}.wm-reader .wm-head strong{font-size:16px}.wm-reader button,.wm-reader select,.wm-reader .wm-go{padding:6px;font-size:13px}.wm-pins .wm-pin{font-size:12px}}
`;
export function makeGuide({camera,go,onOpen}){
 const city=!go;
 const style=document.createElement('style');style.textContent=css;document.head.append(style);
 const overlay=document.createElement('div');overlay.className='wm-pins';
 const dialog=document.createElement('dialog');dialog.className='wm-reader';
 dialog.setAttribute('aria-labelledby','wm-title');
 dialog.innerHTML=`<div class="wm-head"><strong id="wm-title">浑源州学 · 复原说明</strong><button class="wm-x" aria-label="关闭复原说明">关闭 ×</button></div>
 <div class="wm-scroll" tabindex="0"></div>
 <div class="wm-foot"><select aria-label="选择复原地点"></select><button class="wm-all">通读全部</button><button class="wm-go">看此处</button></div>`;
 document.body.append(overlay,dialog);
 const find=s=>dialog.querySelector(s),scroll=find('.wm-scroll'),select=find('select'),jump=find('.wm-go');
 const host=document.querySelector(city?'#cardActs':'aside');
 function action(id,title,click){
  const btn=document.createElement('button');btn.id=id;btn.textContent=title;btn.onclick=click;return btn;
 }
 let visible=!city,enabled=true,current=notes[0],lastView='全院';
 const index=action('wm-index','复原说明',()=>open(city?notes[0]:resolve(closeups[lastView]?.[0]).note));
 const toggle=action('wm-toggle','说明牌',()=>{
   enabled=!enabled;toggle.setAttribute('aria-pressed',String(enabled));toggle.classList.toggle('on',enabled);
   overlay.hidden=!enabled||!visible;
 });
 toggle.setAttribute('aria-pressed','true');toggle.classList.add('on');
 index.hidden=toggle.hidden=city;host.prepend(index,toggle);
 const articles=notes.map(n=>{
   select.add(new Option(n.name,n.name));
   const a=document.createElement('article');
   a.innerHTML='<h2></h2><h3></h3><p><b>依据</b></p><p><b>推定</b></p><div class="wm-refs"></div>';
   a.children[0].textContent=n.name;a.children[1].textContent=n.question;
   a.children[2].append(n.record);a.children[3].append(n.inference);
   for(const ref of n.refs){
     const [text,url]=sources[ref],el=document.createElement(url?'a':'span');
     el.textContent=text;
     if(url){el.href=url;el.target='_blank';el.rel='noopener noreferrer'}
     a.lastChild.append(el);
   }
   scroll.append(a);return a;
 });
 function open(note,all=false){
   current=note;select.value=note.name;
   articles.forEach((a,i)=>a.hidden=!all&&notes[i]!==note);
   find('.wm-all').textContent=all?'只看此处':'通读全部';
   find('.wm-all').onclick=()=>open(current,!all);
   jump.hidden=all;
   if(!dialog.open){onOpen?.(true);dialog.showModal()}
   scroll.scrollTop=0;
 }
 select.onchange=()=>open(byName.get(select.value));
 jump.onclick=()=>{
   dialog.close();
   if(city) location.href='文庙.html#'+encodeURIComponent(current.view);
   else go(current.view);
 };
 find('.wm-x').onclick=()=>dialog.close();
 dialog.addEventListener('close',()=>onOpen?.(false));
 dialog.addEventListener('click',e=>{if(e.target===dialog)dialog.close()});
 dialog.addEventListener('keydown',e=>e.stopPropagation());
 function resolve(key){
   const [name,...at]=Array.isArray(key)?key:[key];
   const note=byName.get(name)||notes[0];return {note,at:at.length?at:note.at};
 }
 const pool=Array.from({length:9},()=>{
   const el=document.createElement('button');el.className='wm-pin';el.hidden=true;
   el.onclick=()=>open(byName.get(el.textContent));overlay.append(el);return el;
 });
 const v=new Vector3(),eye=new Vector3();
 let last=0;
 function update({view,root,active=true,walking=false,suppress=false,cutX}){
   if(city){
     if(!active&&!visible)return;
     if(visible!==active){visible=active;index.hidden=toggle.hidden=!active}
   }else lastView=view;
   overlay.hidden=!visible||!enabled||suppress;
   if(overlay.hidden||dialog.open)return;
   if(city&&performance.now()-last<48)return;
   last=performance.now();
   camera.updateMatrixWorld();
   eye.copy(camera.position);
   if(root)root.worldToLocal(eye);
   let candidates=(closeups[view]||overview).map(resolve);
   if(city||view==='全院'){
     const near=notes.slice(1).map(note=>({note,at:note.at,d:eye.distanceTo(v.fromArray(note.at))}))
       .filter(p=>p.d<(walking?22:52)&&(!p.note.inside||p.d<10)).sort((a,b)=>a.d-b.d);
     candidates=walking?near:near.concat(candidates);
   }
   const placed=[],width=innerWidth,height=innerHeight;
   const top=city?66:width<701?111:135;
   const card=city&&!walking?document.getElementById('card').getBoundingClientRect():null;
   const bottom=city?(walking?height-74:height-16):height-110;
   for(const {note,at} of candidates){
     if(placed.length>=(width<600?3:walking?3:pool.length))break;
     if((cutX!=null&&at[0]>cutX)||placed.some(p=>p.note===note))continue;
     v.fromArray(at);if(root)v.applyMatrix4(root.matrixWorld);v.project(camera);
     if(!Number.isFinite(v.x)||Math.abs(v.z)>1||Math.abs(v.x)>1||Math.abs(v.y)>1)continue;
     const x=Math.round((1+v.x)*width/2);let y=Math.round((1-v.y)*height/2)-48;
     const w=note.name.length*7+21;
     if(x<w||x>width-w||y<top||y>bottom-34)continue;
     if(card&&x+w>card.left&&x-w<card.right&&y>card.top-45)continue;
     const overlap=()=>placed.some(p=>Math.abs(p.y-y)<48&&Math.abs(p.x-x)<p.w+w+9);
     if(overlap()&&view==='泮池'&&note.name==='泮桥')y-=42;
     if(y<top||overlap())continue;
     const el=pool[placed.length];
     if(el.textContent!==note.name){el.textContent=note.name;el.setAttribute('aria-label',note.name+' · 查看复原说明')}
     el.hidden=false;el.style.transform='translate3d('+x+'px,'+y+'px,0) translateX(-50%)';
     placed.push({x,y,w,note});
   }
   for(let i=placed.length;i<pool.length;i++)pool[i].hidden=true;
 }
 return {update,dialog,openIndex:()=>open(notes[0]),readAll:()=>open(notes[0],true)};
}
