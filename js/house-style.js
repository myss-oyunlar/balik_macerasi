'use strict';

// Ev macera bölümlerinin temaları: herkesin kıyafeti (Memo, Elif, Can, bebek, kedi), ışık,
// pencereden görünen manzara ve odalardaki tema süsleri. Bir de bütün odalara gelen ortak
// görsel ayrıntılar: lambri, pervaz, perdeler, halılar, tablolar, yumuşak gölgeler.
const HouseStyle = (() => {
  const STYLES = [
    {
      key: 'parti', name: 'Doğum Günü',
      memo: { hat: 'party', bowtie: 0x1e88e5 },
      girl: { shirt: 0xff7fae, pants: 0x7e57c2, outfit: { hat: 'party' } },
      boy: { shirt: 0x42a5f5, pants: 0x2b3a67, outfit: { hat: 'party' } },
      baby: { onesie: 0xfff3a8, outfit: { hat: 'party' } },
      cat: 'party', mood: 'day', sky: ['#6fb7ec', '#e3f3ff'],
    },
    {
      key: 'korsan', name: 'Korsan Günü',
      memo: { hat: 'pirate', eyepatch: true, shirt: 0xf5f5f5 },
      girl: { shirt: 0xffffff, pants: 0x1d2a4a, outfit: { hat: 'pirate' } },
      boy: { shirt: 0xc62828, pants: 0x3e2723, outfit: { hat: 'pirate', eyepatch: true } },
      baby: { onesie: 0xffffff, outfit: { hat: 'pirate' } },
      cat: 'pirate', mood: 'warm', sky: ['#4f8fc0', '#f7d7a0'],
    },
    {
      key: 'kovboy', name: 'Kovboy Günü',
      memo: { hat: 'cowboy', scarf: 0xd32f2f },
      girl: { shirt: 0x5c8dd6, pants: 0x8a5a2b, outfit: { hat: 'cowboy', scarf: 0xd32f2f } },
      boy: { shirt: 0xc1532b, pants: 0x2c4a7a, outfit: { hat: 'cowboy', scarf: 0xffd23f } },
      baby: { onesie: 0xf0d9a8, outfit: { hat: 'cowboy' } },
      cat: 'cowboy', mood: 'warm', sky: ['#e8955a', '#ffe2b0'],
    },
    {
      key: 'kahraman', name: 'Süper Kahramanlar',
      memo: { cape: 0xd32f2f, mask: 0x1565c0 },
      girl: { shirt: 0x7b1fa2, pants: 0x4a148c, outfit: { cape: 0xffd23f, mask: 0x7b1fa2 } },
      boy: { shirt: 0x1565c0, pants: 0xc62828, outfit: { cape: 0xd32f2f, mask: 0x0d47a1 } },
      baby: { onesie: 0x1565c0, outfit: { mask: 0xd32f2f } },
      cat: null, mood: 'day', sky: ['#4a7fd0', '#cfe6ff'],
    },
    {
      key: 'siyah', name: 'Siyah Gece Partisi',
      memo: { shirt: 0x111111, glasses: 'sun' },
      girl: { shirt: 0x151515, pants: 0x111111, hair: 0x111111, shoes: 0x111111, outfit: { glasses: 'sun' } },
      boy: { shirt: 0x151515, pants: 0x222222, shoes: 0x111111, outfit: { glasses: 'sun' } },
      baby: { onesie: 0x1a1a1a, outfit: { glasses: 'sun' } },
      cat: null, mood: 'night', sky: ['#060912', '#1a2240'],
    },
    {
      key: 'kis', name: 'Karlı Kış Günü',
      memo: { hat: 'beanie', scarf: 0xd84343 },
      girl: { shirt: 0xd84343, pants: 0x37474f, outfit: { hat: 'beanie', scarf: 0x43a047 } },
      boy: { shirt: 0x43a047, pants: 0x37474f, outfit: { hat: 'beanie', scarf: 0xd84343 } },
      baby: { onesie: 0xe3f2fd, outfit: { hat: 'beanie' } },
      cat: 'beanie', mood: 'snow', sky: ['#a9b9c9', '#e8eef2'],
    },
    {
      key: 'uzay', name: 'Uzay Macerası',
      memo: { hat: 'helmet' },
      girl: { shirt: 0xeeeeee, pants: 0xcfd8dc, shoes: 0x90a4ae, outfit: { hat: 'helmet' } },
      boy: { shirt: 0xeeeeee, pants: 0xcfd8dc, shoes: 0x90a4ae, outfit: { hat: 'helmet' } },
      baby: { onesie: 0xeeeeee, outfit: { hat: 'helmet' } },
      cat: null, mood: 'space', sky: ['#05040f', '#1b1240'],
    },
    {
      key: 'sato', name: 'Şato Şenliği',
      memo: { hat: 'crown', cape: 0x6a1b9a },
      girl: { shirt: 0xf48fb1, pants: 0xec407a, outfit: { hat: 'crown', cape: 0x7b1fa2 } },
      boy: { shirt: 0x5e35b1, pants: 0x311b92, outfit: { hat: 'crown', cape: 0xc62828 } },
      baby: { onesie: 0xfce4ec, outfit: { hat: 'crown' } },
      cat: 'crown', mood: 'warm', sky: ['#7a9fd8', '#f3e0ff'],
    },
    {
      key: 'plaj', name: 'Evde Plaj Günü',
      memo: { hat: 'sunhat', glasses: 'sun', lei: true },
      girl: { shirt: 0xffeb3b, pants: 0x26c6da, outfit: { hat: 'sunhat', glasses: 'sun', lei: true } },
      boy: { shirt: 0xff7043, pants: 0x26a69a, outfit: { glasses: 'sun', lei: true } },
      baby: { onesie: 0xffeb3b, outfit: { hat: 'sunhat' } },
      cat: 'sunhat', mood: 'sunny', sky: ['#3fb0f0', '#c8f0ff'],
    },
  ];

  const rnd = Art.rnd;
  const cache = {};
  const once = (k, f) => cache[k] || (cache[k] = f());

  // ---------- dokular ----------
  const blobTex = () => once('blob', () => Art.canvasTex(128, 128, (g, w, h) => {
    const gr = g.createRadialGradient(64, 64, 0, 64, 64, 64);
    gr.addColorStop(0, 'rgba(0,0,0,0.55)'); gr.addColorStop(0.6, 'rgba(0,0,0,0.25)'); gr.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = gr; g.fillRect(0, 0, w, h);
  }));
  const panelTex = (col) => once('panel' + col, () => Art.canvasTex(256, 128, (g, w, h) => {
    g.fillStyle = col; g.fillRect(0, 0, w, h);
    for (let x = 8; x < w; x += 64) {
      g.strokeStyle = 'rgba(0,0,0,0.18)'; g.lineWidth = 3; g.strokeRect(x, 14, 50, h - 28);
      g.strokeStyle = 'rgba(255,255,255,0.35)'; g.lineWidth = 2; g.strokeRect(x + 3, 17, 50, h - 28);
    }
  }, { repeat: [6, 1] }));
  // pencereden görünen manzara
  function outsideTex(style) {
    return once('out' + style.key, () => Art.canvasTex(256, 192, (g, w, h) => {
      const gr = g.createLinearGradient(0, 0, 0, h);
      gr.addColorStop(0, style.sky[0]); gr.addColorStop(1, style.sky[1]);
      g.fillStyle = gr; g.fillRect(0, 0, w, h);
      if (style.mood === 'night' || style.mood === 'space') {
        for (let i = 0; i < 120; i++) { g.fillStyle = `rgba(255,255,255,${Math.random()})`; g.fillRect(Math.random() * w, Math.random() * h * 0.8, 1.5, 1.5); }
        g.fillStyle = '#fff6d0'; g.beginPath(); g.arc(w * 0.75, h * 0.25, 18, 0, 7); g.fill();
        if (style.mood === 'space') { g.fillStyle = '#e57373'; g.beginPath(); g.arc(w * 0.25, h * 0.35, 26, 0, 7); g.fill(); g.strokeStyle = '#ffd180'; g.lineWidth = 4; g.beginPath(); g.ellipse(w * 0.25, h * 0.35, 44, 10, -0.3, 0, 7); g.stroke(); }
      } else {
        g.fillStyle = style.mood === 'warm' ? '#ffd27a' : '#fff3b0'; g.beginPath(); g.arc(w * 0.78, h * 0.25, 20, 0, 7); g.fill();
        g.fillStyle = 'rgba(255,255,255,0.85)';
        for (let i = 0; i < 4; i++) { const x = Math.random() * w, y = 20 + Math.random() * 50; g.beginPath(); g.ellipse(x, y, 26, 10, 0, 0, 7); g.ellipse(x + 18, y - 6, 18, 9, 0, 0, 7); g.fill(); }
      }
      // ufukta tepeler ve ağaçlar (karlıysa beyaz)
      g.fillStyle = style.mood === 'snow' ? '#f4f8fb' : style.mood === 'night' ? '#0e1424' : style.mood === 'space' ? '#1a1030' : '#6fae5a';
      g.beginPath(); g.moveTo(0, h);
      for (let x = 0; x <= w; x += 16) g.lineTo(x, h * 0.72 + Math.sin(x * 0.03) * 10);
      g.lineTo(w, h); g.fill();
      if (style.mood === 'sunny') { g.fillStyle = '#2f9fd8'; g.fillRect(0, h * 0.8, w, h * 0.2); }
      if (style.mood === 'snow') { g.fillStyle = 'rgba(255,255,255,0.9)'; for (let i = 0; i < 160; i++) g.fillRect(Math.random() * w, Math.random() * h, 2, 2); }
    }));
  }
  function paintingTex(seed) {
    return once('paint' + seed, () => Art.canvasTex(160, 120, (g, w, h) => {
      const kinds = ['fish', 'sun', 'boat', 'flower'];
      const k = kinds[seed % 4];
      const gr = g.createLinearGradient(0, 0, 0, h);
      gr.addColorStop(0, ['#8fd3f4', '#ffd194', '#a1c4fd', '#fbc2eb'][seed % 4]); gr.addColorStop(1, ['#2a7fb8', '#ff8a5b', '#5a7fd8', '#a6c1ee'][seed % 4]);
      g.fillStyle = gr; g.fillRect(0, 0, w, h);
      if (k === 'fish') { g.fillStyle = '#ff8a2a'; g.beginPath(); g.ellipse(80, 60, 34, 18, 0, 0, 7); g.fill(); g.beginPath(); g.moveTo(110, 60); g.lineTo(135, 42); g.lineTo(135, 78); g.fill(); g.fillStyle = '#fff'; g.fillRect(70, 44, 6, 32); }
      if (k === 'sun') { g.fillStyle = '#fff0a0'; g.beginPath(); g.arc(80, 55, 24, 0, 7); g.fill(); g.fillStyle = '#7a4a8a'; g.fillRect(0, 85, w, 35); }
      if (k === 'boat') { g.fillStyle = '#7a4a2a'; g.beginPath(); g.moveTo(40, 80); g.lineTo(120, 80); g.lineTo(105, 95); g.lineTo(55, 95); g.fill(); g.fillStyle = '#fff'; g.beginPath(); g.moveTo(80, 30); g.lineTo(80, 78); g.lineTo(115, 78); g.fill(); }
      if (k === 'flower') { for (let i = 0; i < 6; i++) { g.fillStyle = '#ff6f91'; g.beginPath(); g.arc(80 + Math.cos(i) * 16, 60 + Math.sin(i) * 16, 12, 0, 7); g.fill(); } g.fillStyle = '#ffd23f'; g.beginPath(); g.arc(80, 60, 10, 0, 7); g.fill(); }
    }));
  }
  function textTex(text, bg, fg, w = 512, h = 96, font = 64) {
    return once('txt' + text + bg + fg, () => Art.canvasTex(w, h, (g) => {
      g.fillStyle = bg; g.fillRect(0, 0, w, h);
      g.fillStyle = fg; g.font = `bold ${font}px Trebuchet MS, sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle';
      g.fillText(text, w / 2, h / 2 + 4);
    }));
  }

  // ---------- ışık ----------
  // Bölümün havasına göre ortam ışığı, güneş ve oda lambalarının rengi.
  function mood(style) {
    switch (style.mood) {
      case 'night': return { hemi: [0x6a6aa8, 0x1a1020, 0.55], sun: [0x8090ff, 0.35], lamp: 0xff6fd8, lampI: 260, bg: 0x0b0d18 };
      case 'space': return { hemi: [0x7a8aff, 0x200a30, 0.6], sun: [0x9aa8ff, 0.4], lamp: 0x8fb8ff, lampI: 240, bg: 0x08061a };
      case 'snow': return { hemi: [0xe8f0ff, 0x6a5848, 1.15], sun: [0xdfe8ff, 1.5], lamp: 0xffc890, lampI: 260, bg: 0xdfe8f0 };
      case 'warm': return { hemi: [0xffe6c8, 0x6a4a30, 1.2], sun: [0xffd8a0, 2.0], lamp: 0xffc070, lampI: 230, bg: 0xf0d0a0 };
      case 'sunny': return { hemi: [0xffffff, 0x8a7a50, 1.45], sun: [0xfff6d8, 2.6], lamp: 0xfff2dc, lampI: 180, bg: 0xbfe8ff };
      default: return { hemi: [0xfff4e6, 0x6a5848, 1.25], sun: [0xfff0d8, 2.0], lamp: null, lampI: 240, bg: 0xa9c8e0 };
    }
  }

  // ---------- ortak ayrıntılar ----------
  // Bir eşyanın altına yumuşak gölge.
  function blob(scene, x, z, rx, rz = rx, y = 0.03) {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(rx * 2.4, rz * 2.4), new THREE.MeshBasicMaterial({ map: blobTex(), transparent: true, depthWrite: false, opacity: 0.9 }));
    m.rotation.x = -Math.PI / 2;
    m.position.set(x, y, z);
    m.renderOrder = 1;
    scene.add(m);
    return m;
  }

  // Odanın duvar ayrıntıları ve penceresi (yerleşimden bağımsız, her odaya)
  function roomShell(c) {
    const { B, scene, x0, RW, RD, RH, style, theme, wallCol } = c;
    const cx = x0 + RW / 2;
    const panelCol = style.mood === 'night' ? '#2a2236' : style.mood === 'space' ? '#20264a' : wallCol;
    const pm = Art.std(0xffffff, { map: panelTex(panelCol), rough: 0.7 });
    const trim = Art.std(style.mood === 'night' ? 0x3a2a4a : 0xf6f1e8, { rough: 0.5 });
    for (const zs of [-1, 1]) {
      B.add(new THREE.PlaneGeometry(RW, 7), pm, cx, 3.5, zs * (RD / 2 - 0.06), { ry: zs > 0 ? Math.PI : 0, cast: false });
      B.box(x0, 7, zs > 0 ? RD / 2 - 0.35 : -RD / 2, x0 + RW, 7.4, zs > 0 ? RD / 2 : -RD / 2 + 0.35, trim, false);
      B.box(x0, RH - 0.8, zs > 0 ? RD / 2 - 0.5 : -RD / 2, x0 + RW, RH, zs > 0 ? RD / 2 : -RD / 2 + 0.5, trim, false);
    }
    // pencere: manzara, çerçeve, pervaz ve perdeler
    const view = B.add(new THREE.PlaneGeometry(10, 8), new THREE.MeshBasicMaterial({ map: outsideTex(style), fog: false }), cx, 16, -RD / 2 + 0.05, { cast: false });
    view.renderOrder = 0;
    const frame = Art.std(0xffffff, { rough: 0.4 });
    B.box(cx - 5.4, 11.6, -RD / 2, cx + 5.4, 12, -RD / 2 + 1.4, frame, false);
    B.box(cx - 5.4, 20, -RD / 2, cx + 5.4, 20.4, -RD / 2 + 0.35, frame, false);
    for (const dx of [-5.4, -0.15, 5]) B.box(cx + dx, 12, -RD / 2, cx + dx + 0.35, 20, -RD / 2 + 0.35, frame, false);
    B.add(new THREE.PlaneGeometry(10, 8), Art.glass(0xe8f6ff, 0.12), cx, 16, -RD / 2 + 0.25, { cast: false });
    const curtainCol = { night: 0x5a2a7a, space: 0x283593, snow: 0xb71c1c, warm: 0xc06a2a, sunny: 0x00acc1 }[style.mood] || [0x5a8fb8, 0xd27aa0, 0x7aa05a][c.roomIndex % 3];
    const cg = new THREE.PlaneGeometry(3.2, 13, 20, 1);
    const cp = cg.attributes.position;
    for (let i = 0; i < cp.count; i++) cp.setZ(i, Math.sin(cp.getX(i) * 4) * 0.25);
    cg.computeVertexNormals();
    const cm = Art.std(curtainCol, { rough: 0.95, side: THREE.DoubleSide });
    for (const s of [-1, 1]) B.add(cg, cm, cx + s * 6.8, 15, -RD / 2 + 0.6, { cast: false });
    B.add(new THREE.CylinderGeometry(0.12, 0.12, 17, 8), Art.std(0x8a6a3a, { metal: 0.6, rough: 0.3 }), cx, 21.6, -RD / 2 + 0.6, { rz: Math.PI / 2 });
    // gündüz pencereden içeri ışık huzmesi
    if (style.mood !== 'night' && style.mood !== 'space') {
      const shaft = Art.lightShaft(3.5, 7, 22, { color: style.mood === 'warm' ? 0xffe0b0 : 0xe8f2ff, strength: 0.08 });
      shaft.position.set(cx, 20, -RD / 2 + 1);
      shaft.rotation.x = 0.75;
      scene.add(shaft);
    }
    // halı
    const rugCols = { night: ['#2a1a3a', '#ff4fd8'], space: ['#1a1a4a', '#7fd0ff'], snow: ['#8a2a2a', '#ffffff'], warm: ['#a0522d', '#ffd27a'], sunny: ['#f0d8a0', '#ffffff'] }[style.mood] || ['#2f6f73', '#e88a3c'];
    const rug = Art.canvasTex(256, 256, (g, w, h) => {
      g.fillStyle = rugCols[0]; g.fillRect(0, 0, w, h);
      g.strokeStyle = rugCols[1]; g.lineWidth = 10; g.strokeRect(16, 16, w - 32, h - 32);
      g.lineWidth = 4; g.strokeRect(34, 34, w - 68, h - 68);
      g.fillStyle = rugCols[1];
      for (let i = 0; i < 4; i++) { g.beginPath(); g.arc(w / 2, h / 2, 20 + i * 22, 0, 7); g.globalAlpha = 0.25 + i * 0.1; g.stroke(); }
      g.globalAlpha = 1;
    });
    B.add(new THREE.PlaneGeometry(14, 10), Art.std(0xffffff, { map: rug, rough: 1 }), x0 + RW / 2 + (c.roomIndex % 2 ? 6 : -6), 0.025, 12, { rx: -Math.PI / 2, cast: false });
    // ön duvarda iki tablo
    for (let k = 0; k < 2; k++) {
      const px = x0 + 10 + k * 20;
      B.box(px - 3.4, 13.6, RD / 2 - 0.35, px + 3.4, 18.4, RD / 2 - 0.05, Art.std(0x8a6a3a, { rough: 0.5 }), false);
      B.add(new THREE.PlaneGeometry(6, 4.2), new THREE.MeshStandardMaterial({ map: paintingTex(c.roomIndex * 2 + k), roughness: 0.8 }), px, 16, RD / 2 - 0.37, { ry: Math.PI, cast: false });
    }
    void theme;
  }

  // ---------- tema süsleri ----------
  // spot(w, d): odada (kenarlara yakın) boş bir yer bulur ve ayırır; yoksa null.
  function themeDecor(c) {
    const { B, scene, st, x0, RW, RD, RH, style, spot, roomIndex } = c;
    const fz = RD / 2;
    const glowAt = (x, y, z, col, size = 3, op = 0.5) => Art.lampGlow(scene, x, y, z, { color: col, size, opacity: op });
    const k = style.key;
    if (k === 'parti') {
      // balon kümeleri ve flama dizisi
      for (let i = 0; i < 3; i++) {
        const bx = x0 + 6 + i * 13 + rnd(-2, 2), bz = rnd(-14, 14);
        for (let j = 0; j < 4; j++) {
          const b = B.add(new THREE.SphereGeometry(1.2, 18, 14), Art.std([0xff4f9a, 0x4fc3ff, 0xffd84f, 0x7dff7a][(i + j) % 4], { rough: 0.25 }), bx + rnd(-1.2, 1.2), RH - 4 + rnd(-1, 1), bz + rnd(-1.2, 1.2), { cast: false });
          b.scale.y = 1.2;
          const ph = rnd(0, 6), y0 = b.position.y;
          st.updates.push(() => { b.position.y = y0 + Math.sin(st.time + ph) * 0.3; });
        }
      }
      for (let i = 0; i < 14; i++) {
        const tri = new THREE.Shape([new THREE.Vector2(-0.8, 0), new THREE.Vector2(0.8, 0), new THREE.Vector2(0, -1.4)]);
        B.add(new THREE.ShapeGeometry(tri), Art.std([0xff4f9a, 0x4fc3ff, 0xffd84f, 0x7dff7a][i % 4], { side: THREE.DoubleSide }), x0 + 2 + i * 2.8, RH - 3 - Math.sin(i / 13 * Math.PI) * 1.2, -fz + 0.8, { cast: false });
      }
      if (roomIndex === 0) B.add(new THREE.PlaneGeometry(16, 2.6), new THREE.MeshStandardMaterial({ map: textTex('İYİ Kİ DOĞDUN!', '#ffd84f', '#c2185b'), emissive: 0x332200 }), x0 + RW / 2, 23, -fz + 0.2, { cast: false });
      for (let i = 0; i < 2; i++) { const s = spot(2.4, 2.4); if (!s) continue; B.box(s.x - 1, 0, s.z - 1, s.x + 1, 2, s.z + 1, Art.std([0xe53935, 0x8e24aa][i], { rough: 0.5 })); B.box(s.x - 1.05, 0.8, s.z - 0.2, s.x + 1.05, 1.2, s.z + 0.2, Art.std(0xffd84f), false); blob(scene, s.x, s.z, 1.3); }
    } else if (k === 'korsan') {
      const s = spot(4, 3);
      if (s) {
        B.box(s.x - 1.8, 0, s.z - 1.2, s.x + 1.8, 2.2, s.z + 1.2, Art.std(0x7a4a22, { rough: 0.7 }));
        const lid = B.add(new THREE.CylinderGeometry(1.2, 1.2, 3.6, 16, 1, false, 0, Math.PI), Art.std(0x6a3a18), s.x, 2.2, s.z, { rz: Math.PI / 2 });
        lid.rotation.y = Math.PI / 2;
        for (let i = 0; i < 10; i++) B.add(new THREE.CylinderGeometry(0.25, 0.25, 0.08, 12), Art.std(0xffc83a, { metal: 0.9, rough: 0.2 }), s.x + rnd(-1.4, 1.4), 2.3 + rnd(0, 0.4), s.z + rnd(-0.8, 0.8), { rx: rnd(0, 1) });
        glowAt(s.x, 2.6, s.z, 0xffd84f, 4, 0.4);
        blob(scene, s.x, s.z, 2.2, 1.5);
      }
      B.add(new THREE.PlaneGeometry(6, 4), new THREE.MeshStandardMaterial({ map: textTex('☠', '#111111', '#ffffff', 192, 128, 96), side: THREE.DoubleSide }), x0 + RW - 8, 18, fz - 0.4, { ry: Math.PI, cast: false });
      for (let i = 0; i < 2; i++) { const b = spot(2.6, 2.6); if (!b) continue; B.cyl(b.x, b.z, 1.2, 0, 3, Art.std(0x8a5a2b, { rough: 0.8 }), true, { rTop: 1.0 }); for (const y of [0.6, 2.4]) B.add(new THREE.TorusGeometry(1.15, 0.08, 6, 20), Art.std(0x444444, { metal: 0.6 }), b.x, y, b.z, { rx: Math.PI / 2 }); blob(scene, b.x, b.z, 1.5); }
    } else if (k === 'kovboy') {
      for (let i = 0; i < 2; i++) {
        const s = spot(2.4, 2.4); if (!s) continue;
        B.cyl(s.x, s.z, 1, 0, 1.2, Art.std(0xb5652d), true);
        const green = Art.std(0x4c8c3a, { rough: 0.8 });
        B.add(new THREE.CapsuleGeometry(0.5, 3, 4, 10), green, s.x, 3, s.z);
        B.add(new THREE.CapsuleGeometry(0.3, 1, 4, 8), green, s.x + 0.8, 3.4, s.z, { rz: -0.5 });
        B.add(new THREE.CapsuleGeometry(0.3, 0.8, 4, 8), green, s.x - 0.75, 2.8, s.z, { rz: 0.5 });
        blob(scene, s.x, s.z, 1.2);
      }
      const h = spot(4, 2.6);
      if (h) { B.box(h.x - 1.8, 0, h.z - 1.1, h.x + 1.8, 2.2, h.z + 1.1, Art.std(0xe8c35a, { rough: 1 })); blob(scene, h.x, h.z, 2.2, 1.4); }
      const wheel = new THREE.Group(); wheel.position.set(x0 + RW - 10, 14, fz - 0.3); scene.add(wheel);
      B.add(new THREE.TorusGeometry(2.4, 0.25, 8, 28), Art.std(0x6a3a18), 0, 0, 0, { parent: wheel });
      for (let i = 0; i < 6; i++) B.add(new THREE.BoxGeometry(0.2, 4.6, 0.2), Art.std(0x6a3a18), 0, 0, 0, { parent: wheel, rz: i * Math.PI / 6 });
    } else if (k === 'kahraman') {
      const words = ['POW!', 'ZAP!', 'BAM!'];
      for (let i = 0; i < 2; i++) B.add(new THREE.PlaneGeometry(5, 3.6), new THREE.MeshStandardMaterial({ map: textTex(words[(roomIndex + i) % 3], ['#ffd84f', '#ff5252', '#4fc3ff'][(roomIndex + i) % 3], '#1a1a1a', 256, 180, 80) }), x0 + 8 + i * 24, 10, fz - 0.1, { ry: Math.PI, cast: false });
      const s = spot(3, 2);
      if (s) { B.box(s.x - 1.2, 0, s.z - 0.2, s.x + 1.2, 6, s.z + 0.2, Art.std(0x5a4030), false); B.add(new THREE.PlaneGeometry(2.4, 3.6), Art.std(0xd32f2f, { side: THREE.DoubleSide }), s.x, 3.6, s.z + 0.3, { cast: false }); }
    } else if (k === 'siyah') {
      // neon şeritler ve disko topu
      const cols = [0xff3fd8, 0x3fe8ff, 0xb44fff];
      for (const zs of [-1, 1]) {
        const col = cols[(roomIndex + (zs > 0 ? 1 : 0)) % 3];
        const neon = B.add(new THREE.CylinderGeometry(0.12, 0.12, RW - 2, 8), new THREE.MeshBasicMaterial({ color: col }), x0 + RW / 2, RH - 2, zs * (fz - 0.7), { rz: Math.PI / 2, cast: false });
        void neon;
        const l = new THREE.PointLight(col, 90, 26, 1.6);
        l.position.set(x0 + RW / 2, RH - 3, zs * (fz - 3));
        scene.add(l);
        glowAt(x0 + RW / 2, RH - 2, zs * (fz - 0.7), col, 10, 0.25);
      }
      const ball = B.add(new THREE.IcosahedronGeometry(1.4, 2), new THREE.MeshStandardMaterial({ color: 0xffffff, metalness: 1, roughness: 0.1, flatShading: true, envMap: Art.env, envMapIntensity: 2.5 }), x0 + RW / 2, RH - 4, 4, { cast: false });
      st.updates.push((dt) => { ball.rotation.y += dt * 0.8; });
    } else if (k === 'kis') {
      // ışıklı süs zinciri, hediyeler; ilk odada şömine
      for (let i = 0; i < 18; i++) {
        const col = [0xff5252, 0xffd84f, 0x69f0ae, 0x40c4ff][i % 4];
        const x = x0 + 1.5 + i * 2.1, y = RH - 2.5 - Math.sin(i / 17 * Math.PI) * 1.5;
        B.add(new THREE.SphereGeometry(0.18, 8, 6), new THREE.MeshBasicMaterial({ color: col }), x, y, fz - 0.6, { cast: false });
      }
      if (roomIndex === 0) {
        const s = spot(7, 3);
        if (s) {
          B.box(s.x - 3.2, 0, s.z - 1.2, s.x + 3.2, 6, s.z + 1.2, Art.std(0xffffff, { map: Props.brickTex('#a0522d') }));
          B.box(s.x - 1.8, 0.3, s.z - 1.21, s.x + 1.8, 3.6, s.z + 0.5, new THREE.MeshBasicMaterial({ color: 0x1a0a05 }), false);
          const fire = B.add(new THREE.ConeGeometry(0.9, 2, 10), new THREE.MeshBasicMaterial({ color: 0xff8a30 }), s.x, 1.4, s.z - 0.6, { cast: false });
          const fl = new THREE.PointLight(0xff8a30, 60, 18, 1.6); fl.position.set(s.x, 2, s.z - 2.5); scene.add(fl);
          const g = glowAt(s.x, 1.6, s.z - 1.6, 0xff8a30, 5, 0.6);
          st.updates.push(() => { const f = 0.85 + Math.sin(st.time * 13) * 0.08 + Math.sin(st.time * 7.3) * 0.07; fire.scale.set(f, f * 1.1, f); fl.intensity = 60 * f; g.material.opacity = 0.5 * f; });
        }
      }
      for (let i = 0; i < 2; i++) { const s = spot(2.4, 2.4); if (!s) continue; B.box(s.x - 1, 0, s.z - 1, s.x + 1, 1.8, s.z + 1, Art.std([0x43a047, 0xd84343][i], { rough: 0.5 })); B.box(s.x - 1.05, 0, s.z - 0.15, s.x + 1.05, 1.85, s.z + 0.15, Art.std(0xffd84f), false); blob(scene, s.x, s.z, 1.3); }
    } else if (k === 'uzay') {
      // tavandan sarkan gezegenler ve tavanda yıldızlar
      const pcols = [0xe57373, 0x64b5f6, 0xffd54f, 0x81c784];
      for (let i = 0; i < 3; i++) {
        const px = x0 + 7 + i * 13, pz = rnd(-12, 12), r = rnd(1, 1.8);
        B.add(new THREE.CylinderGeometry(0.03, 0.03, 5, 4), Art.std(0xcccccc), px, RH - 2.5, pz, { cast: false });
        const p = B.add(new THREE.SphereGeometry(r, 20, 14), Art.std(pcols[(roomIndex + i) % 4], { rough: 0.6, emissive: pcols[(roomIndex + i) % 4], ei: 0.2 }), px, RH - 5 - r, pz, { cast: false });
        if (i % 2 === 0) B.add(new THREE.TorusGeometry(r * 1.6, 0.08, 6, 30), Art.std(0xffe0a0), px, RH - 5 - r, pz, { rx: 1.2, cast: false });
        st.updates.push((dt) => { p.rotation.y += dt * 0.4; });
      }
      const n = 160, pos = new Float32Array(n * 3);
      for (let i = 0; i < n; i++) pos.set([x0 + rnd(0, RW), RH - 0.1, rnd(-fz, fz)], i * 3);
      const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
      scene.add(new THREE.Points(geo, new THREE.PointsMaterial({ color: 0xffffff, size: 0.35, map: Art.glow(), transparent: true, depthWrite: false })));
    } else if (k === 'sato') {
      // sancaklar ve şamdanlar
      for (let i = 0; i < 3; i++) {
        const bx = x0 + 7 + i * 13;
        B.add(new THREE.PlaneGeometry(3, 7), new THREE.MeshStandardMaterial({ map: textTex('♛', ['#b71c1c', '#1a237e', '#4a148c'][(i + roomIndex) % 3], '#ffd84f', 96, 224, 80), side: THREE.DoubleSide }), bx, 18, fz - 0.4, { ry: Math.PI, cast: false });
      }
      for (let i = 0; i < 2; i++) {
        const s = spot(1.6, 1.6); if (!s) continue;
        const gold = Art.std(0xffc83a, { metal: 0.9, rough: 0.25 });
        B.cyl(s.x, s.z, 0.6, 0, 0.3, gold, true);
        B.cyl(s.x, s.z, 0.15, 0.3, 5, gold, true);
        B.add(new THREE.CylinderGeometry(0.25, 0.25, 1.2, 10), Art.std(0xfff8e1), s.x, 5.6, s.z);
        B.add(new THREE.ConeGeometry(0.18, 0.5, 8), new THREE.MeshBasicMaterial({ color: 0xffb030 }), s.x, 6.5, s.z, { cast: false });
        glowAt(s.x, 6.5, s.z, 0xffb030, 3, 0.6);
      }
    } else if (k === 'plaj') {
      const s = spot(6, 6);
      if (s) {
        B.cyl(s.x, s.z, 0.12, 0, 9, Art.std(0xffffff), false);
        const um = B.add(new THREE.ConeGeometry(4.5, 1.6, 12, 1, true), new THREE.MeshStandardMaterial({ map: once('umb', () => Art.canvasTex(128, 16, (g, w, h) => { for (let i = 0; i < 12; i++) { g.fillStyle = i % 2 ? '#ff5252' : '#ffffff'; g.fillRect(i * w / 12, 0, w / 12, h); } })), side: THREE.DoubleSide }), s.x, 9, s.z, { cast: true });
        void um;
        blob(scene, s.x, s.z, 4);
      }
      for (let i = 0; i < 2; i++) {
        const b = spot(2, 2); if (!b) continue;
        const tex = once('ball', () => Art.canvasTex(128, 64, (g, w, h) => { const c = ['#ff5252', '#ffffff', '#40c4ff', '#ffd84f', '#ffffff', '#69f0ae']; c.forEach((col, k) => { g.fillStyle = col; g.fillRect(k * w / 6, 0, w / 6, h); }); }));
        B.add(new THREE.SphereGeometry(0.9, 20, 14), new THREE.MeshStandardMaterial({ map: tex, roughness: 0.4 }), b.x, 0.9, b.z);
        blob(scene, b.x, b.z, 1);
      }
      B.add(new THREE.CapsuleGeometry(1, 7, 4, 12), Art.std(0x26c6da, { rough: 0.3 }), x0 + RW - 3, 5, fz - 1.5, { rz: 0.15 }).scale.z = 0.2;
    }
  }

  return { STYLES, mood, blob, roomShell, themeDecor };
})();
