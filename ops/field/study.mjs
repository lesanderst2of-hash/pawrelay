// Only fixed choices and counts survive a session. No URLs, profile names or cookies.
import { createHash } from 'node:crypto'
import { readFileSync, readdirSync, existsSync, writeFileSync, renameSync } from 'node:fs'
import { join } from 'node:path'
export function fingerprint(root) {
  const hash = createHash('sha256')
  function walk(path) {
    for (const item of readdirSync(join(root, path), { withFileTypes: true }).sort((a,b) => a.name.localeCompare(b.name,'en'))) {
      if (item.name.startsWith('.')) continue
      const rel = join(path, item.name)
      if (item.isDirectory()) walk(rel)
      else if (item.isFile()) hash.update(rel).update(readFileSync(join(root, rel)))
    }
  }
  for (const folder of ['api','contracts','dist']) walk(folder)
  return hash.update(readFileSync(join(root,'design/participant-card.en.md'))).digest('hex').slice(0,16)
}
export const reasons = [
  ['FILTER'], ['QUOTE','CONFIRM'], ['ENTRY','PREVIEW','CARD'], ['AMOUNT','CONFIRM','STALE'],
]
export function evidence(ledger) {
  const d = ledger.db
  const room = d.prepare('SELECT id, owner FROM demos ORDER BY rowid LIMIT 1').get()
  if (!room) return { visits:0, started:0, donors:0, netSen:0, filtered:0, matched:false }
  const { visits, started, donors, netSen, filtered } = ledger.handle({
    visitor: room.owner, path:'/metrics', method:'GET', body:{}, preview:false, key:'', origin:'http://127.0.0.1',
  })
  // Both contributions must be active and on the same pet. A preview cannot earn credit.
  const done = d.prepare(`SELECT 1 FROM orders a JOIN orders b
    ON b.room=a.room AND b.projectId=a.projectId AND b.rowid>a.rowid
    JOIN attributions t ON t.orderId=b.id
    JOIN projects p ON p.room=a.room AND p.id=a.projectId
    WHERE a.room=? AND a.visitor=? AND a.shareCode IS NULL AND a.status='paid'
    AND b.status='paid' AND b.visitor<>a.visitor
    AND (SELECT SUM(o.netSen) FROM orders o WHERE o.room=p.room AND o.projectId=p.id
      AND o.status='paid')=json_extract(p.data,'$.targetNetSen') LIMIT 1`).get(room.id,room.owner)
  return { visits, started, donors, netSen, filtered, matched: !!done && visits===1 && donors===1 && netSen>0 }
}
export function summarize(rows) {
  const counts = (status) => rows.filter(r=>r.status===status).length
  const success = counts('pass')
  const unfamiliar = rows.filter(r=>r.unfamiliar).length
  const complete = rows.length===5 && !counts('pending')
  const stages = reasons.map((_,i)=>rows.filter(r=>r.steps?.[i]==='pass').length)
  const t5 = Object.fromEntries(['yes','no','miss'].map(k=>[k,rows.filter(r=>r.t5===k).length]))
  const blockers = {}
  for (const r of rows) if (r.code) blockers[r.code] = (blockers[r.code] || 0) + 1
  return { slots:rows.length, success, unfamiliar, stages, blockers, t5,
    withdrawn:counts('withdrawn'), technical:counts('technical'), conflicts:counts('review'),
    result:!complete ? '未完成' : counts('review') || counts('withdrawn') || counts('technical') || unfamiliar<2 ?
      '需复核' : success>=4 ? '达到内部目标' : '未达标' }
}
export function save(file, data) {
  writeFileSync(file+'.new', JSON.stringify(data,null,2)+'\n',{mode:0o600})
  renameSync(file+'.new',file)
}
export function batch(dir, build, source, revision='unknown') {
  const file = join(dir,'first-five.json')
  const data = existsSync(file) ? JSON.parse(readFileSync(file,'utf8')) : {build,source,revision,rows:[]}
  if(data.source!==source) throw Error('批次来源不匹配，不能混用验证数据和现场记录。')
  let rows = data.rows
  const persist = next => {
    save(file, {...data,rows:next,summary:summarize(next)})
    rows = next
  }
  const replaceLast = last => persist([...rows.slice(0,-1),last])
  function check(ok) { if (!ok) throw Error('请核对批次、观察结果与确认项。') }
  return {
    status:()=>({...summarize(rows), build:data.build, locked:build!==data.build, pending:rows.at(-1)?.status==='pending'}),
    start({consent,unfamiliar}) {
      check(build===data.build && rows.length<5 && rows.at(-1)?.status!=='pending' && consent===true && typeof unfamiliar==='boolean')
      persist([...rows,{status:'pending',unfamiliar}])
    },
    finish({steps,code,attested,t5}, stats, seconds) {
      check(build===data.build && rows.at(-1)?.status==='pending' && attested===true && stats)
      check(Array.isArray(steps) && steps.length===4 && steps.every(s=>['pass','assist','fail','miss'].includes(s)))
      check(['yes','no','miss'].includes(t5))
      const first = steps.findIndex(s=>s!=='pass')
      if (first>=0) check([...reasons[first],'OTHER'].includes(code))
      const status = first>=0 ? 'fail' : stats.matched ? 'pass' : 'review'
      replaceLast({ ...rows.at(-1),status,steps,t5,seconds,stats,
        ...(first>=0 ? {code:'F-T'+(first+1)+'-'+code} : {}) })
    },
    end(reason) {
      check(['technical','withdrawn'].includes(reason) && rows.at(-1)?.status==='pending')
      replaceLast({status:reason})
    },
  }
}
