import { describe, expect, it } from 'vitest'
import { discardHand, draw, gainEnergy, play, startCombat } from './piles.js'

const rng = (seq: number[]) => {
  let i = 0
  return () => seq[i++ % seq.length]
}
const zero = () => 0 // shuffle with rng()=0 rotates deterministically

describe('startCombat', () => {
  it('shuffles the full deck into the draw pile with empty hand/discard/exhaust', () => {
    const s = startCombat(['a', 'b', 'c'], 3, zero)
    expect([...s.draw].sort()).toEqual(['a', 'b', 'c'])
    expect(s).toMatchObject({ hand: [], discard: [], exhaust: [], energy: 3 })
  })
  it('is deterministic for a fixed rng', () => {
    expect(startCombat(['a', 'b', 'c', 'd'], 3, zero)).toEqual(startCombat(['a', 'b', 'c', 'd'], 3, zero))
  })
  it('throws on negative energy (config error)', () => {
    expect(() => startCombat(['a'], -1, zero)).toThrow()
  })
})

describe('draw', () => {
  const base = { draw: ['c', 'b', 'a'], hand: [], discard: [], exhaust: [], energy: 3 } // a is top
  it('draws from the top (end of the array)', () => {
    const s = draw(base, 2, zero)
    expect(s.hand).toEqual(['a', 'b'])
    expect(s.draw).toEqual(['c'])
  })
  it('reshuffles the discard into the draw pile mid-draw when the draw empties', () => {
    const s = draw({ ...base, draw: ['a'], discard: ['x', 'y'] }, 3, zero)
    expect(s.hand).toHaveLength(3)
    expect([...s.hand].sort()).toEqual(['a', 'x', 'y'])
    expect(s.discard).toEqual([])
  })
  it('stops early when draw and discard are both empty', () => {
    const s = draw({ ...base, draw: ['a'], discard: [] }, 5, zero)
    expect(s.hand).toEqual(['a'])
  })
  it('stops at the hand limit', () => {
    const s = draw(base, 3, zero, { handLimit: 2 })
    expect(s.hand).toHaveLength(2)
    expect(s.draw).toEqual(['c'])
  })
  it('does not mutate the input state', () => {
    draw(base, 2, zero)
    expect(base.draw).toEqual(['c', 'b', 'a'])
  })
  it('throws on a negative/fractional count (config error)', () => {
    expect(() => draw(base, -1, zero)).toThrow()
    expect(() => draw(base, 1.5, zero)).toThrow()
  })
})

describe('play', () => {
  const base = { draw: [], hand: ['strike', 'guard'], discard: [], exhaust: [], energy: 3 }
  it('spends energy and routes the card to discard by default', () => {
    const s = play(base, 'strike', 1)
    expect(s).toMatchObject({ hand: ['guard'], discard: ['strike'], energy: 2 })
  })
  it('routes to exhaust when asked', () => {
    const s = play(base, 'strike', 1, { to: 'exhaust' })
    expect(s).toMatchObject({ exhaust: ['strike'], discard: [] })
  })
  it('returns null when the card is not in hand (normal play)', () => {
    expect(play(base, 'fireball', 1)).toBeNull()
  })
  it('returns null when energy is short (normal play)', () => {
    expect(play(base, 'strike', 4)).toBeNull()
  })
  it('removes only ONE copy of a duplicated card', () => {
    const s = play({ ...base, hand: ['strike', 'strike'] }, 'strike', 1)
    expect(s!.hand).toEqual(['strike'])
    expect(s!.discard).toEqual(['strike'])
  })
})

describe('discardHand / gainEnergy', () => {
  it('discardHand moves the whole hand to discard', () => {
    const s = discardHand({ draw: [], hand: ['a', 'b'], discard: ['c'], exhaust: [], energy: 0 })
    expect(s.hand).toEqual([])
    expect(s.discard).toEqual(['c', 'a', 'b'])
  })
  it('gainEnergy adds and floors at 0', () => {
    const base = { draw: [], hand: [], discard: [], exhaust: [], energy: 2 }
    expect(gainEnergy(base, 3).energy).toBe(5)
    expect(gainEnergy(base, -5).energy).toBe(0)
  })
})
