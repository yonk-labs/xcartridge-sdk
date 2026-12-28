import { describe, expect, it } from 'vitest'
import { buildBracket, championOf, reportWinner } from './bracket.js'

describe('buildBracket', () => {
  it('4 seeds: 1v4 and 2v3 in round 0, final empty', () => {
    const b = buildBracket(['s1', 's2', 's3', 's4'])
    expect(b.filter(m => m.round === 0)).toEqual([
      { round: 0, slot: 0, home: 's1', away: 's4', winner: null },
      { round: 0, slot: 1, home: 's2', away: 's3', winner: null },
    ])
    expect(b.filter(m => m.round === 1)).toEqual([{ round: 1, slot: 0, home: null, away: null, winner: null }])
  })
  it('6 seeds: top 2 get byes and are pre-placed in round 1', () => {
    const b = buildBracket(['s1', 's2', 's3', 's4', 's5', 's6'])
    const r0 = b.filter(m => m.round === 0)
    // 8-slot bracket: (1 v bye) (4 v 5) (2 v bye) (3 v 6) → byes resolve immediately
    expect(r0).toHaveLength(2)
    expect(r0).toContainEqual({ round: 0, slot: 1, home: 's4', away: 's5', winner: null })
    expect(r0).toContainEqual({ round: 0, slot: 3, home: 's3', away: 's6', winner: null })
    const r1 = b.filter(m => m.round === 1)
    expect(r1).toContainEqual({ round: 1, slot: 0, home: 's1', away: null, winner: null })
    expect(r1).toContainEqual({ round: 1, slot: 1, home: 's2', away: null, winner: null })
  })
  it('throws on fewer than 2 seeds or duplicates (config error)', () => {
    expect(() => buildBracket(['only'])).toThrow()
    expect(() => buildBracket(['a', 'a'])).toThrow()
  })
})

describe('reportWinner / championOf', () => {
  it('advances winners into parent slots and crowns a champion', () => {
    let b = buildBracket(['s1', 's2', 's3', 's4'])
    b = reportWinner(b, 0, 0, 's1')
    b = reportWinner(b, 0, 1, 's3')
    const final = b.find(m => m.round === 1 && m.slot === 0)!
    expect(final).toMatchObject({ home: 's1', away: 's3' })
    expect(championOf(b)).toBeNull()
    b = reportWinner(b, 1, 0, 's3')
    expect(championOf(b)).toBe('s3')
  })
  it('is immutable and rejects a winner not in the match (programmer error)', () => {
    const b = buildBracket(['s1', 's2', 's3', 's4'])
    expect(() => reportWinner(b, 0, 0, 's3')).toThrow()
    expect(b[0].winner).toBeNull()
  })
})
