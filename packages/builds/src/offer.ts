import type { Rng } from '../../common/src/rng.js'
import { canAcquire } from './build.js'
import { tagCounts } from './synergy.js'
import type { BuildSource, BuildState } from './types.js'

export type OfferOpts = {
  /** Base weight per candidate, before bias. Default 1 (uniform). */
  weight?: (src: BuildSource) => number
  /** Weight multiplier given the build's current tag counts. Default 1.
   *  Build-toward: boost shared tags. Build-away: boost unshared ones.
   *  Return 0 to exclude a candidate outright. No policy is baked in here. */
  bias?: (src: BuildSource, tags: Record<string, number>) => number
}

/**
 * Weighted sample WITHOUT replacement from `pool`, skipping anything already at its maxStacks.
 * Deterministic for a given rng. Returns fewer than `count` when the eligible pool is smaller, or
 * when every remaining candidate has zero weight.
 *
 * `pool` doubles as the def list, so it must contain defs for everything in `state.acquired`
 * (throws otherwise).
 *
 * Takes plain sources rather than card definitions, so a relic does not have to be written as a
 * card to be offered.
 */
export const offerChoices = (
  pool: BuildSource[],
  state: BuildState,
  count: number,
  rng: Rng,
  opts: OfferOpts = {},
): BuildSource[] => {
  const tags = tagCounts(pool, state)
  const available = pool.filter(s => canAcquire(state, s.id, pool))
  // Each factor is clamped on its own BEFORE multiplying. Otherwise two negative hooks multiply to a
  // positive weight and bring back a candidate the caller meant to exclude.
  const weightOf = (s: BuildSource): number =>
    Math.max(0, opts.weight?.(s) ?? 1) * Math.max(0, opts.bias?.(s, tags) ?? 1)

  const out: BuildSource[] = []
  while (out.length < count && available.length > 0) {
    const weights = available.map(weightOf)
    const total = weights.reduce((a, b) => a + b, 0)
    if (total <= 0) break
    let roll = rng() * total
    let i = 0
    while (i < available.length - 1 && roll >= weights[i]!) {
      roll -= weights[i]!
      i++
    }
    out.push(available[i]!)
    available.splice(i, 1)
  }
  return out
}
