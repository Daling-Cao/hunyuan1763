import * as THREE from 'three';
import * as T from '../textures.js';
import { box, columnsRect, beamRect, wallsRect, openBays } from '../parts.js';
import { gableRoof, eaveRing } from '../roof.js';
import { at, plane } from './yongansi.js';

// 州署、都司、吏目署及仓房的灰瓦、素木、砖墙构件。
// 配置中的平面位置依据项目古图；开间尺度、内部通行和构造为推定。
export function civicCompound(o) {
  function mats(M) {
    const std = p => { const m = new THREE.MeshStandardMaterial(p); M._all?.push(m); return m; };
    const L = {
      timber: std({ color: '#62503a', roughness: 0.85 }),
      plaster: std({ color: '#c9c2ae', roughness: 0.95 }),
      window: std({ map: T.windowTexture(), color: '#9b947e', roughness: 0.85 }),
      plaque: std({ map: T.plaqueTexture(o.plaque), roughness: 0.8,
        polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4 }),
    };
    return L;
  }
  function build(M, L = mats(M)) {
    const layers = [];
    const MM = { ...M, column: L.timber, wall: o.store ? M.brick : L.plaster,
      window: L.window, caihua0: L.timber, caihua1: L.timber, band: L.timber,
      tile: M.tileGrey, ridge: M.ridgeGrey, ridgeGold: M.ridgeGrey,
      beast: M.ridgeGrey, eaveEdge: M.eaveGrey, bofeng: L.timber, gable: L.plaster };
    const layer = (name, desc, fn) => {
      const group = new THREE.Group(); group.name = name; fn(group);
      layers.push({ group, name, desc });
    };
    const put = (g, mesh, p) => g.add(at(mesh, p.x ?? 0, p.lift ?? 0, p.z, p.rot ?? 0));
    const dims = p => ({ bx: 3, bz: 2, base: 0.6, h: 3.5, ...p });
    function plinth(g, spec) {
      const p = dims(spec), s = new THREE.Group();
      s.add(box(p.hx * 2 + 1.4, p.base, p.hz * 2 + 1.4, o.store ? M.brick : M.stone, 0, p.base / 2));
      const n = Math.ceil(p.base / 0.3), bw = p.hx * 2 / p.bx;
      for (const side of p.through ? [-1, 1] : [1]) for (let i = 0; i < n; i++) {
        const h = p.base * (n - i) / n;
        s.add(box(bw * 0.8, h, 0.36, M.stone, 0, h / 2, side * (p.hz + 0.88 + i * 0.36)));
      }
      put(g, s, p);
    }
    function frame(g, spec, label) {
      const p = dims(spec), s = new THREE.Group(), mid = Math.floor(p.bx / 2);
      s.add(columnsRect(p.hx, p.hz, p.bx, p.bz, p.base, p.h, 0.25, MM));
      const w = wallsRect(p.hx, p.hz, p.bx, p.bz, p.base + 0.1, p.h - 0.6, MM,
        { solidSides: e => !((e.ang === 0 || e.ang === Math.PI) && e.i === mid) });
      openBays(w, p.hx, p.hz, p.bx, p.base + 0.1, p.h - 0.7, M.wood, [mid], p.through ? [mid] : []);
      s.add(w); s.add(beamRect(p.hx, p.hz, p.bx, p.bz, p.base + p.h - 0.42, 0.42, 0.28, MM));
      // 可剖切查看的横梁与承檩梁，不在正门通道里加柱。
      for (const x of [-p.hx / 3, p.hx / 3])
        s.add(box(0.24, 0.3, p.hz * 2, M.beamRaw, x, p.base + p.h - 0.55));
      if (label) s.add(at(plane(2.1, 0.66, L.plaque), 0, p.base + p.h - 0.84, p.hz + 0.13));
      put(g, s, p);
    }
    function roof(g, spec) {
      const p = dims(spec), y = p.base + p.h + 0.25;
      put(g, gableRoof({ half: p.hx + 0.3, w: p.hz + 1.3,
        y0: y, y1: y + (p.hz + 1.3) * 0.52, axis: 'x', thick: 0.2 }, MM), p);
    }
    function crossWall(g, z, half, gap = 0) {
      const end = half - 0.4, w = end - gap, height = 2.8;
      for (const s of [-1, 1]) if (w > 0) {
        g.add(box(w, height, 0.8, M.brick, s * (end + gap) / 2, height / 2, z));
        g.add(box(w, 0.22, 1.1, M.ridgeGrey, s * (end + gap) / 2, height + 0.11, z));
      }
    }
    layer(o.store ? '仓前铺地' : '院墙与院内铺地', o.evidence + '所有尺寸、材料颜色和构造细节均为推定。', g => {
      if (!o.court) {
        const p = dims(o.units[0]);
        g.add(box(p.hx * 2 + 3.6, 0.1, p.hz * 2 + 5.2, M.paving, 0, 0.14, p.z + 1));
        return;
      }
      const c = o.court, len = c.south - c.north, mid = (c.south + c.north) / 2;
      g.add(box(c.half * 2 - 0.8, 0.1, len - 0.8, M.paving, 0, 0.14, mid));
      for (const s of [-1, 1]) {
        g.add(box(0.8, 2.8, len + 0.8, M.brick, s * c.half, 1.4, mid));
        g.add(box(1.1, 0.22, len + 1.1, M.ridgeGrey, s * c.half, 2.91, mid));
      }
      crossWall(g, c.north, c.half);
      crossWall(g, c.south, c.half, o.units[0].hx + 0.2);
      for (const p of o.partitions ?? []) crossWall(g, p.z, c.half, p.gap);
    });
    for (const [i, spec] of o.units.entries()) {
      layer(spec.name + '：台基与踏步', '建筑位置与排列依据古图；台基、踏步和内部尺度为推定，正门有真实通道。', g => plinth(g, spec));
      layer(spec.name + '：柱网、墙体与门窗', '素木柱梁、砖墙或抹灰墙；中央门扇打开。建筑名称匾仅用于模型识别，不代表原物考证。', g => frame(g, spec, i === 0));
      if (!spec.noRoof) layer(spec.name + '：灰瓦屋面', '单独拆解瓦垄、檐口和屋脊。屋顶细部采用项目通用构件示意。', g => roof(g, spec));
    }
    if (o.wings?.length) {
      layer('东西配房与书房：台基、柱梁及墙体', '按州治图或城图可见的东西配房位置补建；房间分隔、尺寸和开门位置为推定。', g => {
        for (const p of o.wings) { plinth(g, p); frame(g, p); }
      });
      layer('东西配房与书房：灰瓦屋面', '两侧房屋屋顶单独成层，避免把官署整体做成实心体块。', g => { for (const p of o.wings) roof(g, p); });
    }
    if (o.tower) {
      const z = o.tower.z, y = 5.1;
      layer('后楼：木梯、楼板与腰檐', '州治图最北端画有两层后楼。楼内西侧木梯与楼板开口为游览模型推定；不是测绘复原。', g => {
        // 西侧保留完整楼梯口；北侧平台与木梯最上一级相接。
        g.add(box(12.9, 0.2, 11, M.wood, 1.55, y - 0.1, z));
        g.add(box(3.1, 0.2, 2.2, M.wood, -6.45, y - 0.1, z - 4.4));
        g.add(box(3.1, 0.2, 1.2, M.wood, -6.45, y - 0.1, z + 4.9));
        for (let i = 0; i < 18; i++) {
          const h = 0.6 + (y - 0.6) * (i + 1) / 18;
          g.add(box(1.3, h - 0.6, 6.6 / 18, M.wood, -5.9, (h + 0.6) / 2,
            z + 3.3 - (i + 0.5) * 6.6 / 18));
        }
        g.add(at(eaveRing({ WoX: 9.3, WoZ: 6.8, WiX: 7.1, WiZ: 4.6,
          yo: 5.3, yi: 6.2, flare: 0.3, lift: 0.4 }, MM), 0, 0, z));
      });
      const upper = { hx: 7, hz: 4.5, z, base: 0, lift: y, h: 3.2 };
      layer('后楼：二层楼身', '图示两层后楼的上层柱网和隔扇；内部楼梯可达，名称与装饰细部待考。', g => frame(g, upper));
      layer('后楼：上层屋面', '后楼上层灰瓦屋面，独立拆解以观察两层楼身和腰檐关系。', g => roof(g, upper));
    }
    layers.forEach(l => l.group.traverse(m => { if (m.isMesh) m.castShadow = m.receiveShadow = true; }));
    return { layers };
  }
  return { id: o.id, name: o.name, mats, build, rotY: 0, cutAxis: 'x',
    era: '州志古图复原示意；尺寸、构造与色彩待考',
    footprint: o.footprint, walkStart: o.walkStart,
    cam: o.cam ?? { near: [40, 34, 62], targetY: 1, explode: [60, 75, 95], explodeTargetY: 20 },
    shadowR: o.id === 'zhouzhi' ? 95 : 42, nightLights: { r: o.id === 'zhouzhi' ? 40 : 15, h: 7 },
  };
}
