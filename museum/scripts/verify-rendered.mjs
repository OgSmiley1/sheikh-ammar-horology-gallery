// Release gate, separate from Docker's source/runtime gate. Requires Chromium.
// MUSEUM_URL=https://... npm run test:rendered
import { chromium } from 'playwright';
import assert from 'node:assert/strict';
import { mkdir, writeFile } from 'node:fs/promises';
const base = process.env.MUSEUM_URL || 'http://127.0.0.1:3000';
const evidence = process.env.MUSEUM_QA_DIR || '/tmp/majlis-v1-qa';
await mkdir(evidence, { recursive: true });
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || undefined });
const contextOptions = { ignoreHTTPSErrors: process.env.QA_IGNORE_TLS === '1' };
const results = [];
const routes = ['/', '/collection/', '/his-highness/', '/exhibition/', '/watchmaking/', '/vitrine/'];
// Phones 375-430 (iPhone mini/SE to Pro Max), tablet, laptop, desktop, majlis display.
const sizes = [[375,812],[390,844],[412,915],[430,932],[768,1024],[1024,768],[1440,900],[1920,1080]];
const sheetWidths = [375,390,1440]; // every one of the 45 detail sheets is opened at these
// QA_SHARD=2/4 runs the second quarter of the contexts, so shards can run side by side.
const [shard, shards] = (process.env.QA_SHARD || '1/1').split('/').map(Number);
let turn = 0;
try {
 for (const motion of ['no-preference','reduce']) for (const [width,height] of sizes) for (const lang of ['ar','en']) {
  if (turn++ % shards !== shard - 1) continue;
  const context = await browser.newContext({ ...contextOptions, viewport:{width,height}, reducedMotion:motion });
  await context.addInitScript(lang => localStorage.setItem('museum-language',lang), lang);
  const page = await context.newPage();
  for (const route of routes) {
   const errors=[];
   const onError=e=>errors.push(e.message);
   const onResponse=r=>{if(r.url().startsWith(base)&&r.status()>=400)errors.push(`${r.status()} ${r.url()}`)};
   page.on('pageerror',onError);page.on('response',onResponse);
   // the vitrine's film streams for as long as it plays, so that page is never idle: wait for its rail instead
   await page.goto(base+route,{waitUntil:route==='/vitrine/'?'load':'networkidle'});
   if(route==='/vitrine/')await page.locator('#vRail button').nth(5).waitFor({timeout:60000});
   await page.evaluate(()=>document.fonts.ready);
   if(route==='/')assert.equal(await page.locator('main > section').count(),3,'the first page is his: portrait, life, timepieces');
   if(route==='/collection/'){await page.locator('#dialMarks [data-dial]').first().waitFor({state:'attached'});assert.equal(await page.locator('#voices button').count(),5,'his five repeaters stand beside the chime');
    if(motion==='reduce')assert.equal(await page.locator('#livingWatch canvas').count(),0,'a visitor who asked for calm gets the still picture');
    else await page.locator('.living.runs').waitFor({state:'attached',timeout:90000})}
   if(route==='/collection/') await page.locator('#grid[aria-busy="false"]').waitFor({state:'attached'});
   if(route==='/exhibition/') await page.locator('#tourName:not(:empty)').waitFor({state:'attached'});
   assert.equal(await page.locator('html').getAttribute('lang'),lang);
   const findings=await page.evaluate(()=>{
    const visible=e=>{const r=e.getBoundingClientRect();const s=getComputedStyle(e);return r.width>0&&r.height>0&&s.visibility!=='hidden'&&s.display!=='none'};
    const bad=[];
    if(document.documentElement.scrollWidth>innerWidth+1)bad.push('horizontal overflow');
    if(![...document.querySelectorAll('h1')].some(visible))bad.push('no visible H1');
    for(const e of document.querySelectorAll('h1,h2,h3,.standfirst,.bio-timeline time,.piece h3,.specs dd')) {
     if(!visible(e)||e.closest('.sr-only'))continue;
     if(e.scrollWidth>e.clientWidth+2)bad.push(`text overflow: ${e.textContent.slice(0,70)}`);
     const s=getComputedStyle(e);
     if(s.overflowY!=='visible'&&e.scrollHeight>e.clientHeight+2)bad.push(`vertical text clipping: ${e.textContent.slice(0,70)}`);
    }
    for(const e of document.querySelectorAll('button'))if(visible(e)){
     const r=e.getBoundingClientRect();if(r.width<43.5||r.height<43.5)bad.push(`small control: ${e.getAttribute('aria-label')||e.textContent}`);
    }
    for(const img of document.images)if(visible(img)&&img.complete&&!img.naturalWidth)bad.push(`missing image: ${img.getAttribute('src')}`);
    // Royal rule: a timepiece is only ever shown with His Highness.
    for(const img of document.images){const src=img.getAttribute('src')||'';if(/\/assets\/(watches|plates|watches-verified)\//.test(src))bad.push(`watch-only image rendered: ${src}`)}
    // Nothing may be laid over His Highness's hero portrait.
    const portrait=document.querySelector('.hero-media img,.portrait-hero figure img');
    if(portrait&&visible(portrait)){const p=portrait.getBoundingClientRect();for(const e of document.querySelectorAll('.hero-copy h1,.hero-copy p,.portrait-hero .words h1')){if(!visible(e))continue;const r=e.getBoundingClientRect();if(Math.min(r.right,p.right)-Math.max(r.left,p.left)>2&&Math.min(r.bottom,p.bottom)-Math.max(r.top,p.top)>2)bad.push(`text over His Highness: ${e.textContent.slice(0,40)}`)}}
    // Contrast: every visible run of text on a solid ground must reach WCAG AAA (7:1).
    const rgb=c=>{const n=(c.match(/-?[\d.]+(?:e-?\d+)?/g)||[]).map(Number);
     if(/^oklab/.test(c)){ // a colour caught halfway through its fade
      const [L,A,B,o]=n,[l,m,q]=[L+.3963377774*A+.2158037573*B,L-.1055613458*A-.0638541728*B,L-.0894841775*A-1.291485548*B].map(v=>v**3);
      const out=[4.0767416621*l-3.3077115913*m+.2309699292*q,-1.2684380046*l+2.6097574011*m-.3413193965*q,-.0041960863*l-.7034186147*m+1.707614701*q].map(v=>{v=Math.min(1,Math.max(0,v));return 255*(v<=.0031308?12.92*v:1.055*v**(1/2.4)-.055)});return o===undefined?out:[...out,o]}
     return /^color\(srgb/.test(c)?n.map((v,i)=>i<3?v*255:v):n}; // a mixed colour is reported from 0 to 1
    const lum=([r,g,b])=>[r,g,b].map(v=>{v/=255;return v<=.03928?v/12.92:((v+.055)/1.055)**2.4}).reduce((a,v,i)=>a+v*[.2126,.7152,.0722][i],0);
    const ground=e=>{for(let n=e;n;n=n.parentElement){const s=getComputedStyle(n);if(s.backgroundImage!=='none'&&!n.matches('body'))return null;const c=rgb(s.backgroundColor);if(c.length>=3&&(c[3]===undefined||c[3]>.9))return c;if(n.matches('.hero-media,.royal,.screen,.zoom,figure,.masthead.over'))return null}return rgb('rgb(246,243,238)')};
    const walker=document.createTreeWalker(document.body,NodeFilter.SHOW_TEXT);
    const checked=new Set();
    for(let t;t=walker.nextNode();){const e=t.parentElement;if(!t.textContent.trim()||checked.has(e)||!visible(e)||e.closest('.sr-only,[hidden],button:disabled,.menu:not(.open),dialog:not([open]),noscript'))continue;checked.add(e);
     const s=getComputedStyle(e);if(+s.opacity<1)continue;const bg=ground(e);if(!bg)continue;const fg=rgb(s.color);
     const [a,b]=[lum(fg),lum(bg)].sort((x,y)=>y-x);const ratio=(a+.05)/(b+.05);
     if(ratio<7)bad.push(`contrast ${ratio.toFixed(2)}:1 — ${t.textContent.trim().slice(0,40)}`)}
    if(document.querySelector('iframe[src*="youtube"],video[controls]'))bad.push('player chrome on page');
    if(/[▶►]/.test(document.querySelector('.masthead')?.textContent||''))bad.push('play icon in header');
    const nav=[...document.querySelectorAll('.masthead .menu-toggle,.masthead .wordmark,.masthead .lang-toggle')].filter(visible).map(e=>e.getBoundingClientRect());
    for(let i=0;i<nav.length;i++)for(let j=i+1;j<nav.length;j++){
     const a=nav[i],b=nav[j];if(Math.min(a.right,b.right)-Math.max(a.left,b.left)>1&&Math.min(a.bottom,b.bottom)-Math.max(a.top,b.top)>1)bad.push('header collision');
    }
    return bad;
   });
   assert.deepEqual([...errors,...findings],[],`${route} ${lang} ${width} ${motion}`);
   if(route==='/his-highness/'){
    const years=await page.locator('.bio-timeline time').allTextContents();
    assert.equal(years[0],lang==='ar'?'١٩٦٩':'1969');
    for(const year of await page.locator('.bio-timeline time').all())assert.ok(await year.isVisible());
   }
   if(motion==='reduce'&&sheetWidths.includes(width))await page.screenshot({path:`${evidence}/${route.replaceAll('/','_')}-${lang}-${width}.png`,fullPage:true});
   if(route==='/collection/'&&sheetWidths.includes(width)){
    const cards=page.locator('#grid [data-watch]');const count=await cards.count();
    for(let i=0;i<count;i++){
     await cards.nth(i).click();
     await page.locator('#detail[open]').waitFor();
     const order=await page.locator('.sheet-copy').evaluate(e=>Boolean(e.querySelector('.description').compareDocumentPosition(e.querySelector('.detail-tech-title'))&Node.DOCUMENT_POSITION_FOLLOWING));
     assert.ok(order,'story must precede technical record');
     if(lang==='en'){
      const specText=await page.locator('.specs').innerText();
      assert.ok(!/\bCaliber\b|\bAutomatic\b/.test(specText),'English technical record must use Calibre / Self-winding terminology');
      assert.ok(!/\bFunctions\b/.test(specText),'English technical record must use Complications');
     }
     assert.ok(await page.locator('#detailClose').isVisible());
     if(width<500)assert.ok(await page.locator('#detail').evaluate(e=>Math.abs(e.getBoundingClientRect().width-innerWidth)<2));
     const detailFindings=await page.locator('#detail').evaluate(dialog=>{
      const visible=e=>{const r=e.getBoundingClientRect();const s=getComputedStyle(e);return r.width>0&&r.height>0&&s.visibility!=='hidden'&&s.display!=='none'};
      const bad=[];
      if(dialog.scrollWidth>dialog.clientWidth+2)bad.push('detail horizontal overflow');
      const text=[...dialog.querySelectorAll('.sheet-copy h2,.sheet-copy .description,.detail-tech-title,.specs dt,.specs dd')].filter(visible);
      for(const e of text)if(e.scrollWidth>e.clientWidth+2)bad.push(`detail text overflow: ${e.textContent.slice(0,70)}`);
      const blocks=[...dialog.querySelectorAll('.sheet-copy > .maison,.sheet-copy > h2,.sheet-copy > .ref,.sheet-copy > .pairing,.sheet-copy > .detail-kicker,.sheet-copy > .description,.sheet-copy > .detail-tech-title,.sheet-copy > .specs,.sheet-copy > .complication-guide-tags')].filter(visible);
      for(let j=1;j<blocks.length;j++){
       const prev=blocks[j-1].getBoundingClientRect(),next=blocks[j].getBoundingClientRect();
       if(next.top<prev.bottom-1)bad.push(`detail text collision: ${blocks[j-1].textContent.slice(0,35)} / ${blocks[j].textContent.slice(0,35)}`);
      }
      return bad;
     });
     assert.deepEqual(detailFindings,[],`detail layout ${lang} ${width} ${cards.nth(i)}`);
     await page.keyboard.press('Escape');
    }
    await page.locator('#search').fill('no-matching-timepiece-qa');
    assert.equal(await page.locator('#grid .card').count(),0);
    await page.locator('#search').fill('');
    assert.equal(await page.locator('#grid .card').count(),count);
   }
   if(route==='/watchmaking/'&&lang==='en'){
    assert.equal((await page.locator('.craft-hero h1').innerText()).trim(),'Where time becomes craft.');
    assert.equal((await page.locator('.craft-manifesto').innerText()).trim(),'One of not many');
    assert.ok((await page.locator('#complications').innerText()).toLowerCase().includes('complications & mechanisms'));
   }
   if(route==='/watchmaking/'){
    // the scroll film is offered only where motion is welcome, and never covers the reader's way out of it
    assert.equal(await page.locator('#journey').isVisible(),motion==='no-preference','the scroll film follows the motion preference');
    if(motion==='no-preference')assert.ok(await page.locator('.journey-foot .link').isVisible(),'the scroll film keeps its skip link');
   }
   if(route==='/vitrine/'&&width>=1024){
    await page.locator('#vStage.is-ready').waitFor({timeout:60000});
    const [rail,cap]=await page.evaluate(()=>['.v-rail','.v-caption'].map(q=>document.querySelector(q).getBoundingClientRect()));
    assert.ok(rail.bottom<=cap.top,'the vitrine rail must end above the caption');
   }
   if(route==='/vitrine/'&&[390,1440].includes(width)){
    // the lessons: every step of the open watch fits its panel, then the chronograph is worked as a visitor would
    await page.locator('#vStage.is-ready').waitFor({timeout:60000});
    // close to, no words are written over the watch; the wider view brings them back
    const words=v=>page.waitForFunction(v=>['.v-title','.v-ref','.v-rail','.v-record'].every(q=>getComputedStyle(document.querySelector(q)).visibility===v),v,{timeout:20000});
    await page.locator('#vStage').evaluate(e=>e.scrollIntoView());
    await page.evaluate(()=>window.__vitrine.zoomBy(.3));await words('hidden');await page.evaluate(()=>window.__vitrine.home());await words('visible');
    const pick=k=>page.locator(`#vRail button:has(img[src*="/${k}.webp"])`).evaluate(e=>e.click());
    await pick('paul-newman');await page.waitForFunction(()=>window.__vitrine?.model.do);
    await page.locator('#vHow').evaluate(e=>e.click());
    for(let i=1;i<=5;i++){
     const bad=await page.locator('#vLesson').evaluate(e=>{const out=[];if(e.hidden)out.push('closed');if(e.scrollHeight>e.clientHeight+2)out.push('cut below');if(e.scrollWidth>e.clientWidth+2)out.push('cut at the side');for(const b of e.querySelectorAll('button')){const r=b.getBoundingClientRect();if(r.width<43.5||r.height<43.5)out.push('small control '+b.textContent)}return out});
     assert.deepEqual(bad,[],`lesson step ${i} ${lang} ${width}`);
     if(i===2){
      const run=page.locator('#vLesson [data-act="0"]'),zero=page.locator('#vLesson [data-act="1"]'),t=()=>page.evaluate(()=>window.__vitrine.model.do('read'));
      await run.evaluate(e=>e.click());await page.waitForFunction(()=>window.__vitrine.model.do('read').t>.4,null,{timeout:30000});
      await zero.evaluate(e=>e.click());assert.ok((await t()).t>.3,'reset does nothing while the hand runs');
      await run.evaluate(e=>e.click());assert.equal((await t()).on,false,'the upper button stops the hand');
      await zero.evaluate(e=>e.click());assert.equal((await t()).t,0,'the lower button returns it to zero');
     }
     if(i<5)await page.locator('#vLesson [data-go="1"]').evaluate(e=>e.click());
    }
    await page.keyboard.press('Escape');assert.ok(await page.locator('#vLesson').isHidden(),'Escape closes the lesson');
    // the loupe draws what is under it, larger; with the lights out the words stay readable and only the lume shines
    await page.locator('#vLoupe').evaluate(e=>e.click());assert.ok(await page.locator('#vLens').isVisible(),'the loupe is on the watch');
    const seen=()=>page.locator('#vLens canvas').evaluate(c=>{const d=c.getContext('2d').getImageData(0,0,c.width,c.height).data;let lo=255,hi=0;for(let i=0;i<d.length;i+=4){lo=Math.min(lo,d[i]);hi=Math.max(hi,d[i])}return hi-lo});
    assert.ok(await seen()>80,'the loupe shows the watch');
    const place=()=>page.locator('#vLens').evaluate(e=>e.style.transform),was=await place();await page.locator('#vLens').focus();await page.keyboard.press('ArrowDown');assert.notEqual(await place(),was,'the loupe moves by keyboard');
    await page.keyboard.press('Escape');assert.ok(await page.locator('#vLens').isHidden(),'Escape puts the loupe away');
    await page.locator('#vNight').evaluate(e=>e.click());await page.waitForFunction(()=>window.__vitrine.night===1,null,{timeout:30000});
    await page.waitForFunction(()=>{const v=getComputedStyle(document.querySelector('#vitrine')).backgroundColor.match(/\d+/g);return Math.max(...v.map(Number))<40},null,{timeout:10000}); // the room itself has gone dark, not only the watch
    const faint=await page.locator('#vitrine').evaluate(e=>{const L=s=>{const v=s.match(/[\d.]+/g).slice(0,3).map(x=>{x/=255;return x<=.03928?x/12.92:((x+.055)/1.055)**2.4});return .2126*v[0]+.7152*v[1]+.0722*v[2]},bg=L(getComputedStyle(e).backgroundColor);return['#vMaison','#vTitle','#vRef','#vGlow','.v-worn figcaption','#vRecord'].filter(q=>{const a=L(getComputedStyle(document.querySelector(q)).color);return (Math.max(a,bg)+.05)/(Math.min(a,bg)+.05)<7})});
    assert.deepEqual(faint,[],'every word holds AAA with the lights out');assert.ok((await page.locator('#vGlow').innerText()).length>10,'the dark is explained');
    await page.locator('#vNight').evaluate(e=>e.click());await page.waitForFunction(()=>window.__vitrine.night===0,null,{timeout:30000});
    // the minute repeater: silent until its slide is pushed, then it strikes and says what it struck; a second press hushes it
    await pick('horse');await page.waitForFunction(()=>window.__vitrine?.model.anchors?.hammers,null,{timeout:60000});
    await page.locator('#vHow').evaluate(e=>e.click());await page.locator('#vLesson [data-go="1"]').evaluate(e=>e.click());
    {const strike=page.locator('#vLesson [data-act="0"]'),on=()=>page.evaluate(()=>window.__vitrine.model.do('read').on);
     assert.equal(await on(),false,'the repeater is silent until it is asked');await strike.evaluate(e=>e.click());assert.equal(await on(),true,'the slide starts the strike');
     await page.waitForFunction(()=>/ساع|hour/.test(document.querySelector('.v-read')?.textContent||''),null,{timeout:30000});
     // read and press in one breath: on a slow machine the strike may have ended by itself, and then a press rightly starts it again (on the hour it is only a few blows, so start and hush go in one breath)
     const press=()=>strike.evaluate(e=>{const on=()=>window.__vitrine.model.do('read').on,was=on();e.click();return [was,on()]});
     let [was,is]=await press();if(!was){assert.equal(is,true,'after the last blow a press strikes again');await page.waitForFunction(()=>!window.__vitrine.model.do('read').on,null,{timeout:60000});[was,is]=await strike.evaluate(e=>{const on=()=>window.__vitrine.model.do('read').on;e.click();const was=on();e.click();return [was,on()]})}
     assert.deepEqual([was,is],[true,false],'a press while it strikes hushes it')}
    await page.keyboard.press('Escape');
   }
   if(route==='/exhibition/'){
    assert.match(await page.locator('#tourRef').textContent(),/6263/);
    // the hall: entered on a phone and on a desk, in both languages
    if([390,1440].includes(width)){
     await page.locator('#hallEnter').evaluate(e=>e.click());await page.waitForFunction(()=>window.__hall?.inside||document.querySelector('.is-sorry'),null,{timeout:90000});
     assert.equal(await page.evaluate(()=>window.__hall.list.filter(s=>s.kind==='piece').length),54,'every piece hangs in the hall');
     await page.evaluate(()=>window.__hall.play(false));
     assert.deepEqual(await page.evaluate(()=>window.__hall.list.map((_,i,l)=>[i,window.__hall.strays(i,(i+1)%l.length)]).filter(x=>x[1]<.3)),[],'the tour never walks through a wall or the dais');
     assert.deepEqual(await page.evaluate(()=>window.__hall.list.slice(0,3).map(s=>s.kind)),['watch','sky','portrait'],'the tour goes from the watch to the sky of his birth, and down to him');
     for(const stop of [0,1,2,3,30,56]){
      await page.evaluate(i=>window.__hall.go(i,true),stop);await page.waitForFunction(i=>window.__hall.at===i&&!window.__hall.moving,stop,{timeout:30000});await page.waitForTimeout(700);
      const seen=await page.evaluate(()=>{const q=s=>document.querySelector(s),b=q('.hall-words').getBoundingClientRect(),k=q('.hall-keys').getBoundingClientRect(),d=q('.hall-top').getBoundingClientRect();return {name:q('#hallName').textContent,top:Math.min(b.top,innerWidth<768?b.top:k.top),bottom:Math.max(b.bottom,k.bottom),bar:d.bottom,h:innerHeight,w:innerWidth,picture:window.__hall.picture}});
      assert.ok(seen.name.trim(),'the hall names where the guest stands');assert.ok(seen.bottom<=seen.h,'the hall controls fit the screen');
      if(seen.picture){const [x0,y0,x1,y1]=seen.picture;assert.ok(y1<=seen.top+1,`no words over His Highness in the hall (${y1.toFixed(0)} > ${seen.top.toFixed(0)}, stop ${stop})`);assert.ok(x0>=0&&x1<=seen.w&&y0>=0,'the whole picture is in view')}
     }
     await page.locator('#hallMore').evaluate(e=>e.click());assert.equal(await page.locator('#detail').evaluate(e=>e.open),true,'a piece in the hall opens its folio');await page.locator('#detailClose').evaluate(e=>e.click());
     await page.locator('#hallClose').evaluate(e=>e.click());assert.equal(await page.locator('#hallRoom').isVisible(),false);
    }
   }
   results.push({route,lang,width,height,motion,status:'passed'});
   page.off('pageerror',onError);page.off('response',onResponse);
  }
  await context.close();
 }
 await writeFile(`${evidence}/results${shards > 1 ? '-' + shard : ''}.json`,JSON.stringify({base,results},null,2));
 console.log(`${results.length} rendered route/language/viewport/motion checks passed.`);
} finally { await browser.close(); }
