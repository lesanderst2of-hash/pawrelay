import { test } from 'node:test'
import { strict as assert } from 'node:assert'
import { readFileSync } from 'node:fs'
import { audit } from '../web/src/audit.ts'
import { unavailable } from '../web/src/ranking.ts'
import type { PetInput, Prediction, Project } from '../contracts/v1.ts'

const source = readFileSync(new URL('../web/src/RankAudit.tsx', import.meta.url), 'utf8')
const css = readFileSync(new URL('../web/src/RankAudit.css', import.meta.url), 'utf8')
const DAY = '2026-12-17'
const make = (views: number, i: number): Project => {
  const id = String.fromCharCode(65 + i)
  return {
    id,
    name: `Pet ${id}`,
    pet: { species: 'cat', ageMonths: i, sex: 'male', size: 'small', primaryColor: 'white' },
    beneficiary: 'Fictional Shelter',
    budgetNote: 'Demo budget',
    targetNetSen: 10,
    netSen: 5,
    reservedNetSen: 0,
    remainingNetSen: 5,
    availableNetSen: 5,
    fillGrossSen: null,
    views7d: views,
    status: 'open',
    revision: 1,
  }
}
const fixture = (riskP: number): Prediction => ({ riskP, mode: 'fixture', modelVersion: 'demo' })
const six = () => [10, 9, 8, 7, 6, 1].map(make)
const byAge = (pet: PetInput) => fixture(1 - 0.15 * pet.ageMonths)

test('AG2 · six same-group pets: guard, no-guard and views-only orders', () => {
  const a = audit(six(), 'F', byAge, DAY)
  assert.equal(a.day, DAY)
  assert.equal(a.size, 6)
  assert.equal(a.fallback, false)
  assert.equal(a.missing, 0)
  assert.equal(a.modelVersion, 'demo')
  assert.deepEqual(
    a.rows.map((r) => r.id),
    ['A', 'B', 'C', 'D', 'F', 'E'],
  )
  assert.deepEqual(
    a.rows.map((r) => r.plain),
    [1, 2, 3, 4, 6, 5],
  )
  assert.deepEqual(
    a.rows.map((r) => r.views),
    [6, 5, 4, 3, 1, 2],
  )
  assert.deepEqual(
    a.rows.map((r) => r.delta),
    [0, 0, 0, 0, 1, -1],
  )
  assert.deepEqual(a.slots, [{ slot: 5, id: 'F', name: 'Pet F', plain: 6, moved: true }])
  assert.equal(a.moved, 2)
  for (const r of a.rows) {
    assert.equal(typeof r.score, 'number')
    assert.ok(Math.abs(r.score! - (0.6 * r.riskP! + 0.25 * r.exposure + 0.15 * r.gap)) < 1e-12)
  }
  const f = a.selected!
  assert.equal(f.id, 'F')
  assert.equal(f.guard, 5)
  assert.equal(f.guardSlot, true)
  assert.equal(f.exposure, 1)
  assert.ok(Math.abs(f.score! - (0.6 * (1 - 0.15 * 5) + 0.25 + 0.075)) < 1e-12)
  const e = audit(six(), 'E', byAge, DAY).selected!
  assert.equal(e.guard, 6)
  assert.equal(e.plain, 5)
  assert.equal(e.guardSlot, false)
  assert.equal(e.delta, -1)
})

test('AG2 · one missing model score: no invented scores, every order falls back to views', () => {
  const a = audit(six(), 'C', (pet) => (pet.ageMonths === 2 ? unavailable : byAge(pet)), DAY)
  assert.equal(a.fallback, true)
  assert.equal(a.missing, 1)
  assert.equal(a.modelVersion, null)
  assert.deepEqual(
    a.rows.map((r) => r.id),
    ['F', 'E', 'D', 'C', 'B', 'A'],
  )
  assert.ok(a.rows.every((r) => r.score === null))
  assert.ok(a.rows.every((r) => r.guard === r.plain && r.plain === r.views && r.delta === 0))
  assert.equal(a.moved, 0)
  assert.ok(a.slots.every((s) => !s.moved))
  assert.equal(a.selected!.riskP, null)
  assert.equal(a.selected!.score, null)
  assert.equal(a.rows.find((r) => r.id === 'A')!.riskP, 1)
})

test('AG2 · thrown or invalid predictions count as missing; funded, unknown and empty pools', () => {
  const pool = six()
  let calls = 0
  audit(
    pool,
    'A',
    (pet) => {
      calls++
      return byAge(pet)
    },
    DAY,
  )
  assert.equal(calls, 6, 'one prediction per open pet shared by both model runs')
  const thrown = audit(
    pool,
    'A',
    (pet) => {
      if (pet.ageMonths === 4) throw new Error('model offline')
      return byAge(pet)
    },
    DAY,
  )
  assert.equal(thrown.fallback, true)
  assert.equal(thrown.missing, 1)
  assert.ok(thrown.rows.every((r) => r.score === null))
  const nan = audit(pool, 'A', (pet) => fixture(pet.ageMonths === 1 ? Number.NaN : 0.5), DAY)
  assert.equal(nan.fallback, true)
  assert.equal(nan.missing, 1)
  const withFunded = [...six(), { ...make(0, 6), status: 'funded' as const }]
  const funded = audit(withFunded, 'G', byAge, DAY)
  assert.equal(funded.size, 6)
  assert.equal(funded.selected, null)
  assert.ok(funded.rows.every((r) => r.id !== 'G'))
  assert.equal(audit(pool, 'missing-id', byAge, DAY).selected, null)
  const empty = audit([], 'A', byAge, DAY)
  assert.equal(empty.size, 0)
  assert.deepEqual(empty.rows, [])
  assert.deepEqual(empty.slots, [])
})

test('AG2 · component surface: named export, keyboard toggle, no new dependencies, bounded fixed CSS dimensions', () => {
  assert.match(source, /export function RankAudit\(/)
  assert.match(source, /aria-expanded=/)
  assert.match(source, /type="button"/)
  assert.match(source, /Demo only — no real money moves\./)
  assert.doesNotMatch(source, /dangerouslySetInnerHTML/)
  const specs = [...source.matchAll(/^import\s+(?:[^'"]*?\s+from\s+)?['"]([^'"]+)['"]/gm)].map(
    (m) => m[1],
  )
  assert.deepEqual([...new Set(specs)].sort(), [
    '../../contracts/v1.ts',
    './RankAudit.css',
    './audit.ts',
    './ranking.ts',
    'react',
  ])
  for (const m of css.matchAll(/(?:width|inline-size)\s*:\s*(\d+(?:\.\d+)?)px/g))
    assert.ok(Number(m[1]) <= 320, `fixed size ${m[0]}`)
})
