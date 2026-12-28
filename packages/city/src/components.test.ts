import { describe, expect, it } from 'vitest'
import { connectedComponents } from './components.js'

describe('connectedComponents', () => {
  it('labels each island once, ids in first-seen order, non-graph nodes -1', () => {
    // 3×3 grid, conductors at (0,0) (1,0) and (2,2) — two islands.
    const inGraph = (i: number): boolean => i === 0 || i === 1 || i === 8
    const neighbors = (i: number): number[] =>
      i === 0 ? [1, 3] : i === 1 ? [0, 2, 4] : [5, 7] // (2,2)'s neighbors
    const { compOf, compCount, sizes } = connectedComponents(9, inGraph, neighbors)
    expect(compCount).toBe(2)
    expect(sizes).toEqual([2, 1])
    expect(compOf[0]).toBe(0)
    expect(compOf[1]).toBe(0)
    expect(compOf[8]).toBe(1)
    expect(compOf.slice(2, 8).every((c) => c === -1)).toBe(true)
  })

  it('is robust to sloppy neighbor functions — out-of-range and non-graph nodes are filtered', () => {
    const { compOf, compCount } = connectedComponents(4, (i) => i < 2, () => [-5, 3, 99, 1])
    expect(compCount).toBe(1)
    expect(compOf[0]).toBe(0)
    expect(compOf[1]).toBe(0)
  })

  it('an empty graph has no components; a full line is one', () => {
    expect(connectedComponents(5, () => false, () => []).compCount).toBe(0)
    const line = connectedComponents(5, () => true, (i) => [i - 1, i + 1])
    expect(line.compCount).toBe(1)
    expect(line.sizes).toEqual([5])
  })
})
