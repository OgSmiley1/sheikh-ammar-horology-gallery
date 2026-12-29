import { test, after } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { JSDOM } from 'jsdom';

const data = JSON.parse(readFileSync(new URL('../dist/watches.json', import.meta.url)));
const code = readFileSync(new URL('../dist/app.js', import.meta.url), 'utf8');
const hourCode = ['gongs', 'hour'].map(f => readFileSync(new URL(`../dist/${f}.js`, import.meta.url), 'utf8')).join('\n;');
const plusCode = ['gongs', 'museum-plus', 'guide', 'archive'].map(f => readFileSync(new URL(`../dist/${f}.js`, import.meta.url), 'utf8')).join('\n;');
const files = { home: 'index.html', collection: 'collection/index.html', biography: 'his-highness/index.html', exhibition: 'exhibition/index.html', watchmaking: 'watchmaking/index.html' };
const paths = { home: '', collection: 'collection/', biography: 'his-highness/', exhibition: 'exhibition/', watchmaking: 'watchmaking/' };

// every window is closed at the end even if its test throws first — an open window
// keeps its animation frames running and would hold the run open forever
const opened = [];
after(() => opened.forEach(w => w.close()));

async function mount(route = 'collection', lang = 'ar', { reduce = false, fail = false, hash = '', edits = { v: 1 }, plus = false, majlis = false, session = {}, local = {} } = {}) {
  const html = readFileSync(new URL('../dist/' + files[route], import.meta.url), 'utf8');
  const dom = new JSDOM(html, { url: 'https://museum.test/' + paths[route] + hash, runScripts: 'outside-only', pretendToBeVisual: true });
  const w = dom.window, timers = [];
  opened.push(w);
  w.localStorage.setItem('museum-language', lang);
  for (const [k, v] of Object.entries(session)) w.sessionStorage.setItem(k, v);
  for (const [k, v] of Object.entries(local)) w.localStorage.setItem(k, v);
  w.matchMedia = () => ({ matches: reduce, addEventListener() {} });
  // jsdom does not implement these browser APIs; the real runtime uses them for image prefetch and scrolling.
  w.HTMLImageElement.prototype.decode ||= async function () {};
  w.Element.prototype.scrollIntoView ||= function () {};
  w.IntersectionObserver = class { observe() {} unobserve() {} };
  w.setInterval = (fn, ms) => { timers.push({ fn, ms }); return timers.length; };
  w.clearInterval = () => {};
  w.HTMLDialogElement.prototype.showModal = function () { this.open = true; };
  w.HTMLDialogElement.prototype.close = function () { if (this.open) { this.open = false; this.dispatchEvent(new w.Event('close')); } };
  w.fetch = async url => ({ ok: !fail, json: async () => structuredClone(String(url).includes('/owner/') ? edits : data) });
  // two classic scripts share one scope in a browser; jsdom's eval gives each its own, so they run as one
  w.eval(plus ? code + '\n;' + plusCode + (majlis ? '\n;' + readFileSync(new URL('../dist/majlis.js', import.meta.url), 'utf8') : '') : route === 'collection' ? code + '\n;' + hourCode : code);
  for (let i = 0; i < 3; i++) await new Promise(r => setImmediate(r));
  return { dom, w, doc: w.document, timers };
}

for (const route of ['home', 'collection', 'biography', 'exhibition', 'watchmaking']) for (const lang of ['ar', 'en'])
  test(`startup ${route} ${lang}`, async () => {
    const { dom, doc } = await mount(route, lang);
    assert.equal(doc.documentElement.lang, lang);
    assert.equal(doc.documentElement.dir, lang === 'ar' ? 'rtl' : 'ltr');
    if (route === 'home') { assert.equal(doc.querySelectorAll('main > section').length, 3); assert.equal(doc.querySelectorAll('#hour, #today, #dialRoom').length, 0); }
    if (route === 'watchmaking') assert.equal(doc.querySelectorAll('#featuredGrid .card').length, 3);
    if (route === 'exhibition') { assert.equal(doc.querySelectorAll('#crownPieces .crown').length, 6); assert.equal(doc.querySelectorAll('#frames .frame').length, 7); }
    if (route === 'collection') { assert.equal(doc.querySelectorAll('#grid .card').length, 59); assert.equal(doc.querySelectorAll('#voices [data-watch]').length, 5); assert.ok(doc.querySelector('main > .living h1')); }
    assert.equal(doc.querySelector('#menu').getAttribute('aria-expanded'), 'false');
    dom.window.close();
  });

// the home page shows three of his pieces; it fetched no ledger, so their buttons opened nothing (found 28 Dec 2026)
test('the home page opens each of its three pieces at the first press', async () => {
  const { dom, doc } = await mount('home', 'ar');
  const buttons = [...doc.querySelectorAll('#light .light-open[data-watch]')];
  assert.equal(buttons.length, 3);
  for (const b of buttons) {
    b.click();
    for (let i = 0; i < 6; i++) await new Promise(r => setImmediate(r));
    assert.equal(doc.querySelector('#detail').open, true, `${b.dataset.watch} opens its folio`);
    assert.equal(doc.querySelector('#detailTitle').textContent, data.watches.find(x => x.slug === b.dataset.watch).nameAr);
    doc.querySelector('#detailClose').click();
  }
  dom.window.close();
});

// the farewell (28 Dec 2026): the time a guest gave is struck as a repeater strikes the hour, with no hours under an hour
test('the farewell strikes the time the guest gave, and counts it on the device', async () => {
  for (const [ago, want] of [[7.5, { h: 0, q: 0, m: 7 }], [75.2, { h: 1, q: 1, m: 0 }]]) {
    const { dom, w, doc } = await mount('exhibition', 'ar', { plus: true, session: { 'ammar-arrived': String(Date.now() - ago * 6e4) } });
    let struck = null; w.museumGongs.ring = list => { struck = list; return () => {}; };
    assert.match(doc.querySelector('#stayLine').textContent, new RegExp(`منحتم هذه المجموعة ${want.h ? '' : '٧ دقائق'}`));
    doc.querySelector('#stayChime').click();
    assert.ok(struck, 'the gongs are struck at a press');
    assert.equal(struck.filter(s => s.h).length, want.h, `${ago} min: hours`);
    assert.equal(struck.filter(s => s.q).length, want.q, `${ago} min: quarters`);
    assert.equal(struck.filter(s => s.m).length, want.m, `${ago} min: minutes`);
    assert.ok(Math.abs(struck[0].at - .15) < 1e-9, 'the first blow falls at once, with no silence left by missing hours');
    assert.equal(doc.querySelector('#stayChime').getAttribute('aria-pressed'), 'true');
    doc.querySelector('#stayChime').click();
    assert.equal(doc.querySelector('#stayChime').getAttribute('aria-pressed'), 'false', 'a second press stops it');
    dom.window.close();
  }
});

test('a guest may prepare a private invitation, and its name stays plain text', async () => {
  const { dom, w, doc } = await mount('watchmaking', 'ar', { plus: true });
  Object.defineProperty(w.navigator, 'clipboard', { value: undefined, configurable: true });
  doc.querySelector('#giftName').value = '  Ahmed <b>  ';
  doc.querySelector('#gift').dispatchEvent(new w.Event('submit', { cancelable: true }));
  const link = doc.querySelector('#giftOut .gift-link');
  assert.ok(link, 'the invitation is shown');
  assert.equal(new URL(link.href).pathname, '/');
  assert.equal(new URL(link.href).search, '', 'the name is never sent to a server');
  assert.equal(new URLSearchParams(new URL(link.href).hash.slice(1)).get('for'), 'Ahmed b');
  assert.equal(doc.querySelector('#giftOut b'), null, 'a name never becomes markup');
  dom.window.close();
});

test('a returning guest is welcomed beside his name, with the piece they last opened', async () => {
  const last = data.watches[3];
  const { dom, doc } = await mount('home', 'ar', { plus: true, local: { 'ammar-been': '1', 'ammar-last': JSON.stringify({ slug: last.slug, ar: last.nameAr, en: last.nameEn }) } });
  const el = doc.querySelector('#welcomeBack');
  assert.equal(el.hidden, false);
  assert.ok(el.closest('.hero-copy'), 'the greeting stands in the words beside the portrait, never on it');
  assert.match(el.textContent, /أهلاً بعودتكم/);
  assert.equal(el.querySelector('[data-watch]').dataset.watch, last.slug);
  dom.window.close();
  const first = await mount('home', 'ar', { plus: true });
  assert.equal(first.doc.querySelector('#welcomeBack').hidden, true, 'a first visit is not welcomed back');
  first.dom.window.close();
});

// the Royal brief (28 Dec 2026): Reset left a maison and the search in place, so the archive never came back whole
test('the archive comes back whole from one Reset: maison, words and every facet', async () => {
  const { dom, w, doc } = await mount('collection', 'ar', { plus: true });
  doc.querySelector('#filters [data-brand="Rolex"]').click();
  const q = doc.querySelector('#search'); q.value = '6263'; q.dispatchEvent(new w.Event('input'));
  doc.querySelector('#compPills .pill').click();
  assert.ok(doc.querySelectorAll('#activeChips .chip').length >= 3, 'each choice shows as a chip');
  doc.querySelector('#discoverReset').click();
  assert.equal(doc.querySelectorAll('#grid .card').length, data.watches.length);
  assert.equal(q.value, '');
  assert.equal(doc.querySelector('#filters [aria-pressed="true"]').dataset.brand, 'all');
  assert.equal(doc.querySelector('#activeChips').hidden, true);
  q.value = 'zzzz'; q.dispatchEvent(new w.Event('input'));
  doc.querySelector('#grid .empty-all').click();
  assert.equal(doc.querySelectorAll('#grid .card').length, data.watches.length, 'an empty search offers the way back');
  dom.window.close();
});

test('a folio names what it cannot document, instead of dropping the line', async () => {
  const gap = data.watches.find(x => !x.powerReserveEn);
  const { dom, doc } = await mount('collection', 'ar', { hash: '#' + gap.slug });
  for (let i = 0; i < 6; i++) await new Promise(r => setImmediate(r));
  assert.match(doc.querySelector('#detailContent .specs').textContent, /غير موثّق/);
  dom.window.close();
});

test('Arabic is the default and the language switch is complete', async () => {
  const { dom, doc } = await mount('home', 'ar');
  assert.match(doc.querySelector('#heroTitle').innerHTML, /سمو الشيخ عمّار<em>بن حميد النعيمي<\/em>/);
  doc.querySelector('#lang').click();
  assert.equal(doc.documentElement.dir, 'ltr');
  assert.equal(doc.querySelector('#lang').textContent, 'عربي');
  assert.equal(dom.window.localStorage.getItem('museum-language'), 'en');
  dom.window.close();
  const room = await mount('collection', 'ar');
  assert.equal(room.doc.querySelector('#hourTitle').textContent, 'ساعةٌ تُسمعك الوقت.');
  room.doc.querySelector('#lang').click();
  assert.equal(room.doc.querySelector('#hourTitle').textContent, 'A watch you can hear.');
  assert.match(room.doc.querySelector('#sunSay').textContent, /^Now · \d\d:\d\d · the sun/);
  room.dom.window.close();
  const film = await mount('exhibition', 'ar');
  assert.equal(film.doc.querySelector('#filmTitle').textContent, 'حين تستحق اللحظة أن تطول.');
  film.doc.querySelector('#lang').click();
  assert.equal(film.doc.querySelector('#filmTitle').textContent, 'When a moment deserves to last.');
  film.dom.window.close();
});

test('the curated three open with the 6100 Chinese Dragon, in both languages', async () => {
  const { dom, doc } = await mount('watchmaking', 'ar');
  const slugs = [...doc.querySelectorAll('#featuredGrid [data-watch]')].map(b => b.dataset.watch);
  assert.deepEqual(slugs, ['rolex-6100-chinese-dragon-cloisonne', 'patek-philippe-perpetual-calendar-5270p-green', 'patek-philippe-nautilus-perpetual-calendar-5740']);
  assert.equal(doc.querySelector('#featuredTitle').textContent, 'ثلاث قطع. ثلاث لغات للوقت.');
  assert.equal(doc.querySelector('#featuredGrid .maison').textContent, 'رولكس');
  doc.querySelector('#lang').click();
  assert.equal(doc.querySelector('#featuredTitle').textContent, 'Three timepieces. Three expressions of time.');
  assert.equal(doc.querySelector('#featuredGrid .maison').textContent, 'Rolex');
  dom.window.close();
});

// ————— the hour —————
test('the repeater strikes the hours, the quarters and the minutes after them, for every minute of the day', async () => {
  const { dom, w } = await mount('collection', 'ar');
  for (let h = 0; h < 24; h++) for (let m = 0; m < 60; m++) {
    const s = w.museumGongs.strikes(h, m), last = k => Math.max(0, ...s.map(x => x[k] || 0));
    assert.equal(last('h'), h % 12 || 12); assert.equal(last('q') * 15 + last('m'), m);
    assert.equal(s.length, (h % 12 || 12) + 2 * Math.floor(m / 15) + m % 15, 'a quarter is two notes');
    assert.ok(s.every((x, i) => !i || x.at > s[i - 1].at) && s.at(-1).at < 24, 'in order, and never long');
    assert.ok(s.filter(x => x.h).every(x => x.gong === 'lo') && s.filter(x => x.m).every(x => x.gong === 'hi'));
  }
  dom.window.close();
});

for (const lang of ['ar', 'en'])
  test('a press strikes and lights the dial, a second press stops it; silent without sound ' + lang, async () => {
    const { dom, w, doc } = await mount('collection', lang);
    const queue = []; w.setTimeout = (fn, ms, ...a) => { queue.push([ms, () => fn(...a)]); return queue.length; }; w.clearTimeout = () => {};
    const btn = doc.querySelector('#strike');
    btn.click();
    assert.equal(btn.getAttribute('aria-pressed'), 'true');
    queue.sort((a, b) => a[0] - b[0]).forEach(([, fn]) => fn());
    const { h, q, m } = Object.fromEntries(['h', 'q', 'm'].map(k => [k, doc.querySelectorAll(`#hourStage [data-${k}].lit`).length]));
    assert.ok(h >= 1 && h <= 12 && q <= 3 && m <= 14);
    const said = doc.querySelector('#strikeLive').textContent;
    assert.match(said, lang === 'ar' ? /ساع/ : /hour/); assert.ok(lang === 'ar' ? !/[A-Za-z0-9]/.test(said) : !/[؀-ۿ]/.test(said), said);
    assert.equal(btn.getAttribute('aria-pressed'), 'false', 'it ends by itself');
    btn.click(); btn.click();
    assert.equal(btn.getAttribute('aria-pressed'), 'false');
    assert.equal(doc.querySelectorAll('#hourStage .lit').length, 0, 'stopping clears the dial');
    dom.window.close();
  });

test('the light follows the real sun over Ajman, and a visitor may move it and give it back', async () => {
  const { dom, w, doc } = await mount('collection', 'en');
  const root = doc.documentElement, slider = doc.querySelector('#sunHour'), move = v => { slider.value = v; slider.dispatchEvent(new w.Event('input')); slider.dispatchEvent(new w.Event('change')); return Number(root.style.getPropertyValue('--sx')); };
  assert.ok(move(9 * 60) > .2 && root.dataset.light === 'day', 'a morning shadow falls away from the east');
  assert.ok(move(16 * 60) < -.2, 'an afternoon shadow falls the other way');
  move(23 * 60); assert.equal(root.dataset.light, 'night');
  assert.match(doc.querySelector('#sunSay').textContent, /^23:00 · the sun is below the horizon$/);
  const back = doc.querySelector('#sunBack'); assert.equal(back.disabled, false);
  back.click(); assert.equal(back.disabled, true); assert.match(doc.querySelector('#sunSay').textContent, /^Now · /);
  const [rise, set] = ['#sunRise', '#sunSet'].map(id => doc.querySelector(id).textContent);
  assert.ok(rise > '05:20' && rise < '07:15' && set > '17:20' && set < '19:20', `sunrise ${rise}, sunset ${set}`);
  dom.window.close();
  const probe = await mount('collection', 'en');
  assert.match(probe.doc.documentElement.dataset.light, /^(day|night)$/, 'every page takes its light');
  probe.dom.window.close();
});

test('every rendered timepiece image shows His Highness', async () => {
  for (const route of ['home', 'collection', 'exhibition', 'watchmaking']) {
    const { dom, doc } = await mount(route, 'ar');
    const srcs = [...doc.querySelectorAll('main img')].map(i => i.getAttribute('src'));
    assert.ok(srcs.length > 0);
    // the owner's one exception: the working watch behind the title of the collection page
    if (route === 'collection') assert.deepEqual(srcs.splice(srcs.findIndex(s => s.startsWith('/assets/vitrine/')), 1), ['/assets/vitrine/living.webp']);
    // the closed doors of the hall are not a timepiece
    if (route === 'exhibition') assert.deepEqual(srcs.splice(srcs.findIndex(s => s.startsWith('/assets/hall/')), 1), ['/assets/hall/gate.webp']);
    // the makers' macro photographs are allowed only beside his own photograph with the piece
    for (const src of srcs.filter(s => !s.startsWith('/assets/studio/light-'))) assert.match(src, /^\/(images\/sheikh|images\/sheikh-examining-watches|assets\/royal\/)/, `${route}: ${src}`);
    for (const img of doc.querySelectorAll('main img[src^="/assets/studio/"]')) assert.ok(img.closest('.light-scene')?.querySelector('.light-open img[src^="/assets/royal/"]'), img.getAttribute('src'));
    dom.window.close();
  }
});

for (const lang of ['ar', 'en'])
  test('all 45 details open with the royal image ' + lang, async () => {
    const { dom, doc } = await mount('collection', lang);
    for (const b of doc.querySelectorAll('#grid [data-watch]')) {
      const record = data.watches.find(x => x.slug === b.dataset.watch);
      b.click();
      assert.equal(doc.querySelector('#detailTitle').textContent, record[lang === 'ar' ? 'nameAr' : 'nameEn']);
      assert.equal(doc.querySelector('#zoom img').getAttribute('src'), record.royalImage);
      assert.ok(doc.querySelector('.pairing').textContent.length > 10);
      const description = doc.querySelector('.sheet-copy .description'), technical = doc.querySelector('.detail-tech-title');
      assert.ok(description.compareDocumentPosition(technical) & dom.window.Node.DOCUMENT_POSITION_FOLLOWING);
      doc.querySelector('#detailClose').click();
    }
    dom.window.close();
  });

test('every piece is shown in a photograph of His Highness wearing it (21 Dec 2026 directive)', async () => {
  const { dom, doc } = await mount('collection', 'en');
  assert.ok(data.watches.every(w => w.royalPairing === 'photograph'));
  assert.equal(new Set(data.watches.map(w => w.royalImage)).size, data.watches.length);
  const photo = data.watches.find(w => w.royalPairing === 'photograph');
  doc.querySelector(`[data-watch="${photo.slug}"]`).click();
  assert.match(doc.querySelector('.pairing').textContent, /wearing this timepiece/);
  dom.window.close();
});

test('Arabic detail shows no English words in name, maison or reference readings', async () => {
  const { dom, doc } = await mount('collection', 'ar');
  for (const slug of ['fp-journe-tourbillon-souverain', 'artisans-de-geneve-la-montoya-platinum-challenge', 'lederer-cic-39-inverto-titanium', 'fp-journe-chronographe-fb']) {
    doc.querySelector(`[data-watch="${slug}"]`).click();
    const text = ['#detailTitle', '.sheet-copy .maison', '.sheet-copy .ref'].map(s => doc.querySelector(s).textContent).join(' ');
    assert.doesNotMatch(text, /[a-z]{3,}/, slug + ': ' + text);
    doc.querySelector('#detailClose').click();
  }
  dom.window.close();
});

test('filters, search, empty state, zoom and RTL keyboard navigation', async () => {
  const { dom, w, doc } = await mount('collection', 'ar');
  doc.querySelector('[data-brand="Rolex"]').click();
  assert.ok(doc.querySelectorAll('.card').length > 0);
  assert.ok([...doc.querySelectorAll('.card')].every(c => data.watches.find(x => x.slug === c.dataset.watch).brand === 'Rolex'));
  const input = doc.querySelector('#search');
  input.value = 'zzzzz'; input.dispatchEvent(new w.Event('input'));
  assert.equal(doc.querySelectorAll('.card').length, 0);
  assert.ok(doc.querySelector('.empty'));
  input.value = ''; input.dispatchEvent(new w.Event('input'));
  doc.querySelector('[data-brand="all"]').click();
  assert.equal(doc.querySelectorAll('.card').length, 59);
  doc.querySelector('.card').click();
  doc.querySelector('#zoom').click();
  assert.equal(doc.querySelector('#zoom').getAttribute('aria-pressed'), 'true');
  const first = doc.querySelector('#detailTitle').textContent;
  doc.dispatchEvent(new w.KeyboardEvent('keydown', { key: 'ArrowLeft' }));
  assert.notEqual(doc.querySelector('#detailTitle').textContent, first, 'ArrowLeft advances in RTL');
  doc.dispatchEvent(new w.KeyboardEvent('keydown', { key: 'Escape' }));
  assert.equal(doc.querySelector('#detail').open, false);
  dom.window.close();
});

test('Lederer record survives in its maison filter', async () => {
  const { dom, doc } = await mount('collection', 'en');
  doc.querySelector('[data-brand="Lederer"]').click();
  assert.equal(doc.querySelectorAll('#grid .card').length, 1);
  doc.querySelector('#grid [data-watch]').click();
  assert.match(doc.querySelector('#detailTitle').textContent, /InVerto/);
  assert.match(doc.querySelector('.specs').textContent, /9019/);
  dom.window.close();
});

test('detail links known complications to watchmaking definitions', async () => {
  const { dom, doc } = await mount('collection', 'en');
  for (const [slug, href] of [
    ['rolex-daytona-6263-quraysh-hawk', '/watchmaking/#complication-chronograph'],
    ['richard-mille-rm-26-02-tourbillon-evil-eye', '/watchmaking/#complication-tourbillon'],
    ['patek-philippe-perpetual-calendar-5271p-blue-sapphire', '/watchmaking/#complication-perpetual-calendar'],
    ['patek-philippe-grand-complications-minute-repeater', '/watchmaking/#complication-minute-repeater'],
    ['fp-journe-chronographe-fb', '/watchmaking/#complication-chronograph']
  ]) {
    doc.querySelector(`[data-watch="${slug}"]`).click();
    assert.ok([...doc.querySelectorAll('.complication-guide-tags a')].some(a => a.getAttribute('href') === href), `${slug} → ${href}`);
    doc.querySelector('#detailClose').click();
  }
  dom.window.close();
});

test('failure offers a working retry', async () => {
  const { dom, w, doc } = await mount('collection', 'ar', { fail: true });
  assert.equal(doc.querySelector('#retry').hidden, false);
  w.fetch = async () => ({ ok: true, json: async () => structuredClone(data) });
  doc.querySelector('#retry').click();
  await new Promise(r => setImmediate(r));
  assert.equal(doc.querySelectorAll('.card').length, 59);
  assert.equal(doc.querySelector('#retry').hidden, true);
  dom.window.close();
});

test('header carries no play control and the page carries no player', async () => {
  for (const route of Object.keys(files)) {
    const { dom, doc } = await mount(route, 'ar');
    assert.equal(doc.querySelector('#masthead').querySelectorAll('button').length, 2, route);
    assert.doesNotMatch(doc.querySelector('#masthead').textContent, /[▶►]/);
    assert.equal(doc.querySelectorAll('video,iframe').length, 0, route);
    dom.window.close();
  }
});

test('screening room plays photographs of His Highness with discreet controls', async () => {
  const { dom, doc, timers } = await mount('exhibition', 'en');
  const frames = [...doc.querySelectorAll('#frames .still')];
  assert.equal(frames.length, 7);
  for (const f of frames) assert.match(f.getAttribute('src'), /^\/(images\/sheikh|images\/sheikh-examining-watches|assets\/royal\/)/);
  doc.querySelector('#screenPlay').click();
  assert.ok(doc.querySelector('#screen').classList.contains('playing'));
  const tick = timers.findLast(t => t.ms === 6000);
  tick.fn();
  assert.ok(doc.querySelectorAll('#frames .frame')[1].classList.contains('on'));
  doc.querySelector('#screenPause').click();
  assert.equal(doc.querySelector('#screenPause').getAttribute('aria-pressed'), 'true');
  assert.equal(doc.querySelector('#screenPause').textContent, 'Resume');
  doc.querySelector('#screenStop').click();
  assert.ok(!doc.querySelector('#screen').classList.contains('playing'));
  dom.window.close();
});

for (const lang of ['ar', 'en'])
  test('exhibition stops, detail and deep link ' + lang, async () => {
    const { dom, doc, w } = await mount('exhibition', lang);
    assert.match(doc.querySelector('#tourRef').textContent, /6263/);
    assert.match(doc.querySelector('#tourImage').getAttribute('src'), /^\/assets\/royal\//);
    doc.querySelector('#tourNext').click();
    assert.match(w.location.hash, /fp-journe-tourbillon-souverain/);
    doc.querySelector('#tourDetail').click();
    assert.equal(doc.querySelector('#detail').open, true);
    doc.querySelector('#detailClose').click();
    doc.querySelectorAll('#tourDots button')[2].click();
    assert.match(w.location.hash, /evil-eye/);
    assert.equal(doc.querySelector('#tourNext').disabled, true);
    doc.querySelector('#tourPlay').click();
    assert.equal(doc.querySelector('#tourPlay').getAttribute('aria-pressed'), 'true');
    assert.match(doc.querySelector('#tourRef').textContent, /6263/);
    dom.window.close();
    const deep = await mount('exhibition', lang, { hash: '#richard-mille-rm-26-02-tourbillon-evil-eye' });
    assert.match(deep.doc.querySelector('#tourRef').textContent, /RM 26-02/);
    deep.dom.window.close();
  });

test('watchmaking guide is bilingual and keeps the owner phrase', async () => {
  const { dom, doc } = await mount('watchmaking', 'ar');
  assert.equal(doc.documentElement.dir, 'rtl');
  assert.match(doc.querySelector('.craft-hero h1').textContent, /تحت الزجاج، قلبٌ ينبض/);
  assert.equal(doc.querySelector('.craft-manifesto').textContent, 'واحدةٌ من قِلّة.');
  assert.equal(doc.querySelectorAll('.anatomy-grid article').length, 19);
  assert.equal(doc.querySelectorAll('.complication-list article').length, 9);
  doc.querySelector('#lang').click();
  assert.equal(doc.querySelector('.craft-hero h1').textContent.trim(), 'Where time becomes craft.');
  assert.equal(doc.querySelector('.craft-manifesto').textContent.trim(), 'One of not many');
  const names = [...doc.querySelectorAll('.complication-list h3')].map(x => x.textContent);
  for (const n of ['Tourbillon', 'Dual Time & GMT', 'Split-seconds Chronograph / Rattrapante']) assert.ok(names.includes(n), n);
  dom.window.close();
});

test('royal biography keeps Gregorian dates with Arabic-Indic years', async () => {
  const { dom, doc } = await mount('biography', 'ar');
  const times = [...doc.querySelectorAll('.bio-timeline time')];
  assert.equal(times.length, 6);
  assert.equal(times[0].textContent, '١٩٦٩');
  assert.equal(times[0].getAttribute('datetime'), '1969');
  assert.equal(doc.querySelectorAll('.records article').length, 3);
  assert.match(doc.querySelector('#royalChaptersTitle').textContent, /مكانٌ/);
  doc.querySelector('#lang').click();
  assert.equal(times[0].textContent, '1969');
  assert.match(doc.querySelector('#royalChaptersTitle').textContent, /lasting interest/);
  assert.doesNotMatch(doc.querySelector('.bio-timeline').textContent, /السوع/);
  dom.window.close();
});

test('menu opens, labels itself and closes on Escape', async () => {
  const { dom, w, doc } = await mount('collection', 'en');
  doc.querySelector('#menu').click();
  assert.equal(doc.querySelector('#menu').getAttribute('aria-expanded'), 'true');
  assert.equal(doc.querySelector('#menu').getAttribute('aria-label'), 'Close menu');
  assert.equal(doc.querySelector('#navigation [aria-current="page"]').getAttribute('href'), '/collection/');
  doc.dispatchEvent(new w.KeyboardEvent('keydown', { key: 'Escape' }));
  assert.equal(doc.querySelector('#menu').getAttribute('aria-expanded'), 'false');
  dom.window.close();
});

test('every record carries a royal image and a declared pairing', () => {
  assert.equal(data.watches.length, 59);
  for (const w of data.watches) {
    assert.match(w.royalImage, /^\/assets\/royal\/.+\.webp$/, w.slug);
    assert.ok(['photograph', 'portrait'].includes(w.royalPairing), w.slug);
  }
  assert.ok(data.watches.filter(w => w.royalPairing === 'photograph').length >= 35);
});

test('a private invitation turns the visit into a one-of-one edition', async () => {
  const { dom, doc } = await mount('home', 'ar', { hash: '?for=' + encodeURIComponent('ضيف المجلس<script>') });
  assert.equal(doc.querySelector('#invite').hidden, false);
  assert.equal(doc.querySelector('#invite').textContent, 'بدعوةٍ خاصة · ضيف المجلسscript');
  assert.equal(doc.querySelector('#invite').children.length, 0, 'guest name is text, never markup');
  assert.match(doc.querySelector('#edition').textContent, /نسخةٌ خاصة/);
  doc.querySelector('#lang').click();
  assert.match(doc.querySelector('#invite').textContent, /^A private invitation · /);
  dom.window.close();
  const plain = await mount('home', 'ar');
  assert.equal(plain.doc.querySelector('#invite').hidden, true);
  plain.dom.window.close();
});

test('the opening veil shows once and never under reduced motion', async () => {
  const first = await mount('home', 'ar');
  assert.equal(first.doc.querySelector('#veil').hidden, false);
  first.doc.querySelector('#veil').click();
  assert.ok(first.doc.querySelector('#veil').classList.contains('lift'));
  first.dom.window.close();
  const calm = await mount('home', 'ar', { reduce: true });
  assert.equal(calm.doc.querySelector('#veil').hidden, true);
  calm.dom.window.close();
});

test('time band reads Ajman time with Hijri and Gregorian dates', async () => {
  const { dom, doc } = await mount('collection', 'ar');
  assert.match(doc.querySelector('#bandTime').textContent, /^[٠-٩]{2}:[٠-٩]{2}:[٠-٩]{2}$/);
  assert.match(doc.querySelector('#bandHijri').textContent, /هـ/);
  doc.querySelector('#lang').click();
  assert.match(doc.querySelector('#bandTime').textContent, /^\d{2}:\d{2}:\d{2}$/);
  assert.match(doc.querySelector('#bandHijri').textContent, /AH/);
  dom.window.close();
});

test('piece of the day is a photograph of His Highness and opens its sheet', async () => {
  const { dom, doc } = await mount('collection', 'en');
  const slug = doc.querySelector('#todayOpen').dataset.watch;
  const w = data.watches.find(x => x.slug === slug);
  assert.equal(w.royalPairing, 'photograph');
  assert.equal(doc.querySelector('#todayFigure img').getAttribute('src'), w.royalImage);
  doc.querySelector('#todayOpen').click();
  assert.equal(doc.querySelector('#detailTitle').textContent, w.nameEn);
  dom.window.close();
});

test('the collection dial places every dated piece in order and opens it', async () => {
  const { dom, w, doc } = await mount('collection', 'en');
  const marks = [...doc.querySelectorAll('#dialMarks .dial-mark')];
  const dated = data.watches.filter(x => Number(x.yearReleased) > 1900 || x.yearLabelEn);
  assert.equal(marks.length, dated.length);
  assert.equal(marks.filter(m => m.tabIndex === 0).length, 1);
  assert.match(doc.querySelector('#dialCaption h3').textContent, /Centregraph/, 'the dial opens on the oldest piece');
  marks[0].dispatchEvent(new w.KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true }));
  assert.equal(marks[1].getAttribute('aria-selected'), 'true');
  assert.match(doc.querySelector('#dialHand').style.transform, /rotate\(/);
  const labels = [...doc.querySelectorAll('#dialDecades text')].map(t => t.textContent);
  assert.ok(labels.length >= 3 && new Set(labels).size === labels.length);
  marks[1].click();
  assert.equal(doc.querySelector('#detail').open, true);
  dom.window.close();
});

test('detail sheet carries a loupe over the royal image', async () => {
  const { dom, doc } = await mount('collection', 'en');
  doc.querySelector('.card').click();
  assert.ok(doc.querySelector('#zoom .loupe'));
  dom.window.close();
});

// ————— One of not many —————
const decadeOf = x => { const y = Number(x.yearReleased); if (y) return Math.floor(y / 10) * 10; const m = /^(\d{4})s$/.exec(x.yearLabelEn || ''); return m ? Number(m[1]) : null; };
const key = (w, el, k) => el.dispatchEvent(new w.KeyboardEvent('keydown', { key: k, bubbles: true }));

for (const lang of ['ar', 'en'])
  test('the time machine travels the ledger by crown, key and rail ' + lang, async () => {
    const { dom, w, doc } = await mount('watchmaking', lang, { reduce: true });
    const svg = doc.querySelector('#timeMachine');
    const eras = [...doc.querySelectorAll('#eraRail [data-era]')].map(b => b.dataset.era);
    const undated = data.watches.filter(x => decadeOf(x) === null);
    assert.deepEqual(eras, ['1930', '1940', '1950', '1960', '1970', '1980', '1990', '2000', '2010', '2020', ...(undated.length ? ['undated'] : [])]);
    assert.equal(svg.getAttribute('aria-valuetext'), lang === 'ar' ? 'الآن — بتوقيت عجمان' : 'Now — Ajman time', 'at rest it names the present');
    assert.equal(doc.querySelectorAll('#eraCards .era-card').length, 0);
    // the digits in the year window follow the reading
    assert.equal(doc.querySelector('#yearWindow text[data-d="7"]').textContent, lang === 'ar' ? '٧' : '7');

    key(w, svg, 'Home');
    assert.equal(svg.getAttribute('aria-valuenow'), '1930');
    assert.match(svg.getAttribute('aria-valuetext'), lang === 'ar' ? /^١٩٣٠ — الثلاثينيات/ : /^1930 — The 1930s/, 'the year it reaches is announced');
    assert.ok(doc.querySelector('#tm').classList.contains('travelling'));
    assert.equal(doc.querySelector('#tmNow').hidden, false);
    // forward is toward the reading direction: ← in Arabic, → in English
    key(w, svg, lang === 'ar' ? 'ArrowLeft' : 'ArrowRight');
    const next = Number(svg.getAttribute('aria-valuenow'));
    const detents = [...new Set(data.watches.map(x => Number(x.yearReleased)).filter(Boolean))].sort((a, b) => a - b);
    assert.equal(next, detents.find(y => y > 1930), 'the crown clicks to the next year the ledger holds');
    key(w, svg, lang === 'ar' ? 'ArrowRight' : 'ArrowLeft');
    assert.equal(svg.getAttribute('aria-valuenow'), String(detents[0]), 'and back no further than the oldest piece');

    doc.querySelector('#eraRail [data-era="1970"]').click();
    assert.match(svg.getAttribute('aria-valuenow'), /^197\d$/);
    assert.equal(doc.querySelector('#eraRail [data-era="1970"]').getAttribute('aria-pressed'), 'true');
    assert.equal(w.location.hash, '#era-1970s');
    const seventies = data.watches.filter(x => decadeOf(x) === 1970);
    assert.equal(doc.querySelectorAll('#eraCards .era-card').length, seventies.length);
    for (const img of doc.querySelectorAll('#eraCards img')) assert.match(img.getAttribute('src'), /^\/assets\/royal\//);
    doc.querySelector('#eraCards [data-watch]').click();
    assert.equal(doc.querySelector('#detail').open, true, 'an era card opens its sheet');
    doc.querySelector('#detailClose').click();

    if (undated.length) {
      doc.querySelector('#eraRail [data-era="undated"]').click();
      assert.equal(doc.querySelectorAll('#eraCards .era-card').length, undated.length);
      assert.equal(w.location.hash, '#era-undated');
    }
    // a language switch mid-journey re-announces the year in the new language
    doc.querySelector('#eraRail [data-era="1960"]').click();
    doc.querySelector('#lang').click();
    assert.match(svg.getAttribute('aria-valuetext'), lang === 'ar' ? /The 1960s/ : /الستينيات/);
    doc.querySelector('#lang').click();

    key(w, svg, 'Escape');
    assert.ok(!doc.querySelector('#tm').classList.contains('travelling'));
    assert.equal(doc.querySelector('#tmNow').hidden, true);
    assert.equal(svg.getAttribute('aria-valuetext'), lang === 'ar' ? 'الآن — بتوقيت عجمان' : 'Now — Ajman time');
    assert.equal(w.location.hash, '');
    dom.window.close();
  });

test('an era link opens the time machine on its decade', async () => {
  const { dom, doc } = await mount('watchmaking', 'ar', { reduce: true, hash: '#era-1960s' });
  assert.equal(doc.querySelector('#eraRail [data-era="1960"]').getAttribute('aria-pressed'), 'true');
  assert.equal(doc.querySelectorAll('#eraCards .era-card').length, data.watches.filter(x => decadeOf(x) === 1960).length);
  dom.window.close();
});

test('six crown pieces, each shown with His Highness and numbered in the reading', async () => {
  const crowns = ['rolex-6100-chinese-dragon-cloisonne', 'rolex-daytona-6263-quraysh-hawk', 'audemars-piguet-royal-oak-flying-tourbillon-salmon-26530ti',
    'fp-journe-tourbillon-souverain-red-dial', 'richard-mille-rm-68-01-tourbillon-cyril-kongo', 'patek-philippe-nautilus-5711-1300a-olive-green'];
  const { dom, doc } = await mount('exhibition', 'ar');
  const stages = [...doc.querySelectorAll('#crownPieces .crown-stage')];
  assert.deepEqual(stages.map(s => s.dataset.watch), crowns);
  stages.forEach((s, i) => { const w = data.watches.find(x => x.slug === crowns[i]), src = s.querySelector('img').getAttribute('src'); assert.ok(src === w.royalImage || w.royalSrcset.webp.split(', ').some(e => e.split(' ')[0] === src), src); });   // his photograph, at a size that fits
  assert.deepEqual([...doc.querySelectorAll('.crown-num')].map(n => n.textContent), ['١', '٢', '٣', '٤', '٥', '٦']);
  doc.querySelector('#lang').click();
  assert.deepEqual([...doc.querySelectorAll('.crown-num')].map(n => n.textContent), ['I', 'II', 'III', 'IV', 'V', 'VI']);
  assert.match(doc.querySelector('#crownPieces').textContent, /The rarity of survival/);
  doc.querySelectorAll('#crownPieces .crown-stage')[3].click();
  assert.equal(doc.querySelector('#detailTitle').textContent, data.watches.find(x => x.slug === crowns[3]).nameEn);
  dom.window.close();
});

test('a folio leads with his photograph, then offers the maker views, credited', async () => {
  const { dom, doc } = await mount('collection', 'en');
  doc.querySelector('[data-watch="patek-philippe-nautilus-perpetual-calendar-5740"]').click();
  const views = [...doc.querySelectorAll('#views .view')];
  assert.equal(views.length, 5);
  assert.equal(views[0].getAttribute('aria-pressed'), 'true');
  assert.match(doc.querySelector('#zoom img').getAttribute('src'), /^\/assets\/royal\//);
  views[2].click();
  assert.match(doc.querySelector('#zoom img').getAttribute('src'), /studio\/patek-philippe-nautilus-perpetual-calendar-5740-dial-1600\.webp$/);
  assert.match(doc.querySelector('#viewCredit').textContent, /Patek Philippe/);
  assert.equal(views[2].getAttribute('aria-pressed'), 'true');
  views[0].click();
  assert.match(doc.querySelector('#zoom img').getAttribute('src'), /^\/assets\/royal\//);
  assert.doesNotMatch(doc.querySelector('#viewCredit').textContent, /Patek/);
  dom.window.close();
});

test('films load nothing until asked, then play under our own controls', async () => {
  const { dom, w, doc } = await mount('collection', 'en');
  const figs = [...doc.querySelectorAll('.film[data-film]')];
  assert.deepEqual(figs.map(f => f.dataset.film), ['Air31Kly7Ys']);
  const api = () => [...doc.querySelectorAll('script[src*="youtube"]')];
  assert.equal(api().length, 0, 'nothing from the video host at load');
  for (const f of figs) assert.match(f.querySelector('img').getAttribute('src'), /^\/images\/(sheikh\/|sheikh-examining-watches)/, 'our poster, not the host thumbnail');
  figs[0].querySelector('.film-play').click();
  figs[0].querySelector('.film-play').click();
  assert.equal(api().length, 1, 'the API script is requested once, on the click');
  assert.equal(api()[0].src, 'https://www.youtube.com/iframe_api');
  const made = [];
  w.YT = { Player: class { constructor(el, opts) { made.push(opts); opts.events.onReady({ target: { playVideo() {} } }); } destroy() {} } };
  w.onYouTubeIframeAPIReady();
  await new Promise(r => setImmediate(r));
  assert.equal(made.length, 1);
  assert.equal(made[0].host, 'https://www.youtube-nocookie.com');
  assert.equal(made[0].videoId, 'Air31Kly7Ys');
  assert.equal(made[0].playerVars.controls, 0);
  assert.equal(made[0].playerVars.rel, 0);
  assert.ok(figs[0].classList.contains('playing'));
  assert.deepEqual([...figs[0].querySelectorAll('.film-bar button')].map(b => b.textContent), ['Pause', 'Mute', 'Close the film']);
  assert.doesNotMatch(doc.querySelector('#films').textContent, /youtube/i, 'no host title or channel in our frame');
  figs[0].querySelector('[data-film-act="close"]').click();
  assert.ok(!figs[0].classList.contains('playing'));
  assert.equal(figs[0].querySelector('.film-stage'), null);
  dom.window.close();
});

test('the second film is told as a written story, and each chapter opens its piece', async () => {
  const { dom, doc } = await mount('collection', 'en');
  const chapters = [...doc.querySelectorAll('.story-chapters .chapter')];
  assert.equal(chapters.length, 5);
  for (const c of chapters) {
    const slug = c.querySelector('[data-open-slug]').dataset.openSlug;
    assert.ok(data.watches.some(w => w.slug === slug), `${slug} is in the ledger`);
    assert.equal(c.querySelector('img').getAttribute('src'), `/assets/royal/${slug}.webp`);
  }
  assert.doesNotMatch(doc.querySelector('#story').textContent, /\$|US\$|AED|million|مليون/i, 'no prices in the story');
  chapters[2].querySelector('[data-open-slug]').click();
  assert.equal(doc.querySelector('#detailTitle').textContent, data.watches.find(w => w.slug === 'patek-philippe-calatrava').nameEn);
  dom.window.close();
});

test('a film that cannot load says so, in the reader\'s language', async () => {
  const { dom, w, doc } = await mount('collection', 'ar');
  const fig = doc.querySelector('.film[data-film]');
  fig.querySelector('.film-play').click();
  doc.querySelector('script[src*="youtube"]').dispatchEvent(new w.Event('error'));
  await new Promise(r => setImmediate(r));
  assert.match(fig.querySelector('.film-note').textContent, /تعذّر تشغيل الفيلم/);
  assert.ok(!fig.classList.contains('loading'));
  dom.window.close();
});

test('anatomy hotspots answer the cards, and the callout keeps the card\'s number', async () => {
  const { dom, w, doc } = await mount('watchmaking', 'en');
  const hots = [...doc.querySelectorAll('.hotspot')];
  assert.equal(hots.length, 12);
  for (const h of hots) assert.equal(h.querySelector('text').textContent, doc.querySelector(`.anatomy-card[data-part="${h.dataset.part}"]`).dataset.n, 'a hotspot carries its card\'s own number');
  const crown = doc.querySelector('.hotspot[data-part="crown"]');
  crown.querySelector('.hot-hit').dispatchEvent(new w.MouseEvent('click', { bubbles: true }));
  const card = doc.querySelector('.anatomy-card[data-part="crown"]');
  assert.equal(card.getAttribute('aria-pressed'), 'true');
  const caption = doc.querySelector('#stageCaption');
  assert.equal(caption.querySelector('.callout-n').textContent, card.querySelector('.num').textContent);
  doc.querySelector('.anatomy-card[data-part="escapement"]').click();
  assert.ok(doc.querySelector('#stageInner').classList.contains('flipped'), 'the movement parts turn the watch over');
  doc.querySelector('#lang').click();
  assert.match(caption.querySelector('.callout-n').textContent, /^[٠-٩]+$/);
  assert.deepEqual(hots.map(h => h.querySelector('text').textContent).every(t => /^[٠-٩]+$/.test(t)), true);
  dom.window.close();
});

test('the veil tells the motion layer when it lifts, and lifts at once under reduced motion', async () => {
  const first = await mount('home', 'ar');
  let heard = 0;
  first.doc.addEventListener('museum:veil', () => heard++);
  assert.equal(first.doc.documentElement.dataset.veil, undefined);
  first.doc.querySelector('#veil').click();
  assert.equal(first.doc.documentElement.dataset.veil, 'lifted');
  assert.equal(heard, 1);
  first.doc.querySelector('#veil').click();
  assert.equal(heard, 1, 'lifts once');
  first.dom.window.close();
  const calm = await mount('home', 'ar', { reduce: true });
  assert.equal(calm.doc.documentElement.dataset.veil, 'lifted');
  calm.dom.window.close();
});

const royalCode = readFileSync(new URL('../dist/royal.js', import.meta.url), 'utf8');
for (const reduce of [true, false])
  test(`the motion layer ${reduce ? 'stays still' : 'fetches only its two libraries'} ${reduce ? 'under reduced motion' : 'otherwise'}`, async () => {
    const { dom, w, doc } = await mount('home', 'ar', { reduce });
    w.HTMLCanvasElement.prototype.getContext = () => null; // no WebGL here: the paper must bow out quietly
    w.eval(royalCode);
    await new Promise(r => setImmediate(r));
    const vendor = [...doc.querySelectorAll('script[src*="/vendor/"]')].map(s => s.getAttribute('src'));
    assert.deepEqual(vendor, reduce ? [] : ['/vendor/gsap.min.js', '/vendor/lenis.min.js']);
    assert.equal(doc.querySelector('canvas.paper'), null);
    assert.ok(!doc.documentElement.classList.contains('has-cursor'), 'the cursor waits for a hand');
    dom.window.close();
  });

// ————— the keeper's edits: owner/edits.json laid over the museum —————
test('the keeper\'s edits change a watch, hide one, add one, and never inject markup', async () => {
  const [first, second] = data.watches;
  const edits = { v: 1,
    watches: { [first.slug]: { nameAr: 'اسمٌ جديد', nameEn: 'A new name <img src=x onerror=1>', photo: 'photos/a.webp', small: 'photos/a-600.webp', extra: { x1: { src: 'photos/b.webp', ar: 'الظهر', en: 'The caseback', at: 1 } } } },
    hidden: { [second.slug]: true },
    added: { 'own-test': { brand: 'Vulcain', brandAr: 'فولكان', nameAr: 'كريكت', nameEn: 'Cricket', editorialAr: 'نصّ', editorialEn: 'A story', photo: 'photos/c.webp', small: 'photos/c-600.webp', at: 5 } } };
  const { dom, doc } = await mount('collection', 'en', { edits });
  const cards = [...doc.querySelectorAll('#grid .card')], text = doc.querySelector('#grid').textContent;
  assert.equal(cards.length, 59, 'one hidden, one added');
  assert.ok(text.includes('A new name <img') && text.includes('Cricket') && text.includes('Vulcain'));
  assert.ok(!doc.querySelector('img[onerror]'));
  doc.querySelector(`[data-watch="${first.slug}"]`).click();
  assert.equal(doc.querySelector('#zoomPic img').getAttribute('src'), '/owner/photos/a.webp');
  const views = doc.querySelectorAll('#views .view'); views[views.length - 1].click();
  assert.equal(doc.querySelector('#zoomPic img').getAttribute('src'), '/owner/photos/b.webp');
  assert.equal(doc.querySelector('#viewCredit').textContent, 'The caseback');
  dom.window.close();
});

test('the keeper\'s wording replaces a sentence in both languages; a title keeps only its own marks', async () => {
  const html = readFileSync(new URL('../dist/index.html', import.meta.url), 'utf8'), probe = new JSDOM(html).window.document;
  const h = probe.querySelector('#heroTitle').dataset, f = probe.querySelector('#lifeTitle').dataset;
  const edits = { v: 1, words: { [`${h.ar}|${h.en}`]: { ar: 'سطرٌ<em>وسطر</em>', en: 'One<em>two</em><script>x</script>' }, [`${f.ar}|${f.en}`]: { ar: 'عنوان', en: 'A <b>title</b>' } } };
  const { dom, doc } = await mount('home', 'ar', { edits });
  assert.equal(doc.querySelector('#heroTitle').innerHTML, 'سطرٌ<em>وسطر</em>');
  assert.equal(doc.querySelector('#lifeTitle').textContent, 'عنوان');
  doc.querySelector('#lang').click();
  assert.ok(!doc.querySelector('#heroTitle script'));
  assert.equal(doc.querySelector('#lifeTitle').textContent, 'A <b>title</b>');
  dom.window.close();
});

test('hiding any one watch leaves every page standing', async () => {
  const featured = [...code.matchAll(/slug: '([^']+)'/g)].map(m => m[1]);
  const hidden = Object.fromEntries(featured.map(s => [s, true]));
  for (const route of ['home', 'collection', 'exhibition', 'watchmaking']) {
    const { dom, doc } = await mount(route, 'ar', { edits: { v: 1, hidden } });
    assert.equal(doc.documentElement.lang, 'ar', route);
    if (route === 'collection') assert.equal(doc.querySelectorAll('#grid .card').length, 59 - data.watches.filter(w => hidden[w.slug]).length);
    dom.window.close();
  }
});

// ADR: sharing a single piece is not the act of giving a personalised invitation.
test('gallery folio sharing omits guest identity while preserving the current invitation', async () => {
  for (const lang of ['ar', 'en']) {
    const slug = data.watches[0].slug, fictional = 'Gallery QA Guest';
    const { dom, w, doc } = await mount('collection', lang, { plus: true, hash: '#for=' + encodeURIComponent(fictional) });
    doc.querySelector('#grid [data-watch="' + slug + '"]').click();
    let url;
    Object.defineProperty(w.navigator, 'share', { value: async info => { url = info.url; }, configurable: true });
    doc.querySelector('#detailShare').click();
    assert.equal(new URL(url).searchParams.get('watch'), slug);
    assert.equal(new URL(url).hash, '', 'native share must never copy an invitation name');
    Object.defineProperty(w.navigator, 'share', { value: undefined, configurable: true });
    Object.defineProperty(w.navigator, 'clipboard', { value: { writeText: async value => { url = value; } }, configurable: true });
    doc.querySelector('#detailShare').click();
    assert.equal(new URL(url).hash, '', 'clipboard share must also omit the invitation name');
    assert.match(w.location.hash, /for=/, 'private visit itself is undisturbed');
    assert.equal(w.sessionStorage.getItem('ammar-guest'), fictional);
    dom.window.close();
  }
});

test('Collector eye back remembers the exact previous picture across language switches on every interactive folio', async () => {
  const choices = data.watches.filter(x => x.eyeView);
  assert.equal(choices.length, 15, 'all 15 interactive Collector Eye pieces covered');
  const frame = w => new Promise(r => w.requestAnimationFrame(() => r()));
  for (const lang of ['ar', 'en']) {
    const { dom, w, doc } = await mount('collection', lang, { plus: true });
    const at = () => Number(doc.querySelector('#views [aria-pressed=true]').dataset.view);
    for (const watch of choices) {
      doc.querySelector('#grid [data-watch="' + watch.slug + '"]').click();
      await frame(w);
      const views = [...(watch.studio?.views || []), ...(watch.extra || [])];
      const target = views.findIndex(x => x.key === watch.eyeView) + 1;
      const previous = views.length > 1 ? (target === 1 ? 2 : 1) : 0;
      doc.querySelector('#views [data-view="' + previous + '"]').click();
      await frame(w);
      doc.querySelector('#eyeLook').click();
      assert.equal(at(), target, watch.slug + ' opens annotated picture');
      doc.querySelector('#detailLang').click();
      await frame(w);
      assert.equal(at(), target, watch.slug + ' retains picture in translated folio');
      doc.querySelector('#eyeLook').click();
      assert.equal(at(), previous, watch.slug + ' returns to the original picture');
      doc.querySelector('#detailClose').click();
      doc.querySelector('#lang').click();
      await frame(w); // allow language observers to settle before closing a jsdom window
    }
    dom.window.close();
  }
});

// The curated itinerary must not expand to all 59 pieces merely because the guest changes language.
test('Majlis ordered tour survives language switching and keeps its next piece', async () => {
  for (const lang of ['ar', 'en']) {
    const { dom, w, doc } = await mount('collection', lang, { plus: true, majlis: true, reduce: true });
    for (let i=0; i<10 && !doc.querySelector('[data-k="moon"]'); i++) await new Promise(r=>setTimeout(r, 80));
    doc.querySelector('[data-k="moon"]').click();
    const ordered = [...doc.querySelectorAll('#majlis [data-at]')].map(b=>b.dataset.watch);
    assert.equal(ordered.length,9);
    doc.querySelector('#mjBegin').click();
    const position = () => doc.querySelector('#detailPosition').textContent.trim().replace(/[٠-٩]/g,ch=>String('٠١٢٣٤٥٦٧٨٩'.indexOf(ch)));
    const slug = () => new URL(w.location.href).searchParams.get('watch');
    assert.equal(slug(),ordered[0]); assert.equal(position(),'1 / 9');
    doc.querySelector('#detailLang').click();
    await new Promise(r=>w.requestAnimationFrame(r));
    assert.equal(position(),'1 / 9','the selected detail and tour ordering survive translation');
    doc.querySelector('#detailNext').click();
    assert.equal(slug(),ordered[1],'next still moves within Majlis tour');
    doc.querySelector('#detailClose').click();
    await new Promise(r=>w.requestAnimationFrame(r));
    dom.window.close();
  }
});

test('maker specifications distinguish time-only display and qualified calibre reserves in both languages', async () => {
  const cases = [
    [60026, 'CRMA7', 'الساعات والدقائق فقط', 'Hours and minutes only', 'www.richardmille.com'],
    [200005, 'CHR 27-525 PS', '٤٨ ساعة على الأقل عند إيقاف الكرونوغراف', 'At least 48 hours with the chronograph disengaged', 'static.patek.com'],
    [200007, '324 S C FUS', 'من ٣٥ إلى ٤٥ ساعة', '35 to 45 hours', 'static.patek.com']
  ];
  const { doc, dom } = await mount('collection', 'ar');
  for (const [id, calibre, ar, en, host] of cases) {
    const w = data.watches.find(item => item.id === id);
    assert.ok(w.movementEn.includes(calibre));
    doc.querySelector('#grid [data-watch="' + w.slug + '"]').click();
    for (const value of [ar, en]) {
      assert.ok([...doc.querySelectorAll('#detailContent .specs dd')].some(el => el.textContent === value), w.slug + ' / ' + value);
      doc.querySelector('#detailLang').click();
    }
    assert.ok(w.provenance.some(p => p.type === 'manufacturer' && p.source.includes(calibre) && p.url && new URL(p.url).hostname === host));
    doc.querySelector('#detailClose').click();
  }
  dom.window.close();
});

test('editorial tour classifies chiming watches and moon displays from documented indications', async () => {
  for (const lang of ['ar','en']) {
    const { dom, doc, w } = await mount('collection', lang, { plus: true, majlis: true, reduce: true });
    for (let i=0; i<12 && !doc.querySelector('[data-k="chime"]'); i++) await new Promise(r=>setTimeout(r,80));
    doc.querySelector('[data-k="chime"]').click();
    const chimes = [...doc.querySelectorAll('#majlis [data-at]')].map(b=>b.dataset.watch);
    assert.equal(chimes.length,5);
    assert.ok(!chimes.includes('fp-journe-chronometre-resonance'), 'resonance is timekeeping, not a striking complication');
    for (const slug of chimes) assert.match(data.watches.find(x=>x.slug===slug).complicationsEn,/repeater|chim/i);
    doc.querySelector('[data-k="moon"]').click();
    assert.equal(doc.querySelectorAll('#majlis [data-at]').length,9);
    assert.ok(!data.watches.find(x=>x.slug===doc.querySelector('#todayOpen').dataset.watch).identityReview);
    for (const watch of data.watches.filter(x=>x.identityReview)) {
      doc.querySelector('#grid [data-watch="'+watch.slug+'"]').click();
      assert.match(doc.querySelector('#detailContent .ref').textContent,lang==='ar'?/قيد التحقق/:/attributed/i);
      doc.querySelector('#detailClose').click();
    }
    dom.window.close();
  }
});
