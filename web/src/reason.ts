import { weights } from './ranking.ts'
export type Reasonable = {
  matched?: boolean
  rescued?: boolean
  exposure: number
  gap: number
  prediction: { riskP: number | null }
  p: { views7d: number }
}
export function why(r: Reasonable, fallback: boolean): string {
  if (r.matched) return 'Coat color match'
  if (r.rescued && !fallback) return 'Low-exposure spot'
  const P = r.prediction.riskP
  if (fallback || P == null) return r.p.views7d + ' views this week'
  const parts: [string, number][] = [
    ['Long-wait estimate', weights.risk * P],
    ['Fewer recent views', weights.exposure * r.exposure],
    ['More of the week to cover', weights.gap * r.gap],
  ]
  return parts.reduce((a, b) => (b[1] > a[1] ? b : a))[0]
}
