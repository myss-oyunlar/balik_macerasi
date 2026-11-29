'use strict';

// Mercan resifi: başlık ekranının arka planı, açılış hikâyesi ve (ileride) deniz bölümü.
const Reef = (() => {
  const rnd = Art.rnd;

  // Kayalar: gürültüyle bozulmuş çokyüzlüler.
  function rockGeo(r, detail = 2) {
    const g = new THREE.IcosahedronGeometry(r, detail);
    const p = g.attributes.position;
    const seed = Math.random() * 10;
    for (let i = 0; i < p.count; i++) {
      const v = new THREE.Vector3().fromBufferAttribute(p, i);
      const n = 1 + 0.18 * Math.sin(v.x * 2.1 + seed) * Math.cos(v.z * 1.7 + seed) + 0.1 * Math.sin(v.y * 3.3 + seed * 2);
      v.multiplyScalar(n);
      v.y *= 0.65;
      p.setXYZ(i, v.x, v.y, v.z);
    }
    g.computeVertexNormals();
    return g;
  }

  // Dallı mercan: üst üste eklenen, gittikçe incelen dallar.
  function branchCoral(color, size = 1) {
    const g = new THREE.Group();
    const mat = Art.caustics(Art.std(color, { rough: 0.8 }), { top: 12 });
    const tipMat = Art.std(new THREE.Color(color).offsetHSL(0, 0.1, 0.25), { rough: 0.6, emissive: color, ei: 0.15 });
    function branch(parent, len, rad, depth) {
      const geo = new THREE.CylinderGeometry(rad * 0.7, rad, len, 7);
      geo.translate(0, len / 2, 0);
      const m = new THREE.Mesh(geo, mat);
      parent.add(m);
      if (depth === 0) {
        const tip = new THREE.Mesh(new THREE.SphereGeometry(rad * 0.85, 8, 6), tipMat);
        tip.position.y = len;
        m.add(tip);
        return;
      }
      const n = 2 + (Math.random() < 0.5 ? 1 : 0);
      for (let i = 0; i < n; i++) {
        const c = new THREE.Group();
        c.position.y = len * rnd(0.75, 1);
        c.rotation.set(rnd(0.3, 0.75), (i / n) * Math.PI * 2 + rnd(-0.4, 0.4), 0, 'YXZ');
        m.add(c);
        branch(c, len * rnd(0.6, 0.8), rad * 0.7, depth - 1);
      }
    }
    branch(g, 0.9 * size, 0.13 * size, 3);
    g.traverse((o) => { if (o.isMesh) { o.castShadow = true; } });
    return g;
  }

  // Beyin mercanı: kıvrımlı doku ve tümsekli küre.
  let brainTex = null;
  function brainCoral(color, r = 1) {
    if (!brainTex) brainTex = Art.canvasTex(256, 256, (g, w, h) => {
      g.fillStyle = '#888'; g.fillRect(0, 0, w, h);
      g.strokeStyle = '#fff'; g.lineWidth = 5; g.lineCap = 'round';
      for (let i = 0; i < 60; i++) {
        let x = Math.random() * w, y = Math.random() * h, a = Math.random() * 6;
        g.beginPath(); g.moveTo(x, y);
        for (let j = 0; j < 30; j++) { a += rnd(-0.6, 0.6); x += Math.cos(a) * 5; y += Math.sin(a) * 5; g.lineTo(x, y); }
        g.stroke();
      }
    }, { srgb: false });
    const geo = new THREE.SphereGeometry(r, 40, 24, 0, Math.PI * 2, 0, Math.PI * 0.55);
    const mat = Art.caustics(new THREE.MeshStandardMaterial({ color, roughness: 0.9, bumpMap: brainTex, bumpScale: 3, envMap: Art.env, envMapIntensity: 0.3 }), { top: 12 });
    const m = new THREE.Mesh(geo, mat);
    m.scale.y = 0.7;
    m.castShadow = true;
    return m;
  }

  // Yelpaze mercanı: ağ gibi dallanan düz bir yaprak.
  function fanCoral(color, size = 2) {
    const tex = Art.canvasTex(256, 256, (g, w, h) => {
      g.clearRect(0, 0, w, h);
      g.strokeStyle = '#fff'; g.lineCap = 'round';
      function br(x, y, a, len, wd, d) {
        const x2 = x + Math.cos(a) * len, y2 = y + Math.sin(a) * len;
        g.lineWidth = wd; g.beginPath(); g.moveTo(x, y); g.lineTo(x2, y2); g.stroke();
        if (d > 0) { br(x2, y2, a - rnd(0.2, 0.5), len * 0.8, wd * 0.75, d - 1); br(x2, y2, a + rnd(0.2, 0.5), len * 0.8, wd * 0.75, d - 1); }
      }
      br(w / 2, h, -Math.PI / 2, 50, 9, 6);
    });
    const mat = Art.sway(new THREE.MeshStandardMaterial({ color, map: tex, transparent: true, alphaTest: 0.3, side: THREE.DoubleSide, roughness: 0.8 }), { amp: 0.12, freq: 0.9, height: size });
    const geo = new THREE.PlaneGeometry(size, size, 6, 6);
    geo.translate(0, size / 2, 0);
    return new THREE.Mesh(geo, mat);
  }

  // Deniz şakayığı: Memo'nun evi. Sallanan dokunaçlar.
  function anemone(r = 1.2) {
    const g = new THREE.Group();
    const base = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.75, r * 0.9, 0.5, 20), Art.std(0x9a4f7a, { rough: 0.7 }));
    base.position.y = 0.25;
    g.add(base);
    const tGeo = new THREE.CapsuleGeometry(0.07, 0.9, 4, 8);
    tGeo.translate(0, 0.5, 0);
    const mat = Art.sway(new THREE.MeshStandardMaterial({ color: 0xc58ad8, roughness: 0.5, emissive: 0x6a2a8a, emissiveIntensity: 0.25 }), { amp: 0.35, freq: 1.6, height: 1.1 });
    const n = 90;
    const inst = new THREE.InstancedMesh(tGeo, mat, n);
    const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler();
    for (let i = 0; i < n; i++) {
      const a = Math.random() * Math.PI * 2, d = Math.sqrt(Math.random()) * r * 0.7;
      e.set(Math.sin(a) * d * 0.5, 0, -Math.cos(a) * d * 0.5);
      q.setFromEuler(e);
      m4.compose(new THREE.Vector3(Math.cos(a) * d, 0.45, Math.sin(a) * d), q, new THREE.Vector3(1, rnd(0.8, 1.3), 1));
      inst.setMatrixAt(i, m4);
    }
    g.add(inst);
    return g;
  }

  // Deniz çayırı: ince, uzun, sallanan şeritler.
  function seagrass(count, area, color = 0x3f9a4a) {
    const geo = new THREE.PlaneGeometry(0.18, 2.4, 1, 8);
    geo.translate(0, 1.2, 0);
    const mat = Art.sway(new THREE.MeshStandardMaterial({ color, side: THREE.DoubleSide, roughness: 0.7 }), { amp: 0.55, freq: 1.1, height: 2.4 });
    const inst = new THREE.InstancedMesh(geo, mat, count);
    const m4 = new THREE.Matrix4(), q = new THREE.Quaternion();
    for (let i = 0; i < count; i++) {
      const [cx, cz, r] = area[(Math.random() * area.length) | 0];
      const a = Math.random() * Math.PI * 2, d = Math.sqrt(Math.random()) * r;
      q.setFromEuler(new THREE.Euler(rnd(-0.15, 0.15), Math.random() * Math.PI, 0));
      m4.compose(new THREE.Vector3(cx + Math.cos(a) * d, 0, cz + Math.sin(a) * d), q, new THREE.Vector3(1, rnd(0.5, 1.4), 1));
      inst.setMatrixAt(i, m4);
    }
    return inst;
  }

  // Uzakta dolaşan küçük balık sürüsü.
  function school(count, center, radius, color) {
    const geo = new THREE.ConeGeometry(0.12, 0.5, 6);
    geo.rotateX(Math.PI / 2);
    const mat = Art.std(color, { rough: 0.35, metal: 0.4 });
    const inst = new THREE.InstancedMesh(geo, mat, count);
    const seeds = [];
    for (let i = 0; i < count; i++) seeds.push({ a: rnd(0, 6.28), r: radius * rnd(0.7, 1.2), y: rnd(-1.5, 1.5), s: rnd(0.25, 0.35) });
    const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), p = new THREE.Vector3(), one = new THREE.Vector3(1, 1, 1);
    inst.userData.update = (dt) => {
      const t = Art.time.value;
      for (let i = 0; i < count; i++) {
        const s = seeds[i];
        s.a += s.s * dt;
        p.set(center.x + Math.cos(s.a) * s.r, center.y + s.y + Math.sin(t + i) * 0.3, center.z + Math.sin(s.a) * s.r);
        q.setFromEuler(new THREE.Euler(0, -s.a, 0));
        m4.compose(p, q, one);
        inst.setMatrixAt(i, m4);
      }
      inst.instanceMatrix.needsUpdate = true;
    };
    return inst;
  }

  // Kumun (x, z)'deki yüksekliği: ortada tepecikler, kenarlara doğru yükselen bir çanak.
  // Kum bununla çizilir; denizde balıklar da bunun üstünde tutulur.
  function sandHeight(x, z) {
    const far = Math.min(1, Math.hypot(x, z) / 40);
    return Math.sin(x * 0.18) * Math.cos(z * 0.15) * 0.5 + Math.sin(x * 0.05 + z * 0.07) * 1.2 + far * far * 6;
  }

  function build(scene, { surfaceY = 12 } = {}) {
    const updates = [];
    const fogColor = new THREE.Color(0x0f6c8a);
    scene.background = fogColor;
    scene.fog = new THREE.FogExp2(fogColor, 0.032);

    scene.add(new THREE.HemisphereLight(0x9fe6ff, 0x5a4a30, 1.5));
    const sun = new THREE.DirectionalLight(0xfff2d6, 2.6);
    sun.position.set(8, 30, 6);
    sun.castShadow = true;
    sun.shadow.mapSize.set(1024, 1024);
    const sc = sun.shadow.camera;
    sc.left = -22; sc.right = 22; sc.top = 22; sc.bottom = -22; sc.near = 1; sc.far = 60;
    sun.shadow.bias = -0.0005;
    scene.add(sun, sun.target);

    // kum tabanı: hafif tepecikli
    const sandGeo = new THREE.PlaneGeometry(160, 160, 120, 120);
    sandGeo.rotateX(-Math.PI / 2);
    const sp = sandGeo.attributes.position;
    for (let i = 0; i < sp.count; i++) sp.setY(i, sandHeight(sp.getX(i), sp.getZ(i)));
    sandGeo.computeVertexNormals();
    const sand = new THREE.Mesh(sandGeo, Art.caustics(Art.std(0xffffff, { map: Art.sandTex(), rough: 0.95 }), { top: surfaceY, strength: 1.3 }));
    sand.receiveShadow = true;
    scene.add(sand);

    // kayalar
    const rockMat = Art.caustics(Art.std(0x7d6f80, { rough: 0.9, flat: true }), { top: surfaceY });
    const rocks = [[-6, -4, 2.6], [7, -6, 3.2], [-12, 3, 2], [4, 5, 1.6], [13, 2, 2.4], [-3, -11, 3.5], [10, -14, 4], [-15, -10, 3]];
    for (const [x, z, r] of rocks) {
      const m = new THREE.Mesh(rockGeo(r), rockMat);
      m.position.set(x, r * 0.2, z);
      m.rotation.y = rnd(0, 6);
      m.castShadow = m.receiveShadow = true;
      scene.add(m);
    }

    // mercanlar
    const COLORS = [0xff6f91, 0xb57cff, 0xff9f45, 0xffd166, 0x4fd1c5, 0xff5e78];
    const pick = () => COLORS[(Math.random() * COLORS.length) | 0];
    const spots = [[-6, -4, 2.6], [7, -6, 3.2], [-12, 3, 2], [4, 5, 1.6], [13, 2, 2.4], [-3, -11, 3.5], [10, -14, 4], [-15, -10, 3]];
    const corals = [];   // uzun mercanlar (dallı ve yelpaze): yakın çekimde görüşü kapatabilirler
    for (const [x, z, r] of spots) {
      for (let i = 0; i < 3; i++) {
        const c = branchCoral(pick(), rnd(0.8, 1.4));
        const a = rnd(0, 6.28);
        c.position.set(x + Math.cos(a) * r * 0.4, r * 0.55, z + Math.sin(a) * r * 0.4);
        c.rotation.y = rnd(0, 6);
        scene.add(c);
        corals.push(c);
      }
      const b = brainCoral(pick(), rnd(0.7, 1.2));
      b.position.set(x + rnd(-1, 1) * r, 0.1, z + r * 0.9);
      scene.add(b);
      const f = fanCoral(pick(), rnd(1.8, 3));
      f.position.set(x - r * 0.5, r * 0.4, z - r * 0.5);
      f.rotation.y = rnd(0, 6);
      scene.add(f);
      corals.push(f);
    }
    for (let i = 0; i < 18; i++) {
      const b = brainCoral(pick(), rnd(0.4, 0.9));
      b.position.set(rnd(-22, 22), 0, rnd(-22, 10));
      scene.add(b);
    }

    const home = anemone(1.4);
    home.position.set(0, 0.3, -1.5);
    scene.add(home);

    scene.add(seagrass(500, [[-9, 6, 5], [9, 7, 4], [0, -8, 6], [-18, -2, 4], [17, -6, 5]]));

    // su yüzeyi (alttan görünür) ve ışık hüzmeleri
    const surface = Art.rectWater(220, 220, { deep: 0x1a8fb0, shallow: 0x6fd8ee, sky: 0xd8f6ff, waveScale: 2.2 });
    surface.position.y = surfaceY;
    scene.add(surface);
    for (let i = 0; i < 9; i++) {
      const s = Art.lightShaft(rnd(1, 2.4), rnd(2.5, 4.5), surfaceY + 2, { strength: rnd(0.1, 0.2) });
      s.position.set(rnd(-16, 16), surfaceY, rnd(-16, 6));
      s.rotation.z = 0.18; s.rotation.x = 0.1;
      scene.add(s);
    }

    const bub = Art.bubbles([{ x: -6, y: 1, z: -4, top: surfaceY, spread: 1 }, { x: 7, y: 1.5, z: -6, top: surfaceY, spread: 1 }, { x: 0, y: 0.5, z: -1.5, top: surfaceY, spread: 1 }], 140, 0.22);
    scene.add(bub); updates.push(bub.userData.update);
    const mo = Art.motes([-25, 0, -25, 25, surfaceY, 25], 500);
    scene.add(mo); updates.push(mo.userData.update);
    const sch = school(36, new THREE.Vector3(0, 6, -14), 12, 0x8fb7d9);
    scene.add(sch); updates.push(sch.userData.update);
    const sch2 = school(24, new THREE.Vector3(10, 4, 4), 7, 0xffd166);
    scene.add(sch2); updates.push(sch2.userData.update);

    return {
      surfaceY, sun, home, rocks, corals,
      update(dt) { for (const u of updates) u(dt); },
    };
  }

  return { build, sandHeight, rockGeo, branchCoral, brainCoral, fanCoral, anemone, seagrass };
})();
