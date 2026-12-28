// Mission/reward data model. A mission is pure data: a goal to evaluate against
// game state, and a reward to grant once. Genre-agnostic — "own 10 rares" and
// "found your 3rd colony" are the same shape, just a different metric name.

// Mission and reward data types and the empty state.
import { type Requirement } from './requirement.js'

export type Bag = Partial<Record<string, number>>

/**
 * How a goal is evaluated:
 *  - state:   re-derived live from a snapshot the game hands in (own N rares
 *             right now, level >= 5 right now). No persisted progress needed —
 *             "complete" is just "does the current state satisfy this".
 *  - counter: compares a named running total the GAME maintains (packsOpened,
 *             planetsSettled) against a target. Missions doesn't accumulate the
 *             counter itself — it only reads the number you give it. An "event
 *             achievement" (win a 5-star match) is a `state` goal in disguise:
 *             have the game roll the event into a running metric (bestMatchRating)
 *             and gate on that.
 */
export type MissionGoal =
  | { kind: 'state'; requirement: Requirement }
  | { kind: 'counter'; counterKey: string; target: number }

export type Reward = {
  resources?: Bag // currency/resources, merge into your ledger Bag
  packs?: Record<string, number> // packId -> count of opens granted
  cards?: string[] // specific card/unit/item def ids granted directly
  flags?: string[] // achievement flags set on claim (can gate later missions)
}

export type Mission = {
  id: string
  label: string
  description?: string
  goal: MissionGoal
  reward: Reward
  // Optional ladder grouping ("families"): missions
  // sharing a `family` render as one escalating chain, ordered by `tier`.
  family?: string
  familyLabel?: string
  tier?: number
  // Timing (both optional, independent, same unit as ctx.now — turn/week/timestamp,
  // your choice). Neither makes a mission repeatable; each still claims once.
  expiresBy?: number // deadline: unmet + now > expiresBy -> status 'failed' (like byTurn in packages/objectives)
  availableFrom?: number // window start: excluded from listMissions before this
  availableUntil?: number // window end: excluded from listMissions after this (even if claimed — a seasonal mission leaves with its season)
}

/** What the game knows right now, for evaluating goals. */
export type ProgressContext = {
  metrics?: Record<string, number>
  flags?: string[]
  counters?: Record<string, number>
  now?: number // turn/week/timestamp — compared against expiresBy/availableFrom/availableUntil
}

export type MissionStatus = 'in_progress' | 'claimable' | 'claimed' | 'failed'

export type MissionProgress = {
  current: number
  target: number
  fraction: number // 0..1, clamped
  status: MissionStatus
}

/** Persisted state: ONLY the claimed ids. Progress is always re-derived live. */
export type MissionsState = { claimedIds: string[] }

/** Returns mission state with nothing claimed. */
export const emptyMissionsState = (): MissionsState => ({ claimedIds: [] })
