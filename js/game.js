'use strict';

// Ana döngü ve oyunun durumları: başlık ekranı, açılış hikâyesi, bölüm, duraklatma, bölüm sonu.
const Game = (() => {
  const canvas = document.getElementById('game');
  const renderer = Art.makeRenderer(canvas);
  const camera = new THREE.PerspectiveCamera(60, 1, 0.1, 600);

  // Bölümler dünyalara ayrılır. key kayıttaki adıdır; story: hikâye bölümü (önceki hikâye bölümü
  // bitince açılır). film: oynanmayan, izlenen hikâye bölümü (Intro filmi).
  // Önce hikâye (evden denize), sonra bilim insanının filmi, en sonda onun parkurları (macera bölümleri).
  const HOME = L('Memo\'nun Evi', 'Memo\'s Home'), GARDEN = L('Bahçe', 'The Garden'), TRIP = L('Yolculuk', 'The Journey');
  const LAB = L('Laboratuvar', 'The Lab'), LAB_GARDEN = L('Test Bahçesi', 'The Test Garden'), LAB_ROOF = L('Test Çatısı', 'The Test Roof'),
    LAB_KITCHEN = L('Test Mutfağı', 'The Test Kitchen'), LAB_PARTY = L('Test Partisi', 'The Test Party'),
    LAB_SEWER = L('Test Kanalizasyonu', 'The Test Sewer'), LAB_RIVER = L('Test Nehri', 'The Test River'),
    LAB_SEA = L('Test Sahili', 'The Test Beach');
  // Macera bölümleri: bir dünyanın üreticisinden (House, Garden) numarayla.
  const adventures = (gen, key, world) => gen.PLAN.map((zones, i) => ({
    key: key + (i + 1), world,
    name: zones.map((t) => gen.NAMES[t]).join(', '),
    make: (ctx) => gen.create(ctx, i + 1),
  }));
  const LEVELS = [
    { key: 's1', world: HOME, story: true, name: L('Pencereden Kaçış', 'Out the Window'), make: (ctx) => Level1.create(ctx) },
    { key: 's2', world: GARDEN, story: true, name: L('Boru Kaydırağı', 'The Pipe Slide'), make: (ctx) => Level2.create(ctx) },
    { key: 's3', world: GARDEN, story: true, name: L('Bahçe', 'The Garden'), make: (ctx) => Level3.create(ctx) },
    { key: 's4', world: TRIP, story: true, name: L('Pofi\'nin Evi', 'Pofi\'s House'), make: (ctx) => Level4.create(ctx) },
    { key: 's5', world: TRIP, story: true, name: L('Yağmurlu Çatılar', 'Rainy Rooftops'), make: (ctx) => Level5.create(ctx) },
    { key: 's6', world: TRIP, story: true, name: L('Lokanta Mutfağı', 'The Restaurant Kitchen'), make: (ctx) => Level6.create(ctx) },
    { key: 's7', world: TRIP, story: true, name: L('Dört Akvaryum', 'Four Aquariums'), make: (ctx) => Level7.create(ctx) },
    { key: 's8', world: TRIP, story: true, name: L('Kanalizasyon', 'The Sewer'), make: (ctx) => Level8.create(ctx) },
    { key: 's9', world: TRIP, story: true, name: L('Nehir', 'The River'), make: (ctx) => Level9.create(ctx) },
    { key: 's10', world: TRIP, story: true, name: L('Deniz', 'The Sea'), make: (ctx) => Level10.create(ctx) },
    { key: 's11', world: LAB, story: true, name: L('Bilim İnsanı', 'The Scientist'), film: 'scientist' },
    ...adventures(House, 'h', LAB),
    ...adventures(Garden, 'g', LAB_GARDEN),
    ...adventures(Roof, 'r', LAB_ROOF),
    ...adventures(Kitchen, 'k', LAB_KITCHEN),
    ...adventures(Party, 'p', LAB_PARTY),
    ...adventures(Sewer, 'c', LAB_SEWER),
    ...adventures(River, 'n', LAB_RIVER),
    ...adventures(Sea, 'd', LAB_SEA),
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
    const i = LEVELS.findIndex((lv, j) => !isDone(j) && isOpen(j));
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
  let filmLevel = null;      // oynanan film bir bölümse (s11) o bölümün sırası; açılışta null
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
      items.push({ label: L('▶ Oyna', '▶ Play'), action: startIntro });
    } else {
      items.push({ label: L('▶ Devam et', '▶ Continue'), action: () => startLevel(nextLevel()) });
      items.push({ label: L('Bölüm seç', 'Choose a level'), action: showLevelSelect });
      items.push({ label: L('Hikâyeyi izle', 'Watch the story'), action: startIntro });
    }
    // dil: Türkçe ↔ English (seçilince oyun o dilde yeniden açılır)
    items.push({ label: L('🌐 Dil: Türkçe', '🌐 Language: English'), action: () => Lang.set(Lang.current === 'tr' ? 'en' : 'tr') });
    items.push({ label: soundLabel(), action: () => { Sound.setMuted(!Sound.muted); showTitle(); } });
    if (Save.hasProgress) items.push({ label: L('Baştan başla', 'Start over'), action: confirmReset });
    UI.title(items);
  }
  const soundLabel = () => (Sound.muted ? L('🔇 Ses: Kapalı', '🔇 Sound: Off') : L('🔊 Ses: Açık', '🔊 Sound: On'));

  // Bölüm haritası: dünyalara göre numaralı yuvarlaklar.
  function showLevelSelect() {
    const next = nextLevel();
    const worlds = [];
    LEVELS.forEach((lv, i) => {
      let w = worlds.find((x) => x.name === lv.world);
      if (!w) { w = { name: lv.world, levels: [] }; worlds.push(w); }
      const r = Save.levelResult(lv.key);
      w.levels.push({ n: i + 1, name: lv.name, story: !!lv.story, done: r.done, pearls: r.pearls.length, open: isOpen(i), next: i === next, pick: () => startLevel(i) });
    });
    UI.levelMap(worlds, showTitle);
  }

  function confirmReset() {
    UI.card(L('Baştan başlansın mı?', 'Start over?'), L('<p>Bütün bölümler ve inciler silinecek.</p>', '<p>All levels and pearls will be erased.</p>'), [
      { label: L('Evet, baştan başla', 'Yes, start over'), action: () => { Save.reset(); showTitle(); } },
      { label: L('Hayır', 'No'), action: showTitle },
    ], { onCancel: showTitle });
  }

  // Gizli kod (test için): başlık ekranında ya da bölüm haritasında klavyeyle "hepsi" yazınca bütün
  // bölümler geçilmiş sayılır. Bitmiş bölümlerin yemleri ve incileri korunur.
  const SECRET = 'hepsi';
  let typed = '';
  addEventListener('keydown', (e) => {
    if (state !== 'title' || e.key.length !== 1) return;
    typed = (typed + e.key.toLowerCase()).slice(-SECRET.length);
    if (typed !== SECRET) return;
    typed = '';
    LEVELS.forEach((lv) => { if (!Save.levelResult(lv.key).done) Save.finishLevel(lv.key, 0, []); });
    Save.data.seenIntro = true;
    Save.write();
    Sound.play('win');
    showTitle();
    UI.toast(L('🔓 Bütün bölümler açıldı!', '🔓 All levels unlocked!'), 2.5);
  });

  // ---------- filmler: açılış ve film bölümleri ----------
  // levelIdx verilirse film o bölümdür: bitince (ya da geçilince) bölüm bitmiş sayılır ve sonraki başlar.
  function startIntro(film = 'opening', levelIdx = null) {
    clearAll();
    state = 'intro';
    filmLevel = levelIdx;
    if (levelIdx !== null) levelIndex = levelIdx;
    UI.setState('intro');
    UI.hideScreen();
    intro = Intro.create(ctx, film);
  }

  // ---------- bölümler ----------
  function startLevel(i) {
    if (LEVELS[i].film) { startIntro(LEVELS[i].film, i); return; }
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
    UI.card(L('Durdu', 'Paused'), `<p>${levelIndex + 1}. ${LEVELS[levelIndex].name}</p>`, [
      { label: L('▶ Devam et', '▶ Continue'), action: resume },
      { label: L('↺ Bölümü baştan başlat', '↺ Restart the level'), action: () => startLevel(levelIndex) },
      { label: soundLabel(), action: () => { Sound.setMuted(!Sound.muted); pause(); } },
      { label: L('⌂ Ana menü', '⌂ Main menu'), action: showTitle },
    ], { onCancel: resume });
  }
  function resume() {
    state = 'play';
    UI.setState('play');
    UI.hideScreen();
  }

  function showDone() {
    doneShown = true;
    Save.finishLevel(LEVELS[levelIndex].key, level.foodGot, level.pearlsGot);
    state = 'done';
    UI.setState('done');
    UI.hint(null);
    const next = LEVELS[levelIndex + 1];
    const items = [];
    if (next) items.push({ label: `▶ ${levelIndex + 2}. ${next.name}`, action: () => startLevel(levelIndex + 1) });
    items.push({ label: L('↺ Tekrar oyna', '↺ Play again'), action: () => startLevel(levelIndex) });
    items.push({ label: L('⌂ Ana menü', '⌂ Main menu'), action: showTitle });
    // son parkur: bilim insanı sözünü tutar
    const story = next ? `<p>${level.doneText || ''}</p>`
      : `<p>${level.doneText || ''}</p><p>${L('Bütün parkurları bitirdiniz! Bilim insanı sözünü tuttu ve dört arkadaşı denize, evlerine geri götürdü. Oynadığın için teşekkürler! 🐠🐡🐟',
        'You finished every course! The scientist kept the promise and took the four friends back to the sea, to their home. Thanks for playing! 🐠🐡🐟')}</p>`;
    UI.card(next ? L('Bölüm tamamlandı!', 'Level complete!') : L('Tebrikler! 🎉', 'Well done! 🎉'), `${story}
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
    const name = /dualsense|0ce6|054c/i.test(id) ? 'DualSense' : (/xbox|xinput/i.test(id) ? L('Xbox kolu', 'Xbox controller') : L('Oyun kolu', 'Controller'));
    UI.toast(L(`🎮 ${name} bağlandı`, `🎮 ${name} connected`), 3);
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

    if (Input.pressed.mute) { Sound.setMuted(!Sound.muted); UI.toast(Sound.muted ? L('🔇 Ses kapalı', '🔇 Sound off') : L('🔊 Ses açık', '🔊 Sound on'), 1.5); }

    let scene = null;
    if (state === 'title' && title) {
      title.update(dt);
      scene = title.scene;
    } else if (state === 'intro' && intro) {
      const going = intro.update(dt);
      scene = intro.scene;
      if (!going) {
        if (filmLevel !== null) {
          // film bölümü bitti: kaydet, sıradaki bölümü (ilk parkur) başlat
          Save.finishLevel(LEVELS[filmLevel].key, 0, []);
          const next = filmLevel + 1;
          if (next < LEVELS.length) startLevel(next); else showTitle();
        } else {
          Save.data.seenIntro = true;
          Save.write();
          startLevel(nextLevel());
        }
        scene = state === 'intro' ? intro.scene : level ? level.scene : null;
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
