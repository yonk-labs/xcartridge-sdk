// Tile maps that change with the story. A person, chest, door or patch of floor has a rule, and the map asks it each time.
// Nothing about the change is saved, so new things in old places also reach saves made before they were added.

// Maps, what is on them now, walking, and the check that walks the whole story.
import { distanceField } from '../../strategy-core/src/pathfind.js'
import { meetsRequirement, type GateContext, type Requirement } from '../../missions/src/requirement.js'
import { advanceQuests, bothTake, emptyQuestLog, finishStep, openSteps, questFacts, startQuest, type QuestGraph, type QuestLog } from '../../quest-graph/src/quest-graph.js'

export type Cell = { x: number; y: number }
export type MapThing = Cell & {
  id: string // unique on its map
  kind: string // your word: person, chest, stairs, foe
  needs?: Requirement // it is here only while this is true
  solid?: boolean // blocks the way; the player uses it from beside it
  clears?: boolean // the player can remove it, for example by winning a fight, so the check looks past it
  to?: { map: string; at: string } // leads to a thing on another map
}
export type StoryMap<T extends MapThing = MapThing> = {
  id: string
  rows: string[] // one letter a tile
  walls: string // letters that cannot be walked on
  things: T[]
  patches?: (Cell & { needs: Requirement; rows: string[] })[] // laid over the rows while the rule is true; later ones win; a space changes nothing
}
export type StoryWorld = { maps: StoryMap[]; start: { map: string } & Cell }
export type PlaceProblem = { quest: string; step: string; message: string; after: string[] }

const keyOf = (c: Cell): string => c.x + ',' + c.y
const beside = (c: Cell): Cell[] => [{ x: c.x + 1, y: c.y }, { x: c.x - 1, y: c.y }, { x: c.x, y: c.y + 1 }, { x: c.x, y: c.y - 1 }]

/** The map's rows as they are now, with every patch whose rule is true laid over them. */
export function rowsNow(map: StoryMap, facts: GateContext): string[] {
  const rows = map.rows.map(r => [...r])
  for (const p of map.patches ?? []) if (meetsRequirement(p.needs, facts))
    p.rows.forEach((row, dy) => [...row].forEach((c, dx) => { if (c !== ' ' && rows[p.y + dy]?.[p.x + dx] !== undefined) rows[p.y + dy][p.x + dx] = c }))
  return rows.map(r => r.join(''))
}
/** The things that are on the map now. */
export const thingsNow = <T extends MapThing>(map: StoryMap<T>, facts: GateContext): T[] => map.things.filter(t => !t.needs || meetsRequirement(t.needs, facts))

/** A yes or no for each tile: can the player stand there now? `ignore` skips things, such as foes the player can beat. */
export function walkableNow(map: StoryMap, facts: GateContext, ignore: (t: MapThing) => boolean = () => false): (c: Cell) => boolean {
  const rows = rowsNow(map, facts), blocked = new Set(thingsNow(map, facts).filter(t => t.solid && !ignore(t)).map(keyOf))
  return c => rows[c.y]?.[c.x] !== undefined && !map.walls.includes(rows[c.y][c.x]) && !blocked.has(keyOf(c))
}

/** The steps from one tile to another, or to the nearest tile beside a solid goal. Null when there is no way; empty when already there. */
export function routeTo(map: StoryMap, facts: GateContext, from: Cell, to: Cell): Cell[] | null {
  const free = walkableNow(map, facts), goals = free(to) ? [to] : beside(to).filter(c => free(c) || keyOf(c) === keyOf(from))
  if (!goals.length) return null
  const far = distanceField(goals, c => beside(c), keyOf, { passable: c => free(c) || keyOf(c) === keyOf(from) })
  let here = from, left = far.get(keyOf(from))
  if (left === undefined) return null
  const path: Cell[] = []
  while (left > 0) {
    here = beside(here).find(c => far.get(keyOf(c)) === left! - 1)!
    path.push(here)
    left--
  }
  return path
}

/** Names of every thing the player can reach now, on every map, as `map/thing`. Looks past things that can be cleared. */
export function reachableNow(world: StoryWorld, facts: GateContext): Set<string> {
  const byId = new Map(world.maps.map(m => [m.id, m])), found = new Set<string>(), entered = new Set<string>()
  const todo: { map: string; from: Cell }[] = [{ map: world.start.map, from: world.start }]
  for (let next = todo.pop(); next; next = todo.pop()) {
    const map = byId.get(next.map)
    if (!map || entered.has(next.map + '/' + keyOf(next.from))) continue
    entered.add(next.map + '/' + keyOf(next.from))
    const free = walkableNow(map, facts, t => !!t.clears), start = keyOf(next.from)
    const seen = distanceField([next.from], c => beside(c), keyOf, { passable: c => free(c) || keyOf(c) === start })
    for (const t of thingsNow(map, facts)) {
      if (!seen.has(keyOf(t)) && !beside(t).some(c => seen.has(keyOf(c)))) continue
      if (!t.solid && !seen.has(keyOf(t))) continue
      found.add(map.id + '/' + t.id)
      const there = t.to && byId.get(t.to.map)?.things.find(x => x.id === t.to!.at)
      if (there) todo.push({ map: t.to!.map, from: there })
    }
  }
  return found
}

const names = (r: Requirement | undefined): string[] =>
  !r ? [] : 'all' in r ? r.all.flatMap(names) : 'any' in r ? r.any.flatMap(names) : 'not' in r ? names(r.not) : ['flag' in r ? r.flag : r.metric]
// Every flag and item the quests themselves can produce.
const fromQuests = (quests: readonly QuestGraph[]): string[] => quests.flatMap(q => {
  const all = q.steps.flatMap(s => [s, ...(s.choices ?? [])])
  return ['started:' + q.id, 'quest:' + q.id, ...all.flatMap(x => [...x.sets ?? [], ...Object.keys(x.gives ?? {}).map(k => 'item:' + k), ...(x.end ? ['quest:' + q.id + ':' + x.end] : [])])]
})

// Makes a rule true by changing only what the game decides. False when a quest decides it, or it says `not`.
function believe(r: Requirement | undefined, game: Required<GateContext>, facts: () => GateContext, quests: ReadonlySet<string>): boolean {
  if (!r || meetsRequirement(r, facts())) return true
  if ('all' in r) return r.all.every(x => believe(x, game, facts, quests))
  if ('any' in r) return r.any.some(x => believe(x, game, facts, quests))
  if ('not' in r) return false
  if (quests.has('flag' in r ? r.flag : r.metric)) return false
  if ('flag' in r) game.flags.push(r.flag)
  else game.metrics[r.metric] = r.eq ?? r.gte ?? r.lte ?? 0
  return meetsRequirement(r, facts())
}
/**
 * Plays every quest from start to end on paper and looks at the maps after each step: is the place each open step
 * points to (`at: 'map/thing'`) there, and can the player walk to it? It plays again and again, each time giving the
 * answers it gave least. Fights and pickups the steps wait for are taken as done; what another quest decides is not.
 * Pass `facts`, every flag and metric your game sets, and a misspelled name in a map rule is a problem too.
 */
export function checkPlaces(world: StoryWorld, quests: readonly QuestGraph[], game: GateContext = {}, options: { facts?: readonly string[] } = {}): PlaceProblem[] {
  const problems = new Map<string, PlaceProblem>()
  const add = (quest: string, step: string, message: string, after: string[]) => {
    const key = quest + '/' + step + message
    if (!problems.has(key)) problems.set(key, { quest, step, message, after: [...after] })
  }
  for (const m of world.maps) {
    const ids = m.things.map(t => t.id)
    if (options.facts) {
      const known = new Set([...options.facts, ...fromQuests(quests)])
      for (const [what, rule] of [...m.things.map(t => [t.id, t.needs] as const), ...(m.patches ?? []).map((p, i) => ['patch ' + (i + 1), p.needs] as const)])
        for (const name of names(rule)) if (!known.has(name)) add('', '', `${m.id}/${what} waits for ${name}, which nothing sets`, [])
    }
    for (const t of m.things) {
      if (ids.indexOf(t.id) !== ids.lastIndexOf(t.id)) add('', '', `two things on ${m.id} are called ${t.id}`, [])
      if (t.to && !world.maps.find(x => x.id === t.to!.map)?.things.some(x => x.id === t.to!.at)) add('', '', `${m.id}/${t.id} leads to ${t.to.map}/${t.to.at}, which is not there`, [])
    }
  }
  const theirs = new Set(fromQuests(quests)), taken = new Map<string, number>(), opened = new Set<string>()
  const runs = Math.min(200, 1 + quests.reduce((n, q) => n + q.steps.reduce((m, s) => m + (s.choices?.filter(c => !c.retry).length ?? 0), 0), 0))
  for (let run = 0; run < runs; run++) {
    const mine = { flags: [...game.flags ?? []], metrics: { ...game.metrics } }, after: string[] = []
    let log: QuestLog = emptyQuestLog()
    // First what can be done as things stand, then what only the game holds back.
    const move = (trust: boolean): boolean => {
      for (const o of openSteps(quests, log, mine)) {
        const real = o.choices.map(c => c.choice).filter(c => !c.retry), name = (c?: { id: string }) => o.quest.id + '/' + o.step.id + (c ? ':' + c.id : '')
        for (const pick of real.length ? real.sort((x, y) => (taken.get(name(x)) ?? 0) - (taken.get(name(y)) ?? 0)) : [undefined]) {
          const trial = structuredClone(mine), facts = () => questFacts(quests, log, trial)
          const uses = Object.entries(bothTake(o.step, pick)).map(([k, n]) => ({ metric: 'item:' + k, gte: n }))
          if (trust && ![o.step.needs, o.step.when, pick?.needs, pick?.when, ...uses].every(r => believe(r, trial, facts, theirs))) continue
          const done = finishStep(quests, log, o.quest.id, o.step.id, pick?.id, trial)
          if (!done.ok) continue
          Object.assign(mine, trial)
          log = done.log
          taken.set(name(pick), (taken.get(name(pick)) ?? 0) + 1)
          after.push(name(pick))
          return true
        }
      }
      if (trust) for (const q of quests) {
        const trial = structuredClone(mine)
        if (Object.hasOwn(log.paths, q.id) || !believe(q.needs, trial, () => questFacts(quests, log, trial), theirs)) continue
        Object.assign(mine, trial)
        return true
      }
      return false
    }
    for (let more = true; more;) {
      log = advanceQuests(quests, log, mine).log
      for (const q of quests) log = startQuest(quests, log, q.id, mine) ?? log
      const facts = questFacts(quests, log, mine), reach = reachableNow(world, facts)
      for (const o of openSteps(quests, log, mine)) {
        opened.add(o.quest.id + '/' + o.step.id)
        if (!o.step.at || reach.has(o.step.at)) continue
        const [mapId, thing] = o.step.at.split('/'), map = world.maps.find(m => m.id === mapId)
        const why = !map?.things.some(t => t.id === thing) ? 'does not exist' : !thingsNow(map, facts).some(t => t.id === thing) ? 'is not there yet' : 'cannot be reached'
        add(o.quest.id, o.step.id, `${o.step.at} ${why}`, after)
      }
      more = move(false) || move(true)
    }
  }
  for (const q of quests) for (const s of q.steps) if (s.at && !opened.has(q.id + '/' + s.id)) add(q.id, s.id, 'the walk never got to this step, so its place is not checked', [])
  return [...problems.values()]
}
