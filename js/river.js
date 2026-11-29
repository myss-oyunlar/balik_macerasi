'use strict';

// Bilim insanının test nehri: macera bölümleri (parkurlar). Memo sehpaların üstündeki, yağmur suyuyla
// dolmuş bir sandalda başlar; nehir kıyısında, taş duvarlardaki ahşap kapılardan bölge bölge ilerler.
// Arkada gerçek bir nehir akar (bölgeler arasını taş duvarlar keser). Kaplar fıçılar, içi oyuk
// kütükler, kovalar ve kamp tencereleridir. Rota, kaplar, yemler ve inciler Adventure'dan gelir;
// burada kıyının görünüşü, eşyalar, kaplar, süsler ve tehlikeler (balıkçıl, balıkçı, kunduz,
// ördek ailesi) var.
const River = (() => {
  const GW = 40, GD = 36;                 // bölge genişliği ve derinliği
  const GATE = 4.2, WALL_H = 5;           // geçidin yarı genişliği, taş duvarın yüksekliği
  const RZ0 = -GD / 2, RZ1 = -11;         // nehrin arka (görünmez duvar) ve ön kıyısı
  const RY = -0.4, BED = -2.2;            // nehrin su yüzeyi ve yatağı

  // Bölümlerin bölge sırası (1–9)
  const PLAN = [
    ['sazlik', 'iskele', 'degirmen'],
    ['kamp', 'balikci', 'kopru'],
    ['iskele', 'kunduz', 'sazlik'],
    ['degirmen', 'kayalik', 'kamp', 'balikci'],
    ['kopru', 'sazlik', 'kunduz'],
    ['balikci', 'kayalik', 'iskele', 'degirmen'],
    ['kamp', 'kunduz', 'kopru', 'sazlik'],
    ['kayalik', 'iskele', 'balikci', 'kunduz'],
    ['sazlik', 'degirmen', 'kamp', 'kayalik', 'kunduz'],
  ];
  const NAMES = {
    sazlik: L('Sazlık', 'Reed Bed'), iskele: L('İskele', 'The Jetty'), degirmen: L('Su Değirmeni', 'Water Mill'),
    kamp: L('Kamp Yeri', 'Campsite'), kopru: L('Taş Köprü', 'Stone Bridge'), balikci: L('Balıkçı Köşesi', 'Fishing Spot'),
    kunduz: L('Kunduz Barajı', 'Beaver Dam'), kayalik: L('Kayalık Akıntı', 'Rocky Rapids'),
  };
  const ROCKY = new Set(['kayalik', 'kopru']);

  // ---------- dokular ----------
  const cache = {};
  const once = (k, f) => cache[k] || (cache[k] = f());
  const barkTex = () => once('bark', () => Art.canvasTex(128, 256, (g, w, h) => {
    g.fillStyle = '#6b4a2f'; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 40; i++) { g.strokeStyle = `rgba(30,18,8,${0.3 + Math.random() * 0.4})`; g.lineWidth = 2 + Math.random() * 3; const x = Math.random() * w; g.beginPath(); g.moveTo(x, 0); g.bezierCurveTo(x + 8, h * 0.3, x - 8, h * 0.6, x + 4, h); g.stroke(); }
  }, { repeat: [3, 1] }));
  const signTex = (text) => once('sign' + text, () => Art.canvasTex(256, 80, (g, w, h) => {
    g.fillStyle = '#8a5a32'; g.fillRect(0, 0, w, h);
    g.strokeStyle = '#5a3a1e'; g.lineWidth = 6; g.strokeRect(3, 3, w - 6, h - 6);
    g.fillStyle = '#fff6dc'; g.font = 'bold 30px Trebuchet MS, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillText(text, w / 2, h / 2 + 2);
  }));

  // ---------- kıyı, nehir, gökyüzü ----------
  function setup(c) {
    const { B, W, st, scene, zones, mood, X1, rr, occupy } = c;
    scene.background = new THREE.Color(mood.bg);
    st.airFog = new THREE.Fog(mood.fog[0], mood.fog[1], mood.fog[2]);
    B.sky(mood.sky[0], mood.sky[1]);
    const sun = B.sun({ color: mood.sun[0], intensity: mood.sun[1], pos: mood.sunPos || [X1 / 2 - 40, 80, 50], area: Math.max(60, X1 / 2 + 20), hemi: mood.hemi });
    sun.target.position.set(X1 / 2, 0, 0);
    c.stone = Art.std(0xffffff, { map: Props.stoneTex(), rough: 0.9 });
    c.bark = Art.std(0xffffff, { map: barkTex(), rough: 0.95 });
    c.river = { y: RY, z0: RZ0, z1: RZ1 };

    // çimen, kumlu kıyı, nehir yatağı ve geniş nehir
    const snowy = mood.weather === 'snow';
    B.add(new THREE.PlaneGeometry(X1 + 240, 140), Art.std(mood.grass, { map: Props.grassTex(), rough: 0.95 }), X1 / 2, -0.01, RZ1 + 70, { rx: -Math.PI / 2, cast: false });
    B.add(new THREE.PlaneGeometry(X1 + 240, 3.2), Art.std(snowy ? 0xf4f8fb : 0xffffff, { map: Art.sandTex(), rough: 1 }), X1 / 2, 0.01, RZ1 + 1.6, { rx: -Math.PI / 2, cast: false });
    W.addBox(-120, -2, RZ1, X1 + 120, 0, 130);
    W.addBox(-120, BED - 1, -130, X1 + 120, BED, RZ1);
    B.add(new THREE.PlaneGeometry(X1 + 240, 0.01 - BED), Art.std(0x8a7a5a, { rough: 1 }), X1 / 2, BED / 2, RZ1, { ry: Math.PI, cast: false });
    B.add(new THREE.PlaneGeometry(X1 + 240, 60), Art.caustics(Art.std(0xffffff, { map: Art.sandTex(), rough: 0.95 }), { strength: 1.1, scale: 0.6 }), X1 / 2, BED, RZ1 - 30, { rx: -Math.PI / 2, cast: false });
    const surf = Art.rectWater(X1 + 240, 32, { deep: 0x1e7a8f, shallow: 0x5ccfd8, sky: 0xd8f2ff, opacity: 0.75, waveScale: 1.2 });
    surf.position.set(X1 / 2, RY, RZ1 - 16);
    scene.add(surf);
    W.addWaterBox(-1, RZ0, X1 + 1, RZ1, BED, RY, { name: 'nehir' });
    occupy(-1, RZ0, X1 + 1, RZ1 + 1.5);   // nehrin ve kıyının üstüne eşya konmasın
    // karşı kıyı: çimen, ağaçlar, uzakta tepeler
    B.add(new THREE.PlaneGeometry(X1 + 240, 80), Art.std(mood.grass, { map: Props.grassTex(), rough: 0.95 }), X1 / 2, 0.4, RZ1 - 72, { rx: -Math.PI / 2, cast: false });
    for (let x = -20; x < X1 + 30; x += 10) B.tree(x + rr(-3, 3), RZ1 - 36 - rr(0, 10), rr(0.9, 1.4), 0.4);
    for (let k = 0; k < 6; k++) {
      const hill = B.add(new THREE.SphereGeometry(rr(30, 50), 20, 10), Art.std(snowy ? 0xe8eef4 : 0x6a9a5a, { rough: 1 }), X1 * k / 5 + rr(-20, 20), -10, -120 - rr(0, 30), { cast: false });
      hill.scale.y = 0.5;
    }
    // görünmez yüksek duvarlar: balık bölümden dışarı zıplayamasın
    W.addBox(-1, BED, RZ0 - 1, X1 + 1, 40, RZ0);
    W.addBox(-1, 0, GD / 2, X1 + 1, 40, GD / 2 + 1);
    W.addBox(X1, BED, RZ0, X1 + 1, 40, GD / 2);
    W.addBox(-1, BED, RZ0, 0, 40, GD / 2);
    // önde tahta çit, iki uçta taş duvar
    B.fence(0, GD / 2, X1, GD / 2, 3, 0x9a7a52);
    for (const x of [0, X1]) c.rbox(x - 0.8, BED, RZ0 - 0.6, x + 0.8, WALL_H, GD / 2, c.stone, false, 0.4);

    // bölgeler arası taş duvar (nehre de iner) ve ahşap kapı; bölge tabelası
    zones.forEach((type, i) => {
      const x0 = i * GW;
      if (i > 0) {
        c.rbox(x0 - 0.8, BED, RZ0 - 0.6, x0 + 0.8, WALL_H, -GATE, c.stone, true, 0.4);
        c.rbox(x0 - 0.8, 0, GATE, x0 + 0.8, WALL_H, GD / 2, c.stone, true, 0.4);
        if (snowy) for (const [za, zb] of [[RZ0 - 0.6, -GATE], [GATE, GD / 2]]) c.rbox(x0 - 0.9, WALL_H - 0.15, za, x0 + 0.9, WALL_H + 0.35, zb, Art.std(0xffffff, { rough: 0.9 }), false, 0.2);
        const wood = c.wood(0x6b4a2f);
        for (const s of [-1, 1]) B.cyl(x0, s * (GATE + 0.3), 0.3, 0, 8.5, wood, false, { seg: 8 });
        B.box(x0 - 0.3, 8.2, -GATE - 0.8, x0 + 0.3, 8.8, GATE + 0.8, wood, false);
        if (mood.night) GardenStyle.lantern(c, x0 + 1.6, GATE + 2, 6);
      }
      const sx = x0 + 2.2, sz = GATE + 2.2;
      B.cyl(sx, sz, 0.15, 0, 3.4, c.wood(0x6b4a2f), false);
      B.add(new THREE.PlaneGeometry(3.6, 1.1), Art.std(0xffffff, { map: signTex(NAMES[type]), rough: 0.8 }), sx, 3.6, sz + 0.2, { cast: false });
      occupy(sx - 0.6, sz - 0.6, sx + 0.6, sz + 0.6);
    });

    // önde ağaçlar
    for (let x = -10; x < X1 + 20; x += 14) B.tree(x + rr(-3, 3), GD / 2 + 10 + rr(0, 6), rr(0.8, 1.1));
    // hava: yağmur ya da kar
    if (mood.weather === 'rain') B.rain({ x0: -5, x1: X1 + 5, z0: -GD / 2, z1: GD / 2, y0: 0, y1: 32, n: 1600 });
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
    const wood = c.wood(pick([0x8d6e3a, 0x6b4a2f, 0x9a7a52]));
    if (top < 3.6) {
      if (ROCKY.has(theme)) {
        // yassı kaya
        rbox(x - hw, 0, z - hw, x + hw, top, z + hw, c.stone, true, Math.min(0.8, top * 0.3));
      } else {
        // ağaç kütüğü, tepesinde yıllık halkalar
        B.cyl(x, z, hw, 0, top, c.bark, true, { seg: 20 });
        B.add(new THREE.CircleGeometry(hw, 20), Art.std(0xd8b07a, { rough: 0.8 }), x, top + 0.01, z, { rx: -Math.PI / 2, cast: false });
      }
    } else if (top < 6.5) {
      if (ROCKY.has(theme)) {
        // üst üste iki kaya
        rbox(x - hw - 0.3, 0, z - hw - 0.3, x + hw + 0.3, top * 0.5, z + hw + 0.3, c.stone, true, 0.8);
        rbox(x - hw, top * 0.5, z - hw, x + hw, top, z + hw, c.stone, true, 0.6);
      } else {
        // kütük yığını
        const n = Math.max(2, Math.round(top / 1.2)), r = top / n / 2;
        for (let k = 0; k < n; k++) for (const dz of [-hw + r, 0, hw - r]) B.add(new THREE.CylinderGeometry(r, r, hw * 2 + 0.4, 12), c.bark, x, r + k * 2 * r, z + dz * (k % 2 ? 0.8 : 1), { rz: Math.PI / 2 });
        W.addBox(x - hw - 0.2, 0, z - hw, x + hw + 0.2, top, z + hw);
      }
    } else if (top < 9.8) {
      // direkli ahşap platform (balık tutma iskelesi), yanında merdiven
      for (const [dx, dz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) B.cyl(x + dx * (hw - 0.2), z + dz * (hw - 0.2), 0.22, 0, top, wood, false, { seg: 8 });
      rbox(x - hw - 0.2, top - 0.4, z - hw - 0.2, x + hw + 0.2, top, z + hw + 0.2, wood, true, 0.06);
      W.addBox(x - hw, 0, z - hw, x + hw, top - 0.4, z + hw);
      for (let y = 0.6; y < top - 0.4; y += 0.8) B.add(new THREE.BoxGeometry(0.1, 0.1, 1.0), wood, x + hw + 0.3, y, z, { cast: false });
    } else {
      // ahşap gözetleme kulesi: çapraz destekli, tepede platform
      for (const [dx, dz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) B.cyl(x + dx * hw, z + dz * hw, 0.25, 0, top, wood, false, { seg: 8 });
      for (let y = 2; y < top - 1; y += 3) for (const s of [-1, 1]) {
        const br = B.add(new THREE.BoxGeometry(0.15, 0.15, hw * 2.8), wood, x + s * hw, y + 1, z, { cast: false });
        br.rotation.x = 0.8 * s;
      }
      rbox(x - hw - 0.3, top - 0.4, z - hw - 0.3, x + hw + 0.3, top, z + hw + 0.3, wood, true, 0.06);
      W.addBox(x - hw, 0, z - hw, x + hw, top - 0.4, z + hw);
    }
  }

  function containerOpts(c, theme, floor) {
    const { rr } = c;
    const opts = [
      { t: 'fıçı', r: rr(1.4, 1.8), h: rr(2.4, 3.0) },
      { t: 'kütük', r: rr(1.5, 1.9), h: rr(1.6, 2.2) },
      { t: 'kova', r: rr(1.6, 2.0), h: rr(1.6, 2.2) },
    ];
    if (theme === 'kamp' || theme === 'balikci') opts.push({ t: 'tencere', r: rr(1.6, 2.0), h: rr(1.4, 1.8) });
    if (theme === 'kunduz' || theme === 'sazlik') opts.push({ t: 'kütük', r: rr(1.5, 1.9), h: rr(1.6, 2.2) });
    if (theme === 'iskele' || theme === 'degirmen') opts.push({ t: 'fıçı', r: rr(1.4, 1.8), h: rr(2.4, 3.0) });
    if (floor) opts.push({ t: 'kova', r: rr(1.7, 2.0), h: rr(1.6, 2.2) }, { t: 'birikinti', r: rr(1.7, 2.1), h: 0.55 });
    return opts;
  }

  // Nehre özgü kaplar; ötekileri Adventure'un genel kapları yapar.
  function buildContainer(c, node, name) {
    const { B, scene, pick } = c;
    const { x, z, base, spec } = node;
    const bowl = (o) => B.bowl({ x, z, y: base, r: spec.r, h: spec.h, level: spec.lv, name, ...o });
    let w = null;
    if (spec.t === 'fıçı') {
      w = bowl({ mat: c.wood(pick([0x8d6e3a, 0xa0703f])), flare: 0.1, wall: 0.2 });
      for (const k of [0.2, 0.8]) B.add(new THREE.TorusGeometry(spec.r + 0.25 + 0.1 * k, 0.07, 6, 32), Art.std(0x37474f, { metal: 0.7, rough: 0.4 }), x, base + spec.h * k, z, { rx: Math.PI / 2, cast: false });
    } else if (spec.t === 'kütük') {
      // içi oyuk kütük: ağaç kabuğu, ağzında açık renk halka
      w = bowl({ mat: c.bark, flare: 0, wall: 0.4, rim: false });
      B.add(new THREE.RingGeometry(spec.r, spec.r + 0.4, 28), Art.std(0xd8b07a, { rough: 0.8, side: THREE.DoubleSide }), x, base + spec.h + 0.01, z, { rx: -Math.PI / 2, cast: false });
      B.add(new THREE.SphereGeometry(0.35, 8, 6), Art.std(0x4caf50, { flat: true }), x + spec.r + 0.35, base + spec.h * 0.5, z, { cast: false });
    }
    if (w && base < 0.3) Art.blob(scene, x, z, spec.r + 0.5);
    return w;
  }

  // Başlangıç: sehpaların üstünde, yağmur suyuyla dolmuş ahşap sandal; Memo içinde.
  function start(c) {
    const { B, zones, occupy, pick } = c;
    const S = { x0: 3, x1: 11, z0: -3.5, z1: 1.5, y: 4 };
    const hull = Art.std(pick([0x1e88e5, 0xc62828, 0x2e7d32]), { rough: 0.45 });
    const boat = B.trough({ ...S, h: 1.6, level: 1.3, mat: hull, name: 'sandal', wall: 0.3, deep: 0x2a7a8a });
    // beyaz şerit ve sivri burun (pruva güvertesi)
    for (const z of [S.z0 - 0.32, S.z1 + 0.32]) B.box(S.x0 - 0.3, S.y + 1.1, z - 0.02, S.x1 + 0.3, S.y + 1.4, z + 0.02, Art.std(0xffffff, { rough: 0.5 }), false);
    const bow = B.add(new THREE.BoxGeometry(3.5, 1.9, 3.5), hull, S.x1, S.y + 0.65, -1, { ry: Math.PI / 4 });
    bow.scale.set(1, 1, 1);
    B.add(new THREE.BoxGeometry(3.4, 0.1, 3.4), c.wood(0xa0703f), S.x1, S.y + 1.62, -1, { ry: Math.PI / 4, cast: false });
    c.W.addCyl(S.x1 + 0.6, -1, 1.2, S.y - 0.3, S.y + 1.6);
    // ahşap sehpalar
    const leg = c.wood(0x6b4a2f);
    for (const x of [S.x0 + 1.2, S.x1 - 1.2]) for (const s of [-1, 1]) {
      const l = B.add(new THREE.BoxGeometry(0.25, 4.6, 0.25), leg, x + s * 0.7, S.y / 2 - 0.2, -1);
      l.rotation.z = s * 0.3;
      B.add(new THREE.BoxGeometry(0.25, 4.4, 0.25), leg, x, S.y / 2 - 0.2, S.z0 + 0.2 + (s > 0 ? 4.6 : 0));
    }
    c.W.addBox(S.x0, 0, S.z0, S.x1, S.y - 0.3, S.z1);
    // kürekler
    for (const s of [-1, 1]) B.add(new THREE.BoxGeometry(5, 0.12, 0.3), leg, 7 + s * 0.6, S.y + 1.7, -1 + s * 2.8, { ry: s * 0.4 });
    occupy(S.x0 - 1, S.z0 - 1, S.x1 + 2.5, S.z1 + 1);
    return { x: 7, z: -1, surface: boat.y1, rim: S.y + 1.6, r: 4.6, water: boat, theme: zones[0], fish: new V3(7, boat.y1 - 0.6, -1), yaw: Math.PI / 2 };
  }

  // ---------- süsler ----------
  function decorate(c) {
    const { B, scene, st, zones, rr, pick, spot, W } = c;
    zones.forEach((type, i) => {
      const s = (w, d) => spot(i, w, d);
      const x0 = i * GW;
      // kıyı boyunca sazlar
      const reeds = (x, z, n) => {
        for (let k = 0; k < n; k++) {
          const h = rr(1.5, 3.2), rx = x + rr(-1.2, 1.2), rz = z + rr(-0.8, 0.8);
          B.add(new THREE.CylinderGeometry(0.04, 0.06, h, 5), Art.std(0x6a8a3a), rx, RY + h / 2, rz, { cast: false });
          if (k % 2) B.add(new THREE.CapsuleGeometry(0.1, 0.4, 4, 6), Art.std(0x6d4c2a), rx, RY + h, rz, { cast: false });
        }
      };
      for (let k = 0; k < 3; k++) reeds(x0 + rr(4, 36), RZ1 - 0.6, 6);
      if (type === 'sazlik') {
        for (let k = 0; k < 4; k++) reeds(x0 + rr(4, 36), rr(RZ0 + 1, RZ1 - 1), 10);
        // nilüfer yaprakları, birinde kurbağa
        for (let k = 0; k < 7; k++) {
          const lx = x0 + rr(3, 37), lz = rr(RZ0 + 1.5, RZ1 - 1.5);
          B.add(new THREE.CircleGeometry(rr(0.8, 1.3), 18, 0.3, Math.PI * 1.8), Art.std(0x4caf50, { rough: 0.6, side: THREE.DoubleSide }), lx, RY + 0.03, lz, { rx: -Math.PI / 2, cast: false });
          if (k === 0) {
            const frog = new THREE.Group();
            frog.position.set(lx, RY + 0.05, lz);
            scene.add(frog);
            const g = Art.std(0x66bb6a, { rough: 0.5 });
            B.add(new THREE.SphereGeometry(0.4, 12, 10), g, 0, 0.3, 0, { parent: frog }).scale.set(1, 0.7, 1.1);
            for (const sx of [-0.18, 0.18]) { B.add(new THREE.SphereGeometry(0.13, 8, 6), g, sx, 0.55, 0.2, { parent: frog }); B.add(new THREE.SphereGeometry(0.06, 6, 4), Art.std(0x111111), sx, 0.6, 0.3, { parent: frog, cast: false }); }
            st.updates.push(() => { frog.position.y = RY + 0.05 + Math.max(0, Math.sin(st.time * 2)) * 0.4 * (Math.sin(st.time * 0.5) > 0.6 ? 1 : 0); });
          } else if (k % 3 === 0) B.add(new THREE.SphereGeometry(0.25, 10, 8), Art.std(0xff8fb8, { rough: 0.5 }), lx, RY + 0.2, lz, { cast: false });
        }
      } else if (type === 'iskele') {
        // nehre uzanan iskele ve bağlı bir kayık
        const px = x0 + rr(10, 30);
        const deck = c.wood(0x9a7a52);
        for (let z = RZ1 + 1; z > RZ0 + 1; z -= 0.8) B.box(px - 2, 0.25, z - 0.36, px + 2, 0.45, z + 0.36, deck, false);
        for (const z of [RZ1 - 1, RZ1 - 4, RZ0 + 1.5]) for (const s of [-1, 1]) B.cyl(px + s * 2, z, 0.2, BED, 1.2, c.wood(0x5d4037), true, { seg: 8 });
        W.addBox(px - 2, 0.25, RZ0 + 1, px + 2, 0.45, RZ1 + 1);
        const boat = new THREE.Group();
        boat.position.set(px + 5, RY, RZ1 - 4);
        scene.add(boat);
        const bm = c.wood(pick([0xc62828, 0x1e88e5]));
        B.add(new THREE.CylinderGeometry(1.2, 0.8, 4.4, 14, 1, true, 0, Math.PI), bm, 0, 0.3, 0, { parent: boat, rx: Math.PI / 2, rz: Math.PI });
        st.updates.push(() => { boat.rotation.z = Math.sin(st.time * 1.2) * 0.05; boat.position.y = RY + Math.sin(st.time * 1.5) * 0.06; });
        // can simidi
        B.cyl(px + 2.3, RZ1 + 1.4, 0.12, 0, 2.6, c.wood(0x5d4037), false, { seg: 6 });
        B.add(new THREE.TorusGeometry(0.55, 0.18, 8, 20), Art.std(0xff5722, { rough: 0.5 }), px + 2.3, 2, RZ1 + 1.6, { cast: false });
      } else if (type === 'degirmen') {
        // nehirde dönen su çarkı, karşı kıyıda değirmen evi
        const wx = x0 + rr(12, 28);
        const wheel = new THREE.Group();
        wheel.position.set(wx, 2.2, RZ0 + 2.5);
        scene.add(wheel);
        const ww = c.wood(0x6b4a2f);
        for (const dz of [-0.9, 0.9]) B.add(new THREE.TorusGeometry(4, 0.2, 6, 28), ww, 0, 0, dz, { parent: wheel });
        for (let k = 0; k < 12; k++) {
          const a = k / 12 * Math.PI * 2;
          B.add(new THREE.BoxGeometry(0.15, 1.6, 2), ww, Math.cos(a) * 4, Math.sin(a) * 4, 0, { parent: wheel, rz: a });
          B.add(new THREE.BoxGeometry(0.12, 4, 0.12), ww, Math.cos(a) * 2, Math.sin(a) * 2, 0, { parent: wheel, rz: a + Math.PI / 2 });
        }
        st.updates.push((dt) => { wheel.rotation.z -= dt * 0.6; });
        B.box(wx - 6, 0.4, RZ0 - 9, wx + 6, 9, RZ0 - 1, c.stone, false);
        const roof = B.add(new THREE.ConeGeometry(9.5, 5, 4), Art.std(0xffffff, { map: Props.roofTex(), rough: 0.8 }), wx, 11.5, RZ0 - 5, { ry: Math.PI / 4, cast: false });
        roof.scale.set(1, 1, 0.65);
        B.box(wx - 1, 0.4, RZ0 - 0.95, wx + 1, 4, RZ0 - 0.9, Art.std(0x5d4037), false);
      } else if (type === 'kamp') {
        // kıyıya çekilmiş kano, odun yığını
        const p = s(6, 2.5);
        if (p) {
          const ca = B.add(new THREE.CapsuleGeometry(0.8, 4.4, 4, 12), Art.std(pick([0xff7043, 0xffca28, 0x26a69a]), { rough: 0.4 }), p.x, 0.5, p.z, { rz: Math.PI / 2 });
          ca.scale.set(1, 1, 0.8);
          W.addBox(p.x - 3, 0, p.z - 0.8, p.x + 3, 1.2, p.z + 0.8);
        }
        const q = s(3, 2);
        if (q) for (let k = 0; k < 6; k++) B.add(new THREE.CylinderGeometry(0.25, 0.25, 2.4, 8), c.bark, q.x - 0.6 + (k % 3) * 0.55, 0.25 + Math.floor(k / 3) * 0.45, q.z, { rz: Math.PI / 2, ry: Math.PI / 2 });
      } else if (type === 'kopru') {
        // nehrin üstünden karşıya geçen taş köprü
        const bx = x0 + rr(12, 28);
        B.box(bx - 3, 3.4, RZ0 - 14, bx + 3, 4.2, RZ1 + 0.6, c.stone, false);
        W.addBox(bx - 3, 3.4, RZ0, bx + 3, 4.2, RZ1 + 0.6);
        for (const s2 of [-1, 1]) B.box(bx + s2 * 2.8 - 0.2, 4.2, RZ0 - 14, bx + s2 * 2.8 + 0.2, 5.2, RZ1 + 0.6, c.stone, false);
        B.add(new THREE.TorusGeometry(4.5, 0.5, 8, 24, Math.PI), c.stone, bx, RY - 1.2, RZ1 - 5, { ry: Math.PI / 2, cast: false }).scale.set(1, 1, 3);
        B.box(bx - 3, 0, RZ1 + 0.6, bx + 3, 3.4, RZ1 + 1.6, c.stone, true);
      } else if (type === 'balikci') {
        // katlanır sandalye, kova ve suya sarkan olta
        const p = s(4, 3);
        if (p) {
          const fx = p.x, fz = RZ1 + 1.8;
          B.box(fx - 0.6, 0.8, fz - 0.5, fx + 0.6, 0.9, fz + 0.5, Art.std(0x2e7d32), false);
          B.box(fx - 0.6, 0.9, fz + 0.4, fx + 0.6, 2.0, fz + 0.5, Art.std(0x2e7d32), false);
          const rod = B.add(new THREE.CylinderGeometry(0.03, 0.06, 5, 6), Art.std(0x5d4037), fx, 2.2, fz - 2.2, { rx: -1.1, cast: false });
          void rod;
          B.add(new THREE.CylinderGeometry(0.01, 0.01, 3, 4), Art.std(0xeeeeee), fx, 1.6, fz - 4.4, { cast: false });
          const bob = B.add(new THREE.SphereGeometry(0.15, 8, 6), Art.std(0xe53935), fx, RY + 0.05, fz - 4.4, { cast: false });
          st.updates.push(() => { bob.position.y = RY + 0.05 + Math.sin(st.time * 3) * 0.05; });
        }
      } else if (type === 'kunduz') {
        // nehrin karşısına uzanan kütüklerden baraj ve dal yığınından yuva
        const dx = x0 + rr(24, 32);
        for (let k = 0; k < 9; k++) B.add(new THREE.CylinderGeometry(0.35, 0.35, 8, 8), c.bark, dx + rr(-0.8, 0.8), RY + 0.1 + (k % 3) * 0.4, (RZ0 + RZ1) / 2, { rx: Math.PI / 2, ry: rr(-0.2, 0.2), cast: false });
        const lx = x0 + rr(6, 14);
        const lodge = B.add(new THREE.SphereGeometry(3, 12, 8, 0, Math.PI * 2, 0, Math.PI / 2), Art.std(0x5d4037, { rough: 1, flat: true }), lx, RY, RZ0 + 2.5, { cast: false });
        lodge.scale.y = 0.6;
        for (let k = 0; k < 10; k++) B.add(new THREE.CylinderGeometry(0.08, 0.08, rr(2, 3.5), 5), c.bark, lx + rr(-2, 2), RY + rr(0.3, 1.4), RZ0 + 2.5 + rr(-2, 2), { rz: rr(-1.4, 1.4), cast: false });
      } else if (type === 'kayalik') {
        // nehirde kayalar ve köpüren akıntı
        for (let k = 0; k < 6; k++) rock(c, x0 + rr(3, 37), RY + 0.2, rr(RZ0 + 1.5, RZ1 - 1.5), rr(0.8, 1.6));
        const foam = [];
        for (let k = 0; k < 14; k++) {
          const f = B.add(new THREE.CircleGeometry(rr(0.4, 0.9), 10), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.6, depthWrite: false }), 0, RY + 0.04, 0, { rx: -Math.PI / 2, cast: false });
          foam.push({ f, x: rr(0, GW), z: rr(RZ0 + 1, RZ1 - 1), sp: rr(3, 5) });
        }
        st.updates.push(() => foam.forEach((o) => { o.f.position.set(x0 + (o.x + st.time * o.sp) % GW, RY + 0.04, o.z); o.f.material.opacity = 0.6 - ((o.x + st.time * o.sp) % GW) / GW * 0.5; }));
      }
      // her bölgede kıyıda birkaç çalı ya da kaya
      for (let k = 0; k < 2; k++) {
        const q = s(3, 3);
        if (!q) continue;
        if (ROCKY.has(type) || c.R() < 0.4) rock(c, q.x, 0.5, q.z, rr(0.9, 1.4));
        else B.bush(q.x, q.z, rr(0.8, 1.1));
      }
      RiverStyle.themeDecor(c, i);
    });
  }

  // Balıkçıl: gri gövde, uzun boyun, uzun sarı gaga, ince bacaklar (userData.wings çırpılır).
  function heronModel() {
    const g = new THREE.Group();
    const grey = Art.std(0xb0bec5, { rough: 0.6 }), white = Art.std(0xf5f5f5, { rough: 0.6 });
    const add = (geo, mat, x, y, z, rx = 0) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.rotation.x = rx; m.castShadow = true; g.add(m); return m; };
    add(new THREE.SphereGeometry(0.8, 14, 10), grey, 0, 0, 0).scale.set(0.8, 0.8, 1.5);
    add(new THREE.CylinderGeometry(0.15, 0.2, 1.6, 8), white, 0, 0.9, 0.9, -0.5);
    add(new THREE.SphereGeometry(0.3, 12, 10), white, 0, 1.6, 1.3);
    add(new THREE.ConeGeometry(0.1, 1.0, 8), Art.std(0xffb300), 0, 1.55, 1.9, Math.PI / 2);
    add(new THREE.BoxGeometry(0.06, 0.06, 0.6), Art.std(0x111111), 0, 1.75, 1.1);
    for (const s of [-0.25, 0.25]) add(new THREE.CylinderGeometry(0.04, 0.04, 1.8, 5), Art.std(0xffb300), s, -1.4, -0.1);
    const wings = [];
    for (const s of [-1, 1]) {
      const w = new THREE.Group();
      w.position.set(s * 0.5, 0.2, 0);
      const m = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.06, 1.1), grey);
      m.position.x = s * 1.2; m.castShadow = true;
      w.add(m); g.add(w); wings.push(w);
    }
    g.userData.wings = wings;
    return g;
  }

  // Kunduz: kahverengi gövde, yassı kuyruk, iri ön dişler.
  function beaverModel(hat) {
    const g = new THREE.Group();
    const fur = Art.std(0x7a5030, { rough: 0.85 });
    const add = (geo, mat, x, y, z, parent = g) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.castShadow = true; parent.add(m); return m; };
    add(new THREE.SphereGeometry(1.2, 16, 12), fur, 0, 1.2, 0).scale.set(0.9, 0.85, 1.3);
    const head = new THREE.Group();
    head.position.set(0, 1.7, 1.4);
    g.add(head);
    add(new THREE.SphereGeometry(0.75, 14, 10), fur, 0, 0, 0, head);
    add(new THREE.SphereGeometry(0.4, 10, 8), Art.std(0xa07850), 0, -0.2, 0.55, head);
    add(new THREE.SphereGeometry(0.13, 8, 6), Art.std(0x111111), 0, -0.05, 0.92, head);
    const teeth = add(new THREE.BoxGeometry(0.3, 0.35, 0.08), Art.std(0xfff3c0, { rough: 0.3 }), 0, -0.55, 0.78, head);
    for (const s of [-1, 1]) {
      add(new THREE.SphereGeometry(0.12, 8, 6), Art.std(0x111111), s * 0.3, 0.2, 0.62, head);
      add(new THREE.SphereGeometry(0.2, 8, 6), fur, s * 0.5, 0.55, 0, head);
    }
    if (hat) { const h = Fish.makeHat(hat); h.scale.setScalar(5); h.position.set(0, 0.55, 0); head.add(h); }
    const tail = new THREE.Group();
    tail.position.set(0, 0.5, -1.4);
    g.add(tail);
    add(new THREE.BoxGeometry(1.0, 0.15, 1.8), Art.std(0x3e2a1a, { rough: 0.6 }), 0, 0, -0.9, tail);
    const legs = [];
    for (const [sx, sz] of [[-0.7, 0.8], [0.7, 0.8], [-0.7, -0.6], [0.7, -0.6]]) {
      const l = new THREE.Group();
      l.position.set(sx, 0.6, sz);
      add(new THREE.CapsuleGeometry(0.2, 0.4, 4, 8), fur, 0, -0.3, 0, l);
      g.add(l);
      legs.push(l);
    }
    let ph = 0, t = 0;
    // speed: koşma hızı, chomp: 0…1 dişler göründü, kafa öne
    g.userData.animate = (dt, speed, chomp) => {
      t += dt; ph += dt * (2 + speed * 6);
      legs.forEach((l, i) => { l.rotation.x = Math.sin(ph + (i % 2 ? Math.PI : 0) + (i > 1 ? Math.PI : 0)) * 0.7 * Math.min(1, speed); });
      tail.rotation.x = Math.sin(t * (speed > 0 ? 8 : 2)) * 0.25;
      head.rotation.x = chomp * 0.5;
      teeth.scale.y = 1 + chomp * 0.6;
    };
    return g;
  }

  // Ördek ailesi: önde anne ördek, arkasında üç yavru; yürürken sallanırlar.
  function ducksModel(B) {
    const g = new THREE.Group();
    const parts = [];
    [[0, 1], [-1.8, 0.55], [-3.0, 0.55], [-4.2, 0.55]].forEach(([dz, s], k) => {
      const d = new THREE.Group();
      d.position.z = dz;
      d.scale.setScalar(s);
      g.add(d);
      const body = Art.std(k ? 0xffe066 : 0xf5f5f5, { rough: 0.5 });
      B.add(new THREE.SphereGeometry(0.8, 14, 10), body, 0, 0.8, 0, { parent: d }).scale.set(0.85, 0.75, 1.2);
      B.add(new THREE.SphereGeometry(0.45, 12, 10), k ? body : Art.std(0x2e7d32, { rough: 0.4 }), 0, 1.6, 0.6, { parent: d });
      B.add(new THREE.BoxGeometry(0.35, 0.1, 0.4), Art.std(0xff8f00), 0, 1.5, 1.05, { parent: d });
      for (const sx of [-0.2, 0.2]) B.add(new THREE.SphereGeometry(0.06, 6, 4), Art.std(0x111111), sx, 1.7, 0.95, { parent: d, cast: false });
      parts.push(d);
    });
    let t = 0;
    g.userData.spin = (dt) => { t += dt; parts.forEach((d, k) => { d.rotation.z = Math.sin(t * 9 + k) * 0.15; d.position.y = Math.abs(Math.sin(t * 9 + k)) * 0.1; }); };
    return g;
  }

  // ---------- tehlikeler ----------
  function hazards(c) {
    const { B, n, zones, style, rr, zoneOf } = c;
    const firstOf = (type) => zones.indexOf(type);
    const list = [];
    // balıkçıl: sazlıkta, kayalıkta ya da iskelede, nehirdeki bir kazığın üstünde bekler
    const heronZone = ['sazlik', 'kayalik', 'iskele'].map(firstOf).find((i) => i >= 0);
    if (heronZone !== undefined) {
      const hx = heronZone * GW + 20;
      B.cyl(hx, RZ1 - 1.5, 0.25, BED, 2.2, c.wood(0x5d4037), true, { seg: 8 });
      list.push(Adventure.hazard.crow(c, new V3(hx, 4.2, RZ1 - 1.5),
        (a) => a.state === 'land' && zoneOf(a.pos.x) === heronZone,
        { bird: heronModel(), toast: L('Balıkçıl: Hop! Az kalsın yakalıyordum!', 'Heron: Whoops! I nearly caught you!') }));
    }
    // balıkçı: balıkçı köşesinde, iskelede ya da köprüde dolaşır; tutar ama salar
    const fisherZone = ['balikci', 'iskele', 'kopru'].map(firstOf).find((i) => i >= 0);
    if (fisherZone !== undefined) {
      list.push(...People.walkers(c, () => new V3(fisherZone * GW + rr(6, 34), 0, rr(5, 14)), [{
        name: L('Balıkçı', 'Fisherman'), shirt: 0x5d7a3a, pants: 0x3e4a5a, hair: 0x9e9e9e, shoes: 0x3e2723,
        outfit: style.fisher, scale: 1.3,
        say: L('Balıkçı: Vay, ne güzel balık! Ama ben tutup salıyorum. Haydi suyuna!', 'Fisherman: What a lovely fish! But I always let them go. Back to your water!'),
      }]));
    }
    // kunduz: barajında alçaktaki balığa koşar
    const beaverZone = firstOf('kunduz');
    if (beaverZone >= 0) {
      list.push(Adventure.hazard.chaser(c, beaverModel(style.beaver), {
        x0: beaverZone * GW, reachY: 4.5, run: 3.8, walk: 1.4, animRun: 2.2, animWalk: 0.8,
        toast: L('Kunduz: Burası benim barajım! Haydi başa!', 'Beaver: This is my dam! Back to the start!'), sound: 'gulp',
      }));
    }
    // ördek ailesi: kamp yerinde, sazlıkta ya da köprüde çimende yürür
    const duckZone = ['kamp', 'sazlik', 'kopru'].map(firstOf).find((i) => i >= 0);
    if (duckZone !== undefined && n >= 2) {
      const x0 = duckZone * GW;
      const path = [[x0 + 6, 14.5], [x0 + 34, 14.5], [x0 + 34, -7], [x0 + 6, -7]];
      list.push(Adventure.hazard.rover(c, ducksModel(B), path, { speed: 3, toast: L('Vak vak! Ördek ailesi seni itti!', 'Quack quack! The duck family pushed you away!') }));
    }
    return list;
  }

  function hints(c) {
    const { st, zones, zoneOf, hint, n } = c;
    const at = (type) => zones.indexOf(type);
    const heronZone = ['sazlik', 'kayalik', 'iskele'].map(at).find((i) => i >= 0);
    if (heronZone !== undefined) st.addZone((p) => zoneOf(p.x) === heronZone, hint(L('Nehirdeki kazıkta bir balıkçıl bekliyor. Karada uzun kalırsan dalar!',
      'A heron waits on a post in the river. Stay on land too long and it swoops!'), 7));
    const fisherZone = ['balikci', 'iskele', 'kopru'].map(at).find((i) => i >= 0);
    if (fisherZone !== undefined) st.addZone((p) => zoneOf(p.x) === fisherZone, hint(L('Balıkçı burada dolaşıyor. Yerde görürse seni başa, suyuna geri koyar!',
      'The fisherman walks around here. If he sees you on the ground, he puts you back at the start!'), 7));
    if (at('kunduz') >= 0) st.addZone((p) => zoneOf(p.x) === at('kunduz'), hint(L('Kunduz barajını koruyor! Alçakta kalırsan koşup gelir. Yüksek kaplardan git!',
      'The beaver guards its dam! Stay low and it comes running. Take the high containers!'), 8));
    const duckZone = ['kamp', 'sazlik', 'kopru'].map(at).find((i) => i >= 0);
    if (duckZone !== undefined && n >= 2) st.addZone((p) => zoneOf(p.x) === duckZone, hint(L('Bir ördek ailesi çimende yürüyor. Yere inersen dikkat!',
      'A duck family is walking on the grass. Careful if you land!'), 6));
  }

  const DEF = {
    key: 'n', PLAN, NAMES,
    styles: RiverStyle.STYLES, mood: RiverStyle.mood,
    music: () => 'river',
    seed: (n) => 32452843 * n + 7,
    ZW: GW, ZD: GD, ZMAX: 10, EXIT_S: 8.2,
    high: { kunduz: 7.0 },                // kunduzun barajında kaplar bu yükseklikten aşağı inmez
    setup, furniture, containerOpts, buildContainer, start, decorate, hazards, hints,
    camBounds: (c) => [0.5, BED + 0.5, RZ0 + 0.5, c.X1 - 0.5, 40, GD / 2 - 0.5],
    title: (c) => L(`Test Nehri ${c.n}: ${c.style.name}`, `Test River ${c.n}: ${c.style.name}`),
    doneText: (c) => L(`Memo nehir boyunca yüzdü: ${c.zones.map((t) => NAMES[t]).join(', ')}!`,
      `Memo swam along the river: ${c.zones.map((t) => NAMES[t]).join(', ')}!`),
  };

  const create = (ctx, n) => Adventure.create(ctx, n, DEF);
  return { create, PLAN, NAMES };
})();
