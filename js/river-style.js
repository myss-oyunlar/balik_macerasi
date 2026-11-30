'use strict';

// Nehir macera bölümlerinin temaları: Memo'nun ve balıkçının kıyafeti, kunduzun şapkası,
// gökyüzü, ışık, hava ve bölgelere konan tema süsleri.
const RiverStyle = (() => {
  const STYLES = [
    { key: 'yaz', name: L('Yaz Tatili', 'Summer Holiday'), mood: 'sunny',
      memo: { hat: 'sunhat', glasses: 'sun' }, fisher: { hat: 'sunhat', glasses: 'sun' }, beaver: 'sunhat' },
    { key: 'balikci', name: L('Balıkçılar', 'The Fishermen'), mood: 'day',
      memo: { hat: 'rain', scarf: 0x1e88e5 }, fisher: { hat: 'rain' }, beaver: 'rain' },
    { key: 'kamp', name: L('Kamp Ateşi', 'Campfire Night'), mood: 'night',
      memo: { hat: 'beanie', scarf: 0x2e7d32 }, fisher: { hat: 'beanie', scarf: 0x2e7d32 }, beaver: 'beanie' },
    { key: 'sonbahar', name: L('Sonbahar Nehri', 'Autumn River'), mood: 'autumn',
      memo: { hat: 'beanie', scarf: 0xef6c00 }, fisher: { hat: 'cap', scarf: 0xef6c00 }, beaver: 'beanie' },
    { key: 'yagmur', name: L('Yağmurlu Nehir', 'Rainy River'), mood: 'rain',
      memo: { hat: 'rain', shirt: 0xffd23f }, fisher: { hat: 'rain' }, beaver: 'rain' },
    { key: 'korsan', name: L('Nehir Korsanları', 'River Pirates'), mood: 'sunny',
      memo: { hat: 'pirate', eyepatch: true }, fisher: { hat: 'pirate', eyepatch: true }, beaver: 'pirate' },
    { key: 'gunbatimi', name: L('Gün Batımı', 'Sunset'), mood: 'sunset',
      memo: { hat: 'cowboy', scarf: 0xd84315 }, fisher: { hat: 'cowboy' }, beaver: 'cowboy' },
    { key: 'kar', name: L('Donmuş Nehir', 'The Frozen River'), mood: 'snow',
      memo: { hat: 'beanie', scarf: 0x1e88e5 }, fisher: { hat: 'beanie', scarf: 0xd84343 }, beaver: 'beanie' },
    { key: 'fener', name: L('Fener Şenliği', 'Lantern Festival'), mood: 'night',
      memo: { hat: 'crown', cape: 0xd84315 }, fisher: { hat: 'party' }, beaver: 'party' },
  ];

  // Bölümün havası: bahçenin havaları, bir de gün batımı.
  function mood(style) {
    if (style.mood === 'sunset') return { sky: ['#ff7a45', '#ffd8a0'], bg: 0xf3b98a, fog: [0xf3c49a, 70, 240], hemi: [0xffd0a8, 0x5a3a40, 1.1], sun: [0xffa060, 2.2], sunPos: [-60, 22, 30], grass: 0xffd8b0 };
    return GardenStyle.mood(style);
  }

  // Suda süzülen bir şey: kendi yüksekliğinde, x boyunca akıntıyla gider, sona varınca baştan başlar.
  function drift(c, mesh, z, speed) {
    const { st, X1 } = c;
    const x0 = mesh.position.x, y = mesh.position.y;
    st.updates.push(() => {
      mesh.position.set((x0 + st.time * speed) % X1, y + Math.sin(st.time * 1.5 + x0) * 0.05, z);
      mesh.rotation.y = Math.sin(st.time * 0.4 + x0) * 0.4;
    });
  }

  // Plaj şemsiyesi ve yanında havlu.
  function parasol(c, x, z) {
    const { B, pick } = c;
    B.cyl(x, z, 0.1, 0, 4.5, Art.std(0xffffff), false);
    B.add(new THREE.ConeGeometry(2.6, 1.1, 12, 1, true), Art.std(pick([0xff4f9a, 0x4fc3f7, 0xffd23f]), { side: THREE.DoubleSide, rough: 0.5 }), x, 4.6, z, { cast: false });
    B.add(new THREE.PlaneGeometry(1.6, 3), Art.std(pick([0xe53935, 0x1e88e5, 0x43a047]), { rough: 1 }), x + 1.4, 0.04, z, { rx: -Math.PI / 2, cast: false });
  }

  // Altınlarla dolu, açık hazine sandığı.
  function treasure(c, x, z) {
    c.rbox(x - 1.4, 0, z - 0.9, x + 1.4, 1.5, z + 0.9, c.wood(0x6d4c2a), true, 0.1);
    for (let k = 0; k < 9; k++) c.B.add(new THREE.CylinderGeometry(0.25, 0.25, 0.08, 12), Art.std(0xffc83a, { metal: 0.9, rough: 0.25 }), x - 1 + (k % 3), 1.55, z - 0.4 + Math.floor(k / 3) * 0.4, { cast: false });
  }

  // Bir bölgeye bölümün temasına göre bir süs koyar. c.spot(i, w, d) boş yer bulur.
  function themeDecor(c, i) {
    const { B, scene, st, style, pick, rr, spot, river, ZW } = c;
    const p = spot(i, 5, 4);
    const x0 = i * ZW;
    switch (style.key) {
      case 'yaz': {
        if (p) parasol(c, p.x, p.z);
        break;
      }
      case 'balikci': {
        // sandıklar ve kurumaya asılmış ağ
        if (p) {
          for (const dx of [-2, 2]) B.cyl(p.x + dx, p.z, 0.12, 0, 4, c.wood(0x6b4a2f), false);
          const net = B.add(new THREE.PlaneGeometry(4, 3, 10, 8), Art.std(0x5d4037, { side: THREE.DoubleSide }), p.x, 2.5, p.z, { cast: false });
          net.material.wireframe = true;
          c.rbox(p.x - 0.8, 0, p.z + 0.6, p.x + 0.8, 1, p.z + 1.6, c.wood(0x8d6e3a), true, 0.08);
        }
        break;
      }
      case 'kamp': {
        // çadır ve kamp ateşi
        if (p) {
          const tent = B.add(new THREE.ConeGeometry(2.6, 3.4, 4), Art.std(pick([0xff7043, 0x43a047, 0x1e88e5]), { rough: 0.8 }), p.x, 1.7, p.z, { ry: Math.PI / 4 });
          tent.scale.z = 0.8;
          c.W.addBox(p.x - 1.8, 0, p.z - 1.5, p.x + 1.8, 2.8, p.z + 1.5);
        }
        const q = spot(i, 4, 4);
        if (q) GardenStyle.campfire(c, q.x, q.z);
        break;
      }
      case 'sonbahar': {
        // yaprak yığınları ve nehirde yüzen yapraklar
        const cols = [0xe65100, 0xffb300, 0xbf360c, 0x8d6e3f];
        if (p) for (let j = 0; j < 18; j++) B.add(new THREE.IcosahedronGeometry(rr(0.4, 0.7), 0), Art.std(pick(cols), { flat: true }), p.x + rr(-1.5, 1.5), rr(0.1, 0.8), p.z + rr(-1.2, 1.2), { cast: false });
        for (let k = 0; k < 6; k++) {
          const leaf = B.add(new THREE.CircleGeometry(0.4, 5), Art.std(pick(cols), { side: THREE.DoubleSide }), x0 + rr(0, ZW), river.y, 0, { rx: -Math.PI / 2, cast: false });
          drift(c, leaf, rr(river.z0 + 1, river.z1 - 1), rr(1.2, 2));
        }
        break;
      }
      case 'yagmur': {
        // şemsiye ve yağmur botları
        if (p) {
          B.cyl(p.x, p.z, 0.08, 0, 4, Art.std(0x333333), false);
          B.add(new THREE.ConeGeometry(2, 1, 8, 1, true), Art.std(pick([0xe53935, 0xffd23f, 0x1e88e5]), { side: THREE.DoubleSide, rough: 0.4 }), p.x, 4.3, p.z);
          for (const dx of [-0.4, 0.4]) { B.box(p.x + 1.5 + dx - 0.25, 0, p.z - 0.4, p.x + 1.5 + dx + 0.25, 1.2, p.z + 0.1, Art.std(0xffd23f, { rough: 0.3 }), false); B.box(p.x + 1.5 + dx - 0.25, 0, p.z - 0.1, p.x + 1.5 + dx + 0.25, 0.4, p.z + 0.6, Art.std(0xffd23f, { rough: 0.3 }), false); }
        }
        break;
      }
      case 'korsan': {
        // nehirde korsan bayraklı sal, kıyıda hazine sandığı
        const raft = new THREE.Group();
        raft.position.set(x0 + rr(5, 35), river.y, 0);
        scene.add(raft);
        for (let k = 0; k < 5; k++) B.add(new THREE.CylinderGeometry(0.3, 0.3, 4, 8), c.wood(0x8d6e3a), -1.2 + k * 0.6, 0.1, 0, { parent: raft, rx: Math.PI / 2 });
        B.add(new THREE.CylinderGeometry(0.08, 0.08, 4, 6), c.wood(0x5d4037), 0, 2, 0, { parent: raft });
        const flag = B.add(new THREE.PlaneGeometry(1.6, 1.1), Art.std(0x111111, { side: THREE.DoubleSide }), 0.8, 3.4, 0, { parent: raft, cast: false });
        B.add(new THREE.CircleGeometry(0.25, 12), Art.std(0xffffff, { side: THREE.DoubleSide }), 0, 0, 0.01, { parent: flag, cast: false });
        drift(c, raft, rr(river.z0 + 2, river.z1 - 2), 0.8);
        if (p) treasure(c, p.x, p.z);
        break;
      }
      case 'gunbatimi': {
        // iki direk arasında hamak
        if (p) {
          for (const dx of [-2.4, 2.4]) B.cyl(p.x + dx, p.z, 0.15, 0, 3.4, c.wood(0x6b4a2f), true);
          const h = B.add(new THREE.CylinderGeometry(0.9, 0.9, 4.6, 16, 1, true, 0, Math.PI), Art.std(0xff8a65, { side: THREE.DoubleSide, rough: 0.9 }), p.x, 2.4, p.z, { rz: Math.PI / 2, cast: false });
          h.rotation.x = Math.PI;
          st.updates.push(() => { h.rotation.y = Math.sin(st.time * 0.8) * 0.15; });
        }
        break;
      }
      case 'kar': {
        // kardan adam ve nehirde yüzen buz parçaları
        if (p) GardenStyle.snowman(c, p.x, p.z);
        for (let k = 0; k < 5; k++) {
          const ice = B.add(new THREE.CylinderGeometry(rr(0.8, 1.6), rr(0.8, 1.6), 0.25, 7), Art.std(0xeaf6ff, { rough: 0.2 }), x0 + rr(0, ZW), river.y, 0, { cast: false });
          drift(c, ice, rr(river.z0 + 1.5, river.z1 - 1.5), rr(0.6, 1.1));
        }
        break;
      }
      case 'fener': {
        // nehirde süzülen fenerler ve kıyıda ipe dizili kâğıt fenerler
        for (let k = 0; k < 6; k++) {
          const col = pick([0xffb74d, 0xff8a65, 0xfff176]);
          const lan = new THREE.Group();
          lan.position.set(x0 + rr(0, ZW), river.y, 0);
          scene.add(lan);
          B.add(new THREE.BoxGeometry(0.6, 0.7, 0.6), Art.std(col, { emissive: col, ei: 1.4 }), 0, 0.35, 0, { parent: lan, cast: false });
          lan.add(Art.lampGlow(new THREE.Group(), 0, 0.4, 0, { color: col, size: 2.5, opacity: 0.6 }));
          drift(c, lan, rr(river.z0 + 1, river.z1 - 1), rr(0.6, 1.2));
        }
        if (p) {
          for (const dx of [-2.5, 2.5]) B.cyl(p.x + dx, p.z, 0.1, 0, 5, c.wood(0x5d4037), false);
          for (let k = 0; k < 5; k++) {
            const col = pick([0xe53935, 0xffb300, 0xff7043]);
            const t = (k + 0.5) / 5;
            B.add(new THREE.SphereGeometry(0.4, 12, 10), Art.std(col, { emissive: col, ei: 0.9 }), p.x - 2.5 + 5 * t, 4.6 - Math.sin(t * Math.PI) * 0.7, p.z, { cast: false }).scale.y = 1.3;
          }
        }
        break;
      }
    }
  }

  return { STYLES, mood, drift, parasol, treasure, themeDecor };
})();
