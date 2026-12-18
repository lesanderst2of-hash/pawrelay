import {api,rm} from '/web/src/api.ts'
import {rank,unavailable} from '/web/src/ranking.ts'
import {infer} from '/web/src/validation.ts'
import {fee,net} from '/contracts/money.ts'
import {plan,team,customBound} from './split.mjs'

const $=id=>document.getElementById(id)
const text=(id,value)=>{$(id).textContent=value}
const show=(id,on)=>{$(id).hidden=!on}
const [model,photos]=await Promise.all([
  import('/ml/export/predict.ts').catch(()=>null),
  fetch('/planner/photos.json').then(r=>r.json()).catch(()=>({})),
])
let projects=[],selected='milo',current,alternative,request=0,ready=false,invitation=0
let link=''
const note=url=>'Help plan a week of pet food in this local demo. Check the fee and remaining gap before taking a turn, or just follow care updates. No real money moves. Open on this computer.\n'+url
const choice=$('project')
const input=$('cap')
const buttons=document.querySelectorAll('[data-cap]')
const runModel=p=>model?.rankEnabled && localStorage.getItem('pr:ranking')!=='views' ? infer(model.predict,p):unavailable
const fingerprint=p=>JSON.stringify([p.id,p.revision,p.netSen,p.reservedNetSen,p.availableNetSen,p.targetNetSen])
const readCap=()=>input.validity.valid?Math.round(input.valueAsNumber*100):null
function clearInvite(){
  invitation++
  text('sync','')
  link=''
  $('words').open=false
  $('message').value=''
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
let paired=false
const limits=[$('limitA'),$('limitB')]
function switchMode(enabled){
  paired=enabled
  $('common').setAttribute('aria-pressed',String(!paired))
  $('different').setAttribute('aria-pressed',String(paired))
  renderPlan()
}
$('common').onclick=()=>switchMode(false)
$('different').onclick=()=>switchMode(true)
for(const field of limits)field.oninput=()=>renderPlan()
function renderPlan(){
  clearInvite()
  show('actions',false)
  show('breakdown',false)
  const p=current, cap=readCap()
  for(const b of buttons)b.setAttribute('aria-pressed',String(Number(b.dataset.cap)===cap))
  show('modes',!!p.availableNetSen)
  show('controls',!!p.availableNetSen&&!paired)
  show('budgets',!!p.availableNetSen&&paired)
  show('turns',false)
  const gap=p.availableNetSen
  function message(title,body){text('headline',title);text('summary',body)}
  if(!gap){
    if(p.remainingNetSen===0)message('Fully funded','This week’s food is covered. No more gifts are needed.')
    else message('The rest is reserved','Wait for the pending payment to settle or expire. No invitation can be prepared right now.')
    return
  }
  if(!paired&&!cap){message('Check the limit','Enter RM5 to RM200 with up to two decimal places.');return}
  if(gap>1000000){message('Outside this planner’s range','The largest supported net gap is RM10,000.');return}
  if(paired){
    if(limits.some(x=>!x.validity.valid)){
      message('Check both budgets','Enter RM5 to RM200 for each person, with up to two decimal places.')
      return
    }
    const [a,b]=limits.map(x=>Math.round(x.valueAsNumber*100))
    const result=team(gap,a,b)
    if(!result){
      const bound=customBound(gap,a,b)
      if(bound.shortfall)message('Two turns fall short',
        'Even with custom amounts, the gap would still be '+rm(bound.shortfall)+' after fees. Keep both limits. A friend can also follow updates without giving.')
      else message('The buttons limit this plan',
        'Your budgets are enough. A custom checkout could accept '+rm(bound.a)+' from A and '+rm(bound.b)+' from B. This demo offers only RM5, RM10 and the exact remainder. No invitation was prepared.')

      return
    }
    const {a:x,b:y,first}=result
    const steps=first==='A'?[['A',x],['B',y]]:[['B',y],['A',x]]
    if(!steps[1][1])steps.pop()
    message('Friend '+first+(steps.length===2?' goes first':' can finish'),
      rm(x+y)+' total puts '+rm(gap)+' toward food after '+rm(x+y-gap)+' in fees.'+
      (p.reservedNetSen?' Reserved funds are still pending.':''))
    $('turns').replaceChildren(...steps.map(([who,gross],i)=>{
      const item=document.createElement('div')
      const title=document.createElement('b'),detail=document.createElement('span')
      title.textContent=(i===steps.length-1?'Finish':'First')+' · Friend '+who+' · '+rm(gross)
      detail.textContent=rm(net(gross))+' for food · '+rm(fee(gross))+' fee'
      item.append(title,detail)
      return item
    }))
    const hint=document.createElement('p')
    hint.className='muted'
    hint.textContent='Use the exact balance for the last turn. Refresh after each gift. Nobody has made a commitment.'
    $('turns').append(hint)
    show('turns',true)
    show('actions',true)
    return
  }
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
  if(current?.id!==p.id)for(const field of limits)field.value=field.defaultValue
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
  follow(p)
}
function renderList(){
  const ranked=rank(projects,runModel)
  const all=ranked.items.map(item=>item.p).concat(projects.filter(p=>p.status==='funded'))
  choice.replaceChildren(...all.map((p,i)=>new Option((p.status==='funded'?'Funded':'#'+(i+1))+' · '+p.name,p.id)))
  const chosen=all.find(p=>p.id===selected)||all[0]
  if(!chosen)throw Error('No open projects')
  renderProject(chosen,ranked)
}
let sequence=0
async function follow(p,post=false){
  const seq=++sequence
  if(post)$('thank').disabled=true
  if($('report').dataset.pet!==p.id)show('report',false)
  try{
    const r=await fetch('/planner/activity/'+p.id,{signal:AbortSignal.timeout(5000),
      ...(post?{method:'POST',headers:{'X-Planner-Action':'thank-you'}}:{})})
    if(!r.ok)throw Error()
    const m=await r.json()
    if(seq!==sequence||p!==current)return
    text('signal',p.name+' · '+rm(m.netSen)+' in retained referral proceeds')
    $('report').dataset.pet=p.id
    for(const [id,n] of Object.entries({opened:m.visits,started:m.starters,converted:m.converters,returned:m.returners}))text(id,n)
    const next=m.noted&&m.eligible?'Your thank-you is on the original link.':
      m.eligible?'The target is covered. Thank the group without asking for more.':
      !p.remainingNetSen?'The target is covered. No more gifts are needed.':
      p.reservedNetSen?'Wait for the pending checkout before inviting anyone else.':
      m.reversedSen?'A gift was reversed. Check the new balance before sharing.':
      !m.visits?'Prepare one link. A friend can open it in another browser on this computer.':
      !m.starters?'No checkout yet. Check the fee and the smallest affordable turn before sharing again.':
      !m.converters?'No retained gift yet. Check for abandoned or failed payments before another request.':
      'Use the current gap above to plan the next turn.'
    text('nudge',next)
    text('account','Referred receipts '+rm(m.grossSen)+' − fees '+rm(m.feeSen)+' − reversed net '+rm(m.reversedSen)+
      ' = '+rm(m.netSen)+'. The operator would absorb '+rm(m.lostSen)+' in unrecovered fees on refunds.')
    show('thanks',m.eligible&&!m.noted)
    text('draft',m.thanks)
    show('report',true)
  }catch{
    if(seq!==sequence||p!==current)return
    show('report',false)
    text('signal','Activity unavailable. Refresh to check the current state before retrying.')
  }finally{if(seq===sequence)$('thank').disabled=false}
}
$('thank').onclick=()=>follow(current,true)
function fail(){
  sequence++
  show('report',false)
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
    else follow(current)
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
    link=url
    $('message').value=note(link)
    $('url').value=url
    text('sync','')
    show('actions',false)
    show('invite',true)
    $('url').focus()
    $('url').select()
  }catch{if(id===invitation)fail()}
  finally{if(id===invitation)$('prepare').disabled=false}
}
$('copy').onclick=()=>copyInvite(false)
$('copyMessage').onclick=()=>copyInvite(true)
async function copyInvite(withNote){
  const id=invitation,p=current
  try{
    if(!link)return
    const code=new URL(link).pathname.slice(3)
    const field=$(withNote?'message':'url')
    const content=withNote?note(link):link
    if(!await stillCurrent(id,p,code))return
    try{
      await navigator.clipboard.writeText(content)
      if(id===invitation)text('notice',withNote?'Invitation copied. No message sent.':'Link copied. Only the current project link is included.')
    }catch{
      if(id!==invitation)return
      field.value=content;field.focus();field.select()
      text('notice',withNote?'Invitation selected. Use your device’s Copy command.':'Link selected. Use your device’s Copy command.')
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
