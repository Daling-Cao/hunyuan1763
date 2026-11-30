(() => {
  function makeTexture(T, width, height, paint) {
    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    paint(canvas.getContext('2d'));
    return new T.CanvasTexture(canvas);
  }

  function create(T, renderer, houses) {
    const model = houses.protos.yijin.full.clone();
    const shells = model.children.filter(mesh => mesh.material === houses.mats.lantern);
    const positions = shells[0].geometry.getAttribute('position');
    const bounds = shells[0].geometry.boundingBox;
    const split = (bounds.min.x + bounds.max.x) / 2;
    const limits = [new T.Box3(), new T.Box3()];
    const point = new T.Vector3();
    for (let i = 0; i < positions.count; i++) {
      point.fromBufferAttribute(positions, i);
      limits[Number(point.x >= split)].expandByPoint(point);
    }
    const lamps = limits.map(box => box.getCenter(new T.Vector3()));
    const door = lamps[0].clone().lerp(lamps[1], 0.5);
    const scene = new T.Scene();
    scene.background = new T.Color('#151c26');
    scene.add(model);

    const paper = makeTexture(T, 256, 128, ctx => {
      const shade = ctx.createLinearGradient(0, 0, 0, 128);
      shade.addColorStop(0, '#713827');
      shade.addColorStop(0.24, '#b96537');
      shade.addColorStop(0.56, '#ffe0a4');
      shade.addColorStop(0.76, '#d69658');
      shade.addColorStop(1, '#7f3a23');
      ctx.fillStyle = shade;
      ctx.fillRect(0, 0, 256, 128);
      for (let x = 0; x < 256; x += 16) {
        ctx.fillStyle = '#51281780';
        ctx.fillRect(x, 0, 2, 128);
        ctx.fillStyle = '#f5bc7755';
        ctx.fillRect(x + 2, 0, 1, 128);
      }
      let seed = 43;
      for (let i = 0; i < 6500; i++) {
        seed = (seed * 16807) % 2147483647;
        ctx.fillStyle = i % 2 ? '#fce4b01e' : '#50261924';
        ctx.fillRect(seed % 256, (seed >>> 12) % 128, 1 + i % 2, 1);
      }
    });
    paper.colorSpace = 'srgb';
    const shade = new T.MeshStandardMaterial({
      map: paper, emissiveMap: paper, emissive: '#fff4de', emissiveIntensity: 1.15, roughness: 0.94,
    });
    for (const shell of shells) shell.material = shade;

    // Cache the pair's irradiance in two local projections. Fixed lights do no per-frame lighting work.
    function bake(floor) {
      const size = 160;
      return makeTexture(T, size, size, ctx => {
        const pixels = ctx.createImageData(size, size);
        for (let row = 0; row < size; row++) for (let col = 0; col < size; col++) {
          const x = (col + 0.5) / size * 12 - 6 + door.x;
          const vertical = 1 - (row + 0.5) / size;
          const y = floor ? 0.06 : vertical * 6;
          const z = door.z + (floor ? vertical * 8 - 2 : -0.72);
          let light = 0;
          for (const lamp of lamps) {
            const distance = (lamp.x - x) ** 2 + (lamp.y - y) ** 2 + (lamp.z - z) ** 2;
            const cosine = (floor ? lamp.y - y : lamp.z - z) / Math.sqrt(distance);
            light += 1.9 * cosine / (1.5 + distance);
          }
          const at = (row * size + col) * 4;
          const edge = Math.min(1, col / 10, (size - 1 - col) / 10, row / 10, (size - 1 - row) / 10);
          pixels.data.fill(Math.round(255 * Math.min(1, light * edge)), at, at + 3);
          pixels.data[at + 3] = 255;
        }
        ctx.putImageData(pixels, 0, 0);
      });
    }
    const baked = [bake(false), bake(true)];
    const lit = { value: 1 };
    const materialCopies = new Map();
    function bakedMaterial(base) {
      if (materialCopies.has(base)) return materialCopies.get(base);
      const material = base.clone();
      material.onBeforeCompile = shader => {
        Object.assign(shader.uniforms, {
          lampFacade: { value: baked[0] }, lampFloor: { value: baked[1] },
          lampOrigin: { value: door }, lampsOn: lit,
        });
        shader.vertexShader = 'varying vec3 lampPosition;\n' + shader.vertexShader.replace(
          '#include <begin_vertex>', '#include <begin_vertex>\nlampPosition = (modelMatrix * vec4(position, 1.0)).xyz;',
        );
        shader.fragmentShader = `
          varying vec3 lampPosition;
          uniform sampler2D lampFacade, lampFloor;
          uniform vec3 lampOrigin;
          uniform float lampsOn;
        ` + shader.fragmentShader.replace('#include <opaque_fragment>', `
          vec3 offsetToLamp = lampPosition - lampOrigin;
          float u = offsetToLamp.x / 12.0 + 0.5;
          float facade = texture2D(lampFacade, vec2(u, lampPosition.y / 6.0)).r;
          facade *= smoothstep(-2.1, -0.75, offsetToLamp.z) * (1.0 - smoothstep(0.1, 1.05, offsetToLamp.z));
          float floor = texture2D(lampFloor, vec2(u, (offsetToLamp.z + 2.0) / 8.0)).r;
          vec3 axis = normalize((vec4(normal, 0.0) * viewMatrix).xyz);
          float warmth = facade * (0.28 + 0.72 * max(axis.z, 0.0)) + floor * max(axis.y, 0.0);
          outgoingLight += diffuseColor.rgb * vec3(1.9, 0.92, 0.43) * warmth * lampsOn;
          #include <opaque_fragment>
        `);
      };
      materialCopies.set(base, material);
      return material;
    }
    model.traverse(mesh => {
      if (mesh.isMesh && mesh.material !== shade && mesh.material.isMeshStandardMaterial) {
        mesh.material = bakedMaterial(mesh.material);
      }
    });
    const paving = houses.mats.path || houses.mats.stone;
    const stepGeometry = new T.BoxGeometry(1, 1, 1);
    for (let row = 0; row < 11; row++) for (let column = 0; column < 19; column++) {
      const edge = new T.Mesh(stepGeometry, bakedMaterial(paving));
      edge.scale.set(0.62, 0.16, 0.57);
      edge.position.set(door.x + (column - 9 + (row % 2) * 0.5) * 0.64, -0.08, door.z + row * 0.59);
      scene.add(edge);
    }
    scene.add(new T.HemisphereLight('#b6cced', '#494138', 0.85));
    const sky = new T.DirectionalLight('#c9dcfc', 0.38);
    sky.position.set(-2, 5, 8);
    scene.add(sky);
    const camera = new T.PerspectiveCamera(41, 1, 0.05, 110);
    camera.position.set(door.x + 0.25, 2.15, door.z + 6.65);
    camera.lookAt(door.x, 2.05, door.z - 0.6);

    return {
      render() {
        const aspect = renderer.domElement.clientWidth / Math.max(1, renderer.domElement.clientHeight);
        if (camera.aspect !== aspect) {
          camera.aspect = aspect;
          camera.updateProjectionMatrix();
        }
        const previous = renderer.toneMappingExposure;
        renderer.toneMappingExposure = 0.95;
        renderer.render(scene, camera);
        renderer.toneMappingExposure = previous;
      },
      setLit(on) {
        lit.value = Number(on);
        shade.emissiveIntensity = on ? 1.15 : 0;
      },
    };
  }

  function connect(T, renderer, houses, prepare = () => Promise.resolve()) {
    const menu = document.getElementById('bLightingPreview');
    const panel = document.getElementById('lighting-preview');
    const toggle = document.getElementById('bPreviewLamp');
    let preview, active = false, lit = true;
    function close() {
      active = false;
      panel.hidden = true;
      document.body.classList.remove('lightingPreview');
      document.getElementById('bCtrlMenu').focus();
    }
    menu.onclick = async () => {
      try { await prepare(); }
      catch (error) { console.error('灯光预览模型读取失败', error); return; }
      if (!preview) preview = create(T, renderer, houses);
      if (document.pointerLockElement) document.exitPointerLock();
      active = true;
      panel.hidden = false;
      document.body.classList.add('lightingPreview');
      document.getElementById('bPreviewClose').focus();
    };
    document.getElementById('bPreviewClose').onclick = close;
    toggle.onclick = () => {
      lit = !lit;
      toggle.setAttribute('aria-pressed', String(lit));
      toggle.textContent = lit ? '熄灯对比' : '点亮灯笼';
      preview.setLit(lit);
    };
    if (new URLSearchParams(location.search).get('lighting') === 'preview') menu.click();
    return () => {
      if (active) preview.render();
      return active;
    };
  }

  window.hunyuanLightingPreview = { connect };
})();
