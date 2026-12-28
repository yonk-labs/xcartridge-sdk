// Many-nation world state: nation records plus the pairwise stance table they mirror. A grand
// strategy game runs dozens of nations every cycle, not one opponent.
//
// Pure, dependency-free, engine-agnostic. The driver (driver.ts) clones each cycle; these helpers
// mutate a WORKING state in place (clone once, then mutate).

export type Json = string | number | boolean | null | Json[] | { [k: string]: Json }

/** Pairwise stance rungs, lowest cooperation to highest. Same names as in strategy-core diplomacy. */
export type Stance = 'war' | 'peace' | 'nap' | 'ally'

/** One nation. The stance map mirrors the symmetric pairwise table — the
 *  helpers keep `a.stances[b] === b.stances[a]`; a raw edit is caller-owned. */
export type Nation = {
  id: string
  /**
   * Persona weights (typically 0..1) that the nation's brain scales its drives with, on any named
   * axes (aggression, loyalty, thrift, ...). The content is the caller's.
   */
  agenda: Record<string, number>
  /** This nation's view of every other nation. */
  stances: Record<string, Stance>
  /** Resource stockpiles the agenda spends from. */
  resources: Record<string, number>
}

/** An alliance: a set of member ids with membership rules (factions.ts). */
export type Faction = {
  id: string
  /** Member nation ids. Join order is recorded order. */
  members: string[]
}

/** A world event in the chronicle. The driver stamps `cycle` and `actor`
 *  authoritatively — nobody backdates. */
export type WorldEvent = {
  cycle: number
  actor: string
  kind: string
  data?: Json
}

export type WorldState = {
  /** Completed cycles. Advances last, only in the driver. */
  cycle: number
  /**
   * Decision order: the roster order, fixed for the world's life. Every nation gets its slot every
   * cycle in this order, which is deterministic and cannot starve anyone.
   */
  order: string[]
  nations: Record<string, Nation>
  factions: Record<string, Faction>
}

/** Returns a nation with empty agenda, stances and resources, then your overrides. */
export const makeNation = (id: string, over: Partial<Omit<Nation, 'id'>> = {}): Nation => ({
  id,
  agenda: {},
  stances: {},
  resources: {},
  ...over,
})

/** New world from a roster. Every pair starts at 'peace' (explicit beats
 *  implicit) and `order` is the roster order. */
export const makeWorld = (nations: Nation[]): WorldState => {
  const world: WorldState = { cycle: 0, order: nations.map((n) => n.id), nations: {}, factions: {} }
  for (const n of nations) {
    world.nations[n.id] = n
    for (const other of nations) if (other.id !== n.id) n.stances[other.id] ??= 'peace'
  }
  return world
}

/** Symmetric pairwise write — both stance maps, one verb. Mutates the
 *  working state in place. */
export const setStance = (world: WorldState, a: string, b: string, stance: Stance): void => {
  if (!world.nations[a] || !world.nations[b]) return
  world.nations[a].stances[b] = stance
  world.nations[b].stances[a] = stance
}

/** Returns one nation's stance toward another, or peace when none is recorded. */
export const stanceBetween = (world: WorldState, a: string, b: string): Stance =>
  world.nations[a]?.stances[b] ?? 'peace'

/** Returns true when two different nations are at war. */
export const atWar = (world: WorldState, a: string, b: string): boolean =>
  a !== b && stanceBetween(world, a, b) === 'war'
