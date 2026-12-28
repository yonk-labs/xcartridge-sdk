import { test, expect } from 'vitest'
import { IDBFactory } from 'fake-indexeddb'
import { openSlot } from '../storage/index.js'
import { guide } from '../onboarding/index.js'
import { achievements } from '../achievements/index.js'
import { eventLog, retention } from '../analytics/index.js'
import { feedback } from '../feedback/index.js'
import { rotation, dayMs, standings } from '../liveops/index.js'
import { betaStatus, readinessChecks } from '../release/index.js'
test('recovery protects concurrent writes and preserves original', async () => {
  const slot = await openSlot('test-game', 'one', new IDBFactory())
  const old = {
    gameId: 'test-game',
    saveVersion: 2,
    seed: 1,
    tick: 0,
    revision: 1,
    state: { broken: true },
  }
  await slot.commit(old, 0)
  const next = { ...old, state: {}, revision: 2 }
  await expect(slot.recover(old, { ...next, saveVersion: 1 })).rejects.toThrow()
  expect(await slot.recover(old, next)).toBe('ok')
  expect(await slot.recover(old, next)).toBe('conflict')
  expect(await slot.archived()).toEqual(old)
  expect(await slot.load()).toEqual(next)
  slot.close()
})
test('lessons require demonstrated prerequisites', () => {
  const g = guide([
    { id: 'a', prompt: 'Move' },
    { id: 'b', prompt: 'Shoot', requires: ['a'] },
  ])
  expect(g.complete([], 'b')).toEqual([])
  expect(g.valid(['b'])).toBe(false)
  expect(g.next(g.complete([], 'a'))?.id).toBe('b')
})
test('one time unlock survives a change in equipment', () => {
  const book = achievements<number>([
    { id: 'a', name: 'Ready', goal: 1, progress: (n) => n },
  ])
  const win = book(2, [])
  expect(win.added).toEqual(['a'])
  expect(book(0, win.earned).rows[0].unlocked).toBe(true)
  expect(book(3, win.earned).added).toEqual([])
})
test('UTC boundaries, cohort age and ranking', () => {
  const t = Date.UTC(2026, 11, 21)
  expect(rotation([1, 2], t - 1).end).toBe(t)
  expect(rotation([1, 2], t).start).toBe(t)
  expect(
    retention(
      [
        { user: 'A', at: t },
        { user: 'A', at: t + dayMs },
        { user: 'B', at: t + dayMs },
      ],
      t + dayMs * 2,
    )[0],
  ).toEqual({ day: 1, eligible: 1, returned: 1, rate: 1 })
  expect(
    standings(
      [
        { player: 'A', score: 1 },
        { player: 'A', score: 2 },
        { player: 'B', score: 3 },
      ],
      3,
      ['A'],
    ),
  ).toEqual([{ player: 'A', score: 2 }])
})
test('bounded opt-in event fields and minimal report', () => {
  const log = eventLog(['fire'], ['weapon'], 1)
  log.record('fire')
  log.record('fire', { weapon: 'beam', name: 'private' })
  expect(log.read().map((x) => x.data)).toEqual([{ weapon: 'beam' }])
  expect(feedback('bug', ' failed ', 'v1')).toEqual({
    kind: 'bug',
    message: 'failed',
    build: 'v1',
  })
  expect(() => feedback('bug', ' ', 'v1')).toThrow()
})
test('missing human or stale evidence cannot pass', () => {
  const e = {
    build: 'x',
    bytes: 4500000,
    checks: Object.fromEntries(readinessChecks.map((k) => [k, 'log'])),
    players: 20,
    wave: 17,
    match: 15,
    upgrade: 16,
    sessions: 100,
    crashes: 1,
    lost: 0,
    fps: 30,
    minutes: 15,
    pauseTaps: 20,
    inputP95: 100,
    rates: [0.8, 0.6, 0.2],
  }
  expect(betaStatus('x', e).ready).toBe(true)
  expect(betaStatus('y', e).ready).toBe(false)
  expect(betaStatus('x', { ...e, players: 0 }).ready).toBe(false)
  expect(betaStatus('x', {}).ready).toBe(false)
  expect(betaStatus('x', { ...e, bytes: 400000000 }).ready).toBe(true)
  expect(betaStatus('x', e, 4000000).gaps).toEqual(['size'])
})
