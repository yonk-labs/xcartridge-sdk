import { describe, expect, it } from 'vitest'
import { computeDemand, defaultMigration, migration, type DemandStats } from './demand.js'

const stats = (over: Partial<DemandStats>): DemandStats => ({
  population: 100,
  housingCapacity: 100,
  jobCapacity: 50,
  workforce: 50,
  serviceCoveragePct: 100,
  happiness: 50,
  ...over,
})

describe('computeDemand', () => {
  it('a fully zeroed city is the sandbox case: all meters read 100', () => {
    const zero: DemandStats = {
      population: 0, housingCapacity: 0, jobCapacity: 0,
      workforce: 0, serviceCoveragePct: 0, happiness: 50,
    }
    expect(computeDemand(zero)).toEqual({ r: 100, c: 100, i: 100 })
  })

  it('a housing shortage pulls R up; a glut plus misery pushes it negative', () => {
    const shortage = computeDemand(stats({ population: 150, housingCapacity: 100, happiness: 80 }))
    expect(shortage.r).toBeGreaterThan(50)
    const glut = computeDemand(stats({ population: 10, housingCapacity: 100, happiness: 20 }))
    expect(glut.r).toBeLessThan(0)
  })

  it('unemployment is unmet industrial demand — idle workers pull I up', () => {
    const employed = computeDemand(stats({ jobCapacity: 50, workforce: 50 }))
    const idle = computeDemand(stats({ jobCapacity: 10, workforce: 100 }))
    expect(idle.i).toBeGreaterThan(employed.i)
    expect(idle.i).toBe(80) // 30 + clamp(90 → 50) — the clamp holds at the cap
  })

  it('commerce follows people: C rises with population per commercial job', () => {
    const village = computeDemand(stats({ population: 25, jobCapacity: 50 }))
    const city = computeDemand(stats({ population: 200, jobCapacity: 50 }))
    expect(city.c).toBeGreaterThan(village.c)
  })
})

describe('migration — the gate', () => {
  it('zero jobs means zero immigration, no matter how good housing and happiness look', () => {
    // Housing crisis (gap clamps at +50), booming happiness 80, R-demand
    // positive — and NOT ONE migrant arrives, because there is no work.
    const s = stats({ population: 100, housingCapacity: 50, jobCapacity: 0, workforce: 0, happiness: 80 })
    const d = computeDemand(s)
    expect(d.r).toBeGreaterThan(0) // demand alone is not sufficient…
    expect(migration(s, d)).toBe(0) // …the jobs gate stays shut
  })

  it('the same city WITH jobs opens the gate and grows', () => {
    const s = stats({ population: 100, housingCapacity: 50, jobCapacity: 20, workforce: 0, happiness: 80 })
    const d = computeDemand(s)
    expect(migration(s, d)).toBe(2) // trunc(max(100,50) × 1‰ × 20 happiness pts)
  })

  it('a founding trickle: even from population zero, an open gate admits at least one migrant', () => {
    const s = stats({ population: 0, housingCapacity: 100, jobCapacity: 100, workforce: 0, happiness: 70 })
    const d = computeDemand(s)
    expect(migration(s, d)).toBe(1) // trunc(50 × 10/1000) = 0 → at least one
  })

  it('misery leaves with no gate: happiness ≤ 40 bleeds people regardless of jobs', () => {
    const s = stats({ happiness: 30, jobCapacity: 100 })
    const d = computeDemand(s)
    expect(migration(s, d)).toBeLessThan(0)
  })

  it('exodus is bounded — a city cannot lose more people than it has', () => {
    const s = stats({ population: 1, happiness: 0 })
    const d = computeDemand(s)
    expect(migration(s, d)).toBe(-1) // at least one leaves, but never two
    expect(migration(stats({ population: 3, happiness: 0 }), computeDemand(stats({ population: 3, happiness: 0 })))).toBe(-1)
  })

  it('between the thresholds the city holds steady', () => {
    const s = stats({ happiness: 50 })
    expect(migration(s, computeDemand(s))).toBe(0)
    expect(defaultMigration).toEqual({ growthHappiness: 60, declineHappiness: 40, perMillePerPoint: 1 })
  })
})
