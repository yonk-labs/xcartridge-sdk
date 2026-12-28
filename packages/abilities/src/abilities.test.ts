// Every test title names what it covers: the cooldown gate, the fixed reject reasons, the
// single-cast rule, the windup interrupt and refund policy, charge spend and regen, the GCD group
// lock, and injected-dt determinism.

import { describe, it, expect } from 'vitest'
import type { AbilityDef, CasterState, ResourcePool } from './types.js'
import { createCaster, canCast, startCast, tick, interrupt, castProgress, applyAbilityMods } from './abilities.js'

const fireball: AbilityDef = {
  id: 'fireball',
  cooldown: 5,
  resourceCosts: [{ resource: 'mana', amount: 20 }],
  castTime: 1,
}

const frostbolt: AbilityDef = {
  id: 'frostbolt',
  cooldown: 0,
  resourceCosts: [{ resource: 'mana', amount: 10 }],
  castTime: 0,
  gcd: { group: 'magic', duration: 1.5 },
}

const nova: AbilityDef = {
  id: 'nova',
  cooldown: 8,
  resourceCosts: [{ resource: 'mana', amount: 30 }],
  castTime: 0,
  gcd: { group: 'magic', duration: 1.5 },
}

const dash: AbilityDef = {
  id: 'dash',
  cooldown: 0,
  resourceCosts: [],
  castTime: 0,
  charges: { max: 2, regenSeconds: 3 },
}

const DEFS = [fireball, frostbolt, nova, dash]

const pool = (mana = 100): ResourcePool => ({ mana })

/** Run n ticks of dt, collecting events. */
const run = (state: CasterState, defs: AbilityDef[], dt: number, n: number) => {
  const events = []
  for (let i = 0; i < n; i++) events.push(...tick(state, defs, dt))
  return events
}

describe('cooldown gate', () => {
  it('pins: cooldown gates recast until elapsed — ON COOLDOWN inside the window, ok after', () => {
    const s = createCaster(DEFS)
    const r = pool()
    expect(startCast(s, frostbolt, r)).toMatchObject({ ok: true })
    // frostbolt has cooldown 0 — use fireball to pin the gate.
    expect(startCast(s, fireball, r)).toMatchObject({ ok: true })
    run(s, DEFS, 0.5, 2) // windup completes → 5s cooldown starts
    const blocked = canCast(s, fireball, r)
    expect(blocked).toEqual({ ok: false, reason: 'ON COOLDOWN' })
    run(s, DEFS, 0.5, 9) // 4.5s elapsed — still cooling
    expect(canCast(s, fireball, r)).toEqual({ ok: false, reason: 'ON COOLDOWN' })
    run(s, DEFS, 0.5, 1) // 5.0s elapsed
    expect(canCast(s, fireball, r)).toEqual({ ok: true })
  })
})

describe('verbatim reject reasons', () => {
  it('pins: insufficient resource rejects with the verbatim reason INSUFFICIENT MANA', () => {
    const s = createCaster(DEFS)
    expect(canCast(s, fireball, pool(19))).toEqual({ ok: false, reason: 'INSUFFICIENT MANA' })
    expect(startCast(s, fireball, pool(19))).toEqual({ ok: false, reason: 'INSUFFICIENT MANA' })
  })

  it('pins: multi-resource costs report the first missing resource', () => {
    const ritual: AbilityDef = {
      id: 'ritual',
      cooldown: 0,
      resourceCosts: [
        { resource: 'mana', amount: 10 },
        { resource: 'rage', amount: 5 },
      ],
      castTime: 0,
    }
    expect(canCast(createCaster([ritual]), ritual, { mana: 10, rage: 0 })).toEqual({
      ok: false,
      reason: 'INSUFFICIENT RAGE',
    })
  })

  it('pins: cast-in-progress rejects a second cast with CAST IN PROGRESS', () => {
    const s = createCaster(DEFS)
    const r = pool()
    expect(startCast(s, fireball, r)).toMatchObject({ ok: true })
    expect(s.casting).not.toBeNull()
    expect(canCast(s, frostbolt, r)).toEqual({ ok: false, reason: 'CAST IN PROGRESS' })
    expect(startCast(s, frostbolt, r)).toEqual({ ok: false, reason: 'CAST IN PROGRESS' })
  })
})

describe('windup interrupt', () => {
  it('pins: a hit during windup cancels the cast — no fire event, no cooldown (default none policy)', () => {
    const s = createCaster(DEFS)
    const r = pool()
    startCast(s, fireball, r)
    expect(r.mana).toBe(80) // costs paid at cast start
    run(s, DEFS, 0.5, 1) // halfway through the 1s windup
    expect(castProgress(s, DEFS)).toBeCloseTo(0.5)
    const evs = interrupt(s, DEFS, r)
    expect(evs).toEqual([{ type: 'castInterrupted', abilityId: 'fireball', refunded: false }])
    expect(s.casting).toBeNull()
    expect(r.mana).toBe(80) // 'none': the spent mana is lost
    const later = run(s, DEFS, 0.5, 4) // well past the windup deadline
    expect(later.filter((e) => e.type === 'cast')).toHaveLength(0) // the stale cast never fires
    expect(s.cooldowns.fireball ?? 0).toBe(0) // interrupt never starts the cooldown
    expect(canCast(s, fireball, r)).toEqual({ ok: true })
  })

  it("pins: interruptRefund 'full' hands back spent costs and the charge", () => {
    const channeled: AbilityDef = {
      id: 'channeled-dash',
      cooldown: 2,
      resourceCosts: [{ resource: 'stamina', amount: 15 }],
      castTime: 0.8,
      charges: { max: 2, regenSeconds: 3 },
      interruptRefund: 'full',
    }
    const s = createCaster([channeled])
    const r: ResourcePool = { stamina: 15 }
    startCast(s, channeled, r)
    expect(r.stamina).toBe(0)
    expect(s.charges['channeled-dash']).toBe(1)
    run(s, [channeled], 0.4, 1)
    const evs = interrupt(s, [channeled], r)
    expect(evs).toEqual([{ type: 'castInterrupted', abilityId: 'channeled-dash', refunded: true }])
    expect(r.stamina).toBe(15) // refunded
    expect(s.charges['channeled-dash']).toBe(2) // charge handed back
  })
})

describe('charges', () => {
  it('pins: charges spend on cast and regenerate one per regenSeconds while below max', () => {
    const s = createCaster(DEFS)
    const r = pool()
    expect(s.charges.dash).toBe(2)
    startCast(s, dash, r)
    startCast(s, dash, r)
    expect(s.charges.dash).toBe(0)
    expect(startCast(s, dash, r)).toEqual({ ok: false, reason: 'NO CHARGES' })
    const evs = run(s, DEFS, 1, 3) // 3s → one charge back
    expect(s.charges.dash).toBe(1)
    expect(evs).toContainEqual({ type: 'chargeRegenerated', abilityId: 'dash', charges: 1 })
    run(s, DEFS, 1, 10) // regen caps at max, no overflow
    expect(s.charges.dash).toBe(2)
  })
})

describe('global cooldown', () => {
  it('pins: starting a cast blocks every other ability in the gcd group until it elapses', () => {
    const s = createCaster(DEFS)
    const r = pool()
    startCast(s, frostbolt, r) // instant, but triggers the 1.5s 'magic' GCD
    expect(canCast(s, nova, r)).toEqual({ ok: false, reason: 'GLOBAL COOLDOWN' })
    run(s, DEFS, 0.5, 3) // 1.5s elapsed
    expect(canCast(s, nova, r)).toEqual({ ok: true })
    // dash is in no group — it never saw the lock (check before the ticks above
    // would also hold; here we prove group scoping after expiry is clean).
    startCast(s, frostbolt, r)
    expect(canCast(s, dash, r)).toEqual({ ok: true })
  })
})

describe('status-effects seam', () => {
  it('pins: applyAbilityMods folds ModifierSource-shaped buffs onto cooldown and cost', () => {
    // Structurally what status-effects' modifiersOf() emits — no import.
    const haste = { source: 'haste', mods: [{ stat: 'cooldown', op: 'mul' as const, value: 0.5 }] }
    const discount = {
      source: 'discount',
      mods: [{ stat: 'cost:mana', op: 'add' as const, value: -5 }],
    }
    const modded = applyAbilityMods(fireball, [haste, discount])
    expect(modded.cooldown).toBe(2.5)
    expect(modded.resourceCosts).toEqual([{ resource: 'mana', amount: 15 }])
    expect(fireball.cooldown).toBe(5) // input def never mutated
  })
})

describe('determinism', () => {
  it('pins: same dt sequence → identical state (no wall clock, no Math.random)', () => {
    const scenario = () => {
      const s = createCaster(DEFS)
      const r = pool()
      const log: unknown[] = []
      startCast(s, fireball, r)
      log.push(run(s, DEFS, 0.1, 7))
      log.push(interrupt(s, DEFS, r))
      startCast(s, fireball, r)
      log.push(run(s, DEFS, 0.25, 4)) // completes the windup, starts cooldown
      startCast(s, dash, r)
      log.push(run(s, DEFS, 0.5, 13))
      return { state: JSON.parse(JSON.stringify(s)), resources: { ...r }, log: JSON.parse(JSON.stringify(log)) }
    }
    expect(scenario()).toEqual(scenario())
  })
})
