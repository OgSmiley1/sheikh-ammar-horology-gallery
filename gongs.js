'use strict';
// What a minute repeater strikes, how it is said in words, and the two gongs it is struck on.
// Shared by the hour (collection page) and the minute repeater in your hands (/sheikh-ammar-horology-gallery/vitrine/).
// No sound file, and nothing here sounds by itself: the pages call it, and only after a visitor's press.
window.museumGongs = (() => {
  const say = (ar, en) => state.ar ? ar : en;
  // Arabic counts one, two, a few and many differently
  const counted = (n, [one, two, few, many], [single, plural]) => say(n === 1 ? one : n === 2 ? two : `${indic(n)} ${n <= 10 ? few : many}`, `${n} ${n === 1 ? single : plural}`);
  const hoursOf = n => counted(n, ['ساعةٌ واحدة', 'ساعتان', 'ساعات', 'ساعة'], ['hour', 'hours']);
  const quartersOf = n => say(['', 'ربعٌ واحد', 'ربعان', 'ثلاثة أرباع'][n], ['', '1 quarter', '2 quarters', '3 quarters'][n]);
  const minutesOf = n => counted(n, ['دقيقةٌ واحدة', 'دقيقتان', 'دقائق', 'دقيقة'], ['minute', 'minutes']);
  const reading = ({ h = 0, q = 0, m = 0 }) => [h && hoursOf(h), q && quartersOf(q), m && minutesOf(m)].filter(Boolean).join(' · ');

  // ————— what a repeater strikes: hours low, quarters high-low, then the minutes high —————
  function strikes(h, m) {
    const out = [], hours = h % 12 || 12, q = Math.floor(m / 15), rest = m % 15;
    let at = .15;
    for (let i = 1; i <= hours; i++, at += .74) out.push({ at, gong: 'lo', h: i });
    if (q) at += .3;
    for (let i = 1; i <= q; i++, at += .98) out.push({ at, gong: 'hi', q: i }, { at: at + .34, gong: 'lo' });
    if (rest) at += .3;
    for (let i = 1; i <= rest; i++, at += .6) out.push({ at, gong: 'hi', m: i });
    return out;
  }

  // ————— two steel gongs —————
  // A coiled gong rings at stretched ratios, not a harmonic series; two strings a hair apart
  // give it the slow shimmer a real repeater has. A short room follows.
  const PARTIALS = [[1, .5, 2.6], [1.0035, .34, 2.2], [2.757, .3, 1.1], [5.41, .13, .5], [8.94, .05, .22]];
  const PITCH = { lo: 659.3, hi: 880 };
  function room(ctx) {
    const master = ctx.createGain(), dry = ctx.createGain(), wet = ctx.createGain(), hall = ctx.createConvolver(), soft = ctx.createDynamicsCompressor();
    const n = Math.floor(ctx.sampleRate * 1.7), ir = ctx.createBuffer(2, n, ctx.sampleRate);
    for (let c = 0; c < 2; c++) { const d = ir.getChannelData(c); for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / n) ** 3.2; }
    hall.buffer = ir; dry.gain.value = .8; wet.gain.value = .05;
    master.connect(dry).connect(soft); master.connect(hall).connect(wet).connect(soft); soft.connect(ctx.destination);
    return master;
  }
  function gong(ctx, to, which, at, level = .5) {
    const f = PITCH[which];
    for (const [ratio, gain, decay] of PARTIALS) {
      const o = ctx.createOscillator(), g = ctx.createGain();
      o.frequency.value = f * ratio;
      g.gain.setValueAtTime(0, at); g.gain.linearRampToValueAtTime(gain * level, at + .003); g.gain.exponentialRampToValueAtTime(.0001, at + decay);
      o.connect(g).connect(to); o.start(at); o.stop(at + decay + .05);
    }
    // the hammer itself: a few milliseconds of steel on steel
    const n = Math.floor(ctx.sampleRate * .012), b = ctx.createBuffer(1, n, ctx.sampleRate), d = b.getChannelData(0), s = ctx.createBufferSource(), hp = ctx.createBiquadFilter(), g = ctx.createGain();
    for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / n) ** 2;
    hp.type = 'highpass'; hp.frequency.value = 3200; g.gain.value = level * .22; s.buffer = b;
    s.connect(hp).connect(g).connect(to); s.start(at);
  }
  // the sound itself, opened by a press; on an iPhone it is then heard with the ringer off
  let ac = null;
  function open() {
    const C = window.AudioContext || window.webkitAudioContext;
    if (!ac && C) { try { if (navigator.audioSession) navigator.audioSession.type = 'playback'; } catch {} ac = new C(); }
    ac?.resume?.();
    return ac;
  }
  // every blow of a list, on one strip of sound that can be silenced; false where there is no sound to be had
  function ring(list, level = 1) {
    if (!open()) return false;
    const out = room(ac), t0 = ac.currentTime + .06;
    for (const s of list) gong(ac, out, s.gong, t0 + s.at, (s.gong === 'lo' ? .5 : .42) * level);
    return () => out.gain.setTargetAtTime(0, ac.currentTime, .05);
  }
  return { strikes, reading, ring, awake: () => !!ac && ac.state === 'running' };
})();
