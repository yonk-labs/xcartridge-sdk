import { describe, expect, it } from 'vitest'
import {
  applyMoraleEvent,
  EVENT_DELTAS,
  NEUTRAL,
  performanceModifier,
  teamChemistry,
  type MoraleState,
} from './morale.js'

const at = (state: MoraleState, id: string): number => state[id] ?? NEUTRAL

describe('applyMoraleEvent', () => {
  it('an absent player reads neutral; the first event moves the needle off it', () => {
    const win = applyMoraleEvent({}, 'p1', 'WIN')
    expect(at(win, 'p1')).toBe(53) // 50 + 6 × (100−50)/100
    const loss = applyMoraleEvent({}, 'p1', 'LOSS')
    expect(at(loss, 'p1')).toBe(47.5) // 50 − 5 × 50/100
    expect(at(win, 'someone-else')).toBe(NEUTRAL) // other players untouched
  })

  it('stacking the same good news never rockets a player to 100', () => {
    // Every gain scales with remaining headroom, so the increments shrink and the ceiling is
    // approached but never reached.
    let s: MoraleState = {}
    const gains: number[] = []
    let prev = NEUTRAL
    for (let i = 0; i < 200; i++) {
      s = applyMoraleEvent(s, 'p1', 'WIN')
      gains.push(at(s, 'p1') - prev)
      prev = at(s, 'p1')
    }
    expect(prev).toBeLessThan(100)
    expect(prev).toBeGreaterThan(99) // converging, never landing
    for (let i = 1; i < gains.length; i++) expect(gains[i]).toBeLessThan(gains[i - 1])
  })

  it('the same holds at the floor: repeated losses bleed ever slower and never hit 0', () => {
    let s: MoraleState = {}
    for (let i = 0; i < 200; i++) s = applyMoraleEvent(s, 'p1', 'BENCHED')
    const m = at(s, 'p1')
    expect(m).toBeGreaterThan(0)
    expect(m).toBeLessThan(1)
  })

  it('the wallet outranks the box score: contract events move morale harder than game events', () => {
    expect(Math.abs(EVENT_DELTAS.CONTRACT_SOUR)).toBeGreaterThan(Math.abs(EVENT_DELTAS.LOSS))
    expect(EVENT_DELTAS.CONTRACT_SATISFIED).toBeGreaterThan(EVENT_DELTAS.WIN)
    // And on the state itself, from identical starting points:
    const sour = applyMoraleEvent({}, 'p1', 'CONTRACT_SOUR')
    const benched = applyMoraleEvent({}, 'p1', 'BENCHED')
    expect(NEUTRAL - at(sour, 'p1')).toBeGreaterThan(NEUTRAL - at(benched, 'p1'))
  })

  it('scale multiplies the base delta before headroom scaling', () => {
    expect(at(applyMoraleEvent({}, 'p1', 'WIN', 2), 'p1')).toBe(56) // 50 + 12 × 0.5
  })

  it('clamps at both rails: 100 stays 100, 0 stays 0', () => {
    const top: MoraleState = { p1: 100 }
    expect(at(applyMoraleEvent(top, 'p1', 'WIN'), 'p1')).toBe(100)
    const floor: MoraleState = { p1: 0 }
    expect(at(applyMoraleEvent(floor, 'p1', 'LOSS'), 'p1')).toBe(0)
  })
})

describe('teamChemistry', () => {
  it('an empty locker room reads neutral', () => {
    expect(teamChemistry({}, [])).toBe(50)
  })

  it('sqrt-of-mean aggregate: a fully happy room reads 100, a miserable one is lifted by the curve', () => {
    const happy: MoraleState = { a: 100, b: 100 }
    expect(teamChemistry(happy, ['a', 'b'])).toBe(100)
    // mean 25 → 100×√0.25 = 50: the concave curve rescues a bad room
    expect(teamChemistry({ a: 25, b: 25 }, ['a', 'b'])).toBe(50)
  })

  it('concavity: lifting a miserable room pays more per morale point than polishing a happy one', () => {
    const chem = (m: number): number => teamChemistry({ a: m }, ['a'])
    const lowGain = chem(36) - chem(25) // +11 morale
    const highGain = chem(81) - chem(64) // +17 morale
    expect(lowGain).toBe(10)
    expect(highGain).toBe(10) // same output for MORE input up top
  })

  it('weights: a starter counted double drags the aggregate toward their morale', () => {
    const s: MoraleState = { bench: 0, starter: 100 }
    const unweighted = teamChemistry(s, ['bench', 'starter'])
    const weighted = teamChemistry(s, ['bench', 'starter'], { starter: 2 })
    expect(unweighted).toBeCloseTo(100 * Math.sqrt(0.5), 10)
    expect(weighted).toBeGreaterThan(unweighted)
  })
})

describe('performanceModifier', () => {
  it('neutral chemistry is an exact no-op', () => {
    expect(performanceModifier(50)).toBe(1)
  })

  it('the swing is bounded and centered: 100 → +8%, 0 → −8% by default', () => {
    expect(performanceModifier(100)).toBeCloseTo(1.08, 12)
    expect(performanceModifier(0)).toBeCloseTo(0.92, 12)
    expect(performanceModifier(37, 0.25)).toBeCloseTo(0.935, 12) // caller-tuned swing
    for (let c = 0; c <= 100; c += 5) {
      expect(Math.abs(performanceModifier(c) - 1)).toBeLessThanOrEqual(0.08 + 1e-9)
    }
  })
})
