import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

// =====================================================================
// 火炕：全院所有的炕都用这一个模型
// ---------------------------------------------------------------------
// 炕自己的坐标：x 沿炕长（0 = 炕头，挨着灶；L = 炕梢，接烟囱），z 沿进深（0 = 靠墙/窗，W = 炕沿），y 向上（0 = 屋里地面）
// · kangHouse()：放进房子里的外观（炕墙、泥面、炕席、炕沿、炕洞口），点一下打开「火炕讲解」
// · buildKangDetail()：讲解用的整套内部构造 + 烟火走的路线
// 结构（晋北一带常见的「条洞炕」，示意）：
//   灶膛 → 喉眼（灶通炕的口）→ 落灰坑（炕头，烟里的灰在这里落下）→ 一道道炕洞（土坯立砌的洞墙隔开）
//   → 炕梢的集烟处 → 烟道口 → 墙里/墙外的烟囱（中间有闸板）→ 房顶冒烟
//   炕洞上面盖炕坯（土坯大板），再抹一层草泥，最上面铺炕席；炕沿是一根木头
// =====================================================================

function worldUV(g, s = 1) {
  const p = g.attributes.position, uv = new Float32Array(p.count * 2), a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3(), n = new THREE.Vector3();
  for (let i = 0; i < p.count; i += 3) {
    a.fromBufferAttribute(p, i); b.fromBufferAttribute(p, i + 1); c.fromBufferAttribute(p, i + 2); n.subVectors(c, b).cross(a.clone().sub(b));
    const ax = Math.abs(n.x), ay = Math.abs(n.y), az = Math.abs(n.z);
    for (let k = 0; k < 3; k++) { const x = p.getX(i + k), y = p.getY(i + k), z = p.getZ(i + k); const [u, v] = ax >= ay && ax >= az ? [z, y] : ay >= az ? [x, z] : [x, y]; uv[(i + k) * 2] = u * s; uv[(i + k) * 2 + 1] = v * s; }
  }
  g.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); return g;
}
const SCALE = { brick: 1, adobe: 1.2, mud: 0.6, floor: 1.6, plaster: 1, tile: 2, wood: 1.3, woodRaw: 1.3, bark: 1.5, iron: 1 };
const flat = g => { const n = g.index ? g.toNonIndexed() : g; for (const k of Object.keys(n.attributes)) if (!['position', 'normal', 'uv'].includes(k)) n.deleteAttribute(k); return n; };
const H = { body: 0.44, slab: 0.52, mud: 0.58, top: 0.6 };   // 洞墙顶 / 炕坯顶 / 泥面顶 / 炕席顶

// —— 放进房子里的炕（外观）——
// C：房子的作图工具；k：{ x0, x1, d0, d1, head: 'x0'|'x1'（炕头在哪头）, fire: 'zao' 连着灶 | 'kou' 炕洞口自己烧 }
// 炕沿朝 d1 那一边（屋子中间），d0 那边靠窗或靠墙
export function kangHouse(C, extra, k) {
  const L = k.x1 - k.x0, W = k.d1 - k.d0, M = C.K.M;
  const g = new THREE.Group();
  if (k.back) g.position.set(k.x0, C.h0, -k.d1);                  // back：炕靠后墙（大通铺），炕沿朝前
  else { g.rotation.y = Math.PI; g.position.set(k.x1, C.h0, -k.d0); }   // 炕的 +x → 房子的 -x，炕的 +z → 房子的 -z（往 d1 走）
  const headAt0 = k.back ? k.head === 'x0' : k.head === 'x1';      // 炕的 x=0 在哪一头
  const B = {}, put = (m, x0, x1, y0, y1, z0, z1) => { const q = new THREE.BoxGeometry(x1 - x0, y1 - y0, z1 - z0); q.translate((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2); (B[m] ||= []).push(flat(q)); };
  put('brick', 0, L, 0, H.slab, 0, W - 0.08);
  put('mud', 0, L, H.slab, H.top, 0, W - 0.08);
  put('mat', 0.02, L - 0.02, H.top, H.top + 0.035, 0.02, W - 0.1);
  put('wood', 0, L, H.slab - 0.02, H.top + 0.06, W - 0.1, W);      // 炕沿
  if (k.fire === 'kou') {   // 炕头前脸的炕洞口：一块黑洞，一块木盖板靠着
    const a = headAt0 ? 0.18 : L - 0.48;
    put('pit', a, a + 0.3, 0.06, 0.3, W - 0.085, W - 0.075);
    put('woodRaw', a + 0.33, a + 0.6, 0.0, 0.3, W - 0.06, W - 0.03);
  }
  for (const m in B) { const geo = mergeGeometries(B[m]); if (SCALE[m]) worldUV(geo, SCALE[m]); const mesh = new THREE.Mesh(geo, M[m]); mesh.castShadow = mesh.receiveShadow = true; mesh.userData.kang = { L, W, fire: k.fire }; g.add(mesh); }
  extra.add(g);
  C.solid(k.x0, k.x1, k.d0, k.d1, 0, 0.66);
  return g;
}

// —— 讲解用的完整火炕 ——
// 返回 { root, parts: {名字: Group}, cutMats, paths, anchors, set* }
export function buildKangDetail(M, { L = 2.7, W = 1.85 } = {}) {
  const root = new THREE.Group(), parts = {};
  const zc = W / 2;                                   // 灶、喉眼对着炕的当中
  const cut = { zao: new THREE.Plane(new THREE.Vector3(0, 0, -1), zc), chim: new THREE.Plane(new THREE.Vector3(0, 0, -1), -0.25), slab: new THREE.Plane(new THREE.Vector3(0, 0, -1), W * 0.42) };
  const mats = new Map();   // 能被剖开的材质另复制一份：[材质, 剖切面]
  const mat = (name, plane) => { if (!plane) return M[name]; const k = name + ':' + plane.uuid; if (!mats.has(k)) mats.set(k, [Object.assign(M[name].clone(), { clipShadows: true, side: THREE.DoubleSide }), plane]); return mats.get(k)[0]; };
  function part(name) {
    const B = new Map(), grp = new THREE.Group(); grp.name = name;
    const api = {
      box(m, x0, x1, y0, y1, z0, z1, plane) { const q = new THREE.BoxGeometry(x1 - x0, y1 - y0, z1 - z0); q.translate((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2); api.add(m, q, plane); },
      add(m, q, plane) { const key = m + (plane ? ':' + plane.uuid : ''); if (!B.has(key)) B.set(key, { m, plane, gs: [] }); B.get(key).gs.push(flat(q)); },
      done() { for (const { m, plane, gs } of B.values()) { const geo = mergeGeometries(gs); if (SCALE[m] && m !== 'iron') worldUV(geo, SCALE[m]); const mesh = new THREE.Mesh(geo, mat(m, plane)); mesh.castShadow = mesh.receiveShadow = true; grp.add(mesh); } root.add(grp); parts[name] = grp; return grp; },
    };
    return api;
  }
  const cyl = (r0, r1, h, seg = 16) => new THREE.CylinderGeometry(r0, r1, h, seg);

  // 地面、后墙（屋子的墙，烟囱贴着它往上走）
  let p = part('屋子');
  for (const [x0, x1, z0, z1] of [[-2.1, L + 0.9, -0.45, 0], [-2.1, L + 0.9, W, W + 1.2], [-2.1, 0, 0, W], [L, L + 0.9, 0, W]]) p.box('floor', x0, x1, -0.06, 0, z0, z1);   // 地面（炕底下留空，落灰坑往下挖）
  p.box('floor', 0.5, L, -0.06, 0, 0, W);
  p.box('plaster', -2.1, L - 0.5, 0, 1.15, -0.45, 0);
  p.done();

  // 炕底垫土（炕头那一截挖成落灰坑）
  p = part('垫土');
  p.box('adobe', 0.5, L - 0.12, 0, 0.1, 0.1, W - 0.12);
  p.box('pit', 0.12, 0.5, -0.12, -0.1, 0.1, W - 0.12);                                                         // 落灰坑底
  for (const [a, b2, c, d] of [[0.12, 0.5, 0.1, 0.12], [0.12, 0.5, W - 0.14, W - 0.12]]) p.box('brick', a, b2, -0.12, 0.1, c, d);
  p.box('brick', 0.48, 0.5, -0.12, 0.1, 0.12, W - 0.14);
  p.done();
  const ash = new THREE.Mesh(new THREE.SphereGeometry(1, 16, 8, 0, Math.PI * 2, 0, Math.PI / 2), new THREE.MeshStandardMaterial({ color: '#5e5a55', roughness: 1 }));
  ash.scale.set(0.15, 0.03, 0.4); ash.position.set(0.31, -0.1, zc); parts['垫土'].add(ash);

  // 炕墙：前墙、后墙、炕头墙（开喉眼）、炕梢墙；后墙炕梢那头开烟道口
  p = part('炕墙');
  const thr = [zc - 0.16, zc + 0.16, 0.18, 0.4];   // 喉眼：z0, z1, y0, y1
  p.box('brick', 0, L, 0, H.body, W - 0.12, W);                           // 前墙
  p.done();
  p = part('后墙和炕头墙');
  p.box('brick', 0, L - 0.44, 0, H.body, 0, 0.1); p.box('brick', L - 0.1, L, 0, H.body, 0, 0.1); p.box('brick', L - 0.44, L - 0.1, 0, 0.14, 0, 0.1); p.box('brick', L - 0.44, L - 0.1, 0.42, H.body, 0, 0.1);   // 后墙 + 烟道口
  p.box('brick', 0, 0.12, 0, H.body, 0, thr[0]); p.box('brick', 0, 0.12, 0, H.body, thr[1], W - 0.12); p.box('brick', 0, 0.12, 0, thr[2], thr[0], thr[1]); p.box('brick', 0, 0.12, thr[3], H.body, thr[0], thr[1]);   // 炕头墙 + 喉眼
  p.box('brick', L - 0.12, L, 0, H.body, 0.1, W - 0.12);                  // 炕梢墙
  p.done();

  // 洞墙：土坯立着砌，一道一道，把炕底隔成几条炕洞
  p = part('洞墙');
  const n = Math.max(3, Math.round((W - 0.22) / 0.32)), chans = [];
  for (let i = 0; i <= n; i++) { const z = 0.1 + (W - 0.22) * i / n; if (i > 0 && i < n) p.box('adobe', 0.62, L - 0.45, 0.1, H.body, z - 0.05, z + 0.05); if (i < n) chans.push(0.1 + (W - 0.22) * (i + 0.5) / n); }
  p.box('adobe', 0.62, 0.68, 0.1, 0.3, 0.12, W - 0.14);                   // 炕头一道矮挡墙：烟先撞一下，灰落进坑里
  for (const z of [0.1 + (W - 0.22) / n, 0.1 + (W - 0.22) * (n - 1) / n]) p.box('adobe', 0.72, 0.84, 0.1, H.body, z - 0.06, z + 0.06);
  p.done();

  // 炕坯：大土坯板盖在洞墙上
  p = part('炕坯');
  const sx = 0.55, sz = 0.42;
  for (let x = 0.12; x < L - 0.12 - 0.01; x += sx) for (let z = 0.1; z < W - 0.12 - 0.01; z += sz) p.box('adobe', x + 0.006, Math.min(x + sx, L - 0.12) - 0.006, H.body, H.slab, z + 0.006, Math.min(z + sz, W - 0.12) - 0.006, cut.slab);
  p.done();
  p = part('泥面'); p.box('mud', 0, L, H.slab, H.mud, 0, W - 0.08); p.done();
  // 炕席：带「热度」贴图
  const hc = document.createElement('canvas'); hc.width = 256; hc.height = 128; const heatTex = new THREE.CanvasTexture(hc); heatTex.colorSpace = THREE.SRGBColorSpace;
  const matTop = new THREE.Mesh(new THREE.BoxGeometry(L - 0.04, H.top - H.mud + 0.01, W - 0.12), new THREE.MeshStandardMaterial({ map: heatTex, roughness: 0.9 }));
  matTop.position.set(L / 2, (H.mud + H.top) / 2, (W - 0.1) / 2 + 0.01); matTop.receiveShadow = true;
  const gm = new THREE.Group(); gm.name = '炕席'; gm.add(matTop); root.add(gm); parts['炕席'] = gm;
  p = part('炕沿'); p.box('wood', 0, L, H.body + 0.06, H.top + 0.06, W - 0.1, W); p.done();

  // 灶：贴着炕头，灶膛空心；灶门朝屋里；上面坐一口锅
  const zx0 = -0.95, zx1 = 0, zz0 = zc - 0.42, zz1 = zc + 0.42, zh = 0.8, ZP = cut.zao;
  p = part('灶');
  p.box('brick', zx0, zx1, 0, 0.12, zz0, zz1, ZP);                                              // 灶底
  p.box('brick', zx0, zx0 + 0.13, 0.12, zh, zz0, zz1, ZP);                                     // 外头那面（风箱的风从这里进）
  for (const [a, b2] of [[zz0, zz0 + 0.12], [zz1 - 0.12, zz1]]) {                              // 前后两面
    if (b2 === zz1) { p.box('brick', zx0 + 0.13, -0.62, 0.12, zh, a, b2, ZP); p.box('brick', -0.3, zx1 - 0.12, 0.12, zh, a, b2, ZP); p.box('brick', -0.62, -0.3, 0.12, 0.16, a, b2, ZP); p.box('brick', -0.62, -0.3, 0.44, zh, a, b2, ZP); }   // 前面开灶门
    else p.box('brick', zx0 + 0.13, zx1 - 0.12, 0.12, zh, a, b2, ZP);
  }
  p.box('brick', zx1 - 0.12, zx1, 0.12, zh, zz0 + 0.12, thr[0], ZP); p.box('brick', zx1 - 0.12, zx1, 0.12, zh, thr[1], zz1 - 0.12, ZP);   // 靠炕那面，开喉眼
  p.box('brick', zx1 - 0.12, zx1, 0.12, thr[2], thr[0], thr[1], ZP); p.box('brick', zx1 - 0.12, zx1, thr[3], zh, thr[0], thr[1], ZP);
  const top = new THREE.Shape([new THREE.Vector2(zx0, zz0), new THREE.Vector2(zx1, zz0), new THREE.Vector2(zx1, zz1), new THREE.Vector2(zx0, zz1)]);
  const hole = new THREE.Path(); hole.absarc(-0.48, zc, 0.3, 0, Math.PI * 2, false); top.holes.push(hole);
  const tg = new THREE.ExtrudeGeometry(top, { depth: 0.08, bevelEnabled: false, curveSegments: 32 }); tg.rotateX(Math.PI / 2); tg.translate(0, zh + 0.08, 0);
  p.add('brick', tg, ZP);
  for (let i = 0; i < 6; i++) p.box('iron', -0.8 + i * 0.1, -0.77 + i * 0.1, 0.2, 0.23, zc - 0.25, zc + 0.25, ZP);   // 炉箅子
  p.done();
  p = part('锅');
  const pot = new THREE.SphereGeometry(0.31, 28, 12, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2); pot.translate(-0.48, zh + 0.07, zc); p.add('iron', pot, ZP);
  const lid = cyl(0.3, 0.3, 0.04, 28); lid.translate(-0.48, zh + 0.12, zc); p.add('woodRaw', lid, ZP);
  const knob = cyl(0.04, 0.04, 0.06, 10); knob.translate(-0.48, zh + 0.17, zc); p.add('woodRaw', knob, ZP);
  p.done();
  p = part('柴火');
  for (let i = 0; i < 4; i++) { const q = cyl(0.03, 0.035, 0.5, 8); q.rotateZ(Math.PI / 2); q.rotateY(0.35 * (i - 1.5)); q.translate(-0.48, 0.27 + (i % 2) * 0.05, zc - 0.08 + i * 0.05); p.add('bark', q, ZP); }
  for (let i = 0; i < 6; i++) { const q = cyl(0.035, 0.04, 0.6, 8); q.rotateZ(Math.PI / 2); q.translate(-0.55 + (i % 3) * 0.02, 0.04 + Math.floor(i / 3) * 0.075, zz1 + 0.25 + (i % 3) * 0.08); p.add('bark', q); }   // 灶门外一小堆柴
  p.done();

  // 风箱：一个长木箱，拉杆一推一拉，风从箱口吹进灶膛（炉箅子底下）
  p = part('风箱');
  const fx0 = -1.75, fx1 = zx0 - 0.02;
  p.box('woodRaw', fx0, fx1, 0, 0.05, zc - 0.22, zc + 0.22); p.box('woodRaw', fx0, fx1, 0.43, 0.48, zc - 0.22, zc + 0.22, ZP);
  p.box('woodRaw', fx0, fx1, 0.05, 0.43, zc - 0.22, zc - 0.18); p.box('woodRaw', fx0, fx1, 0.05, 0.43, zc + 0.18, zc + 0.22, ZP);
  p.box('woodRaw', fx0, fx0 + 0.04, 0.05, 0.43, zc - 0.18, zc + 0.18); p.box('woodRaw', fx1 - 0.04, fx1, 0.05, 0.43, zc - 0.18, zc + 0.18);
  const pipe = cyl(0.04, 0.04, 0.2, 10); pipe.rotateZ(Math.PI / 2); pipe.translate(zx0 + 0.04, 0.17, zc); p.add('iron', pipe);
  p.done();
  const piston = new THREE.Group(); piston.name = '风箱拉杆';
  { const plate = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.36, 0.34), M.wood); plate.position.set(-1.25, 0.24, zc); const rod = new THREE.Mesh(cyl(0.015, 0.015, 0.9, 8).rotateZ(Math.PI / 2), M.iron); rod.position.set(-1.68, 0.3, zc); const hd = new THREE.Mesh(cyl(0.025, 0.025, 0.3, 8).rotateX(Math.PI / 2), M.wood); hd.position.set(-2.12, 0.3, zc); piston.add(plate, rod, hd); }
  parts['风箱'].add(piston);

  // 烟囱：贴在后墙外角，从炕梢的烟道口接出去，一直到房顶；半腰一块闸板
  const cx0 = L - 0.5, cx1 = L, cz0 = -0.5, cz1 = 0, CH = 3.4, CP = cut.chim;
  p = part('烟囱');
  p.box('brick', cx0, cx1, 0, 0.14, cz0, cz1, CP);
  p.box('brick', cx0, cx0 + 0.1, 0.14, CH, cz0, cz1, CP); p.box('brick', cx1 - 0.1, cx1, 0.14, CH, cz0, cz1, CP);
  p.box('brick', cx0 + 0.1, cx1 - 0.1, 0.14, CH, cz0, cz0 + 0.1, CP);
  p.box('brick', cx0 + 0.1, cx1 - 0.1, 0.42, CH, cz1 - 0.1, cz1, CP);                         // 靠炕这面下面开口（接烟道口）
  p.box('tile', cx0 - 0.08, cx1 + 0.08, CH, CH + 0.07, cz0 - 0.08, cz1 + 0.08, CP);
  p.box('brick', cx0 + 0.06, cx1 - 0.06, CH + 0.07, CH + 0.2, cz0 + 0.06, cz1 - 0.06, CP);
  p.box('tile', cx0 - 0.6, cx1 + 0.6, 2.62, 2.7, cz0 - 0.6, cz0 + 0.0, CP);                  // 房顶（示意，只画一角）
  p.done();
  const damper = new THREE.Group(); damper.name = '闸板';
  { const plate = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.015, 0.3), M.iron); plate.position.set(L - 0.25, 1.2, -0.25); const hd = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.05, 0.05), M.iron); hd.position.set(L + 0.08, 1.2, -0.25); damper.add(plate, hd); }
  parts['烟囱'].add(damper);

  // 烟火走的路线（每条炕洞一条）
  const P = (x, y, z) => new THREE.Vector3(x, y, z);
  const pre = [P(-0.62, 0.17, zc), P(-0.48, 0.34, zc), P(-0.46, 0.66, zc), P(-0.2, 0.5, zc), P(0.06, 0.29, zc), P(0.3, 0.16, zc)];
  const paths = chans.map(z => [...pre, P(0.55, 0.26, z), P(0.78, 0.3, z), P(L - 0.5, 0.3, z), P(L - 0.28, 0.3, (z + 0.3) / 2), P(L - 0.27, 0.27, 0.05), P(L - 0.25, 0.32, -0.25), P(L - 0.25, 1.2, -0.25), P(L - 0.25, CH + 0.25, -0.25)]);
  const air = [P(-1.6, 0.17, zc), P(fx1, 0.17, zc), P(-0.62, 0.17, zc), P(-0.55, 0.3, zc)];
  // 标注点
  const A = {
    '灶门': P(-0.46, 0.3, zz1), '灶膛': P(-0.6, 0.45, zc), '炉箅子': P(-0.4, 0.21, zc - 0.1), '锅': P(-0.48, zh + 0.2, zc), '风箱': P(-1.4, 0.48, zc), '风箱拉杆': P(-2.12, 0.33, zc),
    '喉眼': P(0.06, 0.29, zc), '落灰坑': P(0.3, -0.05, zc + 0.3), '挡墙': P(0.65, 0.3, 0.3), '炕洞': P(L / 2, 0.22, chans[1]), '洞墙': P(L / 2 + 0.3, H.body, 0.1 + (W - 0.22) / n),
    '炕坯': P(L * 0.75, H.slab, 0.25), '泥面': P(L * 0.3, H.mud, W - 0.3), '炕席': P(L * 0.5, H.top + 0.02, W * 0.55), '炕沿': P(L * 0.6, H.top + 0.06, W - 0.05),
    '烟道口': P(L - 0.27, 0.28, 0.05), '烟囱': P(L - 0.25, 2.2, -0.5), '闸板': P(L + 0.12, 1.2, -0.25), '房顶': P(L - 0.9, 2.7, -0.3),
    '炕头': P(0.4, H.top + 0.05, W * 0.45), '炕梢': P(L - 0.4, H.top + 0.05, W * 0.45),
  };
  return { root, parts, mats, cut, paths, air, anchors: A, heat: { canvas: hc, tex: heatTex }, piston, damper, L, W, zc, chimTop: P(L - 0.25, CH + 0.2, -0.25), potTop: P(-0.48, zh + 0.2, zc), pitPos: P(0.31, 0.2, zc) };
}
