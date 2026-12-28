import { test, expect } from 'vitest'
import { settleCounters } from './index.js'

test('Keep Going preserves the board without paying lifetime totals twice', () => {
  const stats = { kills: 10, waves: 4 }
  const victory = settleCounters(null, stats)
  stats.kills += 2
  const endless = settleCounters(JSON.parse(JSON.stringify(victory.checkpoint)), stats)
  expect(victory.delta.kills + endless.delta.kills).toBe(12)
  expect(endless.delta).toEqual({ kills: 2, waves: 0 })
  expect(settleCounters(endless.checkpoint, stats).delta.kills).toBe(0)
})

test('rejects stale or incompatible counters instead of silently resetting the checkpoint', () => {
  expect(() => settleCounters({ n: 12 }, { n: 10 })).toThrow()
  expect(() => settleCounters(null, { n: NaN })).toThrow()
  expect(() => settleCounters<string>({ x: 1 }, { y: 2 })).toThrow()
  expect(() => settleCounters<string>({ x: 1 }, {})).toThrow()
})
