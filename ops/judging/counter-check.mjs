import assert from 'node:assert/strict'
import {compare} from './counter.mjs'
import {fee,net} from '../../contracts/money.ts'

const standard={base:30,extra:4,split:10,refunds:0,gross:2000,fee:fee(2000),splitFee:2*fee(1000),
  fixed:Math.round((7+10*0.05)*450),minutes:80,hourly:1500}
assert.deepEqual(compare(standard),{baseline:55200,shelter:61560,labor:2000,expense:5375,delta:985,required:4})
for(const [extra,refunds,delta,required] of [[0,0,-6375,4],[3,0,-855,4],[4,1,-1015,5],[5,1,825,5]]){
  const result=compare({...standard,extra,refunds})
  assert.deepEqual([result.delta,result.required],[delta,required])
}
for(const key of Object.keys(standard)){
  for(const value of [-1,1.5,NaN,'4',undefined,1000001]){
    assert.throws(()=>compare({...standard,[key]:value}),RangeError)
  }
}
for(const patch of [{refunds:5},{split:31},{splitFee:159},{splitFee:2000},{gross:0}])
  assert.throws(()=>compare({...standard,...patch}),RangeError)

// Independent cash-flow ledger and linear search, rather than the closed-form threshold.
let checks=0
for(const split of [0,1,10,30])for(const fixed of [0,2250,3375,5625])
for(const minutes of [0,1,80,120])for(const hourly of [0,29,30,1500])
for(let extra=0;extra<=10;extra++)for(let refunds=0;refunds<=extra;refunds++){
  const actual=compare({...standard,split,fixed,minutes,hourly,extra,refunds})
  const labor=Math.round(minutes*hourly/60)
  const baseline=30*net(2000)
  const keep=(30-split)*net(2000)+2*split*net(1000)
  const result=n=>keep+n*net(2000)-refunds*2000-fixed-labor-baseline
  let required=refunds
  while(result(required)<0)required++
  assert.deepEqual(actual,{baseline,shelter:keep+(extra-refunds)*net(2000),
    labor,expense:fixed+labor+refunds*fee(2000),delta:result(extra),required})
  checks++
}
console.log('PASS',checks,'incremental cost and refund comparisons against cash ledger')
