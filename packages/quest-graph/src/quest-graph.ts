// Story quests as plain data. A quest is a set of steps, and finishing one opens the next.
// The log keeps only the path the player took. Open steps, flags and items are worked out from it,
// so a quest that gains an item or a step later also works in saves made before.

// Quest steps, choices, the log and the rules that move it forward.
import { meetsRequirement, type GateContext, type Requirement } from '../../missions/src/requirement.js'

export type Items = Record<string, number>
/** What finishing something does. */
export type QuestEffects<R = unknown> = {
  next?: string[] // steps this opens; several are leads the player may take in any order
  end?: string // ends the quest with this result, such as 'done', 'spared' or 'failed'
  sets?: string[] // flags the rest of the game can read
  gives?: Items // quest items
  takes?: Items // quest items used up; the step waits until the player has them
  reward?: R // handed back to the game once
}
export type QuestChoice<R = unknown> = QuestEffects<R> & {
  id: string // saved, so never rename it once players have it
  label?: string
  reply?: string
  needs?: Requirement // what must be true before it can be taken
  when?: Requirement // taken by itself when this becomes true: the boss fell, the trap was sprung, the witness died
  retry?: boolean // a wrong answer: shows the reply and changes nothing
}
export type QuestStep<R = unknown> = QuestEffects<R> & {
  id: string // saved, so never rename it once players have it
  title: string
  text?: string
  hint?: string
  at?: string // a place in your world
  kind?: string // your own word: talk, fight, lock
  after?: string[] // steps that must all be done before this one opens
  needs?: Requirement
  when?: Requirement // finishes by itself when this becomes true, even if it was true before the step opened
  choices?: QuestChoice<R>[]
}
export type QuestGraph<R = unknown> = {
  id: string
  title: string
  summary?: string
  kind?: string
  needs?: Requirement // what must be true before it can start
  auto?: boolean // starts by itself
  start?: string[] // default: the first step
  steps: QuestStep<R>[]
}
export type QuestEntry = { step: string; choice?: string }
/** Plain JSON for your save. */
export type QuestLog = { paths: Record<string, QuestEntry[]>; ended: Record<string, string> }
export type OpenStep<R = unknown> = {
  quest: QuestGraph<R>
  step: QuestStep<R>
  missing: Requirement[] // empty when the step can be done now
  choices: { choice: QuestChoice<R>; missing: Requirement[] }[]
}
export type QuestEvent<R = unknown> = {
  quest: string
  step?: string // absent when the quest has just started
  choice?: string
  reply?: string
  end?: string
  rewards: R[]
}
export type FinishResult<R = unknown> =
  | { ok: true; log: QuestLog; event: QuestEvent<R> }
  | { ok: false; reason: 'not-open' | 'missing' | 'choose' | 'retry'; missing?: Requirement[]; reply?: string }

/** Returns a log with no quest started. */
export const emptyQuestLog = (): QuestLog => ({ paths: {}, ended: {} })

/** Joins steps in the order written. A step that already says where it leads is left alone, and the last one ends the quest. */
export const chain = <R>(steps: QuestStep<R>[]): QuestStep<R>[] => steps.map((s, i) =>
  s.next || s.end ? s : i + 1 < steps.length ? { ...s, next: [steps[i + 1].id] } : { ...s, end: 'done' })

const own = <T>(o: Record<string, T>, k: string): T | undefined => Object.hasOwn(o, k) ? o[k] : undefined
/** Where a finished step leads. A choice that leads somewhere replaces the step's own way on. */
export const outcome = <R>(step: QuestStep<R>, choice?: QuestChoice<R>): { next: string[]; end?: string } => {
  const from = choice?.next || choice?.end ? choice : step
  return from.end ? { next: [], end: from.end } : { next: from.next ?? [] }
}
const parts = <R>(quest: QuestGraph<R>, entry: QuestEntry): QuestEffects<R>[] => {
  const step = quest.steps.find(s => s.id === entry.step), choice = step?.choices?.find(c => c.id === entry.choice)
  return step ? choice ? [step, choice] : [step] : []
}

/**
 * Everything a rule can ask about: your own flags and metrics, the flags quests have set, `item:<id>` counts,
 * `started:<quest>`, `quest:<quest>` once it ended, and `quest:<quest>:<end>`. Use it for maps and dialogue too.
 */
export function questFacts(quests: readonly QuestGraph[], log: QuestLog, game: GateContext = {}): Required<GateContext> {
  const flags = new Set(game.flags), metrics = { ...game.metrics }
  // An item nobody has yet counts as 0, so a rule can ask for "no key".
  for (const part of quests.flatMap(q => q.steps.flatMap(s => [s, ...(s.choices ?? [])])))
    for (const k of [...Object.keys(part.gives ?? {}), ...Object.keys(part.takes ?? {})]) metrics['item:' + k] ??= 0
  for (const quest of quests) {
    const path = own(log.paths, quest.id), end = own(log.ended, quest.id)
    if (!path) continue
    flags.add('started:' + quest.id)
    if (end) flags.add('quest:' + quest.id).add('quest:' + quest.id + ':' + end)
    for (const part of path.flatMap(e => parts(quest, e))) {
      for (const f of part.sets ?? []) flags.add(f)
      for (const [k, n] of Object.entries(part.gives ?? {})) metrics['item:' + k] = (metrics['item:' + k] ?? 0) + n
      for (const [k, n] of Object.entries(part.takes ?? {})) metrics['item:' + k] = (metrics['item:' + k] ?? 0) - n
    }
  }
  return { flags: [...flags], metrics }
}

/** The parts of a rule that are not true yet, for "Needs: vault key". */
export const unmet = (req: Requirement | undefined, facts: GateContext): Requirement[] =>
  !req || meetsRequirement(req, facts) ? [] : 'all' in req ? req.all.flatMap(r => unmet(r, facts)) : [req]
const missingFor = (x: { needs?: Requirement; takes?: Items }, facts: GateContext): Requirement[] => [
  ...unmet(x.needs, facts),
  ...Object.entries(x.takes ?? {}).flatMap(([k, n]) => unmet({ metric: 'item:' + k, gte: n }, facts)),
]
/** What a step and one of its choices use up together. */
export const bothTake = (step: { takes?: Items }, choice?: { takes?: Items }): Items => {
  const all = { ...step.takes }
  for (const [k, n] of Object.entries(choice?.takes ?? {})) all[k] = (own(all, k) ?? 0) + n
  return all
}

/** The steps of one quest that are open after a path. */
export function openAfter<R>(quest: QuestGraph<R>, path: readonly QuestEntry[]): QuestStep<R>[] {
  const done = new Set(path.map(e => e.step)), led = new Set(quest.start ?? quest.steps.slice(0, 1).map(s => s.id))
  for (const e of path) {
    const [step, choice] = parts(quest, e)
    if (step) for (const id of outcome(step as QuestStep<R>, choice as QuestChoice<R>).next) led.add(id)
  }
  return quest.steps.filter(s => led.has(s.id) && !done.has(s.id) && (s.after ?? []).every(id => done.has(id)))
}

/** Quests the player may start now. */
export function availableQuests<R>(quests: readonly QuestGraph<R>[], log: QuestLog, game?: GateContext): QuestGraph<R>[] {
  const facts = questFacts(quests, log, game)
  return quests.filter(q => !own(log.paths, q.id) && unmet(q.needs, facts).length === 0)
}

/** Starts a quest and returns the new log, or null when it is not available. */
export const startQuest = (quests: readonly QuestGraph[], log: QuestLog, id: string, game?: GateContext): QuestLog | null =>
  availableQuests(quests, log, game).some(q => q.id === id) ? { ...log, paths: { ...log.paths, [id]: [] } } : null

/** Every open step of every running quest, with what it still needs. Filter by `step.at` for what is in one place. */
export function openSteps<R>(quests: readonly QuestGraph<R>[], log: QuestLog, game?: GateContext): OpenStep<R>[] {
  const facts = questFacts(quests, log, game)
  return quests.flatMap(quest => {
    const path = own(log.paths, quest.id)
    if (!path || own(log.ended, quest.id)) return []
    return openAfter(quest, path).map(step => ({
      quest, step,
      missing: [...missingFor(step, facts), ...unmet(step.when, facts)],
      choices: (step.choices ?? []).map(choice => ({ choice, missing: [...missingFor({ needs: choice.needs, takes: choice.takes && bothTake(step, choice) }, facts), ...unmet(choice.when, facts)] })),
    }))
  })
}

/** Finishes an open step, with the choice taken if it has choices. The reward comes back once; your game applies it. */
export function finishStep<R>(quests: readonly QuestGraph<R>[], log: QuestLog, questId: string, stepId: string, choiceId?: string, game?: GateContext): FinishResult<R> {
  const open = openSteps(quests, log, game).find(o => o.quest.id === questId && o.step.id === stepId)
  if (!open) return { ok: false, reason: 'not-open' }
  if (open.missing.length) return { ok: false, reason: 'missing', missing: open.missing }
  const picked = open.choices.find(c => c.choice.id === choiceId)
  if (open.choices.length ? !picked : choiceId !== undefined) return { ok: false, reason: 'choose' }
  if (picked?.missing.length) return { ok: false, reason: 'missing', missing: picked.missing }
  const { step } = open, choice = picked?.choice
  if (choice?.retry) return { ok: false, reason: 'retry', reply: choice.reply }
  const { end } = outcome(step, choice)
  return {
    ok: true,
    log: {
      paths: { ...log.paths, [questId]: [...log.paths[questId], choice ? { step: stepId, choice: choice.id } : { step: stepId }] },
      ended: end ? { ...log.ended, [questId]: end } : log.ended,
    },
    event: {
      quest: questId, step: stepId, ...(choice && { choice: choice.id }), ...(choice?.reply && { reply: choice.reply }), ...(end && { end }),
      rewards: [step.reward, choice?.reward].filter((r): r is NonNullable<typeof r> => r != null),
    },
  }
}

/**
 * Starts `auto` quests and finishes every step or choice whose `when` is true, until nothing more changes.
 * Call it after each change in your game. It ends, because a step can only be done once.
 */
export function advanceQuests<R>(quests: readonly QuestGraph<R>[], log: QuestLog, game?: GateContext): { log: QuestLog; events: QuestEvent<R>[] } {
  const events: QuestEvent<R>[] = []
  for (;;) {
    const fresh = availableQuests(quests, log, game).find(q => q.auto)
    if (fresh) {
      log = { ...log, paths: { ...log.paths, [fresh.id]: [] } }
      events.push({ quest: fresh.id, rewards: [] })
      continue
    }
    let moved = false
    for (const o of openSteps(quests, log, game)) {
      if (o.missing.length) continue
      const choice = o.choices.find(c => c.choice.when && !c.choice.retry && !c.missing.length)?.choice
      if (!choice && (!o.step.when || o.choices.length)) continue
      const r = finishStep(quests, log, o.quest.id, o.step.id, choice?.id, game)
      if (!r.ok) continue
      log = r.log
      events.push(r.event)
      moved = true
      break
    }
    if (!moved) return { log, events }
  }
}

/** The steps of a quest the player has done, in order, with the answer given. For the journal; it also works for a closed quest. */
export const doneSteps = <R>(quest: QuestGraph<R>, log: QuestLog): { step: QuestStep<R>; choice?: QuestChoice<R> }[] =>
  (own(log.paths, quest.id) ?? []).flatMap(e => {
    const [step, choice] = parts(quest, e) as [QuestStep<R>?, QuestChoice<R>?]
    return step ? [{ step, ...(choice && { choice }) }] : []
  })

/** Reads a saved log. Throws when it is not one, so your save's `decode` can refuse it. */
export function readQuestLog(value: unknown): QuestLog {
  const plain = (v: unknown): v is Record<string, unknown> => !!v && typeof v === 'object' && !Array.isArray(v)
  const bad = () => { throw Error('Invalid quest log') }
  if (!plain(value) || !plain(value.paths) || !plain(value.ended)) return bad()
  const { paths, ended } = value
  for (const path of Object.values(paths)) {
    if (!Array.isArray(path) || !path.every(e => plain(e) && typeof e.step === 'string' && (e.choice === undefined || typeof e.choice === 'string'))) return bad()
    if (new Set(path.map(e => e.step)).size !== path.length) return bad()
  }
  for (const [id, end] of Object.entries(ended)) if (typeof end !== 'string' || !end || !Object.hasOwn(paths, id)) return bad()
  return { paths, ended } as QuestLog
}

/** Running quests with no open step. Empty unless a step that saves rely on was renamed or removed. */
export const stuckQuests = (quests: readonly QuestGraph[], log: QuestLog): string[] =>
  quests.filter(q => own(log.paths, q.id) && !own(log.ended, q.id) && !openAfter(q, log.paths[q.id]).length).map(q => q.id)
