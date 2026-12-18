import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {film} from './film.mjs'
import {transcript} from './transcript.mjs'

const read=file=>readFileSync(new URL('../../'+file,import.meta.url),'utf8')
const srt=read('submission/PawRelay.srt')
const titles=JSON.parse(read('ops/film/lines.json'))
const gallery=read('submission/gallery.md')
const expected=film(srt,titles,gallery)
assert.equal(film(srt.replaceAll('\n','\r\n'),titles,gallery),expected)
assert.equal(expected.match(/<li>/g).length,15)
for(const bad of [srt.replace('00:00:00,','00:00:01,'),srt.replace('00:00:10,','00:00:11,'),
  srt.replace('00:02:48,','00:02:49,'),srt.replace('40 sen','41 sen'),srt.replace('00:00:10,','00:00:60,')])
  assert.throws(()=>film(bad,titles,gallery))
for(const bad of ['00:01','00:00','00:20','00:90','0:10'])
  assert.throws(()=>film(srt,titles,gallery.replace('00:10',bad)))
const sample={start:0,end:180,title:'<b>test</b>',text:'<img src=x> & "quotes"'}
const escaped=transcript([sample])
assert.ok(!escaped.includes('<img')&&escaped.includes('&lt;b&gt;')&&escaped.includes('&amp;'))
for(const patch of [{end:181},{end:0},{start:1},{title:' '},{text:null},{end:1.5}])
  assert.throws(()=>transcript([{...sample,...patch}]))
console.log('PASS transcript timing, gallery chapters, narration, escaping and invalid inputs')
