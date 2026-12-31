import {NodeIO,getBounds} from '@gltf-transform/core';
import {ALL_EXTENSIONS} from '@gltf-transform/extensions';
import {MeshoptDecoder} from 'meshoptimizer';
await MeshoptDecoder.ready;
const io=new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({'meshopt.decoder':MeshoptDecoder});
const doc=await io.read(process.argv[2]||'prebuilt/wenmiao-site-047634370011.glb');
const list=doc.getRoot().listNodes();
for (const n of doc.getRoot().listScenes()[0].listChildren()) {
 function info(x){let {min,max}=getBounds(x);console.log(list.indexOf(x),x.getName(), min.concat(max).map(v=>+v.toFixed(2)).join(' '),x.getMesh()?.listPrimitives()[0].getMaterial()?.getName()||'')}
 info(n);
 if ((process.argv[3]||'5,20,206,634,1887,1995').split(',').includes(String(list.indexOf(n))))n.listChildren().forEach(info);
}
