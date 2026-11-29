'use strict';

// 1. bölüm: Memo'nun evi. Akvaryumdan kavanoza, kedinin su kabına, su birikintilerine,
// süs çeşmesine, vazoya ve pencere önündeki tepsiye zıplayarak yağmur borusuna ulaş.
const Level1 = (() => {
  const rnd = Art.rnd;
  const ROOM = { x0: -36, x1: 36, z0: -24, z1: 24, h: 30 };
  const WIN = { z0: -6, z1: 6, y0: 11, y1: 25 };

  // ---------- dokular ----------
  function floorTex() {
    return Art.canvasTex(512, 512, (g, w, h) => {
      const rows = 8;
      for (let r = 0; r < rows; r++) {
        let x = -Math.random() * 200;
        while (x < w) {
          const len = 160 + Math.random() * 200;
          const c = 120 + Math.random() * 30;
          g.fillStyle = `rgb(${c + 50 | 0},${c + 5 | 0},${c - 45 | 0})`;
          g.fillRect(x, r * h / rows, len, h / rows);
          g.strokeStyle = 'rgba(70,40,20,0.25)';
          for (let i = 0; i < 5; i++) {
            const y = r * h / rows + 6 + i * 11;
            g.beginPath(); g.moveTo(x, y); g.bezierCurveTo(x + len * 0.3, y + 4, x + len * 0.6, y - 4, x + len, y); g.stroke();
          }
          g.fillStyle = 'rgba(50,28,12,0.7)';
          g.fillRect(x, r * h / rows, 2, h / rows);
          x += len;
        }
        g.fillStyle = 'rgba(50,28,12,0.7)';
        g.fillRect(0, r * h / rows, w, 2);
      }
    }, { repeat: [5, 3.4] });
  }
  function wallTex() {
    return Art.canvasTex(256, 256, (g, w, h) => {
      g.fillStyle = '#f1e4c8'; g.fillRect(0, 0, w, h);
      for (let x = 0; x < w; x += 32) { g.fillStyle = 'rgba(214,190,150,0.35)'; g.fillRect(x, 0, 12, h); }
      g.fillStyle = 'rgba(120,160,120,0.35)';
      for (let y = 16; y < h; y += 64) for (let x = 22; x < w; x += 64) {
        g.beginPath(); g.ellipse(x, y, 5, 10, 0.6, 0, Math.PI * 2); g.fill();
        g.beginPath(); g.ellipse(x + 32, y + 32, 5, 10, -0.6, 0, Math.PI * 2); g.fill();
      }
    }, { repeat: [10, 4] });
  }
  function rugTex() {
    return Art.canvasTex(512, 512, (g, w, h) => {
      const cols = ['#2f6f73', '#e88a3c', '#f4e2c0', '#b8473b', '#2f6f73'];
      cols.forEach((c, i) => { g.fillStyle = c; g.fillRect(i * 28, i * 28, w - i * 56, h - i * 56); });
      g.strokeStyle = '#f4e2c0'; g.lineWidth = 6;
      for (let i = 0; i < 8; i++) { g.beginPath(); g.arc(w / 2, h / 2, 30 + i * 14, 0, Math.PI * 2); g.stroke(); }
      g.fillStyle = '#e88a3c';
      for (let a = 0; a < 12; a++) {
        g.save(); g.translate(w / 2, h / 2); g.rotate(a * Math.PI / 6);
        g.beginPath(); g.ellipse(0, 150, 14, 34, 0, 0, Math.PI * 2); g.fill(); g.restore();
      }
    });
  }
  function paintingTex(kind) {
    return Art.canvasTex(256, 192, (g, w, h) => {
      if (kind === 0) {
        const gr = g.createLinearGradient(0, 0, 0, h);
        gr.addColorStop(0, '#2a9bd1'); gr.addColorStop(1, '#0b3a62');
        g.fillStyle = gr; g.fillRect(0, 0, w, h);
        g.fillStyle = '#123e5e';
        g.beginPath(); g.ellipse(130, 110, 80, 32, 0, 0, Math.PI * 2); g.fill();
        g.beginPath(); g.moveTo(205, 110); g.lineTo(245, 80); g.lineTo(240, 140); g.fill();
        g.fillStyle = '#fff'; g.beginPath(); g.arc(80, 102, 5, 0, 7); g.fill();
        g.fillStyle = '#e8d38a'; g.fillRect(0, h - 22, w, 22);
      } else {
        const gr = g.createLinearGradient(0, 0, 0, h);
        gr.addColorStop(0, '#ffb35c'); gr.addColorStop(0.6, '#ff6f61'); gr.addColorStop(1, '#5b3a7a');
        g.fillStyle = gr; g.fillRect(0, 0, w, h);
        g.fillStyle = '#ffe08a'; g.beginPath(); g.arc(w / 2, h * 0.62, 36, 0, Math.PI * 2); g.fill();
        g.fillStyle = '#3b2a5a'; g.fillRect(0, h * 0.68, w, h);
      }
      g.strokeStyle = 'rgba(0,0,0,0.15)'; g.lineWidth = 2;
      for (let i = 0; i < 40; i++) { g.beginPath(); g.moveTo(Math.random() * w, Math.random() * h); g.lineTo(Math.random() * w, Math.random() * h); g.stroke(); }
    });
  }
  function posterTex() {
    return Art.canvasTex(512, 256, (g, w, h) => {
      const gr = g.createLinearGradient(0, 0, 0, h);
      gr.addColorStop(0, '#5fd3f0'); gr.addColorStop(1, '#0a4f72');
      g.fillStyle = gr; g.fillRect(0, 0, w, h);
      g.fillStyle = 'rgba(10,60,50,0.7)';
      for (let i = 0; i < 26; i++) {
        const x = Math.random() * w, hh = 60 + Math.random() * 140;
        g.beginPath(); g.moveTo(x, h); g.quadraticCurveTo(x + 20 * Math.sin(i), h - hh / 2, x + Math.random() * 10, h - hh); g.lineTo(x + 8, h); g.fill();
      }
      g.fillStyle = 'rgba(180,140,110,0.8)';
      for (let i = 0; i < 6; i++) { g.beginPath(); g.ellipse(Math.random() * w, h - 10, 30 + Math.random() * 40, 22, 0, Math.PI, 0); g.fill(); }
    });
  }
  function tabbyTex() {
    return Art.canvasTex(256, 128, (g, w, h) => {
      g.fillStyle = '#e8963c'; g.fillRect(0, 0, w, h);
      g.fillStyle = '#b8611d';
      for (let i = 0; i < 14; i++) {
        const x = i * w / 14 + 4;
        g.beginPath(); g.moveTo(x, 0); g.quadraticCurveTo(x + 10, h / 2, x - 2, h); g.lineTo(x + 7, h); g.quadraticCurveTo(x + 18, h / 2, x + 8, 0); g.fill();
      }
      g.fillStyle = 'rgba(255,240,220,0.9)'; g.fillRect(0, h * 0.78, w, h * 0.22);
    });
  }

  // Akan su (çeşme sütunları): aşağı kayan şeritler.
  function streamMaterial() {
    return new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, side: THREE.DoubleSide,
      uniforms: { uTime: Art.time },
      vertexShader: `varying vec2 vUv; varying vec3 vN; varying vec3 vV;
        void main() { vUv = uv; vec4 wp = modelMatrix * vec4(position, 1.0); vN = normalize(mat3(modelMatrix) * normal); vV = normalize(cameraPosition - wp.xyz); gl_Position = projectionMatrix * viewMatrix * wp; }`,
      fragmentShader: `uniform float uTime; varying vec2 vUv; varying vec3 vN; varying vec3 vV;
        void main() {
          float s = sin(vUv.y * 40.0 + uTime * 14.0 + sin(vUv.x * 25.0) * 2.0) * 0.5 + 0.5;
          float s2 = sin(vUv.y * 13.0 + uTime * 9.0 + vUv.x * 50.0) * 0.5 + 0.5;
          float edge = 1.0 - abs(dot(normalize(vN), normalize(vV)));
          vec3 c = mix(vec3(0.55, 0.85, 0.98), vec3(1.0), s * s2);
          gl_FragColor = vec4(c, 0.35 + 0.4 * s * s2 + edge * 0.3);
          #include <colorspace_fragment>
        }`,
    });
  }

  // ---------- kedi ----------
  function cat() {
    const g = new THREE.Group();
    const fur = Art.std(0xffffff, { map: tabbyTex(), rough: 0.9 });
    const white = Art.std(0xfff3e6, { rough: 0.9 });
    const body = new THREE.Mesh(new THREE.SphereGeometry(1, 28, 20), fur);
    body.scale.set(1.5, 1.05, 2.3);
    body.position.y = 1.0;
    g.add(body);
    const headPivot = new THREE.Group();
    headPivot.position.set(0, 1.4, 1.9);
    g.add(headPivot);
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.95, 26, 20), fur);
    head.scale.set(1.1, 0.95, 1);
    headPivot.add(head);
    for (const s of [-1, 1]) {
      const ear = new THREE.Mesh(new THREE.ConeGeometry(0.35, 0.7, 4), fur);
      ear.position.set(s * 0.55, 0.85, -0.05); ear.rotation.z = -s * 0.3;
      headPivot.add(ear);
      const inner = new THREE.Mesh(new THREE.ConeGeometry(0.2, 0.45, 4), Art.std(0xf4a6a6));
      inner.position.set(s * 0.55, 0.8, 0.08); inner.rotation.z = -s * 0.3;
      headPivot.add(inner);
      const cheek = new THREE.Mesh(new THREE.SphereGeometry(0.32, 14, 10), white);
      cheek.position.set(s * 0.22, -0.3, 0.8);
      headPivot.add(cheek);
    }
    const nose = new THREE.Mesh(new THREE.SphereGeometry(0.1, 10, 8), Art.std(0xe86d7d));
    nose.position.set(0, -0.1, 0.98);
    headPivot.add(nose);
    // gözler: kapalıyken çizgi, açıkken yeşil
    const eyes = [], lids = [];
    for (const s of [-1, 1]) {
      const e = new THREE.Group();
      e.position.set(s * 0.38, 0.15, 0.8);
      const ball = new THREE.Mesh(new THREE.SphereGeometry(0.2, 16, 12), Art.std(0x8be04a, { rough: 0.2, emissive: 0x2a5a10, ei: 0.4 }));
      const slit = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.3, 0.05), new THREE.MeshBasicMaterial({ color: 0x111111 }));
      slit.position.z = 0.17;
      e.add(ball, slit);
      e.scale.y = 0.05;
      headPivot.add(e);
      eyes.push(e);
      const lid = new THREE.Mesh(new THREE.TorusGeometry(0.17, 0.03, 6, 12, Math.PI), new THREE.MeshBasicMaterial({ color: 0x3a2010 }));
      lid.position.set(s * 0.38, 0.12, 0.92); lid.rotation.z = Math.PI;
      headPivot.add(lid);
      lids.push(lid);
    }
    const whiskerMat = new THREE.LineBasicMaterial({ color: 0xffffff });
    for (const s of [-1, 1]) for (let i = 0; i < 3; i++) {
      const geo = new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(s * 0.3, -0.25, 0.95), new THREE.Vector3(s * 1.2, -0.15 + (i - 1) * 0.15, 0.85)]);
      headPivot.add(new THREE.Line(geo, whiskerMat));
    }
    // ön patiler
    const paws = [];
    for (const s of [-1, 1]) {
      const p = new THREE.Group();
      p.position.set(s * 0.6, 0.35, 1.9);
      const leg = new THREE.Mesh(new THREE.CapsuleGeometry(0.28, 0.6, 4, 10), fur);
      leg.rotation.x = Math.PI / 2;
      leg.position.z = 0.3;
      const paw = new THREE.Mesh(new THREE.SphereGeometry(0.33, 12, 10), white);
      paw.position.z = 0.75;
      p.add(leg, paw);
      g.add(p);
      paws.push(p);
    }
    // kuyruk gövdenin etrafında kıvrılır
    const tailCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, 0.8, -2.1), new THREE.Vector3(1.3, 0.5, -1.8), new THREE.Vector3(1.9, 0.4, 0), new THREE.Vector3(1.5, 0.4, 1.6), new THREE.Vector3(0.6, 0.35, 2.3),
    ]);
    const tail = new THREE.Mesh(new THREE.TubeGeometry(tailCurve, 30, 0.28, 10), fur);
    g.add(tail);
    g.traverse((o) => { if (o.isMesh) o.castShadow = true; });
    // uyku "Z" harfleri
    const zTex = Art.canvasTex(64, 64, (c, w, h) => {
      c.font = 'bold 52px Trebuchet MS, sans-serif'; c.fillStyle = '#fff'; c.strokeStyle = '#3a5a8a'; c.lineWidth = 5;
      c.textAlign = 'center'; c.textBaseline = 'middle'; c.strokeText('Z', 32, 34); c.fillText('Z', 32, 34);
    });
    const zs = [];
    for (let i = 0; i < 3; i++) {
      const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: zTex, transparent: true, depthWrite: false }));
      g.add(s);
      zs.push(s);
    }
    const bangTex = Art.canvasTex(64, 64, (c, w, h) => {
      c.font = 'bold 56px Trebuchet MS, sans-serif'; c.fillStyle = '#ffdf3a'; c.strokeStyle = '#a33'; c.lineWidth = 6;
      c.textAlign = 'center'; c.textBaseline = 'middle'; c.strokeText('!', 32, 34); c.fillText('!', 32, 34);
    });
    const bang = new THREE.Sprite(new THREE.SpriteMaterial({ map: bangTex, transparent: true, depthWrite: false }));
    bang.position.set(0, 3.6, 1.9);
    bang.scale.setScalar(1.2);
    g.add(bang);

    let t = 0;
    g.userData.head = headPivot;     // şapka takmak için
    g.userData.animate = (dt, awake, swipe) => {
      t += dt;
      body.scale.y = 1.05 + Math.sin(t * 1.6) * 0.03 * (1 - awake);
      headPivot.position.y = 1.4 + awake * 0.9;
      headPivot.rotation.x = (1 - awake) * 0.35;
      for (const e of eyes) e.scale.y = awake > 0.55 ? Math.min(1, (awake - 0.55) * 4) : 0.05;
      for (const l of lids) l.visible = awake <= 0.55;
      zs.forEach((s, i) => {
        const k = ((t * 0.35 + i / 3) % 1);
        s.position.set(0.6 + k * 0.8, 2.4 + k * 2.2, 2.0);
        s.scale.setScalar(0.4 + k * 0.6);
        s.material.opacity = (1 - awake * 2) * Math.sin(k * Math.PI);
        s.visible = awake < 0.5;
      });
      bang.visible = awake > 0.8;
      bang.position.y = 3.6 + Math.sin(t * 12) * 0.1;
      paws[1].rotation.x = -swipe * 1.4;
      paws[1].position.y = 0.35 + swipe * 1.2;
      paws[1].position.z = 1.9 + swipe * 1.2;
    };
    return g;
  }

  // ---------- oda ----------
  // world verilirse katılar ve sular da eklenir; açılış hikâyesi sadece görüntüyü kullanır.
  function buildRoom(scene, world = null) {
    const updates = [];
    const S = (x0, y0, z0, x1, y1, z1, extra) => world && world.addBox(x0, y0, z0, x1, y1, z1, extra);
    const add = (geo, mat, x, y, z, opts = {}) => {
      const m = new THREE.Mesh(geo, mat);
      m.position.set(x, y, z);
      if (opts.ry) m.rotation.y = opts.ry;
      if (opts.rx) m.rotation.x = opts.rx;
      if (opts.rz) m.rotation.z = opts.rz;
      m.castShadow = opts.cast !== false;
      m.receiveShadow = true;
      (opts.parent || scene).add(m);
      return m;
    };
    const boxAt = (x0, y0, z0, x1, y1, z1, mat, solid = true, opts) => {
      const m = add(new THREE.BoxGeometry(x1 - x0, y1 - y0, z1 - z0), mat, (x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2, opts);
      if (solid) S(x0, y0, z0, x1, y1, z1);
      return m;
    };

    scene.background = new THREE.Color(0x8a9db0);

    // ışıklar: pencereden yağmurlu gün ışığı, içeride sıcak lambalar
    scene.add(new THREE.HemisphereLight(0xdfe9ff, 0x6a5040, 1.3));
    const day = new THREE.DirectionalLight(0xcfe0ff, 2.4);
    day.position.set(70, 45, 10);
    day.target.position.set(0, 0, 0);
    day.castShadow = true;
    day.shadow.mapSize.set(2048, 2048);
    const dc = day.shadow.camera;
    dc.left = -45; dc.right = 45; dc.top = 35; dc.bottom = -35; dc.near = 10; dc.far = 160;
    day.shadow.bias = -0.0004;
    day.shadow.normalBias = 0.05;
    scene.add(day, day.target);
    const lampLight = new THREE.PointLight(0xffc27a, 260, 40, 1.6);
    lampLight.position.set(-26, 16, 14);
    scene.add(lampLight);
    const ceilLight = new THREE.PointLight(0xffe2b8, 300, 60, 1.5);
    ceilLight.position.set(0, 26, 0);
    scene.add(ceilLight);
    const tankLight = new THREE.PointLight(0x7fe0ff, 60, 14, 1.8);
    tankLight.position.set(-26, 16, -19);
    scene.add(tankLight);
    // ışık haleleri, pencereden giren gün ışığı huzmesi ve havadaki toz
    Art.lampGlow(scene, -26, 16.3, 14, { size: 7, opacity: 0.55 });
    Art.lampGlow(scene, 0, 25.8, 0, { size: 6, opacity: 0.45 });
    const shaft = Art.lightShaft(4.5, 9, 34, { color: 0xdbe8ff, strength: 0.13 });
    shaft.position.set(35.5, 22, 0);
    shaft.rotation.z = -0.95;
    scene.add(shaft);
    updates.push(Art.dust(scene, [-34, 1, -22, 34, 28, 22], 260).userData.update);

    // zemin, duvarlar, tavan
    const floorMat = Art.std(0xffffff, { map: floorTex(), rough: 0.55 });
    const floor = add(new THREE.PlaneGeometry(ROOM.x1 - ROOM.x0, ROOM.z1 - ROOM.z0), floorMat, 0, 0, 0, { rx: -Math.PI / 2, cast: false });
    floor.receiveShadow = true;
    S(-60, -2, -40, 36, 0, 40);
    const wallMat = Art.std(0xffffff, { map: wallTex(), rough: 0.95 });
    const wall = (w, h, x, y, z, ry) => add(new THREE.PlaneGeometry(w, h), wallMat, x, y, z, { ry, cast: false });
    wall(72, 30, 0, 15, ROOM.z0, 0);
    wall(72, 30, 0, 15, ROOM.z1, Math.PI);
    wall(48, 30, ROOM.x0, 15, 0, Math.PI / 2);
    // sağ duvar pencere boşluğuyla
    wall(18, 30, ROOM.x1, 15, -15, -Math.PI / 2);
    wall(18, 30, ROOM.x1, 15, 15, -Math.PI / 2);
    wall(12, 11, ROOM.x1, 5.5, 0, -Math.PI / 2);
    wall(12, 5, ROOM.x1, 27.5, 0, -Math.PI / 2);
    S(ROOM.x0 - 1, 0, ROOM.z0, ROOM.x0, 30, ROOM.z1);
    S(ROOM.x0, 0, ROOM.z0 - 1, ROOM.x1, 30, ROOM.z0);
    S(ROOM.x0, 0, ROOM.z1, ROOM.x1, 30, ROOM.z1 + 1);
    S(ROOM.x1, 0, ROOM.z0, ROOM.x1 + 1, 30, WIN.z0);
    S(ROOM.x1, 0, WIN.z1, ROOM.x1 + 1, 30, ROOM.z1);
    S(ROOM.x1, 0, WIN.z0, ROOM.x1 + 1, WIN.y0, WIN.z1);
    S(ROOM.x1, WIN.y1, WIN.z0, ROOM.x1 + 1, 30, WIN.z1);
    const ceil = add(new THREE.PlaneGeometry(72, 48), Art.std(0xf7f2ea, { rough: 1 }), 0, 30, 0, { rx: Math.PI / 2, cast: false });
    ceil.receiveShadow = false;
    // süpürgelik
    const trim = Art.std(0xf4efe6, { rough: 0.6 });
    boxAt(ROOM.x0, 0, ROOM.z0, ROOM.x1, 1, ROOM.z0 + 0.25, trim, false);
    boxAt(ROOM.x0, 0, ROOM.z1 - 0.25, ROOM.x1, 1, ROOM.z1, trim, false);
    boxAt(ROOM.x0, 0, ROOM.z0, ROOM.x0 + 0.25, 1, ROOM.z1, trim, false);

    // halı
    add(new THREE.CircleGeometry(11, 48), Art.std(0xffffff, { map: rugTex(), rough: 1 }), -9, 0.03, 8, { rx: -Math.PI / 2, cast: false });

    // ---------- pencere ----------
    const frame = Art.std(0xfafafa, { rough: 0.4 });
    boxAt(33, 10.2, -8, 36.2, 11, 8, frame);                                  // pervaz
    boxAt(35.6, WIN.y0, WIN.z0 - 0.6, 36.4, WIN.y1, WIN.z0, frame, false);
    boxAt(35.6, WIN.y0, WIN.z1, 36.4, WIN.y1, WIN.z1 + 0.6, frame, false);
    boxAt(35.6, WIN.y1, WIN.z0 - 0.6, 36.4, WIN.y1 + 0.6, WIN.z1 + 0.6, frame, false);
    // dışarı açılmış kanat
    const sash = new THREE.Group();
    sash.position.set(36.2, WIN.y0, WIN.z1);
    sash.rotation.y = -1.2;
    scene.add(sash);
    boxAt(0, 0, -6, 0.3, 0.4, 0, frame, false, { parent: sash });
    boxAt(0, 13.6, -6, 0.3, 14, 0, frame, false, { parent: sash });
    boxAt(0, 0, -6, 0.3, 14, -5.6, frame, false, { parent: sash });
    boxAt(0, 0, -0.4, 0.3, 14, 0, frame, false, { parent: sash });
    add(new THREE.PlaneGeometry(5.2, 13.2), Art.glass(0xe8f6ff, 0.22), 0.15, 7, -3, { parent: sash, ry: Math.PI / 2, cast: false });
    // perdeler
    const curtainGeo = new THREE.PlaneGeometry(5, 22, 24, 1);
    const cp = curtainGeo.attributes.position;
    for (let i = 0; i < cp.count; i++) cp.setZ(i, Math.sin(cp.getX(i) * 3) * 0.35);
    curtainGeo.computeVertexNormals();
    const curtainMat = Art.std(0x5a8fb8, { rough: 0.95, side: THREE.DoubleSide });
    add(curtainGeo, curtainMat, 35, 15.5, -9.5, { ry: -Math.PI / 2 });
    add(curtainGeo, curtainMat, 35, 15.5, 9.5, { ry: -Math.PI / 2 });
    add(new THREE.CylinderGeometry(0.15, 0.15, 26, 8), Art.std(0x8a6a3a, { metal: 0.6, rough: 0.3 }), 35, 26.8, 0, { rx: Math.PI / 2 });
    // kalorifer
    const radMat = Art.std(0xf2f2f2, { rough: 0.35 });
    for (let i = 0; i < 14; i++) boxAt(34.9, 2, -5.5 + i * 0.8, 35.7, 8.5, -5.1 + i * 0.8, radMat, false);
    S(34.8, 2, -6, 35.8, 8.5, 6);

    // ---------- dışarısı: yağmurlu sokak ----------
    const sky = add(new THREE.PlaneGeometry(400, 160), new THREE.MeshBasicMaterial({ map: Art.canvasTex(64, 256, (g, w, h) => {
      const gr = g.createLinearGradient(0, 0, 0, h);
      gr.addColorStop(0, '#7d8ea3'); gr.addColorStop(0.6, '#b8c4cf'); gr.addColorStop(1, '#cfd6dc');
      g.fillStyle = gr; g.fillRect(0, 0, w, h);
    }), fog: false }), 140, 40, 0, { ry: -Math.PI / 2, cast: false });
    sky.receiveShadow = false;
    const street = add(new THREE.PlaneGeometry(120, 160), Art.std(0x4a4f57, { rough: 0.25, metal: 0.1 }), 90, -10, 0, { rx: -Math.PI / 2, cast: false });
    street.receiveShadow = false;
    const outerWall = Art.std(0xd8b48a, { rough: 0.95 });
    boxAt(36.4, -10, -60, 37, 40, WIN.z0 - 0.6, outerWall, false);
    boxAt(36.4, -10, WIN.z1 + 0.6, 37, 40, 60, outerWall, false);
    boxAt(36.4, -10, WIN.z0 - 0.6, 37, WIN.y0 - 0.8, WIN.z1 + 0.6, outerWall, false);
    boxAt(36.4, WIN.y1 + 0.6, WIN.z0 - 0.6, 37, 40, WIN.z1 + 0.6, outerWall, false);
    // karşıdaki evler
    const houseCols = [0xc97b63, 0x8fb3a3, 0xe0c36a, 0x9a8fc0, 0xd99a6c, 0x7fa0c0];
    const winTex = Art.canvasTex(128, 256, (g, w, h) => {
      g.fillStyle = '#fff'; g.fillRect(0, 0, w, h);
      for (let y = 0; y < 4; y++) for (let x = 0; x < 2; x++) {
        const lit = Math.random() < 0.4;
        g.fillStyle = lit ? '#ffe39a' : '#2e3b4a';
        g.fillRect(14 + x * 60, 16 + y * 60, 40, 44);
      }
    });
    for (let i = 0; i < 7; i++) {
      const h = rnd(30, 55), w = rnd(16, 24);
      const m = add(new THREE.BoxGeometry(14, h, w), new THREE.MeshStandardMaterial({ color: houseCols[i % 6], map: winTex, roughness: 0.9 }), 105, -10 + h / 2, -66 + i * 22, { cast: false });
      const roof = add(new THREE.ConeGeometry(w * 0.75, 8, 4), Art.std(0x7a3b2e), 105, -10 + h + 4, -66 + i * 22, { ry: Math.PI / 4, cast: false });
      m.receiveShadow = roof.receiveShadow = false;
    }
    const tree = new THREE.Group();
    tree.position.set(70, -10, -20);
    scene.add(tree);
    add(new THREE.CylinderGeometry(0.8, 1.2, 16, 10), Art.std(0x5a3d26), 0, 8, 0, { parent: tree });
    for (let i = 0; i < 6; i++) add(new THREE.IcosahedronGeometry(rnd(4, 6), 1), Art.std(0x4f8a46, { flat: true }), rnd(-4, 4), rnd(16, 22), rnd(-4, 4), { parent: tree });

    // yağmur
    const rainN = 900;
    const rainPos = new Float32Array(rainN * 6);
    const rainSeeds = [];
    for (let i = 0; i < rainN; i++) rainSeeds.push([rnd(37.5, 100), rnd(-10, 45), rnd(-60, 60)]);
    const rainGeo = new THREE.BufferGeometry();
    rainGeo.setAttribute('position', new THREE.BufferAttribute(rainPos, 3));
    const rain = new THREE.LineSegments(rainGeo, new THREE.LineBasicMaterial({ color: 0xd8e6f2, transparent: true, opacity: 0.45 }));
    rain.frustumCulled = false;
    scene.add(rain);
    updates.push((dt) => {
      for (let i = 0; i < rainN; i++) {
        const s = rainSeeds[i];
        s[1] -= 38 * dt;
        if (s[1] < -10) s[1] += 55;
        rainPos.set([s[0], s[1], s[2], s[0] - 0.15, s[1] - 1.1, s[2]], i * 6);
      }
      rainGeo.attributes.position.needsUpdate = true;
    });

    // yağmur borusu ve hunisi
    const pipeMat = Art.std(0xbfc6cc, { rough: 0.35, metal: 0.2 });
    const PIPE = { x: 40.5, z: 0, top: 12 };
    add(new THREE.CylinderGeometry(0.7, 0.7, 22, 20), pipeMat, PIPE.x, PIPE.top - 1.5 - 11, PIPE.z);
    const funnel = add(new THREE.CylinderGeometry(1.8, 0.75, 1.5, 28, 1, true), Art.std(0xc9d0d6, { rough: 0.3, metal: 0.3, side: THREE.DoubleSide }), PIPE.x, PIPE.top - 0.75, PIPE.z);
    add(new THREE.TorusGeometry(1.8, 0.1, 8, 32), pipeMat, PIPE.x, PIPE.top, PIPE.z, { rx: Math.PI / 2 });
    const funnelWater = Art.circleWater(1.55, { deep: 0x2a4a5a, shallow: 0x5a8aa0, sky: 0xc8d8e4, opacity: 0.8 });
    funnelWater.position.set(PIPE.x, PIPE.top - 0.5, PIPE.z);
    scene.add(funnelWater);
    for (const y of [4, -4]) boxAt(37, y - 0.2, -0.25, PIPE.x, y + 0.2, 0.25, pipeMat, false);
    // olukdan huniye akan yağmur suyu
    const gutterStream = add(new THREE.CylinderGeometry(0.25, 0.25, 14, 10, 1, true), streamMaterial(), PIPE.x, PIPE.top + 7, PIPE.z + 0.6, { cast: false });
    gutterStream.renderOrder = 4;
    add(new THREE.BoxGeometry(3, 0.8, 120), Art.std(0x9aa3aa, { metal: 0.3, rough: 0.4 }), 38.2, 40, 0);
    if (world) {
      world.addTube(PIPE.x, PIPE.z, 1.6, 1.85, PIPE.top - 1.5, PIPE.top);
      world.addCyl(PIPE.x, PIPE.z, 0.75, -12, PIPE.top - 1.5);
    }

    // ---------- konsol ve akvaryum ----------
    const woodMat = Art.std(0xc8a57a, { rough: 0.6 });
    const whiteWood = Art.std(0xf3eee4, { rough: 0.5 });
    boxAt(-34, 0, -23.5, -8, 8, -15, whiteWood);
    for (let i = 0; i < 3; i++) {
      boxAt(-33.4 + i * 8.6, 1, -15.1, -26 + i * 8.6, 7, -14.95, woodMat, false);
      add(new THREE.SphereGeometry(0.3, 10, 8), Art.std(0xc9a14a, { metal: 0.8, rough: 0.3 }), -29.7 + i * 8.6, 4, -14.8);
    }
    const AQ = { x0: -32, x1: -20, z0: -22, z1: -16, y0: 8.6, y1: 14.6, top: 15.4 };
    const aqGlass = Art.glass(0xe8fbff, 0.12);
    const gt = 0.2;
    boxAt(AQ.x0 - gt, 8, AQ.z1, AQ.x1 + gt, AQ.top, AQ.z1 + gt, aqGlass, true, { cast: false });
    boxAt(AQ.x0 - gt, 8, AQ.z0 - gt, AQ.x1 + gt, AQ.top, AQ.z0, aqGlass, true, { cast: false });
    boxAt(AQ.x0 - gt, 8, AQ.z0, AQ.x0, AQ.top, AQ.z1, aqGlass, true, { cast: false });
    boxAt(AQ.x1, 8, AQ.z0, AQ.x1 + gt, AQ.top, AQ.z1, aqGlass, true, { cast: false });
    const black = Art.std(0x1d1f22, { rough: 0.4 });
    boxAt(AQ.x0 - 0.35, 8, AQ.z0 - 0.35, AQ.x1 + 0.35, 8.5, AQ.z1 + 0.35, black, false);
    for (const [x0, z0, x1, z1] of [[AQ.x0 - 0.35, AQ.z1, AQ.x1 + 0.35, AQ.z1 + 0.35], [AQ.x0 - 0.35, AQ.z0 - 0.35, AQ.x1 + 0.35, AQ.z0], [AQ.x0 - 0.35, AQ.z0, AQ.x0, AQ.z1], [AQ.x1, AQ.z0, AQ.x1 + 0.35, AQ.z1]]) {
      boxAt(x0, AQ.top - 0.3, z0, x1, AQ.top, z1, black, false);
    }
    // akvaryum lambası (arkada)
    boxAt(AQ.x0, AQ.top, AQ.z0 - 0.3, AQ.x1, AQ.top + 0.6, AQ.z0 + 1, black, false);
    add(new THREE.PlaneGeometry(11.6, 1.1), new THREE.MeshBasicMaterial({ color: 0xcff6ff }), (AQ.x0 + AQ.x1) / 2, AQ.top - 0.01, AQ.z0 + 0.35, { rx: Math.PI / 2, cast: false });
    // arka poster
    add(new THREE.PlaneGeometry(12, 7), new THREE.MeshBasicMaterial({ map: posterTex() }), (AQ.x0 + AQ.x1) / 2, 11.9, AQ.z0 - 0.25, { cast: false });
    // su
    const aqVol = add(new THREE.BoxGeometry(AQ.x1 - AQ.x0, AQ.y1 - AQ.y0, AQ.z1 - AQ.z0), Art.waterVolumeMaterial(0x46b8dc, 0.18), (AQ.x0 + AQ.x1) / 2, (AQ.y0 + AQ.y1) / 2, (AQ.z0 + AQ.z1) / 2, { cast: false });
    aqVol.receiveShadow = false; aqVol.renderOrder = 1;
    const aqSurf = Art.rectWater(AQ.x1 - AQ.x0, AQ.z1 - AQ.z0, { opacity: 0.45 });
    aqSurf.position.set((AQ.x0 + AQ.x1) / 2, AQ.y1, (AQ.z0 + AQ.z1) / 2);
    scene.add(aqSurf);
    const aqCaustic = { box: [AQ.x0, AQ.z0, AQ.x1, AQ.z1], top: AQ.y1, scale: 0.9, strength: 1.4 };
    // çakıl taşları
    const pebbleGeo = new THREE.DodecahedronGeometry(0.22, 0);
    const pebbleMat = Art.caustics(new THREE.MeshStandardMaterial({ roughness: 0.6, envMap: Art.env, envMapIntensity: 0.3 }), aqCaustic);
    const pebN = 700;
    const pebbles = new THREE.InstancedMesh(pebbleGeo, pebbleMat, pebN);
    const PCOL = [0xf2e2c4, 0xd98c5f, 0x6fa8dc, 0xffffff, 0xc9a0dc, 0x8fcf8f];
    const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), col = new THREE.Color();
    for (let i = 0; i < pebN; i++) {
      q.setFromEuler(new THREE.Euler(rnd(0, 6), rnd(0, 6), rnd(0, 6)));
      const s = rnd(0.6, 1.3);
      m4.compose(new THREE.Vector3(rnd(AQ.x0 + 0.2, AQ.x1 - 0.2), 8.45 + rnd(0, 0.2), rnd(AQ.z0 + 0.2, AQ.z1 - 0.2)), q, new THREE.Vector3(s, s * 0.7, s));
      pebbles.setMatrixAt(i, m4);
      pebbles.setColorAt(i, col.set(PCOL[i % PCOL.length]));
    }
    pebbles.receiveShadow = true;
    scene.add(pebbles);
    S(AQ.x0, 8, AQ.z0, AQ.x1, 8.6, AQ.z1);
    // kale
    const castleMat = Art.caustics(Art.std(0xd8c7a3, { rough: 0.85 }), aqCaustic);
    const roofMat = Art.caustics(Art.std(0xc0564a, { rough: 0.6 }), aqCaustic);
    const castle = new THREE.Group();
    castle.position.set(-24, 8.6, -19.5);
    scene.add(castle);
    add(new THREE.CylinderGeometry(1.1, 1.3, 2.6, 16), castleMat, 0, 1.3, 0, { parent: castle });
    add(new THREE.ConeGeometry(1.35, 1.4, 16), roofMat, 0, 3.3, 0, { parent: castle });
    for (const [x, z] of [[1.3, 0.9], [-1.2, 1]]) {
      add(new THREE.CylinderGeometry(0.45, 0.5, 1.8, 12), castleMat, x, 0.9, z, { parent: castle });
      add(new THREE.ConeGeometry(0.6, 0.9, 12), roofMat, x, 2.25, z, { parent: castle });
    }
    add(new THREE.CircleGeometry(0.45, 16, 0, Math.PI), Art.std(0x2a1a10), 0, 0.01, 1.28, { parent: castle, cast: false }).rotation.set(0, 0, 0);
    if (world) world.addCyl(-24, -19.5, 1.25, 8.6, 12.1);
    // bitkiler
    // bitkiler arka camın önünde dursun, balığı ve kamerayı kapatmasın
    const plants = Reef.seagrass(34, [[-30.5, -21.3, 0.7], [-26.5, -21.4, 0.6], [-20.8, -21.2, 0.6]], 0x4caf50);
    plants.position.y = 8.55;
    plants.scale.set(1, 1.3, 1);
    scene.add(plants);
    const plants2 = Reef.seagrass(14, [[-31.2, -16.8, 0.5]], 0x8bc34a);
    plants2.position.y = 8.55;
    plants2.scale.set(1, 0.8, 1);
    scene.add(plants2);
    // hava taşı ve kabarcıklar
    add(new THREE.CylinderGeometry(0.35, 0.4, 0.4, 12), Art.std(0x777777, { rough: 1 }), -30.5, 8.75, -17);
    const aqBubbles = Art.bubbles([{ x: -30.5, y: 9, z: -17, top: AQ.y1, spread: 0.2 }, { x: -24, y: 12, z: -19.5, top: AQ.y1, spread: 0.1 }], 60, 0.2);
    scene.add(aqBubbles);
    updates.push(aqBubbles.userData.update);

    // cam kavanoz
    const JAR = { x: -12.5, z: -19, r: 2, y0: 8.3, y1: 12.6, top: 13.2 };
    add(new THREE.CylinderGeometry(JAR.r + 0.2, JAR.r + 0.2, JAR.top - 8, 32, 1, true), Art.glass(0xd8fff2, 0.16), JAR.x, (JAR.top + 8) / 2, JAR.z, { cast: false });
    add(new THREE.CylinderGeometry(JAR.r + 0.2, JAR.r + 0.2, 0.3, 32), Art.glass(0xd8fff2, 0.3), JAR.x, 8.15, JAR.z, { cast: false });
    add(new THREE.TorusGeometry(JAR.r + 0.22, 0.1, 8, 32), Art.glass(0xd8fff2, 0.4), JAR.x, JAR.top, JAR.z, { rx: Math.PI / 2, cast: false });
    const jarVol = add(new THREE.CylinderGeometry(JAR.r, JAR.r, JAR.y1 - JAR.y0, 32), Art.waterVolumeMaterial(0x5ccbe0, 0.16), JAR.x, (JAR.y0 + JAR.y1) / 2, JAR.z, { cast: false });
    jarVol.renderOrder = 1;
    const jarSurf = Art.circleWater(JAR.r, { opacity: 0.45 });
    jarSurf.position.set(JAR.x, JAR.y1, JAR.z);
    scene.add(jarSurf);
    add(new THREE.SphereGeometry(0.6, 12, 10), Art.std(0xf28b82), JAR.x + 0.8, JAR.y0 + 0.3, JAR.z + 0.5);
    add(new THREE.SphereGeometry(0.5, 12, 10), Art.std(0xfff176), JAR.x - 0.7, JAR.y0 + 0.25, JAR.z - 0.3);

    // konsolun üstünde kitaplar ve bir lamba
    const bookCols = [0xc0392b, 0x2e86c1, 0xf1c40f, 0x27ae60, 0x8e44ad, 0xe67e22];
    for (let i = 0; i < 6; i++) boxAt(-17.5 + i * 0.7, 8, -22.5, -16.9 + i * 0.7, 8 + rnd(2.2, 3), -20, Art.std(bookCols[i], { rough: 0.7 }), false);

    // ---------- kedinin su kabı, kova, su birikintileri ----------
    const BOWL = { x: -5, z: -13, r: 2.6, y0: 0.2, y1: 1.0, top: 1.3 };
    add(new THREE.CylinderGeometry(BOWL.r + 0.3, BOWL.r + 0.5, BOWL.top, 32, 1, true), Art.std(0x3d8fd1, { rough: 0.3, side: THREE.DoubleSide }), BOWL.x, BOWL.top / 2, BOWL.z);
    add(new THREE.TorusGeometry(BOWL.r + 0.3, 0.15, 8, 40), Art.std(0x3d8fd1, { rough: 0.3 }), BOWL.x, BOWL.top, BOWL.z, { rx: Math.PI / 2 });
    add(new THREE.CircleGeometry(BOWL.r + 0.4, 32), Art.std(0x2f6fa5), BOWL.x, 0.05, BOWL.z, { rx: -Math.PI / 2, cast: false });
    const bowlSurf = Art.circleWater(BOWL.r + 0.25, { opacity: 0.55 });
    bowlSurf.position.set(BOWL.x, BOWL.y1, BOWL.z);
    scene.add(bowlSurf);
    // kabın üstündeki "kedi" yazısı
    const label = add(new THREE.PlaneGeometry(2.6, 0.7), new THREE.MeshStandardMaterial({ map: Art.canvasTex(256, 70, (g, w, h) => {
      g.fillStyle = '#3d8fd1'; g.fillRect(0, 0, w, h);
      g.fillStyle = '#fff'; g.font = 'bold 46px Trebuchet MS, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('PAMUK', w / 2, h / 2 + 3);
    }), roughness: 0.4 }), BOWL.x, 0.7, BOWL.z + BOWL.r + 0.42, { cast: false });
    label.rotation.x = -0.18;

    const BUCKET = { x: -8, z: -7, r: 1.8, y0: 0.3, y1: 3.0, top: 3.3 };
    add(new THREE.CylinderGeometry(BUCKET.r + 0.2, BUCKET.r - 0.1, BUCKET.top, 28, 1, true), Art.std(0xff9f1c, { rough: 0.4, side: THREE.DoubleSide }), BUCKET.x, BUCKET.top / 2, BUCKET.z);
    add(new THREE.CircleGeometry(BUCKET.r, 28), Art.std(0xe68a10), BUCKET.x, 0.05, BUCKET.z, { rx: -Math.PI / 2, cast: false });
    const handle = add(new THREE.TorusGeometry(BUCKET.r + 0.2, 0.06, 6, 24, Math.PI), Art.std(0x888888, { metal: 0.8 }), BUCKET.x, BUCKET.top, BUCKET.z, { rz: 0.4 });
    handle.rotation.y = 0.3;
    const bucketSurf = Art.circleWater(BUCKET.r + 0.15, { opacity: 0.6, deep: 0x1d5e70 });
    bucketSurf.position.set(BUCKET.x, BUCKET.y1, BUCKET.z);
    scene.add(bucketSurf);

    const PUDDLES = [{ x: 2, z: -10.5, r: 1.9 }, { x: 9, z: -7, r: 1.9 }];
    for (const p of PUDDLES) {
      const g = new THREE.CircleGeometry(p.r, 40);
      const pp = g.attributes.position;
      for (let i = 1; i < pp.count; i++) {
        const a = Math.atan2(pp.getY(i), pp.getX(i));
        const k = 1 + Math.sin(a * 3 + p.x) * 0.12 + Math.sin(a * 5) * 0.06;
        pp.setXY(i, pp.getX(i) * k, pp.getY(i) * k);
      }
      g.rotateX(-Math.PI / 2);
      const surf = Art.waterSurface(g, { opacity: 0.6, deep: 0x5a7a8a, shallow: 0x9fc4d0, waveScale: 0.4 });
      surf.position.set(p.x, 0.08, p.z);
      scene.add(surf);
    }

    // kedi ve minderi
    add(new THREE.CylinderGeometry(3.4, 3.6, 0.8, 32), Art.std(0xb33a3a, { rough: 0.95 }), 4, 0.4, -18);
    add(new THREE.TorusGeometry(3.3, 0.5, 10, 40), Art.std(0xc94c4c, { rough: 0.95 }), 4, 0.8, -18, { rx: Math.PI / 2 });
    const kitty = cat();
    kitty.position.set(4, 0.6, -18.5);
    kitty.rotation.y = 0.1;
    scene.add(kitty);
    if (world) world.addCyl(4, -18.3, 2.2, 0, 3);

    // ---------- süs çeşmesi ----------
    const F = { x: 19, z: 0 };
    const stone = Art.std(0xc7bba8, { rough: 0.85 });
    const stoneDark = Art.std(0xa89c88, { rough: 0.9 });
    add(new THREE.CylinderGeometry(5.0, 5.2, 1.6, 40, 1, true), stone, F.x, 0.8, F.z, { cast: true }).material.side = THREE.DoubleSide;
    add(new THREE.TorusGeometry(4.75, 0.28, 10, 48), stone, F.x, 1.6, F.z, { rx: Math.PI / 2 });
    add(new THREE.CircleGeometry(4.6, 40), stoneDark, F.x, 0.31, F.z, { rx: -Math.PI / 2, cast: false });
    add(new THREE.CylinderGeometry(0.6, 0.8, 6.0, 16), stone, F.x, 3.0, F.z);
    add(new THREE.CylinderGeometry(3.0, 1.0, 1.1, 36), stone, F.x, 6.0, F.z);
    add(new THREE.TorusGeometry(2.9, 0.16, 8, 40), stone, F.x, 7.2, F.z, { rx: Math.PI / 2 });
    add(new THREE.CylinderGeometry(2.95, 2.95, 0.9, 36, 1, true), stone, F.x, 6.75, F.z).material = stone;
    add(new THREE.CylinderGeometry(0.42, 0.5, 4.0, 14), stone, F.x, 8.6, F.z);
    add(new THREE.CylinderGeometry(1.8, 0.6, 0.8, 30), stone, F.x, 10.4, F.z);
    add(new THREE.CylinderGeometry(1.75, 1.75, 0.8, 30, 1, true), stone, F.x, 11.0, F.z);
    add(new THREE.TorusGeometry(1.75, 0.12, 8, 30), stone, F.x, 11.4, F.z, { rx: Math.PI / 2 });
    add(new THREE.CylinderGeometry(0.22, 0.3, 1.4, 12), stone, F.x, 11.7, F.z);
    add(new THREE.SphereGeometry(0.4, 16, 12), Art.std(0xd9b55a, { metal: 0.6, rough: 0.3 }), F.x, 12.6, F.z);
    const basinSurf = Art.circleWater(4.6, { opacity: 0.5 });
    basinSurf.position.set(F.x, 1.35, F.z);
    scene.add(basinSurf);
    const t2Surf = Art.circleWater(2.8, { opacity: 0.5 });
    t2Surf.position.set(F.x, 7.0, F.z);
    scene.add(t2Surf);
    const t3Surf = Art.circleWater(1.6, { opacity: 0.5 });
    t3Surf.position.set(F.x, 11.2, F.z);
    scene.add(t3Surf);
    // akan su sütunları ve oluklar
    const sm = streamMaterial();
    const sA = add(new THREE.CylinderGeometry(0.4, 0.55, 6.9, 14, 1, true), sm, F.x - 3.1, 0.3 + 6.9 / 2, F.z, { cast: false });
    const sB = add(new THREE.CylinderGeometry(0.35, 0.45, 4.3, 14, 1, true), sm, F.x - 2.0, 7.0 + 4.3 / 2, F.z, { cast: false });
    sA.renderOrder = sB.renderOrder = 4;
    add(new THREE.BoxGeometry(0.9, 0.2, 0.9), stone, F.x - 3.05, 7.15, F.z);
    add(new THREE.BoxGeometry(0.7, 0.18, 0.7), stone, F.x - 1.95, 11.35, F.z);
    const fBubbles = Art.bubbles([{ x: F.x - 3.1, y: 0.4, z: F.z, top: 1.35, spread: 0.6 }, { x: F.x - 2, y: 6.4, z: F.z, top: 7, spread: 0.4 }], 50, 0.16);
    scene.add(fBubbles);
    updates.push(fBubbles.userData.update);
    const fCaustic = { box: [F.x - 5, F.z - 5, F.x + 5, F.z + 5], top: 1.35, scale: 1.0, strength: 1.2 };
    const basinFloor = add(new THREE.CircleGeometry(4.55, 40), Art.caustics(Art.std(0x9fb8b8, { rough: 0.8 }), fCaustic), F.x, 0.33, F.z, { rx: -Math.PI / 2, cast: false });
    basinFloor.renderOrder = 0;
    // çeşmenin dibinde atılmış bozuk paralar
    for (let i = 0; i < 9; i++) add(new THREE.CylinderGeometry(0.22, 0.22, 0.05, 16), Art.std(0xd4af37, { metal: 0.9, rough: 0.25 }), F.x + rnd(-3.5, 3.5), 0.36, F.z + rnd(-3.5, 3.5), { cast: false });

    // ---------- yan sehpa ve vazo ----------
    const T = { x: 27, z: 0 };
    boxAt(T.x - 2, 8.6, T.z - 2, T.x + 2, 9, T.z + 2, woodMat);
    for (const [dx, dz] of [[-1.7, -1.7], [1.7, -1.7], [-1.7, 1.7], [1.7, 1.7]]) add(new THREE.CylinderGeometry(0.15, 0.12, 8.6, 8), woodMat, T.x + dx, 4.3, T.z + dz);
    if (world) world.addCyl(T.x, T.z, 0.6, 0, 8.6);
    const VASE = { x: T.x, z: T.z, r: 1.4, y0: 9.3, y1: 12.3, top: 12.8 };
    const vaseGeo = new THREE.LatheGeometry([
      new THREE.Vector2(0.01, 0), new THREE.Vector2(1.3, 0.05), new THREE.Vector2(1.75, 1.3), new THREE.Vector2(1.65, 2.6), new THREE.Vector2(1.55, 3.6), new THREE.Vector2(1.7, 3.8),
    ], 36);
    add(vaseGeo, Art.glass(0xa8e0ff, 0.25), VASE.x, 9, VASE.z, { cast: false }).material.side = THREE.DoubleSide;
    const vaseSurf = Art.circleWater(1.5, { opacity: 0.5 });
    vaseSurf.position.set(VASE.x, VASE.y1, VASE.z);
    scene.add(vaseSurf);
    // çiçekler (vazonun arka kenarında)
    const stemMat = Art.std(0x3f8a3a);
    const petalCols = [0xff6f91, 0xffd166, 0xf8f9fa, 0xb57cff];
    for (let i = 0; i < 5; i++) {
      // çiçekler yan kenarlarda dursun, zıplama yolunu kapatmasın
      const a = (i % 2 ? 1 : -1) * Math.PI / 2 + (i - 2) * 0.12;
      const bx = VASE.x + 1.15 * Math.cos(a), bz = VASE.z + 1.15 * Math.sin(a);
      const h = rnd(5, 7);
      const stem = add(new THREE.CylinderGeometry(0.06, 0.06, h, 6), stemMat, bx, 9.5 + h / 2, bz);
      stem.rotation.z = rnd(-0.15, 0.15);
      const fl = new THREE.Group();
      fl.position.set(bx + stem.rotation.z * -h / 2, 9.5 + h, bz);
      scene.add(fl);
      for (let k = 0; k < 6; k++) {
        const p = add(new THREE.SphereGeometry(0.45, 10, 8), Art.std(petalCols[i % 4], { rough: 0.6 }), Math.cos(k) * 0.45, 0, Math.sin(k) * 0.45, { parent: fl });
        p.scale.set(1, 0.35, 0.6); p.rotation.y = -k;
      }
      add(new THREE.SphereGeometry(0.25, 10, 8), Art.std(0xffb300), 0, 0.1, 0, { parent: fl });
    }

    // ---------- pervazdaki tepsi ----------
    const TRAY = { x0: 33.8, x1: 35.6, z0: -3, z1: 3, y0: 11.05, y1: 11.95, top: 12.2 };
    const trayMat = Art.std(0x7c5a3c, { rough: 0.7 });
    boxAt(TRAY.x0 - 0.15, 11, TRAY.z0 - 0.15, TRAY.x1 + 0.15, 11.1, TRAY.z1 + 0.15, trayMat);
    boxAt(TRAY.x0 - 0.15, 11, TRAY.z0 - 0.15, TRAY.x1 + 0.15, TRAY.top, TRAY.z0, trayMat);
    boxAt(TRAY.x0 - 0.15, 11, TRAY.z1, TRAY.x1 + 0.15, TRAY.top, TRAY.z1 + 0.15, trayMat);
    boxAt(TRAY.x0 - 0.15, 11, TRAY.z0, TRAY.x0, TRAY.top, TRAY.z1, trayMat);
    boxAt(TRAY.x1, 11, TRAY.z0, TRAY.x1 + 0.15, TRAY.top, TRAY.z1, trayMat);
    const traySurf = Art.rectWater(TRAY.x1 - TRAY.x0, TRAY.z1 - TRAY.z0, { opacity: 0.6, deep: 0x245a6a });
    traySurf.position.set((TRAY.x0 + TRAY.x1) / 2, TRAY.y1, 0);
    scene.add(traySurf);
    // pervazda saksılar
    for (const z of [-6.5, 5.5]) {
      add(new THREE.CylinderGeometry(0.9, 0.7, 1.6, 16), Art.std(0xc96f3b, { rough: 0.8 }), 34.6, 11.8, z);
      for (let k = 0; k < 7; k++) {
        const leaf = add(new THREE.SphereGeometry(0.6, 10, 8), Art.std(0x4caf50, { rough: 0.7 }), 34.6 + rnd(-0.5, 0.5), 13 + rnd(0, 1.2), z + rnd(-0.5, 0.5));
        leaf.scale.set(0.5, 1, 0.25); leaf.rotation.set(rnd(-0.5, 0.5), rnd(0, 6), rnd(-0.6, 0.6));
      }
    }

    // ---------- diğer eşyalar ----------
    // kanepe
    const sofaMat = Art.std(0x4a7c8c, { rough: 0.95 });
    const sofa = new THREE.Group();
    scene.add(sofa);
    add(Art.roundBox(22, 3, 7, 0.6), sofaMat, -10, 1.5, 20, { parent: sofa });
    add(Art.roundBox(22, 6, 2, 0.6), sofaMat, -10, 5, 23, { parent: sofa });
    add(Art.roundBox(2.2, 5, 7, 0.6), sofaMat, -21, 3, 20, { parent: sofa });
    add(Art.roundBox(2.2, 5, 7, 0.6), sofaMat, 1, 3, 20, { parent: sofa });
    for (let i = 0; i < 2; i++) add(Art.roundBox(9.4, 1.3, 6, 0.55), Art.std(0x5b93a5, { rough: 0.95 }), -15 + i * 10, 3.6, 19.7, { parent: sofa });
    add(Art.roundBox(3.4, 3.4, 1, 0.45), Art.std(0xffb74d, { rough: 0.95 }), -17.5, 5.5, 21.5, { parent: sofa, rz: 0.2 });
    add(Art.roundBox(3.4, 3.4, 1, 0.45), Art.std(0xef5350, { rough: 0.95 }), -2.5, 5.5, 21.5, { parent: sofa, rz: -0.2 });
    S(-22, 0, 16.5, 2, 4.2, 23.5);
    S(-22, 0, 22, 2, 8, 24);
    // sehpa
    const cTable = new THREE.Group();
    scene.add(cTable);
    add(Art.roundBox(10, 0.5, 6, 0.2), woodMat, -9, 4.25, 8, { parent: cTable });
    for (const [dx, dz] of [[-4.4, -2.4], [4.4, -2.4], [-4.4, 2.4], [4.4, 2.4]]) add(new THREE.CylinderGeometry(0.2, 0.15, 4, 8), woodMat, -9 + dx, 2, 8 + dz, { parent: cTable });
    S(-14, 4, 5, -4, 4.5, 11);
    add(new THREE.CylinderGeometry(0.55, 0.5, 1.1, 18), Art.std(0xffffff, { rough: 0.3 }), -6.5, 5.05, 7.2);
    add(new THREE.TorusGeometry(0.3, 0.08, 8, 16), Art.std(0xffffff, { rough: 0.3 }), -5.9, 5.1, 7.2);
    for (let i = 0; i < 3; i++) add(new THREE.BoxGeometry(3, 0.35, 2.2), Art.std(bookCols[i + 2], { rough: 0.7 }), -11, 4.7 + i * 0.36, 8.5, { ry: i * 0.3 });
    // kitaplık
    boxAt(-36, 0, -9, -33, 20, 9, woodMat);
    const bookGeo = new THREE.BoxGeometry(2.2, 1, 0.5);
    const bookN = 90;
    const books = new THREE.InstancedMesh(bookGeo, Art.std(0xffffff, { rough: 0.7 }), bookN);
    let bi = 0;
    for (let shelf = 0; shelf < 5; shelf++) {
      let z = -8.4;
      boxAt(-33.1, 3.8 * shelf + 0.2, -9, -32.9, 3.8 * shelf + 0.4, 9, woodMat, false);
      while (z < 8.2 && bi < bookN) {
        const h = rnd(2, 3.2), wd = rnd(0.35, 0.7);
        m4.compose(new THREE.Vector3(-33.6, 3.8 * shelf + 0.4 + h / 2, z + wd / 2), new THREE.Quaternion(), new THREE.Vector3(1, h, wd / 0.5));
        books.setMatrixAt(bi, m4);
        books.setColorAt(bi, col.set(bookCols[bi % bookCols.length]).offsetHSL(0, 0, rnd(-0.15, 0.1)));
        bi++;
        z += wd + 0.05;
      }
    }
    books.count = bi;
    books.castShadow = true;
    scene.add(books);
    // ayaklı lamba
    add(new THREE.CylinderGeometry(1.4, 1.4, 0.3, 24), Art.std(0x2b2b2b, { metal: 0.6 }), -26, 0.15, 14);
    add(new THREE.CylinderGeometry(0.15, 0.15, 16, 10), Art.std(0x2b2b2b, { metal: 0.6 }), -26, 8, 14);
    add(new THREE.CylinderGeometry(1.6, 2.6, 3, 24, 1, true), Art.std(0xfff1cf, { emissive: 0xffc27a, ei: 1.2, side: THREE.DoubleSide }), -26, 16.5, 14, { cast: false });
    // büyük saksı bitkisi
    add(new THREE.CylinderGeometry(2.2, 1.7, 4, 24), Art.std(0xe8e2d6, { rough: 0.6 }), 30, 2, 15);
    if (world) world.addCyl(30, 15, 2.2, 0, 4);
    for (let i = 0; i < 14; i++) {
      const lf = new THREE.Group();
      lf.position.set(30, 4, 15);
      lf.rotation.set(rnd(0.3, 1.1), i * 0.9, 0);
      scene.add(lf);
      const leaf = add(new THREE.SphereGeometry(1, 12, 8), Art.std(0x3e8e41, { rough: 0.7, side: THREE.DoubleSide }), 0, rnd(3, 5), 0, { parent: lf });
      leaf.scale.set(0.9, 2.6, 0.12);
    }
    // tablolar ve saat
    for (const [x, kind] of [[-20, 0], [10, 1]]) {
      add(new THREE.BoxGeometry(8.6, 6.6, 0.3), Art.std(0x8a6a3a, { rough: 0.5 }), x, 20, ROOM.z0 + 0.2);
      add(new THREE.PlaneGeometry(8, 6), new THREE.MeshStandardMaterial({ map: paintingTex(kind), roughness: 0.8 }), x, 20, ROOM.z0 + 0.37, { cast: false });
    }
    const clock = new THREE.Group();
    clock.position.set(ROOM.x0 + 0.2, 23, 0);
    clock.rotation.y = Math.PI / 2;
    scene.add(clock);
    add(new THREE.CylinderGeometry(2, 2, 0.3, 32), Art.std(0xffffff, { rough: 0.4 }), 0, 0, 0, { parent: clock, rx: Math.PI / 2 });
    add(new THREE.TorusGeometry(2, 0.15, 8, 32), Art.std(0x333333), 0, 0, 0.1, { parent: clock });
    const hand1 = add(new THREE.BoxGeometry(0.12, 1.4, 0.05), Art.std(0x222222), 0, 0, 0.2, { parent: clock });
    const hand2 = add(new THREE.BoxGeometry(0.08, 1.8, 0.05), Art.std(0xc0392b), 0, 0, 0.23, { parent: clock });
    hand1.geometry.translate(0, 0.6, 0); hand2.geometry.translate(0, 0.8, 0);
    updates.push(() => { hand2.rotation.z = -Art.time.value * 0.5; hand1.rotation.z = -Art.time.value * 0.04 - 1; });
    // tavan lambası
    add(new THREE.CylinderGeometry(0.05, 0.05, 3, 6), Art.std(0x333333), 0, 28.5, 0);
    add(new THREE.SphereGeometry(1.6, 24, 16, 0, Math.PI * 2, 0, Math.PI / 2), Art.std(0xfff4dd, { emissive: 0xffe2b8, ei: 1.5, side: THREE.DoubleSide }), 0, 26.4, 0, { rx: Math.PI, cast: false });

    // ---------- fizik: sular ve kapların duvarları ----------
    if (world) {
      world.addWaterBox(AQ.x0, AQ.z0, AQ.x1, AQ.z1, AQ.y0, AQ.y1, { name: 'akvaryum' });
      world.addWaterCyl(JAR.x, JAR.z, JAR.r, JAR.y0, JAR.y1, { name: 'kavanoz' });
      world.addTube(JAR.x, JAR.z, JAR.r, JAR.r + 0.25, 8, JAR.top);
      world.addCyl(JAR.x, JAR.z, JAR.r + 0.25, 8, JAR.y0);
      world.addWaterCyl(BOWL.x, BOWL.z, BOWL.r, BOWL.y0, BOWL.y1, { name: 'kap' });
      world.addTube(BOWL.x, BOWL.z, BOWL.r, BOWL.r + 0.45, 0, BOWL.top);
      world.addWaterCyl(BUCKET.x, BUCKET.z, BUCKET.r, BUCKET.y0, BUCKET.y1, { name: 'kova' });
      world.addTube(BUCKET.x, BUCKET.z, BUCKET.r, BUCKET.r + 0.25, 0, BUCKET.top);
      for (const p of PUDDLES) world.addWaterCyl(p.x, p.z, p.r, -0.2, 0.55, { name: 'birikinti' });
      world.addWaterCyl(F.x, F.z, 4.6, 0.3, 1.35, { name: 'havuz' });
      world.addTube(F.x, F.z, 4.6, 5.1, 0, 1.6);
      world.addCyl(F.x, F.z, 0.7, 0, 6.0);
      world.addWaterCyl(F.x, F.z, 2.8, 6.35, 7.0, { name: 'orta kâse' });
      world.addCyl(F.x, F.z, 3.0, 5.6, 6.35);
      world.addTube(F.x, F.z, 2.8, 3.05, 6.0, 7.2);
      world.addCyl(F.x, F.z, 0.45, 6.35, 10.6);
      world.addWaterCyl(F.x, F.z, 1.6, 10.6, 11.2, { name: 'üst kâse' });
      world.addCyl(F.x, F.z, 1.8, 10.0, 10.6);
      world.addTube(F.x, F.z, 1.6, 1.85, 10.0, 11.4);
      world.addCyl(F.x, F.z, 0.28, 10.6, 13.0);
      // akan sular: içinde zıplama tuşu basılı tutulunca yukarı yüzülür
      world.addWaterCyl(F.x - 3.1, F.z, 0.6, 0.3, 7.15, { name: 'şelale', open: true, flow: new THREE.Vector3(0, -3, 0), exitBoost: new THREE.Vector3(4.5, 10, 0), noLeap: true });
      world.addWaterCyl(F.x - 2.0, F.z, 0.55, 6.4, 11.35, { name: 'şelale', open: true, flow: new THREE.Vector3(0, -3, 0), exitBoost: new THREE.Vector3(3.2, 8, 0), noLeap: true });
      world.addWaterCyl(VASE.x, VASE.z, VASE.r, VASE.y0, VASE.y1, { name: 'vazo' });
      world.addTube(VASE.x, VASE.z, VASE.r, VASE.r + 0.35, 9, VASE.top);
      world.addWaterBox(TRAY.x0, TRAY.z0, TRAY.x1, TRAY.z1, TRAY.y0, TRAY.y1, { name: 'tepsi' });
    }

    return {
      AQ, JAR, BOWL, BUCKET, PUDDLES, F, VASE, TRAY, PIPE, cat: kitty,
      aquariumCenter: new THREE.Vector3((AQ.x0 + AQ.x1) / 2, (AQ.y0 + AQ.y1) / 2, (AQ.z0 + AQ.z1) / 2),
      windowCenter: new THREE.Vector3(36, 17, 0),
      pipeTop: new THREE.Vector3(PIPE.x, PIPE.top, PIPE.z),
      update(dt) { for (const u of updates) u(dt); },
    };
  }

  // ---------- oynanış ----------
  function create(ctx) {
    const st = new Stage(ctx, { id: 1, music: 'home' });
    const room = buildRoom(st.scene, st.world);
    st.world.killY = -8;
    st.updates.push((dt) => room.update(dt));
    const memo = st.addFish('memo', new THREE.Vector3(-28, 11.5, -18.5), Math.PI * 0.85);
    st.cam.dist = 4.2;

    // yemler
    const { AQ, JAR, BOWL, BUCKET, PUDDLES, F, VASE, TRAY, PIPE } = room;
    [[-30, 10, -19], [-27, 12.5, -17.5], [-25.5, 13.6, -20.5], [-21.5, 10.5, -17], [-28.5, 9.4, -21], [-22, 13.8, -18.5]].forEach((p) => st.addFood(...p));
    st.addFoodArc([-20.5, 15.6, -19], [-14.2, 14.8, -19], 3, 1);
    st.addFood(JAR.x, 10.2, JAR.z); st.addFood(JAR.x + 0.8, 11.9, JAR.z);
    st.addFoodArc([-11, 14.2, -18.2], [-5.6, 3.2, -13.4], 4, 2.2);
    st.addFood(BOWL.x - 1, 0.6, BOWL.z); st.addFood(BOWL.x + 1, 0.6, BOWL.z + 0.8);
    st.addFood(BUCKET.x, 2.4, BUCKET.z);
    st.addFoodArc([-3, 2.6, -12.3], [1.2, 1.8, -10.8], 3, 1.2);
    st.addFood(PUDDLES[0].x, 0.35, PUDDLES[0].z);
    st.addFoodArc([3.5, 2.4, -9.8], [8, 1.8, -7.4], 3, 1.2);
    st.addFood(PUDDLES[1].x, 0.35, PUDDLES[1].z);
    st.addFoodArc([10.5, 2.4, -6.2], [14.6, 2.5, -3.2], 3, 1.6);
    [[F.x + 2, 0.8, F.z + 2.5], [F.x + 3, 0.8, F.z - 2], [F.x - 1, 0.8, F.z - 3.5], [F.x - 3.1, 0.8, F.z + 1.5]].forEach((p) => st.addFood(...p));
    for (let i = 0; i < 4; i++) st.addFood(F.x - 3.1, 2 + i * 1.4, F.z);
    [[F.x + 1.5, 6.7, F.z + 1.2], [F.x + 1.2, 6.7, F.z - 1.6], [F.x - 2, 6.7, F.z]].forEach((p) => st.addFood(...p));
    for (let i = 0; i < 3; i++) st.addFood(F.x - 2.0, 8 + i * 1.2, F.z);
    st.addFood(F.x + 0.8, 10.95, F.z + 0.5);
    st.addFoodArc([F.x + 2, 13, F.z], [VASE.x - 1.6, 13.6, VASE.z], 3, 1);
    st.addFood(VASE.x, 10.5, VASE.z); st.addFood(VASE.x + 0.6, 11.9, VASE.z + 0.4);
    st.addFoodArc([VASE.x + 1.8, 13.8, 0], [TRAY.x0, 13, 0], 3, 0.8);
    st.addFood(34.7, 11.6, -1.8); st.addFood(34.7, 11.6, 1.8);
    st.addFoodArc([36, 13.5, 0], [PIPE.x - 1.6, 13, 0], 3, 0.6);

    // inciler: akvaryumun arka köşesi, kovanın dibi, çeşmenin tepesi
    st.addPearl(0, -21, 8.95, -21.2);
    st.addPearl(1, BUCKET.x, 0.75, BUCKET.z);
    st.addPearl(2, F.x, 13.7, F.z + 2.4);

    // ipuçları
    const H = (tpl, s = 7) => () => UI.hint(tpl, s);
    st.addZone(() => st.time > 0.6, H(L('{move} yüz. Kamerayı {look} çevirebilirsin.', 'Swim {move}. You can turn the camera {look}.')));
    st.addZone(() => st.time > 8, H(L('Yukarı çıkmak için {jump}, aşağı dalmak için {down}.', '{jump} to go up, {down} to dive down.')));
    st.addZone((p, a) => st.time > 4 && a.canLeap && a.water.name === 'akvaryum', H(L('Yüzeydeyken {jump} ile zıpla! Noktalar nereye düşeceğini gösterir.',
      'At the surface, press {jump} to leap! The dots show where you will land.'), 9));
    st.addZone(() => st.time > 26, H(L('{ability} ile hızla atılabilirsin!', '{ability} makes you dash!'), 5));
    st.addZone((p, a) => a.state === 'land', H(L('Karada kuruyorsun! {jump} ile çırpınıp bir suya geri zıpla.', 'You\'re drying out on land! Flap with {jump} and hop back into water.'), 6));
    st.addZone((p, a) => a.state === 'swim' && a.water.name === 'kap', H(L('Şşş… Kedi Pamuk uyuyor. Yerde çok çırpınırsan uyanır!', 'Shhh… Pamuk the cat is asleep. Flap around on the floor too much and she wakes up!'), 6));
    st.addZone((p, a) => a.state === 'swim' && a.water.name === 'havuz', H(L('Akan suyun altına gel ve {jump} tuşunu basılı tutarak yukarı yüz!', 'Get under the falling water and hold {jump} to swim up it!'), 8));
    st.addZone((p, a) => a.state === 'swim' && a.water.name === 'üst kâse', H(L('Pencereye doğru! Önce sehpadaki vazoya zıpla.', 'Head for the window! First leap into the vase on the table.'), 6));
    st.addZone((p, a) => a.state === 'swim' && a.water.name === 'tepsi', H(L('Şimdi pencereden dışarıdaki yağmur borusuna atla!', 'Now jump out the window into the drainpipe!'), 6));
    st.addZone((p) => Math.hypot(p.x - PIPE.x, p.z - PIPE.z) < 1.9 && p.y < PIPE.top + 0.6 && p.y > PIPE.top - 3, () => {
      UI.hint(null);
      st.finish();
    });

    // kedi: yerde çırpınan balığın sesine uyanır
    const catPos = new THREE.Vector3(4, 0, -17);
    let awake = 0, swipe = 0, swipeT = -1;
    memo.onLand = () => { if (memo.pos.distanceTo(catPos) < 10) awake = Math.min(1, awake + 0.2); };
    st.updates.push((dt) => {
      const a = st.actor;
      const near = a.pos.distanceTo(catPos) < 10 && a.state === 'land';
      if (near && st.state === 'play') awake = Math.min(1, awake + dt * 0.32);
      else if (swipeT < 0) awake = Math.max(0, awake - dt * 0.12);
      if (awake >= 1 && swipeT < 0 && near) {
        swipeT = 0;
        Sound.play('meow');
        UI.toast(L('Miyav! Pamuk uyandı!', 'Meow! Pamuk woke up!'), 2);
      }
      if (swipeT >= 0) {
        swipeT += dt;
        swipe = Math.sin(Math.min(1, swipeT / 0.6) * Math.PI);
        if (swipeT > 0.35 && swipeT - dt <= 0.35) st.respawn();
        if (swipeT > 1.2) { swipeT = -1; awake = 0.7; }
      }
      room.cat.userData.animate(dt, awake, swipe);
    });

    // kamera odanın içinde kalsın; balık pencereden çıkınca dışarıya da gidebilsin
    st.updates.push(() => {
      const out = st.actor.pos.x > 32;
      st.cam.bounds = [-35.3, 0.6, -23.3, out ? 46 : 35.3, 29.3, 23.3];
    });

    st.title = L('Memo\'nun Evi', 'Memo\'s Home');
    st.doneText = L('Memo pencereden kaçtı ve yağmur borusuna atladı!', 'Memo escaped through the window and jumped into the drainpipe!');
    return st;
  }

  return { create, buildRoom, cat };
})();
