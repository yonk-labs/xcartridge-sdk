import { describe, it, expect } from 'vitest'
import { enqueue, tick, cancelAt, reorder } from './build-queue.js'

const q3 = () => enqueue(enqueue(enqueue([], 'a', 2), 'b', 3), 'c', 1)

describe('cancelAt', () => {
  it('removes the item at the index, immutably', () => {
    const q = q3()
    const r = cancelAt(q, 1)
    expect(r.map((x) => x.item)).toEqual(['a', 'c'])
    expect(q.map((x) => x.item)).toEqual(['a', 'b', 'c']) // input untouched
  })
  it('out-of-range index is a no-op (returns the queue unchanged)', () => {
    const q = q3()
    expect(cancelAt(q, -1)).toBe(q)
    expect(cancelAt(q, 5)).toBe(q)
  })
})

describe('reorder', () => {
  it('moves an item from → to, preserving the rest, immutably', () => {
    const q = q3()
    expect(reorder(q, 0, 2).map((x) => x.item)).toEqual(['b', 'c', 'a']) // front to back
    expect(reorder(q, 2, 0).map((x) => x.item)).toEqual(['c', 'a', 'b']) // back to front
    expect(q.map((x) => x.item)).toEqual(['a', 'b', 'c']) // input untouched
  })
  it('carries the item state (left/total) through the move', () => {
    const r = reorder(q3(), 1, 0)
    expect(r[0]).toEqual({ item: 'b', left: 3, total: 3 })
  })
  it('out-of-range or same-index is a no-op', () => {
    const q = q3()
    expect(reorder(q, 1, 1)).toBe(q)
    expect(reorder(q, -1, 0)).toBe(q)
    expect(reorder(q, 0, 9)).toBe(q)
  })
  it('reordered queue still ticks front-first', () => {
    const r = reorder(q3(), 2, 0) // ['c'(1), 'a'(2), 'b'(3)]
    expect(tick(r, 1).done).toEqual(['c'])
  })
})
