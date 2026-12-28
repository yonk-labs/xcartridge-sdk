import { describe, it, expect } from 'vitest'
import { flatMeetingCounts, groupMeetingCounts } from './meetings.js'

describe('flatMeetingCounts', () => {
  it('returns the same count for every pair', () => {
    const fn = flatMeetingCounts(2)
    expect(fn('a', 'b')).toBe(2)
    expect(fn('x', 'y')).toBe(2)
  })

  it('allows zero (nobody meets)', () => {
    expect(flatMeetingCounts(0)('a', 'b')).toBe(0)
  })

  it('throws on negative or non-integer counts', () => {
    expect(() => flatMeetingCounts(-1)).toThrow(/timesPerPair/)
    expect(() => flatMeetingCounts(1.5)).toThrow(/timesPerPair/)
  })
})

describe('groupMeetingCounts', () => {
  const groupOf = new Map([
    ['a', 'east'],
    ['b', 'east'],
    ['c', 'west'],
    ['d', 'west'],
  ])

  it('same group gets sameGroup, different group gets differentGroup', () => {
    const fn = groupMeetingCounts(groupOf, 3, 1)
    expect(fn('a', 'b')).toBe(3) // both east
    expect(fn('c', 'd')).toBe(3) // both west
    expect(fn('a', 'c')).toBe(1) // cross-group
    expect(fn('b', 'd')).toBe(1)
  })

  it('throws when a queried participant is missing from groupOf', () => {
    const fn = groupMeetingCounts(groupOf, 2, 1)
    expect(() => fn('a', 'ghost')).toThrow(/ghost/)
    expect(() => fn('ghost', 'a')).toThrow(/ghost/)
  })

  it('throws on negative or non-integer counts at construction', () => {
    expect(() => groupMeetingCounts(groupOf, -1, 1)).toThrow(/sameGroup/)
    expect(() => groupMeetingCounts(groupOf, 2, 0.5)).toThrow(/differentGroup/)
  })
})
