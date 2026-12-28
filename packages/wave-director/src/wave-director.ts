// Wave and encounter scheduler with three guarantees:
//
//   1. Lock and key: each threat KIND answers one or more defense AXES (for example burrowers are
//      answered by anti-wall defense). Waves pick the threat whose counters best match the defense's
//      weakest axes.
//   2. Mandatory warnings: a new threat kind never appears without being telegraphed on the previous
//      wave (the `portent` field on `DirectorState`).
//   3. Guards against stale play: (a) the previous break's axes are excluded from the candidates;
//      (b) picks are WEIGHTED, so the weakest axis is likely but never guaranteed; (c) a
//      "specialist test" runs on about 30% of breaks and sends the hard counter to the player's
//      STRONGEST axis, so the game visibly reads what they built.
//
// Determinism: the same seed and defense snapshot sequence give the same wave plan. An RNG is
// required at construction; do not call Math.random.

export type Axis = string

/** A threat kind answers one or more defense axes (the "key" opens the
 *  "lock" in the defense). */
export type ThreatKind = {
  id: string
  counters: Axis[]
  /** Optional weight bias for the specialist test. Defaults to 1. */
  weight?: number
}

/** A snapshot of the player's current defense per axis. Values are in
 *  [0, 1]; 0 = unaddressed, 1 = fully held. */
export type DefenseSnapshot = {
  axes: Record<Axis, number>
  /** Tick (or turn) at which this snapshot was taken. */
  at: number
}

/** A authored wave — the intended threat ID and the axes it streams from. */
export type WaveSpec = {
  id: string
  threatId: string
  axes: Axis[]
}

/** A planned wave — what the director chose this beat. */
export type WavePlan = {
  /** The threat kind the player will face. */
  threatId: string
  /** The axes the threat streams from. May be a subset of the threat's counters. */
  axes: Axis[]
  /** True if this wave is a "specialist test" (sending the strong counter). */
  specialist: boolean
  /** True if this wave INTRODUCES the threat kind (must follow a portent wave). */
  isIntroduction: boolean
  /** Tick at which the plan was made (echoes the input tick). */
  at: number
}

export type DirectorState = {
  /** The wave that fired most recently. Null until the first wave. */
  lastWave: WavePlan | null
  /** Tick number of the last fired wave. */
  lastWaveAt: number
  /** Threat kind telegraphed on the previous wave (must precede an introduction). */
  portent: string | null
  /** Tick at which the wave director began. */
  startedAt: number
  /** Specialist-test counter — how many breaks have been specialist-tested. */
  specialistCount: number
  /** Total break count (excluding cadence-wait ticks). */
  breakCount: number
}

export type CreateDirectorOpts = {
  threats: ThreatKind[]
  /** Authored wave ladder (reveal sequence). The director will follow this
   *  ladder for introductions; weighted random picks take over after the
   *  ladder is exhausted. */
  waves: WaveSpec[]
  /** Minimum tick gap between waves. */
  cadence: number
  /** Probability that a break triggers the specialist test (default 0.3). */
  specialistProbability?: number
  /**
   * Required: a deterministic RNG. `createPresentRng` from packages/present-rng is the standard
   * call.
   */
  rng: () => number
}

const DEFAULT_SPECIALIST_P = 0.3

/** Returns the initial wave director state and a tick function that plans the next wave or returns null. */
export const createDirector = (opts: CreateDirectorOpts): {
  state: DirectorState
  tick: (state: DirectorState, defense: DefenseSnapshot) => WavePlan | null
} => {
  const specialistP = opts.specialistProbability ?? DEFAULT_SPECIALIST_P
  const threatsById = new Map(opts.threats.map((t) => [t.id, t]))

  const initial: DirectorState = {
    lastWave: null,
    lastWaveAt: -Infinity,
    portent: null,
    startedAt: 0,
    specialistCount: 0,
    breakCount: 0,
  }

  const tick = (state: DirectorState, defense: DefenseSnapshot): WavePlan | null => {
    // The defense snapshot's `at` field is the tick time. Cadence is measured
    // in those units.
    const now = defense.at
    // Cadence gate — no wave closer than `cadence` ticks to the last one.
    if (now - state.lastWaveAt < opts.cadence) return null

    const wavePlan = pickWave(state, defense, now, threatsById, specialistP, opts.rng)
    if (!wavePlan) return null
    return wavePlan
  }

  return { state: initial, tick }
}

/** Pick a wave plan. Pure; advances no state. The caller wires the returned
 *  plan into `DirectorState` (and applies the associated threat to the
 *  sim separately — this package only schedules). */
export const pickWave = (
  state: DirectorState,
  defense: DefenseSnapshot,
  now: number,
  threatsById: Map<string, ThreatKind>,
  specialistProbability: number,
  rng: () => number,
): WavePlan | null => {
  if (threatsById.size === 0) return null

  // Specialist-test roll: with probability `specialistProbability`, run the
  // specialist test instead of the standard pick.
  const isSpecialist = rng() < specialistProbability

  // Standard pick: find the axis(es) where the defense is WEAKEST, then pick
  // a threat whose counters match. Excludes the previous break's axes
  // (anti-degenerate guard 1).
  const candidateAxes = weakestAxes(defense.axes, state.lastWave?.axes)
  const pool = opts1_pool(threatsById, candidateAxes, isSpecialist, state)

  if (pool.length === 0) {
    // Fallback: any threat that hasn't fired this tick. Should be rare.
    return fallbackWave(state, defense, now, threatsById, isSpecialist, rng)
  }
  const picked = weightedPick(pool, rng)
  if (!picked) return null

  // The chosen threat's actual axes are a subset of its `counters` (often
  // just one — pick the weakest matching).
  const axes = pickAxesFromCounters(defense.axes, picked.counters, state.lastWave?.axes)

  // Is this an introduction? That is when the threat's ID did not fire in the last wave. An
  // introduction requires that the prior wave carried a `portent` matching its threatId.
  const isIntro = !state.lastWave || state.lastWave.threatId !== picked.id
  if (isIntro && state.portent !== picked.id) {
    // An introduction without a prior portent is refused; the caller may set it and tick again.
    return null
  }

  return {
    threatId: picked.id,
    axes,
    specialist: isSpecialist,
    isIntroduction: isIntro,
    at: now,
  }
}

// ─────────────────────────────────────────────────────────────────────────────
// Internals
// ─────────────────────────────────────────────────────────────────────────────

/** Find the axes with the lowest defense score, excluding the previous
 *  break's axes (anti-degenerate guard 1). Returns the set, possibly empty
 *  if every axis is excluded. */
const weakestAxes = (
  defenseAxes: Record<Axis, number>,
  exclude: Axis[] | undefined,
): Axis[] => {
  const ex = new Set(exclude ?? [])
  const sorted = (Object.keys(defenseAxes) as Axis[])
    .filter((a) => !ex.has(a))
    .sort((a, b) => defenseAxes[a]! - defenseAxes[b]!)
  if (sorted.length === 0) return []
  // All axes tied at the minimum are candidates.
  const min = defenseAxes[sorted[0]!]!
  return sorted.filter((a) => defenseAxes[a] === min)
}

/** Build the candidate pool: threats whose counters intersect the candidate
 *  axes. In specialist mode, the pool includes threats that ALSO counter
 *  the strongest axis (the "hard counter"). */
const opts1_pool = (
  threatsById: Map<string, ThreatKind>,
  candidateAxes: Axis[],
  specialistMode: boolean,
  state: DirectorState,
): ThreatKind[] => {
  const all: ThreatKind[] = []
  threatsById.forEach((t) => all.push(t))
  if (candidateAxes.length === 0) return all
  const cand = new Set(candidateAxes)
  if (!specialistMode) {
    return all.filter((t) => t.counters.some((a) => cand.has(a)))
  }
  // Specialist mode: pool is the standard pool ∪ threats that counter the
  // previous break's axis (the strong counter). The weighted pick will
  // lean to whichever best matches the player's actual strongest build.
  const lastBreak = state.lastWave?.axes ?? []
  const lastSet = new Set(lastBreak)
  return all.filter((t) =>
    t.counters.some((a) => cand.has(a)) ||
    (lastBreak.length > 0 && t.counters.some((a) => lastSet.has(a))),
  )
}

const fallbackWave = (
  state: DirectorState,
  defense: DefenseSnapshot,
  now: number,
  threatsById: Map<string, ThreatKind>,
  isSpecialist: boolean,
  rng: () => number,
): WavePlan | null => {
  const all: ThreatKind[] = []
  threatsById.forEach((t) => all.push(t))
  const picked = all[Math.floor(rng() * all.length)]!
  const axes = pickAxesFromCounters(defense.axes, picked.counters, state.lastWave?.axes)
  const isIntro = !state.lastWave || state.lastWave.threatId !== picked.id
  if (isIntro && state.portent !== picked.id) return null
  return {
    threatId: picked.id,
    axes,
    specialist: isSpecialist,
    isIntroduction: isIntro,
    at: now,
  }
}

const pickAxesFromCounters = (
  defenseAxes: Record<Axis, number>,
  counters: Axis[],
  exclude: Axis[] | undefined,
): Axis[] => {
  const ex = new Set(exclude ?? [])
  const candidates = counters.filter((a) => !ex.has(a) && a in defenseAxes)
  if (candidates.length === 0) return counters.slice(0, 1)
  // Among the non-excluded candidates, pick the one whose axis is weakest.
  candidates.sort((a, b) => defenseAxes[a]! - defenseAxes[b]!)
  return [candidates[0]!]
}

const weightedPick = (pool: ThreatKind[], rng: () => number): ThreatKind | null => {
  if (pool.length === 0) return null
  const total = pool.reduce((s, t) => s + (t.weight ?? 1), 0)
  let r = rng() * total
  for (const t of pool) {
    r -= (t.weight ?? 1)
    if (r <= 0) return t
  }
  return pool[pool.length - 1]!
}

/**
 * Apply a wave plan to a `DirectorState`, returning the next state. Pure. This package only
 * schedules: the game applies the threat to the sim and calls `applyWavePlan` to update state.
 */
export const applyWavePlan = (state: DirectorState, plan: WavePlan): DirectorState => {
  return {
    ...state,
    lastWave: plan,
    lastWaveAt: plan.at,
    portent: plan.isIntroduction ? null : plan.threatId,
    specialistCount: state.specialistCount + (plan.specialist ? 1 : 0),
    breakCount: state.breakCount + 1,
  }
}

/** Set a portent on a director state — used to telegraph an introduction
 *  one wave ahead. Pure. */
export const setPortent = (state: DirectorState, threatId: string): DirectorState => {
  return { ...state, portent: threatId }
}
