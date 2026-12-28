// Explicit claim, the player's "get the reward" action. Pure: checks that the goal is met now and
// not already claimed, then returns the reward to grant plus the new state to persist. The caller
// applies the reward (merge resources, award packs, grant cards, set flags).

// Claiming completed missions and collecting their rewards.
import { missionProgress } from './progress.js'
import { type Mission, type MissionsState, type ProgressContext, type Reward } from './types.js'

export type ClaimResult =
  | { ok: true; reward: Reward; state: MissionsState }
  | { ok: false; reason: 'not_found' | 'already_claimed' | 'not_complete' }

/** Claims a completed mission and returns its reward and new state, or a refusal reason. */
export const claim = (missions: Mission[], ctx: ProgressContext, state: MissionsState, missionId: string): ClaimResult => {
  const mission = missions.find((m) => m.id === missionId)
  if (!mission) return { ok: false, reason: 'not_found' }
  if (state.claimedIds.includes(missionId)) return { ok: false, reason: 'already_claimed' }
  if (missionProgress(mission, ctx, state).status !== 'claimable') return { ok: false, reason: 'not_complete' }
  return { ok: true, reward: mission.reward, state: { claimedIds: [...state.claimedIds, missionId] } }
}

/** Claim every currently-claimable mission at once (the "claim all" button). */
export const claimAll = (
  missions: Mission[],
  ctx: ProgressContext,
  state: MissionsState,
): { granted: { mission: Mission; reward: Reward }[]; state: MissionsState } => {
  let current = state
  const granted: { mission: Mission; reward: Reward }[] = []
  for (const m of missions) {
    const r = claim(missions, ctx, current, m.id)
    if (r.ok) {
      granted.push({ mission: m, reward: r.reward })
      current = r.state
    }
  }
  return { granted, state: current }
}
