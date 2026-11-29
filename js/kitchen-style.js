'use strict';

// Mutfak macera bölümlerinin temaları: Memo'nun ve aşçının kıyafeti, mutfağın ışığı ve
// bölgelere konan tema süsleri (yemekler!).
const KitchenStyle = (() => {
  const STYLES = [
    { key: 'pizza', name: L('Pizza Günü', 'Pizza Day'), memo: { hat: 'chef', scarf: 0xe53935 }, chef: { hat: 'chef', scarf: 0xe53935 }, mood: 'bright' },
    { key: 'pasta', name: L('Pasta Şenliği', 'Cake Party'), memo: { hat: 'party', bowtie: 0xff4f9a }, chef: { hat: 'party' }, mood: 'warm' },
    { key: 'susi', name: L('Suşi Gecesi', 'Sushi Night'), memo: { glasses: 'round', scarf: 0xc62828 }, chef: { hat: 'chef', scarf: 0xc62828 }, mood: 'evening' },
    { key: 'dondurma', name: L('Dondurma Günü', 'Ice Cream Day'), memo: { hat: 'sunhat', glasses: 'sun' }, chef: { hat: 'chef', glasses: 'sun' }, mood: 'pastel' },
    { key: 'corba', name: L('Çorba Akşamı', 'Soup Evening'), memo: { hat: 'beanie', scarf: 0xef6c00 }, chef: { hat: 'chef', scarf: 0xef6c00 }, mood: 'evening' },
    { key: 'mangal', name: L('Mangal Partisi', 'Barbecue Party'), memo: { hat: 'cowboy', scarf: 0xd32f2f }, chef: { hat: 'cowboy', scarf: 0xd32f2f }, mood: 'warm' },
    { key: 'kahvalti', name: L('Kahvaltı Sabahı', 'Breakfast Morning'), memo: { hat: 'cap', shirt: 0xffd54f }, chef: { hat: 'chef' }, mood: 'bright' },
    { key: 'cikolata', name: L('Çikolata Fabrikası', 'Chocolate Factory'), memo: { hat: 'tophat', bowtie: 0x6d4c41 }, chef: { hat: 'tophat' }, mood: 'cocoa' },
    { key: 'kurabiye', name: L('Kurabiye Fırını', 'Cookie Bakery'), memo: { hat: 'chef', scarf: 0x8d6e63 }, chef: { hat: 'chef', scarf: 0x8d6e63 }, mood: 'warm', flour: true },
  ];

  // Mutfağın ışığı: ortam ışığı, lambaların rengi ve gücü, arka plan.
  function mood(style) {
    switch (style.mood) {
      case 'warm': return { hemi: [0xffe6c8, 0x6a4a30, 1.2], lamp: 0xffc98a, lampI: 260, bg: 0x2a1e16 };
      case 'evening': return { hemi: [0x9a8ab8, 0x2a1a20, 0.75], lamp: 0xffb070, lampI: 300, bg: 0x140f18 };
      case 'pastel': return { hemi: [0xfff0f6, 0x8a7a90, 1.35], lamp: 0xfff2fa, lampI: 230, bg: 0x2a2228 };
      case 'cocoa': return { hemi: [0xf0d0b0, 0x4a2a18, 1.0], lamp: 0xffb878, lampI: 280, bg: 0x1e120a };
      default: return { hemi: [0xffffff, 0x8a8a90, 1.35], lamp: 0xfff6e8, lampI: 230, bg: 0x22262a };
    }
  }

  // ---------- yemekler ----------
  const pizza = (c, x, y, z, r = 1.2) => {
    const { B, pick } = c;
    B.add(new THREE.CylinderGeometry(r, r, 0.12, 24), Art.std(0xe8b86a, { rough: 0.8 }), x, y + 0.06, z, { cast: false });
    B.add(new THREE.CylinderGeometry(r * 0.88, r * 0.88, 0.04, 24), Art.std(0xd84315, { rough: 0.6 }), x, y + 0.14, z, { cast: false });
    for (let k = 0; k < 7; k++) {
      const a = k * 0.9, d = r * 0.55;
      B.add(new THREE.CylinderGeometry(0.16, 0.16, 0.05, 10), Art.std(pick([0xfff3c0, 0x6d4c41, 0x43a047]), { rough: 0.6 }), x + Math.cos(a) * d, y + 0.18, z + Math.sin(a) * d, { cast: false });
    }
  };
  const cake = (c, x, y, z) => {
    const { B, pick, scene } = c;
    const col = pick([0xff8fb8, 0xffe08a, 0xb39ddb]);
    B.add(new THREE.CylinderGeometry(1.1, 1.1, 0.8, 24), Art.std(col, { rough: 0.6 }), x, y + 0.4, z);
    B.add(new THREE.CylinderGeometry(0.75, 0.75, 0.6, 24), Art.std(0xffffff, { rough: 0.6 }), x, y + 1.1, z);
    for (let k = 0; k < 4; k++) {
      const a = k * Math.PI / 2, cx = x + Math.cos(a) * 0.45, cz = z + Math.sin(a) * 0.45;
      B.add(new THREE.CylinderGeometry(0.05, 0.05, 0.4, 6), Art.std(pick([0x4fc3f7, 0xff4f9a, 0xffd23f])), cx, y + 1.6, cz, { cast: false });
      Art.lampGlow(scene, cx, y + 1.9, cz, { color: 0xffb040, size: 0.6, opacity: 0.8 });
    }
  };
  const sushi = (c, x, y, z) => {
    const { B, pick } = c;
    B.add(new THREE.BoxGeometry(2.4, 0.08, 1.1), Art.std(0x222222, { rough: 0.3 }), x, y + 0.04, z, { cast: false });
    for (let k = 0; k < 4; k++) {
      B.add(new THREE.CylinderGeometry(0.22, 0.22, 0.25, 14), Art.std(0xfafafa, { rough: 0.8 }), x - 0.8 + k * 0.53, y + 0.2, z);
      B.add(new THREE.BoxGeometry(0.42, 0.08, 0.25), Art.std(pick([0xff7043, 0xffb74d, 0xe53935]), { rough: 0.4 }), x - 0.8 + k * 0.53, y + 0.36, z, { cast: false });
    }
  };
  const iceCream = (c, x, y, z) => {
    const { B, pick } = c;
    B.add(new THREE.ConeGeometry(0.35, 1.1, 14), Art.std(0xd9a45a, { rough: 0.8 }), x, y + 0.55, z, { rx: Math.PI });
    for (let k = 0; k < 2; k++) B.add(new THREE.SphereGeometry(0.38, 14, 10), Art.std(pick([0xffb3c7, 0xfff3c0, 0xb3e5c0, 0x8d6e63]), { rough: 0.6 }), x, y + 1.2 + k * 0.5, z);
  };
  const egg = (c, x, y, z) => {
    const { B } = c;
    const w = B.add(new THREE.CylinderGeometry(0.6, 0.6, 0.06, 18), Art.std(0xffffff, { rough: 0.5 }), x, y + 0.03, z, { cast: false });
    w.scale.z = 0.8;
    B.add(new THREE.SphereGeometry(0.25, 12, 8, 0, Math.PI * 2, 0, Math.PI / 2), Art.std(0xffc107, { rough: 0.3 }), x + 0.08, y + 0.05, z, { cast: false });
  };
  const cookieTray = (c, x, y, z) => {
    const { B } = c;
    B.add(new THREE.BoxGeometry(3, 0.1, 2), Art.std(0x9e9e9e, { metal: 0.6, rough: 0.4 }), x, y + 0.05, z, { cast: false });
    for (let i = 0; i < 3; i++) for (let j = 0; j < 2; j++) {
      B.add(new THREE.CylinderGeometry(0.38, 0.38, 0.12, 16), Art.std(0xc8915a, { rough: 0.9 }), x - 1 + i, y + 0.16, z - 0.45 + j * 0.9, { cast: false });
      B.add(new THREE.SphereGeometry(0.06, 6, 4), Art.std(0x3e2723), x - 1 + i + 0.1, y + 0.24, z - 0.45 + j * 0.9, { cast: false });
    }
  };
  const chocolate = (c, x, y, z) => {
    const { B } = c;
    const m = Art.std(0x5d3a1a, { rough: 0.35 });
    for (let k = 0; k < 3; k++) {
      const bar = B.add(new THREE.BoxGeometry(1.6, 0.18, 0.8), m, x, y + 0.09 + k * 0.2, z, { cast: false });
      bar.rotation.y = k * 0.35;
    }
  };

  // Bir bölgeye temanın masasını koyar (üstünde o temanın yemeği). c.spot(i, w, d) boş yer bulur.
  function themeDecor(c, i) {
    const { B, style, pick, spot } = c;
    const s = (w, d) => spot(i, w, d);
    // temaya özel bir masa: üstünde o temanın yemeği
    const p = s(4.5, 3);
    if (!p) return;
    const top = 4.2;
    c.rbox(p.x - 2, top - 0.3, p.z - 1.3, p.x + 2, top, p.z + 1.3, Art.std(pick([0xffffff, 0xf8bbd0, 0xfff3c0]), { rough: 0.9 }), true, 0.1);
    for (const [dx, dz] of [[-1.7, -1], [1.7, -1], [-1.7, 1], [1.7, 1]]) B.cyl(p.x + dx, p.z + dz, 0.12, 0, top - 0.3, Art.std(0x8d8d8d, { metal: 0.6 }), false, { seg: 8 });
    const y = top;
    switch (style.key) {
      case 'pizza': pizza(c, p.x - 0.9, y, p.z); pizza(c, p.x + 1, y, p.z, 0.9); break;
      case 'pasta': cake(c, p.x, y, p.z); break;
      case 'susi': sushi(c, p.x, y, p.z - 0.4); sushi(c, p.x, y, p.z + 0.7); break;
      case 'dondurma': for (let k = 0; k < 3; k++) iceCream(c, p.x - 1.2 + k * 1.2, y, p.z); break;
      case 'corba':
        for (const dx of [-1, 1]) { B.cyl(p.x + dx, p.z, 0.7, y, y + 0.6, Art.std(0xd84315, { rough: 0.5 }), false, { rTop: 0.8 }); B.smoke(p.x + dx, y + 0.8, p.z, { color: 0xffffff, n: 4, rise: 2.5, grow: 1, drift: 0.2, period: 2.5, opacity: 0.35 }); }
        break;
      case 'mangal':
        B.box(p.x - 1.6, y, p.z - 0.8, p.x + 1.6, y + 0.15, p.z + 0.8, Art.std(0x212121, { metal: 0.5 }), false);
        for (let k = 0; k < 4; k++) B.add(new THREE.CylinderGeometry(0.06, 0.06, 1.4, 6), Art.std(0xbdbdbd, { metal: 0.6 }), p.x - 1.1 + k * 0.7, y + 0.25, p.z, { rx: Math.PI / 2, cast: false });
        B.smoke(p.x, y + 0.4, p.z, { color: 0xbdbdbd, n: 5, rise: 4, grow: 1.6, drift: 0.6, opacity: 0.3 });
        break;
      case 'kahvalti': egg(c, p.x - 0.9, y, p.z); egg(c, p.x + 0.9, y, p.z - 0.3); B.cyl(p.x + 0.4, p.z + 0.8, 0.25, y, y + 0.8, Art.glass(0xffa726, 0.75), false); break;
      case 'cikolata': chocolate(c, p.x - 0.6, y, p.z); B.cyl(p.x + 1.2, p.z, 0.5, y, y + 1.6, Art.std(0x5d3a1a, { rough: 0.3 }), false, { rTop: 0.2 }); break;
      case 'kurabiye': cookieTray(c, p.x, y, p.z); break;
    }
  }

  // Bölümün genel havası: kurabiye fırınında havada un uçuşur.
  function ambience(c) {
    if (c.style.flour) c.st.updates.push(Art.dust(c.scene, [1, 1, -17, c.X1 - 1, 20, 17], 900).userData.update);
  }

  return { STYLES, mood, themeDecor, ambience, pizza, cake };
})();
