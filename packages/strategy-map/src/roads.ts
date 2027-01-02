// A map of towns and the roads between them, and whoever travels on it: armies, envoys, caravans. A traveller is plain data for a save: the last
// town, the towns to come, and how far along the road it is. The roads are not part of a save. Make them from the same lists again. A road may be
// gone from them: whoever is on it walks it to the end, as the crow flies, and the others take another way.
//
// Only + - * / and square roots, so the same orders end at the same place in every browser.
export type Town = { x: number; y: number }
export type Roads = {
  towns: readonly Town[]
  /** Of each town, where its roads go and how long they are. */
  from: { to: number; far: number }[][]
  /** Which way to go next, worked out once for each goal. */
  next: Map<number, number[]>
}
export type Traveller = {
  /** The town it is in, or came through last. */
  at: number
  /** The towns to come. The last one is where it goes. */
  path: number[]
  /** How far it is along the road to the first of them. */
  gone: number
}

/** `links` are pairs of towns. `far` is how long a road is: the straight line unless you say more, such as longer over mountains. */
export function makeRoads(towns: readonly Town[], links: readonly (readonly [number, number])[], far = (a: number, b: number) => { const x = towns[a].x - towns[b].x, y = towns[a].y - towns[b].y; return Math.sqrt(x * x + y * y) }): Roads {
  const from: Roads['from'] = towns.map(() => [])
  for (const [a, b] of links) {
    if (!towns[a] || !towns[b] || a === b) throw Error(`There is no road from ${a} to ${b}`)
    if (from[a].some(r => r.to === b)) continue
    const long = far(a, b); if (!(long > 0)) throw Error(`The road from ${a} to ${b} has no length`)
    from[a].push({ to: b, far: long }); from[b].push({ to: a, far: long })
  }
  return { towns, from, next: new Map() }
}

/** The towns on the shortest way, without the first one. Empty when it is there already, and null when no road leads there. */
export function route(roads: Roads, from: number, to: number): number[] | null {
  if (!roads.from[from] || !roads.from[to]) throw Error('There is no such town')
  let next = roads.next.get(to)
  if (!next) {
    // Outward from the goal, so one search serves everybody who goes there.
    // ponytail: looks through all open towns for the nearest. Fine for hundreds of towns, and a heap if a map ever has thousands.
    const away: number[] = [], open = new Set([to]); next = []; away[to] = 0
    while (open.size) {
      let n = -1; for (const t of open) if (n < 0 || away[t] < away[n] || away[t] === away[n] && t < n) n = t
      open.delete(n)
      for (const r of roads.from[n]) { const d = away[n] + r.far; if (d < (away[r.to] ?? Infinity)) { away[r.to] = d; next[r.to] = n; open.add(r.to) } }
    }
    roads.next.set(to, next)
  }
  const path: number[] = []
  for (let t = from; t !== to;) { t = next[t]; if (t === undefined) return null; path.push(t) }
  return path
}
const road = (roads: Roads, a: number, b: number) => roads.from[a].find(r => r.to === b)?.far
const long = (roads: Roads, a: number, b: number) => { const [p, q] = [roads.towns[a], roads.towns[b]], x = p.x - q.x, y = p.y - q.y; return road(roads, a, b) ?? Math.sqrt(x * x + y * y) }

/** Somebody in a town. */
export const traveller = (at: number): Traveller => ({ at, path: [], gone: 0 })

/** Sends it somewhere, also while it is on the road: then it goes on or turns round, whichever is shorter, from the very spot where it is. False
 *  when no road leads there, and then it keeps its old orders. */
export function sendTo(roads: Roads, t: Traveller, goal: number): boolean {
  const back = route(roads, t.at, goal)
  if (!t.gone) { if (back) t.path = back; return !!back }
  const to = t.path[0], on = route(roads, to, goal), left = Math.max(0, long(roads, t.at, to) - t.gone)
  if (!back && !on) return false
  const total = (path: number[], a: number) => path.reduce((n, b) => { const d = n + long(roads, a, b); a = b; return d }, 0)
  if (on && (!back || left + total(on, to) <= t.gone + total(back, t.at))) t.path = [to, ...on]
  else { t.path = [t.at, ...back!]; t.at = to; t.gone = left }
  return true
}

/** Goes so far along its way, and gives back the towns it came to. Where the next road is gone it takes another way. Without one it stays in that
 *  town, and its `path` is empty. */
export function travel(roads: Roads, t: Traveller, far: number): number[] {
  const came: number[] = []
  while (t.path.length) {
    if (!t.gone && road(roads, t.at, t.path[0]) === undefined && !sendTo(roads, t, t.path.at(-1)!)) { t.path = []; break }
    const left = long(roads, t.at, t.path[0]) - t.gone
    // A day's march that ends at the gate is an arrival, whatever the last digit says.
    if (far < left - 1e-9) { t.gone += Math.max(0, far); break }
    far -= left; t.at = t.path.shift()!; t.gone = 0; came.push(t.at)
  }
  return came
}

/** How far it still has to go. Divided by its speed, that is when it arrives. */
export const wayLeft = (roads: Roads, t: Traveller) => t.path.reduce((n, b, i) => n + long(roads, i ? t.path[i - 1] : t.at, b), -t.gone)

/** Where it is on the map. */
export function whereIs({ towns, ...roads }: Roads, t: Traveller): Town {
  const a = towns[t.at]; if (!t.gone) return { x: a.x, y: a.y }
  const b = towns[t.path[0]], part = Math.min(1, t.gone / long({ towns, ...roads }, t.at, t.path[0]))
  return { x: a.x + (b.x - a.x) * part, y: a.y + (b.y - a.y) * part }
}
