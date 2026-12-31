import * as T from 'three';
import {pi,rand,sides,shape,post,line,box,ball,lathe,frame,stone} from './craft.mjs';
const pale='#d8c3a6', edge='#aa9075', brick='#76675b', paver=['#aaa094','#b3ac9f','#beb2a0','#b9ac9c'];
const deck=z=>.2+1.02*(1+Math.cos(pi*z/4.5))/2;
function pier(x,y,z){
 box(x,y+.43,z,.235,.86,.235,stone);
 box(x,y+.12,z,.28,.24,.28,edge);
 box(x,y+.84,z,.266,.085,.266,pale);
 lathe(x,y+.875,z,[[.13,0],[.132,.05],[.095,.073],[.14,.11],[.16,.19],[.128,.26],[.064,.32],[.03,.37],[0,.38]],pale);
 for(let i=0;i<8;i++)frame(x,y+.875,z,i*pi/4,()=>{
    ball(0,.188,.107,.06,.113,.063,stone,8,[-.14,0,0]);
 });
}
// 用两端点定望柱间距。栏板留出透孔，扶手下沿刻卷云。
function rail(a,b){
 const [x,y,z]=a,[X,Y,Z]=b,L=Math.hypot(X-x,Z-z),len=Math.hypot(L,Y-y),s=Math.atan2(Y-y,L);
 frame((x+X)/2,(y+Y)/2,(z+Z)/2,Math.atan2(z-Z,X-x),()=>{
   for(const [h,w,d,c] of [[.02,.244,.245,edge],[.255,.29,.118,stone],[.42,.065,.16,pale],[.695,.055,.135,stone],[.758,.088,.17,pale],[.812,.033,.146,stone]])
     box(0,h,0,len,w,d,c,[0,0,s]);
   for(const k of sides){
    const pts=[[.03,.727],[.15,.577],[.243,.606],[.31,.67],[.39,.627],[.48,.706]];
    line(pts.map(([u,v])=>[k*len*u,v+k*u*(Y-y),0]),.043,stone,12,6);
    ball(k*len*.17,.58+k*.17*(Y-y),0,.072,.062,.059,edge,8);
   }
   box(0,.58,0,.082,.26,.115,stone);
 });
}
function chain(points,end=true){points.forEach((p,i)=>{if(end||i>0&&i<points.length-1)pier(...p);if(i)rail(points[i-1],p)})}
function voussoir(a,b,ri,ro,c){
 const sh=new T.Shape();
 sh.moveTo(ri*Math.cos(a),ri*Math.sin(a));
 for(const [r,t] of [[ri,a],[ro,a],[ro,b],[ri,b]])sh.lineTo(r*Math.cos(t),r*Math.sin(t));
 const geo=new T.ExtrudeGeometry(sh,{bevelEnabled:false,depth:3.4});
 geo.rotateY(-pi/2);shape(geo,c,1.7,.295,0);
}
function span(){
 // 桥洞可见段以报道的内外径拟合；地下起拱线、上部铺装均为推定。
 for(let i=0;i<19;i++)voussoir(i*pi/19+.004,(i+1)*pi/19-.004,.45,.75,i%3?brick:'#8b7867');
 for(const k of sides){
   for(let j=0;j<7;j++){
     const y=.238+j*.113,limit=4.5/pi*Math.acos(Math.max(-1,Math.min(1,(y+.157-.71)/.51)));
     let a=.75;
     for(let i=0;a<limit-.02;i++){
       const end=Math.min(limit,a+(i===0&&j%2?.165:.33));
       box(0,y+.055,k*(a+end)/2,3.376,.107,end-a-.007,(i+j)%3?brick:'#8b7867');
       a=end;
     }
   }
   box(0,.212,k*.60,3.4,.175,.3,brick);
   for(let j=0;j<20;j++){
     const z=.75+(j+.5)*.177,h=deck(z)-.295;
     if(h>0)box(0,.145+h/2,k*z,3.31,h,.178,brick);
   }
 }
 // 填实拱背到铺面下缘
 for(let j=0;j<32;j++){
   const z=(j-15.5)*1.5/32,y=.29+Math.sqrt(.75**2-z*z)-.045,h=deck(z)-.134-y;
   box(0,y+h/2,z,3.34,h,.047,brick);
 }
 for(let i=0;i<30;i++){
   const z=-4.35+i*.3,h=deck(z),ang=-Math.atan((deck(z+.15)-deck(z-.15))/.3);
   box(0,h-.107,z,3.42,.104,.31,edge,[ang,0,0]);
   const n=i%2?4:5;
   for(let j=0;j<n;j++)box((j-(n-1)/2)*3.42/n,h-.036,z,3.42/n-.007,.07,.295/Math.cos(ang),paver[rand()*4|0],[ang,0,0],.26);
 }
 for(const s of sides)chain(Array.from({length:7},(_,i)=>[s*1.59,deck(i*1.5-4.5),i*1.5-4.5]));
}
function pond(){
 const bed=new T.PlaneGeometry(20,6,180,54),p=bed.attributes.position;
 for(let i=0;i<p.count;i++){
   let x=p.getX(i),z=p.getY(i);x*=.1*(7+Math.sqrt(9-z*z));
   p.setXYZ(i,x,z,.007*Math.sin(x*5+z*13)+rand()*.015);
 }
 bed.computeVertexNormals();shape(bed,'#437a71',0,.232,0,[-pi/2,0,0],[1,1,1],'water',.21);
 for(const s of sides){
   const pts=[];
   for(let j=0;j<4;j++)pts.push([s*(1.59+1.35*j),j?.28:deck(3),-3.02]);
   for(let j=0;j<=8;j++)pts.push([s*(7+3.02*Math.sin(pi*j/8)),.28,-3.02*Math.cos(pi*j/8)]);
   for(let j=3;j>=0;j--)pts.push([s*(1.59+1.35*j),j?.28:deck(3),3.02]);
   chain(pts,false);
   for(let j=1;j<pts.length;j++){
    const [x,,z]=pts[j-1],[X,,Z]=pts[j];
    box((x+X)/2,.214,(z+Z)/2,Math.hypot(X-x,Z-z)+.045,.18,.39,stone,[0,Math.atan2(z-Z,X-x),0]);
   }
   for(let j=0;j<64;j++){
     let x=s*(2+rand()*7),z=rand()*4-2;
     ball(x,.255,z,.045+rand()*.17,.003,.009,'#9abca2',6);
   }
   for(let j=0;j<40;j++){
     const a=rand()*2*pi,r=rand()*1.68,x=s*(6.85+r*Math.cos(a)),z=r*Math.sin(a),y=.26+rand()**3*.25;
     post([x,.223,z],[x,y,z],.007,.005,'#547243',5);
     const leaf=new T.CircleGeometry(.105+rand()*.13,12,a,5.88);
     leaf.attributes.position.setZ(0,-.038);leaf.computeVertexNormals();
     shape(leaf,j%2?'#638043':'#799349',x,y,z,[-pi/2+rand()*.24,0,a],[1,1,1],'solid',.44);
     if(j%6===0){
       post([x,.238,z],[x,y+.32,z],.008,.005,'#547243',6);
       ball(x,y+.33,z,.04,.03,.04,'#ffb731',7);
       for(let k=0;k<10;k++)frame(x,y+.33,z,k*2.4,()=>ball(0,.035,.065,.044,.026,.089,k%2?'#df8590':'#fad7ce',7,[-.32-(k%2)*.46,0,0]));
     }
   }
 }
}
export function bridge(){frame(0,0,29,0,()=>{span();pond()})}
