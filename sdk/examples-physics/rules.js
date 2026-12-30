// Last Straw: every rule of the game. Planck moves the pieces. What counts as a hit, a break or a win is decided here.
// A physics world cannot be saved as plain data. So a save holds how everything lay before the shot, the shot, and how many
// ticks ago it was fired. Loading fires it again: this copy of Planck gives the same result on every device.
import { Box, Circle, Edge, World, cos, sin } from './planck.js'
import { LEVELS } from './levels.js'

export const W = 22, HAND = { x: 2.3, y: 3 }, GRAVITY = 10, HZ = 60
const LONGEST = 12 * HZ // A shot is over after this, whatever still rolls.
/** w and h are the size in meters, or r for a round one. `tough` is how much hitting it takes. Without it nothing breaks it. */
export const KINDS = {
  crate: { w: 1, h: 1, density: 0.6, tough: 13 }, plank: { w: 3.2, h: 0.3, density: 0.6, tough: 12 }, post: { w: 0.3, h: 2, density: 0.7, tough: 12 }, beam: { w: 5.4, h: 0.3, density: 0.8, tough: 22 },
  stone: { w: 1, h: 1, density: 2.4 }, bale: { w: 1.4, h: 1, density: 0.25, rub: 0.9 }, keg: { w: 0.8, h: 0.9, density: 0.7, tough: 5 },
  crow: { r: 0.4, density: 0.5, tough: 5 }, king: { r: 0.62, density: 0.9, tough: 22 },
  pumpkin: { r: 0.48, density: 1.7 }, melon: { r: 0.4, density: 1.6 }, slice: { r: 0.27, density: 1.8 },
}
export const bird = k => k === 'crow' || k === 'king'
const shell = k => k === 'pumpkin' || k === 'melon' || k === 'slice'
/** The start of a shot. Angle in tenths of a degree, power from 0 to 1000. The aiming line uses this too. */
export const launch = (angle, power) => { const v = 6 + 11.5 * power / 1000, a = angle / 10 * 0.017453292519943295; return { x: HAND.x, y: HAND.y, vx: v * cos(a), vy: v * sin(a) } }
export const starsFor = left => Math.min(3, 1 + left)

const lay = ([k, x, y]) => ({ k, x, y: y + (KINDS[k].r ?? KINDS[k].h / 2), a: 0, hurt: 0 })
const round = n => Math.round(n * 1e4) / 1e4

/** Builds the physics world of a state. It also runs in the tests, where nobody looks. */
function build(pieces, shot) {
  const world = new World({ gravity: { x: 0, y: -GRAVITY } }), live = { world, things: [], hits: [], t: 0, quiet: 0, cleared: false }
  live.ground = world.createBody(); live.ground.createFixture({ shape: new Edge({ x: -30, y: 0 }, { x: 60, y: 0 }), friction: 0.7 })
  for (const p of pieces) add(live, p)
  const at = launch(shot.angle, shot.power)
  add(live, { k: shot.kind, x: at.x, y: at.y, a: 0, hurt: 0 }, at)
  world.on('post-solve', (contact, { normalImpulses }) => {
    const force = Math.max(...normalImpulses), a = contact.getFixtureA().getBody(), b = contact.getFixtureB().getBody()
    live.hits.push([a.getUserData(), b.getUserData(), force])
  })
  return live
}
function add(live, { k, x, y, a, hurt }, move) {
  const { w, h, r, density, rub = 0.6 } = KINDS[k], thing = { k, hurt, gone: false }
  // Everything sleeps until something touches it. Otherwise a stack would creep a little with every shot.
  thing.body = live.world.createBody({ type: 'dynamic', position: { x, y }, angle: a, awake: !!move, bullet: shell(k), fixedRotation: bird(k), angularDamping: r ? 1.5 : 0, linearVelocity: move ? { x: move.vx, y: move.vy } : { x: 0, y: 0 }, userData: thing })
  thing.body.createFixture({ shape: r ? new Circle(r) : new Box(w / 2, h / 2), density, friction: rub, restitution: bird(k) ? 0.3 : 0.1 })
  live.things.push(thing)
  return thing
}

/** One tick of a shot. Tells what happened, for the screen and the sound. */
function advance(live, tapped) {
  const news = [], tell = (type, thing, n = 0) => { const p = thing.body.getPosition(); news.push({ type, k: thing.k, x: round(p.x), y: round(p.y), n: round(n) }) }
  const drop = thing => { thing.gone = true; live.world.destroyBody(thing.body) }
  live.t++
  const melon = tapped && live.things.find(o => o.k === 'melon' && !o.gone)
  if (melon) {
    const p = melon.body.getPosition(), v = melon.body.getLinearVelocity(), at = { x: p.x, y: p.y }, go = { x: v.x, y: v.y }
    tell('burst', melon); drop(melon)
    for (const side of [-1, 0, 1]) add(live, { k: 'slice', x: at.x, y: at.y + side * 0.56, a: 0, hurt: 0 }, { vx: go.x * (1 + side * 0.06), vy: go.y + side * 3 })
  }
  live.hits.length = 0
  live.world.step(1 / HZ, 8, 3)

  const kegs = []
  let loudest = 0
  for (const [a, b, force] of live.hits) for (const [it, other] of [[a, b], [b, a]]) {
    if (!it || it.gone) continue
    if (bird(it.k) && !other || it.k === 'crow' && shell(other?.k)) it.fell = true // It touched the ground, or the shot touched it. The king only minds the ground.
    if (force < 1.2) continue
    if (force > loudest && force > 3) { loudest = force; live.loud = it }
    if (KINDS[it.k].tough) it.hurt += force
  }
  if (loudest) tell('hit', live.loud, loudest)
  for (const it of live.things) {
    if (it.gone) continue
    const p = it.body.getPosition(), out = p.x < -3 || p.x > W + 6 || p.y < -2
    if (bird(it.k) ? it.fell && (it.k === 'crow' || it.hurt > 6) || it.hurt >= KINDS[it.k].tough || out : out || it.hurt >= (KINDS[it.k].tough ?? Infinity)) {
      tell(bird(it.k) ? 'shoo' : it.k === 'keg' && !out ? 'boom' : 'break', it)
      if (it.k === 'keg' && !out) kegs.push({ x: p.x, y: p.y })
      drop(it)
    }
    it.fell = false
  }
  // A keg throws everything near it away, and hurts it.
  for (const k of kegs) for (const it of live.things) {
    if (it.gone) continue
    const p = it.body.getPosition(), dx = p.x - k.x, dy = p.y - k.y + 0.3, far = Math.sqrt(dx * dx + dy * dy) || 0.1
    if (far > 3.4) continue
    const push = 26 * (1 - far / 3.4)
    it.body.setAwake(true); it.body.applyLinearImpulse({ x: dx / far * push * 0.5, y: dy / far * push * 0.5 }, { x: p.x, y: p.y })
    if (KINDS[it.k].tough) it.hurt += push * 0.8
  }

  const still = live.things.every(o => { if (o.gone || !o.body.isAwake()) return true; const v = o.body.getLinearVelocity(); return Math.abs(v.x) + Math.abs(v.y) + Math.abs(o.body.getAngularVelocity()) < 0.12 })
  live.quiet = still ? live.quiet + 1 : 0
  const enough = live.quiet > 24 || live.t >= LONGEST
  if (enough && !live.cleared) { // First the pumpkin goes. What leaned on it may still fall.
    live.cleared = true; live.quiet = 0
    for (const o of live.things) if (!o.gone && shell(o.k)) { tell('puff', o); drop(o) } // This wakes what it touched.
    return { news, over: false }
  }
  return { news, over: live.cleared && (live.quiet > 24 || live.t >= LONGEST + 3 * HZ) }
}

const worlds = new WeakMap()
/** The world of the shot in the air. After loading, the shot is fired again up to where it was. */
function worldOf(s) {
  let live = worlds.get(s.shot)
  if (live?.t !== s.shot.t) { live = build(s.pieces, s.shot); while (live.t < s.shot.t) advance(live, live.t === s.shot.tap); worlds.set(s.shot, live) }
  return live
}
const places = live => live.things.filter(o => !o.gone).map(o => { const p = o.body.getPosition(); return { k: o.k, x: round(p.x), y: round(p.y), a: round(o.body.getAngle()), hurt: round(o.hurt) } })
const note = (s, news) => { for (const n of news) s.news = [...s.news.slice(-19), { id: ++s.told, ...n }] }

const start = (s, level) => Object.assign(s, { level, pieces: LEVELS[level].pieces.map(lay), left: LEVELS[level].shots, shot: null, end: null })
const whole = (n, max) => Number.isInteger(n) && n >= 0 && n <= max
const check = (ok, what) => { if (!ok) throw Error('Broken save: ' + what) }
export const farm = {
  init: () => ({ open: 0, best: LEVELS.map(() => 0), level: null, pieces: [], left: '', shot: null, end: null, news: [], told: 0 }),
  step(s, commands) {
    for (const { type, args } of commands) {
      if (type === 'start' && whole(args, s.open)) start(s, args)
      if (type === 'leave') Object.assign(s, { level: null, pieces: [], left: '', shot: null, end: null })
      if (type === 'fire' && s.left && !s.shot && !s.end && Array.isArray(args) && whole(args[0], 850) && whole(args[1], 1000)) {
        s.shot = { kind: s.left[0] === 'm' ? 'melon' : 'pumpkin', angle: args[0], power: args[1], t: 0, tap: null }
        s.left = s.left.slice(1); note(s, [{ type: 'fire', k: s.shot.kind, ...HAND, n: args[1] / 1000 }])
      }
      if (type === 'tap' && s.shot?.kind === 'melon' && s.shot.tap === null && s.shot.t > 3) s.shot.tap = s.shot.t
    }
    if (!s.shot) return s
    const live = worldOf(s), { news, over } = advance(live, live.t === s.shot.tap)
    s.shot.t = live.t; note(s, news)
    if (over) {
      s.pieces = places(live); s.shot = null
      if (!s.pieces.some(p => bird(p.k))) { s.end = 'won'; s.best[s.level] = Math.max(s.best[s.level], starsFor(s.left.length)); s.open = Math.max(s.open, Math.min(s.level + 1, LEVELS.length - 1)) } else if (!s.left) s.end = 'lost'
      if (s.end) note(s, [{ type: s.end, k: '', x: W / 2, y: 5, n: s.left.length }])
    }
    return s
  },
  encode: s => s,
  /** What the screen sees: the pieces where they are now, also in the middle of a shot. */
  project: ({ pieces, ...s }) => ({ ...s, things: s.shot ? places(worldOf({ pieces, ...s })) : pieces }),
  decode(s) {
    check(s && whole(s.open, LEVELS.length - 1) && Array.isArray(s.best) && s.best.length <= LEVELS.length && s.best.every(n => whole(n, 3)) && whole(s.told, 1e9), 'progress')
    check((s.level === null || whole(s.level, s.open)) && [null, 'won', 'lost'].includes(s.end) && typeof s.left === 'string' && /^[pm]{0,9}$/.test(s.left), 'level')
    check(Array.isArray(s.pieces) && s.pieces.length < 80 && s.pieces.every(p => p && Object.hasOwn(KINDS, p.k) && [p.x, p.y, p.a, p.hurt].every(n => Math.abs(n) < 1e4)), 'pieces')
    check(s.shot === null || s.shot && ['pumpkin', 'melon'].includes(s.shot.kind) && whole(s.shot.angle, 850) && whole(s.shot.power, 1000) && whole(s.shot.t, LONGEST + 3 * HZ) && (s.shot.tap === null || whole(s.shot.tap, s.shot.t)), 'shot')
    check(Array.isArray(s.news) && s.news.length <= 20 && s.news.every(n => whole(n?.id, 1e9) && Number.isFinite(n.x) && Number.isFinite(n.y)), 'news')
    while (s.best.length < LEVELS.length) s.best.push(0) // The game has more levels than when this was saved.
    if (s.best[s.open]) s.open = Math.min(s.open + 1, LEVELS.length - 1)
    return s
  },
}
