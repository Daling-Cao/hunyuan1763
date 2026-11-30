import * as THREE from 'three';

const sm = t => t * t * (3 - 2 * t);

// 通用参数曲面
export function surface(fn, nu, nv, uvFn, flip = false) {
  const pos = [], uv = [], idx = [];
  for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) {
    const u = i / nu, v = j / nv; const p = fn(u, v);
    pos.push(p.x, p.y, p.z); const t = uvFn(u, v); uv.push(t[0], t[1]);
  }
  for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) {
    const a = j * (nu + 1) + i, b = a + 1, c = a + nu + 1, d = c + 1;
    if (flip) idx.push(a, b, c, b, d, c); else idx.push(a, c, b, b, c, d);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx); g.computeVertexNormals();
  return g;
}

// 方形一圈屋檐（腰檐 / 庑殿下半）
// Wo 外檐半宽, Wi 内侧半宽(贴墙), yo 檐口高, yi 内侧高, flare 角部出翘(水平), lift 角部起翘(竖直)
export function eaveRing(o, M) {
  const { Wo, Wi, yo, yi, flare = 0.5, lift = 0.6, corner = 0.32, thick = 0.22 } = o;
  // 长方形：WoX/WoZ 外檐半宽（x、z 方向），WiX/WiZ 内侧半宽；不给就当正方形
  const WoX = o.WoX ?? Wo, WoZ = o.WoZ ?? Wo, WiX = o.WiX ?? Wi, WiZ = o.WiZ ?? Wi;
  const grp = new THREE.Group();
  const cf = f => Math.max(sm(Math.max(0, 1 - f / corner)), sm(Math.max(0, 1 - (1 - f) / corner)));
  const P = (k, f, v, dy = 0, ds = 0) => {
    const c = cf(f), p = -1 + 2 * f, w = 1 - v;
    const odd = k % 2 === 1;
    const Ao = odd ? WoZ : WoX, Ai = odd ? WiZ : WiX, Do = odd ? WoX : WoZ, Di = odd ? WiX : WiZ;
    const a = Ai + (Ao - Ai) * w + flare * c * c * w + ds, d = Di + (Do - Di) * w + flare * c * c * w + ds;
    const y = yo + (yi - yo) * (0.3 * v + 0.7 * v * v) + lift * c * c * w * w + dy;
    let x, z;
    switch (k) { case 0: x = p * a; z = d; break; case 1: x = d; z = -p * a; break; case 2: x = -p * a; z = -d; break; default: x = -d; z = p * a; }
    return new THREE.Vector3(x, y, z);
  };
  const Wo_ = Math.max(WoX, WoZ), Wi_ = Math.max(WiX, WiZ);
  const slope = Math.hypot(Wo_ - Wi_, yi - yo);
  for (let k = 0; k < 4; k++) {
    const top = surface((u, v) => P(k, u, v), 40, 12, (u, v) => [(-1 + 2 * u) * Wo_ / 2, v * slope / 2], true);
    grp.add(new THREE.Mesh(top, M.tile));
    const under = surface((u, v) => P(k, u, v, -thick), 40, 8, (u, v) => [(-1 + 2 * u) * Wo_ / 1.2, v * slope / 2]);
    grp.add(new THREE.Mesh(under, M.rafter));
    // 檐口（瓦当、滴水一条）
    const fas = surface((u, v) => P(k, u, 0, -thick * v - 0.02, 0.03), 40, 1, (u, v) => [u * Wo_ * 4, v]);
    grp.add(new THREE.Mesh(fas, M.eaveEdge));
    // 戗脊
    const pts = []; for (let i = 0; i <= 16; i++) pts.push(P(k, 1, i / 16, 0.12));
    const tip = pts[0].clone(); const dir = new THREE.Vector3(tip.x, 0, tip.z).normalize();
    pts.unshift(tip.clone().addScaledVector(dir, 0.35).add(new THREE.Vector3(0, 0.25, 0)));
    const curve = new THREE.CatmullRomCurve3(pts);
    grp.add(new THREE.Mesh(new THREE.TubeGeometry(curve, 40, 0.11, 6, false), M.ridge));
    // 仙人走兽（小件）
    for (let i = 1; i <= 4; i++) {
      const p = curve.getPoint(0.06 + i * 0.07);
      const b = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.2, 0.12), M.beast);
      b.position.copy(p).add(new THREE.Vector3(0, 0.17, 0)); grp.add(b);
    }
    // 套兽
    const ts = new THREE.Mesh(new THREE.ConeGeometry(0.1, 0.35, 6), M.ridge);
    ts.position.copy(curve.getPoint(0)); ts.lookAt(curve.getPoint(0.06)); ts.rotateX(-Math.PI / 2); grp.add(ts);
  }
  grp.userData.P = P;
  return grp;
}

// 悬山/歇山上部的一个两坡屋面（沿 axis 方向的脊）
// half: 屋面沿脊方向半长; w: 檐口到脊的水平半宽; y0 檐口高; y1 脊高
export function gableRoof(o, M) {
  const { half, w, y0, y1, axis = 'x', thick = 0.18, gableText = null, plaque = null } = o;
  const grp = new THREE.Group();
  const put = (a, b, y) => axis === 'x' ? new THREE.Vector3(a, y, b) : new THREE.Vector3(b, y, a);
  const prof = v => y0 + (y1 - y0) * (0.3 * v + 0.7 * v * v);
  const slope = Math.hypot(w, y1 - y0);
  for (const sgn of [1, -1]) {
    const fn = (dy, ext) => (u, v) => {
      const a = (-1 + 2 * u) * (half + ext); const b = sgn * w * (1 - v);
      return put(a, b, prof(v) + dy);
    };
    const flip = (axis === 'x') === (sgn < 0);
    grp.add(new THREE.Mesh(surface(fn(0, 0.3), 16, 12, (u, v) => [(-1 + 2 * u) * half / 2, v * slope / 2], !flip), M.tile));
    grp.add(new THREE.Mesh(surface(fn(-thick, 0.3), 16, 8, (u, v) => [(-1 + 2 * u) * half / 1.2, v * slope / 2], flip), M.rafter));
    grp.add(new THREE.Mesh(surface((u, v) => { const p = fn(0, 0.3)(u, 0); p.y -= thick * v; return p; }, 16, 1, (u, v) => [u * half * 8, v], flip), M.eaveEdge));
  }
  // 山花（三角山墙）与博风板
  for (const e of [1, -1]) {
    const shape = new THREE.Shape();
    shape.moveTo(-w + 0.25, y0 - 0.1);
    for (let i = 0; i <= 20; i++) { const v = i / 20; shape.lineTo(-(w - 0.25) * (1 - v), prof(v) - 0.12); }
    for (let i = 19; i >= 0; i--) { const v = i / 20; shape.lineTo((w - 0.25) * (1 - v), prof(v) - 0.12); }
    shape.lineTo(w - 0.25, y0 - 0.1);
    const g = new THREE.ShapeGeometry(shape);
    // 画 UV
    const pos = g.attributes.position; const uv = [];
    for (let i = 0; i < pos.count; i++) uv.push((pos.getX(i) + w) / (2 * w), (pos.getY(i) - y0) / (y1 - y0));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    const m = new THREE.Mesh(g, M.gable);
    const d = half - 0.05;
    if (axis === 'x') { m.rotation.y = e > 0 ? Math.PI / 2 : -Math.PI / 2; m.position.x = e * d; }
    else { m.rotation.y = e > 0 ? 0 : Math.PI; m.position.z = e * d; }
    grp.add(m);
    // 博风板
    for (const sgn of [1, -1]) {
      const pts = []; for (let i = 0; i <= 12; i++) { const v = i / 12; pts.push(put(e * (half + 0.28), sgn * w * (1 - v), prof(v) - 0.05)); }
      grp.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 24, 0.09, 5), M.bofeng));
    }
    // 竖匾
    if (plaque && e > 0) {
      const p = new THREE.Mesh(new THREE.PlaneGeometry(0.55, 1.35), plaque);
      if (axis === 'x') { p.rotation.y = Math.PI / 2; p.position.set(half + 0.05, y0 + (y1 - y0) * 0.45, 0); }
      else { p.position.set(0, y0 + (y1 - y0) * 0.45, half + 0.05); }
      grp.add(p);
    }
  }
  // 正脊
  const rl = (half + 0.3) * 2;
  const ridge = new THREE.Mesh(new THREE.BoxGeometry(axis === 'x' ? rl : 0.32, 0.38, axis === 'x' ? 0.32 : rl), M.ridge);
  ridge.position.copy(put(0, 0, y1 + 0.12)); grp.add(ridge);
  // 鸱吻
  for (const e of [1, -1]) {
    const g = new THREE.Group();
    const body = new THREE.Mesh(new THREE.BoxGeometry(0.35, 0.75, 0.25), M.ridge); body.position.y = 0.35; g.add(body);
    const curl = new THREE.Mesh(new THREE.TorusGeometry(0.2, 0.07, 6, 12, Math.PI * 1.3), M.ridgeGold);
    curl.position.set(-0.1, 0.75, 0); curl.rotation.z = -0.4; g.add(curl);
    g.position.copy(put(e * (half + 0.2), 0, y1 + 0.1));
    if (axis === 'x') g.rotation.y = e > 0 ? 0 : Math.PI; else g.rotation.y = e > 0 ? -Math.PI / 2 : Math.PI / 2;
    grp.add(g);
  }
  return grp;
}

// 斗拱（实例化方块）：沿方形一圈
export function dougongBand(o, M) {
  const { half, y, perSide = 4, s = 1, out = 1 } = o;
  const hx = o.hx ?? half, hz = o.hz ?? half, perX = o.perX ?? perSide, perZ = o.perZ ?? perSide;
  const items = [];
  const box = (n, t, h, ln, lt, lh, col, tilt = 0) => items.push({ n, t, h, ln, lt, lh, col, tilt });
  const set = (corner) => {
    const A = s, k = 0.16 * A;
    box(0, 0, 0.1 * A, 0.34 * A, 0.34 * A, 0.2 * A, 'g'); // 栌斗
    box(0.22 * A * out, 0, 0.27 * A, 0.95 * A * out, k * 0.8, k, 'b');  // 华栱一跳
    box(0, 0, 0.27 * A, k * 0.8, 1.0 * A, k, 'g'); // 泥道栱
    box(0.42 * A * out, 0, 0.44 * A, 1.25 * A * out, k * 0.8, k, 'g');  // 二跳
    box(0.48 * A * out, 0, 0.44 * A, k * 0.8, 1.25 * A, k, 'b'); // 瓜子栱
    box(0.75 * A * out, 0, 0.36 * A, 1.0 * A * out, k * 0.7, k * 0.9, 'b', 0.32); // 昂
    box(0.62 * A * out, 0, 0.62 * A, 1.4 * A * out, k * 0.8, k, 'g'); // 耍头
    box(0.62 * A * out, 0, 0.62 * A, k * 0.8, 1.5 * A, k, 'g'); // 令栱
    for (const [n, t, h] of [[0.68, 0, 0.36], [1.05, 0, 0.53], [0, 0.5, 0.36], [0, -0.5, 0.36], [0.48, 0.62, 0.53], [0.48, -0.62, 0.53], [0.62, 0.75, 0.71], [0.62, -0.75, 0.71], [1.3, 0, 0.71]])
      box(n * A * out, t * A, h * A, 0.2 * A, 0.2 * A, 0.12 * A, 'y');
  };
  set();
  const per = []; // 位置
  for (let k = 0; k < 4; k++) {
    const nS = k % 2 ? perZ : perX;
    for (let i = 0; i < nS; i++) {
      const p = -1 + 2 * i / nS; // 含角部（i=0）
      const ang = k * Math.PI / 2;
      const isCorner = i === 0;
      per.push({ k, p, ang: isCorner ? ang - Math.PI / 4 : ang, corner: isCorner });
    }
  }
  const total = items.length * per.length;
  const im = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), M.dougong, total);
  const cols = { g: new THREE.Color('#2f7a5b'), b: new THREE.Color('#2c5f86'), y: new THREE.Color('#2f6f62') };
  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), sc = new THREE.Vector3(), ps = new THREE.Vector3();
  let n = 0;
  for (const P of per) {
    // 本地坐标：n 朝外, t 沿边
    const nx = Math.sin(P.ang), nz = Math.cos(P.ang);
    let bx, bz; const sk = P.k, p = P.p;
    switch (sk) { case 0: bx = p * hx; bz = hz; break; case 1: bx = hx; bz = -p * hz; break; case 2: bx = -p * hx; bz = -hz; break; default: bx = -hx; bz = p * hz; }
    for (const it of items) {
      const tx = Math.cos(P.ang), tz = -Math.sin(P.ang);
      ps.set(bx + nx * it.n + tx * it.t, y + it.h, bz + nz * it.n + tz * it.t);
      e.set(it.tilt ? 0 : 0, P.ang, 0); q.setFromEuler(e);
      if (it.tilt) { const qt = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), it.tilt); q.multiply(qt); }
      sc.set(Math.abs(it.lt), it.lh, Math.abs(it.ln));
      m4.compose(ps, q, sc); im.setMatrixAt(n, m4); im.setColorAt(n, cols[it.col]); n++;
    }
  }
  im.castShadow = true; im.receiveShadow = true;
  return im;
}
