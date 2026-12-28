import { describe, expect, it } from 'vitest'
import { solvePower } from './networks.js'
import { newGrid, place, setRoad, type BuildingDef } from './placement.js'

const PLANT: BuildingDef = { kind: 'plant', w: 1, h: 1, cost: 500, powerOutput: 10 }
const PLANT4: BuildingDef = { kind: 'plant4', w: 1, h: 1, cost: 500, powerOutput: 4 }
const HOME: BuildingDef = { kind: 'home', w: 1, h: 1, cost: 100, powerDemandPerLevel: 4 }
const COTTAGE: BuildingDef = { kind: 'cottage', w: 1, h: 1, cost: 60, powerDemandPerLevel: 3 }

const defOf = (kind: string): BuildingDef | undefined =>
  ({ plant: PLANT, plant4: PLANT4, home: HOME, cottage: COTTAGE } as Record<string, BuildingDef>)[kind]

describe('solvePower', () => {
  it('a disconnected component gets NO power, no matter how the city-wide ledger looks', () => {
    // Two road islands: [(0,1)(1,1)(2,1)] and [(4,1)(5,1)] — (3,1) is the gap.
    // The plant feeds island A; the house on island B is dark even though
    // city-wide supply (10) comfortably covers city-wide demand (8).
    let g = newGrid(6, 3)
    for (const x of [0, 1, 2, 4, 5]) g = setRoad(g, { x, y: 1 }, true)
    g = place(g, PLANT, { x: 1, y: 0 }).grid! // feeds island A
    g = place(g, HOME, { x: 0, y: 0 }).grid! // on island A, adjacent to road (0,1)
    g = place(g, HOME, { x: 5, y: 0 }).grid! // on island B, adjacent to road (5,1)

    const r = solvePower(g, defOf)
    const compA = r.compOf[1 * 6 + 0]
    const compB = r.compOf[1 * 6 + 5]
    expect(compA).not.toBe(compB)
    expect(r.supplyByComp[compB]).toBe(0) // the plant is nowhere near island B
    expect(r.factorByComp[compB]).toBe(0)

    const powered = r.powerAt[0 * 6 + 0] // island A house
    const dark = r.powerAt[0 * 6 + 5] // island B house
    expect(powered).toBe(1)
    expect(dark).toBe(0) // city-wide supply 10 ≥ demand 8 changes nothing here
  })

  it('an undersupplied component browns out proportionally instead of hard-failing', () => {
    // One island: plant4 (supply 4) + two cottages (demand 3 + 3 = 6) → 4/6.
    let g = newGrid(5, 3)
    for (const x of [0, 1, 2, 3]) g = setRoad(g, { x, y: 1 }, true)
    g = place(g, PLANT4, { x: 0, y: 0 }).grid!
    g = place(g, COTTAGE, { x: 2, y: 0 }).grid!
    g = place(g, COTTAGE, { x: 2, y: 2 }).grid!

    const r = solvePower(g, defOf)
    expect(r.supplyByComp[0]).toBe(4)
    expect(r.demandByComp[0]).toBe(6)
    expect(r.factorByComp[0]).toBeCloseTo(4 / 6, 12)
    expect(r.powerAt[0 * 5 + 2]).toBeCloseTo(4 / 6, 12) // partial power, visible
    expect(r.powerAt[2 * 5 + 2]).toBeCloseTo(4 / 6, 12)
  })

  it('a building with no adjacent conductor is off-grid by definition', () => {
    let g = newGrid(6, 6)
    g = place(g, PLANT, { x: 0, y: 0 }).grid! // touches no road at all
    g = place(g, HOME, { x: 5, y: 5 }).grid!
    const r = solvePower(g, defOf)
    expect(r.compOf.every((c) => c === -1)).toBe(true) // no conductors anywhere
    expect(r.powerAt[0]).toBe(0)
    expect(r.powerAt[5 * 6 + 5]).toBe(0)
  })
})
