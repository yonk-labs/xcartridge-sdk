import { describe, it, expect } from 'vitest'
import {
  type DecisionCtx,
  type WorldDriver,
  type WorldState,
  WorldSimError,
  assertSoakTerminates,
  atWar,
  createRng,
  createWorldDriver,
  declareFactionPeace,
  declareFactionWar,
  factionOf,
  factionStanceToward,
  factionsAtWar,
  foundFaction,
  joinFaction,
  leaveFaction,
  makeNation,
  makeWorld,
  referenceApplier,
  referenceBrain,
  setStance,
  stanceBetween,
} from './index.js'

const serialize = (w: unknown): string => JSON.stringify(w)

/** A roster of N nations with varied personas (asymmetric starts). */
const makeRoster = (n: number) =>
  Array.from({ length: n }, (_, i) =>
    makeNation(`n${i}`, {
      agenda: { aggression: (i % 5) / 4, loyalty: ((i + 2) % 4) / 3 },
      resources: { gold: 10 + i },
    }),
  )

describe('world state', () => {
  it('pin: makeWorld fixes decision order = roster order, and every pair starts at peace', () => {
    const world = makeWorld(makeRoster(4))
    expect(world.order).toEqual(['n0', 'n1', 'n2', 'n3']) // the documented scheduling
    expect(world.cycle).toBe(0)
    for (const a of world.order) for (const b of world.order) {
      if (a !== b) expect(stanceBetween(world, a, b)).toBe('peace')
    }
  })

  it('pin: setStance writes BOTH nations’ stance maps (symmetry invariant)', () => {
    const world = makeWorld(makeRoster(3))
    setStance(world, 'n0', 'n2', 'war')
    expect(world.nations.n0.stances.n2).toBe('war')
    expect(world.nations.n2.stances.n0).toBe('war') // the mirror updates too
    expect(atWar(world, 'n0', 'n2')).toBe(true)
    expect(atWar(world, 'n0', 'n1')).toBe(false)
  })
})

describe('cycle driver', () => {
  it('pin: the cycle keeps clone-mutate purity — input world byte-identical', () => {
    const world = makeWorld(makeRoster(5))
    const before = serialize(world)
    const driver = createWorldDriver(world, { brains: referenceBrain, apply: referenceApplier })
    const r = driver.cycle()
    expect(serialize(world)).toBe(before)
    expect(r.world).not.toBe(world)
    expect(r.world.cycle).toBe(1)
  })

  it('pin (d, no starvation): 20-nation soak, every nation got its slot EVERY cycle', () => {
    const acted: string[][] = []
    const recordingBrain = (ctx: DecisionCtx) => {
      acted.push([ctx.cycle.toString(), ctx.self]) // record BEFORE deciding
      return referenceBrain(ctx)
    }
    const driver = createWorldDriver(makeWorld(makeRoster(20)), {
      brains: recordingBrain,
      apply: referenceApplier,
    })
    const expected = driver.world().order
    const cycles = 50
    const done = driver.runCycles(cycles)
    for (let c = 0; c < cycles; c++) {
      expect(new Set(done.slots[c])).toEqual(new Set(expected)) // every nation, every cycle
      expect(done.slots[c]).toEqual(expected) // exactly once, in the fixed order
    }
    // The brain-side record agrees: 20 slots × 50 cycles, none crowded out
    // even by aggressive early nations.
    expect(acted.filter(([c]) => c === '49')).toHaveLength(20)
  })

  it('pin: events are stamped with cycle+actor by the driver and stay serializable', () => {
    const driver = createWorldDriver(makeWorld(makeRoster(3)), {
      brains: () => ({ kind: 'harvest', payload: { amount: 2 } }),
      apply: referenceApplier,
    })
    const r = driver.cycle()
    expect(r.events.map((e) => [e.cycle, e.actor, e.kind])).toEqual([
      [0, 'n0', 'harvested'],
      [0, 'n1', 'harvested'],
      [0, 'n2', 'harvested'],
    ])
    expect(JSON.parse(JSON.stringify(r.events))).toEqual(r.events)
  })

  it('pin: a brain returning null still consumed its slot (holding is a decision)', () => {
    const driver = createWorldDriver(makeWorld(makeRoster(3)), {
      brains: () => null,
      apply: () => undefined,
    })
    const r = driver.cycle()
    expect(r.slots).toEqual(['n0', 'n1', 'n2'])
    expect(r.events).toEqual([])
  })

  it('pin: same seed + same brains → byte-identical worlds (determinism)', () => {
    const run = () => {
      const driver = createWorldDriver(makeWorld(makeRoster(12)), {
        brains: referenceBrain,
        apply: referenceApplier,
        rng: createRng(42),
      })
      return driver.runCycles(60)
    }
    const a = run()
    const b = run()
    expect(serialize(a.world)).toBe(serialize(b.world))
    expect(serialize(a.events)).toBe(serialize(b.events))
  })
})

describe('alliance/faction layer', () => {
  const alliedTrio = () => {
    const world = makeWorld(makeRoster(5))
    setStance(world, 'n0', 'n1', 'ally')
    setStance(world, 'n0', 'n2', 'ally')
    setStance(world, 'n1', 'n2', 'ally')
    return world
  }

  it('pin: membership rules — exclusivity and required stance, with verbatim reject reasons', () => {
    const world = alliedTrio()
    expect(foundFaction(world, 'pact', 'n0')).toMatchObject({ ok: true })
    expect(joinFaction(world, 'pact', 'n1')).toEqual({ ok: true, faction: 'pact' }) // ally with n0
    // n3 is only at peace with members → rejected, and the reason says so
    const rejected = joinFaction(world, 'pact', 'n3')
    expect(rejected.ok).toBe(false)
    if (!rejected.ok) expect(rejected.reason).toMatch(/stands at peace with n0; pact requires ally/)
    // n1 is already in → exclusive membership rejects (into an existing faction)
    foundFaction(world, 'other', 'n3')
    const twice = joinFaction(world, 'other', 'n1')
    expect(twice.ok).toBe(false)
    if (!twice.ok) expect(twice.reason).toMatch(/already belongs to pact/)
    // founding while aligned also rejects
    const founder = foundFaction(world, 'second', 'n0')
    expect(founder.ok).toBe(false)
  })

  it('pin: factionOf finds the one faction; leaving dissolves the last member out', () => {
    const world = alliedTrio()
    foundFaction(world, 'pact', 'n0')
    joinFaction(world, 'pact', 'n1')
    expect(factionOf(world, 'n1')?.id).toBe('pact')
    expect(leaveFaction(world, 'n1')).toMatchObject({ ok: true })
    expect(leaveFaction(world, 'n0')).toMatchObject({ ok: true })
    expect(world.factions.pact).toBeUndefined() // empty alliance is not a thing
    expect(leaveFaction(world, 'n2').ok).toBe(false)
  })

  it('pin (e, alliance): faction-wide war updates ALL members’ stance maps against ALL enemies', () => {
    const world = alliedTrio()
    foundFaction(world, 'pact', 'n0')
    joinFaction(world, 'pact', 'n1')
    joinFaction(world, 'pact', 'n2')
    setStance(world, 'n3', 'n4', 'ally')
    foundFaction(world, 'axis', 'n3')
    joinFaction(world, 'axis', 'n4')

    const war = declareFactionWar(world, 'pact', 'axis')
    expect(war.ok).toBe(true)
    if (war.ok) expect(war.pairs).toHaveLength(6) // 3 × 2 cross pairs
    // every member of pact, in that member's OWN stance map, is at war with
    // every member of axis — and mirrored on the axis side
    for (const p of ['n0', 'n1', 'n2']) for (const x of ['n3', 'n4']) {
      expect(world.nations[p].stances[x]).toBe('war')
      expect(world.nations[x].stances[p]).toBe('war')
    }
    expect(factionsAtWar(world, 'pact', 'axis')).toBe(true)
    // the aggregate reads war (any member at war ⇒ faction at war)
    expect(factionStanceToward(world, 'pact', 'n3')).toBe('war')

    // faction-wise peace mirrors it
    const peace = declareFactionPeace(world, 'pact', 'axis')
    expect(peace.ok).toBe(true)
    expect(atWar(world, 'n0', 'n4')).toBe(false)
    expect(factionStanceToward(world, 'pact', 'n3')).toBe('peace')
  })

  it('pin: a faction can declare on a lone nation (singleton side), but not across shared membership', () => {
    const world = alliedTrio()
    foundFaction(world, 'pact', 'n0')
    joinFaction(world, 'pact', 'n1')
    const war = declareFactionWar(world, 'pact', 'n3')
    expect(war.ok).toBe(true)
    if (war.ok) expect(war.pairs).toEqual([['n0', 'n3'], ['n1', 'n3']])
    const self = declareFactionWar(world, 'pact', 'pact')
    expect(self.ok).toBe(false)
    if (!self.ok) expect(self.reason).toMatch(/cannot declare war on itself/)
    const overlap = declareFactionWar(world, 'pact', 'n0') // n0 IS in pact
    expect(overlap.ok).toBe(false)
    if (!overlap.ok) expect(overlap.reason).toMatch(/on both sides/)
  })

  it('pin: factionStanceToward aggregation precedence — any war wins, all-ally reads ally', () => {
    const world = alliedTrio()
    foundFaction(world, 'pact', 'n0')
    joinFaction(world, 'pact', 'n1')
    setStance(world, 'n0', 'n2', 'ally')
    setStance(world, 'n1', 'n2', 'nap') // mixed ally/nap toward n2 → nap
    expect(factionStanceToward(world, 'pact', 'n2')).toBe('nap')
    setStance(world, 'n1', 'n2', 'ally')
    expect(factionStanceToward(world, 'pact', 'n2')).toBe('ally')
    setStance(world, 'n0', 'n2', 'war') // one member at war → war, most-hostile-wins
    expect(factionStanceToward(world, 'pact', 'n2')).toBe('war')
    expect(factionStanceToward(world, 'nope', 'n2')).toBeNull()
  })
})

describe('soak gate', () => {
  it('pin (f): 20 nations × 1000 cycles terminates within budget with stats', () => {
    const driver = createWorldDriver(makeWorld(makeRoster(20)), {
      brains: referenceBrain,
      apply: referenceApplier,
      rng: createRng(3),
    })
    const stats = assertSoakTerminates(driver, 1000)
    expect(stats.cycles).toBe(1000)
    expect(stats.nations).toBe(20)
    expect(stats.world.cycle).toBe(1000)
    expect(stats.slots).toHaveLength(1000)
    expect(stats.events.length).toBeGreaterThanOrEqual(1000 * 20) // every slot acted
    // the world is still coherent after a millennium of days
    for (const id of stats.world.order) expect(stats.world.nations[id].resources.gold).toBeGreaterThan(0)
  })

  it('pin: the gate goes red on a starving driver (gate-honesty: it can fail)', () => {
    const starved: WorldDriver = {
      cycle: () => ({ world: makeWorld([]), events: [], slots: ['onlyNation'] }),
      runCycles: (n: number) => {
        const slots = Array.from({ length: n }, () => ['onlyNation']) // a nation crowded out
        return { world: makeWorld([]), events: [], slots }
      },
      world: () => makeWorld([makeNation('a'), makeNation('b')]),
    }
    expect(() => assertSoakTerminates(starved, 3)).toThrow(WorldSimError)
    expect(() => assertSoakTerminates(starved, 3)).toThrow(/starved/)
  })

  it('pin: the gate goes red on a blown time budget', () => {
    let cycles = 0
    const slow: WorldDriver = {
      cycle: () => ({ world: makeWorld([]), events: [], slots: [] }),
      runCycles: (n: number) => {
        const spinUntil = Date.now() + 60 // deliberate slowness, one burst
        while (Date.now() < spinUntil) cycles++
        const world: WorldState = { ...makeWorld([]), cycle: n } // counts agree; only time is wrong
        return { world, events: [], slots: Array.from({ length: n }, () => []) }
      },
      world: () => makeWorld([]),
    }
    expect(() => assertSoakTerminates(slow, 1, { budgetMs: 1 })).toThrow(/over the 1ms budget/)
    expect(cycles).toBeGreaterThan(0)
  })
})

describe('reference brain (the seam, exercised)', () => {
  it('pin: brain behavior is state-driven — war-weary broke nations sue for peace', () => {
    const world = makeWorld(makeRoster(3))
    setStance(world, 'n0', 'n1', 'war')
    world.nations.n0.resources.gold = 5 // broke and at war
    const driver = createWorldDriver(world, { brains: referenceBrain, apply: referenceApplier, rng: createRng(9) })
    driver.runCycles(1)
    expect(stanceBetween(driver.world(), 'n0', 'n1')).toBe('peace') // sued for peace
  })

  it('pin: unknown verbs are rejected with a verbatim reason, never silently dropped', () => {
    const world = makeWorld(makeRoster(2))
    const driver = createWorldDriver(world, {
      brains: () => ({ kind: 'annexEverything' }),
      apply: referenceApplier,
    })
    const r = driver.cycle()
    expect(r.events.every((e) => e.kind === 'rejected')).toBe(true)
    expect(r.events[0].data).toMatchObject({ reason: expect.stringMatching(/no verb called annexEverything/) })
  })
})
