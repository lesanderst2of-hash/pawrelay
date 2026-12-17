// Generate a file://-safe copy of the shipped predictor and ranking code. No model fitting.
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { stripTypeScriptTypes } from 'node:module'
import { Ledger, token } from '../../api/store.ts'

const read = name => readFileSync(new URL('../../'+name, import.meta.url),'utf8')
const literal = data => JSON.stringify(data).replaceAll('<','\\u003c')
const source = name => stripTypeScriptTypes(read(name)).replace(/^import .*$/gm,'').replace(/^export /gm,'').trimEnd()

export function context() {
  const db = new Ledger(':memory:')
  try {
    const {projects} = db.handle({method:'POST',path:'/demos',visitor:token(),key:token(),
      body:{},origin:'http://127.0.0.1',preview:false})
    assert.equal(projects.length,8)
    // Only fictional profiles and the inputs to rank. Never include visitors, receipts or demo IDs.
    return projects.map(({name,id,pet,views7d,targetNetSen,remainingNetSen,status}) =>
      ({name,id,pet,views7d,targetNetSen,remainingNetSen,status}))
  } finally { db.db.close() }
}

export function modelSource() {
  const holdout = JSON.parse(read('ml/report/final.json')).holdout
  const bands = {}
  for(const bin of holdout.diagnostics.calibration) {
    // Python drops empty bins. Recover the equal-width band from its mean, never the array index.
    const index = Math.min(9,Math.floor(bin.pred*10))
    assert.ok(index>=0 && !bands[index] && bin.n>0 && bin.actual>=0 && bin.actual<=1)
    bands[index] = bin
  }
  const values = Object.values(bands)
  assert.equal(values.reduce((a,b)=>a+b.n,0),holdout.sample.rows)
  assert.equal(values.reduce((a,b)=>a+Math.round(b.n*b.actual),0),holdout.sample.positive)
  const model=JSON.parse(read('ml/export/model.json'))
  assert.equal(model.version,JSON.parse(read('ml/report/freeze.json')).version)
  assert.equal(model.rankEnabled,true)
  const code = [
    'const data='+literal(model),
    'const pool='+literal(context()),
    'const bands='+literal(bands),
    source('contracts/v1.ts'),source('ml/export/predict.ts'),source('web/src/ranking.ts'),
    read('ops/judging/audit.mjs').replace(/^export /gm,''),
  ].join('\n').replace(/[ \t]+$/gm,'').replace(/\n{3,}/g,'\n\n')
  assert.doesNotMatch(code,/<\/script|^\s*(?:export|import)\s/im)
  return code
}

export function figBundle() {
  const ui=read('ops/judging/fig-ui.js')
  assert.doesNotMatch(ui,/<\/script/i)
  return ['(()=>{',modelSource(),ui,'})()'].join('\n')
}
