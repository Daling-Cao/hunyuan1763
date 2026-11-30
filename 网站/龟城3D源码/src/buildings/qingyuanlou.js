import * as THREE from 'three';
import * as T from '../textures.js';
import {box,wallWithHoles,doorPair} from '../parts.js';
import {gableRoof} from '../roof.js';
import {at,plane} from './yongansi.js';

// 照片：资料/晴远楼/01—05.jpg；立面、山墙与砖雕特写。
// 政府方案确认砖木结构、永安西街南侧、原院落已改毁。
// 12×4.2米及层高是照片比例估计，不是测绘；内部楼板与楼梯仅供游览推定。
function mats(M){
  const tex=T.brickTexture([151,132,105]);
  const L={brick:new THREE.MeshStandardMaterial({map:tex.map,bumpMap:tex.bump,bumpScale:.12,roughness:1}),
    carved:new THREE.MeshStandardMaterial({color:'#a68d68',roughness:1}),
    recess:new THREE.MeshStandardMaterial({color:'#514a3c',roughness:1}),
    wood:new THREE.MeshStandardMaterial({color:'#564638',roughness:.95})};
  function inscription(text,vertical=false){
    const c=document.createElement('canvas');c.width=vertical?160:700;c.height=vertical?1200:150;const g=c.getContext('2d');
    g.fillStyle='#a68d68';g.fillRect(0,0,c.width,c.height);g.fillStyle='#65543d';g.textAlign='center';g.textBaseline='middle';
    g.font='bold '+(vertical?104:110)+'px KaiTi,STKaiti,SimSun,serif';g.shadowColor='#d4b990';g.shadowOffsetX=2;g.shadowOffsetY=2;
    [...text].forEach((ch,i)=>g.fillText(ch,vertical?80:100+i*250,vertical?75+i*116:80));
    const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;
    return new THREE.MeshStandardMaterial({map:t,bumpMap:t,bumpScale:.035,roughness:1});
  }
  L.title=inscription('晴遠樓');L.right=inscription('曉風吹開一天雲霧',true);L.left=inscription('夜月照澈萬里江山',true);
  M._all?.push(...Object.values(L));return L;
}
function build(M,L=mats(M)){
  const layers=[];const layer=(name,desc,fn)=>{const group=new THREE.Group();group.name=name;fn(group);layers.push({group,name,desc});};
  const grey={...M,tile:M.tileGrey,ridge:M.ridgeGrey,ridgeGold:M.ridgeGrey,eaveEdge:M.eaveGrey,gable:L.brick,bofeng:M.ridgeGrey};
  const front=2.1;
  function tube(g,pts,r,mat=L.carved){g.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map(p=>new THREE.Vector3(...p))),32,r,6,false),mat));}
  function sphere(g,x,y,z,sx,sy,sz,mat=L.carved){const m=new THREE.Mesh(new THREE.SphereGeometry(1,14,10),mat);m.position.set(x,y,z);m.scale.set(sx,sy,sz);g.add(m);}
  layer('石台基与门前踏步','楼体尺度、台基高度按照片估计；原文无可靠测绘尺寸。',g=>{
    g.add(box(12.6,.45,5,M.stone,0,.225,0));
    g.add(box(2.7,.3,.4,M.stone,0,.15,2.74));g.add(box(2.9,.15,.4,M.stone,0,.075,3.18));
  });
  layer('底层砖墙与门洞','保留底层中央入口；被封堵和缺失的门面作整修示意，不将残损照片直接当作初建原貌。',g=>{
    g.add(at(wallWithHoles(12,3.08,.42,[{x:0,w:2.4,h:2.65}],L.brick,T.boxUV),0,.45,front));
    g.add(box(12,3.08,.42,L.brick,0,1.99,-front));
    for(const s of [-1,1])g.add(box(.42,6.28,4.0,L.brick,s*6,3.59,0));
    g.add(at(doorPair(2.3,2.55,L.wood,1.36),0,.45,front-.1));
  });
  layer('上层拱券立面','两侧拱券序列依照片；外侧盲拱、内侧开口以现存立面线索表达，细部比例待实测。',g=>{
    const holes=[-4.9,-3.55,3.55,4.9].map(x=>({x,w:1.05,h:2.15,arch:true}));
    g.add(box(12,.55,.42,L.brick,0,3.805,front));
    g.add(at(wallWithHoles(12,2.65,.42,holes,L.brick,T.boxUV),0,4.08,front));
    g.add(box(12,3.2,.42,L.brick,0,5.13,-front));
    for(const x of [-4.9,4.9])g.add(box(1.04,2.15,.15,L.brick,x,5.13,1.7));
    for(const x of [-3.55,3.55]){
      g.add(box(.95,1.62,.1,L.wood,x,4.94,1.93));
      for(const dx of [-.26,0,.26])g.add(box(.045,1.62,.05,M.beamRaw,x+dx,4.94,2.015));
    }
    for(const x of [-4.9,-3.55,3.55,4.9]){
      const pts=[];for(let i=0;i<=20;i++){const a=Math.PI-i*Math.PI/20;pts.push([x+Math.cos(a)*.6,5.705+Math.sin(a)*.6,2.37]);}
      tube(g,pts,.055);for(const s of [-1,1])g.add(box(.1,1.6,.12,L.carved,x+s*.6,4.9,2.37));
    }
  });
  layer('挑檐砖作与檐下垂饰','依据照片的层叠砖檐与短垂饰，逐件表达而非单一平面贴图。',g=>{
    for(const s of [-1,1]){
      for(let k=0;k<3;k++)g.add(box(11.5+k*.08,.13,.25+k*.1,L.carved,0,6.74+k*.15,s*2.26));
      for(let i=0;i<30;i++)g.add(box(.22,.24,.18,L.carved,-5.8+i*.4,6.47,s*2.35));
    }
    g.add(box(4.1,.15,.45,L.carved,0,3.66,2.4));
    for(let i=0;i<11;i++)g.add(box(.18,.3,.22,L.carved,-1.8+i*.36,3.45,2.45));
  });
  layer('起伏砖砌山墙','依据两侧照片保留高起曲线山墙；曲线控制点为照片拟合，非实测。',g=>{
    const sh=new THREE.Shape();sh.moveTo(-2.7,6.73);sh.lineTo(-2.7,7.07);sh.bezierCurveTo(-1.7,7.08,-1.2,7.45,-.55,7.87);sh.quadraticCurveTo(0,8.25,.55,7.87);sh.bezierCurveTo(1.2,7.45,1.7,7.08,2.7,7.07);sh.lineTo(2.7,6.73);sh.closePath();
    for(const s of [-1,1]){
      const m=new THREE.Mesh(new THREE.ExtrudeGeometry(sh,{depth:.4,bevelEnabled:false,curveSegments:32}),L.brick);m.rotation.y=s*Math.PI/2;m.position.x=s*5.94;g.add(m);
      const profile=[];for(let i=0;i<=40;i++){const z=-2.7+i*5.4/40;const y=7.07+1.0*Math.exp(-Math.pow(z/1.12,2));profile.push([s*6.38,y,z]);}
      for(const dy of [0,.14,.28])tube(g,profile.map(([x,y,z])=>[x,y+dy,z]),.055,M.ridgeGrey);
    }
  });
  layer('灰瓦屋面与瓦当','内收屋面以灰瓦覆盖，山墙较高；没有添加寺庙式重檐或金色吻兽。',g=>{
    const r=gableRoof({half:5.52,w:2.4,y0:6.94,y1:7.85,axis:'x',thick:.16},grey);
    r.children.splice(-2,2);g.add(r);
    for(const s of [-1,1])for(let i=0;i<35;i++){
      const m=new THREE.Mesh(new THREE.CylinderGeometry(.065,.065,.22,8),M.ridgeGrey);m.rotation.x=Math.PI/2;m.position.set(-5.75+i*.338,7.18,s*2.38);g.add(m);
    }
  });
  layer('山墙圆形砖雕','照片可见侧墙圆形砖雕；以同心圈、花心和放射纹作几何转译，细纹不声称逐刀一致。',g=>{
    for(const s of [-1,1]){
      for(const r of [.68,.78,.87]){const m=new THREE.Mesh(new THREE.TorusGeometry(r,.035,8,64),L.carved);m.rotation.y=Math.PI/2;m.position.set(s*6.27,4.95,0);g.add(m);}
      for(let i=0;i<12;i++){const a=i*Math.PI/6;const m=new THREE.Mesh(new THREE.SphereGeometry(.12,8,6),L.carved);m.scale.set(.32,1,1.8);m.position.set(s*6.27,4.95+Math.sin(a)*.43,Math.cos(a)*.43);g.add(m);}
    }
  });
  layer('楼名与砖雕楹联','楼名和楹联依照片辨读；“澈”字暂按照片形态处理，文字仍需现场复核。',g=>{
    for(const [x,w,h,y,mat] of [[0,3.4,.48,6.28,L.title],[-2.24,.43,2.8,5.25,L.left],[2.24,.43,2.8,5.25,L.right]]){
      g.add(box(w+.18,h+.18,.16,L.carved,x,y,2.42));g.add(at(plane(w,h,mat),x,y,2.56));
      for(const side of [-1,1])g.add(box(.065,h+.25,.22,L.carved,x+side*(w/2+.14),y,2.48));
    }
  });
  layer('献宝砖雕框与卷草边饰','框架、珠边、卷草依据近照构图转译，尺寸与细节为近似表达。',g=>{
    g.add(box(3.7,2.04,.12,L.carved,0,4.94,2.42));
    for(const s of [-1,1]){
      g.add(box(4,.12,.23,L.carved,0,4.94+s*1.13,2.52));g.add(box(.12,2.12,.23,L.carved,s*1.95,4.94,2.52));
      for(let i=0;i<30;i++)sphere(g,-1.84+i*.127,4.94+s*1.02,2.59,.045,.045,.04);
      for(let i=0;i<15;i++)sphere(g,s*1.86,4.04+i*.126,2.59,.045,.045,.04);
    }
  });
  layer('回回献宝浮雕（几何转译）','依正面特写保留两人分立、共同托宝盘的构图；人物衣纹、面容和宝物为简化雕塑，不是扫描模型。',g=>{
    for(const s of [-1,1]){
      sphere(g,s*1.02,5.38,2.57,.23,.28,.11);sphere(g,s*1.04,5.64,2.57,.27,.11,.12);
      sphere(g,s*1.13,4.84,2.58,.45,.42,.13);sphere(g,s*1.21,4.45,2.61,.43,.27,.12);
      g.add(box(.47,.17,.22,L.carved,s*.83,4.18,2.62));
      tube(g,[[s*1.13,5.15,2.66],[s*.82,5.06,2.72],[s*.5,5.08,2.71]],.09);
      for(let i=0;i<4;i++)tube(g,[[s*1.5,5.03-i*.12,2.73],[s*1.17,4.83-i*.08,2.76],[s*.89,4.73-i*.09,2.75]],.017);
      sphere(g,s*1.04,5.39,2.7,.055,.025,.025);tube(g,[[s*.95,5.24,2.7],[s*1.04,5.17,2.72],[s*1.16,5.24,2.7]],.022);
    }
    g.add(box(1.1,.15,.25,L.carved,0,4.92,2.61));g.add(box(1.62,.12,.3,L.carved,0,5.15,2.64));
    for(let i=0;i<11;i++){const a=i*.9;sphere(g,Math.sin(a)*.46,5.28+(i%3)*.08,2.63,.13,.075,.075);}
  });
  layer('门罩透雕与卷草雀替','2018年正面近照可见门罩透雕与卷草构图；以穿孔板、卷曲线和对称轮廓转译，细纹仍非实测。',g=>{
    const sh=new THREE.Shape();sh.moveTo(-1.82,0);sh.lineTo(1.82,0);sh.lineTo(1.7,-.38);sh.quadraticCurveTo(1.2,-.12,.85,-.55);sh.quadraticCurveTo(.5,-.7,.35,-.34);sh.quadraticCurveTo(0,-.7,-.35,-.34);sh.quadraticCurveTo(-.5,-.7,-.85,-.55);sh.quadraticCurveTo(-1.2,-.12,-1.7,-.38);sh.closePath();
    for(const x of [-1.1,0,1.1]){const h=new THREE.Path();h.absellipse(x,-.21,.19,.12,0,Math.PI*2,true,0);sh.holes.push(h);}
    const m=new THREE.Mesh(new THREE.ExtrudeGeometry(sh,{depth:.1,bevelEnabled:false,curveSegments:18}),L.carved);m.position.set(0,3.98,2.64);g.add(m);
    for(const s of [-1,1])tube(g,[[s*1.45,3.9,2.79],[s*1.1,3.82,2.82],[s*.85,3.59,2.8],[s*.5,3.72,2.8]],.035);
  });
  layer('上层楼板与梁架（内部推定）','内部缺少完整实测照片；采用可游览的木楼板与楼梯洞口，不作为原始结构结论。',g=>{
    for(const [w,d,x,z] of [[6.8,3.8,2.6,0],[1,3.8,-5.5,0],[4.2,.5,-2.9,-1.65],[4.2,2.1,-2.9,.85]])g.add(box(w,.15,d,M.wood,x,3.475,z));
    for(const x of [-5.2,-.4,4.8])g.add(box(.22,.3,3.7,M.beamRaw,x,3.2,0));
  });
  layer('室内木梯（游览推定）','仅为展示上下层而设置的直跑木梯，实际楼梯位置与做法尚未确认。',g=>{
    for(let i=0;i<19;i++){const h=(i+1)*3.1/19;g.add(box(.22,h,1.05,M.beamRaw,-.95-i*.22,.45+h/2,-.8));}
  });
  return {layers};
}
export default {id:'qingyuanlou',name:'晴远楼',mats,build,era:'清末线索 · 现存楼体照片拟合',rotY:Math.PI,
  cutAxis:'x',footprint:[-6.8,-3.2,6.8,3.8],walkStart:[0,0,6],
  cam:{near:[16,11,-22],targetY:4.1,explode:[25,51,-37],explodeTargetY:20},shadowR:24,nightLights:{r:8,h:6}};
