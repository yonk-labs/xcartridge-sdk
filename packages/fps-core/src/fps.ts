// First-person shooter rules with no screen, so a flat raycaster and a real 3D view can share them.
// One call to `step` is one tick, meant for 60 a second.
//
// Units: one map cell is 1. x grows right and y grows down the text map. z grows up, 0 is the lowest floor.
// Angles are radians. 0 looks along +x and a positive turn goes right. Times are ticks.
//
// Same world, seed and inputs give the same game in every browser: no clock, no Math.random, and no Math.sin
// or Math.atan2, because engines round those differently.
import { makeRng } from '../../common/src/rng.js'

const PI = Math.PI, TAU = PI * 2, EPS = 1e-6
const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v)), clamp01 = (v: number) => clamp(v, 0, 1)
const length = (x: number, y: number) => Math.sqrt(x * x + y * y)

function sine(a: number) {
  a -= TAU * Math.floor(a / TAU + 0.5)
  if (a > PI / 2) a = PI - a
  else if (a < -PI / 2) a = -PI - a
  const s = a * a
  return a * (1 + s * (-1 / 6 + s * (1 / 120 + s * (-1 / 5040 + s * (1 / 362880 - s / 39916800)))))
}
/** The step of length 1 in the direction of an angle. */
export const facing = (angle: number) => ({ x: sine(angle + PI / 2), y: sine(angle) })
/** The angle of a step, from -PI to PI. */
export function bearing(dx: number, dy: number) {
  if (!dx && !dy) return 0
  const ax = Math.abs(dx), ay = Math.abs(dy)
  let r = Math.min(ax, ay) / Math.max(ax, ay)
  // Halving the angle twice keeps the short series exact enough.
  for (let i = 0; i < 2; i++) r = r / (1 + Math.sqrt(1 + r * r))
  const s = r * r
  let a = 4 * r * (1 + s * (-1 / 3 + s * (1 / 5 + s * (-1 / 7 + s / 9))))
  if (ay > ax) a = PI / 2 - a
  if (dx < 0) a = PI - a
  return dy < 0 ? -a : a
}
/** The shortest turn from one angle to another, from -PI to PI. */
export const turnTo = (from: number, to: number) => { const d = to - from; return d - TAU * Math.floor(d / TAU + 0.5) }

// ---- The map ----

/** What one letter of a text map stands for. `thing` is anything that stands on the floor. */
export type Mark = { wall?: string; door?: string; key?: string; thing?: string }
export type Thing = { kind: string; x: number; y: number }
export type FpsMap = {
  width: number; height: number
  /** Per cell, row by row: the name of its wall, or ''. */
  walls: string[]
  /** Per cell: the height of its floor, in the middle where it slopes. */
  floors: number[]
  /** For ground with hills: four heights for each cell, at its corners, going round from the lowest x and y by the highest y first. Cells that share
   *  their corners make one slope, which is walked up and down. Where they differ there is a bank or an edge. Up to 0.7 in one cell can be walked. */
  slopes?: number[]
  /** A door fills its cell. `key` names the key it needs, or ''. */
  doors: { cell: number; kind: string; key: string }[]
  things: Thing[]
}

/** Reads a map from rows of text. `.` and space are bare floor and `legend` explains every other letter. `heights` is a
 *  second drawing of the same size with one digit per cell, times `unit`. Throws on a hole in the outer wall. */
export function makeMap(source: { rows: readonly string[]; legend: Record<string, Mark>; heights?: readonly string[]; unit?: number }): FpsMap {
  const { rows, legend, heights, unit = 0.25 } = source
  const height = rows.length, width = rows[0]?.length ?? 0
  if (!width || [...rows, ...(heights ?? [])].some(r => r.length !== width) || (heights && heights.length !== height)) throw Error('Map rows must have the same length')
  const map: FpsMap = { width, height, walls: [], floors: [], doors: [], things: [] }
  rows.forEach((row, y) => [...row].forEach((letter, x) => {
    const mark = letter === '.' || letter === ' ' ? {} : Object.hasOwn(legend, letter) ? legend[letter] : undefined
    if (!mark) throw Error(`Unknown map letter ${letter} at ${x},${y}`)
    const edge = !x || !y || x === width - 1 || y === height - 1, level = heights ? Number(heights[y][x]) : 0
    if (edge && !mark.wall) throw Error(`The outer wall is open at ${x},${y}`)
    if (!Number.isInteger(level)) throw Error(`Bad height at ${x},${y}`)
    map.walls.push(mark.wall ?? '')
    map.floors.push(level * unit)
    if (mark.door) map.doors.push({ cell: y * width + x, kind: mark.door, key: mark.key ?? '' })
    if (mark.thing) map.things.push({ kind: mark.thing, x: x + 0.5, y: y + 0.5 })
  }))
  return map
}

// ---- What a game defines ----

export type Gun = {
  damage: number
  /** Ticks between two shots. */
  wait: number
  /** Shots per pull, for a spread gun. */
  pellets?: number
  /** Widest miss in radians, to each side. */
  spread?: number
  /** Extra spread per shot when fired without a break. It fades in half a second. */
  kick?: number
  range?: number
  /** A flying shot with this speed per tick. Without it the shot lands at once. */
  speed?: number
  /** A flying shot bursts and hits everything this close. */
  splash?: number
  /** The store it uses, one per pull. Without it the gun never runs dry. */
  ammo?: string
  /** Pulls before a reload, and the ticks a reload takes. */
  clip?: number
  reload?: number
}
/** rush: runs up and strikes. shoot: keeps its distance and fires slow bolts. lob: marks the floor, then it bursts.
 *  brute: marks a lane, then charges down it. */
export type Role = 'rush' | 'shoot' | 'lob' | 'brute'
export type FoeKind = {
  role: Role
  hp: number; damage: number
  speed: number
  radius: number; tall: number
  /** Attacks from this close, in cells. For a brute it is also the length of the lane. */
  range: number
  /** Ticks of warning before an attack, then ticks until the next one can start. */
  windup: number; rest: number
  /** Up to this many ticks more before the next attack, never the same twice, so a group does not keep time. */
  spread?: number
  /** shoot and lob: the distance it likes to keep. */
  keep?: number
  /** Speed of a bolt or a charge per tick. */
  shotSpeed?: number
  /** shoot and lob: how many at once. */
  count?: number
  /** Radius of a burst, or half the width of a lane. */
  area?: number
  /** lob: ticks between the floor mark and the burst. */
  flight?: number
  /** Notices the player this far away. */
  sight?: number
  /** shoot: how far up or down its shots stray, in radians. Somebody standing is hit all the same. Low and far away, most of them
   *  miss. A shot at somebody covered goes straight into what covers them. */
  sway?: number
  /** lob: throws at a player who is down behind something low, so nobody can wait there for long. */
  over?: boolean
  /** shoot and lob: fights from behind low things. It runs there, stays down, comes up to attack with the usual warning, and goes down again.
   *  It leaves when the player gets round the side, when a burst lands close by, and after `stay` ticks. A near miss keeps it down a while.
   *  `tall` is its height when it is down. */
  cover?: { tall: number; stay: number }
  /** Changes as it breaks down, from the highest `below` (share of hp left) to the lowest. */
  phases?: ({ below: number } & Partial<Omit<FoeKind, 'hp' | 'phases' | 'radius' | 'tall'>>)[]
}
export type ItemKind = { heal?: number; ammo?: Record<string, number>; key?: string; gun?: string }
export type Stats = {
  hp: number; speed: number; radius: number; tall: number; eye: number
  /** The highest step it can walk up. */
  step: number
  /** What the player carries at the start, and the most of each store. */
  guns: string[]; ammo: Record<string, number>; most: Record<string, number>
  // Four moves a game may give the player. A move that is left out does nothing.
  /** How many times faster running is than walking. Only ahead, and never while firing. */
  run?: number
  /** Kneeling: the size then, and the share of the walking speed. Furniture and fences give cover, shots spread less, and foes who have
   *  not noticed anybody notice later. With `peek`, firing shows the head for that many ticks, and foes aim at it. */
  crouch?: { tall: number; eye: number; speed: number; peek?: number }
  /** Lying down, for a player who can kneel. Low things hide all of it, shots spread least, and foes notice latest. It takes `rise` ticks to get
   *  up on the knees again, and nobody can dodge, run or kick before that. With `long`, the length of the body that has to fit behind the eyes, a
   *  press where there is no room only kneels, with the event `cramped`. For games that show the player from outside. */
  prone?: { tall: number; eye: number; speed: number; rise: number; long?: number }
  /** A quick dash for `ticks`. Nothing hurts during the first `safe` of them, and `rest` ticks later it can be done again. `speed` is cells per tick. */
  dodge?: { ticks: number; safe: number; speed: number; rest: number }
  /** A kick at whoever stands in front, no further than `reach` from the edge of their body. It costs no ammunition, throws them back `push`
   *  cells and breaks off their attack, but not a brute's, and nobody's twice in a row. `wait` is the ticks between two kicks. */
  kick?: { damage: number; reach: number; push: number; wait: number }
}
export type World = { map: FpsMap; guns: Record<string, Gun>; foes: Record<string, FoeKind>; items: Record<string, ItemKind>; player: Stats
  /** Ticks between one foe that starts an attack and the next one. Without it a group that wakes together strikes together. */
  turns?: number
}

/** Checks a game's data and puts it together. Things on the map that are foes or items are placed by `createState`. */
export function makeWorld(world: Omit<World, 'player'> & { player?: Partial<Stats> }): World {
  const player = { hp: 100, speed: 0.058, radius: 0.24, tall: 0.75, eye: 0.55, step: 0.3, guns: Object.keys(world.guns).slice(0, 1), ammo: {}, most: {}, ...world.player }
  const need = (ok: unknown, what: string) => { if (!ok) throw Error('Bad FPS data: ' + what) }
  need(world.map.things.filter(t => t.kind === 'start').length === 1, 'a map needs one start')
  need(player.guns.length && player.guns.every(g => Object.hasOwn(world.guns, g)), 'unknown starting gun')
  for (const [name, g] of Object.entries(world.guns)) need(g.damage > 0 && g.wait > 0 && !g.clip === !g.reload && !(g.splash && !g.speed), 'gun ' + name)
  for (const [name, f] of Object.entries(world.foes)) {
    need(f.hp > 0 && f.speed >= 0 && f.radius > 0 && f.radius < 0.5 && f.tall > 0 && f.windup > 0 && (f.spread ?? 0) >= 0, 'foe ' + name)
    for (const p of [f, ...(f.phases ?? []).map(p => ({ ...f, ...p }))]) need(p.role === 'rush' || (p.role === 'lob' ? p.area! > 0 && p.flight! > 0 : p.shotSpeed! > 0) && (p.role !== 'brute' || p.area! > 0) && (p.sway ?? 0) >= 0 && (!p.cover || p.cover.tall > 0 && p.cover.tall < p.tall && p.cover.stay > 0), 'foe ' + name)
  }
  for (const [name, i] of Object.entries(world.items)) need(!i.gun || Object.hasOwn(world.guns, i.gun), 'item ' + name)
  need((world.turns ?? 0) >= 0, 'turns')
  const { run, crouch, prone, dodge, kick } = player
  need(run === undefined || run >= 1, 'player run')
  need(!crouch || crouch.tall > 0 && crouch.eye > 0 && crouch.eye <= player.eye && crouch.speed > 0 && (crouch.peek ?? 0) >= 0, 'player crouch')
  need(!prone || crouch && prone.tall > 0 && prone.tall < crouch.tall && prone.eye > 0 && prone.eye < crouch.eye && prone.speed > 0 && prone.rise > 0 && (prone.long ?? 0) >= 0, 'player prone')
  need(!dodge || dodge.ticks > 0 && dodge.safe >= 0 && dodge.safe <= dodge.ticks && dodge.speed > 0 && dodge.rest >= 0, 'player dodge')
  need(!kick || kick.damage >= 0 && kick.reach > 0 && kick.push >= 0 && kick.wait > LAND, 'player kick')
  return { ...world, player }
}

// ---- The state: plain JSON ----

export type Player = {
  x: number; y: number; z: number; vx: number; vy: number; vz: number
  yaw: number; pitch: number
  hp: number; keys: string[]; guns: string[]; gun: string
  ammo: Record<string, number>
  /** Pulls left in each clip. */
  clip: Record<string, number>
  /** The tick the gun can fire again, and the tick a reload ends (0 when there is none). */
  ready: number; reload: number
  /** Extra spread from firing without a break. */
  kick: number
  /** Aim help in radians: a shot this close to a foe is turned to it. */
  aid: number
  /** Running now. */
  fast?: boolean
  /** Kneeling, or on the way down, and how far down: 0 is standing, 1 is kneeling and 2 is lying down. */
  duck?: boolean; low?: number
  /** Lying down, or on the way there. */
  flat?: boolean
  /** The first tick the head is hidden again after firing over cover. */
  peek?: number
  /** The dodge: ticks left, ticks that nothing hurts, ticks until the next one, and the way it goes. */
  dash?: { left: number; safe: number; rest: number; x: number; y: number }
  /** The tick the last kick began. It lands a tenth of a second later. */
  boot?: number
}
export type FoeMode = 'asleep' | 'walk' | 'windup' | 'charge' | 'broken'
export type Foe = {
  id: number; kind: string; x: number; y: number; z: number; yaw: number; hp: number
  mode: FoeMode
  /** When this mode ends, for windup and charge. */
  until: number
  /** The first tick it may attack again. */
  ready: number
  sees: boolean; phase: number
  /** Flying back from a kick, in cells per tick. */
  push?: { x: number; y: number }
  /** The first tick a kick can throw it back again. */
  firm?: number
  // Only for those who use cover.
  /** How far down it is, from 0 to 1. */
  low?: number
  /** Where its cover is, the tick it goes somewhere else, and since when the cover is no good, if it is not. */
  spot?: { x: number; y: number; until: number; bad?: number }
  /** The first tick it looks for cover again, and the first tick a near miss can keep it down again. */
  wary?: number; shy?: number
  /** The place it left last, so that it goes somewhere else. */
  left?: { x: number; y: number }
}
export type Shot = { x: number; y: number; z: number; vx: number; vy: number; vz: number; by: string; mine: boolean; damage: number; splash: number; life: number }
/** A place on the floor that is about to hurt. A `lane` runs from x, y to x2, y2. Draw it with radius `r`: nobody
 *  whose middle is outside is ever hit. `from` is where it was thrown, so an arc can be drawn. */
export type FloorMark = { kind: 'burst' | 'lane'; x: number; y: number; z: number; x2: number; y2: number; r: number; born: number; due: number; damage: number; foe: number; hit: boolean; from: { x: number; y: number; z: number } }
export type FpsEvent = {
  type: 'shot' | 'hit' | 'break' | 'hurt' | 'pick' | 'door' | 'locked' | 'empty' | 'reload' | 'wake' | 'windup' | 'attack' | 'burst' | 'phase' | 'spark' | 'die' | 'dodge' | 'dodged' | 'kick' | 'pin' | 'cramped'
  kind?: string; x: number; y: number; z: number; amount?: number; foe?: number
}
export type FpsState = {
  t: number; rng: number
  player: Player
  foes: Foe[]; shots: Shot[]; marks: FloorMark[]
  items: Thing[]
  /** Per door: 0 is shut, 1 is open. It blocks until it is fully open, and then it stays open. */
  doors: number[]
  /** The automap: one letter per cell, 1 for a cell the player has seen. */
  seen: string
  nextId: number
  /** What happened in the last step only. */
  events: FpsEvent[]
}
/** One tick of play. x is right and y is forward, each -1 to 1. `turn` and `look` are radians, right and up. */
export type FpsInput = { x?: number; y?: number; turn?: number; look?: number; fire?: boolean; reload?: boolean; gun?: string
  /** Held. */
  run?: boolean
  /** For one tick each: kneel or stand up, lie down or stand up, dodge the way the player walks (backwards when standing), and kick. */
  crouch?: boolean; prone?: boolean; dodge?: boolean; kick?: boolean }

const cellAt = (map: FpsMap, x: number, y: number) => Math.floor(y) * map.width + Math.floor(x)
/** The height of the ground at a point. */
export const floorAt = (map: FpsMap, x: number, y: number) => heightIn(map, cellAt(map, x, y), x - Math.floor(x), y - Math.floor(y))
/** The same inside one cell, 0 to 1 along it both ways. Its two halves meet on the line between the first corner and the third. */
function heightIn(map: FpsMap, cell: number, u: number, v: number) {
  if (!map.slopes) return map.floors[cell]
  const i = cell * 4, [a, b, c, d] = [map.slopes[i], map.slopes[i + 1], map.slopes[i + 2], map.slopes[i + 3]]
  return a * (1 - Math.max(u, v)) + c * Math.min(u, v) + (u > v ? d * (u - v) : b * (v - u))
}
// The corners two neighbours share: of the first, of the second, of the first, of the second.
const RIGHT = [3, 0, 2, 1], LEFT = [0, 3, 1, 2], DOWN = [1, 0, 2, 3], UP = [0, 1, 3, 2]
/** How much higher the floor is on the other side of the line between two cells, where it is highest. */
function rise(map: FpsMap, from: number, to: number) {
  const { slopes: h, width } = map, way = to - from
  if (!h) return map.floors[to] - map.floors[from]
  const side = way === 1 ? RIGHT : way === -1 ? LEFT : way === width ? DOWN : way === -width ? UP : null
  // Across a corner. Whoever asks looks at the two cells beside it as well.
  return side ? Math.max(h[to * 4 + side[1]] - h[from * 4 + side[0]], h[to * 4 + side[3]] - h[from * 4 + side[2]]) : 0
}
// Doors by cell. A map never changes, so this is worked out once.
const doorCells = new WeakMap<FpsMap, Map<number, number>>()
function doorAt(map: FpsMap, cell: number) {
  let doors = doorCells.get(map)
  if (!doors) doorCells.set(map, doors = new Map(map.doors.map((d, i) => [d.cell, i])))
  return doors.get(cell) ?? -1
}
/** True when a wall or a door that is not fully open fills the cell. */
export function solid(world: World, s: { doors: number[] }, cell: number) {
  if (world.map.walls[cell]) return true
  const door = doorAt(world.map, cell)
  return door >= 0 && s.doors[door] < 1
}

/** A new game on a map. `carry` brings health, tools and stores from the last level. Keys never carry over. */
export function createState(world: World, seed: number, carry: Partial<Pick<Player, 'hp' | 'guns' | 'gun' | 'ammo' | 'clip' | 'aid' | 'yaw'>> = {}): FpsState {
  const { map, player: stats } = world, start = map.things.find(t => t.kind === 'start')!
  const s: FpsState = {
    t: 0, rng: seed >>> 0,
    player: {
      x: start.x, y: start.y, z: floorAt(map, start.x, start.y), vx: 0, vy: 0, vz: 0, yaw: 0, pitch: 0,
      hp: stats.hp, keys: [], guns: [...stats.guns], gun: stats.guns[0], ammo: { ...stats.ammo },
      clip: {}, ready: 0, reload: 0, kick: 0, aid: 0, ...structuredClone(carry),
    },
    foes: [], shots: [], marks: [], items: [], doors: map.doors.map(() => 0), seen: '0'.repeat(map.walls.length), nextId: 1, events: [],
  }
  for (const [name, gun] of Object.entries(world.guns)) if (gun.clip) s.player.clip[name] ??= gun.clip
  for (const t of map.things) {
    if (Object.hasOwn(world.foes, t.kind)) addFoe(world, s, t.kind, t.x, t.y)
    if (Object.hasOwn(world.items, t.kind)) s.items.push({ kind: t.kind, x: t.x, y: t.y })
  }
  return s
}

/** Puts a foe on the map and returns it. It sleeps until it notices the player, unless `awake`. */
export function addFoe(world: World, s: FpsState, kind: string, x: number, y: number, awake = false): Foe {
  const foe: Foe = { id: s.nextId++, kind, x, y, z: floorAt(world.map, x, y), yaw: bearing(s.player.x - x, s.player.y - y),
    hp: world.foes[kind].hp, mode: awake ? 'walk' : 'asleep', until: 0, ready: s.t + 30, sees: false, phase: 0 }
  s.foes.push(foe)
  return foe
}

/** Clears what is already on its way: bolts, floor marks and started attacks, and holds every foe's next attack for `rest`
 * ticks. Call it on a copy from a checkpoint, or a retry replays the attack that was in the air when it was taken. */
export function calm(s: FpsState, rest = 60): FpsState {
  s.shots = []; s.marks = []
  for (const f of s.foes) {
    if (f.mode === 'windup' || f.mode === 'charge') f.mode = 'walk'
    f.ready = Math.max(f.ready, s.t + rest)
  }
  return s
}

/** What a foe can do right now, with its phase applied. */
export function foeKind(world: World, foe: Foe): FoeKind {
  const kind = world.foes[foe.kind]
  return foe.phase && kind.phases ? { ...kind, ...kind.phases[foe.phase - 1] } : kind
}

// ---- Sight and shots ----

export type Point = { x: number; y: number; z: number }
export type Hit = Point & {
  /** Share of the way from start to end, 1 when nothing was in the way. */
  at: number
  what: 'wall' | 'door' | 'floor' | null
  cell: number
}
/** Follows a straight line through walls, shut doors and floors, and says where it stops. There are no ceilings. */
export function trace(world: World, s: { doors: number[] }, from: Point, to: Point): Hit {
  const { map } = world, dx = to.x - from.x, dy = to.y - from.y, dz = to.z - from.z
  const sx = dx > 0 ? 1 : -1, sy = dy > 0 ? 1 : -1
  let x = Math.floor(from.x), y = Math.floor(from.y), at = 0
  let nextX = dx ? (x + (dx > 0 ? 1 : 0) - from.x) / dx : Infinity, nextY = dy ? (y + (dy > 0 ? 1 : 0) - from.y) / dy : Infinity
  const stop = (at: number, what: Hit['what'], cell: number): Hit => ({ x: from.x + dx * at, y: from.y + dy * at, z: from.z + dz * at, at, what, cell })
  for (;;) {
    const cell = y * map.width + x
    if (x < 0 || y < 0 || x >= map.width || y >= map.height) return stop(at, 'wall', -1)
    if (solid(world, s, cell)) return stop(at, map.walls[cell] ? 'wall' : 'door', cell)
    const floor = map.floors[cell], leave = Math.min(1, nextX, nextY)
    if (map.slopes) {
      // Over each half of the cell the ground is flat but tilted, so looking at the ends and where the line crosses from one half to the other is enough.
      const over = (t: number) => from.z + dz * t - heightIn(map, cell, clamp01(from.x + dx * t - x), clamp01(from.y + dy * t - y)), cross = (from.y - y - from.x + x) / (dx - dy)
      let t = at, high = over(at)
      if (high < -EPS) return stop(at, 'floor', cell)
      for (const end of cross > at && cross < leave ? [cross, leave] : [leave]) {
        const next = over(end)
        if (next < -EPS) return stop(t + (end - t) * Math.max(0, high) / (Math.max(0, high) - next), 'floor', cell)
        t = end; high = next
      }
    } else {
      if (from.z + dz * at < floor - EPS) return stop(at, 'floor', cell)
      if (from.z + dz * leave < floor - EPS) return stop((floor - from.z) / dz, 'floor', cell)
    }
    if (leave >= 1) return stop(1, null, cell)
    at = leave
    if (nextX < nextY) { x += sx; nextX += sx / dx } else { y += sy; nextY += sy / dy }
  }
}
/** True when nothing solid is between two points. This is the test for sight, for shots and for bursts. */
export const clearLine = (world: World, s: { doors: number[] }, from: Point, to: Point) => trace(world, s, from, to).what === null
/** How tall the player is now and how high the eyes are: less while kneeling, least while lying down. */
export function stature(world: World, p: Player) {
  const { tall, eye, crouch, prone } = world.player, low = crouch ? p.low ?? 0 : 0
  if (low > 1 && prone) return { tall: crouch!.tall + (prone.tall - crouch!.tall) * (low - 1), eye: crouch!.eye + (prone.eye - crouch!.eye) * (low - 1) }
  return low ? { tall: tall + (crouch!.tall - tall) * low, eye: eye + (crouch!.eye - eye) * low } : { tall, eye }
}
/** Where the player's eyes are. */
export const eyes = (world: World, p: Player): Point => ({ x: p.x, y: p.y, z: p.z + stature(world, p).eye })
const tallOf = (world: World, f: Foe) => { const { tall, cover } = world.foes[f.kind]; return f.low && cover ? tall + (cover.tall - tall) * f.low : tall }
const middle = (world: World, f: Foe): Point => ({ x: f.x, y: f.y, z: f.z + tallOf(world, f) / 2 })
/** Where a foe looks and shoots from. One who is down comes up for that. */
const gunOf = (world: World, f: Foe): Point => ({ x: f.x, y: f.y, z: f.z + world.foes[f.kind].tall / 2 })
/** The part of the player that foes look for and aim at: the chest, or the head of somebody who fires over cover. */
const markOf = (world: World, s: FpsState): Point => { const p = s.player, { tall, eye } = stature(world, p); return { x: p.x, y: p.y, z: p.z + (p.low && s.t < (p.peek ?? 0) ? eye : tall * 0.6) } }

/** Is the player covered from this foe, or from any point? `open` means nothing is in the way. `low` means that something low hides them as long as
 *  they stay down. `wall` hides them standing too. Foes see by the same line, and it stops their shots, so what a screen says here is what happens. */
export function coverFrom(world: World, s: FpsState, from: Foe | Point): 'open' | 'low' | 'wall' {
  const p = s.player, eye = 'kind' in from ? gunOf(world, from) : from
  return clearLine(world, s, eye, markOf(world, s)) ? 'open' : clearLine(world, s, eye, { x: p.x, y: p.y, z: p.z + world.player.tall * 0.6 }) ? 'low' : 'wall'
}
/** Where the legs of somebody who lies here with their eyes to `yaw` have the most room: how far to turn them from straight behind, and how far it
 *  is free that way, up to 2. */
export function lieRoom(world: World, s: { doors: number[]; player: Player }, yaw: number, at: Point = s.player): { turn: number; far: number } {
  let best = { turn: 0, far: 0 }, most = -9
  for (const turn of [0, 0.35, -0.35, 0.7, -0.7, 1.05, -1.05]) {
    const way = facing(yaw + turn), low = { x: at.x, y: at.y, z: at.z + 0.2 }, end = trace(world, s, low, { x: at.x - way.x * 2, y: at.y - way.y * 2, z: low.z })
    const far = length(end.x - at.x, end.y - at.y), worth = Math.min(far, 1.6) - Math.abs(turn) * 0.3
    if (worth > most) { most = worth; best = { turn, far } }
  }
  return best
}
/** The worst answer of all who are awake and shoot, for the screen: `open` as soon as one of them has a clear line. `null` when nobody shoots. */
export function coverNow(world: World, s: FpsState): 'open' | 'low' | 'wall' | null {
  let worst: 'low' | 'wall' | null = null
  for (const f of s.foes) {
    const kind = foeKind(world, f)
    if (kind.role !== 'shoot' || f.mode === 'asleep' || f.mode === 'broken' || length(f.x - s.player.x, f.y - s.player.y) > kind.range) continue
    const now = coverFrom(world, s, f)
    if (now === 'open') return now
    if (now === 'low' || !worst) worst = now
  }
  return worst
}
/** Whether something low right in front stops the player's own shot, which would pass if they stood up. The screen should say so. */
export function shotBlocked(world: World, s: FpsState): boolean {
  const p = s.player, { yaw, pitch } = aimHelp(world, s), way = facing(yaw), tilt = facing(pitch), rise = tilt.y / tilt.x * 1.6
  const stops = (z: number) => { const hit = trace(world, s, { x: p.x, y: p.y, z }, { x: p.x + way.x * 1.6, y: p.y + way.y * 1.6, z: z + rise }); return hit.what !== null && (hit.what !== 'floor' || world.map.floors[hit.cell]! > p.z + world.player.step) }
  return !!p.low && stops(eyes(world, p).z) && !stops(p.z + world.player.eye)
}
/** Whether a foe is down behind something low: the player sees where it would stand, but shots do not reach the middle of it. */
export const foeInCover = (world: World, s: FpsState, f: Foe) => { const eye = eyes(world, s.player); return !!f.low && f.mode !== 'broken' && !clearLine(world, s, eye, middle(world, f)) && clearLine(world, s, eye, { x: f.x, y: f.y, z: f.z + world.foes[f.kind].tall * 0.9 }) }

/** The direction a shot takes after aim help. With `aid` 0, or when already on a foe, it is the player's own aim. */
export function aimHelp(world: World, s: FpsState, aid = s.player.aid): { yaw: number; pitch: number; foe: number } {
  const p = s.player, eye = eyes(world, p)
  let best = { yaw: p.yaw, pitch: p.pitch, foe: 0 }, least = Math.max(aid, 0) + EPS
  for (const f of s.foes) {
    if (f.mode === 'broken') continue
    const kind = world.foes[f.kind], tall = tallOf(world, f), to = middle(world, f), away = length(to.x - eye.x, to.y - eye.y)
    if (away < EPS) continue
    // How far the aim is outside the foe's outline, sideways and up or down.
    const yaw = bearing(to.x - eye.x, to.y - eye.y), side = Math.max(0, Math.abs(turnTo(p.yaw, yaw)) - bearing(away, kind.radius))
    if (side > least) continue
    const high = bearing(away, f.z + tall - eye.z), low = bearing(away, f.z - eye.z)
    const off = length(side, Math.max(0, p.pitch - high, low - p.pitch))
    if (off < least && clearLine(world, s, eye, to)) {
      least = off
      best = off ? { yaw, pitch: clamp(p.pitch, low + (high - low) * 0.25, low + (high - low) * 0.75), foe: f.id } : { yaw: p.yaw, pitch: p.pitch, foe: f.id }
    }
  }
  return best
}

/** True when the middle of a body is inside a floor mark, at about its height, with no wall between. */
export function inMark(world: World, s: { doors: number[] }, mark: Pick<FloorMark, 'x' | 'y' | 'z' | 'x2' | 'y2' | 'r'>, body: Point) {
  const dx = mark.x2 - mark.x, dy = mark.y2 - mark.y, span = dx * dx + dy * dy
  const at = span ? clamp(((body.x - mark.x) * dx + (body.y - mark.y) * dy) / span, 0, 1) : 0
  const x = mark.x + dx * at, y = mark.y + dy * at
  if (length(body.x - x, body.y - y) > mark.r || Math.abs(body.z - mark.z) > 1) return false
  return clearLine(world, s, { x, y, z: mark.z + 0.3 }, { x: body.x, y: body.y, z: body.z + 0.3 })
}

// ---- Walking ----

type Mover = { x: number; y: number; z: number }
/** How high a cell is where it comes closest to a point. */
const closest = (map: FpsMap, cx: number, cy: number, x: number, y: number) => heightIn(map, cy * map.width + cx, clamp01(x - cx), clamp01(y - cy))
function fits(world: World, s: { doors: number[] }, x: number, y: number, z: number, radius: number) {
  const { map, player } = world
  for (let cy = Math.floor(y - radius); cy <= Math.floor(y + radius); cy++)
    for (let cx = Math.floor(x - radius); cx <= Math.floor(x + radius); cx++) {
      const cell = cy * map.width + cx
      if (solid(world, s, cell) || closest(map, cx, cy, x, y) > z + player.step + EPS) return false
    }
  return true
}
function ground(world: World, b: Mover, radius: number) {
  const { map } = world, mx = Math.floor(b.x), my = Math.floor(b.y)
  let high = floorAt(map, b.x, b.y)
  for (let cy = Math.floor(b.y - radius); cy <= Math.floor(b.y + radius); cy++)
    for (let cx = Math.floor(b.x - radius); cx <= Math.floor(b.x + radius); cx++) {
      // On a slope the next cell only counts where it stands up as an edge. Else everybody would bob over every line.
      const near = closest(map, cx, cy, b.x, b.y)
      if (!map.slopes || near > heightIn(map, my * map.width + mx, clamp01(Math.max(cx, Math.min(cx + 1, b.x)) - mx), clamp01(Math.max(cy, Math.min(cy + 1, b.y)) - my)) + EPS) high = Math.max(high, near)
    }
  return high
}
/** Moves a body and slides it along whatever it meets. Steps up to `world.player.step` are walked up. */
export function slide(world: World, s: { doors: number[] }, b: Mover, dx: number, dy: number, radius: number) {
  const parts = Math.max(1, Math.ceil(Math.max(Math.abs(dx), Math.abs(dy)) / (radius * 0.9)))
  for (let i = 0; i < parts; i++) {
    if (dx && fits(world, s, b.x + dx / parts, b.y, b.z, radius)) b.x += dx / parts
    if (dy && fits(world, s, b.x, b.y + dy / parts, b.z, radius)) b.y += dy / parts
    b.z = Math.max(b.z, ground(world, b, radius))
  }
}

const fields = new WeakMap<World, { key: string; field: number[] }[]>()
/** Steps from every cell to the one at x, y, going round walls, shut doors and floors too high to climb. -1 means no way.
 *  Walk to the neighbour with the lowest number to get there. */
export function walkField(world: World, s: { doors: number[] }, x: number, y: number): readonly number[] {
  const { map, player } = world, goal = cellAt(map, x, y)
  // Only a memory of earlier answers: it can never change one.
  const known = fields.get(world) ?? []
  const key = goal + ':' + s.doors.map(d => +(d >= 1)).join('')
  const old = known.find(k => k.key === key)
  if (old) return old.field
  const field = Array<number>(map.walls.length).fill(-1), queue = [goal]
  field[goal] = 0
  for (let i = 0; i < queue.length; i++) {
    const cell = queue[i]
    for (const next of [cell - 1, cell + 1, cell - map.width, cell + map.width])
      if (field[next] === -1 && !solid(world, s, next) && rise(map, next, cell) <= player.step + EPS) { field[next] = field[cell] + 1; queue.push(next) }
  }
  fields.set(world, [{ key, field }, ...known.slice(0, 15)])
  return field
}
/** The direction to walk from x, y down a `walkField`, or null when it is reached or there is no way. */
export function walkStep(world: World, s: { doors: number[] }, field: readonly number[], x: number, y: number) {
  const { map, player } = world, cx = Math.floor(x), cy = Math.floor(y), here = cy * map.width + cx
  let best = here
  if (field[here] <= 0) return null
  const open = (cell: number, from: number) => field[cell] >= 0 && !solid(world, s, cell) && rise(map, from, cell) <= player.step + EPS
  for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]]) {
    const cell = here + dx + dy * map.width
    if (field[cell] >= field[best] || !open(cell, here)) continue
    if (dx && dy && !(open(here + dx, here) && open(here + dy * map.width, here) && open(cell, here + dx) && open(cell, here + dy * map.width))) continue
    best = cell
  }
  const dx = best % map.width + 0.5 - x, dy = Math.floor(best / map.width) + 0.5 - y, far = length(dx, dy) || 1
  return best === here ? null : { x: dx / far, y: dy / far }
}

/** A free spot from `min` to `max` steps of walking away that the player cannot see, or null. For foes that arrive late:
 *  near enough to matter, never popping up in view. Uses the seeded luck of the state. */
export function hiddenSpot(world: World, s: FpsState, min = 4, max = 9): { x: number; y: number } | null {
  const p = s.player, field = walkField(world, s, p.x, p.y), spots: { x: number; y: number }[] = []
  field.forEach((steps, cell) => {
    if (steps < min || steps > max) return
    const x = cell % world.map.width + 0.5, y = Math.floor(cell / world.map.width) + 0.5, z = world.map.floors[cell]
    if (s.foes.some(f => f.mode !== 'broken' && length(f.x - x, f.y - y) < 0.8)) return
    if (![0.1, 1].some(h => clearLine(world, s, eyes(world, p), { x, y, z: z + h }))) spots.push({ x, y })
  })
  return spots.length ? spots[Math.floor(draw(s) * spots.length)] : null
}

/** The nearest good place to hide from `from`: something low stands between, so that the height `down` is hidden there and the height `up` is not.
 *  It is within `steps` of walking from `at`, no closer to `from` than `near` and no further than `far`. Null when there is none. */
export function coverSpot(world: World, s: FpsState, at: { x: number; y: number }, from: Point, { down, up, steps = 9, near = 3, far = 14, keep = 6, radius = 0.3, taken = [] }: { down: number; up: number; steps?: number; near?: number; far?: number
  /** The distance to `from` it likes best, the radius of the body, and places that are somebody else's. */
  keep?: number; radius?: number; taken?: { x: number; y: number }[] }): { x: number; y: number } | null {
  const { map } = world, field = walkField(world, s, at.x, at.y), cx = Math.floor(at.x), cy = Math.floor(at.y)
  let best: { x: number; y: number } | null = null, least = Infinity
  for (let y = Math.max(1, cy - steps); y <= Math.min(map.height - 2, cy + steps); y++) for (let x = Math.max(1, cx - steps); x <= Math.min(map.width - 2, cx + steps); x++) {
    const cell = y * map.width + x, walk = field[cell], floor = map.floors[cell]
    if (walk < 0 || walk > steps) continue
    const away = length(x + 0.5 - from.x, y + 0.5 - from.y), cost = walk + Math.abs(away - keep) * 0.8
    if (away < near || away > far || cost >= least || taken.some(t => length(t.x - x - 0.5, t.y - y - 0.5) < 1.2)) continue
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const lip = map.floors[cell + dx + dy * map.width] - floor
      // Low enough to fire over, too high to step on, and on the side that counts.
      if (lip <= world.player.step || lip >= up || solid(world, s, cell + dx + dy * map.width) || dx * (from.x - x - 0.5) + dy * (from.y - y - 0.5) < 0.5 * away) continue
      // Close up against it.
      const spot = { x: x + 0.5 + dx * (0.48 - radius), y: y + 0.5 + dy * (0.48 - radius) }
      const z = floorAt(map, spot.x, spot.y)
      if (clearLine(world, s, from, { ...spot, z: z + down }) || !clearLine(world, s, from, { ...spot, z: z + up })) continue
      best = spot; least = cost
      break
    }
  }
  return best
}

/** Walks a whole map the way a player can: through open floor, up steps, and through locked doors once their key is
 *  reached. `cells` says which cells can be stood on, `keys` the order keys come in, and `missed` lists things out of reach. */
export function explore(world: World): { cells: boolean[]; keys: string[]; missed: Thing[] } {
  const { map } = world, start = map.things.find(t => t.kind === 'start')!, keys: string[] = []
  let cells: boolean[] = []
  for (;;) {
    const s = { doors: map.doors.map(d => (!d.key || keys.includes(d.key) ? 1 : 0)) }, queue = [cellAt(map, start.x, start.y)]
    cells = map.walls.map(() => false)
    cells[queue[0]] = true
    for (let i = 0; i < queue.length; i++) for (const next of [queue[i] - 1, queue[i] + 1, queue[i] - map.width, queue[i] + map.width])
      if (!cells[next] && !solid(world, s, next) && rise(map, queue[i], next) <= world.player.step + EPS) { cells[next] = true; queue.push(next) }
    const found = map.things.filter(t => cells[cellAt(map, t.x, t.y)] && Object.hasOwn(world.items, t.kind)).map(t => world.items[t.kind].key)
      .find(key => key && !keys.includes(key))
    if (!found) return { cells, keys, missed: map.things.filter(t => !cells[cellAt(map, t.x, t.y)]) }
    keys.push(found)
  }
}

// ---- One tick ----

function draw(s: FpsState) {
  const rng = makeRng(s.rng), n = rng()
  s.rng = rng.state()
  return n
}
const note = (s: FpsState, type: FpsEvent['type'], at: Point, more: Partial<FpsEvent> = {}) => { s.events.push({ type, x: at.x, y: at.y, z: at.z, ...more }) }

function hurtPlayer(s: FpsState, amount: number, from: Point, kind: string) {
  const p = s.player
  if (p.hp <= 0) return
  if (p.dash?.safe) return note(s, 'dodged', from, { kind })
  p.hp = Math.max(0, p.hp - amount)
  note(s, 'hurt', from, { amount, kind })
  if (!p.hp) note(s, 'die', p, { kind })
}
function hurtFoe(world: World, s: FpsState, f: Foe, amount: number) {
  if (f.mode === 'broken') return
  const kind = world.foes[f.kind], at = middle(world, f)
  f.hp = Math.max(0, f.hp - amount)
  note(s, 'hit', at, { kind: f.kind, amount, foe: f.id })
  if (!f.hp) {
    f.mode = 'broken'
    // Its lane goes with it. A burst already in the air still lands.
    s.marks = s.marks.filter(m => m.kind !== 'lane' || m.foe !== f.id)
    note(s, 'break', at, { kind: f.kind, foe: f.id })
    return
  }
  wake(s, f)
  const phase = (kind.phases ?? []).filter(p => f.hp / kind.hp <= p.below).length
  if (phase > f.phase) {
    f.phase = phase
    note(s, 'phase', at, { kind: f.kind, amount: phase, foe: f.id })
  }
}
function wake(s: FpsState, f: Foe) {
  if (f.mode !== 'asleep') return
  f.mode = 'walk'
  f.ready = Math.max(f.ready, s.t + 20)
  note(s, 'wake', f, { kind: f.kind, foe: f.id })
}
function burst(world: World, s: FpsState, at: Point, r: number, damage: number, mine: boolean, by: string) {
  const area = { ...at, x2: at.x, y2: at.y, r }
  note(s, 'burst', at, { kind: by, amount: r })
  if (mine) for (const f of s.foes) {
    if (f.mode !== 'broken' && inMark(world, s, area, f)) hurtFoe(world, s, f, damage)
    // Nobody stays where one just went off.
    if (f.spot && length(f.x - at.x, f.y - at.y) < r + 1) { delete f.spot; f.wary = s.t + 60 }
  }
  if (inMark(world, s, area, s.player)) hurtPlayer(s, mine ? Math.ceil(damage / 3) : damage, at, by)
}

/** Fast at first, then slower. Other bodies do not stop it, walls do. */
function dodge(world: World, s: FpsState, input: FpsInput, x: number, y: number) {
  const p = s.player, { ticks, safe, speed, rest } = world.player.dodge!, d = p.dash ??= { left: 0, safe: 0, rest: 0, x: 0, y: 0 }
  if (d.rest) d.rest--
  if (input.dodge && (p.low ?? 0) > 1) p.flat = p.duck = false
  else if (input.dodge && !d.left && !d.rest) {
    const ahead = facing(p.yaw)
    if (!x && !y) y = -1
    const long = length(x, y)
    Object.assign(d, { left: ticks, safe, x: (ahead.x * y - ahead.y * x) / long + 0, y: (ahead.y * y + ahead.x * x) / long + 0 })
    p.duck = false
    note(s, 'dodge', p)
  }
  if (!d.left) return
  const pace = speed * (0.55 + 0.9 * d.left / ticks)
  slide(world, s, p, d.x * pace, d.y * pace, world.player.radius)
  if (!--d.left) d.rest = rest
}
/** Ticks from the start of a kick until it lands. */
const LAND = 6
function kick(world: World, s: FpsState, input: FpsInput) {
  const p = s.player, { damage, reach, push, wait } = world.player.kick!
  if (input.kick && !p.dash?.left && !((p.low ?? 0) > 1) && (p.boot === undefined || s.t >= p.boot + wait)) { p.boot = s.t; note(s, 'kick', p) }
  if (p.boot === undefined || s.t !== p.boot + LAND) return
  const eye = eyes(world, p), away = (f: Foe) => length(f.x - p.x, f.y - p.y) - world.foes[f.kind].radius
  const f = s.foes.filter(f => f.mode !== 'broken' && away(f) <= reach && Math.abs(f.z - p.z) < 1 && Math.abs(turnTo(p.yaw, bearing(f.x - p.x, f.y - p.y))) < 1 && clearLine(world, s, eye, middle(world, f))).sort((a, b) => away(a) - away(b))[0]
  if (!f) return
  hurtFoe(world, s, f, damage)
  if (f.hp <= 0 || s.t < (f.firm ?? 0) || foeKind(world, f).role === 'brute') return
  const far = length(f.x - p.x, f.y - p.y) || 1, first = push * (1 - SLOW)
  f.push = { x: (f.x - p.x) / far * first + 0, y: (f.y - p.y) / far * first + 0 }
  f.firm = s.t + 150
  if (f.mode === 'windup') f.mode = 'walk'
  f.ready = Math.max(f.ready, s.t + 45)
}
/** What is left of the speed of a push after each tick. */
const SLOW = 0.82

function control(world: World, s: FpsState, input: FpsInput) {
  const p = s.player, stats = world.player, { map } = world
  p.yaw = turnTo(0, p.yaw + (input.turn ?? 0))
  p.pitch = clamp(p.pitch + (input.look ?? 0), -0.7, 0.7)
  let x = clamp(input.x ?? 0, -1, 1), y = clamp(input.y ?? 0, -1, 1)
  const size = Math.max(1, length(x, y)), ahead = facing(p.yaw)
  x /= size; y /= size
  if (stats.dodge) dodge(world, s, input, x, y)
  // The legs are busy.
  if (p.dash?.left) x = y = 0
  if (stats.run) { p.fast = !!input.run && y > 0.3 && !input.fire && !p.dash?.left; if (p.fast) p.duck = false }
  let slow = 1
  if (stats.crouch) {
    if (stats.prone) {
      // Whoever runs gets up. A press on the way down goes back up.
      if (p.fast) p.flat = false
      if (input.prone) {
        const fits = p.flat || lieRoom(world, s, p.yaw).far >= (stats.prone.long ?? 0)
        p.flat = !p.flat && fits; p.duck = p.flat || !fits
        if (!fits) note(s, 'cramped', p)
      }
      else if (input.crouch && p.flat) { p.flat = false; p.duck = false }
    }
    if (input.crouch) p.duck = !p.duck
    const low = p.low ?? 0, goal = p.flat ? 2 : p.duck ? 1 : 0
    // Down to the ground and up again is slower than down on the knees.
    p.low = low > 1 || low === 1 && goal === 2 ? clamp(low + (goal === 2 ? 1 / 18 : -1 / stats.prone!.rise), 1, 2) : clamp(low + (goal ? 0.125 : -0.125), 0, 1)
    slow = p.low > 1 ? stats.crouch.speed + (stats.prone!.speed - stats.crouch.speed) * (p.low - 1) : 1 + (stats.crouch.speed - 1) * p.low
    // On the way up from the ground nobody runs yet.
    if (p.low > 1) p.fast = false
  }
  const pace = stats.speed * (p.fast ? stats.run! : 1) * slow
  // `+ 0` turns -0 into 0, which JSON cannot hold.
  p.vx += ((ahead.x * y - ahead.y * x) * pace - p.vx) * 0.25
  p.vy += ((ahead.y * y + ahead.x * x) * pace - p.vy) * 0.25
  p.vx = (Math.abs(p.vx) < 1e-5 ? 0 : p.vx) + 0
  p.vy = (Math.abs(p.vy) < 1e-5 ? 0 : p.vy) + 0
  const bumps = (dx: number, dy: number) => s.foes.some(f => {
    const near = world.foes[f.kind].radius + stats.radius, now = length(f.x - p.x, f.y - p.y), then = length(f.x - p.x - dx, f.y - p.y - dy)
    return f.mode !== 'broken' && then < near && then < now && Math.abs(f.z - p.z) < 1
  })
  const oldX = p.x, oldY = p.y
  if (!bumps(p.vx, 0)) slide(world, s, p, p.vx, 0, stats.radius)
  if (!bumps(0, p.vy)) slide(world, s, p, 0, p.vy, stats.radius)
  if (p.x === oldX) p.vx = 0
  if (p.y === oldY) p.vy = 0
  const floor = ground(world, p, stats.radius)
  // Walking down a slope is not falling.
  if (map.slopes && p.vz === 0 && p.z - floor < stats.step) p.z = floor
  p.vz = p.z > floor ? p.vz - 0.01 : 0
  p.z = Math.max(floor, p.z + p.vz)
  if (p.z === floor) p.vz = 0

  map.doors.forEach((door, i) => {
    if (s.doors[i] >= 1) return
    if (s.doors[i] > 0) { s.doors[i] = Math.min(1, s.doors[i] + 1 / 24); return }
    const dx = door.cell % map.width + 0.5, dy = Math.floor(door.cell / map.width) + 0.5
    if (length(dx - p.x, dy - p.y) > 1.15) return
    const at = { x: dx, y: dy, z: map.floors[door.cell] }
    if (door.key && !p.keys.includes(door.key)) { if (s.t % 60 === 0) note(s, 'locked', at, { kind: door.key }); return }
    s.doors[i] = 1 / 24
    note(s, 'door', at, { kind: door.kind })
  })

  s.items = s.items.filter(item => {
    const z = floorAt(map, item.x, item.y), what = world.items[item.kind]
    if (length(item.x - p.x, item.y - p.y) > 0.6 || Math.abs(z - p.z) > 1) return true
    let used = false
    if (what.heal && p.hp < stats.hp) { p.hp = Math.min(stats.hp, p.hp + what.heal); used = true }
    for (const [name, n] of Object.entries(what.ammo ?? {})) {
      const have = p.ammo[name] ?? 0, most = stats.most[name] ?? Infinity
      if (have < most) { p.ammo[name] = Math.min(most, have + n); used = true }
    }
    if (what.key && !p.keys.includes(what.key)) { p.keys.push(what.key); used = true }
    if (what.gun && !p.guns.includes(what.gun)) { p.guns.push(what.gun); p.gun = what.gun; p.reload = 0; p.ready = s.t + 15; used = true }
    if (used) note(s, 'pick', { x: item.x, y: item.y, z }, { kind: item.kind })
    // What cannot be used stays for later.
    return !used
  })
}

const canFire = (world: World, p: Player, name: string) => {
  const gun = world.guns[name]
  return (gun.clip && p.clip[name] > 0) || !gun.ammo || (p.ammo[gun.ammo] ?? 0) > 0
}
function shoot(world: World, s: FpsState, input: FpsInput) {
  const p = s.player
  if (input.gun && input.gun !== p.gun && p.guns.includes(input.gun)) { p.gun = input.gun; p.reload = 0; p.ready = Math.max(p.ready, s.t + 15); p.kick = 0 }
  const name = p.gun, gun = world.guns[name]
  if (!input.fire || s.t > p.ready + 2) p.kick = Math.max(0, p.kick - (gun.kick ?? 0) / 6)
  if (p.reload && s.t >= p.reload) {
    const want = gun.clip! - p.clip[name], got = gun.ammo ? Math.min(want, p.ammo[gun.ammo] ?? 0) : want
    p.clip[name] += got
    if (gun.ammo) p.ammo[gun.ammo] -= got
    p.reload = 0
  }
  if (p.reload) return
  const spare = !gun.ammo || (p.ammo[gun.ammo] ?? 0) > 0
  // A reload that is asked for does not wait for the gun to settle, or a press right after a shot would be lost.
  if (gun.clip && spare && (p.clip[name] <= 0 && s.t >= p.ready || input.reload && p.clip[name] < gun.clip)) {
    p.reload = s.t + gun.reload!
    note(s, 'reload', p, { kind: name })
    return
  }
  if (!input.fire || s.t < p.ready || p.dash?.left) return
  if (!canFire(world, p, name)) {
    note(s, 'empty', p, { kind: name })
    p.ready = s.t + 20
    p.gun = p.guns.find(g => canFire(world, p, g)) ?? name
    return
  }
  p.ready = s.t + gun.wait
  if (gun.clip) p.clip[name]--
  else if (gun.ammo) p.ammo[gun.ammo]--
  note(s, 'shot', p, { kind: name })
  const low = p.low ?? 0, aim = aimHelp(world, s), eye = eyes(world, p), spread = ((gun.spread ?? 0) + p.kick) * (low > 1 ? 0.6 - 0.35 * (low - 1) : 1 - 0.4 * low)
  if (low && world.player.crouch?.peek) p.peek = s.t + world.player.crouch.peek
  if (gun.kick) p.kick = Math.min(gun.kick * 6, p.kick + gun.kick)
  if (!gun.speed) {
    // Pellets that land on one foe are added up, so it takes one hit.
    const total = new Map<Foe, number>()
    for (let i = 0; i < (gun.pellets ?? 1); i++) {
      const yaw = aim.yaw + (draw(s) * 2 - 1) * spread, rise = aim.pitch + (draw(s) * 2 - 1) * spread * 0.5
      const way = facing(yaw), tilt = facing(rise), far = gun.range ?? 40
      const hit = trace(world, s, eye, { x: eye.x + way.x * far, y: eye.y + way.y * far, z: eye.z + tilt.y / tilt.x * far })
      const foe = foeOnLine(world, s, eye, hit)
      if (foe) total.set(foe, (total.get(foe) ?? 0) + gun.damage)
      else if (hit.what) note(s, 'spark', hit, { kind: name })
      for (const f of s.foes) if (f.spot && f !== foe) nearMiss(world, s, f, eye, hit)
    }
    for (const [foe, damage] of total) hurtFoe(world, s, foe, damage)
  } else {
    const way = facing(aim.yaw + (draw(s) * 2 - 1) * spread), tilt = facing(aim.pitch)
    s.shots.push({ x: eye.x + way.x * 0.2, y: eye.y + way.y * 0.2, z: eye.z - 0.08, vx: way.x * tilt.x * gun.speed, vy: way.y * tilt.x * gun.speed, vz: tilt.y * gun.speed,
      by: name, mine: true, damage: gun.damage, splash: gun.splash ?? 0, life: Math.ceil((gun.range ?? 40) / gun.speed) })
  }
  // Foes hear it as far as sound can walk. A shut door keeps it in.
  const steps = walkField(world, s, p.x, p.y)
  for (const f of s.foes) if (f.mode === 'asleep') { const n = steps[cellAt(world.map, f.x, f.y)]; if (n >= 0 && n <= 9) wake(s, f) }
}
/** A shot this close to the head of somebody in cover keeps them down for a while, but not again and again. */
function nearMiss(world: World, s: FpsState, f: Foe, from: Point, to: Point) {
  if (f.mode === 'broken' || s.t < (f.shy ?? 0) || length(f.x - f.spot!.x, f.y - f.spot!.y) > 0.3) return
  const dx = to.x - from.x, dy = to.y - from.y, dz = to.z - from.z, head = f.z + tallOf(world, f) - 0.15
  // How far along the line it is next to them. A shot that ends in what they hide behind counts as well.
  const at = clamp(((f.x - from.x) * dx + (f.y - from.y) * dy) / (dx * dx + dy * dy || 1), 0, 1)
  if (length(from.x + dx * at - f.x, from.y + dy * at - f.y) > (at < 1 ? 0.55 : 1.1) || Math.abs(from.z + dz * at - head) > 0.6) return
  f.shy = s.t + 170
  f.ready = Math.max(f.ready, s.t + 50)
  if (f.mode === 'windup') f.mode = 'walk'
  note(s, 'pin', middle(world, f), { kind: f.kind, foe: f.id })
}
/** The nearest foe a line passes through before it ends, checking height too. */
function foeOnLine(world: World, s: FpsState, from: Point, to: Point): Foe | null {
  const dx = to.x - from.x, dy = to.y - from.y, dz = to.z - from.z, span = dx * dx + dy * dy
  let best: Foe | null = null, first = Infinity
  if (span < EPS * EPS) return null
  for (const f of s.foes) {
    if (f.mode === 'broken') continue
    const { radius } = world.foes[f.kind], tall = tallOf(world, f), fx = from.x - f.x, fy = from.y - f.y
    const b = fx * dx + fy * dy, inside = b * b - span * (fx * fx + fy * fy - radius * radius)
    if (inside < 0) continue
    const at = Math.max(0, (-b - Math.sqrt(inside)) / span), out = Math.min(1, (-b + Math.sqrt(inside)) / span)
    if (at > 1 || out < 0 || at >= first) continue
    // The whole way through the foe counts, so a steep shot can come down on its top.
    const z1 = from.z + dz * at, z2 = from.z + dz * out
    if (Math.max(z1, z2) < f.z || Math.min(z1, z2) > f.z + tall) continue
    first = at
    best = f
  }
  return best
}

/** Ticks until this foe may attack again. The extra comes from who it is and when, so a replay gives the same. */
function pause(s: FpsState, f: Foe, kind: FoeKind): number {
  if (!kind.spread) return kind.rest
  let h = Math.imul(f.id * 7919 + s.t + 1, 0x9e3779b1); h = Math.imul(h ^ h >>> 15, 0x85ebca6b)
  return kind.rest + ((h ^ h >>> 13) >>> 0) % (Math.floor(kind.spread) + 1)
}

/** Foes make room for each other, by `much` a tick. */
function apart(world: World, s: FpsState, f: Foe, much = 0.03) {
  const { radius } = foeKind(world, f)
  for (const other of s.foes) {
    if (other === f || other.mode === 'broken') continue
    const ox = f.x - other.x, oy = f.y - other.y, near = length(ox, oy)
    if (near < radius + world.foes[other.kind].radius) slide(world, s, f, (near ? ox / near : 1) * much, (near ? oy / near : 0) * much, radius)
  }
}

/** Finds cover, stays down in it, and says when it is no good any more. True while the foe is on its way there. */
function hide(world: World, s: FpsState, f: Foe, kind: FoeKind, far: number): boolean {
  const { tall, stay } = kind.cover!, p = s.player, { radius } = kind, up = world.foes[f.kind].tall / 2, standing = { x: p.x, y: p.y, z: p.z + world.player.eye }
  if (f.mode === 'walk' && (s.t + f.id) % 8 === 0) {
    if (f.spot) {
      const { x, y } = f.spot, z = floorAt(world.map, x, y), shown = clearLine(world, s, standing, { x, y, z: z + tall / 2 }), blind = !clearLine(world, s, { x, y, z: z + up }, { ...standing, z: p.z + world.player.tall * 0.6 })
      if (!shown && !blind) delete f.spot.bad
      else f.spot.bad ??= s.t
      // Seen from the side it takes a moment to notice. When the player is out of sight it waits for a while.
      if (far < 2.4 || s.t >= f.spot.until || s.t - (f.spot.bad ?? s.t) > (shown ? 24 : 120)) { f.wary = s.t + (far < 2.4 || blind ? 150 : 0); f.left = { x, y }; delete f.spot }
    }
    if (!f.spot && f.sees && far > 3 && s.t >= (f.wary ?? 0)) {
      const taken = s.foes.filter(o => o !== f && o.spot && o.mode !== 'broken').map(o => o.spot!)
      const spot = coverSpot(world, s, f, standing, { down: tall / 2, up, far: kind.range - 0.5, keep: kind.keep, radius, taken: f.left ? [...taken, f.left] : taken })
      if (spot) f.spot = { ...spot, until: s.t + stay }
      else f.wary = s.t + 90
    }
  }
  const away = f.spot ? length(f.spot.x - f.x, f.spot.y - f.y) : Infinity, ducks = away < 0.15 && f.mode === 'walk'
  f.low = clamp((f.low ?? 0) + (ducks ? 0.125 : -0.125), 0, 1)
  if (!f.spot || ducks || f.mode !== 'walk') return false
  const step = away > 0.8 ? walkStep(world, s, walkField(world, s, f.spot.x, f.spot.y), f.x, f.y) : null, pace = Math.min(away, kind.speed * 1.35), way = step ?? { x: (f.spot.x - f.x) / away, y: (f.spot.y - f.y) / away }
  // Nearly as much as it runs, so it slips round a friend who is down.
  apart(world, s, f, pace * 0.8)
  slide(world, s, f, way.x * pace, way.y * pace, radius)
  f.z = fall(f.z, ground(world, f, radius))
  f.yaw = bearing(way.x, way.y)
  return true
}

function act(world: World, s: FpsState, f: Foe) {
  const p = s.player
  if (f.mode === 'broken') return
  const kind = foeKind(world, f), at = gunOf(world, f), chest = markOf(world, s)
  const dx = p.x - f.x, dy = p.y - f.y, far = length(dx, dy)
  // Looking is the costly part, so foes take turns.
  if ((s.t + f.id) % 4 === 0) f.sees = far <= (kind.sight ?? 12) * (f.mode === 'asleep' && p.duck ? p.flat ? 0.4 : 0.6 : 1) && (clearLine(world, s, at, chest) || !!kind.over && coverFrom(world, s, f) === 'low')
  if (f.push) {
    slide(world, s, f, f.push.x, f.push.y, kind.radius)
    f.z = fall(f.z, ground(world, f, kind.radius))
    f.push = { x: f.push.x * SLOW, y: f.push.y * SLOW }
    if (length(f.push.x, f.push.y) < 0.01) delete f.push
    return
  }
  if (f.mode === 'asleep') { if (f.sees) wake(s, f); return }
  if (kind.cover && hide(world, s, f, kind, far)) return
  if (f.mode === 'windup') {
    if (kind.role !== 'brute') f.yaw = bearing(dx, dy)
    if (s.t >= f.until) strike(world, s, f, kind, far)
    return
  }
  if (f.mode === 'charge') {
    const lane = s.marks.find(m => m.kind === 'lane' && m.foe === f.id)
    const left = lane ? length(lane.x2 - f.x, lane.y2 - f.y) : 0
    if (!lane || left < 0.05 || s.t >= f.until) { f.mode = 'walk'; f.ready = s.t + pause(s, f, kind); s.marks = s.marks.filter(m => m !== lane); return }
    const go = Math.min(kind.shotSpeed!, left), was = { x: f.x, y: f.y, z: f.z }, room = kind.radius + world.player.radius
    slide(world, s, f, (lane.x2 - f.x) / left * go, (lane.y2 - f.y) / left * go, kind.radius)
    const near = length(p.x - f.x, p.y - f.y)
    if (!lane.hit && near <= Math.max(lane.r, room) && inMark(world, s, lane, p)) { lane.hit = true; hurtPlayer(s, lane.damage, f, f.kind) }
    // It stops at the player's body. Coming to rest inside it would pin a player who stands in a corner.
    if (near < room && near < far && Math.abs(f.z - p.z) < 1) Object.assign(f, was)
    return
  }
  // A foe on a ledge a whole cell higher or lower cannot strike or charge. It has to come down first.
  const reach = kind.role === 'shoot' || kind.role === 'lob' || Math.abs(f.z - p.z) < 1
  // Whoever started less than `turns` ago is still winding up, so nothing about it has to be kept.
  const wait = world.turns && s.foes.some(o => o !== f && o.mode === 'windup' && s.t - (o.until - foeKind(world, o).windup) < world.turns!)
  if (f.sees && far <= kind.range && s.t >= f.ready && reach && !wait) {
    f.mode = 'windup'
    f.until = s.t + kind.windup
    f.yaw = bearing(dx, dy)
    note(s, 'windup', at, { kind: f.kind, foe: f.id })
    if (kind.role === 'brute') {
      // The lane ends at a wall, so it never charges past what is drawn. It is traced with half the body, because the
      // whole body would stop short of a player who hugs the wall. The charge itself then slides along.
      const end = { x: f.x, y: f.y, z: f.z }, way = facing(f.yaw), parts = Math.ceil(kind.range / 0.1)
      for (let i = 0; i < parts; i++) {
        const x = end.x + way.x * 0.1, y = end.y + way.y * 0.1
        if (!fits(world, s, x, y, end.z, kind.radius / 2)) break
        end.x = x; end.y = y
        end.z = ground(world, end, kind.radius)
      }
      s.marks.push({ kind: 'lane', x: f.x, y: f.y, z: f.z, x2: end.x, y2: end.y, r: kind.area!, born: s.t, due: f.until, damage: kind.damage, foe: f.id, hit: false, from: { ...at } })
    }
    return
  }
  // Down behind something it stays where it is.
  if (f.spot) { f.yaw = bearing(dx, dy); return }
  apart(world, s, f)
  // Walk: straight at a player it can see, else round the walls. Shooters keep their distance and sidestep.
  const room = kind.radius + world.player.radius
  const keep = !reach ? 0 : kind.role === 'shoot' || kind.role === 'lob' ? kind.keep ?? kind.range * 0.6 : kind.role === 'rush' ? kind.range * 0.7 : 0.9
  let way: { x: number; y: number } | null = null, pace = kind.speed
  if (f.sees && far <= keep) {
    // A brute that charged up close, or a foe that dropped onto the player, steps back. Else it would pin a player in a corner.
    const tight = far < room + (kind.role === 'brute' ? 0.3 : 0)
    if ((kind.role === 'rush' || kind.role === 'brute') && !tight) { f.yaw = bearing(dx, dy); return }
    const side = (f.id + Math.floor(s.t / 100)) % 2 ? 1 : -1, back = tight || far < keep * 0.6 ? 1 : 0
    way = { x: (-dy * side * (1 - back) - dx * back) / (far || 1), y: (dx * side * (1 - back) - dy * back) / (far || 1) }
    pace *= 0.6
  } else if (!reach && f.z > p.z && far < 1) {
    // The middle of the player's cell is clear of the ledge. Right above the player, the body would still rest on it.
    const cx = Math.floor(p.x) + 0.5 - f.x, cy = Math.floor(p.y) + 0.5 - f.y, off = length(cx, cy) || 1
    way = { x: cx / off, y: cy / off }
  } else if (f.sees) way = { x: dx / far, y: dy / far }
  const oldX = f.x, oldY = f.y, field = walkField(world, s, p.x, p.y)
  if (way) slide(world, s, f, way.x * pace, way.y * pace, kind.radius)
  if ((!f.sees || far > keep) && length(f.x - oldX, f.y - oldY) < pace * 0.4) {
    way = walkStep(world, s, field, f.x, f.y)
    if (way) slide(world, s, f, way.x * pace, way.y * pace, kind.radius)
  }
  // Never stand inside the player. From a ledge above it may drop down close by.
  if (Math.abs(f.z - p.z) < 1 && length(f.x - p.x, f.y - p.y) < room && length(f.x - p.x, f.y - p.y) < far) { f.x = oldX; f.y = oldY }
  f.z = fall(f.z, ground(world, f, kind.radius))
  f.yaw = f.sees ? bearing(dx, dy) : way ? bearing(way.x, way.y) : f.yaw
}
const fall = (z: number, floor: number) => (z > floor ? Math.max(floor, z - 0.12) : floor)

function strike(world: World, s: FpsState, f: Foe, kind: FoeKind, far: number) {
  const p = s.player, at = gunOf(world, f), count = kind.count ?? 1
  f.mode = 'walk'
  f.ready = s.t + pause(s, f, kind)
  note(s, 'attack', at, { kind: f.kind, foe: f.id })
  if (kind.role === 'rush') { if (far <= kind.range + 0.15 && clearLine(world, s, at, eyes(world, p)) && Math.abs(f.z - p.z) < 1) hurtPlayer(s, kind.damage, f, f.kind) }
  if (kind.role === 'brute') { f.mode = 'charge'; f.until = s.t + Math.ceil(kind.range / kind.shotSpeed!) + 5 }
  // At somebody covered it goes straight into what covers them. Straying over it would make "covered" a lie.
  const sway = kind.sway && coverFrom(world, s, f) === 'open' ? kind.sway : 0
  if (kind.role === 'shoot') for (let i = 0; i < count; i++) {
    const way = facing(bearing(p.x - f.x, p.y - f.y) + (i - (count - 1) / 2) * 0.22), chest = markOf(world, s).z, speed = kind.shotSpeed!, stray = sway && (draw(s) * 2 - 1) * sway
    s.shots.push({ x: f.x, y: f.y, z: at.z, vx: way.x * speed, vy: way.y * speed, vz: ((chest - at.z) / Math.max(0.5, far) + stray) * speed, by: f.kind, mine: false, damage: kind.damage, splash: 0, life: Math.ceil(16 / speed) })
  }
  if (kind.role === 'lob') for (let i = 0; i < count; i++) {
    // The first goes where the player stands. Others land around it.
    const way = facing(draw(s) * TAU), off = i ? 1 + draw(s) * 1.6 : 0
    const reach = off * trace(world, s, eyes(world, p), { x: p.x + way.x * off, y: p.y + way.y * off, z: eyes(world, p).z }).at * 0.9
    const x = p.x + way.x * reach, y = p.y + way.y * reach
    s.marks.push({ kind: 'burst', x, y, z: floorAt(world.map, x, y), x2: x, y2: y, r: kind.area!, born: s.t, due: s.t + kind.flight! + i * 6, damage: kind.damage, foe: f.id, hit: false, from: { ...at } })
  }
}

function fly(world: World, s: FpsState) {
  const p = s.player, { radius } = world.player, { tall } = stature(world, p)
  s.shots = s.shots.filter(shot => {
    const from = { x: shot.x, y: shot.y, z: shot.z }, way = trace(world, s, from, { x: shot.x + shot.vx, y: shot.y + shot.vy, z: shot.z + shot.vz })
    let end: Point = way, gone = way.what !== null || --shot.life <= 0, hit: Foe | null = null, me = false
    if (shot.mine) hit = foeOnLine(world, s, from, way)
    else {
      const at = clamp(((p.x - from.x) * shot.vx + (p.y - from.y) * shot.vy) / (shot.vx * shot.vx + shot.vy * shot.vy || 1), 0, way.at)
      const near = { x: from.x + shot.vx * at, y: from.y + shot.vy * at, z: from.z + shot.vz * at }
      if (length(near.x - p.x, near.y - p.y) <= radius && near.z >= p.z && near.z <= p.z + tall) { me = true; end = near }
    }
    if (hit) { const back = length(shot.vx, shot.vy) || 1; end = { x: hit.x - shot.vx / back * 0.1, y: hit.y - shot.vy / back * 0.1, z: shot.z } }
    if (hit || me) gone = true
    shot.x = end.x; shot.y = end.y; shot.z = end.z
    if (!gone) return true
    if (shot.splash) {
      // Step back from what it struck, so the wall it hit does not shield everyone.
      const back = way.what && !hit ? 0.1 / (length(shot.vx, shot.vy) || 1) : 0, x = end.x - shot.vx * back, y = end.y - shot.vy * back
      burst(world, s, { x, y, z: floorAt(world.map, x, y) }, shot.splash, shot.damage, shot.mine, shot.by)
    } else if (hit) hurtFoe(world, s, hit, shot.damage)
    else if (me) hurtPlayer(s, shot.damage, { x: shot.x - shot.vx * 5, y: shot.y - shot.vy * 5, z: shot.z }, shot.by)
    else note(s, 'spark', end, { kind: shot.by })
    return false
  })
  s.marks = s.marks.filter(m => {
    if (m.kind === 'lane' || s.t < m.due) return true
    burst(world, s, m, m.r, m.damage, false, s.foes.find(f => f.id === m.foe)?.kind ?? '')
    return false
  })
}

function look(world: World, s: FpsState) {
  const { map } = world, p = s.player, eye = eyes(world, p), found: number[] = []
  // A few lines per tick sweep the view about eight times a second.
  for (let i = 0; i < 4; i++) {
    const way = facing(p.yaw + (((s.t * 4 + i) * 5) % 32 / 32 - 0.5) * 1.6)
    let x = eye.x, y = eye.y
    for (let d = 0; d < 14; d += 0.4) {
      x = eye.x + way.x * d; y = eye.y + way.y * d
      const cell = cellAt(map, x, y)
      found.push(cell)
      if (solid(world, s, cell)) break
    }
  }
  for (const cell of found) if (s.seen[cell] === '0') s.seen = s.seen.slice(0, cell) + '1' + s.seen.slice(cell + 1)
}

/** Moves the game on by one tick. Changes `s` and returns it. Nothing happens once the player is out of health. */
export function step(world: World, s: FpsState, input: FpsInput = {}): FpsState {
  s.events = []
  if (s.player.hp <= 0) return s
  control(world, s, input)
  shoot(world, s, input)
  if (world.player.kick) kick(world, s, input)
  for (const f of [...s.foes]) act(world, s, f)
  fly(world, s)
  look(world, s)
  if (s.player.dash?.safe) s.player.dash.safe--
  s.t++
  return s
}

/** Whether the map has changed under a saved state: it has another size or other doors, or somebody stands in a wall now.
 *  Ask before `checkState`, and put the player at the way in instead of refusing the save. */
export function mapMoved(world: World, s: FpsState) {
  const { map } = world, inside = (b: { x: number; y: number }) => b.x > 0 && b.y > 0 && b.x < map.width && b.y < map.height, p = s.player
  return s.seen.length !== map.walls.length || s.doors.length !== map.doors.length
    || inside(p) && !fits(world, s, p.x, p.y, p.z, world.player.radius)
    || s.foes.some(f => f.mode !== 'broken' && inside(f) && map.walls[Math.floor(f.y) * map.width + Math.floor(f.x)])
}

/** Checks a saved state against the world it belongs to and returns it. Throws when anything is off. */
export function checkState(world: World, value: unknown): FpsState {
  const s = value as FpsState, { map } = world
  const need = (ok: unknown, what: string) => { if (!ok) throw Error('Broken save: ' + what) }
  const real = (...list: unknown[]) => list.every(n => Number.isFinite(n)), count = (n: unknown) => Number.isSafeInteger(n) && (n as number) >= 0
  const inside = (b: { x: number; y: number }) => real(b.x, b.y) && b.x > 0 && b.y > 0 && b.x < map.width && b.y < map.height
  const has = (o: object, k: unknown) => typeof k === 'string' && Object.hasOwn(o, k)
  need(s && count(s.t) && count(s.rng) && count(s.nextId) && s.player, 'state')
  const p = s.player
  need(inside(p) && real(p.z, p.vx, p.vy, p.vz, p.yaw, p.pitch, p.hp, p.ready, p.reload, p.kick, p.aid) && p.hp >= 0 && p.hp <= world.player.hp, 'player')
  need([p.fast, p.duck, p.flat].every(b => b === undefined || typeof b === 'boolean') && (p.low === undefined || real(p.low) && p.low >= 0 && p.low <= (world.player.prone ? 2 : 1)) && (p.peek === undefined || real(p.peek)) && (p.boot === undefined || count(p.boot) && p.boot <= s.t), 'moves')
  need(p.dash === undefined || p.dash && count(p.dash.left) && count(p.dash.safe) && count(p.dash.rest) && Math.max(p.dash.left, p.dash.safe) <= (world.player.dodge?.ticks ?? 0) && p.dash.rest <= 1000 && real(p.dash.x, p.dash.y) && length(p.dash.x, p.dash.y) < 1.01, 'dodge')
  need(Array.isArray(p.guns) && p.guns.length && p.guns.every(g => has(world.guns, g)) && p.guns.includes(p.gun), 'guns')
  need(Array.isArray(p.keys) && p.keys.every(k => typeof k === 'string') && p.ammo && p.clip && [...Object.values(p.ammo), ...Object.values(p.clip)].every(count), 'stores')
  need(p.guns.every(g => !world.guns[g].clip || count(p.clip[g])), 'clips')
  const gun = world.guns[p.gun], waits = Object.values(world.guns).flatMap(g => [g.wait, g.reload ?? 0])
  need(p.reload === 0 || (gun.clip && p.reload > 0 && p.reload <= s.t + gun.reload!), 'reload')
  need(p.ready <= s.t + Math.max(20, ...waits), 'gun wait')
  need(Array.isArray(s.doors) && s.doors.length === map.doors.length && s.doors.every(d => real(d) && d >= 0 && d <= 1), 'doors')
  need(fits(world, s, p.x, p.y, p.z, world.player.radius), 'player in a wall')
  need(typeof s.seen === 'string' && s.seen.length === map.walls.length && !/[^01]/.test(s.seen), 'automap')
  need([s.foes, s.shots, s.marks, s.items, s.events].every(Array.isArray), 'lists')
  for (const f of s.foes) need(f && has(world.foes, f.kind) && inside(f) && count(f.id) && real(f.z, f.yaw, f.hp, f.until, f.ready) && f.hp <= world.foes[f.kind].hp && (f.hp > 0) === (f.mode !== 'broken')
    && ['asleep', 'walk', 'windup', 'charge', 'broken'].includes(f.mode) && count(f.phase) && f.phase <= (world.foes[f.kind].phases?.length ?? 0) && (f.push === undefined || f.push && real(f.push.x, f.push.y) && length(f.push.x, f.push.y) < 1) && (f.firm === undefined || real(f.firm))
    && [f.wary, f.shy, f.spot?.bad].every(n => n === undefined || real(n)) && (f.low === undefined || real(f.low) && f.low >= 0 && f.low <= 1) && (f.spot === undefined || f.spot && inside(f.spot) && real(f.spot.until)) && (f.left === undefined || f.left && real(f.left.x, f.left.y)), 'foes')
  for (const b of s.shots) need(b && inside(b) && real(b.z, b.vx, b.vy, b.vz, b.damage, b.splash, b.life) && has(b.mine ? world.guns : world.foes, b.by), 'shots')
  for (const m of s.marks) need(m && inside(m) && real(m.z, m.x2, m.y2, m.r, m.born, m.due, m.damage, m.foe) && ['burst', 'lane'].includes(m.kind) && m.from && real(m.from.x, m.from.y, m.from.z), 'marks')
  for (const i of s.items) need(i && inside(i) && has(world.items, i.kind), 'items')
  return s
}
