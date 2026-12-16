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

const excluded = new Set(['submission/storyboard.mp4'])
const includedTracked = tracked.filter((rel) => !excluded.has(rel))

function walkDist(dir, prefix = 'dist') {
  const list = []
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    if (entry.name.startsWith('.') || entry.name.endsWith('.map')) continue
    const full = join(dir, entry.name)
    const rel = prefix + '/' + entry.name
    if (entry.isDirectory()) list.push(...walkDist(full, rel))
    else if (entry.isFile()) list.push(rel)
  }
  return list
}
const distFiles = walkDist(resolve(root, 'dist'))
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
    cpSync(src, dst)
    if (rel.endsWith('.command')) chmodSync(dst, 0o755)
  }

  mkdirSync(outDir, { recursive: true })
  if (existsSync(outZip)) rmSync(outZip)
  execFileSync('/usr/bin/zip', ['-rq', outZip, 'PawRelay'], { cwd: stageParent })

  const zipBytes = readFileSync(outZip)
  const digest = createHash('sha256').update(zipBytes).digest('hex')
  writeFileSync(outSha, `${digest}  ${archiveName}\n`, 'utf8')

  // Clean-room extraction and zero-dependency verification
  execFileSync('/usr/bin/unzip', ['-q', outZip, '-d', verifyParent])
  const unpacked = join(verifyParent, 'PawRelay')

  for (const required of [
    'LICENSE',
    'README.md',
    'dist/index.html',
    'submission/PawRelay.mp4',
    'submission/PawRelay.srt',
    'submission/writeup.md',
    'ml/pawrelay.ipynb',
    'design/participant-card.en.md',
  ]) {
    assert.ok(existsSync(join(unpacked, required)), `Archive missing required file: ${required}`)
  }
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
    env: { ...process.env, PORT: String(port), PAW_DATA: runData, PAW_USAGE: 'trial' },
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
    child.kill('SIGTERM')
    await once(child, 'exit').catch(() => {})
  }

  const mib = (statSync(outZip).size / 1048576).toFixed(2)
  console.log(
    `Public archive verified · ${outZip} (${mib} MiB, ${allFiles.length} files)\nSHA-256 · ${digest}\nClean-room self-test passed (0 node_modules, ${testFiles.length} test suites, ML verifier & live HTTP check).`,
  )
} finally {
  rmSync(stageParent, { recursive: true, force: true })
  rmSync(verifyParent, { recursive: true, force: true })
}
