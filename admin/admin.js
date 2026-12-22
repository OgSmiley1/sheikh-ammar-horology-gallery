// The keeper's board. The museum is a static site in a public repository, so there is no server
// to check a password. What lets anyone publish is a GitHub key that only the owner can make; it
// is pasted once on each device and sealed there with the password (PBKDF2, AES-GCM). The
// password, its hash and the key are never written to the repository or sent anywhere else.
//
// Everything the board changes is one file, owner/edits.json, and the pictures beside it in
// owner/photos/. app.js lays that file over the museum. Each publish is one commit, so every
// version can be brought back.
const EDITS = '/sheikh-ammar-horology-gallery/owner/edits.json', ROOT = EDITS.slice(0, -16);
const REPO = 'OgSmiley1/sheikh-ammar-horology-gallery', BRANCH = 'gh-pages-preview', API = `https://api.github.com/repos/${REPO}`;
const VAULT = 'museum-keeper', DRAFT = 'museum-keeper-draft', ROUNDS = 600000, IDLE = 30 * 60e3;
const PAGES = [['', 'الرئيسية', 'Home'], ['collection/', 'المجموعة', 'The Collection'], ['exhibition/', 'المعرض', 'The Exhibition'], ['his-highness/', 'صاحب السمو', 'His Highness'], ['watchmaking/', 'صناعة الساعات', 'Watchmaking'], ['vitrine/', 'بين يديك', 'In Your Hands']];
const FIELDS = [['name', 'الاسم', 'Name'], ['reference', 'الرقم المرجعي', 'Reference'], ['editorial', 'الحكاية', 'Story', 1], ['material', 'المادة', 'Material'], ['caseSize', 'القطر', 'Diameter'], ['movement', 'الحركة', 'Movement'], ['powerReserve', 'احتياطي الطاقة', 'Power reserve'], ['complications', 'التعقيدات', 'Complications']];
const KEY_PAGE = 'https://github.com/settings/personal-access-tokens/new?' + new URLSearchParams({ name: 'Museum keeper', description: 'Edits the museum from its own page', target_name: 'OgSmiley1', expires_in: '365', contents: 'write' });

const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const store = { get(k) { try { return localStorage.getItem(k); } catch { return null; } }, set(k, v) { try { localStorage.setItem(k, v); return true; } catch { return false; } }, del(k) { try { localStorage.removeItem(k); } catch { /* nothing kept */ } } };
let ar = store.get('museum-language') !== 'en', token = null, ledger = [], base = { v: 1 }, draft = { v: 1 }, restoreFrom = null, idle = 0, busy = false;
const T = (a, e) => ar ? a : e;
const esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const clone = o => JSON.parse(JSON.stringify(o)), same = (a, b) => JSON.stringify(a) === JSON.stringify(b), plain = o => o && typeof o === 'object' && !Array.isArray(o);
const num = v => ar ? String(v).replace(/\d/g, d => '٠١٢٣٤٥٦٧٨٩'[d]) : String(v);
const say = (msg, bad) => { const t = $('#toast'); t.textContent = msg; t.className = bad ? 'bad' : ''; t.hidden = false; clearTimeout(say.t); say.t = setTimeout(() => { t.hidden = true; }, bad ? 9000 : 4500); };

// ————— the seal —————
const b64 = buf => { const u = new Uint8Array(buf); let s = ''; for (let i = 0; i < u.length; i += 32768) s += String.fromCharCode(...u.subarray(i, i + 32768)); return btoa(s); };
const raw = s => Uint8Array.from(atob(s), c => c.charCodeAt(0));
async function sealKey(password, salt) {
  const k = await crypto.subtle.importKey('raw', new TextEncoder().encode(password), 'PBKDF2', false, ['deriveKey']);
  return crypto.subtle.deriveKey({ name: 'PBKDF2', hash: 'SHA-256', salt, iterations: ROUNDS }, k, { name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']);
}
async function seal(password, secret) {
  const salt = crypto.getRandomValues(new Uint8Array(16)), iv = crypto.getRandomValues(new Uint8Array(12));
  const data = await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, await sealKey(password, salt), new TextEncoder().encode(secret));
  return store.set(VAULT, JSON.stringify({ salt: b64(salt), iv: b64(iv), data: b64(data) }));
}
async function unseal(password) {
  const v = JSON.parse(store.get(VAULT));
  return new TextDecoder().decode(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: raw(v.iv) }, await sealKey(password, raw(v.salt)), raw(v.data)));
}

// ————— GitHub —————
async function gh(path, { method = 'GET', body, accept = 'application/vnd.github+json', key = token } = {}) {
  let r;
  try { r = await fetch(API + path, { method, cache: 'no-store', headers: { Authorization: `Bearer ${key}`, Accept: accept, 'X-GitHub-Api-Version': '2022-11-28' }, body: body && JSON.stringify(body) }); }
  catch { throw Object.assign(Error('offline'), { status: 0 }); }
  if (!r.ok) throw Object.assign(Error(`${r.status}`), { status: r.status, detail: (await r.json().catch(() => ({}))).message });
  return r.status === 204 ? null : r.json();
}
const why = e => e.status === 0 ? T('لا يوجد اتصال بالإنترنت. ما كتبته محفوظ على هذا الجهاز.', 'There is no internet connection. What you wrote is saved on this device.')
  : e.status === 401 ? T('انتهت صلاحية المفتاح أو أُلغي. اختر «نسيان هذا الجهاز» ثم أنشئ مفتاحاً جديداً.', 'The key has expired or was cancelled. Choose “Forget this device”, then make a new key.')
  : e.status === 403 || e.status === 404 ? T('هذا المفتاح لا يملك إذن التعديل على المتحف. تأكّد من اختيار مستودع المتحف عند إنشائه.', 'This key is not allowed to edit the museum. Make sure the museum’s repository was selected when it was made.')
  : T('لم ينجح الأمر. ما كتبته محفوظ؛ حاول بعد قليل.', 'That did not work. What you wrote is saved; try again in a moment.') + ` (${e.detail || e.message})`;
const readEdits = async ref => { try { const e = await gh(`/contents/owner/edits.json?ref=${ref}`, { accept: 'application/vnd.github.raw+json' }); return e?.v === 1 ? e : { v: 1 }; } catch (e) { if (e.status === 404) return { v: 1 }; throw e; } };
const listPhotos = async ref => { try { return Object.fromEntries((await gh(`/contents/owner/photos?ref=${ref}`)).map(f => ['photos/' + f.name, f.sha])); } catch (e) { if (e.status === 404) return {}; throw e; } };

// ————— pictures waiting to be published are kept in this browser's own database —————
const db = () => new Promise((ok, no) => { const r = indexedDB.open('museum-keeper', 1); r.onupgradeneeded = () => r.result.createObjectStore('photos'); r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error); });
const idb = async (mode, f) => { const d = await db(); return new Promise((ok, no) => { const t = d.transaction('photos', mode), q = f(t.objectStore('photos')); t.oncomplete = () => { d.close(); ok(q?.result); }; t.onerror = () => { d.close(); no(t.error); }; }); };
const waiting = new Map(), urls = new Map();
async function loadWaiting() {
  waiting.clear(); const keys = await idb('readonly', s => s.getAllKeys()), blobs = await idb('readonly', s => s.getAll());
  keys.forEach((k, i) => waiting.set(k, blobs[i]));
}
async function keepPhoto(name, blob) { waiting.set(name, blob); await idb('readwrite', s => s.put(blob, name)); }
const photoUrl = p => { if (waiting.has(p)) { if (!urls.has(p)) urls.set(p, URL.createObjectURL(waiting.get(p))); return urls.get(p); } return ROOT + 'owner/' + p; };

// ————— the draft —————
// three-way: what this board changed wins; everything else follows what is published now
function merge3(b, m, t) {
  const out = {};
  for (const k of new Set([...Object.keys(t), ...Object.keys(m)])) {
    const v = same(m[k], b[k]) ? t[k] : plain(m[k]) && plain(t[k]) ? merge3(plain(b[k]) ? b[k] : {}, m[k], t[k]) : m[k];
    if (v !== undefined && !(plain(v) && !Object.keys(v).length)) out[k] = v;
  }
  return out;
}
const tidy = e => { for (const s of ['words', 'watches', 'added', 'hidden', 'images', 'gallery']) { if (!plain(e[s])) continue; for (const k of Object.keys(e[s])) { const v = e[s][k]; if (!plain(v)) continue; if (plain(v.extra) && !Object.keys(v.extra).length) delete v.extra; if (!Object.keys(v).length) delete e[s][k]; } if (!Object.keys(e[s]).length) delete e[s]; } return e; };
function save() { tidy(draft); if (!store.set(DRAFT, JSON.stringify({ base, draft, restoreFrom }))) say(T('تعذّر حفظ المسودّة على هذا الجهاز.', 'The draft could not be saved on this device.'), true); bar(); }
const at = (section, key) => ((draft[section] ||= {})[key] ||= {});
const usedPhotos = e => new Set((JSON.stringify(e).match(/photos\/[\w.-]+/g) || []));
function changes() {
  const list = [], name = s => { const w = pieces(true).find(w => w.slug === s) || base.added?.[s]; return w ? (ar ? w.nameAr : w.nameEn) || w.nameEn || w.nameAr || s : s; };
  const diff = s => [...new Set([...Object.keys(base[s] || {}), ...Object.keys(draft[s] || {})])].filter(k => !same(base[s]?.[k], draft[s]?.[k]));
  diff('watches').forEach(k => list.push(T('تعديل: ', 'Edited: ') + name(k)));
  diff('added').forEach(k => list.push((!base.added?.[k] ? T('ساعة جديدة: ', 'New watch: ') : !draft.added?.[k] ? T('حُذفت: ', 'Removed: ') : T('تعديل: ', 'Edited: ')) + name(k)));
  diff('hidden').forEach(k => list.push((draft.hidden?.[k] ? T('إخفاء: ', 'Hidden: ') : T('إظهار: ', 'Shown again: ')) + name(k)));
  const words = diff('words').length, pics = diff('images').length, shots = diff('gallery').length;
  if (words) list.push(T(`نصوص الصفحات: ${num(words)}`, `Page wording: ${words}`));
  if (pics) list.push(T(`صور الصفحات: ${num(pics)}`, `Page pictures: ${pics}`));
  if (shots) list.push(T(`صور صاحب السمو: ${num(shots)}`, `Photographs of His Highness: ${shots}`));
  return list;
}
const original = slug => ledger.find(w => w.slug === slug);
const pieces = all => [...ledger, ...Object.entries(draft.added || {}).map(([slug, f]) => ({ slug, ...f, own: true }))].map(w => ({ ...w, ...(draft.watches?.[w.slug] || {}) })).filter(w => all || !draft.hidden?.[w.slug]);
const thumbOf = w => w.photo ? photoUrl(w.small || w.photo) : ROOT + `assets/royal/v/${w.slug}-400.webp`;
// the draft as the museum would read it, for the preview: waiting pictures become local addresses
window.museumDraft = () => JSON.parse(JSON.stringify(draft).replace(/photos\/[\w.-]+/g, p => waiting.has(p) ? photoUrl(p) : p));

// ————— frame —————
const VIEWS = { watches: viewWatches, watch: viewWatch, words: viewWords, pictures: viewPictures, history: viewHistory };
const go = h => { location.hash = h; };
function frame(html, tab) {
  document.documentElement.lang = ar ? 'ar' : 'en'; document.documentElement.dir = ar ? 'rtl' : 'ltr'; document.title = T('إدارة المتحف', 'Museum keeper');
  const tabs = [['watches', T('الساعات', 'Watches')], ['words', T('النصوص', 'Wording')], ['pictures', T('الصور', 'Pictures')], ['history', T('السجلّ', 'History')]];
  $('#app').innerHTML = `<header class="top"><a class="mark" href="${ROOT || '/'}" title="${esc(T('المتحف', 'The museum'))}">ع</a><h1>${T('إدارة المتحف', 'Museum keeper')}</h1><button type="button" id="lang" lang="${ar ? 'en' : 'ar'}">${ar ? 'EN' : 'عربي'}</button>${token ? `<button type="button" id="lock">${T('قفل', 'Lock')}</button>` : ''}</header>
${token ? `<nav class="tabs" aria-label="${T('أقسام الإدارة', 'Sections')}">${tabs.map(([k, l]) => `<a href="#${k}"${k === tab ? ' aria-current="page"' : ''}>${l}</a>`).join('')}</nav>` : ''}<main>${html}</main>${token ? '<footer class="bar" id="bar"></footer>' : ''}`;
  $('#lang').onclick = () => { ar = !ar; store.set('museum-language', ar ? 'ar' : 'en'); render(); };
  if (token) { $('#lock').onclick = lock; bar(); }
}
function bar() {
  const el = $('#bar'); if (!el) return;
  const n = changes().length;
  el.innerHTML = `<p>${n ? T(`${num(n)} من التغييرات لم تُنشر بعد`, `${n} change${n > 1 ? 's' : ''} not published yet`) : T('لا تغييرات بانتظار النشر', 'Nothing waiting to be published')}</p><button type="button" id="preview">${T('معاينة', 'Preview')}</button>${n ? `<button type="button" id="discard">${T('تراجع عن الكل', 'Undo all')}</button><button type="button" class="main" id="publish">${T('انشر', 'Publish')}</button>` : ''}`;
  $('#preview').onclick = openPreview;
  if (n) { $('#discard').onclick = discard; $('#publish').onclick = askPublish; }
}
function render() {
  if (!token) return gate();
  const [tab, ...rest] = decodeURIComponent(location.hash.slice(1) || 'watches').split('/');
  (VIEWS[tab] || viewWatches)(rest.join('/')); scrollTo(0, 0);
}
function lock() { token = null; clearTimeout(idle); const d = $('#dialog'); if (d.open) d.close(); $('#previewer')?.remove(); render(); }
const awake = () => { if (token) { clearTimeout(idle); idle = setTimeout(() => busy ? awake() : lock(), IDLE); } };
['pointerdown', 'keydown'].forEach(e => addEventListener(e, awake, { passive: true }));

// ————— the door —————
function gate() { store.get(VAULT) ? gateOpen() : gateFirst(); }
function gateOpen() {
  frame(`<form class="door" id="door"><p class="kicker">${T('خاصّ بصاحب المتحف', 'For the keeper only')}</p><h2>${T('أدخل كلمة المرور', 'Enter your password')}</h2>
<input type="text" name="username" autocomplete="username" value="museum" hidden><label>${T('كلمة المرور', 'Password')}<input type="password" id="pass" autocomplete="current-password" required autofocus></label>
<p class="err" id="err" role="alert"></p><button class="main">${T('ادخل', 'Open')}</button><button type="button" class="quiet" id="forget">${T('نسيان هذا الجهاز', 'Forget this device')}</button></form>`);
  $('#pass').focus();
  $('#door').onsubmit = async e => {
    e.preventDefault(); const b = $('#door .main'); b.disabled = true; $('#err').textContent = '';
    let key; try { key = await unseal($('#pass').value); } catch { b.disabled = false; $('#err').textContent = T('كلمة المرور غير صحيحة.', 'That password is not right.'); $('#pass').select(); return; }
    try { await enter(key); } catch (x) { b.disabled = false; $('#err').textContent = why(x); }
  };
  $('#forget').onclick = async () => { if (await ask(T('نسيان هذا الجهاز؟', 'Forget this device?'), `<p>${T('يُمحى المفتاح المحفوظ هنا وكلّ ما لم تنشره. المتحف نفسه لا يتغيّر.', 'The key kept here, and anything you have not published, are erased. The museum itself does not change.')}</p>`, T('انسَ', 'Forget'))) { store.del(VAULT); store.del(DRAFT); waiting.clear(); await idb('readwrite', s => s.clear()).catch(() => {}); gate(); } };
}
function gateFirst() {
  frame(`<form class="door" id="door"><p class="kicker">${T('مرّةً واحدة على هذا الجهاز', 'Once on this device')}</p><h2>${T('جهّز هذا الجهاز', 'Set up this device')}</h2>
<p>${T('المتحف منشورٌ على حسابك في GitHub. المفتاح يثبت أنك صاحبه، وكلمة المرور تقفل عليه هنا. بعد اليوم لن تحتاج إلا كلمة المرور.', 'The museum is published from your GitHub account. The key proves it is yours; the password locks that key on this device. After today you only need the password.')}</p>
<ol><li><a class="btn" href="${esc(KEY_PAGE)}" target="_blank" rel="noopener noreferrer">${T('افتح صفحة المفتاح في GitHub', 'Open the key page on GitHub')}</a><p>${T('تحت «<bdi>Repository access</bdi>» اختر «<bdi>Only select repositories</bdi>»، ثم اختر <bdi>sheikh-ammar-horology-gallery</bdi>. واضغط «<bdi>Generate token</bdi>» في الأسفل، وانسخ المفتاح.', 'Under <b>Repository access</b> choose <b>Only select repositories</b>, then pick <b>sheikh-ammar-horology-gallery</b>. Press <b>Generate token</b> at the bottom, and copy the key.')}</p></li>
<li><label>${T('الصق المفتاح هنا', 'Paste the key here')}<input type="password" id="key" dir="ltr" autocomplete="off" spellcheck="false" required></label></li>
<li><input type="text" name="username" autocomplete="username" value="museum" hidden><label>${T('اختر كلمة مرور', 'Choose a password')}<input type="password" id="pass" autocomplete="new-password" minlength="8" required></label><label>${T('أعد كتابتها', 'Type it again')}<input type="password" id="pass2" autocomplete="new-password" minlength="8" required></label></li></ol>
<p class="err" id="err" role="alert"></p><button class="main">${T('احفظ وادخل', 'Save and open')}</button>
<p class="note">${T('المفتاح لا يغادر هذا الجهاز إلا إلى GitHub. ولا تضغط «احفظ» على جهازٍ ليس لك.', 'The key never leaves this device except to GitHub. Do not set this up on a device that is not yours.')}</p></form>`);
  $('#door').onsubmit = async e => {
    e.preventDefault(); const b = $('#door .main'), key = $('#key').value.trim(), fail = m => { b.disabled = false; $('#err').textContent = m; };
    if ($('#pass').value !== $('#pass2').value) return fail(T('كلمتا المرور غير متطابقتين.', 'The two passwords do not match.'));
    b.disabled = true; $('#err').textContent = '';
    try {
      // a key that can store one unused scrap can publish; nothing on the site changes
      await gh('/git/blobs', { method: 'POST', key, body: { content: 'museum keeper', encoding: 'utf-8' } });
      if (!await seal($('#pass').value, key)) return fail(T('هذا المتصفّح لا يسمح بالحفظ. أغلق التصفّح الخفي وحاول من جديد.', 'This browser does not allow saving. Leave private browsing and try again.'));
      await enter(key);
    } catch (x) { fail(x.status === 401 ? T('هذا المفتاح غير صحيح. انسخه من GitHub مرّةً أخرى.', 'That key is not right. Copy it again from GitHub.') : why(x)); }
  };
}
async function enter(key) {
  const [live, list] = await Promise.all([gh(`/git/ref/heads/${BRANCH}`, { key }), fetch(ROOT + 'watches.json').then(r => r.json())]);
  token = key; ledger = list.watches.slice().sort((a, b) => (a.displayOrder ?? 999) - (b.displayOrder ?? 999));
  try {
    const now = await readEdits(live.object.sha);
    let kept = null; try { kept = JSON.parse(store.get(DRAFT)); } catch { /* start fresh */ }
    await loadWaiting().catch(() => {});
    draft = kept ? { v: 1, ...merge3(kept.base, kept.draft, now) } : clone(now); base = now; restoreFrom = kept?.restoreFrom || null;
  } catch (e) { token = null; throw e; }
  save(); awake(); render();
}

// ————— watches —————
function viewWatches() {
  const row = w => `<li><a href="#watch/${esc(w.slug)}"><img src="${esc(thumbOf(w))}" alt="" width="72" height="72" loading="lazy"><span><b>${esc((ar ? w.nameAr : w.nameEn) || w.nameEn || w.nameAr)}</b><small>${esc(ar && w.brandAr || w.brand)}${draft.watches?.[w.slug] || w.own ? ` · <i>${w.own ? T('أضفتها أنت', 'added by you') : T('معدّلة', 'edited')}</i>` : ''}${draft.hidden?.[w.slug] ? ` · <i>${T('مخفية', 'hidden')}</i>` : ''}</small></span></a></li>`;
  const list = pieces(true);
  frame(`<div class="head"><h2>${T('الساعات', 'Watches')} <small>${num(list.length)}</small></h2><button type="button" class="main" id="add">${T('أضف ساعة', 'Add a watch')}</button></div>
<label class="search">${T('ابحث بالاسم أو الدار', 'Search by name or maison')}<input type="search" id="q" autocomplete="off"></label><ul class="list" id="list">${list.map(row).join('')}</ul>`, 'watches');
  $('#q').oninput = e => { const q = e.target.value.trim().toLowerCase(); $$('#list li').forEach((li, i) => { const w = list[i]; li.hidden = !!q && ![w.nameAr, w.nameEn, w.brand, w.brandAr, w.referenceNumber].join(' ').toLowerCase().includes(q); }); };
  $('#add').onclick = addWatch;
}
async function addWatch() {
  const brands = [...new Set(ledger.map(w => w.brand))].sort();
  const ok = await ask(T('ساعة جديدة', 'A new watch'), `<p>${T('كلّ ساعةٍ في المتحف تظهر في صورةٍ لصاحب السمو وهو يرتديها. ابدأ بهذه الصورة.', 'Every watch in the museum appears in a photograph of His Highness wearing it. Start with that photograph.')}</p>
<label>${T('الدار', 'Maison')}<input id="nBrand" list="brands" dir="ltr" required></label><datalist id="brands">${brands.map(b => `<option value="${esc(b)}">`).join('')}</datalist>
<label>${T('اسم الدار بالعربية (لدارٍ جديدة)', 'Maison in Arabic (for a new maison)')}<input id="nBrandAr" dir="rtl"></label>
<label>${T('الاسم بالعربية', 'Name in Arabic')}<input id="nAr" dir="rtl" required></label><label>${T('الاسم بالإنجليزية', 'Name in English')}<input id="nEn" dir="ltr" required></label>`, T('اختر الصورة', 'Choose the photograph'),
    d => { const f = { brand: $('#nBrand', d).value.trim(), nameAr: $('#nAr', d).value.trim(), nameEn: $('#nEn', d).value.trim() }, bAr = $('#nBrandAr', d).value.trim(); if (bAr) f.brandAr = bAr; return f; });
  if (!ok) return;
  const shot = await pickPhoto({ square: true, worn: true, name: 'new' }); if (!shot) return;
  const slug = 'own-' + (`${ok.brand} ${ok.nameEn}`.toLowerCase().normalize('NFKD').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 50) || 'watch') + '-' + Date.now().toString(36);
  (draft.added ||= {})[slug] = { ...ok, at: Date.now(), photo: shot.photo, small: shot.small }; save(); go('watch/' + slug);
}
function viewWatch(slug) {
  const o = original(slug), own = draft.added?.[slug]; if (!o && !own) return viewWatches();
  const src = o || own, over = () => o ? draft.watches?.[slug] || {} : own, cur = k => over()[k] ?? src[k];
  const first = (k, l) => { const v = cur(k + l) ?? (k === 'reference' ? src.referenceNumber : undefined) ?? ''; return Array.isArray(v) ? v.join(l === 'Ar' ? '؛ ' : '; ') : v; };
  const put = (k, v) => { const f = o ? at('watches', slug) : own; if (o && same(v, src[k])) delete f[k]; else f[k] = v; save(); };
  const essays = l => cur('complicationEssay' + l) || [], extra = Object.entries(over().extra || {}).sort((a, b) => a[1].at - b[1].at);
  const hidden = !!draft.hidden?.[slug];
  frame(`<p><a class="back" href="#watches">${T('كلّ الساعات', 'All watches')}</a></p><h2>${esc(ar ? cur('nameAr') : cur('nameEn'))}</h2><p class="sub">${esc(src.brand)}</p>
<section class="photos"><figure><img src="${esc(cur('photo') ? photoUrl(cur('photo')) : ROOT + `assets/royal/v/${slug}-800.webp`)}" alt=""><figcaption>${T('صورة صاحب السمو بهذه الساعة', 'His Highness wearing this watch')}</figcaption><button type="button" id="main">${T('استبدل الصورة', 'Replace the photograph')}</button>${o && over().photo ? `<button type="button" id="unmain">${T('أعد الأصلية', 'Bring back the original')}</button>` : ''}</figure></section>
<section><h3>${T('صورٌ إضافية لهذه الساعة', 'More pictures of this watch')}</h3><p class="hint">${T('تظهر تحت الصورة الرئيسية، ولكلٍّ منها تعليقها.', 'They appear under the main photograph, each with its own caption.')}</p>
<ul class="shots">${extra.map(([id, x]) => shot(id, x)).join('')}</ul><button type="button" id="more">${T('أضف صورة', 'Add a picture')}</button></section>
<section><h3>${T('التفاصيل', 'Details')}</h3>${FIELDS.map(([k, a, e, long]) => pair(k, T(a, e), first(k, 'Ar'), first(k, 'En'), long)).join('')}
<label>${T('سنة الطراز', 'Year of the model')}<input id="year" inputmode="numeric" dir="ltr" value="${esc(cur('yearReleased') || '')}"></label></section>
<section><h3>${T('شرح التعقيدات', 'About its complications')}</h3><div id="essays">${Array.from({ length: Math.max(essays('Ar').length, essays('En').length) }, (_, i) => `<div class="essay" data-i="${i}">${pair('title', T('العنوان', 'Title'), essays('Ar')[i]?.title, essays('En')[i]?.title)}${pair('text', T('النص', 'Text'), essays('Ar')[i]?.text, essays('En')[i]?.text, 1)}<button type="button" class="quiet" data-drop="${i}">${T('احذف هذه الفقرة', 'Remove this passage')}</button></div>`).join('')}</div><button type="button" id="essay">${T('أضف فقرة', 'Add a passage')}</button></section>
<section class="end"><button type="button" id="hide">${hidden ? T('أظهرها في المتحف', 'Show it in the museum') : T('أخفها من المتحف', 'Hide it from the museum')}</button>${o ? (draft.watches?.[slug] ? `<button type="button" id="reset">${T('أعد كلّ شيء كما كان', 'Put everything back as it was')}</button>` : '') : `<button type="button" id="remove">${T('احذف هذه الساعة', 'Delete this watch')}</button>`}</section>`, 'watches');
  $$('main > section [data-k]').filter(i => !i.closest('.essay')).forEach(i => { i.oninput = () => put(i.dataset.k + i.dataset.l, i.value.trim()); });
  $('#year').onchange = e => { const v = e.target.value.replace(/[٠-٩]/g, d => '٠١٢٣٤٥٦٧٨٩'.indexOf(d)).trim(); if (v && !/^(1[89]|20)\d\d$/.test(v)) return say(T('اكتب السنة بأربعة أرقام.', 'Write the year in four digits.'), true); put('yearReleased', v ? Number(v) : null); };
  const writeEssays = f => ['Ar', 'En'].forEach(l => { const n = Math.max(essays('Ar').length, essays('En').length), list = Array.from({ length: n }, (_, i) => ({ id: 'note', title: '', text: '', ...essays(l)[i] })); put('complicationEssay' + l, f(list, l)); });
  $$('.essay [data-k]').forEach(i => { i.oninput = () => { const n = Number(i.closest('.essay').dataset.i); writeEssays((list, l) => { if (l === i.dataset.l) list[n] = { ...list[n], [i.dataset.k]: i.value.trim() }; return list; }); }; });
  $$('[data-drop]').forEach(b => { b.onclick = () => { writeEssays(list => list.filter((_, i) => i !== Number(b.dataset.drop))); viewWatch(slug); }; });
  $('#essay').onclick = () => { writeEssays(list => [...list, { id: 'note', title: '', text: '' }]); viewWatch(slug); $$('.essay').pop()?.scrollIntoView({ block: 'center' }); };
  $('#main').onclick = async () => { const s = await pickPhoto({ square: true, worn: true, name: slug }); if (s) { put('photo', s.photo); put('small', s.small); viewWatch(slug); } };
  if ($('#unmain')) $('#unmain').onclick = () => { delete draft.watches[slug].photo; delete draft.watches[slug].small; save(); viewWatch(slug); };
  $('#more').onclick = async () => { const s = await pickPhoto({ square: true, name: slug, caption: true }); if (s) { const f = o ? at('watches', slug) : own; (f.extra ||= {})['x' + Date.now().toString(36)] = { src: s.photo, ar: s.ar, en: s.en, at: Date.now() }; save(); viewWatch(slug); } };
  bindShots(() => over().extra, () => viewWatch(slug));
  $('#hide').onclick = () => { if (hidden) delete draft.hidden[slug]; else (draft.hidden ||= {})[slug] = true; save(); viewWatch(slug); };
  if ($('#reset')) $('#reset').onclick = async () => { if (await ask(T('تعيد كلّ شيء كما كان؟', 'Put everything back?'), `<p>${T('تُحذف تعديلاتك على هذه الساعة وحدها.', 'Your changes to this one watch are removed.')}</p>`, T('أعدها', 'Put back'))) { delete draft.watches[slug]; save(); viewWatch(slug); } };
  if ($('#remove')) $('#remove').onclick = async () => { if (await ask(T('تحذف هذه الساعة؟', 'Delete this watch?'), `<p>${T('يمكنك استعادتها لاحقاً من السجلّ.', 'You can bring it back later from History.')}</p>`, T('احذف', 'Delete'))) { delete draft.added[slug]; if (draft.hidden) delete draft.hidden[slug]; save(); go('watches'); } };
}
const pair = (k, label, a, e, long) => { const f = (l, v, dir, n) => `<label>${esc(label)} <small>${n}</small>${long ? `<textarea rows="4" data-k="${k}" data-l="${l}" dir="${dir}" lang="${l === 'Ar' ? 'ar' : 'en'}">${esc(v)}</textarea>` : `<input data-k="${k}" data-l="${l}" dir="${dir}" lang="${l === 'Ar' ? 'ar' : 'en'}" value="${esc(v)}">`}</label>`; return `<div class="pair">${f('Ar', a, 'rtl', T('عربي', 'Arabic'))}${f('En', e, 'ltr', T('إنجليزي', 'English'))}</div>`; };
const shot = (id, x) => `<li data-shot="${esc(id)}"><img src="${esc(photoUrl(x.src))}" alt="" width="96" height="96">${pair('cap', T('التعليق', 'Caption'), x.ar, x.en)}<button type="button" class="quiet" data-unshot>${T('احذف الصورة', 'Remove the picture')}</button></li>`;
const bindShots = (map, again) => $$('[data-shot]').forEach(li => { const id = li.dataset.shot; $$('[data-k]', li).forEach(i => { i.oninput = () => { map()[id][i.dataset.l.toLowerCase()] = i.value.trim(); save(); }; }); $('[data-unshot]', li).onclick = () => { delete map()[id]; save(); again(); }; });

// ————— wording: every sentence on every page —————
const harvest = {};
async function readPage(path) {
  if (harvest[path]) return harvest[path];
  const doc = new DOMParser().parseFromString(await fetch(ROOT + path).then(r => r.text()), 'text/html'), seen = new Set(), words = [], images = [];
  $$('body [data-ar][data-en]', doc).forEach(el => {
    const a = el.dataset.ar, e = el.dataset.en, k = `${a}|${e}`, group = el.closest('nav,header,noscript,.skip,.menu,.sheet-bar,.sheet-nav') ? 'frame' : 'page';
    if (seen.has(k) || !a.trim() || /<(?!\/?em>|br>)/.test(a + e) || /^[\d٠-٩\sN°]+$/.test(a)) return;
    seen.add(k); words.push({ k, ar: a, en: e, group });
  });
  $$('main img', doc).forEach(i => { const p = (i.dataset.src || i.getAttribute('src') || '').slice(ROOT.length || 1).replace(/^\//, ''); if (p && i.alt && !/assets\/(royal|studio)\//.test(p) && !images.some(x => x.p === p)) images.push({ p, alt: ar ? i.dataset.altAr || i.alt : i.dataset.altEn || i.alt }); });
  return harvest[path] = { words, images };
}
let copyFrame;
const captions = () => copyFrame ||= new Promise(ok => { const f = document.createElement('iframe'); f.name = 'museum-copy'; f.className = 'offstage'; f.src = ROOT + 'his-highness/'; f.onload = () => { ok((f.contentWindow.museumCopy || []).map(o => ({ k: `${o.ar}|${o.en}`, ar: o.ar, en: o.en }))); f.remove(); }; document.body.append(f); });
async function viewWords(which = '') {
  const cap = which === 'captions', path = cap ? null : PAGES.some(p => p[0] === which + '/') ? which + '/' : '';
  const nav = [...PAGES.map(([p, a, e]) => [p.slice(0, -1), T(a, e), !cap && p === path]), ['captions', T('تعليقات العرض وأجزاء الساعة', 'Slideshow captions and watch parts'), cap]];
  const head = `<div class="head"><h2>${T('النصوص', 'Wording')}</h2></div><p class="hint">${T('اختر الصفحة، ثم اكتب فوق أيّ نص. يُحفظ وأنت تكتب، ولا يراه أحدٌ حتى تضغط «انشر».', 'Choose a page, then write over any text. It is saved as you type, and nobody sees it until you press Publish.')}</p><nav class="chips" aria-label="${T('الصفحات', 'Pages')}">${nav.map(([h, l, on]) => `<a href="#words/${h}"${on ? ' aria-current="page"' : ''}>${l}</a>`).join('')}</nav>`;
  frame(head + `<p class="wait">${T('لحظة…', 'One moment…')}</p>`, 'words');
  const all = cap ? await captions() : (await readPage(path)).words, here = decodeURIComponent(location.hash); if (!token || !here.startsWith('#words')) return;
  const list = [...new Map(all.map(w => [w.k, w])).values()].sort((a, b) => (a.group === 'frame') - (b.group === 'frame'));
  frame(head + `<label class="search">${T('ابحث في النص', 'Search the text')}<input type="search" id="q" autocomplete="off"></label><ul class="words">${list.map((w, i) => { const v = draft.words?.[w.k] || w; return `<li data-i="${i}"${draft.words?.[w.k] ? ' class="on"' : ''}>${pair('w', '', v.ar.replace(/<br>/g, '\n').replace(/<\/?em>/g, ''), v.en.replace(/<br>/g, '\n').replace(/<\/?em>/g, ''), 1)}<button type="button" class="quiet" data-back>${T('أعد النص الأصلي', 'Bring back the original')}</button></li>`; }).join('')}</ul>`, 'words');
  $$('.words li').forEach(li => {
    const w = list[Number(li.dataset.i)], [a, e] = $$('textarea', li), rich = /</.test(w.ar + w.en);
    const strip = s => s.replace(/<br>/g, '\n').replace(/<\/?em>/g, ''), size = () => [a, e].forEach(t => { t.rows = Math.max(1, Math.ceil(t.value.length / (innerWidth < 700 ? 34 : 46)) + (t.value.match(/\n/g) || []).length); });
    // a title set on two lines keeps its two lines; the second keeps its own colour
    const wrap = (s, o) => { s = s.trim(); if (!rich) return s.replace(/\s*\n\s*/g, ' '); const [x, ...y] = s.split('\n').map(p => p.trim()).filter(Boolean); return /<em>/.test(o) && y.length ? `${x}<em>${y.join(' ')}</em>` : [x, ...y].join('<br>'); };
    if (/<em>/.test(w.ar + w.en) && !draft.words?.[w.k]) [[a, w.ar], [e, w.en]].forEach(([t, s]) => { t.value = strip(s.replace('<em>', '\n<em>')); });
    else if (/<em>/.test(draft.words?.[w.k]?.ar || '')) [[a, draft.words[w.k].ar], [e, draft.words[w.k].en]].forEach(([t, s]) => { t.value = strip(s.replace('<em>', '\n<em>')); });
    const initial = [w.ar, w.en]; size();
    const write = () => { const v = { ar: wrap(a.value, w.ar), en: wrap(e.value, w.en) }; if (!v.ar || !v.en || (v.ar === initial[0] && v.en === initial[1])) { if (draft.words) delete draft.words[w.k]; li.classList.remove('on'); } else { (draft.words ||= {})[w.k] = v; li.classList.add('on'); } size(); save(); };
    a.oninput = e.oninput = write;
    $('[data-back]', li).onclick = () => { if (draft.words) delete draft.words[w.k]; save(); [a.value, e.value] = [w.ar, w.en].map(s => strip(s.replace('<em>', '\n<em>'))); li.classList.remove('on'); size(); };
  });
  $('#q').oninput = x => { const q = x.target.value.trim().toLowerCase(); $$('.words li').forEach(li => { li.hidden = !!q && !$$('textarea', li).some(t => t.value.toLowerCase().includes(q)); }); };
}

// ————— pictures on the pages, and more photographs of His Highness —————
async function viewPictures() {
  frame(`<h2>${T('الصور', 'Pictures')}</h2><p class="wait">${T('لحظة…', 'One moment…')}</p>`, 'pictures');
  const pages = await Promise.all(PAGES.map(async p => [p, (await readPage(p[0])).images])); if (!token || location.hash !== '#pictures') return;
  const seen = new Set(), shots = Object.entries(draft.gallery || {}).sort((a, b) => a[1].at - b[1].at);
  frame(`<h2>${T('الصور', 'Pictures')}</h2><p class="hint">${T('صورة كلّ ساعةٍ تجدها في صفحتها، تحت «الساعات».', 'The photograph of each watch is on its own page, under Watches.')}</p>
<section><h3>${T('أضف صوراً لصاحب السمو', 'Add photographs of His Highness')}</h3><p class="hint">${T('تظهر في صفحته، بعد صور الفروسية والصقارة.', 'They appear on his page, after the horsemanship and falconry photographs.')}</p><ul class="shots">${shots.map(([id, x]) => shot(id, x)).join('')}</ul><button type="button" class="main" id="more">${T('أضف صورة', 'Add a photograph')}</button></section>
${pages.map(([[, a, e], imgs]) => { const list = imgs.filter(i => !seen.has(i.p) && seen.add(i.p)); return list.length ? `<section><h3>${T(a, e)}</h3><ul class="grid">${list.map(i => `<li data-p="${esc(i.p)}"><img src="${esc(draft.images?.[i.p] ? photoUrl(draft.images[i.p]) : ROOT ? ROOT + i.p : '/' + i.p)}" alt="" loading="lazy"><p>${esc(i.alt || '')}</p><button type="button" data-swap>${T('استبدل', 'Replace')}</button>${draft.images?.[i.p] ? `<button type="button" class="quiet" data-back>${T('أعد الأصلية', 'Original')}</button>` : ''}</li>`).join('')}</ul></section>` : ''; }).join('')}`, 'pictures');
  $('#more').onclick = async () => { const s = await pickPhoto({ name: 'his-highness', caption: true, him: true }); if (s) { (draft.gallery ||= {})['g' + Date.now().toString(36)] = { src: s.photo, ar: s.ar, en: s.en, at: Date.now() }; save(); viewPictures(); } };
  bindShots(() => draft.gallery, viewPictures);
  $$('[data-p]').forEach(li => { const p = li.dataset.p; $('[data-swap]', li).onclick = async () => { const s = await pickPhoto({ name: 'page', him: true }); if (s) { (draft.images ||= {})[p] = s.photo; save(); const y = scrollY; await viewPictures(); scrollTo(0, y); } }; if ($('[data-back]', li)) $('[data-back]', li).onclick = async () => { delete draft.images[p]; save(); const y = scrollY; await viewPictures(); scrollTo(0, y); }; });
}

// ————— choosing, cropping and preparing a picture. Re-drawing it leaves its hidden data (place, device) behind —————
async function pickPhoto({ square, worn, him, caption, name }) {
  const file = await new Promise(ok => { const i = document.createElement('input'); i.type = 'file'; i.accept = 'image/*'; i.onchange = () => ok(i.files[0]); i.oncancel = () => ok(null); i.click(); });
  if (!file) return null;
  let bmp; try { bmp = await createImageBitmap(file, { imageOrientation: 'from-image' }); } catch { say(T('هذا المتصفّح لا يفتح هذا النوع من الصور. احفظها بصيغة JPEG وأعد المحاولة.', 'This browser cannot open that kind of picture. Save it as a JPEG and try again.'), true); return null; }
  const W = bmp.width, H = bmp.height, side = Math.min(W, H), small = side < 700;
  let zoom = 1, cx = W / 2, cy = H / 2;
  const vow = worn ? T('هذه صورة صاحب السمو نفسه، وهو يرتدي هذه الساعة بعينها.', 'This is a photograph of His Highness himself, wearing this very watch.') : him ? T('لدينا حقّ نشر هذه الصورة، وإن ظهر فيها شخص فهو صاحب السمو.', 'We may publish this picture, and if it shows a person, it is His Highness.') : T('لدينا حقّ نشر هذه الصورة.', 'We may publish this picture.');
  const done = await ask(T('جهّز الصورة', 'Prepare the picture'), `<canvas id="crop" width="640" height="${square ? 640 : Math.round(640 * H / W)}"${square ? ' class="drag"' : ''}></canvas>${square ? `<p class="hint">${T('اسحب الصورة لتضبط موضعها.', 'Drag the picture to place it.')}</p><label>${T('تقريب', 'Zoom')}<input type="range" id="z" min="1" max="4" step=".01" value="1"></label>` : ''}${small ? `<p class="warn">${T('الصورة صغيرة، وقد لا تظهر واضحة. إن كانت لديك نسخة أكبر فاخترها.', 'This picture is small and may not look sharp. Choose a larger copy if you have one.')}</p>` : ''}
${caption ? pair('cap', T('التعليق', 'Caption'), '', '') : ''}<label class="tick"><input type="checkbox" id="vow" required><span>${vow}</span></label>`, T('استخدمها', 'Use it'),
    d => ({ ar: $('[data-l=Ar]', d)?.value.trim(), en: $('[data-l=En]', d)?.value.trim() }), d => {
      const c = $('#crop', d), g = c.getContext('2d'), paint = () => { if (!square) return g.drawImage(bmp, 0, 0, c.width, c.height); const s = side / zoom; cx = Math.min(W - s / 2, Math.max(s / 2, cx)); cy = Math.min(H - s / 2, Math.max(s / 2, cy)); g.drawImage(bmp, cx - s / 2, cy - s / 2, s, s, 0, 0, 640, 640); };
      paint(); if (!square) return;
      $('#z', d).oninput = e => { zoom = Number(e.target.value); paint(); };
      let p = null; c.onpointerdown = e => { p = [e.clientX, e.clientY]; c.setPointerCapture(e.pointerId); }; c.onpointerup = c.onpointercancel = () => { p = null; };
      c.onpointermove = e => { if (!p) return; const k = side / zoom / c.clientWidth; cx -= (e.clientX - p[0]) * k; cy -= (e.clientY - p[1]) * k; p = [e.clientX, e.clientY]; paint(); };
    });
  if (!done) return null;
  const s = side / zoom, box = square ? [cx - s / 2, cy - s / 2, s, s] : [0, 0, W, H];
  const make = async max => {
    const k = Math.min(1, max / Math.max(box[2], box[3])), c = document.createElement('canvas'); c.width = Math.round(box[2] * k); c.height = Math.round(box[3] * k);
    const g = c.getContext('2d'); g.imageSmoothingQuality = 'high'; g.fillStyle = '#f6f3ee'; g.fillRect(0, 0, c.width, c.height); g.drawImage(bmp, ...box, 0, 0, c.width, c.height);
    const out = q => new Promise(ok => c.toBlob(ok, q, .86)); let b = await out('image/webp'); if (b?.type !== 'image/webp') b = await out('image/jpeg'); return b;
  };
  const id = name.replace(/[^a-z0-9-]/g, '').slice(0, 60) + '-' + crypto.randomUUID().slice(0, 8), ext = b => b.type === 'image/webp' ? '.webp' : '.jpg';
  const big = await make(square ? 1600 : 2200), photo = `photos/${id}${ext(big)}`; await keepPhoto(photo, big);
  let tiny; if (square) { const b = await make(600); tiny = `photos/${id}-600${ext(b)}`; await keepPhoto(tiny, b); }
  bmp.close(); return { photo, small: tiny, ar: done.ar, en: done.en };
}
function ask(title, body, yes, value = () => true, ready) {
  const d = $('#dialog'); d.innerHTML = `<form><h2>${esc(title)}</h2>${body}<div class="row"><button type="button" id="no">${T('إلغاء', 'Cancel')}</button><button class="main">${esc(yes)}</button></div></form>`;
  return new Promise(ok => { let out = null; $('#no', d).onclick = () => d.close(); $('form', d).onsubmit = e => { e.preventDefault(); out = value(d); d.close(); }; d.onclose = () => { d.innerHTML = ''; ok(out); }; d.showModal(); ready?.(d); });
}

// ————— preview: the real pages, reading this draft instead of what is published —————
function openPreview() {
  const m = /^#watch\/(.+)/.exec(location.hash), on = /^#words\/(.+)/.exec(location.hash)?.[1], start = m ? 'collection' : on && on !== 'captions' ? on : location.hash === '#pictures' ? 'his-highness' : '';
  const box = document.createElement('div'); box.id = 'previewer';
  box.innerHTML = `<div class="row"><select aria-label="${T('الصفحة', 'Page')}">${PAGES.map(([p, a, e]) => `<option value="${p}"${p === (start && start + '/') ? ' selected' : ''}>${T(a, e)}</option>`).join('')}</select><button type="button" class="main">${T('إغلاق المعاينة', 'Close preview')}</button></div><iframe name="museum-preview" title="${T('معاينة', 'Preview')}"></iframe>`;
  const f = $('iframe', box), show = p => { f.src = (ROOT || '') + (ROOT ? p : '/' + p); }; $('select', box).onchange = e => show(e.target.value); $('button', box).onclick = () => box.remove();
  document.body.append(box); show(start && start + '/'); $('button', box).focus();
}

// ————— publish —————
async function discard() {
  if (!await ask(T('تتراجع عن كلّ ما لم تنشره؟', 'Undo everything not yet published?'), `<ul class="plan">${changes().map(c => `<li>${esc(c)}</li>`).join('')}</ul>`, T('تراجع', 'Undo'))) return;
  draft = clone(base); restoreFrom = null; await clearWaiting(); save(); render();
}
const clearWaiting = async () => { waiting.clear(); urls.forEach(u => URL.revokeObjectURL(u)); urls.clear(); await idb('readwrite', s => s.clear()).catch(() => {}); };
async function askPublish() {
  const list = changes(), count = pieces().length, recount = count !== ledger.length && !Object.keys(draft.words || {}).some(k => k.startsWith('تسعٌ وثلاثون')), missing = Object.values(draft.added || {}).filter(f => !f.editorialAr || !f.editorialEn).length;
  if (await ask(T('تنشر هذه التغييرات؟', 'Publish these changes?'), `<ul class="plan">${list.map(c => `<li>${esc(c)}</li>`).join('')}</ul>${missing ? `<p class="warn">${T('ساعةٌ جديدة ما زالت بلا حكاية بالعربية أو الإنجليزية.', 'A new watch still has no story in Arabic or in English.')}</p>` : ''}${recount ? `<p class="warn">${T(`صار في المتحف ${num(count)} ساعة، وصفحة المجموعة ما زالت تقول «تسعٌ وثلاثون». غيّرها من «النصوص» ← «المجموعة».`, `The museum now holds ${count} watches, but the Collection page still says thirty-nine. Change it under Wording, The Collection.`)}</p>` : ''}<p>${T('يراها كلّ زائر خلال دقائق. ويمكنك استعادة أيّ نسخةٍ سابقة من السجلّ.', 'Every visitor sees them within minutes. You can bring back any earlier version from History.')}</p>`, T('انشر', 'Publish'))) await publish(list);
}
async function publish(list) {
  busy = true; const b = $('#publish'); const step = m => { if (b.isConnected) { b.disabled = true; b.textContent = m; } }; step(T('يُنشر…', 'Publishing…'));
  try {
    const sent = {}; let next, commit;
    for (let go = 0; ; go++) {
      const head = (await gh(`/git/ref/heads/${BRANCH}`)).object.sha, tree = (await gh(`/git/commits/${head}`)).tree.sha, live = await readEdits(head), there = await listPhotos(head);
      next = { ...tidy({ v: 1, ...merge3(base, draft, live) }), v: 1, stamp: new Date().toISOString() };
      const used = usedPhotos(next), older = restoreFrom ? await listPhotos(restoreFrom) : {}, entries = [], put = (path, sha) => entries.push({ path: 'owner/' + path, mode: '100644', type: 'blob', sha });
      for (const p of used) {
        if (there[p]) continue;
        if (!sent[p] && waiting.has(p)) { sent[p] = (await gh('/git/blobs', { method: 'POST', body: { content: b64(await waiting.get(p).arrayBuffer()), encoding: 'base64' } })).sha; step(T(`الصور ${num(Object.keys(sent).length)}`, `Pictures ${Object.keys(sent).length}`)); }
        const sha = sent[p] || older[p]; if (!sha) throw Error(T('صورةٌ مفقودة، أعد اختيارها.', 'A picture is missing; choose it again.')); put(p, sha);
      }
      // a picture nothing shows any more leaves the site; History can still bring it back
      for (const p of Object.keys(there)) if (!used.has(p)) put(p, null);
      entries.push({ path: 'owner/edits.json', mode: '100644', type: 'blob', content: JSON.stringify(next, null, 1) + '\n' });
      const t = await gh('/git/trees', { method: 'POST', body: { base_tree: tree, tree: entries } });
      commit = await gh('/git/commits', { method: 'POST', body: { message: `Keeper: ${list.slice(0, 3).join(' · ')}${list.length > 3 ? ` +${list.length - 3}` : ''}`.slice(0, 200), tree: t.sha, parents: [head] } });
      try { await gh(`/git/refs/heads/${BRANCH}`, { method: 'PATCH', body: { sha: commit.sha, force: false } }); break; } catch (e) { if (go > 2 || ![409, 422].includes(e.status)) throw e; }
    }
    base = clone(next); draft = clone(next); restoreFrom = null; save();
    say(T('وصلت التغييرات. ستظهر في المتحف خلال دقائق.', 'Your changes are in. They will appear in the museum within minutes.'));
    await settle(next.stamp);
  } catch (e) { say(e.status === undefined ? e.message : why(e), true); }
  busy = false; bar();
}
// the site is live once it serves the file just sent; until then the pictures stay on this device
async function settle(stamp) {
  for (let i = 0; i < 40; i++) {
    await new Promise(r => setTimeout(r, i ? 9000 : 3000));
    const live = await fetch(`${ROOT}owner/edits.json?t=${Date.now()}`, { cache: 'no-store' }).then(r => r.json()).catch(() => null);
    if (live?.stamp >= stamp) { if (!changes().length) await clearWaiting(); say(T('صارت التغييرات ظاهرةً في المتحف.', 'Your changes are live in the museum.')); return; }
  }
}

// ————— history —————
async function viewHistory() {
  const head = `<h2>${T('السجلّ', 'History')}</h2><p class="hint">${T('كلّ مرّةٍ نشرتَ فيها محفوظةٌ هنا. اختر نسخةً لتعيدها، ثم عاينها وانشرها.', 'Every time you published is kept here. Choose a version to bring it back, then preview and publish it.')}</p>`;
  frame(head + `<p class="wait">${T('لحظة…', 'One moment…')}</p>`, 'history');
  let list; try { list = await gh(`/commits?sha=${BRANCH}&path=owner/edits.json&per_page=50`); } catch (e) { return say(why(e), true); }
  if (!token || location.hash !== '#history') return;
  const when = d => new Intl.DateTimeFormat(ar ? 'ar-AE-u-nu-arab-ca-gregory' : 'en-GB', { dateStyle: 'medium', timeStyle: 'short' }).format(new Date(d));
  frame(head + `<ul class="list history">${list.map((c, i) => `<li><span><b>${esc(when(c.commit.author.date))}</b><small dir="auto">${esc(c.commit.message.split('\n')[0].replace(/^Keeper: /, ''))}</small></span>${i ? `<button type="button" data-sha="${esc(c.sha)}">${T('أعد هذه النسخة', 'Bring this back')}</button>` : `<i>${T('المنشورة الآن', 'Published now')}</i>`}</li>`).join('')}<li><span><b>${T('المتحف كما بُني', 'The museum as it was built')}</b><small>${T('بلا أيّ تعديلٍ منك', 'Without any of your changes')}</small></span><button type="button" data-sha="">${T('أعد هذه النسخة', 'Bring this back')}</button></li></ul>`, 'history');
  $$('[data-sha]').forEach(b => { b.onclick = async () => { try { draft = b.dataset.sha ? await readEdits(b.dataset.sha) : { v: 1 }; if (base.stamp) draft.stamp = base.stamp; restoreFrom = b.dataset.sha || null; save(); say(T('النسخة جاهزة. عاينها ثم انشرها.', 'That version is ready. Preview it, then publish.')); } catch (e) { say(why(e), true); } }; });
}

addEventListener('hashchange', render);
addEventListener('beforeunload', e => { if (busy) e.preventDefault(); });
render();
