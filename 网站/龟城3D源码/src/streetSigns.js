import * as THREE from 'three';
import { CSS2DObject } from 'three/addons/renderers/CSS2DRenderer.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { STREETS, SRC, CONF_TEXT } from '../民居样板/src/streetdb.js';
import { W } from './city.js';

// =====================================================================
// 街名：有据可查的街巷（街巷数据库里名称「有据」的，加上政府南巷和有名字的三级巷）
// · 地图上：每条街标上名字（镜头高的时候看得见；三级巷注「位置推测」）
// · 街上：每个路口立一根木头指路牌——上面一块写这条街、箭头指进这条街；
//   下面一块写它接上的那条街，两头尖，顺着那条街的方向
// 指路牌是给今天的人认路的导览设施，不是清代原物
// =====================================================================
const segDist = (p, a, b) => { const abx = b[0] - a[0], abz = b[1] - a[1], L2 = abx * abx + abz * abz || 1, t = Math.max(0, Math.min(1, ((p[0] - a[0]) * abx + (p[1] - a[1]) * abz) / L2)); return [Math.hypot(p[0] - a[0] - abx * t, p[1] - a[1] - abz * t), t]; };

// 木牌的贴图：木色底、箭头形（one：单头朝右；both：两头尖）、墨字
const texCache = new Map();
function boardTex(text, kind, flip) {
  const key = text + kind + flip; if (texCache.has(key)) return texCache.get(key);
  const w = 512, h = 96, cv = document.createElement('canvas'); cv.width = w; cv.height = h; const g = cv.getContext('2d');
  if (flip) { g.translate(w, 0); g.scale(-1, 1); }   // 背面：箭头还是朝世界里同一个方向
  const tip = 44; g.beginPath();
  if (kind === 'both') { g.moveTo(0, h / 2); g.lineTo(tip, 4); g.lineTo(w - tip, 4); g.lineTo(w, h / 2); g.lineTo(w - tip, h - 4); g.lineTo(tip, h - 4); }
  else { g.moveTo(6, 4); g.lineTo(w - tip, 4); g.lineTo(w, h / 2); g.lineTo(w - tip, h - 4); g.lineTo(6, h - 4); }
  g.closePath(); g.fillStyle = '#9a6a3c'; g.fill(); g.save(); g.clip();
  for (let i = 0; i < 26; i++) { g.strokeStyle = `rgba(${60 + (i * 37) % 40},${35 + (i * 17) % 25},15,0.25)`; g.lineWidth = 1 + (i % 3); const y = (i * 37) % h; g.beginPath(); g.moveTo(0, y); g.bezierCurveTo(w * 0.3, y + 4, w * 0.6, y - 4, w, y + 2); g.stroke(); }
  g.restore(); g.lineWidth = 4; g.strokeStyle = '#4a2e17'; g.stroke();
  if (flip) { g.setTransform(1, 0, 0, 1, 0, 0); }
  const fs = Math.min(64, Math.floor((w - 2 * tip - 30) / Math.max(1, text.length) / 1.02));
  g.font = `bold ${fs}px "Noto Serif SC","Songti SC","SimSun","STSong",serif`; g.fillStyle = '#25150a'; g.textAlign = 'center'; g.textBaseline = 'middle';
  const cx = kind === 'both' ? w / 2 : (flip ? w / 2 + tip / 2 : w / 2 - tip / 2);
  g.fillText(text, cx, h / 2 + 3);
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  const m = new THREE.MeshStandardMaterial({ map: t, transparent: true, alphaTest: 0.5, roughness: 0.85 });
  texCache.set(key, m); return m;
}

// alleys：minju 规划出来的东西小巷（有名字的才立牌）
export function buildStreetSigns(scene, { alleys = [], avoid = [] } = {}) {
  const root = new THREE.Group(); root.name = '街名指路牌'; scene.add(root);
  const grp = s => s.cls === 'main' ? '东西大街' : s.cls === 'market' ? '城外关厢' : s.side === 'N' ? '北城南北巷（东→西）' : '南城南北巷（东→西）';
  const list = STREETS.filter(s => s.conf.name !== 'illustrative').map(s => ({ name: s.name, modern: s.modern, width: s.width, cls: s.cls, group: grp(s), pts: s.px.map(p => { const v = W(...p); return [v.x, v.y]; }), guess: false,
    conf: s.conf, src: (s.src || []).map(k => SRC[k]), note: s.note || '' }));
  for (const a of alleys) if (a.name) list.push({ name: a.name, width: a.width, cls: 'alley', group: '东西小巷（名称有据，位置推测）', pts: [[a.x0, a.z], [a.x1, a.z]], guess: true,
    conf: { name: 'confirmed', geom: 'illustrative' }, src: [SRC.han], note: '三级巷：名称见于老城街巷表，具体在哪个街坊是推测的。' + (a.tnote || '') });
  const all = [...list, ...STREETS.filter(s => s.conf.name === 'illustrative').map(s => ({ name: null, width: s.width, pts: s.px.map(p => { const v = W(...p); return [v.x, v.y]; }) }))];
  const inAvoid = p => avoid.some(r => p[0] > r[0] && p[0] < r[2] && p[1] > r[1] && p[1] < r[3]);

  // 柱子、底座合成一块
  const wood = new THREE.MeshStandardMaterial({ color: '#5b3b22', roughness: 0.9 }), stone = new THREE.MeshStandardMaterial({ color: '#8d877c', roughness: 0.95 });
  const postG = [], baseG = [], boardSides = [];
  const BW = 1.55, BH = 0.29;
  const posts = [];
  function addPost(p, boards) {
    const c = new THREE.CylinderGeometry(0.07, 0.085, 2.95, 8); c.translate(p[0], 1.475, p[1]); postG.push(c);
    const k = new THREE.ConeGeometry(0.11, 0.16, 8); k.translate(p[0], 3.03, p[1]); postG.push(k);
    const b = new THREE.BoxGeometry(0.42, 0.22, 0.42); b.translate(p[0], 0.11, p[1]); baseG.push(b);
    boards.forEach(({ text, dir, both, shift = 0 }, i) => {
      const y = 2.55 - i * 0.42, ry = -Math.atan2(dir[1], dir[0]);
      const off = both ? shift : BW / 2 - 0.06;
      const cx = p[0] + dir[0] * off, cz = p[1] + dir[1] * off;
      for (const side of [0, 1]) {   // 正反两面
        const m = new THREE.Mesh(new THREE.PlaneGeometry(BW, BH), boardTex(text, both ? 'both' : 'one', side === 1));
        m.position.set(cx, y, cz); m.rotation.y = ry + (side ? Math.PI : 0);
        m.position.x += Math.sin(ry + (side ? Math.PI : 0)) * 0.012; m.position.z += Math.cos(ry + (side ? Math.PI : 0)) * 0.012;
        m.castShadow = true; m.name = '指路牌：' + text; root.add(m);
      }
      const back = new THREE.BoxGeometry(BW - 0.08, BH - 0.06, 0.02); back.rotateY(ry); back.translate(cx, y, cz); postG.push(back);   // 两面中间的木板芯
    });
    posts.push(p);
  }

  for (const s of list) {
    const P = s.pts; let placed = 0;
    for (const end of [0, 1, 2]) {   // 2：两头都没接上别的街（城外的木市街、位置推测的小巷）就在起头立一根
      if (end === 2 && placed) break;
      const E = end === 1 ? P[P.length - 1] : P[0], N = end === 1 ? P[P.length - 2] : P[1];
      const L = Math.hypot(N[0] - E[0], N[1] - E[1]); if (L < 1) continue;
      const d = [(N[0] - E[0]) / L, (N[1] - E[1]) / L];   // 从路口指进这条街
      // 这一头接上了哪条街
      let other = null, best = 1e9, od = null;
      for (const o of all) { if (o === s) continue; for (let i = 0; i < o.pts.length - 1; i++) { const [dist] = segDist(E, o.pts[i], o.pts[i + 1]); if (dist < o.width / 2 + 4 && dist - o.width / 2 < best) { best = dist - o.width / 2; other = o; const a = o.pts[i], b = o.pts[i + 1], l = Math.hypot(b[0] - a[0], b[1] - a[1]); od = [(b[0] - a[0]) / l, (b[1] - a[1]) / l]; } } }
      if (end === 2) other = null; else if (!other && s.cls !== 'main') continue;   // 走不通的一头（顶到庙、城墙）不立
      // 牌子立在这条街口的右手边路沿上，退进巷口一点，躲开路面和楼
      const n = [-d[1], d[0]];
      let spot = null;
      let spotSd = 1;
      for (let k = 0; k < 26 && !spot; k++) {
        const into = (other ? other.width / 2 : 18) + 1.2 + k * 1.5;
        for (const sd of [1, -1]) { const q = [E[0] + d[0] * into + n[0] * sd * (s.width / 2 + 0.25), E[1] + d[1] * into + n[1] * sd * (s.width / 2 + 0.25)]; if (!inAvoid(q) && !posts.some(o => Math.hypot(o[0] - q[0], o[1] - q[1]) < 3)) { spot = q; spotSd = sd; break; } }
      }
      if (!spot) continue;
      const boards = [{ text: s.name, dir: d }];
      if (other && other.name) { const toLane = (od[0] * -n[0] + od[1] * -n[1]) * spotSd > 0 ? 1 : -1; boards.push({ text: other.name, dir: od, both: true, shift: 0.7 * toLane }); }   // 两头尖的那块往街心挪一点，别戳进房子
      addPost(spot, boards); placed++; if (!s.spot) { s.spot = spot; s.dir = d; }
    }
  }
  if (postG.length) { const m = new THREE.Mesh(mergeGeometries(postG.map(g => g.index ? g.toNonIndexed() : g)), wood); m.castShadow = m.receiveShadow = true; m.name = '指路牌木柱'; root.add(m); }
  if (baseG.length) { const m = new THREE.Mesh(mergeGeometries(baseG.map(g => g.index ? g.toNonIndexed() : g)), stone); m.castShadow = m.receiveShadow = true; m.name = '指路牌底座'; root.add(m); }

  // 地图上的街名
  const labels = [];
  for (const s of list) {
    const P = s.pts; let tot = 0; const seg = []; for (let i = 0; i < P.length - 1; i++) { const l = Math.hypot(P[i + 1][0] - P[i][0], P[i + 1][1] - P[i][1]); seg.push(l); tot += l; }
    const at = s.cls === 'main' ? [0.2, 0.62] : [0.5];
    for (const f of at) {
      let r = tot * f, i = 0; while (i < seg.length - 1 && r > seg[i]) { r -= seg[i]; i++; }
      const t = r / seg[i], x = P[i][0] + (P[i + 1][0] - P[i][0]) * t, z = P[i][1] + (P[i + 1][1] - P[i][1]) * t;
      const el = document.createElement('div'); el.className = 'stname ' + s.cls; el.innerHTML = s.name + (s.guess ? '<small>位置推测</small>' : '');
      const o = new CSS2DObject(el); o.position.set(x, 2, z); scene.add(o); labels.push({ o, cls: s.cls });
    }
  }
  let shown = null;
  return {
    root, count: posts.length, names: list.map(s => s.name), streets: list, CONF_TEXT,
    // 镜头低（步行、贴近地面）或关了标签就不显示地图街名；三级巷要镜头再低一些才显示，免得太挤
    updateLabels(on, camY) {
      const key = on ? (camY > 220 ? 1 : camY > 25 ? 2 : 0) : 0;   // 小巷名拉近了才显示 if (key === shown) return; shown = key;
      for (const l of labels) l.o.visible = key === 2 || (key === 1 && (l.cls === 'main' || l.cls === 'market'));   // 远看只显示大街、市街
    },
  };
}
