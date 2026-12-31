import {makeGuide} from './wenmiao-guide.js';
import * as T from 'three';
import {OrbitControls} from 'three/addons/controls/OrbitControls.js';
import {makeMaterials} from './materials.js';
import {loadBuilding} from './glb.js';
import temple from './buildings/wenmiao.js';
const views=[
 ['全院',[70,91,117],[5,0,-6],45,'据乾隆《浑源州志》学宫图复原。南祭北学，东有三祠，两侧为学官宅院。院落尺度、花木与陈设推定。'],
 ['入泮',[0,2.13,35.9],[0,2.9,22],59,'桥面石板、莲苞望柱和戟门竖匾参考今景。拖动旋转，滚轮缩放，方向键换景。'],
 ['砖券',[5.78,1.79,30.36],[0,.92,29],50,'2011 年发现砖砌弧形桥洞。参考报道的内径 0.9 米、外径 1.5 米推演露出水面的部分。'],
 ['泮池',[10.2,6.6,36.4],[.4,.48,28.7],52,'长圆池取形于学宫图。荷花、水位和栏板雕花属推定。'],
 ['大成殿',[1.2,4.38,15.08],[0,6.1,-9],75,'面阔五间，进深三间。27.6 × 14.6 米暂作柱网参考。屋顶形制记载不一，依实拍保留四坡轮廓。'],
 ['正脊',[5.8,14.3,-1.7],[1.1,12.85,-10],37,'依屋脊近照校正的黄绿琉璃、鸱吻和脊饰，侧背细节为推定。'],
 ['祀典',[.3,3.36,-3.3],[0,3.75,-12.7],67,'乾隆年间礼制推演。孔子居中，颜子、子思居东，曾子、孟子居西，外围分列十二哲。',1],
 ['先师',[.12,3.54,-6.76],[0,3.88,-13.21],62,'至圣先师孔子木主。祭案、香炉、烛台与高足豆按常制推定。',1],
 ['坐像比照',[.12,3.54,-6.76],[0,3.88,-13.21],62,'保留旧版孔子木雕习作供对比。造型为推想，乾隆场景默认采用木主。',1],
 ['东序',[6.35,3.25,-8.22],[11.68,3.1,-10.28],64,'东序六哲为闵损、冉雍、端木赐、仲由、卜商、有若。题签与龛式推定。',1],
 ['东庑',[24.1,2.12,-4.75],[28.5,1.91,-5.7],69,'两庑从祀先贤先儒。用类名示意，未按浑源名册逐人复原。',1],
 ['庭园',[-5.65,5.23,11.38],[-13.2,2.72,5.4],61,'两侧花圃避开祭祀中轴，松、柳与置石位置推定。'],
 ['明伦堂',[1.1,5.07,-23.42],[0,3.65,-36],78,'从圣殿往北进入州学，讲堂两边分列进德、修业两斋。'],
 ['讲席',[1,3.45,-32.21],[0,1.89,-38.41],79,'学官居北，生员向北听讲。书案、纸笔和经籍为教学情景推演。',1],
 ['敬一亭',[1.21,2.65,-47.81],[0,2.63,-52.7],68,'中央示意《敬一箴》碑，未摹刻未经核实的碑文。',1],
 ['尊经阁',[6,4.73,-55.95],[0,5.28,-66.8],79,'砖砌三孔窑洞承托上层藏书阁，东侧砖阶登楼。'],
 ['藏书',[.24,6.9,-65.21],[0,6.48,-69],81,'儒家经籍分类入橱，书函、版本与具体摆放均属推定。',1],
 ['东院',[30,44,55],[56,1,7],55,'按木刻图复原魁星楼、文昌阁及三祠，旧貌和体量推定。'],
 ['崇圣祠',[64,2.32,-10.57],[64,2.27,-14.5],60,'祀孔子上五代。名宦祠纪念地方官，乡贤祠纪念本地贤达。',1],
 ['学官宅',[56,2.09,-52.99],[55.6,1.52,-56.2],84,'东宅与西宅供学官起居，陈设按晋北书房与居室推演。',1],
 ['檐下',[3.24,2.45,-8.57],[7,6.21,-14.53],66,'檩、椽、梁与粉墙。室内颜色参照今景，彩画和构件尺寸未作测绘。',1],
 ['月台',[-3.4,2.84,8.35],[.4,2.84,1],52,'月台铺石，中央方炉参考今景轮廓，器形、纹样及摆放位置推定。'],
 ['书案',[1.6,2.47,-33.95],[1.76,1.71,-34.96],58,'书案上节录《论语》的学而、为政两篇。经籍、笔墨和桌凳为示意。',1],
 ['名宦祠',[69.93,2.27,-1],[73.87,2.15,-1],67,'纪念曾经造福浑源的地方官。没有核实本地入祀名录，暂以「名宦」类名标示。',1],
 ['乡贤祠',[64,2.27,9.71],[64,2.23,13.43],67,'纪念本地贤达。木主用「乡贤」类名示意，未擅填人名。',1],
 ['魁星楼',[50,6.08,41.49],[50,5.69,39],86,'魁星主科名，木主、供案和器物为场景推定。',1],
 ['文昌阁',[50,7.04,21.51],[50,6.64,19],84,'供奉文昌帝君。州志还记有张述龄像，因缺少像貌依据，暂未塑造。',1],
 ['雅乐',[4.45,3.13,-4.13],[5.53,2.82,-6.84],58,'东设编钟，西置编磬。乐器悬挂方式、件数和位置按祭孔情景推演。',1]
];
const $=q=>document.querySelector(q);
async function start(){
 const scene=new T.Scene(),camera=new T.PerspectiveCamera(48,1,.046,550);
 const renderer=new T.WebGLRenderer({antialias:true,alpha:true});
 renderer.setPixelRatio(Math.min(2,devicePixelRatio));renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFSoftShadowMap;
 renderer.shadowMap.autoUpdate=false;renderer.localClippingEnabled=true;
 document.body.prepend(renderer.domElement);
 const controls=new OrbitControls(camera,renderer.domElement);controls.maxDistance=280;
 const sun=new T.DirectionalLight(0xffefd7,2.4),sky=new T.HemisphereLight(0xfffaff,0xd1b995,1.54);
 sun.castShadow=true;sun.shadow.mapSize.set(3072,3072);sun.shadow.normalBias=.023;sun.shadow.bias=-.00015;sun.shadow.camera.far=350;
 scene.add(sun,sun.target,sky);
 const floor=new T.Mesh(new T.CircleGeometry(183,90),new T.MeshStandardMaterial({color:'#989276'}));
 floor.rotation.x=-Math.PI/2;floor.position.y=-.04;floor.receiveShadow=true;scene.add(floor);
 const lamps=Array.from({length:3},()=>new T.PointLight(0xffd49f,0,20,1.68));scene.add(...lamps);
 const M=makeMaterials(),{layers}=await window.__hunyuanLoadModel('wenmiao',url=>loadBuilding(temple,M,url),null);
 const mats=new Set(),statue=[],tablet=[];
 for(const {group} of layers){
   scene.add(group);group.traverse(o=>{
     if(o.userData.study)statue.push(o);
     if(o.name.startsWith('木主'))tablet.push(o);
     if(o.isMesh)[].concat(o.material).forEach(m=>mats.add(m));
   });
 }
 let idx=0,night=false,cut=false;
 const guide=makeGuide({camera,go:name=>show(views.findIndex(v=>v[0]===name))});
 const draw=()=>{
   renderer.render(scene,camera);
   guide.update({view:views[idx][0],cutX:cut?views[idx][2][0]:Infinity});
 };
 const buttons=views.map(([name],i)=>{const b=document.createElement('button');b.textContent=name;b.onclick=()=>show(i);$('nav').append(b);return b});
 function show(i,reset=true){
   idx=(i+views.length)%views.length;
   const [name,p,t,fov,,n]=views[idx],r=idx===0?102:n?17:36;
   $('h1').textContent=name==='全院'?'浑源州学':name;$('p').textContent=views[idx][4];
   buttons.forEach((b,j)=>b.setAttribute('aria-pressed',j===idx));
   buttons[idx].scrollIntoView({block:'nearest',inline:'nearest'});
   $('#night').setAttribute('aria-pressed',night);$('#cut').setAttribute('aria-pressed',cut);
   document.body.classList.toggle('night',night);
   statue.forEach(o=>o.visible=name==='坐像比照');tablet.forEach(o=>o.visible=name!=='坐像比照');
   const planes=cut?[new T.Plane(new T.Vector3(-1,0,0),t[0])]:[];
   mats.forEach(m=>{m.clippingPlanes=planes;m.clipShadows=true});
   sun.target.position.set(...t);sun.position.copy(sun.target.position).add(new T.Vector3(-.57,1,.75).multiplyScalar(r*1.72));
   Object.assign(sun.shadow.camera,{left:-r,right:r,top:r,bottom:-r});sun.shadow.camera.updateProjectionMatrix();
   sun.intensity=night?.27:2.33;sun.color.set(night?0x9abaff:0xffeed9);sky.intensity=night?.36:1.55;
   lamps.forEach((l,j)=>{l.position.set(t[0]+(j-1)*3.2,t[1]+1.7,t[2]+2.25);l.intensity=n?(night?16:21):night?55:0});
   camera.aspect=innerWidth/innerHeight;camera.fov=Math.min(105,Math.max(fov,2*Math.atan(Math.tan(fov*Math.PI/360)*1.46/camera.aspect)*180/Math.PI));camera.updateProjectionMatrix();
   if(reset){camera.position.set(...p);controls.target.set(...t)}
   renderer.shadowMap.needsUpdate=true;controls.update();draw();
   document.body.dataset.view=name;
 }
 controls.addEventListener('change',draw);
 $('#night').onclick=()=>{night=!night;show(idx,false)};
 $('#cut').onclick=()=>{cut=!cut;show(idx,false)};
 onkeydown=e=>{if(e.key==='ArrowRight'||e.key==='ArrowLeft')show(idx+(e.key==='ArrowRight'?1:-1))};
 onresize=()=>{renderer.setSize(innerWidth,innerHeight);show(idx,false)};
 renderer.setSize(innerWidth,innerHeight);show(location.hash?Math.max(0,views.findIndex(v=>v[0]===decodeURIComponent(location.hash.slice(1)))):1);
 if(new URLSearchParams(location.search).has('guide'))guide.readAll();
}
start().catch(e=>{$('p').textContent='载入失败 · '+e.message;console.error(e)});
