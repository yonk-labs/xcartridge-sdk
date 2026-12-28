import { describe, expect, it } from 'vitest'
import { develop } from './develop.js'

const CFG = { peakAge: 27, growth: 0.5, decline: 0.1 }

describe('develop', () => {
  it('grows toward potential before peak age (deterministic without rng)', () => {
    const next = develop({ power: 50 }, { power: 80 }, 22, CFG)
    expect(next.power).toBeCloseTo(65) // 50 + (80-50)*0.5
  })
  it('never exceeds potential', () => {
    const next = develop({ power: 79 }, { power: 80 }, 22, { ...CFG, growth: 2 })
    expect(next.power).toBe(80)
  })
  it('declines after peak age and never goes below 0', () => {
    expect(develop({ power: 60 }, { power: 80 }, 30, CFG).power).toBeCloseTo(54) // 60*(1-0.1)
    expect(develop({ power: 0 }, { power: 80 }, 40, CFG).power).toBe(0)
  })
  it('holds steady at peak age boundary rule: age >= peakAge declines', () => {
    expect(develop({ power: 60 }, { power: 80 }, 27, CFG).power).toBeLessThan(60)
  })
  it('an attribute missing from potential neither grows nor declines before peak', () => {
    expect(develop({ charisma: 40 }, {}, 22, CFG).charisma).toBe(40)
  })
  it('noise perturbs deltas deterministically for a seeded rng', () => {
    const rng = () => 1 // max jitter
    const noisy = develop({ power: 50 }, { power: 80 }, 22, { ...CFG, noise: 0.2 }, rng)
    expect(noisy.power).toBeCloseTo(50 + 15 * 1.2)
  })
  it('same seed → identical results (replay-safe)', () => {
    const mk = () => {
      let a = 42
      return () => ((a = (a * 16807) % 2147483647) / 2147483647)
    }
    const one = develop({ power: 50, guts: 60 }, { power: 80, guts: 70 }, 24, { ...CFG, noise: 0.3 }, mk())
    const two = develop({ power: 50, guts: 60 }, { power: 80, guts: 70 }, 24, { ...CFG, noise: 0.3 }, mk())
    expect(one).toEqual(two)
  })
  it('throws on negative growth/decline (config error)', () => {
    expect(() => develop({ p: 1 }, { p: 2 }, 20, { peakAge: 27, growth: -1, decline: 0.1 })).toThrow()
  })
})
