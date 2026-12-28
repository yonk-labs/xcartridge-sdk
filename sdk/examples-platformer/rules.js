// The game with no screen: levels in, one 60th of a second at a time. Nothing here reads a clock or
// Math.random, so the same buttons always give the same run. Units are pixels, y grows downward.
import { platformer as physics } from './sdk.js'
import { LEVELS } from './levels.js'
export { LEVELS }

export const TILE = 20, BODY = { w: 12, h: 18 }, DECK = 56
export const STORM = { period: 150, warn: 84, strike: 120 }
const FEEL = physics.makeConfig({ hazardInset: 5 })
const RESPAWN = 42, PUFF_HOLD = 30, PUFF_BACK = 150

const KINDS = { h: 'hedgehog', c: 'crow', z: 'storm' }
// Read each map once: where things stand, and how far a hedgehog can walk.
export const MAPS = LEVELS.map(level => {
  const rows = level.map, width = rows[0].length, height = rows.length
  const at = (col, row) => rows[row]?.[col] ?? '.'
  const map = { width, height, at, stamps: [], posts: [], springs: [], foes: [], spawn: null, exit: null }
  rows.forEach((line, row) => [...line].forEach((mark, col) => {
    if (mark === 'S') map.spawn = { col, row }
    if (mark === 'M') map.exit = { col, row }
    if (mark === '*') map.stamps.push({ col, row })
    if (mark === 'L') map.posts.push({ col, row })
    if (mark === 'o') map.springs.push({ col, row })
    if (!KINDS[mark]) return
    let from = col, to = col
    if (mark === 'h') {
      const walk = c => at(c, row + 1) === '#' && !'#^o'.includes(at(c, row))
      while (walk(from - 1) && col - from < 4) from--
      while (walk(to + 1) && to - col < 4) to++
    }
    if (mark === 'c') {
      const free = c => c > 0 && c < width - 1 && at(c, row) !== '#'
      while (free(from - 1) && col - from < 3) from--
      while (free(to + 1) && to - col < 3) to++
    }
    let floor = row + 1
    while (floor < height && at(col, floor) !== '#') floor++
    map.foes.push({ kind: KINDS[mark], col, row, from, to, floor })
  }))
  return map
})

// There and back in `period` ticks, slowing down at both ends. 0 to 1.
const sway = (t, period) => {
  const p = t % period / period, u = p < 0.5 ? p * 2 : 2 - p * 2
  return u * u * (3 - 2 * u)
}
export function balloonAt(b, t) {
  const u = sway(t + (b.phase ?? 0), b.period)
  return { x: (b.col + b.dx * u) * TILE, y: (b.row + b.dy * u) * TILE }
}
export function foeAt(foe, t) {
  if (foe.kind === 'storm') {
    const phase = (t + foe.col * 11) % STORM.period
    return { x: foe.col * TILE - 6, y: foe.row * TILE, w: 32, h: 26, face: 1, state: phase >= STORM.strike ? 'strike' : phase >= STORM.warn ? 'warn' : 'calm' }
  }
  const period = Math.max(60, (foe.to - foe.from) * (foe.kind === 'crow' ? 42 : 56))
  const u = sway(t + foe.col * 17, period), next = sway(t + 1 + foe.col * 17, period)
  const bob = foe.kind === 'crow' ? sway(t, 80) * 8 : 0
  return { x: (foe.from + (foe.to - foe.from) * u) * TILE - 1, y: foe.row * TILE + (foe.kind === 'crow' ? bob : 4), w: 22, h: 16, face: next >= u ? 1 : -1, state: 'move' }
}

/** What a tile does right now. A puff that was stood on is gone for a while. */
export function tileAt(run, col, row) {
  const map = MAPS[run.level]
  if (col < 0 || col >= map.width) return 'solid'
  const mark = map.at(col, row)
  if (mark === '#') return 'solid'
  if (mark === '=') return 'oneway'
  if (mark === '^') return 'hazard'
  if (mark === '~') {
    const since = run.t - (run.puffs[row * map.width + col] ?? -PUFF_BACK)
    return since >= PUFF_HOLD && since < PUFF_BACK ? 'empty' : 'oneway'
  }
  return 'empty'
}

const worldOf = run => {
  const map = MAPS[run.level]
  return { width: map.width, height: map.height, spawn: run.post < 0 ? map.spawn : map.posts[run.post],
    exit: map.exit, pickups: map.stamps, tileAt: (col, row) => tileAt(run, col, row) }
}
const touching = (b, box) => b.x < box.x + box.w && b.x + BODY.w > box.x && b.y < box.y + box.h && b.y + BODY.h > box.y

export function startRun(level) {
  const run = { level, t: 0, wait: 0, post: -1, ride: -1, deaths: 0, puffs: {}, gone: [], done: false, events: [], me: null }
  run.me = physics.createState(worldOf(run), FEEL)
  return run
}

function die(run) {
  run.deaths++
  run.wait = RESPAWN
  if (!run.events.includes('die')) run.events.push('die')
}

/** One tick. `keys` is a sum of INPUT bits: 1 left, 2 right, 4 jump, 8 down. */
export function advance(run, keys) {
  run.events = []
  if (run.done) return
  run.t++
  if (run.wait) {
    if (--run.wait) return
    // Back at the last lantern. Stamps are kept, foes and puffs return.
    const kept = run.me.collected
    run.gone = []; run.puffs = {}; run.ride = -1
    run.me = physics.createState(worldOf(run), FEEL)
    run.me.collected = kept
    run.events.push('respawn')
    return
  }
  const map = MAPS[run.level], balloons = LEVELS[run.level].balloons ?? [], me = run.me, b = me.body

  // A balloon carries its rider first, so the jump starts from where the deck is now.
  if (run.ride >= 0) {
    const from = balloonAt(balloons[run.ride], run.t - 1), to = balloonAt(balloons[run.ride], run.t)
    const x = b.x + to.x - from.x, side = Math.floor((to.x > from.x ? x + BODY.w : x) / TILE)
    if (tileAt(run, side, Math.floor((b.y + BODY.h / 2) / TILE)) !== 'solid') b.x = x
    b.y = to.y - BODY.h
  }
  const cell = map.at(Math.floor((b.x + BODY.w / 2) / TILE), Math.floor((b.y + BODY.h / 2) / TILE))
  if (cell === 'w') { b.vy = Math.max(b.vy - 0.62, -3.4); b.grounded = false; b.jumping = false }

  const wasDown = b.grounded, feet = b.y + BODY.h
  physics.step(worldOf(run), me, keys, FEEL)
  run.events.push(...me.events.filter(e => e !== 'die'))
  if (me.status === 'dead') return die(run)

  run.ride = -1
  if (!b.grounded && b.vy >= 0) balloons.forEach((balloon, i) => {
    const old = balloonAt(balloon, run.t - 1), now = balloonAt(balloon, run.t)
    if (run.ride >= 0 || b.x >= now.x + DECK || b.x + BODY.w <= now.x) return
    if (feet > Math.max(old.y, now.y) + 0.01 || b.y + BODY.h < now.y) return
    b.y = now.y - BODY.h
    b.vy = 0; b.grounded = true; b.jumping = false
    run.ride = i
    if (!wasDown) run.events.push('land')
  })

  for (const s of map.springs)
    if (b.vy >= 0 && touching(b, { x: s.col * TILE + 1, y: s.row * TILE + 5, w: 18, h: 15 })) {
      b.vy = -9.2; b.grounded = false; b.jumping = false; b.coyote = 0
      run.events.push('spring')
    }

  if (b.grounded) {
    const row = Math.floor((b.y + BODY.h + 1) / TILE)
    for (const x of [b.x, b.x + BODY.w - 0.01]) {
      const col = Math.floor(x / TILE), i = row * map.width + col
      if (map.at(col, row) !== '~') continue
      if (!(run.t - (run.puffs[i] ?? -PUFF_BACK) < PUFF_BACK)) { run.puffs[i] = run.t; run.events.push('puff') }
    }
  }

  for (const [i, foe] of map.foes.entries()) {
    if (run.gone.includes(i)) continue
    const box = foeAt(foe, run.t)
    if (foe.kind === 'storm') {
      const bolt = { x: foe.col * TILE + 5, y: box.y + box.h, w: 10, h: foe.floor * TILE - box.y - box.h }
      if (box.state === 'strike' && touching(b, bolt)) return die(run)
    } else if (touching(b, box)) {
      // Crows can be jumped on. Hedgehogs cannot.
      if (foe.kind !== 'crow' || b.vy <= 0 || feet > box.y + 9) return die(run)
      run.gone.push(i)
      b.vy = keys & physics.INPUT.J ? -6.6 : -4.4
      b.jumping = false; b.grounded = false
      run.events.push('stomp')
    }
  }

  map.posts.forEach((post, i) => {
    if (i > run.post && touching(b, { x: post.col * TILE, y: post.row * TILE - 20, w: TILE, h: 40 })) {
      run.post = i
      run.events.push('light')
    }
  })
  if (me.status === 'won') run.done = true
}

export const clock = ticks => {
  const tenths = Math.floor(ticks / 6)
  return Math.floor(tenths / 600) + ':' + String(Math.floor(tenths / 10) % 60).padStart(2, '0') + '.' + tenths % 10
}
/** One star to arrive, one for all three stamps, one for beating the target time. */
export const stars = (level, best) => best ? 1 + (best.stamps === 3) + (best.time <= LEVELS[level].target * 60) : 0

function finish(s) {
  const run = s.run, old = s.best[run.level], stamps = run.me.collected.length
  s.last = { level: run.level, time: run.t, stamps, deaths: run.deaths, record: !old || run.t < old.time }
  // Best time and most stamps can come from different runs.
  s.best[run.level] = { time: Math.min(old?.time ?? run.t, run.t), stamps: Math.max(old?.stamps ?? 0, stamps) }
  s.open = Math.max(s.open, Math.min(LEVELS.length - 1, run.level + 1))
}

const whole = (n, max) => Number.isSafeInteger(n) && n >= 0 && n <= max
const check = (ok, what) => { if (!ok) throw Error('Broken save: ' + what) }

export const sky = {
  init: () => ({ open: 0, best: LEVELS.map(() => null), run: null, last: null }),
  step(s, commands) {
    for (const { type, args } of commands) {
      if (type === 'start' && whole(args, s.open)) { s.run = startRun(args); s.last = null }
      if (type === 'erase') s = sky.init()
      if (type === 'map') { s.run = null; s.last = null }
      if (type === 'keys' && s.run && !s.run.done) {
        advance(s.run, args & 15)
        if (s.run.done) finish(s)
      }
    }
    return s
  },
  encode: s => s,
  project: s => s,
  decode(s, version = 2) {
    // Version 1 was a one screen demo with nothing to carry over.
    if (version < 2) return sky.init()
    check(s && whole(s.open, LEVELS.length - 1) && Array.isArray(s.best) && s.best.length === LEVELS.length, 'progress')
    for (const b of s.best) check(b === null || (whole(b.time, 1e9) && whole(b.stamps, 3)), 'best')
    if (s.run === null) return s
    const r = s.run
    check(r && whole(r.level, s.open) && whole(r.t, 1e9) && whole(r.wait, RESPAWN) && whole(r.deaths, 1e9), 'run')
    const map = MAPS[r.level]
    check(whole(r.post + 1, map.posts.length) && whole(r.ride + 1, LEVELS[r.level].balloons?.length ?? 0), 'place')
    check(Array.isArray(r.gone) && Array.isArray(r.events) && r.puffs && typeof r.puffs === 'object' && typeof r.done === 'boolean', 'things')
    const b = r.me?.body
    check(b && ['x', 'y', 'vx', 'vy', 'coyote', 'jumpBuf', 'dropT'].every(k => Number.isFinite(b[k])), 'body')
    check(Array.isArray(r.me.collected) && r.me.collected.length <= 3 && r.me.collected.every(i => whole(i, map.stamps.length - 1)), 'stamps')
    return s
  },
}
