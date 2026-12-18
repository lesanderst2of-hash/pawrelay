import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {capacity} from './headroom.mjs'
import {fingerprint} from './storage-source.mjs'

const json=JSON.parse(readFileSync(new URL('storage.json',import.meta.url)))
assert.deepEqual(Object.keys(json).sort(),['checkpoints','digest','runtime','scope'])
assert.equal(json.scope,'synthetic-ledger-only')
assert.equal(json.digest,fingerprint(),'Rerun storage.mjs and review the measurement')
assert.equal(json.checkpoints.length,3)
const rows=json.checkpoints
let growth=0
for(const [i,row] of rows.entries()){
  const n=i+1
  assert.deepEqual(Object.keys(row).sort(),['backupBytes','dbBytes','relays','restoredAndReversed','rooms','sessions','shmBytes','staleRelays','walSampleMax'])
  assert.ok(Object.values(row).every(v=>Number.isSafeInteger(v)&&v>0))
  assert.deepEqual([row.sessions,row.rooms,row.relays,row.restoredAndReversed,row.staleRelays],[1000*n,970*n,30*n,30*n,30*n-1])
  assert.equal(row.backupBytes,row.dbBytes)
  const added=row.dbBytes-(rows[i-1]?.dbBytes??0)
  assert.ok(added>0)
  growth=Math.max(added,growth)
}
const last=rows.at(-1)
const plan={disk:2**30,reserve:0,db:last.dbBytes,backup:last.backupBytes,
  wal:last.walSampleMax+last.shmBytes,copies:7,growth}
const cost=capacity(plan)
assert.equal(cost.spare,plan.disk-plan.db-plan.wal-8*plan.backup)
assert.ok(cost.spare<0)
for(const k of Object.keys(plan)){
  for(const bad of [null,'1',true,-1,0.5,NaN,Infinity,1e12+1]){
    assert.throws(()=>capacity({...plan,[k]:bad}),RangeError)
  }
}
assert.throws(()=>capacity({...plan,copies:31}),RangeError)
assert.throws(()=>capacity({...plan,disk:0}),RangeError)
assert.equal(capacity({...plan,disk:cost.peak,growth:0}).months,null)
for(let copies=0;copies<=30;copies++)for(const months of [0,1,2,5,12]){
  const future=(plan.db+growth*months)*(copies+2)+plan.wal
  for(const delta of [-1,0,1]){
    const sample=capacity({...plan,copies,disk:future+1024+delta,reserve:1024})
    assert.equal(sample.months,Math.max(0,months-(delta<0?1:0)))
  }
}
const guide=readFileSync(new URL('README.md',import.meta.url),'utf8')
const mib=x=>(x/2**20).toFixed(2)
for(const value of [...rows.map(row=>row.dbBytes),cost.peak,-cost.spare]){
  assert.ok(guide.includes(mib(value)+' MiB'),'Missing storage figure '+mib(value))
}
console.log('PASS measured backup control, 465 capacity boundaries, peak scenario',mib(cost.peak),'MiB')
const writeup=readFileSync(new URL('../../submission/writeup.md',import.meta.url),'utf8')
assert.ok(writeup.includes(mib(last.dbBytes)+' MiB')&&writeup.includes('all '+last.restoredAndReversed+' referrals'))
