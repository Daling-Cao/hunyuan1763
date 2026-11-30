import * as THREE from 'three';
import { courtyardTemple } from './courtyardTemple.js';
import { box, cyl, columnsRect, beamRect } from '../parts.js';
import { gableRoof } from '../roof.js';
import { at, plane } from './yongansi.js';

// 浑源图上为单院、南门、北殿；不照搬火神庙的三座中轴建筑。
// 邻近蔚县北方城马王庙：硬山布瓦、卷尾鸱吻、一码三箭棂窗。
// 殿堂尺寸、廊房、供案等均为类比推定，无本地实测或塑像依据。
const core=courtyardTemple({
  id:'mashenmiao',name:'马神庙',plaque:'馬神廟',
  half:16,north:-24,south:24,hallZ:-13,hallDepth:4,rear:false,
  courtDesc:'按浑源乾隆城图保留单院、南门与北侧正殿。',
});
function build(M,L=core.mats(M)) {
  const local={...M,wall:M.brick,column:M.beamRaw,gable:M.brick,bofeng:M.beamRaw,
    caihua0:M.beamRaw,caihua1:M.wood,band:M.beamRaw,ridgeGold:M.ridgeGrey};
  const grey={...local,tile:M.tileGrey,ridge:M.ridgeGrey,eaveEdge:M.eaveGrey};
  const {layers}=core.build(local,L);
  function layer(name,desc,fn){const group=new THREE.Group();group.name=name;fn(group);layers.push({group,name,desc});}
  // 屋顶两山不作悬挑：砖山墙包至屋面下，采用近邻小庙硬山形式。
  function hardRoof(p){
    const y0=p.base+p.h+p.dg*.8+.15,w=p.hz+1.3,y1=y0+w*.55;
    const roof=gableRoof({half:p.hx+.3,w,y0,y1,axis:'x',thick:.2},grey);
    // 移除通用山花与博风，另作厚砖山墙，避免双层山花。
    for(const mesh of roof.children.slice(6,12))roof.remove(mesh);
    const prof=v=>y0+(y1-y0)*(.3*v+.7*v*v)-.34;
    const sh=new THREE.Shape();sh.moveTo(-w+.12,p.base+.05);sh.lineTo(-w+.12,prof(0));
    for(let i=1;i<=20;i++){const v=i/20;sh.lineTo(-(w-.12)*(1-v),prof(v));}
    for(let i=19;i>=0;i--){const v=i/20;sh.lineTo((w-.12)*(1-v),prof(v));}
    sh.lineTo(w-.12,p.base+.05);sh.closePath();
    for(const s of [-1,1]){
      const mesh=new THREE.Mesh(new THREE.ExtrudeGeometry(sh,{depth:.32,bevelEnabled:false,steps:1}),M.brick);
      mesh.rotation.y=s*Math.PI/2;mesh.position.x=s*(p.hx+.28);roof.add(mesh);
    }
    return at(roof,0,0,p.z);
  }
  const gate={hx:4.8,hz:2.3,z:24,base:.6,h:3.4,dg:.34};
  const main={hx:7.2,hz:4,z:-13,base:.9,h:4.2,dg:.44};
  // 保留山门原有的檐下构架，替换通用屋顶。
  const oldGateRoof=layers[3].group.children.at(-1);layers[3].group.remove(oldGateRoof);layers[3].group.add(hardRoof(gate));
  layers[7].group.clear();layers[7].group.add(hardRoof(main));
  layers[7].name='正殿硬山灰瓦顶（类比推定）';
  layers[7].desc='借鉴近邻蔚县北方城马王庙的硬山布瓦形式、卷尾脊饰；具体尺度、屋架与装饰均非浑源实测。';
  layer('正殿坎墙与窗框（类比推定）','参考蔚县马王庙前檐坎墙、木窗，补充正殿两次间窗框。',g=>{
    for(const x of [-4.8,4.8]){
      g.add(box(3.65,.7,.28,M.brick,x,1.3,-8.54));
      g.add(box(3.3,1.95,.12,M.door,x,2.9,-8.49));
      for(const y of [1.85,3.95])g.add(box(3.5,.14,.22,M.beamRaw,x,y,-8.3));
      for(const dx of [-1.68,1.68])g.add(box(.14,2.2,.22,M.beamRaw,x+dx,2.9,-8.3));
    }
  });
  layer('一码三箭式窗棂（纹样类比）','北方城马王庙记有一码三箭窗棂；此处作简化构件表达，非对原窗的测绘。',g=>{
    for(const x of [-4.8,4.8]){
      // 每组横码和三根竖棂，以构件表达而不只依赖平面贴图。
      for(let j=-2;j<=2;j++){
        const c=x+j*.6;
        g.add(box(.5,.065,.09,M.beamRaw,c,2.9,-8.15));
        for(const d of [-.16,0,.16])g.add(box(.045,1.8,.08,M.beamRaw,c+d,2.9,-8.05));
      }
      for(const y of [2.35,3.45])g.add(box(3.1,.055,.08,M.beamRaw,x,y,-7.94));
    }
  });
  layer('正殿门额与砖墀头（推定）','补入识别用门额和简化砖墀头，不编造原庙楹联、捐资人名或纪年。',g=>{
    g.add(at(plane(2.1,.62,L.plaque),0,4.3,-8.67));
    for(const side of [-1,1])for(let i=0;i<3;i++)g.add(box(.6+i*.09,.18,.5+i*.12,M.brick,side*7.57,3.85+i*.22,-8.15));
  });
  for(const s of [-1,1])layer(`${s<0?'西':'东'}侧开放廊（推定）`,'补入开放式廊架以丰富院落，古图未能确认此廊；无特定配祀神名。',g=>{
    const p=new THREE.Group();
    p.add(box(10.2,.4,4.6,M.stone,0,.2,0));
    p.add(columnsRect(4.5,1.65,3,1,.4,2.9,.2,local));
    p.add(beamRect(4.5,1.65,3,1,2.95,.28,.22,local));
    p.add(gableRoof({half:4.8,w:2.3,y0:3.45,y1:4.7,axis:'x',thick:.16},grey));
    g.add(at(p,s*12.5,0,5,Math.PI/2));
  });
  layer('供案与神龛框架（陈设推定）','用无题字的空龛和供案表达祭祀空间；不擅自确定浑源马王神像形貌。',g=>{
    g.add(box(4.8,.35,1.3,M.stone,0,1.075,-15.4));
    for(const x of [-2.15,2.15])g.add(box(.22,2.6,.28,M.beamRaw,x,2.55,-15.65));
    g.add(box(4.6,.32,.5,M.beamRaw,0,3.98,-15.65));
    g.add(box(3.8,.22,1,M.beamRaw,0,1.95,-13.9));
    for(const x of [-1.5,1.5])for(const z of [-14.2,-13.6])g.add(box(.18,.9,.18,M.beamRaw,x,1.45,z));
    for(const x of [-1.25,1.25])g.add(cyl(.12,.3,M.stone,x,2.06,-13.9));
  });
  layer('廊前条石与排水边（设计推定）','院内条石、台明与排水边为可游览模型的场地细节，非考古遗迹。',g=>{
    for(const s of [-1,1])g.add(box(.28,.12,34,M.stone,s*9,.3,4));
  });
  return {layers};
}
export default {...core,build,era:'乾隆城图单院；蔚县马王庙形制类比复原',
  cam:{near:[45,39,66],targetY:1.5,explode:[60,95,110],explodeTargetY:24},shadowR:44};
