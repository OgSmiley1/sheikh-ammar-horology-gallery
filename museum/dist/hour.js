'use strict';
// The hour: a repeater that strikes Ajman's real time, the sun a visitor may move, and the
// rest at the end of the visit. Home page only; it speaks app.js's words and reads its clock.
// No sound file and no autoplay: the gongs are synthesised, and only after a press.
(() => {
  const stage = $('#hourStage'), button = $('#strike');
  if (!stage || !button) return;
  const pad = n => String(n).padStart(2, '0'), num = n => state.ar ? indic(n) : String(n);
  const say = (ar, en) => state.ar ? ar : en;
  // Arabic counts one, two, a few and many differently
  const counted = (n, [one, two, few, many], [single, plural]) => say(n === 1 ? one : n === 2 ? two : `${indic(n)} ${n <= 10 ? few : many}`, `${n} ${n === 1 ? single : plural}`);
  const hoursOf = n => counted(n, ['ساعةٌ واحدة', 'ساعتان', 'ساعات', 'ساعة'], ['hour', 'hours']);
  const quartersOf = n => say(['', 'ربعٌ واحد', 'ربعان', 'ثلاثة أرباع'][n], ['', '1 quarter', '2 quarters', '3 quarters'][n]);
  const minutesOf = n => counted(n, ['دقيقةٌ واحدة', 'دقيقتان', 'دقائق', 'دقيقة'], ['minute', 'minutes']);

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
  window.museumStrikes = strikes;

  // ————— two steel gongs —————
  // A coiled gong rings at stretched ratios, not a harmonic series; two strings a hair apart
  // give it the slow shimmer a real repeater has. A short room follows.
  const PARTIALS = [[1, .5, 2.6], [1.0035, .34, 2.2], [2.757, .3, 1.1], [5.41, .13, .5], [8.94, .05, .22]];
  const PITCH = { lo: 659.3, hi: 880 };
  let ac = null, out = null, ringing = null;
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
  window.museumGong = { room, gong };
  function wake() {
    if (!ac) {
      const C = window.AudioContext || window.webkitAudioContext;
      if (!C) return false;
      // on an iPhone this lets a sound the visitor asked for be heard with the ringer off
      try { if (navigator.audioSession) navigator.audioSession.type = 'playback'; } catch {}
      ac = new C();
    }
    ac.resume?.();
    out = room(ac);
    return true;
  }

  // ————— the dial —————
  const dialParts = (sel, on) => $$(`#hourStage ${sel}`).forEach(e => e.classList.toggle('lit', on));
  const hand = k => $$(`#hourStage [data-hand="${k}"]`), HANDS = { h: hand('h'), m: hand('m'), s: hand('s') };
  let beat = -1;
  function setHands() {
    const now = Date.now() + 144e5, sec = now / 1000 % 60, min = now / 6e4 % 60, hr = now / 36e5 % 12;
    // five beats a second, as a watch steps; once a second when motion is unwelcome
    const step = reduceMotion() ? 1 : 5, b = Math.floor(sec * step);
    if (b === beat) return;
    beat = b;
    const turn = (list, deg) => list.forEach(e => e.setAttribute('transform', `rotate(${deg.toFixed(2)} 320 320)`));
    turn(HANDS.s, b / step * 6); turn(HANDS.m, min * 6); turn(HANDS.h, hr * 30);
  }
  let near = false, frame = 0;
  const loop = () => { frame = 0; if (!near || document.hidden) return; setHands(); frame = requestAnimationFrame(loop); };
  const wakeDial = () => { if (!frame) loop(); };
  setHands();
  if ('IntersectionObserver' in window) new IntersectionObserver(([e]) => { near = e.isIntersecting; wakeDial(); }).observe(stage);
  document.addEventListener('visibilitychange', () => { if (document.hidden) stop(); else wakeDial(); });

  // ————— the strike —————
  const label = button.querySelector('span'), line = $('#strikeSay'), live = $('#strikeLive');
  function setButton(on) {
    button.setAttribute('aria-pressed', String(on));
    label.dataset.ar = on ? 'إيقاف الدقّات' : 'اسمع الوقت'; label.dataset.en = on ? 'Stop the strike' : 'Hear the time';
    label.textContent = say(label.dataset.ar, label.dataset.en);
  }
  function reading({ h = 0, q = 0, m = 0 }) { return [h && hoursOf(h), q && quartersOf(q), m && minutesOf(m)].filter(Boolean).join(' · '); }
  function hit(s, so) {
    if (s.h) { so.h = s.h; $(`#hourStage [data-h="${s.h}"]`).classList.add('lit'); }
    if (s.q) { so.q = s.q; $(`#hourStage [data-q="${s.q}"]`).classList.add('lit'); }
    if (s.m) { so.m = s.m; $(`#hourStage [data-m="${(so.q || 0) * 15 + s.m}"]`).classList.add('lit'); }
    line.textContent = reading(so);
    try { navigator.vibrate?.(s.gong === 'lo' ? 22 : 12); } catch {}
    if (reduceMotion()) return;
    // the gong shivers and the hammer falls; restarting an animation needs the class to leave first
    for (const el of [...$$(`#hourStage .${s.gong}`), $('#hourStage .hour-ring')]) { el.classList.remove('struck'); void el.getBoundingClientRect(); el.classList.add('struck'); }
  }
  function strike() {
    dialParts('.lit', false);
    const { h, m } = ajmanNow(), list = strikes(h, m), so = {}, sound = wake(), t0 = sound ? ac.currentTime + .06 : 0;
    if (sound) list.forEach(s => gong(ac, out, s.gong, t0 + s.at, s.gong === 'lo' ? .5 : .42));
    stage.classList.add('striking'); setButton(true); line.textContent = '';
    live.textContent = say('الساعة تدقّ الآن.', 'The watch is striking.');
    const timers = list.map(s => setTimeout(hit, s.at * 1000 + 60, s, so));
    timers.push(setTimeout(() => { live.textContent = reading(so); finish(); }, list.at(-1).at * 1000 + 900));
    ringing = { timers, so, out };
  }
  function finish() { ringing = null; stage.classList.remove('striking'); setButton(false); }
  function stop() {
    if (!ringing) return;
    ringing.timers.forEach(clearTimeout);
    if (ringing.out && ac) { ringing.out.gain.setTargetAtTime(0, ac.currentTime, .05); }
    live.textContent = ''; line.textContent = ''; dialParts('.lit', false);
    finish();
  }
  button.addEventListener('click', () => ringing ? stop() : strike());
  addEventListener('pagehide', stop);

  // ————— the sun over Ajman, and a hand on it —————
  const slider = $('#sunHour'), disc = $('#sunDisc'), back = $('#sunBack');
  const DAY = 864e5, GULF = 144e5, midnight = () => Math.floor((Date.now() + GULF) / DAY) * DAY - GULF;
  const minuteNow = () => Math.floor((Date.now() + GULF) % DAY / 6e4);
  const clock = min => { const v = `${pad(Math.floor(min / 60))}:${pad(min % 60)}`; return state.ar ? indic(v) : v; };
  const yOf = alt => 160 - alt * 1.7; // the horizon stands at mid-height; the June noon and midnight both clear the edges
  let drawn = 0, rise = 0, set = 0;
  function drawDay() {
    const m0 = midnight();
    if (drawn !== m0) {
      drawn = m0;
      let d = '', was = -90;
      for (let min = 0; min <= 1440; min++) {
        const { alt } = sunAt(m0 + min * 6e4);
        if (min % 15 === 0) d += `${d ? 'L' : 'M'}${(min / 1.44).toFixed(1)} ${yOf(alt).toFixed(1)}`;
        if (was < -.833 && alt >= -.833 && min) rise = min;
        if (was >= -.833 && alt < -.833) set = min;
        was = alt;
      }
      $('#sunPath').setAttribute('d', d);
    }
    $('#sunRise').textContent = clock(rise); $('#sunSet').textContent = clock(set);
  }
  function showSun(min) {
    const { alt } = sunAt(midnight() + min * 6e4), night = alt < -.833;
    disc.style.left = `${min / 14.4}%`; disc.style.top = `${yOf(alt) / 3.2}%`; disc.classList.toggle('down', night);
    const held = window.museumSunHeld, high = Math.round(alt);
    const where = night ? say('الشمس تحت الأفق', 'the sun is below the horizon') : high < 1 ? say('الشمس عند الأفق', 'the sun is on the horizon') : say(`الشمس على ارتفاع ${indic(high)}°`, `the sun stands ${high}° high`);
    $('#sunSay').textContent = `${held ? '' : say('الآن · ', 'Now · ')}${clock(min)} · ${where}`;
    slider.setAttribute('aria-valuetext', $('#sunSay').textContent);
  }
  function sunNow() {
    window.museumSunHeld = false; back.disabled = true;
    const min = minuteNow(); slider.value = min; settle(); showSun(min);
  }
  // while the finger moves, only this wall is relit, once a frame; the rest of the page follows when it lifts
  const wall = $('#today'), LIGHT_VARS = ['--sx', '--sy', '--warm', '--day', '--az'];
  let asked = 0;
  const settle = ms => { cancelAnimationFrame(asked); asked = 0; setLight(ms); LIGHT_VARS.forEach(k => wall.style.removeProperty(k)); };
  slider.addEventListener('input', () => {
    window.museumSunHeld = true; back.disabled = false;
    if (!asked) asked = requestAnimationFrame(() => { asked = 0; if (window.museumSunHeld) { setLight(midnight() + slider.value * 6e4, wall); showSun(Number(slider.value)); } });
  });
  slider.addEventListener('change', () => { if (window.museumSunHeld) { settle(midnight() + slider.value * 6e4); showSun(Number(slider.value)); } });
  back.addEventListener('click', () => { sunNow(); slider.focus({ preventScroll: true }); });

  // ————— his own repeaters —————
  function voices() {
    const list = state.all.filter(w => (w.complicationEssayEn || []).some(e => e.id === 'minute-repeater'));
    $('#voicesRoom').hidden = !list.length;
    $('#voices').innerHTML = list.map(w => `<li><button type="button" data-watch="${esc(w.slug)}" aria-label="${esc(t('explore') + ' — ' + local(w, 'name'))}">${royalPic(w, `alt="${esc(t('royalAlt')(local(w, 'name')))}" width="800" height="800" loading="lazy" decoding="async"`, '(max-width: 699px) 44vw, 260px')}<span>${esc(local(w, 'name'))}</span></button></li>`).join('');
  }

  // ————— the rest —————
  const rest = $('#rest');
  let arrived = Date.now();
  try { arrived = Number(sessionStorage.getItem('ammar-arrived')) || arrived; sessionStorage.setItem('ammar-arrived', arrived); } catch {}
  function restWords() {
    const min = Math.floor((Date.now() - arrived) / 6e4), el = $('#restLine'), d = datesToday(), { h, m } = ajmanNow();
    // the visitor's own time, counted on this device and sent nowhere
    el.textContent = min < 1 || min > 180 ? say(el.dataset.ar, el.dataset.en)
      : say(`منحتم هذه المجموعة ${min === 1 ? 'دقيقةً' : min === 2 ? 'دقيقتين' : `${indic(min)} ${min <= 10 ? 'دقائق' : 'دقيقة'}`} من وقتكم، والوقت أثمن ما يُهدى.`, `You gave this collection ${min === 1 ? 'a minute' : `${min} minutes`} of your time. It is the rarest thing one can give.`);
    $('#restNow').textContent = `${say('عجمان', 'Ajman')} · ${clock(h * 60 + m)} · ${d.hijri}`;
  }
  let bowed = false;
  if ('IntersectionObserver' in window) new IntersectionObserver(([e]) => {
    const here = e.isIntersecting && e.intersectionRatio > .55;
    document.body.classList.toggle('at-rest', here);
    if (!here) return;
    restWords(); rest.classList.add('set');
    // whoever asked for the gongs hears one more, very softly, and only once
    if (!bowed && ac && ac.state === 'running' && !ringing) { bowed = true; gong(ac, room(ac), 'lo', ac.currentTime + 1.2, .12); }
  }, { threshold: [0, .56, .9] }).observe(rest);

  // app.js calls this whenever the language or the ledger changes
  window.museumHour = () => { beat = -1; setHands(); drawDay(); showSun(window.museumSunHeld ? Number(slider.value) : minuteNow()); setButton(Boolean(ringing)); if (!ringing) line.textContent = ''; if (!state.loading) voices(); restWords(); };
  sunNow(); window.museumHour();
  setInterval(() => { drawDay(); if (!window.museumSunHeld) sunNow(); if (reduceMotion() || !near) setHands(); }, 60000);
})();
