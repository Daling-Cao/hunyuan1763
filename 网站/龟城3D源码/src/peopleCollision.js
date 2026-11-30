// 水平圆形身体 + 身高范围，使用整段移动检测，跑步时也不会跨过人物。
export function sweptPersonHit(from,nx,nz,other,radius,height=1.85){
  if(from.y>=other.y+height||from.y+height<=other.y)return false;
  const mx=nx-from.x,mz=nz-from.z,ox=from.x-other.x,oz=from.z-other.z;
  const start=ox*ox+oz*oz,r2=radius*radius;
  // 出生/传送位置万一重叠，允许朝外退出，不允许继续穿过对方。
  if(start<r2&&(ox*mx+oz*mz>1e-9||(start<1e-10&&mx*mx+mz*mz>1e-10)))return false;
  const len2=mx*mx+mz*mz,t=len2?Math.max(0,Math.min(1,-(ox*mx+oz*mz)/len2)):0;
  const dx=ox+t*mx,dz=oz+t*mz;
  return dx*dx+dz*dz<r2-1e-9;
}
