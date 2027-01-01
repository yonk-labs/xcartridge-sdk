export { settleCounters } from '../../packages/meta-economy/src/settlement.js'
import type { Storage, Snapshot } from '../contracts/index.js'

// Settlement only becomes visible on a successful commit. On conflict or
// duplicate reload the authoritative revision, never apply speculative gains.
export async function claim<T>(slot: Storage, source: Snapshot<T>, id:string, update:(draft:T)=>T) {
  const next = structuredClone(source)
  next.state = update(next.state)
  next.revision++
  const status = await slot.commit(next,source.revision,[id])
  if (status === 'ok') return {status, snapshot:next}
  return {status,snapshot:await slot.load()}
}

export * from '../../packages/progression/src/index.js'
import { takePerk, type PerkDef } from '../../packages/progression/src/index.js'
export type Skill = PerkDef & { cost?:number; owner?:string; label?:string; /** Skill ids that cannot be learned alongside this one. */ excludes?:string[] }
export type Tree = { owner:string; level:number; earned:number; taken:string[] }

// Levels and spendable points can follow different curves. Previously learned
// nodes survive a later change to their unlock level. Respec reapplies gates.
export function skillTree(defs:Skill[]) {
  const nodes=new Map(defs.map(d=>[d.id,structuredClone(d)]))
  if (nodes.size!==defs.length) throw Error('Duplicate skill')
  const visited=new Set<string>(), visiting=new Set<string>()
  const conflicts=new Map<string,Set<string>>()
  function check(id:string) {
    if (visited.has(id)) return
    const node=nodes.get(id)
    if (!id || !node || visiting.has(id)) throw Error('Missing or cyclic skill prerequisite')
    if (!Number.isSafeInteger(node.cost??1) || (node.cost??1)<1 ||
        !Number.isSafeInteger(node.minLevel??0) || (node.minLevel??0)<0) throw Error('Invalid skill requirement')
    visiting.add(id)
    for (const parent of node.requires??[]) {
      check(parent)
      const owner=nodes.get(parent)?.owner
      if (owner && owner!==node.owner) throw Error('Unreachable skill prerequisite')
    }
    for (const other of node.excludes??[]) {
      if (!other || other===id || !nodes.has(other)) throw Error('Invalid excluded skill')
      ;(conflicts.get(id) ?? conflicts.set(id,new Set()).get(id)!).add(other)
      ;(conflicts.get(other) ?? conflicts.set(other,new Set()).get(other)!).add(id)
    }
    visiting.delete(id)
    visited.add(id)
  }
  for (const id of nodes.keys()) check(id)
  const ancestors = (id: string, out = new Set<string>()): Set<string> => {
    for (const parent of nodes.get(id)?.requires ?? []) if (!out.has(parent)) { out.add(parent); ancestors(parent, out) }
    return out
  }
  for (const id of nodes.keys()) {
    const blocked = conflicts.get(id)
    if (blocked) for (const req of ancestors(id)) if (blocked.has(req)) throw Error('Skill excludes its own prerequisite')
  }
  function points(s:Tree) {
    if (!Number.isSafeInteger(s.level) || s.level<0 || !Number.isSafeInteger(s.earned) || s.earned<0 ||
        new Set(s.taken).size!==s.taken.length) throw Error('Invalid skill state')
    let left=s.earned
    for (const id of s.taken) {
      const node=nodes.get(id)
      const blocked=conflicts.get(id)
      if (!node || (node.owner && node.owner!==s.owner) ||
          node.requires?.some(req=>!s.taken.includes(req)) ||
          (blocked && s.taken.some(other=>blocked.has(other)))) throw Error('Invalid learned skill')
      left-=node.cost??1
    }
    if (left<0) throw Error('Overspent points')
    return left
  }
  function learn(s:Tree,id:string):Tree | null {
    const node=nodes.get(id)
    const blocked=conflicts.get(id)
    if (!node || (node.owner && s.owner!==node.owner) || points(s)<(node.cost??1) ||
        (blocked && s.taken.some(other=>blocked.has(other)))) return null
    const taken=takePerk([node],s.taken,id,s.level)
    return taken ? {...s,taken} : null
  }
  return {points,learn,available:(s:Tree)=>[...nodes.keys()].filter(id=>learn(s,id)),
    respec:(s:Tree):Tree=>({...s,taken:[]})}
}

// Save the actual ordered choice and remaining budget. A generator update
// must never change an outstanding offer or allow the same decision twice.
export type Choice = { id:string; offers:string[]; rerolls:number; selected:string|null }
/** Creates an open choice from distinct offers with a number of rerolls. */
export function choice(id:string,offers:string[],rerolls:number):Choice {
  if (!id || !offers.length || offers.some(key=>!key) || new Set(offers).size!==offers.length ||
    !Number.isSafeInteger(rerolls) || rerolls<0) throw Error('Invalid offer')
  return {id,offers:[...offers],rerolls,selected:null}
}
/** Returns the choice with new offers and one reroll fewer, or null when already selected or out of rerolls. */
export function reroll(s:Choice,offers:string[]) {
  return s.selected!==null || !s.rerolls ? null : choice(s.id,offers,s.rerolls-1)
}
/** Returns the choice with the offer selected, or null when already selected or not on offer.
 * When choices can follow each other, pass the id of the choice on screen. A second click
 * then cannot answer the next one. */
export function select(s:Choice,id:string,shown=s.id) {
  return shown!==s.id || s.selected!==null || !s.offers.includes(id) ? null : {...s,selected:id}
}

// Discover recipes through events. Persist the recent events with the encounter,
// and keep unlocked ids and counts in the career. One pair can count once per trigger.
export type Experiment = {id:string; first:string; then:string; within:number; repeats:number}
export type Discoveries = {recent:Record<string,number>; counts:Record<string,number>; unlocked:string[]}
/** Returns an empty record of discoveries. */
export function discoveryBook():Discoveries {return {recent:{},counts:{},unlocked:[]}}
/** Validates two-event discovery rules and returns functions that record events and reset the recent ones between encounters. */
export function experiments(defs:Experiment[]){
 const triggers=new Map<string,Experiment[]>(), ids=new Set<string>()
 const key=(v:string)=>/^[a-z][\w-]*$/i.test(v)&&!(v in Object.prototype)
 for(const rule of defs){
   if(!key(rule.id)||ids.has(rule.id)||!key(rule.first)||!key(rule.then)||!Number.isFinite(rule.within)||rule.within<=0||!Number.isSafeInteger(rule.repeats)||rule.repeats<1)throw Error('Invalid experiment')
   ids.add(rule.id)
   triggers.set(rule.then,[...(triggers.get(rule.then)??[]),{...rule}])
 }
 return {
  record(book:Discoveries,event:string,time:number){
    if(!key(event)||!Number.isFinite(time)||time<0)throw Error('Invalid observation')
    const recent={...book.recent,[event]:time}, counts={...book.counts},unlocked=[...book.unlocked]
    for(const r of triggers.get(event)??[]){
     const start=book.recent[r.first]
     if(start===undefined||start>time||time-start>r.within||unlocked.includes(r.id))continue
     counts[r.id]=(counts[r.id]??0)+1
     if(counts[r.id]>=r.repeats)unlocked.push(r.id)
     delete recent[r.first]
    }
    return {recent,counts,unlocked}
  },
  resetEncounter(book:Discoveries){return {...book,recent:{}}}
 }
}
/** Returns the rank reached for a value and the next threshold, or null at the top. */
export function mastery(value:number, thresholds:readonly number[]){
 if(!Number.isSafeInteger(value)||value<0||thresholds.some((n,i)=>!Number.isSafeInteger(n)||n<=(thresholds[i-1]??0)))throw Error('Invalid mastery track')
 const rank=thresholds.filter(n=>value>=n).length
 return {rank,next:thresholds[rank]??null}
}

// The host owns combat and persists this record with its payout in the same save.
// Stage indices reject duplicated events after a retry or resume.
export type RiskRun = {
  cleared: number
  pot: number
  phase: 'playing' | 'deciding' | 'banked' | 'lost'
}
/** Creates a cash-out or continue ladder over the prizes and returns its start, check and step functions. */
export function riskLadder(prizes: readonly number[]) {
  const values = [...prizes]
  const valid = (v: number) => Number.isSafeInteger(v) && v >= 0
  if (!values.length || values.some(v=>!valid(v) || !v) ||
      !valid(values.reduce((n,v)=>n+v,0))) throw Error('Invalid prizes')
  const start = (): RiskRun => ({cleared:0,pot:0,phase:'playing'})
  function check(run: RiskRun) {
    if (!valid(run.cleared) || run.cleared > values.length ||
        !['playing','deciding','banked','lost'].includes(run.phase) ||
        (!run.cleared && ['deciding','banked'].includes(run.phase)) ||
        (run.cleared === values.length && run.phase !== 'banked') ||
        run.pot !== (['banked','lost'].includes(run.phase) ? 0 :
          values.slice(0,run.cleared).reduce((n,v)=>n+v,0))) throw Error('Invalid risk run')
  }
  function step(run: RiskRun, index: number, event: 'win'|'lose'|'bank'|'continue'):
    {run:RiskRun,payout:number}|null {
    check(run)
    const {cleared,pot,phase}=run
    if (index!==cleared) return null
    const bank = (count:number, payout:number) => ({
      run:{cleared:count,pot:0,phase:'banked' as const},payout
    })
    if (phase==='deciding') {
      if (event==='bank') return bank(cleared,pot)
      if (event==='continue') return {run:{...run,phase:'playing'},payout:0}
    } else if (phase==='playing') {
      if (event==='lose') return {run:{cleared,pot:0,phase:'lost'},payout:0}
      if (event==='win') {
        const next=pot+values[cleared]
        return cleared+1===values.length ? bank(cleared+1,next)
          : {run:{cleared:cleared+1,pot:next,phase:'deciding'},payout:0}
      }
    }
    return null
  }
  return {start,check,step}
}

// A checkpoint licenses alternatives for one socket. Persist purchases and
// selections, derive eligibility from permanent progress, never from attempts.
export type License = { id:string; socket:string; at:number; cost:number }
export type Arsenal = { owned:string[]; fitted:string[] }
/** Creates a shop of progress-gated licences and returns functions to list them and to buy or refit one. */
export function milestoneShop(defs:readonly License[]) {
  const valid=(v:number)=>Number.isSafeInteger(v)&&v>=0
  const catalog=new Map(defs.map(d=>[d.id,{...d}]))
  if(!defs.length||catalog.size!==defs.length||defs.some(d=>!d.id||!d.socket||!valid(d.at)||!valid(d.cost))) throw Error('Invalid licenses')
  function inspect(state:Arsenal, progress:number) {
    if(!valid(progress)||!Array.isArray(state.owned)||!Array.isArray(state.fitted)||
      new Set(state.owned).size!==state.owned.length||
      state.owned.some(id=>!catalog.has(id)||catalog.get(id)!.at>progress)||
      state.fitted.some(id=>!state.owned.includes(id))||
      new Set(state.fitted.map(id=>catalog.get(id)!.socket)).size!==state.fitted.length) throw Error('Invalid arsenal')
    return Array.from(catalog.values(), d=>({...d,locked:d.at>progress,owned:state.owned.includes(d.id),active:state.fitted.includes(d.id)}))
  }
  function fit(state:Arsenal,progress:number,cash:number,id:string) {
    const item=inspect(state,progress).find(d=>d.id===id)
    if(!valid(cash)||!item||item.locked||item.active)return null
    const price=item.owned?0:item.cost
    if(cash<price)return null
    const fitted=state.fitted.filter(k=>catalog.get(k)!.socket!==item.socket)
    return {cash:cash-price,state:{owned:item.owned?[...state.owned]:[...state.owned,id],fitted:[...fitted,id]}}
  }
  return {inspect,fit}
}

// Samples describe the build actually fielded. A catalog, XP balance or a
// different item serial is insufficient evidence of a changed play style.
export type CampaignTrace={
  length:number; cap:number; reserve:number
  samples:{mission:number; level:number; cash:number; build:Record<string,string>}[]
}
/** Checks sampled campaign snapshots for early level cap, cash build-up and builds that stop changing, and returns the issues found. */
export function auditCampaign({length,cap,reserve,samples}:CampaignTrace){
  const positive=(v:number)=>Number.isSafeInteger(v)&&v>0
  if(!positive(length)||!positive(cap)||!positive(reserve)||!Array.isArray(samples)||samples.length<2) throw Error('Invalid campaign limits or samples')
  const keys=Object.keys(samples[0].build)
  if(!keys.length)throw Error('Missing build')
  let previous=0,maxGap=0
  for(const {mission,level,cash,build} of samples){
    if(!positive(mission)||mission<=previous||mission>length||!positive(level)||level>cap||
      !Number.isSafeInteger(cash)||cash<0||!build||typeof build!=='object'||Array.isArray(build)||
      Object.keys(build).length!==keys.length||keys.some(k=>!k.trim()||!Object.hasOwn(build,k)||typeof build[k]!=='string'||!build[k].trim()))throw Error('Invalid campaign snapshot')
    maxGap=Math.max(maxGap,mission-previous)
    previous=mission
  }
  const last=samples[samples.length-1]
  const capBy=samples.find(s=>s.level===cap)?.mission??null
  const issues:string[]=[]
  if(last.mission!==length)issues.push('missing-finale')
  if(maxGap>Math.ceil(length/4))issues.push('sparse-samples')
  if(capBy!==null&&capBy<length*.7)issues.push('early-cap')
  const late=samples.find(s=>s.mission>=length*.6)
  if(late&&last.cash>reserve&&last.cash>late.cash)issues.push('growing-surplus')
  const tracks=keys.map(key=>{
    const seen=new Set([samples[0].build[key]])
    let lastNew=samples[0].mission
    for(const {mission,build} of samples.slice(1)){
      if(!seen.has(build[key]))lastNew=mission
      seen.add(build[key])
    }
    if(lastNew<=length*.6||seen.size===1)issues.push('stale:'+key)
    return {key,distinct:seen.size,lastNew}
  })
  return {metricGate:issues.length===0,issues,capBy,maxGap,tracks,finalCash:last.cash}
}
export { auditPacing, pacingChart, PACING, type Moment, type PacingIssue, type PacingLimits } from './pacing.js'
