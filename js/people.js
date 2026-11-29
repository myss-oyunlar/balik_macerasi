'use strict';

// Evdeki insanlar: kız çocuk (Elif), erkek çocuk (Can) ve emekleyen bebek.
// Balık boyu 1 birim (yaklaşık 10 cm) olduğu için çocuklar yaklaşık 12 birim boyunda.
const People = (() => {
  const skin = () => Art.std(0xf2c6a0, { rough: 0.7 });

  function face(head, r) {
    for (const s of [-1, 1]) {
      const e = new THREE.Mesh(new THREE.SphereGeometry(r * 0.16, 12, 10), Art.std(0x2a1a10, { rough: 0.2 }));
      e.position.set(s * r * 0.36, r * 0.1, r * 0.88);
      e.scale.y = 1.3;
      head.add(e);
      const shine = new THREE.Mesh(new THREE.SphereGeometry(r * 0.05, 8, 6), new THREE.MeshBasicMaterial({ color: 0xffffff }));
      shine.position.set(s * r * 0.36 + r * 0.04, r * 0.16, r * 0.99);
      head.add(shine);
      const cheek = new THREE.Mesh(new THREE.SphereGeometry(r * 0.15, 10, 8), Art.std(0xff9a9a, { rough: 0.8 }));
      cheek.position.set(s * r * 0.55, -r * 0.18, r * 0.78);
      cheek.scale.z = 0.4;
      head.add(cheek);
    }
    const smile = new THREE.Mesh(new THREE.TorusGeometry(r * 0.2, r * 0.035, 6, 16, Math.PI), Art.std(0x7a2a2a));
    smile.position.set(0, -r * 0.25, r * 0.92);
    smile.rotation.z = Math.PI;
    head.add(smile);
  }

  // Baş aksesuarları (şapka, gözlük, maske, palyaço burnu, pelerin, atkı). Baş yarıçapı r.
  function accessorize(head, body, r, o, neckY, backZ) {
    if (o.hat === 'helmet') {
      const dome = new THREE.Mesh(new THREE.SphereGeometry(r * 1.45, 28, 20), Art.glass(0xdff6ff, 0.2));
      head.add(dome);
      const ring = new THREE.Mesh(new THREE.TorusGeometry(r * 1.1, r * 0.15, 8, 28), Art.std(0xeeeeee, { metal: 0.5, rough: 0.3 }));
      ring.rotation.x = Math.PI / 2; ring.position.y = -r * 1.05;
      head.add(ring);
    } else if (o.hat) {
      const hat = Fish.makeHat(o.hat);
      hat.scale.setScalar(r / 0.12);
      hat.position.y = r * 0.88;
      head.add(hat);
    }
    for (const s of [-1, 1]) {
      const at = new THREE.Vector3(s * r * 0.36, r * 0.1, r * 0.93);
      if (o.glasses) {
        const lens = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.27, r * 0.27, r * 0.05, 20), Art.std(o.glasses === 'sun' ? 0x111111 : 0x88ccff, { rough: 0.1, metal: 0.5 }));
        lens.rotation.x = Math.PI / 2; lens.position.copy(at); lens.position.z += r * 0.06;
        head.add(lens);
      }
      if (o.mask) {
        const m = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.3, r * 0.3, r * 0.04, 20), Art.std(o.mask));
        m.rotation.x = Math.PI / 2; m.position.copy(at); m.position.z += r * 0.03;
        head.add(m);
      }
    }
    if (o.glasses) {
      const bridge = new THREE.Mesh(new THREE.BoxGeometry(r * 0.25, r * 0.06, r * 0.06), Art.std(0x222222));
      bridge.position.set(0, r * 0.12, r * 1.0);
      head.add(bridge);
    }
    if (o.nose) {
      // palyaço burnu: kocaman, parlak, kırmızı
      const nose = new THREE.Mesh(new THREE.SphereGeometry(r * 0.24, 16, 12), Art.std(0xe53935, { rough: 0.2 }));
      nose.position.set(0, -r * 0.05, r * 1.02);
      head.add(nose);
    }
    if (o.mask) {
      const band = new THREE.Mesh(new THREE.TorusGeometry(r * 1.0, r * 0.1, 6, 28), Art.std(o.mask));
      band.position.y = r * 0.1; band.rotation.x = Math.PI / 2;
      head.add(band);
    }
    if (o.scarf) {
      const sc = new THREE.Mesh(new THREE.TorusGeometry(r * 0.75, r * 0.25, 8, 20), Art.std(o.scarf, { rough: 0.95 }));
      sc.rotation.x = Math.PI / 2; sc.position.y = neckY;
      body.add(sc);
    }
    if (o.cape) {
      const geo = new THREE.PlaneGeometry(r * 2.4, r * 3.4, 4, 6);
      geo.translate(0, -r * 1.7, 0);
      const cape = new THREE.Mesh(geo, Art.std(o.cape, { side: THREE.DoubleSide, rough: 0.8 }));
      cape.position.set(0, neckY, backZ);
      cape.rotation.x = 0.15;
      cape.castShadow = true;
      body.add(cape);
    }
    if (o.lei) {
      const geo = new THREE.SphereGeometry(r * 0.13, 8, 6);
      for (let i = 0; i < 18; i++) {
        const a = i / 18 * Math.PI * 2;
        const f = new THREE.Mesh(geo, Art.std([0xff5f8f, 0xffd23f, 0xffffff, 0xff8a3d][i % 4]));
        f.position.set(Math.cos(a) * r * 0.8, neckY, Math.sin(a) * r * 0.8);
        body.add(f);
      }
    }
  }

  // Yürüyen insan (çocuk boyunda; büyük insan için ölçeklenir). girl: true ise uzun saç ve etek.
  // coat: renk verilirse dizlere inen önlük (bilim insanı). outfit: { hat, glasses, mask, scarf, cape, lei }
  function child({ girl = false, shirt = 0x4f8fe8, pants = 0x2b3a67, hair = 0x5a3a22, shoes = null, coat = null, outfit = {} } = {}) {
    const g = new THREE.Group();
    const body = new THREE.Group();
    g.add(body);
    const sk = skin();
    const torso = new THREE.Mesh(new THREE.CapsuleGeometry(1.5, 2.6, 6, 16), Art.std(shirt, { rough: 0.8 }));
    torso.position.y = 7.2;
    body.add(torso);
    if (girl) {
      const skirt = new THREE.Mesh(new THREE.ConeGeometry(2.3, 2.6, 20, 1, true), Art.std(pants, { rough: 0.8, side: THREE.DoubleSide }));
      skirt.position.y = 5.4;
      body.add(skirt);
    }
    const head = new THREE.Group();
    head.position.y = 11;
    body.add(head);
    head.add(new THREE.Mesh(new THREE.SphereGeometry(1.9, 24, 18), sk));
    face(head, 1.9);
    const hairMat = Art.std(hair, { rough: 0.8 });
    const cap = new THREE.Mesh(new THREE.SphereGeometry(2.0, 24, 16, 0, Math.PI * 2, 0, Math.PI * 0.55), hairMat);
    cap.position.set(0, 0.15, -0.15);
    head.add(cap);
    if (girl) {
      for (const s of [-1, 1]) {
        const tail = new THREE.Mesh(new THREE.CapsuleGeometry(0.55, 1.8, 4, 10), hairMat);
        tail.position.set(s * 2.0, -0.6, -0.4);
        tail.rotation.z = s * 0.35;
        head.add(tail);
        const bow = new THREE.Mesh(new THREE.SphereGeometry(0.4, 10, 8), Art.std(0xff4f9a));
        bow.position.set(s * 1.8, 0.6, -0.3);
        head.add(bow);
      }
    }
    for (const s of [-1, 1]) {
      const ear = new THREE.Mesh(new THREE.SphereGeometry(0.4, 10, 8), sk);
      ear.position.set(s * 1.85, 0, 0);
      head.add(ear);
    }
    const limb = (len, r, mat) => { const m = new THREE.Mesh(new THREE.CapsuleGeometry(r, len, 4, 10), mat); m.geometry.translate(0, -len / 2 - r, 0); return m; };
    const arms = [], legs = [];
    for (const s of [-1, 1]) {
      const a = new THREE.Group();
      a.position.set(s * 1.85, 8.8, 0);
      a.add(limb(2.4, 0.45, Art.std(shirt, { rough: 0.8 })));
      const hand = new THREE.Mesh(new THREE.SphereGeometry(0.55, 10, 8), sk);
      hand.position.y = -3.4;
      a.add(hand);
      body.add(a);
      arms.push(a);
      const l = new THREE.Group();
      l.position.set(s * 0.75, 5.2, 0);
      l.add(limb(3.2, 0.6, Art.std(girl ? 0xf2c6a0 : pants, { rough: 0.8 })));
      const shoe = new THREE.Mesh(Art.roundBox(1.1, 0.7, 1.7, 0.3), Art.std(shoes || (girl ? 0xff6fa8 : 0xeeeeee), { rough: 0.5 }));
      shoe.position.set(0, -4.6, 0.3);
      l.add(shoe);
      body.add(l);
      legs.push(l);
    }
    if (coat !== null) {
      // önlük: omuzlardan dizlere genişleyen, önü açık kumaş; yaka ve iki cep
      const cm = Art.std(coat, { rough: 0.85, side: THREE.DoubleSide });
      const shell = new THREE.Mesh(new THREE.CylinderGeometry(1.75, 2.35, 6.4, 24, 1, true, Math.PI * 0.12, Math.PI * 1.76), cm);
      shell.position.y = 6.3;
      body.add(shell);
      for (const s of [-1, 1]) {
        const lapel = new THREE.Mesh(new THREE.BoxGeometry(0.5, 2.2, 0.15), cm);
        lapel.position.set(s * 0.7, 8.4, 1.55);
        lapel.rotation.z = s * 0.35;
        body.add(lapel);
        const pocket = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.8, 0.12), cm);
        pocket.position.set(s * 1.2, 5.3, 2.05);
        body.add(pocket);
        // kollar da önlüklü
        arms[s < 0 ? 0 : 1].children[0].material = cm;
      }
      const pen = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 0.8, 6), Art.std(0x1e88e5));
      pen.position.set(-1.0, 8.1, 1.6);
      body.add(pen);
    }
    accessorize(head, body, 1.9, outfit, 9.3, -1.4);
    g.traverse((o) => { if (o.isMesh) o.castShadow = true; });
    let ph = Math.random() * 6;
    g.userData.animate = (dt, speed, reach = 0) => {
      ph += dt * speed * 1.6;
      const sw = Math.sin(ph) * Math.min(1, speed / 3) * 0.6;
      legs[0].rotation.x = sw; legs[1].rotation.x = -sw;
      arms[0].rotation.x = -sw * 0.8 - reach * 1.6; arms[1].rotation.x = sw * 0.8 - reach * 1.6;
      body.position.y = Math.abs(Math.sin(ph)) * 0.25 * Math.min(1, speed / 3);
      body.rotation.x = reach * 0.5;
      head.rotation.y = Math.sin(ph * 0.3) * 0.2;
    };
    return g;
  }

  // Emekleyen bebek: dört ayak üstünde, bezli, emzikli.
  function baby({ onesie: onesieColor = 0xfff3a8, outfit = {} } = {}) {
    const g = new THREE.Group();
    const body = new THREE.Group();
    g.add(body);
    const sk = skin();
    const onesie = Art.std(onesieColor, { rough: 0.8 });
    const torso = new THREE.Mesh(new THREE.CapsuleGeometry(1.4, 2.2, 6, 14), onesie);
    torso.rotation.x = Math.PI / 2;
    torso.position.y = 2.6;
    body.add(torso);
    const diaper = new THREE.Mesh(new THREE.SphereGeometry(1.55, 16, 12), Art.std(0xffffff, { rough: 0.9 }));
    diaper.position.set(0, 2.4, -1.8);
    diaper.scale.set(1, 0.9, 0.8);
    body.add(diaper);
    const head = new THREE.Group();
    head.position.set(0, 4.0, 2.4);
    body.add(head);
    head.add(new THREE.Mesh(new THREE.SphereGeometry(1.7, 24, 18), sk));
    face(head, 1.7);
    const tuft = new THREE.Mesh(new THREE.ConeGeometry(0.3, 0.8, 8), Art.std(0xd9a35a));
    tuft.position.set(0, 1.85, 0.2);
    tuft.rotation.x = -0.4;
    head.add(tuft);
    // ağız: yakalarken kocaman açılır
    const mouth = new THREE.Mesh(new THREE.SphereGeometry(0.45, 14, 10), Art.std(0x8a2a3a, { rough: 0.6 }));
    mouth.position.set(0, -0.55, 1.5);
    mouth.scale.set(1, 0.2, 0.5);
    head.add(mouth);
    const paci = new THREE.Mesh(new THREE.TorusGeometry(0.35, 0.1, 8, 16), Art.std(0x5ac8fa));
    paci.position.set(0, -0.55, 1.75);
    head.add(paci);
    const limb = (len, r, mat) => { const m = new THREE.Mesh(new THREE.CapsuleGeometry(r, len, 4, 10), mat); m.geometry.translate(0, -len / 2 - r, 0); return m; };
    const limbs = [];
    for (const [x, z] of [[-1.1, 1.4], [1.1, 1.4], [-1.1, -1.4], [1.1, -1.4]]) {
      const l = new THREE.Group();
      l.position.set(x, 2.4, z);
      l.add(limb(1.2, 0.48, z > 0 ? sk : onesie));
      body.add(l);
      limbs.push(l);
    }
    accessorize(head, body, 1.7, outfit, 3.6, 0.6);
    g.traverse((o) => { if (o.isMesh) o.castShadow = true; });
    let ph = 0;
    g.userData.animate = (dt, speed, gulp = 0) => {
      ph += dt * (2 + speed * 2);
      const sw = Math.sin(ph) * Math.min(1, speed) * 0.5;
      limbs[0].rotation.x = sw; limbs[3].rotation.x = sw;
      limbs[1].rotation.x = -sw; limbs[2].rotation.x = -sw;
      body.position.y = Math.abs(Math.sin(ph)) * 0.15;
      head.rotation.x = -gulp * 0.4;
      mouth.scale.set(1 + gulp * 0.6, 0.2 + gulp * 1.4, 0.5 + gulp * 0.4);
      paci.visible = gulp < 0.2;
    };
    return g;
  }

  // Elif ve Can bölgede dolaşır; yerdeki balığı görünce alıp suyuna (başa) geri koyar.
  // c: macera bölümünün bağlamı (st, scene, style, rr); spot(): dolaşacakları bir sonraki yer.
  // Döndürdüğü işlevler her karede (dt, balık) ile çağrılır.
  function kids(c, spot) {
    const { style } = c;
    return walkers(c, spot, [
      Object.assign({ name: 'Elif', girl: true, hair: 0x3a2412 }, style.girl),
      Object.assign({ name: 'Can', girl: false, hair: 0x6d4c2a }, style.boy),
    ]);
  }

  // Dolaşan insanlar (çocuklar, aşçı): yerdeki balığı görünce alıp suyuna (başa) geri koyar.
  // defs: child() seçenekleri + name, scale (büyük insan için), say (yakalayınca söylediği; yoksa çocuk cümlesi).
  function walkers(c, spot, defs) {
    const { st, scene, rr } = c;
    return defs.map((d) => {
      const kid = child(d);
      const sc = d.scale || 1;
      kid.scale.setScalar(sc);
      kid.position.copy(spot());
      scene.add(kid);
      let target = spot(), pause = rr(0, 2), grab = -1;
      return (dt, a) => {
        let speed = 0;
        if (grab >= 0) {
          grab += dt;
          if (grab > 1.4) grab = -1;
        } else if (pause > 0) pause -= dt;
        else {
          const d2 = target.clone().sub(kid.position); d2.y = 0;
          if (d2.length() < 0.5) { target = spot(); pause = rr(1, 3); }
          else { d2.normalize(); kid.position.addScaledVector(d2, dt * 3); kid.rotation.y = Math.atan2(d2.x, d2.z); speed = 3; }
        }
        kid.userData.animate(dt, speed, grab >= 0 ? Math.sin(Math.min(1, grab / 0.7) * Math.PI) : 0);
        if (st.state === 'play' && grab < 0 && a.state !== 'swim' && a.pos.y < 10 * sc && Math.hypot(a.pos.x - kid.position.x, a.pos.z - kid.position.z) < 3 * sc) {
          grab = 0;
          kid.rotation.y = Math.atan2(a.pos.x - kid.position.x, a.pos.z - kid.position.z);
          UI.toast(d.say || L(`${d.name}: Aa, minik balık! Seni suyuna koyayım.`, `${d.name}: Oh, a little fish! Let me put you back in your water.`), 2.6);
          Sound.play('pickup');
          st.respawn();
        }
      };
    });
  }

  return { child, baby, kids, walkers };
})();
