import * as THREE from 'three';
import { computeBoundsTree, acceleratedRaycast } from 'three-mesh-bvh';

// 步行时的「碰撞」：直接用精细建筑的真实模型判断能不能走，而不是给整座院子画一个实心方块。
// 门洞是真的挖空的，所以开着的门都能走进去；墙、柱子、台基挡人；台阶一步不超过 0.6 米就能迈上去。
// 用 three-mesh-bvh 给每个网格建一棵包围盒树，射线检测很快。
THREE.BufferGeometry.prototype.computeBoundsTree = computeBoundsTree;

const STEP = 0.6;                    // 一步最多能迈多高（台阶、门槛、院墙脚）
const RAYS = [0.62, 1.1, 1.6];       // 从脚往上这几个高度各打一条水平射线：膝、胸、头

export function makeCollider() {
  const both = new THREE.MeshBasicMaterial({ side: THREE.DoubleSide });   // 碰撞代理一律双面，模型里单面的片也挡人
  let items = [], dynItems = [];                                         // { mesh, box }；dynItems：民居精模（远近切换时随时换）
  const rc = new THREE.Raycaster(); rc.firstHitOnly = true;
  const o = new THREE.Vector3(), d = new THREE.Vector3(), qb = new THREE.Box3();
  const shown = m => { for (let p = m; p; p = p.parent) if (!p.visible) return false; return true; };
  const near = (x0, y0, z0, x1, y1, z1) => {
    qb.min.set(Math.min(x0, x1), Math.min(y0, y1), Math.min(z0, z1)); qb.max.set(Math.max(x0, x1), Math.max(y0, y1), Math.max(z0, z1)); qb.min.x -= 0.15; qb.min.z -= 0.15; qb.max.x += 0.15; qb.max.z += 0.15;   // 左右各放宽一点：膝胸头三条射线左右偏 0.12 米，正对两扇门的合缝走时也要把门扇算进来
    const out = []; for (const it of items) if (it.box.intersectsBox(qb)) out.push(it.mesh); for (const it of dynItems) if (it.box.intersectsBox(qb)) { const m = it.mesh.userData.src; if (m.userData._door !== undefined) { m.updateWorldMatrix(true, false); it.mesh.matrixWorld.copy(m.matrixWorld); } out.push(it.mesh); } return out;
  };
  const cast = (meshes, far) => { rc.set(o, d); rc.near = 0; rc.far = far; const h = rc.intersectObjects(meshes, false)[0]; return h ? h.distance : Infinity; };

  const collect = roots => {
    const items = [];
    for (const r of roots) {
      r.updateMatrixWorld(true);
      r.traverse(m => {
        if (!m.isMesh || m.isInstancedMesh || m.name === 'section' || !shown(m)) return;
        for (let p = m; p; p = p.parent) if (p.userData.noCollide) return;   // 店门：开合由 shopInterior.js 自己判断
        const g = m.geometry; if (!g.attributes.position || g.attributes.position.count < 3) return;
        if (!g.boundsTree) g.computeBoundsTree();
        if (!g.boundingBox) g.computeBoundingBox();
        const proxy = new THREE.Mesh(g, both); proxy.raycast = acceleratedRaycast;
        proxy.matrixAutoUpdate = false; proxy.matrixWorld.copy(m.matrixWorld); proxy.matrix.copy(m.matrixWorld);
        proxy.userData.src = m;   // 门扇会转：每次查之前跟上原网格的位置
        items.push({ mesh: proxy, box: g.boundingBox.clone().applyMatrix4(m.matrixWorld) });
      });
    }
    return items;
  };

  return {
    // 每次开始步行时重新收集：只收当前看得见的网格（拆开、剖开的状态已经先复原）
    refresh(roots) { items = collect(roots); return items.length; },
    // 民居精模：换了哪几座院子就重收这一部分（不用把整城精细建筑重收一遍）
    setDynamic(roots) { dynItems = collect(roots); return dynItems.length; },
    // 脚下的地面高度：从 yTop 往下打一条射线；什么都没碰到就是城里的地面（0）
    ground(x, z, yTop) {
      const ms = near(x, -1, z, x, yTop, z); if (!ms.length) return 0;
      o.set(x, yTop, z); d.set(0, -1, 0); const t = cast(ms, yTop + 1);
      return t === Infinity ? 0 : Math.max(0, yTop - t);
    },
    // 站在 from、朝 (dx,dz) 走 dist 米：膝、胸、头三条射线有没有撞上东西
    wall(from, dx, dz, dist) {
      const ms = near(from.x, from.y, from.z, from.x + dx * dist, from.y + 1.8, from.z + dz * dist); if (!ms.length) return false;
      d.set(dx, 0, dz);
      // 中间一条，再往左右各偏 0.12 米（人有肩宽；两扇门合缝处只有一厘米，单条射线会从缝里钻过去）
      for (const h of RAYS) for (const s of [0, 0.12, -0.12]) { o.set(from.x - dz * s, from.y + h, from.z + dx * s); if (cast(ms, dist) < dist) return true; }
      return false;
    },
    // 一般射线：返回撞到的距离（镜头躲墙用）
    ray(origin, dir, far) {
      const e = origin.clone().addScaledVector(dir, far);
      const ms = near(origin.x, origin.y, origin.z, e.x, e.y, e.z); if (!ms.length) return Infinity;
      o.copy(origin); d.copy(dir).normalize(); return cast(ms, far);
    },
    STEP,
  };
}
