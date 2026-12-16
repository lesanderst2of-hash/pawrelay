// Produce a de-identified, repeatable trace for the walkthrough. All values are from the actual ledger.
import { Ledger, token } from '../api/store.ts'
import { predict } from '../ml/export/predict.ts'
import { rank, unavailable } from '../web/src/ranking.ts'
import milo from '../contracts/milo.json' with { type: 'json' }
import assert from 'node:assert/strict'
const db = new Ledger(':memory:')
function request(visitor: string, path: string, body?: object, method = body ? 'POST' : 'GET') {
  return db.handle({
    visitor,
    path,
    body: body ?? {},
    method,
    key: token(),
    origin: 'http://localhost',
    preview: false,
  })
}
const a = (p: string, b?: object) => request('demo-a', p, b)
const b = (p: string, body?: object) => request('demo-b', p, body)
const { projects } = a('/demos', {})
const detail = projects.find((p: { id: string }) => p.id === 'milo')
const { project: fresh } = a('/projects', {
  name: 'Fig',
  pet: { ...milo.pet, ageMonths: 1, size: 'medium' },
  beneficiary: milo.beneficiary,
  budgetNote: 'One week of food.',
  targetNetSen: 7000,
})
function example(p: typeof fresh) {
  const list = [...projects, p]
  return {
    age: p.pet.ageMonths,
    risk: predict(p.pet).riskP,
    position: rank(list, predict).items.findIndex((r) => r.p.id === p.id) + 1,
    byViews: rank(list, () => unavailable).items.findIndex((r) => r.p.id === p.id) + 1,
  }
}
const { project: older } = request(
  'demo-a',
  '/projects/' + fresh.id,
  { pet: { ...fresh.pet, ageMonths: 42 }, revision: fresh.revision },
  'PATCH',
)
const before = example(fresh),
  after = example(older)
assert.deepEqual([before.position, after.position, before.byViews, after.byViews], [4, 1, 1, 1])
const first = a('/orders', { projectId: 'milo', grossSen: 1000, revision: detail.revision }).order
const route = '/orders/' + first.id + '/simulate'
const net = a(route, { outcome: 'paid' }).project.netSen
for (let i = 0; i < 10; i++) assert.equal(a(route, { outcome: 'paid' }).project.netSen, net)
const { shareCode } = a('/projects/milo/relays', {})
const p = b('/relays/' + shareCode).project
b('/events', { type: 'relay_open', eventId: token(), projectId: 'milo', shareCode })
const second = b('/orders', {
  projectId: 'milo',
  grossSen: p.fillGrossSen,
  revision: p.revision,
  shareCode,
}).order
const result = b('/orders/' + second.id + '/simulate', { outcome: 'paid' }).project
const credit = a('/metrics')
assert.equal(result.netSen, 7000)
const back = a('/orders/' + second.id + '/refund', {}).project
assert.equal(back.netSen, 6090)
assert.equal(a('/metrics').netSen, 0)
console.log(
  JSON.stringify(
    {
      mode: 'fictional',
      before,
      after,
      milo: detail.netSen,
      a: { gross: first.grossSen, fee: first.feeSen, net: first.netSen, total: net },
      replays: 10,
      b: { gross: second.grossSen, fee: second.feeSen, net: second.netSen, total: result.netSen },
      credit,
      refund: back.netSen,
    },
    null,
    2,
  ),
)
db.db.close()
