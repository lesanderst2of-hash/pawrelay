import assert from 'node:assert/strict'
import {existsSync,mkdirSync} from 'node:fs'
import {chromium,webkit} from '@playwright/test'
import golden from '../../ml/export/golden.json' with { type:'json' }
import {fileURLToPath,pathToFileURL} from 'node:url'
const guide=process.argv[2]?pathToFileURL(process.argv[2]):new URL('../../submission/judge.html',import.meta.url)
const out=fileURLToPath(new URL('../../local-run/phase18/',import.meta.url))
mkdirSync(out,{recursive:true})
for(const engine of [chromium,webkit]){
  const browser=await engine.launch()
  try {
    // WebKit offline emulation blocks even an empty local file. Deny network routes
    // in both engines, and also enable Chromium's offline emulation.
    const page=await browser.newPage({offline:engine===chromium})
    await page.route(/^https?:/i,route=>route.abort())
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
      assert.ok(await page.locator('#fig select,#fig input,#fig button').evaluateAll(xs=>
        xs.every(x=>x.getBoundingClientRect().height>=44)))
      await contains('#fig-score','7.66%')
      await contains('#fig-rank','#4 of 9')
      await contains('#fig-viewsOnly','#1')
      await contains('#fig-queue [aria-current]','Fig')
      await contains('#fig-history','169 held-out')
      await click('42 months')
      await contains('#fig-score','45.30%')
      await contains('#fig-rank','#1 of 9')
      await contains('#fig-movement','Olive, Pepper, Nori')
      await contains('#fig-viewsOnly','#1')
      await page.selectOption('#fig-primaryColor','black')
      await contains('#fig-score','45.30%')
      await contains('#fig-rank','#1 of 9')
      await page.fill('#fig-views','999')
      await contains('#fig-viewsOnly','#9')
      await contains('#fig-score','45.30%')
      await click('High score')
      await contains('#fig-score','51.21%')
      await contains('#fig-history','51.9%')
      await contains('#fig-history','37.9% (25 of 66)')
      await fits()
      await page.locator('#fig').screenshot({path:out+engine.name()+'-fig-'+width+'.png'})
      await page.locator('#fig-result summary').click()
      await contains('#fig-formula','ranking points')
      await fits()
      await page.locator('#fig-result summary').click()
      for(const [id,values,ok] of [['ageMonths',['','-1','1.5','361'],'42'],['views',['','-1','1.5','1000'],'0']]){
        for(const value of values){
          await page.fill('#fig-'+id,value)
          assert.ok(await page.locator('#fig-result').isHidden())
          await contains('#fig-error','Enter')
        }
        await page.fill('#fig-'+id,ok)
        assert.ok(await page.locator('#fig-result').isVisible())
      }
      await page.fill('#fig-ageMonths','256')
      await contains('#fig-band','Outside observed')
      assert.ok(!(await page.locator('#fig-history').innerText()).includes('held-out'))
      await page.fill('#fig-ageMonths','255')
      await contains('#fig-band','Historical scores')
      await page.selectOption('#fig-size','unknown')
      await contains('#fig-band','Outside observed')
      const results=await page.evaluate(samples=>samples.map(({pet})=>{
        for(const [id,value] of Object.entries(pet))document.querySelector('#fig-'+id).value=value
        document.querySelector('#fig-ageMonths').dispatchEvent(new Event('input',{bubbles:true}))
        return [document.querySelector('#fig-score').textContent,document.querySelector('#fig-band').textContent]
      }),golden)
      for(const [i,{pet,riskP}] of golden.entries()){
        assert.equal(results[i][0],(100*riskP).toFixed(2)+'%')
        assert.equal(results[i][1].startsWith('Outside'),pet.ageMonths>255||pet.sex==='unknown'||pet.size==='unknown')
      }
      await click('1 month')
      await contains('#fig-score','7.66%')
      await contains('#sum','RM60.90')
      await contains('#money','RM529.50')
      await contains('#threshold','4 of 30')
      await contains('#journey-net','RM0.00')
      for(const [i,label,value] of [[1,'Hold last gift','8.70'],[2,'Reach goal','17.80'],[3,'Return after 24h','17.80'],[4,'Reverse last gift','8.70'],[5,'Give again','17.80']]){
        await click(label)
        await contains('#journey-net','RM'+value)
        const totals=await page.locator('#journey-stats strong').allTextContents()
        assert.deepEqual(totals.map(Number),[3,2,i===1||i>=4?1:2,i===1||i===4?1:2,i>=3?1:0])
        if(i===4)await contains('#journey-money','RM20.41 gross − RM2.61 fees − RM9.10 reversed net')
        await fits()
      }
      await page.locator('#impact').screenshot({path:out+engine.name()+'-community-'+width+'.png'})
      await click('Filter noise')
      await page.locator('#traffic summary').click()
      await contains('#transfer','271.2 kB → 75.9 kB')
      await contains('#transfer','269.7 kB → 76.0 kB')
      await fits()
      await page.locator('#traffic summary').click()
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
      await click('Low turnout');await contains('#money','−RM13.80');await contains('#money','2 more');await contains('#threshold','fall short')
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
    for(const width of [320,390,768,1024,1440]){
      await page.setViewportSize({width,height:900})
      await page.reload()
      await page.getByRole('link',{name:'Try the model',exact:true}).click()
      await contains('#fig-rank','#4 of 9')
      await click('42 months')
      await contains('#fig-rank','#1 of 9')
      await click('High score')
      await contains('#fig-history','25 of 66')
      await page.selectOption('#fig-species','dog')
      await page.selectOption('#fig-size','extra_large')
      await page.fill('#fig-views','21')
      await contains('#fig-viewsOnly','#9')
      await fits()
      assert.ok(await page.locator('#fig-queue li').evaluateAll(items=>items.every(x=>x.scrollWidth<=x.clientWidth)))
    }
    assert.deepEqual(errors,[])
    console.log('PASS offline '+engine.name()+' desktop and mobile · 20 reference profiles, score bands, unsupported inputs, links, assets, receipts, community replay, cache, break-even, policies, refunds, limits, no network')
  } finally {await browser.close()}
}
