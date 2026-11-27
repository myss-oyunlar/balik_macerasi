'use strict';

// Oyunun kaydı tarayıcının localStorage'ında durur. Erişilemezse (gizli pencere vb.) oyun kayıtsız çalışır.
const Save = (() => {
  const KEY = 'balikMemo.kayit.v1';
  const fresh = () => ({ unlocked: 1, seenIntro: false, muted: false, levels: {} });
  let data = fresh();

  try {
    const raw = localStorage.getItem(KEY);
    if (raw) data = Object.assign(fresh(), JSON.parse(raw));
  } catch (e) { /* kayıt okunamadı: yeni oyun */ }

  function write() {
    try { localStorage.setItem(KEY, JSON.stringify(data)); } catch (e) { /* yazılamadı: sorun değil */ }
  }

  // Bir bölümün en iyi sonucu: toplanan yem sayısı ve bulunan incilerin numaraları.
  function levelResult(id) {
    return data.levels[id] || { done: false, food: 0, pearls: [] };
  }

  function finishLevel(id, food, pearls) {
    const old = levelResult(id);
    data.levels[id] = {
      done: true,
      food: Math.max(old.food, food),
      pearls: [...new Set([...old.pearls, ...pearls])],
    };
    data.unlocked = Math.max(data.unlocked, id + 1);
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
    get hasProgress() { return data.seenIntro || data.unlocked > 1; },
    write, levelResult, finishLevel, reset,
  };
})();
