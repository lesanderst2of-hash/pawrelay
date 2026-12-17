import assert from 'node:assert/strict'
import {existsSync,mkdirSync} from 'node:fs'
import {chromium,webkit} from '@playwright/test'
import {fileURLToPath} from 'node:url'
const guide=new URL('../../submission/judge.html',import.meta.url)
const out=fileURLToPath(new URL('../../local-run/phase13/',import.meta.url))
mkdirSync(out,{recursive:true})
for(const engine of [chromium,webkit]){
  const browser=await engine.launch()
  try {
    const page=await browser.newPage()
    const errors=[]
    page.on('pageerror',e=>errors.push(e.message))
    page.on('console',m=>{if(m.type()==='error')errors.push(m.text())})
    page.on('request',r=>{if(!r.url().startsWith('file:'))errors.push('unexpected external request')})
    page.setDefaultTimeout(4000)
    await page.goto(guide.href)
    const click=name=>page.getByRole('button',{name}).click()
    const contains=async(selector,text)=>assert.ok((await page.locator(selector).innerText()).includes(text),selector+' expected '+text)
    const fits=async()=>assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth))
    for(const href of await page.locator('a,img').evaluateAll(els=>els.map(e=>e.href||e.src))){
      const url=new URL(href)
      assert.equal(url.protocol,'file:')
      assert.ok(existsSync(url),url.pathname)
    }
    assert.equal(await page.evaluate(()=>[...document.images].every(i=>i.complete&&i.naturalWidth>0)),true)
    for(const width of [1280,360]){
      await page.setViewportSize({width,height:820})
      await page.reload()
      await contains('#sum','RM60.90')
      await contains('#money','RM529.50')
      await contains('#comparison','124 of 346')
      await contains('#gain','30 more long waits')
      await fits()
      await page.screenshot({path:out+engine.name()+'-guide-'+width+'.png',fullPage:true})
      await page.locator('#planner summary').click()
      await contains('#three','RM3.64')
      await contains('#two','RM2.61')
      await fits()
      await page.locator('#planner summary').click()
      await click('Friend finishes');await contains('#sum','RM70.00')
      await click('Refund friend');await contains('#stage','LINK REOPENED')
      await contains('#sum','RM60.90')
      for(const [label,count] of [['Risk only',144],['No fifth turn',134],['No prediction',94],['Low exposure',86],['Blended',124]]){
        await click(label);await contains('#comparison',count+' of 346');await fits()
      }
      await click('3 refunds');await contains('#money','RM469.50');await contains('#money','RM496.80')
      await click('Low turnout');await contains('#money','−RM13.80');await contains('#money','2 more')
      await page.fill('#donors','0');await contains('#money','−RM22.50')
      await page.fill('#refunds','1');assert.ok(await page.locator('#money').isHidden())
      await click('Base case')
      await page.fill('#gift','10.41')
      await contains('#money','RM273.00')
      await page.fill('#gift','10.415')
      assert.ok(await page.locator('#money').isHidden())
      await click('Base case')
      await page.fill('#donors','1000');await page.fill('#gift','200');await fits()
      await page.fill('#refunds','1000');await contains('#money','cannot be covered')
      await fits()
    }
    assert.deepEqual(errors,[])
    console.log('PASS offline '+engine.name()+' desktop and mobile · links, assets, receipts, policies, refunds, limits, no network')
  } finally {await browser.close()}
}
