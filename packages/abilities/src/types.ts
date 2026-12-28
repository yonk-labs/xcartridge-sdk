// Ability definitions as DATA, runtime state as plain records. Models the ARPG skill loop and the
// hero-shooter ability and ultimate loop. Deliberately minimal.

/** One resource debit, e.g. { resource: 'mana', amount: 20 }. Abilities may
 *  cost several resources at once (mana + rage, energy + ammo). */
export type ResourceCost = { resource: string; amount: number }

/**
 * What an interrupted windup does with the already-spent costs.
 * - 'none' (default): costs and the charge are lost, so an interrupted cast is a punished cast.
 * - 'full': every spent cost and the charge are refunded.
 * Either way an interrupt never starts the cooldown, because the ability never fired.
 */
export type InterruptRefund = 'none' | 'full'

export type AbilityDef = {
  id: string
  /** Seconds after the ability FIRES before it can be cast again. 0 allowed. */
  cooldown: number
  /** All costs are debited at cast START, not at completion. */
  resourceCosts: ResourceCost[]
  /**
   * Windup seconds before the ability fires (the telegraph). 0 = instant. castProgress() reports how
   * far along it is.
   */
  castTime: number
  /** Limited-use pool that regenerates one charge per regenSeconds while below
   *  max. Omit for unlimited use. */
  charges?: { max: number; regenSeconds: number }
  tags?: string[]
  /**
   * Optional global cooldown: starting a cast locks every ability that shares this group name for
   * `duration` seconds.
   */
  gcd?: { group: string; duration: number }
  interruptRefund?: InterruptRefund
}

/** A windup in flight. `spent` is remembered so a 'full' refund interrupt can
 *  hand back exactly what was debited. */
export type CastInProgress = { abilityId: string; elapsed: number; spent: ResourceCost[] }

/** Mutable per-caster runtime state. The only clock is the dt injected into
 *  tick(); there is no wall clock and no Math.random anywhere in the package. */
export type CasterState = {
  /** abilityId → seconds of cooldown remaining. */
  cooldowns: Record<string, number>
  /** gcd group name → seconds remaining. */
  groupCooldowns: Record<string, number>
  /** abilityId → charges currently available. */
  charges: Record<string, number>
  /** abilityId → seconds accumulated toward the next regenerated charge. */
  chargeRegen: Record<string, number>
  casting: CastInProgress | null
}

/** Resources are the caller's record; this package debits and refunds it in place. */
export type ResourcePool = Record<string, number>

/**
 * Fixed reject reasons. A refusal is a named, testable string, never a silent false. Resource
 * reasons embed the resource name upper-cased: INSUFFICIENT MANA, INSUFFICIENT RAGE, …
 */
export type CastReject =
  | 'CAST IN PROGRESS'
  | 'ON COOLDOWN'
  | 'GLOBAL COOLDOWN'
  | 'NO CHARGES'
  | `INSUFFICIENT ${string}`

export type CastCheck = { ok: true } | { ok: false; reason: CastReject }

export type AbilityEvent =
  | { type: 'castStarted'; abilityId: string }
  /** The ability fires NOW. Only ever emitted live from tick() (or the
   *  instant path inside startCast) — never deferred, never stale. */
  | { type: 'cast'; abilityId: string }
  | { type: 'castInterrupted'; abilityId: string; refunded: boolean }
  | { type: 'chargeRegenerated'; abilityId: string; charges: number }

export type StartResult = { ok: true; events: AbilityEvent[] } | { ok: false; reason: CastReject }
