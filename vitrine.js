// In Your Hands — page logic. The 3D engine is /vitrine3d.js (scripts/vitrine3d.src.js).
// Only pieces with a photograph of His Highness wearing them (wornClaim) are shown;
// each caption carries that photograph, per the owner's directive of 24 Sept 2026.
import { mount, PIECES } from '/sheikh-ammar-horology-gallery/vitrine3d.js';

const $ = id => document.getElementById(id);
const MAISON_AR = { 'Patek Philippe': 'باتيك فيليب', 'Audemars Piguet': 'أوديمار بيغيه', 'Rolex': 'رولكس', 'Richard Mille': 'ريتشارد ميل' };
// rail thumbnails, pre-rendered from the same models (literal paths, so the verifier sees them)
const THUMBS = { nautilus: '/sheikh-ammar-horology-gallery/assets/vitrine/nautilus.webp', 'royal-oak': '/sheikh-ammar-horology-gallery/assets/vitrine/royal-oak.webp', 'paul-newman': '/sheikh-ammar-horology-gallery/assets/vitrine/paul-newman.webp', pepsi: '/sheikh-ammar-horology-gallery/assets/vitrine/pepsi.webp', 'rm-67-02': '/sheikh-ammar-horology-gallery/assets/vitrine/rm-67-02.webp' };
const ar = () => document.documentElement.lang !== 'en';
const digits = s => ar() ? String(s).replace(/[0-9]/g, d => '٠١٢٣٤٥٦٧٨٩'[d]) : String(s);
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;

function webgl() { try { const c = document.createElement('canvas'); return !!(c.getContext('webgl2') || c.getContext('webgl')); } catch { return false; } }

async function start() {
  const stage = $('vStage'), rail = $('vRail'), veil = $('vVeil');
  if (!webgl()) { veil.textContent = ar() ? 'يحتاج هذا العرض إلى متصفح يدعم WebGL.' : 'This view needs a browser with WebGL.'; veil.removeAttribute('aria-hidden'); return; }
  const ledger = await fetch('/sheikh-ammar-horology-gallery/watches.json').then(r => r.json()).then(d => d.watches || d);
  const pieces = PIECES.map(p => ({ ...p, w: ledger.find(w => w.id === p.id) })).filter(p => p.w && p.w.wornClaim === true && p.w.royalImage);
  if (!pieces.length) return;

  let index = Math.max(0, pieces.findIndex(p => p.w.slug === decodeURIComponent(location.hash.slice(1))));
  const viewer = mount(stage, { background: 0xf6f3ee, reduced });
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
    $('vRef').textContent = [w.referenceNumber && (ar() ? 'مرجع ' : 'Ref. ') + w.referenceNumber, ar() ? w.materialAr : w.materialEn, ar() ? w.caseSizeAr : w.caseSizeEn, w.yearReleased && digits(w.yearReleased)].filter(Boolean).join(' · ');
    $('vRef').dir = ar() ? 'rtl' : 'ltr';
    const img = $('vWornImg'); img.src = w.royalImage; img.alt = ar() ? `صاحب السمو يرتدي ${name}` : `His Highness wearing the ${name}`;
    if (w.royalSrcset?.webp) { img.srcset = w.royalSrcset.webp; img.sizes = '96px'; }
    $('vRecord').dataset.openSlug = w.slug;
    rail.querySelectorAll('button').forEach((b, i) => {
      const pw = pieces[i].w; b.setAttribute('aria-label', `${ar() ? (MAISON_AR[pw.brand] || pw.brand) : pw.brand} — ${ar() ? pw.nameAr : pw.nameEn}`);
      b.setAttribute('aria-current', String(i === index));
    });
    stage.querySelector('canvas')?.setAttribute('aria-label', ar() ? `نموذج ثلاثي الأبعاد: ${name}. اسحب لتدويره.` : `3D model: ${name}. Drag to turn it.`);
  }
  async function select(i, user) {
    index = i; stage.classList.add('is-changing');
    await new Promise(r => setTimeout(r, reduced || !user ? 0 : 180));
    await viewer.show(pieces[i], { intro: !reduced });
    stage.classList.remove('is-changing'); caption();
    if (user) history.replaceState(null, '', '#' + pieces[i].w.slug);
  }

  $('vZoomIn').onclick = () => viewer.zoomBy(1 / 1.3);
  $('vZoomOut').onclick = () => viewer.zoomBy(1.3);
  $('vHome').onclick = () => viewer.home();
  stage.addEventListener('pointerdown', () => $('vHint').classList.add('is-gone'), { once: true });
  new MutationObserver(caption).observe(document.documentElement, { attributes: true, attributeFilter: ['lang'] });

  await select(index, false);
  stage.classList.add('is-ready');
}
start().catch(err => { console.error(err); const v = $('vVeil'); if (v) { v.textContent = ar() ? 'تعذّر تحميل العرض.' : 'The view could not be loaded.'; v.removeAttribute('aria-hidden'); } });
