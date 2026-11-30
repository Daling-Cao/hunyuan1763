import * as THREE from 'three';

// 重点古建筑的夜景（2026-11-29）
// ---------------------------------------------------------------
// · 不再让墙、柱、彩画自己发橙光（那样会把原来的颜色全盖住）。
// · 改成「地面投光灯」的效果：每座建筑四个面各有两盏灯从地面往上打，
//   墙面、柱子、檐下被照亮，越往上越暗，露出建筑本来的颜色；屋面朝天的一面不亮。
// · 屋脊（正脊、垂脊、戗脊）做成灯带，夜里只勾出屋顶的轮廓。
// · 圆觉寺塔：塔身不打投光，每层塔檐边上挂一串小灯，靠灯串把塔身映亮一点。
// 做法：不放真的灯（几十座建筑、上百盏灯太费显卡），而是在材质的着色器里按
// 「离地多高、朝向哪边、在这一面的哪个位置」算出被投光灯照到的亮度。
// ---------------------------------------------------------------
const MAXB = 32;
const isRidge = m => !!m && ((m.name && /^ridge/i.test(m.name)) || /(^|[:.])ridge/i.test(m.userData?.mk || ''));

export function createLandmarkNight(scene) {
  const A = Array.from({ length: MAXB }, () => new THREE.Vector4());   // 中心 x、z，半宽 x、z
  const B = Array.from({ length: MAXB }, () => new THREE.Vector4());   // 地面 y、高度、模式（0 投光 / 1 灯串照塔）、半径
  const U = { lmA: { value: A }, lmB: { value: B }, lmN: { value: 0 }, lmOn: { value: 0 } };
  const entries = [];                 // { b, mode, ... }
  const ridgeClones = new Map(), ridgeMats = new Set(), strings = [];
  const patched = new WeakSet();
  let night = false;

  function patch(material) {
    if (!material?.isMeshStandardMaterial || patched.has(material)) return;
    patched.add(material);
    const compile = material.onBeforeCompile;
    const cacheKey = material.customProgramCacheKey.bind(material);
    material.customProgramCacheKey = () => cacheKey() + '|landmark-uplight';
    material.onBeforeCompile = function (shader, renderer) {
      compile.call(this, shader, renderer);
      Object.assign(shader.uniforms, U);
      shader.vertexShader = 'varying vec3 vLmPoint;\n' + shader.vertexShader.replace('#include <project_vertex>', `
        #include <project_vertex>
        vec4 lmP = vec4(transformed, 1.0);
        #ifdef USE_INSTANCING
          lmP = instanceMatrix * lmP;
        #endif
        vLmPoint = (modelMatrix * lmP).xyz;
      `);
      shader.fragmentShader = `
        varying vec3 vLmPoint;
        uniform vec4 lmA[${MAXB}];
        uniform vec4 lmB[${MAXB}];
        uniform int lmN;
        uniform float lmOn;
      ` + shader.fragmentShader.replace('#include <opaque_fragment>', `
        if (lmOn > 0.0) {
          vec3 wn = normalize((vec4(normal, 0.0) * viewMatrix).xyz);
          float side = clamp(1.0 - abs(wn.y), 0.0, 1.0) + max(-wn.y, 0.0) * 0.8;   // 立面、檐下受光；屋面朝天不受光
          float lit = 0.0;
          for (int i = 0; i < ${MAXB}; i++) {
            if (i >= lmN) break;
            vec4 a = lmA[i]; vec4 b = lmB[i];
            vec2 d = vLmPoint.xz - a.xy;
            float h = vLmPoint.y - b.x;
            if (h < -0.6 || h > b.y * 1.04) continue;
            if (b.z > 0.5) {                                   // 塔：只在塔身附近，被檐下的灯串映亮
              if (length(d) > b.w) continue;
              lit = side * 0.42; break;
            }
            vec2 q = abs(d) / a.zw;
            if (q.x > 1.12 || q.y > 1.12) continue;
            float t = q.x > q.y ? d.y / a.w : d.x / a.z;       // 这一面上的位置（-1 到 1）
            float pool = exp(-pow((abs(t) - 0.5) / 0.3, 2.0)); // 每面两盏灯，各照出一片
            float fall = clamp(1.2 - h / b.y, 0.0, 1.0);       // 从下往上，越高越暗
            lit = max(lit, side * fall * fall * (0.5 + 0.5 * pool));
          }
          outgoingLight += diffuseColor.rgb * vec3(1.15, 1.0, 0.8) * lit * lmOn;
        }
        #include <opaque_fragment>
      `);
    };
    material.needsUpdate = true;
  }

  function writeUniforms() {
    const list = [...entries].sort((p, q) => q.mode - p.mode).slice(0, MAXB);   // 塔排前面，优先
    list.forEach((e, i) => { A[i].set(e.cx, e.cz, e.hx, e.hz); B[i].set(e.y0, e.h, e.mode, e.r); });
    U.lmN.value = list.length;
  }

  // 塔檐的灯串：每层檐口一圈八角形，每条边上一串小灯
  function makeStrings(b, rings) {
    const pts = [];
    for (const [r, y] of rings) {
      const per = Math.max(6, Math.round(r * 2.2));
      for (let k = 0; k < 8; k++) {
        const a0 = (k + 0.5) * Math.PI / 4, a1 = (k + 1.5) * Math.PI / 4, rr = r * 1.015;
        for (let j = 0; j < per; j++) {
          const t = j / per, x = Math.sin(a0) * rr * (1 - t) + Math.sin(a1) * rr * t, z = Math.cos(a0) * rr * (1 - t) + Math.cos(a1) * rr * t;
          pts.push([x, y - 0.06 - Math.sin(t * Math.PI) * 0.12, z]);   // 两角之间微微下垂
        }
      }
    }
    const mat = new THREE.MeshBasicMaterial({ color: '#ffe3a6', toneMapped: false });
    const im = new THREE.InstancedMesh(new THREE.SphereGeometry(0.075, 6, 4), mat, pts.length);
    const m4 = new THREE.Matrix4();
    pts.forEach((p, i) => im.setMatrixAt(i, m4.makeTranslation(p[0], p[1], p[2])));
    im.name = '塔檐灯串'; im.visible = night; im.castShadow = false; im.receiveShadow = false; im.raycast = () => {};
    b.root.add(im); strings.push(im);
  }

  function register(b) {
    if (!b?.root || b.def.temp) return;
    // 屋脊换成单独的一份材质（城里民居、西关街的屋脊不跟着亮）
    b.root.traverse(o => {
      if (!o.isMesh) return;
      const swap = m => { if (!isRidge(m)) return m; let c = ridgeClones.get(m); if (!c) { c = m.clone(); c.name = (m.name || 'ridge') + '·夜灯'; c.userData = { ...m.userData }; ridgeClones.set(m, c); ridgeMats.add(c); setRidge(c); } return c; };
      o.material = Array.isArray(o.material) ? o.material.map(swap) : swap(o.material);
    });
    b.root.traverse(o => { if (o.isMesh) (Array.isArray(o.material) ? o.material : [o.material]).forEach(patch); });
    b.root.updateMatrixWorld(true);
    const box = new THREE.Box3().setFromObject(b.root), c = box.getCenter(new THREE.Vector3()), s = box.getSize(new THREE.Vector3());
    const rings = b.def.nightRings ? b.def.nightRings() : null;
    if (rings) {
      const p = b.root.getWorldPosition(new THREE.Vector3());
      entries.push({ b, mode: 1, cx: p.x, cz: p.z, hx: 1, hz: 1, y0: p.y, h: s.y, r: rings[0][0] + 1.6 });
      makeStrings(b, rings);
    }
    entries.push({ b, mode: 0, cx: c.x, cz: c.z, hx: Math.max(2, s.x / 2), hz: Math.max(2, s.z / 2), y0: box.min.y, h: Math.max(3, s.y), r: 0 });
    writeUniforms();
  }

  function setRidge(m) {
    m.emissive = new THREE.Color(night ? '#ffcf86' : '#000000');
    m.emissiveIntensity = night ? 2.2 : 0;
    m.needsUpdate = true;
  }

  function set(isNight) {
    night = !!isNight;
    U.lmOn.value = night ? 1 : 0;
    ridgeMats.forEach(setRidge);
    strings.forEach(s => (s.visible = night));
  }

  return { register, set };
}
