'use strict';

// Bilim insanının test sahili: macera bölümleri (parkurlar). Memo dev bir kumdan kalenin tepesindeki
// kum kovasında başlar; kumsal boyunca, ahşap dalgakıranlardaki kapılardan bölge bölge ilerler.
// Arkada gerçek bir deniz dalgalanır (bölgeler arasını dalgakıranlar keser). Kaplar kum kovaları,
// şişme havuzlar, dev deniz kabukları ve büfe bardaklarıdır. Rota, kaplar, yemler ve inciler
// Adventure'dan gelir; burada kıyının görünüşü, eşyalar, kaplar, süsler ve tehlikeler (martı,
// cankurtaran, yengeç, plaj topu) var.
const Sea = (() => {
  const GW = 40, GD = 36;                 // bölge genişliği ve derinliği
  const GATE = 4.2, WALL_H = 4.5;         // geçidin yarı genişliği, dalgakıranın yüksekliği
  const SZ0 = -GD / 2, SZ1 = -11;         // denizin arka (görünmez duvar) ve kıyı çizgisi
  const SY = -0.4, BED = -2.4;            // denizin su yüzeyi ve dibi

  // Bölümlerin bölge sırası (1–9)
  const PLAN = [
    ['kumsal', 'liman', 'kale'],
    ['bufe', 'fener', 'kumsal'],
    ['kale', 'gelgit', 'liman'],
    ['tersane', 'mendirek', 'bufe', 'kumsal'],
    ['fener', 'kale', 'gelgit'],
    ['liman', 'mendirek', 'tersane', 'bufe'],
    ['kumsal', 'gelgit', 'fener', 'kale'],
    ['mendirek', 'bufe', 'liman', 'gelgit'],
    ['kale', 'tersane', 'fener', 'mendirek', 'gelgit'],
  ];
  const NAMES = {
    kumsal: L('Kumsal', 'Sandy Beach'), liman: L('Balıkçı Limanı', 'Fishing Harbour'), kale: L('Kumdan Kaleler', 'Sandcastles'),
    bufe: L('Dondurma Büfesi', 'Ice Cream Kiosk'), fener: L('Deniz Feneri', 'Lighthouse'), gelgit: L('Gelgit Havuzları', 'Tide Pools'),
    tersane: L('Tekne Tamircisi', 'Boatyard'), mendirek: L('Dalgakıran', 'Breakwater'),
  };
  const ROCKY = new Set(['gelgit', 'mendirek']);

  // ---------- dokular ----------
  const cache = {};
  const once = (k, f) => cache[k] || (cache[k] = f());
  const signTex = (text) => once('sign' + text, () => Art.canvasTex(256, 80, (g, w, h) => {
    g.fillStyle = '#1e6fa8'; g.fillRect(0, 0, w, h);
    g.strokeStyle = '#ffffff'; g.lineWidth = 6; g.strokeRect(3, 3, w - 6, h - 6);
    g.fillStyle = '#ffffff'; g.font = 'bold 30px Trebuchet MS, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillText(text, w / 2, h / 2 + 2);
  }));
  // n şerit; across: şeritler dikey (tente), yoksa yatay (direk, kule)
  const stripeTex = (a, b, n = 4, across = false) => once(['stripe', a, b, n, across].join(), () => Art.canvasTex(128, 128, (g, w, h) => {
    for (let k = 0; k < n; k++) {
      g.fillStyle = k % 2 ? b : a;
      if (across) g.fillRect(k * w / n, 0, w / n + 1, h); else g.fillRect(0, k * h / n, w, h / n + 1);
    }
  }));
  const ballTex = () => once('ball', () => Art.canvasTex(256, 128, (g, w, h) => {
    const cols = ['#e53935', '#ffffff', '#1e88e5', '#ffffff', '#ffd23f', '#ffffff'];
    cols.forEach((col, k) => { g.fillStyle = col; g.fillRect(k * w / cols.length, 0, w / cols.length + 1, h); });
  }));

  // ---------- kumsal, deniz, gökyüzü ----------
  function setup(c) {
    const { B, W, st, scene, zones, mood, X1, rr, occupy } = c;
    scene.background = new THREE.Color(mood.bg);
    st.airFog = new THREE.Fog(mood.fog[0], mood.fog[1], mood.fog[2]);
    B.sky(mood.sky[0], mood.sky[1]);
    const sun = B.sun({ color: mood.sun[0], intensity: mood.sun[1], pos: mood.sunPos || [X1 / 2 - 40, 80, 50], area: Math.max(60, X1 / 2 + 20), hemi: mood.hemi });
    sun.target.position.set(X1 / 2, 0, 0);
    c.stone = Art.std(0xffffff, { map: Props.stoneTex(), rough: 0.9 });
    c.sea = { y: SY, z0: SZ0, z1: SZ1 };

    // kumsal, kıyıdaki eğim, deniz dibi ve ufka kadar deniz
    const snowy = mood.weather === 'snow';
    const sand = Art.std(snowy ? 0xf4f8fb : 0xf0d9a0, { map: Art.sandTex(), rough: 1 });
    B.add(new THREE.PlaneGeometry(X1 + 240, 140), sand, X1 / 2, -0.01, SZ1 + 70, { rx: -Math.PI / 2, cast: false });
    W.addBox(-120, -2, SZ1, X1 + 120, 0, 130);
    W.addBox(-120, BED - 1, -130, X1 + 120, BED, SZ1);
    B.add(new THREE.PlaneGeometry(X1 + 240, 0.01 - BED), sand, X1 / 2, BED / 2, SZ1, { ry: Math.PI, cast: false });
    B.add(new THREE.PlaneGeometry(X1 + 240, 220), Art.caustics(Art.std(0xffffff, { map: Art.sandTex(), rough: 0.95 }), { strength: 1.1, scale: 0.6 }), X1 / 2, BED, SZ1 - 110, { rx: -Math.PI / 2, cast: false });
    const surf = Art.rectWater(X1 + 400, 240, { deep: 0x0e6a9a, shallow: 0x3fc6d8, sky: 0xd8f2ff, opacity: 0.8, waveScale: mood.weather === 'rain' ? 2.2 : 1.6 });
    surf.position.set(X1 / 2, SY, SZ1 - 120);
    scene.add(surf);
    W.addWaterBox(-1, SZ0, X1 + 1, SZ1, BED, SY, { name: 'deniz' });
    occupy(-1, SZ0, X1 + 1, SZ1 + 1.5);   // denizin ve kıyının üstüne eşya konmasın
    // kıyıya vuran köpük
    const foam = B.add(new THREE.PlaneGeometry(X1 + 240, 0.9), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.7, depthWrite: false }), X1 / 2, SY + 0.03, SZ1 - 0.5, { rx: -Math.PI / 2, cast: false });
    st.updates.push(() => { const k = Math.sin(st.time * 0.9); foam.position.z = SZ1 - 0.9 + k * 0.5; foam.material.opacity = 0.45 + k * 0.25; });
    // uzakta adalar ve yelkenliler
    for (let k = 0; k < 3; k++) {
      const isle = B.add(new THREE.SphereGeometry(rr(18, 30), 20, 10), Art.std(snowy ? 0xe8eef4 : 0x5f9a50, { rough: 1 }), X1 * (k + 0.5) / 3 + rr(-20, 20), -6, -140 - rr(0, 40), { cast: false });
      isle.scale.y = 0.4;
    }
    for (let k = 0; k < Math.max(2, zones.length - 1); k++) {
      const boat = SeaStyle.sailboat(c, c.pick([0xffffff, 0xff7043, 0x4fc3f7]), 1.2);
      boat.position.set(rr(0, X1), SY, 0);
      RiverStyle.drift(c, boat, -45 - rr(0, 35), rr(0.3, 0.7));
    }
    // görünmez yüksek duvarlar: balık bölümden dışarı zıplayamasın
    W.addBox(-1, BED, SZ0 - 1, X1 + 1, 40, SZ0);
    W.addBox(-1, 0, GD / 2, X1 + 1, 40, GD / 2 + 1);
    W.addBox(X1, BED, SZ0, X1 + 1, 40, GD / 2);
    W.addBox(-1, BED, SZ0, 0, 40, GD / 2);
    // önde ip çit, iki uçta kayalık
    B.fence(0, GD / 2, X1, GD / 2, 3, 0xd8c8a8);
    for (const x of [0, X1]) c.rbox(x - 1.2, BED, SZ0 - 0.6, x + 1.2, WALL_H + 1.5, GD / 2, c.stone, false, 0.8);

    // bölgeler arası ahşap dalgakıran (denize de iner) ve kapı; bölge tabelası
    const groyne = c.wood(0x8a6a48);
    zones.forEach((type, i) => {
      const x0 = i * GW;
      if (i > 0) {
        c.rbox(x0 - 0.6, BED, SZ0 - 0.6, x0 + 0.6, WALL_H, -GATE, groyne, true, 0.1);
        c.rbox(x0 - 0.6, 0, GATE, x0 + 0.6, WALL_H, GD / 2, groyne, true, 0.1);
        for (const [za, zb] of [[SZ0, -GATE], [GATE, GD / 2]]) for (let z = za + 1; z < zb; z += 3) B.cyl(x0, z, 0.35, WALL_H - 0.5, WALL_H + 0.6, c.wood(0x5d4030), false, { seg: 8 });
        if (snowy) for (const [za, zb] of [[SZ0 - 0.6, -GATE], [GATE, GD / 2]]) c.rbox(x0 - 0.7, WALL_H - 0.15, za, x0 + 0.7, WALL_H + 0.3, zb, Art.std(0xffffff, { rough: 0.9 }), false, 0.2);
        const post = Art.std(0xffffff, { map: stripeTex('#ffffff', '#1e88e5'), rough: 0.5 });
        for (const s of [-1, 1]) B.cyl(x0, s * (GATE + 0.3), 0.3, 0, 8.5, post, false, { seg: 10 });
        B.box(x0 - 0.3, 8.2, -GATE - 0.8, x0 + 0.3, 8.8, GATE + 0.8, Art.std(0x1e88e5, { rough: 0.5 }), false);
        if (mood.night) GardenStyle.lantern(c, x0 + 1.6, GATE + 2, 6);
      }
      const sx = x0 + 2.2, sz = GATE + 2.2;
      B.cyl(sx, sz, 0.15, 0, 3.4, c.wood(0x8a6a48), false);
      B.add(new THREE.PlaneGeometry(3.6, 1.1), Art.std(0xffffff, { map: signTex(NAMES[type]), rough: 0.8 }), sx, 3.6, sz + 0.2, { cast: false });
      occupy(sx - 0.6, sz - 0.6, sx + 0.6, sz + 0.6);
    });

    // önde palmiyeler
    for (let x = -6; x < X1 + 20; x += 13) SeaStyle.palm(c, x + rr(-3, 3), GD / 2 + 6 + rr(0, 6), rr(0.9, 1.15));
    // hava: yağmur ya da kar
    if (mood.weather === 'rain') B.rain({ x0: -5, x1: X1 + 5, z0: -GD / 2, z1: GD / 2, y0: 0, y1: 32, n: 1800 });
    if (mood.weather === 'snow') B.rain({ x0: -5, x1: X1 + 5, z0: -GD / 2, z1: GD / 2, y0: 0, y1: 32, n: 1400, color: 0xffffff, opacity: 0.85, speed: 4, len: 0.22, sway: 0.6 });
  }

  // Yuvarlak kaya (taş dokulu, yassı).
  function rock(c, x, y, z, s, solid = true) {
    const m = c.B.add(new THREE.DodecahedronGeometry(s, 1), c.stone, x, y, z);
    m.scale.y = 0.7;
    if (solid) c.W.addCyl(x, z, s * 0.9, y - s * 0.7, y + s * 0.7);
    return m;
  }

  // Kabın altına, tepesi "top" yüksekliğinde olacak bir kıyı eşyası koyar.
  function furniture(c, x, z, half, top, theme) {
    const { B, W, scene, rbox, pick } = c;
    if (top < 0.3) return;
    const hw = Math.max(half, 1.8);
    Art.blob(scene, x, z, hw + 0.6);
    if (theme === 'kale') {
      // kumdan kale; tepesi kabın oturduğu düz yer
      SeaStyle.castle(c, x, z, hw + 0.3, top);
      return;
    }
    const wood = c.wood(pick([0x8a6a48, 0x9a7a52, 0x6b4a2f]));
    if (top < 3.6) {
      if (ROCKY.has(theme)) {
        rbox(x - hw, 0, z - hw, x + hw, top, z + hw, c.stone, true, Math.min(0.8, top * 0.3));
      } else {
        // boyalı balık kasası
        rbox(x - hw, 0, z - hw, x + hw, top, z + hw, c.wood(pick([0x1e88e5, 0x43a047, 0xe53935])), true, 0.08);
      }
    } else if (top < 6.5) {
      if (ROCKY.has(theme)) {
        rbox(x - hw - 0.3, 0, z - hw - 0.3, x + hw + 0.3, top * 0.5, z + hw + 0.3, c.stone, true, 0.8);
        rbox(x - hw, top * 0.5, z - hw, x + hw, top, z + hw, c.stone, true, 0.6);
      } else {
        // üst üste iki kasa
        rbox(x - hw - 0.2, 0, z - hw - 0.2, x + hw + 0.2, top * 0.5, z + hw + 0.2, c.wood(pick([0x1e88e5, 0x43a047])), true, 0.08);
        rbox(x - hw, top * 0.5, z - hw, x + hw, top, z + hw, c.wood(pick([0xe53935, 0xffb300])), true, 0.08);
      }
    } else if (top < 9.8) {
      // direkli ahşap platform, yanında merdiven
      for (const [dx, dz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) B.cyl(x + dx * (hw - 0.2), z + dz * (hw - 0.2), 0.22, 0, top, wood, false, { seg: 8 });
      rbox(x - hw - 0.2, top - 0.4, z - hw - 0.2, x + hw + 0.2, top, z + hw + 0.2, wood, true, 0.06);
      W.addBox(x - hw, 0, z - hw, x + hw, top - 0.4, z + hw);
      for (let y = 0.6; y < top - 0.4; y += 0.8) B.add(new THREE.BoxGeometry(0.1, 0.1, 1.0), wood, x + hw + 0.3, y, z, { cast: false });
    } else {
      // kırmızı-beyaz cankurtaran kulesi
      const post = Art.std(0xffffff, { map: stripeTex('#ffffff', '#e53935'), rough: 0.5 });
      for (const [dx, dz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) B.cyl(x + dx * hw, z + dz * hw, 0.28, 0, top, post, false, { seg: 10 });
      for (let y = 2; y < top - 1; y += 3) for (const s of [-1, 1]) {
        const br = B.add(new THREE.BoxGeometry(0.15, 0.15, hw * 2.8), wood, x + s * hw, y + 1, z, { cast: false });
        br.rotation.x = 0.8 * s;
      }
      rbox(x - hw - 0.3, top - 0.4, z - hw - 0.3, x + hw + 0.3, top, z + hw + 0.3, Art.std(0xe53935, { rough: 0.5 }), true, 0.06);
      W.addBox(x - hw, 0, z - hw, x + hw, top - 0.4, z + hw);
    }
  }

  function containerOpts(c, theme, floor) {
    const { rr } = c;
    const opts = [
      { t: 'kova', r: rr(1.5, 1.9), h: rr(1.8, 2.4) },
      { t: 'havuz', r: rr(1.8, 2.2), h: rr(1.7, 2.1) },
    ];
    if (theme === 'kumsal' || theme === 'kale') opts.push({ t: 'kova', r: rr(1.5, 1.9), h: rr(1.8, 2.4) });
    if (theme === 'gelgit' || theme === 'mendirek') opts.push({ t: 'kabuk', r: rr(1.7, 2.1), h: rr(1.6, 2.0) });
    if (theme === 'bufe') opts.push({ t: 'bardak', r: rr(1.4, 1.8), h: rr(2.2, 2.8) });
    if (theme === 'liman' || theme === 'tersane' || theme === 'fener') opts.push({ t: 'leğen', r: rr(1.8, 2.2), h: rr(1.3, 1.7) });
    if (floor) opts.push({ t: 'havuz', r: rr(1.9, 2.2), h: rr(1.7, 2.1) }, { t: 'birikinti', r: rr(1.7, 2.1), h: 0.55 });
    return opts;
  }

  // Kova kulpu: yarım halka, kovanın -x yanına yatmış (y = 0 kovanın ağzı; ry: π/2 ile konur).
  const handle = (r, t) => new THREE.TorusGeometry(r, t, 6, 28, Math.PI).rotateX(-1.2);

  // Sahile özgü kaplar; ötekileri Adventure'un genel kapları yapar.
  function buildContainer(c, node, name) {
    const { B, scene, pick } = c;
    const { x, z, base, spec } = node;
    const bowl = (o) => B.bowl({ x, z, y: base, r: spec.r, h: spec.h, level: spec.lv, name, ...o });
    let w = null;
    if (spec.t === 'kova') {
      // plastik kum kovası, kulplu
      const col = pick([0xe53935, 0x1e88e5, 0xffd23f, 0x43a047, 0xff4f9a]);
      w = bowl({ mat: Art.std(col, { rough: 0.35 }), flare: 0.15, wall: 0.18 });
      B.add(handle(spec.r * 1.12, 0.07), Art.std(col, { rough: 0.35 }), x, base + spec.h, z, { ry: Math.PI / 2, cast: false });
    } else if (spec.t === 'havuz') {
      // şişme havuz: üst üste renkli şişme halkalar
      const cols = pick([[0x4fc3f7, 0xffffff], [0xff8a65, 0xffd54f], [0x81c784, 0xffffff]]);
      w = bowl({ mat: Art.std(cols[0], { rough: 0.4 }), flare: 0, wall: 0.3, rim: false });
      const tube = spec.h / 4;
      for (let k = 0; k < 2; k++) B.add(new THREE.TorusGeometry(spec.r + tube * 0.6, tube, 10, 32), Art.std(cols[k], { rough: 0.3 }), x, base + tube + k * tube * 2, z, { rx: Math.PI / 2, cast: false });
    } else if (spec.t === 'kabuk') {
      // dev deniz kabuğu: açık, arkasında kapağı
      const shell = Art.std(0xf8c8c0, { rough: 0.35, metal: 0.1 });
      w = bowl({ mat: shell, flare: 0.4, wall: 0.2 });
      const lid = B.add(new THREE.SphereGeometry(spec.r * 1.25, 18, 8, 0, Math.PI * 2, 0, Math.PI / 2), Art.std(0xf8c8c0, { rough: 0.35, side: THREE.DoubleSide }), x, base + spec.h, z - spec.r * 1.1, { rx: -1.9, cast: false });
      lid.scale.y = 0.35;
    } else if (spec.t === 'bardak') {
      // büfenin dev bardağı, pipetli
      w = bowl({ mat: Art.std(pick([0xff8fb8, 0x80deea, 0xfff59d]), { rough: 0.3 }), flare: 0.25, wall: 0.15 });
      B.add(new THREE.CylinderGeometry(0.12, 0.12, spec.h + 2.4, 8), Art.std(0xe53935), x + spec.r * 0.6, base + spec.h + 0.6, z - spec.r * 0.3, { rz: -0.35, cast: false });
    }
    if (w && base < 0.3) Art.blob(scene, x, z, spec.r + 0.5);
    return w;
  }

  // Başlangıç: dev kumdan kalenin tepesinde, deniz suyuyla dolu kum kovası; Memo içinde.
  function start(c) {
    const { B, zones, occupy, pick } = c;
    const x = 7, z = -1, y = 4, r = 2.8, h = 2.6;
    SeaStyle.castle(c, x, z, 4, y);
    const col = pick([0xe53935, 0x1e88e5, 0xffd23f]);
    const w = B.bowl({ x, z, y, r, h, level: 2.2, mat: Art.std(col, { rough: 0.35 }), name: 'kum kovası', flare: 0.15, wall: 0.25 });
    B.add(handle(r * 1.15, 0.1), Art.std(col, { rough: 0.35 }), x, y + h, z, { ry: Math.PI / 2, cast: false });
    // kalenin yanında kürek
    B.add(new THREE.CylinderGeometry(0.1, 0.1, 3, 6), Art.std(0xffd23f), x + 5.2, 1.4, z + 2, { rz: 0.3 });
    B.add(new THREE.BoxGeometry(1, 0.1, 1.2), Art.std(0xffd23f), x + 5.6, 0.3, z + 2, { rz: 0.3 });
    occupy(x - 5.5, z - 5.5, x + 6.5, z + 5.5);
    return { x, z, surface: w.y1, rim: y + h, r: 3.5, water: w, theme: zones[0], fish: new V3(x, w.y1 - 0.6, z), yaw: Math.PI / 2 };
  }

  // ---------- süsler ----------
  // Denizyıldızı: beş kollu, kumda yatar.
  function starfish(c, x, y, z, col) {
    const mat = Art.std(col, { rough: 0.6 });
    for (let k = 0; k < 5; k++) c.B.add(new THREE.ConeGeometry(0.17, 0.6, 5).rotateX(Math.PI / 2).translate(0, 0, 0.3).scale(1, 0.4, 1).rotateY(k * 1.2566), mat, x, y + 0.05, z, { cast: false });
    c.B.add(new THREE.SphereGeometry(0.2, 10, 6).scale(1, 0.4, 1), mat, x, y + 0.05, z, { cast: false });
  }

  // Denizde sallanan kayık.
  function rowboat(c, x, z, col) {
    const { B, scene, st } = c;
    const boat = new THREE.Group();
    boat.position.set(x, SY, z);
    scene.add(boat);
    B.add(new THREE.CylinderGeometry(1.2, 0.8, 4.4, 14, 1, true, 0, Math.PI), Art.std(col, { rough: 0.5, side: THREE.DoubleSide }), 0, 0.9, 0, { parent: boat, rz: -Math.PI / 2 });
    B.add(new THREE.BoxGeometry(0.5, 0.1, 1.9), c.wood(0x9a7a52), 0, 0.6, 0, { parent: boat, cast: false });
    const ph = x * 0.3;
    st.updates.push(() => { boat.rotation.z = Math.sin(st.time * 1.2 + ph) * 0.06; boat.position.y = SY + Math.sin(st.time * 1.5 + ph) * 0.08; });
    return boat;
  }

  function decorate(c) {
    const { B, scene, st, zones, rr, pick, spot, W, mood } = c;
    zones.forEach((type, i) => {
      const s = (w, d) => spot(i, w, d);
      const x0 = i * GW;
      if (type === 'kumsal') {
        // şemsiyeler, deniz kabukları
        for (let k = 0; k < 2; k++) { const p = s(5, 4); if (p) RiverStyle.parasol(c, p.x, p.z); }
        for (let k = 0; k < 6; k++) starfish(c, x0 + rr(3, 37), 0, rr(SZ1 + 2, SZ1 + 6), pick([0xff7043, 0xffb74d, 0xe57373]));
      } else if (type === 'liman') {
        // denize uzanan beton iskele, babalar, bağlı kayıklar
        const px = x0 + rr(12, 28);
        B.box(px - 2.2, 0.2, SZ0 + 1, px + 2.2, 0.6, SZ1 + 0.5, Art.std(0xb0aaa0, { rough: 0.9 }), false);
        W.addBox(px - 2.2, 0.2, SZ0 + 1, px + 2.2, 0.6, SZ1 + 0.5);
        B.box(px - 2.2, BED, SZ0 + 1, px + 2.2, 0.2, SZ0 + 2, Art.std(0x8a857c, { rough: 1 }), true);
        for (const z of [SZ1 - 1.5, SZ0 + 2.5]) for (const sx of [-1, 1]) B.cyl(px + sx * 1.7, z, 0.25, 0.6, 1.2, Art.std(0x37474f, { metal: 0.6, rough: 0.4 }), false, { seg: 10 });
        rowboat(c, px + 5, SZ1 - 3.5, pick([0xc62828, 0x1e88e5]));
        rowboat(c, px - 5.5, SZ0 + 3.5, pick([0x2e7d32, 0xffb300]));
        const q = s(3, 3);
        if (q) for (let k = 0; k < 3; k++) c.rbox(q.x - 1, k * 0.7, q.z - 0.7, q.x + 1, k * 0.7 + 0.65, q.z + 0.7, c.wood(pick([0x1e88e5, 0x43a047])), k === 0, 0.05);
      } else if (type === 'fener') {
        // denizdeki kayalığın üstünde kırmızı-beyaz deniz feneri; dönen ışık
        const lx = x0 + rr(14, 26), lz = SZ0 + 2.4;
        rock(c, lx, SY, lz, 2.6);
        const tower = Art.std(0xffffff, { map: stripeTex('#ffffff', '#d32f2f', 8), rough: 0.5 });
        B.add(new THREE.CylinderGeometry(1.5, 2.1, 16, 20), tower, lx, 9, lz);
        W.addCyl(lx, lz, 2.1, BED, 17);
        B.add(new THREE.CylinderGeometry(1.4, 1.4, 1.8, 16), Art.std(0xfff6c0, { emissive: 0xffe28a, ei: mood.night ? 2 : 0.6 }), lx, 17.9, lz);
        B.add(new THREE.ConeGeometry(1.9, 1.6, 16), Art.std(0xd32f2f, { rough: 0.5 }), lx, 19.6, lz);
        const beam = new THREE.Group();
        beam.position.set(lx, 17.9, lz);
        scene.add(beam);
        const bm = B.add(new THREE.ConeGeometry(2.2, 22, 16, 1, true), new THREE.MeshBasicMaterial({ color: 0xfff2b0, transparent: true, opacity: mood.night ? 0.22 : 0.07, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending }), 0, 0, 11, { parent: beam, rx: -Math.PI / 2, cast: false });
        void bm;
        st.updates.push((dt) => { beam.rotation.y += dt * 0.8; });
      } else if (type === 'gelgit') {
        // kıyıda ve sığda kayalar, denizyıldızları, küçük gölcükler
        for (let k = 0; k < 5; k++) rock(c, x0 + rr(3, 37), SY + 0.1, rr(SZ0 + 1.5, SZ1 - 1.5), rr(0.8, 1.5));
        for (let k = 0; k < 3; k++) {
          const p = s(3, 3);
          if (!p) continue;
          B.add(new THREE.CircleGeometry(1.2, 18), Art.std(0x3fb6c8, { rough: 0.1, metal: 0.2 }), p.x, 0.03, p.z, { rx: -Math.PI / 2, cast: false });
          for (let j = 0; j < 4; j++) rock(c, p.x + Math.cos(j * 1.6) * 1.5, 0.2, p.z + Math.sin(j * 1.6) * 1.5, 0.45, false);
          starfish(c, p.x + 0.3, 0.04, p.z, pick([0xff7043, 0xab47bc]));
        }
      } else if (type === 'kale') {
        // küçük kumdan kaleler, kova ve kürek
        for (let k = 0; k < 3; k++) { const p = s(3, 3); if (p) SeaStyle.castle(c, p.x, p.z, rr(0.8, 1.2), rr(1, 1.6), false); }
        const q = s(2, 2);
        if (q) {
          B.add(new THREE.CylinderGeometry(0.5, 0.4, 0.8, 14), Art.std(pick([0xe53935, 0x1e88e5]), { rough: 0.35 }), q.x, 0.4, q.z);
          B.add(new THREE.BoxGeometry(0.15, 0.1, 1.6), Art.std(0xffd23f), q.x + 0.8, 0.06, q.z, { ry: 0.6, cast: false });
        }
      } else if (type === 'bufe') {
        // çizgili tenteli dondurma büfesi, çatısında dev külah
        const p = s(6, 4);
        if (p) {
          B.box(p.x - 2.6, 0, p.z - 1.6, p.x + 2.6, 3.4, p.z + 1.6, Art.std(0xfff3e0, { rough: 0.7 }));
          B.box(p.x - 2.3, 1.2, p.z + 1.6, p.x + 2.3, 2.8, p.z + 1.62, Art.std(0x5d4037), false);
          B.add(new THREE.BoxGeometry(5.6, 0.15, 2), Art.std(0xffffff, { map: stripeTex('#ff4f9a', '#ffffff', 10, true), rough: 0.6 }), p.x, 3.5, p.z + 2.3, { rx: 0.35 });
          B.add(new THREE.ConeGeometry(0.7, 2, 14), Art.std(0xd9a066, { rough: 0.8 }), p.x, 4.4, p.z, { rx: Math.PI });
          for (const [dy, col] of [[0, 0xff8fb8], [0.7, 0xfff3c0]]) B.add(new THREE.SphereGeometry(0.75, 14, 10), Art.std(col, { rough: 0.6 }), p.x, 5.6 + dy, p.z);
        }
        const q = s(3, 3);
        if (q) RiverStyle.parasol(c, q.x, q.z);
      } else if (type === 'mendirek') {
        // kıyı boyunca iri kayalar, denize uzanan kayalık ve ucunda yeşil işaret feneri
        for (let k = 0; k < 7; k++) rock(c, x0 + 3 + k * 5.5 + rr(-1, 1), SY + 0.3, SZ1 - 1.4, rr(1.4, 1.8));
        const bx = x0 + rr(12, 28);
        for (let z = SZ1 - 2.5; z > SZ0 + 1; z -= 2.4) rock(c, bx + rr(-0.4, 0.4), SY + 0.5, z, rr(1.7, 2.0));
        B.cyl(bx, SZ0 + 2, 0.5, 0.6, 4.5, Art.std(0x43a047, { rough: 0.5 }), false, { seg: 12 });
        B.add(new THREE.SphereGeometry(0.45, 12, 10), Art.std(0xa5ffb0, { emissive: 0x4cff6a, ei: mood.night ? 2 : 0.8 }), bx, 4.9, SZ0 + 2, { cast: false });
      } else if (type === 'tersane') {
        // sehpaların üstünde ters çevrilmiş tekne, boya kutuları
        const p = s(7, 3.5);
        if (p) {
          const hull = B.add(new THREE.CylinderGeometry(1.5, 1.0, 6, 16, 1, true, 0, Math.PI), Art.std(pick([0x1e88e5, 0xe53935, 0x2e7d32]), { rough: 0.45, side: THREE.DoubleSide }), p.x, 1.9, p.z, { rz: Math.PI / 2 });
          void hull;
          for (const dx of [-2, 2]) B.box(p.x + dx - 0.2, 0, p.z - 1.3, p.x + dx + 0.2, 1.4, p.z + 1.3, c.wood(0x6b4a2f), false);
          W.addBox(p.x - 3, 0, p.z - 1.5, p.x + 3, 2.4, p.z + 1.5);
          for (let k = 0; k < 3; k++) B.cyl(p.x - 1 + k * 0.9, p.z + 2.6, 0.3, 0, 0.6, Art.std(pick([0xffffff, 0xffd23f, 0x1e88e5]), { metal: 0.4, rough: 0.4 }), false, { seg: 12 });
        }
      }
      // her bölgede kıyıda birkaç deniz kabuğu ya da kaya
      for (let k = 0; k < 2; k++) {
        const q = s(2, 2);
        if (!q) continue;
        if (ROCKY.has(type)) rock(c, q.x, 0.4, q.z, rr(0.8, 1.2));
        else starfish(c, q.x, 0, q.z, pick([0xff7043, 0xffb74d, 0xf06292]));
      }
      SeaStyle.themeDecor(c, i);
    });
  }

  // Yengeç: kırmızı yassı gövde, sapların ucunda gözler, iki kıskaç, altı bacak.
  function crabModel(hat) {
    const g = new THREE.Group();
    const shell = Art.std(0xe8553a, { rough: 0.5 });
    const add = (geo, mat, x, y, z, parent = g) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.castShadow = true; parent.add(m); return m; };
    add(new THREE.SphereGeometry(1.3, 18, 12), shell, 0, 1.1, 0).scale.set(1.3, 0.55, 1);
    for (const s of [-1, 1]) {
      add(new THREE.CylinderGeometry(0.07, 0.07, 0.7, 6), shell, s * 0.4, 1.75, 0.8);
      add(new THREE.SphereGeometry(0.2, 10, 8), Art.std(0xffffff), s * 0.4, 2.15, 0.8);
      add(new THREE.SphereGeometry(0.1, 8, 6), Art.std(0x111111), s * 0.4, 2.18, 0.97);
    }
    add(new THREE.BoxGeometry(0.5, 0.06, 0.06), Art.std(0x5a1a10), 0, 1.25, 1.28);
    if (hat) { const h = Fish.makeHat(hat); h.scale.setScalar(5); h.position.set(0, 1.5, -0.5); g.add(h); }
    const claws = [], pincers = [];
    for (const s of [-1, 1]) {
      const arm = new THREE.Group();
      arm.position.set(s * 1.4, 1.1, 0.7);
      g.add(arm);
      add(new THREE.CylinderGeometry(0.15, 0.15, 0.9, 8), shell, 0, 0, 0.4, arm).rotation.x = Math.PI / 2;
      add(new THREE.SphereGeometry(0.6, 12, 10), shell, 0, 0.1, 1.1, arm).scale.set(0.8, 0.7, 1.1);
      const pin = new THREE.Group();
      pin.position.set(0, 0.05, 1.6);
      arm.add(pin);
      add(new THREE.ConeGeometry(0.25, 1.0, 8), shell, 0, 0.16, 0.4, pin).rotation.x = Math.PI / 2;
      const low = new THREE.Group();
      pin.add(low);
      add(new THREE.ConeGeometry(0.2, 0.85, 8), shell, 0, -0.16, 0.36, low).rotation.x = Math.PI / 2;
      claws.push(arm); pincers.push(low);
    }
    const legs = [];
    for (const s of [-1, 1]) for (let k = 0; k < 3; k++) {
      const l = new THREE.Group();
      l.position.set(s * 1.3, 1.0, 0.4 - k * 0.5);
      g.add(l);
      const m = add(new THREE.CylinderGeometry(0.08, 0.06, 1.4, 6), shell, s * 0.5, -0.45, 0, l);
      m.rotation.z = s * 0.9;
      legs.push(l);
    }
    let ph = 0, t = 0;
    // speed: yürüme hızı, chomp: 0…1 kıskaçlar havada
    g.userData.animate = (dt, speed, chomp) => {
      t += dt; ph += dt * (3 + speed * 8);
      legs.forEach((l, k) => { l.rotation.x = Math.sin(ph + k * 1.3) * 0.5 * Math.min(1, speed + 0.1); });
      const snap = Math.abs(Math.sin(t * (chomp > 0 ? 14 : speed > 0.5 ? 8 : 2)));
      pincers.forEach((p) => { p.rotation.x = snap * 0.5; });
      claws.forEach((cl, k) => { cl.rotation.x = -chomp * 0.9 - (speed > 0.5 ? 0.25 : 0); cl.rotation.z = (k ? -1 : 1) * chomp * 0.3; });
    };
    return g;
  }

  // Plaj topu: renkli dilimli top, giderken yuvarlanır.
  function ballModel(B) {
    const g = new THREE.Group();
    const ball = B.add(new THREE.SphereGeometry(1.3, 24, 16), Art.std(0xffffff, { map: ballTex(), rough: 0.35 }), 0, 1.3, 0, { parent: g });
    g.userData.spin = (dt) => { ball.rotation.x += dt * 3 / 1.3; };
    return g;
  }

  // ---------- tehlikeler ----------
  const GULL = ['kumsal', 'liman', 'mendirek'], GUARD = ['kale', 'bufe', 'kumsal'], BALL = ['kumsal', 'kale', 'bufe'];

  function hazards(c) {
    const { B, n, zones, style, rr, zoneOf } = c;
    const firstOf = (type) => zones.indexOf(type);
    const list = [];
    // martı: kumsalda, limanda ya da dalgakıranda, denizdeki bir kazığın üstünde bekler
    const gullZone = GULL.map(firstOf).find((i) => i >= 0);
    if (gullZone !== undefined) {
      const gx = gullZone * GW + 20;
      B.cyl(gx, SZ1 - 1.5, 0.25, BED, 2.2, c.wood(0x5d4030), true, { seg: 8 });
      list.push(Adventure.hazard.crow(c, new V3(gx, 3.2, SZ1 - 1.5),
        (a) => a.state === 'land' && zoneOf(a.pos.x) === gullZone,
        { bird: Level9.gull(), toast: L('Martı: Hop! Az kalsın kapıyordum!', 'Seagull: Whoops! I nearly snatched you!') }));
    }
    // cankurtaran: kumdan kalelerde, büfede ya da kumsalda dolaşır
    const guardZone = GUARD.map(firstOf).find((i) => i >= 0);
    if (guardZone !== undefined) {
      list.push(...People.walkers(c, () => new V3(guardZone * GW + rr(6, 34), 0, rr(5, 14)), [{
        name: L('Cankurtaran', 'Lifeguard'), shirt: 0xe53935, pants: 0xffd23f, hair: 0x5d4037, shoes: 0xffffff,
        outfit: style.guard, scale: 1.3,
        say: L('Cankurtaran: Düüüt! Balıklar kumda değil, suda yüzer. Haydi başa!', 'Lifeguard: Tweeet! Fish swim in water, not on sand. Back to the start!'),
      }]));
    }
    // yengeç: gelgit havuzlarında alçaktaki balığa koşar
    const crabZone = firstOf('gelgit');
    if (crabZone >= 0) {
      list.push(Adventure.hazard.chaser(c, crabModel(style.crab), {
        x0: crabZone * GW, reachY: 4.5, run: 3.6, walk: 1.2, animRun: 2.0, animWalk: 0.7,
        toast: L('Yengeç: Çat çat! Bu kayalar benim! Haydi başa!', 'Crab: Snip snap! These rocks are mine! Back to the start!'), sound: 'gulp',
      }));
    }
    // plaj topu: kumsalda, kalelerde ya da büfede yuvarlanır
    const ballZone = BALL.map(firstOf).find((i) => i >= 0);
    if (ballZone !== undefined && n >= 2) {
      const x0 = ballZone * GW;
      const path = [[x0 + 6, 14.5], [x0 + 34, 14.5], [x0 + 34, -7], [x0 + 6, -7]];
      list.push(Adventure.hazard.rover(c, ballModel(B), path, { speed: 4, toast: L('Hoppa! Plaj topu seni yuvarladı!', 'Boing! The beach ball rolled you away!') }));
    }
    return list;
  }

  function hints(c) {
    const { st, zones, zoneOf, hint, n } = c;
    const at = (type) => zones.indexOf(type);
    const gullZone = GULL.map(at).find((i) => i >= 0);
    if (gullZone !== undefined) st.addZone((p) => zoneOf(p.x) === gullZone, hint(L('Denizdeki kazıkta bir martı bekliyor. Kumda uzun kalırsan dalar!',
      'A seagull waits on a post in the sea. Stay on the sand too long and it swoops!'), 7));
    const guardZone = GUARD.map(at).find((i) => i >= 0);
    if (guardZone !== undefined) st.addZone((p) => zoneOf(p.x) === guardZone, hint(L('Cankurtaran burada dolaşıyor. Kumda görürse seni başa geri koyar!',
      'The lifeguard walks around here. Get spotted on the sand and it\'s back to the start!'), 7));
    if (at('gelgit') >= 0) st.addZone((p) => zoneOf(p.x) === at('gelgit'), hint(L('Kayalarda bir yengeç var! Alçakta kalırsan koşup gelir. Yüksek kaplardan git!',
      'There is a crab on the rocks! Stay low and it comes running. Take the high containers!'), 8));
    const ballZone = BALL.map(at).find((i) => i >= 0);
    if (ballZone !== undefined && n >= 2) st.addZone((p) => zoneOf(p.x) === ballZone, hint(L('Kocaman bir plaj topu kumda yuvarlanıyor. Yere inersen dikkat!',
      'A huge beach ball is rolling on the sand. Careful if you land!'), 6));
  }

  const DEF = {
    key: 'd', PLAN, NAMES,
    styles: SeaStyle.STYLES, mood: RiverStyle.mood,
    music: () => 'sea',
    seed: (n) => 49979687 * n + 13,
    ZW: GW, ZD: GD, ZMAX: 10, EXIT_S: 8.2,
    high: { gelgit: 7.0 },                // yengecin kayalarında kaplar bu yükseklikten aşağı inmez
    setup, furniture, containerOpts, buildContainer, start, decorate, hazards, hints,
    camBounds: (c) => [0.5, BED + 0.5, SZ0 + 0.5, c.X1 - 0.5, 40, GD / 2 - 0.5],
    title: (c) => L(`Test Sahili ${c.n}: ${c.style.name}`, `Test Beach ${c.n}: ${c.style.name}`),
    doneText: (c) => L(`Memo sahil boyunca yüzdü: ${c.zones.map((t) => NAMES[t]).join(', ')}!`,
      `Memo swam along the beach: ${c.zones.map((t) => NAMES[t]).join(', ')}!`),
  };

  const create = (ctx, n) => Adventure.create(ctx, n, DEF);
  return { create, PLAN, NAMES };
})();
