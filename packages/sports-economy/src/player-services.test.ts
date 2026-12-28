import { expect, it } from 'vitest'
import { makeRng } from '../../common/src/rng.js'
import { scoutPlayer } from './scouting.js'
import { createHealth, applyWorkload, injurePlayer, advanceHealth, healthFactor } from './health.js'

it('uses injected scouting noise and narrows uncertainty with investment and repeat observations', () => {
  const player = { id: 'p', name: 'P', age: 20, rating: 70, potential: 90 }
  const low = scoutPlayer(player, makeRng(12), { accuracy: 0.25 })
  expect(scoutPlayer(player, makeRng(12), { accuracy: 0.25 })).toEqual(low)
  const high = scoutPlayer(player, makeRng(12), { accuracy: 0.9, prior: low })
  expect(high.uncertainty).toBeLessThan(low.uncertainty)
  expect(Math.abs(high.rating - player.rating)).toBeLessThanOrEqual(Math.ceil(high.uncertainty))
  expect(scoutPlayer(player, makeRng(1), { accuracy: 1 })).toMatchObject({ rating: 70, potential: 90, uncertainty: 0 })
  expect(() => scoutPlayer(player, makeRng(1), { accuracy: NaN })).toThrow()
  expect(() => scoutPlayer(player, makeRng(1), { accuracy: 0.5, prior: { ...low, playerId: 'other' } })).toThrow()
})
it('separates fatigue recovery in days from injury recovery in games missed', () => {
  const fresh = createHealth(), tired = applyWorkload(fresh, 40, { fatiguePerMinute: 0.5 })
  expect(tired.condition).toBe(80)
  expect(fresh.condition).toBe(100)
  expect(healthFactor(tired)).toBeLessThan(healthFactor(fresh))
  const injured = injurePlayer(tired, { kind: 'ankle', gamesRemaining: 2, severity: 0.5 })
  expect(healthFactor(injured)).toBe(0)
  const rested = advanceHealth(injured, { restDays: 10, gamesMissed: 0 })
  expect(rested.condition).toBe(100)
  expect(rested.injury?.gamesRemaining).toBe(2)
  const recovered = advanceHealth(rested, { restDays: 0, gamesMissed: 2 })
  expect(recovered.injury).toBeNull()
  expect(healthFactor(recovered)).toBe(1)
  expect(() => applyWorkload(fresh, -1)).toThrow()
  expect(() => injurePlayer(fresh, { kind: 'bad', gamesRemaining: 0, severity: 1 })).toThrow()
})
