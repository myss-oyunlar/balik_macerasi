'use strict';

// 10. bölüm: Deniz. Dört arkadaş nehrin ağzından denize çıkar ve resifte evlerini, deniz şakayığını arar.
// Eve varınca kapanış hikâyesi oynar.
const Level10 = (() => {
  const rnd = Art.rnd;

  function create(ctx) {
    const st = new Stage(ctx, { id: 10, music: 'reef' });
    const scene = st.scene, W = st.world;
    const reef = Reef.build(scene);
    st.airFog = scene.fog;
    st.waterFog = scene.fog;
    const SURF = reef.surfaceY;
    // açık deniz: koca bir su hacmi
    W.addWaterBox(-70, -70, 70, 70, 0.4, SURF, { name: 'deniz' });
    W.addBox(-200, -5, -200, 200, 0.3, 200);
    // kum düz değil: balıklar ve kamera kumun üstünde kalır
    W.groundAt = Reef.sandHeight;
    st.cam.ground = Reef.sandHeight;
    for (const [x, z, r] of reef.rocks) W.addCyl(x, z, r * 0.95, 0, r * 0.75);
    W.addCyl(0, -1.5, 1.4, 0, 1.2);
    W.killY = -20;

    // nehrin denize döküldüğü yer: tatlı su akıntısı ve kabarcıklar
    const START = new V3(-30, 9, 34);
    const kinds = ['memo', 'pofi', 'kanat', 'zipir'];
    kinds.forEach((k, i) => st.addFish(k, START.clone().add(new V3((i % 2) * 2 - 1, (i > 1 ? -1.2 : 0), (i > 1 ? 1.6 : 0))), Math.PI * 0.8));
    const inflow = Art.bubbles([{ x: START.x, y: 6, z: START.z + 4, top: SURF, spread: 4 }], 80, 0.3);
    scene.add(inflow); st.updates.push(inflow.userData.update);

    // yemler eve giden yolu gösterir, inciler resifin köşelerinde; hepsi kumun en az 1 birim üstünde
    const above = (x, y, z) => [x, Math.max(y, Reef.sandHeight(x, z) + 1), z];
    for (let i = 0; i < 18; i++) {
      const t = i / 17;
      st.addFood(...above(START.x * (1 - t) + Math.sin(t * 6) * 4, 7 - t * 4, START.z * (1 - t) - 1.5 * t + Math.cos(t * 5) * 3));
    }
    for (let i = 0; i < 16; i++) st.addFood(...above(rnd(-25, 25), rnd(2, 9), rnd(-25, 20)));
    st.addPearl(0, ...above(-15, 1.2, -10));
    st.addPearl(1, ...above(13, 3.2, 2));
    st.addPearl(2, ...above(10, 9, -14));

    st.cam.bounds = [-68, 0.8, -68, 68, SURF - 0.4, 68];
    st.cam.dist = 6;

    st.addZone(() => st.time > 0.8, () => UI.hint(L('Deniz! Evimiz şu resifte bir yerde… Yemleri takip et, mor deniz şakayığını bul!',
      'The sea! Our home is somewhere on this reef… Follow the food and find the purple sea anemone!'), 9));
    st.addZone((p) => p.distanceTo(new V3(0, 1, -1.5)) < 3.2, () => startEnding());

    // ---------- kapanış ----------
    let end = null;
    function startEnding() {
      st.state = 'cutscene';
      end = { t: 0, line: 0 };
      UI.hint(null);
      Sound.startMusic('ending');
    }
    const lines = [
      [0.5, 'Memo', L('Sonunda evdeyiz!', 'Home at last!')],
      [4, 'Pofi', L('Hiç bu kadar uzun bir yolculuk yapmamıştım! Pufff!', 'I\'ve never been on such a long trip! Phew!')],
      [8, 'Kanat', L('Çatılardan süzüldüm, gördünüz mü?', 'I glided over the rooftops, did you see?')],
      [12, 'Zıpır', L('Ben de yürüdüm, kol çektim, kapı açtım!', 'And I walked, pulled levers and opened doors!')],
      [16, 'Memo', L('Bir daha hiç ayrılmayacağız. Hep birlikte!', 'We\'ll never be apart again. Always together!')],
      [20.5, '', '~ SON ~'],
    ];
    const cam = ctx.camera;
    st.updates.push((dt) => {
      if (!end) return;
      end.t += dt;
      const t = end.t;
      while (end.line < lines.length && t >= lines[end.line][0]) { const [, who, text] = lines[end.line++]; UI.caption(who, text); }
      st.team.forEach((o, i) => {
        const a = t * 0.7 + i * Math.PI / 2;
        const r = 2.6 + Math.sin(t + i) * 0.3;
        const target = new V3(Math.cos(a) * r, 2.2 + Math.sin(t * 1.5 + i) * 0.5, -1.5 + Math.sin(a) * r);
        o.pos.lerp(target, Math.min(1, dt * 2));
        o.yaw = -a;   // çemberde gidilen yön (−sin a, cos a): burun önde
        o.pitch = 0; o.roll = 0;
        o.state = 'swim';
        o.puffed = o.kind === 'pofi' && t > 4 && t < 7.5;
        o.sync(0);
      });
      cam.position.set(Math.sin(t * 0.15) * 9, 4.5 + Math.sin(t * 0.3), -1.5 + Math.cos(t * 0.15) * 9);
      cam.lookAt(0, 2, -1.5);
      if (t > 25 && t - dt <= 25) { UI.caption(null); st.finish(); }
    });

    st.updates.push((dt) => reef.update(dt));
    st.title = L('Deniz', 'The Sea');
    st.doneText = L('Memo, Pofi, Kanat ve Zıpır evlerine döndü… Ama hikâye burada bitmiyor!', 'Memo, Pofi, Kanat and Zıpır are back home… But the story doesn\'t end here!');
    return st;
  }

  return { create };
})();
