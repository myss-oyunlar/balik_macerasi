'use strict';

// Bölümleri kurmak için yapı taşları: kaplar, akvaryumlar, oluklar, su birikintileri,
// akan sular, musluklar, ağaçlar ve dokular. Props.builder(stage) bir bölüme bağlı kurucu döner.
const Props = (() => {
  const rnd = Art.rnd;
  const texCache = {};
  const cached = (key, make) => texCache[key] || (texCache[key] = make());

  // ---------- dokular ----------
  const grassTex = () => cached('grass', () => Art.canvasTex(256, 256, (g, w, h) => {
    g.fillStyle = '#5f9e3f'; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 2600; i++) {
      const c = 70 + Math.random() * 70;
      g.strokeStyle = `rgba(${c * 0.6 | 0},${c + 60 | 0},${c * 0.4 | 0},0.7)`;
      const x = Math.random() * w, y = Math.random() * h;
      g.beginPath(); g.moveTo(x, y); g.lineTo(x + rnd(-2, 2), y - rnd(3, 7)); g.stroke();
    }
  }, { repeat: [24, 24] }));
  const brickTex = (col = '#b5563c') => cached('brick' + col, () => Art.canvasTex(256, 256, (g, w, h) => {
    g.fillStyle = '#d8cfc0'; g.fillRect(0, 0, w, h);
    const bh = 32, bw = 64;
    for (let r = 0; r < h / bh; r++) for (let c = -1; c < w / bw + 1; c++) {
      const x = c * bw + (r % 2) * bw / 2;
      const base = new THREE.Color(col).offsetHSL(rnd(-0.02, 0.02), 0, rnd(-0.08, 0.06));
      g.fillStyle = '#' + base.getHexString();
      g.fillRect(x + 2, r * bh + 2, bw - 4, bh - 4);
    }
  }, { repeat: [4, 4] }));
  const tileTex = (a = '#f4f1ea', b = '#d9e6ee', n = 4) => cached('tile' + a + b, () => Art.canvasTex(256, 256, (g, w, h) => {
    const s = w / n;
    for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { g.fillStyle = (x + y) % 2 ? a : b; g.fillRect(x * s, y * s, s, s); }
    g.strokeStyle = 'rgba(120,120,120,0.35)'; g.lineWidth = 3;
    for (let i = 0; i <= n; i++) { g.beginPath(); g.moveTo(i * s, 0); g.lineTo(i * s, h); g.moveTo(0, i * s); g.lineTo(w, i * s); g.stroke(); }
  }, { repeat: [8, 8] }));
  const plankTex = (col = '#b88a5a') => cached('plank' + col, () => Art.canvasTex(256, 256, (g, w, h) => {
    const rows = 6;
    for (let r = 0; r < rows; r++) {
      g.fillStyle = '#' + new THREE.Color(col).offsetHSL(0, 0, rnd(-0.06, 0.06)).getHexString();
      g.fillRect(0, r * h / rows, w, h / rows - 2);
      g.strokeStyle = 'rgba(60,35,15,0.25)';
      for (let i = 0; i < 4; i++) { const y = r * h / rows + 6 + i * 9; g.beginPath(); g.moveTo(0, y); g.bezierCurveTo(w * 0.3, y + 3, w * 0.7, y - 3, w, y); g.stroke(); }
    }
  }, { repeat: [4, 4] }));
  const roofTex = (col = '#a8452f') => cached('roof' + col, () => Art.canvasTex(256, 256, (g, w, h) => {
    g.fillStyle = '#5a2418'; g.fillRect(0, 0, w, h);
    const rh = 32, tw = 32;
    for (let r = 0; r < h / rh; r++) for (let c = -1; c < w / tw + 1; c++) {
      const x = c * tw + (r % 2) * tw / 2;
      g.fillStyle = '#' + new THREE.Color(col).offsetHSL(0, 0, rnd(-0.07, 0.05)).getHexString();
      g.beginPath(); g.moveTo(x + 1, r * rh); g.lineTo(x + tw - 1, r * rh); g.quadraticCurveTo(x + tw - 1, r * rh + rh, x + tw / 2, r * rh + rh); g.quadraticCurveTo(x + 1, r * rh + rh, x + 1, r * rh); g.fill();
    }
  }, { repeat: [6, 6] }));
  const stoneTex = () => cached('stone', () => Art.canvasTex(256, 256, (g, w, h) => {
    g.fillStyle = '#8c8a84'; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 60; i++) {
      g.fillStyle = '#' + new THREE.Color(0x9a978f).offsetHSL(0, 0, rnd(-0.12, 0.1)).getHexString();
      g.beginPath(); g.ellipse(rnd(0, w), rnd(0, h), rnd(14, 30), rnd(10, 22), rnd(0, 3), 0, 7); g.fill();
    }
  }, { repeat: [3, 3] }));

  // Akan su (musluk, hortum, çeşme): kayan şeritler.
  function streamMat() {
    return new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, side: THREE.DoubleSide,
      uniforms: { uTime: Art.time },
      vertexShader: `varying vec2 vUv; varying vec3 vN; varying vec3 vV;
        void main() { vUv = uv; vec4 wp = modelMatrix * vec4(position, 1.0); vN = normalize(mat3(modelMatrix) * normal); vV = normalize(cameraPosition - wp.xyz); gl_Position = projectionMatrix * viewMatrix * wp; }`,
      fragmentShader: `uniform float uTime; varying vec2 vUv; varying vec3 vN; varying vec3 vV;
        void main() {
          float s = sin(vUv.y * 40.0 + uTime * 14.0 + sin(vUv.x * 25.0) * 2.0) * 0.5 + 0.5;
          float s2 = sin(vUv.y * 13.0 + uTime * 9.0 + vUv.x * 50.0) * 0.5 + 0.5;
          float edge = 1.0 - abs(dot(normalize(vN), normalize(vV)));
          vec3 c = mix(vec3(0.55, 0.85, 0.98), vec3(1.0), s * s2);
          gl_FragColor = vec4(c, 0.35 + 0.4 * s * s2 + edge * 0.3);
          #include <colorspace_fragment>
        }`,
    });
  }

  function builder(st) {
    const scene = st.scene, W = st.world;
    const B = {};

    B.add = (geo, mat, x, y, z, o = {}) => {
      const m = new THREE.Mesh(geo, mat);
      m.position.set(x, y, z);
      if (o.rx) m.rotation.x = o.rx;
      if (o.ry) m.rotation.y = o.ry;
      if (o.rz) m.rotation.z = o.rz;
      m.castShadow = o.cast !== false;
      m.receiveShadow = true;
      (o.parent || scene).add(m);
      return m;
    };
    B.box = (x0, y0, z0, x1, y1, z1, mat, solid = true, o = {}) => {
      const m = B.add(new THREE.BoxGeometry(Math.abs(x1 - x0), Math.abs(y1 - y0), Math.abs(z1 - z0)), mat, (x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2, o);
      m.userData.solid = solid ? W.addBox(x0, y0, z0, x1, y1, z1) : null;
      return m;
    };
    B.cyl = (x, z, r, y0, y1, mat, solid = true, o = {}) => {
      const m = B.add(new THREE.CylinderGeometry(o.rTop || r, r, y1 - y0, o.seg || 24), mat, x, (y0 + y1) / 2, z, o);
      if (solid) W.addCyl(x, z, Math.max(r, o.rTop || 0), y0, y1);
      return m;
    };

    // Yuvarlak kap (kâse, kova, kavanoz, kuş banyosu). level: suyun yüksekliği (tabandan).
    B.bowl = ({ x, z, y = 0, r, h, level, mat, glass = false, name = 'kap', wall = 0.25, flare = 0.15, rim = true, opacity = 0.5 }) => {
      const m = glass ? Art.glass(0xd8fff2, 0.18) : (mat || Art.std(0x3d8fd1, { rough: 0.35 }));
      const side = B.add(new THREE.CylinderGeometry(r + wall + flare, r + wall, h, 36, 1, true), m, x, y + h / 2, z, { cast: !glass });
      side.material.side = THREE.DoubleSide;
      B.add(new THREE.CylinderGeometry(r + wall, r + wall, 0.15, 36), m, x, y + 0.075, z, { cast: !glass });
      if (rim) B.add(new THREE.TorusGeometry(r + wall + flare, wall * 0.5, 8, 40), m, x, y + h, z, { rx: Math.PI / 2, cast: !glass });
      const y0 = y + 0.15, y1 = y + level;
      const surf = Art.circleWater(r + flare * (level / h), { opacity });
      surf.position.set(x, y1, z);
      scene.add(surf);
      const w = W.addWaterCyl(x, z, r, y0, y1, { name });
      w.surface = surf;
      if (glass) {
        const vol = B.add(new THREE.CylinderGeometry(r, r, y1 - y0, 32), Art.waterVolumeMaterial(0x5ccbe0, 0.16), x, (y0 + y1) / 2, z, { cast: false });
        vol.renderOrder = 1; vol.userData.h = y1 - y0;
        w.vol = vol;
      }
      W.addTube(x, z, r, r + wall + flare * 0.5, y, y + h);
      W.addCyl(x, z, r + wall, y - 0.05, y0);
      return w;
    };

    // Camdan akvaryum: çakıl, bitki ve kostik ışıklarla.
    B.tank = ({ x0, z0, x1, z1, y, h, level, name = 'akvaryum', gravel = true, plants = true, frame = 0x1d1f22 }) => {
      const glass = Art.glass(0xe8fbff, 0.12);
      const t = 0.2, top = y + h;
      for (const [a, b, c, d] of [[x0 - t, z1, x1 + t, z1 + t], [x0 - t, z0 - t, x1 + t, z0], [x0 - t, z0, x0, z1], [x1, z0, x1 + t, z1]]) B.box(a, y, b, c, top, d, glass, true, { cast: false });
      const fr = Art.std(frame, { rough: 0.4 });
      B.box(x0 - 0.35, y - 0.4, z0 - 0.35, x1 + 0.35, y, z1 + 0.35, fr);
      const y0 = y + (gravel ? 0.5 : 0.05), y1 = y + level;
      const caustic = { box: [x0, z0, x1, z1], top: y1, scale: 0.9, strength: 1.3 };
      if (gravel) {
        const geo = new THREE.DodecahedronGeometry(0.22, 0);
        const n = Math.round((x1 - x0) * (z1 - z0) * 9);
        const inst = new THREE.InstancedMesh(geo, Art.caustics(new THREE.MeshStandardMaterial({ roughness: 0.6 }), caustic), n);
        const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), col = new THREE.Color();
        const PC = [0xf2e2c4, 0xd98c5f, 0x6fa8dc, 0xffffff, 0xc9a0dc, 0x8fcf8f];
        for (let i = 0; i < n; i++) {
          q.setFromEuler(new THREE.Euler(rnd(0, 6), rnd(0, 6), rnd(0, 6)));
          const s = rnd(0.6, 1.3);
          m4.compose(new V3(rnd(x0 + 0.2, x1 - 0.2), y + 0.3 + rnd(0, 0.2), rnd(z0 + 0.2, z1 - 0.2)), q, new V3(s, s * 0.7, s));
          inst.setMatrixAt(i, m4); inst.setColorAt(i, col.set(PC[i % PC.length]));
        }
        inst.receiveShadow = true;
        scene.add(inst);
        W.addBox(x0, y, z0, x1, y0, z1);
      }
      if (plants) {
        const pl = Reef.seagrass(Math.round((x1 - x0) * 3), [[x0 + 0.8, z0 + 0.6, 0.6], [x1 - 0.8, z0 + 0.6, 0.6]], 0x4caf50);
        pl.position.y = y0 - 0.05;
        pl.scale.y = Math.min(1.2, (level - 0.6) / 2.6);
        scene.add(pl);
      }
      const vol = B.add(new THREE.BoxGeometry(x1 - x0, y1 - y0, z1 - z0), Art.waterVolumeMaterial(0x46b8dc, 0.18), (x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2, { cast: false });
      vol.renderOrder = 1; vol.userData.h = y1 - y0;
      const surf = Art.rectWater(x1 - x0, z1 - z0, { opacity: 0.45 });
      surf.position.set((x0 + x1) / 2, y1, (z0 + z1) / 2);
      scene.add(surf);
      const bub = Art.bubbles([{ x: x0 + 0.6, y: y0, z: z1 - 0.6, top: y1, spread: 0.2 }], 25, 0.18);
      scene.add(bub); st.updates.push(bub.userData.update);
      const w = W.addWaterBox(x0, z0, x1, z1, y0, y1, { name });
      w.surface = surf; w.vol = vol; w.top = top;
      return w;
    };

    // Opak duvarlı dikdörtgen su (oluk, yalak, lavabo, havuz).
    B.trough = ({ x0, z0, x1, z1, y, h, level, mat, name = 'oluk', wall = 0.25, flow = null, opacity = 0.6, deep = 0x1d6e88 }) => {
      const m = mat || Art.std(0x9aa3aa, { metal: 0.4, rough: 0.4 });
      B.box(x0 - wall, y - wall, z0 - wall, x1 + wall, y, z1 + wall, m);
      B.box(x0 - wall, y, z0 - wall, x1 + wall, y + h, z0, m);
      B.box(x0 - wall, y, z1, x1 + wall, y + h, z1 + wall, m);
      B.box(x0 - wall, y, z0, x0, y + h, z1, m);
      B.box(x1, y, z0, x1 + wall, y + h, z1, m);
      const y1 = y + level;
      const surf = Art.rectWater(x1 - x0, z1 - z0, { opacity, deep });
      surf.position.set((x0 + x1) / 2, y1, (z0 + z1) / 2);
      scene.add(surf);
      const w = W.addWaterBox(x0, z0, x1, z1, y, y1, { name, flow });
      w.surface = surf;
      return w;
    };

    B.puddle = (x, z, r, y = 0) => {
      const g = new THREE.CircleGeometry(r, 40);
      const p = g.attributes.position;
      for (let i = 1; i < p.count; i++) {
        const a = Math.atan2(p.getY(i), p.getX(i));
        const k = 1 + Math.sin(a * 3 + x) * 0.12 + Math.sin(a * 5 + z) * 0.06;
        p.setXY(i, p.getX(i) * k, p.getY(i) * k);
      }
      g.rotateX(-Math.PI / 2);
      const s = Art.waterSurface(g, { opacity: 0.65, deep: 0x4a6a7a, shallow: 0x9fc4d0, waveScale: 0.4 });
      s.position.set(x, y + 0.08, z);
      scene.add(s);
      return W.addWaterCyl(x, z, r, y - 0.2, y + 0.55, { name: 'birikinti' });
    };

    // İçinde yukarı yüzülebilen dik su sütunu; tepesinden çıkınca "boost" yönünde fırlatır.
    B.stream = ({ x, z, r = 0.55, y0, y1, boost, visual = true, name = 'şelale' }) => {
      if (visual) {
        const m = B.add(new THREE.CylinderGeometry(r * 0.75, r, y1 - y0, 14, 1, true), streamMat(), x, (y0 + y1) / 2, z, { cast: false });
        m.renderOrder = 4;
      }
      return W.addWaterCyl(x, z, r, y0, y1, { name, open: true, flow: new V3(0, -3, 0), exitBoost: boost, noLeap: true });
    };

    // Kavisli su yayı görüntüsü (hortum fışkırması).
    B.arc = (a, b, lift, r = 0.25) => {
      const pts = [];
      for (let i = 0; i <= 24; i++) {
        const t = i / 24;
        pts.push(new V3(a.x + (b.x - a.x) * t, a.y + (b.y - a.y) * t + Math.sin(t * Math.PI) * lift, a.z + (b.z - a.z) * t));
      }
      const m = B.add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 48, r, 10), streamMat(), 0, 0, 0, { cast: false });
      m.renderOrder = 4;
      return m;
    };

    // Musluk: Zıpır açınca aşağıya su akar (görüntü) ve onTurn çalışır.
    B.tap = ({ x, y, z, ry = 0, fall = 3, label = L('Musluğu aç', 'Turn on the tap'), onTurn }) => {
      const g = new THREE.Group();
      g.position.set(x, y, z); g.rotation.y = ry;
      scene.add(g);
      const chrome = Art.std(0xdfe5ea, { metal: 0.9, rough: 0.15 });
      B.add(new THREE.CylinderGeometry(0.18, 0.18, 1.6, 12), chrome, 0, 0.8, 0, { parent: g });
      const spout = B.add(new THREE.CylinderGeometry(0.14, 0.14, 1.3, 12), chrome, 0, 1.55, 0.55, { parent: g, rx: Math.PI / 2 });
      B.add(new THREE.CylinderGeometry(0.16, 0.12, 0.3, 12), chrome, 0, 1.4, 1.15, { parent: g });
      const handle = new THREE.Group();
      handle.position.set(0, 1.75, 0);
      g.add(handle);
      B.add(new THREE.BoxGeometry(1.0, 0.12, 0.18), Art.std(0xd33, { rough: 0.4 }), 0, 0.1, 0, { parent: handle });
      const water = B.add(new THREE.CylinderGeometry(0.1, 0.14, fall, 10, 1, true), streamMat(), 0, 1.25 - fall / 2, 1.15, { parent: g, cast: false });
      water.visible = false; water.renderOrder = 4;
      st.addUse(x, y + 0.5, z, label, (a) => {
        handle.rotation.y = Math.PI / 2;
        water.visible = true;
        Sound.play('tap');
        if (onTurn) onTurn(a);
      }, { r: 2.6 });
      // suyun düştüğü nokta (ağzın altı)
      return { group: g, water, spout, mouth: new V3(x + Math.sin(ry) * 1.15, y + 1.25, z + Math.cos(ry) * 1.15) };
    };

    // Kol: Zıpır çekince onPull çalışır.
    B.lever = ({ x, y, z, ry = 0, label = L('Kolu çek', 'Pull the lever'), onPull }) => {
      const g = new THREE.Group();
      g.position.set(x, y, z); g.rotation.y = ry;
      scene.add(g);
      B.add(new THREE.BoxGeometry(1.2, 0.4, 0.8), Art.std(0x4a4f57, { metal: 0.5 }), 0, 0.2, 0, { parent: g });
      const arm = new THREE.Group();
      arm.position.y = 0.35; arm.rotation.z = 0.6;
      g.add(arm);
      B.add(new THREE.CylinderGeometry(0.08, 0.08, 1.6, 8), Art.std(0xc0c0c0, { metal: 0.8, rough: 0.3 }), 0, 0.8, 0, { parent: arm });
      B.add(new THREE.SphereGeometry(0.22, 12, 10), Art.std(0xe53935), 0, 1.6, 0, { parent: arm });
      st.addUse(x, y + 0.4, z, label, (a) => { arm.rotation.z = -0.6; if (onPull) onPull(a); }, { r: 2.2 });
      return g;
    };

    // ---------- dekor ----------
    B.tree = (x, z, s = 1, y = 0) => {
      const g = new THREE.Group();
      g.position.set(x, y, z); g.scale.setScalar(s);
      scene.add(g);
      B.add(new THREE.CylinderGeometry(0.6, 0.9, 9, 10), Art.std(0x6b4a2f, { rough: 0.9 }), 0, 4.5, 0, { parent: g });
      const leaf = Art.std(new THREE.Color(0x4f8a46).offsetHSL(rnd(-0.03, 0.03), 0, rnd(-0.05, 0.05)), { flat: true, rough: 0.8 });
      for (let i = 0; i < 7; i++) B.add(new THREE.IcosahedronGeometry(rnd(2.4, 3.6), 1), leaf, rnd(-2.5, 2.5), rnd(9, 13), rnd(-2.5, 2.5), { parent: g });
      W.addCyl(x, z, 0.9 * s, y, y + 9 * s);
      return g;
    };
    B.bush = (x, z, s = 1, y = 0, col = 0x3f7f3a) => {
      const m = Art.std(col, { flat: true, rough: 0.85 });
      for (let i = 0; i < 4; i++) B.add(new THREE.IcosahedronGeometry(rnd(0.9, 1.4) * s, 1), m, x + rnd(-1, 1) * s, y + rnd(0.6, 1.2) * s, z + rnd(-1, 1) * s);
      W.addCyl(x, z, 1.4 * s, y, y + 1.8 * s);
    };
    B.flowers = (x, z, n = 8, rad = 2, y = 0) => {
      const cols = [0xff6f91, 0xffd166, 0xffffff, 0xb57cff, 0xff8a3d];
      for (let i = 0; i < n; i++) {
        const a = rnd(0, 6.28), d = rnd(0, rad), h = rnd(0.6, 1.4);
        const px = x + Math.cos(a) * d, pz = z + Math.sin(a) * d;
        B.add(new THREE.CylinderGeometry(0.04, 0.04, h, 5), Art.std(0x3f8a3a), px, y + h / 2, pz, { cast: false });
        B.add(new THREE.SphereGeometry(0.22, 8, 6), Art.std(cols[i % cols.length], { rough: 0.6 }), px, y + h, pz, { cast: false });
      }
    };
    B.fence = (x0, z0, x1, z1, h = 4, col = 0xf2efe6) => {
      const m = Art.std(col, { rough: 0.7 });
      const len = Math.hypot(x1 - x0, z1 - z0), n = Math.ceil(len / 1.2);
      const ang = Math.atan2(z1 - z0, x1 - x0);
      for (let i = 0; i <= n; i++) {
        const t = i / n;
        const p = B.add(new THREE.BoxGeometry(0.8, h, 0.18), m, x0 + (x1 - x0) * t, h / 2, z0 + (z1 - z0) * t, { ry: -ang });
        void p;
      }
      for (const yy of [h * 0.3, h * 0.75]) B.add(new THREE.BoxGeometry(len, 0.3, 0.12), m, (x0 + x1) / 2, yy, (z0 + z1) / 2, { ry: -ang });
      // çit katı: ince bir kutu (eğikse yaklaşık)
      const cx = (x0 + x1) / 2, cz = (z0 + z1) / 2;
      if (Math.abs(x1 - x0) > Math.abs(z1 - z0)) W.addBox(Math.min(x0, x1), 0, cz - 0.2, Math.max(x0, x1), h, cz + 0.2);
      else W.addBox(cx - 0.2, 0, Math.min(z0, z1), cx + 0.2, h, Math.max(z0, z1));
    };

    // Yağmur: düşen ince çizgiler.
    // Duman ya da buhar: yükselip büyüyen, sönen yumaklar (baca, tencere).
    B.smoke = (x, y, z, { color = 0xcfd2d6, n = 6, rise = 6, grow = 2, drift = 1.5, period = 3, opacity = 0.45 } = {}) => {
      const puffs = [];
      for (let k = 0; k < n; k++) {
        const m = new THREE.Mesh(new THREE.SphereGeometry(0.6, 10, 8), new THREE.MeshStandardMaterial({ color, transparent: true, opacity, depthWrite: false, roughness: 1 }));
        scene.add(m);
        puffs.push({ m, t: k / n * period + rnd(0, 0.3) });
      }
      st.updates.push((dt) => {
        for (const p of puffs) {
          p.t = (p.t + dt) % period;
          const k = p.t / period;
          p.m.position.set(x + Math.sin(p.t * 2) * 0.3 + k * drift, y + k * rise, z);
          p.m.scale.setScalar(0.6 + k * grow);
          p.m.material.opacity = opacity * (1 - k);
        }
      });
    };

    // speed: düşüş hızı, len: damla boyu, sway: yana salınma (kar için yavaş, kısa ve salınan).
    B.rain = ({ x0, x1, z0, z1, y0, y1, n = 1200, color = 0xcfe0f0, opacity = 0.4, speed = 40, len = 1.2, sway = 0 }) => {
      const pos = new Float32Array(n * 6), seeds = [];
      for (let i = 0; i < n; i++) seeds.push([rnd(x0, x1), rnd(y0, y1), rnd(z0, z1)]);
      const geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
      const lines = new THREE.LineSegments(geo, new THREE.LineBasicMaterial({ color, transparent: true, opacity }));
      lines.frustumCulled = false;
      scene.add(lines);
      st.updates.push((dt) => {
        for (let i = 0; i < n; i++) {
          const s = seeds[i];
          s[1] -= speed * dt;
          if (s[1] < y0) s[1] += y1 - y0;
          const sx = sway ? s[0] + Math.sin(s[1] * 0.7 + i) * sway : s[0];
          pos.set([sx, s[1], s[2], sx - len * 0.1, s[1] - len, s[2]], i * 6);
        }
        geo.attributes.position.needsUpdate = true;
      });
      return lines;
    };

    // Uzaktaki şehir: pencereleri yanan binalar.
    B.city = ({ cx = 0, cz = 0, r0 = 90, r1 = 160, n = 40, night = true }) => {
      const winTex = Art.canvasTex(64, 128, (g, w, h) => {
        g.fillStyle = night ? '#1c2233' : '#c9cfd6'; g.fillRect(0, 0, w, h);
        for (let y = 0; y < 8; y++) for (let x = 0; x < 4; x++) {
          g.fillStyle = Math.random() < (night ? 0.45 : 0.1) ? '#ffd98a' : (night ? '#2a3348' : '#8aa6c0');
          g.fillRect(4 + x * 15, 4 + y * 15, 9, 10);
        }
      });
      winTex.wrapS = winTex.wrapT = THREE.RepeatWrapping;
      for (let i = 0; i < n; i++) {
        const a = rnd(0, Math.PI * 2), d = rnd(r0, r1), w = rnd(10, 22), h = rnd(25, 80);
        const t = winTex.clone(); t.repeat.set(Math.round(w / 8), Math.round(h / 10)); t.needsUpdate = true;
        const m = B.add(new THREE.BoxGeometry(w, h, w), new THREE.MeshStandardMaterial({ color: 0xffffff, map: t, emissive: night ? 0xffffff : 0x000000, emissiveMap: night ? t : null, emissiveIntensity: night ? 0.6 : 0, roughness: 0.9 }), cx + Math.cos(a) * d, h / 2 - 40, cz + Math.sin(a) * d, { cast: false });
        m.receiveShadow = false;
      }
    };

    // Gökyüzü kubbesi: üstten alta renk geçişi.
    B.sky = (top = '#6fb7ec', bottom = '#dff1ff', r = 400) => {
      const tex = Art.canvasTex(8, 256, (g, w, h) => {
        const gr = g.createLinearGradient(0, 0, 0, h);
        gr.addColorStop(0, top); gr.addColorStop(0.55, bottom); gr.addColorStop(1, bottom);
        g.fillStyle = gr; g.fillRect(0, 0, w, h);
      });
      const m = new THREE.Mesh(new THREE.SphereGeometry(r, 32, 16), new THREE.MeshBasicMaterial({ map: tex, side: THREE.BackSide, fog: false, depthWrite: false }));
      m.renderOrder = -1;
      scene.add(m);
      return m;
    };

    // Gün ışığı: yarım küre ışık ve gölgeli güneş.
    B.sun = ({ color = 0xfff2d6, intensity = 2.6, pos = [40, 60, 25], area = 60, hemi = [0xcfe8ff, 0x6a5a40, 1.4] } = {}) => {
      scene.add(new THREE.HemisphereLight(hemi[0], hemi[1], hemi[2]));
      const s = new THREE.DirectionalLight(color, intensity);
      s.position.set(...pos);
      s.castShadow = true;
      s.shadow.mapSize.set(2048, 2048);
      const c = s.shadow.camera;
      c.left = -area; c.right = area; c.top = area; c.bottom = -area; c.near = 1; c.far = 260;
      s.shadow.bias = -0.0004; s.shadow.normalBias = 0.05;
      scene.add(s, s.target);
      return s;
    };

    return B;
  }

  return { builder, grassTex, brickTex, tileTex, plankTex, roofTex, stoneTex, streamMat };
})();
