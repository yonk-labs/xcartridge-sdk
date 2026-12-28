// The hub runtime: earn banks a run's results, canPurchase gates, purchase
// spends + grants + records. All functions are pure — inputs are never
// mutated, a new HubState is returned. No randomness anywhere: the shop's
// stock is the caller's def list, so no rng is injected (rotation, if a game
// wants it, is picking which defs to pass in — game-side).

import { type Bag, add, canAfford, get } from '../../strategy-core/src/ledger.js'
import type {
  HubState,
  PurchasableDef,
  PurchaseCheck,
  RepeatableCost,
  RunResults,
} from './types.js'

/** A fresh hub: no currencies, nothing unlocked, no history. */
export const createHub = (): HubState => ({ currencies: {}, unlocked: [], purchases: [] })

/** How many times an item has been bought (drives repeatable cost scaling). */
export const timesOwned = (state: HubState, itemId: string): number =>
  state.purchases.reduce((n, p) => (p.itemId === itemId ? n + 1 : n), 0)

/** Is a piece of content unlocked? The game asks this each run to gate it. */
export const isUnlocked = (state: HubState, contentId: string): boolean =>
  state.unlocked.includes(contentId)

/** Scale a base cost by `n` prior buys. multiply ceils per currency so costs
 * stay integers. */
const scaleCost = (base: Bag, rule: RepeatableCost, n: number): Bag => {
  if (n === 0) return { ...base }
  const out: Bag = {}
  const keys = new Set([...Object.keys(base), ...(rule.kind === 'add' ? Object.keys(rule.per) : [])])
  for (const k of keys) {
    const b = get(base, k)
    out[k] =
      rule.kind === 'add' ? b + n * get(rule.per, k) : Math.ceil(b * rule.factor ** n)
  }
  return out
}

/** The price of the NEXT purchase of this def (post-scaling). */
export const costOf = (state: HubState, def: PurchasableDef): Bag =>
  def.repeatable ? scaleCost(def.cost, def.repeatable.cost, timesOwned(state, def.id)) : { ...def.cost }

/** Bank a finished run's results. Deaths count — call this on every run end,
 * win or lose. Pure: returns a new hub state. */
export const earn = (state: HubState, results: RunResults): HubState => ({
  ...state,
  currencies: results.earnings ? add(state.currencies, results.earnings) : state.currencies,
  unlocked: results.unlocks ? union(state.unlocked, results.unlocks) : state.unlocked,
})

const union = (have: readonly string[], add_: readonly string[]): string[] => {
  const out = [...have]
  for (const id of add_) if (!out.includes(id)) out.push(id)
  return out
}

/**
 * Gate a purchase attempt. Reject reasons are verbatim and checked in this
 * order: ALREADY OWNED → MAXED OUT → PREREQ <ID> REQUIRED →
 * INSUFFICIENT <CURRENCY> (first failing currency, uppercased).
 */
export const canPurchase = (state: HubState, def: PurchasableDef): PurchaseCheck => {
  const owned = timesOwned(state, def.id)
  if (owned > 0 && !def.repeatable) return { ok: false, reason: 'ALREADY OWNED' }
  if (def.repeatable?.max !== undefined && owned >= def.repeatable.max)
    return { ok: false, reason: 'MAXED OUT' }
  for (const pre of def.prereq ?? [])
    if (!isUnlocked(state, pre)) return { ok: false, reason: `PREREQ ${pre} REQUIRED` }
  const cost = costOf(state, def)
  if (!canAfford(state.currencies, cost)) {
    const short = Object.keys(cost).find((k) => get(state.currencies, k) < get(cost, k))
    return { ok: false, reason: `INSUFFICIENT ${(short ?? '').toUpperCase()}` }
  }
  return { ok: true, cost }
}

/**
 * Buy: deduct the effective cost, apply grants, append to history. Throws
 * with the verbatim reason if canPurchase fails — gate with canPurchase first
 * (or catch). Pure: returns a new hub state.
 */
export const purchase = (state: HubState, def: PurchasableDef): HubState => {
  const check = canPurchase(state, def)
  if (!check.ok) throw new Error(`meta-economy: cannot purchase "${def.id}": ${check.reason}`)
  const neg: Bag = {}
  for (const [k, v] of Object.entries(check.cost)) neg[k] = -(v as number)
  return {
    currencies: add(state.currencies, neg),
    unlocked: union(state.unlocked, def.grants),
    purchases: [...state.purchases, { itemId: def.id, cost: check.cost }],
  }
}
