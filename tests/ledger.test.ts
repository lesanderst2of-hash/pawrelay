import { test, type TestContext } from 'node:test'
import { strict as assert } from 'node:assert'
import { once } from 'node:events'
import { mkdtempSync, rmSync } from 'node:fs'
import { request as httpRequest } from 'node:http'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { Ledger, token } from '../api/store.ts'
import { bindAddress, serve } from '../api/server.ts'
import { net, fill } from '../contracts/money.ts'
import milo from '../contracts/milo.json' with { type: 'json' }
import type { Project } from '../contracts/v1.ts'

async function setup(t: TestContext) {
  let time = Date.now()
  const ledger = new Ledger(':memory:', () => time)
  const server = serve(ledger)
  server.listen(0, '127.0.0.1')
  await once(server, 'listening')
  t.after(() => server.close())
  const address = server.address()
  assert.ok(address && typeof address === 'object')
  const base = 'http://127.0.0.1:' + address.port + '/api/v1'
  function client() {
    let cookie = ''
    return async (
      path: string,
      b?: object,
      expected = 200,
      k = token(),
      method = b ? 'POST' : 'GET',
    ) => {
      const res = await fetch(base + path, {
        method,
        headers: { cookie, 'Content-Type': 'application/json', 'Idempotency-Key': k },
        body: b ? JSON.stringify(b) : undefined,
      })
      cookie = res.headers.get('set-cookie')?.split(';')[0] ?? cookie
      const json = (await res.json()) as any
      assert.equal(
        res.status,
        expected,
        path + ' ' + (json.error ? JSON.stringify(json.error) : res.status),
      )
      if (expected !== 200) assert.ok(json.error.code)
      return json
    }
  }
  const a = client(),
    b = client(),
    c = client()
  const demo = await a('/demos', {})
  const start = demo.projects[0]
  const reserve = (p: Project, grossSen: number, shareCode?: string) => ({
    projectId: p.id,
    grossSen,
    revision: p.revision,
    shareCode,
  })
  async function donate() {
    const { order } = await a('/orders', reserve(start, 1000))
    return a('/orders/' + order.id + '/simulate', { outcome: 'paid' })
  }
  return {
    a,
    b,
    c,
    ledger,
    demo,
    start,
    reserve,
    donate,
    advance: () => {
      time += 600001
    },
  }
}

test('A04 · integer fees and smallest possible exact quote', () => {
  assert.equal(fill(0), null)
  for (let i = 1; i <= 100000; i++) {
    const g = fill(i)!
    assert.equal(net(g), i)
    assert.ok(net(g - 1) < i)
  }
})
test('A04 · seeded receipts, retry keys, replay ten times after refresh', async (t) => {
  const { a, demo, start, reserve } = await setup(t)
  assert.equal(demo.projects.length, 8)
  assert.deepEqual(start, milo as Project)
  assert.equal((await a('/projects/milo/orders')).orders.length, 6)
  const pay = reserve(start, 1000)
  const { order, project } = await a('/orders', pay, 200, 'hold-one')
  assert.equal(project.reservedNetSen, 870)
  assert.equal(order.feeSen, 130)
  assert.equal((await a('/orders', pay, 200, 'hold-one')).order.id, order.id)
  await a('/orders', { ...pay, grossSen: 500 }, 409, 'hold-one')
  await a('/orders', pay, 409)
  const route = '/orders/' + order.id + '/simulate'
  await a(route, { outcome: 'paid', netSen: 5000 }, 400)
  const result = await a(route, { outcome: 'paid' }, 200, 'paid')
  assert.equal(result.project.netSen, 6090)
  assert.equal(result.project.fillGrossSen, 1041)
  for (let i = 0; i < 10; i++)
    assert.deepEqual(await a(route, { outcome: 'paid' }, 200, i % 2 ? 'paid' : token()), result)
  assert.equal((await a('/projects/milo/orders')).orders.length, 7)
  assert.equal((await a('/demos', {})).projects[0].netSen, 6090)
})
test('A05/A06 · two independent relay visitors compete, refund, attribution, reset isolation', async (t) => {
  const { a, b, c, demo, ledger, donate, reserve } = await setup(t)
  const { project } = await donate()
  const { shareCode } = await a('/projects/milo/relays', {})
  const relay = '/relays/' + shareCode
  const other = await c('/demos', {})
  const open = async (visit: typeof a) =>
    visit('/events', { eventId: token(), type: 'relay_open', projectId: 'milo', shareCode })
  assert.equal((await a(relay)).project.netSen, 6090)
  assert.equal((await open(a)).accepted, false)
  for (const visit of [b, c]) {
    assert.equal((await visit(relay)).project.netSen, 6090)
    assert.equal((await open(visit)).accepted, true)
    assert.equal((await open(visit)).accepted, false)
  }
  await b('/projects/milo/orders', undefined, 403)
  await b('/projects/milo/updates', { text: 'wrong' }, 403)
  await b('/projects/milo', { revision: project.revision, pet: milo.pet }, 403, token(), 'PATCH')
  await b('/demos/' + demo.demoId + '/reset', {}, 403)
  await b('/orders', reserve(project, 1042, shareCode), 409)
  const pay = reserve(project, 1041, shareCode)
  const race = await Promise.allSettled([b('/orders', pay), c('/orders', pay)])
  assert.equal(race.filter((r) => r.status === 'fulfilled').length, 1)
  const index = race.findIndex((r) => r.status === 'fulfilled')
  const { order } = (race[index] as PromiseFulfilledResult<any>).value
  assert.match((race[1 - index] as PromiseRejectedResult).reason.message, /STALE_QUOTE/)
  const winner = [b, c][index],
    loser = [c, b][index]
  await loser('/orders/' + order.id, undefined, 403)
  const held = (await a('/projects/milo')).project
  assert.equal(held.reservedNetSen, 910)
  assert.equal(held.status, 'open')
  assert.equal(held.fillGrossSen, null)
  const { project: done } = await winner('/orders/' + order.id + '/simulate', { outcome: 'paid' })
  assert.equal(done.netSen, 7000)
  assert.equal(done.status, 'funded')
  assert.equal(order.feeSen, 131)
  assert.equal((await a('/metrics')).netSen, 910)
  assert.equal((await a('/metrics')).visits, 2)
  await winner('/orders/' + order.id + '/refund', {}, 403)
  for (let i = 0; i < 2; i++)
    assert.equal((await a('/orders/' + order.id + '/refund', {})).project.netSen, 6090)
  assert.equal(ledger.one('SELECT count(*) n FROM reversals')!.n, 1)
  assert.equal((await a('/metrics')).donors, 0)
  assert.equal((await b(relay)).project.fillGrossSen, 1041)
  const update = 'Test <script> example'
  await a('/projects/milo/updates', { text: update })
  assert.equal((await b(relay)).updates[0].text, update)
  const reset = await a('/demos/' + demo.demoId + '/reset', {})
  assert.deepEqual(reset.projects[0], milo)
  assert.equal((await c('/demos', {})).demoId, other.demoId)
  await b(relay, undefined, 404)
})
test('A05 · failed and expired reservations release once, late confirmations rejected', async (t) => {
  const { a, start, reserve, advance, ledger } = await setup(t)
  let r = await a('/orders', reserve(start, 1938))
  r = await a('/orders/' + r.order.id + '/simulate', { outcome: 'failed' })
  assert.equal(r.project.availableNetSen, 1780)
  r = await a('/orders', reserve(r.project, 1938))
  advance()
  await a('/orders/' + r.order.id + '/simulate', { outcome: 'paid' }, 409)
  assert.equal(ledger.order(r.order.id).status, 'expired')
  assert.equal((await a('/orders/' + r.order.id)).order.status, 'expired')
  assert.equal((await a('/projects/milo')).project.availableNetSen, 1780)
})
test('A01 · new pet validation, modification, stale edits, daily impressions', async (t) => {
  const { a } = await setup(t)
  const data = {
    name: 'Bao',
    pet: milo.pet,
    beneficiary: milo.beneficiary,
    budgetNote: 'Test',
    targetNetSen: 2000,
  }
  for (const pet of [
    { ...milo.pet, ageMonths: 361 },
    { ...milo.pet, species: 'owl' },
    { ...milo.pet, ageMonths: 0.5 },
  ]) {
    await a('/projects', { ...data, pet }, 400)
  }
  const { project } = await a('/projects', data)
  const path = '/projects/' + project.id
  const req = { pet: { ...milo.pet, species: 'dog', ageMonths: 0 }, revision: 1 }
  assert.equal((await a(path, req, 200, token(), 'PATCH')).project.pet.species, 'dog')
  await a(path, req, 409, token(), 'PATCH')
  for (let i = 0; i < 2; i++)
    await a('/events', { eventId: token(), projectId: project.id, type: 'impression' })
  assert.equal((await a(path)).project.views7d, 1)
})
test('SQLite persists after process restart', (t) => {
  const dir = mkdtempSync(join(tmpdir(), 'pr-test-'))
  t.after(() => rmSync(dir, { force: true, recursive: true }))
  const filename = join(dir, 'data.db')
  let db = new Ledger(filename)
  const req = (path: string, body: object) =>
    db.handle({
      path,
      method: 'POST',
      body,
      key: token(),
      origin: 'http://localhost',
      visitor: 'q',
      preview: false,
    })
  req('/demos', {})
  const { order } = req('/orders', { projectId: 'milo', revision: 1, grossSen: 1000 })
  req('/orders/' + order.id + '/simulate', { outcome: 'paid' })
  db.db.close()
  db = new Ledger(filename)
  assert.equal(req('/demos', {}).projects[0].netSen, 6090)
  db.db.close()
})

test('A06 · retrying a tracked event does not create new credit or change the original result', async (t) => {
  const { a, ledger } = await setup(t)
  const event = { eventId: token(), projectId: 'milo', type: 'impression' }
  assert.deepEqual(await a('/events', event, 200, 'view'), { accepted: true })
  assert.deepEqual(await a('/events', event, 200, 'view'), { accepted: true })
  assert.equal(
    (await a('/events', { ...event, type: 'detail_view' }, 409, 'view')).error.code,
    'KEY_REUSED',
  )
  assert.deepEqual(await a('/events', event), { accepted: false })
  assert.equal(ledger.one('SELECT COUNT(*) AS n FROM events WHERE eventId=?', event.eventId)!.n, 1)
})
test('A01 · new cat and dog, no image, no client budget change, simulated receipt', async (t) => {
  const { a, reserve } = await setup(t)
  for (const [species, ageMonths] of [
    ['cat', 0],
    ['dog', 360],
  ] as const) {
    const data = {
      name: 'Nova',
      pet: { ...milo.pet, species, ageMonths },
      beneficiary: milo.beneficiary,
      budgetNote: 'Food',
      targetNetSen: 2000,
    }
    const { project } = await a('/projects', data)
    await a(
      '/projects/' + project.id,
      { pet: data.pet, revision: project.revision, targetNetSen: 9000 },
      400,
      token(),
      'PATCH',
    )
    const { order } = await a('/orders', reserve(project, 1000))
    const done = await a('/orders/' + order.id + '/simulate', { outcome: 'paid' })
    assert.equal(done.project.netSen, 870)
    assert.equal(done.project.remainingNetSen, 1130)
  }
})

test('A08 · request aggregates omit private fields and include database activity', async (t) => {
  const { a } = await setup(t)
  await a('/projects/milo')
  const report = await a('/usage')
  assert.equal(report.mode, 'demo')
  const [row] = report.days
  assert.ok(row.requests >= 2 && row.rowsChanged > 0 && row.rowsReturned > 0 && row.dbBytes > 0)
  assert.doesNotMatch(JSON.stringify(report), /visitor|shareCode|milo|petId|cookie/i)
})
test('A06 · simulated two-session trial: open, complete, refund, then contribute again over the same link', async (t) => {
  const { a, b, donate, reserve } = await setup(t)
  const { project } = await donate()
  const { shareCode } = await a('/projects/milo/relays', {})
  const link = '/relays/' + shareCode
  await b(link)
  await b('/events', { eventId: token(), projectId: 'milo', shareCode, type: 'relay_open' })
  let p = project
  for (let i = 0; i < 2; i++) {
    const { order } = await b('/orders', reserve(p, p.fillGrossSen, shareCode))
    await b('/orders/' + order.id + '/simulate', { outcome: 'paid' })
    assert.equal((await a('/metrics')).netSen, 910)
    if (i === 0) {
      await a('/orders/' + order.id + '/refund', {})
      p = (await b(link)).project
      assert.equal(p.status, 'open')
    }
  }
  assert.equal((await a('/metrics')).donors, 1)
})
test('A04/A06 · relay credit needs an accepted open before the order; late open, refund, reset', async (t) => {
  const { a, b, c, demo, ledger, reserve } = await setup(t)
  const { shareCode } = await a('/projects/milo/relays', {})
  const link = '/relays/' + shareCode
  const open = (v: typeof a) =>
    v('/events', { eventId: token(), type: 'relay_open', projectId: 'milo', shareCode })
  const give = async (v: typeof a) => {
    const { project } = await v(link)
    const { order } = await v('/orders', reserve(project, 1000, shareCode))
    await v('/orders/' + order.id + '/simulate', { outcome: 'paid' })
    return order
  }
  const stats = async () => {
    const m = await a('/metrics')
    return [m.visits, m.donors, m.orders, m.netSen]
  }
  assert.equal((await open(b)).accepted, true)
  const ok = await give(b)
  assert.deepEqual(await stats(), [1, 1, 1, 870])
  await give(c)
  assert.equal((await open(c)).accepted, true)
  assert.deepEqual(await stats(), [2, 1, 1, 870])
  await a('/orders/' + ok.id + '/refund', {})
  assert.deepEqual(await stats(), [2, 0, 0, 0])
  assert.equal(ledger.one('SELECT count(*) n FROM attributions')!.n, 1)
  await a('/demos/' + demo.demoId + '/reset', {})
  assert.equal(ledger.one('SELECT count(*) n FROM attributions')!.n, 0)
  assert.deepEqual(await stats(), [0, 0, 0, 0])
})

test('A06 · same-millisecond open after reservation never back-credits that order', async (t) => {
  const { a, b, ledger, reserve } = await setup(t)
  const { shareCode } = await a('/projects/milo/relays', {})
  const link = '/relays/' + shareCode
  const { order } = await b('/orders', reserve((await b(link)).project, 1000, shareCode))
  const ev = { eventId: token(), type: 'relay_open', projectId: 'milo', shareCode }
  assert.equal((await b('/events', ev)).accepted, true)
  await b('/orders/' + order.id + '/simulate', { outcome: 'paid' })
  const e = ledger.one("SELECT createdAt FROM events WHERE type='relay_open'")!
  assert.equal(e.createdAt, ledger.order(order.id).createdAt)
  let m = await a('/metrics')
  assert.deepEqual([m.visits, m.donors, m.orders, m.netSen], [1, 0, 0, 0])
  const r = await b('/orders', reserve((await b(link)).project, 1000, shareCode))
  await b('/orders/' + r.order.id + '/simulate', { outcome: 'paid' })
  m = await a('/metrics')
  assert.deepEqual([m.donors, m.orders, m.netSen], [1, 1, 870])
})

test('A04 · legacy DB backfill credits only opens strictly before the order', (t) => {
  const dir = mkdtempSync(join(tmpdir(), 'pr-attr-'))
  t.after(() => rmSync(dir, { force: true, recursive: true }))
  const file = join(dir, 'data.db')
  let ms = Date.parse('2026-12-10T00:00:00.000Z')
  let db = new Ledger(file, () => ms)
  const req = (visitor: string, path: string, body: object, method = 'POST') =>
    db.handle({ path, method, body, key: token(), origin: 'http://localhost', visitor, preview: false })
  req('owner', '/demos', {})
  const { shareCode } = req('owner', '/projects/milo/relays', {})
  const open = (v: string) =>
    req(v, '/events', { eventId: token(), type: 'relay_open', projectId: 'milo', shareCode })
  const pay = (v: string) => {
    const { project } = req(v, '/relays/' + shareCode, {}, 'GET')
    const { order } = req(v, '/orders', {
      projectId: 'milo',
      grossSen: 1000,
      revision: project.revision,
      shareCode,
    })
    req(v, '/orders/' + order.id + '/simulate', { outcome: 'paid' })
  }
  open('early')
  ms += 1
  pay('early')
  pay('late')
  open('late')
  db.db.exec('DELETE FROM attributions; PRAGMA user_version = 2')
  db.db.close()
  db = new Ledger(file, () => ms)
  const m = req('owner', '/metrics', {}, 'GET')
  assert.deepEqual([m.visits, m.donors, m.orders, m.netSen], [2, 1, 1, 870])
  assert.equal(db.one('SELECT count(*) n FROM attributions')!.n, 1)
  db.db.close()
})

test('Studio · editing the species corrects the seed budget and leaves the money alone', async (t) => {
  const { a, start } = await setup(t)
  const { project: p } = await a(
    '/projects/milo',
    { pet: { ...start.pet, species: 'dog' }, revision: start.revision },
    200,
    token(),
    'PATCH',
  )
  assert.match(p.budgetNote, /dog food/)
  assert.equal(p.netSen, 5220)
})
test('Studio · production build serves calibration as PNG, HEAD returns metadata without egress', async (t) => {
  const ledger = new Ledger(':memory:')
  const server = serve(ledger)
  server.listen(0, '127.0.0.1')
  await once(server, 'listening')
  t.after(() => server.close())
  const address = server.address()
  assert.ok(address && typeof address === 'object')
  const base = 'http://127.0.0.1:' + address.port
  const path = base + '/calibration.png'
  const head = await fetch(path, { method: 'HEAD' })
  assert.equal(head.headers.get('content-type'), 'image/png')
  assert.ok(Number(head.headers.get('content-length')) > 500)
  const res = await fetch(path)
  const data = new Uint8Array(await res.arrayBuffer())
  assert.equal(data.length, Number(head.headers.get('content-length')))
  assert.deepEqual([...data.slice(0, 4)], [137, 80, 78, 71])
  const usage = (await (await fetch(base + '/api/v1/usage')).json()) as {
    days: { imageBytes: number }[]
  }
  assert.equal(usage.days[0].imageBytes, data.length)
})
test('Storage · refuse to downgrade a future schema', (t) => {
  const dir = mkdtempSync(join(tmpdir(), 'pawrelay-version-'))
  t.after(() => rmSync(dir, { recursive: true, force: true }))
  const file = join(dir, 'version.sqlite')
  const ledger = new Ledger(file)
  ledger.db.exec('PRAGMA user_version = 4')
  ledger.db.close()
  assert.throws(() => new Ledger(file), /newer than this build/)
})

test('Relay funnel · exclude unrelated events and reconcile gross, fee, refund', async (t) => {
  const { a, b, reserve } = await setup(t)
  const { shareCode } = await a('/projects/milo/relays', {})
  const send = (type: string) => b('/events', { eventId: token(), type, projectId: 'milo', shareCode })
  await send('impression')
  await send('impression')
  await send('relay_open')
  await send('relay_open')
  const stats = async () => {
    const m = await a('/metrics')
    return [m.visits, m.started, m.donors, m.grossSen, m.feeSen, m.reversedSen, m.netSen, m.filtered]
  }
  assert.deepEqual(await stats(), [1, 0, 0, 0, 0, 0, 0, 1])
  for (const result of ['failed', 'paid'] as const) {
    const { project } = await b('/relays/' + shareCode)
    const { order } = await b('/orders', reserve(project, 1000, shareCode))
    assert.deepEqual(await stats(), [1, 1, 0, 0, 0, 0, 0, 1])
    await b('/orders/' + order.id + '/simulate', { outcome: result })
    if (result === 'paid') {
      assert.deepEqual(await stats(), [1, 1, 1, 1000, 130, 0, 870, 1])
      await a('/orders/' + order.id + '/refund', {})
      assert.deepEqual(await stats(), [1, 1, 0, 1000, 130, 870, 0, 1])
    }
  }
})
test('Reservation throttle · across links, retries, isolation and recovery', async (t) => {
  const { a, b, c, advance, reserve } = await setup(t)
  const hold = async (client: typeof b, status = 200) => {
    const { shareCode } = await a('/projects/milo/relays', {})
    const { project } = await client('/relays/' + shareCode)
    const input = reserve(project, 500, shareCode),
      key = token()
    const response = await client('/orders', input, status, key)
    if (status !== 200) return
    const again = await client('/orders', input, 200, key)
    assert.equal(response.order.id, again.order.id)
    await client('/orders/' + response.order.id + '/simulate', { outcome: 'failed' })
  }
  for (let i = 0; i < 6; i++) await hold(b)
  await hold(b, 429)
  await hold(c)
  advance()
  await hold(b)
})

test('Server · opt-in RFC1918 LAN origin rejects public IPs, wrong Host/Origin, and omits Secure on HTTP', async (t) => {
  for (const bad of [
    'http://8.8.8.8:4321',
    'http://0.0.0.0:4321',
    'http://pawrelay.example.org:4321',
    'https://192.168.1.25:4321',
    'http://192.168.1.25:4321/demo',
    'http://172.32.0.1:4321',
  ]) {
    const l = new Ledger(':memory:')
    t.after(() => l.db.close())
    assert.throws(() => serve(l, '', 'trial', bad))
  }
  const both = new Ledger(':memory:')
  t.after(() => both.db.close())
  assert.throws(() => serve(both, 'https://pawrelay.example.org', 'trial', 'http://192.168.1.25:4321'))

  const callRaw = (port: number, method: string, path: string, headers: Record<string, string>, body?: object) =>
    new Promise<{ status: number; headers: Record<string, any>; json: any }>((resolvePromise, reject) => {
      const payload = body === undefined ? undefined : JSON.stringify(body)
      const req = httpRequest(
        {
          host: '127.0.0.1',
          port,
          method,
          path,
          headers: payload
            ? { 'Content-Type': 'application/json', 'Content-Length': Buffer.byteLength(payload), ...headers }
            : headers,
        },
        (res) => {
          const chunks: Buffer[] = []
          res.on('data', (c) => chunks.push(c))
          res.on('end', () =>
            resolvePromise({
              status: res.statusCode ?? 0,
              headers: res.headers,
              json: JSON.parse(Buffer.concat(chunks).toString('utf8')),
            }),
          )
        },
      )
      req.on('error', reject)
      if (payload) req.write(payload)
      req.end()
    })

  // Default server without lanBase continues to block LAN Host headers
  const defaultSrv = serve(new Ledger(':memory:'))
  defaultSrv.listen(0, '127.0.0.1')
  await once(defaultSrv, 'listening')
  t.after(() => defaultSrv.close())
  const defaultPort = (defaultSrv.address() as { port: number }).port
  const blockedDefault = await callRaw(defaultPort, 'GET', '/api/v1/health', { Host: '192.168.1.25:' + defaultPort })
  assert.equal(blockedDefault.status, 403)
  assert.equal(blockedDefault.json.error.code, 'HOST')

  // Opt-in LAN server allows only its exact RFC1918 origin + local loopback
  const lanOrigin = 'http://192.168.1.25:4321'
  const lanSrv = serve(new Ledger(':memory:'), '', 'trial', lanOrigin)
  lanSrv.listen(0, '127.0.0.1')
  await once(lanSrv, 'listening')
  t.after(() => lanSrv.close())
  const lanPort = (lanSrv.address() as { port: number }).port

  const loopback = await callRaw(lanPort, 'GET', '/api/v1/health', { Host: 'localhost:4321' })
  assert.equal(loopback.status, 403)
  const wrongHost = await callRaw(lanPort, 'GET', '/api/v1/health', { Host: '192.168.1.99:4321' })
  assert.equal(wrongHost.status, 403)
  assert.equal(wrongHost.json.error.code, 'HOST')

  const wrongOrigin = await callRaw(
    lanPort,
    'POST',
    '/api/v1/demos',
    { Host: '192.168.1.25:4321', Origin: 'http://192.168.1.99:4321', 'Idempotency-Key': 'lan-bad-origin' },
    {},
  )
  assert.equal(wrongOrigin.status, 403)
  assert.equal(wrongOrigin.json.error.code, 'ORIGIN')

  const okDemo = await callRaw(
    lanPort,
    'POST',
    '/api/v1/demos',
    { Host: '192.168.1.25:4321', Origin: lanOrigin, 'Idempotency-Key': 'lan-ok-demo' },
    {},
  )
  assert.equal(okDemo.status, 200)
  const setCookie = String(okDemo.headers['set-cookie']?.[0] || '')
  assert.ok(setCookie.includes('HttpOnly') && setCookie.includes('SameSite=Strict'))
  assert.ok(!setCookie.includes('Secure'), 'Plain HTTP LAN session must omit Secure flag so phones persist cookie')

  const cookie = setCookie.split(';')[0]
  const relay = await callRaw(
    lanPort,
    'POST',
    '/api/v1/projects/milo/relays',
    { Host: '192.168.1.25:4321', Origin: lanOrigin, Cookie: cookie, 'Idempotency-Key': 'lan-relay' },
    {},
  )
  assert.equal(relay.status, 200)
  assert.ok(relay.json.url.startsWith(lanOrigin + '/r/'))
})

test('LAN binding selects only the configured interface and checks the port', () => {
  assert.equal(bindAddress('', 4321), '127.0.0.1')
  for (const ip of ['172.16.0.1', '172.31.255.254', '10.1.2.3', '192.168.10.1'])
    assert.equal(bindAddress('http://' + ip + ':4321', 4321), ip)
  assert.throws(() => bindAddress('http://192.168.10.1:4321', 4317))
  assert.throws(() => bindAddress('http://172.15.255.255:4321', 4321))
})

test('Recover a pending checkout only for its session, project and exact relay', async (t) => {
  const { a, b, c, start, reserve, advance } = await setup(t)
  const first = (await a('/projects/milo/relays', {})).shareCode
  const other = (await a('/projects/milo/relays', {})).shareCode
  const hold = await b('/orders', reserve(start, 500, first))
  const read = () => b('/relays/' + first)
  const recovered = await read()
  assert.deepEqual(recovered.pendingOrder, hold.order)
  assert.equal(recovered.pendingOrder.visitor, undefined)
  assert.equal((await c('/relays/' + first)).pendingOrder, undefined)
  assert.equal((await b('/relays/' + other)).pendingOrder, undefined)
  assert.equal((await a('/projects/milo')).pendingOrder, undefined)
  const clash = await b('/orders', reserve(recovered.project, 500, first), 409)
  assert.equal(clash.error.code, 'CHECKOUT_PENDING')
  const mine = await a('/orders', reserve(recovered.project, 500))
  assert.deepEqual((await a('/projects/milo')).pendingOrder, mine.order)
  await a('/orders/' + mine.order.id + '/simulate', { outcome: 'failed' })
  assert.equal((await a('/projects/milo')).pendingOrder, undefined)
  advance()
  const expired = await read()
  assert.equal(expired.pendingOrder, undefined)
  assert.equal(expired.project.reservedNetSen, 0)
  const next = await b('/orders', reserve(expired.project, 500, first))
  await b('/orders/' + next.order.id + '/simulate', { outcome: 'paid' })
  assert.equal((await read()).pendingOrder, undefined)
})

test('Replaying the same key after expiry or refund reflects the current ledger without a new hold', async (t) => {
  const { a, start, advance, reserve } = await setup(t)
  const first = reserve(start, 1000)
  const held = await a('/orders', first, 200, 'interrupted')
  advance()
  const expired = await a('/orders', first, 200, 'interrupted')
  assert.equal(expired.order.id, held.order.id)
  assert.equal(expired.order.status, 'expired')
  assert.equal(expired.order.expiresAt, held.order.expiresAt)
  assert.equal(expired.project.reservedNetSen, 0)
  const next = reserve(expired.project, 500)
  const { order } = await a('/orders', next, 200, 'again')
  const path = '/orders/' + order.id + '/simulate'
  await a(path, { outcome: 'paid' }, 200, 'confirmed')
  await a('/orders/' + order.id + '/refund', {})
  const retry = await a(path, { outcome: 'paid' }, 200, 'confirmed')
  assert.equal(retry.order.status, 'refunded')
  assert.equal(retry.project.netSen, start.netSen)
  assert.equal((await a('/orders', next, 200, 'again')).order.status, 'refunded')
  assert.equal((await a('/projects/milo/orders')).orders.length, 8)
})
