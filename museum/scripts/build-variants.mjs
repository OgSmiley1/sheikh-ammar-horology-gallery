// Responsive image variants, so a phone downloads a phone's image.
//   every royal image:  v/<slug>-400 and -600 (WebP, AVIF), v/<slug>-800.avif
//                       (the 800 px WebP itself stays the canonical royalImage)
//   hero slides:        v/<slug>-ambient.webp — a 32 px pre-blurred colour field, drawn
//                       behind the contained photograph so the slide reads full-bleed
//                       without a runtime blur filter
// It never invents resolution: no variant is larger than its source. Writes royalSrcset
// into watches.json, so every file it makes is referenced by name.
// sharp: Apache-2.0. Installed into a temp dir, as build-watch3d.mjs does with its tools.
//   node scripts/build-variants.mjs            every record
//   node scripts/build-variants.mjs <slug> …   only these (the rest keep the files they have)
import { execFileSync } from 'node:child_process';
import { mkdtempSync, rmSync, mkdirSync, readFileSync, writeFileSync, existsSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { createRequire } from 'node:module';
import { HERO_SLIDES } from './hero-slides.mjs';

const here = path.dirname(new URL(import.meta.url).pathname);
const dist = path.join(here, '../dist');
const dir = mkdtempSync(path.join(tmpdir(), 'variants-'));
execFileSync('npm', ['i', '--no-audit', '--no-fund', '--prefix', dir, 'sharp@0.34.3'], { stdio: 'inherit' });
const sharp = createRequire(path.join(dir, 'x.js'))('sharp');

const file = path.join(dist, 'watches.json');
const data = JSON.parse(readFileSync(file, 'utf8'));
mkdirSync(path.join(dist, 'assets/royal/v'), { recursive: true });
mkdirSync(path.join(dist, 'images/sheikh/v'), { recursive: true });

const make = async (src, out, width, fmt) => {
  let img = sharp(src).resize({ width, withoutEnlargement: true, kernel: 'lanczos3' });
  img = fmt === 'avif' ? img.avif({ quality: 52, effort: 6 }) : img.webp({ quality: 80, effort: 6 });
  await img.toFile(out);
};
const only = process.argv.slice(2);
const one = async w => {
  const src = path.join(dist, w.royalImage.slice(1)), slug = w.slug, v = `/assets/royal/v/${slug}`;
  // the master is 800 for the archive collages and 1200 where the original source
  // carried the detail, so the widths are read rather than assumed
  const master = (await sharp(src).metadata()).width;
  await make(src, path.join(dist, `${v}-400.webp`), 400, 'webp');
  await make(src, path.join(dist, `${v}-400.avif`), 400, 'avif');
  // 600 px: what a 3x phone actually needs for a half-width card
  await make(src, path.join(dist, `${v}-600.webp`), 600, 'webp');
  await make(src, path.join(dist, `${v}-600.avif`), 600, 'avif');
  await make(src, path.join(dist, `${v}-800.avif`), 800, 'avif');
  const webp = [`${v}-400.webp 400w`, `${v}-600.webp 600w`];
  const avif = [`${v}-400.avif 400w`, `${v}-600.avif 600w`, `${v}-800.avif 800w`];
  if (master > 800) {
    // an 800 WebP step, so the master is not the only thing above 600
    await make(src, path.join(dist, `${v}-800.webp`), 800, 'webp');
    webp.push(`${v}-800.webp 800w`);
    await make(src, path.join(dist, `${v}-${master}.avif`), master, 'avif');
    avif.push(`${v}-${master}.avif ${master}w`);
  }
  webp.push(`${w.royalImage} ${master}w`);
  w.royalSrcset = { webp: webp.join(', '), avif: avif.join(', ') };
};
const queue = data.watches.filter(w => !only.length || only.includes(w.slug));
await Promise.all(Array.from({ length: 4 }, async () => { while (queue.length) await one(queue.shift()); }));
// the hero slides' ambient fields, and the official portrait at phone width
for (const s of HERO_SLIDES) {
  const src = path.join(dist, s.src.slice(1));
  await sharp(src).resize(32, 32, { fit: 'cover' }).blur(3).webp({ quality: 60 }).toFile(path.join(dist, s.ambient.slice(1)));
}
const portrait = path.join(dist, 'images/sheikh/sheikh-portrait-1.webp');
await make(portrait, path.join(dist, 'images/sheikh/v/sheikh-portrait-1-420.webp'), 420, 'webp');
await make(portrait, path.join(dist, 'images/sheikh/v/sheikh-portrait-1-420.avif'), 420, 'avif');
await make(portrait, path.join(dist, 'images/sheikh/v/sheikh-portrait-1-840.avif'), 840, 'avif');

writeFileSync(file, JSON.stringify(data, null, 2) + '\n');
rmSync(dir, { recursive: true, force: true });
if (!existsSync(path.join(dist, 'assets/royal/v'))) throw new Error('variants not written');
console.log(`variants: ${data.watches.length} royal images × 5, ${HERO_SLIDES.length} ambient fields, portrait × 3`);
