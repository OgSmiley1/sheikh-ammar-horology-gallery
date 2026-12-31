'use strict';
// Sheikh Ammar bin Humaid Al Nuaimi — the horological collection. One runtime for every page.
// Static copy is bilingual in the markup (data-ar / data-en); this file swaps it,
// renders the collection from /watches.json, and runs the detail sheet, the
// screening room and the exhibition. Arabic is the default language.

const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
const reduceMotion = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
const page = document.body.dataset.page;
const state = { ar: true, all: [], filter: 'all', query: '', list: [], selected: null, view3d: null, loading: true, error: false };
try { state.ar = localStorage.getItem('museum-language') !== 'en'; } catch {}

const words = {
  ar: {
    all: 'جميع الدور', explore: 'اكتشف القطعة', loading: 'جارٍ فتح المجموعة…',
    empty: 'لم نجد قطعة بهذه الكلمات. جرّب اسم الدار أو رقم المرجع.',
    failure: 'تعذّر فتح المجموعة. يُرجى المحاولة مرة أخرى.',
    count: (n, total) => `${n} من ${total} قطعة`,
    zoom: 'تكبير الصورة', zoomOut: 'تصغير الصورة', zoomHint: 'اضغط على الصورة للتكبير، واسحبها لتحريكها',
    views: 'صور القطعة', withHim: 'مع سموّه', makerPhoto: 'المرجع نفسه، من تصوير',
    view3d: 'عرض ثلاثي الأبعاد', viewPhoto: 'العودة إلى الصورة', s3wait: 'يُحضَّر النموذج الثلاثي الأبعاد، والصورة باقية حتى يكتمل…', s3none: 'تعذّر عرض النموذج الثلاثي الأبعاد على هذا الجهاز، فبقيت الصورة.', s3retry: 'أعيدوا المحاولة', s3cancel: 'إلغاء', eye: 'عين المقتني', eyeLook: 'تأمّلوا ما تصفه', eyeBack: 'العودة إلى الصورة السابقة', undoc: 'غير موثّق', zoomIn3d: 'تكبير', zoomOut3d: 'تصغير', reset3d: 'إعادة الوضع',
    hint3d: 'اسحب لتدوير الساعة، وباعد بين إصبعيك لتكبيرها، وانقر مرتين للعودة.',
    note3d: 'نموذجٌ ثلاثي الأبعاد أعدّه المتحف للدراسة، وليس ملف الدار الصانعة.',
    reference: 'المرجع', material: 'مادة العلبة', movement: 'العيار / الحركة', caseSize: 'أبعاد العلبة',
    powerReserve: 'احتياطي الطاقة', complications: 'التعقيدات', yearReleased: 'عام طرح الطراز',
    editorialRecord: 'عن هذه الساعة', technicalRecord: 'السجل التقني', understandCraft: 'اكتشف العيار والتعقيدات', essayTitle: 'تعقيداتها، بكلماتٍ واضحة',
    pairedPhotograph: 'سموّه مرتديًا هذه الساعة.',
    pairedPortrait: 'صورة رسمية لسموّه، تُعرض إلى جانب القطعة.',
    royalAlt: w => `سمو الشيخ عمّار بن حميد النعيمي — ${w}`,
    open: 'افتح القائمة', close: 'أغلق القائمة', lang: 'Switch to English',
    pause: 'إيقاف مؤقت', resume: 'متابعة', tourPlay: 'جولة تلقائية', tourPause: 'إيقاف الجولة',
    tmNow: 'الآن — بتوقيت عجمان', tmUndated: 'بلا عام طرح موثّق', tmThisYear: 'طُرح طرازها في هذا العام',
    tmNone: 'لا قطعة في المجموعة طُرح طرازها في هذا العقد.', tmUndatedNote: 'قطعٌ لم يُسجَّل عام طرح طرازها في سجل المجموعة.',
    tmCount: n => n === 1 ? 'قطعة واحدة' : n === 2 ? 'قطعتان' : n <= 10 ? `${indic(n)} قطع` : `${indic(n)} قطعة`,
    tmValue: (y, era, n) => `${indic(y)} — ${era}، ${n}`,
    craftGuide: 'تأمّل القطعة',
    image: 'تعذّر عرض الصورة', ajman: 'الوقت في عجمان',
    invite: n => `بدعوةٍ خاصة · ${n}`, edition: n => `نسخةٌ خاصة، أُعدّت خصيصاً · ${n}`,
    todayOf: (h, g) => `${h} — ${g}`, dialOpen: 'اكتشف القطعة', dialYear: 'عام الطراز'
  },
  en: {
    all: 'All maisons', explore: 'Discover the timepiece', loading: 'Opening the collection…',
    empty: 'No timepiece matches those words. Try a maison or a reference number.',
    failure: 'The collection could not be opened. Please try again.',
    count: (n, total) => `${n} of ${total} timepieces`,
    zoom: 'Enlarge image', zoomOut: 'Reduce image', zoomHint: 'Select the image to enlarge it, then drag to move it',
    views: 'Views of the timepiece', withHim: 'With him', makerPhoto: 'The same reference, photographed by',
    view3d: 'View in 3D', viewPhoto: 'Back to the photograph', s3wait: 'Preparing the 3D model; the photograph stays until it is ready…', s3none: 'The 3D model could not be shown on this device, so the photograph remains.', s3retry: 'Try again', s3cancel: 'Cancel', eye: 'The collector’s eye', eyeLook: 'See what it describes', eyeBack: 'Back to the previous view', undoc: 'Not documented', zoomIn3d: 'Zoom in', zoomOut3d: 'Zoom out', reset3d: 'Reset the view',
    hint3d: 'Drag to turn the watch, pinch to zoom, double-tap to return.',
    note3d: 'A three-dimensional study prepared by the museum — not the maison’s own file.',
    reference: 'Reference', material: 'Case material', movement: 'Calibre', caseSize: 'Case dimensions',
    powerReserve: 'Power reserve', complications: 'Complications', yearReleased: 'Year of introduction',
    editorialRecord: 'The story of the timepiece', technicalRecord: 'Technical record', understandCraft: 'Explore the calibre and complications', essayTitle: 'The complications, explained',
    pairedPhotograph: 'His Highness wearing this timepiece.',
    pairedPortrait: 'An official portrait of His Highness, presented beside the timepiece.',
    royalAlt: w => `His Highness Sheikh Ammar bin Humaid Al Nuaimi — ${w}`,
    open: 'Open menu', close: 'Close menu', lang: 'التبديل إلى العربية',
    pause: 'Pause', resume: 'Resume', tourPlay: 'Guided tour', tourPause: 'Pause the tour',
    tmNow: 'Now — Ajman time', tmUndated: 'Undated', tmThisYear: 'Model introduced this year',
    tmNone: 'No piece in the collection was introduced in this decade.', tmUndatedNote: 'Pieces whose model year is not recorded in the collection ledger.',
    tmCount: n => n === 1 ? 'one piece' : `${n} pieces`,
    tmValue: (y, era, n) => `${y} — ${era}, ${n}`,
    craftGuide: 'Look closer',
    image: 'Image unavailable', ajman: 'Time in Ajman',
    invite: n => `A private invitation · ${n}`, edition: n => `A private edition, prepared for ${n}`,
    todayOf: (h, g) => `${h} — ${g}`, dialOpen: 'Discover the timepiece', dialYear: 'Model year'
  }
};
// Register reminders for editors: Haute Horlogerie, craftsmanship, horological heritage;
// الميناء، التعقيدات، العيار / الحركة.
const t = k => words[state.ar ? 'ar' : 'en'][k];
const esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const local = (w, k) => w[k + (state.ar ? 'Ar' : 'En')] || w[k] || '';
const indic = v => String(v).replace(/[0-9]/g, d => '٠١٢٣٤٥٦٧٨٩'[d]);
// Arabic-Indic numerals for Arabic text, but a calibre or reference code (CH 29-535 PS Q,
// 240 Q, RMAC4) stays exactly as the maison writes it, isolated left-to-right.
const indicText = v => String(v).replace(/[A-Z0-9][A-Z0-9./ -]*[A-Z0-9]|[0-9]/g, (m, i, s) => /[A-Z]/.test(m) || (/^\d{3,4}([.-]\d)?$/.test(m) && /عيار( رولكس)? $/.test(s.slice(0, i))) ? `\u2066${m}\u2069` : indic(m.replace(/(\d)\.(\d)/g, '$1٫$2')));

const maisonAr = {
  'Patek Philippe': 'باتيك فيليب', 'Audemars Piguet': 'أوديمار بيغيه', 'Rolex': 'رولكس',
  'Richard Mille': 'ريتشارد ميل', 'F.P. Journe': 'إف بي جورن', 'H. Moser & Cie': 'إتش موزر وشركاه',
  'Artisans de Genève': 'أرتيزان دو جنيف', 'Lederer': 'ليديرير', 'Xhevdet Rexhepi': 'جفدت ريجبي',
  'Cartier': 'كارتييه', 'Akrivia': 'أكريفيا', 'Simon Brette': 'سيمون بريت'
};
const maison = w => state.ar ? (maisonAr[w.brand] || w.brand) : w.brand;
const reference = w => local(w, 'reference') || w.referenceNumber || '';
const royalImage = w => w.royalImage || w.displayImage;
// a phone downloads a phone's image: AVIF where the browser takes it, WebP otherwise,
// each at 400 or 800 px by the slot it fills (build-variants.mjs writes royalSrcset)
function royalPic(w, attrs, sizes) {
  const set = w.royalSrcset, src = esc(royalImage(w));
  if (!set) return `<img src="${src}" ${attrs}>`;
  return `<picture>${set.avif ? `<source type="image/avif" srcset="${esc(set.avif)}" sizes="${sizes}">` : ''}<img src="${src}" srcset="${esc(set.webp)}" sizes="${sizes}" ${attrs}></picture>`;
}

// ————— language —————
function applyLanguage() {
  const ar = state.ar;
  document.documentElement.lang = ar ? 'ar' : 'en';
  document.documentElement.dir = ar ? 'rtl' : 'ltr';
  $$('[data-ar][data-en]').forEach(el => {
    const v = el.getAttribute(ar ? 'data-ar' : 'data-en');
    if (el.hasAttribute('data-html')) el.innerHTML = v; else el.textContent = v;
  });
  const title = $('title');
  if (title?.dataset.ar) document.title = ar ? title.dataset.ar : title.dataset.en;
  $$('[data-label-ar]').forEach(el => el.setAttribute('aria-label', el.getAttribute(ar ? 'data-label-ar' : 'data-label-en')));
  $$('[data-alt-ar]').forEach(el => el.alt = el.getAttribute(ar ? 'data-alt-ar' : 'data-alt-en'));
  $$('[data-placeholder-ar]').forEach(el => el.placeholder = el.getAttribute(ar ? 'data-placeholder-ar' : 'data-placeholder-en'));
  $$('time[data-year]').forEach(el => el.textContent = ar ? indic(el.dataset.year) : el.dataset.year);
  $$('#lang,#detailLang').forEach(b => {
    b.textContent = ar ? 'EN' : 'عربي';
    b.lang = ar ? 'en' : 'ar';
    b.setAttribute('aria-label', t('lang'));
  });
  syncMenuLabel();
  renderAll();
  if ($('#detail')?.open) {
    const w = state.selected, old = $('#zoom');
    const i = Number($('#views [aria-pressed=true]')?.dataset.view || 0);
    const view = w && i ? viewsOf(w)[i-1] : null;
    const scroll = ['#detailBody','.sheet-copy','.sheet-visual'].map(q => [q, $(q)?.scrollTop || 0]);
    renderDetail();
    if (w && !state.view3d && state.selected?.id === w.id) {
      const idx = view ? viewsOf(w).indexOf(view) + 1 : 0;
      if (idx) showView(w, idx);
      const z = $('#zoom');
      if (z && (!i || idx) && old?.getAttribute('aria-pressed') === 'true') {
        for (const prop of ['--zx','--zy']) z.style.setProperty(prop, old.style.getPropertyValue(prop));
        z.setAttribute('aria-pressed','true');
        z.setAttribute('aria-label',t('zoomOut'));
      }
      for (const [q,y] of scroll) { const el = $(q); if (el) el.scrollTop = y; }
    }
  }
  updateScreenButtons();
  if (page === 'exhibition') showStop(tour.index, false);
  tickClock();
}
function changeLanguage() {
  state.ar = !state.ar;
  try { localStorage.setItem('museum-language', state.ar ? 'ar' : 'en'); } catch {}
  applyLanguage();
}

// ————— masthead & menu —————
function setMenu(open) {
  const menu = $('#siteMenu'), btn = $('#menu');
  if (!menu || !btn) return;
  menu.classList.toggle('open', open);
  document.body.classList.toggle('menu-open', open);
  btn.setAttribute('aria-expanded', String(open));
  syncMenuLabel();
  if (open) menu.querySelector('a')?.focus({ preventScroll: true });
}
function syncMenuLabel() {
  const btn = $('#menu');
  if (btn) btn.setAttribute('aria-label', t(btn.getAttribute('aria-expanded') === 'true' ? 'close' : 'open'));
}
function initMasthead() {
  const head = $('#masthead'), hero = $('.hero, .living');
  if (!head || !hero || !('IntersectionObserver' in window)) { head?.classList.remove('over'); return; }
  new IntersectionObserver(([e]) => head.classList.toggle('over', e.isIntersecting), { rootMargin: '-72px 0px 0px 0px' }).observe(hero);
}

// ————— Ajman time —————
function ajmanNow() {
  const parts = new Intl.DateTimeFormat('en-GB', { timeZone: 'Asia/Dubai', hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: false }).formatToParts(new Date());
  const get = k => Number(parts.find(p => p.type === k)?.value || 0);
  return { h: get('hour') % 24, m: get('minute'), s: get('second') };
}
const fmt = (opts, cal = '') => new Intl.DateTimeFormat((state.ar ? 'ar-AE-u-nu-arab' : 'en-GB') + (cal ? (state.ar ? '-ca-' : '-u-ca-') + cal : ''), { timeZone: 'Asia/Dubai', ...opts });
function datesToday() {
  const now = new Date();
  return {
    hijri: fmt({ day: 'numeric', month: 'long', year: 'numeric' }, 'islamic-umalqura').format(now),
    greg: fmt({ weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }).format(now)
  };
}
function tickClock() {
  const { h, m, s } = ajmanNow();
  const band = $('#bandTime');
  if (band) {
    const pad2 = n => String(n).padStart(2, '0'), text = `${pad2(h)}:${pad2(m)}:${pad2(s)}`;
    band.textContent = state.ar ? indic(text) : text;
    band.dateTime = text;
    if (!band.dataset.lang || band.dataset.lang !== String(state.ar) || s === 0) {
      const d = datesToday();
      $('#bandHijri').textContent = d.hijri;
      $('#bandDate').textContent = d.greg;
      band.dataset.lang = String(state.ar);
    }
  }
  const pad = n => String(n).padStart(2, '0');
  const label = $('#ajmanTime');
  if (label) label.textContent = `${t('ajman')} · ${state.ar ? indic(pad(h) + ':' + pad(m)) : pad(h) + ':' + pad(m)}`;
  if (s === 0 && !window.museumSunHeld) setLight();
  // under reduced motion the time machine's hands step once a second from here
  if (reduceMotion() && !TM.travelling) tmLive();
}

// ————— the light: shadows follow the sun over Ajman —————
// The sun's true height and bearing (the Astronomical Almanac's short formula, good to about a
// hundredth of a degree), read as a visitor facing south would see it: morning light from the left.
const AJMAN = [25.4052, 55.5136], RAD = Math.PI / 180;
function sunAt(ms) {
  const { sin, cos, asin, atan2 } = Math, d = ms / 864e5 - 10957.5, g = (357.529 + .98560028 * d) * RAD;
  const l = (280.459 + .98564736 * d + 1.915 * sin(g) + .02 * sin(2 * g)) * RAD, e = 23.439 * RAD, lat = AJMAN[0] * RAD;
  const dec = asin(sin(e) * sin(l)), h = ((18.697374558 + 24.06570982441908 * d) * 15 + AJMAN[1]) * RAD - atan2(cos(e) * sin(l), cos(l));
  return { alt: asin(sin(lat) * sin(dec) + cos(lat) * cos(dec) * cos(h)) / RAD, az: (atan2(-sin(h) * cos(dec), sin(dec) * cos(lat) - cos(dec) * cos(h) * sin(lat)) / RAD + 360) % 360 };
}
function setLight(ms = Date.now(), on = document.documentElement) {
  const { alt, az } = sunAt(ms), up = alt > -.833, root = document.documentElement, high = Math.sin(Math.max(0, alt) * RAD), light = up ? 'day' : 'night';
  // after sunset a lamp stands above and a little to the left, and the shadows shorten
  const v = up ? { sx: Math.sin(az * RAD) * (1.35 - high), sy: .3 + high * .75, warm: Math.max(0, 1 - alt / 32), day: .35 + .65 * high, az } : { sx: .3, sy: .8, warm: .35, day: 0, az: 125 };
  for (const k in v) on.style.setProperty('--' + k, v[k].toFixed(3));
  if (root.dataset.light !== light) root.dataset.light = light;
}

// ————— cards —————
function royalFigure(w, { lot = false, loading = 'lazy' } = {}) {
  const n = state.all.indexOf(w) + 1;
  return `<figure class="royal">${lot ? `<span class="lot" dir="ltr">${state.ar ? indic(String(n).padStart(2, '0')) : String(n).padStart(2, '0')}</span>` : ''}${royalPic(w, `alt="${esc(t('royalAlt')(local(w, 'name')))}" width="800" height="800" loading="${loading}" decoding="async"`, '(max-width: 619px) 92vw, (max-width: 1039px) 46vw, 400px')}</figure>`;
}
function card(w, opts = {}) {
  return `<article class="piece${opts.reveal ? ' reveal' : ''}"><button type="button" class="card" data-watch="${esc(w.slug)}" aria-label="${esc(t('explore') + ' — ' + local(w, 'name'))}">${royalFigure(w, { lot: opts.lot, loading: opts.loading })}<div class="meta"><span class="maison">${esc(maison(w))}</span><h3>${esc(local(w, 'name'))}</h3><span class="ref" dir="ltr">${esc(reference(w))}</span><span class="discover">${esc(t('explore'))}</span></div></button></article>`;
}
const bySlug = slug => state.all.find(w => w.slug === slug);
document.addEventListener('click', e => {
  const b = e.target.closest('[data-open-slug]');
  if (!b) return;
  const slugs = [...document.querySelectorAll('[data-open-slug]')].map(x => x.dataset.openSlug);
  const w = bySlug(b.dataset.openSlug);
  if (w) { state.list = slugs.map(bySlug).filter(Boolean); openDetail(w); }
});
const FEATURED = ['rolex-6100-chinese-dragon-cloisonne', 'patek-philippe-perpetual-calendar-5270p-green', 'patek-philippe-nautilus-perpetual-calendar-5740'];

function renderFeatured() {
  const grid = $('#featuredGrid');
  if (!grid || state.loading) return;
  grid.innerHTML = FEATURED.map(bySlug).filter(Boolean).map(w => card(w, { loading: 'eager' })).join('');
  grid.setAttribute('aria-busy', 'false');
}
function renderFilters() {
  const box = $('#filters');
  if (!box) return;
  const brands = ['all', ...new Set(state.all.map(w => w.brand))];
  box.innerHTML = brands.map(b => `<button type="button" class="filter" data-brand="${esc(b)}" aria-pressed="${state.filter === b}">${esc(b === 'all' ? t('all') : (state.ar ? maisonAr[b] || b : b))}</button>`).join('');
}
function renderGrid() {
  const grid = $('#grid');
  if (!grid) return;
  if (state.loading) return;
  const q = state.query.toLocaleLowerCase().trim();
  const shown = state.all.filter(w => (state.filter === 'all' || w.brand === state.filter) &&
    (!q || [w.nameAr, w.nameEn, w.referenceNumber, w.brand, maisonAr[w.brand]].join(' ').toLocaleLowerCase().includes(q)) &&
    (!window.museumFacet || window.museumFacet(w)));   // complication, case, decade, path (museum-plus.js)
  state.gridList = shown;
  if (!$('#detail')?.open) state.list = shown; // an open folio can be walking an ordered Majlis tour
  grid.setAttribute('aria-busy', 'false');
  grid.innerHTML = state.error ? `<p class="empty">${esc(t('failure'))}</p>`
    : shown.length ? shown.map(w => card(w, { lot: page === 'collection' })).join('') : `<p class="empty">${esc(t('empty'))}</p>`;
  const count = $('#resultCount');
  if (count) count.textContent = state.error ? '' : state.ar ? indic(t('count')(shown.length, state.all.length)) : t('count')(shown.length, state.all.length);
  const retry = $('#retry');
  if (retry) retry.hidden = !state.error;
}
function renderMaisons() {
  const list = $('#maisons');
  if (!list || state.loading) return;
  list.innerHTML = [...new Set(state.all.map(w => w.brand))].map(b => `<li>${esc(state.ar ? maisonAr[b] || b : b)}</li>`).join('');
}
function renderAll() {
  renderFilters(); renderGrid(); renderFeatured(); renderMaisons(); buildFrames(); buildReel(); renderToday(); renderDial(); renderGuest(); renderTimeMachine(); renderCrowns(); renderHotspotNumbers();  buildProcession(); window.museumHour?.();
  observeReveals();
  window.museumAfterRender?.();
}

// ————— detail sheet —————
const COMPLICATIONS = [
  ['chronograph', 'Chronograph', 'الكرونوغراف', /chronograph|كرونوغراف/],
  ['tourbillon', 'Tourbillon', 'التوربيون', /tourbillon|توربيون/],
  ['dual-time', 'Dual Time & GMT', 'التوقيت المزدوج وGMT', /dual time|gmt|التوقيت المزدوج/],
  ['perpetual-calendar', 'Perpetual Calendar', 'التقويم الدائم', /perpetual calendar|تقويم دائم|التقويم الدائم/],
  ['minute-repeater', 'Minute Repeater', 'مُكرِّر الدقائق', /minute repeater|مكرر الدقائق|مُكرِّر الدقائق|مكرّر/],
  ['rattrapante', 'Split-seconds Chronograph / Rattrapante', 'كرونوغراف الثواني المنقسمة (راترابانت)', /split-seconds|rattrapante|المنقسمة|راترابانت/],
  ['world-time', 'World Time', 'التوقيت العالمي', /world time|التوقيت العالمي/],
  ['flyback', 'Flyback Chronograph', 'كرونوغراف فلاي باك', /flyback|فلاي باك/],
  ['moon-phase', 'Moon-phase Indication', 'مؤشر أطوار القمر', /moon ?phase|astronomical moon|أطوار القمر|القمر الفلكي/]
];
function complicationLinks(w) {
  const raw = [w.nameEn, w.complicationsEn, w.complicationsAr, w.movementEn, w.movement].flat().filter(Boolean).join(' ').toLowerCase();
  const hits = COMPLICATIONS.filter(c => c[3].test(raw));
  return hits.length ? `<div class="guide-tags complication-guide-tags">${hits.map(([id, en, ar]) => `<a href="/sheikh-ammar-horology-gallery/watchmaking/#complication-${id}">${esc(state.ar ? ar : en)}</a>`).join('')}</div>` : '';
}
function complicationEssays(w) {
  const list = state.ar ? w.complicationEssayAr : w.complicationEssayEn;
  if (!list?.length) return '';
  return `<section class="essays" aria-label="${esc(t('essayTitle'))}"><h3 class="specs-title">${esc(t('essayTitle'))}</h3>${list.map(e => `<article class="essay"><h4>${esc(e.title)}</h4><p>${esc(state.ar ? indicText(e.text) : e.text)}</p></article>`).join('')}</section>`;
}
function normaliseEnglish(v) {
  return String(v).replace(/(\d)\s?mm\b/g, '$1 mm').replace(/\bCaliber\b/g, 'Calibre').replace(/\bAutomatic Chronograph\b/gi, 'Self-winding chronograph')
    .replace(/\bAutomatic\b/gi, 'Self-winding').replace(/\bManual Chronograph\b/gi, 'Manual-winding chronograph')
    .replace(/\bManual Tourbillon\b/gi, 'Manual-winding tourbillon').replace(/\bManual\b(?=\s+[A-Z0-9])/g, 'Manual-winding')
    .replace(/\bSplit Seconds\b/gi, 'Split-seconds').replace(/power-reserve/gi, 'power reserve');
}
const materialAr = { 'Platinum': 'بلاتين', 'White Gold': 'ذهب أبيض', '18k White Gold': 'ذهب أبيض عيار 18', 'Stainless Steel': 'فولاذ مقاوم للصدأ', 'Steel': 'فولاذ', 'Titanium': 'تيتانيوم', 'White Ceramic': 'سيراميك أبيض', 'Blue Ceramic': 'سيراميك أزرق', 'Sapphire': 'زجاج الياقوت (السافير)', 'Sapphire Crystal': 'زجاج الياقوت (السافير)', 'Yellow Gold': 'ذهب أصفر', 'Carbon': 'كربون' };
function normaliseArabic(v) {
  return String(v).replace(/,\s*/g, '، ').replace(/;\s*/g, ' · ').replace(/(\d+(?:\.\d+)?)\s*(مم|ساعة|ساعات)/g, (m, n, u) => indic(n).replace('.', '٫') + ' ' + u)
    .replace(/(ذهب(?: \S+)? عيار) (\d{2})(?!\d)/g, (m, a, n) => `${a} ${indic(n)}`)
    .replace(/^ذاتية التعبئة$/, 'حركة ذاتية التعبئة').replace(/^يدوية التعبئة$/, 'حركة يدوية التعبئة')
    .replace(/مكرر الدقائق|مكرّر الدقائق/g, 'مُكرِّر الدقائق');
}
function spec(w, k) {
  let v = k === 'yearReleased' ? (local(w, 'yearLabel') || w.yearReleased) : local(w, k);
  if (!v) return '';
  if (Array.isArray(v)) v = v.join(' · ');
  if (k === 'yearReleased') return state.ar ? indic(v) : String(v);
  // Arabic figures throughout the Arabic record; a maker's code (CH 29-535 PS Q) stays as written
  return state.ar ? indicText(normaliseArabic(materialAr[v] || v)) : normaliseEnglish(v);
}
// The folio's views: his photograph with the piece always leads; after it, the maker's own
// photographs of the same reference (build_studio_media.py), credited, fetched when chosen.
const viewsOf = w => [...(w.studio?.views || []), ...(w.extra || [])];
const studioPic = (w, v, size) => `/sheikh-ammar-horology-gallery/assets/studio/${w.slug}-${v.key}-${size}`;
function viewStrip(w) {
  const s = viewsOf(w);
  if (!s.length) return '';
  const thumb = (i, src, label) => `<button type="button" class="view" data-view="${i}" aria-pressed="${i === 0}"><img src="${esc(src)}" alt="" width="56" height="56" decoding="async"><span>${esc(label)}</span></button>`;
  return `<div class="views" id="views" role="group" aria-label="${esc(t('views'))}">${thumb(0, w.ownPhoto ? royalImage(w) : `/sheikh-ammar-horology-gallery/assets/royal/v/${w.slug}-400.webp`, t('withHim'))}${s.map((v, i) => thumb(i + 1, v.src || studioPic(w, v, 160) + '.webp', state.ar ? v.ar : v.en)).join('')}</div>`;
}
function showView(w, i) {
  const v = i ? viewsOf(w)[i - 1] : null, pic = $('#zoomPic'), zoom = $('#zoom');
  if (state.view3d) hide3d();
  if (zoom.getAttribute('aria-pressed') === 'true') { zoom.setAttribute('aria-pressed', 'false'); zoom.setAttribute('aria-label', t('zoom')); }
  const alt = v ? `${local(w, 'name')} — ${state.ar ? v.ar : v.en}` : t('royalAlt')(local(w, 'name'));
  // a phone takes the 800 px file until it is worth more; everything else takes the full one
  const sizes = '(max-width: 700px) 100vw, 1600px', f = x => [800, 1600].map(n => `${esc(studioPic(w, v, n))}.${x} ${n}w`).join(', ');
  LOUPE.hide?.();
  pic.innerHTML = v?.src ? `<img src="${esc(v.src)}" alt="${esc(alt)}" width="800" height="800">` : v
    ? `<source type="image/avif" srcset="${f('avif')}" sizes="${sizes}"><img src="${esc(studioPic(w, v, 1600))}.webp" srcset="${f('webp')}" sizes="${sizes}" alt="${esc(alt)}" width="800" height="800">`
    : `<img src="${esc(royalImage(w))}" alt="${esc(alt)}" width="800" height="800">`;
  if (LOUPE.on) LOUPE.centre?.();
  $$('#views .view').forEach(b => b.setAttribute('aria-pressed', String(Number(b.dataset.view) === i)));
  $('#viewCredit').innerHTML = v?.src ? esc(state.ar ? v.ar : v.en) : v ? `${esc(t('makerPhoto'))} <span dir="ltr" lang="en">${esc(w.studio.maker)}</span>` : esc(t('zoomHint'));
}
function renderDetail() {
  const w = state.selected;
  if (!w) return;
  const i = state.list.indexOf(w);
  const keep3d = state.view3d === w.id; if (!keep3d) state.view3d = null; dispose3d();
  const has3d = MODEL_IDS.has(w.id) && !!window.WebGL2RenderingContext;
  const specs = ['reference', 'material', 'caseSize', 'movement', 'powerReserve', 'complications', 'yearReleased']
    .map(k => [k, k === 'reference' ? reference(w) : spec(w, k)]).map(([k, v]) => [k, v, !v && k !== 'reference']).filter(([, v, gap]) => v || gap);   // a field the record cannot document says so, rather than vanish
  $('#detailContent').innerHTML = `<div class="sheet-layout">
<div class="sheet-visual${viewsOf(w).length ? ' has-views' : ''}"><div><button type="button" id="zoom" class="zoom" aria-pressed="false" aria-label="${esc(t('zoom'))}"><picture id="zoomPic"><img src="${esc(royalImage(w))}" alt="${esc(t('royalAlt')(local(w, 'name')))}" width="800" height="800"></picture></button>${viewStrip(w)}<p class="zoom-hint" id="viewCredit" aria-live="polite">${esc(t('zoomHint'))}</p>${has3d ? `<button type="button" id="view3d" class="view3d" aria-pressed="false" aria-controls="sheet3d"><span>${esc(t('view3d'))}</span></button><p class="sheet-3d-status" id="sheet3dStatus" role="status" aria-live="polite" hidden></p>
<div class="sheet-3d-wrap" id="sheet3dWrap" hidden data-lenis-prevent><div class="sheet-3d" id="sheet3d"></div><div class="sheet-3d-tools" role="group" aria-label="${esc(t('view3d'))}"><button type="button" id="s3In" aria-label="${esc(t('zoomIn3d'))}">+</button><button type="button" id="s3Out" aria-label="${esc(t('zoomOut3d'))}">−</button><button type="button" id="s3Home" aria-label="${esc(t('reset3d'))}">↺</button></div></div>
<p class="zoom-hint sheet-3d-hint" id="sheet3dHint" hidden>${esc(t('hint3d'))}</p><p class="zoom-hint sheet-3d-hint" id="sheet3dNote" hidden>${esc(t('note3d'))}</p>` : ''}</div></div>
<div class="sheet-copy">
<span class="maison">${esc(maison(w))}</span>
<h2 id="detailTitle" tabindex="-1">${esc(local(w, 'name'))}</h2>
<span class="ref" dir="ltr">${esc(reference(w))}</span>
<p class="pairing">${esc(t(w.royalPairing === 'portrait' ? 'pairedPortrait' : 'pairedPhotograph'))}</p>
<p class="label story-label detail-kicker">${esc(t('editorialRecord'))}</p>
<p class="story description">${esc(local(w, 'editorial') || local(w, 'description'))}</p>
${local(w, 'eye') ? `<figure class="eye"><figcaption class="label">${esc(t('eye'))}</figcaption><p>${esc(local(w, 'eye'))}</p>${viewsOf(w).some(v => v.key === w.eyeView) ? `<button type="button" class="link eye-look" id="eyeLook" aria-pressed="false" aria-controls="zoom">${esc(t('eyeLook'))}</button>` : ''}</figure>` : ''}
<h3 class="specs-title detail-tech-title">${esc(t('technicalRecord'))}</h3>
<dl class="specs">${specs.map(([k, v, gap]) => `<div${gap ? ' class="undoc"' : ''}><dt>${esc(t(k))}</dt><dd${k === 'reference' ? ' dir="ltr"' : ''}>${gap ? esc(t('undoc')) : esc(k === 'reference' || !state.ar ? v : indicText(v))}</dd></div>`).join('')}</dl>
${complicationLinks(w)}
${complicationEssays(w)}
<p style="margin-top:2rem"><a class="link" href="/sheikh-ammar-horology-gallery/watchmaking/#complications"><span>${esc(t('understandCraft'))}</span><span class="arrow" aria-hidden="true">→</span></a></p>
</div></div>`;
  const pos = $('#detailPosition');
  pos.textContent = state.ar ? `${indic(i + 1)} / ${indic(state.list.length)}` : `${i + 1} / ${state.list.length}`;
  $('#detailPrev').disabled = i <= 0;
  $('#detailNext').disabled = i < 0 || i >= state.list.length - 1;
  const zoom = $('#zoom');
  attachLoupe(zoom);
  attachPan(zoom);
  window.museumAfterDetail?.(w);   // share, the loupe's switch, compare (museum-plus.js)
  if (has3d) { $('#view3d').onclick = () => toggle3d(w); if (keep3d) show3d(w); }
  $$('#views .view').forEach(b => { b.onclick = () => showView(w, Number(b.dataset.view)); });
  zoom.onclick = e => {
    if (zoom._dragged) { zoom._dragged = false; return; }
    if (LOUPE.on) return;   // with the loupe in hand, a touch moves the lens and never enlarges
    const on = zoom.getAttribute('aria-pressed') !== 'true';
    if (on) requestDetail(zoom);
    if (on && e.clientX) {
      const r = zoom.getBoundingClientRect();
      zoom.style.setProperty('--zx', ((e.clientX - r.left) / r.width * 100) + '%');
      zoom.style.setProperty('--zy', ((e.clientY - r.top) / r.height * 100) + '%');
    }
    zoom.setAttribute('aria-pressed', String(on));
    zoom.setAttribute('aria-label', t(on ? 'zoomOut' : 'zoom'));
  };
}
// ————— the sheet in three dimensions: the In Your Hands engine, fetched only when asked —————
// The six pieces that have a study model. Kept in step with scripts/vitrine3d.src.js by the museum gate.
const MODEL_IDS = new Set([90008, 60005, 60020, 60006, 60011, 60009, 60026]);
let sheet3d = null;
function dispose3d() { if (sheet3d) { try { sheet3d.viewer?.dispose(); } catch {} sheet3d = null; } }
function toggle3d(w) { if (state.view3d === w.id) hide3d(); else show3d(w); }
function hide3d() {
  state.view3d = null; dispose3d(); show3d.gen++; s3say('');
  const wrap = $('#sheet3dWrap'); if (wrap) { wrap.hidden = true; wrap.classList.remove('pending'); $('#sheet3d').replaceChildren(); }
  $$('.sheet-3d-hint').forEach(el => { el.hidden = true; });
  const z = $('#zoom'); if (z) { z.hidden = false; z.parentElement.querySelector('.zoom-hint:not(.sheet-3d-hint)').hidden = false; }
  const b = $('#view3d'); if (b) { b.setAttribute('aria-pressed', 'false'); b.firstElementChild.textContent = t('view3d'); }
}
// the photograph stays until the model has truly drawn; any failure says so, keeps the photograph and offers another try
function s3say(key, w) {
  const st = $('#sheet3dStatus'); if (!st) return;
  st.hidden = !key; st.textContent = key ? t(key) : '';
  if (key === 's3none') { const r = document.createElement('button'); r.type = 'button'; r.className = 'link'; r.textContent = t('s3retry'); r.onclick = () => show3d(w); st.append(' ', r); }
}
async function show3d(w) {
  const btn = $('#view3d'), wrap = $('#sheet3dWrap'), stage = $('#sheet3d'), photo = $('#zoom');
  if (!btn || !wrap || !photo) return;
  state.view3d = w.id; dispose3d(); const gen = ++show3d.gen;
  wrap.hidden = false; wrap.classList.add('pending'); stage.replaceChildren();
  btn.setAttribute('aria-pressed', 'true'); btn.firstElementChild.textContent = t('s3cancel'); s3say('s3wait');
  const live = () => gen === show3d.gen && state.selected === w && state.view3d === w.id && stage.isConnected;
  try {
    if (show3d.gl === undefined) { const x = document.createElement('canvas').getContext('webgl2') || document.createElement('canvas').getContext('webgl'); show3d.gl = !!x; x?.getExtension('WEBGL_lose_context')?.loseContext(); } if (!show3d.gl) throw new Error('no WebGL');   // asked once a page, and the test context given back
    const m = await import('/sheikh-ammar-horology-gallery/vitrine3d.js');
    if (!live()) return;
    const piece = m.PIECES.find(p => p.id === w.id); if (!piece) throw new Error('no model');
    const viewer = m.mount(stage, { reduced: reduceMotion() });
    sheet3d = { viewer };
    // the tools ask for the viewer of the moment: a button that held one would keep every closed model alive
    $('#s3In').onclick = () => sheet3d?.viewer.zoomBy(.8); $('#s3Out').onclick = () => sheet3d?.viewer.zoomBy(1.25); $('#s3Home').onclick = () => sheet3d?.viewer.home();
    let late; try { await Promise.race([viewer.show(piece, { intro: !reduceMotion() }), new Promise((_, no) => { late = setTimeout(() => no(new Error('timeout')), 25000); })]); } finally { clearTimeout(late); }   // a waiting timer would hold the whole model
    await new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)));
    if (!live()) return;
    wrap.classList.remove('pending'); photo.hidden = true; photo.parentElement.querySelector('.zoom-hint:not(.sheet-3d-hint)').hidden = true;
    $$('.sheet-3d-hint').forEach(el => { el.hidden = false; }); btn.firstElementChild.textContent = t('viewPhoto'); s3say('');
  } catch {
    if (gen !== show3d.gen || state.selected !== w) return;
    hide3d(); s3say('s3none', w);
  }
}
show3d.gen = 0;
// when the photograph is enlarged, a finger or the mouse slides it about
function attachPan(zoom) {
  const SCALE = 1.9; let drag = null;
  zoom.addEventListener('pointerdown', e => {
    if (zoom.getAttribute('aria-pressed') !== 'true') return;
    const r = zoom.getBoundingClientRect();
    drag = { id: e.pointerId, x: e.clientX, y: e.clientY, ox: parseFloat(zoom.style.getPropertyValue('--zx') || '50'), oy: parseFloat(zoom.style.getPropertyValue('--zy') || '50'), w: r.width, h: r.height, moved: 0 };
  });
  zoom.addEventListener('pointermove', e => {
    if (!drag || e.pointerId !== drag.id) return;
    const dx = e.clientX - drag.x, dy = e.clientY - drag.y; drag.moved = Math.max(drag.moved, Math.abs(dx) + Math.abs(dy));
    if (drag.moved < 6) return;
    if (!zoom.classList.contains('panning')) { zoom.classList.add('panning'); try { zoom.setPointerCapture(e.pointerId); } catch {} }
    const k = 100 / (SCALE - 1);
    zoom.style.setProperty('--zx', Math.max(0, Math.min(100, drag.ox - dx / drag.w * k)) + '%');
    zoom.style.setProperty('--zy', Math.max(0, Math.min(100, drag.oy - dy / drag.h * k)) + '%');
  });
  const end = e => { if (!drag || e.pointerId !== drag.id) return; if (drag.moved >= 6) zoom._dragged = true; drag = null; zoom.classList.remove('panning'); };
  zoom.addEventListener('pointerup', end); zoom.addEventListener('pointercancel', end);
}
function openDetail(w) {
  if (!w) return;
  if (!state.list.includes(w)) state.list = state.all;
  state.selected = w;
  renderDetail();
  const d = $('#detail');
  if (!d.open) { state.opener = document.activeElement; d.showModal(); }
  $('#detailBody').scrollTop = 0;
  $('#detailTitle').focus({ preventScroll: true });
}
function stepDetail(n) {
  const next = state.list[state.list.indexOf(state.selected) + n];
  if (next) openDetail(next);
}
function initDetail() {
  const d = $('#detail');
  if (!d) return;
  $('#detailClose').onclick = () => d.close();
  $('#detailLang').onclick = changeLanguage;
  $('#detailPrev').onclick = () => stepDetail(-1);
  $('#detailNext').onclick = () => stepDetail(1);
  d.addEventListener('close', () => {
    dispose3d(); state.view3d = null;
    const slug = state.selected?.slug;
    state.selected = null;
    if (state.gridList) state.list = state.gridList;
    const back = state.opener?.isConnected && state.opener !== document.body ? state.opener : $$('[data-watch]').find(el => el.dataset.watch === slug);
    state.opener = null;
    back?.focus({ preventScroll: true });
  });
  document.addEventListener('click', e => {
    const b = e.target.closest('[data-watch]');
    if (!b) return;
    const w = bySlug(b.dataset.watch);
    if (w) { openDetail(w); return; }
    // a page that shows no grid (the home page) fetches the ledger at the first press, then opens the piece
    if (!state.all.length) ledger().then(() => { const x = bySlug(b.dataset.watch); if (x) { state.opener = b; openDetail(x); } });
  });
}

// ————— screening room —————
// A projection of photographs of His Highness: never a third-party reel, never
// player chrome. One trigger, then a discreet pause and a way out.
const FRAMES = [
  { img: '/sheikh-ammar-horology-gallery/images/sheikh/sheikh-portrait-1.webp', ar: 'من عجمان، كانت البداية.', en: 'It begins in Ajman.' },
  { slug: 'rolex-daytona-6263-quraysh-hawk', ar: 'صقر قريش على ميناء دايتونا — أثرٌ من التاريخ على المعصم.', en: 'The Hawk of Quraysh on a Daytona dial — history, worn on the wrist.' },
  { slug: 'fp-journe-tourbillon-souverain', ar: 'توربيونٌ يدور أمام العين، إلى جانب ميناءٍ من اليشم الأخضر.', en: 'A tourbillon turning in plain sight beside a jade dial.' },
  { slug: 'patek-philippe-perpetual-calendar-5270p-green', ar: 'تقويمٌ دائم وكرونوغراف، في أخضرٍ عميق.', en: 'A perpetual calendar and chronograph, in deep green.' },
  { slug: 'audemars-piguet-royal-oak-flying-tourbillon-salmon-26530ti', ar: 'رويال أوك بتوربيون طائر، على ميناءٍ بلون السلمون.', en: 'A Royal Oak flying tourbillon on a salmon dial.' },
  { slug: 'rolex-6100-chinese-dragon-cloisonne', ar: 'تنّينٌ من المينا المحجّزة (كلوازونيه) — من أندر إبداعات رولكس.', en: 'A dragon in cloisonné enamel — among the rarest Rolex ever made.' },
  { img: '/sheikh-ammar-horology-gallery/images/sheikh-examining-watches.webp', ar: 'الوقتُ يمضي، والأثرُ يبقى.', en: 'Time passes. What we leave in it remains.' }
];
const screen = { i: 0, playing: false, timer: null };
function buildFrames() {
  const box = $('#frames');
  if (!box || box.childElementCount || state.loading || !state.all.length) return;
  box.innerHTML = FRAMES.map((f, i) => {
    const src = f.img || royalImage(bySlug(f.slug) || {}) || '';
    return `<div class="frame${i === 0 ? ' on' : ''}"><img class="still" src="${esc(src)}" alt="" loading="lazy" width="800" height="800"></div>`;
  }).join('');
}
function showFrame(i) {
  screen.i = i;
  $$('#frames .frame').forEach((f, n) => f.classList.toggle('on', n === i));
  const line = $('#screenLine'), f = FRAMES[i];
  if (line) { line.textContent = state.ar ? f.ar : f.en; line.dataset.ar = f.ar; line.dataset.en = f.en; }
  const bar = $('#screenProgress');
  if (bar) bar.style.width = ((i + 1) / FRAMES.length * 100) + '%';
}
function updateScreenButtons() {
  const b = $('#screenPause');
  if (!b) return;
  const paused = $('#screen').classList.contains('paused');
  b.setAttribute('aria-pressed', String(paused));
  const span = b.querySelector('span');
  span.dataset.ar = paused ? words.ar.resume : words.ar.pause;
  span.dataset.en = paused ? words.en.resume : words.en.pause;
  span.textContent = state.ar ? span.dataset.ar : span.dataset.en;
}
function runScreen() {
  clearInterval(screen.timer);
  screen.timer = setInterval(() => {
    if (document.hidden) return;
    if (screen.i >= FRAMES.length - 1) return endScreen();
    showFrame(screen.i + 1);
  }, 6000);
}
function endScreen() {
  clearInterval(screen.timer);
  const s = $('#screen');
  s.classList.remove('playing', 'paused');
  $('#film').classList.remove('playing', 'paused');
  screen.playing = false;
  showFrame(0);
  $('#screenPlay').focus({ preventScroll: true });
}
function initScreen() {
  const s = $('#screen');
  if (!s) return;
  $('#screenPlay').onclick = () => {
    s.classList.add('playing'); s.classList.remove('paused');
    $('#film').classList.add('playing'); $('#film').classList.remove('paused');
    screen.playing = true; showFrame(0); runScreen(); updateScreenButtons();
    $('#screenPause').focus({ preventScroll: true });
  };
  $('#screenPause').onclick = () => {
    const paused = !s.classList.contains('paused');
    s.classList.toggle('paused', paused); s.classList.toggle('playing', !paused);
    $('#film').classList.toggle('paused', paused); $('#film').classList.toggle('playing', !paused);
    if (paused) clearInterval(screen.timer); else runScreen();
    updateScreenButtons();
  };
  $('#screenStop').onclick = endScreen;
}

// ————— collection reel: photography in motion, ambient, no controls —————
// Plain images only, crossfading on their own above the collection — the royal
// photographs already on the page, nothing streamed and no player chrome.
// Freezes on its first frame under prefers-reduced-motion, like every other
// autoplay on this site.
const REEL_FRAMES = [
  { slug: 'rolex-daytona-6263-quraysh-hawk', ar: 'قطعةٌ يتحدّث عنها هواة الساعات حيث اجتمعوا — صقر قريش، نادرًا ما يُرى خارج صالات المزادات.', en: 'A piece collectors speak of wherever they gather — the Hawk of Quraysh, rarely seen outside an auction room.' },
  { slug: 'fp-journe-chronometre-a-resonance-platinum-grey', ar: 'من الساعات التي يعرفها الهواة بالاسم قبل أن يروها — والآن، على معصم سموّه.', en: 'A watch connoisseurs know by name before they ever see one — and here, on His Highness’s wrist.' },
  { slug: 'richard-mille-rm-68-01-tourbillon-cyril-kongo', ar: 'عملٌ فنيّ بقدر ما هو تحفةٌ ساعاتية: كلّ لونٍ فيه وُضع يدوياً.', en: 'As much artwork as mechanism: every colour in it was laid by hand.' },
  { slug: 'audemars-piguet-royal-oak-flying-tourbillon-salmon-26530ti', ar: 'توربيونٌ طائر يتابعه الهواة بإعجاب — واحدةٌ من قِلّة حول العالم.', en: 'A flying tourbillon collectors follow with real admiration — one of very few in the world.' },
  { slug: 'fp-journe-chronographe-fb', ar: 'إضافةٌ حديثة إلى المجموعة، توثّق ذائقةً لا تتوقف عن الاكتشاف.', en: 'A recent addition to the collection — proof that this eye for craft never stops looking.' },
  { slug: 'rolex-6100-chinese-dragon-cloisonne', ar: 'من أندر إبداعات رولكس على الإطلاق — قطعةٌ يحلم بها كثيرون، وامتلكها القليل.', en: 'Among the rarest pieces Rolex ever made — a piece many dream of, and very few have owned.' }
];
const reel = { i: 0, timer: null };
function showReelFrame(i) {
  reel.i = i;
  $$('#reelFrames .frame').forEach((f, n) => f.classList.toggle('on', n === i));
  const cap = $('#reelCaption'), f = REEL_FRAMES[i];
  if (cap) { cap.textContent = state.ar ? f.ar : f.en; cap.dataset.ar = f.ar; cap.dataset.en = f.en; }
}
function runReel() {
  clearInterval(reel.timer);
  reel.timer = setInterval(() => {
    if (document.hidden) return;
    showReelFrame((reel.i + 1) % REEL_FRAMES.length);
  }, 6500);
}
function buildReel() {
  const box = $('#reelFrames');
  if (!box || box.childElementCount || state.loading || !state.all.length) return;
  box.innerHTML = REEL_FRAMES.map((f, i) => {
    const w = bySlug(f.slug) || {};
    return `<div class="frame${i === 0 ? ' on' : ''}">${royalPic(w, `alt="" loading="${i === 0 ? 'eager' : 'lazy'}" width="800" height="800"`, 'min(100vw, 600px)')}</div>`;
  }).join('');
  showReelFrame(0);
  if (!reduceMotion()) runReel();
}

// ————— watchmaking: the anatomy stage —————
// A still illustration that turns to its caseback for the six parts only visible
// there. Not any one maison's watch — plain SVG line art, the same technique as
// the live dial above it. No 3D engine, no new dependency.
const STAGE_BACK_PARTS = new Set(['calibre', 'escapement', 'balance', 'barrel', 'rotor', 'bridges', 'tourbillon', 'repeater']);
// The inspector: the horologist's French name, the finishing craft, and the pieces in His
// Highness's collection where the part is the protagonist. The role itself is the card's text.
const has = re => w => re.test([w.nameEn, w.materialEn, w.movementEn, w.complicationsEn, w.descriptionEn, w.storyEn].join(' '));
const essay = id => w => (w.complicationEssayEn || []).some(e => e.id === id);
const WATCH_PARTS = {
  case: { fr: 'Boîte', ar: 'تُخرَط العلبة من كتلةٍ واحدة، ثم تتناوب عليها أسطحٌ مصقولة كالمرآة وأخرى مخطّطة بالفرشاة.', en: 'Turned from a single block, then alternated between mirror-polished and brushed surfaces.', in: has(/ceramic|carbon|bmg|metallic glass|sapphire crystal/i) },
  bezel: { fr: 'Lunette', ar: 'تُنقش تدريجات الإطار أو تُصبّ في السيراميك، ثم تُملأ وتُلمَّع حتى تُقرأ بلا ظلّ.', en: 'Graduations are engraved or moulded in ceramic, then filled and polished until they read without shadow.', in: has(/gmt|tachymet|pepsi/i) },
  crystal: { fr: 'Glace saphir', ar: 'يُنمّى زجاج الياقوت (السافير) بلّوراً، ثم يُقطع ويُصقل ويُعالج بطبقةٍ مضادّة للانعكاس.', en: 'Sapphire is grown as a crystal, then cut, polished and given an anti-reflective coating.', in: has(/sapphire crystal|transparent/i) },
  dial: { fr: 'Cadran', ar: 'مينا «غران فو» تُصهر في الفرن، وكلوازونيه تُرسم بأسلاك الذهب، وحجرٌ ونيزكٌ يُشقّان رقائق دقيقة.', en: 'Grand feu enamel fired in the kiln, cloisonné drawn in gold wire, stone and meteorite sliced to wafers.', in: has(/enamel|cloisonn|jade|meteorite|vantablack|coral|horse/i) },
  hands: { fr: 'Aiguilles', ar: 'تُصقل العقارب يدوياً، أو تُزرَّق بالحرارة حتى تبلغ لون الفولاذ الأزرق العميق.', en: 'Hands are polished by hand, or heat-blued until the steel turns a deep blue.', in: has(/jumping|inerte|finger|FFC/i) },
  strap: { fr: 'Bracelet', ar: 'يُختار الجلد قطعةً قطعة، وتُرتَّب حراشفه من المربّعة في الوسط إلى الدقيقة عند الحافّة.', en: 'The skin is chosen piece by piece, its scales running from square at the centre to fine at the edge.', in: has(/strap/i) },
  lugs: { fr: 'Cornes', ar: 'تُنحت كلّ عروةٍ على حدة، ثم تُصقل حتى تنساب مع خطّ العلبة.', en: 'Each lug is sculpted on its own, then polished until it flows into the line of the case.', in: has(/calatrava|souverain/i) },
  crown: { fr: 'Couronne', ar: 'يُخرَط التاج بأخاديد دقيقة تسهّل الإمساك به، ويُرصَّع أحياناً بحجرٍ كريم كالذي تراه هنا.', en: 'The crown is fluted for grip, and sometimes set with a stone, as it is here.', in: has(/hand-wound|manual/i) },
  pushers: { fr: 'Poussoirs', ar: 'تُضبط الأزرار بدقّة حتى تعطي نقرةً واحدة واضحة تحت الإصبع.', en: 'Pushers are adjusted until each gives one clean, decisive click under the finger.', in: has(/monopusher|split-seconds|rattrapante/i) },
  moon: { fr: 'Phases de lune', ar: 'سماءٌ زرقاء تتلألأ نجومها، وقمران من الذهب على قرصٍ واحد يتناوبان الظهور.', en: 'A blue sky scattered with stars, and two gold moons on one disc that take turns to appear.', in: essay('moon-phase') },
  counters: { fr: 'Compteur de chronographe', ar: 'يُخرَط الميناء الصغير حلقاتٍ دقيقة متتالية، فيفترق ضوؤه عن ضوء الميناء الكبير.', en: 'The small dial is turned in fine rings, so that it catches the light differently from the large one.', in: essay('chronograph') },
  calibre: { fr: 'Calibre et rouage', ar: 'تُزيَّن الصفيحة بنقش «بيرلاج» الدائري، وتُشطف حواف العجلات يدوياً (أنغلاج) وتُلمَّع.', en: 'The mainplate is decorated with perlage; wheel edges are bevelled by hand (anglage) and polished.', in: w => essay('minute-repeater')(w) || essay('perpetual-calendar')(w) || essay('rattrapante')(w) },
  escapement: { fr: 'Échappement à ancre suisse', ar: 'شوكةٌ فولاذية مصقولة يدوياً، بحجرين من الياقوت الأحمر الصناعي يقلّلان الاحتكاك.', en: 'A hand-polished steel lever, with two synthetic ruby pallets to reduce friction.', in: has(/résonance|resonance|lederer|central impulse|CIC/i) },
  balance: { fr: 'Balancier-spiral', ar: 'موازنةٌ يدوية دقيقة بالبراغي، ونابضٌ شعري مقاومٌ للمغناطيسية.', en: 'Fine hand-poising with timing screws, and an anti-magnetic hairspring.', in: has(/résonance|resonance|lederer|CIC/i) },
  barrel: { fr: 'Barillet', ar: 'نقشٌ حلزوني دائري (سنيلنغ) على غطاء برميل النابض، ومعالجةٌ دقيقة لأسنانه.', en: 'A spiral snailing on the barrel cover, and finely finished teeth.', in: essay('constant-force') },
  rotor: { fr: 'Masse oscillante', ar: 'يُصاغ غالباً من الذهب أو البلاتين لثقلهما، ويُزيَّن بنقش «غيوشيه» أو خطوط «كوت دو جنيف».', en: 'Often made in gold or platinum, for their weight, and decorated with guilloché or Côtes de Genève.', in: has(/self-winding|automatic/i) },
  bridges: { fr: 'Ponts et rubis', ar: 'خطوط «كوت دو جنيف» على الجسور، وحوافٌ مشطوفة يدوياً (أنغلاج)، وتلميعٌ مرآوي.', en: 'Côtes de Genève on the bridges, hand-bevelled edges (anglage), and mirror polishing.', in: has(/skeleton|openwork|openworked|ruthenium/i) },
  tourbillon: { fr: 'Cage de tourbillon', ar: 'قفصٌ فائق الخفّة لا يتجاوز وزنه أجزاءً من الغرام، تُشطف أذرعه وتُلمَّع يدوياً.', en: 'An ultra-light cage weighing a fraction of a gram, its arms bevelled and polished by hand.', in: essay('tourbillon') },
  repeater: { fr: 'Timbres et marteaux de répétition minutes', ar: 'يُضبط الصوت بالأذن في جنيف، وتُصمَّم العلبة صندوقَ رنينٍ صغيراً.', en: 'The sound is tuned by ear in Geneva, the case designed as a small sound-box.', in: essay('minute-repeater') }
};
function partInspector(part) {
  const p = WATCH_PARTS[part];
  if (!p) return { ar: '', en: '' };
  const pieces = state.all.filter(p.in).slice(0, 4);
  const links = lang => pieces.length ? `<span class="callout-links"><b>${lang === 'ar' ? 'في مجموعة سموّه' : 'In His Highness’s collection'}</b>${pieces.map(w => `<button type="button" class="link" data-watch="${esc(w.slug)}">${esc(lang === 'ar' ? (w.nameAr || w.nameEn) : w.nameEn)}</button>`).join('')}</span>` : '';
  return {
    ar: `<span class="callout-fr" lang="fr" dir="ltr">${esc(p.fr)}</span><span class="callout-craft"><b>الإتقان</b> ${esc(p.ar)}</span>${links('ar')}`,
    en: `<span class="callout-fr" lang="fr">${esc(p.fr)}</span><span class="callout-craft"><b>Craft</b> ${esc(p.en)}</span>${links('en')}`
  };
}
function initAnatomyStage() {
  const stage = $('#watchStage'), grid = $('#anatomyGrid'), inner = $('#stageInner'), caption = $('#stageCaption'), cards = $$('.anatomy-card');
  if (!stage || !grid || !inner) return;
  let w3d = null;
  const choose = btn => {
    const part = btn.dataset.part, n = Number(btn.dataset.n);
    w3d?.select(part);
    $$('.anatomy-card').forEach(b => b.setAttribute('aria-pressed', String(b === btn)));
    // the still drawing carries fewer parts than the 3D watch; it dims only when it has one to light
    stage.classList.toggle('picked', !!stage.querySelector(`.part[data-part="${part}"]`));
    // on a phone the parts are a rail beneath the watch: keep the chosen one in the middle of it
    if (grid.scrollWidth > grid.clientWidth) grid.scrollBy({ left: btn.getBoundingClientRect().left + btn.offsetWidth / 2 - innerWidth / 2, behavior: reduceMotion() ? 'auto' : 'smooth' });
    stage.querySelectorAll('.part,.hotspot').forEach(g => g.classList.toggle('hl', g.dataset.part === part));
    inner.classList.toggle('flipped', STAGE_BACK_PARTS.has(part));
    const h3 = btn.querySelector('h3'), para = btn.querySelector('p'), label = btn.querySelector('.num');
    if (caption && h3) {
      // the callout: the card's own N°, the part, and what it does — kept in step with the language switch
      const html = (num, title, text) => `<span class="callout-n">${esc(num)}</span><b class="callout-title">${esc(title)}</b><span class="callout-text">${esc(text)}</span>`;
      caption.setAttribute('data-html', '');
      const more = partInspector(part);
      caption.dataset.ar = html(label?.dataset.ar || indic(n), h3.dataset.ar, para?.dataset.ar || '') + more.ar;
      caption.dataset.en = html(label?.dataset.en || 'N° ' + n, h3.dataset.en, para?.dataset.en || '') + more.en;
      caption.innerHTML = state.ar ? caption.dataset.ar : caption.dataset.en;
    }
  };
  grid.addEventListener('click', e => { const btn = e.target.closest('.anatomy-card'); if (btn) choose(btn); });
  const step = d => { const i = cards.findIndex(b => b.getAttribute('aria-pressed') === 'true'); choose(cards[i < 0 ? (d > 0 ? 0 : cards.length - 1) : (i + d + cards.length) % cards.length]); };
  $('#partPrev').onclick = () => step(-1); $('#partNext').onclick = () => step(1);
  // the numbered hotspots on the drawing choose the same part as its card
  // a piece named in the inspector opens its folio, here, without leaving the page
  caption?.addEventListener('click', e => { const b = e.target.closest('[data-watch]'); const w = b && bySlug(b.dataset.watch); if (w) openDetail(w); });
  stage.addEventListener('click', e => {
    const hot = e.target.closest('.hotspot');
    const btn = hot && grid.querySelector(`.anatomy-card[data-part="${hot.dataset.part}"]`);
    if (btn) choose(btn);
  });
  // the 3D watch: fetched only here, only with WebGL, only as the stage nears the screen
  if (!window.WebGL2RenderingContext || !('IntersectionObserver' in window)) return;
  const calm = reduceMotion(), film = calm ? null : $('#journey');
  if (film) film.hidden = false;
  const io = new IntersectionObserver(entries => {
    if (!entries.some(e => e.isIntersecting)) return;
    io.disconnect();
    // built in idle time, so the 3D watch never competes with the page's first paint
    const idle = window.requestIdleCallback || (f => setTimeout(f, 200));
    new Promise(r => idle(r, { timeout: 2500 })).then(() => import('/sheikh-ammar-horology-gallery/watch3d.js')).then(m => {
      w3d = m.mount(stage, {
        reduced: calm, labels: Object.fromEntries(cards.map(b => [b.dataset.part, b.querySelector('h3').dataset])),
        onPick: part => { const btn = grid.querySelector(`.anatomy-card[data-part="${part}"]`); if (btn) choose(btn); }
      });
      const sel = grid.querySelector('.anatomy-card[aria-pressed="true"]');
      if (sel) w3d.select(sel.dataset.part);
      const c = w3d.canvas; c.dataset.labelAr = 'الساعة ثلاثية الأبعاد: السهمان لاختيار جزء، و+ و− للتكبير'; c.dataset.labelEn = 'The watch in three dimensions: arrows choose a part, plus and minus zoom';
      c.setAttribute('aria-label', state.ar ? c.dataset.labelAr : c.dataset.labelEn);
      initMovementControls(w3d);
      if (film) initJourney(film, stage, w3d, () => grid.querySelector('.anatomy-card[aria-pressed="true"]')?.dataset.part);
    }).catch(() => { stage.classList.remove('has-3d'); if (film) film.hidden = true; });
  }, { rootMargin: '400px 0px' });
  io.observe(stage); if (film) io.observe(film);
}
// one watch, two rooms: in the dark room the scroll is the projector; past it, the same
// watch comes to rest on the bench and answers to the hand
function initJourney(film, stage, w3d, chosen) {
  const room = $('#journeyStage'), lines = $$('.journey-line', film), marks = [.14, .3, .56, .755, .93], head = $('.masthead');
  let queued = false, on = null, line = -1;
  const place = () => {
    queued = false;
    const r = film.getBoundingClientRect(), vh = innerHeight, here = r.bottom > vh * .3;
    if (here !== on) {
      on = here; w3d.moveTo(here ? room : stage);
      if (!here) { w3d.settle(); const p = chosen(); if (p) w3d.select(p); const x = $('#mvExplode').value / 100; if (x) w3d.setExplode(x); w3d.canvas.style.opacity = ''; }
    }
    // see-through only while the film itself is under the header; scrolling back up must give the header its ground again,
    // and so must the film's last stretch, before its foot line («انتقل إلى الأجزاء», ~60 px above its edge) slides under the name
    head?.classList.toggle('over', r.top < 72 && r.bottom > 160);
    if (!here) return;
    const p = Math.max(0, Math.min(1, -r.top / Math.max(1, r.height - vh)));
    w3d.play(p); w3d.canvas.style.opacity = Math.min(1, (r.bottom / vh - .3) / .5);
    film.style.setProperty('--p', p.toFixed(4));
    let i = marks.findIndex(m => p < m); if (i < 0) i = marks.length;
    if (i !== line) { line = i; lines.forEach((el, k) => { el.classList.toggle('on', k === i); el.classList.toggle('past', k < i); }); }
  };
  const ask = () => { if (!queued) { queued = true; requestAnimationFrame(place); } };
  addEventListener('scroll', ask, { passive: true }); addEventListener('resize', ask); place();
}
// play / pause, a quarter-speed inspection, the exploded view and a way back
function initMovementControls(w3d) {
  const bar = $('#stageControls'), tools = $('#stageTools'), cap = $('#stageCaption');
  if (!bar || !tools) return;
  bar.hidden = tools.hidden = false;
  const play = $('#mvPlay'), slow = $('#mvSlow'), range = $('#mvExplode'), turn = $('#mvTurn'), names = $('#mvNames');
  const label = (btn, ar, en) => { const t = btn.querySelector('span'); t.dataset.ar = ar; t.dataset.en = en; t.textContent = state.ar ? ar : en; };
  const setPlay = on => { const v = w3d.setPlaying(on); play.setAttribute('aria-pressed', String(v)); label(play, v ? 'إيقاف الحركة' : 'تشغيل الحركة', v ? 'Pause' : 'Run'); };
  setPlay(!reduceMotion());
  const hint = { ar: cap.dataset.ar, en: cap.dataset.en };
  // no part chosen: the whole watch, its names, and how to begin
  const clear = () => {
    range.value = 0;
    $$('.anatomy-card').forEach(b => b.setAttribute('aria-pressed', 'false'));
    $('#watchStage').classList.remove('picked');
    Object.assign(cap.dataset, hint); cap.innerHTML = state.ar ? hint.ar : hint.en;
  };
  play.onclick = () => setPlay(play.getAttribute('aria-pressed') !== 'true');
  slow.onclick = () => { const on = slow.getAttribute('aria-pressed') !== 'true'; slow.setAttribute('aria-pressed', String(on)); w3d.setSpeed(on ? .25 : 1); if (on) setPlay(true); };
  range.oninput = () => { if (cap.querySelector('.callout-n')) { const v = range.value; w3d.reset(); clear(); range.value = v; } w3d.setExplode(range.value / 100); };
  $('#mvZoomIn').onclick = () => w3d.zoomBy(1.3);
  $('#mvZoomOut').onclick = () => w3d.zoomBy(1 / 1.3);
  names.onclick = () => names.setAttribute('aria-pressed', String(w3d.setNames(names.getAttribute('aria-pressed') !== 'true')));
  turn.onclick = () => { clear(); turn.setAttribute('aria-pressed', String(w3d.turn())); };
  $('#mvReset').onclick = () => { slow.setAttribute('aria-pressed', 'false'); w3d.setSpeed(1); w3d.reset(); w3d.resetZoom(); turn.setAttribute('aria-pressed', 'false'); clear(); };
}
function renderHotspotNumbers() {
  $$('.hotspot text[data-num]').forEach(el => { el.textContent = state.ar ? indic(el.dataset.num) : el.dataset.num; });
}

// ————— the crown pieces: six kinds of rarity, each named by the ledger's own record —————
const CROWNS = [
  { slug: 'rolex-6100-chinese-dragon-cloisonne', ar: 'ندرة البقاء', en: 'The rarity of survival' },
  { slug: 'rolex-daytona-6263-quraysh-hawk', ar: 'ندرة الرمز', en: 'The rarity of an emblem' },
  { slug: 'audemars-piguet-royal-oak-flying-tourbillon-salmon-26530ti', ar: 'ندرة التعقيد', en: 'The rarity of a mechanism' },
  { slug: 'fp-journe-tourbillon-souverain-red-dial', ar: 'ندرة اللمسة اليدوية', en: 'The rarity of a hand' },
  { slug: 'richard-mille-rm-68-01-tourbillon-cyril-kongo', ar: 'ندرة الفن', en: 'The rarity of art' },
  { slug: 'patek-philippe-nautilus-5711-1300a-olive-green', ar: 'ندرة الخاتمة', en: 'The rarity of an ending' }
];
const ROMAN = ['I', 'II', 'III', 'IV', 'V', 'VI'];
function renderCrowns() {
  const list = $('#crownPieces');
  if (!list || state.loading) return;
  list.innerHTML = CROWNS.map((c, i) => {
    const w = bySlug(c.slug);
    if (!w) return '';
    const src = esc((w.royalSrcset?.webp.match(/(\S+-800\.webp) 800w/) || [])[1] || royalImage(w)), year = w.yearReleased ? tmNum(w.yearReleased) : local(w, 'yearLabel');
    const pairing = w.royalPairing === 'portrait' ? t('pairedPortrait') : t('pairedPhotograph');
    return `<li class="crown reveal" style="--i:${i}">
<button type="button" class="crown-stage" data-watch="${esc(w.slug)}" aria-label="${esc(t('explore') + ' — ' + local(w, 'name'))}">
<span class="crown-num" aria-hidden="true">${state.ar ? indic(i + 1) : ROMAN[i]}</span>
<span class="crown-figure"><img src="${src}" alt="${esc(t('royalAlt')(local(w, 'name')))}" width="800" height="800" loading="lazy" decoding="async"><span class="crown-liquid" aria-hidden="true" style="background-image:url('${src}')"></span></span><svg class="crown-frame" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true"><rect x=".5" y=".5" width="99" height="99" pathLength="1"/></svg>
</button>
<div class="crown-words"><p class="crown-kind">${esc(state.ar ? c.ar : c.en)}</p><h3>${esc(local(w, 'name'))}</h3><p class="crown-meta"><span>${esc(maison(w))}</span><span dir="ltr">${esc(year)}</span></p><p class="crown-line">${esc(local(w, 'editorial'))}</p><p class="crown-pairing">${esc(pairing)}</p></div>
</li>`;
  }).join('');
  list.setAttribute('aria-busy', 'false');
}

// ————— the films: the collection through the media's lens —————
// Nothing from the video host loads until a visitor asks for the film. Our poster, our
// controls; the host's own titles and chrome sit outside the frame we show.
const FILM_API = 'https://www.youtube.com/iframe_api', FILM_HOST = 'https://www.youtube-nocookie.com';
let filmApi = null;
function loadFilmApi() {
  if (window.YT?.Player) return Promise.resolve(window.YT);
  return filmApi ||= new Promise((resolve, reject) => {
    const previous = window.onYouTubeIframeAPIReady;
    window.onYouTubeIframeAPIReady = () => { previous?.(); resolve(window.YT); };
    const tag = document.createElement('script');
    tag.src = FILM_API; tag.async = true;
    tag.onerror = () => { filmApi = null; reject(Error('film')); };
    document.head.append(tag);
  });
}
const filmWords = { ar: { play: 'تشغيل', pause: 'إيقاف مؤقت', mute: 'كتم الصوت', unmute: 'تشغيل الصوت', close: 'إغلاق الفيلم', failed: 'تعذّر تشغيل الفيلم الآن. يُرجى المحاولة لاحقاً.' },
  en: { play: 'Play', pause: 'Pause', mute: 'Mute', unmute: 'Sound on', close: 'Close the film', failed: 'The film could not be played just now. Please try again later.' } };
const fw = k => filmWords[state.ar ? 'ar' : 'en'][k];
function closeFilm(fig) {
  fig._player?.destroy?.(); fig._player = null;
  fig.classList.remove('playing', 'loading');
  fig.querySelector('.film-stage')?.remove();
  fig.querySelector('.film-bar')?.remove();
  fig.querySelector('.film-play')?.focus({ preventScroll: true });
}
async function playFilm(fig) {
  if (fig.classList.contains('playing') || fig.classList.contains('loading')) return;
  $$('.film.playing').forEach(closeFilm);
  fig.classList.add('loading');
  const frame = fig.querySelector('.film-frame');
  const stage = document.createElement('div'); stage.className = 'film-stage';
  const mount = document.createElement('div'); stage.append(mount); frame.append(stage);
  const bar = document.createElement('div'); bar.className = 'film-bar';
  bar.innerHTML = `<button type="button" data-film-act="toggle" aria-pressed="false">${esc(fw('pause'))}</button><button type="button" data-film-act="mute" aria-pressed="false">${esc(fw('mute'))}</button><button type="button" data-film-act="close">${esc(fw('close'))}</button>`;
  fig.append(bar);
  try {
    const YT = await loadFilmApi();
    fig._player = new YT.Player(mount, { host: FILM_HOST, videoId: fig.dataset.film,
      playerVars: { autoplay: 1, controls: 0, modestbranding: 1, rel: 0, iv_load_policy: 3, playsinline: 1, fs: 0, disablekb: 1 },
      events: { onReady: e => { fig.classList.replace('loading', 'playing'); e.target.playVideo(); bar.querySelector('button')?.focus({ preventScroll: true }); },
        onError: () => { closeFilm(fig); fig.querySelector('.film-note')?.remove(); fig.insertAdjacentHTML('beforeend', `<p class="film-note" role="status">${esc(fw('failed'))}</p>`); } } });
  } catch {
    closeFilm(fig);
    fig.insertAdjacentHTML('beforeend', `<p class="film-note" role="status">${esc(fw('failed'))}</p>`);
  }
}
function initFilms() {
  $$('.film').forEach(fig => {
    fig.querySelector('.film-play')?.addEventListener('click', () => { fig.querySelector('.film-note')?.remove(); playFilm(fig); });
    fig.addEventListener('click', e => {
      const b = e.target.closest('[data-film-act]'), p = fig._player;
      if (!b) return;
      if (b.dataset.filmAct === 'close') return closeFilm(fig);
      if (!p) return;
      if (b.dataset.filmAct === 'toggle') {
        const paused = p.getPlayerState?.() === 2;
        paused ? p.playVideo() : p.pauseVideo();
        b.setAttribute('aria-pressed', String(!paused)); b.textContent = paused ? fw('pause') : fw('play');
      }
      if (b.dataset.filmAct === 'mute') {
        const muted = p.isMuted?.();
        muted ? p.unMute() : p.mute();
        b.setAttribute('aria-pressed', String(!muted)); b.textContent = muted ? fw('mute') : fw('unmute');
      }
    });
  });
}

// ————— the time machine —————
// The Watchmaking hero watch beats in Ajman time until a hand touches it. Then the
// crown comes out (the seconds hand stops, as it does when a watch is set) and turning
// it — or the dial — carries the hands through the years the models in the collection
// were introduced, 1937 to 2026. Every year, decade and count comes from watches.json.
const TM = { start: 1930, end: 2026, t: 2026, v: 0, travelling: false, drag: null, raf: 0, live: 0, year: null, decade: null,
  pieces: [], undated: [], detents: [], sec: 0, visible: true, hinted: false };
const TM_DECADES = [1930, 1940, 1950, 1960, 1970, 1980, 1990, 2000, 2010, 2020];
const TM_DECADE_NAMES = { 1930: ['الثلاثينيات', 'The 1930s'], 1940: ['الأربعينيات', 'The 1940s'], 1950: ['الخمسينيات', 'The 1950s'], 1960: ['الستينيات', 'The 1960s'], 1970: ['السبعينيات', 'The 1970s'], 1980: ['الثمانينيات', 'The 1980s'],
  1990: ['التسعينيات', 'The 1990s'], 2000: ['العقد الأول من الألفية', 'The 2000s'], 2010: ['العقد الثاني من الألفية', 'The 2010s'], 2020: ['العقد الثالث من الألفية', 'The 2020s'] };
const TM_YEARS_PER_TURN = 5, TM_PX_PER_YEAR = 22;
const tmDecadeOf = w => { const y = Number(w.yearReleased); if (y) return Math.floor(y / 10) * 10; const m = /^(\d{4})s$/.exec(w.yearLabelEn || ''); return m ? Number(m[1]) : null; };
const tmEraName = d => TM_DECADE_NAMES[d]?.[state.ar ? 0 : 1] || '';
const tmClamp = y => Math.min(TM.end, Math.max(TM.start, y));
const tmNum = v => state.ar ? indic(v) : String(v);
function tmSetYearWindow(year) {
  const digits = String(year).padStart(4, '0');
  $$('#yearWindow .tm-digit').forEach((g, c) => g.setAttribute('transform', `translate(0 ${-34 * Number(digits[c])})`));
}
function tmHands(h, m, s) {
  const rot = (id, deg) => $(id)?.setAttribute('transform', `rotate(${deg.toFixed(2)} 200 200)`);
  rot('#hourHand', h); rot('#minuteHand', m); rot('#secondHand', s);
}
function tmEraHand(t) {
  const deg = -120 + Math.max(0, Math.min(9, (t - 1930) / 10)) * (240 / 9);
  $('#eraHand')?.setAttribute('transform', `rotate(${deg.toFixed(2)} 124 200)`);
}
// Ajman keeps UTC+4 all year; eight beats a second, like a 28,800 vph calibre.
function tmLive() {
  const d = new Date(Date.now() + 4 * 3600e3), ms = d.getUTCMilliseconds();
  const s = d.getUTCSeconds() + (reduceMotion() ? 0 : Math.floor(ms / 125) / 8), m = d.getUTCMinutes() + s / 60, h = (d.getUTCHours() % 12) + m / 60;
  TM.sec = s * 6;
  tmHands(h * 30, m * 6, TM.sec);
  const year = d.getUTCFullYear();
  if (TM.year !== year) { TM.year = year; tmSetYearWindow(year); }
  tmEraHand(year);
}
function tmLoop() {
  cancelAnimationFrame(TM.live);
  if (TM.travelling || reduceMotion() || !TM.visible || document.hidden) return;
  tmLive();
  TM.live = requestAnimationFrame(tmLoop);
}
// the state of the machine at a (fractional) year
function tmRender() {
  const t = TM.t, frac = t - Math.floor(t);
  tmHands(((t - TM.start) / 12 * 360) % 360, frac * 360, TM.sec);
  tmEraHand(t);
  $('#tmKnurl')?.setAttribute('transform', `translate(0 ${((t * 24) % 4).toFixed(2)})`);
  const year = Math.floor(t + 1e-6);
  if (year !== TM.year) { TM.year = year; tmSetYearWindow(year); tmOnYear(year); }
  const era = $('#tm'); if (era) era.style.setProperty('--era', ((t - TM.start) / (TM.end - TM.start)).toFixed(3));
}
function tmOnYear(year) {
  const svg = $('#timeMachine');
  const decade = Math.floor(year / 10) * 10;
  svg?.setAttribute('aria-valuenow', String(year));
  tmRestLabel();
  // a detent is felt only under a hand on the crown — never on a deep link or a rail jump
  if (TM.drag && TM.detents.includes(year) && !reduceMotion() && navigator.userActivation?.isActive !== false) try { navigator.vibrate?.(6); } catch {}
  if (decade !== TM.decade) { TM.decade = decade; tmRenderEra(); }
  else tmMarkYear();
}
function tmCard(w) {
  const year = w.yearReleased ? tmNum(w.yearReleased) : local(w, 'yearLabel') || t('tmUndated');
  return `<article class="era-card" data-year="${esc(w.yearReleased || '')}"><button type="button" data-watch="${esc(w.slug)}" aria-label="${esc(t('explore') + ' — ' + local(w, 'name'))}"><figure>${royalPic(w, 'alt="" width="800" height="800" loading="lazy" decoding="async"', '(max-width: 700px) 60vw, 300px')}</figure><span class="era-card-year" dir="ltr">${esc(year)}</span><span class="era-card-maison">${esc(maison(w))}</span><span class="era-card-name">${esc(local(w, 'name'))}</span></button></article>`;
}
function tmRenderEra() {
  const box = $('#eraCards'), cap = $('#eraCaption');
  if (!box || !cap) return;
  if (!TM.travelling && TM.decade === null) {
    cap.textContent = t('tmNow');
    box.innerHTML = '';
    tmMarkRail();
    return;
  }
  const undated = TM.decade === 'undated';
  const list = undated ? TM.undated : TM.pieces.filter(w => tmDecadeOf(w) === TM.decade).sort((a, b) => (a.yearReleased || 0) - (b.yearReleased || 0));
  const title = undated ? t('tmUndated') : tmEraName(TM.decade);
  cap.innerHTML = `<span class="tm-era-name">${esc(title)}</span><span class="tm-era-count">${esc(list.length ? t('tmCount')(list.length) : t('tmNone'))}</span>${undated ? `<span class="tm-era-note">${esc(t('tmUndatedNote'))}</span>` : ''}`;
  box.innerHTML = list.map((w, i) => tmCard(w).replace('<article class="era-card"', `<article class="era-card" style="--i:${i}"`)).join('');
  tmMarkYear(); tmMarkRail();
}
function tmMarkYear() {
  $$('#eraCards .era-card').forEach(c => c.classList.toggle('now', Number(c.dataset.year) === TM.year));
}
function tmMarkRail() {
  $$('#eraRail [data-era]').forEach(b => b.setAttribute('aria-pressed', String(TM.travelling && String(TM.decade) === b.dataset.era)));
}
// what the slider announces, in the current language: at rest the watch keeps today's
// time, so it names the present rather than a year it is not showing
function tmRestLabel() {
  const svg = $('#timeMachine');
  if (!svg) return;
  if (!TM.travelling || !TM.year) return svg.setAttribute('aria-valuetext', t('tmNow'));
  const decade = Math.floor(TM.year / 10) * 10;
  svg.setAttribute('aria-valuetext', t('tmValue')(TM.year, tmEraName(decade), t('tmCount')(TM.pieces.filter(w => tmDecadeOf(w) === decade).length)));
}
function renderTimeMachine() {
  const rail = $('#eraRail');
  if (!rail || state.loading) return;
  TM.pieces = state.all.filter(w => tmDecadeOf(w) !== null);
  TM.undated = state.all.filter(w => tmDecadeOf(w) === null);
  TM.detents = [...new Set(TM.pieces.map(w => Number(w.yearReleased)).filter(Boolean))].sort((a, b) => a - b);
  const count = d => TM.pieces.filter(w => tmDecadeOf(w) === d).length;
  rail.innerHTML = TM_DECADES.map(d => `<button type="button" data-era="${d}" aria-pressed="false" class="${count(d) ? '' : 'empty'}"><b dir="ltr">${esc(tmNum(d))}</b><span>${esc(count(d) ? t('tmCount')(count(d)) : '—')}</span></button>`).join('')
    + (TM.undated.length ? `<button type="button" data-era="undated" aria-pressed="false"><b>${esc(t('tmUndated'))}</b><span>${esc(t('tmCount')(TM.undated.length))}</span></button>` : '');
  $$('#yearWindow text').forEach(el => { el.textContent = tmNum(el.dataset.d); });
  const hint = $('#tmHint'); if (hint) hint.hidden = TM.travelling;
  tmRestLabel();
  tmRenderEra();
  if (!TM.hinted) { TM.hinted = true; const m = /^#era-(\d{4})s$/.exec(location.hash) || (location.hash === '#era-undated' ? [0, 'undated'] : null); if (m) tmGoDecade(m[1] === 'undated' ? 'undated' : Number(m[1]), false); }
}
function tmBegin() {
  if (TM.travelling) return;
  TM.travelling = true;
  cancelAnimationFrame(TM.live);
  TM.t = tmClamp(TM.year || TM.end);
  $('#tm')?.classList.add('travelling');
  const now = $('#tmNow'), hint = $('#tmHint');
  if (now) now.hidden = false;
  if (hint) hint.hidden = true;
  TM.decade = null; TM.year = null;
  tmRender();
}
function tmEnd() {
  cancelAnimationFrame(TM.raf);
  const present = new Date(Date.now() + 4 * 3600e3).getUTCFullYear();
  const finish = () => {
    TM.travelling = false; TM.decade = null; TM.year = null;
    $('#tm')?.classList.remove('travelling');
    const now = $('#tmNow'), hint = $('#tmHint');
    if (now) now.hidden = true;
    if (hint) hint.hidden = false;
    if (location.hash.startsWith('#era-')) history.replaceState(null, '', location.pathname + location.search);
    tmRestLabel(); tmRenderEra(); tmLive(); tmLoop();
    $('#timeMachine')?.focus({ preventScroll: true });
  };
  if (reduceMotion()) return finish();
  tmTween(tmClamp(present), finish);
}
// ease the machine to a year: an expo-out, as everything that arrives on this site
function tmTween(target, done) {
  cancelAnimationFrame(TM.raf);
  const from = TM.t, dist = Math.abs(target - from), dur = Math.min(2200, 500 + dist * 40), t0 = performance.now();
  if (reduceMotion() || dist < .001) { TM.t = target; tmRender(); return done?.(); }
  const step = now => {
    const k = Math.min(1, (now - t0) / dur), e = k === 1 ? 1 : 1 - Math.pow(2, -10 * k);
    TM.t = from + (target - from) * e; tmRender();
    if (k < 1) TM.raf = requestAnimationFrame(step); else done?.();
  };
  TM.raf = requestAnimationFrame(step);
}
// the nearest year a model in the collection was introduced — the crown's detents
function tmDetent(t, dir = 0) {
  const d = TM.detents;
  if (!d.length) return Math.round(t);
  if (dir > 0) return d.find(y => y > t + .01) ?? d[d.length - 1];
  if (dir < 0) return [...d].reverse().find(y => y < t - .01) ?? d[0];
  return d.reduce((a, b) => Math.abs(b - t) < Math.abs(a - t) ? b : a);
}
function tmGoDecade(decade, hash = true) {
  tmBegin();
  if (decade === 'undated') {
    TM.decade = 'undated'; tmRenderEra();
    if (hash) history.replaceState(null, '', '#era-undated');
    return;
  }
  const first = TM.detents.find(y => Math.floor(y / 10) * 10 === decade) ?? decade;
  TM.decade = decade;
  tmTween(tmClamp(first), () => { TM.decade = null; TM.year = null; tmRender(); });
  if (hash) history.replaceState(null, '', `#era-${decade}s`);
}
// inertia after a throw, then settle into the nearest detent
function tmCoast() {
  cancelAnimationFrame(TM.raf);
  let last = performance.now();
  const step = now => {
    const dt = Math.min(.05, (now - last) / 1000); last = now;
    TM.t = tmClamp(TM.t + TM.v * dt);
    TM.v *= Math.exp(-3.2 * dt);
    if (TM.t === TM.start || TM.t === TM.end) TM.v = 0;
    tmRender();
    if (Math.abs(TM.v) > .7) TM.raf = requestAnimationFrame(step);
    else tmTween(tmDetent(TM.t));
  };
  TM.raf = requestAnimationFrame(step);
}
function initTimeMachine() {
  const svg = $('#timeMachine');
  if (!svg) return;
  const pt = e => { const r = svg.getBoundingClientRect(); return { x: (e.clientX - r.left) * 440 / r.width, y: (e.clientY - r.top) * 400 / r.height }; };
  const angle = p => Math.atan2(p.y - 200, p.x - 200) * 180 / Math.PI;
  svg.addEventListener('pointerdown', e => {
    if (e.button !== undefined && e.button !== 0) return;
    if (e.target.closest?.('#tmSlide')) return; // the repeater's slide is its own
    const p = pt(e), crown = e.target.closest?.('#crown');
    if (!crown && Math.hypot(p.x - 200, p.y - 200) > 196) return;
    e.preventDefault();
    tmBegin();
    cancelAnimationFrame(TM.raf);
    TM.drag = { mode: crown ? 'crown' : 'dial', y: p.y, a: angle(p), samples: [[performance.now(), TM.t]] };
    svg.setPointerCapture?.(e.pointerId);
    svg.classList.add('dragging');
  });
  svg.addEventListener('pointermove', e => {
    const g = TM.drag; if (!g) return;
    const p = pt(e);
    if (g.mode === 'crown') { TM.t = tmClamp(TM.t + (g.y - p.y) / TM_PX_PER_YEAR); g.y = p.y; }
    else { const a = angle(p); let da = a - g.a; if (da > 180) da -= 360; if (da < -180) da += 360; g.a = a; TM.t = tmClamp(TM.t + da / 360 * TM_YEARS_PER_TURN); }
    const now = performance.now(); g.samples.push([now, TM.t]); while (g.samples.length > 2 && now - g.samples[0][0] > 90) g.samples.shift();
    tmRender();
  });
  const release = e => {
    const g = TM.drag; if (!g) return;
    TM.drag = null; svg.classList.remove('dragging');
    try { svg.releasePointerCapture?.(e.pointerId); } catch {}
    const [a, b] = [g.samples[0], g.samples[g.samples.length - 1]];
    TM.v = b[0] > a[0] ? (b[1] - a[1]) / ((b[0] - a[0]) / 1000) : 0;
    if (reduceMotion()) { TM.v = 0; TM.t = tmDetent(TM.t); tmRender(); } else tmCoast();
  };
  svg.addEventListener('pointerup', release);
  svg.addEventListener('pointercancel', release);
  let wheelTimer;
  svg.addEventListener('wheel', e => {
    e.preventDefault();
    tmBegin(); cancelAnimationFrame(TM.raf);
    TM.t = tmClamp(TM.t + e.deltaY / 120); tmRender();
    clearTimeout(wheelTimer); wheelTimer = setTimeout(() => tmTween(tmDetent(TM.t)), 220);
  }, { passive: false });
  svg.addEventListener('keydown', e => {
    const fwd = state.ar ? 'ArrowLeft' : 'ArrowRight', back = state.ar ? 'ArrowRight' : 'ArrowLeft';
    const go = y => { e.preventDefault(); tmBegin(); tmTween(tmClamp(y)); };
    if (e.key === fwd || e.key === 'ArrowUp') go(tmDetent(TM.t, 1));
    else if (e.key === back || e.key === 'ArrowDown') go(tmDetent(TM.t, -1));
    else if (e.key === 'PageUp') go(TM.t + 10);
    else if (e.key === 'PageDown') go(TM.t - 10);
    else if (e.key === 'Home') go(TM.start);
    else if (e.key === 'End') go(TM.end);
    else if (e.key === 'Escape' && TM.travelling) { e.preventDefault(); tmEnd(); }
  });
  $('#eraRail')?.addEventListener('click', e => { const b = e.target.closest('[data-era]'); if (b) tmGoDecade(b.dataset.era === 'undated' ? 'undated' : Number(b.dataset.era)); });
  $('#tmNow')?.addEventListener('click', tmEnd);
  const hero = $('.craft-hero');
  if (hero && 'IntersectionObserver' in window) new IntersectionObserver(([en]) => { TM.visible = en.isIntersecting; tmLoop(); }).observe(hero);
  document.addEventListener('visibilitychange', tmLoop);
  tmLive(); tmLoop(); initRepeater(svg, pt, angle);
}

// ————— the time machine is a minute repeater (owner's request, 27 Dec 2026) —————
// Its slide, on the case band at nine o'clock, travels down 54°; drawn far enough, or tapped, it strikes Ajman's time
// on the two gongs of gongs.js, then creeps home as a repeater's governor lets it. The button under it does the same.
const REP = { quiet: null, timers: [], travel: 0, busy: false, raf: 0 };
function repKnob(deg) { REP.travel = deg; $('#tmSlide .tm-slide-knob')?.setAttribute('transform', `rotate(${(-deg).toFixed(2)} 200 200)`); }
function repSay(text) { const el = $('#tmStrikeSay'); if (el) el.textContent = text; }
function repButton(on) {
  const b = $('#tmStrike'); if (!b) return; const span = b.querySelector('span');
  b.setAttribute('aria-pressed', String(on));
  span.dataset.ar = on ? 'إيقاف الدقّات' : 'اسمع الوقت'; span.dataset.en = on ? 'Stop the strike' : 'Hear the time';
  span.textContent = state.ar ? span.dataset.ar : span.dataset.en;
}
function repHome(ms) {
  cancelAnimationFrame(REP.raf); const from = REP.travel, t0 = performance.now();
  const step = now => { const k = Math.min(1, (now - t0) / Math.max(1, ms)); repKnob(from * (1 - k)); if (k < 1) REP.raf = requestAnimationFrame(step); };
  if (reduceMotion() || ms < 30) repKnob(0); else REP.raf = requestAnimationFrame(step);
}
function repStop(say = true) {
  REP.timers.forEach(clearTimeout); REP.timers = []; if (REP.quiet) REP.quiet(); REP.quiet = null; REP.busy = false;
  $('#timeMachine')?.classList.remove('striking', 'lo', 'hi'); repButton(false); repHome(600);
  if (say) repSay('');
}
function tmStrike() {
  const G = window.museumGongs; if (!G) return;
  if (REP.busy) { repStop(); return; }
  const now = new Date(Date.now() + 144e5), h = now.getUTCHours(), m = now.getUTCMinutes(), list = G.strikes(h, m), end = list[list.length - 1].at + 1.6;
  REP.busy = true; repButton(true); repKnob(54);
  const svg = $('#timeMachine'); svg?.classList.add('striking');
  const head = state.ar ? `الوقت الآن في عجمان ${indic(String(h % 12 || 12))}:${indic(String(m).padStart(2, '0'))} — ` : `Now in Ajman, ${h % 12 || 12}:${String(m).padStart(2, '0')} — `;
  repSay(head);
  REP.quiet = window.museumGongs.ring(list) || null;   // false where the device has no sound: the strike is still read aloud in words
  const so = {};
  for (const s of list) REP.timers.push(setTimeout(() => {
    if (s.h) so.h = s.h; if (s.q) so.q = s.q; if (s.m) so.m = s.m;
    repSay(head + G.reading(so));
    if (svg && !reduceMotion()) { svg.classList.remove('lo', 'hi'); void svg.getBoundingClientRect(); svg.classList.add(s.gong); }
    try { navigator.vibrate?.(s.gong === 'lo' ? 22 : 12); } catch {}
  }, (s.at + .06) * 1000));
  repHome(end * 1000);
  REP.timers.push(setTimeout(() => { REP.quiet = null; REP.busy = false; svg?.classList.remove('striking', 'lo', 'hi'); repButton(false); }, end * 1000));
}
function initRepeater(svg, pt, angle) {
  const slide = $('#tmSlide'); if (!slide) return;   // gongs.js arrives after this file; it is asked for only at the press
  $('#tmStrike')?.addEventListener('click', tmStrike);
  let drag = null;
  slide.addEventListener('pointerdown', e => {
    if (REP.busy || (e.button !== undefined && e.button !== 0)) return;
    e.preventDefault(); e.stopPropagation(); cancelAnimationFrame(REP.raf);
    drag = { a: angle(pt(e)), moved: 0, t: performance.now() }; slide.setPointerCapture?.(e.pointerId); svg.classList.add('arming');
  });
  slide.addEventListener('pointermove', e => {
    if (!drag) return; const a = angle(pt(e)); let d = a - drag.a; if (d > 180) d -= 360; if (d < -180) d += 360; drag.a = a;
    drag.moved += Math.abs(d); repKnob(Math.max(0, Math.min(54, REP.travel - d)));
  });
  const let_go = e => {
    if (!drag) return; const tap = drag.moved < 4 && performance.now() - drag.t < 600; drag = null; svg.classList.remove('arming');
    try { slide.releasePointerCapture?.(e.pointerId); } catch {}
    if (tap || REP.travel > 34) tmStrike(); else repHome(300);
  };
  slide.addEventListener('pointerup', let_go); slide.addEventListener('pointercancel', let_go);
  document.addEventListener('visibilitychange', () => { if (document.hidden && REP.busy) repStop(); });
}

// ————— exhibition —————
const STOPS = [
  { slug: 'rolex-daytona-6263-quraysh-hawk', chapterAr: 'أثر التاريخ', chapterEn: 'The imprint of history',
    ar: 'ميناءٌ لا تخطئه العين: صقر قريش، شعار الدولة، على كرونوغراف دايتونا من سبعينيات القرن الماضي.',
    en: 'A dial of unmistakable character: the Hawk of Quraysh, emblem of the nation, on a Daytona chronograph of the 1970s.' },
  { slug: 'fp-journe-tourbillon-souverain', chapterAr: 'خيال الحركة', chapterEn: 'Mechanical imagination',
    ar: 'توربيونٌ يدور على مرأى العين، إلى جانب ميناءٍ من اليشم الأخضر؛ هندسةٌ تُرى قبل أن تُفهم.',
    en: 'A tourbillon turning in plain sight beside a green jade dial: engineering you see before you understand it.' },
  { slug: 'richard-mille-rm-26-02-tourbillon-evil-eye', chapterAr: 'جرأة الرمز', chapterEn: 'The daring of symbol',
    ar: 'عينٌ ولهبٌ منحوتان تحت زجاج توربيون يدوي التعبئة من ريتشارد ميل؛ جرأةٌ في المادة والرمز معاً.',
    en: 'An eye and a flame sculpted beneath the crystal of a hand-wound Richard Mille tourbillon: daring in material and symbol alike.' }
];
const tour = { index: 0, timer: null };
function showStop(i, updateHash = true) {
  if (!state.all.length) return;
  tour.index = (i + STOPS.length) % STOPS.length;
  const stop = STOPS[tour.index], w = bySlug(stop.slug);
  if (!w) return;
  const img = $('#tourImage');
  img.src = royalImage(w);
  img.alt = t('royalAlt')(local(w, 'name'));
  $('#tourChapter').textContent = state.ar ? stop.chapterAr : stop.chapterEn;
  $('#tourBrand').textContent = maison(w);
  $('#tourName').textContent = local(w, 'name');
  $('#tourRef').textContent = reference(w);
  $('#tourText').textContent = state.ar ? stop.ar : stop.en;
  $('#tourCount').textContent = state.ar ? `${indic(tour.index + 1)} / ${indic(STOPS.length)}` : `${tour.index + 1} / ${STOPS.length}`;
  $('#tourPrev').disabled = tour.index === 0;
  $('#tourNext').disabled = tour.index === STOPS.length - 1;
  $('#tourDots').innerHTML = STOPS.map((s, n) => `<button type="button" aria-label="${esc(local(bySlug(s.slug) || {}, 'name'))}" aria-current="${n === tour.index}" data-stop="${n}"></button>`).join('');
  const play = $('#tourPlay'), playing = !!tour.timer;
  play.setAttribute('aria-pressed', String(playing));
  const span = play.querySelector('span');
  span.dataset.ar = playing ? words.ar.tourPause : words.ar.tourPlay;
  span.dataset.en = playing ? words.en.tourPause : words.en.tourPlay;
  span.textContent = state.ar ? span.dataset.ar : span.dataset.en;
  if (updateHash) history.replaceState(null, '', '#' + stop.slug);
}
function initExhibition() {
  if (page !== 'exhibition') return;
  const stopTour = () => { clearInterval(tour.timer); tour.timer = null; };
  $('#tourPrev').onclick = () => { stopTour(); showStop(tour.index - 1); };
  $('#tourNext').onclick = () => { stopTour(); showStop(tour.index + 1); };
  $('#tourDots').onclick = e => { const b = e.target.closest('[data-stop]'); if (b) { stopTour(); showStop(Number(b.dataset.stop)); } };
  $('#tourDetail').onclick = () => { state.list = STOPS.map(s => bySlug(s.slug)).filter(Boolean); openDetail(bySlug(STOPS[tour.index].slug)); };
  $('#tourPlay').onclick = () => {
    if (tour.timer) { stopTour(); showStop(tour.index, false); return; }
    tour.timer = setInterval(() => { if (!document.hidden && !$('#detail').open && !document.documentElement.dataset.reading) showStop(tour.index + 1); }, 7000);
    showStop(0);
  };
}
function exhibitionStartIndex() {
  const hash = decodeURIComponent(location.hash.slice(1));
  const i = STOPS.findIndex(s => s.slug === hash);
  return i < 0 ? 0 : i;
}

// ————— a private invitation: ?for=Name makes this a one-of-one edition —————
function guestName() {
  let name = '';
  // ?for= (older links) or #for= (since 28 Dec 2026: after the #, the name is never sent to any server)
  try { name = new URLSearchParams(location.search).get('for') || new URLSearchParams(location.hash.slice(1)).get('for') || ''; } catch {}
  name = name.replace(/[\u0000-\u001f<>]/g, '').trim().slice(0, 60);
  try {
    if (name) sessionStorage.setItem('ammar-guest', name);
    else name = sessionStorage.getItem('ammar-guest') || '';
  } catch {}
  return name;
}
const guest = guestName();
function renderGuest() {
  if (!guest) return;
  for (const [id, key] of [['#invite', 'invite'], ['#edition', 'edition'], ['#veilGuest', 'invite']]) {
    const el = $(id);
    if (el) { el.textContent = t(key)(guest); el.hidden = false; }
  }
}
function initVeil() {
  const veil = $('#veil');
  if (!veil) return;
  let seen = false;
  try { seen = sessionStorage.getItem('ammar-veil') === '1'; sessionStorage.setItem('ammar-veil', '1'); } catch {}
  // the motion layer choreographs the hero after this; it listens for 'museum:veil'
  const lifted = () => { document.documentElement.dataset.veil = 'lifted'; document.dispatchEvent(new Event('museum:veil')); };
  if (seen || reduceMotion()) return lifted();
  veil.hidden = false;
  veil.setAttribute('aria-hidden', 'true');
  let done = false;
  const lift = () => { if (done) return; done = true; veil.classList.add('lift'); lifted(); setTimeout(() => { veil.hidden = true; }, 1100); };
  const timer = setTimeout(lift, 2000);
  setTimeout(() => { lift(); veil.hidden = true; }, 7000); // the hard fallback: never a veil past seven seconds
  veil.addEventListener('click', () => { clearTimeout(timer); lift(); }, { once: true });
  document.addEventListener('keydown', () => { clearTimeout(timer); lift(); }, { once: true });
}

// ————— the piece of the day: one photograph of His Highness per Gulf day —————
function pieceOfTheDay() {
  const pool = state.all.filter(w => w.royalPairing === 'photograph' && !w.identityReview).sort((a, b) => a.slug.localeCompare(b.slug));
  if (!pool.length) return null;
  const parts = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Dubai' }).format(new Date());
  const day = Math.floor(Date.parse(parts + 'T00:00:00Z') / 86400000);
  return pool[((day % pool.length) + pool.length) % pool.length];
}
function renderToday() {
  const fig = $('#todayFigure');
  if (!fig || state.loading) return;
  const w = pieceOfTheDay();
  if (!w) return;
  fig.innerHTML = `<figure class="royal">${royalPic(w, `alt="${esc(t('royalAlt')(local(w, 'name')))}" width="1600" height="1600" loading="lazy" decoding="async"`, '(max-width: 899px) 92vw, 56vw')}</figure>`;
  const d = datesToday();
  $('#todayDate').textContent = t('todayOf')(d.hijri, d.greg);
  $('#todayMaison').textContent = maison(w);
  $('#todayTitle').textContent = local(w, 'name');
  $('#todayRef').textContent = reference(w);
  $('#todayStory').textContent = local(w, 'editorial');
  $('#todayOpen').dataset.watch = w.slug;
}

// ————— the collection on a single dial —————
// Every dated piece becomes an index, in chronological order, clockwise from twelve.
const dial = { pieces: [], index: 0 };
const yearOf = w => Number(w.yearReleased) || (w.yearLabelEn ? parseInt(w.yearLabelEn, 10) + 5 : 0);
function renderDial() {
  const marks = $('#dialMarks');
  if (!marks || state.loading) return;
  dial.pieces = state.all.filter(w => yearOf(w) > 1900).sort((a, b) => yearOf(a) - yearOf(b) || a.slug.localeCompare(b.slug));
  const n = dial.pieces.length;
  const angle = i => i * 360 / n;
  marks.innerHTML = dial.pieces.map((w, i) => {
    const a = angle(i) * Math.PI / 180, r = 44;
    return `<button type="button" role="option" class="dial-mark" data-dial="${i}" aria-selected="${i === dial.index}" tabindex="${i === dial.index ? 0 : -1}" aria-label="${esc(local(w, 'name') + ' — ' + (w.yearReleased || local(w, 'yearLabel')))}" style="left:${(50 + r * Math.sin(a)).toFixed(2)}%;top:${(50 - r * Math.cos(a)).toFixed(2)}%;--a:${angle(i).toFixed(2)}deg"><i aria-hidden="true"></i></button>`;
  }).join('');
  const decades = $('#dialDecades');
  const seen = new Set();
  let lastLabel = -Infinity;
  decades.innerHTML = dial.pieces.map((w, i) => {
    const dec = Math.floor(yearOf(w) / 10) * 10;
    if (seen.has(dec)) return '';
    seen.add(dec);
    // numerals only where there is room: never two within 20° of each other
    if (angle(i) - lastLabel < 20) return '';
    lastLabel = angle(i);
    const a = angle(i) * Math.PI / 180;
    return `<text x="${(200 + 128 * Math.sin(a)).toFixed(1)}" y="${(200 - 128 * Math.cos(a) + 4).toFixed(1)}">${state.ar ? indic(dec) : dec}</text>`;
  }).join('');
  selectDial(dial.index, false);
}
function selectDial(i, focus = true) {
  const n = dial.pieces.length;
  if (!n) return;
  dial.index = (i + n) % n;
  const w = dial.pieces[dial.index];
  $$('#dialMarks .dial-mark').forEach((b, k) => { b.setAttribute('aria-selected', String(k === dial.index)); b.tabIndex = k === dial.index ? 0 : -1; });
  if (focus) $(`#dialMarks [data-dial="${dial.index}"]`)?.focus({ preventScroll: true });
  const hand = $('#dialHand');
  if (hand) hand.style.transform = `rotate(${(dial.index * 360 / n).toFixed(2)}deg)`;
  $('#dialCentre').innerHTML = royalPic(w, 'alt="" width="800" height="800" loading="lazy"', '(max-width: 700px) 46vw, 320px');
  const year = w.yearReleased ? (state.ar ? indic(w.yearReleased) : w.yearReleased) : local(w, 'yearLabel');
  $('#dialCaption').innerHTML = `<span class="year">${esc(year)}</span><span class="maison">${esc(maison(w))}</span><h3>${esc(local(w, 'name'))}</h3><button type="button" class="link" data-watch="${esc(w.slug)}"><span>${esc(t('dialOpen'))}</span><span class="arrow" aria-hidden="true">→</span></button>`;
}
function initDial() {
  const marks = $('#dialMarks');
  if (!marks) return;
  marks.addEventListener('pointerover', e => { const b = e.target.closest('[data-dial]'); if (b) selectDial(Number(b.dataset.dial), false); });
  marks.addEventListener('focusin', e => { const b = e.target.closest('[data-dial]'); if (b && Number(b.dataset.dial) !== dial.index) selectDial(Number(b.dataset.dial), false); });
  marks.addEventListener('keydown', e => {
    const step = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key];
    if (step) { e.preventDefault(); e.stopPropagation(); selectDial(dial.index + step); }
    if (e.key === 'Home') { e.preventDefault(); selectDial(0); }
    if (e.key === 'End') { e.preventDefault(); selectDial(dial.pieces.length - 1); }
  });
  marks.addEventListener('click', e => { const b = e.target.closest('[data-dial]'); if (b) { e.stopPropagation(); openDetail(dial.pieces[Number(b.dataset.dial)]); } });
}

// ————— the loupe: a jeweller's lens over the royal image —————
// The watchmaker's loupe: a circle that magnifies three times. A mouse carries it whenever it is over the photograph;
// a finger, a pen or the keyboard (arrow keys) once the visitor takes it up with the switch beside the photograph.
const LOUPE = { on: false, hide: null, centre: null };
// Let <picture> retain the current frame until the larger source is ready.
// Only maker views have responsive sources. Archive photographs are already full size.
function requestDetail(zoom) {
  for (const el of zoom.querySelectorAll('picture [srcset]')) {
    if (el.sizes !== '1600px') el.sizes = '1600px';
  }
}
function attachLoupe(zoom) {
  const lens = document.createElement('span');
  lens.className = 'loupe'; lens.setAttribute('aria-hidden', 'true');
  zoom.append(lens);
  const power = 3; let at = null, current = null;
  zoom.addEventListener('load', e => {
    if (e.target !== zoom.querySelector('img') || !zoom.isConnected) return;
    if (at && lens.classList.contains('on')) place(...at);
    else if (LOUPE.on && !zoom.hidden) LOUPE.centre?.();
  }, true);
  const place = (x, y) => {
    const r = zoom.getBoundingClientRect(), size = lens.offsetWidth || 200; x = Math.max(0, Math.min(r.width, x)); y = Math.max(0, Math.min(r.height, y)); at = [x, y];
    lens.style.left = (x - size / 2) + 'px'; lens.style.top = (y - size / 2) + 'px';
    const img = zoom.querySelector('img');   // the view may have changed
    if (img !== current) { current = img; requestDetail(zoom); }
    if (!img.naturalWidth) return;
    lens.style.backgroundImage = `url("${img.currentSrc || img.src}")`;
    lens.style.backgroundSize = `${r.width * power}px ${r.height * power}px`;
    lens.style.backgroundPosition = `${-(x * power - size / 2)}px ${-(y * power - size / 2)}px`;
    lens.classList.add('on');
  };
  const hide = () => lens.classList.remove('on');
  const from = e => { const r = zoom.getBoundingClientRect(); place(e.clientX - r.left, e.clientY - r.top); };
  LOUPE.hide = hide; LOUPE.centre = () => {
    if (!zoom.isConnected || $('#zoom') !== zoom || !LOUPE.on) return;
    zoom.setAttribute('aria-pressed','false'); zoom.setAttribute('aria-label',t('zoom'));
    const r = zoom.getBoundingClientRect(), royal = /\/assets\/royal\//.test(zoom.querySelector('img')?.currentSrc || zoom.querySelector('img')?.src || ''); place(r.width * (royal ? .75 : .5), r.height / 2); };   // in his photograph the watch stands on the right half: the lens opens on it
  zoom.addEventListener('pointermove', e => {
    if (zoom.getAttribute('aria-pressed') === 'true' || (e.pointerType !== 'mouse' && !LOUPE.on)) { hide(); return; }
    from(e);
  });
  zoom.addEventListener('pointerdown', e => { if (LOUPE.on && e.pointerType !== 'mouse') {
      try { zoom.setPointerCapture(e.pointerId); } catch {}
      from(e);
    } });
  zoom.addEventListener('pointerleave', e => { if (e.pointerType === 'mouse' && !LOUPE.on) hide(); });
  zoom.addEventListener('keydown', e => {
    const enlarged = zoom.getAttribute('aria-pressed') === 'true';
    if (e.key === 'Escape' && (LOUPE.on || enlarged)) {
      e.preventDefault();
      if (LOUPE.on) $('#loupeToggle')?.click();
      if (enlarged) { zoom.setAttribute('aria-pressed','false'); zoom.setAttribute('aria-label',t('zoom')); }
      hide(); return;
    }
    if (e.key === 'Home' && LOUPE.on) { e.preventDefault(); LOUPE.centre?.(); return; }
    if (enlarged) {
      const move = { ArrowLeft:[-1,0], ArrowRight:[1,0], ArrowUp:[0,-1], ArrowDown:[0,1], Home:[0,0] }[e.key];
      if (!move) return;
      e.preventDefault();
      for (const [i,axis] of ['--zx','--zy'].entries()) {
        const old = parseFloat(zoom.style.getPropertyValue(axis) || '50');
        const next = e.key === 'Home' ? 50 : Math.max(0,Math.min(100,old+move[i]*(e.shiftKey?15:5)));
        zoom.style.setProperty(axis,next+'%');
      }
      return;
    }
    if (!LOUPE.on || !at) return; const step = e.shiftKey ? 40 : 12, k = { ArrowLeft: [-step, 0], ArrowRight: [step, 0], ArrowUp: [0, -step], ArrowDown: [0, step] }[e.key];
    if (k) { e.preventDefault(); place(at[0] + k[0], at[1] + k[1]); }
  });
  if (LOUPE.on) requestAnimationFrame(LOUPE.centre);
}


// ————— the procession: every royal photograph, two rows in counter-motion —————
// Driven by requestAnimationFrame at a constant speed (the CSS motion language has no
// linear curve, by design). The duplicate half of each track is aria-hidden and
// unfocusable, so keyboard and screen-reader users meet each piece once. It rests while
// hovered or focused, while off screen or in a background tab, and when paused with the
// visible control (WCAG 2.2.2). Under reduced motion it is a still, hand-scrolled shelf.
const proc = { paused: false, hold: false, visible: false, raf: 0, last: 0, x: [0, 0] };
function procItem(w, dup) {
  const label = esc(local(w, 'name'));
  const pic = royalPic(w, `alt="${dup ? '' : esc(t('royalAlt')(local(w, 'name')))}" width="800" height="800" loading="lazy" decoding="async"`, '(max-width: 600px) 180px, (max-width: 1280px) 22vw, 280px');
  const inner = `${pic}<span class="proc-cap"><span class="maison">${esc(maison(w))}</span><b>${label}</b></span>`;
  const hide = dup ? ' aria-hidden="true" tabindex="-1"' : '';
  return $('#detail')
    ? `<button type="button" class="proc-item" data-watch="${esc(w.slug)}"${hide}>${inner}</button>`
    : `<a class="proc-item" href="/sheikh-ammar-horology-gallery/collection/#${esc(w.slug)}"${hide}>${inner}</a>`;
}
function buildProcession() {
  const a = $('#procRowA'), b = $('#procRowB');
  if (!a || !b || state.loading || state.error) return;
  const all = state.all.filter(w => royalImage(w));
  const half = Math.ceil(all.length / 2);
  const rows = [all.slice(0, half), all.slice(half).reverse()];
  [a, b].forEach((row, i) => {
    const items = rows[i];
    row.innerHTML = `<div class="proc-track">${items.map(w => procItem(w, false)).join('')}${items.map(w => procItem(w, true)).join('')}</div>`;
  });
  setProcPaused(proc.paused);
  startProcession();
}
function procStep(now) {
  proc.raf = 0;
  const dt = Math.min(64, now - (proc.last || now)); proc.last = now;
  const moving = !proc.paused && !proc.hold && proc.visible && !document.hidden;
  $$('#procession .proc-track').forEach((track, i) => {
    const loop = track.scrollWidth / 2;
    if (!loop) return;
    if (moving) proc.x[i] = (proc.x[i] + dt * 0.032) % loop;   // ~32 px a second
    const x = i === 0 ? -proc.x[i] : proc.x[i] - loop;
    track.style.transform = `translate3d(${x.toFixed(2)}px,0,0)`;
  });
  if (moving) proc.raf = requestAnimationFrame(procStep);
  else proc.last = 0;
}
function startProcession() {
  if (!proc.raf && $('#procession') && !reduceMotion()) proc.raf = requestAnimationFrame(procStep);
}
function setProcPaused(p) {
  proc.paused = p;
  const btn = $('#procPause');
  if (!btn) return;
  btn.setAttribute('aria-pressed', String(p));
  const span = btn.querySelector('span');
  const ar = p ? 'استئناف الموكب' : 'إيقاف الموكب', en = p ? 'Resume the procession' : 'Pause the procession';
  span.dataset.ar = ar; span.dataset.en = en; span.textContent = state.ar ? ar : en;
  startProcession();
}
function initProcession() {
  const sec = $('#procession'), btn = $('#procPause');
  if (!sec || !btn) return;
  if (reduceMotion()) { btn.hidden = true; sec.classList.add('still'); return; }
  btn.onclick = () => setProcPaused(!proc.paused);
  const rows = sec.querySelector('.proc-rows');
  const hold = v => { proc.hold = v; startProcession(); };
  rows.addEventListener('pointerenter', e => { if (e.pointerType === 'mouse') hold(true); });
  rows.addEventListener('pointerleave', () => hold(false));
  rows.addEventListener('focusin', e => { if (e.target.matches(':focus-visible')) hold(true); });
  rows.addEventListener('focusout', () => hold(false));
  document.addEventListener('visibilitychange', startProcession);
  if ('IntersectionObserver' in window) new IntersectionObserver(([e]) => { proc.visible = e.isIntersecting; startProcession(); }).observe(sec);
  else proc.visible = true;
}

// ————— a gold hairline that measures how far through the page you are —————
function initProgressLine() {
  const bar = $('#progressLine');
  if (!bar) return;
  let queued = false;
  const update = () => {
    queued = false;
    const max = document.documentElement.scrollHeight - innerHeight;
    bar.style.transform = `scaleX(${max > 0 ? Math.min(1, scrollY / max) : 0})`;
  };
  addEventListener('scroll', () => { if (!queued) { queued = true; requestAnimationFrame(update); } }, { passive: true });
  addEventListener('resize', update);
  update();
}

// ————— /collection/#slug opens that piece (the Craft page's procession links here) —————
function openFromHash() {
  if (page !== 'collection' || !$('#detail')) return;
  const w = bySlug(decodeURIComponent(location.hash.slice(1)));
  if (w) openDetail(w);
}

// ————— scroll reveals —————
let revealObserver;
function observeReveals() {
  const els = $$('.reveal:not(.seen)');
  if (!('IntersectionObserver' in window) || reduceMotion()) { els.forEach(e => e.classList.add('seen')); return; }
  revealObserver ||= new IntersectionObserver(entries => entries.forEach(e => {
    if (e.isIntersecting) { e.target.classList.add('seen'); revealObserver.unobserve(e.target); }
  }), { rootMargin: '0px 0px -8% 0px' });
  els.forEach(e => revealObserver.observe(e));
  // titles draw their gold rule when they come into view
  const titles = $$('.title:not(.drawn)');
  if (!('IntersectionObserver' in window) || reduceMotion()) { titles.forEach(e => e.classList.add('drawn')); return; }
  const io = new IntersectionObserver(entries => entries.forEach(e => { if (e.isIntersecting) { e.target.classList.add('drawn'); io.unobserve(e.target); } }), { rootMargin: '0px 0px -10% 0px' });
  titles.forEach(e => io.observe(e));
}

// ————— the keeper's edits —————
// What the owner publishes from /admin/ is one small file, owner/edits.json, laid over the museum
// as it was built: wording by its original text, pieces by slug, pictures by path. An empty file
// changes nothing. Inside the admin board's preview the unpublished draft is read instead.
const OWNER = '/sheikh-ammar-horology-gallery/owner/', ROOT = OWNER.slice(0, -6);
const ownerSrc = s => /^blob:/.test(s) ? s : OWNER + s;
const copyLines = () => [...FRAMES, ...STOPS, ...REEL_FRAMES, ...CROWNS, ...Object.values(WATCH_PARTS)].filter(o => o.ar);
// the wording this script writes itself, offered to the board as it was before any edit
window.museumCopy = copyLines().map(({ ar, en }) => ({ ar, en }));
const plainMark = s => esc(s).replace(/&lt;(\/?em|br)&gt;/g, '<$1>');
const editsReady = (async () => {
  try {
    if (window.name === 'museum-preview' && parent !== window && parent.museumDraft) return parent.museumDraft();
    const r = await fetch('/sheikh-ammar-horology-gallery/owner/edits.json', { cache: 'no-cache' }), e = r.ok ? await r.json() : null;
    return e?.v === 1 ? e : {};
  } catch { return {}; }
})();
function editPiece(w, f) {
  const own = f.photo ? { royalImage: ownerSrc(f.photo), royalSrcset: f.small ? { webp: `${ownerSrc(f.small)} 600w, ${ownerSrc(f.photo)} 1600w` } : null, ownPhoto: true } : {};
  return { ...w, ...f, ...own, extra: Object.values(f.extra || {}).sort((a, b) => a.at - b.at).map(x => ({ ...x, src: ownerSrc(x.src) })) };
}
function mergeLedger(list, e) {
  Object.values(e.added || {}).forEach(f => { if (f.brandAr) maisonAr[f.brand] = f.brandAr; });
  const fresh = Object.entries(e.added || {}).map(([slug, f]) => editPiece({ id: slug, slug, royalPairing: 'photograph', wornClaim: true, displayOrder: 900 + (f.at || 0) % 1e3 }, f));
  return [...list.map(w => e.watches?.[w.slug] ? editPiece(w, e.watches[w.slug]) : w), ...fresh].filter(w => !e.hidden?.[w.slug]);
}
function applyEdits(e) {
  if (e.words) {
    $$('[data-ar][data-en]').forEach(el => {
      const v = e.words[`${el.dataset.ar}|${el.dataset.en}`]; if (!v) return;
      const html = el.hasAttribute('data-html'); el.dataset.ar = html ? plainMark(v.ar) : v.ar; el.dataset.en = html ? plainMark(v.en) : v.en;
    });
    copyLines().forEach(o => { const v = e.words[`${o.ar}|${o.en}`]; if (v) { o.ar = v.ar; o.en = v.en; } });
  }
  const swap = (img, src) => { img.closest('picture')?.querySelectorAll('source').forEach(s => s.remove()); ['srcset', 'data-srcset', 'data-src'].forEach(a => img.removeAttribute(a)); img.src = ownerSrc(src); };
  FRAMES.forEach(f => { const src = f.img && e.images?.[f.img.slice(ROOT.length)]; if (src) f.img = ownerSrc(src); });
  $$('main img, .menu-figure img').forEach(img => {
    const path = (img.dataset.src || img.getAttribute('src') || '').slice(ROOT.length), slug = path.match(/royal\/(?:v\/)?(.+?)(?:-\d+)?\.\w+$/)?.[1];
    const src = e.images?.[path] || e.watches?.[slug]?.photo; if (src) swap(img, src);
  });
  const shots = Object.values(e.gallery || {}).sort((a, b) => a.at - b.at), life = $('.life');
  if (life && shots.length) life.insertAdjacentHTML('beforeend', `<div class="life-grid life-owner">${shots.map(s => `<figure><div class="life-frame"><img src="${esc(ownerSrc(s.src))}" alt="${esc(s.ar)}" data-alt-ar="${esc(s.ar)}" data-alt-en="${esc(s.en)}" loading="lazy"></div><figcaption data-ar="${esc(s.ar)}" data-en="${esc(s.en)}">${esc(s.ar)}</figcaption></figure>`).join('')}</div>`);
  if (e.words || e.gallery) applyLanguage();
}
// the vitrine reads the same ledger, edits included
window.museumLedger = () => Promise.all([fetch('/sheikh-ammar-horology-gallery/watches.json').then(r => { if (!r.ok) throw Error('load'); return r.json(); }), editsReady]).then(([d, e]) => mergeLedger(d.watches, e));

// ————— data —————
// fetched once, by whoever asks first: the page itself, a press on a piece, or a link to one
let ledgerOnce = null;
const ledger = () => ledgerOnce ||= load();
async function load() {
  state.loading = true; state.error = false;
  const grid = $('#grid'), retry = $('#retry');
  if (grid) { grid.setAttribute('aria-busy', 'true'); grid.innerHTML = `<p class="status">${esc(t('loading'))}</p>`; }
  if (retry) retry.hidden = true;
  try {
    const pieces = await window.museumLedger();
    // Pieces photographed with His Highness lead; portrait pairings follow.
    state.all = pieces.sort((a, b) => Number(a.royalPairing === 'portrait') - Number(b.royalPairing === 'portrait') || (a.displayOrder ?? 999) - (b.displayOrder ?? 999));
    state.list = state.all;
    state.loading = false;
  } catch {
    state.loading = false; state.error = true;
  }
  renderAll();
  if (page === 'exhibition') showStop(exhibitionStartIndex(), false);
  openFromHash();
}

// ————— wiring —————
$('#lang')?.addEventListener('click', changeLanguage);
$('#menu')?.addEventListener('click', () => setMenu($('#menu').getAttribute('aria-expanded') !== 'true'));
$('#siteMenu')?.addEventListener('click', e => { if (e.target.closest('a')) setMenu(false); });
$('#filters')?.addEventListener('click', e => {
  const b = e.target.closest('[data-brand]');
  if (!b) return;
  state.filter = b.dataset.brand; renderFilters(); renderGrid();
});
$('#search')?.addEventListener('input', e => { state.query = e.target.value; renderGrid(); });
$('#retry')?.addEventListener('click', () => { ledgerOnce = load(); });
document.addEventListener('keydown', e => {
  // The loupe and other focused controls get first use of arrow keys.
  if (e.defaultPrevented) return;
  const d = $('#detail');
  if (e.key === 'Escape' && $('#menu')?.getAttribute('aria-expanded') === 'true') { setMenu(false); $('#menu').focus(); }
  if (d?.open && (e.key === 'ArrowRight' || e.key === 'ArrowLeft')) {
    e.preventDefault();
    stepDetail((e.key === 'ArrowRight' ? 1 : -1) * (state.ar ? -1 : 1));
  }
  if (d?.open && e.key === 'Escape') d.close();
});
document.addEventListener('error', e => {
  const img = e.target;
  // a decorative reel frame that fails is simply skipped
  if (img.tagName === 'IMG' && img.closest('.frame')) { img.closest('.frame').hidden = true; return; }
  if (img.tagName === 'IMG' && img.closest('.royal,.zoom,.crown-figure,.era-card,.chapter,#dialCentre,.royal-frame')) {
    if (img.dataset.failed) return; img.dataset.failed = '1';
    img.hidden = true;
    const note = document.createElement('span');
    note.className = 'status'; note.textContent = t('image');
    img.after(note);
  }
}, true);

setLight();
initMasthead();
initDetail();
initScreen();
initExhibition();
initAnatomyStage();
initTimeMachine();
initFilms();
initProcession();
initProgressLine();
applyLanguage();
tickClock();
setInterval(tickClock, 1000);
initDial();
initVeil();
// pages that show no timepieces never fetch the ledger
if (!$('#grid') && !$('#featuredGrid') && !$('#frames') && !$('#eraRail') && !$('#crownPieces') && !$('#dialMarks') && !$('#procession') && page !== 'exhibition' && page !== 'vitrine') {
  state.loading = false;
  // the home page shows three pieces: their folios are fetched as the visitor nears them, so the first press opens at once
  const near = $('#light');
  if (near && $('#detail') && 'IntersectionObserver' in window) { const io = new IntersectionObserver(es => { if (es.some(x => x.isIntersecting)) { io.disconnect(); ledger(); } }, { rootMargin: '600px 0px' }); io.observe(near); }
} else ledger();
editsReady.then(applyEdits);
