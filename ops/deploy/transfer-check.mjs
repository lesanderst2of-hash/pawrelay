import {readFileSync,readdirSync} from 'node:fs'
import {createHash} from 'node:crypto'
import assert from 'node:assert/strict'
import {pathToFileURL} from 'node:url'
const root=new URL('../../',import.meta.url)
export function digest(){
  const h=createHash('sha256')
  const files=['ops/deploy/transfer.mjs','ops/deploy/Caddyfile.example']
  function walk(dir){
    for(const f of readdirSync(new URL(dir+'/',root),{withFileTypes:true})){
      if(f.name.startsWith('.'))continue
      if(f.isDirectory())walk(dir+'/'+f.name)
      else if(f.isFile())files.push(dir+'/'+f.name)
    }
  }
  for(const folder of ['api','contracts','dist'])walk(folder)
  for(const name of files.sort())h.update(name).update('\0').update(readFileSync(new URL(name,root)))
  return h.digest('hex')
}
export function validate(record){
  assert.equal(record.digest,digest(),'Rerun transfer.mjs after application or workload changes')
  assert.deepEqual(record.runs.map(r=>[r.engine,r.versioned]),[['chromium',false],['webkit',false],['chromium',true],['webkit',true]])
  const median=xs=>xs.sort((a,b)=>a-b)[2]
  return record.runs.map(({engine,versioned,samples})=>{
    assert.equal(samples.length,5)
    for(const stages of samples){
      assert.deepEqual(stages.map(s=>s.name),['organizer','friend','reopen'])
      for(const s of stages){
        assert.deepEqual(Object.keys(s).sort(),['apiBytes','name','requests','staticBytes'])
        for(const field of ['requests','staticBytes','apiBytes'])assert.ok(Number.isSafeInteger(s[field])&&s[field]>0)
      }
    }
    const size=s=>s.staticBytes+s.apiBytes
    return {engine,versioned,steps:[0,1,2].map(i=>median(samples.map(xs=>size(xs[i])))),
      total:median(samples.map(xs=>xs.reduce((n,s)=>n+size(s),0)))}
  })
}
if(process.argv[1]&&pathToFileURL(process.argv[1]).href===import.meta.url){
  console.log(validate(JSON.parse(readFileSync(new URL('transfer.json',import.meta.url)))))
}
