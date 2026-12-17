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
