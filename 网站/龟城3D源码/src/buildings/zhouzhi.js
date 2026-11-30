import * as THREE from 'three';
import { civicCompound } from './civicCompound.js';
import { box, cyl } from '../parts.js';
import { dougongBand, eaveRing } from '../roof.js';
import { plaqueTexture } from '../textures.js';

// 依据县政府五进院落说明、郑严2023年实拍和修复施工方记录。
// 现状含修复/复建，模型沿用古城图比例，不将院落尺寸当作实测。
const units=[
 {name:'州署大门',hx:7.4,hz:3,bx:3,z:64,base:.9,h:4.8,through:true},
 {name:'仪门',hx:8.2,hz:3.3,bx:3,z:43,base:.9,h:5,through:true},
 {name:'大堂（牧爱堂）',hx:13,hz:5.2,bx:5,z:20,base:1.05,h:5.3},
 {name:'二堂',hx:10.5,hz:4.5,bx:5,z:-4,base:.9,h:4.6},
 {name:'三堂（内署）',hx:9.4,hz:4,bx:5,z:-26,base:.75,h:4.2},
 {name:'迎宾厅',hx:8.5,hz:3.4,bx:3,z:-44,base:.6,h:3.8},
 {name:'后楼一层',hx:8,hz:5.5,z:-61,h:4.2,noRoof:true},
];
const wings=[];
for(const side of [-1,1]){
 // 主院两侧六房：两排三段，中央空出横向交通。
 for(const [i,z] of [33,21,9].entries())wings.push({name:(side<0?['兵房','刑房','工房']:['吏房','户房','礼房'])[i],hx:4.7,hz:3.1,bx:3,x:side*23,z,rot:side>0?-Math.PI/2:Math.PI/2});
 for(const z of [-13,-35,-57])wings.push({name:'跨院厢房',hx:7,hz:3.1,bx:3,x:side*35,z});
 for(const z of [52,-4,-26,-48,-67])wings.push({name:'跨院横屋',hx:5.2,hz:2.5,bx:3,x:side*34,z});
 // 大门、仪门左右耳房，与中间门厅高低错落。
 for(const z of [64,43])wings.push({name:'门侧耳房',hx:5.5,hz:2.6,bx:3,x:side*16,z,h:3.3});
}
const base=civicCompound({id:'zhouzhi',name:'州治',plaque:'浑源州署',
 evidence:'参考浑源州署现状五进院落及古州治图；现状含近现代修复、复建。',
 court:{half:44,north:-72,south:64},partitions:[],units,wings,tower:{z:-61},
 footprint:[-45,-73,45,70],walkStart:[0,0,74],
 cam:{near:[100,96,145],targetY:0,explode:[140,185,205],explodeTargetY:45}});
const originalMats=base.mats;
const civicCompoundBuild=base.build;
base.mats=M=>{const L=originalMats(M);L.timber.color.set('#70473e');L.plaster.color.set('#858179');L.window.color.set('#70644e');
 L.labels={};for(const text of ['仪门','大堂','二堂','三堂','迎宾厅','后楼','吏房','户房','礼房','兵房','刑房','工房']){const m=new THREE.MeshStandardMaterial({map:plaqueTexture(text),roughness:.85});L.labels[text]=m;M._all.push(m);}return L;};
base.build=(M,L=base.mats(M))=>{
 const result=civicCompoundBuild(M,L);
 const MM={...M,tile:M.tileGrey,ridge:M.ridgeGrey,ridgeGold:M.ridgeGrey,eaveEdge:M.eaveGrey,beast:M.ridgeGrey};
 const layer=(name,desc,fn)=>{const group=new THREE.Group();group.name=name;fn(group);group.traverse(o=>{if(o.isMesh)o.castShadow=o.receiveShadow=true;});result.layers.push({name,desc,group});};
 const sign=(g,text,x,y,z,w=2.4,h=.8)=>{const m=new THREE.Mesh(new THREE.PlaneGeometry(w,h),L.labels[text]);m.position.set(x,y,z);g.add(m);};
 layer('门厅与正堂：廊檐、彩梁及斗栱','按现状照片补充廊柱、柱础、彩梁和斗栱的轮廓；彩画纹样、构件尺寸采用通用示意。',g=>{
  for(const [i,p] of units.entries()){
   if(p.noRoof)continue;const y=p.base+p.h;
   const frame=new THREE.Group();frame.position.z=p.z;
   frame.add(dougongBand({hx:p.hx,hz:p.hz,y:y-.25,perX:p.bx,perZ:2,s:.55},M));
   frame.add(box(p.hx*2,.35,.2,M.caihua0,0,y-.55,p.hz+.16));
   const front=p.hz+1.1;
   for(let k=0;k<=p.bx;k++){const x=-p.hx+2*p.hx*k/p.bx;frame.add(cyl(.24,p.h-.2,L.timber,x,p.base,front));frame.add(cyl(.36,.28,M.stone,x,p.base,front));}
   // 台面和窄前廊只到台基高度，踏步沿原中央入口保留。
   const gap=p.hx/p.bx;for(const side of [-1,1])frame.add(box(p.hx-gap,.16,.6,M.stone,side*(p.hx+gap)/2,p.base-.08,p.hz+1));
   if(i>0)sign(frame,['','仪门','大堂','二堂','三堂','迎宾厅'][i],0,y-.92,p.hz+1.36,2.4,.75);
   // 门钉仅布置在两侧封闭门面，中央开口保持通行。
   if(i<2)for(const side of [-1,1])for(let r=0;r<4;r++)for(let c=0;c<3;c++){const nail=cyl(.045,.07,M.ridgeGrey,0,0,0,8);nail.rotation.x=Math.PI/2;nail.position.set(side*p.hx*.67+(c-1)*.35,p.base+1+r*.4,p.hz+.22);frame.add(nail);}
   g.add(frame);
  }
 });
 layer('六房：檐廊、隔扇与房名','两侧六房参考现状照片与职能说明；具体逐间方位和门窗尺度属示意。',g=>{
  for(const p of wings.filter(w=>['吏房','户房','礼房','兵房','刑房','工房'].includes(w.name))){const t=new THREE.Group();t.position.set(p.x,0,p.z);t.rotation.y=p.rot;for(const side of [-1,1])t.add(box(p.hx-p.hx/3,.16,1.4,M.stone,side*p.hx*2/3,.52,p.hz+1.4));for(const x of [-p.hx,0,p.hx])t.add(cyl(.16,3.1,L.timber,x,.6,p.hz+1.2));sign(t,p.name,0,3.15,p.hz+1.34,1.6,.55);g.add(t);}
 });
 layer('主院：甬道与跨院分界','中轴铺石、跨院分界参考现状关系缩尺表达；通道位置按漫游需要处理。',g=>{
  // 现有统一院坪之上微抬甬道，避免共面闪烁。
  for(const [a,b] of [[48,59],[27,37],[2,13],[-20,-10],[-39,-32],[-54,-49]])g.add(box(4.4,.06,b-a,M.stone,0,.23,(a+b)/2));
  for(const side of [-1,1])for(const [a,b] of [[-70,-60],[-52,-39],[-30,-17],[-9,1],[40,60]]){g.add(box(.5,2.4,b-a,M.brick,side*27.2,1.2,(a+b)/2));g.add(box(.7,.16,b-a+.2,M.ridgeGrey,side*27.2,2.48,(a+b)/2));}
 });
 layer('主院左右亭：台基、四柱与攒尖顶','现状照片可见中轴两侧对称方亭；平面与位置按模型比例示意，名称与细部待考。',g=>{
  for(const x of [-12.5,12.5]){const t=new THREE.Group();t.position.set(x,0,33);t.add(box(6.2,.5,6.2,M.stone,0,.25,0));for(const dx of [-2.2,2.2])for(const z of [-2.2,2.2]){t.add(cyl(.19,3.4,L.timber,dx,.5,z));t.add(cyl(.31,.22,M.stone,dx,.5,z));}for(const z of [-2.2,2.2])t.add(box(3.96,.25,.44,M.caihua0,0,3.8,z));for(const dx of [-2.2,2.2])t.add(box(.44,.25,4.84,M.caihua0,dx,3.8,0));t.add(eaveRing({WoX:3.2,WoZ:3.2,WiX:.15,WiZ:.15,yo:4,yi:6,flare:.25,lift:.35},MM));t.add(cyl(.15,.7,M.ridgeGrey,0,5.95,0));g.add(t);}
 });
 layer('堂内：公案、屏风与陈设','依据现状公堂照片补充公案、座椅、栏杆和屏风的空间关系；未复制未经核实的壁画和原物年代。',g=>{
  for(const p of [units[2],units[3]]){
   const z=p.z-1.8,y=p.base;g.add(box(4.6,.22,1.7,M.wood,0,y+1.3,z));for(const x of [-1.9,1.9])for(const dz of [-.6,.6])g.add(box(.18,1.2,.18,M.wood,x,y+.6,z+dz));
   g.add(box(.16,2.8,1.3,M.wood,-1,y+1.4,z-1.5));g.add(box(.16,2.8,1.3,M.wood,1,y+1.4,z-1.5));g.add(box(2.1,1.5,.18,M.wood,0,y+2,z-2));g.add(box(2.1,.2,1.4,M.wood,0,y+.9,z-1.4));
   g.add(box(6.7,3.5,.22,M.window,0,y+1.75,p.z-p.hz+.3));
   for(const side of [-1,1]){g.add(box(.24,.14,5.5,M.wood,side*4,y+1.03,p.z));g.add(box(.24,.12,5.5,M.wood,side*4,y+.18,p.z));for(let k=0;k<7;k++)g.add(box(.1,1.1,.1,M.wood,side*4,y+.55,p.z-2.5+k*.8));}
  }
 });
 return result;
};
base.era='州署现状与古图综合参考；含修复复建，非测绘复原';
export default base;
