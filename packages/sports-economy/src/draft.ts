// Draft — rookie class generation (seeded, skewed: few stars, many bodies),
// draft order from standings (worst-first; lottery variant with configurable
// odds), and picks as first-class tradeable assets.

import { type Rng, randInt } from '../../common/src/rng.js'
import { type DraftPick, type Player } from './types.js'

export type RookieClassOpts = {
  count: number
  /** Rookie age range, inclusive. Default [19, 23]. */
  ageRange?: [number, number]
  positions?: string[]
  /** Id prefix; ids are `${prefix}${i}` (i 1-based, stable for a given seed). */
  idPrefix?: string
}

/**
 * A rookie class, best-first (sorted by potential, id-ascending tiebreak, so
 * scouting the class is deterministic even before any rng touch). Rating
 * distribution is right-skewed: rng()² keeps most rookies mediocre.
 */
export const generateRookieClass = (rng: Rng, opts: RookieClassOpts): Player[] => {
  const [loAge, hiAge] = opts.ageRange ?? [19, 23]
  const prefix = opts.idPrefix ?? 'rookie-'
  const out: Player[] = []
  for (let i = 0; i < opts.count; i++) {
    const potential = Math.round(30 + rng() * rng() * 70) // 30..100, skewed low
    const rating = Math.max(10, Math.round(potential * (0.4 + rng() * 0.4))) // 40..80% of ceiling
    const p: Player = {
      id: `${prefix}${i + 1}`,
      name: `Rookie ${i + 1}`,
      age: randInt(rng, loAge, hiAge),
      rating,
      potential,
    }
    if (opts.positions?.length) p.position = opts.positions[i % opts.positions.length]
    out.push(p)
  }
  return out.sort((a, b) => b.potential - a.potential || (a.id < b.id ? -1 : 1))
}

/**
 * Minimal view of a standings table: anything with an id, ordered best-first (for example the
 * output of `table()` in packages/standings).
 */
export type TableView = ReadonlyArray<{ id: string }>

/** Classic draft order: the standings inverted, worst team picks first. */
export const draftOrder = (table: TableView): string[] => table.map(r => r.id).reverse()

export type LotteryOpts = {
  /** How many of the worst teams enter the lottery. Default: all teams. */
  teams?: number
  /**
   * Weight for each lottery slot, worst-first (e.g. NBA-style
   * [250, 199, 156, …]). Normalized internally; defaults to a linear
   * falloff (worst gets N, next N−1, …). Drawn WITHOUT replacement, so the
   * full lottery order honors the odds distribution marginally.
   */
  odds?: number[]
}

/**
 * Lottery order: the worst `teams` are drawn weighted-without-replacement for
 * the top picks; everyone below the lottery line keeps worst-first order.
 * Deterministic for a given rng.
 */
export const lotteryOrder = (rng: Rng, table: TableView, opts: LotteryOpts = {}): string[] => {
  const worstFirst = draftOrder(table)
  const n = Math.min(opts.teams ?? worstFirst.length, worstFirst.length)
  const pool = worstFirst.slice(0, n)
  const rest = worstFirst.slice(n)
  const weights = opts.odds
    ? pool.map((_, i) => opts.odds![i] ?? 0)
    : pool.map((_, i) => n - i) // linear: worst n, next n−1, …
  if (weights.some(w => w < 0) || weights.every(w => w === 0)) {
    throw new Error('lotteryOrder: odds must be non-negative with at least one positive weight')
  }
  const order: string[] = []
  const alive = pool.map((id, i) => ({ id, w: weights[i] }))
  while (alive.length) {
    const total = alive.reduce((s, e) => s + e.w, 0)
    let roll = rng() * total
    let idx = alive.length - 1
    for (let i = 0; i < alive.length; i++) {
      roll -= alive[i].w
      if (roll < 0) { idx = i; break }
    }
    order.push(alive[idx].id)
    alive.splice(idx, 1)
  }
  return [...order, ...rest]
}

/** Every team's full slate of picks for a draft: `rounds` rounds × every team. */
export const makeDraftPicks = (teamIds: string[], year: number, rounds: number): DraftPick[] => {
  const out: DraftPick[] = []
  for (let round = 1; round <= rounds; round++) {
    for (const team of teamIds) out.push({ year, round, originalTeam: team, owner: team })
  }
  return out
}

/** Rough asset value of a pick: early rounds are worth exponentially more. */
export const valuePick = (pick: DraftPick, opts: { firstRoundValue?: number; falloff?: number } = {}): number => {
  const base = opts.firstRoundValue ?? 30
  const falloff = opts.falloff ?? 0.5
  return base * Math.pow(falloff, pick.round - 1)
}
