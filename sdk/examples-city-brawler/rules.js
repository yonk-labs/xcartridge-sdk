// The game with no screen: one walk through the back alleys, a 60th of a second at a time. Nothing here reads a clock or
// Math.random, so the same inputs always give the same game.
// The alleys and the bar come from the SDK's `places`. What a blow does comes from `combos` in `combat`: x runs along the
// alley, y across it, z up. Walls, the gang's wits, throwing and the fights along the way are added here.
import { combat, places } from './sdk.js'
import { ALLEYS, BLOWS, BULL, DEE, FLYING, FOES, FOOD, HEAT, HURL, KNEE, LOB, MENU, MODES, QUAKE, REEL, S, SHIFT_NAMES, THROW, WEAPONS } from './data.js'
export { ALLEYS, BLOWS, FOES, FOOD, MENU, MODES, S, WEAPONS }

const { combos } = combat, sign = v => v < 0 ? -1 : 1, clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v)), flat = (a, b) => Math.hypot(a.x - b.x, a.y - b.y)
/** The next number of a run's own dice, 0 to 1. */
function roll(run) { run.dice = (run.dice + 0x6d2b79f5) >>> 0; let t = run.dice; t = Math.imul(t ^ t >>> 15, t | 1); t ^= t + Math.imul(t ^ t >>> 7, t | 61); return ((t ^ t >>> 14) >>> 0) / 4294967296 }
const pick = (run, list) => list[Math.floor(roll(run) * list.length)]

// ---- The alleys. Everything about one follows from a few values, and is kept once it is made. ----
const LONG = 7.5 // half the length of a fight, in squares
const kept = new Map(), once = (key, make) => { if (!kept.has(key)) kept.set(key, make()); return kept.get(key) }
/** An alley nobody has seen before, a little harder each time. */
function shift(seed, n) {
  const run = { dice: (seed + n * 7919) >>> 0 }, cost = { punk: 1, blade: 1.6, bottler: 1.5, lid: 1.8, bruiser: 3.2 }, kinds = Object.keys(cost)
  const wave = worth => { const out = []; while (out.length < 5) { const can = kinds.filter(k => cost[k] <= worth); if (!can.length) break; const k = pick(run, can); out.push(k); worth -= cost[k] } return out }
  const worth = 2.4 + n * 0.45, king = pick(run, [['knuckles'], ['ace', 'deuce'], ['lady'], ['king']])
  return { name: SHIFT_NAMES[Math.floor(roll(run) * SHIFT_NAMES.length)], king: king.map(k => FOES[k].name).join(' and '), seed: 100 + Math.floor(roll(run) * 9000), light: pick(run, ['day', 'sunset', 'night']), intro: `Shift ${n}. An alley you have never seen.`,
    fights: [...Array.from({ length: 3 }, (_, i) => Array.from({ length: 1 + (i + n > 2) }, () => wave(worth + i * 0.5))), [king, ...n > 3 ? [wave(worth * 0.6)] : []]],
    // Some shifts lead through the old quarter.
    era: roll(run) < 0.3 ? 'japan' : 'cel' }
}
export const alleyOf = run => run.shift ? once(`shift ${run.seed} ${run.shift}`, () => shift(run.seed, run.shift)) : ALLEYS[run.alley]
/** The region of an alley, with its bar if it has one, where its fights are, and where one can walk. */
export function placeOf(run) {
  const alley = alleyOf(run)
  return once(`place ${alley.seed} ${alley.era}`, () => {
    let region = places.makeRegion({ seed: alley.seed, era: alley.era ?? 'cel', setting: 'alley', size: 'small', under: [] })
    const belt = places.beltOf(region), far = region.map.width, n = alley.fights.length
    // A fight wants a straight piece of alley. Each one takes the nearest to where it would like to be.
    const straight = x => { for (let c = Math.floor(x - 6); c <= x + 6; c++) if (!belt[c] || belt[c].top !== belt[Math.floor(x)].top || belt[c].end - belt[c].top !== 8) return false; return true }
    const stops = Array.from({ length: n }, (_, i) => { const want = 17 + (far - 34) * i / (n - 1); for (let d = 0; ; d++) for (const x of [want - d, want + d]) if (x > LONG && x < far - LONG && (d > 14 || straight(x))) return Math.round(x) })
    if (alley.room) {
      // The bar is behind the back door nearest to where the last fight would be.
      const doors = region.doors.filter(d => !d.hatch && d.spot.y < belt[Math.floor(d.spot.x)].top + 2), door = places.nearestTo(doors.map(d => ({ ...d.spot, id: d.id })), { x: stops[n - 1], y: belt[stops[n - 1]].top })
      region = places.withPlace(region, { id: 'room', name: alley.room.name, place: alley.room.place, spot: { door: null, level: 0, x: door.x, y: door.y, turn: 0 } })
      stops[n - 1] = Math.round(door.x)
    }
    return { region, belt, stops, alley: ground(region.map), room: alley.room ? ground(places.placeAt(region, 'room')) : null }
  })
}
const ground = map => ({ map, open: map.tiles.map((row, y) => row.map((_, x) => places.walkable(map, x, y))) })
/** Where the player is now: the alley or the bar. */
export const groundOf = run => run.inside ? placeOf(run).room : placeOf(run).alley
const free = (g, x, y) => !!g.open[Math.floor(y / S)]?.[Math.floor(x / S)]
const stands = (g, x, y) => free(g, x - 9, y - 5) && free(g, x + 9, y - 5) && free(g, x - 9, y + 5) && free(g, x + 9, y + 5)
/** Moves someone, along walls where they are. Returns how far they got. */
function walk(g, f, dx, dy, fence) {
  const x = fence ? clamp(f.x + dx, fence.l * S, fence.r * S) : f.x + dx, was = { x: f.x, y: f.y }
  if (stands(g, x, f.y)) f.x = x
  if (stands(g, f.x, f.y + dy)) f.y += dy
  return flat(f, was)
}
/** True when there is room for a person here. In pixels. */
export const canStand = (run, x, y) => stands(groundOf(run), x, y)
/** The next point on the way from one place to another, round bins and boxes. Null when there is no way. In pixels. */
export function wayTo(run, from, to) {
  const { map } = groundOf(run), way = places.walkWay(map, { x: from.x / S, y: from.y / S }, { x: clamp(to.x / S, 1, map.width - 1), y: clamp(to.y / S, 1, map.height - 1) })
  const next = way.find((p, i) => i && Math.hypot(p.x * S - from.x, p.y * S - from.y) > 8)
  return next ? { x: next.x * S, y: next.y * S } : null
}
/** Whoever was let go or thrown inside something steps to the nearest free ground. */
function settle(g, f) {
  for (let far = 3; far < 2000; far += 3) for (let i = 0; i < 16; i++) { const x = f.x + Math.cos(i / 16 * 6.2832) * far, y = f.y + Math.sin(i / 16 * 6.2832) * far; if (stands(g, x, y)) { f.x = x; f.y = y; return } }
}
/** The walls left and right of someone who flies. */
function walls(g, f) {
  let left = f.x, right = f.x
  while (f.x - left < 320 && stands(g, left - 8, f.y)) left -= 8
  while (right - f.x < 320 && stands(g, right + 8, f.y)) right += 8
  return { ...combos.DEFAULT_COMBAT_CONFIG, left, right, depthTol: DEPTH, comboCap: 8 }
}
const fenceOf = run => run.lock ?? (run.inside ? { l: 1, r: groundOf(run).map.width - 1 } : { l: 1, r: groundOf(run).map.width - 1 })

// ---- Blows, with the numbers of a mode ----
const toned = (move, times, what) => once(`${what} ${move.id} ${times.toFixed(3)}`, () => ({ ...move, damage: Math.max(1, Math.round(move.damage * times)) }))
/** Falling again and again in one fight makes it a little kinder. */
const harm = run => MODES[run.mode].hurt * (1 - Math.min(4, Math.max(0, run.tries - 1)) * 0.13) * (1 + (run.shift ? run.shift * 0.03 : run.alley * 0.05))
const heroBlow = (run, id) => toned(BLOWS[id], id === 'kick' || id === 'round' || id === 'flykick' ? run.has.boots ? 1.5 : 1 : 1, 'dee')
const foeBlow = (run, f, move) => toned(move, harm(run) * (f.angry ? 1.2 : 1), f.kind)

// ---- Who is there ----
const person = (id, team, x, y, more) => ({ ...combos.createFighter({ id, team, x, y }), walked: 0, ...more })
function addFoe(run, kind, x, y, more = {}) {
  const k = FOES[kind], hp = Math.round(k.hp * MODES[run.mode].tough * (run.shift ? 1 + run.shift * 0.04 : 1))
  const f = person('f' + run.next++, 'foe', x, y, { kind, hp, full: hp, wait: 40 + Math.floor(roll(run) * 50), side: x < run.hero.x ? -1 : 1, stuck: 0, blows: 0, next: 0, facing: x < run.hero.x ? 1 : -1, invuln: 26, ...more })
  if (k.big) f.hurtbox = { x: -12 * k.big, y: 0, w: 24 * k.big, h: 60 * k.big }
  if (k.poise) f.poise = k.poise
  run.foes.push(f)
  return f
}
export const alive = run => run.foes.filter(f => f.state !== 'dead' && f.hp > 0)
/** The Kings who still stand, for the bar at the top. */
export const kings = run => run.foes.filter(f => FOES[f.kind].king && f.hp > 0)

/** A wave comes out of the back doors in sight, and in from both ends. */
function wave(run, kinds) {
  const g = groundOf(run), { region, belt } = placeOf(run), { l, r } = fenceOf(run), h = run.hero, ways = []
  if (run.inside) { const m = g.map; for (let y = 8; y < m.height - 2; y += 3) for (const x of [2.5, m.width - 2.5]) if (stands(g, x * S, y * S) && Math.abs(x * S - h.x) > 150) ways.push({ x: x * S, y: y * S }) }
  else {
    for (const d of region.doors) if (!d.hatch && d.id !== 'room' && d.spot.x > l + 1 && d.spot.x < r - 1 && d.spot.y < belt[Math.floor(d.spot.x)].top + 2 && Math.abs(d.spot.x * S - h.x) > 90) ways.push({ x: d.spot.x * S, y: d.spot.y * S, door: d.id })
    for (const x of [r + 1.5, l - 1.5]) for (const part of [0.35, 0.75]) { const c = belt[Math.floor(x)]; if (c && x > 1.5) { const y = (c.top + (c.end - c.top) * part) * S; if (stands(g, x * S, y)) ways.push({ x: x * S, y }) } }
  }
  if (!ways.length) ways.push({ x: (r - 1) * S, y: h.y })
  const from = Math.floor(roll(run) * ways.length)
  kinds.forEach((kind, i) => {
    const way = ways[(from + i) % ways.length], f = addFoe(run, kind, way.x, way.y + (Math.floor(i / ways.length) % 2 ? 9 : 0))
    if (!stands(g, f.x, f.y)) f.y = way.y
    if (way.door) run.events.push({ type: 'door', id: way.door, x: way.x, y: way.y })
  })
  run.wave++
  if (kinds.some(k => FOES[k].king)) run.events.push({ type: 'king', name: alleyOf(run).king })
}

// ---- Dee ----
const HAND = { x: 26, z: 42 }
const say = (run, type, at, more = {}) => run.events.push({ type, x: at.x, y: at.y, z: at.z ?? 0, ...more })
const heldFoe = run => run.hold && run.foes.find(f => f.id === run.hold.id)
const begin = (run, id) => {
  const h = run.hero
  if (!combos.startAttack(h, heroBlow(run, id))) return false
  say(run, 'swish', h, { move: id })
  return true
}
/** Who can be taken by the collar: close, in front, and not somebody heavy who still stands firm. */
export function inReach(run) {
  const h = run.hero
  if (h.state !== 'idle' || h.hop || run.hold) return null
  return alive(run).filter(f => !f.held && (f.state === 'idle' || f.state === 'hitstun') && f.z <= 0 && !f.bull && f.invuln <= 0 && (!FOES[f.kind].heavy && !FOES[f.kind].king || f.tired > 0) && (f.x - h.x) * h.facing > -6 && Math.abs(f.x - h.x) < DEE.reach && Math.abs(f.y - h.y) < 22)
    .sort((a, b) => flat(a, h) - flat(b, h))[0] ?? null
}
/** How far a blow reaches into the picture, up or down the alley. */
const DEPTH = 22
/** The nearest of a list that is no further away than this. */
const closest = ({ hero: h }, list, wide, deep) => list.filter(i => Math.abs(i.x - h.x) < wide && Math.abs(i.y - h.y) < deep).sort((a, b) => flat(a, h) - flat(b, h))[0] ?? null
export const weaponNear = run => run.hero.hop || run.hold ? null : closest(run, run.items.filter(i => WEAPONS[i.kind]), 46, 32)
/** What Dee stands next to and what it is good for: a weapon to `take`, food that waits because she is `full`, a crate to `break`. Or null. */
export function useful(run) {
  if (run.hero.hop || run.hold) return null
  const weapon = weaponNear(run), food = run.hero.hp >= most(run) && closest(run, run.items.filter(i => FOOD[i.kind]), 46, 32), crate = closest(run, run.boxes.filter(b => (b.x - run.hero.x) * run.hero.facing > 0), 49, DEPTH)
  return weapon ? { ...weapon, does: 'take' } : food ? { ...food, does: 'full' } : crate ? { kind: 'box', x: crate.x, y: crate.y, does: 'break' } : null
}
function pickUp(run, item) {
  const h = run.hero
  run.items = run.items.filter(i => i !== item)
  if (run.weapon) run.items.push({ kind: run.weapon.kind, x: h.x, y: h.y, uses: run.weapon.uses, t: 0 })
  run.weapon = { kind: item.kind, uses: item.uses }
  say(run, 'take', h, { kind: item.kind })
}
function let_go(run) { const f = heldFoe(run); if (f) f.held = false; run.hold = null }
function toss(run, dir) {
  const h = run.hero, f = heldFoe(run), far = run.has.arm ? 1.25 : 1
  let_go(run)
  h.facing = dir
  Object.assign(f, { x: h.x + dir * 14, y: h.y, state: 'air', stateT: 0, z: 20, vz: THROW.vz, vx: dir * THROW.vx * far / Math.sqrt(FOES[f.kind].big ?? 1), juggleLocked: true, bounceOk: true, bounced: false, attack: null, thrown: [], tired: 0, facing: -dir })
  if (!stands(groundOf(run), f.x, f.y)) f.x = h.x
  h.toss = 22
  say(run, 'throw', h)
}
function control(run, input) {
  const h = run.hero, g = groundOf(run), long = Math.hypot(input.x, input.y), x = long > 1 ? input.x / long : input.x, y = long > 1 ? input.y / long : input.y
  // A press a moment too early still counts.
  for (const key of ['spin', 'punch', 'kick', 'jump', 'grab']) if (input[key]) run.want = { key, t: 11 }
  if (run.want && !run.want.t--) run.want = null
  if (h.toss) h.toss--
  if (h.state !== 'idle') { let_go(run); return }
  const want = run.want?.key, done = () => { run.want = null }
  // Held by the collar: Punch gives a knee, Grab, Kick or a push of the stick throws.
  const f = heldFoe(run)
  if (run.hold && (!f || f.hp <= 0 || --run.hold.t <= 0)) let_go(run)
  else if (f) {
    f.x = h.x + h.facing * HAND.x; f.y = h.y + 1; f.facing = -h.facing; f.state = 'hitstun'; f.stateT = 3; f.vx = 0
    if (run.hold.knee) { run.hold.knee--; return }
    if (want === 'punch') {
      done(); run.hold.knees++; run.hold.knee = 20; f.hp -= KNEE.damage; run.freeze = 4
      say(run, 'hit', { x: f.x, y: f.y, z: 30 }, { move: 'knee', who: f.id, by: 'dee', damage: KNEE.damage, result: 'hitstun' }); score(run, HEAT.hit)
      if (f.hp <= 0) { toss(run, h.facing); f.vx *= 0.5 } else if (run.hold.knees >= KNEE.most) toss(run, h.facing)
    } else if (want) { done(); toss(run, Math.abs(x) > 0.3 ? sign(x) : h.facing) }
    return
  }
  if (h.hop) {
    if (!h.attack && (want === 'kick' || want === 'punch')) { done(); begin(run, 'flykick') }
    walk(g, h, h.drift, y * 0.7, fenceOf(run))
    h.z += h.vz; h.vz -= combos.DEFAULT_COMBAT_CONFIG.gravity
    if (h.z <= 0) { h.z = h.vz = 0; h.hop = false; h.attack = null; h.land = 5; say(run, 'land', h) }
    return
  }
  if (h.land) { h.land--; return }
  if (h.attack) {
    const { move, frame } = h.attack
    if (move.dash && frame <= move.startup + move.active) walk(g, h, h.facing * move.dash, 0, fenceOf(run))
    const next = want === 'punch' ? { jab: 'cross', cross: 'upper' }[move.id] : want === 'kick' ? { jab: 'kick', cross: 'round' }[move.id] : null
    if (next && combos.tryChain(h, heroBlow(run, next))) { done(); if (Math.abs(x) > 0.4) h.facing = sign(x); say(run, 'swish', h, { move: next }) }
    return
  }
  if (Math.abs(x) > 0.15) h.facing = sign(x)
  if (want === 'spin' && run.heat >= HEAT.full) { done(); run.heat = 0; h.invuln = Math.max(h.invuln, 26); begin(run, 'spin'); return }
  if (want === 'punch') {
    // With nobody to hit, a punch over a weapon takes it.
    const item = !run.weapon && alive(run).every(f => flat(f, h) > 90) && weaponNear(run)
    done()
    if (item) pickUp(run, item); else begin(run, run.weapon ? 'swing' : 'jab')
    return
  }
  if (want === 'kick') { done(); begin(run, run.has.barge && h.ran > 24 ? 'barge' : 'kick'); return }
  if (want === 'jump') { done(); h.hop = true; h.vz = DEE.jump; h.drift = x * DEE.speed * 1.05; say(run, 'jump', h); return }
  if (want === 'grab') {
    const near = inReach(run), item = weaponNear(run)
    done()
    if (near) { near.held = true; near.attack = null; run.hold = { id: near.id, t: KNEE.hold, knees: 0, knee: 0 }; if (near.x !== h.x) h.facing = sign(near.x - h.x); say(run, 'grab', near) }
    else if (item) pickUp(run, item)
    else if (run.weapon) { run.shots.push({ kind: 'weapon', what: run.weapon.kind, team: 'hero', x: h.x + h.facing * 20, y: h.y, z: 38, vx: h.facing * 9, vy: 0, vz: 0.6, t: 0, hit: [] }); run.weapon = null; h.toss = 22; say(run, 'throw', h) }
    return
  }
  const went = walk(g, h, x * DEE.speed, y * DEE.deep, fenceOf(run))
  h.walked += went; h.pace = went
  h.ran = Math.abs(x) > 0.85 && went > 1 ? h.ran + 1 : 0
}
function score(run, heat, stop) {
  run.heat = Math.min(HEAT.full, run.heat + heat * (run.has.coffee ? 1.5 : 1))
  run.chain = { n: run.chain.n + 1, t: 95 }
  run.tally.chain = Math.max(run.tally.chain, run.chain.n)
}

// ---- The gang ----
const turnTo = (run, f) => { f.facing = run.hero.x < f.x ? -1 : 1 }
/** Walks towards a point, around what is in the way. */
function go(run, f, x, y, pace = 1) {
  // Nobody waits where Dee cannot get at them.
  const { l, r } = fenceOf(run), g = groundOf(run), k = FOES[f.kind]
  x = clamp(x, (l + 0.4) * S, (r - 0.4) * S)
  const dx = x - f.x, dy = y - f.y, far = Math.hypot(dx, dy)
  if (far < 3) { f.pace = 0; return }
  let ux = dx / far, uy = dy / far
  if (f.stuck > 14) {
    // Something is in the way. Ask the map for the way round now and then.
    if (!f.way || run.t % 20 === 0) f.way = wayTo(run, f, { x, y }) ?? wayTo(run, f, run.hero)
    if (f.way) { const a = f.way.x - f.x, b = f.way.y - f.y, d = Math.hypot(a, b) || 1; ux = a / d; uy = b / d; if (d < 6) f.way = null }
  }
  const step = Math.min(far, k.speed * pace * (f.angry ? 1.2 : 1)), went = walk(g, f, ux * step, uy * step * 0.8)
  f.stuck = went < step * 0.4 ? Math.min(40, f.stuck + 1) : Math.max(0, f.stuck - 0.25)
  f.walked += went; f.pace = went
}
const busy = run => run.foes.filter(f => f.hp > 0 && (f.attack || f.bull || f.lob)).length
function strike(run, f, move) { if (combos.startAttack(f, foeBlow(run, f, move))) { f.wait = Math.round(FOES[f.kind].rest * MODES[run.mode].rest * (0.7 + roll(run) * 0.6)); say(run, 'warn', f, { move: move.show, who: f.id }); return true } }
function think(run, f) {
  const h = run.hero, k = FOES[f.kind], g = groundOf(run)
  f.pace = 0
  if (f.open) f.open--
  if (f.state !== 'idle' || f.held || f.hp <= 0) { f.bull = f.lob = null; return }
  if (f.tired) { f.tired--; return }
  if (f.poise < k.poise && run.t % 45 === 0) f.poise++
  if (f.attack) {
    const { move, frame } = f.attack
    if (frame < move.startup - 8) turnTo(run, f)
    if (move.dash && frame > move.startup && frame <= move.startup + move.active) f.walked += walk(g, f, f.facing * move.dash, 0)
    return
  }
  if (f.bull) return charge(run, f)
  if (f.lob) {
    turnTo(run, f)
    if (--f.lob.t > 0) return
    // It lands where Dee stood when it left the hand.
    const long = f.lob.what === 'bottle' ? LOB.fly : 0
    if (f.lob.what === 'bottle') run.shots.push({ kind: 'bottle', team: 'foe', x: f.x, y: f.y, z: 56, vx: (h.x - f.x) / long, vy: (h.y - f.y) / long, vz: combos.DEFAULT_COMBAT_CONFIG.gravity * long / 2 - 56 / long, t: 0, to: { x: h.x, y: h.y }, hit: [] })
    if (f.lob.what === 'lid') { f.bare = 1; run.shots.push({ kind: 'lid', team: 'foe', from: f.id, x: f.x + f.facing * 18, y: f.y, z: 36, vx: f.facing * HURL.speed, vy: 0, vz: 0, t: 0, hit: [] }) }
    if (f.lob.what === 'quake') { run.shots.push({ kind: 'quake', team: 'foe', x: f.x, y: f.y, z: 0, vx: 0, vy: 0, vz: 0, t: 0, far: 10, hit: [] }); say(run, 'quake', f) }
    say(run, 'hurl', f, { what: f.lob.what })
    f.lob = null
    return
  }
  turnTo(run, f)
  if (h.state === 'dead' || run.wait) return go(run, f, h.x + f.side * 130, h.y + (f.id.length % 3 - 1) * 40, 0.6)
  f.wait--
  const dx = h.x - f.x, dy = h.y - f.y, far = Math.abs(dx), may = busy(run) < MODES[run.mode].crowd || k.king && !run.foes.some(o => o !== f && FOES[o.kind].king && (o.attack || o.bull || o.lob))
  // Two on one side is a crowd, so the next one walks round.
  if (run.t % 60 === f.id.charCodeAt(1) % 60) { const same = alive(run).filter(o => o !== f && o.side === f.side).length, other = alive(run).filter(o => o !== f && o.side !== f.side).length; f.side = same > other + 1 ? -f.side : k.king ? sign(-dx) : f.side }
  const ready = f.wait <= 0 && may && Math.abs(h.y - f.y) < 400
  // A half-beaten King changes his ways once.
  if (k.king && !f.angry && f.hp < f.full * 0.45) { f.angry = true; f.poise = k.poise; f.wait = 20; say(run, 'angry', f, { name: k.name }) }
  if (ready && k.quakes && f.angry && far > 60 && roll(run) < 0.02) { f.lob = { what: 'quake', t: QUAKE.wind }; f.wait = k.rest; say(run, 'warn', f, { move: 'slam', who: f.id }); return }
  if (ready && k.hurls && !f.bare && far > 90 && Math.abs(dy) < 16) { f.lob = { what: 'lid', t: HURL.wind }; f.wait = k.rest * 1.4; say(run, 'warn', f, { move: 'lob', who: f.id }); return }
  if (ready && k.charges && far > 95 && far < 330 && Math.abs(dy) < 14) { f.bull = { t: 0, dir: sign(dx), hit: [] }; f.wait = k.rest * 1.3; say(run, 'warn', f, { move: 'charge', who: f.id }); return }
  if (k.lobs && far + Math.abs(dy) > LOB.near) {
    if (ready && far < 300) { f.lob = { what: 'bottle', t: LOB.wind }; f.wait = k.rest * MODES[run.mode].rest * (0.8 + roll(run) * 0.5); say(run, 'warn', f, { move: 'lob', who: f.id }); return }
    return go(run, f, h.x - sign(dx) * LOB.far * 0.8, h.y + dy * -0.2, 0.8)
  }
  const move = k.moves[f.next]
  if (ready || k.king && f.wait <= 0) {
    if (far <= move.range + 6 && Math.abs(dy) < 13) {
      f.next = Math.floor(roll(run) * k.moves.length)
      strike(run, f, move)
      if (k.spell && ++f.blows >= k.spell) { f.blows = 0; f.worn = true }
      return
    }
    // Close in along the free side.
    return go(run, f, h.x - sign(dx) * move.range * 0.85, h.y, 1.15)
  }
  // Waiting for a turn: stay near, keep off, drift.
  const n = Number(f.id.slice(1)), off = (k.back ? 135 : 92) + n % 3 * 26
  go(run, f, h.x + f.side * off, h.y + Math.sin(run.t / 70 + n * 2) * 46, k.lobs ? 1.1 : 0.72)
}
/** Head down and straight on, until a wall. Everybody in the way gets it, friend or not. */
function charge(run, f) {
  const g = groundOf(run), k = FOES[f.kind], b = f.bull
  b.t++
  if (b.t <= BULL.wind) { if (b.t < BULL.wind - 14) { b.dir = sign(run.hero.x - f.x); f.y += clamp(run.hero.y - f.y, -0.6, 0.6) * (stands(g, f.x, f.y + sign(run.hero.y - f.y) * 6) ? 1 : 0) } f.facing = b.dir; return }
  const went = walk(g, f, b.dir * BULL.speed * (f.angry ? 1.12 : 1), 0)
  f.walked += went; f.pace = went
  if (hedge(run, f)) b.t = BULL.wind + BULL.most + 1
  for (const e of fling(run, 'bull', f, b.dir, [run.hero, ...run.foes.filter(o => o !== f && !FOES[o.kind].heavy)], b.hit, harm(run))) if (e.defender === 'dee') b.t = Math.max(b.t, BULL.most + BULL.wind - 8)
  if (went < 1 && b.t <= BULL.wind + BULL.most) { f.bull = null; f.tired = k.dizzy ?? BULL.dizzy; f.poise = 0; run.freeze = 7; say(run, 'crash', f, { who: f.id }); smash(run, f, 60) }
  else if (b.t > BULL.wind + BULL.most) { f.bull = null; f.tired = 26 }
}

// ---- What hits ----
const missile = (what, at, dir) => ({ id: 'flying', team: 'thing', x: at.x, y: at.y, z: at.z, facing: dir, attack: { move: { ...FLYING[what], startup: 0, active: 1, recovery: 0 }, frame: 1, hit: [], connected: false } })
/** Something that flies meets whoever is in its way. `hit` holds those it has met. */
function fling(run, what, at, dir, targets, hit, times = 1) {
  const m = missile(what, at, dir)
  m.attack.move.damage = Math.round(m.attack.move.damage * times)
  m.attack.hit = hit
  return land(run, m, targets, what)
}
/** Works out who a blow hits. A guard stops it, and heavy ones do not flinch until their poise is gone. */
function land(run, from, targets, what) {
  const was = new Map(targets.map(t => [t.id, { state: t.state, stateT: t.stateT, attack: t.attack, vx: t.vx, vz: t.vz, z: t.z, hp: t.hp, comboHits: t.comboHits }]))
  const events = combos.resolveHits([from], targets, { ...combos.DEFAULT_COMBAT_CONFIG, depthTol: DEPTH, comboCap: 8 }), move = from.attack.move
  for (const e of events) {
    const f = targets.find(t => t.id === e.defender), old = was.get(f.id), k = FOES[f.kind], at = { x: f.x, y: f.y, z: Math.max(f.z, 0) + 36 }
    if (f.id === 'dee') {
      run.tally.hits++
      f.hop = false
      if (f.state !== 'air' && f.z > 0) Object.assign(f, { state: 'air', stateT: 0, vz: 2.6 })
      run.heat = Math.min(HEAT.full, run.heat + HEAT.hurt); run.chain = { n: 0, t: 0 }
      let_go(run)
      if (run.weapon && e.result !== 'hitstun') { run.items.push({ kind: run.weapon.kind, uses: run.weapon.uses, x: f.x, y: f.y, t: 0 }); run.weapon = null }
    } else {
      if (f.held) let_go(run)
      const front = (from.x - f.x) * f.facing > 0
      if (k?.guards && !f.bare && !f.open && !f.tired && old.state === 'idle' && !old.attack && front) {
        if (!move.breaks) { Object.assign(f, old); f.wait = Math.min(f.wait, 14); say(run, 'block', at, { who: f.id }); continue }
        f.open = 100
        say(run, 'broken', at, { who: f.id })
      } else if (k?.poise && f.hp > 0 && !f.tired) {
        // Each blow takes a little of their footing. Until it is gone they stand, and their own blow still comes.
        f.poise -= move.weight === 'heavy' ? 2 : 1
        if (f.poise > 0 || f.bull) Object.assign(f, old, { hp: f.hp, comboHits: 0 })
        else { f.poise = k.poise; f.bull = f.lob = null; f.tired = REEL; say(run, 'stagger', at, { who: f.id }) }
      }
      if (k?.king && f.hp > 0 && f.state === 'down') f.invuln = 20
      if (from.team !== 'foe' && from.team !== 'wild') score(run, HEAT.hit)
    }
    run.freeze = Math.max(run.freeze, f.kind || f.id === 'dee' ? Math.min(12, e.hitstopFrames) : 2)
    say(run, 'hit', at, { move: what ?? move.id, who: f.id, by: from.id, damage: e.damage, result: e.result, heavy: move.weight === 'heavy' })
  }
  return events
}
/** Boxes near a crash break too. */
function smash(run, at, far) { for (const b of run.boxes) if (Math.abs(b.x - at.x) < far && Math.abs(b.y - at.y) < 34) b.hp = 0 }

/** One step for everything that flies by itself. */
function fly(run) {
  const g = groundOf(run), G = combos.DEFAULT_COMBAT_CONFIG.gravity, h = run.hero
  for (const s of run.shots) {
    s.t++; s.x += s.vx; s.y += s.vy; s.z += s.vz
    if (s.kind === 'bottle') {
      s.vz -= G
      if (s.z <= 0) { s.gone = true; say(run, 'glass', s); fling(run, 'bottle', { x: s.x, y: s.y, z: 0 }, sign(s.vx), [h], s.hit, harm(run)) }
    } else if (s.kind === 'weapon') {
      s.vz -= 0.12
      const hits = fling(run, 'weapon', s, sign(s.vx), [...alive(run), ...run.boxes], s.hit)
      if (hits.length || s.z <= 0 || !free(g, s.x, s.y)) { s.gone = true; say(run, s.what === 'bottle' ? 'glass' : 'clang', s); if (s.what !== 'bottle') { let back = s.x; while (!stands(g, back, s.y) && Math.abs(back - s.x) < 160) back -= s.vx; run.items.push({ kind: s.what, x: back, y: s.y, uses: 2, t: 0 }) } }
    } else if (s.kind === 'lid') {
      const owner = run.foes.find(f => f.id === s.from && f.hp > 0)
      // Out, a moment in the air, and back to the hand.
      if (s.t > HURL.turn && owner) { const a = owner.x - s.x, b = owner.y - s.y, d = Math.hypot(a, b) || 1; s.vx += (a / d * HURL.speed - s.vx) * 0.12; s.vy += (b / d * HURL.speed - s.vy) * 0.12; if (d < 24) { s.gone = true; owner.bare = 0 } }
      if (!owner && s.t > 50 || s.t > 220) { s.gone = true; if (owner) owner.bare = 0 }
      if (s.t % 26 === 0) s.hit = []
      fling(run, 'lid', s, sign(s.vx), [h], s.hit, harm(run))
    } else if (s.kind === 'quake') {
      s.far += QUAKE.speed
      const d = flat(s, h)
      if (!s.hit.length && Math.abs(d - s.far) < 12 && h.z < 10 && h.invuln <= 0 && h.state === 'idle') { s.hit.push('dee'); fling(run, 'bull', { x: h.x - 10 * sign(h.x - s.x), y: h.y, z: 0 }, sign(h.x - s.x), [h], [], QUAKE.damage / FLYING.bull.damage * harm(run)) }
      if (s.far > QUAKE.far) s.gone = true
    }
  }
  run.shots = run.shots.filter(s => !s.gone)
}
/** Nobody leaves a fight: not Dee, and not a thug who has come in, or a throw would put them out of reach. */
function hedge(run, f) {
  const { l, r } = fenceOf(run), x = clamp(f.x, (l + 0.3) * S, (r - 0.3) * S)
  if (f.id === 'dee') f.x = clamp(f.x, l * S, r * S)
  else if (f.x === x) f.in = run.stop
  else if (f.in === run.stop && run.lock) { f.x = x; return true }
}
/** One step of the body: stun, flight, the ground. */
function body(run, f) {
  if (f.state === 'idle' && !f.attack && f.invuln <= 0) return
  const g = groundOf(run), was = { x: f.x, vx: f.vx }, flying = f.state === 'air'
  const bumps = combos.stepFighter(f, walls(g, f))
  if (!stands(g, f.x, f.y)) f.x = was.x
  hedge(run, f)
  if (bumps.length || flying && f.thrown && Math.abs(was.vx) > 3 && !f.vx) {
    if (f.kind) { f.hp -= THROW.wall; say(run, 'crash', f, { who: f.id }); run.freeze = Math.max(run.freeze, 5) }
    smash(run, f, 46)
  }
  if (flying && f.thrown) fling(run, 'thug', f, sign(f.vx || 1), [...run.foes.filter(o => o !== f && o.hp > 0), ...run.boxes], f.thrown, run.has.arm ? 2 : 1)
  if (flying && f.state !== 'air') { f.thrown = null; say(run, 'thud', f) }
}

// ---- Things on the ground ----
function spill(run, at, kind) {
  const x = at.x + (roll(run) - 0.5) * 30
  run.items.push({ kind, x: stands(groundOf(run), x, at.y) ? x : at.x, y: at.y, t: 0, ...WEAPONS[kind] && { uses: WEAPONS[kind].uses } })
}
function gather(run) {
  const h = run.hero, full = most(run)
  run.items = run.items.filter(i => {
    i.t++
    if (WEAPONS[i.kind] || h.state !== 'idle' || i.t < 16 || Math.abs(i.x - h.x) > 34 || Math.abs(i.y - h.y) > 28) return true
    if (i.kind === 'cash') { run.cash += i.pay; say(run, 'cash', h, { pay: i.pay }); return false }
    if (h.hp >= full) return true
    h.hp = Math.min(full, h.hp + FOOD[i.kind].heals); say(run, 'eat', h, { kind: i.kind })
    return false
  })
  for (const b of run.boxes) if (b.hp <= 0) { b.gone = true; say(run, 'crate', b); if (b.holds === 'cash') run.items.push({ kind: 'cash', pay: 8, x: b.x, y: b.y, t: 0 }); else if (b.holds) spill(run, b, b.holds) }
  run.boxes = run.boxes.filter(b => !b.gone)
}
/** Whoever comes out of a fight badly finds something to eat where the last one fell. */
function feed(run) {
  const part = run.hero.hp / most(run), at = run.foes.findLast(f => f.hp <= 0) ?? run.hero
  if (part < 0.6) spill(run, at, part < 0.3 ? 'pie' : 'apple')
}
export const most = run => DEE.hp + 20 * (run.has.breakfast ?? 0)

// ---- The way through ----
/** Puts Dee at the start of the alley or at the fight they fell in. */
function enter(run, stop = 0) {
  const p = placeOf(run), { region, belt, stops } = p
  run.inside = false; run.stop = stop; run.wave = 0; run.lock = null
  run.foes = []; run.shots = []; run.items = []; run.hold = null; run.want = null; run.freeze = 0
  const x = stop ? stops[stop] - LONG - 1 : region.start.x, c = belt[Math.floor(x)], y = stop ? (c.top + c.end) / 2 : region.start.y + 1
  run.hero = person('dee', 'hero', x * S, y * S, { hp: most(run), hitInvuln: DEE.hitInvuln, hop: false, land: 0, ran: 0, pace: 0, toss: 0, drift: 0 })
  for (let k = 0; !stands(p.alley, run.hero.x, run.hero.y) && k < 40; k++) run.hero.x += k % 2 ? k * 4 : -k * 4
  if (stop) return
  if (run.has.pan) run.weapon = { kind: 'pan', uses: WEAPONS.pan.uses }
  // Boxes stand along the way. What is in them depends on the alley, not on luck in the fight.
  const dice = { dice: (alleyOf(run).seed * 7919) >>> 0 }, bag = ['cash', 'pie', 'spanner', 'cash', 'apple', 'bottle', 'whole-ham', 'cash', 'shovel', 'pie', 'cash', null]
  run.boxes = []
  for (let i = 0, at = 12; at < region.map.width - 8; at += 9 + roll(dice) * 6) {
    const b = belt[Math.floor(at)], y = b.top + 1.2 + roll(dice) * (b.end - b.top - 2.4)
    if (stands(p.alley, at * S, y * S) && !region.doors.some(d => flat(d.spot, { x: at, y }) < 1.6)) run.boxes.push({ ...person('b' + i, 'box', at * S, y * S), hp: 1, holds: bag[i++ % bag.length] })
  }
}
function start(run, alley, n = 0) {
  Object.assign(run, { alley, shift: n, over: null, tries: 0, wait: 0, done: 0, weapon: null, saved: !!run.has.wind, heat: 0, chain: { n: 0, t: 0 }, tally: { t: 0, hits: 0, falls: 0, chain: 0, stopped: 0, cash: run.cash } })
  enter(run)
  run.events.push({ type: 'alley', name: alleyOf(run).name })
}
/** A newer version may have moved a wall onto somebody in an old save. Then this alley starts again, and what Dee bought stays.
 *  Between two alleys, and for a thug, a step to free ground is enough: a finished alley must not count twice. */
function resettle(run) {
  const g = groundOf(run), stuck = p => p.x >= 0 && p.y >= 0 && p.y < g.open.length * S && p.x < g.open[0].length * S && !free(g, p.x, p.y)
  if (stuck(run.hero) && !run.over) return start(run, run.alley, run.shift)
  for (const f of [run.hero, ...run.foes]) if (stuck(f)) settle(g, f)
}
function onward(run) {
  const { stops } = placeOf(run), { fights, room } = alleyOf(run), h = run.hero, last = fights.length - 1, waves = fights[run.stop]
  if (!waves) return
  if (!run.lock && !run.inside && (room && run.stop === last ? Math.abs(h.x - stops[last] * S) < 34 && h.y < (placeOf(run).belt[stops[last]].top + 2.4) * S && !h.hop && h.state === 'idle' : h.x > (stops[run.stop] - 1) * S)) {
    if (room && run.stop === last) {
      const { x, y } = places.placeAt(placeOf(run).region, 'room').start
      Object.assign(run, { inside: true, foes: [], shots: [], items: [], boxes: [], hold: null })
      Object.assign(h, { x: (x + 0.5) * S, y: (y - 0.5) * S, attack: null })
      run.events.push({ type: 'enter', name: room.name })
    }
    const far = groundOf(run).map.width
    run.lock = run.inside ? { l: 1.4, r: far - 1.4 } : { l: Math.max(1, stops[run.stop] - LONG), r: Math.min(far - 1, stops[run.stop] + LONG) }
    run.wave = 0
    run.events.push({ type: 'fight', n: run.stop })
    return wave(run, waves[0])
  }
  if (!run.lock) return
  const left = alive(run)
  if (run.wave < waves.length && left.length <= (waves[run.wave - 1].some(k => FOES[k].king) ? kings(run).every(k => k.hp < k.full * 0.7) ? 9 : -1 : 1)) return wave(run, waves[run.wave])
  // Without their King the rest run for it.
  if (run.stop === last && !kings(run).length && run.wave) for (const f of left) { f.hp = 0; f.state = 'dead'; f.gone = 60; run.events.push({ type: 'flee', x: f.x, y: f.y }) }
  if (alive(run).length || run.wave < waves.length && run.stop !== last) return
  run.lock = null; run.stop++; run.tries = 0
  if (run.stop > last) { run.done = 150; run.events.push({ type: 'clear', name: alleyOf(run).name }) } else { feed(run); run.events.push({ type: 'go' }) }
}
/** A rank from the hits taken, the falls and the time. */
export function rank({ t, hits, falls, chain }) {
  const points = 100 - hits * 2.4 - falls * 22 - Math.max(0, t / 60 - 150) * 0.12 + Math.min(12, chain)
  return points >= 82 ? 'S' : points >= 62 ? 'A' : points >= 38 ? 'B' : 'C'
}

/** One tick. `input` has a stick, x and y from -1 to 1, and the buttons pressed in it. */
export function advance(run, input) {
  run.events = []
  if (run.over) return
  run.t++; run.tally.t++
  if (run.freeze) {
    // A heavy blow stops everything for a moment. What is pressed in it is kept.
    run.freeze--
    for (const key of ['spin', 'punch', 'kick', 'jump', 'grab']) if (input[key]) run.want = { key, t: 11 }
    return
  }
  const h = run.hero
  if (run.wait && !--run.wait) {
    run.tally.falls++; run.tries++
    run.events.push({ type: 'again' })
    return enter(run, run.mode === 'hard' ? 0 : Math.min(run.stop, alleyOf(run).fights.length - 1))
  }
  if (run.chain.t && !--run.chain.t) run.chain.n = 0
  if (!run.wait) control(run, input)
  for (const f of run.foes) think(run, f)
  // Nobody stands inside somebody else.
  const up = run.foes.filter(f => f.state === 'idle' && f.hp > 0 && !f.held)
  up.forEach((a, i) => up.slice(i + 1).forEach(b => { const dx = a.x - b.x, dy = a.y - b.y; if (Math.abs(dx) < 26 && Math.abs(dy) < 14) { const push = 0.7, g = groundOf(run); walk(g, a, (dx || 1) > 0 ? push : -push, (dy || 1) > 0 ? push : -push); walk(g, b, (dx || 1) > 0 ? -push : push, (dy || 1) > 0 ? -push : push) } }))
  body(run, h)
  for (const f of run.foes) body(run, f)
  for (const f of [h, ...run.foes]) if (f.state === 'idle' && !f.held && !stands(groundOf(run), f.x, f.y)) settle(groundOf(run), f)
  if (h.attack && !run.wait) {
    const swing = h.attack.move.id === 'swing' && run.weapon, from = swing ? { ...h, attack: { ...h.attack, move: { ...h.attack.move, damage: WEAPONS[run.weapon.kind].damage } } } : h
    const hits = land(run, from, [...alive(run), ...run.boxes])
    if (swing) { h.attack.hit = from.attack.hit; h.attack.connected = from.attack.connected }
    if (h.attack.move.id === 'spin') for (const e of hits) { const f = run.foes.find(o => o.id === e.defender); if (f && f.state === 'air') f.vx = Math.abs(f.vx) * sign(f.x - h.x) }
    if (hits.length && swing && --run.weapon.uses <= 0) { say(run, run.weapon.kind === 'bottle' ? 'glass' : 'clang', h); run.weapon = null }
  }
  for (const f of run.foes) if (f.attack) {
    land(run, f, [h])
    const { move, frame } = f.attack ?? {}
    if (move && frame >= move.startup + move.active + move.recovery && f.worn) { f.worn = false; f.tired = FOES[f.kind].tired; say(run, 'tired', f, { who: f.id }) }
  }
  fly(run)
  if (h.hp <= 0 && !run.wait) {
    if (run.saved) { run.saved = false; h.hp = Math.round(most(run) / 2); h.state = 'air'; h.vz = 3; run.events.push({ type: 'wind' }) }
    else { run.wait = 130; let_go(run); run.events.push({ type: 'fall' }) }
  }
  for (const f of run.foes) if (f.hp <= 0) {
    if (!f.beaten) {
      f.beaten = true; f.attack = f.bull = f.lob = null; f.held = false; run.tally.stopped++
      const k = FOES[f.kind]
      run.items.push({ kind: 'cash', pay: k.pay, x: f.x, y: f.y, t: 0 })
      run.heat = Math.min(HEAT.full, run.heat + HEAT.stop)
      if (k.lobs && roll(run) < 0.5) spill(run, f, 'bottle')
      if (k.heavy && !k.king) spill(run, f, roll(run) < 0.5 ? 'shovel' : 'spanner')
      say(run, 'beaten', f, { who: f.id, kind: f.kind })
      if (f.state === 'idle' || f.state === 'hitstun') Object.assign(f, { state: 'air', z: Math.max(f.z, 1), vz: 3 })
    }
    f.gone = (f.gone ?? 0) + (f.state === 'dead' || f.state === 'down' ? 1 : 0)
  }
  run.foes = run.foes.filter(f => !(f.gone > 90))
  gather(run)
  if (!run.wait) onward(run)
  if (run.done && !--run.done) {
    // What still lies about comes along.
    for (const i of run.items) if (i.kind === 'cash') run.cash += i.pay
    run.over = !run.shift && run.alley === ALLEYS.length - 1 ? 'won' : 'alley'
    run.ranks.push(rank(run.tally))
    run.events.push({ type: 'over', rank: run.ranks.at(-1) })
  }
}

/** Why this cannot be bought, in words, or an empty string. */
export function cannotBuy(run, id) {
  const item = MENU[id]
  if (!item) return 'Not on the menu'
  if ((run.has[id] ?? 0) >= item.most) return 'Yours'
  return run.cash < item.price ? 'Not enough money' : ''
}
/** What to do next, in words. */
export function goal(run) {
  const alley = alleyOf(run)
  if (run.lock) return kings(run).length ? `Beat ${alley.king}` : 'Beat them all'
  if (run.done || run.over) return 'This alley is free'
  return alley.room && run.stop === alley.fights.length - 1 ? `Go into ${alley.room.name}` : 'Go on'
}

/** Where to walk next to get there, round whatever stands in the way. In pixels. */
export function wayOn(run) {
  const { stops, belt, region } = placeOf(run), alley = alleyOf(run), h = run.hero, room = alley.room && run.stop === alley.fights.length - 1, far = region.map.width
  if (run.inside) return { x: h.x, y: h.y }
  const x = room ? stops[run.stop] : Math.min(far - 2, run.stop < stops.length ? stops[run.stop] : far - 2), c = belt[Math.floor(x)]
  const to = { x: x * S, y: (room ? c.top + 1 : (c.top + c.end) / 2) * S }
  return wayTo(run, h, to) ?? to
}

// ---- The save ----
export function newRun(mode, seed, n = 0) {
  const run = { mode, seed, dice: seed, t: 0, next: 1, cash: 0, has: {}, ranks: [], events: [], boxes: [] }
  start(run, 0, n)
  return run
}
/** Turns the whole numbers of a `go` command into an input. Whole numbers keep recordings small. */
export const readInput = ([x, y, bits]) => ({ x: x / 100, y: y / 100, punch: !!(bits & 1), kick: !!(bits & 2), jump: !!(bits & 4), grab: !!(bits & 8), spin: !!(bits & 16) })

const whole = (n, max = 1e9) => Number.isSafeInteger(n) && n >= 0 && n <= max
const check = (ok, what) => { if (!ok) throw Error('Broken save: ' + what) }
const real = o => Object.values(o).every(v => typeof v !== 'number' || Number.isFinite(v))
const STATES = ['idle', 'hitstun', 'air', 'down', 'getup', 'dead'], SHOTS = ['bottle', 'weapon', 'lid', 'quake']
function checkRun(r) {
  check(r && Object.hasOwn(MODES, r.mode) && [r.seed, r.dice].every(n => whole(n, 2 ** 32)) && [r.t, r.next, r.cash, r.tries, r.wait, r.done, r.freeze, r.wave].every(n => whole(n)) && whole(r.alley, ALLEYS.length - 1) && whole(r.shift, 9999), 'run')
  check(r.has && Object.entries(r.has).every(([id, n]) => Object.hasOwn(MENU, id) && whole(n, MENU[id].most)), 'what Dee has')
  check([null, 'alley', 'won'].includes(r.over) && Array.isArray(r.events) && Array.isArray(r.ranks) && r.ranks.every(x => 'SABC'.includes(x)) && whole(r.stop, alleyOf(r).fights.length) && (!r.inside || alleyOf(r).room), 'alley')
  check(r.heat >= 0 && r.heat <= HEAT.full && r.chain && whole(r.chain.n) && whole(r.chain.t) && r.tally && Object.values(r.tally).every(n => whole(n)) && typeof r.saved === 'boolean', 'score')
  check(r.lock === null || r.lock.l < r.lock.r && real(r.lock), 'fence')
  check(r.weapon === null || Object.hasOwn(WEAPONS, r.weapon.kind) && whole(r.weapon.uses, 99), 'weapon')
  const g = groundOf(r), here = p => real(p) && free(g, p.x, p.y)
  for (const f of [r.hero, ...r.foes]) check(f && STATES.includes(f.state) && here(f) && [1, -1].includes(f.facing) && (!f.attack || whole(f.attack.frame, 999) && Array.isArray(f.attack.hit) && f.attack.move?.hitboxes?.length), 'people')
  check(r.hero.id === 'dee' && r.foes.length < 40 && r.foes.every(f => Object.hasOwn(FOES, f.kind)) && (r.hero.hp > 0 || r.wait > 0), 'gang')
  check(r.items.length < 200 && r.items.every(i => real(i) && (i.kind === 'cash' ? whole(i.pay) : FOOD[i.kind] || WEAPONS[i.kind])) && r.shots.every(s => SHOTS.includes(s.kind) && real(s)) && r.boxes.every(b => real(b) && b.hurtbox), 'things')
}
export const brawl = {
  // `best` holds the ranks of the best walk home for each way to play, and the last shift reached.
  init: seed => ({ seed: seed >>> 0, games: 0, best: {}, shift: 0, run: null }),
  step(s, commands) {
    for (const { type, args } of commands) {
      const run = s.run
      if (type === 'start' && args && Object.hasOwn(MODES, args.mode)) { s.games++; s.run = newRun(args.mode, (s.seed + s.games * 104729) >>> 0, args.shift === true ? 1 : 0) }
      if (type === 'buy' && run?.over && args && !cannotBuy(run, args.id)) { run.cash -= MENU[args.id].price; run.has[args.id] = (run.has[args.id] ?? 0) + 1; run.events = [] }
      if (type === 'next' && run?.over) { run.events = []; if (run.shift) start(run, 0, run.shift + 1); else if (run.over === 'won') start(run, 0, 1); else start(run, run.alley + 1) }
      if (type === 'go' && run && !run.over && Array.isArray(args) && args.length === 3 && args.every(Number.isSafeInteger)) {
        advance(run, readInput(args))
        if (run.shift) s.shift = Math.max(s.shift, run.shift)
        if (run.over === 'won') { const worth = l => l.reduce((n, x) => n + 'CBAS'.indexOf(x), 0); if (!s.best[run.mode] || worth(run.ranks) > worth(s.best[run.mode])) s.best[run.mode] = [...run.ranks] }
      }
    }
    return s
  },
  encode: s => s,
  project: s => s,
  decode(s) {
    check(s && whole(s.seed, 2 ** 32) && whole(s.games) && whole(s.shift, 9999) && s.best && Object.entries(s.best).every(([mode, l]) => Object.hasOwn(MODES, mode) && l.length === ALLEYS.length && l.every(x => 'SABC'.includes(x))), 'progress')
    if (s.run) try { resettle(s.run) } catch { /* Broken in another way, and the check says how. */ }
    if (s.run !== null) checkRun(s.run)
    return s
  },
}
