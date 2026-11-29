'use strict';

// Çatı macera bölümlerinin temaları: kıyafetler (Memo ve güneşlenen kedi), gökyüzü, ışık, hava ve
// gökyüzü gösterileri (uçurtmalar, havai fişekler, yıldızlar), bölgelere konan tema süsleri.
const RoofStyle = (() => {
  const STYLES = [
    { key: 'camasir', name: L('Çamaşır Günü', 'Laundry Day'), memo: { hat: 'cap', shirt: 0x4fc3f7 }, pet: 'cap', mood: 'sunny' },
    { key: 'ucurtma', name: L('Uçurtma Şenliği', 'Kite Festival'), memo: { hat: 'cap', scarf: 0xff6f91 }, pet: null, mood: 'day', sky: 'kites' },
    { key: 'yagmur', name: L('Yağmurlu Çatılar', 'Rainy Rooftops'), memo: { hat: 'rain', shirt: 0xffd23f }, pet: 'rain', mood: 'rain' },
    { key: 'gunbatimi', name: L('Gün Batımı', 'Sunset'), memo: { hat: 'sunhat', glasses: 'sun' }, pet: 'sunhat', mood: 'sunset' },
    { key: 'sis', name: L('Sisli Sabah', 'Foggy Morning'), memo: { hat: 'beanie', scarf: 0x90a4ae }, pet: 'beanie', mood: 'fog' },
    { key: 'yildiz', name: L('Yıldız Gecesi', 'Starry Night'), memo: { hat: 'helmet' }, pet: null, mood: 'night', sky: 'stars' },
    { key: 'sehir', name: L('Şehir Işıkları', 'City Lights'), memo: { glasses: 'sun', bowtie: 0xe53935 }, pet: null, mood: 'night' },
    { key: 'havaifisek', name: L('Havai Fişek Gecesi', 'Fireworks Night'), memo: { hat: 'party', bowtie: 0xffd23f }, pet: 'party', mood: 'night', sky: 'fireworks' },
    { key: 'kar', name: L('Karlı Çatılar', 'Snowy Rooftops'), memo: { hat: 'beanie', scarf: 0x1e88e5 }, pet: 'beanie', mood: 'snow' },
  ];

  // Bölümün havası: gökyüzü, sis, ışıklar, yağış. night: şehirde ışıklar yanar.
  function mood(style) {
    switch (style.mood) {
      case 'rain': return { sky: ['#6f7f8e', '#c3ccd4'], bg: 0xaab6c0, fog: [0xaab6c0, 40, 170], hemi: [0xc8d4e0, 0x4a4a40, 1.15], sun: [0xdde6f0, 0.8], weather: 'rain' };
      case 'sunset': return { sky: ['#ff7a45', '#ffd8a0'], bg: 0xf3b98a, fog: [0xf3c49a, 70, 240], hemi: [0xffd0a8, 0x5a3a40, 1.1], sun: [0xffa060, 2.2], sunPos: [-60, 22, 30] };
      case 'fog': return { sky: ['#b8c2cc', '#e6eaee'], bg: 0xdfe4e8, fog: [0xdfe4e8, 18, 95], hemi: [0xe8eef2, 0x6a6a70, 1.25], sun: [0xf0f4f8, 1.0] };
      case 'night': return { sky: ['#04071a', '#1a2448'], bg: 0x0a0f24, fog: [0x0a0f24, 60, 220], hemi: [0x6a7ab8, 0x1a1420, 0.65], sun: [0x8fa0ff, 0.5], night: true };
      case 'sunny': return { sky: ['#3fa8f0', '#d0f0ff'], bg: 0xbfe8ff, fog: [0xd5f0ff, 90, 280], hemi: [0xffffff, 0x8a7a50, 1.5], sun: [0xfff6d8, 2.9] };
      case 'snow': return { sky: ['#a9b9c9', '#eef3f7'], bg: 0xdfe8f0, fog: [0xe4ecf2, 50, 190], hemi: [0xe8f0ff, 0x8a8a90, 1.3], sun: [0xe8eeff, 1.5], weather: 'snow' };
      default: return { sky: ['#5fa8e6', '#e3f3ff'], bg: 0xbfe0f5, fog: [0xd5e9f7, 90, 280], hemi: [0xcfe8ff, 0x6a5a40, 1.4], sun: [0xfff2d6, 2.6] };
    }
  }

  // ---------- gökyüzü gösterileri (bölüm başına bir kez) ----------
  function skyShow(c) {
    const { style } = c;
    if (style.sky === 'stars') stars(c);
    if (style.sky === 'kites') kites(c);
    if (style.sky === 'fireworks') { stars(c, 300); fireworks(c); }
  }
  function stars(c, n = 900) {
    const pos = [];
    for (let i = 0; i < n; i++) {
      const a = c.rr(0, Math.PI * 2), e = c.rr(0.15, 1.4), r = 320;
      pos.push(Math.cos(a) * Math.cos(e) * r + c.X1 / 2, Math.sin(e) * r, Math.sin(a) * Math.cos(e) * r);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    c.scene.add(new THREE.Points(g, new THREE.PointsMaterial({ color: 0xffffff, size: 1.6, sizeAttenuation: true, fog: false })));
  }
  // Uçurtmalar: gökte salınan renkli eşkenar dörtgenler, kuyruklu, ipi aşağı iner.
  function kites(c) {
    const { scene, st, rr, pick, X1 } = c;
    for (let k = 0; k < 6; k++) {
      const g = new THREE.Group();
      const shape = new THREE.Shape();
      shape.moveTo(0, 1.6); shape.lineTo(1.1, 0); shape.lineTo(0, -2.2); shape.lineTo(-1.1, 0); shape.closePath();
      const col = pick([0xff4f9a, 0xffd23f, 0x4fc3f7, 0x69f0ae, 0xff7043]);
      g.add(new THREE.Mesh(new THREE.ShapeGeometry(shape), new THREE.MeshBasicMaterial({ color: col, side: THREE.DoubleSide, fog: false })));
      for (let j = 0; j < 5; j++) {
        const bow = new THREE.Mesh(new THREE.PlaneGeometry(0.5, 0.25), new THREE.MeshBasicMaterial({ color: pick([0xffffff, 0xff4f9a, 0xffd23f]), side: THREE.DoubleSide, fog: false }));
        bow.position.set(0, -2.6 - j * 0.8, 0);
        g.add(bow);
      }
      const base = new V3(rr(0, X1), rr(22, 34), rr(-40, -20));
      g.position.copy(base);
      scene.add(g);
      const anchor = new V3(base.x + rr(-6, 6), 0, rr(-16, -14));
      const lg = new THREE.BufferGeometry().setFromPoints([anchor, base]);
      const line = new THREE.Line(lg, new THREE.LineBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.6 }));
      scene.add(line);
      const ph = rr(0, 6);
      st.updates.push(() => {
        const t = st.time + ph;
        g.position.set(base.x + Math.sin(t * 0.5) * 2.5, base.y + Math.sin(t * 0.8) * 1.2, base.z);
        g.rotation.z = Math.sin(t * 1.1) * 0.25;
        g.children.forEach((ch, j) => { if (j > 0) ch.position.x = Math.sin(t * 3 + j * 0.8) * 0.3 * j; });
        lg.attributes.position.setXYZ(1, g.position.x, g.position.y - 0.4, g.position.z);
        lg.attributes.position.needsUpdate = true;
      });
    }
  }
  // Havai fişekler: gökte renkli patlamalar, birkaç saniyede bir.
  function fireworks(c) {
    const { scene, st, rr, pick, X1 } = c;
    const N = 70;
    const bursts = [];
    for (let b = 0; b < 4; b++) {
      const pos = new Float32Array(N * 3), vel = [];
      for (let i = 0; i < N; i++) {
        const u = rr(-1, 1), a = rr(0, Math.PI * 2), s = Math.sqrt(1 - u * u);
        vel.push(new V3(Math.cos(a) * s, u, Math.sin(a) * s).multiplyScalar(rr(7, 10)));
      }
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
      const m = new THREE.PointsMaterial({ color: 0xffffff, size: 1.1, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending, fog: false });
      const pts = new THREE.Points(g, m);
      pts.frustumCulled = false;
      scene.add(pts);
      bursts.push({ pts, g, m, vel, t: 99, at: new V3(), delay: b * 1.3 });
    }
    st.updates.push((dt) => {
      for (const b of bursts) {
        if (b.delay > 0) { b.delay -= dt; continue; }
        b.t += dt;
        if (b.t > 2.6) {
          b.t = 0;
          b.at.set(rr(0, X1), rr(26, 40), rr(-45, -15));
          b.m.color.setHex(pick([0xff4f9a, 0xffd23f, 0x4fc3f7, 0x69f0ae, 0xff7043, 0xb57cff]));
          Sound.play('pop');
        }
        const p = b.g.attributes.position;
        for (let i = 0; i < N; i++) {
          const v = b.vel[i];
          p.setXYZ(i, b.at.x + v.x * b.t, b.at.y + v.y * b.t - 2.5 * b.t * b.t, b.at.z + v.z * b.t);
        }
        p.needsUpdate = true;
        b.m.opacity = Math.max(0, 1 - b.t / 2.2);
      }
    });
  }

  // ---------- süs parçaları ----------
  // Çamaşır ipi: iki direk arasında rüzgârda sallanan renkli giysiler.
  function laundry(c, x, z, w = 7) {
    const { B, st, pick } = c;
    const pole = Art.std(0xb0bec5, { metal: 0.5, rough: 0.4 });
    for (const s of [-1, 1]) B.cyl(x + s * w / 2, z, 0.12, 0, 5.5, pole, true, { seg: 8 });
    B.add(new THREE.CylinderGeometry(0.03, 0.03, w, 4), Art.std(0xffffff), x, 5.3, z, { rz: Math.PI / 2, cast: false });
    const clothes = [];
    for (let k = 0; k < 5; k++) {
      const piece = B.add(new THREE.PlaneGeometry(1.1, 1.4), Art.std(pick([0xff6f91, 0x4fc3f7, 0xffffff, 0xffd23f, 0x81c784]), { side: THREE.DoubleSide, rough: 0.9 }), x - w / 2 + 1 + k * (w - 2) / 4, 4.55, z);
      piece.geometry.translate(0, -0.1, 0);
      clothes.push(piece);
    }
    const ph = c.rr(0, 6);
    st.updates.push(() => clothes.forEach((p, k) => { p.rotation.x = Math.sin(st.time * 2 + ph + k) * 0.35; }));
  }
  function telescope(c, x, z) {
    const { B } = c;
    const m = Art.std(0x37474f, { metal: 0.5, rough: 0.4 });
    for (let k = 0; k < 3; k++) {
      const a = k * Math.PI * 2 / 3;
      B.add(new THREE.CylinderGeometry(0.08, 0.08, 3.2, 6), m, x + Math.cos(a) * 0.6, 1.5, z + Math.sin(a) * 0.6, { rx: Math.sin(a) * 0.2, rz: -Math.cos(a) * 0.2 });
    }
    B.add(new THREE.CylinderGeometry(0.35, 0.45, 3.2, 14), Art.std(0xeceff1, { metal: 0.3, rough: 0.3 }), x, 3.6, z, { rx: -0.9 });
  }
  // Neon tabela (gece temaları): parlayan yazı.
  function neon(c, x, z, text) {
    const { B, scene } = c;
    const tex = Art.canvasTex(256, 96, (g, w, h) => {
      g.fillStyle = '#100818'; g.fillRect(0, 0, w, h);
      g.shadowColor = '#ff4fd8'; g.shadowBlur = 14;
      g.fillStyle = '#ff9af0'; g.font = 'bold 40px Trebuchet MS, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
      g.fillText(text, w / 2, h / 2 + 2);
    });
    B.cyl(x, z, 0.12, 0, 5, Art.std(0x37474f, { metal: 0.6 }), false, { seg: 6 });
    B.add(new THREE.PlaneGeometry(4.2, 1.6), new THREE.MeshBasicMaterial({ map: tex, side: THREE.DoubleSide }), x, 5.8, z, { cast: false });
    Art.lampGlow(scene, x, 5.8, z, { color: 0xff6fe0, size: 6, opacity: 0.4 });
  }

  // Bir bölgeye bölümün temasına göre süsler koyar. c.spot(i, w, d) boş yer bulur.
  function themeDecor(c, i) {
    const { B, style, pick, spot } = c;
    const s = (w, d) => spot(i, w, d);
    const p = s(8, 2);
    switch (style.key) {
      case 'camasir': if (p) laundry(c, p.x, p.z); break;
      case 'ucurtma': {
        // yerde makaralar ve bir uçurtma
        if (p) for (let k = 0; k < 3; k++) B.cyl(p.x - 2 + k * 2, p.z, 0.4, 0, 0.6, Art.std(pick([0xff4f9a, 0xffd23f, 0x4fc3f7]), { rough: 0.4 }), false, { seg: 12 });
        break;
      }
      case 'yagmur': {
        for (let k = 0; k < 2; k++) {
          const q = s(3.5, 3.5);
          if (!q) continue;
          B.cyl(q.x, q.z, 0.08, 0, 4, Art.std(0x333333), false);
          B.add(new THREE.ConeGeometry(2, 1, 8, 1, true), Art.std(pick([0xe53935, 0xffd23f, 0x1e88e5]), { side: THREE.DoubleSide, rough: 0.4 }), q.x, 4.3, q.z);
        }
        break;
      }
      case 'gunbatimi': {
        if (p) for (let k = 0; k < 2; k++) {
          const m = Art.std(pick([0xff7043, 0xffd23f, 0x26a69a]), { rough: 0.8 });
          const seat = B.add(new THREE.BoxGeometry(2, 0.2, 3.4), m, p.x - 2 + k * 4, 1, p.z);
          seat.rotation.x = 0.15;
          const back = B.add(new THREE.BoxGeometry(2, 0.2, 2), m, p.x - 2 + k * 4, 2, p.z - 1.9);
          back.rotation.x = -0.9;
        }
        break;
      }
      case 'sis': {
        // tüneklerde bekleyen güvercinler
        if (p) for (let k = 0; k < 4; k++) pigeon(c, p.x - 3 + k * 2, 0.4, p.z);
        break;
      }
      case 'yildiz': if (p) telescope(c, p.x, p.z); break;
      case 'sehir': if (p) neon(c, p.x, p.z, L('BALIK BAR', 'FISH BAR')); break;
      case 'havaifisek': {
        if (p) for (let k = 0; k < 5; k++) {
          B.add(new THREE.CylinderGeometry(0.25, 0.25, 1.4, 10), Art.std(pick([0xe53935, 0x1e88e5, 0xffd23f]), { rough: 0.5 }), p.x - 3 + k * 1.5, 0.7, p.z);
          B.add(new THREE.ConeGeometry(0.3, 0.6, 10), Art.std(0xffffff), p.x - 3 + k * 1.5, 1.7, p.z);
        }
        break;
      }
      case 'kar': {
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
  // Güvercin: gri, küçük, başını sallar.
  function pigeon(c, x, y, z) {
    const { scene, st, rr } = c;
    const g = new THREE.Group();
    const grey = Art.std(0x9aa3ad, { rough: 0.7 });
    const body = new THREE.Mesh(new THREE.SphereGeometry(0.45, 12, 10), grey); body.scale.set(0.8, 0.8, 1.2);
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.25, 10, 8), Art.std(0x6d7b88, { rough: 0.6 }));
    head.position.set(0, 0.45, 0.4);
    const beak = new THREE.Mesh(new THREE.ConeGeometry(0.06, 0.2, 6), Art.std(0xffb74d));
    beak.rotation.x = Math.PI / 2; beak.position.set(0, 0.42, 0.66);
    g.add(body, head, beak);
    g.position.set(x, y + 0.4, z);
    g.rotation.y = rr(0, 6);
    scene.add(g);
    const ph = rr(0, 6);
    st.updates.push(() => { head.position.z = 0.4 + Math.max(0, Math.sin(st.time * 3 + ph)) * 0.15; });
  }

  return { STYLES, mood, skyShow, themeDecor, pigeon, laundry };
})();
