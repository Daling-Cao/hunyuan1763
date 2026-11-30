import * as THREE from 'three';
import {box,cyl} from './parts.js';
import {surface} from './roof.js';

// 普通铺面的场景设计：经营设施、配色和尺度均为推定，不指认历史原店。
// 一组共享材质和低细分屋面供两条商业街复用，避免变化增多后拖慢加载。
const cache=new WeakMap();
export function shopStyle(M,kind,seed=0){
  if(!cache.has(M)){
    const make=(base,color)=>{const m=base.clone();m.color.set(color);M._all.push(m);return m;};
    cache.set(M,{
      walls:['#a49a83','#c4b79e','#8a8980','#baac92','#8b8174'].map(c=>make(M.brick,c)),
      wood:['#62513f','#754f3b','#48423a','#8d6f4b'].map(c=>make(M.wood,c)),
      cloth:['#ae8760','#74806c','#536773','#aa6250','#c1ad7e'].map(c=>{const m=new THREE.MeshStandardMaterial({color:c,roughness:1,side:THREE.DoubleSide});M._all.push(m);return m;}),
      sack:make(M.stone,'#c6af77'),iron:make(M.brickDark,'#464746'),
      roofs:['#6b6f6d','#85817a','#5c6263'].map(c=>make(M.tileGrey,c)),
      sackGeometry:new THREE.SphereGeometry(1,8,6),
    });
  }
  const bank=cache.get(M),food=/食|面/.test(kind),inn=kind==='客店',work=/铁|木/.test(kind);
  const n=Math.abs(seed|0)+Math.floor(Math.abs(seed|0)/5)*7;
  return {bank,wall:bank.walls[(n+(food?1:0))%5],wood:bank.wood[n%4],cloth:bank.cloth[(n+(kind==='布铺'?2:0))%5],
    tile:bank.roofs[n%3],food,inn,work,
    axis:work&&n%2===0?'z':'x',porch:inn?'tile':food?'cloth':n%3===0?'tile':n%3===1?'cloth':'open',
    height:inn?7.6+(n%3)*.55:work?3.7+(n%2)*.3:3.9+(n%5)*.25,
    signX:inn?0:(n%3-1)*1.5,windowW:food?3.6:work?2.1:2.7+(n%2)*.5};
}

export function shopRoof(g,M,style,hx,hz,y){
  const axis=style.axis,half=axis==='x'?hx:hz,w=(axis==='x'?hz:hx)+.65,rise=Math.min(w*.43,3.5);
  const put=(a,b,c)=>axis==='x'?new THREE.Vector3(a,c,b):new THREE.Vector3(b,c,a);
  const profile=v=>y+rise*(.3*v+.7*v*v);
  const roof=new THREE.Group();roof.name=axis==='x'?'横向灰瓦屋顶':'临街山墙屋顶';
  for(const side of [-1,1]){
    const fn=(u,v)=>put((u*2-1)*(half+.25),side*w*(1-v),profile(v));
    roof.add(new THREE.Mesh(surface(fn,2,5,(u,v)=>[u*half,v*w],(axis==='x')===(side>0)),style.tile));
    roof.add(new THREE.Mesh(surface((u,v)=>{const p=fn(u,v);p.y-=.12;return p;},2,5,(u,v)=>[u*half,v*w],(axis==='x')!==(side>0)),M.rafter));
    const eave=box(axis==='x'?half*2+.5:.16,.16,axis==='x'?.16:half*2+.5,M.eaveGrey);
    eave.position.copy(put(0,side*w,y-.04));roof.add(eave);
  }
  const shape=new THREE.Shape();shape.moveTo(-w,y-.15);
  for(let k=0;k<=5;k++)shape.lineTo(-w*(1-k/5),profile(k/5)-.13);
  for(let k=4;k>=0;k--)shape.lineTo(w*(1-k/5),profile(k/5)-.13);
  shape.closePath();const endGeo=new THREE.ShapeGeometry(shape);
  for(const end of [-1,1]){
    const m=new THREE.Mesh(endGeo,style.wall);m.rotation.y=axis==='x'?(end>0?Math.PI/2:-Math.PI/2):(end>0?0:Math.PI);
    m.position[axis]=end*(half+.08);roof.add(m);
  }
  roof.add(box(axis==='x'?half*2+.6:.23,.23,axis==='x'?.23:half*2+.6,M.ridgeGrey,0,y+rise,0));
  g.add(roof);
}

export function shopPorch(g,M,s,{hx,hz,base=.18}){
  const depth=s.porch==='tile'?2.6:s.porch==='cloth'?3.2:0;
  if(!depth)return;
  const w=s.food?hx*1.5:s.inn?hx*1.95:hx*1.35,y=s.inn?3.5:3.8;
  const shade=box(w,.12,depth,s.porch==='tile'?s.tile:s.cloth,0,y,hz+depth*.5+.25);shade.rotation.x=.1;g.add(shade);
  for(const side of [-1,1])g.add(cyl(.11,y-base-.15,s.wood,side*(w/2-.2),base,hz+depth-.1));
  g.add(box(w,.15,.16,s.wood,0,y-.24,hz+depth-.1));
  if(s.porch==='cloth'){
    // 短垂边形成布棚轮廓，不增加透明贴图。
    g.add(box(w,.28,.06,s.cloth,0,y-.48,hz+depth+.13));
  }
}

export function shopDetails(g,M,s,{kind,seed,hx,hz,h,base=.18,upper=false,furnitureScale=1}){
  const props=new THREE.Group();props.name='店前货物与家具';props.scale.y=furnitureScale;g.add(props);
  const x=hx*.57,z=hz+1.55,B=s.bank;
  const crate=(xx,zz,w=1.4)=>{props.add(box(w,.9,1.2,s.wood,xx,base+.45,zz));for(const yy of [.2,.65])props.add(box(w+.2,.07,1.4,M.beamRaw,xx,base+yy,zz));};
  const barrel=(xx,zz)=>{props.add(cyl(.48,1.05,s.wood,xx,base,zz,10));for(const yy of [.13,.85])props.add(cyl(.51,.07,B.iron,xx,base+yy,zz,10));};
  const benchTable=(xx,zz)=>{
    props.add(box(2.5,.13,1.6,s.wood,xx,base+1.1,zz));
    for(const dx of [-.95,.95])for(const dz of [-.5,.5])props.add(box(.12,1,.12,s.wood,xx+dx,base+.5,zz+dz));
    for(const side of [-1,1]){props.add(box(2.4,.18,.4,M.beamRaw,xx,base+.48,zz+side*1.12));for(const dx of [-.9,.9])props.add(box(.13,.38,.3,M.beamRaw,xx+dx,base+.2,zz+side*1.12));}
    props.add(cyl(.16,.09,M.stone,xx,base+1.18,zz,10));
  };
  if(s.food){
    benchTable(-x,z);
    // 砖砌灶、锅与短烟道布置在另一边，不占店门。
    props.add(box(1.7,1.35,1.5,M.brickDark,x,base+.675,z));
    props.add(cyl(.64,.16,B.iron,x,base+1.35,z,12));
    props.add(box(.5,2.2,.5,M.brick,x+.55,base+2,z-.4));
    if(kind==='茶食铺')props.add(box(2.5,.2,1.2,s.wood,x,base+1.6,z+.3));
  }else if(kind==='布铺'){
    props.add(box(hx*.95,.16,1.3,s.wood,-x,base+1.1,z));
    for(let k=0;k<3;k++){
      const mat=B.cloth[(seed+k)%B.cloth.length];
      props.add(box(.85,2.1,.08,mat,x+(k-1)*1.05,base+2.1,hz+.45));
      const bolt=cyl(.22,.95,mat,0,0,0,8);bolt.rotation.z=Math.PI/2;bolt.position.set(-x+(k-1)*1.1,base+1.4,z);props.add(bolt);
    }
  }else if(/粮/.test(kind)){
    for(let k=0;k<5;k++){
      const sack=new THREE.Mesh(B.sackGeometry,B.sack);sack.scale.set(.45,.64,.4);sack.position.set(-x+(k%3-1)*.9,base+.64+(k>2?.65:0),z+(k>2?-.25:.15));props.add(sack);
    }
    props.add(box(2.5,.75,1.3,s.wood,x,base+.375,z));props.add(box(2.3,.08,1.1,B.sack,x,base+.8,z));
  }else if(/酒|油盐/.test(kind)){
    for(const dz of [-.5,.6])barrel(-x,z+dz);barrel(x,z-.3);
    const pole=box(.1,2,.1,s.wood,x,base+2.6,hz+.95);props.add(pole);props.add(box(1.8,.1,.1,s.wood,x-.75,base+3.4,hz+.95));
  }else if(kind==='铁器铺'){
    props.add(box(.7,.8,.7,s.wood,-x,base+.4,z));props.add(box(1.4,.25,.65,B.iron,-x,base+.92,z));
    props.add(box(2.4,.7,1.4,M.brickDark,x,base+.35,z));props.add(box(1.4,.12,.9,B.iron,x,base+.76,z));
    for(let k=0;k<3;k++)props.add(box(.06,1.1,.12,B.iron,x+(k-1)*.35,base+1.6,hz+.95));
  }else if(kind==='木作铺'){
    for(let k=0;k<4;k++)props.add(box(3.4,.18,.42,s.wood,-x,base+.18+k*.22,z));
    props.add(box(2.6,.15,1.4,M.beamRaw,x,base+1,z));for(const dx of [-1,1])props.add(box(.15,.85,1.1,M.beamRaw,x+dx,base+.45,z));
    const wheel=new THREE.Mesh(new THREE.TorusGeometry(.65,.065,6,14),s.wood);wheel.position.set(-x,base+.72,hz+.3);props.add(wheel);
  }else if(kind==='鞋铺'){
    for(const yy of [1,1.7])props.add(box(3.2,.14,.8,s.wood,-x,base+yy,z));
    for(let k=0;k<5;k++)props.add(box(.35,.16,.6,B.iron,-x-1.25+k*.6,base+1.85,z));crate(x,z);
  }else if(!upper){
    for(const yy of [.6,1.5])props.add(box(3.2,.14,1,s.wood,-x,base+yy,z));
    for(let k=0;k<3;k++)props.add(cyl(.2,.4,M.brickDark,-x-1+k,base+1.6,z,8));crate(x,z);crate(x-1.6,z,1.1);
  }
  if(upper){
    const y=base+3.95,w=hx*1.55;
    g.add(box(w,.17,1.3,s.wood,0,y,hz+.85));
    g.add(box(w,.12,.14,s.wood,0,y+1.05,hz+1.43));
    for(let k=0;k<=6;k++)g.add(box(.09,.94,.09,s.wood,-w/2+k*w/6,y+.52,hz+1.43));
    // 客房格扇与挑灯使客店从街面即可辨认，楼上仍只表达外观。
    for(const xx of [-hx*.48,0,hx*.48]){g.add(box(1.35,1.8,.12,M.window,xx,y+1.15,hz+.26));g.add(box(1.55,.12,.18,s.wood,xx,y+2.13,hz+.35));}
    for(const xx of [-hx*.8,hx*.8]){g.add(box(.1,.85,.1,s.wood,xx,base+3.4,hz+1.1));g.add(cyl(.25,.45,B.cloth[(seed+3)%5],xx,base+2.85,hz+1.1,10));}
  }
  g.userData.shopDesign={kind,seed,roof:s.axis,porch:s.porch,upper,height:h};
}
