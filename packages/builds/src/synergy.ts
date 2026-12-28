import type { ModifierSource } from '../../strategy-core/src/effects.js'
import type { BuildSource, BuildState, SetBonus } from './types.js'

/** Tag counts across ALL acquired sources regardless of kind — a fire card and a fire
 *  relic advance the same threshold. Duplicates count each time they were acquired. */
export const tagCounts = (defs: BuildSource[], state: BuildState): Record<string, number> => {
  const by = Object.fromEntries(defs.map(d => [d.id, d]))
  const out: Record<string, number> = {}
  for (const id of state.acquired) {
    const def = by[id]
    if (!def) throw new Error(`builds: unknown source "${id}"`)
    for (const tag of def.tags) out[tag] = (out[tag] ?? 0) + 1
  }
  return out
}

/** Bonuses whose tag threshold is met, in declaration order. */
export const activeBonuses = (
  defs: BuildSource[],
  state: BuildState,
  bonuses: SetBonus[],
): SetBonus[] => {
  const counts = tagCounts(defs, state)
  return bonuses.filter(b => (counts[b.tag] ?? 0) >= b.atLeast)
}

/** Active bonuses as modifier sources. Append AFTER buildModifiers when composing —
 *  set bonuses should see the stats the individual sources already produced. */
export const bonusModifiers = (
  defs: BuildSource[],
  state: BuildState,
  bonuses: SetBonus[],
): ModifierSource[] =>
  activeBonuses(defs, state, bonuses).map(b => ({ source: b.id, mods: b.mods }))

/**
 * Content check, not a hot path: run it in a test over your real pool. A bonus on a mistyped tag
 * is invisible at runtime because it never fires, so this is a separate validator.
 */
export const validateBonuses = (
  defs: BuildSource[],
  bonuses: SetBonus[],
): { valid: boolean; errors: string[] } => {
  const known = new Set(defs.flatMap(d => d.tags))
  const errors: string[] = []
  for (const b of bonuses) {
    if (b.atLeast < 1) errors.push(`builds: bonus "${b.id}" has atLeast ${b.atLeast}, must be >= 1`)
    if (!known.has(b.tag))
      errors.push(`builds: bonus "${b.id}" requires tag "${b.tag}", which no source carries`)
  }
  return { valid: errors.length === 0, errors }
}
