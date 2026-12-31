// 以保留照片校正的 V6 为母版，在同一个场景内替换构件，保持网站的分层与剖切约定。
import fs from 'node:fs';
import {createHash} from 'node:crypto';
import {NodeIO} from '@gltf-transform/core';
import {ALL_EXTENSIONS,EXTMeshoptCompression} from '@gltf-transform/extensions';
import {prune} from '@gltf-transform/functions';
import {MeshoptDecoder,MeshoptEncoder} from 'meshoptimizer';
import {frame,flush,sides,pi} from './craft.mjs';
import {bridge} from './bridge.mjs';
import {garden} from './garden.mjs';
import * as R from './rooms.mjs';
import {patina} from './patina.mjs';
import {gate,archive,jing,tiles,paving,hall,terrace} from './architecture.mjs';

await Promise.all([MeshoptDecoder.ready,MeshoptEncoder.ready]);
const io=new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({'meshopt.decoder':MeshoptDecoder,'meshopt.encoder':MeshoptEncoder});
const base='047634370011',doc=await io.read('prebuilt/wenmiao-site-'+base+'.glb');
const root=doc.getRoot(),scene=root.listScenes()[0],nodes=root.listNodes();
const texture=patina(doc);
for(const [i,tone] of [[433,[.39,.69,.71]],[1888,[.48,.89,1]],[1574,[.48,.89,1]],[1577,[.54,.9,1]],[441,[.23,.146,.086]],[442,[.23,.206,.175]],[443,[.32,.29,.238]],[444,[.226,.141,.09]]]){
 const p=nodes[i].getMesh().listPrimitives()[0],mat=p.getMaterial().clone();
 p.setMaterial(mat.setBaseColorFactor([...tone,1]).setRoughnessFactor(.88));
 if(![433,1888,1574,1577].includes(i))mat.setBaseColorTexture(texture);
}
scene.setName('浑源州学 · 乾隆二十八年').setExtras({...scene.getExtras(),year:1763,source:'乾隆《浑源州志》学宫图。院落尺度、花木与室内陈设推定。'});
function layer(i,name,desc){
 const n=nodes[i]; if(!n.getExtras().layer)throw Error('V6 结构变化 '+i);
 n.setName(name).setExtras({...n.getExtras(),name,nm:name,desc});
 return n;
}
function add(i,title,draw){
 draw();flush(doc,nodes[i],title);
}
function roof(x,z,w,d,y,a=0){frame(x,0,z,a,()=>tiles(w,d,y,d*.55))}
const pool=layer(1964,'泮池与泮桥','州志画长圆池，中间通桥。2011 年修缮发现砖砌弧形桥洞，报道长 3.4 米、内径 0.9 米、外径 1.5 米。这里只表现露出水面的拱券，桥面曲线、池深及荷花为推定。莲苞望柱、透空石栏和铺石参考今桥。');
for(const c of pool.listChildren())pool.removeChild(c);
add(1964,'砖券与石栏',bridge);
const gardenLayer=doc.createNode('庭院花木').setExtras({layer:1,name:'庭院花木与甬道',nm:'庭院花木与甬道',desc:'今景可见垂柳。松、柳、花池、置石及侧院步道依晋北庭院环境推演，树种、数量及位置均无乾隆年间的实测记录。'});
scene.addChild(gardenLayer);garden();flush(doc,gardenLayer,'松柳花圃');
layer(634,'戟门','三开间门楼。蓝底金字「文廟」竖匾取自今景，瓦当、椽头与木作依照片轮廓推定。州志图题作「戟門」，乾隆时匾式不详。');
for(const i of [445,447])nodes[634].removeChild(nodes[i]);
const dais=nodes[1887],meta=dais.getExtras();
dais.setExtras({...meta,desc:meta.desc+' 月台方炉取今景轮廓，形制、纹样和位置为推定。'});
add(1887,'月台铺地与方炉',terrace);
add(197,'墁地方砖',()=>paving(0,1.5,-8.56,27.2,17.1,42,26));
add(1897,'檐椽与粉壁',hall);
add(1881,'堂内铺地',()=>paving(0,.9,-36,18.81,9.12,31,15));
add(634,'戟门檐下',()=>{gate();paving(0,.75,19,13.3,8.14,18,11);roof(0,19,7.13,4.7,5.46)});
layer(431,'大成殿屋面 · 黄绿琉璃','县政府介绍称歇山顶，另有资料称庑殿顶。此处沿用参照实拍校正的四坡轮廓，绿瓦黄饰，未有侧面测绘定论。');
layer(206,'四配、十二哲与祭器','主龛坐北朝南，按清代州学礼制推演。供案置炉、烛、豆，殿前列编钟与编磬示意。器物、尺寸及陈设无本地实测清单。');
nodes[206].removeChild(nodes[201]);
add(206,'龛座与献案',R.mainAltar);
layer(20,'至圣先师孔子','正中为至圣先师孔子木主。东配颜子、子思，西配曾子、孟子。十二哲分东西两序。按乾隆时期通例推定。另保留旧版孔子坐像供独立页比较，不作原物依据。');
for(let i=6;i<=16;i++){
 const n=nodes[i],p=n.getTranslation().slice();p[1]+=.22;p[2]+=.99;
 n.setTranslation(p).setExtras({...n.getExtras(),hid:1,study:true});
}
add(20,'木主',R.master);
layer(5,'大成殿格扇与龛柱','格扇依实拍色调与六抹分格近似，未获榫卯尺寸。');
add(164,'两庑从祀',()=>{R.wings();for(const k of sides){roof(k*26.5,-5,14.01,4.3,4.25,pi/2);roof(k*18.8,-10,3.31,3.9,4.45)}});
add(1881,'讲席与书案',()=>{R.school();roof(0,-36,10,5.9,5.75);for(const k of sides){roof(k*15.6,-36.6,3.92,4.3,4.15);roof(k*26.5,-36,7.52,4.1,4.05,pi/2)}});
add(855,'箴碑',()=>{jing();roof(0,-51,6.51,5.3,5.61);for(const k of sides)roof(k*16.4,-52,7,4.1,3.95)});
add(235,'砖券与经橱',()=>{archive();R.library();roof(0,-67.2,5.71,3.7,8.86)});
add(421,'三祠木主',()=>{R.east();roof(64,-13,5.3,4.1,4.67);roof(72.3,-1,4.52,3.7,3.95,pi/2);roof(64,12,4.52,3.7,3.95)});
add(2176,'魁星与文昌',()=>{R.towers();roof(50,20,3.5,3.3,8.94)});
add(96,'学官居处',()=>{R.residences();for(const [x,z,r] of [[56,-40,15.2],[-47,-22,10.8]]){roof(x,z-15,6.71,4,3.95);for(const k of sides)roof(x+k*r,z,6.5,3.8,3.75,pi/2)}});
for(const i of [164,1881,855,235,421,2176,96]){
 const n=nodes[i],e=n.getExtras();n.setExtras({...e,desc:e.desc+' 室内陈设、题签与器物数量为推定。'});
}
await doc.transform(prune({keepLeaves:true,keepAttributes:true,keepExtras:true}));
doc.createExtension(EXTMeshoptCompression).setRequired(true);
const glb=await io.writeBinary(doc);
const rev=createHash('sha256').update(glb).digest('hex').slice(0,12);
const out='dist/models/wenmiao-site-';
fs.mkdirSync('dist/models',{recursive:true});
fs.writeFileSync(out+rev+'.glb',glb);
fs.writeFileSync(out+rev+'.embedded.js','window.__HUNYUAN_WENMIAO_DATA_URL="data:model/gltf-binary;base64,'+Buffer.from(glb).toString('base64')+'";\n');
fs.writeFileSync(out+'loader-'+rev+'.js',fs.readFileSync('prebuilt/wenmiao-site-loader-'+base+'.js','utf8').replaceAll(base,rev));
fs.writeFileSync('dist/wenmiao-ver.txt',rev);
console.log('文庙',rev, glb.length,'bytes');
