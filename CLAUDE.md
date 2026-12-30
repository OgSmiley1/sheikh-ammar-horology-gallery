# CLAUDE.md — Sheikh Ammar Royal Horology Collection
**Read this, then `docs/PROJECT_STATE.md`, before touching anything.**
Owner: Smiley (OgSmiley1) · Facts below re-verified against the data on 26 December 2026.

---

## 0. THE RULES

1. **One public site.** It is the static site in **`museum/dist/`**, served by
   GitHub Pages (§2); Railway is the former host.
   This project was damaged once by two divergent builds; do not start a third.
2. **This is His Highness's own collection.** A watch seen only on another member of the
   family, or a photograph of someone else, never enters it — whatever a spotter's caption
   says. Uncertain attributions stay unpublished and get flagged. `verify-museum.mjs`
   enforces this; see §5.
3. **Arabic is the default language.** English is the toggle. Never reverse this.
4. **Never commit credentials.** This repository is **public**. It has happened before — see §6.
5. **Every timepiece is shown with His Highness** (owner's directive, 24 Sept 2026):
   a photograph of him wearing that piece (tightened 21 Dec 2026: one photograph per piece,
   never shared, never an official portrait set beside a watch he is not wearing).
6. **When in doubt, ask before deleting.** This carries a Crown Prince's name.

---

## 1. WHAT THIS IS

A private digital gallery of the horological collection of
**H.H. Sheikh Ammar bin Humaid Al Nuaimi, Crown Prince of Ajman.**

Not e-commerce. Not a catalogue for sale. A private salon, in the register of an auction
house's provenance essay crossed with an Islamic manuscript.

**Governing principle:** discretion beats display. "Kept, not owned."

---

## 2. WHERE THINGS ACTUALLY ARE

| | |
|---|---|
| **The live site** | `https://ogsmiley1.github.io/sheikh-ammar-horology-gallery/` (branch `gh-pages-preview`, a static snapshot of `museum/dist` with paths prefixed). The Railway URLs below returned 404 as of 17 Dec 2026 — an account-side problem, not the repo. The public address used for canonical/og/sitemap lives in **one place: `museum/scripts/site.mjs`** |
| **Former live site** | `https://museum-current-production.up.railway.app` |
| **Its source** | `museum/dist/` — plain HTML/CSS/JS, no framework, no build step for the pages |
| **Railway service** | `museum-current`, built from `museum/Dockerfile` (which runs `npm test` — a failing test refuses to ship) |
| **Preview service** | `museum-vision` → `https://museum-vision-production.up.railway.app`, pinned to whichever branch is under review |
| **`main`** | What the live site was built from (22 Dec 2026). A merge to `main` is not live until the snapshot is rebuilt: copy `museum/dist` onto `gh-pages-preview` **without its `owner/` folder** (§6), run `scripts/pages-snapshot.py` on that copy, push. A new root script must be added to that script's `names`, or it 404s on the live site (gated since 28 Dec 2026) The commit message there names its `main` commit |
| **Current work** | none open: `feat/one-salon` was merged in PR #49 with the owner's full permission |

### Retired, kept on disk — do not serve, do not edit
- **`docs/`** — the former GitHub Pages site (33 pieces, its own inline data). Superseded.
  The live GitHub Pages site comes from the `gh-pages-preview` branch, not from here. The only live file in `docs/`
  is `PROJECT_STATE.md`, which is documentation, not a web page.
- **`client/`, `server/`, `drizzle/`, `seed-database.*`** — the old Manus React app and its
  database. **`railway.json` builds only `museum/Dockerfile`, so none of this is deployed.**
- **`retired-assets/`** — withdrawn imagery. Do not restore anything from it.
- The loose `*.webp`, `*.jpeg`, `download (n).jpeg` and `.mp4` files in the repository root
  are leftover source material, not site assets. Nothing references them.

---

## 3. THE NUMBERS (authoritative — from `museum/dist/watches.json`)

- **59** timepieces (15 joined on 22 Dec 2026, 5 on 26 Dec 2026)
- **12** maisons: Patek Philippe (21), Rolex (15), Audemars Piguet (6), F.P. Journe (6),
  Richard Mille (3), Artisans de Genève (2), H. Moser & Cie (1), Lederer (1),
  Xhevdet Rexhepi (1), Cartier (1), Akrivia (1), Simon Brette (1)
- **1937 – 2026**; 2 pieces undated
- **59** photographs of His Highness wearing the piece · **0** portrait pairings
- **6** further records wait in `museum/source-media/awaiting-photograph.json` (§5)

> **There is no Tudor in this collection.** The post naming one shows a different man.
> Earlier drafts of this file claimed 33 pieces and 9 maisons including Tudor — a different,
> wrong 9. The current 9th maison is Xhevdet Rexhepi (added 7 Dec 2026), not Tudor.

> **Valuations are not published on the site.** Do not add price figures to any page.

---

## 4. HOW TO WORK ON IT

```bash
cd museum
npm ci
npm test                 # gates + 73 unit tests — must be green before any push
npm start                # serves dist/ on :3000
node scripts/build-hall3d.mjs       # bundles the hall
node scripts/build-pages.mjs        # regenerates the six HTML pages from one template
MUSEUM_URL=http://127.0.0.1:3000 npm run test:rendered   # 192 real-browser checks
MUSEUM_URL=http://127.0.0.1:3000/ QA_OUTPUT=/tmp/qa node scripts/qa-royal-release.mjs   # release QA: Pass / Fail / Not verified
# faster: QA_SHARD=1/4 … 4/4 in parallel, each with its own MUSEUM_QA_DIR
```

- The six pages are generated from `scripts/build-pages.mjs`. **Edit the generator, not the
  generated HTML**, or your change dies at the next build.
- `dist/app.js` is the runtime; `dist/royal.js` is the motion layer; `dist/watch3d.js` is the
  3D anatomy watch, bundled by `scripts/build-watch3d.mjs` from `scripts/watch3d.src.js`;
  `dist/vitrine3d.js` is built by `scripts/build-vitrine3d.mjs` from `scripts/vitrine3d.src.js` (the room) and `scripts/vitrine/`
  (`kit.js` the toolkit; `leather.js` the strap; `diamond.js` the baguettes, traced through a real step cut; `occlusion.js` the
  contact shade worked out once per layer; `exposure.js` the long exposure; one file per maker for the seven watches).
- **In Your Hands teaches** (`/vitrine/`, owner's request, 22 Dec 2026): «كيف تعمل؟» opens a lesson of four or five steps on each
  watch, written once in both languages in `dist/lessons.js`. The mechanisms work: the chronograph starts, stops and returns to zero from its
  own buttons, the tourbillon cage turns once a minute, the GMT hand and bezel read other cities, the date jumps at midnight, and
  every watch opens into its layers. The hands show Ajman's real time. The movements are illustrative and the page says so; the dials
  carry «عجمان», never a maker's name. The seven thumbnails, the film and its poster are rendered from the same models:
  after changing a model run `scripts/build-vitrine-media.mjs` (its head explains the jobs).
  Figures and names that are cut or applied in metal are outlines in `scripts/glyphs.json` (Amiri and Jost, 1000 units), set with `numeral()`; do not go back to painting them.
- **The loupe and the lights** (`/vitrine/`, 23 Dec 2026): two round buttons above the zoom. The loupe redraws the watch under the glass
  (`magnify()`), moves by finger, mouse or arrow keys, and Escape puts it away. Lights out darkens the room and leaves only the
  luminous material (`userData.lume`, colour in `PIECES[].glow`). Only Chromalight's blue comes from its maker; every other glow
  colour is labelled approximate on the page. Keep that label until a maker's own page says otherwise.
- **Glass, shadow and living light** (`/vitrine/`, 23 Dec 2026): each crystal carries a second skin (`sheen()` in `kit.js`) that adds the room's
  reflection over the dial; a soft shadow lies behind the watch; and the studio turns with the mouse or a tilted phone (`viewer.tilt`). An iPhone
  asks its owner first, so there the tilt button must be pressed. The readings never leave the device.
- **The horse minute repeater** (`/vitrine/`, 25 Dec 2026): his white-gold 5278 with the horse opens the room. Its relief is measured from the watch's own
  picture and re-cut by `scripts/build_horse_relief.py` into `dist/assets/models/` (slopes and heights), then built as metal in `scripts/vitrine/horse.js`.
  Its slide strikes Ajman's time on two gongs. The sound lives in one place, `dist/gongs.js` (≤ 3 KB; on every page since 28 Dec 2026, for the farewell), shared with the hour;
  nothing sounds before a press. For looks at the back the strap dissolves (`bare`). "Grand feu" and "flinqué" enamel are unconfirmed: do not claim them.
- **The long exposure** (`scripts/vitrine/exposure.js`): when the watch rests, many frames are added into one, each a step within the pixel, a point of the lens and
  a point of the lamp, so edges, depth of field and shadows settle as in a studio photograph. Moving parts are kept out of it (layer 5). `viewer.settle(n)` does it at once, for stills and film.
- **The parts of a watch** (`#anatomy`, The Craft): 19 parts, all real objects on the 3D watch, each named on it by
  the label layer in `watch3d.src.js` (`ANCHORS`). The names and explanations come from `anatomy` in
  `build-pages.mjs`. On a phone the watch, the rail of names and the explanation share one screen; keep it so.
  The moon phase shows the moon's true age today.
- **Inside the watch** (`#journey`, The Craft) is a scroll film: the page's scroll drives the 3D
  watch through `SHOTS`. It is revealed only with WebGL2 and motion allowed; everyone else gets
  the page without it. One WebGL context is moved between stages, never duplicated.
- **`.paper` keeps `opacity:.999`.** At exactly 1 the compositor paints a frozen black band behind
  the sticky bar. The gate checks it. The grain's strength lives in `grain.png`, not in CSS.
- **The first page is his** (owner, 23 and 24 Dec 2026): his official portrait alone, his life (`#life`), and three of his timepieces (`#light`,
  headed «ساعات سموّه») as the way on. Three sections; the gate refuses a fourth, and refuses a watch inside the hero or his life.
- **The collection opens on a working watch** (`#living`, owner, 24 Dec 2026): the Royal Oak tourbillon of `/vitrine/` runs behind the title on
  Ajman's time, and scrolling carries the visitor into its tourbillon. `dist/living.js` (≤ 3 KB) loads the 3D engine after the page, only with
  WebGL2, motion and data allowed; everyone else keeps the still picture (`build-vitrine-media.mjs living`), which also returns if the graphics
  are lost. It is the one picture there without him, by his order. Then the reel, `#today`, `#dialRoom`, `#hour`, the films, the grid and `#rest`.
- **The lexicon** (`#lexicon`, The Craft, 25 Dec 2026): watch words that reached Europe through Arabic, in `lexicon` in `build-pages.mjs`. Add a
  word only when two dictionaries agree on the Arabic step, and mark a disputed one or leave it out. The two eagle stars stood above
  Ajman at first light on the day he was born. A watch shown beside a word is shown in its photograph of him.
- **The home page's facts.** Every date on it is one the His Highness page carries with its source.
  No official photograph is used on both pages: the studio, Arabian and stallion pictures are on the home page, the rest on his.
- **Retired Arabic** (owner, 23 Dec 2026): no «حكاية», «صناعة», «صنعة» or «حرفة» anywhere a visitor reads. The Watchmaking page is
  «الساعات الراقية». `verify-language.mjs` refuses the old words, in the ledger too.
- **The maisons' Arabic** (owner, 24 Dec 2026): describe as their own Arabic pages do: إبداعات الدار، التعقيدات الساعاتية، يزدان، تحتضن العلبة، عيار ذاتي/يدوي
  التعبئة، احتياطي الطاقة، لمسات أخيرة يدوية، إصدار محدود. One word per part: عجلة التوازن، الإفلات، العروات، تاج التعبئة، زجاج الياقوت. The gate refuses the others.
- **The hall** (`/exhibition/`, 24 Dec 2026): a room a guest walks through. Carved doors open on «تفضّلوا», his portrait faces them, the working tourbillon
  hangs in the dome above him, and four galleries hold the whole ledger, one arch to a piece. The tour leads by itself; a guest may take over by hand,
  wheel, keys or the list of galleries. `dist/hall.js` is the page side (≤ 5 KB) and fetches `dist/hall3d.js` (≤ 12 KB, from `scripts/hall/hall3d.src.js`)
  only when a guest enters; that file borrows three.js and the watch from `vitrine3d.js` (`GL`, `finished`), so nothing ships twice.
  The rooms are modelled and lit in Blender's own Cycles by `scripts/hall/hall.py` + `rooms.py` (`python hall.py bake <part> <size> <samples> <out>`, needs `bpy`),
  then stored with `node scripts/build-hall3d.mjs rooms <out>`. The still of the closed doors is rendered from the hall itself.
  New pieces hang themselves: the hall reads the ledger. **Nothing may hang between the doors and his portrait, and no caption may cross a picture** (browser check).
  Without WebGL2 the three stops (`STOPS`) remain the exhibition.
- **The hall, as a guest walks it** (owner's request, 27 Dec 2026): each wing has its house's name on a lacquered panel hung just inside its arch
  (`lettering()`; Arabic in gold, English beneath, the smaller houses it shelters under them; the fourth wing is «صنّاع الساعات المستقلّون»).
  Standing before a piece, whether the tour led there or the guest walked there (`standing()`), shows the full card: maison, name, reference and year, then
  case, size, movement, complications, reserve, a few lines of story. The card is laid out unseen and measured; the camera then narrows or widens and lifts
  the view (`framing()`, `setViewOffset`) until the whole picture sits above it, and only then is the card shown, so no word crosses His Highness.
  On a phone the card opens short, with «تفاصيل القطعة» for the rest. On a laptop: drag to look, wheel or W/S to walk, A/D to turn, Q/E to look up/down,
  L or the level button to look straight ahead; walking levels the gaze by itself, so nobody is left staring at the dome.
  The carved doors open as heavy doors do (owner, 28 Dec 2026): still for a breath, then about five seconds of swing, and the guest steps in only once they
  stand open (`walkIn()`). Opening «تفاصيل القطعة» pauses the tour, so «اكتشف القطعة» opens the piece being read.
- **The time machine is a minute repeater** (`/watchmaking/`, owner's request, 27 Dec 2026): the slide on its case band at nine o'clock, drawn or tapped,
  or the «اسمع الوقت» button under it, strikes Ajman's time on the gongs of `gongs.js` (now loaded on this page too) and reads each blow aloud in words.
  Struck from one place, `tmStrike()` in `app.js` (gate). Nothing sounds before a press.
- **The dome's muqarnas** (25 Dec 2026): `muqarnas()` in `rooms.py` carves five rows of pointed cells over pierced windows, painted for a sixteenth of the round and
  worn mirrored (`twin`), each cell with its own flat chart so nothing smears. Do not go back to a displaced surface, and keep the cove lamp dim: at 200 W it burnt the first row white.
  Corners hidden behind the next cell bake pure black: `mend()` in `hall.py` fills them, and `hall.py mend dome 3072 <png>` does it alone, without a new bake.
- **The sky in the dome** (25 Dec 2026) is his: the stars over Ajman at first light on 31 March 1969, the day he was born, 866 of them and Mars and Jupiter, each at its
  true bearing and height (`scripts/hall/sky.py` → `assets/hall/sky.bin`, Hipparcos data from d3-celestial, BSD). The Horse was rising in the east; it is drawn star to
  star at the tour's second stop. The hour of his birth is not published: say "first light" and "the day he was born", never "the moment". Never add a star by hand.
- **The collection on a phone** shows one piece across the page, then four in pairs (24 Dec 2026): under half the former length. Keep the rhythm.
- **The hour** (`dist/hour.js`, collection page only, ≤ 7 KB gzip) strikes Ajman's real time as a minute repeater does: hours low,
  quarters in two notes, then the minutes after the quarter. The gongs are synthesised; no sound file, and nothing sounds
  before a visitor presses. Every strike also lights its place on the dial, so it can be read in silence.
- **The light is the sun over Ajman.** `setLight()` in `app.js` works out the sun's true height and bearing on every page and sets
  `--sx --sy --day --warm --az` and `data-light="day|night"`; shadows and the lattice window on `#today` read them.
  Text on that wall must hold AAA by day, at sunset and by moonlight (gated). The visitor may move the sun and give it back.
- **The rest** thanks the visitor and says how long they stayed. That is counted on their device and sent nowhere.
- **The visitor's tools** (`dist/museum-plus.js`, on every page; owner's upgrade brief, 28 Dec 2026). One classic script after `app.js`, sharing its globals:
  - the home page's minute-repeater scene in `#light` carries «أنصت لتوقيت عجمان»: it strikes Ajman's time from one place, `listenStrike()` (gate), and lights the
    picture's ring with each blow. It lives inside the scene because the home page keeps three sections.
  - the collection's discovery (`#discover`): three curated paths worked out from the ledger (before 2000, the independent makers, the grand complications),
    the complications, the case metal and the decade. All of it is AND-ed in `window.museumFacet`. Keep the counts computed; never type one in.
  - `?watch=<slug>` opens a piece on any page and is written while a folio is open; the share button copies a `/collection/?watch=` link and keeps `?for=`.
    The old `/collection/#slug` still works.
  - the loupe (3×) follows a mouse at once, and a finger or the arrow keys once «عدسة الساعاتي» is pressed; on his photograph it opens on the watch half.
  - «اختر للمقارنة» puts two folios side by side (`#compareSheet`). The pictures stand whole and the words sit beneath them.
  - the audio guide on `/exhibition/` reads the stops, or inside the hall the card the guest stands before. It uses the device's voice, says so, and is silent
    where the device has no voice for the language on screen. Speech comes from one place, `utter()` (gate).
    Phones list their voices late or never (30 Dec 2026): it asks for the language alone, tries again on `voiceschanged`, and a device that stays silent says so
    on the hall's own button; the tour waits while it reads (`data-reading`). Replace it with recorded narration when it exists.
- **The visit has an order** (owner, 28 Dec 2026, from the journey plan): the menu runs الرئيسية · صاحب السمو · المعرض · المجموعة · بين يديك · الساعات الراقية
  (gated), and every page but the home page ends on **the farewell** (`farewell()` / `farewellParts()` in `build-pages.mjs`; on the collection it is part of `#rest`):
  «شكراً على وقتكم», the minutes the guest gave drawn on a dial, «أنصتوا لوقتكم معنا» which strikes that time on the gongs as a repeater strikes the hour
  (no hours under an hour), **one** door forward (`NEXT`: his page → the hall → the collection → In Your Hands → Watchmaking → back to the collection, «وسترون فيها ما لم تروه أول مرّة»; nothing else competes with it at a page's end), and
  «أهدوا هذه الزيارة», which makes a `?for=` invitation link for a name the guest writes. The home page is the threshold: no farewell, three sections.
  A guest who comes back in a new session is greeted «أهلاً بعودتكم» in the hero's words (beside the portrait, never on it) and offered the piece they last
  opened. The visit's start (`ammar-arrived`, shared with `hour.js`), the returning flag and the last piece live in the visitor's own storage; nothing is sent.
- **Every interaction works or has an equal alternative** (the Royal brief, 28 Dec 2026). The script `qa-royal-release.mjs` checks each of these, and the gates hold them:
  - **The archive** lives in `dist/archive.js`. It runs on the collection only and has its own budget (≤ 4 KB gzip), so the other pages never carry it. Every active choice
    shows as a chip that can be removed, one Reset clears the maison, the search and every facet together, and an empty result offers «اعرضوا المجموعة كاملة».
  - **A folio's 3D view** loads unseen beneath the photograph. The photograph stays until the model has drawn a frame. Loading shows a status and the button reads «إلغاء».
    No WebGL, a failed engine or a 25-second timeout keeps the photograph and says so, with «أعيدوا المحاولة». A field the record cannot document reads «غير موثّق».
  - **The vitrine** fetches its engine inside a guard, never as a static import. Its seven are always on the page in his photographs (`#vPhotos`); the list is built
    from the model registry (`PIECES` in `vitrine3d.src.js`) and gated. Without 3D, only the photographs and a note remain.
  - **The exhibition** has «تفضّلوا إلى الجولة المصوّرة» (`#illustrated`): all the ledger's pieces by maison, static markup from `watches.json`, gated to hold every piece once.
    It is there on every device. Pieces added later by the owner's board join it at the next build. The hall carries a generation guard (`gen` in `hall.js`):
    a guest who leaves while it loads never has a hall built behind them.
  - **The home page's two doors:** «تفضّلوا إلى المعرض» and «استكشفوا المجموعة».
  - **Invitations** put the name after the `#` (`/#for=…`), which is never sent to a server; older `?for=` links still open. The note says the name shows to anyone
    who opens the link, and a guest may remove it («امحوا الاسم»).
- **«عين المقتني», the collector's eye** (owner's Majlis-59 copy, 29 Dec 2026): one line per folio telling the guest where to look, from
  `museum/source-media/majlis-59.json` via `node scripts/build-eye.mjs` into `eyeAr`/`eyeEn`. **Only DRAFT lines are published; HOLD means no public use** (gate).
  The Arabic addresses the guest in the plural of respect and uses the house words for parts; each edit keeps its `source_ar`. The collection opens on the
  copy's invitation «حيّاكم في مجلس الوقت. اختاروا تفصيلاً نبدأ منه الجولة.» (`.majlis-invite`).
- **Between pieces the folio turns like a page** (`stepDetail` in `museum-plus.js`): the old leaf eases out in the reading direction, the next settles, his
  photograph rises from a breath of shade, on the site's entry curve; a plain cut where motion is reduced.
  The leaf stays turned until the next photograph is decoded, the pieces either side are fetched as a folio opens, and the collection's living watch
  sleeps under any open dialog (`living.js`): it was what stalled the turn (Long Animation Frames, 29 Dec 2026).
- **Measured, not guessed** (29 Dec 2026, Pixel-class phone, 4× CPU, 1.6 Mbps): LCP 1.1–2.2 s and CLS ≤ 0.03 on all six pages. The collection's still is AVIF
  first (`living*.avif`, half the bytes, PSNR 39 dB to the WebP). The 29 archive collages were 800 px until 30 Dec 2026; `scripts/build_archive_media.py` re-cut them from the 1080 px files
  their publisher carries (its head explains how). Never rebuild those 29 from the 800 px copies. Upscaling his face is refused.
- **Provenance table** (`museum/docs/PROVENANCE.md`): one row per piece, generated by `node scripts/build-provenance.mjs` from the ledger; never edit it by hand.
  Owner confirmation is not publication rights, and an unlinked or un-rechecked citation is marked so.
- **No unattributed quotation.** A line set apart on his page is the museum's reflection and says so beneath it («تأمّلٌ من المتحف، لا قولٌ منسوبٌ إلى سموّه»);
  quote His Highness only from a published source, with the source.
- **The makers' photographs** (`dist/assets/studio/`, built by `scripts/build_studio_media.py`) come second, always:
  on a folio they are the thumbnails after his photograph, and in «في الضوء» (`#light`: three scenes on the home page, four on Watchmaking) every
  scene carries his photograph with that same piece. Only an exact-reference match is listed, credited to the
  maker. They are the makers' copyright; remove one if its maker asks. The script also re-sets the watch half
  of ten royal images at 1600 px from the maker's file; his half is only enlarged.
- **The watch beside him stands whole on black** (`cut` in `build_royal_media.py`, outlines in `source-media/cut/`), never on a blurred copy of the photograph.
  Pass the changed slugs to `build-variants.mjs` too; without them it re-encodes all 59.
- **His official photographs** (`dist/images/sheikh/official/`, `scripts/build_official_media.py`) come from
  ammarbinhumaid.ae. Only photographs of him alone; never name a watch seen in one without identifying it.
- Royal imagery is built by `scripts/build_royal_media.py <slug> …` into `dist/assets/royal/`. **Name the slugs**:
  a full rebuild undoes the ten 1600 px watch halves and the 29 archive pictures. New pieces go in its `WORN` table. Then
  `scripts/build-essays.mjs` (complication essays), `scripts/build-variants.mjs` (phone-sized
  AVIF/WebP, `royalSrcset`), `scripts/build-pages.mjs`. Fonts: `scripts/build-fonts.mjs`.
  The GitHub Pages snapshot is made with `scripts/pages-snapshot.py` (never run it on `dist/`).
- **No text is ever laid over His Highness** — on the home page his name stands beside the portrait, on a phone below it.
- **Release:** merge to `main`, then rebuild the snapshot (§2). Rollback: revert the last commit on `gh-pages-preview`.

---

## 5. THE GATES (`npm test` — they are the guardrails, not decoration)

`scripts/verify-museum.mjs` refuses to ship if any of these break:

- **Content integrity** — the RM 67-01 (the Ruler, his father), the RM 27-03 and Sheikh
  Rashid bin Humaid bin Rashid, the Tudor post, the "Time Keeper" publisher mark; three
  specific refused photographs, blocked by SHA-256 so a rename does not slip past; and any
  wear claim without a photograph of His Highness.
- **Every piece shown in a photograph of His Highness wearing it** (owner, 21 Dec 2026): one photograph per piece, never shared between pieces, never an official portrait beside a watch he is not wearing. Pieces without such a photograph live in `museum/source-media/awaiting-photograph.json` until one is found.
  The 21 Dec 2026 hunt (`checked` in that file) found none for the records withdrawn then: the McLaren W1 and
  lineSport posts show other men, the FFC post's wrist watch is too small to identify, and the shell cannot download
  from Instagram. A second hunt on 26 Dec 2026 opened Instagram posts one by one (`/p/<id>/embed/captioned/`; profiles need a login, never go round it) and found the blue
  ceramic Royal Oak and four new pieces. Captions were wrong about two of the five: read the wrist, not the caption. Restore a record only from a clear photograph of him wearing that exact watch, with a credit.
- **3D stages own the wheel** — every 3D stage (`#watchStage`, `#vStage`, `#sheet3dWrap`) carries `data-lenis-prevent`; without it the
  smooth-scroll library scrolls the page while the wheel zooms the watch. The sheet's photo and 3D stage are sized from the window height
  so the "View in 3D" button never sits under the bottom bar.
- **Arabic numerals** — years, dates and measurements in Arabic text use Eastern Arabic digits (٤١ مم); reference and calibre codes stay Latin.
- **The technical record** — `SPEC_GAPS` (14) must equal the number of folios without a power reserve or
  complications line. Fill a gap only from the maker's own figure, then lower the number.
- **Arabic-first**, RTL, both registers present on every page.
- **WCAG AAA contrast**, including against the marbled-paper shader's darkest vein.
- **Three easing curves only**, the same in CSS and GSAP.
- **Weight budgets** — page scripts ≤ 84 KB gzip; the 3D watch ≤ 164 KB, loaded on demand; the seven watches of /vitrine/ ≤ 260 KB; the horse's relief ≤ 430 KB, fetched only with that watch; the ambient film ≤ 5.5 MB.
- **The lessons** — every watch in the room has one, bilingual, ending opened; the browser checks work the chronograph as a visitor would.
- **The film rule** — one film, on the Collection page only, nothing from the video host
  loading until a visitor presses play.
  Exception (owner, 20 Dec 2026): one ambient film of our own render on /vitrine/, muted, looping, no controls.

`scripts/verify-language.mjs` guards the bilingual register. `scripts/verify-rendered.mjs`
runs 192 checks in a real browser: 6 pages, both languages, 8 viewports, both motion modes.

---

## 6. SECURITY

- **This repository is public.** Treat everything in it as published.
- The admin password `MOATH123` was committed in plaintext. The seed scripts no longer
  contain it — they now require `SEED_ADMIN_USERNAME` and `SEED_ADMIN_PASSWORD` and fail
  without them (7 Dec 2026). **But it remains in about 8 commits of git history, which is
  public.** Removing it from the current files does not remove it from history.
  **Still owed by the owner:** retire that password anywhere it is still used — and if it
  was ever reused on another account, change it there too.
- **The keeper's board** (owner's request, 22 Dec 2026): `/admin/`. Since 28 Dec 2026 no key shows in the
  footer: the owner opens it with Alt+Shift+K, or g then k, or a long press on the footer's monogram ع (the gate keeps all three). There is still no backend and no database. The site is static and the repository public, so a password
  alone could protect nothing: what publishes is the owner's own GitHub key (fine-grained, this repository only,
  Contents write), pasted once per device and sealed there with the password (PBKDF2 600k, AES-GCM). **Never
  commit that key, the password, or anything derived from either.** The board's page may load only its own script
  and speak only to `api.github.com` (its CSP, which the gate checks).
- **`owner/` belongs to the owner.** The board writes one file, `owner/edits.json`, and `owner/photos/`, straight to
  `gh-pages-preview`; `app.js` (`applyEdits`, `mergeLedger`) lays them over the museum. In `museum/dist` the file is
  always empty (`{"v":1}`). **When rebuilding the snapshot, never overwrite or delete `owner/` on that branch**:
  it holds what the owner wrote, and nothing else has a copy of the current version. Wording edits are keyed by the original
  `Arabic|English` pair, so changing a sentence in the generator orphans the owner's edit of it: read
  `owner/edits.json` first, and carry that wording over.

---

## 7. OPEN — NEEDS THE OWNER

- [ ] **14 folios still have no power reserve**, each because no maker's own figure could be found (searched again on
      30 Dec 2026): the table is in `museum/docs/ROYAL-EDITORIAL-REVIEW.md`. Dealers' figures are not a maker's.
- [ ] A photograph of him wearing each of the 6 waiting pieces, if one exists.
- [ ] Retire the `MOATH123` password (§6).
- [ ] The `…-6264-green-strap` and `…-6241-john-player-special` images look like one watch;
      both carry `identityReview`. Needs his word, or an expert's.
- [ ] A clean maker image for the Patek 5278 "Horse" (the current one came from a spotter post).
- [ ] **Whether any evidenced-but-unlisted piece joins the ledger.** Each would need its own
      folio, a royal image and a provenance trail; some would add a maison, which the counts
      in §3 and the language gate would have to follow:
      a **Breitling** Avenger Blackbird, a **Cartier** Tank with a
      salmon dial and a second steel Tank, and a **Greubel Forsey** GMT Sport.
      The 22 Dec 2026 posts add eleven more that need a larger, single photograph first:
      they are listed at the end of `museum/docs/SIGHTING_LEADS.md`.
      `patron.jpg`'s own caption also named a **Cartier Crash** the ledger has never held.
      Treat every one as a lead, not a provenance (§8).
- [ ] `docs/assets/emblem.png` — an authentic official Ajman emblem. Never generate one.
- [ ] A custom domain, if wanted.

---

## 8. PROVENANCE AND EDITORIAL RULES THAT STILL STAND

- **Image provenance.** The photographs were gathered from public watch-spotter accounts, as
  the owner has confirmed. Many originals were split-screen collages carrying publisher marks
  and price badges; those are cropped out, never published. Never restore a watermark.
- **Portrait rights.** On 16 Sept 2026 the owner stated he holds publication rights for images
  of His Highness, through the Office of the Ruler's Court of Ajman. Recorded as his
  representation; not independently verified from this repository.
- **Never generate a portrait of His Highness**, and never substitute a candid for the
  official portrait.
- **Spotter captions are a lead, not a provenance.** Verify against the maker before anything
  enters the ledger. Four captions or records have already proved wrong (§3, §5; the "5738G-001" Ellipse; and
  our own F.P. Journe, published for three months as a rattrapante when it is the Chronographe FB).
- **The observed line.** Every folio carries one bilingual line under the rarity hallmark:
  EN *Borne on the wrist of His Highness the Crown Prince of Ajman.* ·
  AR «رُصدت على معصم سموّ ولي عهد عجمان.» Do not reword it per watch.

---

*Built for Smiley — Ajman, MMXXVI.*

---

*Rewritten 7 December 2026: the previous version still described a 33-piece site on GitHub
Pages and sent readers to a dead URL. The fuller September provenance notes it carried —
the per-image audit, the watch-spotter evidence read-through — live on in
`docs/PROJECT_STATE.md` and in this file's git history (`git show 4f6c556:CLAUDE.md`).*
