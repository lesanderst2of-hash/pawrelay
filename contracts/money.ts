// All calculations are in integer MYR sen. Always quote the smallest exact gross.
export const fee = (gross: number) => 100 + Math.floor((3 * gross + 50) / 100)
export const net = (gross: number) => gross - fee(gross)
export function fill(gap: number) {
  if (gap <= 0) return null
  let g = Math.floor(((gap + 100) * 100) / 97)
  while (net(g) < gap) ++g
  while (net(g - 1) === gap) --g
  return g
}
