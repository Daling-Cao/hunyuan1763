import { civicCompound } from './civicCompound.js';

// 城图中东部另一处仓房，独立注册，不与东北仓房合并。
export default civicCompound({
  id: 'cangfang2', name: '仓房（中东）', plaque: '倉房', store: true,
  evidence: '依据《州城全图》中东部仓房符号，补建独立三开间仓屋；尺寸和构造为推定。',
  units: [{ name: '中东仓房', hx: 6.5, hz: 3.3, z: 0, base: 0.9, h: 3.5 }],
  footprint: [-9, -5, 9, 7], walkStart: [0, 0, 10],
  cam: { near: [23, 18, 26], targetY: 2, explode: [33, 33, 42], explodeTargetY: 10 },
});
