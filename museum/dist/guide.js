'use strict';
// The exhibition's spoken guide (owner's brief, 28 Dec 2026; CLAUDE.md §4), on /exhibition/ only, so no other page carries it.
// A classic script after app.js and museum-plus.js, sharing app.js's globals. Nothing speaks before a press.
(() => {
  const say = (ar, en) => state.ar ? ar : en;
  // the device's own voice, labelled as such, and only where it has one for the language on screen
  const G = { on: false };
  const voiceFor = () => { const vs = window.speechSynthesis?.getVoices() || [], want = state.ar ? 'ar' : 'en'; return vs.find(v => v.lang?.toLowerCase().startsWith(want) && v.localService) || vs.find(v => v.lang?.toLowerCase().startsWith(want)) || null; };
  function utter(text) {
    const synth = window.speechSynthesis; if (!G.on || !synth || !text) return;
    synth.cancel(); const v = voiceFor(), note = $('#guideNote');
    if (!v) { if (note) note.textContent = say('لا يحمل هذا الجهاز صوتاً عربياً للقراءة.', 'This device has no English voice to read with.'); return; }
    const u = new SpeechSynthesisUtterance(text);
    u.voice = v; u.lang = v.lang; u.rate = .92; u.pitch = 1;
    if (note) note.textContent = say('بصوت الجهاز، إلى أن تُسجَّل رواية المتحف.', 'Read in the device’s voice until the museum’s own narration is recorded.');
    synth.speak(u);
  }
  // the three stops of the page, and, inside the hall, the card of whatever the guest stands before
  const stopText = () => { const stop = STOPS[tour.index]; return stop && `${local(bySlug(stop.slug) || {}, 'name')}. ${state.ar ? stop.ar : stop.en}`; };
  const inHall = () => { const r = $('#hallRoom'); return r && !r.hidden; };
  const cardText = () => ['#hallMaison', '#hallName', '#hallRef', '#hallStory'].map(s => $(s)?.textContent.trim()).filter(Boolean).join('. ');
  const guideSpeak = () => utter(inHall() ? cardText() : stopText());
  function guideSet(on) {
    G.on = on; G.last = '';
    for (const b of $$('#guideToggle, #hallGuide')) {
      const s = b.querySelector('[data-ar]'); b.setAttribute('aria-pressed', String(on));
      s.dataset.ar = on ? 'إيقاف الدليل الصوتي' : 'الدليل الصوتي'; s.dataset.en = on ? 'Stop the audio guide' : 'Audio guide'; s.textContent = say(s.dataset.ar, s.dataset.en);
    }
    if (on) { if (!inHall() || $('#hallRoom').classList.contains('has-words')) { G.last = inHall() ? cardText() : ''; guideSpeak(); } }
    else { window.speechSynthesis?.cancel(); const n = $('#guideNote'); if (n) n.textContent = ''; }
  }
  function initGuide() {
    const bs = $$('#guideToggle, #hallGuide'); if (!bs.length) return;
    if (!('speechSynthesis' in window)) { $('#audioGuide')?.setAttribute('hidden', ''); return; }
    const hb = $('#hallGuide'); if (hb) { hb.hidden = false; hb.title = say('بصوت الجهاز، إلى أن تُسجَّل رواية المتحف.', 'Read in the device’s voice until the museum’s own narration is recorded.'); }
    for (const b of bs) b.addEventListener('click', () => guideSet(!G.on));
    const show = showStop;   // a new stop, or a new language, is read afresh
    showStop = function (...a) { show.apply(this, a); if (G.on && !inHall()) guideSpeak(); };
    // in the hall the card is shown only once the picture is framed above it; it is read then, once per piece
    const room = $('#hallRoom');
    if (room) new MutationObserver(() => {
      if (room.hidden) { if (G.on) window.speechSynthesis.cancel(); G.last = ''; return; }
      if (!G.on || !room.classList.contains('has-words')) return;
      const t = cardText(); if (t && t !== G.last) { G.last = t; utter(t); }
    }).observe(room, { attributes: true, attributeFilter: ['class', 'hidden'] });
    document.addEventListener('visibilitychange', () => { if (document.hidden && G.on) guideSet(false); });
    $('#detail')?.addEventListener('toggle', () => { if ($('#detail').open && G.on) window.speechSynthesis.cancel(); });
  }

  initGuide();
})();
