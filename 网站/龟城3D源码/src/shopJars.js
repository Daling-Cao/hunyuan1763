import * as THREE from 'three';

// Used by the offline exporter. The browser only places copies of the models.
export function bakeShopJars() {
  const scene = new THREE.Scene();
  const clay = new THREE.MeshStandardMaterial({ color: '#4d2d21', roughness: 0.52 });
  const rim = new THREE.MeshStandardMaterial({ color: '#65392a', roughness: 0.58 });
  const rope = new THREE.MeshStandardMaterial({ color: '#b2925d', roughness: 0.97 });
  const body = new THREE.LatheGeometry([
    [0, 0], [0.29, 0], [0.33, 0.10], [0.42, 0.25], [0.49, 0.53],
    [0.50, 0.70], [0.47, 0.87], [0.39, 1.00], [0.29, 1.08], [0.29, 1.16],
  ].map(([r, y]) => new THREE.Vector2(r, y)), 28);
  const collar = new THREE.CylinderGeometry(0.325, 0.31, 0.08, 28);
  const cover = new THREE.CylinderGeometry(0.30, 0.34, 0.10, 24);
  const tie = new THREE.TorusGeometry(0.319, 0.018, 6, 28);
  const plaque = new THREE.PlaneGeometry(0.56, 0.36);

  for (const [kind, drink, color] of [['jiu', '酒', '#8a2721'], ['cu', '醋', '#927145']]) {
    const cloth = new THREE.MeshStandardMaterial({ color, roughness: 0.96 });
    for (const [i, age] of ['一', '三', '五'].entries()) {
      const jar = new THREE.Group();
      jar.name = kind + '_' + i;
      function add(geometry, material, y, z = 0) {
        const mesh = new THREE.Mesh(geometry, material);
        mesh.position.set(0, y, z);
        jar.add(mesh);
        return mesh;
      }
      add(body, clay, 0);
      add(collar, rim, 1.12);
      add(cover, cloth, 1.19);
      add(tie, rope, 1.155).rotation.x = Math.PI / 2;
      const sign = new THREE.MeshStandardMaterial();
      sign.userData.sign = ['sign', age + '年陳' + drink, 0.56, 0.36];
      add(plaque, sign, 0.71, 0.507);
      scene.add(jar);
    }
  }
  return scene;
}

export function placeShopJars(scene, houses, models, solids) {
  const displays = new THREE.Group();
  displays.name = '酒铺和醋坊门前大缸';
  displays.visible = false;
  for (const lot of houses.lots) {
    if (lot.key !== 's_jiu' && lot.key !== 's_cu') continue;
    const kind = lot.key.slice(2);
    const { box, doors } = houses.protos[lot.key];
    const entrance = doors.find(door => door.rect && door.center);
    const centerX = entrance?.center[0] ?? 0;
    const front = box.z1 + 0.62;
    for (const [i, offset] of [-3.25, -1.97, 2.05].entries()) {
      const jar = models.get(kind + '_' + i).clone();
      const x = centerX + offset;
      const scale = [0.96, 1.08, 1.15][i];
      jar.position.set(lot.x + x * lot.c + front * lot.s,
        lot.street === '西关街' ? 0.19 : 0.07,
        lot.z - x * lot.s + front * lot.c);
      jar.rotation.y = lot.ry + [-0.07, 0, 0.07][i];
      jar.scale.setScalar(scale);
      jar.userData = { lot: lot.i, kind, years: [1, 3, 5][i] };
      const r = 0.50 * scale;
      solids.push([jar.position.x - r, jar.position.z - r, jar.position.x + r, jar.position.z + r]);
      displays.add(jar);
    }
  }
  scene.add(displays);
  return displays;
}
