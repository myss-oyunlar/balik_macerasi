'use strict';

// 8. bölüm: Kanalizasyon. Dört balık dört ayrı tuvaletten kanalizasyona düştü. Sırayla her biri kendi
// tünelinden dört geçitli odaya gelir: Memo açılıp kapanan ızgaralardan atılarak, Pofi kuru bölümde
// şişip yuvarlanarak, Kanat çökmüş boşlukların üstünden süzülerek, Zıpır yürüyüp kolu çekerek.
// Dördü de yerine gelince ortadaki büyük geçit açılır.
const Level8 = (() => {
  const rnd = Art.rnd;
  const ORDER = ['memo', 'pofi', 'kanat', 'zipir'];
  const COLORS = { memo: 0xff8a2a, pofi: 0xffd75a, kanat: 0x4fb0ff, zipir: 0x7ddc6a };
  const S0 = 10.5, S1 = 62;            // tünellerin odaya açıldığı yer ve sonu
  const CH = 1.8, WALK = 4.5;          // kanalın ve yürüme yolunun yarı genişliği

  function create(ctx) {
    const st = new Stage(ctx, { id: 8, music: 'sewer' });
    const B = Props.builder(st);
    const scene = st.scene, W = st.world;
    W.killY = -12;
    scene.background = new THREE.Color(0x0c1410);
    st.airFog = new THREE.Fog(0x0f1a14, 18, 70);
    st.waterFog = new THREE.FogExp2(0x2a4a38, 0.09);
    scene.add(new THREE.HemisphereLight(0x9fd0a8, 0x1a2018, 0.9));

    const brick = Art.std(0xffffff, { map: Props.brickTex('#5f6a5a'), rough: 0.95 });
    const stone = Art.std(0xffffff, { map: Props.stoneTex(), rough: 0.9 });
    const iron = Art.std(0x3a3f44, { metal: 0.7, rough: 0.5 });
    const waterOpts = { deep: 0x1f3a2c, opacity: 0.7 };

    // Tünel koordinatı: s tünel boyunca (odadan dışarı), t yanlara. dir: 'W','N','E','S'
    const DIRS = { W: [-1, 0], E: [1, 0], N: [0, 1], S: [0, -1] };
    const toXZ = (d, s, t) => {
      const [ax, az] = DIRS[d];
      return ax ? [ax * s, t] : [t, az * s];
    };
    // s ve t aralığından dünya kutusu
    const boxST = (d, s0, s1, t0, t1, y0, y1, mat, solid = true) => {
      const [x0, z0] = toXZ(d, s0, t0), [x1, z1] = toXZ(d, s1, t1);
      return B.box(Math.min(x0, x1), y0, Math.min(z0, z1), Math.max(x0, x1), y1, Math.max(z0, z1), mat, solid);
    };
    const waterST = (d, s0, s1, name) => {
      const [x0, z0] = toXZ(d, s0, -CH), [x1, z1] = toXZ(d, s1, CH);
      const ax = Math.min(x0, x1), bx = Math.max(x0, x1), az = Math.min(z0, z1), bz = Math.max(z0, z1);
      const surf = Art.rectWater(bx - ax, bz - az, waterOpts);
      surf.position.set((ax + bx) / 2, 0, (az + bz) / 2);
      scene.add(surf);
      return W.addWaterBox(ax, az, bx, bz, -2.5, 0, { name });
    };

    // Tünel: suların olduğu yerde kanal, boşluklarda (gaps) hiçbir şey yok.
    function tunnel(d, { waters, gaps = [], light = 0x9fd06a }) {
      const solidRanges = [];
      let s = S0;
      const cuts = gaps.slice().sort((a, b) => a[0] - b[0]);
      for (const [g0, g1] of cuts) { if (g0 > s) solidRanges.push([s, g0]); s = g1; }
      if (s < S1) solidRanges.push([s, S1]);
      for (const [a, b] of solidRanges) {
        boxST(d, a, b, -CH, CH, -3.2, -2.5, stone);              // kanal tabanı
        boxST(d, a, b, CH, WALK, -3.2, 0, stone);                // yürüme yolları
        boxST(d, a, b, -WALK, -CH, -3.2, 0, stone);
      }
      for (const [a, b] of waters) waterST(d, a, b, 'kanal');
      // duvarlar ve tavan (boşluklarda da var)
      boxST(d, S0 + 1.5, S1 + 1, WALK, WALK + 0.8, -20, 8, brick);
      boxST(d, S0 + 1.5, S1 + 1, -WALK - 0.8, -WALK, -20, 8, brick);
      boxST(d, S0 + 1.5, S1 + 1, -WALK - 0.8, WALK + 0.8, 8, 8.8, brick);
      boxST(d, S1, S1 + 1, -WALK, WALK, -3.2, 8, brick);
      // borular ve lambalar
      const [px, pz] = toXZ(d, (S0 + S1) / 2, WALK - 0.4);
      const pipe = B.add(new THREE.CylinderGeometry(0.35, 0.35, S1 - S0, 10), Art.std(0x6a5a3a, { metal: 0.5, rough: 0.5 }), px, 6.5, pz, { cast: false });
      if (DIRS[d][0]) pipe.rotation.z = Math.PI / 2; else pipe.rotation.x = Math.PI / 2;
      for (const sl of [24, 46]) {
        const [lx, lz] = toXZ(d, sl, 0);
        B.add(new THREE.SphereGeometry(0.4, 12, 8), new THREE.MeshBasicMaterial({ color: light }), lx, 7.6, lz, { cast: false });
      }
      const [mx, mz] = toXZ(d, 36, 0);
      const l = new THREE.PointLight(light, 120, 40, 1.4);
      l.position.set(mx, 6.5, mz);
      scene.add(l);
      for (const sl of [24, 46]) { const [gx, gz] = toXZ(d, sl, 0); Art.lampGlow(scene, gx, 7.4, gz, { color: light, size: 4, opacity: 0.45 }); }
      // boşlukların altında karanlık çukur
      for (const [g0, g1] of gaps) {
        const [cx, cz] = toXZ(d, (g0 + g1) / 2, 0);
        const sz = DIRS[d][0] ? [g1 - g0, WALK * 2] : [WALK * 2, g1 - g0];
        B.add(new THREE.PlaneGeometry(sz[0], sz[1]), new THREE.MeshBasicMaterial({ color: 0x020302 }), cx, -14, cz, { rx: -Math.PI / 2, cast: false });
      }
      // tünelin sonunda tuvalet borusu
      const [tx, tz] = toXZ(d, S1 - 1.5, 0);
      B.add(new THREE.CylinderGeometry(1.2, 1.2, 8, 16, 1, true), Art.std(0xe8e8e8, { rough: 0.3, side: THREE.DoubleSide }), tx, 4, tz, { cast: false });
      B.add(new THREE.TorusGeometry(1.2, 0.2, 8, 20), Art.std(0xe8e8e8, { rough: 0.3 }), tx, 0.1, tz, { rx: Math.PI / 2 });
      // fareler
      for (let i = 0; i < 2; i++) {
        const [rx, rz] = toXZ(d, rnd(18, 55), (i ? 1 : -1) * 3.6);
        const rat = new THREE.Group();
        rat.position.set(rx, 0, rz);
        rat.rotation.y = rnd(0, 6);
        scene.add(rat);
        B.add(new THREE.CapsuleGeometry(0.35, 0.7, 4, 8), Art.std(0x6a6a6a), 0, 0.35, 0, { parent: rat, rx: Math.PI / 2 });
        B.add(new THREE.SphereGeometry(0.28, 10, 8), Art.std(0x777777), 0, 0.42, 0.7, { parent: rat });
        B.add(new THREE.CylinderGeometry(0.04, 0.02, 1.2, 5), Art.std(0xd9a0a0), 0, 0.2, -0.9, { parent: rat, rx: 1.3 });
      }
    }

    // ---------- tüneller ----------
    // Memo (batı): açılıp kapanan ızgaralar
    tunnel('W', { waters: [[S0, S1]], light: 0xffb36a });
    const grates = [];
    for (const [sx, phase] of [[42, 0], [27, 1.4]]) {
      const g = boxST('W', sx - 0.3, sx + 0.3, -CH, CH, -2.5, 2, iron);
      for (let i = -2; i <= 2; i++) B.add(new THREE.CylinderGeometry(0.08, 0.08, 4.4, 6), iron, 0, 0, i * 0.7, { parent: g });
      g.material = new THREE.MeshStandardMaterial({ color: 0x3a3f44, transparent: true, opacity: 0.15 });
      grates.push({ g, solid: g.userData.solid, phase, home: g.position.y });
    }
    // Pofi (kuzey): ortada kuru bölüm
    tunnel('N', { waters: [[S0, 28], [40, S1]], light: 0xffe06a });
    boxST('N', 28, 40, -CH, CH, -3.2, -0.6, stone);
    for (let i = 0; i < 6; i++) { const [x, z] = toXZ('N', 29 + i * 2, rnd(-1, 1)); B.add(new THREE.DodecahedronGeometry(0.3, 0), stone, x, -0.4, z); }
    // Kanat (doğu): çökmüş iki boşluk
    tunnel('E', { waters: [[S0, 18], [28, 36], [48, S1]], gaps: [[18, 28], [36, 48]], light: 0x6ab8ff });
    // Zıpır (güney): kanalı kesen duvar ve kolla açılan parmaklık
    tunnel('S', { waters: [[S0, 34], [38, S1]], light: 0x8aff7a });
    boxST('S', 34, 38, -CH, CH, -3.2, 0, stone);
    const bars = boxST('S', 21.7, 22.3, -WALK, WALK, -2.5, 8, iron);
    bars.material = new THREE.MeshStandardMaterial({ color: 0x3a3f44, transparent: true, opacity: 0.12 });
    for (let i = -6; i <= 6; i++) B.add(new THREE.CylinderGeometry(0.09, 0.09, 10.5, 6), iron, i * 0.7, 0, 0, { parent: bars });
    const barGate = st.addGate(bars, bars.userData.solid, { slide: new V3(0, 1, 0), dist: 9.5 });
    const [lvx, lvz] = toXZ('S', 30, 3.2);
    B.lever({ x: lvx, y: 0, z: lvz, label: L('Kolu çek: parmaklık açılsın', 'Pull the lever: open the bars'), onPull: () => {
      st.setGate(barGate, true);
      UI.hint(L('Parmaklık açıldı! Tekrar kanala zıpla ve odaya yüz.', 'The bars are open! Leap back into the channel and swim to the room.'), 6);
    } });

    // ---------- dört geçitli oda ----------
    const R = 12;
    const floorMat = Art.std(0xffffff, { map: Props.stoneTex(), rough: 0.9 });
    for (const [sx, sz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) B.box(Math.min(sx * CH, sx * R), -3.2, Math.min(sz * CH, sz * R), Math.max(sx * CH, sx * R), 0, Math.max(sz * CH, sz * R), floorMat);
    for (const d of ['W', 'E', 'N', 'S']) boxST(d, 3.2, 7.5, -CH, CH, -3.2, 0, floorMat);
    // duvarlar (girişler açık)
    const wallM = brick;
    for (const d of ['W', 'E', 'N', 'S']) {
      boxST(d, R, R + 0.8, WALK, R + 0.8, -3.2, 10, wallM);
      boxST(d, R, R + 0.8, -R - 0.8, -WALK, -3.2, 10, wallM);
      boxST(d, S0, R, WALK, WALK + 0.8, 0, 10, wallM);
      boxST(d, S0, R, -WALK - 0.8, -WALK, 0, 10, wallM);
    }
    B.add(new THREE.CylinderGeometry(R + 1, R + 1, 0.6, 32), brick, 0, 10.3, 0, { cast: false });
    W.addBox(-R - 1, 10, -R - 1, R + 1, 10.6, R + 1);
    const hubLight = new THREE.PointLight(0xc8ffd0, 160, 40, 1.3);
    hubLight.position.set(0, 8, 0);
    scene.add(hubLight);
    // geçit havuzları: her biri bir balığa ait, renkli halka ve resimle
    const slots = {};
    ORDER.forEach((k, i) => {
      const d = ['W', 'N', 'E', 'S'][i];
      const w = waterST(d, 7.5, S0 + 0.01, 'geçit');
      w.accepts = (a) => a.kind === k;
      const [cx, cz] = toXZ(d, 9, 0);
      const ring = B.add(new THREE.TorusGeometry(2.1, 0.15, 8, 32), new THREE.MeshStandardMaterial({ color: COLORS[k], emissive: COLORS[k], emissiveIntensity: 0.4 }), cx, 0.05, cz, { rx: Math.PI / 2, cast: false });
      const tex = new THREE.TextureLoader().load(Fish.portraits[k]);
      tex.colorSpace = THREE.SRGBColorSpace;
      const icon = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, transparent: true }));
      icon.position.set(cx, 4, cz);
      icon.scale.setScalar(2.4);
      scene.add(icon);
      slots[k] = { w, ring, icon, done: false };
    });
    // ortadaki büyük ızgara (geçit)
    const centerGrate = B.box(-3.2, -0.4, -3.2, 3.2, 0, 3.2, new THREE.MeshStandardMaterial({ color: 0x4a5056, metalness: 0.7, roughness: 0.4, transparent: true, opacity: 0.85 }));
    for (let i = -4; i <= 4; i++) B.add(new THREE.BoxGeometry(6.4, 0.3, 0.18), iron, 0, 0.1, i * 0.7, { parent: centerGrate });
    const hubGate = st.addGate(centerGrate, centerGrate.userData.solid, { slide: new V3(1, 0, 0), dist: 7 });
    B.add(new THREE.CircleGeometry(3.4, 32), new THREE.MeshBasicMaterial({ color: 0x010201 }), 0, -9, 0, { rx: -Math.PI / 2, cast: false });
    const swirl = Art.bubbles([{ x: 0, y: -8, z: 0, top: 0, spread: 2.5 }], 60, 0.25);
    swirl.visible = false;
    scene.add(swirl); st.updates.push(swirl.userData.update);

    // ---------- balıkların başlangıcı ----------
    const STARTS = { memo: ['W', 0], pofi: ['N', 1], kanat: ['E', 2], zipir: ['S', 3] };
    const startPos = (k) => { const [x, z] = toXZ(STARTS[k][0], S1 - 3, 0); return new V3(x, -1, z); };
    const yawIn = (k) => { const [ax, az] = DIRS[STARTS[k][0]]; return Math.atan2(-ax, -az); };
    st.addFish('memo', startPos('memo'), yawIn('memo'));
    st.cam.dist = 6;

    // ---------- yemler ve inciler ----------
    for (const d of ['W', 'N', 'E', 'S']) for (let s = 14; s < 58; s += 5) { const [x, z] = toXZ(d, s, Math.sin(s) * 0.8); if (!(d === 'E' && ((s > 18 && s < 28) || (s > 36 && s < 48)))) st.addFood(x, -1, z); }
    for (const [a, b] of [[18, 28], [36, 48]]) for (let i = 1; i < 4; i++) { const [x, z] = toXZ('E', a + (b - a) * i / 4, 0); st.addFood(x, 2.5, z); }
    { const [x, z] = toXZ('W', 50, 0); st.addPearl(0, x, -2.1, z); }
    { const [x, z] = toXZ('N', 34, 0); st.addPearl(1, x, 0.1, z); }
    { const [x, z] = toXZ('E', 42, 0); st.addPearl(2, x, 4.5, z); }

    // ---------- akış: sırayla balıklar ----------
    let stage = 0;
    UI.caption('Memo', L('Birkaç saat sonra… Tuvaletteyiz! Biri sifonu çekti: şşşşşş!', 'A few hours later… We\'re in the toilet! Someone flushed: whooosh!'));
    Sound.play('flush');
    st.addZone(() => st.time > 4.5, () => { UI.caption(null); UI.hint(L('Dördümüz de ayrı tuvaletlere düştük. Önce Memo: tünelden dört geçitli odaya yüz!',
      'We each fell into a different toilet. Memo first: swim through the tunnel to the room with four gates!'), 8); });
    st.addZone(() => st.actor.kind === 'memo' && st.actor.pos.x > -50 && st.actor.pos.x < -44, () => UI.hint(L('Izgaralar açılıp kapanıyor. Açıkken {ability} ile hızla atıl!', 'The grates open and close. Dash through with {ability} while they are open!'), 7));
    st.updates.push((dt) => {
      // Memo'nun ızgaraları
      for (const g of grates) {
        const open = ((st.time + g.phase) % 3) < 1.4;
        g.solid.off = open;
        g.g.position.y += ((open ? g.home + 4.4 : g.home) - g.g.position.y) * Math.min(1, dt * 10);
      }
      if (st.state !== 'play') return;
      const k = ORDER[stage];
      const a = st.actor;
      const slot = slots[k];
      if (a.kind === k && a.state === 'swim' && a.water === slot.w && !slot.done) {
        slot.done = true;
        slot.w.noLeap = true;
        slot.ring.material.emissiveIntensity = 2;
        Sound.play('rescue');
        stage++;
        UI.toast(L(`${Fish.KINDS[k].name} geldi! (${stage}/4)`, `${Fish.KINDS[k].name} made it! (${stage}/4)`), 2.5);
        if (stage < 4) {
          const nk = ORDER[stage];
          st.addFish(nk, startPos(nk), yawIn(nk));
          setTimeout(() => {
            st.switchTo(st.team.length - 1);
            st.cam.snap(st.actor);
            Sound.play('flush');
            const msg = {
              pofi: L('Şimdi Pofi! Tünelin ortası kupkuru: kenara zıpla, şiş ({ability}) ve yuvarlanarak öbür kanala geç.',
                'Now Pofi! The middle of the tunnel is bone dry: leap onto the side, puff up ({ability}) and roll over to the other channel.'),
              kanat: L('Şimdi Kanat! Tünel çökmüş: zıpla ve {jump} basılı tutup boşluğun üstünden süzül.',
                'Now Kanat! The tunnel has caved in: leap and hold {jump} to glide over the gap.'),
              zipir: L('Sıra Zıpır\'da! Kanalı bir duvar kesiyor: kenara çık, yürü, kolu çek ({ability}).',
                'Zıpır\'s turn! A wall blocks the channel: climb out, walk, and pull the lever ({ability}).'),
            }[nk];
            UI.hint(msg, 10);
          }, 900);
        } else startEnding();
      }
    });

    // ---------- son: geçit açılır, hep birlikte aşağı ----------
    let end = null;
    function startEnding() {
      st.state = 'cutscene';
      end = { t: 0, from: st.team.map((o) => o.pos.clone()) };
      st.setGate(hubGate, true);
      swirl.visible = true;
      UI.hint(null);
      UI.caption('Memo', L('Dördümüz de geldik!', 'All four of us made it!'));
    }
    const cam = ctx.camera;
    st.updates.push((dt) => {
      if (!end) return;
      end.t += dt;
      const t = end.t;
      cam.position.set(9, 9, 9);
      cam.lookAt(0, -1, 0);
      if (t > 1.5 && t - dt <= 1.5) UI.caption('Memo', L('Geçit açılıyor… Hep birlikte aşağı!', 'The gate is opening… Down we go, all together!'));
      st.team.forEach((o, i) => {
        const k = THREE.MathUtils.clamp((t - 2 - i * 0.2) / 1.2, 0, 1);
        const center = new V3(Math.cos(i * 1.57 + t * 3) * 1.5 * (1 - k), -k * 12, Math.sin(i * 1.57 + t * 3) * 1.5 * (1 - k));
        if (k > 0) { o.pos.lerpVectors(end.from[i], center, Math.min(1, k * 1.4)); o.state = 'air'; o.yaw += dt * 6; }
        o.sync(0);
      });
      if (t > 4 && t - dt <= 4) { UI.fade(true); Sound.play('whoosh'); }
      if (t > 5 && t - dt <= 5) { UI.caption(null); UI.fade(false); st.finish(); }
    });

    st.cam.bounds = [-80, -10, -80, 80, 7.5, 80];
    st.title = L('Kanalizasyon', 'The Sewer');
    st.doneText = L('Dört geçit açıldı! Büyük borudan hep birlikte kayıp gün ışığına, nehre çıktık!',
      'All four gates opened! We slid down the big pipe together, out into the daylight and into the river!');
    return st;
  }

  return { create };
})();
