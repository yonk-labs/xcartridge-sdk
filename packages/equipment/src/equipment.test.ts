import { describe, it, expect } from 'vitest'
import {
  craft,
  equip,
  unequip,
  refit,
  buildCatalog,
  derivedLoadout,
  resolveInstances,
  composeInstanceInto,
  type Component,
  type ComponentInstance,
  type Slot,
  type Loadout,
} from './equipment.js'

// ─────────────────────────────────────────────────────────────────────────────
// Fixtures
// ─────────────────────────────────────────────────────────────────────────────

const CATALOG: Component[] = [
  {
    id: 'm60-patton',
    name: 'M60 Patton gun',
    cost: { gold: 50, steel: 20 },
    prereq: ['ballistics-1'],
    allowedSlots: ['main-gun', 'coax'],
    contributedStats: { damage: 4, range: 2 },
    tags: ['kinetic'],
  },
  {
    id: 'm256-smoothbore',
    name: 'M256 120mm',
    cost: { gold: 80, steel: 30 },
    prereq: ['ballistics-2'],
    allowedSlots: ['main-gun'],
    contributedStats: { damage: 6, range: 3, penetration: 1 },
    tags: ['kinetic'],
    refine: { preservesIdentity: false },
  },
  {
    id: 'commanders-rifle',
    name: 'Commander\'s rifle',
    cost: { gold: 5 },
    prereq: [],
    allowedSlots: ['sidearm'],
    contributedStats: { damage: 1 },
    tags: ['kinetic', 'sidearm'],
    refine: { preservesIdentity: true },
  },
  {
    id: 'm1911-pistol',
    name: 'M1911 sidearm',
    cost: { gold: 5 },
    prereq: [],
    allowedSlots: ['sidearm'],
    contributedStats: { damage: 2 },
    tags: ['kinetic', 'sidearm'],
    // No preservesIdentity: refit destroys the old occupants.
  },
  {
    id: 'fuel-tank',
    name: 'Auxiliary fuel tank',
    cost: { gold: 5 },
    prereq: ['logistics-1'],
    allowedSlots: ['aux'],
    contributedStats: { fuel: 20 },
    tags: ['aux'],
    refine: { overstrength: true, maxStacks: 2 },
  },
]

const SLOTS: Slot[] = [
  { id: 'main-gun', size: 3, accepts: ['kinetic', 'energy'] },
  { id: 'coax', size: 1, accepts: ['kinetic'] },
  { id: 'sidearm', size: 1 },
  { id: 'aux', size: 1, stackable: true, maxStacks: 2 },
]

const fast = buildCatalog(CATALOG)

const inst = (id: string, at = 0): ComponentInstance => ({
  instanceId: `${id}#${at}`,
  componentId: id,
  craftedAt: at,
  prereqsOwned: [],
})

const instancesById = (...ids: ComponentInstance[]): ReadonlyMap<string, ComponentInstance> => {
  const m = new Map<string, ComponentInstance>()
  for (const i of ids) m.set(i.instanceId, i)
  return m
}

// ─────────────────────────────────────────────────────────────────────────────
// craft
// ─────────────────────────────────────────────────────────────────────────────

describe('craft', () => {
  it('returns the instance + cost when prereqs owned and resources sufficient', () => {
    const r = craft(CATALOG, new Set(['ballistics-1']), { gold: 100, steel: 50 }, 'm60-patton', 0)
    expect(r.instance.componentId).toBe('m60-patton')
    expect(r.cost).toEqual({ gold: 50, steel: 20 })
  })

  it('throws listing missing prereqs', () => {
    expect(() => craft(CATALOG, new Set(), { gold: 100, steel: 50 }, 'm60-patton', 0)).toThrow(
      /missing prereq.*ballistics-1/,
    )
  })

  it('throws listing multiple missing prereqs', () => {
    // Hypothetical: a component needing two prereqs, both missing.
    const c: Component = {
      id: 'twin-prereq',
      name: 'T',
      cost: { gold: 10 },
      prereq: ['a', 'b'],
      allowedSlots: ['x'],
      contributedStats: {},
      tags: [],
    }
    expect(() => craft([c], new Set(), { gold: 100 }, 'twin-prereq', 0)).toThrow(/\[a, b\]/)
  })

  it('throws on insufficient resources', () => {
    expect(() => craft(CATALOG, new Set(['ballistics-1']), { gold: 10 }, 'm60-patton', 0)).toThrow(
      /insufficient resources.*gold.*need 50/,
    )
  })

  it('throws on unknown component', () => {
    expect(() => craft(CATALOG, new Set(), { gold: 1000 }, 'does-not-exist', 0)).toThrow(
      /unknown component "does-not-exist"/,
    )
  })

  it('components with no prereq craft when resources match', () => {
    const r = craft(CATALOG, new Set(), { gold: 5 }, 'commanders-rifle', 0)
    expect(r.cost).toEqual({ gold: 5 })
  })
})

// ─────────────────────────────────────────────────────────────────────────────
// equip
// ─────────────────────────────────────────────────────────────────────────────

describe('equip', () => {
  it('installs a component into an allowed slot', () => {
    const r = equip({}, SLOTS, fast, 'main-gun', inst('m60-patton'))
    expect(r.ok).toBe(true)
    if (r.ok) expect(r.loadout['main-gun']).toEqual(['m60-patton#0'])
  })

  it('refuses an unknown component', () => {
    const r = equip({}, SLOTS, fast, 'main-gun', { ...inst('m60-patton'), componentId: 'ghost' })
    expect(r.ok).toBe(false)
    if (!r.ok) expect(r.refusal.kind).toBe('unknown-component')
  })

  it('refuses a slot the component does not allow', () => {
    const r = equip({}, SLOTS, fast, 'sidearm', inst('m60-patton'))
    expect(r.ok).toBe(false)
    if (!r.ok) expect(r.refusal).toEqual({ kind: 'slot-not-allowed', slotId: 'sidearm' })
  })

  it('refuses an unknown slot', () => {
    const r = equip({}, SLOTS, fast, 'phantom', inst('commanders-rifle'))
    expect(r.ok).toBe(false)
    if (!r.ok) expect(r.refusal.kind).toBe('unknown-slot')
  })

  it('refuses a type mismatch (energy-only slot, kinetic fitting)', () => {
    const energyOnly: Slot = { id: 'main-gun', size: 3, accepts: ['energy'] }
    const r = equip({}, [energyOnly], fast, 'main-gun', inst('m60-patton'))
    expect(r.ok).toBe(false)
    if (!r.ok) expect(r.refusal).toEqual({ kind: 'type-mismatch', slotId: 'main-gun', slotAccepts: ['energy'] })
  })

  it('refuses to over-stack a non-stackable slot', () => {
    const first = equip({}, SLOTS, fast, 'main-gun', inst('m60-patton'))
    expect(first.ok).toBe(true)
    if (!first.ok) return
    const second = equip(first.loadout, SLOTS, fast, 'main-gun', inst('m256-smoothbore', 1))
    expect(second.ok).toBe(false)
    if (!second.ok) expect(second.refusal.kind).toBe('stack-overflow')
  })

  it('allows stacks up to maxStacks on a stackable slot', () => {
    const first = equip({}, SLOTS, fast, 'aux', inst('fuel-tank'))
    expect(first.ok).toBe(true)
    if (!first.ok) return
    const second = equip(first.loadout, SLOTS, fast, 'aux', inst('fuel-tank', 1))
    expect(second.ok).toBe(true)
    if (!second.ok) return
    expect(second.loadout['aux']).toHaveLength(2)
    const third = equip(second.loadout, SLOTS, fast, 'aux', inst('fuel-tank', 2))
    expect(third.ok).toBe(false)
    if (!third.ok) expect(third.refusal).toEqual({ kind: 'stack-overflow', slotId: 'aux', max: 2 })
  })
})

// ─────────────────────────────────────────────────────────────────────────────
// unequip / derivedLoadout
// ─────────────────────────────────────────────────────────────────────────────

describe('unequip', () => {
  it('removes the slot\'s occupants and returns them', () => {
    const r = equip({}, SLOTS, fast, 'main-gun', inst('m60-patton'))
    if (!r.ok) throw new Error('expected equip to succeed')
    const u = unequip(r.loadout, 'main-gun')
    expect(u.loadout['main-gun']).toEqual([])
    expect(u.removed).toEqual(['m60-patton#0'])
  })

  it('returns empty for an empty slot', () => {
    const u = unequip({}, 'main-gun')
    expect(u.removed).toEqual([])
    expect(u.loadout['main-gun']).toEqual([])
  })
})

describe('derivedLoadout', () => {
  it('returns base stats unchanged with no equipment', () => {
    const r = derivedLoadout({}, fast, { hp: 100, armor: 5 })
    expect(r.stats).toEqual({ hp: 100, armor: 5 })
    expect(r.tags).toEqual([])
    expect(r.weight).toBe(0)
  })

  it('sums contributedStats additively by default', () => {
    const a = inst('m256-smoothbore', 0)
    const loadout: Loadout = { 'main-gun': [a.instanceId] }
    const r = derivedLoadout(loadout, fast, { hp: 100, damage: 0 }, new Set(), instancesById(a))
    expect(r.stats.damage).toBe(6)
    expect(r.stats.range).toBe(3)
    expect(r.stats.penetration).toBe(1)
  })

  it('dedups tags across all equipped components', () => {
    const a = inst('m60-patton', 0)
    const b = inst('m60-patton', 1)
    const loadout: Loadout = {
      'main-gun': [a.instanceId],
      coax: [b.instanceId],
    }
    const r = derivedLoadout(loadout, fast, {}, new Set(), instancesById(a, b))
    expect(r.tags).toContain('kinetic')
    expect(r.tags.filter((t) => t === 'kinetic')).toHaveLength(1)
  })

  it('maxStats key uses max() not +', () => {
    const a = inst('m256-smoothbore', 0)  // damage: 6
    const b = inst('m60-patton', 1)       // damage: 4
    const loadout: Loadout = {
      'main-gun': [a.instanceId],
      coax: [b.instanceId],
    }
    const r = derivedLoadout(loadout, fast, { damage: 0 }, new Set(['damage']), instancesById(a, b))
    expect(r.stats.damage).toBe(6)
  })
})

// ─────────────────────────────────────────────────────────────────────────────
// refit (identity preservation)
// ─────────────────────────────────────────────────────────────────────────────

describe('refit', () => {
  it('preserves an identity component when an upgrade replaces it', () => {
    const oldInst = inst('commanders-rifle', 0)        // preservesIdentity
    const newInst = inst('m1911-pistol', 1)             // same slot, no preservesIdentity
    const initial = equip({}, SLOTS, fast, 'sidearm', oldInst)
    if (!initial.ok) throw new Error('expected equip to succeed')
    const r = refit(
      initial.loadout,
      [],
      SLOTS,
      fast,
      'sidearm',
      newInst,
      instancesById(oldInst, newInst),
    )
    expect(r.ok).toBe(true)
    if (r.ok) {
      expect(r.loadout.sidearm).toEqual([newInst.instanceId])
      expect(r.inventoryDelta).toEqual([oldInst])
    }
  })

  it('does NOT preserve a non-identity component', () => {
    const oldInst = inst('m60-patton', 0)        // no preservesIdentity
    const newInst = inst('m256-smoothbore', 1)   // upgrade, same slot
    const initial = equip({}, SLOTS, fast, 'main-gun', oldInst)
    if (!initial.ok) throw new Error('expected equip to succeed')
    const r = refit(
      initial.loadout,
      [],
      SLOTS,
      fast,
      'main-gun',
      newInst,
      instancesById(oldInst, newInst),
    )
    expect(r.ok).toBe(true)
    if (r.ok) expect(r.inventoryDelta).toEqual([])
  })

  it('refusal propagates when equip refuses', () => {
    const r = refit({}, [], SLOTS, fast, 'phantom', inst('commanders-rifle'), new Map())
    expect(r.ok).toBe(false)
    if (!r.ok) expect(r.refusal.kind).toBe('unknown-slot')
  })
})

// ─────────────────────────────────────────────────────────────────────────────
// resolveInstances / composeInstanceInto
// ─────────────────────────────────────────────────────────────────────────────

describe('resolveInstances + composeInstanceInto', () => {
  it('resolveInstances returns the instance objects behind a loadout', () => {
    const a = inst('m60-patton', 0)
    const b = inst('m60-patton', 1)
    const r = resolveInstances({ 'main-gun': [a.instanceId], coax: [b.instanceId] }, instancesById(a, b))
    expect(r).toHaveLength(2)
  })

  it('composeInstanceInto accumulates into a running total', () => {
    const target = { stats: { hp: 100 } as Record<string, number>, tags: new Set<string>(), weight: 0 }
    composeInstanceInto(fast['m60-patton']!, target, new Set())
    expect(target.stats.damage).toBe(4)
    expect(target.tags.has('kinetic')).toBe(true)
  })

  it('composeInstanceInto uses max() for maxStats keys', () => {
    const target = { stats: { damage: 10 } as Record<string, number>, tags: new Set<string>(), weight: 0 }
    composeInstanceInto(fast['m60-patton']!, target, new Set(['damage']))
    expect(target.stats.damage).toBe(10) // max(10, 4) = 10
  })
})
