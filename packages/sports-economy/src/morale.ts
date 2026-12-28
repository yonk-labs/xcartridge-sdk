// Morale and chemistry. Per-player morale lives in [0,100] and moves on events with DIMINISHING
// RETURNS: gains scale with remaining headroom and losses with distance from the floor, so
// repeating the same good news never rockets a player to 100. Team chemistry is a concave
// aggregate of morale, feeding one small performance multiplier.

/** Morale ledger: playerId → 0..100. Absent = neutral (50). */
export type MoraleState = Record<string, number>

export type MoraleEvent =
  | 'WIN'
  | 'LOSS'
  | 'PLAYING_TIME' // got the minutes their role promises
  | 'BENCHED'
  | 'CONTRACT_SATISFIED' // feels paid fairly
  | 'CONTRACT_SOUR' // feels underpaid / wants out
  | 'TEAM_CHEMISTRY' // positive locker-room event

/** Base deltas before diminishing-returns scaling. */
export const EVENT_DELTAS: Record<MoraleEvent, number> = {
  WIN: 6,
  LOSS: -5,
  PLAYING_TIME: 4,
  BENCHED: -7,
  CONTRACT_SATISFIED: 8,
  CONTRACT_SOUR: -10,
  TEAM_CHEMISTRY: 3,
}

/** Morale assumed for a player with no entry. */
export const NEUTRAL = 50

const clamp = (v: number): number => Math.min(100, Math.max(0, v))

/**
 * Apply one event. Positive deltas eat headroom (×(100−m)/100), negative
 * deltas eat altitude (×m/100) — the needle moves less the further it has
 * already moved in that direction. Returns a NEW state.
 */
export const applyMoraleEvent = (
  state: MoraleState,
  playerId: string,
  event: MoraleEvent,
  scale = 1,
): MoraleState => {
  const m = state[playerId] ?? NEUTRAL
  const d = EVENT_DELTAS[event] * scale
  const next = d >= 0 ? m + d * ((100 - m) / 100) : m + d * (m / 100)
  return { ...state, [playerId]: clamp(next) }
}

/**
 * Team chemistry: concave aggregate of roster morale (sqrt of the mean —
 * lifting a miserable locker room pays big, polishing a happy one barely
 * registers). Optional weights (e.g. starters count double). Empty roster →
 * neutral.
 */
export const teamChemistry = (state: MoraleState, playerIds: string[], weights?: Record<string, number>): number => {
  if (!playerIds.length) return NEUTRAL
  let sum = 0
  let wsum = 0
  for (const id of playerIds) {
    const w = weights?.[id] ?? 1
    sum += (state[id] ?? NEUTRAL) * w
    wsum += w
  }
  const mean = sum / wsum
  return 100 * Math.sqrt(mean / 100)
}

/**
 * The only place morale touches the sim: one bounded multiplier on player
 * output. chemistry 100 → 1+maxSwing, 0 → 1−maxSwing, 50 → 1. Default swing
 * ±8% — a tiebreaker, not a win button.
 */
export const performanceModifier = (chemistry: number, maxSwing = 0.08): number =>
  1 + maxSwing * (clamp(chemistry) - 50) / 50
