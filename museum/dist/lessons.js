// In Your Hands — what each watch can teach, written once in both languages.
// A step: title, text, view (how the watch is held), labels on its parts, and buttons that make it work.
const pad = n => String(n).padStart(2, '0');
const cam = (turn, zoom, at = [0, 0, 0], more = {}) => ({ turn, zoom, at, ...more });
const button = (label, run, on) => ({ label: typeof label === 'function' ? label : () => label, run, on });
const chrono = t => t.viewer.model.do('read') || { on: false, t: 0 };
const clockAt = (ms, h) => { const d = new Date(ms + h * 36e5); return `${pad(d.getUTCHours())}:${pad(d.getUTCMinutes())}`; };
// hours between a city and Ajman today, summer time included
const zoneOffset = z => { const p = new Intl.DateTimeFormat('en-GB', { timeZone: z, hourCycle: 'h23', year: 'numeric', month: 'numeric', day: 'numeric', hour: 'numeric', minute: 'numeric' }).formatToParts(new Date()).reduce((o, x) => (o[x.type] = +x.value, o), {}); return Math.round((Date.UTC(p.year, p.month - 1, p.day, p.hour, p.minute) - Date.now()) / 36e5) - 4; };

// every watch ends the same way: opened, layer by layer
const opened = (text, extra = {}) => {
  let open = 1; const view = cam([-.16, -.98, 0], 1.32, [0, 0, 11], { open: 1, phone: 1.04 });
  return { title: ['افتحوا الساعة', 'Open the watch'], text, view,
    labels: [[['الظهر', 'Back'], 'back', [0, -15, -4], -1], [['العلبة', 'Case'], 'body', [0, 17, 0], 1], [['الحركة', 'Movement'], 'movement', [0, -13, -1], -2], [['الميناء', 'Dial'], 'dial', [0, 13.6, .6], 2], [['العقارب', 'Hands'], 'hands', [0, 0, 1.5], -1], [['الإطار', 'Bezel'], 'bezel', [0, 17, 2], 1], [['الزجاج', 'Crystal'], 'crystal', [0, -13.5, 3], -2]].map(([name, layer, at, lane]) => ({ name, layer, at, lane })),
    enter() { open = 1; }, acts: [button(() => open ? ['أعيدوا تركيبها', 'Close it again'] : ['افتحوها', 'Open it'], t => { open = open ? 0 : 1; t.viewer.look({ ...view, open, zoom: open ? view.zoom : 1.05, at: open ? view.at : [0, 0, 0] }); })], ...extra };
};

// the minute repeater: one press, and it strikes Ajman's time (or the hour it is given) on its two gongs
let struck = null;
export function hush(t) { if (!struck) return; struck.quiet && struck.quiet(); struck = null; if (t.viewer.model && t.viewer.model.do) t.viewer.act('hush'); }
export function repeat(t, at) {
  const on = striking(t); hush(t); if (on && !at) return;
  const now = new Date(Date.now() + 144e5), [h, m] = at || [now.getUTCHours(), now.getUTCMinutes()], list = window.museumGongs.strikes(h, m);
  struck = { list, at, quiet: window.museumGongs.ring(list) }; t.viewer.act('strike', list); buzz(); setTimeout(() => t.sync(), list.at(-1).at * 1000 + 900);
}
const striking = t => !!struck && !!t.viewer.model.do && t.viewer.model.do('read').on;
// how far it has counted: hours, then quarters, then minutes
const heard = t => { if (!struck) return ''; const r = t.viewer.model.do('read'), so = {}; for (const b of struck.list) if (!r.on || b.at <= r.t) Object.assign(so, b); return window.museumGongs.reading(so); };
const horse = [
  { title: ['حصانٌ من ذهب أبيض', 'A horse in white gold'], text: ['يبرز الحصان فوق الميناء، وبين لفائف عنقه وصدره فراغات تكشف اللون الكستنائي تحته. قرّبوا النظر إلى العُرف واللجام ونسيج السرج. وصاحب هذه الساعة فارس: نال المركز الأول في الفروسية في كلية الشرطة.', 'The horse stands proud of the dial, and between the scrolls of its neck and chest the chestnut below shows through. Look closely at the mane, the bridle and the woven saddle cloth. The watch belongs to a horseman: His Highness took first place in equestrianism at the Police College.'], view: cam([-.26, -.34, 0], .4, [-2.5, 0, 0], { phone: 1.16 }), acts: [] },
  { title: ['ساعةٌ تُسمَع', 'A watch you can hear'], text: ['ادفعوا المزلاج على جانب العلبة، فتدقّ الساعة وقت عجمان الآن: الساعات بنغمة خفيضة، ثم الأرباع بنغمتين، ثم الدقائق بنغمة عالية.', 'Push the slide on the side of the case, and the watch strikes the time in Ajman now: the hours on a low note, the quarters on two, the minutes on a high one.'], view: cam([-.42, .72, 0], .6, [-5, 0, 0], { phone: 1.12 }), labels: [{ name: ['المزلاج', 'The slide'], at: [-20.7, 0, -2.4], dy: 58, dx: -6 }], read: heard, leave: hush,
    acts: [button(t => striking(t) ? ['إيقاف', 'Stop'] : ['لتدقّ الساعة', 'Let it strike'], t => repeat(t), striking)] },
  { title: ['مطرقتان وجرسان', 'Two hammers, two gongs'], text: ['الجرسان سلكان من الفولاذ يلتفّان حول الحركة قرابة دورتين، ولكلٍّ منهما مطرقته. وأطول ما تدقّه الساعة هو 12:59، اثنتان وثلاثون دقّة.', 'The gongs are two steel wires that circle the movement almost twice, each with a hammer of its own. The longest time the watch can strike is 12:59: thirty-two blows.'], view: cam([-.1, 2.86, 0], .56, [1, -4, 0], { phone: 1.12, bare: 1 }), labels: [{ name: ['المطرقتان', 'The hammers'], at: 'hammers', dy: 74, dx: 18 }, { name: ['الجرسان', 'The gongs'], at: 'gongs', dy: -64, dx: -24 }], read: heard, leave: hush,
    acts: [button(t => striking(t) && struck.at ? ['إيقاف', 'Stop'] : ['12:59', '12:59'].map(t.digits), t => striking(t) && struck.at ? hush(t) : repeat(t, [12, 59]), t => striking(t) && !!struck.at), button(['الوقت الآن', 'The time now'], t => { hush(t); repeat(t); }, t => striking(t) && !struck.at)] },
  { title: ['دوّارٌ غائر', 'A rotor that hides'], text: ['تتعبّأ الساعة بحركة المعصم. كتلةٌ متأرجحة صغيرة من الذهب تدور داخل الحركة نفسها لا فوقها، فتبقى العلبة رقيقة ويبقى للصوت متّسع.', 'The watch is wound by the wrist. A small oscillating weight in gold turns inside the movement, not on top of it, which keeps the case slender.'], view: cam([-.16, 3.34, 0], .36, [5.7, 6, -4], { phone: 1.14, bare: 1 }), labels: [{ name: ['الكتلة المتأرجحة', 'The oscillating weight'], at: 'rotor', dy: -92, dx: 10 }], acts: [] },
  opened(['تحت الميناء حركةٌ تحيط بها الأجراس، وفوقه الحصان والعقربان. وحزام الساعة من جلد بنّي.', 'Below the dial, a movement ringed by its gongs; above it, the horse and the two hands.'])
];

const paulNewman = (() => {
  let kind = '';
  const time = t => { const s = Math.floor(chrono(t).t * 5) / 5, h = Math.floor(s / 3600), m = Math.floor(s / 60) % 60, x = (s % 60).toFixed(1); return t.digits(`${h ? h + ':' : ''}${pad(m)}:${x.padStart(4, '0')}`); };
  const clear = t => { t.viewer.act('rate', 1); t.viewer.act('until', 0); t.viewer.act('set', 0); };
  return [
    { title: ['الكرونوغراف', 'A stopwatch inside the watch'], text: ['العقرب الطويل في الوسط ساكن. إنه لا يعدّ ثواني اليوم، بل ينتظر أمركم ليقيس الأزمنة القصيرة.', 'The long hand in the centre is still. It does not count the seconds of the day; it waits for your command. This is the chronograph.'], view: cam([-.06, -.05, 0], .74, [0, 0, 0], { phone: .94 }),
      labels: [{ name: ['ثواني الساعة', 'Running seconds'], at: [-7.45, 0, 1], dy: 62, dx: -30 }, { name: ['حتى 30 دقيقة', 'Up to 30 minutes'], at: [7.45, 0, 1], dy: -78, dx: 34 }, { name: ['حتى 12 ساعة', 'Up to 12 hours'], at: [0, -7.45, 1], dy: 62 }], acts: [] },
    { title: ['زرّان فقط', 'Two buttons'], text: ['الزر العلوي يشغّل العقرب ويوقفه. والزر السفلي يعيده إلى الصفر، ولا يعمل إلا بعد التوقف. اضغطوهما على الساعة نفسها إن شئتم.', 'The upper button starts the hand and stops it. The lower one returns it to zero, and works only once it has stopped. You may press them on the watch itself.'], view: cam([-.12, -.42, 0], .72, [4, 0, 0], { phone: .95 }),
      labels: [{ name: ['تشغيل وإيقاف', 'Start and stop'], at: [18.5, 10.6, .8], dy: -58, dx: -6 }, { name: ['تصفير', 'Reset'], at: [18.3, -11, .8], dy: 40, dx: -6 }], read: time, enter: clear, leave: clear,
      acts: [button(t => chrono(t).on ? ['إيقاف', 'Stop'] : ['تشغيل', 'Start'], t => { t.viewer.act('start'); buzz(); }, t => chrono(t).on), button(['تصفير', 'Reset'], t => { t.viewer.act('reset'); buzz(); })] },
    { title: ['العدّادات تحفظ الزمن', 'The counters remember'], text: ['كلما أتمّ العقرب الطويل دورة، تقدّم عدّاد الدقائق خطوة. وبعد نصف ساعة يعود إلى البداية، ويكون عدّاد الساعات قد حفظها.', 'Each time the long hand completes a turn, the minute counter moves one step. After half an hour it begins again, and the hour counter has kept the record.'], view: cam([-.08, .04, 0], .6, [0, -2, 0], { phone: 1.05 }), read: time, enter: clear, leave: clear,
      acts: [button(t => chrono(t).on ? ['إيقاف', 'Stop'] : ['ساعة كاملة في 20 ثانية', 'One hour in 20 seconds'].map(t.digits), t => { if (chrono(t).on) t.viewer.act('start'); else { t.viewer.act('set', 0); t.viewer.act('rate', 180); t.viewer.act('until', 3600); t.viewer.act('start'); } }, t => chrono(t).on)] },
    { title: ['قياس السرعة', 'Measuring speed'], text: ['شغّلوا العقرب عند بداية الكيلومتر وأوقفوه عند نهايته. إن مرّت 30 ثانية، وقف العقرب عند 120 على الإطار: أي 120 كيلومترًا في الساعة.', 'Start the hand at the beginning of a kilometre and stop it at the end. If 30 seconds have passed, it rests at 120 on the bezel: 120 kilometres an hour.'], view: cam([-.06, 0, 0], .7, [0, 0, 0], { phone: .94 }), enter(t) { clear(t); kind = ''; }, leave: clear,
      read: t => { const s = chrono(t).t; return s < 18 ? (t.ar() ? `${t.digits(s.toFixed(0))} ثانية` : `${s.toFixed(0)} s`) : t.ar() ? `${t.digits(s.toFixed(0))} ثانية · ${t.digits(Math.round(3600 / s))} كم/س` : `${s.toFixed(0)} s · ${Math.round(3600 / s)} km/h`; },
      acts: [[30, 120], [20, 180], [45, 80]].map(([s, v]) => button(t => [t.digits(`${v} كم/س`), `${v} km/h`], t => { kind = v; clear(t); t.viewer.act('rate', s / 4); t.viewer.act('until', s); t.viewer.act('start'); }, () => kind === v)) },
    opened(['حركة يدوية التعبئة، وفوقها ميناء بثلاثة عدّادات، ثم إطار محفور بمقياس السرعة. كل طبقة تستند إلى التي تحتها.', 'A movement wound by hand, above it a dial with three counters, then a bezel engraved with the speed scale. Each layer rests on the one below.'])
  ];
})();
function buzz() { try { navigator.vibrate && navigator.vibrate(12); } catch {} }

const tourbillon = (() => {
  let pace = 1; const set = v => t => { pace = v; t.viewer.speed(v); }, is = v => () => pace === v;
  return [
    { title: ['قلبٌ في قفص', 'A heart in a cage'], text: ['هنا ينبض قلب الساعة. عجلة ذهبية تتأرجح ست مرات في الثانية، ونابض أزرق أرقّ من الشعرة يعيدها كل مرة.', 'Here the heart of the watch beats. A golden wheel swings six times a second, and a blue spring finer than a hair brings it back each time.'], view: cam([-.22, .16, 0], .27, [0, -8.1, 0], { phone: 1.12 }),
      labels: [{ name: ['عجلة التوازن', 'Balance wheel'], at: 'balance', dy: -84, dx: 46 }, { name: ['النابض الشعري', 'Balance spring'], at: [-1.3, -8.5, -.7], dy: 78, dx: -40 }], enter: set(1), acts: [] },
    { title: ['لماذا يدور؟', 'Why does it turn?'], text: ['تشدّ الجاذبية عجلة التوازن، فتسرع الساعة أو تتأخر قليلًا بحسب وضعها. فيدور القفص بكل ما فيه مرة كل دقيقة، ويعادل كلُّ وضعٍ ما قبله.', 'Gravity pulls on the balance, so a watch runs a little fast or slow depending on how it lies. The cage carries everything round once a minute, and each position makes up for the last.'], view: cam([-.12, .06, 0], .3, [0, -8.1, 0], { phone: 1.12 }), labels: [{ name: ['القفص', 'The cage'], at: 'arm', dy: -52 }], enter: set(1), leave: set(1),
      acts: [button(['بسرعته الحقيقية', 'True speed'], set(1), is(1)), button(t => ['دقيقة في 6 ثوانٍ', 'A minute in 6 seconds'].map(t.digits), set(10), is(10))] },
    { title: ['سرّ التكّة', 'The secret of the tick'], text: ['شوكة صغيرة بحجرين من الياقوت تمسك العجلة المسنّنة ثم تتركها، سنًّا بعد سنّ. ذلك الإمساك هو الصوت الذي تسمعونه.', 'A small fork with two rubies catches the toothed wheel and lets it go, tooth by tooth. That catch is the sound you hear.'], view: cam([-.18, .1, 0], .17, [-1.2, -9.2, -1], { phone: 1.2 }), labels: [{ name: ['عجلة الإفلات', 'Escape wheel'], at: 'escape', dy: 60, dx: -30 }, { name: ['الشوكة', 'The fork'], at: 'fork', dy: -84, dx: 40 }], enter: set(.06), leave: set(1),
      acts: [button(['حركة بطيئة', 'Slow motion'], set(.06), is(.06)), button(['بسرعته الحقيقية', 'True speed'], set(1), is(1))] },
    { title: ['توربيون طائر', 'A flying tourbillon'], text: ['نال أبراهام لوي بريغيه براءة التوربيون عام 1801. وفي هذا النوع لا جسر فوق القفص؛ يُحمل من الأسفل وحده، فيبدو كأنه معلّق في الهواء.', 'Abraham-Louis Breguet patented the tourbillon in 1801. In this kind no bridge crosses above the cage; it is held from below alone, and seems to hang in the air.'], view: cam([-.78, .42, 0], .32, [0, -8.1, -.6], { phone: 1.12 }), enter: set(1), acts: [] },
    opened(['التوربيون طبقة قائمة بذاتها بين الحركة والميناء، وفي الميناء فتحة على قدره تمامًا.', 'The tourbillon is a layer of its own between the movement and the dial, and the dial is cut to its exact size.'])
  ];
})();

const pepsi = (() => {
  const CITY = [['عجمان', 'Ajman', 'Asia/Dubai'], ['لندن', 'London', 'Europe/London'], ['نيويورك', 'New York', 'America/New_York'], ['طوكيو', 'Tokyo', 'Asia/Tokyo']]; let city = 0, off = 0, lapse = false;
  const back = t => { city = off = 0; lapse = false; t.viewer.act('zone', 0); t.viewer.realTime(); };
  return [
    { title: ['مدينتان في ساعة واحدة', 'Two cities in one watch'], text: ['العقرب الأبيض للمدينة التي تزورونها، ويقفز ساعة كاملة في كل مرة. والعقرب الأحمر يبقى وفيًّا لعجمان، ويدور مرة كل 24 ساعة.', 'The white hand is for the city you are visiting, and jumps a whole hour at a time. The red hand stays faithful to Ajman, and turns once every 24 hours.'], view: cam([-.08, -.08, 0], .72, [0, 0, 0], { phone: .94 }), enter: back, leave: back,
      read: t => { const n = CITY[city], A = clockAt(Date.now(), 4), B = clockAt(Date.now(), 4 + off); return t.digits(t.ar() ? (city ? `${n[0]} ${B} · عجمان ${A}` : `عجمان ${A}`) : city ? `${n[1]} ${B} · Ajman ${A}` : `Ajman ${A}`); },
      acts: CITY.map(([a, e, z], i) => button([a, e], t => { city = i; off = zoneOffset(z); t.viewer.act('zone', off); }, () => city === i)) },
    { title: ['الأحمر نهار والأزرق ليل', 'Red for day, blue for night'], text: ['للون الإطار معنى: الأحمر من السادسة صباحًا إلى السادسة مساءً، والأزرق لما بقي. اقرأوا الرقم الذي يشير إليه العقرب الأحمر.', 'The colours mean something: red runs from six in the morning to six in the evening, blue covers the rest. Read the number the red hand points to.'], view: cam([-.05, .05, 0], .7, [0, 0, 0], { phone: .94 }), leave: back,
      acts: [button(t => ['يوم كامل في 12 ثانية', 'A whole day in 12 seconds'].map(t.digits), t => { lapse = true; const n = Date.now(); t.viewer.timeLapse(n, n + 864e5, 12, () => { lapse = false; t.viewer.realTime(); t.sync(); }); }, () => lapse)] },
    { title: ['توقيتٌ ثالث', 'A third time zone'], text: ['يدور الإطار 24 نقرة، نقرة لكل ساعة. أديروه، فيقرأ العقرب الأحمر عليه توقيت مدينة ثالثة.', 'The bezel turns in 24 clicks, one for each hour. Turn it, and against it the red hand reads the time in a third city.'], view: cam([-.3, -.3, 0], .6, [0, 6, 1], { phone: 1.12 }), leave(t) { const b = t.viewer.model.do('read').bezel; if (b) t.viewer.act('bezel', b > 12 ? 24 - b : -b); },
      read: t => { const n = t.viewer.model.do('read').bezel; return t.digits(t.ar() ? `على الإطار ${clockAt(Date.now(), 4 - n)}` : `On the bezel ${clockAt(Date.now(), 4 - n)}`); },
      acts: [button(['نقرة إلى اليمين', 'One click right'], t => { t.viewer.act('bezel', 1); buzz(); }), button(['نقرة إلى اليسار', 'One click left'], t => { t.viewer.act('bezel', -1); buzz(); })] },
    opened(['العقارب الأربعة على محور واحد، بعضها فوق بعض. والإطار منفصل عن العلبة، ولذلك يدور.', 'Four hands share one axis, one above another. The bezel stands apart from the case, and that is why it can turn.'])
  ];
})();

const royalOak = [
  { title: ['ثمانية براغٍ لا تدور', 'Eight screws that never turn'], text: ['رؤوسها سداسية، وكل رأس يستقر في تجويف سداسي مثله. لذلك تُشدّ الساعة من الخلف، وتبقى الشقوق الثمانية على دائرة واحدة.', 'Their heads are six-sided, and each sits in a six-sided recess. So the watch is tightened from behind, and the eight slots keep to a single circle.'], view: cam([-.28, .34, 0], .3, [-8, 14, 2], { phone: 1.15 }), labels: [{ name: ['رأس سداسي في تجويفه', 'A six-sided head in its recess'], at: [-6.67, 16.1, 2.3], dy: -52 }], acts: [] },
  { title: ['نقش «التابيسري»', 'The tapisserie'], text: ['مئات المربّعات البارزة تنقشها آلة تتبع قرصًا أكبر منها، نقطة بعد نقطة. أميلوا الساعة وراقبوا الضوء ينتقل بينها.', 'Hundreds of small raised squares, cut by a machine that traces a larger disc point by point. Tilt the watch and see the light pass between them.'], view: cam([-.42, -.3, 0], .24, [-4.5, -4.5, .6], { phone: 1.15 }), acts: [] },
  { title: ['مصقولٌ ومخطّط', 'Polished and brushed'], text: ['سطحٌ كالمرآة بجانب سطحٍ مخطّط، ولا يفصل بينهما إلا حافة واحدة. تتبّعوا الحافة من الإطار إلى آخر حلقة في السوار.', 'A mirror beside a brushed plane, and only one edge between them. Follow that edge from the bezel to the last link of the bracelet.'], view: cam([.34, .72, 0], .5, [-6, -12, 0], { phone: 1.1 }), labels: [{ name: ['مصقول', 'Polished'], at: [-7.6, -18.1, 1.7], dy: 46, dx: -30 }, { name: ['مخطّط', 'Brushed'], at: [0, -17, 2.2], dy: -60, dx: 34 }], acts: [] },
  opened(['تعبر البراغي الثمانية العلبة كلها، فتجمع الإطار والجسم والظهر في قطعة واحدة.', 'The eight screws pass through the whole case, and draw the bezel, the body and the back into one piece.'])
];

const nautilus = (() => {
  let on = false;
  return [
    { title: ['نافذة سفينة', 'A ship’s window'], text: ['استلهم جيرالد جنتا شكلها من نافذة السفينة المستديرة: إطار مثمّن ناعم الزوايا، وأذنان على الجانبين مكان المفصل والقفل.', 'Gérald Genta drew its shape from a ship’s porthole: a softened octagon, and two ears at the sides where the hinge and the lock would be.'], view: cam([-.16, -.5, 0], .74, [0, 0, 0], { phone: 1 }), labels: [{ name: ['الأذن', 'The ear'], at: [-19.6, 0, 1.6], dy: -76, dx: 12 }, { name: ['الأذن', 'The ear'], at: [19.6, 4, 1.6], dy: -76, dx: -10 }], acts: [] },
    { title: ['حين ينتصف الليل', 'When midnight comes'], text: ['خلف النافذة الصغيرة قرصٌ عليه 31 رقمًا. تدفعه الحركة خطوة واحدة كل ليلة، فيتبدّل التاريخ.', 'Behind the small window is a disc with 31 numbers. The movement pushes it one step every night, and the date changes.'], view: cam([-.12, -.2, 0], .38, [5, 0, 1], { phone: 1.15 }), labels: [{ name: ['التاريخ', 'The date'], at: [11, -1.7, 1], dy: 40 }], enter() { on = false; }, leave(t) { on = false; t.viewer.realTime(); },
      acts: [button(['شاهدوا منتصف الليل', 'Watch midnight pass'], t => { const d = new Date(Date.now() + 144e5), m = Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate() + 1) - 144e5; on = true; t.viewer.timeLapse(m - 27e5, m + 27e5, 8, () => { on = false; setTimeout(() => { if (!on) t.viewer.realTime(); }, 2500); t.sync(); }); }, () => on)] },
    { title: ['قطع «الباغيت»', 'The baguette cut'], text: ['أحجار مستطيلة بحواف متدرّجة كالدرج، تصطفّ حول الميناء كتفًا إلى كتف. الدرجات هي التي تكسر الضوء.', 'Long stones with edges cut like stairs, set shoulder to shoulder around the dial. It is the steps that break the light.'], view: cam([-.38, .38, 0], .27, [-7, 13.4, 2.6], { phone: 1.15 }), acts: [] },
    opened(['العلبة رقيقة، والحركة تملؤها. والأحجار كلها مثبّتة في الإطار وحده.', 'The case is slender and the movement fills it. The stones all belong to the bezel alone.'])
  ];
})();

const rm = [
  { title: ['ساعةٌ بلا ميناء', 'A watch without a dial'], text: ['أُزيل كل ما يمكن الاستغناء عنه، فبقيت الحركة مكشوفة. الجسران الأحمر والأزرق ليسا زينة فوقها، بل جزء من بنائها.', 'Everything that could be spared was taken away, and the movement was left in the open. The red and blue bars are part of its structure.'], view: cam([-.12, -.34, 0], .66, [0, 0, 0], { phone: 1.02 }), acts: [] },
  { title: ['طريق الطاقة', 'The path of energy'], text: ['يخزّن النابض الطاقة في الأسطوانة، وتنقلها التروس، ثم تنظّمها عجلة التوازن نبضةً بعد نبضة. اتبعوا الأرقام.', 'A spring stores energy in the barrel, the wheels carry it, and the balance measures it out beat by beat. Follow the numbers.'], view: cam([-.1, .14, 0], .42, [1.5, 3, 0], { phone: 1.08 }), labels: [{ name: ['1 · الخزّان', '1 · The barrel'], at: [-2.6, 8.4, -.8], dy: -70, dx: -30 }, { name: ['2 · التروس', '2 · The wheels'], at: [8.6, 3.3, -1], dy: -88, dx: 6 }, { name: ['3 · عجلة التوازن', '3 · The balance'], at: [3.1, -2.2, 0], dy: 84, dx: 10 }], leave: t => t.viewer.speed(1), acts: [button(['أبطأ', 'Slower'], t => t.viewer.speed(.15)), button(['بسرعته الحقيقية', 'True speed'], t => t.viewer.speed(1))] },
  { title: ['مادةٌ من طبقات', 'Made of layers'], text: ['ألياف دقيقة من السيليكا رُصّت طبقة فوق طبقة ثم ضُغطت. وحين تُقصّ العلبة منها يظهر التموّج، فلا تتشابه علبتان.', 'Fine silica fibres are laid down layer upon layer, then pressed. When the case is cut from them the waves appear, and no two cases are alike.'], view: cam([-.3, .5, 0], .3, [-9, 18, 2], { phone: 1.15 }), acts: [] },
  opened(['العلبة نفسها ثلاث قطع مقوّسة تتبع شكل المعصم، والحركة معلّقة بينها.', 'The case itself is three curved pieces that follow the wrist, with the movement held between them.'])
];

export const LESSONS = { horse, 'royal-oak-tourbillon': tourbillon, nautilus, 'royal-oak': royalOak, 'paul-newman': paulNewman, pepsi, 'rm-67-02': rm };
