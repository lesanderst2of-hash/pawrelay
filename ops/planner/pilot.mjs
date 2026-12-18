// Offline analysis of a separately authorized, matched-pair simulation.
// Never connects to the field study, ledger, a payment service or an account.
import {paired} from './paired.mjs'
import {randomInt,createHash} from 'node:crypto'
import {pathToFileURL} from 'node:url'
import {writeFileSync,readFileSync,lstatSync} from 'node:fs'

function check(ok){if(!ok)throw RangeError('Check the protocol, paired slots and all outcome fields')}
function shape(obj,fields){
  check(obj&&typeof obj==='object'&&!Array.isArray(obj)&&Object.keys(obj).length===fields.length&&
    fields.every(k=>Object.hasOwn(obj,k)))
}
const fields=['gross','fees','refunds','minutes','pending','crossover']
const bounded=(n,max)=>Number.isSafeInteger(n)&&n>=0&&n<=max
export function blank(n,hourly){
  check(bounded(n,16)&&n>0&&bounded(hourly,50000))
  const plan={version:1,days:7,hourly,relaySlots:Array.from({length:n},()=>randomInt(2))}
  const rows=plan.relaySlots.map((_,i)=>({pair:i+1,slots:[0,1].map(()=>Object.fromEntries(fields.map(k=>[k,null])))}))
  return {plan,rows}
}
export function digest(plan){
  return createHash('sha256').update(JSON.stringify(plan)).digest('hex')
}
export function evaluate(input,lock){
  shape(input,['plan','rows'])
  const {plan,rows}=input
  shape(plan,['version','days','hourly','relaySlots'])
  check(digest(plan)===lock&&plan.version===1&&plan.days===7&&bounded(plan.hourly,50000))
  check(Array.isArray(rows)&&Array.isArray(plan.relaySlots)&&rows.length===plan.relaySlots.length&&
    rows.length>=1&&rows.length<=16)
  const totals=[0,0],zeros=[0,0],changes=[]
  let crossed=0
  for(const [i,row] of rows.entries()){
    shape(row,['pair','slots'])
    check(row.pair===i+1&&Array.isArray(row.slots)&&row.slots.length===2)
    const r=plan.relaySlots[i]
    check(r===0||r===1)
    const outcomes=[]
    for(const [arm,slot] of [row.slots[1-r],row.slots[r]].entries()){
      shape(slot,fields)
      const {gross,fees,refunds,minutes,pending,crossover}=slot
      check(bounded(gross,1000000)&&bounded(fees,gross)&&bounded(refunds,gross)&&bounded(minutes,1440))
      check(pending===false&&typeof crossover==='boolean')
      crossed+=Number(crossover)
      if(!gross)zeros[arm]++
      // Fees include charges lost on refunds. Subtract refunded gross only once.
      outcomes[arm]=gross-fees-refunds-Math.round(minutes*plan.hourly/60)
      totals[arm]+=outcomes[arm]
    }
    changes.push(outcomes[1]-outcomes[0])
  }
  const estimate=paired(changes)
  return {scope:'unverified simulation input only',unit:'sen per assigned organizer',
    controlTotal:totals[0],relayTotal:totals[1],zeroGrossControl:zeros[0],zeroGrossRelay:zeros[1],
    crossoverSlots:crossed,pairs:estimate.pairs,meanDifference:estimate.mean,
    twoSidedP:crossed?null:estimate.p,assignments:crossed?null:estimate.assignments}
}
if(process.argv[1]&&pathToFileURL(process.argv[1]).href===import.meta.url){
  const [mode,file,a,b]=process.argv.slice(2)
  try{
    if(mode==='new'){
      const data=blank(Number(a),Number(b))
      writeFileSync(file,JSON.stringify(data,null,2)+'\n',{flag:'wx',mode:0o600})
      console.log('Retain this allocation digest separately before recording outcomes:',digest(data.plan))
    }else{
      check(mode==='score'&&lstatSync(file).isFile()&&lstatSync(file).size<=32768)
      console.log(JSON.stringify(evaluate(JSON.parse(readFileSync(file,'utf8')),a),null,2))
    }
  }catch{console.error('STOP. Check the file, original allocation digest, missing outcomes, or unsettled payments.');process.exitCode=1}
}
