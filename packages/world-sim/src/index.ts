// packages/world-sim: orchestration for many nations. Dozens of AI nations each get a guaranteed
// decision slot every cycle through your action interface, with an alliance layer over the pairwise
// stance table and a soak gate that shows N nations × M cycles terminate. Pure, dependency-free,
// runtime-agnostic.

export {
  type Json,
  type Stance,
  type Nation,
  type Faction,
  type WorldEvent,
  type WorldState,
  makeNation,
  makeWorld,
  setStance,
  stanceBetween,
  atWar,
} from './nations.js'
export {
  type FoundFaction,
  type FactionChange,
  type FactionStanceChange,
  factionOf,
  foundFaction,
  joinFaction,
  leaveFaction,
  factionStanceToward,
  factionsAtWar,
  declareFactionWar,
  declareFactionPeace,
} from './factions.js'
export {
  type NationAction,
  type DecisionCtx,
  type NationBrain,
  type Emitted,
  type ActionApplier,
  type CycleResult,
  type WorldDriver,
  type SoakStats,
  WorldSimError,
  createRng,
  createWorldDriver,
  DEFAULT_SOAK_BUDGET_MS,
  assertSoakTerminates,
} from './driver.js'
export {
  type ReferenceKind,
  referenceApplier,
  referenceBrain,
  warCount,
} from './reference.js'
