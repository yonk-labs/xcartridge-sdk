// The game with no screen. Out of a fight the squad walks in real time, a 60th of a second at a time. In a fight nothing
// moves until somebody chooses. Nothing here reads a clock or Math.random, so the same inputs always give the same game.
// The town, its rooms and the ways through them come from the SDK's `places`.
import { places } from './sdk.js'
import { bandsOf, heartOf, HOLD, jobs, SORTS, wavesOf } from './quests.js'
import { at, camp, cellOf, endTurn, flood, gap, learner, levelOf, maxHp, newHero, open, pathTo, reach, ready, say, sees, settle, skillsOf, spawn, targets, tree, unit, up, useSkill, wake, walk } from './fight.js'
import { BILL, CHAT, CLASSES, CUSTOMERS, FOES, FOLKS, FREE, GANGS, GUESTS, KEEPERS, LEVELS, MODES, NAMES, ODO, PAY, SEXTON, SHOPS, SKILLS, SQUAD, START, STEPS, STROLL, TALENTS } from './data.js'
import { doorName, doorOf, hereOf, home, jobOf, mapOf, nameAt, onQuest, regionOf, road } from './world.js'

const PACE = 5 / 60, SIGHT = 9.5
// Down, right, up, left, as the library numbers them.
export const posters = run => jobs.board(run.seed, run.quests)
const key = run => cellOf(mapOf(run), run.lead.x, run.lead.y)
const middle = (map, c) => { const p = at(map, c); return { x: p.x + 0.5, y: p.y + 0.5 } }

// ---- The squad on foot. The captain walks, the others follow the same path a little behind. ----
/** Where hero number `i` is out of a fight, and which way they face. */
export function placeOf(run, i) {
  let left = run.heroes[i].back, p = run.lead, yaw = run.lead.yaw
  for (let k = run.trail.length - 1; k >= 0 && left > 0; k--) {
    const q = run.trail[k], far = Math.hypot(p.x - q.x, p.y - q.y)
    if (far > 0.01) yaw = Math.atan2(p.y - q.y, p.x - q.x)
    if (far >= left) return { x: p.x + (q.x - p.x) * left / far, y: p.y + (q.y - p.y) * left / far, yaw }
    left -= far; p = q
  }
  return { x: p.x, y: p.y, yaw }
}
/** Remembers where the captain walked, and lets the others catch up. */
function follow(run, far) {
  const { lead, trail } = run, last = trail.at(-1)
  if (Math.hypot(lead.x - last.x, lead.y - last.y) > 0.3) trail.push({ x: lead.x, y: lead.y })
  let most = 0
  run.heroes.forEach((h, i) => { h.back = i ? Math.max(Math.min(h.back + far, i * 1.1), h.back + far - PACE * 1.7) : 0; most = Math.max(most, h.back) })
  let long = 0, k = trail.length - 1
  for (; k > 0 && long < most + 2; k--) long += Math.hypot(trail[k].x - trail[k - 1].x, trail[k].y - trail[k - 1].y)
  trail.splice(0, k)
}
/** What the squad has seen of a map inside. Out on the street everything is known. */
function look(run, cells, far = 10.5) {
  if (run.at.door === null) return
  const map = mapOf(run), seen = [...run.seen]
  for (const c of cells) {
    const { x, y } = at(map, c)
    for (let b = -10; b <= 10; b++) for (let a = -10; a <= 10; a++) {
      const n = (y + b) * map.width + x + a
      if (x + a < 0 || x + a >= map.width || y + b < 0 || y + b >= map.height || seen[n] === '1' && Math.abs(a) + Math.abs(b) || Math.hypot(a, b) > far || !sees(map, c, n)) continue
      seen[n] = '1'
    }
  }
  run.seen = seen.join('')
}
function stroll(run, sx, sy) {
  const p = run.lead, map = mapOf(run), was = key(run)
  let far = 0
  if (sx || sy) {
    run.way = []; run.then = null
    const long = Math.max(1, Math.hypot(sx, sy)), dx = sx / long * PACE, dy = sy / long * PACE, free = (x, y) => [[-1, -1], [1, -1], [-1, 1], [1, 1]].every(([a, b]) => places.walkable(map, x + a * 0.26, y + b * 0.26))
    const x = p.x, y = p.y
    if (free(p.x + dx, p.y)) p.x += dx
    if (free(p.x, p.y + dy)) p.y += dy
    far = Math.hypot(p.x - x, p.y - y)
    p.yaw = Math.atan2(sy, sx)
  } else if (run.way.length) {
    let left = PACE
    while (left > 1e-6 && run.way.length) {
      const [q] = run.way, d = Math.hypot(q.x - p.x, q.y - p.y), go = Math.min(d, left)
      if (d > 1e-6) { p.yaw = Math.atan2(q.y - p.y, q.x - p.x); p.x += (q.x - p.x) * go / d; p.y += (q.y - p.y) * go / d }
      if (d <= left) run.way.shift()
      far += go; left -= go
    }
  }
  follow(run, far)
  if (key(run) !== was) { look(run, [key(run)]); if (notice(run)) return }
  if (run.then) {
    const { id } = run.then, o = actions(run).find(o => o.id === id), talk = o?.kind === 'talk' && Math.hypot(o.x - p.x, o.y - p.y) <= o.reach && sees(map, key(run), cellOf(map, o.x, o.y))
    // Nobody walks round the counter: they talk from where they can.
    if (talk) run.way = []
    if (run.way.length) return
    if (o && Math.hypot(o.x - p.x, o.y - p.y) <= o.reach) { run.then = null; perform(run, o) }
    // They walked on in the meantime.
    else if (!o || run.then.tries-- <= 0 || !walkTo(run, o)) run.then = null
  }
}
/** Sets out for a square. Returns false when there is no way. */
function walkTo(run, to) {
  const map = mapOf(run), way = places.walkWay(map, run.lead, to)
  // Somebody behind a counter: go to the nearest square in front of it.
  if (way.length) run.way = way.slice(1)
  else {
    const field = flood(map, [key(run)]), near = field.map((d, c) => d === Infinity ? null : { ...middle(map, c), d }).filter(Boolean)
    const best = near.reduce((a, b) => { const r = p => Math.hypot(p.x - to.x, p.y - to.y) + p.d * 0.001; return r(b) < r(a) ? b : a })
    if (Math.hypot(best.x - to.x, best.y - to.y) > 3) return false
    run.way = places.walkWay(map, run.lead, best).slice(1)
  }
  return true
}

// ---- Who waits where ----
const kept = new Map(), once = (id, make) => { if (!kept.has(id)) kept.set(id, make()); return kept.get(id) }
/** The bands of the map the squad is on: a square and foes for each. */
function bands(run, spot) {
  if (onQuest(run)) return run.quest.done ? [] : bandsOf(jobOf(run), regionOf(run), run.at)
  const name = nameAt(run), list = GANGS[name]?.[run.at.level], hard = MODES[run.mode].more
  if (!list || (name === 'street' ? !run.ambush : name === 'hideout' ? run.step !== 2 : name === 'watch' ? run.step < 2 : run.step !== 4)) return []
  const kinds = b => [...b.kinds, ...hard ? b.more : []]
  // On the street they come from the way to the guild hall.
  if (name === 'street') { const way = places.walkWay(home.map, spot, doorOf('guild').spot); return [{ ...way[Math.min(way.length - 1, 9)], kinds: kinds(list[0]) }] }
  const way = once(`way/${name}/${run.at.level}`, () => {
    const map = mapOf(run), down = places.thingsIn(home, run.at).find(t => t.to === run.at.level + 1), from = run.at.level ? places.takeExit(home, { ...run.at, level: run.at.level - 1, x: 0, y: 0, turn: 0 }, run.at.level) : places.enterPlace(home, run.at.door)
    return places.walkWay(map, from, name === 'crypt' && down ? down : places.farSquare(map, from, 60))
  })
  return list.map(b => ({ ...way[Math.floor((way.length - 1) * b.at)], kinds: kinds(b) }))
}
/** Puts the squad on `spot`, with everyone who belongs there. */
export function arrive(run, spot) {
  run.at = { door: spot.door, level: spot.level }
  Object.assign(run, { lead: { x: spot.x, y: spot.y, yaw: places.TURN_YAW[spot.turn] }, trail: [{ x: spot.x, y: spot.y }], way: [], then: null, foes: [], fight: null, moves: run.moves + 1 })
  for (const h of run.heroes) h.back = 0
  const map = mapOf(run)
  run.seen = run.at.door === null ? '' : '0'.repeat(map.width * map.height)
  bands(run, spot).forEach((b, g) => {
    const group = `${hereOf(run)}/${g}`
    if (run.beaten.includes(group)) return
    camp(run, cellOf(map, b.x, b.y), b.kinds.length, 1.4).forEach((cell, i) => run.foes.push({ id: `${g}-${i}`, group, kind: b.kinds[i], cell }))
  })
  look(run, [key(run)])
  notice(run)
}
/** A newer version may have moved a wall onto somebody in an old save. Then this place starts again from its way in, and the pack stays. */
function resettle(run) {
  const map = mapOf(run), { door, level } = run.at, region = regionOf(run), shut = c => c >= 0 && c < map.width * map.height && !open(map, c), units = run.fight?.units ?? []
  if (run.seen.length === (door === null ? 0 : map.width * map.height) && ![run.lead, ...run.trail].some(p => shut(cellOf(map, p.x, p.y))) && ![...run.foes, ...units].some(o => shut(o.cell))) return
  arrive(run, door === null ? region.start : level ? places.takeExit(region, { door, level: level - 1, x: 0, y: 0, turn: 0 }, level) : places.enterPlace(region, door))
}
/** Starts a fight when the captain sees somebody who is up to no good, and they see the captain. */
function notice(run) {
  const map = mapOf(run), c = key(run)
  if (!run.foes.some(f => gap(map, f.cell, c) <= SIGHT && sees(map, c, f.cell))) return false
  battle(run)
  return true
}
function battle(run, more = {}) {
  const map = mapOf(run), spots = run.heroes.map((_, i) => placeOf(run, i))
  run.way = []; run.then = null
  run.fight = { round: 1, units: [], waves: [], hold: 0, fetch: false, undo: [], result: null, nextId: 1, ...more }
  run.heroes.forEach((h, i) => run.fight.units.push(newHero(run, h, camp(run, cellOf(map, spots[i].x, spots[i].y), 1)[0])))
  wake(run)
  // The squad moves first, and nobody has to wait a round after that.
  for (const u of run.fight.units) u.fresh = false
  say(run, 'fight', { size: up(run, 'foe').length })
  lightUp(run)
}
/** In a fight every hero looks out, and nobody stands on a floor that is not drawn. */
function lightUp(run) { for (const [side, far] of [['hero', 10.5], ['foe', 2.9]]) look(run, up(run, side).map(u => u.cell), far) }
/** The end of a fight. Wounds stay. The fallen get up with one health, on Hard only the captain does. */
function after(run) {
  const { fight } = run, won = fight.result === 'won', map = mapOf(run)
  if (!won) return carried(run)
  const fell = fight.units.filter(u => u.side === 'hero' && !u.hp).map(u => u.id), stood = fight.units.filter(u => u.side === 'foe' && u.hp > 0).length
  let coins = fight.units.reduce((n, u) => n + (u.side === 'foe' && !u.hp ? FOES[u.kind].coin : 0), 0)
  const cells = new Map(fight.units.map(u => [u.id, u.cell])), groups = fight.units.filter(u => u.side === 'foe' && u.id[0] !== 'w').map(u => `${hereOf(run)}/${u.id.split('-')[0]}`), boss = fight.units.some(u => u.kind === 'captain')
  for (const h of run.heroes) { const u = unit(run, h.id); h.hp = Math.max(1, u.hp); h.kills += u.kills }
  const lost = MODES[run.mode].forever ? run.heroes.filter((h, i) => i && fell.includes(h.id)) : []
  run.heroes = run.heroes.filter(h => !lost.includes(h))
  // Everybody learns from the whole fight, so nobody has to run after the last blow.
  const xp = fight.units.reduce((n, u) => n + (u.side === 'foe' && !u.hp ? FOES[u.kind].xp : 0), 0), risen = run.heroes.filter(h => { const was = levelOf(h); h.xp = Math.min(LEVELS.at(-1), h.xp + xp); return levelOf(h) > was }).map(h => h.id)
  const healer = run.heroes.find(h => h.kind === 'healer')
  if (healer) for (const h of run.heroes) h.hp = Math.min(maxHp(run, h), h.hp + 3)
  run.beaten.push(...new Set(groups))
  run.stopped += fight.units.filter(u => u.side === 'foe' && !u.hp).length
  run.fight = null; run.tries = { at: '', times: 0 }; run.won++
  // They fall in behind the captain again, each from where the fight left them.
  run.lead = { ...middle(map, cells.get('h1')), yaw: run.lead.yaw }
  let trail = [{ x: run.lead.x, y: run.lead.y }], long = 0
  run.heroes.forEach((h, i) => {
    if (!i) return void (h.back = 0)
    const way = places.walkWay(map, trail.at(-1), middle(map, cells.get(h.id)))
    for (let k = 1; k < way.length; k++) long += Math.hypot(way[k].x - way[k - 1].x, way[k].y - way[k - 1].y)
    trail.push(...way.slice(1)); h.back = long
  })
  run.trail = trail.reverse()
  run.coins += coins
  say(run, 'won', { coins, xp, fell: fell.length, lost: lost.map(h => h.name), fled: stood, healed: !!healer })
  if (risen.length) say(run, 'level', { ids: risen })
  if (boss) { run.step = 5; pay(run, 'crypt') }
  else if (onQuest(run)) questWon(run, fight)
  else if (nameAt(run) === 'street') { run.ambush = false; run.step = 3; pay(run, 'street') }
  else if (quiet(run, nameAt(run))) {
    if (nameAt(run) === 'hideout') run.ambush = true
    pay(run, nameAt(run))
  }
}
/** A place of the story pays once, when its last band is beaten. The crypt pays for its captain. */
const quiet = (run, name) => name !== 'crypt' && GANGS[name].every((floor, l) => floor.every((_, g) => run.beaten.includes(`${doorOf(name).id}/${l}/${g}`)))
function pay(run, name) { run.coins += PAY[name]; say(run, 'clear', { name, pay: PAY[name] }) }
/** Lost: the town carries everybody out, patches them up and sends a bill. Bands that were beaten stay beaten. */
function carried(run) {
  const { door, level } = run.at, region = regionOf(run), hard = MODES[run.mode].forever, bill = Math.min(BILL, run.coins)
  // Losing in one place again and again makes it a little kinder, so nobody is stuck.
  run.tries = { at: hereOf(run), times: run.tries.at === hereOf(run) ? run.tries.times + 1 : 1 }
  run.falls++
  run.coins -= bill
  const lost = hard ? run.heroes.slice(1).map(h => h.name) : []
  if (hard) run.heroes.length = 1
  for (const h of run.heroes) h.hp = maxHp(run, h)
  if (run.quest) run.quest.found = false
  // On Hard the captain wakes up alone, so it is at the inn, where the next squad can be found.
  if (hard) run.away = false
  const spot = hard ? doorOf('inn').spot : door === null ? run.away ? region.start : doorOf('inn').spot : level ? places.entryOf(region, door, level) : places.doorOf(region, door).spot
  arrive(run, spot)
  say(run, 'carried', { bill, lost })
}

// ---- Quests ----
function questWon(run, fight) {
  const job = jobOf(run), region = regionOf(run), heart = heartOf(job, region)
  if (job.job === 'hold' && fight.hold || job.job === 'fetch' && fight.fetch) return finish(run)
  if (job.job !== 'clear' || run.quest.done) return
  const spots = [...Array.from({ length: heart.level + 1 }, (_, level) => ({ door: heart.door, level })), ...run.away ? [{ door: null, level: 0 }] : []]
  if (spots.every(at => bandsOf(job, region, at).every((_, g) => run.beaten.includes(`${hereOf({ ...run, at })}/${g}`)))) finish(run)
}
function finish(run) {
  const job = jobOf(run)
  run.quest.done = true
  run.quests++
  run.coins += job.pay
  say(run, 'quest', { goal: job.goal, pay: job.pay })
}
/** Forgets a finished quest, and everything that was noted about its place. */
function drop(run) {
  const mine = id => id.startsWith('quest/') || id.startsWith('away:')
  run.beaten = run.beaten.filter(id => !mine(id)); run.opened = run.opened.filter(id => !mine(id))
  run.quest = null; run.away = false
}
/** Straight back to the guild hall: after a finished quest, or from the crypt once the captain is down. */
export const canGoHome = run => !run.fight && (!!run.quest?.done || run.step === 5 && nameAt(run) === 'crypt')
function goHome(run) {
  if (run.quest?.done) drop(run)
  arrive(run, places.enterPlace(home, doorOf('guild').id))
  say(run, 'enter', { name: 'guild' })
}
function take(run, index) {
  const job = posters(run)[index]
  if (!job || run.fight || nameAt(run) !== 'guild' || run.step < 2) return
  drop(run)
  run.quest = { seed: job.seed, sort: job.sort, danger: job.danger, done: false, found: false }
  say(run, 'taken', { goal: job.goal })
}

// ---- People ----
// Customers and people on the street follow rounds of the map library. Where they are depends only on the time, so the
// save holds nothing about them.
function customers(run, shop, keeper) {
  const map = mapOf(run), lines = CUSTOMERS[shop], plan = once(`round/${regionOf(run).town.seed}/${run.at.door}`, () => places.shopRounds(map, keeper))
  return places.shoppersAt(plan, run.t / 60 + run.seed % 40).map(({ id, visit, x, y, yaw, paying, leaving }) => {
    const line = lines[(visit + visit % 2) % lines.length]
    return { id, n: visit + run.at.door.charCodeAt(1), name: 'A customer', x, y, yaw, reach: 1.6, says: [CHAT[visit % CHAT.length]], pays: paying ? line : null, holds: leaving ? line[2] : null }
  })
}
/** People out for a walk between their doors, once the lamps stay lit. */
function strollers(run) {
  const region = regionOf(run), plan = once(`walk/${region.town.seed}`, () => places.streetRounds(region, 6, d => d.id === 'quest'))
  return places.walkersAt(plan, run.t / 60 + run.seed % 50).map((at, i) => ({ ...at, n: i, name: 'Townsfolk', reach: 1.7, says: [STROLL[i]] }))
}
/** Everyone who can be talked to on this map: id, place and what they say, and which outfit they have or, without a name, a number to pick one by. */
export function people(run) {
  if (run.fight || run.at.door === 'quest') return []
  const name = nameAt(run), region = regionOf(run)
  if (run.at.door === null) return run.away || run.step < 5 ? [] : strollers(run)
  const door = places.doorOf(region, run.at.door), things = places.thingsIn(region, run.at), keeper = things.find(t => t.kind === 'keeper'), guest = things.filter(t => t.kind === 'customer')
  const one = (id, t, more) => t ? [{ id, x: t.x, y: t.y, seat: t.seat, ...more }] : []
  if (name === 'guild') return one('odo', keeper, { look: 'medieval-reeve', name: 'Odo, lantern keeper', says: ODO[run.step] })
  if (SHOPS[name] && !run.at.level) return [...one('keeper', keeper, { look: { inn: 'medieval-barmaid', smithy: 'medieval-blacksmith', market: 'medieval-merchant' }[name], name: { inn: 'The innkeeper', smithy: 'The smith', market: 'The grocer' }[name], says: [KEEPERS[name]], shop: name }),
    ...name === 'inn' ? guest.filter((_, i) => i % 4 === 1).slice(0, 3).flatMap((t, i) => one('guest' + i, t, { n: i + 2, name: 'A guest', reach: 2, says: [GUESTS[i]] })) : customers(run, name, keeper)]
  if (name === 'sexton') return one('sexton', guest[0], { look: 'castle-gaoler', name: 'Wilf, the sexton', reach: 2.4, says: run.step === 3 ? SEXTON.key : run.step < 3 ? SEXTON.early : SEXTON.after })
  if (door.place?.kind !== 'home' || name || run.at.level) return []
  const n = Number(door.id.slice(1)) || 0, says = run.step >= 5 || run.away ? FOLKS.calm : FOLKS.scared
  return one('home', guest[0], { n, name: 'Townsfolk', reach: 2.4, says: [says[n % says.length]] })
}

/** A square of the guild hall with a wall behind it, where the board hangs. */
export const BOARD = (() => {
  const map = places.placeAt(home, doorOf('guild').id), door = { x: map.start.x + 0.5, y: map.start.y + 0.5 }
  return places.nearestTo(places.wallSquares(map, door).filter(c => Math.hypot(c.x - door.x, c.y - door.y) > 3), door)
})()
/** Doors, stairs, chests and what the quest is about on this map. */
export function thingsHere(run) {
  const region = regionOf(run), all = places.thingsIn(region, run.at).filter(t => ['door', 'hatch', 'out', 'stairs', 'chest'].includes(t.kind)), job = jobOf(run)
  if (nameAt(run) === 'guild') all.push({ id: 'board', kind: 'board', ...BOARD })
  if (run.away && run.at.door === null) all.push({ id: 'ride', kind: 'ride', x: region.start.x, y: region.start.y })
  else if (!run.away && run.at.door === null && SORTS[run.quest?.sort]?.town) all.push({ id: 'ride', kind: 'ride', x: road.x, y: road.y })
  if (job && job.job !== 'clear' && onQuest(run) && !run.quest.done && !run.quest.found) {
    const heart = heartOf(job, region)
    if (run.at.door === heart.door && run.at.level === heart.level) all.push({ id: 'heart', kind: { rescue: 'captive', fetch: 'relic', hold: 'lamp' }[job.job], x: heart.x, y: heart.y })
  }
  return all
}
/** Everything the squad could do on this map: what, where, how near they have to be, and the words for it. */
export function actions(run) {
  if (run.fight || run.over) return []
  const region = regionOf(run), job = jobOf(run), list = [], heart = job && onQuest(run) ? heartOf(job, region) : null
  for (const t of thingsHere(run)) {
    const add = (kind, text, reach = 1.3, more = {}) => list.push({ kind, id: t.id, x: t.x, y: t.y, text, reach, ...more })
    if (t.kind === 'door' || t.kind === 'hatch') {
      const door = places.doorOf(region, t.id), { id } = door, is = name => !run.away && id === doorOf(name).id
      const shut = !door.place ? 'Locked' : is('crypt') && run.step < 4 ? 'The crypt is locked. The sexton has the key' : (is('hideout') || is('watch')) && run.step < 2 ? 'The Red Hoods are in there. Bring help first' : ''
      add('enter', shut || (id === 'quest' ? 'Set out for ' : t.kind === 'hatch' ? 'Go down: ' : 'Go in: ') + doorName(run, id), 1.3, { shut: !!shut })
    }
    if (t.kind === 'out') add('leave', run.at.door === 'quest' ? 'Leave for now' : 'Go outside', 1.2, { to: 'out' })
    if (t.kind === 'stairs') add('leave', t.to > run.at.level === !!mapOf(run).underground ? 'Take the stairs down' : 'Take the stairs up', 1.3, { to: t.to })
    if (t.kind === 'board') add('board', run.step < 2 ? 'The guild board. Hire some help first' : 'Read the guild board', 1.8, { shut: run.step < 2 })
    if (t.kind === 'ride') add('ride', run.away ? 'Take the road home' : 'Set out for ' + job.name, 1.7)
    if (t.kind === 'captive') add('free', 'Free them', 1.8)
    if (t.kind === 'relic') add('lift', `Take the ${job.what}`, 1.8)
    if (t.kind === 'lamp') add('light', `Light it, and hold for ${HOLD} turns`, 1.8)
    // Chests belong to the bandits and the bones. The ones in people's homes stay shut.
    const chestKey = run.away && !t.id.startsWith('away:') ? 'away:' + t.id : t.id
    if (t.kind === 'chest' && !run.opened.includes(chestKey) && (heart?.door === run.at.door || !run.away && ['crypt', 'hideout', 'watch'].includes(nameAt(run)))) add('chest', 'Open the chest', 1.6, { id: chestKey })
  }
  for (const who of people(run)) list.push({ kind: 'talk', id: who.id, x: who.x, y: who.y, text: (who.shop ? 'Shop: ' : 'Talk: ') + who.name, reach: who.reach ?? 2.8 })
  return list
}
/** What is close enough to do right now, nearest first, or null. */
export function offer(run) {
  const far = o => Math.hypot(o.x - run.lead.x, o.y - run.lead.y) / o.reach
  // The keeper comes first, or a customer at the counter would take the button.
  return actions(run).filter(o => far(o) <= 1).sort((a, b) => (b.id === 'keeper') - (a.id === 'keeper') || far(a) - far(b))[0] ?? null
}
function perform(run, o) {
  if (o.shut) return void say(run, 'shut', { text: o.text })
  const region = regionOf(run), job = jobOf(run)
  if (o.kind === 'enter') { arrive(run, places.enterPlace(region, o.id)); say(run, 'enter', { name: nameAt(run) }) }
  if (o.kind === 'leave') {
    arrive(run, places.takeExit(region, { ...run.at, x: 0, y: 0, turn: 0 }, o.to))
    say(run, 'enter', { name: nameAt(run) })
    if (run.fight && run.ambush && run.at.door === null) say(run, 'ambush')
  }
  if (o.kind === 'ride') {
    const out = !run.away
    run.away = out
    if (!out && run.quest.done) drop(run)
    arrive(run, out ? regionOf(run).start : road)
    say(run, 'enter', { name: null, ride: true })
  }
  if (o.kind === 'free') { run.quest.found = true; finish(run) }
  if (o.kind === 'lift' || o.kind === 'light') {
    const [first, ...waves] = gates(run, wavesOf(job))
    run.quest.found = true
    say(run, o.kind === 'lift' ? 'lifted' : 'lit', { what: job.what })
    battle(run, o.kind === 'lift' ? { fetch: true } : { hold: HOLD, waves })
    spawn(run, first)
  }
  if (o.kind === 'board') say(run, 'board')
  if (o.kind === 'chest') {
    run.opened.push(o.id)
    // What is inside depends on the chest, not on luck, so going back changes nothing.
    const n = Math.floor(places.dice([...o.id].reduce((a, c) => (a * 31 + c.charCodeAt(0)) >>> 0, 7)).next() * 4), kind = n === 0 && run.potion < 5 ? 'potion' : n === 1 && run.flask < 3 ? 'flask' : 'coins'
    if (kind === 'coins') run.coins += 12 + n * 3; else run[kind]++
    say(run, 'chest', { kind, coins: 12 + n * 3 })
  }
  if (o.kind === 'talk') {
    // The words go with the event, because what somebody says next depends on the step.
    const { name, says, shop = null } = people(run).find(w => w.id === o.id)
    say(run, 'talk', { id: o.id, name, says, shop })
    if (o.id === 'odo' && run.step === 0) { run.step = 1; run.coins += 25 }
    if (o.id === 'odo' && run.step === 5) run.over = 'won'
    if (o.id === 'sexton' && run.step === 3) run.step = 4
  }
}
/** Where each wave comes in: some way off, not all from one side. */
function gates(run, waves) {
  const map = mapOf(run), field = flood(map, [key(run)]), all = field.map((d, c) => d >= 7 && d <= 13 ? c : -1).filter(c => c >= 0), d = places.dice(run.quest.seed + 41), spots = []
  if (!all.length) all.push(field.reduce((a, d, c) => d !== Infinity && d > field[a] ? c : a, key(run)))
  for (const _ of waves) spots.push(Array.from({ length: 12 }, () => d.pick(all)).reduce((a, b) => { const r = c => Math.min(9, ...spots.map(s => gap(map, s, c))); return r(b) > r(a) ? b : a }))
  return waves.map((w, i) => ({ ...w, cell: spots[i] }))
}

// ---- Shops ----
/** What a thing costs now. The first two who are hired come for free, so a squad can always be put together. */
export const priceOf = (run, item, id) => item.hire ? run.heroes.length < FREE ? 0 : item.price : item.price + (item.dearer ? item.dearer * run[id] : 0)
/** Why a thing cannot be bought now, or ''. */
export function cannotBuy(run, shop, id) {
  const item = SHOPS[shop]?.stock[id]
  if (!item || !people(run).some(w => w.shop === shop)) return 'Not here'
  if (item.hire && run.heroes.length >= SQUAD) return 'Your squad is full'
  if (item.most && run[id] >= item.most) return item.dearer || id === 'boots' ? 'All done' : 'You carry enough'
  if (id === 'bed') return run.heroes.every(h => h.hp >= maxHp(run, h)) ? 'Everyone feels fine' : ''
  return run.coins < priceOf(run, item, id) ? 'Not enough coins' : ''
}
function buy(run, shop, id) {
  if (cannotBuy(run, shop, id)) return
  const item = SHOPS[shop].stock[id]
  run.coins = Math.max(0, run.coins - priceOf(run, item, id))
  if (item.hire) {
    const h = { id: 'h' + run.nextId++, kind: id, name: NAMES[id].find(n => run.heroes.every(o => o.name !== n)) ?? NAMES[id][0], hp: 0, back: run.heroes.at(-1).back, kills: 0, xp: Math.min(...run.heroes.map(h => h.xp)), talents: [] }
    h.hp = maxHp(run, h)
    run.heroes.push(h)
    if (run.step === 1 && run.heroes.length >= FREE) run.step = 2
  } else if (id === 'bed') for (const h of run.heroes) h.hp = maxHp(run, h)
  else { run[id]++; if (id === 'mail') for (const h of run.heroes) h.hp += 2 }
  say(run, 'bought', { id })
}

// ---- What the player can choose ----
const chosen = (run, id) => { const u = run.fight && !run.fight.result && unit(run, id); return u?.side === 'hero' && u.hp > 0 ? u : null }
/** Commands and what they do. Each checks first, so a wrong one changes nothing. */
const act = {
  walk(run, a) {
    if (run.fight || !Number.isFinite(a.x) || !Number.isFinite(a.y)) return
    const o = a.id ? actions(run).find(o => o.id === a.id) : null
    if (a.id && !o) return
    if (o && Math.hypot(o.x - run.lead.x, o.y - run.lead.y) <= o.reach) { run.way = []; run.then = null; return perform(run, o) }
    if (walkTo(run, o ?? { x: a.x, y: a.y })) run.then = o ? { id: o.id, tries: 3 } : null
  },
  use(run) { const o = offer(run); if (o) { run.way = []; run.then = null; perform(run, o) } },
  move(run, a) {
    const u = chosen(run, a.id), r = u && u.ap > 0 && u.cell !== a.to && reach(run, u)
    if (!r || !r.stops.includes(a.to)) return
    const step = { id: u.id, from: u.cell }, before = run.fight.undo
    u.ap--
    run.fight.undo = walk(run, u, pathTo(r, a.to)) ? [...before, step] : []
    look(run, [u.cell]); settle(run)
  },
  // Only a walk that nobody saw can be taken back.
  undo(run) {
    const step = !run.fight?.result && run.fight?.undo.pop(), u = step && unit(run, step.id)
    if (!u) return
    say(run, 'move', { id: u.id, path: [u.cell, step.from], undone: true })
    u.cell = step.from; u.ap++
  },
  act(run, a) {
    const u = chosen(run, a.id), skill = Object.hasOwn(SKILLS, a.skill) ? a.skill : null
    if (!u || !skill || !(SKILLS[skill].uses || skillsOf(u).includes(skill)) || ready(run, u, skill) || !targets(run, u, skill).includes(a.to)) return
    useSkill(run, u, skill, a.to); settle(run)
  },
  end(run) { if (run.fight && !run.fight.result) { endTurn(run); lightUp(run) } },
  flee(run) { if (run.fight && !run.fight.result) { run.fight.result = 'lost'; say(run, 'end', { result: 'lost' }) } },
  next(run) { if (run.fight?.result) after(run) },
  buy(run, a) { if (!run.fight) buy(run, a.shop, a.id) },
  take(run, a) { take(run, a.index) },
  home(run) { if (canGoHome(run)) goHome(run) },
  drink(run, a) {
    const h = !run.fight && run.potion > 0 && run.heroes.find(h => h.id === a.id && h.hp < maxHp(run, h))
    if (!h) return
    run.potion--; h.hp = Math.min(maxHp(run, h), h.hp + SKILLS.potion.heal)
    say(run, 'drink', { id: h.id })
  },
  // One point for each level, for one hero. The skill tree of the SDK says no to anything else.
  learn(run, a) {
    const h = !run.fight && run.heroes.find(h => h.id === a.id), next = h && tree.learn(learner(h), a.talent)
    if (!next) return
    h.talents = next.taken; h.hp += TALENTS[a.talent].hp ?? 0
    say(run, 'learned', { id: h.id, talent: a.talent })
  },
  part(run, a) { if (!run.fight && nameAt(run) === 'inn') run.heroes = run.heroes.filter((h, i) => !i || h.id !== a.id) },
}

/** What to do next: the words, and where on this map to go for it (no x when it is not a place). */
export function goal(run) {
  const things = thingsHere(run), job = jobOf(run), way = t => t ? { x: t.x, y: t.y } : {}, out = things.find(t => t.kind === 'out') ?? things.find(t => t.kind === 'stairs' && t.to < run.at.level)
  if (run.step && run.step !== 5 && run.heroes.length < FREE && !canGoHome(run)) {
    const text = 'Hire help at the inn'
    if (nameAt(run) === 'inn' && !run.at.level) return { text, ...way(people(run)[0]) }
    return { text, ...way(run.at.door !== null ? out : run.away ? things.find(t => t.kind === 'ride') : doorOf('inn').spot) }
  }
  if (job && onQuest(run)) {
    if (run.quest.done) return { text: 'Quest done. Go back to the guild' }
    const region = regionOf(run)
    return { text: job.goal, ...places.nextStep(region, run.at, heartOf(job, region)) }
  }
  if (job) return { text: job.goal, ...way(run.at.door === null ? road : out) }
  const { goal: text, at: door } = STEPS[run.step]
  if (run.at.door === null) return { text, ...way(doorOf(door).spot) }
  if (nameAt(run) !== door) return { text, ...way(out) }
  if (door === 'guild') return { text, ...way(run.step === 6 ? BOARD : people(run)[0]) }
  if (door === 'hideout' && run.ambush) return { text: 'The house is quiet. Go outside', ...way(out) }
  const deeper = things.find(t => t.kind === 'stairs' && t.to > run.at.level)
  return { text, ...way(['hideout', 'crypt'].includes(door) ? run.foes[0] && !(door === 'crypt' && deeper) ? middle(mapOf(run), run.foes[0].cell) : deeper : people(run)[0]) }
}
/** Work that waits for the player and is not part of the story. */
export const extras = run => run.step >= 2 && !quiet(run, 'watch') ? ['watch'] : []
export const clock = ticks => Math.floor(ticks / 3600) + ':' + String(Math.floor(ticks / 60) % 60).padStart(2, '0')
/** One to three stars: the story, the watch house, and no more than two lost fights. */
export const stars = run => 1 + (extras(run).length ? 0 : 1) + (run.falls <= 2 ? 1 : 0)

// ---- The save ----
const whole = (n, max = 1e9) => Number.isSafeInteger(n) && n >= 0 && n <= max
const learned = h => { try { return whole(h.xp, LEVELS.at(-1)) && Array.isArray(h.talents) && tree.points(learner(h)) >= 0 } catch { return false } }
const check = (ok, what) => { if (!ok) throw Error('Broken save: ' + what) }
export function newRun(mode, seed, free = false) {
  const run = { mode, seed, rng: seed, t: 0, at: null, lead: null, trail: [], way: [], then: null, heroes: [{ id: 'h1', kind: 'knight', name: NAMES.knight[0], hp: CLASSES.knight.hp, back: 0, kills: 0, xp: 0, talents: [] }], nextId: 2, foes: [], fight: null, seen: '', step: 0, ambush: false,
    ...START, arms: 0, mail: 0, boots: 0, beaten: [], opened: [], falls: 0, won: 0, stopped: 0, moves: 0, quests: 0, tries: { at: '', times: 0 }, quest: null, away: false, over: null, events: [] }
  // At the edge of the square, so the first picture shows a town and not the field behind the gate.
  const way = places.walkWay(home.map, home.start, doorOf('guild').spot)
  arrive(run, { ...home.start, ...way[39] })
  // Straight to the guild board: the town is safe, and the captain has company and a little money.
  if (free) {
    Object.assign(run, { step: 6, coins: 35, potion: 2, beaten: Object.entries(GANGS).flatMap(([name, floors]) => floors.flatMap((f, l) => f.map((_, g) => `${name === 'street' ? 'street' : doorOf(name).id}/${l}/${g}`))) })
    for (const kind of ['archer', 'healer']) { const h = { id: 'h' + run.nextId++, kind, name: NAMES[kind][0], hp: CLASSES[kind].hp, back: 0, kills: 0, xp: 0, talents: [] }; run.heroes.push(h) }
    for (const h of run.heroes) h.xp = LEVELS[1]
    arrive(run, places.enterPlace(home, doorOf('guild').id))
    run.events = []
  }
  return run
}

function checkRun(r) {
  const flag = b => typeof b === 'boolean', num = Number.isFinite, point = p => p && num(p.x) && num(p.y), text = (v, most = 60) => typeof v === 'string' && v.length <= most
  check(r && Object.hasOwn(MODES, r.mode) && whole(r.seed, 2 ** 32) && whole(r.rng, 2 ** 32) && ['t', 'falls', 'won', 'stopped', 'moves', 'quests', 'nextId', 'coins'].every(k => whole(r[k])) && whole(r.step, STEPS.length - 1), 'run')
  check(whole(r.potion, 5) && whole(r.flask, 3) && whole(r.arms, 2) && whole(r.mail, 2) && whole(r.boots, 1) && flag(r.ambush) && flag(r.away) && [null, 'won'].includes(r.over) && Array.isArray(r.events), 'run')
  check(r.tries && text(r.tries.at) && whole(r.tries.times), 'tries')
  check([r.beaten, r.opened].every(l => Array.isArray(l) && l.length < 500 && l.every(id => text(id))), 'lists')
  if (r.quest !== null) check(jobs.valid(r.quest) && flag(r.quest.done) && flag(r.quest.found), 'quest')
  check(!r.away || SORTS[r.quest?.sort]?.town, 'away')
  const region = regionOf(r)
  check(r.at && whole(r.at.level, 9) && (r.at.door === null ? r.at.level === 0 : text(r.at.door) && places.doorOf(region, r.at.door)?.place && r.at.level < places.placeAt(region, r.at.door).levels), 'place')
  const map = mapOf(r), square = c => whole(c, map.width * map.height - 1) && open(map, c)
  check(point(r.lead) && num(r.lead.yaw) && places.walkable(map, r.lead.x, r.lead.y) && Array.isArray(r.trail) && r.trail.length && r.trail.length < 2000 && r.trail.every(point) && Array.isArray(r.way) && r.way.length < 5000 && r.way.every(point) && (r.then === null || text(r.then?.id) && num(r.then.tries)), 'walk')
  check(typeof r.seen === 'string' && r.seen.length === (r.at.door === null ? 0 : map.width * map.height) && !/[^01]/.test(r.seen), 'map')
  check(Array.isArray(r.heroes) && r.heroes.length > 0 && r.heroes.length <= SQUAD && r.heroes[0].id === 'h1' && new Set(r.heroes.map(h => h?.id)).size === r.heroes.length && r.heroes.every(h => text(h?.id) && Object.hasOwn(CLASSES, h.kind) && text(h.name) && learned(h) && whole(h.hp, maxHp(r, h)) && h.hp > 0 && num(h.back) && h.back >= 0 && whole(h.kills)), 'heroes')
  check(Array.isArray(r.foes) && r.foes.length < 100 && r.foes.every(f => text(f?.id) && text(f.group) && Object.hasOwn(FOES, f.kind) && square(f.cell)), 'foes')
  if (r.fight === null) return
  const f = r.fight
  check(f && whole(f.round, 999) && f.round > 0 && whole(f.hold, 99) && flag(f.fetch) && [null, 'won', 'lost'].includes(f.result) && whole(f.nextId, 1e4) && Array.isArray(f.units) && f.units.length < 100, 'fight')
  check(f.units.every(u => u && text(u.id) && (u.side === 'hero' ? r.heroes.some(h => h.id === u.id && h.kind === u.kind && Array.isArray(u.talents) && String(u.talents) === String(h.talents)) && flag(u.again) && whole(u.ap, 9) && flag(u.hit) && whole(u.kills) && u.cd && Object.entries(u.cd).every(([k, n]) => Object.hasOwn(SKILLS, k) && whole(n, 9) && n > 0) : u.side === 'foe' && Object.hasOwn(FOES, u.kind) && whole(u.beat) && whole(u.called, 9) &&
    (u.lane === null || [u.lane?.cells, u.lane?.line].every(l => Array.isArray(l) && l.every(square)))) && square(u.cell) && whole(u.max, 999) && whole(u.hp, u.max) && whole(u.move, 20) && whole(u.reach, 20) && whole(u.damage, 99) && num(u.aim) && whole(u.guard, 2) && [u.light, u.block, u.wall, u.pin, u.dazed, u.fresh].every(flag)), 'units')
  const cells = f.units.filter(u => u.hp > 0).map(u => u.cell)
  check(new Set(cells).size === cells.length && new Set(f.units.map(u => u.id)).size === f.units.length && r.heroes.every(h => f.units.some(u => u.id === h.id)), 'units')
  check(Array.isArray(f.waves) && f.waves.every(w => whole(w?.round, 99) && square(w.cell) && Array.isArray(w.kinds) && w.kinds.every(k => Object.hasOwn(FOES, k))) && Array.isArray(f.undo) && f.undo.every(u => text(u?.id) && square(u.from)), 'waves')
}
export const company = {
  // `best` holds the fastest finish for each way to play.
  init: seed => ({ seed: seed >>> 0, games: 0, best: {}, run: null }),
  step(s, commands) {
    // What happened in this step, for the screen. A step can hold a tick of walking and a choice.
    if (s.run) s.run.events = []
    for (const { type, args: a } of commands) {
      if (type === 'start' && a && Object.hasOwn(MODES, a.mode)) { s.games++; s.run = newRun(a.mode, (s.seed + s.games * 104729) >>> 0, a.free === true); continue }
      if (type === 'erase') { s = company.init(s.seed); continue }
      const { run } = s
      if (!run) continue
      if (type === 'stay' && run.over) { run.over = null; run.step = 6 }
      if (run.over) continue
      if (type === 'go') { run.t++; if (!run.fight) stroll(run, Number.isFinite(a?.[0]) ? a[0] / 100 : 0, Number.isFinite(a?.[1]) ? a[1] / 100 : 0) }
      else if (Object.hasOwn(act, type)) act[type](run, a ?? {})
      if (run.over) s.best[run.mode] = Math.min(s.best[run.mode] ?? Infinity, run.t)
    }
    return s
  },
  encode: s => s,
  project: s => s,
  // Never trust a save. A bad one throws here and is not offered to the player.
  decode(s) {
    check(s && whole(s.seed, 2 ** 32) && whole(s.games) && s.best && Object.entries(s.best).every(([mode, t]) => Object.hasOwn(MODES, mode) && whole(t)), 'progress')
    if (s.run) {
      // Saves from before there were levels: the heroes start to learn now, with what their fights so far were worth.
      for (const h of s.run.heroes ?? []) if (h && h.xp === undefined) { h.xp = Math.min(LEVELS.at(-1), 2 * (s.run.stopped || 0)); h.talents = [] }
      for (const u of s.run.fight?.units ?? []) if (u?.side === 'hero') { u.talents ??= []; u.again ??= false }
      try { resettle(s.run) } catch { /* Broken in another way, and the check says how. */ }
      checkRun(s.run)
    }
    return s
  },
}
