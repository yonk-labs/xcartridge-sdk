import { test, expect } from 'vitest'
import { opponentCurve, assessDifficulty } from '../opponents/index.js'
const kit = { equipment: ['shield'], skills: ['rush'], health: 1.5 }
const tier = {
  at: 0,
  boss: kit,
  elite: kit,
  veteran: kit,
  veteranShare: 0.3,
  eliteShare: 0.2,
}
const normal = { health: 1, damage: 1, frequency: 1, promotion: 1 }
const levels = {
  easy: { ...normal, promotion: 0.5 },
  medium: normal,
  hard: { damage: 1.1, frequency: 1.25, health: 1.5, promotion: 1.5 },
}
test('tier bounds, kit isolation and seeded mix', () => {
  const stages = [
    tier,
    { ...tier, at: 10, boss: { ...kit, health: 2, equipment: ['launcher'] } },
  ]
  const spawn = opponentCurve(stages, levels)
  stages[1].boss.equipment[0] = 'wrong'
  expect(spawn(9, 'medium', 'boss').equipment).toEqual(['shield'])
  expect(spawn(10, 'hard', 'boss')).toMatchObject({
    rank: 'boss',
    at: 10,
    health: 3,
    equipment: ['launcher'],
    skills: ['rush'],
    damage: 1.1,
    frequency: 1.25,
  })
  expect(
    [0, 0.199, 0.2, 0.499, 0.5, 0.999].map((r) => spawn(3, 'medium', r).rank),
  ).toEqual(['elite', 'elite', 'veteran', 'veteran', 'regular', 'regular'])
  expect(spawn(10, 'easy', 0.25).rank).toBe('regular')
  expect(spawn(10, 'hard', 0.25).rank).toBe('elite')
})
test('invalid tier schedules, probabilities, levels and rolls fail closed', () => {
  for (const rows of [
    [],
    [tier, tier],
    [{ ...tier, at: 1 }],
    [{ ...tier, eliteShare: 0.4 }],
    [{ ...tier, elite: { ...kit, skills: ['a', 'a'] } }],
    [{ ...tier, veteran: { ...kit, health: 0 } }],
  ])
    expect(() => opponentCurve(rows, levels)).toThrow()
  expect(() =>
    opponentCurve([tier], { ...levels, hard: { ...normal, frequency: -1 } }),
  ).toThrow()
  for (const n of [-1, NaN, 1, Infinity])
    expect(() => opponentCurve([tier], levels)(2, 'medium', n)).toThrow()
})
test('difficulty targets count losses, report uncertainty and require matched samples', () => {
  const rows = Array.from({ length: 100 }, (_, i) => ({
    id: String(i),
    easy: i < 80,
    medium: i < 60,
    hard: i < 20,
  }))
  const r = assessDifficulty(rows)
  expect(r.metricGate).toBe(true)
  expect(r.rows[1].interval95[0]).toBeLessThan(0.6)
  expect(r.rows[1].interval95[1]).toBeGreaterThan(0.6)
  expect(assessDifficulty(rows.slice(0, 99)).metricGate).toBe(false)
  expect(
    assessDifficulty(rows.map((t) => ({ ...t, medium: true }))).metricGate,
  ).toBe(false)
  expect(() => assessDifficulty([...rows, rows[1]])).toThrow()
  expect(() =>
    assessDifficulty([{ ...rows[0], hard: undefined as unknown as boolean }]),
  ).toThrow()
  expect(() => assessDifficulty(rows, -1)).toThrow()
})
