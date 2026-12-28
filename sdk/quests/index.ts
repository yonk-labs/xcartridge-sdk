import { listMissions, claim, type Mission, type MissionsState, type ProgressContext } from '../../packages/missions/src/index.js'
export * from '../../packages/missions/src/index.js'
export * from '../../packages/quest-graph/src/index.js'
export * as objectives from '../../packages/objectives/src/objectives.js'
export type Quest = Mission & { after?:string[]; exclusiveGroup?:string }
export type Journal = MissionsState & { pinned?:string }

/** Returns the quests currently open to the player and which one is pinned. */
export function journal(quests:Quest[], ctx:ProgressContext, state:Journal) {
  const completed=new Set(state.claimedIds)
  const locked=new Set(quests.filter(q=>q.exclusiveGroup && completed.has(q.id)).map(q=>q.exclusiveGroup))
  const visible=quests.filter(q=>!completed.has(q.id) && (!q.exclusiveGroup || !locked.has(q.exclusiveGroup))
    && (q.after??[]).every(id=>completed.has(id)))
  const active=listMissions(visible,ctx,state).filter(q=>q.progress.status!=='failed')
  const pinned=active.find(q=>q.id===state.pinned)?.id ?? active[0]?.id
  return {active,pinned}
}
/** Claims an open quest and returns the new state and reward, or null when it cannot be claimed. */
export function finish(quests:Quest[], ctx:ProgressContext, state:Journal, id:string) {
  const {active}=journal(quests,ctx,state)
  const result=claim(active,ctx,state,id)
  if (!result.ok) return null
  const next={...result.state,pinned:state.pinned}
  next.pinned=journal(quests,ctx,next).pinned
  return {state:next,reward:result.reward}
}
