// Walks every route through every quest, so a route that cannot be finished is found before a player finds it.
// What the quest decides is followed exactly. What the game decides (a fight, a place reached) or another quest decides
// counts as "may happen", with a warning when one of that quest's endings rules it out.

// The quest checker and the chart.
import type { Requirement } from '../../missions/src/requirement.js'
import { bothTake, openAfter, outcome, type QuestChoice, type QuestEntry, type QuestGraph, type QuestStep } from './quest-graph.js'

export type QuestProblem = {
  level: 'error' | 'warning'
  code: 'id' | 'link' | 'place' | 'shape' | 'fact' | 'never-starts' | 'trap' | 'unreachable' | 'same-result' | 'open-leads' | 'other-quest' | 'too-big'
  quest: string
  step?: string
  message: string
  route?: string[] // the shortest way to the problem
}
export type QuestReport = { ok: boolean; problems: QuestProblem[]; ends: Record<string, string[]> }
export type CheckOptions = {
  facts?: readonly string[] // every flag and metric your game sets; with it, a misspelled name is an error
  places?: readonly string[]
  maxStates?: number // per quest, default 20,000
}

const NO = 0, MAYBE = 0.5, YES = 1
const leaves = (r: Requirement | undefined): string[] =>
  !r ? [] : 'all' in r ? r.all.flatMap(leaves) : 'any' in r ? r.any.flatMap(leaves) : 'not' in r ? leaves(r.not) : ['flag' in r ? r.flag : r.metric]
const judge = (r: Requirement | undefined, leaf: (r: Requirement) => number): number =>
  !r ? YES : 'all' in r ? Math.min(YES, ...r.all.map(x => judge(x, leaf))) : 'any' in r ? Math.max(NO, ...r.any.map(x => judge(x, leaf)))
    : 'not' in r ? 1 - judge(r.not, leaf) : leaf(r)
const nameOf = (e: QuestEntry): string => e.choice ? e.step + ':' + e.choice : e.step
const rules = (q: QuestGraph): (Requirement | undefined)[] =>
  [q.needs, ...q.steps.flatMap(s => [s.needs, s.when, ...(s.choices ?? []).flatMap(c => [c.needs, c.when])])]

type Walk = { seen: Set<string>; ends: Set<string>; facts: Set<string>; endings: Map<string, { flags: Set<string>; items: Map<string, number> }>; trap?: { route: string[]; why: string }; leads?: { route: string[]; open: string[] }; big: boolean }

/** `may` holds every fact that something outside this quest can make true. */
function walk(quest: QuestGraph, may: ReadonlySet<string>, max: number): Walk {
  type Node = { path: QuestEntry[]; out: number[]; end?: string }
  const nodes: Node[] = [{ path: [], out: [] }], index = new Map([['', 0]])
  const result: Walk = { seen: new Set(), ends: new Set(), facts: new Set(['started:' + quest.id]), endings: new Map(), big: false }
  const factsOf = (path: QuestEntry[]) => {
    const flags = new Set(['started:' + quest.id]), items = new Map<string, number>()
    for (const e of path) {
      const step = quest.steps.find(s => s.id === e.step)!
      for (const part of [step, step.choices?.find(c => c.id === e.choice)]) {
        for (const f of part?.sets ?? []) flags.add(f)
        for (const [k, n] of Object.entries(part?.gives ?? {})) items.set(k, (items.get(k) ?? 0) + n)
        for (const [k, n] of Object.entries(part?.takes ?? {})) items.set(k, (items.get(k) ?? 0) - n)
      }
    }
    return { flags, items }
  }
  const judgeAt = (path: QuestEntry[]) => {
    const { flags, items } = factsOf(path)
    const leaf = (r: Requirement): number => {
      if ('flag' in r) return flags.has(r.flag) ? YES : may.has(r.flag) ? MAYBE : NO
      if (!('metric' in r)) return NO
      const have = r.metric.startsWith('item:') ? items.get(r.metric.slice(5)) ?? 0 : undefined
      if (have !== undefined && (r.gte ?? -Infinity) <= have && (r.lte ?? Infinity) >= have && (r.eq ?? have) === have) return may.has(r.metric) ? MAYBE : YES
      return may.has(r.metric) ? MAYBE : NO
    }
    const ready = (x: { needs?: Requirement; when?: Requirement; takes?: Record<string, number> }) => Math.min(judge(x.needs, leaf), judge(x.when, leaf),
      ...Object.entries(x.takes ?? {}).map(([k, n]) => judge({ metric: 'item:' + k, gte: n }, leaf)))
    return ready
  }
  for (let at = 0; at < nodes.length; at++) {
    if (nodes[at].end) continue
    const { path } = nodes[at], open = openAfter(quest, path), ready = judgeAt(path)
    for (const step of open) {
      const canDo = ready(step)
      if (canDo === NO) continue
      let choices: (QuestChoice | undefined)[] = step.choices?.length ? step.choices.filter(c => !c.retry && ready({ ...c, takes: c.takes && bothTake(step, c) }) > NO) : [undefined]
      // The world takes the first choice whose `when` is already certain. Only a `when` listed before it can come first.
      const certain = canDo === YES && choices.find(c => c?.when && ready(c) === YES)
      if (certain) choices = choices.slice(0, choices.indexOf(certain) + 1).filter(c => c?.when)
      for (const choice of choices) {
        const entry: QuestEntry = choice ? { step: step.id, choice: choice.id } : { step: step.id }
        const { end } = outcome(step, choice), next = [...path, entry], key = next.map(e => JSON.stringify(nameOf(e))).sort().join()
        result.seen.add(step.id).add(nameOf(entry))
        for (const part of [step, choice]) {
          for (const f of part?.sets ?? []) result.facts.add(f)
          for (const k of Object.keys(part?.gives ?? {})) result.facts.add('item:' + k)
        }
        if (end) {
          result.ends.add(end)
          result.facts.add('quest:' + quest.id).add('quest:' + quest.id + ':' + end)
          const last = factsOf(next)
          last.flags.add('quest:' + quest.id).add('quest:' + quest.id + ':' + end)
          result.endings.set(JSON.stringify([[...last.flags].sort(), [...last.items].sort()]), last)
          const left = open.filter(s => s !== step).map(s => s.id)
          if (left.length && !result.leads) result.leads = { route: next.map(nameOf), open: left }
        }
        let to = index.get(key)
        if (to === undefined) {
          if (nodes.length >= max) { result.big = true; continue }
          to = nodes.length
          index.set(key, to)
          nodes.push({ path: next, out: [], ...(end && { end }) })
        }
        nodes[at].out.push(to)
      }
    }
  }
  if (!result.big) {
    // Nodes only ever lead to longer paths, and paths are found shortest first, so one backward pass is enough.
    const finishes = nodes.map(n => !!n.end)
    for (let i = nodes.length - 1; i >= 0; i--) finishes[i] ||= nodes[i].out.some(o => finishes[o])
    const first = finishes.indexOf(false)
    if (first >= 0) {
      let last = first
      while (nodes[last].out.length) last = nodes[last].out[0]
      const open = openAfter(quest, nodes[last].path)
      result.trap = {
        route: nodes[first].path.map(nameOf),
        why: open.length ? open.map(s => `"${s.id}" can never be done${describe(s)}`).join('; ') : 'no step is open',
      }
    }
  }
  return result
}
const describe = (s: QuestStep): string => {
  const wants = [...leaves(s.needs), ...leaves(s.when), ...Object.keys(s.takes ?? {}).map(k => 'item:' + k)]
  return wants.length ? ` (it asks for ${[...new Set(wants)].join(', ')})` : ''
}

/** Checks a list of quests: links, names, and that no route through any of them gets stuck. `ok` is false on any error. */
export function checkQuests(quests: readonly QuestGraph[], options: CheckOptions = {}): QuestReport {
  const problems: QuestProblem[] = [], ends: Record<string, string[]> = {}
  const say = (level: QuestProblem['level'], code: QuestProblem['code'], quest: string, message: string, step?: string, route?: string[]) =>
    problems.push({ level, code, quest, message, ...(step && { step }), ...(route && { route }) })
  const twice = (list: string[]) => list.filter((x, i) => list.indexOf(x) !== i)

  for (const id of twice(quests.map(q => q.id))) say('error', 'id', id, `two quests are called "${id}"`)
  for (const q of quests) {
    const ids = new Set(q.steps.map(s => s.id))
    if (!q.id || !ids.size) say('error', 'shape', q.id, 'a quest needs an id and a step')
    for (const id of twice(q.steps.map(s => s.id))) say('error', 'id', q.id, `two steps are called "${id}"`, id)
    const link = (list: string[] | undefined, from: string, step?: string) => {
      for (const id of list ?? []) if (!ids.has(id)) say('error', 'link', q.id, `${from} names "${id}", which is not a step`, step)
    }
    link(q.start, 'start')
    for (const s of q.steps) {
      link(s.next, 'next', s.id)
      link(s.after, 'after', s.id)
      if (s.at && options.places && !options.places.includes(s.at)) say('error', 'place', q.id, `"${s.at}" is not a place`, s.id)
      if (s.when && s.choices?.length) say('error', 'shape', q.id, 'a step has `when` or choices, not both; put `when` on a choice', s.id)
      for (const id of twice((s.choices ?? []).map(c => c.id))) say('error', 'id', q.id, `two choices are called "${id}"`, s.id)
      for (const x of [s, ...(s.choices ?? [])]) {
        if (x !== s) link(x.next, `choice "${x.id}"`, s.id)
        if (x.end && x.next?.length) say('error', 'shape', q.id, `"${x.id}" both ends the quest and leads on`, s.id)
        for (const f of x.sets ?? []) if (/^(started|quest|item):/.test(f)) say('error', 'shape', q.id, `"${f}" starts with a word the log uses itself`, s.id)
      }
      const results = (s.choices ?? []).filter(c => !c.retry).map(c => JSON.stringify([outcome(s, c), c.sets, c.gives, c.takes, c.reward]))
      if (twice(results).length) say('warning', 'same-result', q.id, 'two choices lead to exactly the same thing', s.id)
    }
  }
  if (problems.some(p => p.level === 'error' && p.code !== 'place')) return { ok: false, problems, ends }

  // Which facts can come true? Start with what the game sets, then add what each quest that can start can reach.
  const setByQuests = new Set(quests.flatMap(q => ['started:' + q.id, 'quest:' + q.id, ...q.steps.flatMap(s => [s, ...(s.choices ?? [])].flatMap(x =>
    [...(x.sets ?? []), ...Object.keys(x.gives ?? {}).map(k => 'item:' + k), ...(x.end ? ['quest:' + q.id + ':' + x.end] : [])]))]))
  const known = new Set(options.facts)
  for (const q of quests) for (const name of new Set(rules(q).flatMap(leaves))) {
    if (setByQuests.has(name) || known.has(name)) continue
    if (options.facts || /^(started|quest|item):/.test(name)) say('error', 'fact', q.id, `nothing sets "${name}"`)
    known.add(name)
  }
  const walks = new Map<string, Walk>(), found = new Map<string, ReadonlySet<string>>()
  for (let size = -1; ;) {
    let total = 0
    for (const q of quests) {
      const may = new Set(known)
      for (const [id, facts] of found) if (id !== q.id) for (const f of facts) may.add(f)
      const leaf = (r: Requirement) => may.has('flag' in r ? r.flag : 'metric' in r ? r.metric : '') ? MAYBE : NO
      if (judge(q.needs, leaf) === NO) continue
      const w = walk(q, may, options.maxStates ?? 20_000)
      walks.set(q.id, w)
      found.set(q.id, w.facts)
      total += w.facts.size + w.seen.size
    }
    if (total === size) break
    size = total
  }
  for (const q of quests) {
    const w = walks.get(q.id)
    if (!w) { say('error', 'never-starts', q.id, `it asks for ${leaves(q.needs).join(', ')}, which cannot all happen first`); continue }
    ends[q.id] = [...w.ends].sort()
    if (w.big) { say('warning', 'too-big', q.id, 'too many routes to walk them all; split the quest or raise maxStates'); continue }
    if (w.trap) say('error', 'trap', q.id, `the quest cannot be finished from here: ${w.trap.why}`, undefined, w.trap.route)
    for (const s of q.steps) {
      if (!w.seen.has(s.id)) say('error', 'unreachable', q.id, 'no route gets this step done', s.id)
      else for (const c of s.choices ?? []) if (!c.retry && !w.seen.has(s.id + ':' + c.id)) say('error', 'unreachable', q.id, `choice "${c.id}" can never be taken`, s.id)
    }
    if (w.leads) say('warning', 'open-leads', q.id, `it can end while ${w.leads.open.join(', ')} is still open`, undefined, w.leads.route)
  }
  // Another quest that can end without what a step here asks for.
  for (const q of quests) for (const s of q.steps) for (const [id, w] of walks) {
    if (id === q.id || w.big) continue
    const spoils = [...w.endings.values()].find(state => {
      const leaf = (r: Requirement): number => {
        if ('flag' in r) return !w.facts.has(r.flag) || known.has(r.flag) ? MAYBE : state.flags.has(r.flag) ? YES : NO
        if (!('metric' in r) || !w.facts.has(r.metric) || known.has(r.metric)) return MAYBE
        const others = [...walks].some(([other, x]) => other !== id && x.facts.has(r.metric)), have = state.items.get(r.metric.slice(5)) ?? 0
        return (r.gte ?? 0) <= have && (r.lte ?? Infinity) >= have && (r.eq ?? have) === have ? YES : others ? MAYBE : NO
      }
      const can = (x: { needs?: Requirement; when?: Requirement; takes?: Record<string, number> }) => Math.min(judge(x.needs, leaf), judge(x.when, leaf), ...Object.entries(x.takes ?? {}).map(([k, n]) => leaf({ metric: 'item:' + k, gte: n })))
      const real = (s.choices ?? []).filter(c => !c.retry)
      return Math.min(can(s), real.length ? Math.max(...real.map(can)) : YES) === NO
    })
    if (spoils) say('warning', 'other-quest', q.id, `"${id}" can end in a way that makes this step impossible${describe(s)}`, s.id)
  }
  // One key, two quests that use it up.
  for (const item of new Set(quests.flatMap(q => q.steps.flatMap(s => [s, ...(s.choices ?? [])].flatMap(x => Object.keys(x.takes ?? {})))))) {
    if (known.has('item:' + item)) continue
    const count = (s: QuestStep, of: 'gives' | 'takes') => (s[of]?.[item] ?? 0) + Math.max(0, ...(s.choices ?? []).map(c => c[of]?.[item] ?? 0))
    const users = quests.filter(q => q.steps.some(s => count(s, 'takes'))), all = (of: 'gives' | 'takes') => quests.reduce((n, q) => n + q.steps.reduce((m, s) => m + count(s, of), 0), 0)
    if (users.length > 1 && all('takes') > all('gives')) for (const q of users.slice(1)) say('warning', 'other-quest', q.id, `${users.map(u => u.id).join(' and ')} use up more "${item}" than there is`)
  }
  return { ok: !problems.some(p => p.level === 'error'), problems, ends }
}

/** Draws a quest as a Mermaid flowchart, for your notes. */
export function questChart(quest: QuestGraph): string {
  const n = new Map(quest.steps.map((s, i) => [s.id, 's' + i])), text = (s: string) => '"' + s.replaceAll('"', "'") + '"'
  const lines = ['flowchart TD', ...quest.steps.map(s => `  ${n.get(s.id)}[${text(s.title)}]`)], ends = new Set<string>()
  const arrow = (from: QuestStep, choice?: QuestChoice) => {
    const { next, end } = outcome(from, choice), label = choice ? `|${text(choice.label ?? choice.id)}|` : ''
    for (const id of next) lines.push(`  ${n.get(from.id)} -->${label} ${n.get(id)}`)
    if (end) { ends.add(end); lines.push(`  ${n.get(from.id)} -->${label} end_${[...ends].indexOf(end)}([${text(end)}])`) }
  }
  for (const s of quest.steps) {
    const real = (s.choices ?? []).filter(c => !c.retry)
    if (real.length) for (const c of real) arrow(s, c)
    else arrow(s)
  }
  return lines.join('\n')
}
