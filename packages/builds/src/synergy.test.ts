import { describe, expect, it } from 'vitest'
import { acquire, emptyBuild } from './build.js'
import { activeBonuses, bonusModifiers, tagCounts, validateBonuses } from './synergy.js'
import type { BuildSource, SetBonus } from './types.js'

const defs: BuildSource[] = [
  { id: 'ember', kind: 'relic', tags: ['fire'], mods: [{ stat: 'atk', op: 'add', value: 2 }] },
  { id: 'scorch', kind: 'card', tags: ['fire', 'attack'], mods: [] },
  { id: 'blaze', kind: 'card', tags: ['fire'], mods: [] },
  { id: 'ring', kind: 'relic', tags: ['ice'], mods: [] },
]

const bonuses: SetBonus[] = [
  { id: 'inferno', tag: 'fire', atLeast: 3, mods: [{ stat: 'atk', op: 'mul', value: 1.5 }] },
  { id: 'frostbite', tag: 'ice', atLeast: 2, mods: [{ stat: 'def', op: 'add', value: 3 }] },
]

const build = (...ids: string[]) => ids.reduce((s, id) => acquire(s, id, defs), emptyBuild())

describe('tagCounts', () => {
  it('is empty for an empty build', () => {
    expect(tagCounts(defs, emptyBuild())).toEqual({})
  })

  it('counts a tag once per acquisition, including duplicates', () => {
    expect(tagCounts(defs, build('ember', 'ember'))).toEqual({ fire: 2 })
  })

  it('counts every tag a source carries', () => {
    expect(tagCounts(defs, build('scorch'))).toEqual({ fire: 1, attack: 1 })
  })

  it('CROSSOVER: a card and a relic advance the same tag', () => {
    expect(tagCounts(defs, build('ember', 'scorch')).fire).toBe(2)
  })

  it('throws on an unknown acquired id', () => {
    const bogus = { acquired: ['ghost'], stacks: { ghost: 1 } }
    expect(() => tagCounts(defs, bogus)).toThrow('builds: unknown source "ghost"')
  })
})

describe('activeBonuses', () => {
  it('returns nothing below the threshold', () => {
    expect(activeBonuses(defs, build('ember', 'scorch'), bonuses)).toEqual([])
  })

  it('CROSSOVER: fires once cards and relics together reach the threshold', () => {
    expect(activeBonuses(defs, build('ember', 'scorch', 'blaze'), bonuses).map(b => b.id)).toEqual([
      'inferno',
    ])
  })

  it('returns bonuses in declaration order', () => {
    const s = build('ember', 'scorch', 'blaze', 'ring', 'ring')
    expect(activeBonuses(defs, s, bonuses).map(b => b.id)).toEqual(['inferno', 'frostbite'])
  })

  it('emits active bonuses as modifier sources', () => {
    const s = build('ember', 'scorch', 'blaze')
    expect(bonusModifiers(defs, s, bonuses)).toEqual([
      { source: 'inferno', mods: [{ stat: 'atk', op: 'mul', value: 1.5 }] },
    ])
  })
})

describe('validateBonuses', () => {
  it('accepts bonuses whose tags exist in the pool', () => {
    expect(validateBonuses(defs, bonuses)).toEqual({ valid: true, errors: [] })
  })

  it('flags a bonus on a tag no source carries (a typo is a silently dead bonus)', () => {
    const typo: SetBonus[] = [{ id: 'flame', tag: 'fyre', atLeast: 2, mods: [] }]
    expect(validateBonuses(defs, typo)).toEqual({
      valid: false,
      errors: ['builds: bonus "flame" requires tag "fyre", which no source carries'],
    })
  })

  it('flags a non-positive threshold', () => {
    const zero: SetBonus[] = [{ id: 'free', tag: 'fire', atLeast: 0, mods: [] }]
    expect(validateBonuses(defs, zero)).toEqual({
      valid: false,
      errors: ['builds: bonus "free" has atLeast 0, must be >= 1'],
    })
  })
})
