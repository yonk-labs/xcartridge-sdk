// Scenario objective rules, each reproduced against a small toy board: deadlines apply to hold,
// capture and count objectives; starting holdings never count as captures; guides never end a game;
// and at clock expiry an attacker's other wins beat the defender's deadline.

import { describe, it, expect } from 'vitest'
import {
  type Objective,
  type ObjectiveQueries,
  type ResolveCtx,
  type Side,
  objectiveMet,
  metObjectives,
  resolveObjectives,
} from './index.js'

// A miniature Fulda Gap 1987: NATO (side 0) starts owning Fulda + 8 more
// cities, the Pact (side 1) starts with 3, two towns are neutral.
type Board = {
  turn: number
  owners: Record<string, Side | null>
  initialOwners: Record<string, Side | null>
  cityKeys: readonly string[]
  presence: Record<number, boolean>
  hq: Record<number, string>
}

const queries: ObjectiveQueries<Board> = {
  turnOf: (b) => b.turn,
  ownerOf: (b, k) => b.owners[k] ?? null,
  initialOwnerOf: (b, k) => b.initialOwners[k] ?? null,
  holdingCount: (b, side) => b.cityKeys.filter((k) => b.owners[k] === side).length,
  capturedCount: (b, side) =>
    b.cityKeys.filter((k) => b.owners[k] === side && b.initialOwners[k] !== side).length,
  hasOpposition: (b, side) =>
    Object.entries(b.presence).some(([s, p]) => Number(s) !== side && p),
  holdsOpponentHq: (b, side) =>
    Object.entries(b.hq).some(([s, k]) => Number(s) !== side && b.owners[k] === side),
}

const fuldaBoard = (): Board => ({
  turn: 1,
  owners: {
    fulda: 0, c1: 0, c2: 0, c3: 0, c4: 0, c5: 0, c6: 0, c7: 0, c8: 0, // NATO starts with 9 cities
    p1: 1, p2: 1, p3: 1, // Pact starts with 3
    n1: null, n2: null, // neutral
    'hq-nato': 0, 'hq-pact': 1,
  },
  initialOwners: {}, // filled below — the baseline is a snapshot of start ownership
  cityKeys: ['fulda', 'c1', 'c2', 'c3', 'c4', 'c5', 'c6', 'c7', 'c8', 'p1', 'p2', 'p3', 'n1', 'n2'],
  presence: { 0: true, 1: true },
  hq: { 0: 'hq-nato', 1: 'hq-pact' },
})
const freshFulda = (): Board => {
  const b = fuldaBoard()
  b.initialOwners = { ...b.owners }
  return b
}

// The scenario's authored objectives.
const fuldaObjectives = (): Objective[] => [
  { id: 'nato-hold-fulda', side: 0, kind: 'holdTile', target: 'fulda', byTurn: 39, role: 'win', weight: 12, label: 'Hold Fulda through Day 13' },
  { id: 'nato-hold-cities', side: 0, kind: 'holdCount', n: 4, byTurn: 39, role: 'win', weight: 8, label: 'Hold 4 cities at end' },
  { id: 'nato-contain', side: 0, kind: 'survive', byTurn: 39, role: 'win', weight: 10, label: 'Prevent Pact advance past the Fulda line' },
  { id: 'pact-fulda', side: 1, kind: 'captureTile', target: 'fulda', byTurn: 39, role: 'win', weight: 10, label: 'Capture Fulda' },
  { id: 'pact-breakthrough', side: 1, kind: 'captureCount', n: 2, byTurn: 39, role: 'guide', weight: 4, label: 'Seize 2 approach towns' },
]

const ctx = (b: Board, actingSide: Side, turnLimit?: number): ResolveCtx<Board> => ({
  ...queries,
  sides: [0, 1],
  actingSide,
  turnLimit,
})

describe('objectiveMet: deadlines gate hold and count objectives', () => {
  it('holdTile with byTurn=39 is NOT met at turn 1 even though NATO owns Fulda', () => {
    const b = freshFulda()
    const holdFulda = fuldaObjectives()[0]!
    expect(objectiveMet(b, holdFulda, queries)).toBe(false) // round-1 auto-win killed
    b.turn = 38
    expect(objectiveMet(b, holdFulda, queries)).toBe(false) // still gated one turn early
    b.turn = 39
    expect(objectiveMet(b, holdFulda, queries)).toBe(true) // judged at the deadline: held
    b.owners.fulda = 1 // lost before the deadline
    expect(objectiveMet(b, holdFulda, queries)).toBe(false) // ...and judged against the board THEN
  })

  it('holdCount n=4 with byTurn=39 is NOT met at turn 1 despite NATO holding 9 cities', () => {
    const b = freshFulda()
    const hold4 = fuldaObjectives()[1]!
    expect(objectiveMet(b, hold4, queries)).toBe(false)
    b.turn = 39
    expect(objectiveMet(b, hold4, queries)).toBe(true) // 9 >= 4 at the deadline
    for (const k of ['c1', 'c2', 'c3', 'c4', 'c5', 'c6']) b.owners[k] = 1 // down to 3 cities
    expect(objectiveMet(b, hold4, queries)).toBe(false)
  })

  it('captureCount never counts starting holdings or untouched neutrals', () => {
    const b = freshFulda()
    b.turn = 39
    const seize2 = fuldaObjectives()[4]! // captureCount n=2
    // Pact holds 3 cities — all its own since the start. Nothing captured: not met.
    expect(queries.capturedCount(b, 1)).toBe(0)
    expect(objectiveMet(b, seize2, queries)).toBe(false)
    // Capturing ONE NATO city is still short.
    b.owners.c1 = 1
    expect(objectiveMet(b, seize2, queries)).toBe(false)
    // A neutral town taken during play counts toward the capture...
    b.owners.n1 = 1
    expect(objectiveMet(b, seize2, queries)).toBe(true)
    // ...but a neutral town nobody took counts for nobody.
    expect(queries.capturedCount(b, 0)).toBe(0)
  })

  it('captureTile rejects a tile the side owned at start; holdTile accepts it', () => {
    const b = freshFulda()
    b.turn = 39
    const pactFulda = fuldaObjectives()[3]! // captureTile fulda
    b.owners.fulda = 1
    b.initialOwners.fulda = 1 // Pact started with it — that is a hold, not a capture
    expect(objectiveMet(b, pactFulda, queries)).toBe(false)
    b.initialOwners.fulda = 0 // taken from NATO during play — a real capture
    expect(objectiveMet(b, pactFulda, queries)).toBe(true)
    // Symmetric: NATO's holdTile on its own start tile is exactly what HOLD means.
    const holdFulda = fuldaObjectives()[0]!
    b.owners.fulda = 0
    b.initialOwners.fulda = 0
    expect(objectiveMet(b, holdFulda, queries)).toBe(true)
  })

  it('captureHQ stays immediate: byTurn does not gate it', () => {
    const b = freshFulda()
    const decapitate: Objective = {
      id: 'pact-hq', side: 1, kind: 'captureHQ', byTurn: 39, role: 'win', weight: 12, label: 'Capture the NATO HQ',
    }
    expect(objectiveMet(b, decapitate, queries)).toBe(false)
    b.owners['hq-nato'] = 1 // turn 1 decapitation strike
    expect(objectiveMet(b, decapitate, queries)).toBe(true)
  })

  it('survive is met exactly at its byTurn, never before', () => {
    const b = freshFulda()
    const contain = fuldaObjectives()[2]!
    b.turn = 38
    expect(objectiveMet(b, contain, queries)).toBe(false)
    b.turn = 39
    expect(objectiveMet(b, contain, queries)).toBe(true)
  })
})

describe('resolveObjectives — the single deadline arbiter', () => {
  it('no scenario is terminal on load (a fresh state resolves null)', () => {
    const b = freshFulda()
    expect(resolveObjectives(b, fuldaObjectives(), ctx(b, 0, 39))).toBeNull()
    expect(resolveObjectives(b, fuldaObjectives(), ctx(b, 1, 39))).toBeNull()
    expect(resolveObjectives(b, fuldaObjectives(), ctx(b, 0))).toBeNull() // even with no clock
  })

  it('NATO wins at the deadline it held to, with a winReason, not before', () => {
    const b = freshFulda()
    b.turn = 1
    expect(resolveObjectives(b, fuldaObjectives(), ctx(b, 0))).toBeNull()
    b.turn = 39
    const r = resolveObjectives(b, fuldaObjectives(), ctx(b, 0))
    expect(r).toEqual({ winner: 0, winReason: 'Hold Fulda through Day 13' })
  })

  it('a met GUIDE objective never ends the game, even a decapitation', () => {
    const b = freshFulda()
    b.turn = 10
    b.owners['hq-nato'] = 1 // Pact holds the NATO HQ at turn 10...
    const guidesOnly: Objective[] = [
      { id: 'pact-hq', side: 1, kind: 'captureHQ', role: 'guide', weight: 12, label: 'Capture the NATO HQ' },
    ]
    expect(objectiveMet(b, guidesOnly[0]!, queries)).toBe(true) // ...the guide IS met...
    expect(resolveObjectives(b, guidesOnly, ctx(b, 1))).toBeNull() // ...and the game goes on
    // Guides still reach the AI and after-action review through metObjectives — steering, never deciding.
    expect(metObjectives(b, guidesOnly, queries, 1).map((o) => o.id)).toEqual(['pact-hq'])
  })

  it('resolveFront tie rule: two sides meeting win conditions on the same turn — the ACTING side wins', () => {
    const b = freshFulda()
    b.turn = 39
    b.owners['hq-pact'] = 0 // NATO captureHQ win is met (immediate kind)
    b.owners.fulda = 1 // ...and Pact's captureTile on Fulda is also met
    const objs: Objective[] = [
      { id: 'nato-hq', side: 0, kind: 'captureHQ', role: 'win', weight: 12, label: 'Capture the Pact HQ' },
      ...fuldaObjectives(),
    ]
    const asNatoActs = resolveObjectives(b, objs, ctx(b, 0))
    expect(asNatoActs).toEqual({ winner: 0, winReason: 'Capture the Pact HQ' })
    const asPactActs = resolveObjectives(b, objs, ctx(b, 1))
    expect(asPactActs).toEqual({ winner: 1, winReason: 'Capture Fulda' })
    // Deterministic: same inputs, same verdict, every call.
    expect(resolveObjectives(b, objs, ctx(b, 0))).toEqual(asNatoActs)
    expect(resolveObjectives(b, objs, ctx(b, 1))).toEqual(asPactActs)
  })

  it("clock expiry: the attacker's OTHER win objectives beat the defender's deadline", () => {
    const b = freshFulda()
    b.turn = 39 // clock expires (turnLimit 39)
    b.owners.fulda = 1 // Pact captured Fulda during play — its win is met at the deadline
    const r = resolveObjectives(b, fuldaObjectives(), ctx(b, 0, 39))
    // nato-contain (survive) IS the deadline arbiter, but Pact's met capture takes priority.
    expect(r).toEqual({ winner: 1, winReason: 'Capture Fulda' })
  })

  it('clock expiry: no attacker win and deadline held, so the defender wins on its survive', () => {
    const b = freshFulda()
    b.turn = 39
    const r = resolveObjectives(b, fuldaObjectives(), ctx(b, 1, 39))
    expect(r).toEqual({ winner: 0, winReason: 'Prevent Pact advance past the Fulda line' })
  })

  it('clock-expiry fallback: deadline objective unmet and no attacker win → the opponent wins by default', () => {
    const b = freshFulda()
    b.turn = 36
    b.owners.hof = null // the deadline tile sits neutral at expiry
    const objs: Objective[] = [
      { id: 'nato-hold-hof', side: 0, kind: 'holdTile', target: 'hof', byTurn: 36, role: 'win', weight: 12, label: 'Hold Hof through Day 12' },
      { id: 'pact-hof', side: 1, kind: 'captureTile', target: 'hof', byTurn: 36, role: 'guide', weight: 10, label: 'Capture Hof' }, // guide: cannot steal it
    ]
    const r = resolveObjectives(b, objs, ctx(b, 0, 36))
    expect(r).toEqual({ winner: 1, winReason: 'clock expired — Hold Hof through Day 12 unmet' })
  })
})
