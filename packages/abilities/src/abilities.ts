// The ability runtime: canCast gates, startCast spends, tick advances,
// interrupt cancels. All time is injected dt — deterministic by construction.
// State and the resource pool are mutated in
// place, events are returned for the caller to act on.

import type {
  AbilityDef,
  AbilityEvent,
  CastCheck,
  CastReject,
  CasterState,
  ResourceCost,
  ResourcePool,
  StartResult,
} from './types.js'

const defOf = (defs: AbilityDef[], id: string): AbilityDef => {
  const def = defs.find((d) => d.id === id)
  if (!def) throw new Error(`abilities: unknown ability "${id}"`)
  return def
}

/** Fresh per-caster state; charged abilities start full. */
export const createCaster = (defs: AbilityDef[]): CasterState => {
  const charges: Record<string, number> = {}
  const chargeRegen: Record<string, number> = {}
  for (const d of defs) {
    if (d.charges) {
      charges[d.id] = d.charges.max
      chargeRegen[d.id] = 0
    }
  }
  return { cooldowns: {}, groupCooldowns: {}, charges, chargeRegen, casting: null }
}

/** Pure gate. Check order is fixed so the reason is stable: a cast blocked for
 *  several reasons always reports the same one. */
export const canCast = (state: CasterState, def: AbilityDef, resources: ResourcePool): CastCheck => {
  if (state.casting) return { ok: false, reason: 'CAST IN PROGRESS' }
  if ((state.cooldowns[def.id] ?? 0) > 0) return { ok: false, reason: 'ON COOLDOWN' }
  if (def.gcd && (state.groupCooldowns[def.gcd.group] ?? 0) > 0)
    return { ok: false, reason: 'GLOBAL COOLDOWN' }
  if (def.charges && (state.charges[def.id] ?? 0) <= 0) return { ok: false, reason: 'NO CHARGES' }
  for (const c of def.resourceCosts) {
    if ((resources[c.resource] ?? 0) < c.amount)
      return { ok: false, reason: `INSUFFICIENT ${c.resource.toUpperCase()}` as CastReject }
  }
  return { ok: true }
}

/** Begin a cast: gate, debit all costs, spend a charge, trigger the GCD group.
 *  castTime 0 fires immediately (cooldown starts now); otherwise the windup
 *  starts and tick() will fire it. Costs are paid at START — a 'none'-policy
 *  interrupt later loses them. */
export const startCast = (
  state: CasterState,
  def: AbilityDef,
  resources: ResourcePool,
): StartResult => {
  const check = canCast(state, def, resources)
  if (!check.ok) return check
  const spent: ResourceCost[] = def.resourceCosts.map((c) => ({ ...c }))
  for (const c of spent) resources[c.resource] -= c.amount
  if (def.charges) state.charges[def.id] -= 1
  if (def.gcd) state.groupCooldowns[def.gcd.group] = def.gcd.duration
  const events: AbilityEvent[] = [{ type: 'castStarted', abilityId: def.id }]
  if (def.castTime <= 0) {
    events.push({ type: 'cast', abilityId: def.id })
    if (def.cooldown > 0) state.cooldowns[def.id] = def.cooldown
  } else {
    state.casting = { abilityId: def.id, elapsed: 0, spent }
  }
  return { ok: true, events }
}

/**
 * Advance one tick of injected dt: cooldowns, GCD groups, charge regen, and the in-flight windup.
 * The only `cast` emission site for windup abilities. It is checked and consumed in the same tick it
 * completes: no timers or deferred callbacks, so nothing goes stale.
 */
export const tick = (state: CasterState, defs: AbilityDef[], dt: number): AbilityEvent[] => {
  const events: AbilityEvent[] = []
  for (const id of Object.keys(state.cooldowns))
    state.cooldowns[id] = Math.max(0, state.cooldowns[id] - dt)
  for (const g of Object.keys(state.groupCooldowns))
    state.groupCooldowns[g] = Math.max(0, state.groupCooldowns[g] - dt)
  for (const d of defs) {
    if (!d.charges) continue
    const cur = state.charges[d.id] ?? 0
    if (cur >= d.charges.max) {
      state.chargeRegen[d.id] = 0
      continue
    }
    state.chargeRegen[d.id] = (state.chargeRegen[d.id] ?? 0) + dt
    while (state.chargeRegen[d.id] >= d.charges.regenSeconds && state.charges[d.id] < d.charges.max) {
      state.chargeRegen[d.id] -= d.charges.regenSeconds
      state.charges[d.id] += 1
      events.push({ type: 'chargeRegenerated', abilityId: d.id, charges: state.charges[d.id] })
    }
  }
  if (state.casting) {
    const def = defOf(defs, state.casting.abilityId)
    state.casting.elapsed += dt
    if (state.casting.elapsed >= def.castTime) {
      state.casting = null
      if (def.cooldown > 0) state.cooldowns[def.id] = def.cooldown
      events.push({ type: 'cast', abilityId: def.id })
    }
  }
  return events
}

/** A stagger/hit during the windup. Cancels the cast in the same step; the
 *  cooldown NEVER starts (the ability never fired). Refund per the def's
 *  interruptRefund policy: 'full' hands back every spent cost and the charge,
 *  'none' (default) forfeits them. No-op when nothing is casting. */
export const interrupt = (
  state: CasterState,
  defs: AbilityDef[],
  resources: ResourcePool,
): AbilityEvent[] => {
  if (!state.casting) return []
  const def = defOf(defs, state.casting.abilityId)
  const cast = state.casting
  state.casting = null
  const refund = (def.interruptRefund ?? 'none') === 'full'
  if (refund) {
    for (const c of cast.spent) resources[c.resource] = (resources[c.resource] ?? 0) + c.amount
    if (def.charges) state.charges[def.id] = Math.min(def.charges.max, (state.charges[def.id] ?? 0) + 1)
  }
  return [{ type: 'castInterrupted', abilityId: def.id, refunded: refund }]
}

/** 0..1 windup progress while casting, else 0. The renderer uses it to draw the telegraph. */
export const castProgress = (state: CasterState, defs: AbilityDef[]): number => {
  if (!state.casting) return 0
  const def = defOf(defs, state.casting.abilityId)
  return def.castTime <= 0 ? 0 : Math.min(1, state.casting.elapsed / def.castTime)
}

// --- the status-effects seam (structural, no import) -----------------------
// status-effects' modifiersOf() emits { source, mods: [{ stat, op, value }] }
// — exactly ModifierSource-shaped. Fold those sources onto an ability def here
// to get the modified cooldown/cost/castTime, then cast with the RESULT.
// Stats: 'cooldown', 'castTime', and 'cost:<resource>' (e.g. 'cost:mana').
// Ops apply set → add → mul → max within each source, sources in order — the
// same rule as strategy-core's composeEffects, reimplemented in miniature so
// this package stays dependency-free.

export type AbilityModifier = { stat: string; op: 'add' | 'mul' | 'set' | 'max'; value: number }
export type AbilityModSource = { source: string; mods: AbilityModifier[] }

const OP_ORDER: Record<AbilityModifier['op'], number> = { set: 0, add: 1, mul: 2, max: 3 }
const applyOp = (cur: number, m: AbilityModifier): number =>
  m.op === 'add' ? cur + m.value
  : m.op === 'mul' ? cur * m.value
  : m.op === 'set' ? m.value
  : Math.max(cur, m.value)

/** Fold modifier sources onto a def (cooldown/castTime/cost:<resource>),
 *  returning a NEW def — the input is never mutated. */
export const applyAbilityMods = (def: AbilityDef, sources: AbilityModSource[]): AbilityDef => {
  let cooldown = def.cooldown
  let castTime = def.castTime
  const costs = def.resourceCosts.map((c) => ({ ...c }))
  for (const src of sources) {
    for (const m of [...src.mods].sort((a, b) => OP_ORDER[a.op] - OP_ORDER[b.op])) {
      if (m.stat === 'cooldown') cooldown = applyOp(cooldown, m)
      else if (m.stat === 'castTime') castTime = applyOp(castTime, m)
      else if (m.stat.startsWith('cost:')) {
        const resource = m.stat.slice(5)
        for (const c of costs) if (c.resource === resource) c.amount = applyOp(c.amount, m)
      }
    }
  }
  return {
    ...def,
    cooldown: Math.max(0, cooldown),
    castTime: Math.max(0, castTime),
    resourceCosts: costs.map((c) => ({ ...c, amount: Math.max(0, c.amount) })),
  }
}
