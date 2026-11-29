'use strict';

// Dört balığın 3 boyutlu modelleri ve yüzme animasyonları.
// Her model +Z yönüne bakar; gövde ve yüzgeçler gölgelendiricide kuyruğa doğru kıvrılır.
const Fish = (() => {
  const KINDS = {
    memo:  { name: 'Memo',  species: L('Palyaço balığı', 'Clownfish'),      length: 1.0 },
    pofi:  { name: 'Pofi',  species: L('Balon balığı', 'Pufferfish'),       length: 1.0 },
    kanat: { name: 'Kanat', species: L('Uçan balık', 'Flying fish'),        length: 1.15 },
    zipir: { name: 'Zıpır', species: L('Çamur zıplayanı', 'Mudskipper'),    length: 1.1 },
  };

  // ---------- gövde profili ----------
  function profileFn(pts) {
    return (t) => {
      if (t <= pts[0][0]) return pts[0][1];
      for (let i = 1; i < pts.length; i++) {
        if (t <= pts[i][0]) {
          const [t0, r0] = pts[i - 1], [t1, r1] = pts[i];
          const k = (t - t0) / (t1 - t0);
          const s = k * k * (3 - 2 * k);
          return r0 + (r1 - r0) * s;
        }
      }
      return pts[pts.length - 1][1];
    };
  }

  // Lathe gövde: u = gövde çevresi (0/1 karın, 0.5 sırt), v = baştan (0) kuyruğa (1).
  function bodyGeo(L, prof, sqX, sqY, flatBelly = 0) {
    const pts = [];
    const N = 30;
    for (let i = 0; i <= N; i++) {
      const t = i / N;
      // başta ve uçta daha sık nokta
      const tt = t < 0.15 ? t * t / 0.15 * 0.5 + t * 0.5 : t;
      pts.push(new THREE.Vector2(Math.max(0.0005, prof(tt)), (0.5 - tt) * L));
    }
    const g = new THREE.LatheGeometry(pts, 40);
    // Lathe dış yüzü aşağıdan yukarı sıralı noktalardan üretir; bizimkiler burundan kuyruğa
    // (yukarıdan aşağı) gittiği için üçgenlerin köşe sırası çevrilir, yoksa yüzler içe bakar.
    const ix = g.index;
    for (let i = 0; i < ix.count; i += 3) {
      const b = ix.getX(i + 1);
      ix.setX(i + 1, ix.getX(i + 2));
      ix.setX(i + 2, b);
    }
    g.rotateX(Math.PI / 2);
    const p = g.attributes.position;
    for (let i = 0; i < p.count; i++) {
      let y = p.getY(i) * sqY;
      if (flatBelly && y < 0) y *= 1 - flatBelly;
      p.setXYZ(i, p.getX(i) * sqX, y, p.getZ(i));
    }
    g.computeVertexNormals();
    return g;
  }

  // 2 boyutlu yüzgeç şeklini balığın orta düzlemine (x=0) yerleştirir. s: geriye doğru, y: yukarı.
  function finGeo(points, zStart, yBase, { x = 0, smooth = true } = {}) {
    const shape = new THREE.Shape();
    shape.moveTo(points[0][0], points[0][1]);
    if (smooth) shape.splineThru(points.slice(1).map(([s, y]) => new THREE.Vector2(s, y)));
    else for (const [s, y] of points.slice(1)) shape.lineTo(s, y);
    shape.closePath();
    const g = new THREE.ShapeGeometry(shape, 10);
    const p = g.attributes.position, uv = g.attributes.uv;
    let minY = Infinity, maxY = -Infinity, maxS = 0;
    for (let i = 0; i < p.count; i++) { minY = Math.min(minY, p.getY(i)); maxY = Math.max(maxY, p.getY(i)); maxS = Math.max(maxS, p.getX(i)); }
    for (let i = 0; i < p.count; i++) {
      const s = p.getX(i), y = p.getY(i);
      uv.setXY(i, s / (maxS || 1), (y - minY) / ((maxY - minY) || 1));
      p.setXYZ(i, x, yBase + y, zStart - s);
    }
    g.computeVertexNormals();
    return g;
  }

  // ---------- dokular ----------
  function bodyTex(kind) {
    return Art.canvasTex(512, 256, (g, w, h) => {
      // x: çevre (u), y: baştan kuyruğa (v)
      const belly = (u) => Math.abs(u - 0.5) * 2; // 0 sırt, 1 karın
      if (kind === 'memo') {
        for (let x = 0; x < w; x++) {
          const b = belly(x / w);
          g.fillStyle = `rgb(${255},${Math.round(110 + b * 60)},${Math.round(20 + b * 40)})`;
          g.fillRect(x, 0, 1, h);
        }
        // beyaz bantlar, siyah kenarlı
        const band = (v0, v1, bulge) => {
          for (let x = 0; x < w; x++) {
            const u = x / w;
            const top = 1 - belly(u);
            const o = bulge * top * top;
            const a = (v0 - o) * h, b = (v1 + o * 0.3) * h;
            g.fillStyle = '#1a1210'; g.fillRect(x, a - 5, 1, b - a + 10);
            g.fillStyle = '#ffffff'; g.fillRect(x, a, 1, b - a);
          }
        };
        band(0.2, 0.29, 0.02);
        band(0.5, 0.6, 0.06);
        band(0.88, 0.94, 0);
        // yanlarda hafif parıltı
        const gr = g.createLinearGradient(0, 0, w, 0);
        gr.addColorStop(0, 'rgba(255,255,255,0.12)'); gr.addColorStop(0.5, 'rgba(120,30,0,0.12)'); gr.addColorStop(1, 'rgba(255,255,255,0.12)');
        g.fillStyle = gr; g.fillRect(0, 0, w, h);
      } else if (kind === 'pofi') {
        for (let x = 0; x < w; x++) {
          const b = belly(x / w);
          const k = Math.min(1, Math.max(0, (b - 0.55) / 0.3));
          const r = 226 + k * 26, gg = 200 + k * 50, bb = 120 + k * 125;
          g.fillStyle = `rgb(${r | 0},${gg | 0},${bb | 0})`;
          g.fillRect(x, 0, 1, h);
        }
        for (let i = 0; i < 70; i++) {
          const u = 0.5 + (Math.random() - 0.5) * 0.55, v = 0.12 + Math.random() * 0.8;
          g.fillStyle = `rgba(${110 + Math.random() * 40},${70 + Math.random() * 20},30,0.85)`;
          g.beginPath(); g.ellipse(u * w, v * h, 5 + Math.random() * 7, 4 + Math.random() * 6, 0, 0, Math.PI * 2); g.fill();
        }
      } else if (kind === 'kanat') {
        for (let x = 0; x < w; x++) {
          const b = belly(x / w);
          const c1 = [24, 54, 120], c2 = [120, 170, 210], c3 = [235, 242, 250];
          const mix = (a, c, k) => a.map((v, i) => v + (c[i] - v) * k);
          const c = b < 0.45 ? mix(c1, c2, b / 0.45) : mix(c2, c3, (b - 0.45) / 0.55);
          g.fillStyle = `rgb(${c.map((v) => v | 0).join(',')})`;
          g.fillRect(x, 0, 1, h);
        }
        g.fillStyle = 'rgba(255,255,255,0.25)';
        for (let x = 0; x < w; x += 2) g.fillRect(x, h * 0.05, 1, h * 0.9);
      } else {
        for (let x = 0; x < w; x++) {
          const b = belly(x / w);
          const k = Math.min(1, Math.max(0, (b - 0.6) / 0.3));
          g.fillStyle = `rgb(${(118 + k * 90) | 0},${(104 + k * 85) | 0},${(70 + k * 80) | 0})`;
          g.fillRect(x, 0, 1, h);
        }
        for (let i = 0; i < 90; i++) {
          const u = 0.5 + (Math.random() - 0.5) * 0.6, v = Math.random();
          g.fillStyle = 'rgba(60,48,30,0.5)';
          g.beginPath(); g.ellipse(u * w, v * h, 6 + Math.random() * 9, 4 + Math.random() * 6, Math.random() * 3, 0, Math.PI * 2); g.fill();
        }
        for (let i = 0; i < 60; i++) {
          const u = 0.5 + (Math.random() - 0.5) * 0.7, v = 0.05 + Math.random() * 0.8;
          g.fillStyle = '#6fd6ff';
          g.beginPath(); g.arc(u * w, v * h, 2 + Math.random() * 2, 0, Math.PI * 2); g.fill();
        }
      }
    });
  }

  // Yüzgeç dokusu: u = kökten (0) uca (1).
  function finTex(base, edge, tip, rays = 'rgba(0,0,0,0.18)', spots = null) {
    return Art.canvasTex(128, 128, (g, w, h) => {
      const gr = g.createLinearGradient(0, 0, w, 0);
      gr.addColorStop(0, base); gr.addColorStop(0.62, base); gr.addColorStop(0.72, edge); gr.addColorStop(0.9, edge); gr.addColorStop(0.94, tip); gr.addColorStop(1, tip);
      g.fillStyle = gr; g.fillRect(0, 0, w, h);
      g.strokeStyle = rays; g.lineWidth = 2;
      for (let i = 0; i <= 12; i++) { g.beginPath(); g.moveTo(0, h / 2); g.lineTo(w, (i / 12) * h); g.stroke(); }
      if (spots) {
        g.fillStyle = spots;
        for (let i = 0; i < 18; i++) { g.beginPath(); g.arc(Math.random() * w * 0.7, Math.random() * h, 3 + Math.random() * 3, 0, 7); g.fill(); }
      }
    });
  }

  // ---------- kıvrılma gölgelendiricisi ----------
  function bendMat(mat, u, zHead, L) {
    mat.onBeforeCompile = (sh) => {
      sh.uniforms.uPhase = u.phase; sh.uniforms.uAmp = u.amp; sh.uniforms.uTurn = u.turn;
      sh.vertexShader = sh.vertexShader
        .replace('#include <common>', '#include <common>\nuniform float uPhase; uniform float uAmp; uniform float uTurn;')
        .replace('#include <begin_vertex>', `#include <begin_vertex>
          {
            float w = clamp((${zHead.toFixed(3)} - transformed.z) / ${(L * 0.95).toFixed(3)}, 0.0, 1.2);
            float d = ${zHead.toFixed(3)} - transformed.z;
            transformed.x += (sin(uPhase - d * 5.5) * uAmp + uTurn * 0.35) * w * w;
          }`);
    };
    mat.customProgramCacheKey = () => 'fishbend' + zHead.toFixed(3) + L.toFixed(2);
    return mat;
  }

  function eye(r, iris = 0x111111, ring = null) {
    const g = new THREE.Group();
    const white = new THREE.Mesh(new THREE.SphereGeometry(r, 20, 14), Art.std(0xffffff, { rough: 0.25 }));
    const pupil = new THREE.Mesh(new THREE.SphereGeometry(r * 0.62, 18, 12), Art.std(iris, { rough: 0.1 }));
    pupil.position.set(r * 0.5, 0, r * 0.12);
    const shine = new THREE.Mesh(new THREE.SphereGeometry(r * 0.18, 10, 8), new THREE.MeshBasicMaterial({ color: 0xffffff }));
    shine.position.set(r * 0.95, r * 0.3, r * 0.3);
    g.add(white, pupil, shine);
    if (ring) {
      const rr = new THREE.Mesh(new THREE.TorusGeometry(r * 1.02, r * 0.12, 8, 24), Art.std(ring, { rough: 0.4 }));
      rr.rotation.y = Math.PI / 2;
      g.add(rr);
    }
    return g;
  }

  // ---------- model ----------
  function create(kind) {
    const L = KINDS[kind].length;
    const root = new THREE.Group();     // oyun bu grubu taşır ve döndürür
    const body = new THREE.Group();     // eğilme / yuvarlanma için
    root.add(body);
    const u = { phase: { value: 0 }, amp: { value: 0.05 }, turn: { value: 0 } };
    const zHead = L * 0.22;
    const parts = { pecL: null, pecR: null, spikes: null, puffGroup: body };
    let prof, sqX, sqY, flat = 0, finMat, tailPts, dorsal = [], ventral = [], pecPts, eyeR, eyeT, eyeUp, eyeIris = 0x111111, eyeRing = null;

    if (kind === 'memo') {
      prof = profileFn([[0, 0.02], [0.06, 0.16], [0.22, 0.26], [0.42, 0.27], [0.75, 0.16], [0.92, 0.075], [1, 0.07]]);
      sqX = 0.55; sqY = 1.05;
      finMat = finTex('#ff8a1e', '#140c08', '#ffffff');
      tailPts = [[0, -0.07], [0.12, -0.2], [0.27, -0.24], [0.33, -0.1], [0.34, 0.1], [0.27, 0.24], [0.12, 0.2], [0, 0.07]];
      dorsal = [{ pts: [[-0.02, -0.05], [0.05, 0.12], [0.16, 0.16], [0.25, 0.06], [0.3, 0.12], [0.45, 0.2], [0.56, 0.08], [0.6, -0.04]], t: 0.26 }];
      ventral = [{ pts: [[-0.02, 0.05], [0.08, -0.13], [0.2, -0.16], [0.26, 0.03]], t: 0.62 }, { pts: [[-0.02, 0.04], [0.05, -0.15], [0.14, -0.12], [0.15, 0.03]], t: 0.34 }];
      pecPts = [[0, -0.04], [0.12, -0.11], [0.22, -0.06], [0.22, 0.05], [0.1, 0.08], [0, 0.04]];
      eyeR = 0.075; eyeT = 0.12; eyeUp = 0.35; eyeRing = 0xff7a10;
    } else if (kind === 'pofi') {
      prof = profileFn([[0, 0.05], [0.08, 0.24], [0.35, 0.37], [0.6, 0.31], [0.85, 0.13], [1, 0.08]]);
      sqX = 0.92; sqY = 0.95;
      finMat = finTex('rgba(240,220,150,0.95)', 'rgba(220,190,120,0.9)', 'rgba(255,250,230,0.9)', 'rgba(120,90,30,0.2)');
      tailPts = [[0, -0.06], [0.12, -0.15], [0.24, -0.17], [0.26, 0], [0.24, 0.17], [0.12, 0.15], [0, 0.06]];
      dorsal = [{ pts: [[-0.02, -0.04], [0.04, 0.12], [0.12, 0.13], [0.15, -0.03]], t: 0.68 }];
      ventral = [{ pts: [[-0.02, 0.04], [0.04, -0.11], [0.12, -0.12], [0.15, 0.03]], t: 0.7 }];
      pecPts = [[0, -0.05], [0.1, -0.1], [0.16, 0], [0.1, 0.1], [0, 0.05]];
      eyeR = 0.1; eyeT = 0.16; eyeUp = 0.4; eyeIris = 0x1b3a2a;
    } else if (kind === 'kanat') {
      prof = profileFn([[0, 0.02], [0.08, 0.12], [0.3, 0.165], [0.6, 0.13], [0.88, 0.06], [1, 0.05]]);
      sqX = 0.8; sqY = 1.0;
      finMat = finTex('rgba(70,120,190,0.8)', 'rgba(40,70,140,0.85)', 'rgba(200,230,255,0.9)', 'rgba(10,20,60,0.35)');
      // çatallı kuyruk, alt parçası daha uzun
      tailPts = [[0, -0.05], [0.24, -0.36], [0.3, -0.34], [0.16, -0.04], [0.26, 0.24], [0.21, 0.26], [0, 0.05]];
      dorsal = [{ pts: [[-0.02, -0.03], [0.06, 0.1], [0.14, 0.08], [0.16, -0.02]], t: 0.66 }];
      ventral = [{ pts: [[-0.02, 0.03], [0.06, -0.12], [0.16, -0.12], [0.2, 0.02]], t: 0.45 }];
      // kanat gibi kocaman göğüs yüzgeçleri
      pecPts = [[0, -0.03], [0.25, -0.2], [0.55, -0.24], [0.7, -0.12], [0.62, 0.02], [0.3, 0.06], [0, 0.04]];
      eyeR = 0.07; eyeT = 0.1; eyeUp = 0.3;
    } else {
      prof = profileFn([[0, 0.04], [0.06, 0.17], [0.2, 0.21], [0.5, 0.15], [0.85, 0.08], [1, 0.05]]);
      sqX = 0.95; sqY = 0.85; flat = 0.35;
      finMat = finTex('rgba(70,60,45,0.92)', 'rgba(255,140,60,0.95)', 'rgba(255,220,160,0.95)', 'rgba(0,0,0,0.2)', '#59d0ff');
      tailPts = [[0, -0.05], [0.14, -0.13], [0.22, -0.1], [0.24, 0.08], [0.15, 0.13], [0, 0.05]];
      dorsal = [
        { pts: [[-0.02, -0.03], [0.02, 0.2], [0.1, 0.25], [0.15, 0.12], [0.18, -0.02]], t: 0.3 },
        { pts: [[-0.02, -0.03], [0.04, 0.12], [0.3, 0.13], [0.36, -0.02]], t: 0.55 },
      ];
      ventral = [{ pts: [[-0.02, 0.03], [0.06, -0.08], [0.25, -0.08], [0.3, 0.02]], t: 0.62 }];
      pecPts = [[0, -0.05], [0.13, -0.08], [0.2, -0.02], [0.18, 0.06], [0, 0.05]];
      eyeR = 0.085; eyeT = 0.09; eyeUp = 1.05; eyeIris = 0x1a1a1a;
    }

    // gövde
    // ıslak, hafif parlak pul görünümü
    const bodyMat = bendMat(new THREE.MeshPhysicalMaterial({
      map: bodyTex(kind), roughness: kind === 'kanat' ? 0.3 : 0.45, metalness: kind === 'kanat' ? 0.35 : 0.05,
      clearcoat: 0.7, clearcoatRoughness: 0.25, sheen: 0.4, sheenColor: 0xffffff, sheenRoughness: 0.5,
      envMap: Art.env, envMapIntensity: 1.0,
    }), u, zHead, L);
    const bodyMesh = new THREE.Mesh(bodyGeo(L, prof, sqX, sqY, flat), bodyMat);
    bodyMesh.castShadow = true;
    body.add(bodyMesh);

    // yüzgeçler
    const fm = bendMat(new THREE.MeshStandardMaterial({ map: finMat, transparent: true, side: THREE.DoubleSide, roughness: 0.5, alphaTest: 0.02, envMap: Art.env, envMapIntensity: 0.4 }), u, zHead, L);
    const zAt = (t) => (0.5 - t) * L;
    const tailT = 0.93;
    body.add(new THREE.Mesh(finGeo(tailPts, zAt(tailT) + 0.02, 0), fm));
    for (const d of dorsal) body.add(new THREE.Mesh(finGeo(d.pts, zAt(d.t), prof(d.t) * sqY * 0.92), fm));
    for (const d of ventral) body.add(new THREE.Mesh(finGeo(d.pts, zAt(d.t), -prof(d.t) * sqY * (1 - flat) * 0.92), fm));

    // göğüs yüzgeçleri (ayrı çırpınır, kıvrılmaz)
    // palyaço balığının küçük göğüs yüzgeci siyah kenarla kararmasın: düz turuncu
    const pecMap = kind === 'memo' ? finTex('#ff8a1e', '#ff9a3a', '#ffd0a0') : finMat;
    const pfm = new THREE.MeshStandardMaterial({ map: pecMap, transparent: true, side: THREE.DoubleSide, roughness: 0.5, alphaTest: 0.02 });
    const pecT = kind === 'kanat' ? 0.24 : 0.3;
    for (const side of [-1, 1]) {
      const piv = new THREE.Group();
      const r = prof(pecT);
      piv.position.set(side * r * sqX * 0.9, -r * sqY * (kind === 'zipir' ? 0.45 : 0.15), zAt(pecT));
      const m = new THREE.Mesh(finGeo(pecPts, 0, 0, { smooth: kind !== 'zipir' }), pfm);
      piv.add(m);
      piv.rotation.y = side * 0.5;
      body.add(piv);
      if (side < 0) parts.pecL = piv; else parts.pecR = piv;
    }

    // gözler: Zıpır'ınki başın üstünde, ötekilerinki kafanın yanlarından pörtlek
    const eyePos = (side) => {
      const r = prof(eyeT);
      return kind === 'zipir'
        ? new THREE.Vector3(side * 0.07, r * sqY * 0.95 + eyeR * 0.3, zAt(eyeT))
        : new THREE.Vector3(side * r * sqX * 0.86, r * sqY * eyeUp, zAt(eyeT));
    };
    for (const side of [-1, 1]) {
      const e = eye(eyeR, eyeIris, eyeRing);
      e.position.copy(eyePos(side));
      if (kind === 'zipir') e.rotation.z = side > 0 ? 0.7 : Math.PI - 0.7;
      else if (side < 0) e.rotation.y = Math.PI;
      e.rotation.y += side > 0 ? -0.25 : 0.25;
      body.add(e);
    }

    // balon balığının ağzı ve dikenleri
    if (kind === 'pofi') {
      const mouth = new THREE.Mesh(new THREE.TorusGeometry(0.035, 0.014, 8, 16), Art.std(0x9b5a3a));
      mouth.position.set(0, -0.03, L / 2 - 0.01);
      body.add(mouth);
      const cone = new THREE.ConeGeometry(0.025, 0.12, 6);
      cone.translate(0, 0.06, 0);
      const n = 70;
      const spikes = new THREE.InstancedMesh(cone, Art.std(0xd9c27a, { rough: 0.6 }), n);
      const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0);
      for (let i = 0; i < n; i++) {
        const t = 0.12 + Math.random() * 0.68;
        const a = Math.random() * Math.PI * 2;
        const r = prof(t);
        const nrm = new THREE.Vector3(Math.sin(a) / sqX, -Math.cos(a) / sqY, 0).normalize();
        const p = new THREE.Vector3(Math.sin(a) * r * sqX, -Math.cos(a) * r * sqY, zAt(t));
        q.setFromUnitVectors(up, nrm);
        m4.compose(p, q, new THREE.Vector3(1, 1, 1));
        spikes.setMatrixAt(i, m4);
      }
      spikes.scale.setScalar(0.001);
      body.add(spikes);
      parts.spikes = spikes;
    }

    root.traverse((o) => { if (o.isMesh) o.castShadow = true; });

    let puff = 0, wings = 0, walk = 0, t = Math.random() * 10;

    // mode: 'swim' | 'air' | 'land' | 'glide' | 'idle'
    function update(dt, { speed = 0, turn = 0, mode = 'swim', puffTarget = 0 } = {}) {
      t += dt;
      const s = Math.min(speed, 10);
      let freq = 5 + s * 1.3, amp = 0.05 + s * 0.012;
      if (mode === 'land') { freq = kind === 'zipir' ? 6 : 13; amp = kind === 'zipir' ? 0.04 : 0.16; }
      if (mode === 'air' || mode === 'glide') { freq = 9; amp = 0.04; }
      if (mode === 'idle') { freq = 3; amp = 0.03; }
      u.phase.value += dt * freq;
      u.amp.value += (amp - u.amp.value) * Math.min(1, dt * 6);
      u.turn.value += (THREE.MathUtils.clamp(turn, -1, 1) - u.turn.value) * Math.min(1, dt * 5);

      // göğüs yüzgeçleri
      const wantWings = kind === 'kanat' && (mode === 'glide' || mode === 'air') ? 1 : 0;
      wings += (wantWings - wings) * Math.min(1, dt * 8);
      let flap = Math.sin(t * (mode === 'land' ? 10 : 7)) * 0.35;
      if (kind === 'kanat') flap = flap * (1 - wings) * 0.6 + Math.sin(t * 2) * 0.05 * wings;
      if (kind === 'zipir' && mode === 'land') { walk += dt * (4 + s * 2); flap = Math.sin(walk) * 0.7; }
      const spread = kind === 'kanat' ? 0.25 + wings * 1.05 : 0.5;
      parts.pecL.rotation.y = -spread - flap;
      parts.pecR.rotation.y = spread + (kind === 'zipir' && mode === 'land' ? -flap : flap);
      if (kind === 'kanat') {
        parts.pecL.rotation.z = -0.3 * (1 - wings); parts.pecR.rotation.z = 0.3 * (1 - wings);
        parts.pecL.rotation.x = parts.pecR.rotation.x = wings * 0.15;
      }
      if (kind === 'zipir') { parts.pecL.rotation.z = 0.9; parts.pecR.rotation.z = -0.9; }

      // şişme
      puff += (puffTarget - puff) * Math.min(1, dt * (puffTarget > puff ? 9 : 4));
      if (kind === 'pofi') {
        body.scale.setScalar(1 + puff * 0.75);
        parts.spikes.scale.setScalar(0.001 + puff);
      }
      // pelerin dalgalanır
      for (const c of capes) c.rotation.x = 0.35 + Math.sin(t * 6) * 0.12 + Math.min(s, 8) * 0.06;
    }

    // Kıyafetlerin takılacağı yerler (balığın kendi koordinatlarında)
    const capes = [];
    const anchors = {
      L, sqX, sqY, zAt, prof,
      head: new THREE.Vector3(0, prof(0.15) * sqY * (kind === 'zipir' ? 0.95 : 1.0), zAt(0.15)),
      eyeT, eyeUp, eyeR,
      eye: eyePos,
    };
    return { kind, root, body, update, uniforms: u, length: L, anchors, capes, get puff() { return puff; } };
  }

  // ---------- kıyafetler ----------
  // outfit: { hat, glasses, eyepatch, scarf, shirt, bowtie, cape, mask, lei } — her biri renk ya da tür.
  function dress(f, o = {}) {
    const A = f.anchors, g = new THREE.Group();
    f.body.add(g);
    const std = (c, extra) => Art.std(c, Object.assign({ rough: 0.6 }, extra || {}));
    const add = (geo, mat, x, y, z, rx = 0, ry = 0, rz = 0) => {
      const m = new THREE.Mesh(geo, mat);
      m.position.set(x, y, z); m.rotation.set(rx, ry, rz);
      m.castShadow = true;
      g.add(m);
      return m;
    };
    const hd = A.head, hz = hd.z, hy = hd.y;
    const neckT = 0.3, nz = A.zAt(neckT), nr = A.prof(neckT);
    // gövdeyi saran bir kumaş şerit (tişört, yelek, atkı)
    const band = (t0, t1, color, k = 1.08) => {
      const pts = [];
      for (let i = 0; i <= 10; i++) { const t = t0 + (t1 - t0) * i / 10; pts.push(new THREE.Vector2(A.prof(t) * k, (0.5 - t) * A.L)); }
      const geo = new THREE.LatheGeometry(pts, 32);
      geo.rotateX(Math.PI / 2);
      geo.scale(A.sqX, A.sqY, 1);
      return add(geo, std(color, { side: THREE.DoubleSide }), 0, 0, 0);
    };

    if (o.shirt) band(0.27, 0.62, o.shirt, 1.07);
    if (o.scarf) {
      band(neckT - 0.035, neckT + 0.035, o.scarf, 1.18);
      add(new THREE.BoxGeometry(0.06, 0.22, 0.09), std(o.scarf), nr * A.sqX * 0.9, -0.05, nz - 0.05, 0, 0, 0.3);
    }
    if (o.lei) {
      const geo = new THREE.SphereGeometry(0.045, 8, 6);
      for (let i = 0; i < 16; i++) {
        const a = i / 16 * Math.PI * 2;
        add(geo, std(['#ff5f8f', '#ffd23f', '#ffffff', '#ff8a3d'][i % 4]), Math.sin(a) * nr * A.sqX * 1.15, -Math.cos(a) * nr * A.sqY * 1.15, nz);
      }
    }
    if (o.bowtie) {
      const m = std(o.bowtie);
      const y = -A.prof(0.22) * A.sqY * 0.85, z = A.zAt(0.22);
      for (const s of [-1, 1]) add(new THREE.ConeGeometry(0.06, 0.12, 4), m, s * 0.06, y, z, 0, 0, s * Math.PI / 2);
      add(new THREE.SphereGeometry(0.03, 8, 6), m, 0, y, z);
    }
    if (o.cape) {
      const piv = new THREE.Group();
      piv.position.set(0, A.prof(neckT) * A.sqY * 0.9, nz);
      g.add(piv);
      const geo = new THREE.PlaneGeometry(0.42, 0.5, 4, 6);
      geo.translate(0, -0.25, 0);
      const cape = new THREE.Mesh(geo, std(o.cape, { side: THREE.DoubleSide }));
      cape.rotation.x = Math.PI / 2;
      piv.add(cape);
      f.capes.push(piv);
    }
    for (const side of [-1, 1]) {
      const e = A.eye(side);
      if (o.glasses === 'sun') {
        add(new THREE.CylinderGeometry(A.eyeR * 1.25, A.eyeR * 1.25, 0.02, 20), std(0x111111, { rough: 0.1, metal: 0.6 }), e.x + side * A.eyeR * 0.6, e.y, e.z + 0.01, 0, 0, Math.PI / 2);
      } else if (o.glasses === 'round') {
        add(new THREE.TorusGeometry(A.eyeR * 1.2, 0.012, 6, 20), std(0x333333, { metal: 0.6 }), e.x + side * A.eyeR * 0.55, e.y, e.z, 0, Math.PI / 2, 0);
      }
      if (o.mask) add(new THREE.CylinderGeometry(A.eyeR * 1.45, A.eyeR * 1.45, 0.02, 20), std(o.mask), e.x + side * A.eyeR * 0.3, e.y, e.z, 0, 0, Math.PI / 2);
      if (o.eyepatch && side > 0) add(new THREE.CylinderGeometry(A.eyeR * 1.15, A.eyeR * 1.15, 0.02, 16), std(0x111111), e.x + A.eyeR * 0.75, e.y, e.z, 0, 0, Math.PI / 2);
    }
    if (o.glasses === 'sun' || o.glasses === 'round') add(new THREE.BoxGeometry(0.02, 0.02, 0.06), std(0x222222), 0, A.eye(1).y + 0.04, A.eye(1).z + 0.04);
    if (o.mask) band(A.eyeT - 0.03, A.eyeT + 0.03, o.mask, 1.06);
    if (o.eyepatch) band(A.eyeT - 0.012, A.eyeT + 0.012, 0x111111, 1.05);

    if (o.hat) {
      const hat = makeHat(o.hat, hy);
      hat.position.set(0, hy, hz);
      g.add(hat);
    }
    return g;
  }

  // Şapka: balığın baş ölçüsünde kurulur (baş yarıçapı ~0.12); insanlar için ölçeklenir.
  // hy: başın tepesinin gövde ortasına uzaklığı (astronot kaskı başı ortalasın diye).
  function makeHat(type, hy = 0.25) {
    const hat = new THREE.Group();
    const std = (c, extra) => Art.std(c, Object.assign({ rough: 0.6 }, extra || {}));
    const H = (geo, mat, x, y, z, rx = 0, ry = 0, rz = 0) => {
      const m = new THREE.Mesh(geo, mat);
      m.position.set(x, y, z); m.rotation.set(rx, ry, rz);
      m.castShadow = true;
      hat.add(m);
      return m;
    };
    const o = { hat: type };
    if (o.hat === 'party') {
      const tex = Art.canvasTex(64, 64, (c, w, h) => { for (let i = 0; i < 8; i++) { c.fillStyle = i % 2 ? '#ffd23f' : '#ff4f9a'; c.fillRect(0, i * 8, w, 8); } });
      H(new THREE.ConeGeometry(0.11, 0.3, 18), new THREE.MeshStandardMaterial({ map: tex, roughness: 0.6 }), 0, 0.14, 0, -0.2);
      H(new THREE.SphereGeometry(0.04, 10, 8), std(0x5ad1ff), 0, 0.3, -0.06);
    } else if (o.hat === 'pirate') {
      const black = std(0x1a1a1a);
      const tri = H(new THREE.CylinderGeometry(0.2, 0.2, 0.12, 3, 1), black, 0, 0.06, -0.02, 0, Math.PI, 0);
      tri.scale.set(1, 1, 0.6);
      H(new THREE.SphereGeometry(0.03, 8, 6), std(0xffffff), 0, 0.07, 0.1);
    } else if (o.hat === 'beanie') {
      H(new THREE.SphereGeometry(0.13, 18, 12, 0, Math.PI * 2, 0, Math.PI / 2), std(0xd84343, { rough: 0.95 }), 0, 0, 0);
      H(new THREE.TorusGeometry(0.125, 0.025, 8, 20), std(0xffffff, { rough: 0.95 }), 0, 0.01, 0, Math.PI / 2);
      H(new THREE.SphereGeometry(0.045, 10, 8), std(0xffffff, { rough: 1 }), 0, 0.14, 0);
    } else if (o.hat === 'cowboy') {
      const brown = std(0x8a5a2b);
      H(new THREE.CylinderGeometry(0.24, 0.24, 0.02, 24), brown, 0, 0.02, 0);
      H(new THREE.CylinderGeometry(0.1, 0.12, 0.13, 18), brown, 0, 0.09, 0);
      H(new THREE.TorusGeometry(0.11, 0.012, 6, 18), std(0x3a2010), 0, 0.05, 0, Math.PI / 2);
    } else if (o.hat === 'crown') {
      const gold = std(0xffc83a, { metal: 0.9, rough: 0.25 });
      H(new THREE.CylinderGeometry(0.1, 0.1, 0.07, 20, 1, true), Object.assign(gold.clone(), { side: THREE.DoubleSide }), 0, 0.04, 0);
      for (let i = 0; i < 5; i++) { const a = i / 5 * Math.PI * 2; H(new THREE.ConeGeometry(0.025, 0.07, 6), gold, Math.cos(a) * 0.1, 0.1, Math.sin(a) * 0.1); }
      H(new THREE.SphereGeometry(0.025, 8, 6), std(0xe53935, { rough: 0.1 }), 0, 0.04, 0.1);
    } else if (o.hat === 'cap') {
      H(new THREE.SphereGeometry(0.12, 18, 12, 0, Math.PI * 2, 0, Math.PI / 2), std(0x1e88e5), 0, 0, 0);
      H(new THREE.BoxGeometry(0.16, 0.015, 0.14), std(0x1565c0), 0, 0.01, 0.12);
    } else if (o.hat === 'helmet') {
      // astronot kaskı: başın etrafında cam fanus
      H(new THREE.SphereGeometry(0.33, 24, 18), Art.glass(0xdff6ff, 0.18), 0, -hy + 0.03, -0.04);
      H(new THREE.TorusGeometry(0.27, 0.035, 8, 24), std(0xeeeeee, { metal: 0.5, rough: 0.3 }), 0, -hy + 0.03, -0.2);
      H(new THREE.CylinderGeometry(0.015, 0.015, 0.15, 6), std(0xbbbbbb), 0.05, 0.25, -0.1);
      H(new THREE.SphereGeometry(0.03, 8, 6), new THREE.MeshBasicMaterial({ color: 0xff4040 }), 0.05, 0.33, -0.1);
    } else if (o.hat === 'sunhat') {
      const straw = std(0xe8c98a, { rough: 0.9 });
      H(new THREE.CylinderGeometry(0.26, 0.26, 0.015, 24), straw, 0, 0.02, 0);
      H(new THREE.SphereGeometry(0.11, 16, 10, 0, Math.PI * 2, 0, Math.PI / 2), straw, 0, 0.02, 0);
      H(new THREE.TorusGeometry(0.11, 0.014, 6, 18), std(0xff5f8f), 0, 0.04, 0, Math.PI / 2);
    } else if (o.hat === 'rain') {
      // sarı yağmur şapkası: arkası uzun, kenarı aşağı eğik
      const yellow = std(0xffd23f, { rough: 0.35 });
      H(new THREE.SphereGeometry(0.12, 18, 12, 0, Math.PI * 2, 0, Math.PI / 2), yellow, 0, 0, 0);
      const brim = H(new THREE.CylinderGeometry(0.17, 0.22, 0.05, 24, 1, true), Object.assign(yellow.clone(), { side: THREE.DoubleSide }), 0, -0.01, -0.03);
      brim.scale.set(1, 1, 1.2);
    } else if (o.hat === 'chef') {
      // aşçı şapkası: bant ve üstünde kabarık beyaz tepe
      const white = std(0xffffff, { rough: 0.9 });
      H(new THREE.CylinderGeometry(0.115, 0.12, 0.08, 20), white, 0, 0.03, 0);
      for (let i = 0; i < 6; i++) {
        const a = i / 6 * Math.PI * 2;
        H(new THREE.SphereGeometry(0.075, 12, 10), white, Math.cos(a) * 0.07, 0.15, Math.sin(a) * 0.07);
      }
      H(new THREE.SphereGeometry(0.09, 12, 10), white, 0, 0.19, 0);
    } else if (o.hat === 'tophat') {
      // silindir şapka: geniş kenar, uzun gövde, kırmızı kurdele
      const black = std(0x1a1a1a, { rough: 0.4 });
      H(new THREE.CylinderGeometry(0.2, 0.2, 0.015, 24), black, 0, 0.01, 0);
      H(new THREE.CylinderGeometry(0.105, 0.11, 0.22, 20), black, 0, 0.12, 0);
      H(new THREE.CylinderGeometry(0.112, 0.112, 0.035, 20), std(0xc62828, { rough: 0.5 }), 0, 0.04, 0);
    } else if (o.hat === 'flowers') {
      // çiçek taç: yeşil sarmal üstünde renkli çiçekler
      H(new THREE.TorusGeometry(0.115, 0.014, 6, 24), std(0x3f8a3a), 0, 0.02, 0, Math.PI / 2);
      const cols = [0xff6f91, 0xffd166, 0xffffff, 0xb57cff, 0x4fc3f7];
      for (let i = 0; i < 7; i++) {
        const a = i / 7 * Math.PI * 2;
        H(new THREE.SphereGeometry(0.03, 8, 6), std(cols[i % cols.length], { rough: 0.5 }), Math.cos(a) * 0.115, 0.035, Math.sin(a) * 0.115);
      }
    }
    if (o.hat === 'pirate' || o.hat === 'cowboy' || o.hat === 'sunhat' || o.hat === 'rain') hat.rotation.x = -0.15;
    return hat;
  }

  // HUD için balık portreleri (bir kere çizilir).
  const portraits = {};
  function makePortraits(renderer) {
    const size = 160;
    const rt = new THREE.WebGLRenderTarget(size, size, { samples: 4 });
    rt.texture.colorSpace = THREE.SRGBColorSpace;
    const scene = new THREE.Scene();
    scene.add(new THREE.HemisphereLight(0xffffff, 0x446688, 2.2));
    const dl = new THREE.DirectionalLight(0xffffff, 2.5);
    dl.position.set(2, 3, 4);
    scene.add(dl);
    const cam = new THREE.PerspectiveCamera(30, 1, 0.1, 20);
    const px = new Uint8Array(size * size * 4);
    const c = document.createElement('canvas');
    c.width = c.height = size;
    const g = c.getContext('2d');
    const prevTarget = renderer.getRenderTarget();
    for (const kind of Object.keys(KINDS)) {
      const f = create(kind);
      f.update(0.016, { mode: 'idle' });
      f.root.rotation.y = -Math.PI / 2 + 0.45;
      scene.add(f.root);
      cam.position.set(0, 0.25, 3.1);
      cam.lookAt(0, 0, 0);
      renderer.setRenderTarget(rt);
      renderer.setClearColor(0x000000, 0);
      renderer.clear();
      renderer.render(scene, cam);
      renderer.readRenderTargetPixels(rt, 0, 0, size, size, px);
      const img = g.createImageData(size, size);
      for (let y = 0; y < size; y++) img.data.set(px.subarray((size - 1 - y) * size * 4, (size - y) * size * 4), y * size * 4);
      g.putImageData(img, 0, 0);
      portraits[kind] = c.toDataURL();
      scene.remove(f.root);
    }
    renderer.setRenderTarget(prevTarget);
    rt.dispose();
  }

  return { KINDS, create, dress, makeHat, makePortraits, portraits };
})();
