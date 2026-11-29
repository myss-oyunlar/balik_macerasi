'use strict';

// Parti macera bölümlerinin temaları: Memo'nun, misafir çocukların ve palyaçonun kıyafeti,
// salonun ışığı ve bölgelere konan tema süsleri.
const PartyStyle = (() => {
  const STYLES = [
    {
      key: 'dogumgunu', name: L('Doğum Günü Partisi', 'Birthday Party'), mood: 'bright',
      memo: { hat: 'party', bowtie: 0x1e88e5 },
      girl: { shirt: 0xff7fae, pants: 0x7e57c2, outfit: { hat: 'party' } }, boy: { shirt: 0x42a5f5, pants: 0x2b3a67, outfit: { hat: 'party' } },
      clown: { hat: 'party' },
    },
    {
      key: 'disko', name: L('Disko Gecesi', 'Disco Night'), mood: 'disco',
      memo: { glasses: 'sun', bowtie: 0xff4fd8 },
      girl: { shirt: 0xff4fd8, pants: 0x212121, outfit: { glasses: 'sun' } }, boy: { shirt: 0x00e5ff, pants: 0x212121, outfit: { glasses: 'sun' } },
      clown: { glasses: 'sun' },
    },
    {
      key: 'maskeli', name: L('Maskeli Balo', 'Masked Ball'), mood: 'evening',
      memo: { mask: 0x7b1fa2, cape: 0x4a148c },
      girl: { shirt: 0xb39ddb, pants: 0x4a148c, outfit: { mask: 0xffd23f } }, boy: { shirt: 0x1a237e, pants: 0x212121, outfit: { mask: 0xe53935, cape: 0x212121 } },
      clown: { mask: 0x7b1fa2 },
    },
    {
      key: 'pijama', name: L('Pijama Partisi', 'Pajama Party'), mood: 'night',
      memo: { hat: 'beanie', shirt: 0x90caf9 },
      girl: { shirt: 0xf8bbd0, pants: 0xf8bbd0, outfit: { hat: 'beanie' } }, boy: { shirt: 0xa5d6a7, pants: 0xa5d6a7, outfit: { hat: 'beanie' } },
      clown: { hat: 'beanie' },
    },
    {
      key: 'sihirbaz', name: L('Sihirbaz Şovu', 'Magic Show'), mood: 'evening',
      memo: { hat: 'tophat', cape: 0x6a1b9a },
      girl: { shirt: 0x7e57c2, pants: 0x311b92, outfit: { cape: 0xffd23f } }, boy: { shirt: 0x283593, pants: 0x212121, outfit: { hat: 'tophat', cape: 0xc62828 } },
      clown: { hat: 'tophat' },
    },
    {
      key: 'hawaii', name: L('Hawaii Partisi', 'Hawaiian Party'), mood: 'sunny',
      memo: { hat: 'sunhat', lei: true },
      girl: { shirt: 0xffeb3b, pants: 0x26c6da, outfit: { lei: true, hat: 'flowers' } }, boy: { shirt: 0xff7043, pants: 0x26a69a, outfit: { lei: true, glasses: 'sun' } },
      clown: { lei: true, hat: 'sunhat' },
    },
    {
      key: 'korsan', name: L('Korsan Kostüm Partisi', 'Pirate Costume Party'), mood: 'warm',
      memo: { hat: 'pirate', eyepatch: true },
      girl: { shirt: 0xffffff, pants: 0x1d2a4a, outfit: { hat: 'pirate' } }, boy: { shirt: 0xc62828, pants: 0x3e2723, outfit: { hat: 'pirate', eyepatch: true } },
      clown: { hat: 'pirate' },
    },
    {
      key: 'prenses', name: L('Prenses Balosu', 'Princess Ball'), mood: 'pastel',
      memo: { hat: 'crown', cape: 0xf48fb1 },
      girl: { shirt: 0xf48fb1, pants: 0xec407a, outfit: { hat: 'crown', cape: 0xce93d8 } }, boy: { shirt: 0x5e35b1, pants: 0x311b92, outfit: { hat: 'crown', cape: 0x1e88e5 } },
      clown: { hat: 'crown' },
    },
    {
      key: 'yilbasi', name: L('Yılbaşı Partisi', 'New Year\'s Party'), mood: 'night',
      memo: { hat: 'beanie', scarf: 0xd32f2f },
      girl: { shirt: 0xd32f2f, pants: 0x1b5e20, outfit: { hat: 'beanie', scarf: 0xffffff } }, boy: { shirt: 0x1b5e20, pants: 0x37474f, outfit: { hat: 'beanie', scarf: 0xd32f2f } },
      clown: { hat: 'beanie', scarf: 0xd32f2f },
    },
  ];

  // Salonun ışığı: ortam ışığı, lambaların rengi ve gücü, arka plan; disco: renkli dönen spotlar.
  function mood(style) {
    switch (style.mood) {
      case 'disco': return { hemi: [0x6a5ab8, 0x1a1020, 0.55], lamp: 0xff6fe0, lampI: 200, bg: 0x0a0812, spots: true };
      case 'evening': return { hemi: [0x9a8ab8, 0x2a1a20, 0.8], lamp: 0xffb070, lampI: 280, bg: 0x140f18, spots: true };
      case 'night': return { hemi: [0x7a8ac8, 0x1a1420, 0.7], lamp: 0xffd89a, lampI: 260, bg: 0x0b1024 };
      case 'sunny': return { hemi: [0xffffff, 0x8a7a50, 1.45], lamp: 0xfff2dc, lampI: 200, bg: 0x2a2a20 };
      case 'warm': return { hemi: [0xffe6c8, 0x6a4a30, 1.15], lamp: 0xffc070, lampI: 260, bg: 0x1e1610 };
      case 'pastel': return { hemi: [0xfff0f6, 0x8a7a90, 1.35], lamp: 0xfff2fa, lampI: 230, bg: 0x2a2228 };
      default: return { hemi: [0xffffff, 0x8a8a90, 1.35], lamp: 0xfff6e8, lampI: 230, bg: 0x22262a };
    }
  }

  // Bir bölgeye bölümün temasına göre bir süs koyar. c.spot(i, w, d) boş yer bulur.
  function themeDecor(c, i) {
    const { B, scene, st, style, pick, spot } = c;
    const p = spot(i, 4, 4);
    if (!p) return;
    switch (style.key) {
      case 'dogumgunu': {
        // hediye kulesi
        for (let k = 0; k < 3; k++) {
          const s = 1.6 - k * 0.4, y = k * 1.4;
          c.rbox(p.x - s, y, p.z - s, p.x + s, y + 1.4, p.z + s, Art.std(pick([0xe53935, 0x1e88e5, 0xffd23f, 0x8e24aa]), { rough: 0.5 }), true, 0.1);
        }
        break;
      }
      case 'disko': {
        // yerde dönen renkli ışık halkaları
        const rings = [];
        for (let k = 0; k < 3; k++) {
          const r = B.add(new THREE.RingGeometry(0.6 + k * 0.6, 0.8 + k * 0.6, 24), new THREE.MeshBasicMaterial({ color: pick([0xff4fd8, 0x00e5ff, 0xffea00]), transparent: true, opacity: 0.6, side: THREE.DoubleSide }), p.x, 0.04, p.z, { rx: -Math.PI / 2, cast: false });
          rings.push(r);
        }
        st.updates.push(() => rings.forEach((r, k) => { r.material.opacity = 0.35 + Math.abs(Math.sin(st.time * 3 + k)) * 0.5; }));
        break;
      }
      case 'maskeli': {
        // standda maskeler
        B.cyl(p.x, p.z, 0.15, 0, 5, Art.std(0xd4af37, { metal: 0.8, rough: 0.3 }), true, { seg: 8 });
        for (let k = 0; k < 3; k++) {
          const m = B.add(new THREE.TorusGeometry(0.5, 0.18, 8, 20), Art.std(pick([0x7b1fa2, 0xffd23f, 0xe53935]), { metal: 0.4, rough: 0.3 }), p.x + (k - 1) * 1.2, 4.2 - Math.abs(k - 1) * 0.6, p.z);
          m.scale.set(1.4, 0.7, 1);
        }
        break;
      }
      case 'pijama': {
        // yastık yığını
        for (let k = 0; k < 4; k++) {
          const pl = B.add(new THREE.SphereGeometry(1, 14, 10), Art.std(pick([0xf8bbd0, 0xb3e5fc, 0xfff9c4, 0xc8e6c9]), { rough: 0.95 }), p.x + (k % 2) * 1.2 - 0.6, 0.5 + Math.floor(k / 2) * 0.9, p.z + (k % 2 ? 0.3 : -0.3));
          pl.scale.set(1.2, 0.45, 0.9);
        }
        break;
      }
      case 'sihirbaz': {
        // sihirbaz şapkası ve içinden tavşan
        B.cyl(p.x, p.z, 1.1, 0, 2.6, Art.std(0x1a1a1a, { rough: 0.4 }), true, { seg: 20 });
        B.cyl(p.x, p.z, 1.9, 2.6, 2.75, Art.std(0x1a1a1a, { rough: 0.4 }), false, { seg: 24 });
        const w = Art.std(0xffffff, { rough: 0.8 });
        B.add(new THREE.SphereGeometry(0.6, 14, 10), w, p.x, 3.2, p.z);
        for (const s of [-1, 1]) { const ear = B.add(new THREE.CapsuleGeometry(0.15, 0.9, 4, 8), w, p.x + s * 0.25, 4.1, p.z); ear.rotation.z = s * 0.2; }
        for (let k = 0; k < 5; k++) Art.lampGlow(scene, p.x + Math.cos(k * 1.3) * 1.5, 3 + k * 0.4, p.z + Math.sin(k * 1.3) * 1.5, { color: 0xffe066, size: 0.8, opacity: 0.8 });
        break;
      }
      case 'hawaii': {
        // tiki meşaleleri
        for (const dx of [-1.5, 1.5]) {
          B.cyl(p.x + dx, p.z, 0.15, 0, 5, Art.std(0x8a5a32, { rough: 0.9 }), true, { seg: 8 });
          B.add(new THREE.ConeGeometry(0.3, 0.8, 10), new THREE.MeshBasicMaterial({ color: 0xffa040 }), p.x + dx, 5.4, p.z, { cast: false });
          Art.lampGlow(scene, p.x + dx, 5.4, p.z, { color: 0xff9a40, size: 3, opacity: 0.6 });
        }
        break;
      }
      case 'korsan': {
        // hazine sandığı, içinde altınlar
        c.rbox(p.x - 1.4, 0, p.z - 0.9, p.x + 1.4, 1.5, p.z + 0.9, c.wood(0x6d4c2a), true, 0.1);
        for (let k = 0; k < 9; k++) B.add(new THREE.CylinderGeometry(0.25, 0.25, 0.08, 12), Art.std(0xffc83a, { metal: 0.9, rough: 0.25 }), p.x - 1 + (k % 3) * 1, 1.55 + Math.floor(k / 3) * 0.05, p.z - 0.4 + Math.floor(k / 3) * 0.4, { cast: false });
        break;
      }
      case 'prenses': {
        // şato panosu
        const pink = Art.std(0xf8bbd0, { rough: 0.6 });
        c.rbox(p.x - 1.8, 0, p.z - 0.3, p.x + 1.8, 3.5, p.z + 0.3, pink, true, 0.1);
        for (const dx of [-1.8, 1.8]) {
          B.cyl(p.x + dx, p.z, 0.6, 0, 5, pink, false, { seg: 14 });
          B.add(new THREE.ConeGeometry(0.8, 1.6, 14), Art.std(0xce93d8, { rough: 0.5 }), p.x + dx, 5.8, p.z);
        }
        break;
      }
      case 'yilbasi': {
        // ışıklı yılbaşı ağacı
        const green = Art.std(0x2e7d32, { rough: 0.8 });
        for (let k = 0; k < 3; k++) B.add(new THREE.ConeGeometry(2.2 - k * 0.6, 2.4, 16), green, p.x, 1.6 + k * 1.4, p.z);
        B.add(new THREE.CylinderGeometry(0.3, 0.3, 0.8, 8), Art.std(0x5d4037), p.x, 0.4, p.z);
        const bulbs = [];
        for (let k = 0; k < 14; k++) {
          const a = k * 1.7, h = 1 + k * 0.33, r = 2 - h * 0.33;
          bulbs.push(B.add(new THREE.SphereGeometry(0.14, 8, 6), new THREE.MeshBasicMaterial({ color: pick([0xff1744, 0xffea00, 0x00e5ff, 0xffffff]) }), p.x + Math.cos(a) * r, h + 0.5, p.z + Math.sin(a) * r, { cast: false }));
        }
        B.add(new THREE.OctahedronGeometry(0.4), Art.std(0xffd23f, { emissive: 0xffc107, ei: 1.2 }), p.x, 6.2, p.z);
        st.updates.push(() => bulbs.forEach((b, k) => { b.visible = Math.sin(st.time * 4 + k) > -0.3; }));
        c.W.addCyl(p.x, p.z, 2, 0, 6);
        break;
      }
    }
  }

  return { STYLES, mood, themeDecor };
})();
