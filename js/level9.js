'use strict';

// 9. bölüm: Nehir. Dört arkadaş nehirde denize doğru yüzer. Öndekini sen yönetirsin, diğerleri arkandan gelir.
// Taşlardan sağa sola kaç, kütüklerin üstünden zıpla, martı dalınca suyun altına dal. Yolda bir de şelale var!
const Level9 = (() => {
  const rnd = Art.rnd;
  const HALF = 7;            // nehrin yarı genişliği

  function makeCurve() {
    const P = [];
    let x = 0, z = 0, y = 0, a = 0;
    for (let i = 0; i < 34; i++) {
      a += Math.sin(i * 0.55) * 0.35;
      x += Math.sin(a) * 16; z += Math.cos(a) * 16;
      if (i === 19) y -= 9;          // şelale
      else y -= 0.25;
      P.push(new THREE.Vector3(x, y, z));
    }
    return new THREE.CatmullRomCurve3(P, false, 'centripetal', 0.3);
  }

  // Martı: beyaz gövde, sarı gaga, gri kanatlar (userData.wings çırpılır).
  function gull() {
    const g = new THREE.Group();
    const white = Art.std(0xf5f5f5, { rough: 0.6 });
    const body = new THREE.Mesh(new THREE.SphereGeometry(0.8, 14, 10), white);
    body.scale.set(0.8, 0.7, 1.6);
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.45, 12, 10), white);
    head.position.set(0, 0.4, 1.2);
    const beak = new THREE.Mesh(new THREE.ConeGeometry(0.12, 0.6, 8), Art.std(0xffb020));
    beak.rotation.x = Math.PI / 2; beak.position.set(0, 0.35, 1.75);
    g.add(body, head, beak);
    const wings = [];
    for (const sg of [-1, 1]) {
      const w = new THREE.Group();
      w.position.set(sg * 0.5, 0.2, 0);
      const m = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.06, 0.9), Art.std(0xd8dde2));
      m.position.x = sg * 1.3;
      w.add(m); g.add(w); wings.push(w);
    }
    g.traverse((o) => { if (o.isMesh) o.castShadow = true; });
    g.userData.wings = wings;
    return g;
  }

  function create(ctx) {
    const scene = new THREE.Scene();
    const fakeStage = { scene, world: new World(scene), updates: [], addUse() {} };
    const B = Props.builder(fakeStage);
    scene.background = new THREE.Color(0xa9d6f5);
    scene.fog = new THREE.Fog(0xbfe2f8, 60, 230);
    B.sky('#4f9ee8', '#e6f6ff', 500);
    const sun = B.sun({ pos: [60, 90, -20], area: 60 });
    const curve = makeCurve();
    const pathLen = curve.getLength();
    const N = Math.ceil(pathLen * 1.2);
    const frames = [];
    for (let i = 0; i <= N; i++) {
      const u = i / N;
      const p = curve.getPointAt(u), T = curve.getTangentAt(u);
      const side = new THREE.Vector3(T.z, 0, -T.x).normalize();
      frames.push({ p, T, side });
    }
    const frameAt = (s) => {
      const f = Math.max(0, Math.min(N, s / pathLen * N)), i = Math.floor(f), k = f - i;
      const a = frames[i], b = frames[Math.min(N, i + 1)];
      return { p: a.p.clone().lerp(b.p, k), T: a.T.clone().lerp(b.T, k).normalize(), side: a.side.clone().lerp(b.side, k).normalize() };
    };
    const at = (s, u, h = 0) => { const f = frameAt(s); return f.p.clone().addScaledVector(f.side, u).add(new V3(0, h, 0)); };

    // ---------- nehir suyu, yataklar ve kıyılar ----------
    // Nehir boyunca uzanan şerit: u0..u1 yanlara, yOff yükseklik.
    function stripGeo(u0, u1, yOff, cols) {
      const pos = [], uv = [], idx = [];
      for (let i = 0; i <= N; i++) {
        const f = frames[i];
        for (let j = 0; j <= cols; j++) {
          const u = u0 + (u1 - u0) * j / cols;
          const q = f.p.clone().addScaledVector(f.side, u);
          q.y += yOff(u, i);
          pos.push(q.x, q.y, q.z);
          uv.push(j / cols, i / N * pathLen / 10);
        }
      }
      for (let i = 0; i < N; i++) for (let j = 0; j < cols; j++) {
        const a = i * (cols + 1) + j, b = a + cols + 1;
        idx.push(a, a + 1, b, a + 1, b + 1, b);
      }
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
      g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
      g.setIndex(idx);
      g.computeVertexNormals();
      return g;
    }
    function strip(u0, u1, yOff, cols, mat) {
      const m = new THREE.Mesh(stripGeo(u0, u1, yOff, cols), mat);
      m.receiveShadow = true;
      scene.add(m);
      return m;
    }
    const wmesh = Art.waterSurface(stripGeo(-HALF - 1, HALF + 1, () => 0, 8), { deep: 0x1e7a8f, shallow: 0x5ccfd8, sky: 0xd8f2ff, opacity: 0.72, waveScale: 1.4 });
    wmesh.material.side = THREE.DoubleSide;
    scene.add(wmesh);
    const bedMat = Art.caustics(Art.std(0xffffff, { map: Art.sandTex(), rough: 0.95, side: THREE.DoubleSide }), { strength: 1.1, scale: 0.6 });
    strip(-HALF - 2, HALF + 2, (u) => -2.2 + Math.pow(Math.abs(u) / (HALF + 2), 2) * 1.6, 8, bedMat);
    const grassMat = Art.std(0xffffff, { map: Props.grassTex(), rough: 0.95, side: THREE.DoubleSide });
    const bankY = (u) => { const d = Math.abs(u) - HALF; return d < 0 ? -1 : Math.min(3, d * 0.6) + Math.sin(u) * 0.2; };
    strip(HALF - 1, HALF + 40, (u) => bankY(u), 12, grassMat);
    strip(-HALF - 40, -HALF + 1, (u) => bankY(u), 12, grassMat);

    // kıyı süsleri: ağaçlar, sazlar, kayalar
    for (let s = 10; s < pathLen - 10; s += 9) {
      const f = frameAt(s);
      for (const sg of [-1, 1]) {
        if (Math.random() < 0.55) {
          const p = f.p.clone().addScaledVector(f.side, sg * rnd(HALF + 6, HALF + 26));
          p.y += 2.5;
          B.tree(p.x, p.z, rnd(0.7, 1.3), p.y - 0.5);
        }
        const r = f.p.clone().addScaledVector(f.side, sg * rnd(HALF + 0.5, HALF + 2.5));
        for (let k = 0; k < 4; k++) B.add(new THREE.CylinderGeometry(0.05, 0.08, rnd(1.5, 2.8), 5), Art.std(0x6f8f3a), r.x + rnd(-0.6, 0.6), r.y, r.z + rnd(-0.6, 0.6), { cast: false });
      }
    }

    // ---------- şelale ----------
    let fallS = 0;
    for (let i = 1; i <= N; i++) if (frames[i].p.y - frames[i - 1].p.y < -0.25) { fallS = i / N * pathLen; break; }
    const fallTop = at(fallS - 4, 0), fallBot = at(fallS + 6, 0);
    const mist = Art.bubbles([{ x: fallBot.x, y: fallBot.y - 0.5, z: fallBot.z, top: fallBot.y + 4, spread: 5 }], 120, 0.5);
    scene.add(mist);
    for (const sg of [-1, 1]) {
      const p = at(fallS, sg * (HALF + 2.5));
      B.add(Reef.rockGeo(4), Art.std(0x7a7468, { flat: true }), p.x, fallTop.y - 4, p.z);
    }

    // ---------- engeller, yemler, inciler ----------
    const obstacles = [];
    const rockMat = Art.std(0x857f74, { rough: 0.9, flat: true });
    const logMat = Art.std(0x7a5232, { rough: 0.9 });
    const addRock = (s, u, r = 1.5) => {
      // kaya sudan belirgin şekilde çıksın
      const p = at(s, u, -0.3);
      const m = B.add(Reef.rockGeo(r, 1), rockMat, p.x, p.y, p.z);
      m.rotation.y = rnd(0, 6);
      m.scale.y = 1.7;
      obstacles.push({ s, u, half: r * 0.9, h: 99, kind: 'rock' });
    };
    const addLog = (s, u0, u1) => {
      const a = at(s, u0, 0.2), b = at(s, u1, 0.2);
      const m = B.add(new THREE.CylinderGeometry(0.6, 0.6, a.distanceTo(b), 12), logMat, (a.x + b.x) / 2, a.y, (a.z + b.z) / 2);
      m.quaternion.setFromUnitVectors(new V3(0, 1, 0), b.clone().sub(a).normalize());
      obstacles.push({ s, u: (u0 + u1) / 2, half: Math.abs(u1 - u0) / 2, h: 1.1, kind: 'log' });
    };
    const food = [], pearls = [];
    const addFood = (s, u, h = 0.2) => { const m = Art.food(food.length); m.position.copy(at(s, u, h)); scene.add(m); food.push({ s, u, h, m, got: false }); };
    const addPearl = (id, s, u, h) => { const m = Art.pearl(); m.position.copy(at(s, u, h)); scene.add(m); pearls.push({ id, s, u, h, m, got: false }); };
    const gulls = [];
    let s = 40;
    const pattern = ['rock', 'log', 'rocks', 'gull', 'log', 'rock', 'rocks', 'gull', 'log', 'rocks', 'gull', 'log', 'rock', 'gull'];
    let pi = 0;
    while (s < pathLen - 30) {
      if (Math.abs(s - fallS) < 18) { s += 18; continue; }
      const k = pattern[pi++ % pattern.length];
      const u = rnd(-3.5, 3.5);
      if (k === 'rock') { addRock(s, u, 1.8); for (let j = 1; j <= 4; j++) addFood(s + 2 + j * 2, u > 0 ? u - 4 : u + 4); }
      if (k === 'rocks') { addRock(s, -4, 1.4); addRock(s + 3, 4, 1.4); addRock(s + 6, 0.5, 1.2); for (let j = 1; j <= 4; j++) addFood(s + j * 2, (j % 2 ? -1.5 : 2)); }
      if (k === 'log') { const left = Math.random() < 0.5; addLog(s, left ? -HALF : -1, left ? 1 : HALF); for (let j = -1; j <= 1; j++) addFood(s + j * 1.4, left ? -2 : 2, 1.6 + (1 - Math.abs(j)) * 0.6); }
      if (k === 'gull') gulls.push({ s, state: 'wait', t: 0, tu: 0 });
      s += rnd(17, 23);
    }
    addPearl(0, pathLen * 0.25, -HALF + 1.2, 0.3);
    addPearl(1, fallS + 1, 0, -3);
    addPearl(2, pathLen * 0.8, HALF - 1.2, 2.3);

    const gullModel = gull();
    const gw = gullModel.userData.wings;
    gullModel.visible = false;
    scene.add(gullModel);
    const shadow = new THREE.Mesh(new THREE.CircleGeometry(1.4, 24), new THREE.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: 0, depthWrite: false }));
    shadow.rotation.x = -Math.PI / 2;
    scene.add(shadow);

    // ---------- balıklar ----------
    const kinds = ['memo', 'pofi', 'kanat', 'zipir'];
    const models = kinds.map((k) => { const f = Fish.create(k); scene.add(f.root); return f; });
    const trail = [];

    // denize çıkış: kumsal ve ufuk
    const endF = frameAt(pathLen);
    const sea = Art.rectWater(400, 400, { deep: 0x0d5f8f, shallow: 0x3fb4d8, sky: 0xe0f4ff, opacity: 0.85, waveScale: 2 });
    sea.position.set(endF.p.x + endF.T.x * 200, endF.p.y - 0.1, endF.p.z + endF.T.z * 200);
    scene.add(sea);

    const st = {
      id: 9, title: L('Nehir', 'The River'), scene, food, pearls,
      state: 'play', timer: 0, time: 0, foodGot: 0, pearlsGot: [],
      doneText: L('Nehir bitti, karşımızda koca deniz! Evimize çok az kaldı…', 'The river is behind us, and the big sea is ahead! We\'re almost home…'),
      sPos: 4, v: 13, u: 0, uv: 0, h: 0, vh: 0, stun: 0, shake: 0, fell: false,
      start() {
        UI.team(['memo'], 'memo', () => {});
        document.body.classList.remove('team');
        UI.counts(0, food.length, 0);
        UI.dry(0, false);
        Sound.startMusic('river');
        UI.hint(L('Nehirdesiniz! {move} sağa sola yüz, {jump} ile kütüklerin üstünden zıpla, martı gelince {down} ile dal!',
          'You\'re in the river! Swim left and right {move}, leap over logs with {jump}, and dive with {down} when a seagull comes!'), 9);
      },
      update(dt) {
        this.time += dt;
        if (this.state === 'done') this.timer += dt;
        const play = this.state === 'play';
        if (play) {
          this.stun = Math.max(0, this.stun - dt);
          const want = 13 + Input.move.y * 5;
          this.v += (want - this.v) * Math.min(1, dt * 2);
          if (this.stun > 0) this.v = Math.min(this.v, 6);
          const prevS = this.sPos;
          this.sPos += this.v * dt;
          // u, akışa bakana göre sola doğru artar (side vektörü); sağ tuşu u'yu azaltır
          this.uv += (-Input.move.x * 10 - this.uv) * Math.min(1, dt * 6);
          this.u = THREE.MathUtils.clamp(this.u + this.uv * dt * (this.stun > 0 ? 0.4 : 1), -HALF + 0.8, HALF - 0.8);
          const diving = Input.held.down && this.h <= 0.05;
          if (Input.pressed.jump && this.h > -0.3 && this.h < 0.3) { this.vh = 11; Sound.play('leap'); }
          if (this.h > 0 || this.vh > 0) {
            this.vh -= 30 * dt; this.h += this.vh * dt;
            if (this.h <= 0) { this.h = 0; this.vh = 0; Sound.play('splash'); }
          } else this.h += ((diving ? -1.4 : 0) - this.h) * Math.min(1, dt * 6);
          // engeller
          for (const o of obstacles) {
            if (o.hit || o.s < prevS || o.s > this.sPos) continue;
            if (Math.abs(this.u - o.u) < o.half + 0.5 && this.h < o.h) { o.hit = true; this.hitIt(); }
          }
          // şelale
          if (!this.fell && this.sPos > fallS - 3) { this.fell = true; UI.toast(L('Şelaleeee! 🌊', 'Waterfaaall! 🌊'), 2); Sound.play('whoosh'); }
          if (this.fell && !this.fellSplash && this.sPos > fallS + 6) { this.fellSplash = true; this.shake = 0.6; Sound.play('splash'); }
          // martılar
          for (const g of gulls) {
            if (g.state === 'wait' && this.sPos > g.s - 18) { g.state = 'aim'; g.t = 0; Sound.play('caw'); }
            if (g.state === 'aim' || g.state === 'dive') {
              g.t += dt;
              if (g.t < 1.1) g.tu = this.u;
              const target = at(this.sPos + 2, g.tu, 0.05);
              shadow.position.copy(target);
              shadow.material.opacity = Math.min(0.45, g.t * 0.4);
              gullModel.visible = true;
              const k = Math.min(1, g.t / 1.7);
              gullModel.position.copy(target).add(new V3(0, 14 * (1 - k) + 0.6, 0));
              gullModel.lookAt(target.x, target.y - 4, target.z);
              const fl = Math.sin(this.time * 16) * 0.6;
              gw[0].rotation.z = fl; gw[1].rotation.z = -fl;
              if (g.t > 1.7 && g.state === 'aim') {
                g.state = 'dive';
                if (Math.abs(this.u - g.tu) < 1.8 && this.h > -0.8) { this.hitIt(); UI.toast(L('Martı! Az kalsın…', 'Seagull! That was close…'), 1.6); }
                else Sound.play('splash');
              }
              if (g.t > 2.4) { g.state = 'gone'; gullModel.visible = false; shadow.material.opacity = 0; }
            }
          }
          // yemler ve inciler
          for (const fd of food) {
            if (fd.got || Math.abs(fd.s - this.sPos) > 1) continue;
            if (Math.abs(fd.u - this.u) < 1.1 && Math.abs(fd.h - this.h) < 1.4) { fd.got = true; scene.remove(fd.m); this.foodGot++; Sound.play('pickup'); UI.counts(this.foodGot, food.length, this.pearlsGot.length); }
          }
          for (const pr of pearls) {
            if (pr.got || Math.abs(pr.s - this.sPos) > 1.4) continue;
            if (Math.abs(pr.u - this.u) < 1.4 && Math.abs(pr.h - this.h) < 1.6) { pr.got = true; scene.remove(pr.m); this.pearlsGot.push(pr.id); Sound.play('pearl'); UI.toast(L('İnci buldun! ✨', 'You found a pearl! ✨'), 2); UI.counts(this.foodGot, food.length, this.pearlsGot.length); }
          }
          if (this.sPos >= pathLen - 2) { this.state = 'done'; this.timer = 0; Sound.play('win'); }
        }
        for (const fd of food) if (!fd.got) fd.m.userData.spin.rotation.y += dt * 3;

        // balıklar: lider ve arkasından gelenler
        const lead = at(this.sPos, this.u, this.h - 0.15);
        trail.unshift({ s: this.sPos, u: this.u, h: this.h });
        if (trail.length > 120) trail.pop();
        const offs = [[0, 0], [-1.6, 2.6], [1.6, 2.6], [0, 4.6]];
        models.forEach((m, i) => {
          let p, h = this.h;
          if (i === 0) p = lead;
          else {
            const tr = trail[Math.min(trail.length - 1, i * 8)];
            h = tr.h;
            p = at(Math.max(0, tr.s - offs[i][1]), THREE.MathUtils.clamp(tr.u + offs[i][0], -HALF + 0.8, HALF - 0.8), tr.h - 0.15);
          }
          m.root.position.lerp(p, i === 0 ? 1 : Math.min(1, dt * 10));
          const f = frameAt(this.sPos);
          m.root.rotation.set(0, Math.atan2(f.T.x, f.T.z) + (i === 0 ? -this.uv * 0.04 : 0), 0, 'YXZ');
          m.root.rotation.x = h > 0.2 ? -0.3 : 0;
          if (this.stun > 0 && i === 0) m.root.rotation.z = Math.sin(this.time * 30) * 0.4;
          m.update(dt, { speed: this.v * 0.4, mode: h > 0.3 ? 'air' : 'swim', turn: -this.uv * 0.1 });
        });

        // kamera
        const cam = ctx.camera;
        const back = at(Math.max(0, this.sPos - 7), this.u * 0.6, 4.2);
        cam.position.lerp(back, Math.min(1, dt * 5));
        if (this.shake > 0) { this.shake -= dt; cam.position.x += rnd(-0.4, 0.4); cam.position.y += rnd(-0.4, 0.4); }
        cam.lookAt(at(this.sPos + 8, this.u * 0.7, 0));
        sun.position.set(lead.x + 60, lead.y + 90, lead.z - 20);
        sun.target.position.copy(lead);
        mist.userData.update(dt);
        for (const u of fakeStage.updates) u(dt);
      },
      hitIt() {
        this.stun = 0.9; this.v *= 0.4; this.shake = 0.4;
        Sound.play('bump');
      },
      dispose() {},
    };
    // kamera ilk karede doğru yerde olsun
    ctx.camera.position.copy(at(0, 0, 5.5));
    ctx.camera.lookAt(at(10, 0, 0));
    return st;
  }

  return { create, gull };
})();
