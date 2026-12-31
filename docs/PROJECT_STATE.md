# Sheikh Ammar Horology Museum — Current Project State

Updated 31 December 2026

## 31 December 2026 — bilingual exhibition audio

The exhibition guide uses the existing museum language setting, including a switch inside the hall. Each of the 59 catalogue entries plus the dome watch, sky and portrait has independent Arabic and English narration by ElevenLabs George, labelled as AI. Only the current MP3 is loaded on request. Device narration and the transcript are fallbacks. The three-piece listening route stops after the eye. Repeater examples use the existing Ajman simulation. Catalogue and attribution holds are unchanged.

Checked all 124 unique MP3s by FFmpeg decoding and comparing Git blob hashes, with exact catalogue ID coverage. A Node harness using simulated DOM and audio events checked language and navigation at all 62 cues, detail, exit and the end of the short tour. Actual phone speakers and WebGL devices remain to be checked. Prior preview was 6134902.

## 30 December 2026 — his photographs, larger

- **Found:** the archive's 29 collages came from the iflwatches article on his collection, which still carries them at 1080 px. Ours were
  800 px copies. Measured in the frequency domain, the larger files hold real detail above 800 px; they are not enlargements.
- **Done:** 19 pictures re-cut whole at 1080; in ten more only his half was replaced, because the watch half already comes from the maker
  at 1600. Same photographs, same framing (correlation .98 to .998), the publisher's badge and the two other people still left out.
  No retouching. The source address is now in each record. Script: `museum/scripts/build_archive_media.py`.
- **6264 and 6241:** the article lists them as two watches, in two photographs with two straps. Both studio pictures show the same dial with the hands
  in the same place, and the two references look alike from the front, so neither settles it. Both stay under review.
- **Still open:** no photograph was found for the six waiting pieces (the Waqt article on the FFC has product pictures only; superwatchman.com is
  outside this environment's network). No maker's power reserve was found for the last 14. The 22 held lines are the owner's to release.

## 30 December 2026 — draft #74 follow-up

[Claude review instructions](../CLAUDE-START.md) replace the earlier ZIP handoff. At `8ae0176`, museum/dist/watches.json and the generated provenance table record the manufacturer specifications for 60026, 200005 and 200007. The earlier 18 gaps now number 15. The source gate and bilingual test in museum/scripts/verify-museum.mjs and runtime.test.mjs protect this change. The repository suite passed 72/72 and the updated folios passed 48 browser checks with WebGL off. No extra Collector’s Eye line, photo confirmation, change to #73 or publication. Next steps are review of #74, full GPU and physical-device checks, then owner decisions.

## 29 December 2026 — visitor review on draft #74

Base [#73](https://github.com/OgSmiley1/sheikh-ammar-horology-gallery/pull/73) at `626cb30`. The review branch targets Claude’s draft. No release or change to the owner’s data.

- `28cba84` has the same Git tree as the supplied patch `bfa58f4`. In `museum/dist/museum-plus.js`, sharing a piece omits the invitation name. The deliberate invitation still includes it. Collector’s Eye remembers the previous view key across translation. In `museum/dist/app.js`, the archive and an open tour keep separate lists.
- `136a8cb` adds `museum/scripts/verify-visitor.mjs` and makes the desktop ring label legible on paper. `808c58c` switches text and background together at night. Both changes in `museum/dist/styles.css` have checks in `museum/scripts/verify-museum.mjs`.
- Local verification from `museum/` with Node 24 and headless Chromium 158. All three additions to `scripts/runtime.test.mjs` failed on the unpatched base. After the fixes, `npm test` passed 71/71, the nine external integrity scenarios passed, and shared scripts were 83.8 KB gzip under the 84 KB limit.
- With the local server running, use `node scripts/verify-visitor.mjs`. Set `MUSEUM_URL` to the server root or a local Pages snapshot and `CHROMIUM_PATH` if needed. Both URL layouts passed the captured native and clipboard payloads, 15 decoded photo returns and all three tours in both languages. No real message was sent. The Moon layout passed both languages at eight widths.
- A separate local run of the layout assertions from `scripts/verify-rendered.mjs` passed 192 combinations with WebGL off after the night change. The full WebGL suite timed out on software rendering. The separate WebGL-disabled run of `node scripts/qa-royal-release.mjs` spanned the CSS changes and recorded 29 passes, zero failures and eight unverified checks.
- Next, review the changes in [#74](https://github.com/OgSmiley1/sheikh-ammar-horology-gallery/pull/74), repeat the full rendered and release suites on GPU hardware, and confirm memory after 21 model visits. Physical phones, audio, photo provenance, the two Daytona identities, Arabic review and 22 HOLD lines remain open. Keep the 19 low-resolution photographs pending originals. Closing #74 leaves #73 unchanged. Merge and publication require owner approval.

## 28 December 2026 — the Royal brief («مجلس الوقت»): resilience first

The brief arrived as a master prompt; its candidate patch and QA script did not arrive with it. Both were built here, to the brief's own acceptance criteria.
- **Reproduced on `main` 52f0ed8 before any fix (6 of 8 checks failed):** Reset left Rolex and the search in place (1 card, not 59). An empty search offered
  no way back. The folio's 3D view failed silently without WebGL. The vitrine showed 0 watches. The exhibition had no way in without WebGL2. Closing the hall while
  it loaded still built it, and reopening made **two WebGL canvases**.
- **Fixed:** all eight pass (see CLAUDE.md §4, "Every interaction works or has an equal alternative"). New gates fail on the old code and pass on the new.
- **Photographs from the owner (nine):** read at the wrist and listed in `museum/docs/SIGHTING_LEADS.md`. Three are pieces already shown, one is refused (the Time Keeper
  mark), one is a collage, and four need an exact reference first, among them a possible Rémy Cox, which would be a thirteenth maison.

## 28 December 2026 — the visit, in order: the farewell, one door forward, an invitation to give

From the visitor-journey plan (nine acts: threshold, hook, the man, temptation, the hall, free discovery, intimacy, belonging, farewell), approved by the owner.

- **Menu in the order of the visit:** الرئيسية · صاحب السمو · المعرض · المجموعة · بين يديك · الساعات الراقية.
- **The farewell on every page but the home page:** thanks; the minutes given, drawn on a dial and struck on the gongs at a press; one door to the next act;
  and «أهدوا هذه الزيارة», a private `?for=` invitation a guest can send. Before this only the collection ended this way.
- **«أهلاً بعودتكم»** in the hero's words for a returning guest, with the piece they last opened. Kept on their device.
- **Caught before release:** `museum-plus.js` (PR #68) was missing from `pages-snapshot.py`, so the live site would have requested it at the wrong
  address and every new feature would have been silently absent there. Fixed, and a gate now refuses any page script the snapshot cannot re-root.

## 28 December 2026 — the upgrade brief (U0–U6), built and checked in a browser

The owner sent an upgrade brief. It was built in order, and checked against the code and the gates first; where the brief clashed with a rule
of this repository, the rule won and the PR says so.

- **U0 (a real defect):** «اكتشف القطعة» on the home page did nothing, because the home page never loaded the ledger. It now fetches the ledger at
  the first press (or when `#light` comes near) and opens the folio. Covered by a unit test that fails without the fix.
- **U1:** «أنصت لتوقيت عجمان» inside the minute-repeater scene of `#light` strikes Ajman's time. The home page keeps its three sections.
- **U2:** discovery on the collection: curated paths, complications, case metal, decade, all computed from the ledger. The brief's
  "photographed on his wrist" path was dropped, because all 59 qualify.
- **U3:** `?watch=` deep links and a share button that keeps `?for=`. `#slug` still works.
- **U4:** the loupe at 3×, for touch and the keyboard as well as the mouse; two pieces side by side.
- **U5:** an audio guide in the device's voice, labelled as such, both on the stops and inside the 3D hall. It stays silent without a matching voice.
- **U6:** no key in the footer. Alt+Shift+K, g then k, or a long press on the monogram ع.
- **Found while checking:** the discovery row widened the collection page to 937 px on a phone. It was fixed before commit and is checked in a
  real browser.

## 27 December 2026 — the visitor's walk: a repeater in the time machine, names over the wings, a card before every piece

The owner's request, from his phone: make the time machine a minute repeater that rings; in the hall, an entrance for each house,
and when you stand before a piece it comes close and you read it in Arabic; fix walking on a laptop (the view stayed looking up).

- **Time machine:** a slide on the case band and a «اسمع الوقت» button strike Ajman's time (hours low, quarters on two notes, minutes high),
  read aloud in words as they fall. Shared gongs, one strike function, gated.
- **Hall:** maison panels at the four wing entrances; a full card (case, size, movement, complications, reserve, story) whenever a guest stands
  before a piece, by tour or on foot; the picture is re-framed above the card before the card appears (the browser check that no word crosses
  His Highness still holds); short card with a details button on a phone; laptop keys and a level button; walking levels the gaze.
- **Fixed on the way:** the Watchmaking header stayed see-through after scrolling back from the film, so the page text ran under it (the owner's
  screenshot); Arabic figures were half converted in every folio («4١ مم», «من 55 إلى 6٥ ساعة»); now whole, with maker codes kept as written.

## 26 December 2026 — five watches found on his wrist
The owner: "everything is on Instagram … you'll find the details." The owner was right; the earlier statement that no photograph existed was wrong.
- **54 → 59 pieces, 11 → 12 maisons** (Simon Brette is new), 1937 to 2026: the blue ceramic Royal Oak 26579CS (restored from waiting), the Rolex Centregraph 3346 of 1937
  (now the oldest piece), the Day-Date 36 Puzzle, the F.P. Journe Centigraphe in platinum with a pink-gold dial, and the Simon Brette Chronomètre Artisans.
- Each was matched on his wrist. Two captions were wrong and are recorded as such in `identityNote`.
- The time machine now starts in the 1930s.
- **Still waiting**: six records. The FFC was looked at again and cannot be read.

## 25 December 2026 — what was not needed is gone
The owner: "if it's not necessary, remove it. If it's necessary, leave it. And finish."
- **Removed**: the verse on the home page that used his name without a title; the numbers before section titles on Watchmaking.
- **Eight photographs re-cut** (`build_royal_media.py`, mode `cut`): each watch stands whole on black instead of on a blurred copy of the photograph. Another man's
  face, a tissue box and bottles are out of the frame. The outlines live in `museum/source-media/cut/`. His face is only cropped and enlarged, never retouched.
- **The dome's plasterwork** is carved again as true muqarnas, five rows of pointed cells over pierced windows. The old one smeared, and its first row was burnt white.
- **Not tested**: a physical phone or iPad.

## 25 December 2026 — the horse, and the sky of his birth
The owner: go above and beyond; study what amazes a visitor and what His Highness likes, and make it his; work hardest on the 3D watches.
- **What he likes, from his official biography only**: horses first (first place in equestrianism and in shooting at the Police College), falconry, and watches as
  "a quiet emblem of intention". Poetry and reading were looked for and are not confirmed, so the site does not say them.
- **A seventh watch in In Your Hands, and the first one shown**: the white-gold minute repeater with the horse (ledger 90008). The horse is a true relief, openworked
  over a chestnut dial. Push the slide and it strikes Ajman's time; from the back, two hammers work two gongs. Five lesson steps, in both languages.
- **All seven watches** settle into a long exposure when they rest: finer edges, a real lens, soft shadows. The six were set beside his photographs again and corrected:
  34 baguettes shoulder to shoulder on the Nautilus, the true colours of the RM 67-02, thicker frames on the Pepsi's markers and hands, applied numerals on the Royal Oak.
- **The dome of the hall** carries the real sky over Ajman at first light on 31 March 1969. The Horse was rising in the east, and is drawn in gold as the guest looks up.
- **Film, poster and thumbnails** rendered again; the horse opens and closes the film.
- **Not tested**: a physical phone or iPad, and the sound on real speakers.

## 24 December 2026 — the hall
The owner: "Imagine you were the one who gonna present this to the sheikh. Will you give it to him like this?" The answer was no: it was a page
to scroll. The Exhibition is now a room to be received in.
- **The hall** (`/exhibition/`): carved doors open on «تفضّلوا»; his official portrait faces the guest from the far wall; above it, under a painted dome of
  gold stars, hangs the working Royal Oak tourbillon on Ajman's time, some two and a half metres across; four galleries hold all 59 pieces, each in its own
  arch. The tour leads by itself, piece after piece, and starts again at the end; every piece opens its folio. Hand, wheel, pinch, keys and a list of galleries.
- **How it is made**: the architecture was modelled for this museum and its light calculated in advance (Blender's Cycles), so a phone only has to show it.
  The architecture is imagined; it depicts no real building, and the emblem of Ajman is not used.
- **The collection on a phone**: one piece across, then four in pairs; the grid went from about 30,200 px to 13,300 px.
- **In Your Hands**: close to a watch, the page's words step aside.
- **Not tested**: a physical phone or iPad.

## 24 December 2026 — the six 3D watches, a closer look
The owner: push the details of the 3D watches even more. Every watch was photographed from eight close angles, its faults listed, and fixed.
- **All six**: hands and markers are slightly crowned, so light runs along them instead of bleaching them white; luminous paint sits in a bed with a
  fine dark edge; sapphire crystals have a polished chamfer; brushing on round parts closes on itself (it used to lean, leaving a line at three o'clock).
- **Both Royal Oaks**: «عجمان» is a piece of metal set on the dial (outline drawn from Amiri, in `glyphs.json`); the dial squares have clean edges.
- **Paul Newman**: the bezel's figures are cut shapes and no longer run off its edge; the dial is two real levels with three wells; the red
  «كرونوغراف» is clear of the lower counter; the stitches lie in the leather and turn with the tip; finer alligator.
- **Pepsi**: metal figures set in the ceramic with a dark wall round each; calmer crown guards; the centre link no longer climbs onto the clasp.
- **Nautilus**: brushing that runs out from the centre of the dial. **RM 67-02**: finer layers in the quartz.
- A patch on the back of both Rolex cases (two surfaces in one plane) is gone. Thumbnails, the Collection's still picture, film and poster rendered again.
- **Not tested**: a physical iPhone or Android.

## 24 December 2026 — his page first, a working watch behind the collection, the maisons' Arabic
The owner: push the 3D detail further; the first page is the Sheikh's page, and the other page has the watch working in the
background; use the words Vacheron Constantin and the other maisons use in Arabic.
- **First page**: his portrait, his life, three of his timepieces, and one door to the collection. The piece of the day, the dial, the
  chime and the thanks moved to the collection page whole; nothing was dropped.
- **Collection**: opens on the Royal Oak tourbillon running on Ajman's time behind the title; scrolling goes into the tourbillon. A still
  picture stands in for it under reduced motion, data saving, no WebGL2, or lost graphics.
- **The six 3D watches**: folding clasps rebuilt with hinged blades and push-pieces, pins and screws in the bracelet links, closed barrels,
  grained luminous paint, and studio lights that no longer wash out the dials. Thumbnails, film and poster rendered again.
- **Arabic**: 49 watch descriptions, the anatomy, the complications, the glossary and the lessons follow the maisons' vocabulary; one word
  for each part (the balance wheel had three names, the Submariner two). Movement lines lost their Latin commas. Facts unchanged.
- **Sources of the vocabulary**: Richard Mille's Arabic pages were read directly. vacheron-constantin.com and rolex.com refuse automated
  reading, so theirs comes from search quotations and the Gulf press; IWC's from search quotations.
- **The Patek 1463 photograph**: the white left between its lugs and strap by the background removal is gone; nothing on the watch was touched.
- **Not tested**: a physical iPhone or Android. The new Arabic has not been read by a second person.

## 23 December 2026 — the home page is his, new Arabic, and light on the glass
The owner: the home page must be the picture of the Sheikh, then his history, then the timepieces; replace the «حكاية / صناعة»
wording with something much better; and make the 3D watches more elegant and more real.
- **The home page** opens on one official portrait with his name beside it, then his life in two paragraphs and four dates, then the
  watches. The slideshow that mixed him with watches is gone, with its six blurred backgrounds. Nothing else was lost: the hour moved
  to the end, before the rest. His own page now opens on the smiling portrait, so no large photograph is repeated between the two.
- **The Arabic**: the hero line is «الوقتُ يمضي، والأثرُ يبقى.»; the timepieces open with «ما اختاره ليبقى.»; Watchmaking is «أسرار الساعة»,
  under «تحت الزجاج، قلبٌ ينبض.». 18 phrases in the ledger were reworded without changing a fact. One line that gave His Highness a reason
  nobody had recorded was replaced with a fact about the watch.
- **The six 3D watches**: reflections on the sapphire, a soft shadow behind, and light that follows the mouse or a tilted phone. The
  thumbnails, film and poster were rendered again.
- **Not tested**: a physical iPhone or Android; the tilt was tested with simulated readings only.

## 23 December 2026 — finer watches, a loupe, and the lights out
The owner: close the gap at the Paul Newman's strap, and raise the detail of all six 3D watches.
- **The strap** meets the case: curved ends, alligator scales, saddle stitching, lining, a pin buckle and two keepers.
- **All six**: contact shade in every joint; movements finished on both faces, with the wheels under the dial visible when a watch is
  opened; the Nautilus baguettes bend and split light through a real step cut; engraved counters on the Daytona; an engraved inner
  ring and darker ceramic on the GMT; an openworked plate on the RM 67-02. Rotors no longer sit outside the case backs.
- **The loupe** and **lights out** are new on `/vitrine/`. Glow colours are approximate except Chromalight blue, and the page says so.
- The thumbnails, the film and its poster were rendered again from these models.
- **Not tested**: a physical iPhone or Android.

## 22 December 2026 — the six watches rebuilt, and they teach
The owner: the 3D watches did not look like the real ones; make the details impress a watchmaker, and explain real parts
such as the chronograph and the tourbillon.
- **All six models were rebuilt** against the photographs already in the collection: hollow cases with a movement inside, brushed and
  polished faces, cut guilloche dials, stepped baguettes, jewels, gears, a balance and a hairspring. The hands show Ajman's
  real time.
- **«كيف تعمل؟ / How it works»** opens a lesson on each watch, 26 steps in all, in both languages. The parts work: the
  chronograph from its own two buttons, its counters and speed scale; the tourbillon at true pace, faster or slower;
  London, New York and Tokyo on the GMT hand; the turning bezel; the date at midnight; every watch opened into its layers.
- The thumbnails, the film and its poster are rendered from the new models (`scripts/build-vitrine-media.mjs`).
- **Fixed on the way:** on a phone the room sat partly under the header, so its lowest buttons were cut; and a watch could stay
  frozen side-on if the page reported it on and off the screen in one go.
- **Illustrative, and said so on the page:** the wheels and bridges show how such a movement works; they are not the makers' drawings.
- **Not tested**: a physical iPhone or Android. Checked in Chromium with software drawing, which is slower than a real phone.

## 22 December 2026 — the hour, the sun and the rest
The owner said yes to four ideas and asked for the highest level possible.
- **The hour**: a drawn dial with Eastern Arabic numerals strikes Ajman's real time as a minute repeater does. Sound is
  synthesised and starts only on a press; each strike lights its place, so it reads in silence too. His five minute
  repeaters stand under it.
- **The sun over Ajman** now lights every page: the frames' shadows follow its true position. On the piece of the day a
  lattice window falls across the wall, turning with the hour and to moonlight after sunset. The visitor can move the sun.
  Sunrise and sunset are calculated for Ajman, to about a minute.
- **The rest**: the home page ends in the dark with a thank-you, how long the visitor stayed (counted on their device
  only), and a sun going under a line. The header steps away.
- **The home page went from 13 sections to 6**, about 25,000 px to 11,000 px tall on a desktop. Moved, not lost: the crown
  pieces and the screening to the Exhibition, the curated three and four of the seven light scenes to Watchmaking.
  Removed because they repeated something: the six-watch grid, the second procession, the maisons strip, the
  introduction, the His Highness teaser and the separate time band.
- **Not tested**: the sound on a physical iPhone or Android. It was rendered and measured in Chromium only.

## 22 December 2026 — fifteen pieces join, one is renamed

- **39 → 54 pieces, 9 → 11 maisons** (Cartier and Akrivia are new), 1940 to 2026. All fifteen come from the owner's
  pictures of that day, each matched on his wrist to the watch beside him. The Patek Philippe 3939HP returned from the
  waiting file with its true black dial.
- **Corrected:** record 60045 was published as F.P. Journe's Chronographe Monopoussoir Rattrapante. It is the
  Chronographe FB, Tokyo Boutique Anniversary (flyback, 40 mm, 200 pieces, 2024). New slug `fp-journe-chronographe-fb`.
- His photographs carry no publisher mark, name strip or price, and no child; two keep a blurred figure behind him.
  Where someone stood between his face and his wrist, two cuts of the one photograph are stacked.
- The time machine now runs from 1940 and gained the 1940s.
- Power reserve is left blank on seven new folios, where no maker's figure could be read (`SPEC_GAPS` 17).
- Held out, with reasons: end of `museum/docs/SIGHTING_LEADS.md`.

## 22 December 2026 — named parts, plainer words, and the keeper's board
The owner asked for easier wording, a 3D watch whose parts are named on it and explained in view, and a
private page for adding pictures and editing everything without help.
- **The 3D watch is a grand complication**: tourbillon, minute repeater, a moon phase showing tonight's moon, and a
  chronograph counter. 19 parts (was 14), each named on the watch with a line to it, on both sides and when opened.
  Choosing the glass no longer blacks the watch out.
- **On a phone** the watch, the rail of names and the explanation fit one screen.
- **Wording**: The Craft was rewritten in plain language in both registers; several home introductions too.
- **The keeper's board** at `/admin/`: edit any watch, add or hide one, pictures with captions, every sentence on
  every page, page pictures, photographs of His Highness; preview, publish, and history with restore.
  How it is secured, and why `owner/` must survive every snapshot, is in `CLAUDE.md` §6.
- **Tested** end to end in a phone-sized browser against real git behind a local stand-in for the GitHub API:
  setup, wrong key, wrong password, edit, add, publish, a clash with a second device, removal, restore.
  Not tested: a publish with the owner's own key on the live repository, which only the owner can make.

## 21 December 2026 — the pictures (same branch)
The owner asked for a different level of presentation and resolution, with pictures from the makers,
and gave full permission to publish.
- **In the light** (`#light`, home): seven full-screen macro photographs from the makers, each drawn
  over the last by the page's scroll, each beside his own photograph with that piece.
- **Folios**: fourteen pieces now carry the maker's own photographs of the same reference after his
  (`studio` in `watches.json`, 38 views, loupe and zoom included).
- **Ten royal images** had their watch half re-set from the maker's file, 800 px to 1600 px. His half
  is the same photograph, enlarged only.
- **His Highness page**: the studio portrait from ammarbinhumaid.ae opens it, and five official
  photographs of him (horsemanship, falconry, the Arabian horse, photography, the desert) follow.
- **Every folio was compared with its own picture.** Corrected: 60002 was described as the blue ceramic
  26579CS but shows the steel openworked 16204ST (the 26579CS now waits for a photograph); 60005 is the
  titanium 26530TI, not a 26522CE; 60012 and 60014 are yellow gold; 60013 has a cream dial; 60023 is
  5230G-013; and the years of eight pieces. 26530TI's Middle East edition of 25 rests on one auction
  listing, and 5230G-013 on a watch database. Incomplete folios: 10.
- **Rule widened, on the owner's instruction:** the gate used to refuse every maker photograph. It now
  accepts one only where his photograph with the same piece stands beside it or before it.
- Not found at the makers any more: 6007A, 5230G, 5711/1300A, 5278, 26317BC, 26530TI, 116509.
- **The 3D watch's back** was washed out by its own reflections; the exposure now drops as it turns.
- **Published:** PR #49 to `main`, then the live snapshot on `gh-pages-preview`.
- Verified: `npm test` 50/50, `verify-rendered.mjs` 192/192, and a crawl of the live site.

## 21 December 2026 — one salon (branch `feat/one-salon`, from `main` @ `9ed4c59`)
The 3D stage and vitrine work (`efdff0b`) was brought onto a new branch, reconciled and extended.
- **Inside the watch**: a scroll film on The Craft. The study watch was rebuilt (rose gold,
  tourbillon, skeleton rotor, graded studio light); scrolling opens it layer by layer, then hands
  the same watch over to the visitor to turn, zoom and isolate. Absent without WebGL2 or with
  reduced motion.
- **The vitrine** was relit: shadows, graded studio walls, repaired bezels and tachymeter rings,
  new rail thumbnails, larger touch targets. It is now in the browser suite.
- **Page changes** dissolve through view transitions where the browser has them.
- **A black band on The Craft** came from the compositor skipping the opaque WebGL paper behind
  the sticky bar. `.paper{opacity:.999}` avoids it; the gate keeps it.
- **The technical record** was checked against the makers. Incomplete folios fell from 31 to 11.
  Wrong before: RM 26-02 (white gold, 2018; it is black ceramic and red gold, 2015), RM 68-01
  (titanium; it is Carbon TPT and black ceramic), RM 67-02 (47.25 mm; it is 47.52), 5271P
  (65 hours; it is 55 to 65). The RM 68-01's size and 42 hours come from the press release as
  reprinted by La Cote des Montres, not from the maker's page.
- **Legal-notice wording** ("does not assert private ownership") was removed from the folios.
  Sources remain in each record's `provenance`.
- Verified: `npm test` 49/49, `verify-rendered.mjs` 192/192.

## 20 December 2026 — the motion pass, merged into this line (on top of `9f10c92`, the 3D vitrine)
The owner asked for more movement, graphics and slideshows, then asked for everything to land
in this project. The pass was first merged to `main` as PR #45 (`c88eb42`) and is merged here
from `main`; this branch now carries the five missions, the vitrine and the motion pass together.
- **The procession** (`#procession`, Home after "Selected by the Majlis", and The Craft before
  its closing section): every royal photograph in two counter-moving rows. It is driven by
  `requestAnimationFrame` at a constant ~32 px/s, because the motion language (three curves,
  enforced by `verify-museum.mjs`) has no `linear`, and a constant march cannot be written in the
  other three. It rests when hovered, when a card has keyboard focus (`:focus-visible` only, so a
  mouse user is not left frozen after closing a sheet), when off screen, in a background tab, or
  when paused with its visible control (WCAG 2.2.2). The duplicate half of each track is
  `aria-hidden` and `tabindex=-1`. Under reduced motion it is a still, hand-scrolled shelf.
  Images come through `royalPic` (AVIF/WebP srcset), so a phone downloads a phone's file.
  Title carries no number («للحظات موكبها. وللوقت حضرتُه.»): the count is now 46, and the house
  voice keeps numbers out of titles.
- **`/collection/#<slug>` opens that piece** on arrival.
- **The guilloché rosette** (generated SVG, gold) sways ±24° on `--ease-ambient` behind the Home
  story, the procession and the Exhibition hall. It sits at `z-index:-1` inside an isolated
  section (`:has(>.rosette)`, `overflow:clip`), so no sibling's position or sticky context changes,
  and the AAA gate still measures text against the real night surface.
- A gold scroll-progress hairline, the hero's gold line shimmering, a sheen across royal plates
  on hover (on `.royal::before`, because `::after` is the mount's bronze rule), a card cascade,
  and titles drawing a gold rule on arrival. All off under reduced motion and forced colours.
  The single-portrait "camera" drift from PR #45 was dropped: the hero is the slideshow now.
- **Image quality fix:** grid cards told the browser they were `50vw` on phones, but the grid is
  one column there (~92vw), so phones fetched the 600 px file. Now `(max-width:619px) 92vw,
  (max-width:1039px) 46vw, 400px`. Measured with real file pixels (not the srcset-corrected
  `naturalWidth`) across all 6 routes at 1440@2x and 390@3x: every image now gets the largest
  file that exists. What remains soft at retina sizes is the 800 px ceiling of the source
  photographs (see `museum/docs/PHOTO_AUDIT.md`), which only originals can lift.
- **Not done: freely licensed web photographs.** Wikimedia Commons was allowed in the build
  environment and CC BY-SA candidates shortlisted (Ajman Museum 2007 set by Bahnfrend, the
  barjeel, Ajman old mosque, the coast, UAE falconry), but Commons answered HTTP 429 to every
  download from that egress. If added later, each needs a visible author/licence credit
  (CC BY-SA requires it), and none may sit behind His Highness's portrait or under text.
- Verified: `npm test` 49/49, `verify-rendered.mjs` 160/160, and Playwright: rows move, hover and
  keyboard focus hold them, Pause holds and its label swaps language, a card opens the right sheet
  on Home and The Craft, the hash link opens the piece, reduced motion stays still, no page errors
  or 4xx on any route.
- **Release:** Railway is still not reachable from the build environment (the only workspace the
  connector sees is restricted). Release is by the owner in the dashboard.

## 17 December 2026 — the five-mission brief (branch `feat/one-of-not-many`, `81b891d`…`34d7cf2`)

Live preview: `https://ogsmiley1.github.io/sheikh-ammar-horology-gallery/` (snapshot `7093bd6`).

1. **Address & assets.** One public address in `museum/scripts/site.mjs` (canonical, og, twitter,
   sitemap, robots — now generated). Railway 404s are account-side; the only Railway account the
   connector reaches is a new one whose free trial is restricted. The missing Xhevdet plate was
   built; the gate now fails on any missing `displayImage`. `museum/docs/PHOTO_AUDIT.md` lists
   the 29 pieces cut from 800×800 archive collages (His Highness's half is 400 px wide — no 4K
   without originals), the 10 single photographs, the 7 pairings, and a dHash duplicate check.
2. **Arabic.** All `storyAr` translated; Latin removed from every Arabic field except maison codes.
   Ledger errors corrected against Patek press releases: 5740 is 2018 (cal. 240 Q); 5326G is the
   2022 Annual Calendar Travel Time, not a weekly calendar. 6264 pump pushers; the Sauron line,
   the celebrity comparison and the 6100's HK$ auction figure removed. The house glossary and a
   no-price rule are now language-gate rules. `scripts/build-essays.mjs` writes one essay per
   complication (`complicationEssayAr/En`), shown in each folio.
3. **3D watch.** True 4 Hz beat; a one-minute tourbillon cage; repeater gongs and hammers;
   run/pause, ×0.25, exploded view, reset; hover glow; an inspector with the French name, the
   craft, and pieces from the collection. 14 anatomy cards (was 12).
4. **Images.** `scripts/build-variants.mjs`: 400/600 px WebP+AVIF and 800 AVIF for every royal
   image (`royalSrcset`). Home hero is a slideshow (`scripts/hero-slides.mjs`): official portrait
   first, then five photographs, each diptych shown whole — **no text over His Highness**, per the
   24 Sept rule the rendered gate enforces; the owner's brief asked for text over the slideshow,
   and this was the one point not followed. The owner's couplet sits under the title.
5. **Performance.** Lenis off on touch; paper shader and dust off on phones; the 32 px blurred
   frame copy removed; header blur 8 px (none on touch); fonts self-hosted
   (`scripts/build-fonts.mjs`, Arabic subset with fontTools); 3D built in idle time.
   Lighthouse (real throttling, mobile): home 81→96, collection 74→76, watchmaking 99→98.
   Collection phone payload fully scrolled 4.82 MB → 2.23 MB.

Rebuild order after a ledger change: `build_royal_media.py` → `build-essays.mjs` →
`build-variants.mjs` → `build-pages.mjs` → `npm test`. Pages snapshot: `scripts/pages-snapshot.py`.

## 7 December 2026 (third pass) — a 46th piece, a title rewrite, a name/image audit
Owner feedback on the story section's heading, plus a new photograph.

- **The story section's title.** "خمس قطع، وخمسة أبواب إلى ذائقة واحدة." / "Five timepieces.
  Five doors into one discernment." broke the site's own aphoristic house voice (short,
  two-clause, no numbers — compare the home, exhibition, His Highness and Watchmaking
  titles) by leading with a literal count. Replaced with **"لكل ساعةٍ رمزها. ولكل رمزٍ
  حكايتُه." / "Each watch, its emblem. Each emblem, its story."** — matches the register,
  carries no number, and sets up the five curated chapters without claiming to count them.
- **46th piece: Xhevdet Rexhepi Minute Inerte**, platinum, green dial. Owner-supplied
  spotter photograph (His Highness wearing it) plus a clean maker studio image. Verified
  independently (Watchonista, GPHG) before entry: Xhevdet Rexhepi is Rexhep Rexhepi's
  (Akrivia's founder) younger brother, trained at the same Geneva atelier before setting
  this jumping-minute (dead-beat seconds) complication under his own name; 38 mm × 8.5 mm,
  manual winding, 69 h reserve. The spotter caption's "10 pieces" (for the green dial) is
  recorded as *reported*, not confirmed — it matches pre-release coverage of a 10-piece
  green run within a wider 50-piece platinum edition, but no maker source was found stating
  it directly, so the ledger's `identityNote` says exactly that rather than asserting it.
  This is the site's 9th maison. Every count this touches follows: `watches.json` (46),
  the royal-image count gate, the language gate's maison count (9), the collection page's
  copy, the unit tests' card-count assertions, and `release/v1-manifest.json`'s
  `recordCount`/`maisonCount` (that file turned out to still describe the live
  `museum/dist` site, not a frozen historical snapshot — its drift was already visible
  before this change, since it still named `watchmaking-event.webp`, the file the museum
  gate itself refuses to publish).
- **Name/image audit, as asked.** Re-ran the dHash near-duplicate scan at 46 records and
  looked at the three "black-and-gold dial" Daytonas side by side. No new mismatch found.
  The one genuine open question — `…-6264-green-strap` and `…-6241-john-player-special`
  — is confirmed still correctly flagged: different photographs, visually similar watches,
  not identical images; still needs the owner's or an expert's eye, per the site's own rule
  against identifying a watch from resemblance alone.
- **Incidental:** rebuilding royal images in a fresh Pillow virtualenv (the container's
  system Pillow is still broken — see 7 Dec, second entry) re-encoded five unrelated,
  already-published portrait-pairing images to different WebP bytes at the same quality
  setting — a libwebp version difference, not a content change. Confirmed pixel-identical
  side by side before committing.

Verified: `npm test` 49/49, `verify-rendered` 160/160.

## 7 December 2026 (second pass) — the presentation pass
The owner asked for work that does not read as machine-made: something he could hand to
His Highness. Screenshots of all five pages at both viewports, with the real typefaces,
showed four defects and three design faults. All of it is CSS and generator-level; no
content, no provenance and no gate thresholds were touched.

**Defects, all confirmed by screenshot and re-shot after the fix**
- *Phone hero collided with the masthead.* `.hero-copy` only cleared the fixed header above
  900px, so on a phone the hero button drew through the wordmark. It now clears it at every
  width.
- *The film poster showed no face.* A 16/9 band taken at `50% 18%` from an 840×1280 portrait
  cropped to the ghutra. Six candidate crops were rendered and compared; `34%` frames him
  properly. The gradient over it was lightened so it no longer darkens his chin.
- *The reference number was orphaned.* `dir="ltr"` keeps `6263` in digit order but also drags
  the block to the left edge, away from the name it belongs to. Now aligned to the reading
  side — scoped to the placard and split-feature, so the centred grid cards stay centred.
- *The phone time band ate a third of the first screen*, stacked in three full-width rows.
  The three readings now sit side by side.

**Design**
- *The mount.* Plates sat flat against the page like a web grid. Each now sits in a mount:
  a hair of stone, one bronze rule, and weight beneath — a cabinet plate, not an `img`. The
  lot numeral moved off the photograph onto the mount, where a museum would put it.
- *A measured column.* `.body-2` carried `max-width` with no auto margin, so in Arabic the box
  hugged the right edge and centred copy read as though it had slipped off its axis. Centred
  copy is now centred by its box too, and held to a reading measure instead of running the
  full 1440px.
- *The section head.* The eyebrow sat a full line from its title and the lede nearly matched
  it in size, so nothing led. The eyebrow now sits under a short engraved rule, the lede is
  held back, and the title carries the weight.

Verified: `npm test` 49/49 and `verify-rendered` 160/160 after the last change; both
languages re-shot at 1512 and 390. The three easing curves, the AAA contrast floor and the
weight budgets are untouched and still pass.

## 7 December 2026 — two-month check, security, and a published-surface pass
**Nothing had moved since 3 October.** `main` is still `88013ab` (27 Sept), so the live site
has none of this branch's work; draft PR #43 has been open and unreviewed for two months.
Still owed by the owner: review and merge, the password (below), the 6264/6241 identity, a
clean 5278 "Horse" maker image.

- **Security — the repository is public, and the admin password was in it.** It was
  hardcoded in `seed-database.ts` *and* `seed-database.mjs` (CLAUDE.md had recorded only the
  `.ts`), and it was printed to the console on seed. Both now require `SEED_ADMIN_USERNAME`
  and `SEED_ADMIN_PASSWORD` and throw without them; the log no longer prints a password.
  The old lockout worry does not apply: `railway.json` builds only `museum/Dockerfile`, so
  nothing deployed seeds that database. **It remains in ~8 commits of public history** —
  removing it from the files does not remove it from history. The owner still has to retire
  that password wherever it is used, and anywhere it was reused.
- **1.2 MB was being served that no page asks for.** `dist/` is published whole, so eight
  unreferenced images were public — among them `watchmaking-event.webp`, which the gate
  itself calls truncated and "must not be published". Moved to `museum/source-media/unpublished/`
  (kept, not deleted; the Dockerfile copies only `dist/` and `scripts/`). New gate fails the
  build on any image in `dist/` that no page references.
- **The share card.** `og:image` pointed at the 840×1280 portrait, which WhatsApp and X crop
  to a strip. There is now a real 1200×630 card (`dist/og-cover.jpg`) built by
  `scripts/build-og-cover.mjs` from `scripts/og-cover.html`, in the site's own register —
  his portrait held to its own half so no type crosses his face. Pages gained `og:type`,
  `og:url`, `og:site_name`, `og:locale` (+alternate), image type/width/height/alt and the
  full `twitter:` set. Gated: the file must exist, be 1200×630, and be the image every page
  declares.
- **`CLAUDE.md` rewritten** (302 → 178 lines). It still said 33 pieces, 9 maisons including a
  Tudor, and `docs/` on GitHub Pages — which is how a session in October handed the owner a
  dead URL. Now: 45 pieces, 8 maisons, `museum/dist/` on Railway, the gates, and the real
  open items. September's fuller provenance notes stay in this file and in git history.
- **Typography finally verified.** Google Fonts was unreachable in October; it is reachable
  now, so Amiri / Cormorant Garamond / IBM Plex Sans Arabic / Jost were confirmed loading and
  rendering on home, collection and His Highness, phone and desktop, with no page errors.
- **Known environment issue:** Pillow is broken in this container (the system `PIL` shadows
  the pip build), so `build_royal_media.py` cannot run here. The royal images are already
  built and committed, so nothing was blocked — but a future session rebuilding them needs a
  virtualenv.
- Verified: `npm test` 49/49, `verify-rendered` 160/160, both new gates mutation-tested.

## 3 October 2026 — content integrity rule, and a polish pass (uncommitted until the owner says so)
**The rule (now gated in `verify-museum.mjs`):** the site is His Highness's own collection. A
watch seen only on another family member, or a photograph of someone else, never enters it,
whatever a spotter's caption says. Uncertain attributions stay unpublished and are flagged.
No "Al Nuaimi family" section. The gate refuses, with the evidence recorded beside each rule:
- RM 67-01 — the posts show H.H. Sheikh Humaid bin Rashid Al Nuaimi, Ruler of Ajman;
- RM 27-03 and any mention of Sheikh Rashid bin Humaid bin Rashid Al Nuaimi — the three
  Time Keeper KW photographs the owner sent on 3 Oct show him, not His Highness. They were
  **not added**; their SHA-256 hashes are blocked in `dist/` and `source-media/`;
- Tudor Black Bay — the post names Sheikh Ammar but shows a different man;
- the "Time Keeper" publisher mark;
- any wear claim without a photograph of His Highness.
Mutation-tested: a renamed copy of a refused photograph and an "RM 27-03" name both fail.

**Audit findings left as they are (need the owner):** the 6264 and 6241 Daytonas still look
like one watch (`identityReview` on both); four model names repeat (Tourbillon Souverain,
Daytona Paul Newman, Royal Oak Perpetual Calendar, Calatrava), each a different reference.

**Polish in this pass:** gzip for text from `serve.mjs` (watches.json 184→33 KB, watch3d.js
581→150 KB; first-view weight down 30–70% per page); the 320 px English masthead and the
Collection search no longer overflow; the maison filter row fades at its edge to show it
scrolls; the detail sheet returns focus to whatever opened it (story chapters included);
Arabic spec values use Arabic-Indic digits like the year; failed photographs everywhere show
the quiet "image unavailable" note, and decorative reel frames simply drop out.

## 2 October 2026 — `museum-vision` is now the preview of PR #43
- **Live site (unchanged):** `museum-current` → https://museum-current-production.up.railway.app,
  deployment `c0fe8fe2`, serving `main` @ `88013ab`. GitHub Pages (`docs/`) is historical, not the site.
- **Preview:** Railway's free plan refused a new service, so the owner chose to reuse the legacy
  `museum-vision` (idle; last build failed 26 Sep). It is now pinned to `feat/one-of-not-many`
  @ `847b068`, built by `museum/Dockerfile` (which runs `npm test`), started with
  `node scripts/serve.mjs`, healthcheck `/healthz`, no watch patterns (the old `__retired__/never/**` pattern, and then
  `museum/**` on a docs-only commit, made Railway skip the build). Sleep mode stays on.
  URL: https://museum-vision-production.up.railway.app
- To preview a later commit, reconnect `museum-vision` to that SHA. Production is released only
  by the owner's merge to `main`, then reconnecting `museum-current` (see 26 Sep notes).
- **Owner review of the preview (2 Oct), acted on in the same PR:**
  - *Films:* only `Air31Kly7Ys` stays. The second film (prices on screen) became a written
    story on the Collection page: five chapters, each drawn from its piece's ledger record, each
    with the royal image, and no prices. The player crop is now proportional (`-9%/118%`), not
    a fixed 60 px, so phones no longer lose the picture.
  - *Royal images:* the four third-party composites that laid a render over His Highness are
    now diptychs (him | the complete watch). The maker cut-outs' half-transparent smears are
    flattened onto black. Four new owner-supplied photographs show him wearing the Tourbillon
    Souverain (jade), the 5278 "Horse", the 5470P and the 5178G; the last two move from
    portrait pairings to photographs (38 photographs, 7 portrait pairings). Not used, by rule:
    the RM 67-01 posts (the Ruler, his father), the Tudor post (a different man), and the
    5531G, 5610 and black split-seconds chronograph (not in the ledger; the owner decides).
  - *Anatomy:* a 3D watch (`scripts/watch3d.src.js`, bundled by `scripts/build-watch3d.mjs`
    into `dist/watch3d.js`, 149.6 KB gzip, gated at 160) now carries all twelve parts as real
    objects: case and lugs, bezel, sapphire crystal, dial and indices, hands on Ajman time, a
    knurled crown and pushers, and a running movement behind an exhibition caseback (barrel,
    train, escapement, balance and hairspring, rotor, skeleton bridges and jewels). Choosing a
    part turns the watch to it, lifts the crystal or bezel away, and parks the rotor clear;
    dragging turns it; tapping a part selects its card. It loads only on Watchmaking, only
    with WebGL, only as the stage nears the screen; the SVG drawing remains the fallback. A
    generic watch, not a maison's design — no Cartier or other model was copied.
  - *Phones:* the chapter bar no longer sticks, so the stage sits under the masthead on an
    opaque ground and the cards never show behind it.
- PR #42 (Codex) adds shared Claude/Codex rules only (`AGENTS.md`, three skills mirrored in
  `.claude/skills/` and `.agents/skills/`); no site code.

## 29 September 2026 — "One of not many" (branch `feat/one-of-not-many`, draft PR — not merged, not deployed)
Built from the owner's *Cloud Code Build Pack — One of Not Many*. The companion vision brief
(`cloud-code-brief-one-of-not-many.md`) was **not** attached — the build pack arrived twice —
so every judgement of tone below was made from the pack alone. The owner reviews before any merge.

**Audit appendix (commit `e8a7bca`, executed first, line by line).** Nav back to plain names
(الرئيسية / المجموعة / المعرض / صاحب السمو / صناعة الساعات) — this **supersedes the 27 Sept
Diwan / Riwaq / Craft names** below. «مجلس الوقت / The Majlis of Time» is gone from wordmark,
veil, colophon and titles, replaced by his name. The two AI-written couplets are replaced by the
owner's line «الوقتُ انعكاسٌ للقيادة والانضباط والوعي الراقي», **unattributed** — no published
source was found in that exact wording. Outbound timeline links removed; sources kept in
`build-pages.mjs` as provenance only. Not needed: `collection-film.mp4`, stale
`watchmaking.js` / `vision.*` are not on main; every page already had a `<title>`.

**Motion foundation.** GSAP **core only** (3.15.0) + Lenis (1.3.26), self-hosted in
`dist/vendor/`, refreshed only by `scripts/vendor.mjs` (pinned). No ScrollTrigger / Draggable /
Inertia / SplitText / Flip — the museum's own reveal, drag, inertia and word-split code replaces
them (with them the budget would have been ~68 KB before any of our code). `dist/royal.js` is the
motion layer and the **only** place the libraries load; under `prefers-reduced-motion` it paints
one still frame of the paper and fetches nothing. One loop: `gsap.ticker` drives Lenis and the
paper. **Three curves, nothing else**, CSS and GSAP alike: entry `expo.out` = `--ease-entry`,
ambient `sine.inOut` = `--ease-ambient`, hover `power2.out` = `--ease-hover` (150 ms).

**The paper.** Raw WebGL1 marbling, half resolution, 24 fps, behind every light page. Its mood
follows Ajman's hour (dawn → sand → pearl). Film grain at 3.5 % over everything; gold dust in the
dark rooms (Time Machine, crown room). The veins are deliberately shallow: bronze labels hold
**7.18:1** on the darkest vein with the grain at its mean (gated — a first draft measured 6.98).

**The Time Machine** (Watchmaking hero). A drawn watch that keeps Ajman time at rest (8 beats/s)
and names *the present* to screen readers. Pull and turn the crown (or the dial, wheel, keys) and
the hands, era register and year aperture travel 1954 → 2025, clicking into detents at each year
a model in the ledger was introduced; the decade's pieces appear beneath. Decade rail with counts,
`#era-1970s`-style deep links, ← → mirrored in Arabic, Escape returns to the present, haptic tick
only under a hand on the crown. Every year and count comes from `watches.json`.

**Crown pieces** (Home, «ستُّ قطع. كلٌّ منها واحدةٌ من قِلّة.»). Chosen by one rule: six kinds of
rarity, each named from the piece's own ledger record — survival (6100 Chinese Dragon), emblem
(6263 Quraysh), mechanism (3939HP), hand (FFC), art (RM 68-01 Kongo), ending (5711 Olive). Each
enthroned with His Highness, with a liquid-metal hover on fine pointers only. **Owner to confirm
the six.**

**Films** (Collection only): `Air31Kly7Ys`, `HFt8kspnTwg`, behind our own posters of His Highness.
Nothing from the host loads until the play button is pressed; then the no-cookie player runs with
`controls:0` under our own pause / mute / close bar, its title and chrome cropped out of frame. If it
cannot load, a quiet bilingual note says so. **The IDs could not be played from the build sandbox
(egress blocked), so the owner should press play once on a preview.**

**Also:** the veil exits as a clip-path wipe with a hard 7 s fallback and tells the hero when it
lifts; anatomy hotspots N°1–N°12 sit on the stage below the Time Machine, and the callout carries
the card's own number; a jeweller's cursor and magnetic buttons on fine pointers only, appearing
on the first mouse move.

**Weight.** All shipped script 59.3 KB gzip (gated ≤ 84): GSAP 28.3 + Lenis 5.4 + `royal.js` 6.3 +
`app.js` 20.5. Added over main ≈ **46.7 KB** against the pack's ~70 KB.

**Gates added** (`verify-museum.mjs`, all mutation-checked — 14 mutations, 14 caught): shader AAA
floor, grain ceiling, the three curves pinned to their GSAP twins, no bare keyword curves, vendor
never in a page, reduced motion never fetches, script budget, and the owner's film rule (host
references, one API load from `playFilm`, click-only start, Collection-only, exact IDs).
**Tests:** 47 (was 37) — Time Machine in both readings, deep link, crowns, films (one load, our
controls, error path), hotspots, veil event, `royal.js` smoke; windows now always close, so a
failing test can no longer hang the run. Rendered gate 160/160.

**Flagged, deliberately not fixed** (each needs the owner):
- `rolex-daytona-paul-newman-6264-green-strap` and `rolex-daytona-6241-john-player-special` — the
  images look like the same watch (identity review open).
- Undated: `rolex-daytona-diw-motley-carbon`, `artisans-de-geneve-andrea-pirlo-rolex-submariner`
  (shown under "Undated" on the rail). `rolex-daytona-6265-black-dial` carries only "1970s", so it
  sits in that decade with no detent.
- The 45th piece (`fp-journe-chronographe-monopoussoir-rattrapante-titanium`) — still unrequested
  by the build pack; untouched.
- 13 citations without URLs — untouched.

## 27 September 2026 — nav names, a verse, and the anatomy stage (rest of the wider pass)
The owner chose the recommended option on all four questions this pass raised (see the
session record for the options put to him). This closes it out.
- **Nav names** (`NAV` in `build-pages.mjs`, site-wide): المجموعة → **الديوان** (Diwan —
  a ruler's register, and historically a poet's collected verse too), قاعة العرض →
  **الرواق** (a palace portico), فن صناعة الساعات → **الصنعة** (Craft). Home and His
  Highness unchanged. Only the nav/footer label changed; each page's own `<h1>` and
  meta description keep their fuller original wording.
- **The verse**, His Highness page, new section between the portrait-hero and "Life and
  heritage": two original couplets, «ديوان الوقت» (From the Diwan of Time). Not a lifted
  poem — no verifiably-authored Nabati poem about time or watches turned up in search, and
  reusing an unverified one under his name was the wrong kind of risk for this project. The
  Arabic verse never swaps away in English view (no `data-ar`/`data-en` on it); a small
  italic rendering sits beneath it instead, the way translated verse is set under the
  original in print. Caught a real bug: the English rendering needs `dir="ltr"` explicitly,
  or its em dash lands on the wrong side under the page's default RTL bidi context.
- **The anatomy stage** (`#watchStage`, `museum/dist/app.js` + `styles.css`), Watchmaking
  page, phase one of two (complications are phase two, not started): a still illustration —
  not any one maison's watch, hand-drawn SVG line art in the site's own gold-on-paper
  language — that turns to its caseback on a CSS 3D flip (`perspective` + `rotateY`, two
  `backface-visibility:hidden` faces; no library, no engine) for the six parts only visible
  there. Clicking one of the 12 anatomy cards highlights that part with a soft glow and
  dims the rest; the caption below the stage updates via the site's existing bilingual
  `data-ar`/`data-en` swap, so it tracks a language switch correctly even after selection.
  `<article>` stays a bare tag (the `<article>` count gate matches the literal substring
  with no attributes) — the click target is a `<button class="anatomy-card">` inside it.
  Two real layout bugs caught before shipping:
  1. `.stage-col{margin:0 auto}` with no explicit width overrode the grid item's default
     stretch-to-fill behaviour, collapsing the stage to 0×0 on desktop. Fixed with an
     explicit `width:100%` (mobile) / `margin-inline:0` (desktop).
  2. On mobile the stage sits above the anatomy cards in a single stacked column; making it
     `position:sticky` without full row width let the scrolling cards' text show through at
     its sides as they passed underneath. Fixed by keeping the *sticky bar* full width with
     an opaque `background:var(--paper)`, and capping only the *watch illustration inside it*
     to a small centred size. Also had to offset the sticky `top` past the page's own sticky
     chapters nav (measured: ~137px tall where its links wrap below 980px, ~85px on one
     line above it) or the two sticky elements overlapped.
- Verified: `npm test` 37/37, `verify-rendered.mjs` 160/160, plus manual clicks confirming
  the flip fires only for caseback parts, the highlight and caption are correct per part,
  keyboard activation works (native `<button>`, Enter fires `aria-pressed`), and the mobile
  sticky bar fully occludes the scrolling list behind it.

## 27 September 2026 — an engraved background texture (first piece of a wider pass)
The owner asked for the whole site to be reviewed again: wording, a page background with
more life in it, new tab names, a Gulf poetic touch, and a possible 3D interactive watch
diagram on the Watchmaking page. This entry covers the one piece shipped so far; the rest
(nav names, the poetry, the 3D feature) are proposals awaiting the owner's direction —
see the session record, not this file, for the options put to him.
- **`body::before`, `museum/dist/styles.css`:** a fixed, centred, radially-masked
  `repeating-radial-gradient` — a faint engraved-ring medallion in the site's own bronze
  tone, echoing the guilloché already used on the live dial. Not a photograph, so it
  carries none of the risk a photograph would (never near his face, never a contrast
  question). Confirmed visually behind the home page's ivory sections.
- **Regression caught before shipping:** the first attempt also set `body{position:relative}`
  so the fixed pseudo-element would have an explicit stacking context. That was unnecessary
  (`position:fixed` doesn't need one) and it changed the containing block for other
  absolutely-positioned elements on the page — `verify-rendered.mjs` caught a new
  text-over-his-portrait failure on the home hero as a result. Removed the property; the
  gate returned to 160/160 with the texture still fully in place.
- A literal use of his photography as ambient background was considered and set aside for
  now — put to the owner as an option rather than shipped blind, since it runs closer to
  the "nothing distracting near his face" rule than an abstract motif does.

## 27 September 2026 — the Collection reel, and an appreciation pass
The owner asked for motion at the top of the Collection page — "the video that has to be
played" — and for copy that shows how craft lovers admire the collection. No rights-cleared
video exists (the one film in the repo, `collection-film-third-party-reel.mp4`, was retired
precisely because it carries a watermark, captions and prices — see §2 below), so this was
built as **plain photography crossfading on its own**, the same technique the home Screening
Room already uses, just autoplaying instead of click-triggered. No `<video>`, no iframe, no
YouTube, no player controls — `verify-museum.mjs`'s existing gates pass unmodified.
- **The reel** (`#reelFrames`/`#reelCaption`, `museum/dist/app.js`, `museum/dist/styles.css`):
  6 royal photographs crossfade every 6.5s above the Collection page's own title, each under
  a one-line admiring caption (bilingual) about how collectors and connoisseurs regard the
  piece. Freezes on frame one under `prefers-reduced-motion` (verified: same caption before
  and after a 7s wait); advances normally otherwise (verified: caption text changes).
- **Appreciation copy**, added in three places (not the whole site — see the owner's answer
  recorded here): a line on the home page after the existing "record of discernment" lede;
  the six reel captions on Collection; one added sentence in the "An eye for craft" article
  on the His Highness page. All written in the established maison register, not hype — and
  checked against the language gate's banned-phrase list (avoid "من القلائل" literal, use
  "قلّة" instead, per that list's own preferred style).
- **Bug fixed in the same pass:** the Collection page's meta description and on-page lede
  still read "Forty-four" / "أربعٌ وأربعون" after the 45th piece was added on 26 Sep — missed
  because it's prose, not a gated count. Now reads 45 throughout.
- Verified: `npm test` 37/37, `verify-rendered.mjs` 160/160 (including AAA contrast and the
  no-text-over-his-portrait check, unaffected since the caption sits below the photography,
  never on top of it — same layout the Screening Room already uses).

## 26 September 2026 — owner photographs: 45th piece, clean Lederer, new portrait
- **45th timepiece: F.P. Journe Chronographe Monopoussoir Rattrapante, titanium** (calibre 1518,
  44 × 12.1 mm, 80 h, slate-grey dial, large date). From an owner-supplied watch-spotter post showing
  it on His Highness's wrist; identified from the maker's render in the same post (round case,
  tachymeter, two sapphire counters, large date). It is distinct from the existing lineSport record.
  The published image is cropped so that the **price badge and publisher mark are excluded**
  (valuations stay unpublished). Maisons stay at 8. The count gates now require 45.
- **Lederer:** the owner supplied the clean original, with no W mark and no pasted render. The royal image is
  rebuilt from it, and the watermarked source is removed.
- **New portrait source:** His Highness reading a watch book (`source-media/sheikh-ammar-reading-watch-book.jpg`)
  replaces the fourth framing of `sheikh-examining-watches` in the portrait pairings. The dHash guard passed.
- Leads from the same batch, **not added** (thumbnails only, too small to publish): Greubel Forsey
  GMT Sport, Rolex Day-Date "Puzzle", Patek 5178G, a red-dial F.P. Journe, and a Cartier Tank on
  a bracelet (would be a 9th maison). Send full-size originals to add them.

## 26 September 2026 — audit follow-up (owner authorised A1, A2, A6 and the recommended set)
- **A1** Two portrait pairings (5470P, RD#2) had near-identical crops of one portrait. Both now use
  distinct framings, and `build_royal_media.py` refuses to build if any two portrait panels are
  perceptually alike (dHash distance < 12 of 64; the defect measured 0).
- **A2** `verify-rendered.mjs` now covers 375, 390, 412, 430, 768, 1024, 1440 and 1920 px
  (160 route/language/viewport/motion checks) and opens all 44 detail sheets at 375, 390 and 1440.
- **A3/A4** Every record carries `imageClass` (wrist | portrait_pair), `wornClaim` (false for every
  pairing) and a typed `provenance` trail built only from evidence already in the repo
  (`scripts/add-provenance.mjs`). Nothing is invented: statuses are `pending-owner`,
  `cited-no-url` or `url-cited` (link recorded, not re-checked — egress to the sources was blocked
  where this ran). `verify-museum.mjs` enforces the structure and prints what is still open.
  Open today: 44 owner confirmations, 13 citations without links, 2 unchecked links.
- **Identity review** 6264 (green strap) and 6241 (JPS) appear to show the same black-and-gold
  dial on different straps. Both records carry `identityReview` until the owner or an expert rules.
- **Correction (important).** Deployment `7b1c39e2` (24 Sep), reported as serving `dbf552c`, actually
  logged `Serving canonical V1 ab7b82f…` — the pre-redesign site. Railway's `redeploy` replays the
  previous deployment's snapshot *including its frozen start command*; editing the service's start
  command does not reach a redeploy. The redesign was therefore **not live until 26 Sep**.
- **Live since 26 Sep 2026, 11:08 UTC:** deployment `d3eb375e`, log line
  `Serving canonical V1 5c67ebe5c920c55a5b3fb1b44fabaac952eccb0b` (main after PR #34), healthcheck
  SUCCESS. A variable change (`MUSEUM_RELEASE_SHA` = that commit, A6) creates a genuinely new
  deployment that picks up the current service settings; `redeploy` does not.
  To release a later commit the same way: update the SHA inside the service start command, then
  change `MUSEUM_RELEASE_SHA` to the same SHA — and confirm the `Serving canonical V1` log line.
  Rollback: Railway rollback to `665e1fcf` (serves `ab7b82f`, the pre-redesign site).
- **A5 done (26 Sep 2026, 11:16 UTC).** The owner granted Railway's GitHub app access to the repo.
  `museum-current` is now connected to `main`, **pinned to commit `1cb1867`**, built by
  `museum/Dockerfile`, and started with `node scripts/serve.mjs`. The build runs `npm test` on the
  exact code it serves (37/37 in deployment `f411e160`'s build log), the image carries `dist/`
  (no download at boot), and the healthcheck passed. The repo no longer needs to be public for the
  site to run.
- **Incident, 26 Sep 11:12 UTC.** All `museum-current` deployments were removed and its domain
  detached (the staged deletion patch disappeared at the same time), and `museum-vision` was
  connected to `feat/majlis-of-time-v2`, whose build failed (19 tests, 1 failing — that branch's
  older suite). The A5 build above restored the service, and the domain
  `museum-current-production.up.railway.app` was regenerated on port 3000.
- **How to release from now on:** merge to `main`, then reconnect the service source to the new
  commit (Railway → museum-current → Settings → Source, or `connect-service-source` with
  `commitSha`). The build refuses to ship if `npm test` fails. Rollback: redeploy the previous
  deployment in Railway, or reconnect the previous commit.
- **Live visual check** could not be done from the build environment (its egress policy refuses
  `railway.app`). The owner must look at the site.

Railway facts at audit time: running deployment `7b1c39e2` (SUCCESS) serves `dbf552c` through a
start command that downloads the GitHub archive at boot; its Docker image (and so its `npm test`
gate) was built from the older `0a37206` on `release/museum-current-v2`. Staged patch `18db2ead`
still deletes both services — **only the owner can discard it, in the dashboard; never deploy it.**
It was still staged after the 26 Sep 11:08 deployment and was gone by 11:15 (see the incident note).

## 24 September 2026 — Royal redesign (supersedes the design notes below)
The public site in `museum/dist/` was redesigned end to end in a Haute Horlogerie
maison register (ivory paper, ink type, hairlines, spaced small capitals, full-bleed
photography). Owner directive, now enforced by the test gates:

1. **Every timepiece is shown with His Highness.** `museum/dist/assets/royal/<slug>.webp`
   (built by `museum/scripts/build_royal_media.py`) is the only image of a timepiece any
   page renders. 35 are real photographs of H.H. with the piece; 9 pair an official
   portrait with the maker's image and are labelled as such (`royalPairing: "portrait"`).
   `/assets/watches`, `/assets/plates` and `/assets/watches-verified` are source material
   and must never be rendered directly. His face is never retouched.
2. **No player chrome.** No play icon in the header, no YouTube embed, no native video
   controls. The home "screening room" is a projection of photographs of His Highness.
   The old `collection-film.mp4` (a third-party reel with watermark, captions and prices)
   was moved to `museum/source-media/` and is not public.
3. **Arabic first, and pure.** Arabic is default; the Arabic view shows no English words
   (reference codes excepted). Hero: «للوقت قدر. وللساعات حكاية.»
4. **AAA contrast.** Palette ratios are checked in `verify-museum.mjs`; every visible line
   of text is checked in the browser by `verify-rendered.mjs`.
5. **Text never crosses His Highness's portrait** (checked in the rendered gate).

Signature features (home):
- **Private invitation** — `/?for=<name>` turns the visit into a one-of-one edition: the
  name appears in the opening veil, the hero and the colophon (kept for the session, text only).
- **Opening veil** — the ع monogram engraves itself once per session; never under reduced motion.
- **Time in Ajman** — live, with the Umm al-Qura Hijri date and the Gregorian date.
- **Piece of the day** — rotates each Gulf day through the pieces photographed with H.H.
- **The collection on a single dial** — every dated piece is an index in chronological order;
  the hand follows hover/arrow keys; the centre shows His Highness with the piece.
- **The loupe** — a jeweller's lens over the royal image in the detail sheet (fine pointers).

Pages are generated from one template: edit `museum/scripts/build-pages.mjs`, then
`node scripts/build-pages.mjs`. Runtime is one file, `museum/dist/app.js`.
Retired: `vision.js`, `vision.css`, `reading.css`, `watchmaking.js`.

Open items for the owner:
- Resend the clean original of the Lederer photograph (a publisher "W" sits over the headdress).
- Resend the watchmaking-event photograph — the committed WebP is truncated and was rendering broken.
- Wrist photographs for the 9 portrait-paired pieces, when available.
- "One of not many" is Vacheron Constantin's own brand line; confirm you want to keep it.

QA on the 24 Sept change: `npm test` 31/31 (later 37/37); `verify-rendered.mjs` 120/120 (5 routes × 6 viewports ×
AR/EN × normal/reduced motion, all 44 detail sheets opened at 390 and 1440).


## V1 production
- Canonical public source: `museum/dist/`
- Production platform: Railway
- Active service: `museum-current`
- Production service: `museum-current`
- Railway direct source metadata remains pinned to a legacy branch snapshot; canonical main is therefore served through an exact-SHA runtime bootstrap until Railway source editing is available.
- Current optimized production deployment: `c6dafa99-9e86-4251-86e1-4b80441040c9` — SUCCESS
- Served 44-record content commit: `a24d468b50f46cf48aca12f321dafe0a861cc8d6`
- Normal healthcheck: `/healthz`
- `/watchmaking/` was used as the promotion healthcheck and passed before the normal healthcheck was restored.
- `museum-vision` is dormant and excluded from normal auto-deploys.

## Canonical collection
**44 timepieces across 8 Maisons.**

Arabic is the default language. English is the complete alternate language.

## Claude Code audit retained
Claude's latest audit commit `f024ceeb08bc37694db0ae289ba37756117cd1b7` found three genuine user-visible defects:
1. reduced-motion ambient imagery could render as an empty panel;
2. the Quraysh Exhibition image path contained a one-digit filename error;
3. the owner-supplied Watchmaking image had been committed as corrupt WebP bytes.

The first two Claude fixes are retained. The third was completed by rebuilding a valid WebP from the original owner-supplied JPEG and restoring it exactly once in the Watchmaking chapter.

Claude's rendered gate passed 60/60 route/language/viewport combinations after its fixes. The permanent rendered script has since been expanded to 120 combinations covering both normal and reduced motion; this expanded 120-case matrix is prepared for future runs and is not falsely recorded as already executed.

## Canonical English
Public English now follows one restrained Haute Horlogerie register:
- Maison
- timepiece
- calibre
- movement
- complications
- power reserve
- self-winding
- manual-winding
- chronograph
- tourbillon
- dual time & GMT
- perpetual calendar
- minute repeater
- split-seconds chronograph / rattrapante
- world time
- flyback chronograph
- moon-phase indication
- craftsmanship
- horological heritage
- Haute Horlogerie
- technical record
- provenance

The visible technical record normalises legacy raw values such as `Caliber`, `Automatic`, and `Manual` into the canonical display register without changing official model names that legitimately contain words such as “Automatic”.

## Canonical Arabic
- الدار
- الساعة / القطعة
- المجموعة
- المرجع
- العيار
- الحركة
- التعقيدات
- احتياطي الطاقة
- حركة ذاتية التعبئة
- حركة يدوية التعبئة
- الكرونوغراف
- التوربيون
- التوقيت المزدوج وGMT
- التقويم الدائم
- مُكرِّر الدقائق
- كرونوغراف الثواني المنقسمة / راترابانت
- التوقيت العالمي
- كرونوغراف فلاي باك
- مؤشر أطوار القمر
- صناعة الساعات الراقية
- المهارة الحرفية
- إرث صناعة الساعات
- السجل التقني
- توثيق المنشأ

## Signature language
- «ثلاث قطع. ثلاث لغات للوقت.» / “Three Timepieces. Three Expressions of Time.”
- «حين تستحق اللحظة أن تطول.» / “When a Moment Deserves to Last.”
- «قطعٌ تتجاوز الزمن.» / “Timeless timepieces.”
- «من القلائل.» / “One of not many”

## Watchmaking chapter
`/watchmaking/` contains:
- 12 anatomy concepts;
- 9 complications / mechanisms;
- a clear distinction between turbine and tourbillon;
- a guide to reading the technical record;
- direct complication links from relevant timepiece detail sheets;
- the restored owner-supplied image, used once only.

## Automated language gate
`museum/scripts/verify-language.mjs` is part of `npm test` and fails on:
- stale `Functions` terminology;
- `Caliber` display without runtime normalisation;
- obsolete tagline variants;
- stale Dual Time / Rattrapante labels;
- stale 42/43-piece or 7-Maison counts;
- old English navigation/copy layers.

## QA evidence
- Claude audit: 60/60 rendered cases passed after three defects were corrected.
- Claude audit: 23/23 Node/JSDOM/server tests passed.
- Final audit candidate: Railway staging deployment `f5438eb0-6b64-4271-8057-eebe0616a4f5` reached SUCCESS after `npm ci && npm test`.
- 44-record verification bootstrap ran `npm ci && npm test` before server start and reached SUCCESS; optimized deployment `c6dafa99-9e86-4251-86e1-4b80441040c9` then reached SUCCESS on the same content commit.
- Production Watchmaking route passed Railway healthcheck.

## Rule going forward
Do not reintroduce a second public version. Do not restore stale 42/43 or 7-Maison counts. Do not bypass `verify-language.mjs`. New public English and Arabic must follow `content/horology-lexicon.json`.

## 20 September 2026 — Rolex 6100 expansion
- Added Rolex ref. 6100 “Chinese Dragon” as the 44th canonical record.
- Relationship to H.H. Sheikh Ammar is classified as a reported public appearance, not private-ownership proof.
- Technical identity and rarity language are bounded to Christie’s catalogue; Waqt is retained as the public-appearance report.
- A cropped owner-supplied documentary image is used provisionally without the surrounding collage/person; a higher-resolution master remains desirable.
- The Rolex 6100 now leads the homepage three-piece curatorial selection because of its enamel craft and historical significance.
- Production promotion is live-verified on content commit `a24d468b50f46cf48aca12f321dafe0a861cc8d6`.
