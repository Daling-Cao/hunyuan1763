import {bearer, pier, lute, drummer, foliage} from './yuanjue-photo.js';
// 20–24 和 STL 使用相同的手工雕塑。位置为示意，照片不能证明朝向。
const reference=[bearer,pier,lute,drummer,foliage];
import * as THREE from 'three';

// 参照塔座近照与侧面照片。造像缺失、磨损和看不清的纹样作示意性复原。
// 在同一高度场上雕出轮廓、衣纹和凹槽。低频写入顶点，高频用于表面凹凸。
const W=384,H=288, AW=W*4, AH=H*7;
const tau=Math.PI*2;
const cache=new Map();
function sculpt(id){
  if(cache.has(id)) return cache.get(id);
  if(id>=20){
    const data=atob(reference[id-20]);
    const field=Float32Array.from(data,c=>c.charCodeAt(0)*28/255);
    cache.set(id,field);
    return field;
  }
  const a=new Float32Array(W*H);
  // 192 × 144 雕刻坐标，正 y 朝下。正值堆塑，负值刻线。
  function dab(x,y,rx,ry,z,t=0){
    const c=Math.cos(t),s=Math.sin(t);
    const dx=Math.abs(c*rx)+Math.abs(s*ry),dy=Math.abs(c*ry)+Math.abs(s*rx);
    const right=Math.min(W,Math.ceil(2*(x+dx))),bottom=Math.min(H,Math.ceil(2*(y+dy)));
    for(let j=Math.max(0,Math.floor(2*(y-dy)));j<bottom;j++){
      for(let i=Math.max(0,Math.floor(2*(x-dx)));i<right;i++){
        const u=(i*.5-x),v=(j*.5-y);
        const d=1-((u*c+v*s)/rx)**2-((v*c-u*s)/ry)**2;
        if(d<=0) continue;
        const p=j*W+i;
        if(z<0) a[p]=Math.max(0,a[p]+z*d);
        else a[p]=Math.max(a[p],z*Math.sqrt(d));
      }
    }
  }
  function line(z,r,...pts){
    for(let k=2;k<pts.length;k+=2){
      const x=pts[k-2],y=pts[k-1],dx=pts[k]-x,dy=pts[k+1]-y;
      const n=Math.max(1,Math.ceil(Math.hypot(dx,dy)/Math.max(.5,r*.45)));
      for(let i=0;i<n;i++) dab(x+dx*i/n,y+dy*i/n,r,r,z);
    }
  }
  function arc(z,r,x,y,rx,ry,start=0,end=tau,t=0){
    const n=Math.ceil(Math.abs(end-start)*Math.max(rx,ry)/Math.max(.5,.4*r));
    for(let i=0;i<=n;i++){
      const u=start+(end-start)*i/n,dx=rx*Math.cos(u),dy=ry*Math.sin(u);
      dab(x+dx*Math.cos(t)-dy*Math.sin(t),y+dx*Math.sin(t)+dy*Math.cos(t),r,r,z);
    }
  }
  function curl(x,y,R,s,z){
    for(let i=0;i<110;i++){
      const u=i*.085,r=R*(1-i/118);
      dab(x+s*r*Math.cos(u),y+r*Math.sin(u),.9+r*.13,.9+r*.13,z);
    }
  }
  function face(x,y,scale,tilt=0,stretch=1){
    const mark=(u,v,w,h,z,t=0)=>dab(x+stretch*scale*(u*Math.cos(tilt)-v*Math.sin(tilt)),
      y+scale*(u*Math.sin(tilt)+v*Math.cos(tilt)),w*scale*stretch,h*scale,z,t+tilt);
    mark(0,-7,14,12,16);
    mark(0,-18,6,5,17);
    for(const s of [-1,1]){
      mark(s*10,-13,4.7,5.1,17);
      mark(s*11,2,2.4,4.6,15);
      mark(s*11,7,1.8,2.4,17);
    }
    mark(0,0,11.8,13.8,25);
    mark(0,6,8.4,7.9,23);
    for(const s of [-1,1]){
      mark(s*5,-3.9,4.7,1.45,25,-s*.2);
      mark(s*4.6,-1.2,3.8,1.3,-7,-s*.09);
      mark(s*4.8,1,3.6,.84,23);
      mark(s*5,3.5,4.8,3.6,22);
      mark(s*5.1,-10,5.9,1.7,22,-s*.28);
    }
    mark(0,1.3,1.65,4.9,28);
    mark(0,4.2,2.25,1.46,28);
    mark(0,7.4,3.25,.84,-6);
    mark(0,8.7,2.25,1,24);
    mark(0,-11,2.4,2.2,24);
  }
  function hand(x,y,t){
    dab(x,y,5.6,4.2,26,t);
    for(let i=-1;i<=1;i++) dab(x+4*Math.cos(t)-i*1.9*Math.sin(t),y+4*Math.sin(t)+i*1.9*Math.cos(t),4.3,.99,27,t);
  }
  function player(n){
    const x=[91,84,101,83,100,98,85,101][n],lean=(96-x)*.016;
    // 飘带在身后穿过，席地盘腿，衣摆覆膝。
    for(const s of [-1,1]){
      line(7,3.2,x+s*10,53,x+s*35,65,x+s*51,54,x+s*61,67);
      curl(x+s*54,68,8,s,8);
      dab(96+s*21,106,32,14,15,-s*.33);
      dab(96+s*15,115,31,9,18,-s*.16);
      dab(96+s*44,113,13,5,12,s*.34);
      for(let i=0;i<4;i++) arc(18-i*.8,1.6,96+s*(19+3*i),97+i*2,14+i*2,12,0,Math.PI,s*.3);
      line(10,2.3,96+s*23,101,96+s*45,93,96+s*57,103,96+s*70,101);
      curl(96+s*58,113,8,-s,10);
    }
    dab(96,87,23,22,17);
    dab((x+96)/2,70,21,30,19,-lean);
    line(20,3.5,x-14,51,x+4,68,108,81);
    line(20,2.6,x+12,51,83,77);
    for(let i=0;i<3;i++) arc(20,1.65,96,79+i*4,21,7,.13,3.02,lean);
    for(let i=-3;i<=3;i++) dab(96+i*2.7,97,1.45,8,21,i*-.15);
    face(x,39,1.06,lean);
    // 左右袖口、肘、手腕依乐器的位置分别布置。
    const arms=[
      [57,80,86,54,132,78,112,54],[57,82,86,92,124,84,124,61],
      [63,78,74,85,134,75,115,85],[54,79,79,73,125,94,129,69],
      [59,71,44,43,139,71,154,40],[57,86,78,77,137,87,116,76],
      [61,78,82,65,123,83,106,70],[65,79,86,96,136,82,128,64]
    ][n];
    for(const s of [-1,1]){
      const [ex,ey,hx,hy]=arms.slice(s<0?0:4);
      line(16,8,x+s*13,57,ex,ey);
      line(20,6.8,ex,ey,hx,hy);
      dab(ex,ey+4,9,12,15,s*.42);
      for(let i=0;i<3;i++) arc(19,1.25,ex,ey+i*3,9,5,0,Math.PI,s*.42);
      line(21,1.45,ex,ey-4,hx,hy-3);
    }
    if(n===0){
      line(24,2.8,52,53,145,55);
      for(let i=0;i<8;i++) dab(74+7*i,54,1.1,1.2,-4);
      line(19,1.3,141,55,142,69,137,78);
    }else if(n===1 || n===7){
      const lute=n===1;
      dab(91,91,lute?23:21,21,23,-.49);
      if(lute) dab(106,78,14,21,22,.86);
      else arc(24,1.8,91,91,18,18);
      line(23,5,103,82,139,44,146,45);
      for(let i=0;i<6;i++) line(24,1.05,110+i*4,69-i*4,117+i*4,76-i*4);
      for(let i=-1;i<=1;i++) line(26,.81,83+i*2,101+i*2,137+i*2,46+i*2);
      line(26,2,76,96,88,107);
      for(let i=0;i<3;i++) dab(133+i*4,42-i*4,3,1.8,22);
    }else if(n===2){
      dab(96,91,34,14,22);
      for(const s of [-1,1]) arc(24,2.4,96+s*27,91,6,15);
      for(let i=-2;i<=2;i++) line(24,1.2,91+i*10,81,96+i*10,101,101+i*10,81);
    }else if(n===3){
      for(let i=0;i<10;i++) line(23,2.3,96+i*4,45+i,96+i*4,94-i*2);
      for(const y of [59,74]) line(25,2,94,y,135,y+3);
    }else if(n===4){
      for(const s of [-1,1]){
        line(13,5,96+s*55,41,96+s*63,59,96+s*56,83,96+s*62,98);
        arc(14,2,96+s*59,37,11,9,2.8,6.7);
      }
    }else if(n===5){
      for(const s of [-1,1]){
        dab(96+s*16,70,14,20,22,s*.55);
        arc(24,1.8,96+s*16,70,12,18,0,tau,s*.55);
        dab(96+s*16,70,6,8,25);
      }
    }else {
      for(let i=0;i<6;i++) line(23,2.4,87+i*4,54,82+i*5,90+i*2);
      line(24,2,83,68,110,70);
    }
    for(const offset of [0,4]) {
      const [ex,ey,hx,hy]=arms.slice(offset);
      hand(hx,hy,Math.atan2(hy-ey,hx-ex));
    }
  }
  function lion(s){
    const x=96-32*s;
    dab(98,86,52,25,15);
    dab(96+31*s,86,24,24,18);
    curl(96+39*s,54,18,s,13);
    line(11,5,96+s*48,91,96+s*58,65,96+s*55,47);
    for(const d of [-1,1]){
      const px=96+d*41;
      dab(px,104,19,10,19,d*.2);
      for(let j=0;j<4;j++) dab(px-12+j*7,111,3.8,5.1,21);
      arc(20,1.8,px,99,15,8,Math.PI,2*Math.PI);
    }
    for(let i=0;i<13;i++){
      const u=i*tau/13,X=x+27*Math.cos(u),Y=69+26*Math.sin(u);
      dab(X,Y,10,11,17);
      curl(X,Y,8,s,20);
    }
    dab(x,69,26,26,22);
    for(const d of [-1,1]){
      dab(x+d*20,48,8,11,19,d*.4);
      dab(x+d*11,64,8,7,25);
      arc(27,2.4,x+d*11,65,10,10,3.2,6.1,d*.3);
      dab(x+d*10,65,3,3,-7);
      dab(x+d*7,77,9,7,26);
      line(24,1.7,x+d*5,83,x+d*14,81,x+d*18,74);
      dab(x+d*9,85,1.9,4,26);
    }
    dab(x,73,6,4,29);
    dab(x,90,12,4,24);
    curl(x,51,6,1,25);
  }
  function flower(petals){
    for(let i=0;i<petals;i++){
      const u=tau*i/petals;
      for(let q=0;q<2;q++){
        const d=q?26:44,b=u+q*.27;
        const x=96+Math.cos(b)*d*1.28,y=72+Math.sin(b)*d;
        dab(x,y,22,12,11+q*6,b);
        arc(13+q*6,1.5,x,y,19,10,0,tau,b);
        dab(x,y,13,1.4,-3,b);
      }
    }
    for(let i=0;i<12;i++) dab(96+16*Math.cos(i*tau/12),72+16*Math.sin(i*tau/12),3,3,20);
    curl(96,72,13,1,21);
  }
  function guardian(){
    for(const s of [-1,1]){
      line(16,12,96+s*18,45,96+s*54,34,96+s*61,13);
      dab(96+s*58,9,23,5,18);
      dab(96+s*27,45,21,15,19);
      dab(96+s*24,104,20,19,16);
      dab(96+s*36,126,25,6,17);
      for(let i=0;i<4;i++) line(19,2.3,96+s*(7+i*9),86,96+s*(17+i*10),108);
      curl(96+s*48,54,10,s,14);
    }
    dab(96,63,38,27,19);
    for(const y of [71,78,84]) arc(21,2.3,96,y,41,6,.05,3.1);
    dab(96,82,9,9,24);
    for(const s of [-1,1]) dab(96+s*14,46,16,12,22,s*.25);
    face(96,26,.93,.02,2.4);
  }
  function scroll(){
    for(const s of [-1,1]){
      line(10,6,96,123,96+s*23,96,96+s*52,92,96+s*63,67,96+s*51,48);
      curl(96+s*42,62,20,s,14);
      curl(96+s*24,108,11,-s,13);
      for(let i=0;i<5;i++){
        dab(96+s*(15+i*13),84-i*13,9,19,12,s*.6);
        dab(96+s*(15+i*13),84-i*13,1.5,12,-4,s*.6);
      }
    }
    for(let j=-2;j<=2;j++) dab(96+j*10,50+Math.abs(j)*8,9,31,16,-j*.41);
    for(let i=0;i<4;i++) arc(18,2,96,65+i*6,30-i*4,11,0,Math.PI);
  }
  if(id<8) player(id);
  else if(id<10) lion(id===8?1:-1);
  else if(id===10) guardian();
  else if(id===11 || id===12) flower(id===11?8:12);
  else if(id===13) scroll();
  else if(id===14){
    for(let i=0;i<4;i++){
      curl(30+i*44,72,22,i%2?1:-1,15);
      dab(30+i*44,37,20,6,12,.32);
      dab(30+i*44,107,20,6,12,-.32);
    }
  }else if(id===16){
    for(let i=0;i<14;i++){
      const u=i*tau/14;
      curl(96+69*Math.cos(u),74+47*Math.sin(u),13,1,16);
    }
    dab(96,74,63,53,18);
    for(const d of [-1,1]){
      const x=96+d*26;
      line(21,8,96+d*9,53,x,38,96+d*54,39,96+d*65,24);
      arc(24,4,x,63,18,14);
      dab(x,62,12,11,25);
      dab(x,62,5,6,-9);
      dab(96+d*14,84,21,13,22);
      line(23,3,96,98,96+d*30,95,96+d*41,86);
      dab(96+d*23,101,4,9,24);
    }
    dab(96,77,14,9,27);
    dab(96,112,29,7,23);
    curl(96,33,12,1,21);
  }else if(id===19){
    // 北面假门，按新浪访古组图 5270319327351062 第二张的相对位置估算。
    // 以门槛为衣摆下界。磨损处只保留浅起伏，不补画五官。
    for(const side of [-1,1]){
      const x=96+side*47;
      for(const y of [19,62,105]){
        dab(x,y,53,5,2);
        for(let i=0;i<4;i++){
          if(side>0 && y>19 && i<2) continue;
          const cx=96+side*(12+23*i), cy=y+Math.sin(cx+y)*.8;
          dab(cx,cy,10,6,10+Math.cos(cx)*2);
          dab(cx-1,cy-1,7,4.7,12);
          arc(11,1.3,cx,cy,8,4.6,.15,3.05);
        }
      }
    }
    // 左扇风化的铺首，右扇门缝旁探出的半身、袖口与下垂的衣褶。
    dab(74,76,15,7,10);
    arc(12,2.4,74,82,11,6);
    const leftLeaf=a.slice();
    dab(106,45,17,10,16,-.1);
    dab(110,37,9,5,14);
    dab(104,48,12,8,21);
    dab(101,50,5,3,22);
    dab(104,54,8,4,19);
    dab(105,57,9,7,14);
    dab(102,46,6,1.2,-1.7,-.1);
    dab(107,67,18,14,15,.16);
    dab(115,72,12,11,17,.4);
    dab(103,77,14,7,19,.25);
    line(18,3,95,58,107,63,118,58);
    line(20,3.5,97,72,108,76,121,68);
    dab(108,105,17,32,14,-.07);
    dab(108,86,16,8,14);
    dab(107,73,6,3,21,.15);
    dab(108,135,22,22,13);
    for(let i=0;i<4;i++){
      const x=96+i*7;
      line(15-i*.8,3.5,x,87,x+3,111,x+i*2,144);
    }
    arc(17,2,106,82,16,5,0,Math.PI);
    for(let j=0;j<H;j++) for(let i=0;i<W;i++){
      const x=i*.5,y=j*.5,k=j*W+i;
      const seam=x-96;
      const grain=Math.sin(x*.71+y*.38)*Math.sin(y*.97-x*.17)
        +.6*Math.cos(x*1.63+y*1.18)+.45*Math.sin(x*2.7-y*2.1);
      const wear=.6+.4*Math.sin(x*.094+y*.14);
      let h=seam<0?leftLeaf[k]:a[k];
      if(seam>0) h*=Math.min(1,seam/4);
      const loss=Math.max(0,grain+.65*Math.sin(x*.19-y*.33))*(1+wear);
      a[k]=Math.max(0,6+(seam<0?4:0)+h+grain*.25-loss*(h>2?.9:.42)
        -12*Math.exp(-seam*seam/1.7));
    }
  }else if(id===17||id===18){
    const seated=id===17;
    if(seated) arc(9,4,96,39,52,34);
    for(const d of [-1,1]){
      dab(96+d*22,111,seated?47:19,14,15,d*.13);
      dab(96+d*27,127,23,5,15);
      line(16,12,96+d*18,53,96+d*39,79,96+d*13,91);
      for(let j=0;j<3;j++) line(18,2,96+d*(7+j*8),90,96+d*(14+j*12),112);
    }
    dab(96,69,32,28,18);
    for(const d of [-1,1]){
      line(21,3,96+d*23,51,96-d*16,80);
      arc(19,2,96+d*37,77,12,6,0,Math.PI);
      dab(96+d*9,90,11,5,23);
    }
    face(96,33,1.33,0,seated?1.52:2.24);
  }else{
    for(let i=-2;i<=2;i++){
      dab(96+i*24,70+Math.abs(i)*10,20,49,17-Math.abs(i)*3,-i*.38);
      dab(96+i*24,70+Math.abs(i)*10,3,36,-4,-i*.38);
    }
    arc(18,3,96,96,65,26,0,Math.PI);
  }
  cache.set(id,a);
  return a;
}

let maps;
export function carvedStone(){
  if(maps) return maps;
  const color=new Uint8ClampedArray(AW*AH*4), normal=new Uint8ClampedArray(color.length);
  let seed=3391;
  const random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
  for(let id=0;id<25;id++){
    const a=sculpt(id);
    for(let y=0;y<H;y++) for(let x=0;x<W;x++){
      const i=y*W+x,j=((y+(id>>2)*H)*AW+x+(id%4)*W)*4;
      const z=a[i], grain=random()-.5;
      const wear=6*Math.sin(x*.067+Math.cos(y*.14))+3*Math.sin(y*.094+x*.063)+grain*25 + 4*Math.sin((x+y)*.21)*Math.sin(y*.14);
      let cavity=0;
      for(const d of [3,9,19]){
        if(x<d||x>=W-d||y<d||y>=H-d) continue;
        const avg=(a[i-d]+a[i+d]+a[i-d*W]+a[i+d*W])*.25;
        cavity+=Math.max(0,avg-z)*2.65;
      }
      const shade=wear+Math.min(29,z*1.6)-Math.min(cavity,65);
      color[j]=153+shade; color[j+1]=125+shade; color[j+2]=102+shade; color[j+3]=255;
      const strength=id===19?.16:.29;
      const dx=((a[i-1]||0)-(a[i+1]||0))*strength+grain*.32;
      const dy=((a[i+W]||0)-(a[i-W]||0))*strength+(random()-.5)*.32;
      const m=127/Math.hypot(dx,dy,1);
      normal[j]=128+dx*m; normal[j+1]=128+dy*m; normal[j+2]=128+m; normal[j+3]=255;
    }
  }
  function texture(bytes){
    const tex=new THREE.DataTexture(new Uint8Array(bytes.buffer),AW,AH);
    tex.magFilter=THREE.LinearFilter;
    tex.minFilter=THREE.LinearMipmapLinearFilter;
    tex.generateMipmaps=true;
    tex.anisotropy=4;
    tex.needsUpdate=true;
    return tex;
  }
  maps={map:texture(color),normalMap:texture(normal),roughness:.96};
  maps.map.colorSpace=THREE.SRGBColorSpace;
  return maps;
}

const shapes=new Map();
export function relief(f,mat,id,x,y,z,w,h,depth,segments=22){
  const key=id+':'+segments;
  if(!shapes.has(key)){
    const a=sculpt(id);
    const geo=new THREE.PlaneGeometry(1,1,segments,Math.round(segments*(id===19?1.36:id===20||id===21?1.44:.75)));
    const {position,uv}=geo.attributes;
    for(let i=0;i<position.count;i++){
      const u=uv.getX(i),v=1-uv.getY(i);
      const px=Math.round(4+u*(W-9)),py=Math.round(4+v*(H-9));
      const j=px+py*W;
      const height=(4*a[j]+a[j-3]+a[j+3]+a[j-3*W]+a[j+3*W])/8;
      position.setZ(i,height/28);
      uv.setXY(i,((id%4)*W+px+.5)/AW,((id>>2)*H+py+.5)/AH);
    }
    geo.computeVertexNormals();
    shapes.set(key,geo);
  }
  const mesh=new THREE.Mesh(shapes.get(key),mat);
  mesh.position.set(x,y,z);
  mesh.scale.set(w,h,depth);
  f.add(mesh);
  return mesh;
}
