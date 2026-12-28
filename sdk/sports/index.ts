export * from '../../packages/sports-economy/src/index.js'
export * from '../../packages/season-schedule/src/index.js'
export * from '../../packages/standings/src/index.js'

import { applyWorkload, advanceHealth, type PlayerHealth } from '../../packages/sports-economy/src/health.js'
import type { Fixture } from '../../packages/season-schedule/src/types.js'
import type { MatchResult } from '../../packages/standings/src/standings.js'

export type LeagueProgress = { round:number; results:MatchResult[] }
// Score all fixtures or none. Games own their scoring model and random stream.
export function playRound(schedule:readonly Fixture[],state:LeagueProgress,
  score:(match:Readonly<Fixture>)=>Pick<MatchResult,'homeScore'|'awayScore'>,expected=state.round) {
  if(expected!==state.round)return null
  const due=schedule.filter(f=>f.round===state.round)
  if(!due.length)return null
  const active=new Set<string>()
  for(const {home,away} of due){
    if(!home||!away||home===away||active.has(home)||active.has(away))throw Error('Invalid round pairing')
    active.add(home);active.add(away)
  }
  const played=due.map(f=>{
    const {homeScore,awayScore}=score({...f})
    if(![homeScore,awayScore].every(n=>Number.isSafeInteger(n)&&n>=0))throw Error('Invalid score')
    return {home:f.home,away:f.away,homeScore,awayScore}
  })
  return {round:state.round+1,results:[...state.results,...played],played}
}

/** Returns new health for a squad, adding workload to starters and resting and recovering everyone else. */
export function rotateLineup(health:readonly PlayerHealth[],starters:readonly number[],rules:{
  minutes:number;fatiguePerMinute:number;restDays:number;recoveryPerDay:number
}) {
  const active=new Set(starters)
  if(!active.size||active.size!==starters.length||starters.some(i=>!Number.isInteger(i)||!health[i]||health[i].injury))
    throw Error('Invalid or unavailable starter')
  return health.map((h,i)=>active.has(i)?
    applyWorkload(h,rules.minutes,{fatiguePerMinute:rules.fatiguePerMinute}):
    advanceHealth(h,{restDays:rules.restDays,gamesMissed:1,recoveryPerDay:rules.recoveryPerDay}))
}
