import { describe, expect, it } from 'vitest'
import { makeRng, randInt } from '../../common/src/rng.js'
import {
  addGameStats,
  awardRaces,
  emptyBook,
  leagueLeaders,
  mergeSeason,
  recordHolder,
  type StatBook,
} from './stats.js'

describe('addGameStats', () => {
  it('game lines accumulate per player per season, across whatever stat keys arrive', () => {
    let book = emptyBook()
    book = addGameStats(book, 'p1', { points: 20, rebounds: 5 })
    book = addGameStats(book, 'p2', { points: 30 })
    book = addGameStats(book, 'p1', { points: 25, assists: 8 })
    expect(book.p1).toEqual({ points: 45, rebounds: 5, assists: 8 })
    expect(book.p2).toEqual({ points: 30 })
  })

  it('the fold is pure — the input book is never mutated', () => {
    const book: StatBook = { p1: { points: 10 } }
    const next = addGameStats(book, 'p1', { points: 10 })
    expect(book.p1.points).toBe(10)
    expect(next.p1.points).toBe(20)
    expect(next).not.toBe(book)
  })
})

describe('leagueLeaders', () => {
  const book: StatBook = {
    alpha: { points: 45 },
    delta: { points: 50 },
    beta: { points: 50 },
    gamma: { points: 10 },
  }

  it('stats roll up to league leaders: sorted desc, rank 1-based, top-N sliced', () => {
    expect(leagueLeaders(book, 'points', 3)).toEqual([
      { playerId: 'beta', value: 50, rank: 1 },
      { playerId: 'delta', value: 50, rank: 2 },
      { playerId: 'alpha', value: 45, rank: 3 },
    ])
  })

  it('ties break by player id ascending — no rng, no insertion-order luck', () => {
    const leaders = leagueLeaders(book, 'points', 10)
    expect(leaders[0].playerId).toBe('beta')
    expect(leaders[1].playerId).toBe('delta')
  })

  it('a stat nobody recorded reads 0 for everyone — the leaders list still exists', () => {
    const leaders = leagueLeaders(book, 'steals', 2)
    expect(leaders).toHaveLength(2)
    expect(leaders.every((l) => l.value === 0)).toBe(true)
    expect(leaders[0].playerId).toBe('alpha') // all-tie → id ascending
  })
})

describe('awardRaces', () => {
  it('each award keys to its stat: leader plus a top-depth race, in input key order', () => {
    const book: StatBook = {
      mvpGuy: { points: 90, steals: 2 },
      dpoyGuy: { points: 10, steals: 60 },
      alsoRan: { points: 85, steals: 55 },
    }
    const races = awardRaces(book, { mvp: 'points', dpoy: 'steals' }, 2)
    expect(races.map((r) => r.award)).toEqual(['mvp', 'dpoy'])
    expect(races[0].leader).toEqual({ playerId: 'mvpGuy', value: 90, rank: 1 })
    expect(races[0].race).toHaveLength(2)
    expect(races[1].leader).toEqual({ playerId: 'dpoyGuy', value: 60, rank: 1 })
    expect(races[1].race[1]).toEqual({ playerId: 'alsoRan', value: 55, rank: 2 })
  })

  it('an empty book has no leader in any race', () => {
    const races = awardRaces(emptyBook(), { mvp: 'points' })
    expect(races[0].leader).toBeNull()
    expect(races[0].race).toEqual([])
  })
})

describe('records', () => {
  it('seasons fold into career totals; the record holder is the career max', () => {
    const s1: StatBook = { old: { points: 400 }, young: { points: 400 } }
    const s2: StatBook = { old: { points: 300 }, young: { points: 500 } }
    const career = mergeSeason(s1, s2)
    expect(career.old.points).toBe(700)
    expect(career.young.points).toBe(900)
    expect(recordHolder(career, 'points')).toEqual({ playerId: 'young', value: 900, rank: 1 })
    expect(recordHolder(emptyBook(), 'points')).toBeNull()
  })
})

describe('determinism per seed', () => {
  /** Fold a seeded toy season: every player rolls a line every round. */
  const simulateSeason = (seed: number): StatBook => {
    const rng = makeRng(seed)
    let book = emptyBook()
    for (let round = 0; round < 20; round++)
      for (let p = 1; p <= 5; p++)
        book = addGameStats(book, `p${p}`, {
          points: randInt(rng, 0, 40),
          rebounds: randInt(rng, 0, 15),
        })
    return book
  }

  it('same seed → byte-identical season book and leader table', () => {
    expect(simulateSeason(7)).toEqual(simulateSeason(7))
    expect(leagueLeaders(simulateSeason(7), 'points', 5)).toEqual(
      leagueLeaders(simulateSeason(7), 'points', 5),
    )
  })

  it('different seed → a different season (and so, almost surely, a different champion)', () => {
    expect(simulateSeason(7)).not.toEqual(simulateSeason(8))
  })

  it('fold order never matters: shuffling the same lines lands on the same totals', () => {
    const rng = makeRng(3)
    const lines: Array<[string, { points: number }]> = []
    for (let g = 0; g < 60; g++) lines.push([`p${randInt(rng, 1, 4)}`, { points: randInt(rng, 0, 20) }])
    let a = emptyBook()
    for (const [id, line] of lines) a = addGameStats(a, id, line)
    let b = emptyBook()
    for (const [id, line] of [...lines].reverse()) b = addGameStats(b, id, line)
    expect(a).toEqual(b)
  })
})
