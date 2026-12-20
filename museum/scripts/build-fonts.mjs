// Self-hosted type: the four families the museum sets, as WOFF2, Arabic and Latin subsets
// only, with the @font-face rules in dist/fonts/fonts.css. No request leaves for a font
// host, and the Arabic faces can be preloaded so the first paint is already in Amiri.
// Fontsource packages (OFL-1.1 fonts) are installed into a temp dir.  node scripts/build-fonts.mjs
import { execFileSync } from 'node:child_process';
import { mkdtempSync, rmSync, mkdirSync, readFileSync, writeFileSync, copyFileSync, readdirSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';

const FAMILIES = {
  amiri: ['400', '700'],
  'ibm-plex-sans-arabic': ['300', '400', '500'],
  'cormorant-garamond': ['300', '400', '500', '300-italic', '400-italic'],
  jost: ['300', '400', '500']
};
const SUBSETS = /-(arabic|latin)-\d{3}-(normal|italic)\.woff2$/;
const here = path.dirname(new URL(import.meta.url).pathname);
const out = path.join(here, '../dist/fonts');
const dir = mkdtempSync(path.join(tmpdir(), 'fonts-'));
execFileSync('npm', ['i', '--no-audit', '--no-fund', '--prefix', dir, ...Object.keys(FAMILIES).map(f => `@fontsource/${f}@5`)], { stdio: 'inherit' });
rmSync(out, { recursive: true, force: true });
mkdirSync(out, { recursive: true });
let css = '/* self-hosted: Amiri, IBM Plex Sans Arabic, Cormorant Garamond, Jost (SIL OFL 1.1), via Fontsource */\n';
for (const [fam, weights] of Object.entries(FAMILIES)) {
  const pkg = path.join(dir, 'node_modules/@fontsource', fam);
  for (const wt of weights) {
    const sheet = readFileSync(path.join(pkg, `${wt}.css`), 'utf8');
    for (const block of sheet.match(/@font-face\s*{[^}]*}/g) || []) {
      const file = (block.match(/url\(\.\/files\/([^)]+\.woff2)\)/) || [])[1];
      if (!file || !SUBSETS.test(file)) continue;
      copyFileSync(path.join(pkg, 'files', file), path.join(out, file));
      css += block.replace(/src:[^;]*;/, `src: url(/fonts/${file}) format('woff2');`) + '\n';
    }
  }
}
writeFileSync(path.join(out, 'fonts.css'), css);
// Fontsource's Arabic files carry every Arabic-script language (Urdu, Persian, Sindhi, …).
// The museum writes Arabic only: keep the core Arabic block, with every OpenType layout
// feature so joining, ligatures and harakat shape exactly as before (~30% smaller).
// Needs fontTools (pip install fonttools brotli); without it the full files are kept.
const PY = process.env.PYTHON || 'python3';
for (const f of readdirSync(out).filter(f => /-arabic-\d{3}-normal\.woff2$/.test(f) && /^(amiri|ibm-plex)/.test(f))) {
  const full = path.join(out, f), tmp = full + '.sub';
  try {
    execFileSync(PY, ['-m', 'fontTools.subset', full, '--unicodes=U+0600-06FF,U+200C-200F,U+2010-2011,U+FD3E-FD3F', '--layout-features=*', '--flavor=woff2', `--output-file=${tmp}`], { stdio: 'ignore' });
    copyFileSync(tmp, full); rmSync(tmp);
  } catch { console.warn('fontTools not available; kept the full Arabic file', f); break; }
}
rmSync(dir, { recursive: true, force: true });
console.log('fonts:', readdirSync(out).filter(f => f.endsWith('.woff2')).length, 'woff2 files');
