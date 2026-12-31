'use strict';
// The Majlis of Time (owner's Majlis-59 copy, 29 Dec 2026; CLAUDE.md §4). Collection page only, its own budget.
// Choose a detail; its pieces, worked out from the ledger, turn on a ring (paused at a press, still where motion is reduced,
// an ordered list on a phone); «ابدؤوا الجولة» walks them in order through the folio; a piece can be kept as a Story picture.
(() => {
  const box = $('#majlis'); if (!box) return;
  const say = (ar, en) => state.ar ? ar : en, calm = matchMedia('(prefers-reduced-motion: reduce)');
  const DETAILS = [
    { k: 'moon', ar: 'القمر', en: 'The moon', test: /moon/i, lineAr: 'حيث يمرّ القمر على الميناء.', lineEn: 'Where the moon crosses the dial.' },
    { k: 'tourbillon', ar: 'التوربيون', en: 'The tourbillon', test: /tourbillon/i, lineAr: 'قفصٌ يدور ليعدل الزمن.', lineEn: 'A cage that turns to keep time true.' },
    { k: 'chime', ar: 'الرنين', en: 'The chime', test: /repeater|chim/i, lineAr: 'ساعاتٌ تُسمَع كما تُرى.', lineEn: 'Watches heard as well as seen.' }
  ];
  const narrow = matchMedia('(max-width: 899px)');
  let pick = null, list = [], turning = !calm.matches;
  const pieces = d => state.all.filter(w => d.test.test(w.complicationsEn || '')).sort((a, b) => (a.yearReleased || 3000) - (b.yearReleased || 3000));
  const pic = w => (w.royalSrcset?.webp.match(/(\S+-400\.webp) 400w/) || [])[1] || royalImage(w);
  function draw() {
    const n = list.length;
    box.innerHTML = `<div class="mj-choices" role="group" aria-label="${esc(say('اختاروا تفصيلاً', 'Choose a detail'))}">${DETAILS.map(d => `<button type="button" class="mj-choice" data-k="${d.k}" aria-pressed="${pick === d}"><span>${esc(say(d.ar, d.en))}</span><small>${esc(say(indic(String(pieces(d).length)) + ' قطع', pieces(d).length + ' pieces'))}</small></button>`).join('')}</div>`
      + (pick ? `<p class="mj-line">${esc(say(pick.lineAr, pick.lineEn))}</p>
<div class="mj-stage${turning ? ' turning' : ''}" style="--n:${n}"><ol class="mj-ring" aria-label="${esc(say('قطع الجولة بالترتيب', 'The tour, in order'))}">${list.map((w, i) => `<li style="--i:${i}"><button type="button" data-watch="${esc(w.slug)}" data-at="${i}"><img src="${esc(pic(w))}" alt="" width="400" height="400" loading="lazy" decoding="async"><span class="mj-n">${esc(state.ar ? indic(String(i + 1)) : String(i + 1))}</span><span class="mj-name">${esc(local(w, 'name'))}</span></button></li>`).join('')}</ol>
<p class="mj-centre">${esc(say(pick.ar, pick.en))}</p></div>
<div class="mj-tools"><button type="button" class="button" id="mjBegin">${esc(say('ابدؤوا الجولة', 'Begin the tour'))}</button>${calm.matches || narrow.matches ? '' : `<button type="button" class="link" id="mjTurn" aria-pressed="${!turning}">${esc(turning ? say('أوقفوا الدوران', 'Pause the ring') : say('أديروا الحلقة', 'Turn the ring'))}</button>`}</div>` : '');
  }
  function choose(k) { pick = DETAILS.find(d => d.k === k) || null; list = pick ? pieces(pick) : []; draw(); box.querySelector(`[data-k="${k}"]`)?.focus({ preventScroll: true }); }
  function tour(at = 0) { if (!list.length) return; state.list = list.slice(); openDetail(list[at]); }   // the folio's own next and previous now walk the tour
  box.addEventListener('click', e => {
    const c = e.target.closest('.mj-choice'), w = e.target.closest('[data-at]');
    if (c) return choose(c.dataset.k);
    if (w) { e.stopPropagation(); return tour(+w.dataset.at); }
    if (e.target.closest('#mjBegin')) return tour(0);
    if (e.target.closest('#mjTurn')) { turning = !turning; draw(); $('#mjTurn')?.focus(); }
  }, true);
  // on the ring, the piece under the hand or the focus is named at its centre
  const centre = w => { const c = box.querySelector('.mj-centre'); if (c) c.textContent = w ? local(w, 'name') : say(pick.ar, pick.en); };
  box.addEventListener('pointerover', e => { const b = e.target.closest('[data-at]'); if (b) centre(list[+b.dataset.at]); });
  box.addEventListener('pointerout', e => { if (e.target.closest('[data-at]')) centre(null); });
  box.addEventListener('focusin', e => { const b = e.target.closest('[data-at]'); if (!b) return; box.querySelector('.mj-stage')?.classList.add('held'); centre(list[+b.dataset.at]); });   // the ring stands still while it is read
  box.addEventListener('focusout', () => { box.querySelector('.mj-stage')?.classList.remove('held'); pick && centre(null); });
  narrow.addEventListener?.('change', () => { if (pick) draw(); });
  calm.addEventListener?.('change', () => { turning = !calm.matches; draw(); });

  // ————— a Story picture of the piece in the folio: his photograph, the maison, the name, its collector's line; no guest's name ever
  async function story(w) {
    const c = document.createElement('canvas'); c.width = 1080; c.height = 1920; const g = c.getContext('2d'), gold = '#d8bd8a', moon = '#f3ede2';
    g.fillStyle = '#0b0b0a'; g.fillRect(0, 0, 1080, 1920);
    const im = new Image(); im.src = royalImage(w); await im.decode(); const s = Math.min(960 / im.naturalWidth, 960 / im.naturalHeight), iw = im.naturalWidth * s, ih = im.naturalHeight * s;
    g.drawImage(im, (1080 - iw) / 2, 300 + (960 - ih) / 2, iw, ih);
    await document.fonts?.load('400 60px Amiri', 'ع'); g.textAlign = 'center'; g.direction = state.ar ? 'rtl' : 'ltr';
    const wrap = (text, y, font, color, max = 900, lh = 64) => { g.font = font; g.fillStyle = color; let line = '', yy = y; for (const word of text.split(' ')) { const t = line ? line + ' ' + word : word; if (g.measureText(t).width > max && line) { g.fillText(line, 540, yy); line = word; yy += lh; } else line = t; } g.fillText(line, 540, yy); return yy + lh; };
    wrap(say('مجلس الوقت', 'The Majlis of Time'), 170, '400 44px Amiri', gold);
    let y = wrap(maison(w), 1360, '400 40px Amiri', gold); y = wrap(local(w, 'name'), y + 6, '400 64px Amiri', moon, 920, 80);
    if (local(w, 'eye')) wrap(local(w, 'eye'), y + 30, '400 38px Amiri', moon, 880, 60);
    wrap(say('رُصدت على معصم سموّ ولي عهد عجمان.', 'Borne on the wrist of His Highness the Crown Prince of Ajman.'), 1850, '400 30px Amiri', gold);
    const blob = await new Promise(r => c.toBlob(r, 'image/jpeg', .92)), a = document.createElement('a');
    a.href = URL.createObjectURL(blob); a.download = `majlis-${w.slug}.jpg`; document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 4000);
    return blob.size;
  }
  window.museumStory = story;
  const after = window.museumAfterDetail;
  window.museumAfterDetail = w => { after && after(w); const copy = $('.sheet-copy'); if (!copy || $('#storyKeep')) return;
    const b = document.createElement('button'); b.type = 'button'; b.className = 'link story-keep'; b.id = 'storyKeep'; b.textContent = say('احفظوها صورةً للقصص', 'Keep it as a Story picture');
    b.onclick = () => story(state.selected).catch(() => { b.textContent = say('تعذّر حفظ الصورة', 'The picture could not be made'); }); (copy.querySelector('.eye') || copy.querySelector('.story'))?.after(b); };
  new MutationObserver(() => { if (state.all.length) draw(); }).observe(document.documentElement, { attributes: true, attributeFilter: ['lang'] });
  // Wait for the ledger, including a visitor's retry after a failed request.
  const ready = () => { if (state.all.length) draw(); };
  $('#retry')?.addEventListener('click', () => ledger().then(ready));
  ledger().then(ready);
})();
