'use strict';

// Memo'nun evi macera bölümleri. Her bölüm 2–4 odadan oluşan bir ev parçası; odalar kapı aralıklarıyla bağlı.
// Üretici önce zıplanacak kapların sırasını (rota) çizer, sonra kapların altına uygun eşyayı koyar.
// Aynı numara hep aynı bölümü üretir (sabit tohumlu rastgele sayılar).
const House = (() => {
  const RW = 40, RD = 36, RH = 26;        // oda genişliği, derinliği, yüksekliği
  const DOOR = 4.2, DOOR_H = 14;          // kapı aralığının yarı genişliği ve yüksekliği
  const ZMAX = 10;                        // rota odanın ortasında kalsın; kenarlar süs eşyalarına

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
    salon: 'Salon', yemek: 'Yemek Odası', mutfak: 'Mutfak', kiler: 'Kiler', koridor: 'Koridor', calisma: 'Çalışma Odası',
    cocuk: 'Çocuk Odası', oyun: 'Oyun Odası', bebek: 'Bebek Odası', banyo: 'Banyo', camasir: 'Çamaşır Odası',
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

  function mulberry(seed) {
    return () => {
      seed |= 0; seed = (seed + 0x6D2B79F5) | 0;
      let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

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

  function create(ctx, n) {
    const rooms = PLAN[n - 1];
    const R = mulberry(7919 * n + 17);
    const rr = (a, b) => a + (b - a) * R();
    const pick = (arr) => arr[Math.floor(R() * arr.length)];
    const st = new Stage(ctx, { id: 'h' + n, music: rooms.includes('bebek') ? 'kitchen' : 'home' });
    const B = Props.builder(st);
    const scene = st.scene, W = st.world;
    W.killY = -6;
    const style = HouseStyle.STYLES[(n - 1) % HouseStyle.STYLES.length];
    const mood = HouseStyle.mood(style);
    scene.background = new THREE.Color(mood.bg);
    const X1 = rooms.length * RW;
    const roomOf = (x) => Math.max(0, Math.min(rooms.length - 1, Math.floor(x / RW)));

    // ---------- ışıklar ----------
    scene.add(new THREE.HemisphereLight(...mood.hemi));
    const sun = new THREE.DirectionalLight(mood.sun[0], mood.sun[1]);
    sun.position.set(X1 / 2 + 30, 60, -50);
    sun.target.position.set(X1 / 2, 0, 0);
    sun.castShadow = true;
    sun.shadow.mapSize.set(2048, 2048);
    Object.assign(sun.shadow.camera, { left: -X1 / 2 - 10, right: X1 / 2 + 10, top: 40, bottom: -40, near: 10, far: 200 });
    sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.05;
    scene.add(sun, sun.target);

    // ---------- odalar ----------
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
    st.updates.push(Art.dust(scene, [1, 1, -RD / 2 + 1, X1 - 1, RH - 1, RD / 2 - 1], 120 * rooms.length).userData.update);

    // ---------- yerleşim kontrolü ----------
    const used = [];   // [x0, z0, x1, z1]
    const free = (x0, z0, x1, z1, m = 0.6) => !used.some(([a, b, c, d]) => x0 - m < c && x1 + m > a && z0 - m < d && z1 + m > b);
    const occupy = (x0, z0, x1, z1) => used.push([x0, z0, x1, z1]);

    // ---------- eşyalar ----------
    // Ahşap desenli malzeme (eşyanın rengine göre tonlanır)
    const woodCache = {};
    const wood = (c) => woodCache[c] || (woodCache[c] = Art.std(0xffffff, { map: Props.plankTex('#' + new THREE.Color(c).getHexString()), rough: 0.55 }));
    const gloss = (c) => Art.std(c, { rough: 0.3, metal: 0.05 });
    // Yuvarlak kenarlı kutu; solid: katı olsun mu
    const rbox = (x0_, y0_, z0_, x1_, y1_, z1_, mat, solid = true, r = 0.25) => {
      const m = B.add(Art.roundBox(x1_ - x0_, y1_ - y0_, z1_ - z0_, r), mat, (x0_ + x1_) / 2, (y0_ + y1_) / 2, (z0_ + z1_) / 2);
      if (solid) W.addBox(x0_, y0_, z0_, x1_, y1_, z1_);
      return m;
    };
    const knob = (x, y, z) => B.add(new THREE.SphereGeometry(0.22, 10, 8), Art.std(0xd4af37, { metal: 0.9, rough: 0.3 }), x, y, z);
    // Kabın altına, tepesi "top" yüksekliğinde olacak bir eşya koyar (altına yumuşak gölge de).
    function furniture(x, z, half, top, theme) {
      const th = THEMES[theme];
      const col = th.furn;
      const hw = Math.max(half, 1.8);
      if (top < 0.3) return;
      const kids = theme === 'cocuk' || theme === 'oyun' || theme === 'bebek';
      const shiny = theme === 'mutfak' || theme === 'banyo' || theme === 'camasir';
      HouseStyle.blob(scene, x, z, hw + 0.6);
      if (top < 3.6) {
        if (kids) {
          // oyuncak kutusu: renkli, harfli
          const c = pick([0xff6f61, 0x4fc3f7, 0xffd54f, 0x81c784]);
          rbox(x - hw, 0, z - hw, x + hw, top, z + hw, gloss(c), true, 0.3);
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

    // ---------- kaplar ----------
    const CERAMIC = [0x3d8fd1, 0xe57373, 0x81c784, 0xffb74d, 0x9575cd, 0x4db6ac, 0xf06292];
    let nameIdx = 0;
    // Kap türleri: r yarıçap, h yükseklik, lv su seviyesi
    function containerSpec(theme, floor) {
      const opts = [];
      opts.push({ t: 'kase', r: rr(1.7, 2.3), h: rr(1.1, 1.5) });
      opts.push({ t: 'kavanoz', r: rr(1.5, 1.9), h: rr(2.6, 3.4) });
      opts.push({ t: 'fanus', r: rr(1.5, 1.8), h: rr(2.4, 2.8) });
      if (theme === 'mutfak' || theme === 'kiler') opts.push({ t: 'tencere', r: rr(1.7, 2.1), h: rr(2, 2.6) }, { t: 'tencere', r: rr(1.7, 2.1), h: rr(2, 2.6) });
      if (theme === 'banyo' || theme === 'camasir') opts.push({ t: 'leğen', r: rr(1.8, 2.2), h: rr(1.1, 1.4) }, { t: 'leğen', r: 2, h: 1.2 });
      if (floor) opts.push({ t: 'kova', r: rr(1.7, 2.0), h: rr(1.6, 2.2) }, { t: 'birikinti', r: rr(1.7, 2.1), h: 0.55 });
      const s = pick(opts);
      s.lv = s.t === 'birikinti' ? 0.55 : Math.max(0.85, s.h - rr(0.25, 0.45));
      return s;
    }
    function buildContainer(node) {
      const { x, z, base, spec, theme } = node;
      const name = spec.t + ' ' + (++nameIdx);
      let w;
      if (base < 0.3 && spec.t !== 'birikinti') HouseStyle.blob(scene, x, z, spec.r + 0.5);
      if (spec.t === 'birikinti') w = B.puddle(x, z, spec.r);
      else if (spec.t === 'leğen') w = B.trough({ x0: x - spec.r, z0: z - spec.r * 0.75, x1: x + spec.r, z1: z + spec.r * 0.75, y: base, h: spec.h, level: spec.lv, mat: Art.std(pick([0x3d8fd1, 0xff8a65, 0x81c784]), { rough: 0.4 }), name, wall: 0.15 });
      else if (spec.t === 'kavanoz' || spec.t === 'fanus') w = B.bowl({ x, z, y: base, r: spec.r, h: spec.h, level: spec.lv, glass: true, name, flare: spec.t === 'fanus' ? 0.3 : 0 });
      else if (spec.t === 'tencere') w = B.bowl({ x, z, y: base, r: spec.r, h: spec.h, level: spec.lv, mat: Art.std(0xb8bfc6, { metal: 0.9, rough: 0.2 }), name, flare: 0 });
      else if (spec.t === 'kova') w = B.bowl({ x, z, y: base, r: spec.r, h: spec.h, level: spec.lv, mat: Art.std(pick(CERAMIC), { rough: 0.4 }), name, flare: 0.15 });
      else w = B.bowl({ x, z, y: base, r: spec.r, h: spec.h, level: spec.lv, mat: Art.std(pick(CERAMIC), { rough: 0.3 }), name });
      node.water = w;
      return w;
    }

    // Süs çeşmesi: yerdeki havuzdan akan su sütunuyla üst kâseye çıkılır.
    function fountain(x, z) {
      const stone = Art.std(0xc7bba8, { rough: 0.85 });
      const basin = B.bowl({ x, z, r: 3.2, h: 1.5, level: 1.2, mat: stone, name: 'çeşme havuzu ' + (++nameIdx), wall: 0.35, flare: 0.1 });
      B.cyl(x, z, 0.6, 0, 7.6, stone, true);
      const top = B.bowl({ x, z, y: 7.6, r: 2, h: 1.0, level: 0.85, mat: stone, name: 'çeşme kâsesi ' + nameIdx, wall: 0.25, flare: 0.2 });
      B.stream({ x: x - 2.35, z, r: 0.6, y0: 0.3, y1: 8.7, boost: new V3(3.4, 9.5, 0), name: 'çeşme suyu' });
      B.add(new THREE.SphereGeometry(0.35, 12, 10), Art.std(0xd9b55a, { metal: 0.6, rough: 0.3 }), x, 8.8, z);
      return { basin, top };
    }

    // ---------- rota ----------
    // Başlangıç: ilk odada bir konsolun üstünde akvaryum
    const route = [];
    const startTheme = rooms[0];
    const AQ = { x0: 3, x1: 11, z0: -4, z1: 2, y: 7 };
    B.box(AQ.x0 - 1, 0, AQ.z0 - 1, AQ.x1 + 1, AQ.y, AQ.z1 + 1, wood(THEMES[startTheme].furn));
    const aq = B.tank({ ...AQ, h: 5, level: 4.5, name: 'akvaryum' });
    occupy(AQ.x0 - 1, AQ.z0 - 1, AQ.x1 + 1, AQ.z1 + 1);
    // r: akvaryumun altındaki konsolla birlikte kapladığı yarı genişlik
    route.push({ x: 7, z: -1, surface: aq.y1, rim: AQ.y + 5, r: 4.6, water: aq, theme: startTheme, kind: 'start' });
    const memo = st.addFish('memo', new V3(7, aq.y1 - 0.6, -1), Math.PI / 2);
    Fish.dress(memo.model, style.memo);   // bölümün temasına göre kıyafet

    const diff = (n - 1) / 8;               // 0 kolay … 1 zor
    // Zıplama ölçüleri kenardan kenara: "boşluk" = iki kabın kenarları arasındaki yatay mesafe.
    // Memo kabın kenarına yüzüp zıplar; aynı yükseklikte ~3.5 birim boşluk rahat geçilir, aşağı inerken daha fazlası.
    const gapMax = (h) => 3.5 + 0.42 * Math.min(h, 7) + diff * 0.4;
    const EXIT_S = 8.2;                     // kapıdan atlanan kabın su yüzeyi
    const BABY_SAFE = 7.5;                  // bebek odasında kaplar bu yükseklikten aşağı inmez

    function makeSpec(theme, surfaceWanted, maxR) {
      const floor = surfaceWanted < 2.6;
      let spec;
      for (let k = 0; k < 8; k++) { spec = containerSpec(theme, floor); if (spec.t !== 'birikinti' || floor) break; }
      if (maxR && spec.r > maxR) spec.r = maxR;
      let base = floor ? 0 : Math.max(0, surfaceWanted - spec.lv);
      if (!floor && base < 1.2) base = 0;
      return { spec, base, surface: base + spec.lv, rim: base + spec.h };
    }
    // Kabı eşyasıyla birlikte rotaya ekler. narrow: kapı yanındaki dar eşya.
    function place(node) {
      furniture(node.x, node.z, node.narrow ? node.r : node.r + 0.3, node.base, node.theme);
      buildContainer(node);
      occupy(node.x - node.half, node.z - node.half, node.x + node.half, node.z + node.half);
      node.kind = 'leap';
      route.push(node);
      return node;
    }
    // Belli bir yere (kapı yanı) kap koyar.
    function fixedNode(x, z, surfaceWanted, theme, maxR) {
      const s = makeSpec(theme, surfaceWanted, maxR);
      return place({ x, z, base: s.base, spec: s.spec, surface: s.surface, rim: s.rim, r: s.spec.r, theme, half: s.spec.r + 0.6, narrow: true });
    }

    // Her oda: girişte kapının dibinde bir kap, çıkışta kapının önünde yüksekçe bir kap;
    // aradaki kaplar çıkışa yetişecek şekilde adım adım yükselir ya da süs çeşmesiyle tek seferde çıkar.
    let fountains = 0;
    rooms.forEach((theme, room) => {
      const x0 = room * RW, x1 = x0 + RW;
      const last = room === rooms.length - 1;
      const exitS = !last && rooms[room + 1] === 'bebek' ? 9.2 : EXIT_S;
      if (room > 0) fixedNode(x0 + 2.9, rr(-1.2, 1.2), theme === 'bebek' ? 6.4 : rr(1.2, 3.2), theme, 1.7);
      const exitX = x1 - 3.0, endX = x1 - 9;
      let exited = last;
      for (let guard = 0; guard < 30 && !exited; guard++) {
        const cur = route[route.length - 1];
        if (last && cur.x >= endX) break;
        if (!last) {
          // çıkış kabına buradan atlanabiliyor mu?
          const gapToExit = Math.hypot(exitX - cur.x, cur.z) - cur.r - 1.5;
          if (exitS + 0.3 <= cur.surface + 1.8 && gapToExit >= 0.9 && gapToExit <= gapMax(Math.max(0, cur.surface - exitS))) {
            fixedNode(exitX, rr(-1, 1), exitS, theme, 1.5);
            exited = true;
            break;
          }
        }
        const remain = (last ? endX : exitX) - cur.x;
        const hopsLeft = Math.max(1, Math.floor((remain - 3) / 6));
        const mustRise = !last && exitS - cur.surface > 1.25 * hopsLeft - 0.3;
        let node = null;
        for (let tries = 0; tries < 70 && !node; tries++) {
          const relax = tries / 70;
          const r = R();
          let surfaceWanted = null, fountainMode = false;
          const canFountain = theme !== 'bebek' && cur.surface < 4 && remain > 17 && tries < 20 && fountains < 2;
          if (mustRise) { if (canFountain) fountainMode = true; else surfaceWanted = cur.surface + rr(1.0, 1.4); }
          else if (theme === 'bebek') surfaceWanted = cur.surface + rr(-1.5, 1.5);
          else if (canFountain && r < 0.4) fountainMode = true;
          else if (r < 0.35) surfaceWanted = cur.surface + rr(0.6, 1.4);
          else if (r < 0.7 || cur.surface > 12) surfaceWanted = cur.surface - rr(1.2, 3.5);
          else surfaceWanted = cur.surface + rr(-0.5, 0.5);
          if (fountainMode) {
            const th = rr(-0.5, 0.5), Dc = cur.r + 3.2 + rr(1.2, 2.8);
            const fx = cur.x + Math.cos(th) * Dc, fz = THREE.MathUtils.clamp(cur.z + Math.sin(th) * Dc, -8, 8);
            if (fx > (last ? endX + 4 : exitX - 8) || !free(fx - 3.8, fz - 3.8, fx + 3.8, fz + 3.8)) continue;
            node = { fountain: true, x: fx, z: fz };
            break;
          }
          surfaceWanted = THREE.MathUtils.clamp(surfaceWanted, theme === 'bebek' ? BABY_SAFE : 0.55, 13);
          const s = makeSpec(theme, surfaceWanted);
          // bir sonraki kabın kenarı en fazla 1.8 birim yukarıda olmalı
          if (s.rim > cur.surface + 1.8 + 0.2 * relax) continue;
          const h = Math.max(0, cur.surface - s.surface);
          // zikzak: odanın bir yanından öbürüne; sıkışınca yana da zıplanabilir
          const side = cur.z > 3 ? -1 : cur.z < -3 ? 1 : (R() < 0.5 ? -1 : 1);
          const th = tries > 50 ? rr(-1.6, 1.6) : side * rr(0.35, 1.05);
          const Dc = cur.r + s.spec.r + rr(1.0, Math.min(gapMax(h), 3.6));
          const x = cur.x + Math.cos(th) * Dc;
          let z = THREE.MathUtils.clamp(cur.z + Math.sin(th) * Dc, -ZMAX, ZMAX);
          if (!last) z *= 1 - THREE.MathUtils.clamp((x - (exitX - 14)) / 10, 0, 0.8);   // çıkışa yaklaşırken ortaya
          if (x > (last ? x1 - 6 : exitX - 3.6) || x < x0 + 2.5) continue;
          const gap = Math.hypot(x - cur.x, z - cur.z) - cur.r - s.spec.r;
          if (gap < 0.9 || gap > gapMax(h) + 0.4 * relax) continue;
          const half = s.spec.r + (s.base > 0.3 ? 0.9 : 0.4);
          if (!free(x - half, z - half, x + half, z + half)) continue;
          node = { x, z, base: s.base, spec: s.spec, surface: s.surface, rim: s.rim, r: s.spec.r, theme, half };
        }
        if (!node) break;
        if (node.fountain) {
          const f = fountain(node.x, node.z);
          occupy(node.x - 3.8, node.z - 3.8, node.x + 3.8, node.z + 3.8);
          route.push({ x: node.x, z: node.z, surface: f.basin.y1, rim: 1.5, r: 3.2, water: f.basin, theme, kind: 'leap' });
          // r: çeşmenin kapladığı alan (bir sonraki kap havuzun dışına konsun)
          route.push({ x: node.x, z: node.z, surface: f.top.y1, rim: 8.6, r: 3.3, water: f.top, theme, kind: 'stream', streamAt: [node.x - 2.35, node.z] });
          fountains++;
          continue;
        }
        place(node);
      }
      // yer kalmadıysa çıkış kabını yine de kapının önüne koy (bir önceki kaba göre yükseklik ayarlı)
      // çıkış kabı uzak kaldıysa araya çıkışa doğru düz bir hatta kaplar girer.
      if (!exited) {
        for (let k = 0; k < 4; k++) {
          const cur = route[route.length - 1];
          const s = Math.max(4.6, Math.min(exitS, cur.surface + 1.3));
          if (Math.hypot(exitX - cur.x, cur.z) - cur.r - 1.5 <= gapMax(Math.max(0, cur.surface - s))) break;
          const bx = cur.x + cur.r + 2.4 + 1.5;
          if (bx > exitX - 3.9) break;
          const zs = [cur.z * 0.5, 0, 2, -2, 4, -4];
          const bz = zs.find((z) => free(bx - 2.1, z - 2.1, bx + 2.1, z + 2.1)) ?? zs[0];
          fixedNode(bx, bz, Math.min(exitS, cur.surface + 1.0), theme, 1.5);
        }
        const cur = route[route.length - 1];
        fixedNode(exitX, rr(-1, 1), Math.max(4.6, Math.min(exitS, cur.surface + 1.3)), theme, 1.5);
      }
    });

    // hedef: son odada altın kâse
    const lastN = route[route.length - 1];
    const gBase = Math.max(0, Math.min(lastN.surface + 1.0, 8) - 1.1);
    // hedefi son kabın yanında boş bir yere koy (önce ileri, olmazsa yanlara)
    let gx = Math.min(X1 - 5, lastN.x + lastN.r + 4.5), gz = lastN.z;
    for (let k = 0; k < 40; k++) {
      const th = k < 20 ? rr(-0.8, 0.8) : rr(-2.5, 2.5);
      const Dc = lastN.r + 2.1 + rr(1.4, 3.2);
      const x = lastN.x + Math.cos(th) * Dc, z = lastN.z + Math.sin(th) * Dc;
      if (x < 4 || x > X1 - 4 || Math.abs(z) > 12) continue;
      if (!free(x - 2.9, z - 2.9, x + 2.9, z + 2.9)) continue;
      gx = x; gz = z;
      break;
    }
    if (gBase > 0.3) furniture(gx, gz, 2.4, gBase, rooms[rooms.length - 1]);
    const goal = B.bowl({ x: gx, z: gz, y: gBase, r: 2.1, h: 1.4, level: 1.1, mat: Art.std(0xffc83a, { metal: 0.85, rough: 0.25, emissive: 0x6a4a00, ei: 0.4 }), name: 'altın kâse' });
    occupy(gx - 2.8, gz - 2.8, gx + 2.8, gz + 2.8);
    route.push({ x: gx, z: gz, surface: goal.y1, rim: gBase + 1.4, r: 2.1, water: goal, theme: rooms[rooms.length - 1], kind: 'leap', goal: true });
    const sparkle = Art.lampGlow(scene, gx, goal.y1 + 1.4, gz, { color: 0xffe066, size: 5, opacity: 0.6 });
    st.updates.push(() => { sparkle.material.opacity = 0.45 + Math.sin(st.time * 3) * 0.2; });
    st.addZone((p, a) => a.state === 'swim' && a.water === goal, () => { UI.hint(null); st.finish(); });

    // ---------- yemler ----------
    for (let i = 1; i < route.length; i++) {
      const a = route[i - 1], b = route[i];
      if (b.kind === 'stream') { for (let k = 1; k <= 3; k++) st.addFood(b.streamAt[0], 1.5 + k * 2, b.streamAt[1]); continue; }
      const top = Math.max(a.surface, b.rim) + 1.6;
      st.addFoodArc([a.x, top, a.z], [b.x, top, b.z], 3, 0.8);
      if (!b.goal) st.addFood(b.x + rr(-0.5, 0.5), b.surface - 0.35, b.z + rr(-0.5, 0.5));
    }

    // ---------- inciler ----------
    let pearls = 0;
    // 1) rotadaki bir kabın tam üstünde, havada: dikine zıplayınca alınır
    const mid = route[Math.floor(route.length * 0.45)];
    st.addPearl(pearls++, mid.x + 0.6, mid.surface + 2.3, mid.z);
    // 2–3) rotanın yanındaki küçük kaplarda, dibinde
    for (let k = 0; k < 40 && pearls < 3; k++) {
      const host = route[1 + Math.floor(R() * (route.length - 2))];
      if (!host || host.kind === 'stream' || host.goal) continue;
      const side = R() < 0.5 ? -1 : 1;
      const x = host.x + rr(-1.5, 1.5), z = THREE.MathUtils.clamp(host.z + side * rr(5.5, 6.5), -12.5, 12.5);
      const spec = { t: 'kase', r: 1.5, h: 1.2, lv: 0.95 };
      const base = Math.max(0, host.surface - rr(0.8, 2.5) - spec.lv);
      const b2 = base < 1.2 ? 0 : base;
      if (b2 + spec.h > host.surface + 1.8) continue;
      if (!free(x - 2.1, z - 2.1, x + 2.1, z + 2.1)) continue;
      const theme = rooms[roomOf(x)];
      if (theme === 'bebek' && b2 < 5) continue;
      furniture(x, z, 1.8, b2, theme);
      const w = buildContainer({ x, z, base: b2, spec, theme });
      occupy(x - 2.1, z - 2.1, x + 2.1, z + 2.1);
      st.addPearl(pearls++, x, w.y0 + 0.45, z);
    }

    // ---------- süs eşyaları (duvar kenarlarında) ----------
    rooms.forEach((type, i) => decorate(type, i * RW));
    // tema süsleri: duvar kenarlarında boş bir yer bulunur
    rooms.forEach((type, i) => {
      const x0 = i * RW;
      const spot = (w, d) => {
        for (let k = 0; k < 40; k++) {
          const z = (R() < 0.5 ? -1 : 1) * rr(11.5, RD / 2 - d / 2 - 0.6);
          const x = x0 + rr(w / 2 + 2, RW - w / 2 - 2);
          if (!free(x - w / 2, z - d / 2, x + w / 2, z + d / 2, 0.3)) continue;
          occupy(x - w / 2, z - d / 2, x + w / 2, z + d / 2);
          return { x, z };
        }
        return null;
      };
      HouseStyle.themeDecor({ B, scene, st, x0, RW, RD, RH, style, roomIndex: i, spot, theme: type });
    });
    function decor(x0, z0, x1, z1, y1, mat, solid = true) {
      if (!free(x0, z0, x1, z1, 0.2)) return null;
      occupy(x0, z0, x1, z1);
      return B.box(x0, 0, z0, x1, y1, z1, mat, solid);
    }
    function decorate(type, x0) {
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
      const px = x0 + (i => (i % 2 ? 4 : RW - 4))(Math.floor(x0 / RW)), pz = fz - 3.5;
      if (free(px - 2, pz - 2, px + 2, pz + 2, 0.2)) {
        occupy(px - 2, pz - 2, px + 2, pz + 2);
        B.cyl(px, pz, 1.8, 0, 3.6, Art.std(0xe8e2d6, { rough: 0.6 }), true, { rTop: 2.1 });
        B.bush(px, pz, 1.2, 3.4, 0x3e8e41);
      }
    }

    // ---------- tehlikeler ----------
    const firstOf = (type) => rooms.indexOf(type);
    const hazards = [];
    // kedi: salon ve yemek odasında, yerde uyuyor
    for (const type of ['salon', 'yemek']) {
      const i = firstOf(type);
      if (i < 0) continue;
      const x = i * RW + 20, z = 13;
      const kitty = Level1.cat();
      if (style.cat) {
        const hat = Fish.makeHat(style.cat);
        hat.scale.setScalar(6.5);
        hat.position.y = 0.8;
        kitty.userData.head.add(hat);
      }
      kitty.position.set(x, 0.6, z);
      kitty.rotation.y = Math.PI;
      scene.add(kitty);
      B.add(new THREE.CylinderGeometry(3.3, 3.5, 0.8, 32), Art.std(0xb33a3a, { rough: 0.95 }), x, 0.4, z + 0.4);
      W.addCyl(x, z, 2.2, 0, 3);
      let awake = 0, swipeT = -1;
      hazards.push((dt, a) => {
        const near = a.state === 'land' && Math.hypot(a.pos.x - x, a.pos.z - z) < 10;
        if (near && st.state === 'play') awake = Math.min(1, awake + dt * 0.4); else if (swipeT < 0) awake = Math.max(0, awake - dt * 0.12);
        if (awake >= 1 && swipeT < 0 && near) { swipeT = 0; Sound.play('meow'); UI.toast('Miyav! Kedi uyandı!', 2); }
        let sw = 0;
        if (swipeT >= 0) {
          swipeT += dt;
          sw = Math.sin(Math.min(1, swipeT / 0.6) * Math.PI);
          if (swipeT > 0.35 && swipeT - dt <= 0.35) st.respawn();
          if (swipeT > 1.2) { swipeT = -1; awake = 0.7; }
        }
        kitty.userData.animate(dt, awake, sw);
      });
    }
    // robot süpürge: koridor, çalışma odası ve mutfakta yerde dolaşır
    if (n >= 3) for (const type of ['koridor', 'calisma', 'mutfak']) {
      const i = firstOf(type);
      if (i < 0) continue;
      const g = new THREE.Group();
      scene.add(g);
      B.add(new THREE.CylinderGeometry(1.6, 1.6, 0.6, 28), Art.std(0x2b2f36, { rough: 0.4, metal: 0.3 }), 0, 0.3, 0, { parent: g });
      B.add(new THREE.CylinderGeometry(0.5, 0.5, 0.15, 16), new THREE.MeshBasicMaterial({ color: 0x4fc3f7 }), 0, 0.65, 0.6, { parent: g });
      const path = [[i * RW + 6, 14], [i * RW + 34, 14], [i * RW + 34, -13], [i * RW + 6, -13]];
      let seg = 0, t = 0;
      hazards.push((dt, a) => {
        const [ax, az] = path[seg], [bx, bz] = path[(seg + 1) % 4];
        const len = Math.hypot(bx - ax, bz - az);
        t += dt * 3.5 / len;
        if (t >= 1) { t = 0; seg = (seg + 1) % 4; }
        g.position.set(ax + (bx - ax) * t, 0, az + (bz - az) * t);
        g.rotation.y = Math.atan2(bx - ax, bz - az);
        if (st.state === 'play' && a.state !== 'swim' && a.pos.y < 1.6 && Math.hypot(a.pos.x - g.position.x, a.pos.z - g.position.z) < 2.0) {
          UI.toast('Vınnn! Robot süpürge seni itti!', 2); Sound.play('bump'); st.respawn();
        }
      });
    }
    // çocuklar: Elif ve Can odada dolaşır; yerdeki balığı görünce alıp suyuna geri koyar
    const kidsRoom = firstOf('cocuk') >= 0 ? firstOf('cocuk') : firstOf('oyun');
    if (kidsRoom >= 0) {
      const defs = [
        Object.assign({ name: 'Elif', girl: true, hair: 0x3a2412 }, style.girl),
        Object.assign({ name: 'Can', girl: false, hair: 0x6d4c2a }, style.boy),
      ];
      for (const d of defs) {
        const kid = People.child(d);
        const x0 = kidsRoom * RW;
        const spot = () => new V3(x0 + rr(5, 35), 0, rr(11, 15));
        kid.position.copy(spot());
        scene.add(kid);
        let target = spot(), pause = rr(0, 2), grab = -1;
        hazards.push((dt, a) => {
          let speed = 0;
          if (grab >= 0) {
            grab += dt;
            if (grab > 1.4) grab = -1;
          } else if (pause > 0) pause -= dt;
          else {
            const d2 = target.clone().sub(kid.position); d2.y = 0;
            if (d2.length() < 0.5) { target = spot(); pause = rr(1, 3); }
            else { d2.normalize(); kid.position.addScaledVector(d2, dt * 3); kid.rotation.y = Math.atan2(d2.x, d2.z); speed = 3; }
          }
          kid.userData.animate(dt, speed, grab >= 0 ? Math.sin(Math.min(1, grab / 0.7) * Math.PI) : 0);
          if (st.state === 'play' && grab < 0 && a.state !== 'swim' && a.pos.y < 10 && Math.hypot(a.pos.x - kid.position.x, a.pos.z - kid.position.z) < 3) {
            grab = 0;
            kid.rotation.y = Math.atan2(a.pos.x - kid.position.x, a.pos.z - kid.position.z);
            UI.toast(`${d.name}: Aa, minik balık! Seni suyuna koyayım.`, 2.6);
            Sound.play('pickup');
            st.respawn();
          }
        });
      }
    }
    // bebek: balık alçaktaysa ona doğru emekler; yetişirse "Ham!"
    const babyRoom = firstOf('bebek');
    if (babyRoom >= 0) {
      const bb = People.baby(style.baby);
      const x0 = babyRoom * RW;
      bb.position.set(x0 + 20, 0, 12);
      scene.add(bb);
      let gulp = 0, wander = new V3(x0 + 20, 0, 10);
      hazards.push((dt, a) => {
        // bebek yerdeki ve alçak sehpalardaki balığa uzanabilir; yüksek kaplara uzanamaz
        const reach = a.pos.y < 5 && a.pos.x > x0 && a.pos.x < x0 + RW;
        const target = reach ? new V3(a.pos.x, 0, a.pos.z) : wander;
        const d2 = target.clone().sub(bb.position); d2.y = 0;
        const dist = d2.length();
        let speed = 0;
        if (gulp > 0) gulp = Math.max(0, gulp - dt * 1.2);
        else if (dist > (reach ? 1.2 : 0.6)) {
          d2.normalize();
          bb.position.addScaledVector(d2, dt * (reach ? 2.2 : 1.0));
          bb.position.x = THREE.MathUtils.clamp(bb.position.x, x0 + 3, x0 + RW - 3);
          bb.position.z = THREE.MathUtils.clamp(bb.position.z, -RD / 2 + 3, RD / 2 - 3);
          bb.rotation.y = Math.atan2(d2.x, d2.z);
          speed = reach ? 1.4 : 0.6;
        } else if (!reach) wander = new V3(x0 + rr(5, 35), 0, rr(-12, 14));
        bb.userData.animate(dt, speed, gulp);
        if (st.state === 'play' && reach && dist < 2.4 && gulp <= 0) {
          gulp = 1;
          UI.toast('Ham! Bebek her şeyi ağzına atıyor!', 2.4);
          Sound.play('gulp');
          st.respawn();
        }
      });
    }
    st.updates.push((dt) => { for (const h of hazards) h(dt, st.actor); });

    // ---------- ipuçları ----------
    const H = (tpl, s = 7) => () => UI.hint(tpl, s);
    st.addZone(() => st.time > 0.8, H(`${rooms.map((t) => NAMES[t]).join(' → ')}: parlayan altın kâseye ulaş!`, 7));
    if (kidsRoom >= 0) st.addZone((p) => roomOf(p.x) === kidsRoom, H('Elif ile Can burada oynuyor. Yerde görürlerse seni başa, suyuna geri koyarlar!', 7));
    if (babyRoom >= 0) st.addZone((p) => roomOf(p.x) === babyRoom, H('Dikkat, bebek! Alçakta kalırsan emekleyip seni yakalar. Yüksek kaplardan git!', 8));

    st.cam.bounds = [0.5, 0.5, -RD / 2 + 0.5, X1 - 0.5, RH - 0.5, RD / 2 - 0.5];
    st.cam.dist = 5;
    st.title = `Memo'nun Evi ${n}: ${style.name}`;
    st.doneText = `Memo ${rooms.map((t) => NAMES[t]).join(', ')} boyunca yolunu buldu!`;
    st.route = route;
    return st;
  }

  return { create, PLAN, NAMES };
})();
