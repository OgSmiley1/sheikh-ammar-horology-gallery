// Bundles scripts/hall/hall3d.src.js into dist/hall3d.js. It shares three.js and the watches with
// dist/vitrine3d.js, which it imports at run time.   node scripts/build-hall3d.mjs
// The rooms themselves are painted by scripts/hall/hall.py (see its head) and stored by
//   node scripts/build-hall3d.mjs rooms <folder of baked .png and .bin>
import { execFileSync } from 'node:child_process';
import { mkdtempSync, rmSync, mkdirSync, copyFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { createRequire } from 'node:module';

const here = path.dirname(new URL(import.meta.url).pathname), out = path.join(here, '../dist/assets/hall');
if (process.argv[2] === 'rooms') {
  const from = process.argv[3]; mkdirSync(out, { recursive: true });
  execFileSync('python3', ['-I', '-c', `
import sys; from PIL import Image; f, o = sys.argv[1:3]
for k, sizes in dict(bay=((3072,'-3k',82),(2048,'-2k',80)), dome=((3072,'-3k',82),(2048,'-2k',80)), end=((1536,'',80),), portrait=((1536,'',80),), door=((2048,'',82),)).items():
    im = Image.open(f'{f}/{k}.png').convert('RGB')
    for n, tag, q in sizes: im.resize((n, n), Image.LANCZOS).save(f'{o}/{k}{tag}.webp', quality=q, method=6)
`, from, out], { stdio: 'inherit' });
  for (const k of ['bay', 'dome', 'end', 'portrait', 'door']) copyFileSync(path.join(from, k + '.bin'), path.join(out, k + '.bin'));
  process.exit(0);
}
const PIN = 'esbuild@0.25.10', dir = process.env.VITRINE_DEPS || mkdtempSync(path.join(tmpdir(), 'hall3d-'));
if (!process.env.VITRINE_DEPS) execFileSync('npm', ['i', '--no-audit', '--no-fund', '--prefix', dir, PIN], { stdio: 'inherit' });
const esbuild = createRequire(path.join(dir, 'x.js'))('esbuild');
await esbuild.build({ entryPoints: [path.join(here, 'hall/hall3d.src.js')], outfile: path.join(here, '../dist/hall3d.js'), bundle: true, minify: true, format: 'esm', target: 'es2020', legalComments: 'none', external: ['./vitrine3d.js'] });
if (!process.env.VITRINE_DEPS) rmSync(dir, { recursive: true, force: true });
console.log('built dist/hall3d.js');
