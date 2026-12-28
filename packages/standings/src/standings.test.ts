import { describe, expect, it } from 'vitest'
import { table, type MatchResult } from './standings.js'

const R = (home: string, away: string, hs: number, as: number): MatchResult => ({ home, away, homeScore: hs, awayScore: as })

describe('table', () => {
  it('folds W/D/L, scored/conceded, and points with default 3/1/0', () => {
    const rows = table(['a', 'b'], [R('a', 'b', 2, 1), R('b', 'a', 0, 0)])
    const a = rows.find(r => r.id === 'a')!
    expect(a).toMatchObject({ played: 2, wins: 1, draws: 1, losses: 0, scored: 2, conceded: 1, points: 4 })
  })
  it('sorts by points, then differential, then scored, then id', () => {
    const rows = table(['a', 'b', 'c'], [R('a', 'c', 3, 0), R('b', 'c', 2, 0)])
    expect(rows.map(r => r.id)).toEqual(['a', 'b', 'c']) // both 3pts; a +3 diff beats b +2
  })
  it('id ascending is the final deterministic fallback', () => {
    const rows = table(['b', 'a'], [])
    expect(rows.map(r => r.id)).toEqual(['a', 'b'])
  })
  it('supports custom points rules (2/1/0 hockey-style)', () => {
    const rows = table(['a', 'b'], [R('a', 'b', 1, 0)], { points: { win: 2, draw: 1, loss: 0 } })
    expect(rows[0]).toMatchObject({ id: 'a', points: 2 })
  })
  it('headToHead tiebreaker ranks tied group by points earned among themselves', () => {
    // a and b tied on points; a beat b head-to-head but b has better differential
    const results = [R('a', 'b', 1, 0), R('b', 'c', 5, 0), R('a', 'c', 1, 0), R('c', 'b', 0, 1), R('c', 'a', 1, 0)]
    // a: W W L = 6pts, diff +1 ; b: L W W = 6pts, diff +5
    const byDiff = table(['a', 'b', 'c'], results)
    expect(byDiff.map(r => r.id)).toEqual(['b', 'a', 'c'])
    const byH2H = table(['a', 'b', 'c'], results, { tiebreakers: ['headToHead', 'differential'] })
    expect(byH2H.map(r => r.id)).toEqual(['a', 'b', 'c']) // a beat b
  })
  it('streak counts trailing consecutive wins (+) or losses (−), draw resets to 0', () => {
    const rows = table(['a', 'b'], [R('a', 'b', 1, 0), R('a', 'b', 2, 0), R('b', 'a', 0, 3)])
    expect(rows.find(r => r.id === 'a')!.streak).toBe(3)
    expect(rows.find(r => r.id === 'b')!.streak).toBe(-3)
  })
  it('participants with no results appear with zeros', () => {
    const rows = table(['a', 'b', 'ghost'], [R('a', 'b', 1, 0)])
    expect(rows.find(r => r.id === 'ghost')).toMatchObject({ played: 0, points: 0, streak: 0 })
  })
  it('throws when a result names an unknown participant (config error)', () => {
    expect(() => table(['a'], [R('a', 'zz', 1, 0)])).toThrow()
  })
  it('throws on duplicate participant ids (config error)', () => {
    expect(() => table(['a', 'a'], [])).toThrow()
  })
})
