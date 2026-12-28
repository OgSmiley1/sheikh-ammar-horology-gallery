'use strict';
// The quiet upgrades of 28 Dec 2026 (owner's brief): hear Ajman's time on the home page, walk the collection by
// complication, case and decade, share one piece by its own link, the watchmaker's loupe and a side-by-side
// comparison, a spoken guide in the exhibition, and the keeper's door moved out of sight.
// A classic script after app.js: it reads app.js's state and helpers, and app.js calls it back through three
// hooks (museumFacet, museumAfterRender, museumAfterDetail). Nothing here sounds or speaks before a press.
(() => {
  const say = (ar, en) => state.ar ? ar : en, num = n => state.ar ? indic(n) : String(n);
  const ADMIN = '/sheikh-ammar-horology-gallery/admin/';
  // the visit: when it began (shared with hour.js), and whether this guest has been before. Kept on this device; sent nowhere.
  const VISIT = (() => {
    let start = Date.now(), back = false;
    try {
      const was = Number(sessionStorage.getItem('ammar-arrived'));
      if (was) { start = was; back = sessionStorage.getItem('ammar-back') === '1'; }
      else { back = localStorage.getItem('ammar-been') === '1'; sessionStorage.setItem('ammar-arrived', String(start)); sessionStorage.setItem('ammar-back', back ? '1' : '0'); localStorage.setItem('ammar-been', '1'); }
    } catch {}
    return { start, back };
  })();
  const visitMinutes = () => Math.floor((Date.now() - VISIT.start) / 6e4);
  const minutesAr = n => n === 1 ? 'دقيقةً' : n === 2 ? 'دقيقتين' : `${indic(n)} ${n <= 10 ? 'دقائق' : 'دقيقة'}`;

  // ————— 1. hear a time struck: Ajman's now, on the home page's minute repeater; at the farewell, the time the guest gave —————
  // One strike at a time, from one place. A press starts it, a second press stops it.
  const L = { quiet: null, timers: [], busy: false, btn: null };
  function chimeLabel(b, on) {
    if (!b) return; const s = b.querySelector('[data-ar]');
    if (!s.dataset.idleAr) { s.dataset.idleAr = s.dataset.ar; s.dataset.idleEn = s.dataset.en; }
    b.setAttribute('aria-pressed', String(on));
    s.dataset.ar = on ? 'إيقاف الدقّات' : s.dataset.idleAr; s.dataset.en = on ? 'Stop the strike' : s.dataset.idleEn;
    s.textContent = say(s.dataset.ar, s.dataset.en);
  }
  const sceneOf = b => b && (b.id === 'stayChime' ? b.closest('.rest')?.querySelector('.stay') : $('#listenScene'));
  const sayOf = b => b && (b.id === 'stayChime' ? b.closest('.rest')?.querySelector('.stay-say') : $('#listenSay'));
  function listenStop() {
    L.timers.forEach(clearTimeout); L.timers = []; if (L.quiet) L.quiet(); L.quiet = null; L.busy = false;
    sceneOf(L.btn)?.classList.remove('striking', 'lo', 'hi'); chimeLabel(L.btn, false); L.btn = null;
  }
  // the visit, struck as a repeater strikes the hour: hours low, quarters on two notes, then the minutes; under an hour, no hours at all
  function stayStrikes(G) {
    const min = Math.min(Math.max(1, visitMinutes()), 719), h = Math.floor(min / 60), m = min % 60;
    let list = G.strikes(h || 12, m);
    if (!h) { list = list.filter(s => !s.h); const off = list[0].at - .15; list = list.map(s => ({ ...s, at: s.at - off })); }
    return list;
  }
  function listenStrike(e) {
    const G = window.museumGongs, btn = e.currentTarget, out = sayOf(btn); if (!G || !out) return;
    if (L.busy) { const was = L.btn; listenStop(); sayOf(was).textContent = ''; if (was === btn) return; }
    let list, head;
    if (btn.id === 'stayChime') { list = stayStrikes(G); head = say('وقتكم معنا — ', 'Your time with us — '); }
    else {
      const { h, m } = ajmanNow(), clock = num(String(h % 12 || 12)) + ':' + num(String(m).padStart(2, '0'));
      list = G.strikes(h, m); head = say(`الوقت الآن في عجمان ${clock} — `, `Now in Ajman, ${clock} — `);
    }
    const end = list[list.length - 1].at + 1.6, scene = sceneOf(btn);
    L.busy = true; L.btn = btn; chimeLabel(btn, true); out.textContent = head;
    L.quiet = window.museumGongs.ring(list) || null;   // false where the device has no sound: the strike is still read in words
    const so = {};
    for (const s of list) L.timers.push(setTimeout(() => {
      if (s.h) so.h = s.h; if (s.q) so.q = s.q; if (s.m) so.m = s.m;
      out.textContent = head + G.reading(so);
      if (scene && !reduceMotion()) { scene.classList.remove('lo', 'hi'); void scene.offsetWidth; scene.classList.add('striking', s.gong); }
      try { navigator.vibrate?.(s.gong === 'lo' ? 22 : 12); } catch {}
    }, (s.at + .06) * 1000));
    L.timers.push(setTimeout(listenStop, end * 1000));
  }
  function initListen() {
    for (const b of $$('#listenChime, #stayChime')) b.addEventListener('click', listenStrike);
    document.addEventListener('visibilitychange', () => { if (document.hidden && L.busy) listenStop(); });
  }

  // ————— 2. the collection, walked by complication, case, decade, or one of three curated paths —————
  const facet = { path: 'all', comps: new Set(), material: 'all', decade: 'all' };
  const compText = w => [w.nameEn, w.complicationsEn, w.complicationsAr, w.movementEn, w.movement].flat().filter(Boolean).join(' ').toLowerCase();
  const hasComp = (w, id) => { const c = COMPLICATIONS.find(x => x[0] === id); return !!c && c[3].test(compText(w)); };
  // the cases, read the way the ledger writes them ("18k Everose gold", "Oystersteel", "Carbon TPT and black ceramic"…)
  const MATERIALS = [
    ['platinum', 'البلاتين', 'Platinum', /platinum|platine/i],
    ['white-gold', 'الذهب الأبيض', 'White gold', /white gold/i],
    ['yellow-gold', 'الذهب الأصفر', 'Yellow gold', /yellow gold/i],
    ['rose-gold', 'الذهب الوردي والأحمر', 'Rose and red gold', /rose gold|red gold|pink gold|everose|sedna|king gold|5n/i],
    ['steel', 'الفولاذ', 'Steel', /steel/i],
    ['titanium', 'التيتانيوم', 'Titanium', /titanium/i],
    ['ceramic', 'السيراميك', 'Ceramic', /ceramic/i],
    ['carbon', 'الكربون', 'Carbon', /carbon/i],
    ['zirconium', 'الزركونيوم', 'Zirconium', /zirconium/i]
  ];
  const materialText = w => [w.materialEn, w.material].filter(Boolean).join(' ');
  const INDEPENDENT = new Set(['F.P. Journe', 'H. Moser & Cie', 'Artisans de Genève', 'Lederer', 'Xhevdet Rexhepi', 'Akrivia', 'Simon Brette']);
  // every path is worked out from the ledger itself, never a hand-kept list, so a new piece finds its own path
  const PATHS = [
    { id: 'heritage', ar: 'إرث القرن العشرين', en: 'Twentieth-century heritage', test: w => { const d = tmDecadeOf(w); return d !== null && d < 2000; } },
    { id: 'independents', ar: 'كبار المستقلّين', en: 'The independent masters', test: w => INDEPENDENT.has(w.brand) },
    { id: 'grand', ar: 'الصوت والتعقيدات الكبرى', en: 'Sound and grand complications', test: w => ['minute-repeater', 'tourbillon', 'rattrapante', 'perpetual-calendar'].some(id => hasComp(w, id)) }
  ];
  const facetsOn = () => facet.path !== 'all' || facet.comps.size > 0 || facet.material !== 'all' || facet.decade !== 'all';
  window.museumFacet = w => {
    if (facet.path !== 'all' && !PATHS.find(p => p.id === facet.path).test(w)) return false;
    for (const id of facet.comps) if (!hasComp(w, id)) return false;
    if (facet.material !== 'all' && !MATERIALS.find(m => m[0] === facet.material)[3].test(materialText(w))) return false;
    if (facet.decade !== 'all') { const d = tmDecadeOf(w); if (facet.decade === 'undated' ? d !== null : d !== Number(facet.decade)) return false; }
    return true;
  };
  function renderDiscovery() {
    const box = $('#discover'); if (!box || state.loading || !state.all.length) return;
    const pill = (attr, value, label, n, on) => `<button type="button" class="pill" data-${attr}="${esc(value)}" aria-pressed="${on}">${esc(label)}${n == null ? '' : `<span class="n">${num(n)}</span>`}</button>`;
    $('#pathPills').innerHTML = pill('path', 'all', say('المجموعة كلّها', 'The whole collection'), null, facet.path === 'all') +
      PATHS.map(p => pill('path', p.id, say(p.ar, p.en), state.all.filter(p.test).length, facet.path === p.id)).join('');
    $('#compPills').innerHTML = COMPLICATIONS.map(([id, en, ar]) => [id, en, ar, state.all.filter(w => hasComp(w, id)).length]).filter(c => c[3])
      .map(([id, en, ar, n]) => pill('comp', id, say(ar, en), n, facet.comps.has(id))).join('');
    const mat = $('#materialFilter'), dec = $('#decadeFilter');
    mat.innerHTML = `<option value="all">${esc(say('كلّ المواد', 'Every case'))}</option>` + MATERIALS.map(m => [m, state.all.filter(w => m[3].test(materialText(w))).length]).filter(x => x[1])
      .map(([m, n]) => `<option value="${m[0]}">${esc(say(m[1], m[2]))} (${num(n)})</option>`).join('');
    mat.value = facet.material;
    const decades = [...new Set(state.all.map(tmDecadeOf).filter(d => d !== null))].sort((a, b) => a - b);
    dec.innerHTML = `<option value="all">${esc(say('كلّ العقود', 'Every decade'))}</option>` + decades.map(d => `<option value="${d}">${esc(tmEraName(d) || num(d))}</option>`).join('') +
      (state.all.some(w => tmDecadeOf(w) === null) ? `<option value="undated">${esc(say('بلا عام موثّق', 'Undated'))}</option>` : '');
    dec.value = facet.decade;
    $('#discoverReset').hidden = !facetsOn();
  }
  function initDiscovery() {
    const box = $('#discover'); if (!box) return;
    box.addEventListener('click', e => {
      const p = e.target.closest('[data-path]'), c = e.target.closest('[data-comp]');
      if (p) facet.path = p.dataset.path;
      else if (c) facet.comps.has(c.dataset.comp) ? facet.comps.delete(c.dataset.comp) : facet.comps.add(c.dataset.comp);
      else if (e.target.closest('#discoverReset')) { facet.path = 'all'; facet.comps.clear(); facet.material = 'all'; facet.decade = 'all'; }
      else return;
      renderDiscovery(); renderGrid();
    });
    $('#materialFilter').addEventListener('change', e => { facet.material = e.target.value; renderDiscovery(); renderGrid(); });
    $('#decadeFilter').addEventListener('change', e => { facet.decade = e.target.value; renderDiscovery(); renderGrid(); });
  }

  // ————— 3. one piece, one link: ?watch=<slug> opens it on any page that has the folio —————
  const watchFromUrl = () => new URLSearchParams(location.search).get('watch');
  function writeWatch(slug) {
    const u = new URL(location.href);
    if (slug) u.searchParams.set('watch', slug); else u.searchParams.delete('watch');
    if (page === 'collection' && slug && decodeURIComponent(u.hash.slice(1)) === slug) u.hash = '';   // the old #slug, now carried by the query
    history.replaceState(history.state, '', u.pathname + u.search + u.hash);
  }
  function linkFor(w) {   // always the collection page, which loads the ledger first; a private invitation (?for=) travels with it
    const u = new URL('/sheikh-ammar-horology-gallery/collection/', location.href), guest = new URLSearchParams(location.search).get('for');
    u.searchParams.set('watch', w.slug); if (guest) u.searchParams.set('for', guest);
    return u.href;
  }
  async function share(w) {
    const url = linkFor(w), title = `${maison(w)} — ${local(w, 'name')}`, note = $('#shareNote');
    try { if (navigator.share) { await navigator.share({ title, text: say('من مجموعة ساعات سموّ الشيخ عمّار بن حميد النعيمي', 'From the watch collection of H.H. Sheikh Ammar bin Humaid Al Nuaimi'), url }); return; } } catch (e) { if (e?.name === 'AbortError') return; }
    try { await navigator.clipboard.writeText(url); if (note) { note.textContent = say('نُسخ رابط القطعة.', 'Link copied.'); setTimeout(() => { note.textContent = ''; }, 2600); } }
    catch { prompt(say('رابط القطعة', 'Link to this piece'), url); }
  }
  function initLinks() {
    const d = $('#detail'); if (!d) return;
    d.addEventListener('close', () => { if (watchFromUrl()) writeWatch(null); });
    const slug = watchFromUrl(); if (!slug) return;
    ledger().then(() => { const w = bySlug(slug); if (w && !d.open) openDetail(w); });
  }

  // ————— 4. the watchmaker's loupe, and two pieces side by side —————
  const compare = [];
  function sheetTools(w) {
    if (!$('#detail')?.open && !state.selected) return;
    writeWatch(w.slug);
    try { localStorage.setItem('ammar-last', JSON.stringify({ slug: w.slug, ar: w.nameAr || '', en: w.nameEn || w.name || '' })); } catch {}
    const sb = $('#detailShare'); if (sb) sb.onclick = () => share(w);
    // the loupe: a toggle beside the photograph, for a finger or the keyboard as much as for a mouse
    const zoom = $('#zoom');
    if (zoom && !$('#loupeToggle')) {
      const b = document.createElement('button'); b.type = 'button'; b.id = 'loupeToggle'; b.className = 'loupe-toggle';
      b.innerHTML = `<span class="loupe-glyph" aria-hidden="true"></span><span>${esc(say('عدسة الساعاتي', 'Watchmaker’s loupe'))}</span>`;
      zoom.parentElement.after(b);
    }
    const lt = $('#loupeToggle');
    if (lt) { lt.setAttribute('aria-pressed', String(LOUPE.on)); zoom.classList.toggle('loupe-armed', LOUPE.on); lt.onclick = () => { LOUPE.on = !LOUPE.on; lt.setAttribute('aria-pressed', String(LOUPE.on)); zoom.classList.toggle('loupe-armed', LOUPE.on); if (LOUPE.on) zoom.focus({ preventScroll: true }), LOUPE.centre?.(); else LOUPE.hide?.(); }; }
    // compare: pick this one, then another
    const copy = $('.sheet-copy');
    if (copy && !$('#comparePick')) {
      const p = document.createElement('p'); p.className = 'compare-pick-row';
      p.innerHTML = `<button type="button" class="link compare-pick" id="comparePick"></button>`;
      copy.querySelector('.specs')?.after(p);
    }
    const pick = $('#comparePick');
    if (pick) {
      const inIt = compare.includes(w.slug);
      pick.innerHTML = `<span>${esc(inIt ? say('في المقارنة ✓', 'In the comparison ✓') : compare.length === 1 ? say('قارنها بالقطعة المختارة', 'Compare with the chosen piece') : say('اختر للمقارنة', 'Choose to compare'))}</span>`;
      pick.setAttribute('aria-pressed', String(inIt));
      pick.onclick = () => { togglePick(w.slug); if (compare.length === 2) { $('#detail').close(); openCompare(); } else sheetTools(w); };
    }
  }
  function togglePick(slug) { const i = compare.indexOf(slug); if (i >= 0) compare.splice(i, 1); else { if (compare.length === 2) compare.shift(); compare.push(slug); } renderTray(); }
  function renderTray() {
    let tray = $('#compareTray');
    if (!tray) { tray = document.createElement('div'); tray.id = 'compareTray'; tray.className = 'compare-tray'; tray.setAttribute('role', 'region'); document.body.append(tray); tray.addEventListener('click', e => { const x = e.target.closest('[data-drop]'); if (x) togglePick(x.dataset.drop); else if (e.target.closest('#compareGo')) openCompare(); }); }
    tray.setAttribute('aria-label', say('المقارنة', 'Comparison'));
    tray.hidden = !compare.length;
    tray.innerHTML = compare.map(s => bySlug(s)).filter(Boolean).map(w => `<span class="compare-chip"><b>${esc(local(w, 'name'))}</b><button type="button" data-drop="${esc(w.slug)}" aria-label="${esc(say('إزالة', 'Remove'))}">×</button></span>`).join('') +
      (compare.length === 2 ? `<button type="button" class="button compare-go" id="compareGo"><span>${esc(say('قارن الآن', 'Compare'))}</span></button>` : `<span class="compare-hint">${esc(say('اختر قطعةً ثانية', 'Choose a second piece'))}</span>`);
  }
  function openCompare() {
    const ws = compare.map(bySlug).filter(Boolean); if (ws.length !== 2) return;
    let dlg = $('#compareSheet');
    if (!dlg) {
      dlg = document.createElement('dialog'); dlg.id = 'compareSheet'; dlg.className = 'sheet compare-sheet'; dlg.setAttribute('aria-labelledby', 'compareTitle');
      document.body.append(dlg);
      dlg.addEventListener('click', e => { if (e.target === dlg || e.target.closest('#compareClose')) dlg.close(); const o = e.target.closest('[data-open]'); if (o) { dlg.close(); openDetail(bySlug(o.dataset.open)); } });
    }
    const rows = ['reference', 'material', 'caseSize', 'movement', 'powerReserve', 'complications', 'yearReleased'];
    const val = (w, k) => k === 'reference' ? reference(w) : spec(w, k);
    dlg.innerHTML = `<div class="sheet-bar"><p class="label" id="compareTitle">${esc(say('قطعتان، جنباً إلى جنب', 'Two pieces, side by side'))}</p><div class="actions"><button type="button" class="close" id="compareClose" aria-label="${esc(say('إغلاق', 'Close'))}">×</button></div></div>
<div class="sheet-body compare-body" data-lenis-prevent><div class="compare-grid">${ws.map(w => `<article class="compare-col">
<button type="button" class="compare-pic" data-open="${esc(w.slug)}">${royalPic(w, `alt="${esc(t('royalAlt')(local(w, 'name')))}" width="800" height="800" loading="lazy" decoding="async"`, '(max-width: 760px) 46vw, 560px')}</button>
<p class="maison">${esc(maison(w))}</p><h3>${esc(local(w, 'name'))}</h3>
<dl class="specs">${rows.map(k => [k, val(w, k)]).map(([k, v]) => `<div><dt>${esc(t(k))}</dt><dd${k === 'reference' ? ' dir="ltr"' : ''}>${v ? esc(k === 'reference' || !state.ar ? v : indicText(v)) : '—'}</dd></div>`).join('')}</dl>
<button type="button" class="link" data-open="${esc(w.slug)}"><span>${esc(say('افتح القطعة', 'Open the piece'))}</span><span class="arrow" aria-hidden="true">→</span></button></article>`).join('')}</div></div>`;
    if (!dlg.open) dlg.showModal();
  }

  // ————— 5. the exhibition: a spoken guide, offered and never imposed —————
  // No recordings exist yet, so the device's own voice reads each stop, and only where it has a voice for the language
  // on screen; where it has none the guide says so instead of reading Arabic in an English voice. Labelled as the device's voice.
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

  // ————— 6. the keeper's door: out of sight, still there —————
  // Alt + Shift + K, or g then k; on a phone, a long press on the monogram ع in the footer. /admin/ itself is unchanged.
  function initKeeper() {
    const typing = el => !!el && (el.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(el.tagName));
    let gAt = 0;
    document.addEventListener('keydown', e => {
      if (e.altKey && e.shiftKey && e.code === 'KeyK') { e.preventDefault(); location.href = ADMIN; return; }
      if (typing(e.target) || e.altKey || e.ctrlKey || e.metaKey) return;
      if (e.code === 'KeyG') { gAt = performance.now(); return; }
      if (e.code === 'KeyK' && gAt && performance.now() - gAt < 1200) { gAt = 0; location.href = ADMIN; return; }
      gAt = 0;
    });
    const mono = $('.colophon .monogram'); if (!mono) return;
    let hold = 0;
    mono.addEventListener('pointerdown', () => { clearTimeout(hold); hold = setTimeout(() => { location.href = ADMIN; }, 2200); });
    for (const ev of ['pointerup', 'pointerleave', 'pointercancel']) mono.addEventListener(ev, () => clearTimeout(hold));
    mono.addEventListener('contextmenu', e => e.preventDefault());
  }

  // ————— 7. the farewell: the time the guest gave, a door forward, and an invitation they may give —————
  function stayWords() {
    const min = visitMinutes(), line = $('#stayLine'), shown = Math.min(60, Math.max(0, (Date.now() - VISIT.start) / 6e4));
    if (line) line.textContent = min < 1 || min > 180 ? say(line.dataset.ar, line.dataset.en)
      : say(`منحتم هذه المجموعة ${minutesAr(min)} من وقتكم، والوقت أثمن ما يُهدى.`, `You gave this collection ${min === 1 ? 'a minute' : `${min} minutes`} of your time. It is the rarest thing one can give.`);
    for (const a of $$('.stay-arc')) a.style.strokeDasharray = `${shown.toFixed(2)} 60`;
    for (const h of $$('.stay-hand')) h.style.transform = `rotate(${(shown * 6).toFixed(1)}deg)`;
  }
  function invite(e) {
    e.preventDefault();
    const input = $('#giftName'), out = $('#giftOut'), name = input.value.replace(/[\u0000-\u001f<>]/g, '').trim().slice(0, 60);
    if (!name) { input.focus(); return; }
    const u = new URL($('.wordmark')?.getAttribute('href') || '/', location.href); u.search = ''; u.hash = ''; u.searchParams.set('for', name);
    const url = u.href, text = say(`بدعوةٍ خاصة إلى ${name}: مجموعة ساعات سموّ الشيخ عمّار بن حميد النعيمي، ولي عهد عجمان.`, `A private invitation for ${name}: the horological collection of H.H. Sheikh Ammar bin Humaid Al Nuaimi, Crown Prince of Ajman.`);
    const show = msg => { const a = document.createElement('a'); a.href = url; a.textContent = url; a.dir = 'ltr'; a.className = 'gift-link'; const p = document.createElement('span'); p.textContent = msg; out.replaceChildren(p, a); };
    const plain = () => show(say('هذا رابط الدعوة:', 'Here is the invitation:'));
    const copy = () => { if (!navigator.clipboard) return plain(); navigator.clipboard.writeText(url).then(() => show(say(`نُسخ رابط الدعوة باسم ${name}. أرسلوه لمن شئتم.`, `The invitation for ${name} is copied. Send it to them as you wish.`)), plain); };
    if (navigator.share) navigator.share({ title: say('دعوةٌ خاصة', 'A private invitation'), text, url }).then(() => show(say(`الدعوة باسم ${name} جاهزة.`, `The invitation for ${name} is ready.`)), err => { if (err && err.name === 'AbortError') plain(); else copy(); });
    else copy();
  }
  function initFarewell() {
    const rests = $$('.rest').filter(r => r.querySelector('.stay')); if (!rests.length) return;
    $('#gift')?.addEventListener('submit', invite);
    stayWords();
    let tick = 0;
    if ('IntersectionObserver' in window) {
      const io = new IntersectionObserver(es => {
        for (const e of es) {
          const here = e.isIntersecting && e.intersectionRatio > .35;
          if (here) { e.target.classList.add('set', 'seen'); stayWords(); clearInterval(tick); tick = setInterval(stayWords, 10000); } else clearInterval(tick);
        }
      }, { threshold: [0, .36] });
      rests.forEach(r => io.observe(r));
    } else rests.forEach(r => r.classList.add('set', 'seen'));
  }

  // ————— 8. a guest who returns is welcomed, and offered the piece they last opened —————
  function welcome() {
    const el = $('#welcomeBack'); if (!el || !VISIT.back) return;
    let last = null; try { last = JSON.parse(localStorage.getItem('ammar-last') || 'null'); } catch {}
    const nm = last && (state.ar ? last.ar : last.en);
    el.innerHTML = `<span class="wb-hi">${esc(say('أهلاً بعودتكم.', 'Welcome back.'))}</span>` + (last && last.slug && nm ? `<button type="button" class="link" data-watch="${esc(last.slug)}"><span>${esc(say('آخر ما تأمّلتموه: ', 'Where you left off: ') + nm)}</span><span class="arrow" aria-hidden="true">→</span></button>` : '');
    el.hidden = false;
  }
  new MutationObserver(() => { stayWords(); welcome(); }).observe(document.documentElement, { attributes: true, attributeFilter: ['lang'] });

  window.museumAfterRender = renderDiscovery;
  window.museumAfterDetail = sheetTools;
  initListen(); initDiscovery(); initLinks(); initGuide(); initKeeper(); initFarewell(); welcome();
  if (!state.loading) { renderDiscovery(); renderGrid(); }
})();
