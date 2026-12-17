// Runs inside the generated guide closure, with the production rank() and predict().
const get = id => document.getElementById('fig-'+id)
const say = (key,value) => {get(key).textContent=value}
const asPercent = n => (100*n).toFixed(1)+'%'
const fixed = {species:'cat',ageMonths:1,sex:'male',size:'medium',primaryColor:'golden'}
const cases = [fixed,{...fixed,ageMonths:42},{...fixed,ageMonths:42,sex:'female'}]
const presets = [...document.querySelectorAll('#fig [data-case]')]
for(const [key,list] of Object.entries({species:['cat','dog'],sex:sexes,size:sizes,primaryColor:colors})){
  for(const v of list)get(key).add(new Option((v[0].toUpperCase()+v.slice(1)).replace('_',' '),v))
}
function scenario(pet,views7d) {
  const all=[...pool,{id:'fig',name:'Fig',pet,views7d,status:'open',remainingNetSen:7000,targetNetSen:7000}]
  const options={day:'2026-12-17'}
  const blended=rank(all,predict,options)
  const byViews=rank(all,()=>unavailable,options)
  const noGuard=rank(all,predict,{...options,guard:false})
  const ids=r=>r.items.map(row=>row.p.id)
  return {order:ids(blended),views:ids(byViews).indexOf('fig')+1,plain:ids(noGuard).indexOf('fig')+1,
    row:blended.items.find(r=>r.p.id==='fig'),list:blended.items,fallback:blended.fallback}
}
const baseline=scenario(fixed,0)
function renderFig(){
  const pet={...fixed}
  for(const key of Object.keys(fixed))pet[key]=key==='ageMonths'?get(key).valueAsNumber:get(key).value
  const views=get('views').valueAsNumber
  presets.forEach((b,i)=>b.setAttribute('aria-pressed',String(views===0 && JSON.stringify(pet)===JSON.stringify(cases[i]))))
  const problem=!get('ageMonths').validity.valid?'Enter an age in whole months from 0 to 360.':
    !get('views').validity.valid?'Enter a whole view count from 0 to 999.':''
  get('result').hidden=true
  say('error',problem)
  if(problem)return
  const {order,views:low,plain,row,list,fallback}=scenario(pet,views)
  if(fallback || row.prediction.riskP==null){
    say('error','Score unavailable. View counts alone put Fig at #'+low+'.')
    return
  }
  const movement=auditOrder(baseline.order,order,'fig')
  const probability=row.prediction.riskP
  say('score',(100*probability).toFixed(2)+'%')
  say('rank','#'+movement.after+' of '+order.length)
  say('viewsOnly','#'+low)
  say('plain','#'+plain)
  const names=ids=>ids.map(id=>pool.find(p=>p.id===id).name).join(', ')
  const changes=[]
  if(movement.passed.length)changes.push('Moved ahead of '+names(movement.passed)+'.')
  if(movement.passedBy.length)changes.push('Moved behind '+names(movement.passedBy)+'.')
  say('movement',changes.length?'From #'+movement.before+' in the one-month example. '+changes.join(' '):
    'The same pets remain ahead of Fig as in the one-month example.')
  const nodes=list.map(({p,rescued},i)=>{
    const li=document.createElement('li')
    li.textContent=(i+1)+'  '+p.name+(rescued?' ★':'')
    if(p.id==='fig')li.setAttribute('aria-current','true')
    return li
  })
  get('queue').replaceChildren(...nodes)
  const index=Math.min(9,Math.floor(10*probability))
  const bin=bands[index]
  const outside=row.prediction.outOfSupport
  get('cal').classList.toggle('caution',outside||!bin||Math.abs(bin.pred-bin.actual)>=.10)
  say('band',outside?'Outside observed inputs':!bin?'No historical comparison':
    'Historical scores from '+(index*10)+'% to under '+((index+1)*10)+'%')
  say('history',outside?'Unknown sex or size, or age above 255 months. Treat this score as exploratory.':
    !bin?'No held-out listings in this score band.':
    'Across '+bin.n+' held-out listings, the average estimate was '+asPercent(bin.pred)+
    '. The observed rate was '+asPercent(bin.actual)+' ('+Math.round(bin.actual*bin.n)+' of '+bin.n+').')
  say('formula','Wait estimate '+(100*weights.risk*probability).toFixed(2)+' + low exposure '+
    (100*weights.exposure*row.exposure).toFixed(2)+' + budget gap '+(100*weights.gap*row.gap).toFixed(2)+
    ' ≈ '+(100*row.score).toFixed(2)+' ranking points before the fifth-place rule.')
  get('result').hidden=false
}
function setFig(i){
  for(const [key,value] of Object.entries(cases[i]))get(key).value=value
  get('views').value=0
  renderFig()
}
presets.forEach((button,i)=>button.addEventListener('click',()=>setFig(i)))
get('fields').addEventListener('input',renderFig)
get('fields').addEventListener('change',renderFig)
setFig(0)
window.addEventListener('pageshow',e=>{if(e.persisted)renderFig()})
