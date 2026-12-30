// One fight, on the same squares the town is walked on. No screen, clock or Math.random, so the picture, the previews
// and the tests share it. A square is one number, y * width + x. `run` is the game, `run.fight.units` is who fights.
import { places, progression, runtime, tactics } from './sdk.js'
import { CLASSES, FOES, LEVELS, MODES, SKILLS, TALENTS } from './data.js'
import { hereOf, mapOf, onQuest } from './world.js'

const T = places.TILE, LOW = new Set([T.COVER, T.FENCE]), TALL = new Set([T.WALL, T.TREE, T.RAMPART])
export const at = (map, c) => ({ x: c % map.width, y: Math.floor(c / map.width) })
export const cellOf = (map, x, y) => Math.floor(y) * map.width + Math.floor(x)
export const open = (map, c) => c >= 0 && c < map.width * map.height && places.walkable(map, c % map.width, Math.floor(c / map.width))
export const gap = (map, a, b) => Math.hypot(a % map.width - b % map.width, Math.floor(a / map.width) - Math.floor(b / map.width))

// The free squares around each square, kept per map. A slanted step needs both squares beside it free.
const around = new WeakMap()
export function near(map, c) {
  if (!around.has(map)) around.set(map, new Map())
  const memo = around.get(map)
  if (!memo.has(c)) {
    const { x, y } = at(map, c), free = (a, b) => places.walkable(map, x + a, y + b)
    memo.set(c, [[0, 1], [1, 0], [0, -1], [-1, 0], [1, 1], [1, -1], [-1, 1], [-1, -1]].filter(([a, b]) => free(a, b) && (!a || !b || free(a, 0) && free(0, b))).map(([a, b]) => c + b * map.width + a))
  }
  return memo.get(c)
}
/** Walking distance from the nearest of `from` to every square, as a list by square. */
const floods = new WeakMap()
export function flood(map, from) {
  if (!floods.has(map)) floods.set(map, new Map())
  const memo = floods.get(map), key = from.join()
  if (!memo.has(key)) {
    if (memo.size > 30) memo.clear()
    const far = new Array(map.width * map.height).fill(Infinity), line = [...from]
    for (const c of line) far[c] = 0
    for (let i = 0; i < line.length; i++) for (const n of near(map, line[i])) if (far[n] === Infinity) { far[n] = far[line[i]] + 1; line.push(n) }
    memo.set(key, far)
  }
  return memo.get(key)
}

export const up = (run, side) => run.fight.units.filter(u => u.hp > 0 && (!side || u.side === side))
export const unit = (run, id) => run.fight.units.find(u => u.id === id)
export const unitAt = (run, c) => run.fight.units.find(u => u.hp > 0 && u.cell === c)
// ---- What a hero has learned. Points and levels are kept by the SDK's skill tree, and what a talent does is in data.js. ----
export const tree = progression.skillTree(Object.entries(TALENTS).map(([id, t]) => ({ id, owner: t.owner, minLevel: t.minLevel, mods: [] })))
/** 0 at the start, one more for each total in LEVELS that is reached. */
export const levelOf = h => progression.levelOf(h.xp, LEVELS)
export const learner = h => ({ owner: h.kind, level: levelOf(h), earned: levelOf(h), taken: h.talents })
/** What a hero can learn now. */
export const choices = h => tree.available(learner(h))
export const has = (u, talent) => !!u.talents?.includes(talent)
const gain = (h, what) => h.talents.reduce((n, id) => n + (TALENTS[id][what] ?? 0), 0)
/** A skill as this hero does it. */
export function skillOf(u, id) {
  let skill = SKILLS[id]
  for (const t of u.talents ?? []) for (const [k, more] of Object.entries(TALENTS[t].skills?.[id] ?? {})) skill = { ...skill, [k]: typeof more === 'string' ? more : (skill[k] ?? 0) + more }
  return skill
}
export const skillsOf = u => ['strike', ...CLASSES[u.kind].skills, ...u.talents.flatMap(t => TALENTS[t].learns ?? []), 'guard']
const taken = (run, c) => !!unitAt(run, c) || run.foes.some(f => f.cell === c)
export const sees = (map, a, b) => places.canSee(map, at(map, a), at(map, b))

/** Can something on square `a` touch or shoot square `b`? */
export function inReach(map, a, b, range) {
  const far = gap(map, a, b)
  if (!far || far > range + 0.5) return false
  // Side by side at a slant, a wall corner on both sides is in the way.
  if (far < 1.5) return near(map, a).includes(b) || a % map.width === b % map.width || Math.floor(a / map.width) === Math.floor(b / map.width) || open(map, a - a % map.width + b % map.width) || open(map, b - b % map.width + a % map.width)
  return sees(map, a, b)
}
export const rangeOf = (u, skill) => skillOf(u, skill).range ?? u.reach

/** Every square a unit can stop on. Friends can be walked past, foes cannot. A slanted step is one and a half. */
export function reach(run, u) {
  const map = mapOf(run), others = new Map(run.fight.units.filter(o => o.hp > 0 && o !== u).map(o => [o.cell, o.side]))
  for (const f of run.foes) others.set(f.cell, 'foe')
  const found = tactics.reachable(u.cell, u.pin ? 0 : u.move * 2, c => near(map, c),
    (from, to) => others.has(to) && others.get(to) !== u.side ? Infinity : from % map.width !== to % map.width && Math.floor(from / map.width) !== Math.floor(to / map.width) ? 3 : 2, String)
  return { found, stops: [...found.values()].map(r => r.cell).filter(c => !others.has(c)) }
}
export const pathTo = (r, c) => tactics.pathTo(r.found, String(c)).map(Number)

/** 0, 20 or 40: what stands between someone on `cell` and a shot from `from`. Only the sides that face the shot count. */
export function coverAt(map, cell, from) {
  const { x, y } = at(map, cell), dx = from % map.width - x, dy = Math.floor(from / map.width) - y
  const side = (a, b) => { const t = map.tiles[y + b]?.[x + a]; return TALL.has(t) ? 40 : LOW.has(t) ? 20 : 0 }
  return Math.max(dx && Math.abs(dx) * 2 >= Math.abs(dy) ? side(Math.sign(dx), 0) : 0, dy && Math.abs(dy) * 2 >= Math.abs(dx) ? side(0, Math.sign(dy)) : 0)
}

/** How safe a square is from the archers of the other side who could come close enough next turn: how many there are, how many it covers from where
 *  they stand, and the least cover it gives. The shields on the ground, the words and the kneeling all use this. */
export function shelter(run, cell, side = 'hero') {
  const map = mapOf(run), all = up(run, side === 'hero' ? 'foe' : 'hero').filter(f => f.reach > 2 && !f.light && gap(map, f.cell, cell) <= f.reach + f.move), covers = all.map(f => coverAt(map, cell, f.cell))
  return { all, safe: covers.filter(Boolean).length, cover: all.length ? Math.min(...covers) : 0 }
}

/** What armour and walls of shields leave of a hit. */
const soften = (t, n) => { const left = n - (t.wall ? 2 : 0) - (has(t, 'ironskin') ? TALENTS.ironskin.armour : 0); return Math.max(1, t.block ? Math.ceil(left / 2) : left) }
/** The exact chance and damage of an attack, with the reasons. Previews and real attacks both use this. */
export function odds(run, u, t, skill = 'strike', from = u.cell) {
  const map = mapOf(run), def = skillOf(u, skill), far = gap(map, from, t.cell), why = [], bodkin = has(u, 'bodkins')
  let chance = u.aim, damage = (def.damage ?? u.damage) + (u.side === 'hero' && !def.uses ? run.arms : 0)
  const add = (n, text) => { if (n) { chance += n; why.push((n > 0 ? '+' : '') + n + '% ' + text) } }, hurt = (n, text) => { if (n) { damage += n; why.push((n > 0 ? '+' : '') + n + ' damage, ' + text) } }
  const shot = !def.sure && !u.light && rangeOf(u, skill) > 2
  if (shot) {
    const wall = coverAt(map, t.cell, from), cover = bodkin && wall < 40 ? 0 : wall
    if (far < 1.5) add(-25, 'too close')
    else add(-cover, cover > 20 ? 'behind a wall' : 'behind cover')
    if (!wall) hurt(1, 'in the open')
    if (far > 5) add(-5 * Math.ceil(far - 5), 'far away')
  }
  if (t.guard) add(-20, 'on guard')
  if (has(t, 'slippery')) add(-TALENTS.slippery.hard, 'slippery')
  if (u.dazed) add(-30, 'dazzled')
  if (u.kind === 'scout' && up(run, 'hero').some(o => o !== u && gap(map, o.cell, t.cell) < 1.5)) hurt(has(u, 'backstab') ? 4 : 2, 'two on one')
  if (FOES[t.kind]?.bones) { if (shot && !bodkin) hurt(-1, 'between the ribs'); if (u.light && !def.uses) hurt(damage, 'light burns bones') }
  const raw = Math.max(1, damage), left = soften(t, raw)
  if (left < raw) why.push(t.block ? 'the shield halves it' : t.wall ? `shield wall takes ${raw - left}` : 'iron skin takes 1')
  return { chance: def.sure ? 100 : Math.max(5, Math.min(100, chance)), damage: left, raw, why: def.sure ? why.filter(w => !w.includes('%')) : why }
}

/** Why a skill cannot be used now, or ''. */
export function ready(run, u, skill) {
  const def = skillOf(u, skill)
  if (u.hp <= 0) return 'Down'
  if (u.cd[skill]) return u.cd[skill] === 1 ? 'Next turn' : `In ${u.cd[skill]} turns`
  if (def.uses && !run[def.uses]) return 'None left'
  if (def.attack && u.hit) return 'Has attacked'
  if (!u.ap && !def.free) return 'No actions left'
  return skill === 'guard' && u.guard ? 'On guard' : ''
}
/** Squares a skill can be pointed at from `from`. */
export function targets(run, u, skill, from = u.cell) {
  const map = mapOf(run), def = skillOf(u, skill), range = rangeOf(u, skill)
  if (def.at === 'self') return [from]
  if (def.at === 'foe') return up(run, u.side === 'hero' ? 'foe' : 'hero').filter(t => inReach(map, from, t.cell, range)).map(t => t.cell)
  if (def.at === 'ally') return up(run, u.side).filter(t => t.hp < t.max && (t === u || inReach(map, from, t.cell, range))).map(t => t === u ? from : t.cell)
  const { x, y } = at(map, from), out = []
  for (let b = y - range; b <= y + range; b++) for (let a = x - range; a <= x + range; a++) {
    const c = b * map.width + a
    if (a >= 0 && a < map.width && open(map, c) && c !== from && inReach(map, from, c, range)) out.push(c)
  }
  return out
}
/** The squares a skill covers when pointed at `to`. An area does not go through walls. */
export function covers(run, u, skill, to) {
  const { area } = skillOf(u, skill), map = mapOf(run), { x, y } = at(map, to), out = []
  if (!area) return [to]
  for (let b = -area; b <= area; b++) for (let a = -area; a <= area; a++) {
    const c = (y + b) * map.width + x + a
    if (x + a >= 0 && x + a < map.width && open(map, c) && (c === to || (area < 2 ? true : Math.hypot(a, b) <= area + 0.5) && sees(map, to, c))) out.push(c)
  }
  return out
}
/** Everybody a skill would hit, with the odds for each. */
export function victims(run, u, skill, to, from = u.cell) {
  const def = skillOf(u, skill)
  if (!def.attack && !def.damage) return []
  const cells = covers(run, u, skill, to)
  return up(run).filter(t => cells.includes(t === u ? from : t.cell) && (def.harms || t.side !== u.side)).map(t => ({ id: t.id, ...odds(run, u, t, skill, from) }))
}

// ---- What the foes will do ----
/** The Bone Captain's charge from square `from` towards `to`: the squares it hits, up to 8 long and as wide as he is, and the
 *  middle line he runs along. */
function laneOf(map, from, to) {
  const a = at(map, from), b = at(map, to), far = Math.hypot(b.x - a.x, b.y - a.y), dx = (b.x - a.x) / far, dy = (b.y - a.y) / far, cells = [], line = []
  for (let k = 0.5; k <= 8; k += 0.5) {
    const c = cellOf(map, a.x + dx * k + 0.5, a.y + dy * k + 0.5)
    if (!open(map, c)) break
    if (c !== from && !line.includes(c)) line.push(c)
    for (const o of [0, -0.8, 0.8]) { const s = cellOf(map, a.x + dx * k - dy * o + 0.5, a.y + dy * k + dx * o + 0.5); if (s !== from && open(map, s) && !cells.includes(s)) cells.push(s) }
  }
  return { cells, line }
}
const fallen = run => run.fight.units.filter(u => u.side === 'foe' && u.hp <= 0 && u.kind !== 'captain' && !taken(run, u.cell))
/** What a foe does if its turn came now. It rolls no dice, so the screen shows it before the player ends the turn. */
export function plan(run, f) {
  const map = mapOf(run), r = reach(run, f), prey = up(run, 'hero'), kind = FOES[f.kind], stay = { id: f.id, does: 'wait', to: f.cell, path: [f.cell] }
  if (!prey.length) return stay
  if (kind.boss) {
    if (f.lane) return { ...stay, does: 'charge', cells: f.lane.cells, to: landing(run, f), damage: f.damage + 2 }
    if (f.called < (f.hp <= f.max / 3 ? 2 : f.hp <= f.max * 2 / 3 ? 1 : 0) && fallen(run).length) return { ...stay, does: 'raise' }
    if (f.beat % 2) {
      const far = prey.filter(t => gap(map, f.cell, t.cell) <= 8 && sees(map, f.cell, t.cell)).sort((a, b) => gap(map, f.cell, b.cell) - gap(map, f.cell, a.cell))[0]
      if (far) return { ...stay, does: 'mark', lane: laneOf(map, f.cell, far.cell) }
    }
  }
  let best = null
  for (const from of r.stops) for (const t of prey) {
    if (!inReach(map, from, t.cell, f.reach)) continue
    const o = odds(run, f, t, 'strike', from), hit = o.chance / 100
    const score = hit * Math.min(o.damage, t.hp) + (o.damage >= t.hp ? hit * 4 : 0) - r.found.get(String(from)).cost * 0.03 +
      (f.reach > 2 ? coverAt(map, from, t.cell) / 14 + Math.min(gap(map, from, t.cell), 5) * 0.3 : 0) +
      (kind.boss ? prey.filter(p => inReach(map, from, p.cell, 1)).length * 3 : 0)
    if (!best || score > best.score) best = { score, from, t, o }
  }
  if (best) return { id: f.id, does: 'attack', to: best.from, path: pathTo(r, best.from), target: best.t.id, chance: best.o.chance, damage: best.o.damage, why: best.o.why }
  // Nobody in reach: the square nearest to a hero by walking, behind something if it shoots.
  const field = flood(map, prey.map(t => t.cell)), rate = c => field[c] - (f.reach > 2 && prey.some(t => coverAt(map, c, t.cell)) ? 1.6 : 0)
  const to = r.stops.reduce((a, b) => rate(b) < rate(a) ? b : a, f.cell)
  return { id: f.id, does: f.reach > 2 ? 'guard' : to === f.cell ? 'wait' : 'move', to, path: pathTo(r, to) }
}
/** The whole of their next turn, one after the other, as it goes when nobody falls and no guard strikes. */
export function forecast(run) {
  const s = { ...run, fight: { ...run.fight, units: run.fight.units.map(u => ({ ...u })) } }
  return order(s).filter(f => !f.fresh).map(f => { const p = plan(s, f); f.cell = p.to; return p })
}
const order = run => up(run, 'foe').sort((a, b) => !!FOES[a.kind].boss - !!FOES[b.kind].boss)
/** Where the charge ends: the last free square of the lane. */
const landing = (run, f) => [...f.lane.line].reverse().find(c => !taken(run, c)) ?? f.cell

/** Which foes could reach someone on `cell` in their next turn, and what it would do. A warning before a move. */
export function dangers(run, u, cell = u.cell) {
  const units = run.fight.units.map(o => o === u ? { ...o, cell } : o), s = { ...run, fight: { ...run.fight, units } }, me = units.find(o => o.id === u.id), out = []
  for (const f of up(s, 'foe')) {
    if (f.fresh || f.lane) continue
    let best = null
    for (const from of reach(s, f).stops) if (inReach(mapOf(run), from, cell, f.reach)) { const o = odds(s, f, me, 'strike', from); if (!best || o.chance > best.chance) best = o }
    if (best) out.push({ id: f.id, chance: best.chance, damage: best.damage })
  }
  return out
}

// ---- Changes. `run.events` tells the screen what happened, in order. ----
export const say = (run, type, data) => run.events.push({ type, ...data })
function roll(run, chance) {
  const rng = runtime.makeRng(run.rng), n = rng() * 100
  run.rng = rng.state()
  run.fight.undo = []
  return n < chance
}
function wound(run, t, raw, by) {
  if (t.hp <= 0) return
  const damage = soften(t, raw)
  t.block = false
  t.hp = Math.max(0, t.hp - damage)
  say(run, 'hit', { id: t.id, by: by?.id, damage, left: t.hp })
  if (t.hp) return
  t.guard = 0; t.lane = null
  say(run, 'fall', { id: t.id })
  if (by?.side === 'hero' && t.side === 'foe') by.kills++
}
function attack(run, u, t, skill, from = u.cell) {
  const o = odds(run, u, t, skill, from)
  say(run, 'swing', { id: u.id, to: t.cell, skill, chance: o.chance })
  const hit = o.chance === 100 || roll(run, o.chance)
  if (hit) wound(run, t, o.raw, u); else say(run, 'miss', { id: t.id, by: u.id })
  return hit
}
function push(run, u, t, count) {
  const map = mapOf(run), a = at(map, u.cell), b = at(map, t.cell), step = Math.sign(b.y - a.y) * map.width + Math.sign(b.x - a.x), path = [t.cell]
  for (let i = 0; i < count && t.hp > 0; i++) {
    const to = t.cell + step, other = unitAt(run, to)
    if (!near(map, t.cell).includes(to) || other || run.foes.some(f => f.cell === to)) {
      if (path.length > 1) say(run, 'move', { id: t.id, path: [...path], pushed: true })
      path.length = 0
      say(run, 'note', { id: t.id, text: 'Crash' })
      wound(run, t, 2, u)
      if (other) wound(run, other, 2, u)
      return
    }
    path.push(t.cell = to)
  }
  if (path.length > 1) say(run, 'move', { id: t.id, path, pushed: true })
}
/** Those who had not noticed anybody join in when they see a hero, with all of their group. They act a round later. */
export function wake(run) {
  const map = mapOf(run), seen = new Set(run.foes.filter(f => up(run, 'hero').some(h => gap(map, h.cell, f.cell) <= 9.5 && sees(map, h.cell, f.cell))).map(f => f.group))
  if (!seen.size) return false
  const join = run.foes.filter(f => seen.has(f.group))
  run.foes = run.foes.filter(f => !seen.has(f.group))
  for (const f of join) run.fight.units.push({ ...newFoe(run, f.kind, f.cell, f.id), fresh: true })
  run.fight.undo = []
  say(run, 'wake', { ids: join.map(f => f.id) })
  return true
}
/** Walks a path one square at a time. Those on guard strike once when someone comes into reach. */
export function walk(run, u, path) {
  const map = mapOf(run), struck = new Set()
  let done = [path[0]], quiet = true
  const flush = () => { if (done.length > 1) say(run, 'move', { id: u.id, path: done }); done = [u.cell] }
  for (const cell of path.slice(1)) {
    u.cell = cell
    done.push(cell)
    if (u.side === 'hero' && run.foes.length) { flush(); if (wake(run)) quiet = false }
    const guards = up(run, u.side === 'hero' ? 'foe' : 'hero').filter(o => o.guard === 2 && !struck.has(o) && inReach(map, o.cell, cell, o.reach))
    if (!guards.length) continue
    quiet = false
    flush()
    for (const o of guards) if (u.hp > 0) { struck.add(o); if (!has(o, 'readyblade')) o.guard = 1; say(run, 'note', { id: o.id, text: 'Guard' }); attack(run, o, u, 'strike') }
    if (u.hp <= 0) return false
  }
  flush()
  return quiet
}
export function useSkill(run, u, skill, to) {
  const def = skillOf(u, skill), from = u.cell, t = unitAt(run, to), hits = victims(run, u, skill, to), cells = covers(run, u, skill, to)
  run.fight.undo = []
  if (!def.free) u.ap--
  if (def.attack) u.hit = true
  if (def.cd) u.cd[skill] = def.cd
  if (def.uses) run[def.uses]--
  if (skill !== 'strike') say(run, 'cast', { id: u.id, skill, to })
  for (const v of hits) {
    const other = unit(run, v.id)
    let hit = !!def.sure
    if (def.sure) wound(run, other, v.raw, u)
    else for (let i = 0; i < (def.times ?? 1) && other.hp > 0; i++) hit = attack(run, u, other, skill, from) || hit
    if (!hit) continue
    if (other.hp <= 0) continue
    if (skill === 'shove') push(run, u, other, def.push)
    if (skill === 'pin') { other.pin = true; say(run, 'note', { id: other.id, text: 'Pinned' }) }
  }
  if (def.dazes) for (const f of up(run, 'foe')) if (cells.includes(f.cell)) { f.dazed = true; say(run, 'note', { id: f.id, text: 'Dazzled' }) }
  // Once a turn, or a crowd of small foes would never end.
  if (def.attack && has(u, 'lastcut') && !u.again && hits.some(v => unit(run, v.id).side === 'foe' && unit(run, v.id).hp <= 0)) { u.again = true; u.hit = false; u.ap = Math.max(1, u.ap); say(run, 'note', { id: u.id, text: 'Last Cut' }) }
  if (def.heal) for (const a of def.area ? up(run, u.side).filter(a => cells.includes(a.cell)) : [t]) {
    const got = Math.min(def.heal, a.max - a.hp)
    a.hp += got
    if (got) say(run, 'heal', { id: a.id, amount: got, left: a.hp })
    if (skill === 'mend' && has(u, 'shelter')) { a.wall = true; say(run, 'note', { id: a.id, text: 'Shielded' }) }
  }
  if (skill === 'guard') u.guard = 2
  if (skill === 'dash') u.ap++
  if (skill === 'wall') for (const h of up(run, 'hero')) if (gap(mapOf(run), h.cell, from) < def.area + 0.5) { h.wall = true; say(run, 'note', { id: h.id, text: 'Shielded' }) }
}

function foeTurn(run, f) {
  const p = plan(run, f), map = mapOf(run)
  f.guard = 0
  if (p.does === 'raise') {
    f.called++
    say(run, 'cast', { id: f.id, skill: 'raise', to: f.cell })
    // One after the other: two may have fallen on one square, and only one of them can stand on it.
    for (let i = 0; i < 2; i++) {
      const u = fallen(run).sort((a, b) => gap(map, a.cell, f.cell) - gap(map, b.cell, f.cell))[0]
      if (u) { u.hp = Math.min(u.max, 4); u.fresh = true; say(run, 'rise', { id: u.id }) }
    }
    return
  }
  f.beat++
  if (p.does === 'mark') {
    f.lane = p.lane
    return void say(run, 'mark', { id: f.id, cells: p.lane.cells })
  }
  if (p.does === 'charge') {
    const { cells } = f.lane, from = f.cell, { to } = p
    f.lane = null
    f.cell = to
    say(run, 'charge', { id: f.id, path: [from, to], cells })
    for (const t of up(run, 'hero')) if (cells.includes(t.cell)) wound(run, t, f.damage + 2, f)
    return
  }
  if (p.to !== f.cell) walk(run, f, p.path)
  if (f.hp <= 0) return
  const t = p.target && unit(run, p.target)
  if (t?.hp > 0 && inReach(map, f.cell, t.cell, f.reach)) {
    // The Bone Captain's sword goes all the way round.
    for (const o of FOES[f.kind].boss ? up(run, 'hero').filter(o => o === t || inReach(map, f.cell, o.cell, 1)) : [t]) attack(run, f, o, 'strike')
  } else if (f.reach > 2) { f.guard = 2; say(run, 'note', { id: f.id, text: 'On guard' }) }
}
// ---- Setting up and running rounds ----
/** Danger makes foes of a quest tougher, losing in one place again and again makes them weaker. */
export function newFoe(run, kind, cell, id) {
  const def = FOES[kind], mode = MODES[run.mode], risk = onQuest(run) ? run.quest.danger - 1 : 0, lost = run.tries.at === hereOf(run) ? run.tries.times : 0, mercy = Math.min(8, Math.max(0, lost - (run.mode === 'hard' ? 1 : 0)))
  const hp = Math.max(2, def.hp + mode.hp * (def.boss ? 4 : 1) + risk - mercy * (def.boss ? 4 : 1))
  return { id, side: 'foe', kind, cell, hp, max: hp, move: def.move, reach: def.reach, damage: Math.max(1, def.damage + mode.dmg + (risk > 2 ? 1 : 0)), aim: def.aim + mode.aim - mercy * 6,
    light: false, block: !!def.block, wall: false, guard: 0, pin: false, dazed: false, fresh: false, beat: 0, called: 0, lane: null }
}
export function newHero(run, h, cell) {
  const c = CLASSES[h.kind]
  return { id: h.id, side: 'hero', kind: h.kind, cell, hp: h.hp, max: maxHp(run, h), move: c.move + run.boots + gain(h, 'move'), reach: c.reach, damage: c.damage + gain(h, 'damage'), aim: c.aim + gain(h, 'aim'), light: !!c.light, talents: [...h.talents], again: false,
    block: false, wall: false, guard: 0, pin: false, dazed: false, fresh: false, ap: 2, hit: false, cd: {}, kills: 0 }
}
export const maxHp = (run, h) => CLASSES[h.kind].hp + run.mail * 2 + gain(h, 'hp')
/** The nearest free squares to `from`, by walking, at least `apart` from each other. */
export function camp(run, from, count, apart = 0) {
  const map = mapOf(run), line = [from], seen = new Set(line), out = []
  for (let i = 0; i < line.length && out.length < count; i++) {
    if (!(run.fight ? taken(run, line[i]) : run.foes.some(f => f.cell === line[i])) && out.every(c => gap(map, c, line[i]) >= apart)) out.push(line[i])
    for (const n of near(map, line[i])) if (!seen.has(n)) { seen.add(n); line.push(n) }
  }
  return out
}

/** Won or lost? */
export function settle(run) {
  const f = run.fight
  if (f.result) return
  if (!up(run, 'hero').length) f.result = 'lost'
  else if (f.hold && f.round > f.hold || !up(run, 'foe').length && !f.waves.length) f.result = 'won'
  if (f.result) say(run, 'end', { result: f.result })
}
/** Their whole turn, then the start of the next round. Every loop here is over a fixed list, so it always ends. */
export function endTurn(run) {
  const f = run.fight
  f.undo = []
  for (const u of order(run)) {
    if (u.hp <= 0 || u.fresh) continue
    foeTurn(run, u)
    u.pin = u.dazed = false
    settle(run)
    if (f.result) return
  }
  f.round++
  settle(run)
  if (f.result) return
  for (const w of f.waves.filter(w => w.round <= f.round)) spawn(run, w)
  f.waves = f.waves.filter(w => w.round > f.round)
  for (const u of up(run)) {
    u.fresh = false
    if (u.side === 'foe') { u.block = !!FOES[u.kind].block; continue }
    Object.assign(u, { ap: 2, hit: false, guard: 0, wall: false, again: false })
    for (const k of Object.keys(u.cd)) if (!--u.cd[k]) delete u.cd[k]
  }
  say(run, 'round', { round: f.round })
}
/** A wave comes in from `cell`, which the rules picked when the fight began. */
export function spawn(run, wave) {
  camp(run, wave.cell, wave.kinds.length, 1.4).forEach((c, i) => {
    const u = newFoe(run, wave.kinds[i], c, 'w' + run.fight.nextId++)
    run.fight.units.push(u)
    say(run, 'spawn', { id: u.id })
  })
}
