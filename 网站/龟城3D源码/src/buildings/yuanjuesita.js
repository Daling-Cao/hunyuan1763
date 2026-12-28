import muralImage from './yuanjue-mural.js';
import ceilingImage from './yuanjue-ceiling.js';
import { carvedStone, relief } from './yuanjue-relief.js';
import * as THREE from 'three';
import * as T from '../textures.js';
import { eaveRing, gableRoof } from '../roof.js';
import { box, cyl, columnsRect, beamRect, wallsRect, wallWithHoles, doorPair, openBays } from '../parts.js';

// 圆觉寺释迦舍利砖塔（俗称「小寺塔」）—— 石桥北巷
// 依据：
//   维基百科「圆觉寺砖塔」：九层密檐、高 30 余米、等边八角；基座高 4 米，四层砖雕（狮子兽面、莲瓣、乐伎舞伎及十余种乐器）；
//     塔身第一层八面仿木门窗：三面装饰门（北门有「妇人半掩门」浮雕），四面直棂窗。
//   中国网（新浪收藏 2015）：须弥座斗拱每边转角铺作一朵，束腰柱雕金刚力士，上置平座，平座斗拱五铺作双抄、用 45 度斜拱；
//     第一层正南开门通塔心室，残存明代壁画和游人题记；第二层以上八层低矮、急速上收，八角各设短柱，叠涩椽飞、檐瓦；
//     塔刹铁凤鸟首向西、随风旋转；明成化五年（1469）、万历四年（1576）、清咸丰九年（1859）修葺。
//   百度百科：莲花式铁刹；基座砖雕舞乐人像 40 个。携程游记：刹由覆钵、相轮、宝盖、圆光、宝珠组成，尖端立翔凤。
//   搜狐「新证｜浑源释迦塔」：顺治州志「金正隆三年僧玄真建」；塔第一层南面有「天会三年」（1125）题记，或早于方志所记。
//   寺院格局：乾隆《浑源州志》木刻图「圆觉寺」（本项目 古图/拼合/图07_圆觉寺.jpg）——南面三座门楼、塔居院中、
//     两侧长配殿紧贴塔身、塔后带前廊正殿、西侧独立跨院及大殿；遗产数据库/知乎：第九层突然增高，塔刹下设叠涩基座、
//     仰莲受花；古迹寻游博客：八、九层檐之间一圈塔形佛龛 16 个；直奉战争时奉军破坏，后日军拆毁殿宇山门。
// 塔心为原点，南向 +Z。院落仍按州志木刻推估。
const OCT = Math.PI / 8;                 // 让八角形的一个面正对南方
const R1 = 3.8, YB = 4.62, H1 = 4.45;
const EAVES = [4.85,4.47,4.35,4.22,4.04,3.83,3.59,3.32,2.88];
const rEave = i => EAVES[i];
const NU = EAVES.length - 1;                            // 第一层以上的密檐层数
const at = (o, x = 0, y = 0, z = 0, ry = 0) => { o.position.set(x, y, z); o.rotation.y = ry; return o; };
const apo = r => r * Math.cos(OCT);      // 外接圆半径 → 边心距
const faceDir = k => new THREE.Vector3(Math.sin(k * Math.PI / 4), 0, Math.cos(k * Math.PI / 4)); // 第 k 面朝向（0 = 南）

function canvasTex(w, h, draw, repeat = false) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  if (repeat) t.wrapS = t.wrapT = THREE.RepeatWrapping;
  return t;
}
const rng = seed => { let s = seed; return () => ((s = s * 16807 % 2147483647) - 1) / 2147483646; };
// 灰缝沉暗、砖面色差、局部风化。以固定种子同时生成色彩与凹凸。
function masonry(base,seed) {
  const size=768, random=rng(seed);
  const height=document.createElement('canvas');
  height.width=height.height=size;
  const b=height.getContext('2d');
  const map=canvasTex(size,size,(g,W,H)=>{
    g.fillStyle='#77675b'; g.fillRect(0,0,W,H);
    b.fillStyle='#454545'; b.fillRect(0,0,W,H);
    for(let row=0; row<24; row++){
      for(let j=0;j<6;j++){
        const x=j*128+(row%2)*64,y=row*32;
        const tone=(random()-.5)*23;
        g.fillStyle='rgb('+base.map(c=>Math.round(c+tone)).join(',')+')';
        const v=162+random()*46|0;
        b.fillStyle='rgb('+[v,v,v].join(',')+')';
        for(const t of [x,x-W]) {
          g.fillRect(t+1,y+1,126,30);
          b.fillRect(t+1,y+1,126,30);
        }
      }
    }
    const color=g.getImageData(0,0,W,H), relief=b.getImageData(0,0,W,H);
    for(let y=0;y<H;y++) for(let x=0;x<W;x++){
      const i=(y*W+x)*4, grain=(random()-.5)*29;
      const patina=5*Math.sin(Math.PI*2*(x+2*y)/W+Math.sin(x*Math.PI*8/W)*2)
        +4*Math.cos(Math.PI*2*(4*x-y)/W)+grain;
      for(let c=0;c<3;c++){
        color.data[i+c]+=patina;
        relief.data[i+c]+=grain;
      }
    }
    g.putImageData(color,0,0); b.putImageData(relief,0,0);
  },true);
  const bump=new THREE.CanvasTexture(height);
  bump.wrapS=bump.wrapT=THREE.RepeatWrapping;
  return {map,bump};
}

// 塔心室图像为推定复原，不是文物照片。室内题材依据
// https://www.iwenbo.fun/index.php/index/heritage/3339.html ，不推定可读题记。
function paintMaterials(K,std){
  function pigment(src){
    const map=new THREE.Texture();
    map.colorSpace=THREE.SRGBColorSpace;
    map.anisotropy=8;
    if(typeof Image!=='undefined'){
      const image=new Image();
      image.src=src;
      map.userData.ready=image.decode().then(()=>{
        map.image=image;
        map.needsUpdate=true;
      });
    }
    return map;
  }
  const walls=pigment(muralImage);
  K.mural=std({map:walls,color:0x74675c,roughness:.98,side:THREE.BackSide});
  K.caisson=std({map:pigment(ceilingImage),color:0x706256,roughness:.98});
  K.floral=std({map:walls,color:0xbda891,roughness:.93});
  K.lacquer=std({color:0x713b2c,roughness:.9});
  K.gilt=std({color:0xad8049,roughness:.83});
  K.green=std({color:0x405952,roughness:.94});
  for(const mat of [K.green,K.gilt,K.lacquer]){
    mat.map=K.clay.map;
    mat.bumpMap=K.clay.bumpMap;
    mat.bumpScale=.055;
    mat.userData.worldUV=.36;
  }
}

function chamber(g,K){
  const R=1.75, D=apo(R), bottom=YB+.16, height=3.05, ledge=bottom+height;
  // 内侧观看时反转圆柱的水平 UV；逐个校准画幅分界，避免转角切到人物。
  const room=new THREE.CylinderGeometry(R,R,height,7,1,true,OCT,14*OCT);
  const cuts=[0,324,632,916,1253,1544,1854,2172];
  const uv=room.attributes.uv;
  for(let i=0;i<uv.count;i++) uv.setX(i,cuts[7-i%8]/2172);
  g.add(at(new THREE.Mesh(room,K.mural),0,bottom+height/2,0));
  g.add(oct(R,R,.17,YB-.01,K.carve));
  g.add(oct(1.2,1.2,.31,bottom,K.brick));
  g.add(oct(1.23,1.23,.055,bottom+.31,K.carve));

  // 花卉纹从同一幅画的上缘取得，保持斗栱和枋的色调、磨损一致。
  function paintedBlock(f,w,h,d,x,y,z,u,span){
    const m=box(w,h,d,K.floral,x,y,z);
    const uv=m.geometry.attributes.uv;
    for(let i=0;i<uv.count;i++) uv.setXY(i,u+uv.getX(i)*span,.934+.058*uv.getY(i));
    f.add(m);
  }
  faces(g,R,ledge,(f,k,w)=>{
    f.add(box(2*w,.52,.085,K.lacquer,0,.255,.035));
    for(const dy of [0,.15,.46]) f.add(box(2*w,.024,.145,K.gilt,0,dy,-.023));
    paintedBlock(f,2*w,.133,.116,0,.075,-.02,.016+k*.044,.21);
    for(const x of [-w,0]){
      const arm=at(new THREE.Group(),x,.157,0,x===0?0:-OCT);
      f.add(arm);
      arm.add(box(.19,.084,.22,K.green,0,.042,-.067));
      paintedBlock(arm,.48,.074,.134,0,.123,-.134,.25,.13);
      for(const s of [-1,1]) arm.add(box(.09,.063,.133,K.gilt,s*.179,.19,-.138));
      arm.add(box(.11,.098,.37,K.lacquer,0,.174,-.161));
      arm.add(box(.132,.012,.39,K.gilt,0,.128,-.161));
      arm.add(box(.163,.012,.188,K.gilt,0,.001,-.07));
      for(const s of [-1,1]){
        arm.add(box(.102,.017,.152,K.lacquer,s*.179,.219,-.138));
        arm.add(box(.114,.018,.137,K.gilt,s*.22,.373,-.298));
      }
      paintedBlock(arm,.59,.077,.119,0,.259,-.298,.58,.164);
      for(const x2 of [-.22,0,.22]) arm.add(box(.108,.076,.126,K.green,x2,.33,-.298));
    }
  });
  // 八角转圆，折线收进，天花中心从下方可见。
  const top=ledge+.525;
  g.add(oct(1.78,1.78,.061,top,K.lacquer));
  for(const [r,y,t,m] of [[1.38,0,.055,K.green],[1.317,.028,.024,K.gilt],
    [1.275,.076,.052,K.lacquer],[1.217,.085,.016,K.gilt]]){
    const ring=new THREE.Mesh(new THREE.TorusGeometry(r,t,8,96),m);
    ring.rotation.x=Math.PI/2;
    ring.position.y=top-y;
    g.add(ring);
  }
  const disk=new THREE.CircleGeometry(1.227,96);
  disk.rotateX(Math.PI/2);

  g.add(at(new THREE.Mesh(disk,K.caisson),0,top-.073,0));
  for(let i=0;i<48;i++){
    const a=i*Math.PI/24;
    oval(g,K.gilt,Math.sin(a)*1.276,top-.131,Math.cos(a)*1.276,.019,.013,.019);
  }
}

function mats(M) {
  const std = o => { const m = new THREE.MeshStandardMaterial(o); M._all && M._all.push(m); return m; };
  const K = { relief:std(carvedStone()) };
  const brick = T.brickTexture([124, 119, 112]);
  K.brick = std({ map: brick.map, bumpMap: brick.bump, bumpScale: 1.2, roughness: 0.95 });           // 最下面的素砖台：青灰
  for(const [name,base,seed] of [['body',[188,153,122],31],['carve',[139,113,94],62]]) {
    const {map,bump}=masonry(base,seed);
    K[name]=std({map,bumpMap:bump,bumpScale:.21,roughness:.96});
    K[name].userData.tile=true;
    K[name].userData.worldUV=1.94;
  }
  const weather=canvasTex(512,512,(g,w,h)=>{
    const random=rng(843),img=g.createImageData(w,h);
    for(let i=0;i<w*h;i++){
      const x=i%w,y=i>>9;
      const v=236+5*Math.cos((x+y*2)*Math.PI/64+Math.sin(y*Math.PI/16))
        +4*Math.sin(x*Math.PI/8)*Math.cos(y*Math.PI/8)+(random()-.5)*53;
      img.data.set([Math.min(255,v+3),v,v-2,255],i*4);
    }
    g.putImageData(img,0,0);
  },true);
  for(const [name,color] of Object.entries({clay:'#ae8e75',sand:'#c4a78b',roofRoll:'#675f58',edge:'#83766a'})){
    K[name]=std({color,roughness:.91});
    if(name==='clay'||name==='sand'||name==='edge'){
      K[name].map=weather;
      K[name].bumpMap=weather;
      K[name].bumpScale=.096;
      K[name].userData.worldUV=.89;
    }
  }
  const tile = T.tileTexture([74, 68, 62]);
  K.tile = std({ map: tile.map, bumpMap: tile.bump, bumpScale: 2, roughness: 0.8, side: THREE.DoubleSide });
  K.under = std({ color: '#51463c', roughness: 0.95 });
  K.dg = std({ color: '#7a6652', roughness: 0.95 });        // 砖雕斗拱
  K.tierWall = std({ color: '#665848', roughness: 0.95 });  // 密檐之间的矮墙
  K.col = std({ color: '#a88c68', roughness: 0.95 });       // 角柱
  K.brick.userData.tile = true; K.tile.userData.tile = true;
  paintMaterials(K,std);
  K.iron = std({ color: '#3a3836', roughness: 0.5, metalness: 0.65 });
  K.ironRust = std({ side: THREE.DoubleSide, color: '#5a4434', roughness: 0.6, metalness: 0.4 });
  K.bronze = std({ color: '#5f6a4c', roughness: 0.45, metalness: 0.6 });
  K.figure = std({ color: '#7a6c5e', roughness: 0.95 });
  return K;
}

// 八角棱柱/棱台（UV 按米计，砖、瓦贴图不被拉伸）
function oct(rBot, rTop, h, y0, mat, open = false) {
  const geo = new THREE.CylinderGeometry(rTop, rBot, h, 8, 1, open);
  if (mat.userData.tile) { const uv = geo.attributes.uv, per = 16 * Math.max(rBot, rTop) * Math.sin(OCT); for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * per / 2, uv.getY(i) * h / 2); }
  const m = new THREE.Mesh(geo, mat); m.rotation.y = OCT; m.position.y = y0 + h / 2; return m;
}

// 八角屋檐：叠涩（几层外挑的砖）+ 斜坡瓦面 + 八个翘角 + 风铃
function eave(g, K, M, rBody, rOut, y, corbel, slope, bells, rTop = rBody * 0.97) {

  for (let i = 0; i < corbel; i++) { const rr = rBody + (rOut - rBody) * 0.55 * (i + 1) / corbel; g.add(oct(rr, rr, 0.13, y + i * 0.13, K.under)); }
  const yt = y + corbel * 0.13;
  tileCourses(g,K,rOut,rTop,yt,slope);
  g.add(oct(rOut-.135, rOut-.135, 0.12, yt, K.under));                                   // 檐口
  g.add(oct(rOut + 0.015, rTop, slope, yt + 0.12, K.tile, true));                // 瓦面
  for (let k = 0; k < 8; k++) {
    const a = (k + 0.5) * Math.PI / 4, cx = Math.sin(a) * rOut, cz = Math.cos(a) * rOut;  // 角在两面之间
    const ridge = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.1, Math.hypot(rOut - rTop, slope) + 0.2, 6), K.under);
    const mid = new THREE.Vector3(Math.sin(a) * (rOut + rTop) / 2, yt + 0.12 + slope / 2 + 0.06, Math.cos(a) * (rOut + rTop) / 2);
    ridge.position.copy(mid); ridge.lookAt(new THREE.Vector3(Math.sin(a) * rTop, yt + 0.12 + slope + 0.06, Math.cos(a) * rTop)); ridge.rotateX(Math.PI / 2); g.add(ridge);
    const tip = new THREE.Mesh(new THREE.ConeGeometry(0.08, 0.3, 6), K.under); tip.position.set(cx * 1.02, yt + 0.16, cz * 1.02); tip.rotation.set(Math.cos(a) * 1.2, 0, -Math.sin(a) * 1.2);   // 檐角只微微起翘（照片）
    g.add(tip);
    if (bells) {
      const b = new THREE.Group();
      b.add(at(new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.25, 4), K.bronze), 0, -0.12, 0));
      const lip = [[.014,0],[.045,-.019],[.059,-.046],[.069,-.143],[.092,-.175],
        [.092,-.19],[.078,-.19],[.056,-.149],[.04,-.054],[.014,-.025]];
      const bell = new THREE.LatheGeometry(lip.map(([r,y])=>new THREE.Vector2(r,y)),10);
      b.add(at(new THREE.Mesh(bell,K.bronze),0,-.238,0));
      b.add(cyl(.009,.17,K.iron,0,-.494,0,6));
      slab(b,[[0,-.47],[.047,-.56],[0,-.66],[-.047,-.56]],.011,.005,K.bronze);
      b.position.set(cx * 1.0, yt, cz * 1.0); g.add(b);
    }
  }
  return yt + 0.12 + slope;
}


// 实景对照（携程浑源圆觉寺，航拍及立面）：
// https://dimg04.c-ctrip.com/images/0100b12000n9ai44qA379_W_750_0.jpg
// https://dimg04.c-ctrip.com/images/1mh3n12000nyqnu788796_W_640_10000.jpg
// 按塔高约30米估算，非测绘。局部 +Z 为出墙方向。
function faces(g, radius, y, fn) {
  for (let k = 0; k < 8; k++) {
    const n = faceDir(k), f = new THREE.Group();
    g.add(at(f, n.x * apo(radius), y, n.z * apo(radius), k * OCT * 2));
    fn(f, k, radius * Math.sin(OCT));
  }
}

function slab(f, points, depth, z, mat, bevel = 0) {
  const shape = new THREE.Shape(points.map(([x,y]) => new THREE.Vector2(x,y)));
  const geo = new THREE.ExtrudeGeometry(shape, {depth, bevelEnabled: !!bevel,
    bevelSegments: 1, bevelSize: bevel, bevelThickness: bevel});
  geo.translate(0,0,z - depth);
  T.boxUV(geo, 1.65);
  const m = new THREE.Mesh(geo,mat);
  f.add(m);
  return m;
}

function oval(f, m, x,y,z, a,b,c, tilt=0) {
  const o = new THREE.Mesh(new THREE.SphereGeometry(1,8,6),m);
  o.scale.set(a,b,c);
  o.rotation.z = tilt;
  f.add(at(o,x,y,z));
  return o;
}

function rod(f, m, a,b,r, sides=6) {
  const start = new THREE.Vector3(...a), end = new THREE.Vector3(...b);
  const v = end.clone().sub(start);
  const o = new THREE.Mesh(new THREE.CylinderGeometry(r,r,v.length(),sides),m);
  o.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),v.normalize());
  o.position.lerpVectors(start,end,.5);
  f.add(o);
}

// 券门砌体分段作楔，南门通向塔心，另三面券洞收进墙内。
function portal(f,k,w,K) {
  const s = 1.96, r = .69, depth = k === 0 ? apo(R1)-apo(1.75)+.04 : .34;
  const polar = (a,d) => [Math.cos(a)*d,s+Math.sin(a)*d];
  const arc = Array.from({length:25},(_,i)=>polar(i*Math.PI/24,r));
  slab(f,[[w,0],[w,H1],[-w,H1],[-w,0],[-r,0],...arc.slice().reverse(),[r,0]],.32,0,K.body);
  if (!k) {
    // 收窄到内八角的南面，避免穿过斜面壁画。
    for(const sign of [-1,1]) f.add(box(.2,s,depth-.31,K.carve,sign*(r+.10),s/2,-(depth+.31)/2));
    slab(f,[[r,s+1],[-r,s+1],...arc.slice().reverse()],depth-.31,-.31,K.carve);
    f.add(box(1.4,.08,depth,K.carve,0,.04,-depth/2));
  } else {
    slab(f,[[-r,0],...arc.slice().reverse(),[r,0]],.09,-depth,K.carve);
    if(k===4){
      // 假门为整片砖雕，背衬封口，浮雕下缘嵌入门槛。尺寸按照片比例推定。
      f.add(box(1.2,1.72,.23,K.carve,0,.86,-.225));
      relief(f,K.relief,19,0,.895,-.112,1.12,1.57,.132,112);
      for(const sign of [-1,1]){
        f.add(box(.106,1.75,.22,K.sand,sign*.59,.875,-.09));
        f.add(box(.12,.104,.21,K.clay,sign*.302,1.727,.016));
      }
    }else{
      f.add(box(1.22,1.73,.024,K.under,0,.87,-.312));
      for (const sign of [-1,1]) {
        const leaf = new THREE.Group();
        f.add(at(leaf,sign*.55,0,-.17));
        leaf.add(box(.537,1.59,.07,K.clay,-sign*.274,.82,0));
        for(const y of [.12,.55,1.05,1.51]) {
          leaf.add(box(.53,.052,.04,K.dg,-sign*.275,y,.052));
          for(let i=0;i<5;i++) oval(leaf,K.sand,-sign*(.065+i*.104),y,.08,.028,.028,.02);
        }
        const ring = new THREE.Mesh(new THREE.TorusGeometry(.056,.013,5,12),K.ironRust);
        leaf.add(at(ring,-sign*.445,.88,.082));
        f.add(box(.095,1.75,.15,K.sand,sign*.59,.875,-.12));
      }
    }
    f.add(box(1.29,.115,.18,K.sand,0,1.76,-.1));
  }
  for (let i=0;i<24;i++) {
    const a=i*Math.PI/24+.003, b=(i+1)*Math.PI/24-.003;
    slab(f,[polar(a,r),polar(a,.92),polar(b,.92),polar(b,r)],.12,.115,i%4?K.clay:K.sand,.004);
    const [x,y]=polar((a+b)/2,.804);
    const petal=relief(f,K.relief,i%2?15:11,x,y,.117,.102,.196,.03,12);
    petal.rotation.z=(a+b)/2-Math.PI/2;
  }
  for(const d of [.7,.915]){
    const trim=new THREE.Mesh(new THREE.TorusGeometry(d,.024,6,36,Math.PI),K.sand);
    f.add(at(trim,0,s,.137));
  }
  for(const sign of [-1,1]){
    f.add(box(.16,.103,.22,K.sand,sign*.977,s,.064));
    f.add(box(.07,1.36,.05,K.clay,sign*1.155,.76,.019));
    f.add(box(.42,.075,.08,K.sand,sign*1.01,1.45,.04));
  }
  f.add(box(1.54,.12,.58,K.clay,0,.065,.01));
  // 券顶小龛
  f.add(box(.46,.59,.056,K.under,0,3.257,.02));
  for(const sign of [-1,1]) f.add(box(.064,.60,.145,K.sand,sign*.21,3.26,.084));
  for(const y of [2.96,3.56]) f.add(box(.58,.073,.23,K.clay,0,y,.098));
  relief(f,K.relief,17,0,3.26,.051,.365,.507,.079,44);
  slab(f,[[-.32,3.61],[.32,3.61],[.21,3.69],[-.21,3.69]],.29,.256,K.sand,.012);
  oval(f,K.clay,0,3.761,.092,.084,.085,.079);
}


// 同层重复件使用 GPU 实例。带非等比父级缩放的雕塑可能产生剪切，保留其原始网格。
function batchDetails(root) {
  root.updateMatrixWorld(true);
  const bins = new Map(), panels=new Map();
  root.traverse(o=>{
    if(!o.isMesh || o.material.userData.tile || !o.visible) return;
    const geo=o.geometry, p=geo.parameters;
    const m=o.matrixWorld.clone();
    if(geo.type==='PlaneGeometry' && o.material.normalMap){
      if(!panels.has(geo)) panels.set(geo,[]);
      panels.get(geo).push([o,m]);
      return;
    }
    let key=geo.type;
    if(key==='BoxGeometry') m.scale(new THREE.Vector3(p.width,p.height,p.depth));
    else if(key==='CylinderGeometry' && p.radiusTop===p.radiusBottom && !p.openEnded){
      m.scale(new THREE.Vector3(p.radiusTop,p.height,p.radiusBottom));
      key+=p.radialSegments;
    } else if(key==='SphereGeometry' && p.widthSegments===8 && p.heightSegments===6 && p.thetaLength===Math.PI){
      m.scale(new THREE.Vector3().setScalar(p.radius));
    } else return;
    const a=new THREE.Vector3(), b=new THREE.Quaternion(), c=new THREE.Vector3();
    m.decompose(a,b,c);
    const check=new THREE.Matrix4().compose(a,b,c);
    if(check.elements.some((v,i)=>Math.abs(v-m.elements[i])>1e-6)) return;
    key+=o.material.uuid;
    if(!bins.has(key)) bins.set(key,[]);
    bins.get(key).push([o,m]);
  });
  for(const [geo,list] of panels){
    if(list.length<2) continue;
    const instances=new THREE.InstancedMesh(geo,list[0][0].material,list.length);
    list.forEach(([o,m],i)=>{ instances.setMatrixAt(i,m); o.removeFromParent(); });
    root.add(instances);
  }
  for(const list of bins.values()){
    if(list.length<24) continue;
    const {geometry,material}=list[0][0];
    const geo=geometry.type==='BoxGeometry'?new THREE.BoxGeometry():
      geometry.type==='SphereGeometry'?new THREE.SphereGeometry(1,8,6):
      new THREE.CylinderGeometry(1,1,1,geometry.parameters.radialSegments);
    const instances=new THREE.InstancedMesh(geo,material,list.length);
    list.forEach(([o,m],i)=>{ instances.setMatrixAt(i,m); o.removeFromParent(); });
    root.add(instances);
  }
}

function storey(g,K) {
  faces(g,R1,YB,(f,k,w)=>{
    if(k%2===0) portal(f,k,w,K);
    else {
      const W = 1.64, h = .88, y = 1.99;
      f.add(box(2*w,H1,.21,K.body,0,H1/2,-.25));
      for(const sign of [-1,1]){
        const end = y+sign*h/2;
        const span = sign===1 ? H1-end : end;
        f.add(box(2*w,span,.16,K.body,0,end+sign*span/2,-.08));
        f.add(box(w-W/2,h,.16,K.body,sign*(w+W/2)/2,y,-.08));
        f.add(box(W+.19,.091,.18,K.clay,0,end,.024));
        f.add(box(sign>0?W+.28:W+.12,.057,.225,K.sand,0,end+sign*.068,.048));
        f.add(box(.084,h,.157,K.clay,sign*W/2,y,-.004));
        for(const sy of [-1,1]) f.add(box(.089,.078,.018,K.under,sign*1.069,y+sy*.606,.007));
      }
      f.add(box(W,h,.023,K.under,0,y,-.129));
      for(let j=-5;j<=5;j++){
        const x=j*.139;
        f.add(box(.076,h,.099,K.clay,x,y,-.047));
        f.add(box(.032,h,.039,K.sand,x,y,.011));
      }
      f.add(box(.72,.42,.04,K.sand,0,.907,.014));
      relief(f,K.relief,13,0,.907,.031,.66,.367,.032,36);
    }
    for(const sign of [-1,1]) f.add(box(.06,3.99,.062,K.sand,sign*(w-.24),2.057,.022));
    f.add(box(2*w-.35,.067,.08,K.sand,0,4,.023));
    f.add(cyl(.159,4.14,K.clay,w,0,0,14));
    for(const y of [.08,.213,3.946,4.062]) f.add(cyl(.193,.09,K.sand,w,y,0,12));
  });
  g.add(oct(R1+.08,R1+.08,.18,YB+4.1,K.carve));
  g.add(oct(R1+.17,R1+.17,.11,YB+4.28,K.clay));
  g.add(oct(R1,R1,.1,YB+H1-.1,K.body));
}

// 壸门内采用浅浮雕，形态为照片可辨轮廓的近似。
function reliefBand(g,K,radius,y,h,music) {
  g.add(oct(radius,radius,h,y,K.carve));
  faces(g,radius,y,(f,k,w)=>{
    const panel = w*.74;
    for(const sign of [-1,1]){
      const p=new THREE.Group();
      f.add(at(p,sign*w*.506,h*.5,.014));
      p.scale.set(panel,h,.95);
      if(music){
        p.scale.x=.86;
        p.position.x=sign*.938;
      }
      // 壸门内缘用连续曲线构造，两侧收腰，顶端作三瓣。
      const path=new THREE.Path();
      path.moveTo(.335,-.493);
      path.bezierCurveTo(.47,-.28,.473,.256,.32,.256);
      path.lineTo(.226,.242);
      path.quadraticCurveTo(.236,.416,.116,.366);
      path.quadraticCurveTo(.058,.339,0,.395);
      const side=path.getPoints(8).map(v=>[v.x,v.y]);
      const outline=[[-.50,-.493],[-.50,.493],[.50,.493],[.50,-.493],
        ...side,...side.slice(0,-1).reverse().map(([x,y])=>[-x,y])];
      slab(p,outline,.159,.148,K.clay,.006);
      const motif=music ? [[0,1],[2,4],[3,7],[5,6],[1,4],[6,0],[7,2],[4,3]][k][sign<0?0:1]
        : sign<0?8:9;
      relief(p,K.relief,motif,0,-.047,.012,.895,.901,.129,60);
      for(const d of [-1,1]) relief(p,K.relief,13,d*.439,-.31,.144,.112,.31,.033,12);
    }
    for(const x of [0,w]){
      const pillar=at(new THREE.Group(),x,0,0,x?OCT:0);
      f.add(pillar);
      pillar.add(box(.322,h,.195,K.clay,0,h/2,.095));
      if(music){
        if(x){
          // 转角处力士屈膝，双手扶膝，肩上承托。
          pillar.add(box(.435,.826,.215,K.carve,0,h*.5,.087));
          relief(pillar,K.relief,20,0,h*.5,.195,.44,.786,.118,62);
          for(const sy of [.028,.965]) pillar.add(box(.465,.069,.31,K.clay,0,h*sy,.146));
          f.add(box(.173,.80,.211,K.carve,-w+.309,h*.5,.073));
          relief(f,K.relief,24,-w+.309,.386,.18,.165,.597,.061,29);
        }else{
          pillar.add(box(.46,.79,.198,K.clay,0,h*.5,.096));
          relief(pillar,K.relief,21,0,h*.5,.196,.48,.821,.101,64);
          for(const d of [-1,1]){
            f.add(box(.303,.824,.205,K.carve,d*.379,h*.5,.075));
            relief(f,K.relief,d<0?22:23,d*.379,.275,.179,.300,.437,.066,38);
          }
        }
      }else{
        for(const sy of [.083,.894]) pillar.add(box(.39,.115,.26,K.sand,0,h*sy,.122));
        relief(pillar,K.relief,16,0,h*.5,.191,.317,h*.49,.054,44);
      }
    }
    if(music){

      f.add(box(2*w,.102,.127,K.clay,0,-.045,.279));
      for(let j=0;j<6;j++) relief(f,K.relief,14,w*((j+.5)/3-1),-.045,.341,w/3,.105,.027,16);
    }
  });
}

function brackets(g,K,R,y,scale) {
  faces(g,R,y,(f,k,w)=>{
    for(const j of [-1,0,1,2]){
      const set=new THREE.Group();
      f.add(at(set,j*w/2,0,0,j===2?OCT:0));
      set.scale.setScalar(scale);
      set.add(box(.32,.147,.374,K.dg,0,.071,.07));
      for(const level of [0,1]){
        const Y=.144+level*.318, z=.267+level*.263;
        const arm=new THREE.Group();
        set.add(at(arm,0,Y,z));
        slab(arm,[[-.39,.18],[-.39,.113],[-.29,.108],[-.241,.046],[-.128,0],
          [.128,0],[.241,.046],[.29,.108],[.39,.113],[.39,.18]],.164,.084,K.clay,.009);
        for(const x of [-.297,.297]){
          arm.add(box(.134,.052,.142,K.dg,x,.209,0));
          arm.add(box(.177,.083,.193,K.clay,x,.273,0));
        }
        const jump=new THREE.Group();
        set.add(at(jump,0,Y,z,Math.PI/2));
        slab(jump,[[-.18,.225],[-.18,.144],[-.115,.115],[-.079,.062],[.046,0],
          [.598,0],[.598,.225]],.154,.077,K.clay,.012);
        arm.add(box(.173,.095,.189,K.sand,0,.27,.078));
      }
    }
  });
}

// 两层椽头、筒瓦和瓦当都由实体构成。每面按两端边宽插值，靠角处不越出斜脊。
function tileCourses(g,K,rOut,rTop,yt,slope){
  faces(g,rOut,yt,(f,k,w)=>{
    const n=Math.round(2*w/.184), inset=apo(rOut-rTop);
    for(let i=0;i<n;i++){
      const x=w*((2*i+1)/n-1);
      const tail=x*rTop/rOut;
      f.add(box(.091,.123,.419,K.dg,x,-.054,-.251));
      f.add(box(.082,.096,.312,K.clay,x,.051,-.142));
      rod(f,K.roofRoll,[x,.138,.059],[tail,.141+slope,-inset],.054,7);
      rod(f,K.edge,[x,.129,.079],[x,.129,.034],.064,9);
    }
  });
}


// 简化的殿（已毁的寺院建筑用）
function hall(o, M) {
  const g = new THREE.Group(); const yb = o.base;
  const MW = { ...M, column: M.wood, caihua0: M.wood, caihua1: M.beamRaw, band: M.beamRaw, tile: M.tileGrey, ridge: M.ridgeGrey, eaveEdge: M.eaveGrey };
  g.add(box(2 * o.hx + 1.4, yb, 2 * o.hz + 1.4, M.stone, 0, yb / 2, 0));
  // 台基高过一步，就在开门的开间前后砌踏步（步行时能走上去）
  if (yb > 0.45) {
    const bw = 2 * o.hx / o.bx, n = Math.ceil(yb / 0.3), mid = Math.floor(o.bx / 2);
    const fr = o.doors ? o.doors[0] : (o.solid && !o.solid({ ang: 0, i: mid }) ? [mid] : []), bk = o.doors ? o.doors[1] : [];
    for (const [list, sg] of [[fr, 1], [bk, -1]]) for (const i of list) for (let k = 0; k < n; k++)
      g.add(box(bw * 0.8, yb * (n - k) / n, 0.32, M.stone, -o.hx + (i + 0.5) * bw, yb * (n - k) / n / 2, sg * (o.hz + 0.7 + 0.16 + k * 0.32)));
  }
  g.add(columnsRect(o.hx, o.hz, o.bx, o.bz, yb, o.colH, 0.22, MW));
  { const w = wallsRect(o.hx, o.hz, o.bx, o.bz, yb + 0.1, o.colH - 0.6, MW, { solidSides: o.solid }); const mid = Math.floor(o.bx / 2); openBays(w, o.hx, o.hz, o.bx, yb + 0.1, o.colH - 0.7, M.gateDoor, o.solid({ ang: 0, i: mid }) ? [] : [mid], []); g.add(w); }   // 正中一间的门敞开
  g.add(beamRect(o.hx, o.hz, o.bx, o.bz, yb + o.colH - 0.42, 0.42, 0.26, MW));
  const y0 = yb + o.colH;
  if (o.xieshan) {
    g.add(eaveRing({ WoX: o.hx + 1.4, WoZ: o.hz + 1.4, WiX: o.hx - 0.6, WiZ: o.hz - 0.9, yo: y0 + 0.3, yi: y0 + 1.1, flare: 0.45, lift: 0.5 }, MW));
    g.add(gableRoof({ half: o.hx - 0.7, w: o.hz - 0.5, y0: y0 + 1.05, y1: y0 + 2.6, axis: 'x' }, MW));
  } else g.add(gableRoof({ half: o.hx + 0.3, w: o.hz + 1.3, y0: y0 + 0.15, y1: y0 + 0.15 + (o.hz + 1.3) * 0.55, axis: 'x', thick: 0.2 }, MW));
  return g;
}

function build(M, K = mats(M)) {   // K 可以从外面传进来（导出 GLB 时要知道哪个材质叫什么）
  const layers = [];
  const Lay = (name, desc, fn) => { const g = new THREE.Group(); g.name = name; fn(g); layers.push({ group: g, name, desc }); };

  Lay('圆觉寺院落（已毁）', '圆觉寺俗称「小寺」（永安寺是「大寺」）。这组寺院照乾隆《浑源州志》（1763）的木刻图「圆觉寺」复原：前面并排三座小门楼，塔立在院子正中，两侧各一排长长的配殿紧贴着塔，塔后是带前廊的正殿；寺的西边另有一个带围墙的跨院，院里一座大殿。先是直奉战争时军队进驻、大肆破坏，1930 年代末日军又把殿宇、山门全部拆毁，只剩砖塔。殿堂的尺寸是按图估的。', g => {
    const wall = (x0, z0, x1, z1, h = 3.2) => { const l = Math.hypot(x1 - x0, z1 - z0), ang = Math.atan2(x1 - x0, z1 - z0); g.add(at(box(0.7, h, l, M.wall), (x0 + x1) / 2, h / 2, (z0 + z1) / 2, ang)); g.add(at(box(1.1, 0.3, l + 0.3, M.ridgeGrey), (x0 + x1) / 2, h + 0.15, (z0 + z1) / 2, ang)); };
    const MW = { ...M, tile: M.tileGrey, ridge: M.ridgeGrey, eaveEdge: M.eaveGrey };
    // 尺度按木刻图量：塔高约 31 米 ≈ 图上 670 像素 → 主院宽约 48 米；配殿离塔约 8 米，正殿宽约 22 米
    const XW = 24, ZF = 27, ZB = -32;                 // 主院东西半宽、南墙、北墙
    g.add(box(2 * XW, 0.12, ZF - ZB, M.paving, 0, 0.06, (ZF + ZB) / 2));
    g.add(box(20, 0.12, 34, M.paving, -XW - 10, 0.06, -15));
    const tr = new THREE.Shape(); tr.moveTo(-14, 0); tr.lineTo(14, 0); tr.lineTo(17, 4.5); tr.lineTo(-17, 4.5); tr.lineTo(-14, 0);
    const tg = new THREE.ExtrudeGeometry(tr, { depth: 0.4, bevelEnabled: false }); tg.rotateX(Math.PI / 2); tg.translate(0, 0.4, ZF + 0.1); g.add(new THREE.Mesh(tg, M.stone));
    g.add(box(3.2, 0.06, ZF - 7, M.path, 0, 0.13, (ZF + 7) / 2));            // 山门到塔的甬道
    g.add(box(3.2, 0.06, 9, M.path, 0, 0.13, -11.5));                        // 塔到正殿
    // 主院院墙：北、东、西；西墙中段开小门通西跨院
    wall(XW, ZF, XW, ZB); wall(-XW, ZB, XW, ZB); wall(-XW, ZF, -XW, -14); wall(-XW, -17.5, -XW, ZB);
    const sgate = (x, z, ry) => { const sg = new THREE.Group(); sg.add(wallWithHoles(3.4, 3.4, 1.6, [{ x: 0, w: 1.5, h: 2.4 }], M.brick, T.boxUV)); { const dp = doorPair(1.5, 2.4, M.gateDoor, 1.35, 0.1); dp.position.z = 0.5; sg.add(dp); } sg.add(gableRoof({ half: 1.9, w: 1.3, y0: 3.4, y1: 4.4, axis: 'x' }, MW)); g.add(at(sg, x, 0, z, ry)); };
    sgate(-XW, -15.75, -Math.PI / 2);
    // 南面：三座门楼 + 连墙
    const gates = [[-9, 4.4, 0.95], [0, 5.4, 1.1], [9, 4.4, 0.95]];
    const edges = [-XW]; for (const [x, w] of gates) edges.push(x - w / 2, x + w / 2); edges.push(XW);
    for (let i = 0; i < edges.length; i += 2) wall(edges[i], ZF, edges[i + 1], ZF, 2.8);
    for (const [x, w, s2] of gates) {
      const gh = new THREE.Group(), H = 4.0 * s2, d = 2.6;
      const sh = new THREE.Shape(); sh.moveTo(-w / 2, 0); sh.lineTo(w / 2, 0); sh.lineTo(w / 2, H); sh.lineTo(-w / 2, H); sh.lineTo(-w / 2, 0);
      const hole = new THREE.Path(), aw = w * 0.24, sp = H * 0.48; hole.moveTo(-aw, 0); hole.lineTo(-aw, sp); hole.absarc(0, sp, aw, Math.PI, 0, true); hole.lineTo(aw, 0); hole.lineTo(-aw, 0); sh.holes.push(hole);
      const geo = new THREE.ExtrudeGeometry(sh, { depth: d, bevelEnabled: false }); geo.translate(0, 0, -d / 2); geo.computeVertexNormals(); T.boxUV(geo, 2); gh.add(new THREE.Mesh(geo, M.brick));
      { const dp = doorPair(2 * aw, sp + aw * 0.8, M.gateDoor, 1.35, 0.12); dp.position.z = 0.4; gh.add(dp); }   // 门扇向寺里推开
      gh.add(box(w * 0.45, 0.4, 0.08, M.plaqueBlank, 0, H * 0.86, d / 2 + 0.05));
      gh.add(eaveRing({ WoX: w / 2 + 1.0, WoZ: d / 2 + 0.9, WiX: w / 2 - 0.5, WiZ: 0.5, yo: H + 0.1, yi: H + 0.8, flare: 0.45, lift: 0.55 }, MW));
      gh.add(gableRoof({ half: w / 2 - 0.55, w: 0.55, y0: H + 0.75, y1: H + 1.7, axis: 'x' }, MW));
      g.add(at(gh, x, 0.4, ZF));
    }
    // 东西配殿：两排长殿，前檐一排廊柱，面朝院心，与塔之间留出宽阔的院子
    for (const sx of [-1, 1]) {
      const pd = hall({ hx: 17, hz: 3.0, bx: 9, bz: 2, base: 0.7, colH: 3.8, solid: e => e.ang !== 0 }, M);
      pd.children[2].scale.z = 0.767; pd.children[2].position.z = -0.7;          // 前墙退进去，前檐柱外留出廊子
      g.add(at(pd, sx * 19.5, 0, 3.0, sx > 0 ? -Math.PI / 2 : Math.PI / 2));
    }
    // 正殿：五开间，前出廊，歇山顶，前有踏步
    const zd = -23.5; const main = hall({ hx: 11, hz: 4.2, bx: 5, bz: 2, base: 1.2, colH: 4.8, xieshan: true, solid: e => !(e.ang === 0 && e.i >= 1 && e.i <= 3) }, M);
    main.add(columnsRect(11, 5.6, 5, 1, 1.2, 4.8, 0.22, { ...M, column: M.wood })); g.add(at(main, 0, 0, zd));
    for (let i = 0; i < 5; i++) g.add(box(5, 1.2 * (5 - i) / 5, 0.4, M.stone, 0, 0.6 * (5 - i) / 5, zd + 6.5 + i * 0.4));
    // 西跨院：在主院西北，独立院墙，南墙开门，院里一座坐北朝南的大殿
    const XW2 = -XW - 20;
    wall(XW2, 2, XW2, ZB); wall(XW2, ZB, -XW, ZB); wall(XW2, 2, -XW - 11.8, 2); wall(-XW - 8.2, 2, -XW, 2);
    sgate(-XW - 10, 2, 0);
    g.add(at(hall({ hx: 7.5, hz: 3.8, bx: 5, bz: 2, base: 1.0, colH: 4.4, xieshan: true, solid: e => !(e.ang === 0 && e.i >= 1 && e.i <= 3) }, M), -XW - 10, 0, -22));
    g.add(box(2.4, 0.06, 15, M.path, -XW - 10, 0.13, -9));
  });

  Lay('素砖台与第一道束腰（狮子兽面）', '塔最下面是一圈一人多高的青灰色素砖台，微微往里收。台上是须弥座的第一道「束腰」：每一面正中雕一个兽面，两边各卧一头狮子，上下用几层砖一层层挑出来（叫「叠涩」），最上面压一圈莲瓣。', g => {
    g.add(oct(5.35,5.35,.24,0,K.brick));
    g.add(oct(5.25,5.12,.91,.24,K.brick));
    g.add(oct(5.17,5.17,.105,1.15,K.carve));
    g.add(oct(5.09,4.76,.155,1.255,K.carve));
    reliefBand(g,K,4.61,1.41,.63,false);
    g.add(oct(4.79,4.96,.21,2.04,K.carve));
    faces(g,4.94,2.13,(f,k,w)=>{
      for(let i=0;i<16;i++){
        const x=w*((i+.5)/8-1);
        const petal=relief(f,K.relief,15,x,0,-.047,w/8,.214,.103,12);
        petal.rotation.x=.64;
      }
    });
    g.add(oct(5.04,5.04,.132,2.25,K.carve));
    const y=2.382;
    const sec = new THREE.Mesh(new THREE.PlaneGeometry(10.3, y), M.section); at(sec, -0.02, y / 2, 0, Math.PI / 2); sec.name = 'section'; sec.visible = false; g.add(sec);
  });

  Lay('第二道束腰（乐伎舞伎）', '再往上是第二道束腰：每一面开两个「壸门」（花瓣形的小龛），龛里雕有乐伎或舞伎，八面合起来有几十位——有的甩长袖跳舞，有的抱琵琶、敲羯鼓、吹横笛，能认出编钟、排箫、古琴、檀板、腰鼓等十几种乐器，是研究北方民族歌舞的好材料。壸门之间立着雕花的小柱，转角的柱子雕成金刚力士，用肩膀扛着上面的平座。', g => {
    g.add(oct(4.97,4.55,.218,2.382,K.carve));
    reliefBand(g,K,4.34,2.6,.89,true);
    g.add(oct(4.64,4.64,.12,3.49,K.carve));
    g.add(oct(4.57,4.42,.09,3.61,K.clay));
  });

  Lay('平座斗拱', '须弥座顶上用砖做出一圈「平座」，像一圈挑出去的阳台，下面全靠砖雕的斗拱托着。每面三朵补间、转角各一朵，转角处用 45 度斜着伸出的斜拱，这是辽金时代的特色做法。照片上平座顶面是光的，没有栏杆。', g => {
    g.add(oct(4.16,4.16,.72,3.7,K.carve));
    faces(g,4.16,3.7,(f,k,w)=>{
      for(const d of [-1,1]) relief(f,K.relief,13,d*w*.27,.202,-.003,.46,.398,.071,24);
    });
    brackets(g,K,4.19,3.70,.924);
    g.add(oct(4.9,4.97,.10,4.42,K.carve));
    g.add(oct(4.99,4.99,.1,4.52,K.clay));
    g.add(oct(R1+.18,R1+.09,.12,YB,K.body));
  });

  Lay('第一层塔身（门窗）', '塔身第一层最高，约四米半，砖已经风化成土黄色。八面都用砖雕仿木门窗：四个正面是券门——正南是真门，可以走进塔心室；东、西、北三面是假门，北面那扇雕成半开着，门缝右侧雕着一位妇人（「妇人半掩门」）。北门浮雕依照现状照片复原，尺寸及风化缺损处的轮廓为推定。每座券门上面还有一方带小屋檐的题记龛。四个斜面是破子棂窗，窗上有两个小方孔，窗下嵌一块小方板。转角立着砖砌的圆柱，柱头上架阑额。明代成化五年（1469）知州关宗修塔时，把题记刻在碣上嵌进塔身。', g => {
    storey(g,K);
    for (const s of [-1, 1]) { const start = s > 0 ? 2.65 : 0; const sec = new THREE.Mesh(new THREE.PlaneGeometry(apo(R1) - 1.7, H1-start), M.section); at(sec, -0.02, YB + (H1+start) / 2, s * (apo(R1) + 1.7) / 2, Math.PI / 2); sec.name = 'section'; sec.visible = false; g.add(sec); }
  });

  Lay('塔心室与明代壁画', '南券门通入八角塔心室。内壁有佛教人物壁画，斗栱和枋绘花卉，上承圆形彩绘藻井。此处七壁画面、人物排列、藻井纹样和色彩为依据文字记载所作的推定复原，尚无原壁逐面照片可供核对。', g => {
    chamber(g,K);
  });

  const rBodyT = i => rEave(i) - (1.05 - 0.03 * i);
  let yTop;
  Lay('第一层斗拱与大檐', '第一层塔身顶上出挑一圈又大又密的砖雕斗拱，一朵挨着一朵，托起最宽大的第一层塔檐。檐角只是微微上翘，角下挂着风铃，风一吹叮当作响。', g => {
    const y0 = YB + H1 - 0.18;
    g.add(oct(R1,R1,.93,y0,K.carve));
    brackets(g,K,R1,y0,1.186);
    g.add(oct(R1 + .88, R1 + .92, 0.18, y0 + 0.92, K.carve));                  // 撩檐枋
    yTop = eave(g, K, M, R1 + .92, rEave(0), y0 + 1.1, 2, 0.55, true, rBodyT(1));
  });

  Lay('二至九层密檐', '第二层往上，塔身一下子变得很矮，一层紧挨一层，檐与檐之间只露出一条窄窄的砖墙，越往上收得越快，塔檐层层叠叠——这就是「密檐塔」。每层都用砖叠出椽子、飞椽，再铺檐瓦。据文字记载，最上面一层塔身稍高，一圈砌着 16 个小小的塔形佛龛。', g => {
    let y = yTop;
    for (let i = 1; i <= NU; i++) {
      const last = i === NU, r = rBodyT(i), hb = last ? 0.95 : 0.42;
      if (last) for (let k = 0; k < 16; k++) {
        const a = k * Math.PI / 8, n = new THREE.Vector3(Math.sin(a), 0, Math.cos(a)), d = (k % 2 ? r : apo(r)) * 0.98 + 0.02;
        const ni = new THREE.Group();
        ni.add(box(0.4, 0.5, 0.14, K.dg, 0, 0.3, 0));
        ni.add(at(new THREE.Mesh(new THREE.PlaneGeometry(0.2, 0.3), K.under.clone()), 0, 0.28, 0.075)); ni.children[1].material.color.set('#241d17');
        ni.add(at(new THREE.Mesh(new THREE.ConeGeometry(0.28, 0.26, 4), K.under), 0, 0.68, 0)); ni.children[2].rotation.y = Math.PI / 4;
        ni.position.set(n.x * d, y + 0.05, n.z * d); ni.rotation.y = a; g.add(ni);
      }
      g.add(oct(r, r * 0.995, hb, y, K.carve));
      for (let k = 0; k < 8; k++) { const a = (k + 0.5) * Math.PI / 4; g.add(cyl(0.1, hb, K.tierWall, Math.sin(a) * (r - 0.02), y, Math.cos(a) * (r - 0.02), 8)); }
      y = eave(g, K, M, r, rEave(i), y + hb, 3, 0.5, i % 2 === 1, last ? r * 0.92 : rBodyT(i + 1));
    }
    yTop = y;
  });

  Lay('塔顶与刹座', '最上面一层檐收成一个八角攒尖的塔顶，顶上用砖一层层叠出刹座，托住铁刹。', g => {
    const r = rBodyT(NU) * 0.92;
    g.add(oct(r + 0.05, 0.55, 1.5, yTop - 0.02, K.tile, true));
    for (let k = 0; k < 8; k++) { const a = (k + 0.5) * Math.PI / 4; const ridge = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.09, Math.hypot(r - 0.5, 1.5), 6), K.under); ridge.position.set(Math.sin(a) * (r + 0.55) / 2, yTop + 0.78, Math.cos(a) * (r + 0.55) / 2); ridge.lookAt(new THREE.Vector3(0, yTop + 1.5 + 0.9, 0)); ridge.rotateX(Math.PI / 2); g.add(ridge); }
    yTop += 1.46;
    for (const [rr, h] of [[0.75, 0.22], [0.6, 0.22]]) { g.add(oct(rr, rr, h, yTop, K.carve)); yTop += h; }   // 刹座
  });

  Lay('铁刹', '刹座上是铁铸的塔刹：最下面是仰莲式的「受花」和覆钵，上面托着一只镂空的大铁球（圆光），再往上一根细细的刹杆，穿着宝盖和宝珠，直指天空。', g => {
    let y = yTop;
    const lotus = new THREE.Mesh(new THREE.CylinderGeometry(0.62, 0.34, 0.32, 16), K.iron); lotus.position.y = y + 0.16; g.add(lotus);
    for (let i = 0; i < 10; i++) { const a = i / 10 * Math.PI * 2; const p = new THREE.Mesh(new THREE.SphereGeometry(0.16, 8, 6), K.iron); p.scale.set(0.6, 1, 0.35); p.position.set(Math.cos(a) * 0.56, y + 0.3, Math.sin(a) * 0.56); p.rotation.y = -a; g.add(p); }
    y += 0.32;
    const bowl = new THREE.Mesh(new THREE.SphereGeometry(0.36, 14, 8, 0, Math.PI * 2, 0, Math.PI / 2), K.iron); bowl.position.y = y; g.add(bowl); y += 0.3;
    for(let i=0;i<8;i++){
      const n=faceDir(i+.5);
      const points=[[2.86,-3.015],[1.74,-2.16],[.94,-1.13],[.355,1.055]];
      for(let j=1;j<points.length;j++){
        const pos=([r,h])=>[n.x*r,y+h,n.z*r];
        rod(g,K.iron,pos(points[j-1]),pos(points[j]),.016);
      }
    }
    g.add(cyl(0.05, 5.19, K.iron, 0, y, 0, 8));                                   // 刹杆
    const RS = 0.5; y += 0.2 + RS;                                             // 镂空铁球：几道经圈、纬圈
    for (let i = 0; i < 4; i++) { const m = new THREE.Mesh(new THREE.TorusGeometry(RS, 0.03, 5, 24), K.iron); m.rotation.y = i * Math.PI / 4; m.position.y = y; g.add(m); }
    for (const [dy, rr] of [[0, RS], [0.3, 0.4], [-0.3, 0.4]]) { const m = new THREE.Mesh(new THREE.TorusGeometry(rr, 0.03, 5, 24), K.iron); m.rotation.x = Math.PI / 2; m.position.y = y + dy; g.add(m); }
    g.add(at(new THREE.Mesh(new THREE.SphereGeometry(0.16, 10, 8), K.ironRust), 0, y, 0));
    y += RS + 0.45;
    const um = new THREE.Mesh(new THREE.ConeGeometry(0.34, 0.16, 12, 1, true), K.iron); um.position.y = y; g.add(um);          // 宝盖
    for(const dy of [.59,1.31]){
      g.add(cyl(.42,.055,K.iron,0,y+dy,0,20));
      g.add(cyl(.119,.215,K.ironRust,0,y+dy-.08,0,10));
    }
    oval(g,K.iron,0,y+2.69,0,.153,.188,.153);
    y += 0.45; g.add(box(0.5, 0.03, 0.03, K.iron, 0, y, 0)); g.add(box(0.03, 0.03, 0.5, K.iron, 0, y, 0));                     // 十字横杆
    y += 0.4; for (const rr of [0.1, 0.07]) { const sph = new THREE.Mesh(new THREE.SphereGeometry(rr, 10, 8), K.iron); sph.position.y = y; g.add(sph); y += 0.3; }
    yTop = yTop + 0.62 + 5.19;
  });

  Lay('铁凤凰（候风鸟）', '刹杆顶上立着一只铁铸的凤凰，平时头朝西。它能随风转动，指出风从哪里来，也能引雷。这样的「候风鸟」实物非常少见，被认为是我国保存最古老的风向标之一。（模型里它会慢慢随风转。）', g => {
    const ph = new THREE.Group();
    const body = new THREE.Mesh(new THREE.SphereGeometry(0.22, 12, 8), K.ironRust); body.scale.set(1.7, 0.9, 0.8); ph.add(body);
    const neck = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([new THREE.Vector3(0.3, 0.05, 0), new THREE.Vector3(0.5, 0.3, 0), new THREE.Vector3(0.48, 0.55, 0)]), 12, 0.06, 6), K.ironRust); ph.add(neck);
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.09, 10, 8), K.ironRust); head.position.set(0.52, 0.6, 0); ph.add(head);
    const beak = new THREE.Mesh(new THREE.ConeGeometry(0.035, 0.14, 6), K.ironRust); beak.rotation.z = -Math.PI / 2; beak.position.set(0.66, 0.6, 0); ph.add(beak);
    const crest = new THREE.Mesh(new THREE.ConeGeometry(0.03, 0.18, 5), K.ironRust); crest.position.set(0.48, 0.74, 0); crest.rotation.z = 0.5; ph.add(crest);
    for (const s of [-1, 1]) { const sh = new THREE.Shape(); sh.moveTo(0, 0); sh.quadraticCurveTo(-0.2, 0.25, -0.55, 0.32); sh.quadraticCurveTo(-0.3, 0.1, -0.35, 0.0); sh.lineTo(0, 0); const w = new THREE.Mesh(new THREE.ExtrudeGeometry(sh,{depth:.021,bevelEnabled:false}), K.ironRust); w.position.set(0.1, 0.05, s * 0.12); w.rotation.x = s * 0.5; ph.add(w); }
    for (let i = 0; i < 3; i++) { const sh = new THREE.Shape(); sh.moveTo(0, 0); sh.quadraticCurveTo(-0.5, 0.05 + i * 0.08, -1.0, 0.25 + i * 0.12); sh.lineTo(-0.95, 0.15 + i * 0.12); sh.quadraticCurveTo(-0.45, -0.02 + i * 0.05, 0, -0.06); const tl = new THREE.Mesh(new THREE.ExtrudeGeometry(sh,{depth:.021,bevelEnabled:false}), K.ironRust); tl.position.set(-0.3, 0, (i - 1) * 0.05); ph.add(tl); }
    for (const s of [-1, 1]) ph.add(at(new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 0.22, 4), K.ironRust), s * 0.03, -0.25, 0));
    // 头朝西（-x）：凤凰模型头朝 +x，转 180°
    const pivot = new THREE.Group(); pivot.add(ph); ph.rotation.y = Math.PI; ph.position.y = 0.35; pivot.position.y = yTop;
    const t0 = performance.now();
    body.onBeforeRender = () => { const t = (performance.now() - t0) / 1000; pivot.rotation.y = 0.5 * Math.sin(t * 0.21) + 0.25 * Math.sin(t * 0.53); };
    g.add(pivot);
  });

  for(const l of layers.slice(1)) batchDetails(l.group);
  layers.forEach(l => l.group.traverse(o => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } }));
  return { layers, height: yTop + 1 };
}

export default {
  mats: mats,                 // 这座建筑自己的材质（加载 GLB 时按名字换回来）
  walkStart: [0, 0, 33],              // 步行游览的出发点（本地坐标）
  id: 'yuanjuesita',
  name: '圆觉寺塔',
  era: '金正隆三年（1158）建（或更早）；寺毁于 1930 年代末，塔现存，全国重点文物保护单位',
  rotY: 0,
  footprint: [-46, -34, 26, 33],   // 寺院实际占地（本地坐标 x0, z0, x1, z1），民居要让开
  aliases: ['yuanjuesi'],       // 寺院也做在这个模型里，名录里的「圆觉寺」同样算已重建
  cutAxis: 'x',                 // 沿南北中线剖开，看塔心室
  build,
  cam: { near: [-17, 16, 44], targetY: 15.4, explode: [-56, 56, 104], explodeTargetY: 28 },
  nightLights: { r: 14, h: 20 },
  // 夜景灯串：每层塔檐檐口 [外接圆半径, 高度]（本地坐标，和上面 build 的算法一致）
  nightRings() {
    const out = [];
    let yt = YB + H1 - 0.18 + 1.1 + 2 * 0.13; out.push([rEave(0), yt]); let y = yt + 0.12 + 0.55;
    for (let i = 1; i <= NU; i++) { const hb = i === NU ? 0.95 : 0.42; yt = y + hb + 3 * 0.13; out.push([rEave(i), yt]); y = yt + 0.12 + 0.5; }
    return out;
  },
  shadowR: 60,
};


