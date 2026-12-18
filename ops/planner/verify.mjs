import assert from 'node:assert/strict'
import './team-check.mjs'
import './pilot-check.mjs'
import {plan} from './split.mjs'
import {oracle} from './oracle.mjs'
import {net,fee,fill} from '../../contracts/money.ts'
import {Ledger,token} from '../../api/store.ts'

let checked=0, big=0
function verify(gap,cap){
  const {gifts,totalGross,totalFee}=plan(gap,cap)
  for(const g of gifts)assert.ok(g<=cap && net(g)>0)
  assert.ok(gifts.slice(0,-1).every(g=>g===500 || g===1000))
  if(gap)assert.equal(fill(net(gifts.at(-1))),gifts.at(-1))
  assert.equal(gifts.reduce((s,g)=>s+net(g),0),gap)
  assert.equal(gifts.reduce((s,g)=>s+fee(g),0),totalFee)
  assert.equal(totalGross,totalFee+gap)
  if(gap<=4000){
    const expected=oracle(gap,cap)
    assert.equal(gifts.length,expected.count)
    assert.equal(totalGross,expected.totalGross)
    assert.equal(gap?Math.min(...gifts):0,expected.smallest)
    checked++
  }else big++
}
for(let gap=0;gap<=4000;gap++)
  for(const cap of [500,501,750,999,1000,1001,1040,1041,1100,1500,2000,20000]) verify(gap,cap)
for(const cap of [500,999,1000,1041,1500,20000])
  for(const gap of [4001,99999,999999,1000000]) verify(gap,cap)
for(const args of [[1,499],[1000001,999],[NaN,1000],[-1,1000],[1000,500.01],[1000,20001],[1.5,600]])
  assert.throws(()=>plan(...args),RangeError)
assert.deepEqual(plan(1780,1000),{gifts:[1000,500,644],totalGross:2144,totalFee:364})
assert.deepEqual(plan(1780,1041),{gifts:[1000,1041],totalGross:2041,totalFee:261})
console.log('PASS',checked,'plans vs independent enumeration,',big,'large cases and 7 invalid inputs')

// Settle distinct simulated sessions with one real in-memory ledger, then reverse the last gift.
for(const cap of [500,999,1000,1041,1500,2000]){
  const db=new Ledger(':memory:')
  try{
    const owner=token()
    const call=(visitor,path,body)=>db.handle({visitor,path,method:body?'POST':'GET',
      body:body||{},key:token(),origin:'http://127.0.0.1',preview:false})
    const {projects}=call(owner,'/demos',{})
    for(const project of projects){
      const {shareCode}=call(owner,'/projects/'+project.id+'/relays',{})
      const {gifts}=plan(project.availableNetSen,cap)
      let last
      for(const [i,grossSen] of gifts.entries()){
        const friend=token()
        const {project:p}=call(friend,'/relays/'+shareCode)
        assert.ok(i===gifts.length-1 ? grossSen===p.fillGrossSen : [500,1000].includes(grossSen))
        call(friend,'/events',{type:'relay_open',shareCode,projectId:p.id,eventId:token()})
        const {order}=call(friend,'/orders',{projectId:p.id,grossSen,shareCode,revision:p.revision})
        last=call(friend,'/orders/'+order.id+'/simulate',{outcome:'paid'})
        assert.equal(last.order.netSen,net(grossSen))
        assert.equal(last.project.reservedNetSen,0)
      }
      assert.equal(last.project.netSen,project.targetNetSen)
      assert.equal(last.project.status,'funded')
      call(owner,'/orders/'+last.order.id+'/refund',{})
      const again=call(token(),'/relays/'+shareCode).project
      assert.equal(again.availableNetSen,last.order.netSen)
      assert.deepEqual(plan(again.availableNetSen,cap).gifts,[gifts.at(-1)])
    }
  }finally{db.db.close()}
}
console.log('PASS 48 synthetic ledger replays, exact completion, last gift reversed and same link reopened')

// Ensure the unbundled release works without a compiler or dependencies.
const {readFileSync}=await import('node:fs')
const read=name=>readFileSync(new URL('../../submission/'+name,import.meta.url),'utf8')
const guide=read('judge.html')
const money=n=>'RM'+(n/100).toFixed(2)
for(const limit of [1000,1041]){
  const {gifts,totalGross,totalFee}=plan(1780,limit)
  assert.ok(guide.includes(gifts.map(money).join(' + ')+'<br>'+money(totalGross)+' total · '+money(totalFee)+' in fees'))
}
const diff=money(plan(1780,1000).totalFee-plan(1780,1041).totalFee)
for(const file of ['judge.html','gallery.md','writeup.md'])assert.ok(read(file).includes(diff+' less'))
const {startPlanner}=await import('./host.mjs')
const {origin,close}=await startPlanner()
try{
  for(const [path,pattern] of [
    ['/planner/',/Plan a food relay/],['/planner/app.mjs',/stillCurrent/],
    ['/web/src/api.ts',/export const api/],['/ml/export/model.json',/rankEnabled/],
    ['/api/v1/health',/PawRelay/],['/p/milo',/html/i],
  ]){
    const res=await fetch(origin+path)
    assert.equal(res.status,200)
    assert.match(await res.text(),pattern)
  }
  assert.equal((await fetch(origin+'/planner/',{headers:{origin:'https://example.invalid'}})).status,403)
  assert.equal((await fetch(origin+'/planner/',{method:'POST'})).status,405)
  const result=await fetch(origin+'/api/v1/demos',{method:'POST',
    headers:{'Content-Type':'application/json','Idempotency-Key':token(),'Cookie':'pr_visitor='+token()},body:'{}'})
  assert.equal(result.status,200)
  assert.match(result.headers.get('set-cookie'),/^plan_pr_visitor=/)
  assert.equal((await result.json()).projects.find(p=>p.id==='milo').availableNetSen,1780)
}finally{await close()}
console.log('PASS guide totals, loopback host, code and data, origin policy, cookie isolation')
