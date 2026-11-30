'use strict';

// Oyunun kaydı tarayıcının localStorage'ında durur. Erişilemezse (gizli pencere vb.) oyun kayıtsız çalışır.
// Bölümler sabit adlarla tutulur: hikâye bölümleri 's1'…'s10', macera bölümleri dünyanın harfiyle
// ('h1'…'h9' ev, 'g1'…'g9' bahçe, 'r1'…'r9' çatı, 'k1'…'k9' mutfak, 'p1'…'p9' parti, 'c1'…'c9' kanalizasyon,
// 'n1'…'n9' nehir, 'd1'…'d9' deniz kıyısı)
// ve film bölümü 's11'.
const Save = (() => {
  const KEY = 'balikMemo.kayit.v1';
  const fresh = () => ({ v: 2, seenIntro: false, muted: false, levels: {} });
  let data = fresh();

  try {
    const raw = localStorage.getItem(KEY);
    if (raw) {
      const old = JSON.parse(raw);
      data = Object.assign(fresh(), old);
      // ilk sürümde bölümler numarayla (1…10) tutuluyordu: hikâye bölümlerine çevir
      if (!old.v) {
        const levels = {};
        for (const k of Object.keys(old.levels || {})) levels[/^\d+$/.test(k) ? 's' + k : k] = old.levels[k];
        data.levels = levels;
        data.v = 2;
        delete data.unlocked;
      }
    }
  } catch (e) { /* kayıt okunamadı: yeni oyun */ }

  function write() {
    try { localStorage.setItem(KEY, JSON.stringify(data)); } catch (e) { /* yazılamadı: sorun değil */ }
  }

  const keyOf = (id) => (typeof id === 'number' ? 's' + id : id);

  // Bir bölümün en iyi sonucu: toplanan yem sayısı ve bulunan incilerin numaraları.
  function levelResult(id) {
    return data.levels[keyOf(id)] || { done: false, food: 0, pearls: [] };
  }

  function finishLevel(id, food, pearls) {
    const k = keyOf(id);
    const old = levelResult(k);
    data.levels[k] = {
      done: true,
      food: Math.max(old.food, food),
      pearls: [...new Set([...old.pearls, ...pearls])],
    };
    write();
  }

  function reset() {
    const muted = data.muted;
    data = fresh();
    data.muted = muted;
    write();
  }

  return {
    get data() { return data; },
    get hasProgress() { return data.seenIntro || Object.keys(data.levels).length > 0; },
    write, levelResult, finishLevel, reset,
  };
})();
