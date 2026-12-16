// Capture the production build in two fresh, independent local Chromium sessions.
// The only recording aids are a pointer, focus ring and redaction of ephemeral identifiers.
import {chromium,expect} from '@playwright/test'
import {Ledger} from '../../api/store.ts'
import {serve} from '../../api/server.ts'
import {once} from 'node:events'
import {mkdirSync,writeFileSync} from 'node:fs'
import {setTimeout as sleep} from 'node:timers/promises'
const dir=process.argv[2]||'local-run/recording'
mkdirSync(dir,{recursive:true})
const server=serve(new Ledger(':memory:'))
server.listen(0,'127.0.0.1')
await once(server,'listening')
const base='http://127.0.0.1:'+server.address().port
const browser=await chromium.launch({headless:true})
const size={width:1280,height:760}
const times=[], paths={}
const quick=process.env.PAW_REHEARSE==='1'
const pause=ms=>sleep(quick?80:ms*.38)
async function newSession(id){
 const ctx=await browser.newContext({locale:'en-US',viewport:size,recordVideo:{dir,size},reducedMotion:'reduce'})
 await ctx.addInitScript(()=>{
  document.addEventListener('DOMContentLoaded',()=>{
   const sheet=document.createElement('style')
   sheet.textContent='input[aria-label="Relay link"], .receipt>small, .order>div:first-child b{filter:blur(9px)!important} .order>div:first-child b{display:inline-block} dialog input[aria-label="Relay link"]{color:transparent!important;text-shadow:none!important;caret-color:transparent!important}'
   document.head.append(sheet)
   const cursor=document.createElement('span')
   cursor.style.cssText='position:fixed;display:none;z-index:9999;width:19px;height:19px;border:3px solid white;border-radius:50%;background:#de5327;box-shadow:0 1px 6px #0006;pointer-events:none;transform:translate(-50%,-50%)'
   document.addEventListener('pointermove',e=>{const root=document.querySelector('dialog[open]')||document.body
    if(cursor.parentElement!==root)root.append(cursor)
    cursor.style.display='block';cursor.style.left=e.clientX+'px';cursor.style.top=e.clientY+'px'
   })
   document.addEventListener('pointerdown',()=>cursor.animate([{scale:1.8},{scale:1}],{duration:450}))
  })
 })
 const page=await ctx.newPage()
 page.setDefaultTimeout(19000)
 paths[id]={file:(await page.video().path()).split('/').at(-1),start:Date.now()}
 return page
}
const btn=(p,name)=>p.getByRole('button',{name})
const has=(p,t)=>expect(p.getByText(t).first()).toBeVisible()
async function point(l){
 await l.evaluate(el=>el.scrollIntoView({block:'nearest',behavior:'instant'}))
 const b=await l.boundingBox()
 if(!b)throw Error('Invisible control')
 await l.page().mouse.move(b.x+b.width*.52,b.y+b.height*.5,{steps:quick?1:3})
 await pause(370)
}
async function click(l){await point(l);await l.click();await pause(400)}
async function center(l,off=140){
 await l.evaluate((el,n)=>window.scrollTo({top:window.scrollY+el.getBoundingClientRect().y-n,behavior:'smooth'}),off)
 await pause(800)
}
async function scene(n,id='a'){
 if(times.length)await pause(1000)
 times.push({n,id,at:Date.now()})
 console.log(n,id)
}
let a,b
try{
 a=await newSession('a')
 await a.goto(base+'/')
 await has(a,'Find a pet like yours')
 await pause(300)
 await scene(1)
 await pause(1700)
 await click(a.getByRole('link',{name:'Demo studio'}))
 await has(a,'New pet')
 await scene(2)
 await click(btn(a,'New pet'))
 await a.getByLabel('Pet name').pressSequentially('Fig',{delay:110})
 await a.getByLabel('Age in months').fill('1')
 for(const [name,v] of [['Sex','male'],['Adult size','medium'],['Coat color','golden']]){
 const l=a.getByRole('combobox',{name});await point(l);await l.selectOption(v)
 }
 await click(btn(a,'Create project'))
 await has(a,'With model #4')
 await center(a.locator('.selection'))
 await scene(3)
 await point(a.getByText('With model #4'))
 await click(btn(a,'Edit pet'))
 await a.getByLabel('Age in months').fill('42')
 await pause(550)
 await click(btn(a,'Save changes'))
 await has(a,'With model #1')
 await point(a.getByText('With model #1'))
 await scene(4)
 await click(btn(a,'Why this position?'))
 await center(a.locator('.rank-audit'),32)
 await click(a.getByRole('switch'))
 await has(a,'Model off')
 await pause(800)
 await click(a.getByRole('switch'))
 await point(a.locator('.ra-table'))
 await scene(5)
 await a.goto(base+'/')
 await click(a.getByText('Find a pet like yours'))
 await center(a.locator('.catalogbar'),28)
 await click(btn(a,'Cats'))
 await a.getByLabel('Coat color').selectOption('golden')
 await pause(600)
 await click(a.getByRole('link',{name:'Meet Milo'}))
 await has(a,'RM52.20 net raised')
 await scene(6)
 await center(a.locator('.goal'),190)
 await point(a.getByText('Net for food'))
 await click(btn(a,'Continue with RM10.00'))
 await click(btn(a,'Simulate payment'))
 await has(a,'RM60.90 net raised')
 await scene(7)
 await click(a.getByText('Test payment tools'))
 await center(a.locator('.goal'),54)
 await click(btn(a,'Replay confirmation'))
 await has(a,'Confirmation replayed')
 await point(a.getByText('RM60.90 net raised'))
 await scene(8)
 await click(btn(a,'Pass the relay'))
 await expect(btn(a,'Save PNG')).toBeEnabled()
 await a.locator('input[type=file]').setInputFiles('web/public/pets/pepper.jpg')
 await expect(btn(a,'Save PNG')).toBeEnabled()
 await point(a.locator('canvas'))
 await pause(900)
 const url=await a.getByLabel('Relay link').inputValue()
 if(new URL(url).origin!==base)throw Error('Wrong origin')
 await click(btn(a,'Copy link'))
 b=await newSession('b')
 await b.goto(url)
 await has(b,'RM9.10 still needed')
 await scene(9,'b')
 await center(b.locator('.goal'),190)
 await point(b.getByText('RM9.10 still needed'))
 await point(btn(b,'Cover the rest'))
 await pause(900)
 await scene(10,'b')
 await click(btn(b,'Continue with RM10.41'))
 await click(btn(b,'Simulate payment'))
 await has(b,'Fully funded')
 await point(b.getByText('Fully funded'))
 await a.keyboard.press('Escape')
 await a.goto(base+'/evidence')
 await has(a,'RM9.10')
 await center(a.getByText('Relay activity'),45)
 await scene(11)
 await point(a.getByText('Simulated relay net'))
 await click(a.getByText('How we limit abuse'))
 await center(a.getByText('Relay activity'),44)
 await a.goto(base+'/p/milo')
 await has(a,'1 relay payment · RM9.10 net')
 await center(a.locator('.history'),50)
 await scene(12)
 await click(a.getByText('Test ledger & refunds'))
 await click(a.locator('.order').filter({hasText:'RM10.41'}).getByRole('button'))
 await click(btn(a,'Confirm test refund'))
 await has(a,'0 relay payments · RM0.00 net')
 await center(a.locator('.goal'),150)
 await has(a,'RM9.10 still needed')
 await b.reload()
 await has(b,'Payment refunded')
 await scene(13)
 await a.goto(base+'/evidence')
 await has(a,'Passed · 20 distinct inputs')
 await center(a.getByText('Does it find long waits?'),168)
 await click(a.getByText('Validation and failure cases'))
 await center(a.getByText('Does it find long waits?'),46)
 await point(a.getByText('Average precision',{exact:true}))
 await scene(14)
 await center(a.getByText('Monthly scenarios'),92)
 await point(a.getByText('RM552.00 net',{exact:true}))
 await pause(1200)
 await scene(15)
 await center(a.getByText('What a gift covers'),126)
 await point(a.getByText('Payment partner',{exact:true}))
 await pause(1200)
 await a.goto(base+'/demo')
 await point(btn(a,'New pet'))
 await pause(1300)
 times.push({at:Date.now()})
}finally{
 for(const [id,page] of Object.entries({a,b}))if(page){paths[id].end=Date.now();await page.context().close()}
 await browser.close()
 server.closeAllConnections()
 server.close()
 writeFileSync(dir+'/timings.json',JSON.stringify({times,paths},null,2))
}
