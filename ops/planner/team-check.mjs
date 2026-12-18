import {readFileSync} from 'node:fs'
import {team} from './split.mjs'
import assert from 'node:assert/strict'
import {Ledger,token} from '../../api/store.ts'
import {net} from '../../contracts/money.ts'

// Independent enumeration of every permissible final gross, including fee ties.
const tail=new Map()
for(let g=1;g<=20000;g++)if(net(g)>0&&!tail.has(net(g)))tail.set(net(g),g)
const fixed=(gap,x,y)=>[500,1000].filter(v=>v<=x&&tail.get(gap-net(v))<=y)
  .map(v=>v+tail.get(gap-net(v)))
const limits=[500,750,1000,1041,1200,1500,1800,2000]
let tested=0,eligible=0,forward=0,reverse=0,either=0
for(let gap=500;gap<=3000;gap++)for(const a of limits)for(const b of limits){
  const choice=team(gap,a,b)
  tested++
  if(tail.get(gap)<=Math.max(a,b)){
    assert.ok(choice&&choice.a+choice.b===tail.get(gap)&&!Math.min(choice.a,choice.b))
  }else{
    eligible++
    const left=fixed(gap,a,b),right=fixed(gap,b,a)
    if(left.length)forward++
    if(right.length)reverse++
    assert.equal(!!choice,!!(left.length+right.length))
    if(!choice)continue
    either++
    assert.equal(choice.a+choice.b,Math.min(...left,...right))
    const [first,last]=choice.first==='A'?[choice.a,choice.b]:[choice.b,choice.a]
    assert.ok([500,1000].includes(first))
    assert.equal(last,tail.get(gap-net(first)))
  }
  assert.ok(choice.a<=a&&choice.b<=b)
  assert.equal((choice.a?net(choice.a):0)+(choice.b?net(choice.b):0),gap)
}
assert.equal(forward,reverse)
assert.ok(either>forward&&either<eligible)
assert.deepEqual(team(1780,1041,1000),{a:1041,b:1000,first:'B'})
assert.equal(team(1780,1000,1000),null)
assert.equal(team(0,500,500).first,null)
for(const x of [-1,NaN,Infinity,499,20001,'1000',1000.5])assert.throws(()=>team(1780,1000,x),RangeError)

// Execute the reversed order on the real synthetic checkout and reopen on refund.
const db=new Ledger(':memory:')
try{
  const act=who=>(path,body)=>db.handle({visitor:who,path,method:body?'POST':'GET',
    key:token(),body:body??{},origin:'http://127.0.0.1',preview:false})
  const org=act(token()), a=act(token()), b=act(token())
  org('/demos',{})
  const {shareCode}=org('/projects/milo/relays',{})
  const gap=b('/relays/'+shareCode).project.availableNetSen
  const plan=team(gap,1041,1000)
  function pay(client,grossSen){
    const {revision}=client('/relays/'+shareCode).project
    client('/events',{projectId:'milo',type:'relay_open',eventId:token(),shareCode})
    const {order}=client('/orders',{revision,projectId:'milo',shareCode,grossSen})
    client('/orders/'+order.id+'/simulate',{outcome:'paid'})
    return order.id
  }
  pay(b,plan.b)
  assert.equal(a('/relays/'+shareCode).project.fillGrossSen,plan.a)
  const second=pay(a,plan.a)
  assert.equal(org('/metrics').netSen,gap)
  for(let i=0;i<2;i++)org('/orders/'+second+'/refund',{})
  assert.equal(org('/metrics').netSen,870)
  assert.equal(team(b('/relays/'+shareCode).project.availableNetSen,1041,1000).a,1041)
}finally{db.db.close()}
console.log({tested,eligible,forward,reverse,either,additional:either-forward})

for(const file of ['submission/writeup.md','submission/judge.html','ops/planner/pilot.md']){
  const doc=readFileSync(new URL('../../'+file,import.meta.url),'utf8')
  for(const value of [eligible,forward,either])assert.ok(doc.includes(value.toLocaleString('en-US')))
}
