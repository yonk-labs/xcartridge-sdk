// Stacking buffs and debuffs with turn-boundary decay, like strength, weak and burn in deck
// builders. Output is shaped like ModifierSource (no import), so it feeds strategy-core's
// composeEffects directly.

/** Structurally compatible with strategy-core effects.Modifier + a perStack flag. */
export type StatusModifier = {
  stat: string
  op: 'add' | 'mul' | 'set' | 'max'
  value: number
  /** true → value is multiplied by current stacks when exported. */
  perStack?: boolean
}

export type StackRule = 'add' | 'refresh' | { cap: number }
export type DecayPhase = 'turnStart' | 'turnEnd' | 'never'

export type StatusDef = {
  id: string
  stack: StackRule
  decay: DecayPhase
  mods: StatusModifier[]
}

export type ActiveStatus = { id: string; stacks: number }
