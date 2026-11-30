import { civicCompound } from './civicCompound.js';

// 城图东北部独立仓房符号；背后的小笔画不足以证明另有院落或建筑，不擅自补建。
export default civicCompound({
  id: 'cangfang1', name: '仓房（东北）', plaque: '倉房', store: true,
  evidence: '依据《州城全图》东北部仓房符号，补建独立三开间仓屋；不是测绘复原。',
  units: [{ name: '东北仓房', hx: 7.8, hz: 4, z: 0, base: 0.9, h: 3.8 }],
  footprint: [-10, -6, 10, 8], walkStart: [0, 0, 11],
  cam: { near: [25, 19, 29], targetY: 2, explode: [35, 35, 45], explodeTargetY: 10 },
});
