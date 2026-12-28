import { expect, it } from 'vitest'
import { createSeason, advanceSeason, seasonActionAllowed } from './season.js'

it('gates regular/playoff/offseason phases and increments the year only at the next preseason', () => {
  let s = createSeason(2026)
  expect(seasonActionAllowed(s, 'draft')).toBe(false)
  expect(advanceSeason(s, { ready: false })).toMatchObject({ ok: false, reason: 'PHASE NOT COMPLETE' })
  for (const phase of ['regular', 'playoffs', 'review', 'draft', 'free-agency', 'preseason']) {
    const result = advanceSeason(s, { ready: true })
    if (!result.ok) throw new Error(result.reason)
    s = result.value
    expect(s.phase).toBe(phase)
    expect(seasonActionAllowed(s, 'draft')).toBe(phase === 'draft')
  }
  expect(s.year).toBe(2027)
  expect(s.history.map(p => p.phase)).toEqual(['preseason', 'regular', 'playoffs', 'review', 'draft', 'free-agency'])
  expect(seasonActionAllowed({ ...s, phase: 'regular' }, 'trade', { round: 10, tradeDeadline: 10 })).toBe(false)
})
