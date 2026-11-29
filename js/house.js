'use strict';

// Bilim insanının test evi: macera bölümleri (parkurlar). Her bölüm 3–5 odadan oluşan bir ev parçası;
// odalar kapı aralıklarıyla bağlı.
// Rota, kaplar, yemler ve inciler Adventure'dan gelir; burada odaların görünüşü, eşyalar, süsler ve
// evin tehlikeleri (kedi, robot süpürge, Elif ile Can, bebek) var.
const House = (() => {
  const RW = 40, RD = 36, RH = 26;        // oda genişliği, derinliği, yüksekliği
  const DOOR = 4.2, DOOR_H = 14;          // kapı aralığının yarı genişliği ve yüksekliği

  // Bölümlerin oda sırası (1–9)
  const PLAN = [
    ['salon', 'yemek', 'koridor'],
    ['mutfak', 'kiler', 'yemek'],
    ['koridor', 'calisma', 'salon', 'yemek'],
    ['cocuk', 'oyun', 'koridor'],
    ['bebek', 'cocuk', 'oyun'],
    ['banyo', 'camasir', 'koridor', 'salon'],
    ['mutfak', 'yemek', 'bebek', 'koridor'],
    ['cocuk', 'bebek', 'banyo', 'camasir'],
    ['salon', 'mutfak', 'cocuk', 'bebek', 'oyun'],
  ];
  const NAMES = {
    salon: L('Salon', 'Living Room'), yemek: L('Yemek Odası', 'Dining Room'), mutfak: L('Mutfak', 'Kitchen'),
    kiler: L('Kiler', 'Pantry'), koridor: L('Koridor', 'Hallway'), calisma: L('Çalışma Odası', 'Study'),
    cocuk: L('Çocuk Odası', 'Kids\' Room'), oyun: L('Oyun Odası', 'Playroom'), bebek: L('Bebek Odası', 'Nursery'),
    banyo: L('Banyo', 'Bathroom'), camasir: L('Çamaşır Odası', 'Laundry Room'),
  };
  const THEMES = {
    salon: { wall: ['#f1e4c8', '#e3cfa6'], floor: 'wood', floorCol: '#b88a5a', furn: 0xc8a57a, light: 0xffd9a8 },
    yemek: { wall: ['#e8efe2', '#cfdcc2'], floor: 'wood', floorCol: '#a5754a', furn: 0x8a5a3a, light: 0xffe2b8 },
    mutfak: { wall: ['#ffffff', '#dfeef2'], floor: 'tile', floorCol: ['#e8e2d4', '#b8c4cc'], furn: 0x5f8fa8, light: 0xfff2dc },
    kiler: { wall: ['#efe6d6', '#ddd0b8'], floor: 'tile', floorCol: ['#d8cfbe', '#b8ab95'], furn: 0x9a7a52, light: 0xffe0b0 },
    koridor: { wall: ['#f3eadb', '#e5d6bd'], floor: 'wood', floorCol: '#9a6c44', furn: 0x7a5a3a, light: 0xffe6c0 },
    calisma: { wall: ['#dfe7f1', '#c3d1e2'], floor: 'wood', floorCol: '#8a6240', furn: 0x5a4030, light: 0xfff0d8 },
    cocuk: { wall: ['#dff3ff', '#bfe3fb'], floor: 'carpet', floorCol: '#8fd18f', furn: 0xff9f43, light: 0xfff5d0 },
    oyun: { wall: ['#fff3c8', '#ffe08a'], floor: 'carpet', floorCol: '#7fb6ff', furn: 0xe85d75, light: 0xfff5d0 },
    bebek: { wall: ['#ffe6f0', '#ffd0e2'], floor: 'carpet', floorCol: '#f8e3a5', furn: 0xb9e3d6, light: 0xffeef8 },
    banyo: { wall: ['#e8f4fb', '#cfe6f2'], floor: 'tile', floorCol: ['#ffffff', '#bcd9e8'], furn: 0xe0d4c0, light: 0xf0f8ff },
    camasir: { wall: ['#eef0f2', '#d6dade'], floor: 'tile', floorCol: ['#d0d6dc', '#a8b0b8'], furn: 0xc0c8d0, light: 0xf4f8ff },
  };

  function carpetTex(col) {
    return Art.canvasTex(256, 256, (g, w, h) => {
      g.fillStyle = col; g.fillRect(0, 0, w, h);
      for (let i = 0; i < 3000; i++) {
        g.fillStyle = `rgba(255,255,255,${Math.random() * 0.12})`;
        g.fillRect(Math.random() * w, Math.random() * h, 2, 2);
      }
      g.fillStyle = 'rgba(255,255,255,0.18)';
      for (let y = 16; y < h; y += 64) for (let x = 16; x < w; x += 64) { g.beginPath(); g.arc(x, y, 6, 0, 7); g.fill(); }
    }, { repeat: [6, 6] });
  }
  function wallpaper([a, b]) {
    return Art.canvasTex(256, 256, (g, w, h) => {
      g.fillStyle = a; g.fillRect(0, 0, w, h);
      g.fillStyle = b;
      for (let x = 0; x < w; x += 32) g.fillRect(x, 0, 10, h);
      g.globalAlpha = 0.35;
      for (let y = 20; y < h; y += 64) for (let x = 26; x < w; x += 64) { g.beginPath(); g.arc(x, y, 5, 0, 7); g.fill(); }
    }, { repeat: [8, 4] });
  }

  // ---------- odalar, ışıklar, eşya yardımcıları ----------
  function setup(c) {
    const { B, W, scene, zones: rooms, mood, style, X1 } = c;
    scene.background = new THREE.Color(mood.bg);

    scene.add(new THREE.HemisphereLight(...mood.hemi));
    const sun = new THREE.DirectionalLight(mood.sun[0], mood.sun[1]);
    sun.position.set(X1 / 2 + 30, 60, -50);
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
    B.add(new THREE.PlaneGeometry(X1, RD), Art.std(0xfbf8f2, { rough: 1 }), X1 / 2, RH, 0, { rx: Math.PI / 2, cast: false });
    rooms.forEach((type, i) => {
      const th = THEMES[type];
      const x0 = i * RW, cx = x0 + RW / 2;
      let fmap;
      if (th.floor === 'wood') fmap = Props.plankTex(th.floorCol);
      else if (th.floor === 'tile') fmap = Props.tileTex(th.floorCol[0], th.floorCol[1], 4);
      else fmap = carpetTex(th.floorCol);
      B.add(new THREE.PlaneGeometry(RW, RD), Art.std(0xffffff, { map: fmap, rough: th.floor === 'tile' ? 0.35 : 0.8 }), cx, 0, 0, { rx: -Math.PI / 2, cast: false });
      const wm = Art.std(0xffffff, { map: wallpaper(th.wall), rough: 0.9 });
      B.add(new THREE.PlaneGeometry(RW, RH), wm, cx, RH / 2, -RD / 2, { cast: false });
      B.add(new THREE.PlaneGeometry(RW, RH), wm, cx, RH / 2, RD / 2, { ry: Math.PI, cast: false });
      if (i === 0) B.add(new THREE.PlaneGeometry(RD, RH), wm, 0, RH / 2, 0, { ry: Math.PI / 2, cast: false });
      if (i === rooms.length - 1) B.add(new THREE.PlaneGeometry(RD, RH), wm, X1, RH / 2, 0, { ry: -Math.PI / 2, cast: false });
      // süpürgelik
      B.box(x0, 0, -RD / 2, x0 + RW, 0.9, -RD / 2 + 0.25, Art.std(0xf4efe6), false);
      B.box(x0, 0, RD / 2 - 0.25, x0 + RW, 0.9, RD / 2, Art.std(0xf4efe6), false);
      // lambri, pervaz, perdeli pencere (temaya göre manzara), halı, tablolar
      HouseStyle.roomShell({ B, scene, x0, RW, RD, RH, style, theme: type, wallCol: th.wall[1], roomIndex: i });
      // tavan lambası (rengi bölümün havasına göre)
      const lampCol = mood.lamp || th.light;
      const l = new THREE.PointLight(lampCol, mood.lampI, 46, 1.4);
      l.position.set(cx, RH - 2.5, 0);
      scene.add(l);
      B.add(new THREE.SphereGeometry(1.4, 20, 14, 0, Math.PI * 2, 0, Math.PI / 2), Art.std(0xfff4dd, { emissive: lampCol, ei: 1.4, side: THREE.DoubleSide }), cx, RH - 1.6, 0, { rx: Math.PI, cast: false });
      Art.lampGlow(scene, cx, RH - 2.2, 0, { color: lampCol, size: 6, opacity: 0.4 });
      // ara duvar ve kapı aralığı
      if (i > 0) {
        const part = Art.std(0xf2ece2, { rough: 0.8 });
        B.box(x0 - 0.4, 0, -RD / 2, x0 + 0.4, RH, -DOOR, part);
        B.box(x0 - 0.4, 0, DOOR, x0 + 0.4, RH, RD / 2, part);
        B.box(x0 - 0.4, DOOR_H, -DOOR, x0 + 0.4, RH, DOOR, part);
        const fr = Art.std(0xffffff, { rough: 0.5 });
        B.box(x0 - 0.5, 0, -DOOR - 0.3, x0 + 0.5, DOOR_H, -DOOR, fr, false);
        B.box(x0 - 0.5, 0, DOOR, x0 + 0.5, DOOR_H, DOOR + 0.3, fr, false);
        B.box(x0 - 0.5, DOOR_H, -DOOR - 0.3, x0 + 0.5, DOOR_H + 0.4, DOOR + 0.3, fr, false);
      }
      // oda adı tabelası (kapının üstünde)
      B.add(new THREE.PlaneGeometry(7, 1.6), new THREE.MeshStandardMaterial({ map: Art.canvasTex(256, 58, (g, w, h) => {
        g.fillStyle = '#ffffff'; g.fillRect(0, 0, w, h);
        g.fillStyle = '#3a5a7a'; g.font = 'bold 34px Trebuchet MS, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
        g.fillText(NAMES[type], w / 2, h / 2 + 2);
      }) }), x0 + 0.55, DOOR_H + 2.2, 0, { ry: Math.PI / 2, cast: false });
    });
    c.st.updates.push(Art.dust(scene, [1, 1, -RD / 2 + 1, X1 - 1, RH - 1, RD / 2 - 1], 120 * rooms.length).userData.update);
  }

  // Kabın altına, tepesi "top" yüksekliğinde olacak bir eşya koyar (altına yumuşak gölge de).
  function furniture(c, x, z, half, top, theme) {
    const { B, W, scene, rr, R, pick, wood, gloss, rbox, knob } = c;
    const th = THEMES[theme];
    const col = th.furn;
    const hw = Math.max(half, 1.8);
    if (top < 0.3) return;
    const kids = theme === 'cocuk' || theme === 'oyun' || theme === 'bebek';
    const shiny = theme === 'mutfak' || theme === 'banyo' || theme === 'camasir';
    Art.blob(scene, x, z, hw + 0.6);
    if (top < 3.6) {
      if (kids) {
        // oyuncak kutusu: renkli, harfli
        const cc = pick([0xff6f61, 0x4fc3f7, 0xffd54f, 0x81c784]);
        rbox(x - hw, 0, z - hw, x + hw, top, z + hw, gloss(cc), true, 0.3);
        B.add(new THREE.BoxGeometry(hw * 1.2, top * 0.6, 0.05), Art.std(0xffffff, { rough: 0.6 }), x, top * 0.5, z + hw + 0.01, { cast: false });
      } else {
        // tabure: minderli
        B.cyl(x, z, hw * 0.85, 0, top - 0.5, wood(col), true, { seg: 20 });
        B.add(new THREE.CylinderGeometry(hw, hw, 0.5, 24), Art.std(pick([0xc0392b, 0x2e86c1, 0x8e44ad, 0x16a085]), { rough: 0.95 }), x, top - 0.25, z);
        W.addCyl(x, z, hw, top - 0.5, top);
      }
    } else if (top < 6.5) {
      // sehpa: yuvarlak kenarlı tabla, ince bacaklar, alt raf
      rbox(x - hw - 0.4, top - 0.5, z - hw - 0.4, x + hw + 0.4, top, z + hw + 0.4, wood(col), true, 0.2);
      for (const [dx, dz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) B.cyl(x + dx * hw, z + dz * hw, 0.22, 0, top - 0.5, wood(col), false, { seg: 10, rTop: 0.18 });
      B.box(x - hw, top * 0.35, z - hw, x + hw, top * 0.35 + 0.15, z + hw, wood(col), false);
    } else if (top < 9.8) {
      // dolap / tezgâh / komodin: kapaklar ve kulplar
      const body = shiny ? gloss(col) : wood(col);
      rbox(x - hw - 0.3, 0.3, z - hw - 0.3, x + hw + 0.3, top, z + hw + 0.3, body, true, 0.3);
      B.box(x - hw - 0.2, 0, z - hw - 0.2, x + hw + 0.2, 0.3, z + hw + 0.2, Art.std(0x2b2b2b), true);
      if (shiny) B.box(x - hw - 0.4, top - 0.3, z - hw - 0.4, x + hw + 0.4, top, z + hw + 0.4, Art.std(0xf4f0ea, { rough: 0.25 }), false);
      const front = z + hw + 0.32;
      // iki kapak: aralarında ince çizgi, birer kulp
      for (const s of [-1, 1]) knob(x + s * 0.5, top * 0.6, front + 0.15);
      B.box(x - 0.04, 0.6, front, x + 0.04, top - 0.6, front + 0.06, Art.std(0x222222), false);
    } else {
      // uzun raf: yan tahtalar, raflar, kitaplar ve süsler
      const m = wood(col);
      rbox(x - hw - 0.5, 0, z - hw - 0.4, x - hw, top, z + hw + 0.4, m, true, 0.12);
      rbox(x + hw, 0, z - hw - 0.4, x + hw + 0.5, top, z + hw + 0.4, m, true, 0.12);
      rbox(x - hw - 0.5, top - 0.45, z - hw - 0.4, x + hw + 0.5, top, z + hw + 0.4, m, true, 0.12);
      for (let y = 3; y < top - 1.5; y += 3.2) {
        B.box(x - hw, y, z - hw, x + hw, y + 0.3, z + hw, m, false);
        let bx = x - hw + 0.4;
        while (bx < x + hw - 0.8) {
          const wdt = rr(0.35, 0.6), h = rr(1.4, 2.5);
          const book = B.add(new THREE.BoxGeometry(wdt, h, rr(1.0, 1.6)), Art.std(pick([0xc0392b, 0x2e86c1, 0xf1c40f, 0x27ae60, 0x8e44ad, 0xe67e22]), { rough: 0.7 }), bx + wdt / 2, y + 0.3 + h / 2, z, { cast: false });
          if (R() < 0.15) book.rotation.z = 0.25;
          bx += wdt + 0.05;
        }
      }
    }
  }

  function containerOpts(c, theme, floor) {
    const { rr } = c;
    const opts = [];
    opts.push({ t: 'kase', r: rr(1.7, 2.3), h: rr(1.1, 1.5) });
    opts.push({ t: 'kavanoz', r: rr(1.5, 1.9), h: rr(2.6, 3.4) });
    opts.push({ t: 'fanus', r: rr(1.5, 1.8), h: rr(2.4, 2.8) });
    if (theme === 'mutfak' || theme === 'kiler') opts.push({ t: 'tencere', r: rr(1.7, 2.1), h: rr(2, 2.6) }, { t: 'tencere', r: rr(1.7, 2.1), h: rr(2, 2.6) });
    if (theme === 'banyo' || theme === 'camasir') opts.push({ t: 'leğen', r: rr(1.8, 2.2), h: rr(1.1, 1.4) }, { t: 'leğen', r: 2, h: 1.2 });
    if (floor) opts.push({ t: 'kova', r: rr(1.7, 2.0), h: rr(1.6, 2.2) }, { t: 'birikinti', r: rr(1.7, 2.1), h: 0.55 });
    return opts;
  }

  // Başlangıç: ilk odada bir konsolun üstünde akvaryum
  function start(c) {
    const { B, zones, occupy } = c;
    const AQ = { x0: 3, x1: 11, z0: -4, z1: 2, y: 7 };
    B.box(AQ.x0 - 1, 0, AQ.z0 - 1, AQ.x1 + 1, AQ.y, AQ.z1 + 1, c.wood(THEMES[zones[0]].furn));
    const aq = B.tank({ ...AQ, h: 5, level: 4.5, name: 'akvaryum' });
    occupy(AQ.x0 - 1, AQ.z0 - 1, AQ.x1 + 1, AQ.z1 + 1);
    // r: akvaryumun altındaki konsolla birlikte kapladığı yarı genişlik
    return { x: 7, z: -1, surface: aq.y1, rim: AQ.y + 5, r: 4.6, water: aq, theme: zones[0], fish: new V3(7, aq.y1 - 0.6, -1), yaw: Math.PI / 2 };
  }

  // ---------- süs eşyaları (duvar kenarlarında) ----------
  function decorate(c) {
    const { B, scene, st, zones: rooms, style, rr, pick, free, occupy, wood } = c;
    rooms.forEach((type, i) => decorateRoom(type, i * RW));
    // tema süsleri: duvar kenarlarında boş bir yer bulunur
    rooms.forEach((type, i) => {
      HouseStyle.themeDecor({ B, scene, st, x0: i * RW, RW, RD, RH, style, roomIndex: i, spot: (w, d) => c.spot(i, w, d), theme: type });
    });
    function decor(x0, z0, x1, z1, y1, mat, solid = true) {
      if (!free(x0, z0, x1, z1, 0.2)) return null;
      occupy(x0, z0, x1, z1);
      return B.box(x0, 0, z0, x1, y1, z1, mat, solid);
    }
    function decorateRoom(type, x0) {
      const fz = RD / 2;   // ön duvar z = +18, arka duvar z = -18
      const th = THEMES[type];
      if (type === 'salon') {
        decor(x0 + 6, fz - 6, x0 + 26, fz - 1, 4.2, Art.std(0x4a7c8c, { rough: 0.95 }));
        decor(x0 + 6, fz - 2, x0 + 26, fz, 8, Art.std(0x4a7c8c, { rough: 0.95 }));
        decor(x0 + 14, -fz + 0.5, x0 + 26, -fz + 3, 4, wood(0x3a3a3a));
        B.add(new THREE.BoxGeometry(10, 6, 0.4), Art.std(0x111111, { rough: 0.2, metal: 0.3 }), x0 + 20, 7.5, -fz + 1.8);
        B.add(new THREE.CircleGeometry(8, 40), Art.std(0xd88a5a, { rough: 1 }), x0 + 20, 0.03, 8, { rx: -Math.PI / 2, cast: false });
      } else if (type === 'yemek') {
        decor(x0 + 8, fz - 7, x0 + 30, fz - 1, 7.5, wood(th.furn));
        decor(x0 + 4, -fz + 0.5, x0 + 16, -fz + 3.5, 10, wood(0x6b4a30));
        for (let k = 0; k < 4; k++) B.add(new THREE.CylinderGeometry(1, 1, 0.12, 20), Art.std(0xffffff, { rough: 0.2 }), x0 + 6 + k * 2.8, 10.2, -fz + 2, { rx: Math.PI / 2 - 0.3 });
      } else if (type === 'mutfak') {
        decor(x0 + 2, -fz + 0.5, x0 + 38, -fz + 4, 8.5, Art.std(0x5f8fa8, { rough: 0.5 }));
        B.box(x0 + 2, 8.5, -fz + 0.5, x0 + 38, 9, -fz + 4.2, Art.std(0xf4f0ea, { rough: 0.3 }), false);
        decor(x0 + 31, fz - 6, x0 + 38, fz - 0.5, 19, Art.std(0xe9edf0, { rough: 0.25, metal: 0.2 }));
      } else if (type === 'kiler') {
        for (let k = 0; k < 3; k++) {
          const sx = x0 + 4 + k * 12;
          if (!decor(sx, -fz + 0.5, sx + 9, -fz + 3.5, 0.2, wood(th.furn), false)) continue;
          for (let y = 3; y < 19; y += 4) {
            B.box(sx, y, -fz + 0.5, sx + 9, y + 0.3, -fz + 3.5, wood(th.furn), false);
            for (let j = 0; j < 5; j++) B.add(new THREE.CylinderGeometry(0.6, 0.6, rr(1.4, 2.4), 12), Art.std(pick([0xd84315, 0xf9a825, 0x7cb342, 0x8d6e63]), { rough: 0.5 }), sx + 1 + j * 1.8, y + 1.2, -fz + 2);
          }
        }
      } else if (type === 'koridor') {
        B.add(new THREE.PlaneGeometry(RW - 4, 6), Art.std(0xa83a3a, { rough: 1 }), x0 + RW / 2, 0.03, 0, { rx: -Math.PI / 2, cast: false });
        decor(x0 + 6, fz - 2.5, x0 + 14, fz - 0.5, 3, wood(th.furn));
        for (let k = 0; k < 3; k++) B.add(new THREE.BoxGeometry(5, 4, 0.3), Art.std(pick([0x8a6a3a, 0x3a5a7a, 0x7a3a5a])), x0 + 8 + k * 11, 15, fz - 0.2);
      } else if (type === 'calisma') {
        decor(x0 + 6, -fz + 0.5, x0 + 20, -fz + 5, 7.5, wood(th.furn));
        B.add(new THREE.BoxGeometry(5, 3.5, 0.3), Art.std(0x222222, { rough: 0.2 }), x0 + 13, 9.5, -fz + 2.5);
        decor(x0 + 26, -fz + 0.5, x0 + 36, -fz + 3.5, 18, wood(0x5a4030));
      } else if (type === 'cocuk') {
        decor(x0 + 3, -fz + 0.5, x0 + 15, -fz + 6.5, 4, Art.std(0x5c9ded, { rough: 0.9 }));
        decor(x0 + 25, -fz + 0.5, x0 + 37, -fz + 6.5, 4, Art.std(0xff7fae, { rough: 0.9 }));
        for (let k = 0; k < 8; k++) B.add(new THREE.BoxGeometry(1.2, 1.2, 1.2), Art.std(pick([0xff5252, 0x448aff, 0xffd740, 0x69f0ae])), x0 + rr(4, 36), 0.6, rr(13, 16));
        B.add(new THREE.SphereGeometry(1.2, 20, 14), Art.std(0xff5252, { rough: 0.4 }), x0 + 33, 1.2, 14);
      } else if (type === 'oyun') {
        const track = new THREE.Mesh(new THREE.TorusGeometry(7, 0.25, 6, 48), Art.std(0x8d6e63));
        track.rotation.x = Math.PI / 2; track.position.set(x0 + 20, 0.2, 12);
        scene.add(track);
        decor(x0 + 2, -fz + 0.5, x0 + 10, -fz + 4.5, 6, Art.std(0xffb74d, { rough: 0.6 }));
        for (let k = 0; k < 10; k++) B.add(new THREE.BoxGeometry(1.4, 1.4, 1.4), Art.std(pick([0xff5252, 0x448aff, 0xffd740, 0x69f0ae])), x0 + rr(26, 38), 0.7 + (k % 3) * 1.4, -fz + rr(2, 4));
      } else if (type === 'bebek') {
        // beşik
        const cx = x0 + 30, cz = -fz + 5;
        decor(cx - 5, cz - 3.5, cx + 5, cz + 3.5, 0.3, wood(0xffffff), false);
        B.box(cx - 5, 4, cz - 3.5, cx + 5, 4.4, cz + 3.5, Art.std(0xffffff), true);
        for (let k = 0; k <= 10; k++) for (const zz of [cz - 3.5, cz + 3.5]) B.cyl(cx - 5 + k, zz, 0.12, 0, 9, Art.std(0xffffff), false, { seg: 6 });
        const mob = new THREE.Group(); mob.position.set(cx, 14, cz); scene.add(mob);
        for (let k = 0; k < 5; k++) B.add(new THREE.SphereGeometry(0.6, 12, 10), Art.std(pick([0xff8a80, 0x80d8ff, 0xffe57f, 0xb9f6ca])), Math.cos(k * 1.26) * 2.5, -1.5, Math.sin(k * 1.26) * 2.5, { parent: mob });
        st.updates.push((dt) => { mob.rotation.y += dt * 0.4; });
      } else if (type === 'banyo') {
        decor(x0 + 22, -fz + 0.5, x0 + 38, -fz + 8, 4, Art.std(0xffffff, { rough: 0.15 }));
        decor(x0 + 4, fz - 4, x0 + 9, fz - 0.5, 8, Art.std(0xffffff, { rough: 0.15 }));
      } else if (type === 'camasir') {
        for (let k = 0; k < 2; k++) {
          const sx = x0 + 4 + k * 8;
          if (!decor(sx, -fz + 0.5, sx + 7, -fz + 7, 9, Art.std(0xf5f5f5, { rough: 0.3 }))) continue;
          B.add(new THREE.CylinderGeometry(2.2, 2.2, 0.3, 28), Art.std(0x90a4ae, { metal: 0.6, rough: 0.2 }), sx + 3.5, 5, -fz + 7.1, { rx: Math.PI / 2 });
        }
        decor(x0 + 28, fz - 5, x0 + 34, fz - 1, 4.5, Art.std(0xc8a878, { rough: 0.9 }));
      }
      // her odada bir saksı bitkisi
      const px = x0 + (Math.floor(x0 / RW) % 2 ? 4 : RW - 4), pz = fz - 3.5;
      if (free(px - 2, pz - 2, px + 2, pz + 2, 0.2)) {
        occupy(px - 2, pz - 2, px + 2, pz + 2);
        B.cyl(px, pz, 1.8, 0, 3.6, Art.std(0xe8e2d6, { rough: 0.6 }), true, { rTop: 2.1 });
        B.bush(px, pz, 1.2, 3.4, 0x3e8e41);
      }
    }
  }

  // ---------- tehlikeler ----------
  function hazards(c) {
    const { B, n, zones: rooms, style, rr } = c;
    const firstOf = (type) => rooms.indexOf(type);
    const list = [];
    // kedi: salon ve yemek odasında, minderinde uyuyor
    for (const type of ['salon', 'yemek']) {
      const i = firstOf(type);
      if (i >= 0) list.push(Adventure.hazard.cat(c, i * RW + 20, 13, { hat: style.cat }));
    }
    // robot süpürge: koridor, çalışma odası ve mutfakta yerde dolaşır
    if (n >= 3) for (const type of ['koridor', 'calisma', 'mutfak']) {
      const i = firstOf(type);
      if (i < 0) continue;
      const g = new THREE.Group();
      B.add(new THREE.CylinderGeometry(1.6, 1.6, 0.6, 28), Art.std(0x2b2f36, { rough: 0.4, metal: 0.3 }), 0, 0.3, 0, { parent: g });
      B.add(new THREE.CylinderGeometry(0.5, 0.5, 0.15, 16), new THREE.MeshBasicMaterial({ color: 0x4fc3f7 }), 0, 0.65, 0.6, { parent: g });
      const path = [[i * RW + 6, 14], [i * RW + 34, 14], [i * RW + 34, -13], [i * RW + 6, -13]];
      list.push(Adventure.hazard.rover(c, g, path, { toast: L('Vınnn! Robot süpürge seni itti!', 'Vrrrm! The robot vacuum pushed you away!') }));
    }
    // çocuklar: Elif ve Can odada dolaşır; yerdeki balığı görünce alıp suyuna geri koyar
    const kidsRoom = firstOf('cocuk') >= 0 ? firstOf('cocuk') : firstOf('oyun');
    if (kidsRoom >= 0) list.push(...People.kids(c, () => new V3(kidsRoom * RW + rr(5, 35), 0, rr(11, 15))));
    // bebek: yerdeki ve alçak sehpalardaki balığa emekler; yetişirse "Ham!"
    const babyRoom = firstOf('bebek');
    if (babyRoom >= 0) {
      list.push(Adventure.hazard.chaser(c, People.baby(style.baby), {
        x0: babyRoom * RW, reachY: 5, toast: L('Ham! Bebek her şeyi ağzına atıyor!', 'Nom! The baby puts everything in its mouth!'), sound: 'gulp',
      }));
    }
    return list;
  }

  function hints(c) {
    const { st, zones: rooms, zoneOf, hint } = c;
    const kidsRoom = rooms.indexOf('cocuk') >= 0 ? rooms.indexOf('cocuk') : rooms.indexOf('oyun');
    const babyRoom = rooms.indexOf('bebek');
    if (kidsRoom >= 0) st.addZone((p) => zoneOf(p.x) === kidsRoom, hint(L('Elif ile Can burada oynuyor. Yerde görürlerse seni başa, suyuna geri koyarlar!',
      'Elif and Can are playing here. If they see you on the floor, they put you back in your water at the start!'), 7));
    if (babyRoom >= 0) st.addZone((p) => zoneOf(p.x) === babyRoom, hint(L('Dikkat, bebek! Alçakta kalırsan emekleyip seni yakalar. Yüksek kaplardan git!',
      'Watch out, a baby! If you stay low, it crawls over and grabs you. Take the high containers!'), 8));
  }

  const DEF = {
    key: 'h', PLAN, NAMES,
    styles: HouseStyle.STYLES, mood: HouseStyle.mood,
    music: (rooms) => (rooms.includes('bebek') ? 'kitchen' : 'home'),
    seed: (n) => 7919 * n + 17,
    ZW: RW, ZD: RD, ZMAX: 10, EXIT_S: 8.2,
    high: { bebek: 7.5 },                 // bebek odasında kaplar bu yükseklikten aşağı inmez
    setup, furniture, containerOpts, start, decorate, hazards, hints,
    camBounds: (c) => [0.5, 0.5, -RD / 2 + 0.5, c.X1 - 0.5, RH - 0.5, RD / 2 - 0.5],
    title: (c) => L(`Test Evi ${c.n}: ${c.style.name}`, `Test House ${c.n}: ${c.style.name}`),
    doneText: (c) => L(`Memo ${c.zones.map((t) => NAMES[t]).join(', ')} boyunca yolunu buldu!`,
      `Memo found the way through the ${c.zones.map((t) => NAMES[t]).join(', ')}!`),
  };

  const create = (ctx, n) => Adventure.create(ctx, n, DEF);
  return { create, PLAN, NAMES };
})();
