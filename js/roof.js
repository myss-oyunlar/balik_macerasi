'use strict';

// Bilim insanının test çatıları: macera bölümleri (parkurlar). Memo çatıdaki su deposundan başlar;
// alçak tuğla korkuluklarla ayrılmış çatı bölgelerinden geçer, aşağıda şehir uzanır.
// Rota, kaplar, yemler ve inciler Adventure'dan gelir; burada çatının görünüşü, eşyalar, kaplar,
// süsler ve tehlikeler (martı, güneşlenen kedi, panel temizleme robotu) var.
const Roof = (() => {
  const GW = 40, GD = 36;                 // bölge genişliği ve derinliği
  const GATE = 4.2, WALL_H = 3;           // geçidin yarı genişliği, bölgeler arası korkuluğun yüksekliği

  // Bölümlerin bölge sırası (1–9)
  const PLAN = [
    ['teras', 'camasir', 'baca'],
    ['anten', 'gunes', 'teras'],
    ['bahce', 'kiremit', 'depo'],
    ['baca', 'anten', 'camasir', 'teras'],
    ['gunes', 'bahce', 'depo'],
    ['kiremit', 'baca', 'gunes', 'anten'],
    ['camasir', 'depo', 'bahce', 'kiremit'],
    ['teras', 'anten', 'baca', 'gunes'],
    ['depo', 'kiremit', 'camasir', 'bahce', 'baca'],
  ];
  const NAMES = {
    teras: L('Teras', 'Terrace'), camasir: L('Çamaşır İpleri', 'Washing Lines'), baca: L('Bacalar', 'Chimneys'),
    anten: L('Antenler', 'Antennas'), gunes: L('Güneş Panelleri', 'Solar Panels'), bahce: L('Çatı Bahçesi', 'Roof Garden'),
    kiremit: L('Kiremitli Çatı', 'Tiled Roof'), depo: L('Su Deposu', 'Water Tower'),
  };
  // ground: zemin dokusu; kind: eşyaların türü (tuğla, ahşap, metal)
  const THEMES = {
    teras: { ground: 'deck', kind: 'wood' },
    camasir: { ground: 'membrane', kind: 'metal' },
    baca: { ground: 'gravel', kind: 'brick' },
    anten: { ground: 'membrane', kind: 'metal' },
    gunes: { ground: 'membrane', kind: 'metal' },
    bahce: { ground: 'grass', kind: 'wood' },
    kiremit: { ground: 'tile', kind: 'brick' },
    depo: { ground: 'concrete', kind: 'metal' },
  };

  // ---------- dokular ----------
  const cache = {};
  const once = (k, f) => cache[k] || (cache[k] = f());
  const membraneTex = () => once('membrane', () => Art.canvasTex(256, 256, (g, w, h) => {
    g.fillStyle = '#6d7378'; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 4000; i++) { g.fillStyle = `rgba(${Math.random() < 0.5 ? '40,44,48' : '150,156,160'},0.35)`; g.fillRect(Math.random() * w, Math.random() * h, 2, 2); }
    g.strokeStyle = 'rgba(30,34,38,0.5)'; g.lineWidth = 2;
    for (let x = 0; x < w; x += 64) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, h); g.stroke(); }
  }, { repeat: [5, 5] }));
  const concreteTex = () => once('concrete', () => Art.canvasTex(256, 256, (g, w, h) => {
    g.fillStyle = '#a9aca8'; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 3000; i++) { g.fillStyle = `rgba(${Math.random() < 0.5 ? '90,92,90' : '200,200,196'},0.3)`; g.fillRect(Math.random() * w, Math.random() * h, 2, 2); }
    g.strokeStyle = 'rgba(70,72,70,0.4)'; g.lineWidth = 2;
    for (let x = 0; x <= w; x += 128) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, h); g.stroke(); g.beginPath(); g.moveTo(0, x); g.lineTo(w, x); g.stroke(); }
  }, { repeat: [5, 5] }));
  const panelTex = () => once('panel', () => Art.canvasTex(128, 128, (g, w, h) => {
    g.fillStyle = '#1a2a5a'; g.fillRect(0, 0, w, h);
    g.strokeStyle = '#7f9ad6'; g.lineWidth = 2;
    for (let x = 0; x <= w; x += 32) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, h); g.stroke(); }
    for (let y = 0; y <= h; y += 21) { g.beginPath(); g.moveTo(0, y); g.lineTo(w, y); g.stroke(); }
  }));
  const facadeTex = (night) => once('facade' + night, () => Art.canvasTex(128, 128, (g, w, h) => {
    g.fillStyle = '#b8a48c'; g.fillRect(0, 0, w, h);
    for (let y = 0; y < 4; y++) for (let x = 0; x < 4; x++) {
      g.fillStyle = night && Math.random() < 0.5 ? '#ffd98a' : '#5a6a7a';
      g.fillRect(8 + x * 30, 8 + y * 30, 16, 20);
    }
  }, { repeat: [8, 3] }));
  const signTex = (text) => once('sign' + text, () => Art.canvasTex(256, 80, (g, w, h) => {
    g.fillStyle = '#1e6fb8'; g.fillRect(0, 0, w, h);
    g.strokeStyle = '#ffffff'; g.lineWidth = 5; g.strokeRect(4, 4, w - 8, h - 8);
    g.fillStyle = '#ffffff'; g.font = 'bold 30px Trebuchet MS, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillText(text, w / 2, h / 2 + 2);
  }));

  // ---------- çatı, ışıklar, gökyüzü, aşağıdaki şehir ----------
  function setup(c) {
    const { B, W, st, scene, zones, mood, X1 } = c;
    scene.background = new THREE.Color(mood.bg);
    st.airFog = new THREE.Fog(mood.fog[0], mood.fog[1], mood.fog[2]);
    B.sky(mood.sky[0], mood.sky[1]);
    const sp = mood.sunPos || [X1 / 2 - 40, 80, 50];
    const sun = B.sun({ color: mood.sun[0], intensity: mood.sun[1], pos: [X1 / 2 + sp[0], sp[1], sp[2]], area: Math.max(60, X1 / 2 + 20), hemi: mood.hemi });
    sun.target.position.set(X1 / 2, 0, 0);

    c.brick = Art.std(0xffffff, { map: Props.brickTex('#a8553a'), rough: 0.9 });
    c.metal = Art.std(0xb0bec5, { metal: 0.55, rough: 0.4 });
    c.concrete = Art.std(0xffffff, { map: concreteTex(), rough: 0.95 });

    // çatı zemini ve bölgelerin kendi zemini
    const snowy = mood.weather === 'snow';
    B.add(new THREE.PlaneGeometry(X1 + 2, GD + 2), snowy ? Art.std(0xf4f8fb, { rough: 0.9 }) : Art.std(0xffffff, { map: membraneTex(), rough: 0.9 }), X1 / 2, 0, 0, { rx: -Math.PI / 2, cast: false });
    W.addBox(-120, -2, -130, X1 + 120, 0, 130);
    zones.forEach((type, i) => {
      if (snowy) return;
      const g = THEMES[type].ground;
      let mat = null;
      if (g === 'deck') mat = Art.std(0xffffff, { map: Props.plankTex('#9c6a3c'), rough: 0.7 });
      else if (g === 'gravel') mat = Art.std(0xc8c2b8, { map: Props.stoneTex(), rough: 1 });
      else if (g === 'grass') mat = Art.std(0xffffff, { map: Props.grassTex(), rough: 0.95 });
      else if (g === 'tile') mat = Art.std(0xffffff, { map: Props.roofTex('#b5502f'), rough: 0.8 });
      else if (g === 'concrete') mat = c.concrete;
      if (mat) B.add(new THREE.PlaneGeometry(GW - 1.6, GD - 1), mat, i * GW + GW / 2, 0.02, 0, { rx: -Math.PI / 2, cast: false });
    });

    // binanın kendisi: çatının altında aşağı inen cephe
    const fac = Art.std(0xffffff, { map: facadeTex(!!mood.night), rough: 0.9, emissive: mood.night ? 0x332200 : 0x000000 });
    // üstü çatı zeminin biraz altında: aynı yükseklikte olunca cephe dokusu zeminden sızar
    B.box(-1, -45, -GD / 2 - 1, X1 + 1, -0.05, GD / 2 + 1, fac, false);
    // çevrede alçak korkuluk (görünür) ve görünmez yüksek duvarlar
    const cap = Art.std(0xd7ccc8, { rough: 0.8 });
    for (const [x0, z0, x1, z1] of [[-1, -GD / 2 - 1, X1 + 1, -GD / 2], [-1, GD / 2, X1 + 1, GD / 2 + 1], [-1, -GD / 2, 0, GD / 2], [X1, -GD / 2, X1 + 1, GD / 2]]) {
      B.box(x0, 0, z0, x1, 1.6, z1, c.brick, false);
      B.box(x0 - 0.1, 1.6, z0 - 0.1, x1 + 0.1, 1.85, z1 + 0.1, cap, false);
    }
    W.addBox(-1, 0, -GD / 2 - 1, X1 + 1, 40, -GD / 2);
    W.addBox(-1, 0, GD / 2, X1 + 1, 40, GD / 2 + 1);
    W.addBox(X1, 0, -GD / 2, X1 + 1, 40, GD / 2);
    W.addBox(-1, 0, -GD / 2, 0, 40, GD / 2);
    // uzakta şehir: aşağıdan yükselen binalar (gece pencereleri yanar)
    B.city({ cx: X1 / 2, cz: 0, r0: X1 / 2 + 45, r1: X1 / 2 + 130, n: 55, night: !!mood.night });

    // bölgeler arası tuğla korkuluk ve metal kemerli geçit; bölge tabelası
    zones.forEach((type, i) => {
      const x0 = i * GW;
      if (i > 0) {
        for (const [za, zb] of [[-GD / 2, -GATE], [GATE, GD / 2]]) {
          c.rbox(x0 - 0.5, 0, za, x0 + 0.5, WALL_H, zb, c.brick, true, 0.1);
          B.box(x0 - 0.6, WALL_H, za, x0 + 0.6, WALL_H + 0.25, zb, snowy ? Art.std(0xffffff, { rough: 0.9 }) : cap, false);
        }
        for (const s of [-1, 1]) B.cyl(x0, s * (GATE + 0.2), 0.18, 0, 8, c.metal, false, { seg: 10 });
        B.add(new THREE.BoxGeometry(0.3, 0.3, 2 * GATE + 0.8), c.metal, x0, 8, 0);
      }
      const sx = x0 + 2.2, sz = -GATE - 2.2;
      B.cyl(sx, sz, 0.12, 0, 3.4, c.metal, false, { seg: 8 });
      B.add(new THREE.PlaneGeometry(3.6, 1.1), Art.std(0xffffff, { map: signTex(NAMES[type]), rough: 0.6 }), sx, 3.6, sz + 0.2, { cast: false });
      c.occupy(sx - 0.6, sz - 0.6, sx + 0.6, sz + 0.6);
    });

    // hava ve gece ışıkları
    if (mood.weather === 'rain') B.rain({ x0: -5, x1: X1 + 5, z0: -GD / 2, z1: GD / 2, y0: 0, y1: 32, n: 1600 });
    if (mood.weather === 'snow') B.rain({ x0: -5, x1: X1 + 5, z0: -GD / 2, z1: GD / 2, y0: 0, y1: 32, n: 1400, color: 0xffffff, opacity: 0.85, speed: 4, len: 0.22, sway: 0.6 });
    if (mood.night) zones.forEach((t, i) => { if (i > 0) GardenStyle.lantern(c, i * GW + 1.6, GATE + 2, 6); });
    RoofStyle.skyShow(c);
  }

  // Kabın altına, tepesi "top" yüksekliğinde olacak bir çatı eşyası koyar.
  function furniture(c, x, z, half, top, theme) {
    const { B, W, scene, wood, rbox } = c;
    if (top < 0.3) return;
    const hw = Math.max(half, 1.8);
    Art.blob(scene, x, z, hw + 0.6);
    const kind = THEMES[theme].kind;
    if (top < 3.6) {
      if (kind === 'brick') rbox(x - hw, 0, z - hw, x + hw, top, z + hw, c.brick, true, 0.1);
      else if (kind === 'wood') {
        // ahşap saksılık: içinde çalılar
        rbox(x - hw, 0, z - hw, x + hw, top, z + hw, wood(0x8a5a32), true, 0.12);
        for (const s of [-1, 1]) B.bush(x + s * (hw + 0.6), z, 0.5, 0, 0x4caf50);
      } else {
        // klima dış ünitesi: yanında pervane ızgarası
        rbox(x - hw, 0, z - hw, x + hw, top, z + hw, Art.std(0xe8eaec, { rough: 0.4 }), true, 0.15);
        B.add(new THREE.CircleGeometry(Math.min(top, hw) * 0.38, 20), Art.std(0x37474f, { rough: 0.5 }), x, top * 0.5, z + hw + 0.02, { cast: false });
        B.add(new THREE.TorusGeometry(Math.min(top, hw) * 0.38, 0.06, 6, 20), c.metal, x, top * 0.5, z + hw + 0.04, { cast: false });
      }
    } else if (top < 6.5) {
      if (kind === 'brick') {
        // kısa baca
        rbox(x - hw, 0, z - hw, x + hw, top - 0.4, z + hw, c.brick, true, 0.1);
        rbox(x - hw - 0.3, top - 0.4, z - hw - 0.3, x + hw + 0.3, top, z + hw + 0.3, c.concrete, true, 0.08);
      } else if (kind === 'wood') {
        // bahçe masası
        B.cyl(x, z, hw + 0.4, top - 0.35, top, wood(0x7a4a2a), false, { seg: 28 });
        B.cyl(x, z, 0.35, 0, top - 0.35, Art.std(0x3a3a3a, { metal: 0.6, rough: 0.4 }), false);
        W.addCyl(x, z, hw + 0.4, 0, top);
      } else {
        // sıcak su tankı: beyaz metal silindir, üstü düz
        B.cyl(x, z, hw, 0, top, Art.std(0xf2f2f0, { metal: 0.3, rough: 0.35 }), true, { seg: 24 });
        for (const y of [top * 0.3, top * 0.7]) B.add(new THREE.TorusGeometry(hw + 0.02, 0.06, 6, 28), c.metal, x, y, z, { rx: Math.PI / 2, cast: false });
      }
    } else if (top < 9.8) {
      if (kind === 'brick') {
        // uzun baca, kurumlu ağız
        rbox(x - hw, 0, z - hw, x + hw, top - 0.4, z + hw, c.brick, true, 0.1);
        rbox(x - hw - 0.3, top - 0.4, z - hw - 0.3, x + hw + 0.3, top, z + hw + 0.3, c.concrete, true, 0.08);
        B.box(x - hw, top * 0.85, z - hw - 0.02, x + hw, top - 0.4, z + hw + 0.02, Art.std(0x3a3a3a, { rough: 1 }), false);
      } else {
        // asansör makine dairesi: beton kutu, kapı
        rbox(x - hw - 0.3, 0, z - hw - 0.3, x + hw + 0.3, top, z + hw + 0.3, c.concrete, true, 0.1);
        B.box(x - 0.7, 0, z + hw + 0.29, x + 0.7, Math.min(3.2, top - 0.6), z + hw + 0.35, Art.std(0x546e7a, { metal: 0.5, rough: 0.4 }), false);
      }
    } else {
      // su kulesi: dört ayak, çapraz demirler, tepede platform
      for (const [dx, dz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) B.cyl(x + dx * hw * 0.85, z + dz * hw * 0.85, 0.22, 0, top - 0.4, c.metal, false, { seg: 8 });
      for (const y of [top * 0.33, top * 0.66]) {
        B.add(new THREE.BoxGeometry(hw * 1.7, 0.12, 0.12), c.metal, x, y, z - hw * 0.85, { cast: false });
        B.add(new THREE.BoxGeometry(hw * 1.7, 0.12, 0.12), c.metal, x, y, z + hw * 0.85, { cast: false });
      }
      rbox(x - hw - 0.4, top - 0.4, z - hw - 0.4, x + hw + 0.4, top, z + hw + 0.4, wood(0x6d4c2a), true, 0.1);
      W.addBox(x - hw, 0, z - hw, x + hw, top - 0.4, z + hw);
    }
  }

  function containerOpts(c, theme, floor) {
    const { rr } = c;
    const opts = [
      { t: 'kase', r: rr(1.7, 2.3), h: rr(1.1, 1.5) },
      { t: 'kova', r: rr(1.6, 2.0), h: rr(1.6, 2.2) },
    ];
    if (theme === 'teras' || theme === 'bahce') opts.push({ t: 'saksı', r: rr(1.6, 2.0), h: rr(1.8, 2.4) }, { t: 'kuş suluğu', r: rr(1.9, 2.3), h: rr(0.95, 1.15) });
    if (theme === 'depo' || theme === 'anten' || theme === 'gunes') opts.push({ t: 'varil', r: rr(1.6, 1.9), h: rr(2.6, 3.2) });
    if (theme === 'kiremit' || theme === 'baca') opts.push({ t: 'oluk', r: rr(2.0, 2.3), h: rr(1.0, 1.3) });
    if (theme === 'camasir') opts.push({ t: 'leğen', r: rr(1.8, 2.2), h: rr(1.1, 1.4) });
    if (floor) opts.push({ t: 'birikinti', r: rr(1.7, 2.1), h: 0.55 }, { t: 'birikinti', r: rr(1.7, 2.1), h: 0.55 });
    return opts;
  }

  // Çatıya özgü kaplar; ötekileri Adventure'un genel kapları yapar.
  function buildContainer(c, node, name) {
    const { B, scene } = c;
    const { x, z, base, spec } = node;
    const bowl = (o) => B.bowl({ x, z, y: base, r: spec.r, h: spec.h, level: spec.lv, name, ...o });
    let w = null;
    if (spec.t === 'saksı') w = bowl({ mat: Art.std(0xc8643c, { rough: 0.8 }), flare: 0.25, wall: 0.3 });
    else if (spec.t === 'kuş suluğu') w = bowl({ mat: c.metal, flare: 0.35, wall: 0.2 });
    else if (spec.t === 'varil') {
      w = bowl({ mat: Art.std(0x1e88e5, { rough: 0.45 }), flare: 0, wall: 0.25 });
      for (const k of [0.3, 0.7]) B.add(new THREE.TorusGeometry(spec.r + 0.04, 0.09, 6, 28), Art.std(0x1565c0, { rough: 0.4 }), x, base + spec.h * k, z, { rx: Math.PI / 2, cast: false });
    } else if (spec.t === 'oluk') {
      w = B.trough({ x0: x - spec.r, z0: z - spec.r * 0.55, x1: x + spec.r, z1: z + spec.r * 0.55, y: base, h: spec.h, level: spec.lv, mat: Art.std(0x9aa5ad, { metal: 0.7, rough: 0.3 }), name, wall: 0.12 });
    }
    if (w && base < 0.3 && spec.t !== 'oluk') Art.blob(scene, x, z, spec.r + 0.5);
    return w;
  }

  // Başlangıç: çatıda ayaklar üstünde metal su deposu; Memo içinde.
  function start(c) {
    const { B, zones, occupy } = c;
    for (const [dx, dz] of [[-2.4, -2.4], [2.4, -2.4], [-2.4, 2.4], [2.4, 2.4]]) B.cyl(7 + dx, -1 + dz, 0.25, 0, 3.4, c.metal, true, { seg: 8 });
    B.box(3.6, 3.2, -4.4, 10.4, 3.4, 2.4, c.metal);
    const w = B.bowl({ x: 7, z: -1, y: 3.4, r: 3.2, h: 4.2, level: 3.7, mat: Art.std(0xcfd8dc, { metal: 0.6, rough: 0.35 }), name: 'su deposu', flare: 0, wall: 0.3 });
    for (const k of [0.25, 0.6, 0.92]) B.add(new THREE.TorusGeometry(3.24, 0.09, 6, 36), c.metal, 7, 3.4 + 4.2 * k, -1, { rx: Math.PI / 2, cast: false });
    // merdiven
    for (const s of [-1, 1]) B.add(new THREE.BoxGeometry(0.12, 7.6, 0.12), c.metal, 7 + s * 0.6, 3.8, 2.45, { cast: false });
    for (let y = 0.6; y < 7.4; y += 0.8) B.add(new THREE.BoxGeometry(1.2, 0.08, 0.08), c.metal, 7, y, 2.45, { cast: false });
    occupy(2.6, -5.6, 11.4, 3.6);
    return { x: 7, z: -1, surface: w.y1, rim: 7.6, r: 3.8, water: w, theme: zones[0], fish: new V3(7, w.y1 - 0.6, -1), yaw: Math.PI / 2 };
  }

  // ---------- süsler ----------
  function decorate(c) {
    const { B, zones, rr, pick, spot } = c;
    zones.forEach((type, i) => {
      const s = (w, d) => spot(i, w, d);
      if (type === 'teras') {
        const p = s(5, 5);
        if (p) {
          B.cyl(p.x, p.z, 2, 3.2, 3.5, c.wood(0x6b4a2f), true, { seg: 24 });
          B.cyl(p.x, p.z, 0.12, 0, 9, Art.std(0xffffff), false);
          B.add(new THREE.ConeGeometry(4, 1.6, 12, 1, true), Art.std(pick([0xe53935, 0x1e88e5, 0xffb300]), { side: THREE.DoubleSide, rough: 0.6 }), p.x, 8.6, p.z, { cast: false });
        }
        for (let k = 0; k < 3; k++) {
          const q = s(2.4, 2.4);
          if (!q) continue;
          B.cyl(q.x, q.z, 0.9, 0, 1.6, Art.std(0xc8643c, { rough: 0.8 }), true, { rTop: 1.1 });
          B.bush(q.x, q.z, 0.8, 1.4, 0x43a047);
        }
      } else if (type === 'camasir') {
        for (let k = 0; k < 2; k++) { const q = s(8, 2); if (q) RoofStyle.laundry(c, q.x, q.z); }
      } else if (type === 'baca') {
        for (let k = 0; k < 3; k++) {
          const q = s(2.4, 2.4);
          if (!q) continue;
          const h = rr(5, 8);
          c.rbox(q.x - 1, 0, q.z - 1, q.x + 1, h, q.z + 1, c.brick, true, 0.08);
          smoke(c, q.x, h + 0.3, q.z);
        }
      } else if (type === 'anten') {
        for (let k = 0; k < 2; k++) {
          const q = s(3, 3);
          if (!q) continue;
          const h = rr(8, 12);
          B.cyl(q.x, q.z, 0.12, 0, h, c.metal, true, { seg: 6 });
          for (let j = 0; j < 3; j++) B.add(new THREE.BoxGeometry(2.6 - j * 0.6, 0.08, 0.08), c.metal, q.x, h - 0.5 - j * 1.1, q.z, { cast: false });
        }
        const d = s(3.5, 3.5);
        if (d) {
          B.cyl(d.x, d.z, 0.2, 0, 2.4, c.metal, true, { seg: 8 });
          const dish = B.add(new THREE.SphereGeometry(1.6, 20, 10, 0, Math.PI * 2, 0, Math.PI / 3), Art.std(0xf5f5f5, { rough: 0.4, side: THREE.DoubleSide }), d.x, 2.6, d.z);
          dish.rotation.x = -1.1;
        }
      } else if (type === 'gunes') {
        for (let k = 0; k < 3; k++) {
          const q = s(6, 3.2);
          if (!q) continue;
          const panel = B.add(new THREE.BoxGeometry(5.6, 0.15, 3), Art.std(0xffffff, { map: panelTex(), metal: 0.5, rough: 0.25 }), q.x, 1.5, q.z);
          panel.rotation.x = q.z > 0 ? 0.45 : -0.45;
          for (const dx of [-2.4, 2.4]) B.cyl(q.x + dx, q.z, 0.1, 0, 1.4, c.metal, false, { seg: 6 });
        }
      } else if (type === 'bahce') {
        for (let k = 0; k < 2; k++) {
          const q = s(6, 3);
          if (!q) continue;
          B.box(q.x - 3, 0, q.z - 1.5, q.x + 3, 0.8, q.z + 1.5, c.wood(0x8a5a32), true);
          B.box(q.x - 2.8, 0.8, q.z - 1.3, q.x + 2.8, 0.85, q.z + 1.3, Art.std(0x5a3c24, { rough: 1 }), false);
          B.flowers(q.x, q.z, 22, 2.2, 0.8);
        }
        const t = s(4, 4);
        if (t) { B.cyl(t.x, t.z, 1.2, 0, 1.8, Art.std(0xc8643c, { rough: 0.8 }), true, { rTop: 1.5 }); B.tree(t.x, t.z, 0.45, 1.8); }
      } else if (type === 'kiremit') {
        // kenarlarda eğimli kiremit damlar ve çatı pencereleri
        for (let k = 0; k < 2; k++) {
          const q = s(9, 4);
          if (!q) continue;
          const roof = B.add(new THREE.CylinderGeometry(0.01, 3.2, 8.6, 4, 1), Art.std(0xffffff, { map: Props.roofTex('#b5502f'), rough: 0.8 }), q.x, 1.6, q.z, { rz: Math.PI / 2 });
          roof.rotation.y = Math.PI / 4;
          roof.scale.set(1, 1, 0.55);
          c.W.addBox(q.x - 4.3, 0, q.z - 1.8, q.x + 4.3, 3, q.z + 1.8);
        }
      } else if (type === 'depo') {
        const q = s(6, 6);
        if (q) {
          for (const [dx, dz] of [[-1.8, -1.8], [1.8, -1.8], [-1.8, 1.8], [1.8, 1.8]]) B.cyl(q.x + dx, q.z + dz, 0.2, 0, 8, c.metal, false, { seg: 6 });
          B.cyl(q.x, q.z, 2.6, 8, 13, c.wood(0x7a5a3a), true, { seg: 20 });
          B.add(new THREE.ConeGeometry(2.9, 1.6, 20), Art.std(0x546e7a, { metal: 0.4 }), q.x, 13.8, q.z);
        }
        for (let k = 0; k < 2; k++) {
          const p = s(8, 1.2);
          if (p) B.add(new THREE.CylinderGeometry(0.3, 0.3, 8, 10), c.metal, p.x, 0.4, p.z, { rz: Math.PI / 2 });
        }
      }
      // her bölgede korkuluklarda güvercinler
      for (let k = 0; k < 3; k++) RoofStyle.pigeon(c, i * GW + rr(4, 36), 1.85, (c.R() < 0.5 ? -1 : 1) * (GD / 2 + 0.5));
      RoofStyle.themeDecor(c, i);
    });
  }

  // Bacadan tüten duman: yükselip büyüyen, sönen griler.
  function smoke(c, x, y, z) {
    const { scene, st, rr } = c;
    const puffs = [];
    for (let k = 0; k < 6; k++) {
      const m = new THREE.Mesh(new THREE.SphereGeometry(0.6, 10, 8), new THREE.MeshStandardMaterial({ color: 0xcfd2d6, transparent: true, opacity: 0.5, depthWrite: false, roughness: 1 }));
      scene.add(m);
      puffs.push({ m, t: k / 6 * 3 + rr(0, 0.3) });
    }
    st.updates.push((dt) => {
      for (const p of puffs) {
        p.t = (p.t + dt) % 3;
        const k = p.t / 3;
        p.m.position.set(x + Math.sin(p.t * 2) * 0.3 + k * 1.5, y + k * 6, z);
        p.m.scale.setScalar(0.6 + k * 2);
        p.m.material.opacity = 0.45 * (1 - k);
      }
    });
  }

  // Panel temizleme robotu: alçak gövde, önde dönen fırça.
  function cleanerModel(B) {
    const g = new THREE.Group();
    B.add(Art.roundBox(2.4, 0.7, 2.6, 0.3), Art.std(0xffb300, { rough: 0.35 }), 0, 0.55, 0, { parent: g });
    const brush = B.add(new THREE.CylinderGeometry(0.4, 0.4, 2.6, 14), Art.std(0x1e88e5, { rough: 0.9 }), 0, 0.4, 1.5, { parent: g, rz: Math.PI / 2 });
    for (const sx of [-1.1, 1.1]) for (const sz of [-0.9, 0.6]) B.add(new THREE.CylinderGeometry(0.3, 0.3, 0.25, 12), Art.std(0x222222, { rough: 0.8 }), sx, 0.3, sz, { parent: g, rz: Math.PI / 2 });
    const light = B.add(new THREE.SphereGeometry(0.16, 10, 8), new THREE.MeshBasicMaterial({ color: 0x69f0ae }), 0, 1.0, 0.6, { parent: g, cast: false });
    g.userData.spin = (dt) => { brush.rotation.x += dt * 14; light.material.color.setHex(Math.sin(performance.now() * 0.006) > 0 ? 0x69f0ae : 0x1b5e20); };
    return g;
  }

  // ---------- tehlikeler ----------
  function hazards(c) {
    const { B, n, zones, style, zoneOf } = c;
    const firstOf = (type) => zones.indexOf(type);
    const list = [];
    // martı: antenlerde, terasta ya da çamaşır iplerinde, arka korkuluğun üstünde bekler
    const gullZone = ['anten', 'teras', 'camasir'].map(firstOf).find((i) => i >= 0);
    if (gullZone !== undefined) {
      list.push(Adventure.hazard.crow(c, new V3(gullZone * GW + 20, 2.6, -GD / 2 + 0.2),
        (a) => a.state === 'land' && zoneOf(a.pos.x) === gullZone,
        { bird: Level9.gull(), toast: L('Martı! Az kalsın kapıyordu!', 'Seagull! It nearly snatched you!') }));
    }
    // kedi: kiremitli çatıda güneşleniyor
    const tiles = firstOf('kiremit');
    if (tiles >= 0) list.push(Adventure.hazard.cat(c, tiles * GW + 20, 13, { hat: style.pet, bed: 0xb5502f }));
    // panel temizleme robotu: güneş panellerinin arasında dolaşır
    const solar = firstOf('gunes');
    if (solar >= 0 && n >= 2) {
      const path = [[solar * GW + 6, 14.5], [solar * GW + 34, 14.5], [solar * GW + 34, -13.5], [solar * GW + 6, -13.5]];
      list.push(Adventure.hazard.rover(c, cleanerModel(B), path, { speed: 3, toast: L('Vızzz! Panel temizleme robotu seni itti!', 'Whirr! The panel-cleaning robot pushed you away!') }));
    }
    return list;
  }

  function hints(c) {
    const { st, zones, zoneOf, hint, n } = c;
    const at = (type) => zones.indexOf(type);
    const gullZone = ['anten', 'teras', 'camasir'].map(at).find((i) => i >= 0);
    if (gullZone !== undefined) st.addZone((p) => zoneOf(p.x) === gullZone, hint(L('Korkulukta bir martı bekliyor. Çatıda uzun kalırsan dalar!', 'A seagull is waiting on the parapet. Stay on the roof too long and it swoops down!'), 7));
    if (at('kiremit') >= 0) st.addZone((p) => zoneOf(p.x) === at('kiremit'), hint(L('Kiremitlerde bir kedi güneşleniyor. Yanında çırpınırsan uyanır!', 'A cat is sunbathing on the tiles. Flap around near it and it wakes up!'), 7));
    if (n >= 2 && at('gunes') >= 0) st.addZone((p) => zoneOf(p.x) === at('gunes'), hint(L('Panel temizleme robotu dolaşıyor. Yere inersen dikkat!', 'A panel-cleaning robot is roaming around. Careful if you land!'), 6));
  }

  const DEF = {
    key: 'r', PLAN, NAMES,
    styles: RoofStyle.STYLES, mood: RoofStyle.mood,
    music: () => 'roof',
    seed: (n) => 15485863 * n + 7,
    ZW: GW, ZD: GD, ZMAX: 10, EXIT_S: 8.2,
    setup, furniture, containerOpts, buildContainer, start, decorate, hazards, hints,
    camBounds: (c) => [0.5, 0.5, -GD / 2 + 0.5, c.X1 - 0.5, 40, GD / 2 - 0.5],
    title: (c) => L(`Test Çatısı ${c.n}: ${c.style.name}`, `Test Roof ${c.n}: ${c.style.name}`),
    doneText: (c) => L(`Memo çatılardan geçti: ${c.zones.map((t) => NAMES[t]).join(', ')}!`,
      `Memo crossed the rooftops: ${c.zones.map((t) => NAMES[t]).join(', ')}!`),
  };

  const create = (ctx, n) => Adventure.create(ctx, n, DEF);
  return { create, PLAN, NAMES };
})();
