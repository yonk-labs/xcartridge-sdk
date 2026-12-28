// Tier selection depends on campaign progress, never on the player's gear or
// win history. The host supplies a seeded roll and resolves effects by ID.
export const difficulties = ['easy', 'medium', 'hard'] as const
export type Difficulty = (typeof difficulties)[number]
/** Target win rate for each difficulty. */
export const targetWins = { easy: 0.8, medium: 0.6, hard: 0.2 } as const
export type Kit = {
  health: number
  equipment: readonly string[]
  skills: readonly string[]
}
export type Tier = {
  at: number
  boss: Kit
  veteran: Kit
  elite: Kit
  veteranShare: number
  eliteShare: number
}
export type Pressure = {
  health: number
  damage: number
  frequency: number
  promotion: number
}
const basic: Kit = {
  health: 1,
  equipment: Object.freeze([]),
  skills: Object.freeze([]),
}
const positive = (n: number) => Number.isFinite(n) && n > 0
const fraction = (n: number) => Number.isFinite(n) && n >= 0 && n <= 1
/** Validates tier and difficulty tables and returns a function that resolves one encounter's rank, stats and pressure from progress, difficulty and a roll. */
export function opponentCurve(
  tiers: readonly Tier[],
  levels: Record<Difficulty, Pressure>,
) {
  const rows = structuredClone(tiers),
    scale = structuredClone(levels)
  if (!rows.length || rows[0].at !== 0) throw Error('Expected initial tier')
  for (const [i, t] of rows.entries()) {
    if (
      !Number.isSafeInteger(t.at) ||
      (i > 0 && t.at <= rows[i - 1].at) ||
      !fraction(t.veteranShare) ||
      !fraction(t.eliteShare) ||
      t.veteranShare + t.eliteShare > 1
    )
      throw Error('Invalid opponent tier')
    for (const k of [t.boss, t.veteran, t.elite]) {
      if (!positive(k.health)) throw Error('Invalid health')
      for (const list of [k.equipment, k.skills]) {
        if (
          !Array.isArray(list) ||
          list.some((id) => typeof id !== 'string' || !id.trim()) ||
          new Set(list).size !== list.length
        )
          throw Error('Invalid kit')
        Object.freeze(list)
      }
    }
  }
  for (const d of difficulties) {
    const v = scale[d]
    if (
      !v ||
      ![v.health, v.damage, v.frequency, v.promotion].every(positive) ||
      rows.some((r) => v.promotion * (r.veteranShare + r.eliteShare) > 1)
    )
      throw Error('Invalid pressure')
  }
  return (progress: number, difficulty: Difficulty, roll: number | 'boss') => {
    if (
      !Number.isSafeInteger(progress) ||
      progress < 0 ||
      !difficulties.includes(difficulty) ||
      (roll !== 'boss' && (!fraction(roll) || roll === 1))
    )
      throw Error('Invalid encounter')
    let t = rows[0]
    for (const row of rows) {
      if (row.at > progress) break
      t = row
    }
    const p = scale[difficulty]
    const rank =
      roll === 'boss'
        ? 'boss'
        : roll < t.eliteShare * p.promotion
          ? 'elite'
          : roll < (t.eliteShare + t.veteranShare) * p.promotion
            ? 'veteran'
            : 'regular'
    const k = rank === 'regular' ? basic : t[rank]
    return {
      ...k,
      rank,
      at: t.at,
      health: k.health * p.health,
      damage: p.damage,
      frequency: p.frequency,
    }
  }
}
export type WinTrial = {
  id: string
  easy: boolean
  medium: boolean
  hard: boolean
}
// Supply one row per independently seeded attempt. Reject missing outcomes,
// duplicate cases and small samples instead of silently dropping bad runs.
export function assessDifficulty(
  trials: readonly WinTrial[],
  tolerance = 0.05,
  minSamples = 100,
  targets: Record<Difficulty, number> = targetWins,
) {
  if (
    !Array.isArray(trials) ||
    !trials.length ||
    !fraction(tolerance) ||
    !Number.isSafeInteger(minSamples) ||
    minSamples < 1 ||
    !difficulties.every((k) => fraction(targets[k])) ||
    !(targets.easy > targets.medium && targets.medium > targets.hard)
  )
    throw Error('Invalid difficulty audit')
  const ids = new Set<string>()
  for (const t of trials) {
    if (
      !t ||
      typeof t.id !== 'string' ||
      !t.id.trim() ||
      ids.has(t.id) ||
      !difficulties.every((d) => typeof t[d] === 'boolean')
    )
      throw Error('Duplicate or incomplete trial')
    ids.add(t.id)
  }
  const n = trials.length
  const rows = difficulties.map((d) => {
    const wins = trials.filter((t) => t[d]).length
    const rate = wins / n,
      target = targets[d]
    const z = 1.96,
      den = 1 + (z * z) / n,
      mid = (rate + (z * z) / (2 * n)) / den,
      half = (z * Math.sqrt((rate * (1 - rate) + (z * z) / (4 * n)) / n)) / den
    return {
      difficulty: d,
      wins,
      attempts: n,
      rate,
      target,
      interval95: [Math.max(0, mid - half), Math.min(1, mid + half)],
      pass: n >= minSamples && Math.abs(rate - target) <= tolerance + 1e-12,
    }
  })
  return {
    metricGate:
      rows.every((r) => r.pass) &&
      rows[0].rate > rows[1].rate &&
      rows[1].rate > rows[2].rate,
    rows,
  }
}
