// Turn-based fights between a party and its foes. State is plain JSON and no function changes what it is given.
// Damage has no dice: `preview` and `act` use the same sum. Luck is only in which move a foe plans, and plans are shown.

// Fighters, skills, foe plans and turns.
import { applyStatus, modifiersOf, tickStatuses, type ActiveStatus, type StatusDef } from '../../status-effects/src/status.js'
import { composeEffects } from '../../strategy-core/src/effects.js'
import { defaultDamage } from '../../strategy-core/src/combat.js'

export type Side = 'hero' | 'foe'
export type Fighter = {
  id: string
  side: Side
  kind: string // a foe's entry in `rules.foes`; for heroes, your class id
  hp: number
  focus: number
  stats: Record<string, number> // maxHp, maxFocus, attack, power, defense, speed, and regen (focus a round)
  skills: string[]
  weak?: string[] // damage kinds that hurt half again as much and fill the stagger bar
  resist?: string[] // damage kinds that do half
  stagger: number
  maxStagger: number // 0: cannot be staggered
  reeling: boolean // loses its next turn, and takes a quarter more until then
  ward: number // soaks this much damage first
  statuses: ActiveStatus[]
  cooldowns: Record<string, number>
  phase: number
  plan: { skill: string; target: string } | null
}
export type BattleSkill = {
  target: 'foe' | 'foes' | 'ally' | 'allies' | 'self' | 'fallen' // as seen by the one who uses it
  damage?: number // times what the stat does against the target's defense
  stat?: string // default attack
  kind?: string // your word: blade, fire, frost
  hits?: number
  stagger?: number // extra stagger, whatever the kind
  heal?: number // times the user's power
  ward?: number // times the user's power
  raise?: number // stands a fallen ally up with this share of health
  cost?: number // focus
  gain?: number // focus for the user
  cooldown?: number // turns before it can be used again
  status?: { id: string; stacks?: number; self?: boolean }[]
  cleanse?: boolean // removes harmful statuses
}
export type BattleStatus = StatusDef & {
  harm?: boolean
  tick?: number // health lost per stack when the turn starts; below 0 heals
  skip?: boolean // loses the turn
  taunt?: boolean // single-target moves from the other side must go here
}
export type FoeMove = { skill: string; weight?: number; aim?: 'any' | 'weakest' | 'strongest' }
export type FoeBrain = { moves: FoeMove[]; phases?: { below: number; moves: FoeMove[]; say?: string }[] }
export type BattleRules = {
  skills: Record<string, BattleSkill>
  statuses: BattleStatus[]
  foes: Record<string, FoeBrain>
}
export type Battle = {
  fighters: Fighter[]
  queue: string[] // who still acts this round; the first one is up now
  round: number
  noFlee: boolean
  result: 'won' | 'lost' | 'fled' | null
}
export type BattleAction = { skill: string; target?: string } | { pass: true } | { flee: true }
export type BattleEvent =
  | { type: 'round'; round: number }
  | { type: 'use'; id: string; skill: string }
  | { type: 'hit'; id: string; amount: number; soaked: number; weak: boolean; resist: boolean }
  | { type: 'heal' | 'ward' | 'tick'; id: string; amount: number }
  | { type: 'status'; id: string; status: string; stacks: number }
  | { type: 'reel' | 'skip' | 'fall' | 'raise' | 'cleanse'; id: string }
  | { type: 'phase'; id: string; phase: number; say?: string }
  | { type: 'end'; result: 'won' | 'lost' | 'fled' }
export type BattlePreview = { id: string; damage: number; soaked: number; heal: number; ward: number; weak: boolean; resist: boolean; falls: boolean; reels: boolean }
type Rng = () => number

/** Makes a fighter at full health and focus. Pass `hp` or `focus` to carry them over from the last fight. */
export const makeFighter = (f: Pick<Fighter, 'id' | 'side' | 'kind' | 'stats' | 'skills'> & Partial<Fighter>): Fighter => ({
  hp: f.stats.maxHp, focus: f.stats.maxFocus ?? 0, stagger: 0, maxStagger: 0, reeling: false, ward: 0, statuses: [], cooldowns: {}, phase: 0, plan: null, ...f,
})
const find = (b: Battle, id: string | undefined): Fighter | undefined => b.fighters.find(f => f.id === id)
/** Fighters still standing, on one side or both. */
export const standing = (b: Battle, side?: Side): Fighter[] => b.fighters.filter(f => f.hp > 0 && (!side || f.side === side))
/** The fighter whose turn it is, or null once the fight is over. */
export const upNow = (b: Battle): Fighter | null => b.result ? null : find(b, b.queue[0]) ?? null
/** A fighter's stats with its statuses counted in. */
export const battleStats = (rules: BattleRules, f: Fighter): Record<string, number> => composeEffects(f.stats, modifiersOf(f.statuses, rules.statuses)).stats
const statusOf = (rules: BattleRules, id: string): BattleStatus => {
  const def = rules.statuses.find(s => s.id === id)
  if (!def) throw Error('Unknown status ' + id)
  return def
}
const skillOf = (rules: BattleRules, id: string): BattleSkill => {
  if (!Object.hasOwn(rules.skills, id)) throw Error('Unknown skill ' + id)
  return rules.skills[id]
}
const has = (rules: BattleRules, f: Fighter, trait: 'skip' | 'taunt'): boolean => f.statuses.some(s => statusOf(rules, s.id)[trait])

/** Who a skill may be pointed at. Skills that hit a whole side, or only the user, list everyone they reach. */
export function skillTargets(rules: BattleRules, b: Battle, userId: string, skillId: string): string[] {
  const user = find(b, userId), { target } = skillOf(rules, skillId)
  if (!user) return []
  if (target === 'self') return [userId]
  if (target === 'fallen') return b.fighters.filter(f => f.side === user.side && f.hp <= 0).map(f => f.id)
  if (target === 'ally' || target === 'allies') return standing(b, user.side).map(f => f.id)
  const foes = standing(b, user.side === 'hero' ? 'foe' : 'hero'), taunting = foes.filter(f => has(rules, f, 'taunt'))
  return (target === 'foe' && taunting.length ? taunting : foes).map(f => f.id)
}

const cooling = (f: Fighter, skill: string): number => Object.hasOwn(f.cooldowns, skill) ? f.cooldowns[skill] : 0
/** Why the fighter cannot use a skill now, or null when it can. Show it on the greyed button. */
export function skillBlocked(rules: BattleRules, b: Battle, userId: string, skillId: string): 'unknown' | 'cooldown' | 'focus' | 'no-target' | null {
  const user = find(b, userId)
  if (!user || !user.skills.includes(skillId) || !Object.hasOwn(rules.skills, skillId)) return 'unknown'
  if (cooling(user, skillId)) return 'cooldown'
  if ((rules.skills[skillId].cost ?? 0) > user.focus) return 'focus'
  return skillTargets(rules, b, userId, skillId).length ? null : 'no-target'
}

const reach = (rules: BattleRules, b: Battle, userId: string, skillId: string, target?: string): string[] => {
  const all = skillTargets(rules, b, userId, skillId)
  return ['foes', 'allies', 'self'].includes(rules.skills[skillId].target) ? all : target !== undefined && all.includes(target) ? [target] : []
}
// One target's share of a skill. Everything that shows or applies a number goes through here.
function effect(rules: BattleRules, user: Fighter, t: Fighter, s: BattleSkill): BattlePreview & { stagger: number } {
  const mine = battleStats(rules, user), theirs = battleStats(rules, t), hits = s.hits ?? 1
  const weak = !!s.kind && !!t.weak?.includes(s.kind), resist = !!s.kind && !!t.resist?.includes(s.kind)
  const each = s.damage ? Math.max(1, Math.round(defaultDamage(mine[s.stat ?? 'attack'] ?? 0, Math.max(0, theirs.defense ?? 0)) * s.damage * (weak ? 1.5 : resist ? 0.5 : 1) * (t.reeling ? 1.25 : 1))) : 0
  const total = each * hits, soaked = Math.min(t.ward, total), damage = Math.min(t.hp, total - soaked)
  const falls = damage > 0 && damage >= t.hp, power = Math.max(0, mine.power ?? 0)
  const raised = s.raise && t.hp <= 0 ? Math.max(1, Math.round(t.stats.maxHp * s.raise)) : 0
  const heal = raised || (t.hp > 0 && !falls ? Math.min(Math.round(power * (s.heal ?? 0)), t.stats.maxHp - t.hp) : 0)
  // A new ward replaces a smaller one, so this is only what it adds.
  const ward = falls ? 0 : Math.max(0, Math.round(power * (s.ward ?? 0)) - (t.ward - soaked))
  const stagger = s.damage || s.stagger ? (weak ? hits : 0) + (s.stagger ?? 0) : 0
  return { id: t.id, damage, soaked, heal, ward, weak, resist, falls, stagger, reels: !falls && !t.reeling && t.maxStagger > 0 && t.stagger + stagger >= t.maxStagger }
}
/** Exactly what a skill would do to each fighter it reaches. Works out of turn, so it also explains a foe's plan. */
export function preview(rules: BattleRules, b: Battle, userId: string, skillId: string, target?: string): BattlePreview[] {
  const user = find(b, userId)
  if (!user) return []
  return reach(rules, b, userId, skillId, target).map(id => {
    const { stagger: _, ...shown } = effect(rules, user, find(b, id)!, rules.skills[skillId])
    return shown
  })
}

// Where a plan lands now: a taunt or a fallen target moves it.
const aimed = (rules: BattleRules, b: Battle, f: Fighter): string | undefined => {
  const all = f.plan ? skillTargets(rules, b, f.id, f.plan.skill) : []
  return all.includes(f.plan!.target) ? f.plan!.target : all[0]
}
/** What every foe will do on its next turn. `skill` is null when it is about to lose that turn or has nothing it can use. */
export const foePlans = (rules: BattleRules, b: Battle): { id: string; skill: string | null; effects: BattlePreview[] }[] =>
  b.result ? [] : standing(b, 'foe').map(f => f.plan && !f.reeling && !has(rules, f, 'skip')
    ? { id: f.id, skill: f.plan.skill, effects: preview(rules, b, f.id, f.plan.skill, aimed(rules, b, f)) }
    : { id: f.id, skill: null, effects: [] })

// `ahead`: its next turn has not begun, so a cooldown of 1 will be over by then.
function planFor(rules: BattleRules, b: Battle, f: Fighter, rng: Rng, ahead = true): void {
  const brain = rules.foes[f.kind]
  if (!brain) throw Error('No moves for foe ' + f.kind)
  const moves = f.phase ? brain.phases![f.phase - 1].moves : brain.moves
  const ready = moves.filter(m => cooling(f, m.skill) <= (ahead ? 1 : 0) && (skillOf(rules, m.skill).cost ?? 0) <= f.focus && skillTargets(rules, b, f.id, m.skill).length)
  let roll = rng() * ready.reduce((n, m) => n + (m.weight ?? 1), 0)
  const move = ready.find(m => (roll -= m.weight ?? 1) < 0) ?? ready.at(-1)
  if (!move) { f.plan = null; return }
  const all = skillTargets(rules, b, f.id, move.skill).map(id => find(b, id)!)
  const byHealth = [...all].sort((x, y) => x.hp - y.hp)
  const pick = move.aim === 'weakest' ? byHealth[0] : move.aim === 'strongest' ? byHealth.at(-1)! : all[Math.min(all.length - 1, Math.floor(rng() * all.length))]
  f.plan = { skill: move.skill, target: pick.id }
}

function settle(b: Battle, out: BattleEvent[]): boolean {
  if (b.result) return true
  const result = !standing(b, 'hero').length ? 'lost' : !standing(b, 'foe').length ? 'won' : null
  if (!result) return false
  b.result = result
  b.queue = []
  out.push({ type: 'end', result })
  return true
}
function hurt(rules: BattleRules, b: Battle, t: Fighter, amount: number, out: BattleEvent[], rng: Rng, ahead = true): void {
  t.hp = Math.max(0, t.hp - amount)
  if (!t.hp) {
    Object.assign(t, { statuses: [], ward: 0, plan: null, reeling: false, stagger: 0 })
    b.queue = b.queue.filter(id => id !== t.id)
    out.push({ type: 'fall', id: t.id })
    return
  }
  const phases = t.side === 'foe' ? rules.foes[t.kind]?.phases ?? [] : [], before = t.phase
  while (t.phase < phases.length && t.hp <= t.stats.maxHp * phases[t.phase].below) t.phase++
  if (t.phase === before) return
  out.push({ type: 'phase', id: t.id, phase: t.phase, ...(phases[t.phase - 1].say && { say: phases[t.phase - 1].say }) })
  planFor(rules, b, t, rng, ahead)
}
function newRound(rules: BattleRules, b: Battle, out: BattleEvent[], rng: Rng): void {
  b.round++
  const speed = new Map(standing(b).map(f => [f.id, battleStats(rules, f).speed ?? 0]))
  b.queue = [...speed.keys()].sort((x, y) => speed.get(y)! - speed.get(x)!)
  if (b.round > 1) for (const f of standing(b)) f.focus = Math.min(f.stats.maxFocus ?? 0, f.focus + (f.stats.regen ?? 0))
  for (const f of standing(b, 'foe')) if (!f.plan) planFor(rules, b, f, rng)
  out.push({ type: 'round', round: b.round })
}
// Moves on until someone can act: burns tick, stunned and reeling fighters lose the turn.
function begin(rules: BattleRules, b: Battle, out: BattleEvent[], rng: Rng): void {
  while (!settle(b, out)) {
    if (!b.queue.length) newRound(rules, b, out, rng)
    const f = find(b, b.queue[0])!
    for (const [k, n] of Object.entries(f.cooldowns)) if (n > 1) f.cooldowns[k] = n - 1; else delete f.cooldowns[k]
    for (const s of [...f.statuses]) {
      const amount = (statusOf(rules, s.id).tick ?? 0) * s.stacks
      if (!amount || !f.hp) continue
      const real = amount > 0 ? Math.min(f.hp, amount) : Math.max(f.hp - f.stats.maxHp, amount)
      if (real) out.push({ type: 'tick', id: f.id, amount: real })
      if (real > 0) hurt(rules, b, f, real, out, rng, false); else f.hp -= real
    }
    if (!f.hp) continue
    const skip = has(rules, f, 'skip')
    f.statuses = tickStatuses(f.statuses, rules.statuses, 'turnStart')
    if (!f.reeling && !skip) {
      // The last one it could have helped or raised is gone: think again, in the open.
      for (const x of standing(b, 'foe')) if (x.plan && !skillTargets(rules, b, x.id, x.plan.skill).length) planFor(rules, b, x, rng, x !== f)
      return
    }
    f.reeling = false
    out.push({ type: 'skip', id: f.id })
    f.statuses = tickStatuses(f.statuses, rules.statuses, 'turnEnd')
    endTurn(rules, b, f, rng)
  }
}
// A foe plans its next move as soon as this one is over, so the player always sees it before acting.
function endTurn(rules: BattleRules, b: Battle, f: Fighter, rng: Rng): void {
  b.queue = b.queue.filter(id => id !== f.id)
  if (f.side === 'foe' && f.hp > 0 && standing(b, 'hero').length) planFor(rules, b, f, rng)
}

/** Starts a fight. The first event list may already hold turns lost to statuses. */
export function startBattle(rules: BattleRules, fighters: Fighter[], rng: Rng, options: { noFlee?: boolean } = {}): { battle: Battle; events: BattleEvent[] } {
  if (new Set(fighters.map(f => f.id)).size !== fighters.length) throw Error('Two fighters share an id')
  for (const s of rules.statuses) if (s.skip && s.decay === 'never') throw Error(`Status ${s.id} skips turns and never ends`)
  for (const f of fighters) if (f.side === 'foe') {
    const brain = Object.hasOwn(rules.foes, f.kind) ? rules.foes[f.kind] : undefined
    for (const m of [brain?.moves ?? [], ...(brain?.phases ?? []).map(p => p.moves)].flat()) if (!f.skills.includes(m.skill)) throw Error(`${f.id} plans ${m.skill}, which is not in its skills`)
  }
  const battle: Battle = { fighters: structuredClone(fighters), queue: [], round: 0, noFlee: !!options.noFlee, result: null }, events: BattleEvent[] = []
  begin(rules, battle, events, rng)
  return { battle, events }
}

/** Whether an action is allowed for the hero whose turn it is. */
export function canAct(rules: BattleRules, b: Battle, action: BattleAction): boolean {
  const user = upNow(b)
  if (!user || user.side !== 'hero') return false
  if ('pass' in action) return true
  if ('flee' in action) return !b.noFlee
  return !skillBlocked(rules, b, user.id, action.skill) && reach(rules, b, user.id, action.skill, action.target).length > 0
}

/**
 * Plays one turn. Pass the hero's action on a hero's turn, and nothing on a foe's turn: it does what it planned.
 * Call it again while `upNow` is a foe, so the screen can show each turn. Returns null when the action is not allowed.
 */
export function act(rules: BattleRules, before: Battle, action: BattleAction | undefined, rng: Rng): { battle: Battle; events: BattleEvent[] } | null {
  const b = structuredClone(before), user = upNow(b), out: BattleEvent[] = []
  if (!user) return null
  if (user.side === 'foe' ? action : !action || !canAct(rules, b, action)) return null
  if (action && 'flee' in action) {
    b.result = 'fled'
    b.queue = []
    return { battle: b, events: [{ type: 'end', result: 'fled' }] }
  }
  const move = action ? 'skill' in action ? action : null : (user.plan && { skill: user.plan.skill, target: aimed(rules, b, user) })
  if (move && !skillBlocked(rules, b, user.id, move.skill)) {
    const s = rules.skills[move.skill]
    out.push({ type: 'use', id: user.id, skill: move.skill })
    user.focus = Math.min(user.stats.maxFocus ?? 0, user.focus - (s.cost ?? 0) + (s.gain ?? 0))
    if (s.cooldown) user.cooldowns[move.skill] = s.cooldown
    const put = (t: Fighter, id: string, stacks = 1) => {
      t.statuses = applyStatus(t.statuses, rules.statuses, id, stacks)
      out.push({ type: 'status', id: t.id, status: id, stacks })
    }
    // Worked out before anything lands, so a skill that hits a whole side matches its preview.
    const parts = reach(rules, b, user.id, move.skill, move.target).map(id => ({ t: find(b, id)!, e: effect(rules, user, find(b, id)!, s) }))
    // Statuses it gains now must not lose a stack at the end of this same turn, so the others tick first.
    user.statuses = tickStatuses(user.statuses, rules.statuses, 'turnEnd')
    for (const { t, e } of parts) {
      if (s.damage) out.push({ type: 'hit', id: t.id, amount: e.damage, soaked: e.soaked, weak: e.weak, resist: e.resist })
      t.ward -= e.soaked
      if (e.reels) {
        Object.assign(t, { reeling: true, stagger: 0 })
        out.push({ type: 'reel', id: t.id })
      } else if (!t.reeling && t.maxStagger) t.stagger += e.stagger
      if (e.damage) hurt(rules, b, t, e.damage, out, rng)
      if (e.heal) {
        out.push(t.hp ? { type: 'heal', id: t.id, amount: e.heal } : { type: 'raise', id: t.id })
        t.hp += e.heal
      }
      if (!t.hp) continue
      if (e.ward) {
        t.ward += e.ward
        out.push({ type: 'ward', id: t.id, amount: e.ward })
      }
      if (s.cleanse && t.statuses.some(x => statusOf(rules, x.id).harm)) {
        t.statuses = t.statuses.filter(x => !statusOf(rules, x.id).harm)
        out.push({ type: 'cleanse', id: t.id })
      }
      for (const x of s.status ?? []) if (!x.self) put(t, x.id, x.stacks)
    }
    for (const x of s.status ?? []) if (x.self && user.hp) put(user, x.id, x.stacks)
  } else {
    user.statuses = tickStatuses(user.statuses, rules.statuses, 'turnEnd')
    out.push({ type: 'skip', id: user.id })
  }
  endTurn(rules, b, user, rng)
  begin(rules, b, out, rng)
  return { battle: b, events: out }
}

/** Reads a saved fight. Throws when these rules could not have made it, so your save's `decode` can refuse it. */
export function readBattle(rules: BattleRules, value: unknown): Battle {
  const b = value as Battle, need = (ok: unknown) => { if (!ok) throw Error('Invalid battle') }
  const count = (n: unknown): n is number => Number.isFinite(n) && (n as number) >= 0
  need(b && typeof b === 'object' && Array.isArray(b.fighters) && Array.isArray(b.queue) && Number.isSafeInteger(b.round) && b.round >= (b.result ? 0 : 1) && typeof b.noFlee === 'boolean')
  need([null, 'won', 'lost', 'fled'].includes(b.result))
  for (const f of b.fighters) {
    need(f && typeof f.id === 'string' && (f.side === 'hero' || f.side === 'foe') && f.stats && Object.values(f.stats).every(Number.isFinite) && f.stats.maxHp > 0)
    need(count(f.hp) && f.hp <= f.stats.maxHp && [f.focus, f.stagger, f.maxStagger, f.ward].every(count) && typeof f.reeling === 'boolean')
    need([f.weak ?? [], f.resist ?? []].every(l => Array.isArray(l) && l.every(k => typeof k === 'string')))
    need(Array.isArray(f.skills) && f.skills.every(k => Object.hasOwn(rules.skills, k)) && f.cooldowns && Object.values(f.cooldowns).every(count))
    need(Array.isArray(f.statuses) && f.statuses.every(s => rules.statuses.some(d => d.id === s.id) && Number.isSafeInteger(s.stacks) && s.stacks > 0))
    const phases = rules.foes[f.kind]?.phases?.length ?? 0
    need(f.side === 'hero' || (Object.hasOwn(rules.foes, f.kind) && Number.isSafeInteger(f.phase) && f.phase >= 0 && f.phase <= phases))
    need(f.plan === null || (Object.hasOwn(rules.skills, f.plan?.skill) && typeof f.plan.target === 'string'))
  }
  need(new Set(b.fighters.map(f => f.id)).size === b.fighters.length && b.queue.every(id => (find(b, id)?.hp ?? 0) > 0))
  need(b.result ? !b.queue.length : b.queue.length && standing(b, 'hero').length && standing(b, 'foe').length)
  return b
}
