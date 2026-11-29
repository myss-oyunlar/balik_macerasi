'use strict';

// Oyun dünyasının fiziği: katı cisimler, su hacimleri, toplanacaklar,
// balığın hareketi (FishActor), takip kamerası (FollowCam) ve sıçrama efektleri.
const V3 = THREE.Vector3;
const clamp = THREE.MathUtils.clamp;

// İki açı arasındaki en kısa fark (-π..π).
function angleDiff(a, b) {
  let d = (b - a) % (Math.PI * 2);
  if (d > Math.PI) d -= Math.PI * 2;
  if (d < -Math.PI) d += Math.PI * 2;
  return d;
}

const GRAVITY = 36;
const IDLE_CTRL = { mx: 0, my: 0, up: false, upPressed: false, down: false, abilityPressed: false, ability: false };
const ABILITY_HINTS = {
  memo: L('Memo: {ability} ile hızla atılır.', 'Memo: {ability} makes a quick dash.'),
  pofi: L('Pofi: {ability} ile şişer ya da söner. Şişkinken turuncu düğmelere basar, yerde top gibi seker ve yuvarlanır.',
    'Pofi: {ability} puffs up or deflates. Puffed up, Pofi can press orange buttons and bounces and rolls like a ball on the ground.'),
  kanat: L('Kanat: havadayken {jump} tuşunu basılı tut, süzülsün!', 'Kanat: hold {jump} in the air to glide!'),
  zipir: L('Zıpır: karada yürür, uzun süre kurumaz. Duvara doğru yürürse tırmanır ({jump} ile atlar). {ability} ile musluk ve kolları kullanır.',
    'Zıpır: walks on land and stays wet for a long time. Walk into a wall to climb it ({jump} jumps off). {ability} works taps and levers.'),
};
const LEAP_RAMP = 0.12;    // zıplamanın başında balık önce dik yükselir, ileri hızı bu sürede kazanır

// Havadaki balığı yönlendirir: iniş yeri bir suya yakınsa hafifçe o suyun ortasına çeker
// (küçük kaplara isabet ettirmek kolay olsun); oyuncu başka yöne basıyorsa onun dediği olur.
function airSteer(W, p, v, exclude, wish, fwd, dt, magnet = true) {
  const m = magnet ? W.magnet(p, v, exclude) : null;
  if (m) {
    let tx = (m.w.cx - p.x) / m.t, tz = (m.w.cz - p.z) / m.t;
    const sp = Math.hypot(tx, tz);
    if (sp > 14) { tx *= 14 / sp; tz *= 14 / sp; }
    if (!wish || tx * wish.x + tz * wish.z >= 0) {
      const k = Math.min(1, dt * 2.5);
      v.x += (tx - v.x) * k; v.z += (tz - v.z) * k;
      return;
    }
  }
  if (wish) {
    const k = Math.min(1, dt * 1.6);
    v.x += (wish.x * fwd - v.x) * k; v.z += (wish.z * fwd - v.z) * k;
  }
}

class World {
  constructor(scene) {
    this.scene = scene;
    this.solids = [];
    this.waters = [];
    this.items = [];
    this.zones = [];
    this.effects = [];
    this.killY = -30;
    // Kutularla anlatılamayan dalgalı zemin (deniz kumu): (x, z) → yükseklik. Balıklar ve kamera
    // bunun altına inemez. Çoğu bölümde yok.
    this.groundAt = null;
  }

  // ---------- katılar ----------
  addBox(x0, y0, z0, x1, y1, z1, extra = {}) {
    const s = Object.assign({ type: 'box', min: new V3(Math.min(x0, x1), Math.min(y0, y1), Math.min(z0, z1)), max: new V3(Math.max(x0, x1), Math.max(y0, y1), Math.max(z0, z1)) }, extra);
    this.solids.push(s);
    return s;
  }
  addCyl(x, z, r, y0, y1, extra = {}) {
    const s = Object.assign({ type: 'cyl', x, z, r, y0, y1 }, extra);
    this.solids.push(s);
    return s;
  }
  // İçi boş silindir duvarı (kâse, vazo, kova kenarı).
  addTube(x, z, rIn, rOut, y0, y1, extra = {}) {
    const s = Object.assign({ type: 'tube', x, z, rIn, rOut, y0, y1 }, extra);
    this.solids.push(s);
    return s;
  }

  // ---------- su ----------
  // Kutu biçimli su (akvaryum, tepsi). y0 taban, y1 yüzey.
  addWaterBox(x0, z0, x1, z1, y0, y1, extra = {}) {
    const w = Object.assign({ kind: 'box', x0, z0, x1, z1, y0, y1, cx: (x0 + x1) / 2, cz: (z0 + z1) / 2 }, extra);
    this.waters.push(w);
    return w;
  }
  addWaterCyl(x, z, r, y0, y1, extra = {}) {
    const w = Object.assign({ kind: 'cyl', x, z, r, y0, y1, cx: x, cz: z }, extra);
    this.waters.push(w);
    return w;
  }

  inWater(w, p, margin = 0) {
    if (p.y < w.y0 - margin || p.y > w.y1 + margin) return false;
    if (w.kind === 'box') return p.x >= w.x0 - margin && p.x <= w.x1 + margin && p.z >= w.z0 - margin && p.z <= w.z1 + margin;
    return Math.hypot(p.x - w.x, p.z - w.z) <= w.r + margin;
  }
  waterAt(p, margin = 0) {
    for (const w of this.waters) if (this.inWater(w, p, margin)) return w;
    return null;
  }
  // Şu anki hızla düşerse hangi suya en yakın ineceği (kenarından en fazla 2.2 birim ıska).
  magnet(p, v, exclude) {
    // Puan: iniş yerinin kabın kenarından ne kadar dışarıda kaldığı (en fazla 3) ve kabın ortasına uzaklığı.
    // Büyük kaplar sırf büyük oldukları için küçük ama daha yakın kapların önüne geçmesin.
    let best = null, bestS = Infinity;
    for (const w of this.waters) {
      if (w.open || w === exclude || p.y < w.y1) continue;
      const disc = v.y * v.y + 2 * GRAVITY * (p.y - w.y1);
      const t = (v.y + Math.sqrt(disc)) / GRAVITY;
      if (t < 0.12) continue;
      const lx = p.x + v.x * t, lz = p.z + v.z * t;
      const half = w.kind === 'box' ? Math.min(w.x1 - w.x0, w.z1 - w.z0) / 2 : w.r;
      const dc = Math.hypot(lx - w.cx, lz - w.cz);
      const out = Math.max(0, dc - half);
      if (out >= 3) continue;
      const s = out + dc * 0.2;
      if (s < bestS) { bestS = s; best = { w, t }; }
    }
    return best;
  }

  // Akan su sütunları başka suların içinden geçebilir; onlar ayrıca aranır.
  streamAt(p) {
    for (const w of this.waters) if (w.open && this.inWater(w, p)) return w;
    return null;
  }

  // Suyun içinde kalması için noktayı kabın içine çeker.
  clampInWater(w, p, r) {
    if (w.open) return;
    if (w.kind === 'box') {
      p.x = clamp(p.x, w.x0 + r, w.x1 - r);
      p.z = clamp(p.z, w.z0 + r, w.z1 - r);
    } else {
      const dx = p.x - w.x, dz = p.z - w.z, d = Math.hypot(dx, dz), max = Math.max(0, w.r - r);
      if (d > max) { p.x = w.x + dx / d * max; p.z = w.z + dz / d * max; }
    }
    p.y = Math.max(p.y, w.y0 + r * 0.8);
  }

  // ---------- çarpışma ----------
  // Küre ile katıların çarpışması; konumu iter, hızın çarpma yönündeki kısmını siler.
  // Dönen sonuçta wall: dik bir yüzeye değiyorsa o yüzeyin (yatay) yönü; ceiling: tavana değiyor mu.
  collide(p, r, vel, bounce = 0) {
    let grounded = false, hit = false, wall = null, ceiling = false;
    const q = new V3(), d = new V3();
    const touch = (n) => {
      if (n.y > 0.55) grounded = true;
      else if (n.y < -0.55) ceiling = true;
      else if (Math.abs(n.y) < 0.35 && (!wall || Math.abs(n.y) < Math.abs(wall.y))) wall = n.clone();
      hit = true;
    };
    for (const s of this.solids) {
      if (s.off) continue;
      let inside = false;
      if (s.type === 'box') {
        q.set(clamp(p.x, s.min.x, s.max.x), clamp(p.y, s.min.y, s.max.y), clamp(p.z, s.min.z, s.max.z));
        inside = q.equals(p);
        if (inside) {
          // merkez kutunun içinde: en az içeri girdiği yüzden dışarı it
          const opts = [
            [p.x - s.min.x, -1, 0, 0], [s.max.x - p.x, 1, 0, 0],
            [p.y - s.min.y, 0, -1, 0], [s.max.y - p.y, 0, 1, 0],
            [p.z - s.min.z, 0, 0, -1], [s.max.z - p.z, 0, 0, 1],
          ].sort((a, b) => a[0] - b[0])[0];
          d.set(opts[1], opts[2], opts[3]);
          p.addScaledVector(d, opts[0] + r);
          this._respond(vel, d, bounce);
          touch(d);
          continue;
        }
      } else {
        const dx = p.x - s.x, dz = p.z - s.z, dr = Math.hypot(dx, dz) || 1e-6;
        const ux = dx / dr, uz = dz / dr;
        const qy = clamp(p.y, s.y0, s.y1);
        let qr;
        if (s.type === 'cyl') qr = Math.min(dr, s.r);
        else qr = clamp(dr, s.rIn, s.rOut);
        q.set(s.x + ux * qr, qy, s.z + uz * qr);
      }
      d.subVectors(p, q);
      const dist = d.length();
      if (dist < r) {
        if (dist > 1e-5) d.divideScalar(dist); else d.set(0, 1, 0);
        p.addScaledVector(d, r - dist);
        this._respond(vel, d, bounce);
        touch(d);
      }
    }
    if (wall) { wall.y = 0; wall.normalize(); }
    return { grounded, hit, wall, ceiling };
  }
  _respond(vel, n, bounce) {
    if (!vel) return;
    const vn = vel.dot(n);
    if (vn < 0) vel.addScaledVector(n, -vn * (1 + bounce));
  }

  // Bir nokta herhangi bir katının içinde mi (zıplama yolu tahmini için).
  solidAt(p, r = 0.2) {
    const v = p.clone(), before = p.clone();
    const res = this.collide(v, r, null);
    return res.hit ? { grounded: res.grounded, moved: v.distanceTo(before) } : null;
  }

  // ---------- efektler ----------
  splash(x, y, z, big = 1) {
    const ring = new THREE.Mesh(new THREE.RingGeometry(0.3, 0.42, 32), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.8, depthWrite: false, side: THREE.DoubleSide }));
    ring.rotation.x = -Math.PI / 2;
    ring.position.set(x, y + 0.03, z);
    this.scene.add(ring);
    const n = Math.round(14 * big);
    const pos = new Float32Array(n * 3), vel = [];
    for (let i = 0; i < n; i++) {
      pos.set([x, y, z], i * 3);
      const a = Math.random() * Math.PI * 2, s = 1.5 + Math.random() * 2.5 * big;
      vel.push(new V3(Math.cos(a) * s * 0.6, 3 + Math.random() * 4 * big, Math.sin(a) * s * 0.6));
    }
    const geom = new THREE.BufferGeometry();
    geom.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    const drops = new THREE.Points(geom, new THREE.PointsMaterial({ color: 0xe8fbff, size: 0.14, map: Art.glow(), transparent: true, depthWrite: false }));
    drops.frustumCulled = false;
    this.scene.add(drops);
    let t = 0;
    this.effects.push((dt) => {
      t += dt;
      ring.scale.setScalar(1 + t * 5 * big);
      ring.material.opacity = Math.max(0, 0.8 - t * 1.2);
      for (let i = 0; i < n; i++) {
        vel[i].y -= 25 * dt;
        pos[i * 3] += vel[i].x * dt; pos[i * 3 + 1] += vel[i].y * dt; pos[i * 3 + 2] += vel[i].z * dt;
      }
      geom.attributes.position.needsUpdate = true;
      drops.material.opacity = Math.max(0, 1 - t * 1.4);
      if (t > 0.8) {
        this.scene.remove(ring, drops);
        ring.geometry.dispose(); ring.material.dispose(); geom.dispose(); drops.material.dispose();
        return false;
      }
      return true;
    });
  }

  // Toplanan nesneden yükselen parıltı.
  sparkle(x, y, z, color = 0xffffff) {
    const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: Art.glow(), color, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }));
    s.position.set(x, y, z);
    this.scene.add(s);
    let t = 0;
    this.effects.push((dt) => {
      t += dt;
      s.scale.setScalar(0.5 + t * 6);
      s.material.opacity = Math.max(0, 1 - t * 2.5);
      if (t > 0.4) { this.scene.remove(s); s.material.dispose(); return false; }
      return true;
    });
  }

  updateEffects(dt) {
    this.effects = this.effects.filter((f) => f(dt));
  }
}

// ---------- Balık hareketi ----------
// Her balığın yeteneklerini ve hızlarını tutan ayarlar.
const FISH_STATS = {
  memo:  { swim: 6.5, leapUp: 14.5, leapFwd: 11, dryTime: 4.5, landWalk: 0, radius: 0.32 },
  pofi:  { swim: 4.8, leapUp: 13.5, leapFwd: 8.5, dryTime: 4.5, landWalk: 0, radius: 0.4 },
  kanat: { swim: 7.5, leapUp: 16, leapFwd: 12, dryTime: 5, landWalk: 0, radius: 0.3 },
  zipir: { swim: 5, leapUp: 13.5, leapFwd: 9.5, dryTime: 18, landWalk: 4, radius: 0.32, climb: true },
};

class FishActor {
  constructor(world, kind) {
    this.world = world;
    this.kind = kind;
    this.stats = FISH_STATS[kind];
    this.model = Fish.create(kind);
    world.scene.add(this.model.root);
    this.pos = new V3();
    this.vel = new V3();
    this.yaw = 0;
    this.pitch = 0;
    this.roll = 0;
    this.state = 'swim';
    this.water = null;
    this.safe = null;          // en son bulunduğu su ve oradaki güvenli nokta
    this.dry = 0;              // 0 ıslak, 1 kurudu
    this.airTime = 0;
    this.dashTime = 0;
    this.dashCool = 0;
    this.surfaceTime = 0;
    this.puffed = false;       // Pofi şişkin mi
    this.gliding = false;      // Kanat süzülüyor mu
    this.idle = false;         // oyuncu başka balığı oynarken: kurumaz, sadece düşer ve durur
    this.onDry = null;
    this.onSplash = null;
  }

  get radius() { return this.stats.radius * (this.kind === 'pofi' ? 1 + this.model.puff * 0.65 : 1); }

  place(p, yaw = 0) {
    this.pos.copy(p);
    this.vel.set(0, 0, 0);
    this.yaw = yaw;
    this.water = this.world.waterAt(p);
    this.state = this.water ? 'swim' : 'land';
    if (this.water) this.safe = { water: this.water, pos: p.clone() };
    this.dry = 0;
    this.sync(0);
  }

  // Kurursa ya da düşerse en son bulunduğu suya geri döner.
  respawn() {
    if (!this.safe) return;
    this.pos.copy(this.safe.pos);
    this.vel.set(0, 0, 0);
    this.water = this.safe.water;
    this.state = 'swim';
    this.dry = 0;
  }

  get depth() { return this.water ? this.water.y1 - this.pos.y : 0; }
  get canLeap() { return this.state === 'swim' && this.water && !this.water.noLeap && this.depth < 1.25; }

  // Kameraya göre istenen yatay yön.
  wishDir(ctrl, camYaw) {
    const fx = Math.sin(camYaw), fz = Math.cos(camYaw);
    const rx = -fz, rz = fx;
    const x = fx * ctrl.my + rx * ctrl.mx, z = fz * ctrl.my + rz * ctrl.mx;
    return new V3(x, 0, z);
  }

  leapVelocity(dir) {
    const d = dir.lengthSq() > 0.01 ? dir.clone().normalize() : new V3(Math.sin(this.yaw), 0, Math.cos(this.yaw));
    const k = dir.lengthSq() > 0.01 ? Math.min(1, dir.length()) : 0.75;
    return new V3(d.x * this.stats.leapFwd * (0.45 + 0.55 * k), this.stats.leapUp, d.z * this.stats.leapFwd * (0.45 + 0.55 * k));
  }

  update(dt, ctrl, camYaw) {
    const st = this.stats, W = this.world, r = this.radius;
    const wish = this.wishDir(ctrl, camYaw);
    const wishLen = Math.min(1, wish.length());
    this.dashCool = Math.max(0, this.dashCool - dt);
    // Pofi: yetenek tuşu şişirir ya da söndürür (bırakınca da şişkin kalır, düğmenin üstünde bekleyebilsin)
    if (this.kind === 'pofi' && ctrl.abilityPressed) {
      this.puffed = !this.puffed;
      Sound.play(this.puffed ? 'puff' : 'deflate');
    }
    const puffed = this.puffed && this.model.puff > 0.5;
    this.gliding = false;

    if (this.state === 'swim') {
      const w = this.water;
      this.airTime = 0;
      this.dry = Math.max(0, this.dry - dt * 2);
      // yetenek: Memo kısa bir süre hızla atılır
      if (ctrl.abilityPressed && this.dashCool <= 0 && this.kind === 'memo') {
        this.dashTime = 0.35; this.dashCool = 0.9;
        Sound.play('dash');
      }
      this.dashTime = Math.max(0, this.dashTime - dt);
      const speed = st.swim * (this.dashTime > 0 ? 2.2 : 1) * (puffed ? 0.45 : 1);
      const target = wish.clone().multiplyScalar(speed);
      if (this.dashTime > 0 && wishLen < 0.1) target.set(Math.sin(this.yaw) * speed, 0, Math.cos(this.yaw) * speed);
      // dikey: zıpla/dal tuşları, kolla ileri giderken de kameranın eğimi (yukarı bakınca yükselir)
      const climb = (ctrl.up ? 1 : 0) - (ctrl.down ? 1 : 0) + (ctrl.tilt || 0) * Math.max(0, ctrl.my);
      target.y = clamp(climb, -1, 1) * st.swim * 0.8;
      if (puffed) target.y = Math.max(target.y, 2.5);   // şişkin balon balığı yüzeye çıkar
      const k = Math.min(1, dt * (this.dashTime > 0 ? 8 : 3.2));
      this.vel.lerp(target, k);
      if (w.flow) this.vel.addScaledVector(w.flow, dt * 3);
      this.pos.addScaledVector(this.vel, dt);

      // zıplama: yüzeye yakınken
      // akan suyun altındayken zıpla tuşu zıplatmaz, suya tırmandırır
      if (ctrl.upPressed && this.canLeap && !W.streamAt(this.pos)) {
        // önce dik fırlar, kabın kenarını aşınca ileri gider
        const v = this.leapVelocity(wish);
        this.leapH = new V3(v.x, 0, v.z);
        this.vel.set(0, v.y, 0);
        this.pos.y = Math.max(this.pos.y, w.y1 - 0.1);
        this.state = 'air';
        this.leapFrom = w;
        this.airTime = 0;
        Sound.play('leap');
        W.splash(this.pos.x, w.y1, this.pos.z, 0.7);
      } else if (w.open) {
        // akan su sütunu: dışına çıkınca düşer; tepesinden çıkınca fırlatılır
        if (!W.inWater(w, this.pos, 0.05)) {
          const other = W.waterAt(this.pos);
          if (other) this.water = other;
          else {
            if (w.exitBoost && this.pos.y > w.y1 - 0.3) {
              this.vel.copy(w.exitBoost);
              Sound.play('leap');
            }
            this.state = 'air'; this.leapFrom = w; this.airTime = 0; this.leapH = null;
          }
        }
      } else {
        // kabın içinde kal; yüzeyin biraz altında dur
        const stream = ctrl.up ? W.streamAt(this.pos) : null;
        // bitişik başka bir suya (kanal → havuz) yüzerek geçilebilir
        // (balığın biraz önüne bakılır; yoksa kenara yaklaşınca kabın içine geri itilir)
        let next = null;
        const hs = Math.hypot(this.vel.x, this.vel.z);
        if (hs > 0.3) {
          const probe = this.pos.clone().add(new V3(this.vel.x / hs, 0, this.vel.z / hs).multiplyScalar(r + 0.15));
          if (!W.inWater(w, probe)) next = W.waterAt(probe);
        }
        if (stream) this.water = stream;
        else if (next && !next.open && (!next.accepts || next.accepts(this))) this.water = next;
        else {
          W.clampInWater(w, this.pos, r);
          const top = w.y1 - 0.22;
          if (this.pos.y > top) { this.pos.y = top; if (this.vel.y > 0) this.vel.y = 0; }
        }
      }
      if (this.state === 'swim') {
        W.collide(this.pos, r, this.vel);
        this.safeTimer = (this.safeTimer || 0) + dt;
        if (!this.water.open && this.safeTimer > 0.5) { this.safe = { water: this.water, pos: this.pos.clone() }; this.safeTimer = 0; }
      }
    } else if (this.state === 'air') {
      this.airTime += dt;
      if (!this.idle) this.dry = Math.min(1, this.dry + dt / st.dryTime * 0.5 * (this.dryScale || 1));
      this.vel.y -= GRAVITY * dt;
      // Kanat: düşerken zıpla ya da yetenek tuşu basılıysa kanatlarını açıp süzülür
      if (this.kind === 'kanat' && (ctrl.up || ctrl.ability) && this.vel.y < 0 && this.airTime > 0.15) {
        this.gliding = true;
        this.vel.y = Math.max(this.vel.y, -2.2);
        const dir = wishLen > 0.1 ? wish.clone().normalize() : new V3(Math.sin(this.yaw), 0, Math.cos(this.yaw));
        const k = Math.min(1, dt * 2.2);
        this.vel.x += (dir.x * 12 - this.vel.x) * k;
        this.vel.z += (dir.z * 12 - this.vel.z) * k;
        if (!this.glideSound) { Sound.play('whoosh'); this.glideSound = true; }
      } else if (this.leapH && this.airTime < LEAP_RAMP) {
        const k = this.airTime / LEAP_RAMP;
        this.vel.x = this.leapH.x * k; this.vel.z = this.leapH.z * k;
      } else {
        this.leapH = null;
        // sekerken suya çekilmez: sadece oyuncunun bastığı yöne gider
        airSteer(W, this.pos, this.vel, this.leapFrom, wishLen > 0.1 ? wish : null, st.leapFwd, dt, !this.bouncing);
      }
      if (!this.gliding) this.glideSound = false;
      this.pos.addScaledVector(this.vel, dt);
      const w = W.waterAt(this.pos);
      if (w && this.pos.y < w.y1 - 0.05 && (this.vel.y <= 0 || this.airTime > 0.3 || w !== this.leapFrom) && !(w.accepts && !w.accepts(this))) {
        this.enterWater(w);
      } else {
        const vyBefore = this.vel.y;
        const res = W.collide(this.pos, r, this.vel, 0.25);
        // şişkin Pofi top gibi seker
        // her sekişte enerji azalır; birkaç sekişten sonra durur (düğmenin üstünde kalabilsin)
        if (res.grounded && puffed && vyBefore < -7) {
          this.vel.y = Math.min(10, -vyBefore * 0.5);
          this.vel.x *= 0.6; this.vel.z *= 0.6;
          this.bouncing = true;
          Sound.play('boing');
        } else if (res.grounded && this.vel.y <= 0.5) {
          this.state = 'land';
          this.bouncing = false;
          Sound.play('flop');
          this.vel.multiplyScalar(0.3);
          if (this.onLand) this.onLand();
        } else if (this.wantsWall(res.wall, wish, wishLen)) this.startClimb(res.wall);
      }
    } else if (this.state === 'climb') {
      // duvarda: ileri basınca yukarı, geri basınca aşağı, yana basınca yana; zıplayınca duvardan atlar
      if (!this.idle) this.dry = Math.min(1, this.dry + dt / st.dryTime * (this.dryScale || 1));
      const n = this.climbN;
      const tan = new V3(n.z, 0, -n.x);
      const into = wishLen > 0.1 ? -(wish.x * n.x + wish.z * n.z) : 0;
      const side = wish.x * tan.x + wish.z * tan.z;
      if (ctrl.upPressed) {
        this.vel.set(n.x * 5, 8, n.z * 5);
        this.state = 'air'; this.leapFrom = null; this.airTime = 0; this.leapH = null;
        Sound.play('flop');
      } else {
        const vy = into * 3.2;
        this.vel.set(tan.x * side * 2.5 - n.x * 1.5, vy, tan.z * side * 2.5 - n.z * 1.5);
        this.pos.addScaledVector(this.vel, dt);
        const res = W.collide(this.pos, r, this.vel);
        if (res.wall) { this.climbN = res.wall; this.climbLost = 0; } else this.climbLost = (this.climbLost || 0) + dt;
        if (this.climbLost > 0.06) {
          // duvarın tepesine vardı: üstüne çıksın
          if (vy > 0) this.vel.set(-n.x * 3, 6, -n.z * 3);
          this.state = 'air'; this.leapFrom = null; this.airTime = 0; this.leapH = null;
        } else if (res.grounded && vy < 0) {
          this.state = 'land';
        }
        const w = W.waterAt(this.pos);
        if (w && this.pos.y < w.y1) this.enterWater(w);
      }
    } else {
      // karada
      // şişkin Pofi içinde su tuttuğu için yavaş kurur
      if (!this.idle) this.dry = Math.min(1, this.dry + dt / st.dryTime * (this.wetGround ? -2 : (puffed ? 0.4 : 1) * (this.dryScale || 1)));
      this.dry = Math.max(0, this.dry);
      this.vel.y -= GRAVITY * dt;
      const walk = st.landWalk || (puffed ? 3.5 : 0);   // şişkin Pofi yerde yuvarlanır
      if (walk) {
        this.vel.x += (wish.x * walk - this.vel.x) * Math.min(1, dt * 8);
        this.vel.z += (wish.z * walk - this.vel.z) * Math.min(1, dt * 8);
      } else {
        this.vel.x *= Math.max(0, 1 - dt * 6);
        this.vel.z *= Math.max(0, 1 - dt * 6);
      }
      if (ctrl.upPressed) {
        // çırpınarak küçük bir zıplama
        const d = wishLen > 0.1 ? wish.clone().normalize() : new V3(Math.sin(this.yaw), 0, Math.cos(this.yaw));
        const f = st.landWalk ? 5 : 4.5;
        this.vel.set(d.x * f, st.landWalk ? 10 : 8, d.z * f);
        this.state = 'air'; this.leapFrom = null; this.airTime = 0;
        Sound.play('flop');
        if (this.onLand) this.onLand();
      }
      this.pos.addScaledVector(this.vel, dt);
      const res = W.collide(this.pos, r, this.vel);
      if (this.state === 'land' && this.wantsWall(res.wall, wish, wishLen)) this.startClimb(res.wall);
      else if (!res.grounded && this.state === 'land') {
        this.landLost = (this.landLost || 0) + dt;
        if (this.landLost > 0.08) { this.state = 'air'; this.airTime = 1; this.leapFrom = null; }
      } else this.landLost = 0;
      const w = W.waterAt(this.pos);
      if (w && this.pos.y < w.y1) this.enterWater(w);
    }

    // dalgalı zeminin altına inmesin
    if (W.groundAt) {
      const g = W.groundAt(this.pos.x, this.pos.z) + r;
      if (this.pos.y < g) { this.pos.y = g; if (this.vel.y < 0) this.vel.y = 0; }
    }

    if (this.pos.y < W.killY) { if (this.idle) this.respawn(); else this.dry = 1; }
    if (this.dry >= 1 && this.onDry) { this.onDry(); }

    // yönelim
    const hv = Math.hypot(this.vel.x, this.vel.z);
    let turn = 0;
    const walker = st.landWalk || puffed;
    if (this.state === 'swim' || this.state === 'air' || walker) {
      const lookDir = this.state === 'swim' && wishLen > 0.1 ? Math.atan2(wish.x, wish.z) : (hv > 0.5 ? Math.atan2(this.vel.x, this.vel.z) : this.yaw);
      const dd = angleDiff(this.yaw, lookDir);
      const rate = this.state === 'air' ? 4 : 6;
      this.yaw += clamp(dd, -rate * dt, rate * dt);
      turn = clamp(dd * 1.5, -1, 1);
    } else if (wishLen > 0.1) {
      const dd = angleDiff(this.yaw, Math.atan2(wish.x, wish.z));
      this.yaw += clamp(dd, -3 * dt, 3 * dt);
    }
    let targetPitch = 0, targetRoll = 0;
    if (this.state === 'swim') targetPitch = clamp(-Math.atan2(this.vel.y, Math.max(hv, 1.5)), -0.9, 0.9);
    else if (this.state === 'air') targetPitch = clamp(-Math.atan2(this.vel.y, Math.max(hv, 0.1)), -1.3, 1.3);
    if (this.gliding) targetPitch = 0.15;
    if (this.state === 'climb') {
      // duvara dönük, burnu yukarıda
      this.yaw += clamp(angleDiff(this.yaw, Math.atan2(-this.climbN.x, -this.climbN.z)), -8 * dt, 8 * dt);
      targetPitch = -1.35;
    }
    if (this.state === 'land' && !walker) targetRoll = 1.35 + Math.sin(Art.time.value * 14) * 0.15;
    this.pitch += (targetPitch - this.pitch) * Math.min(1, dt * 8);
    this.roll += (targetRoll - this.roll) * Math.min(1, dt * 10);
    this.turn = turn;
    this.sync(dt);
  }

  // Zıpır dik bir duvara doğru basıyorsa tutunur (tavana değil: wall sadece dik yüzeylerde dolu gelir).
  wantsWall(wall, wish, wishLen) {
    if (!this.stats.climb || !wall || wishLen < 0.3) return false;
    return -(wish.x * wall.x + wish.z * wall.z) / wishLen > 0.6;
  }
  startClimb(wall) {
    this.state = 'climb';
    this.climbN = wall.clone();
    this.climbLost = 0;
    this.vel.set(0, 0, 0);
  }

  enterWater(w) {
    const wasAir = this.state !== 'swim';
    this.state = 'swim';
    this.water = w;
    this.bouncing = false;
    if (wasAir) {
      const big = Math.min(1.4, Math.abs(this.vel.y) / 10 + 0.4);
      this.world.splash(this.pos.x, w.y1, this.pos.z, big);
      Sound.play('splash');
      this.vel.multiplyScalar(0.35);
      if (this.onSplash) this.onSplash(w);
    }
  }

  sync(dt) {
    const root = this.model.root;
    root.position.copy(this.pos);
    root.rotation.set(0, 0, 0);
    root.rotation.order = 'YXZ';
    root.rotation.y = this.yaw;
    root.rotation.x = this.pitch;
    root.rotation.z = this.roll;
    const mode = this.gliding ? 'glide' : (this.state === 'climb' ? 'land' : this.state);
    this.model.update(dt, { speed: this.vel.length(), turn: this.turn || 0, mode, puffTarget: this.puffed ? 1 : 0 });
  }

  // Zıplarsa nereye düşeceğini hesaplar: noktalar ve iniş yeri.
  predictLeap(ctrl, camYaw, out) {
    const W = this.world;
    const p = this.pos.clone();
    p.y = Math.max(p.y, this.water.y1 - 0.25);
    p.y = Math.max(p.y, this.water.y1 - 0.1);
    const lv = this.leapVelocity(this.wishDir(ctrl, camYaw));
    const v = new V3(0, lv.y, 0);
    const pts = [];
    const dt = 1 / 30;
    let land = null, inWater = false, t = 0;
    for (let i = 0; i < 90; i++) {
      t += dt;
      v.y -= GRAVITY * dt;
      if (t < LEAP_RAMP) { v.x = lv.x * t / LEAP_RAMP; v.z = lv.z * t / LEAP_RAMP; }
      else airSteer(W, p, v, this.water, null, 0, dt);
      p.addScaledVector(v, dt);
      if (i % 2 === 1) pts.push(p.clone());
      const w = W.waterAt(p);
      if (w && v.y < 0 && p.y < w.y1) { land = new V3(p.x, w.y1 + 0.02, p.z); inWater = true; break; }
      const s = W.solidAt(p, this.stats.radius * 0.8);
      if (s) { land = p.clone(); break; }
      if (p.y < W.killY) break;
    }
    out.pts = pts; out.land = land; out.inWater = inWater;
    return out;
  }
}

// ---------- Takip kamerası ----------
class FollowCam {
  // varsayılan eğim: balığa biraz yukarıdan bakar; kolla yüzerken bu açı "düz ileri" sayılır
  static NEUTRAL_PITCH = 0.32;

  constructor(camera) {
    this.camera = camera;
    this.yaw = 0;
    this.pitch = FollowCam.NEUTRAL_PITCH;
    this.dist = 5;
    this.minDist = 2.5;
    this.maxDist = 9;
    this.target = new V3();
    this.idle = 10;
    this.bounds = null;     // kameranın çıkamayacağı kutu [x0,y0,z0,x1,y1,z1]
    this.ground = null;     // dalgalı zemin (x, z) → yükseklik: kamera altına inmez
  }

  snap(actor) {
    this.target.copy(actor.pos);
    this.yaw = actor.yaw;
    this.apply();
  }

  // Kamera varsayılan açısına göre ne kadar yukarı (+) ya da aşağı (−) bakıyor: −1…1.
  // Küçük eğimler sayılmaz: sadece etrafa bakan oyuncunun balığı istemeden dalmasın.
  tilt() {
    const up = FollowCam.NEUTRAL_PITCH - this.pitch;   // pitch büyüdükçe kamera yukarıdan aşağı bakar
    const dead = 0.15;
    if (Math.abs(up) < dead) return 0;
    return Math.sign(up) * Math.min(1, (Math.abs(up) - dead) / 0.45);
  }

  // follow: kameranın balığın arkasına geçişi.
  //   'lazy'  : oyuncu kamerayı bir süre çevirmezse yavaşça (fareyle oynayan).
  //   'tight' : erken ve sıkı (kol ya da ok tuşları); sağ/sol tuşları balığı döndürür gibi olur.
  //   'hold'  : hiç dönme (kol ya da oklarla geri basılıyken).
  update(dt, actor, look, zoom, follow = 'lazy') {
    if (look.x || look.y) this.idle = 0; else this.idle += dt;
    this.yaw -= look.x;
    this.pitch = clamp(this.pitch + look.y, -0.45, 1.25);
    if (zoom) this.dist = clamp(this.dist + zoom * 0.6, this.minDist, this.maxDist);
    // oyuncu kamerayı çevirmiyorsa balığın arkasına geç (yüzerken; durup nişan alırken değil)
    const hv = Math.hypot(actor.vel.x, actor.vel.z);
    const d = angleDiff(this.yaw, actor.yaw);
    const tight = follow === 'tight';
    let turning = follow !== 'hold' && this.idle > (tight ? 0.5 : 1.4) && hv > 1.2 && actor.state !== 'land';
    // sıkı takipte: balık geri dönüp kameraya doğru yüzüyorsa ya da tırmanıyorsa bekle,
    // yoksa "geri" kamerayla birlikte dönüp balığı kendi etrafında döndürür
    if (tight) turning = turning && actor.state !== 'climb' && Math.abs(d) < 1.75;
    if (turning && tight) {
      // dönüş hızı sınırlı: sağ/sol basılıyken balık saniyede ~110° döner, baş döndürmez
      const max = 1.9 * dt;
      this.yaw += clamp(d * 3.2 * dt, -max, max);
    } else if (turning) this.yaw += d * Math.min(1, dt * 0.9);
    this.target.lerp(actor.pos, Math.min(1, dt * 9));
    this.apply();
  }

  apply() {
    const cp = Math.cos(this.pitch), sp = Math.sin(this.pitch);
    const t = this.target;
    const c = this.camera.position;
    c.set(t.x - Math.sin(this.yaw) * cp * this.dist, t.y + 0.35 + sp * this.dist, t.z - Math.cos(this.yaw) * cp * this.dist);
    if (this.bounds) {
      const b = this.bounds;
      c.x = clamp(c.x, b[0], b[3]); c.y = clamp(c.y, b[1], b[4]); c.z = clamp(c.z, b[2], b[5]);
    }
    if (this.ground) c.y = Math.max(c.y, this.ground(c.x, c.z) + 0.6);
    this.camera.lookAt(t.x, t.y + 0.35, t.z);
  }
}

// ---------- Oynanan bölüm iskeleti ----------
// Balıkları, kamerayı, toplanacakları, ipuçlarını, kurumayı ve su altı görünümünü yönetir.
// Her bölüm bunu kurar ve kendi sahnesini, katılarını ve sularını ekler.
class Stage {
  constructor(ctx, { id, music = 'home' }) {
    this.ctx = ctx;
    this.id = id;
    this.music = music;
    this.scene = new THREE.Scene();
    this.world = new World(this.scene);
    this.cam = new FollowCam(ctx.camera);
    this.team = [];
    this.active = 0;
    this.food = [];
    this.pearls = [];
    this.foodGot = 0;
    this.pearlsGot = [];
    this.zones = [];
    this.updates = [];
    this.state = 'play';       // 'play' | 'respawn' | 'done'
    this.timer = 0;
    this.airFog = null;
    this.waterFog = new THREE.FogExp2(0x2a8fb0, 0.07);
    this.traj = Art.trajectory();
    this.traj.visible = false;
    this.scene.add(this.traj);
    this.predict = {};
    this.time = 0;
    this.onFinish = null;
    this.friends = [];         // henüz kurtarılmamış arkadaşlar
    this.buttons = [];         // üstünde balık durunca basılan düğmeler
    this.gates = [];           // düğme ya da kolla açılan kapılar
    this.uses = [];            // Zıpır'ın kullanabildiği musluklar ve kollar
    this.wetZones = [];        // karada kurumayı durduran ıslak yerler: (p) => boolean
  }

  // Bir akvaryumda bekleyen arkadaş: aktif balık o suya girince takıma katılır.
  addFriend(kind, pos, yaw = 0, onRescue = null) {
    const a = new FishActor(this.world, kind);
    a.place(pos, yaw);
    a.idle = true;
    a.onDry = () => {};
    this.friends.push({ actor: a, water: a.water, onRescue });
    return a;
  }

  // Basınç düğmesi. heavy: sadece şişkin Pofi basabilir. Herhangi bir balık (beklerken de) basabilir.
  addButton(x, y, z, { heavy = false, r = 1.1, onChange = null } = {}) {
    const g = new THREE.Group();
    g.position.set(x, y, z);
    const base = new THREE.Mesh(new THREE.CylinderGeometry(r + 0.25, r + 0.35, 0.25, 28), Art.std(0x5a5f66, { rough: 0.5, metal: 0.5 }));
    base.position.y = 0.12;
    const cap = new THREE.Mesh(new THREE.CylinderGeometry(r, r, 0.3, 28), Art.std(heavy ? 0xff9f1c : 0xe53935, { rough: 0.35, emissive: heavy ? 0xff9f1c : 0xe53935, ei: 0.25 }));
    cap.position.y = 0.35;
    g.add(base, cap);
    if (heavy) {
      // ağır düğmenin üstünde balon balığı resmi
      const tex = new THREE.TextureLoader().load(Fish.portraits.pofi);
      tex.colorSpace = THREE.SRGBColorSpace;
      const icon = new THREE.Mesh(new THREE.CircleGeometry(r * 0.7, 24), new THREE.MeshBasicMaterial({ map: tex, transparent: true }));
      icon.rotation.x = -Math.PI / 2; icon.position.y = 0.51;
      g.add(icon);
    }
    g.traverse((o) => { if (o.isMesh) { o.receiveShadow = true; o.castShadow = true; } });
    this.scene.add(g);
    // düğme katı değil: balık üstüne kayarak çıkabilsin, basılı olması yakınlıktan anlaşılır
    const b = { pos: new V3(x, y, z), r, heavy, pressed: false, cap, onChange, k: 0 };
    this.buttons.push(b);
    return b;
  }

  // Kapı: açılınca aşağı (ya da verilen yöne) kayar ve katılığı kalkar.
  addGate(mesh, solid, { slide = new V3(0, -1, 0), dist = null } = {}) {
    const box = new THREE.Box3().setFromObject(mesh);
    const size = box.getSize(new V3());
    const g = { mesh, solid, home: mesh.position.clone(), slide: slide.clone().normalize(), dist: dist || Math.abs(size.dot(slide)) * 0.98, k: 0, open: false };
    this.gates.push(g);
    return g;
  }
  setGate(g, open) {
    if (g.open === open) return;
    g.open = open;
    Sound.play('gate');
  }

  // Zıpır'ın yakınına gelip yetenek tuşuna bastığında çalışan şey (musluk, kol).
  addUse(x, y, z, label, onUse, { r = 1.8, kinds = ['zipir'] } = {}) {
    const u = { pos: new V3(x, y, z), r, label, onUse, kinds, used: false };
    this.uses.push(u);
    return u;
  }

  // Suyun yüzeyini yavaşça başka bir yüksekliğe taşır (yüzey ve hacim görüntüsü de kayar).
  setWaterLevel(w, y1, rate = 1) { w.targetY1 = y1; w.levelRate = rate; }

  addFood(x, y, z) {
    const m = Art.food(this.food.length);
    m.position.set(x, y, z);
    this.scene.add(m);
    this.food.push({ m, pos: new V3(x, y, z), got: false, ph: Math.random() * 6 });
  }
  // Bir çizgi boyunca yem dizisi (zıplama yollarını göstermek için).
  addFoodArc(a, b, n, lift = 0) {
    for (let i = 0; i < n; i++) {
      const t = (i + 0.5) / n;
      this.addFood(a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t + Math.sin(t * Math.PI) * lift, a[2] + (b[2] - a[2]) * t);
    }
  }
  addPearl(id, x, y, z) {
    const m = Art.pearl();
    m.position.set(x, y, z);
    this.scene.add(m);
    const already = Save.levelResult(this.id).pearls.includes(id);
    if (already) m.children.forEach((c) => { if (c.material) { c.material = c.material.clone(); c.material.transparent = true; c.material.opacity = 0.35; } });
    this.pearls.push({ id, m, pos: new V3(x, y, z), got: false });
  }
  // test(p) doğru olunca onEnter çalışır; once: bir kere.
  addZone(test, onEnter, once = true) { this.zones.push({ test, onEnter, once, used: false, inside: false }); }

  addFish(kind, pos, yaw = 0) {
    const a = new FishActor(this.world, kind);
    a.place(pos, yaw);
    a.onDry = () => this.respawn();
    this.team.push(a);
    return a;
  }

  get actor() { return this.team[this.active]; }

  start() {
    this.cam.snap(this.actor);
    this.refreshTeam();
    UI.counts(this.foodGot, this.food.length, this.pearlsGot.length);
    Sound.startMusic(this.music);
  }

  refreshTeam() {
    UI.team(this.team.map((a) => a.kind), this.actor.kind, (k) => this.switchTo(this.team.findIndex((a) => a.kind === k)));
  }

  switchTo(i) {
    if (i < 0 || i >= this.team.length || i === this.active || this.state !== 'play') return;
    this.active = i;
    Sound.play('switchFish');
    this.cam.yaw = this.actor.yaw;
    this.cam.target.copy(this.actor.pos);
    this.refreshTeam();
    UI.hint(ABILITY_HINTS[this.actor.kind], 5);
  }

  // Aktif balık arkadaşının suyuna girince arkadaş kurtulur.
  rescue(f) {
    this.friends.splice(this.friends.indexOf(f), 1);
    const a = f.actor;
    a.idle = false;
    a.onDry = () => this.respawn();
    this.team.push(a);
    this.refreshTeam();
    Sound.play('rescue');
    const n = Fish.KINDS[a.kind].name;
    UI.toast(`${n} kurtuldu! 🎉`, 3);
    UI.hint(L(`Artık ${n} ile oynayabilirsin: {switch} ya da üstteki resimler. `, `Now you can play as ${n}: {switch} or the pictures at the top. `) + ABILITY_HINTS[a.kind], 9);
    if (f.onRescue) f.onRescue(a);
  }

  respawn() {
    if (this.state !== 'play') return;
    this.state = 'respawn';
    this.timer = 0;
    UI.fade(true);
  }

  finish() {
    if (this.state === 'done') return;
    this.state = 'done';
    this.timer = 0;
    Sound.play('win');
  }

  update(dt) {
    this.time += dt;
    const a = this.actor;
    if (this.state === 'respawn') {
      this.timer += dt;
      if (this.timer > 0.5 && this.timer - dt <= 0.5) {
        a.respawn();
        a.sync(0);
        this.cam.snap(a);
        UI.fade(false);
      }
      if (this.timer > 0.9) this.state = 'play';
    } else if (this.state === 'play') {
      if (Input.pressed.switchFish || Input.pressed.nextFish) this.switchTo((this.active + 1) % this.team.length);
      if (Input.pressed.prevFish) this.switchTo((this.active + this.team.length - 1) % this.team.length);
      ['fish1', 'fish2', 'fish3', 'fish4'].forEach((k, i) => { if (Input.pressed[k]) this.switchTo(i); });
      const ctrl = {
        mx: Input.move.x, my: Input.move.y,
        up: Input.held.jump, upPressed: Input.pressed.jump, down: Input.held.down,
        abilityPressed: Input.pressed.ability, ability: Input.held.ability,
        // kolda kamerayı sağ çubukla yukarı/aşağı eğmek balığı yükseltir/daldırır
        tilt: Input.device === 'pad' ? this.cam.tilt() : 0,
      };
      this.actor.idle = false;
      this.actor.wetGround = this.wetZones.some((z) => z(this.actor.pos));
      this.actor.dryScale = this.dryScale || 1;
      this.actor.update(dt, ctrl, this.cam.yaw);
      this.ctrl = ctrl;
      // Zıpır: musluk ve kollar
      const near = this.uses.find((u) => !u.used && u.kinds.includes(this.actor.kind) && this.actor.pos.distanceTo(u.pos) < u.r);
      if (near && near !== this.nearUse) UI.hint(`{ability}: ${near.label}`, 4);
      this.nearUse = near;
      if (near && ctrl.abilityPressed) { near.used = true; Sound.play('click'); near.onUse(this.actor); UI.hint(null); }
    } else {
      this.timer += dt;
      this.actor.sync(dt);
    }
    // bekleyen balıklar: kurumaz, sadece fizik
    // ara sahnede balıkları bölüm yönetir: fizik çalışmaz
    if (this.state === 'cutscene') { for (const o of this.team) o.sync(dt); }
    else for (const o of this.team) if (o !== this.actor) { o.idle = true; o.update(dt, IDLE_CTRL, 0); }
    for (const f of this.friends) f.actor.update(dt, IDLE_CTRL, 0);
    if (this.state === 'play') {
      const f = this.friends.find((fr) => this.actor.state === 'swim' && this.actor.water === fr.water);
      if (f) this.rescue(f);
    }

    // düğmeler: üstünde (gerekirse şişkin Pofi) bir balık varsa basılı
    const all = this.team.concat(this.friends.map((f) => f.actor));
    for (const b of this.buttons) {
      const on = all.some((o) => (!b.heavy || (o.kind === 'pofi' && o.puffed)) && Math.hypot(o.pos.x - b.pos.x, o.pos.z - b.pos.z) < b.r + 0.3 && o.pos.y > b.pos.y && o.pos.y < b.pos.y + 2.2);
      if (on !== b.pressed) {
        b.pressed = on;
        Sound.play('click');
        if (b.onChange) b.onChange(on);
      }
      b.k += ((on ? 1 : 0) - b.k) * Math.min(1, dt * 12);
      b.cap.position.y = 0.35 - b.k * 0.18;
    }
    for (const g of this.gates) {
      g.k += ((g.open ? 1 : 0) - g.k) * Math.min(1, dt * 3);
      g.mesh.position.copy(g.home).addScaledVector(g.slide, g.k * g.dist);
      if (g.solid) g.solid.off = g.k > 0.6;
    }
    // su seviyesi değişimleri
    for (const w of this.world.waters) {
      if (w.targetY1 === undefined || Math.abs(w.targetY1 - w.y1) < 1e-3) continue;
      const d = clamp(w.targetY1 - w.y1, -w.levelRate * dt, w.levelRate * dt);
      w.y1 += d;
      if (w.surface) w.surface.position.y = w.y1;
      if (w.vol) { w.vol.scale.y = Math.max(0.01, (w.y1 - w.y0) / w.vol.userData.h); w.vol.position.y = (w.y0 + w.y1) / 2; }
    }

    this.cam.update(dt, this.actor, this.state === 'play' ? Input.look : { x: 0, y: 0 }, Input.zoom,
      !Input.autoCamera ? 'lazy' : Input.move.y > -0.3 ? 'tight' : 'hold');

    // yemler ve inciler
    const p = this.actor.pos;
    for (const f of this.food) {
      if (f.got) continue;
      f.ph += dt * 2;
      f.m.position.y = f.pos.y + Math.sin(f.ph) * 0.08;
      f.m.userData.spin.rotation.y += dt * 2.5;
      if (this.state === 'play' && f.pos.distanceToSquared(p) < 0.85) {
        f.got = true;
        this.scene.remove(f.m);
        this.foodGot++;
        this.world.sparkle(f.pos.x, f.pos.y, f.pos.z, 0xffe680);
        Sound.play('pickup');
        UI.counts(this.foodGot, this.food.length, this.pearlsGot.length);
      }
    }
    for (const pr of this.pearls) {
      if (pr.got) continue;
      pr.m.rotation.y += dt * 0.8;
      pr.m.userData.halo.material.opacity = 0.5 + Math.sin(this.time * 3) * 0.2;
      if (this.state === 'play' && pr.pos.distanceToSquared(p) < 1.1) {
        pr.got = true;
        this.scene.remove(pr.m);
        this.pearlsGot.push(pr.id);
        this.world.sparkle(pr.pos.x, pr.pos.y, pr.pos.z, 0xffd0ff);
        Sound.play('pearl');
        UI.toast(L('İnci buldun! ✨', 'You found a pearl! ✨'), 2.2);
        UI.counts(this.foodGot, this.food.length, this.pearlsGot.length);
      }
    }

    for (const z of this.zones) {
      if (z.once && z.used) continue;
      const inside = this.state === 'play' && z.test(p, this.actor);
      if (inside && !z.inside) { z.used = true; z.onEnter(this.actor); }
      z.inside = inside;
    }

    // zıplama yolu
    const showTraj = this.state === 'play' && this.actor.canLeap;
    this.traj.visible = showTraj;
    if (showTraj) {
      const r = this.actor.predictLeap(this.ctrl, this.cam.yaw, this.predict);
      const u = this.traj.userData;
      for (let i = 0; i < u.N; i++) {
        const q = r.pts[Math.min(i, r.pts.length - 1)] || p;
        u.pos[i * 3] = q.x; u.pos[i * 3 + 1] = q.y; u.pos[i * 3 + 2] = q.z;
      }
      u.geom.attributes.position.needsUpdate = true;
      u.geom.setDrawRange(0, Math.min(u.N, r.pts.length));
      u.ring.visible = !!r.land;
      if (r.land) {
        u.ring.position.copy(r.land);
        u.ring.material.color.set(r.inWater ? 0x7dffa0 : 0xffa040);
        u.ring.scale.setScalar(1 + Math.sin(this.time * 6) * 0.08);
      }
    }

    // kamera suyun içindeyse mavi sis
    const camIn = this.world.waterAt(this.ctx.camera.position);
    this.scene.fog = camIn ? this.waterFog : this.airFog;

    UI.dry(this.actor.dry, this.state === 'play' && this.actor.state !== 'swim');
    if (this.actor.dry > 0.6 && this.actor.state !== 'swim') {
      this.dryBeep = (this.dryBeep || 0) - dt;
      if (this.dryBeep <= 0) { Sound.play('dry'); this.dryBeep = 0.5; }
    }

    this.world.updateEffects(dt);
    for (const u of this.updates) u(dt);
  }
}
