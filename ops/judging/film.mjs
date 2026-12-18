import assert from 'node:assert/strict'
import {transcript} from './transcript.mjs'

export function film(srt, narration, gallery){
  const seconds=stamp=>{
    assert.match(stamp,/^00:[0-5]\d:[0-5]\d,000$/)
    return 60*Number(stamp.slice(3,5))+Number(stamp.slice(6,8))
  }
  const rows=srt.replaceAll('\r','').trim().split(/\n\n+/).map((cue,i)=>{
    const [index,timing,...words]=cue.split('\n')
    assert.equal(index,String(i+1))
    const range=timing.split(' --> ')
    assert.equal(range.length,2)
    const [start,end]=range.map(seconds)
    const [title,text]=narration[i]
    assert.equal(words.join(' '),text)
    return {start,end,title,text}
  })
  assert.equal(rows.length,narration.length)
  assert.equal(rows.at(-1).end,168)
  const starts=gallery.split('## Chapters\n')[1].split('## Gallery order')[0]
    .trim().split(/\n+/).map(line=>{
      assert.match(line,/^\d\d:\d\d \S/)
      const t=seconds('00:'+line.slice(0,5)+',000')
      assert.ok(rows.some(row=>row.start===t))
      return t
    })
  assert.ok(starts.length>=3 && starts[0]===0)
  starts.forEach((start,i)=>assert.ok((starts[i+1]??rows.at(-1).end)-start>=10))
  return transcript(rows)
}
