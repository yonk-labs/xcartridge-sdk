import { describe, it, expect } from 'vitest'
import { spendMoves } from './pathfind.js'

describe('spendMoves (movement-residue floor)', () => {
  it('subtracts cost from moves normally', () => {
    expect(spendMoves(5, 2)).toBe(3)
  })

  it('clamps float dust below eps to exactly 0', () => {
    // classic fractional-step accumulation: three 1/3-cost moves off a budget of 1
    let moves = 1
    moves = spendMoves(moves, 1 / 3)
    moves = spendMoves(moves, 1 / 3)
    moves = spendMoves(moves, 1 / 3)
    expect(moves).toBe(0) // not 1.1e-16 or similar float dust
    expect(Object.is(moves, 0)).toBe(true) // not -0 either
  })

  it('does not clamp a remainder larger than eps', () => {
    expect(spendMoves(1, 0.5)).toBe(0.5)
  })

  it('a custom eps widens or narrows the clamp window', () => {
    expect(spendMoves(1, 0.999, 0.01)).toBe(0)
    expect(spendMoves(1, 0.98, 0.01)).toBeCloseTo(0.02)
  })

  it('going negative (overspend) still clamps near-zero results, not just positive dust', () => {
    expect(spendMoves(1e-10, 0, 1e-9)).toBe(0)
  })

  it('a genuinely negative remainder (well outside eps) passes through unclamped', () => {
    expect(spendMoves(1, 5)).toBe(-4)
  })
})
