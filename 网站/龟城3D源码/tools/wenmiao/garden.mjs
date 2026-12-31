import * as T from 'three';
import {shape,frame,pi,sides,rand,box,ball,line,post,V} from './craft.mjs';
const bark='#53402c', granite='#9f9989',clay='#69533a';
const green=['#435d30','#65803e','#708a42','#576d32','#79964e'];
// 一簇小枝叶共用一张网格，叶片有倾角，远看也保留透光的缝隙
function spray(){
 const p=[];
 for(let i=0;i<57;i++){
   const a=rand()*2*pi,r=Math.sqrt(rand()),x=r*Math.cos(a),z=r*Math.sin(a),y=(rand()-.4)*(1.2-r*.7);
   const v=V(x,y,z),u=V(.25*Math.cos(a),rand()*.32-.2,.25*Math.sin(a)),w=V(-.108*Math.sin(a),rand()*.2-.1,.108*Math.cos(a));
   const A=v.clone().sub(u),B=v.clone().add(w),C=v.clone().add(u),D=v.clone().sub(w);
   for(const pt of [A,B,C,A,C,D])p.push(...pt.toArray());
 }
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.computeVertexNormals();return g;
}
let leaf;
function crown(x,y,z,r,h,c){
 leaf??=spray();
 shape(leaf,c,x,y,z,[0,rand()*pi*2,0],[r,h,r],'leaves',.75);
}
function willow(){
 for(let i=0;i<7;i++)frame(0,0,0,i*2.4,()=>post([0,.7,0],[.8,0,0],.17,.08,bark,7));
 line([[0,.05,0],[.12,.96,-.13],[-.13,1.9,-.21],[.03,2.4,0]],.315,bark,10,9);
 for(let i=0;i<14;i++)frame(0,0,0,i*2.4,()=>{
   const r=1.28+rand()*1.7,y=7-r*.86+rand();
   post([0,2,0],[r*.49,y-.8,0],.177,.095,bark);
   for(const k of sides){
     const x=r+rand()*.6,z=.51*k;
     post([r*.49,y-.8,0],[x,y,z],.096,.026,bark,6);
     crown(x,y,z,1.12,1,green[i%4]);
     crown(x*.72,y+.22,z,1,1.45,green[(i+2)%5]);
     for(let j=0;j<5;j++){
       const L=1.23+rand()*(y-2.25),dx=rand()*.77;
       const pt=t=>[x+dx+.38*Math.sin(t*2.1),y-L*t,z+j*.147-.4+.16*t];
       line([pt(0),pt(.33),pt(1)],.014,'#657231',5,3);
       for(let m=0;m<18;m++){
         const [u,v,w]=pt(m/18);
         shape(new T.CircleGeometry(1,4),green[m%5],u,v,w,[rand(),rand()*pi,(m%2?1:-1)*.52],[.039,.163,1],'leaves');
       }
     }
   }
 });
}
function pine(){
 const path=[[0,0,0],[-.13,1,0],[.13,2.4,-.14],[-.12,3.8,0],[.15,5.6,.1],[0,7,0]];
 for(let i=1;i<path.length;i++)post(path[i-1],path[i],.36-.053*i,.31-.053*i,bark);
 for(let i=0;i<22;i++)frame(0,0,0,i*2.4,()=>{
    const h=2+i*.213,r=(7-h)*(.28+rand()*.27),y=h+.68;
    post([0,h,0],[r*.65,h+.24,0],.105,.075,bark,6);
    for(const k of sides){
      post([r*.65,h+.24,0],[r,y,.36*k],.072,.022,bark,6);
      crown(r,y,.36*k,.9,.99,i%3?'#344d33':'#456341');
    }
 });
}
function rock(x,z,r){
 const g=new T.IcosahedronGeometry(1,1),p=g.attributes.position;
 for(let i=0;i<p.count;i++){
   const u=p.getX(i),v=p.getY(i),w=p.getZ(i),s=.94+.15*Math.sin(6*u+3*v+w);
   p.setXYZ(i,s*u+.28*v,v,s*w);
 }
 g.computeVertexNormals();shape(g,'#868474',x,.26,z,[.1,rand()*6,.22],[r*.56,r,r*.44],'solid',.3);
}
function bed(w,d,tree){
 box(0,.204,0,w,.134,d,clay);
 for(const k of sides){
   for(let j=0;j<w;j++)box(j-w/2+.5,.25,k*d/2,.99,.25,.19,granite);
   for(let j=0;j<d;j++)box(k*w/2,.25,j-d/2+.5,.19,.25,.99,granite);
 }
 if(tree)tree();
 for(let i=0;i<5;i++)rock((rand()-.5)*(w-1),(rand()-.5)*(d-1),.31+rand()*.64);
 for(let i=0;i<18;i++){
   const x=(rand()-.5)*(w-.78),z=(rand()-.5)*(d-.78),y=.41+rand()*.31;
   crown(x,y-.07,z,.45,.65,green[i%4]);
   if(i%2)continue;
   post([x,.26,z],[x,y+.14,z],.012,.008,green[0],4);
   for(let j=0;j<6;j++)frame(x,y+.14,z,pi*j/3,()=>ball(0,0,.053,.054,.04,.066,i%4?'#bb4341':'#f5c99c',6,[-.3,0,0]));
   ball(x,y+.166,z,.05,.035,.05,'#e5ac4e',6);
 }
}
export function garden(){
 for(const s of sides){
   for(const [x,z,w,d,t,scale] of [[15.8,30,7,9,pine,1.1],[12.7,6,9,7,willow,1.04],[19.9,12.6,4,4,pine,.85],[8,-26.9,7,4,pine,.86],[15,-45,6,4,null,1],[16,-62,9,9,pine,1.32]])
     frame(x*s,.0,z,s<0?pi:0,()=>bed(w,d,t&&(()=>frame(0,.24,0,s,()=>t(),scale))));
 }
 for(const [x,z,w,d,t] of [[-47,-15,6,6,pine],[56,-34,6,5,pine],[42,-6,9,12,willow],[57,2,5,8,pine],[66,-32,5,5,null],[-41,-9,4,5,null],[65,29,9,10,pine],[40,29,6,7,pine]])frame(x,0,z,0,()=>bed(w,d,t));
 // 两庑前和东院内的甬路
 for(const s of sides)for(let i=0;i<21;i++)box(s*(3.7+i*.82),.159,10,.814,.045,1.88,i%3?'#a29a8c':'#a9a093');
 for(const [x,a,b] of [[50,24,36],[50,-18,16],[64,-8,7],[0,-61,-57],[0,-45,-42]])for(let i=a;i<b;i++)box(x,.156,i+.5,2.6,.04,.994,i%2?'#a29a8c':'#a9a093');
}
