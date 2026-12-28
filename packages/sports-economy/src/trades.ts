// Trades: multiple assets (players and picks) between two teams, judged by a CPU valuation.
// Each asset is valued through a GM persona, the offer as a signed net, and accepted above a
// threshold. Player value is ability on an age curve plus contract surplus (production above salary
// cost). applyTrade checks ownership, both sides' caps, then the value gap. A refusal returns a
// reason string and changes nothing.

import { type CapConfig, contractOf, payroll, isActive, validateCapConfig } from './contracts.js'
import { type Contract, type DraftPick, type LeagueState, type Player, type RejectReason, type Result, type TeamState } from './types.js'
import { valuePick } from './draft.js'

export type TradeAsset =
  | { kind: 'player'; playerId: string }
  | { kind: 'pick'; pick: DraftPick }

/** A two-team offer: `from` ships `give`, `to` ships `receive`. */
export type TradeOffer = { from: string; to: string; give: TradeAsset[]; receive: TradeAsset[] }

/** Persona, 0..1 each: winNow 1 = only current rating; frugality 1 = full salary penalty. */
export type GmProfile = { winNow: number; frugality: number }

export type ValuationOpts = {
  peakAge?: number // default 27
  /** Value lost per year away from peak, as a fraction of rating. Default 0.04. */
  ageSlope?: number
  /** League-average salary for converting surplus into value. Default 10. */
  avgSalary?: number
}

/** Age curve: 1.0 at peak, sloping off symmetrically, floored at 0.2. */
export const ageFactor = (age: number, opts: ValuationOpts = {}): number => {
  const peak = opts.peakAge ?? 27
  const slope = opts.ageSlope ?? 0.04
  return Math.max(0.2, 1 - slope * Math.abs(age - peak))
}

/**
 * One player's trade value for a GM persona. Ability is winNow-weighted
 * (rating × age curve now vs. potential × age curve at peak); contract
 * surplus = what the production is worth minus what the salary costs,
 * scaled by frugality (a cheap star is worth MORE, an overpaid one less).
 */
export const valuePlayer = (
  player: Player,
  contract: Contract | null,
  profile: GmProfile,
  opts: ValuationOpts = {},
): number => {
  const now = player.rating * ageFactor(player.age, opts)
  const upside = player.potential // potential is already "value at peak"
  const ability = now * profile.winNow + upside * (1 - profile.winNow)
  const avgSalary = opts.avgSalary ?? 10
  const surplus = contract ? avgSalary * (player.rating / 50) - contract.salaryPerYear : 0
  return ability + surplus * profile.frugality
}

const assetValue = (
  asset: TradeAsset,
  league: LeagueState,
  profile: GmProfile,
  opts: ValuationOpts,
): number => {
  if (asset.kind === 'pick') return valuePick(asset.pick)
  const player = findPlayer(league, asset.playerId)
  if (!player) throw new Error(`valueTrade: unknown player "${asset.playerId}"`)
  const holder = Object.values(league.teams).find(t => t.players.some(p => p.id === player.id))
  const contract = holder ? contractOf(holder, player.id, league.year) : null
  return valuePlayer(player, contract, profile, opts)
}

const findPlayer = (league: LeagueState, playerId: string): Player | null =>
  league.freeAgents.find(p => p.id === playerId) ??
  Object.values(league.teams).flatMap(t => t.players).find(p => p.id === playerId) ??
  null

/** Net value of the offer for the team RECEIVING it (they gain `give`, lose `receive`). */
export const valueTrade = (offer: TradeOffer, league: LeagueState, profile: GmProfile, opts: ValuationOpts = {}): number => {
  const gain = offer.give.reduce((s, a) => s + assetValue(a, league, profile, opts), 0)
  const lose = offer.receive.reduce((s, a) => s + assetValue(a, league, profile, opts), 0)
  return gain - lose
}

/** Would the `to` team's CPU accept? Non-throwing; rejection is normal play. */
export const respondToTrade = (
  offer: TradeOffer,
  league: LeagueState,
  profile: GmProfile,
  o: { threshold?: number } & ValuationOpts = {},
): { accept: boolean; value: number } => {
  const value = valueTrade(offer, league, profile, o)
  return { accept: value >= (o.threshold ?? 0), value }
}

const fail = <T>(reason: RejectReason): Result<T> => ({ ok: false, reason })

const owns = (team: TeamState, asset: TradeAsset): boolean =>
  asset.kind === 'player'
    ? team.players.some(p => p.id === asset.playerId)
    : team.picks.some(p => p.year === asset.pick.year && p.round === asset.pick.round && p.originalTeam === asset.pick.originalTeam && p.owner === team.id)

const moveAsset = (from: TeamState, to: TeamState, asset: TradeAsset, year: number): void => {
  if (asset.kind === 'player') {
    const i = from.players.findIndex(p => p.id === asset.playerId)
    to.players.push(from.players.splice(i, 1)[0])
    const ci = from.contracts.findIndex(c => c.playerId === asset.playerId && !c.released && isActive(c, year))
    if (ci >= 0) to.contracts.push(from.contracts.splice(ci, 1)[0])
  } else {
    const i = from.picks.findIndex(p => p.year === asset.pick.year && p.round === asset.pick.round && p.originalTeam === asset.pick.originalTeam)
    to.picks.push({ ...from.picks.splice(i, 1)[0], owner: to.id })
  }
}

/**
 * Execute a trade between two teams after validation. Checks: both teams
 * exist (throws — config error), every asset is owned by the shipping side
 * ('ASSET NOT OWNED'), both post-trade payrolls fit the cap ('NO CAP ROOM' /
 * 'OVER THE CAP'), and — when a cpu profile is supplied — the `to` side's
 * value gap clears the threshold ('TRADE REJECTED — VALUE GAP'). Pure.
 */
export type TradeOptions = { cpu?: GmProfile; threshold?: number; round?: number; deadlineRound?: number; rosterLimits?: { min: number; max: number } } & ValuationOpts

/** Validates a trade and returns the new league state, or the reason it was refused. */
export const applyTrade = (
  league: LeagueState,
  offer: TradeOffer,
  cfg: CapConfig,
  o: TradeOptions = {},
): Result<LeagueState> => {
  validateCapConfig(cfg)
  const from = league.teams[offer.from]
  const to = league.teams[offer.to]
  if (!from || !to) throw new Error('applyTrade: unknown team in offer')
  if (offer.from === offer.to) return fail('SELF TRADE')
  if (!offer.give.length && !offer.receive.length) return fail('EMPTY TRADE')
  if (o.deadlineRound !== undefined) {
    if (!Number.isSafeInteger(o.deadlineRound) || o.deadlineRound < 0 || !Number.isSafeInteger(o.round) || o.round! < 0) throw new Error('Trade deadline requires valid round indices')
    if (o.round! >= o.deadlineRound) return fail('TRADE DEADLINE PASSED')
  }
  const keys = [...offer.give, ...offer.receive].map(a => a.kind === 'player' ? JSON.stringify(['player', a.playerId]) : JSON.stringify(['pick', a.pick.year, a.pick.round, a.pick.originalTeam]))
  if (new Set(keys).size !== keys.length) return fail('DUPLICATE ASSET')
  for (const a of offer.give) if (!owns(from, a)) return fail('ASSET NOT OWNED')
  for (const a of offer.receive) if (!owns(to, a)) return fail('ASSET NOT OWNED')

  // Simulate the swap on shallow copies so cap checks see post-trade payrolls.
  const fromNext: TeamState = { ...from, players: [...from.players], contracts: [...from.contracts], picks: [...from.picks] }
  const toNext: TeamState = { ...to, players: [...to.players], contracts: [...to.contracts], picks: [...to.picks] }
  for (const a of offer.give) moveAsset(fromNext, toNext, a, league.year)
  for (const a of offer.receive) moveAsset(toNext, fromNext, a, league.year)

  if (o.rosterLimits) {
    const { min, max } = o.rosterLimits
    if (![min, max].every(n => Number.isSafeInteger(n) && n >= 0) || min > max) throw new Error('Invalid trade roster limits')
    if ([fromNext, toNext].some(t => t.players.length < min || t.players.length > max)) return fail('ROSTER LIMIT')
  }

  for (const t of [fromNext, toNext]) {
    if (payroll(t.contracts, league.year) > cfg.cap) return fail('OVER THE CAP')
  }

  if (o.cpu) {
    const value = valueTrade(offer, league, o.cpu, o)
    if (value < (o.threshold ?? 0)) return fail('TRADE REJECTED — VALUE GAP')
  }

  return { ok: true, value: { ...league, teams: { ...league.teams, [from.id]: fromNext, [to.id]: toNext } } }
}
