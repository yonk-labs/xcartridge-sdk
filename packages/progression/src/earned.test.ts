import { describe, expect, it } from 'vitest'
import { availablePerks, grantXp, levelOf, perkModifiers, takePerk, type PerkDef } from './earned.js'

const THRESHOLDS = [100, 250, 500] // xp to REACH level 1, 2, 3 (level 0 = start)

describe('levelOf', () => {
  it('is 0 below the first threshold', () => expect(levelOf(99, THRESHOLDS)).toBe(0))
  it('reaches a level exactly at its threshold', () => expect(levelOf(100, THRESHOLDS)).toBe(1))
  it('caps at the top level', () => expect(levelOf(9999, THRESHOLDS)).toBe(3))
  it('throws on a non-increasing curve (config error)', () => expect(() => levelOf(0, [100, 100])).toThrow())
})

describe('grantXp', () => {
  it('accumulates xp and reports leveledUp on crossing', () => {
    const r1 = grantXp({ xp: 0, level: 0 }, 60, THRESHOLDS)
    expect(r1).toEqual({ state: { xp: 60, level: 0 }, leveledUp: false })
    const r2 = grantXp(r1.state, 60, THRESHOLDS)
    expect(r2).toEqual({ state: { xp: 120, level: 1 }, leveledUp: true })
  })
  it('can cross multiple levels in one grant', () => {
    expect(grantXp({ xp: 0, level: 0 }, 500, THRESHOLDS).state.level).toBe(3)
  })
})

const PERKS: PerkDef[] = [
  { id: 'brawler', mods: [{ stat: 'power', op: 'add', value: 2 }] },
  { id: 'veteran', minLevel: 2, mods: [{ stat: 'guts', op: 'add', value: 1 }] },
  { id: 'legend', requires: ['veteran'], mods: [{ stat: 'draw', op: 'mul', value: 1.2 }] },
]

describe('perks', () => {
  it('availablePerks filters by minLevel, prereqs, and already-taken', () => {
    expect(availablePerks(PERKS, [], 0).map(p => p.id)).toEqual(['brawler'])
    expect(availablePerks(PERKS, [], 2).map(p => p.id)).toEqual(['brawler', 'veteran'])
    expect(availablePerks(PERKS, ['veteran'], 2).map(p => p.id)).toEqual(['brawler', 'legend'])
  })
  it('takePerk returns the new taken list, or null when not available (normal-play failure)', () => {
    expect(takePerk(PERKS, [], 'brawler', 0)).toEqual(['brawler'])
    expect(takePerk(PERKS, [], 'legend', 5)).toBeNull() // prereq missing
    expect(takePerk(PERKS, ['brawler'], 'brawler', 5)).toBeNull() // already taken
  })
  it('perkModifiers is ModifierSource-shaped, in taken order', () => {
    expect(perkModifiers(PERKS, ['veteran', 'brawler'])).toEqual([
      { source: 'veteran', mods: [{ stat: 'guts', op: 'add', value: 1 }] },
      { source: 'brawler', mods: [{ stat: 'power', op: 'add', value: 2 }] },
    ])
  })
  it('takePerk throws on an unknown perk id (config error)', () => {
    expect(() => takePerk(PERKS, [], 'nope', 0)).toThrow()
  })
})
