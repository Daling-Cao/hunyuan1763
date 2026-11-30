import * as THREE from 'three';
import { box, cyl, wallWithHoles } from './parts.js';
import {shopStyle,shopRoof,shopPorch,shopDetails} from './shopDetails.js';
import { W, MAIN_ST } from './city.js';
import { plaqueTexture, boxUV } from './textures.js';
import { shopGoods } from './shopInterior.js';

// 城内沿街商铺与衙前摊位；全部店址、尺寸、陈设为推定。
export function buildCommerce(scene,M,avoid=[],doors=null,streetShops=[]){
  const root=new THREE.Group();root.name='城内市井（场景推定）';const p=W(200,1010);root.position.set(p.x,0,p.y);
  const cloth=new THREE.MeshStandardMaterial({color:'#b48656',roughness:1,side:THREE.DoubleSide});
  M._all.push(cloth);
  const solids=[];
  const signs=new Map();
  function sign(g,title,x,y,z,w=5){
    if(!signs.has(title)){const mat=new THREE.MeshStandardMaterial({map:plaqueTexture(title),roughness:.8});M._all.push(mat);signs.set(title,mat);}
    const m=new THREE.Mesh(new THREE.PlaneGeometry(w,1.1),signs.get(title));m.position.set(x,y,z);m.name=title+'招牌';m.userData.shopSign=true;g.add(m);
  }
  function house(title,x,z,seed){
    const g=new THREE.Group(),style=shopStyle(M,title,seed),upper=style.inn;
    const hx=upper?9.6:6.8+(seed%4)*.9,hz=6.3,h=style.height*1.15,base=.45;
    g.add(box(hx*2+.5,base,hz*2+.5,M.stone,0,base/2,0));
    // 空心的铺子：四面墙，正面挖门洞，能走进去（2026-11 起）
    const T=.3;
    g.add(box(hx*2,h,T,style.wall,0,h/2+base,-hz+T/2));
    for(const sx of [-1,1])g.add(box(T,h,hz*2,style.wall,sx*(hx-T/2),h/2+base,0));
    shopRoof(g,M,style,hx+.1,hz,h+base+.16);
    const doorX=(seed%3-1)*.8;
    const front=wallWithHoles(hx*2,h,T,[{x:doorX,w:2.5,h:3}],style.wall,boxUV);front.position.set(0,base,hz-T/2);g.add(front);
    if(doors)doors.add(g,doorX,base,hz-T/2,2.5,3,{kind:title});
    shopGoods(g,M,{kind:title,hx:hx-T,hz:hz-T,h,base,seed,sc:[.68,.9,.68]});
    for(const side of [-1,1]){
      const xx=side*hx*.6,w=style.windowW*1.25,wy=style.food?2.4:2.2;
      g.add(box(w,1.8,.14,M.window,xx,base+wy,hz+.22));
      for(const yy of [-.95,.95])g.add(box(w+.2,.12,.18,style.wood,xx,base+wy+yy,hz+.35));
      for(let k=-1;k<=1;k++)g.add(box(.08,1.8,.16,style.wood,xx+k*w/3,base+wy,hz+.34));
    }
    shopPorch(g,M,style,{hx,hz,base});
    shopDetails(g,M,style,{kind:title,seed,hx,hz,h,base,upper,furnitureScale:.68/.9});
    if(!upper){const depth=style.porch==='cloth'?3.2:style.porch==='tile'?2.6:0;sign(g,title,style.signX,depth?3.45:h-.3,hz+(depth?depth+.5:.7),4);}
    if(upper){
      // 城内客店有独立挑檐入口，和低矮饭铺、作坊形成不同街面轮廓。
      for(const xx of [-2.5,2.5])g.add(cyl(.18,3.8,style.wood,xx,base,hz+4));
      g.add(box(5.7,.16,1.8,style.tile,0,base+3.85,hz+4));
      sign(g,'客店',0,base+3.15,hz+5.1,2.8);
    }
    g.position.set(x,0,z);root.add(g);return g;
  }
  // 城内沿街小铺：2026-11-19 起房子由 minju.js 摆（民居样板的铺面房型），这里只收它们的位置，给掌柜、介绍卡用
  const interiors=[];const reservations=[];
  const overlaps=(a,b,gap=0)=>a[0]<b[2]+gap&&a[2]>b[0]-gap&&a[1]<b[3]+gap&&a[3]>b[1]-gap;
  for(const sh of streetShops){const xs=sh.fp.map(p=>p[0]),zs=sh.fp.map(p=>p[1]);interiors.push({title:sh.title,px:sh.px,py:sh.py,rect:[Math.min(...xs),Math.min(...zs),Math.max(...xs),Math.max(...zs)],vendor:sh.vendor,group:null});}
  const stalls=[];
  for(const x of [930,970,1010,1045]){
    const q=W(x,663),r=[q.x-3.4,q.y-3,q.x+3.4,q.y+3];
    if(avoid.some(a=>overlaps(r,a,1.5))||reservations.some(a=>overlaps(r,a,1.5)))continue;
    const g=new THREE.Group();g.name='州衙前摊位（推定）';
    for(const a of [-2.6,2.6])g.add(cyl(.1,2.7,M.beamRaw,a,.2,-1.8));
    g.add(box(6,.12,4,cloth,0,3,0));g.add(box(5,.22,2,M.wood,0,1.4,0));
    for(const a of [-2,2])g.add(box(.18,1,.18,M.beamRaw,a,.8,0));
    for(const a of [-1.5,0,1.5])g.add(cyl(.45,.4,M.wood,a,1.55,0));
    g.position.set(q.x-p.x,0,q.y-p.y);root.add(g);solids.push(r);reservations.push(r);stalls.push({px:x,py:663,rect:r});
  }
  root.traverse(o=>{if(o.isMesh){o.castShadow=true;o.receiveShadow=true;}});scene.add(root);
  const c=W(1175,700);
  return {root,solids,interiors,stalls,reservations,center:new THREE.Vector3(p.x,0,p.y),cityCenter:new THREE.Vector3(c.x,0,c.y)};
}
