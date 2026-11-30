import * as THREE from 'three';
import {box,cyl,wallWithHoles} from './parts.js';
import {gableRoof} from './roof.js';
import {shopStyle,shopRoof,shopPorch,shopDetails} from './shopDetails.js';
import {plaqueTexture,boxUV} from './textures.js';
import {shopGoods} from './shopInterior.js';
import {footprint} from '../民居样板/src/plan.js';

// 独立街区景点。清末至民国前期商业街的场景复原，不是逐户实测图。
// 方位取西门以西；街长、铺面、店址与导览门架均为设计推定。
// 进西关街（东口）头几家改成玩法用的店：兵器铺、成衣铺、甲胄铺（摆设和买卖在 game.js）
const SPECIAL={'-1,17':'兵器铺','1,17':'成衣铺','-1,16':'甲胄铺'};
export function buildWestStreet(scene,M,doors=null,baked){
  const root=new THREE.Group();root.name='西关街 · 整体街区（推定复原）';scene.add(root);
  const Z=18,shops=[],stalls=[],vendorSpots=[],pedestrianRoutes=[];
  const grey={...M,tile:M.tileGrey,ridge:M.ridgeGrey,ridgeGold:M.ridgeGrey,eaveEdge:M.eaveGrey,gable:M.brick,bofeng:M.beamRaw};
  const cloth=new THREE.MeshStandardMaterial({color:'#a77e55',roughness:1,side:THREE.DoubleSide});M._all.push(cloth);
  const lantern=new THREE.MeshStandardMaterial({color:'#b8613b',emissive:'#6b290b',emissiveIntensity:.25,roughness:.85});M._all.push(lantern);
  const signMats=new Map();
  const plaque=t=>{if(!signMats.has(t)){const m=new THREE.MeshStandardMaterial({map:plaqueTexture(t),roughness:.8});M._all.push(m);signMats.set(t,m);}return signMats.get(t);};
  const place=(g,x,y,z,ry=0)=>{g.position.set(x,y,z);g.rotation.y=ry;root.add(g);return g;};
  function label(g,t,x,y,z,w=3.3){const m=new THREE.Mesh(new THREE.PlaneGeometry(w,.85),plaque(t));m.position.set(x,y,z);m.name=t+'招牌';m.userData.shopSign=true;g.add(m);}
  function roof(g,hx,hz,y){const r=gableRoof({half:hx,w:hz+1,y0:y,y1:y+hz*.42,axis:'x',thick:.15},grey);r.children.splice(-2,2);g.add(r);}
  function jar(g,x,z){g.add(cyl(.4,.8,M.brickDark,x,.19,z));g.add(cyl(.28,.09,M.wood,x,.99,z));}
  function table(g,x,z){g.add(box(2.8,.16,1.8,M.beamRaw,x,1.18,z));for(const a of [-1.1,1.1])for(const b of [-.6,.6])g.add(box(.12,.85,.12,M.beamRaw,x+a,.68,z+b));for(const s of [-1,1])g.add(box(2.7,.35,.48,M.wood,x,.38,z+s*1.5));}
  // 铺子：2026-11-19 起换成民居样板的铺面房型（远近切换、开门、碰撞都由 minju.js 管）。
  // 排法照原来：南北两排各 18 个铺位，每 18 米一家，经营种类的顺序也照原来；
  // 原来的木作铺、面食铺、油盐铺没有对应的新房型，分别换成染坊、茶馆、油坊。门脸退后深浅不一，错落着来。
  const KIND={'杂货铺':'zahuo','布铺':'bu','食肆':'fanguan','客店':'ke','米粮铺':'liang','油盐铺':'you','鞋铺':'xie','铁器铺':'tie','茶食铺':'chashi','粮铺':'liang','酒铺':'jiu','木作铺':'ran','面食铺':'chaguan','兵器铺':'bingqi','成衣铺':'chengyi','甲胄铺':'jiazhou'};
  const types=['杂货铺','布铺','食肆','客店','米粮铺','油盐铺','鞋铺','食肆','铁器铺','茶食铺','布铺','杂货铺','客店','食肆','粮铺','酒铺','木作铺','面食铺'];
  KIND['醋坊'] = 'cu';
  const lots=[],anchors=new THREE.Group();anchors.name='西关玩法店摆设';root.add(anchors);
  let rs=4242;const rnd=()=>(rs=(rs*16807)%2147483647)/2147483647;let lastSet=-1;
  const backs={'-1':[], '1':[]};
  for(let side=-1;side<=1;side+=2)for(let i=0;i<18;i++){
    const special = SPECIAL[`${side},${i}`];
    const regular = types[(i + (side > 0 ? 4 : 0)) % types.length];
    const title = special || (side > 0 && regular === '油盐铺' ? '醋坊' : regular);
    const k = KIND[title], key = 's_' + k, bx = baked.boxes[key];
    let set;do set=[0,0.5,1.1,1.8][Math.floor(rnd()*4)];while(set===lastSet);lastSet=set;
    const ry=side>0?Math.PI:0,dir=-side;   // 北排（side=-1）门朝南，南排门朝北
    const cx=-916+i*18+(rnd()-.5)*1.6,front=Z+dir*-(12.9+set);   // 门脸那条线的 z
    const lcx=(bx.x0+bx.x1)/2;
    const x=side>0?cx+lcx:cx-lcx, z=side>0?front+bx.z1:front-bx.z1;
    const fp=footprint(bx,x,z,ry,.15);
    const lot={key,x,z,ry,zone:'shop',fp,street:'西关街',title};lots.push(lot);
    const back=side>0?z-bx.z0:z+bx.z0;backs[side].push(back);
    // 屋里的范围（平房铺面：门脸在本地 z=0，往后是屋里）
    const hx=(bx.x1-bx.x0)/2-1.0,dz0=(bx.hz0??bx.z0)+0.9,hz=-dz0/2,cz=dz0/2,base=0.46;
    const c=Math.cos(ry),sn=Math.sin(ry),W2=(lx,lz)=>[x+lx*c+lz*sn,z-lx*sn+lz*c];
    const ic=W2(0,cz),fr=W2(0,1.6);
    let group=null;
    if(special){group=new THREE.Group();group.name=title+'（摆设）';group.position.set(ic[0],0,ic[1]);group.rotation.y=ry;anchors.add(group);}
    const cs=[W2(-hx,0),W2(hx,0),W2(-hx,dz0),W2(hx,dz0)],rx=cs.map(p=>p[0]),rz=cs.map(p=>p[1]);
    shops.push({kind:title,x:ic[0],z:ic[1],hx,hz,upper:title==='客店',dir,special:!!special,group,base,front:new THREE.Vector3(fr[0],.18,fr[1]),
      rect:[Math.min(...rx),Math.min(...rz)-1,Math.max(...rx),Math.max(...rz)+1]});
    if(i%3===1){const v=W2(bx.x1-1.0,bx.z1+0.9);vendorSpots.push({x:v[0],z:v[1],yaw:ry});}
  }
  // 街后头：两排院子（原来是几座低矮库房），坐北朝南，院门朝外
  const homes=['nongjia','sanhe','yijin','nongjia','sanhe','liangjin','nongjia','yaoyuan','sanhe','nongjia','yijin','sanhe','nongjia','sanhe'];
  for(const side of [-1,1]){
    let x=-928,n=side>0?3:0;const edge=side<0?Math.min(...backs[side])-3.5:Math.max(...backs[side])+3.5;
    while(true){const key=homes[n++%homes.length],bx=baked.boxes[key],w=bx.x1-bx.x0;if(x+w>-578)break;
      const lx=x-bx.x0,lz=side<0?edge-bx.z1:edge-bx.z0;lots.push({key,x:lx,z:lz,ry:0,zone:'guan2',fp:footprint(bx,lx,lz,0,.15),street:'西关街后'});x+=w+1+rnd()*2.5;}
  }
  // 连续主街与人行铺地，西端和东端均留回转空地。
  root.add(box(400,.1,14,M.paving,-750,.07,Z));
  for(const s of [-1,1])root.add(box(400,.1,5.6,M.stone,-750,.14,Z+s*9.85));
  // 四处临时棚摊在端部宽地，不封堵主街。
  for(const x of [-940,-562])for(const s of [-1,1]){
    const g=new THREE.Group();for(const a of [-2.4,2.4])g.add(cyl(.1,2.7,M.beamRaw,a,.16,-1.5));
    g.add(box(5.4,.12,3.5,cloth,0,2.95,0));g.add(box(4.6,.15,1.7,M.wood,0,1.2,0));
    for(const a of [-1.8,1.8])g.add(box(.15,.85,.15,M.beamRaw,a,.68,0));
    for(const a of [-1.4,0,1.4])g.add(cyl(.35,.35,M.wood,a,1.3,0));place(g,x,0,Z+s*15);stalls.push(g);
  }
  // 新设导览门架：不冒充旧时牌楼。
  for(const s of [-1,1])root.add(cyl(.18,5.4,M.beamRaw,-576,.1,Z+s*7.6));
  root.add(box(.4,.28,16,M.beamRaw,-576,5.4,Z));
  const guide=new THREE.Mesh(new THREE.PlaneGeometry(4.2,1),plaque('西关街'));guide.rotation.y=Math.PI/2;guide.position.set(-575.7,4.7,Z);root.add(guide);
  root.traverse(o=>{if(o.isMesh&&!o.parent?.name?.includes('货架')){o.castShadow=true;o.receiveShadow=true;}});
  for(const z of [Z-2,Z+2])for(const span of [[-925,-814],[-808,-694],[-688,-580]])pedestrianRoutes.push({a:new THREE.Vector3(span[0],.15,z),b:new THREE.Vector3(span[1],.15,z)});
  return {root,shops,stalls,vendorSpots,pedestrianRoutes,lots,center:new THREE.Vector3(-750,0,Z),entry:new THREE.Vector3(-570,.15,Z),
    nearestShop(x,z){let best=null,d=5;for(const s of shops){const n=Math.hypot(s.front.x-x,s.front.z-z);if(n<d){d=n;best=s;}}return best;}};
}
