import { describe, expect, it } from 'vitest'
import { makeRng } from '../../common/src/rng.js'
import { draftOrder, generateRookieClass, lotteryOrder, makeDraftPicks, valuePick } from './draft.js'

const TABLE = [{ id: 'champ' }, { id: 'mid' }, { id: 'worst' }] // best-first, like standings.table()

describe('draftOrder', () => {
  it('pin: inverts the standings — worst team picks first', () => {
    expect(draftOrder(TABLE)).toEqual(['worst', 'mid', 'champ'])
  })
  it('is stable on ties — caller passes a fully-ordered table', () => {
    expect(draftOrder([{ id: 'b' }, { id: 'a' }])).toEqual(['a', 'b'])
  })
})

describe('lotteryOrder', () => {
  it('pin: worst-first when every non-drawn team keeps its slot below the lottery line', () => {
    const table = [{ id: 'a' }, { id: 'b' }, { id: 'c' }, { id: 'd' }, { id: 'e' }]
    const order = lotteryOrder(makeRng(1), table, { teams: 2 })
    expect(order.slice(2)).toEqual(['c', 'b', 'a']) // below the line: worst-first untouched
    expect(order.slice(0, 2).sort()).toEqual(['d', 'e'])
  })
  it('pin: respects the configured odds distribution over many seeds', () => {
    // worst=40%, mid=35%, best-of-three=25% — assert the worst team wins
    // pick 1 within a loose band (deterministic: fixed seed range)
    const table = [{ id: 'best' }, { id: 'mid' }, { id: 'worst' }]
    let worstWins = 0
    const TRIALS = 2000
    for (let s = 1; s <= TRIALS; s++) {
      if (lotteryOrder(makeRng(s), table, { odds: [0.4, 0.35, 0.25] })[0] === 'worst') worstWins++
    }
    const rate = worstWins / TRIALS
    expect(rate).toBeGreaterThan(0.33)
    expect(rate).toBeLessThan(0.47)
  })
  it('same seed → identical order; different seed → (almost surely) different', () => {
    const table = Array.from({ length: 8 }, (_, i) => ({ id: `t${i}` }))
    expect(lotteryOrder(makeRng(7), table)).toEqual(lotteryOrder(makeRng(7), table))
    expect(lotteryOrder(makeRng(7), table)).not.toEqual(lotteryOrder(makeRng(8), table))
  })
  it('throws on all-zero odds (config error)', () => {
    expect(() => lotteryOrder(makeRng(1), TABLE, { odds: [0, 0, 0] })).toThrow()
  })
})

describe('generateRookieClass', () => {
  it('pin: same seed → identical class, sorted best-potential-first', () => {
    const a = generateRookieClass(makeRng(42), { count: 30 })
    const b = generateRookieClass(makeRng(42), { count: 30 })
    expect(a).toEqual(b)
    for (let i = 1; i < a.length; i++) expect(a[i - 1].potential).toBeGreaterThanOrEqual(a[i].potential)
  })
  it('pin: distribution is right-skewed — stars are rare', () => {
    const cls = generateRookieClass(makeRng(99), { count: 200 })
    const stars = cls.filter(p => p.potential >= 85).length
    const bodies = cls.filter(p => p.potential < 55).length
    expect(stars).toBeLessThan(200 * 0.15)
    expect(bodies).toBeGreaterThan(200 * 0.5)
    expect(cls.every(p => p.rating <= p.potential)).toBe(true)
  })
})

describe('picks as assets', () => {
  it('pin: every team owns one pick per round; early rounds are worth more', () => {
    const picks = makeDraftPicks(['a', 'b'], 2030, 2)
    expect(picks).toHaveLength(4)
    expect(picks.filter(p => p.owner === 'a')).toHaveLength(2)
    expect(valuePick(picks.find(p => p.round === 1)!)).toBeGreaterThan(valuePick(picks.find(p => p.round === 2)!))
  })
})
