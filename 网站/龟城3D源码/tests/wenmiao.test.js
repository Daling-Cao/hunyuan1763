import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {createHash} from 'node:crypto';
import {HISTORY} from '../src/history.js';

const read=(path,enc='utf8')=>fs.readFileSync(new URL('../'+path,import.meta.url),enc);
test('文庙 | 礼制题签与考据',()=>{
 const labels=JSON.parse(read('tools/wenmiao/labels.json').replace(/^\uFEFF/,''));
 assert.equal(labels.length,40);
 assert.equal(new Set(labels.slice(1,18)).size,17);
 assert.equal(labels[1],'至聖先師孔子神位');
 assert.deepEqual(labels.slice(2,6),['復聖顏子','述聖子思子','宗聖曾子','亞聖孟子']);
 const png=read('tools/wenmiao/labels.png',null);
 assert.equal(png.readUInt32BE(16),1536);
 assert.equal(png.readUInt32BE(20),4608);
 assert.ok(HISTORY.wenmiao.items.some(x=>x.s.includes('砖砌弧形桥洞')));
});
const exists=fs.existsSync(new URL('../dist/wenmiao-ver.txt',import.meta.url));
test('文庙 | 主站、独立预览、GLB 与离线数据同版',{skip:!exists},()=>{
 const rev=read('dist/wenmiao-ver.txt').trim(),base='dist/models/wenmiao-site-'+rev;
 const data=read(base+'.glb',null);
 assert.equal(data.readUInt32LE(8),data.length);
 assert.equal(createHash('sha256').update(data).digest('hex').slice(0,12),rev);
 const raw=read(base+'.embedded.js').split('base64,')[1].split('"')[0];
 assert.ok(data.equals(Buffer.from(raw,'base64')));
 const loader='models/wenmiao-site-loader-'+rev+'.js';
 for(const name of ['文庙','龟城3D'])assert.ok(read('dist/'+name+'.html').includes(loader));
 for(const ext of ['glb','embedded.js'])assert.ok(read('dist/'+loader).includes('wenmiao-site-'+rev+'.'+ext));
 const gltf=JSON.parse(data.toString('utf8',20,20+data.readUInt32LE(12))),scene=gltf.scenes[gltf.scene??0];
 assert.equal(scene.extras.year,1763);
 const layers=scene.nodes.map(i=>gltf.nodes[i].extras);
 assert.ok(layers.every(n=>n.layer&&n.desc&&n.name));
 for(const key of ['泮池','庭院花木','四配','先师','明伦堂','文昌阁','崇圣祠','尊经阁'])assert.ok(layers.some(n=>n.name.includes(key)),key);
 assert.ok(gltf.nodes.filter(n=>n.extras?.study).length>0);
 assert.ok(gltf.nodes.filter(n=>n.extras?.study).every(n=>n.extras.hid));
});

test('文庙 | 每块说明牌都有依据、推定范围和可到达的视角',async()=>{
 const {notes,sources}=await import('../src/wenmiao-notes.js');
 const preview=read('src/wenmiao-preview.js');
 assert.equal(new Set(notes.map(n=>n.name)).size,25);
 for(const n of notes){
   assert.ok(n.at.length===3&&n.at.every(Number.isFinite));
   assert.ok(n.question&&n.record&&n.inference&&n.refs.length);
   for(const ref of n.refs)assert.ok(sources[ref],ref);
   assert.ok(preview.includes("['"+n.view+"',["),n.view);
 }
 for(const name of ['泮池','泮桥','桥下砖券'])assert.ok(notes.some(n=>n.name===name));
 if(exists)for(const name of ['文庙','龟城3D']){
   assert.ok(read('dist/'+name+'.html').includes('wm-reader'),name);
 }
});
test('文庙 | 图文说明分列各处并可回到模型',{skip:!exists},()=>{
 const html=read('dist/文庙复原说明.html');
 assert.equal((html.match(/<article id=/g)||[]).length,25);
 for(const name of ['泮池','泮桥','桥下砖券'])assert.ok(html.includes('<article id="'+name+'"'));
 assert.match(html,/文庙.html#砖券/);
});
