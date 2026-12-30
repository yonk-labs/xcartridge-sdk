// What a game with places needs again and again: jobs that make their own level, shoppers, people on the street, and the way to a goal.
import { makeRng } from '../../common/src/rng.js'
import {
  doorOf, enterPlace, makeRegion, makeRound, placeAt, playerStarts, reachable, roundAt, takeExit, thingsIn, TILE, walkable, withPlace,
  type Door, type PlaceAsk, type PlayMap, type Region, type RegionOptions, type Round, type Spot,
} from './places.js'

type Point = { x: number; y: number }
const gap = (a: Point, b: Point) => Math.hypot(a.x - b.x, a.y - b.y)

export type Dice = { next(): number; pick<T>(list: readonly T[]): T }
/** The same numbers in the same order for the same seed: `next()` is from 0 to 1, `pick(list)` takes one of a list. */
export function dice(seed: number): Dice {
  const next = makeRng(seed)
  return { next, pick: list => list[Math.floor(next() * list.length)] }
}

/** The one that is nearest to a point. The list must not be empty. */
export const nearestTo = <T extends Point>(list: readonly T[], to: Point): T => list.reduce((a, b) => gap(b, to) < gap(a, to) ? b : a)
/** Every square someone can walk to, as the middles of the squares, the shortest walk first. */
export function openSquares(map: PlayMap, from: Point): Point[] {
  return [...reachable(map, from.x, from.y)].map(c => ({ x: c % map.width + 0.5, y: Math.floor(c / map.width) + 0.5 }))
}
/** Squares in front of a wall that faces the room, the shortest walk first: for a notice board, a phone or a lever. */
export const wallSquares = (map: PlayMap, from: Point): Point[] => openSquares(map, from).filter(c => map.tiles[Math.floor(c.y) - 1]?.[Math.floor(c.x)] === TILE.WALL)
/** One roomy square about `steps` steps away, for a boss, a prize or a last stand. In a small place it is as far as it goes. */
export function farSquare(map: PlayMap, from: Point, steps = 40): Point {
  const start = Math.floor(from.y) * map.width + Math.floor(from.x), far = new Map([[start, 0]])
  let most = 0, best = { score: -Infinity, x: from.x, y: from.y }
  for (const [c, d] of far) for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
    const x = c % map.width + a, y = Math.floor(c / map.width) + b, n = y * map.width + x
    if (!far.has(n) && walkable(map, x, y)) { far.set(n, d + 1); most = Math.max(most, d + 1) }
  }
  for (const [c, d] of far) {
    const x = c % map.width, y = Math.floor(c / map.width)
    let room = 0
    for (let b = -2; b <= 2; b++) for (let a = -2; a <= 2; a++) room += Number(walkable(map, x + a, y + b))
    const score = Math.min(room, 21) * 1.5 - Math.abs(d - Math.min(steps, most * 0.85))
    if (score > best.score) best = { score, x: x + 0.5, y: y + 0.5 }
  }
  return { x: best.x, y: best.y }
}
/** Where to go next on this map to get to `to`: its door, the way out, the stairs, or the goal itself. For a marker or an arrow. */
export function nextStep(region: Region, at: Pick<Spot, 'door' | 'level'>, to: { door: string | null; level?: number; x?: number; y?: number }): Point | null {
  const level = to.level ?? 0, point = (p?: Point) => p ? { x: p.x, y: p.y } : null
  if (at.door === to.door && at.level === level) return to.x === undefined || to.y === undefined ? null : { x: to.x, y: to.y }
  if (at.door === null) return point(doorOf(region, to.door)?.spot)
  const things = thingsIn(region, at), up = (t: { to?: 'out' | number }) => typeof t.to === 'number' && t.to < at.level
  if (at.door === to.door && level > at.level) return point(things.find(t => typeof t.to === 'number' && t.to > at.level))
  return point((at.door === to.door ? undefined : things.find(t => t.to === 'out')) ?? things.find(up))
}

// ---- Jobs that make their own level ----
/** What a save holds. The same three values always build the same job and the same place. */
export type SavedJob = { seed: number; sort: string; danger: number }
export type JobSort = {
  /** What the place can be called. */
  names: readonly string[]
  /** What to ask the map builder for: a place, or with `town` the options of a whole region. */
  ask(dice: Dice, saved: SavedJob): (Omit<PlaceAsk, 'seed' | 'name'> & { town?: undefined }) | RegionOptions
  /** The job is a town of its own, with streets, shops and homes. */
  town?: boolean
  /** The goal is out in the open, at the far end. For a town whose `setting` is `street` or `alley`: a fight from one end to the other. */
  outside?: boolean
  /** In such a town: which doors the goal can be behind. By default any place but a home. */
  inside?(door: Door): boolean
  /** How many floors down the goal can be. By default all of them. */
  floors?(saved: SavedJob): number
}
export type Job = SavedJob & { id: string; name: string; ask: Omit<PlaceAsk, 'seed' | 'name'> | RegionOptions }
export type Heart = { door: string | null; level: number; x: number; y: number }
export type Jobs<T> = {
  /** The whole job that a save's three values stand for. */
  job(saved: SavedJob): Job & T
  /** The jobs on the board after `done` of them are finished. They change each time, take turns, and get harder. */
  board(seed: number, done: number, count?: number): (Job & T)[]
  /** Where the job is played: `home` with one more place in it, entered at `spot`, or a town of its own. */
  region(job: SavedJob, home: Region, spot?: Spot): Region
  /** Where the boss or the prize is: a door, a floor and a roomy square, about `steps` steps from the way in. The door is null out on the street. */
  heart(job: SavedJob, region: Region, steps?: number): Heart
  /** Tells whether something from a save is a job of this board. */
  valid(saved: unknown): saved is SavedJob
}
/** A board of contracts, quests or calls. `write` adds what your game says about a job: the goal, the pay, who waits there. */
export function makeJobs<T extends object>({ sorts, write, hardest = 5 }: { sorts: Record<string, JobSort>; write: (job: SavedJob & { id: string; name: string }, dice: Dice) => T; hardest?: number }): Jobs<T> {
  const names = Object.keys(sorts)
  // The last few are kept, so asking every frame costs nothing.
  const keep = <V>(make: () => V, key: string, kept: Map<string, V>, most: number): V => {
    if (!kept.has(key)) { kept.set(key, make()); if (kept.size > most) kept.delete(kept.keys().next().value!) }
    return kept.get(key)!
  }
  const jobs = new Map<string, Job & T>(), regions = new WeakMap<Region, Map<string, Region>>(), hearts = new WeakMap<Region, Map<string, Heart>>()
  const of = <V>(all: WeakMap<Region, Map<string, V>>, region: Region) => { let m = all.get(region); if (!m) all.set(region, m = new Map()); return m }
  const known = (sort: string) => { if (!Object.hasOwn(sorts, sort)) throw Error(`Unknown sort of job: ${sort}. Pick one of ${names.join(', ')}`); return sorts[sort] }
  const result: Jobs<T> = {
    job: ({ seed, sort, danger }) => keep(() => {
      const kind = known(sort), d = dice(seed), base = { id: `job-${seed}-${sort}`, seed, sort, danger, name: d.pick(kind.names) }
      return { ...base, ...write(base, d), ask: kind.ask(d, { seed, sort, danger }) }
    }, `${seed}/${sort}/${danger}`, jobs, 40),
    board(seed, done, count = 3) {
      const first = Math.floor(dice(seed ^ 0x51ed).next() * names.length)
      return Array.from({ length: count }, (_, i) => result.job({
        seed: Math.floor(dice(seed + done * 7919 + i * 104729).next() * 2 ** 31), sort: names[(first + done + i) % names.length], danger: Math.min(hardest, 1 + Math.floor((done + i) / 2)),
      }))
    },
    region: (saved, home, spot) => keep(() => {
      const job = result.job(saved)
      return known(job.sort).town ? makeRegion({ era: home.town.era, size: 'small', vehicles: 0.5, ...job.ask as RegionOptions, seed: job.seed })
        : withPlace(home, { id: job.id, name: job.name, spot, place: { ...job.ask as PlaceAsk, seed: job.seed } })
    }, `${saved.seed}/${saved.sort}/${saved.danger}/${spot?.x}/${spot?.y}`, of(regions, home), 6),
    heart: (saved, region, steps = 40) => keep(() => {
      const job = result.job(saved), kind = known(job.sort)
      if (kind.town && kind.outside) { const [, { x, y }] = playerStarts(region, region.start, 2); return { door: null, level: 0, x, y } }
      const open = region.doors.filter(d => d.place && !d.hatch), first = (...lists: Door[][]) => lists.find(l => l.length)!
      const door = kind.town ? dice(job.seed + 5).pick(first(open.filter(kind.inside ?? (() => false)), open.filter(d => d.place!.kind !== 'home'), open)).id : job.id
      const level = Math.min(placeAt(region, door).levels, Math.max(1, kind.floors?.(saved) ?? Infinity)) - 1
      return { door, level, ...farSquare(placeAt(region, door, level), entryOf(region, door, level)!, steps) }
    }, `${saved.seed}/${saved.sort}/${saved.danger}/${steps}`, of(hearts, region), 6),
    valid(saved): saved is SavedJob {
      const s = saved as SavedJob
      return !!s && typeof s === 'object' && Number.isSafeInteger(s.seed) && s.seed >= 0 && typeof s.sort === 'string' && Object.hasOwn(sorts, s.sort) && Number.isInteger(s.danger) && s.danger >= 1 && s.danger <= hardest
    },
  }
  return result
}

// ---- People with something to do ----
/** Rounds for the customers of a shop: in at the door, along the shelves, to the counter, and out. Plan them once and keep them.
 *  An empty list when there is nothing to look at. */
export function shopRounds(map: PlayMap & { start: Point }, keeper: Point, count = 2): Round[] {
  const door = { x: map.start.x + 0.5, y: map.start.y + 0.5 }, floor = openSquares(map, door)
  // The counter is the free square nearest to the keeper that is not on the keeper's side of it.
  const front = floor.filter(c => c.y > keeper.y + 1.2), side = front.length ? front : floor, till = nearestTo(side, keeper)
  // A square to browse from has something solid beside it.
  const shelves = side.filter(c => gap(c, till) > 1.5 && gap(c, door) > 1.5).flatMap(c => {
    const look = [[1, 0], [-1, 0], [0, -1]].map(([a, b]) => ({ x: c.x + a, y: c.y + b })).find(n => !walkable(map, n.x, n.y))
    return look ? [{ ...c, look }] : []
  })
  if (!shelves.length) return []
  const shelf = (part: number) => shelves[Math.floor((part - Math.floor(part)) * shelves.length)]
  return Array.from({ length: count }, (_, i) => makeRound(map, [
    { ...door, wait: 9 + i * 5 }, { ...shelf(0.2 + i * 0.35), wait: 5 }, { ...shelf(0.65 - i * 0.3), wait: 8 }, { ...till, wait: 7, look: keeper },
  ]))
}
export type Shopper = Point & {
  /** Stays the same for one visit. */
  id: string
  /** Counts everyone who ever came in, for a body, a coat and a line of their own. */
  visit: number
  yaw: number | null
  /** At the counter now. */
  paying: boolean
  /** On the way out, with what they bought. */
  leaving: boolean
}
/** The customers in the shop at this second. Whoever is outside is left out. */
export function shoppersAt(rounds: Round[], seconds: number): Shopper[] {
  return rounds.flatMap((round, i) => {
    const now = seconds + i * round.long * 1.1 / rounds.length, at = roundAt(round, now), visit = at.round * rounds.length + i
    if (at.stop === 0) return []
    return [{ id: `shopper-${i}-${at.round}`, visit, x: at.x, y: at.y, yaw: at.yaw, paying: at.stop === 3, leaving: ((now % round.long) + round.long) % round.long >= round.legs[round.legs.length - 1].from }]
  })
}
/** Rounds for people on the street, from door to door. `skip` leaves out doors nobody should walk to. */
export function streetRounds(region: Region, count = 6, skip: (door: Door) => boolean = () => false): Round[] {
  const doors = region.doors.filter(d => !d.hatch && !skip(d))
  if (doors.length < 2) return []
  return Array.from({ length: count }, (_, i) => makeRound(region.map, [0, 1, 2].map(k => { const { x, y } = doors[(i * 5 + k * 3) % doors.length].spot; return { x, y, wait: 4 + (i + k) % 3 * 4 } }), 0.9 + (i % 6) * 0.06))
}
/** Where the people on the street are at this second. */
export const walkersAt = (rounds: Round[], seconds: number): (Point & { id: string; yaw: number | null })[] =>
  rounds.map((round, i) => { const { x, y, yaw } = roundAt(round, seconds + i * 31); return { id: 'walker-' + i, x, y, yaw } })

/** The way in to a floor: the door for the first one, the stairs for the others. */
export const entryOf = (region: Region, door: string, level = 0): Spot | null => level ? takeExit(region, { door, level: level - 1, x: 0, y: 0, turn: 0 }, level) : enterPlace(region, door)
