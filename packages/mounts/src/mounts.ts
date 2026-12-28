// TYPED, SIZED CAPACITY SLOTS: "what can I put here, and what does it cost me?"
//
// Ships: weapon hardpoints, where a heavy gun needs a heavy mount. Fantasy: spell slots by
// level, where a 3rd-level spell needs a 3rd-level slot, or equipment slots by body location.
// Mecha: hardpoints by limb. This package owns fitting and capacity; the TYPE and SIZE vocabulary
// is game content.
//
// packages/builds does not cover this: it tracks what you have acquired (tags, stacks, modifiers)
// with no notion of a finite shaped space to put it in. You can own a heavy gun and have nowhere to
// bolt it.
//
// TWO RULES:
//
//  1. **A slot takes its own size or SMALLER.** A heavy mount accepts a light weapon. A player who
//     finds a great small item and has only big slots free can still use it; refusing would feel
//     like a bug. Wasting capacity is the player's call, and the waste is visible.
//  2. **A refusal names its cause.** `fit` returns a reason string on failure rather than a
//     bare false or a silent no-op, which looks like a broken button.

/** A place something can be installed. */
// Typed, sized slots for fitting items, with a reason for every refusal.
export type Slot = {
  id: string
  /** Capacity. A fitting of this size or smaller goes in. */
  size: number
  /**
   * Which fitting types this slot accepts. Omitted means it accepts ANY type — the right
   * default for a game where slots differ only by size (spell levels), and easy to narrow
   * for one where they differ by kind (a hand cannot hold a helmet).
   */
  accepts?: string[]
}

/** A thing that goes into a slot. */
export type Fitting = {
  id: string
  size: number
  /** Matched against a slot's `accepts`. Omitted means untyped, and only fits an open slot. */
  type?: string
}

/** slotId -> fittingId, or absent for empty. Plain JSON: save/load safe. */
export type Loadout = Record<string, string>

export type FitResult =
  | { ok: true; loadout: Loadout }
  | { ok: false; reason: string }

/** Can this fitting go in this slot, ignoring whether the slot is already occupied? */
export function fits(fitting: Fitting, slot: Slot): boolean {
  if (fitting.size > slot.size) return false
  if (!slot.accepts) return true
  return fitting.type !== undefined && slot.accepts.includes(fitting.type)
}

/** Why not — the sentence a UI shows when a fitting is dragged onto a slot it cannot use. */
export function refusal(fitting: Fitting, slot: Slot): string | null {
  if (fitting.size > slot.size) return `${fitting.id} is size ${fitting.size}; this mount takes ${slot.size}`
  if (slot.accepts && fitting.type === undefined) return `${fitting.id} has no type; this mount takes ${slot.accepts.join(' or ')}`
  if (slot.accepts && !slot.accepts.includes(fitting.type!)) return `this mount takes ${slot.accepts.join(' or ')}, not ${fitting.type}`
  return null
}

/** Install a fitting. Refuses — with a reason — rather than silently doing nothing. */
export function fit(loadout: Loadout, slots: readonly Slot[], fitting: Fitting, slotId: string): FitResult {
  const slot = slots.find((s) => s.id === slotId)
  if (!slot) return { ok: false, reason: `no mount called ${slotId}` }
  if (loadout[slotId]) return { ok: false, reason: `${slotId} already holds ${loadout[slotId]}` }
  const why = refusal(fitting, slot)
  if (why) return { ok: false, reason: why }
  return { ok: true, loadout: { ...loadout, [slotId]: fitting.id } }
}

/** Remove whatever is in a slot. Removing from an empty slot is a no-op, not an error. */
export const unfit = (loadout: Loadout, slotId: string): Loadout => {
  if (!loadout[slotId]) return loadout
  const next = { ...loadout }
  delete next[slotId]
  return next
}

export const isEmpty = (loadout: Loadout, slotId: string): boolean => !loadout[slotId]

export const emptySlots = (loadout: Loadout, slots: readonly Slot[]): Slot[] =>
  slots.filter((s) => !loadout[s.id])

/**
 * Every empty slot this fitting could go into, SMALLEST FIRST.
 *
 * Smallest-first matters: auto-fitting into the first slot that happens to work burns a heavy
 * mount on a light item and leaves the player unable to install the heavy one they find two
 * rooms later. Offering the tightest fit first is what a careful player would do by hand.
 */
export const slotsFor = (loadout: Loadout, slots: readonly Slot[], fitting: Fitting): Slot[] =>
  emptySlots(loadout, slots)
    .filter((s) => fits(fitting, s))
    .sort((a, b) => a.size - b.size || a.id.localeCompare(b.id))

/** Install into the tightest slot that works. Refuses with a reason when nothing fits. */
export function autoFit(loadout: Loadout, slots: readonly Slot[], fitting: Fitting): FitResult {
  const candidates = slotsFor(loadout, slots, fitting)
  if (candidates.length === 0) {
    const anyFit = slots.some((s) => fits(fitting, s))
    return { ok: false, reason: anyFit ? `no free mount for ${fitting.id}` : `nothing aboard mounts a ${fitting.id}` }
  }
  return fit(loadout, slots, fitting, candidates[0].id)
}

/** Capacity actually used, and the total — the "3 / 5 hardpoints" readout. */
export const usage = (loadout: Loadout, slots: readonly Slot[]): { used: number; total: number } => ({
  used: slots.filter((s) => Boolean(loadout[s.id])).length,
  total: slots.length,
})

/**
 * Capacity WASTED by fitting small things into big slots — the cost of rule 1, made visible.
 *
 * A game that never shows this leaves players quietly crippling themselves. Surfacing it as a
 * number lets a refit screen say "you are wasting 3 points of mount" without forbidding it.
 */
export const wastedCapacity = (
  loadout: Loadout,
  slots: readonly Slot[],
  fittings: readonly Fitting[],
): number => {
  const byId = new Map(fittings.map((f) => [f.id, f]))
  return slots.reduce((waste, s) => {
    const f = byId.get(loadout[s.id] ?? '')
    return f ? waste + (s.size - f.size) : waste
  }, 0)
}

/** The distinct slot sizes present — what a shop or loot table should filter its stock on. */
export const sizesAvailable = (slots: readonly Slot[]): number[] =>
  [...new Set(slots.map((s) => s.size))].sort((a, b) => a - b)

/** Everything currently installed, in slot order. */
export const installed = (loadout: Loadout, slots: readonly Slot[]): string[] =>
  slots.map((s) => loadout[s.id]).filter((id): id is string => Boolean(id))
