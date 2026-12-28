import { expect, it } from 'vitest'
import { validateRoster, buildDepthChart, assignLineup } from './roster.js'

const players = [
  { id: 'star', identity: 'person-1', position: 'G', rating: 90, cost: 10 },
  { id: 'backup', identity: 'person-2', position: 'G', rating: 60, cost: 2 },
  { id: 'center', identity: 'person-3', position: 'C', rating: 80, cost: 5 },
  { id: 'injured', position: 'C', rating: 99, available: false, cost: 1 },
]
it('validates size, positions, value, availability, eras and identity variants with explainable issues', () => {
  const rules = { minSize: 3, maxSize: 4, minimums: { G: 1, C: 1 }, valueCap: 17 }
  expect(validateRoster(players.slice(0, 3), rules)).toMatchObject({ legal: true, totalValue: 17, shortfalls: {} })
  const invalid = validateRoster([players[0], { ...players[1], identity: 'person-1' }, players[3]], { ...rules, valueCap: 10, era: 'classic' })
  expect(invalid.issues.map(i => i.code)).toEqual(expect.arrayContaining(['DUPLICATE_IDENTITY', 'UNAVAILABLE', 'OVER_VALUE_CAP', 'WRONG_ERA', 'POSITION_MINIMUM']))
  expect(invalid.shortfalls).toEqual({ G: 1, C: 1 })
  expect(() => validateRoster(players, { minSize: 5, maxSize: 2 })).toThrow()
  expect(() => validateRoster([{ ...players[0], cost: NaN }], rules)).toThrow()
})
it('builds sorted available depth charts without mutating the roster', () => {
  const before = JSON.stringify(players)
  expect(buildDepthChart(players)).toEqual({ G: ['star', 'backup'], C: ['center'] })
  expect(JSON.stringify(players)).toBe(before)
})
it('fills flexible lineup slots without stranding a specialist or fielding the same person twice', () => {
  const slots = [{ id: 'flex', positions: ['G', 'C'] }, { id: 'guard', positions: ['G'] }]
  const result = assignLineup([players[0], players[2], players[3]], slots)
  expect(result).toEqual({ assignments: { flex: 'center', guard: 'star' }, unfilled: [] })
  const duplicate = assignLineup([players[0], { ...players[2], identity: 'person-1' }], slots)
  expect(duplicate.unfilled).toHaveLength(1)
})
