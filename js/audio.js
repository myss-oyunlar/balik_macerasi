'use strict';

// Bütün sesler ve müzik kodla üretilir; ses dosyası yok.
// Tarayıcılar sesi ancak ilk dokunuş/tuştan sonra açtığı için Sound.unlock() girişlerden çağrılır.
const Sound = (() => {
  let ctx = null, master, sfxBus, musicBus, noiseBuf;
  let muted = Save.data.muted;
  let mood = null, nextStep = 0, step = 0, timer = null;

  function unlock() {
    if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return; }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    ctx = new AC();
    master = ctx.createGain();
    master.gain.value = muted ? 0 : 0.9;
    master.connect(ctx.destination);
    sfxBus = ctx.createGain(); sfxBus.gain.value = 0.8; sfxBus.connect(master);
    musicBus = ctx.createGain(); musicBus.gain.value = 0.32; musicBus.connect(master);
    noiseBuf = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
    const d = noiseBuf.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    if (mood) startMusic(mood, true);
  }

  function setMuted(m) {
    muted = m;
    Save.data.muted = m; Save.write();
    if (master) master.gain.setTargetAtTime(m ? 0 : 0.9, ctx.currentTime, 0.05);
  }

  // ---------- küçük yapı taşları ----------
  function tone(freq, t, dur, { type = 'sine', vol = 0.3, slide = 0, attack = 0.005, bus = sfxBus, filter = 0 } = {}) {
    const o = ctx.createOscillator();
    const g = ctx.createGain();
    o.type = type;
    o.frequency.setValueAtTime(freq, t);
    if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(20, freq * slide), t + dur);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(vol, t + attack);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    let out = g;
    o.connect(g);
    if (filter) {
      const f = ctx.createBiquadFilter();
      f.type = 'lowpass'; f.frequency.value = filter;
      g.connect(f); out = f;
    }
    out.connect(bus);
    o.start(t); o.stop(t + dur + 0.05);
  }

  function noise(t, dur, { vol = 0.3, type = 'lowpass', from = 2000, to = 300, q = 1 } = {}) {
    const s = ctx.createBufferSource();
    s.buffer = noiseBuf;
    const f = ctx.createBiquadFilter();
    f.type = type; f.Q.value = q;
    f.frequency.setValueAtTime(from, t);
    f.frequency.exponentialRampToValueAtTime(Math.max(30, to), t + dur);
    const g = ctx.createGain();
    g.gain.setValueAtTime(vol, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    s.connect(f); f.connect(g); g.connect(sfxBus);
    s.start(t, Math.random() * 0.5); s.stop(t + dur + 0.05);
  }

  const SFX = {
    bubble(t) { tone(380 + Math.random() * 200, t, 0.09, { slide: 3, vol: 0.18 }); },
    splash(t) {
      noise(t, 0.45, { vol: 0.5, from: 3000, to: 250 });
      for (let i = 0; i < 4; i++) tone(300 + Math.random() * 500, t + 0.05 + i * 0.05, 0.08, { slide: 2.5, vol: 0.1 });
    },
    leap(t) { noise(t, 0.3, { vol: 0.25, type: 'bandpass', from: 500, to: 2500, q: 3 }); tone(300, t, 0.2, { slide: 2.2, vol: 0.08, type: 'triangle' }); },
    pickup(t) { tone(988, t, 0.12, { type: 'triangle', vol: 0.22 }); tone(1480, t + 0.07, 0.18, { type: 'triangle', vol: 0.2 }); },
    pearl(t) { [1047, 1319, 1568, 2093].forEach((f, i) => tone(f, t + i * 0.07, 0.4, { type: 'sine', vol: 0.2 })); },
    flop(t) { tone(160, t, 0.12, { slide: 0.5, vol: 0.35 }); noise(t, 0.06, { vol: 0.15, from: 1500, to: 400 }); },
    bump(t) { tone(110, t, 0.25, { slide: 0.6, vol: 0.4, type: 'triangle' }); noise(t, 0.15, { vol: 0.25, from: 900, to: 100 }); },
    dash(t) { noise(t, 0.25, { vol: 0.2, type: 'bandpass', from: 2500, to: 600, q: 2 }); },
    switchFish(t) { tone(523, t, 0.12, { type: 'triangle', vol: 0.18 }); tone(784, t + 0.08, 0.2, { type: 'triangle', vol: 0.18 }); },
    ui(t) { tone(660, t, 0.07, { type: 'triangle', vol: 0.15 }); },
    dry(t) { tone(520, t, 0.08, { type: 'square', vol: 0.06, filter: 1500 }); },
    meow(t) {
      const o = ctx.createOscillator(), g = ctx.createGain(), f = ctx.createBiquadFilter();
      o.type = 'sawtooth';
      o.frequency.setValueAtTime(450, t);
      o.frequency.linearRampToValueAtTime(780, t + 0.18);
      o.frequency.linearRampToValueAtTime(380, t + 0.6);
      f.type = 'bandpass'; f.Q.value = 4;
      f.frequency.setValueAtTime(900, t);
      f.frequency.linearRampToValueAtTime(1800, t + 0.2);
      f.frequency.linearRampToValueAtTime(800, t + 0.6);
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(0.35, t + 0.05);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 0.65);
      o.connect(f); f.connect(g); g.connect(sfxBus);
      o.start(t); o.stop(t + 0.7);
    },
    win(t) { [523, 659, 784, 1047, 784, 1047].forEach((f, i) => tone(f, t + i * 0.11, 0.35, { type: 'triangle', vol: 0.22 })); },
    puff(t) { tone(220, t, 0.35, { slide: 2.6, vol: 0.25, type: 'triangle' }); noise(t, 0.3, { vol: 0.12, type: 'bandpass', from: 400, to: 1500, q: 2 }); },
    deflate(t) { tone(500, t, 0.4, { slide: 0.35, vol: 0.18, type: 'sawtooth', filter: 900 }); },
    boing(t) { tone(180, t, 0.3, { slide: 2.2, vol: 0.3, type: 'sine' }); tone(360, t + 0.02, 0.2, { slide: 1.6, vol: 0.08, type: 'triangle' }); },
    rescue(t) { [523, 659, 784, 1047, 1319].forEach((f, i) => tone(f, t + i * 0.09, 0.5, { type: 'triangle', vol: 0.2 })); },
    gate(t) { noise(t, 0.6, { vol: 0.25, from: 300, to: 120 }); tone(90, t, 0.6, { vol: 0.25, type: 'triangle', slide: 0.8 }); },
    click(t) { tone(1200, t, 0.04, { type: 'square', vol: 0.08, filter: 3000 }); tone(600, t + 0.05, 0.05, { type: 'square', vol: 0.06, filter: 2000 }); },
    tap(t) { noise(t, 0.9, { vol: 0.2, type: 'bandpass', from: 1800, to: 1200, q: 0.8 }); },
    caw(t) {
      for (let i = 0; i < 2; i++) {
        const o = ctx.createOscillator(), g = ctx.createGain(), f = ctx.createBiquadFilter();
        const s = t + i * 0.28;
        o.type = 'sawtooth'; o.frequency.setValueAtTime(420, s); o.frequency.linearRampToValueAtTime(300, s + 0.2);
        f.type = 'bandpass'; f.frequency.value = 1300; f.Q.value = 3;
        g.gain.setValueAtTime(0.0001, s); g.gain.exponentialRampToValueAtTime(0.35, s + 0.02); g.gain.exponentialRampToValueAtTime(0.0001, s + 0.22);
        o.connect(f); f.connect(g); g.connect(sfxBus); o.start(s); o.stop(s + 0.25);
      }
    },
    // köpek havlaması: iki kısa, boğuk "hav"
    woof(t) {
      for (let i = 0; i < 2; i++) {
        const s = t + i * 0.3;
        tone(260, s, 0.14, { type: 'sawtooth', vol: 0.3, slide: 0.55, filter: 900 });
        noise(s, 0.12, { vol: 0.15, type: 'bandpass', from: 700, to: 400, q: 1.2 });
      }
    },
    gulp(t) { for (let i = 0; i < 3; i++) tone(140, t + i * 0.32, 0.18, { slide: 0.6, vol: 0.35, type: 'sine' }); },
    flush(t) { noise(t, 2.2, { vol: 0.45, from: 2500, to: 200, q: 0.7 }); },
    whoosh(t) { noise(t, 0.6, { vol: 0.3, type: 'bandpass', from: 300, to: 1800, q: 1.5 }); },
    // havai fişek: uzaktan boğuk bir patlama ve çıtırtı
    pop(t) {
      noise(t, 0.35, { vol: 0.16, from: 1200, to: 150 });
      for (let i = 0; i < 5; i++) noise(t + 0.15 + i * 0.07, 0.04, { vol: 0.05, type: 'bandpass', from: 4000, to: 3000, q: 1 });
    },
  };

  function play(name) {
    if (!ctx || muted) return;
    const f = SFX[name];
    if (f) f(ctx.currentTime + 0.005);
  }

  // ---------- müzik ----------
  // Her ruh hâli: tempo, akorlar (MIDI notaları) ve melodide kullanılacak notalar.
  const MOODS = {
    reef: { bpm: 84, chords: [[53, 57, 60, 64], [57, 60, 64, 67], [50, 57, 60, 65], [55, 59, 62, 67]], scale: [72, 74, 76, 79, 81, 84], density: 0.45, bass: false },
    home: { bpm: 100, chords: [[48, 55, 60, 64], [45, 52, 57, 60], [41, 48, 57, 60], [43, 50, 55, 59]], scale: [72, 74, 76, 79, 81], density: 0.55, bass: true },
    pipe: { bpm: 132, chords: [[45, 52, 57, 60], [41, 48, 53, 57], [48, 55, 60, 64], [43, 50, 55, 62]], scale: [69, 72, 74, 76, 79, 81], density: 0.75, bass: true },
    garden: { bpm: 108, chords: [[48, 52, 55, 60], [53, 57, 60, 64], [50, 53, 57, 62], [55, 59, 62, 65]], scale: [72, 74, 76, 79, 81, 84], density: 0.6, bass: true },
    roof: { bpm: 92, chords: [[45, 52, 55, 60], [41, 48, 52, 57], [43, 50, 55, 59], [40, 47, 52, 55]], scale: [69, 72, 74, 76, 79], density: 0.45, bass: true },
    kitchen: { bpm: 120, chords: [[50, 57, 60, 65], [55, 59, 62, 67], [48, 55, 60, 64], [45, 52, 57, 60]], scale: [74, 76, 77, 79, 81], density: 0.65, bass: true },
    party: { bpm: 126, chords: [[48, 52, 55, 60], [45, 48, 52, 57], [41, 45, 48, 53], [43, 47, 50, 55]], scale: [72, 76, 79, 84, 88], density: 0.8, bass: true },
    sewer: { bpm: 88, chords: [[40, 47, 52, 55], [41, 48, 52, 56], [38, 45, 50, 53], [40, 46, 52, 55]], scale: [64, 67, 68, 71], density: 0.35, bass: true },
    river: { bpm: 116, chords: [[50, 54, 57, 62], [55, 59, 62, 66], [52, 55, 59, 64], [57, 61, 64, 69]], scale: [74, 76, 78, 81, 83, 86], density: 0.7, bass: true },
    sea: { bpm: 100, chords: [[48, 55, 60, 64], [45, 52, 57, 62], [50, 57, 60, 65], [43, 50, 55, 62]], scale: [72, 74, 76, 79, 81, 84], density: 0.55, bass: true },
    ending: { bpm: 78, chords: [[48, 52, 55, 60], [53, 57, 60, 65], [45, 48, 52, 57], [43, 47, 50, 55]], scale: [72, 74, 76, 79, 81, 84], density: 0.5, bass: false },
    sad: { bpm: 70, chords: [[45, 52, 57, 60], [41, 48, 53, 57], [43, 50, 55, 59], [40, 47, 52, 56]], scale: [69, 71, 72, 76], density: 0.3, bass: false },
  };
  const hz = (m) => 440 * Math.pow(2, (m - 69) / 12);

  function startMusic(name, force) {
    if (!MOODS[name]) name = 'reef';
    if (mood === name && !force) return;
    mood = name;
    if (!ctx) return;
    step = 0;
    nextStep = ctx.currentTime + 0.1;
    if (!timer) timer = setInterval(schedule, 50);
  }

  function stopMusic() { mood = null; }

  function schedule() {
    if (!ctx || !mood) return;
    const m = MOODS[mood];
    const stepDur = 60 / m.bpm / 4;
    while (nextStep < ctx.currentTime + 0.2) {
      const bar = Math.floor(step / 16) % m.chords.length;
      const s = step % 16;
      const chord = m.chords[bar];
      const t = nextStep;
      if (s === 0) for (const n of chord) tone(hz(n), t, stepDur * 16, { type: 'triangle', vol: 0.05, attack: 0.4, bus: musicBus, filter: 1100 });
      if (m.bass && s % 4 === 0) tone(hz(chord[0] - 12), t, stepDur * 3, { type: 'sine', vol: 0.22, bus: musicBus });
      // tahta marimba gibi melodi
      if (s % 2 === 0 && Math.random() < m.density) {
        const n = m.scale[(Math.random() * m.scale.length) | 0];
        tone(hz(n), t, 0.35, { type: 'sine', vol: 0.1, bus: musicBus });
        tone(hz(n) * 4, t, 0.08, { type: 'sine', vol: 0.02, bus: musicBus });
      }
      nextStep += stepDur;
      step++;
    }
  }

  return {
    unlock, play, startMusic, stopMusic, setMuted,
    get muted() { return muted; },
  };
})();
