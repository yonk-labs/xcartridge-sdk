// Progress evaluation — pure, no persistence. `state` goals are re-derived live
// from the context every call; only claimed-ness comes from MissionsState.

// Live progress and status for missions.
import { meetsRequirement, type Requirement } from './requirement.js'
import { type Mission, type MissionProgress, type MissionsState, type ProgressContext, type MissionStatus } from './types.js'

const clamp01 = (x: number): number => Math.max(0, Math.min(1, x))

/**
 * A plain `{ metric, gte|eq }` leaf doubles as a progress display source (current value and target
 * value), so simple missions get a real progress bar with no extra authoring. Compound requirements
 * (`all`/`any`/`flag`) have no obvious continuous progress, so they fall back to boolean (0 or 1).
 */
const stateProgress = (req: Requirement, ctx: ProgressContext): { current: number; target: number } => {
  if ('metric' in req) {
    const target = req.gte ?? req.eq ?? 1
    const current = ctx.metrics?.[req.metric] ?? 0
    return { current: Math.min(current, target), target }
  }
  const met = meetsRequirement(req, ctx)
  return { current: met ? 1 : 0, target: 1 }
}

/** Returns a mission's current value, target, fraction and status. */
export const missionProgress = (mission: Mission, ctx: ProgressContext, state: MissionsState): MissionProgress => {
  const claimed = state.claimedIds.includes(mission.id)
  const { current, target } =
    mission.goal.kind === 'counter'
      ? { current: ctx.counters?.[mission.goal.counterKey] ?? 0, target: mission.goal.target }
      : stateProgress(mission.goal.requirement, ctx)
  const fraction = target <= 0 ? 1 : clamp01(current / target)
  const expired = mission.expiresBy !== undefined && ctx.now !== undefined && ctx.now > mission.expiresBy
  const status: MissionStatus = claimed ? 'claimed' : fraction >= 1 ? 'claimable' : expired ? 'failed' : 'in_progress'
  return { current, target, fraction, status }
}

/** Is this mission currently on offer? (outside its availability window = hidden,
 * regardless of claimed/failed status — a seasonal mission leaves with its season). */
const isOffered = (mission: Mission, ctx: ProgressContext): boolean => {
  if (ctx.now === undefined) return true
  if (mission.availableFrom !== undefined && ctx.now < mission.availableFrom) return false
  if (mission.availableUntil !== undefined && ctx.now > mission.availableUntil) return false
  return true
}

/** The list a /missions screen renders: every currently-offered mission + its live progress. */
export const listMissions = (
  missions: Mission[],
  ctx: ProgressContext,
  state: MissionsState,
): (Mission & { progress: MissionProgress })[] =>
  missions.filter((m) => isOffered(m, ctx)).map((m) => ({ ...m, progress: missionProgress(m, ctx, state) }))
