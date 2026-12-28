import { describe, it, expect } from 'vitest'
import { buildSchedule } from './schedule.js'
import { flatMeetingCounts, groupMeetingCounts } from './meetings.js'
import { type Fixture } from './types.js'

// -- helpers ---------------------------------------------------------------

/** mulberry32, same generator as packages/common — inline to keep zero deps. */
const makeRng = (seed: number): (() => number) => {
  let a = seed >>> 0
  return () => {
    a = (a + 0x6d2b79f5) | 0
    let t = Math.imul(a ^ (a >>> 15), 1 | a)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

const pairKey = (a: string, b: string): string => (a < b ? `${a}|${b}` : `${b}|${a}`)

const countPairMeetings = (fixtures: Fixture[]): Map<string, number> => {
  const counts = new Map<string, number>()
  for (const f of fixtures) {
    const k = pairKey(f.home, f.away)
    counts.set(k, (counts.get(k) ?? 0) + 1)
  }
  return counts
}

const homeAwayDiff = (fixtures: Fixture[]): Map<string, number> => {
  const diff = new Map<string, number>()
  for (const f of fixtures) {
    diff.set(f.home, (diff.get(f.home) ?? 0) + 1)
    diff.set(f.away, (diff.get(f.away) ?? 0) - 1)
  }
  return diff
}

/** No participant appears twice in the same round. */
const assertNoDoubleBooking = (fixtures: Fixture[]): void => {
  const seen = new Set<string>()
  for (const f of fixtures) {
    for (const id of [f.home, f.away]) {
      const key = `${f.round}:${id}`
      expect(seen.has(key), `participant ${id} double-booked in round ${f.round}`).toBe(false)
      seen.add(key)
    }
  }
}

// -- pair-count correctness --------------------------------------------------

describe('buildSchedule pair counts', () => {
  it('flat single round-robin: every pair meets exactly once', () => {
    const ids = ['a', 'b', 'c', 'd']
    const fixtures = buildSchedule(ids, flatMeetingCounts(1))
    expect(fixtures).toHaveLength(6) // C(4,2)
    const counts = countPairMeetings(fixtures)
    expect(counts.size).toBe(6)
    for (const n of counts.values()) expect(n).toBe(1)
  })

  it('flat double round-robin: every pair meets exactly twice', () => {
    const ids = ['a', 'b', 'c', 'd', 'e']
    const fixtures = buildSchedule(ids, flatMeetingCounts(2))
    expect(fixtures).toHaveLength(20) // C(5,2) * 2
    for (const n of countPairMeetings(fixtures).values()) expect(n).toBe(2)
  })

  it('grouped counts: same-division pairs meet more often', () => {
    const groupOf = new Map([
      ['a', 'east'],
      ['b', 'east'],
      ['c', 'west'],
      ['d', 'west'],
    ])
    const fixtures = buildSchedule(['a', 'b', 'c', 'd'], groupMeetingCounts(groupOf, 3, 1))
    const counts = countPairMeetings(fixtures)
    expect(counts.get('a|b')).toBe(3)
    expect(counts.get('c|d')).toBe(3)
    expect(counts.get('a|c')).toBe(1)
    expect(counts.get('a|d')).toBe(1)
    expect(counts.get('b|c')).toBe(1)
    expect(counts.get('b|d')).toBe(1)
  })

  it('zero-count pairs never meet', () => {
    const fixtures = buildSchedule(['a', 'b', 'c'], (x, y) => (x === 'a' && y === 'b' ? 0 : 1))
    const counts = countPairMeetings(fixtures)
    expect(counts.has('a|b')).toBe(false)
    expect(counts.get('a|c')).toBe(1)
    expect(counts.get('b|c')).toBe(1)
  })
})

// -- round validity ----------------------------------------------------------

describe('buildSchedule rounds', () => {
  it('no participant is double-booked within a round', () => {
    const ids = ['a', 'b', 'c', 'd', 'e', 'f']
    assertNoDoubleBooking(buildSchedule(ids, flatMeetingCounts(2), { rng: makeRng(7) }))
  })

  it('rounds are contiguous from 0 and fixtures are sorted by round', () => {
    const fixtures = buildSchedule(['a', 'b', 'c', 'd'], flatMeetingCounts(1))
    const rounds = fixtures.map((f) => f.round)
    expect(rounds[0]).toBe(0)
    for (let i = 1; i < rounds.length; i++) {
      expect(rounds[i] === rounds[i - 1] || rounds[i] === rounds[i - 1] + 1).toBe(true)
    }
  })

  it('odd participant count: someone sits out each round (byes fall out)', () => {
    const ids = ['a', 'b', 'c', 'd', 'e']
    const fixtures = buildSchedule(ids, flatMeetingCounts(1))
    expect(fixtures).toHaveLength(10) // C(5,2)
    assertNoDoubleBooking(fixtures)
    const maxRound = Math.max(...fixtures.map((f) => f.round))
    expect(maxRound + 1).toBeGreaterThanOrEqual(5) // 10 games, <=2 per round with 5 ids
    for (const id of ids) {
      const roundsPlayed = new Set(fixtures.filter((f) => f.home === id || f.away === id).map((f) => f.round))
      expect(roundsPlayed.size, `participant ${id} bye count`).toBeLessThan(maxRound + 1) // >= 1 bye round each
    }
  })
})

// -- home/away balance ---------------------------------------------------------

describe('buildSchedule home/away balance', () => {
  it('even meeting counts balance exactly (diff 0 for every participant)', () => {
    const fixtures = buildSchedule(['a', 'b', 'c', 'd', 'e'], flatMeetingCounts(2), { rng: makeRng(3) })
    for (const [id, d] of homeAwayDiff(fixtures)) {
      expect(d, `participant ${id} home/away diff`).toBe(0)
    }
  })

  it('single round-robin (odd counts): differential greedy keeps |home - away| <= 1', () => {
    // Deterministic (no rng): each odd leftover's home side goes to the team with the lower home minus
    // away DIFFERENTIAL so far. Picking "fewer home games" instead can leave the split unbalanced;
    // this
    // input stays within 1.
    const fixtures = buildSchedule(['a', 'b', 'c', 'd', 'e', 'f'], flatMeetingCounts(1))
    for (const [id, d] of homeAwayDiff(fixtures)) {
      expect(Math.abs(d), `participant ${id} home/away diff`).toBeLessThanOrEqual(1)
    }
  })
})

// -- determinism -----------------------------------------------------------------

describe('buildSchedule determinism', () => {
  const ids = ['a', 'b', 'c', 'd', 'e']

  it('no rng: identical output across calls', () => {
    expect(buildSchedule(ids, flatMeetingCounts(2))).toEqual(buildSchedule(ids, flatMeetingCounts(2)))
  })

  it('same seed: identical output', () => {
    const one = buildSchedule(ids, flatMeetingCounts(2), { rng: makeRng(42) })
    const two = buildSchedule(ids, flatMeetingCounts(2), { rng: makeRng(42) })
    expect(one).toEqual(two)
  })

  it('different seeds: both valid even if shaped differently', () => {
    for (const seed of [1, 99]) {
      const fixtures = buildSchedule(ids, flatMeetingCounts(2), { rng: makeRng(seed) })
      for (const n of countPairMeetings(fixtures).values()) expect(n).toBe(2)
      assertNoDoubleBooking(fixtures)
    }
  })
})

// -- edge cases & validation ---------------------------------------------------------

describe('buildSchedule edges and validation', () => {
  it('0 or 1 participants: empty schedule', () => {
    expect(buildSchedule([], flatMeetingCounts(1))).toEqual([])
    expect(buildSchedule(['a'], flatMeetingCounts(1))).toEqual([])
  })

  it('all-zero count function: empty schedule', () => {
    expect(buildSchedule(['a', 'b', 'c'], flatMeetingCounts(0))).toEqual([])
  })

  it('duplicate participant ids throw', () => {
    expect(() => buildSchedule(['a', 'b', 'a'], flatMeetingCounts(1))).toThrow(/duplicate/i)
  })

  it('negative or non-integer meeting counts throw, naming the pair and value', () => {
    expect(() => buildSchedule(['a', 'b'], () => -1)).toThrow(/"a", "b".*-1/)
    expect(() => buildSchedule(['a', 'b'], () => 1.5)).toThrow(/"a", "b".*1\.5/)
  })

  it('meetingsPerPair is called exactly once per unordered pair, in array order', () => {
    const calls: Array<[string, string]> = []
    buildSchedule(['a', 'b', 'c'], (x, y) => {
      calls.push([x, y])
      return 1
    })
    expect(calls).toEqual([
      ['a', 'b'],
      ['a', 'c'],
      ['b', 'c'],
    ])
  })
})
