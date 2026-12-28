// packages/status-effects: stacking statuses (add, refresh, cap) with turn-boundary decay.
// Exports modifier sources ready for composeEffects.

export {
  applyStatus, tickStatuses, modifiersOf,
  type ActiveStatus, type StatusDef, type StatusModifier, type StackRule, type DecayPhase,
} from './status.js'
