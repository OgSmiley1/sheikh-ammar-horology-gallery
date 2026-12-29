import assert from 'node:assert/strict';
// Fixed edition: review this policy explicitly when adding or releasing pieces.
export function verify(src, ledger, checkOutput=true) {
  const hold=new Set([60012,60014,200001,200002,150001,200003,200004,200005,200006,200007,200008,200009,200010,200011,200012,200013,200014,60047,200016,200017,200018,200019]);
  for (const rows of [src.pieces,ledger.watches]) {
    assert.equal(rows.length,59,'reconcile edition size');
    assert.equal(new Set(rows.map(x=>x.id)).size,59,'duplicate ID');
    assert(rows.every(x=>Number.isSafeInteger(x.id)));
  }
  const by=new Map(ledger.watches.map(w=>[w.id,w]));
  for(const id of hold) assert(by.has(id),'missing protected ID '+id);
  for(const p of src.pieces) {
    const w=by.get(p.id);
    assert(w && w.referenceNumber===p.ref,'bad reference '+p.id);
    assert.equal(p.status,hold.has(p.id)?'HOLD':'DRAFT','review required '+p.id);
    if(hold.has(p.id)) {
      assert(Object.keys(p).every(k=>['n','id','maison','ref','status'].includes(k)),'private content '+p.id);
      if(checkOutput) assert(!('eyeAr' in w || 'eyeEn' in w || 'eyeView' in w),'held fields '+p.id);
    } else {
      assert(w.provenance.some(x=>x.subject==='photograph' && x.status==='owner-confirmed'),'unconfirmed photo '+p.id);
      assert(typeof p.ar==='string' && /[ء-ي]/.test(p.ar) && typeof p.en==='string' && /[a-z]/i.test(p.en),'missing language '+p.id);
      if(checkOutput)assert(w.eyeAr===p.ar&&w.eyeEn===p.en&&(w.eyeView||null)===(p.view||null),'stale copy '+p.id);
      if(p.view)assert((w.studio?.views||[]).some(v=>v.key===p.view),'no such view '+p.id);
    }
  }
}
