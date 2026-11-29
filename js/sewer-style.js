'use strict';

// Kanalizasyon macera bölümlerinin temaları: Memo'nun ve kanal işçisinin kıyafeti, timsahın şapkası,
// tünelin ışığı ve bölgelere konan tema süsleri.
const SewerStyle = (() => {
  const STYLES = [
    { key: 'kasif', name: L('Kaşifler', 'The Explorers'), mood: 'lamp',
      memo: { hat: 'cap', scarf: 0x8d6e63 }, worker: { hat: 'cap' }, croc: 'cap' },
    { key: 'yagmur', name: L('Yağmur Suyu', 'Rainwater'), mood: 'cool',
      memo: { hat: 'rain' }, worker: { hat: 'rain' }, croc: 'rain' },
    { key: 'dedektif', name: L('Dedektif Memo', 'Detective Memo'), mood: 'lamp',
      memo: { glasses: 'round', scarf: 0x6d4c41 }, worker: { glasses: 'round', hat: 'cap' }, croc: 'tophat' },
    { key: 'kahraman', name: L('Süper Kahramanlar', 'Superheroes'), mood: 'cool',
      memo: { mask: 0xd32f2f, cape: 0x1565c0 }, worker: { mask: 0x1565c0, cape: 0xd32f2f }, croc: null },
    { key: 'kovboy', name: L('Vahşi Batı Kanalı', 'Wild West Sewer'), mood: 'lamp',
      memo: { hat: 'cowboy', scarf: 0xd32f2f }, worker: { hat: 'cowboy', scarf: 0xd32f2f }, croc: 'cowboy' },
    { key: 'grafiti', name: L('Grafiti Tüneli', 'Graffiti Tunnel'), mood: 'neon',
      memo: { hat: 'cap', glasses: 'sun' }, worker: { hat: 'cap', glasses: 'sun' }, croc: 'cap' },
    { key: 'vampir', name: L('Vampir Gecesi', 'Vampire Night'), mood: 'spooky',
      memo: { hat: 'tophat', cape: 0xb71c1c }, worker: { hat: 'tophat', cape: 0x212121 }, croc: 'tophat' },
    { key: 'farekral', name: L('Fare Kralı\'nın Sarayı', 'The Rat King\'s Palace'), mood: 'gold',
      memo: { hat: 'crown', cape: 0x6a1b9a }, worker: { hat: 'crown' }, croc: 'crown' },
    { key: 'buz', name: L('Buzlu Kanal', 'The Frozen Sewer'), mood: 'ice',
      memo: { hat: 'beanie', scarf: 0x1e88e5 }, worker: { hat: 'beanie', scarf: 0x1e88e5 }, croc: 'beanie' },
  ];

  // Tünelin ışığı: ortam ışığı, lambaların rengi ve gücü, arka plan; spots: renkli dönen spotlar.
  function mood(style) {
    switch (style.mood) {
      case 'cool': return { hemi: [0xb8d8f0, 0x203040, 1.05], lamp: 0xd8ecff, lampI: 260, bg: 0x0a1218 };
      case 'neon': return { hemi: [0x9a8ac8, 0x101828, 0.8], lamp: 0xff6ad8, lampI: 240, bg: 0x08080f, spots: true };
      case 'spooky': return { hemi: [0x8a7ab8, 0x1a1020, 0.75], lamp: 0xb57cff, lampI: 260, bg: 0x0a0612 };
      case 'gold': return { hemi: [0xffe6b0, 0x4a3a20, 1.1], lamp: 0xffc040, lampI: 280, bg: 0x1a140a };
      case 'ice': return { hemi: [0xe6f4ff, 0x506080, 1.35], lamp: 0xeaf6ff, lampI: 220, bg: 0x182430 };
      default: return { hemi: [0xd0e4c4, 0x2a3020, 1.05], lamp: 0xffc070, lampI: 270, bg: 0x0c1410 };
    }
  }

  const cache = {};
  const graffitiTex = () => cache.graf || (cache.graf = Art.canvasTex(512, 256, (g, w, h) => {
    g.fillStyle = '#5f6a5a'; g.fillRect(0, 0, w, h);
    const cols = ['#ff4fd8', '#00e5ff', '#ffea00', '#69f0ae', '#ff7043'];
    for (let k = 0; k < 14; k++) {
      g.strokeStyle = cols[k % cols.length]; g.lineWidth = 8 + Math.random() * 10; g.lineCap = 'round';
      g.beginPath(); g.moveTo(Math.random() * w, Math.random() * h);
      g.bezierCurveTo(Math.random() * w, Math.random() * h, Math.random() * w, Math.random() * h, Math.random() * w, Math.random() * h);
      g.stroke();
    }
    g.font = 'bold 84px Impact, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.lineWidth = 10; g.strokeStyle = '#111111'; g.strokeText('MEMO', w / 2, h / 2);
    g.fillStyle = '#ffea00'; g.fillText('MEMO', w / 2, h / 2);
  }));
  const posterTex = (title, sub) => cache['p' + title] || (cache['p' + title] = Art.canvasTex(256, 320, (g, w, h) => {
    g.fillStyle = '#e8d3a2'; g.fillRect(0, 0, w, h);
    g.strokeStyle = '#6d4c2a'; g.lineWidth = 8; g.strokeRect(10, 10, w - 20, h - 20);
    g.fillStyle = '#4e342e'; g.textAlign = 'center';
    g.font = 'bold 44px Georgia, serif'; g.fillText(title, w / 2, 70);
    g.font = '64px serif'; g.fillText('🐠', w / 2, 170);
    g.font = 'bold 28px Georgia, serif'; g.fillText(sub, w / 2, 260);
  }));

  // Fare (kralın tahtında oturan): gri gövde, pembe kulaklar, uzun kuyruk.
  function rat(c, x, y, z, { crown = false, scale = 1 } = {}) {
    const { B, scene } = c;
    const g = new THREE.Group();
    g.position.set(x, y, z);
    g.scale.setScalar(scale);
    scene.add(g);
    const grey = Art.std(0x7d7d7d, { rough: 0.8 });
    B.add(new THREE.SphereGeometry(0.6, 14, 10), grey, 0, 0.6, 0, { parent: g }).scale.set(0.9, 1.1, 0.9);
    B.add(new THREE.SphereGeometry(0.4, 12, 10), grey, 0, 1.45, 0.15, { parent: g });
    for (const s of [-1, 1]) {
      B.add(new THREE.CircleGeometry(0.22, 14), Art.std(0xffb6c1, { side: THREE.DoubleSide }), s * 0.28, 1.8, 0.1, { parent: g, cast: false });
      B.add(new THREE.SphereGeometry(0.06, 8, 6), Art.std(0x111111), s * 0.15, 1.55, 0.5, { parent: g, cast: false });
    }
    B.add(new THREE.SphereGeometry(0.07, 8, 6), Art.std(0xff6f91), 0, 1.4, 0.56, { parent: g, cast: false });
    B.add(new THREE.CylinderGeometry(0.04, 0.02, 1.6, 6), Art.std(0xffb6c1), 0, 0.2, -0.9, { parent: g, rx: 1.3, cast: false });
    if (crown) { const h = Fish.makeHat('crown'); h.scale.setScalar(3.2); h.position.set(0, 1.75, 0.1); g.add(h); }
    return g;
  }

  // Bir bölgeye bölümün temasına göre bir süs koyar. c.spot(i, w, d) boş yer bulur.
  function themeDecor(c, i) {
    const { B, scene, st, style, pick, rr, spot } = c;
    const p = spot(i, 4, 4);
    if (!p) return;
    const wallZ = p.z > 0 ? 17.7 : -17.7, face = p.z > 0 ? Math.PI : 0;
    switch (style.key) {
      case 'kasif': {
        // kaşif kampı: halat, fener, harita
        B.add(new THREE.TorusGeometry(0.7, 0.18, 8, 20), Art.std(0xc8a165, { rough: 0.9 }), p.x - 1, 0.2, p.z, { rx: Math.PI / 2 });
        B.add(new THREE.TorusGeometry(0.5, 0.18, 8, 20), Art.std(0xc8a165, { rough: 0.9 }), p.x - 1, 0.5, p.z, { rx: Math.PI / 2 });
        c.rbox(p.x + 0.2, 0, p.z - 0.4, p.x + 1.0, 1.0, p.z + 0.4, Art.std(0x37474f, { metal: 0.5, rough: 0.4 }), true, 0.08);
        Art.lampGlow(scene, p.x + 0.6, 1.4, p.z, { color: 0xffc070, size: 2.5, opacity: 0.7 });
        B.add(new THREE.PlaneGeometry(2.6, 3.2), Art.std(0xffffff, { map: posterTex(L('HARİTA', 'MAP'), L('Altın Kâse', 'Golden Bowl')), rough: 0.9 }), p.x, 4, wallZ + (p.z > 0 ? -0.05 : 0.05), { ry: face, cast: false });
        break;
      }
      case 'yagmur': {
        // tavandaki ızgaradan dökülen yağmur suyu
        B.rain({ x0: p.x - 1.2, x1: p.x + 1.2, z0: p.z - 1.2, z1: p.z + 1.2, y0: 0, y1: 20, n: 160, speed: 30 });
        B.add(new THREE.CircleGeometry(1.6, 24), Art.std(0x3a4a50, { rough: 0.2 }), p.x, 0.03, p.z, { rx: -Math.PI / 2, cast: false });
        Art.lampGlow(scene, p.x, 20, p.z, { color: 0xcfe8ff, size: 4, opacity: 0.4 });
        break;
      }
      case 'dedektif': {
        // büyüteç ve yerde balık izleri
        const g = new THREE.Group();
        g.position.set(p.x, 1.6, p.z);
        g.rotation.z = 0.5;
        scene.add(g);
        B.add(new THREE.TorusGeometry(0.9, 0.14, 10, 28), Art.std(0x5d4037, { rough: 0.4 }), 0, 0, 0, { parent: g });
        B.add(new THREE.CircleGeometry(0.85, 24), Art.glass(0xd8f0ff, 0.35), 0, 0, 0, { parent: g, cast: false });
        B.add(new THREE.CylinderGeometry(0.12, 0.12, 1.6, 8), Art.std(0x5d4037), 0, -1.7, 0, { parent: g });
        for (let k = 0; k < 6; k++) B.add(new THREE.CircleGeometry(0.22, 10), Art.std(0x2a3a2a, { rough: 1 }), p.x - 3 + k * 0.9, 0.03, p.z + Math.sin(k) * 0.4, { rx: -Math.PI / 2, cast: false });
        break;
      }
      case 'kahraman': {
        // duvarda kahraman işareti
        const sig = Art.lampGlow(scene, p.x, 9, wallZ + (p.z > 0 ? -0.3 : 0.3), { color: 0xffea00, size: 6, opacity: 0.55 });
        B.add(new THREE.CircleGeometry(1.4, 24), new THREE.MeshBasicMaterial({ color: 0x111111 }), p.x, 9, wallZ + (p.z > 0 ? -0.1 : 0.1), { ry: face, cast: false });
        st.updates.push(() => { sig.material.opacity = 0.4 + Math.sin(st.time * 2) * 0.15; });
        break;
      }
      case 'kovboy': {
        // saksıda kaktüs ve "aranıyor" afişi
        const green = Art.std(0x4caf50, { rough: 0.7 });
        B.cyl(p.x, p.z, 0.8, 0, 0.9, Art.std(0xbf6a3a, { rough: 0.8 }), true, { seg: 14 });
        B.add(new THREE.CapsuleGeometry(0.45, 2.2, 6, 12), green, p.x, 2.4, p.z);
        for (const s of [-1, 1]) {
          B.add(new THREE.CapsuleGeometry(0.25, 0.7, 6, 10), green, p.x + s * 0.8, 2.6, p.z, { rz: s * -1.2 });
          B.add(new THREE.CapsuleGeometry(0.25, 0.6, 6, 10), green, p.x + s * 1.1, 3.1, p.z);
        }
        B.add(new THREE.PlaneGeometry(2.6, 3.2), Art.std(0xffffff, { map: posterTex(L('ARANIYOR', 'WANTED'), L('Balık Memo', 'Memo the Fish')), rough: 0.9 }), p.x, 4.5, wallZ + (p.z > 0 ? -0.05 : 0.05), { ry: face, cast: false });
        break;
      }
      case 'grafiti': {
        // duvarda grafiti, yerde sprey kutuları
        B.add(new THREE.PlaneGeometry(9, 4.5), Art.std(0xffffff, { map: graffitiTex(), rough: 0.9 }), p.x, 3.5, wallZ + (p.z > 0 ? -0.05 : 0.05), { ry: face, cast: false });
        for (let k = 0; k < 3; k++) B.cyl(p.x - 1 + k * 0.9, p.z, 0.22, 0, 0.9, Art.std(pick([0xff4fd8, 0x00e5ff, 0xffea00]), { metal: 0.6, rough: 0.3 }), false, { seg: 12 });
        break;
      }
      case 'vampir': {
        // tavandan baş aşağı sarkan yarasalar ve balkabağı fenerleri
        for (let k = 0; k < 4; k++) {
          const b = new THREE.Group();
          b.position.set(p.x + rr(-2, 2), rr(15, 19), p.z + rr(-1, 1));
          scene.add(b);
          B.add(new THREE.SphereGeometry(0.35, 10, 8), Art.std(0x1a1a1a), 0, 0, 0, { parent: b });
          for (const s of [-1, 1]) B.add(new THREE.ConeGeometry(0.5, 0.9, 3), Art.std(0x1a1a1a), s * 0.45, 0.1, 0, { parent: b, rz: s * 1.2 });
          const ph = rr(0, 6);
          st.updates.push(() => { b.rotation.y = Math.sin(st.time + ph) * 0.4; });
        }
        for (let k = 0; k < 2; k++) {
          const x = p.x + (k ? 1.1 : -1.1);
          B.add(new THREE.SphereGeometry(0.8, 14, 10), Art.std(0xff8f00, { rough: 0.6, emissive: 0x7a3000, ei: 0.6 }), x, 0.65, p.z).scale.y = 0.8;
          Art.lampGlow(scene, x, 0.8, p.z, { color: 0xffa040, size: 2.4, opacity: 0.6 });
        }
        break;
      }
      case 'farekral': {
        // Fare Kralı tahtında
        const gold = Art.std(0xffc83a, { metal: 0.85, rough: 0.25 });
        c.rbox(p.x - 1.2, 0, p.z - 1, p.x + 1.2, 1.4, p.z + 1, Art.std(0x8e24aa, { rough: 0.8 }), true, 0.12);
        c.rbox(p.x - 1.2, 1.4, p.z + (p.z > 0 ? 0.6 : -1), p.x + 1.2, 4.2, p.z + (p.z > 0 ? 1 : -0.6), gold, true, 0.1);
        rat(c, p.x, 1.4, p.z, { crown: true, scale: 1.1 }).rotation.y = p.z > 0 ? Math.PI : 0;
        break;
      }
      case 'buz': {
        // tavandan buz sarkıtları ve yerde buz kristalleri
        const ice = Art.std(0xd8f0ff, { rough: 0.1, metal: 0.1 });
        for (let k = 0; k < 8; k++) B.add(new THREE.ConeGeometry(0.25, rr(1.2, 2.6), 8), ice, p.x + rr(-2, 2), 21, p.z + rr(-2, 2), { rx: Math.PI, cast: false });
        for (let k = 0; k < 3; k++) B.add(new THREE.OctahedronGeometry(rr(0.5, 0.9)), ice, p.x + rr(-1.5, 1.5), 0.5, p.z + rr(-1.5, 1.5));
        break;
      }
    }
  }

  return { STYLES, mood, themeDecor, rat };
})();
