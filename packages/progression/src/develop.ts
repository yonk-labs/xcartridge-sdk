import type { DevelopConfig } from './types.js'

/**
 * One development step (a season, a year): attributes grow toward potential
 * before peakAge, decline at/after it. Pure; pass rng only if you want noise.
 * Values are unrounded — round at the display edge, not in the sim.
 */
export const develop = (
  attrs: Record<string, number>,
  potential: Record<string, number>,
  age: number,
  cfg: DevelopConfig,
  rng?: () => number,
): Record<string, number> => {
  if (cfg.growth < 0 || cfg.decline < 0 || (cfg.noise ?? 0) < 0) {
    throw new Error('progression: growth/decline/noise must be >= 0')
  }
  const jitter = (): number => (cfg.noise && rng ? 1 + cfg.noise * (2 * rng() - 1) : 1)
  const out: Record<string, number> = {}
  for (const [stat, cur] of Object.entries(attrs)) {
    if (age >= cfg.peakAge) {
      out[stat] = Math.max(0, cur * (1 - cfg.decline * jitter()))
    } else {
      const pot = potential[stat] ?? cur
      const grown = cur + Math.max(0, pot - cur) * cfg.growth * jitter()
      out[stat] = Math.min(Math.max(pot, cur), grown)
    }
  }
  return out
}
