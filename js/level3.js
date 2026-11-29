'use strict';

// 3. bölüm: Bahçe. Memo borudan bahçedeki küçük havuza düşer. Sulama kovası, el arabası,
// fıskiyeli çimen (karga dikkat!), hortumun fışkırttığı su ve kuş banyosuyla komşunun penceresine,
// Pofi'nin fanusuna ulaşır.
const Level3 = (() => {
  const rnd = Art.rnd;

  function crowModel() {
    const g = new THREE.Group();
    const black = Art.std(0x1d1f26, { rough: 0.5 });
    const body = new THREE.Mesh(new THREE.SphereGeometry(0.9, 16, 12), black);
    body.scale.set(0.8, 0.8, 1.4);
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.5, 14, 10), black);
    head.position.set(0, 0.5, 1.1);
    const beak = new THREE.Mesh(new THREE.ConeGeometry(0.16, 0.6, 8), Art.std(0x3a3a3a));
    beak.rotation.x = Math.PI / 2; beak.position.set(0, 0.45, 1.65);
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.08, 8, 6), new THREE.MeshBasicMaterial({ color: 0xffe066 }));
    eye.position.set(0.28, 0.62, 1.4);
    const eye2 = eye.clone(); eye2.position.x = -0.28;
    const wings = [];
    for (const s of [-1, 1]) {
      const w = new THREE.Group();
      w.position.set(s * 0.6, 0.2, 0);
      const m = new THREE.Mesh(new THREE.BoxGeometry(1.8, 0.08, 1.0), black);
      m.position.x = s * 0.9;
      w.add(m);
      g.add(w);
      wings.push(w);
    }
    const tail = new THREE.Mesh(new THREE.BoxGeometry(0.6, 0.06, 0.9), black);
    tail.position.set(0, 0, -1.4);
    g.add(body, head, beak, eye, eye2, tail);
    g.traverse((o) => { if (o.isMesh) o.castShadow = true; });
    g.userData.wings = wings;
    return g;
  }

  function create(ctx) {
    const st = new Stage(ctx, { id: 3, music: 'garden' });
    const B = Props.builder(st);
    const scene = st.scene, W = st.world;
    W.killY = -6;
    st.airFog = new THREE.Fog(0xd5e9f7, 90, 260);
    scene.background = new THREE.Color(0xbfe0f5);
    B.sky('#5fa8e6', '#e3f3ff');
    B.sun({ pos: [-50, 70, 40], area: 70 });

    // zemin ve yollar
    const ground = B.add(new THREE.PlaneGeometry(260, 260), Art.std(0xffffff, { map: Props.grassTex(), rough: 0.95 }), 0, 0, 0, { rx: -Math.PI / 2, cast: false });
    ground.receiveShadow = true;
    W.addBox(-200, -2, -200, 200, 0, 200);
    const stoneMat = Art.std(0xb9b2a3, { rough: 0.9 });
    for (let i = 0; i < 14; i++) B.add(new THREE.CylinderGeometry(1.1, 1.2, 0.12, 10), stoneMat, -28 + i * 3.6 + rnd(-0.4, 0.4), 0.06, 26 - i * 0.8 + rnd(-0.3, 0.3), { cast: false });

    // Memo'nun evi (arka) ve borunun bahçeye çıktığı yer
    const brick = Art.std(0xffffff, { map: Props.brickTex('#c4704f'), rough: 0.9 });
    B.box(-60, 0, 38, 10, 26, 44, brick, true);
    B.add(new THREE.ConeGeometry(42, 14, 4), Art.std(0xffffff, { map: Props.roofTex(), rough: 0.8 }), -25, 33, 41, { ry: Math.PI / 4, cast: false }).scale.set(1, 1, 0.25);
    const pipeMat = Art.std(0xbfc6cc, { rough: 0.35, metal: 0.2 });
    B.add(new THREE.CylinderGeometry(0.7, 0.7, 26, 16), pipeMat, -38, 13, 37.4);
    B.add(new THREE.TorusGeometry(2.2, 0.7, 12, 24, Math.PI / 2), pipeMat, -38, 2.2, 35.2, { ry: Math.PI / 2 });
    B.add(new THREE.CylinderGeometry(0.7, 0.7, 6, 16), pipeMat, -38, 0.0, 30, { rx: Math.PI / 2 });

    // ---------- havuz (başlangıç) ----------
    const stone = Art.std(0xffffff, { map: Props.stoneTex(), rough: 0.9 });
    B.bowl({ x: -32, z: 22, r: 6, h: 1.8, level: 1.5, mat: stone, wall: 0.6, flare: 0.1, name: 'havuz', opacity: 0.55 });
    B.add(new THREE.CircleGeometry(6, 40), Art.caustics(Art.std(0x6f8a7a, { rough: 0.9 }), { box: [-38, 16, -26, 28], top: 1.5, strength: 1.3 }), -32, 0.17, 22, { rx: -Math.PI / 2, cast: false });
    const padMat = Art.std(0x4c9a3c, { rough: 0.6, side: THREE.DoubleSide });
    for (const [px, pz, s] of [[-29, 19, 1.2], [-35, 24, 1], [-30.5, 25.5, 0.8]]) {
      const pad = B.add(new THREE.CircleGeometry(s, 20, 0.3, Math.PI * 2 - 0.6), padMat, px, 1.53, pz, { rx: -Math.PI / 2, cast: false });
      pad.rotation.z = rnd(0, 6);
    }
    B.add(new THREE.SphereGeometry(0.4, 12, 8), Art.std(0xff9ec7, { rough: 0.5 }), -29, 1.75, 19);
    st.addFish('memo', new V3(-31, 1, 21), -2.4);
    st.cam.dist = 5;

    // ---------- sulama kovası ----------
    const green = Art.std(0x2e9e6b, { rough: 0.35, metal: 0.3 });
    const CAN = { x: -23.5, z: 15.5 };
    B.bowl({ x: CAN.x, z: CAN.z, r: 1.4, h: 2.6, level: 2.2, mat: green, flare: 0, name: 'sulama kovası' });
    B.add(new THREE.CylinderGeometry(0.15, 0.25, 3.2, 10), green, CAN.x + 1.9, 2.0, CAN.z, { rz: -0.9 });
    B.add(new THREE.TorusGeometry(1.2, 0.12, 8, 20, Math.PI), green, CAN.x, 2.6, CAN.z, { ry: Math.PI / 2 });

    // ---------- el arabası (yağmur suyuyla dolu) ----------
    const barrowMat = Art.std(0xd84a3a, { rough: 0.45, metal: 0.3 });
    B.trough({ x0: -18.5, z0: 6.5, x1: -13.5, z1: 9.5, y: 2.2, h: 1.2, level: 1.0, mat: barrowMat, name: 'el arabası' });
    B.add(new THREE.TorusGeometry(0.8, 0.25, 10, 20), Art.std(0x222222, { rough: 0.8 }), -12.6, 0.8, 8, { ry: Math.PI / 2 });
    for (const zz of [6.8, 9.2]) B.add(new THREE.CylinderGeometry(0.12, 0.12, 4.5, 8), Art.std(0x8a6a3a), -20.5, 1.5, zz, { rz: 1.2 });
    W.addCyl(-12.6, 8, 0.9, 0, 1.6);

    // ---------- fıskiye ----------
    B.puddle(-4, 0, 2.4);
    B.cyl(-4, 0, 0.35, 0, 0.9, Art.std(0x2a6fd6, { metal: 0.4, rough: 0.3 }));
    const head = B.add(new THREE.CylinderGeometry(0.2, 0.35, 0.4, 10), Art.std(0xdddddd, { metal: 0.7, rough: 0.2 }), -4, 1.05, 0);
    const SPR = { x: -4, z: 0, r: 9, a: 0 };
    const sprN = 220;
    const sprPos = new Float32Array(sprN * 3), sprSeed = [];
    for (let i = 0; i < sprN; i++) sprSeed.push({ t: Math.random(), d: rnd(-0.18, 0.18), s: rnd(0.6, 1) });
    const sprGeo = new THREE.BufferGeometry();
    sprGeo.setAttribute('position', new THREE.BufferAttribute(sprPos, 3));
    const spray = new THREE.Points(sprGeo, new THREE.PointsMaterial({ color: 0xe8f8ff, size: 0.18, map: Art.glow(), transparent: true, depthWrite: false }));
    spray.frustumCulled = false;
    scene.add(spray);
    // fıskiyenin ıslattığı dilim: oradaki balık kurumaz
    const wetMark = B.add(new THREE.CircleGeometry(SPR.r, 32, -0.45, 0.9), new THREE.MeshBasicMaterial({ color: 0x3a8fc8, transparent: true, opacity: 0.18, depthWrite: false }), -4, 0.04, 0, { rx: -Math.PI / 2, cast: false });
    st.wetZones.push((p) => {
      const dx = p.x - SPR.x, dz = p.z - SPR.z, d = Math.hypot(dx, dz);
      return p.y < 2 && d < SPR.r && Math.abs(angleDiff(Math.atan2(dz, dx), SPR.a)) < 0.5;
    });
    st.updates.push((dt) => {
      SPR.a = Math.sin(st.time * 0.5) * 2.4 + 0.2;
      head.rotation.y = -SPR.a;
      wetMark.rotation.z = SPR.a;
      for (let i = 0; i < sprN; i++) {
        const s = sprSeed[i];
        s.t += dt * 0.9 * s.s;
        if (s.t > 1) s.t -= 1;
        const a = SPR.a + s.d, dist = s.t * SPR.r * s.s;
        sprPos[i * 3] = SPR.x + Math.cos(a) * dist;
        sprPos[i * 3 + 1] = 1.2 + Math.sin(s.t * Math.PI) * 2.6;
        sprPos[i * 3 + 2] = SPR.z + Math.sin(a) * dist;
      }
      sprGeo.attributes.position.needsUpdate = true;
    });

    // ---------- birikintiler ve hortum ----------
    B.puddle(5, -4, 1.8);
    B.puddle(12, -9, 2.2);
    const hoseMat = Art.std(0x2fae4a, { rough: 0.5 });
    for (let i = 0; i < 5; i++) B.add(new THREE.TorusGeometry(1.3 - i * 0.05, 0.18, 8, 24), hoseMat, 16, 0.2 + i * 0.32, -12, { rx: Math.PI / 2 });
    B.add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([new V3(16, 0.2, -10.7), new V3(14.5, 0.15, -9.6), new V3(12.6, 0.25, -9.2), new V3(12, 0.5, -9)]), 20, 0.18, 8), hoseMat, 0, 0, 0);
    const BATH = { x: 22, z: -21, y: 7.4 };
    const boost = new V3(9.5, 26, -11);
    B.stream({ x: 12, z: -9, r: 0.75, y0: -0.2, y1: 1.6, boost, visual: false, name: 'hortum' });
    B.arc(new V3(12, 0.6, -9), new V3(BATH.x - 0.6, BATH.y + 0.9, BATH.z + 0.6), 9.5, 0.2);
    const nozzleSpray = Art.bubbles([{ x: 12, y: 0.3, z: -9, top: 1.8, spread: 0.4 }], 30, 0.14);
    scene.add(nozzleSpray); st.updates.push(nozzleSpray.userData.update);

    // ---------- kuş banyosu ----------
    B.cyl(BATH.x, BATH.z, 0.7, 0, BATH.y, stone, true, { rTop: 0.5 });
    B.cyl(BATH.x, BATH.z, 1.6, 0, 0.5, stone, true);
    B.bowl({ x: BATH.x, z: BATH.z, y: BATH.y, r: 2.2, h: 0.9, level: 0.9, mat: stone, wall: 0.3, flare: 0.2, name: 'kuş banyosu' });

    // ---------- komşunun evi ve pencere ----------
    const WZ = -30, WIN = { x0: 19, x1: 29, y0: 9, y1: 17 };
    const facade = Art.std(0xffffff, { map: Props.brickTex('#d9a066'), rough: 0.9 });
    B.box(-60, 0, WZ - 1, WIN.x0, 30, WZ, facade);
    B.box(WIN.x1, 0, WZ - 1, 70, 30, WZ, facade);
    B.box(WIN.x0, 0, WZ - 1, WIN.x1, WIN.y0, WZ, facade);
    B.box(WIN.x0, WIN.y1, WZ - 1, WIN.x1, 30, WZ, facade);
    B.add(new THREE.ConeGeometry(70, 16, 4), Art.std(0xffffff, { map: Props.roofTex('#6f8fa8'), rough: 0.8 }), 5, 37, WZ - 10, { ry: Math.PI / 4, cast: false }).scale.set(1, 1, 0.3);
    const white = Art.std(0xf7f7f7, { rough: 0.5 });
    B.box(WIN.x0 - 0.5, WIN.y0 - 0.8, WZ - 0.2, WIN.x1 + 0.5, WIN.y0, WZ + 2.8, white);
    B.box(WIN.x0 - 0.5, WIN.y1, WZ - 1.2, WIN.x1 + 0.5, WIN.y1 + 0.5, WZ + 0.2, white, false);
    for (const x of [WIN.x0 - 0.5, WIN.x1]) B.box(x, WIN.y0, WZ - 1.2, x + 0.5, WIN.y1, WZ + 0.2, white, false);
    // diğer pencereler ve kapı (dekor)
    for (const [x, y] of [[-30, 9], [-10, 9], [-30, 20], [-10, 20], [44, 20], [24, 21.5]]) {
      B.add(new THREE.PlaneGeometry(7, 6), new THREE.MeshStandardMaterial({ color: 0x9fc9e8, roughness: 0.1, metalness: 0.3, emissive: 0x223344 }), x, y + 3, WZ + 0.02, { cast: false });
      B.add(new THREE.BoxGeometry(7.6, 0.4, 0.6), white, x, y - 0.1, WZ + 0.3);
    }
    B.add(new THREE.BoxGeometry(5, 9, 0.3), Art.std(0x2f6f73, { rough: 0.6 }), 44, 4.5, WZ + 0.15);
    // dış saksı (oluk gibi, su dolu)
    // geniş, su dolu çiçek saksısı; çiçekler kenarlarda
    B.trough({ x0: WIN.x0 + 1, z0: WZ + 0.3, x1: WIN.x1 - 1, z1: WZ + 2.5, y: WIN.y0, h: 1.0, level: 0.85, mat: Art.std(0x8b5a3c, { rough: 0.8 }), name: 'saksı', deep: 0x3b4a2a });
    for (const fx of [WIN.x0 + 1.6, WIN.x1 - 1.6]) B.flowers(fx, WZ + 1.4, 4, 0.4, WIN.y0 + 1.0);
    // içerisi: Pofi'nin fanusu
    const inside = Art.std(0xf0e2cf, { rough: 0.9 });
    B.box(WIN.x0 - 4, WIN.y0 - 2, WZ - 14, WIN.x1 + 4, WIN.y0 - 1.5, WZ - 1, Art.std(0xffffff, { map: Props.plankTex('#a8754a') }));
    B.add(new THREE.PlaneGeometry(18, 12), inside, 24, WIN.y0 + 4, WZ - 12, { cast: false });
    // içerideki alçak raf: fanus pencere kenarının altında, saksıdan aşağı zıplanır
    B.box(WIN.x0, WIN.y0 - 3, WZ - 4.5, WIN.x1, WIN.y0 - 1.8, WZ - 1, Art.std(0xc9a77a, { rough: 0.6 }));
    const lamp = new THREE.PointLight(0xffd9a0, 60, 20, 1.6);
    lamp.position.set(24, WIN.y1 + 1, WZ - 6);
    scene.add(lamp);
    B.bowl({ x: 24, z: WZ - 2.8, y: WIN.y0 - 1.8, r: 1.6, h: 3, level: 2.5, glass: true, name: 'fanus' });
    st.addFriend('pofi', new V3(24, WIN.y0 - 0.3, WZ - 2.8), Math.PI * 0.2, () => {
      st.updates.push(() => { if (!st.finishAt) st.finishAt = st.time + 3; if (st.time > st.finishAt) st.finish(); });
    });

    // ---------- karga ----------
    const crow = crowModel();
    const perch = new V3(-6, 4.4, -18);
    crow.position.copy(perch);
    scene.add(crow);
    B.fence(-48, -18, 10, -18, 4);
    const shadow = B.add(new THREE.CircleGeometry(1.2, 24), new THREE.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: 0, depthWrite: false }), 0, 0.05, 0, { rx: -Math.PI / 2, cast: false });
    let landT = 0, swoop = -1, target = new V3();
    st.updates.push((dt) => {
      const a = st.actor;
      const onLawn = a.state === 'land' && !a.wetGround && a.pos.x < 12 && a.pos.z > -18;
      landT = onLawn ? landT + dt : Math.max(0, landT - dt * 2);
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
          if (a.state === 'land' && a.pos.distanceTo(target) < 2.2) { UI.toast('Gak! Karga az kalsın yakalıyordu!', 2); st.respawn(); }
        }
        if (swoop > 2.6) { swoop = -1; landT = 0; shadow.material.opacity = 0; }
      } else {
        crow.position.lerp(perch, Math.min(1, dt * 2));
        crow.rotation.set(0, Math.sin(st.time * 0.7) * 0.6, 0);
      }
      const fl = swoop >= 0 ? Math.sin(st.time * 18) * 0.6 : 0.05 * Math.sin(st.time * 2);
      crow.userData.wings[0].rotation.z = fl; crow.userData.wings[1].rotation.z = -fl;
    });

    // ---------- dekor ----------
    B.box(-42, 0, -16, -32, 8, -8, Art.std(0xffffff, { map: Props.plankTex('#8a5a3a') }));
    B.add(new THREE.ConeGeometry(8, 3.5, 4), Art.std(0x5a3a2a), -37, 9.7, -12, { ry: Math.PI / 4 });
    B.tree(30, 12, 1.2); B.tree(-48, 4, 1); B.tree(40, -8, 0.9); B.tree(-8, 30, 0.8);
    B.bush(-20, -10, 1.2); B.bush(4, 14, 1); B.bush(28, -4, 1.1); B.bush(-44, 18, 1);
    B.flowers(-24, -6, 14, 3); B.flowers(8, 20, 12, 3); B.flowers(32, 2, 10, 2.5);
    // bahçe cücesi
    const gnome = new THREE.Group();
    gnome.position.set(-10, 0, 14);
    scene.add(gnome);
    B.add(new THREE.CylinderGeometry(0.5, 0.7, 1.4, 12), Art.std(0x2b6cd1), 0, 0.7, 0, { parent: gnome });
    B.add(new THREE.SphereGeometry(0.45, 12, 10), Art.std(0xf2c7a5), 0, 1.7, 0, { parent: gnome });
    B.add(new THREE.ConeGeometry(0.5, 1.2, 12), Art.std(0xd62828), 0, 2.6, 0, { parent: gnome });
    B.add(new THREE.SphereGeometry(0.42, 10, 8), Art.std(0xffffff), 0, 1.45, 0.2, { parent: gnome });
    W.addCyl(-10, 14, 0.7, 0, 3);
    // arkadaki gizli birikinti
    B.puddle(-44, -24, 1.7);

    // ---------- yemler ve inciler ----------
    st.addFoodArc([-27.5, 3, 18.8], [CAN.x + 0.8, 3.4, CAN.z + 0.6], 3, 1);
    st.addFood(CAN.x, 1.2, CAN.z);
    st.addFoodArc([CAN.x + 1.5, 4.2, CAN.z - 1.5], [-16.5, 4.4, 8.5], 3, 1);
    st.addFood(-16, 2.8, 8); st.addFood(-14.5, 2.8, 7.5);
    for (let i = 0; i < 4; i++) st.addFood(-12 + i * 2, 0.6, 6 - i * 1.5);
    st.addFood(-4, 0.35, 1.8); st.addFood(-2.3, 0.35, -1);
    st.addFoodArc([-2, 2.5, -1], [4.5, 2, -3.8], 3, 1.4);
    st.addFoodArc([6.5, 2.5, -5], [11.5, 2.2, -8.6], 3, 1.4);
    for (let i = 1; i <= 5; i++) { const t = i / 6; st.addFood(12 + (BATH.x - 12) * t, 0.6 + (BATH.y + 0.9 - 0.6) * t + Math.sin(t * Math.PI) * 9.5, -9 + (BATH.z + 9) * t); }
    st.addFood(BATH.x + 1, BATH.y + 0.6, BATH.z);
    st.addFoodArc([BATH.x + 0.5, 10.5, BATH.z - 2], [24, 11, WZ + 1.2], 3, 1);
    st.addFood(22, 9.5, WZ + 1.4); st.addFood(26, 9.5, WZ + 1.4);
    st.addPearl(0, -35, 0.55, 25);
    st.addPearl(1, CAN.x, 0.6, CAN.z);
    st.addPearl(2, -44, 0.35, -24);

    // ---------- ipuçları ----------
    const H = (tpl, s = 7) => () => UI.hint(tpl, s);
    st.addZone(() => st.time > 0.8, H('Bahçedesin! Komşunun penceresinde bir fanus var… Pofi orada olabilir mi?', 7));
    st.addZone((p, a) => a.state === 'swim' && a.water.name === 'el arabası', H('Çimende fıskiyenin ıslattığı yerde kurumazsın. Kargaya dikkat: yerde fazla oyalanma!', 8));
    st.addZone((p, a) => a.state === 'swim' && a.water.name === 'hortum', H('Hortumun fışkırttığı suya gir ve {jump} tuşunu basılı tut!', 7));
    st.addZone((p, a) => a.state === 'swim' && a.water.name === 'kuş banyosu', H('Şimdi penceredeki saksıya zıpla!', 5));
    st.addZone((p, a) => a.state === 'swim' && a.water.name === 'saksı', H('Fanusta biri var! Hadi yanına zıpla!', 5));

    st.cam.bounds = [-200, 0.5, -200, 200, 200, 200];
    st.title = 'Bahçe';
    st.doneText = 'Pofi kurtuldu! Artık iki arkadaş birlikte. Sırada Pofi\'nin evinden kaçmak var.';
    return st;
  }

  return { create };
})();
