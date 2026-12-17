import { test } from 'node:test'
import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { Ledger, token } from '../api/store.ts'

test('Trial summary · isolated, read-only, redacted and refund-aware', (t) => {
  const dir = mkdtempSync(join(tmpdir(), 'paw-trial-'))
  t.after(() => rmSync(dir, { recursive: true, force: true }))
  const summary = () => JSON.parse(execFileSync(process.execPath, ['ops/trial-summary.ts'], {
    encoding: 'utf8', env: { ...process.env, PAW_DATA: dir },
  }))
  assert.equal(summary().status, 'no_trial_database_yet')
  const ledger = new Ledger(join(dir, 'pawrelay.sqlite'))
  try {
    const { db } = ledger
    const id = token()
    const call = (visitor: string, path: string, body: object = {}) =>
      ledger.handle({ visitor, path, body, method: 'POST', origin: 'http://localhost', preview: false, key: token() })
    const p = call(id, '/demos').projects.find((x: {id:string}) => x.id === 'milo')
    assert.equal(summary().rooms[0].creatorPaidOrders, 0)
    const first = call(id, '/orders', { projectId: 'milo', grossSen: 1000, revision: p.revision }).order
    const paid = call(id, '/orders/' + first.id + '/simulate', { outcome: 'paid' }).project
    const { shareCode } = call(id, '/projects/milo/relays')
    const friend = token()
    call(friend, '/events', { type: 'relay_open', eventId: token(), projectId: 'milo', shareCode })
    const second = call(friend, '/orders', { projectId: 'milo', grossSen: 1041, revision: paid.revision, shareCode }).order
    call(friend, '/orders/' + second.id + '/simulate', { outcome: 'paid' })
    db.exec("ALTER TABLE daily_usage ADD COLUMN extra TEXT DEFAULT 'private-marker'")
    db.exec("INSERT INTO daily_usage VALUES('2026-12-17','trial',1,2,3,4,5,6,0,'precise-time','private-marker')")
    const before = db.prepare('PRAGMA data_version').get()
    const report = summary()
    assert.deepEqual(db.prepare('PRAGMA data_version').get(), before)
    for (const key of [id, friend, first.id, second.id, shareCode, 'private-marker', 'precise-time'])
      assert.equal(JSON.stringify(report).includes(key), false)
    assert.equal(report.trialUsageDays.length, 1)
    assert.equal(report.totals.roomsWithCreatorPaid, 1)
    assert.equal(report.totals.simulatedRelayNetSen, 910)
    call(id, '/orders/' + second.id + '/refund')
    const after = summary()
    assert.equal(after.totals.activeRelayDonors, 0)
    assert.equal(after.rooms[0].reversedRelayNetSen, 910)
    assert.equal(after.totals.startedRelayCheckouts, 1)
  } finally {
    ledger.db.close()
  }
})
