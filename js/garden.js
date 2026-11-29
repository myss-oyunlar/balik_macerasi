'use strict';

// Bilim insanının test bahçesi: macera bölümleri (parkurlar). Memo borudan inip yağmur fıçısına düşer; çitle çevrili bahçede
// çit aralarındaki gül kemerli geçitlerden bölge bölge ilerler. Rota, kaplar, yemler ve inciler
// Adventure'dan gelir; burada bahçenin görünüşü, eşyalar, kaplar, süsler ve tehlikeler
// (karga, kedi, çim biçme robotu, Elif ile Can, köpek Karabaş) var.
const Garden = (() => {
  const GW = 40, GD = 36;                 // bölge genişliği ve derinliği
  const GATE = 4.2, HEDGE_H = 5;          // geçidin yarı genişliği, çitin (çalı) yüksekliği

  // Bölümlerin bölge sırası (1–9)
  const PLAN = [
    ['cimen', 'cicek', 'veranda'],
    ['sebze', 'kulube', 'cimen'],
    ['cicek', 'havuz', 'oyun'],
    ['veranda', 'kopek', 'cimen'],
    ['oyun', 'havuz', 'sebze', 'cicek'],
    ['kulube', 'kopek', 'sebze', 'havuz'],
    ['cimen', 'oyun', 'kopek', 'veranda'],
    ['havuz', 'cicek', 'kulube', 'kopek'],
    ['veranda', 'sebze', 'oyun', 'kopek', 'havuz'],
  ];
  const NAMES = {
    cimen: L('Çimenlik', 'Lawn'), cicek: L('Çiçek Tarhı', 'Flower Beds'), sebze: L('Sebze Bahçesi', 'Vegetable Patch'),
    havuz: L('Süs Havuzu', 'Garden Pond'), oyun: L('Oyun Köşesi', 'Play Corner'), veranda: L('Veranda', 'Deck'),
    kulube: L('Bahçe Kulübesi', 'Garden Shed'), kopek: L('Karabaş\'ın Yeri', 'Karabaş\'s Corner'),
  };
  // ground: zeminin dokusu; furn: eşyaların ana rengi
  const THEMES = {
    cimen: { ground: 'grass', furn: 0x8a5a3a },
    cicek: { ground: 'grass', furn: 0xc7bba8 },
    sebze: { ground: 'soil', furn: 0xb08a5a },
    havuz: { ground: 'grass', furn: 0xc7bba8 },
    oyun: { ground: 'sand', furn: 0xff7043 },
    veranda: { ground: 'deck', furn: 0x7a4a2a },
    kulube: { ground: 'gravel', furn: 0x9a7a52 },
    kopek: { ground: 'dirt', furn: 0x8a6a4a },
  };
  const STONE = new Set(['cicek', 'havuz']);

  // ---------- dokular ----------
  const cache = {};
  const once = (k, f) => cache[k] || (cache[k] = f());
  const soilTex = () => once('soil', () => Art.canvasTex(256, 256, (g, w, h) => {
    g.fillStyle = '#6b4a2e'; g.fillRect(0, 0, w, h);
    for (let y = 0; y < h; y += 32) { g.fillStyle = '#5a3c24'; g.fillRect(0, y, w, 12); }
    for (let i = 0; i < 2500; i++) { g.fillStyle = `rgba(${Math.random() < 0.5 ? '40,25,10' : '140,100,60'},0.25)`; g.fillRect(Math.random() * w, Math.random() * h, 2, 2); }
  }, { repeat: [5, 5] }));
  const dirtTex = () => once('dirt', () => Art.canvasTex(256, 256, (g, w, h) => {
    g.fillStyle = '#7a8a4a'; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 40; i++) {
      const x = Math.random() * w, y = Math.random() * h, r = 10 + Math.random() * 30;
      g.fillStyle = 'rgba(140,105,60,0.55)'; g.beginPath(); g.ellipse(x, y, r, r * 0.6, Math.random() * 3, 0, 7); g.fill();
    }
    for (let i = 0; i < 2500; i++) { g.fillStyle = 'rgba(40,60,20,0.2)'; g.fillRect(Math.random() * w, Math.random() * h, 2, 3); }
  }, { repeat: [5, 5] }));
  const leafTex = () => once('leaf', () => Art.canvasTex(256, 128, (g, w, h) => {
    g.fillStyle = '#3b7a34'; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 700; i++) {
      g.fillStyle = ['#2f6a2a', '#4f9a44', '#5aa84c', '#2a5a24'][i % 4];
      g.beginPath(); g.ellipse(Math.random() * w, Math.random() * h, 3 + Math.random() * 4, 2 + Math.random() * 3, Math.random() * 3, 0, 7); g.fill();
    }
  }, { repeat: [6, 1] }));
  const barkTex = () => once('bark', () => Art.canvasTex(128, 256, (g, w, h) => {
    g.fillStyle = '#6b4a2f'; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 40; i++) { g.strokeStyle = `rgba(30,18,8,${0.3 + Math.random() * 0.4})`; g.lineWidth = 2 + Math.random() * 3; const x = Math.random() * w; g.beginPath(); g.moveTo(x, 0); g.bezierCurveTo(x + 8, h * 0.3, x - 8, h * 0.6, x + 4, h); g.stroke(); }
  }, { repeat: [3, 1] }));
  const ringTex = () => once('ring', () => Art.canvasTex(128, 128, (g, w, h) => {
    g.fillStyle = '#d8b07a'; g.fillRect(0, 0, w, h);
    for (let r = 6; r < 64; r += 6) { g.strokeStyle = 'rgba(120,80,40,0.5)'; g.lineWidth = 2; g.beginPath(); g.arc(64, 64, r, 0, 7); g.stroke(); }
  }));
  const snowTex = () => once('snow', () => Art.canvasTex(256, 256, (g, w, h) => {
    g.fillStyle = '#f4f8fb'; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 60; i++) {
      const x = Math.random() * w, y = Math.random() * h, r = 12 + Math.random() * 30;
      g.fillStyle = 'rgba(170,190,215,0.18)'; g.beginPath(); g.ellipse(x, y, r, r * 0.5, Math.random() * 3, 0, 7); g.fill();
    }
    for (let i = 0; i < 1500; i++) { g.fillStyle = 'rgba(255,255,255,0.9)'; g.fillRect(Math.random() * w, Math.random() * h, 1.5, 1.5); }
  }, { repeat: [8, 8] }));
  const signTex = (text) => once('sign' + text, () => Art.canvasTex(256, 80, (g, w, h) => {
    g.fillStyle = '#8a5a32'; g.fillRect(0, 0, w, h);
    g.strokeStyle = '#5a3a1e'; g.lineWidth = 6; g.strokeRect(3, 3, w - 6, h - 6);
    g.fillStyle = '#fff6dc'; g.font = 'bold 30px Trebuchet MS, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillText(text, w / 2, h / 2 + 2);
  }));

  // ---------- bahçe, ışıklar, gökyüzü ----------
  function setup(c) {
    const { B, W, st, scene, zones, mood, X1 } = c;
    scene.background = new THREE.Color(mood.bg);
    st.airFog = new THREE.Fog(mood.fog[0], mood.fog[1], mood.fog[2]);
    B.sky(mood.sky[0], mood.sky[1]);
    const sun = B.sun({ color: mood.sun[0], intensity: mood.sun[1], pos: [X1 / 2 - 40, 80, 50], area: Math.max(60, X1 / 2 + 20), hemi: mood.hemi });
    sun.target.position.set(X1 / 2, 0, 0);

    c.brick = Art.std(0xffffff, { map: Props.brickTex('#b5643c'), rough: 0.9 });
    c.stone = Art.std(0xffffff, { map: Props.stoneTex(), rough: 0.9 });
    c.bark = Art.std(0xffffff, { map: barkTex(), rough: 0.95 });
    c.hedge = Art.std(0xffffff, { map: leafTex(), rough: 0.95 });

    // zemin: geniş çimen (karlı temada kar), her bölgenin kendi zemini
    const snowy = mood.weather === 'snow';
    const grass = snowy ? Art.std(0xffffff, { map: snowTex(), rough: 0.9 }) : Art.std(mood.grass, { map: Props.grassTex(), rough: 0.95 });
    B.add(new THREE.PlaneGeometry(X1 + 240, 260), grass, X1 / 2, -0.01, 0, { rx: -Math.PI / 2, cast: false });
    W.addBox(-120, -2, -130, X1 + 120, 0, 130);
    zones.forEach((type, i) => {
      const th = THEMES[type];
      const cx = i * GW + GW / 2;
      let mat = null;
      if (snowy && th.ground !== 'deck') return;   // karın altında kalır
      if (th.ground === 'soil') mat = Art.std(0xffffff, { map: soilTex(), rough: 1 });
      else if (th.ground === 'sand') mat = Art.std(0xffffff, { map: Art.sandTex(), rough: 1 });
      else if (th.ground === 'deck') mat = Art.std(0xffffff, { map: Props.plankTex('#a0703f'), rough: 0.7 });
      else if (th.ground === 'gravel') mat = Art.std(0xd8d0c4, { map: Props.stoneTex(), rough: 1 });
      else if (th.ground === 'dirt') mat = Art.std(mood.grass, { map: dirtTex(), rough: 1 });
      if (mat) B.add(new THREE.PlaneGeometry(GW - 1.6, GD - 1), mat, cx, 0.02, 0, { rx: -Math.PI / 2, cast: false });
    });

    // çevre: arkada ve önde çit, sağ uçta çit, solda Memo'nun evinin duvarı
    const fenceCol = mood.night ? 0xbfb8a8 : 0xf2efe6;
    B.fence(0, -GD / 2, X1, -GD / 2, 4, fenceCol);
    B.fence(0, GD / 2, X1, GD / 2, 3, fenceCol);
    B.fence(X1, -GD / 2, X1, GD / 2, 4, fenceCol);
    // görünmez yüksek duvarlar: balık bahçeden dışarı zıplayamasın
    W.addBox(-1, 0, -GD / 2 - 1, X1 + 1, 40, -GD / 2);
    W.addBox(-1, 0, GD / 2, X1 + 1, 40, GD / 2 + 1);
    W.addBox(X1, 0, -GD / 2, X1 + 1, 40, GD / 2);
    W.addBox(-1, 0, -GD / 2, 0, 40, GD / 2);
    // ev duvarı: tuğla, pencereler, kapı
    B.box(-6, 0, -GD / 2 - 2, 0, 26, GD / 2 + 2, c.brick, false);
    for (const z of [-11, 11]) {
      B.box(0, 9, z - 3, 0.3, 15, z + 3, Art.std(0xffffff, { rough: 0.5 }), false);
      B.box(0.05, 9.4, z - 2.6, 0.35, 14.6, z + 2.6, Art.glass(0xbfe6ff, 0.45), false);
    }
    B.box(0, 0, 4, 0.3, 8, 8, Art.std(0x6a3a22, { rough: 0.6 }), false);
    // yağmur borusu: çatıdan iner, dirsekle fıçının arka kenarına döner (kameranın önünü kapatmasın)
    const pipeMat = Art.std(0xbfc6cc, { rough: 0.35, metal: 0.2 });
    const PZ = -3.6;
    B.add(new THREE.CylinderGeometry(0.45, 0.45, 16.6, 14), pipeMat, 0.7, 17.7, PZ);
    B.add(new THREE.CylinderGeometry(0.45, 0.45, 6.3, 14), pipeMat, 3.85, 9.4, PZ, { rz: Math.PI / 2 });
    B.add(new THREE.CylinderGeometry(0.45, 0.45, 1.4, 14), pipeMat, 7, 8.9, PZ);
    B.add(new THREE.CylinderGeometry(0.18, 0.18, 1.2, 10), new THREE.MeshStandardMaterial({ color: 0x9fd8ff, transparent: true, opacity: 0.55 }), 7, 7.7, PZ, { cast: false });

    // bölgeler arası çalı çit ve gül kemerli geçit; bölge tabelası
    zones.forEach((type, i) => {
      const x0 = i * GW;
      if (i > 0) {
        for (const [za, zb] of [[-GD / 2, -GATE], [GATE, GD / 2]]) {
          c.rbox(x0 - 0.8, 0, za, x0 + 0.8, HEDGE_H, zb, c.hedge, true, 0.5);
          if (snowy) c.rbox(x0 - 0.9, HEDGE_H - 0.15, za, x0 + 0.9, HEDGE_H + 0.35, zb, Art.std(0xffffff, { rough: 0.9 }), false, 0.2);
        }
        const post = Art.std(0xffffff, { rough: 0.6 });
        for (const s of [-1, 1]) B.cyl(x0, s * (GATE + 0.3), 0.22, 0, 8, post, false);
        B.add(new THREE.TorusGeometry(GATE + 0.3, 0.22, 8, 28, Math.PI), post, x0, 8, 0, { ry: Math.PI / 2, cast: false });
        // kemerdeki güller
        const roses = [0xff5a7a, 0xff8fa8, 0xffffff];
        for (let k = 0; k < 12; k++) {
          const a = (k + 0.5) / 12 * Math.PI;
          B.add(new THREE.SphereGeometry(0.32, 8, 6), Art.std(roses[k % 3], { rough: 0.6 }), x0 + 0.25, 8 + Math.sin(a) * (GATE + 0.3), Math.cos(a) * (GATE + 0.3), { cast: false });
        }
      }
      // tabela: geçidin yanında, direk üstünde
      const sx = x0 + 2.2, sz = -GATE - 2.2;
      B.cyl(sx, sz, 0.15, 0, 3.4, c.wood(0x6b4a2f), false);
      B.add(new THREE.PlaneGeometry(3.6, 1.1), Art.std(0xffffff, { map: signTex(NAMES[type]), rough: 0.8 }), sx, 3.6, sz + 0.2, { cast: false });
      c.occupy(sx - 0.6, sz - 0.6, sx + 0.6, sz + 0.6);
    });

    // uzakta: ağaçlar ve komşu evler
    for (let x = -10; x < X1 + 20; x += 14) {
      B.tree(x + c.rr(-3, 3), -GD / 2 - 9 - c.rr(0, 6), c.rr(0.9, 1.3));
      B.tree(x + c.rr(-3, 3), GD / 2 + 10 + c.rr(0, 6), c.rr(0.8, 1.1));
    }
    for (let x = 10; x < X1; x += 36) {
      const col = c.pick(['#c4704f', '#d9b382', '#9fb4c8', '#e8d8b8']);
      B.box(x, 0, -60, x + 20, 14, -48, Art.std(0xffffff, { map: Props.brickTex(col), rough: 0.9 }), false);
      const roof = B.add(new THREE.ConeGeometry(15, 7, 4), Art.std(0xffffff, { map: Props.roofTex(), rough: 0.8 }), x + 10, 17.5, -54, { ry: Math.PI / 4, cast: false });
      roof.scale.set(1, 1, 0.6);
    }

    // hava: yağmur ya da kar; gece fenerleri
    if (mood.weather === 'rain') B.rain({ x0: -5, x1: X1 + 5, z0: -GD / 2, z1: GD / 2, y0: 0, y1: 32, n: 1600 });
    if (mood.weather === 'snow') B.rain({ x0: -5, x1: X1 + 5, z0: -GD / 2, z1: GD / 2, y0: 0, y1: 32, n: 1400, color: 0xffffff, opacity: 0.85, speed: 4, len: 0.22, sway: 0.6 });
    if (mood.night) zones.forEach((t, i) => { if (i > 0) GardenStyle.lantern(c, i * GW + 1.6, GATE + 2, 6); });
  }

  // Kabın altına, tepesi "top" yüksekliğinde olacak bir bahçe eşyası koyar.
  function furniture(c, x, z, half, top, theme) {
    const { B, W, scene, pick, wood, gloss, rbox } = c;
    if (top < 0.3) return;
    const hw = Math.max(half, 1.8);
    Art.blob(scene, x, z, hw + 0.6);
    const kind = STONE.has(theme) ? 'stone' : theme === 'oyun' ? 'play' : 'wood';
    const crate = theme === 'sebze' || theme === 'kulube';
    // tahta kasa: çıtalı yanlar
    const crateAt = (y0, y1, col) => {
      rbox(x - hw, y0, z - hw, x + hw, y1, z + hw, wood(col), true, 0.12);
      for (let y = y0 + 0.35; y < y1 - 0.2; y += 0.7) B.box(x - hw - 0.02, y, z + hw - 0.02, x + hw + 0.02, y + 0.1, z + hw + 0.06, Art.std(0x5a3a1e, { rough: 0.9 }), false);
    };
    if (top < 3.6) {
      if (kind === 'stone') rbox(x - hw, 0, z - hw, x + hw, top, z + hw, c.brick, true, 0.1);
      else if (kind === 'play') {
        rbox(x - hw, 0, z - hw, x + hw, top, z + hw, gloss(pick([0xff6f61, 0x4fc3f7, 0xffd54f, 0x81c784])), true, 0.35);
        B.add(new THREE.CircleGeometry(hw * 0.4, 5), Art.std(0xffffff, { rough: 0.5 }), x, top * 0.5, z + hw + 0.02, { cast: false });
      } else if (crate) crateAt(0, top, THEMES[theme].furn);
      else {
        // ağaç kütüğü: kabuklu yanlar, halkalı tepe
        B.cyl(x, z, hw * 0.95, 0, top, c.bark, true, { seg: 18 });
        B.add(new THREE.CircleGeometry(hw * 0.95, 24), Art.std(0xffffff, { map: ringTex(), rough: 0.9 }), x, top + 0.01, z, { rx: -Math.PI / 2, cast: false });
      }
    } else if (top < 6.5) {
      if (kind === 'stone') {
        // taş ayak: geniş taban, ince gövde, yuvarlak tabla
        const m = Art.std(0xd8d0c0, { rough: 0.85 });
        B.cyl(x, z, hw, 0, 0.6, m, false, { seg: 20 });
        B.cyl(x, z, hw * 0.45, 0.6, top - 0.5, m, false, { seg: 16, rTop: hw * 0.35 });
        B.cyl(x, z, hw + 0.3, top - 0.5, top, m, false, { seg: 24 });
        W.addCyl(x, z, hw + 0.3, 0, top);
      } else if (kind === 'play') {
        rbox(x - hw - 0.3, top - 0.6, z - hw - 0.3, x + hw + 0.3, top, z + hw + 0.3, gloss(pick([0xff7043, 0x7e57c2, 0x26a69a])), true, 0.25);
        for (const [dx, dz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) B.cyl(x + dx * hw, z + dz * hw, 0.3, 0, top - 0.6, gloss(0xffd54f), false, { seg: 10 });
      } else if (crate) { crateAt(0, top / 2, THEMES[theme].furn); crateAt(top / 2, top, 0xc49a5a); }
      else {
        // bahçe masası: yuvarlak tabla, orta ayak
        B.cyl(x, z, hw + 0.4, top - 0.35, top, wood(THEMES[theme].furn), false, { seg: 28 });
        B.cyl(x, z, 0.35, 0, top - 0.35, Art.std(0x3a3a3a, { metal: 0.6, rough: 0.4 }), false);
        B.cyl(x, z, 1.3, 0, 0.25, Art.std(0x3a3a3a, { metal: 0.6, rough: 0.4 }), false);
        W.addCyl(x, z, hw + 0.4, 0, top);
      }
    } else if (top < 9.8) {
      if (kind === 'stone') {
        rbox(x - hw, 0, z - hw, x + hw, top - 0.4, z + hw, c.brick, true, 0.1);
        rbox(x - hw - 0.3, top - 0.4, z - hw - 0.3, x + hw + 0.3, top, z + hw + 0.3, Art.std(0xd8d0c0, { rough: 0.85 }), true, 0.1);
      } else if (kind === 'play') {
        // kaydıraklı kule: dört direk, platform, merdiven, kaydırak
        const col = pick([0xff7043, 0x42a5f5, 0x66bb6a]);
        for (const [dx, dz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) B.cyl(x + dx * hw, z + dz * hw, 0.25, 0, top, gloss(0xffd54f), false, { seg: 10 });
        rbox(x - hw - 0.2, top - 0.5, z - hw - 0.2, x + hw + 0.2, top, z + hw + 0.2, gloss(col), true, 0.2);
        W.addBox(x - hw, 0, z - hw, x + hw, top, z + hw);
        for (let y = 1; y < top - 0.6; y += 1.2) B.box(x - hw - 0.25, y, z - 0.9, x - hw - 0.05, y + 0.15, z + 0.9, gloss(0xffffff), false);
        // kaydırak dışa doğru (çite yakın yana) iner
        const out = z >= 0 ? 1 : -1, run = Math.min(top * 0.9, GD / 2 - 1 - Math.abs(z) - hw);
        if (run > 2.5) {
          const slide = B.add(new THREE.BoxGeometry(1.8, 0.2, Math.hypot(top - 0.5, run)), gloss(pick([0xffd54f, 0xe53935])), x, (top - 0.5) / 2, z + out * (hw + run / 2), { cast: false });
          slide.rotation.x = -out * Math.atan2(top - 0.5, run);   // yüksek ucu platformda, alçak ucu dışarıda
          for (const s of [-1, 1]) {
            const rail = B.add(new THREE.BoxGeometry(0.15, 0.5, Math.hypot(top - 0.5, run)), gloss(0xffffff), x + s * 0.95, (top - 0.5) / 2 + 0.25, z + out * (hw + run / 2), { cast: false });
            rail.rotation.x = slide.rotation.x;
          }
        }
      } else crateAt(0, top, THEMES[theme].furn);
    } else {
      if (kind === 'stone') {
        rbox(x - hw, 0, z - hw, x + hw, top, z + hw, c.brick, true, 0.1);
        // sarmaşık
        const ivy = Art.std(0x3f7f3a, { flat: true, rough: 0.85 });
        for (let k = 0; k < 10; k++) B.add(new THREE.IcosahedronGeometry(0.5, 0), ivy, x + pick([-1, 1]) * (hw + 0.1), 1 + k * (top - 2) / 10, z + c.rr(-hw, hw), { cast: false });
      } else {
        // kalın ağaç gövdesi ve tepesinde tahta platform; yapraklar yanlarda
        B.cyl(x, z, hw * 0.75, 0, top - 0.4, c.bark, false, { seg: 18, rTop: hw * 0.6 });
        rbox(x - hw - 0.4, top - 0.4, z - hw - 0.4, x + hw + 0.4, top, z + hw + 0.4, wood(0x8a5a3a), true, 0.12);
        W.addCyl(x, z, hw * 0.75, 0, top - 0.4);
        const leaf = Art.std(0x4f8a46, { flat: true, rough: 0.8 });
        for (let k = 0; k < 5; k++) B.add(new THREE.IcosahedronGeometry(c.rr(1.2, 1.8), 1), leaf, x + c.rr(-1, 1) * (hw + 1.2), top - c.rr(2.5, 4.5), z + c.rr(-1, 1) * (hw + 1.2), { cast: false });
      }
    }
  }

  function containerOpts(c, theme, floor) {
    const { rr } = c;
    const opts = [
      { t: 'kase', r: rr(1.7, 2.3), h: rr(1.1, 1.5) },
      { t: 'saksı', r: rr(1.6, 2.0), h: rr(1.8, 2.4) },
    ];
    if (STONE.has(theme)) opts.push({ t: 'taş kâse', r: rr(1.8, 2.3), h: rr(1.0, 1.4) }, { t: 'kuş banyosu', r: rr(2.0, 2.4), h: rr(0.95, 1.15) });
    if (theme === 'sebze' || theme === 'kulube') opts.push({ t: 'fıçı', r: rr(1.6, 1.9), h: rr(2.6, 3.4) });
    if (theme === 'oyun') opts.push({ t: 'oyuncak kova', r: rr(1.5, 1.8), h: rr(1.5, 2.0) }, { t: 'oyuncak kova', r: rr(1.5, 1.8), h: rr(1.5, 2.0) });
    if (theme === 'veranda') opts.push({ t: 'fanus', r: rr(1.5, 1.8), h: rr(2.4, 2.8) }, { t: 'tencere', r: rr(1.7, 2.1), h: rr(2, 2.6) });
    if (floor) {
      opts.push({ t: 'kova', r: rr(1.7, 2.0), h: rr(1.6, 2.2) }, { t: 'birikinti', r: rr(1.7, 2.1), h: 0.55 });
      if (theme === 'sebze' || theme === 'kulube' || theme === 'cimen') opts.push({ t: 'el arabası', r: rr(2.0, 2.3), h: rr(2.1, 2.4) });
      if (theme === 'oyun') opts.push({ t: 'şişme havuz', r: rr(2.3, 2.6), h: rr(1.0, 1.2) });
    }
    return opts;
  }

  // Bahçeye özgü kaplar; ötekileri Adventure'un genel kapları yapar.
  function buildContainer(c, node, name) {
    const { B, scene, pick } = c;
    const { x, z, base, spec } = node;
    const ground = base < 0.3;
    const bowl = (o) => B.bowl({ x, z, y: base, r: spec.r, h: spec.h, level: spec.lv, name, ...o });
    let w = null;
    if (spec.t === 'saksı') w = bowl({ mat: Art.std(0xc8643c, { rough: 0.8 }), flare: 0.25, wall: 0.3 });
    else if (spec.t === 'taş kâse') w = bowl({ mat: c.stone, flare: 0.1, wall: 0.35 });
    else if (spec.t === 'kuş banyosu') {
      w = bowl({ mat: Art.std(0xd8d0c0, { rough: 0.85 }), flare: 0.35, wall: 0.3 });
      B.add(new THREE.SphereGeometry(0.28, 10, 8), Art.std(0x7fb6ff, { rough: 0.5 }), x + spec.r * 0.8, base + spec.h + 0.25, z, { cast: false });
    } else if (spec.t === 'fıçı') {
      w = bowl({ mat: c.wood(0x8a5a32), flare: 0, wall: 0.25 });
      for (const k of [0.25, 0.75]) B.add(new THREE.TorusGeometry(spec.r + 0.04, 0.08, 6, 28), Art.std(0x3a3a3a, { metal: 0.6, rough: 0.4 }), x, base + spec.h * k, z, { rx: Math.PI / 2, cast: false });
    } else if (spec.t === 'oyuncak kova') {
      const col = pick([0xff4f9a, 0x4fc3f7, 0xffd23f, 0x69f0ae]);
      w = bowl({ mat: c.gloss(col), flare: 0.2, wall: 0.2 });
      B.add(new THREE.TorusGeometry(spec.r * 0.95, 0.06, 6, 20, Math.PI), c.gloss(col), x, base + spec.h, z, { cast: false });
    } else if (spec.t === 'şişme havuz') {
      w = bowl({ mat: Art.std(0x4fc3f7, { rough: 0.35 }), flare: 0, wall: 0.45 });
      for (let k = 0; k < 2; k++) B.add(new THREE.TorusGeometry(spec.r + 0.05, 0.28, 10, 32), Art.std(k ? 0xffffff : 0xff6f91, { rough: 0.3 }), x, 0.3 + k * 0.5, z, { rx: Math.PI / 2 });
    } else if (spec.t === 'el arabası') {
      // tekerlekli araba: kasa yerden biraz yüksekte, önde teker, arkada iki sap
      const lift = 0.9;
      w = B.trough({ x0: x - spec.r, z0: z - spec.r * 0.7, x1: x + spec.r, z1: z + spec.r * 0.7, y: base + lift, h: spec.h - lift, level: spec.lv - lift, mat: Art.std(0x2e9e6b, { metal: 0.3, rough: 0.35 }), name, wall: 0.15 });
      c.W.addBox(x - spec.r, 0, z - spec.r * 0.7, x + spec.r, base + lift, z + spec.r * 0.7);
      B.add(new THREE.CylinderGeometry(0.55, 0.55, 0.35, 16), Art.std(0x222222, { rough: 0.8 }), x + spec.r + 0.2, 0.55, z, { rx: Math.PI / 2 });
      for (const s of [-1, 1]) {
        B.add(new THREE.CylinderGeometry(0.1, 0.1, 2.4, 6), Art.std(0x8a5a32), x - spec.r - 0.6, base + lift + 0.4, z + s * spec.r * 0.55, { rz: Math.PI / 2 - 0.25 });
        B.cyl(x - spec.r + 0.4, z + s * spec.r * 0.5, 0.1, 0, lift, Art.std(0x555555, { metal: 0.5 }), false, { seg: 6 });
      }
    }
    if (w && ground && spec.t !== 'el arabası') Art.blob(scene, x, z, spec.r + 0.5);
    return w;
  }

  // Başlangıç: yağmur borusunun altında, tuğla ayak üstünde yağmur fıçısı. Memo borudan buraya düştü.
  function start(c) {
    const { B, zones, occupy } = c;
    B.box(3.6, 0, -4.6, 10.4, 3.4, 2.6, c.brick);
    const w = B.bowl({ x: 7, z: -1, y: 3.4, r: 3.2, h: 4.2, level: 3.7, mat: c.wood(0x8a5a32), name: 'yağmur fıçısı', flare: 0, wall: 0.3 });
    for (const k of [0.2, 0.55, 0.9]) B.add(new THREE.TorusGeometry(3.24, 0.1, 6, 36), Art.std(0x3a3a3a, { metal: 0.6, rough: 0.4 }), 7, 3.4 + 4.2 * k, -1, { rx: Math.PI / 2, cast: false });
    occupy(2.6, -5.6, 11.4, 3.6);
    return { x: 7, z: -1, surface: w.y1, rim: 7.6, r: 3.8, water: w, theme: zones[0], fish: new V3(7, w.y1 - 0.6, -1), yaw: Math.PI / 2 };
  }

  // ---------- süsler ----------
  function decorate(c) {
    const { B, scene, zones, rr, pick, spot } = c;
    zones.forEach((type, i) => {
      const s = (w, d) => spot(i, w, d);
      const x0 = i * GW;
      if (type === 'cimen') {
        // ağaçlar arka çit tarafında: ön tarafta kameranın önünü kapatırlar
        for (let k = 0, placed = 0; k < 6 && placed < 2; k++) {
          const p = s(5, 5);
          if (p && p.z < 0) { B.tree(p.x, p.z, rr(0.7, 0.9)); placed++; }
        }
        const g = s(1.6, 1.6);
        if (g) gnome(c, g.x, g.z);
        const ch = s(3, 4);
        if (ch) {
          // şezlong
          const m = Art.std(pick([0x1e88e5, 0xe53935, 0x43a047]), { rough: 0.8 });
          const seat = B.add(new THREE.BoxGeometry(2, 0.2, 3.4), m, ch.x, 1, ch.z);
          seat.rotation.x = 0.15;
          const back = B.add(new THREE.BoxGeometry(2, 0.2, 2), m, ch.x, 2, ch.z - 1.9);
          back.rotation.x = -0.9;
          for (const dx of [-0.9, 0.9]) for (const dz of [-1.4, 1.4]) B.cyl(ch.x + dx, ch.z + dz, 0.08, 0, 1, Art.std(0xdddddd, { metal: 0.6 }), false, { seg: 6 });
        }
      } else if (type === 'cicek') {
        for (let k = 0; k < 2; k++) {
          const p = s(6, 3);
          if (!p) continue;
          B.box(p.x - 3, 0, p.z - 1.5, p.x + 3, 0.6, p.z + 1.5, c.stone, true);
          B.box(p.x - 2.8, 0.6, p.z - 1.3, p.x + 2.8, 0.65, p.z + 1.3, Art.std(0xffffff, { map: soilTex(), rough: 1 }), false);
          B.flowers(p.x, p.z, 26, 1.2, 0.6);
          B.flowers(p.x - 1.8, p.z, 10, 0.8, 0.6); B.flowers(p.x + 1.8, p.z, 10, 0.8, 0.6);
        }
        for (let k = 0; k < 2; k++) {
          const p = s(2.6, 2.6);
          if (!p) continue;
          B.bush(p.x, p.z, 1, 0, 0x3f7f3a);
          for (let j = 0; j < 7; j++) B.add(new THREE.SphereGeometry(0.28, 8, 6), Art.std(pick([0xff3a6a, 0xff8fa8, 0xffffff]), { rough: 0.6 }), p.x + rr(-1.1, 1.1), rr(1, 2.2), p.z + rr(-1.1, 1.1), { cast: false });
        }
      } else if (type === 'sebze') {
        for (let k = 0; k < 2; k++) {
          const p = s(8, 3.2);
          if (!p) continue;
          B.box(p.x - 4, 0, p.z - 1.6, p.x + 4, 0.7, p.z + 1.6, c.wood(0x8a5a32), true);
          B.box(p.x - 3.8, 0.7, p.z - 1.4, p.x + 3.8, 0.75, p.z + 1.4, Art.std(0xffffff, { map: soilTex(), rough: 1 }), false);
          const cabbage = k === 0;
          for (let j = 0; j < 6; j++) {
            const vx = p.x - 3.1 + j * 1.25;
            if (cabbage) B.add(new THREE.IcosahedronGeometry(0.55, 1), Art.std(0x7cb342, { flat: true, rough: 0.7 }), vx, 1.2, p.z, { cast: false });
            else for (const dz of [-0.6, 0.6]) {
              B.add(new THREE.ConeGeometry(0.18, 0.5, 6), Art.std(0xff8a3d), vx, 0.85, p.z + dz, { rx: Math.PI, cast: false });
              B.add(new THREE.ConeGeometry(0.25, 0.7, 5), Art.std(0x4caf50, { flat: true }), vx, 1.2, p.z + dz, { cast: false });
            }
          }
        }
        const sc = s(3, 2);
        if (sc) scarecrow(c, sc.x, sc.z);
      } else if (type === 'havuz') {
        const p = s(9, 6.5);
        if (p) {
          B.bowl({ x: p.x, z: p.z, r: 3.4, h: 0.9, level: 0.7, mat: c.stone, wall: 0.5, flare: 0.05, name: 'süs havuzu', opacity: 0.6 });
          const padMat = Art.std(0x4c9a3c, { rough: 0.6, side: THREE.DoubleSide });
          for (let k = 0; k < 3; k++) {
            const pad = B.add(new THREE.CircleGeometry(rr(0.5, 0.8), 18, 0.3, Math.PI * 2 - 0.6), padMat, p.x + rr(-2, 2), 0.72, p.z + rr(-1.5, 1.5), { rx: -Math.PI / 2, cast: false });
            pad.rotation.z = rr(0, 6);
          }
          B.add(new THREE.SphereGeometry(0.3, 10, 8), Art.std(0xff9ec7, { rough: 0.5 }), p.x + 1.4, 0.9, p.z - 0.6);
          // taş kurbağa
          const fr = Art.std(0x6a8a5a, { rough: 0.8 });
          B.add(new THREE.SphereGeometry(0.7, 14, 10), fr, p.x + 3.9, 0.5, p.z + 1.6).scale.set(1, 0.7, 1.1);
          for (const sx of [-0.3, 0.3]) B.add(new THREE.SphereGeometry(0.2, 10, 8), fr, p.x + 3.9 + sx, 0.95, p.z + 2.1);
        }
        for (let k = 0; k < 5; k++) { const q = s(1.6, 1.6); if (q) B.add(new THREE.CylinderGeometry(0.8, 0.9, 0.15, 10), c.stone, q.x, 0.07, q.z, { cast: false }); }
      } else if (type === 'oyun') {
        const p = s(7, 3);
        if (p) swing(c, p.x, p.z);
        const q = s(6, 6);
        if (q) {
          for (const [a, b, cc, d] of [[-3, -3, 3, -2.6], [-3, 2.6, 3, 3], [-3, -3, -2.6, 3], [2.6, -3, 3, 3]]) B.box(q.x + a, 0, q.z + b, q.x + cc, 0.7, q.z + d, c.wood(0xd9a05a), true);
          B.add(new THREE.PlaneGeometry(5.2, 5.2), Art.std(0xffffff, { map: Art.sandTex(), rough: 1 }), q.x, 0.5, q.z, { rx: -Math.PI / 2, cast: false });
          B.add(new THREE.ConeGeometry(0.9, 0.9, 16), Art.std(0xe8c98a, { rough: 1 }), q.x - 1, 0.9, q.z + 0.5, { cast: false });
          B.cyl(q.x + 1.2, q.z - 1, 0.45, 0.5, 1.4, c.gloss(0xff4f9a), false, { rTop: 0.55 });
        }
        const b = s(1.4, 1.4);
        if (b) B.add(new THREE.SphereGeometry(0.7, 20, 14), c.gloss(pick([0xff5252, 0x448aff, 0xffd740])), b.x, 0.7, b.z);
      } else if (type === 'veranda') {
        const p = s(5, 5);
        if (p) {
          B.cyl(p.x, p.z, 2, 3.2, 3.5, c.wood(0x6b4a2f), true, { seg: 24 });
          B.cyl(p.x, p.z, 0.12, 0, 9, Art.std(0xffffff), false);
          B.add(new THREE.ConeGeometry(4, 1.6, 12, 1, true), Art.std(pick([0xe53935, 0x1e88e5, 0xffb300]), { side: THREE.DoubleSide, rough: 0.6 }), p.x, 8.6, p.z, { cast: false });
          for (const dx of [-2.2, 2.2]) B.box(p.x + dx - 0.6, 0, p.z - 0.6, p.x + dx + 0.6, 2, p.z + 0.6, c.wood(0x8a5a32), false);
        }
        // arka çitte yanan küçük ampuller
        for (let k = 0; k < 8; k++) {
          const bx = x0 + 3 + k * 4.8, bz = -GD / 2 + 0.5, by = 5.6 - Math.sin((k % 2) * 0.5) * 0.3;
          B.add(new THREE.SphereGeometry(0.2, 8, 6), new THREE.MeshBasicMaterial({ color: 0xffe08a }), bx, by, bz, { cast: false });
          Art.lampGlow(scene, bx, by, bz, { color: 0xffd070, size: 1.6, opacity: 0.6 });
        }
      } else if (type === 'kulube') {
        const p = s(10, 7);
        if (p) shed(c, p.x, p.z);
        const q = s(3.2, 2);
        if (q) for (let k = 0; k < 6; k++) B.add(new THREE.CylinderGeometry(0.35, 0.35, 3, 10), c.bark, q.x - 1 + (k % 3) * 0.75, 0.35 + Math.floor(k / 3) * 0.65, q.z, { rx: Math.PI / 2 });
        const t = s(1.2, 1.2);
        if (t) {
          B.cyl(t.x, t.z, 0.08, 0, 4, c.wood(0xa07a40), false, { seg: 6 });
          B.box(t.x - 0.7, 3.8, t.z - 0.1, t.x + 0.7, 4, t.z + 0.1, Art.std(0x777777, { metal: 0.6 }), false);
        }
      } else if (type === 'kopek') {
        const p = s(5.5, 5);
        if (p) doghouse(c, p.x, p.z);
        const b = s(1.8, 1.8);
        if (b) {
          B.cyl(b.x, b.z, 0.7, 0, 0.4, c.gloss(0xd84343), false, { rTop: 0.8 });
          B.add(new THREE.CylinderGeometry(0.12, 0.12, 1.2, 8), Art.std(0xfff6dc), b.x + 1.2, 0.15, b.z, { rz: Math.PI / 2 });
        }
      }
      // her bölgede çit dibinde birkaç çalı ve çiçek
      for (let k = 0; k < 2; k++) {
        const p = s(2.8, 2.8);
        if (!p) continue;
        B.bush(p.x, p.z, rr(0.8, 1.1));
        B.flowers(p.x + 1.5, p.z, 6, 1);
      }
      GardenStyle.themeDecor(c, i);
    });
  }

  // ---------- süs parçaları ----------
  function gnome(c, x, z) {
    const { B } = c;
    B.cyl(x, z, 0.45, 0, 1.1, Art.std(0x1e88e5, { rough: 0.6 }), true, { rTop: 0.35 });
    B.add(new THREE.SphereGeometry(0.35, 12, 10), Art.std(0xffd9b8), x, 1.35, z);
    B.add(new THREE.ConeGeometry(0.42, 1.1, 14), Art.std(0xd84343, { rough: 0.6 }), x, 2.1, z);
    B.add(new THREE.ConeGeometry(0.3, 0.6, 10), Art.std(0xffffff, { rough: 1 }), x, 1.05, z + 0.25, { rx: Math.PI });
  }
  function scarecrow(c, x, z) {
    const { B } = c;
    const pole = c.wood(0x8a5a32);
    B.cyl(x, z, 0.15, 0, 6, pole, true, { seg: 8 });
    B.add(new THREE.CylinderGeometry(0.12, 0.12, 4, 8), pole, x, 4.6, z, { rz: Math.PI / 2 });
    B.box(x - 0.9, 3.2, z - 0.4, x + 0.9, 5, z + 0.4, Art.std(0x6a8cc8, { rough: 0.9 }), false);
    for (const s of [-1, 1]) B.box(x + s * 0.9, 4.3, z - 0.3, x + s * 2, 4.9, z + 0.3, Art.std(0x6a8cc8, { rough: 0.9 }), false);
    B.add(new THREE.SphereGeometry(0.7, 14, 10), Art.std(0xe8c98a, { rough: 1 }), x, 5.8, z);
    for (const s of [-0.25, 0.25]) B.add(new THREE.SphereGeometry(0.09, 8, 6), Art.std(0x222222), x + s, 5.95, z + 0.62);
    const hat = Fish.makeHat('sunhat');
    hat.scale.setScalar(5.5);
    hat.position.set(x, 6.3, z);
    c.scene.add(hat);
  }
  function swing(c, x, z) {
    const { B } = c;
    const m = Art.std(0x5a8ac8, { metal: 0.4, rough: 0.4 });
    for (const sx of [-3.2, 3.2]) for (const sz of [-1.3, 1.3]) {
      B.add(new THREE.CylinderGeometry(0.14, 0.14, 6.6, 8), m, x + sx, 3.1, z + sz * 0.5, { rx: sz > 0 ? 0.22 : -0.22 });
    }
    B.add(new THREE.CylinderGeometry(0.16, 0.16, 6.6, 8), m, x, 6.3, z, { rz: Math.PI / 2 });
    for (const sx of [-1.3, 1.3]) {
      for (const dz of [-0.3, 0.3]) B.add(new THREE.CylinderGeometry(0.03, 0.03, 4.4, 4), Art.std(0x666666), x + sx, 4.1, z + dz, { cast: false });
      B.box(x + sx - 0.6, 1.8, z - 0.35, x + sx + 0.6, 1.95, z + 0.35, c.gloss(c.pick([0xff5252, 0xffd740])), false);
    }
  }
  function shed(c, x, z) {
    const { B } = c;
    c.rbox(x - 5, 0, z - 3.5, x + 5, 7, z + 3.5, c.wood(0x8a6a4a), true, 0.1);
    const roof = B.add(new THREE.ConeGeometry(7.6, 3.2, 4), Art.std(0xffffff, { map: Props.roofTex('#5a6a4a'), rough: 0.8 }), x, 8.6, z, { ry: Math.PI / 4 });
    roof.scale.set(1, 1, 0.75);
    const front = z + (z > 0 ? -3.55 : 3.55);
    B.box(x - 1.3, 0, front - 0.05, x + 1.3, 5, front + 0.05, Art.std(0x5a3a22, { rough: 0.7 }), false);
    B.box(x + 2.2, 3.5, front - 0.06, x + 4, 5.3, front + 0.06, Art.glass(0xbfe6ff, 0.5), false);
  }
  function doghouse(c, x, z) {
    const { B } = c;
    c.rbox(x - 2.4, 0, z - 2.2, x + 2.4, 3.6, z + 2.2, c.wood(0xc0392b), true, 0.12);
    const roof = B.add(new THREE.ConeGeometry(3.6, 2, 4), Art.std(0x5a3a22, { rough: 0.7 }), x, 4.6, z, { ry: Math.PI / 4 });
    roof.scale.set(1, 1, 0.9);
    const front = z + (z > 0 ? -2.25 : 2.25);
    B.add(new THREE.CircleGeometry(1.1, 20, 0, Math.PI), Art.std(0x1a1210), x, 0.9, front, { ry: z > 0 ? Math.PI : 0, cast: false });
    B.box(x - 1.1, 0, front - 0.02, x + 1.1, 0.9, front + 0.02, Art.std(0x1a1210), false);
    B.add(new THREE.PlaneGeometry(2.6, 0.7), Art.std(0xffffff, { map: signTex('KARABAŞ'), rough: 0.8 }), x, 3.0, front + (z > 0 ? -0.03 : 0.03), { ry: z > 0 ? Math.PI : 0, cast: false });
  }

  // Köpek Karabaş: kara tüylü, kahverengi ağızlı, sallanan kuyruklu.
  function dogModel(hat) {
    const g = new THREE.Group();
    const fur = Art.std(0x2a2420, { rough: 0.8 }), tan = Art.std(0xb07a40, { rough: 0.8 });
    const add = (geo, mat, x, y, z) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.castShadow = true; g.add(m); return m; };
    const body = add(new THREE.CapsuleGeometry(0.95, 2.2, 6, 14), fur, 0, 2.2, 0);
    body.rotation.x = Math.PI / 2;
    add(new THREE.SphereGeometry(0.8, 14, 10), tan, 0, 1.9, 0.9).scale.set(0.9, 0.8, 1);
    const head = new THREE.Group();
    head.position.set(0, 3.2, 2.0);
    g.add(head);
    const h = new THREE.Mesh(new THREE.SphereGeometry(0.95, 18, 14), fur); h.castShadow = true; head.add(h);
    const snout = new THREE.Mesh(Art.roundBox(0.9, 0.65, 0.9, 0.25), tan); snout.position.set(0, -0.2, 0.85); head.add(snout);
    const nose = new THREE.Mesh(new THREE.SphereGeometry(0.18, 10, 8), Art.std(0x111111, { rough: 0.2 })); nose.position.set(0, 0.05, 1.3); head.add(nose);
    for (const s of [-1, 1]) {
      const eye = new THREE.Mesh(new THREE.SphereGeometry(0.15, 10, 8), Art.std(0xffffff, { rough: 0.2 })); eye.position.set(s * 0.38, 0.3, 0.72); head.add(eye);
      const pup = new THREE.Mesh(new THREE.SphereGeometry(0.09, 8, 6), Art.std(0x111111)); pup.position.set(s * 0.4, 0.3, 0.84); head.add(pup);
      const ear = new THREE.Mesh(Art.roundBox(0.35, 1.0, 0.6, 0.15), fur); ear.position.set(s * 0.9, -0.05, -0.1); ear.rotation.z = s * 0.25; head.add(ear);
    }
    const tongue = new THREE.Mesh(Art.roundBox(0.4, 0.08, 0.6, 0.04), Art.std(0xff6f91, { rough: 0.4 }));
    tongue.position.set(0, -0.5, 1.15);
    head.add(tongue);
    if (hat) { const ht = Fish.makeHat(hat); ht.scale.setScalar(7); ht.position.y = 0.75; head.add(ht); }
    const legs = [];
    for (const [sx, sz] of [[-0.6, 1.1], [0.6, 1.1], [-0.6, -1.1], [0.6, -1.1]]) {
      const l = new THREE.Group();
      l.position.set(sx, 1.6, sz);
      const m = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.24, 1.6, 10), fur); m.position.y = -0.8; m.castShadow = true;
      const paw = new THREE.Mesh(new THREE.SphereGeometry(0.3, 10, 8), tan); paw.position.set(0, -1.55, 0.1);
      l.add(m, paw);
      g.add(l);
      legs.push(l);
    }
    const tail = new THREE.Group();
    tail.position.set(0, 2.7, -1.9);
    const tm = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.2, 1.4, 8), fur); tm.position.y = 0.6; tail.add(tm);
    tail.rotation.x = -0.6;
    g.add(tail);
    let ph = 0, t = 0;
    // speed: koşma hızı (bacaklar), lick: 0…1 dil dışarıda, kafa öne
    g.userData.animate = (dt, speed, lick) => {
      t += dt; ph += dt * (2 + speed * 6);
      legs.forEach((l, i) => { l.rotation.x = Math.sin(ph + (i % 2 ? Math.PI : 0) + (i > 1 ? Math.PI / 2 : 0)) * 0.6 * Math.min(1, speed); });
      tail.rotation.z = Math.sin(t * (speed > 0 ? 16 : 7)) * 0.6;
      head.position.y = 3.2 + Math.sin(ph * 2) * 0.06 * speed - lick * 0.6;
      head.rotation.x = lick * 0.5;
      tongue.scale.set(1, 1, 0.6 + lick * 1.2);
      tongue.position.z = 1.15 + lick * 0.35;
    };
    return g;
  }

  // Çim biçme robotu: yeşil gövde, altında dönen bıçak, üstünde turuncu ışık.
  function mowerModel(B) {
    const g = new THREE.Group();
    B.add(Art.roundBox(2.6, 0.9, 3.0, 0.35), Art.std(0x43a047, { rough: 0.35 }), 0, 0.75, 0, { parent: g });
    B.add(Art.roundBox(1.6, 0.25, 1.6, 0.1), Art.std(0x2e7d32, { rough: 0.4 }), 0, 1.3, -0.2, { parent: g });
    for (const sx of [-1.35, 1.35]) for (const sz of [-1, 1]) B.add(new THREE.CylinderGeometry(0.4, 0.4, 0.3, 14), Art.std(0x222222, { rough: 0.8 }), sx, 0.4, sz, { parent: g, rz: Math.PI / 2 });
    const blade = B.add(new THREE.BoxGeometry(2, 0.05, 0.25), Art.std(0xcccccc, { metal: 0.8, rough: 0.2 }), 0, 0.25, 0, { parent: g });
    const light = B.add(new THREE.SphereGeometry(0.2, 10, 8), new THREE.MeshBasicMaterial({ color: 0xff9a20 }), 0, 1.5, 0.8, { parent: g, cast: false });
    g.userData.spin = (dt) => { blade.rotation.y += dt * 25; light.material.color.setHex(Math.sin(performance.now() * 0.008) > 0 ? 0xff9a20 : 0x7a3a00); };
    return g;
  }

  // ---------- tehlikeler ----------
  function hazards(c) {
    const { B, n, zones, style, rr, zoneOf } = c;
    const firstOf = (type) => zones.indexOf(type);
    const list = [];
    // karga: çimenlik, çiçek tarhı ya da sebze bahçesinde, arka çitin üstünde bekler
    const crowZone = ['sebze', 'cicek', 'cimen'].map(firstOf).find((i) => i >= 0);
    if (crowZone !== undefined) {
      list.push(Adventure.hazard.crow(c, new V3(crowZone * GW + 20, 4.4, -GD / 2 + 0.4),
        (a) => a.state === 'land' && !a.wetGround && zoneOf(a.pos.x) === crowZone));
    }
    // kedi: süs havuzunun yanında, sıcak taşın üstünde uyuyor
    const pond = firstOf('havuz');
    if (pond >= 0) list.push(Adventure.hazard.cat(c, pond * GW + 20, 13, { hat: style.pet, bed: 0x9e9a90 }));
    // çim biçme robotu: çimenlikte ve kulübe önünde dolaşır
    if (n >= 2) for (const type of ['cimen', 'kulube']) {
      const i = firstOf(type);
      if (i < 0) continue;
      const path = [[i * GW + 6, 14.5], [i * GW + 34, 14.5], [i * GW + 34, -13.5], [i * GW + 6, -13.5]];
      list.push(Adventure.hazard.rover(c, mowerModel(B), path, { speed: 3, toast: L('Vırrr! Çim biçme robotu seni itti!', 'Brrrr! The robot mower pushed you away!') }));
    }
    // Elif ve Can oyun köşesinde
    const play = firstOf('oyun');
    if (play >= 0) list.push(...People.kids(c, () => new V3(play * GW + rr(5, 35), 0, rr(11, 15))));
    // Karabaş: alçaktaki balığa koşar, yetişirse yalar
    const dogZone = firstOf('kopek');
    if (dogZone >= 0) {
      list.push(Adventure.hazard.chaser(c, dogModel(style.pet), {
        x0: dogZone * GW, reachY: 4.5, run: 4.2, walk: 1.6, animRun: 2.4, animWalk: 0.8,
        toast: L('Hav hav! Karabaş seni yaladı! Başa dön!', 'Woof woof! Karabaş licked you! Back to the start!'), sound: 'woof',
      }));
    }
    return list;
  }

  function hints(c) {
    const { st, zones, zoneOf, hint } = c;
    const at = (type) => zones.indexOf(type);
    const crowZone = ['sebze', 'cicek', 'cimen'].map(at).find((i) => i >= 0);
    if (crowZone !== undefined) st.addZone((p) => zoneOf(p.x) === crowZone, hint(L('Çitin üstünde bir karga var. Karada uzun kalırsan dalar!',
      'A crow sits on the fence. Stay on land too long and it swoops down!'), 7));
    if (at('oyun') >= 0) st.addZone((p) => zoneOf(p.x) === at('oyun'), hint(L('Elif ile Can bahçede oynuyor. Yerde görürlerse seni başa, suyuna geri koyarlar!',
      'Elif and Can are playing in the garden. If they see you on the ground, they put you back in your water at the start!'), 7));
    if (at('kopek') >= 0) st.addZone((p) => zoneOf(p.x) === at('kopek'), hint(L('Karabaş burada! Alçakta kalırsan koşup seni yalar. Yüksek kaplardan git!',
      'Karabaş is here! If you stay low, he runs over and licks you. Take the high containers!'), 8));
    if (c.n >= 2 && at('cimen') >= 0) st.addZone((p) => zoneOf(p.x) === at('cimen'), hint(L('Çim biçme robotu çimende dolaşıyor. Yere inersen dikkat!',
      'A robot mower is roaming the lawn. Careful if you land on the grass!'), 6));
  }

  const DEF = {
    key: 'g', PLAN, NAMES,
    styles: GardenStyle.STYLES, mood: GardenStyle.mood,
    music: () => 'garden',
    seed: (n) => 104729 * n + 31,
    ZW: GW, ZD: GD, ZMAX: 10, EXIT_S: 8.2,
    high: { kopek: 7.0 },                 // Karabaş'ın yerinde kaplar bu yükseklikten aşağı inmez
    setup, furniture, containerOpts, buildContainer, start, decorate, hazards, hints,
    camBounds: (c) => [0.5, 0.5, -GD / 2 + 0.5, c.X1 - 0.5, 40, GD / 2 - 0.5],
    title: (c) => L(`Test Bahçesi ${c.n}: ${c.style.name}`, `Test Garden ${c.n}: ${c.style.name}`),
    doneText: (c) => L(`Memo ${c.zones.map((t) => NAMES[t]).join(', ')} boyunca bahçeyi geçti!`,
      `Memo crossed the garden: ${c.zones.map((t) => NAMES[t]).join(', ')}!`),
  };

  const create = (ctx, n) => Adventure.create(ctx, n, DEF);
  return { create, PLAN, NAMES };
})();
