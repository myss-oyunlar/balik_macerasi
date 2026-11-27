'use strict';

// Açılış hikâyesi: resifte dört arkadaş, dalgıç, kutu, hayvan dükkânı ve Memo'nun yeni evi.
// Her "çekim" kendi sahnesini kurar; Memo yazılarla anlatır.
const Intro = (() => {
  const rnd = Art.rnd;
  const ease = (t) => t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
  const lerp = THREE.MathUtils.lerp;
  const sat = (t) => Math.min(1, Math.max(0, t));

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
    const bagGeo = new THREE.ConeGeometry(1.3, 2.6, 24, 6, true);
    bagGeo.rotateX(-Math.PI / 2);
    bagGeo.translate(0, 0, 1.3);
    const bag = new THREE.Mesh(bagGeo, new THREE.MeshStandardMaterial({ map: tex, transparent: true, alphaTest: 0.3, side: THREE.DoubleSide, roughness: 0.9 }));
    bag.scale.z = -1;
    g.add(bag);
    g.userData.inside = (i) => new THREE.Vector3(Math.cos(i * 1.7) * 0.4, Math.sin(i * 2.3) * 0.35, 1.0 + (i % 2) * 0.4);
    return g;
  }

  // ---------- çekimler ----------
  function shotReef(ctx) {
    const scene = new THREE.Scene();
    const reef = Reef.build(scene);
    const fish = ['memo', 'pofi', 'kanat', 'zipir'].map((k) => {
      const f = Fish.create(k);
      scene.add(f.root);
      return f;
    });
    const offs = [new THREE.Vector3(0, 0, 0), new THREE.Vector3(-0.4, 0.5, 1.5), new THREE.Vector3(0.3, 0.7, -1.4), new THREE.Vector3(-0.8, -0.4, 2.8)];
    const d = diver();
    d.scale.setScalar(1.5);
    d.visible = false;
    scene.add(d);
    const n = net();
    n.visible = false;
    scene.add(n);
    const caught = [false, false, false, false];
    const bub = Art.bubbles([{ x: 0, y: 0, z: 0, top: 13, spread: 0.1 }], 40, 0.25);
    scene.add(bub);
    const regPos = new THREE.Vector3();
    bub.userData.emitter = null;

    const cam = ctx.camera;
    return {
      scene,
      dur: 36,
      music: (t) => (t < 21 ? 'reef' : 'sad'),
      captions: [
        [0.6, 'Memo', 'Merhaba! Ben Memo. Bir palyaço balığıyım.'],
        [4.6, 'Memo', 'Bunlar da benim en iyi arkadaşlarım.'],
        [8.2, 'Memo', 'Bu Pofi. Balon balığı. Korkunca kocaman şişer!'],
        [11.8, 'Memo', 'Bu Kanat. Uçan balık. Sudan fırlayıp süzülebilir!'],
        [15.4, 'Memo', 'Bu da Zıpır. Çamur zıplayanı. Karada bile yürüyebilir!'],
        [18.8, 'Memo', 'Her gün birlikte yüzer, birlikte oynardık…'],
        [22.0, 'Memo', 'Ama bir gün…'],
        [25.0, 'Memo', 'Yukarıdan kocaman biri geldi!'],
        [29.2, 'Memo', 'Bizi ağıyla yakaladı!'],
      ],
      update(t, dt) {
        reef.update(dt);
        bub.userData.update(dt);
        bub.visible = d.visible;
        // grup sağa doğru yüzer, 21. saniyede şakayığın yanında durur
        const travel = Math.min(t, 21);
        const base = new THREE.Vector3(-9 + travel * 0.42, 3 + Math.sin(t * 0.7) * 0.3, 1.5);
        fish.forEach((f, i) => {
          const p = base.clone().add(offs[i]);
          p.y += Math.sin(t * 1.3 + i) * 0.18;
          let yaw = Math.PI / 2 + Math.sin(t * 0.8 + i) * 0.12;
          let mode = 'swim', puff = 0;
          // tanıtım hareketleri
          if (i === 0 && t > 0.6 && t < 3.5) yaw = Math.PI / 2 + Math.sin(sat((t - 0.6) / 2.9) * Math.PI) * 1.2;
          if (i === 1 && t > 8.6 && t < 11) puff = 1;
          if (i === 2 && t > 12.2 && t < 14.6) {
            const k = (t - 12.2) / 2.4;
            p.y += Math.sin(k * Math.PI) * 4;
            p.x += Math.sin(k * Math.PI) * 1.5;
            mode = 'glide';
          }
          if (i === 3 && t > 15.8 && t < 18.5) { p.y += Math.abs(Math.sin((t - 15.8) * 4)) * 0.9; mode = 'land'; }
          // dalgıç gelince korkup birbirine sokulurlar
          if (t > 23) {
            const k = sat((t - 23) / 2);
            p.lerp(base.clone().add(offs[i].clone().multiplyScalar(0.45)), k);
            yaw = lerp(yaw, -Math.PI / 2 + Math.sin(t * 5 + i) * 0.4, k);
            if (i === 1) puff = 1;
          }
          if (caught[i]) {
            const ip = n.localToWorld(n.userData.inside(i));
            p.copy(ip);
            yaw = n.rotation.y + Math.sin(t * 9 + i) * 0.6;
          }
          f.root.position.copy(p);
          f.root.rotation.set(0, yaw, mode === 'glide' ? -0.4 : 0);
          f.update(dt, { speed: t < 21 ? 2.5 : 1, mode, puffTarget: puff });
        });

        // dalgıç ve ağ
        const group = base.clone();
        if (t > 22) {
          d.visible = true;
          const k = ease(sat((t - 22) / 5));
          d.position.set(group.x + 3, lerp(16, group.y + 3.2, k), group.z - 3);
          d.rotation.set(lerp(1.2, 0.35, k), -2.4, 0);
          d.userData.legs.forEach((l, i) => { l.rotation.x = Math.PI / 2 + Math.sin(t * 3 + i * Math.PI) * 0.25; });
          d.userData.arms[1].rotation.x = -1.2 + Math.sin(t * 2) * 0.1;
          d.userData.head.getWorldPosition(regPos);
          bub.userData.emitter = regPos;
          bub.position.copy(regPos);
        }
        if (t > 26.5) {
          n.visible = true;
          // ağ, balıkların içinden geçecek şekilde yay çizer
          const k = ease(sat((t - 27.2) / 2.2));
          const a = lerp(-1.6, 1.4, k);
          n.position.set(group.x + Math.sin(a) * 3.2, group.y + 0.2 - Math.cos(a) * 0.6, group.z + 1.2 + Math.cos(a) * 1.2);
          n.rotation.set(0, Math.PI / 2 + a * 0.6, 0);
          if (t > 30.5) {
            const up = ease(sat((t - 30.5) / 4));
            n.position.y += up * 12;
            d.position.y += up * 12;
          }
          fish.forEach((f, i) => {
            if (!caught[i] && f.root.position.distanceTo(n.position) < 1.9 && t > 27.6) caught[i] = true;
          });
          if (t > 29.4) caught.fill(true);
        }

        // kamera
        if (t < 21) {
          cam.position.set(base.x + 2.4 - Math.sin(t * 0.15) * 1.2, base.y + 0.7, base.z + 4.6);
          cam.lookAt(base.x + 0.4, base.y + 0.3, base.z + 0.6);
        } else {
          const k = ease(sat((t - 21) / 3));
          cam.position.set(base.x + lerp(3.2, -1.5, k), base.y + lerp(0.9, -1.6, k), base.z + lerp(6.5, 7.5, k));
          const look = new THREE.Vector3(base.x, base.y + lerp(0.3, 3.5, k), base.z);
          if (t > 30.5) look.y += ease(sat((t - 30.5) / 4)) * 8;
          cam.lookAt(look);
        }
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
    const wm = Art.std(0xffffff, { map: wood, rough: 0.85, side: THREE.DoubleSide });
    const W = 6, D = 4, H = 3.5;
    const walls = [[W, H, 0, H / 2, -D / 2, 0], [W, H, 0, H / 2, D / 2, 0], [D, H, -W / 2, H / 2, 0, Math.PI / 2], [D, H, W / 2, H / 2, 0, Math.PI / 2]];
    for (const [w, h, x, y, z, ry] of walls) {
      const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), wm);
      m.position.set(x, y, z); m.rotation.y = ry; m.receiveShadow = true;
      scene.add(m);
    }
    const floor = new THREE.Mesh(new THREE.PlaneGeometry(W, D), wm);
    floor.rotation.x = -Math.PI / 2;
    scene.add(floor);
    // kutunun içindeki su kabı
    const tub = new THREE.Mesh(new THREE.CylinderGeometry(2.2, 2, 1.6, 32, 1, true), Art.std(0x5aa6d6, { rough: 0.4, side: THREE.DoubleSide }));
    tub.position.y = 0.8;
    scene.add(tub);
    const water = Art.circleWater(2.15, { deep: 0x165d7a, shallow: 0x3ea0c0, sky: 0xbfe9ff });
    water.position.y = 1.4;
    scene.add(water);
    const fish = ['memo', 'pofi', 'kanat', 'zipir'].map((k) => { const f = Fish.create(k); f.root.scale.setScalar(0.9); scene.add(f.root); return f; });
    const lid = new THREE.Mesh(new THREE.BoxGeometry(W + 0.4, 0.2, D + 0.4), Art.std(0xffffff, { map: wood, rough: 0.85 }));
    lid.castShadow = true;
    scene.add(lid);
    const cam = ctx.camera;
    return {
      scene, dur: 7, music: () => 'sad',
      captions: [[0.3, 'Memo', 'Sonra bizi bir kutuya koydu.'], [3.6, 'Memo', 'Her yer kapkaranlık oldu…']],
      update(t, dt) {
        fish.forEach((f, i) => {
          const a = t * 0.9 + i * Math.PI / 2;
          f.root.position.set(Math.cos(a) * 1.2, 1.05, Math.sin(a) * 1.2);
          f.root.rotation.set(0, -a, 0);
          f.update(dt, { speed: 2, puffTarget: i === 1 ? 0.6 : 0 });
        });
        const k = ease(sat((t - 2.8) / 1.6));
        lid.position.set(lerp(W + 1, 0, k), H + 0.1, 0);
        sunLight.intensity = 3.2 * (1 - k * 0.97);
        cam.position.set(0.5, H + 4.5 - t * 0.2, 2.4);
        cam.lookAt(0, 1, 0);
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
    const floor = new THREE.Mesh(new THREE.PlaneGeometry(40, 20), Art.std(0xffffff, { map: Art.canvasTex(128, 128, (g, w, h) => {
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
      g.fillText('HAYVAN DÜKKÂNI', w / 2, h / 2 + 4);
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
      scene, dur: 12, music: () => 'sad',
      captions: [[0.4, 'Memo', 'Kendimizi bir hayvan dükkânında bulduk.'], [4.4, 'Memo', 'Sonra herkes bizi ayrı ayrı evlere götürdü…'], [8.6, 'Memo', 'Arkadaşlarım… Nereye gittiniz?']],
      update(t, dt) {
        for (const m of tinies) {
          const u = m.userData;
          u.a += dt * u.s;
          m.position.set(u.cx + Math.cos(u.a) * 0.9, u.cy + Math.sin(u.a * 1.7) * 0.4, u.cz + Math.sin(u.a) * 0.4);
          m.rotation.y = -u.a + Math.PI / 2;
        }
        // önce Pofi, Kanat ve Zıpır'ın poşetleri gider; Memo yalnız kalır
        const order = [1, 2, 3];
        bags.forEach((b, i) => {
          const leave = order.indexOf(i);
          let k = 0;
          if (leave >= 0) k = ease(sat((t - 4.8 - leave * 1.1) / 1.6));
          b.g.position.set(b.base.x + b.dir * k * 6, b.base.y + Math.sin(t * 2 + i) * 0.08 + k * 7, b.base.z);
          b.g.rotation.z = Math.sin(t * 1.6 + i) * 0.08 + k * b.dir * 0.4;
          b.f.root.rotation.y = Math.PI / 2 + Math.sin(t * 0.8 + i) * 0.6;
          b.f.update(dt, { speed: 0.8, mode: 'idle' });
        });
        const k = ease(sat((t - 7.5) / 3));
        cam.position.set(lerp(0, -4.5, k), lerp(4.6, 3.6, k), lerp(9.5, 4.6, k));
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
      scene, dur: 13, music: () => 'home',
      captions: [
        [0.4, 'Memo', 'Beni bir evde, bir akvaryuma koydular.'],
        [4.2, 'Memo', 'Ama odanın öbür ucunda açık bir pencere var. Dışarıda da bir yağmur borusu…'],
        [8.8, 'Memo', 'Arkadaşlarımı bulacağım. Hep birlikte denize döneceğiz!'],
      ],
      update(t, dt) {
        room.update(dt);
        const a = t * 0.7;
        memo.root.position.set(aq.x + Math.cos(a) * 2.5, aq.y + Math.sin(t * 1.3) * 0.5, aq.z + Math.sin(a) * 1.2);
        memo.root.rotation.set(0, -a, 0);
        memo.update(dt, { speed: 2 });
        // akvaryumun önünden pencereye doğru kayan kamera
        const k1 = ease(sat((t - 3.6) / 4.2));
        const from = new THREE.Vector3(aq.x + 1.5, aq.y + 1.2, aq.z + 9);
        const to = new THREE.Vector3(win.x - 14, win.y + 2, win.z + 6);
        cam.position.lerpVectors(from, to, k1);
        const lookA = memo.root.position.clone();
        const lookB = pipe.clone();
        const k2 = ease(sat((t - 4) / 4));
        cam.lookAt(lookA.lerp(lookB, k2));
        if (t > 8.5) {
          const k3 = ease(sat((t - 8.5) / 4.5));
          cam.position.lerp(new THREE.Vector3(aq.x + 1, aq.y + 0.5, aq.z + 5), k3);
          cam.lookAt(memo.root.position.clone().lerp(lookB, 1 - k3));
        }
      },
    };
  }

  // ---------- çalıştırıcı ----------
  function create(ctx) {
    const makers = [shotReef, shotCrate, shotShop, shotRoom];
    let idx = -1, shot = null, t = 0, capIdx = 0, done = false, fading = 0;

    function next() {
      if (shot) ctx.dispose(shot.scene);
      idx++;
      if (idx >= makers.length) { done = true; return; }
      Art.forgetWater();
      shot = makers[idx](ctx);
      t = 0; capIdx = 0;
      UI.caption(null);
    }
    next();

    return {
      get scene() { return shot ? shot.scene : null; },
      update(dt) {
        if (done) return false;
        if (Input.pressed.confirm || Input.pressed.jump || Input.pressed.cancel) { done = true; UI.caption(null); UI.fade(false); return false; }
        t += dt;
        Sound.startMusic(shot.music(t));
        while (capIdx < shot.captions.length && t >= shot.captions[capIdx][0]) {
          const [, who, text] = shot.captions[capIdx++];
          UI.caption(who, text);
        }
        shot.update(t, dt);
        // çekimler arasında kısa kararma
        const left = shot.dur - t;
        UI.fade(left < 0.6 || t < 0.25);
        if (t >= shot.dur) next();
        return !done;
      },
      dispose() { if (shot) ctx.dispose(shot.scene); UI.caption(null); },
    };
  }

  return { create, diver, net };
})();
