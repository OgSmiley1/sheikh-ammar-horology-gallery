// Generates the five public pages from one template so the masthead, menu,
// colophon and detail sheet can never drift apart.  Run: node scripts/build-pages.mjs
// Copy is bilingual inline: Arabic is authored as the default text, English lives in
// data-en, and app.js swaps them. Keep the two registers equivalent, not literal.
import { writeFileSync, mkdirSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import { SITE, ROUTES } from './site.mjs';
import { readFileSync } from 'node:fs';

const dist = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../dist');

const esc = s => String(s).replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');
// bilingual text node: <tag data-ar data-en>Arabic</tag>
const b = (tag, ar, en, attrs = '') => {
  const html = /<[a-z]/.test(ar + en) ? ' data-html' : '';
  return `<${tag}${attrs ? ' ' + attrs : ''} data-ar="${esc(ar)}" data-en="${esc(en)}"${html}>${ar}</${tag}>`;
};
const arrow = '<span class="arrow" aria-hidden="true">→</span>';
// describes the share card itself, not the page: what a reader hears when it cannot be shown
const ogAlt = 'سمو الشيخ عمّار بن حميد النعيمي، ولي عهد عجمان — مجموعة الساعات';

// in the order of the visit (owner, 28 Dec 2026): him, the hall, the whole collection, a watch in the hand, the art behind it
const NAV = [
  ['/', 'الرئيسية', 'Home'],
  ['/his-highness/', 'سمو الشيخ', 'His Highness'],
  ['/exhibition/', 'المعرض', 'The Exhibition'],
  ['/collection/', 'المجموعة', 'The Collection'],
  ['/vitrine/', 'بين يديك', 'In Your Hands'],
  ['/watchmaking/', 'الساعات الراقية', 'Watchmaking']
];
// ————— the farewell: how every page but the first ends —————
// One door forward, in the order of the visit; the time the guest gave, drawn on a dial and struck on the gongs at a press;
// and a private invitation they may make for someone else. The home page is the threshold and keeps its three sections.
const NEXT = {
  biography: ['/exhibition/', 'المعرض', 'The Exhibition', 'بابٌ يُفتح لكم، وقبّةٌ تحمل سماء عجمان كما كانت فجرَ يوم مولده.', 'A door opens, under a dome that carries the sky over Ajman as it stood at dawn on the day he was born.'],
  exhibition: ['/collection/', 'المجموعة', 'The Collection', 'الساعات الموثّقة في هذا المعرض، كلٌّ منها في صورةٍ لسموّه.', 'The documented timepieces in this gallery, each shown in a photograph of His Highness.'],
  collection: ['/vitrine/', 'بين يديك', 'In Your Hands', 'خذوا ساعةً بين أيديكم: أديروها، وافتحوها، وأنصتوا لمكرّر دقائقها.', 'Hold a watch: turn it, open it, and hear its minute repeater strike.'],
  vitrine: ['/watchmaking/', 'الساعات الراقية', 'Watchmaking', 'تسعة عشر جزءاً في ساعةٍ واحدة، وكلماتٌ عبرت إلى أوروبا من العربية.', 'Nineteen parts in a single watch, and the watch words that reached Europe through Arabic.'],
  // the craft ends where its own last words send the guest: back to his timepieces, seen with new eyes
  watchmaking: ['/collection/', 'المجموعة', 'The Collection', 'صرتم تعرفون ما وراء الزجاج: عودوا إلى ساعات سموّه، وسترون فيها ما لم تروه أول مرّة.', 'Now you know what lies behind the glass: return to his timepieces, and see what you missed the first time.']
};
const ticks = Array.from({ length: 60 }, (_, i) => { const a = i * Math.PI / 30, r1 = i % 5 ? 43 : 40; return `<line x1="${(50 + r1 * Math.sin(a)).toFixed(2)}" y1="${(50 - r1 * Math.cos(a)).toFixed(2)}" x2="${(50 + 46 * Math.sin(a)).toFixed(2)}" y2="${(50 - 46 * Math.cos(a)).toFixed(2)}"/>`; }).join('');
const farewellParts = page => {
  const [href, ar, en, wAr, wEn] = NEXT[page];
  return `<div class="stay" aria-hidden="true"><svg class="stay-dial" viewBox="0 0 100 100" focusable="false"><g class="stay-ticks">${ticks}</g><circle class="stay-ring" cx="50" cy="50" r="34" pathLength="60"/><circle class="stay-arc" id="stayArc" cx="50" cy="50" r="34" pathLength="60"/><line class="stay-hand" id="stayHand" x1="50" y1="50" x2="50" y2="20"/><circle class="stay-pin" cx="50" cy="50" r="2.2"/></svg></div>
<p class="stay-listen"><button type="button" class="light-chime stay-chime" id="stayChime" aria-pressed="false"><span class="light-chime-dot" aria-hidden="true"></span>${b('span', 'أنصتوا لوقتكم معنا', 'Hear the time you gave')}</button></p>
<p class="stay-say" id="staySay" role="status" aria-live="polite"></p>
<a class="way-on" href="${href}">${b('span', 'الطريق التالي', 'The way on', 'class="way-label"')}${b('span', ar, en, 'class="way-name"')}${b('span', wAr, wEn, 'class="way-words"')}${arrow}</a>
<form class="gift" id="gift" autocomplete="off">
${b('p', 'أهدوا هذه الزيارة', 'Give this visit', 'class="gift-title"')}
${b('p', 'اكتبوا اسم من تدعونه، فيُفتح له المتحف باسمه. يظهر الاسم في الرابط لكلّ من يفتحه: إنّها دعوةٌ شخصية منكم، لا دخولٌ خاصّ ولا حمايةٌ لشيء.', 'Write the name of the one you invite, and the museum will open for them by name. The name shows in the link to anyone who opens it: a personal invitation from you, not private or protected access.', 'class="gift-note"')}
<div class="gift-row"><label class="sr-only" for="giftName" data-ar="اسم الضيف" data-en="Your guest’s name">اسم الضيف</label><input id="giftName" name="giftName" maxlength="60" required placeholder="اسم الضيف" data-placeholder-ar="اسم الضيف" data-placeholder-en="Your guest’s name"><button type="submit" class="button">${b('span', 'أعدّوا الدعوة', 'Prepare the invitation')}</button></div>
<p class="gift-out" id="giftOut" role="status" aria-live="polite"></p>
<p class="gift-guest" id="giftGuest" hidden></p>
</form>`;
};
const farewell = page => `<aside class="rest farewell on-night" id="farewell" aria-labelledby="farewellTitle">
<div class="rest-in">
<span class="rest-sky" aria-hidden="true"><i></i></span>
${b('h2', 'شكراً على وقتكم.', 'Thank you for your time.', 'id="farewellTitle"')}
<p class="rest-line" id="stayLine" data-ar="الوقت أثمن ما يُهدى." data-en="It is the rarest thing one can give.">الوقت أثمن ما يُهدى.</p>
${farewellParts(page)}
<a class="link rest-top" href="#main">${b('span', 'عودةٌ إلى البداية', 'Return to the beginning')}</a>
</div>
</aside>`;
const arabicDigits = n => String(n).replace(/[0-9]/g, d => '٠١٢٣٤٥٦٧٨٩'[d]);

// ————— motion graphics —————
// A guilloché rosette in the site's gold: drawn, not photographed, so it carries no
// image-rights or portrait risk. It turns very slowly behind night sections; it is
// aria-hidden and frozen under prefers-reduced-motion.
const rosette = (cls = '') => {
  const rings = [];
  for (let i = 0; i < 48; i++) rings.push(`<ellipse cx="200" cy="200" rx="188" ry="74" transform="rotate(${(i * 3.75).toFixed(2)} 200 200)"/>`);
  for (let i = 0; i < 24; i++) rings.push(`<circle cx="${(200 + 60 * Math.cos(i * Math.PI / 12)).toFixed(2)}" cy="${(200 + 60 * Math.sin(i * Math.PI / 12)).toFixed(2)}" r="60"/>`);
  return `<svg class="rosette${cls ? ' ' + cls : ''}" viewBox="0 0 400 400" aria-hidden="true" focusable="false"><g fill="none" stroke="currentColor" stroke-width=".6">${rings.join('')}<circle cx="200" cy="200" r="196"/><circle cx="200" cy="200" r="122"/></g></svg>`;
};
// The procession: every royal photograph in two counter-moving rows. Filled by app.js.
const procession = `<section class="procession night" id="procession" aria-labelledby="processionTitle">
${rosette('rosette-left')}
<div class="inner center">
${b('p', 'الموكب', 'The Procession', 'class="label"')}
${b('h2', 'المجموعة كلّها، على معصمه.', 'The whole collection, on his wrist.', 'class="title" id="processionTitle"')}
${b('p', 'إبداعات الدور كما ارتداها سموّه. المس أيّ صورةٍ لتكتشفها عن قُرب.', 'The pieces pass before you as His Highness wore them. Touch any photograph to read its story.', 'class="body-2" style="margin-inline:auto"')}
</div>
<div class="proc-rows" dir="ltr"><div class="proc-row" id="procRowA"></div><div class="proc-row rev" id="procRowB"></div></div>
<p class="center proc-foot"><button type="button" class="proc-pause" id="procPause" aria-pressed="false">${b('span', 'إيقاف الموكب', 'Pause the procession')}</button></p>
</section>`;

function shell({ page, route, titleAr, titleEn, descAr, main, sheet = true }) {
  const nav = NAV.map(([href, ar, en], i) =>
    `<a href="${href}"${href === route ? ' aria-current="page"' : ''}>${b('span', arabicDigits(String(i + 1).padStart(2, '0')), String(i + 1).padStart(2, '0'), 'aria-hidden="true"')}${b('b', ar, en)}</a>`
  ).join('');
  const foot = NAV.map(([href, ar, en]) => b('a', ar, en, `href="${href}"`)).join('');
  return `<!doctype html>
<html lang="ar" dir="rtl">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<meta name="theme-color" content="#f6f3ee">
<meta name="description" content="${esc(descAr)}">
<title data-ar="${esc(titleAr)}" data-en="${esc(titleEn)}">${titleAr}</title>
<link rel="canonical" href="${SITE}${route}">
<link rel="icon" type="image/svg+xml" href="/favicon.svg">
<link rel="manifest" href="/site.webmanifest">
<meta property="og:type" content="website">
<meta property="og:url" content="${SITE}${route}">
<meta property="og:site_name" content="الشيخ عمّار بن حميد النعيمي">
<meta property="og:locale" content="ar_AE">
<meta property="og:locale:alternate" content="en_AE">
<meta property="og:title" content="${esc(titleAr)}">
<meta property="og:description" content="${esc(descAr)}">
<!-- 1200×630 card from scripts/build-og-cover.mjs; a portrait crops to a strip when shared -->
<meta property="og:image" content="${SITE}/og-cover.jpg">
<meta property="og:image:type" content="image/jpeg">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta property="og:image:alt" content="${esc(ogAlt)}">
<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:title" content="${esc(titleAr)}">
<meta name="twitter:description" content="${esc(descAr)}">
<meta name="twitter:image" content="${SITE}/og-cover.jpg">
<meta name="twitter:image:alt" content="${esc(ogAlt)}">
<link rel="stylesheet" href="/fonts/fonts.css">
<link rel="stylesheet" href="/styles.css">
<link rel="stylesheet" href="/assets/credits.css">
<meta name="author" content="Maaz Shareef">
<script defer src="/app.js"></script>
<script defer src="/royal.js"></script>\n<script defer src="/gongs.js"></script>\n<script defer src="/museum-plus.js"></script>${page === 'exhibition' ? '\n<script defer src="/guide.js"></script>' : ''}${page === 'collection' ? '\n<script defer src="/majlis.js"></script>' : ''}${page === 'collection' ? '\n<script defer src="/archive.js"></script>\n<script defer src="/hour.js"></script>\n<script defer src="/living.js"></script>' : page === 'exhibition' ? '\n<script type="module" src="/hall.js"></script>' : ''}
</head>
<body data-page="${page}">
${b('a', 'انتقل إلى المحتوى', 'Skip to content', 'class="skip" href="#main"')}
<div class="progress-line" aria-hidden="true"><i id="progressLine"></i></div>
<header class="masthead${['home', 'collection'].includes(page) ? ' over' : ''}" id="masthead">
<button class="menu-toggle" id="menu" aria-expanded="false" aria-controls="siteMenu"><span class="lines" aria-hidden="true"></span>${b('span', 'القائمة', 'Menu')}</button>
<a class="wordmark" href="/" aria-label="الشيخ عمّار بن حميد النعيمي — الصفحة الرئيسية" data-label-ar="الشيخ عمّار بن حميد النعيمي — الصفحة الرئيسية" data-label-en="Sheikh Ammar bin Humaid Al Nuaimi — home"><span class="mark" data-ar="الشيخ عمّار بن حميد النعيمي" data-en="Sheikh Ammar bin Humaid Al Nuaimi">الشيخ عمّار بن حميد النعيمي</span><span class="sub" data-ar="مجموعة الساعات · ولي عهد عجمان" data-en="The Horological Collection · Crown Prince of Ajman">مجموعة الساعات · ولي عهد عجمان</span></a>
<button class="lang-toggle" id="lang" lang="en" aria-label="Switch to English">EN</button>
</header>
<div class="menu" id="siteMenu" data-lenis-prevent>
<nav id="navigation" aria-label="التنقل الرئيسي" data-label-ar="التنقل الرئيسي" data-label-en="Main navigation">${nav}</nav>
<figure class="menu-figure"><img src="/images/sheikh/sheikh-portrait-2.jpg" alt="" width="891" height="768" loading="lazy"></figure>
<div class="menu-foot">${b('span', 'عجمان · الإمارات العربية المتحدة', 'Ajman · United Arab Emirates')}<span id="ajmanTime" dir="ltr"></span></div>
</div>
${page === 'home' ? `<div class="veil" id="veil" hidden><div class="veil-inner"><span class="veil-mark" aria-hidden="true">ع</span><span class="veil-rule" aria-hidden="true"></span><p class="veil-line" data-ar="الشيخ عمّار بن حميد النعيمي" data-en="Sheikh Ammar bin Humaid Al Nuaimi">الشيخ عمّار بن حميد النعيمي</p><p class="veil-guest" id="veilGuest" hidden></p></div></div>` : ''}
<main id="main" tabindex="-1">
${main}
</main>${NEXT[page] && page !== 'collection' ? '\n' + farewell(page) : ''}
<footer class="colophon">
<span class="monogram" aria-hidden="true">ع</span>
${b('span', 'الشيخ عمّار بن حميد النعيمي · عجمان', 'Sheikh Ammar bin Humaid Al Nuaimi · Ajman', 'class="sub"')}
<nav aria-label="روابط التذييل" data-label-ar="روابط التذييل" data-label-en="Footer links">${foot}</nav>
${b('p', 'مشروعٌ مستقل في فنون الساعات، أُعدّ للدراسة والتأمّل؛ وليس موقعاً رسمياً.', 'An independent horological tribute for study and contemplation; not an official website.')}
<div class="vision-signature" id="credits">
${b('span','فكرة وإشراف إبداعي','Concept & Creative Direction','class="sub"')}
${b('strong','معاذ شريف','Maaz Shareef')}
${page === 'vision' ? '' : b('a','الرؤية وراء المتحف','The Vision Behind the Museum','href="/vision/"')}
${b('p','© ٢٠٢٦ معاذ شريف. جميع الحقوق محفوظة في أعماله الأصلية.','© 2026 Maaz Shareef. All rights reserved in his original work.')}
</div>
<p class="edition" id="edition" hidden></p>
</footer>
${sheet ? `<dialog class="sheet" id="detail" aria-labelledby="detailTitle">
<div class="sheet-bar">${b('p', 'من المجموعة', 'From the collection', 'class="label"')}<div class="actions"><span class="share-note" id="shareNote" role="status" aria-live="polite"></span><button type="button" id="detailShare" class="share" aria-label="شارك هذه القطعة" data-label-ar="شارك هذه القطعة" data-label-en="Share this piece"><svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true" focusable="false"><g fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round"><path d="M12 15V3M7.5 7.5 12 3l4.5 4.5"/><path d="M5 12v7.5a1.5 1.5 0 0 0 1.5 1.5h11a1.5 1.5 0 0 0 1.5-1.5V12"/></g></svg></button><button id="detailLang" lang="en" aria-label="Switch to English">EN</button><button id="detailClose" class="close" aria-label="إغلاق" data-label-ar="إغلاق" data-label-en="Close">×</button></div></div>
<div class="sheet-body" id="detailBody" data-lenis-prevent><div id="detailContent"></div></div>
<div class="sheet-nav"><button id="detailPrev">${b('span', 'القطعة السابقة', 'Previous')}</button><p id="detailPosition" dir="ltr" aria-live="polite"></p><button id="detailNext">${b('span', 'القطعة التالية', 'Next')}</button></div>
</dialog>` : ''}
<noscript><p style="padding:2rem;text-align:center">يرجى تفعيل JavaScript لتصفّح المجموعة · Please enable JavaScript to explore the collection.</p></noscript>
</body>
</html>
`;
}

// ————— The illustrated tour (28 Dec 2026): the whole exhibition as pictures, for any device —————
// Static markup from the ledger, so it needs no 3D and no script to be seen; the folio opens from app.js as everywhere.
// Maison names come from app.js's own table, so there is one source for them. Pieces added later by the owner's board
// appear in the hall and the collection at once, and here at the next build.
const LEDGER = JSON.parse(readFileSync(new URL('../dist/watches.json', import.meta.url), 'utf8')).watches;
const MAISON_AR = Object.fromEntries([...readFileSync(new URL('../dist/app.js', import.meta.url), 'utf8').split('const maisonAr = {')[1].split('};')[0].matchAll(/'([^']+)':\s*'([^']+)'/g)].map(m => [m[1], m[2]]));
const slugOf = brand => 'ill-' + brand.toLowerCase().normalize('NFD').replace(/[^a-z]+/g, '-').replace(/^-|-$/g, '');
const illustrated = (() => {
  const houses = [...new Set(LEDGER.map(w => w.brand))].map(brand => [brand, LEDGER.filter(w => w.brand === brand)]).sort((a, b) => b[1].length - a[1].length);
  const pic = w => { const set = w.royalSrcset, src = esc(w.royalImage || w.displayImage), alt = `alt="${esc(w.nameAr)}" data-alt-ar="${esc(w.nameAr)}" data-alt-en="${esc(w.nameEn)}" width="400" height="400" loading="lazy" decoding="async"`, sizes = '(max-width: 640px) 44vw, 220px';
    return set ? `<picture>${set.avif ? `<source type="image/avif" srcset="${esc(set.avif)}" sizes="${sizes}">` : ''}<img src="${src}" srcset="${esc(set.webp)}" sizes="${sizes}" ${alt}></picture>` : `<img src="${src}" ${alt}>`; };
  const year = w => w.yearReleased ? b('span', arabicDigits(w.yearReleased), String(w.yearReleased), 'class="ill-year"') : '';
  return `<section class="section illustrated" id="illustrated" aria-labelledby="illustratedTitle">
<div class="inner">
${b('p', 'الجولة المصوّرة', 'The illustrated tour', 'class="label"')}
${b('h2', 'المعرض كلّه، صورةً صورة.', 'The whole exhibition, picture by picture.', 'class="title" id="illustratedTitle"')}
${b('p', `لمن يؤثر التأمّل الهادئ، أو لا يعرض جهازه القاعة ثلاثية الأبعاد: ${arabicDigits(LEDGER.length)} سجلاً مصوّراً لساعاتٍ ارتداها سموّه، مرتّبةً بحسب الدار. المسوها لتقرؤوا قصّتها.`, `For a quieter visit, or a device that cannot draw the hall in 3D: all ${LEDGER.length} photographic catalogue entries, arranged by maison. Touch any one to read its story.`, 'class="body-2"')}
<nav class="ill-houses" aria-label="الدور" data-label-ar="الدور" data-label-en="The maisons">${houses.map(([brand, ws]) => `<a href="#${slugOf(brand)}">${b('span', MAISON_AR[brand] || brand, brand)}<span class="n">${b('span', arabicDigits(ws.length), String(ws.length))}</span></a>`).join('')}</nav>
${houses.map(([brand, ws]) => `<div class="ill-house" id="${slugOf(brand)}">
${b('h3', MAISON_AR[brand] || brand, brand)}
<ul class="ill-grid">${ws.map(w => `<li><button type="button" data-watch="${esc(w.slug)}">${pic(w)}${b('span', w.nameAr, w.nameEn, 'class="ill-name"')}<span class="ill-meta"><bdi class="ill-ref" dir="ltr">${esc(w.referenceNumber || '')}</bdi>${year(w)}</span></button></li>`).join('')}</ul>
</div>`).join('\n')}
</div>
</section>`;
})();

// The seven of In Your Hands, in his photographs (28 Dec 2026): always on the page, and all of it where no 3D can be drawn.
// The ids come from the model registry itself (PIECES in scripts/vitrine3d.src.js), so the two can never disagree.
const VITRINE_IDS = [...readFileSync(new URL('./vitrine3d.src.js', import.meta.url), 'utf8').split('export const PIECES')[1].split('];')[0].matchAll(/\{ id: (\d+), key: '([a-z0-9-]+)'/g)].map(m => +m[1]);
const vitrinePhotos = (() => {
  const ws = VITRINE_IDS.map(id => LEDGER.find(w => w.id === id));
  if (ws.length !== 7 || ws.some(w => !w || w.wornClaim !== true || !w.royalImage)) throw new Error('vitrine: each of the seven models needs its ledger record and its photograph of him');
  return `<section class="section v-photos" id="vPhotos" aria-labelledby="vPhotosTitle">
<div class="inner">
${b('p', 'بين يديك، في الصور', 'In your hands, in photographs', 'class="label"')}
${b('h2', 'السبع، كما ارتداها سموّه.', 'The seven, as His Highness wore them.', 'class="title" id="vPhotosTitle"')}
${b('p', 'الساعات التي تُدار في الأعلى بأبعادها الثلاثة، في صورها له وهو يرتديها. والنماذج الثلاثية الأبعاد دراسةٌ رسمها المتحف، لا صورٌ من الدور.', 'The watches you can turn above, in his photographs wearing them. The 3D models are studies drawn by the museum, not the maisons’ photographs.', 'class="body-2"')}
<ul class="ill-grid">${ws.map(w => `<li><button type="button" data-watch="${esc(w.slug)}"><img src="${esc(w.royalImage)}" alt="${esc(w.nameAr)}" data-alt-ar="${esc(w.nameAr)}" data-alt-en="${esc(w.nameEn)}" width="400" height="400" loading="lazy" decoding="async">${b('span', w.nameAr, w.nameEn, 'class="ill-name"')}<span class="ill-meta"><bdi class="ill-ref" dir="ltr">${esc(w.referenceNumber || '')}</bdi></span></button></li>`).join('')}</ul>
</div>
</section>`;
})();

// ————— Home —————
// His official photographs (build_official_media.py): sizes, never retouched, credited to his own site
const official = (name, widths, w, h, ar, en, sizes, extra = 'loading="lazy" decoding="async"') => {
  const s = `/images/sheikh/official/${name}`;
  return `<picture><source type="image/avif" srcset="${widths.map(x => `${s}-${x}.avif ${x}w`).join(', ')}" sizes="${sizes}"><source type="image/webp" srcset="${widths.slice(1).map(x => `${s}-${x}.webp ${x}w`).join(', ')}" sizes="${sizes}"><img src="${s}-${widths[1]}.webp" alt="${ar}" data-alt-ar="${ar}" data-alt-en="${en}" width="${w}" height="${h}" ${extra}></picture>`;
};

// ————— The home page is his (owner, 23 Dec 2026): his portrait, his life, then his timepieces —————
// One photograph, alone, and no text over it. The same studio wall runs on behind the words.
const homeHero = `<section class="hero hero-his" aria-labelledby="heroTitle">
<figure class="hero-media">${official('studio', [2000, 1200, 640], 1200, 1472, 'سمو الشيخ عمّار بن حميد النعيمي', 'His Highness Sheikh Ammar bin Humaid Al Nuaimi', '(min-width: 900px) 56vw, 100vw', 'fetchpriority="high"')}</figure>
<div class="hero-copy">
<p class="invite" id="invite" hidden></p>
${b('p', 'عجمان · الإمارات العربية المتحدة', 'Ajman · United Arab Emirates', 'class="label"')}
${b('h1', 'سمو الشيخ عمّار<em>بن حميد النعيمي</em>', 'His Highness Sheikh Ammar<em>bin Humaid Al Nuaimi</em>', 'class="display" id="heroTitle"')}
${b('p', 'ولي عهد عجمان · رئيس المجلس التنفيذي', 'Crown Prince of Ajman · Chairman of the Executive Council', 'class="role"')}
${b('p', 'الوقتُ يمضي، والأثرُ يبقى.', 'Time passes. What we leave in it remains.', 'class="standfirst"')}
<p class="hero-ways"><a class="button" href="/exhibition/">${b('span', 'تفضّلوا إلى المعرض', 'Enter the exhibition')}</a><a class="link" href="/collection/#collection">${b('span', 'استكشفوا المجموعة', 'Explore the collection')}</a></p>
<p class="welcome-back" id="welcomeBack" hidden></p>
</div>
</section>`;
// Every fact here is one the His Highness page already carries, with its source, in `timeline`.
const lifeRoom = `<section class="section his-life" id="life" aria-labelledby="lifeTitle">
<div class="his-grid">
<figure class="his-photo reveal"><div class="life-frame">${official('arabian', [1600, 1000, 560], 1000, 1244, 'سموّه مع حصانٍ عربيّ أشهب', 'His Highness with a grey Arabian horse', '(min-width: 900px) 42vw, 92vw')}</div></figure>
<div class="his-words">
${b('p', 'سيرة سموّه', 'His life', 'class="label"')}
${b('h2', 'من عجمان، ولعجمان.', 'From Ajman, for Ajman.', 'class="title" id="lifeTitle"')}
${b('p', 'وُلد سموّه في عجمان ونشأ فيها، وتعلّم في مدارسها. ثم التحق بالدفعة الأولى من كلية الشرطة، وأكمل تدريبه المتخصص في المملكة المتحدة، قبل أن يتولّى ولاية العهد ورئاسة المجلس التنفيذي.', 'His Highness was born and raised in Ajman, and went to school there. He joined the first cohort of the Police College and completed specialist training in the United Kingdom, before becoming Crown Prince and leading the Executive Council.', 'class="his-text"')}
${b('p', 'وله مع الخيل والصقور صحبة، ومع الساعات اهتمامٌ تسجّله سيرته الرسمية. وهنا بعضُ ما اجتمع له منها.', 'He keeps the company of horses and falcons, and his official biography records an interest in horology. What he has gathered is shown here.', 'class="his-text"')}
<a class="link" href="/his-highness/">${b('span', 'السيرة كاملة', 'Read his full biography')}</a>
</div>
</div>
<ol class="his-dates">
${[[1969, 'المولد', 'Born', 'في عجمان، ٣١ مارس', 'In Ajman, 31 March'], [1993, 'ولاية العهد', 'Crown Prince', 'ولياً لعهد عجمان، ٩ أكتوبر', 'Of Ajman, 9 October'], [2003, 'المجلس التنفيذي', 'Executive Council', 'رئيساً للمجلس التنفيذي للإمارة', 'Chairman of the emirate’s council'], [2024, 'رؤية عجمان ٢٠٣٠', 'Ajman Vision 2030', 'أطلقها سموّه في ٧ مارس', 'Launched on 7 March']].map(([y, ar, en, pAr, pEn]) => `<li class="reveal"><time datetime="${y}" data-year="${y}">${arabicDigits(y)}</time>${b('h3', ar, en)}${b('p', pAr, pEn)}</li>`).join('\n')}
</ol>
</section>
<figure class="his-wide"><div class="life-frame">${official('stallion', [2560, 1600, 800], 1600, 1014, 'سموّه على صهوة حصانٍ أدهم', 'His Highness riding a rearing black horse', '100vw')}</div><figcaption>${b('span', 'الصور من المعرض الرسمي لسموّه', 'Photographs from His Highness’s official gallery')} <a class="link" href="https://www.ammarbinhumaid.ae/en/media-gallery-photos" target="_blank" rel="noopener"><span dir="ltr" lang="en">ammarbinhumaid.ae</span></a></figcaption></figure>`;

// ————— In the light: seven details, as their makers photographed them —————
// Three stand on the home page; the other four belong to the watchmaking page.
// Every scene keeps his photograph with the piece beside the words (owner's directive: a
// timepiece is shown with His Highness). The pictures are built by build_studio_media.py.
const LIGHT = [
  ['patek-philippe-nautilus-perpetual-calendar-5740', 'Patek Philippe', 'قمرٌ على ميناء نوتيلوس', 'A moon on the Nautilus dial', 'مؤشر أطوار القمر في أنحف ساعةٍ بتقويمٍ دائم أبدعتها باتيك فيليب.', 'The phases of the moon, in the thinnest perpetual calendar Patek Philippe has made.'],
  ['patek-philippe-perpetual-calendar-5270p-green', 'Patek Philippe', 'أخضرُ يحفظ الأيام', 'A green that keeps the days', 'ميناءٌ أخضر مطليّ باللك، يتدرّج لونه داكناً نحو الحافة، ونافذتان لليوم والشهر.', 'A lacquered green dial that darkens towards its edge, with two windows for the day and the month.'],
  ['patek-philippe-grand-complications-minute-repeater', 'Patek Philippe', 'موجٌ تحت المينا', 'A wave beneath enamel', 'ذهبٌ مزيّن بنقش الغيوشيه اليدوي، تكسوه مينا زرقاء شفّافة.', 'Hand-guilloched gold beneath a layer of translucent blue enamel.'],
  ['richard-mille-rm-26-02-tourbillon-evil-eye', 'Richard Mille', 'عينٌ من نار', 'An eye of fire', 'ألسنةُ لهبٍ من الذهب الأحمر منقوشةٌ يدوياً، تحتضن عيناً من المينا.', 'Flames carved by hand in red gold, around an eye of grand feu enamel.'],
  ['patek-philippe-calatrava-5326g-001', 'Patek Philippe', 'ملمسُ الكاميرات القديمة', 'The grain of an old camera', 'ميناءٌ رماديّ فحميّ بارز الملمس، مستوحى من علب الكاميرات القديمة.', 'A charcoal dial that recalls the texture of old camera cases.'],
  ['patek-philippe-perpetual-calendar-5271p-blue-sapphire', 'Patek Philippe', 'طوقٌ من الياقوت الأزرق', 'A ring of blue sapphires', 'إطارٌ من البلاتين مرصّع بالياقوت الأزرق بقَطع الباغيت، وميناءٌ يحاكي لونه.', 'Baguette-cut blue sapphires set in platinum, around a dial of their own colour.'],
  ['patek-philippe-grand-complications-110th-second-monopusher-chronograph', 'Patek Philippe', 'قلبٌ يعدّ أعشار الثانية', 'A heart that counts tenths', 'عيارٌ ينبض بتردد ٥ هرتز، أي عشر ذبذباتٍ في الثانية، فيتيح قراءة عُشر الثانية على الميناء.', 'Five oscillations every second, so a tenth of a second can be read on the dial.']
];
const lightPic = (n, ar, en) => {
  const s = `/assets/studio/light-${n}`, tall = '(max-aspect-ratio:1/1)';
  return `<picture><source media="${tall}" type="image/avif" srcset="${s}-tall-640.avif 640w, ${s}-tall-1080.avif 1080w" sizes="100vw"><source media="${tall}" type="image/webp" srcset="${s}-tall-640.webp"><source type="image/avif" srcset="${s}-wide-1200.avif 1200w, ${s}-wide-1920.avif 1920w" sizes="100vw"><img src="${s}-wide-1200.webp" alt="${ar}" data-alt-ar="${ar}" data-alt-en="${en}" width="1200" height="675" loading="lazy" decoding="async"></picture>`;
};
// the home page's minute repeater can be heard where it is shown (owner's brief, 28 Dec 2026; museum-plus.js)
const listens = (pick, slug) => pick.length === 3 && slug === 'patek-philippe-grand-complications-minute-repeater';
const listenButton = `<div class="light-listen"><button type="button" class="light-chime" id="listenChime" aria-pressed="false"><span class="light-chime-dot" aria-hidden="true"></span>${b('span', 'أنصت لتوقيت عجمان', 'Listen to Ajman’s time')}</button>
${b('p', 'يدقّ مُكرِّر الدقائق الوقتَ على جرسين: الساعاتُ بنغمةٍ خفيضة، والأرباعُ بنغمتين، والدقائقُ بنغمةٍ عالية.', 'A minute repeater strikes the time on two gongs: the hours low, the quarters on both, the minutes high.', 'class="light-chime-note"')}
<p class="light-say" id="listenSay" role="status" aria-live="polite"></p></div>
`;
const lightSection = pick => `<section class="light on-night" id="light" aria-labelledby="lightTitle">
<div class="inner center light-head">
${pick.length === 3
  ? [b('p', 'ساعات سموّه', 'His timepieces', 'class="label"'),
     b('h2', 'ما اختاره ليبقى.', 'What he chose to keep.', 'class="title" id="lightTitle"'),
     b('p', 'تسعةٌ وخمسون سجلاً مصوّراً لساعاتٍ من إبداعات اثنتي عشرة داراً. وهنا صورٌ مقرّبة لثلاثة مراجع من دورها.', 'Fifty-nine photographic catalogue entries from twelve maisons. Here are close-up photographs by the makers of three corresponding references.', 'class="body-2" style="margin-inline:auto"')].join('\n')
  : [b('p', 'في الضوء', 'In the light', 'class="label"'),
     b('h2', 'كلّما اقتربت، رأيت أكثر.', 'The closer you look, the more you see.', 'class="title" id="lightTitle"'),
     b('p', 'أربعة تفاصيل من المراجع الموثّقة، كما صوّرتها دورُها.', 'Four details from corresponding references, as photographed by their makers.', 'class="body-2" style="margin-inline:auto"')].join('\n')}
</div>
<ol class="light-scenes">
${pick.map(n => [n, ...LIGHT[n - 1]]).map(([n, slug, maker, ar, en, pAr, pEn]) => `<li class="light-scene"><div class="light-pic"${listens(pick, slug) ? ' id="listenScene"' : ''}>${lightPic(n, ar, en)}</div>
<div class="light-words">${b('h3', ar, en)}${b('p', pAr, pEn, 'class="light-line"')}
<button type="button" class="light-open" data-watch="${slug}"><img src="/assets/royal/v/${slug}-400.webp" alt="سمو الشيخ عمّار بن حميد النعيمي مرتديًا هذه الساعة" data-alt-ar="سمو الشيخ عمّار بن حميد النعيمي مرتديًا هذه الساعة" data-alt-en="His Highness Sheikh Ammar bin Humaid Al Nuaimi wearing this timepiece" width="400" height="400" loading="lazy" decoding="async">${b('span', 'اكتشف القطعة', 'Discover the timepiece')}</button>
${listens(pick, slug) ? listenButton : ''}<p class="light-credit">${b('span', 'تصوير:', 'Photograph:')} <span dir="ltr" lang="en">${maker}</span></p></div></li>`).join('\n')}
</ol>
${pick.length === 3 ? `<p class="center light-all"><a class="button" href="/exhibition/">${b('span', 'تفضّلوا إلى القاعة', 'Come into the hall')}</a><a class="link" href="/collection/">${b('span', 'اكتشف المجموعة', 'Discover the collection')}${arrow}</a></p>` : ''}
</section>`;

// ————— The hour: a repeater that strikes Ajman's real time (dist/hour.js) —————
// Drawn, not photographed: this dial is no watch of his, so it carries no name but Ajman's.
// Everything the strikes count is an object here, so the time can be read in light alone.
const onDial = (r, deg) => [320 + r * Math.sin(deg * Math.PI / 180), 320 - r * Math.cos(deg * Math.PI / 180)].map(v => v.toFixed(1));
const dialArc = (r, a, z) => `M${onDial(r, a)}A${r} ${r} 0 ${z - a > 180 ? 1 : 0} 1 ${onDial(r, z)}`;
const hands = `<g class="hh" data-hand="h"><path d="M320 334 309 306 320 176Z"/><path d="M320 334 331 306 320 176Z"/></g><g class="hm" data-hand="m"><path d="M320 340 311 300 320 92Z"/><path d="M320 340 329 300 320 92Z"/></g>`;
const hourDial = `<svg class="hour-dial" viewBox="0 0 640 640" aria-hidden="true" focusable="false">
<defs><linearGradient id="steel" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#f3efe7"/><stop offset=".35" stop-color="#8d8577"/><stop offset=".6" stop-color="#e9ddc6"/><stop offset="1" stop-color="#6d6557"/></linearGradient></defs>
<g class="gongs" fill="none" stroke="url(#steel)"><path class="gong lo" d="${dialArc(310, 194, 524)}"/><path class="gong hi" d="${dialArc(297, 196, 522)}"/></g>
<g class="hammers"><path class="hammer lo" d="M262 612l26-6 8 9-5 14-27 3z"/><path class="hammer hi" d="M378 612l-26-6-8 9 5 14 27 3z"/></g>
<g class="quarters" fill="none">${[0, 1, 2].map(q => `<path data-q="${q + 1}" d="${dialArc(276, q * 90 + 1.5, q * 90 + 88.5)}"/>`).join('')}</g>
<g class="ticks">${Array.from({ length: 60 }, (_, i) => { const [x, y] = onDial(268, i * 6), [u, v] = onDial(i % 5 ? 258 : 250, i * 6); return `<path data-m="${i}" d="M${x} ${y}L${u} ${v}"/>`; }).join('')}</g>
<g class="numerals">${Array.from({ length: 12 }, (_, i) => { const [x, y] = onDial(216, (i + 1) * 30); return `<text data-h="${i + 1}" x="${x}" y="${y}" dy=".33em">${arabicDigits(i + 1)}</text>`; }).join('')}</g>
<text class="dial-name" x="320" y="226">عجمان</text>
<g class="hands-shadow">${hands}</g>${hands}
<g class="hs" data-hand="s"><path d="M319 372h2L320.6 84h-1.2z"/><circle cx="320" cy="364" r="7"/></g>
<circle class="cap" cx="320" cy="320" r="8"/>
</svg>`;
const hourSection = `<section class="hour on-night" id="hour" aria-labelledby="hourTitle">
<div class="hour-grid">
<div class="hour-stage" id="hourStage"><span class="hour-disc" aria-hidden="true"></span><span class="hour-ring" aria-hidden="true"></span>${hourDial}</div>
<div class="hour-words">
${b('p', 'الوقت في عجمان الآن', 'The time in Ajman, now', 'class="label"')}
${b('h2', 'ساعةٌ تُسمعك الوقت.', 'A watch you can hear.', 'class="title" id="hourTitle"')}
<p class="hour-now"><time id="bandTime" dir="ltr"></time><span id="bandHijri"></span><span id="bandDate"></span></p>
${b('p', 'قبل عصر الكهرباء، كان مُكرِّر الدقائق يدقّ الوقت لصاحبه في الظلام. اضغط، فتسمع وقت عجمان: نغمةٌ خفيضة لكلّ ساعة، ونغمتان متعاقبتان لكلّ ربع، ونغمةٌ عالية لكلّ دقيقةٍ بعده.', 'Before electric light, a repeater struck the time for its owner in the dark. Press, and hear the time in Ajman: a low note for each hour, two notes for each quarter, and a high note for each minute after it.', 'class="body-2"')}
<button type="button" class="button strike" id="strike" aria-pressed="false">${b('span', 'اسمع الوقت', 'Hear the time')}</button>
<p class="strike-say" id="strikeSay" aria-hidden="true"></p><span class="sr-only" id="strikeLive" role="status"></span>
${b('p', 'إن كان هاتفك صامتاً، فاقرأ الدقّات على الميناء: كلّ دقّةٍ تُضيء مكانها.', 'If your phone is silent, read the strikes on the dial: each one lights its place.', 'class="fine"')}
</div>
</div>
<div class="voices" id="voicesRoom" hidden>
${b('p', 'من مجموعة سموّه، ساعاتٌ تحتضن مُكرِّر الدقائق', 'In His Highness’s collection, these watches truly strike the time', 'class="label"')}
<ul class="voices-row" id="voices"></ul>
</div>
</section>`;

// ————— A window: the sun through an eight-pointed lattice, falling on the wall —————
// Light only ever brightens the wall, never a photograph; its slant follows app.js setLight().
const latticeWindow = (() => {
  const S = 60, star = [], cross = [], k = .86;
  for (let i = 0; i < 16; i++) { const r = (i % 2 ? .3827 : .5) * S * k, a = i * Math.PI / 8; star.push(`${(r * Math.cos(a)).toFixed(1)} ${(r * Math.sin(a)).toFixed(1)}`); }
  const q = [[.5, 0], [.3536, .1464], [.3536, .3536], [.1464, .3536]];
  for (let t = 0; t < 4; t++) for (const [x, y] of q) { let [u, v] = [x - .5, y - .5]; for (let n = 0; n < t; n++) [u, v] = [v, -u]; cross.push(`${(u * S * k).toFixed(1)} ${(v * S * k).toFixed(1)}`); }
  let use = '';
  for (let y = 0; y <= 9; y++) for (let x = 0; x <= 5; x++) use += `<use href="#khatam" x="${x * S}" y="${y * S}"/>` + (x < 5 && y < 9 ? `<use href="#salib" x="${x * S + S / 2}" y="${y * S + S / 2}"/>` : '');
  return `<div class="window" aria-hidden="true"><svg viewBox="0 0 300 540" focusable="false"><defs><path id="khatam" d="M${star.join('L')}Z"/><path id="salib" d="M${cross.join('L')}Z"/><clipPath id="arch"><path d="M0 540V190C0 84 84 34 150 0 216 34 300 84 300 190V540Z"/></clipPath></defs><g clip-path="url(#arch)">${use}</g></svg></div>`;
})();

// ————— The rest: how a visit ends —————
const restSection = `<section class="rest on-night" id="rest" aria-labelledby="restTitle">
<div class="rest-in">
<span class="rest-sky" aria-hidden="true"><i></i></span>
${b('h2', 'شكراً على وقتكم.', 'Thank you for your time.', 'id="restTitle"')}
<p class="rest-line" id="restLine" data-ar="الوقت أثمن ما يُهدى." data-en="It is the rarest thing one can give.">الوقت أثمن ما يُهدى.</p>
<p class="rest-now" id="restNow"></p>
${farewellParts('collection')}
<a class="link rest-top" href="#main">${b('span', 'عودةٌ إلى البداية', 'Return to the beginning')}</a>
</div>
</section>`;

const home = shell({
  page: 'home', route: '/',
  titleAr: 'الشيخ عمّار بن حميد النعيمي | مجموعة الساعات',
  titleEn: 'Sheikh Ammar bin Humaid Al Nuaimi | The Horological Collection',
  descAr: 'سمو الشيخ عمّار بن حميد النعيمي، ولي عهد عجمان: سيرته، وساعاته.',
  main: `${homeHero}

${lifeRoom}

${lightSection([3, 4, 6])}`
});

// The written story that replaced the second film (owner, 2 Oct 2026). Every claim is
// taken from the piece's own ledger record; no prices, by the collection's discretion.
const STORY = [
  ['rolex-daytona-6263-quraysh-hawk', 'رولكس · دايتونا 6263', 'Rolex · Daytona 6263', 'الصقر', 'The hawk',
    'تُستهلّ الزيارة برمزٍ يعرفه أهل الخليج قبل أن يعرفوا الساعات: صقر قريش، يزدان به ميناء دايتونا بين عدّاداته. يحافظ التصميم الكلاسيكي على توازنه المألوف، ويكتسب الميناء هويةً لا تشبه سواها.',
    'The story begins with an emblem the Gulf knew long before it knew watches: the Quraysh hawk, settled among the counters of a classical Daytona. The familiar composition keeps its balance, yet its presence changes — the dial becomes an insignia, not only an instrument.'],
  ['rolex-6100-chinese-dragon-cloisonne', 'رولكس · 6100', 'Rolex · 6100', 'التنين', 'The dragon',
    'ثم إلى الفنون الزخرفية: أسلاكٌ دقيقة من الذهب ترسم هيئة التنين، ثم تمنحه المينا المحجّزة (كلوازونيه) ألوانه بتقنية «غران فو». لقاءٌ نادر بين فنّ المينا وعالم الساعات، تحتضنه علبةٌ قطرها ٣٤ مم.',
    'Then the eye turns to decorative art: gold wire draws the dragon first, and grand-feu enamel gives it colour. In a 34 mm case, cloisonné meets mechanics — a meeting rarely repeated.'],
  ['patek-philippe-calatrava', 'باتيك فيليب · 5278/500G-001', 'Patek Philippe · 5278/500G-001', 'الحصان', 'The horse',
    'تذكر السيرة الرسمية الفروسية بين اهتمامات سموّه، ومن هنا مكانة الحصان في المجموعة: يتصدّر الميناء، وتحته مُكرِّر دقائق يدقّ الوقت عند الطلب. إبداعٌ يُرى ويُسمع معاً.',
    'And since the official biography records horsemanship among His Highness’s interests, the horse finds its place: worked into the dial beside the art of the minute repeater. A piece seen and heard at once — an image to contemplate, a chime that strikes the time on demand.'],
  ['fp-journe-tourbillon-souverain', 'إف بي جورن · توربيون سوفران', 'F.P. Journe · Tourbillon Souverain', 'اليشم', 'The jade',
    'عند إف بي جورن يهدأ الإيقاع: ميناءٌ من اليشم الأخضر الطبيعي يجاور قفص التوربيون في تكوينٍ خاص. يقابل عمقُ الحجر انتظامَ الحركة، فيلتقي سحر الطبيعة ودقّة الساعات على ميناءٍ واحد.',
    'With Journe the rhythm slows: natural green jade sits beside the tourbillon cage in a special configuration. The depth of the stone answers the regularity of the movement — earth and machine on one dial.'],
  ['patek-philippe-world-time-5230g-013-manama', 'باتيك فيليب · 5230G-013', 'Patek Philippe · 5230G-013', 'المنامة', 'Manama',
    'تُختتم الزيارة حيث بدأت: في الخليج. تحمل حلقة المدن في ساعة التوقيت العالمي اسم المنامة بين عواصم العالم. لمسةٌ خليجية على ميناءٍ يقرأ الوقت في أنحاء الأرض في نظرةٍ واحدة.',
    'And the story ends where it began: in the Gulf. On the world-time city ring, Manama appears among the capitals — a Gulf touch within a display that gathers the earth’s time zones in a single glance.']
];
// ————— Two rooms of the collection page: the piece of the day in the light of Ajman, and every piece on one dial —————
const todaySection = `<section class="section today" id="today" aria-labelledby="todayTitle">
${latticeWindow}
<div class="split">
<figure class="royal-frame" id="todayFigure"></figure>
<div class="words">
${b('p', 'قطعة اليوم', 'The piece of the day', 'class="label"')}
<p class="today-date" id="todayDate"></p>
<span class="maison" id="todayMaison"></span>
<h2 class="title" id="todayTitle"></h2>
<span class="ref" id="todayRef" dir="ltr"></span>
<p class="story" id="todayStory"></p>
<button type="button" class="button" id="todayOpen">${b('span', 'اكتشف القطعة', 'Discover the timepiece')}</button>
${b('p', 'تتجدّد كل يوم عند منتصف الليل بتوقيت عجمان.', 'A new piece each day, at midnight Ajman time.', 'class="fine"')}
</div>
</div>
<div class="sun" id="sun">
<div class="sun-words">${b('h3', 'الضوء على هذا الجدار ضوءُ عجمان.', 'The light on this wall is Ajman’s.')}
${b('p', 'يتبع الشمس فوق عجمان، ساعةً بساعة. حرّكها بإصبعك، وانظر كيف تمشي النافذة على الجدار.', 'It follows the sun over Ajman, hour by hour. Move the sun, and watch the window walk across the wall.', 'class="body-2"')}</div>
<div class="sun-sky" dir="ltr"><svg viewBox="0 0 1000 320" preserveAspectRatio="none" aria-hidden="true" focusable="false"><path id="sunPath" class="sun-path" vector-effect="non-scaling-stroke"/><path class="sun-horizon" d="M0 160H1000" vector-effect="non-scaling-stroke"/></svg><i class="sun-disc" id="sunDisc" aria-hidden="true"></i>
<input type="range" id="sunHour" min="0" max="1439" step="5" value="720" aria-label="ساعة الضوء" data-label-ar="ساعة الضوء" data-label-en="The hour of the light"></div>
<div class="sun-foot"><p>${b('span', 'الشروق', 'Sunrise')} <b id="sunRise" dir="ltr"></b></p><p id="sunSay" class="sun-say"></p><p>${b('span', 'الغروب', 'Sunset')} <b id="sunSet" dir="ltr"></b></p></div>
<p class="center"><button type="button" class="sun-back" id="sunBack" disabled>${b('span', 'أعِد الشمس إلى الآن', 'Return the sun to now')}</button></p>
</div>
</section>`;
const dialSection = `<section class="section night dial-room" id="dialRoom" aria-labelledby="dialTitle">
<div class="inner center">
${b('p', 'المجموعة على ميناءٍ واحد', 'The collection on a single dial', 'class="label"')}
${b('h2', 'أكثر من ثمانية عقود، تدور حول سموّه.', 'More than eight decades, turning around His Highness.', 'class="title" id="dialTitle"')}
${b('p', 'كلّ خطٍّ على هذا الميناء ساعةٌ من المجموعة، في موضع عام طرازها. مرّر إصبعك عليها، واختر ما يعجبك.', 'Every line on this dial is a watch from the collection, set at the year of its model. Move across them, and choose the one you like.', 'class="body-2" style="margin-inline:auto"')}
</div>
<div class="dial-stage" dir="ltr">
<svg class="dial-face" viewBox="0 0 400 400" aria-hidden="true"><circle cx="200" cy="200" r="196" /><circle cx="200" cy="200" r="150" class="inner-ring"/><g id="dialDecades"></g><line id="dialHand" x1="200" y1="200" x2="200" y2="30"/><circle cx="200" cy="200" r="3.5" class="pin"/></svg>
<div class="dial-marks" id="dialMarks" role="listbox" aria-orientation="horizontal" aria-label="المجموعة على الميناء" data-label-ar="المجموعة على الميناء" data-label-en="The collection on the dial"></div>
<div class="dial-centre" id="dialCentre"></div>
</div>
<div class="dial-caption" id="dialCaption" aria-live="polite"></div>
<p class="center dial-all"><a class="button" href="#collection">${b('span', 'المجموعة كاملة', 'The full collection')}</a></p>
</section>`;

// ————— Collection —————
const collection = shell({
  page: 'collection', route: '/collection/',
  titleAr: 'المجموعة | الشيخ عمّار بن حميد النعيمي', titleEn: 'The Collection | Sheikh Ammar bin Humaid Al Nuaimi',
  descAr: 'تسعةٌ وخمسون سجلاً مصوّراً لساعاتٍ من اثنتي عشرة داراً، تظهر على معصم سمو الشيخ عمّار بن حميد النعيمي.',
  main: `<section class="living on-night" id="living" aria-labelledby="collectionTitle">
<div class="living-hold">
<div class="living-stage" aria-hidden="true"><picture><source media="(max-width: 767px)" type="image/avif" srcset="/assets/vitrine/living-phone.avif" width="1000" height="2000"><source media="(max-width: 767px)" srcset="/assets/vitrine/living-phone.webp" width="1000" height="2000"><source type="image/avif" srcset="/assets/vitrine/living.avif"><img src="/assets/vitrine/living.webp" alt="" width="2000" height="1000" fetchpriority="high"></picture><div id="livingWatch"></div></div>
<div class="living-words">
${b('p', 'المجموعة', 'The Collection', 'class="label"')}
${b('h1', 'للنفائس تفاصيلها.', 'Distinction is in the details.', 'class="display" id="collectionTitle"')}
${b('p', 'تسعةٌ وخمسون سجلاً مصوّراً لساعاتٍ من إبداعات اثنتي عشرة داراً، تمتدّ على أكثر من ثمانية عقود.', 'Fifty-nine photographic records of timepieces on the wrist of His Highness, across twelve maisons and more than eight decades.', 'class="lede"')}
<p class="living-doors"><a class="button" href="#collection">${b('span', 'اكتشف المجموعة', 'Discover the collection')}</a><a class="link" href="/vitrine/">${b('span', 'خذها بين يديك', 'Take it in your hands')}${arrow}</a></p>
${b('p', 'الساعة خلف هذه الكلمات تعمل الآن، وتشير إلى وقت عجمان.', 'The watch behind these words is running now, and it shows the time in Ajman.', 'class="fine living-note"')}
</div>
<div class="living-close"><span></span>${b('p', 'التوربيون', 'The tourbillon', 'class="label"')}
${b('p', 'قفصٌ صغير يدور حول محوره دورةً كلّ دقيقة.', 'A cage that completes its turn in one minute.', 'class="title"')}</div>
</div>
</section>
<section class="reel">
<div class="reel-frames" id="reelFrames"></div>
<p class="reel-caption" id="reelCaption"></p>
</section>

${todaySection}

${dialSection}

<section class="section story" id="story" aria-labelledby="storyTitle">
<div class="inner center">
${b('p', 'رموز المجموعة', 'The emblems of the collection', 'class="label"')}
${b('h2', 'لكلّ ساعةٍ رمز. ولكلّ رمزٍ معنى.', 'Each watch, its emblem. Each emblem, its meaning.', 'class="title" id="storyTitle"')}
${b('p', 'لا تُعرف المجموعة بالأرقام، بل بالرموز التي تحملها: صقرٌ وتنين، وحصانٌ وحجرٌ كريم، ومدينةٌ خليجية على ميناء يجمع العالم.', 'A collection is not told in figures, but in the emblems it carries: a hawk and a dragon, a horse and a stone, and a Gulf city on a dial that gathers the world.', 'class="body-2" style="margin-inline:auto"')}
</div>
<ol class="story-chapters">
${STORY.map(([slug, nAr, nEn, hAr, hEn, pAr, pEn], i) => `<li class="chapter reveal">
<figure><img src="/assets/royal/${slug}.webp" alt="" width="800" height="800" loading="lazy"></figure>
<div class="chapter-words">
<span class="chapter-num" aria-hidden="true" data-ar="${['الأول','الثاني','الثالث','الرابع','الخامس'][i]}" data-en="${['I','II','III','IV','V'][i]}">${['الأول','الثاني','الثالث','الرابع','الخامس'][i]}</span>
${b('p', nAr, nEn, 'class="maison"')}
${b('h3', hAr, hEn)}
${b('p', pAr, pEn)}
<button type="button" class="link" data-open-slug="${slug}">${b('span', 'تأمّل القطعة', 'Look closer')}${arrow}</button>
</div>
</li>`).join('\n')}
</ol>
</section>
${hourSection}

<section class="films on-night" id="films" aria-labelledby="filmsTitle">
<div class="inner center">
${b('p', 'بعدسة الإعلام', 'Through the media’s lens', 'class="label"')}
${b('h2', 'المجموعة بعدسة الإعلام.', 'The collection, through the media’s lens.', 'class="title" id="filmsTitle"')}
</div>
<div class="film-grid single">
<figure class="film" data-film="Air31Kly7Ys"><div class="film-frame"><img src="/images/sheikh/sheikh-portrait-1.webp" alt="" width="840" height="1280" loading="lazy"><button type="button" class="film-play" aria-label="شاهد الفيلم" data-label-ar="شاهد الفيلم" data-label-en="Watch the film"><span class="ring" aria-hidden="true"></span>${b('span', 'الفيلم', 'The film', 'class="film-name"')}</button></div></figure>
</div>
</section>

<section class="section" id="collection" aria-labelledby="collectionTitle" style="padding-top:0">
<div class="majlis-invite">
${b('p', 'مجلس الوقت', 'The Majlis of Time', 'class="label"')}
${b('h2', 'حيّاكم في مجلس الوقت. اختاروا تفصيلاً نبدأ منه الجولة.', 'Welcome to the Majlis of Time. Choose a detail to begin.', 'class="majlis-title"')}
${b('p', 'قد يلفتكم لون الميناء أولاً. اقتربوا قليلاً، وتأمّلوا ما يصنعه الضوء بين خطّين من النقش.', 'Colour might catch your eye first. Come closer and watch the light settle between two engraved lines.', 'class="majlis-eye"')}
<div class="majlis" id="majlis" aria-live="polite"></div>
</div>
<div class="tools">
<div class="filters" id="filters" role="group" aria-label="تصفية حسب الدار" data-label-ar="تصفية حسب الدار" data-label-en="Filter by maison"></div>
<div class="search">${b('label', 'بحث', 'Search', 'for="search"')}<input id="search" type="search" autocomplete="off" placeholder="اسم القطعة أو مرجعها" data-placeholder-ar="اسم القطعة أو مرجعها" data-placeholder-en="Timepiece or reference"></div>
</div>
<div class="discover" id="discover">
<div class="discover-row" role="group" aria-labelledby="pathsLabel">${b('p', 'مسارات مختارة', 'Curated paths', 'class="discover-label" id="pathsLabel"')}<div class="discover-pills" id="pathPills"></div></div>
<div class="discover-row" role="group" aria-labelledby="compLabel">${b('p', 'التعقيدات', 'Complications', 'class="discover-label" id="compLabel"')}<div class="discover-pills" id="compPills"></div></div>
<div class="discover-row discover-selects"><label class="discover-label" for="materialFilter" data-ar="مادة العلبة" data-en="Case material">مادة العلبة</label><select id="materialFilter" class="discover-select"></select><label class="discover-label" for="decadeFilter" data-ar="العقد" data-en="Decade">العقد</label><select id="decadeFilter" class="discover-select"></select><button type="button" class="link discover-reset" id="discoverReset" hidden>${b('span', 'إعادة الضبط', 'Reset')}</button></div>
</div>
<div class="chips" id="activeChips" role="group" aria-label="الاختيارات الحالية" data-label-ar="الاختيارات الحالية" data-label-en="Current choices" hidden></div>
<p class="count" id="resultCount" role="status" aria-live="polite"></p>
<div class="grid" id="grid" aria-busy="true"><p class="status" data-ar="جارٍ فتح المجموعة…" data-en="Opening the collection…">جارٍ فتح المجموعة…</p></div>
<button class="button retry" id="retry" hidden>${b('span', 'حاول مرة أخرى', 'Try again')}</button>
</section>

${restSection}`
});

// ————— Exhibition —————
// The hall: closed doors, and behind them a dome and four galleries that hold the whole ledger (dist/hall.js, dist/hall3d.js).
// The picture is the hall's own doors, rendered by scripts/build-hall3d.mjs gate. Where the hall can be entered, the three
// stops below step aside; where it cannot (no WebGL2), they remain the exhibition.
const icon = d => `<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
const named = (id, ar, en, d, more = '') => `<button type="button" id="${id}" class="hall-key" aria-label="${ar}" data-label-ar="${ar}" data-label-en="${en}"${more}>${d}</button>`;
const hallSection = `<section class="gate on-night" id="hall" aria-labelledby="hallTitle">
<picture class="gate-door"><source media="(orientation:portrait)" srcset="/assets/hall/gate-tall.webp"><img src="/assets/hall/gate.webp" alt="" width="1800" height="1125" fetchpriority="high"></picture>
<div class="gate-words">
${b('p', 'المعرض', 'The Exhibition', 'class="label"')}
${b('h1', 'بابٌ يُفتح لكم.', 'A door opens for you.', 'class="title" id="hallTitle"')}
${b('p', 'قبّةٌ تحمل سماء عجمان كما كانت فجرَ يوم مولده، وأربعة أروقة تحتضن ساعات سموّه، لكلٍّ منها قوسُها وضوؤها. تمضي الجولة وحدها، ولكم أن تتوقّفوا أينما شئتم.', 'A dome that carries the sky over Ajman as it stood at dawn on the day he was born, and four galleries of his timepieces, each in its own arch and its own light. The tour leads by itself; stop wherever you wish.', 'class="body-2"')}
<button type="button" class="button gate-enter" id="hallEnter">${b('span', 'تفضّلوا', 'Welcome, come in')}</button>
<a class="link gate-alt" id="illustratedTour" href="#illustrated">${b('span', 'تفضّلوا إلى الجولة المصوّرة', 'Enter the illustrated tour')}${arrow}</a>
</div>
<div class="hall-room" id="hallRoom" role="dialog" aria-modal="true" aria-labelledby="hallTitle" data-lenis-prevent hidden>
<div class="hall-stage" id="hallStage" data-lenis-prevent></div>
<p class="hall-wait" role="status">${b('span', 'لحظات، ويُفتح الباب.', 'One moment, and the doors open.', 'class="w"')}${b('span', 'تعذّر فتح القاعة على هذا الجهاز. ساعات سموّه كلّها في صفحة المجموعة.', 'The hall could not be opened on this device. All his timepieces are on the Collection page.', 'class="s"')}<i aria-hidden="true"></i></p>
<div class="hall-top">
${named('hallClose', 'الخروج من القاعة', 'Leave the hall', icon('<path d="M6 6l12 12M18 6L6 18"/>'))}
<button type="button" id="hallMap" class="hall-key hall-map" aria-expanded="false" aria-controls="hallList">${b('span', 'الأروقة', 'The galleries')}</button>
<button type="button" id="hallGuide" class="hall-key hall-guide" aria-pressed="false" hidden>${b('span', 'الدليل الصوتي', 'Audio guide')}</button>
${named('hallFull', 'ملء الشاشة', 'Full screen', icon('<path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5"/>'), ' hidden')}
</div>
<nav class="hall-list" id="hallList" aria-label="أروقة القاعة" data-label-ar="أروقة القاعة" data-label-en="The galleries of the hall" hidden><ul id="hallHouses"></ul></nav>
<div class="hall-foot">
<div class="hall-words" aria-live="polite"><p class="maison" id="hallMaison"></p><p class="name" id="hallName"></p><p class="ref" id="hallRef"></p><button type="button" class="hall-detail" id="hallDetail" aria-expanded="false" aria-controls="hallFacts">${b('span', 'تفاصيل القطعة', 'The details')}<i aria-hidden="true">⌄</i></button><dl class="facts" id="hallFacts"></dl><p class="story" id="hallStory"></p><p class="seen" id="hallSeen"></p><button type="button" class="link" id="hallMore" hidden><span id="hallMoreText"></span>${arrow}</button></div>
<div class="hall-keys">
${named('hallPrev', 'القطعة السابقة', 'Previous piece', icon('<path d="M9 5l7 7-7 7"/>'), ' data-turn')}
${named('hallPlay', 'إيقاف الجولة', 'Pause the tour', '<span aria-hidden="true">❚❚</span>')}
${named('hallNext', 'القطعة التالية', 'Next piece', icon('<path d="M15 5l-7 7 7 7"/>'), ' data-turn')}
<span class="hall-n" id="hallCount" dir="ltr"></span>
${named('hallLevel', 'اعتدل بنظرك', 'Level my view', icon('<path d="M3 12h18M7 8l-4 4 4 4M17 8l4 4-4 4"/>'), ' data-level')}
</div>
${b('p', 'اسحب بالفأرة لتنظر حولك، وأدِر العجلة أو اضغط W و S لتمشي، و A و D لتلتفت، و Q و E لترفع نظرك أو تخفضه، و L لتعتدل. قِف أمام أيّ ساعة لتقرأ قصّتها.', 'Drag with the mouse to look around; scroll, or press W and S, to walk; A and D to turn; Q and E to look up or down; L to level your view. Stand before any watch to read its story.', 'class="hall-howto"')}
</div>
</div>
</section>`;
const exhibition = shell({
  page: 'exhibition', route: '/exhibition/',
  titleAr: 'المعرض | الشيخ عمّار بن حميد النعيمي', titleEn: 'The Exhibition | Sheikh Ammar bin Humaid Al Nuaimi',
  descAr: 'قاعةٌ تحت قبّة، وأربعة أروقة تضمّ ساعات سمو الشيخ عمّار بن حميد النعيمي.',
  main: `${hallSection}
<section class="hall on-night" id="exhibition" aria-labelledby="tourTitle">
${rosette('rosette-hall')}
<div class="hall-head">
${b('h2', 'قطعة. ولحظة تأمّل.', 'One piece. A moment to look.', 'class="title" id="tourTitle"')}
${b('p', 'ثلاث محطات، من شخصية الميناء إلى جرأة الحركة. تنقّل على مهل، واكتشف تفاصيل كلّ قطعةٍ متى شئت.', 'Three encounters, from the character of a dial to the daring of a movement. Move at your own pace, and open each timepiece whenever you wish.', 'class="body-2"')}
</div>
<div class="vitrine">
<figure><img id="tourImage" src="/assets/royal/rolex-daytona-6263-quraysh-hawk.webp" alt="" width="800" height="800"></figure>
<div class="placard">
<p class="chapter" id="tourChapter"></p>
<span class="maison" id="tourBrand"></span>
<h2 id="tourName"></h2>
<span class="ref" id="tourRef" dir="ltr"></span>
<p class="text" id="tourText"></p>
<button class="button" id="tourDetail">${b('span', 'تأمّل التفاصيل', 'Look closer')}</button>
</div>
</div>
<div class="hall-controls">
<button id="tourPrev">${b('span', 'المحطة السابقة', 'Previous')}</button>
<div class="hall-dots" id="tourDots"></div>
<span class="hall-count" id="tourCount" dir="ltr" role="status"></span>
<button id="tourNext">${b('span', 'المحطة التالية', 'Next')}</button>
<button id="tourPlay" aria-pressed="false">${b('span', 'جولة تلقائية', 'Guided tour')}</button>
<span class="guide" id="audioGuide"><button type="button" id="guideToggle" aria-pressed="false">${b('span', 'الدليل الصوتي', 'Audio guide')}</button></span>
</div>
<p class="guide-note" id="guideNote" role="status" aria-live="polite"></p>
<p class="center" style="margin-top:2.5rem"><a class="link" href="/collection/" style="color:var(--moon)">${b('span', 'المجموعة كاملة', 'The full collection')}${arrow}</a></p>
</section>
${illustrated}
<section class="crown-room on-night" id="crown" aria-labelledby="crownTitle">
<div class="inner center">
${b('p', 'قطع التاج', 'The Crown Pieces', 'class="label"')}
${b('h2', 'ستُّ قطع. كلٌّ منها واحدةٌ من قِلّة.', 'Six pieces. Each, one of not many.', 'class="title" id="crownTitle"')}
${b('p', 'لكلّ قطعةٍ هنا سرُّ ندرتها: بقاؤها عبر الزمن، أو الرمز الذي تحمله، أو تعقيدها الساعاتي، أو لمسات صانعها اليدوية، أو فنّها الزخرفي، أو كونها خاتمة طرازها.', 'Each is rare for a reason of its own: that it survived, the emblem it bears, its mechanism, the hand that made it, its art, or that it closed a chapter.', 'class="body-2" style="margin-inline:auto"')}
</div>
<ol class="crowns" id="crownPieces" aria-busy="true"></ol>
</section>
<section class="screening" id="film" aria-labelledby="filmTitle">
<div class="screen" id="screen">
<div class="frames" id="frames"></div>
<div class="screen-bar"><button id="screenPause" aria-pressed="false">${b('span', 'إيقاف مؤقت', 'Pause')}</button><div class="screen-progress" aria-hidden="true"><i id="screenProgress"></i></div><button id="screenStop">${b('span', 'إنهاء', 'End')}</button></div>
</div>
<div class="screen-caption">
${b('p', 'العرض', 'The Screening', 'class="label"')}
${b('h2', 'حين تستحق اللحظة أن تطول.', 'When a moment deserves to last.', 'class="title" id="filmTitle"')}
<p id="screenLine" aria-live="polite" data-ar="لقطاتٌ من حضور سموّه، وقطعٌ رافقته." data-en="Moments with His Highness, and the timepieces that accompanied him.">لقطاتٌ من حضور سموّه، وقطعٌ رافقته.</p>
<button class="screen-trigger" id="screenPlay"><span class="ring" aria-hidden="true"></span>${b('span', 'شاهد العرض', 'Watch the screening')}</button>
</div>
</section>`
});

// ————— His Highness —————
// Each row keeps its public source as provenance in this file; by the owner's direction
// (29 Sep 2026) no outbound link is rendered on the page.
const timeline = [
  [1969, 'النشأة في عجمان', 'Born in Ajman', '٣١ مارس — مولد سموّه في إمارة عجمان.', '31 March — His Highness was born in the Emirate of Ajman.', null],
  [1993, 'ولاية العهد', 'Crown Prince', '٩ أكتوبر — تولّي منصب ولي عهد إمارة عجمان.', '9 October — appointed Crown Prince of Ajman.', null],
  [2003, 'رئاسة المجلس التنفيذي', 'Chairing the Executive Council', 'بدء قيادة المجلس التنفيذي للإمارة.', 'Began leading the emirate’s Executive Council.', ['https://www.ammarbinhumaid.ae/en/biography/', 'السيرة الرسمية', 'Official biography']],
  [2024, 'رؤية عجمان ٢٠٣٠', 'Ajman Vision 2030', '٧ مارس — إطلاق رؤية عجمان ٢٠٣٠، بعد مشاركة أكثر من ٣٬٠٠٠ شخص في رسم أولوياتها المجتمعية والتنموية.', '7 March — launched Ajman Vision 2030, shaped by contributions from more than 3,000 people.', ['https://www.wam.ae/en/article/13sy4en-crown-prince-ajman-launches-ajman-vision-2030', 'وكالة أنباء الإمارات', 'Emirates News Agency']],
  [2026, 'برنامج عجمان للذكاء الاصطناعي', 'Ajman Artificial Intelligence Programme', '١٣ مايو — إطلاق البرنامج لتطوير الخدمات والقرار الحكومي، مع استهداف مئة مبادرة للذكاء الاصطناعي.', '13 May — launched to advance public services and government decisions, targeting one hundred AI initiatives.', ['https://www.wam.ae/en/article/c06xcpu-ammar-bin-humaid-chairs-executive-council-meeting', 'وكالة أنباء الإمارات', 'Emirates News Agency']],
  [2026, 'أجندة بلدية عجمان للمشاريع الثلاثين', 'Ajman Municipality AM30x30 Agenda', '٧ يوليو — إطلاق ثلاثين مشروعاً ضمن خمس حزم، بقيمة إجمالية ١٫٨ مليار درهم، لتطوير البنية التحتية وجودة الحياة.', '7 July — thirty projects in five packages, worth AED 1.8 billion in total, for infrastructure and quality of life.', ['https://www.wam.ae/en/article/c13o6u0-ammar-bin-humaid-launches-ajman-municipality', 'وكالة أنباء الإمارات', 'Emirates News Agency']]
];
const life = [
  ['falcon', [1600, 1000, 560], 1000, 1244, 'الصقارة', 'Falconry', 'سموّه يحمل صقراً تحت سماءٍ غائمة', 'His Highness with a falcon under a clouded sky'],
  ['snow', [1179, 800, 480], 800, 922, 'خلف العدسة', 'Behind the lens', 'سموّه يحمل آلة تصوير بين الجبال الثلجية', 'His Highness with a camera among snow-covered mountains'],
  ['camel', [1179, 800, 480], 800, 1000, 'في البرّ', 'In the desert', 'سموّه مع جملٍ في الصحراء', 'His Highness with a camel in the desert']
];
const lifeSection = `<section class="life night" aria-labelledby="lifeTitle">
<div class="inner center life-head">
${b('p', 'بعيداً عن الميناء', 'Beyond the dial', 'class="label"')}
${b('h2', 'حياةٌ أوسع من أن تُقاس بساعة.', 'A life wider than any watch can measure.', 'class="title" id="lifeTitle"')}
</div>
<div class="life-grid">
${life.map(([n, ws, w, h, ar, en, altAr, altEn]) => `<figure class="life-${n} reveal"><div class="life-frame">${official(n, ws, w, h, altAr, altEn, '(max-width: 760px) 92vw, 31vw')}</div><figcaption>${b('span', ar, en)}</figcaption></figure>`).join('\n')}
</div>
<p class="life-credit">${b('span', 'الصور من المعرض الرسمي لسموّه', 'Photographs from His Highness’s official gallery')} <a class="link" href="https://www.ammarbinhumaid.ae/en/media-gallery-photos" target="_blank" rel="noopener"><span dir="ltr" lang="en">ammarbinhumaid.ae</span></a></p>
</section>`;
const highness = shell({
  page: 'biography', route: '/his-highness/',
  titleAr: 'سمو الشيخ عمّار بن حميد النعيمي', titleEn: 'His Highness | Sheikh Ammar bin Humaid Al Nuaimi',
  descAr: 'سيرة سمو الشيخ عمّار بن حميد النعيمي، ولي عهد عجمان ورئيس المجلس التنفيذي.',
  main: `<section class="portrait-hero" id="biography" aria-labelledby="bioTitle">
<figure><picture><source type="image/avif" srcset="/images/sheikh/v/sheikh-portrait-1-420.avif 420w, /images/sheikh/v/sheikh-portrait-1-840.avif 840w" sizes="(max-width: 979px) 100vw, 50vw"><img src="/images/sheikh/sheikh-portrait-1.webp" srcset="/images/sheikh/v/sheikh-portrait-1-420.webp 420w, /images/sheikh/sheikh-portrait-1.webp 840w" sizes="(max-width: 979px) 100vw, 50vw" alt="سمو الشيخ عمّار بن حميد النعيمي" data-alt-ar="سمو الشيخ عمّار بن حميد النعيمي" data-alt-en="His Highness Sheikh Ammar bin Humaid Al Nuaimi" width="840" height="1280" fetchpriority="high"></picture></figure>
<div class="words">
${b('p', 'سمو الشيخ', 'His Highness', 'class="label"')}
${b('h1', 'سمو الشيخ عمّار<br>بن حميد النعيمي', 'His Highness Sheikh Ammar<br>bin Humaid Al\u00a0Nuaimi', 'class="display" id="bioTitle"')}
${b('p', 'ولي عهد عجمان · رئيس المجلس التنفيذي', 'Crown Prince of Ajman · Chairman of the Executive Council', 'class="role"')}
${b('p', 'وُلد في عجمان في ٣١ مارس ١٩٦٩. تلقّى تعليمه في مدارس الإمارة، والتحق بالدفعة الأولى من كلية الشرطة، ثم واصل التدريب المتخصص في المملكة المتحدة.', 'Born in Ajman on 31 March 1969. Educated in the emirate, he joined the first cohort of the Police College and later undertook specialist training in the United Kingdom.', 'class="body-2"')}
</div>
</section>
<section class="section stone center" aria-label="الوقت والقيادة" data-label-ar="الوقت والقيادة" data-label-en="Time and leadership">
<div class="inner center">
${b('p', 'الوقت والقيادة', 'Time and leadership', 'class="label"')}
<figure class="epigraph">
<p class="verse" lang="ar" dir="rtl">الوقتُ انعكاسٌ للقيادة<br>والانضباط والوعي الراقي.</p>
<p class="verse-rendering" lang="en" dir="ltr">Time is a reflection of leadership,<br>of discipline, and of a refined awareness.</p>
${b('figcaption', 'تأمّلٌ من المتحف، لا قولٌ منسوبٌ إلى سموّه.', 'A reflection by the museum, not a quotation of His Highness.', 'class="epigraph-note"')}
</figure>
</div>
</section>
${lifeSection}
<section class="section" aria-labelledby="royalChaptersTitle">
<div class="inner center">
${b('p', 'السيرة والإرث', 'Life and heritage', 'class="label"')}
${b('h2', 'مكانٌ، وسيرة، وشغفٌ يدوم.', 'A place. A life. A lasting interest.', 'class="title" id="royalChaptersTitle"')}
</div>
<div class="records">
<article>${b('span', '١', '01', 'class="index" aria-hidden="true"')}${b('h3', 'التعلّم والخدمة', 'Learning and service')}${b('p', 'من مدارس عجمان إلى الدفعة الأولى من كلية الشرطة، وفيها نال المركز الأول في الرماية وفي الفروسية، ثم التدريب المتخصص في المملكة المتحدة؛ محطاتٌ تسبق مسيرة سموّه في الخدمة العامة.', 'Schools in Ajman, the inaugural Police College cohort, where he came first in both shooting and equestrianism, then specialist training in the United Kingdom: an education preceding a life of public service.')}</article>
<article>${b('span', '٢', '02', 'class="index" aria-hidden="true"')}${b('h3', 'إرثٌ حيّ', 'A living heritage')}${b('p', 'تُوثّق السيرة الرسمية اهتمام سموّه بالفروسية والصقارة؛ حضورٌ للتراث الإماراتي في الممارسة، إلى جانب اهتمامه بالرياضة المعاصرة.', 'The official biography records his interest in horsemanship and falconry: Emirati heritage in practice, alongside contemporary sport.')}</article>
<article>${b('span', '٣', '03', 'class="index" aria-hidden="true"')}${b('h3', 'عينٌ تعرف الإتقان', 'An eye for craft')}${b('p', 'وتسجّل السيرة ذاتها اهتمامه بالساعات وبدقّة إتقانها. ومن هنا تمضي الزيارة إلى الموانئ والعيارات، وإلى اللمسات الأخيرة التي تمنح كلّ ساعةٍ هويّتها. ذائقةٌ يعرفها أهل الخبرة ويقدّرونها.', 'The same biography records an interest in horology and craftsmanship. From here the visit continues through dials, movements and the details that give each timepiece its identity. A discernment that connoisseurs of the craft recognise.')}</article>
</div>
</section>
<section class="section white" aria-labelledby="milestonesTitle">
<div class="inner center">
${b('p', 'محطات في المسيرة', 'Milestones', 'class="label"')}
${b('h2', 'من الجذور، إلى المستقبل.', 'Rooted in heritage. Looking ahead.', 'class="title" id="milestonesTitle"')}
</div>
<ol class="timeline bio-timeline">
${timeline.map(([year, tAr, tEn, pAr, pEn, src]) => `<li><time datetime="${year}" data-year="${year}">${arabicDigits(year)}</time><div>${b('h3', tAr, tEn)}${b('p', pAr, pEn)}</div></li>`).join('\n')}
</ol>
</section>`
});

// ————— Watchmaking —————
// From the outside in, in plain words: what it is, then what it does for the wearer. Each of
// these is a real object on the 3D watch, and its name is written on it there.
// Watch words that reached Europe through Arabic. Each was checked in dictionaries
// (Merriam-Webster, CNRTL, Larousse, the Académie française); the last card's two stars
// stood above Ajman at first light on 31 March 1969, the day His Highness was born.
const lexicon = [
  ['قالب', 'qālib', 'كاليبر', 'Calibre', 'القالب ما يُصبّ فيه المعدن. أصلها يوناني، ومن العربية بلغت الفرنسية، ثم صارت اسماً لحركة الساعة.', 'Qālib is the mould into which metal is poured. Greek in origin, the word passed through Arabic into French, and came to name a movement.', 'fp-journe-chronographe-fb'],
  ['قيراط', 'qīrāṭ', 'قيراط', 'Carat', 'وزنٌ صغير على قدر حبّة الخرّوب، أخذته العربية عن اليونانية وأعطته أوروبا، وبه يُعرف اليوم عيار الذهب ووزن الأحجار.', 'A small weight, the seed of the carob. Arabic took the word from Greek and gave it to Europe, where it measures gold and gemstones.', 'rolex-day-date-18239-coral-red'],
  ['صفر', 'ṣifr', 'أرقام الميناء', 'Cipher', 'الصفر في العربية هو الخالي. حملت أوروبا الكلمة مع الأرقام، فصارت في الفرنسية اسماً لكل رقمٍ على الميناء.', 'Ṣifr means empty, and so zero. Europe took the word with the numerals; in French it became <i>chiffre</i>, any figure on a dial.', 'audemars-piguet-royal-oak-flying-tourbillon-salmon-26530ti'],
  ['لازورد', 'lāzaward', 'اللازوردي', 'Azure', 'حجرٌ أزرق جاء اسمه من الفارسية إلى العربية، ثم إلى اللاتينية والفرنسية، فبقي اللون في اللغة بعد أن غاب الحجر.', 'The blue stone, lapis lazuli. Its name came from Persian into Arabic, then Latin and French, where the colour outlived the stone.', 'patek-philippe-perpetual-calendar-5271p-blue-sapphire'],
  ['سمت الرأس', 'samt ar-raʾs', 'السمت', 'Zenith', 'النقطة التي تعلو الرأس في السماء. أخذ النسّاخ اللاتين من العبارة كلمة «سمت»، وأخطؤوا في رسمها، فكانت «زينيث».', 'The point of the sky directly overhead. Latin scribes kept one word of the Arabic phrase, <i>samt</i>, and misread it into zenith.'],
  ['السموت', 'as-sumūt', 'الاتجاه', 'Azimuth', 'جمع سَمْت، وهو الطريق والجهة. وبه يُقاس موضع الشمس والنجوم على دائرة الأفق.', 'The plural of <i>samt</i>, a way or direction. It gives the bearing of the sun or a star, measured round the horizon.'],
  ['الطائر والواقع', 'aṭ-ṭāʾir · al-wāqiʿ', 'النسران', 'Altair and Vega', 'النسر الطائر والنسر الواقع: نجمان سمّاهما العرب، وبقي من كل اسمٍ نصفه الثاني. وكلاهما كان فوق عجمان عند أول ضوءٍ يوم مولد سموّه.', 'The flying eagle and the falling eagle: two stars the Arabs named, of which Europe kept the second half of each. Both stood above Ajman at first light on the day His Highness was born.']
];
const lexiconSection = `<section class="section" id="lexicon" aria-labelledby="lexTitle">
<div class="inner center">
${b('p', 'معجم الساعات', 'A watch lexicon', 'class="label"')}
${b('h2', 'كلماتٌ مرّت بالعربية.', 'Words that came through Arabic.', 'class="title" id="lexTitle"')}
${b('p', 'بعض ما يُقال اليوم عن الساعات والسماء وصل إلى أوروبا على لسانٍ عربي.', 'Some of the words used today for watches and for the sky reached Europe on an Arabic tongue.', 'class="body-2" style="margin-inline:auto"')}
</div>
<ul class="lexicon">
${lexicon.map(([word, rom, ar, en, pAr, pEn, slug]) => `<li><p class="lex-word" lang="ar" dir="rtl">${word}</p><p class="lex-rom" lang="ar-Latn" dir="ltr">${rom}</p>${b('h3', ar, en)}${b('p', pAr, pEn)}${slug ? `<button type="button" class="lex-watch" data-watch="${slug}"><img src="/assets/royal/v/${slug}-400.webp" alt="سمو الشيخ عمّار بن حميد النعيمي مرتديًا إحدى ساعاته" data-alt-ar="سمو الشيخ عمّار بن حميد النعيمي مرتديًا إحدى ساعاته" data-alt-en="His Highness wearing one of his timepieces" width="400" height="400" loading="lazy">${b('span', 'من ساعات سموّه', 'Among his watches')}</button>` : ''}</li>`).join('\n')}
</ul>
</section>`;

const anatomy = [
  ['الحزام', 'Strap', 'يُحيط بالمعصم ويُكمل شخصية الساعة. وهو هنا من جلد التمساح الأزرق، بخياطةٍ على حافّتيه.', 'It holds the watch to the wrist. Here it is blue alligator leather, stitched along both edges.', 'strap'],
  ['العروات', 'Lugs', 'الأذرع الأربع الممتدّة من العلبة، وبينها يُثبَّت الحزام أو السوار. ومن انحنائها يأتي استقرار الساعة على المعصم.', 'The four horns that reach out from the case and grip the strap. Their curve is what lets a watch sit close to the wrist.', 'lugs'],
  ['العلبة', 'Case', 'تحتضن الحركة وتحميها من الماء والغبار والصدمات. تأتي من الفولاذ أو الذهب أو التيتانيوم أو السيراميك، بل من الياقوت أيضاً.', 'The body of the watch. It guards the movement from water, dust and knocks, and may be steel, gold, titanium, ceramic, even sapphire.', 'case'],
  ['الإطار', 'Bezel', 'الحلقة التي تحيط بالزجاج. قد تكون دوّارة، وقد تحمل مقياساً يتيح قراءة السرعة أو توقيتٍ ثانٍ.', 'The ring around the glass. It may turn, or carry a scale for reading speed or a second time zone.', 'bezel'],
  ['زجاج الياقوت', 'Sapphire crystal', 'الزجاج الشفاف فوق الميناء، من زجاج الياقوت (السافير). لا يكاد يخدشه شيءٌ أقلّ صلابةً من الألماس.', 'The clear glass over the dial, made of sapphire. Very little short of a diamond will scratch it.', 'crystal'],
  ['الميناء', 'Dial', 'وجه الساعة وعنوان شخصيتها، وعليه الأرقام والمؤشرات والعدّادات والنوافذ.', 'The face of the watch, where everything is read: numerals, markers, counters and windows.', 'dial'],
  ['العقارب', 'Hands', 'القصير للساعات، والطويل للدقائق، والنحيل للثواني. وهي هنا تمشي على توقيت عجمان.', 'The short one for hours, the long one for minutes, the slender one for seconds. Here they keep Ajman time.', 'hands'],
  ['تاج التعبئة', 'Crown', 'الزرّ المستدير على جانب العلبة. تُديره لتعبئة النابض، وتسحبه لضبط الوقت.', 'The round knob at the side. Turn it to wind the watch; pull it out to set the time.', 'crown'],
  ['الأزرار', 'Pushers', 'زرّان على جانبي التاج: الأول يبدأ القياس ويوقفه، والثاني يعيده إلى الصفر.', 'Two buttons, above and below the crown. One starts and stops the chronograph; the other returns it to zero.', 'pushers'],
  ['أطوار القمر', 'Moon phase', 'نافذةٌ تتبع القمر كما هو في السماء: هلالاً، فبدراً، ثم يغيب. وهذا هو قمر الليلة.', 'A window that shows the moon as it stands in the sky, from crescent to full and back again. This is tonight’s moon.', 'moon'],
  ['عدّاد الدقائق', 'Minute counter', 'ميناءٌ فرعيّ يسجّل الدقائق المنقضية أثناء القياس، حتى ثلاثين دقيقة.', 'A small dial that counts the minutes while you time something, up to thirty.', 'counters'],
  ['العيار', 'Calibre', 'الحركة بأكملها، ومنها تستمدّ الساعة حياتها. وما تراه هنا هو تروسها التي تنقل الطاقة من النابض إلى العقارب.', 'The whole movement: the engine of the watch. What you see here are the wheels that carry power from the spring to the hands.', 'calibre'],
  ['برميل النابض', 'Mainspring barrel', 'خزّان الطاقة. في داخله نابضٌ ملفوف ينبسط على مهل، فيمدّ الحركة بالطاقة أياماً.', 'The power store. Inside is a coiled spring that unwinds slowly and drives the watch for days.', 'barrel'],
  ['نظام الإفلات', 'Escapement', 'يُطلق طاقة النابض دفعةً بعد دفعة، لا مرّةً واحدة. ومنه يأتي صوت «التكتكة».', 'It lets the spring’s power out in small, even steps instead of all at once. This is where the tick comes from.', 'escapement'],
  ['عجلة التوازن', 'Balance wheel', 'قلب الساعة النابض. تتأرجح ثماني مرّاتٍ في الثانية، ومعها نابضٌ أدقّ من الشعرة، فتنتظم بها دقّة الساعة.', 'The heart of the watch. It swings back and forth, eight beats a second, with a spring finer than a hair, and so keeps the time.', 'balance'],
  ['التوربيون', 'Tourbillon', 'قفصٌ صغير يدور حول محوره مرّةً كلّ دقيقة حاملاً عجلة التوازن، ليعوّض أثر الجاذبية.', 'A cage that turns the whole heart once a minute, so that gravity never pulls it to one side for long.', 'tourbillon'],
  ['الجسور والجواهر', 'Bridges & jewels', 'الجسور تُثبّت التروس في مواضعها. والنقاط الحمراء جواهر من الياقوت، تدور عليها المحاور بأقلّ احتكاك.', 'The bridges hold the wheels in place. The red points are ruby jewels: the pivots turn in them without wearing.', 'bridges'],
  ['الدوّار', 'Rotor', 'ثِقلٌ من الذهب يدور مع حركة المعصم، فيعبّئ النابض تلقائياً.', 'A gold weight that swings whenever your hand moves, and winds the watch by itself.', 'rotor'],
  ['مُكرِّر الدقائق', 'Minute repeater', 'مطرقتان دقيقتان تطرقان جرسين من الفولاذ، فيصير الوقت نغماً: الساعات، فالأرباع، فالدقائق.', 'Two tiny hammers strike two steel wires, and you hear the time: first the hours, then the quarters, then the minutes.', 'repeater']
];
// Parts visible only from the caseback; clicking one of these flips the stage.
const BACK_PARTS = new Set(['calibre', 'escapement', 'balance', 'barrel', 'rotor', 'bridges', 'tourbillon', 'repeater']);
const complications = [
  ['chronograph', 'CH', 'الكرونوغراف', 'Chronograph', 'يقيس الأزمنة القصيرة بينما تواصل الساعة عرض الوقت. ضغطةٌ تبدأ القياس، وضغطةٌ توقفه، وثالثةٌ تعيد العقارب إلى الصفر.', 'A stopwatch inside the watch. One press starts it, another stops it, a third returns it to zero, while the time runs on undisturbed.'],
  ['tourbillon', 'TB', 'التوربيون', 'Tourbillon', 'قفصٌ دوّار يحمل عجلة التوازن ونظام الإفلات. كانت الساعة تتأخّر أو تتقدّم بحسب وضعها، فابتُكر التوربيون ليعوّض هذا الأثر بدورانه المستمر.', 'A cage that turns the whole heart of the watch. A watch gains or loses with the way it lies; the tourbillon keeps turning it, so the errors even out.'],
  ['dual-time', 'DT', 'التوقيت المزدوج وGMT', 'Dual Time & GMT', 'منطقتان زمنيتان في ساعةٍ واحدة: حيث أنت، وحيث أهلك. وفي GMT عقربٌ إضافي يُتمّ دورته كلّ أربعٍ وعشرين ساعة.', 'Two times in one watch: where you are, and where home is. A GMT adds a hand that goes round once in twenty-four hours.', ['على المعصم', 'On the wrist', 'أثناء السفر، اقرأ التوقيت المحلي والتوقيت في عجمان معاً، دون إعادة ضبط الساعة.', 'While travelling, read local time and the time in Ajman together, without resetting the watch.']],
  ['perpetual-calendar', 'PC', 'التقويم الدائم', 'Perpetual Calendar', 'يحفظ أطوال الشهور كلّها، ومعها فبراير والسنة الكبيسة. ما دامت الساعة تعمل، بقي التاريخ صحيحاً.', 'It knows which months have thirty days and which thirty-one, and it knows February and the leap year. While the watch runs, the date is right.'],
  ['minute-repeater', 'MR', 'مُكرِّر الدقائق', 'Minute Repeater', 'من أرفع التعقيدات الساعاتية. يدقّ الوقت عند الطلب: الساعات، ثم الأرباع، ثم الدقائق، بمطارق دقيقة داخل العلبة.', 'A watch you can hear. Ask it the time and it chimes: the hours, then the quarters, then the minutes, on tiny gongs inside the case.'],
  ['rattrapante', 'RT', 'كرونوغراف الثواني المنقسمة (راترابانت)', 'Split-seconds Chronograph / Rattrapante', 'عقربا ثوانٍ متراكبان. يتوقّف أحدهما لقراءة زمن الأول، ويواصل الثاني حتى يصل الأخير.', 'Two seconds hands, one above the other. Stop one to read the first finisher’s time; the other runs on for the next.'],
  ['world-time', 'WT', 'التوقيت العالمي', 'World Time', 'حلقةٌ بأسماء المدن حول الميناء، وأخرى من أربعٍ وعشرين ساعة، تتيحان قراءة الوقت في أنحاء العالم في نظرةٍ واحدة.', 'City names around the dial, beside a ring of twenty-four hours. One glance shows the time across the world.'],
  ['flyback', 'FB', 'كرونوغراف فلاي باك', 'Flyback Chronograph', 'ضغطةٌ واحدة تعيد العقرب إلى الصفر وتُطلقه من جديد في اللحظة نفسها، من دون إيقافه أولاً.', 'One press is enough: the hand flies back to zero and starts again at once, without being stopped.'],
  ['moon-phase', 'MP', 'مؤشر أطوار القمر', 'Moon-phase Indication', 'قرصٌ يدور خلف نافذةٍ على الميناء، فيكتمل عليه القمر ويغيب مع قمر السماء.', 'A small moon on the dial that waxes and wanes with the one in the sky, on a disc turning behind a window.']
];
const records = [
  ['المرجع', 'Reference', 'رقم الطراز لدى الدار. به تُعرف النسخة على وجه الدقّة.', 'The maker’s own number for the model. It tells you exactly which version this is.'],
  ['مادة العلبة', 'Case material', 'المعدن أو المادة التي شُكّلت منها العلبة، ومنها وزن الساعة وملمسها على المعصم.', 'What the body of the watch is made of. It decides how heavy it is, and how it feels.'],
  ['أبعاد العلبة', 'Case dimensions', 'عرض العلبة بالمليمتر، ومنه حضور الساعة على المعصم.', 'The width of the watch in millimetres. It tells you how it will look on the wrist.'],
  ['العيار / الحركة', 'Calibre / movement', 'اسم الحركة التي تنبض داخل العلبة، أو رقمها.', 'The name or number of the engine inside.'],
  ['احتياطي الطاقة', 'Power reserve', 'المدّة التي تواصل فيها الساعة عملها بعد تعبئتها كاملةً، وهي بعيدة عن المعصم.', 'How long it keeps running, once fully wound, if you set it down.'],
  ['التعقيدات', 'Complications', 'كلّ وظيفةٍ في الساعة تتجاوز عرض الوقت.', 'Everything the watch does beyond showing the time.']
];
// ————— the anatomy stage: a still illustration, not any one maison's watch, that
// turns to its caseback for the six parts you can only see there. Pure line art —
// no library, no engine, the same technique as the live dial above it. —————
const polar = (cx, cy, r, deg) => { const a = (deg - 90) * Math.PI / 180; return [(cx + r * Math.cos(a)).toFixed(1), (cy + r * Math.sin(a)).toFixed(1)]; };
const dialTicks = Array.from({ length: 12 }, (_, i) => {
  const [x1, y1] = polar(200, 200, 138, i * 30), [x2, y2] = polar(200, 200, i % 3 === 0 ? 122 : 128, i * 30);
  return `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke-width="${i % 3 === 0 ? 2 : 1}"/>`;
}).join('');
const bezelTicks = Array.from({ length: 60 }, (_, i) => {
  const [x1, y1] = polar(200, 200, 176, i * 6), [x2, y2] = polar(200, 200, i % 5 ? 182 : 186, i * 6);
  return `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke-width="${i % 5 ? .5 : 1.3}"/>`;
}).join('');
// N°1–N°12: numbered hotspots pinned to each part's place on the drawing
const HOTSPOTS = { case: [62, 330], bezel: [72, 72], crystal: [138, 124], dial: [200, 300], hands: [176, 168], crown: [356, 200],
  calibre: [200, 336], escapement: [196, 246], balance: [138, 262], barrel: [262, 146], rotor: [286, 214], bridges: [158, 108] };
const hotspots = front => anatomy.map(([ar, en, , , part], i) => ({ part, i })).filter(({ part }) => HOTSPOTS[part] && BACK_PARTS.has(part) !== front)
  .map(({ part, i }) => { const [x, y] = HOTSPOTS[part]; return `<g class="hotspot" data-part="${part}" data-n="${i + 1}" transform="translate(${x} ${y})"><circle class="hot-hit" r="24"/><circle class="hot-dot" r="12"/><text y="4.5" data-num="${i + 1}">${i + 1}</text></g>`; }).join('');
const stageFace = (side) => {
  const front = side === 'front';
  const body = front ? `
<g class="part" data-part="crystal"><circle cx="200" cy="200" r="150" fill="url(#sheen)" stroke="none"/></g>
<g class="part" data-part="bezel"><circle cx="200" cy="200" r="179" stroke-width="1" opacity=".8"/>${bezelTicks}</g>
<g class="part" data-part="dial"><circle cx="200" cy="200" r="150" fill="var(--night)" stroke-width="1"/>${dialTicks}</g>
<g class="part" data-part="hands">
  <line x1="200" y1="200" x2="163" y2="150" stroke-width="4" stroke-linecap="round"/>
  <line x1="200" y1="200" x2="237" y2="118" stroke-width="2.6" stroke-linecap="round"/>
  <circle cx="200" cy="200" r="4" fill="currentColor" stroke="none"/>
</g>
<g class="part" data-part="crown">
  <rect x="345" y="188" width="20" height="24" rx="3"/>
  <rect x="336" y="150" width="14" height="20" rx="2.5"/>
  <rect x="336" y="230" width="14" height="20" rx="2.5"/>
</g>` : `
<g class="part" data-part="calibre"><circle cx="200" cy="200" r="150" fill="var(--night-2)" stroke-width="1"/></g>
<g class="part" data-part="bridges">
  <path d="M96 150 A150 150 0 0 1 232 92" fill="none" stroke-width="10" opacity=".85"/>
  <path d="M120 292 A150 150 0 0 0 300 230" fill="none" stroke-width="10" opacity=".85"/>
  <circle cx="118" cy="146" r="4" fill="#b5493f" stroke="none"/><circle cx="200" cy="96" r="4" fill="#b5493f" stroke="none"/>
  <circle cx="145" cy="284" r="4" fill="#b5493f" stroke="none"/><circle cx="288" cy="236" r="4" fill="#b5493f" stroke="none"/>
</g>
<g class="part" data-part="rotor"><path d="M200 200 L200 62 A138 138 0 0 1 319 268 Z" opacity=".55"/><circle cx="200" cy="200" r="6" fill="currentColor" stroke="none"/></g>
<g class="part" data-part="balance">
  <circle cx="140" cy="260" r="30" stroke-width="1.4"/>
  <line x1="140" y1="230" x2="140" y2="290" stroke-width="1"/><line x1="110" y1="260" x2="170" y2="260" stroke-width="1"/>
  <path d="M140 260 m-16 0 a16 16 0 1 1 32 0" fill="none" stroke-width=".8" opacity=".7"/>
</g>
<g class="part" data-part="escapement"><path d="M182 232 q-10 14 2 26 q16 8 24 -6 q-14 4 -20 -6 q-6 -10 -6 -14z" opacity=".85"/></g>
<g class="part" data-part="barrel">
  <circle cx="262" cy="146" r="28" stroke-width="1.2"/>
  <circle cx="262" cy="146" r="19" stroke-width=".7" opacity=".7"/><circle cx="262" cy="146" r="10" stroke-width=".7" opacity=".7"/>
</g>`;
  return `<svg class="face ${front ? 'front' : 'back'}" viewBox="0 0 400 400" fill="none" stroke="#d8bd8a" aria-hidden="true">${front ? '<defs><radialGradient id="sheen" cx="35%" cy="30%" r="75%"><stop offset="0%" stop-color="#3a362d" stop-opacity=".35"/><stop offset="60%" stop-color="#3a362d" stop-opacity="0"/></radialGradient></defs>' : ''}
<circle class="part" data-part="case" cx="200" cy="200" r="192" stroke-width="6"/>
${body}
<g class="hotspots">${hotspots(front)}</g>
</svg>`;
};
const watchStage = `<div class="stage" id="watchStage" data-lenis-prevent><div class="stage-inner" id="stageInner">${stageFace('front')}${stageFace('back')}</div></div>`;
// ————— the time machine: one watch, drawn once —————
// Ticks at 28,800 vph in Ajman time until a hand touches it; then the crown sets the
// hands through the years the models in the collection were introduced (1937→2026).
// Pure SVG. Required ids: #hourHand #minuteHand #secondHand #yearWindow #crown #eraHand.
const tmPolar = (r, deg, cx = 200, cy = 200) => { const a = (deg - 90) * Math.PI / 180; return [+(cx + r * Math.cos(a)).toFixed(2), +(cy + r * Math.sin(a)).toFixed(2)]; };
const tmArc = (r, d1, d2) => { const [x1, y1] = tmPolar(r, d1), [x2, y2] = tmPolar(r, d2); return `M${x1} ${y1}A${r} ${r} 0 0 1 ${x2} ${y2}`; };
const tmLine = (r1, r2, deg, w, extra = '') => { const [x1, y1] = tmPolar(r1, deg), [x2, y2] = tmPolar(r2, deg); return `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke-width="${w}"${extra}/>`; };
const tmSunburst = Array.from({ length: 144 }, (_, i) => tmLine(8, 158, i * 2.5, .5)).join('');
const tmRings = Array.from({ length: 12 }, (_, i) => `<circle cx="200" cy="200" r="${38 + i * 10}" stroke-width=".35"/>`).join('');
const tmTrack = Array.from({ length: 60 }, (_, i) => tmLine(i % 5 ? 170 : 166, 176, i * 6, i % 5 ? .6 : 1.4)).join('');
const tmIndices = Array.from({ length: 12 }, (_, i) => {
  if (i === 0) return [-4.2, 4.2].map(d => { const [x, y] = tmPolar(141, d); return `<rect x="${x - 3}" y="${y - 12}" width="6" height="24" rx="1" transform="rotate(${d} ${x} ${y})"/>`; }).join('');
  if (i === 3) return ''; // the crown side stays clear
  if (i === 6) return ''; // the year aperture sits at six
  if (i === 9) return ''; // the era register sits at nine
  const [x, y] = tmPolar(141, i * 30); return `<rect x="${x - 3}" y="${y - 12}" width="6" height="24" rx="1" transform="rotate(${i * 30} ${x} ${y})"/>`;
}).join('');
const TM_DECADES = [1930, 1940, 1950, 1960, 1970, 1980, 1990, 2000, 2010, 2020];
const tmEraTicks = TM_DECADES.map((_, i) => { const d = -120 + i * (240 / 9); const [x1, y1] = tmPolar(22, d, 124, 200), [x2, y2] = tmPolar(28, d, 124, 200); return `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke-width="${i % 2 ? .6 : 1.1}"/>`; }).join('');
const tmDigits = [0, 1, 2, 3].map(c => `<g class="tm-digit" data-col="${c}" transform="translate(0 0)">${Array.from({ length: 10 }, (_, d) => `<text x="${170 + c * 20}" y="${282 + d * 34}" data-d="${d}">${d}</text>`).join('')}</g>`).join('');
const tmKnurl = Array.from({ length: 14 }, (_, i) => `<line x1="398" x2="428" y1="${176 + i * 4}" y2="${176 + i * 4}"/>`).join('');
const timeMachineSVG = `<svg class="tm-watch" id="timeMachine" viewBox="0 0 440 400" role="slider" tabindex="0" aria-valuemin="1930" aria-valuemax="2026" aria-valuenow="2026" aria-label="آلة الزمن — أدِر التاج لتختار عاماً" data-label-ar="آلة الزمن — أدِر التاج لتختار عاماً" data-label-en="The time machine — turn the crown to choose a year">
<defs>
<linearGradient id="tmMetal" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#8a7046"/><stop offset=".45" stop-color="#e6cf9f"/><stop offset=".55" stop-color="#b8975f"/><stop offset="1" stop-color="#5d4a2c"/></linearGradient>
<radialGradient id="tmDialFill" cx="42%" cy="36%" r="70%"><stop offset="0" stop-color="#23201b"/><stop offset=".7" stop-color="#121110"/><stop offset="1" stop-color="#0b0a09"/></radialGradient>
<radialGradient id="tmGlass" cx="30%" cy="22%" r="60%"><stop offset="0" stop-color="#fff" stop-opacity=".09"/><stop offset=".5" stop-color="#fff" stop-opacity="0"/></radialGradient>
<clipPath id="tmDialClip"><circle cx="200" cy="200" r="158"/></clipPath>
<clipPath id="tmYearClip"><rect x="160" y="258" width="80" height="32" rx="2"/></clipPath>
<clipPath id="tmCrownClip"><rect x="396" y="176" width="34" height="48" rx="6"/></clipPath>
</defs>
<g class="tm-crown" id="crown">
<rect class="tm-stem" x="386" y="192" width="16" height="16" fill="url(#tmMetal)"/>
<rect x="396" y="176" width="34" height="48" rx="6" fill="url(#tmMetal)"/>
<g clip-path="url(#tmCrownClip)" stroke="#3b2f1c" stroke-width="1.2" opacity=".75"><g class="tm-knurl" id="tmKnurl">${tmKnurl}</g></g>
<rect class="tm-crown-hit" x="374" y="150" width="66" height="100" fill="transparent" stroke="none"/>
</g>
<circle cx="200" cy="200" r="194" fill="url(#tmMetal)"/>
<path class="tm-groove" d="${tmArc(186, 232, 292)}" fill="none" stroke="#3b2f1c" stroke-width="7" stroke-linecap="round" opacity=".55"/>
<circle cx="200" cy="200" r="186" fill="#16140f"/>
<g class="tm-track" stroke="#d8bd8a" opacity=".85">${tmTrack}</g>
<circle cx="200" cy="200" r="160" fill="url(#tmDialFill)"/>
<g class="tm-guilloche" clip-path="url(#tmDialClip)" stroke="var(--era-line, #d8bd8a)" opacity=".16">${tmSunburst}${tmRings}</g>
<g class="tm-indices" fill="url(#tmMetal)">${tmIndices}</g>
<text class="tm-mono" x="200" y="104" text-anchor="middle">ع</text>
<g class="tm-era-register" stroke="#d8bd8a" fill="none"><circle cx="124" cy="200" r="30" stroke-width=".8" opacity=".6"/>${tmEraTicks}<g id="eraHand"><line x1="124" y1="200" x2="124" y2="176" stroke-width="1.6" stroke-linecap="round"/><circle cx="124" cy="200" r="3" fill="#d8bd8a" stroke="none"/></g></g>
<rect x="156" y="254" width="88" height="40" rx="3" fill="url(#tmMetal)"/>
<rect x="160" y="258" width="80" height="32" rx="2" fill="#f3efe7"/>
<g class="tm-year" id="yearWindow" clip-path="url(#tmYearClip)">${tmDigits}</g>
<g id="hourHand" class="tm-hand"><polygon points="200,214 193,200 200,108 207,200" fill="url(#tmMetal)"/></g>
<g id="minuteHand" class="tm-hand"><polygon points="200,218 196,200 200,58 204,200" fill="url(#tmMetal)"/></g>
<g id="secondHand" class="tm-hand"><line x1="200" y1="238" x2="200" y2="52" stroke="#f3efe7" stroke-width="1.1"/><circle cx="200" cy="228" r="4.5" fill="#f3efe7"/></g>
<circle cx="200" cy="200" r="6" fill="url(#tmMetal)"/><circle cx="200" cy="200" r="2" fill="#16140f"/>
<circle cx="200" cy="200" r="160" fill="url(#tmGlass)" pointer-events="none"/>
<g class="tm-slide" id="tmSlide"><g class="tm-slide-knob"><rect x="${tmPolar(186, 288)[0] - 7}" y="${tmPolar(186, 288)[1] - 15}" width="14" height="30" rx="5" fill="url(#tmMetal)" stroke="#3b2f1c" stroke-width="1.1" transform="rotate(18 ${tmPolar(186, 288).join(' ')})"/><line x1="${tmPolar(181, 288)[0]}" y1="${tmPolar(181, 288)[1]}" x2="${tmPolar(191, 288)[0]}" y2="${tmPolar(191, 288)[1]}" stroke="#3b2f1c" stroke-width="1.2"/></g>
<path class="tm-slide-hit" d="${tmArc(186, 226, 298)}" fill="none" stroke="transparent" stroke-width="34" stroke-linecap="round"/></g>
</svg>`;

// ————— inside the watch: the page's own scroll turns, opens and closes the 3D study watch —————
// Shown only where the 3D watch can run and motion is welcome; app.js reveals it and drives it.
const journey = [
['الوجه الأول للوقت.', 'The first face of time.', 'ميناءٌ بلون البحر ليلاً، يزدان مركزه بحلقاتٍ منقوشة متداخلة. كلّما دارت الساعة، سرى الضوء عليها.', 'A dial the colour of the sea at night, its centre engraved ring within ring. As the watch turns, the light travels across it.'],
['قطعةٌ واحدة.', 'A single object.', 'تسعة عشر جزءاً، تراها العين شيئاً واحداً.', 'Nineteen parts, and the eye sees only one.'],
['ثم ينفتح.', 'Then it opens.', 'الزجاج، فالإطار، فالعقارب، فالميناء. وخلفها الحركة كاملة.', 'Crystal, bezel, hands and dial. Behind them, the whole movement.'],
['قلبٌ يدور حول نفسه.', 'A heart that turns upon itself.', 'يُتمّ قفص التوربيون دورةً كاملةً كلّ دقيقة، حاملاً عجلة التوازن ونظام الإفلات.', 'The tourbillon cage completes one turn every minute, carrying the balance and the escapement with it.'],
['الوجه الذي لا يراه إلا صاحبه.', 'The side only its keeper sees.', 'جسورٌ مزيّنة بخطوط جنيف، وجواهر من الياقوت الأحمر، وتروسٌ مذهّبة، ودوّارٌ من الذهب.', 'Bridges striped in the Geneva manner, red jewels, gilded wheels and a rotor of gold.'],
['وكلُّ جزءٍ منها بين يديك.', 'Now take it in your hands.', 'تابِع، واختر أجزاءها واحداً واحداً.', 'Continue, and choose its parts one by one.'],
];
const journeySection = `<section class="journey on-night" id="journey" aria-label="داخل الساعة" data-label-ar="داخل الساعة" data-label-en="Inside the watch" hidden>
<div class="journey-room">
<div class="journey-stage" id="journeyStage"></div>
<div class="journey-words">
${journey.map(([ar, en, pAr, pEn], i) => `<div class="journey-line" data-i="${i}">${b(i ? 'h3' : 'h2', ar, en)}${b('p', pAr, pEn)}</div>`).join('\n')}
</div>
<p class="journey-foot">${b('span', 'ساعةٌ تعليمية رسمها المتحف، ولا تُنسب إلى أي دار.', 'A study watch drawn by the museum. It belongs to no maison.')}<a class="link" href="#anatomy">${b('span', 'انتقل إلى الأجزاء', 'Skip to the parts')}</a></p>
<i class="journey-thread" aria-hidden="true"></i>
</div>
</section>`;

const PART_HINT = ['المس أيّ اسمٍ على الساعة.<em>تقترب منه، وتعرف ما يفعله. وأدِر الساعة بإصبعك، أو باعد بين إصبعين لتكبيرها.</em>',
  'Touch any name on the watch.<em>It comes closer and tells you what it does. Drag to turn the watch; pinch to zoom.</em>'];
const watchmaking = shell({
  page: 'watchmaking', route: '/watchmaking/',
  titleAr: 'الساعات الراقية | الشيخ عمّار بن حميد النعيمي', titleEn: 'Watchmaking | Sheikh Ammar bin Humaid Al Nuaimi',
  descAr: 'الساعات الراقية — دليلٌ بلغتين إلى أجزائها وتعقيداتها، وإلى قراءة سجلّها التقني.',
  main: `<section class="craft-hero on-night" aria-labelledby="craftTitle">
<canvas class="dust" id="tmDust" aria-hidden="true"></canvas>
<div class="craft-words">
${b('p', 'الساعات الراقية', 'The Art of Watchmaking', 'class="label"')}
${b('h1', 'تحت الزجاج، قلبٌ ينبض.', 'Where time becomes craft.', 'class="display" id="craftTitle"')}
<p class="craft-manifesto" data-ar="واحدةٌ من قِلّة." data-en="One of not many">واحدةٌ من قِلّة.</p>
${b('p', 'كيف تعمل الساعة، بكلماتٍ سهلة. أدِرها، وافتحها، والمس أيّ جزءٍ منها لتعرف اسمه وما يفعله.', 'How a watch works, in plain words. Turn it, open it, and touch any part to learn its name and what it does.', 'class="body-2"')}
<a class="link" href="#anatomy">${b('span', 'تعرّف على أجزاء الساعة', 'Meet the parts of a watch')}<span aria-hidden="true">↓</span></a>
</div>
<div class="tm" id="tm">
${timeMachineSVG}
<div class="tm-caption">
<p class="tm-era" id="eraCaption" aria-live="polite"></p>
<p class="tm-hint" id="tmHint" data-ar="أدِر التاج لتعود بالسنين، وترى ساعات كلّ عقد." data-en="Turn the crown to go back through the years, and see the watches of each decade.">أدِر التاج لتعود بالسنين، وترى ساعات كلّ عقد.</p>
<button type="button" class="tm-now" id="tmNow" hidden>${b('span', 'عودة إلى الآن', 'Return to the present')}</button>
<div class="tm-repeater">
<button type="button" class="tm-strike" id="tmStrike" aria-pressed="false">${b('span', 'اسمع الوقت', 'Hear the time')}</button>
${b('p', 'ساعةُ الزمن مُكرِّرُ دقائق: اسحب المزلاج على جانب العلبة، أو اضغط الزر، فتدقّ وقت عجمان الآن — الساعاتُ بنغمةٍ خفيضة، والأرباعُ بنغمتين، والدقائقُ بنغمةٍ عالية.', 'The time machine is a minute repeater: draw the slide on the side of the case, or press the button, and it strikes the time in Ajman now: hours low, quarters on two notes, minutes high.', 'class="tm-strike-hint"')}
<p class="tm-strike-say" id="tmStrikeSay" aria-live="polite"></p>
</div>
</div>
</div>
<nav class="era-rail" id="eraRail" aria-label="العقود" data-label-ar="العقود" data-label-en="The decades"></nav>
<div class="era-cards" id="eraCards" aria-live="polite"></div>
</section>
${journeySection}
<nav class="chapters" aria-label="فصول الساعات الراقية" data-label-ar="فصول الساعات الراقية" data-label-en="Watchmaking chapters">
<a href="#anatomy">${b('span', '١', '01', 'aria-hidden="true"')}${b('b', 'أجزاء الساعة', 'The parts')}</a>
<a href="#complications">${b('span', '٢', '02', 'aria-hidden="true"')}${b('b', 'التعقيدات', 'Complications')}</a>
<a href="#technical-record">${b('span', '٣', '03', 'aria-hidden="true"')}${b('b', 'السجل التقني', 'The technical record')}</a>
<a href="#lexicon">${b('span', '٤', '04', 'aria-hidden="true"')}${b('b', 'معجم الساعات', 'The lexicon')}</a>
</nav>
<section class="section" id="anatomy" aria-labelledby="anatomyTitle">
<div class="inner center">
${b('p', 'أجزاء الساعة', 'The parts of a watch', 'class="label"')}
${b('h2', 'الساعة، جزءاً جزءاً.', 'A watch, part by part.', 'class="title" id="anatomyTitle"')}
${b('p', 'تجمع هذه الساعة أربعة تعقيدات في علبةٍ واحدة: التوربيون، ومُكرِّر الدقائق، وأطوار القمر، والكرونوغراف. وأسماء أجزائها مكتوبةٌ عليها.', 'This is as complicated as a watch becomes: a tourbillon, a minute repeater, a moon phase and a chronograph. The names of its parts are written on it.', 'class="body-2" style="margin-inline:auto"')}
</div>
<div class="anatomy-layout">
<div class="stage-col">
<div class="stage-frame">
${watchStage}
<div class="stage-tools" id="stageTools" role="group" aria-label="التحكم في العرض" data-label-ar="التحكم في العرض" data-label-en="View controls" hidden>
<button type="button" id="mvTurn" class="wide" aria-pressed="false">${b('span', 'اقلب الساعة', 'Turn it over')}</button>
<button type="button" id="mvNames" class="wide" aria-pressed="true">${b('span', 'الأسماء', 'Names')}</button>
<button type="button" id="mvZoomOut" aria-label="تصغير" data-label-ar="تصغير" data-label-en="Zoom out"><span aria-hidden="true">−</span></button>
<button type="button" id="mvZoomIn" aria-label="تكبير" data-label-ar="تكبير" data-label-en="Zoom in"><span aria-hidden="true">+</span></button>
<button type="button" id="mvReset" aria-label="الساعة كاملة" data-label-ar="الساعة كاملة" data-label-en="The whole watch"><span aria-hidden="true">↺</span></button>
</div>
</div>
<div class="part-panel">
<p class="stage-caption" id="stageCaption" aria-live="polite" data-html data-ar="${esc(PART_HINT[0])}" data-en="${esc(PART_HINT[1])}">${PART_HINT[0]}</p>
<div class="part-steps"><button type="button" id="partPrev">${b('span', 'الجزء السابق', 'Previous part')}</button><button type="button" id="partNext">${b('span', 'الجزء التالي', 'Next part')}</button></div>
</div>
<div class="stage-controls" id="stageControls" role="group" aria-label="التحكم في الحركة" data-label-ar="التحكم في الحركة" data-label-en="Movement controls" hidden>
<label class="explode">${b('span', 'افتح الساعة', 'Open the watch')}<input type="range" id="mvExplode" min="0" max="100" step="1" value="0"></label>
<button type="button" id="mvPlay" aria-pressed="true">${b('span', 'إيقاف الحركة', 'Pause')}</button>
<button type="button" id="mvSlow" aria-pressed="false">${b('span', 'حركة بطيئة', 'Slow motion')}</button>
</div>
</div>
<div class="anatomy anatomy-grid" id="anatomyGrid">
${anatomy.map(([ar, en, pAr, pEn, part], i) => `<article><button type="button" class="anatomy-card" data-part="${part}" data-n="${i + 1}" aria-pressed="false" aria-describedby="stageCaption">${b('span', arabicDigits(String(i + 1).padStart(2, '0')), 'N° ' + String(i + 1).padStart(2, '0'), 'class="num" aria-hidden="true"')}${b('h3', ar, en)}${b('p', pAr, pEn)}</button></article>`).join('\n')}
</div>
</div>
</section>
<section class="section night" id="complications" aria-labelledby="complicationsTitle">
<div class="inner center">
${b('p', 'التعقيدات والآليات', 'Complications & mechanisms', 'class="label"')}
${b('h2', 'حين تعرف الساعة أكثر من الوقت.', 'When a watch knows more than the time.', 'class="title" id="complicationsTitle"')}
${b('p', 'في عالم الساعات الراقية، «التعقيد» هو كلّ وظيفةٍ تتجاوز عرض الوقت: قياس زمن سباق، أو حفظ أيام الشهر، أو دقّ الساعة في الظلام. ومعها هنا التوربيون، وهو آليةٌ تخدم الدقّة.', 'In Haute Horlogerie, a “complication” is anything a watch does beyond showing the time: it times a race, knows the length of the month, or tells you the hour in the dark. The tourbillon is here too, as a mechanism that serves precision.', 'class="body-2" style="margin-inline:auto"')}
</div>
<nav class="complication-index" aria-label="اختر تعقيداً" data-label-ar="اختر تعقيداً" data-label-en="Choose a complication">
${complications.map(([id, , ar, en]) => b('a', ar, en, `href="#complication-${id}"`)).join('')}
</nav>
<div class="complication-list">
${complications.map(([id, code, ar, en, pAr, pEn, aside]) => `<article id="complication-${id}"><div><span class="code" aria-hidden="true">${code}</span>${b('h3', ar, en)}</div>${b('p', pAr, pEn)}${aside ? `<aside>${b('strong', aside[0], aside[1])}${b('p', aside[2], aside[3])}</aside>` : ''}</article>`).join('\n')}
</div>
<aside class="note" id="turbine">
${b('p', 'مصطلح معاصر', 'A contemporary term', 'class="label"')}
${b('h3', 'التوربين ليس توربيوناً.', 'A turbine is not a tourbillon.')}
${b('p', 'في بعض الساعات الحديثة يدور شيءٌ كالمروحة على الميناء، ويسمّى «التوربين». هو زينةٌ جميلة، لا أكثر. أما التوربيون فيحمل قلب الساعة ويدور به.', 'Some modern watches carry a spinning, fan-like piece on the dial, called a “Turbine”. It is there for beauty. A tourbillon carries the heart of the watch, and turns it.')}
</aside>
<aside class="note" id="submariner">
${b('p', 'اسم الطراز ومعناه', 'Understanding model names', 'class="label"')}
${b('h3', 'صبمارينر — ساعة الغوص من رولكس', 'Submariner — the Rolex diving watch')}
${b('p', 'صبمارينر اسم ساعةٍ من رولكس أُعدّت للغوّاصين، وليس اسم تعقيد. يدير الغوّاص إطارها قبل النزول، فيعرف كم مضى عليه تحت الماء.', 'Submariner is the name of a Rolex made for divers, not a complication. The diver turns its bezel before going down, and reads how long the dive has lasted.')}
</aside>
</section>
<section class="section" id="technical-record" aria-labelledby="recordTitle">
<div class="inner center">
${b('p', 'قراءة السجل التقني', 'Reading the technical record', 'class="label"')}
${b('h2', 'ماذا تعني هذه الكلمات؟', 'What do these words mean?', 'class="title" id="recordTitle"')}
</div>
<dl class="record-guide">
${records.map(([ar, en, dAr, dEn]) => `<div>${b('dt', ar, en)}${b('dd', dAr, dEn)}</div>`).join('\n')}
</dl>
</section>
${lexiconSection}
<section class="section white" id="featured" aria-labelledby="featuredTitle">
<div class="inner center">
${b('p', 'مختاراتٌ من المجموعة', 'Selected from the collection', 'class="label"')}
${b('h2', 'ثلاث قطع. ثلاث لغات للوقت.', 'Three timepieces. Three expressions of time.', 'class="title" id="featuredTitle"')}
${b('p', 'شخصية الميناء، وذكاء الحركة، وحضور التصميم. ثلاث ساعات، ولكلٍّ منها ما يميّزها.', 'Dial character, mechanical ingenuity and presence of design — three readings of craftsmanship and horological heritage.', 'class="body-2" style="margin-inline:auto"')}
</div>
<div class="featured-grid" id="featuredGrid" aria-busy="true"></div>
</section>
${lightSection([1, 2, 5, 7])}
${procession}
<section class="section night" aria-labelledby="closingTitle">
<div class="split">
<figure><img src="/images/sheikh-examining-watches.webp" alt="سموّه يتأمّل كتاب ساعات" data-alt-ar="سموّه يتأمّل كتاب ساعات" data-alt-en="His Highness studying a book of timepieces" width="1179" height="1438" loading="lazy"></figure>
<div class="words">
${b('p', 'سمو الشيخ', 'His Highness', 'class="label"')}
${b('h2', 'الآن، انظر إليها من جديد.', 'Now look at them again.', 'class="title" id="closingTitle"')}
${b('p', 'صرتَ تعرف ما وراء الزجاج. عُد إلى ساعات المجموعة، وسترى فيها ما لم تره أول مرّة.', 'You know what lies behind the glass. Go back to the collection, and you will see what you missed the first time.', 'class="body-2"')}
</div>
</div>
</section>`
});

// In Your Hands — the pieces His Highness has been photographed wearing, as 3D study
// models you can turn, pinch and inspect. The engine is dist/vitrine3d.js (from
// scripts/vitrine3d.src.js); the page logic is dist/vitrine.js.
const vitrine = shell({
  page: 'vitrine', route: '/vitrine/',
  titleAr: 'بين يديك | الشيخ عمّار بن حميد النعيمي', titleEn: 'In Your Hands | Sheikh Ammar bin Humaid Al Nuaimi',
  descAr: 'الساعات التي ارتداها سموّه، بأبعادها الثلاثة: أديروها وقرّبوها وتأمّلوا أدق تفاصيلها.',
  main: `<section class="v-film" aria-labelledby="vFilmTitle">
<video class="v-film-media" id="vFilm" autoplay muted loop playsinline preload="metadata" poster="/assets/vitrine/film-poster.jpg" aria-hidden="true"><source src="/assets/vitrine/film.mp4" type="video/mp4"></video>
<div class="v-film-copy">
<a class="v-film-down" href="#vitrine" aria-label="انتقلوا إلى العرض" data-label-ar="انتقلوا إلى العرض" data-label-en="Go to the vitrine">▾</a>
${b('p', 'بين يديك', 'In Your Hands', 'class="v-film-eyebrow"')}
${b('h1', 'مختاراتٌ من الساعات التي يرتديها سموّه، بأبعادها الثلاثة', 'A selection of the watches His Highness wears, in three dimensions', 'id="vFilmTitle" class="v-film-title"')}
</div>
<button type="button" class="v-film-pause" id="vFilmPause" aria-pressed="false" data-label-ar="إيقاف الفيلم مؤقتًا" data-label-en="Pause the film" aria-label="إيقاف الفيلم مؤقتًا">❚❚</button>
</section>
<section class="v-room" id="vitrine" aria-labelledby="vTitle">
<div class="v-stage" id="vStage" data-lenis-prevent><p class="v-veil" id="vVeil" aria-hidden="true"></p></div>
<nav class="v-rail" id="vRail" aria-label="الساعات" data-label-ar="الساعات" data-label-en="The watches"></nav>
<div class="v-caption" aria-live="polite">
<p class="v-maison" id="vMaison"></p>
<h2 class="v-title" id="vTitle"></h2>
<p class="v-ref" id="vRef"></p>
<figure class="v-worn" id="vWorn"><img id="vWornImg" src="/images/sheikh/sheikh-portrait-2.jpg" alt="" width="96" height="96" loading="lazy">${b('figcaption', 'سموّه مرتديًا هذه الساعة', 'His Highness wearing this watch')}</figure>
<div class="v-go"><button type="button" class="v-how" id="vHow" aria-controls="vLesson" aria-expanded="false">${b('span', 'كيف تعمل؟', 'How it works')}</button>
<button type="button" class="v-record link" id="vRecord">${b('span', 'اكتشف المزيد', 'Discover more')}${arrow}</button></div>
</div>
<div class="v-labels" id="vLabels" aria-hidden="true"></div>
<section class="v-lesson" id="vLesson" aria-labelledby="vLessonTitle" hidden></section>
<div class="v-lens" id="vLens" tabindex="0" role="group" aria-label="العدسة: اسحبوها فوق الساعة" data-label-ar="العدسة: اسحبوها فوق الساعة" data-label-en="The loupe: drag it over the watch" hidden><canvas width="2" height="2" aria-hidden="true"></canvas><i aria-hidden="true"></i></div>
<p class="v-glow" id="vGlow" role="status"></p>
<div class="v-tools">
<button type="button" id="vLoupe" aria-pressed="false" aria-label="العدسة" data-label-ar="العدسة" data-label-en="The loupe"><svg viewBox="0 0 24 24" width="21" height="21" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" aria-hidden="true"><circle cx="10.5" cy="10.5" r="6.2"/><path d="M15.2 15.2 20 20"/></svg></button>
<button type="button" id="vNight" aria-pressed="false" aria-label="أطفئوا الأنوار" data-label-ar="أطفئوا الأنوار" data-label-en="Lights out"><svg viewBox="0 0 24 24" width="21" height="21" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linejoin="round" aria-hidden="true"><path d="M19 14.4A7.6 7.6 0 0 1 9.6 5 7.6 7.6 0 1 0 19 14.4Z"/></svg></button>
<button type="button" id="vTilt" aria-pressed="false" aria-label="أمِلْ هاتفك فيتحرّك الضوء" data-label-ar="أمِلْ هاتفك فيتحرّك الضوء" data-label-en="Tilt your phone to move the light" hidden><svg viewBox="0 0 24 24" width="21" height="21" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="8" y="4.5" width="8" height="14" rx="1.6" transform="rotate(14 12 11.5)"/><path d="M4.6 8.2a9 9 0 0 0-.4 6.4M19.4 14.8a9 9 0 0 0 .4-6.4"/></svg></button>
<button type="button" id="vZoomIn" aria-label="صورة مقرّبة" data-label-ar="صورة مقرّبة" data-label-en="Close-up">+</button>
<button type="button" id="vZoomOut" aria-label="عرض أوسع" data-label-ar="عرض أوسع" data-label-en="Wider view">−</button>
<button type="button" id="vHome" aria-label="عرض أمامي" data-label-ar="عرض أمامي" data-label-en="Front view">⟲</button>
</div>
${b('p', 'اسحب لتدوير الساعة · قرّب بإصبعين أو بالعجلة · انقر مرتين للعرض الأمامي', 'Drag to turn the watch · pinch or scroll for a close-up · double-tap for the front view', 'class="v-hint" id="vHint"')}
</section>
<section class="v-specs" aria-labelledby="vSpecsTitle">
${b('h2', 'مواصفات الساعة', 'Watch specifications', 'id="vSpecsTitle" class="v-specs-title"')}
<dl class="v-specs-list" id="vSpecs"></dl>
${b('p', 'نماذج ثلاثية الأبعاد أعدّها المتحف للدراسة، وليست ملفات الدور الصانعة، ولا تحمل شعاراتها. والحركة الظاهرة في داخلها رسمٌ توضيحي. تعمل الساعات كلها بتوقيت عجمان.', 'Three-dimensional study models prepared by the museum — not the maisons’ own files, and without their marks. The movement shown inside them is illustrative. Every watch keeps Ajman time.', 'class="v-note"')}
<noscript>${b('p', 'يتطلّب هذا العرض JavaScript وWebGL.', 'This view requires JavaScript and WebGL.', 'class="v-note"')}</noscript>
</section>
${vitrinePhotos}
<script type="module" src="/vitrine.js"></script>`
});

const vision = shell({
  page: 'vision', route: '/vision/', sheet: false,
  titleAr: 'الرؤية وراء المتحف | معاذ شريف', titleEn: 'The Vision Behind the Museum | Maaz Shareef',
  descAr: 'فكرة معاذ شريف وإشرافه الإبداعي على تجربة مستقلة تستكشف مجموعة ساعات سموّ الشيخ عمّار بن حميد النعيمي.',
  main: `<article class="vision">
<header>
${b('p','عجمان · ٢٠٢٦','Ajman · 2026','class="label"')}
${b('h1','الرؤية وراء المتحف','The Vision Behind the Museum')}
${b('p','فكرة وإشراف إبداعي','Concept & Creative Direction','class="role"')}
${b('p','معاذ شريف','Maaz Shareef','class="author"')}
</header>
${b('p','أين يذهب بصرك حين ترى ساعةً على معصم سموّه؟ قد يلفتك لون الميناء أولاً. وحين تقترب، تكتشف هلالاً صغيراً عند السادسة، أو توقيعاً بين عدّادين.','What catches your eye when you see a timepiece on His Highness’s wrist? Perhaps the colour of the dial. Look closer and you may find a slender moon at six or a signature between two counters.','class="opening"')}
${b('p','من هذه اللحظة صاغ معاذ شريف فكرة المتحف وأشرف على إخراجه الإبداعي. تجمع التجربة بين صور سموّ الشيخ عمّار بن حميد النعيمي، وليّ عهد عجمان، وتفاصيل ساعات المجموعة. يختار الزائر أين يتوقّف، وما الذي يتأمّله تحت عدسة الساعاتي.','Maaz Shareef conceived the museum and directed its creative development around that moment of discovery. Photographs of His Highness Sheikh Ammar bin Humaid Al Nuaimi, Crown Prince of Ajman, accompany the timepieces. Visitors choose where to pause and which details to explore through the watchmaker’s loupe.')}
${b('h2','من سجلّ المشروع','From the project archive')}
${b('p','في سبتمبر ٢٠٢٦ أُعيد تصميم المعرض الرقمي. وفي ديسمبر من العام نفسه، أُضيف الدليل الصوتي بالعربية والإنجليزية، مع بطاقات مرقّمة تصل كلّ قطعة من القطع التسع والخمسين بروايتها.','In September 2026 the digital gallery was redesigned. In December, the museum introduced an Arabic and English audio guide with numbered cards linking each of the 59 timepieces to its own narration.')}
${b('h2','الحقوق ونسب الأعمال','Rights and credits')}
${b('p','هذا مشروع مستقل. يُنسب إلى معاذ شريف التصوّر الإبداعي للتجربة والإشراف على تقديمها. يقتصر إشعار حقوق النشر على مساهماته الأصلية التي يملك حقوقها.','This is an independent project. Maaz Shareef is credited for the concept and creative direction of the visitor experience. The copyright notice applies only to original contributions in which he holds the rights.')}
${b('p','تعود حقوق الصور والأفلام والعلامات التجارية وسائر مواد الغير إلى أصحابها. تَرِد اعتمادات التصوير مع الصور حيث تتوافر. أُنتج صوت الدليل بالعربية والإنجليزية باستخدام صوت جورج الاصطناعي من ElevenLabs.','Photographs, films, trademarks and other third-party materials belong to their respective rights holders. Photo credits appear alongside the images where available. The Arabic and English guide uses the AI voice George from ElevenLabs.')}
${b('a','زيارة المعرض','Visit the exhibition','href="/exhibition/"')}
</article>`
});

const pages = { 'vision/index.html': vision, 'index.html': home, 'collection/index.html': collection, 'exhibition/index.html': exhibition, 'his-highness/index.html': highness, 'watchmaking/index.html': watchmaking, 'vitrine/index.html': vitrine };
for (const [file, html] of Object.entries(pages)) {
  mkdirSync(path.dirname(path.join(dist, file)), { recursive: true });
  writeFileSync(path.join(dist, file), html);
}
writeFileSync(path.join(dist, 'sitemap.xml'), `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${ROUTES.map(([r, f, p]) => `  <url><loc>${SITE}${r}</loc><changefreq>${f}</changefreq><priority>${p}</priority></url>`).join('\n')}
</urlset>
`);
writeFileSync(path.join(dist, 'robots.txt'), `User-agent: *\nAllow: /\n\nSitemap: ${SITE}/sitemap.xml\n`);
console.log('pages built:', Object.keys(pages).join(', '), '+ sitemap.xml, robots.txt');
