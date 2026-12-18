// Local operator tool. Explicit source, no overwrite, no API, no transaction data in logs.
import assert from 'node:assert/strict'
import {DatabaseSync,backup} from 'node:sqlite'
import {realpathSync,lstatSync,mkdtempSync,chmodSync,renameSync,rmSync} from 'node:fs'
import {join,resolve,dirname,sep} from 'node:path'
import {pathToFileURL,fileURLToPath} from 'node:url'

const root=realpathSync(fileURLToPath(new URL('../../',import.meta.url)))
function summary(db){
  const row=sql=>Object.values(db.prepare(sql).get())
  assert.equal(row('pragma user_version')[0],3,'Check ledger schema')
  return [
    ...row('select count(*) from demos'),
    ...row('select count(*) from shares'),
    ...row('select count(*) from attributions'),
    ...row('select count(*),sum(reversedNetSen) from reversals'),
    ...row("select count(*),sum(netSen) from orders where status='paid'"),
    ...row("select count(*),sum(netSen) from orders where status='pending'"),
    ...row("select count(*),sum(o.netSen) from attributions a join orders o on a.orderId=o.id where status='paid'")
  ]
}
export async function snapshot(file,parent){
  assert.ok(lstatSync(file).isFile()&&lstatSync(parent).isDirectory(),'Use an existing plain file and directory')
  const dest=realpathSync(parent)
  const below=(dir,base)=>dir===base||dir.startsWith(base+sep)
  assert.ok(!below(dest,root)&&!below(dest,dirname(realpathSync(file))),'Use a separate directory outside the application and ledger')
  assert.equal(lstatSync(dest).mode&0o077,0,'Backup destination must be private')
  const reader=new DatabaseSync(file,{readOnly:true})
  let work
  try{
    reader.exec('PRAGMA busy_timeout=5000; BEGIN')
    const before=summary(reader)
    work=mkdtempSync(join(dest,'paw-'+new Date().toISOString().slice(0,10)+'-'))
    const partial=join(work,'partial.sqlite')
    await backup(reader,partial)
    reader.exec('ROLLBACK')
    chmodSync(partial,0o600)
    const restored=new DatabaseSync(partial,{readOnly:true})
    try{
      assert.equal(restored.prepare('PRAGMA integrity_check').get().integrity_check,'ok')
      assert.equal(restored.prepare('PRAGMA foreign_key_check').get(),undefined)
      assert.ok(JSON.stringify(before)===JSON.stringify(summary(restored)),'Snapshot totals disagree')
    }finally{restored.close()}
    // The read-only verifier may create temporary SQLite sidecars under the old basename.
    for(const ext of ['-shm','-wal'])rmSync(partial+ext,{force:true})
    const result=join(work,'pawrelay.sqlite')
    renameSync(partial,result)
    return result
  }catch(error){
    if(work)rmSync(work,{recursive:true,force:true})
    throw error
  }finally{reader.close()}
}
if(process.argv[1]&&pathToFileURL(resolve(process.argv[1])).href===import.meta.url){
  if(process.argv.length!==4)throw Error('Specify an existing PawRelay SQLite file and a separate private backup directory')
  try{ console.log(await snapshot(process.argv[2],process.argv[3])) }
  catch{console.error('Snapshot failed. Check the input, schema, available space and backup directory permissions.');process.exitCode=1}
}
