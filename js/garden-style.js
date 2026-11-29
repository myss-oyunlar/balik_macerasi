'use strict';

// Bahçe macera bölümlerinin temaları: herkesin kıyafeti (Memo, Elif, Can, kedi ve köpek),
// gökyüzü, ışık, hava (yağmur, kar) ve bölgelere konan tema süsleri.
const GardenStyle = (() => {
  const STYLES = [
    {
      key: 'bahar', name: L('Bahar Sabahı', 'Spring Morning'),
      memo: { hat: 'flowers' },
      girl: { shirt: 0xffb3d1, pants: 0x7e57c2, outfit: { hat: 'flowers' } },
      boy: { shirt: 0x9ccc65, pants: 0x37474f, outfit: { lei: true } },
      pet: 'flowers', mood: 'day',
    },
    {
      key: 'piknik', name: L('Piknik Günü', 'Picnic Day'),
      memo: { hat: 'cap', scarf: 0xe53935 },
      girl: { shirt: 0xffffff, pants: 0xe53935, outfit: { hat: 'sunhat' } },
      boy: { shirt: 0xe53935, pants: 0x1d2a4a, outfit: { hat: 'cap' } },
      pet: 'cap', mood: 'day',
    },
    {
      key: 'yagmur', name: L('Yağmurlu Gün', 'Rainy Day'),
      memo: { hat: 'rain', shirt: 0xffd23f },
      girl: { shirt: 0xffd23f, pants: 0x1d2a4a, shoes: 0xd32f2f, outfit: { hat: 'rain' } },
      boy: { shirt: 0x1e88e5, pants: 0x37474f, shoes: 0xffd23f, outfit: { hat: 'rain' } },
      pet: 'rain', mood: 'rain',
    },
    {
      key: 'sonbahar', name: L('Sonbahar Yaprakları', 'Autumn Leaves'),
      memo: { hat: 'beanie', scarf: 0xef6c00 },
      girl: { shirt: 0xbf5b2c, pants: 0x5d4037, outfit: { hat: 'beanie', scarf: 0xffb300 } },
      boy: { shirt: 0x8d6e3f, pants: 0x3e2723, outfit: { scarf: 0xef6c00 } },
      pet: 'beanie', mood: 'autumn',
    },
    {
      key: 'kamp', name: L('Kamp Gecesi', 'Camping Night'),
      memo: { hat: 'beanie', scarf: 0x2e7d32 },
      girl: { shirt: 0x2e7d32, pants: 0x4e342e, outfit: { hat: 'beanie', scarf: 0xffd23f } },
      boy: { shirt: 0xc62828, pants: 0x263238, outfit: { hat: 'cap' } },
      pet: 'beanie', mood: 'night',
    },
    {
      key: 'bahcivan', name: L('Bahçıvan Günü', 'Gardening Day'),
      memo: { hat: 'sunhat', shirt: 0x6d9b3a },
      girl: { shirt: 0x6d9b3a, pants: 0x3e6fb0, outfit: { hat: 'sunhat' } },
      boy: { shirt: 0xf0e0b0, pants: 0x3e6fb0, outfit: { hat: 'sunhat' } },
      pet: 'sunhat', mood: 'sunny',
    },
    {
      key: 'su', name: L('Su Savaşı', 'Water Fight'),
      memo: { glasses: 'sun', shirt: 0x4fc3f7 },
      girl: { shirt: 0xff7043, pants: 0x26c6da, outfit: { glasses: 'sun' } },
      boy: { shirt: 0x26c6da, pants: 0xff7043, outfit: { glasses: 'sun', hat: 'cap' } },
      pet: null, mood: 'sunny',
    },
    {
      key: 'kelebek', name: L('Kelebek Şenliği', 'Butterfly Festival'),
      memo: { cape: 0xff6f91, hat: 'flowers' },
      girl: { shirt: 0xb57cff, pants: 0x7e57c2, outfit: { cape: 0xffd23f, hat: 'flowers' } },
      boy: { shirt: 0x4fd1c5, pants: 0x00796b, outfit: { cape: 0xff6f91 } },
      pet: 'flowers', mood: 'day',
    },
    {
      key: 'kar', name: L('Karlı Bahçe', 'Snowy Garden'),
      memo: { hat: 'beanie', scarf: 0x1e88e5 },
      girl: { shirt: 0xd84343, pants: 0x37474f, outfit: { hat: 'beanie', scarf: 0xffffff } },
      boy: { shirt: 0x1e88e5, pants: 0x37474f, outfit: { hat: 'beanie', scarf: 0xd84343 } },
      pet: 'beanie', mood: 'snow',
    },
  ];

  // Bölümün havası: gökyüzü, sis, ışıklar, çimin rengi ve yağış.
  function mood(style) {
    switch (style.mood) {
      case 'rain': return { sky: ['#7d8c9a', '#c9d3dc'], bg: 0xb8c4ce, fog: [0xb8c4ce, 40, 160], hemi: [0xc8d4e0, 0x4a4a40, 1.2], sun: [0xdde6f0, 0.9], grass: 0xb8d0a8, weather: 'rain' };
      case 'autumn': return { sky: ['#e8955a', '#ffe2b0'], bg: 0xf0d0a0, fog: [0xf0d0a0, 70, 220], hemi: [0xffe6c8, 0x6a4a30, 1.25], sun: [0xffcf90, 2.3], grass: 0xd8c070 };
      case 'night': return { sky: ['#05081a', '#1a2448'], bg: 0x0b1024, fog: [0x0b1024, 50, 180], hemi: [0x6a7ab8, 0x1a1420, 0.6], sun: [0x8fa0ff, 0.45], grass: 0x6a8a7a, night: true };
      case 'sunny': return { sky: ['#3fa8f0', '#d0f0ff'], bg: 0xbfe8ff, fog: [0xd5f0ff, 90, 260], hemi: [0xffffff, 0x8a7a50, 1.5], sun: [0xfff6d8, 2.9], grass: 0xffffff };
      case 'snow': return { sky: ['#a9b9c9', '#eef3f7'], bg: 0xdfe8f0, fog: [0xe4ecf2, 50, 180], hemi: [0xe8f0ff, 0x8a8a90, 1.3], sun: [0xe8eeff, 1.5], grass: 0xf4f8fb, weather: 'snow' };
      default: return { sky: ['#5fa8e6', '#e3f3ff'], bg: 0xbfe0f5, fog: [0xd5e9f7, 90, 260], hemi: [0xcfe8ff, 0x6a5a40, 1.4], sun: [0xfff2d6, 2.6], grass: 0xffffff };
    }
  }

  // ---------- süs parçaları ----------
  // Uçuşan kelebek: iki kanat çırpar, bir noktanın etrafında döner.
  function butterfly(c, x, y, z, col) {
    const { scene, st, rr } = c;
    const g = new THREE.Group();
    const mat = new THREE.MeshStandardMaterial({ color: col, side: THREE.DoubleSide, roughness: 0.5 });
    const wings = [-1, 1].map((s) => {
      const w = new THREE.Mesh(new THREE.CircleGeometry(0.45, 10), mat);
      w.geometry.translate(s * 0.45, 0, 0);
      g.add(w);
      return w;
    });
    g.add(new THREE.Mesh(new THREE.CapsuleGeometry(0.06, 0.4, 4, 6), Art.std(0x2a2a2a)));
    g.children[2].rotation.x = Math.PI / 2;
    scene.add(g);
    const ph = rr(0, 6), rad = rr(1.5, 3);
    st.updates.push(() => {
      const t = st.time + ph;
      g.position.set(x + Math.cos(t * 0.6) * rad, y + Math.sin(t * 1.3) * 0.6, z + Math.sin(t * 0.6) * rad);
      g.rotation.y = -t * 0.6;
      const f = Math.sin(t * 14) * 0.9;
      wings[0].rotation.y = f; wings[1].rotation.y = -f;
    });
  }
  // Kamp ateşi: odunlar, titreyen alev ve sıcak ışık.
  function campfire(c, x, z) {
    const { B, scene, st } = c;
    for (let k = 0; k < 4; k++) B.add(new THREE.CylinderGeometry(0.22, 0.22, 2.4, 8), Art.std(0x5a3a22, { rough: 0.9 }), x, 0.3, z, { rz: Math.PI / 2, ry: k * Math.PI / 4 });
    for (let k = 0; k < 8; k++) B.add(new THREE.DodecahedronGeometry(0.45, 0), Art.std(0x8a8a8a, { flat: true }), x + Math.cos(k * 0.785) * 1.6, 0.3, z + Math.sin(k * 0.785) * 1.6);
    const flame = B.add(new THREE.ConeGeometry(0.7, 2, 10), new THREE.MeshBasicMaterial({ color: 0xffa040, transparent: true, opacity: 0.85 }), x, 1.4, z, { cast: false });
    const glow = Art.lampGlow(scene, x, 1.6, z, { color: 0xff9a40, size: 7, opacity: 0.6 });
    const light = new THREE.PointLight(0xff9a40, 120, 26, 1.5);
    light.position.set(x, 2.5, z);
    scene.add(light);
    st.updates.push(() => {
      const f = 0.85 + Math.sin(st.time * 17) * 0.08 + Math.sin(st.time * 7.3) * 0.07;
      flame.scale.set(f, f * 1.1, f);
      light.intensity = 120 * f;
      glow.material.opacity = 0.5 * f;
    });
  }
  // Fener: direğin ucunda sıcak ışık (gece temasında).
  function lantern(c, x, z, h = 5) {
    const { B, scene } = c;
    B.cyl(x, z, 0.12, 0, h, Art.std(0x3a3a3a, { metal: 0.6 }), false);
    B.add(new THREE.BoxGeometry(0.7, 0.9, 0.7), Art.std(0xffe8b0, { emissive: 0xffc860, ei: 1.6 }), x, h + 0.4, z);
    Art.lampGlow(scene, x, h + 0.4, z, { color: 0xffc860, size: 4, opacity: 0.55 });
    const l = new THREE.PointLight(0xffc860, 60, 18, 1.6);
    l.position.set(x, h + 0.4, z);
    scene.add(l);
  }
  // Kardan adam
  function snowman(c, x, z) {
    const { B } = c;
    const snow = Art.std(0xffffff, { rough: 0.9 });
    B.add(new THREE.SphereGeometry(1.5, 20, 14), snow, x, 1.3, z);
    B.add(new THREE.SphereGeometry(1.1, 20, 14), snow, x, 3.3, z);
    B.add(new THREE.SphereGeometry(0.75, 20, 14), snow, x, 4.8, z);
    B.add(new THREE.ConeGeometry(0.14, 0.8, 8), Art.std(0xff7a1a), x, 4.8, z + 0.95, { rx: Math.PI / 2 });
    for (const s of [-1, 1]) B.add(new THREE.SphereGeometry(0.09, 8, 6), Art.std(0x111111), x + s * 0.28, 5.05, z + 0.66);
    for (let k = 0; k < 3; k++) B.add(new THREE.SphereGeometry(0.1, 8, 6), Art.std(0x111111), x, 2.9 + k * 0.4, z + 1.08 - k * 0.02);
    const hat = Fish.makeHat('beanie');
    hat.scale.setScalar(5.5);
    hat.position.set(x, 5.25, z);
    c.scene.add(hat);
    c.W.addCyl(x, z, 1.4, 0, 5.4);
  }

  // Bir bölgeye bölümün temasına göre süsler koyar. c.spot(i, w, d) boş yer bulur.
  function themeDecor(c, i) {
    const { B, style, rr, pick, spot } = c;
    const s = (w, d) => spot(i, w, d);
    const p = s(5, 4);
    switch (style.key) {
      case 'bahar': {
        if (p) { B.cyl(p.x, p.z, 0.15, 0, 6, Art.std(0xffffff), true); B.box(p.x - 0.9, 6, p.z - 0.8, p.x + 0.9, 7.4, p.z + 0.8, Art.std(0x4fc3f7, { rough: 0.5 })); B.add(new THREE.ConeGeometry(1.4, 1, 4), Art.std(0xd84343), p.x, 7.9, p.z, { ry: Math.PI / 4 }); B.add(new THREE.CircleGeometry(0.3, 12), Art.std(0x222222), p.x, 6.8, p.z + 0.81); }
        for (let k = 0; k < 2; k++) { const q = s(3, 3); if (q) B.flowers(q.x, q.z, 14, 1.3); }
        butterfly(c, i * c.ZW + 20, 4, rr(-6, 6), pick([0xff6f91, 0xffd166, 0x4fc3f7]));
        break;
      }
      case 'piknik': {
        if (p) {
          const tex = Art.canvasTex(64, 64, (g, w, h) => { for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) { g.fillStyle = (x + y) % 2 ? '#e53935' : '#ffffff'; g.fillRect(x * 8, y * 8, 8, 8); } }, { repeat: [2, 2] });
          B.add(new THREE.PlaneGeometry(5, 4), Art.std(0xffffff, { map: tex, rough: 1 }), p.x, 0.04, p.z, { rx: -Math.PI / 2, cast: false });
          B.box(p.x + 1, 0, p.z - 0.6, p.x + 2.2, 0.9, p.z + 0.4, Art.std(0xc49a5a, { rough: 0.9 }), false);
          B.add(new THREE.TorusGeometry(0.5, 0.06, 6, 16, Math.PI), Art.std(0xa07a40), p.x + 1.6, 0.9, p.z - 0.1);
          for (let k = 0; k < 4; k++) B.add(new THREE.SphereGeometry(0.25, 10, 8), Art.std(pick([0xe53935, 0x7cb342])), p.x - 1.5 + k * 0.6, 0.25, p.z + 1);
        }
        break;
      }
      case 'yagmur': {
        for (let k = 0; k < 2; k++) {
          const q = s(3.5, 3.5);
          if (!q) continue;
          B.cyl(q.x, q.z, 0.08, 0, 4, Art.std(0x333333), false);
          B.add(new THREE.ConeGeometry(2, 1, 8, 1, true), Art.std(pick([0xe53935, 0xffd23f, 0x1e88e5, 0x8e24aa]), { side: THREE.DoubleSide, rough: 0.4 }), q.x, 4.3, q.z);
        }
        if (p) for (const dx of [-0.4, 0.4]) { B.box(p.x + dx - 0.25, 0, p.z - 0.4, p.x + dx + 0.25, 1.2, p.z + 0.1, Art.std(0xffd23f, { rough: 0.3 }), false); B.box(p.x + dx - 0.25, 0, p.z - 0.1, p.x + dx + 0.25, 0.4, p.z + 0.6, Art.std(0xffd23f, { rough: 0.3 }), false); }
        break;
      }
      case 'sonbahar': {
        const leafCols = [0xe65100, 0xffb300, 0xbf360c, 0x8d6e3f];
        for (let k = 0; k < 2; k++) {
          const q = s(3.5, 3.5);
          if (!q) continue;
          for (let j = 0; j < 16; j++) B.add(new THREE.IcosahedronGeometry(rr(0.4, 0.7), 0), Art.std(pick(leafCols), { flat: true }), q.x + rr(-1.2, 1.2), rr(0.1, 0.8), q.z + rr(-1.2, 1.2), { cast: false });
        }
        if (p) for (let k = 0; k < 3; k++) {
          const pm = B.add(new THREE.SphereGeometry(0.7 - k * 0.12, 16, 10), Art.std(0xef6c00, { rough: 0.6 }), p.x - 1.2 + k * 1.3, 0.55, p.z);
          pm.scale.y = 0.75;
          B.add(new THREE.CylinderGeometry(0.06, 0.08, 0.3, 6), Art.std(0x4e7a2a), p.x - 1.2 + k * 1.3, 1.05 - k * 0.1, p.z);
        }
        break;
      }
      case 'kamp': {
        if (p) {
          const tent = B.add(new THREE.ConeGeometry(2.6, 3.4, 4), Art.std(pick([0xff7043, 0x43a047, 0x1e88e5]), { rough: 0.8 }), p.x, 1.7, p.z, { ry: Math.PI / 4 });
          tent.scale.z = 0.8;
          c.W.addBox(p.x - 1.8, 0, p.z - 1.5, p.x + 1.8, 2.8, p.z + 1.5);
        }
        const q = s(4, 4);
        if (q) campfire(c, q.x, q.z);
        const l = s(1, 1);
        if (l) lantern(c, l.x, l.z);
        break;
      }
      case 'bahcivan': {
        if (p) {
          for (let k = 0; k < 4; k++) B.cyl(p.x - 1.8 + k * 1.2, p.z, 0.45, 0, 0.9, Art.std(0xc8643c, { rough: 0.8 }), false, { rTop: 0.55 });
          for (let k = 0; k < 4; k++) B.bush(p.x - 1.8 + k * 1.2, p.z, 0.4, 0.8, 0x4caf50);
        }
        const q = s(2, 2);
        if (q) {
          B.cyl(q.x, q.z, 0.7, 0, 1.3, Art.std(0x2e9e6b, { metal: 0.3, rough: 0.35 }), false);
          B.add(new THREE.CylinderGeometry(0.08, 0.14, 1.6, 8), Art.std(0x2e9e6b, { metal: 0.3, rough: 0.35 }), q.x + 0.9, 1.2, q.z, { rz: -0.9 });
        }
        break;
      }
      case 'su': {
        if (p) for (let k = 0; k < 6; k++) B.add(new THREE.SphereGeometry(0.4, 12, 10), Art.std(pick([0xff4f9a, 0x4fc3f7, 0xffd23f, 0x69f0ae]), { rough: 0.2 }), p.x + rr(-1.8, 1.8), 0.38, p.z + rr(-1.2, 1.2));
        const q = s(2.5, 1.5);
        if (q) { B.box(q.x - 1, 0.2, q.z - 0.3, q.x + 1, 0.9, q.z + 0.3, Art.std(0xff7043, { rough: 0.3 }), false); B.box(q.x + 0.6, 0.9, q.z - 0.2, q.x + 1, 1.9, q.z + 0.2, Art.std(0x26c6da, { rough: 0.3 }), false); }
        break;
      }
      case 'kelebek': {
        if (p) {
          // iki direk arasında bayrak dizisi
          const x0 = p.x - 2.4, x1 = p.x + 2.4;
          for (const x of [x0, x1]) B.cyl(x, p.z, 0.12, 0, 6, Art.std(0xffffff), true);
          for (let k = 0; k < 8; k++) {
            const t = (k + 0.5) / 8;
            const flag = B.add(new THREE.ConeGeometry(0.3, 0.7, 3), Art.std(pick([0xff6f91, 0xffd166, 0x4fc3f7, 0xb57cff, 0x69f0ae])), x0 + (x1 - x0) * t, 5.6 - Math.sin(t * Math.PI) * 0.8, p.z, { rx: Math.PI });
            flag.scale.z = 0.2;
          }
        }
        for (let k = 0; k < 3; k++) butterfly(c, i * c.ZW + rr(8, 32), rr(3, 7), rr(-8, 8), pick([0xff6f91, 0xffd166, 0x4fc3f7, 0xb57cff, 0xff8a3d]));
        break;
      }
      case 'kar': {
        if (p) snowman(c, p.x, p.z);
        for (let k = 0; k < 2; k++) {
          const q = s(4, 3);
          if (!q) continue;
          const m = B.add(new THREE.SphereGeometry(2, 18, 10), Art.std(0xffffff, { rough: 0.95 }), q.x, 0, q.z, { cast: false });
          m.scale.set(1, 0.35, 0.7);
        }
        break;
      }
    }
  }

  return { STYLES, mood, themeDecor, lantern, campfire, snowman };
})();
