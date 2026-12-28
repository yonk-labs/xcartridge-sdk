import { describe, expect, it } from 'vitest'
import { makeRng } from '../../common/src/rng.js'
import { acquire, emptyBuild } from './build.js'
import { offerChoices } from './offer.js'
import type { BuildSource } from './types.js'

const pool: BuildSource[] = [
  { id: 'ember', kind: 'relic', tags: ['fire'], mods: [] },
  { id: 'scorch', kind: 'card', tags: ['fire'], mods: [] },
  { id: 'blaze', kind: 'card', tags: ['fire'], mods: [] },
  { id: 'ring', kind: 'relic', tags: ['ice'], mods: [], maxStacks: 1 },
  { id: 'frost', kind: 'card', tags: ['ice'], mods: [] },
]

describe('offerChoices', () => {
  it('offers `count` distinct sources', () => {
    const got = offerChoices(pool, emptyBuild(), 3, makeRng(1))
    expect(got).toHaveLength(3)
    expect(new Set(got.map(s => s.id)).size).toBe(3)
  })

  it('is deterministic for a given seed', () => {
    const a = offerChoices(pool, emptyBuild(), 3, makeRng(7)).map(s => s.id)
    const b = offerChoices(pool, emptyBuild(), 3, makeRng(7)).map(s => s.id)
    expect(a).toEqual(b)
  })

  it('differs across seeds', () => {
    const seen = new Set<string>()
    for (let seed = 0; seed < 20; seed++)
      seen.add(offerChoices(pool, emptyBuild(), 2, makeRng(seed)).map(s => s.id).join(','))
    expect(seen.size).toBeGreaterThan(1)
  })

  it('excludes sources already at maxStacks', () => {
    const s = acquire(emptyBuild(), 'ring', pool)
    for (let seed = 0; seed < 20; seed++)
      expect(offerChoices(pool, s, 4, makeRng(seed)).map(x => x.id)).not.toContain('ring')
  })

  it('returns fewer than `count` when the eligible pool is smaller', () => {
    expect(offerChoices(pool.slice(0, 2), emptyBuild(), 5, makeRng(1))).toHaveLength(2)
  })

  it('returns empty for an empty pool', () => {
    expect(offerChoices([], emptyBuild(), 3, makeRng(1))).toEqual([])
  })

  it('excludes a source whose total weight is zero', () => {
    const opts = { bias: (s: BuildSource) => (s.id === 'ember' ? 0 : 1) }
    for (let seed = 0; seed < 20; seed++)
      expect(offerChoices(pool, emptyBuild(), 4, makeRng(seed), opts).map(s => s.id)).not.toContain(
        'ember',
      )
  })

  it('build-TOWARD: bias on held tags skews offers to the current build', () => {
    const s = acquire(emptyBuild(), 'ember', pool) // one fire source held
    const opts = {
      bias: (src: BuildSource, tags: Record<string, number>) =>
        src.tags.some(t => (tags[t] ?? 0) > 0) ? 50 : 1,
    }
    let fire = 0
    for (let seed = 0; seed < 40; seed++)
      if (offerChoices(pool, s, 1, makeRng(seed), opts)[0]!.tags.includes('fire')) fire++
    expect(fire).toBeGreaterThan(30)
  })

  it('build-AWAY: inverse bias skews offers off the current build', () => {
    const s = acquire(emptyBuild(), 'ember', pool)
    const opts = {
      bias: (src: BuildSource, tags: Record<string, number>) =>
        src.tags.some(t => (tags[t] ?? 0) > 0) ? 1 : 50,
    }
    let ice = 0
    for (let seed = 0; seed < 40; seed++)
      if (offerChoices(pool, s, 1, makeRng(seed), opts)[0]!.tags.includes('ice')) ice++
    expect(ice).toBeGreaterThan(30)
  })

  it('applies the base weight hook independently of bias', () => {
    const opts = { weight: (s: BuildSource) => (s.id === 'frost' ? 100 : 1) }
    let frost = 0
    for (let seed = 0; seed < 40; seed++)
      if (offerChoices(pool, emptyBuild(), 1, makeRng(seed), opts)[0]!.id === 'frost') frost++
    expect(frost).toBeGreaterThan(30)
  })

  it('excludes a candidate when weight and bias are both negative (factors clamp independently)', () => {
    const opts = {
      weight: (s: BuildSource) => (s.id === 'ember' ? -5 : 1),
      bias: (s: BuildSource) => (s.id === 'ember' ? -5 : 1),
    }
    for (let seed = 0; seed < 20; seed++)
      expect(offerChoices(pool, emptyBuild(), 4, makeRng(seed), opts).map(s => s.id)).not.toContain(
        'ember',
      )
  })

  it('throws when the pool is missing a def for an acquired source', () => {
    const s = { acquired: ['ghost'], stacks: { ghost: 1 } }
    expect(() => offerChoices(pool, s, 2, makeRng(1))).toThrow('builds: unknown source "ghost"')
  })
})
