import { fill, net } from '../../contracts/money.ts'

// Use only choices available at checkout. Each fixed button must leave a positive final gap.
export function plan(gap, cap) {
  if (!Number.isSafeInteger(gap) || gap < 0 || gap > 1_000_000 ||
      !Number.isSafeInteger(cap) || cap < 500 || cap > 20_000)
    throw new RangeError('Expected a net gap of 0–1,000,000 and a limit of 500–20,000 sen.')
  if (!gap) return { gifts: [], totalGross: 0, totalFee: 0 }
  const small = net(500), large = net(1000)
  const unit = cap >= 1000 ? large : small
  // Fewer fixed gifts cannot leave a finish within cap. With this count, taking
  // all largest fixed gifts always leaves 1..net(cap), since net(cap) >= unit.
  const count = Math.max(0, Math.ceil((gap - net(cap)) / unit))
  let best
  for (let tens = cap >= 1000 ? count : 0; tens >= 0; tens--) {
    const fives = count - tens
    const remaining = gap - tens * large - fives * small
    if (remaining > net(cap)) break
    const finish = fill(remaining)
    const gross = tens * 1000 + fives * 500 + finish
    const smallest = Math.min(finish, fives ? 500 : tens ? 1000 : Infinity)
    if (!best || gross < best.gross || (gross === best.gross && smallest > best.smallest))
      best = { tens, fives, finish, gross, smallest }
  }
  return {
    gifts: [...Array(best.tens).fill(1000), ...Array(best.fives).fill(500), best.finish],
    totalGross: best.gross, totalFee: best.gross - gap,
  }
}

// One payment per willing participant. Checkout offers two fixed amounts and
// the exact remaining amount. Never suggest an amount above either limit.
export function team(gap,a,b){
  if(!Number.isSafeInteger(gap)||gap<0||gap>1_000_000||
    [a,b].some(x=>!Number.isSafeInteger(x)||x<500||x>20000))
    throw RangeError('Check the gap and both budgets')
  if(!gap)return {a:0,b:0,first:null}
  const finish=fill(gap)
  if(finish<=a)return {a:finish,b:0,first:'A'}
  if(finish<=b)return {a:0,b:finish,first:'B'}
  const options=[]
  for(const first of ['A','B']){
    for(const gift of [1000,500]){
      if(net(gift)>=gap)continue
      const tail=fill(gap-net(gift))
      const offer=first==='A'?{a:gift,b:tail,first}:{a:tail,b:gift,first}
      if(offer.a<=a&&offer.b<=b)options.push(offer)
    }
  }
  return options.sort((x,y)=>x.a+x.b-y.a-y.b||Math.abs(x.a-x.b)-Math.abs(y.a-y.b))[0]??null
}

// Only for explaining a failed two-turn plan. No custom checkout is offered.
// With two positive net gifts the feasible first net is an integer interval.
export function customBound(gap,a,b){
  if(team(gap,a,b))throw new RangeError('An existing button plan already works')
  const shortfall=gap-net(a)-net(b)
  if(shortfall>0)return {shortfall}
  const x=Math.min(net(a),Math.max(gap-net(b),Math.floor(gap/2)))
  return {shortfall:0,a:fill(x),b:fill(gap-x)}
}
