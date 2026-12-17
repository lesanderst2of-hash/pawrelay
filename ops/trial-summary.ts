// Read-only, zero-PII trial database summary. Outputs sequential room labels (R01, R02...)
// without visitor cookies, demo IDs, order IDs or relay share codes.
import { existsSync } from 'node:fs'
import { resolve } from 'node:path'
import { DatabaseSync } from 'node:sqlite'

const dir = process.env.PAW_DATA || 'local-run/trial'
const file = resolve(dir, 'pawrelay.sqlite')

if (!existsSync(file)) {
  console.log(
    JSON.stringify(
      {
        status: 'no_trial_database_yet',
        note: 'Anonymous session rooms do not equal verified humans. Reconcile with Table A in design/usability.md.',
        rooms: [],
        totals: {
          roomCount: 0,
          roomsWithCreatorPaid: 0,
          roomsWithAttributedRelayPaid: 0,
          uniqueRelayVisits: 0,
          startedRelayCheckouts: 0,
          activeRelayDonors: 0,
          simulatedRelayNetSen: 0,
          filteredLinkOpens: 0,
        },
        trialUsageDays: [],
      },
      null,
      2,
    ),
  )
  process.exit(0)
}

const db = new DatabaseSync(file, { readOnly: true })
try {
  db.exec('BEGIN') // one snapshot, even during a concurrent refund
  const demoRows = db.prepare('SELECT rowid, id FROM demos ORDER BY rowid ASC').all() as {
    rowid: number
    id: string
  }[]

  const visitStmt = db.prepare(
    `SELECT count(DISTINCT CASE WHEN accepted=1 THEN visitor END) AS visits,
            count(CASE WHEN accepted=0 THEN 1 END) AS filtered
       FROM events WHERE room=? AND type='relay_open'`,
  )
  const relayStmt = db.prepare(
    `SELECT count(DISTINCT o.visitor) AS started,
            count(DISTINCT CASE WHEN o.status='paid' THEN o.visitor END) AS donors,
            count(CASE WHEN o.status='paid' THEN 1 END) AS orders,
            coalesce(sum(CASE WHEN o.status IN ('paid','refunded') THEN o.grossSen END), 0) AS grossSen,
            coalesce(sum(CASE WHEN o.status IN ('paid','refunded') THEN o.feeSen END), 0) AS feeSen,
            coalesce(sum(r.reversedNetSen), 0) AS reversedSen,
            coalesce(sum(CASE WHEN o.status='paid' THEN o.netSen END), 0) AS netSen
       FROM orders o
       JOIN attributions t ON t.orderId = o.id
  LEFT JOIN reversals r ON r.orderId = o.id
      WHERE o.room=?`,
  )
  const creatorStmt = db.prepare(
    `SELECT count(CASE WHEN status='paid' THEN 1 END) AS paid,
            count(CASE WHEN status='pending' AND expiresAt>? THEN 1 END) AS pending,
            count(CASE WHEN status='failed' THEN 1 END) AS failed
       FROM orders
      WHERE room=? AND shareCode IS NULL AND visitor NOT LIKE 'seed-%'`,
  )

  const now = new Date().toISOString()
  const rooms = demoRows.map((d, idx) => {
    const label = 'R' + String(idx + 1).padStart(2, '0')
    const v = visitStmt.get(d.id) as Record<string, number>
    const r = relayStmt.get(d.id) as Record<string, number>
    const c = creatorStmt.get(now, d.id) as Record<string, number>
    return {
      room: label,
      creatorPaidOrders: Number(c.paid),
      creatorPendingOrders: Number(c.pending),
      creatorFailedOrders: Number(c.failed),
      uniqueRelayVisits: Number(v.visits),
      filteredLinkOpens: Number(v.filtered),
      startedRelayCheckouts: Number(r.started),
      activeRelayDonors: Number(r.donors),
      activeRelayOrders: Number(r.orders),
      simulatedRelayNetSen: Number(r.netSen),
      reversedRelayNetSen: Number(r.reversedSen),
    }
  })

  const sum = (k: keyof (typeof rooms)[number]) =>
    rooms.reduce((acc, row) => acc + Number(row[k]), 0)

  const trialUsageDays = db
    .prepare("SELECT day,mode,requests,cpuMicros,rowsReturned,rowsChanged,imageBytes,dbBytes,errors FROM daily_usage WHERE mode='trial' AND day GLOB '[0-9][0-9][0-9][0-9]-[0-9][0-9]-[0-9][0-9]' ORDER BY day ASC")
    .all()

  console.log(
    JSON.stringify(
      {
        status: 'ok',
        note: 'Anonymous session rooms do not equal verified humans. Reconcile with Table A in design/usability.md.',
        rooms,
        totals: {
          roomCount: rooms.length,
          roomsWithCreatorPaid: rooms.filter((r) => r.creatorPaidOrders > 0).length,
          roomsWithAttributedRelayPaid: rooms.filter((r) => r.activeRelayDonors > 0).length,
          uniqueRelayVisits: sum('uniqueRelayVisits'),
          startedRelayCheckouts: sum('startedRelayCheckouts'),
          activeRelayDonors: sum('activeRelayDonors'),
          simulatedRelayNetSen: sum('simulatedRelayNetSen'),
          filteredLinkOpens: sum('filteredLinkOpens'),
        },
        trialUsageDays,
      },
      null,
      2,
    ),
  )
} finally {
  db.close()
}
