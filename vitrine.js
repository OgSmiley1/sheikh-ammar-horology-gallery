// In Your Hands — page logic. The 3D engine is /vitrine3d.js (scripts/vitrine3d.src.js).
// Only pieces with a photograph of His Highness wearing them (wornClaim) are shown;
// each caption carries that photograph, per the owner's directive of 24 Sept 2026.
import { mount, PIECES } from '/sheikh-ammar-horology-gallery/vitrine3d.js';
import { LESSONS } from '/sheikh-ammar-horology-gallery/lessons.js';

const $ = id => document.getElementById(id);
const MAISON_AR = { 'Patek Philippe': 'باتيك فيليب', 'Audemars Piguet': 'أوديمار بيغيه', 'Rolex': 'رولكس', 'Richard Mille': 'ريتشارد ميل', 'F.P. Journe': 'إف. بي. جورن' };
// rail thumbnails, pre-rendered from the same models (literal paths, so the verifier sees them)
const THUMBS = { 'royal-oak-tourbillon': '/sheikh-ammar-horology-gallery/assets/vitrine/royal-oak-tourbillon.webp', nautilus: '/sheikh-ammar-horology-gallery/assets/vitrine/nautilus.webp', 'royal-oak': '/sheikh-ammar-horology-gallery/assets/vitrine/royal-oak.webp', 'paul-newman': '/sheikh-ammar-horology-gallery/assets/vitrine/paul-newman.webp', pepsi: '/sheikh-ammar-horology-gallery/assets/vitrine/pepsi.webp', 'rm-67-02': '/sheikh-ammar-horology-gallery/assets/vitrine/rm-67-02.webp' };
// The specification sheet, in the register of the maisons' own catalogues. Only what the
// photographs and the ledger establish is stated; nothing is inferred.
const SPECS = {
  'royal-oak-tourbillon': {
    size: ['41 مم', '41 mm'], material: ['تيتانيوم', 'Titanium'],
    dial: ['ميناء بلون السلمون مزيّن بنقش غيوشيه على هيئة شبكة متدرّجة. أرقام عربية مشرقية مثبتة. عقربا ساعات ودقائق مصقولان. فتحة عند موضع الساعة 6 تكشف التوربيون.', 'Salmon dial with a graduated grid guilloché. Applied Eastern Arabic numerals. Polished hour and minute hands. An aperture at 6 o’clock reveals the tourbillon.'],
    functions: ['ساعات، دقائق، توربيون', 'Hours, minutes, tourbillon'],
    bracelet: ['سوار مدمج من التيتانيوم', 'Integrated titanium bracelet'] },
  nautilus: {
    size: ['40 مم', '40 mm'], material: ['فولاذ مقاوم للصدأ', 'Stainless steel'],
    dial: ['ميناء أخضر زيتوني بتدرّج أشعة الشمس ونقش أفقي بارز. علامات ساعات مثبتة ومضيئة. إطار مرصّع بألماس بقطع الباغيت. فتحة للتاريخ عند موضع الساعة 3.', 'Olive-green sunburst dial with horizontal embossing. Applied luminous hour markers. Baguette-diamond bezel. Date aperture at 3 o’clock.'],
    functions: ['ساعات، دقائق، ثوانٍ، تاريخ', 'Hours, minutes, seconds, date'],
    bracelet: ['سوار من الفولاذ', 'Steel bracelet'] },
  'royal-oak': {
    dial: ['ميناء بلون السلمون مزيّن بنقش «بوتيت تابيسري». علامات ساعات مثبتة. فتحة للتاريخ عند موضع الساعة 3.', 'Salmon dial with Petite Tapisserie pattern. Applied hour markers. Date aperture at 3 o’clock.'],
    functions: ['ساعات، دقائق، تاريخ', 'Hours, minutes, date'], bracelet: ['سوار مدمج', 'Integrated bracelet'] },
  'paul-newman': {
    dial: ['ميناء «إكزوتيك» أسود بمسار دقائق كريمي وثلاثة عدّادات. إطار من الفولاذ بمقياس سرعة.', '“Exotic” black dial with a cream minute track and three counters. Steel tachymeter bezel.'],
    functions: ['ساعات، دقائق، ثوانٍ صغيرة، كرونوغراف', 'Hours, minutes, small seconds, chronograph'], bracelet: ['حزام من جلد التمساح (أزرق داكن)', 'Alligator strap (dark blue)'] },
  pepsi: {
    dial: ['ميناء أسود لامع. إطار دوّار بحلقة خزفية حمراء وزرقاء مدرّجة على 24 ساعة. عقرب توقيت ثانٍ باللون الأحمر. فتحة للتاريخ عند موضع الساعة 3.', 'Glossy black dial. Rotatable bezel with a red-and-blue 24-hour ceramic insert. Red second-time-zone hand. Date aperture at 3 o’clock.'],
    functions: ['ساعات، دقائق، ثوانٍ، تاريخ، توقيت ثانٍ', 'Hours, minutes, seconds, date, second time zone'], bracelet: ['سوار «جوبيلي»', 'Jubilee bracelet'] },
  'rm-67-02': {
    dial: ['علبة على شكل برميل. حركة هيكلية مفرّغة ظاهرة عبر الكريستال السافيري.', 'Tonneau case. Skeletonised movement visible through the sapphire crystal.'],
    functions: ['ساعات، دقائق', 'Hours, minutes'], bracelet: ['حزام نسيجي مرن', 'Elastic textile strap'] }
};
const ar = () => document.documentElement.lang !== 'en';
const digits = s => ar() ? String(s).replace(/[0-9]/g, d => '٠١٢٣٤٥٦٧٨٩'[d]) : String(s);
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;

function webgl() { try { const c = document.createElement('canvas'); return !!(c.getContext('webgl2') || c.getContext('webgl')); } catch { return false; } }

function film() {
  const v = $('vFilm'), b = $('vFilmPause'); if (!v || !b) return;
  if (reduced) { v.removeAttribute('autoplay'); v.pause(); }
  const sync = () => { const on = !v.paused; b.textContent = on ? '❚❚' : '▶'; b.setAttribute('aria-pressed', String(!on)); const l = on ? (ar() ? 'إيقاف الفيلم مؤقتًا' : 'Pause the film') : (ar() ? 'تشغيل الفيلم' : 'Play the film'); b.setAttribute('aria-label', l); };
  let held = reduced;
  b.onclick = () => { held = !v.paused; held ? v.pause() : v.play(); };
  v.addEventListener('play', sync); v.addEventListener('pause', sync); sync();
  new IntersectionObserver(es => { if (!es[es.length - 1].isIntersecting) v.pause(); else if (!held) v.play().catch(() => {}); }).observe(v);
}
film();

async function start() {
  const stage = $('vStage'), rail = $('vRail'), veil = $('vVeil');
  if (!webgl()) { veil.textContent = ar() ? 'يتطلّب هذا العرض متصفحًا يدعم WebGL.' : 'This view requires a browser with WebGL.'; veil.removeAttribute('aria-hidden'); return; }
  const ledger = await (window.museumLedger ? window.museumLedger() : fetch('/sheikh-ammar-horology-gallery/watches.json').then(r => r.json()).then(d => d.watches));
  const pieces = PIECES.map(p => ({ ...p, w: ledger.find(w => w.id === p.id) })).filter(p => p.w && p.w.wornClaim === true && p.w.royalImage);
  if (!pieces.length) return;

  let index = Math.max(0, pieces.findIndex(p => p.w.slug === decodeURIComponent(location.hash.slice(1))));
  let step = -1, readout = '', shown = []; // the lesson, when one is open
  const room = $('vitrine'), panel = $('vLesson'), labels = $('vLabels');
  const viewer = mount(stage, { background: 0xf6f3ee, reduced, onFrame: () => follow(), onAct: n => { if (n === 'home') viewer.home(); else { viewer.act(n, 1); sync(); } } });
  window.__vitrine = viewer; // for the rendered tests

  rail.innerHTML = pieces.map((p, i) => `<button type="button" data-i="${i}"><img src="${THUMBS[p.key]}" alt="" width="120" height="168" decoding="async"></button>`).join('');
  rail.addEventListener('click', e => { const b = e.target.closest('button[data-i]'); if (b) select(+b.dataset.i, true); });
  rail.addEventListener('keydown', e => {
    const step = { ArrowDown: 1, ArrowUp: -1, ArrowRight: ar() ? -1 : 1, ArrowLeft: ar() ? 1 : -1 }[e.key];
    if (step) { e.preventDefault(); select((index + step + pieces.length) % pieces.length, true); rail.querySelectorAll('button')[index].focus(); }
  });

  function caption() {
    const p = pieces[index], w = p.w, name = ar() ? w.nameAr : w.nameEn;
    $('vMaison').textContent = ar() ? (MAISON_AR[w.brand] || w.brand) : w.brand;
    $('vTitle').textContent = name;
    const S = SPECS[p.key] || {}, L = ar() ? 0 : 1, size = digits(S.size?.[L] || (ar() ? w.caseSizeAr : w.caseSizeEn)), mat = S.material?.[L] || (ar() ? w.materialAr : w.materialEn);
    $('vRef').textContent = [w.referenceNumber, [size, mat].filter(Boolean).join(' - ')].filter(Boolean).join(' · ');
    const rows = [[['الرقم المرجعي', 'Reference'], w.referenceNumber], [['القطر', 'Diameter'], size], [['المادة', 'Material'], mat], [['وصف الميناء', 'Dial'], S.dial?.[L] && digits(S.dial[L])], [['الوظائف', 'Functions'], S.functions?.[L]], [['مادة السوار', 'Bracelet'], S.bracelet?.[L]], [['سنة الإصدار', 'Year'], w.yearReleased && digits(w.yearReleased)]];
    $('vSpecs').innerHTML = rows.filter(r => r[1]).map(([k, v]) => `<div><dt>${k[L]}</dt><dd${k[1] === 'Reference' ? ' dir="ltr"' : ''}>${String(v).replace(/[<&]/g, c => c === '<' ? '&lt;' : '&amp;')}</dd></div>`).join('');
    const img = $('vWornImg'); img.src = w.royalImage; img.alt = ar() ? `صاحب السمو مرتديًا ساعة ${name}` : `His Highness wearing the ${name}`;
    if (w.royalSrcset?.webp) { img.srcset = w.royalSrcset.webp; img.sizes = '96px'; }
    $('vRecord').dataset.openSlug = w.slug;
    rail.querySelectorAll('button').forEach((b, i) => {
      const pw = pieces[i].w; b.setAttribute('aria-label', `${ar() ? (MAISON_AR[pw.brand] || pw.brand) : pw.brand} — ${ar() ? pw.nameAr : pw.nameEn}`);
      b.setAttribute('aria-current', String(i === index));
    });
    stage.querySelector('canvas')?.setAttribute('aria-label', ar() ? `نموذج ثلاثي الأبعاد لساعة ${name}. اسحبوا لتدويرها.` : `3D model of the ${name}. Drag to turn it.`);
  }
  // ——— the lesson: the watch and the words share one screen, and the watch does what is described
  const beside = () => viewer.aside(innerWidth < 1000 && step < 0 || innerWidth <= 760 ? 0 : (ar() ? 1 : -1) * (step < 0 ? .06 : .16)); // the watch makes room for the words
  const lesson = () => LESSONS[pieces[index].key];
  const tools = { viewer, ar, digits };
  const esc = s => String(s).replace(/[<&]/g, c => c === '<' ? '&lt;' : '&amp;');
  function sync() { if (step < 0) return; const s = lesson()[step]; panel.querySelectorAll('[data-act]').forEach(b => { const a = s.acts[+b.dataset.act], on = a.on ? !!a.on(tools) : null; if (on !== null) b.setAttribute('aria-pressed', String(on)); const l = a.label(tools)[ar() ? 0 : 1]; if (b.textContent !== l) b.textContent = l; }); }
  function follow() { // names stay on their parts while the watch turns
    if (step < 0) return;
    const s = lesson()[step], r = s.read && s.read(tools); if (r != null && r !== readout) { readout = r; const o = panel.querySelector('.v-read'); if (o) o.textContent = r; }
    const [w, h] = viewer.size; let k = 0;
    for (const { el, dot, d } of shown) {
      const raw = typeof d.at === 'string' ? viewer.model.anchors[d.at]() : d.at, [x, y] = viewer.project(raw, d.layer), ox = d.lane ? 0 : (d.dx || 0), W = el.offsetWidth / 2 + 6;
      let ly = d.lane ? (d.lane > 0 ? 8 + (d.lane - 1) * 30 : h - 34 + (d.lane + 1) * 30) : y + (d.dy || -44), lx = Math.max(W, Math.min(w - W, x + ox)); ly = Math.max(4, Math.min(h - 30, ly));
      el.style.transform = `translate(${lx - el.offsetWidth / 2}px,${ly}px)`; const y2 = ly < y ? ly + 26 : ly, x2 = lx, L = Math.hypot(x2 - x, y2 - y);
      dot.style.transform = `translate(${x}px,${y}px) rotate(${Math.atan2(y2 - y, x2 - x)}rad)`; dot.style.width = L + 'px'; k++;
    }
  }
  function draw(focus) {
    const L = ar() ? 0 : 1, all = lesson(), s = all[step]; readout = '';
    panel.innerHTML = `<div class="v-lesson-bar"><p class="v-count">${digits(step + 1)} / ${digits(all.length)}</p><button type="button" data-go="-1" ${step ? '' : 'disabled'} aria-label="${L ? 'Previous' : 'السابق'}">${L ? '←' : '→'}</button><button type="button" data-go="1" ${step < all.length - 1 ? '' : 'disabled'} aria-label="${L ? 'Next' : 'التالي'}">${L ? '→' : '←'}</button><button type="button" data-go="0" aria-label="${L ? 'Close' : 'إغلاق'}">×</button></div><h3 id="vLessonTitle" tabindex="-1">${esc(s.title[L])}</h3><p class="v-say">${esc(digits(s.text[L]))}</p>${s.read ? '<p class="v-read" role="status" aria-live="off"></p>' : ''}<div class="v-acts">${(s.acts || []).map((a, i) => `<button type="button" data-act="${i}"></button>`).join('')}</div>`;
    labels.replaceChildren(); shown = (s.labels || []).map(d => { const el = document.createElement('span'), dot = document.createElement('i'); el.textContent = digits(d.name[L]); labels.append(dot, el); return { el, dot, d }; });
    sync(); follow(); if (focus) panel.querySelector('h3').focus({ preventScroll: true });
  }
  function teach(i) {
    if (step >= 0) lesson()[step].leave?.(tools);
    const first = step < 0; step = i; panel.hidden = false; room.classList.add('is-lesson'); $('vHow').setAttribute('aria-expanded', 'true');
    const s = lesson()[i], wide = innerWidth > 760; beside(); viewer.look({ ...s.view, zoom: s.view.zoom * (wide ? 1 : s.view.phone || 1) }); draw(true); s.enter?.(tools); sync();
    if (first) { $('vHint').classList.add('is-gone'); room.scrollIntoView({ block: 'start', behavior: reduced ? 'auto' : 'smooth' }); }
  }
  function quit(focus) { if (step < 0) return; lesson()[step].leave?.(tools); step = -1; shown = []; labels.replaceChildren(); panel.hidden = true; room.classList.remove('is-lesson'); $('vHow').setAttribute('aria-expanded', 'false'); beside(); viewer.model.reset?.(); viewer.realTime(); viewer.home(); if (focus) $('vHow').focus({ preventScroll: true }); }
  $('vHow').onclick = () => teach(0);
  panel.addEventListener('click', e => { const g = e.target.closest('[data-go]'), a = e.target.closest('[data-act]'); if (g) +g.dataset.go ? teach(step + +g.dataset.go) : quit(true); if (a) { lesson()[step].acts[+a.dataset.act].run(tools); sync(); } });
  room.addEventListener('keydown', e => { if (e.key === 'Escape' && step >= 0) quit(true); });
  tools.sync = sync;

  async function select(i, user) {
    quit(); index = i; stage.classList.add('is-changing');
    await new Promise(r => setTimeout(r, reduced || !user ? 0 : 180));
    await viewer.show(pieces[i], { intro: !reduced });
    stage.classList.remove('is-changing'); caption();
    if (user) history.replaceState(null, '', '#' + pieces[i].w.slug);
  }

  $('vZoomIn').onclick = () => viewer.zoomBy(1 / 1.3);
  $('vZoomOut').onclick = () => viewer.zoomBy(1.3);
  $('vHome').onclick = () => viewer.home();
  stage.addEventListener('pointerdown', () => $('vHint').classList.add('is-gone'), { once: true });
  new MutationObserver(() => { caption(); beside(); if (step >= 0) draw(); }).observe(document.documentElement, { attributes: true, attributeFilter: ['lang'] });

  addEventListener('resize', beside); beside();
  await select(index, false);
  stage.classList.add('is-ready');
}
start().catch(err => { console.error(err); const v = $('vVeil'); if (v) { v.textContent = ar() ? 'تعذّر تحميل العرض.' : 'The view could not be loaded.'; v.removeAttribute('aria-hidden'); } });
