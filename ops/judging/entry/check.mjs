import {validLink,compose} from './links.mjs'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
const read=name=>readFileSync(new URL('../../../'+name,import.meta.url),'utf8')
const writeup=read('submission/writeup.md')
// Examples exist only in memory. Never request, package as a filled form or print them.
const sample={app:'https://demo.shelter-tool.org/demo',video:'https://youtu.be/ABCdef_9-01',
  repo:'https://github.com/unit-test/tool-kit',notebook:'https://www.kaggle.com/code/unit-test/tool-notebook'}
const blank={app:'',repo:'',notebook:'',video:''}
assert.equal(compose(writeup,blank).linked,null)
assert.throws(()=>compose(writeup,{...blank,token:''}))
assert.throws(()=>compose('word '.repeat(1500),sample))
const example=compose(writeup,sample)
assert.ok(example.linked?.includes('[Live demo](')&&example.words<=1500)
for(const [key,v] of Object.entries(sample)){
  assert.ok(validLink(key,v))
  assert.deepEqual(compose(writeup,{...sample,[key]:''}).missing,[key])
  for(const bad of [null,v+'#x',v+' ',v+'\n',v+'?key=x',v.replace('https:','http:'),v.replace('//','//user@'),v.replace('//','//:443/')]){
    const result=compose(writeup,{...sample,[key]:bad})
    assert.equal(result.linked,null)
    assert.deepEqual(result.invalid,[key])
  }
}
for(const v of ['https://127.0.0.1','https://[::1]/','https://intranet.local','https://foo.example.org',
 'https://localhost:4317','https://192.168.1.1.nip.io','https://app.test','https://app.demo.org/../',
 'https://app.demo.org/%2e','https://app.demo.org:443/','https://app.demo.org/r/xyz','https://app.demo.org/api/v1',
 'https://app.demo.org/\\r','https://app.demo.org/secret?','https://github.com/user/demo'])assert.ok(!validLink('app',v))
assert.ok(validLink('video','https://www.youtube.com/watch?v=H2fg-abcdef'))
assert.ok(!validLink('video','https://www.youtube.com/watch?v=H2fg-abcdef&t=20'))
assert.ok(!validLink('repo',sample.repo+'.git'))
assert.ok(!validLink('repo','https://github.com/owner-/tool'))
assert.ok(!validLink('repo','https://github.com/owner--bad/tool'))
assert.ok(!validLink('app','https://app.lvh.me'))
assert.ok(!validLink('notebook',sample.notebook+'/edit'))
assert.ok(!validLink('notebook',sample.notebook.replace('kaggle.com','kaggle.com.wrong.org')))
const gallery=read('submission/gallery.md')
const captions=[...gallery.matchAll(/^(\d+)\. \[([^\]]+)\]\(([^)]+)\) — (.+)$/gm)]
assert.equal(captions.length,9)
assert.equal(new Set(captions.map(x=>x[3])).size,9)
captions.forEach(([,num,,name],i)=>{
  assert.equal(Number(num),i+1)
  assert.ok(i===0?name==='cover.png':/^(?:screens\/)?[a-z0-9-]+\.png$/.test(name))
})
assert.ok(!/https?:\/\/|UNSUBMITTED|PLACEHOLDER|TODO|\[TBD\]/i.test(writeup))
assert.ok(writeup.includes('No shelter has validated this proposal.'))
console.log('PASS four link slots, blocked malformed inputs, 9 gallery items and linked word count',example.words)
