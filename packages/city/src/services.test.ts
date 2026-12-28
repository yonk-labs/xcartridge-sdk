import { describe, expect, it } from 'vitest'
import { buildingLoad, effectiveCoveragePct, serviceCoverage } from './services.js'
import { newGrid, place, type BuildingDef } from './placement.js'

const FIRE: BuildingDef = { kind: 'fire', w: 1, h: 1, cost: 120, service: { radius: 4, capacity: 3 } }
const HOUSE: BuildingDef = { kind: 'house', w: 2, h: 1, cost: 100, zone: 'R' }

const defOf = (kind: string): BuildingDef | undefined =>
  ({ fire: FIRE, house: HOUSE } as Record<string, BuildingDef>)[kind]

/** 6×6 grid: fire station at (0,0), house1 at (2,0), house2 at (0,1).
 *  house2 is 4-adjacent to the station (distance 1); house1 is at distance 2. */
const scene = () => {
  let g = newGrid(6, 6)
  g = place(g, FIRE, { x: 0, y: 0 }).grid!
  g = place(g, HOUSE, { x: 2, y: 0 }).grid!
  g = place(g, HOUSE, { x: 0, y: 1 }).grid!
  return g
}

describe('buildingLoad', () => {
  it('load = footprint area, minimum 1; undeveloped (level 0) buildings demand nothing', () => {
    expect(buildingLoad({ w: 2, h: 2, level: 1 })).toBe(4)
    expect(buildingLoad({ w: 1, h: 1, level: 3 })).toBe(1)
    expect(buildingLoad({ w: 3, h: 2, level: 0 })).toBe(0)
  })
})

describe('serviceCoverage', () => {
  it('adjacent but overloaded does NOT serve', () => {
    // Close but overloaded means NOT served. Capacity is 3; the station itself (load 1) and house1
    // (load 2, first built, first served) use it all, so house2, the CLOSEST building at distance 1,
    // goes unserved.
    const g = scene()
    const r = serviceCoverage(g, defOf, 'fire')
    expect(r.loadByStation[1]).toBe(3)
    expect(r.unservedLoad).toBe(2)
    // house2's cells (0,1),(1,1) are dark:
    expect(r.served[1 * 6 + 0]).toBe(false)
    expect(r.served[1 * 6 + 1]).toBe(false)
    // …while house1's cells (2,0),(3,0) and the station's own cell are lit:
    expect(r.served[0 * 6 + 2]).toBe(true)
    expect(r.served[0 * 6 + 3]).toBe(true)
    expect(r.served[0]).toBe(true)
  })

  it('building a second station rescues the overloaded edge — capacity, not radius, was the problem', () => {
    let g = scene()
    g = place(g, FIRE, { x: 0, y: 4 }).grid! // second station, also capacity 3
    const r = serviceCoverage(g, defOf, 'fire')
    expect(r.unservedLoad).toBe(0)
    // house2 (0,1) is equidistant (4) to both stations; the tie goes to the
    // lower station id, which is full — so the new station carries it:
    expect(r.loadByStation[4]).toBeGreaterThanOrEqual(2)
    expect(r.served[1 * 6 + 0]).toBe(true)
  })

  it('out of radius = out of luck, no matter how much capacity is spare', () => {
    let g = newGrid(10, 10)
    g = place(g, { ...FIRE, service: { radius: 2, capacity: 100 } }, { x: 0, y: 0 }).grid!
    g = place(g, HOUSE, { x: 6, y: 6 }).grid! // manhattan 12 ≫ 2
    const r = serviceCoverage(g, defOf, 'fire')
    expect(r.unservedLoad).toBe(2)
    expect(r.served[6 * 10 + 6]).toBe(false)
  })
})

describe('effectiveCoveragePct', () => {
  it('served load over total load; an empty city reads 100 — nothing to fail', () => {
    expect(effectiveCoveragePct(newGrid(4, 4), serviceCoverage(newGrid(4, 4), defOf, 'fire'))).toBe(100)
    const g = scene() // total load 5, unserved 2 → 60%
    expect(effectiveCoveragePct(g, serviceCoverage(g, defOf, 'fire'))).toBe(60)
  })
})
