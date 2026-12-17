// Local formatting checks for public, canonical links only. No reachability or ownership claim.
const slug='[A-Za-z0-9][A-Za-z0-9_-]{0,99}'
const repo=/^https:\/\/github\.com\/[A-Za-z0-9](?:[A-Za-z0-9]|-(?=[A-Za-z0-9])){0,38}\/[A-Za-z0-9_-](?:[A-Za-z0-9._-]{0,98}[A-Za-z0-9_-])?\/?$/
const notebook=new RegExp('^https://(?:www[.])?kaggle[.]com/code/'+slug+'/'+slug+'/?$')
const video=/^https:\/\/(?:youtu\.be\/|(?:www\.)?youtube\.com\/watch\?v=)[A-Za-z0-9_-]{11}$/
const host=/^(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]{2,63}$/
const privateName=/(^|\.)(?:localhost|local|example|invalid|test|internal|intranet|private|localdomain|corp|lan|home|arpa|onion|example\.(?:net|com|org)|nip\.io|sslip\.io|localtest\.me|lvh\.me|xip\.io|traefik\.me)$/
export function validLink(kind,value){
  if(typeof value!=='string'||value.length>350||!value.startsWith('https://')||/[^a-zA-Z0-9_.:/?=-]/.test(value))return false
  if(value.slice(8).includes(':')||value.includes('..')||value.includes('/./')||value.endsWith('/.'))return false
  if(/(?:^|[./])(?:placeholder|changeme|your-domain|yourdomain|your-app|yourname|your-username|your-repo|replace-me|todo|tbd)(?:[./]|$)/i.test(value))return false
  if(kind==='repo')return repo.test(value)&&!/[.]git\/?$/i.test(value)
  if(kind==='video')return video.test(value)
  if(kind==='notebook')return notebook.test(value)
  if(kind!=='app')return false
  let url
  try{url=new URL(value)}catch{return false}
  const {hostname,pathname}=url
  return host.test(hostname)&&hostname.length<=253&&!privateName.test(hostname)
    &&(value===url.origin||url.href===value)&&!/[?=]/.test(value)
    &&!/(^|\.)(github\.com|youtube\.com|youtu\.be|kaggle\.com)$/.test(hostname)
    &&!/^\/(r|api|planner)(\/|$)/i.test(pathname)
    &&/^\/(?:[A-Za-z0-9_-]+\/)*[A-Za-z0-9_-]*$/.test(pathname)
}
const labels={app:'Live demo',repo:'Source',notebook:'Notebook',video:'Video'}
export function compose(writeup,links){
  const keys=Object.keys(labels)
  if(!links||typeof links!=='object'||Array.isArray(links)||
     Object.keys(links).length!==keys.length||keys.some(k=>!Object.hasOwn(links,k)))throw Error('Expected exactly four link fields')
  const missing=keys.filter(k=>links[k]==='')
  const invalid=keys.filter(k=>links[k]!==''&&!validLink(k,links[k]))
  const line=keys.map(k=>'['+labels[k]+']('+String(typeof links[k]==='string'?links[k]:'')+')').join(' · ')
  const linked=missing.length||invalid.length?null:writeup.split('\n').toSpliced(1,0,'',line).join('\n')
  const words=(linked??writeup).trim().split(/\s+/).length
  if(words>1500)throw Error('Writeup exceeds 1,500 words')
  return {missing,invalid,words,linked}
}
