// Local facilitator only. No new routes on the participant or phone server.
import { createServer } from 'node:http'
import { once } from 'node:events'
import { execFileSync } from 'node:child_process'
import { readFileSync, mkdirSync, existsSync, rmSync } from 'node:fs'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'
import { bindAddress, serve } from '../../api/server.ts'
import { Ledger, token } from '../../api/store.ts'
import { cleanDraft } from './draft.mjs'
import { batch, fingerprint, evidence, save } from './study.mjs'

const here=dirname(fileURLToPath(import.meta.url)), root=resolve(here,'../..')
const loop='127.0.0.1'
function wifi() {
  try {
    const ports=execFileSync('/usr/sbin/networksetup',['-listallhardwareports'],{encoding:'utf8'})
    const name=ports.match(/(?:Wi-Fi|AirPort)\s*\n[^:]+:\s*(en\d+)/)?.[1] || 'en0'
    const ip=execFileSync('/usr/sbin/ipconfig',['getifaddr',name],{encoding:'utf8'}).trim()
    return bindAddress('http://'+ip+':4321',4321)
  } catch { throw Error('找不到私有 Wi-Fi 地址，请确认 Mac 和手机使用同一个家庭 Wi-Fi。') }
}
export function qr(url) {
  try {
    const png=execFileSync('/usr/bin/osascript',['-l','JavaScript',join(here,'qr.js'),url],
      {encoding:'utf8',timeout:5000,stdio:['ignore','pipe','ignore']}).trim()
    if(png.startsWith('iVBOR')) return 'data:image/png;base64,'+png
  } catch {}
  return ''
}
const card=readFileSync(join(root,'design/participant-card.en.md'),'utf8').split('---')[0]+'\n'+
  readFileSync(join(root,'design/participant-card.en.md'),'utf8').split('---')[1]
const prompts=card.split('\n').filter(x=>x.startsWith('- ')||x.startsWith('**T')).map(x=>x.replace(/^- /,'').replaceAll('**','').replaceAll('*',''))
function open(target) {execFileSync('/usr/bin/open',[target])}
async function closeServer(server) {
  if (!server?.listening) return
  const done=once(server,'close')
  server.close()
  server.closeAllConnections()
  await done
}
export async function startPanel({dir=join(root,'local-run','field'),port=4320,sandbox=false}={}) {
  if(!existsSync(join(root,'dist/index.html'))) throw Error('缺少本机构建，请先运行 pnpm build。')
  if(sandbox && resolve(dir)===join(root,'local-run','field')) throw Error('测试必须使用临时目录')
  mkdirSync(dir,{recursive:true,mode:0o700})
  const build=fingerprint(root)
  const source=sandbox?'synthetic-test':'facilitated'
  let revision='unknown'
  try {
    revision=execFileSync('git',['rev-parse','--short','HEAD'],{cwd:root,encoding:'utf8',stdio:['ignore','pipe','ignore']}).trim()
  } catch {}
  const study=batch(dir,build,source,revision)
  const secret=token()
  let run, busy=false, origin
  const deviceFile=join(dir,'device.json')
  function devices(){
    const records=existsSync(deviceFile)?JSON.parse(readFileSync(deviceFile,'utf8')):{}
    if(Object.values(records).some(d=>d.source!==source)) throw Error('设备记录来源不匹配，请核对现场目录。')
    return records
  }
  const draftFile=join(dir,'device-draft.json')
  function readDraft(){
    if(!existsSync(draftFile)) return
    const draft=JSON.parse(readFileSync(draftFile,'utf8'))
    if(draft.source!==source || draft.build!==build) return
    // A successful commit takes precedence after an interrupt during draft cleanup.
    if(devices()[draft.platform]?.observation===draft.observation) return
    return {...cleanDraft(draft),observation:draft.observation,version:draft.version}
  }
  function resume(draft){
    return {kind:'device',offline:true,id:token(),draft}
  }
  devices()
  const recovered=readDraft()
  if(recovered && !study.status().pending) run=resume(recovered)
  const taskState=()=>({build, sandbox, prompts, batch:study.status(),
    device:devices(),
    run:run && {id:run.id,kind:run.kind,offline:run.offline,draft:run.draft,started:run.start,base:run.base,qr:run.qr,stats:run.stats,seconds:run.seconds}})
  async function stop() {
    const r=run
    if(!r) return
    run=undefined
    clearTimeout(r.timer)
    await closeServer(r.srv)
    await r.browser?.close().catch(()=>{})
  }
  async function expire(r){
    if(!r || r!==run || r.kind!=='device' || r.offline) return
    clearTimeout(r.timer)
    r.offline=true
    delete r.base
    delete r.qr
    await closeServer(r.srv)
  }
  async function begin(kind,body) {
    if(run || !['device','practice','study'].includes(kind)) throw Error('已有测试在运行。')
    if(fingerprint(root)!==build) throw Error('构建已更改，请退出后重新启动。')
    if(kind==='study'&&(!body.consent||study.status().locked||study.status().pending||study.status().slots>=5))
      throw Error('请核对批次和知情同意。')
    const mobile=kind==='device'
    if(mobile && body.trusted!==true) throw Error('请先确认使用可信的私人 Wi-Fi。')
    const ip=mobile&&!sandbox?wifi():loop
    const host='http://'+ip+':4321'
    const ledger=new Ledger(':memory:')
    const srv=serve(ledger,'',kind==='study'?'trial':'demo',mobile&&!sandbox?host:'')
    try {
      srv.listen(sandbox?0:4321,ip)
      await once(srv,'listening')
    } catch {
      ledger.db.close()
      throw Error('4321 端口不可用。请先关闭旧的试用服务。')
    }
    const r=run={id:token(),kind,ledger,srv,base:'http://'+ip+':'+srv.address().port+'/',start:Date.now()}
    try {
      if(mobile){
        r.qr=qr(r.base)
        r.draft={observation:token(),version:0,platform:'',checks:Array(4).fill('unknown')}
        r.timer=setTimeout(()=>void expire(r),20*60*1000)
        return
      }
      // Only open blank isolated contexts. Never click, type or navigate a participant's relay.
      const { chromium }=await import('@playwright/test')
      const browser=r.browser=await chromium.launch(sandbox?{headless:true}:{channel:'chrome',headless:false})
      const a=await browser.newContext({viewport:null,locale:'en-US',acceptDownloads:false})
      const b=await browser.newContext({viewport:{width:390,height:844},locale:'en-US',acceptDownloads:false})
      const first=await a.newPage()
      const second=await b.newPage()
      const instructions=prompts.map(t=>'<p>'+t.replaceAll('&','&amp;').replaceAll('<','&lt;')+'</p>').join('')
      await second.setContent('<meta charset="utf-8"><title>B · Friend</title><style>body{font:16px/1.45 system-ui;color:#18382d;margin:22px}p:nth-of-type(-n+3){color:#496158;font-size:14px}h2{margin:0}</style><h2>B · Friend</h2>'+instructions)
      await first.goto(r.base,{timeout:12000})
      await first.getByText('Find a pet like yours').first().waitFor({timeout:8000})
      await second.bringToFront()
      if(kind==='study') study.start(body)
      r.start=Date.now()
    } catch(e) {
      await stop()
      if(e.message.startsWith('请核对')) throw e
      throw Error('隔离浏览器启动失败。请检查 Google Chrome 和项目的 Playwright 依赖。未登记新受试者。')
    }
  }
  async function act({action,id,...body}) {
    if(action==='state') return
    if((run?.id||'')!==(id||'')) throw Error('场次已变，请刷新测试台。')
    if(action==='begin') return begin(body.kind,body)
    if(action==='folder' && !sandbox) return open(dir)
    if(run && ['freeze','finish','deviceDraft','deviceResult'].includes(action) && fingerprint(root)!==build)
      throw Error('构建已变。请记录技术中断或停止测试，退出后重新启动。')
    if(action==='freeze' && run && run.kind!=='device' && !run.stats){
      run.stats=evidence(run.ledger)
      run.seconds=Math.round((Date.now()-run.start)/1000)
      return
    }
    if(action==='finish' && run?.kind==='study' && run.stats){
      study.finish(body,run.stats,run.seconds)
      return stop()
    }
    if(run?.kind==='device' && ['deviceDraft','deviceResult','end'].includes(action)){
      const {observation,version}=run.draft
      if(body.version!==version) throw Error('另一个窗口已更新草稿，请刷新核对。')
      if(action==='end'){
        await stop()
        rmSync(draftFile,{force:true})
        return
      }
      const {platform,checks}=cleanDraft(body)
      if(action==='deviceDraft'){
        const draft={platform,checks,observation,version:version+1}
        save(draftFile,{...draft,source,build})
        run.draft=draft
        return
      }
      if(!platform || body.confirmed!==true || checks.every(x=>x==='unknown') ||
        platform!==run.draft.platform || checks.some((v,i)=>v!==run.draft.checks[i]))
        throw Error('请选择手机系统和至少一项结果，核对草稿并确认本人实测。')
      const current=devices()
      current[platform]={build,source,revision,checks,observation}
      save(deviceFile,current)
      await stop()
      rmSync(draftFile,{force:true})
      return
    }
    if(action==='end'){
      if(run?.kind==='study'||(!run && study.status().pending)) study.end(body.reason)
      return stop()
    }
    throw Error('无法执行此操作，请刷新。')
  }
  const panel=createServer(async(req,res)=>{
    res.setHeader('Cache-Control','no-store')
    res.setHeader('Referrer-Policy','no-referrer')
    res.setHeader('Content-Security-Policy',"default-src 'self'; img-src 'self' data:; object-src 'none'; frame-ancestors 'none'; base-uri 'none'; form-action 'none'")
    const reply=(status,v)=>{res.writeHead(status,{'Content-Type':'application/json'});res.end(JSON.stringify(v))}
    if('http://'+req.headers.host!==origin) return reply(403,{})
    const files=new Map([['/',['index.html','text/html']],['/panel.js',['panel.js','text/javascript']],['/panel.css',['panel.css','text/css']],['/paw.svg',['../../web/public/paw.svg','image/svg+xml']]])
    if(req.method==='GET' && files.has(req.url)){
      const [name,type]=files.get(req.url)
      res.writeHead(200,{'Content-Type':type+'; charset=utf-8'})
      return res.end(readFileSync(join(here,name)))
    }
    if(req.method!=='POST'||req.url!=='/control'||req.headers.origin!==origin||req.headers['x-field']!==secret)
      return reply(403,{})
    if(busy) return reply(409,{error:'正在处理上一项操作。'})
    busy=true
    try {
      let raw=''
      for await(const chunk of req){raw+=chunk;if(raw.length>4096)throw Error('请求过长')}
      const body=JSON.parse(raw)
      if(body.action==='quit' && !run) {
        reply(200,{quit:true})
        setImmediate(()=>panel.close())
        return
      }
      await act(body)
      reply(200,taskState())
    } catch(e){reply(400,{error:e.message.slice(0,150)})}
    finally {busy=false}
  })
  panel.listen(port,loop)
  await once(panel,'listening')
  origin='http://'+loop+':'+panel.address().port
  // Only the in-process test runner can access the disposable sandbox contexts.
  return {origin,url:origin+'/#'+secret,
    ...(sandbox?{expirePhone:()=>expire(run),testPages:()=>run.browser.contexts().map(c=>c.pages()[0])}:{}),
    close:async()=>{await stop();await closeServer(panel)}}
}
if(process.argv[1] && pathToFileURL(process.argv[1]).href===import.meta.url) {
  process.umask(0o077)
  try {
    const panel=await startPanel()
    for(const sig of ['SIGINT','SIGTERM','SIGHUP']) process.once(sig,async()=>{await panel.close();process.exit()})
    console.log('测试台已启动。请保留此窗口，退出时在网页点「退出测试台」或按 Control+C。')
    if(process.env.PAW_NO_OPEN!=='1') open(panel.url)
  } catch(e){console.error(e.code==='EADDRINUSE'?'测试台已打开。请返回原测试台，或先在原终端按 Control+C。':e.message);process.exit(1)}
}
