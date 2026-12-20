// Bundles scripts/vitrine3d.src.js with the parts of three.js it uses into dist/vitrine3d.js.
// Same pins as build-watch3d.mjs.   node scripts/build-vitrine3d.mjs
import { execFileSync } from 'node:child_process';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { createRequire } from 'node:module';

const PINS = { three: '0.186.1', esbuild: '0.25.10' };
const dir = process.env.VITRINE_DEPS || mkdtempSync(path.join(tmpdir(), 'vitrine3d-'));
if (!process.env.VITRINE_DEPS) execFileSync('npm', ['i', '--no-audit', '--no-fund', '--prefix', dir, ...Object.entries(PINS).map(([n, v]) => `${n}@${v}`)], { stdio: 'inherit' });
const esbuild = createRequire(path.join(dir, 'x.js'))('esbuild');
const here = path.dirname(new URL(import.meta.url).pathname);
await esbuild.build({
  entryPoints: [path.join(here, 'vitrine3d.src.js')],
  outfile: path.join(here, '../dist/vitrine3d.js'),
  bundle: true, minify: true, format: 'esm', target: 'es2020', legalComments: 'none',
  nodePaths: [path.join(dir, 'node_modules')]
});
if (!process.env.VITRINE_DEPS) rmSync(dir, { recursive: true, force: true });
console.log('built dist/vitrine3d.js with', PINS);
