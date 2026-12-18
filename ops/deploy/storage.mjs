// Independent synthetic ledgers only. No URLs, existing databases, or credentials.
import assert from 'node:assert/strict'
import {snapshot} from './snapshot.mjs'
import {DatabaseSync} from 'node:sqlite'
import {mkdirSync,copyFileSync, mkdtempSync, rmSync, statSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {Ledger, token} from '../../api/store.ts'
import {fingerprint} from './storage-source.mjs'

const dir=mkdtempSync(join(tmpdir(),'paw-storage-'))
const src=join(dir,'data'), dest=join(dir,'backups')
mkdirSync(src,{mode:0o700})
mkdirSync(dest,{mode:0o700})
const path=join(src,'scratch.sqlite')
const store=new Ledger(path)
const size=file=>statSync(file,{throwIfNoEntry:false})?.size??0
const markers=[]
const checkpoints=[]
let walSampleMax=0

function client(db,visitor){
  return (path,body,key=token(),preview=false)=>db.handle({visitor,path,key,preview,
    origin:'http://127.0.0.1',method:body?'POST':'GET',body:body??{}})
}
function openRoom(pair){
  const owner=token()
  const a=client(store,owner)
  a('/demos',{})
  const milo=a('/projects/milo').project
  assert.equal(milo.netSen,5220)
  if(!pair)return
  const first=a('/orders',{projectId:'milo',grossSen:1000,revision:milo.revision}).order
  assert.equal(a('/orders/'+first.id+'/simulate',{outcome:'paid'}).project.netSen,6090)
  const {shareCode}=a('/projects/milo/relays',{})
  const visitor=token(),b=client(store,visitor)
  const event=()=>({eventId:token(),type:'relay_open',shareCode,projectId:'milo'})
  a('/events',event())
  b('/events',event(),token(),true)
  const p=b('/relays/'+shareCode).project
  b('/events',event())
  b('/events',event())
  assert.equal(p.fillGrossSen,1041)
  const second=b('/orders',{projectId:'milo',grossSen:p.fillGrossSen,revision:p.revision,shareCode}).order
  const confirm='/orders/'+second.id+'/simulate',key=token()
  assert.equal(b(confirm,{outcome:'paid'},key).project.netSen,7000)
  markers.push({owner,visitor,shareCode,confirm,key,id:second.id})
}

function checkRestore(file,batches){
  const db=new Ledger(file)
  try{
    assert.equal(db.one('pragma integrity_check').integrity_check,'ok')
    assert.equal(db.rows('pragma foreign_key_check').length,0)
    assert.equal(db.one('select count(*) n from demos').n,970*batches)
    assert.equal(db.one('select count(*) n from attributions').n,30*batches)
    assert.equal(db.one("select count(*) n from orders where visitor not like 'seed-%' and status='paid'").n,60*batches)
    for(const {owner,visitor,shareCode,confirm,key,id} of markers){
      const a=client(db,owner),b=client(db,visitor)
      assert.equal(b(confirm,{outcome:'paid'},key).project.netSen,7000)
      const credit=a('/metrics')
      assert.deepEqual([credit.visits,credit.filtered,credit.donors,credit.netSen],[1,3,1,910])
      const reverse='/orders/'+id+'/refund'
      for(let i=0;i<2;i++)assert.equal(a(reverse,{}).project.netSen,6090)
      const updated=a('/metrics')
      assert.deepEqual([updated.donors,updated.netSen,updated.reversedSen],[0,0,910])
      assert.equal(b('/relays/'+shareCode).project.fillGrossSen,1041)
      assert.equal(client(store,owner)('/metrics').netSen,910)
    }
    assert.equal(db.one('select count(*) n from reversals').n,30*batches)
  } finally { db.db.close() }
}
try{
  const version=store.one('select sqlite_version() v').v
  for(let batch=1;batch<=3;batch++){
    for(let room=0;room<970;room++){
      if(room===969){
        // Force the last confirmed pair to be visible only through the WAL.
        assert.equal(store.one('pragma wal_checkpoint(TRUNCATE)').busy,0)
        store.db.exec('pragma wal_autocheckpoint=0')
      }
      openRoom(room<29||room===969)
      walSampleMax=Math.max(walSampleMax,size(path+'-wal'))
    }
    assert.ok(size(path+'-wal')>0)
    const staleFile=join(dir,'negative.sqlite')
    copyFileSync(path,staleFile)
    const stale=new DatabaseSync(staleFile,{readOnly:true})
    let staleRelays
    try{
      assert.equal(stale.prepare('pragma integrity_check').get().integrity_check,'ok')
      staleRelays=stale.prepare('select count(*) n from attributions').get().n
      assert.equal(staleRelays,markers.length-1)
      assert.equal(stale.prepare('select count(*) n from demos').get().n,batch*970-1)
    }finally{stale.close()}
    rmSync(staleFile)
    store.db.exec('pragma wal_autocheckpoint=1000')
    // The writer stays open while application writes pause at each checkpoint.
    const copy=await snapshot(path,dest)
    const backupBytes=size(copy)
    checkRestore(copy,batch)
    assert.equal(store.one('select count(*) n from reversals').n,0)
    assert.equal(store.one('pragma wal_checkpoint(TRUNCATE)').busy,0)
    assert.equal(size(path+'-wal'),0)
    const dbBytes=size(path)
    assert.equal(dbBytes,backupBytes)
    checkpoints.push({sessions:batch*1000,rooms:batch*970,relays:markers.length,
      restoredAndReversed:markers.length,staleRelays,dbBytes,backupBytes,walSampleMax,shmBytes:size(path+'-shm')})
  }
  console.log(JSON.stringify({scope:'synthetic-ledger-only',runtime:[process.platform,process.arch,process.version,version],
    digest:fingerprint(),checkpoints},null,2))
} finally{
  store.db.close()
  rmSync(dir,{recursive:true,force:true})
}
