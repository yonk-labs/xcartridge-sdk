// Per-entity progression: the EARNED half (xp, levels, then perks or traits) and the DRIFTED half
// (age and potential development curves, as used in roster sims). Both pure.
//
// Structurally compatible with strategy-core effects.Modifier, with no import.

/** Structurally compatible with strategy-core effects.Modifier — no import. */
export type PerkModifier = { stat: string; op: 'add' | 'mul' | 'set' | 'max'; value: number }

export type PerkDef = {
  id: string
  minLevel?: number
  requires?: string[]
  mods: PerkModifier[]
}

export type XpState = { xp: number; level: number }

export type DevelopConfig = {
  peakAge: number
  /** Fraction of (potential − current) gained per develop() call before peak. */
  growth: number
  /** Fraction of current lost per develop() call at/after peak. */
  decline: number
  /** Optional ± jitter amplitude on each delta (0.2 → ±20%), sampled via rng. */
  noise?: number
}
