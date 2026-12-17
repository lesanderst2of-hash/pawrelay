// Use only in a disposable local Linux VM. No remote context, image pulls, host mounts or real trials.
import assert from 'node:assert/strict'
import {execFileSync} from 'node:child_process'
import {randomUUID} from 'node:crypto'
import {setTimeout as delay} from 'node:timers/promises'
import {loopbackPort} from './binds.mjs'
import {origin,probe} from './probe.mjs'

const binding={HostIp:'127.0.0.1',HostPort:'49999'}
const row={'8080/tcp':[binding]}
assert.equal(loopbackPort({...row,'443/tcp':null},8080),49999)
for(const bad of [null,{},[],{...row,'443/tcp':[binding]},{'8080/tcp':[binding,binding]},
  ...['0.0.0.0','::1','',null].map(HostIp=>({'8080/tcp':[{...binding,HostIp}]})),
  ...['65536','0','01','80x',' 80',80].map(HostPort=>({'8080/tcp':[{...binding,HostPort}]}))]){
  assert.throws(()=>loopbackPort(bad,8080))
}
if(process.argv[2]==='--offline'){
  console.log('PASS offline Docker binding fixtures only')
  process.exit(0)
}
assert.equal(process.argv[2],'--local-vm','Use --offline or --local-vm after building pawrelay-rehearsal:local')
assert.equal(process.platform,'linux')
const docker=(...args)=>execFileSync('docker',['--host=unix:///var/run/docker.sock',...args],{
  env:{PATH:process.env.PATH,HOME:'/nonexistent'},encoding:'utf8',timeout:45000,stdio:'pipe'
}).trim()
assert.ok(parseInt(docker('version','--format','{{.Server.Version}}'),10)>=28)
const image=docker('image','inspect','--format','{{.Id}}','pawrelay-rehearsal:local')
assert.match(image,/^sha256:[a-f0-9]{64}$/)
assert.equal(docker('image','inspect','--format','{{.Config.User}}',image),'node')
const volume='probe-'+randomUUID()
const inspect=id=>JSON.parse(docker('inspect',id))[0]
const options=['--cpus=1','--memory=256m','--memory-swap=256m','--pull=never','--cap-drop=ALL','--security-opt=no-new-privileges']
for(const env of [[],['-e','PAW_PUBLIC_ORIGIN='+origin,'-e','PORT=4317'],['-e','PAW_PUBLIC_ORIGIN='+origin,'-e','PAW_USAGE=load']]){
  const result=docker('run','-d',...options,...env,image)
  try{
    for(let i=0;i<30&&inspect(result).State.Running;i++)await delay(100)
    assert.equal(inspect(result).State.ExitCode,1,'invalid configuration must fail closed')
  }finally{docker('rm','-f',result)}
}
assert.equal(docker('volume','create',volume),volume)
try{
  let previous
  for(const port of [8080,10000]){
    const id=docker('run','-d',...options,'--health-interval=2s','--health-start-period=2s',
      '--mount','source='+volume+',target=/data','-e','PAW_PUBLIC_ORIGIN='+origin,
      '-e','PORT='+port,'-p','127.0.0.1::'+port,image)
    try{
      const state=inspect(id)
      assert.ok(state.Config.Env.includes('PAW_USAGE=demo'))
      assert.equal(state.Mounts.length,1)
      assert.equal(state.Mounts[0].Name,volume)
      const addr=loopbackPort(state.NetworkSettings.Ports,port)
      assert.equal(state.HostConfig.Memory,268435456)
      assert.equal(state.HostConfig.NanoCpus,1000000000)
      previous=await probe(addr,undefined,previous,port===8080)
      if(port===8080){
        console.log('cgroup memory.peak (bytes including cache)',docker('exec',id,'cat','/sys/fs/cgroup/memory.peak'))
        assert.equal(docker('exec',id,'node','-e',`const db=new (require('node:sqlite').DatabaseSync)('/data/pawrelay.sqlite',{readOnly:true})
          console.log(db.prepare("SELECT count(*) n FROM orders WHERE status='paid' AND visitor NOT LIKE 'seed-%'").get().n)`),'31')
      }
      for(let i=0;i<50&&inspect(id).State.Health.Status!=='healthy';i++)await delay(200)
      assert.equal(inspect(id).State.Health.Status,'healthy')
      docker('exec',id,'sh','-ec','test "$(id -u)" != 0 && test "$(stat -c %a /data)" = 700 && test -s /data/pawrelay.sqlite && test ! -e /app/local-run && test ! -e /app/.git')
      docker('stop','--time=8',id)
      assert.equal(inspect(id).State.ExitCode,0)
      console.log('PASS Docker',port,'loopback, health, non-root, '+(previous?'simulated gift':'relay restored')+', clean stop')
    }finally{docker('rm','-f',id)}
  }
}finally{docker('volume','rm',volume)}
