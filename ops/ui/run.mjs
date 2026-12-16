// A local Mac may have two Node builds, only one of which can load native Canvas.
import { existsSync } from 'node:fs'
import { homedir } from 'node:os'
import { join } from 'node:path'
import { spawnSync } from 'node:child_process'
const runtimes = [
  process.execPath,
  join(homedir(), '.cache/codex-runtimes/codex-primary-runtime/dependencies/node/bin/node'),
]
const runtime = runtimes.find(
  (n) =>
    existsSync(n) &&
    spawnSync(
      n,
      [
        '-e',
        "if(+process.versions.node.split('.')[0]<24)process.exit(1);require('@napi-rs/canvas').createCanvas(1,1)",
      ],
      { stdio: 'ignore' },
    ).status === 0,
)
if (!runtime) throw Error('Use a Node.js 24+ runtime with @napi-rs/canvas installed and loadable.')
const child = spawnSync(
  runtime,
  process.argv[2] === 'boards' ? ['ops/ui/boards.mjs'] : ['ops/ui/check.mjs'],
  { stdio: 'inherit' },
)
process.exitCode = child.status ?? 1
