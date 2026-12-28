// packages/missions: declarative missions and rewards. Pure, dependency-free, genre-agnostic.
// Import what you need; delete what you don't.

export * as requirement from './requirement.js'
export * as types from './types.js'
export * as progress from './progress.js'
export * as claim_ from './claim.js' // `claim` collides with the named fn below
export * as config from './config.js'

export { type Requirement, type GateContext, meetsRequirement } from './requirement.js'
export {
  type Bag, type MissionGoal, type Reward, type Mission,
  type ProgressContext, type MissionStatus, type MissionProgress, type MissionsState,
  emptyMissionsState,
} from './types.js'
export { missionProgress, listMissions } from './progress.js'
export { claim, claimAll, type ClaimResult } from './claim.js'
export { type MissionsConfig, validateMissionsConfig } from './config.js'
