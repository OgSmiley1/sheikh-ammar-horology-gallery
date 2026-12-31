'use strict';
window.museumListening = ({G, set, say, root, room, label, reading}) => {
  const lines = {
  "watch": [
    "حيّاكم الله في قاعة الساعات. تحت القبّة، انظروا عند السادسة. هناك يدور التوربيون الطائر، والعقارب على توقيت عَجمان.",
    "Welcome to the gallery. Beneath the dome, look at six o’clock. The flying tourbillon turns there, while the hands keep Ajman time."
  ],
  "sky": [
    "ارفعوا أبصاركم. هكذا بدت سماء عَجمان فجر يوم مولد سموّه. ومن الشرق، تطلع كوكبة الفرس.",
    "Look up. These are the stars over Ajman at dawn on the day His Highness was born. In the east, Pegasus is rising."
  ],
  "portrait": [
    "أمامكم سموّ الشيخ عمّار بن حميد النعيمي، وليّ عهد عَجمان. وفي الأروقة، سترون كلّ قطعة على معصم سموّه.",
    "Before you is His Highness Sheikh Ammar bin Humaid Al Nuaimi, Crown Prince of Ajman. In the galleries, each timepiece appears on his wrist."
  ],
  "60021": [
    "ابدؤوا بالقمر عند السادسة. حوله حلقة التاريخ، وفوق العقارب نافذتان لليوم والشهر.",
    "Start with the moon at six. The date circles it. Above the hands, two windows show the day and the month."
  ],
  "60008": [
    "أين تجدون الصقر؟ تأمّلوا المساحة بين عدّادات دايتونا الثلاثة. هناك يظهر صقر قريش.",
    "Can you spot the falcon? Look between the three counters on this Daytona. There is the Hawk of Quraysh."
  ],
  "90002": [
    "تأمّلوا تدرّج اللون في حجر اليَشْم الأخضر. وإلى جواره، تتبّعوا دوران قفص التوربيون.",
    "Notice the subtle changes of colour in the green jade. Beside the stone, follow the turning cage of the tourbillon."
  ],
  "60024": [
    "أيّهما يتحرّك؟ اللهب حول العين من ذهبٍ أحمر منحوت. أمّا الحركة، ففي قفص التوربيون القريب منها.",
    "Which part moves? The flames around the eye are carved from red gold. Look just beside them for the turning tourbillon."
  ],
  "90008": [
    "على الميناء، رأس حصانٍ عربيّ. وخلفه مُكرِّر الدقائق. لو أغمضتم أعينكم، كيف تعرفون الوقت؟",
    "On the dial, an Arabian horse. Behind it, a minute repeater. If you closed your eyes, how would you tell the time?"
  ],
  "60012": [
    "يجمع هذا التصميم بين ميناء بول نيومان وسوار أخضر. ولا يزال رقم المرجع قيد التحقّق.",
    "A green strap frames this Paul Newman dial. The reference is still under review."
  ],
  "60014": [
    "حول العدّادات الثلاثة، يمتدّ مقياس السرعة على الإطار. ولا يزال رقم المرجع قيد التحقّق.",
    "A speed scale surrounds the three counters. The reference remains under review."
  ],
  "60022": [
    "تنساب الخطوط الأفقية للميناء الأزرق بين ثلاثة عدّادات.",
    "Horizontal ribs run between three registers on the blue Nautilus dial."
  ],
  "60029": [
    "تُبقي «لا مونتويا» على دوائر الكرونوغراف وتفتح ما بينها.",
    "La Montoya keeps the circles of the chronograph and opens the spaces between them."
  ],
  "60004": [
    "في الأزرق الجليدي مربّعات دقيقة تلتقط الضوء من حافّة وتردّه من أخرى.",
    "Tiny squares catch light along opposing edges of the ice-blue dial."
  ],
  "60005": [
    "عند السادسة، ينفتح الميناء بلون السلمون على توربيون طائر.",
    "On the salmon dial, a flying tourbillon opens at six."
  ],
  "60027": [
    "عند حافّة الفتحة في الميناء الأحمر، يظهر دوران القفص داخل الإطار الثابت.",
    "At the opening in the red dial, notice how the cage turns within a stationary rim."
  ],
  "60007": [
    "ينحني اسم اليوم مع الميناء، فيما تكبّر العدسة رقم التاريخ.",
    "The day curves along the top of the dial, while a lens magnifies the date."
  ],
  "60025": [
    "يمتدّ لون سيريل كونغو من جسر إلى آخر، ثم يختفي في الفراغ بينهما.",
    "Cyril Kongo’s colour travels across a bridge, breaks over an opening and resumes on another plane."
  ],
  "60011": [
    "انظروا إلى طرف كل تدريجة داخل العدّاد، حيث يظهر مربّع صغير.",
    "Look closely at the tiny squares at the tips of the markings inside each counter."
  ],
  "60003": [
    "يمنح الخزف الأبيض الميناء الأزرق حدّاً واضحاً.",
    "White ceramic draws a crisp boundary around blue."
  ],
  "60002": [
    "ابحثوا عن المسار بين برميل النابض وعجلة التوازن.",
    "Follow the route from the mainspring to the balance."
  ],
  "60016": [
    "في تعديل «أبوظبي» تمتدّ الشفافية إلى جوانب العلبة.",
    "In the Abu Dhabi customisation, transparency extends to the case sides."
  ],
  "60017": [
    "تلتقي أطراف الياقوت الأزرق بقطع الباغيت حول الإطار.",
    "Baguette sapphires meet edge to edge around the bezel."
  ],
  "60020": [
    "في نوتيلوس هذه يقابل انتظامُ الخطوط الزيتونية على الميناء انتظامَ أحجار الإطار.",
    "Olive ridges across the dial answer the row of stones around the bezel."
  ],
  "120001": [
    "على خلفية الكربون الداكنة تتوزّع الألوان بحسب مواقع العدّادات.",
    "Colour marks out the registers against dark carbon."
  ],
  "60013": [
    "على جانب العلبة، يحيط بكلّ ضاغط طوقٌ لولبيّ.",
    "At the side of the case, a screw collar surrounds each pusher."
  ],
  "60019": [
    "تتبّعوا دوائر الأزرق والرمادي حتّى يتغيّر اتجاه النقش في الوسط.",
    "Follow the blue and grey circles to the centre, where the engraving changes direction."
  ],
  "60001": [
    "في سواد فانتا بلاك تكاد المسافة بين العقارب والميناء تختفي.",
    "Vantablack all but erases the distance between hands and dial."
  ],
  "90001": [
    "تحت المينا الزرقاء الشفّافة تموّجات محفورة في الذهب.",
    "Waves engraved in gold lie beneath translucent blue enamel."
  ],
  "60010": [
    "على الميناء النيزكي خطوط متقاطعة لا تتبع تدريجاً.",
    "Intersecting lines in the meteorite follow no scale."
  ],
  "60009": [
    "يدور عقرب الساعات المحلي مرتين في اليوم، ويكتفي عقرب التوقيت الثاني بدورة واحدة.",
    "The local hour hand makes two circuits a day. The GMT hand makes one."
  ],
  "60026": [
    "تُرسم هيئة العلبة المنحنية مرةً أخرى داخلها بخطوط الجسور المائلة.",
    "Angled bridges echo the sweep of the curved case."
  ],
  "60006": [
    "على ميناء بلون السلمون ينساب نقش المربّعات حتى حافّة نافذة التاريخ.",
    "A fine grid runs up to the date aperture on the salmon dial."
  ],
  "60015": [
    "يتبدّل الأزرق حول العدّادات مع ميل المعصم.",
    "Blue shifts around the counters as the wrist turns."
  ],
  "60028": [
    "لكلّ ميناء عجلة توازن، وتميل العجلتان إلى التوافق في الإيقاع.",
    "Each dial has its own balance wheel. The two tend to settle into the same rhythm."
  ],
  "60023": [
    "على حلقة المدن، ابحثوا عن المنامة واقرؤوا توقيتها على القرص المجاور.",
    "Find Manama on the city ring and read its time on the adjacent disc."
  ],
  "60018": [
    "عند السفر يفترق عقربا الساعات، فيبقى أحدهما على توقيت الديار.",
    "When travelling, two hour hands part, one keeping home time."
  ],
  "90004": [
    "لعُشر الثانية عقربٌ خاصّ به على التدريج المحيط بالميناء.",
    "A separate hand measures tenths of a second on the outer scale."
  ],
  "180001": [
    "في مشروع أندريا بيرلو، يحدّد إطار الغوص دائرة واضحة حول حركة مفرّغة.",
    "In the Andrea Pirlo project, the diving bezel draws a firm circle around an openworked movement."
  ],
  "60043": [
    "تنقل «إنفرتو» جانباً من الحركة إلى الواجهة.",
    "InVerto brings the movement to the front."
  ],
  "190002": [
    "قبل أن يأخذ التنّين ألوانه، ترسم أسلاك الذهب حدوده.",
    "Fine gold wires draw the dragon before the enamel gives it colour."
  ],
  "60045": [
    "في الكرونوغراف الارتدادي تكفي ضغطة أثناء القياس لينطلق توقيت جديد من الصفر.",
    "Press during a running interval and the flyback begins another from zero."
  ],
  "190003": [
    "يصل عقرب الثواني إلى أعلى الميناء مبكّراً، وينتظر ثانيتين حتّى تتحرّك الدقائق.",
    "The seconds hand arrives at twelve early, then waits two seconds for the minute hand to move."
  ],
  "200001": [
    "عند الثانية عشرة تختارون المدينة، فيدقّ مكرّر الدقائق توقيتها.",
    "Select a city at twelve and the minute repeater chimes the time in that city."
  ],
  "200002": [
    "داخل هذه العلبة الصغيرة، يجتمع التقويم الدائم والتوربيون ومُكرّر الدقائق.",
    "A perpetual calendar, a tourbillon and a minute repeater fit inside this small case."
  ],
  "150001": [
    "لا يفصح الميناء الأسود إلا عن كلمة «توربيون» عند الساعة السادسة.",
    "The restrained black dial gives little away beyond the word TOURBILLON at six o’clock."
  ],
  "200003": [
    "في أعلى الميناء نافذتان لليوم والشهر، وفي أسفله يظهر القمر.",
    "Two windows at the top show the day and month. Look below for the moon."
  ],
  "200004": [
    "بعد إصدارات المعادن الثمينة، اختارت باتيك فيليب الفولاذ لهذه النسخة.",
    "After a series in precious metals, Patek Philippe chose steel for this edition."
  ],
  "200005": [
    "عقربا ثوانٍ ينطلقان معاً، ثم ينتظر أحدهما ويمضي الآخر.",
    "Two seconds hands leave together, then one waits while the other goes on."
  ],
  "200006": [
    "طُرح هذا الكرونوغراف عام ١٩٤٠، واستمدّ لقبه الإيطالي «تاستي توندي» من زرّيه المستديرين.",
    "Introduced in 1940, this chronograph earned its Italian nickname, Tasti Tondi, from its rounded pushers."
  ],
  "200007": [
    "عبر فتحة الميناء تظهر شفرات فولاذية مرنة تنقل التوقيت بين منطقتين.",
    "The dial opening reveals flexible steel blades that shift the display between time zones."
  ],
  "200008": [
    "يمتدّ اللون الكاكي من الميناء إلى الحزام، وتفصل بينهما علبة من الذهب الأبيض.",
    "Khaki flows from dial to strap, framed by a white gold case."
  ],
  "200009": [
    "تأمّلوا كيف يتغيّر الأخضر الزيتوني مع كل خطّ أفقي على الميناء.",
    "Notice the olive green shifting along the horizontal ridges of the dial."
  ],
  "200010": [
    "انظروا إلى عقربَي الساعات والدقائق. غاب عقرب الثواني وغابت نافذة التاريخ.",
    "Look at the hour and minute hands. There is no seconds hand and no date window."
  ],
  "200011": [
    "خلف الميناء الذهبي، تمدّ آلية القوّة الثابتة التوربيون بالطاقة على فترات منتظمة.",
    "Behind the gold dial, a constant force mechanism delivers energy to the tourbillon at regular intervals."
  ],
  "200012": [
    "تتبّعوا انحناءة العلبة، ثم انظروا كيف تتبعها جسور الحركة.",
    "Trace the curve of the case and see how the bridges of the movement follow it."
  ],
  "200013": [
    "استغنى رجب ريجبي عن الميناء، لتكون الحركة بلمساتها الأخيرة اليدوية هي وجه الساعة.",
    "Rexhep Rexhepi left the dial off so the hand-finished movement could be the face."
  ],
  "200014": [
    "ذهبٌ من الخارج، ولون الشمبانيا من الداخل، وثلاثة عدّاداتٍ سوداء بمؤشراتها المربّعة الصغيرة التي منحت هذا الميناء شهرته.",
    "Gold outside, champagne within, and three black counters with the small square markers that made this dial famous."
  ],
  "60047": [
    "زرقةٌ واحدة تجمع العلبة والسوار والميناء.",
    "One blue runs through the case, the bracelet and the dial."
  ],
  "200016": [
    "هذه أقدم ساعات المجموعة. تأمّلوا إطار الكرونوغراف الذي يدور باليد.",
    "The oldest timepiece here has a chronograph bezel that turns by hand."
  ],
  "200017": [
    "في أعلى الأحجية الملوّنة، تحلّ كلمة طيّبة محلّ اسم اليوم.",
    "Above the colourful jigsaw, a kind word takes the place of the weekday."
  ],
  "200018": [
    "كرونوغراف يقيس جزءاً من مئةٍ من الثانية عبر ثلاثة عدّادات.",
    "A chronograph that reads a hundredth of a second across three counters."
  ],
  "200019": [
    "وضع سيمون بريت اسمه في أعلى الميناء، وأهدى اسم الساعة إلى الحِرفيين الذين أبدعوها معه.",
    "Simon Brette signed the dial at the top and named the watch for the artisans who made it with him."
  ]
};
  function line(id, w) {
    if (!id) return '';
    if (lines[id]) return say(...lines[id]);
    if (!w) return '';
    const eye = local(w, 'eye');
    const text = eye || local(w, 'editorial') || local(w, 'description') || local(w, 'name');
    return eye ? text : text.split(/(?<=[.!؟])\s+/u)[0];
  }
  function recording(id) {
    const lang = state.ar ? 'ar' : 'en';
    return Object.hasOwn(lines, id) ? lang + '/' + id + '.mp3' : '';
  }
  const css = document.createElement('link');
  css.rel = 'stylesheet'; css.href = new URL('listening.css', root).href;
  document.head.append(css);
  const button = (name, action) => {
    const b = document.createElement('button');
    b.type = 'button'; b.className = 'listen-' + name; b.onclick = action;
    return b;
  };
  const quick = button('quick', () => {
    set(false);
    if (tour.timer) $('#tourPlay').click();
    showStop(0);
    $('#tourName').setAttribute('tabindex', '-1');
    $('#tourName').focus({preventScroll:true});
    $('#tourImage').scrollIntoView({block:'center', behavior:'instant'});
    $('#tourPlay').click();
    G.quick = true;
    set(true);
  });
  $('#illustratedTour').after(quick);
  // Printed gallery numbers are permanent. Keep them independent of the live sort order.
  const labels = [60008, 90002, 60024, 60021, 60022, 60029, 60004, 60005, 60027, 60007, 60025, 60011, 60012, 60003, 60014, 60002, 60016, 60017, 60020, 120001, 60013, 60019, 60001, 90001, 60010, 60009, 60026, 60006, 60015, 60028, 60023, 60018, 90004, 90008, 180001, 60043, 190002, 60045, 190003, 200001, 200002, 150001, 200003, 200004, 200005, 200006, 200007, 200008, 200009, 200010, 200011, 200012, 200013, 200014, 60047, 200016, 200017, 200018, 200019];
  function galleryOrder() {
    const byId = new Map(state.all.map(w => [Number(w.id), w]));
    const ordered = labels.map(id => byId.get(id)).filter(Boolean);
    return ordered.concat(state.all.filter(w => !labels.includes(Number(w.id))));
  }
  const finder = document.createElement('details');
  finder.className = 'listen-find';
  const heading = document.createElement('summary');
  const form = document.createElement('form');
  const input = document.createElement('input');
  input.type = 'text'; input.inputMode = 'numeric'; input.maxLength = 2;
  input.autocomplete = 'off'; input.dir = 'ltr'; input.placeholder = '01';
  const go = document.createElement('button'); go.type = 'submit';
  const error = document.createElement('span'); error.setAttribute('role','status');
  form.append(input,go); finder.append(heading,form,error); quick.after(finder);
  input.oninput = () => { error.textContent = ''; };
  form.onsubmit = e => {
    e.preventDefault();
    const n = input.value.trim().replace(/[٠-٩۰-۹]/g, d => String(d.charCodeAt(0) & 15));
    const id = /^\d{1,2}$/.test(n) && labels[Number(n)-1];
    const item = id && state.all.find(w => Number(w.id) === id);
    if (!item) {
      error.textContent = say('أدخلوا رقماً من ٠١ إلى ٥٩.', 'Enter a number from 01 to 59.');
      input.focus(); return;
    }
    error.textContent = ''; set(false);
    state.list = galleryOrder();
    openDetail(item);
  };
  const note = $('#guideNote'), toggle = $('#guideToggle'), hb = $('#hallGuide');
  const language = button('lang', () => changeLanguage());
  language.classList.add('hall-key');
  language.id = 'hallLang';
  hb.after(language);
  let mute, timer;
  function stopChime() {
    clearTimeout(timer);
    if (mute) { mute(); mute = null; G.status = ''; reading(false); }
  }
  function chime() {
    if (mute) { stopChime(); paint(); return; }
    set(false);
    const {h,m} = ajmanNow(), gongs = window.museumGongs;
    const list = gongs.strikes(h,m);
    try { mute = gongs.ring(list); } catch { mute = null; }
    const time = gongs.reading({h:h%12||12,q:Math.floor(m/15),m:m%15});
    G.status = mute ? time : say('الرنين غير متاح. ', 'Audio unavailable. ') + time;
    if (mute) {
      reading(true);
      timer = setTimeout(() => { stopChime(); paint(); }, 1000 * (list.at(-1).at + 2.4));
    }
    paint();
  }
  function sheet() {
    const ref = $('.sheet-copy .ref');
    if (!ref || $('#sheetListen')) return;
    // Direct QR links can open before the guide script arrives. Keep the
    // catalogue intact and preserve shorter, curated routes such as the three stops.
    if (state.selected && state.list === state.all) {
      state.list = galleryOrder();
      const i = state.list.indexOf(state.selected);
      if (i >= 0) {
        const position = (i + 1) + ' / ' + state.list.length;
        $('#detailPosition').textContent = say(indic(position),position);
        $('#detailPrev').disabled = i === 0;
        $('#detailNext').disabled = i === state.list.length - 1;
      }
    }
    const panel = document.createElement('div');
    panel.className = 'listen-panel'; panel.id = 'sheetListen';
    const main = button('main', () => set(!G.on));
    const replay = button('again', () => set(true));
    const bell = button('chime', chime);
    const status = document.createElement('small'); status.setAttribute('role','status');
    const copy = document.createElement('p');
    panel.append(main, replay, bell, status, copy);
    ref.after(panel);
  }
  function paint() {
    language.textContent = say('EN', 'عربي');
    language.lang = say('en', 'ar');
    language.setAttribute('aria-label', say('Switch to English', 'التبديل إلى العربية'));
    quick.textContent = say('استمعوا إلى ثلاث قطع', 'Listen to three timepieces');
    quick.disabled = go.disabled = !state.all.length;
    heading.textContent = say('معكم رقم القطعة؟', 'Have a gallery number?');
    input.setAttribute('aria-label',say('رقم القطعة','Gallery number'));
    go.textContent = say('افتحوا القطعة', 'Find timepiece');
    error.textContent = '';
    const name = G.on ? say('إيقاف الدليل','Stop guide') : say('الدليل الصوتي','Audio guide');
    for (const b of [toggle,hb,$('#sheetListen .listen-main')]) {
      if (!b) continue;
      b.setAttribute('aria-pressed', String(G.on));
      const s = b.querySelector('span') || b;
      s.textContent = name;
      b.title = G.status || name;
    }
    const story = G.on ? [G.text,G.status].filter(Boolean).join(' · ') : '';
    note.textContent = G.target === 'tour' ? story : '';
    // Keep the card at the height measured by the 3D room. Use the existing story area.
    if (G.target === 'hall' && G.on) {
      hb.setAttribute('aria-description',story);
      if (G.status && !G.u && !G.player) label.textContent = say('النص فقط','Text only');
    } else hb.removeAttribute('aria-description');
    const panel = $('#sheetListen');
    if (panel) {
      const again = panel.querySelector('.listen-again'), bell = panel.querySelector('.listen-chime');
      again.textContent = say('إعادة الاستماع','Replay'); again.hidden = !G.on;
      bell.hidden = ![90001,90008,150001,200001,200002].includes(Number(G.id));
      bell.textContent = mute ? say('إيقاف الرنين','Stop chime') : say('اسمعوا توقيت عجمان · محاكاة','Hear Ajman time · simulation');
      const number = labels.indexOf(Number(G.id)) + 1;
      const code = String(number).padStart(2,'0');
      const caption = number ? say('القطعة ' + indic(code), 'Gallery No. ' + code) : '';
      panel.querySelector('small').textContent = [caption, G.status].filter(Boolean).join(' · ');
      panel.querySelector('p').textContent = G.on ? G.text : '';
    }
  }
  toggle.onclick = hb.onclick = () => set(!G.on);
  return {line,recording,paint,sheet,stopChime};
};
