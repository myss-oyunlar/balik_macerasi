'use strict';

// 4. bölüm: Pofi'nin evi. Memo ve Pofi fanustan lavaboya geçer. Pofi şişip gideri tıkayınca su yükselir.
// Pofi turuncu düğmeye basınca banyo kapısı açılır; Memo kovadan küvete, duşun suyundan pencereye ve dışarıdaki oluğa gider.
const Level4 = (() => {
  function create(ctx) {
    const st = new Stage(ctx, { id: 4, music: 'home' });
    const B = Props.builder(st);
    const scene = st.scene, W = st.world;
    W.killY = -6;
    scene.background = new THREE.Color(0xa9c4d8);

    // ---------- ışıklar ----------
    scene.add(new THREE.HemisphereLight(0xfff4e6, 0x6a5848, 1.4));
    const day = new THREE.DirectionalLight(0xfff0d8, 2.2);
    day.position.set(80, 50, -30);
    day.castShadow = true;
    day.shadow.mapSize.set(2048, 2048);
    Object.assign(day.shadow.camera, { left: -50, right: 50, top: 40, bottom: -40, near: 10, far: 200 });
    day.shadow.bias = -0.0004; day.shadow.normalBias = 0.05;
    scene.add(day, day.target);
    for (const [x, z] of [[-12, -2], [22, -2]]) {
      const l = new THREE.PointLight(0xffe2b8, 260, 50, 1.5);
      l.position.set(x, 23, z);
      scene.add(l);
      Art.lampGlow(scene, x, 24.5, z, { size: 6, opacity: 0.4 });
    }
    st.updates.push(Art.dust(scene, [-29, 1, -19, 33, 25, 15], 240).userData.update);

    // ---------- odalar ----------
    const R = { x0: -30, x1: 34, z0: -20, z1: 16, h: 26 };
    const wallK = Art.std(0xffffff, { map: Props.tileTex('#fbf3e4', '#f3e3c9', 6), rough: 0.8 });
    const wallB = Art.std(0xffffff, { map: Props.tileTex('#e8f4fb', '#cfe6f2', 6), rough: 0.5 });
    B.add(new THREE.PlaneGeometry(40, 36), Art.std(0xffffff, { map: Props.plankTex('#b98b5b'), rough: 0.6 }), -10, 0, -2, { rx: -Math.PI / 2, cast: false });
    B.add(new THREE.PlaneGeometry(24, 36), Art.std(0xffffff, { map: Props.tileTex('#ffffff', '#bcd9e8', 8), rough: 0.35 }), 22, 0, -2, { rx: -Math.PI / 2, cast: false });
    W.addBox(-80, -2, -60, 80, 0, 60);
    B.add(new THREE.PlaneGeometry(40, R.h), wallK, -10, R.h / 2, R.z0, { cast: false });
    B.add(new THREE.PlaneGeometry(24, R.h), wallB, 22, R.h / 2, R.z0, { cast: false });
    B.add(new THREE.PlaneGeometry(36, R.h), wallK, R.x0, R.h / 2, -2, { ry: Math.PI / 2, cast: false });
    B.add(new THREE.PlaneGeometry(64, R.h), Art.std(0xf6efe4), 2, R.h / 2, R.z1, { ry: Math.PI, cast: false });
    B.add(new THREE.PlaneGeometry(64, 36), Art.std(0xfbf8f2, { rough: 1 }), 2, R.h, -2, { rx: Math.PI / 2, cast: false });
    W.addBox(R.x0 - 1, 0, R.z0, R.x0, R.h, R.z1);
    W.addBox(R.x0, 0, R.z0 - 1, R.x1, R.h, R.z0);
    W.addBox(R.x0, 0, R.z1, R.x1, R.h, R.z1 + 1);
    // ara duvar ve kayar kapı
    const part = Art.std(0xf2ece2, { rough: 0.8 });
    B.box(10, 0, R.z0, 10.8, R.h, -3, part);
    B.box(10, 0, 3, 10.8, R.h, R.z1, part);
    B.box(10, 14, -3, 10.8, R.h, 3, part);
    const doorMesh = B.box(10.05, 0, -3, 10.75, 14, 3, Art.std(0xffffff, { map: Props.plankTex('#9b6b43'), rough: 0.6 }));
    B.add(new THREE.SphereGeometry(0.35, 12, 10), Art.std(0xd4af37, { metal: 0.9, rough: 0.2 }), 9.8, 6.5, -2.2, { parent: doorMesh }).position.set(-0.35, -0.5, -2.2);
    const door = st.addGate(doorMesh, doorMesh.userData.solid, { slide: new V3(0, 0, 1), dist: 6.2 });

    // ---------- mutfak tezgâhı ve lavabo ----------
    const counter = Art.std(0xf4f0ea, { rough: 0.3 });
    const cab = Art.std(0x5f8fa8, { rough: 0.6 });
    const SINK = { x0: -14, x1: -6, z0: -19, z1: -15 };
    B.box(-30, 0, -20, -14.25, 8.6, -13.5, cab);
    B.box(-5.75, 0, -20, 4, 8.6, -13.5, cab);
    B.box(-30, 8.6, -20, -14.25, 9, -13.5, counter);
    B.box(-5.75, 8.6, -20, 4, 9, -13.5, counter);
    B.box(-14.25, 8.6, -14.75, -5.75, 9, -13.5, counter);
    B.box(-14.25, 0, -14.75, -5.75, 5.2, -13.5, cab);
    const sink = B.trough({ ...SINK, y: 5.5, h: 3.5, level: 1.0, mat: Art.std(0xc9d1d8, { metal: 0.8, rough: 0.2 }), name: 'lavabo', wall: 0.25 });
    B.add(new THREE.CircleGeometry(0.55, 20), Art.std(0x222222, { metal: 0.6 }), -10, 5.52, -17, { rx: -Math.PI / 2, cast: false });
    const tap = B.tap({ x: -10, y: 9, z: -19.6, ry: 0, fall: 3.2 });
    tap.water.visible = true;
    for (let i = 0; i < 4; i++) B.box(-26 + i * 2.4, 0.5, -13.45, -24.6 + i * 2.4, 8, -13.4, Art.std(0x4f7f98), false);
    // üst dolaplar
    B.box(-30, 16, -20, 4, 24, -16, cab, false);
    // fanus (başlangıç)
    B.bowl({ x: -18.5, z: -17, y: 9, r: 1.6, h: 3, level: 2.5, glass: true, name: 'fanus' });
    st.addFish('memo', new V3(-18.5, 10.5, -17), Math.PI / 2);
    st.addFish('pofi', new V3(-18.2, 10.4, -16.2), Math.PI * 0.6);
    // buzdolabı, masa ve sandalyeler (dekor)
    B.box(-29.5, 0, 2, -22, 20, 10, Art.std(0xe9edf0, { rough: 0.25, metal: 0.2 }));
    B.box(-21.95, 9, 4, -21.8, 17, 4.4, Art.std(0x999999, { metal: 0.8 }), false);
    const table = Art.std(0xc49a6c, { rough: 0.5 });
    B.box(-14, 7, 2, -2, 7.6, 10, table);
    for (const [x, z] of [[-13.5, 2.5], [-2.5, 2.5], [-13.5, 9.5], [-2.5, 9.5]]) B.cyl(x, z, 0.3, 0, 7, table, false);
    W.addCyl(-8, 6, 1, 0, 7);
    B.add(new THREE.CylinderGeometry(1.6, 1.2, 1.4, 20), Art.std(0xffb74d), -8, 8.3, 6);
    for (let i = 0; i < 4; i++) B.add(new THREE.SphereGeometry(0.6, 12, 10), Art.std([0xe53935, 0xffeb3b, 0x8bc34a, 0xff9800][i]), -8.4 + (i % 2) * 0.8, 9.2 + (i > 1 ? 0.5 : 0), 5.6 + (i % 2) * 0.6);

    // ---------- yer: köpeğin su kabı, ağır düğme, birikinti ----------
    B.bowl({ x: 2, z: -9, r: 2, h: 1.3, level: 1.0, mat: Art.std(0xe53935, { rough: 0.35 }), name: 'köpek kabı' });
    st.addButton(-1.5, 0, -3, { heavy: true, r: 1.2, onChange: (on) => st.setGate(door, on) });
    B.puddle(7, -1.5, 1.8);
    // köpek yatağı ve uyuyan köpek yok: sadece kemik oyuncağı
    B.add(new THREE.CapsuleGeometry(0.3, 1.4, 4, 8), Art.std(0xffffff), -4, 0.3, 4, { rz: Math.PI / 2 });

    // ---------- banyo ----------
    B.bowl({ x: 15.5, z: -2.8, r: 2, h: 2.0, level: 1.7, mat: Art.std(0x2b9df4, { rough: 0.4 }), name: 'kova' });
    const tubMat = Art.std(0xffffff, { rough: 0.15 });
    const TUB = { x0: 17.5, x1: 31, z0: -19, z1: -7.5 };
    B.trough({ ...TUB, y: 0.4, h: 2.6, level: 2.3, mat: tubMat, name: 'küvet', wall: 0.35, opacity: 0.5 });
    B.box(TUB.x0 - 0.35, 0, TUB.z0 - 0.35, TUB.x1 + 0.35, 0.4, TUB.z1 + 0.35, tubMat);
    // köpükler
    for (let i = 0; i < 26; i++) B.add(new THREE.SphereGeometry(Art.rnd(0.3, 0.7), 10, 8), Art.std(0xffffff, { rough: 0.3 }), Art.rnd(TUB.x0 + 0.5, TUB.x0 + 5), 2.8, Art.rnd(TUB.z0 + 0.5, TUB.z1 - 0.5), { cast: false });
    // duş: küvetten yukarı akan su sütunu, tepesi pencereye fırlatır
    const SH = { x: 28, z: -16 };
    B.stream({ x: SH.x, z: SH.z, r: 0.7, y0: 0.6, y1: 16, boost: new V3(5, 11, 6.7), name: 'duş' });
    B.add(new THREE.CylinderGeometry(0.15, 0.15, 6, 10), Art.std(0xdfe5ea, { metal: 0.9, rough: 0.15 }), SH.x, 19, -19.6);
    B.add(new THREE.CylinderGeometry(1.1, 0.5, 0.5, 20), Art.std(0xdfe5ea, { metal: 0.9, rough: 0.15 }), SH.x, 16.6, SH.z);
    B.add(new THREE.CylinderGeometry(0.12, 0.12, 4, 8), Art.std(0xdfe5ea, { metal: 0.9, rough: 0.15 }), SH.x, 16.8, -18, { rx: Math.PI / 2 });
    // sabunluk: küçük su dolu kap
    B.bowl({ x: 30.4, z: -6.4, y: 3.0, r: 0.75, h: 0.5, level: 0.45, mat: Art.std(0x9ad0c2, { rough: 0.3 }), name: 'sabunluk', wall: 0.15, flare: 0.05 });
    // klozet (dekor, kapağı kapalı)
    const wc = Art.std(0xffffff, { rough: 0.15 });
    B.cyl(25, 10, 1.6, 0, 4, wc, true, { rTop: 2 });
    B.box(23, 0, 12, 27, 8, 14, wc);
    B.add(new THREE.CylinderGeometry(2.05, 2.05, 0.3, 24), wc, 25, 4.15, 10);
    // lavabo ve ayna (dekor)
    B.box(14, 0, 12, 20, 9, 15.5, Art.std(0xe0d4c0));
    B.add(new THREE.PlaneGeometry(6, 7), new THREE.MeshStandardMaterial({ color: 0xcfe6f2, metalness: 1, roughness: 0.05, envMap: Art.env }), 17, 14.5, 15.95, { ry: Math.PI, cast: false });

    // ---------- banyo penceresi ve dışarıdaki oluk ----------
    const WN = { z0: -15, z1: -5, y0: 11, y1: 19 };
    B.box(R.x1, 0, R.z0, R.x1 + 1, R.h, WN.z0, part);
    B.box(R.x1, 0, WN.z1, R.x1 + 1, R.h, R.z1, part);
    B.box(R.x1, 0, WN.z0, R.x1 + 1, WN.y0, WN.z1, part);
    B.box(R.x1, WN.y1, WN.z0, R.x1 + 1, R.h, WN.z1, part);
    B.box(31.5, 10.4, WN.z0 - 0.5, R.x1 + 0.2, 11, WN.z1 + 0.5, Art.std(0xffffff));
    B.trough({ x0: 31.8, z0: WN.z0 + 1, x1: 33.6, z1: WN.z1 - 1, y: 11, h: 1.0, level: 0.85, mat: Art.std(0x77a6c9), name: 'pervaz kabı' });
    B.trough({ x0: 35.6, z0: WN.z0 - 2, x1: 47, z1: WN.z1 + 2, y: 8.8, h: 0.9, level: 0.7, name: 'oluk' });
    // oluğun durduğu alt çatı
    B.add(new THREE.BoxGeometry(14, 0.6, 20), Art.std(0xffffff, { map: Props.roofTex() }), 41.5, 8.2, -10);
    B.add(new THREE.PlaneGeometry(300, 120), new THREE.MeshBasicMaterial({ color: 0x9cc6e6, fog: false }), 90, 30, 0, { ry: -Math.PI / 2, cast: false });
    B.box(R.x1 + 1, -20, -60, R.x1 + 1.6, 30, WN.z0 - 0.6, Art.std(0xffffff, { map: Props.brickTex('#d9a066') }), false);
    B.box(R.x1 + 1, -20, WN.z1 + 0.6, R.x1 + 1.6, 30, 60, Art.std(0xffffff, { map: Props.brickTex('#d9a066') }), false);

    // ---------- gider tıkama ----------
    const DRAIN = new V3(-10, 5.5, -17);
    let plugged = false;
    st.updates.push(() => {
      const p = st.team.find((a) => a.kind === 'pofi');
      const near = p.state === 'swim' && p.water === sink && Math.hypot(p.pos.x - DRAIN.x, p.pos.z - DRAIN.z) < 1.6 && p.pos.y < DRAIN.y + 1.7;
      if (!plugged && p.puffed && near) {
        plugged = true;
        UI.hint(L('Pofi gideri tıkadı! Su yükseliyor. Memo ile dışarı zıpla. Pofi sönünce su yavaşça azalır, o da çabuk çıksın!',
          'Pofi plugged the drain! The water is rising. Leap out with Memo. When Pofi deflates the water slowly drains, so Pofi should hurry out too!'), 9);
      }
      if (plugged && !p.puffed) plugged = false;
      if (plugged) { p.pos.set(DRAIN.x, DRAIN.y + 0.75, DRAIN.z); p.vel.set(0, 0, 0); }
      const target = plugged ? 8.7 : 6.5;
      if (sink.targetY1 !== target) st.setWaterLevel(sink, target, plugged ? 0.6 : 0.12);
    });

    // ---------- yemler ve inciler ----------
    st.addFoodArc([-16.5, 12.5, -17], [-12, 12, -17], 3, 0.6);
    st.addFood(-12, 6.2, -17); st.addFood(-8, 6.2, -16);
    st.addFoodArc([-5, 10, -14], [1, 3, -9.5], 4, 1.5);
    st.addFood(2, 0.6, -9);
    st.addFoodArc([3.5, 2.5, -7.5], [6.5, 2, -2.5], 3, 1);
    st.addFoodArc([8.5, 2.5, -1.5], [14.5, 3.6, -1.5], 3, 1.5);
    st.addFood(15.5, 1.1, -2.8);
    st.addFoodArc([17, 4.5, -3.5], [19.5, 5, -8.5], 3, 1);
    for (let i = 0; i < 5; i++) st.addFood(SH.x, 3 + i * 2.5, SH.z);
    st.addFoodArc([29.5, 16.5, -14.5], [32.5, 13, -10.5], 3, 0.8);
    st.addFoodArc([34, 13, -10], [36.5, 10.5, -10], 2, 0.6);
    st.addPearl(0, 2.3, 0.6, -9.6);
    st.addPearl(1, -7.2, 5.95, -18.2);
    st.addPearl(2, 30.4, 3.3, -6.4);

    // ---------- ipuçları ----------
    const H = (tpl, s = 8) => () => UI.hint(tpl, s);
    st.addZone(() => st.time > 0.8, H(L('Pofi seninle! {switch} ile balıklar arasında geçebilirsin. Önce lavaboya zıplayın.',
      'Pofi is with you! Press {switch} to switch between the fish. First, leap into the sink.'), 8));
    st.addZone((p, a) => a.state === 'swim' && a.water === sink && !plugged, H(L('Su çok alçak, dışarı zıplanamıyor. Pofi dibe dalıp ({down}) gidere gelsin ve şişsin ({ability})!',
      'The water is too low to leap out. Pofi should dive down ({down}) to the drain and puff up ({ability})!'), 10));
    st.addZone((p, a) => a.state !== 'swim' && p.y < 3 && p.x < 10, H(L('Turuncu düğmeye sadece şişkin Pofi basabilir. O basarken kapı açık kalır; Memo geçsin!',
      'Only a puffed-up Pofi can press the orange button. While Pofi holds it, the door stays open: let Memo through!'), 9));
    st.addZone((p, a) => a.state === 'swim' && a.water.name === 'küvet', H(L('Duşun suyuna gir ve {jump} tuşunu basılı tut!', 'Get under the shower and hold {jump}!'), 7));
    st.addZone((p, a) => a.state === 'swim' && a.water.name === 'pervaz kabı', H(L('Pencereden dışarıdaki oluğa atla!', 'Jump out the window into the gutter!'), 6));
    st.addZone((p, a) => a.state === 'swim' && a.water.name === 'oluk', () => { UI.hint(null); st.finish(); });

    st.updates.push(() => { st.cam.bounds = [R.x0 + 0.5, 0.5, R.z0 + 0.5, st.actor.pos.x > 31 ? 60 : R.x1 - 0.5, R.h - 0.5, R.z1 - 0.5]; });
    st.title = L('Pofi\'nin Evi', 'Pofi\'s House');
    st.doneText = L('Memo pencereden çıktı, Pofi de arkasından geldi. Şimdi çatılara!', 'Memo went out the window and Pofi followed. Now, to the rooftops!');
    return st;
  }

  return { create };
})();
