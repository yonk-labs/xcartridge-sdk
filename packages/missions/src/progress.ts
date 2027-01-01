// Progress evaluation — pure, no persistence. `state` goals are re-derived live
// from the context every call; only claimed-ness comes from MissionsState.

// Live progress and status for missions.
import { meetsRequirement, type Requirement } from './requirement.js'
import { type Mission, type MissionProgress, type MissionsState, type ProgressContext, type MissionStatus } from './types.js'

const clamp01 = (x: number): number => Math.max(0, Math.min(1, x))

/**
 * A plain `{ metric, gte }` leaf doubles as a progress display source (current value and target
 * value), so simple missions get a real progress bar with no extra authoring. Requirements with
 * upper/exact bounds (`lte`/`eq`) or compound clauses (`all`/`any`/`flag`) fall
 * back to authoritative boolean progress from `meetsRequirement`.
 */
const stateProgress = (req: Requirement, ctx: ProgressContext): { current: number; target: number; met: boolean } => {
  const met = meetsRequirement(req, ctx)
  if ('metric' in req && req.gte !== undefined && req.lte === undefined && req.eq === undefined) {
    const target = req.gte
    const current = ctx.metrics?.[req.metric] ?? 0 // nothing counted yet: 0 of 10, and not 0 of 1
    return { current: Math.min(current, target), target, met }
  }
  return { current: met ? 1 : 0, target: 1, met }
}

/** Returns a mission's current value, target, fraction and status. */
export const missionProgress = (mission: Mission, ctx: ProgressContext, state: MissionsState): MissionProgress => {
  const claimed = state.claimedIds.includes(mission.id)
  const evald =
    mission.goal.kind === 'counter'
      ? (() => {
          const current = ctx.counters?.[mission.goal.counterKey] ?? 0
          const target = mission.goal.target
          return { current, target, met: target <= 0 || current >= target }
        })()
      : stateProgress(mission.goal.requirement, ctx)
  const { current, target, met } = evald
  const fraction = target <= 0 ? (met ? 1 : 0) : clamp01(current / target)
  const expired = mission.expiresBy !== undefined && ctx.now !== undefined && ctx.now > mission.expiresBy
  const status: MissionStatus = claimed ? 'claimed' : met ? 'claimable' : expired ? 'failed' : 'in_progress'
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
