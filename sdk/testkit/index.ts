import { ensure, natural } from '../contracts/index.js'
import type { Command, Manifest, GameModule } from '../contracts/index.js'
import { createRuntime } from '../runtime/index.js'

/** Runs a game from a seed through the given commands and ticks and returns the final snapshot. */
export function replay<S,V>(m: Manifest, game: GameModule<S,V>, seed: number, commands: readonly Command[], ticks: number) {
  ensure(natural(ticks), 'Invalid tick count')
  const r = createRuntime(m,game,seed)
  for (const c of commands) r.enqueue(c)
  if (m.scheduler === 'calendar') {
    r.schedule(ticks)
    while (r.backlog) r.drain(100)
  } else for (let i = 0; i < ticks; i++) ensure(r.step(), 'Missing or illegal move at ' + (i+1))
  return r.snapshot(0)
}

// Validate the measured subset of the kit. A passing record cannot attest
// device provenance, visual correctness or the rest of the release checklist.
export function evidenceIssues(raw: unknown, gameId: string, buildHash: string): string[] {
  const issues: string[] = []
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return ['Expected a device record']
  const record = raw as Record<string,unknown>
  if (!gameId.trim() || record.gameId !== gameId) issues.push('Wrong game')
  if (!buildHash.trim() || record.buildHash !== buildHash) issues.push('Wrong build')
  for (const key of ['device','browser','os','temperature']) {
    const v = record[key]
    if (typeof v !== 'string' || !v.trim()) issues.push('Missing ' + key)
  }
  if (record.physical !== true) issues.push('Physical device required')
  if (!natural(record.durationSeconds) || record.durationSeconds < 900) issues.push('Need 15 minutes')
  if (typeof record.quality !== 'string' || !['low','mid','high'].includes(record.quality)) issues.push('Unknown quality')
  if (record.criticalErrors !== 0) issues.push('Critical errors')
  if (record.pauseLostCount !== 0 || !natural(record.pauseCount) || record.pauseCount < 30) issues.push('Need 30 successful pauses')
  if (record.saveRestorePassed !== true) issues.push('Save restore unproven')
  if (!natural(record.maxTicksPerFrame) || !record.maxTicksPerFrame || record.maxTicksPerFrame > 3) issues.push('Catch-up limit')
  const samples = record.samples as Record<string,unknown> | undefined
  const counts = record.counts as Record<string,unknown> | undefined
  for (const [key, limit] of Object.entries({ frameP95Ms:record.quality === 'low' ? 33.3 : 20, simP95Ms:8, pauseP95Ms:100, inputP95Ms:100 })) {
    const value = samples?.[key], count = counts?.[key]
    if (typeof value !== 'number' || !(value > 0 && value <= limit)) issues.push('Missing or over budget ' + key)
    if (!natural(count) || count < (key === 'pauseP95Ms' ? 30 : 1)) issues.push('Insufficient samples ' + key)
  }
  return issues
}
/** Returns the problems in a set of device test records, including any required device and browser with no valid run. */
export function deviceMatrix(records: unknown, gameId: string, buildHash: string) {
  if (!Array.isArray(records)) return ['Expected an array of physical device runs']
  const issues: string[] = []
  const required = new Set(['ios-safari','android-chrome','desktop-chrome','desktop-firefox'])
  for (const [i,r] of records.entries()) {
    const errors = evidenceIssues(r,gameId,buildHash)
    issues.push(...errors.map(e => 'Run ' + (i+1) + ' · ' + e))
    if (!errors.length) {
      const os = r.os.toLowerCase(), browser = r.browser.toLowerCase()
      if (/^ios\b/.test(os) && /^safari\b/.test(browser)) required.delete('ios-safari')
      if (/^android\b/.test(os) && /^chrome\b/.test(browser)) required.delete('android-chrome')
      if (/^(windows|linux|macos)\b/.test(os)) {
        if (/^chrome\b/.test(browser)) required.delete('desktop-chrome')
        if (/^firefox\b/.test(browser)) required.delete('desktop-firefox')
      }
    }
  }
  return [...issues,...[...required].map(device => 'Missing ' + device)]
}

// Measure identical seeds with one caller-supplied strategy change at a time.
// Retain the raw pairs so an average cannot hide a reproducible regression.
export function comparePilots<T extends Record<string,number>>(
 seeds:readonly number[], strategies:readonly string[], run:(seed:number,strategy:string)=>T
){
 ensure(seeds.length>0&&seeds.every(n=>natural(n))&&new Set(seeds).size===seeds.length,'Invalid seeds')
 ensure(strategies.length>1&&strategies.every(s=>s.trim())&&new Set(strategies).size===strategies.length,'Invalid strategies')
 let keys:string[]|undefined
 return strategies.map(strategy=>{
   const samples=seeds.map(seed=>{
     const values={...run(seed,strategy)}
     keys??=Object.keys(values)
     ensure(keys.length>0&&Object.keys(values).length===keys.length&&keys.every(k=>Object.hasOwn(values,k)&&Number.isFinite(values[k])),'Inconsistent pilot metrics')
     return {seed,values}
   })
   const mean=Object.fromEntries(keys!.map(k=>[k,samples.reduce((sum,s)=>sum+s.values[k],0)/samples.length]))
   return {strategy,mean,samples}
 })
}

type ScreenBox={left:number;top:number;right:number;bottom:number}
// Pass projected bounds and actual HUD rectangles in the same CSS coordinate system.
export function targetObstructions(target:ScreenBox,viewport:ScreenBox,panels:Record<string,ScreenBox>){
 const valid=(r:ScreenBox)=>[r.left,r.top,r.right,r.bottom].every(Number.isFinite)&&r.right>r.left&&r.bottom>r.top
 ensure(valid(target)&&valid(viewport),'Invalid projection')
 const issues:string[]=[]
 if(target.left<viewport.left||target.top<viewport.top||target.right>viewport.right||target.bottom>viewport.bottom)issues.push('viewport')
 for(const [name,r] of Object.entries(panels)){
   ensure(valid(r),'Invalid HUD bounds')
   if(target.left<r.right&&target.top<r.bottom&&target.right>r.left&&target.bottom>r.top)issues.push(name)
 }
 return issues
}

/** Pick the setting whose win rate lands closest to the target. `play` must deal what
 * the player will really get: average luck can hide one nearly unwinnable seed. */
export function tuneDifficulty<T>(settings:readonly T[], target:number, trials:number, play:(setting:T,trial:number)=>boolean) {
  ensure(settings.length > 0 && target >= 0 && target <= 1 && natural(trials) && trials > 0,'Invalid tuning run')
  const tried = settings.map(setting => {
    let wins = 0
    for (let trial = 0; trial < trials; trial++) if (play(setting,trial)) wins++
    return {setting,winRate:wins / trials}
  })
  const gap = (row:{winRate:number}) => Math.abs(row.winRate - target)
  return {best:tried.reduce((a,b)=>gap(b) < gap(a) ? b : a),tried}
}
