// Shared types for packages/meta-economy. Everything here is plain
// serializable data: the hub state JSON-round-trips unchanged, which is what
// makes it save-load composable. Currency bags reuse strategy-core's ledger
// Bag shape (Partial<Record<K, number>>) — same shape, no adapter.

import { type Bag } from '../../strategy-core/src/ledger.js'

export type { Bag }

/**
 * What one finished run hands back to the hub. Awarded on ANY run end, deaths included; the run
 * state is gone and this is all that carries over.
 */
export type RunResults = {
  /** Per-currency earnings for the run (souls, keys, gems, …). */
  readonly earnings?: Bag
  /** Content the run itself unlocks (boss kill → new card, etc.). */
  readonly unlocks?: readonly string[]
}

/** How a repeatable purchase's cost grows. `n` = times already owned. */
export type RepeatableCost =
  /** cost(n) = cost + n·per, per currency. */
  | { readonly kind: 'add'; readonly per: Bag }
  /** cost(n) = ceil(cost · factor^n), per currency. */
  | { readonly kind: 'multiply'; readonly factor: number }

/** One permanent thing the hub shop sells. */
export type PurchasableDef = {
  readonly id: string
  /** Multi-currency price of the first (or only) purchase. */
  readonly cost: Bag
  /** Unlock ids that must already be owned before this can be bought. */
  readonly prereq?: readonly string[]
  /** Content ids granted to the unlocked set on purchase. */
  readonly grants: readonly string[]
  /** Omit for a one-shot unlock. `max` caps total buys (default: unbounded). */
  readonly repeatable?: { readonly max?: number; readonly cost: RepeatableCost }
}

/** One recorded purchase. History is the audit trail for balance
 * conservation: sum(history costs) + current balances == total earned. */
export type PurchaseRecord = {
  readonly itemId: string
  /** The cost actually paid (post-scaling for repeatables). */
  readonly cost: Bag
}

/**
 * The persistent hub. It lives outside the run state: a run reads it to gate content and only
 * RunResults flow back, so saving the game is serializing this object as it is.
 */
export type HubState = {
  readonly currencies: Bag
  readonly unlocked: readonly string[]
  readonly purchases: readonly PurchaseRecord[]
}

export type PurchaseCheck =
  | { readonly ok: true; readonly cost: Bag }
  /** Verbatim reject reasons: ALREADY OWNED / MAXED OUT /
   * PREREQ <ID> REQUIRED / INSUFFICIENT <CURRENCY>. */
  | { readonly ok: false; readonly reason: string }
