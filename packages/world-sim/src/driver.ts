// The many-nation cycle driver: orchestration only. This package decides WHO acts and WHEN. The
// caller decides what acting means, through an injected brain and applier, so a game's verbs never
// live here.
//
// Scheduling contract (FIXED ORDER): every nation in `world.order` gets exactly one decision slot per
// cycle, in that order, unconditionally. Round-robin over a fixed order is deterministic and cannot
// starve anyone, whatever earlier nations did. Cost scales with the number of acting nations, so
// have each brain consider local candidates instead of searching everything globally.
//
// The sim never reads a wall clock. The one wall-clock read in this package is in
// assertSoakTerminates, which measures the run and is not sim state.

import { type Json, type WorldEvent, type WorldState } from './nations.js'

/** What a nation does with its slot. Plain serializable data — the caller's
 *  whole action vocabulary lives behind `kind`. */
export type NationAction = {
  kind: string
  /** Target nation or faction id, if the action takes one. */
  target?: string
  payload?: Json
}

export type DecisionCtx = {
  /** The working clone — read freely; mutate only through your applier. */
  world: WorldState
  self: string
  cycle: number
  /** Injected rng. The same driver seed gives the same stream and byte-identical worlds. */
  rng: () => number
}

/** A nation's brain: the action it takes this slot, or null to hold. */
export type NationBrain = (ctx: DecisionCtx) => NationAction | null

/** What an applier emits. The driver stamps cycle and actor, so an event cannot be backdated. */
export type Emitted = { kind: string; data?: Json }

/** The caller's action interface: apply an action to the working world and return events. */
export type ActionApplier = (world: WorldState, actor: string, action: NationAction) => Emitted[] | void

export type CycleResult = {
  world: WorldState
  events: WorldEvent[]
  /** Nation ids that got their decision slot this cycle, in order — the
   *  anti-starvation record: EVERY nation, EVERY cycle (pinned by test). */
  slots: string[]
}

export type WorldDriver = {
  /** One cycle: clone → every nation in fixed order gets its slot →
   *  cycle++. Pure: the returned world never aliases any input. */
  cycle: () => CycleResult
  /** Run N cycles; concatenates events and per-cycle slots. */
  runCycles: (n: number) => { world: WorldState; events: WorldEvent[]; slots: string[][] }
  /** The driver's current world (latest cycle result). */
  world: () => WorldState
}

/** Deterministic rng (mulberry32), inlined to keep this package dependency-free. */
export const createRng = (seed: number): (() => number) => {
  let a = seed >>> 0
  return () => {
    a |= 0; a = (a + 0x6d2b79f5) | 0
    let t = Math.imul(a ^ (a >>> 15), 1 | a)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

const cloneWorld = (world: WorldState): WorldState =>
  typeof structuredClone === 'function' ? structuredClone(world) : (JSON.parse(JSON.stringify(world)) as WorldState)

/** Creates a driver that runs cycles in which every nation gets one decision slot. */
export const createWorldDriver = (
  world: WorldState,
  opts: { brains: NationBrain | Record<string, NationBrain>; apply: ActionApplier; rng?: () => number },
): WorldDriver => {
  const rng = opts.rng ?? createRng(1)
  let cur = world

  const brainFor = (id: string): NationBrain | null =>
    typeof opts.brains === 'function' ? opts.brains : opts.brains[id] ?? null

  const cycle = (): CycleResult => {
    const next = cloneWorld(cur) // clone before mutating, so the input is never changed
    const slots: string[] = []
    const events: WorldEvent[] = []
    for (const id of next.order) {
      // The slot is UNCONDITIONAL — the anti-starvation guarantee. A nation
      // removed mid-cycle by an earlier action keeps its recorded slot but
      // does not act (visible in slots, not silently skipped).
      slots.push(id)
      if (!next.nations[id]) continue
      const brain = brainFor(id)
      if (!brain) continue
      const action = brain({ world: next, self: id, cycle: next.cycle, rng })
      if (!action) continue // holding is a decision; the slot was still given
      const out = opts.apply(next, id, action)
      if (out) for (const e of out) events.push({ cycle: next.cycle, actor: id, ...e })
    }
    next.cycle += 1 // master counter advances last
    cur = next
    return { world: next, events, slots }
  }

  return {
    cycle,
    runCycles: (n: number) => {
      const events: WorldEvent[] = []
      const slots: string[][] = []
      let world = cur
      for (let i = 0; i < n; i++) {
        const r = cycle()
        world = r.world
        events.push(...r.events)
        slots.push(r.slots)
      }
      return { world, events, slots }
    },
    world: () => cur,
  }
}

/** Thrown by the soak gate. */
export class WorldSimError extends Error {
  constructor(message: string) {
    super(message)
    this.name = 'WorldSimError'
  }
}

export type SoakStats = {
  cycles: number
  nations: number
  slots: string[][]
  events: WorldEvent[]
  world: WorldState
  /** Wall-clock milliseconds the soak took. */
  ms: number
}

/** Generous default: the gate exists to catch non-termination and
 *  pathological slowness (accidental O(n³) in a brain), not to benchmark. */
export const DEFAULT_SOAK_BUDGET_MS = 10_000

/**
 * Soak gate: N nations × M cycles must finish in bounded time with every nation getting a slot
 * every cycle. The wall-clock read here is the measurement; the sim itself stays clock-free.
 */
export const assertSoakTerminates = (
  driver: WorldDriver,
  cycles: number,
  opts: { budgetMs?: number } = {},
): SoakStats => {
  const budgetMs = opts.budgetMs ?? DEFAULT_SOAK_BUDGET_MS
  const started = Date.now()
  const done = driver.runCycles(cycles)
  const ms = Date.now() - started
  const expected = driver.world().order
  for (let i = 0; i < done.slots.length; i++) {
    const missing = expected.filter((id) => !done.slots[i].includes(id))
    if (missing.length) {
      throw new WorldSimError(`cycle ${i} starved a nation: no decision slot for ${missing.join(', ')}`)
    }
  }
  if (done.world.cycle !== cycles) {
    throw new WorldSimError(`soak ran ${done.world.cycle} cycles, expected ${cycles}`)
  }
  if (ms > budgetMs) {
    throw new WorldSimError(
      `soak of ${expected.length} nations × ${cycles} cycles took ${ms}ms, over the ${budgetMs}ms budget`,
    )
  }
  return { cycles, nations: expected.length, slots: done.slots, events: done.events, world: done.world, ms }
}
