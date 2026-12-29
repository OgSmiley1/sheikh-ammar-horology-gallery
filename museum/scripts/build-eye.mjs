// «عين المقتني» — the collector's eye (owner's Majlis-59 copy, 29 Dec 2026): one line per piece telling the guest where to look.
// node scripts/build-eye.mjs  reads source-media/majlis-59.json and writes eyeAr/eyeEn into dist/watches.json for DRAFT lines only.
// HOLD means no public use: a HOLD piece never carries the fields (the gate checks it). IDs and references must match the ledger.
import { readFileSync, writeFileSync } from 'node:fs';
const src = JSON.parse(readFileSync(new URL('../source-media/majlis-59.json', import.meta.url)));
const file = new URL('../dist/watches.json', import.meta.url), j = JSON.parse(readFileSync(file));
import {verify} from './eye-policy.mjs';
verify(src,j,false);
const by = new Map(j.watches.map(w => [w.id, w]));
let on = 0, held = 0;
for (const x of src.pieces) {
  const w = by.get(x.id); if (!w) throw new Error(`majlis-59: no ledger record ${x.id}`);
  if ((w.referenceNumber || '') !== x.ref) throw new Error(`majlis-59: ${x.id} is ${w.referenceNumber} in the ledger, ${x.ref} in the copy`);
  delete w.eyeView;
  if (x.status === 'DRAFT') { w.eyeAr = x.ar; w.eyeEn = x.en; on++;
    if (x.view) { if (!(w.studio?.views || []).some(v => v.key === x.view)) throw new Error(`majlis-59: ${x.id} points at a view «${x.view}» its folio does not have`); w.eyeView = x.view; }
  } else { delete w.eyeAr; delete w.eyeEn; held++; }
}
verify(src,j);
writeFileSync(file, JSON.stringify(j, null, 2) + '\n');
console.log(`watches.json: «عين المقتني» on ${on} folios; ${held} held back (HOLD)`);
