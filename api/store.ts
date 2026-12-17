import { DatabaseSync, type SQLInputValue } from 'node:sqlite'
import { readFileSync } from 'node:fs'
import { randomBytes } from 'node:crypto'
import { fee, net, fill } from '../contracts/money.ts'
import { colors, sexes, sizes, eventTypes } from '../contracts/v1.ts'
import type { NewProject, Project, PetInput, Order } from '../contracts/v1.ts'
import { seeds } from './seed.ts'

export const token = () => randomBytes(18).toString('hex')
export class Failure extends Error {
  status: number
  code: string
  retryable: boolean
  constructor(status: number, code: string, message: string, retryable = false) {
    super(message)
    this.status = status
    this.code = code
    this.retryable = retryable
  }
}
function bad(message = 'Check your input.'): never {
  throw new Failure(400, 'INVALID_INPUT', message)
}
function denied(): never {
  throw new Failure(403, 'FORBIDDEN', 'This action belongs to another visitor.')
}
function missing(): never {
  throw new Failure(404, 'NOT_FOUND', 'This page or relay is no longer available.')
}
function stale(): never {
  throw new Failure(409, 'STALE_QUOTE', 'Refresh the amount.', true)
}
function check(v: unknown, max: number): string {
  if (typeof v !== 'string' || !v.trim() || v.trim().length > max) bad()
  return v.trim()
}
function fields(value: unknown, names: string[]) {
  if (
    !value ||
    typeof value !== 'object' ||
    Array.isArray(value) ||
    Object.keys(value).some((k) => !names.includes(k))
  )
    bad()
}
function pet(p: PetInput): PetInput {
  fields(p, ['species', 'ageMonths', 'size', 'primaryColor', 'sex'])
  if (
    !['cat', 'dog'].includes(p.species) ||
    !Number.isInteger(p.ageMonths) ||
    p.ageMonths < 0 ||
    p.ageMonths > 360 ||
    !colors.includes(p.primaryColor) ||
    !sexes.includes(p.sex) ||
    !sizes.includes(p.size)
  )
    bad('Check the species, age, sex, size and coat color.')
  return p
}
type Row = Record<string, any>
type PrivateOrder = Order & { visitor: string; room: string; createdAt: string }
function publicOrder(o: PrivateOrder): Order {
  const { id, projectId, grossSen, feeSen, netSen, status, expiresAt, shareCode } = o
  return { id, projectId, grossSen, feeSen, netSen, status, expiresAt, shareCode }
}
type Context = {
  visitor: string
  method: string
  path: string
  key: string
  body: Row
  origin: string
  preview: boolean
}
const minute = 60000
const day = 86400000
export class Ledger {
  returned = 0
  db: DatabaseSync
  clock: () => number
  constructor(file: string, clock = Date.now) {
    this.clock = clock
    this.db = new DatabaseSync(file)
    if (Number(this.db.prepare('PRAGMA user_version').get()!.user_version) > 3) {
      this.db.close()
      throw new Error('Database is newer than this build. Open the matching PawRelay version.')
    }
    this.db.exec(readFileSync(new URL('./schema.sql', import.meta.url), 'utf8'))
  }
  one(sql: string, ...args: SQLInputValue[]) {
    const row = this.db.prepare(sql).get(...args) as Row | undefined
    if (row) this.returned++
    return row
  }
  rows(sql: string, ...args: SQLInputValue[]) {
    const rows = this.db.prepare(sql).all(...args) as Row[]
    this.returned += rows.length
    return rows
  }
  run(sql: string, ...args: SQLInputValue[]) {
    return this.db.prepare(sql).run(...args)
  }
  bump(room: string, id: string) {
    this.run('UPDATE projects SET revision=revision+1 WHERE room=? AND id=?', room, id)
  }
  expire(now: string) {
    for (const o of this.rows(
      "UPDATE orders SET status='expired' WHERE status='pending' AND expiresAt<=? RETURNING room,projectId",
      now,
    )) {
      this.bump(o.room, o.projectId)
    }
  }
  project(room: string, id: string): Project {
    const row = this.one('SELECT * FROM projects WHERE room=? AND id=?', room, id) ?? missing()
    const data = JSON.parse(row.data) as NewProject
    const totals = this.one(
      `SELECT COALESCE(SUM(CASE WHEN status='paid' THEN netSen END),0) AS paid,
      COALESCE(SUM(CASE WHEN status='pending' THEN netSen END),0) AS held FROM orders WHERE room=? AND projectId=?`,
      room,
      id,
    )!
    const start = new Date(this.clock() - 6 * day).toISOString().slice(0, 10)
    const views7d = this.one(
      "SELECT count(*) n FROM events WHERE room=? AND projectId=? AND day>=? AND type='impression' AND accepted=1",
      room,
      id,
      start,
    )!.n
    const remaining = data.targetNetSen - totals.paid,
      available = remaining - totals.held
    if (available < 0) throw Error('Ledger invariant failed')
    return {
      ...data,
      id,
      netSen: totals.paid,
      reservedNetSen: totals.held,
      remainingNetSen: remaining,
      availableNetSen: available,
      fillGrossSen: fill(available),
      views7d,
      revision: row.revision,
      status: remaining === 0 ? 'funded' : 'open',
    }
  }
  list(room: string) {
    return this.rows('SELECT id FROM projects WHERE room=? ORDER BY rowid', room).map((r) =>
      this.project(room, r.id),
    )
  }
  // Recover a lost hold response without exposing another visitor's order, even
  // when two links refer to the same project. handle() has already swept expiry.
  pendingOrder(room: string, id: string, visitor: string, code: string | null) {
    const row = this.one(
      `SELECT * FROM orders WHERE room=? AND projectId=? AND visitor=?
       AND shareCode IS ? AND status='pending' ORDER BY rowid DESC LIMIT 1`,
      room, id, visitor, code,
    )
    return row ? publicOrder(row as PrivateOrder) : undefined
  }
  snapshot(room: string, id: string, visitor: string, code: string | null) {
    return {
      project: this.project(room, id),
      pendingOrder: this.pendingOrder(room, id, visitor, code),
      updates: this.rows(
        'SELECT id,text,createdAt FROM updates WHERE room=? AND projectId=? ORDER BY rowid DESC',
        room,
        id,
      ),
    }
  }
  addOrder(
    room: string,
    projectId: string,
    visitor: string,
    gross: number,
    code: string | null,
    status: 'pending' | 'paid',
    ms: number,
  ) {
    const id = token()
    this.run(
      'INSERT INTO orders VALUES(?,?,?,?,?,?,?,?,?,?,?)',
      id,
      room,
      projectId,
      visitor,
      gross,
      fee(gross),
      net(gross),
      status,
      new Date(ms + 10 * minute).toISOString(),
      code,
      new Date(ms).toISOString(),
    )
    return id
  }
  create(visitor: string, ms: number) {
    const room = token()
    this.run('INSERT INTO demos VALUES(?,?)', room, visitor)
    for (const { id, gifts, views, ...data } of seeds) {
      this.run('INSERT INTO projects(room,id,data) VALUES(?,?,?)', room, id, JSON.stringify(data))
      for (let i = 0; i < gifts; i++)
        this.addOrder(room, id, 'seed-' + i, 1000, null, 'paid', ms - (i + 1) * 3600000)
      const now = new Date(ms).toISOString()
      for (let i = 0; i < views; i++)
        this.run(
          "INSERT INTO events VALUES(?,?,?,?,'impression',?,'',?,1)",
          token(),
          'seed-' + i,
          room,
          id,
          now.slice(0, 10),
          now,
        )
      this.run(
        'INSERT INTO updates VALUES(?,?,?,?,?)',
        token(),
        room,
        id,
        'Harbor Paws added ' + data.name + ' to this week’s food plan.',
        now,
      )
    }
    return room
  }
  order(id: string) {
    return (this.one('SELECT * FROM orders WHERE id=?', id) ?? missing()) as PrivateOrder
  }
  // No await inside a transaction. The reservation and revision check are serialized
  // even if separate processes are connected to the same SQLite database.
  handle(ctx: Context) {
    const { visitor, path, method, body, key } = ctx
    if (method !== 'GET') check(key, 160)
    fields(body, Object.keys(body))
    const op = method + ' ' + path,
      payload = JSON.stringify(body)
    this.db.exec('BEGIN IMMEDIATE')
    let swept = false
    try {
      const ms = this.clock()
      this.expire(new Date(ms).toISOString())
      // Keep expiry changes even when a late confirmation or stale quote is rejected.
      this.db.exec('SAVEPOINT request')
      swept = true
      if (method !== 'GET') {
        const cached = this.one(
          'SELECT payload,result FROM requests WHERE visitor=? AND operation=? AND key=?',
          visitor,
          op,
          key,
        )
        if (cached) {
          if (payload !== cached.payload)
            throw new Failure(409, 'KEY_REUSED', 'This key was already used with different details.')
          // Replay the operation's identity, never a stale checkout state.
          // Access is still scoped by visitor, operation, payload and key.
          const result = JSON.parse(cached.result)
          if (result.order && result.project) {
            const current = this.order(result.order.id)
            result.order = publicOrder(current)
            result.project = this.project(current.room, current.projectId)
          }
          this.db.exec('COMMIT')
          return result
        }
      }
      const { room, result } = this.dispatch(ctx, ms)
      if (method !== 'GET') {
        this.run(
          'INSERT INTO requests VALUES(?,?,?,?,?,?)',
          visitor,
          op,
          key,
          payload,
          JSON.stringify(result),
          room,
        )
      }
      this.db.exec('COMMIT')
      return result
    } catch (err) {
      if (swept && err instanceof Failure) this.db.exec('ROLLBACK TO request; COMMIT')
      else this.db.exec('ROLLBACK')
      throw err
    }
  }
  dispatch(
    { visitor, method, path, body: b, origin, preview }: Context,
    ms: number,
  ): { room: string; result: unknown } {
    const now = new Date(ms).toISOString()
    const own = this.one('SELECT id FROM demos WHERE owner=?', visitor)?.id as string | undefined
    const [, group, id, action] = path.split('/')
    const post = method === 'POST',
      get = method === 'GET'
    if (!/^\/[a-z]+(?:\/[\w-]+){0,2}$/.test(path)) missing()
    if (group === 'demos' && post) {
      fields(b, [])
      if (id && action !== 'reset') missing()
      if (id && id !== own) denied()
      if (id) this.run('DELETE FROM demos WHERE id=?', own!)
      const room = (!id && own) || this.create(visitor, ms)
      return { room, result: { demoId: room, projects: this.list(room) } }
    }
    if (group === 'relays' && get && id && !action) {
      const s = this.one('SELECT * FROM shares WHERE code=?', id) ?? missing()
      return { room: s.room, result: this.snapshot(s.room, s.projectId, visitor, id) }
    }
    if ((group === 'orders' && !id && post) || (path === '/events' && post)) {
      const pid = check(b.projectId, 100),
        code = b.shareCode == null ? null : check(b.shareCode, 100)
      const relay = code ? (this.one('SELECT * FROM shares WHERE code=?', code) ?? missing()) : null
      if (relay && relay.projectId !== pid) denied()
      const room: string = relay?.room ?? own ?? denied()
      const p = this.project(room, pid)
      if (group === 'events') {
        fields(b, ['eventId', 'projectId', 'shareCode', 'type'])
        const eventId = check(b.eventId, 100),
          type = b.type
        if (!eventTypes.includes(type) || (type === 'relay_open' && !relay)) bad()
        const category = type === 'relay_open' ? (code ?? '') : ''
        const date = now.slice(0, 10)
        const duplicate =
          ['impression', 'detail_view', 'relay_open'].includes(type) &&
          this.one(
            'SELECT 1 FROM events WHERE room=? AND projectId=? AND visitor=? AND type=? AND day=? AND code=? AND accepted=1',
            room,
            pid,
            visitor,
            type,
            date,
            category,
          )
        const accepted = !duplicate && !preview && !(relay && relay.creator === visitor)
        const changes = this.run(
          'INSERT OR IGNORE INTO events VALUES(?,?,?,?,?,?,?,?,?)',
          eventId,
          visitor,
          room,
          pid,
          type,
          date,
          category,
          now,
          Number(accepted),
        ).changes
        return { room, result: { accepted: Boolean(changes) && accepted } }
      }
      fields(b, ['projectId', 'grossSen', 'revision', 'shareCode'])
      if (
        !Number.isSafeInteger(b.grossSen) ||
        b.grossSen > 1e9 ||
        b.grossSen < 1 ||
        net(b.grossSen) <= 0
      )
        bad('Choose a valid amount.')
      if (p.revision !== b.revision || net(b.grossSen) > p.availableNetSen) stale()
      if (this.pendingOrder(room, pid, visitor, code))
        throw new Failure(409, 'CHECKOUT_PENDING', 'Finish or cancel your open checkout first.')
      // A fresh idempotency key or a new relay link must not reset the reservation budget.
      const since = new Date(ms - 10 * minute).toISOString()
      const attempts = this.one(
        'SELECT count(*) n FROM orders WHERE room=? AND projectId=? AND visitor=? AND createdAt>?',
        room,
        pid,
        visitor,
        since,
      )!
      if (attempts.n >= 6)
        throw new Failure(
          429,
          'CHECKOUT_LIMIT',
          'Too many checkouts for this pet. Try again in ten minutes.',
          true,
        )
      const orderId = this.addOrder(room, pid, visitor, b.grossSen, code, 'pending', ms)
      if (code)
        this.run(
          `INSERT INTO attributions(orderId,createdAt) SELECT ?,? WHERE EXISTS(SELECT 1 FROM events
          WHERE room=? AND projectId=? AND visitor=? AND type='relay_open' AND code=? AND accepted=1)`,
          orderId,
          now,
          room,
          pid,
          visitor,
          code,
        )
      this.bump(room, pid)
      return {
        room,
        result: { order: publicOrder(this.order(orderId)), project: this.project(room, pid) },
      }
    }
    if (group === 'orders' && id) {
      const o = this.order(id),
        room = o.room
      if (action === 'refund' && post) {
        fields(b, [])
        if (room !== own) denied()
        if (o.status === 'paid') {
          this.run("UPDATE orders SET status='refunded' WHERE id=?", id)
          this.run('INSERT INTO reversals VALUES(?,?,?)', id, o.netSen, now)
          this.bump(room, o.projectId)
        } else if (o.status !== 'refunded')
          throw new Failure(409, 'NOT_PAID', 'Only paid orders can be refunded.')
      } else {
        if (visitor !== o.visitor) denied()
        if (get && !action) return { room, result: { order: publicOrder(o) } }
        if (!post || action !== 'simulate') missing()
        fields(b, ['outcome'])
        if (!['paid', 'failed'].includes(b.outcome)) bad()
        if (o.status === 'pending') {
          this.run('UPDATE orders SET status=? WHERE id=?', b.outcome, id)
          this.bump(room, o.projectId)
        } else if (o.status !== b.outcome)
          throw new Failure(
            409,
            'ORDER_CLOSED',
            'Order already ' + o.status + '. Refresh the project.',
            true,
          )
      }
      return {
        room,
        result: { order: publicOrder(this.order(id)), project: this.project(room, o.projectId) },
      }
    }
    const room = own ?? denied()
    if (group === 'projects') {
      if (!id && get) return { room, result: { projects: this.list(room) } }
      if (!id && post) {
        fields(b, ['name', 'beneficiary', 'budgetNote', 'targetNetSen', 'pet'])
        const name = check(b.name, 40),
          beneficiary = check(b.beneficiary, 80),
          budgetNote = check(b.budgetNote, 240)
        if (beneficiary !== seeds[0].beneficiary) bad('Use the fictional demo beneficiary.')
        if (!Number.isSafeInteger(b.targetNetSen) || b.targetNetSen < 1 || b.targetNetSen > 1e7)
          bad('Choose a valid net goal.')
        const data: NewProject = {
          name,
          beneficiary,
          budgetNote,
          targetNetSen: b.targetNetSen,
          pet: pet(b.pet),
        }
        const pid = token()
        this.run('INSERT INTO projects(room,id,data) VALUES(?,?,?)', room, pid, JSON.stringify(data))
        return { room, result: { project: this.project(room, pid) } }
      }
      if (!id) missing()
      const p = this.project(room, id)
      if (!action && get) return { room, result: this.snapshot(room, id, visitor, null) }
      if (!action && method === 'PATCH') {
        fields(b, ['pet', 'revision'])
        if (b.revision !== p.revision) stale()
        const nextPet = pet(b.pet)
        const seed = seeds.find((s) => s.id === p.id)
        const note =
          seed && /^One week of (cat|dog) food\. Illustrative budget only\.$/.test(p.budgetNote)
            ? 'One week of ' + nextPet.species + ' food. Illustrative budget only.'
            : p.budgetNote
        this.run(
          "UPDATE projects SET data=json_set(data,'$.pet',json(?),'$.budgetNote',?),revision=revision+1 WHERE room=? AND id=?",
          JSON.stringify(nextPet),
          note,
          room,
          id,
        )
        return { room, result: { project: this.project(room, id) } }
      }
      if (action === 'orders' && get) {
        const orders = this.rows(
          'SELECT * FROM orders WHERE room=? AND projectId=? ORDER BY rowid DESC',
          room,
          id,
        ) as PrivateOrder[]
        return { room, result: { orders: orders.map(publicOrder), revision: p.revision } }
      }
      if (action === 'relays' && post) {
        fields(b, [])
        const shareCode = token()
        this.run('INSERT INTO shares VALUES(?,?,?,?)', shareCode, room, id, visitor)
        return { room, result: { shareCode, url: origin + '/r/' + shareCode } }
      }
      if (action === 'updates' && post) {
        fields(b, ['text'])
        const update = { id: token(), text: check(b.text, 500), createdAt: now }
        this.run('INSERT INTO updates VALUES(?,?,?,?,?)', update.id, room, id, update.text, now)
        return { room, result: { update } }
      }
    }
    if (path === '/metrics' && get) {
      const visits = this.one(
        `SELECT count(DISTINCT CASE WHEN accepted=1 THEN visitor END) visits,
        count(CASE WHEN accepted=0 THEN 1 END) filtered FROM events WHERE room=? AND type='relay_open'`,
        room,
      )
      const amounts = this.one(
        `SELECT count(DISTINCT o.visitor) started,
        count(DISTINCT CASE WHEN o.status='paid' THEN o.visitor END) donors,
        count(CASE WHEN o.status='paid' THEN 1 END) orders,
        coalesce(sum(CASE WHEN o.status IN ('paid','refunded') THEN o.grossSen END),0) grossSen,
        coalesce(sum(CASE WHEN o.status IN ('paid','refunded') THEN o.feeSen END),0) feeSen,
        coalesce(sum(r.reversedNetSen),0) reversedSen,
        coalesce(sum(CASE WHEN o.status='paid' THEN o.netSen END),0) netSen
        FROM orders o JOIN attributions t ON t.orderId=o.id LEFT JOIN reversals r ON r.orderId=o.id
        WHERE o.room=?`,
        room,
      )
      return { room, result: { ...visits, ...amounts } }
    }
    return missing()
  }
}
