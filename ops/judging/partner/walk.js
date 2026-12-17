const el=id=>document.getElementById(id)
const money=n=>'RM'+(n/100).toFixed(2)
const choices=[...document.querySelectorAll('#cases button')]
const fields=['casesMonth','coord','finance','capacity'].map(el)
const checks=['notice','owner','update'].map(el)
const policy=el('purpose')
let index=0
function render(){
  const [a,b]=receipts
  const refunded={...b,refund:b.gross}
  // Independently specified mock statements, separate from the app's expected receipts.
  const one={ref:'A',gross:1000,fee:130,refund:0},two={ref:'B',gross:1041,fee:131,refund:0}
  const statements=[[one,two],[one,{...two,refund:1041}],[one,{...two,fee:132}],
    [{...one,fee:131},{...two,fee:130}],[one,two,two],[one]]
  const expected=index===1?[a,refunded]:[a,b],actual=statements[index]
  const diff=compareRows(expected,actual)
  choices.forEach((btn,i)=>btn.setAttribute('aria-pressed',String(i===index)))
  el('rows').tBodies[0].innerHTML=actual.map(r=>'<tr><th>'+r.ref+'</th><td>'+money(r.gross)+'</td><td>'+money(r.fee)+'</td><td>'+money(r.refund)+'</td></tr>').join('')
  const sum=(key)=>actual.reduce((s,r)=>s+r[key],0)
  el('totals').textContent=money(sum('gross'))+' gross · '+money(sum('fee'))+' fees · '+money(sum('refund'))+' refunded'
  const failures=['missing','extra','duplicates','changed'].filter(k=>diff[k].length).map(k=>k+' '+diff[k].join(', ')).join(' · ')
  el('verdict').classList.toggle('ok',diff.ok)
  el('verdict').textContent=diff.ok?(index===1?'Refund matched. B reverses RM9.10 of food credit.':'Both receipts match. Check the purpose before closing.'):'Pause reconciliation. '+failures+'. '+(index===3?'The fee total matches but both references are wrong.':'Ask finance for a corrected statement.')
  const balance=opening+expected.reduce((s,r)=>s+(r.refund?0:r.gross-r.fee),0)
  const loss=expected.reduce((s,r)=>s+(r.refund?r.fee:0),0)
  el('money').innerHTML=[['For food',balance],['Remaining',goal-balance],['Operator loss',loss]].map(([k,v])=>'<div>'+k+'<b>'+money(v)+'</b></div>').join('')
  const fit={single:'Single-pet accounting fits the fictional appeal. Confirm the purpose before any use.',
    pool:'Pause. This appeal promises a single-pet budget. Rewrite it for a shared fund and obtain approval first.',
    paused:'Pause new invitations. Ask finance to resolve the changed purpose and notify supporters before any reallocation.'}
  el('fit').textContent=fit[policy.value]||'Select a purpose to assess fit.'
  const valid=fields.every(x=>x.validity.valid)
  const [cases,coord,finance,available]=fields.map(x=>x.valueAsNumber)
  const workload=cases*(coord+finance)
  el('time').textContent=valid?workload+' staff minutes per month · '+(workload>available?(workload-available)+' over capacity':(available-workload)+' available after review'):'Enter whole numbers within the field limits.'
  el('decision').textContent=policy.value!=='single'?'Hold until the case and funding policy agree.':
    !diff.ok?'Hold for a corrected statement.':!valid||!coord||!finance?'Include time for both roles.':
    workload>available?'Reduce the number of cases or revise the review process.':
    !checks.every(x=>x.checked)?'Complete the three checks or pause.':'Discuss a second fictional exercise. Real fundraising remains outside this review.'
}
choices.forEach((btn,i)=>btn.onclick=()=>{index=i;render()})
for(const field of [...fields,...checks,policy])field.oninput=render
el('reset').onclick=()=>{
  index=0
  checks.forEach(c=>c.checked=false)
  policy.value=''
  fields.forEach(f=>f.value=f.defaultValue)
  render()
  policy.focus()
}
el('print').onclick=()=>window.print()
render()
