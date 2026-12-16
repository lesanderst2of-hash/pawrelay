import type { PetInput, Prediction } from '../../contracts/v1.ts'
import { rank } from './ranking.ts'
import { compare, infer, type Golden } from './validation.ts'
import fixture from '../../contracts/ranking.json'
import milo from '../../contracts/milo.json' with { type: 'json' }

// At build time a delivered module replaces the no-model fallback. No invented P.
type Predictor = { predict: (pet: PetInput) => Prediction; rankEnabled: boolean; byteLength: number }
const adapters = import.meta.glob<Predictor>('../../ml/export/predict.ts', { eager: true })
export const installed = Object.values(adapters)[0]
export function predict(pet: PetInput): Prediction {
  return infer(installed?.predict, pet)
}
const golden = import.meta.glob<Golden[]>('../../ml/export/golden.json', {
  eager: true,
  import: 'default',
})
export function checkPortability() {
  return compare(Object.values(golden)[0], predict)
}

export function useModel() {
  return !!installed?.rankEnabled && localStorage.getItem('pr:ranking') !== 'views'
}
export function listPredict(pet: PetInput): Prediction {
  return useModel() ? predict(pet) : { mode: 'fallback', riskP: null, modelVersion: 'inactive' }
}
export function benchmark() {
  const rows = Object.values(golden)[0] || []
  if (!installed || !rows.length) return null
  let total = 0
  for (let j = 0; j < 5; j++) {
    const start = performance.now()
    for (let i = 0; i < 500; i++) predict(rows[i % rows.length].pet)
    total += performance.now() - start
  }
  return { ms: total / 2500, bytes: installed.byteLength }
}
// Standalone two-project example only. Never used to rank a visitor's pets.
export function replay(after: boolean) {
  const rows = (after ? fixture.after : fixture.before).views7d.map((views7d, i) => ({
    ...milo,
    pet: { ...milo.pet } as PetInput,
    id: i ? 'B' : 'A',
    status: 'open' as const,
    views7d,
    remainingNetSen: 3500,
  }))
  return rank(rows, (pet) => ({
    riskP: fixture.riskP[rows.findIndex((r) => r.pet === pet)],
    modelVersion: 'demo-pair',
    mode: 'fixture',
  })).items
}
