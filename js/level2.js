'use strict';

// 2. bölüm: Boru kaydırağı. Memo yağmur borusundan aşağı kayıyor; boru toprağın altına girip
// kıvrıla kıvrıla bahçeye çıkıyor. Sağa sola kayarak engellerden kaç, zıplayarak üstlerinden geç.
const Level2 = (() => {
  const rnd = Art.rnd;
  const R = 2.3;              // borunun iç yarıçapı
  const FR = 0.42;            // balığın duvardan yüksekliği

  function pipeTex() {
    return Art.canvasTex(512, 256, (g, w, h) => {
      const gr = g.createLinearGradient(0, 0, 0, h);
      gr.addColorStop(0, '#b9c2c9'); gr.addColorStop(0.5, '#d6dde2'); gr.addColorStop(1, '#b9c2c9');
      g.fillStyle = gr; g.fillRect(0, 0, w, h);
      g.fillStyle = 'rgba(0,0,0,0.05)';
      for (let i = 0; i < 40; i++) g.fillRect(Math.random() * w, 0, 1 + Math.random() * 3, h);
      // ek yeri halkası
      g.fillStyle = '#8d979f'; g.fillRect(0, 0, 18, h);
      g.fillStyle = '#e6ecef'; g.fillRect(18, 0, 4, h);
      // borunun üstündeki yazı
      g.fillStyle = 'rgba(40,90,160,0.75)';
      g.font = 'bold 30px Trebuchet MS, sans-serif';
      g.fillText(L('Ø110  PVC  ATIK SU', 'Ø110  PVC  WASTE WATER'), 120, h * 0.78);
      g.fillStyle = 'rgba(60,70,60,0.25)';
      for (let i = 0; i < 25; i++) { g.beginPath(); g.ellipse(Math.random() * w, h * (0.35 + Math.random() * 0.3), 8 + Math.random() * 14, 3, 0, 0, 7); g.fill(); }
    });
  }

  function leafTex() {
    return Art.canvasTex(128, 128, (g, w, h) => {
      g.clearRect(0, 0, w, h);
      g.fillStyle = '#6b8e23';
      g.beginPath(); g.moveTo(w / 2, 4); g.quadraticCurveTo(w - 6, h / 2, w / 2, h - 4); g.quadraticCurveTo(6, h / 2, w / 2, 4); g.fill();
      g.strokeStyle = '#3d5a12'; g.lineWidth = 3;
      g.beginPath(); g.moveTo(w / 2, 8); g.lineTo(w / 2, h - 8); g.stroke();
      for (let i = 1; i < 6; i++) { g.beginPath(); g.moveTo(w / 2, i * 20); g.lineTo(w / 2 + 22, i * 20 - 12); g.moveTo(w / 2, i * 20); g.lineTo(w / 2 - 22, i * 20 - 12); g.stroke(); }
    });
  }
  function webTex() {
    return Art.canvasTex(256, 256, (g, w, h) => {
      g.clearRect(0, 0, w, h);
      g.strokeStyle = 'rgba(255,255,255,0.85)'; g.lineWidth = 2;
      for (let i = 0; i < 16; i++) { const a = i / 16 * Math.PI * 2; g.beginPath(); g.moveTo(w / 2, h / 2); g.lineTo(w / 2 + Math.cos(a) * w / 2, h / 2 + Math.sin(a) * h / 2); g.stroke(); }
      for (let r = 12; r < w / 2; r += 12) {
        g.beginPath();
        for (let i = 0; i <= 16; i++) { const a = i / 16 * Math.PI * 2; const rr = r + Math.sin(i * 3) * 2; g.lineTo(w / 2 + Math.cos(a) * rr, h / 2 + Math.sin(a) * rr); }
        g.stroke();
      }
    });
  }

  // Boru yolu: dik iniş, sonra toprağın altında kıvrılan, yavaş yavaş alçalan boru.
  function makeCurve() {
    const P = [
      [0, 0, 0], [0, -14, 0], [0, -26, 0.3], [0, -31, 4], [0, -33, 12],
      [4, -35, 24], [-4, -38, 38], [5, -41, 52], [15, -44, 61], [27, -49, 65],
      [39, -51, 61], [47, -53, 50], [49, -55, 37], [44, -59, 25], [33, -61, 18],
      [21, -62, 21], [12, -65, 30], [9, -68, 44], [13, -70, 58], [23, -72, 68],
      [37, -73, 74], [52, -74, 76], [66, -76, 72], [76, -77, 62], [80, -79, 48],
      [76, -81, 34], [66, -82, 26], [54, -84, 26], [46, -86, 34], [44, -88, 48],
      [50, -89, 60], [60, -90, 68], [74, -90, 72], [90, -91, 70],
    ].map(([x, y, z]) => new THREE.Vector3(x, y, z));
    return new THREE.CatmullRomCurve3(P, false, 'centripetal');
  }

  function create(ctx) {
    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x050608);
    scene.fog = new THREE.Fog(0x0a0c10, 14, 46);
    const curve = makeCurve();
    const pathLen = curve.getLength();

    // ---------- yol çerçeveleri (alt yön yerçekimine doğru) ----------
    const N = Math.ceil(pathLen * 2);
    const frames = [];
    let B = new THREE.Vector3(0, 0, -1);
    for (let i = 0; i <= N; i++) {
      const u = i / N;
      const p = curve.getPointAt(u), T = curve.getTangentAt(u).normalize();
      // önceki alt yönü bu teğete göre düzelt (paralel taşıma), sonra yavaşça "aşağı"ya çek
      B.addScaledVector(T, -B.dot(T)).normalize();
      const down = new THREE.Vector3(0, -1, 0);
      down.addScaledVector(T, -down.dot(T));
      const horiz = down.length();
      if (horiz > 0.05) B.lerp(down.normalize(), Math.min(1, horiz * 0.08)).normalize();
      const S = new THREE.Vector3().crossVectors(T, B).normalize();
      frames.push({ p, T, B: B.clone(), S, horiz });
    }
    function frameAt(s) {
      const f = Math.max(0, Math.min(N, s / pathLen * N));
      const i = Math.floor(f), k = f - i;
      const a = frames[i], b = frames[Math.min(N, i + 1)];
      return {
        p: a.p.clone().lerp(b.p, k), T: a.T.clone().lerp(b.T, k).normalize(),
        B: a.B.clone().lerp(b.B, k).normalize(), S: a.S.clone().lerp(b.S, k).normalize(), horiz: a.horiz + (b.horiz - a.horiz) * k,
      };
    }
    function offDir(f, th) { return f.B.clone().multiplyScalar(Math.cos(th)).addScaledVector(f.S, Math.sin(th)); }
    function pointOn(s, th, r) { const f = frameAt(s); return f.p.clone().addScaledVector(offDir(f, th), r); }

    // ---------- boru ----------
    const tex = pipeTex();
    tex.repeat.set(pathLen / 9, 1);
    tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
    const tubeMat = new THREE.MeshStandardMaterial({ color: 0xb8c0c8, map: tex, side: THREE.BackSide, roughness: 0.55, metalness: 0.05, envMap: Art.env, envMapIntensity: 0.12 });
    const tube = new THREE.Mesh(new THREE.TubeGeometry(curve, Math.ceil(pathLen * 1.5), R, 28, false), tubeMat);
    tube.receiveShadow = true;
    scene.add(tube);

    // borunun dibinde akan su şeridi
    const waterGeo = new THREE.BufferGeometry();
    const WS = Math.ceil(pathLen * 1.5), WA = 10;
    const wpos = [], wuv = [], widx = [];
    for (let i = 0; i <= WS; i++) {
      const s = i / WS * pathLen, f = frameAt(s);
      for (let j = 0; j <= WA; j++) {
        const th = -0.75 + 1.5 * j / WA;
        const q = f.p.clone().addScaledVector(offDir(f, th), R - 0.06);
        wpos.push(q.x, q.y, q.z);
        wuv.push(j / WA, s / 6);
      }
    }
    for (let i = 0; i < WS; i++) for (let j = 0; j < WA; j++) {
      const a = i * (WA + 1) + j, b = a + WA + 1;
      widx.push(a, b, a + 1, b, b + 1, a + 1);
    }
    waterGeo.setAttribute('position', new THREE.Float32BufferAttribute(wpos, 3));
    waterGeo.setAttribute('uv', new THREE.Float32BufferAttribute(wuv, 2));
    waterGeo.setIndex(widx);
    const waterMat = new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, side: THREE.DoubleSide, fog: true,
      uniforms: THREE.UniformsUtils.merge([THREE.UniformsLib.fog, { uTime: { value: 0 } }]),
      vertexShader: `varying vec2 vUv;
        #include <fog_pars_vertex>
        void main() { vUv = uv; vec4 mvPosition = modelViewMatrix * vec4(position, 1.0); gl_Position = projectionMatrix * mvPosition;
        #include <fog_vertex>
        }`,
      fragmentShader: `uniform float uTime; varying vec2 vUv;
        #include <fog_pars_fragment>
        void main() {
          float edge = smoothstep(0.0, 0.25, vUv.x) * smoothstep(1.0, 0.75, vUv.x);
          float s = sin(vUv.y * 9.0 - uTime * 10.0 + sin(vUv.x * 12.0) * 1.5) * 0.5 + 0.5;
          float s2 = sin(vUv.y * 23.0 - uTime * 16.0 + vUv.x * 30.0) * 0.5 + 0.5;
          vec3 c = mix(vec3(0.25, 0.55, 0.7), vec3(0.85, 0.97, 1.0), s * s2);
          gl_FragColor = vec4(c, edge * (0.45 + 0.4 * s * s2));
          #include <colorspace_fragment>
          #include <fog_fragment>
        }`,
    });
    scene.add(new THREE.Mesh(waterGeo, waterMat));

    // ışıklar: balığın önünde giden sıcak bir ışık ve tavandaki ızgaralardan sızan gün ışığı
    scene.add(new THREE.HemisphereLight(0x9fb4c8, 0x2a2a2a, 0.9));
    const headLight = new THREE.PointLight(0xfff0d0, 55, 26, 1.6);
    scene.add(headLight);
    const grates = [];
    for (let s = 70; s < pathLen - 20; s += 55) {
      const f = frameAt(s);
      const top = f.p.clone().addScaledVector(f.B, -(R - 0.05));
      const g = new THREE.Mesh(new THREE.CircleGeometry(0.9, 24), new THREE.MeshBasicMaterial({ color: 0xfff6d8 }));
      g.position.copy(top);
      g.lookAt(f.p);
      scene.add(g);
      const bars = new THREE.Group();
      for (let k = -2; k <= 2; k++) {
        const b = new THREE.Mesh(new THREE.BoxGeometry(0.1, 1.9, 0.08), new THREE.MeshBasicMaterial({ color: 0x222222 }));
        b.position.x = k * 0.35;
        bars.add(b);
      }
      bars.position.copy(top).addScaledVector(f.B, 0.02);
      bars.lookAt(f.p);
      scene.add(bars);
      const shaft = Art.lightShaft(0.8, 1.6, 2 * R - 0.2, { strength: 0.35, color: 0xfff2c8 });
      shaft.position.copy(top);
      shaft.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), f.B.clone().negate());
      scene.add(shaft);
      const pl = new THREE.PointLight(0xfff2c8, 40, 12, 1.8);
      pl.position.copy(f.p).addScaledVector(f.B, -1.2);
      scene.add(pl);
      grates.push(s);
    }

    // ---------- engeller ----------
    // th: açı (0 = dip), half: kapladığı açının yarısı, h: üstünden atlanabilmesi için yükseklik
    const obstacles = [];
    const leafMat = new THREE.MeshStandardMaterial({ map: leafTex(), transparent: true, alphaTest: 0.4, side: THREE.DoubleSide, roughness: 0.8 });
    const twigMat = Art.std(0x6b4a2b, { rough: 0.9 });
    function addLeaves(s, th) {
      const g = new THREE.Group();
      for (let i = 0; i < 9; i++) {
        const t2 = th + rnd(-0.5, 0.5);
        const p = pointOn(s + rnd(-0.4, 0.4), t2, R - rnd(0.1, 1.0));
        const m = new THREE.Mesh(new THREE.PlaneGeometry(rnd(0.9, 1.4), rnd(1.2, 1.8)), leafMat);
        m.position.copy(p);
        m.rotation.set(rnd(0, 6), rnd(0, 6), rnd(0, 6));
        g.add(m);
      }
      scene.add(g);
      obstacles.push({ s, th, half: 0.62, h: 9, kind: 'leaf', mesh: g });
    }
    function addTwig(s, th = 0) {
      const f = frameAt(s);
      const a = f.p.clone().addScaledVector(offDir(f, th - 1.0), R - 0.1);
      const b = f.p.clone().addScaledVector(offDir(f, th + 1.0), R - 0.1);
      const mid = a.clone().add(b).multiplyScalar(0.5);
      const m = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.2, a.distanceTo(b) + 0.5, 8), twigMat);
      m.position.copy(mid);
      m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), b.clone().sub(a).normalize());
      m.castShadow = true;
      scene.add(m);
      obstacles.push({ s, th, half: 1.0, h: 0.9, kind: 'twig', mesh: m });
    }
    function addCap(s, th) {
      const p = pointOn(s, th, R - 0.3);
      const f = frameAt(s);
      const m = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.55, 0.5, 20), Art.std([0xe53935, 0x1e88e5, 0xfdd835][(s | 0) % 3], { rough: 0.4 }));
      m.position.copy(p);
      m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), offDir(f, th).negate());
      scene.add(m);
      obstacles.push({ s, th, half: 0.32, h: 0.7, kind: 'cap', mesh: m });
    }
    function addWeb(s, hole) {
      const f = frameAt(s);
      const m = new THREE.Mesh(new THREE.CircleGeometry(R, 32), new THREE.MeshBasicMaterial({ map: webTex(), transparent: true, side: THREE.DoubleSide, depthWrite: false }));
      m.position.copy(f.p);
      m.lookAt(f.p.clone().add(f.T));
      scene.add(m);
      // açıklık: halka şeklinde bir delik görünsün diye ağın o kısmına koyu bir daire
      const hp = f.p.clone().addScaledVector(offDir(f, hole), R - 0.75);
      const ring = new THREE.Mesh(new THREE.RingGeometry(0.75, 0.88, 24), new THREE.MeshBasicMaterial({ color: 0x9fffb0, transparent: true, opacity: 0.8, side: THREE.DoubleSide }));
      ring.position.copy(hp).addScaledVector(f.T, -0.02);
      ring.lookAt(hp.clone().add(f.T));
      scene.add(ring);
      obstacles.push({ s, th: hole, half: 0.45, h: 99, kind: 'web', mesh: m, ring, invert: true });
    }

    // ---------- yemler ve inciler ----------
    const food = [];
    const pearls = [];
    function addFood(s, th) {
      const m = Art.food(food.length);
      m.position.copy(pointOn(s, th, R - FR - 0.1));
      scene.add(m);
      food.push({ s, th, m, got: false, ph: rnd(0, 6) });
    }
    function addPearl(id, s, th) {
      const m = Art.pearl();
      const f = frameAt(s);
      m.position.copy(pointOn(s, th, R - 0.55));
      m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), offDir(f, th).negate());
      scene.add(m);
      pearls.push({ id, s, th, m, got: false });
    }

    // dik inişte bir yem sütunu
    for (let s = 6; s < 26; s += 2.5) addFood(s, Math.sin(s * 0.3) * 0.8);
    // engel düzeni: her biri [tür, açı]; aralarına yem dizileri
    const plan = [
      ['cap', 0], ['leaf', -0.6], ['twig', 0], ['leaf', 0.6], ['cap', -0.5], ['web', 0.9],
      ['twig', 0], ['leaf', 0], ['cap', 0.4], ['cap', -0.4], ['web', -1.2], ['leaf', -0.8],
      ['twig', 0], ['leaf', 0.8], ['web', 0], ['cap', 0.6], ['twig', 0], ['leaf', 0],
      ['web', 1.6], ['cap', -0.6], ['twig', 0], ['leaf', -0.5], ['leaf', 0.5], ['web', -0.4],
    ];
    const first = 48;
    const gap = (pathLen - first - 40) / plan.length;
    plan.forEach(([k, th], i) => {
      const s = first + i * gap;
      if (k === 'cap') addCap(s, th);
      if (k === 'leaf') addLeaves(s, th);
      if (k === 'twig') addTwig(s, th);
      if (k === 'web') addWeb(s, th);
      // engelden sonra güvenli yolu gösteren yemler
      const safe = k === 'leaf' ? th + (th >= 0 ? -1.2 : 1.2) : (k === 'web' ? th : (k === 'twig' ? 0 : th + (th >= 0 ? -0.9 : 0.9)));
      for (let j = 1; j <= 4; j++) addFood(s + 2 + j * gap * 0.15, safe * (1 - j / 6));
    });
    // inciler borunun tavanına yakın, iki engelin arasında: oraya ancak bir yöne sürekli basarak tırmanılır
    addPearl(0, first + gap * 4.6, 2.4);
    addPearl(1, first + gap * 11.6, -2.5);
    addPearl(2, first + gap * 19.6, 2.6);

    // çıkış: bahçeye açılan ağız ve dışarıdan gelen ışık
    const endF = frameAt(pathLen);
    const exitGlow = new THREE.Mesh(new THREE.CircleGeometry(R * 1.05, 32), new THREE.MeshBasicMaterial({ color: 0xfff8e0, fog: false }));
    exitGlow.position.copy(endF.p).addScaledVector(endF.T, 0.3);
    exitGlow.lookAt(endF.p);
    scene.add(exitGlow);

    // ---------- balık ----------
    const memo = Fish.create('memo');
    scene.add(memo.root);

    const st = {
      id: 2, title: L('Boru Kaydırağı', 'The Pipe Slide'), scene,
      doneText: L('Memo borudan kayıp bahçedeki küçük havuza düştü!', 'Memo slid down the pipe and splashed into the little garden pond!'),
      state: 'play', timer: 0, time: 0,
      food, pearls,
      foodGot: 0, pearlsGot: [],
      sPos: 0, v: 14, th: 0, w: 0, h: 0, vh: 0,
      camTh: 0, shake: 0, stun: 0,
      start() {
        UI.team(['memo'], 'memo', () => {});
        UI.counts(0, food.length, 0);
        UI.dry(0, false);
        Sound.startMusic('pipe');
        UI.hint(L('Kaydır! {move} sağa sola kay, engellerden kaç. {jump} ile zıpla.', 'Wheee! Slide left and right {move} and dodge the obstacles. {jump} to jump.'), 7);
        this.place();
      },
      place() {
        const f = frameAt(this.sPos);
        const off = offDir(f, this.th);
        const r = R - FR - this.h;
        const p = f.p.clone().addScaledVector(off, r);
        memo.root.position.copy(p);
        const up = off.clone().negate();
        const z = f.T.clone();
        const x = new THREE.Vector3().crossVectors(up, z).normalize();
        const y = new THREE.Vector3().crossVectors(z, x);
        memo.root.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(x, y, z));
        memo.root.rotateZ(this.w * 0.12);
        if (this.stun > 0) memo.root.rotateY(Math.sin(this.time * 30) * 0.4 * this.stun);
      },
      update(dt) {
        this.time += dt;
        waterMat.uniforms.uTime.value = Art.time.value;
        if (this.state === 'done') { this.timer += dt; }
        const playing = this.state === 'play';
        const f = frameAt(this.sPos);

        if (playing) {
          // hız: yokuş aşağı hızlanır
          const slope = -f.T.y;
          this.v += (slope * 22 - 2) * dt;
          if (this.stun > 0) this.stun = Math.max(0, this.stun - dt);
          this.v = THREE.MathUtils.clamp(this.v, this.stun > 0 ? 4 : 11, 30);
          const prevS = this.sPos;
          this.sPos += this.v * dt;

          // açı: oyuncu iter, yerçekimi dibe çeker
          this.w += (-Input.move.x * 12 - Math.sin(this.th) * 10 * f.horiz - this.w * 2.4) * dt;
          this.th += this.w * dt;
          if (this.th > Math.PI) this.th -= Math.PI * 2;
          if (this.th < -Math.PI) this.th += Math.PI * 2;

          // zıplama: borunun ortasına doğru
          if (Input.pressed.jump && this.h <= 0.01) { this.vh = 9; Sound.play('leap'); }
          this.vh -= 28 * dt;
          this.h = Math.max(0, this.h + this.vh * dt);
          if (this.h <= 0 && this.vh < 0) { if (this.vh < -6) Sound.play('flop'); this.vh = 0; }
          this.h = Math.min(this.h, R * 1.2);

          // engellere çarpma
          for (const o of obstacles) {
            if (o.hit || o.s < prevS || o.s > this.sPos + 0.001) continue;
            const d = Math.abs(angleDiff(this.th, o.th));
            const blocked = o.invert ? d > o.half : (d < o.half + 0.15 && this.h < o.h);
            if (blocked) {
              o.hit = true;
              this.v *= o.kind === 'web' ? 0.25 : 0.35;
              this.stun = 0.8;
              this.shake = 0.6;
              this.vh = 4;
              Sound.play('bump');
              if (o.kind === 'web') { o.mesh.visible = false; if (o.ring) o.ring.visible = false; }
              if (!this.hintedWeb && o.kind === 'web') { this.hintedWeb = true; UI.hint(L('Örümcek ağında yeşil halkalı boşluktan geç!', 'Go through the gap with the green ring in the spider web!'), 5); }
            } else if (o.kind === 'web') {
              o.hit = true; Sound.play('whoosh'); o.mesh.material.opacity = 0.35; if (o.ring) o.ring.visible = false;
            }
          }

          // yemler ve inciler
          for (const fd of food) {
            if (fd.got || Math.abs(fd.s - this.sPos) > 1) continue;
            const d = Math.abs(angleDiff(this.th, fd.th)) * R;
            if (d < 0.9 && this.h < 1.4) {
              fd.got = true; scene.remove(fd.m); this.foodGot++; Sound.play('pickup');
              UI.counts(this.foodGot, food.length, this.pearlsGot.length);
            }
          }
          for (const pr of pearls) {
            if (pr.got || Math.abs(pr.s - this.sPos) > 1.2) continue;
            const d = Math.abs(angleDiff(this.th, pr.th)) * R;
            if (d < 1.2) {
              pr.got = true; scene.remove(pr.m); this.pearlsGot.push(pr.id); Sound.play('pearl');
              UI.toast(L('İnci buldun! ✨', 'You found a pearl! ✨'), 2.2);
              UI.counts(this.foodGot, food.length, this.pearlsGot.length);
            }
          }
          if (!this.hintedPearl && this.sPos > first + gap * 3.8) { this.hintedPearl = true; UI.hint(L('Tavanda bir inci parlıyor! Bir yöne basılı tut, borunun duvarına tırman.', 'A pearl is shining on the ceiling! Hold one direction to ride up the pipe wall.'), 6); }

          if (this.sPos >= pathLen - 1) {
            this.sPos = pathLen - 1;
            this.state = 'done';
            this.timer = 0;
            Sound.play('splash');
            Sound.play('win');
            UI.fade(true);
            setTimeout(() => UI.fade(false), 700);
          }
        }

        for (const fd of food) if (!fd.got) { fd.ph += dt * 3; fd.m.userData.spin.rotation.y += dt * 3; }
        for (const pr of pearls) if (!pr.got) pr.m.userData.halo.material.opacity = 0.5 + Math.sin(this.time * 4) * 0.25;

        this.place();
        memo.update(dt, { speed: this.v * 0.35, turn: -this.w * 0.15, mode: this.h > 0.2 ? 'air' : 'swim' });

        // kamera: balığın arkasında, balıkla birlikte dönerek
        this.camTh += angleDiff(this.camTh, this.th) * Math.min(1, dt * 5);
        const cf = frameAt(Math.max(0, this.sPos - 5));
        const ahead = frameAt(this.sPos + 4);
        const coff = offDir(cf, this.camTh);
        const cam = ctx.camera;
        cam.position.copy(cf.p).addScaledVector(coff, 0.9);
        if (this.shake > 0) {
          this.shake = Math.max(0, this.shake - dt);
          cam.position.x += rnd(-1, 1) * this.shake * 0.3; cam.position.y += rnd(-1, 1) * this.shake * 0.3;
        }
        cam.up.copy(coff).negate();
        cam.lookAt(ahead.p.clone().addScaledVector(offDir(ahead, this.camTh), 0.9));
        headLight.position.copy(frameAt(this.sPos + 3).p);
        exitGlow.material.color.setScalar(1 + Math.max(0, 1 - (pathLen - this.sPos) / 40) * 2);
      },
      dispose() { ctx.camera.up.set(0, 1, 0); },
    };
    return st;
  }

  return { create };
})();
