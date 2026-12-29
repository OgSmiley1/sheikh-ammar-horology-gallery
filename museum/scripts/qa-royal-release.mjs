// Release QA for the Royal brief (28 Dec 2026). Every check reports Pass, Fail or Not verified; a check this machine
// cannot truly perform (a real GPU, speakers, a physical phone) is never reported as a pass.
//   npm start   (in another shell)
//   MUSEUM_URL=http://127.0.0.1:3000/ QA_OUTPUT=/tmp/qa node scripts/qa-royal-release.mjs   [CHROMIUM_PATH=…]
// QA_OUTPUT must be outside git: it receives report.txt, report.json and screenshots.
import { chromium } from 'playwright';
import { mkdirSync, writeFileSync, readFileSync } from 'node:fs';
import path from 'node:path';

const BASE = (process.env.MUSEUM_URL || 'http://127.0.0.1:3000/').replace(/\/?$/, '/');
const OUT = process.env.QA_OUTPUT || '/tmp/museum-qa';
mkdirSync(OUT, { recursive: true });
const LEDGER = JSON.parse(readFileSync(new URL('../dist/watches.json', import.meta.url), 'utf8')).watches;
const ROUTES = ['', 'his-highness/', 'exhibition/', 'collection/', 'vitrine/', 'watchmaking/'];
const WIDTHS = [320, 390, 768, 1024, 1440];
const rows = [];
const rec = (area, check, status, note = '') => { rows.push({ area, check, status, note }); console.log(`${status.padEnd(13)} ${area} · ${check}${note ? ' — ' + note : ''}`); };
const noGL = () => { const g = HTMLCanvasElement.prototype.getContext; HTMLCanvasElement.prototype.getContext = function (k, ...a) { return /webgl/.test(k) ? null : g.call(this, k, ...a); }; };

const browser = await chromium.launch(process.env.CHROMIUM_PATH ? { executablePath: process.env.CHROMIUM_PATH } : {});
const errors = [], failed = [];
const INJECTED = new Set();   // failures this script fakes on purpose (engine 404) are the test, not a fault of the site
async function page({ width = 1280, height = 900, gl = true, mobile = false, reduce = false } = {}) {
  const ctx = await browser.newContext({ viewport: { width, height }, isMobile: mobile, hasTouch: mobile, reducedMotion: reduce ? 'reduce' : 'no-preference' });
  const p = await ctx.newPage();
  p.on('pageerror', e => errors.push(`${p.url()}: ${e.message}`));
  p.on('response', r => { if (r.url().startsWith(BASE) && r.status() >= 400 && !INJECTED.has(r.url())) failed.push(`${r.status()} ${r.url()}`); });
  if (!gl) await p.addInitScript(noGL);
  return p;
}
const settle = p => p.waitForLoadState('networkidle').catch(() => {});

// ——— the renderer this machine offers: a software one is not a GPU
let renderer = 'none';
{ const p = await page(); await p.goto('about:blank'); renderer = await p.evaluate(() => { const c = document.createElement('canvas').getContext('webgl2'); if (!c) return 'none'; const d = c.getExtension('WEBGL_debug_renderer_info'); return d ? c.getParameter(d.UNMASKED_RENDERER_WEBGL) : 'webgl2'; }); await p.context().close(); }
const software = /swiftshader|llvmpipe|software/i.test(renderer);
rec('environment', 'WebGL renderer', 'Info', renderer);

// ——— 1. six routes × five widths × two languages: no sideways overflow, nothing missing, no page error
for (const lang of ['ar', 'en']) for (const w of WIDTHS) {
  const p = await page({ width: w, height: 900, mobile: w < 768 });
  await p.addInitScript(l => { try { localStorage.setItem('museum-language', l); } catch {} }, lang);
  const bad = [];
  for (const r of ROUTES) { await p.goto(BASE + r); await settle(p); await p.waitForTimeout(300); const sw = await p.evaluate(() => document.documentElement.scrollWidth); if (sw > w + 1) bad.push(`/${r} ${sw}px`); }
  rec('layout', `six routes at ${w}px, ${lang}`, bad.length ? 'Fail' : 'Pass', bad.join(', '));
  if (w === 390) { await p.goto(BASE); await settle(p); await p.waitForTimeout(2600); await p.screenshot({ path: path.join(OUT, `first-viewport-${lang}.png`) }); }
  await p.context().close();
}

// ——— 2. every folio opens, by its own link, with its own name
{ const p = await page(); const wrong = [];
  for (const w of LEDGER) { await p.goto(`${BASE}collection/?watch=${w.slug}`); await p.waitForFunction(() => document.querySelector('#detail')?.open, null, { timeout: 15000 }).catch(() => {}); const t = await p.locator('#detailTitle').textContent().catch(() => ''); if (t.trim() !== w.nameAr) wrong.push(w.slug); }
  rec('folios', `all ${LEDGER.length} open by ?watch= with their own name`, wrong.length ? 'Fail' : 'Pass', wrong.slice(0, 5).join(', '));
  await p.context().close(); }

// ——— 3. the archive: search, chips, global reset, empty state
{ const p = await page(); await p.goto(BASE + 'collection/'); await settle(p); await p.waitForTimeout(500);
  const n = () => p.evaluate(() => document.querySelectorAll('#grid .card').length);
  await p.locator('#filters [data-brand="Rolex"]').click(); const rolex = await n();
  await p.fill('#search', '6263'); await p.locator('#compPills .pill').first().click();
  const chips = await p.locator('#activeChips .chip').count();
  await p.locator('#discoverReset').click(); const back = await n();
  rec('archive', 'maison filter (Rolex)', rolex === LEDGER.filter(w => w.brand === 'Rolex').length ? 'Pass' : 'Fail', `${rolex} cards`);
  rec('archive', 'active choices shown as chips', chips >= 3 ? 'Pass' : 'Fail', `${chips} chips`);
  rec('archive', 'one Reset brings back all of it', back === LEDGER.length && (await p.inputValue('#search')) === '' ? 'Pass' : 'Fail', `${back} cards`);
  for (const [q, want] of [['5711', 'reference'], ['رولكس', 'Arabic maison'], ['Nautilus', 'English name']]) { await p.fill('#search', q); rec('archive', `search by ${want} («${q}»)`, (await n()) > 0 ? 'Pass' : 'Fail', `${await n()} cards`); }
  await p.fill('#search', 'zzzz'); const empty = await p.locator('#grid .empty-all').count(); if (empty) await p.locator('#grid .empty-all').click();
  rec('archive', 'no results: message and a way back to all', empty && (await n()) === LEDGER.length ? 'Pass' : 'Fail');
  // compare and share from a folio
  await p.locator('#grid .card').first().click(); await p.waitForTimeout(800); await p.locator('#comparePick').click(); await p.locator('#detailNext').click(); await p.waitForTimeout(500); await p.locator('#comparePick').click(); await p.waitForTimeout(700);
  rec('folios', 'compare two pieces', await p.evaluate(() => document.querySelector('#compareSheet')?.open && document.querySelectorAll('#compareSheet .compare-col').length === 2) ? 'Pass' : 'Fail');
  await p.screenshot({ path: path.join(OUT, 'compare.png') });
  await p.context().close(); }

// ——— 4. without WebGL: the folio keeps its photograph, the hall has its illustrated tour, the vitrine its seven
{ const p = await page({ gl: false });
  await p.goto(`${BASE}collection/?watch=patek-philippe-calatrava`); await settle(p); await p.waitForTimeout(800);
  await p.locator('#view3d').click(); await p.waitForTimeout(1500);
  rec('no GPU', 'folio: photograph stays, the 3D view says it is unavailable, retry offered', await p.evaluate(() => !document.querySelector('#zoom').hidden && !document.querySelector('#sheet3dStatus').hidden && !!document.querySelector('#sheet3dStatus button')) ? 'Pass' : 'Fail');
  await p.goto(BASE + 'exhibition/'); await settle(p);
  const ill = await p.evaluate(() => ({ cta: !!document.querySelector('#illustratedTour'), n: document.querySelectorAll('#illustrated [data-watch]').length, houses: document.querySelectorAll('#illustrated .ill-house').length }));
  rec('no GPU', `exhibition: illustrated tour, all ${LEDGER.length} by maison`, ill.cta && ill.n === LEDGER.length ? 'Pass' : 'Fail', `${ill.n} pieces in ${ill.houses} maisons`);
  await p.locator('#illustrated [data-watch]').first().click(); await p.waitForTimeout(1200);
  rec('no GPU', 'illustrated tour opens a folio', await p.evaluate(() => document.querySelector('#detail').open) ? 'Pass' : 'Fail');
  await p.keyboard.press('Escape'); await p.locator('#illustrated').scrollIntoViewIfNeeded(); await p.screenshot({ path: path.join(OUT, 'illustrated-tour.png') });
  await p.goto(BASE + 'vitrine/'); await settle(p); await p.waitForTimeout(1200);
  rec('no GPU', 'vitrine: the seven in his photographs, with a message', (await p.locator('#vPhotos li').count()) === 7 && /WebGL|ثلاثة|three/i.test(await p.locator('#vVeil').textContent()) ? 'Pass' : 'Fail');
  await p.screenshot({ path: path.join(OUT, 'vitrine-no-gpu.png'), fullPage: false });
  await p.context().close(); }

// ——— 5. the engine itself failing to load
{ const p = await page(); await p.route('**/vitrine3d.js', r => { INJECTED.add(r.request().url()); return r.fulfill({ status: 404, body: '' }); });
  await p.goto(BASE + 'vitrine/'); await settle(p); await p.waitForTimeout(1200);
  rec('resilience', 'vitrine: failed engine import keeps the seven photographs', (await p.locator('#vPhotos li').count()) === 7 && (await p.locator('#vVeil').getAttribute('aria-hidden')) === null ? 'Pass' : 'Fail');
  await p.context().close(); }

// ——— 6. the hall: close while it loads, reopen, keyboard, reading pauses the tour
if (renderer === 'none') rec('hall', 'walk-through', 'Not verified', 'no WebGL2 on this machine');
else {
  const p = await page(); await p.goto(BASE + 'exhibition/'); await settle(p);
  await p.route('**/hall3d.js', async r => { await new Promise(z => setTimeout(z, 2500)); r.continue(); });
  await p.locator('#hallEnter').click(); await p.waitForTimeout(300); await p.keyboard.press('Escape'); await p.waitForTimeout(4500);
  const left = await p.evaluate(() => ({ hall: !!window.__hall, canvases: document.querySelectorAll('#hallStage canvas').length, inert: [...document.body.children].some(e => e.inert), cls: document.documentElement.classList.contains('in-hall') }));
  rec('hall', 'Escape while loading: nothing built behind the guest, page not locked', !left.hall && !left.canvases && !left.inert && !left.cls ? 'Pass' : 'Fail', JSON.stringify(left));
  await p.unroute('**/hall3d.js'); await p.locator('#hallEnter').click();
  const ok = await p.waitForFunction(() => window.__hall && window.__hall.inside && !window.__hall.moving, null, { timeout: 180000 }).then(() => true, () => false);
  rec('hall', 'reopen: one hall, doors to the dome', ok && (await p.evaluate(() => document.querySelectorAll('#hallStage canvas').length)) === 1 ? (software ? 'Pass (software GL)' : 'Pass') : 'Fail');
  if (ok) {
    for (let i = 0; i < 3; i++) { await p.locator('#hallNext').evaluate(e => e.click()); await p.waitForFunction(() => !window.__hall.moving, null, { timeout: 90000 }); }
    await p.waitForFunction(() => document.querySelector('#hallRoom').classList.contains('has-words'), null, { timeout: 30000 }).catch(() => {});
    if (!(await p.evaluate(() => window.__hall.playing))) await p.locator('#hallPlay').evaluate(e => e.click());
    const name = await p.locator('#hallName').textContent(); await p.locator('#hallDetail').evaluate(e => e.click()); await p.waitForTimeout(9000);
    rec('hall', 'reading the plaque pauses the tour', !(await p.evaluate(() => window.__hall.playing)) && (await p.locator('#hallName').textContent()) === name ? 'Pass' : 'Fail', name);
    await p.screenshot({ path: path.join(OUT, 'hall-reading.png') });
    await p.locator('#hallMap').evaluate(e => e.click()); await p.waitForTimeout(400);
    rec('hall', 'maison list opens', !(await p.locator('#hallList').isHidden()) ? 'Pass' : 'Fail');
    await p.keyboard.press('Escape'); await p.keyboard.press('Escape'); await p.waitForTimeout(500);
    rec('hall', 'Escape leaves the hall, focus returns to the entrance', await p.evaluate(() => document.querySelector('#hallRoom').hidden && document.activeElement?.id === 'hallEnter') ? 'Pass' : 'Fail');
  }
  await p.context().close();
}

// ——— 7. In Your Hands: seven models
if (renderer === 'none') rec('vitrine', 'seven 3D models', 'Not verified', 'no WebGL');
else { const p = await page(); await p.goto(BASE + 'vitrine/'); await settle(p);
  const ready = await p.waitForSelector('#vStage.is-ready', { timeout: 180000 }).then(() => true, () => false); let shown = 0;
  if (ready) for (let i = 0; i < 7; i++) { await p.locator('#vRail button').nth(i).click(); await p.waitForTimeout(2500); if (await p.evaluate(() => !!document.querySelector('#vStage canvas'))) shown++; }
  rec('vitrine', 'seven 3D models open from the rail', shown === 7 ? (software ? 'Pass (software GL)' : 'Pass') : 'Fail', `${shown}/7`);
  await p.screenshot({ path: path.join(OUT, 'vitrine-3d.png') }); await p.context().close(); }

// ——— 8. the farewell and the invitation
{ const p = await page(); await p.context().grantPermissions(['clipboard-read', 'clipboard-write']);
  await p.goto(BASE + 'watchmaking/'); await settle(p); await p.evaluate(() => { navigator.share = undefined; });
  await p.locator('#farewell').scrollIntoViewIfNeeded(); await p.fill('#giftName', 'QA Guest'); await p.locator('#gift button[type=submit]').click(); await p.waitForTimeout(500);
  const link = await p.locator('#giftOut .gift-link').getAttribute('href').catch(() => '');
  rec('farewell', 'invitation keeps the name out of the query (after #)', link && !new URL(link).search && /for=QA/.test(new URL(link).hash) ? 'Pass' : 'Fail', link);
  const q = await page(); await q.goto(link); await settle(q); await q.waitForTimeout(2600);
  rec('farewell', 'the invitation opens by name', /QA Guest/.test(await q.locator('#invite').textContent()) ? 'Pass' : 'Fail');
  await q.goto(BASE + 'watchmaking/'); await settle(q); await q.locator('#farewell').scrollIntoViewIfNeeded();
  const clear = q.locator('#giftGuest button'); const has = await clear.count();
  if (has) { await clear.click(); await q.waitForTimeout(1200); }
  rec('farewell', 'a guest can remove the name', has && !(await q.evaluate(() => sessionStorage.getItem('ammar-guest'))) ? 'Pass' : 'Fail');
  await q.context().close(); await p.context().close(); }

// ——— what no machine here can prove
for (const [a, c] of [['devices', 'physical iPhone / iPad Safari'], ['devices', 'physical Android Chrome with GPU'], ['devices', 'desktop Safari, Firefox, Edge'], ['audio', 'gongs heard on real speakers'], ['network', 'slow 3G on a real device'], ['vitrine', '3D on a real GPU']]) rec(a, c, 'Not verified', 'needs a person and a device');

rec('console', 'page errors', errors.length ? 'Fail' : 'Pass', [...new Set(errors)].slice(0, 5).join(' | '));
rec('network', 'failed requests to the museum', failed.length ? 'Fail' : 'Pass', [...new Set(failed)].slice(0, 5).join(' | '));
writeFileSync(path.join(OUT, 'report.json'), JSON.stringify({ base: BASE, renderer, rows }, null, 1));
writeFileSync(path.join(OUT, 'report.txt'), rows.map(r => `${r.status}\t${r.area}\t${r.check}\t${r.note}`).join('\n'));
const tally = s => rows.filter(r => r.status.startsWith(s)).length;
console.log(`\n${tally('Pass')} pass · ${tally('Fail')} fail · ${tally('Not verified')} not verified — ${OUT}`);
await browser.close();
process.exit(tally('Fail') ? 1 : 0);
