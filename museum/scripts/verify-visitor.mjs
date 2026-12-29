// Run with the local museum server and Chromium. MUSEUM_URL may include the Pages path.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { chromium } from 'playwright';

const base = new URL((process.env.MUSEUM_URL || 'http://127.0.0.1:3000').replace(/\/?$/, '/'));
const { watches } = JSON.parse(readFileSync(new URL('../dist/watches.json', import.meta.url)));
const eyes = watches.filter(w => w.eyeView);
assert.equal(eyes.length, 15);
const guest = 'Gallery QA Guest';
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || undefined });
try {
  for (const lang of ['ar', 'en']) {
    const p = await browser.newPage({ reducedMotion: 'reduce', viewport: { width: lang === 'ar' ? 390 : 1440, height: 900 } });
    const errors = [];
    p.on('pageerror', e => errors.push(e.message));
    await p.addInitScript(lang => localStorage.setItem('museum-language', lang), lang);
    await p.goto(new URL('collection/#for=' + encodeURIComponent(guest), base).href);
    await p.locator('#majlis [data-k="moon"]').waitFor();
    const press = selector => p.locator(selector).evaluate(el => el.click());
    const open = slug => press('#grid [data-watch="' + slug + '"]');
    const close = () => p.evaluate(() => new Promise(resolve => {
      document.querySelector('#detail').addEventListener('close', () => resolve(), { once: true });
      document.querySelector('#detailClose').click();
    }));
    const image = () => p.locator('#zoom img').evaluate(async img => { await img.decode(); return img.currentSrc; });
    const current = () => p.locator('#views [aria-pressed=true]').getAttribute('data-view');
    const translated = lang === 'ar' ? 'en' : 'ar';
    assert.equal(await p.locator('html').getAttribute('lang'), lang);

    // Capture browser payloads without invoking a share sheet or touching a real clipboard.
    const slug = eyes[0].slug;
    await open(slug);
    const [native, clipboard, session, hash] = await p.evaluate(async () => {
      let payload, copied;
      const button = document.querySelector('#detailShare');
      Object.defineProperty(navigator, 'share', { configurable: true, value: async data => { payload = data; } });
      button.click();
      Object.defineProperty(navigator, 'share', { value: undefined });
      Object.defineProperty(navigator, 'clipboard', { value: { writeText: async s => { copied = s; } } });
      button.click();
      return [payload, copied, sessionStorage.getItem('ammar-guest'), location.hash];
    });
    const expected = new URL('collection/?watch=' + slug, base).href;
    assert.equal(native.url, expected);
    assert.equal(clipboard, expected);
    assert.ok(!JSON.stringify(native).includes(guest));
    assert.equal(session, guest);
    assert.equal(decodeURIComponent(hash), '#for=' + guest);
    await close();
    console.log(lang, 'native and clipboard payloads passed');

    for (const w of eyes) {
      await open(w.slug);
      const views = [...(w.studio?.views || []), ...(w.extra || [])];
      const target = views.findIndex(v => v.key === w.eyeView) + 1;
      const prior = views.length === 1 ? 0 : target === 1 ? 2 : 1;
      await press('#views [data-view="' + prior + '"]');
      const before = await image();
      await press('#eyeLook');
      assert.equal(await current(), String(target), w.slug);
      const annotated = await image();
      assert.notEqual(annotated, before);
      await press('#detailLang');
      assert.equal(await p.locator('html').getAttribute('lang'), translated);
      assert.equal(await image(), annotated, w.slug);
      await press('#eyeLook');
      assert.equal(await current(), String(prior), w.slug);
      assert.equal(await image(), before, w.slug);
      await close();
      await press('#lang');
    }
    console.log(lang, eyes.length, 'decoded photo returns passed');

    for (const [route, count] of [['moon', 9], ['tourbillon', 9], ['chime', 6]]) {
      await press('#majlis [data-k="' + route + '"]');
      const order = await p.locator('#majlis [data-at]').evaluateAll(items => items.map(b => b.dataset.watch));
      assert.equal(new Set(order).size, count);
      const at = async i => {
        assert.equal(new URL(p.url()).searchParams.get('watch'), order[i], route);
        const label = await p.locator('#detailPosition').innerText();
        assert.equal(label.replace(/[٠-٩]/g, c => '٠١٢٣٤٥٦٧٨٩'.indexOf(c)), (i + 1) + ' / ' + count);
      };
      await press('#mjBegin');
      await at(0);
      for (let i = 1; i < count; i++) {
        await press('#detailNext');
        await at(i);
        if (i === Math.floor(count / 2)) {
          await press('#detailLang');
          assert.equal(await p.locator('html').getAttribute('lang'), translated);
          await at(i);
        }
      }
      assert.ok(await p.locator('#detailNext').isDisabled());
      await press('#detailPrev');
      await at(count - 2);
      await close();
      // Reopen a tour piece from the archive before changing the language again.
      await open(order[0]);
      const total = (await p.locator('#detailPosition').innerText()).split('/').pop().trim();
      assert.equal(total.replace(/[٠-٩]/g, c => '٠١٢٣٤٥٦٧٨٩'.indexOf(c)), String(watches.length));
      await close();
      await press('#lang');
      console.log(lang, route, count, 'steps, Previous and archive return passed');
    }
    assert.deepEqual(errors, []);
    await p.close();
  }
} finally { await browser.close(); }
