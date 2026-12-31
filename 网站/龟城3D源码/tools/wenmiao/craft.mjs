import * as T from 'three';
import fs from 'node:fs';
export const pi=Math.PI, sides=[-1,1], V=(...p)=>new T.Vector3(...p);
let seed=1763;
export const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
export const wood='#522419', red='#892e20', ink='#28221d', gold='#d69b42', bronze='#6b6043', stone='#c6b39a';
const colors=new Map(), up=V(0,1,0), identity=new T.Matrix4(), cube=new T.BoxGeometry(), plane=new T.PlaneGeometry();
let matrix=identity, batches=new Map(), materials=new Map();
export function frame(x,y,z,a,fn,scale=1){
  const before=matrix;
  matrix=before.clone().multiply(new T.Matrix4().makeRotationY(a).scale(V(scale,scale,scale)).setPosition(x,y,z));
  fn(); matrix=before;
}
export function shape(geo,color,x=0,y=0,z=0,rot=null,size=[1,1,1],type='solid',noise=0,uv=null){
  if(!batches.has(type)) batches.set(type,{p:[],n:[],c:[],i:[],t:[]});
  const b=batches.get(type),start=b.p.length/3, q=rot?.isQuaternion?rot:new T.Quaternion().setFromEuler(new T.Euler(...(rot||[0,0,0]))),
    m=matrix.clone().multiply(new T.Matrix4().compose(V(x,y,z),q,V(...size))),normal=new T.Matrix3().getNormalMatrix(m);
  if(!colors.has(color)) colors.set(color,new T.Color(color));
  const col=colors.get(color),v=V(),{position,normal:n,uv:t}=geo.attributes;
  for(let i=0;i<position.count;i++){
    v.fromBufferAttribute(position,i).applyMatrix4(m); b.p.push(v.x,v.y,v.z);
    const f=1+noise*(rand()-.5);
    v.fromBufferAttribute(n,i).applyNormalMatrix(normal);b.n.push(v.x,v.y,v.z);
    b.c.push(col.r*f,col.g*f,col.b*f);
    if(type==='solid'){
      const [x,y,z]=b.p.slice(-3),a=Math.abs(v.x),c=Math.abs(v.z);
      b.t.push((a>c?z:x)*.724,(Math.abs(v.y)>Math.max(a,c)?(a>c?x:z):y)*.724);
    }
    if(uv)b.t.push(...uv(t.getX(i),t.getY(i)));
  }
  if(geo.index)for(const i of geo.index.array)b.i.push(start+i);
  else for(let i=0;i<position.count;i++)b.i.push(start+i);
}
export const box=(x,y,z,w,h,d,c,rot,noise=.06)=>shape(cube,c,x,y,z,rot,[w,h,d],'solid',noise);
export function post(a,b,r,s,c,k=9){
  const A=V(...a),B=V(...b),v=B.clone().sub(A),m=A.lerp(B,.5);
  shape(new T.CylinderGeometry(s,r,v.length(),k),c,...m.toArray(),new T.Quaternion().setFromUnitVectors(up,v.normalize()));
}
export const ball=(x,y,z,w,h,d,c,k=10,rot=null)=>shape(new T.SphereGeometry(1,k,Math.max(4,k/2|0)),c,x,y,z,rot,[w,h,d]);
export const lathe=(x,y,z,profile,c,n=16,type='solid')=>shape(new T.LatheGeometry(profile.map(p=>new T.Vector2(...p)),n),c,x,y,z,null,[1,1,1],type,.06);
export const line=(pts,r,c,n=12,k=5)=>shape(new T.TubeGeometry(new T.CatmullRomCurve3(pts.map(p=>V(...p))),n,r,k),c);
export const label=(idx,x,y,z,w,h)=>shape(plane,'#ffffff',x,y,z,null,[w,h,1],'script',0,(u,v)=>[(idx%8+.01+.98*u)/8,((idx/8|0)+.5+(idx===0?.64:.99)*(.5-v))/6]);
export const page=()=>shape(plane,'#ffffff',0,.811,0,[-pi/2,0,0],[.59,.41,1],'script',0,(u,v)=>[.003+u*.661,(5.01+.98*(1-v))/6]);
export function flush(doc,node,title){
 const buffer=doc.getRoot().listBuffers()[0];
 for(const [type,b] of batches){
   if(!materials.has(type)){
     const mat=doc.createMaterial('学宫 · '+type).setDoubleSided(true).setRoughnessFactor(.78).setMetallicFactor(0);
     if(type==='script')mat.setBaseColorTexture(doc.createTexture('学宫题字').setImage(fs.readFileSync(new URL('labels.png',import.meta.url))).setMimeType('image/png')).setEmissiveFactor([.032,.012,.002]);
     if(type==='solid')mat.setBaseColorTexture(doc.getRoot().listTextures().find(t=>t.getName()==='石木风化'));
     if(type==='water')mat.setRoughnessFactor(.24).setMetallicFactor(.16);
     if(type==='metal')mat.setMetallicFactor(.38).setRoughnessFactor(.34);
     if(type==='light')mat.setEmissiveFactor([1,.45,.08]);
     materials.set(type,mat);
   }
   const acc=(a,t)=>doc.createAccessor().setBuffer(buffer).setType(t).setArray(a);
   if(!b.p.every(Number.isFinite)||!b.n.every(Number.isFinite))throw Error(title);
   const lo=[Infinity,Infinity,Infinity],hi=lo.map(v=>-v);
   b.p.forEach((v,i)=>{const a=i%3;lo[a]=Math.min(lo[a],v);hi[a]=Math.max(hi[a],v)});
   const center=lo.map((v,i)=>(v+hi[i])/2),scale=Math.max(...hi.map((v,i)=>v-center[i]),.001);
   const p=doc.createPrimitive().setMaterial(materials.get(type))
    .setIndices(acc(b.p.length/3<65535?new Uint16Array(b.i):new Uint32Array(b.i),'SCALAR'))
    .setAttribute('POSITION',acc(Int16Array.from(b.p,(v,i)=>Math.round((v-center[i%3])*32767/scale)),'VEC3').setNormalized(true))
    .setAttribute('NORMAL',acc(Int8Array.from(b.n,x=>Math.round(x*127)),'VEC3').setNormalized(true))
    .setAttribute('COLOR_0',acc(Uint8Array.from(b.c,x=>Math.min(255,Math.round(x*255))),'VEC3').setNormalized(true));
   if(b.t.length)p.setAttribute('TEXCOORD_0',acc(new Float32Array(b.t),'VEC2'));
   const name=title+' · '+type;
   node.addChild(doc.createNode(name).setTranslation(center).setScale([scale,scale,scale]).setExtras({rs:1,cs:+(!['water','light','script'].includes(type)),nm:name}).setMesh(doc.createMesh(name).addPrimitive(p)));
 }
 batches.clear();
}
