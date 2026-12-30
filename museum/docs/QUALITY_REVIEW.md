# Quality review — 29 December 2026

The owner's gate: 9.9 / 10 in **every** category on its own, scored only on evidence, with failed tests shown.
Three passes: a luxury horology collector, a royal museum creative director, a senior frontend and accessibility auditor.
Scores are the reviewer's judgement on the evidence listed; none is a measurement in itself.

> **30 Dec 2026:** the 19 photographs at 800 px named below are now 1080 px, and ten more carry his half from 1080 px files. The scores were not revised.

## Scores

| Category | Owner's start | Now | 9.9? | Evidence | What stands between it and 9.9 |
|---|---|---|---|---|---|
| Design and luxury | 8.5 | 9.0 | No | «عين المقتني» set apart by a gold hairline in Amiri; the Majlis invitation opens the collection; the folio turns like a page; clipped pill row fixed (before/after screenshots) | Owner's eye on a real phone and a real laptop |
| Emirati identity | 8.0 | 8.5 | No | «مجلس الوقت» and «حيّاكم» frame the collection; the Hawk of Quraysh, Manama on the 5230G, the Eastern Arabic numerals of the 26530TI are named where they are true | The authentic Ajman emblem (§7) — never generated |
| Image quality | 6.5 | 7.0 | No | Every slot measured: cards and folios fetch the right file for the screen; crown pieces now 800 px variants; collection still AVIF (PSNR 39 dB) | **19 of his 59 photographs exist only at 800 px** (spotter sources); the folio enlarges them ~1.4×. Only originals can fix this; upscaling his face is refused |
| Arabic and English | 7.0 | 8.5 | No | 37 collector lines from Majlis-59, checked against the ledger; singular imperatives set in the plural of respect; house words for parts; an unattributed «quotation» relabelled as the museum's reflection; language gate passes | 22 lines on HOLD; a native Arabic editor's read of all 37 |
| Discovering the watches | 7.5 | 8.5 | No | Where-to-look line on 37 folios; one Reset, chips, «اعرضوا المجموعة كاملة»; every complication visible on a laptop | 22 folios still without a collector's line (HOLD) |
| Ease of navigation | 7.0 | 8.5 | No | One door forward per page; keyboard focus never hidden behind a scene; folio prev/next with the page turn; 192 browser checks | Real-device walk by the owner |
| Originality | 8.0 | 8.8 | No | Minute repeater on Ajman time, the hall under the sky of his birth, the collector's eye | — the judgement is the owner's |
| Performance | not measured | 8.5 (lab) | No | Lab, Pixel-class phone, 4× CPU, 1.6 Mbps: LCP 1.08–2.20 s on all six pages (collection 3.19 → 1.54 s), CLS ≤ 0.026 | Field data from real visitors; INP not measured |
| Phone experience | needs testing | 8.0 (emulated) | No | iPhone 13 and Pixel 7 emulation: folio, loupe, repeater slide, horse lesson, hall doors all pass | **No physical iPhone or Android was available** |

No category is honestly at 9.9 yet. Each "No" names what would move it; most of what remains is in the owner's hands (originals, HOLD lines, devices, emblem).

## The three passes

**Collector.** The folio now tells the eye where to go (the moon inside the date ring of the 5270P, the Manama city on the 5230G, the
seconds hand resting two seconds at twelve on the Minute Inerte). Every DRAFT line was checked against the ledger's verified record before
publication; no claim was added. HOLD lines stay private. Weakness: some lines repeat the editorial paragraph above them (26530TI: salmon dial,
tourbillon at six) — a native editor should vary one of the two.

**Creative director.** The collection now opens as a majlis, not a filter bar. The turn between pieces is quiet (160 ms out, 480 ms in, the
photograph lifting from shade over 950 ms) and absent under reduced motion. Weakness: the 800 px photographs read soft beside the 1600 px ones
in the folio; that contrast is the single most visible gap.

**Frontend and accessibility auditor.** Gates 68/68, 192/192 rendered, release QA with no Fail. Keyboard focus is kept in view on the home
page's stacked scenes (WCAG 2.4.11). New text holds the existing contrast tokens. Weakness: performance and touch are lab and emulation, not field.
