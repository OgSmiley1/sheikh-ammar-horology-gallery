'use strict';
window.museumListening = ({G, set, say, root, room, label, reading}) => {
  const lines = {
  "60008": [
    "أين تجدون الصقر؟ تأمّلوا المساحة بين عدّادات دايتونا الثلاثة. هناك يظهر صقر قريش.",
    "Can you spot the falcon? Look between the three counters on this Daytona. There is the Hawk of Quraysh."
  ],
  "60012": [
    "يجمع هذا التصميم بين ميناء بول نيومان وسوار أخضر. ولا يزال رقم المرجع قيد التحقّق.",
    "A green strap frames this Paul Newman dial. The reference is still under review."
  ],
  "60014": [
    "حول العدّادات الثلاثة، يمتدّ مقياس السرعة على الإطار. ولا يزال رقم المرجع قيد التحقّق.",
    "A speed scale surrounds the three counters. The reference remains under review."
  ],
  "60021": [
    "ابدؤوا بالقمر عند السادسة. حوله حلقة التاريخ، وفوق العقارب نافذتان لليوم والشهر.",
    "Start with the moon at six. The date circles it. Above the hands, two windows show the day and the month."
  ],
  "60024": [
    "أيّهما يتحرّك؟ اللهب حول العين من ذهبٍ أحمر منحوت. أمّا الحركة، ففي قفص التوربيون القريب منها.",
    "Which part moves? The flames around the eye are carved from red gold. Look just beside them for the turning tourbillon."
  ],
  "90002": [
    "تأمّلوا تدرّج اللون في حجر اليَشْم الأخضر. وإلى جواره، تتبّعوا دوران قفص التوربيون.",
    "Notice the subtle changes of colour in the green jade. Beside the stone, follow the turning cage of the tourbillon."
  ],
  "90008": [
    "على الميناء، رأس حصانٍ عربيّ. وخلفه مُكرِّر الدقائق. لو أغمضتم أعينكم، كيف تعرفون الوقت؟",
    "On the dial, an Arabian horse. Behind it, a minute repeater. If you closed your eyes, how would you tell the time?"
  ],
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
  ]
};
  const recorded = {ar:[], en:[]};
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
    return recorded[lang].includes(String(id)) ? lang + '/' + id + '.mp3' : '';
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
    if (tour.timer) $('#tourPlay').click();
    if (G.on) set(false);
    showStop(0);
    $('#tourName').setAttribute('tabindex', '-1');
    $('#tourName').focus({preventScroll:true});
    $('#tourImage').scrollIntoView({block:'center', behavior:'instant'});
    set(true);
    if (!tour.timer) $('#tourPlay').click();
  });
  $('#illustratedTour').after(quick);
  const note = $('#guideNote'), toggle = $('#guideToggle'), hb = $('#hallGuide');
  let mute, timer;
  function stopChime() {
    clearTimeout(timer);
    if (mute) { mute(); mute = null; reading(false); }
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
    quick.textContent = say('استمعوا إلى ثلاث قطع', 'Listen to three timepieces');
    quick.disabled = !state.all.length;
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
      panel.querySelector('small').textContent = G.status;
      panel.querySelector('p').textContent = G.on ? G.text : '';
    }
  }
  toggle.onclick = hb.onclick = () => set(!G.on);
  return {line,recording,paint,sheet,stopChime};
};
