import * as THREE from 'three';
import {OrbitControls} from 'three/addons/controls/OrbitControls.js';
import {makeMaterials} from './materials.js';
import {loadBuilding} from './glb.js';
import tower from './buildings/yuanjuesita.js';

const views = {
  '全塔':[22,13,55,14.4],
  '南门':[2,5.1,11,6.6],
  '直棂窗':[7.3,6,7.3,6.6],
  '北门':[0,6.44,-9.6,6.44],
  '须弥座':[.25,2.84,8,2.97],
  '左龛':[-.94,3.04,5.57,3.04],
  '右龛':[.94,3.04,5.57,3.04],
  '狮子':[.90,1.71,5.77,1.71],
  '花板':[0,3.04,5.75,3.04],
  '力士':[2.38,3.05,5.75,3.05],
  '斗拱':[2.4,6.6,10,9.95],
  '密檐':[7,17,21,17],
  '壁画':[0,6.42,.37,6.42],
  '细看':[0,6.8,.4,6.8],
  '藻井':[0,6,.01,8.2],
  '塔刹':[6,27.5,13,27.1]
};

async function preview(){
  const scene=new THREE.Scene();
  const camera=new THREE.PerspectiveCamera(38,1,.04,180);
  const renderer=new THREE.WebGLRenderer({antialias:true,alpha:true});
  renderer.setPixelRatio(Math.min(2,devicePixelRatio));
  renderer.shadowMap.enabled=true;
  renderer.shadowMap.type=THREE.PCFSoftShadowMap;
  document.body.prepend(renderer.domElement);
  const controls=new OrbitControls(camera,renderer.domElement);
  controls.maxDistance=105;
  controls.minDistance=.5;
  controls.screenSpacePanning=true;
  const sun=new THREE.DirectionalLight(0xffefd9,2.5);
  sun.castShadow=true;
  sun.shadow.mapSize.set(2048,2048);
  sun.shadow.normalBias=.012;
  Object.assign(sun.shadow.camera,{left:-14,right:14,top:21,bottom:-21,near:1,far:80});
  sun.target.position.set(0,15,0);
  scene.add(sun,sun.target,new THREE.HemisphereLight(0xfffaff,0xffe6d5,1.42));
  const file=location.protocol==='file:';
  const {layers,source}=await loadBuilding(tower,makeMaterials(),file?null:'models/yuanjuesita.glb?v=__VER__','__VER__');
  for(const layer of layers.slice(1)) scene.add(layer.group);
  const render=()=>renderer.render(scene,camera);
  controls.addEventListener('change',render);
  const compass=document.createElement('aside');
  compass.innerHTML='<button aria-label="上一面">‹</button><span></span><button aria-label="下一面">›</button>';
  document.body.append(compass);
  let current,side=0,wall=3;
  const axis=new THREE.Vector3(0,1,0);
  const rotate=step=>{
    if(['壁画','细看'].includes(current.textContent)) wall=(wall+step+7)%7;
    else side=(side+step+8)%8;
    show(current);
  };
  compass.firstElementChild.onclick=()=>rotate(-1);
  compass.lastElementChild.onclick=()=>rotate(1);
  addEventListener('keydown',e=>{
    if(!compass.hidden && ['ArrowLeft','ArrowRight'].includes(e.key)) rotate(e.key==='ArrowLeft'?-1:1);
  });
  const lamp=new THREE.PointLight(0xfff0e2,6,5);
  lamp.position.set(0,6.44,0);
  scene.add(lamp);
  const paint=layers.find(l=>l.name.startsWith('塔心室')).group;
  const pigments=new Map();
  paint.traverse(o=>{
    if(o.isMesh && o.material.map?.userData.ready) pigments.set(o.material,o.material.color.clone());
  });
  await Promise.all([...pigments.keys()].map(m=>m.map.userData.ready));
  function show(button){
    current=button; document.querySelector('header').hidden=button.textContent!=='全塔';
    const [x,y,z,h]=views[button.textContent];
    const factor=Math.max(1,.55/camera.aspect);
    camera.position.set(x*factor,y,z*factor);
    const close=['左龛','右龛','狮子','力士','花板'].includes(button.textContent);
    if(close){
      const offset=button.textContent==='狮子'?4.35:4.16;
      camera.position.set(x,y,offset+(z-offset)*Math.max(1,1.28/camera.aspect));
      controls.target.set(button.textContent==='力士'?1.72:x,h,offset);
    }else controls.target.set(0,h,0);
    if(button.textContent==='北门') controls.target.set(0,h,-3.5);
    const detail=button.textContent==='细看';
    const wallView=button.textContent==='壁画'||detail, overhead=button.textContent==='藻井';
    const inside=wallView||overhead;
    const label=document.querySelector('output');
    label.hidden=!inside;
    label.textContent=overhead?'圆形藻井 · 推定复原':'塔心室壁画 · 推定复原';
    camera.fov=overhead?Math.max(66,Math.atan(.65/camera.aspect)*360/Math.PI):detail?43:wallView?70:38;
    camera.fov=Math.min(camera.fov,112);
    camera.updateProjectionMatrix();
    lamp.visible=inside;
    lamp.intensity=overhead?9:5;
    for(const [m,color] of pigments) m.color.copy(color).lerp(new THREE.Color(0xfffaf4),inside?1:0);
    if(wallView){
      const angle=(3-wall)*Math.PI/4;
      camera.position.set(0,detail?6.86:6.46,detail?.34:1.08).applyAxisAngle(axis,angle);
      controls.target.set(0,detail?6.86:6.26,-1.62).applyAxisAngle(axis,angle);
    }else if(overhead){
      camera.position.set(0,5.86,.001);
      controls.target.set(0,8.3,0);
    }
    const turn=close||button.textContent==='须弥座';
    compass.hidden=!turn&&!wallView;
    compass.querySelector('span').textContent=wallView
      ?['西南壁','西壁','西北壁','北壁','东北壁','东壁','东南壁'][wall]
      :['南','东南','东','东北','北','西北','西','西南'][side]+'面';
    sun.position.set(-14,38,z<0?-19:19);
    if(turn){
      const angle=side*Math.PI/4;
      for(const point of [camera.position,controls.target,sun.position]) point.applyAxisAngle(axis,angle);
    }
    for(const b of document.querySelectorAll('nav button')) b.setAttribute('aria-pressed',String(b===button));
    controls.update();
    render();
  }
  for(const title of Object.keys(views)){
    const b=document.createElement('button');
    b.textContent=title;
    b.onclick=()=>show(b);
    document.querySelector('nav').append(b);
  }
  function resize(){
    camera.aspect=innerWidth/innerHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(innerWidth,innerHeight);
    show(current||document.querySelector('nav button'));
  }
  addEventListener('resize',resize);
  resize();
  document.querySelector('small').textContent='拖动旋转 · 滚轮缩放 · 右键平移';
  document.body.dataset.model=source;
}
preview().catch(e=>{document.querySelector('small').textContent=e.message;console.error(e);});

