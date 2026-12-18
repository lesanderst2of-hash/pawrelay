// Build a clean public release archive (excluding .data, node_modules, local-run and legacy storyboard.mp4),
// write its SHA-256 checksum, and self-verify in an isolated temp directory with zero node_modules.
import assert from 'node:assert/strict'
import { execFileSync, spawn } from 'node:child_process'
import { createHash } from 'node:crypto'
import { once } from 'node:events'
import {
  chmodSync,
  cpSync,
  existsSync,
  mkdirSync,
  lstatSync,
  renameSync,
  mkdtempSync,
  readdirSync,
  readFileSync,
  rmSync,
  statSync,
  writeFileSync,
} from 'node:fs'
import { createServer } from 'node:net'
import { tmpdir } from 'node:os'
import { dirname, extname, join, resolve } from 'node:path'
import { setTimeout as sleep } from 'node:timers/promises'
import { fileURLToPath } from 'node:url'

const root = resolve(fileURLToPath(new URL('..', import.meta.url)))
const pkg = JSON.parse(readFileSync(resolve(root, 'package.json'), 'utf8'))
const outDir = resolve(process.argv[2] || resolve(root, 'local-run/release'))
const archiveName = `PawRelay-v${pkg.version}-public.zip`
const outZip = join(outDir, archiveName)
const outSha = outZip + '.sha256'

assert.ok(existsSync(resolve(root, 'dist/index.html')), 'Missing dist/index.html — run pnpm build first.')

// Run release preflight gate before packaging
execFileSync(process.execPath, [resolve(root, 'ops/release-check.mjs')], { cwd: root, stdio: 'inherit' })

const tracked = execFileSync('git', ['ls-files', '-z'], { cwd: root, encoding: 'utf8' })
  .split('\0')
  .filter(Boolean)

// Internal coordination, private study notes and unsent drafts stay local.
const excluded = new Set([
  'review/phase17.md', 'review/phase19.md', 'review/phase20.md', 'review/phase21.md', 'review/phase22.md', 'review/phase23.md', 'review/rules.md',
  'submission/storyboard.mp4', 'review/dispatch.md', 'review/organizer-inquiry.en.md',
  'HANDOFF.md', 'PROGRESS.md', 'ISSUES.md', 'TASK_BOARD.md', 'PROJECT_CONTEXT.md',
  'design/usability.md', 'review/phase4.md', 'review/phase8.md', 'review/phase9.md',
])
excluded.add('开始现场测试.command')
const includedTracked = tracked.filter((rel) => !excluded.has(rel) && !rel.startsWith('ops/field/'))

function walkDist(dir, prefix = 'dist') {
  assert.ok(lstatSync(dir).isDirectory(), 'Expected a real dist directory')
  const list = []
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    if (entry.name.startsWith('.') || entry.name.endsWith('.map')) continue
    const full = join(dir, entry.name)
    const rel = prefix + '/' + entry.name
    if (entry.isDirectory()) list.push(...walkDist(full, rel))
    else {
      assert.ok(entry.isFile(), 'Unexpected link in dist')
      const asset = rel.replace(/^dist\//, 'web/public/')
      if (includedTracked.includes(asset)) {
        assert.ok(readFileSync(full).equals(readFileSync(join(root, asset))), 'Stale public asset: ' + rel)
      } else {
        assert.ok(rel === 'dist/index.html' || /^dist\/assets\/[\w-]+\.(js|css|woff2)$/.test(rel),
          'Unexpected build artifact: ' + rel)
      }
      list.push(rel)
    }
  }
  return list
}
const distFiles = walkDist(resolve(root, 'dist'))
const built = new Set(distFiles)
for (const rel of includedTracked.filter(p => p.startsWith('web/public/')))
  assert.ok(built.has('dist/' + rel.slice('web/public/'.length)), 'Missing built file: ' + rel)
const html = readFileSync(join(root, 'dist/index.html'), 'utf8')
const assets = [...html.matchAll(/(?:src|href)="(\/assets\/[^"]+)"/g)].map(m => 'dist' + m[1])
assert.ok(assets.some(p => p.endsWith('.js')) && assets.some(p => p.endsWith('.css')))
for (const path of assets) assert.ok(built.has(path), 'Missing linked asset: ' + path)
for (const rel of distFiles.filter(p => p.startsWith('dist/assets/'))) {
  const linked = assets.includes(rel) || (rel.endsWith('.woff2') && assets.some(p =>
    p.endsWith('.css') && readFileSync(join(root, p), 'utf8').includes(rel.slice(4))))
  assert.ok(linked, 'Unreferenced build asset: ' + rel)
}
const allFiles = [...includedTracked, ...distFiles]

const stageParent = mkdtempSync(join(tmpdir(), 'pawrelay-stage-'))
const verifyParent = mkdtempSync(join(tmpdir(), 'pawrelay-verify-'))

async function freePort() {
  const s = createServer()
  s.listen(0, '127.0.0.1')
  await once(s, 'listening')
  const port = s.address().port
  s.close()
  await once(s, 'close')
  return port
}

try {
  const stageRoot = join(stageParent, 'PawRelay')
  for (const rel of allFiles) {
    const src = resolve(root, rel)
    const dst = join(stageRoot, rel)
    mkdirSync(dirname(dst), { recursive: true })
    assert.ok(lstatSync(src).isFile(), 'Unexpected non-file: ' + rel)
    if (rel.endsWith('.md')) {
      // Strip links to documents intentionally omitted from the public edition.
      const doc = readFileSync(src, 'utf8').replace(/\[([^\]]+)\]\(([^)]+)\)/g, (link, title, target) =>
        excluded.has(resolve(dirname(src), target.split('#')[0]).slice(root.length + 1)) ? title : link)
      writeFileSync(dst, doc)
    } else cpSync(src, dst)
    if (rel.endsWith('.command')) chmodSync(dst, 0o755)
  }

  const candidate = join(stageParent, archiveName)
  // Encode non-ASCII names as UTF-8 explicitly. A locale-dependent zip can
  // silently corrupt the Chinese launcher names when read by other platforms.
  execFileSync('python3', ['-I', '-B', '-c', `
from pathlib import Path
from zipfile import ZipFile, ZipInfo, ZIP_DEFLATED
import sys
files = sorted(p for p in Path('PawRelay').rglob('*') if p.is_file())
with ZipFile(sys.argv[1], 'x') as archive:
    for path in files:
        entry = ZipInfo(path.as_posix())
        entry.create_system = 3
        entry.external_attr = (0o100755 if path.suffix == '.command' else 0o100644) << 16
        archive.writestr(entry, path.read_bytes(), compress_type=ZIP_DEFLATED)
with ZipFile(sys.argv[1]) as archive:
    if archive.namelist() != [p.as_posix() for p in files] or archive.testzip():
        raise ValueError('Archive name or CRC mismatch')
`, candidate], {cwd:stageParent})

  const zipBytes = readFileSync(candidate)
  const digest = createHash('sha256').update(zipBytes).digest('hex')


  // Clean-room extraction and zero-dependency verification
  execFileSync('/usr/bin/unzip', ['-q', candidate, '-d', verifyParent])
  const unpacked = join(verifyParent, 'PawRelay')

  for (const required of [
    'LICENSE',
    'README.md',
    'dist/index.html',
    'submission/PawRelay.mp4',
    'submission/judge.html','submission/economics.md',
    'submission/partner.html','submission/PawRelay-shelter-brief.pdf',
    'ops/judging/entry/prepare.mjs','ops/judging/partner/check.mjs',
    'submission/gallery.md',
    'submission/PawRelay.srt',
    'submission/writeup.md',
    'submission/screens/planner-1180.png',
    'submission/screens/fig-1080.png',
    'ops/judging/fig-verify.mjs',
    'ops/planner/host.mjs',
    'ops/planner/activity.mjs', 'ops/planner/funnel.mjs', 'ops/planner/replay.mjs',
    'ops/judging/budget.mjs', 'submission/screens/follow-1040.png',
    'ops/deploy/transfer.json', 'ops/deploy/transfer.mjs', 'ops/deploy/transfer-check.mjs',
    '启动接力规划.command',
    'ml/pawrelay.ipynb',
    'ops/reproduce/prepare.py',
    'ops/reproduce/replay.py','ops/reproduce/verify_download.py','ops/reproduce/README.md',
    'ops/deploy/storage.json','ops/deploy/snapshot.mjs',
    'ops/deploy/check-caddy.mjs', 'ops/deploy/check-docker.mjs', 'ops/deploy/docker-benchmark.json',
    'ops/deploy/rehearse.mjs',
    'ops/deploy/edge.Caddyfile',
    'design/participant-card.en.md',
  ]) {
    assert.ok(existsSync(join(unpacked, required)), `Archive missing required file: ${required}`)
  }
  for(const rel of allFiles){
    const dest=join(unpacked,rel)
    assert.ok(readFileSync(dest).equals(readFileSync(join(stageRoot,rel))), 'Changed archive entry: '+rel)
    if(rel.endsWith('.command'))assert.ok(statSync(dest).mode & 0o100,'Missing launcher execute permission')
  }
  for(const rel of excluded)assert.ok(!existsSync(join(unpacked,rel)), 'Internal item in archive: '+rel)
  execFileSync(process.execPath,['ops/deploy/check-docker.mjs','--offline'],{cwd:unpacked,stdio:'pipe'})
  assert.ok(!existsSync(join(unpacked, 'submission/storyboard.mp4')), 'Legacy storyboard.mp4 should be excluded')
  assert.ok(!existsSync(join(unpacked, 'node_modules')), 'node_modules must not be packaged')
  assert.ok(!existsSync(join(unpacked, '.data')), '.data must not be packaged')
  assert.ok(!existsSync(join(unpacked, '.git')), '.git must not be packaged')

  function assertCleanTree(dir) {
    for (const entry of readdirSync(dir, { withFileTypes: true })) {
      const full = join(dir, entry.name)
      if (entry.isDirectory()) assertCleanTree(full)
      else {
        const ext = extname(entry.name).toLowerCase()
        assert.ok(
          !['.csv', '.sqlite', '.sqlite3', '.pem', '.onnx', '.bin', '.log'].includes(ext) &&
            !entry.name.startsWith('.env'),
          `Forbidden file inside archive: ${full}`,
        )
      }
    }
  }
  assertCleanTree(unpacked)

  for(const tool of ['partner/build','entry/check'])
    execFileSync(process.execPath,['ops/judging/'+tool+'.mjs'],{cwd:unpacked,stdio:'pipe'})
  execFileSync(process.execPath, ['ops/judging/build.mjs'], { cwd: unpacked, stdio: 'pipe' })
  execFileSync(process.execPath, ['--disable-warning=ExperimentalWarning', 'ops/judging/fig-verify.mjs'], { cwd: unpacked, stdio: 'pipe' })
  execFileSync(process.execPath, ['--disable-warning=ExperimentalWarning', 'ops/planner/verify.mjs'], { cwd: unpacked, stdio: 'pipe' })
  execFileSync(process.execPath, ['ops/planner/replay.mjs'], {cwd:unpacked,stdio:'pipe'})
  execFileSync('python3', ['-B','ops/reproduce/check.py'], {cwd:unpacked,stdio:'pipe'})
  execFileSync(process.execPath, ['ops/deploy/snapshot-check.mjs'], {cwd:unpacked,stdio:'pipe'})
  execFileSync(process.execPath, ['ops/deploy/rehearse.mjs'], {cwd:unpacked,stdio:'pipe',timeout:45000})
  // 1) Run all unit & ledger & ML tests with zero node_modules
  const testFiles = readdirSync(join(unpacked, 'tests'))
    .filter((f) => f.endsWith('.test.ts'))
    .sort()
    .map((f) => join('tests', f))
  execFileSync(process.execPath, ['--test', ...testFiles], { cwd: unpacked, stdio: 'pipe' })

  // 2) Run frozen ML report verifier
  execFileSync('python3', ['ml/tests/verify_report.py'], { cwd: unpacked, stdio: 'pipe' })

  // 3) Boot standalone server on isolated temp data dir and probe endpoints
  const port = await freePort()
  const runData = join(verifyParent, 'isolated-data')
  const child = spawn(process.execPath, ['api/server.ts'], {
    cwd: unpacked,
    env: { ...process.env, PAW_LAN_ORIGIN: '', PAW_PUBLIC_ORIGIN: '', PORT: String(port), PAW_DATA: runData, PAW_USAGE: 'trial' },
    stdio: 'ignore',
  })
  try {
    let ready = false
    for (let i = 0; i < 40; i++) {
      try {
        const res = await fetch(`http://127.0.0.1:${port}/api/v1/health`)
        if (res.ok) {
          const health = await res.json()
          assert.equal(health.app, 'PawRelay')
          assert.equal(health.release, pkg.version)
          ready = true
          break
        }
      } catch {}
      await sleep(75)
    }
    assert.ok(ready, 'Unpacked server failed to become healthy')
    for (const route of ['/', '/demo', '/evidence', '/calibration.png', '/api/v1/usage']) {
      const res = await fetch(`http://127.0.0.1:${port}${route}`)
      assert.equal(res.status, 200, `Unexpected status ${res.status} on ${route}`)
    }
  } finally {
    if (child.exitCode === null && child.signalCode === null) {
      const stopped = once(child, 'exit')
      child.kill('SIGTERM')
      await stopped
    }
  }

  mkdirSync(outDir, { recursive: true })
  const draft = mkdtempSync(join(outDir, '.check-'))
  try {
    writeFileSync(join(draft, archiveName), zipBytes)
    writeFileSync(join(draft, 'digest'), `${digest}  ${archiveName}\n`, 'utf8')
    renameSync(join(draft, archiveName), outZip)
    renameSync(join(draft, 'digest'), outSha)
  } finally {
    rmSync(draft, { recursive: true, force: true })
  }
  const mib = (statSync(outZip).size / 1048576).toFixed(2)
  console.log(
    `Public archive verified · ${outZip} (${mib} MiB, ${allFiles.length} files)\nSHA-256 · ${digest}\nClean-room self-test passed (0 node_modules, ${testFiles.length} test suites, ML verifier & live HTTP check).`,
  )
} finally {
  rmSync(stageParent, { recursive: true, force: true })
  rmSync(verifyParent, { recursive: true, force: true })
}
