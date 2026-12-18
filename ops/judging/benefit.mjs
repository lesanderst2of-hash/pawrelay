import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {bridge} from './bridge.mjs'

// Reconstruct aggregate counts only. No record-level predictions or holdout input.
const {development:d}=JSON.parse(readFileSync(new URL('../../ml/report/development.json',import.meta.url)))
const {slots,pool,methods,combinedShareDelta}=d.replay
assert.equal(pool,d.sample.rows)
function count(n,fraction){
  const x=n*fraction,k=Math.round(x)
  assert.ok(Number.isSafeInteger(k)&&k>=0&&k<=n&&Math.abs(x-k)<=n*5.01e-9)
  return k
}
const {cat,dog}=d.diagnostics.species
const cats=count(cat.n,cat.observed),dogs=count(dog.n,dog.observed)
assert.equal(cats+dogs,d.sample.positive)
assert.equal(cat.n+dog.n,pool)
const policies=['noRisk','exposure','combined','risk','unguarded'].map(key=>{
  const m=methods[key],hits=count(slots,m.share[0])
  const c=count(cats,m.catCoverage[0]),g=count(dogs,m.dogCoverage[0])
  assert.equal(c+g,hits)
  assert.equal(count(cats+dogs,m.coverage[0]),hits)
  return {key,hits,c,g}
})
const blend=policies[2].hits
for(const {key,hits} of policies){
  if(key in combinedShareDelta){
    const [delta,lo,hi]=combinedShareDelta[key]
    assert.ok(Math.abs(delta-(blend-hits)/slots)<5.01e-9&&lo<=delta&&delta<=hi)
  }
}
export const benefit={pool,slots,policies,cats,dogs,paired:combinedShareDelta.noRisk}
assert.deepEqual(policies.map(p=>p.hits),[548,566,766,908,818])
assert.deepEqual(policies.map(p=>bridge(p.hits,blend,slots,10000,100).thresholdBps),[7155,7390,10000,11854,10679])
for(const {hits} of policies){
  for(const bps of [0,5000,7154,7155,8000,10000,12000,20000]){
    const r=bridge(hits,blend,slots,bps,100)
    assert.equal(r.deltaSen,Math.round((blend*bps-hits*10000)/100)||0)
    assert.equal(r.otherDeltaSen,(hits-blend)*100)
    assert.equal(bps>=r.thresholdBps,blend*bps>=hits*10000)
  }
}
assert.equal(bridge(1,0,1,10000,1).thresholdBps,null)
assert.equal(bridge(0,0,1,10000,1).thresholdBps,0)
for(const b of [0,1])assert.equal(bridge(b,1,1,5000,1).deltaSen,b?-1:1)
for(const args of [[0,1,0,1,1],[2,1,1,1,1],[0,2,1,1,1],[0,0,1,-1,1],[0,0,1,20001,1],[0,0,1,1,0],[0,0,1.5,1,1]])
  assert.throws(()=>bridge(...args),RangeError)

// Scenario ranges describe repeated synthetic traffic on the SAME development labels.
const scenarios=JSON.parse(readFileSync(new URL('../reproduce/reach.json',import.meta.url)))
assert.deepEqual(scenarios.fields,['longWait','lowViews','both'])
assert.equal(scenarios.slots,slots)
assert.equal(scenarios.pool,pool)
assert.deepEqual(scenarios.runs.map(r=>r.seed),Array.from({length:20},(_,i)=>42+i))
const keys=['combined','risk','riskGuard','exposure','noRisk','unguarded']
for(const {key,hits} of policies)assert.equal(scenarios.runs[0].measures[key][0],hits)
for(const {maxViews,lowPool,longLowPool,measures} of scenarios.runs){
  assert.equal(maxViews,4)
  assert.ok(lowPool>=slots&&lowPool<=pool&&longLowPool<=lowPool)
  assert.deepEqual(Object.keys(measures).sort(),[...keys].sort())
  for(const [total,low,both] of Object.values(measures)){
    assert.ok([total,low,both].every(n=>Number.isInteger(n)&&n>=0&&n<=slots))
    assert.ok(both<=Math.min(total,low,longLowPool)&&total+low-both<=slots)
  }
}
benefit.stress=keys.map(key=>{
  const runs=scenarios.runs
  const mean=[0,1,2].map(i=>runs.reduce((s,r)=>s+r.measures[key][i],0)/runs.length)
  const differences=runs.map(r=>r.measures.combined[2]-r.measures[key][2])
  return {key,mean,low:Math.min(...differences),high:Math.max(...differences)}
})
assert.deepEqual(benefit.stress.map(r=>r.mean[2]),[483.5,257.7,299.25,529.45,463.75,473.75])
console.log('PASS 20 development allocation scenarios, 6 policies, exposure counts and sensitivity checks')
