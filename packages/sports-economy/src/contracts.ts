// Contracts, salary cap and free agency. Contracts are flat and fully guaranteed: one number hits
// the cap each year until expiry, then the player joins the free-agent pool. A refused signing
// returns a reason string and never changes state.

import { type Contract, type LeagueState, type Player, type RejectReason, type Result, type TeamState } from './types.js'

export type CapConfig = {
  cap: number
  minSalary?: number // default 1
  maxYears?: number // default 5
}

/** Throws when the salary cap, minimum salary or maximum contract length is invalid. */
export const validateCapConfig = (cfg: CapConfig): void => {
  if (!Number.isFinite(cfg.cap) || cfg.cap < 0 || !Number.isFinite(cfg.minSalary ?? 1) || (cfg.minSalary ?? 1) < 0 || !Number.isSafeInteger(cfg.maxYears ?? 5) || (cfg.maxYears ?? 5) < 1) throw new Error('Invalid salary cap configuration')
}

/** Contract covers years signingYear .. signingYear+years-1. */
export const isActive = (c: Contract, year: number): boolean => year >= c.signingYear && year < c.signingYear + c.years

/** Total cap hit of a team's contracts in a given year. */
export const payroll = (contracts: Contract[], year: number): number =>
  contracts.reduce((s, c) => s + (isActive(c, year) ? c.salaryPerYear : 0), 0)

/** Returns the cap minus the payroll of the given contracts for a year. */
export const capRoom = (contracts: Contract[], year: number, cfg: CapConfig): number =>
  cfg.cap - payroll(contracts, year)

const fail = <T>(reason: RejectReason): Result<T> => ({ ok: false, reason })

/**
 * Sign a player (from the free-agent pool or a rookie) to a team. Pure:
 * returns a NEW league state on success, a verbatim reason on reject.
 * Checks, in order: player exists somewhere unsigned, salary floor, length
 * ceiling, then the cap — 'NO CAP ROOM' when nothing fits at all, else
 * 'OVER THE CAP' when this salary specifically doesn't fit.
 */
export const signContract = (
  league: LeagueState,
  teamId: string,
  playerId: string,
  terms: { years: number; salaryPerYear: number },
  cfg: CapConfig,
): Result<LeagueState> => {
  validateCapConfig(cfg)
  const team = league.teams[teamId]
  if (!team) throw new Error(`signContract: unknown team "${teamId}"`)
  const minSalary = cfg.minSalary ?? 1
  const maxYears = cfg.maxYears ?? 5

  const inPool = league.freeAgents.find(p => p.id === playerId)
  const signedSomewhere = Object.values(league.teams).some(t =>
    t.contracts.some(c => c.playerId === playerId && !c.released && isActive(c, league.year)))
  if (!inPool || signedSomewhere) return fail('PLAYER NOT FOUND')
  if (!Number.isSafeInteger(terms.years) || terms.years < 1 || !Number.isFinite(terms.salaryPerYear)) return fail('INVALID CONTRACT TERMS')
  if (terms.salaryPerYear < minSalary) return fail('BELOW MIN SALARY')
  if (terms.years > maxYears) return fail('TOO MANY YEARS')

  const room = capRoom(team.contracts, league.year, cfg)
  if (room < minSalary) return fail('NO CAP ROOM')
  if (terms.salaryPerYear > room) return fail('OVER THE CAP')

  const contract: Contract = { playerId, years: terms.years, salaryPerYear: terms.salaryPerYear, signingYear: league.year }
  const next: LeagueState = {
    ...league,
    freeAgents: league.freeAgents.filter(p => p.id !== playerId),
    teams: {
      ...league.teams,
      [teamId]: { ...team, players: [...team.players, inPool], contracts: [...team.contracts, contract] },
    },
  }
  return { ok: true, value: next }
}

/**
 * Advance the league one year: age every player, expire contracts whose term
 * ended, and move those players into the free-agent pool. Expired contracts
 * stay in the team's history (cap hit ends by `isActive`, not by deletion).
 */
export const advanceYear = (league: LeagueState): LeagueState => {
  const year = league.year + 1
  const age = (p: Player): Player => ({ ...p, age: p.age + 1 })
  const teams: Record<string, TeamState> = {}
  const released: Player[] = []
  for (const [id, team] of Object.entries(league.teams)) {
    const expiring = new Set(
      team.contracts.filter(c => !c.released && c.signingYear + c.years === year).map(c => c.playerId))
    teams[id] = {
      ...team,
      players: team.players.filter(p => !expiring.has(p.id)).map(age),
      contracts: team.contracts,
    }
    released.push(...team.players.filter(p => expiring.has(p.id)).map(age))
  }
  return { year, teams, freeAgents: [...league.freeAgents.map(age), ...released] }
}

/** Ids of everyone currently unsigned — the free-agency pool surface. */
export const freeAgentPool = (league: LeagueState): Player[] => league.freeAgents

/** The active contract a team holds on a player in a given year, if any. */
export const contractOf = (team: TeamState, playerId: string, year: number): Contract | null =>
  team.contracts.find(c => c.playerId === playerId && !c.released && isActive(c, year)) ?? null

/** Guaranteed salary remains on the releasing team's books until expiry. */
export const releasePlayer = (league: LeagueState, teamId: string, playerId: string): Result<LeagueState> => {
  const team = league.teams[teamId]
  if (!team) throw new Error(`releasePlayer: unknown team "${teamId}"`)
  const player = team.players.find(p => p.id === playerId)
  if (!player) return fail('PLAYER NOT FOUND')
  const next = structuredClone(league)
  next.teams[teamId].players = next.teams[teamId].players.filter(p => p.id !== playerId)
  next.teams[teamId].contracts = next.teams[teamId].contracts.map(c =>
    c.playerId === playerId && isActive(c, league.year) ? { ...c, released: true } : c)
  next.freeAgents.push({ ...player })
  return { ok: true, value: next }
}
