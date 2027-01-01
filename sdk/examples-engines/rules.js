// Bee Line: every rule of the game. Nothing here knows how it is drawn, so any engine can show it.
import { runtime } from './sdk.js'

export const W = 12, H = 10, HIVE = { x: 6, y: 8.7, r: 1.1 } // The garden, in meters.
export const TICKS = 30, ROUND = 60 * TICKS, FULL = 6
export const STARS = [250, 450, 650]
const FLOWERS = [[1.3, 1.5], [3.9, 1], [6.4, 1.7], [9, 1], [10.9, 2.3], [2.5, 3.6], [5, 3.7], [8.1, 3.6], [10.6, 5], [1.2, 5.8], [3.7, 6], [8.5, 6.1], [1.7, 8.4], [10.6, 8.2]]
const ARRIVE = [0, 0, 20 * TICKS, 38 * TICKS] // When each wasp joins.
const CHASE = 75, CALM = 60, STUNG = 30

/** What a load is worth: 10, 30, 60, 100, 150, 210. */
export const worth = load => 5 * load * (load + 1)
/** Meters a second. A wasp in a chase makes 3.3, so two flowers are safe to carry and three are not. */
export const speed = load => 4.3 - 0.36 * load
export const starsFor = score => STARS.filter(n => score >= n).length

const start = s => {
  const rng = runtime.makeRng(s.seed)
  const wasps = ARRIVE.map((at, i) => ({ x: i % 2 ? W - 0.5 : 0.5, y: 0.5 + i % 3 * 1.5, tx: 2 + rng() * 8, ty: 1 + rng() * 5, at, chase: 0, calm: 0 }))
  return { ...s, seed: rng.state(), on: true, t: 0, score: 0, record: false, bee: { x: HIVE.x, y: HIVE.y - 1.4, dx: 0, dy: -1, moving: false, load: 0, stung: 0 },
    flowers: FLOWERS.map((_, i) => ({ wait: i % 3 * 40 })), wasps, news: [] }
}
/** Something to show or hear. Each has a number, so a screen knows which ones it has shown. */
const tell = (s, type, x, y, n = 0) => { s.news = [...s.news.slice(-7), { id: ++s.told, type, x, y, n }] }
const near = (a, b, r) => Math.hypot(a.x - b.x, a.y - b.y) < r
function go(who, dx, dy, step) {
  const far = Math.hypot(dx, dy) || 1
  who.x = Math.max(0.4, Math.min(W - 0.4, who.x + dx / far * step))
  who.y = Math.max(0.4, Math.min(H - 0.4, who.y + dy / far * step))
}

function tick(s, [x, y]) {
  const { bee } = s, rng = runtime.makeRng(s.seed)
  s.t++
  bee.moving = !!(x || y) && !bee.stung
  if (bee.stung) bee.stung--
  else if (bee.moving) { const far = Math.hypot(x, y); bee.dx = x / far; bee.dy = y / far; go(bee, x, y, speed(bee.load) * Math.min(1, far / 8) / TICKS) }

  s.flowers.forEach((f, i) => {
    const at = { x: FLOWERS[i][0], y: FLOWERS[i][1] }
    if (f.wait) { f.wait--; return }
    if (bee.load < FULL && !bee.stung && near(bee, at, 0.6)) { bee.load++; f.wait = Math.round((5 + rng() * 4) * TICKS); tell(s, 'pick', at.x, at.y, bee.load) }
  })
  if (bee.load && near(bee, HIVE, HIVE.r)) {
    s.score += worth(bee.load)
    tell(s, 'home', HIVE.x, HIVE.y, worth(bee.load))
    bee.load = 0
  }

  for (const w of s.wasps) {
    if (s.t < w.at) continue
    const safe = near(bee, HIVE, 2) || bee.stung || !bee.load
    if (w.calm) w.calm--
    else if (!w.chase && !safe && near(w, bee, 2.4)) { w.chase = CHASE; tell(s, 'angry', w.x, w.y) }
    if (w.chase && (safe || !--w.chase)) { w.chase = 0; w.calm = CALM }
    if (w.chase) go(w, bee.x - w.x, bee.y - w.y, 3.3 / TICKS)
    else {
      if (near(w, { x: w.tx, y: w.ty }, 0.3)) { w.tx = 0.6 + rng() * (W - 1.2); w.ty = 0.6 + rng() * 6 }
      go(w, w.tx - w.x, w.ty - w.y, 1.7 / TICKS)
    }
    if (w.chase && near(w, bee, 0.5)) {
      tell(s, 'sting', bee.x, bee.y, bee.load)
      bee.load = 0; bee.stung = STUNG; w.chase = 0; w.calm = CALM
    }
  }
  s.seed = rng.state()
  if (s.t >= ROUND) { s.on = false; s.rounds++; s.record = s.score > s.best; s.best = Math.max(s.best, s.score); tell(s, 'end', bee.x, bee.y) }
}

const whole = (n, max) => Number.isInteger(n) && n >= 0 && n <= max
const inside = p => p && Number.isFinite(p.x) && Number.isFinite(p.y) && p.x >= 0 && p.x <= W && p.y >= 0 && p.y <= H
const check = (ok, what) => { if (!ok) throw Error('Broken save: ' + what) }
export const garden = {
  init: (a, b) => ({ ...start({ seed: Number.isInteger(a) ? a : Number.isInteger(b) ? b : 7, told: 0, best: 0, rounds: 0 }), on: false }),
  step(s, commands) {
    for (const { type, args } of commands) {
      if (type === 'start') s = start(s)
      if (type === 'fly' && s.on && Array.isArray(args) && args.length === 2 && args.every(n => whole(n + 8, 16))) tick(s, args)
    }
    return s
  },
  encode: s => s,
  project: s => s,
  decode(s) {
    check(s && [s.t, s.score, s.best, s.rounds, s.told].every(n => whole(n, 1e9)) && Number.isInteger(s.seed) && typeof s.on === 'boolean' && s.t <= ROUND, 'numbers')
    // The game has other flowers or wasps than when this was saved. That round is over, and the records stay.
    if (Array.isArray(s.flowers) && Array.isArray(s.wasps) && (s.flowers.length !== FLOWERS.length || s.wasps.length !== ARRIVE.length)) return { ...start({ seed: s.seed, told: s.told, best: s.best, rounds: s.rounds }), on: false }
    check(inside(s.bee) && whole(s.bee.load, FULL) && whole(s.bee.stung, STUNG) && Number.isFinite(s.bee.dx) && Number.isFinite(s.bee.dy), 'bee')
    check(Array.isArray(s.flowers) && s.flowers.length === FLOWERS.length && s.flowers.every(f => whole(f?.wait, 1e4)), 'flowers')
    check(Array.isArray(s.wasps) && s.wasps.length === ARRIVE.length && s.wasps.every(w => inside(w) && Number.isFinite(w.tx) && Number.isFinite(w.ty) && whole(w.chase, CHASE) && whole(w.calm, CALM) && whole(w.at, ROUND)), 'wasps')
    check(Array.isArray(s.news) && s.news.length <= 8 && s.news.every(n => whole(n?.id, 1e9) && Number.isFinite(n.x) && Number.isFinite(n.y)), 'news')
    return s
  },
}

/** Everything an engine has to draw, `a` of the way from the last tick to this one. Plain numbers, no engine types. */
export function look(before, now, a) {
  const from = before.t <= now.t && now.t - before.t < 9 ? before : now, mix = (p, q) => p + (q - p) * a
  const place = (p, q) => ({ x: mix(p.x, q.x), y: mix(p.y, q.y) })
  return {
    time: now.t / TICKS, news: now.news,
    bee: { ...now.bee, ...place(from.bee, now.bee), angle: Math.atan2(now.bee.dy, now.bee.dx) },
    flowers: now.flowers.map((f, i) => ({ x: FLOWERS[i][0], y: FLOWERS[i][1], open: !f.wait, bud: Math.max(0, 1 - f.wait / 270) })),
    wasps: now.wasps.map((w, i) => ({ ...place(from.wasps[i], w), here: now.t >= w.at, angry: w.chase > 0,
      angle: w.chase ? Math.atan2(now.bee.y - w.y, now.bee.x - w.x) : Math.atan2(w.ty - w.y, w.tx - w.x) })),
  }
}
