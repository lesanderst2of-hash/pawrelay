import {api,rm} from '/web/src/api.ts'
import {rank,unavailable} from '/web/src/ranking.ts'
import {infer} from '/web/src/validation.ts'
import {fee,net} from '/contracts/money.ts'
import {plan} from './split.mjs'

const $=id=>document.getElementById(id)
const text=(id,value)=>{$(id).textContent=value}
const show=(id,on)=>{$(id).hidden=!on}
const [model,photos]=await Promise.all([
  import('/ml/export/predict.ts').catch(()=>null),
  fetch('/planner/photos.json').then(r=>r.json()).catch(()=>({})),
])
let projects=[],selected='milo',current,alternative,request=0,ready=false,invitation=0
const choice=$('project')
const input=$('cap')
const buttons=document.querySelectorAll('[data-cap]')
const runModel=p=>model?.rankEnabled && localStorage.getItem('pr:ranking')!=='views' ? infer(model.predict,p):unavailable
const fingerprint=p=>JSON.stringify([p.id,p.revision,p.netSen,p.reservedNetSen,p.availableNetSen,p.targetNetSen])
const readCap=()=>input.validity.valid?Math.round(input.valueAsNumber*100):null
function clearInvite(){
  invitation++
  text('sync','')
  $('url').value=''
  show('invite',false)
  text('notice','')
  $('prepare').disabled=false
}
function row(label,gross,count=1){
  const tr=document.createElement('tr')
  const title=document.createElement('th')
  title.scope='row'
  title.textContent=label
  tr.append(title)
  for(const n of [gross,fee(gross),net(gross)]){
    const td=document.createElement('td')
    td.textContent=rm(n*count)
    tr.append(td)
  }
  return tr
}
function renderPlan(){
  clearInvite()
  show('actions',false)
  show('breakdown',false)
  const p=current, cap=readCap()
  for(const b of buttons)b.setAttribute('aria-pressed',String(Number(b.dataset.cap)===cap))
  show('controls',!!p.availableNetSen)
  const gap=p.availableNetSen
  function message(title,body){text('headline',title);text('summary',body)}
  if(!gap){
    if(p.remainingNetSen===0)message('Fully funded','This week’s food is covered. No more gifts are needed.')
    else message('The rest is reserved','Wait for the pending payment to settle or expire. No invitation can be prepared right now.')
    return
  }
  if(!cap){message('Check the limit','Enter RM5 to RM200 with up to two decimal places.');return}
  if(gap>1000000){message('Outside this planner’s range','The largest supported net gap is RM10,000.');return}
  const {gifts,totalGross,totalFee}=plan(gap,cap)
  const n=gifts.length
  message(n===1?'One gift would do it':n+' gifts would do it',
    'At a limit of '+rm(cap)+', '+rm(totalGross)+' would put '+rm(gap)+' toward food after '+rm(totalFee)+' in fees.'+
    (p.reservedNetSen?' The reserved amount would still be pending.':''))
  const body=document.querySelector('tbody')
  body.replaceChildren()
  for(let i=0;i<n-1;){
    let j=i+1
    while(j<n-1 && gifts[i]===gifts[j])j++
    body.append(row(j-i===1?String(i+1):(j-i)+' × '+rm(gifts[i]).slice(0,-3),gifts[i],j-i))
    i=j
  }
  body.append(row('Finish',gifts[n-1]))
  const total=document.createElement('tr')
  for(const value of ['Total',rm(totalGross),rm(totalFee),rm(gap)]){
    const cell=document.createElement(total.childElementCount?'td':'th')
    cell.textContent=value
    total.append(cell)
  }
  document.querySelector('tfoot').replaceChildren(total)
  text('strategy',(n===1?'Choose the exact remaining amount.':'Use the fixed gift buttons first, then cover the available balance.')+
    ' Each simulated gift costs RM1 + 3% in fees.')
  show('breakdown',true)
  show('alternative',false)
  if(n>1){
    // Find the first cap at which the minimum turn count falls. Feasibility is monotonic.
    let low=cap+1, high=Math.min(20000,Math.floor(cap*1.25))
    if(low<=high && plan(gap,high).gifts.length<n){
      while(low<high){
        const mid=Math.floor((low+high)/2)
        if(plan(gap,mid).gifts.length<n)high=mid
        else low=mid+1
      }
      const shorter=plan(gap,low)
      alternative=low
      text('trade','With a limit of '+rm(low)+' per person, '+shorter.gifts.length+(shorter.gifts.length===1?' gift':' gifts')+
        ' could cover the same amount with '+rm(totalFee-shorter.totalFee)+' less in fees.')
      text('compare','Compare at '+rm(low)+' →')
      show('alternative',true)
    }
  }
  show('actions',true)
}
function renderProject(p,ranked){
  current=p
  selected=p.id
  choice.value=p.id
  const pos=ranked.items.findIndex(item=>item.p.id===p.id)
  const item=ranked.items[pos]
  const why=pos<0?'This project is funded.':ranked.fallback?'Model off or unavailable. Ordered by lowest exposure.':
    item.rescued?'This position is reserved for a less-seen pet.':
    'Position '+(pos+1)+' uses the wait estimate (60%), low exposure (25%) and remaining share (15%).'
  text('why',why+(item?.prediction.outOfSupport?' This profile includes unknown or out-of-range attributes. Interpret the estimate with care.':''))
  const named=photos[p.id]===p.pet.species
  $('photo').classList.toggle('placeholder',!named)
  $('photo').src=named?'/pets/'+p.id+'.jpg':'/paw.svg'
  text('animal',p.name+' · '+p.pet.species)
  text('profile',p.beneficiary+' · '+p.views7d+' views this week')
  text('goal',rm(p.targetNetSen)+' goal')
  text('paid',rm(p.netSen)+' raised')
  $('meter').max=p.targetNetSen
  $('meter').value=p.netSen
  text('gap',rm(p.availableNetSen))
  text('held',p.reservedNetSen?rm(p.reservedNetSen)+' is pending. This plan excludes it.':'')
  $('detail').href='/p/'+p.id
  text('sync','')
  renderPlan()
}
function renderList(){
  const ranked=rank(projects,runModel)
  const all=ranked.items.map(item=>item.p).concat(projects.filter(p=>p.status==='funded'))
  choice.replaceChildren(...all.map((p,i)=>new Option((p.status==='funded'?'Funded':'#'+(i+1))+' · '+p.name,p.id)))
  const chosen=all.find(p=>p.id===selected)||all[0]
  if(!chosen)throw Error('No open projects')
  renderProject(chosen,ranked)
}
function fail(){
  clearInvite()
  current=undefined
  ready=false
  show('workspace',false)
  show('loading',false)
  text('error','Balance unavailable. No estimate shown. Refresh to try again.')
}
async function refresh(force=false){
  const seq=++request
  try{
    const result=await (ready?api.projects():api.demo())
    if(seq!==request)return
    const next=result.projects
    const changed=current && fingerprint(current)!==fingerprint(next.find(p=>p.id===selected)||{})
    const redraw=force||!ready||JSON.stringify(projects)!==JSON.stringify(next)
    projects=next
    ready=true
    text('error','')
    show('loading',false)
    show('workspace',true)
    if(redraw)renderList()
    if(changed)text('sync','Balance changed. Review the new plan before sharing.')
  }catch{if(seq===request)fail()}
}
function setCap(n){input.value=(n/100).toFixed(2);renderPlan()}
for(const b of buttons)b.onclick=()=>setCap(Number(b.dataset.cap))
$('compare').onclick=()=>{setCap(alternative);input.focus()}
input.oninput=()=>renderPlan()
choice.onchange=()=>{selected=choice.value;renderList()}
$('refresh').onclick=()=>refresh(true)
$('dismiss').onclick=()=>{clearInvite();show('actions',true);$('prepare').focus()}
async function stillCurrent(id,p,code){
  // Reset can restore identical balances but invalidate every prior invitation.
  const {project}=await api.snapshot(p.id,code)
  if(id!==invitation)return false
  if(fingerprint(p)!==fingerprint(project)||!project.availableNetSen){
    clearInvite()
    show('actions',false)
    await refresh(true)
    return false
  }
  return true
}
$('prepare').onclick=async()=>{
  const p=current,id=++invitation
  $('prepare').disabled=true
  text('sync','Checking the current balance…')
  try {
    if(!await stillCurrent(id,p))return
    const {url,shareCode}=await api.relay(p.id)
    if(id!==invitation || !await stillCurrent(id,p,shareCode))return
    if(url!==location.origin+'/r/'+shareCode)throw Error('Wrong origin')
    $('url').value=url
    text('sync','')
    show('actions',false)
    show('invite',true)
    $('url').focus()
    $('url').select()
  }catch{if(id===invitation)fail()}
  finally{if(id===invitation)$('prepare').disabled=false}
}
$('copy').onclick=async()=>{
  const id=invitation,p=current
  try{
    const code=new URL($('url').value).pathname.slice(3)
    if(!await stillCurrent(id,p,code))return
    try{
      await navigator.clipboard.writeText($('url').value)
      if(id===invitation)text('notice','Link copied. Only the current project link is included.')
    }catch{
      if(id!==invitation)return
      $('url').focus();$('url').select()
      text('notice','Link selected. Use your device’s Copy command.')
    }
  }catch(e){
    if(id!==invitation)return
    if(e.code==='NOT_FOUND'){
      clearInvite()
      await refresh(true)
      if(ready)text('sync','Link expired. Prepare a new one for this balance.')
    }else fail()
  }
}
await refresh()
window.addEventListener('storage',e=>{if(e.key==='pr:ranking'||e.key===null)refresh(true)})
window.addEventListener('focus',()=>refresh())
window.addEventListener('pageshow',e=>{if(e.persisted)refresh(true)})
setInterval(()=>{if(!document.hidden)refresh()},12000)
