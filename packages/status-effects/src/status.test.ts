import { describe, expect, it } from 'vitest'
import { applyStatus, modifiersOf, tickStatuses, type StatusDef } from './status.js'

const DEFS: StatusDef[] = [
  { id: 'strength', stack: 'add', decay: 'never', mods: [{ stat: 'atk', op: 'add', value: 1, perStack: true }] },
  { id: 'weak', stack: 'add', decay: 'turnEnd', mods: [{ stat: 'atk', op: 'mul', value: 0.75 }] },
  { id: 'shield', stack: 'refresh', decay: 'turnStart', mods: [{ stat: 'def', op: 'add', value: 5 }] },
  { id: 'burn', stack: { cap: 3 }, decay: 'turnEnd', mods: [{ stat: 'hpPerTurn', op: 'add', value: -2, perStack: true }] },
]

describe('applyStatus', () => {
  it('adds a new status with the given stacks', () => {
    expect(applyStatus([], DEFS, 'strength', 2)).toEqual([{ id: 'strength', stacks: 2 }])
  })
  it("'add' accumulates stacks", () => {
    const a = applyStatus([{ id: 'strength', stacks: 2 }], DEFS, 'strength', 3)
    expect(a).toEqual([{ id: 'strength', stacks: 5 }])
  })
  it("'refresh' keeps the larger of current and applied", () => {
    expect(applyStatus([{ id: 'shield', stacks: 4 }], DEFS, 'shield', 2)).toEqual([{ id: 'shield', stacks: 4 }])
    expect(applyStatus([{ id: 'shield', stacks: 1 }], DEFS, 'shield', 3)).toEqual([{ id: 'shield', stacks: 3 }])
  })
  it('cap clamps on stacking AND on first application', () => {
    expect(applyStatus([{ id: 'burn', stacks: 2 }], DEFS, 'burn', 5)).toEqual([{ id: 'burn', stacks: 3 }])
    expect(applyStatus([], DEFS, 'burn', 9)).toEqual([{ id: 'burn', stacks: 3 }])
  })
  it('throws on unknown status or non-positive stacks (config error)', () => {
    expect(() => applyStatus([], DEFS, 'nope', 1)).toThrow()
    expect(() => applyStatus([], DEFS, 'weak', 0)).toThrow()
  })
})

describe('tickStatuses', () => {
  const active = [
    { id: 'strength', stacks: 3 },
    { id: 'weak', stacks: 1 },
    { id: 'shield', stacks: 2 },
  ]
  it('decays only the statuses matching the phase, dropping at 0 stacks', () => {
    const afterEnd = tickStatuses(active, DEFS, 'turnEnd')
    expect(afterEnd).toEqual([
      { id: 'strength', stacks: 3 },
      { id: 'shield', stacks: 2 },
    ]) // weak 1→0 dropped
    const afterStart = tickStatuses(afterEnd, DEFS, 'turnStart')
    expect(afterStart).toEqual([
      { id: 'strength', stacks: 3 },
      { id: 'shield', stacks: 1 },
    ])
  })
  it("'never' statuses never decay", () => {
    expect(tickStatuses([{ id: 'strength', stacks: 1 }], DEFS, 'turnEnd')).toEqual([{ id: 'strength', stacks: 1 }])
  })
  it('does not mutate the input', () => {
    tickStatuses(active, DEFS, 'turnEnd')
    expect(active).toHaveLength(3)
  })
})

describe('modifiersOf', () => {
  it('scales perStack mods by stacks and passes flat mods through', () => {
    const sources = modifiersOf(
      [
        { id: 'strength', stacks: 3 },
        { id: 'weak', stacks: 2 },
      ],
      DEFS,
    )
    expect(sources).toEqual([
      { source: 'strength', mods: [{ stat: 'atk', op: 'add', value: 3 }] },
      { source: 'weak', mods: [{ stat: 'atk', op: 'mul', value: 0.75 }] },
    ])
  })
  it('output has no perStack field (clean ModifierSource shape)', () => {
    const [s] = modifiersOf([{ id: 'strength', stacks: 2 }], DEFS)
    expect('perStack' in s.mods[0]).toBe(false)
  })
})
