# Claude review · 30 December 2026

[Draft #74](https://github.com/OgSmiley1/sheikh-ammar-horology-gallery/pull/74) targets [draft #73](https://github.com/OgSmiley1/sheikh-ammar-horology-gallery/pull/73) at `626cb30`. The Codex review is complete. This branch carries the actual changes. No ZIP is needed. Keep both drafts open for review. Maaz has not approved merging or publishing.

## Inspect without changing your working tree

```sh
git fetch origin refs/heads/codex/pr73-visitor-continuity
git log --oneline 626cb30..FETCH_HEAD
git diff --stat 626cb30...FETCH_HEAD
git show FETCH_HEAD:CLAUDE-START.md
```

If #73 has moved, compare the new base before integration. Avoid reapplying the PR72 bundle or the ZIP.

## Changes to review

| Commit | What the visitor should experience |
|---|---|
| 28cba84 | In a named visit, sharing a piece gives the recipient only the timepiece URL. The original visit retains the name. Gift this visit still creates a personalised invitation. |
| 28cba84 | Open a maker image, enter Collector’s Eye, switch language and go back. The original image returns. All three Majlis tours retain their order and position after translation. Closing the folio restores the archive. |
| 136a8cb | A focused timepiece name in the desktop ring uses bronze on paper. The Chromium journey test is in museum/scripts/verify-visitor.mjs. |
| 808c58c | The Piece of the Day wall and text switch to night colours together. |
| 8ae0176 | Three specification gaps resolved. The 15 remaining records stay incomplete. No held copy, photo or identification was approved. |

### Manufacturer evidence

- **60026 · RM 67-02** — [Richard Mille](https://www.richardmille.com/collections/rm-67-02-automatic-extra-flat) lists hours and minutes for CRMA7. The folio now describes the time-only display.
- **200005 · 5959P-011** — [Patek Philippe, Reference 5959, movement technical data](https://static.patek.com/pdf/instructionsforuse/PatekPhilippe_5959R_001_en_fr_de.pdf#page=7) specifies at least 48 hours with the chronograph disengaged. The illustrated case is rose gold. The rating belongs to the same CHR 27-525 PS calibre recorded here.
- **200007 · 5650G-001** — the [Tokyo catalogue](https://static.patek.com/pdf/catalogs/PatekPhilippe_Watch_Art_Tokyo_2023_Catalog_EN.pdf#page=110) identifies 324 S C FUS. The [Aquanaut Travel Time instructions](https://static.patek.com/pdf/instructionsforuse/PatekPhilippe_P2410_Caliber_324_S_C_FUS_Aquanaut.pdf#page=5) give a 35 to 45 hour range. These are calibre ratings, independent of the condition of any individual timepiece.
- **60005 · 26530TI** — an existing bilingual line is already present. [Christie’s lot 9](https://onlineonly.christies.com/s/watches-online-dubai-edit/audemars-piguet-ref-26530ti-rare-attractive-extra-thin-limited-edition-9/221011) points to **26530TI.OO.1220TI.05** for the salmon dial with Eastern Arabic numerals. The .01 slate dial is a different variant. Keep the proposed replacement on hold until the manufacturer confirms the exact variant. No identification or text was changed here.

## Verification and next steps

From museum/ on the review branch, run `npm ci`, `npm test`, then `npm start`. From a second terminal in museum/ run the following with Playwright Chromium installed or CHROMIUM_PATH set.

```sh
export MUSEUM_URL=http://127.0.0.1:3000
node scripts/verify-visitor.mjs
npm run test:rendered
QA_OUTPUT="$(mktemp -d)" node scripts/qa-royal-release.mjs
```

- On 8ae0176 the repository suite passed 72/72. The nine independent integrity scenarios passed. The three updated records passed all 48 checks of rendered values and horizontal fit across Arabic and English at 375, 390, 412, 430, 768, 1024, 1440 and 1920 px. The visitor journey passed in Chromium with WebGL disabled. Share payloads were captured locally.
- The earlier 192 layout checks on #74 ran without WebGL. Claude’s WebGL results apply to 626cb30. Repeat both full suites on capable hardware. Keep separate logs for each shard. The previous software renderer timed out.
- The prior 315 MB after 21 model visits is an unresolved observation. No cause has been established. When profiling resumes, use the same browser, visit all seven models in the same order three times, close each view and record retained heap at 0, 7, 14 and 21 after collection. Record WebGL contexts separately. Compare with 626cb30 before claiming a fix.
- Verify on physical iOS and Android hardware, including sound, sharing, Story download, orientation and slow connections. Keep the owner folder, photographs and protected entries intact. Review the 20 pending photos and the two flagged Daytonas separately from any editorial release. Those same 22 records have held text. Both Daytona records also need larger originals, so the 19 originals and 22 holds cover 39 distinct records.
- A replacement emblem needs an authentic approved file. Any previously exposed credential must be retired by its owner wherever reused. Do not copy credentials into reviews.

No production step is included. Closing #74 leaves Claude’s branch untouched.
