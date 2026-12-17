// Isolated local CI against the compiled project. No personal profile, public URL or persistent data.
import { test, expect } from '@playwright/test'
import { once } from 'node:events'
import { readFileSync } from 'node:fs'
import { createServer as createNetServer } from 'node:net'
import { networkInterfaces } from 'node:os'
import { serve } from '../../api/server.ts'
import { Ledger } from '../../api/store.ts'
let srv, base
test.beforeAll(async () => {
  srv = serve(new Ledger(':memory:'))
  srv.listen(0, '127.0.0.1')
  await once(srv, 'listening')
  base = 'http://127.0.0.1:' + srv.address().port
})
test.afterAll(() => {
  srv.closeAllConnections()
  srv.close()
})
const button = (p, name) => p.getByRole('button', { name })
const show = (p, t) => expect(p.getByText(t).first()).toBeVisible()
async function measure(p, id, info) {
  await p.evaluate(() => document.fonts.ready)
  const problems = await p.evaluate(() => {
    const root = document.documentElement,
      result = []
    if (root.scrollWidth > root.clientWidth + 1)
      result.push(['document', root.scrollWidth, root.clientWidth])
    for (const el of document.querySelectorAll(
      'main,section,.panel,.line,.data,.order,.modal,dialog,.filters,.ra-table,.scoreparts,.amounts,.actions,.head,button,h1,h2,h3,summary,.cards,.fields,.cardbody,td,th',
    )) {
      if (el.clientWidth && el.scrollWidth > el.clientWidth + 2 && el.getBoundingClientRect().width)
        result.push([el.className || el.tagName, el.scrollWidth, el.clientWidth])
    }
    return result
  })
  await p.screenshot({
    path: info.outputPath(id + '.png'),
    fullPage: true,
    mask: [p.locator('[aria-label="Relay link"],.order b,.receipt small')],
  })
  expect.soft(problems, id).toEqual([])
}
for (const width of [360, 390, 768, 1440]) {
  const opts = {
    viewport: { width, height: width === 360 ? 800 : width === 390 ? 844 : 1024 },
    hasTouch: width < 1000,
    isMobile: width < 1000,
  }
  test.describe('w' + width, () => {
    test.use(opts)
    test('fresh input, rank, discovery, evidence', async ({ page: p, browser }, info) => {
      console.log(browser.version(), width)
      const errors = []
      p.on('pageerror', (e) => errors.push(e.message))
      await p.goto(base + '/demo')
      await button(p, 'New pet').click()
      await measure(p, 'editor', info)
      await p.getByLabel('Pet name').fill('Fig')
      await p.getByLabel('Age in months').fill('1')
      for (const [k, v] of [
        ['Sex', 'male'],
        ['Adult size', 'medium'],
        ['Coat color', 'golden'],
      ])
        await p.getByRole('combobox', { name: k }).selectOption(v)
      await button(p, 'Create project').click()
      await show(p, 'With model #4')
      await button(p, 'Edit pet').click()
      await p.getByLabel('Age in months').fill('42')
      await button(p, 'Save changes').click()
      await show(p, 'With model #1')
      await button(p, 'Why this position?').click()
      await show(p, 'By views #1')
      await measure(p, 'rank', info)
      await p.goto(base + '/')
      await show(p, 'Find a pet like yours')
      await measure(p, 'home', info)
      if (width < 1000) await button(p, 'Cats').tap()
      else await button(p, 'Cats').click()
      await p.getByLabel('Coat color').selectOption('golden')
      await show(p, 'Golden coats first')
      await measure(p, 'filter', info)
      await p.goto(base + '/evidence')
      await show(p, 'Passed · 20 distinct inputs')
      await p.getByText('Validation and failure cases').click()
      await expect(p.locator('img.plot')).toHaveJSProperty('complete', true)
      await measure(p, 'evidence', info)
      expect(errors).toEqual([])
    })
    test('two visitors, card, refund', async ({ page: a, browser }, info) => {
      const b = await browser.newPage(opts)
      const errors = [],
        req = []
      for (const p of [a, b]) p.on('pageerror', (e) => errors.push(e.message))
      await a.goto(base + '/p/milo')
      await show(a, 'RM52.20 net raised')
      await measure(a, 'detail', info)
      await button(a, 'Continue with RM10.00').click()
      await button(a, 'Simulate payment').click()
      await show(a, 'RM60.90 net raised')
      await a.getByText('Test payment tools').click()
      await button(a, 'Replay confirmation').click()
      await show(a, 'Confirmation replayed')
      await button(a, 'Pass the relay').click()
      const url = await a.getByLabel('Relay link').inputValue()
      expect(new URL(url).origin).toBe(base)
      const save = button(a, 'Save PNG')
      await expect(save).toBeEnabled()
      // Compare RGB changes in the guest portrait, independent of PNG encoders and text rasterization.
      const pixels = () =>
        a.locator('canvas').evaluate((c) => {
          const data = c.getContext('2d').getImageData(487, 248, 160, 160).data
          let sum = 0
          for (let i = 0; i < data.length; i += 4) sum += data[i] + data[i + 1] + data[i + 2]
          return sum / (160 * 160 * 3)
        })
      const initial = await pixels()
      a.on('request', (r) => {
        if (r.method() !== 'GET') req.push(r.method())
      })
      await a.locator('input[type=file]').setInputFiles('web/public/pets/pepper.jpg')
      await show(a, 'Remove photo')
      await expect.poll(async () => Math.abs(initial - (await pixels())) > 15).toBe(true)
      const download = a.waitForEvent('download', { timeout: 6000 })
      await save.click()
      const png = readFileSync(await (await download).path())
      expect([png.readUInt32BE(16), png.readUInt32BE(20)]).toEqual([800, 800])
      await measure(a, 'card', info)
      await button(a, 'Remove photo').click()
      await expect.poll(async () => Math.abs(initial - (await pixels())) < 1).toBe(true)
      expect(req).toEqual([])
      await a.keyboard.press('Escape')
      await expect(button(a, 'Pass the relay')).toBeFocused()
      await b.goto(url)
      await show(b, 'RM9.10 still needed')
      await measure(b, 'friend', info)
      await button(b, 'Continue with RM10.41').click()
      await button(b, 'Simulate payment').click()
      await show(b, 'Fully funded')
      await a.reload()
      await show(a, '1 relay payment · RM9.10 net')
      await a.getByText('Test ledger & refunds').click()
      await a.locator('.order').filter({ hasText: 'RM10.41' }).getByRole('button').click()
      await button(a, 'Confirm test refund').click()
      await show(a, '0 relay payments · RM0.00 net')
      await b.reload()
      await show(b, 'Payment refunded')
      await button(b, 'Try again').click()
      await show(b, 'Continue with RM10.41')
      await b.close()
      expect(errors).toEqual([])
    })
  })
}
test('keyboard only checkout, share link and return focus', async ({ page: p, browserName }) => {
  await p.goto(base + '/p/milo')
  await show(p, 'RM52.20 net raised')
  const enter = async (name) => {
    const b = button(p, name)
    await expect(b).toBeEnabled()
    for (let i = 0; i < 32; i++) {
      if (await b.evaluate((e) => e === document.activeElement)) {
        expect(await b.evaluate((e) => getComputedStyle(e).outlineStyle)).not.toBe('none')
        await p.keyboard.press('Enter')
        return
      }
      await p.keyboard.press(
        browserName === 'webkit' && process.platform === 'darwin' ? 'Alt+Tab' : 'Tab',
      )
    }
    throw Error('Keyboard unreachable ' + name)
  }
  await enter('Continue with RM10.00')
  await enter('Simulate payment')
  await enter('Pass the relay')
  await expect(p.getByRole('dialog')).toBeVisible()
  const picker = p.getByLabel('Add pet photo')
  let reachedPicker = false
  for (let i = 0; i < 16; i++) {
    if (await picker.evaluate((e) => e === document.activeElement)) {
      expect(await picker.evaluate((e) => getComputedStyle(e.parentElement).outlineStyle)).not.toBe('none')
      reachedPicker = true
      break
    }
    await p.keyboard.press(
      browserName === 'webkit' && process.platform === 'darwin' ? 'Alt+Tab' : 'Tab',
    )
  }
  expect(reachedPicker).toBe(true)
  await p.keyboard.press('Escape')
  await expect(button(p, 'Pass the relay')).toBeFocused()
})

test('trial protocol: decline release, preview filter, stale quote and reset link', async ({
  page: a,
  browser,
}) => {
  const errors = []
  a.on('pageerror', (e) => errors.push(e.message))
  await a.goto(base + '/p/milo')
  await show(a, 'RM17.80 still needed')
  await button(a, 'Continue with RM10.00').click()
  await show(a, 'RM8.70 reserved · RM9.10 available to cover')
  await button(a, 'Cancel & simulate failure').click()
  await show(a, 'Payment failed')
  await show(a, 'No funds added. Your reservation has been released.')
  await show(a, 'RM17.80 still needed')
  await button(a, 'Try again').click()

  await a.getByRole('button', { name: 'RM5', exact: true }).click()
  await button(a, 'Continue with RM5.00').click()
  await button(a, 'Simulate payment').click()
  await show(a, 'RM56.05 net raised')
  await show(a, 'RM13.95 still needed')
  await button(a, 'Pass the relay').click()
  const url = await a.getByLabel('Relay link').inputValue()
  await a.keyboard.press('Escape')

  const prev = await a.context().newPage()
  prev.on('pageerror', (e) => errors.push(e.message))
  const prevOpen = prev.waitForResponse((r) => r.url().endsWith('/api/v1/events') && r.status() === 200)
  await prev.goto(url + '?preview=friend')
  await show(prev, 'Friend preview · Separate session')
  await prevOpen
  await prev.close()

  const self = await a.context().newPage()
  self.on('pageerror', (e) => errors.push(e.message))
  const selfOpen = self.waitForResponse((r) => r.url().endsWith('/api/v1/events') && r.status() === 200)
  await self.goto(url)
  await show(self, 'Shared food budget')
  await expect(self.getByRole('link', { name: 'All pets' })).toHaveCount(0)
  await selfOpen
  await self.close()

  const friendCtx = await browser.newContext({
    viewport: { width: 360, height: 800 },
    isMobile: true,
    hasTouch: true,
  })
  try {
    const b = await friendCtx.newPage()
    b.on('pageerror', (e) => errors.push(e.message))
    const friendOpen = b.waitForResponse((r) => r.url().endsWith('/api/v1/events') && r.status() === 200)
    await b.goto(url)
    await show(b, 'RM13.95 still needed')
    await friendOpen
    await expect(b.getByRole('button', { name: 'RM10', exact: true })).toHaveAttribute('aria-pressed', 'true')
    await expect(button(b, 'Cover the rest')).toHaveAttribute('aria-pressed', 'false')
    await button(b, 'Cover the rest').tap()
    await show(b, 'Continue with RM15.41')

    await button(a, 'New donation').click()
    await a.getByRole('button', { name: 'RM5', exact: true }).click()
    await button(a, 'Continue with RM5.00').click()
    await button(a, 'Simulate payment').click()
    await show(a, 'RM59.90 net raised')

    await button(b, 'Continue with RM15.41').tap()
    await show(b, 'The remaining amount changed. Review the new total before continuing.')
    await button(b, 'Use updated quote · RM11.44').tap()
    await button(b, 'Continue with RM11.44').tap()
    await button(b, 'Simulate payment').tap()
    await show(b, 'Fully funded')

    await a.goto(base + '/evidence')
    for (const [label, expected] of [
      ['1 · Unique visits', '1'],
      ['2 · Started checkout', '1'],
      ['3 · Active donors', '1'],
      ['Visitor conversion', '100.0%'],
      ['Active relay orders', '1'],
      ['Simulated relay net', 'RM10.10'],
      ['Filtered link opens', '2'],
    ]) {
      await expect(a.locator('.line').filter({ hasText: label }).locator('b')).toHaveText(expected)
    }

    await a.goto(base + '/demo')
    await button(a, 'Reset demo').click()
    await button(a, 'Reset my demo').click()
    await show(a, 'Find a pet like yours')
    await b.reload()
    await show(b, 'Unable to open this project')
    await show(b, 'Ask the sender for a new link')
  } finally {
    await friendCtx.close()
  }
  expect(errors).toEqual([])
})

// The initiator and friend use unrelated engines, cookie jars and viewports.
test('cross-engine relay and care note', async ({ page: a, browserName, playwright }) => {
  const engine = browserName === 'chromium' ? playwright.webkit : playwright.chromium
  const second = await engine.launch({ headless: true })
  try {
    const b = await second.newPage({
      viewport: { width: 390, height: 844 },
      isMobile: true,
      hasTouch: true,
    })
    await a.goto(base + '/p/milo')
    await button(a, 'Continue with RM10.00').click()
    await button(a, 'Simulate payment').click()
    await button(a, 'Pass the relay').click()
    const url = await a.getByLabel('Relay link').inputValue()
    expect(new URL(url).origin).toBe(base)
    await b.goto(url)
    await button(b, 'Continue with RM10.41').tap()
    await button(b, 'Simulate payment').tap()
    await show(b, 'Fully funded')
    await a.goto(base + '/demo?pet=milo')
    await show(a, '1 relay payment · RM9.10 net')
    await a.locator('textarea[name="text"]').fill('Fresh supplies for Milo. Demo only.')
    const sent = a.waitForResponse((r) => r.url().endsWith('/updates') && r.status() === 200)
    await button(a, 'Post update').click()
    await sent
    await b.reload()
    await show(b, 'Fresh supplies for Milo.')
    await a.getByText('Test ledger & refunds').click()
    await a.locator('.order').filter({ hasText: 'RM10.41' }).getByRole('button').click()
    await button(a, 'Confirm test refund').click()
    await show(a, '0 relay payments · RM0.00 net')
    await b.reload()
    await show(b, 'RM9.10 still needed')
    await show(b, 'Payment refunded')
  } finally {
    await second.close()
  }
})

// Verify real HTTP LAN non-secure context (where crypto.randomUUID and navigator.clipboard may be unavailable).
test(process.env.PAW_TEST_LAN_IP ? 'LAN HTTP two-session relay' : 'loopback relay without randomUUID', async ({ browser }) => {
  const lanIp = process.env.PAW_TEST_LAN_IP
  if (lanIp) expect(Object.values(networkInterfaces())
    .flat()
    .find(
      (n) =>
        n &&
        n.family === 'IPv4' &&
        n.address === lanIp && !n.internal &&
        /^(10\.|192\.168\.|172\.(1[6-9]|2\d|3[01])\.)/.test(n.address),
    )?.address).toBe(lanIp)
  let lanSrv, targetBase
  if (lanIp) {
    const probe = createNetServer()
    probe.listen(0, lanIp)
    await once(probe, 'listening')
    const port = probe.address().port
    probe.close()
    await once(probe, 'close')
    targetBase = `http://${lanIp}:${port}`
    lanSrv = serve(new Ledger(':memory:'), '', 'trial', targetBase)
    lanSrv.listen(port, lanIp)
    await once(lanSrv, 'listening')
  } else {
    targetBase = base
  }
  const ctxA = await browser.newContext({ viewport: { width: 1280, height: 800 } })
  const ctxB = await browser.newContext({
    viewport: { width: 390, height: 844 },
    isMobile: true,
    hasTouch: true,
  })
  if (!lanIp) {
    for (const ctx of [ctxA, ctxB]) {
      await ctx.addInitScript(() => {
        Object.defineProperty(Crypto.prototype, 'randomUUID', { value: undefined, configurable: true })
      })
    }
  }
  try {
    const errors = []
    const a = await ctxA.newPage()
    const b = await ctxB.newPage()
    for (const p of [a, b]) p.on('pageerror', (e) => errors.push(e.message))
    await a.goto(targetBase + '/p/milo')
    if (lanIp) {
      expect(await a.evaluate(() => [window.isSecureContext, typeof crypto.randomUUID])).toEqual([
        false,
        'undefined',
      ])
    } else {
      expect(await a.evaluate(() => typeof crypto.randomUUID)).toBe('undefined')
    }
    await show(a, 'RM52.20 net raised')
    await button(a, 'Continue with RM10.00').click()
    await button(a, 'Simulate payment').click()
    await show(a, 'RM60.90 net raised')
    await button(a, 'Pass the relay').click()
    const url = await a.getByLabel('Relay link').inputValue()
    expect(new URL(url).origin).toBe(targetBase)
    await button(a, 'Copy link').click()

    await b.goto(url)
    await show(b, 'RM9.10 still needed')
    await button(b, 'Continue with RM10.41').tap()
    await button(b, 'Simulate payment').tap()
    await show(b, 'Fully funded')
    expect(errors).toEqual([])
  } finally {
    await ctxA.close()
    await ctxB.close()
    if (lanSrv) {
      lanSrv.closeAllConnections()
      lanSrv.close()
    }
  }
})

test('recover lost reservation responses across tabs without double payment', async ({ page: a }) => {
  await a.goto(base + '/p/milo')
  const attempts = []
  await a.route('**/api/v1/orders', async (route) => {
    // Commit on the real test server, then lose both replies before the UI can store an ID.
    const response = await route.fetch()
    expect(response.status()).toBe(200)
    attempts.push((await response.json()).order.id)
    await route.abort('failed')
  })
  await button(a, 'Continue with RM10.00').click()
  await expect(a.getByText('Confirm your test payment')).toBeVisible({timeout: 4500})
  expect(attempts.length).toBe(2)
  expect(new Set(attempts).size).toBe(1)
  await show(a, 'RM52.20 net raised')
  const next = await a.context().newPage()
  await next.goto(base + '/p/milo')
  await show(next, 'Confirm your test payment')
  await button(next, 'Simulate payment').click()
  await show(next, 'RM60.90 net raised')
  await a.reload()
  await show(a, 'Payment simulated')
  await show(a, 'RM60.90 net raised')
  await expect(a.locator('.order')).toHaveCount(7)
  await next.close()
})

// No system share sheet or clipboard is used. All effects remain in the isolated page.
test('mobile share keeps the link usable after cancellation, denial and clipboard refusal', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 740 })
  await page.addInitScript(() => {
    window.calls = []
    window.mode = 'cancel'
    Object.defineProperties(navigator, {
      clipboard: { value: { writeText: async () => { throw new DOMException('blocked', 'NotAllowedError') } } },
      canShare: { value: (payload) => !payload.files || window.mode !== 'unsupported' },
      share: { value: async (payload) => {
        window.calls.push({
          url: payload.url,
          file: payload.files?.[0]?.name ?? null,
          mime: payload.files?.[0]?.type ?? null,
        })
        if (window.mode === 'cancel') throw new DOMException('cancel', 'AbortError')
        if (window.mode === 'denied') throw new DOMException('blocked', 'NotAllowedError')
      } },
    })
  })
  await page.goto(base + '/p/milo')
  await button(page, 'Share this project').click()
  const link = page.getByLabel('Relay link')
  const url = await link.inputValue()
  const sendCard = page.getByRole('button', { name: 'Share card and link', exact: true })
  const sendLink = page.getByRole('button', { name: 'Share link only', exact: true })
  await sendCard.click()
  await show(page, 'Sharing canceled')
  await expect(page.getByRole('dialog')).toBeVisible()
  expect(await page.evaluate(() => window.calls.length)).toBe(1)
  await page.evaluate(() => { window.mode = 'denied' })
  await sendCard.click()
  await show(page, 'Couldn’t share the card')
  await page.evaluate(() => { window.mode = 'ok' })
  await sendLink.click()
  const file = { url, file: 'pawrelay.png', mime: 'image/png' }
  const plain = { url, file: null, mime: null }
  expect(await page.evaluate(() => window.calls)).toEqual([file, file, plain])
  await button(page, 'Copy link').click()
  await expect(link).toBeFocused()
  expect(await link.evaluate((el) => el.value.slice(el.selectionStart, el.selectionEnd))).toBe(url)
  await show(page, 'Link selected')
  await page.evaluate(() => { window.mode = 'unsupported' })
  await page.locator('input[type=file]').setInputFiles('web/public/pets/pepper.jpg')
  await show(page, 'This device can share the link')
  await expect(sendCard).toHaveCount(0)
  await sendLink.click()
  expect(await page.evaluate(() => window.calls.at(-1))).toEqual(plain)
  await expect(button(page, 'Save PNG')).toBeEnabled()
})

test('lost payment replies reconcile the exact receipt without asking the friend to pay again', async ({ page: a, browser }) => {
  await a.goto(base + '/p/milo')
  await button(a, 'Continue with RM10.00').click()
  await button(a, 'Simulate payment').click()
  await button(a, 'Pass the relay').click()
  const b = await browser.newPage({ viewport: { width: 390, height: 844 } })
  try {
    await b.goto(await a.getByLabel('Relay link').inputValue())
    await button(b, 'Continue with RM10.41').click()
    const receipts = []
    await b.route('**/api/v1/orders/*/simulate', async (route) => {
      const result = await (await route.fetch()).json()
      receipts.push(result.order.id)
      await route.abort('failed')
    })
    await button(b, 'Simulate payment').click()
    await show(b, 'Payment simulated')
    await show(b, 'Fully funded')
    expect(receipts.length).toBe(2)
    expect(new Set(receipts).size).toBe(1)
    await show(b, 'Receipt recovered')
    await expect(b.getByRole('alert')).toHaveCount(0)
    await a.reload()
    await show(a, '1 relay payment · RM9.10 net')
  } finally {
    await b.close()
  }
})

test('funded links share only an update, including the native message', async ({ page }) => {
  await page.addInitScript(() => {
    Object.defineProperty(navigator, 'share', { value: async ({ text }) => { window.postText = text } })
  })
  await page.goto(base + '/p/milo')
  await button(page, 'Cover the rest').click()
  await button(page, 'Continue with RM19.38').click()
  await button(page, 'Simulate payment').click()
  await show(page, 'Fully funded')
  await button(page, 'Share an update').click()
  const dialog = page.getByRole('dialog')
  await expect(dialog).not.toContainText('help cover the rest', { timeout: 1800 })
  await expect(dialog).toHaveAccessibleName('Share an update')
  await expect(dialog).toContainText('fully funded')
  await button(page, 'Share link only').click()
  expect(await page.evaluate(() => window.postText)).toMatch(/fully funded.*Demo only/)
  const url = await page.getByLabel('Relay link').inputValue()
  expect(new URL(url).origin).toBe(base)
  await page.goto(url)
  await show(page, 'Relay update')
  await expect(button(page, 'Continue with')).toHaveCount(0)
})

test('pending funds are excluded from the remaining quote and never called funded', async ({ page: owner, browser }) => {
  await owner.goto(base + '/p/milo')
  await button(owner, 'Share this project').click()
  const url = await owner.getByLabel('Relay link').inputValue()
  expect(new URL(url).origin).toBe(base)
  await owner.keyboard.press('Escape')
  await button(owner, 'Continue with RM10.00').click()
  await show(owner, 'Confirm your test payment')
  const friend = await browser.newPage({ viewport: { width: 360, height: 780 } })
  try {
    await friend.goto(url)
    await show(friend, 'RM8.70 reserved')
    await expect(button(friend, 'Cover available amount')).toBeVisible({ timeout: 1800 })
    await show(friend, 'RM8.70 would still be pending')
    await button(friend, 'Continue with RM10.41').click()
    await button(friend, 'Simulate payment').click()
    await show(friend, 'The remaining RM8.70 is reserved')
    await expect(button(friend, 'Pass the relay')).toHaveCount(0)
    await button(friend, 'Share an update').click()
    await expect(friend.getByRole('dialog')).toContainText('reserved')
    await friend.keyboard.press('Escape')
    await button(owner, 'Cancel & simulate failure').click()
    await show(owner, 'Payment failed')
    await button(friend, 'Refresh balance').click()
    await expect(button(friend, 'Pass the relay')).toBeVisible()
    await expect(friend.getByText('Fully funded')).toHaveCount(0)
    await button(friend, 'New donation').click()
    await show(friend, 'This would complete the weekly food budget.')
    await expect(friend.getByRole('button', {name:'Cover the rest'})).toBeVisible()
    await measure(friend,'mobile-after-release',test.info())
  } finally { await friend.close() }
})
