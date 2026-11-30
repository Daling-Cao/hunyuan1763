import * as THREE from 'three';

// =====================================================================
// 天光：一天里的时间（5 点到 23 点）→ 太阳位置和颜色、天色、雾；
// 天黑以后灯笼亮、窗纸透出暖光，加月光和星星。
// lamps：灯笼的世界坐标，挑最多 maxLights 个放真的点光源（其余只发光不照亮）
// =====================================================================
export function makeEnv(scene, renderer, M, { lamps = [], center = new THREE.Vector3(), radius = 22, maxLights = 8 } = {}) {
  const hemi = new THREE.HemisphereLight('#dfe8f0', '#6b5f50', 1.1); scene.add(hemi);
  const sun = new THREE.DirectionalLight('#fff3dc', 2.4); sun.castShadow = true;
  sun.shadow.mapSize.set(4096, 4096); Object.assign(sun.shadow.camera, { left: -radius, right: radius, top: radius, bottom: -radius, near: 1, far: radius * 5 });
  sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.03; sun.target.position.copy(center); scene.add(sun, sun.target);
  const moon = new THREE.DirectionalLight('#9fb4ff', 0); moon.position.set(center.x - 20, 30, center.z - 10); moon.target.position.copy(center); scene.add(moon, moon.target);
  scene.fog = new THREE.Fog('#b9c6cf', 70, 220); scene.background = new THREE.Color('#b9c6cf');
  // 星星
  const sp = []; for (let i = 0; i < 1500; i++) { const a = Math.random() * Math.PI * 2, e = Math.random() * 0.48 * Math.PI + 0.06; sp.push(Math.cos(a) * Math.cos(e) * 300, Math.sin(e) * 300, Math.sin(a) * Math.cos(e) * 300); }
  const sg = new THREE.BufferGeometry(); sg.setAttribute('position', new THREE.Float32BufferAttribute(sp, 3));
  const stars = new THREE.Points(sg, new THREE.PointsMaterial({ color: '#ffffff', size: 1.2, sizeAttenuation: false, transparent: true, opacity: 0, fog: false }));
  stars.position.copy(center); scene.add(stars);
  const pl = lamps.slice(0, maxLights).map(p => { const l = new THREE.PointLight('#ffb070', 0, 9, 1.6); l.position.copy(p).add(new THREE.Vector3(0, -0.3, 0)); scene.add(l); return l; });
  const day = new THREE.Color('#b9c6cf'), dusk = new THREE.Color('#d89a6a'), night = new THREE.Color('#0d1424');
  const paperDay = new THREE.Color('#3a3020'), paperNight = new THREE.Color('#ffae55');
  const T = { hour: 14, dark: 0 };
  T.set = h => {
    T.hour = h;
    const t = (h - 6) / 12, el = Math.sin(t * Math.PI), az = t * Math.PI;   // 6 点东边升起，18 点西边落下
    const up = Math.max(0, el);
    sun.position.set(center.x + Math.cos(az) * 60, Math.max(2, el * 60), center.z + 25).add(new THREE.Vector3(0, 0, 0));
    sun.intensity = 2.6 * Math.min(1, up * 2.2);
    sun.color.set('#fff3dc').lerp(new THREE.Color('#ff9a50'), Math.max(0, 1 - up * 3));
    const dark = Math.min(1, Math.max(0, (0.12 - el) / 0.3)); T.dark = dark;   // 0 白天 … 1 全黑
    const sky = day.clone().lerp(dusk, Math.max(0, 1 - up * 4) * (1 - dark)).lerp(night, dark);
    scene.background.copy(sky); scene.fog.color.copy(sky);
    hemi.intensity = 1.1 * (1 - dark) + 0.18 * dark; hemi.color.set('#dfe8f0').lerp(new THREE.Color('#5a6a9a'), dark);
    moon.intensity = 0.35 * dark; stars.material.opacity = Math.max(0, dark - 0.3) * 1.4;
    renderer.toneMappingExposure = 1.05 + 0.35 * dark;
    if (M.lantern) M.lantern.emissiveIntensity = 0.55 + 3.2 * dark;
    if (M.paper) { M.paper.emissive.copy(paperDay).lerp(paperNight, dark); M.paper.emissiveIntensity = 0.25 + 0.9 * dark; }
    for (const l of pl) l.intensity = 6 * dark;
  };
  T.follow = v => {   // 太阳、阴影跟着镜头看的地方走（大场景用）
    const d = v.clone().sub(center); center.copy(v); sun.target.position.copy(v); moon.target.position.copy(v); moon.position.add(d); stars.position.copy(v); T.set(T.hour);
  };
  T.sun = sun; T.set(14);
  return T;
}
