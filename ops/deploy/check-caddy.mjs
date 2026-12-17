// Requires Caddy v2, Node 24, OpenSSL and a built dist. No system trust changes or public listeners.
import assert from 'node:assert/strict'
import {mkdtempSync,readFileSync,writeFileSync,rmSync} from 'node:fs'
import {execFileSync,spawn} from 'node:child_process'
import {request} from 'node:https'
import {once} from 'node:events'
import {createServer} from 'node:net'
import {join} from 'node:path'
import {tmpdir} from 'node:os'
import {serve} from '../../api/server.ts'
import {Ledger} from '../../api/store.ts'
import {host,origin,probe} from './probe.mjs'

const tmp=mkdtempSync(join(tmpdir(),'paw-caddy-'))
const ledger=new Ledger(':memory:')
const app=serve(ledger,origin)
const opts={cwd:tmp,env:{PATH:process.env.PATH,HOME:tmp,XDG_CONFIG_HOME:tmp,XDG_DATA_HOME:tmp,PAW_PUBLIC_HOST:host,PORT:'8080'}}
const args=['--config','Caddyfile','--adapter','caddyfile']
try{
  app.listen(0,'127.0.0.1')
  await once(app,'listening')
  writeFileSync(join(tmp,'req.cnf'),'[req]\ndistinguished_name=dn\nprompt=no\nx509_extensions=ext\n[dn]\nCN='+host+'\n[ext]\nsubjectAltName=DNS:'+host+'\nbasicConstraints=critical,CA:FALSE\n')
  execFileSync('openssl',['req','-x509','-newkey','rsa:2048','-nodes','-days','1','-config','req.cnf','-keyout','key.pem','-out','local.pem'],{...opts,stdio:'pipe'})
  for(const tls of [true,false]){
    const name=tls?'Caddyfile.example':'edge.Caddyfile'
    const raw=readFileSync(new URL(name,import.meta.url),'utf8')
    const file=join(tmp,'Caddyfile')
    writeFileSync(file,raw)
    execFileSync('caddy',['validate',...args],{...opts,stdio:'pipe'})
    const socket=createServer().listen(0,'127.0.0.1')
    await once(socket,'listening')
    const port=socket.address().port
    await new Promise(done=>socket.close(done))
    const match=tls?'pawrelay.example.org {':':{$PORT:8080} {'
    assert.equal(raw.split(match).length,2)
    const site=(tls?'https://'+host:'http://')+':'+port+' {\n bind 127.0.0.1\n'+(tls?' tls local.pem key.pem\n':'')
    const config='{\n admin off\n auto_https off\n}\n'+raw.replace(match,site).replaceAll('127.0.0.1:4317','127.0.0.1:'+app.address().port)
    writeFileSync(file,config)
    const proc=spawn('caddy',['run',...args],{...opts,stdio:['ignore','ignore','pipe']})
    let log=''
    proc.stderr.on('data',c=>{log=(log+c).slice(-1600)})
    const exit=once(proc,'exit')
    try{
      await probe(port,tls?readFileSync(join(tmp,'local.pem')):undefined)
      if(tls){
        const get=path=>new Promise((resolve,reject)=>{
          const req=request({hostname:'127.0.0.1',port,path,headers:{Host:host},
            servername:host,ca:readFileSync(join(tmp,'local.pem')),agent:false,timeout:4000},r=>{
            r.resume();r.on('end',()=>resolve(r.headers['cache-control']))
          })
          req.on('error',reject);req.on('timeout',()=>req.destroy(Error('Cache check timed out')));req.end()
        })
        const index=readFileSync(new URL('../../dist/index.html',import.meta.url),'utf8')
        const names=[...index.matchAll(/(?:src|href)="(\/assets\/[^"]+)"/g)].map(m=>m[1])
        assert.ok(names.length>=2)
        for(const path of names)assert.match(await get(path),/immutable/)
        for(const path of ['/demo','/r/abc','/api/v1/health','/assets/index-zzzzzzzz.js'])assert.equal(await get(path),'no-store')
        assert.equal(await get('/pets/milo.jpg'),'no-cache')
      }
      assert.equal(proc.exitCode,null)
      console.log('PASS',name,'validate + local traffic, headers, body limits, secure session and relay')
    }catch(e){console.error(log);throw e}
    finally{proc.kill('SIGTERM');await exit}
  }
}finally{
  await new Promise(done=>app.close(done))
  rmSync(tmp,{recursive:true,force:true})
}
