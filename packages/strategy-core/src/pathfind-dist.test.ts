import { describe, it, expect } from 'vitest'
import { distanceField, distAt } from './pathfind.js'

// A 1-D line of cells 0..9; neighbors are ±1. Enough to prove multi-source BFS,
// maxDist bounding, impassable walls, and the Infinity miss-sentinel.
const line = (n: number) => ({
  neighbors: (c: number) => [c - 1, c + 1].filter((x) => x >= 0 && x < n),
  keyOf: (c: number) => String(c),
})

describe('distanceField (multi-source BFS)', () => {
  it('gives hop distance to the nearest source', () => {
    const { neighbors, keyOf } = line(10)
    const f = distanceField([0], neighbors, keyOf)
    expect(distAt(f, '0')).toBe(0)
    expect(distAt(f, '5')).toBe(5)
    expect(distAt(f, '9')).toBe(9)
  })

  it('takes the nearest of multiple sources', () => {
    const { neighbors, keyOf } = line(10)
    const f = distanceField([0, 9], neighbors, keyOf)
    expect(distAt(f, '4')).toBe(4) // nearer to 0
    expect(distAt(f, '6')).toBe(3) // nearer to 9
  })

  it('is bounded by maxDist: cells beyond range are never created', () => {
    const { neighbors, keyOf } = line(10)
    const f = distanceField([0], neighbors, keyOf, { maxDist: 3 })
    expect(distAt(f, '3')).toBe(3)
    expect(f.has('4')).toBe(false)
    expect(distAt(f, '4')).toBe(Infinity) // miss => Infinity, not undefined
  })

  it('respects impassable cells', () => {
    const { neighbors, keyOf } = line(10)
    const f = distanceField([0], neighbors, keyOf, { passable: (c) => c !== 5 })
    expect(distAt(f, '4')).toBe(4)
    expect(distAt(f, '6')).toBe(Infinity) // wall at 5 blocks the only path
  })
})

describe('distAt (neutral value on a miss)', () => {
  it('returns Infinity on a miss, never undefined', () => {
    expect(distAt(new Map(), 'nope')).toBe(Infinity)
    // and it composes safely in the min/argmax it replaces — no NaN poisoning
    expect(Math.min(distAt(new Map(), 'a'), 3)).toBe(3)
  })
})
