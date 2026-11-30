import * as THREE from 'three';
import * as T from '../textures.js';
import { box, columnsRect, beamRect, wallsRect, openBays } from '../parts.js';
import { gableRoof, dougongBand } from '../roof.js';
import { at, plane } from './yongansi.js';

// 州志图小型院庙共用构件；院落、殿堂位置由各庙的独立配置决定。
// 只复原图上可辨的建筑，不据名称添加塑像、戏台、配殿或年代。
export function courtyardTemple(o) {
  function mats(M) {
    const plaque = new THREE.MeshStandardMaterial({ map: T.plaqueTexture(o.plaque), roughness: 0.65,
      polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4 });
    M._all?.push(plaque);
    return { plaque };
  }
  function build(M, L = mats(M)) {
    const layers = [], grey = { ...M, tile: M.tileGrey, ridge: M.ridgeGrey, eaveEdge: M.eaveGrey };
    const layer = (name, desc, fn) => {
      const group = new THREE.Group(); group.name = name; fn(group);
      layers.push({ group, name, desc });
    };
    const gate = { hx: 4.8, hz: 2.3, z: o.south, base: 0.6, h: 3.4, dg: 0.34, through: true };
    const main = { hx: 7.2, hz: o.hallDepth, z: o.hallZ, base: 0.9, h: 4.2, dg: 0.44 };
    function base(g, p) {
      g.add(box(p.hx * 2 + 1.4, p.base, p.hz * 2 + 1.4, M.stone, 0, p.base / 2, p.z));
      const n = Math.ceil(p.base / 0.3);
      for (const side of p.through ? [-1, 1] : [1]) for (let i = 0; i < n; i++) {
        const h = p.base * (n - i) / n;
        g.add(box(p.hx * 2 / 3 * 0.8, h, 0.36, M.stone, 0, h / 2,
          p.z + side * (p.hz + 0.88 + i * 0.36)));
      }
    }
    function body(g, p, plaque = false) {
      const structure = new THREE.Group();
      structure.add(columnsRect(p.hx, p.hz, 3, 2, p.base, p.h, 0.25, M));
      // 山墙及前后两侧开间做实墙，避免隔扇与山墙在转角重叠。
      const walls = wallsRect(p.hx, p.hz, 3, 2, p.base + 0.1, p.h - 0.6, M,
        { solidSides: e => !((e.ang === 0 || e.ang === Math.PI) && e.i === 1) });
      openBays(walls, p.hx, p.hz, 3, p.base + 0.1, p.h - 0.7, M.door, [1], p.through ? [1] : []);
      structure.add(walls);
      structure.add(beamRect(p.hx, p.hz, 3, 2, p.base + p.h - 0.42, 0.42, 0.28, M));
      // 可从剖切看到的内金柱与承重梁，不阻塞中间通道。
      for (const x of [-p.hx / 3, p.hx / 3])
        structure.add(box(0.22, 0.25, p.hz * 2, M.beamRaw, x, p.base + p.h - 0.6, 0));
      if (plaque) structure.add(at(plane(2.0, 0.65, L.plaque), 0, p.base + p.h - 0.84, p.hz + 0.13));
      g.add(at(structure, 0, 0, p.z));
    }
    function brackets(g, p) {
      g.add(at(dougongBand({ hx: p.hx, hz: p.hz, perX: 3, perZ: 2,
        y: p.base + p.h + 0.05, s: p.dg }, M), 0, 0, p.z));
    }
    function roof(g, p) {
      const y = p.base + p.h + p.dg * 0.8 + 0.15;
      g.add(at(gableRoof({ half: p.hx + 0.3, w: p.hz + 1.3,
        y0: y, y1: y + (p.hz + 1.3) * 0.55, axis: 'x', thick: 0.2 }, grey), 0, 0, p.z));
    }
    layer('围院与甬道', o.courtDesc + '院落尺寸、砖墙、灰瓦压顶及铺地为推定。', g => {
      const len = o.south - o.north, mid = (o.south + o.north) / 2, h = 3;
      g.add(box(o.half * 2 - 0.8, 0.1, len - 0.8, M.paving, 0, 0.14, mid));
      for (const s of [-1, 1]) {
        g.add(box(0.8, h, len + 0.8, M.brick, s * o.half, h / 2, mid));
        g.add(box(1.1, 0.22, len + 1.1, M.ridgeGrey, s * o.half, h + 0.11, mid));
      }
      const inside = o.half * 2 - 0.8;
      g.add(box(inside, h, 0.8, M.brick, 0, h / 2, o.north));
      g.add(box(inside, 0.22, 1.1, M.ridgeGrey, 0, h + 0.11, o.north));
      const gap = gate.hx + 0.2, end = o.half - 0.4, flank = end - gap;
      for (const s of [-1, 1]) {
        g.add(box(flank, h, 0.8, M.brick, s * (end + gap) / 2, h / 2, o.south));
        g.add(box(flank, 0.22, 1.1, M.ridgeGrey, s * (end + gap) / 2, h + 0.11, o.south));
      }
      const z0 = main.z + main.hz + 0.7, z1 = gate.z - gate.hz - 0.7;
      g.add(box(2.6, 0.06, z1 - z0, M.stone, 0, 0.22, (z0 + z1) / 2));
    });
    layer('门殿台基与踏步', '南面门殿前后都有踏步，中间通道直通院内。台基和台阶尺度为游览模型推定。', g => base(g, gate));
    layer('门殿柱网与门扇', '三开间门殿，中央前后两道门实际打开；两侧以实墙围护。门额文字为建筑名称标识，不代表核实过的原匾。', g => body(g, gate, true));
    layer('门殿斗拱与瓦顶', '小型木构门殿，使用通用斗拱、灰瓦屋面、正脊与脊饰；构件细节和色彩为推定。', g => { brackets(g, gate); roof(g, gate); });
    layer('正殿台基与踏步', '院内正殿前设石台基与中央踏步，台阶每级不超过三十厘米。位置依城图，尺度为推定。', g => base(g, main));
    layer('正殿柱网与门窗', '正殿三开间，中央门扇打开，可走入殿内。保留真实墙体、柱网、额枋和梁架；不添加缺少依据的神像、壁画或对联。', g => body(g, main));
    layer('正殿斗拱与檐下构件', '柱头斗拱承托出檐。斗拱数量、彩画与木构尺寸按项目通用构件推定，可拆开或剖切查看。', g => brackets(g, main));
    layer('正殿屋面与正脊', '依据城图的屋顶轮廓作灰瓦屋面示意，补出瓦垄、檐口、正脊与脊端饰件。没有实物照片支持细部的一比一复刻。', g => roof(g, main));
    if (o.rear) {
      const rear = { hx: 5, hz: 2.6, z: -20.5, base: 0.6, h: 3.5, dg: 0.34 };
      layer('北端小殿台基与木构', '火神庙图中北端另画一座小殿。按独立殿堂补出，中央开门；原用途、殿名和尺度待考。', g => { base(g, rear); body(g, rear); });
      layer('北端小殿斗拱与瓦顶', '城图北端建筑的屋顶单独成层。灰瓦、斗拱和脊饰为示意，与正殿之间保留通行空地。', g => { brackets(g, rear); roof(g, rear); });
    }
    return { layers };
  }
  return {
    id: o.id, name: o.name, mats, build, rotY: 0, cutAxis: 'x',
    era: '乾隆州志城图复原示意；尺寸、构造与色彩待考',
    walkStart: [0, 0, o.south + 8],
    footprint: [-o.half - 1, o.north - 1, o.half + 1, o.south + 5.5],
    cam: { near: [43, 36, 65], targetY: 1, explode: [60, 72, 95], explodeTargetY: 18 },
    shadowR: 42, nightLights: { r: 17, h: 7 },
  };
}
