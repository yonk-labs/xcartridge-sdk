import { describe, expect, it } from 'vitest'
import { blockOccupied, pathTo, reachable, zocStops } from './pathfind.js'

// 1-D line world: cells are integers lo..hi, step cost 1.
const line = (lo: number, hi: number) => (c: number) => [c - 1, c + 1].filter(n => n >= lo && n <= hi)
const one = () => 1
const key = (c: number) => String(c)

describe('reachable with stops (zone of control)', () => {
  it('without opts, behavior is unchanged (backward compat)', () => {
    const r = reachable(0, 3, line(0, 6), one, key)
    expect([...r.keys()].sort()).toEqual(['0', '1', '2', '3'])
  })
  it('a stops cell is reachable but never expanded from', () => {
    const r = reachable(0, 6, line(0, 6), one, key, { stops: c => c === 2 })
    expect(r.has('2')).toBe(true)
    expect(r.get('2')?.cost).toBe(2)
    expect(r.has('3')).toBe(false)
  })
  it('a stopped cell is a valid pathTo destination', () => {
    const r = reachable(0, 6, line(0, 6), one, key, { stops: c => c === 2 })
    expect(pathTo(r, '2')).toEqual(['0', '1', '2'])
  })
  it('the start cell is exempt — you can leave a ZoC you begin in', () => {
    const r = reachable(0, 3, line(0, 6), one, key, { stops: c => c === 0 })
    expect(r.has('1')).toBe(true)
  })
  it('movement detours around a ZoC when a longer path exists', () => {
    // 2×4 grid, 4-way neighbors; ZoC at (0,1) forces the row-1 detour to (0,2).
    type Cell = { r: number; c: number }
    const k = (x: Cell) => `${x.r},${x.c}`
    const grid = (x: Cell): Cell[] =>
      [
        { r: x.r - 1, c: x.c },
        { r: x.r + 1, c: x.c },
        { r: x.r, c: x.c - 1 },
        { r: x.r, c: x.c + 1 },
      ].filter(n => n.r >= 0 && n.r <= 1 && n.c >= 0 && n.c <= 3)
    const r = reachable({ r: 0, c: 0 }, 10, grid, one, k, { stops: x => x.r === 0 && x.c === 1 })
    expect(r.get('0,2')?.cost).toBe(4) // (0,0)→(1,0)→(1,1)→(1,2)→(0,2), not the direct cost-2 route
    expect(pathTo(r, '0,2')).toEqual(['0,0', '1,0', '1,1', '1,2', '0,2'])
  })
  it('zocStops builds the predicate from a key set', () => {
    const r = reachable(0, 6, line(0, 6), one, key, { stops: zocStops(new Set(['2']), key) })
    expect(r.has('2')).toBe(true)
    expect(r.has('3')).toBe(false)
  })
})

describe('blockOccupied', () => {
  it('occupied cells cannot be entered or passed through', () => {
    const cost = blockOccupied(new Set(['2']), key, one)
    const r = reachable(0, 6, line(0, 6), cost, key)
    expect(r.has('2')).toBe(false)
    expect(r.has('3')).toBe(false) // the only route ran through 2
  })
  it('costs elsewhere are untouched', () => {
    const cost = blockOccupied(new Set(['2']), key, one)
    const r = reachable(0, 6, line(0, 6), cost, key)
    expect(r.get('1')?.cost).toBe(1)
  })
})
