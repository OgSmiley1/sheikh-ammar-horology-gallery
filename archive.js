'use strict';
// The collection archive (collection page only; CLAUDE.md §4): walk the 59 by curated path, complication, case and decade,
// see every active filter as a chip that can be taken away, and come back to the whole collection from anywhere with one press.
// A classic script after app.js and museum-plus.js; it reads app.js's state and helpers.
(() => {
  if (!$('#discover')) return;
  const say = (ar, en) => state.ar ? ar : en, num = n => state.ar ? indic(n) : String(n);
  const facet = { path: 'all', comps: new Set(), material: 'all', decade: 'all' };
  const compText = w => [w.nameEn, w.complicationsEn, w.complicationsAr, w.movementEn, w.movement].flat().filter(Boolean).join(' ').toLowerCase();
  const hasComp = (w, id) => { const c = COMPLICATIONS.find(x => x[0] === id); return !!c && c[3].test(compText(w)); };
  // the cases, read as the ledger writes them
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
  // a row wider than the phone fades at its far end: more to swipe, not a word cut in two
  function edges() {
    for (const r of $$('.discover-pills')) {
      const more = () => r.classList.toggle('more', r.scrollWidth - r.clientWidth - Math.abs(r.scrollLeft) > 4);
      if (!r.dataset.edged) { r.dataset.edged = '1'; r.addEventListener('scroll', more, { passive: true }); }
      more();
    }
  }
  function renderDiscovery() {
    const box = $('#discover'); if (!box || state.loading || !state.all.length) return;
    const pill = (attr, value, label, n, on) => `<button type="button" class="pill" data-${attr}="${esc(value)}" aria-pressed="${on}"><bdi>${esc(label)}</bdi>${n == null ? '' : `<span class="n">${num(n)}</span>`}</button>`;
    $('#pathPills').innerHTML = pill('path', 'all', say('المجموعة كلّها', 'The whole collection'), null, facet.path === 'all') +
      PATHS.map(p => pill('path', p.id, say(p.ar, p.en), state.all.filter(p.test).length, facet.path === p.id)).join('');
    $('#compPills').innerHTML = COMPLICATIONS.map(([id, en, ar]) => [id, en, ar, state.all.filter(w => hasComp(w, id)).length]).filter(c => c[3])
      .map(([id, en, ar, n]) => pill('comp', id, say(ar, en), n, facet.comps.has(id))).join('');
    edges();
    const mat = $('#materialFilter'), dec = $('#decadeFilter');
    mat.innerHTML = `<option value="all">${esc(say('كلّ المواد', 'Every case'))}</option>` + MATERIALS.map(m => [m, state.all.filter(w => m[3].test(materialText(w))).length]).filter(x => x[1])
      .map(([m, n]) => `<option value="${m[0]}">${esc(say(m[1], m[2]))} (${num(n)})</option>`).join('');
    mat.value = facet.material;
    const decades = [...new Set(state.all.map(tmDecadeOf).filter(d => d !== null))].sort((a, b) => a - b);
    dec.innerHTML = `<option value="all">${esc(say('كلّ العقود', 'Every decade'))}</option>` + decades.map(d => `<option value="${d}">${esc(tmEraName(d) || num(d))}</option>`).join('') +
      (state.all.some(w => tmDecadeOf(w) === null) ? `<option value="undated">${esc(say('بلا عام موثّق', 'Undated'))}</option>` : '');
    dec.value = facet.decade;
    chips();
  }
  function initDiscovery() {
    const box = $('#discover'); if (!box) return;
    box.addEventListener('click', e => {
      const p = e.target.closest('[data-path]'), c = e.target.closest('[data-comp]');
      if (p) facet.path = p.dataset.path;
      else if (c) facet.comps.has(c.dataset.comp) ? facet.comps.delete(c.dataset.comp) : facet.comps.add(c.dataset.comp);
      else if (e.target.closest('#discoverReset')) return resetAll();
      else return;
      renderDiscovery(); renderGrid();
    });
    $('#materialFilter').addEventListener('change', e => { facet.material = e.target.value; renderDiscovery(); renderGrid(); });
    $('#decadeFilter').addEventListener('change', e => { facet.decade = e.target.value; renderDiscovery(); renderGrid(); });
  }

  // ————— the whole archive, from anywhere: maison, words and every facet, cleared together —————
  const anyOn = () => facetsOn() || state.filter !== 'all' || !!state.query.trim();
  function resetAll() {
    facet.path = 'all'; facet.comps.clear(); facet.material = 'all'; facet.decade = 'all';
    state.filter = 'all'; state.query = ''; const q = $('#search'); if (q) q.value = '';
    renderFilters(); renderDiscovery(); renderGrid(); $('#grid')?.focus?.({ preventScroll: true });
  }
  function chips() {
    const box = $('#activeChips'); if (!box) return;
    const on = [];
    if (state.filter !== 'all') on.push(['brand', say(maisonAr[state.filter] || state.filter, state.filter)]);
    if (state.query.trim()) on.push(['query', `«${state.query.trim()}»`]);
    if (facet.path !== 'all') { const p = PATHS.find(x => x.id === facet.path); on.push(['path', say(p.ar, p.en)]); }
    for (const id of facet.comps) { const c = COMPLICATIONS.find(x => x[0] === id); on.push(['comp:' + id, say(c[2], c[1])]); }
    if (facet.material !== 'all') { const m = MATERIALS.find(x => x[0] === facet.material); on.push(['material', say(m[1], m[2])]); }
    if (facet.decade !== 'all') on.push(['decade', facet.decade === 'undated' ? say('بلا عام موثّق', 'Undated') : tmEraName(Number(facet.decade)) || num(facet.decade)]);
    box.innerHTML = on.map(([k, l]) => `<button type="button" class="chip" data-clear="${esc(k)}" aria-label="${esc(say('إزالة: ', 'Remove: ') + l)}"><bdi>${esc(l)}</bdi><span aria-hidden="true">×</span></button>`).join('');
    box.hidden = !on.length; $('#discoverReset').hidden = !anyOn();
  }
  $('#activeChips')?.addEventListener('click', e => {
    const k = e.target.closest('[data-clear]')?.dataset.clear; if (!k) return;
    if (k === 'brand') { state.filter = 'all'; renderFilters(); }
    else if (k === 'query') { state.query = ''; $('#search').value = ''; }
    else if (k === 'path') facet.path = 'all';
    else if (k.startsWith('comp:')) facet.comps.delete(k.slice(5));
    else facet[k] = 'all';
    renderDiscovery(); renderGrid();
  });
  // app.js draws the grid; afterwards the chips follow, and an empty result offers the way back to all of it
  const draw = renderGrid;
  renderGrid = function () {
    draw();
    chips();
    const empty = $('#grid .empty');
    if (empty && anyOn() && !empty.querySelector('button')) {
      const b = document.createElement('button'); b.type = 'button'; b.className = 'link empty-all';
      b.innerHTML = `<span>${esc(say(`اعرضوا المجموعة كاملة (${num(state.all.length)})`, `Show the whole collection (${state.all.length})`))}</span><span class="arrow" aria-hidden="true">→</span>`;
      b.onclick = resetAll; empty.append(document.createElement('br'), b);
    }
  };
  const after = window.museumAfterRender; window.museumAfterRender = () => { after?.(); renderDiscovery(); };
  initDiscovery();
  if (!state.loading) { renderDiscovery(); renderGrid(); }
})();
