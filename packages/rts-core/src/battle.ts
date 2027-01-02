// A real-time battle for two sides, as rules: plain data in, plain data out. It knows no clock and no pictures. RULES.hz steps are one second.
import { HOUSES, RULES, SQUADS, TECHS, before } from './data.js'
import type { Goods, Gun, HouseKind, Skin, SquadKind, TechId } from './data.js'
import { bearing, facing } from '../../common/src/angles.js' // the same in every browser, as Math.sin and Math.atan2 are not
import { GROUND, away, clear, freeNear, gridOf, length, open, squareOf, wayTo } from './land.js'
import type { Land, Rect } from './land.js'
import { MINDS, think } from './commander.js'

export type Level = 'easy' | 'normal' | 'hard'
export type Order =
  | { do: 'stand' | 'hold' }
  /** `go` walks and does not look round. `charge` fights whatever it meets on the way. `pace`: the slowest of the group. */
  | { do: 'go' | 'charge'; x: number; y: number; pace?: number }
  | { do: 'attack'; id: number }
  | { do: 'follow'; id: number }
  | { do: 'gather'; at: number; phase: 'go' | 'work' | 'home'; left: number }
  | { do: 'build'; id: number }
  /** A bomber on its way. `out` until it has dropped its bombs. */
  | { do: 'strike'; x: number; y: number; id: number; out: boolean }
export type Squad = {
  id: number; side: number; kind: SquadKind; x: number; y: number
  /** Where it faces and where its gun points: 0 is east, a quarter turn is south. */
  yaw: number; aim: number
  hp: number; order: Order
  /** Where it was told to be, so that it comes back after a chase. */
  post: [number, number]
  way: number[]; goal: number
  target: number
  /** Steps since its last shot, and since it was last hit. */
  since: number; hurt: number
  carries: { kind: 'wood' | 'ore'; n: number } | null
  /** The last tree or rock it worked at. It goes back there after building. */
  trade: number
  moving: boolean; high: number; stuck: number
}
export type House = Rect & {
  id: number; side: number; kind: HouseKind; hp: number
  /** 0 a building site, 1 finished. */
  done: number
  queue: { kind: SquadKind; left: number }[]
  rally: [number, number] | null
  aim: number; since: number; target: number; hurt: number
  /** Seconds of work that are left before the ground is clear and level. The building itself starts after that. */
  rough: number
  /** Grading deposit, refundable only until the first engineer starts work. */
  deposit?: number
}
/** What happened, for pictures and sound. They stay for two seconds: remember the `tick` you have drawn. */
export type Happening = { tick: number } & (
  | { is: 'shot'; look: Gun['look']; from: number; x: number; y: number; high: number; to: number; tx: number; ty: number; thigh: number }
  | { is: 'fell'; id: number; kind: SquadKind; side: number; x: number; y: number; yaw: number; high: number }
  | { is: 'razed' | 'built' | 'placed' | 'sold'; id: number; kind: HouseKind; side: number; x: number; y: number }
  | { is: 'cut'; at: number }
  /** Trees that were cleared, and corners of the ground with their new height in hundredths of a square: [x, y, height]. */
  | { is: 'graded'; id: number; trees: number[]; corners: [number, number, number][] }
  | { is: 'trained'; id: number; kind: SquadKind; side: number }
  | { is: 'studied'; tech: TechId; side: number }
  | { is: 'alarm'; side: number; x: number; y: number }
  | { is: 'refused'; side: number; command: string; reason: string }
  | { is: 'over'; won: number })
export type Known = Rect & { id: number; side: number; kind: HouseKind; done: number }
export type Side = {
  wood: number; ore: number; fuel: number
  techs: TechId[]; study: { id: TechId; left: number } | null
  /** For each square: 0 never seen, 1 seen before, 2 in sight now. */
  seen: Uint8Array
  /** Buildings of the other side as they were when last seen. */
  known: Known[]
  mind: { level: Level; style?: 0 | 1 | 2; [note: string]: unknown } | null
  alarm: number
  count: { made: number; trained: number; lost: number; beaten: number; razed: number; wood: number; ore: number; fuel: number }
}
export type Battle = {
  tick: number; seed: number; roll: number; next: number
  /** Goes up whenever a square changes. */
  version: number
  sides: Side[]; squads: Squad[]; houses: House[]
  /** Of each tree or rock that somebody worked at: how much is left. */
  left: Record<number, number>
  /** Corners of the ground that engineers have moved, with their height now. */
  moved: Record<number, number>
  events: Happening[]; won: number | null
}
export type Command = { side: number; type: string; args: Record<string, unknown> }

const hz = RULES.hz, TAU = Math.PI * 2
const turnTo = (a: number, b: number, most: number) => { const d = ((b - a) % TAU + TAU * 1.5) % TAU - Math.PI; return a + Math.max(-most, Math.min(most, d)) }
function rand(s: Battle) { s.roll = s.roll + 0x6d2b79f5 | 0; let t = Math.imul(s.roll ^ s.roll >>> 15, 1 | s.roll); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296 }
const tell = (s: Battle, what: object) => { s.events.push({ tick: s.tick, ...what } as Happening) }
/** Look up a squad or building by ID, returning undefined for zero or a missing ID. */
export const thing = (s: Battle, id: number): Squad | House | undefined => id ? s.squads.find(q => q.id === id) ?? s.houses.find(b => b.id === id) : undefined
const isHouse = (t: Squad | House): t is House => 'done' in t
const mid = (t: Squad | House): [number, number] => isHouse(t) ? [t.x + t.w / 2, t.y + t.h / 2] : [t.x, t.y]
const gap = (t: Squad | House, x: number, y: number) => isHouse(t) ? away(t, x, y) : length(t.x - x, t.y - y)
const rectOf = (t: Squad | House): Rect => isHouse(t) ? t : { x: Math.floor(t.x), y: Math.floor(t.y), w: 1, h: 1 }
/** Has the side finished researching this technology? */
export const has = (s: Battle, side: number, tech: TechId) => s.sides[side]!.techs.includes(tech)
const flies = (q: Squad) => !!SQUADS[q.kind].flies
const skinOf = (t: Squad | House): Skin => isHouse(t) ? 'house' : flies(t) && t.high < 0.3 ? 'light' : SQUADS[t.kind].skin
/** Maximum hit points for this squad or building. */
export const most = (t: Squad | House) => isHouse(t) ? HOUSES[t.kind].hp : SQUADS[t.kind].hp
/** How many people of a squad still stand. */
export const menOf = (q: Squad) => { const { men, hp } = SQUADS[q.kind]; return men && Math.max(1, Math.ceil(q.hp / hp * men)) }
/** Sight radius including optics upgrades and construction progress. */
export const sightOf = (s: Battle, t: Squad | House) => (isHouse(t) ? t.done < 1 ? 3 : HOUSES[t.kind].sight : SQUADS[t.kind].sight) + (has(s, t.side, 'optics') ? 2 : 0)
/** Weapon with range upgrades applied, or undefined for an unarmed unit or building. */
export function gunOf(s: Battle, t: Squad | House): Gun | undefined {
  const gun = isHouse(t) ? HOUSES[t.kind].gun : SQUADS[t.kind].gun, more = isHouse(t) ? has(s, t.side, 'guns') ? 2 : 0 : SQUADS[t.kind].men && t.kind !== 'engineers' && has(s, t.side, 'aim') ? 1 : 0
  return gun && more ? { ...gun, range: gun.range + more } : gun
}
/** Can this side currently see the squad or any cell of the building? */
export const inSight = (s: Battle, land: Land, side: number, t: Squad | House) => {
  const seen = s.sides[side]!.seen
  if (!isHouse(t)) return seen[squareOf(land, t.x, t.y)] === 2
  for (let y = t.y; y < t.y + t.h; y++) for (let x = t.x; x < t.x + t.w; x++) if (seen[y * land.width + x] === 2) return true
  return false
}

// ---- What a side has ----
export const powerOf = (s: Battle, side: number) => { let made = 0, used = 0; for (const b of s.houses) if (b.side === side && b.done >= 1) { const p = HOUSES[b.kind].power ?? 0; if (p > 0) made += p; else used -= p } return { made, used, enough: made >= used } }
/** Army capacity and usage, including squads that have started training. */
export function roomOf(s: Battle, side: number) {
  let used = 0, all = 0
  for (const q of s.squads) if (q.side === side) used += SQUADS[q.kind].room
  for (const b of s.houses) if (b.side === side && b.done >= 1) { all += HOUSES[b.kind].room ?? 0; const q = b.queue[0]; if (q && q.left < SQUADS[q.kind].time * hz) used += SQUADS[q.kind].room }
  return { used, all: Math.min(RULES.maxRoom, all) }
}
const short = (side: Side, cost: Goods) => (['wood', 'ore', 'fuel'] as const).filter(k => side[k] < (cost[k] ?? 0)).map(k => `${Math.ceil(cost[k]! - side[k])} more ${k}`).join(' and ')
const pay = (side: Side, cost: Goods, times = 1) => { side.wood -= (cost.wood ?? 0) * times; side.ore -= (cost.ore ?? 0) * times; side.fuel -= (cost.fuel ?? 0) * times }
const finished = (s: Battle, side: number, kind: HouseKind) => s.houses.some(b => b.side === side && b.kind === kind && b.done >= 1)

/** Why this building cannot stand with its top left corner here, or null when it can. Prices are not looked at. Trees and slopes are
 *  no reason: engineers clear and level the ground first, see `groundwork`. */
export function unfit(s: Battle, land: Land, side: number, kind: HouseKind, x: number, y: number): string | null {
  const { w, h, line } = HOUSES[kind], { code } = gridOf(s, land), W = land.width, seen = s.sides[side]!.seen
  if (!(x >= 1 && y >= 1 && x + w < W && y + h < land.height)) return 'Off the map'
  let low = Infinity, high = -Infinity
  for (let j = y; j < y + h; j++) for (let i = x; i < x + w; i++) {
    const k = j * W + i
    if (!seen[k]) return 'Nobody has been there yet'
    if (code[k] === 2) continue // engineers clear it
    if (code[k]) return code[k] === 3 ? 'Rocks are in the way' : 'Something is in the way'
    if (land.ground[k] === GROUND.wet) return 'Too wet'
  }
  if (!line) for (let j = y; j <= y + h; j++) for (let i = x; i <= x + w; i++) { const c = highAt(s, land, i, j); if (c < low) low = c; if (c > high) high = c }
  if (high - low > RULES.grade.steepest) return 'Too steep, even for engineers'
  // Room to walk between buildings, and a free doorstep.
  if (w > 2 && kind !== 'gate') {
    for (let i = x; i < x + w; i++) if (code[(y + h) * W + i] && code[(y + h) * W + i] !== 2) return 'The door needs room in front'
    for (const b of s.houses) if (HOUSES[b.kind].w > 2 && b.kind !== 'gate' && b.x < x + w + 1 && b.x + b.w > x - 1 && b.y < y + h + 1 && b.y + b.h > y - 1) return 'Too near to another building'
  }
  const oil = land.oil.some(([a, b]) => a >= x && a < x + w && b >= y && b < y + h)
  return kind === 'refinery' ? oil ? null : 'It has to stand on an oil field' : oil ? 'The oil field is for a refinery' : null
}
const highAt = (s: Battle, land: Land, x: number, y: number) => { const i = y * (land.width + 1) + x; return s.moved[i] ?? land.heights[i]! }
/** What the ground here asks for first: seconds of work for one squad of engineers, and ore. Both are 0 on clear, level grass. */
export function groundwork(s: Battle, land: Land, kind: HouseKind, x: number, y: number): { time: number; ore: number; trees: number[]; corners: [number, number, number][] } {
  const { w, h, line } = HOUSES[kind], { code } = gridOf(s, land), W = land.width, trees: number[] = [], corners: [number, number, number][] = []
  for (let j = y; j < y + h + (line ? 0 : 1) && j < land.height; j++) for (let i = x; i < x + w; i++) if (code[j * W + i] === 2) trees.push(j * W + i)
  if (line) return { time: trees.length * RULES.grade.tree, ore: 0, trees, corners }
  let low = Infinity, high = -Infinity, sum = 0
  for (let j = y; j <= y + h; j++) for (let i = x; i <= x + w; i++) { const c = highAt(s, land, i, j); low = Math.min(low, c); high = Math.max(high, c); sum += c }
  let earth = 0
  if (high - low > RULES.grade.even) {
    const to = Math.round(sum / ((w + 1) * (h + 1)))
    for (let j = y; j <= y + h; j++) for (let i = x; i <= x + w; i++) { earth += Math.abs(highAt(s, land, i, j) - to) / 100; corners.push([i, j, to]) }
    // One step around it becomes a bank, but nothing under another building moves.
    for (let j = y - 1; j <= y + h + 1; j++) for (let i = x - 1; i <= x + w + 1; i++) {
      if ((i >= x && i <= x + w && j >= y && j <= y + h) || i < 1 || j < 1 || i >= W || j >= land.height) continue
      if (s.houses.some(b => i >= b.x && i <= b.x + b.w && j >= b.y && j <= b.y + b.h)) continue
      if ([[0, 0], [-1, 0], [0, -1], [-1, -1]].some(([a, b]) => { const g = land.ground[(j + b!) * W + i + a!]; return g === GROUND.shut || g === GROUND.wet })) continue
      corners.push([i, j, Math.round((highAt(s, land, i, j) + to) / 2)])
    }
  }
  return { time: trees.length * RULES.grade.tree + earth * RULES.grade.earth, ore: Math.ceil(earth * RULES.grade.ore), trees, corners }
}
/** Why a building cannot be started at all yet, or null. */
export function locked(s: Battle, side: number, kind: HouseKind): string | null {
  const spec = HOUSES[kind]
  if (kind === 'command') return 'There is only one'
  const need = spec.needs?.find(k => !finished(s, side, k)); if (need) return `Needs a ${HOUSES[need].name.toLowerCase()}`
  if (spec.tech && !has(s, side, spec.tech)) return `Needs research: ${TECHS[spec.tech].name.toLowerCase()}`
  const lack = short(s.sides[side]!, spec.cost); return lack ? `Needs ${lack}` : null
}
/** Why this cannot be trained there, or null. */
export function untrained(s: Battle, side: number, house: House | undefined, kind: SquadKind): string | null {
  const spec = SQUADS[kind]
  if (!house || house.side !== side || house.kind !== spec.from || house.done < 1) return `Needs a ${HOUSES[spec.from].name.toLowerCase()}`
  if (spec.needs && !has(s, side, spec.needs)) return `Needs research: ${TECHS[spec.needs].name.toLowerCase()}`
  if (house.queue.length >= RULES.queue) return 'The queue is full'
  if (spec.flies) { const pads = s.houses.filter(b => b.side === side && b.kind === 'airfield' && b.done >= 1), mine = s.squads.filter(q => q.side === side && flies(q)).length + pads.reduce((n, b) => n + b.queue.length, 0); if (mine >= pads.length * 4) return 'An airfield has room for 4' }
  const lack = short(s.sides[side]!, spec.cost); return lack ? `Needs ${lack}` : null
}
/** Why this cannot be looked into now, or null. */
export function unready(s: Battle, side: number, id: TechId): string | null {
  const me = s.sides[side]!, first = before(id)
  if (me.techs.includes(id)) return 'Done'
  if (me.study) return `Busy with ${TECHS[me.study.id].name.toLowerCase()}`
  if (first && !me.techs.includes(first)) return `Needs ${TECHS[first].name.toLowerCase()}`
  if (!finished(s, side, 'lab')) return 'Needs a laboratory'
  const lack = short(me, TECHS[id].cost); return lack ? `Needs ${lack}` : null
}
/** The squares of a line from one square to another, along its longer side first. */
export function lineOf(x: number, y: number, to: [number, number]): [number, number][] {
  const out: [number, number][] = [], wide = Math.abs(to[0] - x) >= Math.abs(to[1] - y), n = Math.min(24, wide ? Math.abs(to[0] - x) : Math.abs(to[1] - y))
  for (let k = 0; k <= n; k++) out.push(wide ? [x + Math.sign(to[0] - x) * k, y] : [x, y + Math.sign(to[1] - y) * k])
  return out
}

/** Price a building or a line in placement order, skipping blocked or unaffordable sections.
 * Check the engineers separately. The order recomputes this quote against the current battle. */
export function quoteBuild(s: Battle, land: Land, side: number, kind: HouseKind, x: number, y: number, to?: [number, number]) {
  const { cost, line, w, h } = HOUSES[kind]
  const spots = line && to ? lineOf(x, y, to) : [[x, y] as [number, number]]
  const gate = locked(s, side, kind), me = s.sides[side]!
  let count = 0, reason: string | null = null
  const total = { wood: 0, ore: 0, fuel: 0 }
  const sites = spots.map(([i, j]) => {
    const bad = unfit(s, land, side, kind, i, j)
    const work = bad ? null : groundwork(s, land, kind, i, j)
    const next = { wood: total.wood + (cost.wood ?? 0), ore: total.ore + (cost.ore ?? 0) + (work?.ore ?? 0), fuel: total.fuel + (cost.fuel ?? 0) }
    const lack = short(me, next)
    const why = gate ?? bad ?? (lack ? 'Needs ' + lack : null)
    if (why) reason ??= why
    else { Object.assign(total, next); count++ }
    return { x: i, y: j, w, h, ok: !why, work }
  })
  return { sites, total, count, why: count ? null : reason }
}

// ---- Orders ----
const list = (s: Battle, side: number, ids: unknown) => Array.isArray(ids) ? s.squads.filter(q => q.side === side && q.hp > 0 && ids.includes(q.id)) : []
const set = (q: Squad, order: Order) => { q.order = order; q.way = []; q.goal = -1; q.target = 0; q.stuck = 0; if (order.do === 'stand' || order.do === 'hold') q.post = [q.x, q.y] }
const num = (v: unknown): v is number => typeof v === 'number' && Number.isFinite(v)
/** Does what somebody asked, or says why not. `null` means it was done. The enemy commander goes through this as well. */
export function obey(s: Battle, land: Land, { side, type, args }: Command): string | null {
  const a = args ?? {}
  const me = s.sides[side]; if (!me || s.won !== null) return 'It is over'
  const squads = list(s, side, a.ids), house = s.houses.find(b => b.id === a.id && b.side === side)
  const inside = num(a.x) && num(a.y) && a.x >= 0 && a.y >= 0 && a.x < land.width && a.y < land.height
  switch (type) {
    case 'follow': {
      const leader = s.squads.find(q => q.id === a.id && q.side === side && q.hp > 0)
      if (!leader || !squads.length || squads.includes(leader) || squads.some(q => q.kind === 'plane')) return 'Choose another friendly squad'
      for (const q of squads) set(q, { do: 'follow', id: leader.id })
      return null
    }
    case 'stop': squads.forEach(q => set(q, { do: 'stand' })); return null
    case 'hold': squads.forEach(q => set(q, { do: 'hold' })); return null
    case 'go': case 'charge': if (!squads.length || !inside) return 'Nowhere to go'; spread(s, land, squads, a.x as number, a.y as number, type); return null
    case 'retreat': { const home = s.houses.find(b => b.side === side && b.kind === 'command'); if (!home || !squads.length) return 'Nowhere to go'; spread(s, land, squads, home.x + home.w / 2, home.y + home.h + 3, 'go'); return null }
    case 'attack': {
      const t = thing(s, a.id as number); if (!t || t.side === side || !squads.length || !(inSight(s, land, side, t) || me.known.some(k => k.id === t.id))) return 'Nothing to attack'
      for (const q of squads) if (q.kind === 'plane') { const [x, y] = mid(t); set(q, { do: 'strike', x, y, id: t.id, out: true }) } else set(q, SQUADS[q.kind].gun.against[skinOf(t)] ? { do: 'attack', id: t.id } : { do: 'charge', x: mid(t)[0], y: mid(t)[1] })
      return null
    }
    case 'gather': {
      const at = a.at as number, kind = gridOf(s, land).code[at], diggers = squads.filter(q => q.kind === 'engineers'); if ((kind !== 2 && kind !== 3) || !diggers.length) return 'Nothing to gather'
      for (const q of diggers) { const spot = freeWork(s, land, q, at); if (q.carries && q.carries.kind !== (kind === 2 ? 'wood' : 'ore')) q.carries = null; set(q, { do: 'gather', at: spot, phase: 'go', left: 0 }); q.trade = spot }
      return null
    }
    case 'help': { if (!house || (house.done >= 1 && house.hp >= most(house))) return 'Nothing to repair'; const crew = squads.filter(q => q.kind === 'engineers'); if (!crew.length) return 'Only engineers can do that'; crew.forEach(q => set(q, { do: 'build', id: house.id })); return null }
    case 'build': {
      const kind = a.kind as HouseKind; if (!Object.hasOwn(HOUSES, kind) || !Number.isInteger(a.x) || !Number.isInteger(a.y) || (a.to !== undefined && !(Array.isArray(a.to) && a.to.length === 2 && a.to.every(Number.isInteger)))) return 'What?'
      const builders = squads.filter(q => q.kind === 'engineers')
      if (!builders.length) return 'Select engineers to build'
      const quote = quoteBuild(s, land, side, kind, a.x as number, a.y as number, a.to as [number, number] | undefined)
      if (quote.why) return quote.why
      pay(me, quote.total)
      let first = 0
      for (const site of quote.sites) {
        if (!site.ok || !site.work) continue
        const b = raise(s, land, side, kind, site.x, site.y, 0)
        b.rough = site.work.time
        if (site.work.ore) b.deposit = site.work.ore
        first ||= b.id
      }
      builders.forEach(q => set(q, { do: 'build', id: first }))
      return null
    }
    case 'train': { const kind = a.kind as SquadKind; if (!Object.hasOwn(SQUADS, kind)) return 'What?'; const why = untrained(s, side, house, kind); if (why) return why; pay(me, SQUADS[kind].cost); house!.queue.push({ kind, left: SQUADS[kind].time * hz }); return null }
    case 'cancel': { const n = a.n as number, q = Number.isInteger(n) ? house?.queue[n] : undefined; if (!q) return 'Nothing to cancel'; pay(me, SQUADS[q.kind].cost, -1); house!.queue.splice(n, 1); return null }
    case 'rally': if (!house || !inside) return 'Nowhere to go'; house.rally = [a.x as number, a.y as number]; return null
    case 'study': { const id = a.tech as TechId; if (!Object.hasOwn(TECHS, id)) return 'What?'; const why = unready(s, side, id); if (why) return why; pay(me, TECHS[id].cost); me.study = { id, left: TECHS[id].time * hz }; return null }
    case 'sell': if (!house || house.kind === 'command') return 'Not that one'; pay(me, HOUSES[house.kind].cost, house.done < 1 ? -1 : -0.5); me.ore += house.deposit ?? 0; house.queue.forEach(q => pay(me, SQUADS[q.kind].cost, -1)); tell(s, { is: 'sold', id: house.id, kind: house.kind, side, x: house.x, y: house.y }); s.houses.splice(s.houses.indexOf(house), 1); s.version++; return null
  }
  return 'What?'
}
// A group keeps its shape: vehicles in front, then rifles, then the rest, and nobody crosses over.
function spread(s: Battle, land: Land, squads: Squad[], x: number, y: number, how: 'go' | 'charge') {
  const air = squads.filter(flies), foot = squads.filter(q => !flies(q)), taken = new Set<number>()
  const cx = squads.reduce((n, q) => n + q.x, 0) / squads.length, cy = squads.reduce((n, q) => n + q.y, 0) / squads.length, far = length(x - cx, y - cy) || 1, ux = (x - cx) / far, uy = (y - cy) / far
  const rank = (q: Squad) => SQUADS[q.kind].men ? q.kind === 'rifles' ? 1 : 2 : 0, wide = Math.max(1, Math.ceil(Math.sqrt(foot.length) * 1.4)), pace = Math.min(...foot.map(q => SQUADS[q.kind].speed)), space = foot.some(q => !SQUADS[q.kind].men) ? 2.8 : 2.1
  const order = foot.slice().sort((a, b) => rank(a) - rank(b) || a.id - b.id)
  for (let row = 0; row * wide < order.length; row++) {
    const line = order.slice(row * wide, row * wide + wide).sort((a, b) => (a.y * ux - a.x * uy) - (b.y * ux - b.x * uy) || a.id - b.id)
    line.forEach((q, i) => {
      const side = (i - (line.length - 1) / 2) * space, back = row * space, [gx, gy] = freeNear(s, land, q.side, x - uy * side - ux * back, y + ux * side - uy * back, taken, !SQUADS[q.kind].men)
      for (let j = -1; j <= 1; j++) for (let k = -1; k <= 1; k++) taken.add(squareOf(land, gx + k * 0.9, gy + j * 0.9))
      set(q, { do: how, x: gx, y: gy, ...(how === 'charge' && foot.length > 1 && { pace }) }); q.post = [gx, gy]
    })
  }
  air.forEach((q, i) => { const a = i * 2.4, gx = Math.max(1, Math.min(land.width - 1, x + (i && facing(a).x * 2.5))), gy = Math.max(1, Math.min(land.height - 1, y + (i && facing(a).y * 2.5))); set(q, q.kind === 'plane' ? { do: 'strike', x: gx, y: gy, id: 0, out: true } : { do: how, x: gx, y: gy }); q.post = [gx, gy] })
}
// Two squads at one tree get in each other's way, so the next one takes the tree beside it.
function freeWork(s: Battle, land: Land, q: Squad, at: number): number {
  const { code } = gridOf(s, land), W = land.width, kind = code[at], ax = at % W, ay = Math.floor(at / W), busy = new Map<number, number>()
  for (const o of s.squads) if (o !== q && o.order.do === 'gather' && o.side === q.side) busy.set(o.order.at, (busy.get(o.order.at) ?? 0) + 1)
  if (!(busy.get(at)! >= (kind === 3 ? 2 : 1))) return at
  return nearest(land, code, kind!, ax, ay, 7, i => !((busy.get(i) ?? 0) >= (kind === 3 ? 2 : 1))) ?? at
}
/** The nearest tree or rock that somebody can walk to from where they are. */
function onFoot(s: Battle, land: Land, q: Squad, kind: number): number | null {
  const { code } = gridOf(s, land), W = land.width, seen = s.sides[q.side]!.seen, line = [squareOf(land, q.x, q.y)], been = new Uint8Array(W * land.height)
  for (let n = 0; n < line.length; n++) for (const [a, b] of [[1, 0], [0, 1], [-1, 0], [0, -1]]) {
    const x = line[n]! % W + a!, y = Math.floor(line[n]! / W) + b!, k = y * W + x; if (x < 0 || y < 0 || x >= W || y >= land.height || been[k]) continue
    been[k] = 1; if (code[k] === kind && seen[k] && freeWork(s, land, q, k) === k) return k
    if (open(code[k]!, q.side)) line.push(k)
  }
  return null
}
function nearest(land: Land, code: Uint8Array, kind: number, x: number, y: number, reach: number, ok: (i: number) => boolean): number | null {
  let best: number | null = null, least = Infinity
  for (let j = Math.max(0, y - reach); j <= Math.min(land.height - 1, y + reach); j++) for (let i = Math.max(0, x - reach); i <= Math.min(land.width - 1, x + reach); i++) {
    const k = j * land.width + i, d = (i - x) ** 2 + (j - y) ** 2; if (code[k] !== kind || d >= least || !ok(k)) continue
    // Somebody has to be able to stand beside it.
    if (![[1, 0], [-1, 0], [0, 1], [0, -1]].some(([a, b]) => { const nx = i + a!, ny = j + b!; return nx >= 0 && ny >= 0 && nx < land.width && ny < land.height && code[ny * land.width + nx] === 0 })) continue
    least = d; best = k
  }
  return best
}
function raise(s: Battle, land: Land, side: number, kind: HouseKind, x: number, y: number, done: number): House {
  const { w, h, hp } = HOUSES[kind], b: House = { id: s.next++, side, kind, x, y, w, h, hp: done ? hp : hp * 0.1, done, queue: [], rally: null, aim: -Math.PI / 2, since: 999, target: 0, hurt: 999, rough: 0 }
  s.houses.push(b); s.version++
  tell(s, { is: 'placed', id: b.id, kind, side, x, y })
  // Whoever stood there steps aside.
  for (const q of s.squads) if (!flies(q) && away(b, q.x, q.y) === 0) { [q.x, q.y] = freeNear(s, land, q.side, q.x, q.y); q.way = []; q.goal = -1 }
  return b
}
function enlist(s: Battle, side: number, kind: SquadKind, x: number, y: number): Squad {
  const q: Squad = { id: s.next++, side, kind, x, y, yaw: Math.PI / 2, aim: Math.PI / 2, hp: SQUADS[kind].hp, order: { do: 'stand' }, post: [x, y], way: [], goal: -1, target: 0, since: 999, hurt: 999, carries: null, trade: -1, moving: false, high: kind === 'heli' ? 1 : 0, stuck: 0 }
  s.squads.push(q); s.sides[side]!.count.made++
  return q
}

/** A new battle. `minds` says who is played by the commander, and how well: null is a person. */
export function makeBattle(land: Land, { seed = 1, minds = [null, 'normal'] }: { seed?: number; minds?: (Level | null)[] } = {}): Battle {
  if (minds.length !== 2 || land.starts.length < 2 || minds.some(m => m !== null && !Object.hasOwn(MINDS, m))) throw new Error('A battle needs two starting positions and two valid commanders')
  if (!Number.isSafeInteger(seed)) throw new Error('seed is a whole number')
  const s: Battle = { tick: 0, seed, roll: seed | 0, next: 1, version: 1, squads: [], houses: [], left: {}, moved: {}, events: [], won: null,
    sides: minds.map(level => ({ ...RULES.start, techs: [], study: null, seen: new Uint8Array(land.width * land.height), known: [], mind: level && { level }, alarm: -999, count: { made: 0, trained: 0, lost: 0, beaten: 0, razed: 0, wood: 0, ore: 0, fuel: 0 } })) }
  for (const [side, [x, y]] of land.starts.slice(0, 2).entries()) {
    raise(s, land, side, 'command', Math.max(1, Math.min(land.width - 7, x - 3)), Math.max(1, Math.min(land.height - 7, y - 3)), 1)
    const taken = new Set<number>()
    for (const kind of RULES.startSquads) { const [a, b] = freeNear(s, land, side, x, y + 4, taken); for (let j = -1; j < 2; j++) for (let i = -1; i < 2; i++) taken.add(squareOf(land, a + i, b + j)); enlist(s, side, kind, a, b) }
  }
  look(s, land); s.events = []
  return s
}

/**
 * Bring a friendly squad onto open ground for a scenario, without counting it as trained.
 * The scenario owns the cost and population policy.
 */
export function reinforce(s: Battle, land: Land, side: number, kind: SquadKind, x: number, y: number): Squad | null {
  if (s.won !== null || (side !== 0 && side !== 1) || !Object.hasOwn(SQUADS, kind) || !num(x) || !num(y) || !(x >= 0 && y >= 0 && x < land.width && y < land.height)) return null
  const taken = new Set(s.squads.map(q => squareOf(land, q.x, q.y)))
  const [a, b] = freeNear(s, land, side, x, y, taken)
  if (taken.has(squareOf(land, a, b))) return null
  return open(gridOf(s, land).code[squareOf(land, a, b)]!, side) ? enlist(s, side, kind, a, b) : null
}

/** End a scenario once, emitting the same result as a fallen command post. */
export function finishBattle(s: Battle, winner: 0 | 1) {
  if (s.won !== null || (winner !== 0 && winner !== 1)) return
  s.won = winner
  tell(s, { is: 'over', won: winner })
}

// ---- One step ----
/** Moves the battle on by one step of 1 / RULES.hz seconds, after doing what was asked. It changes `s` and returns it. */
export function step(s: Battle, land: Land, commands: readonly Command[] = []): Battle {
  if (s.won !== null) return s
  s.tick++
  if (s.events.length && s.events[0]!.tick < s.tick - hz * 2) s.events = s.events.filter(e => e.tick >= s.tick - hz * 2)
  for (const c of commands) {
    const reason = obey(s, land, c)
    if (reason) tell(s, { is: 'refused', side: c.side, command: c.type, reason })
  }
  for (const [side, { mind }] of s.sides.entries()) if (mind) for (const c of think(s, land, side)) obey(s, land, { ...c, side })
  walked = []
  work(s, land)
  for (const q of [...s.squads]) if (q.hp > 0) act(s, land, q)
  for (const b of s.houses) guard(s, land, b)
  apart(s, land)
  headway(s)
  bury(s)
  if (s.tick % 5 === 0) look(s, land)
  return s
}
// Buildings: power, fuel, training and research.
function work(s: Battle, land: Land) {
  for (const [side, me] of s.sides.entries()) {
    const speed = powerOf(s, side).enough ? 1 : 0.5
    if (me.study && finished(s, side, 'lab') && (me.study.left -= speed) <= 0) { me.techs.push(me.study.id); tell(s, { is: 'studied', tech: me.study.id, side }); me.study = null }
    for (const b of s.houses) {
      if (b.side !== side) continue
      b.hurt++; b.since++
      if (b.done < 1) continue
      if (b.kind === 'refinery') { const n = RULES.pump / hz * (has(s, side, 'wells') ? 1.5 : 1); me.fuel += n; me.count.fuel += n }
      const q = b.queue[0]; if (!q) continue
      const full = SQUADS[q.kind].time * hz
      if (q.left >= full) { const room = roomOf(s, side); if (room.used + SQUADS[q.kind].room > room.all) continue }
      if ((q.left -= speed) > 0) continue
      b.queue.shift()
      const [x, y] = SQUADS[q.kind].flies ? [b.x + 1.5 + b.queue.length % 3 * 2.4, b.y + 2] : freeNear(s, land, side, b.x + b.w / 2, b.y + b.h + 0.6, undefined, !SQUADS[q.kind].men), one = enlist(s, side, q.kind, x!, y!)
      me.count.trained++
      tell(s, { is: 'trained', id: one.id, kind: q.kind, side })
      if (one.kind === 'plane') continue
      const [rx, ry] = b.rally ?? [b.x + b.w / 2 + (one.id % 5 - 2) * 1.6, b.y + b.h + 3], at = squareOf(land, rx, ry), code = gridOf(s, land).code[at]
      if (one.kind === 'engineers' && (code === 2 || code === 3)) obey(s, land, { side, type: 'gather', args: { ids: [one.id], at } })
      else spread(s, land, [one], rx, ry, one.kind === 'engineers' ? 'go' : 'charge')
    }
  }
}
const canHit = (s: Battle, land: Land, q: Squad | House, t: Squad | House | undefined): t is Squad | House => !!t && t.hp > 0 && t.side !== q.side && !!gunOf(s, q)?.against[skinOf(t)] && inSight(s, land, q.side, t)
// The nearest one it is good against. Buildings only when `houses`.
function pick(s: Battle, land: Land, q: Squad | House, reach: number, houses: boolean): number {
  const gun = gunOf(s, q)!, [x, y] = mid(q); let best = 0, least = Infinity
  for (const t of s.squads) { if (t.side === q.side) continue; const d = length(t.x - x, t.y - y); if (d > reach || !canHit(s, land, q, t)) continue; const v = d - gun.against[skinOf(t)]! * 3; if (v < least) { least = v; best = t.id } }
  if (!best && houses) for (const t of s.houses) { if (t.side === q.side) continue; const d = away(t, x, y); if (d > reach || !canHit(s, land, q, t)) continue; const v = d + (HOUSES[t.kind].line ? 6 : HOUSES[t.kind].gun ? -3 : 0); if (v < least) { least = v; best = t.id } }
  return best
}
function hurt(s: Battle, land: Land, by: Squad | House, t: Squad | House, amount: number) {
  let n = amount
  if (isHouse(t)) { if (has(s, t.side, 'walls')) n *= 0.75; if (t.done < 1) n *= 1.5 }
  else if (SQUADS[t.kind].men) { if (has(s, t.side, 'vests')) n *= 0.8; if (s.houses.some(b => b.kind === 'sandbags' && b.side === t.side && b.done >= 1 && away(b, t.x, t.y) < 1.3)) n *= RULES.cover }
  else if (has(s, t.side, 'plates')) n *= 0.85
  t.hp -= n; t.hurt = 0
  const me = s.sides[t.side]!, [x, y] = mid(t)
  if (s.tick - me.alarm > hz * 12) { me.alarm = s.tick; tell(s, { is: 'alarm', side: t.side, x, y }) }
  if (!isHouse(t) && !t.target && t.order.do === 'stand' && canHit(s, land, t, by)) t.target = by.id
  if (t.hp <= 0) { const w = s.sides[by.side]!.count; if (isHouse(t)) w.razed++; else w.beaten++ }
}
function shoot(s: Battle, land: Land, q: Squad | House, t: Squad | House, gun: Gun) {
  const [x, y] = mid(q), [tx, ty] = isHouse(t) ? [Math.max(t.x, Math.min(t.x + t.w, x)), Math.max(t.y, Math.min(t.y + t.h, y))] : [t.x, t.y], share = isHouse(q) || !SQUADS[q.kind].men ? 1 : menOf(q) / SQUADS[q.kind].men
  q.since = 0
  tell(s, { is: 'shot', look: gun.look, from: q.id, x, y, high: isHouse(q) ? 0 : q.high, to: t.id, tx, ty, thigh: isHouse(t) ? 0 : t.high })
  hurt(s, land, q, t, gun.damage * gun.against[skinOf(t)]! * share * (0.8 + rand(s) * 0.4))
  if (gun.splash) for (const o of [...s.squads, ...s.houses]) if (o !== t && o.side !== q.side && o.hp > 0 && gun.against[skinOf(o)] && gap(o, tx, ty) < gun.splash) hurt(s, land, q, o, gun.damage * gun.against[skinOf(o)]! * share * 0.5)
}
function guard(s: Battle, land: Land, b: House) {
  const gun = gunOf(s, b); if (!gun || b.done < 1 || ((HOUSES[b.kind].power ?? 0) < 0 && !powerOf(s, b.side).enough)) return
  const [bx, by] = mid(b)
  let t = thing(s, b.target); if (!canHit(s, land, b, t) || gap(t, bx, by) > gun.range) { t = undefined; b.target = 0; if ((s.tick + b.id) % 5 === 0) { b.target = pick(s, land, b, gun.range, false); t = thing(s, b.target) } }
  if (!t) return
  const [tx, ty] = mid(t), want = bearing(tx - bx, ty - by); b.aim = turnTo(b.aim, want, 3 / hz)
  if (b.since >= gun.reload * hz && Math.abs(turnTo(b.aim, want, 9) - b.aim) < 0.15) shoot(s, land, b, t, gun)
}
/** Whether a way ends where it should, and not just as near as it gets. */
const leads = (land: Land, q: Squad, way: number[], to: Rect) => { const end = way.at(-1) ?? squareOf(land, q.x, q.y); return away(to, end % land.width + 0.5, Math.floor(end / land.width) + 0.5) <= 1 }
// One step along its way to a place. True when it is there.
function walk(s: Battle, land: Land, q: Squad, to: Rect, pace?: number): boolean {
  const spec = SQUADS[q.kind], fast = Math.min(pace ?? Infinity, spec.speed) / hz
  if (spec.flies) return fly(q, to.x + to.w / 2, to.y + to.h / 2, fast)
  const goal = squareOf(land, to.x + to.w / 2, to.y + to.h / 2), grid = gridOf(s, land)
  if (q.goal !== goal && (q.goal < 0 || s.tick % 10 === q.id % 10)) {
    q.goal = goal; q.way = wayTo(s, land, q.side, q.x, q.y, to, { wide: !spec.men, breach: q.order.do === 'charge' || q.order.do === 'attack' })
    // Engineers who cannot get there cut their way through the trees. For a tree to fell they look for another one instead.
    if (q.kind === 'engineers' && !(q.order.do === 'gather' && q.order.phase === 'go') && !leads(land, q, q.way, to)) { const cut = wayTo(s, land, q.side, q.x, q.y, to, { cut: true }); if (leads(land, q, cut, to)) q.way = cut }
  }
  const next = q.way[0]; if (next === undefined) return q.goal === goal
  const last = q.way.length === 1, exact = last && to.w <= 1 && next === goal, nx = exact ? to.x + to.w / 2 : next % land.width + 0.5, ny = exact ? to.y + to.h / 2 : Math.floor(next / land.width) + 0.5, dx = nx - q.x, dy = ny - q.y, d = length(dx, dy)
  if (d < (last ? 0.15 : 0.5) + fast) { q.way.shift(); q.stuck = Math.min(0, q.stuck); if (!q.way.length) { return true } return false }
  // Somebody else may stand where it wants to go. Then it is content with being near, unless there is work to do there, or looks for another way and slips past its own people.
  if (q.stuck > hz * 1.5) { q.goal = -1; if (last && d < 2.5 && q.order.do !== 'gather' && q.order.do !== 'build') { q.stuck = 0; q.way = []; return true } q.stuck = -hz * 2 }
  // Others may stand on the corner. Whoever can see past it need not touch it.
  if (!last && d < 3 && (s.tick + q.id) % 4 === 0 && clear(land, grid.code, q.side, squareOf(land, q.x, q.y), q.way[1]!, !spec.men)) { q.way.shift(); q.stuck = Math.min(0, q.stuck); return false }
  const want = bearing(dx, dy), turn = spec.men ? 9 : 2.2; q.yaw = turnTo(q.yaw, want, turn / hz)
  const off = Math.abs(turnTo(q.yaw, want, 9) - q.yaw), pull = spec.men ? 1 : off > 0.9 ? 0.05 : 1 - off * 0.5, go = Math.min(fast * pull, d), ux = dx / d * go, uy = dy / d * go
  if (grid.code[next] === 2 && d < 1.5) { // only engineers plan a way through a tree
    s.left[next] = Math.max(0, (s.left[next] ?? RULES.tree) - RULES.tree / (RULES.grade.tree * hz))
    if (!s.left[next]) { s.version++; tell(s, { is: 'cut', at: next }) }
    return false
  }
  const ok = (x: number, y: number) => open(grid.code[squareOf(land, x, y)]!, q.side), here = ok(q.x, q.y)
  if (!here) { [q.x, q.y] = freeNear(s, land, q.side, q.x, q.y); q.goal = -1; return false }
  const wall = s.houses.find(b => b.id === grid.who[squareOf(land, q.x + dx / d * 1.3, q.y + dy / d * 1.3)] && b.side !== q.side)
  if (ok(q.x + ux, q.y + uy)) { q.x += ux; q.y += uy } else if (ok(q.x + ux, q.y)) q.x += ux; else if (ok(q.x, q.y + uy)) q.y += uy; else if (wall && spec.gun.against.house) { q.target = wall.id; return false }
  q.moving = go > 0.001
  if (off < 0.9) walked.push({ q, x: nx, y: ny, d, least: fast * 0.3 })
  return false
}
// Who walked in this step and where to. How far they got shows only after everybody has pushed everybody.
let walked: { q: Squad; x: number; y: number; d: number; least: number }[] = []
/** Counts for how long a squad has made no headway. Below zero it is slipping past its own people. */
function headway(s: Battle) {
  for (const { q, x, y, d, least } of walked) if (q.stuck >= 0) { const made = d - length(x - q.x, y - q.y); q.stuck = made < 0 ? q.stuck + 2 : made < least ? q.stuck + 1 : Math.max(0, q.stuck - 1) } // pushed back counts double: it trembles
  for (const q of s.squads) if (q.stuck < 0) q.stuck++
}
function fly(q: Squad, x: number, y: number, fast: number): boolean {
  const dx = x - q.x, dy = y - q.y, d = length(dx, dy); q.high = Math.min(1, q.high + 1 / hz)
  if (d < fast * 1.5) { q.x = x; q.y = y; return true }
  const want = bearing(dx, dy); q.yaw = turnTo(q.yaw, want, (q.kind === 'plane' ? 5 : 4) / hz)
  const go = fast * Math.max(0.25, q.high); q.x += dx / d * go; q.y += dy / d * go; q.moving = true
  return false
}
// Fights with what it has or finds. True when it is busy with that.
function fight(s: Battle, land: Land, q: Squad, chase: number, houses: boolean): boolean {
  const gun = gunOf(s, q)!, spec = SQUADS[q.kind]
  let t = thing(s, q.target)
  if (!canHit(s, land, q, t) || (chase && gap(t, ...q.post) > chase + gun.range + 3 && q.order.do === 'stand')) { t = undefined; q.target = 0 }
  if ((s.tick + q.id) % 5 === 0 && (!t || isHouse(t) || gap(t, q.x, q.y) > gun.range) && q.order.do !== 'attack') { const found = pick(s, land, q, gun.range + chase, houses); if (found) { q.target = found; t = thing(s, found) } }
  if (!t) return false
  const d = gap(t, q.x, q.y)
  if (d > gun.range) { if (!chase && q.order.do !== 'attack') { q.target = 0; return false } walk(s, land, q, rectOf(t)); return true }
  const [tx, ty] = isHouse(t) ? [Math.max(t.x, Math.min(t.x + t.w, q.x)), Math.max(t.y, Math.min(t.y + t.h, q.y))] : [t.x, t.y], want = bearing(tx - q.x, ty - q.y)
  q.aim = turnTo(q.aim, want, (spec.men ? 9 : 2.6) / hz); if (spec.men || (spec.flies && !q.moving)) q.yaw = turnTo(q.yaw, want, 6 / hz)
  if (q.since >= gun.reload * hz && Math.abs(turnTo(q.aim, want, 9) - q.aim) < 0.12) shoot(s, land, q, t, gun)
  return true
}
function act(s: Battle, land: Land, q: Squad) {
  const o = q.order, spec = SQUADS[q.kind]; q.since++; q.hurt++; q.moving = false
  mendUp(s, q)
  if (q.kind === 'plane') return sortie(s, land, q)
  switch (o.do) {
    case 'follow': {
      const leader = s.squads.find(t => t.id === o.id && t.side === q.side && t.hp > 0)
      if (!leader) set(q, { do: 'stand' })
      else if (gap(leader, q.x, q.y) > 2.2) {
        if (walk(s, land, q, rectOf(leader)) && s.tick % 10 === q.id % 10) q.goal = -1
      } else fight(s, land, q, 0, false)
      break
    }
    case 'hold': fight(s, land, q, 0, true); break
    case 'stand': if (!fight(s, land, q, q.kind === 'engineers' ? 0 : 3, false) && length(q.x - q.post[0], q.y - q.post[1]) > 1.6) { if (walk(s, land, q, { x: q.post[0] - 0.5, y: q.post[1] - 0.5, w: 1, h: 1 })) q.post = [q.x, q.y] } break
    case 'go': {
      if (!spec.men) fight(s, land, q, 0, false) // a vehicle shoots as it drives
      if (walk(s, land, q, { x: o.x - 0.5, y: o.y - 0.5, w: 1, h: 1 }, o.pace)) set(q, { do: 'stand' }); break
    }
    case 'charge': if (!fight(s, land, q, 2, true) && walk(s, land, q, { x: o.x - 0.5, y: o.y - 0.5, w: 1, h: 1 }, o.pace)) set(q, { do: 'stand' }); break
    case 'attack': {
      const t = thing(s, o.id); if (!t || t.hp <= 0) { set(q, { do: 'stand' }); break }
      if (!isHouse(t) && !inSight(s, land, q.side, t)) { set(q, { do: 'charge', x: t.x, y: t.y }); break } // gone into the fog: on to where it was last seen
      q.target = t.id; if (canHit(s, land, q, t)) fight(s, land, q, 99, true); else { q.target = 0; if (walk(s, land, q, rectOf(t))) set(q, { do: 'stand' }) } break
    }
    case 'gather': dig(s, land, q, o); break
    case 'build': toil(s, land, q, o.id); break
  }
  if (q.moving && !q.target) q.aim = turnTo(q.aim, q.yaw, 2.6 / hz)
}
function mendUp(s: Battle, q: Squad) {
  const full = SQUADS[q.kind].hp; if (q.hp >= full || q.hurt < RULES.calm * hz) return
  const men = !!SQUADS[q.kind].men, near = s.houses.some(b => b.side === q.side && b.done >= 1 && (men ? b.kind === 'barracks' || b.kind === 'command' : q.kind === 'heli' || q.kind === 'plane' ? b.kind === 'airfield' : b.kind === 'motorpool') && away(b, q.x, q.y) < 5)
  if (near || has(s, q.side, men ? 'medics' : 'mend')) q.hp = Math.min(full, q.hp + (men ? RULES.heal : RULES.mendVehicle) / hz * (near ? 1 : 0.5))
}
function dig(s: Battle, land: Land, q: Squad, o: Extract<Order, { do: 'gather' }>) {
  const grid = gridOf(s, land), W = land.width, code = land.ground[o.at] === GROUND.tree ? 2 : 3, kind = code === 2 ? 'wood' : 'ore', me = s.sides[q.side]!
  const take = (to: number) => { o.at = q.trade = to; o.phase = 'go'; q.way = []; q.goal = -1 }
  const another = () => { const to = nearest(land, grid.code, code, o.at % W, Math.floor(o.at / W), 16, i => me.seen[i]! > 0 && freeWork(s, land, q, i) === i); if (to === null) return false; take(to); return true }
  if (o.phase === 'go') {
    if (q.carries) { o.phase = 'home'; q.goal = -1; return }
    if (grid.code[o.at] !== code) { if (!another()) set(q, { do: 'stand' }); return }
    if (walk(s, land, q, { x: o.at % W, y: Math.floor(o.at / W), w: 1, h: 1 })) { if (length(o.at % W + 0.5 - q.x, Math.floor(o.at / W) + 0.5 - q.y) > 2.6) { const to = onFoot(s, land, q, code) ?? onFoot(s, land, q, 2); if (to === null) set(q, { do: 'stand' }); else take(to); return } o.phase = 'work'; o.left = RULES.gather * hz }
  } else if (o.phase === 'work') {
    if (grid.code[o.at] !== code) { if (!another()) set(q, { do: 'stand' }); return }
    q.yaw = q.aim = turnTo(q.yaw, bearing(o.at % W + 0.5 - q.x, Math.floor(o.at / W) + 0.5 - q.y), 9 / hz)
    if ((o.left -= has(s, q.side, 'tools') ? 1.25 : 1) > 0) return
    const left = s.left[o.at] ?? (kind === 'wood' ? RULES.tree : RULES.rock), n = Math.min(left, RULES.load)
    s.left[o.at] = left - n; q.carries = { kind, n }; o.phase = 'home'; q.goal = -1; q.way = []
    if (left - n <= 0) { s.version++; tell(s, { is: 'cut', at: o.at }) }
  } else {
    let home: House | null = null, least = Infinity
    for (const b of s.houses) if (b.side === q.side && b.done >= 1 && (b.kind === 'command' || b.kind === 'tent')) { const d = away(b, q.x, q.y); if (d < least) { least = d; home = b } }
    if (!home || !q.carries) { if (!home) set(q, { do: 'stand' }); else { o.phase = 'go'; q.goal = -1 } return }
    if (walk(s, land, q, home) || least < 1.2) { me[q.carries.kind] += q.carries.n; me.count[q.carries.kind] += q.carries.n; q.carries = null; o.phase = 'go'; q.way = []; q.goal = -1 }
  }
}
function toil(s: Battle, land: Land, q: Squad, id: number) {
  const b = s.houses.find(h => h.id === id), can = (h: House) => leads(land, q, wayTo(s, land, q.side, q.x, q.y, h, { cut: true }), h), after = () => {
    const next = s.houses.filter(h => h !== b && h.side === q.side && h.done < 1 && away(h, q.x, q.y) < 16).sort((x, y) => away(x, q.x, q.y) - away(y, q.x, q.y) || x.id - y.id).find(can)
    if (next) set(q, { do: 'build', id: next.id }); else if (q.trade >= 0) set(q, { do: 'gather', at: q.trade, phase: 'go', left: 0 }); else set(q, { do: 'stand' })
  }
  if (!b || (b.done >= 1 && b.hp >= HOUSES[b.kind].hp)) return after()
  // Who is at work may be pushed a little. That is no reason to walk back at once.
  if (away(b, q.x, q.y) > (q.goal < 0 && !q.way.length ? 1.8 : 1.3)) { if (!walk(s, land, q, b)) return; if (away(b, q.x, q.y) > 1.8) { if (can(b)) { q.goal = -1; return } tell(s, { is: 'refused', side: q.side, command: 'build', reason: 'Engineers cannot get there' }); return after() } }
  const spec = HOUSES[b.kind], [mx, my] = mid(b); q.way = []; q.goal = -1; q.yaw = q.aim = turnTo(q.yaw, bearing(mx - q.x, my - q.y), 9 / hz); q.stuck = 0
  if (b.done >= 1) { b.hp = Math.min(spec.hp, b.hp + spec.hp * RULES.repair / hz); return }
  const quick = has(s, q.side, 'quick') ? 1.4 : 1
  if (b.rough > 0) {
    delete b.deposit
    if ((b.rough -= quick / hz) > 0) return
    const { trees, corners } = groundwork({ ...s, houses: s.houses.filter(h => h !== b) }, land, b.kind, b.x, b.y)
    b.rough = 0; for (const i of trees) s.left[i] = 0; for (const [x, y, z] of corners) s.moved[y * (land.width + 1) + x] = z
    s.version++; tell(s, { is: 'graded', id: b.id, trees, corners }); return
  }
  const n = quick / (spec.time * hz); b.done = Math.min(1, b.done + n); b.hp = Math.min(spec.hp, b.hp + spec.hp * 0.9 * n)
  if (b.done >= 1) { s.version++; tell(s, { is: 'built', id: b.id, kind: b.kind, side: b.side, x: b.x, y: b.y }); after() }
}
// A bomber waits at its airfield, flies out, drops everything at one place and comes back to load.
function sortie(s: Battle, land: Land, q: Squad) {
  const o = q.order, spec = SQUADS.plane, fast = spec.speed / hz, gun = spec.gun
  const pads = s.houses.filter(b => b.side === q.side && b.done >= 1 && b.kind === 'airfield').sort((a, b) => away(a, q.x, q.y) - away(b, q.x, q.y) || a.id - b.id), pad = pads[0], home = pad ?? s.houses.find(b => b.side === q.side && b.kind === 'command')
  const empty = q.since < gun.reload * hz, waits = o.do === 'strike' && o.out
  // With nothing on board it goes home to load first, and flies the order after that.
  if (waits && !(empty && q.high > 0)) {
    if (empty) return // still loading
    const t = thing(s, o.id); if (t && inSight(s, land, q.side, t)) [o.x, o.y] = mid(t)
    if (!fly(q, o.x, o.y, fast)) return
    q.since = 0; o.out = false
    tell(s, { is: 'shot', look: 'bomb', from: q.id, x: q.x, y: q.y, high: 1, to: o.id, tx: o.x, ty: o.y, thigh: 0 })
    for (const e of [...s.squads, ...s.houses]) { const skin = skinOf(e), d = gap(e, o.x, o.y); if (e.side !== q.side && e.hp > 0 && gun.against[skin] && d < gun.splash!) hurt(s, land, q, e, gun.damage * gun.against[skin]! * (1 - d / gun.splash! * 0.5)) }
    return
  }
  if (!home) return
  const slot = s.squads.filter(e => e.side === q.side && flies(e) && e.kind === 'plane' && e.id < q.id).length % 4, x = home.x + 1.4 + slot * 1.75, y = home.y + home.h * 0.5
  if (length(q.x - x, q.y - y) > 0.1) { if (empty) q.since = Math.min(q.since, gun.reload * hz * 0.3); if (!fly(q, x, y, fast)) return }
  if (o.do !== 'stand' && !waits) set(q, { do: 'stand' })
  q.high = pad ? Math.max(0, q.high - 1 / hz) : 1; q.yaw = turnTo(q.yaw, -Math.PI / 2, 2 / hz); if (!pad) q.since = hz * 4 // not loaded, and not as if it had just shot
}
// Nobody stands inside somebody else.
function apart(s: Battle, land: Land) {
  const grid = gridOf(s, land), all = s.squads
  for (let i = 0; i < all.length; i++) for (let j = i + 1; j < all.length; j++) {
    const a = all[i]!, b = all[j]!, need = SQUADS[a.kind].size + SQUADS[b.kind].size, dx = b.x - a.x, dy = b.y - a.y
    if (Math.abs(dx) >= need || Math.abs(dy) >= need || flies(a) !== flies(b) || a.kind === 'plane' || b.kind === 'plane' || a.side === b.side && (a.stuck < 0 || b.stuck < 0)) continue
    const d = length(dx, dy); if (d >= need) continue
    const ux = d > 0.01 ? dx / d : facing(a.id).x, uy = d > 0.01 ? dy / d : facing(a.id).y, n = Math.min(0.06, (need - d) * 0.25), wa = SQUADS[a.kind].men ? 1 : 0.35, wb = SQUADS[b.kind].men ? 1 : 0.35
    for (const [q, m] of [[a, -n * wa], [b, n * wb]] as const) { const x = q.x + ux * m, y = q.y + uy * m; if (x > 0.5 && y > 0.5 && x < land.width - 0.5 && y < land.height - 0.5 && (flies(q) || open(grid.code[squareOf(land, x, y)]!, q.side))) { q.x = x; q.y = y } }
  }
}
function bury(s: Battle) {
  for (const q of s.squads) if (q.hp <= 0) { s.sides[q.side]!.count.lost++; tell(s, { is: 'fell', id: q.id, kind: q.kind, side: q.side, x: q.x, y: q.y, yaw: q.yaw, high: q.high }) }
  s.squads = s.squads.filter(q => q.hp > 0)
  const gone = s.houses.filter(b => b.hp <= 0); if (!gone.length) return
  for (const b of gone) { tell(s, { is: 'razed', id: b.id, kind: b.kind, side: b.side, x: b.x, y: b.y }); if (b.kind === 'command') finishBattle(s, b.side ? 0 : 1) }
  s.houses = s.houses.filter(b => b.hp > 0); s.version++
}
function look(s: Battle, land: Land) {
  const { width: W, height: H } = land
  for (const [side, me] of s.sides.entries()) {
    const seen = me.seen; for (let i = 0; i < seen.length; i++) if (seen[i] === 2) seen[i] = 1
    for (const t of [...s.squads, ...s.houses]) {
      // Whoever of the others shoots gives away where they are, for 4 seconds. Rockets reach further than most buildings see.
      if (t.side !== side && t.since >= hz * 4) continue
      const [x, y] = mid(t), r = (t.side === side ? sightOf(s, t) : 2) + (isHouse(t) ? Math.min(t.w, t.h) / 2 : 0), rr = r * r
      for (let j = Math.max(0, Math.floor(y - r)); j <= Math.min(H - 1, y + r); j++) { const dy = j + 0.5 - y, half = rr - dy * dy; if (half <= 0) continue; const w = Math.sqrt(half), z = Math.min(W - 1, Math.floor(x + w)); for (let i = Math.max(0, Math.floor(x - w)); i <= z; i++) seen[j * W + i] = 2 }
    }
    const standing = new Map(s.houses.filter(b => b.side !== side).map(b => [b.id, b]))
    me.known = me.known.filter(k => standing.has(k.id) || !inSight(s, land, side, k as unknown as House))
    for (const b of standing.values()) if (inSight(s, land, side, b)) { const k = me.known.find(o => o.id === b.id); if (k) k.done = b.done; else me.known.push({ id: b.id, side: b.side, kind: b.kind, x: b.x, y: b.y, w: b.w, h: b.h, done: b.done }) }
  }
}
/** What one side knows: its own, whoever of the other side is in sight, and the buildings it has seen. A commander gets this and nothing else. */
export const seenBy = (s: Battle, land: Land, side: number) => ({
  squads: s.squads.filter(q => q.side === side), houses: s.houses.filter(b => b.side === side),
  foes: s.squads.filter(q => q.side !== side && inSight(s, land, side, q)), known: s.sides[side]!.known,
})

// ---- Saves ----
const pack = (seen: Uint8Array) => { let out = ''; for (let i = 0; i < seen.length;) { let n = 1; while (i + n < seen.length && seen[i + n] === seen[i] && n < 1e6) n++; out += 'abc'[seen[i]!] + n.toString(36) + ' '; i += n } return out }
/** A detached snapshot of a battle, safe to retain as the simulation continues. */
export const encode = (s: Battle) => structuredClone({ ...s, events: [], sides: s.sides.map(p => ({ ...p, seen: pack(p.seen) })) })
/** A battle from a save. Throws when it cannot be one of this map. */
export function decode(value: unknown, land: Land): Battle {
  const v = structuredClone(value) as ReturnType<typeof encode>, n = land.width * land.height, bad = (what: string): never => { throw new Error(`Broken save: ${what}`) }
  if (!v || typeof v !== 'object' || ![v.tick, v.seed, v.roll, v.next, v.version].every(Number.isInteger) || !Array.isArray(v.sides) || v.sides.length !== 2 || !Array.isArray(v.squads) || !Array.isArray(v.houses) || !v.left || typeof v.left !== 'object' || !v.moved || typeof v.moved !== 'object') return bad('battle')
  if (v.won !== null && v.won !== 0 && v.won !== 1) bad('winner')
  const all = (...n: unknown[]) => n.every(Number.isFinite), whole = (...n: unknown[]) => n.every(Number.isInteger), spot = (x: unknown, y: unknown) => all(x, y) && (x as number) >= -1 && (y as number) >= -1 && (x as number) <= land.width + 1 && (y as number) <= land.height + 1
  const ids = new Set<number>(), at = (o: Squad | House) => { const fresh = whole(o.id) && o.id < v.next && !ids.has(o.id); ids.add(o.id); return fresh && spot(o.x, o.y) && all(o.hp, o.aim, o.since, o.hurt) && whole(o.target) && (o.side === 0 || o.side === 1) }
  const square = (k: unknown) => whole(k) && (k as number) >= 0 && (k as number) < n
  const order = (o: Order) => { switch (o?.do) {
    case 'stand': case 'hold': return true
    case 'go': case 'charge': return spot(o.x, o.y) && (o.pace === undefined || o.pace > 0)
    case 'attack': case 'build': case 'follow': return whole(o.id)
    case 'gather': return square(o.at) && ['go', 'work', 'home'].includes(o.phase) && all(o.left)
    case 'strike': return spot(o.x, o.y) && whole(o.id) && typeof o.out === 'boolean'
  } return false }
  for (const q of v.squads) if (!q || !Object.hasOwn(SQUADS, q.kind) || !at(q) || !order(q.order) || !all(q.yaw, q.high, q.stuck) || !whole(q.goal, q.trade) || q.trade >= n || !Array.isArray(q.way) || !q.way.every(square) || !Array.isArray(q.post) || !spot(q.post[0], q.post[1]) || (q.carries && !(['wood', 'ore'].includes(q.carries.kind) && all(q.carries.n)))) bad('squad')
  for (const b of v.houses) if (!b || !Object.hasOwn(HOUSES, b.kind) || !at(b) || !whole(b.x, b.y) || !all(b.rough) || (b.deposit !== undefined && (!whole(b.deposit) || b.deposit < 0 || b.rough <= 0 || b.done !== 0)) || !(b.done >= 0 && b.done <= 1) || !Array.isArray(b.queue) || b.w !== HOUSES[b.kind].w || b.h !== HOUSES[b.kind].h || b.queue.some(q => !q || !Object.hasOwn(SQUADS, q.kind) || !all(q.left)) || (b.rally && !spot(b.rally[0], b.rally[1]))) bad('building')
  if (v.won === null) for (const side of [0, 1]) if (!v.houses.some(b => b.side === side && b.kind === 'command')) bad('command post')
  const cornerCount = (land.width + 1) * (land.height + 1)
  if (!Object.entries(v.left).every(([k, m]) => square(Number(k)) && all(m)) || !Object.entries(v.moved).every(([k, z]) => whole(Number(k)) && Number(k) >= 0 && Number(k) < cornerCount && all(z))) bad('ground')
  const sides = v.sides.map(p => {
    if (!p || ![p.wood, p.ore, p.fuel].every(k => Number.isFinite(k) && k >= -0.001) || !Array.isArray(p.techs) || p.techs.some(t => !Object.hasOwn(TECHS, t)) || typeof p.seen !== 'string' || !Array.isArray(p.known) || p.known.some(k => !k || !Object.hasOwn(HOUSES, k.kind) || !whole(k.id, k.x, k.y, k.w, k.h)) || (p.study && !(Object.hasOwn(TECHS, p.study.id) && all(p.study.left))) || (p.mind && !Object.hasOwn(MINDS, p.mind.level)) || !p.count || !['made', 'lost', 'beaten', 'razed', 'wood', 'ore', 'fuel'].every(k => all(p.count[k as keyof typeof p.count])) || !all(p.alarm)) return bad('side')
    if (p.mind?.style !== undefined && ![0, 1, 2].includes(p.mind.style)) bad('commander')
    // Old saves counted the opening force in made. Only production counts as training.
    if (p.count.trained === undefined) p.count.trained = Math.max(0, p.count.made - RULES.startSquads.length)
    if (!whole(p.count.trained) || p.count.trained < 0 || p.count.trained > p.count.made) bad('training')
    const seen = new Uint8Array(n); let i = 0; for (const run of p.seen.split(' ')) { if (!run) continue; const k = 'abc'.indexOf(run[0]!), m = parseInt(run.slice(1), 36); if (k < 0 || !(m > 0) || i + m > n) bad('map'); seen.fill(k, i, i += m) } if (i !== n) bad('map')
    return { ...p, seen }
  })
  return { ...v, sides, events: [] } as Battle
}
