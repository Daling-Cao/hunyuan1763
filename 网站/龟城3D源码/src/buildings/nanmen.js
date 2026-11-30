import * as THREE from 'three';
import { box } from '../parts.js';
import { buildGate } from './gate.js';

// 南门 · 引翠门
// 依据（百度百科「浑源龟城」；韩众城《浑源古城的历史传承及遗存》一、四所引万历、乾隆州志）：
//   · 明万历二十九年（1601）御史崔邦亮听风水先生之言新辟，额题「引翠」；
//   · 门外砌半圆形城墙，再设外门，成「双扉」，无瓮城、月城；乾隆图上「瓮圈开门于东侧且无瓮城门楼」；
//   · 门洞规制受限，「仅能满足居民出入方便，并不能走畜力大车和驼队」；
//   · 南城门外安放巨大黑石雕龟头（与北极阁后伸出城外的白枸杞「龟尾」相对）；
//   · 石桥巷是全城中轴线：南端南门，北端真武庙；日据时期南门被勒令关闭，直到拆城未再开启。
// 瓮圈高度、门洞宽度等按州志图（圈墙明显低于城墙）与「不走大车」的记载推定。
const TW = 12, TH = 3.5, R = TW + TH, ZC = 5;
const QA = 0.55;                 // 瓮圈侧门方位（偏东）
const QM = R - TH / 2;

const extraLayers = [
  {
    name: '石桥与黑石龟头',
    desc: '出瓮圈东门，小路拐向南，过护城河上的石桥。南门外还安放着一个巨大的黑石龟头——整座城就是一只乌龟：南门外是龟头，北极阁后那株伸出城外的白枸杞树是龟尾。',
    build: (g, M) => {
      // 侧门外的路：先顺侧门方向出去，再拐向南过桥
      const gx = Math.cos(QA) * (R + 1), gz = ZC + Math.sin(QA) * (R + 1);
      const BX = gx + 6;
      const a = box(8, 0.06, 3.2, M.paving, (gx + BX) / 2 + 1, 0.13, gz); g.add(a);
      g.add(box(3.4, 0.06, 40 - gz, M.paving, BX, 0.13, (gz + 40) / 2));
      // 石桥（跨护城河，城外 z≈45..55）
      g.add(box(4.6, 0.6, 22, M.stone, BX, 0.7, 50));
      for (const s of [-1, 1]) { g.add(box(0.3, 0.7, 22, M.stoneDark, BX + s * 2.15, 1.35, 50)); for (let z = 40; z <= 60; z += 2.5) g.add(box(0.4, 1.0, 0.4, M.stoneDark, BX + s * 2.15, 1.5, z)); }
      g.add(box(3.4, 0.06, 20, M.paving, BX, 0.13, 71));
      // 黑石龟头：趴在瓮圈正南的石座上，朝南望
      const stone = new THREE.MeshStandardMaterial({ color: '#2a2a2c', roughness: 0.55, metalness: 0.05 });
      const t = new THREE.Group();
      t.add(box(4.2, 0.8, 3.2, M.stone, 0, 0.4, 0));
      const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.75, 0.95, 2.2, 18), stone); neck.rotation.x = Math.PI / 2 - 0.35; neck.position.set(0, 1.55, 0.2); t.add(neck);
      const head = new THREE.Mesh(new THREE.SphereGeometry(1.0, 24, 16), stone); head.scale.set(1, 0.78, 1.35); head.position.set(0, 2.05, 1.45); t.add(head);
      const jaw = new THREE.Mesh(new THREE.SphereGeometry(0.8, 18, 12), stone); jaw.scale.set(1, 0.45, 1.2); jaw.position.set(0, 1.62, 1.85); t.add(jaw);
      for (const s of [-1, 1]) { const eye = new THREE.Mesh(new THREE.SphereGeometry(0.17, 12, 8), new THREE.MeshStandardMaterial({ color: '#0d0d0e', roughness: 0.2 })); eye.position.set(s * 0.62, 2.35, 2.05); t.add(eye); }
      for (let i = 0; i < 3; i++) { const sh = new THREE.Mesh(new THREE.TorusGeometry(1.05 - i * 0.04, 0.06, 6, 24), stone); sh.position.set(0, 1.3 + i * 0.12, -0.6 - i * 0.35); sh.rotation.x = Math.PI / 2 - 0.35; t.add(sh); }
      t.position.set(0, 0, ZC + R + 5); g.add(t);
      t.traverse(m => { if (m.isMesh) m.castShadow = true; });
    },
  },
];

export default {
  walkStart: [0, 0, -16],              // 步行游览的出发点（本地坐标）
  id: 'nanmen',
  name: '引翠门',
  era: '明万历二十九年（1601）新辟；日据时期被封；1945 年拆城，按州志复原',
  rotY: 0,                         // 本地 +z 朝南（城外）
  build: M => buildGate(M, {
    TW, TH, AW: 1.7, SP: 3.4, capSide: -1, weng: 'quan', quanH: 7, quanAngle: QA, bridge: false,
    gateName: '引翠', nameNote: '「引翠」是把南山（恒山）的翠色引进城来。这座门是万历二十九年（1601）听风水先生的话才开的，门洞窄，只走行人，大车和驼队过不去。日军占领时它被封死，直到拆城再没开过。',
    plaque: M.plaqueYC,
    quanText: '南门外没有瓮城，只砌了一道半圆形的矮墙，叫「瓮圈」。它的门开在东侧，进城的人要先从东侧进瓮圈，再拐个弯进南门洞，不能直进直出。门外一道、门内一道，所以叫「双扉」。',
    extraLayers,
  }),
  cam: { near: [48, 34, 70], targetY: 8, explode: [85, 62, 120], explodeTargetY: 26 },
  cutAxis: 'x',                    // 沿门洞方向（南北）剖开
  nightLights: { r: 34, h: 15 },
  wallGap: TW,
  parapetGap: TW + 4,
  outerGap: TW,                    // 瓮圈比城墙矮，主城墙外侧垛口照旧
  moatGap: 0,
};
