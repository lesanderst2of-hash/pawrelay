// Exercise the production dependency graph and actual components in Node without touching any user session.
import { createServer } from 'vite'
import { renderToStaticMarkup } from 'react-dom/server'
import React from 'react'
import assert from 'node:assert/strict'
import { Ledger } from '../api/store.ts'
const service = await createServer({
  server: { middlewareMode: true, hmr: false, watch: null },
  appType: 'custom',
  optimizeDeps: { noDiscovery: true, include: [] },
})
const ledger = new Ledger(':memory:')
try {
  const demo = ledger.handle({
    path: '/demos',
    method: 'POST',
    body: {},
    visitor: 'testing',
    origin: 'http://localhost',
    preview: false,
    key: 'start',
  })
  let ranking = 'model'
  globalThis.localStorage = { getItem: () => ranking }
  globalThis.location = { pathname: '/demo', hostname: 'localhost', search: '' }
  const { photo } = await service.ssrLoadModule('/src/ui.tsx')
  const original = demo.projects[0]
  assert.equal(photo(original), '/pets/milo.jpg')
  assert.equal(photo({ ...original, pet: { ...original.pet, species: 'dog' } }), null)
  const { Home } = await service.ssrLoadModule('/src/Home.tsx')
  const { Studio, Evidence } = await service.ssrLoadModule('/src/Studio.tsx')
  const { predict, checkPortability, benchmark } = await service.ssrLoadModule('/src/model.ts')
  const render = (component, props = {}) => renderToStaticMarkup(React.createElement(component, props))
  const home = () =>
    render(Home, { projects: demo.projects, saved: [], onlySaved: false, toggle: () => {} })
  const page = home()
  assert.match(page, /How we choose who appears first/)
  assert.equal((page.match(/<article/g) || []).length, 8)
  const studio = render(Studio, { demo })
  assert.match(studio, /pr-lightgbm-/)
  assert.match(studio, /Why this position\?/)
  const sample = predict(demo.projects[0].pet)
  assert.ok(studio.includes((100 * sample.riskP).toFixed(2) + '%'))
  const proof = render(Evidence)
  assert.match(proof, /Passed · 20 distinct inputs/)
  assert.match(proof, /0\.688/)
  assert.match(proof, /35\.8%/)
  ranking = 'views'
  assert.match(home(), /Fewer views first/)
  assert.match(render(Studio, { demo }), /Model ranking off/)
  console.log(
    'Vite + React static render passed. Discover: 8 projects. Studio: model & fallback. Evidence: held-out metrics, replay & predictions.',
  )
  console.log(checkPortability(), sample)
  console.log('Node benchmark for this process, not a browser measurement:', benchmark())
} finally {
  ledger.db.close()
  await service.close()
}
