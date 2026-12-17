// Loopback-only companion. Keep the main server, its static build and all field studies untouched.
import {activity} from './activity.mjs'
import { once } from 'node:events'
import { readFileSync, existsSync } from 'node:fs'
import { stripTypeScriptTypes } from 'node:module'
import { pathToFileURL } from 'node:url'
import { serve } from '../../api/server.ts'
import { Ledger } from '../../api/store.ts'
import { seeds } from '../../api/seed.ts'

const root = new URL('../../', import.meta.url)
const read = name => readFileSync(new URL(name,root),'utf8')
function assets() {
  if (!existsSync(new URL('dist/index.html',root))) throw Error('Missing dist. Use the prebuilt archive or build first.')
  const files = new Map()
  const js = 'text/javascript'
  files.set('/planner/', ['text/html',read('ops/planner/index.html')])
  files.set('/planner/style.css', ['text/css',read('ops/planner/style.css')])
  files.set('/planner/photos.json',['application/json',JSON.stringify(Object.fromEntries(seeds.map(s=>[s.id,s.pet.species])))])
  for (const file of ['app.mjs','split.mjs']) files.set('/planner/'+file,[js,read('ops/planner/'+file)])
  // The browser gets the actual audited functions. No alternate weights, scores or fee tables.
  for(const name of ['web/src/api.ts','web/src/ranking.ts','web/src/validation.ts',
    'ml/export/predict.ts','contracts/v1.ts','contracts/money.ts']){
    files.set('/'+name,[js,stripTypeScriptTypes(read(name))])
  }
  files.set('/ml/export/model.json',['application/json',read('ml/export/model.json')])
  return files
}
export async function startPlanner(port=0) {
  const files=assets()
  const db=new Ledger(':memory:')
  const server=serve(db)
  const [app]=server.listeners('request')
  server.off('request',app)
  let origin
  server.on('request',(req,res)=>{
    if ('http://'+req.headers.host!==origin || (req.headers.origin && req.headers.origin!==origin)) {
      res.writeHead(403);res.end();return
    }
    const pathname=req.url.split('?')[0]
    if (files.has(pathname)) {
      if (!['GET','HEAD'].includes(req.method)) {res.writeHead(405);res.end();return}
      const [mime,text]=files.get(pathname)
      res.writeHead(200,{
        'Content-Type':mime+'; charset=utf-8','Cache-Control':'no-store',
        'X-Content-Type-Options':'nosniff','Referrer-Policy':'no-referrer',
        'Content-Security-Policy':"default-src 'self'; object-src 'none'; base-uri 'none'; form-action 'none'; frame-ancestors 'none'",
      })
      res.end(req.method==='HEAD'?undefined:text)
      return
    }
    // Cookies span ports. Only bridge the companion's own namespace into its disposable app.
    req.headers.cookie=(req.headers.cookie||'').split(';').map(s=>s.trim())
      .filter(s=>/^plan_pr_(visitor|friend)=[0-9a-f]{36}$/.test(s)).map(s=>s.slice(5)).join('; ')
    const route=/^\/planner\/activity\/([a-zA-Z0-9_-]+)$/.exec(pathname)
    if(route){
      const post=req.method==='POST'
      if(!post&&req.method!=='GET'){res.writeHead(405);res.end();return}
      if(post&&(req.headers.origin!==origin||req.headers['x-planner-action']!=='thank-you')){
        res.writeHead(403);res.end();return
      }
      const owner=req.headers.cookie.match(/(?:^|; )pr_visitor=([0-9a-f]{36})(?:;|$)/)?.[1]
      res.setHeader('Cache-Control','no-store')
      res.setHeader('Content-Type','application/json')
      try{
        const data=owner&&activity(db,owner,route[1],post)
        res.statusCode=!data?404:post&&!data.noted?409:200
        res.end(JSON.stringify(data||{}))
      }catch{res.statusCode=500;res.end('{}')}
      return
    }
    const set=res.setHeader.bind(res)
    res.setHeader=(name,value)=>set(name,name.toLowerCase()==='set-cookie'?'plan_'+value:value)
    return app(req,res)
  })
  try{
    server.listen(port,'127.0.0.1')
    await once(server,'listening')
  }catch(e){db.db.close();throw e}
  origin='http://127.0.0.1:'+server.address().port
  return {origin,close:async()=>{
    if(!server.listening)return
    const closed=once(server,'close')
    server.close()
    server.closeAllConnections()
    await closed
  }}
}
if(process.argv[1] && pathToFileURL(process.argv[1]).href===import.meta.url){
  try {
    const {origin,close}=await startPlanner(4322)
    console.log('PawRelay · '+origin+'/planner/ · local simulation only')
    for(const signal of ['SIGINT','SIGTERM','SIGHUP'])process.once(signal,async()=>{await close();process.exit(0)})
    if(process.platform==='darwin' && process.env.PAW_NO_OPEN!=='1'){
      const {execFile}=await import('node:child_process')
      execFile('/usr/bin/open',[origin+'/planner/'],error=>{if(error)console.log('Open the address above in your browser.')})
    }
  }catch(e){
    console.error(e.code==='EADDRINUSE'?'Port 4322 is busy. Check the existing session.':e.message)
    process.exit(1)
  }
}
