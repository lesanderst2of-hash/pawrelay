// Keep the inspection page usable directly from a file URL, even without a JS module server.
import assert from 'node:assert/strict'
import {readFileSync,writeFileSync} from 'node:fs'
import {replay as scriptRelay} from '../planner/replay.mjs'
import {validate as transfer} from '../deploy/transfer-check.mjs'
import {figBundle} from './fig-bundle.mjs'
import {analyze} from './sensitivity.mjs'
import {breakEven} from './budget.mjs'
import {calculate} from './scenario.mjs'
import {scenarios} from '../../contracts/scenarios.ts'
import {benefit} from './benefit.mjs'
import {grid} from './funding.mjs'
import {film} from './film.mjs'
import './counter-check.mjs'
import '../deploy/storage-check.mjs'
import './film-check.mjs'
import {fee} from '../../contracts/money.ts'
const path = rel => new URL('../../'+rel,import.meta.url)
const read = rel => readFileSync(path(rel),'utf8')
const json = rel => JSON.parse(read(rel))
const replay=json('ml/report/final.json').holdout.replay
const keys={blend:'combined',exposure:'exposure',risk:'risk',withoutRotation:'unguarded',withoutModel:'noRisk'}
const counts={slots:replay.slots}
for(const [key,name] of Object.entries(keys)){
  const exact=replay.methods[name].share[0]*replay.slots
  assert.ok(Math.abs(exact-Math.round(exact))<0.00001)
  counts[key]=Math.round(exact)
}
const rows=analyze(counts).map(row=>{
  const m=replay.methods[keys[row.method]]
  return {...row,cat:m.catCoverage[0],dog:m.dogCoverage[0],gap:m.speciesDifference}
})
assert.deepEqual(rows.map(r=>r.count),[124,86,144,134,94])
const defaultCase={donors:30,giftSen:2000,hostingSen:2250,refunds:0}
assert.equal(breakEven(2250,1840,160,30,30).minimum,4)
assert.equal(breakEven(2250,1840,160,0,0).needed,2)
const stressed=calculate({...defaultCase,refunds:3})
assert.deepEqual(stressed,{grossSen:60000,feesSen:4800,refundedGrossSen:6000,shelterSen:49680,operatorSen:2730,balanceSen:46950,breakEvenGifts:0})
for(const c of scenarios()){
  const t=calculate({...defaultCase,donors:c.gifts,giftSen:c.giftSen})
  assert.equal(t.shelterSen,c.netSen)
  assert.equal(t.balanceSen,c.afterHostingSen)
}
for(let g=500;g<=20000;g++){
  const c=calculate({donors:7,giftSen:g,refunds:2,hostingSen:2250})
  assert.equal(c.feesSen,7*fee(g))
  assert.equal(c.balanceSen,c.grossSen-c.feesSen-c.refundedGrossSen-2250)
}
for(const update of [{refunds:31},{donors:0.5},{donors:1001},{giftSen:499},{hostingSen:-1}])
  assert.throws(()=>calculate({...defaultCase,...update}),RangeError)
for(const update of [{slots:0},{risk:-1},{blend:347},{exposure:1.5}])
  assert.throws(()=>analyze({...counts,...update}),RangeError)
const trace=json('submission/demo-trace.json')
assert.equal(trace.milo+trace.a.net,trace.a.total)
assert.equal(trace.a.total+trace.b.net,trace.b.total)
assert.equal(trace.refund,trace.a.total)
assert.equal(trace.b.total,7000)
for(const [,dest] of read('submission/judge.html').matchAll(/(?:href|src)="([^"]+)"/g)){
  if(!dest.startsWith('#')){
    const target=new URL(dest,path('submission/judge.html'))
    assert.ok(target.href.startsWith(path('').href),'Unexpected guide target')
    readFileSync(target)
  }
}
const modelDelta=replay.combinedShareDelta.noRisk
assert.ok(Math.abs(modelDelta[0]-(rows[0].share-rows[4].share))<1e-7)
const bandwidth=transfer(json('ops/deploy/transfer.json'))
for(let i=0;i<2;i++){
  assert.ok(bandwidth[i+2].steps[2]<bandwidth[i].steps[2])
  assert.ok(bandwidth[i+2].total<bandwidth[i].total)
}
const data={benefit,grid,storage:json('ops/deploy/storage.json').checkpoints,frames:scriptRelay(),bandwidth,rows,trace,interval:replay.combinedShareDelta.exposure.slice(1),modelDelta}
const guide='submission/judge.html'
const page=read(guide)
const library=read('ops/judging/scenario.mjs').replace('export function calculate','function calculate')
const budget=read('ops/judging/budget.mjs').replace('export function breakEven','function breakEven')
const counter=read('ops/judging/counter.mjs').replace('export function compare','function compare')
const transcript=film(read('submission/PawRelay.srt'),json('ops/film/lines.json'),read('submission/gallery.md'))
const capacity=read('ops/deploy/headroom.mjs').replace('export function capacity','function capacity')
const bench=['bridge','frontier'].map(name=>{
  const code=read('ops/judging/'+name+'.mjs').replace('export function','function')
  return 'const '+name+'=(()=>{\n'+code+'\nreturn '+name+'})()\n'
}).join('')
const embedded='/* source:start */\n'+bench+budget+'\n'+library+'\nconst compare=(()=>{\n'+counter+'\nreturn compare})()\nconst capacity=(()=>{\n'+capacity+'\nreturn capacity})()\nconst evidence = '+JSON.stringify(data)+'\n/* source:end */'
const pattern=/\/\* source:start \*\/[\s\S]*?\/\* source:end \*\//
assert.match(page,pattern)
const figPattern=/\/\* fig:start \*\/[\s\S]*?\/\* fig:end \*\//
assert.match(page,figPattern)
const transcriptPattern=/<!-- transcript:start -->[\s\S]*?<!-- transcript:end -->/
assert.match(page,transcriptPattern)
const [point,low,high]=benefit.paired.map(x=>(x*100).toFixed(2))
assert.ok(page.includes(point+' percentage points')&&page.includes(low+' to '+high))
assert.ok(page.includes(benefit.slots.toLocaleString('en-US')+' slots from '+benefit.pool.toLocaleString('en-US')))
const built=page.replace(transcriptPattern,()=> '<!-- transcript:start -->'+transcript+'<!-- transcript:end -->').replace(pattern,()=>embedded).replace(figPattern,()=> '/* fig:start */\n'+figBundle()+'\n/* fig:end */')
if(process.argv.includes('--write'))writeFileSync(path(guide),built)
else assert.equal(page===built,true,'Rebuild offline guide with node ops/judging/build.mjs --write')
const writeup=read('submission/writeup.md')
const money=x=>'RM'+(x/100).toFixed(2)
const pp=x=>(100*x).toFixed(1)
for(const item of [
  ...[grid.fixedCount,grid.flexCount,grid.openCount,grid.eligible].map(n=>n.toLocaleString('en-US')),
  '766 versus 548','71.55%',benefit.stress[1].low+'–'+benefit.stress[1].high,(-benefit.stress[3].high)+'–'+(-benefit.stress[3].low),
  ...['Chromium','WebKit'].map((name,i)=>pp(1-bandwidth[i+2].steps[2]/bandwidth[i].steps[2])+'% in '+name),
  '−'+pp(-rows[0].gap[1])+' to +'+pp(rows[0].gap[2]),'RM33.75','RM9.85','RM10.15',
  'Two retained RM20 gifts','at least four must remain',
  money(stressed.shelterSen),money(stressed.balanceSen),money(stressed.operatorSen),
  ...rows.slice(0,4).map(r=>r.count+' ('+pp(r.share)+'%)'),
  'fell to '+rows[4].count, 'added '+(rows[0].count-rows[4].count)+' long waits',
  pp(modelDelta[0])+' percentage points',modelDelta.slice(1).map(pp).join(' to '),
])assert.ok(writeup.includes(item),'Missing reported value '+item)
console.log('Judge guide verified · 19,501 gift amounts, 5 ranking policies, 3 scenarios, refunds and invalid inputs.')
