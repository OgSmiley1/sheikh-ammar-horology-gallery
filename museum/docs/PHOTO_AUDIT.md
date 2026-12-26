# Photo audit — 17 December 2026

Every one of the 46 royal images, ranked by the resolution of the source it is cut from.
A royal image cannot be sharper than its source: upscaling adds pixels, not detail.

## 1. Fixed in this pass

| File | Problem | Fix |
|---|---|---|
| `dist/assets/plates/xhevdet-rexhepi-minute-inerte.webp` | Named by the ledger (`displayImage`) but never built — a 404 | Built from the maker's studio image (`source-media/xhevdet-rexhepi-minute-inerte-studio.jpg`), 800×800 like every other plate. `verify-museum.mjs` now fails the build if any `displayImage` is missing |

## 2. Needs higher-resolution originals from the owner's archive (29 pieces)

These are cut from **800×800 archive split-screen collages**. His Highness's half is only
**400 px wide** in the original. They cannot be made 4K without the original photographs.
Most valuable first (story chapters, reel, featured):

| Piece (slug) | Source file in `dist/watches/` |
|---|---|
| rolex-daytona-6263-quraysh-hawk | rolex-daytona-6263-quraysh-1674202164605_800x.webp |
| patek-philippe-world-time-5230g-011-manama | patek-world-time-manama-1681913828669_800x.webp |
| richard-mille-rm-68-01-tourbillon-cyril-kongo | rm-cyril-kongo-1674216610713_800x.webp |
| audemars-piguet-royal-oak-flying-tourbillon-salmon-26522ce | royal-oak-salmon-dial-tourbillon-1674208549211_800x.webp |
| fp-journe-chronometre-a-resonance-platinum-grey | fp-journe-resonance-1681913779906_800x.webp |
| patek-philippe-perpetual-calendar-5270p-green | patek-perpetual-calendar-green-1681913811529_800x.webp |
| patek-philippe-perpetual-calendar-5271p-blue-sapphire | patek-1674210655318_800x.webp |
| patek-philippe-nautilus-perpetual-calendar-5740 | patek-philippe-nautilus-perpetual-calendar-1681913819958_800x.webp |
| patek-philippe-nautilus-5711-1300a-olive-green | patek-nautilus-green-dial-diamond-1681913804026_800x.webp |
| patek-philippe-calatrava-6007a-gray-blue | patek-calatrava-6007a-1681913797813_800x.webp |
| patek-philippe-calatrava-5326g-001 | patek-calatrava-5326g-1681913791211_800x.webp |
| artisans-de-geneve-la-montoya-platinum-challenge | artisans-de-geneve-la-montoya-1681913755711_800x.webp |
| audemars-piguet-royal-oak-chronograph-ice-blue-26317bc | royal-oak-chronograph-ice-blue-dial-1674203067787_800x.webp |
| audemars-piguet-royal-oak-perpetual-calendar-white-ceramic-26579cb | royal-oak-white-1674201595442_800x.webp |
| audemars-piguet-royal-oak-perpetual-calendar-blue-ceramic-26579cs | 278694984_1021506258792161_7433008742422839721_n-1681913736827_800x.webp |
| audemars-piguet-royal-oak-extra-thin-jumbo-15202 | royal-oak-jumbo-15202bc-1681913914790_800x.webp |
| fp-journe-tourbillon-souverain-red-dial | fp-journe-1681913766335_800x.webp |
| rolex-day-date-18239-coral-red | 326048239_936601320719759_2450602950051524580_n-1674200911447_800x.webp |
| richard-mille-rm-26-02-tourbillon-evil-eye | rm26-02-1674211731885_800x.webp |
| richard-mille-rm-67-02-alexis-pinturault | rm67-02-alexis-pinturault-1681913841692_800x.webp |
| rolex-daytona-paul-newman-6239 | rolex-daytona-6239-paul-newman-1681913854878_800x.webp |
| rolex-daytona-paul-newman-6264-green-strap | rolex-daytona-6264-1681913860634_800x.webp |
| rolex-daytona-6241-john-player-special | rolex-daytona-john-player-special-1681913884253_800x.webp |
| rolex-daytona-6265-black-dial | rolex-daytona-6265-1681913867168_800x.webp |
| rolex-cosmograph-daytona-abu-dhabi-aet-remould | rolex-daytona-aet-remould-1681913876180_800x.webp |
| rolex-cosmograph-daytona-116509-white-gold | rolex-daytona-white-gold-1681913899487_800x.webp |
| rolex-gmt-master-ii-pepsi-126710blro | rolex-pepsi-1674209935187_800x.webp |
| rolex-gmt-master-ii-pepsi-meteorite-126719 | rolex-pepsi-meteorite-1681913907088_800x.webp |
| h-moser-endeavour-tourbillon-vantablack-1804-0212 | h-moser-1674217667237_800x.webp |

## 3. Adequate but not 4K (10 pieces): single photographs, 1080–1440 px

rolex-6100-chinese-dragon-cloisonne (1262×835 — the weakest of these; a better original is wanted),
rolex-daytona-diw-motley-carbon (800×815 — also wanted), fp-journe-chronographe-monopoussoir-rattrapante-titanium,
xhevdet-rexhepi-minute-inerte, patek-philippe-grand-complications-minute-repeater,
patek-philippe-grand-complications-110th-second-monopusher-chronograph,
**patek-philippe-calatrava (5278 "Horse")** — the watch half still comes from a spotter post; a clean maker image is still owed,
artisans-de-geneve-andrea-pirlo-rolex-submariner, fp-journe-tourbillon-souverain (1440×1440), lederer-cic-39-inverto-titanium (1125×2000).

## 4. Portrait pairings (7) — official portrait beside the maker's image, labelled as such

rm-65-01, rm-35-03, fp-journe-ffc, fp-journe-linesport, ap-rd2, patek-aquanaut, patek-3939hp.
No photograph of His Highness with these pieces is in the archive. Any such photograph would
upgrade the piece from a pairing to a wrist image.

## 5. Duplicates and identity

- Perceptual hash (256-bit dHash, each half compared separately): **no two royal images share
  a photograph.** Closest pair of His Highness's halves differs by >100 of 256 bits.
- **6264 (green strap) vs 6241 (John Player Special):** two different photographs; whether they
  show the *same watch* remains open (`identityReview` on both). Needs his word or an expert's.
- **Greubel Forsey, Rolex Day-Date "Puzzle", Cartier, Breitling:** none is in the ledger, so there
  is no photograph of them on the site to fix. They remain leads (CLAUDE.md §7), not provenance.

## 6. 26 December 2026 — the owner's set of nine photographs

Each was compared by perceptual hash against every image in the repository, then read by eye.

| # | What it shows | Decision |
|---|---|---|
| 7 | His Highness in a white kandura, a white-dial watch on a green strap | **Held** — the watch is too small to name. Needs the owner's word. |
| 8 | His Highness with a phone, a dark watch | **Held** — too small to name. |
| 9 | The Andrea Pirlo Submariner post | Already in the ledger (same photograph, dHash distance 2). No change. |
| 10 | His Highness at his desk + the **Simon Brette Chronomètre Artisans** maker image pasted on | **Added** (id 190004). "WO" mark cropped out. 410×487 source — low resolution; a better original is wanted. |
| 11 | His Highness + the **Rémy Cools Tourbillon Atelier** maker render | **Added** (id 190005). "WO" mark on the seam cropped out. 447×447 source — low resolution. |
| 12 | A "Time Keeper KW" post, black square-cased watch | **Held** — the banned publisher mark, and this publisher's earlier attribution (RM 27-03) proved wrong. Watch unidentified. |
| 13 | A ten-panel collage of pieces already in the ledger | No upgrade: each panel is ~110 px, smaller than the current images. |
| 14 | The Rolex 6100 dragon | Already in the ledger; 447 px is smaller than the current 1262×835 source. No change. |
| 15 | A formal seated portrait, a watch with two sub-dials (possibly the F.P. Journe Résonance) | **Held** — too small to confirm. Needs the owner's word. |

The Simon Brette edition (zirconium subscription edition of 12, versus the later titanium series)
is inferred from the dial and carries `identityReview` until the owner confirms it.
