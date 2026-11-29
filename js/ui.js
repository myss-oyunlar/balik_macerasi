'use strict';

// Ekrandaki HTML parçaları: menüler, hikâye yazıları, ipuçları, sayaçlar, bildirimler.
const UI = (() => {
  const $ = (id) => document.getElementById(id);
  const screen = $('screen');
  let menuButtons = [], sel = 0, menuOpts = null;
  let hintTpl = null, hintTimer = 0;
  let toastTimer = 0;

  function setState(st) {
    document.body.className = document.body.className.replace(/\bst-\S+/g, '').trim();
    document.body.classList.add('st-' + st);
    if (Input.touchMode) document.body.classList.add('touch');
  }

  // ---------- tuş adları: oyuncunun o an kullandığı girişe göre ----------
  const KEYS = {
    kb: {
      move: '<kbd>W A S D</kbd>', jump: '<kbd>Boşluk</kbd>', down: '<kbd>Shift</kbd>', ability: '<kbd>E</kbd>',
      switch: '<kbd>Q</kbd>', look: 'fareyi sürükleyerek', pause: '<kbd>Esc</kbd>',
    },
    pad: {
      move: 'sol çubukla', jump: '<kbd>✕</kbd>', down: '<kbd>○</kbd>', ability: '<kbd>□</kbd>',
      switch: '<kbd>△</kbd>', look: 'sağ çubukla', pause: '<kbd>Options</kbd>',
    },
    touch: {
      move: 'soldaki çubukla', jump: '<kbd>⤒</kbd>', down: '<kbd>⤓</kbd>', ability: '<kbd>★</kbd>',
      switch: '<kbd>⇄</kbd>', look: 'sağ tarafta parmağını kaydırarak', pause: '<kbd>❚❚</kbd>',
    },
  };
  function fill(tpl) {
    const k = KEYS[Input.device] || KEYS.kb;
    const s = tpl.replace(/\{(\w+)\}/g, (m, n) => k[n] || m);
    return s.charAt(0).toLocaleUpperCase('tr') + s.slice(1);
  }

  function controlsHTML() {
    const k = (s) => `<span class="k">${s}</span>`;
    const ps = (c, s) => `<span class="ps ${c}">${s}</span>`;
    return `
      <div class="c-kb"><h3>⌨️ Klavye + Fare</h3><table>
        <tr><td>Yüz</td><td>${k('W')}${k('A')}${k('S')}${k('D')} / oklar</td></tr>
        <tr><td>Yukarı, zıpla</td><td>${k('Boşluk')}</td></tr>
        <tr><td>Aşağı dal</td><td>${k('Shift')} / ${k('C')}</td></tr>
        <tr><td>Yetenek</td><td>${k('E')}</td></tr>
        <tr><td>Balık değiştir</td><td>${k('Q')} / ${k('1')}–${k('4')}</td></tr>
        <tr><td>Kamera</td><td>fareyle sürükle, tekerlekle yaklaş</td></tr>
        <tr><td>Duraklat</td><td>${k('Esc')} &nbsp; Ses: ${k('M')}</td></tr>
      </table></div>
      <div class="c-touch"><h3>📱 Dokunmatik</h3><table>
        <tr><td>Yüz</td><td>soldaki çubuk</td></tr>
        <tr><td>Yukarı, zıpla</td><td>${k('⤒')}</td></tr>
        <tr><td>Aşağı dal</td><td>${k('⤓')}</td></tr>
        <tr><td>Yetenek</td><td>${k('★')}</td></tr>
        <tr><td>Balık değiştir</td><td>${k('⇄')} ya da üstteki resimler</td></tr>
        <tr><td>Kamera</td><td>sağ tarafta parmağını kaydır</td></tr>
        <tr><td>Duraklat</td><td>${k('❚❚')}</td></tr>
      </table></div>
      <div class="c-pad"><h3>🎮 PlayStation kolu</h3><table>
        <tr><td>Yüz</td><td>sol çubuk / yön tuşları</td></tr>
        <tr><td>Yukarı, zıpla</td><td>${ps('x', '✕')} / R2</td></tr>
        <tr><td>Aşağı dal</td><td>${ps('o', '○')} / L2</td></tr>
        <tr><td>Yetenek</td><td>${ps('s', '□')}</td></tr>
        <tr><td>Balık değiştir</td><td>${ps('t', '△')} / L1 R1</td></tr>
        <tr><td>Kamera</td><td>sağ çubuk</td></tr>
        <tr><td>Duraklat</td><td>Options</td></tr>
      </table></div>`;
  }

  // ---------- menüler ----------
  // items: [{label, action, disabled}], opts: {onCancel}
  function bindMenu(container, items, opts = {}) {
    menuButtons = [];
    menuOpts = opts;
    for (const it of items) {
      const b = document.createElement('button');
      b.textContent = it.label;
      if (it.disabled) b.disabled = true;
      b.addEventListener('click', () => { if (!it.disabled) { Sound.unlock(); Sound.play('ui'); it.action(); } });
      b.addEventListener('pointerenter', () => { const i = menuButtons.indexOf(b); if (i >= 0 && !b.disabled) select(i); });
      container.appendChild(b);
      menuButtons.push(b);
    }
    sel = menuButtons.findIndex((b) => !b.disabled);
    select(sel);
  }
  function select(i) {
    sel = i;
    menuButtons.forEach((b, j) => b.classList.toggle('sel', j === sel));
    if (menuOpts && menuOpts.onSelect) menuOpts.onSelect(sel);
    // uzun listede seçili düğme ekranda kalsın (kolla/klavyeyle gezerken)
    if (menuButtons[sel]) menuButtons[sel].scrollIntoView({ block: 'nearest' });
  }
  function moveSel(d) {
    if (!menuButtons.length) return;
    let i = sel;
    for (let n = 0; n < menuButtons.length; n++) {
      i = (i + d + menuButtons.length) % menuButtons.length;
      if (!menuButtons[i].disabled) break;
    }
    select(i);
    Sound.play('ui');
  }

  function showScreen(html, { dim = false } = {}) {
    screen.innerHTML = html;
    screen.classList.add('on');
    screen.classList.toggle('dim', dim);
    screen.scrollTop = 0;
  }
  function hideScreen() {
    screen.classList.remove('on');
    screen.innerHTML = '';
    menuButtons = [];
    menuOpts = null;
  }

  function title(items) {
    showScreen(`
      <div class="title-wrap">
        <div>
          <div class="logo"><div class="l1">Balık Memo</div><div class="l2">ve Arkadaşları</div></div>
          <div class="menu" id="title-menu"></div>
        </div>
        <div class="controls" id="controls">${controlsHTML()}</div>
      </div>`);
    bindMenu($('title-menu'), items);
    markDevice();
  }

  function card(titleText, bodyHTML, items, opts = {}) {
    showScreen(`<div class="card"><h2>${titleText}</h2>${bodyHTML}<div class="menu" id="card-menu"></div></div>`, { dim: true });
    bindMenu($('card-menu'), items, opts);
  }

  // Bölüm haritası. worlds: [{name, levels: [{n, name, story, done, pearls, open, next, pick}]}]
  function levelMap(worlds, onBack) {
    const COLS = 5;
    let html = '<div class="card map"><h2>Bölümler</h2><div id="map-name" class="map-name"></div>';
    for (const w of worlds) {
      html += `<h3>${w.name}</h3><div class="map-grid">`;
      for (const l of w.levels) html += `<button class="lvl${l.done ? ' done' : ''}${l.next ? ' next' : ''}${l.story ? ' story' : ''}" ${l.open ? '' : 'disabled'} data-n="${l.n}">
        <span class="num">${l.open ? l.n : '🔒'}</span><span class="pearls">${l.done ? '◉'.repeat(l.pearls) + '○'.repeat(3 - l.pearls) : ''}</span></button>`;
      html += '</div>';
    }
    html += '<div class="menu" id="map-menu"></div></div>';
    showScreen(html, { dim: true });
    const all = worlds.flatMap((w) => w.levels);
    menuButtons = [];
    // yatay telefonda ızgara 10 sütun: yukarı/aşağı tuşu bir satır atlasın
    const grid = screen.querySelector('.map-grid');
    const cols = grid ? getComputedStyle(grid).gridTemplateColumns.split(' ').length : COLS;
    menuOpts = { onCancel: onBack, cols, onSelect: (i) => {
      const l = all[i];
      $('map-name').textContent = l ? `${l.n}. ${l.name}${l.story ? '  ★ hikâye' : ''}` : '';
    } };
    screen.querySelectorAll('.lvl').forEach((b, i) => {
      b.addEventListener('click', () => { if (!b.disabled) { Sound.unlock(); Sound.play('ui'); all[i].pick(); } });
      b.addEventListener('pointerenter', () => { if (!b.disabled) select(menuButtons.indexOf(b)); });
      menuButtons.push(b);
    });
    const back = document.createElement('button');
    back.textContent = '← Geri';
    back.addEventListener('click', () => { Sound.play('ui'); onBack(); });
    $('map-menu').appendChild(back);
    menuButtons.push(back);
    const start = all.findIndex((l) => l.next);
    select(start >= 0 ? start : 0);
  }

  function markDevice() {
    const c = $('controls');
    if (c) c.className = 'controls active-' + (Input.device === 'touch' ? 'touch' : Input.device);
  }

  // Menülerde klavye ve kol ile gezinme.
  function update(dt, skipMenu = false) {
    if (menuButtons.length && !skipMenu) {
      // ızgara menüde (bölüm haritası) yukarı/aşağı bir satır, sağ/sol bir bölüm
      const cols = (menuOpts && menuOpts.cols) || 1;
      if (Input.pressed.fwd) moveSel(-cols);
      if (Input.pressed.back) moveSel(cols);
      if (cols > 1 && Input.pressed.left) moveSel(-1);
      if (cols > 1 && Input.pressed.right) moveSel(1);
      if ((Input.pressed.confirm || Input.pressed.jump) && sel >= 0) menuButtons[sel].click();
      else if (Input.pressed.cancel && menuOpts && menuOpts.onCancel) { Sound.play('ui'); menuOpts.onCancel(); }
    }
    if (hintTimer > 0) { hintTimer -= dt; if (hintTimer <= 0) hint(null); }
    if (toastTimer > 0) { toastTimer -= dt; if (toastTimer <= 0) $('toast').classList.remove('on'); }
  }

  // ---------- hikâye yazısı ----------
  // wait: film bu yazıda bekliyor; köşede "dokun, devam et" işareti görünür.
  function caption(who, text, wait = false) {
    const c = $('caption');
    if (!text) { c.classList.remove('on'); return; }
    $('caption-who').textContent = who || '';
    $('caption-text').textContent = text;
    c.classList.toggle('wait', wait);
    c.classList.remove('on');
    void c.offsetWidth;
    c.classList.add('on');
  }

  // ---------- ipucu ----------
  function hint(tpl, seconds = 0) {
    hintTpl = tpl;
    const h = $('hint');
    if (!tpl) { h.classList.remove('on'); return; }
    h.innerHTML = fill(tpl);
    h.classList.add('on');
    hintTimer = seconds;
  }
  function refreshHint() { if (hintTpl) $('hint').innerHTML = fill(hintTpl); }

  function toast(text, seconds = 3) {
    const t = $('toast');
    t.textContent = text;
    t.classList.add('on');
    toastTimer = seconds;
  }

  function fade(on) { $('fade').classList.toggle('on', on); }

  // ---------- oyun bilgileri ----------
  function team(kinds, active, onPick) {
    const el = $('team');
    el.innerHTML = '';
    document.body.classList.toggle('team', kinds.length > 1);
    if (kinds.length < 2) return;
    kinds.forEach((k, i) => {
      const d = document.createElement('div');
      d.className = 'mate' + (k === active ? ' on' : '');
      d.style.backgroundImage = `url(${Fish.portraits[k]})`;
      d.title = Fish.KINDS[k].name;
      d.innerHTML = `<span class="key">${i + 1}</span>`;
      d.addEventListener('click', () => onPick(k));
      d.addEventListener('touchstart', (e) => { e.preventDefault(); onPick(k); }, { passive: false });
      el.appendChild(d);
    });
  }
  function counts(food, foodTotal, pearls) {
    $('cnt-yem').textContent = `${food}/${foodTotal}`;
    $('cnt-inci').textContent = `${pearls}/3`;
  }
  function dry(v, show) {
    const d = $('dry');
    d.classList.toggle('on', show);
    d.classList.toggle('warn', v > 0.6);
    $('dry-fill').style.width = `${Math.round((1 - v) * 100)}%`;
  }

  function loaded() { $('loading').classList.add('off'); }

  $('hud-pause').addEventListener('click', () => Input.tap('pause'));
  $('hud-pause').addEventListener('touchstart', (e) => { e.preventDefault(); Input.tap('pause'); }, { passive: false });
  // "Geç" bütün hikâyeyi atlar; yazıya dokunmak sadece bir sonraki yazıya geçirir
  $('skip').addEventListener('click', () => Input.tap('cancel'));
  $('skip').addEventListener('touchstart', (e) => { e.preventDefault(); Input.tap('cancel'); }, { passive: false });
  $('caption').addEventListener('click', () => Input.tap('confirm'));
  $('caption').addEventListener('touchstart', (e) => { e.preventDefault(); Input.tap('confirm'); }, { passive: false });

  return {
    setState, title, card, levelMap, hideScreen, update, caption, hint, refreshHint, toast, fade,
    team, counts, dry, markDevice, loaded, fill,
    get menuOpen() { return menuButtons.length > 0; },
  };
})();
