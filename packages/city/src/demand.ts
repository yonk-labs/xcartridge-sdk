// RCI demand meters and the immigration gate. Demand is derived from the city's REAL ratios:
// housing vs population, jobs vs workforce, services, happiness. Growth is gated: migrants arrive
// only when residential demand is positive, JOBS EXIST (zero jobs means zero immigration, since
// nobody moves to a city with no work) and happiness clears the threshold. Below the decline
// threshold the city loses people. Deterministic integer math.

export type Rci = { r: number; c: number; i: number }

/** Everything the meters read. Capacities are sums over the city's buildings
 *  (housing = Σ housingPerLevel*level, jobs likewise); the meters never look at
 *  tiles directly, so a statistical/aggregate caller can feed the same shape. */
export type DemandStats = {
  population: number
  housingCapacity: number
  jobCapacity: number
  workforce: number
  /** Effective service coverage 0..100 (from services.ts — capacity-adjusted). */
  serviceCoveragePct: number
  happiness: number
}

const clamp = (v: number, lo: number, hi: number): number => (v < lo ? lo : v > hi ? hi : v)

/**
 * City-wide R/C/I pressure, each -100..100: a base pull, corrected by shortage and surplus ratios,
 * then clamped. A fully zeroed city is the sandbox case: everything reads 100 so it develops freely.
 * Real cities start inhabited.
 */
export const computeDemand = (s: DemandStats): Rci => {
  if (s.population === 0 && s.housingCapacity === 0 && s.jobCapacity === 0)
    return { r: 100, c: 100, i: 100 }
  const housingGap = clamp(s.population - s.housingCapacity, -50, 50)
  const jobSurplus = clamp(Math.trunc((s.jobCapacity - s.workforce) / 2), -40, 40)
  const unemployment = Math.max(0, s.workforce - s.jobCapacity)
  return {
    // Housing shortage pulls; spare jobs pull; happiness pulls. A housing GLUT
    // or job shortage pushes negative.
    r: clamp(35 + housingGap + jobSurplus + (s.happiness - 50), -100, 100),
    // Commerce follows people: demand rises with population per commercial unit
    // of jobs, and with unemployment (people start shops when firms won't hire).
    c: clamp(50 + clamp(Math.trunc(s.population / 25), 0, 50) - Math.trunc(s.jobCapacity / 10) + (unemployment > 0 ? 20 : 0), -100, 100),
    // Industry follows the workforce: idle workers are unmet industrial demand.
    i: clamp(30 + clamp(unemployment, -50, 50) + (s.serviceCoveragePct < 50 ? 10 : 0), -100, 100),
  }
}

export type MigrationTuning = {
  /** Happiness >= this admits immigration. */
  growthHappiness: number
  /** Happiness <= this drives emigration. */
  declineHappiness: number
  /** Per-mille of population moved per happiness point past the threshold. */
  perMillePerPoint: number
}

/** Default happiness thresholds and rate for migration. */
export const defaultMigration: MigrationTuning = {
  growthHappiness: 60,
  declineHappiness: 40,
  perMillePerPoint: 1,
}

const atLeastOne = (n: number): number => (n > 0 ? n : 1)

/** Net migration this tick (positive = arrivals, negative = departures).
 *  THE GATE: zero jobs → zero immigration, no matter how good housing and
 *  happiness look — demand is necessary but not sufficient. Emigration has no
 *  such gate: misery leaves regardless. Bounded so a city can't lose people it
 *  doesn't have. */
export const migration = (
  s: DemandStats,
  demand: Rci,
  tuning: MigrationTuning = defaultMigration,
): number => {
  const gateOpen = demand.r > 0 && s.jobCapacity > 0 && s.happiness >= tuning.growthHappiness
  if (gateOpen) {
    const base = Math.max(s.population, 50) // a founding trickle even from zero
    return atLeastOne(Math.trunc((base * tuning.perMillePerPoint * (s.happiness - tuning.growthHappiness)) / 1000))
  }
  if (s.population > 0 && s.happiness <= tuning.declineHappiness) {
    const leaving = atLeastOne(
      Math.trunc((s.population * tuning.perMillePerPoint * (tuning.declineHappiness - s.happiness)) / 1000),
    )
    return -Math.min(leaving, s.population)
  }
  return 0
}
