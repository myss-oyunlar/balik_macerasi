'use strict';

// Oyunun dili: Türkçe ya da İngilizce. Oyuncunun seçtiği dil kayıtta (Save.data.lang) durur.
// Hiç seçilmemişse tarayıcının ve işletim sisteminin dil/bölge ayarlarına bakılır: birinde Türkçe ya da
// Türkiye geçiyorsa Türkçe, yoksa İngilizce.
// Metinler kodun içinde iki dilde yazılır: L('Türkçe metin', 'English text').
const Lang = (() => {
  // Tarayıcının erişebildiği ayarlar: dil listesi (tarayıcı ayarı), biçim yerel ayarı (çoğu tarayıcıda
  // işletim sisteminin bölge ayarı) ve saat dilimi.
  function settings() {
    const tags = [];
    try { tags.push(...(navigator.languages || []), navigator.language, navigator.userLanguage, navigator.systemLanguage); } catch (e) { /* yok */ }
    let zone = '';
    try {
      const o = Intl.DateTimeFormat().resolvedOptions();
      tags.push(o.locale, Intl.NumberFormat().resolvedOptions().locale);
      zone = o.timeZone || '';
    } catch (e) { /* yok */ }
    return { tags: tags.filter(Boolean), zone };
  }
  // 'tr', 'tr-TR', 'en-TR' gibi etiketler ya da İstanbul saat dilimi Türkçe sayılır.
  function detect() {
    const { tags, zone } = settings();
    if (tags.some((t) => /^tr(?:[-_]|$)|[-_]tr(?:[-_]|$)/i.test(t))) return 'tr';
    if (/Istanbul/.test(zone)) return 'tr';
    return 'en';
  }

  const saved = Save.data.lang;
  const current = saved === 'tr' || saved === 'en' ? saved : detect();

  // Dili kaydeder ve oyunu o dilde yeniden açar (bölüm adları gibi baştan kurulan yazılar da değişsin).
  function set(lang) {
    Save.data.lang = lang;
    Save.write();
    location.reload();
  }

  const pick = (tr, en) => (current === 'tr' ? tr : en);

  // sayfanın kendi yazıları
  document.documentElement.lang = current;
  document.title = pick('Balık Memo ve Arkadaşları', 'Memo the Fish and Friends');
  const text = (id, s) => { const el = document.getElementById(id); if (el) el.textContent = s; };
  text('skip', pick('Geç ▶', 'Skip ▶'));
  text('rotate-text', pick('Telefonu yan çevir', 'Turn your phone sideways'));
  text('loading', pick('Yükleniyor…', 'Loading…'));
  const hp = document.getElementById('hud-pause');
  if (hp) hp.setAttribute('aria-label', pick('Duraklat', 'Pause'));

  return { current, set, pick, detect, settings };
})();
const L = Lang.pick;
