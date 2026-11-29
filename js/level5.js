'use strict';

// 5. bölüm: Yağmurlu çatılar. Memo ve Pofi oluktan çatı birikintilerine, yağmur variline ve
// yan binanın çatısına geçer. Seranın kapısını Pofi açar; içerideki akvaryumda Kanat bekler.
// Kanat kurtulunca seranın açık tavanından çıkıp lokantanın su deposuna süzülür.
const Level5 = (() => {

  function create(ctx) {
    const st = new Stage(ctx, { id: 5, music: 'roof' });
    const B = Props.builder(st);
    const scene = st.scene, W = st.world;
    W.killY = -10;
    st.dryScale = 0.5;   // yağmurda yavaş kurur
    scene.background = new THREE.Color(0x1d2a44);
    st.airFog = new THREE.Fog(0x24324f, 60, 200);
    B.sky('#0f1a33', '#3c4f72');
    B.sun({ color: 0xb8c8ff, intensity: 0.9, pos: [-40, 80, 30], area: 70, hemi: [0x8fa6d8, 0x2a2a35, 1.2] });
    B.city({ cx: 10, n: 46 });
    B.rain({ x0: -60, x1: 80, z0: -50, z1: 50, y0: -10, y1: 50, n: 1600 });

    // ---------- binalar ----------
    const roofTop = Art.std(0x5d6470, { rough: 0.6, metal: 0.1 });
    const wallA = Art.std(0xffffff, { map: Props.brickTex('#8d5a4a'), rough: 0.9 });
    const wallB = Art.std(0xffffff, { map: Props.brickTex('#6f7f9a'), rough: 0.9 });
    const building = (x0, x1, z0, z1, top, wall) => {
      B.box(x0, -40, z0, x1, top - 0.4, z1, wall);
      B.box(x0, top - 0.4, z0, x1, top, z1, roofTop);
      // korkuluk duvarları
      const p = Art.std(0x8a8f98, { rough: 0.7 });
      B.box(x0, top, z0, x1, top + 1, z0 + 0.4, p);
      B.box(x0, top, z1 - 0.4, x1, top + 1, z1, p);
    };
    building(-46, -12, -16, 16, 10, wallA);
    building(-10, 32, -16, 16, 12.4, wallB);
    building(44, 76, -18, 18, 12, Art.std(0xffffff, { map: Props.brickTex('#b07a3a'), rough: 0.9 }));
    // yan korkuluklar (geçişleri kapatmasın diye boşluklu)
    const rail = Art.std(0x8a8f98, { rough: 0.7 });
    B.box(-46, 10, -16, -45.6, 11, 16, rail);
    B.box(31.6, 12.4, -16, 32, 13.4, -6, rail);
    B.box(31.6, 12.4, 6, 32, 13.4, 16, rail);
    // ıslak çatı parıltısı
    for (const [x, z, s] of [[-36, 8, 3], [-20, -8, 2.5], [0, 8, 3], [26, -10, 2.5]]) B.add(new THREE.CircleGeometry(s, 24), new THREE.MeshStandardMaterial({ color: 0x4a5a78, roughness: 0.05, metalness: 0.6, envMap: Art.env }), x, (x < -12 ? 10 : 12.4) + 0.02, z, { rx: -Math.PI / 2, cast: false });

    // ---------- A çatısı ----------
    B.trough({ x0: -42, z0: -3, x1: -30, z1: 3, y: 10, h: 0.9, level: 0.7, name: 'oluk' });
    st.addFish('memo', new V3(-38, 10.4, 0), Math.PI / 2);
    st.addFish('pofi', new V3(-36, 10.4, 1.2), Math.PI / 2);
    B.puddle(-24, 1.5, 1.9, 10);
    B.puddle(-19.8, -1.2, 1.5, 10);
    const barrelMat = Art.std(0x2f5f8f, { rough: 0.5, metal: 0.2 });
    B.bowl({ x: -15, z: 0, y: 10, r: 1.8, h: 2.2, level: 1.9, mat: barrelMat, name: 'yağmur varili', flare: 0 });
    for (const yy of [10.6, 11.7]) B.add(new THREE.TorusGeometry(2.05, 0.08, 6, 30), Art.std(0x222222, { metal: 0.6 }), -15, yy, 0, { rx: Math.PI / 2 });
    // güvercin suluğu (inci)
    B.bowl({ x: -42, z: -12, y: 10, r: 1, h: 0.6, level: 0.5, mat: Art.std(0xc9c2b0), name: 'suluk', wall: 0.15, flare: 0.1 });
    // baca ve anten
    B.box(-28, 10, 9, -25, 16, 12, Art.std(0xffffff, { map: Props.brickTex('#7a4a3a') }));
    B.cyl(-40, 10, 0.15, 10, 18, Art.std(0x888888, { metal: 0.8 }), false);
    B.box(-41.5, 17, 9.9, -38.5, 17.1, 10.1, Art.std(0x888888, { metal: 0.8 }), false);

    // ---------- B çatısı ----------
    B.trough({ x0: -9.6, z0: -2.5, x1: -3, z1: 2.5, y: 12.4, h: 0.9, level: 0.7, name: 'çatı oluğu' });
    B.puddle(2, -2, 1.8, 12.4);
    // sera
    const glass = Art.glass(0xd8f0e8, 0.16);
    const frame = Art.std(0xeeeeee, { metal: 0.6, rough: 0.3 });
    const GH = { x0: 8, x1: 24, z0: -8, z1: 8, y: 12.4, h: 6 };
    B.box(GH.x0, GH.y, GH.z0, GH.x1, GH.y + GH.h, GH.z0 + 0.2, glass, true, { cast: false });
    B.box(GH.x0, GH.y, GH.z1 - 0.2, GH.x1, GH.y + GH.h, GH.z1, glass, true, { cast: false });
    B.box(GH.x1 - 0.2, GH.y, GH.z0, GH.x1, GH.y + GH.h, GH.z1, glass, true, { cast: false });
    B.box(GH.x0, GH.y, GH.z0, GH.x0 + 0.2, GH.y + GH.h, -2.2, glass, true, { cast: false });
    B.box(GH.x0, GH.y, 2.2, GH.x0 + 0.2, GH.y + GH.h, GH.z1, glass, true, { cast: false });
    B.box(GH.x0, GH.y + 4.2, -2.2, GH.x0 + 0.2, GH.y + GH.h, 2.2, glass, true, { cast: false });
    // tavan: akvaryumun üstü açık
    B.box(GH.x0, GH.y + GH.h, GH.z0, 15.5, GH.y + GH.h + 0.2, GH.z1, glass, true, { cast: false });
    B.box(15.5, GH.y + GH.h, GH.z0, GH.x1, GH.y + GH.h + 0.2, -4.5, glass, true, { cast: false });
    B.box(15.5, GH.y + GH.h, 4.5, GH.x1, GH.y + GH.h + 0.2, GH.z1, glass, true, { cast: false });
    for (let x = GH.x0; x <= GH.x1; x += 4) for (const z of [GH.z0, GH.z1]) B.box(x - 0.1, GH.y, z - 0.1, x + 0.1, GH.y + GH.h + 0.3, z + 0.1, frame, false);
    // kapı: Pofi turuncu düğmeye basınca yukarı kalkar
    const doorMesh = B.box(GH.x0 - 0.05, GH.y, -2.2, GH.x0 + 0.25, GH.y + 4.2, 2.2, Art.glass(0xbfe8ff, 0.35), true, { cast: false });
    const door = st.addGate(doorMesh, doorMesh.userData.solid, { slide: new V3(0, 1, 0), dist: 4.1 });
    st.addButton(4, 12.4, 5, { heavy: true, onChange: (on) => st.setGate(door, on) });
    const ghLight = new THREE.PointLight(0xffe7b0, 80, 26, 1.5);
    ghLight.position.set(16, 18, 0);
    scene.add(ghLight);
    // sera içi: yalak, sulama kovası, akvaryum, saksılar
    B.trough({ x0: 10, z0: -2, x1: 13, z1: 2, y: 12.4, h: 0.9, level: 0.7, mat: Art.std(0x7a5a3a), name: 'yalak' });
    B.bowl({ x: 14.5, z: -4.5, y: 12.4, r: 1.3, h: 2.6, level: 2.2, mat: Art.std(0xd9a441, { metal: 0.4, rough: 0.35 }), name: 'sulama kovası', flare: 0 });
    B.tank({ x0: 17, z0: -3, x1: 23, z1: 3, y: 12.6, h: 4, level: 3.5, name: 'Kanat\'ın akvaryumu' });
    st.addFriend('kanat', new V3(20, 15, 0), -Math.PI / 2);
    for (const [x, z] of [[11, 6], [14, 6], [21, 6], [11, -6], [22, -6]]) {
      B.cyl(x, z, 0.8, 12.4, 13.8, Art.std(0xc96f3b), true, { rTop: 1 });
      B.bush(x, z, 0.6, 13.6, 0x4f9a46);
    }

    // ---------- C çatısı: lokantanın su deposu ----------
    B.bowl({ x: 49, z: 0, y: 12, r: 3, h: 2.2, level: 1.9, mat: Art.std(0x9aa3aa, { metal: 0.6, rough: 0.35 }), name: 'depo', flare: 0 });
    B.add(new THREE.CylinderGeometry(3.4, 3.4, 0.4, 30), Art.std(0x7a8288, { metal: 0.6 }), 49, 14.6, 4.2, { rx: 1.2 });
    const sign = B.add(new THREE.PlaneGeometry(16, 3.4), new THREE.MeshStandardMaterial({ map: Art.canvasTex(512, 108, (g, w, h) => {
      g.fillStyle = '#7a1f1f'; g.fillRect(0, 0, w, h);
      g.fillStyle = '#ffe9a8'; g.font = 'bold 72px Trebuchet MS, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
      g.fillText('LOKANTA', w / 2, h / 2 + 4);
    }), emissive: 0xffffff, emissiveIntensity: 0.4 }), 60, 16, -17.9, { cast: false });
    sign.material.emissiveMap = sign.material.map;
    const neon = new THREE.PointLight(0xff8a6a, 60, 30, 1.6);
    neon.position.set(60, 16, -15);
    scene.add(neon);
    Art.lampGlow(scene, 60, 16, -17.5, { color: 0xff7a5a, size: 18, opacity: 0.35 });
    Art.lampGlow(scene, 16, 18, 0, { color: 0xffe7b0, size: 10, opacity: 0.3 });
    B.cyl(66, 8, 0.6, 12, 20, Art.std(0xb0b0b0, { metal: 0.7 }), true);

    // ---------- yemler ve inciler ----------
    st.addFoodArc([-29, 12, 1], [-24, 12, 1.5], 2, 0.8);
    st.addFoodArc([-18.5, 12.5, -1], [-16, 13.4, -0.3], 2, 1);
    st.addFood(-15, 11.2, 0);
    st.addFoodArc([-15, 14.5, 0], [-8.5, 15.2, 0], 3, 0.8);
    st.addFoodArc([-2.5, 15, -0.5], [1.5, 14.5, -1.8], 2, 1);
    st.addFoodArc([3.5, 15, -1.5], [10, 15, 0], 3, 1);
    st.addFood(11.5, 13.4, 0); st.addFood(14.5, 14.5, -4.5);
    st.addFood(19, 15, -1.5); st.addFood(21, 16, 1.5);
    for (let i = 1; i <= 6; i++) st.addFood(20 + i * 4.4, 19.5 - i * 0.7, 0);
    st.addPearl(0, -42, 10.45, -12);
    st.addPearl(1, 30, 13.6, 12);
    st.addPearl(2, 16, 21, 6.5);

    // ---------- ipuçları ----------
    const H = (tpl, s = 8) => () => UI.hint(tpl, s);
    st.addZone(() => st.time > 0.8, H(L('Yağmur yağıyor: çatıda daha yavaş kurursun. Karşıdaki çatıda ışıklı bir sera var…',
      'It\'s raining: you dry out more slowly on the roof. There\'s a lit greenhouse on the roof across…'), 8));
    st.addZone((p) => p.x > -8 && p.y > 12, H(L('Seranın kapısı kapalı. Turuncu düğmeye Pofi şişkin basmalı!', 'The greenhouse door is shut. Pofi must press the orange button puffed up!'), 8));
    st.addZone((p, a) => a.state === 'swim' && a.water.name === 'yalak', H(L('Akvaryumda biri var! Sulama kovasından ona zıpla.', 'Someone is in the aquarium! Leap to it from the watering can.'), 6));
    st.addZone(() => st.team.some((a) => a.kind === 'kanat') && st.actor.kind === 'kanat', H(L('Kanat: akvaryumdan seranın açık tavanına zıpla, sonra {jump} basılı tutup lokantanın deposuna süzül!',
      'Kanat: leap from the aquarium onto the greenhouse\'s open roof, then hold {jump} to glide to the restaurant\'s water tank!'), 10));
    st.addZone(() => st.team.some((a) => a.kind === 'kanat') && st.actor.kind !== 'kanat' && st.actor.pos.x > 26, H(L('Bu boşluk çok geniş. Sadece Kanat süzülerek geçebilir!',
      'This gap is too wide. Only Kanat can glide across!'), 6));
    st.addZone((p, a) => a.state === 'swim' && a.water.name === 'depo', () => { UI.hint(null); st.finish(); });

    st.cam.bounds = [-200, -5, -200, 200, 200, 200];
    st.title = L('Yağmurlu Çatılar', 'Rainy Rooftops');
    st.doneText = L('Kanat kurtuldu ve lokantanın deposuna süzüldü! Memo ile Pofi de yağmur borusundan kayıp ona yetişti.',
      'Kanat is free and glided to the restaurant\'s water tank! Memo and Pofi slid down the drainpipe to catch up.');
    return st;
  }

  return { create };
})();
