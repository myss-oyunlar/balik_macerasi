'use strict';

// Bilim insanının test kanalizasyonu: macera bölümleri (parkurlar). Memo kocaman bir klozette başlar;
// tuğla tonozlu tünel odalarından demir çerçeveli geçitlerle ilerler. Her odanın arka duvarı boyunca
// bir kanal akar. Kaplar variller, eski lastikler, teneke kutular ve kayıp lastik çizmelerdir.
// Rota, kaplar, yemler ve inciler Adventure'dan gelir; burada tünelin görünüşü, eşyalar, kaplar,
// süsler ve tehlikeler (sarnıçtaki timsah, kanal işçisi, temizlik robotu) var.
const Sewer = (() => {
  const RW = 40, RD = 36, RH = 22;        // oda genişliği, derinliği, yüksekliği
  const DOOR = 4.2, DOOR_H = 13;          // geçidin yarı genişliği ve yüksekliği
  const CZ = -14, CY = -1.6, CW = -0.3;   // kanalın ön kenarı, tabanı ve su yüzeyi

  // Bölümlerin oda sırası (1–9)
  const PLAN = [
    ['kanal', 'pompa', 'borular'],
    ['izgara', 'sarnic', 'kayip'],
    ['kuyu', 'mantar', 'kanal'],
    ['borular', 'kanal', 'sarnic', 'izgara'],
    ['kayip', 'kuyu', 'mantar'],
    ['pompa', 'sarnic', 'borular', 'kuyu'],
    ['mantar', 'izgara', 'kayip', 'kanal'],
    ['kanal', 'pompa', 'kuyu', 'sarnic', 'borular'],
    ['kanal', 'kayip', 'sarnic', 'mantar', 'pompa'],
  ];
  const NAMES = {
    kanal: L('Ana Kanal', 'Main Channel'), pompa: L('Pompa İstasyonu', 'Pump Station'), borular: L('Boru Labirenti', 'Pipe Maze'),
    izgara: L('Izgara Odası', 'Grate Room'), kuyu: L('Rögar Kuyusu', 'Manhole Shaft'), sarnic: L('Sarnıç', 'The Cistern'),
    mantar: L('Mantar Mağarası', 'Mushroom Cave'), kayip: L('Kayıp Eşyalar', 'Lost and Found'),
  };
  // brick: tuğla rengi; floor: zemin
  const THEMES = {
    kanal: { brick: '#5f6a5a', floor: 'stone' },
    pompa: { brick: '#6a5a4a', floor: 'stone' },
    borular: { brick: '#5a5f6a', floor: 'stone' },
    izgara: { brick: '#4f5552', floor: 'grate' },
    kuyu: { brick: '#6a6458', floor: 'stone' },
    sarnic: { brick: '#7a6a58', floor: 'stone' },
    mantar: { brick: '#4a4a3a', floor: 'earth' },
    kayip: { brick: '#625a5a', floor: 'stone' },
  };
  const PIPES = [0xd84315, 0x1e88e5, 0xfdd835, 0x43a047, 0x8e24aa];

  // ---------- dokular ----------
  const cache = {};
  const once = (k, f) => cache[k] || (cache[k] = f());
  const grateTex = () => once('grate', () => Art.canvasTex(256, 256, (g, w, h) => {
    g.fillStyle = '#1a1d1f'; g.fillRect(0, 0, w, h);
    g.fillStyle = '#5a6066';
    for (let x = 0; x < w; x += 32) g.fillRect(x, 0, 8, h);
    for (let y = 0; y < h; y += 32) g.fillRect(0, y, w, 6);
  }, { repeat: [10, 8] }));
  const earthTex = () => once('earth', () => Art.canvasTex(256, 256, (g, w, h) => {
    g.fillStyle = '#3a3226'; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 2500; i++) { g.fillStyle = `rgba(${Math.random() < 0.5 ? '90,80,60' : '20,18,12'},${Math.random() * 0.5})`; g.fillRect(Math.random() * w, Math.random() * h, 3, 3); }
  }, { repeat: [5, 5] }));
  const signTex = (text) => once('sign' + text, () => Art.canvasTex(256, 58, (g, w, h) => {
    g.fillStyle = '#ffffff'; g.fillRect(0, 0, w, h);
    g.fillStyle = '#1565c0'; g.fillRect(5, 5, w - 10, h - 10);
    g.fillStyle = '#ffffff'; g.font = 'bold 28px Trebuchet MS, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillText(text, w / 2, h / 2 + 2);
  }));

  // ---------- tünel odaları, ışıklar ----------
  function setup(c) {
    const { B, W, st, scene, zones, mood, X1, pick, occupy } = c;
    scene.background = new THREE.Color(mood.bg);
    scene.add(new THREE.HemisphereLight(...mood.hemi));
    const sun = new THREE.DirectionalLight(0xffffff, 0.7);
    sun.position.set(X1 / 2 + 20, 60, 30);
    sun.target.position.set(X1 / 2, 0, 0);
    sun.castShadow = true;
    sun.shadow.mapSize.set(2048, 2048);
    Object.assign(sun.shadow.camera, { left: -X1 / 2 - 10, right: X1 / 2 + 10, top: 40, bottom: -40, near: 10, far: 200 });
    sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.05;
    scene.add(sun, sun.target);

    // zemin, kanalın tabanı, tavan, dış duvarlar
    W.addBox(-20, -2, CZ, X1 + 20, 0, 40);
    W.addBox(-20, -3, -40, X1 + 20, CY, CZ);
    W.addBox(-2, RH, -RD / 2 - 2, X1 + 2, RH + 1, RD / 2 + 2);
    W.addBox(-1, -2, -RD / 2, 0, RH, RD / 2);
    W.addBox(X1, -2, -RD / 2, X1 + 1, RH, RD / 2);
    W.addBox(-1, -2, -RD / 2 - 1, X1 + 1, RH, -RD / 2);
    W.addBox(-1, -2, RD / 2, X1 + 1, RH, RD / 2 + 1);
    occupy(0, -RD / 2, X1, CZ);   // kanalın üstüne eşya konmasın
    const stone = Art.std(0xffffff, { map: Props.stoneTex(), rough: 0.9 });
    B.add(new THREE.PlaneGeometry(X1, RD), Art.std(0x2e3430, { rough: 1 }), X1 / 2, RH, 0, { rx: Math.PI / 2, cast: false });
    // kanal: taban, ön yüz ve akan su (bütün odalar boyunca)
    B.add(new THREE.PlaneGeometry(X1, RD / 2 + CZ), stone, X1 / 2, CY, (CZ - RD / 2) / 2, { rx: -Math.PI / 2, cast: false });
    B.add(new THREE.PlaneGeometry(X1, -CY), stone, X1 / 2, CY / 2, CZ, { ry: Math.PI, cast: false });
    const surf = Art.rectWater(X1, RD / 2 + CZ, { deep: 0x1f3a2c, opacity: 0.75 });
    surf.position.set(X1 / 2, CW, (CZ - RD / 2) / 2);
    scene.add(surf);
    W.addWaterBox(0, -RD / 2, X1, CZ, CY, CW, { name: 'kanal' });
    B.box(-0.5, -0.12, CZ - 0.3, X1 + 0.5, 0.12, CZ + 0.3, Art.std(0x8a8f86, { rough: 0.8 }), false);

    zones.forEach((type, i) => {
      const th = THEMES[type];
      const x0 = i * RW, cx = x0 + RW / 2;
      const floor = th.floor === 'grate' ? Art.std(0xffffff, { map: grateTex(), rough: 0.5, metal: 0.5 })
        : th.floor === 'earth' ? Art.std(0xffffff, { map: earthTex(), rough: 1 }) : stone;
      B.add(new THREE.PlaneGeometry(RW, RD / 2 - CZ), floor, cx, 0, (RD / 2 + CZ) / 2, { rx: -Math.PI / 2, cast: false });
      const wm = Art.std(0xffffff, { map: Props.brickTex(th.brick), rough: 0.95 });
      const WH = RH - CY;
      B.add(new THREE.PlaneGeometry(RW, WH), wm, cx, (RH + CY) / 2, -RD / 2, { cast: false });
      B.add(new THREE.PlaneGeometry(RW, WH), wm, cx, (RH + CY) / 2, RD / 2, { ry: Math.PI, cast: false });
      if (i === 0) B.add(new THREE.PlaneGeometry(RD, WH), wm, 0, (RH + CY) / 2, 0, { ry: Math.PI / 2, cast: false });
      if (i === zones.length - 1) B.add(new THREE.PlaneGeometry(RD, WH), wm, X1, (RH + CY) / 2, 0, { ry: -Math.PI / 2, cast: false });
      // geçit duvarlarının önünde tonoz kemerleri
      for (const ax of [x0 + 0.9, x0 + RW - 0.9]) B.add(new THREE.TorusGeometry(RD / 2, 0.5, 6, 32, Math.PI), wm, ax, RH - RD / 2, 0, { ry: Math.PI / 2, cast: false });
      // duvarlar boyunca borular
      for (const [z, y, k] of [[RD / 2 - 0.6, 16, 0], [RD / 2 - 0.6, 17.4, 1], [-RD / 2 + 0.6, 15, 2]]) {
        B.add(new THREE.CylinderGeometry(0.45, 0.45, RW, 12), Art.std(PIPES[(i + k) % PIPES.length], { metal: 0.4, rough: 0.5 }), cx, y, z, { rz: Math.PI / 2, cast: false });
      }
      // kafesli duvar lambaları ve tavan ışığı
      const l = new THREE.PointLight(mood.lamp, mood.lampI, 46, 1.4);
      l.position.set(cx, RH - 4, 0);
      scene.add(l);
      for (const lx of [x0 + 12, x0 + 28]) {
        B.add(new THREE.SphereGeometry(0.35, 10, 8), new THREE.MeshBasicMaterial({ color: mood.lamp }), lx, 11, RD / 2 - 0.5, { cast: false });
        B.add(new THREE.SphereGeometry(0.5, 6, 4), Art.std(0x333333, { metal: 0.6, flat: true }), lx, 11, RD / 2 - 0.5, { cast: false }).material.wireframe = true;
        Art.lampGlow(scene, lx, 11, RD / 2 - 0.8, { color: mood.lamp, size: 3.5, opacity: 0.5 });
      }
      // geçit: ara duvar ve demir çerçeve
      if (i > 0) {
        const part = Art.std(0xffffff, { map: Props.brickTex(th.brick), rough: 0.95 });
        B.box(x0 - 0.4, CY, -RD / 2, x0 + 0.4, RH, -DOOR, part);
        B.box(x0 - 0.4, 0, DOOR, x0 + 0.4, RH, RD / 2, part);
        B.box(x0 - 0.4, DOOR_H, -DOOR, x0 + 0.4, RH, DOOR, part);
        const iron = Art.std(0x37474f, { metal: 0.7, rough: 0.4 });
        for (const z of [-DOOR - 0.3, DOOR + 0.3]) B.box(x0 - 0.6, 0, z - 0.3, x0 + 0.6, DOOR_H, z + 0.3, iron, false);
        B.box(x0 - 0.6, DOOR_H - 0.3, -DOOR - 0.6, x0 + 0.6, DOOR_H + 0.3, DOOR + 0.6, iron, false);
        for (let k = -3; k <= 3; k++) B.add(new THREE.SphereGeometry(0.12, 6, 4), Art.std(0x90a4ae, { metal: 0.8 }), x0 + 0.62, DOOR_H, k * 1.3, { cast: false });
      }
      // oda adı tabelası
      B.add(new THREE.PlaneGeometry(7, 1.6), new THREE.MeshStandardMaterial({ map: signTex(NAMES[type]) }), x0 + 0.65, DOOR_H + 2.2, 0, { ry: Math.PI / 2, cast: false });
    });
    // kanalda yüzen birkaç şey
    for (let k = 0; k < zones.length * 2; k++) {
      const m = B.add(new THREE.BoxGeometry(0.6, 0.15, 0.4), Art.std(pick([0x6d4c2a, 0x8d8d8d, 0x4e6a3a]), { rough: 0.9 }), 0, CW, -16, { cast: false });
      const x = k * RW / 2 + 5, sp = 1.2 + (k % 3) * 0.4;
      st.updates.push(() => { m.position.x = (x + st.time * sp) % X1; m.rotation.y = st.time * 0.3 + k; });
    }
    // neon havası: renkli, dönen spot ışıkları
    if (mood.spots) {
      const spots = [];
      for (let k = 0; k < zones.length * 2; k++) {
        const l = new THREE.PointLight(pick([0xff4fd8, 0x00e5ff, 0xffea00, 0x69f0ae]), 160, 30, 1.6);
        scene.add(l);
        spots.push({ l, x: (k + 0.5) * RW / 2, ph: k * 1.7 });
      }
      st.updates.push(() => spots.forEach((s) => { s.l.position.set(s.x + Math.sin(st.time * 0.8 + s.ph) * 8, 9, Math.cos(st.time * 0.6 + s.ph) * 10); }));
    }
    st.updates.push(Art.dust(scene, [1, 1, -RD / 2 + 1, X1 - 1, RH - 1, RD / 2 - 1], 60 * zones.length).userData.update);
  }

  // Sarnıç sütunu: kaide, gövde, başlık; tepesi "top" yüksekliğinde.
  function column(c, x, z, r, top) {
    const { B, W } = c;
    const m = Art.std(0xc7b89a, { rough: 0.85 });
    B.cyl(x, z, r + 0.4, 0, 0.6, m, false, { seg: 20 });
    B.cyl(x, z, r * 0.6, 0.6, top - 0.8, m, false, { seg: 20 });
    B.cyl(x, z, r * 0.6, top - 0.8, top, m, false, { seg: 20, rTop: r + 0.3 });
    W.addCyl(x, z, r + 0.3, 0, top);
  }

  // Kabın altına, tepesi "top" yüksekliğinde olacak bir eşya koyar.
  function furniture(c, x, z, half, top, theme) {
    const { B, W, scene, rbox, pick } = c;
    if (top < 0.3) return;
    const hw = Math.max(half, 1.8);
    Art.blob(scene, x, z, hw + 0.6);
    if (theme === 'sarnic') { column(c, x, z, hw, top); return; }
    if (top < 3.6) {
      // tahta sandıklar
      const wood = c.wood(pick([0x8d6e3a, 0x6d4c2a, 0xa0703f]));
      rbox(x - hw, 0, z - hw, x + hw, top, z + hw, wood, true, 0.08);
      for (const y of [top * 0.33, top * 0.66]) B.box(x - hw - 0.03, y - 0.08, z - hw - 0.03, x + hw + 0.03, y + 0.08, z + hw + 0.03, Art.std(0x3e2a14), false);
    } else if (top < 6.5) {
      if (theme === 'pompa') {
        // pompa: mavi gövde, yanda motor, dönen kasnak
        B.cyl(x, z, hw, 0, top, Art.std(0x1e5aa8, { metal: 0.5, rough: 0.4 }), true, { seg: 24 });
        for (const y of [0.3, top - 0.3]) B.cyl(x, z, hw + 0.2, y - 0.2, y + 0.2, Art.std(0x37474f, { metal: 0.7 }), false, { seg: 24 });
        const wheel = B.add(new THREE.TorusGeometry(0.8, 0.15, 8, 20), Art.std(0xd32f2f, { metal: 0.5, rough: 0.4 }), x, top * 0.5, z + hw + 0.3, { cast: false });
        c.st.updates.push((dt) => { wheel.rotation.z += dt * 3; });
      } else {
        // dik duran beton boru parçası
        B.cyl(x, z, hw + 0.2, 0, top, Art.std(0x9e9e94, { rough: 0.95 }), true, { seg: 24 });
        B.add(new THREE.CircleGeometry(hw - 0.3, 24), Art.std(0x22261f), x, top + 0.01, z, { rx: -Math.PI / 2, cast: false });
      }
    } else if (top < 9.8) {
      if (theme === 'borular') {
        // kalın dik boru, flanşlı
        const col = pick(PIPES);
        B.cyl(x, z, hw, 0, top, Art.std(col, { metal: 0.4, rough: 0.45 }), true, { seg: 24 });
        for (const y of [top * 0.3, top * 0.65, top - 0.25]) B.cyl(x, z, hw + 0.3, y - 0.25, y + 0.25, Art.std(0x546e7a, { metal: 0.7, rough: 0.35 }), false, { seg: 24 });
      } else {
        // tuğla ayak, taş başlık
        rbox(x - hw, 0, z - hw, x + hw, top - 0.4, z + hw, Art.std(0xffffff, { map: Props.brickTex('#7a5a48'), rough: 0.95 }), true, 0.05);
        rbox(x - hw - 0.3, top - 0.4, z - hw - 0.3, x + hw + 0.3, top, z + hw + 0.3, Art.std(0xb0a898, { rough: 0.85 }), true, 0.08);
      }
    } else {
      // sarı iskele kulesi, yanında merdiven
      const steel = Art.std(0xfbc02d, { metal: 0.5, rough: 0.4 });
      for (const [dx, dz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) B.cyl(x + dx * hw, z + dz * hw, 0.15, 0, top, steel, false, { seg: 6 });
      for (let y = 1.5; y < top - 0.5; y += 1.5) {
        B.add(new THREE.BoxGeometry(hw * 2, 0.1, 0.1), steel, x, y, z - hw, { cast: false });
        B.add(new THREE.BoxGeometry(hw * 2, 0.1, 0.1), steel, x, y, z + hw, { cast: false });
        B.add(new THREE.BoxGeometry(0.1, 0.1, hw * 2), steel, x - hw, y, z, { cast: false });
      }
      rbox(x - hw - 0.3, top - 0.35, z - hw - 0.3, x + hw + 0.3, top, z + hw + 0.3, Art.std(0x5a6066, { metal: 0.6, rough: 0.4 }), true, 0.06);
      W.addBox(x - hw, 0, z - hw, x + hw, top - 0.35, z + hw);
      for (let y = 0.6; y < top; y += 0.8) B.add(new THREE.BoxGeometry(0.08, 0.08, 1.0), steel, x + hw + 0.25, y, z, { cast: false });
    }
  }

  function containerOpts(c, theme, floor) {
    const { rr } = c;
    const opts = [
      { t: 'varil', r: rr(1.4, 1.8), h: rr(2.4, 3.0) },
      { t: 'lastik', r: rr(1.6, 2.0), h: rr(1.2, 1.5) },
      { t: 'teneke', r: rr(1.4, 1.7), h: rr(2.0, 2.6) },
    ];
    if (theme === 'pompa' || theme === 'borular') opts.push({ t: 'varil', r: rr(1.4, 1.8), h: rr(2.4, 3.0) });
    if (theme === 'kayip' || theme === 'mantar') opts.push({ t: 'çizme', r: rr(1.4, 1.7), h: rr(2.4, 3.0) });
    if (theme === 'kanal' || theme === 'kuyu' || theme === 'sarnic') opts.push({ t: 'kova', r: rr(1.6, 2.0), h: rr(1.6, 2.2) });
    if (floor) opts.push({ t: 'kova', r: rr(1.7, 2.0), h: rr(1.6, 2.2) }, { t: 'birikinti', r: rr(1.7, 2.1), h: 0.55 });
    return opts;
  }

  // Kanalizasyona özgü kaplar; ötekileri Adventure'un genel kapları yapar.
  function buildContainer(c, node, name) {
    const { B, scene, pick } = c;
    const { x, z, base, spec } = node;
    const bowl = (o) => B.bowl({ x, z, y: base, r: spec.r, h: spec.h, level: spec.lv, name, ...o });
    let w = null;
    if (spec.t === 'varil') {
      const col = pick([0x1e5aa8, 0x8d4a2a, 0xf9a825, 0x2e7d32]);
      w = bowl({ mat: Art.std(col, { metal: 0.5, rough: 0.45 }), flare: 0, wall: 0.15 });
      for (const k of [0.33, 0.66]) B.add(new THREE.TorusGeometry(spec.r + 0.18, 0.08, 6, 32), Art.std(col, { metal: 0.6, rough: 0.35 }), x, base + spec.h * k, z, { rx: Math.PI / 2, cast: false });
    } else if (spec.t === 'lastik') {
      // eski araba lastiği: içi su dolu
      const rub = Art.std(0x1c1c1c, { rough: 0.9 });
      w = bowl({ mat: rub, flare: 0, wall: 0.3 });
      B.add(new THREE.TorusGeometry(spec.r + 0.5, spec.h * 0.45, 10, 32), rub, x, base + spec.h * 0.5, z, { rx: Math.PI / 2 });
    } else if (spec.t === 'teneke') {
      // teneke kutu: etiketli
      w = bowl({ mat: Art.std(0xb8bfc6, { metal: 0.9, rough: 0.25 }), flare: 0, wall: 0.12 });
      B.cyl(x, z, spec.r + 0.14, base + spec.h * 0.2, base + spec.h * 0.8, Art.std(pick([0xe53935, 0x43a047, 0xffb300, 0x1e88e5]), { rough: 0.5 }), false, { seg: 32 });
    } else if (spec.t === 'çizme') {
      // kayıp lastik çizme: konçta su, önünde burun
      const col = pick([0xfdd835, 0x2e7d32, 0xe53935]);
      w = bowl({ mat: Art.std(col, { rough: 0.35 }), flare: 0.05, wall: 0.2 });
      const side = pick([-1, 1]);
      B.add(Art.roundBox(spec.r * 1.6, spec.h * 0.4, spec.r * 2, 0.4), Art.std(col, { rough: 0.35 }), x, base + spec.h * 0.2, z + side * spec.r * 1.1);
      B.add(new THREE.BoxGeometry(spec.r * 2.2, 0.2, spec.r * 3.4), Art.std(0x212121, { rough: 0.9 }), x, base + 0.1, z + side * spec.r * 0.6, { cast: false });
    }
    if (w && base < 0.3) Art.blob(scene, x, z, spec.r + 0.5);
    return w;
  }

  // Başlangıç: kaidenin üstünde kocaman bir klozet; Memo içinde.
  function start(c) {
    const { B, zones, occupy, pick } = c;
    const X = 7, Z = -1, Y = 4.4;
    const white = Art.std(0xf5f5f5, { rough: 0.25 });
    B.cyl(X, Z, 2.0, 0, Y, white, true, { seg: 28, rTop: 3.0 });
    const bowl = B.bowl({ x: X, z: Z, y: Y, r: 3.4, h: 2.2, level: 1.8, mat: white, wall: 0.35, flare: 0.2, name: 'klozet' });
    B.add(new THREE.TorusGeometry(3.9, 0.28, 10, 40), Art.std(pick([0xffffff, 0x90caf9, 0xf8bbd0, 0xc8a165]), { rough: 0.4 }), X, Y + 2.45, Z, { rx: Math.PI / 2 });
    // rezervuar ve sifon düğmesi
    c.rbox(0.6, Y, Z - 3, 2.6, Y + 6.5, Z + 3, white, true, 0.3);
    B.cyl(1.6, Z, 0.45, Y + 6.5, Y + 6.75, Art.std(0xb0bec5, { metal: 0.8, rough: 0.2 }), false, { seg: 16 });
    // rezervuara yaslı kapak
    B.add(new THREE.CylinderGeometry(3.9, 3.9, 0.22, 36), Art.std(0xfafafa, { rough: 0.25 }), 2.95, Y + 4.1, Z, { rz: Math.PI / 2 - 0.12 });
    occupy(0.5, Z - 4.6, X + 4.6, Z + 4.6);
    return { x: X, z: Z, surface: bowl.y1, rim: Y + 2.2, r: 3.75, water: bowl, theme: zones[0], fish: new V3(X, bowl.y1 - 0.6, Z), yaw: Math.PI / 2 };
  }

  // ---------- süsler ----------
  function decorate(c) {
    const { B, scene, st, zones, rr, pick, spot, mood } = c;
    zones.forEach((type, i) => {
      const s = (w, d) => spot(i, w, d);
      const x0 = i * RW;
      if (type === 'kanal') {
        // arka duvardan kanala dökülen boru
        for (const px of [x0 + 10, x0 + 30]) {
          B.add(new THREE.CylinderGeometry(1.1, 1.1, 2.2, 18), Art.std(0x6a5a3a, { metal: 0.5, rough: 0.5 }), px, 4, -RD / 2 + 1.1, { rx: Math.PI / 2 });
          B.add(new THREE.CylinderGeometry(0.8, 1.0, 4.3, 14, 1, true), Props.streamMat(), px, 1.85, -RD / 2 + 2.1, { cast: false });
          B.smoke(px, CW, -RD / 2 + 2.3, { color: 0xe0f0f0, n: 4, rise: 1.2, grow: 1.4, drift: 0, period: 1.6, opacity: 0.35 });
        }
      } else if (type === 'pompa') {
        // büyük vanalar ve göstergeler
        for (let k = 0; k < 2; k++) {
          const p = s(3, 3);
          if (!p) continue;
          B.cyl(p.x, p.z, 0.3, 0, 3, Art.std(0x546e7a, { metal: 0.7 }), true, { seg: 10 });
          const wheel = B.add(new THREE.TorusGeometry(1.1, 0.14, 8, 24), Art.std(0xd32f2f, { metal: 0.5, rough: 0.4 }), p.x, 3.2, p.z, { rx: Math.PI / 2 });
          for (let j = 0; j < 3; j++) B.add(new THREE.BoxGeometry(2.2, 0.1, 0.1), Art.std(0xd32f2f), 0, 0, 0, { parent: wheel, rz: j * Math.PI / 3 });
          st.updates.push(() => { wheel.rotation.z = Math.sin(st.time * 0.5 + k) * 1.5; });
        }
        for (let k = 0; k < 3; k++) {
          const g = B.add(new THREE.CylinderGeometry(0.7, 0.7, 0.2, 24), Art.std(0xfafafa, { rough: 0.3 }), x0 + 8 + k * 12, 7, RD / 2 - 0.2, { rx: Math.PI / 2, cast: false });
          const needle = B.add(new THREE.BoxGeometry(0.08, 0.55, 0.05), Art.std(0xd32f2f), 0, 0.25, 0, { parent: g, cast: false });
          needle.position.set(0, 0.12, 0.2); needle.rotation.x = -Math.PI / 2;
          st.updates.push(() => { g.rotation.y = Math.sin(st.time * 1.3 + k * 2) * 0.8; });
        }
      } else if (type === 'borular') {
        // tavana uzanan renkli borular ve dirsekler
        for (let k = 0; k < 4; k++) {
          const p = s(2, 2);
          if (!p) continue;
          const col = Art.std(pick(PIPES), { metal: 0.4, rough: 0.45 });
          B.cyl(p.x, p.z, 0.6, 0, RH, col, true, { seg: 16 });
          for (const y of [3, 9, 15]) B.cyl(p.x, p.z, 0.85, y - 0.2, y + 0.2, Art.std(0x546e7a, { metal: 0.7, rough: 0.35 }), false, { seg: 16 });
        }
        B.add(new THREE.CylinderGeometry(0.8, 0.8, RW, 16), Art.std(pick(PIPES), { metal: 0.4, rough: 0.45 }), x0 + RW / 2, 19, 10, { rz: Math.PI / 2, cast: false });
      } else if (type === 'izgara') {
        // arka duvarda dönen büyük vantilatör
        const fan = new THREE.Group();
        fan.position.set(x0 + RW / 2, 9, -RD / 2 + 0.4);
        scene.add(fan);
        B.add(new THREE.TorusGeometry(4, 0.4, 10, 32), Art.std(0x37474f, { metal: 0.7, rough: 0.4 }), x0 + RW / 2, 9, -RD / 2 + 0.4, { cast: false });
        for (let k = 0; k < 4; k++) B.add(new THREE.BoxGeometry(1.3, 3.6, 0.1), Art.std(0x78909c, { metal: 0.6, rough: 0.4 }), 0, 0, 0, { parent: fan, rz: k * Math.PI / 2 }).geometry.translate(0, 1.9, 0);
        st.updates.push((dt) => { fan.rotation.z += dt * 4; });
        Art.lampGlow(scene, x0 + RW / 2, 9, -RD / 2 + 0.2, { color: mood.lamp, size: 7, opacity: 0.25 });
      } else if (type === 'kuyu') {
        // tavandaki rögar kapağından inen ışık ve duvardaki merdiven
        const hx = x0 + rr(12, 28), hz = rr(4, 10);
        B.add(new THREE.CircleGeometry(2, 28), new THREE.MeshBasicMaterial({ color: 0xfff4d0 }), hx, RH - 0.02, hz, { rx: Math.PI / 2, cast: false });
        const shaft = Art.lightShaft(2, 5, RH, { color: 0xfff0c8, strength: 0.35 });
        shaft.position.set(hx, RH, hz);
        scene.add(shaft);
        const l = new THREE.PointLight(0xfff0c8, 120, 30, 1.4);
        l.position.set(hx, RH - 2, hz);
        scene.add(l);
        const lx = x0 + rr(6, 34);
        const iron = Art.std(0x546e7a, { metal: 0.7, rough: 0.4 });
        for (const dx of [-0.6, 0.6]) B.add(new THREE.BoxGeometry(0.12, RH, 0.12), iron, lx + dx, RH / 2, RD / 2 - 0.4, { cast: false });
        for (let y = 1; y < RH; y += 0.9) B.add(new THREE.BoxGeometry(1.2, 0.1, 0.1), iron, lx, y, RD / 2 - 0.4, { cast: false });
      } else if (type === 'sarnic') {
        // kenarlarda sütun sıraları; birinin kaidesinde baş aşağı Medusa başı
        const cols = [];
        for (let k = 0; k < 5; k++) { const p = s(3, 3); if (p) { column(c, p.x, p.z, 1.0, RH); cols.push(p); } }
        if (cols.length) {
          const p = cols[0], fz = p.z > 0 ? p.z - 1.9 : p.z + 1.9;
          const face = new THREE.Group();
          face.position.set(p.x, 1.2, fz);
          face.rotation.z = Math.PI;   // baş aşağı
          scene.add(face);
          const st2 = Art.std(0xb8a888, { rough: 0.85 });
          B.add(new THREE.SphereGeometry(1.0, 18, 14), st2, 0, 0, 0, { parent: face });
          for (let k = 0; k < 9; k++) {
            const a = k / 9 * Math.PI * 2;
            const snake = B.add(new THREE.TorusGeometry(0.35, 0.1, 6, 10, Math.PI * 1.2), st2, Math.cos(a) * 1.05, Math.sin(a) * 1.05, 0, { parent: face, cast: false });
            snake.rotation.z = a;
          }
          for (const sx of [-0.35, 0.35]) B.add(new THREE.SphereGeometry(0.12, 8, 6), Art.std(0x4a4030), sx, -0.2, p.z > 0 ? -0.9 : 0.9, { parent: face, cast: false });
          Art.lampGlow(scene, p.x, 0.6, fz, { color: 0xffb060, size: 3, opacity: 0.5 });
        }
      } else if (type === 'mantar') {
        // parlayan mantarlar
        for (let k = 0; k < 4; k++) {
          const p = s(3, 3);
          if (!p) continue;
          for (let j = 0; j < 4; j++) {
            const col = pick([0x69f0ae, 0x40c4ff, 0xb388ff, 0xffd740]);
            const h = rr(0.8, 2.6), mx = p.x + rr(-1, 1), mz = p.z + rr(-1, 1);
            B.cyl(mx, mz, 0.18, 0, h, Art.std(0xeeeeee, { rough: 0.8 }), false, { seg: 8 });
            const cap = B.add(new THREE.SphereGeometry(rr(0.5, 0.9), 14, 8, 0, Math.PI * 2, 0, Math.PI / 2), Art.std(col, { emissive: col, ei: 0.9, rough: 0.4 }), mx, h, mz, { cast: false });
            cap.scale.y = 0.7;
          }
          const l = new THREE.PointLight(0x69f0ae, 50, 12, 1.6);
          l.position.set(p.x, 2, p.z);
          scene.add(l);
        }
      } else if (type === 'kayip') {
        // tuvaletlerden kaçan kayıp eşyalar: dev lastik ördek, diş fırçası, yüzük, oyuncak top
        const p = s(4, 4);
        if (p) {
          const yel = Art.std(0xffd600, { rough: 0.35 });
          B.add(new THREE.SphereGeometry(1.6, 18, 14), yel, p.x, 1.5, p.z).scale.set(1.2, 0.9, 1);
          B.add(new THREE.SphereGeometry(1.0, 16, 12), yel, p.x + 1.1, 3.0, p.z);
          B.add(new THREE.ConeGeometry(0.45, 0.9, 12), Art.std(0xff8f00, { rough: 0.4 }), p.x + 2.2, 2.9, p.z, { rz: -Math.PI / 2 });
          for (const s2 of [-0.45, 0.45]) B.add(new THREE.SphereGeometry(0.14, 8, 6), Art.std(0x111111), p.x + 1.8, 3.3, p.z + s2, { cast: false });
          c.W.addCyl(p.x, p.z, 1.8, 0, 3.6);
        }
        const q = s(5, 2);
        if (q) {
          B.add(new THREE.BoxGeometry(5, 0.4, 0.5), Art.std(pick([0x29b6f6, 0xef5350, 0x66bb6a]), { rough: 0.3 }), q.x, 0.2, q.z);
          B.add(new THREE.BoxGeometry(1.2, 0.8, 0.5), Art.std(0xffffff, { rough: 0.9 }), q.x + 2, 0.8, q.z, { cast: false });
        }
        const r = s(2.5, 2.5);
        if (r) {
          B.add(new THREE.TorusGeometry(0.9, 0.22, 10, 28), Art.std(0xffc83a, { metal: 0.9, rough: 0.2 }), r.x, 0.22, r.z, { rx: Math.PI / 2 });
          B.add(new THREE.OctahedronGeometry(0.45), Art.glass(0xe0f7ff, 0.6), r.x + 0.9, 0.5, r.z, { cast: false });
        }
        const b = s(2.5, 2.5);
        if (b) B.add(new THREE.SphereGeometry(1, 16, 12), Art.std(pick([0xe53935, 0x1e88e5, 0xfdd835]), { rough: 0.4 }), b.x, 1, b.z);
      }
      // her odada birkaç varil ya da sandık
      for (let k = 0; k < 2; k++) {
        const q = s(2.4, 2.4);
        if (!q) continue;
        if (c.R() < 0.5) B.cyl(q.x, q.z, 0.9, 0, 2.4, Art.std(pick([0x1e5aa8, 0x8d4a2a, 0xf9a825]), { metal: 0.5, rough: 0.45 }), true, { seg: 18 });
        else c.rbox(q.x - 1, 0, q.z - 1, q.x + 1, 2, q.z + 1, c.wood(0x8d6e3a), true, 0.08);
      }
      SewerStyle.themeDecor(c, i);
    });
  }

  // Sarnıç timsahı: uzun gövde, açılıp kapanan çene, sallanan kuyruk.
  function crocModel(hat) {
    const g = new THREE.Group();
    const skin = Art.std(0x4c7a3a, { rough: 0.7 }), belly = Art.std(0xc8d48a, { rough: 0.8 });
    const add = (geo, mat, x, y, z, parent = g) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.castShadow = true; parent.add(m); return m; };
    add(Art.roundBox(1.8, 1.0, 3.4, 0.45), skin, 0, 0.9, 0);
    add(Art.roundBox(1.5, 0.3, 3.0, 0.15), belly, 0, 0.45, 0);
    for (let k = 0; k < 5; k++) add(new THREE.ConeGeometry(0.16, 0.35, 5), skin, 0, 1.5, -1.2 + k * 0.6);
    const head = new THREE.Group();
    head.position.set(0, 1.0, 1.7);
    g.add(head);
    add(Art.roundBox(1.4, 0.5, 2.0, 0.2), skin, 0, 0.1, 1.0, head);
    const jaw = new THREE.Group();
    head.add(jaw);
    add(Art.roundBox(1.3, 0.3, 1.9, 0.15), belly, 0, -0.3, 1.0, jaw);
    for (const s of [-1, 1]) {
      add(new THREE.SphereGeometry(0.28, 10, 8), skin, s * 0.45, 0.5, 0.3, head);
      add(new THREE.SphereGeometry(0.17, 10, 8), Art.std(0xfff59d, { rough: 0.2 }), s * 0.47, 0.58, 0.48, head);
      add(new THREE.SphereGeometry(0.08, 8, 6), Art.std(0x111111), s * 0.48, 0.6, 0.62, head);
      for (let k = 0; k < 4; k++) add(new THREE.ConeGeometry(0.06, 0.16, 4), Art.std(0xffffff), s * 0.6, -0.08, 0.6 + k * 0.4, head).rotation.x = Math.PI;
    }
    if (hat) { const h = Fish.makeHat(hat); h.scale.setScalar(6); h.position.set(0, 0.6, 0.35); head.add(h); }
    const legs = [];
    for (const [sx, sz] of [[-1, 1.1], [1, 1.1], [-1, -1.1], [1, -1.1]]) {
      const l = new THREE.Group();
      l.position.set(sx * 0.95, 0.8, sz);
      add(new THREE.CapsuleGeometry(0.22, 0.5, 4, 8), skin, sx * 0.2, -0.4, 0, l);
      g.add(l);
      legs.push(l);
    }
    const tail = [];
    let parent = g, z = -1.7;
    for (let k = 0; k < 4; k++) {
      const seg = new THREE.Group();
      seg.position.set(0, k ? 0 : 0.85, z);
      parent.add(seg);
      add(Art.roundBox(1.2 - k * 0.25, 0.7 - k * 0.12, 1.0, 0.2), skin, 0, 0, -0.5, seg);
      tail.push(seg);
      parent = seg; z = -0.9;
    }
    let ph = 0, t = 0;
    // speed: yürüme hızı, chomp: 0…1 çene açık
    g.userData.animate = (dt, speed, chomp) => {
      t += dt; ph += dt * (1.5 + speed * 5);
      legs.forEach((l, i) => { l.rotation.x = Math.sin(ph + (i % 2 ? Math.PI : 0) + (i > 1 ? Math.PI : 0)) * 0.6 * Math.min(1, speed); });
      tail.forEach((s, i) => { s.rotation.y = Math.sin(t * (speed > 0 ? 6 : 2) - i * 0.7) * 0.25; });
      jaw.rotation.x = 0.05 + Math.max(chomp, Math.max(0, Math.sin(t * 0.7)) * 0.15) * 0.7;
      head.rotation.x = -chomp * 0.25;
    };
    return g;
  }

  // Kanal temizleme robotu: sarı gövde, önünde dönen fırçalar, tepede yanıp sönen ışık.
  function robotModel(B) {
    const g = new THREE.Group();
    B.add(Art.roundBox(2.4, 1.1, 2.8, 0.35), Art.std(0xfbc02d, { rough: 0.35 }), 0, 0.85, 0, { parent: g });
    B.add(Art.roundBox(2.5, 0.25, 2.9, 0.1), Art.std(0x212121, { rough: 0.6 }), 0, 0.3, 0, { parent: g });
    const brushes = [];
    for (const sx of [-0.8, 0.8]) {
      const b = B.add(new THREE.CylinderGeometry(0.55, 0.55, 0.2, 12), Art.std(0x1e88e5, { rough: 0.9 }), sx, 0.2, 1.5, { parent: g });
      brushes.push(b);
    }
    const beacon = B.add(new THREE.SphereGeometry(0.25, 10, 8), new THREE.MeshBasicMaterial({ color: 0xff6f00 }), 0, 1.6, -0.6, { parent: g, cast: false });
    for (const sx of [-0.6, 0.6]) B.add(new THREE.CircleGeometry(0.2, 12), new THREE.MeshBasicMaterial({ color: 0xfff9c4 }), sx, 0.95, 1.42, { parent: g, cast: false });
    let t = 0;
    g.userData.spin = (dt) => { t += dt; brushes.forEach((b, i) => { b.rotation.y += dt * (i ? 10 : -10); }); beacon.visible = Math.sin(t * 8) > 0; };
    return g;
  }

  // ---------- tehlikeler ----------
  function hazards(c) {
    const { B, n, zones, style, rr } = c;
    const firstOf = (type) => zones.indexOf(type);
    const list = [];
    // timsah: sarnıçta alçaktaki balığa yürür
    const crocZone = firstOf('sarnic');
    if (crocZone >= 0) {
      list.push(Adventure.hazard.chaser(c, crocModel(style.croc), {
        x0: crocZone * RW, reachY: 4.5, run: 3.4, walk: 1.2, animRun: 2.0, animWalk: 0.7,
        toast: L('Timsah: Hap! …Şaka şaka, ben balık yemem. Haydi başa!', 'Crocodile: Snap! …Just kidding, I don\'t eat fish. Back to the start!'), sound: 'gulp',
      }));
    }
    // kanal işçisi: pompa istasyonunda, kuyuda ya da ızgara odasında
    const workerZone = ['pompa', 'kuyu', 'izgara'].map(firstOf).find((i) => i >= 0);
    if (workerZone !== undefined) {
      list.push(...People.walkers(c, () => new V3(workerZone * RW + rr(6, 34), 0, rr(9, 14)), [{
        name: L('Kanal işçisi', 'Sewer worker'), shirt: 0xff7a1a, pants: 0x1e3a5f, hair: 0x4e342e, shoes: 0xfdd835,
        outfit: style.worker, scale: 1.3,
        say: L('Kanal işçisi: Kaybolmuş bir balık! Seni suyuna götüreyim.', 'Sewer worker: A lost little fish! Let me take you back to your water.'),
      }]));
    }
    // temizlik robotu: boru labirentinde ya da kayıp eşyalarda
    const robotZone = ['borular', 'kayip'].map(firstOf).find((i) => i >= 0);
    if (robotZone !== undefined && n >= 2) {
      const x0 = robotZone * RW;
      const path = [[x0 + 6, 14.5], [x0 + 34, 14.5], [x0 + 34, -12], [x0 + 6, -12]];
      list.push(Adventure.hazard.rover(c, robotModel(B), path, { speed: 4.5, toast: L('Fırrr! Temizlik robotu seni süpürdü!', 'Whirr! The cleaning robot swept you away!') }));
    }
    return list;
  }

  function hints(c) {
    const { st, zones, zoneOf, hint, n } = c;
    const at = (type) => zones.indexOf(type);
    if (at('sarnic') >= 0) st.addZone((p) => zoneOf(p.x) === at('sarnic'), hint(L('Sarnıçta bir timsah yaşıyor! Alçakta kalırsan yanına gelir. Sütunların üstündeki kaplardan git!',
      'A crocodile lives in the cistern! Stay low and it comes over. Take the containers on top of the columns!'), 8));
    const workerZone = ['pompa', 'kuyu', 'izgara'].map(at).find((i) => i >= 0);
    if (workerZone !== undefined) st.addZone((p) => zoneOf(p.x) === workerZone, hint(L('Kanal işçisi iş başında. Yerde görürse seni başa, suyuna geri koyar!',
      'The sewer worker is on duty. If he sees you on the floor, he puts you back at the start!'), 7));
    const robotZone = ['borular', 'kayip'].map(at).find((i) => i >= 0);
    if (robotZone !== undefined && n >= 2) st.addZone((p) => zoneOf(p.x) === robotZone, hint(L('Temizlik robotu ortalıkta dolaşıyor. Yere inersen dikkat!',
      'A cleaning robot is roaming around. Careful if you land!'), 6));
  }

  const DEF = {
    key: 'c', PLAN, NAMES,
    styles: SewerStyle.STYLES, mood: SewerStyle.mood,
    music: () => 'sewer',
    seed: (n) => 15485863 * n + 101,
    ZW: RW, ZD: RD, ZMAX: 10, EXIT_S: 8.2,
    high: { sarnic: 6.5 },                // timsahın sarnıcında kaplar bu yükseklikten aşağı inmez
    setup, furniture, containerOpts, buildContainer, start, decorate, hazards, hints,
    fountainMat: () => Art.std(0x9e9e94, { rough: 0.9 }),   // kanalizasyonda beton çeşme
    camBounds: (c) => [0.5, 0.5, -RD / 2 + 0.5, c.X1 - 0.5, RH - 0.5, RD / 2 - 0.5],
    title: (c) => L(`Test Kanalizasyonu ${c.n}: ${c.style.name}`, `Test Sewer ${c.n}: ${c.style.name}`),
    doneText: (c) => L(`Memo kanalizasyondan geçti: ${c.zones.map((t) => NAMES[t]).join(', ')}!`,
      `Memo made it through the sewer: ${c.zones.map((t) => NAMES[t]).join(', ')}!`),
  };

  const create = (ctx, n) => Adventure.create(ctx, n, DEF);
  return { create, PLAN, NAMES };
})();
