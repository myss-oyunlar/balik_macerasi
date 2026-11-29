'use strict';

// Bütün giriş türlerini (klavye, fare, oyun kolu, dokunmatik) tek bir eylem listesinde birleştirir.
// Oyun sadece Input.held / pressed / released ile Input.move / look'a bakar.
const Input = (() => {
  const ACTIONS = [
    'fwd', 'back', 'left', 'right',        // yönler (menülerde de kullanılır)
    'jump', 'down', 'ability',              // zıpla/yukarı, dal/aşağı, yetenek
    'switchFish', 'prevFish', 'nextFish',   // balık değiştir
    'fish1', 'fish2', 'fish3', 'fish4',
    'pause', 'confirm', 'cancel', 'mute',
  ];
  const held = {}, pressed = {}, released = {}, prev = {};
  const kb = {}, pad = {}, touch = {};
  // Aynı kare içinde basılıp bırakılan tuşlar da en az bir kare "basılı" sayılsın.
  const tapped = {};
  const move = { x: 0, y: 0 };      // -1..1, y ileri
  const look = { x: 0, y: 0 };      // bu karedeki kamera dönüşü (radyan)
  let zoom = 0;
  const lookAcc = { x: 0, y: 0 };
  const touchMove = { x: 0, y: 0 };
  let device = 'kb';
  let touchMode = false;
  // Klavyede en son ok tuşlarıyla mı (true) yoksa W A S D ile mi yüzüldü.
  let arrowKeys = false;

  const KEYMAP = {
    KeyW: 'fwd', ArrowUp: 'fwd',
    KeyS: 'back', ArrowDown: 'back',
    KeyA: 'left', ArrowLeft: 'left',
    KeyD: 'right', ArrowRight: 'right',
    Space: 'jump',
    ShiftLeft: 'down', ShiftRight: 'down', KeyC: 'down', ControlLeft: 'down',
    KeyE: 'ability', KeyF: 'ability',
    KeyQ: 'switchFish', Tab: 'switchFish',
    Digit1: 'fish1', Digit2: 'fish2', Digit3: 'fish3', Digit4: 'fish4',
    Escape: 'pause', KeyP: 'pause',
    Enter: 'confirm', NumpadEnter: 'confirm',
    Backspace: 'cancel',
    KeyM: 'mute',
  };

  function setDevice(d) {
    if (d !== 'touch') setTouchMode(false);
    if (device === d) return;
    device = d;
    if (Input.onDevice) Input.onDevice(d);
  }
  function setTouchMode(on) {
    if (touchMode === on) return;
    touchMode = on;
    document.body.classList.toggle('touch', on);
  }

  addEventListener('keydown', (e) => {
    const a = KEYMAP[e.code];
    if (a) {
      kb[a] = true; tapped[a] = true;
      if (a === 'pause') tapped.cancel = true;
      if (a === 'fwd' || a === 'back' || a === 'left' || a === 'right') arrowKeys = e.code.startsWith('Arrow');
      e.preventDefault();
    }
    setDevice('kb');
    Sound.unlock();
  });
  addEventListener('keyup', (e) => {
    const a = KEYMAP[e.code];
    if (a) kb[a] = false;
  });
  addEventListener('blur', () => {
    for (const k in kb) kb[k] = false;
    for (const k in touch) touch[k] = false;
    touchMove.x = touchMove.y = 0;
  });

  // ---------- Fare: sürükleyerek kamerayı çevir, tekerlekle yaklaş ----------
  // Ekrana (sürüklemeden) tıklamak ya da dokunmak "onayla" sayılır: hikâyede bir sonraki yazıya geçirir.
  function setupMouse(canvas) {
    let drag = null, tapStart = null;
    canvas.addEventListener('pointerdown', (e) => { tapStart = { x: e.clientX, y: e.clientY }; });
    canvas.addEventListener('pointerup', (e) => {
      if (tapStart && Math.hypot(e.clientX - tapStart.x, e.clientY - tapStart.y) < 10) tapped.confirm = true;
      tapStart = null;
    });
    canvas.addEventListener('pointerdown', (e) => {
      Sound.unlock();
      if (e.pointerType !== 'mouse') return;
      setDevice('kb');
      drag = { x: e.clientX, y: e.clientY };
    });
    addEventListener('pointermove', (e) => {
      if (!drag || e.pointerType !== 'mouse') return;
      lookAcc.x += (e.clientX - drag.x) * 0.006;
      lookAcc.y += (e.clientY - drag.y) * 0.005;
      drag.x = e.clientX; drag.y = e.clientY;
    });
    addEventListener('pointerup', (e) => { if (e.pointerType === 'mouse') drag = null; });
    canvas.addEventListener('wheel', (e) => { zoom += Math.sign(e.deltaY); e.preventDefault(); }, { passive: false });
    canvas.addEventListener('contextmenu', (e) => e.preventDefault());
  }

  // ---------- Oyun kolu (PS5 DualSense - tarayıcının "standard" eşlemesi) ----------
  //  ✕ (0) zıpla / onayla      ○ (1) dal / geri       □ (2) yetenek     △ (3) balık değiştir
  //  L1/R1 (4/5) önceki / sonraki balık     L2 (6) dal     R2 (7) zıpla
  //  Options (9) duraklat     sol çubuk ve yön tuşları (12-15) hareket     sağ çubuk kamera
  const padMove = { x: 0, y: 0 };
  function dead(x, y, dz) {
    const m = Math.hypot(x, y);
    if (m < dz) return [0, 0];
    const k = Math.min(1, (m - dz) / (1 - dz)) / m;
    return [x * k, y * k];
  }
  function pollPad(dt) {
    for (const k in pad) pad[k] = false;
    padMove.x = padMove.y = 0;
    const pads = navigator.getGamepads ? navigator.getGamepads() : [];
    let active = false;
    for (const gp of pads) {
      if (!gp || !gp.connected) continue;
      const b = (i) => !!(gp.buttons[i] && gp.buttons[i].pressed);
      const [lx, ly] = dead(gp.axes[0] || 0, gp.axes[1] || 0, 0.2);
      const [rx, ry] = dead(gp.axes[2] || 0, gp.axes[3] || 0, 0.15);
      padMove.x += lx; padMove.y += -ly;
      if (b(14)) padMove.x -= 1;
      if (b(15)) padMove.x += 1;
      if (b(12)) padMove.y += 1;
      if (b(13)) padMove.y -= 1;
      if (lx < -0.5 || b(14)) pad.left = true;
      if (lx > 0.5 || b(15)) pad.right = true;
      if (ly < -0.5 || b(12)) pad.fwd = true;
      if (ly > 0.5 || b(13)) pad.back = true;
      if (b(0) || b(7)) pad.jump = true;
      if (b(0)) pad.confirm = true;
      if (b(1) || b(6)) pad.down = true;
      if (b(1)) pad.cancel = true;
      if (b(2)) pad.ability = true;
      if (b(3)) pad.switchFish = true;
      if (b(4)) pad.prevFish = true;
      if (b(5)) pad.nextFish = true;
      if (b(9)) pad.pause = true;
      lookAcc.x += rx * 2.6 * dt;
      lookAcc.y += ry * 1.8 * dt;
      for (const btn of gp.buttons) if (btn.pressed) active = true;
      if (lx || ly || rx || ry) active = true;
    }
    if (active) setDevice('pad');
  }

  addEventListener('gamepadconnected', (e) => { if (Input.onGamepad) Input.onGamepad(e.gamepad); });

  // ---------- Dokunmatik kontroller (sol: sanal çubuk, sağ: tuşlar ve kamera alanı) ----------
  function setupTouch() {
    if (matchMedia('(pointer: coarse)').matches) { device = 'touch'; setTouchMode(true); }
    addEventListener('touchstart', () => { setTouchMode(true); setDevice('touch'); Sound.unlock(); }, { passive: true });

    const stick = document.getElementById('stick');
    const base = document.getElementById('stick-base');
    const knob = document.getElementById('stick-knob');
    const R = 55;
    let sid = null, ox = 0, oy = 0;

    // Taban, parmağın ilk değdiği yere gelir; parmak uzaklaşınca taban da peşinden gelir.
    function placeBase() {
      const r = stick.getBoundingClientRect();
      base.style.left = (ox - r.left) + 'px';
      base.style.top = (oy - r.top) + 'px';
    }
    function follow(t) {
      let dx = t.clientX - ox, dy = t.clientY - oy;
      const d = Math.hypot(dx, dy);
      if (d > R) {
        ox += dx * (1 - R / d); oy += dy * (1 - R / d);
        dx = t.clientX - ox; dy = t.clientY - oy;
        placeBase();
      }
      touchMove.x = dx / R; touchMove.y = -dy / R;
      touch.left = dx < -R * 0.5; touch.right = dx > R * 0.5;
      touch.fwd = dy < -R * 0.5; touch.back = dy > R * 0.5;
      knob.style.transform = `translate(${dx}px, ${dy}px)`;
    }
    function release() {
      sid = null;
      touchMove.x = touchMove.y = 0;
      touch.left = touch.right = touch.fwd = touch.back = false;
      knob.style.transform = '';
      base.style.left = ''; base.style.top = '';
    }
    stick.addEventListener('touchstart', (e) => {
      e.preventDefault();
      if (sid !== null) return;
      const t = e.changedTouches[0];
      sid = t.identifier;
      ox = t.clientX; oy = t.clientY;
      placeBase();
      follow(t);
    }, { passive: false });
    stick.addEventListener('touchmove', (e) => {
      e.preventDefault();
      for (const t of e.changedTouches) if (t.identifier === sid) follow(t);
    }, { passive: false });
    const end = (e) => { for (const t of e.changedTouches) if (t.identifier === sid) release(); };
    stick.addEventListener('touchend', end);
    stick.addEventListener('touchcancel', end);

    // Sağ taraftaki boş alanda parmağı sürükleyince kamera döner.
    const lookEl = document.getElementById('look');
    let lid = null, lx = 0, ly = 0;
    lookEl.addEventListener('touchstart', (e) => {
      e.preventDefault();
      if (lid !== null) return;
      const t = e.changedTouches[0];
      lid = t.identifier; lx = t.clientX; ly = t.clientY;
    }, { passive: false });
    lookEl.addEventListener('touchmove', (e) => {
      e.preventDefault();
      for (const t of e.changedTouches) {
        if (t.identifier !== lid) continue;
        lookAcc.x += (t.clientX - lx) * 0.009;
        lookAcc.y += (t.clientY - ly) * 0.007;
        lx = t.clientX; ly = t.clientY;
      }
    }, { passive: false });
    const lend = (e) => { for (const t of e.changedTouches) if (t.identifier === lid) lid = null; };
    lookEl.addEventListener('touchend', lend);
    lookEl.addEventListener('touchcancel', lend);

    for (const btn of document.querySelectorAll('.tbtn[data-act]')) {
      const act = btn.dataset.act;
      const ids = new Set();
      btn.addEventListener('touchstart', (e) => {
        e.preventDefault();
        for (const t of e.changedTouches) ids.add(t.identifier);
        touch[act] = true; tapped[act] = true; btn.classList.add('on');
      }, { passive: false });
      const up = (e) => {
        e.preventDefault();
        for (const t of e.changedTouches) ids.delete(t.identifier);
        if (ids.size === 0) { touch[act] = false; btn.classList.remove('on'); }
      };
      btn.addEventListener('touchend', up, { passive: false });
      btn.addEventListener('touchcancel', up, { passive: false });
    }
  }

  // Ekrandaki bir düğmeye dokunarak eylem tetiklemek için (ör. duraklat düğmesi).
  function tap(action) { tapped[action] = true; }

  // Her karede bir kez çağrılır.
  function update(dt) {
    pollPad(dt);
    for (const a of ACTIONS) {
      const v = !!(kb[a] || tapped[a] || pad[a] || touch[a]);
      tapped[a] = false;
      pressed[a] = v && !prev[a];
      released[a] = !v && prev[a];
      held[a] = v;
      prev[a] = v;
    }
    let mx = (kb.right ? 1 : 0) - (kb.left ? 1 : 0) + padMove.x + touchMove.x;
    let my = (kb.fwd ? 1 : 0) - (kb.back ? 1 : 0) + padMove.y + touchMove.y;
    const m = Math.hypot(mx, my);
    if (m > 1) { mx /= m; my /= m; }
    move.x = mx; move.y = my;
    look.x = lookAcc.x; look.y = lookAcc.y;
    lookAcc.x = lookAcc.y = 0;
    Input.zoom = zoom; zoom = 0;
  }

  return {
    held, pressed, released, move, look, zoom: 0,
    update, tap, setupMouse, setupTouch,
    onGamepad: null, onDevice: null,
    get device() { return device; },
    get touchMode() { return touchMode; },
    // Kol ya da ok tuşlarıyla oynanıyor: kamera balığın arkasına sıkıca geçsin (fare kullanan W A S D'cide değil).
    get autoCamera() { return device === 'pad' || (device === 'kb' && arrowKeys); },
  };
})();
