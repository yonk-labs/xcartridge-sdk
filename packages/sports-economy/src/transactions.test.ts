import { expect, it } from 'vitest'
import { applyTrade, type TradeOffer } from './trades.js'
import { signContract, payroll, releasePlayer } from './contracts.js'
import type { LeagueState } from './types.js'

const league = (): LeagueState => ({ year: 2026, freeAgents: [{ id: 'fa', name: 'FA', age: 20, rating: 60, potential: 80 }], teams: {
  a: { id: 'a', players: [{ id: 'p', name: 'P', age: 25, rating: 70, potential: 80 }], contracts: [
    { playerId: 'p', signingYear: 2020, years: 1, salaryPerYear: 99 },
    { playerId: 'p', signingYear: 2026, years: 2, salaryPerYear: 10 },
  ], picks: [{ year: 2027, round: 1, originalTeam: 'a', owner: 'a' }] },
  b: { id: 'b', players: [], contracts: [], picks: [] },
} })
const offer = (): TradeOffer => ({ from: 'a', to: 'b', give: [{ kind: 'player', playerId: 'p' }], receive: [] })
it('rejects self trades, duplicate player/pick assets, empty offers and closed deadlines atomically', () => {
  const l = league(), before = JSON.stringify(l), o = offer(), cap = { cap: 100 }
  expect(applyTrade(l, { ...o, to: 'a' }, cap)).toMatchObject({ ok: false, reason: 'SELF TRADE' })
  expect(applyTrade(l, { ...o, give: [o.give[0], o.give[0]] }, cap)).toMatchObject({ ok: false, reason: 'DUPLICATE ASSET' })
  const pick = l.teams.a.picks[0]
  expect(applyTrade(l, { ...o, give: [{ kind: 'pick', pick }, { kind: 'pick', pick: { ...pick } }] }, cap)).toMatchObject({ ok: false, reason: 'DUPLICATE ASSET' })
  expect(applyTrade(l, { ...o, give: [] }, cap)).toMatchObject({ ok: false, reason: 'EMPTY TRADE' })
  expect(applyTrade(l, o, cap, { round: 10, deadlineRound: 10 })).toMatchObject({ ok: false, reason: 'TRADE DEADLINE PASSED' })
  expect(JSON.stringify(l)).toBe(before)
})
it('moves the active contract and retains expired history on its original team', () => {
  const l = league(), result = applyTrade(l, offer(), { cap: 100 })
  if (!result.ok) throw new Error(result.reason)
  expect(payroll(result.value.teams.a.contracts, 2026)).toBe(0)
  expect(payroll(result.value.teams.b.contracts, 2026)).toBe(10)
  expect(result.value.teams.a.contracts[0].signingYear).toBe(2020)
  expect(result.value.teams.b.contracts).toHaveLength(1)
  expect(l.teams.a.players).toHaveLength(1)
})
it('checks both teams roster limits and rejects forged pick ownership', () => {
  const l = league(), o = offer()
  expect(applyTrade(l, o, { cap: 100 }, { rosterLimits: { min: 1, max: 2 } })).toMatchObject({ ok: false, reason: 'ROSTER LIMIT' })
  l.teams.a.picks[0].owner = 'b'
  expect(applyTrade(l, { ...o, give: [{ kind: 'pick', pick: l.teams.a.picks[0] }] }, { cap: 100 })).toMatchObject({ ok: false, reason: 'ASSET NOT OWNED' })
})
it('rejects nonfinite or zero-length contracts and malformed cap rules', () => {
  const l = league()
  for (const years of [0, -1, 1.5, NaN, Infinity]) expect(signContract(l, 'b', 'fa', { years, salaryPerYear: 2 }, { cap: 100 })).toMatchObject({ ok: false, reason: 'INVALID CONTRACT TERMS' })
  for (const salaryPerYear of [NaN, Infinity]) expect(signContract(l, 'b', 'fa', { years: 2, salaryPerYear }, { cap: 100 })).toMatchObject({ ok: false, reason: 'INVALID CONTRACT TERMS' })
  expect(() => signContract(l, 'b', 'fa', { years: 1, salaryPerYear: 2 }, { cap: NaN })).toThrow()
})
it('releases to free agency without deleting guaranteed cap obligations or allowing repeated release', () => {
  const l = league(), result = releasePlayer(l, 'a', 'p')
  if (!result.ok) throw new Error(result.reason)
  expect(result.value.teams.a.players).toEqual([])
  expect(result.value.freeAgents.map(p => p.id)).toContain('p')
  expect(payroll(result.value.teams.a.contracts, 2026)).toBe(10)
  expect(releasePlayer(result.value, 'a', 'p')).toMatchObject({ ok: false, reason: 'PLAYER NOT FOUND' })
  // Releasing a guaranteed player must allow another club to sign them; the old
  // obligation stays on A's books as dead salary, not as exclusive player rights.
  const signed = signContract(result.value, 'b', 'p', { years: 1, salaryPerYear: 2 }, { cap: 100 })
  expect(signed.ok).toBe(true)
})

it('keeps a re-signed player when their older released guarantee expires', async () => {
  const { advanceYear } = await import('./contracts.js')
  const released = releasePlayer(league(), 'a', 'p')
  if (!released.ok) throw new Error(released.reason)
  const signed = signContract(released.value, 'a', 'p', { years: 4, salaryPerYear: 2 }, { cap: 100 })
  if (!signed.ok) throw new Error(signed.reason)
  const next = advanceYear(advanceYear(signed.value))
  expect(next.teams.a.players.map(p => p.id)).toContain('p')
  expect(next.freeAgents.map(p => p.id)).not.toContain('p')
  expect(payroll(next.teams.a.contracts, next.year)).toBe(2)
})
