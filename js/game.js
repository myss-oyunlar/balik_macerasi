'use strict';

// Ana döngü ve oyunun durumları: başlık ekranı, açılış hikâyesi, bölüm, duraklatma, bölüm sonu.
const Game = (() => {
  const canvas = document.getElementById('game');
  const renderer = Art.makeRenderer(canvas);
  const camera = new THREE.PerspectiveCamera(60, 1, 0.1, 600);

  // Bölümler dünyalara ayrılır. key kayıttaki adıdır; story: hikâye bölümü (önceki hikâye bölümü
  // bitince açılır, aradaki macera bölümleri atlanabilir).
  const HOME = 'Memo\'nun Evi', GARDEN = 'Bahçe', TRIP = 'Yolculuk';
  // Macera bölümleri: bir dünyanın üreticisinden (House, Garden) numarayla.
  const adventures = (gen, key, world) => gen.PLAN.map((zones, i) => ({
    key: key + (i + 1), world,
    name: zones.map((t) => gen.NAMES[t]).join(', '),
    make: (ctx) => gen.create(ctx, i + 1),
  }));
  const LEVELS = [
    ...adventures(House, 'h', HOME),
    { key: 's1', world: HOME, story: true, name: 'Pencereden Kaçış', make: (ctx) => Level1.create(ctx) },
    { key: 's2', world: GARDEN, story: true, name: 'Boru Kaydırağı', make: (ctx) => Level2.create(ctx) },
    ...adventures(Garden, 'g', GARDEN),
    { key: 's3', world: GARDEN, story: true, name: 'Bahçe', make: (ctx) => Level3.create(ctx) },
    { key: 's4', world: TRIP, story: true, name: 'Pofi\'nin Evi', make: (ctx) => Level4.create(ctx) },
    { key: 's5', world: TRIP, story: true, name: 'Yağmurlu Çatılar', make: (ctx) => Level5.create(ctx) },
    { key: 's6', world: TRIP, story: true, name: 'Lokanta Mutfağı', make: (ctx) => Level6.create(ctx) },
    { key: 's7', world: TRIP, story: true, name: 'Dört Akvaryum', make: (ctx) => Level7.create(ctx) },
    { key: 's8', world: TRIP, story: true, name: 'Kanalizasyon', make: (ctx) => Level8.create(ctx) },
    { key: 's9', world: TRIP, story: true, name: 'Nehir', make: (ctx) => Level9.create(ctx) },
    { key: 's10', world: TRIP, story: true, name: 'Deniz', make: (ctx) => Level10.create(ctx) },
  ];
  const isDone = (i) => Save.levelResult(LEVELS[i].key).done;
  // Bir bölüm açık mı: ilk bölüm, öncekini bitirmişse ya da hikâye bölümüyse önceki hikâye bölümünü
  // bitirmişse. İlk hikâye bölümünün öncesinde hikâye bölümü yoktur: baştan açıktır.
  function isOpen(i) {
    if (i === 0 || isDone(i - 1) || isDone(i)) return true;
    if (!LEVELS[i].story) return false;
    for (let j = i - 1; j >= 0; j--) if (LEVELS[j].story) return isDone(j);
    return true;
  }
  // "Devam et": sıradaki bitirilmemiş açık bölüm
  function nextLevel() {
    const i = LEVELS.findIndex((L, j) => !isDone(j) && isOpen(j));
    return i < 0 ? LEVELS.length - 1 : i;
  }

  // Sahne değişince eski geometri ve malzemeleri bırak (dokular paylaşıldığı için kalır).
  function dispose(scene) {
    if (!scene) return;
    scene.traverse((o) => {
      if (o.geometry) o.geometry.dispose();
      if (o.material) (Array.isArray(o.material) ? o.material : [o.material]).forEach((m) => m.dispose());
    });
  }
  const ctx = { renderer, camera, dispose };

  let state = 'title';
  let title = null;          // başlık ekranının resif sahnesi
  let intro = null;
  let level = null;
  let levelIndex = 0;
  let doneShown = false;

  function resize() {
    const w = innerWidth, h = innerHeight;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.fov = w / h < 1.3 ? 70 : 60;
    camera.updateProjectionMatrix();
  }
  addEventListener('resize', resize);
  resize();

  // ---------- başlık ekranı ----------
  function makeTitleScene() {
    Art.forgetWater();
    const scene = new THREE.Scene();
    const reef = Reef.build(scene);
    const fish = ['memo', 'pofi', 'kanat', 'zipir'].map((k, i) => {
      const f = Fish.create(k);
      scene.add(f.root);
      return { f, a: i * 1.4, r: 3.2 + i * 0.6, y: 2.6 + i * 0.5 };
    });
    let t = 0;
    return {
      scene,
      update(dt) {
        t += dt;
        reef.update(dt);
        for (const o of fish) {
          o.a += dt * (0.32 + o.r * 0.02);
          o.f.root.position.set(Math.cos(o.a) * o.r, o.y + Math.sin(t * 0.9 + o.r) * 0.4, -1.5 + Math.sin(o.a) * o.r);
          o.f.root.rotation.set(0, -o.a, Math.sin(t * 2 + o.r) * 0.1);
          o.f.update(dt, { speed: 2.5, turn: -0.4, puffTarget: o.f.kind === 'pofi' && Math.sin(t * 0.5) > 0.7 ? 1 : 0 });
        }
        camera.position.set(Math.sin(t * 0.05) * 11, 5.2, -1.5 + Math.cos(t * 0.05) * 11);
        camera.lookAt(0, 3.2, -1.5);
      },
    };
  }

  function showTitle() {
    clearAll();
    state = 'title';
    UI.setState('title');
    title = makeTitleScene();
    Sound.startMusic('reef');
    const items = [];
    if (!Save.hasProgress) {
      items.push({ label: '▶ Oyna', action: startIntro });
    } else {
      items.push({ label: '▶ Devam et', action: () => startLevel(nextLevel()) });
      items.push({ label: 'Bölüm seç', action: showLevelSelect });
      items.push({ label: 'Hikâyeyi izle', action: startIntro });
    }
    items.push({ label: soundLabel(), action: () => { Sound.setMuted(!Sound.muted); showTitle(); } });
    if (Save.hasProgress) items.push({ label: 'Baştan başla', action: confirmReset });
    UI.title(items);
  }
  const soundLabel = () => (Sound.muted ? '🔇 Ses: Kapalı' : '🔊 Ses: Açık');

  // Bölüm haritası: dünyalara göre numaralı yuvarlaklar.
  function showLevelSelect() {
    const next = nextLevel();
    const worlds = [];
    LEVELS.forEach((L, i) => {
      let w = worlds.find((x) => x.name === L.world);
      if (!w) { w = { name: L.world, levels: [] }; worlds.push(w); }
      const r = Save.levelResult(L.key);
      w.levels.push({ n: i + 1, name: L.name, story: !!L.story, done: r.done, pearls: r.pearls.length, open: isOpen(i), next: i === next, pick: () => startLevel(i) });
    });
    UI.levelMap(worlds, showTitle);
  }

  function confirmReset() {
    UI.card('Baştan başlansın mı?', '<p>Bütün bölümler ve inciler silinecek.</p>', [
      { label: 'Evet, baştan başla', action: () => { Save.reset(); showTitle(); } },
      { label: 'Hayır', action: showTitle },
    ], { onCancel: showTitle });
  }

  // ---------- açılış ----------
  function startIntro() {
    clearAll();
    state = 'intro';
    UI.setState('intro');
    UI.hideScreen();
    intro = Intro.create(ctx);
  }

  // ---------- bölümler ----------
  function startLevel(i) {
    clearAll();
    levelIndex = i;
    state = 'play';
    doneShown = false;
    UI.setState('play');
    UI.hideScreen();
    UI.hint(null);
    Art.forgetWater();
    level = LEVELS[i].make(ctx);
    level.start();
  }

  function pause() {
    state = 'pause';
    UI.setState('pause');
    UI.hint(null);
    UI.card('Durdu', `<p>${levelIndex + 1}. ${LEVELS[levelIndex].name}</p>`, [
      { label: '▶ Devam et', action: resume },
      { label: '↺ Bölümü baştan başlat', action: () => startLevel(levelIndex) },
      { label: soundLabel(), action: () => { Sound.setMuted(!Sound.muted); pause(); } },
      { label: '⌂ Ana menü', action: showTitle },
    ], { onCancel: resume });
  }
  function resume() {
    state = 'play';
    UI.setState('play');
    UI.hideScreen();
  }

  function showDone() {
    doneShown = true;
    const L = LEVELS[levelIndex];
    Save.finishLevel(L.key, level.foodGot, level.pearlsGot);
    state = 'done';
    UI.setState('done');
    UI.hint(null);
    const next = LEVELS[levelIndex + 1];
    const items = [];
    if (next) items.push({ label: `▶ ${levelIndex + 2}. ${next.name}`, action: () => startLevel(levelIndex + 1) });
    items.push({ label: '↺ Tekrar oyna', action: () => startLevel(levelIndex) });
    items.push({ label: '⌂ Ana menü', action: showTitle });
    const story = `<p>${level.doneText || ''}</p>`;
    UI.card(next ? 'Bölüm tamamlandı!' : 'Tebrikler! 🎉', `${story}
      <div class="stats"><span><span class="ic ic-yem"></span> ${level.foodGot}/${level.food.length}</span>
      <span><span class="ic ic-inci"></span> ${level.pearlsGot.length}/3</span></div>`, items, { onCancel: showTitle });
  }

  function clearAll() {
    if (title) { dispose(title.scene); title = null; }
    if (intro) { intro.dispose(); intro = null; }
    if (level) { if (level.dispose) level.dispose(); dispose(level.scene); level = null; }
    camera.up.set(0, 1, 0);
    UI.caption(null);
    UI.fade(false);
    UI.hint(null);
    UI.dry(0, false);
    document.body.classList.remove('team');
  }

  // ---------- girişlerle ilgili bildirimler ----------
  Input.onGamepad = (gp) => {
    const id = gp.id || '';
    const name = /dualsense|0ce6|054c/i.test(id) ? 'DualSense' : (/xbox|xinput/i.test(id) ? 'Xbox kolu' : 'Oyun kolu');
    UI.toast(`🎮 ${name} bağlandı`, 3);
  };
  Input.onDevice = () => { UI.markDevice(); UI.refreshHint(); };
  document.addEventListener('visibilitychange', () => { if (document.hidden && state === 'play') pause(); });

  // ---------- ana döngü ----------
  let last = performance.now();
  function frame(now) {
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    Input.update(dt);
    Art.update(dt);
    // duraklat tuşu: bu karede menüyü açar ya da kapatır; aynı tuş menüde "geri" olarak tekrar işlenmesin
    let toggled = false;
    if (Input.pressed.pause && level && (state === 'play' || state === 'pause')) {
      if (state === 'play') pause(); else resume();
      toggled = true;
    }
    UI.update(dt, toggled);

    if (Input.pressed.mute) { Sound.setMuted(!Sound.muted); UI.toast(Sound.muted ? '🔇 Ses kapalı' : '🔊 Ses açık', 1.5); }

    let scene = null;
    if (state === 'title' && title) {
      title.update(dt);
      scene = title.scene;
    } else if (state === 'intro' && intro) {
      const going = intro.update(dt);
      scene = intro.scene;
      if (!going) {
        Save.data.seenIntro = true;
        Save.write();
        startLevel(nextLevel());
        scene = level.scene;
      }
    } else if (level) {
      if (state === 'play') {
        level.update(dt);
        if (level.state === 'done' && !doneShown) {
          // bazı bölümler kart göstermeden bir sonrakine geçer (ör. kararmadan sonra tuvalet)
          if (level.autoNext) {
            Save.finishLevel(LEVELS[levelIndex].key, level.foodGot, level.pearlsGot);
            startLevel(levelIndex + 1);
          } else if (level.timer > 1.3) showDone();
        }
      }
      scene = level.scene;
    }
    if (scene) renderer.render(scene, camera);
    requestAnimationFrame(frame);
  }

  // ---------- başlangıç ----------
  Input.setupMouse(canvas);
  Input.setupTouch();
  Fish.makePortraits(renderer);
  showTitle();
  UI.loaded();
  requestAnimationFrame(frame);

  return { get state() { return state; }, get level() { return level; }, get intro() { return intro; }, startLevel, startIntro, LEVELS };
})();
