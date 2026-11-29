'use strict';

// Açılış hikâyesi: resifte dört arkadaş, dalgıç, kutu, hayvan dükkânı ve Memo'nun yeni evi.
// Her "çekim" kendi sahnesini kurar; Memo yazılarla anlatır.
// Film gerçek zamanla akar (balıklar yüzer, kamera kayar); yazılar ise dokununca ilerler.
// Bir yazının olayı (ör. ağın balıkları yakalaması) bitmeden bir sonraki yazı gelmez.
const Intro = (() => {
  const rnd = Art.rnd;
  const ease = (t) => t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
  const lerp = THREE.MathUtils.lerp;
  const sat = (t) => Math.min(1, Math.max(0, t));
  const V = THREE.Vector3;

  // ---------- dalgıç ----------
  function diver() {
    const g = new THREE.Group();
    const suit = Art.std(0x1d2128, { rough: 0.55 });
    const stripe = Art.std(0x2a7de1, { rough: 0.5 });
    const torso = new THREE.Mesh(new THREE.CapsuleGeometry(0.55, 1.5, 6, 16), suit);
    torso.rotation.x = Math.PI / 2;
    g.add(torso);
    const band = new THREE.Mesh(new THREE.CylinderGeometry(0.57, 0.57, 0.25, 20), stripe);
    band.rotation.x = Math.PI / 2;
    band.position.z = 0.2;
    g.add(band);
    const tank = new THREE.Mesh(new THREE.CapsuleGeometry(0.3, 1.3, 6, 14), Art.std(0xffc21a, { rough: 0.3, metal: 0.4 }));
    tank.rotation.x = Math.PI / 2;
    tank.position.set(0, 0.6, -0.1);
    g.add(tank);
    const head = new THREE.Group();
    head.position.set(0, 0.2, 1.45);
    head.add(new THREE.Mesh(new THREE.SphereGeometry(0.42, 20, 16), suit));
    const mask = new THREE.Mesh(Art.roundBox(0.62, 0.36, 0.2, 0.08), Art.std(0xffd23f, { rough: 0.4 }));
    mask.position.set(0, 0.05, 0.36);
    head.add(mask);
    const lens = new THREE.Mesh(Art.roundBox(0.52, 0.27, 0.06, 0.05), Art.glass(0x9fe8ff, 0.55));
    lens.position.set(0, 0.05, 0.47);
    head.add(lens);
    for (const s of [-1, 1]) {
      const e = new THREE.Mesh(new THREE.SphereGeometry(0.05, 10, 8), new THREE.MeshBasicMaterial({ color: 0xffffff }));
      e.position.set(s * 0.12, 0.06, 0.42);
      head.add(e);
    }
    const reg = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, 0.2, 12), Art.std(0x444b55));
    reg.rotation.x = Math.PI / 2;
    reg.position.set(0, -0.2, 0.42);
    head.add(reg);
    g.add(head);
    const limb = (len, r) => { const m = new THREE.Mesh(new THREE.CapsuleGeometry(r, len, 4, 10), suit); m.geometry.translate(0, -len / 2 - r, 0); return m; };
    const arms = [];
    for (const s of [-1, 1]) {
      const a = new THREE.Group();
      a.position.set(s * 0.62, 0.1, 0.9);
      const m = limb(0.9, 0.17);
      a.add(m);
      const glove = new THREE.Mesh(new THREE.SphereGeometry(0.2, 12, 10), Art.std(0x2a2f38));
      glove.position.y = -1.2;
      a.add(glove);
      a.rotation.x = -1.2;
      g.add(a);
      arms.push(a);
    }
    const legs = [];
    for (const s of [-1, 1]) {
      const l = new THREE.Group();
      l.position.set(s * 0.28, 0, -1.1);
      l.add(limb(1.2, 0.2));
      const fin = new THREE.Mesh(Art.roundBox(0.5, 0.08, 1.1, 0.04), Art.std(0x1f8ef0, { rough: 0.4 }));
      fin.position.set(0, -1.75, 0.2);
      fin.rotation.x = Math.PI / 2;
      l.add(fin);
      l.rotation.x = Math.PI / 2;
      g.add(l);
      legs.push(l);
    }
    g.traverse((o) => { if (o.isMesh) o.castShadow = true; });
    g.rotation.order = 'YXZ';
    g.userData = { arms, legs, head };
    return g;
  }

  // Dalgıcın ağı: sap, çember ve file torba.
  function net() {
    const g = new THREE.Group();
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 4, 8), Art.std(0xb08a5a));
    pole.rotation.x = Math.PI / 2;
    pole.position.z = -2;
    g.add(pole);
    const hoop = new THREE.Mesh(new THREE.TorusGeometry(1.3, 0.06, 8, 40), Art.std(0xcfcfcf, { metal: 0.7, rough: 0.3 }));
    g.add(hoop);
    const tex = Art.canvasTex(128, 128, (c, w, h) => {
      c.clearRect(0, 0, w, h);
      c.strokeStyle = '#f2f2e6'; c.lineWidth = 3;
      for (let i = 0; i <= 8; i++) {
        c.beginPath(); c.moveTo(i * w / 8, 0); c.lineTo(i * w / 8 + w / 8, h); c.stroke();
        c.beginPath(); c.moveTo(i * w / 8, 0); c.lineTo(i * w / 8 - w / 8, h); c.stroke();
      }
    }, { repeat: [6, 3] });
    // torbanın ağzı çemberde (z=0), dibi sapın tersine doğru (z=2.6)
    const bagGeo = new THREE.ConeGeometry(1.3, 2.6, 24, 6, true);
    bagGeo.rotateX(Math.PI / 2);
    bagGeo.translate(0, 0, 1.3);
    const bag = new THREE.Mesh(bagGeo, new THREE.MeshStandardMaterial({ map: tex, transparent: true, alphaTest: 0.3, side: THREE.DoubleSide, roughness: 0.9 }));
    g.add(bag);
    g.userData.inside = (i) => new V(Math.cos(i * 1.7) * 0.4, Math.sin(i * 2.3) * 0.35, 1.0 + (i % 2) * 0.4);
    return g;
  }

  // ---------- çekimler ----------
  // Her çekim: captions [{who, text, after, ready?}], update(rt, dt, ev, dis), done(rt, ev, dis).
  // ev[i]: i. yazının çıktığı an, dis[i]: dokunup geçildiği an (gerçek zaman, saniye).
  // since(a, rt): a anından beri geçen süre (a yoksa -1).
  const since = (a, rt) => (a === undefined ? -1 : rt - a);

  function shotReef(ctx) {
    const scene = new THREE.Scene();
    const reef = Reef.build(scene);
    const fish = ['memo', 'pofi', 'kanat', 'zipir'].map((k) => { const f = Fish.create(k); scene.add(f.root); return f; });
    // grup içindeki yerler: [yan, yukarı, ileri]
    const offs = [[0, 0, 0], [1.5, 0.5, -0.4], [-1.4, 0.7, 0.3], [2.8, -0.4, -0.9]];
    const d = diver();
    d.scale.setScalar(1.5);
    d.visible = false;
    scene.add(d);
    const n = net();
    n.visible = false;
    scene.add(n);
    const caught = [false, false, false, false];
    const bub = Art.bubbles([{ x: 0, y: 0, z: 0, top: 13, spread: 0.1 }], 40, 0.25);
    bub.visible = false;
    scene.add(bub);
    const C = new V(0, 3.6, -1.5), R = 7;
    let ang = -2.2, swim = 1;
    const cam = ctx.camera;
    // tanıtım yazıları: yazı sırası → tanıtılan balık. O balık gruptan öne çıkar, kamera ona yaklaşır.
    const INTRO = { 0: 0, 2: 1, 3: 2, 4: 3 };
    const CLOSE = [1.5, 2.2, 2.0, 1.6];      // balığa göre yakın çekim uzaklığı
    const focus = [0, 0, 0, 0];               // her balığın öne çıkma oranı (0…1, yumuşak)
    const camFocus = new V();
    let camFocusSet = false;
    // yakın çekimde kamerayla balık arasında kalan mercanlar gizlenir
    const coralSpheres = reef.corals.map((c) => new THREE.Box3().setFromObject(c).getBoundingSphere(new THREE.Sphere()));
    const sight = new THREE.Line3(), near = new V();
    function clearSight(from, to, on) {
      sight.set(from, to);
      reef.corals.forEach((c, i) => {
        const s = coralSpheres[i];
        c.visible = !(on && sight.closestPointToPoint(s.center, true, near).distanceTo(s.center) < s.radius);
      });
    }

    return {
      scene,
      music: (rt, ev) => (ev[6] === undefined ? 'reef' : 'sad'),
      captions: [
        { who: 'Memo', text: L('Merhaba! Ben Memo. Bir palyaço balığıyım.', 'Hi! I\'m Memo. I\'m a clownfish.'), after: 0.8 },
        { who: 'Memo', text: L('Bunlar da benim en iyi arkadaşlarım.', 'And these are my best friends.'), after: 0.8 },
        { who: 'Memo', text: L('Bu Pofi. Balon balığı. Korkunca kocaman şişer!', 'This is Pofi. A pufferfish. When scared, Pofi puffs up huge!'), after: 0.6 },
        { who: 'Memo', text: L('Bu Kanat. Uçan balık. Sudan fırlayıp süzülebilir!', 'This is Kanat. A flying fish. Kanat can leap out of the water and glide!'), after: 0.6 },
        { who: 'Memo', text: L('Bu da Zıpır. Çamur zıplayanı. Karada bile yürüyebilir!', 'And this is Zıpır. A mudskipper. Zıpır can even walk on land!'), after: 0.6 },
        { who: 'Memo', text: L('Her gün birlikte yüzer, birlikte oynardık…', 'Every day we swam together and played together…'), after: 0.8 },
        { who: 'Memo', text: L('Ama bir gün…', 'But one day…'), after: 1.2 },
        // dalgıç iyice inmeden bir sonraki yazı gelmesin
        { who: 'Memo', text: L('Yukarıdan kocaman biri geldi!', 'Someone huge came down from above!'), after: 0.3, ready: (rt, ev) => since(ev[6], rt) > 3.8 },
        // ağ hepsini yakalamadan gelmesin
        { who: 'Memo', text: L('Bizi ağıyla yakaladı!', 'He caught us in his net!'), after: 0.2, ready: () => caught.every(Boolean) },
      ],
      // son yazıdan sonra ağ yukarı çekilir, sonra çekim biter
      done: (rt, ev, dis) => since(dis[8], rt) > 3.2,

      update(rt, dt, ev, dis) {
        reef.update(dt);
        bub.userData.update(dt);
        // grup şakayığın etrafında daire çizerek yüzer; dalgıç gelince yavaşlayıp durur
        const tScared = since(ev[6], rt);
        swim = tScared < 0 ? 1 : Math.max(0, 1 - tScared / 2.5);
        ang += dt * 0.075 * swim;
        const o = new V(Math.cos(ang), 0, Math.sin(ang));          // çemberden dışarı
        const f = new V(-Math.sin(ang), 0, Math.cos(ang));         // yüzme yönü
        const s = new V().crossVectors(f, new V(0, 1, 0)).normalize();
        const heading = Math.atan2(f.x, f.z);
        const base = C.clone().addScaledVector(o, R);
        base.y += Math.sin(rt * 0.7) * 0.3;

        // tanıtım hareketleri: ilgili yazı ekrandayken tekrar tekrar yapılır
        const showing = (i) => ev[i] !== undefined && dis[i] === undefined;
        // son çıkan yazı bir tanıtımsa o balık öne çıkar; sıradaki yazı gelene kadar orada kalır
        const who = tScared < 0 ? INTRO[ev.length - 1] : undefined;
        for (let i = 0; i < 4; i++) focus[i] += ((who === i ? 1 : 0) - focus[i]) * Math.min(1, dt * 2.2);
        const toCam = Math.atan2(o.x, o.z);
        fish.forEach((fi, i) => {
          const [sx, uy, fz] = offs[i];
          const p = base.clone().addScaledVector(s, sx).addScaledVector(f, fz);
          p.y += uy + Math.sin(rt * 1.3 + i) * 0.18;
          let yaw = heading + Math.sin(rt * 0.8 + i) * 0.12;
          let mode = 'swim', puff = 0, roll = 0;
          if (i === 0 && showing(0)) yaw = heading + Math.sin(since(ev[0], rt) * 1.3) * 1.1;
          if (i === 1 && showing(2) && since(ev[2], rt) > 0.3) puff = 1;
          if (i === 2 && ev[3] !== undefined) {
            const ph = since(ev[3], rt) - 0.3;
            const k = (ph % 3.4) / 2.4;
            if (ph > 0 && k < 1 && (showing(3) || ph < Math.ceil((since(ev[3], dis[3] ?? rt) - 0.3) / 3.4) * 3.4)) {
              p.y += Math.sin(k * Math.PI) * 4;
              p.addScaledVector(f, Math.sin(k * Math.PI) * 1.5);
              mode = 'glide'; roll = -0.4;
            }
          }
          if (i === 3 && showing(4) && since(ev[4], rt) > 0.3) { p.y += Math.abs(Math.sin(since(ev[4], rt) * 4)) * 0.9; mode = 'land'; }
          // tanıtılırken grubun önüne (kameraya doğru) çıkar ve yüzünü biraz kameraya döner
          const fk = ease(focus[i]);
          if (fk > 0.001) {
            p.addScaledVector(o, (2.6 + sx) * fk);
            p.y += (0.2 + Math.max(0, -uy)) * fk;   // gruptan alçakta yüzen (Zıpır) biraz daha yükselir
            const turn = Math.atan2(Math.sin(toCam - heading), Math.cos(toCam - heading));
            yaw += turn * 0.35 * fk;
          }
          // dalgıç gelince korkup birbirine sokulurlar ve ona dönerler
          if (tScared > 1.5) {
            const k = sat((tScared - 1.5) / 2);
            const tight = base.clone().addScaledVector(s, sx * 0.45).addScaledVector(f, fz * 0.45);
            tight.y += uy * 0.45;
            p.lerp(tight, k);
            yaw = lerp(yaw, heading + Math.PI / 2 + Math.sin(rt * 5 + i) * 0.4, k);
            if (i === 1) puff = 1;
          }
          if (caught[i]) {
            p.copy(n.localToWorld(n.userData.inside(i)));
            yaw = n.rotation.y + Math.sin(rt * 9 + i) * 0.6;
          }
          fi.root.position.copy(p);
          fi.root.rotation.set(0, yaw, roll);
          fi.update(dt, { speed: 1 + 1.6 * swim, mode, puffTarget: puff });
        });

        // dalgıç: grubun karşı tarafından iner
        const lift = ease(sat(since(dis[8], rt) / 3));
        if (tScared > 0.5) {
          d.visible = true; bub.visible = true;
          const k = ease(sat((tScared - 0.5) / 5));
          const dp = base.clone().addScaledVector(o, -3.2).addScaledVector(f, 0.6);
          dp.y = lerp(17, base.y + 3.2, k) + Math.sin(rt * 1.1) * 0.25 + lift * 12;
          d.position.copy(dp);
          d.rotation.set(lerp(1.2, 0.35, k), Math.atan2(base.x - dp.x, base.z - dp.z), 0);
          d.userData.legs.forEach((l, j) => { l.rotation.x = Math.PI / 2 + Math.sin(rt * 3 + j * Math.PI) * 0.25; });
          d.userData.arms[1].rotation.x = -1.2 + Math.sin(rt * 2) * 0.1;
          d.userData.head.getWorldPosition(bub.position);
        }
        // ağ: "kocaman biri geldi" yazısından sonra balıkların içinden geçer
        const tNet = since(ev[7], rt) - 1.0;
        if (tNet > -0.6) {
          n.visible = true;
          const k = ease(sat(tNet / 2.2));
          const a = lerp(-1.6, 1.4, k);
          const np = base.clone().addScaledVector(s, Math.sin(a) * 3.2).addScaledVector(o, -(1.2 + Math.cos(a) * 1.2));
          np.y += 0.2 - Math.cos(a) * 0.6 + Math.sin(rt * 1.3) * 0.15 + lift * 12;
          n.position.copy(np);
          n.rotation.set(0, Math.atan2(s.x, s.z) + a * 0.6, 0);
          fish.forEach((fi, i) => { if (!caught[i] && tNet > 0.4 && fi.root.position.distanceTo(np) < 1.9) caught[i] = true; });
          if (tNet > 2.3) caught.fill(true);
        }

        // kamera: grubun dışında, onlarla birlikte döner; dalgıç gelince aşağıdan yukarı bakar
        const kc = ease(sat(tScared / 3));
        // dalgıç sahnesinde balıklar ekranın ortasında, yazı kutusunun üstünde kalır; dalgıç üstte
        const cp = base.clone().addScaledVector(o, lerp(4.6, 6.0, kc)).addScaledVector(f, lerp(-1.6, 0, kc));
        cp.y += lerp(0.8, 0.4, kc) + Math.sin(rt * 0.3) * 0.2;
        const look = base.clone().addScaledVector(f, 0.5);
        look.y += lerp(0.3, 1.8, kc) + lift * 8;
        // tanıtımda yakın çekim: öne çıkan balığa yandan, biraz önünden bakar
        const fsum = focus.reduce((a, b) => a + b, 0);
        if (fsum > 0.001) {
          const target = new V();
          let dist = 0;
          fish.forEach((fi, i) => { target.addScaledVector(fi.root.position, focus[i] / fsum); dist += CLOSE[i] * focus[i] / fsum; });
          if (!camFocusSet) { camFocus.copy(target); camFocusSet = true; }
          camFocus.lerp(target, Math.min(1, dt * 4));
          const ck = ease(Math.min(1, Math.max(...focus)));
          const close = camFocus.clone().addScaledVector(o, dist).addScaledVector(f, dist * 0.45);
          close.y += 0.25;
          cp.lerp(close, ck);
          // balığın biraz altına bakılır: balık ekranın üst yarısında, yazı kutusunun üstünde kalır
          look.lerp(camFocus.clone().setY(camFocus.y - dist * 0.2), ck);
          clearSight(cp, camFocus, ck > 0.2);
        } else {
          camFocusSet = false;
          clearSight(cp, base, kc > 0.3);   // dalgıç sahnesinde de balıkların önü açık kalsın
        }
        cam.position.copy(cp);
        cam.lookAt(look);
      },
    };
  }

  function shotCrate(ctx) {
    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x0a0a0a);
    scene.add(new THREE.HemisphereLight(0xffffff, 0x3a2a1a, 0.6));
    const sunLight = new THREE.DirectionalLight(0xfff2d0, 3.2);
    sunLight.position.set(2, 12, 3);
    sunLight.castShadow = true;
    scene.add(sunLight);
    const wood = Art.canvasTex(256, 256, (g, w, h) => {
      for (let i = 0; i < 4; i++) {
        g.fillStyle = ['#a8794a', '#b6875a', '#9c6e42', '#b07f50'][i];
        g.fillRect(0, i * h / 4, w, h / 4 - 3);
        g.fillStyle = '#5b3d22'; g.fillRect(0, (i + 1) * h / 4 - 3, w, 3);
        g.strokeStyle = 'rgba(80,50,25,0.35)';
        for (let j = 0; j < 6; j++) { g.beginPath(); g.moveTo(0, i * h / 4 + 6 + j * 9); g.bezierCurveTo(w * 0.3, i * h / 4 + j * 9, w * 0.6, i * h / 4 + 14 + j * 9, w, i * h / 4 + 6 + j * 9); g.stroke(); }
      }
    });
    const wm = Art.std(0xffffff, { map: wood, rough: 0.85 });
    // tahta sandık: iç ölçüler W×D, yükseklik H, duvar kalınlığı T
    const W = 6, D = 4.4, H = 3.5, T = 0.18;
    const box = (w, h, d, x, y, z) => {
      const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), wm);
      m.position.set(x, y, z); m.castShadow = m.receiveShadow = true;
      scene.add(m);
      return m;
    };
    for (const s of [-1, 1]) {
      box(W + 2 * T, H, T, 0, H / 2, s * (D / 2 + T / 2));   // ön ve arka
      box(T, H, D, s * (W / 2 + T / 2), H / 2, 0);            // yanlar
    }
    box(W + 2 * T, T, D + 2 * T, 0, -T / 2, 0);               // taban
    // sandığın durduğu koyu zemin
    const ground = new THREE.Mesh(new THREE.PlaneGeometry(60, 60), Art.std(0x2a2018, { rough: 1 }));
    ground.rotation.x = -Math.PI / 2; ground.position.y = -T; ground.receiveShadow = true;
    scene.add(ground);
    // sandığın içindeki su kabı: sandığa rahatça sığar
    const TUB_R = 1.75;
    const tub = new THREE.Mesh(new THREE.CylinderGeometry(TUB_R, TUB_R - 0.15, 1.6, 32, 1, true), Art.std(0x5aa6d6, { rough: 0.4, side: THREE.DoubleSide }));
    tub.position.y = 0.8;
    scene.add(tub);
    const water = Art.circleWater(TUB_R - 0.05, { deep: 0x165d7a, shallow: 0x3ea0c0, sky: 0xbfe9ff });
    water.position.y = 1.4;
    scene.add(water);
    const fish = ['memo', 'pofi', 'kanat', 'zipir'].map((k) => { const f = Fish.create(k); f.root.scale.setScalar(0.9); scene.add(f.root); return f; });
    // kapak: duvarların dış ölçüsünde, tam oturur
    const lid = box(W + 2 * T, 0.22, D + 2 * T, 0, 0, 0);
    const cam = ctx.camera;
    const lidK = (rt, ev) => ease(sat((since(ev[0], rt) - 2.0) / 1.6));
    return {
      scene, music: () => 'sad',
      captions: [
        { who: 'Memo', text: L('Sonra bizi bir kutuya koydu.', 'Then he put us in a box.'), after: 0.4 },
        { who: 'Memo', text: L('Her yer kapkaranlık oldu…', 'Everything went dark…'), after: 0.3, ready: (rt, ev) => lidK(rt, ev) >= 1 },
      ],
      done: (rt, ev, dis) => since(dis[1], rt) > 1.0,
      update(rt, dt, ev) {
        fish.forEach((f, i) => {
          const a = rt * 0.9 + i * Math.PI / 2;
          f.root.position.set(Math.cos(a) * 0.95, 1.05, Math.sin(a) * 0.95);
          f.root.rotation.set(0, -a, 0);
          f.update(dt, { speed: 2, puffTarget: i === 1 ? 0.6 : 0 });
        });
        const k = lidK(rt, ev);
        lid.position.set(lerp(W + 2, 0, k), H + 0.11, 0);
        sunLight.intensity = 3.2 * (1 - k * 0.97);
        // önce yukarıdan sandığın içine (kovadaki balıklar), kapak gelirken çapraz yandan sandığın kendisine
        const kc = ease(sat((since(ev[0], rt) - 1.2) / 1.6));
        const top = new V(0.5 + Math.sin(rt * 0.4) * 0.2, H + 4.5 - Math.min(rt, 4) * 0.2, 2.4);
        const side = new V(-3.5, H + 3.2, 8.5);
        cam.position.lerpVectors(top, side, kc);
        cam.lookAt(0, lerp(1, H * 0.55, kc), 0);
      },
    };
  }

  function shotShop(ctx) {
    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x2b2f3a);
    scene.fog = new THREE.Fog(0x2b2f3a, 12, 30);
    scene.add(new THREE.HemisphereLight(0xfff4e0, 0x404858, 1.4));
    const lamp = new THREE.PointLight(0xffe6b0, 40, 20);
    lamp.position.set(0, 6, 3);
    lamp.castShadow = true;
    scene.add(lamp);
    const floor = new THREE.Mesh(new THREE.PlaneGeometry(40, 20), Art.std(0xffffff, { map: Art.canvasTex(128, 128, (g) => {
      for (let y = 0; y < 4; y++) for (let x = 0; x < 4; x++) { g.fillStyle = (x + y) % 2 ? '#d8d2c4' : '#bfb7a6'; g.fillRect(x * 32, y * 32, 32, 32); }
    }, { repeat: [10, 5] }), rough: 0.6 }));
    floor.rotation.x = -Math.PI / 2;
    floor.receiveShadow = true;
    scene.add(floor);
    const wall = new THREE.Mesh(new THREE.PlaneGeometry(40, 14), Art.std(0x7fc2b8, { rough: 0.9 }));
    wall.position.set(0, 7, -4);
    scene.add(wall);
    // tabela
    const sign = new THREE.Mesh(new THREE.PlaneGeometry(8, 1.6), new THREE.MeshStandardMaterial({ map: Art.canvasTex(512, 102, (g, w, h) => {
      g.fillStyle = '#ffcf4a'; g.fillRect(0, 0, w, h);
      g.fillStyle = '#c0392b'; g.font = 'bold 64px Trebuchet MS, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
      g.fillText(L('HAYVAN DÜKKÂNI', 'PET SHOP'), w / 2, h / 2 + 4);
    }), emissive: 0x332200, roughness: 0.6 }));
    sign.position.set(0, 9.2, -3.9);
    scene.add(sign);
    // raflarda ışıl ışıl akvaryumlar
    const tankMat = new THREE.MeshStandardMaterial({ color: 0x3fb7e0, emissive: 0x1b7fa8, emissiveIntensity: 0.9, transparent: true, opacity: 0.75, roughness: 0.2 });
    const shelfMat = Art.std(0x6b4a30, { rough: 0.8 });
    const tinyGeo = new THREE.ConeGeometry(0.08, 0.3, 6);
    tinyGeo.rotateZ(Math.PI / 2);
    const tinies = [];
    for (let row = 0; row < 3; row++) {
      const sh = new THREE.Mesh(new THREE.BoxGeometry(22, 0.2, 2), shelfMat);
      sh.position.set(0, 1.2 + row * 2.4, -3);
      scene.add(sh);
      for (let i = 0; i < 6; i++) {
        const tank = new THREE.Mesh(new THREE.BoxGeometry(2.6, 1.8, 1.4), tankMat);
        tank.position.set(-9 + i * 3.6, 2.2 + row * 2.4, -3);
        scene.add(tank);
        for (let j = 0; j < 4; j++) {
          const m = new THREE.Mesh(tinyGeo, Art.std([0xff7043, 0xffeb3b, 0x7c4dff, 0x00e5ff][(i + j + row) % 4], { emissive: 0x222222 }));
          m.userData = { cx: tank.position.x, cy: tank.position.y, cz: tank.position.z, a: rnd(0, 6), s: rnd(0.5, 1.2) };
          scene.add(m);
          tinies.push(m);
        }
      }
    }
    // dört poşet, her birinde bir balık
    const bags = ['memo', 'pofi', 'kanat', 'zipir'].map((k, i) => {
      const g = new THREE.Group();
      const bag = new THREE.Mesh(new THREE.SphereGeometry(0.95, 24, 18), new THREE.MeshPhysicalMaterial({ color: 0xffffff, transparent: true, opacity: 0.25, roughness: 0.1, clearcoat: 1, envMap: Art.env, envMapIntensity: 1.5, depthWrite: false }));
      bag.scale.set(1, 1.15, 1);
      const water = new THREE.Mesh(new THREE.SphereGeometry(0.85, 24, 18, 0, Math.PI * 2, Math.PI * 0.35, Math.PI * 0.65), new THREE.MeshStandardMaterial({ color: 0x5ec8ee, transparent: true, opacity: 0.35, depthWrite: false }));
      const knot = new THREE.Mesh(new THREE.ConeGeometry(0.25, 0.6, 12), bag.material);
      knot.position.y = 1.3;
      const tie = new THREE.Mesh(new THREE.TorusGeometry(0.12, 0.04, 6, 16), Art.std(0xe74c3c));
      tie.position.y = 1.1; tie.rotation.x = Math.PI / 2;
      const f = Fish.create(k);
      f.root.scale.setScalar(0.85);
      g.add(bag, water, knot, tie, f.root);
      const tag = new THREE.Mesh(new THREE.PlaneGeometry(1, 0.4), new THREE.MeshStandardMaterial({ map: Art.canvasTex(200, 80, (c, w, h) => {
        c.fillStyle = '#fff'; c.fillRect(0, 0, w, h);
        c.fillStyle = '#222'; c.font = 'bold 40px Trebuchet MS, sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle';
        c.fillText(Fish.KINDS[k].name, w / 2, h / 2 + 2);
      }) }));
      tag.position.set(0.6, 1.25, 0.3); tag.rotation.z = -0.3;
      g.add(tag);
      g.position.set(-4.5 + i * 3, 3.2, 1.5);
      scene.add(g);
      return { g, f, base: g.position.clone(), dir: [-1, 1, -0.4, 0.6][i] };
    });
    const cam = ctx.camera;
    return {
      scene, music: () => 'sad',
      captions: [
        { who: 'Memo', text: L('Kendimizi bir hayvan dükkânında bulduk.', 'We found ourselves in a pet shop.'), after: 0.5 },
        { who: 'Memo', text: L('Sonra herkes bizi ayrı ayrı evlere götürdü…', 'Then people took each of us to a different home…'), after: 0.5 },
        // poşetler gitmeden gelmesin
        { who: 'Memo', text: L('Arkadaşlarım… Nereye gittiniz?', 'My friends… Where did you go?'), after: 0.2, ready: (rt, ev) => since(ev[1], rt) > 4.4 },
      ],
      done: (rt, ev, dis) => since(dis[2], rt) > 1.2,
      update(rt, dt, ev) {
        for (const m of tinies) {
          const u = m.userData;
          u.a += dt * u.s;
          m.position.set(u.cx + Math.cos(u.a) * 0.9, u.cy + Math.sin(u.a * 1.7) * 0.4, u.cz + Math.sin(u.a) * 0.4);
          m.rotation.y = -u.a + Math.PI / 2;
        }
        // önce Pofi, Kanat ve Zıpır'ın poşetleri gider; Memo yalnız kalır
        const tLeave = since(ev[1], rt);
        const order = [1, 2, 3];
        bags.forEach((b, i) => {
          const leave = order.indexOf(i);
          const k = leave >= 0 && tLeave > 0 ? ease(sat((tLeave - 0.4 - leave * 1.1) / 1.6)) : 0;
          b.g.position.set(b.base.x + b.dir * k * 6, b.base.y + Math.sin(rt * 2 + i) * 0.08 + k * 7, b.base.z);
          b.g.rotation.z = Math.sin(rt * 1.6 + i) * 0.08 + k * b.dir * 0.4;
          b.f.root.rotation.y = Math.PI / 2 + Math.sin(rt * 0.8 + i) * 0.6;
          b.f.update(dt, { speed: 0.8, mode: 'idle' });
        });
        const k = tLeave > 0 ? ease(sat((tLeave - 3.0) / 3)) : 0;
        cam.position.set(lerp(0, -4.5, k) + Math.sin(rt * 0.3) * 0.3, lerp(4.6, 3.6, k), lerp(9.5, 4.6, k));
        cam.lookAt(lerp(0, -4.5, k), 3.2, 1.5);
      },
    };
  }

  function shotRoom(ctx) {
    const scene = new THREE.Scene();
    const room = Level1.buildRoom(scene);
    const memo = Fish.create('memo');
    scene.add(memo.root);
    const cam = ctx.camera;
    const aq = room.aquariumCenter, win = room.windowCenter, pipe = room.pipeTop;
    return {
      scene, music: () => 'home',
      captions: [
        { who: 'Memo', text: L('Beni bir evde, bir akvaryuma koydular.', 'They put me in an aquarium in a house.'), after: 0.5 },
        { who: 'Memo', text: L('Ama odanın öbür ucunda açık bir pencere var. Dışarıda da bir yağmur borusu…', 'But there\'s an open window across the room. And outside, a drainpipe…'), after: 0.5 },
        // kamera pencereye varmadan gelmesin
        { who: 'Memo', text: L('Arkadaşlarımı bulacağım. Hep birlikte denize döneceğiz!', 'I\'ll find my friends. We\'ll all go back to the sea together!'), after: 0.2, ready: (rt, ev) => since(ev[1], rt) > 4.4 },
      ],
      done: (rt, ev, dis) => since(dis[2], rt) > 0.5 && since(ev[2], rt) > 4.6,
      update(rt, dt, ev) {
        room.update(dt);
        const a = rt * 0.7;
        memo.root.position.set(aq.x + Math.cos(a) * 2.5, aq.y + Math.sin(rt * 1.3) * 0.5, aq.z + Math.sin(a) * 1.2);
        memo.root.rotation.set(0, -a, 0);
        memo.update(dt, { speed: 2 });
        // akvaryumun önünden pencereye doğru kayan kamera, sonra Memo'ya geri döner
        const k1 = ease(sat(since(ev[1], rt) / 4.2));
        const from = new V(aq.x + 1.5 + Math.sin(rt * 0.3) * 0.4, aq.y + 1.2, aq.z + 9);
        const to = new V(win.x - 14, win.y + 2, win.z + 6);
        cam.position.lerpVectors(from, to, k1);
        const lookB = pipe.clone();
        cam.lookAt(memo.root.position.clone().lerp(lookB, k1));
        const k3 = ease(sat(since(ev[2], rt) / 4.5));
        if (k3 > 0) {
          cam.position.lerp(new V(aq.x + 1, aq.y + 0.5, aq.z + 5), k3);
          cam.lookAt(memo.root.position.clone().lerp(lookB, 1 - k3));
        }
      },
    };
  }

  // ---------- çalıştırıcı ----------
  function create(ctx) {
    const makers = [shotReef, shotCrate, shotShop, shotRoom];
    let idx = -1, shot = null, done = false;
    let rt = 0, capIdx = 0, showing = false, wait = 0, ev = [], dis = [], ending = -1;

    function next() {
      if (shot) ctx.dispose(shot.scene);
      idx++;
      if (idx >= makers.length) { done = true; return; }
      Art.forgetWater();
      shot = makers[idx](ctx);
      rt = 0; capIdx = 0; showing = false; wait = 0; ev = []; dis = []; ending = -1;
      UI.caption(null);
    }
    next();

    return {
      get scene() { return shot ? shot.scene : null; },
      update(dt) {
        if (done) return false;
        if (Input.pressed.cancel) { done = true; UI.caption(null); UI.fade(false); return false; }
        rt += dt;
        Sound.startMusic(shot.music(rt, ev));
        if (showing) {
          // yazı ekranda: dokununca kaybolur, film zaten akmaya devam ediyor
          if (Input.pressed.confirm || Input.pressed.jump) {
            showing = false;
            dis[capIdx - 1] = rt;
            wait = 0;
            UI.caption(null);
            Sound.play('ui');
          }
        } else if (capIdx < shot.captions.length) {
          wait += dt;
          const c = shot.captions[capIdx];
          if (wait >= c.after && (!c.ready || c.ready(rt, ev, dis))) {
            ev[capIdx++] = rt;
            showing = true;
            UI.caption(c.who, c.text, true);
          }
        } else if (ending < 0 && shot.done(rt, ev, dis)) ending = rt;
        shot.update(rt, dt, ev, dis);
        // çekimler arasında kısa kararma
        UI.fade(rt < 0.25 || (ending >= 0 && rt - ending > 0));
        if (ending >= 0 && rt - ending > 0.6) next();
        return !done;
      },
      dispose() { if (shot) ctx.dispose(shot.scene); UI.caption(null); },
    };
  }

  return { create, diver, net };
})();
