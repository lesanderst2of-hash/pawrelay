import {frontier} from './frontier.mjs'
import {team,customBound} from '../planner/split.mjs'
import {fill,net} from '../../contracts/money.ts'
import {Ledger,token} from '../../api/store.ts'
import assert from 'node:assert/strict'

// Independent exhaustive checkout, including a skip or partial gift in either position.
const caps=[500,750,1000,1041,1200,1500,1800,2000]
function maximum(gap,a,b){
  let best=0
  for(const x of [0,500,1000,fill(gap)]){
    const paid=x?net(x):0
    if(x>a||paid>gap)continue
    for(const y of [0,500,1000,fill(gap-paid)]){
      const total=paid+(y?net(y):0)
      if(y<=b&&total<=gap)best=Math.max(best,total)
    }
  }
  return best
}
for(let g=1;g<=net(2000);g++)assert.equal(net(fill(g)),g)
for(const args of [[0,500,500],[2,499,500],[2,500,2001],[500,NaN,900],[500,501,600.5],[3001,500,500]])
  assert.throws(()=>frontier(...args),RangeError)
let eligible=0,openCount=0,flexCount=0,fixedCount=0,full=0
const gains=[]
for(let gap=500;gap<=3000;gap++)for(const a of caps)for(const b of caps){
  const {fixed,flex,open}=frontier(gap,a,b)
  full++
  assert.equal(fixed,maximum(gap,a,b))
  assert.equal(flex,Math.max(fixed,maximum(gap,b,a)))
  assert.equal(open,Math.min(gap,net(a)+net(b)))
  assert.ok(flex<=open)
  assert.equal(!!team(gap,a,b),flex===gap)
  if(flex<gap){
    const result=customBound(gap,a,b)
    assert.equal(result.shortfall,gap-open)
    if(!result.shortfall){
      assert.ok(result.a<=a&&result.b<=b)
      assert.equal(net(result.a)+net(result.b),gap)
    }
  }
  if(fill(gap)<=Math.max(a,b))continue
  eligible++
  fixedCount+=Number(fixed===gap)
  flexCount+=Number(flex===gap)
  openCount+=Number(open===gap)
  if(flex>fixed)gains.push(flex-fixed)
}
gains.sort((a,b)=>a-b)
export const grid={full,eligible,fixedCount,flexCount,openCount,medianGain:gains[Math.floor(gains.length/2)]}
assert.deepEqual([full,eligible,fixedCount,flexCount,openCount,gains.length],[160064,105421,32645,42970,50237,10325])
// Replay two independent rooms at identical limits. A's second turn spends 41 sen more.
function settle(gifts){
  const db=new Ledger(':memory:')
  try{
    const client=()=>{const visitor=token()
      return (path,body)=>db.handle({visitor,path,method:body?'POST':'GET',key:token(),body:body??{},origin:'http://127.0.0.1',preview:false})}
    const org=client(),friends={a:client(),b:client()}
    org('/demos',{})
    const {shareCode}=org('/projects/milo/relays',{})
    let last
    for(const [who,grossSen] of gifts){
      assert.ok(grossSen<=(who==='a'?1041:1000))
      const act=friends[who],{revision,fillGrossSen}=act('/relays/'+shareCode).project
      assert.ok([500,1000,fillGrossSen].includes(grossSen))
      act('/events',{projectId:'milo',type:'relay_open',eventId:token(),shareCode})
      const {order}=act('/orders',{revision,projectId:'milo',shareCode,grossSen})
      last=order.id
      act('/orders/'+last+'/simulate',{outcome:'paid'})
    }
    const {grossSen,feeSen,netSen}=org('/metrics')
    assert.equal(grossSen-feeSen,netSen)
    for(let i=0;i<2;i++)org('/orders/'+last+'/refund',{})
    const restored=org('/metrics').netSen
    return [grossSen,feeSen,netSen,restored]
  }finally{db.db.close()}
}
const fixed=settle([['a',1000],['b',1000]])
const flex=settle([['b',1000],['a',1041]])
assert.deepEqual(fixed,[2000,260,1740,870])
assert.deepEqual(flex,[2041,261,1780,870])
assert.deepEqual(frontier(1780,1041,1000),{fixed:fixed[2],flex:flex[2],open:1780})
console.log('Same caps, two sessions per arm, repeated reversal',fixed,flex,grid)
