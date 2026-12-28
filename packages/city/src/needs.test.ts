import { describe, expect, it } from 'vitest'
import { cityHappiness, diminishing, pressure, satisfaction } from './needs.js'
import { newGrid, place, type BuildingDef } from './placement.js'

const ALL_MET = { power: 1, water: 1, services: 1, jobs: 1 }
const ALL_DARK = { power: 0, water: 0, services: 0, jobs: 0 }

describe('diminishing', () => {
  it('satisfaction is concave, so every partial shortage is visible', () => {
    // A flat utility would read 10% supply the same as 90%; sqrt() makes the first unit of supply
    // matter most.
    expect(diminishing(0)).toBe(0)
    expect(diminishing(0.25)).toBe(0.5) // a quarter of supply = HALF the satisfaction
    expect(diminishing(0.5)).toBeCloseTo(Math.SQRT1_2, 12)
    expect(diminishing(1)).toBe(1)
  })

  it('over-supply buys nothing — surplus capacity is insurance, not happiness', () => {
    expect(diminishing(2)).toBe(1)
    expect(diminishing(100)).toBe(1)
  })

  it('the gradient is front-loaded: 0→25% supply is worth more than 75→100%', () => {
    const firstQuarter = diminishing(0.25) - diminishing(0)
    const lastQuarter = diminishing(1) - diminishing(0.75)
    expect(firstQuarter).toBeGreaterThan(lastQuarter)
  })
})

describe('satisfaction', () => {
  it('all needs met reads exactly 100; all dark reads 0 — the weights sum to 100', () => {
    expect(satisfaction(ALL_MET)).toBe(100)
    expect(satisfaction(ALL_DARK)).toBe(0)
  })

  it('a quarter-powered city reads 85, not 100 and not 70 — partial truth, per need', () => {
    expect(satisfaction({ ...ALL_MET, power: 0.25 })).toBe(85) // 0.5×30 + 20 + 25 + 25
    expect(satisfaction({ ...ALL_MET, jobs: 0 })).toBe(75) // a dead job market costs its full weight
  })

  it('caller-tuned weights redistribute the pain', () => {
    const offGrid = { ...ALL_MET, power: 0, water: 0 }
    expect(satisfaction(offGrid)).toBe(50) // default: power 30 + water 20 gone
    expect(satisfaction(offGrid, { power: 0, water: 0, services: 50, jobs: 50 })).toBe(100) // utilities mean nothing here
  })
})

describe('cityHappiness', () => {
  const HOUSE: BuildingDef = { kind: 'house', w: 2, h: 2, cost: 100, housingPerLevel: 8 }
  const ESTATE: BuildingDef = { kind: 'estate', w: 1, h: 1, cost: 300, housingPerLevel: 12 }
  const defOf = (kind: string): BuildingDef | undefined =>
    ({ house: HOUSE, estate: ESTATE } as Record<string, BuildingDef>)[kind]

  it('no developed housing → the city reads its aggregate ratios directly', () => {
    const g = newGrid(4, 4)
    expect(cityHappiness(g, defOf, () => ALL_MET)).toBe(100)
    expect(cityHappiness(g, defOf, () => ALL_DARK)).toBe(0)
  })

  it('population-weighted: a big happy development outweighs one miserable plot', () => {
    let g = newGrid(6, 6)
    g = place(g, HOUSE, { x: 0, y: 0 }).grid! // weight 4 (level 1 × 2×2)
    g = place(g, ESTATE, { x: 3, y: 3 }).grid! // weight 1
    const happy = cityHappiness(g, defOf, (id) => (id === 1 ? ALL_MET : ALL_DARK))
    expect(happy).toBe(80) // (100×4 + 0×1) / 5
  })
})

describe('pressure', () => {
  it('thresholds: ≥60 attracts, ≤40 loses people, between holds', () => {
    expect(pressure(60)).toBe('growth')
    expect(pressure(95)).toBe('growth')
    expect(pressure(40)).toBe('exodus')
    expect(pressure(50)).toBe('hold')
    expect(pressure(59, { growth: 90, decline: 10 })).toBe('hold') // caller-tuned
  })
})
