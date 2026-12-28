import type { ActiveStatus, StatusDef } from './types.js'
export type { ActiveStatus, StatusDef, StatusModifier, StackRule, DecayPhase } from './types.js'

const defOf = (defs: StatusDef[], id: string): StatusDef => {
  const def = defs.find(d => d.id === id)
  if (!def) throw new Error(`status-effects: unknown status "${id}"`)
  return def
}

/** Apply n stacks of a status per its stack rule. Immutable. */
export const applyStatus = (active: ActiveStatus[], defs: StatusDef[], id: string, stacks = 1): ActiveStatus[] => {
  if (!Number.isInteger(stacks) || stacks <= 0) throw new Error('status-effects: stacks must be a positive integer')
  const def = defOf(defs, id)
  const cap = typeof def.stack === 'object' ? def.stack.cap : Infinity
  const existing = active.find(s => s.id === id)
  if (!existing) return [...active, { id, stacks: Math.min(stacks, cap) }]
  const next =
    def.stack === 'add' ? existing.stacks + stacks
    : def.stack === 'refresh' ? Math.max(existing.stacks, stacks)
    : Math.min(existing.stacks + stacks, cap)
  return active.map(s => (s.id === id ? { ...s, stacks: next } : s))
}

/** One turn boundary: statuses decaying at this phase lose a stack; 0 drops off. */
export const tickStatuses = (
  active: ActiveStatus[],
  defs: StatusDef[],
  phase: 'turnStart' | 'turnEnd',
): ActiveStatus[] =>
  active
    .map(s => (defOf(defs, s.id).decay === phase ? { ...s, stacks: s.stacks - 1 } : s))
    .filter(s => s.stacks > 0)

/** Active statuses as named modifier sources — hand to composeEffects. */
export const modifiersOf = (
  active: ActiveStatus[],
  defs: StatusDef[],
): { source: string; mods: { stat: string; op: 'add' | 'mul' | 'set' | 'max'; value: number }[] }[] =>
  active.map(s => ({
    source: s.id,
    mods: defOf(defs, s.id).mods.map(({ perStack, ...m }) => ({ ...m, value: perStack ? m.value * s.stacks : m.value })),
  }))
