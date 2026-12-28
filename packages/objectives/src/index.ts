// packages/objectives: typed per-side scenario objectives with deadlines. byTurn objectives cannot
// fire before their deadline, capture kinds never count what a side owned at start, guide
// objectives steer the AI but never end a game, and one arbiter decides who won and why
// (winReason).

export {
  type Side,
  type ObjectiveKind,
  type Objective,
  type WinObjective,
  type GuideObjective,
  isWinObjective,
  type ObjectiveQueries,
  objectiveMet,
  metObjectives,
  anyWin,
  type Resolution,
  type ResolveCtx,
  resolveObjectives,
} from './objectives.js'
