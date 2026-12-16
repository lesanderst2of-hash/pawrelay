import type { PetInput, Prediction, Project } from '../../contracts/v1.ts'
import { rank, unavailable } from './ranking.ts'

export type AuditRow = {
  id: string
  name: string
  views7d: number
  riskP: number | null
  score: number | null
  exposure: number
  gap: number
  guard: number
  plain: number
  views: number
  delta: number
  guardSlot: boolean
}
export type AuditSlot = { slot: number; id: string; name: string; plain: number; moved: boolean }
export type Audit = {
  day: string
  size: number
  fallback: boolean
  missing: number
  modelVersion: string | null
  rows: AuditRow[]
  slots: AuditSlot[]
  moved: number
  selected: AuditRow | null
}

export function audit(
  projects: Project[],
  selected: string,
  predict: (pet: PetInput) => Prediction,
  day: string = new Date().toISOString().slice(0, 10),
): Audit {
  // One prediction per pet, shared by both model runs. Errors or invalid values
  // count as missing, so rank() falls back instead of inventing a score.
  const memo = new Map<PetInput, Prediction>()
  const safe = (pet: PetInput): Prediction => {
    const hit = memo.get(pet)
    if (hit) return hit
    let out: Prediction = unavailable
    try {
      const p = predict(pet)
      if (p && typeof p.riskP === 'number' && Number.isFinite(p.riskP) && p.riskP >= 0 && p.riskP <= 1)
        out = p
    } catch {
      out = unavailable
    }
    memo.set(pet, out)
    return out
  }
  const withGuard = rank(projects, safe, { day })
  const noGuard = rank(projects, safe, { day, guard: false })
  const viewsOnly = rank(projects, () => unavailable, { day })
  const place = (items: { p: { id: string } }[]) =>
    new Map(items.map((r, i) => [r.p.id, i + 1] as const))
  const plainAt = place(noGuard.items)
  const viewsAt = place(viewsOnly.items)
  const rows: AuditRow[] = withGuard.items.map((r, i) => {
    const guard = i + 1
    const plain = plainAt.get(r.p.id) ?? guard
    return {
      id: r.p.id,
      name: r.p.name,
      views7d: r.p.views7d,
      riskP: r.prediction.riskP,
      score: r.score,
      exposure: r.exposure,
      gap: r.gap,
      guard,
      plain,
      views: viewsAt.get(r.p.id) ?? guard,
      delta: plain - guard,
      guardSlot: r.rescued,
    }
  })
  const slots: AuditSlot[] = rows
    .filter((r) => r.guardSlot)
    .map((r) => ({ slot: r.guard, id: r.id, name: r.name, plain: r.plain, moved: r.plain !== r.guard }))
  const versions = new Set(withGuard.items.map((r) => r.prediction.modelVersion))
  return {
    day,
    size: rows.length,
    fallback: withGuard.fallback,
    missing: rows.filter((r) => r.riskP == null).length,
    modelVersion:
      withGuard.fallback || versions.size === 0
        ? null
        : versions.size === 1
          ? [...versions][0]
          : 'mixed',
    rows,
    slots,
    moved: rows.filter((r) => r.delta !== 0).length,
    selected: rows.find((r) => r.id === selected) ?? null,
  }
}
