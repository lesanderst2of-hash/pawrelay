// Check the exact inline library against the frozen app, on synthetic inputs only.
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { modelSource } from './fig-bundle.mjs'
import { auditOrder } from './audit.mjs'
import { colors, sexes, sizes } from '../../contracts/v1.ts'
import { predict } from '../../ml/export/predict.ts'
import { rank } from '../../web/src/ranking.ts'
import golden from '../../ml/export/golden.json' with { type: 'json' }

const lib=modelSource()
const guide=readFileSync(new URL('../../submission/judge.html',import.meta.url),'utf8')
assert.ok(guide.includes(lib))
const offline=await import('data:text/javascript;base64,'+Buffer.from(lib+'\nexport {predict,rank,pool,bands}').toString('base64'))
let maximum=0
for(const {pet,riskP,modelVersion} of golden){
  const result=offline.predict(pet)
  assert.equal(result.modelVersion,modelVersion)
  assert.ok(Number.isFinite(result.riskP))
  maximum=Math.max(maximum,Math.abs(result.riskP-riskP))
}
assert.ok(maximum<1e-12)
let tested=0
for(const species of ['cat','dog'])for(const size of sizes)for(const sex of sexes){
  for(let ageMonths=0;ageMonths<=360;ageMonths++){
    const common={species,size,sex,ageMonths}
    const expected=predict({...common,primaryColor:'golden'})
    assert.ok(expected.riskP>0 && expected.riskP<1)
    for(const primaryColor of colors){
      const actual=offline.predict({...common,primaryColor})
      assert.equal(actual.riskP,expected.riskP)
      assert.equal(actual.outOfSupport,ageMonths>255 || sex==='unknown' || size==='unknown')
      tested++
    }
  }
}
assert.equal(tested,86640)
for(const ageMonths of [1,42,255,256,360])for(const views7d of [0,2,9,19,999]){
  const pet={species:'cat',size:'medium',sex:'male',ageMonths,primaryColor:'golden'}
  const projects=[...offline.pool,{id:'fig',name:'Fig',status:'open',pet,views7d,targetNetSen:7000,remainingNetSen:7000}]
  for(const guard of [true,false]){
    const opts={day:'2026-12-17',guard}
    assert.deepEqual(offline.rank(projects,offline.predict,opts),rank(projects,predict,opts))
  }
}
for(const a of [[],['a','a'],Array(1),[''],[null],'a',Array(101).fill('a')]){
  assert.throws(()=>auditOrder(a,a,'a'),RangeError)
}
assert.throws(()=>auditOrder(['a'],['b'],'a'),RangeError)
assert.throws(()=>auditOrder(['a'],['a'],'b'),RangeError)
const ids=['a','b','__proto__','x','constructor']
function* permutations(a){
  if(!a.length)yield []
  for(const v of a)for(const rest of permutations(a.filter(x=>x!==v)))yield [v,...rest]
}
let comparisons=0
for(const order of permutations(ids))for(const id of ids){
  const before=ids.indexOf(id),after=order.indexOf(id)
  assert.deepEqual(auditOrder(ids,order,id),{
    before:before+1,after:after+1,
    passed:ids.slice(0,before).filter(x=>order.slice(after+1).includes(x)),
    passedBy:order.slice(0,after).filter(x=>ids.slice(before+1).includes(x)),
  })
  comparisons++
}
console.log('PASS offline model',tested,'input combinations,',golden.length,'Python references, max error',maximum,
  '50 ranking checks,',comparisons,'position comparisons and 9 invalid arguments')
