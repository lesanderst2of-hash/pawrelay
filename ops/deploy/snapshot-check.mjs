import {snapshot} from './snapshot.mjs'
import assert from 'node:assert/strict'
import {join} from 'node:path'
import {mkdtempSync,mkdirSync,rmSync,statSync,symlinkSync,readdirSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {Ledger,token} from '../../api/store.ts'
import {DatabaseSync} from 'node:sqlite'

const work=mkdtempSync(join(tmpdir(),'paw-verify-'))
const dest=join(work,'backups'),src=join(work,'data')
mkdirSync(dest,{mode:0o700})
mkdirSync(src,{mode:0o700})
const file=join(src,'synthetic.sqlite')
const live=new Ledger(file)
function user(db,visitor){
  return (path,body,key=token())=>db.handle({visitor,path,key,method:body?'POST':'GET',
    body:body||{},origin:'http://127.0.0.1',preview:false})
}
try{
  const a=user(live,'owner'),b=user(live,'visitor')
  const revision=a('/demos',{}).projects.find(p=>p.id==='milo').revision
  const one=a('/orders',{projectId:'milo',grossSen:1000,revision}).order
  a('/orders/'+one.id+'/simulate',{outcome:'paid'})
  const {shareCode}=a('/projects/milo/relays',{})
  const p=b('/relays/'+shareCode).project
  b('/events',{eventId:token(),projectId:'milo',shareCode,type:'relay_open'})
  const two=b('/orders',{projectId:'milo',grossSen:1041,revision:p.revision,shareCode}).order
  const before=await snapshot(file,dest)
  const route='/orders/'+two.id+'/simulate',key=token()
  b(route,{outcome:'paid'},key)
  const after=await snapshot(file,dest)
  assert.notEqual(before,after)
  assert.equal(statSync(after).mode&0o777,0o600)
  assert.equal(readdirSync(dest).length,2)
  for(const [path,expected] of [[before,0],[after,910]]){
    const restored=new Ledger(path)
    try{
      const read=user(restored,'owner'),pay=user(restored,'visitor')
      assert.equal(read('/metrics').netSen,expected)
      for(let i=0;i<2;i++)assert.equal(pay(route,{outcome:'paid'},key).project.netSen,7000)
      assert.equal(read('/metrics').netSen,910)
      for(let i=0;i<2;i++)read('/orders/'+two.id+'/refund',{})
      assert.equal(read('/metrics').reversedSen,910)
      assert.equal(a('/metrics').netSen,910)
    }finally{restored.db.close()}
  }
  await assert.rejects(snapshot(file,src))
  const link=join(src,'link')
  symlinkSync(file,link)
  await assert.rejects(snapshot(link,dest))
  const wrong=join(src,'wrong.sqlite')
  new DatabaseSync(wrong).close()
  await assert.rejects(snapshot(wrong,dest))
  assert.equal(readdirSync(dest).length,2)
  console.log('PASS distinct private snapshots, pending and paid restore, retry, referral, refund and rejected destinations')
}finally{live.db.close();rmSync(work,{recursive:true,force:true})}
