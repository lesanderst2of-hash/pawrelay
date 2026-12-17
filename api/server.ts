import { createServer, type IncomingMessage } from 'node:http'
import { existsSync, mkdirSync, readFileSync, statSync } from 'node:fs'
import { fileURLToPath, pathToFileURL } from 'node:url'
import { extname, resolve, sep } from 'node:path'
import { usageLogger } from './usage.ts'
import { Failure, Ledger, token } from './store.ts'

const root = fileURLToPath(new URL('../dist/', import.meta.url))
const types: Record<string, string> = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css',
  '.js': 'text/javascript',
  '.svg': 'image/svg+xml',
  '.jpg': 'image/jpeg',
  '.png': 'image/png',
  '.woff2': 'font/woff2',
}
async function parse(req: IncomingMessage) {
  const chunks: Buffer[] = []
  let size = 0
  for await (const chunk of req) {
    size += chunk.length
    if (size > 16384) throw new Failure(413, 'TOO_LARGE', 'Text only, up to 16 KB.')
    chunks.push(chunk)
  }
  try {
    const b = JSON.parse(Buffer.concat(chunks).toString() || '{}')
    if (!b || Array.isArray(b) || typeof b !== 'object') throw Error()
    return b
  } catch {
    throw new Failure(400, 'INVALID_JSON', 'Expected a JSON object.')
  }
}

function privateLanOrigin(lanBase: string) {
  let u: URL
  try {
    u = new URL(lanBase)
  } catch {
    throw Error('Expected HTTP RFC1918 LAN origin with no path')
  }
  const octets = u.hostname.split('.')
  const isRfc1918 =
    octets.length === 4 &&
    octets.every((p) => /^\d{1,3}$/.test(p) && Number(p) <= 255) &&
    (Number(octets[0]) === 10 ||
      (Number(octets[0]) === 192 && Number(octets[1]) === 168) ||
      (Number(octets[0]) === 172 && Number(octets[1]) >= 16 && Number(octets[1]) <= 31))
  if (u.protocol !== 'http:' || u.origin !== lanBase || !isRfc1918)
    throw Error('Expected HTTP RFC1918 LAN origin with no path')
  return u
}

export function serve(
  ledger: Ledger,
  publicBase = '',
  mode: 'demo' | 'trial' | 'load' = 'demo',
  lanBase = '',
) {
  if (publicBase && lanBase) throw Error('Use either PAW_PUBLIC_ORIGIN or PAW_LAN_ORIGIN, not both')
  if (publicBase && (!publicBase.startsWith('https://') || new URL(publicBase).origin !== publicBase))
    throw Error('Expected HTTPS origin with no path')
  if (lanBase) privateLanOrigin(lanBase)
  const usage = usageLogger(ledger, mode)
  const buckets = new Map<string, { until: number; hits: number }>()
  const server = createServer(async (req, res) => {
    const send = (status: number, body: unknown) => {
      res.writeHead(status, {
        'Content-Type': 'application/json; charset=utf-8',
        'Cache-Control': 'no-store',
      })
      res.end(JSON.stringify(body))
    }
    res.setHeader('X-Content-Type-Options', 'nosniff')
    res.setHeader('Referrer-Policy', 'no-referrer')
    res.setHeader(
      'Content-Security-Policy',
      "default-src 'self'; img-src 'self' data: blob:; style-src 'self' 'unsafe-inline'; object-src 'none'; base-uri 'self'; frame-ancestors 'none'",
    )
    try {
      const host = req.headers.host || ''
      const external = !!publicBase && 'https://' + host === publicBase
      const lan = !!lanBase && 'http://' + host === lanBase
      if (!external && !lan && (lanBase || !/^(127\.0\.0\.1|localhost)(:\d+)?$/.test(host)))
        throw new Failure(403, 'HOST', 'Local access only.')
      const origin = external ? publicBase : lan ? lanBase : 'http://' + host
      const track = usage.start(res)
      const url = new URL(req.url || '/', origin)
      const method = req.method || 'GET'
      if (url.pathname.startsWith('/api/v1/')) {
        if (url.pathname === '/api/v1/health' && method === 'GET')
          return send(200, { app: 'PawRelay', version: 1, release: '0.4.0' })
        if (req.headers.origin && req.headers.origin !== origin)
          throw new Failure(403, 'ORIGIN', 'Use the same local origin.')
        if (url.pathname === '/api/v1/usage' && method === 'GET') return send(200, usage.recent())
        const preview = req.headers['x-relay-mode'] === 'preview' || mode === 'load'
        const cname = preview ? 'pr_friend' : 'pr_visitor'
        const match = req.headers.cookie
          ?.split(';')
          .map((v) => v.trim())
          .find((v) => v.startsWith(cname + '='))
          ?.split('=')[1]
        const visitor = match && /^[0-9a-f]{36}$/.test(match) ? match : token()
        if (visitor !== match)
          res.setHeader(
            'Set-Cookie',
            cname +
              '=' +
              visitor +
              '; Path=/; Max-Age=2592000; HttpOnly; SameSite=Strict' +
              (external ? '; Secure' : ''),
          )
        const time = Date.now()
        const bucket = buckets.get(visitor)
        if (!bucket || time >= bucket.until) buckets.set(visitor, { until: time + 60000, hits: 1 })
        else if (++bucket.hits > 300)
          throw new Failure(429, 'RATE_LIMITED', 'Please wait a moment before trying again.', true)
        if (buckets.size > 500) for (const [v, b] of buckets) if (b.until <= time) buckets.delete(v)
        const body = await parse(req)
        return send(
          200,
          track(() =>
            ledger.handle({
              visitor,
              method,
              body,
              origin,
              preview,
              path: url.pathname.slice(7),
              key: String(req.headers['idempotency-key'] || ''),
            }),
          ),
        )
      }
      if (method !== 'GET' && method !== 'HEAD') throw new Failure(405, 'METHOD', 'Not available.')
      const requested = resolve(root, '.' + url.pathname)
      const file =
        requested.startsWith(root) && existsSync(requested) && statSync(requested).isFile()
          ? requested
          : root + 'index.html'
      if (!file.startsWith(resolve(root) + sep) || !existsSync(file))
        throw new Failure(404, 'BUILD', 'Run pnpm build first.')
      res.setHeader('Content-Type', types[extname(file)] || 'application/octet-stream')
      res.setHeader('Cache-Control', file.endsWith('.html') ? 'no-store' : 'no-cache')
      const content = method === 'HEAD' ? undefined : readFileSync(file)
      res.setHeader('Content-Length', content?.length ?? statSync(file).size)
      res.end(content)
    } catch (e) {
      if (e instanceof Failure)
        return send(e.status, { error: { code: e.code, message: e.message, retryable: e.retryable } })
      console.error(e)
      send(500, {
        error: { code: 'INTERNAL', message: 'Unable to complete this request.', retryable: true },
      })
    }
  })
  server.on('close', () => ledger.db.close())
  return server
}

export function bindAddress(lanOrigin: string, port: number) {
  if (!lanOrigin) return '127.0.0.1'
  const url = privateLanOrigin(lanOrigin)
  if ((Number(url.port) || 80) !== port) throw Error('PAW_LAN_ORIGIN port must match PORT')
  return url.hostname
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const data = process.env.PAW_DATA || fileURLToPath(new URL('../.data/', import.meta.url))
  mkdirSync(data, { recursive: true, mode: 0o700 })
  const port = Number(process.env.PORT || 4317)
  const mode = process.env.PAW_USAGE
  const lanOrigin = process.env.PAW_LAN_ORIGIN || ''
  const address = bindAddress(lanOrigin, port)
  const server = serve(
    new Ledger(resolve(data, 'pawrelay.sqlite')),
    process.env.PAW_PUBLIC_ORIGIN || '',
    mode === 'load' || mode === 'trial' ? mode : 'demo',
    lanOrigin,
  )
  server.listen(port, address, () =>
    console.log(
      'PawRelay   ' +
        (lanOrigin || 'http://127.0.0.1:' + port) +
        (lanOrigin ? '  •  LAN trial (Demo only)' : '  •  Demo only'),
    ),
  )
  for (const signal of ['SIGINT', 'SIGTERM'] as const) process.once(signal, () => server.close())
}
