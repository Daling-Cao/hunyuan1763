// 处理人物素材：node proc.mjs 原文件.gltf people/输出.glb Idle,Walk,Run   （第三个参数是要保留的动作，NONE = 只要网格）
import { NodeIO } from '@gltf-transform/core';
import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
import { prune, resample, quantize, meshopt, dedup } from '@gltf-transform/functions';
import { MeshoptEncoder, MeshoptDecoder } from 'meshoptimizer';
import fs from 'fs';
await MeshoptEncoder.ready;
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({'meshopt.encoder':MeshoptEncoder,'meshopt.decoder':MeshoptDecoder});
const KEEP=new Set(process.argv[4].split(','));
const doc = await io.read(process.argv[2]);
const root=doc.getRoot();
for(const a of root.listAnimations()) if(!KEEP.has(a.getName())){ for(const c of a.listChannels())c.dispose(); for(const s of a.listSamplers()){s.dispose();} a.dispose(); }
let tris=0; for(const m of root.listMeshes())for(const p of m.listPrimitives()) tris+=(p.getIndices()?.getCount()||0)/3;
await doc.transform(resample(), dedup(), prune(), quantize(), meshopt({encoder:MeshoptEncoder, level:'medium'}));
await io.write(process.argv[3], doc);
console.log(process.argv[3].split('/').pop(), Math.round(tris), fs.statSync(process.argv[3]).size);
