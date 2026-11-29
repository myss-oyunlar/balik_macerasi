'use strict';

// 7. bölüm: Dört akvaryum. Parti salonunda masada dört akvaryum, her birinin önünde su dolu bir bardak var.
// Her akvaryuma bir balık girmeli; giren balığın üstüne kapak kapanır, başkası oraya giremez.
// Dördü de yerleşince balıklar bardaklara atlar, misafirler bardakları kapıp içer… Ekran kararır.
const Level7 = (() => {
  const rnd = Art.rnd;

  function arm() {
    const g = new THREE.Group();
    const skin = Art.std(0xf1c7a5, { rough: 0.7 });
    const sleeve = new THREE.Mesh(new THREE.CylinderGeometry(0.75, 0.8, 7, 14), Art.std([0x3f6fd8, 0xd84a6a, 0x2fa36b, 0xf0a020][(Math.random() * 4) | 0], { rough: 0.8 }));
    sleeve.position.y = 5.5;
    const fore = new THREE.Mesh(new THREE.CapsuleGeometry(0.55, 2.5, 4, 12), skin);
    fore.position.y = 1.4;
    const hand = new THREE.Mesh(new THREE.SphereGeometry(0.85, 14, 12), skin);
    hand.scale.set(1, 0.8, 1.2);
    g.add(sleeve, fore, hand);
    g.traverse((o) => { if (o.isMesh) o.castShadow = true; });
    return g;
  }

  function create(ctx) {
    const st = new Stage(ctx, { id: 7, music: 'party' });
    const B = Props.builder(st);
    const scene = st.scene, W = st.world;
    W.killY = -6;
    scene.background = new THREE.Color(0x2a1a3a);
    const R = { x0: -30, x1: 30, z0: -20, z1: 20, h: 22 };

    // ---------- ışıklar ----------
    scene.add(new THREE.HemisphereLight(0xffe8ff, 0x3a2a40, 1.3));
    const key = new THREE.DirectionalLight(0xfff0e0, 1.6);
    key.position.set(10, 40, 30);
    key.castShadow = true;
    key.shadow.mapSize.set(2048, 2048);
    Object.assign(key.shadow.camera, { left: -35, right: 35, top: 30, bottom: -30, near: 5, far: 120 });
    key.shadow.bias = -0.0004; key.shadow.normalBias = 0.05;
    scene.add(key, key.target);
    const colors = [0xff4fa8, 0x4fc3ff, 0xffd84f, 0x7dff7a];
    const spots = colors.map((c, i) => {
      const l = new THREE.PointLight(c, 120, 40, 1.5);
      l.position.set(-18 + i * 12, 16, 6);
      scene.add(l);
      // renkli ışığın etrafında hale; ışıkla birlikte dolaşır
      l.add(Art.lampGlow(scene, 0, 0, 0, { color: c, size: 7, opacity: 0.35 }));
      return l;
    });

    // ---------- salon ----------
    B.add(new THREE.PlaneGeometry(60, 40), Art.std(0xffffff, { map: Props.plankTex('#6b3f2a'), rough: 0.4 }), 0, 0, 0, { rx: -Math.PI / 2, cast: false });
    W.addBox(-80, -2, -60, 80, 0, 60);
    const wall = Art.std(0x6a3d7a, { rough: 0.8 });
    B.add(new THREE.PlaneGeometry(60, R.h), wall, 0, R.h / 2, R.z0, { cast: false });
    B.add(new THREE.PlaneGeometry(40, R.h), wall, R.x0, R.h / 2, 0, { ry: Math.PI / 2, cast: false });
    B.add(new THREE.PlaneGeometry(40, R.h), wall, R.x1, R.h / 2, 0, { ry: -Math.PI / 2, cast: false });
    B.add(new THREE.PlaneGeometry(60, R.h), wall, 0, R.h / 2, R.z1, { ry: Math.PI, cast: false });
    B.add(new THREE.PlaneGeometry(60, 40), Art.std(0x3a2348, { rough: 1 }), 0, R.h, 0, { rx: Math.PI / 2, cast: false });
    W.addBox(R.x0 - 1, 0, R.z0, R.x0, R.h, R.z1);
    W.addBox(R.x1, 0, R.z0, R.x1 + 1, R.h, R.z1);
    W.addBox(R.x0, 0, R.z0 - 1, R.x1, R.h, R.z0);
    W.addBox(R.x0, 0, R.z1, R.x1, R.h, R.z1 + 1);
    W.addBox(R.x0 - 1, R.h, R.z0 - 1, R.x1 + 1, R.h + 1, R.z1 + 1);   // tavan: Zıpır duvardan tırmanınca burada durur
    // pankart
    B.add(new THREE.PlaneGeometry(26, 3.6), new THREE.MeshStandardMaterial({ map: Art.canvasTex(1024, 140, (g, w, h) => {
      g.fillStyle = '#ffd84f'; g.fillRect(0, 0, w, h);
      g.fillStyle = '#c2185b'; g.font = 'bold 96px Trebuchet MS, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
      g.fillText(L('İYİ Kİ DOĞDUN!', 'HAPPY BIRTHDAY!'), w / 2, h / 2 + 6);
    }), emissive: 0x332200 }), 0, 17, R.z0 + 0.1, { cast: false });
    // flama dizileri
    for (const z of [-10, 0, 10]) {
      for (let i = 0; i < 20; i++) {
        const tri = new THREE.Shape([new THREE.Vector2(-0.8, 0), new THREE.Vector2(0.8, 0), new THREE.Vector2(0, -1.4)]);
        B.add(new THREE.ShapeGeometry(tri), new THREE.MeshStandardMaterial({ color: colors[i % 4], side: THREE.DoubleSide }), -28.5 + i * 3, 19.5 - Math.sin(i / 19 * Math.PI) * 1.5, z, { cast: false });
      }
    }
    // disko topu
    const disco = B.add(new THREE.IcosahedronGeometry(1.6, 2), new THREE.MeshStandardMaterial({ color: 0xffffff, metalness: 1, roughness: 0.15, flatShading: true, envMap: Art.env, envMapIntensity: 2 }), 0, 18, 4, { cast: false });
    B.add(new THREE.CylinderGeometry(0.04, 0.04, 3, 6), Art.std(0x999999), 0, 20.5, 4, { cast: false });
    // balonlar
    const balloons = [];
    for (let i = 0; i < 14; i++) {
      const b = new THREE.Group();
      b.position.set(rnd(-27, 27), rnd(11, 17), rnd(-18, 18));
      scene.add(b);
      B.add(new THREE.SphereGeometry(1.1, 18, 14), Art.std(colors[i % 4], { rough: 0.25 }), 0, 0, 0, { parent: b }).scale.set(1, 1.2, 1);
      const line = new THREE.Line(new THREE.BufferGeometry().setFromPoints([new V3(0, -1.3, 0), new V3(0, -6, 0)]), new THREE.LineBasicMaterial({ color: 0xffffff }));
      b.add(line);
      balloons.push({ b, y: b.position.y, ph: rnd(0, 6) });
    }

    // ---------- masa, akvaryumlar ve bardaklar ----------
    const cloth = Art.std(0xffffff, { rough: 0.9 });
    B.box(-24, 5.6, -8, 24, 6, -1, cloth);
    // yere kadar inen pembe masa örtüsü (Zıpır buna tırmanabilir)
    B.box(-24, 0, -8, 24, 5.6, -1, Art.std(0xf4b8d0, { rough: 0.95 }));
    const tankX = [-15, -5, 5, 15];
    const tanks = tankX.map((x, i) => {
      const w = B.tank({ x0: x - 2.6, z0: -7.4, x1: x + 2.6, z1: -4, y: 6.4, h: 2.4, level: 2.0, name: 'akvaryum ' + (i + 1), plants: i % 2 === 0 });
      // her akvaryumun numarası
      B.add(new THREE.PlaneGeometry(1.1, 1.1), new THREE.MeshBasicMaterial({ map: Art.canvasTex(64, 64, (g) => {
        g.fillStyle = '#' + new THREE.Color(colors[i]).getHexString(); g.beginPath(); g.arc(32, 32, 30, 0, 7); g.fill();
        g.fillStyle = '#222'; g.font = 'bold 44px Trebuchet MS, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(String(i + 1), 32, 35);
      }), transparent: true }), x, 7.2, -3.75, { cast: false });
      // kapak (biri girince kapanır)
      const lid = B.box(x - 2.8, 8.8, -7.6, x + 2.8, 9.0, -3.8, Art.glass(0xbfe8ff, 0.45), true, { cast: false });
      lid.visible = false;
      lid.userData.solid.off = true;
      w.lid = lid;
      w.owner = null;
      w.accepts = (a) => !w.owner || w.owner === a;
      return w;
    });
    // bardaklar (sadece görüntü; sonda balıklar içine atlar)
    const cups = tankX.map((x) => {
      const g = new THREE.Group();
      g.position.set(x, 6, -2.2);
      scene.add(g);
      const glass = new THREE.Mesh(new THREE.CylinderGeometry(0.85, 0.65, 2.2, 24, 1, true), Art.glass(0xe8fbff, 0.25));
      glass.position.y = 1.1;
      const water = new THREE.Mesh(new THREE.CylinderGeometry(0.8, 0.65, 1.7, 24), Art.waterVolumeMaterial(0x7fd6f0, 0.4));
      water.position.y = 0.9;
      g.add(glass, water);
      return g;
    });
    // pasta
    B.cyl(0, 3, 2.2, 6, 7.6, Art.std(0xfff0e0, { rough: 0.6 }), true);
    B.cyl(0, 3, 1.5, 7.6, 8.8, Art.std(0xff9ec7, { rough: 0.6 }), true);
    for (let i = 0; i < 5; i++) {
      B.add(new THREE.CylinderGeometry(0.07, 0.07, 0.8, 6), Art.std(colors[i % 4]), Math.cos(i * 1.26) * 0.9, 9.2, 3 + Math.sin(i * 1.26) * 0.9);
      B.add(new THREE.SphereGeometry(0.12, 8, 6), new THREE.MeshBasicMaterial({ color: 0xffcc66 }), Math.cos(i * 1.26) * 0.9, 9.7, 3 + Math.sin(i * 1.26) * 0.9, { cast: false });
    }

    // ---------- meyve suyu kâsesi (başlangıç) ve buz kovaları ----------
    B.cyl(0, 6, 1.6, 0, 7.2, Art.std(0xd9c27a, { metal: 0.6, rough: 0.3 }), true, { rTop: 0.8 });
    B.bowl({ x: 0, z: 6, y: 7.2, r: 2.8, h: 1.8, level: 1.6, glass: true, name: 'kâse' });
    for (let i = 0; i < 6; i++) B.add(new THREE.SphereGeometry(0.35, 10, 8), Art.std([0xff7043, 0xffeb3b, 0xe53935][i % 3]), rnd(-1.8, 1.8), 8.75, 6 + rnd(-1.8, 1.8), { cast: false });
    const kinds = ['memo', 'pofi', 'kanat', 'zipir'];
    kinds.forEach((k, i) => st.addFish(k, new V3(-1.2 + (i % 2) * 2.4, 8.2, 5 + (i > 1 ? 1.8 : 0)), Math.PI));
    for (const [x, z] of [[-14, 2.2], [-7, 1.2], [7, 1.2], [14, 2.2]]) {
      B.cyl(x, z, 0.7, 0, 5.8, Art.std(0xc0c0c0, { metal: 0.9, rough: 0.2 }), true, { rTop: 0.5 });
      B.bowl({ x, z, y: 5.8, r: 1.5, h: 2.4, level: 2.0, mat: Art.std(0xd0d6db, { metal: 0.9, rough: 0.15 }), name: 'buz kovası', flare: 0.1 });
      for (let i = 0; i < 4; i++) B.add(new THREE.BoxGeometry(0.6, 0.6, 0.6), new THREE.MeshPhysicalMaterial({ color: 0xe8f8ff, transmission: 0, transparent: true, opacity: 0.7, roughness: 0.1 }), x + rnd(-0.8, 0.8), 7.85, z + rnd(-0.8, 0.8), { cast: false });
    }
    // köşedeki çiçek vazosu (sadece Kanat süzülerek ulaşır)
    B.cyl(-25, 14, 1.2, 0, 6, Art.std(0x5a3a2a), true);
    B.bowl({ x: -25, z: 14, y: 6, r: 1.3, h: 2.6, level: 2.2, glass: true, name: 'vazo' });
    B.flowers(-25, 14, 6, 0.6, 8.6);

    // ---------- yemler ve inciler ----------
    st.addFoodArc([-2.8, 10.5, 5], [-8.8, 10, 2.6], 3, 1);
    st.addFoodArc([2.8, 10.5, 5], [8.8, 10, 2.6], 3, 1);
    tankX.forEach((x) => { st.addFood(x - 1, 8, -5.6); st.addFood(x + 1, 8.6, -5.6); });
    st.addFoodArc([-10.5, 10, 0.5], [-14, 10.5, -3], 2, 1);
    st.addFoodArc([-9.5, 10, 0.5], [-6, 10.5, -3], 2, 1);
    st.addFoodArc([10.5, 10, 0.5], [14, 10.5, -3], 2, 1);
    st.addFoodArc([9.5, 10, 0.5], [6, 10.5, -3], 2, 1);
    st.addPearl(0, -14, 6.25, 2.2);
    st.addPearl(1, 14, 6.25, 2.2);
    st.addPearl(2, -25, 6.5, 14);

    // ---------- kural: bir akvaryuma bir balık ----------
    let filled = 0;
    st.updates.push(() => {
      for (const w of tanks) {
        if (w.owner) continue;
        const a = st.team.find((o) => o.state === 'swim' && o.water === w);
        if (!a) continue;
        w.owner = a;
        w.noLeap = true;
        w.lid.visible = true;
        w.lid.userData.solid.off = false;
        filled++;
        Sound.play('gate');
        const left = 4 - filled;
        UI.toast(L(`${Fish.KINDS[a.kind].name} ${w.name.split(' ')[1]}. akvaryuma yerleşti!`, `${Fish.KINDS[a.kind].name} settled into aquarium ${w.name.split(' ')[1]}!`), 2.2);
        if (left > 0) {
          UI.hint(L(`Kapak kapandı. ${left} balık kaldı: {switch} ile başka bir balığa geç.`, `The lid closed. ${left} fish to go: press {switch} to switch to another fish.`), 6);
          const next = st.team.findIndex((o) => !tanks.some((t) => t.owner === o));
          if (next >= 0) setTimeout(() => st.switchTo(next), 600);
        }
      }
      if (filled === 4 && st.state === 'play') startCutscene();
    });

    // ---------- son sahne ----------
    let cut = null;
    const arms = [];
    function startCutscene() {
      st.state = 'cutscene';
      cut = { t: 0, from: tanks.map((w) => w.owner.pos.clone()) };
      UI.hint(null);
      UI.caption('Memo', L('Dördümüz de yerleştik! Şimdi hep birlikte… bardaklara!', 'All four of us are in! Now all together… into the glasses!'));
      Sound.play('rescue');
      for (const w of tanks) { w.lid.visible = false; }
      for (let i = 0; i < 4; i++) {
        const a = arm();
        a.position.set(tankX[i] + rnd(-0.5, 0.5), 28, 2);
        scene.add(a);
        arms.push(a);
      }
    }
    const cam = ctx.camera;
    st.updates.push((dt) => {
      for (const b of balloons) { b.ph += dt; b.b.position.y = b.y + Math.sin(b.ph) * 0.4; b.b.rotation.z = Math.sin(b.ph * 0.7) * 0.1; }
      disco.rotation.y += dt * 0.6;
      spots.forEach((l, i) => { l.position.x = Math.sin(st.time * 0.7 + i * 1.6) * 20; l.position.z = Math.cos(st.time * 0.5 + i) * 10; });
      if (!cut) return;
      cut.t += dt;
      const t = cut.t;
      cam.position.set(0, 13, 17);
      cam.lookAt(0, 7, -3);
      // 0-2 sn: balıklar akvaryumdan bardaklara atlar
      tanks.forEach((w, i) => {
        const a = w.owner;
        const k = THREE.MathUtils.clamp((t - 0.8 - i * 0.25) / 1.0, 0, 1);
        const cupTop = cups[i].getWorldPosition(new V3()).add(new V3(0, 1.5, 0));
        if (k > 0 && k < 1) {
          a.pos.lerpVectors(cut.from[i], cupTop, k);
          a.pos.y += Math.sin(k * Math.PI) * 3;
          a.state = 'air';
          if (k > 0.97 && !a.splashed) { a.splashed = true; st.world.splash(cupTop.x, cupTop.y, cupTop.z, 0.5); Sound.play('splash'); }
        } else if (k >= 1) {
          a.pos.copy(cups[i].getWorldPosition(new V3())).add(new V3(0, 1.0, 0));
          a.state = 'swim';
        }
        a.model.root.visible = true;
      });
      if (t > 2.8 && t - dt <= 2.8) UI.caption('Memo', L('Eyvah! Misafirler bardakları kaptı…', 'Uh-oh! The guests grabbed the glasses…'));
      // 3-5.5 sn: eller iner, bardakları alır, yukarı kaldırır
      arms.forEach((arm, i) => {
        const cup = cups[i];
        const fish = tanks[i].owner;
        const down = THREE.MathUtils.clamp((t - 3 - i * 0.15) / 0.8, 0, 1);
        const up = THREE.MathUtils.clamp((t - 4 - i * 0.15) / 1.4, 0, 1);
        const y = 28 - down * 19.5 + up * 18;
        arm.position.y = y;
        arm.position.z = 2 - down * 3.8;
        arm.rotation.x = -0.25;
        if (up > 0) {
          cup.position.y = 6 + up * 18;
          cup.rotation.x = up * 0.8;
          fish.pos.copy(cup.getWorldPosition(new V3())).add(new V3(0, 1.0, 0));
        }
      });
      for (const w of tanks) w.owner.sync(0);
      if (t > 4.6 && t - dt <= 4.6) { UI.caption('', L('Glu glu glu!', 'Gulp gulp gulp!')); Sound.play('gulp'); }
      // 6 sn: ekran kararır, 5 saniye karanlık
      if (t > 6 && t - dt <= 6) { UI.fade(true); UI.caption('', '…'); Sound.stopMusic(); }
      if (t > 8.5 && t - dt <= 8.5) UI.caption('', L('… birkaç saat sonra …', '… a few hours later …'));
      if (t > 11 && t - dt <= 11) { UI.caption(null); st.finish(); }
    });

    st.addZone(() => st.time > 0.8, () => UI.hint(L('Dört akvaryum, dört balık! Her akvaryuma bir balık girsin. Giren balığın üstüne kapak kapanır, oradan çıkamaz.',
      'Four aquariums, four fish! One fish goes into each aquarium. A lid closes over each one, and it can\'t get out again.'), 10));
    st.addZone((p, a) => a.kind === 'kanat' && a.state === 'swim' && a.water.name === 'buz kovası', () => UI.hint(L('Kanat: köşedeki vazoda bir inci parlıyor. Süzülerek ulaşabilirsin!', 'Kanat: a pearl is shining in the vase in the corner. You can glide there!'), 6));

    st.cam.bounds = [R.x0 + 0.5, 0.5, R.z0 + 0.5, R.x1 - 0.5, R.h - 0.5, R.z1 - 0.5];
    st.title = L('Dört Akvaryum', 'Four Aquariums');
    st.autoNext = true;          // kararmadan sonra kart göstermeden tuvalete geç
    return st;
  }

  return { create };
})();
