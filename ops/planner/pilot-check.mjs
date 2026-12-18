import {paired} from './paired.mjs'
import {blank,digest,evaluate} from './pilot.mjs'
import assert from 'node:assert/strict'
for(const bad of [[],Array(2),[1,null],[1.1],[NaN],Array(17).fill(0),[1e7+1]])assert.throws(()=>paired(bad))
assert.deepEqual(paired([1,-1,0]),{pairs:3,total:0,mean:0,p:1,assignments:8})
assert.equal(paired(Array(16).fill(1)).p,2/65536)
const data=blank(6,1500)
const key=digest(data.plan)
const invalid=value=>assert.throws(()=>evaluate(value,key))
invalid(data)
for(const [i,row] of data.rows.entries()){
  const r=data.plan.relaySlots[i]
  row.slots[r]={gross:2041,fees:261,refunds:1041,minutes:2,pending:false,crossover:false}
  row.slots[1-r]={gross:0,fees:0,refunds:0,minutes:0,pending:false,crossover:false}
}
const result=evaluate(data,key)
assert.equal(result.meanDifference,689)
assert.equal(result.zeroGrossControl,6)
assert.equal(result.twoSidedP,2/64)
for(const change of [x=>x.rows.pop(),x=>x.rows.reverse(),x=>x.plan.hourly=0,x=>x.plan.relaySlots[0]^=1,
  x=>x.rows[0].slots[0].pending=true,x=>x.rows[0].slots[0].gross=null,x=>x.rows[0].slots[0].email='',
  x=>x.rows[0].slots[0].refunds=999999]){
  const copy=structuredClone(data);change(copy);invalid(copy)
}
data.rows[1].slots[0].crossover=true
assert.equal(evaluate(data,key).twoSidedP,null)
console.log('PASS anonymous blank slots, zero outcomes, refunds, pairing, interference and missing data controls')
