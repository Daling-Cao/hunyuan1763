// =====================================================================
// 街坊规划：按 streetdb.js 的街巷，把院子一座一座排进街坊里
//
// 排法（照着「龟城蛇街、鱼骨状街巷」来）：
//  1. 东西大街两侧第一排是铺面（北侧铺面朝南、南侧铺面朝北），门脸贴着大街；
//  2. 往里一排一排是住宅院子，院子一律坐北朝南、院门开在东南角（坎宅巽门），
//     每排院子前面（南边）留一条 3 米左右的东西小巷（三级巷/胡同），院门开在小巷里；
//  3. 南北向的二级巷把一排排院子切成街坊；巷子、地标、城墙根、水塘一律让开；
//  4. 院子种类按「功能分区」挑：大街铺面、州衙文庙一带官绅大户、南营巷武职大户、
//     城墙根小户、城外西关前店后居；
//  5. 院子后面空出来的地种菜园树（枣、榆），巷口、庙前种槐，水塘边种柳，城壕外种杨。
// 输出全是纯数据（坐标单位米），画图在 planpage.js
// =====================================================================
import { W, OCT_PX, STREETS, LANDMARKS, TOWERS, POND, TERTIARY, BIG_HOUSES, GATES, RICH_QUARTERS } from './streetdb.js';

// —— 几何小工具（二维：[x, z]）——
const sub = (a, b) => [a[0] - b[0], a[1] - b[1]], dot = (a, b) => a[0] * b[0] + a[1] * b[1], len = a => Math.hypot(a[0], a[1]);
function segDist(p, a, b) { const ab = sub(b, a), t = Math.max(0, Math.min(1, dot(sub(p, a), ab) / (dot(ab, ab) || 1))); return len(sub(p, [a[0] + ab[0] * t, a[1] + ab[1] * t])); }
function segSeg(a, b, c, d) {
  const o = (p, q, r) => Math.sign((q[0] - p[0]) * (r[1] - p[1]) - (q[1] - p[1]) * (r[0] - p[0]));
  if (o(a, b, c) !== o(a, b, d) && o(c, d, a) !== o(c, d, b)) return 0;
  return Math.min(segDist(a, c, d), segDist(b, c, d), segDist(c, a, b), segDist(d, a, b));
}
export function inPoly(p, poly) { let c = false; for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) { const a = poly[i], b = poly[j]; if ((a[1] > p[1]) !== (b[1] > p[1]) && p[0] < (b[0] - a[0]) * (p[1] - a[1]) / (b[1] - a[1]) + a[0]) c = !c; } return c; }
export function polyDistToSeg(poly, a, b) { if (inPoly(a, poly)) return 0; let d = 1e9; for (let i = 0; i < poly.length; i++) d = Math.min(d, segSeg(poly[i], poly[(i + 1) % poly.length], a, b)); return d; }
export function satOverlap(A, B) {   // 两个凸多边形是否相交（分离轴）
  for (const P of [A, B]) for (let i = 0; i < P.length; i++) {
    const e = sub(P[(i + 1) % P.length], P[i]), n = [-e[1], e[0]];
    let a0 = 1e9, a1 = -1e9, b0 = 1e9, b1 = -1e9;
    for (const p of A) { const v = dot(p, n); a0 = Math.min(a0, v); a1 = Math.max(a1, v); }
    for (const p of B) { const v = dot(p, n); b0 = Math.min(b0, v); b1 = Math.max(b1, v); }
    if (a1 <= b0 || b1 <= a0) return false;
  }
  return true;
}
export function offsetPoly(pts, d) {   // 凸多边形向内缩 d（d<0 向外）
  const n = pts.length; let area = 0; for (let i = 0; i < n; i++) { const a = pts[i], b = pts[(i + 1) % n]; area += a[0] * b[1] - b[0] * a[1]; }
  const s = area > 0 ? 1 : -1, lines = [];
  for (let i = 0; i < n; i++) { const a = pts[i], b = pts[(i + 1) % n], L = len(sub(b, a)), dir = [(b[0] - a[0]) / L, (b[1] - a[1]) / L]; lines.push([[a[0] - dir[1] * s * d, a[1] + dir[0] * s * d], dir]); }
  return lines.map((_, i) => { const [p1, d1] = lines[(i + n - 1) % n], [p2, d2] = lines[i]; const den = d1[0] * d2[1] - d1[1] * d2[0], t = ((p2[0] - p1[0]) * d2[1] - (p2[1] - p1[1]) * d2[0]) / den; return [p1[0] + d1[0] * t, p1[1] + d1[1] * t]; });
}
// 折线在某个 x 处的 z（东西向街用）、某个 z 处的 x（南北向巷用）
function zAtX(pts, x) { for (let i = 0; i < pts.length - 1; i++) { const a = pts[i], b = pts[i + 1]; if ((x - a[0]) * (x - b[0]) <= 0 && a[0] !== b[0]) return a[1] + (b[1] - a[1]) * (x - a[0]) / (b[0] - a[0]); } return null; }
function xAtZ(pts, z) { for (let i = 0; i < pts.length - 1; i++) { const a = pts[i], b = pts[i + 1]; if ((z - a[1]) * (z - b[1]) <= 0 && a[1] !== b[1]) return a[0] + (b[0] - a[0]) * (z - a[1]) / (b[1] - a[1]); } return null; }

// —— 院子占地：local 盒子 {x0,x1,z0,z1}，front = z1（院门、铺面门脸那一边）——
// 房子绕 y 轴转 ry：x' = x cos + z sin，z' = −x sin + z cos（同 three.js）
export function footprint(b, x, z, ry, pad = 0) {
  const c = Math.cos(ry), s = Math.sin(ry);
  return [[b.x0 - pad, b.z0 - pad], [b.x1 + pad, b.z0 - pad], [b.x1 + pad, b.z1 + pad], [b.x0 - pad, b.z1 + pad]].map(([lx, lz]) => [x + lx * c + lz * s, z - lx * s + lz * c]);
}

// 可重复的随机数
function rng(seed) { let r = seed % 2147483647 || 1; return () => (r = (r * 16807) % 2147483647) / 2147483647; }
const pick = (rnd, w) => { const ks = Object.keys(w).filter(k => w[k] > 0); let t = rnd() * ks.reduce((s, k) => s + w[k], 0); for (const k of ks) { t -= w[k]; if (t <= 0) return k; } return ks[ks.length - 1]; };

export const ZONES = {
  shop: { name: '大街铺面', color: '#c0392b', note: '东西大街两侧：铺面楼、铺面后宅（前店后宅）。主街有商铺、财神庙、当铺巷（有据）；每家卖什么为补足。' },
  guan: { name: '官绅大户', color: '#8e44ad', note: '大街北侧多衙门、学宫、寺庙和官绅大户（推断）。政府南巷两侧多高规格老宅院（有据）。' },
  wu: { name: '武职大户', color: '#2c3e8f', note: '南营巷古为驻兵之地，明清武衙门所在，住有张府、薛家大院等大户（有据）；南城东部武职大户为推断。' },
  min: { name: '普通居民', color: '#7f8c4d', note: '城内一进院、三合院为主（推断）。60 多处明清大院、古民居 154 处（有据）散在其中。' },
  bian: { name: '城根小户', color: '#a0805a', note: '城墙根一带小院、土房（推断：城壕城基后来开放为官地，由百姓自行筑屋）。' },
  fu: { name: '富户大院区', color: '#d4a017', note: '史料没有明说富人住哪一片。按南营巷武衙门与张府、薛家大院（有据），政府南巷高规格老宅（有据），麻家大院在文庙附近（游记）三条线索，划出三处大院集中的地方，多为三进大院（三连院）和两进院（推定）。' },
  guan2: { name: '城外关厢', color: '#d35400', note: '西关顺成街、木市街、南关街：商人、手艺人和乡民，前店后居（有据）；铺子种类为补足。' },
};
// 每个分区里各种院子的比例（键是 layouts.js 里的院子）
const MIX = {
  fu: { dazhai: 6, liangjin: 3, yijin: 1 },
  guan: { dazhai: 3, liangjin: 4, yijin: 3 },
  wu: { dazhai: 3, liangjin: 4, yijin: 3 },
  min: { yijin: 4, liangjin: 2, sanhe: 3, nongjia: 1 },
  bian: { sanhe: 4, nongjia: 4, yaoyuan: 1.5, yijin: 1 },
};
const SHOP_MIX = { pumian: 5, jie: 3 };

// extraObst：外加的障碍（凸多边形 [[x,z],…]），接进龟城3D 时传精细建筑、城内铺子、西关街的占地
// mainWidth：东西大街路面宽（龟城3D 里铺的是 13 米）
// streetShops=false：大街铺面另外摆（龟城3D 用 minju.js 的街铺），这里只从 shopDepth 米以后开始排住宅
// frontMix：城外关厢各街摆什么（键是街名，值是 (沿街米数, 已摆数量) => 比例），不给就用默认
export function makePlan(boxes, { seed = 11, extraObst = [], mainWidth = null, streetShops = true, shopDepth = 16, frontMix = {} } = {}) {
  const rnd = rng(seed);
  const OCT = OCT_PX.map(p => W(...p));
  const inner = offsetPoly(OCT, 16);        // 院子只能盖在这条线以内（城墙 10 米 + 城根路）
  const streets = STREETS.map(s => ({ ...s, pts: s.px.map(p => W(...p)) }));
  if (mainWidth) streets[0].width = mainWidth;
  const lots = [], trees = [], alleys = [], notes = [];
  // 障碍：地标（外扩 5 米）、钟鼓楼、水塘、北极阁台
  const obst = [];
  for (const l of LANDMARKS) { const a = W(l.r[0], l.r[1]), b = W(l.r[2], l.r[3]); obst.push([[a[0] - 5, a[1] - 5], [b[0] + 5, a[1] - 5], [b[0] + 5, b[1] + 5], [a[0] - 5, b[1] + 5]]); }
  for (const t of TOWERS) { const c = W(...t.px), r = t.size; obst.push([[c[0] - r, c[1] - r], [c[0] + r, c[1] - r], [c[0] + r, c[1] + r], [c[0] - r, c[1] + r]]); }
  const pc = W(...POND.px); obst.push([0, 1, 2, 3, 4, 5, 6, 7].map(i => [pc[0] + Math.cos(i * Math.PI / 4) * (POND.rx + 6) / 0.93, pc[1] + Math.sin(i * Math.PI / 4) * (POND.rz + 6) / 0.93]));
  { const c = W(1075, 165); obst.push([[c[0] - 20, c[1]], [c[0] + 20, c[1]], [c[0] + 20, c[1] + 42], [c[0] - 20, c[1] + 42]]); }
  obst.push(...extraObst);
  // 西关堡的土墙（北、南、西三面）、沙河
  { const c = [[120, 545], [345, 545], [345, 860], [120, 860]].map(p => W(...p)), wl = (a, b) => obst.push([[Math.min(a[0], b[0]) - 2, Math.min(a[1], b[1]) - 2], [Math.max(a[0], b[0]) + 2, Math.min(a[1], b[1]) - 2], [Math.max(a[0], b[0]) + 2, Math.max(a[1], b[1]) + 2], [Math.min(a[0], b[0]) - 2, Math.max(a[1], b[1]) + 2]]);
    wl(c[0], c[1]); wl(c[3], c[2]); wl(c[0], c[3]); const rx = W(40, 0)[0]; obst.push([[rx - 12, -700], [rx + 12, -700], [rx + 12, 900], [rx - 12, 900]]); }
  const moatOuter = offsetPoly(OCT, -56), outside = fp => fp.every(p => !inPoly(p, moatOuter));
  // 城门内侧留一块空地
  for (const g of GATES.slice(0, 3)) { const c = W(...g.px); obst.push([[c[0] - 22, c[1] - 22], [c[0] + 22, c[1] - 22], [c[0] + 22, c[1] + 22], [c[0] - 22, c[1] + 22]]); }
  const polygonBounds = points => {
    let minX = Infinity, minZ = Infinity, maxX = -Infinity, maxZ = -Infinity;
    for (const [x, z] of points) {
      minX = Math.min(minX, x); maxX = Math.max(maxX, x);
      minZ = Math.min(minZ, z); maxZ = Math.max(maxZ, z);
    }
    return { minX, minZ, maxX, maxZ };
  };
  const overlapsBounds = (a, b, padding = 0) =>
    a.minX <= b.maxX + padding && a.maxX >= b.minX - padding &&
    a.minZ <= b.maxZ + padding && a.maxZ >= b.minZ - padding;
  const obstacleBounds = obst.map(poly => ({ poly, box: polygonBounds(poly) }));
  const streetSegments = streets.flatMap(s => s.pts.slice(1).map((b, i) => {
    const a = s.pts[i];
    return { a, b, box: polygonBounds([a, b]), clearance: s.width / 2 + 0.6 };
  }));
  const grid = new Map(), G = 40, gk = (x, z) => Math.floor(x / G) + ',' + Math.floor(z / G);
  const free = (fp, inside = true) => {
    if (inside && !fp.every(p => inPoly(p, inner))) return false;
    const box = polygonBounds(fp);
    if (obstacleBounds.some(o => overlapsBounds(box, o.box) && satOverlap(fp, o.poly))) return false;
    for (const segment of streetSegments) {
      const { a, b, clearance } = segment;
      if (overlapsBounds(box, segment.box, clearance) && polyDistToSeg(fp, a, b) < clearance) return false;
    }
    for (let gx = Math.floor(box.minX / G); gx <= Math.floor(box.maxX / G); gx++) for (let gz = Math.floor(box.minZ / G); gz <= Math.floor(box.maxZ / G); gz++)
      for (const o of grid.get(gx + ',' + gz) || []) if (satOverlap(fp, o.fp)) return false;
    return true;
  };
  const add = (key, x, z, ry, zone, extra = {}) => {
    const fp = footprint(boxes[key], x, z, ry, 0.2), lot = { key, x, z, ry, zone, fp, ...extra }; lots.push(lot);
    const xs = fp.map(p => p[0]), zs = fp.map(p => p[1]);
    for (let gx = Math.floor(Math.min(...xs) / G); gx <= Math.floor(Math.max(...xs) / G); gx++) for (let gz = Math.floor(Math.min(...zs) / G); gz <= Math.floor(Math.max(...zs) / G); gz++) { const k = gx + ',' + gz; if (!grid.has(k)) grid.set(k, []); grid.get(k).push(lot); }
    return lot;
  };
  const occupied = (p, r = 1.5) => { for (const o of grid.get(gk(...p)) || []) if (inPoly(p, offsetPoly(o.fp, -r))) return true; return false; };
  const onStreet = (p, extra = 1) => streets.some(s => s.pts.some((a, i) => i < s.pts.length - 1 && segDist(p, a, s.pts[i + 1]) < s.width / 2 + extra));
  const wallDist = p => Math.min(...OCT.map((a, i) => segDist(p, a, OCT[(i + 1) % OCT.length])));
  const near = (p, px, r) => { const q = W(...px); return Math.hypot(p[0] - q[0], p[1] - q[1]) < r; };
  const zoneAt = (p, side) => {
    if (RICH_QUARTERS.some(q => near(p, q.px, q.r)) && wallDist(p) > 40) return 'fu';
    if (side === 'S' && (p[0] > W(1560, 0)[0] || near(p, [1640, 820], 120))) return 'wu';
    if (wallDist(p) < 62) return 'bian';
    if (side === 'S' && Math.abs(p[0] - W(975, 0)[0]) < 40 && p[1] < W(0, 900)[1]) return 'guan';   // 政府南巷两侧
    if (side === 'N' && ['zhouzhi', 'wenmiao', 'yongansi', 'chenghuangmiao'].some(id => { const l = LANDMARKS.find(q => q.id === id); return near(p, [(l.r[0] + l.r[2]) / 2, (l.r[1] + l.r[3]) / 2], 150); })) return 'guan';
    return 'min';
  };
  const dims = k => { const b = boxes[k]; return { w: b.x1 - b.x0, d: b.z1 - b.z0 }; };

  const main = streets[0];
  const lanesN = streets.filter(s => s.side === 'N'), lanesS = streets.filter(s => s.side === 'S');
  // 街坊的东西边界：两条相邻二级巷在大街处的 x
  const bounds = ls => { const xs = ls.map(s => s.pts[0][0]).sort((a, b) => a - b); return [-470, ...xs, 470]; };
  const laneX = (ls, z, x0, dir) => {   // 在 z 这条线上，离 x0 最近的（dir=-1 往西 / +1 往东）一条巷的 x
    let best = null; for (const s of ls) { const x = xAtZ(s.pts, z); if (x == null) continue; if ((x - x0) * dir > 0 && (best == null || Math.abs(x - x0) < Math.abs(best - x0))) best = x; } return best;
  };

  for (const side of ['N', 'S']) {
    const sg = side === 'N' ? -1 : 1, lanes = side === 'N' ? lanesN : lanesS, B = bounds(lanes);
    for (let bi = 0; bi < B.length - 1; bi++) {
      const xa = B[bi], xb = B[bi + 1];
      // ① 大街铺面
      let base = null;
      for (let x = xa + 2; streetShops && x < xb - 2;) {
        const key = pick(rnd, SHOP_MIX), b = boxes[key], ry = side === 'N' ? 0 : Math.PI;
        const w = dims(key).w, zz = [0, 0.25, 0.5, 0.75, 1].map(t => zAtX(main.pts, x + w * t)); if (zz.some(v => v == null)) { x += 2; continue; }
        const edge = (side === 'N' ? Math.min(...zz) : Math.max(...zz)) + sg * (main.width / 2 + 1.0);
        // 北侧：门脸 z1 贴 edge → z = edge − z1；南侧转 180°：世界 z = z − local z → z = edge + z1
        const lx = side === 'N' ? x - b.x0 : x + b.x1, lz = side === 'N' ? edge - b.z1 : edge + b.z1;
        const fp = footprint(b, lx, lz, ry, 0.2);
        if (free(fp)) { add(key, lx, lz, ry, 'shop', { side }); const back = side === 'N' ? lz + b.z0 : lz - b.z0; base = base == null ? back : (side === 'N' ? Math.min(base, back) : Math.max(base, back)); x += dims(key).w + 0.5; }
        else x += 1.5;
      }
      if (base == null) base = zAtX(main.pts, (xa + xb) / 2) + sg * (main.width / 2 + 1 + (streetShops ? 0 : shopDepth));
      base += sg * 0.5;
      // ② 一排排住宅院子
      let empty = 0;
      for (let row = 0; row < 18 && empty < 3; row++) {
        const aw = 3 + Math.round(rnd() * 2) / 2;           // 小巷宽 3～4 米
        const cx = (xa + xb) / 2;
        // 北城：先留小巷再放院子；南城：先放院子再留小巷（院门都朝南开在小巷里）
        const probe = [cx, base + sg * 15], zone0 = zoneAt(probe, side);
        const rich = [0.1, 0.3, 0.5, 0.7, 0.9].some(f => zoneAt([xa + (xb - xa) * f, base + sg * 20], side) === 'fu');   // 这一排有一段在富户区：排深一点，好放三进大院
        const D = rich ? 45 : zone0 === 'guan' || zone0 === 'wu' ? (rnd() < 0.45 ? 45 : 35) : zone0 === 'bian' ? 25 : (rnd() < 0.3 ? 35 : 30);
        const front = side === 'N' ? base - aw : base + D;   // 这排院门所在的线
        let placed = 0, minX = 1e9, maxX = -1e9;
        for (let x = xa + 1; x < xb - 1;) {
          const p = [x + 10, front - 12], zone = zoneAt(p, side);
          const mix = { ...MIX[zone] }; for (const k in mix) if (dims(k).d > D + 0.01) mix[k] = 0;
          if (!Object.values(mix).some(v => v > 0)) { x += 2; continue; }
          let ok = false;
          for (let tries = 0; tries < 3 && !ok; tries++) {
            const key = tries < 2 ? pick(rnd, mix) : 'sanhe', b = boxes[key]; if (dims(key).d > D + 0.01) continue;
            const lx = x - b.x0, lz = front - b.z1, fp = footprint(b, lx, lz, 0, 0.2);
            if (free(fp)) {
              add(key, lx, lz, 0, zone, { side });
              const gap = D - dims(key).d;   // 后头空出来的地：种棵树当菜园
              if (gap > 4 && rnd() < 0.7) { const t = [lx + (b.x0 + b.x1) / 2 + (rnd() - 0.5) * 8, lz + b.z0 - gap / 2]; if (!onStreet(t) && !occupied(t, 0)) trees.push({ kind: rnd() < 0.6 ? 'zao' : 'yu', x: t[0], z: t[1], why: '院后菜园' }); }
              placed++; minX = Math.min(minX, lx + b.x0); maxX = Math.max(maxX, lx + b.x1); x += dims(key).w + 0.4 + (rnd() < 0.2 ? 2 : 0); ok = true;
            }
          }
          if (!ok) x += 1.5;
        }
        if (placed) {
          empty = 0;
          // 这排的小巷：两头尽量接到旁边的二级巷上
          const zc = side === 'N' ? base - aw / 2 : front + aw / 2;
          const xl = laneX(lanes, zc, minX + 1, -1), xr = laneX(lanes, zc, maxX - 1, 1);
          const x0 = xl != null && minX - xl < 30 ? xl : minX - 1.5, x1 = xr != null && xr - maxX < 30 ? xr : maxX + 1.5;
          alleys.push({ side, z: zc, x0, x1, width: aw, block: bi, row, n: placed });
        } else empty++;
        base = side === 'N' ? front - D - 0.4 : front + aw;
      }
    }
  }

  // ③ 城外：沿关厢街两侧排铺面和院子，门脸朝街
  const frontage = (s, mixFn, sides = [-1, 1], startAt = 0) => {
    if (!s) return; const P = s.pts, counts = {};
    if (frontMix[s.name]) mixFn = frontMix[s.name];
    for (const sd of sides) {
      let acc = 0;
      for (let i = 0; i < P.length - 1; i++) {
        const a = P[i], b = P[i + 1], L = len(sub(b, a)), d = [(b[0] - a[0]) / L, (b[1] - a[1]) / L], n = [-d[1], d[0]];
        const f = [-n[0] * sd, -n[1] * sd], ry = Math.atan2(f[0], f[1]);
        for (let t = 0; t < L;) {
          if (acc + t < startAt) { t += 2; continue; }
          const key = pick(rnd, mixFn(acc + t, counts)), bx = boxes[key], w = dims(key).w;
          // 沿街方向：本地 x 轴转到世界后是哪个方向
          const ax = [Math.cos(ry), -Math.sin(ry)], along = dot(ax, d) > 0 ? 1 : -1;
          const p = [a[0] + d[0] * (t + w / 2), a[1] + d[1] * (t + w / 2)], off = s.width / 2 + 1.0 + bx.z1;
          const cxl = (bx.x0 + bx.x1) / 2;
          const lx = p[0] - f[0] * off - ax[0] * cxl, lz = p[1] - f[1] * off - ax[1] * cxl;
          const fp = footprint(bx, lx, lz, ry, 0.2);
          if (t + w < L + 4 && outside(fp) && free(fp, false)) { add(key, lx, lz, ry, 'guan2', { street: s.name }); counts[key] = (counts[key] || 0) + 1; t += w + 0.6; }
          else t += 2;
          void along;
        }
        acc += L;
      }
    }
  };
  const byName = n => streets.find(s => s.name === n);
  frontage(byName('顺成街'), x => x < 150 ? { pumian: 4, jie: 3, chedian: 2 } : { pumian: 3, chedian: 2, nongjia: 2 });
  frontage(byName('木市街'), () => ({ chedian: 3, pumian: 2, nongjia: 3, yaoyuan: 1 }));
  frontage(byName('南关街'), () => ({ pumian: 3, nongjia: 3, sanhe: 2 }));
  frontage(byName('东关路'), () => ({ nongjia: 3, sanhe: 2, yaoyuan: 1 }));
  if (frontMix['西关堡南门道']) frontage(byName('西关堡南门道'), frontMix['西关堡南门道']);
  // 关厢第二排：乡民小院（坐北朝南，散一些）
  for (let i = 0; i < 900; i++) {
    const c = [[-560, 10], [-560, 190], [-10, 480], [530, 0], [-600, 280], [-470, 230]][i % 6], r = [75, 90, 70, 45, 80, 60][i % 6];
    const key = pick(rnd, { nongjia: 4, yaoyuan: 2, sanhe: 1 }), b = boxes[key];
    const x = c[0] + (rnd() - 0.5) * 2 * r, z = c[1] + (rnd() - 0.5) * 2 * r, fp = footprint(b, x, z, 0, 2.5);
    if (outside(fp) && free(fp, false)) add(key, x, z, 0, 'guan2', { street: '关厢' });
  }

  // 三级巷起名字：每个名字找最近的一条同侧小巷
  for (const t of TERTIARY) {
    const p = W(...t.at); let best = null, bd = 1e9;
    for (const a of alleys) if (a.side === t.side && !a.name) { const d = segDist(p, [a.x0, a.z], [a.x1, a.z]); if (d < bd) { bd = d; best = a; } }
    if (best) Object.assign(best, { name: t.name, tnote: t.note });
  }
  // 有名大院：把附近一座院子换成三进大院并标上（exact：位置已确认的，直接标在最近的那座院子上）
  for (const h of BIG_HOUSES) {
    const p = W(...h.near); let best = null, bd = 1e9;
    for (const l of lots) if (['wu', 'guan', 'min', 'fu'].includes(l.zone)) { const d = Math.hypot(l.x - p[0], l.z - p[1]) + (h.exact || l.key === 'dazhai' ? 0 : 40); if (d < bd && !l.famous && (h.exact || l.key === 'dazhai' || l.key === 'liangjin')) { bd = d; best = l; } }
    if (best) Object.assign(best, { famous: h.name, fnote: h.note });
  }

  // ④ 树
  // 二级巷口、巷里：槐、榆
  for (const s of [...lanesN, ...lanesS]) {
    const P = s.pts; for (let i = 0; i < P.length - 1; i++) {
      const a = P[i], b = P[i + 1], L = len(sub(b, a)), d = sub(b, a).map(v => v / L), n = [-d[1], d[0]];
      for (let t = 14; t < L; t += 22 + rnd() * 30) { const sd = rnd() < 0.5 ? -1 : 1, q = [a[0] + d[0] * t + n[0] * sd * (s.width / 2 + 0.9), a[1] + d[1] * t + n[1] * sd * (s.width / 2 + 0.9)];
        if (!occupied(q, 0.3) && !onStreet(q, 0.4) && !obst.some(o => inPoly(q, o)) && inPoly(q, inner)) trees.push({ kind: rnd() < 0.65 ? 'huai' : 'yu', x: q[0], z: q[1], why: '巷边' }); }
    }
  }
  // 庙前、衙前一对槐树
  for (const l of LANDMARKS) { const a = W(l.r[0], l.r[1]), b = W(l.r[2], l.r[3]); for (const s of [-1, 1]) { const q = [(a[0] + b[0]) / 2 + s * 7, b[1] - 3]; if (!onStreet(q, 0.6)) trees.push({ kind: 'huai', x: q[0], z: q[1], why: '庙前/衙前' }); } }
  // 水塘边柳树
  for (let i = 0; i < 14; i++) { const ang = i / 14 * Math.PI * 2 + rnd() * 0.2; trees.push({ kind: 'liu', x: pc[0] + Math.cos(ang) * (POND.rx + 2.5), z: pc[1] + Math.sin(ang) * (POND.rz + 2.5), why: '水塘边' }); }
  // 城壕外杨树一圈、偶尔柳树
  const moatOut = offsetPoly(OCT, -56);
  for (let i = 0; i < moatOut.length; i++) { const a = moatOut[i], b = moatOut[(i + 1) % moatOut.length], L = len(sub(b, a));
    for (let t = 6; t < L; t += 11 + rnd() * 9) { const q = [a[0] + (b[0] - a[0]) * t / L, a[1] + (b[1] - a[1]) * t / L]; if (!onStreet(q, 3) && !occupied(q, -1)) trees.push({ kind: rnd() < 0.8 ? 'yang' : 'liu', x: q[0], z: q[1], why: '城壕外' }); } }
  // 关厢、城外零散的杨、榆
  for (let i = 0; i < 220; i++) { const q = [(rnd() - 0.5) * 1300, (rnd() - 0.5) * 1100]; if (inPoly(q, offsetPoly(OCT, -62)) || onStreet(q, 3) || occupied(q, -2)) continue; trees.push({ kind: ['yang', 'yu', 'yang', 'liu'][i % 4], x: q[0], z: q[1], why: '城外' }); }

  return { streets, lots, trees, alleys, OCT, inner, obst, notes };
}
