import { describe, it, expect } from 'vitest'
import { createPresentRng } from '../../present-rng/src/present-rng.js'
import {
  createDirector,
  pickWave,
  applyWavePlan,
  setPortent,
  type ThreatKind,
  type DefenseSnapshot,
} from './wave-director.js'

// A single-threat setup. With only one threat kind, every pick is the
// same — no stochasticity. Used for determinism / cadence / introduction
// isolation tests.
const SINGLE: ThreatKind[] = [{ id: 'only', counters: ['north'], weight: 1 }]

const def = (axes: Record<string, number>, at = 0): DefenseSnapshot => ({ axes, at })

const makeDirector = (
  threats: ThreatKind[],
  opts: Partial<{ specialistP: number; cadence: number; seed: number }> = {},
) =>
  createDirector({
    threats,
    waves: [],
    cadence: opts.cadence ?? 0,
    specialistProbability: opts.specialistP ?? 0,
    rng: createPresentRng(opts.seed ?? 42),
  })

describe('createDirector — determinism', () => {
  it('same seed + same setup → same plan sequence (single threat)', () => {
    const seq = (d: { tick: any; state: any }) => {
      const out: any[] = []
      let s = setPortent(d.state, 'only') // first wave needs a portent
      for (let t = 0; t < 20; t += 1) {
        const plan = d.tick(s, def({ north: 0, south: 1, east: 1, west: 1 }, t))
        if (plan) {
          out.push(plan)
          s = applyWavePlan(s, plan)
        }
      }
      return out
    }
    const a = makeDirector(SINGLE, { seed: 42 })
    const b = makeDirector(SINGLE, { seed: 42 })
    expect(seq(a)).toEqual(seq(b))
  })

  it('different seeds diverge across many breaks (multi-threat, specialist mode)', () => {
    const threats: ThreatKind[] = [
      { id: 'a', counters: ['north'] },
      { id: 'b', counters: ['north'] },
      { id: 'c', counters: ['north'] },
    ]
    const seqIds = (d: { tick: any; state: any }) => {
      const out: string[] = []
      let s = d.state
      for (let t = 0; t < 100; t += 1) {
        // Set a portent for all candidate threats so introductions don't gate
        s = setPortent(s, 'a'); s = setPortent(s, 'b'); s = setPortent(s, 'c')
        const p = d.tick(s, def({ north: 0, south: 1, east: 1, west: 1 }, t))
        if (p) {
          out.push(p.threatId)
          s = applyWavePlan(s, p)
        }
      }
      return out
    }
    const a = makeDirector(threats, { seed: 1, specialistP: 0.5 })
    const b = makeDirector(threats, { seed: 2, specialistP: 0.5 })
    const seqA = seqIds(a)
    const seqB = seqIds(b)
    expect(seqA.length).toBeGreaterThan(0)
    expect(seqB.length).toBeGreaterThan(0)
    expect(seqA).not.toEqual(seqB)
  })
})

describe('createDirector — cadence', () => {
  it('does not fire within the cadence window after a wave has fired', () => {
    const d = makeDirector(SINGLE, { cadence: 5 })
    // Seeded state — lastWave is set so cadence is the only gate under test.
    const seeded = {
      lastWave: { threatId: 'only', axes: ['north'], specialist: false, isIntroduction: false, at: 0 },
      lastWaveAt: 0,
      portent: null,
      startedAt: 0,
      specialistCount: 0,
      breakCount: 1,
    }
    expect(d.tick(seeded, def({ north: 0, south: 1, east: 1, west: 1 }, 3))).toBeNull()
    expect(d.tick(seeded, def({ north: 0, south: 1, east: 1, west: 1 }, 5))).not.toBeNull()
    expect(d.tick(seeded, def({ north: 0, south: 1, east: 1, west: 1 }, 10))).not.toBeNull()
  })
})

describe('createDirector — introduction requires a portent', () => {
  it('refuses to introduce a new threat without a prior portent (first wave)', () => {
    const d = makeDirector(SINGLE)
    const plan = d.tick(d.state, def({ north: 0, south: 1, east: 1, west: 1 }, 0))
    expect(plan).toBeNull()
  })

  it('fires an introduction when the portent is set on the prior wave', () => {
    const d = makeDirector(SINGLE)
    const s = setPortent(d.state, 'only')
    const plan = d.tick(s, def({ north: 0, south: 1, east: 1, west: 1 }, 0))
    expect(plan).not.toBeNull()
    expect(plan!.isIntroduction).toBe(true)
    expect(plan!.threatId).toBe('only')
  })
})

describe('createDirector — anti-degenerate guard 1 (no same axis twice running)', () => {
  it('the previous break axes are excluded from the candidate pool', () => {
    const d = makeDirector(SINGLE)
    let s = setPortent(d.state, 'only')
    const p1 = d.tick(s, def({ north: 0, south: 1, east: 1, west: 1 }, 0))!
    s = applyWavePlan(s, p1)
    // Only 'only' is in the pool, and only's counter is 'north', which was
    // the previous wave's axis. The pool is empty after exclusion → fallback
    // path runs. Fallback doesn't enforce portent, but it also doesn't
    // introduce a new threat kind (the only available threat is 'only').
    // We don't set a portent, so this fires via fallback.
    const p2 = d.tick(s, def({ north: 1, south: 1, east: 1, west: 1 }, 1))
    // The fallback picks from all threats; with one threat, it picks 'only'.
    expect(p2).not.toBeNull()
    expect(p2!.threatId).toBe('only')
  })
})

describe('createDirector — anti-degenerate guard 3 (specialist test ~30%)', () => {
  it('specialist test fires ~30% of breaks across many seeds', () => {
    let totalSpecialist = 0
    let totalBreaks = 0
    const threats: ThreatKind[] = [
      { id: 'a', counters: ['x'] },
      { id: 'b', counters: ['x'] },
    ]
    for (let s = 0; s < 50; s++) {
      const d = createDirector({
        threats,
        waves: [],
        cadence: 0,
        specialistProbability: 0.3,
        rng: createPresentRng(s),
      })
      let st = d.state
      for (let t = 0; t < 200; t += 1) {
        st = setPortent(st, 'a'); st = setPortent(st, 'b')
        const p = d.tick(st, def({ x: 0 }, t))
        if (p) {
          totalBreaks++
          if (p.specialist) totalSpecialist++
          st = applyWavePlan(st, p)
        }
      }
    }
    const ratio = totalSpecialist / Math.max(1, totalBreaks)
    expect(ratio).toBeGreaterThan(0.2)
    expect(ratio).toBeLessThan(0.4)
    expect(totalBreaks).toBeGreaterThan(500)
  })
})

describe('createDirector — weighted picks', () => {
  it('a higher weight biases the pick', () => {
    const threats: ThreatKind[] = [
      { id: 'a', counters: ['x'], weight: 0.0001 },
      { id: 'b', counters: ['x'], weight: 1 },
    ]
    const d = createDirector({
      threats,
      waves: [],
      cadence: 0,
      specialistProbability: 0,
      rng: createPresentRng(7),
    })
    let st = d.state
    const counts = new Map<string, number>()
    for (let t = 0; t < 200; t += 1) {
      st = setPortent(st, 'a'); st = setPortent(st, 'b')
      const p = d.tick(st, def({ x: 0 }, t))
      if (p) {
        counts.set(p.threatId, (counts.get(p.threatId) ?? 0) + 1)
        st = applyWavePlan(st, p)
      }
    }
    expect(counts.get('b') ?? 0).toBeGreaterThan(counts.get('a') ?? 0)
  })
})

describe('applyWavePlan', () => {
  it('clears the portent on an introduction (next wave is no longer pre-telegraphed)', () => {
    let s = setPortent(
      { lastWave: null, lastWaveAt: -1, portent: 'x', startedAt: 0, specialistCount: 0, breakCount: 0 },
      'runner',
    )
    s = applyWavePlan(s, {
      threatId: 'runner',
      axes: ['north'],
      specialist: false,
      isIntroduction: true,
      at: 0,
    })
    expect(s.portent).toBeNull()
  })

  it('sets the portent to the picked threat on a non-introduction', () => {
    let s = setPortent(
      { lastWave: null, lastWaveAt: -1, portent: null, startedAt: 0, specialistCount: 0, breakCount: 0 },
      'runner',
    )
    s = applyWavePlan(s, {
      threatId: 'runner',
      axes: ['north'],
      specialist: false,
      isIntroduction: true,
      at: 0,
    })
    const s2 = applyWavePlan(s, {
      threatId: 'runner',
      axes: ['north'],
      specialist: false,
      isIntroduction: false,
      at: 5,
    })
    expect(s2.portent).toBe('runner')
  })

  it('counts specialist and break totals', () => {
    let s: any = { lastWave: null, lastWaveAt: -1, portent: null, startedAt: 0, specialistCount: 0, breakCount: 0 }
    s = applyWavePlan(s, { threatId: 'a', axes: [], specialist: true, isIntroduction: true, at: 0 })
    expect(s.specialistCount).toBe(1)
    expect(s.breakCount).toBe(1)
    s = applyWavePlan(s, { threatId: 'a', axes: [], specialist: false, isIntroduction: false, at: 5 })
    expect(s.specialistCount).toBe(1)
    expect(s.breakCount).toBe(2)
  })
})
