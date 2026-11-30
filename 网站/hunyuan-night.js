(() => {
  function facadeLighting(T, scene, houses) {
    const lights = houses.lots.flatMap(lot => {
      const proto = houses.protos[lot.key];
      const shop = lot.zone === 'shop';
      const late = /食|茶|酒|客|车马/.test(lot.title || proto.name);
      return proto.lamps.map(({ position, facing }) => ({
        x: lot.x + position.x * lot.c + position.z * lot.s,
        z: lot.z - position.x * lot.s + position.z * lot.c,
        nx: facing.x * lot.c + facing.z * lot.s,
        nz: -facing.x * lot.s + facing.z * lot.c,
        closes: shop ? (late ? 22 : 19) + lot.i % 2 : 24,
      }));
    });
    const padding = 10;
    const x0 = Math.min(...lights.map(lamp => lamp.x)) - padding;
    const z0 = Math.min(...lights.map(lamp => lamp.z)) - padding;
    const spanX = Math.max(...lights.map(lamp => lamp.x)) + padding - x0;
    const spanZ = Math.max(...lights.map(lamp => lamp.z)) + padding - z0;
    const step = Math.max(0.34, Math.max(spanX, spanZ) / 3072);
    const width = Math.ceil(spanX / step), height = Math.ceil(spanZ / step);
    const canvas = document.createElement('canvas');
    canvas.width = width; canvas.height = height;
    const context = canvas.getContext('2d');
    let image;
    const atlas = new T.CanvasTexture(canvas);
    atlas.flipY = false;
    atlas.generateMipmaps = false;
    atlas.minFilter = atlas.magFilter;
    const strength = { value: 0 };

    const sheet = document.createElement('canvas');
    sheet.width = 128; sheet.height = 64;
    const paperContext = sheet.getContext('2d');
    const gradient = paperContext.createLinearGradient(0, 0, 0, 64);
    gradient.addColorStop(0, '#82432e');
    gradient.addColorStop(0.53, '#ffe1a4');
    gradient.addColorStop(1, '#80402b');
    paperContext.fillStyle = gradient;
    paperContext.fillRect(0, 0, 128, 64);
    paperContext.fillStyle = '#61321e99';
    for (let x = 0; x < 128; x += 8) paperContext.fillRect(x, 0, 1, 64);
    const paper = new T.CanvasTexture(sheet);
    paper.colorSpace = 'srgb';
    const lantern = houses.mats.lantern;
    lantern.map = lantern.emissiveMap = paper;
    lantern.color.set('#cd966c');
    lantern.emissive.set('#fff4dc');
    lantern.emissiveIntensity = 0;

    const patched = new WeakSet();
    function patch(material) {
      if (!material?.isMeshStandardMaterial || patched.has(material)) return;
      patched.add(material);
      const compile = material.onBeforeCompile;
      const cacheKey = material.customProgramCacheKey.bind(material);
      const shell = material === lantern;
      material.customProgramCacheKey = () => cacheKey() + (shell ? '|facade-shell' : '|facade-light');
      material.onBeforeCompile = function (shader, renderer) {
        compile.call(this, shader, renderer);
        Object.assign(shader.uniforms, {
          facadeAtlas: { value: atlas }, facadeStrength: strength,
          facadeBounds: { value: [x0, z0, width * step, height * step] },
        });
        shader.vertexShader = 'varying vec3 vFacadePoint;\n' + shader.vertexShader.replace('#include <project_vertex>', `
          #include <project_vertex>
          vec4 facadePoint = vec4(transformed, 1.0);
          #ifdef USE_INSTANCING
            facadePoint = instanceMatrix * facadePoint;
          #endif
          vFacadePoint = (modelMatrix * facadePoint).xyz;
        `);
        shader.fragmentShader = `
          varying vec3 vFacadePoint;
          uniform sampler2D facadeAtlas;
          uniform vec4 facadeBounds;
          uniform float facadeStrength;
        ` + shader.fragmentShader.replace('#include <opaque_fragment>', `
          if (facadeStrength > 0.0) {
            vec3 bakedLamp = texture2D(facadeAtlas, (vFacadePoint.xz - facadeBounds.xy) / facadeBounds.zw).rgb;
            ${shell ? `
              outgoingLight += diffuseColor.rgb * vec3(2.9, 2.2, 1.55) * bakedLamp.b;
            ` : `
              float up = max(normalize((vec4(normal, 0.0) * viewMatrix).xyz).y, 0.0);
              float wall = bakedLamp.r * (1.0 - smoothstep(1.1, 2.6, abs(vFacadePoint.y - 2.65)));
              float ground = bakedLamp.g * up * (1.0 - smoothstep(0.16, 1.15, vFacadePoint.y));
              outgoingLight += diffuseColor.rgb * vec3(2.45, 1.24, 0.55) * (wall * (1.0 - 0.6 * up) + ground);
            `}
          }
          #include <opaque_fragment>
        `);
      };
      material.needsUpdate = true;
    }
    let lastHour = -1;
    function set(night, hour) {
      const wasNight = Boolean(strength.value);
      strength.value = Number(night);
      if (night && !wasNight) register(scene);
      if (!night || hour === lastHour) return;
      lastHour = hour;
      image ??= context.createImageData(width, height);
      const pixels = image.data;
      pixels.fill(0);
      for (const lamp of lights) {
        // The shop can close while its exterior lantern keeps the threshold and street visible.
        const afterHours = lamp.closes < 24 && (hour < 15 || hour >= lamp.closes);
        const level = afterHours ? 0.64 : 1;
        const col0 = Math.floor((lamp.x - x0) / step), row0 = Math.floor((lamp.z - z0) / step);
        const radius = Math.ceil(8.4 / step);
        for (let row = row0 - radius; row <= row0 + radius; row++) {
          for (let col = col0 - radius; col <= col0 + radius; col++) {
            const dx = x0 + (col + 0.5) * step - lamp.x;
            const dz = z0 + (row + 0.5) * step - lamp.z;
            const dist2 = dx * dx + dz * dz;
            const front = dx * lamp.nx + dz * lamp.nz;
            const falloff = Math.max(0, 1 - dist2 / 30);
            const across = dx * lamp.nz - dz * lamp.nx;
            const roadFalloff = Math.max(0, 1 - across ** 2 / 25 - (front - 2.3) ** 2 / 36);
            const at = 4 * (row * width + col);
            pixels[at] = Math.min(255, pixels[at] + 164 * level * falloff ** 2 * Math.max(0, 1 - Math.abs(front + 0.35) / 2.3));
            pixels[at + 1] = Math.min(255, pixels[at + 1] + 140 * level * roadFalloff ** 2 * Math.max(0, Math.min(1, front + 0.8)));
            if (dist2 < 0.85 ** 2) pixels[at + 2] = Math.max(pixels[at + 2], 255 * level);
            pixels[at + 3] = 255;
          }
        }
      }
      context.putImageData(image, 0, 0);
      atlas.needsUpdate = true;
    }
    function register(root) {
      if (!strength.value || !root) return;
      root.traverse(mesh => {
        if (!mesh.isMesh) return;
        if (Array.isArray(mesh.material)) mesh.material.forEach(patch);
        else patch(mesh.material);
      });
    }
    return { set, register };
  }

  function create(T, scene, camera, npcs, houses, westStreet, mainStreet) {
    const facades = facadeLighting(T, scene, houses);
    const lamps = new T.Group();
    lamps.name = '清末街巷照明（推定复原）';
    scene.add(lamps);
    const frame = new T.MeshStandardMaterial({ color: '#443325', roughness: 0.9 });
    const paper = new T.MeshStandardMaterial({
      color: '#bc9561', emissive: '#ff9b37', emissiveIntensity: 0, roughness: 0.9,
    });
    const body = new T.CylinderGeometry(0.105, 0.085, 0.21, 6);
    const rim = new T.CylinderGeometry(0.115, 0.115, 0.032, 6);
    const handle = new T.BoxGeometry(0.022, 0.11, 0.022);
    function lantern() {
      const group = new T.Group();
      for (const [geometry, material, y] of [
        [body, paper, -0.164], [rim, frame, -0.06], [rim, frame, -0.27], [handle, frame, -0.026],
      ]) {
        const mesh = new T.Mesh(geometry, material);
        mesh.position.y = y;
        group.add(mesh);
      }
      return group;
    }

    const sources = [];
    function post(x, z, y = 0) {
      const group = new T.Group();
      group.position.set(x, y, z);
      const pole = new T.Mesh(new T.BoxGeometry(0.12, 2.55, 0.12), frame);
      pole.position.y = 1.275;
      group.add(pole);
      const arm = new T.Mesh(new T.BoxGeometry(0.55, 0.08, 0.09), frame);
      arm.position.set(0.19, 2.51, 0);
      group.add(arm);
      const lamp = lantern();
      lamp.position.set(0.43, 2.53, 0);
      lamp.scale.setScalar(1.4);
      group.add(lamp);
      lamps.add(group);
      sources.push({ position: new T.Vector3(x + 0.43, y + 2.3, z), power: 23, reach: 8 });
    }
    // Sparse posts at the edge of the road. These are hypothetical locations.
    for (const [index, side] of [[2, 1], [5, -1], [8, 1]]) {
      const p = mainStreet[index], prev = mainStreet[index - 1], next = mainStreet[index + 1];
      const dx = next.x - prev.x, dz = next.y - prev.y, offset = 6.9 * side / Math.hypot(dx, dz);
      post(p.x - dz * offset, p.y + dx * offset);
    }
    for (const [offset, side] of [[-153, -1], [-8, 1], [149, -1]]) {
      post(westStreet.center.x + offset, westStreet.center.z + side * 7.6, 0.15);
    }

    // Shop models face local +z. Place the lamp inside the front room rather
    // than halfway through the whole lot, which can include a back courtyard.
    const interiors = houses.lots.filter(lot => lot.key.startsWith('s_')).map(lot => {
      const box = houses.protos[lot.key].box;
      const x = (box.x0 + box.x1) * 0.5;
      const depth = -(box.hz0 ?? box.z0);
      const z = -Math.max(0.8, Math.min(3.2, depth * 0.55));
      return {
        position: new T.Vector3(lot.x + x * lot.c + z * lot.s, 2.48, lot.z - x * lot.s + z * lot.c),
        power: 32, reach: 8, interior: true,
      };
    });
    const carried = new Map();
    const pool = Array.from({ length: 8 }, () => new T.PointLight('#ffc078', 0, 8, 2));
    const cord = new T.BoxGeometry(0.015, 0.65, 0.015);
    const shopFixtures = pool.map(() => {
      const fixture = lantern();
      const hanger = new T.Mesh(cord, frame);
      hanger.position.y = 0.36;
      fixture.add(hanger);
      fixture.name = '店内挂灯';
      fixture.visible = false;
      lamps.add(fixture);
      return fixture;
    });
    for (const light of pool) light.visible = false;
    lamps.add(...pool);
    const moonLight = new T.DirectionalLight('#bdcffb', 0);
    moonLight.visible = false;
    scene.add(moonLight);
    const canvas = document.createElement('canvas');
    canvas.width = canvas.height = 128;
    const context = canvas.getContext('2d');
    const texture = new T.CanvasTexture(canvas);
    const moon = new T.Sprite(new T.SpriteMaterial({ map: texture, depthWrite: false, toneMapped: false, fog: false }));
    moon.material.transparent = true;
    moon.visible = false;
    scene.add(moon);
    const moonDirection = new T.Vector3();
    const sunDirection = new T.Vector3();
    const screenX = new T.Vector3(), screenY = new T.Vector3(), litSide = new T.Vector3();
    let night = false, moonVisible = false, phase = -2, nightElapsed = 0;
    function direction(target, { elevation, azimuth }) {
      target.setFromSphericalCoords(1, (90 - elevation) * Math.PI / 180, azimuth * Math.PI / 180);
    }
    function set(solar, weather, local) {
      night = solar.night;
      facades.set(night, local.hour);
      paper.emissiveIntensity = night ? 1.7 : 0;
      direction(moonDirection, local.moon);
      direction(sunDirection, solar);
      const illuminated = -moonDirection.dot(sunDirection);
      moonVisible = night && local.moon.elevation > 0 && illuminated > -0.96
        && weather?.kind === 'sun' && !weather.fog && weather.clouds <= 0.25;
      moon.visible = moonVisible;
      moonLight.visible = moonVisible;
      moonLight.intensity = moonVisible
        ? 0.22 * ((1 + illuminated) / 2) * Math.min(1, local.moon.elevation / 14) : 0;
      moonLight.position.copy(moonDirection).multiplyScalar(100);
      if (!moonVisible || Math.abs(phase - illuminated) < 0.004) return;
      phase = illuminated;
      context.clearRect(0, 0, 128, 128);
      context.fillStyle = '#eee9d9';
      // Positive x points toward the Sun; the ellipse edge is the phase terminator.
      for (let y = 4; y < 124; y++) {
        const half = Math.sqrt(60 ** 2 - (y + 0.5 - 64) ** 2);
        context.fillRect(64 - phase * half, y, (1 + phase) * half, 1);
      }
      texture.needsUpdate = true;
    }

    const candidates = [];
    function update(dt) {
      if (moonVisible) {
        const radius = Math.min(camera.far * 0.65, 1600);
        moon.position.copy(camera.position).addScaledVector(moonDirection, radius);
        moon.scale.setScalar(radius * 0.011);
        screenX.set(1, 0, 0).applyQuaternion(camera.quaternion);
        screenY.set(0, 1, 0).applyQuaternion(camera.quaternion);
        litSide.copy(sunDirection).addScaledVector(moonDirection, -sunDirection.dot(moonDirection));
        moon.material.rotation = Math.atan2(litSide.dot(screenY), litSide.dot(screenX));
      }
      for (const record of carried.values()) record.lamp.visible = false;
      for (const fixture of shopFixtures) fixture.visible = false;
      if (!night) {
        for (const light of pool) light.visible = false;
        return;
      }
      nightElapsed += dt;
      candidates.length = 0;
      function offer(source) {
        const d = source.position.distanceToSquared(camera.position);
        if (d < (source.interior ? 24 : 40) ** 2) {
          candidates.push({ source, d: source.interior ? d * 0.65 : d });
        }
      }
      for (const source of sources) offer(source);
      for (const source of interiors) offer(source);
      if (npcs.root.visible) for (const actor of npcs.actors) {
        if (actor.role !== 'walker' || !actor.group.visible || !actor.body) continue;
        let record = carried.get(actor);
        if (!record) {
          const lamp = lantern();
          lamp.scale.setScalar(actor.group.scale.x);
          lamps.add(lamp);
          let hand;
          actor.body.object.traverse(bone => {
            if (bone.isBone && /^(Fist|Hand)[._]?R$/i.test(bone.name)) hand = bone;
          });
          record = { lamp, hand, position: new T.Vector3(), power: 8, reach: 4.2 };
          carried.set(actor, record);
        }
        if (record.hand) record.hand.getWorldPosition(record.lamp.position);
        else actor.group.localToWorld(record.lamp.position.set(-0.29, 0.85, 0.1));
        record.lamp.visible = true;
        record.lamp.rotation.z = Math.sin(nightElapsed * 5 + actor.idx) * 0.08;
        record.position.copy(record.lamp.position);
        record.position.y -= 0.16 * actor.group.scale.x;
        offer(record);
      }
      candidates.sort((a, b) => a.d - b.d);
      // Keep a stable shader when walking between lamps, but omit the entire
      // pool when no nearby source contributes to the frame.
      for (const light of pool) {
        light.visible = candidates.length > 0;
        light.intensity = 0;
      }
      for (let i = 0; i < Math.min(candidates.length, pool.length); i++) {
        const { source } = candidates[i], light = pool[i];
        light.position.copy(source.position);
        light.distance = source.reach;
        light.intensity = source.power;
        light.color.set(source.interior ? '#ffd398' : '#ffc078');
        if (source.interior) {
          const fixture = shopFixtures[i];
          fixture.position.copy(source.position);
          fixture.position.y += 0.164;
          fixture.visible = true;
        }
      }
    }
    return { set, update, register: facades.register };
  }
  window.hunyuanNight = { create };
})();
