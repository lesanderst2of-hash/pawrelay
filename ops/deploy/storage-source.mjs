import {createHash} from 'node:crypto'
import {readFileSync,readdirSync} from 'node:fs'
export function fingerprint(){
  const digest=createHash('sha256')
  const root=new URL('../../',import.meta.url)
  const sources=['ops/deploy/storage.mjs','ops/deploy/snapshot.mjs','ops/deploy/storage-source.mjs']
  for(const dir of ['api','contracts']){
    for(const name of readdirSync(new URL(dir+'/',root)).filter(n=>/\.(sql|ts|json)$/.test(n)))sources.push(dir+'/'+name)
  }
  for(const name of sources.sort())digest.update(name).update('\0').update(readFileSync(new URL(name,root)))
  return digest.digest('hex')
}
