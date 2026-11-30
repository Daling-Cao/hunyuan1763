import * as THREE from 'three';
import { loadPeople, spawnAnimal } from './people.js';
import { cart } from './streetProps.js';

// 赶车拉家具：木工坊装了车，一辆大车（牲口在车辕当中）跟在主角后面走；到家门口按 E 卸车
// ---------------------------------------------------------------
// 车、牲口在城外关厢买或租（game.js 的「车马行」「牲口集」）。车不撞墙，只是跟着人走（游戏简化）。
// ---------------------------------------------------------------
const FURN_COLOR = { table: '#6b4a2b', tiaoan: '#5a3d24', bed: '#7a5434', chest: '#8a3a2a', bench: '#6e5236' };

export function createHaul({ scene, game, player, walk, houses, isGame = () => true }) {
  const S = game.S;
  const g = new THREE.Group(); g.name = '赶的大车'; g.visible = false; scene.add(g);
  let body = null, animal = null, wheels = [], loadG = null, built = '', yaw = 0;
  const pos = new THREE.Vector3();
  let L = null; loadPeople().then(x => { L = x; built = ''; }).catch(() => {});
  function build() {
    const key = (S.animal?.id || '') + '|' + S.cargo.join(',') + '|' + (L ? 1 : 0);
    if (key === built) return; built = key;
    g.clear(); animal = null;
    const c = cart(2, 1.6); body = c.group; wheels = c.wheels;
    for (let i = body.children.length - 1; i >= 0; i--) { const o = body.children[i]; if (o.position.y > 1.05 && o.position.z < -0.9) body.remove(o); }   // 去掉自带的货（干草垛）
    g.add(body);
    if (L && S.animal) { const an = spawnAnimal(L, S.animal.a, S.animal.h); if (an) { an.object.position.set(0, 0, 0.9); g.add(an.object); animal = an; an.play('Walk'); } }
    else { const m = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.9, 1.4), new THREE.MeshStandardMaterial({ color: '#6b5a48' })); m.position.set(0, 1.0, 0.9); g.add(m); }
    loadG = new THREE.Group(); body.add(loadG);
    S.cargo.forEach((f, i) => {   // 车上的家具：用草绳捆着的木件（示意）
      const m = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.5 + (f === 'bed' ? 0.4 : 0), 0.75), new THREE.MeshStandardMaterial({ color: FURN_COLOR[f] || '#6b4a2b', roughness: 0.8 }));
      m.position.set(0, 1.15 + (f === 'bed' ? 0.2 : 0) + Math.floor(i / 2) * 0.55, -1.3 - (i % 2) * 0.95); m.castShadow = true; loadG.add(m);
    });
  }
  const homeGate = () => { const h = S.home; if (!h) return null; const l = houses.lots[h.i]; if (!l) return null; const gt = houses.gate(l); return new THREE.Vector3(gt.x + gt.nx * 2, 0, gt.z + gt.nz * 2); };
  let placed = false;
  return {
    get active() { return S.cargo.length > 0; },
    near(p) { if (!S.cargo.length) return null; const hg = homeGate(); if (!hg) return null; return Math.hypot(p.x - hg.x, p.z - hg.z) < 7 ? '卸车：把家具搬进院' : null; },
    use() { game.unload(); },
    update(dt) {
      const on = S.cargo.length > 0 && walk.active && isGame();
      g.visible = on; if (!on) { placed = false; return; }
      build();
      // 跟在人后面三四米：车头（牲口）朝着人
      const p = player.pos;
      if (!placed) { pos.set(p.x - Math.sin(player.yaw) * 4, p.y, p.z - Math.cos(player.yaw) * 4); yaw = player.yaw; placed = true; }
      const dx = p.x - pos.x, dz = p.z - pos.z, d = Math.hypot(dx, dz), want = 3.6;
      let moved = 0;
      if (d > want) { const st = Math.min(d - want, Math.max(2.5, (d - want) * 3) * dt); pos.x += dx / d * st; pos.z += dz / d * st; moved = st; }
      if (d > 30) { pos.set(p.x - dx / d * want, p.y, p.z - dz / d * want); }   // 掉得太远（传送了）就直接跟上
      pos.y += (p.y - pos.y) * Math.min(1, dt * 4);
      if (d > 0.5) { const t = Math.atan2(dx, dz); let a = t - yaw; a = Math.atan2(Math.sin(a), Math.cos(a)); yaw += a * Math.min(1, dt * 3); }
      g.position.copy(pos); g.rotation.y = yaw;
      for (const w of wheels) w.rotation.x += moved / 0.62;
      if (animal) { animal.mixer.timeScale = moved > 0.002 ? 1 : 0.0001; animal.mixer.update(dt); }
    },
  };
}
