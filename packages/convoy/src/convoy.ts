// THE ESCORT ECONOMY: the same units either CARRY or FIGHT, never both, so the force protecting
// the column is subtracted from the column.
//
// Ships: civilian hulls with guns bolted on stop carrying people. Fantasy: a refugee train where a
// wagon converted to a war cart no longer holds refugees, and its smithy, infirmary or granary goes
// with it. This package owns the arithmetic; roles, units and what a dependent is are game content.
//
// Why this beats a fleet cap: a cap is an arbitrary number that says "no". This says "yes, and here
// is who pays". You can militarise as much of the column as you like; you run out of room for the
// people you are saving, so force growth becomes a moral cost priced in what the run is scored on.
//
// TWO RULES:
//
//  1. **The capability follows the unit, not the player's preference.** Converting a granary gives a
//     different combatant than converting an infirmary, and each takes its own capability with it.
//     The question is "which capability can I live without".
//  2. **The price is shown before it is charged.** `costOfArming` lets a UI state exactly what
//     converting a unit takes away. Nothing the player is judged on may be hidden from them.

/** A unit that either carries or fights. */
// Units that either carry dependents or fight, never both.
export type Carrier = {
  id: string
  /** Game-defined capability it provides while unarmed ('granary', 'foundry', 'infirmary'). */
  role: string
  /** Dependents it can carry while unarmed. Zero once armed. */
  capacity: number
  /** Converted to a combatant: carries nobody, provides no role. */
  armed: boolean
}

export type Convoy = {
  carriers: Carrier[]
  /** People (or cargo, or souls) being carried. The thing capacity is measured against. */
  dependents: number
}

export const create = (carriers: Carrier[], dependents = 0): Convoy => ({ carriers, dependents })

/** Total room available — armed units contribute nothing. */
export const capacity = (c: Convoy): number =>
  c.carriers.reduce((sum, u) => sum + (u.armed ? 0 : u.capacity), 0)

/** How many dependents have no room. Positive means someone is not getting on. */
export const overBy = (c: Convoy): number => Math.max(0, c.dependents - capacity(c))

export const isOverloaded = (c: Convoy): boolean => overBy(c) > 0

/** Spare room. The number that decides whether you can take on survivors you find. */
export const freeRoom = (c: Convoy): number => Math.max(0, capacity(c) - c.dependents)

/** Units currently fighting. */
export const combatants = (c: Convoy): Carrier[] => c.carriers.filter((u) => u.armed)

/** How much of a capability survives — armed units no longer provide theirs. */
export const roleStrength = (c: Convoy, role: string): number =>
  c.carriers.filter((u) => !u.armed && u.role === role).length

export const hasRole = (c: Convoy, role: string): boolean => roleStrength(c, role) > 0

/**
 * What converting this unit would COST, without doing it.
 *
 * The whole point: a refit screen states the price in full — the room lost, the people who
 * would be left without a berth, and the capability that goes with it — before the player
 * commits. `lastOfRole` is called out separately because losing your only infirmary is a
 * different decision from losing one of four.
 */
export type ArmingCost = {
  capacityLost: number
  /** Dependents who would have no room afterwards. The moral price. */
  strandedAfter: number
  role: string
  /** True when this is the last unarmed unit providing its role. */
  lastOfRole: boolean
}

export function costOfArming(c: Convoy, id: string): ArmingCost | null {
  const unit = c.carriers.find((u) => u.id === id)
  if (!unit || unit.armed) return null
  const after: Convoy = {
    ...c,
    carriers: c.carriers.map((u) => (u.id === id ? { ...u, armed: true } : u)),
  }
  return {
    capacityLost: unit.capacity,
    strandedAfter: overBy(after),
    role: unit.role,
    lastOfRole: roleStrength(c, unit.role) === 1,
  }
}

export type ArmResult =
  | { ok: true; convoy: Convoy; cost: ArmingCost }
  | { ok: false; reason: string }

/**
 * Convert a carrier into a combatant.
 *
 * Deliberately DOES NOT refuse when it would strand people — stranding them is the decision
 * the mechanic exists to offer, not an error to prevent. The caller shows `cost` first and
 * then lives with the answer; `shed` is how the stranding is resolved.
 */
export function arm(c: Convoy, id: string): ArmResult {
  const unit = c.carriers.find((u) => u.id === id)
  if (!unit) return { ok: false, reason: `no unit called ${id}` }
  if (unit.armed) return { ok: false, reason: `${id} is already armed` }
  const cost = costOfArming(c, id)!
  return {
    ok: true,
    convoy: { ...c, carriers: c.carriers.map((u) => (u.id === id ? { ...u, armed: true } : u)) },
    cost,
  }
}

/** Put a combatant back to carrying — a workshop action, if the game allows it at all. */
export function disarm(c: Convoy, id: string): ArmResult {
  const unit = c.carriers.find((u) => u.id === id)
  if (!unit) return { ok: false, reason: `no unit called ${id}` }
  if (!unit.armed) return { ok: false, reason: `${id} is not armed` }
  const convoy = { ...c, carriers: c.carriers.map((u) => (u.id === id ? { ...u, armed: false } : u)) }
  return { ok: true, convoy, cost: { capacityLost: -unit.capacity, strandedAfter: overBy(convoy), role: unit.role, lastOfRole: false } }
}

/** Take on more dependents — survivors found, refugees who ask to join. */
export const take = (c: Convoy, n: number): Convoy => ({ ...c, dependents: c.dependents + Math.max(0, n) })

/**
 * Leave people behind. This package does not choose who or what that costs; that is the game's
 * design. It tracks that they are gone and returns how many actually were (you cannot shed more
 * than you carry).
 */
export const shed = (c: Convoy, n: number): { convoy: Convoy; shed: number } => {
  const actual = Math.max(0, Math.min(c.dependents, n))
  return { convoy: { ...c, dependents: c.dependents - actual }, shed: actual }
}

/** Losing a unit outright — destroyed, captured, left behind. Its passengers go with it. */
export const lose = (c: Convoy, id: string): { convoy: Convoy; lost: number } => {
  const unit = c.carriers.find((u) => u.id === id)
  if (!unit) return { convoy: c, lost: 0 }
  const carriers = c.carriers.filter((u) => u.id !== id)
  const remaining = carriers.reduce((sum, u) => sum + (u.armed ? 0 : u.capacity), 0)
  // Passengers beyond what the rest of the column can absorb are lost with the unit.
  const lost = Math.max(0, c.dependents - remaining)
  return { convoy: { carriers, dependents: c.dependents - lost }, lost }
}

/** A one-line state of the column, for a status bar. */
export const readout = (c: Convoy): string => {
  const over = overBy(c)
  const room = `${c.dependents} / ${capacity(c)}`
  return over > 0 ? `${room} — ${over} with nowhere to go` : `${room} carried`
}
