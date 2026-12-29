// Writes complicationEssayAr / complicationEssayEn into dist/watches.json: for every piece, a
// short essay on each complication it carries — what it does mechanically, and why it is
// revered. One text per complication, written once here, so no two folios explain the same
// mechanism differently.  Run: node scripts/build-essays.mjs
import { readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const file = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../dist/watches.json');

// order = order of reverence on the folio
export const ESSAYS = [
  ['minute-repeater', /minute repeater|repeater|مكرر الدقائق|مُكرِّر الدقائق|مكرِّرة للدقائق/, 'مُكرِّر الدقائق', 'The minute repeater',
    'مُكرِّر الدقائق أسمى التعقيدات الصوتية: بضغطةٍ على مزلاجٍ في جانب العلبة تُشحن آليةٌ مستقلة، فتطرق مطرقتان دقيقتان جرسين فولاذيين ملتفّين حول الحركة، تعزفان الساعاتِ بنغمةٍ خفيضة، والأرباعَ بنغمتين متعاقبتين، والدقائقَ بنغمةٍ عالية. ويُضبط الصوت بالأذن قطعةً قطعة حتى تغدو العلبة صندوقَ رنينٍ صغيراً؛ لذلك يعدّه الجامعون ذروة ما تبلغه ساعة، إذ يجمع دقّة الميكانيكا إلى موهبة الموسيقي.',
    'The minute repeater is the summit of the striking complications. A slide on the case-band arms an independent mechanism: two tiny hammers strike coiled steel gongs, sounding the hours in a low tone, the quarters in a double tone and the minutes in a high one. Each is tuned by ear, the case made into a small sound-box — which is why collectors regard it as the crowning achievement of the art, mechanics and musicianship in one.'],
  ['tourbillon', /tourbillon|توربيون/, 'التوربيون', 'The tourbillon',
    'التوربيون قفصٌ دوّار يحمل عجلة التوازن ونظام الإفلات معاً، ويُتمّ دورته عادةً كل ستين ثانية. سجّله أبراهام-لوي بريغيه عام 1801 ليبدّد أثر الجاذبية الأرضية على دقّة عجلة التوازن حين تسكن الساعة في وضعٍ واحد، إذ يوزّع انحرافات الأوضاع على الدورة كلها فتتعادل. ويُصاغ القفص من أجزاءٍ لا يتجاوز وزنها جزءاً من الغرام؛ ولذلك صار شاهداً على براعة الصانع قبل أن يكون أداةً للدقة.',
    'The tourbillon is a rotating cage carrying the balance and escapement together, typically turning once a minute. Abraham-Louis Breguet patented it in 1801 to counter gravity’s effect on the balance when a watch rests in one position: by turning the whole regulating organ, positional errors average out over each rotation. The cage weighs a fraction of a gram — proof of the watchmaker’s hand as much as an instrument of precision.'],
  ['perpetual-calendar', /perpetual calendar|تقويم دائم|التقويم الدائم/, 'التقويم الدائم', 'The perpetual calendar',
    'التقويم الدائم ذاكرةٌ ميكانيكية تعرف أطوال الشهور كلها، وتحسب السنة الكبيسة كل أربع سنوات، وفي بنائه الغريغوري التقليدي، إذا ضُبطت الساعة واستمرّت في العمل، تعرض التاريخ الصحيح دون تصحيحٍ يدوي حتى الأول من مارس عام 2100، حين تُسقط القواعد الغريغورية يوم الكبيسة. وفي قلبه، في بنائه التقليدي، كامةٌ تُتمّ دورتها في أربع سنوات، ينزل ذراعٌ في أثلامها المتفاوتة العمق فيعرف طول كل شهر. لهذا يعدّه الجامعون من التعقيدات الكبرى: آلةٌ تحفظ التقويم قرناً كاملاً.',
    'The perpetual calendar is a mechanical memory: it knows the length of every month and the four-year leap cycle, and, in a conventional Gregorian design when correctly set and kept running, shows the correct date without correction until 1 March 2100, when the Gregorian rules skip a leap day. At its heart, in the traditional layout, a cam turns once in four years; a lever drops into its notches and reads from their depth the length of each month. Collectors count it among the grand complications: a machine that keeps the calendar for a century.'],
  ['annual-calendar', /annual calendar|التقويم السنوي|تقويم سنوي/, 'التقويم السنوي', 'The annual calendar',
    'التقويم السنوي يعرف الشهور ذات الثلاثين يوماً والواحد والثلاثين، فلا يحتاج إلا إلى تصحيحٍ واحد في السنة، في ختام فبراير. قدّمته باتيك فيليب عام 1996، فجمع معظم فائدة التقويم الدائم إلى آليةٍ أبسط وأمتن.',
    'The annual calendar knows the months of thirty and thirty-one days and asks for a single correction a year, at the close of February. Patek Philippe introduced it in 1996, gathering most of a perpetual calendar’s usefulness into a simpler, sturdier mechanism.'],
  ['rattrapante', /split-seconds|split seconds|rattrapante|راترابانت|الثواني المنقسمة/, 'كرونوغراف الثواني المنقسمة (راترابانت)', 'The split-seconds chronograph',
    'كرونوغراف الثواني المنقسمة (راترابانت) يضع عقربين متراكبين للثواني: ينطلقان معاً، ثم يُوقِف ضغطُ زرٍّ ثالث أحدَهما ليقيس زمناً وسيطاً أو زمنَ متسابقٍ ثانٍ، بينما يواصل الآخر سيره، فإذا ضُغط الزرّ ثانيةً «لحق» العقرب الموقوف برفيقه في لحظة. وتستعين بعض التصاميم التقليدية بعجلةٍ عمودية ثانية، إلى جانب مكابح دقيقة؛ ولذلك يُعدّ من أصعب الكرونوغرافات إنجازاً وأرفعها مقاماً.',
    'The split-seconds chronograph (rattrapante) has two superimposed seconds hands. They start together; a third pusher halts one to record an intermediate or second time while the other runs on, and a further press makes it catch up in an instant. Some traditional designs employ a second column wheel and a finely adjusted brake — among the hardest chronographs to make, and the most esteemed.'],
  ['constant-force', /remontoir|remontoire|constant[- ]force|القوة الثابتة|ريمونتوار/, 'آلية القوة الثابتة', 'Constant force',
    'آلية القوة الثابتة (ريمونتوار) تقف بين برميل النابض ونظام الإفلات، فتختزن الطاقة في نابضٍ صغير يُعاد شحنه على فتراتٍ منتظمة، ثم تضخّها في عجلة التوازن بمقدارٍ متساوٍ من أول ساعةٍ في احتياطي الطاقة إلى آخر ساعة. فالنابض الرئيسي يضعف كلما ارتخى، أما الريمونتوار فيُبقي السَّعة ثابتة ومعها دقّة الضبط؛ ولهذا يطلبه الجامعون في أعمال كبار الصانعين المستقلين.',
    'A constant-force mechanism (remontoire) sits between the mainspring barrel and the escapement. It stores energy in a small spring, rewound at regular intervals, and delivers it to the balance in equal measure from the first hour of the power reserve to the last. The mainspring weakens as it unwinds; the remontoire keeps the amplitude — and with it the rate — steady, which is why collectors seek it in the work of the great independents.'],
  ['resonance', /resonance|résonance|الرنين/, 'الرنين', 'Resonance',
    'الرنين أن يتآلف جسمان متذبذبان متجاوران فينبضا معاً. لاحظه كريستيان هويغنز في القرن السابع عشر بين ساعتَي بندولٍ معلّقتين على عارضةٍ واحدة، ثم سخّره أنتيد جانفييه وأبراهام-لوي بريغيه. وفي ساعة اليد تتجاور عجلتا توازنٍ مستقلتان لا تمسّ إحداهما الأخرى، فتتناغمان وتصحّح كلٌّ منهما انحراف الأخرى. وبلوغ ذلك يقتضي ضبط العجلتين على إيقاعٍ يكاد يتطابق قبل أن تلتقيا.',
    'Resonance is the meeting of two neighbouring oscillators that fall into step. Christiaan Huygens noticed it in the seventeenth century between two pendulum clocks hung from one beam; Antide Janvier and Abraham-Louis Breguet later put it to work. In a wristwatch two independent balances sit side by side without touching, settle into the same beat, and each steadies the other’s errors. It asks that both be regulated to almost the same rate before they are allowed to meet.'],
  ['jumping-minute', /jumping[- ]minute|minute inerte|الدقيقة القافزة/, 'الدقيقة القافزة', 'The jumping minute',
    'الدقيقة القافزة تُبقي عقرب الدقائق ساكناً طوال الدقيقة، ثم تُطلقه قفزةً واحدة عند تمامها، فتُقرأ الدقيقة بلا لبس كما في ساعات المحطّات. ويقتضي ذلك تخزين الطاقة وإطلاقها في لحظةٍ محسوبة دون أن يضطرب انتظام عجلة التوازن، وهو تحدٍّ يحتفي به صانعو الساعات المستقلون.',
    'A jumping minute holds the minute hand still throughout the minute, then releases it in a single leap at its close, so the minute reads without ambiguity, as on a station clock. It requires energy to be stored and released at a measured instant without disturbing the balance — a challenge the independent watchmakers relish.'],
  ['world-time', /world time|التوقيت العالمي/, 'التوقيت العالمي', 'World time',
    'التوقيت العالمي يقرأ أوقات المناطق الأربع والعشرين في نظرةٍ واحدة: حلقةٌ بأسماء المدن، وأخرى بأربعٍ وعشرين ساعة تدوران معاً، فتقابل كلُّ مدينةٍ ساعتَها الآن. ابتكره لويس كوتييه في جنيف في ثلاثينيات القرن الماضي، وأتقنته باتيك فيليب حتى صار يُضبط كلّه بزرٍّ واحد. ويقدّره الجامعون لأنه يجمع العالم على ميناءٍ واحد بأناقةٍ هادئة.',
    'World time reads all twenty-four time zones at a glance: a ring of cities and a 24-hour ring turn together, so each city faces its present hour. Conceived by Louis Cottier in Geneva in the 1930s and refined by Patek Philippe until a single pusher sets it all, it is prized for gathering the world onto one dial with quiet elegance.'],
  ['dual-time', /\bgmt\b|dual time|travel time|second time zone|two time zones|التوقيت المزدوج|منطقة زمنية ثانية|توقيت السفر/, 'التوقيت المزدوج', 'Dual time',
    'التوقيت المزدوج يتيح قراءة منطقتين زمنيتين في آنٍ واحد: عقربٌ إضافي يُتمّ دورته في أربعٍ وعشرين ساعة، يُقرأ على إطارٍ أو حلقةٍ مدرّجة، فيبقى وقت الموطن حاضراً أينما حلّ المسافر. وُلد في عصر الرحلات العابرة للقارات، فصار رفيقَ من يتنقّل بين العواصم.',
    'Dual time shows two time zones at once: an extra hand circling once in twenty-four hours, read against a graduated bezel or ring, keeps home time present wherever one travels. Born in the age of intercontinental flight, it is the companion of those who move between capitals.'],
  ['moon-phase', /moon ?phase|أطوار القمر|القمر الفلكي/, 'أطوار القمر الفلكية', 'The moon phase',
    'أطوار القمر الفلكية ترسم على الميناء قمراً يكتمل ويغيب على إيقاع الشهر القمري، ومدّته تسعة وعشرون يوماً واثنتا عشرة ساعة وأربعٌ وأربعون دقيقة. والآلية الشائعة تقرّبه بعجلةٍ من 59 سنّاً تنحرف يوماً كل سنتين وثمانية أشهر تقريباً، أما الآليات الفلكية الأدقّ فلا تنحرف يوماً إلا كل 122 عاماً أو أكثر. ويحبّه الجامعون لأنه أقرب التعقيدات إلى الشعر: سماءٌ على المعصم.',
    'The moon phase shows a moon waxing and waning to the rhythm of the lunar month — twenty-nine days, twelve hours and forty-four minutes. The common 59-tooth wheel drifts by a day roughly every two years and eight months; finer astronomical trains err by a day only once in 122 years or more. Collectors love it as the poetry of the craft: the sky on the wrist.'],
  ['chronograph', /chronograph|كرونوغراف|daytona|دايتونا/, 'الكرونوغراف', 'The chronograph',
    'الكرونوغراف آليةٌ مستقلة لقياس الأزمنة القصيرة، تنطلق وتتوقف وتعود إلى الصفر بأزرارٍ على جانب العلبة، فيما تواصل الساعة عرض الوقت دون انقطاع. تحكم تعشيقَه عجلةٌ عمودية أو كامة، وقد تسجّل عدّاداته الفرعية الدقائق المنقضية، والساعات إن وُجد عدّادٌ لها. ولأنه رفيق السباقات والطيران منذ أوائل القرن العشرين، صار من أحبّ التعقيدات إلى الجامعين وأغناها تاريخاً.',
    'The chronograph is an independent mechanism for timing short intervals: it starts, stops and returns to zero by pushers on the case-band while the watch keeps the time without pause. A column wheel or cam governs its coupling, and sub-counters may record elapsed minutes and, where fitted, hours. Companion of racing and aviation since the early twentieth century, it is among the most beloved — and storied — complications.']
];

// what a folio is allowed to read when deciding which essays it carries
const source = w => [w.nameEn, w.complicationsEn, w.complicationsAr, w.movementEn, w.movement, w.movementAr, w.descriptionEn, w.storyEn]
  .flat().filter(Boolean).join(' ').toLowerCase();

export function essaysFor(w) {
  const raw = source(w);
  const hits = ESSAYS.filter(([, re]) => re.test(raw)).map(([id]) => id);
  // a split-seconds chronograph is already a chronograph; say it once, at the higher level
  return hits.includes('rattrapante') ? hits.filter(id => id !== 'chronograph') : hits;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const text = readFileSync(file, 'utf8');
  const data = JSON.parse(text);
  const byId = Object.fromEntries(ESSAYS.map(e => [e[0], e]));
  for (const w of data.watches) {
    const ids = essaysFor(w);
    if (!ids.length) { delete w.complicationEssayAr; delete w.complicationEssayEn; continue; }
    w.complicationEssayAr = ids.map(id => ({ id, title: byId[id][2], text: byId[id][4] }));
    w.complicationEssayEn = ids.map(id => ({ id, title: byId[id][3], text: byId[id][5] }));
  }
  writeFileSync(file, JSON.stringify(data, null, 2) + '\n');
  console.log('essays:', data.watches.map(w => `${w.slug.slice(0, 32)} ← ${essaysFor(w).join(', ') || '—'}`).join('\n'));
}
