// Synthetic workload on loopback only. Count encoded HTTP bodies between the browser and
// Caddy without disabling browser caching. No payload, URL, IP or cookie is logged.
import {chromium,webkit} from '@playwright/test'
import {serve} from '../../api/server.ts'
import {Ledger} from '../../api/store.ts'
import {once} from 'node:events'
import {createServer,request} from 'node:http'
import {mkdtempSync,writeFileSync,readFileSync,rmSync} from 'node:fs'
import {execFileSync,spawn} from 'node:child_process'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {setTimeout as delay} from 'node:timers/promises'
import assert from 'node:assert/strict'
import {digest,validate} from './transfer-check.mjs'

const ip='127.0.0.1',runs=[]
const template=readFileSync(new URL('Caddyfile.example',import.meta.url),'utf8')
const block=/\t# Begin versioned assets[\s\S]*?# End versioned assets/
assert.match(template,block)
async function listen(server){
  server.listen(0,ip)
  await once(server,'listening')
  return server.address().port
}
async function stop(server){
  if(!server.listening)return
  server.closeAllConnections()
  await new Promise(done=>server.close(done))
}
async function run(versioned){
  const tmp=mkdtempSync(join(tmpdir(),'paw-bytes-'))
  const options={cwd:tmp,env:{PATH:process.env.PATH,HOME:tmp,XDG_CONFIG_HOME:tmp,XDG_DATA_HOME:tmp}}
  const ledger=new Ledger(':memory:'),app=serve(ledger),reserve=createServer()
  let child,exit,step,base,port
  const errors=[]
  const meter=createServer((req,res)=>{
    if('http://'+req.headers.host!==base){res.writeHead(403);res.end();return}
    const target=step
    const field=req.url.startsWith('/api/v1/')?'apiBytes':'staticBytes'
    const upstream=request({hostname:ip,port,path:req.url,method:req.method,headers:req.headers},r=>{
      if(r.statusCode!==200)errors.push(r.statusCode)
      const cache=r.headers['cache-control']
      if(req.url.startsWith('/assets/')){
        if(!!cache?.includes('immutable')!==versioned)errors.push('cache mismatch')
      }else if(cache?.includes('immutable')||field==='apiBytes'&&cache!=='no-store')errors.push('unsafe cache')
      target.requests++
      res.writeHead(r.statusCode,r.headers)
      r.on('data',c=>{target[field]+=c.length})
      r.pipe(res)
    })
    upstream.on('error',()=>{errors.push('proxy');res.destroy()})
    req.pipe(upstream)
  })
  try{
    const backend=await listen(app)
    port=await listen(reserve)
    await stop(reserve)
    const config='{\n admin off\n auto_https off\n}\n'+(versioned?template:template.replace(block,''))
      .replace('pawrelay.example.org {','http://:'+port+' {\n bind '+ip).replaceAll('127.0.0.1:4317',ip+':'+backend)
    writeFileSync(join(tmp,'Caddyfile'),config)
    child=spawn('caddy',['run','--config','Caddyfile'],{...options,stdio:'ignore'})
    exit=once(child,'exit')
    for(let i=0;;i++){
      assert.ok(i<60&&child.exitCode===null,'Caddy did not start')
      try{
        const r=await fetch('http://'+ip+':'+port+'/api/v1/health')
        if((await r.json()).app==='PawRelay')break
      }catch{}
      await delay(100)
    }
    base='http://'+ip+':'+await listen(meter)
    for(const engine of [chromium,webkit]){
      const browser=await engine.launch()
      try{
        const samples=[]
        for(let trial=0;trial<5;trial++){
          const stages=[]
          function phase(name){
            step={name,requests:0,staticBytes:0,apiBytes:0}
            stages.push(step)
          }
          async function open(){
            // Non-loopback traffic cannot pass the local-only HTTP meter.
            const p=await browser.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true,
              serviceWorkers:'block',proxy:{server:base,bypass:ip}})
            p.setDefaultTimeout(8500)
            p.on('pageerror',()=>errors.push('browser exception'))
            p.on('request',r=>{if(new URL(r.url()).origin!==base)errors.push('unexpected origin')})
            return p
          }
          const a=await open(), b=await open()
          const button=(p,name)=>p.getByRole('button',{name}).click()
          const wait=(p,text)=>p.getByText(text).first().waitFor()
          phase('organizer')
          await a.goto(base+'/p/milo')
          await button(a,'Continue with RM10.00')
          await button(a,'Simulate payment')
          await wait(a,'RM60.90 net raised')
          await button(a,'Pass the relay')
          const link=await a.getByLabel('Relay link').inputValue()
          assert.equal(new URL(link).origin,base)
          await a.waitForLoadState('networkidle')
          await a.close()
          phase('friend')
          await b.goto(link)
          await button(b,'Continue with RM10.41')
          await button(b,'Simulate payment')
          await wait(b,'Fully funded')
          await b.waitForLoadState('networkidle')
          await b.goto('about:blank')
          phase('reopen')
          await b.goto(link)
          await wait(b,'Fully funded')
          await b.waitForLoadState('networkidle')
          await b.close()
          assert.deepEqual(errors,[])
          samples.push(stages)
        }
        runs.push({engine:engine.name(),version:browser.version(),versioned,samples})
      }finally{await browser.close()}
    }
    assert.equal(ledger.one("SELECT COUNT(*) n FROM orders WHERE status='paid' AND visitor NOT LIKE 'seed-%'").n,20)
    assert.equal(ledger.one('SELECT COUNT(*) n FROM attributions').n,10)
    assert.equal(child.exitCode,null)
  }finally{
    if(child){child.kill('SIGTERM');await exit}
    await stop(meter);await stop(reserve);await stop(app)
    rmSync(tmp,{recursive:true,force:true})
  }
}
const caddy=execFileSync('caddy',['version'],{encoding:'utf8'}).split(' ')[0]
for(const enabled of [false,true])await run(enabled)
const record={scope:'Synthetic 390x844, local HTTP via Caddy, encoded response bodies only',caddy,digest:digest(),runs}
validate(record)
console.log(JSON.stringify(record,null,2))
