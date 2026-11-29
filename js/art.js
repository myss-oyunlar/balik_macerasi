'use strict';

// Görsel yapı taşları: renderer, ortam yansıması, su yüzeyi, kostik ışık desenleri,
// kabarcıklar, ışık hüzmeleri, toplanan nesneler ve dokular.
const Art = (() => {
  const time = { value: 0 };      // bütün gölgelendiricilerin paylaştığı saat
  let renderer = null, envTex = null;

  function makeRenderer(canvas) {
    renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
    // dokunmatik cihazlarda biraz daha düşük çözünürlük: telefon ısınmasın, takılmasın
    const touch = matchMedia('(pointer: coarse)').matches;
    renderer.setPixelRatio(Math.min(devicePixelRatio || 1, touch ? 1.6 : 2));
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.05;
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFShadowMap;
    envTex = makeEnvironment();
    return renderer;
  }

  // Parlak yüzeylerin (cam, su, inci) yansıtacağı yumuşak bir stüdyo ortamı.
  function makeEnvironment() {
    const s = new THREE.Scene();
    const room = new THREE.Mesh(new THREE.BoxGeometry(20, 12, 20), new THREE.MeshBasicMaterial({ color: 0x6d7f8c, side: THREE.BackSide }));
    s.add(room);
    const floor = new THREE.Mesh(new THREE.PlaneGeometry(20, 20), new THREE.MeshBasicMaterial({ color: 0x3b3430 }));
    floor.rotation.x = -Math.PI / 2; floor.position.y = -5.9;
    s.add(floor);
    const panel = (w, h, x, y, z, ry, c, k) => {
      const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: new THREE.Color(c).multiplyScalar(k), side: THREE.DoubleSide }));
      m.position.set(x, y, z); m.rotation.y = ry;
      if (y > 5) m.rotation.x = Math.PI / 2;
      s.add(m);
    };
    panel(8, 5, 0, 5.9, 0, 0, 0xffffff, 3.2);
    panel(6, 4, -9.9, 1, 0, Math.PI / 2, 0xbfe4ff, 2.4);
    panel(5, 3, 9.9, 0, 3, -Math.PI / 2, 0xffe2b8, 1.8);
    panel(4, 3, 0, 0, -9.9, 0, 0xffffff, 1.2);
    const pm = new THREE.PMREMGenerator(renderer);
    const tex = pm.fromScene(s, 0.035).texture;
    pm.dispose();
    return tex;
  }

  // ---------- Dokular ----------
  function canvasTex(w, h, draw, { repeat = null, srgb = true } = {}) {
    const c = document.createElement('canvas');
    c.width = w; c.height = h;
    draw(c.getContext('2d'), w, h);
    const t = new THREE.CanvasTexture(c);
    if (srgb) t.colorSpace = THREE.SRGBColorSpace;
    if (repeat) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(repeat[0], repeat[1]); }
    t.anisotropy = 4;
    return t;
  }

  const rnd = (a, b) => a + Math.random() * (b - a);

  function glowTex() {
    return canvasTex(64, 64, (g, w, h) => {
      const gr = g.createRadialGradient(32, 32, 0, 32, 32, 32);
      gr.addColorStop(0, 'rgba(255,255,255,1)');
      gr.addColorStop(0.3, 'rgba(255,255,255,0.5)');
      gr.addColorStop(1, 'rgba(255,255,255,0)');
      g.fillStyle = gr; g.fillRect(0, 0, w, h);
    });
  }
  let _glow = null;
  const glow = () => _glow || (_glow = glowTex());

  function sandTex() {
    return canvasTex(256, 256, (g, w, h) => {
      g.fillStyle = '#d9c59a'; g.fillRect(0, 0, w, h);
      for (let i = 0; i < 5000; i++) {
        const v = rnd(-30, 30);
        g.fillStyle = `rgba(${200 + v},${180 + v},${130 + v},0.5)`;
        g.fillRect(rnd(0, w), rnd(0, h), rnd(1, 2.5), rnd(1, 2.5));
      }
      g.strokeStyle = 'rgba(150,120,80,0.18)'; g.lineWidth = 3;
      for (let y = 10; y < h; y += 22) {
        g.beginPath();
        for (let x = 0; x <= w; x += 8) g.lineTo(x, y + Math.sin(x * 0.05 + y) * 5);
        g.stroke();
      }
    }, { repeat: [6, 6] });
  }

  // ---------- Malzemeler ----------
  function std(color, { rough = 0.7, metal = 0, emissive = 0x000000, ei = 1, map = null, side = THREE.FrontSide, flat = false } = {}) {
    return new THREE.MeshStandardMaterial({ color, roughness: rough, metalness: metal, emissive, emissiveIntensity: ei, map, side, flatShading: flat, envMap: envTex, envMapIntensity: 0.6 });
  }

  function glass(tint = 0xdff6ff, opacity = 0.14) {
    return new THREE.MeshPhysicalMaterial({
      color: tint, roughness: 0.04, metalness: 0, transparent: true, opacity,
      envMap: envTex, envMapIntensity: 1.6, clearcoat: 1, clearcoatRoughness: 0.05, depthWrite: false,
    });
  }

  // Kostik: su altındaki yüzeylere vuran oynak ışık desenleri. Malzemenin parlaklığına eklenir.
  const CAUSTIC_GLSL = `
    uniform float uTime;
    uniform vec4 uCBox;
    uniform float uCTop;
    uniform float uCScale;
    uniform float uCStrength;
    uniform vec3 uCColor;
    varying vec3 vCW;
    varying float vCUp;
    float cauLayer(vec2 p, float t) {
      vec2 q = p;
      q += 0.45 * vec2(sin(q.y * 1.9 + t * 1.1), sin(q.x * 1.7 - t * 0.9));
      q += 0.30 * vec2(sin(q.y * 2.7 - t * 0.7 + 1.3), sin(q.x * 2.3 + t * 1.3 + 0.7));
      float f = sin(q.x * 3.0) + sin(q.y * 3.0);
      return pow(max(0.0, 1.0 - abs(f) * 0.9), 5.0);
    }
    float caustic(vec2 p, float t) {
      return cauLayer(p, t) * 0.65 + cauLayer(p * 1.37 + 4.1, t * 1.2) * 0.5;
    }
  `;

  function caustics(mat, { box = [-1e5, -1e5, 1e5, 1e5], top = 1e5, scale = 0.55, strength = 1.0, color = 0xbff4ff } = {}) {
    const u = {
      uTime: time,
      uCBox: { value: new THREE.Vector4(...box) },
      uCTop: { value: top },
      uCScale: { value: scale },
      uCStrength: { value: strength },
      uCColor: { value: new THREE.Color(color) },
    };
    const prevHook = mat.onBeforeCompile;
    mat.onBeforeCompile = (sh, r) => {
      if (prevHook) prevHook(sh, r);
      Object.assign(sh.uniforms, u);
      sh.vertexShader = sh.vertexShader
        .replace('#include <common>', '#include <common>\nvarying vec3 vCW;\nvarying float vCUp;')
        .replace('#include <project_vertex>', `#include <project_vertex>
          vec4 cwp = vec4(transformed, 1.0);
          #ifdef USE_INSTANCING
            cwp = instanceMatrix * cwp;
          #endif
          vCW = (modelMatrix * cwp).xyz;
          vCUp = normalize(mat3(modelMatrix) * objectNormal).y;`);
      sh.fragmentShader = sh.fragmentShader
        .replace('#include <common>', '#include <common>\n' + CAUSTIC_GLSL)
        .replace('#include <opaque_fragment>', `
          {
            float inside = step(vCW.y, uCTop) * step(uCBox.x, vCW.x) * step(vCW.x, uCBox.z) * step(uCBox.y, vCW.z) * step(vCW.z, uCBox.w);
            float c = caustic(vCW.xz * uCScale + vCW.y * 0.15, uTime);
            outgoingLight += diffuseColor.rgb * uCColor * c * inside * uCStrength * clamp(vCUp * 0.75 + 0.35, 0.0, 1.0);
          }
          #include <opaque_fragment>`);
    };
    const prevKey = mat.customProgramCacheKey.bind(mat);
    mat.customProgramCacheKey = () => 'caustic|' + prevKey();
    mat.userData.caustic = u;
    return mat;
  }

  // Bitkiler ve yosunlar için: yukarı doğru artan dalgalanma (nesnenin kendi y ekseninde).
  function sway(mat, { amp = 0.25, freq = 1.2, height = 3 } = {}) {
    mat.onBeforeCompile = (sh) => {
      sh.uniforms.uTime = time;
      sh.vertexShader = sh.vertexShader
        .replace('#include <common>', '#include <common>\nuniform float uTime;')
        .replace('#include <begin_vertex>', `#include <begin_vertex>
          {
            float hh = clamp(transformed.y / ${height.toFixed(2)}, 0.0, 1.0);
            vec3 wo = (modelMatrix * vec4(0.0, 0.0, 0.0, 1.0)).xyz;
            float ph = wo.x * 0.7 + wo.z * 0.5;
            transformed.x += sin(uTime * ${freq.toFixed(2)} + ph + transformed.y * 0.8) * ${amp.toFixed(3)} * hh * hh;
            transformed.z += cos(uTime * ${(freq * 0.8).toFixed(2)} + ph * 1.3 + transformed.y * 0.6) * ${(amp * 0.6).toFixed(3)} * hh * hh;
          }`);
    };
    mat.customProgramCacheKey = () => 'sway' + amp + freq + height;
    return mat;
  }

  // ---------- Su ----------
  // Dalgalı su yüzeyi; hem üstten hem alttan bakınca güzel görünür.
  function waterSurfaceMaterial({ deep = 0x0d6f8f, shallow = 0x5fd0e0, sky = 0xcfeeff, opacity = 0.55, waveScale = 1 } = {}) {
    return new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      side: THREE.DoubleSide,
      fog: true,
      uniforms: THREE.UniformsUtils.merge([THREE.UniformsLib.fog, {
        uTime: { value: 0 },
        uDeep: { value: new THREE.Color(deep) },
        uShallow: { value: new THREE.Color(shallow) },
        uSky: { value: new THREE.Color(sky) },
        uOpacity: { value: opacity },
        uWave: { value: waveScale },
      }]),
      vertexShader: `
        uniform float uTime;
        uniform float uWave;
        varying vec3 vW;
        #include <fog_pars_vertex>
        float wh(vec2 p, float t) {
          return (0.05 * sin(p.x * 1.3 + t * 1.6) + 0.04 * sin(p.y * 1.7 - t * 1.25) + 0.025 * sin((p.x + p.y) * 2.3 + t * 2.1)) * uWave;
        }
        void main() {
          vec4 wp = modelMatrix * vec4(position, 1.0);
          wp.y += wh(wp.xz, uTime);
          vW = wp.xyz;
          vec4 mvPosition = viewMatrix * wp;
          gl_Position = projectionMatrix * mvPosition;
          #include <fog_vertex>
        }`,
      fragmentShader: `
        uniform float uTime;
        uniform float uWave;
        uniform vec3 uDeep;
        uniform vec3 uShallow;
        uniform vec3 uSky;
        uniform float uOpacity;
        varying vec3 vW;
        #include <fog_pars_fragment>
        vec2 grad(vec2 p, float t) {
          float dx = 0.05 * 1.3 * cos(p.x * 1.3 + t * 1.6) + 0.025 * 2.3 * cos((p.x + p.y) * 2.3 + t * 2.1);
          float dz = 0.04 * 1.7 * cos(p.y * 1.7 - t * 1.25) + 0.025 * 2.3 * cos((p.x + p.y) * 2.3 + t * 2.1);
          // ince kırışıklıklar sadece ışığı etkiler
          dx += 0.02 * 6.0 * cos(p.x * 6.0 + p.y * 2.0 + t * 3.1) + 0.012 * 11.0 * cos(p.x * 11.0 - t * 4.0);
          dz += 0.02 * 5.0 * cos(p.y * 5.0 - p.x * 1.5 + t * 2.7) + 0.012 * 9.0 * cos(p.y * 9.0 + t * 3.6);
          return vec2(dx, dz) * uWave;
        }
        void main() {
          vec2 g = grad(vW.xz, uTime);
          vec3 N = normalize(vec3(-g.x, 1.0, -g.y));
          vec3 V = normalize(cameraPosition - vW);
          bool below = cameraPosition.y < vW.y;
          if (below) N = -N;
          float ndv = max(dot(N, V), 0.0);
          float fres = 0.03 + 0.97 * pow(1.0 - ndv, 5.0);
          vec3 L = normalize(vec3(0.3, 1.0, 0.2));
          vec3 col;
          float a;
          if (!below) {
            vec3 R = reflect(-V, N);
            float spec = pow(max(dot(R, L), 0.0), 120.0) * 2.5;
            col = mix(mix(uDeep, uShallow, 0.35 + 0.3 * ndv), uSky, fres) + vec3(spec);
            a = mix(uOpacity, 0.96, fres) + spec * 0.4;
          } else {
            // alttan bakınca: yüzeyin gümüşi parıltısı (tam iç yansıma)
            float tir = smoothstep(0.55, 0.15, ndv);
            float shimmer = pow(max(0.0, sin(vW.x * 4.0 + g.x * 30.0 + uTime) * sin(vW.z * 4.0 + g.y * 30.0 - uTime)), 3.0);
            col = mix(uSky * 1.1, uShallow, tir) + vec3(shimmer * 0.35);
            a = mix(0.5, 0.92, tir);
          }
          gl_FragColor = vec4(col, clamp(a, 0.0, 1.0));
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
          #include <fog_fragment>
        }`,
    });
  }
  const waterMats = [];
  function waterSurface(geom, opts) {
    const m = waterSurfaceMaterial(opts);
    waterMats.push(m);
    const mesh = new THREE.Mesh(geom, m);
    mesh.renderOrder = 2;
    return mesh;
  }
  function rectWater(w, d, opts) {
    const g = new THREE.PlaneGeometry(w, d, Math.max(2, Math.round(w * 2)), Math.max(2, Math.round(d * 2)));
    g.rotateX(-Math.PI / 2);
    return waterSurface(g, opts);
  }
  function circleWater(r, opts) {
    const g = new THREE.CircleGeometry(r, 40, 0, Math.PI * 2);
    g.rotateX(-Math.PI / 2);
    return waterSurface(g, opts);
  }

  // Suyun hacmi dışarıdan bakınca hafif mavi görünsün diye.
  function waterVolumeMaterial(color = 0x3fb4d8, opacity = 0.2) {
    return new THREE.MeshStandardMaterial({ color, transparent: true, opacity, roughness: 0.1, depthWrite: false, envMap: envTex, envMapIntensity: 0.5 });
  }

  // ---------- Kabarcıklar ----------
  // emitters: [{x, y, z, top, spread}] — her kabarcık bir kaynaktan çıkıp "top" yüksekliğine kadar yükselir.
  function bubbles(emitters, count = 120, size = 0.18) {
    const pos = new Float32Array(count * 3);
    const seeds = [];
    const geom = new THREE.BufferGeometry();
    geom.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    const sizes = new Float32Array(count);
    for (let i = 0; i < count; i++) sizes[i] = size * rnd(0.4, 1.3);
    geom.setAttribute('size', new THREE.BufferAttribute(sizes, 1));
    const mat = new THREE.ShaderMaterial({
      transparent: true, depthWrite: false,
      uniforms: { uScale: { value: 400 } },
      vertexShader: `
        attribute float size;
        uniform float uScale;
        void main() {
          vec4 mv = modelViewMatrix * vec4(position, 1.0);
          gl_PointSize = size * uScale / -mv.z;
          gl_Position = projectionMatrix * mv;
        }`,
      fragmentShader: `
        void main() {
          vec2 p = gl_PointCoord * 2.0 - 1.0;
          float r = length(p);
          if (r > 1.0) discard;
          float rim = smoothstep(0.6, 0.95, r) * (1.0 - smoothstep(0.95, 1.0, r));
          float hi = smoothstep(0.35, 0.0, length(p - vec2(-0.35, -0.35)));
          gl_FragColor = vec4(vec3(0.85, 0.97, 1.0), rim * 0.8 + hi * 0.9 + 0.06);
        }`,
    });
    const pts = new THREE.Points(geom, mat);
    pts.frustumCulled = false;
    function respawn(i, initial) {
      const e = emitters[(Math.random() * emitters.length) | 0];
      const s = { e, x: e.x + rnd(-1, 1) * (e.spread || 0.2), z: e.z + rnd(-1, 1) * (e.spread || 0.2), y: e.y, v: rnd(1.2, 2.4), ph: rnd(0, 6) };
      if (initial) s.y = e.y + rnd(0, e.top - e.y);
      seeds[i] = s;
    }
    for (let i = 0; i < count; i++) respawn(i, true);
    pts.userData.update = (dt) => {
      for (let i = 0; i < count; i++) {
        const s = seeds[i];
        s.y += s.v * dt;
        s.ph += dt * 3;
        if (s.y > s.e.top) respawn(i, false);
        pos[i * 3] = s.x + Math.sin(s.ph) * 0.06;
        pos[i * 3 + 1] = s.y;
        pos[i * 3 + 2] = s.z + Math.cos(s.ph * 0.8) * 0.06;
      }
      geom.attributes.position.needsUpdate = true;
      mat.uniforms.uScale.value = renderer ? renderer.domElement.height * 0.9 : 400;
    };
    return pts;
  }

  // Suda süzülen küçük parçacıklar (plankton / toz).
  function motes(box, count = 300, color = 0xdff8ff, size = 0.06) {
    const pos = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      pos[i * 3] = rnd(box[0], box[3]); pos[i * 3 + 1] = rnd(box[1], box[4]); pos[i * 3 + 2] = rnd(box[2], box[5]);
    }
    const geom = new THREE.BufferGeometry();
    geom.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    const mat = new THREE.PointsMaterial({ color, size, map: glow(), transparent: true, opacity: 0.55, depthWrite: false, blending: THREE.AdditiveBlending });
    const pts = new THREE.Points(geom, mat);
    pts.userData.update = (dt) => { pts.position.y = Math.sin(time.value * 0.3) * 0.3; pts.position.x = Math.sin(time.value * 0.17) * 0.4; };
    return pts;
  }

  // Lambaların etrafındaki parlama halesi (ucuz bir "ışıma" etkisi).
  function lampGlow(scene, x, y, z, { color = 0xffd9a0, size = 5, opacity = 0.5 } = {}) {
    const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: glow(), color, transparent: true, opacity, depthWrite: false, blending: THREE.AdditiveBlending, fog: false }));
    s.position.set(x, y, z);
    s.scale.setScalar(size);
    s.renderOrder = 5;
    scene.add(s);
    return s;
  }

  // Bir eşyanın altına yumuşak gölge (yere yatık, ortası koyu bir leke).
  let blobTexture = null;
  function blob(scene, x, z, rx, rz = rx, y = 0.03) {
    if (!blobTexture) blobTexture = canvasTex(128, 128, (g, w, h) => {
      const gr = g.createRadialGradient(64, 64, 0, 64, 64, 64);
      gr.addColorStop(0, 'rgba(0,0,0,0.55)'); gr.addColorStop(0.6, 'rgba(0,0,0,0.25)'); gr.addColorStop(1, 'rgba(0,0,0,0)');
      g.fillStyle = gr; g.fillRect(0, 0, w, h);
    });
    const m = new THREE.Mesh(new THREE.PlaneGeometry(rx * 2.4, rz * 2.4), new THREE.MeshBasicMaterial({ map: blobTexture, transparent: true, depthWrite: false, opacity: 0.9 }));
    m.rotation.x = -Math.PI / 2;
    m.position.set(x, y, z);
    m.renderOrder = 1;
    scene.add(m);
    return m;
  }

  // Odada süzülen toz zerrecikleri.
  function dust(scene, box, count = 220) {
    const m = motes(box, count, 0xfff0d0, 0.09);
    m.material.opacity = 0.35;
    scene.add(m);
    return m;
  }

  // Su yüzeyinden aşağı inen ışık hüzmeleri.
  function lightShaft(rTop, rBottom, h, { color = 0xcff6ff, strength = 0.22 } = {}) {
    const g = new THREE.CylinderGeometry(rTop, rBottom, h, 28, 1, true);
    g.translate(0, -h / 2, 0);
    const m = new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
      uniforms: { uTime: time, uColor: { value: new THREE.Color(color) }, uStrength: { value: strength }, uSeed: { value: Math.random() * 10 } },
      vertexShader: `
        varying vec2 vUv; varying vec3 vN; varying vec3 vV;
        void main() {
          vUv = uv;
          vec4 wp = modelMatrix * vec4(position, 1.0);
          vN = normalize(mat3(modelMatrix) * normal);
          vV = normalize(cameraPosition - wp.xyz);
          gl_Position = projectionMatrix * viewMatrix * wp;
        }`,
      fragmentShader: `
        uniform float uTime; uniform vec3 uColor; uniform float uStrength; uniform float uSeed;
        varying vec2 vUv; varying vec3 vN; varying vec3 vV;
        void main() {
          float edge = pow(abs(dot(normalize(vN), normalize(vV))), 2.0);
          float along = pow(vUv.y, 1.6);
          float flick = 0.75 + 0.25 * sin(uTime * 0.9 + uSeed + vUv.x * 18.0) * sin(uTime * 0.6 + vUv.x * 7.0 + uSeed);
          gl_FragColor = vec4(uColor * edge * along * flick * uStrength, 1.0);
        }`,
    });
    const mesh = new THREE.Mesh(g, m);
    mesh.renderOrder = 3;
    return mesh;
  }

  // ---------- Toplanacak nesneler ----------
  const FOOD_COLORS = [0xff5a4a, 0xffc93f, 0x6bd16b, 0xff8fc8];
  let foodGeo = null;
  const foodMats = {};
  function food(colorIndex) {
    if (!foodGeo) foodGeo = new THREE.CylinderGeometry(0.17, 0.15, 0.05, 6);
    const c = FOOD_COLORS[colorIndex % FOOD_COLORS.length];
    if (!foodMats[c]) foodMats[c] = std(c, { rough: 0.5, emissive: c, ei: 0.35 });
    const g = new THREE.Group();
    const m = new THREE.Mesh(foodGeo, foodMats[c]);
    m.rotation.x = 0.6;
    g.add(m);
    const halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: glow(), color: c, transparent: true, opacity: 0.45, depthWrite: false, blending: THREE.AdditiveBlending }));
    halo.scale.setScalar(0.8);
    g.add(halo);
    g.userData.spin = m;
    return g;
  }

  // Açık bir istiridye kabuğunun içinde parlayan inci.
  function pearl() {
    const g = new THREE.Group();
    const shellMat = std(0xf0c7b4, { rough: 0.45, side: THREE.DoubleSide });
    const ribs = canvasTex(128, 64, (c, w, h) => {
      c.fillStyle = '#f6d2c2'; c.fillRect(0, 0, w, h);
      for (let i = 0; i < 12; i++) {
        c.fillStyle = i % 2 ? 'rgba(200,120,110,0.45)' : 'rgba(255,240,230,0.5)';
        c.fillRect(i * w / 12, 0, w / 24, h);
      }
    });
    shellMat.map = ribs;
    const half = new THREE.SphereGeometry(0.5, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2);
    const bottom = new THREE.Mesh(half, shellMat);
    bottom.scale.set(1, 0.35, 0.9); bottom.rotation.x = Math.PI;
    const top = new THREE.Mesh(half, shellMat);
    top.scale.set(1, 0.35, 0.9);
    top.position.set(0, 0, -0.42);
    top.rotation.x = -1.1;
    top.geometry = half;
    const p = new THREE.Mesh(new THREE.SphereGeometry(0.2, 24, 16), new THREE.MeshPhysicalMaterial({
      color: 0xfff6fb, roughness: 0.12, metalness: 0.1, iridescence: 1, iridescenceIOR: 1.6, envMap: envTex, envMapIntensity: 1.6, sheen: 1, sheenColor: 0xffd9f0,
    }));
    p.position.y = 0.12;
    const halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: glow(), color: 0xfff0ff, transparent: true, opacity: 0.7, depthWrite: false, blending: THREE.AdditiveBlending }));
    halo.scale.setScalar(1.4); halo.position.y = 0.15;
    g.add(bottom, top, p, halo);
    g.userData.halo = halo;
    return g;
  }

  // Zıplamadan önce nereye düşeceğini gösteren noktalı yol ve iniş halkası.
  function trajectory() {
    const N = 28;
    const pos = new Float32Array(N * 3);
    const geom = new THREE.BufferGeometry();
    geom.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    const dots = new THREE.Points(geom, new THREE.PointsMaterial({ color: 0xffffff, size: 0.16, map: glow(), transparent: true, depthWrite: false, opacity: 0.9 }));
    dots.frustumCulled = false;
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.55, 0.06, 8, 32), new THREE.MeshBasicMaterial({ color: 0x8fffa8, transparent: true, opacity: 0.85, depthWrite: false }));
    ring.rotation.x = Math.PI / 2;
    const g = new THREE.Group();
    g.add(dots, ring);
    g.userData = { pos, geom, N, ring, dots };
    return g;
  }

  // Yuvarlatılmış kenarlı kutu (koltuk, minder, mobilya için).
  function roundBox(w, h, d, r = 0.2, seg = 3) {
    r = Math.min(r, w / 2 - 0.01, h / 2 - 0.01, d / 2 - 0.01);
    const s = new THREE.Shape();
    const x = -w / 2 + r, y = -h / 2 + r, ww = w - 2 * r, hh = h - 2 * r;
    const cr = Math.min(r * 0.5, ww / 2, hh / 2);
    s.moveTo(x + cr, y);
    s.lineTo(x + ww - cr, y); s.quadraticCurveTo(x + ww, y, x + ww, y + cr);
    s.lineTo(x + ww, y + hh - cr); s.quadraticCurveTo(x + ww, y + hh, x + ww - cr, y + hh);
    s.lineTo(x + cr, y + hh); s.quadraticCurveTo(x, y + hh, x, y + hh - cr);
    s.lineTo(x, y + cr); s.quadraticCurveTo(x, y, x + cr, y);
    const g = new THREE.ExtrudeGeometry(s, { depth: Math.max(0.001, d - 2 * r), bevelEnabled: true, bevelThickness: r, bevelSize: r, bevelSegments: seg, curveSegments: 6 });
    g.center();
    return g;
  }

  function update(dt) {
    time.value += dt;
    for (const m of waterMats) m.uniforms.uTime.value = time.value;
  }

  // Sahne değişince eski su malzemelerini listeden çıkar.
  function forgetWater() { waterMats.length = 0; }

  return {
    time, makeRenderer, canvasTex, glow, sandTex, std, glass, caustics, sway,
    waterSurface, rectWater, circleWater, waterVolumeMaterial, bubbles, motes, lightShaft, lampGlow, blob, dust,
    food, pearl, trajectory, roundBox, update, forgetWater, rnd,
    get env() { return envTex; },
    get renderer() { return renderer; },
  };
})();
