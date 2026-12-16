import { sizes, colors, sexes, type PetInput, type Prediction } from '../../contracts/v1.ts'
import data from './model.json' with { type: 'json' }
type Tree = number | [number, number, Tree, Tree]
const invalid: Prediction = { mode: 'fallback', modelVersion: 'unavailable', riskP: null }
export const rankEnabled = data.rankEnabled
export const byteLength = new TextEncoder().encode(JSON.stringify(data)).length
function leaf(t: Tree, x: number[]): number {
  while (typeof t !== 'number') t = x[t[0]] <= t[1] ? t[2] : t[3]
  return t
}
export function predict(p: PetInput): Prediction {
  if (
    !p ||
    !['cat', 'dog'].includes(p.species) ||
    !Number.isInteger(p.ageMonths) ||
    p.ageMonths < 0 ||
    p.ageMonths > 360 ||
    !sexes.includes(p.sex) ||
    !sizes.includes(p.size) ||
    !colors.includes(p.primaryColor)
  )
    return invalid
  const cat = Number(p.species === 'cat')
  const size = ['small', 'medium', 'large', 'extra_large'].map((s) => Number(s === p.size))
  const sex = [Number(p.sex === 'male'), Number(p.sex === 'female')]
  const bin = data.cuts.filter((v) => p.ageMonths >= v).length
  const ages = Array.from({ length: data.cuts.length + 1 }, (_, i) => Number(i === bin))
  const x = [cat, ...sex, ...size, ...ages, ...[...ages, ...size, ...sex].map((v) => v * cat)]
  let z = data.intercept
  if (data.kind === 'logistic' && data.coef.length === x.length) {
    for (let i = 0; i < x.length; i++) z += x[i] * data.coef[i]
  } else if (data.kind === 'lightgbm' && data.trees.length) {
    for (const tree of data.trees) z += leaf(tree as unknown as Tree, x)
  } else return invalid
  const p1 = 1 / (1 + Math.exp(-(data.calibration[0] * z + data.calibration[1])))
  return Number.isFinite(p1)
    ? {
        mode: 'model',
        modelVersion: data.version,
        riskP: p1,
        outOfSupport: p.ageMonths > 255 || p.sex === 'unknown' || p.size === 'unknown',
      }
    : invalid
}
