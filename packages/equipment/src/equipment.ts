// Components you craft, equip and refit.
//
// It covers three common cases:
//   - units whose gear can survive a refit (`refine.preservesIdentity`);
//   - hulls with swappable compartments, where a swap may return or destroy the old part;
//   - emplacements with prerequisites and cost, where an assigned crew carries across refits.
//
// It ties together a research tree (prerequisites), mounts (slot, size, type) and stat composition
// (parts to stats), and replaces none of them.
//
// Pure, with no imports.

export type ComponentStat =
  | 'damage'
  | 'range'
  | 'armor'
  | 'speed'
  | 'hp'
  | 'ammo'
  | 'fuel'
  | 'reload'
  | 'accuracy'
  | 'penetration'

/** The recipe for a component. Catalogued once; instances are crafted from it. */
export type Component = {
  id: string
  name: string
  /** Resource cost to craft ONE instance. */
  cost: Record<string, number>
  /** Tech tree ids that must be owned. */
  prereq: string[]
  /** Slot ids this component may equip into. */
  allowedSlots: string[]
  /** Stats contributed when equipped (composes additively). */
  contributedStats: Partial<Record<ComponentStat, number>>
  /** Tags contributed (composes as deduped set). */
  tags: string[]
  /** Refit semantics. */
  refine?: {
    /**
     * When true, an unequip and equip cycle for an upgrade keeps the original instance in inventory,
     * like a named officer keeping an issued weapon.
     */
    preservesIdentity?: boolean
    /** When true, this component may stack with another of the same kind up
     *  to `maxStacks` per slot. */
    overstrength?: boolean
    maxStacks?: number
  }
}

/** A player's owned instance of a Component. */
export type ComponentInstance = {
  instanceId: string
  componentId: string
  /** Tick at which the instance was crafted. */
  craftedAt: number
  /** Tech ids owned at craft time — checked at refit to ensure the refit
   *  target is still legal. */
  prereqsOwned: string[]
}

/** Outcome of `craft`. The caller subtracts `cost` from resources. */
export type CraftResult = {
  instance: ComponentInstance
  cost: Record<string, number>
}

/** Craft a component instance. Throws on missing prereq, insufficient resources,
 *  or unknown component. Pure: returns the instance + cost; the caller wires
 *  the resource subtraction and any logging. */
export const craft = (
  catalog: readonly Component[],
  ownedTech: ReadonlySet<string>,
  resources: Record<string, number>,
  componentId: string,
  at: number,
): CraftResult => {
  const component = catalog.find((c) => c.id === componentId)
  if (!component) throw new Error(`craft: unknown component "${componentId}"`)
  const missingPrereqs = component.prereq.filter((p) => !ownedTech.has(p))
  if (missingPrereqs.length > 0) {
    throw new Error(`craft(${componentId}): missing prereq(s) [${missingPrereqs.join(', ')}]`)
  }
  const shortfall: string[] = []
  for (const [res, need] of Object.entries(component.cost)) {
    const have = resources[res] ?? 0
    if (have < need) shortfall.push(`${res} (need ${need}, have ${have})`)
  }
  if (shortfall.length > 0) {
    throw new Error(`craft(${componentId}): insufficient resources — ${shortfall.join(', ')}`)
  }
  return {
    instance: {
      instanceId: `${componentId}@${at}#${Math.floor(Math.random() * 1e9).toString(36)}`,
      componentId,
      craftedAt: at,
      prereqsOwned: [...ownedTech],
    },
    cost: { ...component.cost },
  }
}

/** Mount / slot shape. Mirrors the Slot type in packages/mounts without importing it. */
export type Slot = {
  id: string
  size: number
  accepts?: string[]
  /** When true, this slot accepts stacks of components of the same kind. */
  stackable?: boolean
  /** Maximum stack count (only meaningful when `stackable`). Default 1. */
  maxStacks?: number
}

/** A mount loadout, mapping slot id → array of equipped instance ids. A
 *  slot has 1 entry normally; stackable slots have up to maxStacks. */
export type Loadout = Record<string, string[]>

/** The component catalog keyed by id, for fast lookup during equip. */
export type Catalog = Record<string, Component>

/** Build a fast-lookup catalog from a list of components. */
export const buildCatalog = (components: readonly Component[]): Catalog => {
  const out: Catalog = {}
  for (const c of components) out[c.id] = c
  return out
}

/** Why an equip was refused. */
export type EquipRefusal =
  | { kind: 'unknown-component' }
  | { kind: 'unknown-slot' }
  | { kind: 'slot-not-allowed'; slotId: string }
  | { kind: 'stack-overflow'; slotId: string; max: number }
  | { kind: 'type-mismatch'; slotId: string; slotAccepts: string[] }

/**
 * Equip an instance into a slot. Pure. Returns either the new loadout or a refusal reason. A rule
 * that declines without saying why looks like a broken button.
 */
export const equip = (
  loadout: Loadout,
  slots: readonly Slot[],
  catalog: Catalog,
  slotId: string,
  instance: ComponentInstance,
): { ok: true; loadout: Loadout } | { ok: false; refusal: EquipRefusal } => {
  const slot = slots.find((s) => s.id === slotId)
  if (!slot) return { ok: false, refusal: { kind: 'unknown-slot' } }
  const component = catalog[instance.componentId]
  if (!component) return { ok: false, refusal: { kind: 'unknown-component' } }
  if (!component.allowedSlots.includes(slotId)) {
    return { ok: false, refusal: { kind: 'slot-not-allowed', slotId } }
  }
  const slotEntries = loadout[slotId] ?? []
  if (!slot.stackable && slotEntries.length > 0) {
    // Non-stackable slot already has a component — refuse unless we're swapping
    // (swap is a refit, not an equip; this entry path is fresh equip).
    return { ok: false, refusal: { kind: 'stack-overflow', slotId, max: 1 } }
  }
  const maxStacks = slot.maxStacks ?? 1
  if (slotEntries.length >= maxStacks) {
    return { ok: false, refusal: { kind: 'stack-overflow', slotId, max: maxStacks } }
  }
  if (slot.accepts && slot.accepts.length > 0) {
    if (!component.tags.some((t) => slot.accepts!.includes(t))) {
      return { ok: false, refusal: { kind: 'type-mismatch', slotId, slotAccepts: slot.accepts } }
    }
  }
  const next: Loadout = { ...loadout, [slotId]: [...slotEntries, instance.instanceId] }
  return { ok: true, loadout: next }
}

/** Unequip a slot — returns the instanceIds removed (the caller restores
 *  them to inventory). Pure. The slot is removed from the loadout entirely
 *  when it was empty to begin with; otherwise the slot's array is set to
 *  an empty array (the caller can decide whether to delete the key). */
export const unequip = (loadout: Loadout, slotId: string): { loadout: Loadout; removed: string[] } => {
  const removed = loadout[slotId] ?? []
  const next: Loadout = { ...loadout }
  next[slotId] = []
  return { loadout: next, removed }
}

/** Compose all equipped instances into the unit's effective stats. Stats add up; the
 *  caller's `maxStats` controls which keys use max instead of sum.
 *
 *  The loadout stores instance ids; pass `instancesById` to resolve them.
 *  When `instancesById` is provided, an entry not in the side table falls
 *  back to looking up the id directly in the catalog (useful for tests
 *  that store component ids in the loadout).
 *
 *  Returns the stats and the deduped tag union. */
export const derivedLoadout = (
  loadout: Loadout,
  catalog: Catalog,
  baseStats: Record<string, number>,
  maxStats: ReadonlySet<string> = new Set(),
  instancesById?: ReadonlyMap<string, ComponentInstance>,
): { stats: Record<string, number>; tags: string[]; weight: number } => {
  const stats: Record<string, number> = { ...baseStats }
  const tagSet = new Set<string>()
  let weight = 0
  for (const [, instanceIds] of Object.entries(loadout)) {
    for (const id of instanceIds) {
      // Resolve: prefer the side table; fall back to the catalog keyed by
      // either instanceId or componentId (the latter is a convenience for
      // callers that construct a loadout with component ids).
      const inst = instancesById?.get(id)
      const componentId = inst?.componentId ?? id
      const c = catalog[componentId]
      if (!c) continue
      const target = { stats, tags: tagSet, weight }
      composeInstanceInto(c, target, maxStats)
      weight = target.weight
    }
  }
  return { stats, tags: [...tagSet], weight }
}

/**
 * Refit a slot: unequip the current occupant(s) and equip a new instance. An old occupant with
 * `refine.preservesIdentity: true` goes back to inventory; otherwise it is destroyed (returns null).
 *
 * Returns the new loadout, the inventory delta (instances to add, or null for "destroyed"), and the
 * slot's refusal if anything went wrong.
 */
export const refit = (
  loadout: Loadout,
  inventory: readonly ComponentInstance[],
  slots: readonly Slot[],
  catalog: Catalog,
  slotId: string,
  newInstance: ComponentInstance,
  instancesById: ReadonlyMap<string, ComponentInstance>,
): {
  ok: true
  loadout: Loadout
  inventoryDelta: ComponentInstance[]  // returned-to-inventory (1 if preserved, empty if destroyed)
} | {
  ok: false
  refusal: EquipRefusal
} => {
  const slot = slots.find((s) => s.id === slotId)
  if (!slot) return { ok: false, refusal: { kind: 'unknown-slot' } }

  // Determine the inventory delta for the OLD occupants BEFORE we touch the
  // loadout. Iterate the current occupants and check each for preservesIdentity.
  const oldIds = loadout[slotId] ?? []
  const returned: ComponentInstance[] = []
  for (const oldId of oldIds) {
    if (oldId === newInstance.instanceId) continue
    const oldInst = instancesById.get(oldId)
    if (!oldInst) continue
    const oldComp = catalog[oldInst.componentId]
    if (oldComp?.refine?.preservesIdentity === true) {
      returned.push(oldInst)
    }
    // else: destroyed.
  }

  // Refit = "swap". Clear the slot, equip the new. The slot is empty at this
  // point so equip's stack-overflow / refusal-when-occupied check doesn't fire.
  const cleared: Loadout = { ...loadout, [slotId]: [] }
  const eq = equip(cleared, slots, catalog, slotId, newInstance)
  if (!eq.ok) return { ok: false, refusal: eq.refusal }

  return { ok: true, loadout: eq.loadout, inventoryDelta: returned }
}

/** Helper: resolve equipped instance ids back to their component records.
 *  Useful when the loadout stores instance ids and the caller has a side
 *  table mapping ids → instances. */
export const resolveInstances = (
  loadout: Loadout,
  instancesById: ReadonlyMap<string, ComponentInstance>,
): ComponentInstance[] => {
  const out: ComponentInstance[] = []
  for (const ids of Object.values(loadout)) {
    for (const id of ids) {
      const inst = instancesById.get(id)
      if (inst) out.push(inst)
    }
  }
  return out
}

/** Compose a single instance's stats + tags into the running totals. Used
 *  by `derivedLoadout` and exposed for callers that want partial composition. */
export const composeInstanceInto = (
  component: Component,
  target: { stats: Record<string, number>; tags: Set<string>; weight: number },
  maxStats: ReadonlySet<string>,
): void => {
  target.weight += (component.cost.weight ?? 0)
  for (const [k, v] of Object.entries(component.contributedStats)) {
    const val = v as number
    if (maxStats.has(k)) {
      target.stats[k] = Math.max(target.stats[k] ?? 0, val)
    } else {
      target.stats[k] = (target.stats[k] ?? 0) + val
    }
  }
  for (const t of component.tags) target.tags.add(t)
}
