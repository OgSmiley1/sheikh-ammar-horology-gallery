// Renders scripts/og-cover.html to dist/og-cover.jpg — the 1200×630 card a shared link
// unfurls into on WhatsApp, X and the rest. The portrait alone was 840×1280, which those
// platforms crop to a narrow strip or a thumbnail.
//   node scripts/build-og-cover.mjs
// Needs the fonts to load, so it wants network; the committed .jpg is the artifact.
import { readFileSync, writeFileSync, unlinkSync, readFileSync as read } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';

const here = path.dirname(fileURLToPath(import.meta.url));
const dist = path.join(here, '../dist');
const portrait = path.join(dist, 'images/sheikh/sheikh-portrait-1.webp');
const count = JSON.parse(read(path.join(dist, 'watches.json'), 'utf8')).watches.length;

const html = readFileSync(path.join(here, 'og-cover.html'), 'utf8')
  .replace('IMG_SRC', 'data:image/webp;base64,' + readFileSync(portrait).toString('base64'))
  .replace('COUNT_SLOT', `${count} TIMEPIECES · 8 MAISONS`);

const tmp = path.join(here, '.og-cover.tmp.html');
writeFileSync(tmp, html);
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || undefined });
const page = await browser.newPage({ viewport: { width: 1200, height: 630 }, deviceScaleFactor: 1 });
await page.goto('file://' + tmp, { waitUntil: 'networkidle' });
await page.evaluate(() => document.fonts.ready);
await page.waitForTimeout(400);
await page.screenshot({ path: path.join(dist, 'og-cover.jpg'), type: 'jpeg', quality: 88 });
await browser.close();
unlinkSync(tmp);
console.log(`og-cover.jpg written: 1200×630, ${count} timepieces`);
