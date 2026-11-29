'use strict';

// Bilim insanının test mutfağı: macera bölümleri (parkurlar). Memo koca bir kazanda başlar; fayanslı
// mutfak odalarından sallanan kapılarla geçer. Ocakların üstündeki tencerelere isabet etmek gerekir:
// kızgın ocağa düşen balık yanar ve başa döner.
// Rota, kaplar, yemler ve inciler Adventure'dan gelir; burada mutfağın görünüşü, eşyalar, kaplar,
// süsler ve tehlikeler (kızgın ocaklar, aşçı, fare) var.
const Kitchen = (() => {
  const RW = 40, RD = 36, RH = 24;        // oda genişliği, derinliği, yüksekliği
  const DOOR = 4.2, DOOR_H = 14;          // kapı aralığının yarı genişliği ve yüksekliği

  // Bölümlerin oda sırası (1–9)
  const PLAN = [
    ['tezgah', 'ocak', 'servis'],
    ['kiler', 'bulasik', 'tezgah'],
    ['salon', 'servis', 'ocak'],
    ['soguk', 'kiler', 'firin', 'tezgah'],
    ['firin', 'ocak', 'bulasik'],
    ['servis', 'salon', 'soguk', 'ocak'],
    ['bulasik', 'firin', 'kiler', 'salon'],
    ['tezgah', 'soguk', 'ocak', 'servis'],
    ['kiler', 'firin', 'ocak', 'bulasik', 'salon'],
  ];
  const NAMES = {
    ocak: L('Ocaklar', 'Stoves'), tezgah: L('Hazırlık Tezgâhı', 'Prep Counter'), bulasik: L('Bulaşıkhane', 'Dish Room'),
    kiler: L('Kiler', 'Pantry'), soguk: L('Soğuk Oda', 'Cold Room'), firin: L('Fırın', 'Bakery'),
    salon: L('Yemek Salonu', 'Dining Room'), servis: L('Servis Penceresi', 'Serving Hatch'),
  };
  // wall: duvar fayansı renkleri, floor: zemin, tint: oda ışığının rengi (yoksa bölümün lambası)
  const THEMES = {
    ocak: { wall: ['#ffffff', '#c9d3d8'], floor: 'tile' },
    tezgah: { wall: ['#f4fbff', '#c5d8e2'], floor: 'tile' },
    bulasik: { wall: ['#e8f6fb', '#b8d8e4'], floor: 'tile' },
    kiler: { wall: ['#f3ead8', '#d8c8a8'], floor: 'tile' },
    soguk: { wall: ['#dff0ff', '#a8c8e8'], floor: 'tile', tint: 0xbfe0ff },
    firin: { wall: ['#fff1e0', '#e0c0a0'], floor: 'tile' },
    salon: { wall: ['#f6e7d0', '#d9b88a'], floor: 'wood' },
    servis: { wall: ['#ffffff', '#d0d8dc'], floor: 'tile' },
  };

  // ---------- dokular ----------
  const cache = {};
  const once = (k, f) => cache[k] || (cache[k] = f());
  // metro fayansı: dikdörtgen fayanslar, aralarında derz
  const subwayTex = ([a, b]) => once('sub' + a + b, () => Art.canvasTex(256, 256, (g, w, h) => {
    g.fillStyle = b; g.fillRect(0, 0, w, h);
    for (let y = 0; y < 16; y++) for (let x = -1; x < 5; x++) {
      g.fillStyle = a;
      g.fillRect(x * 64 + (y % 2) * 32 + 2, y * 16 + 2, 60, 12);
    }
  }, { repeat: [10, 6] }));
  const signTex = (text) => once('sign' + text, () => Art.canvasTex(256, 58, (g, w, h) => {
    g.fillStyle = '#263238'; g.fillRect(0, 0, w, h);
    g.fillStyle = '#ffffff'; g.font = 'bold 32px Trebuchet MS, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillText(text, w / 2, h / 2 + 2);
  }));

  // ---------- odalar, ışıklar ----------
  function setup(c) {
    const { B, W, scene, zones, mood, X1, st } = c;
    scene.background = new THREE.Color(mood.bg);
    scene.add(new THREE.HemisphereLight(...mood.hemi));
    const sun = new THREE.DirectionalLight(0xffffff, 1.2);
    sun.position.set(X1 / 2 + 20, 60, 30);
    sun.target.position.set(X1 / 2, 0, 0);
    sun.castShadow = true;
    sun.shadow.mapSize.set(2048, 2048);
    Object.assign(sun.shadow.camera, { left: -X1 / 2 - 10, right: X1 / 2 + 10, top: 40, bottom: -40, near: 10, far: 200 });
    sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.05;
    scene.add(sun, sun.target);

    c.steel = Art.std(0xd6dde2, { metal: 0.75, rough: 0.28 });
    c.darkSteel = Art.std(0x78858f, { metal: 0.7, rough: 0.35 });
    c.hot = [];   // kızgın ocak yüzeyleri: { x0, z0, x1, z1, y }

    W.addBox(-20, -2, -40, X1 + 20, 0, 40);
    W.addBox(-2, RH, -RD / 2 - 2, X1 + 2, RH + 1, RD / 2 + 2);
    W.addBox(-1, 0, -RD / 2, 0, RH, RD / 2);
    W.addBox(X1, 0, -RD / 2, X1 + 1, RH, RD / 2);
    W.addBox(-1, 0, -RD / 2 - 1, X1 + 1, RH, -RD / 2);
    W.addBox(-1, 0, RD / 2, X1 + 1, RH, RD / 2 + 1);
    B.add(new THREE.PlaneGeometry(X1, RD), Art.std(0xf4f4f2, { rough: 1 }), X1 / 2, RH, 0, { rx: Math.PI / 2, cast: false });
    zones.forEach((type, i) => {
      const th = THEMES[type];
      const x0 = i * RW, cx = x0 + RW / 2;
      const fmap = th.floor === 'wood' ? Props.plankTex('#8a5a3a') : Props.tileTex('#f2efe8', '#2f3a44', 8);
      B.add(new THREE.PlaneGeometry(RW, RD), Art.std(0xffffff, { map: fmap, rough: th.floor === 'wood' ? 0.7 : 0.3 }), cx, 0, 0, { rx: -Math.PI / 2, cast: false });
      const wm = Art.std(th.tint || 0xffffff, { map: subwayTex(th.wall), rough: 0.35 });
      B.add(new THREE.PlaneGeometry(RW, RH), wm, cx, RH / 2, -RD / 2, { cast: false });
      B.add(new THREE.PlaneGeometry(RW, RH), wm, cx, RH / 2, RD / 2, { ry: Math.PI, cast: false });
      if (i === 0) B.add(new THREE.PlaneGeometry(RD, RH), wm, 0, RH / 2, 0, { ry: Math.PI / 2, cast: false });
      if (i === zones.length - 1) B.add(new THREE.PlaneGeometry(RD, RH), wm, X1, RH / 2, 0, { ry: -Math.PI / 2, cast: false });
      // sarkıt lambalar (soğuk odada mavimsi)
      const lampCol = th.tint || mood.lamp;
      for (const lx of [cx - 9, cx + 9]) {
        const l = new THREE.PointLight(lampCol, mood.lampI * 0.6, 40, 1.4);
        l.position.set(lx, RH - 5, 0);
        scene.add(l);
        B.cyl(lx, 0, 0.04, RH - 4, RH, c.darkSteel, false, { seg: 4 });
        B.add(new THREE.ConeGeometry(1.4, 1.2, 20, 1, true), Art.std(0x37474f, { metal: 0.5, rough: 0.4, side: THREE.DoubleSide }), lx, RH - 4.4, 0, { cast: false });
        B.add(new THREE.SphereGeometry(0.4, 12, 10), Art.std(0xffffff, { emissive: lampCol, ei: 1.6 }), lx, RH - 4.9, 0, { cast: false });
        Art.lampGlow(scene, lx, RH - 5, 0, { color: lampCol, size: 5, opacity: 0.45 });
      }
      if (type === 'soguk') st.updates.push(Art.dust(scene, [x0 + 1, 1, -RD / 2 + 1, x0 + RW - 1, RH - 1, RD / 2 - 1], 260).userData.update);
      // ara duvar, kapı aralığı ve iki yana açılmış sallanan kapı kanatları
      if (i > 0) {
        const part = Art.std(0xeceff1, { rough: 0.6 });
        B.box(x0 - 0.4, 0, -RD / 2, x0 + 0.4, RH, -DOOR, part);
        B.box(x0 - 0.4, 0, DOOR, x0 + 0.4, RH, RD / 2, part);
        B.box(x0 - 0.4, DOOR_H, -DOOR, x0 + 0.4, RH, DOOR, part);
        for (const s of [-1, 1]) {
          const leaf = new THREE.Group();
          leaf.position.set(x0, 0, s * DOOR);
          leaf.rotation.y = s * 1.2;
          scene.add(leaf);
          B.add(new THREE.BoxGeometry(0.2, 7, DOOR * 0.95), c.steel, 0, 6, -s * DOOR * 0.48, { parent: leaf });
          B.add(new THREE.CircleGeometry(0.7, 20), Art.glass(0xcfe8ff, 0.5), 0.12, 8, -s * DOOR * 0.48, { parent: leaf, ry: Math.PI / 2, cast: false });
        }
      }
      // oda adı tabelası
      B.add(new THREE.PlaneGeometry(7, 1.6), new THREE.MeshStandardMaterial({ map: signTex(NAMES[type]) }), x0 + 0.55, DOOR_H + 2.2, 0, { ry: Math.PI / 2, cast: false });
    });
    KitchenStyle.ambience(c);
  }

  // Ocak: dört gözü kızgın, ortadaki göze tencere oturur. Kızgın yüzey c.hot'a eklenir.
  function stove(c, x, z, hw, top) {
    const { B, scene, st } = c;
    c.rbox(x - hw - 0.3, 0, z - hw - 0.3, x + hw + 0.3, top - 0.25, z + hw + 0.3, c.steel, true, 0.2);
    B.box(x - hw - 0.35, top - 0.25, z - hw - 0.35, x + hw + 0.35, top, z + hw + 0.35, Art.std(0x263238, { rough: 0.4 }), true);
    // fırın kapağı ve düğmeler
    const front = z + hw + 0.32;
    if (top > 3) {
      B.box(x - hw * 0.8, 0.8, front, x + hw * 0.8, top * 0.6, front + 0.06, Art.std(0x37474f, { metal: 0.4, rough: 0.3 }), false);
      B.box(x - hw * 0.5, top * 0.45, front + 0.05, x + hw * 0.5, top * 0.5, front + 0.12, c.steel, false);
    }
    for (let k = 0; k < 4; k++) B.add(new THREE.CylinderGeometry(0.15, 0.15, 0.2, 10), Art.std(0x212121), x - hw * 0.6 + k * hw * 0.4, top - 0.55, front + 0.08, { rx: Math.PI / 2, cast: false });
    // köşelerde kızgın gözler
    const glow = [];
    for (const [dx, dz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) {
      const bx = x + dx * (hw + 0.05), bz = z + dz * (hw + 0.05);
      const ring = B.add(new THREE.TorusGeometry(0.45, 0.08, 8, 20), Art.std(0xff3d00, { emissive: 0xff3d00, ei: 1.5 }), bx, top + 0.03, bz, { rx: Math.PI / 2, cast: false });
      glow.push(ring);
    }
    const halo = Art.lampGlow(scene, x, top + 0.3, z, { color: 0xff5a1f, size: hw * 3, opacity: 0.25 });
    st.updates.push(() => { const f = 1.2 + Math.sin(st.time * 6 + x) * 0.3; glow.forEach((g) => { g.material.emissiveIntensity = f; }); halo.material.opacity = 0.18 + Math.sin(st.time * 6 + x) * 0.06; });
    c.hot.push({ x0: x - hw - 0.35, z0: z - hw - 0.35, x1: x + hw + 0.35, z1: z + hw + 0.35, y: top });
  }

  // Kabın altına, tepesi "top" yüksekliğinde olacak bir mutfak eşyası koyar.
  function furniture(c, x, z, half, top, theme) {
    const { B, W, scene, wood, rbox, knob, pick } = c;
    if (top < 0.3) return;
    const hw = Math.max(half, 1.8);
    Art.blob(scene, x, z, hw + 0.6);
    if (theme === 'ocak' && top >= 2.5 && top < 9.8) { stove(c, x, z, hw, top); return; }
    if (top < 3.6) {
      if (theme === 'kiler' || theme === 'soguk' || theme === 'firin') {
        // sebze kasası ya da un çuvalı
        if (theme === 'firin') rbox(x - hw, 0, z - hw, x + hw, top, z + hw, Art.std(0xe8dcc0, { rough: 1 }), true, 0.4);
        else {
          rbox(x - hw, 0, z - hw, x + hw, top, z + hw, wood(0xb08a5a), true, 0.1);
          for (let k = 0; k < 6; k++) B.add(new THREE.SphereGeometry(0.35, 10, 8), Art.std(pick([0xe53935, 0x43a047, 0xffb300, 0xff7043]), { rough: 0.5 }), x - hw * 0.6 + (k % 3) * hw * 0.6, top + 0.05, z + hw + 0.25, { cast: false });
        }
      } else {
        // metal tabure, yuvarlak oturak
        B.cyl(x, z, hw * 0.9, top - 0.35, top, c.steel, false, { seg: 24 });
        for (const [dx, dz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) B.cyl(x + dx * hw * 0.55, z + dz * hw * 0.55, 0.12, 0, top - 0.35, c.darkSteel, false, { seg: 6 });
        W.addCyl(x, z, hw * 0.9, 0, top);
      }
    } else if (top < 6.5) {
      // paslanmaz hazırlık masası: tabla, ayaklar, alt raf
      rbox(x - hw - 0.4, top - 0.35, z - hw - 0.4, x + hw + 0.4, top, z + hw + 0.4, c.steel, true, 0.08);
      for (const [dx, dz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) B.cyl(x + dx * hw, z + dz * hw, 0.16, 0, top - 0.35, c.steel, false, { seg: 8 });
      B.box(x - hw, top * 0.3, z - hw, x + hw, top * 0.3 + 0.12, z + hw, c.steel, false);
      W.addBox(x - hw, 0, z - hw, x + hw, top - 0.35, z + hw);
    } else if (top < 9.8) {
      if (theme === 'firin') {
        // tuğla pizza fırını: kubbeli, ağzında ateş
        rbox(x - hw - 0.3, 0, z - hw - 0.3, x + hw + 0.3, top, z + hw + 0.3, Art.std(0xffffff, { map: Props.brickTex('#a8553a'), rough: 0.9 }), true, 0.3);
        B.add(new THREE.CircleGeometry(Math.min(hw, top * 0.3), 20, 0, Math.PI), Art.std(0x1a0a05, { emissive: 0xff6a00, ei: 0.6 }), x, top * 0.3, z + hw + 0.32, { cast: false });
        Art.lampGlow(scene, x, top * 0.35, z + hw + 0.5, { color: 0xff7a1a, size: 4, opacity: 0.5 });
      } else {
        // tezgâh dolabı: paslanmaz kapaklar, kulplar
        rbox(x - hw - 0.3, 0.3, z - hw - 0.3, x + hw + 0.3, top, z + hw + 0.3, c.steel, true, 0.15);
        B.box(x - hw - 0.2, 0, z - hw - 0.2, x + hw + 0.2, 0.3, z + hw + 0.2, Art.std(0x2b2b2b), true);
        const front = z + hw + 0.32;
        for (const s of [-1, 1]) knob(x + s * 0.5, top * 0.6, front + 0.15);
        B.box(x - 0.04, 0.6, front, x + 0.04, top - 0.6, front + 0.06, Art.std(0x546e7a), false);
      }
    } else if (theme === 'soguk' || theme === 'kiler') {
      // buzdolabı: beyaz, iki kapaklı, uzun kulplu
      rbox(x - hw - 0.3, 0, z - hw - 0.3, x + hw + 0.3, top, z + hw + 0.3, Art.std(0xf5f7f8, { rough: 0.25 }), true, 0.3);
      const front = z + hw + 0.32;
      B.box(x - hw - 0.2, top * 0.62, front, x + hw + 0.2, top * 0.62 + 0.08, front + 0.05, Art.std(0x9e9e9e), false);
      for (const y of [top * 0.3, top * 0.8]) B.box(x + hw * 0.6, y - 0.8, front + 0.05, x + hw * 0.6 + 0.15, y + 0.8, front + 0.25, c.steel, false);
    } else {
      // uzun metal raf: tencereler ve kavanozlar
      for (const [dx, dz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) B.cyl(x + dx * hw, z + dz * hw, 0.12, 0, top, c.steel, false, { seg: 6 });
      rbox(x - hw - 0.2, top - 0.3, z - hw - 0.2, x + hw + 0.2, top, z + hw + 0.2, c.steel, true, 0.06);
      W.addBox(x - hw, 0, z - hw, x + hw, top - 0.3, z + hw);
      for (let y = 2.5; y < top - 1.5; y += 3) {
        B.box(x - hw, y, z - hw, x + hw, y + 0.12, z + hw, c.steel, false);
        for (let k = 0; k < 3; k++) {
          const px = x - hw * 0.6 + k * hw * 0.6;
          if ((k + Math.round(y)) % 2) B.cyl(px, z, 0.6, y + 0.12, y + 1.2, c.darkSteel, false, { seg: 14 });
          else B.cyl(px, z, 0.45, y + 0.12, y + 1.4, Art.glass(pick([0xffcc80, 0xc5e1a5, 0xef9a9a]), 0.7), false, { seg: 12 });
        }
      }
    }
  }

  function containerOpts(c, theme, floor) {
    const { rr } = c;
    const opts = [
      { t: 'tencere', r: rr(1.7, 2.1), h: rr(2, 2.6) },
      { t: 'kase', r: rr(1.7, 2.3), h: rr(1.1, 1.5) },
    ];
    if (theme === 'ocak') opts.push({ t: 'tencere', r: rr(1.7, 2.1), h: rr(2, 2.6) }, { t: 'tava', r: rr(1.9, 2.3), h: rr(0.95, 1.15) });
    if (theme === 'bulasik') opts.push({ t: 'lavabo', r: rr(2.0, 2.3), h: rr(1.2, 1.5) }, { t: 'leğen', r: rr(1.8, 2.2), h: rr(1.1, 1.4) });
    if (theme === 'kiler' || theme === 'servis') opts.push({ t: 'kavanoz', r: rr(1.5, 1.9), h: rr(2.6, 3.4) });
    if (theme === 'soguk') opts.push({ t: 'buz kovası', r: rr(1.6, 1.9), h: rr(1.8, 2.3) }, { t: 'buz kovası', r: rr(1.6, 1.9), h: rr(1.8, 2.3) });
    if (theme === 'salon') opts.push({ t: 'fanus', r: rr(1.5, 1.8), h: rr(2.4, 2.8) }, { t: 'sürahi', r: rr(1.5, 1.8), h: rr(2.6, 3.2) });
    if (floor) opts.push({ t: 'kova', r: rr(1.7, 2.0), h: rr(1.6, 2.2) }, { t: 'birikinti', r: rr(1.7, 2.1), h: 0.55 });
    return opts;
  }

  // Mutfağa özgü kaplar; ötekileri Adventure'un genel kapları yapar.
  function buildContainer(c, node, name) {
    const { B, scene } = c;
    const { x, z, base, spec } = node;
    const bowl = (o) => B.bowl({ x, z, y: base, r: spec.r, h: spec.h, level: spec.lv, name, ...o });
    let w = null;
    if (spec.t === 'tava') {
      w = bowl({ mat: Art.std(0x37474f, { metal: 0.6, rough: 0.35 }), flare: 0.3, wall: 0.15 });
      B.add(new THREE.BoxGeometry(2.2, 0.2, 0.4), Art.std(0x212121, { rough: 0.5 }), x + spec.r + 1.0, base + spec.h * 0.7, z, { cast: false });
    } else if (spec.t === 'lavabo') {
      w = B.trough({ x0: x - spec.r, z0: z - spec.r * 0.7, x1: x + spec.r, z1: z + spec.r * 0.7, y: base, h: spec.h, level: spec.lv, mat: c.steel, name, wall: 0.12 });
      // musluk
      B.cyl(x, z - spec.r * 0.7 - 0.2, 0.12, base + spec.h, base + spec.h + 1.4, c.steel, false, { seg: 8 });
      B.add(new THREE.CylinderGeometry(0.1, 0.1, 0.9, 8), c.steel, x, base + spec.h + 1.4, z - spec.r * 0.7 + 0.25, { rx: Math.PI / 2, cast: false });
    } else if (spec.t === 'buz kovası') {
      w = bowl({ mat: c.steel, flare: 0.12, wall: 0.18 });
      for (let k = 0; k < 6; k++) {
        const a = k * 1.05, d = spec.r * 0.55;
        const cube = B.add(new THREE.BoxGeometry(0.45, 0.45, 0.45), Art.glass(0xe0f4ff, 0.6), x + Math.cos(a) * d, base + spec.lv + 0.08, z + Math.sin(a) * d, { cast: false });
        cube.rotation.set(k, k * 0.7, 0);
      }
    } else if (spec.t === 'sürahi') {
      w = bowl({ glass: true, flare: -0.05, wall: 0.15 });
      B.add(new THREE.TorusGeometry(0.6, 0.1, 8, 16, Math.PI), Art.glass(0xdff6ff, 0.4), x + spec.r + 0.3, base + spec.h * 0.6, z, { rz: -Math.PI / 2, cast: false });
    }
    if (w && base < 0.3 && spec.t !== 'lavabo') Art.blob(scene, x, z, spec.r + 0.5);
    return w;
  }

  // Başlangıç: paslanmaz bir sehpa üstünde koca bir kazan; Memo içinde.
  function start(c) {
    const { B, zones, occupy } = c;
    c.rbox(3.4, 3.0, -4.6, 10.6, 3.4, 2.6, c.steel, true, 0.08);
    for (const [dx, dz] of [[-3.2, -3.2], [3.2, -3.2], [-3.2, 3.2], [3.2, 3.2]]) B.cyl(7 + dx, -1 + dz, 0.18, 0, 3.0, c.steel, false, { seg: 8 });
    c.W.addBox(3.4, 0, -4.6, 10.6, 3.0, 2.6);
    const w = B.bowl({ x: 7, z: -1, y: 3.4, r: 3.2, h: 4.2, level: 3.7, mat: Art.std(0xb8bfc6, { metal: 0.9, rough: 0.2 }), name: 'kazan', flare: 0, wall: 0.3 });
    for (const s of [-1, 1]) B.add(new THREE.TorusGeometry(0.6, 0.14, 8, 16, Math.PI), c.steel, 7, 3.4 + 3.6, -1 + s * 3.4, { cast: false });
    occupy(2.6, -5.6, 11.4, 3.6);
    return { x: 7, z: -1, surface: w.y1, rim: 7.6, r: 3.8, water: w, theme: zones[0], fish: new V3(7, w.y1 - 0.6, -1), yaw: Math.PI / 2 };
  }

  // ---------- süsler (duvar kenarlarında) ----------
  function decorate(c) {
    const { B, scene, zones, rr, pick, free, occupy } = c;
    const fz = RD / 2;
    const decor = (x0, z0, x1, z1, y1, mat, solid = true) => {
      if (!free(x0, z0, x1, z1, 0.2)) return null;
      occupy(x0, z0, x1, z1);
      return B.box(x0, 0, z0, x1, y1, z1, mat, solid);
    };
    zones.forEach((type, i) => {
      const x0 = i * RW;
      if (type === 'ocak') {
        // arka duvarda ocak sırası ve davlumbaz; asılı tavalar
        for (let k = 0; k < 3; k++) {
          const sx = x0 + 7 + k * 13;
          if (!free(sx - 3, -fz + 0.4, sx + 3, -fz + 5.4, 0.2)) continue;
          occupy(sx - 3, -fz + 0.4, sx + 3, -fz + 5.4);
          stove(c, sx, -fz + 2.9, 2.3, 4.2);
          B.add(new THREE.BoxGeometry(6.5, 2.5, 4.5), c.steel, sx, 15, -fz + 2.4);
          B.cyl(sx, -fz + 2.2, 0.9, 16.2, RH, c.steel, false, { seg: 12 });
        }
        for (let k = 0; k < 4; k++) {
          const px = x0 + 8 + k * 7;
          B.add(new THREE.CylinderGeometry(1, 1, 0.25, 20), Art.std(0x37474f, { metal: 0.6, rough: 0.35 }), px, 12, fz - 0.4, { rx: Math.PI / 2 });
          B.add(new THREE.BoxGeometry(0.3, 1.6, 0.2), Art.std(0x212121), px, 13.6, fz - 0.4, { cast: false });
        }
      } else if (type === 'tezgah') {
        decor(x0 + 3, -fz + 0.5, x0 + 37, -fz + 4.5, 7.5, c.steel);
        for (let k = 0; k < 5; k++) {
          const bx = x0 + 6 + k * 6.5;
          B.add(new THREE.BoxGeometry(2.6, 0.2, 1.8), Art.std(0xc8a06a, { rough: 0.8 }), bx, 7.6, -fz + 2.5, { cast: false });
          for (let j = 0; j < 3; j++) B.add(new THREE.SphereGeometry(0.35, 10, 8), Art.std(pick([0xe53935, 0x43a047, 0xffb300, 0x7b1fa2]), { rough: 0.5 }), bx - 0.6 + j * 0.6, 8.05, -fz + 2.5, { cast: false });
        }
      } else if (type === 'bulasik') {
        decor(x0 + 4, -fz + 0.5, x0 + 26, -fz + 4.5, 7.5, c.steel);
        for (let k = 0; k < 3; k++) B.cyl(x0 + 8 + k * 7, -fz + 2, 0.12, 7.5, 9.2, c.steel, false, { seg: 8 });
        // tabak rafı: dik duran tabaklar
        for (let k = 0; k < 10; k++) B.add(new THREE.CylinderGeometry(0.9, 0.9, 0.08, 20), Art.std(0xffffff, { rough: 0.3 }), x0 + 28 + k * 0.6, 8.5, -fz + 2.5, { rz: Math.PI / 2, cast: false });
      } else if (type === 'kiler') {
        for (let k = 0; k < 3; k++) {
          const sx = x0 + 4 + k * 12;
          if (!decor(sx, -fz + 0.5, sx + 9, -fz + 3.5, 0.2, c.steel, false)) continue;
          for (let y = 3; y < 19; y += 4) {
            B.box(sx, y, -fz + 0.5, sx + 9, y + 0.25, -fz + 3.5, c.steel, false);
            for (let j = 0; j < 5; j++) B.add(new THREE.CylinderGeometry(0.6, 0.6, rr(1.4, 2.4), 12), Art.std(pick([0xd84315, 0xf9a825, 0x7cb342, 0x8d6e63, 0xeeeeee]), { rough: 0.5 }), sx + 1 + j * 1.8, y + 1.2, -fz + 2);
          }
        }
      } else if (type === 'soguk') {
        for (let k = 0; k < 2; k++) {
          const sx = x0 + 6 + k * 16;
          if (!decor(sx, -fz + 0.5, sx + 10, -fz + 3, 0.2, c.steel, false)) continue;
          for (let y = 3; y < 16; y += 4.5) {
            B.box(sx, y, -fz + 0.5, sx + 10, y + 0.25, -fz + 3, c.steel, false);
            for (let j = 0; j < 6; j++) B.add(new THREE.CylinderGeometry(0.35, 0.35, 1.6, 10), Art.glass(0xffffff, 0.85), sx + 1 + j * 1.6, y + 1, -fz + 1.8);
          }
        }
      } else if (type === 'firin') {
        const p = c.spot(i, 7, 5);
        if (p) {
          c.rbox(p.x - 3.5, 0, p.z - 2.5, p.x + 3.5, 6, p.z + 2.5, Art.std(0xffffff, { map: Props.brickTex('#a8553a'), rough: 0.9 }), true, 0.4);
          B.add(new THREE.SphereGeometry(3, 20, 12, 0, Math.PI * 2, 0, Math.PI / 2), Art.std(0xffffff, { map: Props.brickTex('#b5643c'), rough: 0.9 }), p.x, 6, p.z);
          const mouthZ = p.z + (p.z > 0 ? -2.55 : 2.55);
          B.add(new THREE.CircleGeometry(1.4, 20, 0, Math.PI), Art.std(0x1a0a05, { emissive: 0xff6a00, ei: 0.8 }), p.x, 1.6, mouthZ, { ry: p.z > 0 ? Math.PI : 0, cast: false });
          Art.lampGlow(scene, p.x, 2.3, mouthZ, { color: 0xff7a1a, size: 6, opacity: 0.55 });
          B.smoke(p.x, 9.2, p.z, { n: 5, rise: 5 });
        }
        for (let k = 0; k < 3; k++) { const q = c.spot(i, 2, 2); if (q) c.rbox(q.x - 0.8, 0, q.z - 0.8, q.x + 0.8, 1.8, q.z + 0.8, Art.std(0xe8dcc0, { rough: 1 }), true, 0.5); }
      } else if (type === 'salon') {
        for (let k = 0; k < 3; k++) {
          const q = c.spot(i, 5, 5);
          if (!q) continue;
          B.cyl(q.x, q.z, 2.2, 4.3, 4.6, Art.std(pick([0xffffff, 0xd32f2f, 0x1976d2]), { rough: 0.9 }), true, { seg: 28 });
          B.cyl(q.x, q.z, 0.3, 0, 4.3, Art.std(0x5d4037), false);
          B.cyl(q.x, q.z, 0.12, 4.6, 5.4, Art.std(0xfff8e1), false, { seg: 8 });
          Art.lampGlow(scene, q.x, 5.6, q.z, { color: 0xffb040, size: 1.2, opacity: 0.8 });
        }
      } else if (type === 'servis') {
        decor(x0 + 6, -fz + 0.5, x0 + 34, -fz + 4, 7.5, c.steel);
        for (let k = 0; k < 4; k++) {
          const lx = x0 + 9 + k * 7;
          B.add(new THREE.BoxGeometry(2, 0.6, 1.2), Art.std(0x263238, { metal: 0.4 }), lx, 12, -fz + 2.2);
          Art.lampGlow(scene, lx, 11.4, -fz + 2.2, { color: 0xff8a40, size: 3, opacity: 0.45 });
          B.add(new THREE.CylinderGeometry(1, 1, 0.12, 20), Art.std(0xffffff, { rough: 0.3 }), lx, 7.6, -fz + 2.2, { cast: false });
        }
        // sipariş zili
        B.add(new THREE.SphereGeometry(0.45, 14, 10, 0, Math.PI * 2, 0, Math.PI / 2), Art.std(0xffc107, { metal: 0.8, rough: 0.2 }), x0 + 33, 7.5, -fz + 2.2);
      }
      KitchenStyle.themeDecor(c, i);
    });
  }

  // Fare: gri gövde, pembe kulaklar, uzun kuyruk.
  function mouseModel(B) {
    const g = new THREE.Group();
    const grey = Art.std(0x8d8d8d, { rough: 0.8 });
    const body = B.add(new THREE.SphereGeometry(0.7, 14, 10), grey, 0, 0.6, 0, { parent: g });
    body.scale.set(0.8, 0.7, 1.3);
    B.add(new THREE.SphereGeometry(0.45, 12, 10), grey, 0, 0.75, 0.9, { parent: g });
    for (const s of [-1, 1]) B.add(new THREE.CircleGeometry(0.3, 14), Art.std(0xffb6c1, { side: THREE.DoubleSide }), s * 0.3, 1.15, 0.85, { parent: g, cast: false });
    B.add(new THREE.SphereGeometry(0.08, 8, 6), Art.std(0xff6f91), 0, 0.72, 1.33, { parent: g });
    const tail = B.add(new THREE.CylinderGeometry(0.04, 0.02, 1.8, 6), Art.std(0xffb6c1), 0, 0.5, -1.6, { parent: g, rx: Math.PI / 2 + 0.3 });
    g.userData.spin = () => { tail.rotation.z = Math.sin(performance.now() * 0.02) * 0.4; };
    return g;
  }

  // ---------- tehlikeler ----------
  function hazards(c) {
    const { B, st, n, zones, style, rr } = c;
    const firstOf = (type) => zones.indexOf(type);
    const list = [];
    // kızgın ocaklar: üstüne düşen balık yanar
    list.push((dt, a) => {
      if (st.state !== 'play' || a.state !== 'land') return;   // sadece üstüne düşünce; zıplarken geçmek yakmaz
      const h = c.hot.find((r) => a.pos.x > r.x0 && a.pos.x < r.x1 && a.pos.z > r.z0 && a.pos.z < r.z1 && Math.abs(a.pos.y - r.y) < 0.9);
      if (h) { UI.toast(L('Ah, sıcak! Ocağın üstüne düştün! 🔥', 'Ouch, hot! You landed on the stove! 🔥'), 2); Sound.play('bump'); st.respawn(); }
    });
    // aşçı: tezgâhta, serviste ya da salonda dolaşır; yerdeki balığı suyuna geri koyar
    const chefZone = ['tezgah', 'servis', 'salon'].map(firstOf).find((i) => i >= 0);
    if (chefZone !== undefined) {
      list.push(...People.walkers(c, () => new V3(chefZone * RW + rr(6, 34), 0, rr(10, 14)), [{
        name: L('Aşçı', 'Chef'), shirt: 0xffffff, pants: 0x37474f, hair: 0x4e342e, coat: 0xffffff, outfit: style.chef, scale: 1.3,
        say: L('Aşçı: Mutfakta balık mı? Hadi bakalım, suyuna!', 'Chef: A fish in my kitchen? Back into your water you go!'),
      }]));
    }
    // fare: kilerde ya da soğuk odada koşturur
    const mouseZone = ['kiler', 'soguk'].map(firstOf).find((i) => i >= 0);
    if (mouseZone !== undefined && n >= 2) {
      const x0 = mouseZone * RW;
      const path = [[x0 + 6, 14.5], [x0 + 34, 14.5], [x0 + 34, -13.5], [x0 + 6, -13.5]];
      list.push(Adventure.hazard.rover(c, mouseModel(B), path, { speed: 5, toast: L('Cik cik! Fare seni ürküttü!', 'Squeak! The mouse gave you a fright!') }));
    }
    return list;
  }

  function hints(c) {
    const { st, zones, zoneOf, hint, n } = c;
    const at = (type) => zones.indexOf(type);
    if (at('ocak') >= 0) st.addZone((p) => zoneOf(p.x) === at('ocak'), hint(L('Ocaklar kıpkırmızı! Tencerelere isabet ettir, ocağın üstüne düşersen yanarsın.', 'The stoves are red hot! Land in the pots; if you land on a stove, you get burned.'), 8));
    const chefZone = ['tezgah', 'servis', 'salon'].map(at).find((i) => i >= 0);
    if (chefZone !== undefined) st.addZone((p) => zoneOf(p.x) === chefZone, hint(L('Aşçı burada dolaşıyor. Yerde görürse seni başa, suyuna geri koyar!', 'The chef is walking around here. If he sees you on the floor, he puts you back at the start!'), 7));
    const mouseZone = ['kiler', 'soguk'].map(at).find((i) => i >= 0);
    if (mouseZone !== undefined && n >= 2) st.addZone((p) => zoneOf(p.x) === mouseZone, hint(L('Bir fare koşturuyor. Yere inersen dikkat!', 'A mouse is scurrying around. Careful if you land on the floor!'), 6));
  }

  const DEF = {
    key: 'k', PLAN, NAMES,
    styles: KitchenStyle.STYLES, mood: KitchenStyle.mood,
    music: () => 'kitchen',
    seed: (n) => 32452843 * n + 11,
    ZW: RW, ZD: RD, ZMAX: 10, EXIT_S: 8.2,
    setup, furniture, containerOpts, buildContainer, start, decorate, hazards, hints,
    fountainMat: (c) => c.steel,   // mutfakta çeşme paslanmaz çelik
    camBounds: (c) => [0.5, 0.5, -RD / 2 + 0.5, c.X1 - 0.5, RH - 0.5, RD / 2 - 0.5],
    title: (c) => L(`Test Mutfağı ${c.n}: ${c.style.name}`, `Test Kitchen ${c.n}: ${c.style.name}`),
    doneText: (c) => L(`Memo mutfaktan geçti: ${c.zones.map((t) => NAMES[t]).join(', ')}!`,
      `Memo made it through the kitchen: ${c.zones.map((t) => NAMES[t]).join(', ')}!`),
  };

  const create = (ctx, n) => Adventure.create(ctx, n, DEF);
  return { create, PLAN, NAMES };
})();
