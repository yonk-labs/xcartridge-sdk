import { describe, expect, it } from 'vitest'
import {
  ageFactor,
  applyTrade,
  respondToTrade,
  valuePlayer,
  valueTrade,
  type GmProfile,
  type TradeOffer,
} from './trades.js'
import { type CapConfig } from './contracts.js'
import { type LeagueState, type Player, type TeamState } from './types.js'

const P = (id: string, age: number, rating: number, potential = rating): Player => ({
  id, name: id, age, rating, potential,
})

const team = (id: string, players: Player[], salaries: Record<string, number>, pickRounds: number[] = []): TeamState => ({
  id,
  players,
  contracts: players.map((p) => ({
    playerId: p.id,
    years: 3,
    salaryPerYear: salaries[p.id] ?? 5,
    signingYear: 2025,
  })),
  picks: pickRounds.map((round) => ({ year: 2030, round, originalTeam: id, owner: id })),
})

const league = (): LeagueState => ({
  year: 2025,
  teams: {
    contenders: team('contenders', [P('star', 27, 80)], { star: 5 }, [1]),
    rebuilders: team('rebuilders', [P('youth', 22, 40, 90)], { youth: 8 }, [2]),
  },
  freeAgents: [],
})

const CFG: CapConfig = { cap: 100, minSalary: 1, maxYears: 5 }
const BALANCED: GmProfile = { winNow: 0.5, frugality: 0.5 }

const starForYouth: TradeOffer = {
  from: 'contenders',
  to: 'rebuilders',
  give: [{ kind: 'player', playerId: 'star' }],
  receive: [
    { kind: 'player', playerId: 'youth' },
    { kind: 'pick', pick: { year: 2030, round: 2, originalTeam: 'rebuilders', owner: 'rebuilders' } },
  ],
}

describe('ageFactor / valuePlayer', () => {
  it('the age curve peaks at 27 and floors at 0.2 — decline is slope, not a cliff', () => {
    expect(ageFactor(27)).toBe(1)
    expect(ageFactor(37)).toBeCloseTo(0.6, 10)
    expect(ageFactor(80)).toBe(0.2) // floored, never zero
  })

  it('the same rating is worth more now at peak age than post-decline', () => {
    const winNow: GmProfile = { winNow: 1, frugality: 0 }
    expect(valuePlayer(P('a', 27, 80), null, winNow)).toBe(80)
    expect(valuePlayer(P('b', 37, 80), null, winNow)).toBeCloseTo(48, 10)
  })

  it('winNow vs rebuild: a low-rating high-ceiling youth is a rebuild asset, not a win-now one', () => {
    const rebuild: GmProfile = { winNow: 0, frugality: 0 }
    const winNow: GmProfile = { winNow: 1, frugality: 0 }
    const youth = P('youth', 22, 40, 90)
    expect(valuePlayer(youth, null, rebuild)).toBe(90) // potential = value at peak
    expect(valuePlayer(youth, null, winNow)).toBeLessThan(valuePlayer(youth, null, rebuild))
  })

  it('frugality: a cheap star is worth MORE than the same star on a bloated deal', () => {
    const frugal: GmProfile = { winNow: 1, frugality: 1 }
    const bargain = valuePlayer(P('s', 27, 80), { playerId: 's', years: 3, salaryPerYear: 5, signingYear: 2025 }, frugal)
    const bloated = valuePlayer(P('s', 27, 80), { playerId: 's', years: 3, salaryPerYear: 30, signingYear: 2025 }, frugal)
    expect(bargain).toBe(80 + (10 * 1.6 - 5)) // ability + contract surplus
    expect(bloated).toBeLessThan(80) // overpaid: negative surplus drags value
  })
})

describe('valueTrade / respondToTrade', () => {
  it('valuation is symmetric-ish: the same offer reads exact opposites from the two ends', () => {
    const l = league()
    const forward = valueTrade(starForYouth, l, BALANCED)
    const reversed: TradeOffer = {
      from: starForYouth.to,
      to: starForYouth.from,
      give: starForYouth.receive,
      receive: starForYouth.give,
    }
    expect(valueTrade(reversed, l, BALANCED)).toBe(-forward)
  })

  it('respondToTrade gates on the threshold without throwing — rejection is normal play', () => {
    const l = league()
    const robbery: TradeOffer = {
      from: 'rebuilders',
      to: 'contenders',
      give: [{ kind: 'pick', pick: { year: 2030, round: 7, originalTeam: 'rebuilders', owner: 'rebuilders' } }],
      receive: [{ kind: 'player', playerId: 'star' }],
    }
    const verdict = respondToTrade(robbery, l, BALANCED)
    expect(verdict.accept).toBe(false)
    expect(verdict.value).toBeLessThan(0)
    // The same CPU taking the star for nothing jumps at it:
    const gift: TradeOffer = { ...robbery, give: [{ kind: 'player', playerId: 'star' }], receive: [] }
    expect(respondToTrade(gift, l, BALANCED).accept).toBe(true)
  })
})

describe('applyTrade', () => {
  it('a legal trade moves players WITH their contracts and picks WITH their originalTeam', () => {
    const before = league()
    const r = applyTrade(before, starForYouth, CFG)
    if (!r.ok) throw new Error(`expected ok, got ${r.reason}`)
    const { contenders, rebuilders } = r.value.teams
    // contenders SHIP `give` (star), RECEIVE `receive` (youth):
    expect(rebuilders.players.map((p) => p.id)).toEqual(['star'])
    expect(rebuilders.contracts.some((c) => c.playerId === 'star')).toBe(true)
    expect(contenders.players.map((p) => p.id)).toEqual(['youth'])
    expect(contenders.contracts.some((c) => c.playerId === 'star')).toBe(false)
    // The contender keeps its own pick, gains the rebuilder's — originalTeam survives:
    const gained = contenders.picks.find((p) => p.round === 2)!
    expect(gained.owner).toBe('contenders')
    expect(gained.originalTeam).toBe('rebuilders')
    expect(rebuilders.picks).toEqual([])
    // Purity — the league we passed in is untouched:
    expect(before.teams.contenders.players.map((p) => p.id)).toEqual(['star'])
  })

  it('shipping an asset you do not own rejects ASSET NOT OWNED and mutates nothing', () => {
    const theft: TradeOffer = {
      from: 'contenders',
      to: 'rebuilders',
      give: [{ kind: 'player', playerId: 'youth' }], // belongs to the other side
      receive: [],
    }
    expect(applyTrade(league(), theft, CFG)).toEqual({ ok: false, reason: 'ASSET NOT OWNED' })
  })

  it('a swap that pushes a receiving side over the cap rejects OVER THE CAP', () => {
    // Contenders give star (5) and take on youth's salary: at 95 they fit
    // under a 100 cap, at 105 the same trade is dead.
    const at95 = league()
    at95.teams.rebuilders.contracts = [{ playerId: 'youth', years: 3, salaryPerYear: 95, signingYear: 2025 }]
    expect(applyTrade(at95, starForYouth, CFG).ok).toBe(true)
    const at105 = league()
    at105.teams.rebuilders.contracts = [{ playerId: 'youth', years: 3, salaryPerYear: 105, signingYear: 2025 }]
    expect(applyTrade(at105, starForYouth, CFG)).toEqual({ ok: false, reason: 'OVER THE CAP' })
  })

  it('with a cpu profile, a one-sided offer rejects TRADE REJECTED — VALUE GAP', () => {
    const robbery: TradeOffer = {
      from: 'rebuilders',
      to: 'contenders',
      give: [{ kind: 'pick', pick: { year: 2030, round: 2, originalTeam: 'rebuilders', owner: 'rebuilders' } }],
      receive: [{ kind: 'player', playerId: 'star' }],
    }
    expect(applyTrade(league(), robbery, CFG, { cpu: BALANCED })).toEqual({
      ok: false,
      reason: 'TRADE REJECTED — VALUE GAP',
    })
  })
})
