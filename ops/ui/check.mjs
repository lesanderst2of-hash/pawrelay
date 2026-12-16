// Production bundle, ephemeral HTTP server, separate simulated DOMs. No live browser or personal cookies.
import { JSDOM } from 'jsdom'
import { createCanvas, Image } from '@napi-rs/canvas'
import { readFileSync, writeFileSync } from 'node:fs'
import { once } from 'node:events'
import { setTimeout as delay } from 'node:timers/promises'
import assert from 'node:assert/strict'
import { serve } from '../../api/server.ts'
import { Ledger } from '../../api/store.ts'
const server = serve(new Ledger(':memory:'))
server.listen(0, '127.0.0.1')
await once(server, 'listening')
const base = 'http://127.0.0.1:' + server.address().port
const documents = [],
  sent = [],
  errors = []
async function page(path, user) {
  const dom = new JSDOM(await (await fetch(base + path)).text(), {
    url: base + path,
    runScripts: 'outside-only',
    pretendToBeVisual: true,
  })
  const w = dom.window,
    d = w.document
  documents.push(w)
  w.addEventListener('error', (e) => errors.push(e.message))
  w.TextEncoder = TextEncoder
  w.AbortSignal = AbortSignal
  w.HTMLDialogElement.prototype.showModal = function () {
    this.open = true
  }
  w.HTMLDialogElement.prototype.close = function () {
    this.open = false
  }
  w.HTMLElement.prototype.scrollIntoView = () => {}
  d.fonts = { ready: Promise.resolve() }
  const bitmaps = new Map()
  w.HTMLCanvasElement.prototype.getContext = function (type) {
    if (!bitmaps.has(this)) bitmaps.set(this, createCanvas(this.width, this.height))
    return bitmaps.get(this).getContext(type)
  }
  const files = new Map()
  w.URL.createObjectURL = (file) => {
    const key = 'blob:local-' + files.size
    files.set(key, file)
    return key
  }
  w.URL.revokeObjectURL = (url) => files.delete(url)
  w.Image = class extends Image {
    set src(url) {
      if (files.has(url)) {
        const reader = new w.FileReader()
        reader.onload = () => {
          super.src = Buffer.from(reader.result)
        }
        reader.readAsArrayBuffer(files.get(url))
        return
      }
      assert.match(url, /^\/(?:pets\/[a-z]+\.jpg|paw\.svg)$/)
      super.src = readFileSync('dist' + url)
    }
  }
  w.fetch = async (url, opts = {}) => {
    assert.match(url, /^\/api\/v1\//)
    sent.push({ url, body: opts.body })
    if (opts.body)
      assert.ok(
        typeof opts.body === 'string' &&
          !opts.body.includes('blob:') &&
          Buffer.byteLength(opts.body) < 1500,
      )
    const res = await fetch(base + url, {
      ...opts,
      headers: { ...opts.headers, cookie: user.cookie || '', origin: base },
    })
    user.cookie = res.headers.get('set-cookie')?.split(';')[0] ?? user.cookie
    return res
  }
  const file = d.querySelector('script[type=module]').getAttribute('src')
  assert.match(file, /^\/assets\/index-[\w-]+\.js$/)
  w.eval(readFileSync('dist' + file, 'utf8'))
  async function until(fn, label) {
    for (let i = 0; i < 200; i++) {
      const result = fn()
      if (result) return result
      await delay(15)
    }
    throw Error(label + ' | ' + errors.join(' ') + ' | ' + d.body.textContent.slice(-420))
  }
  const find = (s) => until(() => d.querySelector(s), s)
  const has = (s) => until(() => d.body.textContent.includes(s), s)
  const click = async (s) => {
    const b = await until(
      () =>
        [...d.querySelectorAll('button')].find(
          (el) => !el.disabled && el.textContent.trim().includes(s),
        ),
      s,
    )
    b.click()
    await delay(20)
  }
  return { has, click, find, until, d, w, bitmaps }
}
try {
  const one = {},
    two = {}
  const demo = await page('/demo', one)
  await demo.click('Why this position?')
  await demo.has('Score breakdown for Milo')
  assert.equal(demo.d.querySelectorAll('.ra-table tbody tr').length, 8)
  await demo.click('Use model on Discover')
  await demo.has('Model off')
  await demo.click('Use model on Discover')
  await demo.has('Model + guard')
  console.log('PASS Studio · real bundle · open ranking table, 8 projects, model off / on')
  const fig = await page('/demo', {})
  await fig.click('New pet')
  const input = async (selector, value) => {
    const el = await fig.find('dialog ' + selector)
    const set = Object.getOwnPropertyDescriptor(Object.getPrototypeOf(el), 'value').set
    set.call(el, String(value))
    el.dispatchEvent(new fig.w.Event(el.tagName === 'SELECT' ? 'change' : 'input', { bubbles: true }))
    await delay(12)
  }
  await input('[name="name"]', 'Fig')
  await input('input[type=number]', '1')
  await input('select[aria-label="Sex"]', 'male')
  await input('select[aria-label="Adult size"]', 'medium')
  await input('select[aria-label="Coat color"]', 'golden')
  await fig.click('Create project')
  await fig.has('With model #4')
  await fig.has('7.66%')
  await fig.has('By views #1')
  fig.d.querySelector('button[aria-label="Edit pet"]').click()
  await input('input[type=number]', '42')
  await fig.click('Save changes')
  await fig.has('45.30%')
  await fig.has('With model #1')
  await fig.has('By views #1')
  console.log(
    'PASS Fresh studio · Fig, 1 to 42 months · raw estimate 7.66% to 45.30% · rank 4 to 1, views-only 1 to 1',
  )
  const a = await page('/p/milo', one)
  await a.click('Continue with RM10.00')
  await a.click('Simulate payment · RM10.00')
  await a.has('RM60.90 net raised')
  a.d.querySelector('.receipt summary').click()
  await a.click('Replay confirmation')
  await a.has('Confirmation replayed')
  await a.click('Pass the relay')
  const relay = new URL((await a.find('[aria-label="Relay link"]')).value)
  assert.equal(relay.origin, base)
  await a.until(
    () =>
      [...a.d.querySelectorAll('button')].some((b) => !b.disabled && b.textContent.includes('Save PNG')),
    'card ready',
  )
  const canvas = await a.find('canvas')
  const png = () => a.bitmaps.get(canvas).toBuffer('image/png')
  const blank = png()
  assert.equal(blank.readUInt32BE(16), 800)
  assert.equal(blank.readUInt32BE(20), 800)
  const picker = await a.find('input[type=file]')
  const initial = sent.length
  const fixture = new a.w.File([readFileSync('dist/pets/pepper.jpg')], 'example.jpg', {
    type: 'image/jpeg',
  })
  Object.defineProperty(picker, 'files', { value: [fixture] })
  picker.dispatchEvent(new a.w.Event('change', { bubbles: true }))
  await a.has('Remove photo')
  await a.until(() => !blank.equals(png()), 'updated canvas')
  if (process.env.PAW_CARD_OUT) writeFileSync(process.env.PAW_CARD_OUT, png())
  await a.click('Remove photo')
  await a.until(() => blank.equals(png()), 'restored canvas')
  assert.equal(sent.length, initial)
  console.log('PASS Local card · 800×800 PNG · photo add and remove, no API calls during photo changes')
  const b = await page(relay.pathname, two)
  await b.has('RM9.10 still needed')
  assert.equal(b.d.querySelectorAll('a[href="/"],a[href="/demo"],a[href="/p/milo"]').length, 0)
  assert.equal(b.d.querySelector('.history'), null)
  await b.click('Continue with RM10.41')
  await b.click('Simulate payment · RM10.41')
  await b.has('Fully funded')
  assert.notEqual(one.cookie, two.cookie)
  const credit = async () => await (await a.w.fetch('/api/v1/metrics')).json()
  assert.equal((await credit()).netSen, 910)
  const owner = await page('/p/milo', one)
  await owner.has('Fully funded')
  await owner.has('1 relay payment · RM9.10 net')
  owner.d.querySelector('.history summary').click()
  await owner.has('RM10.41')
  const row = [...owner.d.querySelectorAll('.order')].find((el) => el.textContent.includes('RM10.41'))
  row.querySelector('button').click()
  await owner.click('Confirm test refund')
  await owner.has('RM60.90 net raised')
  await owner.has('0 relay payments · RM0.00 net')
  assert.equal((await credit()).netSen, 0)
  const again = await page(relay.pathname, two)
  await again.has('Continue with RM10.41')
  console.log(
    'PASS Relay · two separate cookies, RM52.20 to RM60.90, replay, RM70.00, refund, same link reopens, credit removed',
  )
  const report = await page('/evidence', one)
  await report.has('Passed · 20 distinct inputs')
  await report.has('51.9%')
  await report.click('Coverage')
  await report.has('Of all pets with a long wait')
  assert.deepEqual(errors, [])
  console.log(
    'PASS Evidence · 20 checks, calibration disclosure and coverage view. Simulated DOM and Canvas, no browser layout verification.',
  )
} finally {
  for (const w of documents) w.close()
  server.closeAllConnections()
  server.close()
}
