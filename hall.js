// The hall of The Exhibition — what a guest sees and presses. The room itself is /hall3d.js
// (scripts/hall/hall3d.src.js); nothing of it is fetched before «تفضّلوا» is pressed.
// Ledger, names and the detail sheet are the museum's own, from app.js.
const $ = id => document.getElementById(id), ar = () => document.documentElement.lang !== 'en', two = (a, e) => ar() ? a : e;
const num = n => ar() ? String(n).replace(/[0-9]/g, d => '٠١٢٣٤٥٦٧٨٩'[d]) : String(n);
const room = $('hall'), box = $('hallRoom'), stage = $('hallStage'), enter = $('hallEnter');
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
const able = () => { try { return !!document.createElement('canvas').getContext('webgl2'); } catch { return false; } };
let hall = null, now = null, arrived = false, count = 0, framedFor = null, gen = 0;   // gen: each entry's number; leaving advances it, so a late build knows it is stale

function say() {
  if (!hall) return; const s = now, piece = s && s.kind === 'piece'; box.classList.toggle('has-words', !!s && arrived && (!piece || framedFor === s));
  // The guide follows the framed work, even when two timepieces share a title.
  const cue = piece ? String(s.w.id) : s?.kind || '';
  if (box.dataset.cue !== cue) box.dataset.cue = cue;
  $('hallMaison').textContent = !s ? '' : piece ? maison(s.w) : s.kind === 'watch' ? maison(bySlug('audemars-piguet-royal-oak-flying-tourbillon-salmon-26530ti') || {}) : s.kind === 'sky' ? two('سماء عجمان', 'The sky over Ajman') : two('ولي عهد عجمان', 'Crown Prince of Ajman');
  $('hallName').textContent = !s ? '' : piece ? local(s.w, 'name') : s.kind === 'watch' ? two('رويال أوك بالتوربيون الطائر', 'Royal Oak Flying Tourbillon') : s.kind === 'sky' ? two('فجر ٣١ مارس ١٩٦٩', 'First light, 31 March 1969') : two('سموّ الشيخ عمّار بن حميد النعيمي', 'H.H. Sheikh Ammar bin Humaid Al Nuaimi');
  $('hallRef').textContent = !s ? '' : piece ? [reference(s.w), s.w.yearReleased && num(s.w.yearReleased)].filter(Boolean).join(' · ') : s.kind === 'watch' ? two('تعمل الآن بتوقيت عجمان', 'Running now, on Ajman time') : s.kind === 'sky' ? two('نجوم الفجر يوم مولد سموّه، وكوكبة الفرس تطلع من الشرق.', 'The stars as they stood at dawn on the day His Highness was born, the Horse rising in the east.') : two('الوقتُ يمضي، والأثرُ يبقى.', 'Time passes. What we leave in it remains.');
  plaque(piece && arrived ? s.w : null);
  // the card is laid out unseen, measured, and the room frames the picture above it; only then is the card shown, so no word ever crosses His Highness
  if (piece && arrived && framedFor !== s) { box.classList.remove('has-words'); const want = s, words = box.querySelector('.hall-words'), r = stage.getBoundingClientRect(); hall.room(Math.max(0, r.bottom - words.getBoundingClientRect().top + 14), () => { if (now === want && arrived) { framedFor = want; say(); } }); }
  else if (!(piece && arrived)) { framedFor = null; hall.room(0); }
  $('hallMore').hidden = !piece && !(s && s.kind === 'watch'); $('hallMoreText').textContent = piece ? two('اكتشف القطعة', 'Discover the piece') : two('خذها بين يديك', 'Take it in your hands');
  $('hallCount').textContent = piece ? `${num(s.n)} / ${num(count)}` : '';
  const p = $('hallPlay'), on = hall.playing; p.setAttribute('aria-pressed', String(on)); p.setAttribute('aria-label', on ? two('إيقاف الجولة', 'Pause the tour') : two('متابعة الجولة', 'Continue the tour')); p.firstElementChild.textContent = on ? '❚❚' : '▶';
  for (const b of $('hallHouses').querySelectorAll('button')) b.setAttribute('aria-current', String(piece && b.dataset.brand === s.w.brand));
}
// standing before a piece, its card is read in full: the case, the movement, what it does, the year, and a few lines of its story
function plaque(w) {
  const facts = $('hallFacts'), story = $('hallStory'), seen = $('hallSeen'); if (!facts) return;
  box.classList.toggle('has-plaque', !!w);
  if (!w) { facts.replaceChildren(); story.textContent = seen.textContent = ''; return; }
  facts.innerHTML = ['material', 'caseSize', 'movement', 'complications', 'powerReserve'].map(k => [k, spec(w, k)]).filter(([, v]) => v).map(([k]) => `<div><dt></dt><dd></dd></div>`).join('');
  ['material', 'caseSize', 'movement', 'complications', 'powerReserve'].map(k => [k, spec(w, k)]).filter(([, v]) => v).forEach(([k, v], i) => { const d = facts.children[i]; d.firstElementChild.textContent = t(k); d.lastElementChild.textContent = v; });
  const text = local(w, 'editorial') || local(w, 'description') || ''; story.textContent = text;
  seen.textContent = t(w.royalPairing === 'portrait' ? 'pairedPortrait' : 'pairedPhotograph');
}
// the name over the arch into each wing: the great house of the wing in gold, the others it shelters beneath
function sign(brands) {
  const head = ['Patek Philippe', 'Rolex', 'Audemars Piguet'].find(b => brands.includes(b)), rest = brands.filter(b => b !== head), ar = b => maisonAr[b] || b;
  if (head) return { ar: ar(head), en: head, sub: rest.map(ar).join(' · ') };
  return { ar: 'صنّاع الساعات المستقلّون', en: 'The Independents', sub: brands.map(ar).join(' · ') };
}
function houses() {
  const seen = new Map(); hall.list.forEach((s, i) => { if (s.kind === 'piece') { const h = seen.get(s.w.brand); h ? h.n++ : seen.set(s.w.brand, { i, n: 1, w: s.w }); } });
  $('hallHouses').innerHTML = `<li><button type="button" data-to="0">${two('القبّة', 'The dome')}</button></li><li><button type="button" data-to="1">${two('سماء يوم مولده', 'The sky of his birth')}</button></li><li><button type="button" data-to="2">${two('صورة سموّه', 'His portrait')}</button></li>` + [...seen].map(([b, h]) => `<li><button type="button" data-to="${h.i}"></button></li>`).join('');
  [...seen].forEach(([b, h], k) => { const x = $('hallHouses').children[k + 3].firstElementChild; x.dataset.brand = b; x.innerHTML = '<span></span><i></i>'; x.children[0].textContent = maison(h.w); x.children[1].textContent = num(h.n); });
}
function more() {
  if (!now) return; hall.play(false); say();
  if (now.kind === 'watch') { location.href = '/sheikh-ammar-horology-gallery/vitrine/'; return; }
  if (now.kind === 'piece') { state.list = hall.list.filter(s => s.kind === 'piece').map(s => s.w); openDetail(now.w); }
}
function list(open) { $('hallList').hidden = !open; $('hallMap').setAttribute('aria-expanded', String(open)); if (open) $('hallHouses').querySelector('button').focus(); }

// while a guest is in the hall the page behind it is out of reach, and a screen that is only being watched stays lit
let lock = null;
const aside = on => { for (const e of document.body.children) if (e !== box && e.tagName !== 'DIALOG' && e.tagName !== 'SCRIPT') e.inert = on; };
const awake = async () => { try { if (!box.hidden && !lock) { lock = await navigator.wakeLock.request('screen'); lock.onrelease = () => { lock = null; }; } } catch {} };
const full = () => document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen({ navigationUI: 'hide' });

async function come() {
  const g = ++gen; enter.disabled = true; document.documentElement.classList.add('in-hall'); document.body.append(box); aside(true); box.hidden = false; $('hallFull').hidden = !document.fullscreenEnabled; $('hallClose').focus(); awake();
  try {
    const fonts = ["700 64px Amiri", "400 32px 'Cormorant Garamond'", "400 32px 'IBM Plex Sans Arabic'"].map(f => document.fonts?.load(f, 'باتيك Patek').catch(() => {}));
    const { build } = await import('/sheikh-ammar-horology-gallery/hall3d.js'); await Promise.all(fonts);
    for (let i = 0; i < 60 && !state.all.length && g === gen; i++) await new Promise(r => setTimeout(r, 100));
    if (g !== gen) return;
    count = state.all.length;
    const h = await build(stage, { items: state.all, portrait: innerWidth < 760 ? '/sheikh-ammar-horology-gallery/images/sheikh/official/studio-1200.webp' : '/sheikh-ammar-horology-gallery/images/sheikh/official/studio-2000.avif', reduced,
      onLoad: k => g === gen && box.style.setProperty('--got', k.toFixed(2)), onTap: more, sign, onStop: (s, i, there) => { if (g === gen) { now = s; arrived = there; say(); } } });
    if (g !== gen) { h.close(); return; }   // the guest left while it was being built: it never becomes the hall
    hall = h;
    window.__hall = hall; houses(); say(); box.classList.add('is-ready'); hall.play(!reduced); hall.enter(); say();
  } catch (e) { if (g === gen) { box.classList.add('is-sorry'); console.warn(e); } }
}
function leave() { gen++; lock && lock.release(); aside(false); if (document.fullscreenElement) document.exitFullscreen().catch(() => {}); hall && hall.close(); hall = now = null; window.__hall = null; box.hidden = true; box.classList.remove('is-ready', 'has-words', 'is-sorry'); box.style.removeProperty('--got'); list(false); document.documentElement.classList.remove('in-hall'); room.append(box); enter.disabled = false; enter.focus(); }

if (room && able()) {
  room.classList.add('can-enter'); enter.onclick = come; $('hallClose').onclick = leave; $('hallMore').onclick = more; $('hallFull').onclick = () => full().catch(() => {}); document.addEventListener('visibilitychange', () => { document.hidden || awake(); });
  $('hallNext').onclick = () => { hall && hall.next(); say(); }; $('hallPrev').onclick = () => { hall && hall.prev(); say(); };
  $('hallPlay').onclick = () => { hall && hall.play(!hall.playing); say(); };
  $('hallMap').onclick = () => list($('hallList').hidden);
  $('hallLevel') && ($('hallLevel').onclick = () => { hall && hall.level(); });
  $('hallDetail').onclick = () => { const open = !box.classList.contains('plaque-open'); box.classList.toggle('plaque-open', open); $('hallDetail').setAttribute('aria-expanded', String(open)); if (open && hall.playing) hall.play(false); /* a guest reading the details is not walked away from them */ framedFor = null; say(); };
  $('hallHouses').onclick = e => { const b = e.target.closest('button'); if (b) { list(false); hall.play(false); hall.go(+b.dataset.to); $('hallMap').focus(); } };
  addEventListener('keydown', e => {
    if (box.hidden || document.querySelector('dialog[open]')) return; const fwd = ar() ? 'ArrowLeft' : 'ArrowRight', back = ar() ? 'ArrowRight' : 'ArrowLeft';
    if (e.key === 'Escape') { $('hallList').hidden ? leave() : list(false); } else if (!hall) return;
    else if (e.key === fwd) hall.next(); else if (e.key === back) hall.prev(); else if (e.key === 'ArrowUp' || e.key === 'w' || e.key === 'W') hall.walk(2.2); else if (e.key === 'ArrowDown' || e.key === 's' || e.key === 'S') hall.walk(-2.2);
    else if (e.key === 'a' || e.key === 'A') hall.turn(.14); else if (e.key === 'd' || e.key === 'D') hall.turn(-.14); else if (e.key === 'q' || e.key === 'Q' || e.key === 'PageUp') hall.tilt(.1); else if (e.key === 'e' || e.key === 'E' || e.key === 'PageDown') hall.tilt(-.1); else if (e.key === 'l' || e.key === 'L' || e.key === 'Home') hall.level(); else if (e.key === ' ' && e.target.tagName !== 'BUTTON') hall.play(!hall.playing);
    else if (e.key === 'Tab') { const f = [...box.querySelectorAll('button')].filter(b => b.offsetParent), i = f.indexOf(document.activeElement); if (e.shiftKey ? i <= 0 : i === f.length - 1) { e.preventDefault(); f[e.shiftKey ? f.length - 1 : 0].focus(); } return; } else return;
    if (e.key !== 'Tab') e.preventDefault(); say();
  });
  addEventListener('resize', () => { if (hall) { framedFor = null; say(); } });
  new MutationObserver(() => { if (hall) { houses(); say(); } }).observe(document.documentElement, { attributes: true, attributeFilter: ['lang'] });
}
