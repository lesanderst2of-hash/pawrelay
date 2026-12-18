// Build an isolated VPS runtime with an explicit allowlist, never the project tree.
import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { mkdirSync, readFileSync, writeFileSync, lstatSync, realpathSync, readdirSync } from 'node:fs'
import { join, dirname, resolve } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'
import { seeds } from '../../api/seed.ts'

const base=realpathSync(fileURLToPath(new URL('../../',import.meta.url)))
const licenses=['dm-sans','fraunces','lucide-react','react-dom','react','scheduler']
export function stage(target){
  const assets=readdirSync(join(base,'dist/assets')).sort()
  assert.ok(assets.length>0&&assets.every(x=>/^(?:index-[\w-]+\.(?:js|css)|(?:dm-sans|fraunces)-[\w-]+\.woff2)$/.test(x)))
  const names=[
    'package.json','LICENSE','api/schema.sql','api/seed.ts','api/server.ts','api/store.ts','api/usage.ts',
    'contracts/milo.json','contracts/money.ts','contracts/v1.ts','ops/usage.ts','ops/deploy/config.mjs','ops/deploy/snapshot.mjs','ops/photo-sources.tsv','ops/素材来源.md',
    ...licenses.map(name=>'ops/licenses/'+name+'.txt'),
    'dist/index.html','dist/calibration.png','dist/paw.svg','dist/welcome.jpg',
    ...seeds.map(p=>'dist/pets/'+p.id+'.jpg'), ...assets.map(name=>'dist/assets/'+name),
  ]
  const files=names.map(name=>{
    const src=join(base,name)
    assert.ok(src.startsWith(base+'/')&&realpathSync(src)===src&&lstatSync(src).isFile(),'Invalid runtime source')
    const data=readFileSync(src)
    if(name.startsWith('dist/')&&!name.startsWith('dist/assets/')&&name!=='dist/index.html')
      assert.ok(data.equals(readFileSync(join(base,'web/public',name.slice(5)))),'Public asset mismatch')
    return {name,data,digest:createHash('sha256').update(data).digest('hex')}
  })
  mkdirSync(target,{mode:0o700})
  for(const {name,data} of files){
    const dest=join(target,name)
    mkdirSync(dirname(dest),{recursive:true,mode:0o755})
    writeFileSync(dest,data,{flag:'wx',mode:0o644})
  }
  writeFileSync(join(target,'SHA256SUMS'),files.map(f=>f.digest+'  '+f.name+'\n').join(''),{flag:'wx'})
  return files.length
}
if(process.argv[1]&&pathToFileURL(process.argv[1]).href===import.meta.url){
  if(process.argv.length!==3)throw Error('Supply a new output directory under an existing parent.')
  console.log('Prepared',stage(resolve(process.argv[2])),'runtime files plus SHA256SUMS. No deployment performed.')
}
