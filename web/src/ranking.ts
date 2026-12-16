import type { Prediction, Project, PetInput } from '../../contracts/v1.ts'
export const unavailable: Prediction = { mode: 'fallback', modelVersion: 'unavailable', riskP: null }
export type Candidate = Pick<
  Project,
  'id' | 'views7d' | 'remainingNetSen' | 'targetNetSen' | 'pet' | 'status'
>
export const seed = 42
const tie = (s: string) =>
  [...s].reduce((h, c) => Math.imul(h ^ c.charCodeAt(0), 16777619) >>> 0, 2166136261)
export const weights = { risk: 0.6, exposure: 0.25, gap: 0.15 } as const
type Filter = { guard?: boolean; species?: string; color?: string; day?: string }
export function rank<T extends Candidate>(
  all: T[],
  predict: (pet: PetInput) => Prediction,
  filter: Filter = {},
) {
  const pool = all.filter(
    (p) => p.status === 'open' && (!filter.species || p.pet.species === filter.species),
  )
  const day = filter.day ?? new Date().toISOString().slice(0, 10)
  const values = pool.map((p) => p.views7d).sort((a, b) => a - b)
  const list = pool.map((p) => {
    const prediction = predict(p.pet)
    const mid = (values.indexOf(p.views7d) + values.lastIndexOf(p.views7d)) / 2
    const exposure = pool.length === 1 ? 0.5 : 1 - mid / (pool.length - 1)
    return {
      p,
      prediction,
      exposure,
      matched: !!filter.color && p.pet.primaryColor === filter.color,
      gap: p.remainingNetSen / p.targetNetSen,
      tie: tie(seed + day + p.id),
      score: null as number | null,
      rescued: false,
    }
  })
  const fallback = list.some((r) => r.prediction.riskP == null)
  if (!fallback)
    for (const r of list)
      r.score = weights.risk * r.prediction.riskP! + weights.exposure * r.exposure + weights.gap * r.gap
  const result: typeof list = []
  const low = (a: (typeof list)[number], b: (typeof list)[number]) =>
    a.p.views7d - b.p.views7d || a.tie - b.tie
  for (const matched of [true, false]) {
    const group = list
      .filter((r) => r.matched === matched)
      .sort((a, b) => (fallback ? low(a, b) : b.score! - a.score! || low(a, b)))
    while (group.length) {
      let chosen = group[0]
      if (filter.guard !== false && (result.length + 1) % 5 === 0) {
        chosen = group.reduce((x, y) => (low(x, y) < 0 ? x : y))
        chosen.rescued = true
      }
      result.push(chosen)
      group.splice(group.indexOf(chosen), 1)
    }
  }
  return { items: result, fallback, day, seed }
}
