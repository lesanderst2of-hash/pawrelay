// Offline public-package preflight. Tests use temporary scratch directories and loopback only.
import { createHash } from 'node:crypto'
import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { once } from 'node:events'
import { readdirSync, existsSync, readFileSync, statSync, lstatSync } from 'node:fs'
import { request as httpRequest } from 'node:http'
import { extname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { scenarios } from '../contracts/scenarios.ts'
import { serve } from '../api/server.ts'
import { Ledger } from '../api/store.ts'

const root = resolve(fileURLToPath(new URL('..', import.meta.url)))
const read = (rel) => readFileSync(resolve(root, rel), 'utf8')
const bytes = (rel) => readFileSync(resolve(root, rel))

// 1. Root LICENSE, package.json metadata, and third-party license archive
const license = read('LICENSE').replace(/\s+/g, ' ')
for (const phrase of [
  'MIT License',
  'Pexels License',
  'SIL Open Font License 1.1',
  'Kokoro-82M',
  'Competition Dataset (Excluded)',
]) {
  assert.ok(license.includes(phrase), `LICENSE missing required clause: ${phrase}`)
}
const pkg = JSON.parse(read('package.json'))
assert.equal(pkg.license, 'MIT', 'package.json must declare "license": "MIT"')
for (const f of ['dm-sans.txt', 'fraunces.txt', 'lucide-react.txt', 'react.txt', 'react-dom.txt', 'scheduler.txt']) {
  const p = resolve(root, 'ops/licenses', f)
  assert.ok(existsSync(p) && statSync(p).size > 200, `Missing bundled license: ops/licenses/${f}`)
}

const photos = read('ops/photo-sources.tsv').trim().split(/\r?\n/).map(row => {
  const [slug, id] = row.split('\t')
  assert.match(id, /^\d+$/)
  return slug + '.jpg'
})
assert.deepEqual(photos.sort(), readdirSync(resolve(root, 'web/public/pets')).filter(f => f.endsWith('.jpg')).sort())

// 1b. Participant task card must remain free of UI button spoilers and moderator failure codes
const participantCard = read('design/participant-card.en.md')
for (const taskId of ['T1.', 'T2.', 'T3.', 'T4.', 'T5.', 'S1.', 'S2.', 'S3.', 'S4.']) {
  assert.ok(participantCard.includes(taskId), `Participant card missing prompt ${taskId}`)
}
for (const spoiler of [
  'Continue with',
  'Simulate payment',
  'Pass the relay',
  'Cover the rest',
  'Try as a friend',
  'Test ledger',
  'F-T1-',
  'F-T2-',
  'F-T3-',
  'F-T4-',
]) {
  assert.ok(!participantCard.includes(spoiler), `Participant card must not leak UI spoiler: ${spoiler}`)
}

// 2. Git tracked file hygiene: zero restricted data, zero secrets, zero local user paths or personal emails
const tracked = execFileSync('git', ['ls-files', '-z'], { cwd: root, encoding: 'utf8' })
  .split('\0')
  .filter(Boolean)
assert.ok(tracked.length >= 130, 'Unexpectedly few git-tracked files')
const binaryExt = new Set(['.png', '.jpg', '.jpeg', '.webp', '.mp4', '.woff2'])
const forbiddenExt = new Set(['.csv', '.sqlite', '.sqlite3', '.pem', '.onnx', '.bin', '.log'])
const secretPattern =
  /(sk-[A-Za-z0-9]{20,}|AIza[0-9A-Za-z-_]{35}|ghp_[A-Za-z0-9]{30,}|BEGIN (?:(?:RSA|EC|OPENSSH|ENCRYPTED) )?PRIVATE KEY)/

for (const rel of tracked) {
  const ext = extname(rel).toLowerCase()
  assert.ok(!forbiddenExt.has(ext) && !rel.startsWith('.data/') && !rel.includes('.sqlite'), `Forbidden tracked file: ${rel}`)
  assert.ok(lstatSync(resolve(root, rel)).isFile(), 'Not a regular file: ' + rel)
  assert.ok(!/(^|\/)(?:\.env[^/]*|local-run|node_modules|\.data|\.git)(?:\/|$)/i.test(rel), 'Private path: ' + rel)
  if (binaryExt.has(ext)) continue
  const text = read(rel)
  assert.ok(!/\/users\/[a-z0-9_-]+/i.test(text), `Local macOS home path leaked in ${rel}`)
  assert.ok(!secretPattern.test(text), `Potential credential or private key pattern in ${rel}`)
}
const authors = execFileSync('git', ['log', '--format=%ae %ce'], { cwd: root, encoding: 'utf8' }).trim().split(/\s+/)
for (const email of authors) {
  assert.ok(email.endsWith('.invalid') || email.endsWith('users.noreply.github.com'), `Non-redacted git email: ${email}`)
}

// 3. Writeup word count (<= 1,500 words) and metric reconciliation against frozen report & contracts
const writeup = read('submission/writeup.md')
const wordCount = writeup.trim().split(/\s+/).length
assert.ok(wordCount >= 600 && wordCount <= 1500, `Writeup word count ${wordCount} outside [600, 1500]`)
execFileSync(process.execPath, ['ops/judging/build.mjs'], { cwd: root, stdio: 'inherit' })
execFileSync(process.execPath, ['--disable-warning=ExperimentalWarning', 'ops/judging/fig-verify.mjs'], { cwd: root, stdio: 'inherit' })
execFileSync(process.execPath, ['--disable-warning=ExperimentalWarning', 'ops/planner/verify.mjs'], { cwd: root, stdio: 'inherit' })
execFileSync(process.execPath, ['ops/planner/replay.mjs'], {cwd:root,stdio:'inherit'})
for(const tool of ['partner/build','entry/check'])
  execFileSync(process.execPath,['ops/judging/'+tool+'.mjs'],{cwd:root,stdio:'inherit'})
const report = JSON.parse(read('ml/report/final.json'))
const freeze = JSON.parse(read('ml/report/freeze.json'))
const model = JSON.parse(read('ml/export/model.json'))
assert.equal(model.version, freeze.version)
const bench = JSON.parse(read('ops/benchmark.json'))
assert.equal(bench.modelSHA256, createHash('sha256').update(bytes('ml/export/model.json')).digest('hex'))
assert.equal(bench.compactModelBytes, Buffer.byteLength(JSON.stringify(model)))
assert.equal(bench.errors, 0)
assert.equal(bench.requests, 2 * (bench.simulatedSessions + bench.simulatedPayments))
const us = n => n.toLocaleString('en-US')
for (const figure of [
  us(bench.simulatedSessions) + ' synthetic sessions',
  bench.simulatedPayments + ' sessions a simulated RM' + bench.grossEachSen / 100,
  us(bench.requests) + ' local API requests', bench.medianMs.toFixed(1) + ' ms',
  bench.p95Ms.toFixed(1) + ' ms', (bench.sqliteAfterCheckpointBytes / 1048576).toFixed(2) + ' MiB',
  us(bench.compactModelBytes) + ' bytes', bench.inferenceP95BatchMs.toFixed(3) + ' ms',
]) assert.ok(writeup.includes(figure), 'Benchmark mismatch in writeup: ' + figure)
assert.equal(report.freeze.version, freeze.version)
assert.deepEqual(JSON.parse(execFileSync(process.execPath, ['ops/demo-trace.ts'], { cwd: root, encoding: 'utf8' })),
  JSON.parse(read('submission/demo-trace.json')), 'Demo ledger trace drifted')
const midScenario = scenarios(1000, 5, 4.5)[1]
for (const token of [
  report.audit.sourceRows.toLocaleString('en-US'),
  report.audit.eligible.toLocaleString('en-US'),
  String(report.holdout.sample.groups),
  report.holdout.sample.rows.toLocaleString('en-US'),
  report.holdout.model.auc.toFixed(3),
  report.holdout.model.ap.toFixed(3),
  report.holdout.constant.ap.toFixed(3),
  (report.holdout.replay.methods.combined.share[0] * 100).toFixed(1) + '%',
  'RM10.41',
  'RM' + Math.round(midScenario.netSen / 100),
  'RM' + (midScenario.afterHostingSen / 100).toFixed(2),
]) {
  assert.ok(writeup.includes(token), `Writeup missing verified figure: ${token}`)
}

// 4. Media Gallery assets: MP4 container <= 180s with video+audio+faststart, 15 SRT cues, PNG dimensions
function inspectMp4(buf) {
  const out = { tracks: [], codecs: [], durationSec: 0, faststart: buf.indexOf('moov') < buf.indexOf('mdat') }
  function walk(start, end) {
    let pos = start
    while (pos + 8 <= end) {
      let sz = buf.readUInt32BE(pos)
      const typ = buf.toString('latin1', pos + 4, pos + 8)
      let hdr = 8
      if (sz === 1) {
        sz = Number(buf.readBigUInt64BE(pos + 8))
        hdr = 16
      } else if (sz === 0) sz = end - pos
      if (sz < hdr || pos + sz > end) break
      const bStart = pos + hdr
      if (typ === 'mvhd') {
        const ver = buf[bStart]
        const ts = buf.readUInt32BE(bStart + (ver === 0 ? 12 : 20))
        const dur = ver === 0 ? buf.readUInt32BE(bStart + 16) : Number(buf.readBigUInt64BE(bStart + 24))
        out.durationSec = dur / ts
      } else if (typ === 'tkhd') {
        const ver = buf[bStart]
        const off = bStart + (ver === 0 ? 76 : 88)
        const w = buf.readUInt32BE(off) >>> 16
        const h = buf.readUInt32BE(off + 4) >>> 16
        out.tracks.push(w && h ? `${w}x${h}` : 'audio')
      } else if (typ === 'stsd' && pos + sz >= bStart + 16) {
        out.codecs.push(buf.toString('latin1', bStart + 12, bStart + 16))
      }
      if (['moov', 'trak', 'mdia', 'minf', 'stbl'].includes(typ)) walk(bStart, pos + sz)
      pos += sz
    }
  }
  walk(0, buf.length)
  return out
}
const mp4 = inspectMp4(bytes('submission/PawRelay.mp4'))
assert.ok(mp4.durationSec > 120 && mp4.durationSec <= 180, `MP4 duration ${mp4.durationSec}s exceeds 180s limit`)
assert.deepEqual(mp4.tracks, ['1280x920', 'audio'])
assert.deepEqual(mp4.codecs, ['avc1', 'mp4a'])
assert.equal(mp4.faststart, true, 'PawRelay.mp4 must have faststart moov atom')

const cues = read('submission/PawRelay.srt').trim().split(/\n\n+/)
assert.equal(cues.length, 15, 'Expected 15 SRT cues')
assert.ok(cues.at(-1).includes('--> 00:02:48,000'), 'Expected SRT end timestamp 00:02:48,000')

// Every chapter must refer to an actual cue and every cue to its narration.
const narration = JSON.parse(read('ops/film/lines.json'))
assert.equal(narration.length, cues.length)
const chapterTimes = new Set()
let elapsed = 0
for (const [i, cue] of cues.entries()) {
  const [number, range, ...words] = cue.split('\n')
  assert.equal(number, String(i + 1))
  const [start, end] = range.split(' --> ').map(stamp => {
    assert.match(stamp, /^00:[0-5]\d:[0-5]\d,000$/)
    return Number(stamp.slice(3, 5)) * 60 + Number(stamp.slice(6, 8))
  })
  assert.equal(start, elapsed)
  assert.ok(end > start)
  chapterTimes.add(range.slice(3, 8))
  elapsed = end
  assert.equal(words.join(' '), narration[i][1])
}
assert.equal(elapsed, mp4.durationSec)
const gallery = read('submission/gallery.md')
const chapters = [...gallery.matchAll(/^(\d{2}:\d{2}) /gm)].map(m => m[1])
assert.equal(chapters[0], '00:00')
assert.ok(chapters.length >= 3 && chapters.every((t,i) => chapterTimes.has(t) && (!i || t > chapters[i-1])))
for (const [,dest] of gallery.matchAll(/\]\(([^)]+)\)/g)) {
  const file = resolve(root,'submission',dest)
  assert.ok(file.startsWith(root + '/') && statSync(file).isFile(), 'Missing gallery asset ' + dest)
}

for (const [rel, expected] of [
  ['submission/cover.png', [1600, 900]],
  ['submission/relay-card.png', [800, 800]],
  ['submission/screens/relay-360.png', [360]],
  ['submission/screens/discover-390.png', [390]],
  ['submission/screens/evidence-768.png', [768]],
  ['submission/screens/studio-1440.png', [1440]],
  ['submission/screens/planner-1180.png', [1180]],
  ['submission/screens/fig-1080.png', [1080]],
  ['submission/screens/follow-1040.png', [1040]],
]) {
  const png = bytes(rel)
  assert.equal(png.readUInt32BE(16), expected[0], `PNG width mismatch for ${rel}`)
  if (expected[1]) assert.equal(png.readUInt32BE(20), expected[1], `PNG height mismatch for ${rel}`)
}

// 5. Executed Kaggle Notebook integrity, zero-ID leak, and train.py section parity
const nbRaw = read('ml/pawrelay.ipynb')
assert.equal((nbRaw.match(/\b[0-9a-f]{32}\b/g) || []).length, 0, '32-char hex identifier found in pawrelay.ipynb')
const nb = JSON.parse(nbRaw)
const codeCells = nb.cells.filter((c) => c.cell_type === 'code')
assert.deepEqual(
  codeCells.map((c) => c.execution_count),
  [1, 2, 3, 4, 5, 6, 7],
  'Notebook code cells must retain sequential execution counts 1..7',
)
assert.equal(
  codeCells.flatMap((c) => c.outputs || []).filter((o) => o.output_type === 'error').length,
  0,
  'Notebook contains error outputs',
)
const trainPy = read('ml/train.py').split("if __name__=='__main__':")[0]
const markers = ['"""PawRelay', 'def load_data', 'def split', 'def describe_predictions', 'def pack_tree']
for (let i = 0; i < markers.length; i++) {
  const start = trainPy.indexOf(markers[i])
  const end = i + 1 < markers.length ? trainPy.indexOf(markers[i + 1]) : trainPy.length
  const expected = trainPy.slice(start, end).trim()
  const cellText = [].concat(nb.cells[2 + i * 2].source).join('').trim()
  assert.equal(cellText, expected, `pawrelay.ipynb section ${i + 1} drifted from ml/train.py`)
}

execFileSync('python3', ['-B','ops/reproduce/check.py'], {cwd:root,stdio:'inherit'})
execFileSync(process.execPath,['ops/deploy/snapshot-check.mjs'],{cwd:root,stdio:'inherit'})
const run=JSON.parse(read('ops/deploy/docker-benchmark.json'))
assert.equal(run.http200,2*(run.syntheticSessions+run.simulatedGifts))
assert.equal(run.syntheticSessions,1000)
for(const k of ['syntheticSessions','concurrency','simulatedGifts','http200'])assert.equal(run.repeat[k],run[k])
assert.ok(run.repeat.cgroupPeakBytes>0 && run.repeat.cgroupPeakBytes<=run.cgroupPeakBytes)
assert.ok(writeup.includes(run.repeat.p95ms.toFixed(2)+' ms p95'))
assert.ok(run.cgroupPeakBytes>0 && run.cgroupPeakBytes<=run.memoryLimitMiB*1048576)
assert.ok(writeup.includes((run.cgroupPeakBytes/1048576).toFixed(1)+' MiB'))
assert.ok(writeup.includes(us(run.http200)+' synthetic requests at '+run.p95ms+' ms p95'))
for(const name of ['probe.mjs','Dockerfile.example','check-docker.mjs','edge.Caddyfile'])assert.ok(run.sha256['ops/deploy/'+name])
for(const [file,digest] of Object.entries(run.sha256)){
  assert.match(file,/^(?:ops\/deploy|api)\/[a-zA-Z0-9.\-]+$/)
  assert.equal(createHash('sha256').update(bytes(file)).digest('hex'),digest,'Rerun Docker benchmark after changing '+file)
}
execFileSync(process.execPath,['ops/deploy/check-docker.mjs','--offline'],{cwd:root,stdio:'inherit'})
const docker=read('ops/deploy/Dockerfile.example')
const entry=JSON.parse(docker.split('\n').find(line=>line.startsWith('CMD [')).slice(4))
assert.ok(docker.includes('PAW_USAGE=demo') && docker.includes('USER node'))
for(const name of ['render.yaml.example','fly.toml.example','pawrelay.service.example']){
  assert.doesNotMatch(read('ops/deploy/'+name),/\btrial\b/)
}
assert.ok(entry[2].includes('node ops/deploy/config.mjs') && entry[2].includes('caddy validate'))
assert.ok(read('ops/deploy/edge.Caddyfile').includes('@approved host {$PAW_PUBLIC_HOST}'))
assert.ok(read('ops/deploy/.dockerignore.example').startsWith('**\n'))
assert.ok(read('ops/deploy/pawrelay.service.example').includes('ExecStartPre=/usr/bin/env node /srv/pawrelay/app/ops/deploy/config.mjs'))
// 6. Controlled HTTPS reverse-proxy (PAW_PUBLIC_ORIGIN) and trial usage mode in-memory smoke check
function rawCall(port, method, path, headers = {}, body) {
  return new Promise((resolvePromise, reject) => {
    const payload = body === undefined ? undefined : JSON.stringify(body)
    const req = httpRequest(
      {
        host: '127.0.0.1',
        port,
        method,
        path,
        headers: payload
          ? { 'Content-Type': 'application/json', 'Content-Length': Buffer.byteLength(payload), ...headers }
          : headers,
      },
      (res) => {
        const chunks = []
        res.on('data', (c) => chunks.push(c))
        res.on('end', () =>
          resolvePromise({
            status: res.statusCode,
            headers: res.headers,
            json: JSON.parse(Buffer.concat(chunks).toString('utf8')),
          }),
        )
      },
    )
    req.on('error', reject)
    if (payload) req.write(payload)
    req.end()
  })
}

const srv = serve(new Ledger(':memory:'), 'https://pawrelay.example.org', 'trial')
srv.listen(0, '127.0.0.1')
await once(srv, 'listening')
try {
  const port = srv.address().port
  const badHost = await rawCall(port, 'GET', '/api/v1/health', { Host: 'untrusted.example.org' })
  assert.equal(badHost.status, 403)
  assert.equal(badHost.json.error.code, 'HOST')

  const badOrigin = await rawCall(
    port,
    'POST',
    '/api/v1/demos',
    {
      Host: 'pawrelay.example.org',
      Origin: 'https://evil.example.org',
      'Idempotency-Key': 'preflight-bad-origin',
    },
    {},
  )
  assert.equal(badOrigin.status, 403)
  assert.equal(badOrigin.json.error.code, 'ORIGIN')

  const okDemo = await rawCall(
    port,
    'POST',
    '/api/v1/demos',
    {
      Host: 'pawrelay.example.org',
      Origin: 'https://pawrelay.example.org',
      'Idempotency-Key': 'preflight-demo',
    },
    {},
  )
  assert.equal(okDemo.status, 200)
  const setCookie = String(okDemo.headers['set-cookie']?.[0] || '')
  assert.ok(setCookie.includes('HttpOnly') && setCookie.includes('SameSite=Strict') && setCookie.includes('Secure'))
  const cookie = setCookie.split(';')[0]

  const relayRes = await rawCall(
    port,
    'POST',
    '/api/v1/projects/milo/relays',
    {
      Host: 'pawrelay.example.org',
      Origin: 'https://pawrelay.example.org',
      Cookie: cookie,
      'Idempotency-Key': 'preflight-relay',
    },
    {},
  )
  assert.equal(relayRes.status, 200)
  assert.ok(relayRes.json.url.startsWith('https://pawrelay.example.org/r/'))

  const usageRes = await rawCall(port, 'GET', '/api/v1/usage', { Host: 'pawrelay.example.org' })
  assert.equal(usageRes.status, 200)
  assert.equal(usageRes.json.mode, 'trial')
} finally {
  srv.closeAllConnections()
  srv.close()
}

console.log(
  `Release preflight passed · ${tracked.length} tracked files screened · writeup ${wordCount}/1500 words · video ${mp4.durationSec.toFixed(1)}s · notebook source & in-memory proxy checks passed.`,
)
