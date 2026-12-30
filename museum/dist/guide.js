'use strict';
// The exhibition's spoken guide (owner's brief, 28 Dec 2026; CLAUDE.md §4), on /exhibition/ only, so no other page carries it.
// A classic script after app.js and museum-plus.js, sharing app.js's globals. Nothing speaks before a press.
(() => {
  const say = (ar, en) => state.ar ? ar : en;
  // the device's own voice, labelled as such. Phones often list their voices late, or never, yet still speak: so with no list
  // the language alone is asked for, once more when the list arrives, and a device that stays silent says so on the button itself.
  const G = { on: false };
  const voices = () => window.speechSynthesis?.getVoices() || [];
  const voiceFor = () => { const vs = voices().filter(v => v.lang?.toLowerCase().startsWith(state.ar ? 'ar' : 'en')); return vs.find(v => v.localService) || vs[0] || null; };
  const reading = on => { const d = document.documentElement.dataset; if (on) d.reading = '1'; else delete d.reading; };   // the tour waits while this is set
  const note = text => { const n = $('#guideNote'); if (n) n.textContent = text; };
  function silent() {
    guideSet(false); note(say('لا يحمل هذا الجهاز صوتاً عربياً للقراءة.', 'This device has no English voice to read with.'));
    const s = $('#hallGuide span'); if (!s) return;
    s.textContent = say('لا صوت عربي في جهازكم', 'No English voice here'); clearTimeout(G.back); G.back = setTimeout(() => { s.textContent = say(s.dataset.ar, s.dataset.en); }, 6000);
  }
  function utter(text) {
    const synth = window.speechSynthesis; if (!G.on || !synth || !text) return;
    const v = voiceFor(); clearTimeout(G.wait); G.text = text; if (synth.speaking || synth.pending) synth.cancel();
    if (!v && voices().length) { silent(); return; }
    const u = G.u = new SpeechSynthesisUtterance(text);   // held in G: some browsers drop an utterance nothing refers to
    if (v) u.voice = v; u.lang = v?.lang || (state.ar ? 'ar-SA' : 'en-GB'); u.rate = .92;
    u.onstart = () => { if (G.u === u) { clearTimeout(G.wait); G.text = ''; } };
    u.onend = () => { if (G.u === u) reading(false); };
    u.onerror = e => { if (G.u === u) reading(false); if (G.u === u && G.on && voices().length && !/interrupted|canceled/.test(e.error)) silent(); };
    G.wait = setTimeout(() => { if (G.u === u && G.on) { synth.cancel(); silent(); } }, 7000);
    note(say('بصوت الجهاز، إلى أن تُسجَّل رواية المتحف.', 'Read in the device’s voice until the museum’s own narration is recorded.'));
    reading(true); synth.resume(); synth.speak(u);
  }
  // the three stops of the page, and, inside the hall, the card of whatever the guest stands before
  const stopText = () => { const stop = STOPS[tour.index]; return stop && `${local(bySlug(stop.slug) || {}, 'name')}. ${state.ar ? stop.ar : stop.en}`; };
  const inHall = () => { const r = $('#hallRoom'); return r && !r.hidden; };
  const cardText = () => ['#hallMaison', '#hallName', '#hallRef', '#hallStory'].map(s => $(s)?.textContent.trim()).filter(Boolean).join('. ');
  const guideSpeak = () => utter(inHall() ? cardText() : stopText());
  function guideSet(on) {
    G.on = on; G.last = G.text = ''; clearTimeout(G.wait); clearTimeout(G.back);
    for (const b of $$('#guideToggle, #hallGuide')) {
      const s = b.querySelector('[data-ar]'); b.setAttribute('aria-pressed', String(on));
      s.dataset.ar = on ? 'إيقاف الدليل الصوتي' : 'الدليل الصوتي'; s.dataset.en = on ? 'Stop the audio guide' : 'Audio guide'; s.textContent = say(s.dataset.ar, s.dataset.en);
    }
    if (on) { if (!inHall() || $('#hallRoom').classList.contains('has-words')) { G.last = inHall() ? cardText() : ''; guideSpeak(); } }
    else { reading(false); window.speechSynthesis?.cancel(); note(''); }
  }
  function initGuide() {
    const bs = $$('#guideToggle, #hallGuide'); if (!bs.length) return;
    if (!('speechSynthesis' in window)) { $('#audioGuide')?.setAttribute('hidden', ''); return; }
    const hb = $('#hallGuide'); if (hb) { hb.hidden = false; hb.title = say('بصوت الجهاز، إلى أن تُسجَّل رواية المتحف.', 'Read in the device’s voice until the museum’s own narration is recorded.'); }
    for (const b of bs) b.addEventListener('click', () => guideSet(!G.on));
    speechSynthesis.addEventListener?.('voiceschanged', () => { if (G.on && G.text) utter(G.text); });
    const show = showStop;   // a new stop, or a new language, is read afresh
    showStop = function (...a) { show.apply(this, a); if (G.on && !inHall()) guideSpeak(); };
    // in the hall the card is shown only once the picture is framed above it; it is read then, once per piece
    const room = $('#hallRoom');
    if (room) new MutationObserver(() => {
      if (room.hidden) { if (G.on) guideSet(false); return; }
      if (!G.on || !room.classList.contains('has-words')) return;
      const t = cardText(); if (t && t !== G.last) { G.last = t; utter(t); }
    }).observe(room, { attributes: true, attributeFilter: ['class', 'hidden'] });
    document.addEventListener('visibilitychange', () => { if (document.hidden && G.on) guideSet(false); });
    $('#detail')?.addEventListener('toggle', () => { if ($('#detail').open && G.on) { reading(false); window.speechSynthesis.cancel(); } });
  }

  initGuide();
})();
