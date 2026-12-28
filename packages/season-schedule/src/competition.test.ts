import { expect, it } from 'vitest'
import { roundRobin } from './round-robin.js'
import { dateFixtures, rescheduleFixture, validateCalendar } from './dated.js'
import { createSeries, nextSeriesGame, recordSeriesGame } from './series.js'

it('packs a circle round robin in the minimum rounds, including byes and mirrored legs', () => {
  for (const count of [2, 3, 5, 8, 32]) {
    const teams = Array.from({ length: count }, (_, i) => `t${i}`)
    const fixtures = roundRobin(teams, { legs: 2 })
    expect(fixtures).toHaveLength(count * (count - 1))
    expect(Math.max(...fixtures.map(f => f.round)) + 1).toBe((count % 2 ? count : count - 1) * 2)
    for (const t of teams) {
      expect(fixtures.filter(f => f.home === t)).toHaveLength(count - 1)
      const rounds = fixtures.filter(f => f.home === t || f.away === t).map(f => f.round)
      expect(new Set(rounds).size).toBe(rounds.length)
    }
    expect(new Set(fixtures.map(f => `${f.home}:${f.away}`)).size).toBe(fixtures.length)
  }
  expect(() => roundRobin(['a', 'a'])).toThrow()
})

it('balances home and away games in a single leg for odd and even fields', () => {
  for (const n of [3, 5, 7, 8]) {
    const teams = Array.from({ length: n }, (_, i) => `t${i}`), games = roundRobin(teams)
    for (const t of teams) expect(Math.abs(games.filter(g => g.home === t).length - games.filter(g => g.away === t).length)).toBeLessThanOrEqual(1)
  }
})

it('dates rounds deterministically, respects rest/blackouts and rejects atomic rescheduling conflicts', () => {
  const fixtures = roundRobin(['a', 'b', 'c', 'd'])
  const options = { startDay: 10, minRestDays: 1, blackoutDays: [12], endDay: 20 }
  const dated = dateFixtures(fixtures, options)
  expect([...new Set(dated.map(f => f.day))]).toEqual([10, 13, 15])
  expect(validateCalendar(dated, options)).toEqual([])
  const before = JSON.stringify(dated), target = dated[0]
  expect(rescheduleFixture(dated, target.id, 13, options)).toMatchObject({ ok: false })
  expect(rescheduleFixture(dated, target.id, 12, options)).toMatchObject({ ok: false })
  const moved = rescheduleFixture(dated, target.id, 11, options)
  expect(moved.ok).toBe(true)
  if (moved.ok) expect(moved.value.find(f => f.id === target.id)?.day).toBe(11)
  expect(JSON.stringify(dated)).toBe(before)
  expect(() => dateFixtures(fixtures, { ...options, endDay: 11 })).toThrow(/fit/)
  const completed = dated.map(f => f.id === target.id ? { ...f, completed: true } : f)
  expect(rescheduleFixture(completed, target.id, 11, options)).toMatchObject({ ok: false, reason: 'FIXTURE COMPLETE' })
})

it('runs best-of series with home patterns, stale result guards and no games after a clinch', () => {
  let series = createSeries('final', 'a', 'b', { bestOf: 7 })
  expect(nextSeriesGame(series)).toEqual({ id: 'final:1', number: 1, home: 'a', away: 'b' })
  const before = JSON.stringify(series)
  expect(recordSeriesGame(series, 'final:2', 'a')).toMatchObject({ ok: false, reason: 'STALE SERIES GAME' })
  expect(recordSeriesGame(series, 'final:1', 'c')).toMatchObject({ ok: false, reason: 'INVALID WINNER' })
  expect(JSON.stringify(series)).toBe(before)
  const homes: string[] = []
  for (let i = 0; i < 4; i++) {
    const game = nextSeriesGame(series)!
    homes.push(game.home)
    const result = recordSeriesGame(series, game.id, 'a')
    if (!result.ok) throw new Error(result.reason)
    series = JSON.parse(JSON.stringify(result.value))
  }
  expect(homes).toEqual(['a', 'a', 'b', 'b'])
  expect(series.winner).toBe('a')
  expect(nextSeriesGame(series)).toBeNull()
  expect(recordSeriesGame(series, 'final:5', 'b')).toMatchObject({ ok: false, reason: 'SERIES COMPLETE' })
  expect(() => createSeries('bad', 'a', 'b', { bestOf: 4 })).toThrow()
})
