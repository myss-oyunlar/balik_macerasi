'use strict';

// Macera bölümlerinin ortak üreticisi. Bir bölüm yan yana dizilmiş 3–5 bölgeden (oda, bahçe köşesi…)
// oluşur; bölgeler geçitlerle bağlıdır. Üretici önce zıplanacak kapların sırasını (rota) çizer,
// sonra kapların altına bölgenin eşyasını koyar. Aynı numara hep aynı bölümü üretir.
//
// Dünyaya özgü her şey (bölgelerin görünüşü, eşyalar, süsler, tehlikeler, kıyafetler) "def" içinden gelir:
//   key, PLAN, NAMES, styles, mood(style), music(zones), seed(n)
//   ZW, ZD, ZMAX, EXIT_S, high: { bölge: en alçak su yüzeyi } (ör. bebek odası)
//   setup(c), furniture(c, x, z, half, top, theme), containerOpts(c, theme, floor),
//   buildContainer(c, node, name)?, start(c), decorate(c), hazards(c), hints(c),
//   camBounds(c), title(c), doneText(c)
const Adventure = (() => {
  function mulberry(seed) {
    return () => {
      seed |= 0; seed = (seed + 0x6D2B79F5) | 0;
      let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  const CERAMIC = [0x3d8fd1, 0xe57373, 0x81c784, 0xffb74d, 0x9575cd, 0x4db6ac, 0xf06292];

  function create(ctx, n, def) {
    const zones = def.PLAN[n - 1];
    const R = mulberry(def.seed(n));
    const rr = (a, b) => a + (b - a) * R();
    const pick = (arr) => arr[Math.floor(R() * arr.length)];
    const st = new Stage(ctx, { id: def.key + n, music: def.music(zones) });
    const B = Props.builder(st);
    const scene = st.scene, W = st.world;
    W.killY = -6;
    const style = def.styles[(n - 1) % def.styles.length];
    const mood = def.mood(style);
    const { ZW, ZD, ZMAX } = def;
    const X1 = zones.length * ZW;
    const zoneOf = (x) => Math.max(0, Math.min(zones.length - 1, Math.floor(x / ZW)));
    const high = (theme) => (def.high && def.high[theme]) || 0;

    // ---------- yerleşim kontrolü ----------
    const used = [];   // [x0, z0, x1, z1]
    const free = (x0, z0, x1, z1, m = 0.6) => !used.some(([a, b, c, d]) => x0 - m < c && x1 + m > a && z0 - m < d && z1 + m > b);
    const occupy = (x0, z0, x1, z1) => used.push([x0, z0, x1, z1]);

    const route = [];
    const diff = (n - 1) / 8;               // 0 kolay … 1 zor
    const c = { n, zones, R, rr, pick, st, B, W, scene, style, mood, ZW, ZD, X1, diff, free, occupy, zoneOf, high, route };

    // ---------- eşya yardımcıları ----------
    // Ahşap desenli malzeme (eşyanın rengine göre tonlanır)
    const woodCache = {};
    c.wood = (col) => woodCache[col] || (woodCache[col] = Art.std(0xffffff, { map: Props.plankTex('#' + new THREE.Color(col).getHexString()), rough: 0.55 }));
    c.gloss = (col) => Art.std(col, { rough: 0.3, metal: 0.05 });
    // Yuvarlak kenarlı kutu; solid: katı olsun mu
    c.rbox = (x0, y0, z0, x1, y1, z1, mat, solid = true, r = 0.25) => {
      const m = B.add(Art.roundBox(x1 - x0, y1 - y0, z1 - z0, r), mat, (x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2);
      if (solid) W.addBox(x0, y0, z0, x1, y1, z1);
      return m;
    };
    c.knob = (x, y, z) => B.add(new THREE.SphereGeometry(0.22, 10, 8), Art.std(0xd4af37, { metal: 0.9, rough: 0.3 }), x, y, z);
    def.setup(c);

    // ---------- kaplar ----------
    let nameIdx = 0;
    // Kap türleri: r yarıçap, h yükseklik, lv su seviyesi
    function containerSpec(theme, floor) {
      const s = pick(def.containerOpts(c, theme, floor));
      s.lv = s.t === 'birikinti' ? 0.55 : Math.max(0.85, s.h - rr(0.25, 0.45));
      return s;
    }
    function buildContainer(node) {
      const { x, z, base, spec } = node;
      const name = spec.t + ' ' + (++nameIdx);
      let w = def.buildContainer ? def.buildContainer(c, node, name) : null;
      if (w) { node.water = w; return w; }
      if (base < 0.3 && spec.t !== 'birikinti') Art.blob(scene, x, z, spec.r + 0.5);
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
    // def.fountainMat(c): dünyanın çeşme malzemesi (yoksa taş).
    function fountain(x, z) {
      const stone = def.fountainMat ? def.fountainMat(c) : Art.std(0xc7bba8, { rough: 0.85 });
      const basin = B.bowl({ x, z, r: 3.2, h: 1.5, level: 1.2, mat: stone, name: 'çeşme havuzu ' + (++nameIdx), wall: 0.35, flare: 0.1 });
      B.cyl(x, z, 0.6, 0, 7.6, stone, true);
      const top = B.bowl({ x, z, y: 7.6, r: 2, h: 1.0, level: 0.85, mat: stone, name: 'çeşme kâsesi ' + nameIdx, wall: 0.25, flare: 0.2 });
      B.stream({ x: x - 2.35, z, r: 0.6, y0: 0.3, y1: 8.7, boost: new V3(3.4, 9.5, 0), name: 'çeşme suyu' });
      B.add(new THREE.SphereGeometry(0.35, 12, 10), Art.std(0xd9b55a, { metal: 0.6, rough: 0.3 }), x, 8.8, z);
      return { basin, top };
    }

    // ---------- rota ----------
    const start = def.start(c);
    route.push({ ...start, kind: 'start' });
    const memo = st.addFish('memo', start.fish, start.yaw);
    Fish.dress(memo.model, style.memo);   // bölümün temasına göre kıyafet

    // Zıplama ölçüleri kenardan kenara: "boşluk" = iki kabın kenarları arasındaki yatay mesafe.
    // Memo kabın kenarına yüzüp zıplar; aynı yükseklikte ~3.5 birim boşluk rahat geçilir, aşağı inerken daha fazlası.
    const gapMax = (h) => 3.5 + 0.42 * Math.min(h, 7) + diff * 0.4;
    const EXIT_S = def.EXIT_S;              // geçitten atlanan kabın su yüzeyi

    function makeSpec(theme, surfaceWanted, maxR) {
      const floor = surfaceWanted < 2.6;
      let spec;
      for (let k = 0; k < 8; k++) { spec = containerSpec(theme, floor); if (spec.t !== 'birikinti' || floor) break; }
      if (maxR && spec.r > maxR) spec.r = maxR;
      let base = floor ? 0 : Math.max(0, surfaceWanted - spec.lv);
      if (!floor && base < 1.2) base = 0;
      return { spec, base, surface: base + spec.lv, rim: base + spec.h };
    }
    // Kabı eşyasıyla birlikte rotaya ekler. narrow: geçit yanındaki dar eşya.
    function place(node) {
      def.furniture(c, node.x, node.z, node.narrow ? node.r : node.r + 0.3, node.base, node.theme);
      buildContainer(node);
      occupy(node.x - node.half, node.z - node.half, node.x + node.half, node.z + node.half);
      node.kind = 'leap';
      route.push(node);
      return node;
    }
    // Belli bir yere (geçit yanı) kap koyar.
    function fixedNode(x, z, surfaceWanted, theme, maxR) {
      const s = makeSpec(theme, surfaceWanted, maxR);
      return place({ x, z, base: s.base, spec: s.spec, surface: s.surface, rim: s.rim, r: s.spec.r, theme, half: s.spec.r + 0.6, narrow: true });
    }

    // Her bölge: girişte geçidin dibinde bir kap, çıkışta geçidin önünde yüksekçe bir kap;
    // aradaki kaplar çıkışa yetişecek şekilde adım adım yükselir ya da süs çeşmesiyle tek seferde çıkar.
    let fountains = 0;
    zones.forEach((theme, zi) => {
      const x0 = zi * ZW, x1 = x0 + ZW;
      const last = zi === zones.length - 1;
      const H = high(theme);
      const nextHigh = last ? 0 : high(zones[zi + 1]);
      const exitS = nextHigh ? nextHigh + 1.7 : EXIT_S;
      if (zi > 0) fixedNode(x0 + 2.9, rr(-1.2, 1.2), H ? H - 1.1 : rr(1.2, 3.2), theme, 1.7);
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
          const canFountain = !H && cur.surface < 4 && remain > 17 && tries < 20 && fountains < 2;
          if (mustRise) { if (canFountain) fountainMode = true; else surfaceWanted = cur.surface + rr(1.0, 1.4); }
          else if (H) surfaceWanted = cur.surface + rr(-1.5, 1.5);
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
          surfaceWanted = THREE.MathUtils.clamp(surfaceWanted, H || 0.55, 13);
          const s = makeSpec(theme, surfaceWanted);
          // bir sonraki kabın kenarı en fazla 1.8 birim yukarıda olmalı
          if (s.rim > cur.surface + 1.8 + 0.2 * relax) continue;
          const h = Math.max(0, cur.surface - s.surface);
          // zikzak: bölgenin bir yanından öbürüne; sıkışınca yana da zıplanabilir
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
      // çıkış kabı uzak kaldıysa araya çıkışa doğru düz bir hatta kaplar girer.
      // Çıkış kabı önceki kaptan en fazla 1,3 yukarıda olur (kenarı da ulaşılabilir kalsın).
      if (!exited) {
        for (let k = 0; k < 4; k++) {
          const cur = route[route.length - 1];
          const s = Math.min(exitS, cur.surface + 1.3);
          if (Math.hypot(exitX - cur.x, cur.z) - cur.r - 1.5 <= gapMax(Math.max(0, cur.surface - s))) break;
          // ara kap: önceki kapla çıkış kabının kenarları arasına, ama önceki kaba en fazla 2,4 boşlukla
          const bx = Math.min(cur.x + cur.r + 2.4 + 1.5, (cur.x + cur.r + exitX - 1.5) / 2);
          if (bx - 1.5 - (cur.x + cur.r) < 0.9) break;
          const zs = [cur.z * 0.5, 0, 2, -2, 4, -4];
          const bz = zs.find((z) => free(bx - 2.1, z - 2.1, bx + 2.1, z + 2.1)) ?? zs[0];
          fixedNode(bx, bz, Math.min(exitS, cur.surface + 1.0), theme, 1.5);
        }
        const cur = route[route.length - 1];
        fixedNode(exitX, rr(-1, 1), Math.min(exitS, cur.surface + 1.3), theme, 1.5);
      }
    });

    // hedef: son bölgede altın kâse
    const lastN = route[route.length - 1];
    const lastZone = zones[zones.length - 1];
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
    if (gBase > 0.3) def.furniture(c, gx, gz, 2.4, gBase, lastZone);
    const goal = B.bowl({ x: gx, z: gz, y: gBase, r: 2.1, h: 1.4, level: 1.1, mat: Art.std(0xffc83a, { metal: 0.85, rough: 0.25, emissive: 0x6a4a00, ei: 0.4 }), name: 'altın kâse' });
    occupy(gx - 2.8, gz - 2.8, gx + 2.8, gz + 2.8);
    route.push({ x: gx, z: gz, surface: goal.y1, rim: gBase + 1.4, r: 2.1, water: goal, theme: lastZone, kind: 'leap', goal: true });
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
      const theme = zones[zoneOf(x)];
      if (high(theme) && b2 < 5) continue;
      def.furniture(c, x, z, 1.8, b2, theme);
      const w = buildContainer({ x, z, base: b2, spec, theme });
      occupy(x - 2.1, z - 2.1, x + 2.1, z + 2.1);
      st.addPearl(pearls++, x, w.y0 + 0.45, z);
    }

    // ---------- süsler (bölge kenarlarında) ----------
    // spot(i, w, d): i. bölgenin kenarında boş bir yer bulur ve ayırır; yoksa null.
    c.spot = (i, w, d) => {
      const x0 = i * ZW;
      for (let k = 0; k < 40; k++) {
        const z = (R() < 0.5 ? -1 : 1) * rr(11.5, ZD / 2 - d / 2 - 0.6);
        const x = x0 + rr(w / 2 + 2, ZW - w / 2 - 2);
        if (!free(x - w / 2, z - d / 2, x + w / 2, z + d / 2, 0.3)) continue;
        occupy(x - w / 2, z - d / 2, x + w / 2, z + d / 2);
        return { x, z };
      }
      return null;
    };
    def.decorate(c);

    // ---------- tehlikeler ----------
    const hazards = def.hazards(c);
    st.updates.push((dt) => { for (const h of hazards) h(dt, st.actor); });

    // ---------- ipuçları ----------
    c.hint = (tpl, s = 7) => () => UI.hint(tpl, s);
    st.addZone(() => st.time > 0.8, c.hint(`${zones.map((t) => def.NAMES[t]).join(' → ')}: ${L('parlayan altın kâseye ulaş!', 'reach the shining golden bowl!')}`, 7));
    def.hints(c);

    st.cam.bounds = def.camBounds(c);
    st.cam.dist = 5;
    st.title = def.title(c);
    st.doneText = def.doneText(c);
    st.route = route;
    return st;
  }

  // ---------- dünyalarda ortak tehlikeler ----------
  // Her biri bir işlev döndürür; işlev her karede (dt, balık) ile çağrılır.
  const hazard = {
    // Uyuyan kedi: karadaki balık yaklaşınca yavaş yavaş uyanır, tam uyanınca pati atar.
    // hat: kedinin şapkası (Fish.makeHat türü), bed: altındaki minderin rengi.
    cat(c, x, z, { hat = null, bed = 0xb33a3a } = {}) {
      const { B, W, st, scene } = c;
      const kitty = Level1.cat();
      if (hat) {
        const h = Fish.makeHat(hat);
        h.scale.setScalar(6.5);
        h.position.y = 0.8;
        kitty.userData.head.add(h);
      }
      kitty.position.set(x, 0.6, z);
      kitty.rotation.y = Math.PI;
      scene.add(kitty);
      B.add(new THREE.CylinderGeometry(3.3, 3.5, 0.8, 32), Art.std(bed, { rough: 0.95 }), x, 0.4, z + 0.4);
      W.addCyl(x, z, 2.2, 0, 3);
      let awake = 0, swipeT = -1;
      return (dt, a) => {
        const near = a.state === 'land' && Math.hypot(a.pos.x - x, a.pos.z - z) < 10;
        if (near && st.state === 'play') awake = Math.min(1, awake + dt * 0.4); else if (swipeT < 0) awake = Math.max(0, awake - dt * 0.12);
        if (awake >= 1 && swipeT < 0 && near) { swipeT = 0; Sound.play('meow'); UI.toast(L('Miyav! Kedi uyandı!', 'Meow! The cat woke up!'), 2); }
        let sw = 0;
        if (swipeT >= 0) {
          swipeT += dt;
          sw = Math.sin(Math.min(1, swipeT / 0.6) * Math.PI);
          if (swipeT > 0.35 && swipeT - dt <= 0.35) st.respawn();
          if (swipeT > 1.2) { swipeT = -1; awake = 0.7; }
        }
        kitty.userData.animate(dt, awake, sw);
      };
    },
    // Karga (ya da martı): tünekte bekler; balık onGround(balık) iken uzun kalırsa gölgesiyle dalar,
    // yetişirse balık başa döner. bird: kuş modeli (userData.wings çırpılır), toast: yakalayınca yazı.
    crow(c, perch, onGround, { bird = null, toast = null } = {}) {
      const { B, st, scene } = c;
      const crow = bird || Level3.crow();
      crow.position.copy(perch);
      scene.add(crow);
      const shadow = B.add(new THREE.CircleGeometry(1.2, 24), new THREE.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: 0, depthWrite: false }), 0, 0.05, 0, { rx: -Math.PI / 2, cast: false });
      let landT = 0, swoop = -1;
      const target = new V3();
      return (dt, a) => {
        landT = onGround(a) ? landT + dt : Math.max(0, landT - dt * 2);
        if (swoop < 0 && landT > 1.6) { swoop = 0; target.copy(a.pos); Sound.play('caw'); }
        if (swoop >= 0) {
          swoop += dt;
          // gölge balığı izler, sonra karga dalar
          if (swoop < 1.3) target.lerp(a.pos, Math.min(1, dt * 3));
          shadow.position.set(target.x, 0.06, target.z);
          shadow.material.opacity = Math.min(0.45, swoop * 0.5);
          shadow.scale.setScalar(1.6 - Math.min(1, swoop / 1.3) * 0.6);
          const k = Math.min(1, swoop / 1.6);
          crow.position.lerpVectors(perch, target.clone().setY(1.2), Math.sin(k * Math.PI / 2));
          crow.lookAt(target.x, crow.position.y - 1, target.z);
          if (swoop > 1.55 && swoop - dt <= 1.55) {
            if (a.state === 'land' && a.pos.distanceTo(target) < 2.2) { UI.toast(toast || L('Gak! Karga az kalsın yakalıyordu!', 'Caw! The crow nearly got you!'), 2); st.respawn(); }
          }
          if (swoop > 2.6) { swoop = -1; landT = 0; shadow.material.opacity = 0; }
        } else {
          crow.position.lerp(perch, Math.min(1, dt * 2));
          crow.rotation.set(0, Math.sin(st.time * 0.7) * 0.6, 0);
        }
        const fl = swoop >= 0 ? Math.sin(st.time * 18) * 0.6 : 0.05 * Math.sin(st.time * 2);
        crow.userData.wings[0].rotation.z = fl; crow.userData.wings[1].rotation.z = -fl;
      };
    },
    // Yerde bir dikdörtgen boyunca dolaşan makine (robot süpürge, çim biçme robotu).
    // Yerdeki balığa çarparsa balık başa döner.
    rover(c, model, path, { speed = 3.5, toast }) {
      const { st, scene } = c;
      scene.add(model);
      let seg = 0, t = 0;
      return (dt, a) => {
        const [ax, az] = path[seg], [bx, bz] = path[(seg + 1) % path.length];
        const len = Math.hypot(bx - ax, bz - az);
        t += dt * speed / len;
        if (t >= 1) { t = 0; seg = (seg + 1) % path.length; }
        model.position.set(ax + (bx - ax) * t, 0, az + (bz - az) * t);
        model.rotation.y = Math.atan2(bx - ax, bz - az);
        if (model.userData.spin) model.userData.spin(dt);
        if (st.state === 'play' && a.state !== 'swim' && a.pos.y < 1.6 && Math.hypot(a.pos.x - model.position.x, a.pos.z - model.position.z) < 2.0) {
          UI.toast(toast, 2); Sound.play('bump'); st.respawn();
        }
      };
    },
    // Bölgesindeki alçak balığa doğru giden (bebek emekler, köpek koşar); yetişirse balık başa döner.
    // Yüksek kaplara uzanamaz: sudaki balık, su yüzeyi reachY'den yüksekse (dipte yüzse bile) güvendedir;
    // sudan çıkmış balık reachY'nin altındaysa yakalanır. Yakaladıktan sonra iki saniye bekler,
    // yoksa başa dönen balığı hemen yine yakalayabilir.
    // model.userData.animate(dt, hız, yakalama 0…1) ile canlandırılır.
    chaser(c, model, { x0, reachY = 5, run = 2.2, walk = 1.0, animRun = 1.4, animWalk = 0.6, toast, sound }) {
      const { st, scene, rr, ZW, ZD } = c;
      model.position.set(x0 + 20, 0, 12);
      scene.add(model);
      let gulp = 0, wander = new V3(x0 + 20, 0, 10);
      return (dt, a) => {
        const low = a.state === 'swim' && a.water ? a.water.y1 < reachY : a.pos.y < reachY;
        const reach = low && a.pos.x > x0 && a.pos.x < x0 + ZW;
        const target = reach ? new V3(a.pos.x, 0, a.pos.z) : wander;
        const d2 = target.clone().sub(model.position); d2.y = 0;
        const dist = d2.length();
        let speed = 0;
        if (gulp > 0) gulp = Math.max(0, gulp - dt * 0.5);
        else if (dist > (reach ? 1.2 : 0.6)) {
          d2.normalize();
          model.position.addScaledVector(d2, dt * (reach ? run : walk));
          model.position.x = THREE.MathUtils.clamp(model.position.x, x0 + 3, x0 + ZW - 3);
          model.position.z = THREE.MathUtils.clamp(model.position.z, -ZD / 2 + 3, ZD / 2 - 3);
          model.rotation.y = Math.atan2(d2.x, d2.z);
          speed = reach ? animRun : animWalk;
        } else if (!reach) wander = new V3(x0 + rr(5, 35), 0, rr(-12, 14));
        model.userData.animate(dt, speed, gulp);
        if (st.state === 'play' && reach && dist < 2.4 && gulp <= 0) {
          gulp = 1;
          UI.toast(toast, 2.4);
          Sound.play(sound);
          st.respawn();
        }
      };
    },
  };

  return { create, hazard };
})();
