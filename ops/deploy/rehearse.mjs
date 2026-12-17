// Run the shipped process behind a temporary loopback TLS proxy. Never accepts a URL or live DB.
import assert from 'node:assert/strict'
import { realpathSync, mkdtempSync, mkdirSync, readFileSync, writeFileSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { checkConfig } from './config.mjs'
import { stage } from './stage.mjs'
import { execFileSync, spawn } from 'node:child_process'
import { once } from 'node:events'
import { createServer as reserve } from 'node:net'
import { createServer, request } from 'node:https'
import { request as forward } from 'node:http'
import { randomUUID } from 'node:crypto'
import { DatabaseSync, backup } from 'node:sqlite'
import { checkResponse } from './readiness.mjs'

const ip='127.0.0.1'
const work=realpathSync(mkdtempSync(join(tmpdir(),'pawrelay-tls-')))
const store=join(work,'original'), restore=join(work,'restore')
const root=join(work,'app')
let server, child, backend, origin, cert, version
async function start(dir){
  const probe=reserve()
  probe.listen(0,ip)
  await once(probe,'listening')
  backend=probe.address().port
  await new Promise(resolve=>probe.close(resolve))
  child=spawn(process.execPath,['api/server.ts'],{cwd:root,stdio:['ignore','pipe','pipe'],
    env:{PATH:process.env.PATH,PORT:String(backend),NODE_ENV:'production',PAW_USAGE:'demo',
      PAW_PUBLIC_ORIGIN:origin,PAW_DATA:dir}})
  const timer=setTimeout(()=>child?.kill('SIGTERM'),8000)
  try{
    const msg=await Promise.race([once(child.stdout,'data'),once(child,'exit').then(()=>{throw Error('Startup failed')})])
    assert.ok(msg[0].toString().includes('http://'+ip+':'+backend))
  }finally{clearTimeout(timer)}
}
async function stop(){
  if(!child||child.exitCode!==null||child.signalCode!==null)return
  const exit=once(child,'exit')
  child.kill('SIGTERM')
  const timer=setTimeout(()=>child.kill('SIGKILL'),6000)
  try{assert.equal((await exit)[0],0)}finally{clearTimeout(timer)}
}
function send(path,headers={},data){
  return new Promise((resolve,reject)=>{
    const req=request(origin+path,{servername:'localhost',agent:false,method:data===undefined?'GET':'POST',headers,ca:cert,timeout:5000},res=>{
      const chunks=[]
      res.on('data',chunk=>chunks.push(chunk))
      res.on('end',()=>resolve({status:res.statusCode,headers:new Headers(res.headers),body:Buffer.concat(chunks).toString()}))
      res.on('error',reject)
    })
    req.on('error',reject)
    req.on('timeout',()=>req.destroy(Error('TLS rehearsal request timed out')))
    req.end(data)
  })
}
function session(){
  let cookie
  return async (path,body,key=randomUUID())=>{
    const headers={'Origin':origin}
    if(cookie)headers.Cookie=cookie
    if(body)Object.assign(headers,{'Content-Type':'application/json','Idempotency-Key':key})
    const r=await send('/api/v1'+path,headers,JSON.stringify(body))
    assert.equal(r.status,200,'Unexpected simulated API response')
    if(!cookie){
      const raw=r.headers.get('set-cookie')
      for(const attr of ['Secure','HttpOnly','SameSite=Strict'])assert.ok(raw?.includes(attr))
      cookie=raw.split(';')[0]
    }else assert.equal(r.headers.has('set-cookie'),false)
    return JSON.parse(r.body)
  }
}
async function health(){
  const {status,headers,body}=await send('/api/v1/health')
  assert.ok(checkResponse(status,headers,body,version))
  assert.equal(JSON.parse(body).app,'PawRelay')
  for(const [key,value] of [['cache-control','public'],['cache-control','private="a,no-store,b"'],
    ['content-type','text/html'],['x-content-type-options',''],['set-cookie','blocked']]){
    const altered=new Headers(headers);altered.set(key,value)
    assert.throws(()=>checkResponse(status,altered,body,version))
  }
  for(const invalid of [body+'x','{}',body.replace('"version":1','"version":2'),'x'.repeat(1025)])
    assert.throws(()=>checkResponse(status,headers,invalid,version))
  assert.throws(()=>checkResponse(503,headers,body,version))
  assert.throws(()=>checkResponse(status,headers,body,'wrong'))
}
try {
  const count=stage(root)
  assert.ok(count>20)
  assert.throws(()=>stage(root),{code:'EEXIST'})
  version=JSON.parse(readFileSync(join(root,'package.json'))).version
  const cfgSample={PAW_PUBLIC_ORIGIN:'https://site.synthetic-demo.org',PORT:'4317',PAW_USAGE:'trial',PAW_DATA:work}
  assert.equal(checkConfig(cfgSample,root),'site.synthetic-demo.org')
  assert.equal(checkConfig({...cfgSample,PAW_USAGE:'demo'},root),'site.synthetic-demo.org')
  for(const invalid of [{PAW_USAGE:''},{PAW_PUBLIC_ORIGIN:'https://pawrelay.example.org'},{PAW_PUBLIC_ORIGIN:'http://site.synthetic-demo.org'},
    {PAW_PUBLIC_ORIGIN:'https://127.0.0.1'},{PAW_PUBLIC_ORIGIN:'https://site.synthetic-demo.org/'},{PAW_USAGE:'load'},
    {PAW_DATA:root},{PAW_DATA:'relative'},{PAW_LAN_ORIGIN:'http://localhost'},{PORT:'65536'}])
    assert.throws(()=>checkConfig({...cfgSample,...invalid},root))
  const keyFile=join(work,'key.pem'), certFile=join(work,'loopback.pem'), cfg=join(work,'local.cnf')
  writeFileSync(cfg,'[req]\ndistinguished_name=dn\nprompt=no\nx509_extensions=ext\n[dn]\nCN=127.0.0.1\n[ext]\nsubjectAltName=IP:127.0.0.1,DNS:localhost\nbasicConstraints=critical,CA:FALSE\n')
  execFileSync('openssl',['req','-x509','-newkey','rsa:2048','-nodes','-days','1','-config',cfg,'-keyout',keyFile,'-out',certFile],{stdio:'pipe'})
  cert=readFileSync(certFile)
  server=createServer({key:readFileSync(keyFile),cert},(req,res)=>{
    const upstream=forward({host:ip,port:backend,method:req.method,path:req.url,headers:req.headers,agent:false},r=>{
      res.writeHead(r.statusCode,r.headers);r.pipe(res)
    })
    upstream.on('error',()=>{res.writeHead(502);res.end()})
    req.pipe(upstream)
  })
  server.listen(0,ip)
  await once(server,'listening')
  origin='https://'+ip+':'+server.address().port
  await start(store)
  await health()
  assert.equal((await send('/api/v1/health',{Host:'wrong.invalid'})).status,403)
  assert.equal((await send('/api/v1/demos',{Origin:'https://other.invalid'},'{}')).status,403)
  assert.equal((await send('/api/v1/demos',{Origin:origin},'x'.repeat(16385))).status,413)
  const index=readFileSync(join(root,'dist/index.html'),'utf8')
  for(const path of ['/','/demo','/p/milo','/evidence'])assert.ok((await send(path)).body===index)
  for(const [,asset] of index.matchAll(/(?:href|src)="(\/assets\/[^"]+)"/g)){
    const r=await send(asset)
    assert.equal(r.status,200)
    assert.match(r.headers.get('content-type'),/javascript|css|font/)
  }
  const a=session(),b=session()
  const milo=(await a('/demos',{})).projects.find(p=>p.id==='milo')
  assert.equal(milo.netSen,5220)
  const one=(await a('/orders',{projectId:'milo',grossSen:1000,revision:milo.revision})).order
  const settle='/orders/'+one.id+'/simulate',key=randomUUID()
  assert.equal((await a(settle,{outcome:'paid'},key)).project.netSen,6090)
  const {shareCode,url}=await a('/projects/milo/relays',{})
  assert.ok(url===origin+'/r/'+shareCode)
  const route='/relays/'+shareCode
  assert.ok((await send('/r/'+shareCode)).body===index)
  const p=(await b(route)).project
  assert.equal(p.fillGrossSen,1041)
  await b('/events',{type:'relay_open',eventId:randomUUID(),projectId:'milo',shareCode})
  const second=(await b('/orders',{projectId:'milo',grossSen:p.fillGrossSen,revision:p.revision,shareCode})).order
  await stop()
  await start(store)
  await health()
  assert.equal((await a(settle,{outcome:'paid'},key)).project.netSen,6090)
  assert.equal((await b(route)).project.reservedNetSen,910)
  assert.equal((await b('/orders/'+second.id+'/simulate',{outcome:'paid'})).project.netSen,7000)
  assert.equal((await a('/metrics')).netSen,910)
  mkdirSync(restore,{mode:0o700})
  const dest=join(restore,'pawrelay.sqlite')
  const live=new DatabaseSync(join(store,'pawrelay.sqlite'),{readOnly:true})
  try{await backup(live,dest)}finally{live.close()}
  const restored=new DatabaseSync(dest,{readOnly:true})
  try{assert.equal(restored.prepare('PRAGMA quick_check').get().quick_check,'ok')}finally{restored.close()}
  await stop()
  await start(restore)
  await health()
  assert.equal((await b(route)).project.status,'funded')
  assert.equal((await a('/metrics')).netSen,910)
  assert.equal((await a('/orders/'+second.id+'/refund',{})).project.netSen,6090)
  assert.equal((await b(route)).project.availableNetSen,910)
  assert.equal((await a('/metrics')).netSen,0)
  console.log('PASS local TLS, health, host/origin, API size, assets, cookies, restart, duplicate confirmation, online backup, restore, refund')
}finally{
  try{await stop()}finally{
    if(server?.listening){server.closeAllConnections();await new Promise(resolve=>server.close(resolve))}
    rmSync(work,{recursive:true,force:true})
  }
}
