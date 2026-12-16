import type { PetInput, Prediction } from '../../contracts/v1.ts'
import { colors, sexes, sizes } from '../../contracts/v1.ts'
import { unavailable } from './ranking.ts'
export type Predictor = (pet: PetInput) => Prediction
export type Golden = { id: string; pet: PetInput; riskP: number | null; modelVersion: string }
const validPet = (p: PetInput) =>
  p &&
  ['cat', 'dog'].includes(p.species) &&
  Number.isInteger(p.ageMonths) &&
  p.ageMonths >= 0 &&
  p.ageMonths <= 360 &&
  colors.includes(p.primaryColor) &&
  sexes.includes(p.sex) &&
  sizes.includes(p.size)
const probability = (n: unknown): n is number =>
  typeof n === 'number' && Number.isFinite(n) && n >= 0 && n <= 1
export function infer(model: Predictor | undefined, pet: PetInput): Prediction {
  if (!model || !validPet(pet)) return unavailable
  try {
    const v = model({ ...pet })
    if (
      v?.mode === 'model' &&
      typeof v.modelVersion === 'string' &&
      v.modelVersion.trim() &&
      probability(v.riskP)
    )
      return v
  } catch {
    /* The browser must still allow browsing and checkout if inference fails. */
  }
  return unavailable
}
// This checks only portability against independent Python scores, not model quality.
export function compare(cases: Golden[] | undefined, predict: Predictor) {
  if (!Array.isArray(cases) || !cases.length)
    return { ok: false, summary: 'Not measured yet. Waiting for reference data.' }
  const ids = new Set<string>(),
    inputs = new Set<string>(),
    versions = new Set<string>()
  let maxError = 0
  for (const row of cases) {
    if (!row || !row.id || ids.has(row.id) || !validPet(row.pet) || !probability(row.riskP))
      return { ok: false, summary: 'Missing or invalid reference rows.' }
    const { species, ageMonths, sex, size, primaryColor } = row.pet
    const key = JSON.stringify([species, ageMonths, sex, size, primaryColor])
    ids.add(row.id)
    inputs.add(key)
    versions.add(row.modelVersion)
    const v = infer(predict, row.pet)
    if (v.mode !== 'model' || v.modelVersion !== row.modelVersion || v.riskP === null)
      return { ok: false, summary: 'No matching model result for ' + row.id + '.' }
    maxError = Math.max(maxError, Math.abs(row.riskP - v.riskP))
  }
  const ok = inputs.size >= 20 && versions.size === 1 && maxError <= 1e-5
  return {
    ok,
    summary:
      (ok ? 'Passed' : 'Check required') +
      ' · ' +
      inputs.size +
      ' distinct inputs · ' +
      versions.size +
      ' model version(s) · max error ' +
      maxError.toExponential(4),
  }
}
