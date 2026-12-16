import { test } from 'node:test'
import assert from 'node:assert/strict'
import { why } from '../web/src/reason.ts'
const row = { exposure: 0.2, gap: 0.1, prediction: { riskP: 0.5 }, p: { views7d: 3 } }
test('AG4 · strongest weighted signal can be the wait estimate', () =>
  assert.equal(why(row, false), 'Long-wait estimate'))
test('AG4 · strongest signal can be low exposure', () =>
  assert.equal(
    why({ ...row, prediction: { riskP: 0.1 }, exposure: 1, gap: 0.5 }, false),
    'Fewer recent views',
  ))
test('AG4 · strongest signal can be the gap', () =>
  assert.equal(
    why({ ...row, prediction: { riskP: 0.1 }, exposure: 0, gap: 1 }, false),
    'More of the week to cover',
  ))
test('AG4 · fallback shows actual view count even at guard slot', () => {
  assert.equal(why({ ...row, prediction: { riskP: null } }, true), '3 views this week')
  assert.equal(why({ ...row, rescued: true }, true), '3 views this week')
})
test('AG4 · coat match and guard precede numerical reasons', () => {
  assert.equal(why({ ...row, matched: true, rescued: true }, false), 'Coat color match')
  assert.equal(why({ ...row, rescued: true }, false), 'Low-exposure spot')
})
