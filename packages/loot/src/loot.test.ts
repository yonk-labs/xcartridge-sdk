// Every test names what it covers. (a) is the construction rule of this package: loot rolls on its
// own stream, never the sim's, so the sim sequence stays byte-identical.

import { describe, it, expect } from 'vitest'
import {
  type Affix,
  type LootConfig,
  assertValidLootConfig,
  makeLootRoller,
  orderRarities,
  parseLootConfig,
} from './loot.js'

// The same mulberry32 as packages/common makeRng, inlined — the test sim's
// stream, standing in for a game's sim rng.
const makeSimRng = (seed: number): (() => number) => {
  let a = seed >>> 0
  return () => {
    a = (a + 0x6d2b79f5) | 0
    let t = Math.imul(a ^ (a >>> 15), 1 | a)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

const BASES: LootConfig['bases'] = [
  { id: 'sword', slot: 'weapon' },
  { id: 'plate', slot: 'armor' },
]

const RARITIES: LootConfig['rarities'] = [
  { id: 'common', weight: 60, order: 0, affixCount: { min: 0, max: 0 } },
  { id: 'magic', weight: 30, order: 1, affixCount: { min: 1, max: 2 } },
  { id: 'rare', weight: 10, order: 2, affixCount: { min: 3, max: 4 } },
]

const AFFIXES: Affix[] = [
  {
    id: 'sharp', kind: 'prefix', slots: ['weapon'],
    statModifiers: { attackPower: 1 }, valueRange: { min: 3, max: 9 }, weight: 10,
  },
  {
    id: 'sturdy', kind: 'prefix', slots: ['armor'],
    statModifiers: { armor: 1 }, valueRange: { min: 5, max: 15 }, weight: 10,
  },
  {
    id: 'of-the-bear', kind: 'suffix',
    statModifiers: { stamina: 1 }, valueRange: { min: 2, max: 6 }, weight: 10,
  },
  {
    id: 'of-the-fox', kind: 'suffix',
    statModifiers: { dexterity: 1, critChance: 0.5 }, valueRange: { min: 1, max: 4 }, weight: 5,
  },
]

const CONFIG: LootConfig = {
  bases: BASES,
  rarities: RARITIES,
  affixes: AFFIXES,
  tables: [
    {
      id: 'monster-tier-1',
      source: { kind: 'monster', id: 'tier-1' },
      dropChance: 0.5,
      entries: [
        { itemId: 'sword', weight: 70 },
        { itemId: 'plate', weight: 30, quantity: { min: 1, max: 2 } },
      ],
    },
    { id: 'always', entries: [{ itemId: 'sword', weight: 1 }] },
  ],
}

describe('loot', () => {
  it('(a) the sim rng sequence is byte-identical whether or not loot rolls happened', () => {
    // Loot rolls on its own mulberry32 stream, so drops can never shift the sim's replay.
    const runSim = (withLoot: boolean): number[] => {
      const simRng = makeSimRng(12345)
      const roller = makeLootRoller(CONFIG, { seed: 678 })
      const seq: number[] = []
      for (let tick = 0; tick < 100; tick++) {
        seq.push(simRng()) // the sim's draw
        if (withLoot && tick % 3 === 0) roller.rollDrop('monster-tier-1')
        if (withLoot && tick % 7 === 0) roller.rollItem('sword')
      }
      return seq
    }
    expect(runSim(true)).toEqual(runSim(false))
  })

  it('(b) rarity distribution over N rolls matches configured weights within tolerance', () => {
    const roller = makeLootRoller(CONFIG, { seed: 42 })
    const n = 20000
    const counts = new Map<string, number>()
    for (let i = 0; i < n; i++) {
      const item = roller.rollItem('sword')
      counts.set(item.rarity, (counts.get(item.rarity) ?? 0) + 1)
    }
    const totalWeight = RARITIES.reduce((s, r) => s + r.weight, 0)
    for (const tier of RARITIES) {
      const expected = tier.weight / totalWeight
      const observed = (counts.get(tier.id) ?? 0) / n
      // |observed - expected| < max(0.02, 4 standard errors of the proportion)
      const se = Math.sqrt((expected * (1 - expected)) / n)
      expect(Math.abs(observed - expected)).toBeLessThan(Math.max(0.02, 4 * se))
    }
  })

  it('(c) affix count is gated by rarity', () => {
    const roller = makeLootRoller(CONFIG, { seed: 7 })
    for (let i = 0; i < 200; i++) {
      expect(roller.rollItem('sword', 'common').affixes).toHaveLength(0)
      const magic = roller.rollItem('sword', 'magic').affixes.length
      expect(magic).toBeGreaterThanOrEqual(1)
      expect(magic).toBeLessThanOrEqual(2)
      const rare = roller.rollItem('sword', 'rare').affixes.length
      // sword's eligible pool is 1 weapon prefix + 2 unrestricted suffixes = 3,
      // so rare's 3-4 request saturates it at exactly 3 every time (the
      // other-kind fallback means a kind coin-flip can never starve a slot).
      expect(rare).toBe(3)
    }
  })

  it('(d) affix slot restrictions are respected', () => {
    const roller = makeLootRoller(CONFIG, { seed: 99 })
    for (let i = 0; i < 200; i++) {
      for (const a of roller.rollItem('sword', 'rare').affixes) {
        const def = AFFIXES.find((d) => d.id === a.affixId)!
        expect(def.slots === undefined || def.slots.includes('weapon')).toBe(true)
        expect(a.affixId).not.toBe('sturdy') // armor-only prefix
      }
      for (const a of roller.rollItem('plate', 'rare').affixes) {
        expect(a.affixId).not.toBe('sharp') // weapon-only prefix
      }
    }
  })

  it('(e) determinism: same seed → same drops', () => {
    const a = makeLootRoller(CONFIG, { seed: 2024 })
    const b = makeLootRoller(CONFIG, { seed: 2024 })
    for (let i = 0; i < 500; i++) {
      expect(a.rollDrop('monster-tier-1')).toEqual(b.rollDrop('monster-tier-1'))
    }
    // …and a different seed diverges.
    const c = makeLootRoller(CONFIG, { seed: 2025 })
    const seqA = Array.from({ length: 50 }, () => a.rollDrop('monster-tier-1'))
    const seqC = Array.from({ length: 50 }, () => c.rollDrop('monster-tier-1'))
    expect(seqA).not.toEqual(seqC)
  })

  it('(e2) stream state is plain serializable and restorable', () => {
    const a = makeLootRoller(CONFIG, { seed: 5 })
    a.rollDrop('always')
    const saved = a.state()
    expect(typeof saved).toBe('number')
    const resumed = makeLootRoller(CONFIG, { state: saved! })
    for (let i = 0; i < 100; i++) {
      expect(a.rollDrop('always')).toEqual(resumed.rollDrop('always'))
    }
  })

  it('(f) rolled affix values are clamped into their valueRange', () => {
    const roller = makeLootRoller(CONFIG, { seed: 31415 })
    for (let i = 0; i < 1000; i++) {
      for (const a of roller.rollItem('sword', 'rare').affixes) {
        const def = AFFIXES.find((d) => d.id === a.affixId)!
        expect(a.value).toBeGreaterThanOrEqual(def.valueRange.min)
        expect(a.value).toBeLessThanOrEqual(def.valueRange.max)
      }
    }
  })

  it('(f2) degenerate valueRange (min == max) pins the value exactly', () => {
    const config: LootConfig = {
      ...CONFIG,
      rarities: [{ id: 'fixed', weight: 1, order: 0, affixCount: { min: 1, max: 1 } }],
      affixes: [
        {
          id: 'pinned', kind: 'prefix',
          statModifiers: { attackPower: 2 }, valueRange: { min: 4, max: 4 }, weight: 1,
        },
      ],
    }
    const roller = makeLootRoller(config, { seed: 1 })
    const item = roller.rollItem('sword', 'fixed')
    expect(item.affixes[0]!.value).toBe(4)
    expect(item.affixes[0]!.stats['attackPower']).toBe(8)
  })

  it('dropChance gates the whole drop', () => {
    const roller = makeLootRoller(CONFIG, { seed: 8 })
    let drops = 0
    const n = 4000
    for (let i = 0; i < n; i++) if (roller.rollDrop('monster-tier-1').items.length > 0) drops++
    expect(drops / n).toBeGreaterThan(0.42)
    expect(drops / n).toBeLessThan(0.58)
    const always = makeLootRoller(CONFIG, { seed: 8 })
    for (let i = 0; i < 50; i++) {
      expect(always.rollDrop('always').items).toHaveLength(1)
    }
  })

  it('quantity rolls respect the entry range', () => {
    const roller = makeLootRoller(CONFIG, { seed: 11 })
    const seen = new Set<number>()
    for (let i = 0; i < 500; i++) {
      for (const item of roller.rollDrop('monster-tier-1').items) {
        if (item.itemId === 'plate') {
          expect(item.quantity).toBeGreaterThanOrEqual(1)
          expect(item.quantity).toBeLessThanOrEqual(2)
          seen.add(item.quantity)
        } else {
          expect(item.quantity).toBe(1)
        }
      }
    }
    expect(seen).toEqual(new Set([1, 2]))
  })

  it('orderRarities sorts most-common-first', () => {
    expect(orderRarities(CONFIG.rarities).map((r) => r.id)).toEqual(['common', 'magic', 'rare'])
  })

  it('parseLootConfig round-trips JSON and rejects bad shapes', () => {
    const parsed = parseLootConfig(JSON.parse(JSON.stringify(CONFIG)))
    expect(parsed).toEqual(CONFIG)
    expect(() => parseLootConfig({ tables: [] })).toThrow(/bases must be an array/)
  })

  it('validation rejects unknown itemIds, bad weights, and empty tables', () => {
    expect(() =>
      assertValidLootConfig({
        ...CONFIG,
        tables: [{ id: 'bad', entries: [{ itemId: 'ghost', weight: 1 }] }],
      }),
    ).toThrow(/unknown itemId ghost/)
    expect(() =>
      assertValidLootConfig({ ...CONFIG, rarities: [{ ...RARITIES[0]!, weight: 0 }] }),
    ).toThrow(/no positive-weight tier/)
    expect(() =>
      assertValidLootConfig({ ...CONFIG, tables: [{ id: 'empty', entries: [{ itemId: 'sword', weight: 0 }] }] }),
    ).toThrow(/no positive-weight entries/)
  })

  it('there is no API that takes an unnamed rng — the source union names it lootRng', () => {
    // Compile-time shape pin, exercised at runtime: passing a custom stream
    // requires the caller to say `lootRng` out loud.
    const draws: number[] = []
    const lootRng = () => {
      const v = 0.99 // constant stream: always the last weighted row
      draws.push(v)
      return v
    }
    const roller = makeLootRoller(CONFIG, { lootRng })
    const item = roller.rollItem('sword', 'rare')
    expect(draws.length).toBeGreaterThan(0)
    expect(item.affixes.length).toBeGreaterThan(0)
    expect(roller.state()).toBeNull() // external stream: no snapshot to offer
  })
})
