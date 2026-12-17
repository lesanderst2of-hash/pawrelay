// Planner-only, disposable ledger. No visitor, URL, event ID or order ID leaves this module.
import {summarize} from './funnel.mjs'
import {token} from '../../api/store.ts'

export const thanks='Thank you for helping plan a week of food in this demo. Reopen this link any time to see the current balance and care notes. No real money moved.'
export function activity(db,owner,projectId,addNote=false){
  const room=db.one('SELECT id FROM demos WHERE owner=?',owner)?.id
  if(!room||!db.one('SELECT 1 FROM projects WHERE room=? AND id=?',room,projectId))return null
  const project=db.project(room,projectId)
  // Aggregate visits and orders separately before joining. Reopens must not multiply money.
  const rows=db.rows(`WITH opens AS (
    SELECT visitor,min(createdAt) firstOpen,max(createdAt) lastOpen
    FROM events WHERE room=? AND projectId=? AND type='relay_open' AND accepted=1 GROUP BY visitor
  ), attempts AS (
    SELECT visitor,count(*) starts,sum(status='paid') paid
    FROM orders JOIN attributions ON orders.id=attributions.orderId
    WHERE room=? AND projectId=? GROUP BY visitor
  )
  SELECT coalesce(starts,0) starts,coalesce(paid,0) paid,firstOpen,lastOpen
  FROM opens LEFT JOIN attempts USING(visitor)`,room,projectId,room,projectId)
  const summary=summarize(rows.map(({starts,paid,firstOpen,lastOpen})=>({
    starts,paid,returned:Date.parse(lastOpen)-Date.parse(firstOpen)>=86400000
  })))
  const money=db.one(`SELECT coalesce(sum(o.grossSen),0) grossSen,coalesce(sum(o.feeSen),0) feeSen,
    coalesce(sum(r.reversedNetSen),0) reversedSen,coalesce(sum(CASE WHEN o.status='refunded' THEN o.feeSen END),0) lostSen,
    coalesce(sum(CASE WHEN o.status='paid' THEN o.netSen END),0) netSen
    FROM orders o JOIN attributions a ON a.orderId=o.id LEFT JOIN reversals r ON r.orderId=o.id
    WHERE o.room=? AND o.projectId=? AND o.status IN ('paid','refunded')`,room,projectId)
  reconcile(money)
  let noted=!!db.one('SELECT 1 FROM updates WHERE room=? AND projectId=? AND text=?',room,projectId,thanks)
  const eligible=project.status==='funded'&&summary.converters>0
  if(addNote&&!noted&&eligible){
    // No await or other writer between eligibility, duplicate check and write. One local server only.
    db.handle({visitor:owner,method:'POST',path:'/projects/'+projectId+'/updates',
      body:{text:thanks},origin:'http://127.0.0.1',preview:false,key:token()})
    noted=true
  }
  return {...summary,...money,eligible,noted,thanks}
}
export function reconcile({grossSen,feeSen,reversedSen,lostSen,netSen}){
  if(![grossSen,feeSen,reversedSen,lostSen,netSen].every(x=>Number.isSafeInteger(x)&&x>=0)||
    grossSen-feeSen-reversedSen!==netSen||lostSen>feeSen)throw Error('Relay totals do not reconcile')
}
