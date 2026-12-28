// packages/sports-economy core types. All state is plain serializable data; every function is pure
// and returns new state. Refusals are results, not exceptions:
// `{ ok: true, ... } | { ok: false, reason: 'FIXED STRING' }`.

/** A rated athlete. `rating` = current ability, `potential` = ceiling (0..100 scale). */
export type Player = {
  id: string
  name: string
  age: number
  rating: number
  potential: number
  position?: string
}

/** Fully guaranteed, flat salary. Covers years `signingYear .. signingYear+years-1`. */
export type Contract = {
  playerId: string
  years: number
  salaryPerYear: number
  signingYear: number
  /** Guaranteed dead salary after release: hits the cap but conveys no rights. */
  released?: boolean
}

/** A draft pick is a tradeable asset. `owner` changes hands in trades;
 * `originalTeam` records whose slot it is (lottery/order use originalTeam). */
export type DraftPick = {
  year: number
  round: number
  originalTeam: string
  owner: string
}

/** One side's ledger: rostered players, their contracts, owned picks. */
export type TeamState = {
  id: string
  players: Player[]
  contracts: Contract[]
  picks: DraftPick[]
}

/** Whole-league economy state. Free agents = players with no active contract. */
export type LeagueState = {
  year: number
  teams: Record<string, TeamState>
  freeAgents: Player[]
}

/** Fixed reject reasons. A refusal is normal play, not an exception. */
export type RejectReason =
  | 'OVER THE CAP' // room exists but this salary doesn't fit
  | 'NO CAP ROOM' // room is zero or negative — nothing fits
  | 'BELOW MIN SALARY'
  | 'TOO MANY YEARS'
  | 'PLAYER NOT FOUND'
  | 'ASSET NOT OWNED'
  | 'TRADE REJECTED — VALUE GAP'
  | 'SELF TRADE'
  | 'DUPLICATE ASSET'
  | 'EMPTY TRADE'
  | 'TRADE DEADLINE PASSED'
  | 'ROSTER LIMIT'
  | 'INVALID CONTRACT TERMS'

export type Result<T> = { ok: true; value: T } | { ok: false; reason: RejectReason }
