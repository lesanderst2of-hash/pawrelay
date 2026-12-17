import assert from 'node:assert/strict'
import {chromium,webkit,expect} from '@playwright/test'
import {pathToFileURL,fileURLToPath} from 'node:url'
import {readFileSync} from 'node:fs'
const source=process.argv[2]&&!process.argv[2].startsWith('--')?pathToFileURL(process.argv[2]):new URL('../../../submission/partner.html',import.meta.url)
const out=fileURLToPath(new URL('../../../local-run/phase19/',import.meta.url))
for(const engine of [chromium,webkit]){
  const browser=await engine.launch()
  try{
    const p=await browser.newPage()
    const errors=[]
    p.on('request',r=>{if(!r.url().startsWith('file:'))errors.push('unexpected request')})
    p.on('pageerror',e=>errors.push(e.message))
    await p.route(/^https?:/,r=>r.abort())
    await p.goto(source.href)
    assert.ok(await p.locator('img').evaluate(i=>i.complete&&i.naturalWidth>0))
    const shows=(id,s)=>expect(p.locator('#'+id)).toContainText(s,{timeout:2000})
    const click=s=>p.getByRole('button',{name:s,exact:true}).click()
    for(const width of [1180,360,320]){
      await p.setViewportSize({width,height:900})
      await shows('decision','Hold')
      await p.selectOption('#purpose','pool')
      await shows('fit','shared fund')
      await p.selectOption('#purpose','paused')
      await shows('fit','Pause new')
      await p.selectOption('#purpose','single')
      for(const id of ['owner','notice','update'])await p.check('#'+id)
      await shows('decision','second fictional')
      await click('Refund B')
      await shows('money','RM60.90');await shows('money','RM1.31')
      await p.locator('#walk').screenshot({path:out+engine.name()+'-partner-'+width+'.png'})
      for(const [key,msg] of [['One sen off','changed B'],['Same total, wrong fees','changed A, B'],['Duplicate B','duplicates B'],['Missing B','missing B']]){
        await click(key);await shows('verdict',msg);await shows('decision','corrected statement')
        assert.ok(await p.evaluate(()=>[document.documentElement,...document.querySelectorAll('table,.panel')].every(x=>x.scrollWidth<=x.clientWidth+1)))
      }
      await click('Both gifts')
      await p.fill('#coord','11.2');await shows('time','whole')
      await p.fill('#coord','24');await shows('time','16 over');await shows('decision','Reduce')
      await p.fill('#finance','0');await shows('decision','both roles')
      await click('Clear review');await shows('time','80 staff')
      assert.equal(await p.locator('input:checked').count(),0)
    }
    if(engine===chromium&&process.argv.includes('--print')){
      // Use about:blank, avoiding a local file path in PDF metadata.
      const page=await browser.newPage()
      await page.setContent(readFileSync(source,'utf8'))
      await page.evaluate(()=>document.fonts.ready)
      await page.pdf({path:fileURLToPath(new URL('PawRelay-shelter-brief.pdf',source)),preferCSSPageSize:true,printBackground:true})
    }
    assert.deepEqual(errors,[])
    console.log('PASS',engine.name(),'partner offline, purpose, refund, mismatches, workload and reset at 1180/360/320')
  }finally{await browser.close()}
}
