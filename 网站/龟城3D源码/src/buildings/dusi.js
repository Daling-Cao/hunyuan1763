import { civicCompound } from './civicCompound.js';

// 图02_州城全图.jpg：都司围院、南门、中堂、北房、东西厢房。
// 不将官名的任职年代当成建筑的始建年代，不添加无图像依据的练兵场。
export default civicCompound({
  id: 'dusi', name: '都司', plaque: '都司',
  evidence: '依据《州城全图》都司的南门、中堂、北房与东西厢房复原。',
  court: { half: 23, north: -34, south: 32 },
  units: [
    { name: '都司大门', hx: 5, hz: 2.5, z: 32, through: true },
    { name: '都司中堂', hx: 8, hz: 4, z: 0, base: 0.9, h: 4.1 },
    { name: '北房', hx: 9, hz: 3.2, z: -25, h: 3.6 },
  ],
  wings: [-1, 1].map(s => ({ hx: 8, hz: 2.6, x: s * 17.5, z: 4,
    rot: s > 0 ? -Math.PI / 2 : Math.PI / 2 })),
  footprint: [-24, -35, 24, 38], walkStart: [0, 0, 41],
});
