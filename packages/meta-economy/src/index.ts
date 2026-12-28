// packages/meta-economy: the roguelite meta-progression loop. Hub currencies earned per run (deaths
// count) feed a permanent unlock shop with multi-currency costs, prerequisite chains and scaling
// repeatables. Hub state is plain serializable data kept outside the run state. Pure and
// deterministic; its only dependency is the resource bag from strategy-core's ledger.

export {
  type Bag,
  type RunResults,
  type RepeatableCost,
  type PurchasableDef,
  type PurchaseRecord,
  type HubState,
  type PurchaseCheck,
} from './types.js'
export {
  createHub,
  timesOwned,
  isUnlocked,
  costOf,
  earn,
  canPurchase,
  purchase,
} from './meta-economy.js'
export { settleCounters } from './settlement.js'
