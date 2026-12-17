// Replay the actual ledger. The clock and visits below are scripted, never trial evidence.
import assert from 'node:assert/strict'
import {Ledger,token} from '../../api/store.ts'
import {activity,reconcile,thanks} from './activity.mjs'
import {summarize} from './funnel.mjs'
import {breakEven} from '../judging/budget.mjs'
import {calculate} from '../judging/scenario.mjs'
import {pathToFileURL} from 'node:url'

export function replay(){
  const t=Date.UTC(2026,0,1,23,59)
  let now=t
  const db=new Ledger(':memory:',()=>now)
  const owner=token(),a=token(),b=token(),c=token(),other=token()
  const call=(visitor,path,body,preview=false,key=token())=>db.handle({visitor,path,body:body||{},
    method:body?'POST':'GET',preview,origin:'http://127.0.0.1',key})
  const state=()=>activity(db,owner,'milo')
  const snapshots=[]
  function check(expected){
    const s=state(),m=call(owner,'/metrics')
    const fields=['visits','starters','converters','paidOrders','returners','grossSen','feeSen','reversedSen','netSen','lostSen']
    assert.deepEqual(fields.map(k=>s[k]),expected)
    assert.deepEqual([m.visits,m.started,m.donors,m.orders,m.grossSen,m.feeSen,m.reversedSen,m.netSen],
      [...expected.slice(0,4),...expected.slice(5,9)])
    snapshots.push(Object.fromEntries(fields.map(k=>[k,s[k]])))
  }
  try{
    const {demoId}=call(owner,'/demos',{})
    call(other,'/demos',{})
    const link=()=>call(owner,'/projects/milo/relays',{}).shareCode
    const code=link(),second=link()
    const open=(v,shareCode=code,preview=false)=>call(v,'/events',{type:'relay_open',projectId:'milo',shareCode,eventId:token()},preview).accepted
    const order=(v,grossSen,shareCode=code)=>call(v,'/orders',{projectId:'milo',grossSen,shareCode,
      revision:call(v,'/relays/'+shareCode).project.revision}).order.id
    const pay=(v,id,outcome='paid',key=token())=>call(v,'/orders/'+id+'/simulate',{outcome},false,key)
    assert.equal(activity(db,a,'milo'),null)
    assert.equal(open(owner),false)
    assert.equal(open(a,code,true),false)
    assert.equal(activity(db,owner,'milo',true).noted,false)
    check([0,0,0,0,0,0,0,0,0,0])
    assert.equal(open(a),true)
    assert.equal(open(a),false)
    assert.equal(open(a,second),true)
    assert.ok(open(b)&&open(c))
    pay(a,order(a,1000),'failed')
    const first=order(a,1000),key=token()
    pay(a,first,'paid',key);pay(a,first,'paid',key)
    const last=order(b,1041)
    check([3,2,1,1,0,1000,130,0,870,0])
    assert.equal(state().eligible,false)
    pay(b,last)
    assert.equal(activity(db,owner,'milo',true).noted,true)
    assert.equal(activity(db,owner,'milo',true).noted,true)
    assert.equal(call(b,'/relays/'+code).updates.filter(u=>u.text===thanks).length,1)
    check([3,2,2,2,0,2041,261,0,1780,0])
    // Midnight is not 24 hours. Use another link at the exact boundary.
    now=t+60000
    assert.ok(open(b))
    assert.equal(state().returners,0)
    now=t+86400000-1
    assert.ok(open(a))
    assert.equal(state().returners,0)
    now++
    assert.ok(open(a,second))
    assert.equal(state().returners,1)
    now+=86400000
    assert.ok(open(a))
    check([3,2,2,2,1,2041,261,0,1780,0])
    for(let i=0;i<2;i++)call(owner,'/orders/'+last+'/refund',{})
    assert.equal(call(b,'/relays/'+code).project.availableNetSen,910)
    check([3,2,1,1,1,2041,261,910,870,131])
    assert.equal(activity(db,other,'milo').visits,0)
    assert.equal(activity(db,owner,'pepper').visits,0)
    assert.throws(()=>reconcile({...state(),netSen:871}))
    // Same session pays twice. An untracked order on a different link cannot get retroactive credit.
    pay(a,order(a,1041))
    check([3,2,1,2,1,3082,392,910,1780,131])
    call(owner,'/demos/'+demoId+'/reset',{})
    assert.equal(state().visits,0)
    assert.equal(state().noted,false)
    const newCode=link()
    const untracked=order(a,500,newCode)
    assert.ok(open(a,newCode))
    pay(a,untracked)
    assert.equal(state().netSen,0)
    assert.equal(state().starters,0)
    return snapshots
  }finally{db.db.close()}
}

if(process.argv[1]&&pathToFileURL(process.argv[1]).href===import.meta.url){
  const frames=replay()
  const row={starts:2,paid:1,returned:false}
  assert.equal(summarize([]).conversionRate,null)
  assert.equal(summarize([row,{...row,paid:0}]).conversionRate,.5)
  for(const bad of [null,{},[null],Array(1),[{...row,paid:3}],[{...row,starts:10001}],
    [{...row,starts:1.1}],[{...row,returned:1}],[{...row,x:0}]])assert.throws(()=>summarize(bad))
  let n=0
  for(const giftSen of [500,1041,2000,20000])for(const hostingSen of [0,2250,100000])
    for(let donors=0;donors<=30;donors++)for(let refunds=0;refunds<=donors;refunds++){
      const sample={giftSen,hostingSen,donors,refunds}
      const m=calculate(sample),fee=100+Math.floor((3*giftSen+50)/100)
      const {minimum,balance,needed}=breakEven(hostingSen,giftSen-fee,fee,donors,donors-refunds)
      let first=null
      for(let k=0;k<=donors;k++)if(calculate({...sample,refunds:donors-k}).balanceSen>=0){first=k;break}
      assert.deepEqual([minimum,balance,needed],[first,m.balanceSen,m.breakEvenGifts])
      n++
    }
  for(const args of [[0,0,0,0,0],[0,1,1,2,3],[0,1,-1,2,2],[null,1,0,0,0],[0,1e9,0,1e9,1e9]])assert.throws(()=>breakEven(...args))
  console.log('PASS',frames.length,'scripted referral snapshots, 24h boundary, deduplication, reset, fee loss, correction and',n,'break-even cases')
}
