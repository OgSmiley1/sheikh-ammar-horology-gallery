import {verify as verifyEyePolicy} from './eye-policy.mjs';
import { existsSync, readFileSync, statSync, readdirSync } from 'node:fs';
import { createHash } from 'node:crypto';
import path from 'node:path';
import { gzipSync, inflateSync } from 'node:zlib';

const root = path.resolve(new URL('..', import.meta.url).pathname);
const fail = (message) => { throw new Error(message); };
const read = (file) => readFileSync(path.join(root, file), 'utf8');

const routes = ['dist/index.html', 'dist/collection/index.html', 'dist/exhibition/index.html', 'dist/his-highness/index.html', 'dist/watchmaking/index.html', 'dist/vitrine/index.html'];
const html = Object.fromEntries(routes.map(r => [r, read(r)]));
for (const [route, doc] of Object.entries(html)) {
  if (!doc.includes('<html lang="ar" dir="rtl"') || !doc.includes('<body')) fail(`${route}: must open in Arabic, right-to-left`);
  if (!doc.includes('/app.js') || !doc.includes('/styles.css')) fail(`${route}: missing runtime assets`);
  const ids = [...doc.matchAll(/\sid="([^"]+)"/g)].map(([, id]) => id);
  const duplicates = ids.filter((id, i) => ids.indexOf(id) !== i);
  if (duplicates.length) fail(`${route}: duplicate ids ${[...new Set(duplicates)].join(', ')}`);
  for (const href of ['/', '/collection/', '/exhibition/', '/his-highness/', '/watchmaking/', '/vitrine/'])
    if (!doc.includes(`href="${href}"`)) fail(`${route}: navigation link ${href} missing`);
  // Royal rules — see CLAUDE.md and the owner's 24 Sept 2026 directive.
  const header = doc.slice(doc.indexOf('<header'), doc.indexOf('</header>'));
  if (/[▶►]|ambientPause|play/i.test(header)) fail(`${route}: the header must carry no play control`);
  if (/youtube|<iframe/i.test(doc)) fail(`${route}: no YouTube embed or iframe on a royal page`);
  // The owner's 20 Dec 2026 directive allows one ambient film, on /vitrine/ only: our own render,
  // muted, looping, no native controls, served from this site.
  const videos = doc.match(/<video\b[^>]*>[\s\S]*?<\/video>/gi) || [];
  if (videos.length && route !== 'dist/vitrine/index.html') fail(`${route}: a film is allowed on /vitrine/ only`);
  for (const v of videos) if (!/\bmuted\b/.test(v) || /\bcontrols\b/.test(v) || /src="(?!\/assets\/vitrine\/)/.test(v)) fail(`${route}: the vitrine film must be muted, without controls, from /assets/vitrine/`);
  // The makers' own photographs may stand on a page only in «في الضوء», and only in a scene
  // that also carries his photograph with that same piece (checked below).
  // The one other exception is the owner's own request (24 Dec 2026): the still picture of the
  // museum's model behind the title of the collection page, where the working watch runs.
  // The hall's closed doors are not a timepiece: they stand on the exhibition page, before the hall opens.
  for (const [, src] of doc.matchAll(/<img[^>]+src="([^"]+)"/g))
    if (!(route === 'dist/collection/index.html' && src === '/assets/vitrine/living.webp') && !(route === 'dist/exhibition/index.html' && src === '/assets/hall/gate.webp') && !/^\/assets\/studio\/light-\d-/.test(src) && !/^\/(images\/sheikh|images\/sheikh-examining-watches|assets\/royal)\b/.test(src)) fail(`${route}: image ${src} is not a photograph of His Highness`);
  if (doc.includes('watchmaking-event.webp')) fail(`${route}: watchmaking-event.webp is truncated and must not be published until re-supplied`);
}

// «في الضوء»: every scene shows His Highness wearing the piece it magnifies, credits the
// maker, and opens that piece's folio.
{
  // three on the home page, the other four on the watchmaking page (22 Dec 2026)
  const want = { 'dist/index.html': 3, 'dist/watchmaking/index.html': 4 }, shown = new Set();
  for (const [route, count] of Object.entries(want)) {
    const scenes = html[route].split('<li class="light-scene">').slice(1).map(s => s.split('</li>')[0]);
    if (scenes.length !== count) fail(`${route}: expected ${count} light scenes, found ${scenes.length}`);
    if ((html[route].match(/\/assets\/studio\/light-\d-wide-1200\.webp"/g) || []).length !== scenes.length) fail(`${route}: a maker photograph stands outside the light scenes`);
    for (const s of scenes) {
      const slug = s.match(/data-watch="([^"]+)"/)?.[1];
      if (!slug || !s.includes(`/assets/royal/v/${slug}-400.webp`)) fail(`${route}: light scene ${slug} must show His Highness with the piece`);
      if (!/class="light-credit"/.test(s)) fail(`${route}: light scene ${slug} must credit the maker`);
      shown.add(slug);
    }
  }
  if (shown.size !== 7) fail('a light scene is repeated between the home and watchmaking pages');
  for (const [route, doc] of Object.entries(html)) if (!want[route] && doc.includes('/assets/studio/')) fail(`${route}: maker photographs belong to the light scenes and the folios only`);
}

const app = read('dist/app.js');
// A folio opens on his photograph; the maker's views come after it, credited, never first.
if (!/thumb\(0, w\.ownPhoto \? royalImage\(w\) : `\/assets\/royal\/v\/\$\{w\.slug\}-400\.webp`, t\('withHim'\)\)/.test(app)) fail('app.js: his photograph must lead the folio views');
for (const token of ['applyLanguage', 'changeLanguage', 'openDetail', 'renderFeatured', 'initScreen', 'initExhibition', 'prefers-reduced-motion', 'royalImage'])
  if (!app.includes(token)) fail(`app.js: missing runtime feature ${token}`);
// Films (owner direction, 29 Sep 2026): «المجموعة بعدسة الإعلام» on the Collection page only.
// Nothing from the video host may load with a page: the static HTML carries no player, no
// iframe and no host name (checked above), and app.js may reach the host only through
// loadFilmApi(), called from playFilm(), which runs on a visitor's click. Privacy-enhanced
// host only; never a native <video>.
if (/<video|<iframe/i.test(app)) fail('app.js: no native video element or literal iframe');
const hosts = [...app.matchAll(/https:\/\/[a-z.-]*youtube[a-z.-]*\.com[^'"`\s]*/gi)].map(m => m[0]);
if (hosts.some(h => !['https://www.youtube.com/iframe_api', 'https://www.youtube-nocookie.com'].includes(h))) fail(`app.js: unexpected video host reference ${hosts.join(', ')}`);
const loadCalls = [...app.matchAll(/(?<!function )loadFilmApi\(\)/g)].length;
const playBody = (app.split('async function playFilm(')[1] || '').split('\nfunction ')[0];
if (hosts.length && (loadCalls !== 1 || !playBody.includes('loadFilmApi()'))) fail('app.js: the film API may load only from playFilm, on a click');
if (!/fig\.querySelector\('\.film-play'\)\?\.addEventListener\('click'/.test(app)) fail('app.js: films must start only from their play control');
for (const [route, doc] of Object.entries(html)) {
  const films = [...doc.matchAll(/<figure class="film" data-film="([\w-]{11})">/g)].map(m => m[1]);
  if (films.length && route !== 'dist/collection/index.html') fail(`${route}: films belong on the Collection page only`);
  if (route === 'dist/collection/index.html' && films.join() !== 'Air31Kly7Ys') fail(`${route}: expected the one owner-kept film, found ${films.join() || 'none'}`);
}
for (const retired of ['vision.js', 'vision.css', 'reading.css', 'watchmaking.js', 'collection-film.mp4'])
  if (existsSync(path.join(root, 'dist', retired))) fail(`dist/${retired} was retired and must not return`);

// Palette: every text colour meets WCAG AAA (7:1) on the surface it is used on.
const css = read('dist/styles.css');
const token = name => (css.match(new RegExp(`--${name}:(#[0-9a-f]{6})`, 'i')) || fail(`styles.css: token --${name} missing`))[1];
const lum = hex => {
  const c = [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16) / 255).map(v => v <= .03928 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4);
  return .2126 * c[0] + .7152 * c[1] + .0722 * c[2];
};
const ratio = (a, b) => { const [x, y] = [lum(token(a)), lum(token(b))].sort((m, n) => n - m); return (x + .05) / (y + .05); };
// The centre label appears only after choosing a Majlis tour on a wide screen.
const ringText = css.match(/\.mj-centre\s*\{[^}]*\bcolor:\s*var\(--([\w-]+)\)/)?.[1];
if (!ringText || ratio(ringText, 'paper') < 7) fail('styles.css: Majlis centre label needs 7:1 contrast on paper');
for (const [fg, bg] of [['ink', 'paper'], ['ink-2', 'paper'], ['bronze', 'paper'], ['ink', 'white'], ['ink-2', 'white'], ['bronze', 'white'], ['ink-2', 'stone'], ['bronze', 'stone'], ['moon', 'night'], ['moon-2', 'night'], ['gold', 'night'], ['moon-2', 'night-2']]) {
  const r = ratio(fg, bg);
  if (r < 7) fail(`styles.css: --${fg} on --${bg} is ${r.toFixed(2)}:1, below WCAG AAA 7:1`);
}
if (!/\.on-night \.body-2\{color:var\(--moon-2\)\}|\.on-night \.body-2\{color:var\(--moon-2\)/.test(css)) fail('styles.css: body copy on dark sections must switch to the light tone');

// The marbled paper behind every light page: its darkest vein, in every mood the hour
// can carry (dawn → sand → pearl), under the grain at its mean, still holds AAA for
// every text colour that sits on paper.
const royal = read('dist/royal.js');
const vec = prefix => { const m = royal.match(new RegExp(`${prefix}vec3\\(([.\\d]+),([.\\d]+),([.\\d]+)\\)`)); if (!m) fail(`royal.js: paper shader colour ${prefix} missing`); return m.slice(1).map(Number); };
const moods = ['dawn=', 'sand=', 'pearl='].map(vec), veinTint = vec('vein=base\\*');
if (!/\.paper\{[^}]*opacity:\.999\}/.test(css)) fail('styles.css: the marbled paper must stay just short of opaque, or a sticky bar tears a black band in it');
// the grain's strength is the alpha of its own image (grey + alpha, rows unfiltered), read here from the pixels
if (!/html::after\{[^}]*grain\.png/.test(css)) fail('styles.css: film grain missing');
const grainPng = readFileSync(path.join(root, 'dist/assets/grain.png')), grainW = grainPng.readUInt32BE(16);
if (grainPng[25] !== 4) fail('grain.png: expected grey with alpha, so the grain can never be shown at full strength');
const idat = grainPng.indexOf('IDAT'), grainRows = inflateSync(grainPng.subarray(idat + 4, idat + 4 + grainPng.readUInt32BE(idat - 4)));
let grainAlpha = 0;
for (let i = 0; i < grainRows.length; i++) { const c = i % (grainW * 2 + 1); if (c === 0 && grainRows[i]) fail('grain.png: rows must be unfiltered'); if (c && c % 2 === 0) grainAlpha = Math.max(grainAlpha, grainRows[i]); }
const grainOpacity = grainAlpha / 255;
if (grainOpacity > .05) fail(`styles.css: film grain at ${grainOpacity} would muddy the paper`);
const lumRGB = c => { const l = c.map(v => v <= .03928 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4); return .2126 * l[0] + .7152 * l[1] + .0722 * l[2]; };
let darkest = null;
for (let m = 0; m <= 2.0001; m += .02) {
  const [a, b, f] = m < 1 ? [moods[0], moods[1], m] : [moods[1], moods[2], m - 1];
  const vein = a.map((v, i) => (v + (b[i] - v) * f) * veinTint[i]).map(v => v * (1 - grainOpacity) + .5 * grainOpacity);
  if (!darkest || lumRGB(vein) < lumRGB(darkest)) darkest = vein;
}
for (const fg of ['ink', 'ink-2', 'bronze']) {
  const r = (lumRGB(darkest) + .05) / (lum(token(fg)) + .05);
  if (r < 7) fail(`royal.js: --${fg} on the paper shader's darkest vein is ${r.toFixed(2)}:1, below WCAG AAA 7:1`);
}
const paperFloor = (lumRGB(darkest) + .05) / (lum(token('bronze')) + .05);

// The motion language: three curves and nothing else, in CSS and in GSAP alike.
// Each CSS curve is the published bezier of its GSAP twin, so both speak one language.
const TWINS = { entry: 'cubic-bezier(.16,1,.3,1)', ambient: 'cubic-bezier(.37,0,.63,1)', hover: 'cubic-bezier(.33,1,.68,1)' };
const curves = [...new Set(css.match(/cubic-bezier\([^)]*\)/g) || [])];
if (curves.length !== 3 || !Object.entries(TWINS).every(([n, c]) => css.includes(`--ease-${n}:${c}`))) fail(`styles.css: the motion language is expo.out, sine.inOut and power2.out as --ease-entry/ambient/hover, found ${curves.join(' ')}`);
for (const decl of css.match(/(?:transition|animation)(?:-timing-function)?:[^;}]*/g) || [])
  if (/(?<![-\w])(?:linear|ease|ease-in|ease-out|ease-in-out)(?![-\w])/.test(decl)) fail(`styles.css: "${decl}" uses a curve outside the three`);
if (!/const EASE = \{ entry: 'expo\.out', ambient: 'sine\.inOut', hover: 'power2\.out' \}/.test(royal)) fail('royal.js: GSAP eases must be the same three curves');
if (/ease:\s*['"]/.test(royal)) fail('royal.js: every GSAP ease goes through EASE');

// Weight: the motion libraries load only from royal.js, and never under reduced motion;
// the whole of the shipped script stays inside the build pack's budget
// (~70 KB gzip added on top of the ~14 KB app.js that preceded it).
for (const [route, doc] of Object.entries(html)) if (doc.includes('/vendor/')) fail(`${route}: vendor scripts load from royal.js, not the page`);
if (!/if \(reduce\) reduced\(\); else motion\(\);/.test(royal)) fail('royal.js: reduced motion must never fetch the motion libraries');
const gz = file => gzipSync(readFileSync(path.join(root, file)), { level: 9 }).length;
const scriptKB = ['dist/vendor/gsap.min.js', 'dist/vendor/lenis.min.js', 'dist/royal.js', 'dist/app.js', 'dist/museum-plus.js'].reduce((s, f) => s + gz(f), 0) / 1024;
if (scriptKB > 84) fail(`scripts weigh ${scriptKB.toFixed(1)} KB gzip, over the 84 KB budget`);
// the archive's filters run on the collection only (28 Dec 2026), so the other five pages never carry them
if (gz('dist/archive.js') / 1024 > 4) fail('archive.js is over its 4 KB gzip budget');

for (const f of ['index', 'his-highness/index', 'exhibition/index', 'vitrine/index', 'watchmaking/index']) if (read(`dist/${f}.html`).includes('/archive.js')) fail(`${f}: archive.js belongs to the collection only`);
if (!read('dist/collection/index.html').includes('<script defer src="/archive.js"></script>')) fail('collection: archive.js is missing; the filters would not work');

// The hour (22 Dec 2026; on the collection page since 24 Dec): there only, small, no sound file, and no sound before a press.
const hour = read('dist/hour.js'), homeDoc = html['dist/index.html'], roomDoc = html['dist/collection/index.html'];
for (const [route, doc] of Object.entries(html)) if (['/hour.js', '/living.js'].some(f => doc.includes(f) !== (route === 'dist/collection/index.html'))) fail(`${route}: hour.js and living.js belong to the collection page only`);
if (gz('dist/hour.js') / 1024 > 7) fail(`hour.js weighs ${(gz('dist/hour.js') / 1024).toFixed(1)} KB gzip, over its 7 KB budget`);
if (/<audio|new Audio\(|\.(?:mp3|ogg|wav|m4a)\b/i.test(hour + roomDoc)) fail('hour.js: the gongs are synthesised; no sound file and no audio element');
if ((hour.match(/[^.\w]ring\(/g) || []).length !== 2 || !/function strike\(\) \{[\s\S]{0,160}quiet = ring\(list\)/.test(hour) || !/awake\(\) && !ringing\) \{ bowed = true; ring\(/.test(hour) || (hour.match(/[^.]\bstrike\(\)/g) || []).length !== 2 || !/button\.addEventListener\('click', \(\) => ringing \? stop\(\) : strike\(\)\)/.test(hour)) fail('hour.js: sound may start only from the visitor\'s own press');
// The gongs themselves (25 Dec 2026) are shared with the minute repeater of /vitrine/. They are silent until called, and the
// repeater is called from one place: the button of its lesson or the slide on the watch, both pressed by a visitor.
{
  const gongs = read('dist/gongs.js'), lessons = read('dist/lessons.js'), vit = read('dist/vitrine.js');
  // since 28 Dec 2026 every page carries the gongs: the farewell strikes the time a guest gave (silent until pressed, like the rest)
  for (const [route, doc] of Object.entries(html)) if (!doc.includes('<script defer src="/gongs.js"></script>')) fail(`${route}: gongs.js is missing; the farewell would read the time in words only`);
  if (gz('dist/gongs.js') / 1024 > 3) fail('gongs.js is over its 3 KB gzip budget');
  if (/<audio|new Audio\(|\.(?:mp3|ogg|wav|m4a)\b|addEventListener|setTimeout/i.test(gongs)) fail('gongs.js: synthesised sound only, and it may not start itself');
  if ((lessons.match(/museumGongs\.ring\(/g) || []).length !== 1 || /museumGongs/.test(vit)) fail('the vitrine: the gongs are struck in one place, on a press');
  // the time machine (27 Dec 2026, owner's request) strikes from one place too: its slide or its button, both a visitor's press
  { const app = read('dist/app.js'); if ((app.match(/museumGongs\.ring\(/g) || []).length !== 1 || !/function tmStrike\(\)/.test(app)) fail('the time machine: the gongs are struck in one place, tmStrike(), on a press'); }
}
// The first page is his alone (owner, 24 Dec 2026): his portrait, his life, and three of his timepieces as the way on.
{
  const inOrder = (doc, keys) => { const at = keys.map(k => doc.indexOf(k)); return at.every((x, i) => x >= 0 && (!i || x > at[i - 1])) ? at : null; };
  const at = inOrder(homeDoc, ['class="hero hero-his"', 'id="life"', 'id="light"']);
  if (!at || (homeDoc.split('<main')[1].match(/<section\b/g) || []).length !== 3) fail('home: three sections only: his portrait, his life, his timepieces');
  // The collection opens on the working watch, and its rooms follow in order.
  if (!inOrder(roomDoc, ['class="living', 'class="reel', 'id="today"', 'id="dialRoom"', 'id="hour"', 'id="collection"', 'id="rest"'])) fail('collection: the working watch opens the page, then its rooms in order');
  const living = read('dist/living.js');
  if (gz('dist/living.js') / 1024 > 3) fail('living.js is over its 3 KB budget');
  if (!/if \(calm \|\| net\.saveData[^\n]*!gl2\(\)\) return;/.test(living) || !/await import\('\/vitrine3d\.js'\)/.test(living)) fail('living.js: the 3D watch loads only where motion, data and WebGL2 allow');
  const hero = homeDoc.slice(at[0], at[1]);
  if ((hero.match(/<img/g) || []).length !== 1 || !hero.includes('/images/sheikh/official/studio-') || /data-watch|assets\/royal/.test(hero)) fail('home: the hero is his official portrait and nothing else');
  if (/data-watch|assets\/(royal|studio)/.test(homeDoc.slice(at[1], at[2]))) fail('home: no watch stands inside his life');
}
// The wall changes with the hour: its text must hold AAA on the wall at noon, at sunset, and under the moonlit lattice.
{
  const hexLum = c => lumRGB([1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16) / 255)), mix = (a, b, f) => '#' + [1, 3, 5].map(i => Math.round(parseInt(a.slice(i, i + 2), 16) * f + parseInt(b.slice(i, i + 2), 16) * (1 - f)).toString(16).padStart(2, '0')).join('');
  const [, wall] = css.match(/\.today\{[^}]*background:(#[0-9a-f]{6});/) || [], [, dusk, share] = css.match(/color-mix\(in srgb,(#[0-9a-f]{6}) calc\(var\(--warm,0\)\*(\d+)%\)/) || [];
  const [, nightWall] = css.match(/data-light=night\] \.today\{background:(#[0-9a-f]{6})/) || [], [, moonlight, alpha] = css.match(/data-light=night\] \.window\{color:(#[0-9a-f]{6});opacity:([.\d]+)\}/) || [];
  if (/\.today\s*\{[^}]*transition:\s*background-color/.test(css)) fail('styles.css: the day and night text and wall must change together');
  if (!wall || !dusk || !nightWall || !moonlight) fail('styles.css: the wall of the day has lost one of its colours');
  const holds = (fg, bg, where) => { const [x, y] = [hexLum(fg), hexLum(bg)].sort((m, n) => n - m), r = (x + .05) / (y + .05); if (r < 7) fail(`styles.css: ${fg} on the wall ${where} is ${r.toFixed(2)}:1, below WCAG AAA 7:1`); };
  holds(token('ink'), wall, 'at noon'); holds(token('ink'), mix(dusk, wall, share / 100), 'at sunset');
  for (const fg of ['moon', 'gold']) holds(token(fg), mix(moonlight, nightWall, Number(alpha)), 'by moonlight');
}

// The 3D anatomy watch: a separate bundle that only the Watchmaking stage may fetch,
// on demand, with WebGL; never named by a page, never part of the page budget above.
for (const [route, doc] of Object.entries(html)) if (doc.includes('watch3d')) fail(`${route}: watch3d.js loads from app.js on demand, not from the page`);
if ((app.match(/import\('\/watch3d\.js'\)/g) || []).length !== 1 || !/WebGL2RenderingContext[\s\S]{0,200}IntersectionObserver[\s\S]{0,400}import\('\/watch3d\.js'\)/.test(app)) fail('app.js: the 3D watch may load only from the anatomy stage, with WebGL, as it nears the screen');
const w3dKB = gz('dist/watch3d.js') / 1024;
// 160 KB until 22 Dec 2026, when the watch took on a moon phase, a chronograph counter and its part names
if (w3dKB > 164) fail(`watch3d.js weighs ${w3dKB.toFixed(1)} KB gzip, over its 164 KB budget`);
const w3dSrc = read('scripts/watch3d.src.js');
for (const part of ['case', 'lugs', 'pushers', 'moon', 'counters', 'bezel', 'crystal', 'dial', 'hands', 'crown', 'calibre', 'escapement', 'balance', 'barrel', 'rotor', 'bridges'])
  if (!new RegExp(`add\\('${part}'`).test(w3dSrc)) fail(`watch3d: the ${part} is not a 3D part`);

const watchmaking = html['dist/watchmaking/index.html'];
for (const tokenText of ['Where time becomes craft.', 'One of not many', 'Chronograph', 'Tourbillon', 'Dual Time &amp; GMT', 'Perpetual Calendar', 'Minute Repeater', 'Split-seconds Chronograph / Rattrapante', 'World Time', 'A turbine is not a tourbillon.'])
  if (!watchmaking.includes(tokenText)) fail(`watchmaking guide: missing ${tokenText}`);
if ((watchmaking.match(/<article>/g) || []).length !== 19) fail('watchmaking guide: expected 19 parts');
// every part explained on the page is a real object on the 3D watch, and carries its name there
for (const [, part] of watchmaking.matchAll(/class="anatomy-card" data-part="(\w+)"/g))
  if (!w3dSrc.includes(`['${part}', `)) fail(`watch3d: no name is written on the ${part}`);

// The keeper's board: never listed, and never able to carry its own key. This repository is public, so nothing secret
// may enter it. Since 28 Dec 2026 (owner's brief) the key is out of sight: no link in any footer, and the way in is a chord
// (Alt+Shift+K, or g then k) or a long press on the footer's monogram, kept in museum-plus.js, which every page loads.
{ const plus = read('dist/museum-plus.js');
  for (const [route, doc] of Object.entries(html)) { if (/class="keeper"|href="\/admin\/"/.test(doc)) fail(`${route}: the keeper's door is back in sight`); if (!doc.includes('<script defer src="/museum-plus.js"></script>')) fail(`${route}: museum-plus.js (the keeper's way in) is missing`); }
  if (!/const ADMIN = '\/admin\/'/.test(plus) || !/e\.altKey && e\.shiftKey && e\.code === 'KeyK'/.test(plus) || !/\.colophon \.monogram/.test(plus)) fail('museum-plus.js: the keeper\'s chord and long press are gone; the owner would be locked out');
  if ((plus.match(/museumGongs\.ring\(/g) || []).length !== 1 || !/function listenStrike\(e\)/.test(plus) || !/addEventListener\('click', listenStrike\)/.test(plus)) fail('museum-plus.js: the home page and the farewell strike from one place, listenStrike(), on a press');
  // the visit as the owner ordered it (28 Dec 2026): the menu follows the arc, and every page but the threshold ends on the farewell and one door forward
  const navOrder = ['/', '/his-highness/', '/exhibition/', '/collection/', '/vitrine/', '/watchmaking/'];
  const navOf = doc => [...(doc.split('id="navigation"')[1] || '').split('</nav>')[0].matchAll(/href="([^"]+)"/g)].map(m => m[1]);
  for (const [route, doc] of Object.entries(html)) {
    if (navOf(doc).join() !== navOrder.join()) fail(`${route}: the menu must follow the visit: ${navOrder.join(' · ')}`);
    const ways = doc.match(/class="way-on" href="([^"]+)"/g) || [];
    if (route === 'dist/index.html') { if (ways.length || /id="farewell"/.test(doc)) fail('home: the threshold keeps its three sections; no farewell there'); continue; }
    if (ways.length !== 1 || !/id="stayChime"/.test(doc) || !/id="gift"/.test(doc)) fail(`${route}: ends on the farewell, with one door forward, the time struck and the invitation`);
  }
  if (!/sessionStorage\.getItem\('ammar-arrived'\)/.test(plus) || /fetch\(|sendBeacon|XMLHttpRequest/.test(plus)) fail('museum-plus.js: the visit is counted on the device and sent nowhere');
  // every script a page loads from the root must be one the GitHub Pages snapshot knows how to re-root, or it 404s on the live site
  { const snap = read('scripts/pages-snapshot.py'), names = (snap.match(/names = r"\(([^)]*)\)"/) || [])[1] || '';
    for (const [route, doc] of Object.entries(html)) for (const [, src] of doc.matchAll(/<script[^>]*src="\/([^"]+)"/g)) if (!names.split('|').some(n => new RegExp(`^${n}$`).test(src))) fail(`${route}: /${src} is not re-rooted by scripts/pages-snapshot.py; it would 404 on the live site`); }
  if (gz('dist/majlis.js') > 5120) fail(`majlis.js: ${(gz('dist/majlis.js') / 1024).toFixed(1)} KB gzip, over its 5 KB budget`);
  for (const [route, doc] of Object.entries(html)) if (doc.includes('src="/majlis.js"') !== (route === 'dist/collection/index.html')) fail(`${route}: majlis.js belongs to the collection only`);
  if (!/state\.list = list\.slice\(\); openDetail/.test(read('dist/majlis.js')) || /for=|guestName/.test(read('dist/majlis.js'))) fail('majlis.js: the tour walks the folio in order, and a Story picture never carries a guest name');
  const guide = read('dist/guide.js');
  if (gz('dist/guide.js') > 2560) fail(`guide.js: ${(gz('dist/guide.js') / 1024).toFixed(1)} KB gzip, over its 2.5 KB budget`);
  if (!/voiceschanged/.test(guide) || !/#hallGuide span/.test(guide)) fail('guide.js: a voice that arrives late must be used, and a device without one must say so on the button in the hall');
  if (!/dataset\.reading/.test(read('scripts/hall/hall3d.src.js')) || !/dataset\.reading/.test(read('dist/app.js'))) fail('the tour must wait while the spoken guide is reading');
  for (const [route, doc] of Object.entries(html)) if (doc.includes('src="/guide.js"') !== (route === 'dist/exhibition/index.html')) fail(`${route}: guide.js belongs to the exhibition only`);
  if ((guide.match(/\.speak\(/g) || []).length !== 1 || !/function utter\(text\) \{\n\s+const synth = window\.speechSynthesis; if \(!G\.on/.test(guide)) fail('guide.js: the audio guide speaks from one place, utter(), and only once a guest has turned it on');
}
const board = read('dist/admin/index.html'), boardJs = read('dist/admin/admin.js');
if (!/name="robots" content="noindex/.test(board)) fail('admin: must stay out of search engines');
if (!/script-src 'self'; /.test(board) || !/connect-src 'self' https:\/\/api\.github\.com;/.test(board)) fail('admin: may run only its own script and speak only to GitHub');
if (/admin/.test(read('dist/robots.txt') + read('dist/sitemap.xml'))) fail('admin: must not be advertised in robots.txt or the sitemap');
if (!/ROUNDS = 600000/.test(boardJs) || !/AES-GCM/.test(boardJs)) fail('admin: the key must stay sealed with the password');
if (read('dist/owner/edits.json').trim() !== '{"v":1}') fail('owner/edits.json: the keeper\'s edits live only on the published branch; here the file stays empty');
for (const file of ['dist/admin/admin.js', 'dist/admin/index.html', 'dist/app.js', 'dist/owner/edits.json', '../CLAUDE.md', '../docs/PROJECT_STATE.md'])
  if (existsSync(path.join(root, file)) && /github_pat_\w{8}|gh[pousr]_\w{20}/.test(read(file))) fail(`${file}: carries a GitHub key`);
if ((watchmaking.match(/<article id="complication-/g) || []).length !== 9) fail('watchmaking guide: expected 9 complications');

for (const required of ['dist/robots.txt', 'dist/sitemap.xml', 'dist/site.webmanifest', 'dist/favicon.svg'])
  if (!existsSync(path.join(root, required))) fail(`${required} missing`);
const sitemap = read('dist/sitemap.xml');
for (const route of ['/collection/', '/exhibition/', '/watchmaking/', '/his-highness/'])
  if (!sitemap.includes(route)) fail(`sitemap missing ${route}`);

const data = JSON.parse(read('dist/watches.json'));
if (!Array.isArray(data.watches) || data.watches.length !== 59) fail('watches.json: expected exactly 59 records');
const ids = new Set();
const isWebp = file => { const b = readFileSync(file); return b.length > 1000 && b.subarray(0, 4).toString('latin1') === 'RIFF' && b.subarray(8, 12).toString('latin1') === 'WEBP' && b.readUInt32LE(4) + 8 === b.length; };
for (const watch of data.watches) {
  if (ids.has(watch.id)) fail(`watches.json: duplicate id ${watch.id}`);
  ids.add(watch.id);
  for (const field of ['nameAr', 'nameEn', 'editorialAr', 'editorialEn'])
    if (!watch[field] || !String(watch[field]).trim()) fail(`watches.json: ${watch.id} missing ${field}`);
  if (!watch.royalImage?.startsWith('/assets/royal/')) fail(`watches.json: ${watch.slug} has no royal image — every timepiece is shown with His Highness`);
  if (!['photograph', 'portrait'].includes(watch.royalPairing)) fail(`watches.json: ${watch.slug} must declare how His Highness appears (photograph | portrait)`);
  const asset = path.join(root, 'dist', watch.royalImage.slice(1));
  if (!existsSync(asset) || !isWebp(asset)) fail(`watches.json: royal image for ${watch.slug} is missing or not a complete WebP`);
  // the runtime falls back to displayImage; a ledger path that 404s must never ship
  if (watch.displayImage && !existsSync(path.join(root, 'dist', watch.displayImage.slice(1)))) fail(`watches.json: displayImage for ${watch.slug} does not exist (${watch.displayImage})`);
}
// Provenance: every record states how His Highness appears and what the image rests on.
const TYPES = new Set(['owner_archive', 'manufacturer', 'auction', 'sighting_report', 'editorial_reference']);
const STATUSES = new Set(['url-cited', 'url-checked', 'cited-no-url', 'pending-owner', 'owner-confirmed']);
const pending = { 'pending-owner': 0, 'owner-confirmed': 0, 'cited-no-url': 0, 'url-cited': 0, 'url-checked': 0 };
for (const watch of data.watches) {
  const expected = watch.royalPairing === 'portrait' ? 'portrait_pair' : 'wrist';
  if (watch.imageClass !== expected) fail(`watches.json: ${watch.slug} imageClass must be ${expected}`);
  if (watch.wornClaim !== (expected === 'wrist')) fail(`watches.json: ${watch.slug} wornClaim contradicts its image class — a portrait pairing never claims wear`);
  if (!Array.isArray(watch.provenance) || !watch.provenance.length) fail(`watches.json: ${watch.slug} has no provenance trail`);
  if (!watch.provenance.some(p => p.type === 'owner_archive')) fail(`watches.json: ${watch.slug} does not say where its image of His Highness comes from`);
  for (const p of watch.provenance) {
    if (!TYPES.has(p.type) || !STATUSES.has(p.status) || !p.source || !p.permission) fail(`watches.json: ${watch.slug} malformed provenance entry`);
    if (['url-cited','url-checked'].includes(p.status) && !/^https:\/\//.test(p.url || '')) fail(`watches.json: ${watch.slug} url-cited entry without an https URL`);
    pending[p.status]++;
  }
}

// Content integrity: this is His Highness's collection alone. A watch seen only on another
// member of the family, or a photograph of someone else, stays out — even when a spotter's
// caption says otherwise. Each rule records the evidence that excluded it.
const NOT_HIS = [
  [/RM\s?-?67-01\b|rm-67-01/i, 'RM 67-01: the posts show H.H. Sheikh Humaid bin Rashid Al Nuaimi, Ruler of Ajman'],
  [/RM\s?-?27-03\b|rm-27-03/i, 'RM 27-03: the posts (Time Keeper KW, 3 Oct 2026) name Sheikh Rashid bin Humaid bin Rashid Al Nuaimi'],
  [/راشد بن حميد بن راشد|Rashid bin Humaid bin Rashid/i, 'Sheikh Rashid bin Humaid bin Rashid Al Nuaimi is not the subject of this collection'],
  [/\bTudor\b|تيودور|79360/i, 'Tudor Black Bay: the post names Sheikh Ammar but shows a different man'],
  [/Time Keeper/i, 'a publisher mark; never shown']
];
const corpus = [...Object.entries(html), ['dist/watches.json', read('dist/watches.json')], ['dist/app.js', app]];
for (const [re, why] of NOT_HIS) for (const [file, text] of corpus) if (re.test(text)) fail(`${file}: excluded from His Highness's collection — ${why}`);
// the three photographs refused on 3 Oct 2026 (another family member); by content hash, so
// a renamed copy is caught too
const REFUSED = new Set(['502d60abae2595332b1d38083471bcc8b91d89d18ed8af63a31cd7a7cf33f04f', '386316e09175896d3690aad1513fd968a3faef8047082d434e37a19bd7e39c57', '434713e4cb5c733ce95142f9a5655fdc3aa4912e04c726296bfb0c338b93a8ef']);
const walk = dir => readdirSync(dir, { withFileTypes: true }).flatMap(e => e.isDirectory() ? walk(path.join(dir, e.name)) : [path.join(dir, e.name)]);
for (const file of [...walk(path.join(root, 'dist')), ...(existsSync(path.join(root, 'source-media')) ? walk(path.join(root, 'source-media')) : [])])
  if (/\.(jpe?g|png|webp|avif)$/i.test(file) && REFUSED.has(createHash('sha256').update(readFileSync(file)).digest('hex'))) fail(`${path.relative(root, file)}: a refused photograph (not His Highness)`);
// a wear claim needs a photograph of him; a portrait pairing never claims wear
for (const w of data.watches) if (w.wornClaim && !w.provenance.some(p => p.type === 'owner_archive' && p.subject === 'photograph')) fail(`watches.json: ${w.slug} claims wear without a photograph of His Highness`);

// The share card: every page must declare the same 1200×630 landscape image, and the file
// must really be that shape. A portrait unfurls as a narrow strip or a thumbnail.
const { SITE } = await import('./site.mjs');
for (const file of ['dist/sitemap.xml', 'dist/robots.txt', ...routes])
  if (/railway\.app/.test(read(file))) fail(`${file}: still names a Railway address; the public address is ${SITE}`);
const jpegSize = (file) => {
  const b = readFileSync(file);
  for (let i = 2; i < b.length - 9;) {
    if (b[i] !== 0xff) { i++; continue; }
    const m = b[i + 1];
    if (m >= 0xc0 && m <= 0xcf && ![0xc4, 0xc8, 0xcc].includes(m)) return { h: b.readUInt16BE(i + 5), w: b.readUInt16BE(i + 7) };
    i += 2 + b.readUInt16BE(i + 2);
  }
  fail('og-cover.jpg: not a readable JPEG');
};
const cover = path.join(root, 'dist/og-cover.jpg');
if (!existsSync(cover)) fail('dist/og-cover.jpg missing — run scripts/build-og-cover.mjs');
const coverSize = jpegSize(cover);
if (coverSize.w !== 1200 || coverSize.h !== 630) fail(`og-cover.jpg is ${coverSize.w}×${coverSize.h}; social cards want 1200×630`);
for (const [route, doc] of Object.entries(html)) {
  for (const tag of ['og:image" content="' + SITE + '/og-cover.jpg', 'og:image:width" content="1200', 'og:image:height" content="630', 'twitter:card" content="summary_large_image'])
    if (!doc.includes(tag)) fail(`${route}: share card tag missing or wrong (${tag.split('"')[0]})`);
  if (/og:image" content="[^"]*\/(images|assets)\//.test(doc)) fail(`${route}: og:image points at a page photograph, not the 1200×630 card`);
}

// Nothing is published that no page asks for. dist/ is served whole, so an image left in it
// is public whether or not the site links to it — that is how a truncated frame and four
// stray source photographs came to be served for months. Keep unused originals in
// source-media/, which the Dockerfile does not copy.
const served = walk(path.join(root, 'dist'));
const referenced = new Set();
for (const file of served) {
  if (!/\.(html|js|css|json|xml|webmanifest|svg)$/i.test(file)) continue;
  for (const [ref] of readFileSync(file, 'utf8').matchAll(/[\w./-]+\.(?:webp|jpe?g|png|mp4)/gi)) referenced.add(path.basename(ref));
}
for (const w of data.watches || data) for (const v of w.studio?.views || []) {
  if (w.studio.maker !== w.brand || !/^https:\/\//.test(w.studio.source) || !v.ar || !v.en) fail(`${w.slug}: maker views need the maker, its page and both languages`);
  for (const f of ['160.webp', '800.webp', '800.avif', '1600.webp', '1600.avif']) {
    if (!existsSync(path.join(root, 'dist/assets/studio', `${w.slug}-${v.key}-${f}`))) fail(`${w.slug}: studio view ${v.key}-${f} missing`);
    referenced.add(`${w.slug}-${v.key}-${f}`);
  }
}
const orphans = served.filter(f => /\.(webp|jpe?g|png|mp4)$/i.test(f) && !referenced.has(path.basename(f)))
  .map(f => path.relative(path.join(root, 'dist'), f));
if (orphans.length) fail(`dist/ serves ${orphans.length} image(s) no page references — move them to source-media/: ${orphans.join(', ')}`);

// In Your Hands: only pieces His Highness has been photographed wearing, each with that photograph.
const vitrineIds = [...read('scripts/vitrine3d.src.js').matchAll(/\{ id: (\d+), key: '([\w-]+)'/g)].map(m => [+m[1], m[2]]);
if (!vitrineIds.length) fail('vitrine3d.src.js: no pieces declared');
for (const [id, key] of vitrineIds) {
  const w = data.watches.find(x => x.id === id);
  if (!w || w.wornClaim !== true || !w.royalImage) fail(`vitrine: piece ${id} is not a photographed-wearing record`);
  if (!existsSync(path.join(root, 'dist/assets/vitrine', key + '.webp'))) fail(`vitrine: thumbnail for ${key} missing`);
}
// The room's own weight: the engine and seven watches load only on /vitrine/ or when a visitor asks for 3D.
// 244 KB became 260 on 25 Dec 2026, for the long exposure and the seventh watch; the horse's relief is fetched only with that watch.
if (gz('dist/vitrine3d.js') / 1024 > 260) fail(`vitrine3d.js weighs ${(gz('dist/vitrine3d.js') / 1024).toFixed(0)} KB gzip, over its 260 KB budget`);
{ const dir = path.join(root, 'dist/assets/models'), sum = readdirSync(dir).reduce((s, f) => s + statSync(path.join(dir, f)).size, 0); if (sum > 430e3) fail(`the reliefs weigh ${(sum / 1e3).toFixed(0)} KB, over 430 KB`); }
for (const [f, kb] of [['dist/lessons.js', 10], ['dist/vitrine.js', 9]]) if (gz(f) / 1024 > kb) fail(`${f} is over its ${kb} KB gzip budget`); // seven lessons, both languages
if (statSync(path.join(root, 'dist/assets/vitrine/film.mp4')).size > 5.5e6) fail('vitrine: the film is over 5.5 MB');
if (!read('dist/vitrine.js').includes('wornClaim === true')) fail('vitrine.js: must filter to worn pieces');
// The detail sheet may open the same study model on request: one on-demand import, with WebGL,
// and only for the pieces the viewer actually has.
if ((app.match(/import\('\/vitrine3d\.js'\)/g) || []).length !== 1) fail('app.js: the detail sheet fetches the 3D engine in exactly one place, on request');
const sheetIds = ((app.match(/MODEL_IDS = new Set\(\[([\d,\s]+)\]\)/) || [])[1] || '').split(',').map(x => +x.trim()).filter(Boolean).sort((a, b) => a - b);
if (sheetIds.join() !== vitrineIds.map(([id]) => id).sort((a, b) => a - b).join()) fail(`app.js: MODEL_IDS (${sheetIds}) must match the viewer's pieces (${vitrineIds.map(([id]) => id)})`);
if (!/has3d = MODEL_IDS\.has\(w\.id\) && !!window\.WebGL2RenderingContext/.test(app)) fail('app.js: the 3D button needs WebGL and a model');
// The page's smooth-scroll library takes the wheel unless a stage opts out: without the attribute the
// mouse wheel zooms the watch and scrolls the page at once (found 21 Dec 2026).
for (const [route, id] of [['dist/watchmaking/index.html', 'watchStage'], ['dist/vitrine/index.html', 'vStage']]) {
  if (!new RegExp(`id="${id}"[^>]*data-lenis-prevent`).test(read(route))) fail(`${route}: #${id} must carry data-lenis-prevent so the wheel zooms the watch instead of scrolling the page`);
}
// The hall (24 Dec 2026): nothing of it loads before a guest presses «تفضّلوا»; it hangs the ledger's own photographs,
// his portrait has a wall of its own, and the caption is always outside his picture (checked in the browser).
{
  const hall = read('dist/hall.js'), room = read('scripts/hall/hall3d.src.js'), page = read('dist/exhibition/index.html'), dir = path.join(root, 'dist/assets/hall');
  if (/^import /m.test(hall) || (hall.match(/import\('\/hall3d\.js'\)/g) || []).length !== 1 || page.includes('hall3d.js')) fail('hall.js: the hall is fetched in one place, when a guest enters');
  if (!hall.includes('items: state.all') || !room.includes('w.royalImage')) fail('the hall must hang the whole ledger, each piece by its photograph of His Highness');
  if (gz('dist/hall.js') / 1024 > 5) fail('hall.js is over its 5 KB gzip budget');
  if (gz('dist/hall3d.js') / 1024 > 12) fail('hall3d.js is over its 12 KB gzip budget');
  const files = readdirSync(dir), weigh = f => statSync(path.join(dir, f)).size;
  for (const [tag, limit] of [['-3k', 5.2e6], ['-2k', 3.2e6]]) { const sum = files.filter(f => !/-[23]k\.webp$/.test(f) || f.includes(tag)).reduce((s, f) => s + weigh(f), 0); if (sum > limit) fail(`the hall weighs ${(sum / 1e6).toFixed(1)} MB (${tag}), over ${limit / 1e6} MB`); }
  // the sky under the dome is measured, never decorated: scripts/hall/sky.py turns the star catalogue to Ajman at first light on 31 March 1969
  const sky = readFileSync(path.join(dir, 'sky.bin')), stars = sky.readUInt16LE(0), lines = sky.readUInt16LE(2);
  if (stars < 800 || lines !== 12 || sky.length !== 4 + stars * 6 + lines * 8) fail('sky.bin is not the sky that scripts/hall/sky.py writes');
  if (!/فجر ٣١ مارس ١٩٦٩/.test(hall) || !/1969\/3\/31/.test(read('scripts/hall/sky.py'))) fail('the sky in the dome and the date written under it must be the same morning');
  for (const id of ['hallRoom', 'hallStage']) if (!new RegExp(`id="${id}"[^>]*data-lenis-prevent`).test(page)) fail(`#${id} must carry data-lenis-prevent`);
}
if (!/id="sheet3dWrap"[^>]*data-lenis-prevent/.test(app)) fail('app.js: #sheet3dWrap must carry data-lenis-prevent');

// The technical record is thin on most folios: the power reserve and the list of
// complications are missing where no primary source has been read for that calibre.
// They are not filled from secondary sources, which disagree — the Rolex 4130 is
// quoted at both 70 and 72 hours. This is a ratchet, so the debt can only shrink:
// lower SPEC_GAPS as records are completed against a maker's own documentation. It rose once,
// from 10 to 17, on 22 Dec 2026 when fifteen pieces joined: seven have no maker's figure we could read;
// and to 18 on 26 Dec 2026, when the Centregraph of 1937 joined without one.
const SPEC_GAPS = 14;
const specGaps = data.watches.filter(w => !w.powerReserveEn || !w.complicationsEn);
if (specGaps.length > SPEC_GAPS)
  fail(`technical record: ${specGaps.length} folios lack a power reserve or complications (was ${SPEC_GAPS}) — ${specGaps.slice(0, 3).map(w => w.slug).join(', ')}…`);
if (specGaps.length < SPEC_GAPS)
  fail(`technical record: ${specGaps.length} folios now complete — lower SPEC_GAPS in verify-museum.mjs to ${specGaps.length}`);
// «عين المقتني» (owner's Majlis-59 copy, 29 Dec 2026): only DRAFT lines are published; HOLD means no public use
{ const m = JSON.parse(read('source-media/majlis-59.json')), by = new Map(data.watches.map(w => [w.id, w]));
  verifyEyePolicy(m,data);
  for (const x of m.pieces) { const w = by.get(x.id);
    if (!w || (w.referenceNumber || '') !== x.ref) fail(`majlis-59: line ${x.n} names ${x.id} ${x.ref}, which the ledger does not hold`);
    if (x.status === 'HOLD' && (w.eyeAr || w.eyeEn || x.ar || x.en)) fail(`majlis-59: ${w.slug} is HOLD: its line is not public, here or on the folio`);
    if (x.status === 'DRAFT' && (w.eyeAr !== x.ar || w.eyeEn !== x.en)) fail(`majlis-59: ${w.slug} must carry its DRAFT line exactly (run scripts/build-eye.mjs)`); }
  if (!read('dist/app.js').includes("local(w, 'eye')")) fail('folio: «عين المقتني» must be shown on the folio'); }
// the illustrated tour holds every piece of the ledger, and the vitrine's photographs its seven models (Royal brief, 28 Dec 2026)
{ const ex = read('dist/exhibition/index.html'), ill = (ex.split('id="illustrated"')[1] || '').split('</section>')[0], slugs = [...ill.matchAll(/data-watch="([^"]+)"/g)].map(m => m[1]);
  if (!ex.includes('id="illustratedTour"') || slugs.length !== data.watches.length || new Set(slugs).size !== slugs.length || data.watches.some(w => !slugs.includes(w.slug))) fail(`exhibition: the illustrated tour must hold all ${data.watches.length} pieces, once each (found ${slugs.length})`);
  const ids = [...read('scripts/vitrine3d.src.js').split('export const PIECES')[1].split('];')[0].matchAll(/\{ id: (\d+)/g)].map(m => +m[1]);
  const vp = [...(read('dist/vitrine/index.html').split('id="vPhotos"')[1] || '').split('</section>')[0].matchAll(/data-watch="([^"]+)"/g)].map(m => m[1]);
  if (ids.length !== 7 || vp.length !== 7 || ids.some(id => !vp.includes(data.watches.find(w => w.id === id)?.slug))) fail('vitrine: its seven models must each have their photograph of him on the page');
  const vj = read('dist/vitrine.js'); if (/^import[^\n]*vitrine3d/m.test(vj) || !/await import\('\/vitrine3d\.js'\)/.test(vj)) fail('vitrine.js: the 3D engine must load inside a guard, never as a static import that can blank the page');
  const hj = read('dist/hall.js'); if (!/const g = \+\+gen/.test(hj) || !/function leave\(\) \{ gen\+\+/.test(hj)) fail('hall.js: a hall left while loading must never be built behind the guest (generation guard)'); }
// Every English value must carry its Arabic twin; a half-translated row is worse than none.
for (const w of data.watches)
  for (const k of ['powerReserve', 'complications', 'caseSize', 'material', 'movement'])
    if (!!w[k + 'En'] !== !!w[k + 'Ar']) fail(`${w.slug}: ${k} is present in one language only`);
// Owner's directive, 21 Dec 2026: one photograph per piece, and only the piece on his wrist.
const sources = new Map();
for (const w of data.watches) {
  if (w.royalPairing !== 'photograph') fail(`${w.slug}: every piece must be shown in a photograph of His Highness wearing it`);
  const src = (w.provenance || []).map(p => p.source).join('|');
  if (sources.has(src)) fail(`${w.slug}: shares its photograph with ${sources.get(src)}`);
  sources.set(src, w.slug);
}

const royalFiles = readdirSync(path.join(root, 'dist/assets/royal')).filter(f => f.endsWith('.webp')); // responsive variants live in v/
if (royalFiles.length !== 59) fail(`assets/royal: expected 59 images, found ${royalFiles.length}`);
if (statSync(path.join(root, 'dist/images/sheikh/sheikh-portrait-1.webp')).size < 10000) fail('hero portrait missing');

console.log(`Museum verification passed: ${routes.length} routes, ${data.watches.length} records, each shown with His Highness (${data.watches.filter(w => w.royalPairing === 'photograph').length} photographs, ${data.watches.filter(w => w.royalPairing === 'portrait').length} portrait pairings).`);
console.log(`Motion: three curves; paper shader floor ${paperFloor.toFixed(2)}:1 for bronze; scripts ${scriptKB.toFixed(1)} KB gzip; 3D watch ${w3dKB.toFixed(1)} KB gzip, on demand.`);
console.log(`Provenance: ${pending['owner-confirmed']} confirmed by the owner, ${pending['pending-owner']} awaiting the owner, ${pending['cited-no-url']} citations without links, ${pending['url-cited']} links not re-checked, ${pending['url-checked']} source links checked; ${data.watches.filter(w => w.identityReview).length} identity reviews.`);
// The collection's largest paint is the still picture of the working watch: it must be asked for first.
if (!/<img[^>]*living\.webp[^>]*fetchpriority="high"/.test(html['dist/collection/index.html'])) fail('collection: the still picture of the working watch must load first');
