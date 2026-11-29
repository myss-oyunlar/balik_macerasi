'use strict';

// 6. bölüm: Lokanta mutfağı. Memo, Pofi ve Kanat depodan büyük evyeye düşer. Bulaşık leğeni ve
// tencereyle canlı balık tankına gidilir; tankın kapağını Pofi turuncu düğmeyle açar. Zıpır kurtulunca
// yürüyerek parti salonunun kapısındaki kolu çeker. Yanan ocak gözlerine düşmemeye dikkat!
const Level6 = (() => {
  const rnd = Art.rnd;

  function create(ctx) {
    const st = new Stage(ctx, { id: 6, music: 'kitchen' });
    const B = Props.builder(st);
    const scene = st.scene, W = st.world;
    W.killY = -6;
    scene.background = new THREE.Color(0x9fb0bd);
    const R = { x0: -30, x1: 30, z0: -20, z1: 20, h: 24 };

    // ---------- ışıklar ----------
    scene.add(new THREE.HemisphereLight(0xffffff, 0x5a6066, 1.3));
    const key = new THREE.DirectionalLight(0xfff4e0, 1.8);
    key.position.set(20, 40, 30);
    key.castShadow = true;
    key.shadow.mapSize.set(2048, 2048);
    Object.assign(key.shadow.camera, { left: -40, right: 40, top: 30, bottom: -30, near: 5, far: 120 });
    key.shadow.bias = -0.0004; key.shadow.normalBias = 0.05;
    scene.add(key, key.target);
    for (let i = 0; i < 3; i++) {
      const l = new THREE.PointLight(0xfff2dc, 200, 40, 1.4);
      l.position.set(-18 + i * 18, 22, -4);
      scene.add(l);
      B.add(new THREE.BoxGeometry(10, 0.3, 1.2), Art.std(0xffffff, { emissive: 0xfff2dc, ei: 1.5 }), l.position.x, 23.6, -4, { cast: false });
      Art.lampGlow(scene, l.position.x, 23.2, -4, { size: 9, opacity: 0.3 });
    }

    // ---------- oda ----------
    B.add(new THREE.PlaneGeometry(60, 40), Art.std(0xffffff, { map: Props.tileTex('#d8d2c4', '#a8b4bc', 6), rough: 0.5 }), 0, 0, 0, { rx: -Math.PI / 2, cast: false });
    W.addBox(-80, -2, -60, 80, 0, 60);
    const wallT = Art.std(0xffffff, { map: Props.tileTex('#ffffff', '#e4eef2', 10), rough: 0.4 });
    B.add(new THREE.PlaneGeometry(60, R.h), wallT, 0, R.h / 2, R.z0, { cast: false });
    B.add(new THREE.PlaneGeometry(40, R.h), wallT, R.x0, R.h / 2, 0, { ry: Math.PI / 2, cast: false });
    B.add(new THREE.PlaneGeometry(60, R.h), Art.std(0xe9e4da), 0, R.h / 2, R.z1, { ry: Math.PI, cast: false });
    B.add(new THREE.PlaneGeometry(60, 40), Art.std(0xf2f2f2, { rough: 1 }), 0, R.h, 0, { rx: Math.PI / 2, cast: false });
    W.addBox(R.x0 - 1, 0, R.z0, R.x0, R.h, R.z1);
    W.addBox(R.x0, 0, R.z0 - 1, R.x1, R.h, R.z0);
    W.addBox(R.x0, 0, R.z1, R.x1, R.h, R.z1 + 1);
    W.addBox(R.x0 - 1, R.h, R.z0 - 1, R.x1 + 1, R.h + 1, R.z1 + 1);   // tavan: Zıpır duvardan tırmanınca burada durur
    // sağ duvar ve parti salonuna açılan kapı
    const wallR = Art.std(0xd7cbb8, { rough: 0.8 });
    B.box(R.x1, 0, R.z0, R.x1 + 1, R.h, -3.5, wallR);
    B.box(R.x1, 0, 3.5, R.x1 + 1, R.h, R.z1, wallR);
    B.box(R.x1, 12, -3.5, R.x1 + 1, R.h, 3.5, wallR);
    const doorMesh = B.box(R.x1 + 0.1, 0, -3.5, R.x1 + 0.9, 12, 3.5, Art.std(0xffffff, { map: Props.plankTex('#7a4a2a') }));
    B.add(new THREE.CircleGeometry(1.2, 24), new THREE.MeshStandardMaterial({ color: 0xbfe6ff, emissive: 0x223344, roughness: 0.1 }), -0.42, 3, 0, { parent: doorMesh, ry: -Math.PI / 2, cast: false });
    const door = st.addGate(doorMesh, doorMesh.userData.solid, { slide: new V3(0, 0, 1), dist: 7 });
    // kapının arkasında parti ışıkları
    const party = new THREE.PointLight(0xff9ad5, 80, 30, 1.6);
    party.position.set(36, 6, 0);
    scene.add(party);
    st.updates.push(Art.dust(scene, [-29, 1, -19, 29, 23, 19], 220).userData.update);
    B.add(new THREE.PlaneGeometry(20, 14), new THREE.MeshBasicMaterial({ color: 0x5b2a6e }), 40, 7, 0, { ry: -Math.PI / 2, cast: false });

    // ---------- tezgâhlar ----------
    const steel = Art.std(0xc7ced4, { metal: 0.85, rough: 0.25 });
    const base = Art.std(0x8a949c, { metal: 0.6, rough: 0.4 });
    B.box(-30, 0, -20, -27, 9, -12, base);
    B.box(-17, 0, -20, 14, 9, -12, base);
    B.box(-30, 8.6, -20, 14, 9, -19, steel, false);
    // büyük evye (başlangıç)
    B.trough({ x0: -27, z0: -19, x1: -17, z1: -12.5, y: 6, h: 3, level: 2.6, mat: steel, name: 'evye' });
    B.box(-27, 0, -12.5, -17, 6, -12, base);
    const tap = B.tap({ x: -22, y: 9, z: -19.4 });
    tap.water.visible = true;
    st.addFish('memo', new V3(-24, 8, -16), Math.PI / 2);
    st.addFish('pofi', new V3(-22, 8, -15), Math.PI / 2);
    st.addFish('kanat', new V3(-20, 8, -16.5), Math.PI / 2);
    // bulaşık leğeni
    B.trough({ x0: -14, z0: -18.5, x1: -10, z1: -14, y: 9, h: 1.2, level: 1.0, mat: Art.std(0x3d8fd1, { rough: 0.4 }), name: 'leğen', wall: 0.15 });
    for (let i = 0; i < 5; i++) B.add(new THREE.CylinderGeometry(1.1, 1.1, 0.12, 20), Art.std(0xffffff, { rough: 0.2 }), -12, 9.3 + i * 0.13, -16.2, { rz: 0.5 });
    // ocak: yanan gözler sıcak!
    B.box(-8, 9, -19.5, 4, 9.3, -12.5, Art.std(0x2b2d31, { rough: 0.3 }));
    const burners = [];
    for (const [x, z, hot] of [[-6.5, -14, true], [-3.5, -17, false], [1.5, -17.5, true], [1.5, -14, true]]) {
      const ring = B.add(new THREE.TorusGeometry(1.1, 0.12, 8, 24), new THREE.MeshStandardMaterial({ color: 0x331a10, emissive: hot ? 0xff4a1a : 0x000000, emissiveIntensity: 1.6 }), x, 9.35, z, { rx: Math.PI / 2, cast: false });
      if (hot) burners.push({ x, z, ring });
    }
    const steam = Art.bubbles(burners.map((b) => ({ x: b.x, y: 9.5, z: b.z, top: 13, spread: 0.6 })), 40, 0.25);
    scene.add(steam); st.updates.push(steam.userData.update);
    // soğuk gözdeki büyük tencere
    B.bowl({ x: -3.5, z: -17, y: 9.3, r: 1.8, h: 2.8, level: 2.5, mat: Art.std(0xb8bfc6, { metal: 0.9, rough: 0.2 }), name: 'tencere', flare: 0 });
    B.add(new THREE.BoxGeometry(2.4, 0.2, 0.4), Art.std(0x222222), -3.5, 11.6, -14.8);
    // davlumbaz
    B.box(-9, 18, -20, 5, 19, -12, steel, false);
    B.add(new THREE.CylinderGeometry(1.2, 4, 3, 4), steel, -2, 20.5, -16, { ry: Math.PI / 4 });
    // raflar, tavalar, tabaklar
    B.box(16, 15, -20, 29, 15.4, -17, steel);
    for (let i = 0; i < 6; i++) B.add(new THREE.CylinderGeometry(0.9, 0.9, 0.12, 20), Art.std([0xffffff, 0xf3e5ab, 0xd6e4f0][i % 3], { rough: 0.2 }), 17.5 + i * 2, 16, -18.5, { rx: Math.PI / 2 });
    for (let i = 0; i < 4; i++) {
      const pan = new THREE.Group();
      pan.position.set(-26 + i * 3, 17, -19.5);
      scene.add(pan);
      B.add(new THREE.CylinderGeometry(1.1, 0.9, 0.35, 20), Art.std(0x2b2b2b, { metal: 0.6 }), 0, -1.2, 0, { parent: pan, rx: Math.PI / 2 });
      B.add(new THREE.BoxGeometry(0.2, 1.4, 0.15), Art.std(0x5a3a2a), 0, 0, 0, { parent: pan });
    }

    // ---------- canlı balık tankı (Zıpır) ----------
    const TK = { x0: 4, x1: 11.5, z0: -18.5, z1: -12.5, y: 6 };
    B.box(TK.x0 - 0.5, 0, TK.z0 - 0.5, TK.x1 + 0.5, TK.y - 0.4, TK.z1 + 0.5, Art.std(0x37474f, { rough: 0.5 }));
    B.tank({ ...TK, h: 6, level: 5.4, name: 'canlı balık tankı', plants: false });
    // kayalar ve çamur (Zıpır'ın sevdiği)
    for (let i = 0; i < 5; i++) B.add(new THREE.DodecahedronGeometry(rnd(0.5, 0.9), 0), Art.std(0x6b5a48, { flat: true }), rnd(TK.x0 + 1, TK.x1 - 1), TK.y + 0.7, rnd(TK.z0 + 1, TK.z1 - 1));
    const lidMesh = B.box(TK.x0 - 0.2, TK.y + 6, TK.z0 - 0.2, TK.x1 + 0.2, TK.y + 6.25, TK.z1 + 0.2, Art.glass(0xbfe8ff, 0.4), true, { cast: false });
    const lid = st.addGate(lidMesh, lidMesh.userData.solid, { slide: new V3(1, 0, 0), dist: 8 });
    B.add(new THREE.PlaneGeometry(5, 1.2), new THREE.MeshStandardMaterial({ map: Art.canvasTex(256, 62, (g, w, h) => {
      g.fillStyle = '#ffffff'; g.fillRect(0, 0, w, h);
      g.fillStyle = '#c0392b'; g.font = 'bold 34px Trebuchet MS, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
      g.fillText(L('GÜNÜN BALIĞI', 'CATCH OF THE DAY'), w / 2, h / 2 + 2);
    }) }), (TK.x0 + TK.x1) / 2, 4, TK.z1 + 0.55, { cast: false });
    st.addFriend('zipir', new V3(7.8, 8, -15.5), -Math.PI / 2);

    // ---------- yer: paspas kovası, turuncu düğme, kol ----------
    B.bowl({ x: -14, z: -7, r: 1.9, h: 2.4, level: 2.1, mat: Art.std(0xffc107, { rough: 0.4 }), name: 'paspas kovası' });
    B.add(new THREE.CylinderGeometry(0.1, 0.1, 9, 8), Art.std(0x8a6a3a), -13, 5, -7.6, { rz: 0.25 });
    st.addButton(2, 0, -6, { heavy: true, onChange: (on) => st.setGate(lid, on) });
    B.lever({ x: 26, y: 0, z: 6, label: L('Kolu çek: kapı açılsın', 'Pull the lever: open the door'), onPull: () => {
      st.setGate(door, true);
      UI.toast(L('Kapı açıldı! 🎉', 'The door is open! 🎉'), 2.5);
      st.updates.push(() => { if (!st.finishAt) st.finishAt = st.time + 2.2; if (st.time > st.finishAt) st.finish(); });
    } });
    // masa, sandalyeler, kasa (dekor + üstüne düşülebilir)
    B.box(-6, 0, 6, 10, 8, 12, Art.std(0x8a949c, { metal: 0.5, rough: 0.4 }));
    B.box(-6.2, 8, 5.8, 10.2, 8.4, 12.2, steel);
    for (let i = 0; i < 3; i++) B.add(new THREE.SphereGeometry(1, 16, 12), Art.std([0xff6f3c, 0x7cc242, 0xffd23f][i], { rough: 0.5 }), -3 + i * 5, 9.2, 9);
    B.box(-28, 0, 4, -20, 3, 12, Art.std(0x7a5a3a));
    // gizli damla: evyenin altında sızıntı birikintisi
    B.puddle(-24, 8, 1.6);

    // ---------- sıcak ocak ----------
    st.updates.push(() => {
      const a = st.actor;
      if (st.state !== 'play' || a.state === 'swim') return;
      for (const b of burners) {
        if (Math.hypot(a.pos.x - b.x, a.pos.z - b.z) < 1.5 && a.pos.y < 10.4 && a.pos.y > 9) {
          UI.toast(L('Ah, sıcak! 🔥', 'Ouch, hot! 🔥'), 1.8);
          st.respawn();
          break;
        }
      }
      for (const b of burners) b.ring.material.emissiveIntensity = 1.4 + Math.sin(st.time * 6 + b.x) * 0.3;
    });

    // ---------- yemler ve inciler ----------
    st.addFoodArc([-17.5, 10.5, -16], [-12.5, 11, -16], 3, 1);
    st.addFood(-12, 9.6, -16.5);
    st.addFoodArc([-9.5, 12, -16.2], [-5, 13, -16.8], 3, 1.2);
    st.addFood(-3.5, 10.5, -17);
    st.addFoodArc([-1, 13.5, -16.5], [6, 13.5, -15.5], 3, 1);
    st.addFood(7, 8, -14); st.addFood(10, 10, -17);
    st.addFoodArc([-20, 10, -12], [-14.5, 4, -7.5], 3, 1.5);
    for (let i = 0; i < 6; i++) st.addFood(-11 + i * 2.2, 0.6, -6.6 + i * 0.1);
    for (let i = 0; i < 6; i++) st.addFood(14 + i * 2, 0.6, -6 + i * 2);
    st.addPearl(0, -12, 9.35, -14.8);
    st.addPearl(1, 22, 16.2, -18.5);
    st.addPearl(2, -24, 0.4, 8);

    // ---------- ipuçları ----------
    const H = (tpl, s = 8) => () => UI.hint(tpl, s);
    st.addZone(() => st.time > 0.8, H(L('Lokantanın mutfağındasınız! Kırmızı yanan ocak gözlerine dikkat: çok sıcak!',
      'You\'re in the restaurant kitchen! Watch out for the glowing red burners: very hot!'), 8));
    st.addZone((p, a) => a.state === 'swim' && a.water.name === 'tencere', H(L('Tankta biri var ama kapağı kapalı. Turuncu düğme yerde… Pofi!',
      'Someone is in the tank, but the lid is shut. The orange button is on the floor… Pofi!'), 8));
    st.addZone((p, a) => a.kind === 'pofi' && a.state === 'swim' && a.water.name === 'paspas kovası', H(L('Pofi: kovadan düğmeye zıpla, şiş ({ability}) ve yuvarlan!',
      'Pofi: leap from the bucket to the button, puff up ({ability}) and roll!'), 8));
    st.addZone(() => st.team.some((a) => a.kind === 'zipir') && st.actor.kind === 'zipir', H(L('Zıpır karada yürüyebilir! Tanktan atla, kapının yanındaki kola git ve {ability} ile çek.',
      'Zıpır can walk on land! Jump out of the tank, go to the lever by the door and pull it with {ability}.'), 10));

    st.cam.bounds = [R.x0 + 0.5, 0.5, R.z0 + 0.5, R.x1 - 0.5, R.h - 0.5, R.z1 - 0.5];
    st.title = L('Lokanta Mutfağı', 'The Restaurant Kitchen');
    st.doneText = L('Zıpır kurtuldu! Dört arkadaş yeniden bir arada. Kapının ardında büyük bir parti var…',
      'Zıpır is free! All four friends are together again. Behind the door there\'s a big party…');
    return st;
  }

  return { create };
})();
