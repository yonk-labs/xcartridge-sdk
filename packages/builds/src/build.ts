import type { ModifierSource } from '../../strategy-core/src/effects.js'
import type { BuildSource, BuildState } from './types.js'

const index = (defs: BuildSource[]): Record<string, BuildSource> =>
  Object.fromEntries(defs.map(d => [d.id, d]))

const lookup = (defs: BuildSource[], id: string): BuildSource => {
  const def = index(defs)[id]
  if (!def) throw new Error(`builds: unknown source "${id}"`)
  return def
}

/** Returns a build with nothing acquired. */
export const emptyBuild = (): BuildState => ({ acquired: [], stacks: {} })

/** False once a source is at its maxStacks. Offer generation filters on this. */
export const canAcquire = (state: BuildState, id: string, defs: BuildSource[]): boolean => {
  const def = lookup(defs, id)
  return def.maxStacks === undefined || (state.stacks[id] ?? 0) < def.maxStacks
}

/** Add one source. Returns a NEW state, or the SAME state (identity-equal) when the
 *  source is already at maxStacks — check canAcquire first if you need to branch. */
export const acquire = (state: BuildState, id: string, defs: BuildSource[]): BuildState => {
  if (!canAcquire(state, id, defs)) return state
  return {
    acquired: [...state.acquired, id],
    stacks: { ...state.stacks, [id]: (state.stacks[id] ?? 0) + 1 },
  }
}

/**
 * Acquired sources as named modifier bundles, in acquisition order.
 * Feed straight to strategy-core's composeEffects. Same shape as perkModifiers in
 * packages/progression.
 */
export const buildModifiers = (defs: BuildSource[], state: BuildState): ModifierSource[] => {
  const by = index(defs)
  return state.acquired.map(id => {
    const def = by[id]
    if (!def) throw new Error(`builds: unknown source "${id}"`)
    return { source: def.id, mods: def.mods }
  })
}
