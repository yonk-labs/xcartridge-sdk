import { describe, expect, it } from 'vitest'
import { bulldoze, canPlace, footprintCells, newGrid, place, setRoad, type BuildingDef } from './placement.js'

const HOUSE: BuildingDef = { kind: 'house', w: 2, h: 2, cost: 100, zone: 'R' }
const SHACK: BuildingDef = { kind: 'shack', w: 1, h: 1, cost: 99, zone: 'R' }
const SHOP: BuildingDef = { kind: 'shop', w: 2, h: 1, cost: 80, zone: 'C', touchRoad: true }

const defOf = (kind: string): BuildingDef | undefined =>
  ({ house: HOUSE, shack: SHACK, shop: SHOP } as Record<string, BuildingDef>)[kind]

describe('canPlace / place', () => {
  it('a footprint partially overlapping a road is rejected WHOLE, never clipped', () => {
    // Roads block footprints. A 2×2 house whose anchor row is clear but whose south row clips one road
    // tile is refused outright: no partial placement and no partial charge.
    let g = newGrid(6, 6)
    g = setRoad(g, { x: 1, y: 3 }, true) // clips only the SE cell of a house at (0,2)
    const check = canPlace(g, HOUSE, { x: 0, y: 2 })
    expect(check).toEqual({ ok: false, reason: 'occupied', cell: { x: 1, y: 3 } })
    const res = place(g, HOUSE, { x: 0, y: 2 })
    expect(res.error).toBe('occupied')
    expect(res.grid).toBe(g) // unchanged, by identity
    expect(g.buildings).toEqual([])
    expect(g.occupant.every((o) => o === -1)).toBe(true)
  })

  it('whole-footprint validity: out-of-bounds and terrain reject the whole placement too', () => {
    const g = newGrid(4, 4)
    expect(canPlace(g, HOUSE, { x: 3, y: 0 })).toMatchObject({ ok: false, reason: 'out-of-bounds' })
    const water = newGrid(4, 4, [0, 0, 0, 0, 0, 0, 0, 0, 0, 9, 0, 0, 0, 0, 0, 0])
    expect(canPlace(water, HOUSE, { x: 1, y: 1 }, (t) => t !== 9)).toMatchObject({ ok: false, reason: 'terrain' })
    // buildability is injected — this package never hardcodes "water":
    expect(canPlace(water, HOUSE, { x: 1, y: 1 }, () => true).ok).toBe(true)
  })

  it('touchRoad demands 4-adjacency — a diagonal road does not count', () => {
    let g = newGrid(6, 6)
    g = setRoad(g, { x: 2, y: 2 }, true) // diagonal to a shop anchored at (0,1)..(1,1)
    expect(canPlace(g, SHOP, { x: 0, y: 1 })).toMatchObject({ ok: false, reason: 'no-road-access' })
    g = setRoad(g, { x: 0, y: 0 }, true) // directly above the anchor — now it touches
    expect(canPlace(g, SHOP, { x: 0, y: 1 }).ok).toBe(true)
  })

  it('a legal placement stamps every footprint cell with the building id and is pure', () => {
    const g = newGrid(6, 6)
    const res = place(g, HOUSE, { x: 1, y: 1 })
    expect(res.error).toBeUndefined()
    const b = res.building!
    expect(b.id).toBe(1)
    expect(b.level).toBe(1)
    for (const c of footprintCells(HOUSE, { x: 1, y: 1 })) expect(res.grid.occupant[c.y * 6 + c.x]).toBe(1)
    expect(g.occupant.every((o) => o === -1)).toBe(true) // input grid untouched
    expect(res.grid.nextId).toBe(2)
  })
})

describe('bulldoze', () => {
  it('bulldozing from ANY tile of the footprint removes the WHOLE building and refunds per policy', () => {
    // Satellite cells point at the anchor's id, so bulldozing a corner cell clears the whole lot.
    let g = newGrid(6, 6)
    g = place(g, HOUSE, { x: 1, y: 1 }).grid!
    const fromSatellite = bulldoze(g, { x: 2, y: 2 }, defOf, 50)
    expect(fromSatellite.removed?.id).toBe(1)
    expect(fromSatellite.grid.occupant.every((o) => o === -1)).toBe(true)
    expect(fromSatellite.grid.buildings).toEqual([])
    expect(fromSatellite.refund).toBe(50) // floor(100 × 50 / 100)

    // The refund policy is the caller's: partial, full, and none are one parameter.
    let h = newGrid(6, 6)
    h = place(h, HOUSE, { x: 1, y: 1 }).grid!
    expect(bulldoze(h, { x: 1, y: 1 }, defOf, 100).refund).toBe(100)
    expect(bulldoze(h, { x: 1, y: 1 }, defOf, 0).refund).toBe(0)
    // Floor, not round — a 99-cost shack at 50% refunds 49:
    let k = newGrid(6, 6)
    k = place(k, SHACK, { x: 1, y: 1 }).grid!
    expect(bulldoze(k, { x: 1, y: 1 }, defOf, 50).refund).toBe(49)
  })

  it('bulldozing an empty tile is a no-op with refund 0', () => {
    const g = newGrid(4, 4)
    const res = bulldoze(g, { x: 2, y: 2 }, defOf, 100)
    expect(res.removed).toBeUndefined()
    expect(res.grid).toBe(g)
    expect(res.refund).toBe(0)
  })
})
