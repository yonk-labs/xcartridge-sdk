import { describe, expect, it } from 'vitest'
import { advanceYear, capRoom, isActive, payroll, signContract } from './contracts.js'
import { type LeagueState, type Player } from './types.js'

const P = (id: string, rating = 50): Player => ({ id, name: id, age: 25, rating, potential: rating })

const league = (): LeagueState => ({
  year: 2025,
  teams: {
    caps: { id: 'caps', players: [P('star')], contracts: [{ playerId: 'star', years: 3, salaryPerYear: 60, signingYear: 2025 }], picks: [] },
    empty: { id: 'empty', players: [], contracts: [], picks: [] },
  },
  freeAgents: [P('fa1'), P('fa2')],
})

const CFG = { cap: 100, minSalary: 1, maxYears: 5 }

describe('payroll / capRoom', () => {
  it('pin: only active contracts hit the cap', () => {
    const cs = [
      { playerId: 'a', years: 2, salaryPerYear: 30, signingYear: 2025 }, // 2025, 2026
      { playerId: 'b', years: 1, salaryPerYear: 20, signingYear: 2023 }, // expired
    ]
    expect(payroll(cs, 2025)).toBe(30)
    expect(payroll(cs, 2027)).toBe(0)
    expect(capRoom(cs, 2025, CFG)).toBe(70)
    expect(isActive(cs[0], 2026)).toBe(true)
    expect(isActive(cs[0], 2027)).toBe(false)
  })
})

describe('signContract', () => {
  it('pin: a signing that would push payroll over the cap rejects OVER THE CAP', () => {
    const r = signContract(league(), 'caps', 'fa1', { years: 2, salaryPerYear: 50 }, CFG)
    expect(r).toEqual({ ok: false, reason: 'OVER THE CAP' })
  })
  it('pin: a team with zero usable room rejects NO CAP ROOM', () => {
    const l = league()
    l.teams.caps.contracts = [{ playerId: 'star', years: 3, salaryPerYear: 100, signingYear: 2025 }]
    const r = signContract(l, 'caps', 'fa1', { years: 1, salaryPerYear: 1 }, CFG)
    expect(r).toEqual({ ok: false, reason: 'NO CAP ROOM' })
  })
  it('pin: rejects below-minimum salary and over-length deals verbatim', () => {
    expect(signContract(league(), 'caps', 'fa1', { years: 1, salaryPerYear: 0 }, CFG))
      .toEqual({ ok: false, reason: 'BELOW MIN SALARY' })
    expect(signContract(league(), 'caps', 'fa1', { years: 6, salaryPerYear: 1 }, CFG))
      .toEqual({ ok: false, reason: 'TOO MANY YEARS' })
  })
  it('pin: signing someone already under contract rejects PLAYER NOT FOUND', () => {
    expect(signContract(league(), 'caps', 'star', { years: 1, salaryPerYear: 1 }, CFG))
      .toEqual({ ok: false, reason: 'PLAYER NOT FOUND' })
  })
  it('pin: a legal signing moves the player off the pool and onto the cap', () => {
    const r = signContract(league(), 'caps', 'fa1', { years: 2, salaryPerYear: 40 }, CFG)
    if (!r.ok) throw new Error('expected ok')
    expect(r.value.freeAgents.map(p => p.id)).toEqual(['fa2'])
    expect(payroll(r.value.teams.caps.contracts, 2025)).toBe(100)
    expect(r.value.teams.caps.players.map(p => p.id)).toEqual(['star', 'fa1'])
  })
})

describe('advanceYear', () => {
  it('pin: expired contracts enter free agency; active ones stay', () => {
    const l = league()
    l.teams.caps.contracts.push({ playerId: 'rental', years: 1, salaryPerYear: 10, signingYear: 2025 })
    l.teams.caps.players.push(P('rental'))
    const next = advanceYear(l)
    expect(next.year).toBe(2026)
    expect(next.freeAgents.map(p => p.id)).toEqual(['fa1', 'fa2', 'rental'])
    expect(next.teams.caps.players.map(p => p.id)).toEqual(['star'])
    expect(next.teams.caps.players[0].age).toBe(26) // everyone aged a year
    expect(payroll(next.teams.caps.contracts, 2026)).toBe(60) // star's deal still on the books
  })
})
