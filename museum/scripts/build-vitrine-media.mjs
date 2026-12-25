// The pictures of In Your Hands, rendered from the same 3D models a visitor turns:
//   node scripts/build-vitrine-media.mjs thumbs          the seven rail thumbnails
//   node scripts/build-vitrine-media.mjs living         the two still pictures behind the title of the collection page
//   node scripts/build-vitrine-media.mjs shot <n> <dir>  the frames of one film shot (0–7; run two or three at once)
//   node scripts/build-vitrine-media.mjs film <dir>      joins the shots into film.mp4 and film-poster.jpg
// Needs the museum running (npm start), Playwright with Chromium, and ffmpeg for the film.
import { mkdirSync, writeFileSync, readdirSync, existsSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..'), out = path.join(root, 'dist/assets/vitrine');
const URL_ = process.env.MUSEUM_URL || 'http://127.0.0.1:3000', FPS = 24, W = 1066, H = 600; // drawn at 1.5 times this size
// a = where the shot begins, b = where it ends: [turn x, turn y, turn z, zoom, look-at x, y, z, opened]
const SHOTS = [
  { key: 'horse', s: 4.6, a: [-.5, .5, 0, .24, -4, 3, 0, 0], b: [-.2, -.22, 0, .56, 0, 0, 0, 0] },
  { key: 'royal-oak-tourbillon', s: 3.8, a: [-.5, .42, 0, .2, 0, -8.1, 0, 0], b: [-.16, -.12, 0, .4, 0, -4, 0, 0] },
  { key: 'paul-newman', s: 3.2, a: [-.42, -.5, 0, .3, 5, 3, 0, 0], b: [-.24, -.1, 0, .46, 2, 1, 0, 0], chrono: true },
  { key: 'pepsi', s: 3, a: [-.62, .4, 0, .34, -2, 6, 2, 0], b: [-.4, .02, 0, .44, 0, 4, 1, 0], bezel: 5 },
  { key: 'nautilus', s: 3, a: [-.62, -.62, 0, .3, 3, 6, 2, 0], b: [-.3, .1, 0, .44, 0, 3, 1, 0] },
  { key: 'royal-oak', s: 2.8, a: [-.7, .55, 0, .3, -3, 5, 1, 0], b: [-.36, -.1, 0, .44, 0, 2, 1, 0] },
  { key: 'rm-67-02', s: 2.8, a: [-.3, -.5, 0, .32, 1, 3, 0, 0], b: [-.1, .16, 0, .52, 0, 1, 0, 0] },
  { key: 'horse', s: 5.2, a: [-.12, -.5, 0, .8, 0, 0, 0, 0], b: [-.2, -1.02, 0, 1.02, 0, 0, 12, 1] }
];
const smooth = t => t * t * (3 - 2 * t);

async function studio(size, background, run) {
  const { chromium } = await import('playwright'), browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || undefined, args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  try {
    const page = await browser.newPage({ viewport: size, deviceScaleFactor: +(process.env.DPR || 1) });
    await page.route('**/vitrine-studio', r => r.fulfill({ contentType: 'text/html', body: `<!doctype html><link rel="stylesheet" href="/fonts/fonts.css"><style>body{margin:0}#s{width:${size.width}px;height:${size.height}px}</style><div id="s"></div><script type="module">window.__vitrineManualClock=true;import {mount,PIECES,ajman} from '/vitrine3d.js';window.P=PIECES;window.ajman=ajman;window.v=mount(document.getElementById('s'),{background:${background}})</script>` }));
    await page.goto(URL_ + '/vitrine-studio'); await page.waitForFunction('window.v'); await run(page);
  } finally { await browser.close(); }
}

const [, , job, arg, dir, every = 1] = process.argv; // every: draw one frame in so many, to look at a shot first
if (job === 'thumbs') await studio({ width: 240, height: 336 }, '0xf6f3ee', async page => {
  for (const key of await page.evaluate(() => P.map(p => p.key))) { const url = await page.evaluate(async k => { const p = P.find(x => x.key === k); await v.show(p, { intro: false }); return v.thumbnail(p, 240, 336); }, key); writeFileSync(path.join(out, key + '.webp'), Buffer.from(url.split(',')[1], 'base64')); }
});
else if (job === 'living') for (const [name, w, h, zoom, up] of [['living', 1000, 500, .64, 0], ['living-phone', 500, 1000, .86, 17]]) await studio({ width: w, height: h }, '0x0f0f0e', async page => { // drawn at twice this size; keep the pose in step with dist/living.js
  const url = await page.evaluate(async ([zoom, up]) => { const p = P.find(x => x.key === 'royal-oak-tourbillon'); await v.show(p, { intro: false }); v.renderer.setPixelRatio(2); v.renderer.setSize(innerWidth, innerHeight, false); v.model.time(ajman(Date.UTC(2026, 11, 22, 6, 9, 30))); v.model.run(3); v.aim(0, up); v.pose(-.3, .4, 0, zoom, [0, -1, 0]); return v.renderer.domElement.toDataURL('image/webp', .9); }, [zoom, up]);
  writeFileSync(path.join(out, name + '.webp'), Buffer.from(url.split(',')[1], 'base64'));
});
else if (job === 'shot') await studio({ width: W, height: H }, '0x0d0e11', async page => {
  const S = SHOTS[+arg], n = Math.round(S.s * FPS), folder = path.join(dir, String(arg)); mkdirSync(folder, { recursive: true });
  await page.evaluate(k => v.show(P.find(p => p.key === k), { intro: false }), S.key);
  for (let i = 0; i < n; i += +every) {
    const file = path.join(folder, String(i).padStart(4, '0') + '.jpg'); if (existsSync(file)) continue; // a stopped shot goes on where it stopped
    const k = i / (n - 1), e = smooth(k) * .35 + k * .65, o = S.b[7] ? smooth(Math.min(1, Math.max(0, (k - .12) / .62))) : 0, pose = S.a.map((x, j) => j === 7 ? o : x + (S.b[j] - x) * (S.b[7] ? smooth(k) : e));
    const url = await page.evaluate(([p, t, S, i]) => { const m = v.model, T = ajman(Date.UTC(2026, 11, 22, 6, 9, 30) + t * 1000); if (m.beat) T.s = Math.floor(T.s * m.beat) / m.beat; if (S.chrono) m.do('set', 7 + t * 1.6); if (S.bezel && i % 18 === 9) m.do('bezel', 1); m.act && m.act(1 / 24, 0); m.time(T); m.run(t); /* one drawing a frame: pose() draws */ v.pose(p[0], p[1], p[2], p[3], [p[4], p[5], p[6]], p[7]); v.settle(4); /* four exposures: soft shadows and a real depth of field */ return v.renderer.domElement.toDataURL('image/jpeg', .94); }, [pose, i / FPS, S, i]);
    writeFileSync(file, Buffer.from(url.split(',')[1], 'base64'));
  }
});
else if (job === 'film') {
  const inputs = [], filters = SHOTS.map((S, i) => { const n = readdirSync(path.join(arg, String(i))).length, d = n / FPS; inputs.push('-framerate', String(FPS), '-i', path.join(arg, String(i), '%04d.jpg')); return `[${i}:v]scale=1600:900,fade=t=in:st=0:d=0.45,fade=t=out:st=${(d - .45).toFixed(2)}:d=0.45,setsar=1[s${i}]`; });
  execFileSync('ffmpeg', ['-y', '-v', 'error', ...inputs, '-filter_complex', `${filters.join(';')};${SHOTS.map((_, i) => `[s${i}]`).join('')}concat=n=${SHOTS.length}:v=1,format=yuv420p[v]`, '-map', '[v]', '-c:v', 'libx264', '-preset', 'slow', '-crf', '27', '-maxrate', '1500k', '-bufsize', '3000k', '-movflags', '+faststart', path.join(out, 'film.mp4')]);
  execFileSync('ffmpeg', ['-y', '-v', 'error', '-i', path.join(arg, '0', '0104.jpg'), '-q:v', '6', path.join(out, 'film-poster.jpg')]);
} else { console.error('thumbs | living | shot <n> <dir> | film <dir>'); process.exit(1); }
