// Rules of one battle. No DOM, clock or Math.random, so the screen, the tests and the previews share them.
// A tile is one number: y * width + x. `b` is the battle, `u` a unit, `s` the whole campaign.
import { runtime, tactics } from './sdk.js'
import { CLASSES, FOES, LEVELS, PERKS, PROPS, SKILLS, TOUGHER } from './data.js'
import { LEGEND, MAPS, STAGES } from './maps.js'
import { foeTurn } from './foes.js'

const neighbors = new Map()
export function near(b, c) {
  const key = b.w * 100 + b.h
  if (!neighbors.has(key)) neighbors.set(key, Array.from({ length: b.w * b.h }, (_, i) =>
    tactics.neighbors4({ x: i % b.w, y: Math.floor(i / b.w) }).filter(p => tactics.inBounds(p, b.w, b.h)).map(p => p.y * b.w + p.x)))
  return neighbors.get(key)[c]
}
export const steps = (b, a, c) => Math.abs(a % b.w - c % b.w) + Math.abs(Math.floor(a / b.w) - Math.floor(c / b.w))
export const has = (u, perk) => u.perks?.includes(perk) ?? false
export const isThing = u => !!FOES[u.kind]?.thing
export const living = (b, side) => b.units.filter(u => u.hp > 0 && (!side || u.side === side))
export const fighters = (b, side) => living(b, side).filter(u => !isThing(u))
export const unitAt = (b, c) => b.units.find(u => u.hp > 0 && u.cell === c)
export const unit = (b, id) => b.units.find(u => u.id === id)
export const skillsOf = u => [CLASSES[u.kind].skill, ...u.perks.map(p => PERKS[p].skill).filter(Boolean), 'brace']
export const blocked = (b, c) => !!b.props[c] || b.land[c] === '!'

// Sight is the same both ways. Results are kept until a prop changes, because b.props is replaced then.
const sights = new WeakMap()
export function sight(b, a, c) {
  if (!sights.has(b.props)) sights.set(b.props, new Map())
  const memo = sights.get(b.props), key = Math.min(a, c) * 1000 + Math.max(a, c)
  if (!memo.has(key)) {
    const at = i => ({ x: i % b.w, y: Math.floor(i / b.w) })
    memo.set(key, tactics.sightClear(at(a), at(c), (x, y) => !!PROPS[b.props[y * b.w + x]]?.tall))
  }
  return memo.get(key)
}

// Every tile a unit can stop on, with the way there. Friends can be walked past, foes cannot.
export function reach(b, u, budget = u.move) {
  const others = new Map(living(b).map(o => [o.cell, o]))
  others.delete(u.cell)
  const found = tactics.reachable(u.cell, u.pinned ? 0 : budget, c => near(b, c),
    (_, to) => blocked(b, to) || (others.has(to) && others.get(to).side !== u.side) ? Infinity : b.land[to] === ',' ? 2 : 1, String)
  return { found, stops: [...found.values()].map(r => r.cell).filter(c => !others.has(c)) }
}
export const pathTo = (r, cell) => tactics.pathTo(r.found, String(cell)).map(Number)

// 0, 20 or 40: what stands between a unit on `cell` and a shot from `from`. Only the side facing the shot counts.
export function coverAt(b, cell, from) {
  const dx = from % b.w - cell % b.w, dy = Math.floor(from / b.w) - Math.floor(cell / b.w)
  let best = 0
  if (dx && Math.abs(dx) >= Math.abs(dy)) best = PROPS[b.props[cell + Math.sign(dx)]]?.cover ?? 0
  if (dy && Math.abs(dy) >= Math.abs(dx)) best = Math.max(best, PROPS[b.props[cell + Math.sign(dy) * b.w]]?.cover ?? 0)
  return best
}

// Arrows and bolts, which cover stops. Blades, spears and magic go past it.
export const shoots = u => u.range > 1 && !u.magic && !u.reach
// How safe a tile is from the shooters of the other side who could come close enough next turn: how many there are, how many it covers from
// where they stand, and the least cover it gives. The marks on the board and the words under it both use this.
export function shelter(b, cell, side = 'hero') {
  const all = fighters(b, side === 'hero' ? 'foe' : 'hero').filter(f => shoots(f) && f.kind !== 'golem' && steps(b, f.cell, cell) <= f.move + f.range), covers = all.map(f => coverAt(b, cell, f.cell))
  return { all, safe: covers.filter(Boolean).length, cover: all.length ? Math.min(...covers) : 0 }
}

export const rangeOf = (u, skill) => SKILLS[skill].range ?? u.range
export const inReach = (b, u, skill, from, to) => {
  const d = steps(b, from, to)
  return d > 0 && d <= rangeOf(u, skill) && (d === 1 || sight(b, from, to))
}

// The Warlord takes half damage while a signal fire burns.
export const fed = b => living(b, 'foe').some(u => u.kind === 'fire')
// What armor, wards and shields leave of a hit.
function soften(b, t, n) {
  if (t.ward) return 0
  if (t.kind === 'warlord' && fed(b)) n = Math.ceil(n / 2)
  if (t.block) n = Math.ceil(n / 2)
  return t.bulwark ? Math.max(1, n - 2) : n
}

// The exact chance and damage of an attack, with the reasons. Previews and real attacks both use this.
export function odds(b, u, t, skill = 'strike', from = u.cell) {
  const d = steps(b, from, t.cell), why = []
  let chance = u.aim, damage = SKILLS[skill].damage ?? u.damage
  const add = (n, text) => { if (n) { chance += n; why.push((n > 0 ? '+' : '') + n + '% ' + text) } }
  const hurt = (n, text) => { if (n) { damage += n; why.push((n > 0 ? '+' : '') + n + ' damage ' + text) } }
  // A shot, not a blade, a spear or magic: cover and distance matter.
  const shot = shoots(u) && !(has(u, 'knives') && d === 1)
  if (shot) {
    const cover = coverAt(b, t.cell, from)
    add(-cover, cover > 20 ? 'high cover' : 'cover')
    if (!cover && !isThing(t)) hurt(1, 'in the open')
    if (d === 1) add(-25, 'too close')
    if (d > 4) add(-5 * (d - 4), 'far away')
  }
  add((b.land[from] === '^' ? 15 : 0) - (b.land[t.cell] === '^' ? 15 : 0), b.land[from] === '^' ? 'high ground' : 'it is higher')
  if (t.brace) add(-20, 'braced')
  if (has(t, 'slippery')) add(-15, 'slippery')
  add(u.focus ?? 0, 'inspired')
  hurt(u.boost ?? 0, u.side === 'foe' ? 'war chant' : 'inspired')
  if (u.whet) hurt(2, 'whetstone')
  if (has(u, 'backstab') && living(b, 'hero').some(o => o.id !== u.id && steps(b, o.cell, t.cell) === 1)) hurt(2, 'backstab')
  if (has(u, 'finish') && t.hp < t.max) hurt(2, 'finish it')
  if (skill === 'shove' && has(u, 'heavy')) hurt(3, 'heavy shove')
  if (skill === 'blast' && has(u, 'bigblast')) hurt(1, 'bigger blast')
  if (u.kind === 'wolf' && living(b, 'foe').some(o => o.kind === 'wolf' && o.id !== u.id && steps(b, o.cell, t.cell) === 1)) hurt(1, 'pack')
  const raw = Math.max(1, damage)
  damage = soften(b, t, raw)
  if (damage < raw) why.push(t.ward ? 'warded' : t.block ? 'shield halves the first hit' : t.kind === 'warlord' ? 'halved while a fire burns' : 'bulwark')
  if (skill === 'blast' || isThing(t)) return { chance: 100, damage, raw, why: why.filter(w => !w.includes('%')) }
  return { chance: Math.max(5, Math.min(100, chance)), damage, raw, why }
}

// Tiles a skill can be pointed at from `from`.
export function targets(b, u, skill, from = u.cell) {
  const { at, range, self } = SKILLS[skill]
  if (at === 'self') return [from]
  if (at === 'foe') return living(b, u.side === 'hero' ? 'foe' : 'hero').filter(t => inReach(b, u, skill, from, t.cell)).map(t => t.cell)
  const far = range + (skill === 'heal' && has(u, 'lantern') ? 2 : 0)
  if (at === 'ally') return fighters(b, u.side).filter(t => t.id === u.id ? self : steps(b, from, t.cell) <= far).map(t => t.id === u.id ? from : t.cell)
  if (at === 'line') return near(b, from).filter(c => lineFrom(b, u, from, c).some(x => unitAt(b, x)?.side === 'foe'))
  const cells = b.land.map((_, i) => i).filter(c => c !== from && steps(b, from, c) <= far)
  if (at === 'empty') return cells.filter(c => !b.props[c] && !unitAt(b, c) && !b.traps.includes(c) && !'!E='.includes(b.land[c]) && sight(b, from, c))
  return cells.filter(c => sight(b, from, c) && !b.props[c])
}
// The tiles a spear passes through when it is pushed toward the next tile `c`.
export function lineFrom(b, u, from, c) {
  const out = []
  for (let i = 0, step = c - from; i < (has(u, 'haft') ? 3 : 2) && !b.props[c]; i++) {
    out.push(c)
    if (!near(b, c).includes(c + step)) break
    c += step
  }
  return out
}
// Everybody a skill would hit, with the odds for each.
export function victims(b, u, skill, to, from = u.cell) {
  const { at, attack, area } = SKILLS[skill]
  if (!attack || at === 'self') return []
  let cells = [to]
  if (at === 'line') cells = lineFrom(b, u, from, to)
  if (at === 'cell') cells = [to, ...(area ? near(b, to) : [])]
  return cells.map(c => c === from ? u : unitAt(b, c) === u ? undefined : unitAt(b, c))
    .filter(t => t && (at === 'cell' ? t.side === 'foe' || !has(u, 'safe') : t.side !== u.side))
    .map(t => ({ id: t.id, ...odds(b, u, t, skill, from) }))
}

export const ready = (u, skill) => {
  const def = SKILLS[skill]
  if (u.hp <= 0) return 'Down'
  if (u.cd[skill]) return 'Ready in ' + u.cd[skill]
  if (def.attack && u.attacked) return 'Already attacked'
  if (!u.actions && !def.free && !(skill === 'build' && has(u, 'quick'))) return 'No actions left'
  if (skill === 'brace' && u.brace) return 'Braced'
  if (skill === 'watch' && u.watch) return 'On watch'
  return ''
}

// Which foes could hit a hero standing on `cell` next turn, and how hard. Used for warnings before a move.
export function dangers(b, u, cell = u.cell) {
  const home = u.cell
  u.cell = cell
  const out = []
  for (const f of fighters(b, 'foe')) {
    if (f.numb || f.kind === 'golem') continue
    let best = null
    for (const from of reach(b, f).stops) {
      if (!inReach(b, f, 'strike', from, cell)) continue
      const o = odds(b, f, u, 'strike', from)
      if (!best || o.chance > best.chance) best = o
    }
    if (best) out.push({ id: f.id, chance: best.chance, damage: best.damage })
  }
  u.cell = home
  return out
}
// Foes on watch that would shoot along a path.
export const watchers = (b, u, path) => living(b, 'foe').filter(f => f.watch && path.slice(1).some(c => inReach(b, f, 'strike', c, f.cell)))

// ---- Changes. `s.events` tells the screen what happened, in order. ----
const say = (s, type, data) => s.events.push({ type, ...data })
export function roll(s, chance) {
  const rng = runtime.makeRng(s.rng), n = rng() * 100
  s.rng = rng.state()
  s.b.undo = []
  return n < chance
}
function setProp(s, cell, prop) {
  s.b.props = s.b.props.map((p, i) => i === cell ? prop : p)
  say(s, 'prop', { cell, prop })
}
export function wound(s, t, amount, by) {
  if (t.hp <= 0) return
  const damage = soften(s.b, t, amount)
  if (t.ward) t.ward = false
  t.block = false
  t.hp = Math.max(0, t.hp - damage)
  t.hold = false
  say(s, 'hit', { id: t.id, by: by?.id, damage, left: t.hp })
  if (t.hp) return
  say(s, 'fall', { id: t.id })
  if (by?.side === 'hero' && t.side === 'foe' && !isThing(t)) by.kills++
}
// One attack on one target. Returns true when it hit.
export function attack(s, u, t, skill, from = u.cell, bonus = 0) {
  const { b } = s, o = odds(b, u, t, skill, from)
  say(s, 'swing', { id: u.id, at: t.cell, skill })
  const hit = roll(s, o.chance + bonus)
  if (hit) wound(s, t, o.raw, u)
  else say(s, 'miss', { id: t.id, by: u.id })
  u.whet = false
  if (u.side === 'foe') u.boost = 0
  if (t.hp > 0 && u.hp > 0 && has(t, 'riposte') && u.side === 'foe' && steps(b, u.cell, t.cell) === 1 && skill === 'strike') {
    say(s, 'note', { id: t.id, text: 'Riposte' })
    attack(s, t, u, 'strike')
  }
  return hit
}
function push(s, u, t, count) {
  const { b } = s
  if (isThing(t)) return
  const dx = t.cell % b.w - u.cell % b.w, dy = Math.floor(t.cell / b.w) - Math.floor(u.cell / b.w)
  if (!dx && !dy) return
  const stepX = Math.abs(dx) >= Math.abs(dy) ? Math.sign(dx) : 0, stepY = stepX ? 0 : Math.sign(dy)
  const dir = stepY * b.w + stepX
  for (let i = 0; i < count && t.hp > 0; i++) {
    const to = t.cell + dir, open = near(b, t.cell).includes(to), other = open && unitAt(b, to)
    if (!open || b.props[to] || other) {
      say(s, 'note', { id: t.id, text: 'Crash' })
      wound(s, t, 2, u)
      if (other) wound(s, other, 2, u)
      return
    }
    t.cell = to
    say(s, 'move', { id: t.id, path: [to - dir, to], pushed: true })
    arrive(s, t, u)
    if (b.land[to] === '!') { wound(s, t, 4, u); return }
  }
}
function arrive(s, u, by) {
  const { b } = s
  if (u.side !== 'foe' || !b.traps.includes(u.cell)) return false
  b.traps = b.traps.filter(c => c !== u.cell)
  say(s, 'trap', { cell: u.cell })
  wound(s, u, 4, by ?? living(b, 'hero').find(h => has(h, 'trap')))
  return true
}
// Walks a path one tile at a time. Watchers, set spears and traps can interrupt.
export function walk(s, u, path) {
  const { b } = s
  let done = [path[0]], quiet = true
  const flush = () => { if (done.length > 1) say(s, 'move', { id: u.id, path: done }); done = [u.cell] }
  for (const cell of path.slice(1)) {
    u.cell = cell
    done.push(cell)
    const free = !living(b).some(o => o !== u && o.cell === cell)
    const watching = living(b, u.side === 'hero' ? 'foe' : 'hero').filter(o => o.watch && inReach(b, o, 'strike', o.cell, cell) && o.cell !== cell)
    const spears = u.side === 'foe' ? living(b, 'hero').filter(o => has(o, 'set') && !o.stabbed && inReach(b, o, 'strike', o.cell, cell)) : []
    const trapped = b.traps.includes(cell) && u.side === 'foe'
    if (!watching.length && !spears.length && !trapped) continue
    quiet = false
    flush()
    for (const o of watching) if (u.hp > 0) { o.watch--; say(s, 'note', { id: o.id, text: 'Watch' }); attack(s, o, u, 'strike') }
    for (const o of spears) if (u.hp > 0) { o.stabbed = true; say(s, 'note', { id: o.id, text: 'Set spear' }); attack(s, o, u, 'strike') }
    if (u.hp > 0 && trapped) arrive(s, u)
    if (u.hp <= 0 || (trapped && free)) return quiet
  }
  flush()
  return quiet
}

export function useSkill(s, u, skill, to) {
  const { b } = s, def = SKILLS[skill], t = unitAt(b, to), from = u.cell
  b.undo = []
  b.did[skill] = true
  if (!def.free && !(skill === 'build' && has(u, 'quick'))) u.actions--
  if (def.attack) u.attacked = true
  if (def.cd) u.cd[skill] = def.cd - (skill === 'blast' && has(u, 'focus') ? 1 : 0)
  if (def.attack && def.at !== 'self') {
    if (skill !== 'strike') say(s, 'cast', { id: u.id, skill, at: to })
    for (const v of victims(b, u, skill, to)) {
      const target = unit(b, v.id)
      if (!attack(s, u, target, skill, from) || target.hp <= 0) continue
      if (skill === 'shove') push(s, u, target, def.push)
      else if (has(u, 'drive') && skill === 'strike') push(s, u, target, 1)
      if (skill === 'pin' && target.kind !== 'warlord') { target.pinned = true; say(s, 'note', { id: target.id, text: 'Pinned' }) }
      if (skill === 'frost' && target.kind !== 'warlord' && !isThing(target)) { target.numb = true; say(s, 'note', { id: target.id, text: 'Frozen' }) }
    }
    return
  }
  say(s, 'cast', { id: u.id, skill, at: to })
  const mend = (h, n) => { const got = Math.min(n, h.max - h.hp); h.hp += got; say(s, 'heal', { id: h.id, amount: got, left: h.hp }) }
  if (skill === 'watch') u.watch = has(u, 'twin') ? 2 : 1
  if (skill === 'brace') u.brace = true
  if (skill === 'dash') u.actions++
  if (skill === 'ward') t.ward = true
  if (skill === 'build') setProp(s, to, 'crates')
  if (skill === 'trap') { b.traps = [...b.traps, to]; say(s, 'trapset', { cell: to }) }
  if (skill === 'rally') { t.actions++; t.attacked = false; if (has(u, 'inspire')) { t.focus = 20; t.boost = 1 } }
  if (skill === 'heal') {
    mend(t, 5 + (has(u, 'lantern') ? 2 : 0))
    if (has(u, 'circle')) for (const h of fighters(b, 'hero')) if (h !== t && steps(b, h.cell, to) === 1) mend(h, 3)
  }
  if (skill === 'cry' || skill === 'bulwark')
    for (const h of fighters(b, 'hero')) if (steps(b, h.cell, from) <= def.area) {
      if (skill === 'cry') { h.focus = 15; h.boost = 1 } else h.bulwark = true
      say(s, 'note', { id: h.id, text: skill === 'cry' ? 'Inspired' : 'Shielded' })
    }
}

export function smash(s, f) {
  const cell = near(s.b, f.cell).find(c => PROPS[s.b.props[c]]?.weak)
  if (cell !== undefined) setProp(s, cell, '')
}

// ---- Setting up and running rounds ----
// Foes get tougher further up the pass, as the heroes do.
export function newFoe(b, kind, cell, level) {
  const def = FOES[kind], tune = LEVELS[level], stage = STAGES.findIndex(maps => maps.includes(b.map))
  const hp = def.thing ? def.hp : Math.max(3, def.hp + tune.hp * (def.hp > 12 ? 2 : 1) + TOUGHER.hp[stage])
  return { id: kind + b.nextId++, side: def.ours ? 'hero' : 'foe', kind, cell, hp, max: hp, move: def.move ?? 0, range: def.range ?? 0,
    damage: def.thing ? 0 : Math.max(1, def.damage + tune.damage + TOUGHER.damage[stage]), aim: Math.max(0, (def.aim ?? 0) + tune.aim), magic: !!def.magic, block: kind === 'shield', hold: false }
}
export function newHero(hero, cell, buff) {
  const def = CLASSES[hero.id], sum = key => hero.perks.reduce((n, p) => n + (PERKS[p].add?.[key] ?? 0), def[key])
  const max = sum('hp')
  return { id: hero.id, side: 'hero', kind: hero.id, cell, max: max + (buff.meal ? 2 : 0), hp: Math.max(1, max - hero.hurt) + (buff.meal ? 2 : 0),
    move: sum('move'), range: sum('range'), damage: sum('damage'), aim: sum('aim'), magic: !!def.magic, reach: !!def.reach,
    perks: [...hero.perks], actions: 2, attacked: false, cd: {}, kills: 0, whet: !!buff.whet }
}
export function newBattle(id, heroes, level, buff) {
  const map = MAPS[id], w = map.on[0].length, h = map.on.length
  const b = { map: id, w, h, round: 1, land: [...map.land.join('')], props: Array(w * h).fill(''), units: [], traps: [], marks: [], undo: [], did: {}, nextId: 1, result: null,
    waves: [...map.waves ?? [], ...LEVELS[level].extra ? map.extra : []].map(([round, kind, x, y]) => ({ round, kind, cell: y * w + x })) }
  ;[...map.on.join('')].forEach((sign, cell) => {
    if (sign === '.') return
    if (heroes[sign - 1]) b.units.push(newHero(heroes[sign - 1], cell, buff))
    const what = LEGEND[sign]
    if (PROPS[what]) b.props[cell] = what
    else if (FOES[what]) {
      const f = newFoe(b, what, cell, level)
      f.hold = !!map.hold?.includes(sign)
      b.units.push(f)
    }
  })
  return b
}

const rollCart = s => {
  const { b } = s, cart = living(b, 'hero').find(u => u.kind === 'cart')
  if (!cart || !fighters(b, 'hero').some(h => steps(b, h.cell, cart.cell) <= 2)) return
  const path = [cart.cell]
  for (let i = 0; i < 2; i++) {
    const next = near(b, path.at(-1)).find(c => '=E'.includes(b.land[c]) && !path.includes(c) && !cart.been?.includes(c))
    if (next === undefined) break
    const other = unitAt(b, next)
    if (other?.side === 'foe') break
    // A hero on the road steps aside if there is room.
    if (other) {
      const aside = near(b, next).find(c => !blocked(b, c) && !unitAt(b, c) && c !== path.at(-1) && !'=E'.includes(b.land[c]))
      if (aside === undefined) break
      other.cell = aside
      say(s, 'move', { id: other.id, path: [next, aside] })
    }
    path.push(next)
  }
  if (path.length < 2) return
  cart.been = [...cart.been ?? [], ...path.slice(0, -1)]
  cart.cell = path.at(-1)
  say(s, 'move', { id: cart.id, path })
}

export function settle(s) {
  const { b } = s, map = MAPS[b.map]
  if (b.result) return
  const heroes = fighters(b, 'hero'), foes = fighters(b, 'foe'), alive = kind => living(b).some(u => u.kind === kind)
  const over = b.round > map.limit
  let result = null
  if (!heroes.length || (map.goal === 'escort' && !alive('cart')) || (map.goal === 'hold' && !alive('shrine'))) result = 'lost'
  else if (map.goal === 'rout' || map.goal === 'hold') { if (!foes.length && !b.waves.length) result = 'won' }
  else if (map.goal === 'escort') { if (b.land[living(b).find(u => u.kind === 'cart').cell] === 'E') result = 'won' }
  else if (map.goal === 'reach') { if (heroes.filter(h => b.land[h.cell] === 'E').length >= Math.min(map.need, heroes.length)) result = 'won' }
  else if (map.goal === 'break') { if (!living(b, 'foe').some(isThing)) result = 'won' }
  else if (!alive('warlord')) result = 'won'
  if (!result && over) result = map.goal === 'hold' ? 'won' : 'lost'
  b.result = result
  if (result) say(s, 'end', { result })
}

// The foes' whole turn, then the start of the next round. Every loop here is over a fixed list, so it always ends.
export function endTurn(s) {
  const { b } = s
  b.undo = []
  b.did.end = true
  if (MAPS[b.map].goal === 'escort') { rollCart(s); settle(s); if (b.result) return }
  if (b.marks.length) {
    const marks = b.marks
    b.marks = []
    say(s, 'slam', { cells: marks.flatMap(m => m.cells) })
    for (const m of marks) for (const c of m.cells) {
      const t = unitAt(b, c)
      if (t && t.id !== m.by && !(t.side === 'foe' && isThing(t))) wound(s, t, m.damage)
    }
    settle(s)
    if (b.result) return
  }
  const order = fighters(b, 'foe').sort((x, y) => (y.kind === 'shaman') - (x.kind === 'shaman'))
  for (const f of order) {
    if (f.hp <= 0) continue
    f.watch = 0
    foeTurn(s, f)
    f.pinned = f.numb = false
    settle(s)
    if (b.result) return
  }
  b.round++
  settle(s)
  if (b.result) return
  for (const wave of b.waves.filter(w => w.round <= b.round)) {
    const around = tactics.distanceField([wave.cell], c => near(b, c), String, { passable: c => !blocked(b, c) })
    // The tile may hold crates or a hero by now.
    const cell = [...around.keys()].find(c => !unitAt(b, +c) && !blocked(b, +c))
    if (cell === undefined) continue
    const f = newFoe(b, wave.kind, +cell, s.level)
    b.units.push(f)
    say(s, 'spawn', { unit: structuredClone(f) })
  }
  b.waves = b.waves.filter(w => w.round > b.round)
  for (const u of living(b)) {
    if (u.kind === 'shield') u.block = true
    if (u.side === 'foe' || isThing(u)) continue
    Object.assign(u, { actions: 2, attacked: false, brace: false, bulwark: false, watch: 0, stabbed: false, focus: 0, boost: 0 })
    for (const k of Object.keys(u.cd)) if (!--u.cd[k]) delete u.cd[k]
  }
  say(s, 'round', { round: b.round })
}
