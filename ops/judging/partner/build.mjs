import {createHash} from 'node:crypto'
import assert from 'node:assert/strict'
import {readFileSync,writeFileSync} from 'node:fs'
import {compareRows} from './reconcile.mjs'
const path=name=>new URL('../../../'+name,import.meta.url)
const read=name=>readFileSync(path(name),'utf8')
const file='submission/partner.html'
const html=read(file)
const trace=JSON.parse(read('submission/demo-trace.json'))
const rows=[trace.a,trace.b].map(({gross,fee},i)=>({ref:'AB'[i],gross,fee,refund:0}))
assert.deepEqual(rows,[{ref:'A',gross:1000,fee:130,refund:0},{ref:'B',gross:1041,fee:131,refund:0}])
assert.deepEqual([trace.milo,trace.b.total,trace.refund],[5220,7000,6090])
assert.ok(compareRows(rows,[...rows].reverse()).ok)
assert.equal(compareRows([],[]).ok,false)
const [a,b]=rows
for(const [changed,kind,keys] of [[[b],'missing',['A']],[[a,a,b],'duplicates',['A']],
  [[a,b,{...a,ref:'C'}],'extra',['C']],[[a,{...b,fee:132}],'changed',['B']],
  [[a,{...b,refund:1041}],'changed',['B']],[[{...a,fee:131},{...b,fee:130}],'changed',['A','B']]]){
  const r=compareRows(rows,changed)
  assert.equal(r.ok,false)
  assert.deepEqual(r[kind],keys)
}
for(const bad of [null,Array(1),[{...b,fee:1.1}],[{...a,refund:1}],[{...a,extra:0}],[{...b,ref:'<x>'}],
  [{...a,fee:1000}],Array(1001).fill(a)])assert.throws(()=>compareRows(rows,bad))
const script=['/* data:start */',"'use strict'",read('ops/judging/partner/reconcile.mjs').replace('export function','function'),
  'const receipts='+JSON.stringify(rows)+', opening='+trace.milo+', goal='+trace.b.total,
  read('ops/judging/partner/walk.js'),'/* data:end */'].join('\n')
const photo=readFileSync(path('web/public/pets/milo.jpg')).toString('base64')
const output=html.replace(/data:image\/jpeg;base64,[^"]+/,()=> 'data:image/jpeg;base64,'+photo)
  .replace(/\/\* data:start \*\/[\s\S]*?\/\* data:end \*\//,()=>script)
assert.ok(output.includes(script)&&output.includes(photo))
if(process.argv.includes('--write'))writeFileSync(path(file),output)
else assert.ok(output===html,'Rebuild partner.html with node ops/judging/partner/build.mjs --write')
console.log('PASS partner case, independent amounts, 6 discrepancies, 8 malformed inputs and embedded sources')

if(!process.argv.includes('--write')){
  const pdf=readFileSync(path('submission/PawRelay-shelter-brief.pdf'))
  const raw=pdf.toString('latin1')
  assert.ok(raw.startsWith('%PDF-')&&!/\/(?:JavaScript|Launch|OpenAction|EmbeddedFile)\b|file:\/\//i.test(raw))
  assert.equal((raw.match(/\/Type\s*\/Page\b/g)||[]).length,1,'Expected a one-page brief')
  const digest=data=>createHash('sha256').update(data).digest('hex')
  const pair={page:digest(html),brief:digest(pdf)}
  const manifest='ops/judging/partner/reviewed.json'
  if(process.argv.includes('--record-reviewed'))writeFileSync(path(manifest),JSON.stringify(pair,null,2)+'\n')
  else assert.deepEqual(pair,JSON.parse(read(manifest)),'Render and review both partner artifacts again')
}
