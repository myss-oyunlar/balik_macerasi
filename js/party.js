'use strict';

// Bilim insanının test partisi: macera bölümleri (parkurlar). Memo masadaki bir akvaryumda başlar;
// süslü parti salonlarından balon kemerli geçitlerle ilerler. Kaplar bardaklar, punç kâseleri,
// jöle kâseleri ve küçük akvaryumlardır. Dans pistinin zemini yanıp söner, disko topu döner.
// Rota, kaplar, yemler ve inciler Adventure'dan gelir; burada salonun görünüşü, eşyalar, kaplar,
// süsler ve tehlikeler (misafir çocuklar, palyaço, oyuncak araba) var.
const Party = (() => {
  const RW = 40, RD = 36, RH = 24;        // salon genişliği, derinliği, yüksekliği
  const DOOR = 4.2, DOOR_H = 14;          // geçidin yarı genişliği ve yüksekliği

  // Bölümlerin salon sırası (1–9)
  const PLAN = [
    ['ikram', 'dans', 'pasta'],
    ['balon', 'sahne', 'hediye'],
    ['fotograf', 'oyun', 'dans'],
    ['pasta', 'balon', 'sahne', 'ikram'],
    ['hediye', 'dans', 'oyun'],
    ['sahne', 'fotograf', 'pasta', 'balon'],
    ['oyun', 'ikram', 'hediye', 'dans'],
    ['balon', 'pasta', 'sahne', 'fotograf'],
    ['ikram', 'oyun', 'dans', 'hediye', 'sahne'],
  ];
  const NAMES = {
    sahne: L('Sahne', 'Stage'), dans: L('Dans Pisti', 'Dance Floor'), pasta: L('Pasta Masası', 'Cake Table'),
    balon: L('Balon Köşesi', 'Balloon Corner'), ikram: L('İkram Masası', 'Snack Table'), oyun: L('Oyun Köşesi', 'Games Corner'),
    hediye: L('Hediyeler', 'Presents'), fotograf: L('Fotoğraf Köşesi', 'Photo Corner'),
  };
  // wall: duvar kâğıdı çizgilerinin renkleri; floor: zemin
  const THEMES = {
    sahne: { wall: ['#2a2440', '#3a3258'], floor: 'wood' },
    dans: { wall: ['#3a2a50', '#4a3a68'], floor: 'lights' },
    pasta: { wall: ['#ffe4ef', '#ffd0e2'], floor: 'wood' },
    balon: { wall: ['#e3f2fd', '#bbdefb'], floor: 'carpet' },
    ikram: { wall: ['#fff8e1', '#ffecb3'], floor: 'wood' },
    oyun: { wall: ['#e8f5e9', '#c8e6c9'], floor: 'carpet' },
    hediye: { wall: ['#f3e5f5', '#e1bee7'], floor: 'carpet' },
    fotograf: { wall: ['#fffde7', '#fff59d'], floor: 'wood' },
  };
  const BRIGHT = [0xff4f9a, 0x4fc3f7, 0xffd23f, 0x69f0ae, 0xff7043, 0xb57cff];

  // ---------- dokular ----------
  const cache = {};
  const once = (k, f) => cache[k] || (cache[k] = f());
  const stripeTex = ([a, b]) => once('st' + a + b, () => Art.canvasTex(256, 256, (g, w, h) => {
    g.fillStyle = a; g.fillRect(0, 0, w, h);
    g.fillStyle = b;
    for (let x = 0; x < w; x += 48) g.fillRect(x, 0, 20, h);
    g.globalAlpha = 0.5; g.fillStyle = '#ffffff';
    for (let y = 24; y < h; y += 64) for (let x = 34; x < w; x += 48) { g.beginPath(); g.arc(x, y, 3, 0, 7); g.fill(); }
  }, { repeat: [8, 4] }));
  const carpetTex = () => once('carpet', () => Art.canvasTex(256, 256, (g, w, h) => {
    g.fillStyle = '#b71c4a'; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 3000; i++) { g.fillStyle = `rgba(255,255,255,${Math.random() * 0.1})`; g.fillRect(Math.random() * w, Math.random() * h, 2, 2); }
    g.strokeStyle = 'rgba(255,215,64,0.5)'; g.lineWidth = 4;
    for (let x = 32; x < w; x += 64) for (let y = 32; y < h; y += 64) { g.beginPath(); g.arc(x, y, 14, 0, 7); g.stroke(); }
  }, { repeat: [5, 5] }));
  const signTex = (text) => once('sign' + text, () => Art.canvasTex(256, 58, (g, w, h) => {
    const gr = g.createLinearGradient(0, 0, w, 0); gr.addColorStop(0, '#ff4f9a'); gr.addColorStop(1, '#7c4dff');
    g.fillStyle = gr; g.fillRect(0, 0, w, h);
    g.fillStyle = '#ffffff'; g.font = 'bold 30px Trebuchet MS, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillText(text, w / 2, h / 2 + 2);
  }));

  // ---------- salonlar, ışıklar ----------
  function setup(c) {
    const { B, W, st, scene, zones, mood, X1, pick } = c;
    scene.background = new THREE.Color(mood.bg);
    scene.add(new THREE.HemisphereLight(...mood.hemi));
    const sun = new THREE.DirectionalLight(0xffffff, 1.0);
    sun.position.set(X1 / 2 + 20, 60, 30);
    sun.target.position.set(X1 / 2, 0, 0);
    sun.castShadow = true;
    sun.shadow.mapSize.set(2048, 2048);
    Object.assign(sun.shadow.camera, { left: -X1 / 2 - 10, right: X1 / 2 + 10, top: 40, bottom: -40, near: 10, far: 200 });
    sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.05;
    scene.add(sun, sun.target);

    W.addBox(-20, -2, -40, X1 + 20, 0, 40);
    W.addBox(-2, RH, -RD / 2 - 2, X1 + 2, RH + 1, RD / 2 + 2);
    W.addBox(-1, 0, -RD / 2, 0, RH, RD / 2);
    W.addBox(X1, 0, -RD / 2, X1 + 1, RH, RD / 2);
    W.addBox(-1, 0, -RD / 2 - 1, X1 + 1, RH, -RD / 2);
    W.addBox(-1, 0, RD / 2, X1 + 1, RH, RD / 2 + 1);
    B.add(new THREE.PlaneGeometry(X1, RD), Art.std(0x2a2440, { rough: 1 }), X1 / 2, RH, 0, { rx: Math.PI / 2, cast: false });
    zones.forEach((type, i) => {
      const th = THEMES[type];
      const x0 = i * RW, cx = x0 + RW / 2;
      if (th.floor === 'lights') danceFloor(c, x0);
      else {
        const map = th.floor === 'wood' ? Props.plankTex('#a0703f') : carpetTex();
        B.add(new THREE.PlaneGeometry(RW, RD), Art.std(0xffffff, { map, rough: th.floor === 'wood' ? 0.5 : 0.95 }), cx, 0, 0, { rx: -Math.PI / 2, cast: false });
      }
      const wm = Art.std(0xffffff, { map: stripeTex(th.wall), rough: 0.9 });
      B.add(new THREE.PlaneGeometry(RW, RH), wm, cx, RH / 2, -RD / 2, { cast: false });
      B.add(new THREE.PlaneGeometry(RW, RH), wm, cx, RH / 2, RD / 2, { ry: Math.PI, cast: false });
      if (i === 0) B.add(new THREE.PlaneGeometry(RD, RH), wm, 0, RH / 2, 0, { ry: Math.PI / 2, cast: false });
      if (i === zones.length - 1) B.add(new THREE.PlaneGeometry(RD, RH), wm, X1, RH / 2, 0, { ry: -Math.PI / 2, cast: false });
      // tavan lambası
      const l = new THREE.PointLight(mood.lamp, mood.lampI, 46, 1.4);
      l.position.set(cx, RH - 3, 0);
      scene.add(l);
      // duvarlarda bayrak dizileri
      for (const z of [-RD / 2 + 0.3, RD / 2 - 0.3]) bunting(c, x0 + 2, x0 + RW - 2, z, 18);
      // geçit: ara duvar ve balon kemer
      if (i > 0) {
        const part = Art.std(0xffffff, { map: stripeTex(th.wall), rough: 0.9 });
        B.box(x0 - 0.4, 0, -RD / 2, x0 + 0.4, RH, -DOOR, part);
        B.box(x0 - 0.4, 0, DOOR, x0 + 0.4, RH, RD / 2, part);
        B.box(x0 - 0.4, DOOR_H, -DOOR, x0 + 0.4, RH, DOOR, part);
        // kapı aralığını yerden tepeye saran balon kemeri
        for (let k = 0; k <= 16; k++) {
          const a = k / 16 * Math.PI;
          B.add(new THREE.SphereGeometry(0.7, 12, 10), Art.std(BRIGHT[k % BRIGHT.length], { rough: 0.25 }), x0 + 0.6, 1 + Math.sin(a) * (DOOR_H - 1.8), Math.cos(a) * (DOOR + 0.8), { cast: false });
        }
      }
      // salon adı tabelası
      B.add(new THREE.PlaneGeometry(7, 1.6), new THREE.MeshStandardMaterial({ map: signTex(NAMES[type]) }), x0 + 0.55, DOOR_H + 2.2, 0, { ry: Math.PI / 2, cast: false });
    });
    // disko havası: renkli, dönen spot ışıkları
    if (mood.spots) {
      const spots = [];
      for (let k = 0; k < zones.length * 2; k++) {
        const l = new THREE.PointLight(pick(BRIGHT), 160, 30, 1.6);
        scene.add(l);
        spots.push({ l, x: (k + 0.5) * RW / 2, ph: k * 1.7 });
      }
      st.updates.push(() => spots.forEach((s) => { s.l.position.set(s.x + Math.sin(st.time * 0.8 + s.ph) * 8, 9, Math.cos(st.time * 0.6 + s.ph) * 10); }));
    }
    st.updates.push(Art.dust(scene, [1, 1, -RD / 2 + 1, X1 - 1, RH - 1, RD / 2 - 1], 80 * zones.length).userData.update);
  }

  // Dans pisti: renkli, yanıp sönen kareler; tavanda dönen disko topu ve yere düşen ışık lekeleri.
  function danceFloor(c, x0) {
    const { B, scene, st } = c;
    const tiles = [];
    const N = 8, S = RW / N;
    for (let i = 0; i < N; i++) for (let j = 0; j < 7; j++) {
      const m = new THREE.MeshStandardMaterial({ color: 0x222222, emissive: BRIGHT[(i + j) % BRIGHT.length], emissiveIntensity: 0.6, roughness: 0.3 });
      const t = B.add(new THREE.PlaneGeometry(S - 0.15, S - 0.15), m, x0 + (i + 0.5) * S, 0.01, -RD / 2 + (j + 0.5) * (RD / 7), { rx: -Math.PI / 2, cast: false });
      t.scale.y = (RD / 7) / S;
      tiles.push({ m, ph: (i * 7 + j) * 0.37 });
    }
    st.updates.push(() => tiles.forEach((t) => { t.m.emissiveIntensity = 0.15 + Math.max(0, Math.sin(st.time * 3 + t.ph)) * 0.75; }));
    // disko topu
    const ball = B.add(new THREE.IcosahedronGeometry(1.6, 2), Art.std(0xdddddd, { metal: 1, rough: 0.05, flat: true }), x0 + RW / 2, RH - 4, 0, { cast: false });
    B.cyl(x0 + RW / 2, 0, 0.05, RH - 2.4, RH, Art.std(0x999999), false, { seg: 4 });
    const flecks = [];
    for (let k = 0; k < 14; k++) flecks.push(Art.lampGlow(scene, x0, 0.2, 0, { color: BRIGHT[k % BRIGHT.length], size: 1.6, opacity: 0.5 }));
    st.updates.push(() => {
      ball.rotation.y = st.time * 0.8;
      flecks.forEach((f, k) => {
        const a = st.time * 0.8 + k * 0.45, r = 4 + (k % 4) * 3.5;
        f.position.set(x0 + RW / 2 + Math.cos(a) * r, 0.2, Math.sin(a) * r * 0.8);
      });
    });
  }

  // İki nokta arasında asılı renkli üçgen bayraklar.
  function bunting(c, xa, xb, z, y) {
    const { B } = c;
    const n = Math.floor((xb - xa) / 1.6);
    for (let k = 0; k < n; k++) {
      const t = (k + 0.5) / n;
      const f = B.add(new THREE.ConeGeometry(0.45, 1, 3), Art.std(BRIGHT[k % BRIGHT.length], { rough: 0.7 }), xa + (xb - xa) * t, y - Math.sin(t * Math.PI) * 1.4, z, { rx: Math.PI, cast: false });
      f.scale.z = 0.15;
    }
  }
  // Balon: ipli, hafifçe sallanır.
  function balloon(c, x, y, z, col) {
    const { B, st, rr } = c;
    const b = B.add(new THREE.SphereGeometry(0.8, 16, 12), Art.std(col, { rough: 0.2 }), x, y, z, { cast: false });
    b.scale.y = 1.15;
    B.add(new THREE.CylinderGeometry(0.02, 0.02, y, 4), Art.std(0xffffff), x, y / 2, z, { cast: false });
    const ph = rr(0, 6);
    st.updates.push(() => { b.position.x = x + Math.sin(st.time + ph) * 0.15; b.position.y = y + Math.sin(st.time * 1.3 + ph) * 0.2; });
  }

  // Kabın altına, tepesi "top" yüksekliğinde olacak bir parti eşyası koyar.
  function furniture(c, x, z, half, top, theme) {
    const { B, W, scene, rbox, pick } = c;
    if (top < 0.3) return;
    const hw = Math.max(half, 1.8);
    Art.blob(scene, x, z, hw + 0.6);
    // hediye paketi: renkli kutu, kurdele ve fiyonk
    const gift = (y0, y1, s) => {
      const col = pick(BRIGHT), rib = pick([0xffffff, 0xffd23f, 0xe53935]);
      rbox(x - s, y0, z - s, x + s, y1, z + s, Art.std(col, { rough: 0.45 }), true, 0.1);
      B.box(x - 0.2, y0, z - s - 0.02, x + 0.2, y1 + 0.02, z + s + 0.02, Art.std(rib, { rough: 0.4 }), false);
      B.box(x - s - 0.02, y0, z - 0.2, x + s + 0.02, y1 + 0.02, z + 0.2, Art.std(rib, { rough: 0.4 }), false);
    };
    if (top < 3.6) {
      gift(0, top, hw);
    } else if (top < 6.5) {
      if (theme === 'sahne') {
        // hoparlör: siyah kutu, önünde iki hoparlör
        rbox(x - hw, 0, z - hw, x + hw, top, z + hw, Art.std(0x1e1e1e, { rough: 0.5 }), true, 0.1);
        for (const y of [top * 0.3, top * 0.72]) B.add(new THREE.CircleGeometry(Math.min(hw, top * 0.25) * 0.7, 20), Art.std(0x444444, { metal: 0.4, rough: 0.4 }), x, y, z + hw + 0.02, { cast: false });
      } else {
        // örtülü parti masası
        const cloth = Art.std(pick([0xffffff, 0xf8bbd0, 0xb3e5fc, 0xfff9c4]), { rough: 0.9 });
        B.cyl(x, z, hw + 0.4, top - 0.2, top, cloth, false, { seg: 28 });
        B.cyl(x, z, hw + 0.45, 0, top - 0.2, cloth, false, { seg: 28, rTop: hw + 0.4 });
        W.addCyl(x, z, hw + 0.45, 0, top);
      }
    } else if (top < 9.8) {
      if (theme === 'sahne') {
        rbox(x - hw, 0, z - hw, x + hw, top, z + hw, Art.std(0x1e1e1e, { rough: 0.5 }), true, 0.1);
        for (let k = 0; k < 3; k++) B.add(new THREE.CircleGeometry(Math.min(hw, top * 0.15) * 0.75, 20), Art.std(0x444444, { metal: 0.4, rough: 0.4 }), x, top * (0.2 + k * 0.3), z + hw + 0.02, { cast: false });
      } else if (theme === 'pasta') {
        // katlı pasta standı (pasta değil, üstünde kap olan bir stand)
        const m = Art.std(0xffffff, { rough: 0.4 });
        B.cyl(x, z, hw + 0.5, 0, 0.3, m, false, { seg: 24 });
        B.cyl(x, z, 0.3, 0.3, top - 0.3, Art.std(0xffd23f, { metal: 0.7, rough: 0.3 }), false, { seg: 10 });
        for (const k of [0.35, 0.65]) B.cyl(x, z, hw * (1.1 - k * 0.5), top * k, top * k + 0.2, m, false, { seg: 24 });
        B.cyl(x, z, hw + 0.4, top - 0.3, top, m, false, { seg: 24 });
        W.addCyl(x, z, hw + 0.4, 0, top);
      } else {
        // üst üste iki hediye
        gift(0, top * 0.55, hw);
        gift(top * 0.55, top, hw * 0.85);
      }
    } else {
      // metal sahne kulesi: kafes ayaklar, tepede platform, renkli spot
      const truss = Art.std(0x9e9e9e, { metal: 0.8, rough: 0.3 });
      for (const [dx, dz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) B.cyl(x + dx * hw, z + dz * hw, 0.15, 0, top, truss, false, { seg: 6 });
      for (let y = 1.5; y < top - 0.5; y += 1.5) {
        B.add(new THREE.BoxGeometry(hw * 2, 0.08, 0.08), truss, x, y, z - hw, { cast: false });
        B.add(new THREE.BoxGeometry(hw * 2, 0.08, 0.08), truss, x, y, z + hw, { cast: false });
      }
      rbox(x - hw - 0.3, top - 0.35, z - hw - 0.3, x + hw + 0.3, top, z + hw + 0.3, Art.std(0x212121, { rough: 0.5 }), true, 0.06);
      W.addBox(x - hw, 0, z - hw, x + hw, top - 0.35, z + hw);
      B.add(new THREE.ConeGeometry(0.5, 0.9, 12, 1, true), Art.std(0x212121, { side: THREE.DoubleSide }), x + hw, top - 0.9, z + hw, { rx: Math.PI, cast: false });
      Art.lampGlow(scene, x + hw, top - 1.4, z + hw, { color: pick(BRIGHT), size: 2.5, opacity: 0.7 });
    }
  }

  function containerOpts(c, theme, floor) {
    const { rr } = c;
    const opts = [
      { t: 'bardak', r: rr(1.4, 1.7), h: rr(2.6, 3.2) },
      { t: 'kase', r: rr(1.7, 2.3), h: rr(1.1, 1.5) },
      { t: 'jöle kâsesi', r: rr(1.8, 2.2), h: rr(1.2, 1.5) },
    ];
    if (theme === 'ikram' || theme === 'pasta') opts.push({ t: 'punç kâsesi', r: rr(2.0, 2.4), h: rr(1.3, 1.6) }, { t: 'bardak', r: rr(1.4, 1.7), h: rr(2.6, 3.2) });
    if (theme === 'balon' || theme === 'hediye' || theme === 'oyun') opts.push({ t: 'akvaryum', r: rr(1.6, 1.9), h: rr(2.2, 2.8) });
    if (theme === 'fotograf' || theme === 'sahne') opts.push({ t: 'fanus', r: rr(1.5, 1.8), h: rr(2.4, 2.8) });
    if (floor) opts.push({ t: 'kova', r: rr(1.7, 2.0), h: rr(1.6, 2.2) }, { t: 'birikinti', r: rr(1.7, 2.1), h: 0.55 });
    return opts;
  }

  // Partiye özgü kaplar; ötekileri Adventure'un genel kapları yapar.
  function buildContainer(c, node, name) {
    const { B, scene, pick } = c;
    const { x, z, base, spec } = node;
    const bowl = (o) => B.bowl({ x, z, y: base, r: spec.r, h: spec.h, level: spec.lv, name, ...o });
    let w = null;
    if (spec.t === 'bardak') {
      w = bowl({ glass: true, flare: 0.08, wall: 0.12 });
      // pipet
      const straw = B.add(new THREE.CylinderGeometry(0.1, 0.1, spec.h + 1.2, 8), Art.std(pick([0xff4f9a, 0x4fc3f7, 0xffd23f]), { rough: 0.4 }), x + spec.r * 0.6, base + spec.h * 0.6 + 0.4, z, { cast: false });
      straw.rotation.z = -0.3;
    } else if (spec.t === 'punç kâsesi') {
      w = bowl({ glass: true, flare: 0.35, wall: 0.15 });
      for (let k = 0; k < 4; k++) B.add(new THREE.SphereGeometry(0.28, 10, 8), Art.std(pick([0xff7043, 0xffd23f, 0xe53935]), { rough: 0.5 }), x + Math.cos(k * 1.6) * spec.r * 0.5, base + spec.lv + 0.05, z + Math.sin(k * 1.6) * spec.r * 0.5, { cast: false });
    } else if (spec.t === 'jöle kâsesi') {
      w = bowl({ mat: Art.std(pick([0xe91e63, 0x7c4dff, 0x00bcd4, 0x8bc34a]), { rough: 0.15, metal: 0.1 }), flare: 0.3, wall: 0.25 });
    } else if (spec.t === 'akvaryum') {
      const s = spec.r;
      w = B.tank({ x0: x - s, z0: z - s * 0.8, x1: x + s, z1: z + s * 0.8, y: base, h: spec.h, level: spec.lv, name, plants: false, frame: pick([0xff4f9a, 0x4fc3f7, 0xffd23f]) });
    }
    if (w && base < 0.3) Art.blob(scene, x, z, spec.r + 0.5);
    return w;
  }

  // Başlangıç: örtülü bir masanın üstünde akvaryum; Memo içinde.
  function start(c) {
    const { B, zones, occupy, pick } = c;
    const AQ = { x0: 3, x1: 11, z0: -4, z1: 2, y: 5 };
    const cloth = Art.std(pick([0xffffff, 0xf8bbd0, 0xb3e5fc]), { rough: 0.9 });
    c.rbox(AQ.x0 - 1, AQ.y - 0.3, AQ.z0 - 1, AQ.x1 + 1, AQ.y, AQ.z1 + 1, cloth, true, 0.1);
    B.box(AQ.x0 - 1.05, 0.3, AQ.z0 - 1.05, AQ.x1 + 1.05, AQ.y - 0.3, AQ.z1 + 1.05, cloth, true);
    const aq = B.tank({ ...AQ, h: 5, level: 4.5, name: 'akvaryum' });
    occupy(AQ.x0 - 1, AQ.z0 - 1, AQ.x1 + 1, AQ.z1 + 1);
    return { x: 7, z: -1, surface: aq.y1, rim: AQ.y + 5, r: 4.6, water: aq, theme: zones[0], fish: new V3(7, aq.y1 - 0.6, -1), yaw: Math.PI / 2 };
  }

  // ---------- süsler ----------
  function decorate(c) {
    const { B, scene, zones, rr, pick, spot } = c;
    zones.forEach((type, i) => {
      const s = (w, d) => spot(i, w, d);
      const x0 = i * RW;
      if (type === 'sahne') {
        const p = s(14, 5);
        if (p) {
          c.rbox(p.x - 7, 0, p.z - 2.5, p.x + 7, 1.4, p.z + 2.5, Art.std(0x37274f, { rough: 0.6 }), true, 0.1);
          // DJ masası ve pikaplar
          c.rbox(p.x - 2.5, 1.4, p.z - 1, p.x + 2.5, 4, p.z + 1, Art.std(0x212121, { rough: 0.4 }), true, 0.1);
          for (const dx of [-1.3, 1.3]) {
            const rec = B.add(new THREE.CylinderGeometry(0.8, 0.8, 0.08, 24), Art.std(0x111111, { rough: 0.2 }), p.x + dx, 4.05, p.z);
            c.st.updates.push((dt) => { rec.rotation.y += dt * 4; });
          }
          B.cyl(p.x + 4.5, p.z, 0.06, 1.4, 6, Art.std(0x777777, { metal: 0.7 }), false, { seg: 6 });
          B.add(new THREE.SphereGeometry(0.25, 10, 8), Art.std(0x333333, { metal: 0.5 }), p.x + 4.5, 6.2, p.z);
        }
      } else if (type === 'pasta') {
        const p = s(5, 4);
        if (p) {
          c.rbox(p.x - 2.2, 4.2, p.z - 1.6, p.x + 2.2, 4.5, p.z + 1.6, Art.std(0xffffff, { rough: 0.9 }), true, 0.1);
          B.box(p.x - 2.25, 0, p.z - 1.65, p.x + 2.25, 4.2, p.z + 1.65, Art.std(0xf8bbd0, { rough: 0.9 }), true);
          KitchenStyle.cake(c, p.x, 4.5, p.z);
        }
      } else if (type === 'balon') {
        for (let k = 0; k < 4; k++) {
          const q = s(2.5, 2.5);
          if (!q) continue;
          for (let j = 0; j < 5; j++) balloon(c, q.x + rr(-0.8, 0.8), rr(5, 9), q.z + rr(-0.8, 0.8), pick(BRIGHT));
          B.cyl(q.x, q.z, 0.4, 0, 0.3, Art.std(0xffd23f, { metal: 0.6 }), true, { seg: 10 });
        }
      } else if (type === 'ikram') {
        const p = s(16, 3.2);
        if (p) {
          c.rbox(p.x - 8, 4.2, p.z - 1.6, p.x + 8, 4.5, p.z + 1.6, Art.std(0xffffff, { rough: 0.9 }), true, 0.1);
          B.box(p.x - 8.05, 0, p.z - 1.65, p.x + 8.05, 4.2, p.z + 1.65, Art.std(0xfff3c0, { rough: 0.9 }), true);
          for (let k = 0; k < 10; k++) B.cyl(p.x - 7 + k * 1.5, p.z, 0.32, 4.5, 5.6, Art.glass(pick([0xffcc80, 0xef9a9a, 0xc5e1a5]), 0.6), false, { seg: 12 });
          KitchenStyle.pizza(c, p.x + 4, 4.5, p.z + 0.6, 1);
        }
      } else if (type === 'oyun') {
        // tavandan sarkan pinyata (yıldız)
        const p = s(3, 3);
        if (p) {
          const star = new THREE.Group();
          star.position.set(p.x, 9, p.z);
          scene.add(star);
          B.add(new THREE.IcosahedronGeometry(1, 0), Art.std(pick(BRIGHT), { rough: 0.6, flat: true }), 0, 0, 0, { parent: star });
          for (let k = 0; k < 6; k++) {
            const d = new THREE.Vector3(Math.cos(k * 1.05), Math.sin(k * 2.1) * 0.6, Math.sin(k * 1.05)).normalize();
            const cone = B.add(new THREE.ConeGeometry(0.35, 1.2, 8), Art.std(BRIGHT[k % BRIGHT.length], { rough: 0.6 }), d.x * 1.2, d.y * 1.2, d.z * 1.2, { parent: star });
            cone.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d);
          }
          B.cyl(p.x, p.z, 0.03, 10, RH, Art.std(0xffffff), false, { seg: 4 });
          c.st.updates.push(() => { star.rotation.y = Math.sin(c.st.time * 0.9) * 0.5; });
        }
        for (let k = 0; k < 3; k++) { const q = s(2.4, 2.4); if (q) B.add(new THREE.TorusGeometry(1, 0.12, 8, 24), Art.std(pick(BRIGHT), { rough: 0.4 }), q.x, 0.12, q.z, { rx: Math.PI / 2 }); }
      } else if (type === 'hediye') {
        for (let k = 0; k < 4; k++) {
          const q = s(2.6, 2.6);
          if (!q) continue;
          const h = rr(1.2, 2.4);
          c.rbox(q.x - 1, 0, q.z - 1, q.x + 1, h, q.z + 1, Art.std(pick(BRIGHT), { rough: 0.45 }), true, 0.1);
          B.add(new THREE.TorusGeometry(0.4, 0.12, 8, 16), Art.std(0xffffff), q.x, h + 0.2, q.z, { cast: false });
        }
      } else if (type === 'fotograf') {
        const p = s(8, 2);
        if (p) {
          const tex = Art.canvasTex(256, 128, (g, w, h) => {
            g.fillStyle = '#1a237e'; g.fillRect(0, 0, w, h);
            for (let k = 0; k < 40; k++) { g.fillStyle = ['#ffd23f', '#ff4f9a', '#4fc3f7', '#ffffff'][k % 4]; g.beginPath(); g.arc(Math.random() * w, Math.random() * h, 2 + Math.random() * 4, 0, 7); g.fill(); }
          });
          B.add(new THREE.PlaneGeometry(8, 6), Art.std(0xffffff, { map: tex, rough: 0.8, side: THREE.DoubleSide }), p.x, 4, p.z, { cast: false });
          for (const dx of [-4, 4]) B.cyl(p.x + dx, p.z, 0.12, 0, 7, Art.std(0x9e9e9e, { metal: 0.6 }), true, { seg: 6 });
        }
        const t = s(2, 2);
        if (t) {
          for (let k = 0; k < 3; k++) { const a = k * Math.PI * 2 / 3; B.add(new THREE.CylinderGeometry(0.06, 0.06, 4.2, 6), Art.std(0x37474f), t.x + Math.cos(a) * 0.5, 2, t.z + Math.sin(a) * 0.5); }
          B.add(new THREE.BoxGeometry(1, 0.7, 0.6), Art.std(0x212121, { rough: 0.3 }), t.x, 4.3, t.z);
          B.add(new THREE.CylinderGeometry(0.25, 0.25, 0.4, 14), Art.std(0x37474f, { metal: 0.6 }), t.x, 4.3, t.z + 0.45, { rx: Math.PI / 2 });
        }
      }
      // her salonda birkaç balon
      for (let k = 0; k < 3; k++) balloon(c, x0 + rr(4, 36), rr(6, 10), (c.R() < 0.5 ? -1 : 1) * rr(13, 16), pick(BRIGHT));
      PartyStyle.themeDecor(c, i);
    });
  }

  // Uzaktan kumandalı oyuncak araba.
  function carModel(B) {
    const g = new THREE.Group();
    B.add(Art.roundBox(1.8, 0.7, 2.8, 0.25), Art.std(0xe53935, { rough: 0.3 }), 0, 0.6, 0, { parent: g });
    B.add(Art.roundBox(1.4, 0.6, 1.3, 0.2), Art.glass(0xbfe6ff, 0.6), 0, 1.15, -0.2, { parent: g });
    for (const sx of [-0.95, 0.95]) for (const sz of [-0.9, 0.9]) B.add(new THREE.CylinderGeometry(0.4, 0.4, 0.3, 14), Art.std(0x212121, { rough: 0.8 }), sx, 0.4, sz, { parent: g, rz: Math.PI / 2 });
    B.add(new THREE.CylinderGeometry(0.03, 0.03, 1.4, 4), Art.std(0x333333), 0.6, 1.6, -1, { parent: g });
    return g;
  }

  // ---------- tehlikeler ----------
  function hazards(c) {
    const { B, n, zones, style, rr } = c;
    const firstOf = (type) => zones.indexOf(type);
    const list = [];
    // misafir çocuklar: dans pistinde ya da oyun köşesinde
    const kidZone = ['dans', 'oyun'].map(firstOf).find((i) => i >= 0);
    if (kidZone !== undefined) list.push(...People.kids(c, () => new V3(kidZone * RW + rr(5, 35), 0, rr(10, 14))));
    // palyaço: sahnede, pastanın ya da balonların yanında
    const clownZone = ['sahne', 'pasta', 'balon'].map(firstOf).find((i) => i >= 0);
    if (clownZone !== undefined) {
      list.push(...People.walkers(c, () => new V3(clownZone * RW + rr(6, 34), 0, rr(10, 14)), [{
        name: L('Palyaço', 'Clown'), shirt: 0xff4f9a, pants: 0x1e88e5, hair: 0xff7043, shoes: 0xffd23f,
        outfit: Object.assign({ nose: true }, style.clown), scale: 1.3,
        say: L('Palyaço: Aa, bir palyaço balığı! Hadi suyuna, meslektaşım!', 'Clown: Oh, a clownfish! Back into your water, colleague!'),
      }]));
    }
    // oyuncak araba: hediyelerin ya da fotoğraf köşesinin etrafında
    const carZone = ['hediye', 'fotograf'].map(firstOf).find((i) => i >= 0);
    if (carZone !== undefined && n >= 2) {
      const x0 = carZone * RW;
      const path = [[x0 + 6, 14.5], [x0 + 34, 14.5], [x0 + 34, -13.5], [x0 + 6, -13.5]];
      list.push(Adventure.hazard.rover(c, carModel(B), path, { speed: 6, toast: L('Vınnn! Oyuncak araba sana çarptı!', 'Vroom! The toy car bumped into you!') }));
    }
    return list;
  }

  function hints(c) {
    const { st, zones, zoneOf, hint, n } = c;
    const at = (type) => zones.indexOf(type);
    const kidZone = ['dans', 'oyun'].map(at).find((i) => i >= 0);
    if (kidZone !== undefined) st.addZone((p) => zoneOf(p.x) === kidZone, hint(L('Misafir çocuklar dans ediyor. Yerde görürlerse seni başa, suyuna geri koyarlar!', 'The guests are dancing. If they see you on the floor, they put you back at the start!'), 7));
    const clownZone = ['sahne', 'pasta', 'balon'].map(at).find((i) => i >= 0);
    if (clownZone !== undefined) st.addZone((p) => zoneOf(p.x) === clownZone, hint(L('Parti palyaçosu burada! Yere inersen seni yakalar.', 'The party clown is here! Land on the floor and he catches you.'), 7));
    const carZone = ['hediye', 'fotograf'].map(at).find((i) => i >= 0);
    if (carZone !== undefined && n >= 2) st.addZone((p) => zoneOf(p.x) === carZone, hint(L('Oyuncak araba ortalıkta dolaşıyor. Yere inersen dikkat!', 'A toy car is zooming around. Careful if you land!'), 6));
  }

  const DEF = {
    key: 'p', PLAN, NAMES,
    styles: PartyStyle.STYLES, mood: PartyStyle.mood,
    music: () => 'party',
    seed: (n) => 49979687 * n + 13,
    ZW: RW, ZD: RD, ZMAX: 10, EXIT_S: 8.2,
    setup, furniture, containerOpts, buildContainer, start, decorate, hazards, hints,
    fountainMat: () => Art.std(0xf8bbd0, { rough: 0.4 }),   // partide pembe çeşme
    camBounds: (c) => [0.5, 0.5, -RD / 2 + 0.5, c.X1 - 0.5, RH - 0.5, RD / 2 - 0.5],
    title: (c) => L(`Test Partisi ${c.n}: ${c.style.name}`, `Test Party ${c.n}: ${c.style.name}`),
    doneText: (c) => L(`Memo partiden geçti: ${c.zones.map((t) => NAMES[t]).join(', ')}!`,
      `Memo made it through the party: ${c.zones.map((t) => NAMES[t]).join(', ')}!`),
  };

  const create = (ctx, n) => Adventure.create(ctx, n, DEF);
  return { create, PLAN, NAMES };
})();
