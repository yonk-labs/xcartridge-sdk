// packages/abilities: skills and abilities, as in ARPGs and hero shooters. Abilities are data;
// runtime state is a plain per-caster record; all time is injected dt.
// Cooldowns, multi-resource costs paid at cast start, cast-time windups with
// a documented interrupt/refund policy, charges that spend and regenerate,
// and an optional shared GCD group. Works with packages/status-effects through
// applyAbilityMods, without importing it, and castProgress drives telegraphs.
// Pure, dependency-free, deterministic.

export {
  type ResourceCost,
  type InterruptRefund,
  type AbilityDef,
  type CastInProgress,
  type CasterState,
  type ResourcePool,
  type CastReject,
  type CastCheck,
  type AbilityEvent,
  type StartResult,
} from './types.js'
export {
  createCaster,
  canCast,
  startCast,
  tick,
  interrupt,
  castProgress,
  type AbilityModifier,
  type AbilityModSource,
  applyAbilityMods,
} from './abilities.js'
