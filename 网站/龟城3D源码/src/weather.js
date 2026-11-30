import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

// 天气：晴（蓝天白云）/ 雨（乌云、雨丝、地面屋面变湿发亮）/ 雪（阴天、雪花、树叶落光、朝上的面慢慢积雪）
// 和昼夜是两回事：白天黑夜各自都能晴、雨、雪。main.js 先按昼夜把灯光设好，再调 weather.apply(night) 叠上天气。
//
// 积雪和湿地面不改模型，而是给场景里所有 MeshStandardMaterial 的着色器加几行：
//   按「这个面朝上的程度」把颜色混成雪白（或调暗、调亮成湿的样子）。所有材质共用两个 uniform，
//   切换天气只改数值，不用重新编译；第一次切到雨/雪时编译一次，稍微顿一下。
// 屋里不下雪：从天上往下拍一张「最高处有多高」的图（遮挡图，镜头附近一块，跟着走），
//   一个面上方如果还有东西（屋顶、楼板、屋檐），就不积雪、不变湿，雪花、雨丝落到那个高度以下也看不见。
//   人、牲口、拿在手上的东西不积雪（材质标了 noWeather）。

const LEAF_COLORS = new Set(['7f9a52']);   // 精细建筑里的树叶（北极阁的白枸杞），下雪时落光

export function makeWeather({ scene, camera, controls, sky, dir, hemi, CM, city, skip = [], renderer = null, hideForCover = () => [] }) {
  // ———— 遮挡图：正交相机从 300 米高往下拍，只要深度 ————
  const COV = { res: 2048, top: 300, near: 1, far: 700 };
  const covRT = new THREE.WebGLRenderTarget(COV.res, COV.res, { depthBuffer: true });
  covRT.depthTexture = new THREE.DepthTexture(COV.res, COV.res); covRT.depthTexture.type = THREE.UnsignedIntType;
  const covCam = new THREE.OrthographicCamera(-1, 1, 1, -1, COV.near, COV.far); covCam.up.set(0, 0, -1);
  const covMat = new THREE.MeshBasicMaterial({ colorWrite: false });
  const U = { uWxSnow: { value: 0 }, uWxWet: { value: 0 }, uWxCov: { value: covRT.depthTexture }, uWxCovOn: { value: 0 },
    uWxCovC: { value: new THREE.Vector2() }, uWxCovH: { value: 100 }, uWxCovTop: { value: COV.top }, uWxCovNF: { value: new THREE.Vector2(COV.near, COV.far) } };
  // 片元/顶点着色器里共用：(x,z) 处最高的东西有多高；不在图里返回 -1e4
  const COVER_GLSL = `
    uniform sampler2D uWxCov; uniform float uWxCovOn, uWxCovH, uWxCovTop; uniform vec2 uWxCovC, uWxCovNF;
    float wxTop( vec2 xz ) {
      vec2 uv = vec2( 0.5 + ( xz.x - uWxCovC.x ) / ( 2.0 * uWxCovH ), 0.5 - ( xz.y - uWxCovC.y ) / ( 2.0 * uWxCovH ) );
      if ( uWxCovOn < 0.5 || uv.x < 0.0 || uv.x > 1.0 || uv.y < 0.0 || uv.y > 1.0 ) return -1e4;
      float d = texture2D( uWxCov, uv ).x; if ( d > 0.9999 ) return -1e4;
      return uWxCovTop - ( uWxCovNF.x + d * ( uWxCovNF.y - uWxCovNF.x ) );
    }
    // 上面有没有遮挡：取 3 个点，屋檐边上过渡柔一点
    float wxCovered( vec3 w ) {
      float c = 0.0;
      c += step( w.y + 0.35, wxTop( w.xz ) );
      c += step( w.y + 0.35, wxTop( w.xz + vec2( 0.12, 0.0 ) ) );
      c += step( w.y + 0.35, wxTop( w.xz + vec2( 0.0, 0.12 ) ) );
      return c / 3.0;
    }`;
  let covAt = new THREE.Vector3(1e9, 0, 0), covT = 0;
  function renderCover(center, half) {
    if (!renderer) return;
    covCam.left = -half; covCam.right = half; covCam.top = half; covCam.bottom = -half; covCam.updateProjectionMatrix();
    covCam.position.set(center.x, COV.top, center.z); covCam.lookAt(center.x, 0, center.z);
    const hidden = [rain, snow, clouds, dome, sky, ...hideForCover()].filter(o => o && o.visible);
    hidden.forEach(o => o.visible = false);
    const prevOv = scene.overrideMaterial, prevRT = renderer.getRenderTarget(), prevSh = renderer.shadowMap.autoUpdate, prevNeed = renderer.shadowMap.needsUpdate, prevFog = scene.fog, prevBg = scene.background;
    scene.overrideMaterial = covMat; renderer.shadowMap.autoUpdate = false; renderer.shadowMap.needsUpdate = false; scene.fog = null; scene.background = null;
    renderer.setRenderTarget(covRT); renderer.clear(); renderer.render(scene, covCam);
    renderer.setRenderTarget(prevRT); scene.overrideMaterial = prevOv; renderer.shadowMap.autoUpdate = prevSh; renderer.shadowMap.needsUpdate = prevNeed; scene.fog = prevFog; scene.background = prevBg;
    hidden.forEach(o => o.visible = true);
    U.uWxCovC.value.set(center.x, center.z); U.uWxCovH.value = half; U.uWxCovOn.value = 1; covAt.copy(center);
  }
  let kind = 'sun', night = false, snowTarget = 0, wetTarget = 0, lastScan = 0, t = 0;
  const skipMats = new Set(skip);

  // ———— 给材质加积雪/湿润 ————
  const patched = new WeakSet();
  function patch(m) {
    if (!m || !m.isMeshStandardMaterial || patched.has(m) || skipMats.has(m) || m.userData.noWeather) return;
    patched.add(m);
    const prev = m.onBeforeCompile;
    m.onBeforeCompile = (sh, r) => {
      prev && prev.call(m, sh, r);
      Object.assign(sh.uniforms, U);
      sh.vertexShader = sh.vertexShader
        .replace('#include <common>', '#include <common>\nvarying vec3 vWxW;')
        .replace('#include <project_vertex>', `#include <project_vertex>
          vec4 wxP = vec4( transformed, 1.0 );
          #ifdef USE_INSTANCING
            wxP = instanceMatrix * wxP;
          #endif
          vWxW = ( modelMatrix * wxP ).xyz;`);
      sh.fragmentShader = sh.fragmentShader
        .replace('#include <common>', `#include <common>
          varying vec3 vWxW; uniform float uWxSnow; uniform float uWxWet;
          ${COVER_GLSL}
          float wxHash( vec2 p ) { return fract( sin( dot( p, vec2( 127.1, 311.7 ) ) ) * 43758.5453 ); }
          float wxNoise( vec2 p ) { vec2 i = floor( p ), f = fract( p ); f = f * f * ( 3.0 - 2.0 * f );
            return mix( mix( wxHash( i ), wxHash( i + vec2( 1, 0 ) ), f.x ), mix( wxHash( i + vec2( 0, 1 ) ), wxHash( i + vec2( 1, 1 ) ), f.x ), f.y ); }`)
        .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
          if ( uWxSnow + uWxWet > 0.001 ) {
            vec3 wxN = inverseTransformDirection( normal, viewMatrix );
            float wxUp = smoothstep( 0.25, 0.75, wxN.y );
            float wxNs = 0.6 * wxNoise( vWxW.xz * 0.9 ) + 0.4 * wxNoise( vWxW.xz * 0.11 );
            float wxOpen = 1.0 - wxCovered( vWxW );   // 上面有屋顶、楼板：不积雪、不淋湿
            float wxS = clamp( uWxSnow * 1.5 * wxUp - ( 1.0 - wxNs ) * 0.5, 0.0, 1.0 ) * wxOpen;
            diffuseColor.rgb = mix( diffuseColor.rgb, vec3( 0.90, 0.93, 0.97 ), wxS );
            roughnessFactor = mix( roughnessFactor, 0.8, wxS );
            metalnessFactor = mix( metalnessFactor, 0.0, wxS );
            float wxW = uWxWet * ( 0.35 + 0.65 * wxUp ) * wxOpen;
            diffuseColor.rgb *= 1.0 - 0.32 * wxW;
            roughnessFactor = mix( roughnessFactor, roughnessFactor * 0.3, wxW * ( 0.6 + 0.4 * wxNs ) );
          }`);
    };
    const key = m.customProgramCacheKey.bind(m);
    m.customProgramCacheKey = () => key() + '|wx2';
    m.needsUpdate = true;
  }
  const leaves = new Set();
  function scan() {
    scene.traverse(o => {
      if (!o.isMesh && !o.isInstancedMesh) return;
      const ms = Array.isArray(o.material) ? o.material : [o.material];
      for (const m of ms) { patch(m); if (m && m.color && LEAF_COLORS.has(m.color.getHexString())) leaves.add(o); }
    });
  }

  // ———— 云层：头顶一大片朝下的平面，噪声画云 ————
  const cloudU = { uTime: { value: 0 }, uCov: { value: 0.45 }, uColor: { value: new THREE.Color('#ffffff') }, uShadow: { value: new THREE.Color('#c9d5e6') }, uAlpha: { value: 0.95 }, uWind: { value: new THREE.Vector2(0.004, 0.0015) } };
  // 云不再是一大块平面（步行时镜头只看 2500 米，平面远处会被切掉，天上露出一道硬边），
  // 改成罩在镜头外面的一个球壳：每个像素沿视线算出跟 1100 米高「云层」的交点，再在交点上画云。球壳总在可见范围内。
  const clouds = new THREE.Mesh(new THREE.SphereGeometry(1, 48, 24), new THREE.ShaderMaterial({
    uniforms: cloudU, transparent: true, depthWrite: false, fog: false, side: THREE.BackSide,
    vertexShader: `varying vec3 vD; void main() { vD = position; vec4 w = modelMatrix * vec4( position, 1.0 ); gl_Position = projectionMatrix * viewMatrix * w; }`,
    fragmentShader: `varying vec3 vD; uniform float uTime, uCov, uAlpha; uniform vec3 uColor, uShadow; uniform vec2 uWind;
      float h( vec2 p ) { return fract( sin( dot( p, vec2( 127.1, 311.7 ) ) ) * 43758.5453 ); }
      float n( vec2 p ) { vec2 i = floor( p ), f = fract( p ); f = f * f * ( 3.0 - 2.0 * f ); return mix( mix( h( i ), h( i + vec2( 1, 0 ) ), f.x ), mix( h( i + vec2( 0, 1 ) ), h( i + vec2( 1, 1 ) ), f.x ), f.y ); }
      float fbm( vec2 p ) { float s = 0.0, a = 0.5; for ( int i = 0; i < 6; i++ ) { s += a * n( p ); p = p * 2.03 + vec2( 17.1, 9.2 ); a *= 0.5; } return s; }
      void main() {
        vec3 d = normalize( vD );
        if ( d.y < 0.01 ) discard;
        float t = ( 1100.0 - cameraPosition.y ) / d.y;
        vec3 vW = cameraPosition + d * t;
        vec2 p = vW.xz * 0.0006 + uWind * uTime;
        float v = fbm( p ), dd = fbm( p + vec2( 0.02, 0.03 ) );
        float c = smoothstep( 1.0 - uCov, 1.0 - uCov + 0.32, v );
        float fade = 1.0 - smoothstep( 3500.0, 8500.0, length( vW.xz - cameraPosition.xz ) );
        vec3 col = mix( uShadow, uColor, clamp( 0.55 + ( v - dd ) * 6.0, 0.0, 1.0 ) );
        gl_FragColor = vec4( col, c * fade * uAlpha );
        #include <colorspace_fragment>
      }`,
  }));
  clouds.renderOrder = -1; clouds.userData.keep = true;
  clouds.frustumCulled = false; scene.add(clouds);

  // ———— 晴天白天的天空：自己画一个蓝色渐变的天穹（three 自带的 Sky 太白，白云衬不出来；夜里仍用 Sky）————
  const domeU = { uZenith: { value: new THREE.Color('#2f6fc9') }, uHorizon: { value: new THREE.Color('#c4d9ee') } };
  const dome = new THREE.Mesh(new THREE.SphereGeometry(1, 32, 16), new THREE.ShaderMaterial({
    uniforms: domeU, side: THREE.BackSide, depthWrite: false, fog: false,
    vertexShader: `varying vec3 vD; void main() { vD = normalize( position ); vec4 w = modelMatrix * vec4( position, 1.0 ); gl_Position = projectionMatrix * viewMatrix * w; }`,
    fragmentShader: `varying vec3 vD; uniform vec3 uZenith, uHorizon; void main() {
      float k = pow( clamp( vD.y, 0.0, 1.0 ), 0.45 );
      gl_FragColor = vec4( mix( uHorizon, uZenith, k ), 1.0 );
      #include <colorspace_fragment>
    }`,
  }));
  dome.renderOrder = -2; dome.frustumCulled = false; dome.userData.keep = true; scene.add(dome);

  // ———— 雨丝 / 雪花：围着镜头的一个盒子，位置在着色器里算（钉在世界里，镜头动雨不跟着跑）————
  const boxU = { uCenter: { value: new THREE.Vector3() }, uSize: { value: 60 }, uTime: { value: 0 } };
  function particles(n, lines) {
    const g = new THREE.BufferGeometry(), seed = new Float32Array(n * (lines ? 2 : 1) * 3), tip = new Float32Array(n * (lines ? 2 : 1));
    for (let i = 0; i < n; i++) { const s = [Math.random(), Math.random(), Math.random()]; for (let k = 0; k < (lines ? 2 : 1); k++) { const j = lines ? i * 2 + k : i; seed.set(s, j * 3); tip[j] = k; } }
    g.setAttribute('position', new THREE.BufferAttribute(seed, 3)); g.setAttribute('tip', new THREE.BufferAttribute(tip, 1));
    return g;
  }
  const place = `
    attribute float tip; uniform vec3 uCenter; uniform float uSize, uTime, uSpeed; varying float vA;
    ${COVER_GLSL}
    vec3 wxPlace( vec3 seed, vec3 drift ) {
      float S = 2.0 * uSize;
      vec3 base = seed * S - drift;
      vec3 w = uCenter - uSize + mod( base - ( uCenter - uSize ), S );
      vA = 1.0 - smoothstep( 0.65, 1.0, length( ( w - uCenter ) / uSize ) );
      if ( wxTop( w.xz ) > w.y + 0.1 ) vA = 0.0;   // 屋里、屋檐下面：看不见雪花雨丝
      return w;
    }`;
  const rainU = { ...boxU, ...U, uSpeed: { value: 26 }, uLen: { value: 0.9 }, uOpacity: { value: 0.0 } };
  const rain = new THREE.LineSegments(particles(4500, true), new THREE.ShaderMaterial({
    uniforms: rainU, transparent: true, depthWrite: false, fog: false,
    vertexShader: place + `uniform float uLen; void main() {
      vec3 w = wxPlace( position, vec3( uTime * uSpeed * 0.12, uTime * uSpeed, 0.0 ) );
      w += vec3( 0.12, 1.0, 0.0 ) * uLen * tip;
      gl_Position = projectionMatrix * viewMatrix * vec4( w, 1.0 ); }`,
    fragmentShader: `uniform float uOpacity; varying float vA; void main() { gl_FragColor = vec4( 0.6, 0.66, 0.74, uOpacity * vA ); 
      #include <colorspace_fragment>
      }`,
  }));
  const snowU = { ...boxU, ...U, uSpeed: { value: 1.6 }, uPx: { value: 3.2 }, uOpacity: { value: 0.0 } };
  const snow = new THREE.Points(particles(22000, false), new THREE.ShaderMaterial({
    uniforms: snowU, transparent: true, depthWrite: false, fog: false,
    vertexShader: place + `uniform float uPx; void main() {
      vec3 w = wxPlace( position, vec3( 0.0, uTime * uSpeed * ( 0.7 + 0.6 * position.z ), 0.0 ) );
      w.x += sin( uTime * 0.9 + position.x * 60.0 ) * 0.5; w.z += cos( uTime * 0.7 + position.y * 50.0 ) * 0.5;
      vec4 mv = viewMatrix * vec4( w, 1.0 );
      gl_PointSize = clamp( uPx * ( 0.6 + position.y ) * 300.0 / -mv.z, 1.0, 9.0 );
      gl_Position = projectionMatrix * mv; }`,
    fragmentShader: `uniform float uOpacity; varying float vA; void main() { float d = length( gl_PointCoord - 0.5 ); if ( d > 0.5 ) discard; gl_FragColor = vec4( 1.0, 1.0, 1.0, uOpacity * vA * smoothstep( 0.5, 0.15, d ) ); 
      #include <colorspace_fragment>
      }`,
  }));
  for (const p of [rain, snow]) { p.frustumCulled = false; p.visible = false; p.userData.keep = true; scene.add(p); }
  // 雨丝、雪花共用一个 uSize/uCenter/uTime（对象相同），分别有自己的速度
  rainU.uCenter = snowU.uCenter = boxU.uCenter; rainU.uSize = snowU.uSize = boxU.uSize; rainU.uTime = snowU.uTime = boxU.uTime;

  // ———— 冬天的树：树冠藏起来，换成光秃秃的树枝 ————
  const crown = city.children.find(o => o.isInstancedMesh && o.material === CM.tree);
  let bare = null;
  if (crown) {
    const parts = [];
    const up = new THREE.Vector3(0, 1, 0);
    const twig = (a, b, r0, r1) => { const d = b.clone().sub(a), L = d.length(); const c = new THREE.CylinderGeometry(r1, r0, L, 5); c.translate(0, L / 2, 0); c.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(up, d.normalize())); c.translate(a.x, a.y, a.z); parts.push(c); };
    const top = new THREE.Vector3(0, -1.4, 0);
    twig(new THREE.Vector3(0, -1.6, 0), new THREE.Vector3(0.1, 2.4, 0.05), 0.2, 0.05);
    for (let i = 0; i < 7; i++) {
      const a = i / 7 * Math.PI * 2 + 0.4, r = 2.3 + (i % 3) * 0.4, y = 0.4 + (i % 2) * 1.0;
      const tip = new THREE.Vector3(Math.cos(a) * r, y, Math.sin(a) * r), mid = top.clone().lerp(tip, 0.5).add(new THREE.Vector3(0, 0.3, 0));
      twig(top.clone().add(new THREE.Vector3(0, i * 0.12, 0)), mid, 0.13, 0.08); twig(mid, tip, 0.08, 0.025);
      twig(mid, mid.clone().add(new THREE.Vector3(Math.cos(a + 0.9) * 0.9, 0.9, Math.sin(a + 0.9) * 0.9)), 0.05, 0.02);
    }
    bare = new THREE.InstancedMesh(mergeGeometries(parts), CM.trunk, crown.count);
    const m4 = new THREE.Matrix4(); for (let i = 0; i < crown.count; i++) { crown.getMatrixAt(i, m4); bare.setMatrixAt(i, m4); }
    bare.castShadow = true; bare.visible = false; city.add(bare);
  }

  // ———— 每种天气的样子 ————
  function apply(isNight, conditions) {
    night = isNight;
    if (kind !== 'sun') scan();
    const dayFog = new THREE.Color('#c9d6e3');
    if (kind === 'sun') {
      sky.visible = night; dome.visible = !night; scene.background = null;
      scene.fog.near = 900; scene.fog.far = 4200;
      cloudU.uCov.value = 0.52; cloudU.uAlpha.value = night ? 0.55 : 0.95;
      cloudU.uColor.value.set(night ? '#3a4458' : '#ffffff'); cloudU.uShadow.value.set(night ? '#1c2230' : '#b9c6d8');
      cloudU.uWind.value.set(0.004, 0.0015);
    } else if (kind === 'rain') {
      const bg = night ? '#141920' : '#7b838c';
      sky.visible = false; dome.visible = false; scene.background = new THREE.Color(bg); scene.fog.color.set(bg); scene.fog.near = 160; scene.fog.far = 1700;
      dir.intensity *= night ? 0.4 : 0.22; hemi.intensity = night ? 0.18 : 0.85; hemi.color.set(night ? '#5a6478' : '#b9c2cc'); hemi.groundColor.set('#4f4b45');
      scene.environmentIntensity *= 0.75;
      cloudU.uCov.value = 0.97; cloudU.uAlpha.value = 1; cloudU.uColor.value.set(night ? '#20252d' : '#6f767e'); cloudU.uShadow.value.set(night ? '#0b0e13' : '#30363d');
      cloudU.uWind.value.set(0.012, 0.005);
    } else {
      const bg = night ? '#1f2633' : '#c2c9d1';
      sky.visible = false; dome.visible = false; scene.background = new THREE.Color(bg); scene.fog.color.set(bg); scene.fog.near = 220; scene.fog.far = 2100;
      dir.intensity *= night ? 0.6 : 0.42; dir.color.set(night ? '#a9b8d8' : '#eef3fb'); hemi.intensity = night ? 0.3 : 1.0; hemi.color.set(night ? '#7d8aa8' : '#e8edf4'); hemi.groundColor.set('#c9ced6');
      cloudU.uCov.value = 0.85; cloudU.uAlpha.value = 1; cloudU.uColor.value.set(night ? '#3a4252' : '#e4e8ec'); cloudU.uShadow.value.set(night ? '#1a1f29' : '#a8b0b9');
      cloudU.uWind.value.set(0.003, 0.002);
    }
    if (kind === 'sun' && !night) scene.fog.color.copy(dayFog);
    if (kind === 'sun' && conditions) {
      cloudU.uCov.value = conditions.clouds * 0.86;
      dir.intensity *= 1 - conditions.clouds * 0.6;
      if (conditions.fog || conditions.clouds >= 0.92) {
        const haze = night ? '#222b39' : '#a9b0b8';
        sky.visible = dome.visible = false;
        scene.background = new THREE.Color(haze);
        scene.fog.color.set(haze);
        scene.fog.near = conditions.fog ? 20 : 450;
        scene.fog.far = conditions.fog ? 220 : 2800;
        dir.intensity *= 0.5;
      }
    }
    rain.visible = kind === 'rain'; snow.visible = kind === 'snow';
    rainU.uOpacity.value = night ? 0.18 : 0.3; snowU.uOpacity.value = night ? 0.75 : 0.95;   // 小雨稀稀拉拉、淡淡的；雪花要看得见
    snowTarget = kind === 'snow' ? 1 : 0; wetTarget = kind === 'rain' ? 1 : 0;
    if (crown && bare) { crown.visible = kind !== 'snow'; bare.visible = kind === 'snow'; }
    for (const o of leaves) o.visible = kind !== 'snow';
  }

  function update(dt, target) {
    dt = Math.max(0, dt);
    t += dt; cloudU.uTime.value = t; boxU.uTime.value = t;   // 时间往前走：雨、雪、云才会动
    dome.position.copy(camera.position); dome.scale.setScalar(camera.far * 0.85);
    clouds.position.copy(camera.position); clouds.scale.setScalar(camera.far * 0.8);   // 云的球壳也跟着镜头   // 天穹始终在远裁剪面以内（步行时 far 只有 2500）
    // 积雪慢慢积上去（约 10 秒积满），雪停了慢慢化；路面湿得快、干得慢
    U.uWxSnow.value += THREE.MathUtils.clamp(snowTarget - U.uWxSnow.value, -dt * 0.06, dt * 0.1);
    U.uWxWet.value += THREE.MathUtils.clamp(wetTarget - U.uWxWet.value, -dt * 0.08, dt * 0.35);
    if (kind !== 'sun' || U.uWxSnow.value > 0 || U.uWxWet.value > 0) {
      const now = performance.now(); if (now - lastScan > 1500) { lastScan = now; scan(); }   // 新加载的建筑也要能积雪
    }
    // 遮挡图：有雪、有雨（或还没化完）时，镜头附近一块；走出去一段或每 2 秒重拍一次（门开关、新建筑加载）
    if (renderer && (kind !== 'sun' || U.uWxSnow.value > 0 || U.uWxWet.value > 0)) {
      const c = target ? target : camera.position;   // 步行：就以镜头为中心
      const half = THREE.MathUtils.clamp((target ? camera.position.distanceTo(target) : 60) * 1.2, 90, 900);
      covT += dt;
      if (covT > 2 || covAt.distanceTo(c) > half * 0.3 || Math.abs(U.uWxCovH.value - half) > half * 0.3) { covT = 0; renderCover(c, half); }
    }
    if (rain.visible || snow.visible) {
      const d = target ? camera.position.distanceTo(target) : 20;
      const S = THREE.MathUtils.clamp(d * 0.55, 22, 420);
      boxU.uSize.value = S;
      const fwd = new THREE.Vector3(); camera.getWorldDirection(fwd);
      boxU.uCenter.value.copy(camera.position).addScaledVector(fwd, S * 0.7);
      rainU.uLen.value = 0.45 + S * 0.006; rainU.uSpeed.value = 24 + S * 0.25;
      snowU.uSpeed.value = 1.4 + S * 0.012; snowU.uPx.value = 2.0 + S * 0.004;
    }
  }

  apply(false);   // 一打开就是晴天蓝天

  return { apply, update, set(k) { kind = k; }, get kind() { return kind; } };
}
