import { test } from 'node:test'
import { strict as assert } from 'node:assert'
import examples from '../contracts/sample-inputs.json' with { type: 'json' }
import { compare, infer, type Golden, type Predictor } from '../web/src/validation.ts'
import { unavailable } from '../web/src/ranking.ts'
const cases = examples as Golden[]
const pet = cases[0].pet
test('A01 · absent, throwing, fixture or invalid model never assigns a probability', () => {
  for (const model of [
    undefined,
    () => {
      throw Error('offline')
    },
    () => ({ mode: 'fixture', riskP: 0.5, modelVersion: 'test' }),
    ...[NaN, Infinity, -1, 2, null].map((riskP) => () => ({
      mode: 'model',
      riskP,
      modelVersion: 'test',
    })),
  ]) {
    assert.deepEqual(infer(model as Predictor | undefined, pet), unavailable)
  }
})
test('A02 · comparison guard only, synthetic test doubles are not real model validation', () => {
  const fake: Predictor = () => ({ mode: 'model', riskP: 0.25, modelVersion: 'unit-test' })
  const rows = cases.map((r) => ({ ...r, riskP: 0.25, modelVersion: 'unit-test' }))
  assert.equal(compare(undefined, fake).ok, false)
  assert.equal(compare(cases, fake).ok, false)
  assert.equal(compare(rows.slice(0, 19), fake).ok, false)
  assert.equal(compare(rows, fake).ok, true)
  rows[0].riskP += 0.000011
  assert.equal(compare(rows, fake).ok, false)
})
