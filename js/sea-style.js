'use strict';

// Deniz kıyısı macera bölümlerinin temaları: Memo'nun ve cankurtaranın kıyafeti, yengecin şapkası,
// gökyüzü, ışık, hava ve bölgelere konan tema süsleri. Kumdan kale, palmiye ve yelkenli burada;
// deniz bölümü de kullanır.
const SeaStyle = (() => {
  const STYLES = [
    { key: 'plaj', name: L('Plaj Günü', 'Beach Day'), mood: 'sunny',
      memo: { hat: 'sunhat', glasses: 'sun' }, guard: { hat: 'cap', glasses: 'sun' }, crab: 'sunhat' },
    { key: 'denizci', name: L('Denizciler', 'The Sailors'), mood: 'day',
      memo: { hat: 'cap', scarf: 0x1e3a8a }, guard: { hat: 'cap', scarf: 0x1e3a8a }, crab: 'cap' },
    { key: 'yakamoz', name: L('Yakamoz Gecesi', 'Glowing Sea Night'), mood: 'night',
      memo: { hat: 'crown', cape: 0x26c6da }, guard: { hat: 'beanie' }, crab: 'crown' },
    { key: 'sorf', name: L('Sörf Günü', 'Surf Day'), mood: 'sunny',
      memo: { glasses: 'sun', shirt: 0xff7043 }, guard: { glasses: 'sun' }, crab: 'cap' },
    { key: 'firtina', name: L('Fırtınalı Kıyı', 'Stormy Shore'), mood: 'rain',
      memo: { hat: 'rain', shirt: 0xffd23f }, guard: { hat: 'rain' }, crab: 'rain' },
    { key: 'korsan', name: L('Korsan Koyu', 'Pirate Cove'), mood: 'sunny',
      memo: { hat: 'pirate', eyepatch: true }, guard: { hat: 'pirate', eyepatch: true }, crab: 'pirate' },
    { key: 'gunbatimi', name: L('Gün Batımı Plajı', 'Sunset Beach'), mood: 'sunset',
      memo: { hat: 'flowers', scarf: 0xff7043 }, guard: { hat: 'sunhat' }, crab: 'flowers' },
    { key: 'kis', name: L('Kışın Sahil', 'Winter Beach'), mood: 'snow',
      memo: { hat: 'beanie', scarf: 0xd84343 }, guard: { hat: 'beanie', scarf: 0x1e88e5 }, crab: 'beanie' },
    { key: 'senlik', name: L('Deniz Şenliği', 'Sea Festival'), mood: 'sunny',
      memo: { hat: 'party', cape: 0xffd23f }, guard: { hat: 'party' }, crab: 'party' },
  ];

  const sandMat = () => Art.std(0xf0d9a0, { map: Art.sandTex(), rough: 1 });

  // Kumdan kale: r yarıçaplı, h yüksekliğinde gövde (tepesi düz, üstüne kap konabilir), ağzında
  // mazgallar, yanlarında alçak kuleler. solid: gövde katı mı.
  function castle(c, x, z, r, h, solid = true) {
    const { B } = c;
    const sand = sandMat();
    B.cyl(x, z, r, 0, h, sand, solid, { seg: 24 });
    const n = Math.max(6, Math.round(r * 3));
    for (let k = 0; k < n; k++) {
      const a = k / n * Math.PI * 2;
      B.add(new THREE.BoxGeometry(0.45, 0.5, 0.35), sand, x + Math.cos(a) * (r - 0.15), h + 0.25, z + Math.sin(a) * (r - 0.15), { ry: -a, cast: false });
    }
    for (let k = 0; k < 3; k++) {
      const a = k / 3 * Math.PI * 2 + 0.5, tr = Math.max(0.5, r * 0.3), th = h * 0.7;
      const tx = x + Math.cos(a) * r, tz = z + Math.sin(a) * r;
      B.cyl(tx, tz, tr, 0, th, sand, false, { seg: 14 });
      B.add(new THREE.ConeGeometry(tr * 1.15, tr * 1.6, 14), sand, tx, th + tr * 0.8, tz, { cast: false });
      B.add(new THREE.BoxGeometry(0.3, 0.45, 0.1), Art.std(0x5d4a30), tx + Math.cos(a) * tr, th * 0.6, tz + Math.sin(a) * tr, { ry: Math.PI / 2 - a, cast: false });
    }
  }

  // Palmiye: hafif eğik gövde, sarkık yapraklar, hindistancevizleri.
  function palm(c, x, z, s = 1) {
    const { B, scene, rr } = c;
    const trunk = Art.std(0x8d6e4a, { rough: 0.9 });
    const lean = rr(-0.25, 0.25);
    let tx = x;
    for (let k = 0; k < 6; k++) {
      B.add(new THREE.CylinderGeometry(0.3 * s, 0.38 * s, 1.6 * s, 8), trunk, tx, (0.8 + k * 1.45) * s, z, { rz: -lean });
      tx += lean * 1.45 * s * (0.5 + k * 0.15);
    }
    const top = new THREE.Group();
    top.position.set(tx, 8.6 * s, z);
    scene.add(top);
    const leaf = Art.std(0x3f9a3a, { rough: 0.7, side: THREE.DoubleSide });
    for (let k = 0; k < 7; k++) {
      const g = new THREE.Group();
      g.rotation.y = k / 7 * Math.PI * 2;
      top.add(g);
      B.add(new THREE.BoxGeometry(1.0 * s, 0.06, 4.2 * s), leaf, 0, -0.6 * s, 1.9 * s, { parent: g, rx: 0.45 });
    }
    for (let k = 0; k < 3; k++) B.add(new THREE.SphereGeometry(0.3 * s, 8, 6), Art.std(0x5d4030), Math.cos(k * 2.1) * 0.4 * s, -0.4 * s, Math.sin(k * 2.1) * 0.4 * s, { parent: top });
  }

  // Yelkenli: gövde, direk, üçgen yelken. Gruptur; denize konup sürüklenebilir.
  function sailboat(c, sail = 0xffffff, s = 1) {
    const { B, scene } = c;
    const g = new THREE.Group();
    g.scale.setScalar(s);
    scene.add(g);
    B.add(new THREE.CylinderGeometry(1.1, 0.7, 5, 14, 1, true, 0, Math.PI), Art.std(0xffffff, { rough: 0.5, side: THREE.DoubleSide }), 0, 0.8, 0, { parent: g, rz: -Math.PI / 2 });
    B.add(new THREE.CylinderGeometry(0.06, 0.08, 6, 6), Art.std(0x8d6e4a), 0.4, 3.2, 0, { parent: g });
    B.add(new THREE.ConeGeometry(1.6, 5, 3), Art.std(sail, { rough: 0.7 }), -0.6, 3.4, 0, { parent: g, cast: false }).scale.set(1, 1, 0.06);
    return g;
  }

  // İki direk arasında renkli bayrak dizisi.
  function bunting(c, x, z, w, cols) {
    const { B } = c;
    for (const dx of [-w / 2, w / 2]) B.cyl(x + dx, z, 0.1, 0, 5, Art.std(0xffffff), false);
    const n = Math.round(w * 1.6);
    for (let k = 0; k < n; k++) {
      const t = (k + 0.5) / n;
      const f = B.add(new THREE.ConeGeometry(0.3, 0.6, 3), Art.std(cols[k % cols.length], { side: THREE.DoubleSide, rough: 0.6 }), x - w / 2 + w * t, 4.6 - Math.sin(t * Math.PI) * 0.8, z, { rx: Math.PI, cast: false });
      f.scale.z = 0.1;
    }
  }

  // Bir bölgeye bölümün temasına göre bir süs koyar. c.spot(i, w, d) boş yer bulur; c.sea denizdir.
  function themeDecor(c, i) {
    const { B, scene, st, style, pick, rr, spot, sea, ZW } = c;
    const p = spot(i, 5, 4);
    const x0 = i * ZW;
    const onSea = (mesh, speed) => { mesh.position.set(x0 + rr(0, ZW), sea.y, 0); RiverStyle.drift(c, mesh, rr(sea.z0 + 1.5, sea.z1 - 1.5), speed); };
    switch (style.key) {
      case 'plaj': {
        if (p) RiverStyle.parasol(c, p.x, p.z);
        const q = spot(i, 3, 3);
        if (q) castle(c, q.x, q.z, 0.9, 1.2, false);
        break;
      }
      case 'denizci': {
        // çapa, halat ve işaret bayrakları
        if (p) {
          bunting(c, p.x, p.z, 4.5, [0xe53935, 0xffffff, 0x1e3a8a, 0xffd23f]);
          const iron = Art.std(0x37474f, { metal: 0.7, rough: 0.4 });
          B.add(new THREE.CylinderGeometry(0.15, 0.15, 2.4, 8), iron, p.x + 2.8, 1.3, p.z + 1.2, { rz: 0.15 });
          B.add(new THREE.TorusGeometry(0.9, 0.14, 8, 20, Math.PI), iron, p.x + 2.95, 0.4, p.z + 1.2, { rz: Math.PI });
          B.add(new THREE.TorusGeometry(0.6, 0.18, 8, 20), Art.std(0xd7c49e, { rough: 0.9 }), p.x + 1.5, 0.18, p.z - 1.3, { rx: Math.PI / 2, cast: false });
        }
        break;
      }
      case 'yakamoz': {
        // denizde parıldayan yakamozlar ve kıyıda fener
        const pts = Art.motes([x0, sea.y + 0.04, sea.z0 + 0.5, x0 + ZW, sea.y + 0.12, sea.z1 - 0.3], 160, 0x6ff8ff, 0.45);
        scene.add(pts);
        st.updates.push(() => { pts.material.opacity = 0.45 + Math.sin(st.time * 1.3 + i) * 0.3; });
        if (p) GardenStyle.lantern(c, p.x, p.z, 4.5);
        break;
      }
      case 'sorf': {
        // kuma dikili sörf tahtaları, dalgada bir tahta
        const board = (col) => { const b = B.add(new THREE.CapsuleGeometry(0.5, 2.6, 4, 12), Art.std(col, { rough: 0.35 }), 0, 0, 0); b.scale.set(1, 1, 0.18); return b; };
        if (p) for (let k = 0; k < 3; k++) {
          const b = board(pick([0xff7043, 0x26c6da, 0xffd23f, 0xab47bc]));
          b.position.set(p.x - 1.2 + k * 1.2, 1.6, p.z);
          b.rotation.z = (k - 1) * 0.15;
        }
        const w = board(pick([0xff7043, 0x26c6da]));
        w.rotation.set(Math.PI / 2, 0, Math.PI / 2);
        const g = new THREE.Group();
        g.add(w);
        scene.add(g);
        onSea(g, 2.2);
        break;
      }
      case 'firtina': {
        // can simidi direği ve kırmızı uyarı bayrağı
        if (p) {
          B.cyl(p.x, p.z, 0.12, 0, 3, Art.std(0xffffff), false);
          B.add(new THREE.TorusGeometry(0.6, 0.2, 8, 20), Art.std(0xff5722, { rough: 0.5 }), p.x, 2.2, p.z + 0.25, { cast: false });
          B.cyl(p.x + 2, p.z, 0.08, 0, 5, Art.std(0x9e9e9e, { metal: 0.6 }), false);
          const flag = B.add(new THREE.PlaneGeometry(1.4, 0.9), Art.std(0xe53935, { side: THREE.DoubleSide }), p.x + 2.7, 4.5, p.z, { cast: false });
          st.updates.push(() => { flag.rotation.y = Math.sin(st.time * 6 + i) * 0.35; });
        }
        break;
      }
      case 'korsan': {
        // açıkta korsan gemisi, kıyıda hazine sandığı
        if (i % 2 === 0) {
          const ship = sailboat(c, 0x111111, 1.8);
          ship.position.set(x0 + rr(0, ZW), sea.y, 0);
          RiverStyle.drift(c, ship, -40 - rr(0, 20), 0.5);
        }
        if (p) RiverStyle.treasure(c, p.x, p.z);
        break;
      }
      case 'gunbatimi': {
        // yan yana iki şezlong
        if (p) for (const dx of [-1.3, 1.3]) {
          const col = pick([0xff8a65, 0xffd54f, 0x4fc3f7]);
          B.box(p.x + dx - 0.6, 0.5, p.z - 1.5, p.x + dx + 0.6, 0.65, p.z + 0.8, Art.std(col, { rough: 0.8 }), false);
          B.add(new THREE.BoxGeometry(1.2, 0.12, 1.4), Art.std(col, { rough: 0.8 }), p.x + dx, 1.05, p.z + 1.25, { rx: -0.9 });
          for (const dz of [-1.3, 0.6]) B.cyl(p.x + dx, p.z + dz, 0.06, 0, 0.55, Art.std(0xeeeeee, { metal: 0.5 }), false);
        }
        break;
      }
      case 'kis': {
        // kardan adam ve denizde buz parçaları
        if (p) GardenStyle.snowman(c, p.x, p.z);
        for (let k = 0; k < 4; k++) onSea(B.add(new THREE.CylinderGeometry(rr(0.8, 1.5), rr(0.8, 1.5), 0.25, 7), Art.std(0xeaf6ff, { rough: 0.2 }), 0, 0, 0, { cast: false }), rr(0.4, 0.8));
        break;
      }
      case 'senlik': {
        // bayrak dizisi ve renkli yelkenliler
        if (p) bunting(c, p.x, p.z, 5, [0xff4f9a, 0xffd23f, 0x4fc3f7, 0x81c784, 0xff7043]);
        const boat = sailboat(c, pick([0xff4f9a, 0xffd23f, 0x4fc3f7, 0x81c784]), 0.8);
        onSea(boat, rr(0.8, 1.4));
        break;
      }
    }
  }

  return { STYLES, castle, palm, sailboat, themeDecor };
})();
