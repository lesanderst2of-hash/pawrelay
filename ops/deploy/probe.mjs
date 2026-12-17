// Local-only requests. The synthetic host is an HTTP header and TLS server name, never a DNS lookup.
import assert from 'node:assert/strict'
import http from 'node:http'
import https from 'node:https'
import {randomUUID} from 'node:crypto'
import {setTimeout as delay} from 'node:timers/promises'
import {checkResponse} from './readiness.mjs'

export const host='site.synthetic-demo.org'
export const origin='https://'+host
export async function probe(port,ca,previous,batch=false){
  function send(path,headers={},body,method=body===undefined?'GET':'POST'){
    return new Promise((resolve,reject)=>{
      const req=(ca?https:http).request({
        hostname:'127.0.0.1',port,path,method,headers:{Host:host,...headers},
        agent:false,timeout:4000,...(ca?{ca,servername:host}:{})
      },res=>{
        const chunks=[]
        res.on('data',c=>chunks.push(c))
        res.on('error',reject)
        res.on('end',()=>resolve({status:res.statusCode,headers:new Headers(res.headers),body:Buffer.concat(chunks).toString()}))
      })
      req.on('error',reject)
      req.on('timeout',()=>req.destroy(Error('Local probe timed out')))
      req.end(body)
    })
  }
  const health='/api/v1/health'
  for(let i=0;;i++){
    try{
      const r=await send(health)
      if(r.status!==502 || i>=60){
        assert.ok(checkResponse(r.status,r.headers,r.body,'0.4.0'))
        break
      }
    }catch(e){
      if(i>=60||!['ECONNREFUSED','ECONNRESET'].includes(e.code))throw e
    }
    await delay(150)
  }
  const head=await send(health,{},undefined,'HEAD')
  assert.equal(head.status,200)
  assert.equal(head.headers.has('set-cookie'),false)
  assert.equal(head.body,'')
  if(!ca){
    for(const method of ['GET','HEAD']){
      const r=await send(health,{Host:'probe.invalid'},undefined,method)
      assert.equal(r.status,200,method+' probe')
      assert.ok(!r.headers.has('set-cookie'))
      if(method==='HEAD')assert.equal(r.body,'')
    }
    for(const path of ['/demo','/api/v1/usage','/api/v1/health/']){
      assert.equal((await send(path,{Host:'127.0.0.1:4317'})).status,403)
    }
    assert.equal((await send(health,{Host:'probe.invalid'},'{}')).status,403)
  }
  const page=await send('/demo')
  assert.equal(page.status,200)
  assert.match(page.body,/PawRelay/)
  assert.equal(page.headers.get('x-frame-options'),'DENY')
  assert.match(page.headers.get('permissions-policy'),/payment=\(\)/)
  assert.equal(page.headers.has('server'),false)
  if(ca)assert.match(page.headers.get('strict-transport-security'),/max-age=31536000/)
  const path='/api/v1/demos'
  const headers={Origin:origin,'Content-Type':'application/json','Idempotency-Key':randomUUID()}
  assert.equal((await send(path,{...headers,Origin:'https://other.invalid'},'{}')).status,403)
  for(const size of [16385,33000]){
    const r=await send(path,{...headers,'Content-Length':size},'x'.repeat(size))
    assert.equal(r.status,413,'body limit '+size)
  }
  if(previous){
    const r=await send('/api/v1/relays/'+previous)
    assert.equal(r.status,200)
    assert.equal(JSON.parse(r.body).project.netSen,6090)
    return
  }
  const start=await send(path,headers,'{}')
  assert.equal(start.status,200)
  const cookie=start.headers.get('set-cookie')
  for(const attr of ['HttpOnly','SameSite=Strict','Secure'])assert.ok(cookie?.includes(attr))
  const post=async(route,data)=>{
    const r=await send('/api/v1/'+route,{...headers,Cookie:cookie.split(';')[0],'Idempotency-Key':randomUUID()},JSON.stringify(data))
    assert.equal(r.status,200,route)
    return JSON.parse(r.body)
  }
  const milo=JSON.parse(start.body).projects.find(p=>p.id==='milo')
  assert.equal(milo.netSen,5220)
  const {order}=await post('orders',{projectId:'milo',grossSen:1000,revision:milo.revision})
  assert.equal((await post('orders/'+order.id+'/simulate',{outcome:'paid'})).project.netSen,6090)
  const {shareCode,url}=await post('projects/milo/relays',{})
  assert.ok(shareCode && url===origin+'/r/'+shareCode)
  assert.equal((await send('/r/'+shareCode)).body,page.body)
  if(batch){
    // The repeatable load is separate from the health and relay assertions above.
    const times=[]
    async function session(i){
      let cookie
      async function call(route,payload){
        const start=performance.now()
        const r=await send('/api/v1/'+route,{...headers,'Idempotency-Key':randomUUID(),...(cookie?{Cookie:cookie}:{})},JSON.stringify(payload))
        assert.equal(r.status,200,route)
        times.push(performance.now()-start)
        cookie??=r.headers.get('set-cookie')?.split(';')[0]
        assert.ok(cookie)
        return JSON.parse(r.body)
      }
      await call('demos',{})
      const {project}=await call('projects/milo')
      assert.equal(project.netSen,5220)
      if(i<30){
        const {order}=await call('orders',{projectId:'milo',grossSen:1000,revision:project.revision})
        assert.equal((await call('orders/'+order.id+'/simulate',{outcome:'paid'})).project.netSen,6090)
      }
    }
    for(let i=0;i<1000;i+=4)await Promise.all([0,1,2,3].map(j=>session(i+j)))
    assert.equal(times.length,2060)
    times.sort((a,b)=>a-b)
    const q=p=>Number(times[Math.ceil(times.length*p)-1].toFixed(2))
    console.log(JSON.stringify({syntheticSessions:1000,concurrency:4,simulatedGifts:30,http200:times.length,p50ms:q(.5),p95ms:q(.95)}))
  }
  return shareCode
}
