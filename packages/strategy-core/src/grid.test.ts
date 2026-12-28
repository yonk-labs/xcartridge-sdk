import { expect, test } from 'vitest'
import {
  chebyshev, disc, equals, euclidean, fromKey, inBounds, key, line, manhattan,
  neighbors4, neighbors8, ring,
} from './grid.js'
import { reachable } from './pathfind.js'

test('key round-trips through fromKey, including negatives', () => {
  for (const c of [{ x: 0, y: 0 }, { x: 3, y: -7 }, { x: -12, y: 40 }]) {
    expect(fromKey(key(c))).toEqual(c)
  }
})

test('the three metrics disagree exactly where they should', () => {
  const a = { x: 0, y: 0 }
  const b = { x: 3, y: 4 }
  expect(manhattan(a, b)).toBe(7) // 4-way: no corner cutting
  expect(chebyshev(a, b)).toBe(4) // 8-way: a diagonal is one step
  expect(euclidean(a, b)).toBe(5) // true distance
})

test('neighbors8 is neighbors4 plus the four diagonals, orthogonals first', () => {
  const c = { x: 2, y: 2 }
  const n4 = neighbors4(c)
  const n8 = neighbors8(c)
  expect(n4).toHaveLength(4)
  expect(n8).toHaveLength(8)
  // The ordering guarantee: a consumer taking the first match prefers a straight step.
  expect(n8.slice(0, 4)).toEqual(n4)
  expect(n4.every((n) => manhattan(c, n) === 1)).toBe(true)
  expect(n8.slice(4).every((n) => chebyshev(c, n) === 1 && manhattan(c, n) === 2)).toBe(true)
})

test('ring under chebyshev is a square outline; under manhattan a diamond', () => {
  const c = { x: 0, y: 0 }
  expect(ring(c, 1, chebyshev)).toHaveLength(8) // the 8 surrounding cells
  expect(ring(c, 1, manhattan)).toHaveLength(4) // just the orthogonals
  expect(ring(c, 2, chebyshev)).toHaveLength(16) // perimeter of a 5x5
  expect(ring(c, 0)).toEqual([c])
})

test('disc is centre-first and every cell is within radius', () => {
  const c = { x: 5, y: 5 }
  const d = disc(c, 2, chebyshev)
  expect(d[0]).toEqual(c)
  expect(d).toHaveLength(25) // the full 5x5
  expect(d.every((p) => chebyshev(c, p) <= 2)).toBe(true)
  expect(new Set(d.map(key)).size).toBe(d.length) // no duplicates
})

test('line includes both endpoints and steps one cell at a time', () => {
  expect(line({ x: 0, y: 0 }, { x: 0, y: 0 })).toEqual([{ x: 0, y: 0 }])
  const l = line({ x: 0, y: 0 }, { x: 3, y: 1 })
  expect(l[0]).toEqual({ x: 0, y: 0 })
  expect(l.at(-1)).toEqual({ x: 3, y: 1 })
  for (let i = 1; i < l.length; i++) expect(chebyshev(l[i - 1], l[i])).toBe(1)
})

test('line handles all four diagonal directions', () => {
  for (const b of [{ x: 4, y: 4 }, { x: -4, y: 4 }, { x: 4, y: -4 }, { x: -4, y: -4 }]) {
    const l = line({ x: 0, y: 0 }, b)
    expect(l).toHaveLength(5)
    expect(l.at(-1)).toEqual(b)
  }
})

test('inBounds guards the rectangle', () => {
  expect(inBounds({ x: 0, y: 0 }, 5, 5)).toBe(true)
  expect(inBounds({ x: 4, y: 4 }, 5, 5)).toBe(true)
  expect(inBounds({ x: 5, y: 4 }, 5, 5)).toBe(false)
  expect(inBounds({ x: -1, y: 0 }, 5, 5)).toBe(false)
})

test('equals compares by value, not reference', () => {
  expect(equals({ x: 1, y: 2 }, { x: 1, y: 2 })).toBe(true)
  expect(equals({ x: 1, y: 2 }, { x: 2, y: 1 })).toBe(false)
})

// The reuse claim in the header, proven rather than asserted: pathfind.ts is cell-agnostic,
// so a square grid needs no pathfinder of its own — it just supplies grid's neighbors + key.
test('pathfind.reachable drives a square grid with grid.neighbors4 + grid.key', () => {
  //  . . . .
  //  . # # .      wall down the middle, gap at the bottom
  //  . . . .
  const walls = new Set(['1,1', '2,1'])
  const passable = (c: { x: number; y: number }) => inBounds(c, 4, 3) && !walls.has(key(c))
  const reach = reachable(
    { x: 0, y: 0 },
    10,
    (c) => neighbors4(c).filter(passable),
    () => 1,
    key,
  )
  expect(reach.has('3,0')).toBe(true) // straight along the top
  expect(reach.get('3,0')!.cost).toBe(3)
  expect(reach.has('1,1')).toBe(false) // the wall itself is never entered
  // Reaching below the wall must detour around it, not through it.
  expect(reach.get('1,2')!.cost).toBe(3) // (0,0)->(0,1)->(0,2)->(1,2)
})
