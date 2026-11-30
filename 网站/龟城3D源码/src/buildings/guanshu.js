import { civicCompound } from './civicCompound.js';

// 原项目泛称「官署」；核对城图，该处标为「吏目署」。保留 id 以兼容旧链接。
export default civicCompound({
  id: 'guanshu', name: '吏目署', plaque: '吏目署',
  evidence: '核对《州城全图》「吏目署」字样，依图补出门屋和后堂；保留原官署条目的位置。',
  court: { half: 15, north: -16, south: 14 },
  units: [
    { name: '吏目署门屋', hx: 4, hz: 2, z: 14, through: true, h: 3.1 },
    { name: '吏目署后堂', hx: 7, hz: 3.5, z: -8, h: 3.6 },
  ],
  footprint: [-16, -17, 16, 19], walkStart: [0, 0, 22],
});
