// Synthetic load only. No caller-supplied URL, existing database or real payment endpoint.
import { once } from 'node:events'
import { mkdtempSync, rmSync, statSync, readdirSync, readFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { createHash } from 'node:crypto'
import assert from 'node:assert/strict'
import { performance } from 'node:perf_hooks'
import { Ledger, token } from '../api/store.ts'
import { serve } from '../api/server.ts'
import { predict, byteLength } from '../ml/export/predict.ts'
import { seeds } from '../api/seed.ts'

const dir=mkdtempSync(join(tmpdir(),'paw-synthetic-'))
const ledger=new Ledger(join(dir,'load.sqlite'))
const server=serve(ledger,'','load')
const durations=[], inferences=[]
const dist=new URL('../dist/',import.meta.url)
const quantile=(arr,q)=>Number([...arr].sort((a,b)=>a-b)[Math.ceil(arr.length*q)-1].toFixed(4))
const cpu0=process.cpuUsage()
try {
  server.listen(0,'127.0.0.1')
  await once(server,'listening')
  const origin='http://127.0.0.1:'+server.address().port
  let bytes=0
  const start=performance.now()
  async function session(i) {
    let cookie=''
    async function request(path,body){
      const tick=performance.now()
      const response=await fetch(origin+'/api/v1'+path,{
        method:body?'POST':'GET',redirect:'error',body:body?JSON.stringify(body):undefined,
        headers:{cookie,origin,'Content-Type':'application/json','Idempotency-Key':token()},
      })
      assert.equal(response.status,200)
      cookie ||= response.headers.get('set-cookie')?.split(';')[0]
      const data=await response.text()
      durations.push(performance.now()-tick)
      bytes+=Buffer.byteLength(data)
      return JSON.parse(data)
    }
    await request('/demos',{})
    const {project}=await request('/projects/milo')
    if(i<30){
      const {order}=await request('/orders',{grossSen:1000,projectId:'milo',revision:project.revision})
      const result=await request('/orders/'+order.id+'/simulate',{outcome:'paid'})
      assert.equal(result.project.netSen,6090)
    }
  }
  const parallel=4
  for(let i=0;i<1000;i+=parallel) await Promise.all(Array.from({length:parallel},(_,j)=>session(i+j)))
  const elapsed=performance.now()-start
  const cpu=process.cpuUsage(cpu0)
  assert.equal(durations.length,2060)
  assert.equal(ledger.one('SELECT count(*) AS n FROM demos').n,1000)
  assert.equal(ledger.one("SELECT count(*) AS n FROM orders WHERE status='paid' AND visitor NOT LIKE 'seed-%'").n,30)
  const usage=ledger.one("SELECT sum(requests) AS n,sum(errors) AS errors FROM daily_usage WHERE mode='load'")
  assert.equal(usage.errors,0)
  assert.equal(usage.n,durations.length)
  const disk=readdirSync(dir).reduce((n,key)=>n+statSync(join(dir,key)).size,0)
  ledger.db.exec('PRAGMA wal_checkpoint(TRUNCATE)')
  const dbSize=statSync(join(dir,'load.sqlite')).size
  // Measure a warmed batch of eight demo inputs. Latency includes JS calls and no network.
  for(let i=0;i<1100;i++){
    const begin=performance.now()
    const values=seeds.map(p=>predict(p.pet).riskP)
    const ms=performance.now()-begin
    if(i>=100)inferences.push(ms)
    assert.ok(values.every(v=>typeof v==='number' && v>=0 && v<=1))
  }
  console.log(JSON.stringify({
    scope:'Local synthetic API benchmark. No people, real payments, hosted measurements or trial records.',
    environment:[process.platform,process.arch,process.version],
    modelSHA256:createHash('sha256').update(readFileSync(new URL('../ml/export/model.json',import.meta.url))).digest('hex'),
    simulatedSessions:1000,simulatedPayments:30,grossEachSen:1000,parallel,
    requests:durations.length,errors:usage.errors,wallMs:Math.round(elapsed),
    clientAndServerCpuMs:Math.round((cpu.user+cpu.system)/1000),
    medianMs:quantile(durations,.5),p95Ms:quantile(durations,.95),jsonResponseBytes:bytes,
    sqliteWithWalAndShmBytes:disk,sqliteAfterCheckpointBytes:dbSize,
    staticFilesBytes:readdirSync(dist,{recursive:true,withFileTypes:true}).filter(f=>f.isFile()).reduce((n,f)=>n+statSync(join(f.parentPath,f.name)).size,0),
    compactModelBytes:byteLength,inputsPerBatch:seeds.length,warmBatches:inferences.length,
    inferenceMedianBatchMs:quantile(inferences,.5),inferenceP95BatchMs:quantile(inferences,.95),
    limitations:'Loopback on a Mac. HTTP latency includes local client and server. No asset downloads, TLS, rendering, campaign traffic or cloud billing. SQLite includes seeded demo history. Gift count is fixed by the script.'
  },null,2))
} finally {
  if(server.listening){
    const closed=once(server,'close')
    server.close()
    server.closeAllConnections()
    await closed
  } else ledger.db.close()
  rmSync(dir,{recursive:true,force:true})
}
