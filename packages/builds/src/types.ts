// Build-crafting data model. Source-agnostic ON PURPOSE: a card, a relic, a boon and a weapon
// upgrade are the same thing to a build layer, an identified bundle of tags and modifiers.
// packages/deck owns pile mechanics; this package owns what modifies you and what tags you carry.
// One model means a fire CARD and a fire RELIC advance the same set-bonus threshold.

import type { Modifier } from '../../strategy-core/src/effects.js'

/** Anything acquirable during a run. `kind` is a game-defined string —
 *  'relic' | 'card' | 'boon' | 'weapon' | whatever your game calls it. */
export type BuildSource = {
  id: string
  kind: string
  tags: string[]
  rarity?: string
  mods: Modifier[]
  /** Stack cap. Absent = unlimited. */
  maxStacks?: number
}

/** Run-scoped build. `acquired` keeps ORDER (composeEffects folds sources in order,
 *  so a ×2 taken before a +5 gives (base×2)+5); `stacks` is the per-id count. */
export type BuildState = {
  acquired: string[]
  stacks: Record<string, number>
}

/** "3+ fire sources ⇒ these mods." Counted across every kind. */
export type SetBonus = {
  id: string
  tag: string
  atLeast: number
  mods: Modifier[]
}
