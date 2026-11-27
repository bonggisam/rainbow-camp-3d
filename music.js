// 계절 배경 음악 — 파일 없이 브라우저(Web Audio)에서 바로 만드는 잔잔한 곡.
// 봄: 밝은 장조 뜯는 소리 + 새소리 / 여름: 경쾌한 우쿨렐레풍 + 셰이커 + 매미 / 가을: 따뜻한 단조 기타풍 + 귀뚜라미 / 겨울: 오르골 + 바람
const SEASONS = {
  spring: { bpm: 92, root: 60, scale: [0, 2, 4, 7, 9], chords: [[0, 4, 7], [5, 9, 12], [-3, 0, 4], [7, 11, 14]], lead: "triangle", leadCut: 3200, leadDecay: .9, density: .62, pad: .05, amb: "birds" },
  summer: { bpm: 112, root: 62, scale: [0, 2, 4, 7, 9], chords: [[0, 4, 7], [7, 11, 14], [9, 12, 16], [5, 9, 12]], lead: "sawtooth", leadCut: 2400, leadDecay: .35, density: .75, pad: .03, shaker: true, amb: "cicada" },
  fall:   { bpm: 76, root: 57, scale: [0, 3, 5, 7, 10], chords: [[0, 3, 7], [-4, 0, 3], [-7, -3, 0], [-2, 2, 5]], lead: "sawtooth", leadCut: 1500, leadDecay: 1.1, density: .5, pad: .06, amb: "cricket" },
  winter: { bpm: 64, root: 72, scale: [0, 2, 4, 7, 9], chords: [[0, 4, 7], [-3, 0, 4], [-7, -3, 0], [-5, -1, 2]], lead: "sine", leadCut: 6000, leadDecay: 2.2, density: .45, pad: .07, bell: true, amb: "wind" },
};
const hz = m => 440 * 2 ** ((m - 69) / 12);

export function createMusic() {
  let ctx = null, master, bus, verb, season = "summer", playing = false, timer = null, nextT = 0, step = 0, ambNode = null, rnd = 1;
  const R = () => (rnd = (rnd * 16807) % 2147483647) / 2147483647;

  function init() {
    ctx = new (window.AudioContext || window.webkitAudioContext)();
    master = ctx.createGain(); master.gain.value = 0; master.connect(ctx.destination);
    bus = ctx.createGain(); bus.gain.value = .9; bus.connect(master);
    // 간단한 울림: 피드백 딜레이 두 갈래
    verb = ctx.createGain(); verb.gain.value = .35;
    for (const [t, fb] of [[.23, .38], [.37, .32]]) { const d = ctx.createDelay(1), f = ctx.createGain(), lp = ctx.createBiquadFilter(); d.delayTime.value = t; f.gain.value = fb; lp.type = "lowpass"; lp.frequency.value = 2200;
      verb.connect(d); d.connect(lp); lp.connect(f); f.connect(d); lp.connect(master); }
  }
  const out = (node, wet = .5) => { node.connect(bus); const w = ctx.createGain(); w.gain.value = wet; node.connect(w); w.connect(verb); };

  function note(m, t, dur, { type = "triangle", vol = .12, cut = 3000, attack = .005, decay = .8, wet = .5 } = {}) {
    const o = ctx.createOscillator(), g = ctx.createGain(), f = ctx.createBiquadFilter();
    o.type = type; o.frequency.value = hz(m); f.type = "lowpass"; f.frequency.setValueAtTime(cut, t); f.frequency.exponentialRampToValueAtTime(Math.max(300, cut * .35), t + decay);
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + attack); g.gain.exponentialRampToValueAtTime(.0008, t + Math.max(decay, dur));
    o.connect(f); f.connect(g); out(g, wet); o.start(t); o.stop(t + Math.max(decay, dur) + .05);
  }
  function bell(m, t, vol = .07) { note(m, t, 2, { type: "sine", vol, cut: 8000, decay: 2.4, wet: .7 }); note(m + 24, t, 1, { type: "sine", vol: vol * .25, cut: 8000, decay: .9, wet: .7 }); }
  function pad(ch, t, dur, vol) {
    ch.forEach(m => { const o = ctx.createOscillator(), g = ctx.createGain(), f = ctx.createBiquadFilter(); o.type = "triangle"; o.frequency.value = hz(m); o.detune.value = (R() - .5) * 10;
      f.type = "lowpass"; f.frequency.value = 900; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + dur * .35); g.gain.linearRampToValueAtTime(0, t + dur);
      o.connect(f); f.connect(g); out(g, .6); o.start(t); o.stop(t + dur + .05); });
  }
  let noiseBuf = null;
  const noise = () => { if (!noiseBuf) { noiseBuf = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate); const d = noiseBuf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; } const s = ctx.createBufferSource(); s.buffer = noiseBuf; return s; };
  function shaker(t, vol) { const s = noise(), f = ctx.createBiquadFilter(), g = ctx.createGain(); f.type = "highpass"; f.frequency.value = 6000; g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.0005, t + .08); s.connect(f); f.connect(g); out(g, .1); s.start(t); s.stop(t + .1); }
  function chirp(t) { // 새소리: 빠르게 오르내리는 짧은 휘파람 몇 번
    const n = 2 + Math.floor(R() * 3), base = 2600 + R() * 1400;
    for (let k = 0; k < n; k++) { const o = ctx.createOscillator(), g = ctx.createGain(), s = t + k * .11; o.type = "sine";
      o.frequency.setValueAtTime(base, s); o.frequency.exponentialRampToValueAtTime(base * (1.3 + R() * .4), s + .05); o.frequency.exponentialRampToValueAtTime(base * .9, s + .09);
      g.gain.setValueAtTime(0, s); g.gain.linearRampToValueAtTime(.025, s + .01); g.gain.exponentialRampToValueAtTime(.0005, s + .1); o.connect(g); out(g, .4); o.start(s); o.stop(s + .12); }
  }
  function cricket(t) { for (let k = 0; k < 3; k++) { const o = ctx.createOscillator(), g = ctx.createGain(), s = t + k * .07; o.type = "sine"; o.frequency.value = 4400;
    g.gain.setValueAtTime(0, s); g.gain.linearRampToValueAtTime(.012, s + .01); g.gain.linearRampToValueAtTime(0, s + .045); o.connect(g); out(g, .3); o.start(s); o.stop(s + .06); } }

  // 계속 깔리는 바탕 소리(매미·바람)
  function setAmbience() {
    if (ambNode) { const a = ambNode; a.g.gain.setTargetAtTime(0, ctx.currentTime, .4); setTimeout(() => { try { a.s.stop(); } catch (e) {} }, 2000); ambNode = null; }
    const S = SEASONS[season]; if (S.amb !== "cicada" && S.amb !== "wind") return;
    const s = noise(); s.loop = true; const f = ctx.createBiquadFilter(), g = ctx.createGain();
    if (S.amb === "cicada") { f.type = "bandpass"; f.frequency.value = 5200; f.Q.value = 6; const lfo = ctx.createOscillator(), lg = ctx.createGain(); lfo.frequency.value = 7; lg.gain.value = .006; lfo.connect(lg); lg.connect(g.gain); lfo.start(); g.gain.value = .012; }
    else { f.type = "lowpass"; f.frequency.value = 500; const lfo = ctx.createOscillator(), lg = ctx.createGain(); lfo.frequency.value = .08; lg.gain.value = 250; lfo.connect(lg); lg.connect(f.frequency); lfo.start(); g.gain.value = .05; }
    s.connect(f); f.connect(g); g.connect(master); s.start(); ambNode = { s, g };
  }

  // 16분음표 단위로 미리 예약한다
  let melodyIdx = 2;
  function schedule() {
    const S = SEASONS[season], sixteenth = 60 / S.bpm / 4;
    while (nextT < ctx.currentTime + .25) {
      const t = nextT, bar = Math.floor(step / 16) % S.chords.length, pos = step % 16, ch = S.chords[bar].map(c => c + S.root);
      if (pos === 0) { pad(ch.map(m => m - 12), t, sixteenth * 16, S.pad); note(ch[0] - 24, t, sixteenth * 8, { type: "sine", vol: .14, cut: 400, decay: sixteenth * 10, wet: .1 }); }
      if (pos === 8) note(ch[0] - 24 + (R() < .5 ? 7 : 0), t, sixteenth * 6, { type: "sine", vol: .1, cut: 400, decay: sixteenth * 7, wet: .1 });
      // 반주: 화음 뜯기(아르페지오)
      if (pos % 4 === 2 || (season === "summer" && pos % 2 === 0)) note(ch[(pos / 2) % 3 | 0], t, sixteenth * 2, { type: S.lead, vol: .035, cut: S.leadCut * .7, decay: S.leadDecay * .6 });
      // 선율: 음계 안에서 한두 칸씩 걷는다
      if (pos % 2 === 0 && R() < S.density * (pos % 4 === 0 ? 1 : .55)) {
        melodyIdx = Math.max(0, Math.min(9, melodyIdx + [-2, -1, -1, 0, 1, 1, 2][Math.floor(R() * 7)]));
        if (pos === 0) { const r = ((ch[0] - S.root) % 12 + 12) % 12, i = S.scale.indexOf(r); if (i >= 0) melodyIdx = Math.min(9, Math.floor(melodyIdx / 5) * 5 + i); }   // 마디 첫 박은 화음 뿌리음
        const m = S.root + S.scale[melodyIdx % 5] + 12 * Math.floor(melodyIdx / 5);
        if (S.bell) bell(m, t); else note(m, t, sixteenth * 2, { type: S.lead, vol: season === "summer" ? .05 : .07, cut: S.leadCut, decay: S.leadDecay });
      }
      if (S.shaker && pos % 2 === 0) shaker(t, pos % 4 === 2 ? .05 : .02);
      if (S.amb === "birds" && pos === 4 && R() < .35) chirp(t + R() * .5);
      if (S.amb === "cricket" && pos % 8 === 0 && R() < .6) cricket(t + R() * .2);
      nextT += sixteenth; step++;
    }
  }

  return {
    get playing() { return playing; },
    async start() {
      if (!ctx) init(); await ctx.resume(); if (playing) return; playing = true;
      nextT = ctx.currentTime + .1; step = 0; setAmbience(); schedule(); timer = setInterval(schedule, 90);
      master.gain.cancelScheduledValues(ctx.currentTime); master.gain.setTargetAtTime(.8, ctx.currentTime, .6);
    },
    stop() { if (!playing) return; playing = false; clearInterval(timer); master.gain.setTargetAtTime(0, ctx.currentTime, .3); if (ambNode) { const a = ambNode; ambNode = null; setTimeout(() => { try { a.s.stop(); } catch (e) {} }, 1500); } },
    setSeason(s) { if (!SEASONS[s] || s === season) return; season = s; rnd = 1 + Object.keys(SEASONS).indexOf(s) * 977; if (playing) { master.gain.setTargetAtTime(.25, ctx.currentTime, .2); master.gain.setTargetAtTime(.8, ctx.currentTime + .6, .6); step = 0; nextT = Math.max(nextT, ctx.currentTime + .3); setAmbience(); } },
  };
}
