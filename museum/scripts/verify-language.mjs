import { existsSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const read = file => readFileSync(path.join(root, file), 'utf8');
const fail = message => { throw new Error(message); };

const app = read('dist/app.js');
const pages = ['dist/index.html', 'dist/collection/index.html', 'dist/his-highness/index.html', 'dist/exhibition/index.html', 'dist/watchmaking/index.html'].map(read).join('\n');
const watchmaking = read('dist/watchmaking/index.html');
// The release manifest lives outside museum/, so the Docker build context does not carry it.
const manifestPath = path.join(root, '../release/v1-manifest.json');
const manifest = existsSync(manifestPath) ? JSON.parse(readFileSync(manifestPath, 'utf8')) : null;
const data = JSON.parse(read('dist/watches.json'));
const all = app + '\n' + pages + '\n' + read('dist/lessons.js');

// Arabic spelling and register.
for (const [bad, preferred] of [
  ['السوع', 'الساعات'],
  ['اقترب من المينا ', 'اقترب من الميناء'],
  ['شخصية المينا ', 'شخصية الميناء'],
  ['من القلائل', 'واحدةٌ من قِلّة'],
  ['سي آي سي', 'إنفيرتو'],
  ['آر إم', 'the reference code (RM 26-02) with an Arabic name'],
  ['توربيون سوفيرين', 'توربيون سوفران']
]) {
  if (all.includes(bad) || JSON.stringify(data).includes(bad)) fail(`language gate: found "${bad}", prefer "${preferred}"`);
}
// The owner's words of 23 Dec 2026: no «حكاية» and no «صناعة / صنعة / حرفة» anywhere a visitor reads.
{
  const tired = /حكاي|حكايت|صناعة|صنعة|الصنعة|الحِ?رفة|المهارة الحرفية/, keeper = read('dist/admin/admin.js') + read('dist/vitrine/index.html') + read('dist/hour.js');
  const found = (all + keeper + JSON.stringify(data)).match(new RegExp(`.{0,30}(?:${tired.source}).{0,20}`));
  if (found) fail(`language gate: the owner retired this wording: «${found[0]}»`);
  // One word for each part, as the maisons' own Arabic pages have it (24 Dec 2026).
  const parts = all + keeper + JSON.stringify(data) + read('dist/lessons.js') + read('dist/vitrine.js'), mixed = parts.match(/عجلة الاتزان|عجلة الميزان|الانفلات|سابمارينر|حركة هيكلية|الكريستال السافيري/);
  if (mixed) fail(`language gate: «${mixed[0]}» — the house says عجلة التوازن, الإفلات, صبمارينر, حركة مفرّغة, زجاج الياقوت`);
}
if (!pages.includes('سمو الشيخ عمّار<em>بن حميد النعيمي</em>')) fail('language gate: the home page opens on his name');
if (!pages.includes('الوقتُ يمضي، والأثرُ يبقى.')) fail('language gate: the hero line must read «الوقتُ يمضي، والأثرُ يبقى.»');

// The haute-horlogerie glossary (owner's brief, 17 Dec 2026): one term per thing, everywhere.
const ledger = JSON.stringify(data);
for (const [bad, preferred] of [
  ['ريشار ميل', 'ريتشارد ميل'], ['أرتيزان دي جنيف', 'أرتيزان دو جنيف'], ['إف. بي.', 'إف بي جورن'],
  ['إتش. موزر', 'إتش موزر وشركاه'], ['أوديمار بيجيه', 'أوديمار بيغيه'], ['كزافدات', 'جفدت ريجبي'],
  ['أحادي الضاغط', 'أحادي الزر'], ['المينا الزجاجية', 'المينا المقصوصة (كلوازونيه)'],
  ['زجاج معدني سائب', 'الزجاج المعدني الكتلي'], ['مهيكلة', 'حركة مفرّغة بالكامل'],
  ['ثوانٍ متوقفة النبض', 'الثواني الميتة'], ['ساعة محطة سويسرية', 'ساعة من صانع ساعات مستقل'],
  ['مُحتواةً في علبة', 'في علبة'], ['الياقوت الصناعي', 'زجاج الياقوت (السافير)'], ['ياقوت صناعي', 'زجاج الياقوت (السافير)'],
  ['كريستال الياقوت', 'زجاج الياقوت (السافير)'], ['تقويم أبدي', 'التقويم الدائم'], ['القطعة الساعية', 'القطعة'],
  ['علامات الميناء', 'مؤشرات الميناء'], ['الثواني المنقسمة / راترابانت', 'كرونوغراف الثواني المنقسمة (راترابانت)']
]) if (all.includes(bad) || ledger.includes(bad)) fail(`language gate: glossary — found "${bad}", the house term is "${preferred}"`);
// Valuations are never published, and watches.json is served whole.
if (/HKD|CHF\s?\d|US\$|\$\s?\d{2,}|دولار/.test(ledger)) fail('language gate: a price or auction result is in watches.json');
// Every Arabic story is Arabic; only maison codes (CH 29-535 PS Q, RMAC4) may stay in Latin.
for (const w of data.watches) for (const f of ['storyAr', 'descriptionAr', 'materialAr', 'movementAr', 'complicationsAr'])
  if (/\b[a-z]{3,}\b/.test(String(w[f] || ''))) fail(`language gate: ${w.slug}.${f} carries English words`);
// Complication essays: Arabic and English in step, written once in scripts/build-essays.mjs.
for (const w of data.watches) {
  const ar = w.complicationEssayAr || [], en = w.complicationEssayEn || [];
  if (ar.length !== en.length || ar.some((e, i) => e.id !== en[i].id)) fail(`language gate: ${w.slug} complication essays out of step`);
  if (ar.some(e => /[A-Za-z]{3,}/.test(e.text + e.title))) fail(`language gate: ${w.slug} Arabic essay carries Latin script`);
}

// English register.
for (const [bad, preferred] of [['Functions', 'Complications'], ['Dual Time / GMT', 'Dual Time & GMT'], ['Split-seconds / Rattrapante', 'Split-seconds Chronograph / Rattrapante'], ['watch collection', 'horological collection']])
  if (all.includes(bad)) fail(`language gate: found "${bad}", prefer "${preferred}"`);
for (const required of ['Haute Horlogerie', 'craftsmanship', 'horological heritage', 'Calibre / movement', 'Case material', 'Case dimensions', 'Complications', 'Three timepieces. Three expressions of time.', 'When a moment deserves to last.'])
  if (!all.includes(required)) fail(`language gate: missing "${required}"`);
for (const required of ['التعقيدات', 'العيار / الحركة', 'مادة العلبة', 'أبعاد العلبة', 'الميناء', 'ثلاث قطع. ثلاث لغات للوقت.', 'حين تستحق اللحظة أن تطول.', 'السجل التقني'])
  if (!all.includes(required)) fail(`language gate: missing Arabic "${required}"`);

// The owner's phrase, exactly.
if (!watchmaking.includes('data-en="One of not many"')) fail('language gate: exact owner phrase must be One of not many');
if (/One of not many[ .]/.test(watchmaking) || /One of the few\.|One, not many/.test(watchmaking)) fail('language gate: owner phrase must not be altered');

// Arabic purity: what the Arabic visitor reads carries no English words.
// Reference codes (5270P, RM 26-02, CH 29-535) are codes, as a maison writes them.
const allowedLatin = new Set(['FFC', 'GMT', 'CIC', 'W1']);
for (const w of data.watches) {
  for (const field of ['nameAr', 'editorialAr', 'referenceAr']) {
    const words = String(w[field] || '').match(/[A-Za-z][A-Za-z]+/g) || [];
    const leak = words.filter(x => !allowedLatin.has(x) && !/^[A-Z]{1,3}$/.test(x) && !/^(BLRO|XT|HP|CS|CB|BC|CE|PS|QL|HU)$/.test(x));
    if (leak.length) fail(`language gate: ${w.slug}.${field} shows English in Arabic view: ${leak.join(', ')}`);
  }
  if (/[a-z]{3,}/.test(String(w.referenceNumber || '')) && !w.referenceAr) fail(`language gate: ${w.slug} reference "${w.referenceNumber}" needs an Arabic reading (referenceAr)`);
}
for (const m of pages.matchAll(/data-ar="([^"]*)"/g)) {
  const leak = (m[1].match(/[A-Za-z]{3,}/g) || []).filter(x => !['GMT'].includes(x));
  if (leak.length) fail(`language gate: Arabic page copy contains English: ${m[1].slice(0, 60)}`);
}

// Counts.
if (!Array.isArray(data.watches) || data.watches.length !== 54) fail('language gate: canonical collection count must be 54');
const maisons = new Set(data.watches.map(w => w.brand));
if (maisons.size !== 11) fail(`language gate: canonical Maison count must be 11, found ${maisons.size}`);
if (manifest && manifest.site.recordCount !== 54) fail('language gate: release manifest recordCount must be 54');
if (!app.includes("replace(/\\bCaliber\\b/g, 'Calibre')")) fail('language gate: Caliber source values need runtime normalisation');

const named = new Map(data.watches.map(w => [w.id, w]));
if (named.get(60028)?.nameEn !== 'Chronomètre à Résonance') fail('language gate: F.P. Journe Résonance spelling regressed');
// (90006, the FFC Calibre 1300.3, was withdrawn on 21 Dec 2026: no photograph of His Highness wearing it.)
if (data.watches.some(w => w.brand === 'Artisans de Geneve')) fail('language gate: Artisans de Genève accent regressed');
if (data.watches.some(w => /^\d{8}$/.test(String(w.yearReleased)))) fail('language gate: malformed year in ledger');
console.log('Language gate passed: Arabic-first purity, English register, 54 timepieces, 11 Maisons.');
