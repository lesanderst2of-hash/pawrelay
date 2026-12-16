import { DatabaseSync } from 'node:sqlite'
import { resolve } from 'node:path'
const db = new DatabaseSync(resolve(process.env.PAW_DATA || '.data', 'pawrelay.sqlite'), {
  readOnly: true,
})
const day = new Date().toISOString().slice(0, 10)
const list = db.prepare('SELECT * FROM daily_usage WHERE day=? ORDER BY mode')
const rows = []
for (let i = 13; i >= 0; i--) {
  const date = new Date(Date.parse(day) - i * 86400000).toISOString().slice(0, 10)
  const records = list.all(date)
  rows.push(...(records.length ? records : [{ day: date, mode: 'missing' }]))
}
console.log(
  JSON.stringify(
    {
      endUTC: day,
      method:
        'Process CPU elapsed per request may overlap. DB rows are returned and changed, not cloud billing units. Missing means no recorded request.',
      rows,
    },
    null,
    2,
  ),
)
db.close()
