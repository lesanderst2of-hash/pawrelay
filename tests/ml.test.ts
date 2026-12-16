import { test } from 'node:test'
import assert from 'node:assert/strict'
import { predict } from '../ml/export/predict.ts'
import { compare } from '../web/src/validation.ts'
import refs from '../ml/export/golden.json' with { type: 'json' }
import invalid from '../ml/tests/invalid.json' with { type: 'json' }
import report from '../ml/report/final.json' with { type: 'json' }
import type { PetInput } from '../contracts/v1.ts'
test('A02 · all trained Python probabilities and model versions match TypeScript', () => {
  const result = compare(
    refs as { pet: PetInput; id: string; riskP: number; modelVersion: string }[],
    predict,
  )
  assert.ok(result.ok, result.summary)
  assert.equal(refs.length, 20)
  for (const row of refs) {
    const p = row.pet as PetInput
    const value = predict(p)
    assert.equal(value.mode, 'model')
    assert.equal(value.modelVersion, report.freeze.version)
    assert.ok(Math.abs(value.riskP! - row.riskP) <= 1e-5)
    assert.equal(predict({ ...p, primaryColor: 'white' }).riskP, value.riskP)
  }
})
test('A01 · five malformed pets fall back, changed profile triggers new inference', () => {
  for (const bad of invalid) assert.equal(predict(bad as PetInput).riskP, null)
  const p = refs[4].pet as PetInput
  assert.notEqual(predict(p).riskP, predict({ ...p, ageMonths: 75 }).riskP)
})
test('A02 · frozen split and replay counts, zero rescuer overlap', () => {
  assert.equal(report.overlap, 0)
  assert.equal(report.audit.eligible, report.development.sample.rows + report.holdout.sample.rows)
  assert.equal(report.development.folds.length, 5)
  assert.ok(report.development.folds.every((f) => f.overlap === 0))
  assert.equal(report.holdout.replay.pool, report.holdout.sample.rows)
  assert.equal(
    report.development.folds.reduce((n, r) => n + r.valid.rows, 0),
    report.development.sample.rows,
  )
})

test('A01 · unsupported categories and age expose a caution without changing raw scores', () => {
  const base: PetInput = {
    species: 'dog',
    ageMonths: 255,
    sex: 'female',
    size: 'small',
    primaryColor: 'black',
  }
  assert.equal(predict(base).outOfSupport, false)
  assert.equal(predict({ ...base, ageMonths: 256 }).outOfSupport, true)
  assert.equal(predict({ ...base, sex: 'unknown' }).outOfSupport, true)
  assert.equal(predict({ ...base, size: 'unknown' }).outOfSupport, true)
  assert.equal(refs.filter((r) => predict(r.pet as PetInput).outOfSupport).length, 10)
})
