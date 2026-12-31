import {deflateSync} from 'node:zlib';
// 无缝噪声。颗粒与大块风化分开采样，避免把照片中的阴影烘到材质上。
function pngChunk(name,data){
 const b=Buffer.alloc(12+data.length);b.writeUInt32BE(data.length);b.write(name,4);data.copy(b,8);
 let crc=-1;
 for(const v of b.subarray(4,-4)){
   crc^=v;for(let i=0;i<8;i++)crc=(crc>>>1)^((crc&1)?0xedb88320:0);
 }
 b.writeUInt32BE(~crc>>>0,b.length-4);return b;
}
export function patina(doc){
 const n=512, pixels=Buffer.alloc((n+1)*n),header=Buffer.alloc(13);
 header.writeUInt32BE(n);header.writeUInt32BE(n,4);header[8]=8;
 let seed=1472;
 const rng=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)-.5;
 const field=new Float32Array(n*n);
 for(const [w,a] of [[4,38],[12,35],[35,33],[128,39],[512,55]]){
   const grid=Float32Array.from({length:w*w},rng),f=(x,y)=>grid[x%w+(y%w)*w];
   for(let j=0;j<n;j++)for(let i=0;i<n;i++){
     const x=i*w/n|0,y=j*w/n|0,u=i*w/n-x,v=j*w/n-y;
     field[j*n+i]+=a*((1-v)*(f(x,y)*(1-u)+f(x+1,y)*u)+v*(f(x,y+1)*(1-u)+f(x+1,y+1)*u));
   }
 }
 for(let i=0;i<field.length;i++)pixels[i+1+(i/n|0)]=Math.max(92,Math.min(255,232+field[i]-(rng()>.493?59:0)));
 return doc.createTexture('石木风化').setMimeType('image/png').setImage(Buffer.concat([Buffer.from('89504e470d0a1a0a','hex'),pngChunk('IHDR',header),pngChunk('IDAT',deflateSync(pixels)),pngChunk('IEND',Buffer.alloc(0))]));
}
