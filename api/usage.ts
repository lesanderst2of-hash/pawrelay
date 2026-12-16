import { type Ledger } from './store.ts'
import { type ServerResponse } from 'node:http'

export function usageLogger(ledger: Ledger, mode: 'demo' | 'trial' | 'load') {
  const db = ledger.db
  const day = () => new Date().toISOString().slice(0, 10)
  const record = db.prepare(`INSERT INTO daily_usage
  (day,mode,requests,cpuMicros,rowsReturned,rowsChanged,imageBytes,dbBytes,errors,lastSeen)
   VALUES(?,?,?,?,?,?,?,?,?,?) ON CONFLICT(day,mode) DO UPDATE SET
   requests=requests+excluded.requests,cpuMicros=cpuMicros+excluded.cpuMicros,
   rowsReturned=rowsReturned+excluded.rowsReturned,rowsChanged=rowsChanged+excluded.rowsChanged,
   imageBytes=imageBytes+excluded.imageBytes,dbBytes=excluded.dbBytes,errors=errors+excluded.errors,lastSeen=excluded.lastSeen`)
  const size = () =>
    Number(db.prepare('PRAGMA page_size').get()!.page_size) *
    Number(db.prepare('PRAGMA page_count').get()!.page_count)
  const changes = db.prepare('SELECT total_changes() AS n')
  function start(res: ServerResponse) {
    let cpu = process.cpuUsage(),
      rows = 0,
      changed = 0
    function track<T>(f: () => T) {
      const before = Number(changes.get()!.n),
        n = ledger.returned
      try {
        return f()
      } finally {
        rows += ledger.returned - n
        changed += Number(changes.get()!.n) - before
      }
    }
    res.once('finish', () => {
      if (!db.isOpen) return
      const elapsed = process.cpuUsage(cpu)
      const imageBytes =
        res.req.method !== 'HEAD' && String(res.getHeader('Content-Type')).startsWith('image/')
          ? Number(res.getHeader('Content-Length') || 0)
          : 0
      try {
        record.run(
          day(),
          mode,
          1,
          elapsed.system + elapsed.user,
          rows,
          changed,
          imageBytes,
          size(),
          Number(res.statusCode >= 400),
          new Date().toISOString(),
        )
      } catch {
        console.warn('Usage summary not recorded.')
      }
    })
    return track
  }
  function recent() {
    const today = day()
    const from = new Date(Date.parse(today) - 13 * 86400000).toISOString().slice(0, 10)
    const days = db
      .prepare('SELECT * FROM daily_usage WHERE day>=? AND day<=? AND mode=? ORDER BY day DESC')
      .all(from, today, mode)
    return { from, today, mode, days }
  }
  return { start, recent }
}
