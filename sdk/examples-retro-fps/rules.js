// The game with no screen: one run through the cellar, one 60th of a second at a time. Nothing here reads a clock
// or Math.random, so the same seed and the same inputs always give the same run.
// Moving, doors, sight, shots and foes come from the SDK's fps module. This file adds floors, lamps and spares.
import { fps } from './sdk.js'
import { AIM_HELP, ITEMS, MODES, PLAYER, STAFF, TOOLS, TOOL_LIST } from './data.js'
import { FLOORS, LEGEND } from './floors.js'
export { AIM_HELP, FLOORS, ITEMS, MODES, STAFF, TOOLS, TOOL_LIST }

export const BACK_AFTER = 100, IDLE = 60 * 40
const MAPS = FLOORS.map(floor => fps.makeMap({ rows: floor.map, legend: LEGEND }))
const hurts = (kind, mode) => ({ ...kind, ...kind.damage && { damage: Math.round(kind.damage * mode.hurt) }, ...kind.hp && { hp: Math.round(kind.hp * mode.tough) } })
/** One world per way to play and floor: the map with everybody's numbers. */
export const WORLDS = Object.fromEntries(Object.entries(MODES).map(([name, mode]) => [name, MAPS.map(map => fps.makeWorld({
  map, guns: TOOLS, items: ITEMS, player: PLAYER,
  foes: Object.fromEntries(Object.entries(STAFF).map(([id, kind]) => [id, { ...hurts(kind, mode), phases: kind.phases?.map(p => hurts(p, mode)) }])),
}))]))
export const worldOf = run => WORLDS[run.mode][run.floor]

const near = (thing, p, far) => (thing.x - p.x) ** 2 + (thing.y - p.y) ** 2 < far * far
/** The last floor has no lift. It ends when the Master Clock is broken. */
const stopped = run => !run.fps.foes.some(f => f.kind === 'clock' && f.mode !== 'broken')

function enter(run, floor, carry) {
  run.floor = floor
  const world = worldOf(run)
  // Face the first door, which is always to the right.
  run.fps = fps.createState(world, run.seed + floor * 7919, { ...carry, yaw: 0 })
  run.lamp = -1; run.back = structuredClone(run.fps); run.wait = 0; run.idle = 0
  run.events.push('floor')
}
function send(run, count) {
  const world = worldOf(run)
  // The first floor is for learning, so only one comes.
  if (!run.floor) count = Math.min(1, count)
  for (let i = 0; i < count; i++) {
    const spot = fps.hiddenSpot(world, run.fps, 4, 10)
    if (spot) fps.addFoe(world, run.fps, 'winder', spot.x, spot.y, true)
  }
  run.events.push('alarm')
}

/** One tick. `input` is what sdk fps `step` takes. */
export function advance(run, input) {
  run.events = []
  if (run.over) return
  run.t++
  const s = run.fps
  if (run.wait) {
    s.events = []
    if (--run.wait) return
    if (!run.spares) { run.over = 'lost'; return }
    // Back at the last lamp with everything as it was then, but never too weak to go on.
    run.spares--
    run.fps = fps.calm(structuredClone(run.back))
    run.fps.player.hp = Math.max(60, run.fps.player.hp)
    run.idle = 0
    run.events.push('again')
    return
  }
  const world = worldOf(run), things = world.map.things, p = s.player
  fps.step(world, s, input)

  // Anyone who stands still too long is found.
  run.idle = input.x || input.y || input.turn || input.fire ? 0 : run.idle + 1
  if (run.idle === IDLE) {
    world.map.doors.forEach((door, i) => { if (!door.key) s.doors[i] ||= 0.1 })
    for (const f of s.foes) if (f.mode === 'asleep') f.mode = 'walk'
    run.events.push('found')
  }
  const last = run.floor === FLOORS.length - 1
  for (const e of [...s.events]) {
    if (e.type === 'break') run.broken++
    // Stopping the boss with your last breath still counts.
    if (e.type === 'die' && last && stopped(run)) { run.over = 'won'; return }
    if (e.type === 'die') { run.falls++; run.wait = BACK_AFTER; return }
    if (e.type === 'pick' && ITEMS[e.kind].key || e.type === 'phase') send(run, MODES[run.mode].alarm)
  }
  things.forEach((t, i) => {
    if (t.kind !== 'lamp' || run.lamp === i || !near(t, p, 1.1)) return
    run.lamp = i
    run.back = structuredClone(s)
    run.back.events = []
    run.events.push('lamp')
  })
  if (last ? stopped(run) : things.some(t => t.kind === 'exit' && near(t, p, 0.8))) run.over = 'won'
}

/** The words for the place the player stands in, or ''. */
export function hintAt(run) {
  if (run.fps.foes.some(f => f.kind === 'clock' && f.mode !== 'asleep')) return ''
  const t = worldOf(run).map.things.find(t => t.kind.startsWith('hint') && near(t, run.fps.player, 2.2))
  return t ? FLOORS[run.floor].hints[t.kind] ?? '' : ''
}
export const clock = ticks => Math.floor(ticks / 3600) + ':' + String(Math.floor(ticks / 60) % 60).padStart(2, '0')
/** How many foes stand on a floor before anyone is sent. */
export const staffOn = floor => MAPS[floor].things.filter(t => Object.hasOwn(STAFF, t.kind)).length

// ---- The save ----

const whole = (n, max = 1e9) => Number.isSafeInteger(n) && n >= 0 && n <= max
const check = (ok, what) => { if (!ok) throw Error('Broken save: ' + what) }
const start = (mode, floor, seed, carry) => {
  const run = { mode, floor, seed, t: 0, spares: MODES[mode].spares, falls: 0, broken: 0, lamp: -1, wait: 0, idle: 0, over: null, events: [], fps: null, back: null }
  enter(run, floor, carry ?? FLOORS[floor].kit)
  run.events = []
  return run
}
/** Turns the seven whole numbers of a `go` command into an input. Whole numbers keep recordings small. */
export const readInput = ([x, y, turn, look, bits, tool, aid]) => ({ x: x / 100, y: y / 100, turn: turn / 1e4, look: look / 1e4, fire: !!(bits & 1), reload: !!(bits & 2), run: !!(bits & 4), crouch: !!(bits & 8), dodge: !!(bits & 16), kick: !!(bits & 32), gun: TOOL_LIST[tool], aid: AIM_HELP[aid]?.[1] ?? 0 })

export const cellar = {
  // `open` is the last floor that can be started. `best` holds the fastest finish per floor for each way to play.
  init: seed => ({ seed: seed >>> 0, games: 0, open: 0, best: FLOORS.map(() => ({})), won: [], run: null }),
  step(s, commands) {
    for (const { type, args } of commands) {
      if (type === 'start' && args && whole(args.floor, s.open) && Object.hasOwn(MODES, args.mode)) { s.games++; s.run = start(args.mode, args.floor, (s.seed + s.games * 104729) >>> 0) }
      if (type === 'erase') s = cellar.init(s.seed)
      if (type === 'leave') s.run = null
      if (type === 'next' && s.run?.over === 'won' && s.run.floor + 1 < FLOORS.length) {
        // Health is topped up a little. Tools, stores and spares go along.
        const old = s.run, { hp, guns, gun, ammo, clip } = old.fps.player
        const kit = FLOORS[old.floor + 1].kit
        s.run = start(old.mode, old.floor + 1, old.seed, { hp: Math.max(70, hp), guns: [...new Set([...kit.guns, ...guns])], gun, ammo, clip })
        s.run.spares = old.spares
      }
      if (type === 'retry' && s.run) s.run = start(s.run.mode, s.run.floor, (s.run.seed + 1) >>> 0)
      if (type === 'go' && s.run && !s.run.over && Array.isArray(args) && args.length === 7 && args.every(Number.isSafeInteger)) {
        const run = s.run, { aid, ...input } = readInput(args)
        run.fps.player.aid = aid
        advance(run, input)
        if (run.over === 'won') {
          const best = s.best[run.floor]
          best[run.mode] = Math.min(best[run.mode] ?? Infinity, run.t)
          s.open = Math.max(s.open, Math.min(FLOORS.length - 1, run.floor + 1))
          if (run.floor === FLOORS.length - 1 && !s.won.includes(run.mode)) s.won.push(run.mode)
        }
      }
    }
    return s
  },
  encode: s => s,
  // The copy kept at the lamp is only for the rules, and copying it every frame would cost time.
  project: s => s.run ? { ...s, run: { ...s.run, back: null } } : s,
  decode(s) {
    check(s && whole(s.seed, 2 ** 32) && whole(s.games) && whole(s.open, FLOORS.length - 1) && Array.isArray(s.best) && s.best.length === FLOORS.length, 'progress')
    for (const b of s.best) check(b && Object.entries(b).every(([mode, t]) => Object.hasOwn(MODES, mode) && whole(t)), 'best')
    check(Array.isArray(s.won) && s.won.every(m => Object.hasOwn(MODES, m)), 'wins')
    if (s.run === null) return s
    const r = s.run
    check(r && Object.hasOwn(MODES, r.mode) && whole(r.floor, s.open) && whole(r.seed, 2 ** 32) && whole(r.t) && whole(r.falls) && whole(r.broken) && whole(r.idle) && whole(r.wait, BACK_AFTER), 'run')
    check(whole(r.spares, MODES[r.mode].spares) && [null, 'won', 'lost'].includes(r.over) && Array.isArray(r.events), 'run')
    check(r.lamp === -1 || worldOf(r).map.things[r.lamp]?.kind === 'lamp', 'lamp')
    fps.checkState(worldOf(r), r.fps)
    fps.checkState(worldOf(r), r.back)
    check(r.back.player.hp > 0 && (r.fps.player.hp > 0 || r.wait || r.over), 'health')
    return s
  },
}
