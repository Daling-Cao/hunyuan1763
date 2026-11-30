import * as THREE from 'three';

// 将后铺的道路裁掉已被路面覆盖的部分。插值保留原有石板UV与路边顶点颜色，
// 所有道路仍在同一高度，交叉口不靠高低错层或深度偏移掩盖重叠。
const cross=(a,b,p)=>(b[0]-a[0])*(p[2]-a[2])-(b[2]-a[2])*(p[0]-a[0]);
const bounds=p=>[Math.min(...p.map(v=>v[0])),Math.min(...p.map(v=>v[2])),Math.max(...p.map(v=>v[0])),Math.max(...p.map(v=>v[2]))];
const overlaps=(a,b)=>a[0]<b[2]&&a[2]>b[0]&&a[1]<b[3]&&a[3]>b[1];
function halfPlane(poly,a,b,sign){
  const result=[];
  for(let i=0;i<poly.length;i++){
    const p=poly[i],q=poly[(i+1)%poly.length],dp=cross(a,b,p)*sign,dq=cross(a,b,q)*sign;
    if(dp>=0)result.push(p);
    if((dp<0&&dq>0)||(dp>0&&dq<0)){
      const t=dp/(dp-dq);result.push(p.map((v,k)=>v+(q[k]-v)*t));
    }
  }
  return result;
}
function subtract(poly,triangle){
  const out=[],sign=cross(triangle[0],triangle[1],triangle[2])>0?1:-1;
  let inside=poly;
  for(let i=0;i<3&&inside.length>=3;i++){
    const a=triangle[i],b=triangle[(i+1)%3],outside=halfPlane(inside,a,b,-sign);
    if(outside.length>=3)out.push(outside);
    inside=halfPlane(inside,a,b,sign);
  }
  return out;
}
export function clipRoadGeometry(geometry,occupied){
  const pos=geometry.getAttribute('position'),uv=geometry.getAttribute('uv'),color=geometry.getAttribute('color');
  const indices=geometry.index?.array||Array.from({length:pos.count},(_,i)=>i);
  const positions=[],uvs=[],colors=[],newAreas=[];
  const vertex=i=>[pos.getX(i),pos.getY(i),pos.getZ(i),uv.getX(i),uv.getY(i),color.getX(i),color.getY(i),color.getZ(i)];
  for(let i=0;i<indices.length;i+=3){
    const tri=[vertex(indices[i]),vertex(indices[i+1]),vertex(indices[i+2])],bb=bounds(tri);
    if(Math.abs(cross(...tri))<1e-9)continue;
    let pieces=[tri];
    for(const prior of occupied){
      if(!overlaps(bb,prior.bounds))continue;
      pieces=pieces.flatMap(p=>overlaps(bounds(p),prior.bounds)?subtract(p,prior.triangle):[p]);
      if(!pieces.length)break;
    }
    for(const piece of pieces)for(let j=1;j<piece.length-1;j++){
      const t=[piece[0],piece[j],piece[j+1]];
      if(Math.abs(cross(...t))<1e-8)continue;
      for(const v of t){positions.push(...v.slice(0,3));uvs.push(...v.slice(3,5));colors.push(...v.slice(5,8));}
    }
    newAreas.push({triangle:tri,bounds:bb});
  }
  // 同一条带相邻三角形共享边；仅需裁剪此前铺设的其他道路。
  occupied.push(...newAreas);
  const result=new THREE.BufferGeometry();
  result.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));
  result.setAttribute('uv',new THREE.Float32BufferAttribute(uvs,2));
  result.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));
  result.computeVertexNormals();return result;
}
