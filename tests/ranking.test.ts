import { test } from 'node:test'
import { strict as assert } from 'node:assert'
import { rank, unavailable } from '../web/src/ranking.ts'
import pair from '../contracts/ranking.json' with { type: 'json' }
import type { PetInput, Prediction } from '../contracts/v1.ts'
const make = (views: number, i: number) => ({
  id: String.fromCharCode(65 + i),
  status: 'open' as const,
  pet: { species: 'cat', ageMonths: i, sex: 'male', size: 'small', primaryColor: 'white' } as PetInput,
  remainingNetSen: 5,
  targetNetSen: 10,
  views7d: views,
})
const fixture = (riskP: number): Prediction => ({ riskP, mode: 'fixture', modelVersion: 'demo' })
test('A03 · lower exposure reverses the winner', () => {
  for (const row of [pair.before, pair.after]) {
    const { items } = rank(row.views7d.map(make), (p) => fixture(pair.riskP[p.ageMonths]))
    assert.deepEqual(
      items.map((x) => x.p.id),
      row.order,
    )
    for (const r of items) assert.equal(Number(r.score!.toFixed(3)), row.scores[r.p.pet.ageMonths])
  }
})
test('A03 · fifth slot, ties, one missing score and no candidates', () => {
  const pool = [10, 9, 8, 7, 6, 1].map(make)
  const run = rank(pool, (p) => fixture(1 - 0.15 * p.ageMonths))
  assert.equal(run.items[4].p.id, 'F')
  assert.equal(run.items[4].rescued, true)
  assert.equal(new Set(run.items.map((r) => r.p.id)).size, 6)
  const fallback = rank(pool, (p) => (p.ageMonths === 2 ? unavailable : fixture(0.8)))
  assert.equal(fallback.items[0].p.id, 'F')
  assert.ok(fallback.items.every((x) => x.score === null))
  for (const vals of [[1, 1, 1], [2], []]) {
    const r = rank(vals.map(make), () => unavailable)
    assert.equal(r.items.length, vals.length)
    assert.ok(r.items.every((x) => x.exposure === 0.5))
  }
})

import { scenarios } from '../contracts/scenarios.ts'
test('A08 · reproducible scenarios per thousand MAU, assumption only', () => {
  const rows = scenarios()
  assert.deepEqual(
    rows.map((s) => s.grossSen),
    [15000, 60000, 125000],
  )
  assert.deepEqual(
    rows.map((s) => s.netSen),
    [13550, 55200, 116250],
  )
  assert.deepEqual(
    rows.map((s) => s.afterHostingSen),
    [11300, 52950, 114000],
  )
})
test('A03 · species filter, coat preference, funded exclusion, deterministic daily seed', () => {
  const pool = [10, 4, 7, 2].map(make)
  pool[1].pet.primaryColor = 'black'
  pool[3].pet.species = 'dog'
  const list = [...pool, { ...make(0, 4), status: 'funded' as const }]
  const run = () => rank(list, () => unavailable, { species: 'cat', color: 'white', day: '2026-12-17' })
  assert.deepEqual(
    run().items.map((r) => r.p.id),
    ['C', 'A', 'B'],
  )
  assert.deepEqual(run(), run())
})
