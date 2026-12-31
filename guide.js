'use strict';
// One channel for the three stops, the walk under the dome and the illustrated tour.
(() => {
  const room = $('#hallRoom'), detail = $('#detail');
  if (!room || !$('#guideToggle')) return;
  const say = (ar, en) => state.ar ? ar : en;
  const G = {on:false, serial:0};
  const reading = on => { const d = document.documentElement.dataset; if (on) d.reading = '1'; else delete d.reading; };
  const source = document.currentScript?.src || $('script[src$="/sheikh-ammar-horology-gallery/guide.js"]')?.src;
  if (!source) return;
  const root = new URL('./assets/guide/', source);
  function cancel() {
    G.serial++;
    clearTimeout(G.wait);
    if (G.u) { G.u = null; window.speechSynthesis?.cancel(); }
    if (G.player) {
      G.player.onended = G.player.onerror = G.player.onplaying = null;
      G.player.pause(); G.player.removeAttribute('src'); G.player.load(); G.player = null;
    }
    reading(false);
  }
  function stopQuick() {
    if (!G.quick) return;
    G.quick = false;
    clearInterval(tour.timer); tour.timer = null;
    original(tour.index, false);
  }
  function finish(message = '') {
    cancel(); G.status = message;
    if (G.quick && G.target === 'tour') {
      if (tour.index === STOPS.length - 1 || message) {
        stopQuick(); G.on = false;
      } else {
        reading(true);
        G.wait = setTimeout(() => showStop(tour.index + 1), 950);
      }
    }
    G.ui.paint();
  }
  function utter(text) {
    const synth = window.speechSynthesis; if (!G.on || !text) return finish();
    const failed = () => finish(say('النص متاح للقراءة', 'Transcript available'));
    if (!synth || !window.SpeechSynthesisUtterance) return failed();
    const voices = synth.getVoices().filter(v => v.lang?.toLowerCase().startsWith(state.ar ? 'ar' : 'en'));
    const u = G.u = new SpeechSynthesisUtterance(text);
    const v = voices.find(v => v.localService) || voices[0];
    if (v) u.voice = v;
    u.lang = v?.lang || (state.ar ? 'ar-SA' : 'en-GB');
    u.rate = .91;
    G.status = say('بصوت الجهاز', 'Device voice');
    G.ui.paint();
    const done = () => { if (G.u === u) finish(); };
    u.onend = done;
    u.onerror = () => { if (G.u === u) failed(); };
    u.onstart = () => {
      if (G.u !== u) return;
      clearTimeout(G.wait); G.pending = false;
      G.wait = setTimeout(done, 60000);
    };
    G.pending = !v;
    G.wait = setTimeout(() => { if (G.u === u) failed(); }, 7000);
    try { synth.resume(); synth.speak(u); } catch { failed(); }
  }
  window.speechSynthesis?.addEventListener?.('voiceschanged', () => {
    if (G.u && G.pending && G.on && speechSynthesis.getVoices().some(v => v.lang?.toLowerCase().startsWith(state.ar ? 'ar' : 'en'))) sync(true);
  });
  function sync(force = false) {
    if (!G.ui) return;
    const sheet = detail?.open, hall = !room.hidden;
    const target = sheet ? 'sheet' : hall ? 'hall' : 'tour';
    const w = sheet ? state.selected : hall ? null : bySlug(STOPS[tour.index].slug);
    const id = hall && !sheet ? (room.classList.contains('has-words') ? room.dataset.cue : '') : w?.id;
    const key = [target, id, state.ar].join('/');
    if (!force && key === G.key) return;
    const previous = G.target;
    cancel(); G.ui.stopChime();
    if (target !== 'tour') stopQuick();
    if (previous === 'sheet' && !sheet) G.on = false;
    if (previous === 'tour' && target !== 'tour' && tour.timer) { clearInterval(tour.timer); tour.timer = null; original(tour.index, false); }
    G.key = key; G.id = id; G.target = target; G.status = '';
    const item = w || (id && state.all.find(p => String(p.id) === id));
    G.text = G.ui.line(id, item);
    G.ui.paint();
    if (!G.on || !G.text || document.hidden) return;
    reading(true);
    const url = G.ui.recording(id);
    if (!url) return utter(G.text);
    const audio = G.player = player, n = G.serial;
    function fallback() {
      if (n !== G.serial || !G.on) return;
      cancel(); reading(true); utter(G.text);
    }
    G.status = say('جارٍ التحميل…', 'Loading…'); G.ui.paint();
    G.wait = setTimeout(fallback, 9000);
    audio.onplaying = () => {
      if (n !== G.serial) return;
      clearTimeout(G.wait);
      G.wait = setTimeout(fallback, 45000);
      G.status = say('جورج · صوت اصطناعي', 'George · AI narration'); G.ui.paint();
    };
    audio.onended = () => { if (n === G.serial) finish(); };
    audio.onerror = fallback;
    audio.src = new URL(url, root).href;
    audio.play().catch(fallback);
  }
  const player = document.createElement('audio');
  function set(on) { if (!on) stopQuick(); G.on = on; sync(true); }
  const original = showStop;
  $('#stayChime')?.addEventListener('click', () => set(false), true);
  for (const selector of ['#tourPlay','#tourPrev','#tourNext','#tourDots']) {
    $(selector)?.addEventListener('click', () => {
      if (!G.quick) return;
      if (selector === '#tourPlay') G.quick = false;
      set(false);
    }, true);
  }
  showStop = function (...args) { original.apply(this, args); sync(); };
  const watch = new MutationObserver(records => {
    if (room.hidden && records.some(r => r.attributeName === 'hidden' && r.target === room)) set(false);
    else sync();
  });
  watch.observe(room, {attributes:true, attributeFilter:['data-cue','class','hidden']});
  watch.observe(document.documentElement, {attributes:true, attributeFilter:['lang']});
  if (detail) watch.observe(detail, {attributes:true, attributeFilter:['open']});
  const after = window.museumAfterDetail;
  window.museumAfterDetail = w => { after?.(w); G.ui?.sheet(); sync(); G.ui?.paint(); };
  document.addEventListener('visibilitychange', () => { if (document.hidden) set(false); });
  window.addEventListener('pagehide', () => set(false));
  const label = $('#hallGuide span');
  const script = document.createElement('script');
  script.src = new URL('listening.js?v=2', root).href;
  $('#guideToggle').disabled = true;
  script.onload = () => {
    G.ui = window.museumListening({G, set, say, root, room, label, reading});
    $('#hallGuide').hidden = false; $('#guideToggle').disabled = false;
    G.ui.sheet(); sync(true);
  };
  script.onerror = () => { $('#audioGuide').hidden = true; $('#guideNote').textContent = say('تعذّر تحميل الدليل الصوتي.', 'The audio guide could not load.'); };
  document.head.append(script);
})();
