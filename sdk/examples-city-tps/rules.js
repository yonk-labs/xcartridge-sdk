// The game with no screen: one night in the city, a 60th of a second at a time. Nothing here reads a clock or
// Math.random, so the same inputs always give the same game.
// The city, its doors and its rooms come from the SDK's `places`. Walking, shooting and foes come from `fps`, which does not
// care where the camera is.
import { fps, places } from './sdk.js'
import { gangOf, jobs, SORTS } from './pager.js'
import { AIM_HELP, BILL, CHAT, CUSTOMERS, DANA, DROPS, EXTRAS, FOES, FOLKS, GANGS, GUNS, GUN_LIST, HELPERS, ITEMS, KEEPERS, LOCKER, MEDKIT, MODES, PAY, PLAYER, ROLL, SHOPS, STEPS, STROLL, TOWN, VEST, WORKERS } from './data.js'
export { AIM_HELP, BILL, EXTRAS, FOES, GUNS, GUN_LIST, ITEMS, MEDKIT, MODES, ROLL, SHOPS, STEPS }

export const home = places.makeRegion(TOWN)
/** The one door with this name in the city. */
export const doorNamed = name => home.doors.find(d => d.name === name)
const flat = (a, b) => Math.hypot(a.x - b.x, a.y - b.y), { nearestTo } = places
/** The van that takes Ray to a job, and where to stand to get in. */
export const VAN = nearestTo(home.vehicles.filter(v => v.name === 'van'), doorNamed('Video Rental').spot)
export const vanSpot = { door: null, level: 0, ...nearestTo(places.openSquares(home.map, home.start), VAN), turn: 2 }
/** The pay phone: on a wall near the video rental, clear of every door. */
export const PHONE = nearestTo(places.wallSquares(home.map, home.start).filter(c => home.doors.every(d => flat(d.spot, c) > 2.6)), doorNamed('Video Rental').spot)
/** The power switch: on the wall that is the longest walk from the ladder. */
export const SWITCH = (() => { const map = places.placeAt(home, doorNamed('Sewer').id); return places.wallSquares(map, map.start).at(-1) })()

/** Ray's locker, by a wall of the video rental: clear of the door, and too far from the counter to be mistaken for Dana. */
export const SAFE = (() => {
  const door = doorNamed('Video Rental').id, map = places.placeAt(home, door), start = { x: map.start.x + 0.5, y: map.start.y + 0.5 }, desk = places.thingsIn(home, { door, level: 0 }).find(t => t.kind === 'keeper')
  return nearestTo(places.wallSquares(map, start).filter(c => flat(c, desk) > 4.5 && flat(c, start) > 2), start)
})()

/** The job Ray has taken, with everything that follows from its three values. */
export const jobOf = run => run.job && jobs.job(run.job)
/** The region the player walks in: the city, the city with one more way in, or another district. */
export const regionOf = run => run.job && (run.away || !SORTS[run.job.sort].town) ? jobs.region(run.job, home, vanSpot) : home
export const nameAt = run => run.at.door === null ? 'street' : places.doorOf(regionOf(run), run.at.door).name
/** True where a job is being done, and not in the city around it. */
export const onJob = run => !!run.job && (run.away || run.at.door === jobOf(run).id)
/** The name of this map in the lists of what is done. The street is another one while an ambush is on. */
const here = run => `${run.away ? jobOf(run).id + ':' : ''}${run.at.door ?? 'street' + (run.away ? '' : run.ambush || '')}/${run.at.level}`
export const ringing = run => jobs.board(run.seed, run.jobs)
export const KNOCKED = 150
// Down, right, up, left, as the library numbers them.

// ---- Worlds: one map with everybody's numbers. Built when first needed and kept. ----
const worlds = new Map()
export function worldOf(run) {
  // Falling again and again in one place makes it a little kinder, so nobody is stuck. Hard waits longer with that.
  const mercy = Math.min(5, Math.max(0, run.tries - (run.mode === 'hard' ? 3 : 1)))
  // Each step of danger on a job makes the foes a little tougher.
  const risk = onJob(run) ? run.job.danger - 1 : 0, hurt = MODES[run.mode].hurt * (1 - mercy * 0.14) * (1 + risk * 0.12), tough = MODES[run.mode].tough * (1 + risk * 0.1)
  const { quick, rest, ...roll } = ROLL, key = [run.mode, run.vest, run.quick, run.shoes, run.work, mercy, risk, here(run)].join()
  if (worlds.has(key)) return worlds.get(key)
  const region = regionOf(run), map = places.mapAt(region, run.at), stand = run.at.door === null ? region.start : { x: map.start.x + 0.5, y: map.start.y + 0.5 }
  const harder = kind => ({ ...kind, ...kind.damage && { damage: Math.round(kind.damage * hurt) }, ...kind.hp && { hp: Math.round(kind.hp * tough) } })
  const world = fps.makeWorld({
    map: places.shooterMap(map, [{ kind: 'start', x: stand.x, y: stand.y }]), items: ITEMS, player: { ...PLAYER, hp: PLAYER.hp + (run.vest ? VEST : 0), dodge: { ...roll, rest: run.shoes ? quick : rest } },
    guns: Object.fromEntries(Object.entries(GUNS).map(([id, g]) => [id, { ...g, damage: Math.round(g.damage * (1 + run.work * 0.08)), ...g.reload && run.quick && { reload: Math.round(g.reload / 2) } }])),
    foes: Object.fromEntries(Object.entries(FOES).map(([id, kind]) => [id, { ...harder(kind), ...kind.phases && { phases: kind.phases.map(harder) } }])),
    turns: 14,
  })
  worlds.set(key, world)
  return world
}

// ---- Who stands where ----
// Working out who stands where takes a few milliseconds, so the answer is kept.
const spreads = new Map()
function spread(run, from, count, least) {
  const key = [run.job?.seed, here(run), count, least, Math.floor(from.x), Math.floor(from.y)].join()
  if (!spreads.has(key)) spreads.set(key, places.spread(places.mapAt(regionOf(run), run.at), from, count, least))
  return spreads.get(key)
}
/** From which step to which step somebody waits in a place of the story. */
const OPEN = { 'City Hall': [1, 1], Sewer: [2, 2], 'Sealed Laboratory': [3, 3], Arcade: [1, 9], Police: [1, 9] }
/** The foes of the map the player is on, or none when the story has not brought them there. */
export function gang(run) {
  const name = nameAt(run)
  if (run.cleared.includes(here(run))) return []
  if (onJob(run)) return run.job.done ? [] : gangOf(jobOf(run), regionOf(run), run.at)
  if (name === 'street') return run.ambush ? GANGS['street' + run.ambush][0] : []
  return OPEN[name] && run.step >= OPEN[name][0] && run.step <= OPEN[name][1] ? GANGS[name][run.at.level] ?? [] : []
}
export const trouble = run => run.fps.foes.some(f => f.mode !== 'broken')

/** Puts the player on `spot`, with everyone who belongs there. */
function arrive(run, spot) {
  const old = run.fps?.player, was = run.at && here(run)
  run.at = { door: spot.door, level: spot.level }
  run.bodies = []
  if (was !== here(run)) run.tries = 0
  const world = worldOf(run), carry = old ? { hp: old.hp, guns: old.guns, gun: old.gun, ammo: old.ammo, clip: old.clip, aid: old.aid } : {}
  const s = run.fps = fps.createState(world, run.seed + run.moves++ * 7919, { ...carry, yaw: places.TURN_YAW[spot.turn] })
  Object.assign(s.player, { x: spot.x, y: spot.y })
  const list = [...gang(run)], least = run.at.door !== null ? 4.5 : run.away ? 14 : 9
  // On the street they come from around the corner. Inside they are where the room puts them.
  const at = spread(run, spot.door === null ? run.away ? regionOf(run).start : spot : placeStart(run), list.length, least)
  // A tiny room may not have a square for everybody. The one who matters is last in the list, and always gets the farthest.
  list.splice(0, list.length - at.length)
  at.forEach((c, i) => {
    if (!run.beaten.includes(`${here(run)}/${i}`)) fps.addFoe(world, s, list[i], c.x, c.y, spot.door === null && !run.away).id = i + 1
  })
  // Those who come later have numbers of their own.
  s.nextId = 100
}
const placeStart = run => { const m = places.mapAt(regionOf(run), run.at); return { x: m.start.x + 0.5, y: m.start.y + 0.5 } }
/** Where this place begins: the street, the door, or the stairs somebody came down. */
function wayIn(run) {
  const { door, level } = run.at, region = regionOf(run), up = level && places.placeAt(region, door, level).exits.find(e => e.to === level - 1)
  return door === null ? run.away ? region.start : doorNamed('Video Rental').spot : up ? { door, level, x: up.stand.x + 0.5, y: up.stand.y + 0.5, turn: 0 } : places.enterPlace(region, door)
}
/** A newer version may have moved a wall onto somebody in an old save. Then this place starts again from its way in, and the pack stays. */
const resettle = run => { if (fps.mapMoved(worldOf(run), run.fps)) arrive(run, wayIn(run)) }
/** Wakes up where this place begins, patched up, for a small price. Those who were beaten stay beaten, so every
 *  fight can be won in the end. On Hard they get back up, until the fifth fall in one place. */
function wake(run) {
  const p = run.fps.player
  if (run.mode === 'hard' && run.tries < 4) run.beaten = run.beaten.filter(id => !id.startsWith(here(run) + '/'))
  p.ammo.cash = Math.max(0, p.ammo.cash - BILL)
  run.tries++
  p.hp = worldOf(run).player.hp
  arrive(run, wayIn(run))
  run.events.push({ type: 'again' })
}

// ---- People ----
// Customers and people on the street follow rounds of the map library. Where they are depends only on the time, so the
// save holds nothing about them. Planning takes a few milliseconds, so plans are kept.
const rounds = new Map()
const planned = (key, make) => { if (!rounds.has(key)) rounds.set(key, make()); return rounds.get(key) }
// `look` is an outfit of the people library, for those with a name. `n` is a place in the crowd: the picture has a list of neighbours.
/** Two customers per shop: in at the door, along the shelves, to the counter, and out with what they bought. */
function customers(run, shop, keeper) {
  const map = places.mapAt(regionOf(run), run.at), lines = CUSTOMERS[shop], plan = planned(`${regionOf(run).town.seed}/${run.at.door}`, () => places.shopRounds(map, keeper))
  return places.shoppersAt(plan, run.fps.t / 60 + run.seed % 40).map(({ id, visit, x, y, yaw, paying, leaving }) => {
    const line = lines[(visit + visit % 2) % lines.length]
    return { id, n: visit + run.at.door.charCodeAt(1), name: 'A customer', x, y, yaw, reach: 1.5, says: [CHAT[visit % CHAT.length]], pays: paying ? line : null, holds: leaving ? line[2] : null }
  })
}
/** People out for a walk between their doors, when nobody shoots there any more. */
function strollers(run) {
  const region = regionOf(run), plan = planned(`${region.town.seed}/walk`, () => places.streetRounds(region, 6, d => d.id === run.job?.id))
  return places.walkersAt(plan, run.fps.t / 60 + run.seed % 50).map((at, i) => ({ ...at, n: i, name: 'A neighbour', reach: 1.6, says: [STROLL[i]] }))
}
const STAFF = { Mall: ['The night manager', 'nineties-office-woman'], Arcade: ['Vic, who runs the arcade', 'nineties-hip-hop-fan'], 'Coffee Shop': ['The cook', 'fifties-soda-jerk'] }
function keeperOf(run) {
  const shop = nameAt(run), [name, look] = STAFF[shop], { x, y } = places.thingsIn(regionOf(run), run.at).find(t => t.kind === 'keeper')
  return { id: 'keeper', look, name, x, y, says: [KEEPERS[shop]], shop }
}
/** The keeper of a shop with a fight in it: down behind the counter until it is over. */
export const hiding = run => SHOPS[nameAt(run)] && trouble(run) && run.at.door !== jobOf(run)?.id ? [keeperOf(run)] : []
/** Everyone who can be talked to on this map: id, look, place and what they say. Customers and walkers also have a yaw. */
export function people(run) {
  const name = nameAt(run), region = regionOf(run), door = places.doorOf(region, run.at.door)
  if (name === 'street' && !run.away && run.step >= 4 && !trouble(run)) return strollers(run)
  if (!door || trouble(run) || run.at.door === jobOf(run)?.id) return []
  const things = places.thingsIn(region, run.at), keeper = things.find(t => t.kind === 'keeper')
  // Guests come back when the player does. Nobody appears out of nowhere where there was a fight a moment ago.
  const quiet = !run.fps.foes.length
  if (name === 'Video Rental') return [run.away ? { id: 'local', n: 3, name: 'The clerk', x: keeper.x, y: keeper.y, says: ['You came all this way for us? In that van?'] } : { id: 'dana', look: 'nineties-video-clerk', name: 'Dana', x: keeper.x, y: keeper.y, says: DANA[run.step] }, ...customers(run, name, keeper)]
  if (SHOPS[name]) {
    const guests = name === 'Coffee Shop' && quiet ? things.filter(t => t.kind === 'customer').filter((_, i) => i % 9 === 4).slice(0, 4).map((t, i) => ({ id: 'guest' + i, n: i, name: 'A guest', x: t.x, y: t.y, seat: t.seat, says: [(run.step > 3 ? FOLKS.calm : FOLKS.scared)[i]] })) : []
    return [keeperOf(run), ...guests, ...CUSTOMERS[name] && quiet ? customers(run, name, keeper) : []]
  }
  if (name === 'City Hall' && !run.away && run.step > 1) return !quiet ? [] : things.filter(t => t.kind === 'worker').filter((_, i) => i % 12 === 3).slice(0, 3).map((t, i) => ({ id: 'worker' + i, look: ['nineties-office-woman', 'nineties-mum', 'nineties-grunge-kid'][i], name: 'A clerk', x: t.x, y: t.y, seat: t.seat, says: [WORKERS[i]] }))
  if (door.place.kind !== 'home') return []
  const at = things.find(t => t.kind === 'customer'), n = Number(door.id.slice(1)), says = run.step > 3 && !run.away ? FOLKS.calm : FOLKS.scared.slice(0, run.away ? 1 : 9)
  return at ? [{ id: 'home', n, name: 'A neighbour', x: at.x, y: at.y, seat: at.seat, says: [says[n % says.length]] }] : []
}

/** Doors, stairs, chests and the like on this map. */
export function thingsHere(run) {
  const all = places.thingsIn(regionOf(run), run.at), job = jobOf(run), street = run.at.door === null
  if (street && !run.away) all.push({ id: 'phone', kind: 'phone', ...PHONE })
  if (nameAt(run) === 'Video Rental' && !run.away) all.push({ id: 'locker', kind: 'locker', ...SAFE })
  if (nameAt(run) === 'Sewer' && !run.away) all.push({ id: 'switch', kind: 'switch', ...SWITCH })
  if (street && run.away) all.push({ id: 'ride-home', kind: 'ride', x: regionOf(run).start.x, y: regionOf(run).start.y })
  else if (street && SORTS[run.job?.sort]?.town) all.push({ id: 'ride-out', kind: 'ride', x: vanSpot.x, y: vanSpot.y })
  if (job?.job === 'case' && !run.job.done && onJob(run)) {
    const heart = jobs.heart(job, regionOf(run))
    if (run.at.door === heart.door && run.at.level === heart.level) all.push({ id: 'case', kind: 'case', ...spread(run, placeStart(run), 1, 4.5)[0] })
  }
  return all
}
/** Why a door does not open yet, or ''. */
function shutWhy(run, door, busy) {
  if (!door.place) return 'Locked'
  if (run.away) return door.hatch ? 'Not tonight' : busy && jobs.heart(jobOf(run), regionOf(run)).door !== door.id ? 'Not now. They are right behind you' : ''
  if (run.step < 1 && OPEN[door.name]) return door.hatch ? 'Bolted shut' : 'Locked. See Dana first'
  if (door.name === 'Sewer' && run.step < 2) return 'Bolted shut. The guards did that'
  if (door.name === 'Sealed Laboratory' && run.step < 3) return 'No power. The door does not move'
  return busy ? 'Not now. They are right behind you' : ''
}
/** Places whose chests are there for the taking. The ones in people's homes stay shut. */
const LOOSE = ['Sealed Laboratory', 'Sewer', 'Police']
/** What the player could do right here, nearest first, or null. */
export function offer(run) {
  if (run.wait || run.over || run.fps.player.dash?.left) return null
  const p = run.fps.player, list = [], add = (o, reach, last = 0) => { const far = flat(o, p); if (far < reach) list.push({ ...o, far: far / reach + last }) }
  const region = regionOf(run), job = jobOf(run), done = run.job?.done, name = nameAt(run), busy = run.fps.foes.some(f => f.mode !== 'broken' && f.mode !== 'asleep')
  for (const t of thingsHere(run)) {
    if (t.kind === 'door' || t.kind === 'hatch') {
      const door = places.doorOf(region, t.id), shut = shutWhy(run, door, busy)
      const behind = t.id !== job?.id && places.doorBehind(door, p)
      add({ kind: 'enter', id: t.id, x: t.x, y: t.y, text: shut || (t.id === job?.id ? 'Drive to: ' : t.kind === 'hatch' ? 'Climb down: ' : 'Enter: ') + (door.name === 'House' ? 'a home' : door.name) + (behind ? ' (behind you)' : ''), shut: !!shut }, 1.25)
    }
    if (t.kind === 'out') add({ kind: 'leave', id: t.id, to: 'out', x: t.x, y: t.y, text: run.at.door === job?.id ? done ? 'Drive home' : 'Drive home for now' : 'Go outside' }, 1.1)
    if (t.kind === 'stairs') add({ kind: 'leave', id: t.id, to: t.to, x: t.x, y: t.y, text: name === 'City Hall' || job?.sort === 'office' && onJob(run) ? t.to > run.at.level ? 'Go upstairs' : 'Go downstairs' : t.to > run.at.level ? 'Go deeper' : 'Go back up' }, 1.25)
    if (t.kind === 'phone' && run.step > 0 && !busy) add({ kind: 'phone', id: t.id, x: t.x, y: t.y, text: 'Pick up the pay phone' }, 1.7)
    if (t.kind === 'locker') add({ kind: 'locker', id: t.id, x: t.x, y: t.y, text: 'Open your locker' }, 1.5)
    if (t.kind === 'switch' && run.step === 2) add({ kind: 'switch', id: t.id, x: t.x, y: t.y, text: busy ? 'Not now. They are right behind you' : 'Turn on the power', shut: busy }, 1.7)
    if (t.kind === 'ride') add({ kind: 'ride', id: t.id, x: t.x, y: t.y, text: run.away ? done ? 'Drive home' : 'Drive home for now' : 'Drive to: ' + job.name }, 1.6)
    if (t.kind === 'case') add({ kind: 'case', id: t.id, x: t.x, y: t.y, text: 'Take the sample case' }, 1.6)
    if (t.kind === 'chest' && !run.opened.includes(t.id) && (run.at.door === job?.id || !run.away && LOOSE.includes(name))) add({ kind: 'chest', id: t.id, x: t.x, y: t.y, text: name === 'Police' ? 'Open the evidence chest' : 'Open the chest' }, 1.5)
  }
  for (const b of run.bodies) add({ kind: 'search', id: 'body-' + b.id, x: b.x, y: b.y, text: 'Search the body' }, 1.5)
  for (const who of people(run)) add({ kind: 'talk', id: who.id, x: who.x, y: who.y, text: (who.shop ? 'Shop: ' : 'Talk: ') + who.name.split(',')[0] }, who.reach ?? 2.7, who.yaw === undefined ? 0 : 1)
  // A chest or a body beside the stairs comes first, or nobody could reach it from there. People who only pass by come last.
  const first = o => o.kind === 'chest' || o.kind === 'search' ? 1 : 0
  return list.sort((a, b) => first(b) - first(a) || a.far - b.far)[0] ?? null
}
/** What a body has on it. It depends on who it was and where, not on luck, so nobody gains by trying again. */
export function pockets(run, { id, kind }) {
  const p = run.fps.player, n = (run.seed + run.moves * 31 + id * 7) % 9, more = n > 2 ? null : n === 0 ? 'medkit' : p.guns.includes('smg') ? 'rounds' : p.guns.includes('pump') ? 'shells' : null
  return [DROPS[kind], ...more ? [more] : []]
}
function gain(run, kind) { const store = run.fps.player.ammo; for (const [k, v] of Object.entries(ITEMS[kind].ammo)) store[k] = Math.min(PLAYER.most[k], (store[k] ?? 0) + v) }
const pay = (run, name) => { run.fps.player.ammo.cash += PAY[name]; return PAY[name] }

function use(run) {
  const o = offer(run), store = run.fps.player.ammo
  if (!o) return
  if (o.shut) return void run.events.push({ type: 'shut', text: o.text })
  if (o.kind === 'enter') {
    arrive(run, places.enterPlace(regionOf(run), o.id))
    run.events.push({ type: 'enter', name: nameAt(run) })
  } else if (o.kind === 'leave') {
    const spot = places.takeExit(regionOf(run), { ...run.at, x: 0, y: 0, turn: 0 }, o.to), was = nameAt(run)
    // The guards want their card back. Later, something follows Ray up the ladder.
    const next = spot.door === null && !run.away ? was === 'City Hall' && run.step === 2 ? 2 : was === 'Sewer' && run.step === 3 ? 3 : 0 : 0
    const fresh = next && !run.cleared.includes(`street${next}/0`)
    if (fresh) run.ambush = next
    if (spot.door === null && run.job && run.at.door === jobOf(run).id) { run.at = { door: null, level: 0 }; drop(run) }
    arrive(run, spot)
    run.events.push({ type: 'enter', name: nameAt(run) })
    if (fresh) run.events.push({ type: 'ambush', step: next })
  } else if (o.kind === 'ride') {
    const out = !run.away
    run.at = { door: null, level: 0 }
    run.away = out
    if (!out) drop(run)
    arrive(run, out ? regionOf(run).start : vanSpot)
    run.events.push({ type: 'enter', name: out ? jobOf(run).name : 'street', ride: true })
  } else if (o.kind === 'case') finish(run)
  else if (o.kind === 'phone' || o.kind === 'locker') run.events.push({ type: o.kind })
  else if (o.kind === 'switch') { run.step = 3; run.events.push({ type: 'power', pay: pay(run, 'Sewer') }) }
  else if (o.kind === 'chest') {
    run.opened.push(o.id)
    const { guns } = run.fps.player
    if (nameAt(run) === 'Police' && !run.away && !guns.includes('smg')) {
      guns.push('smg'); run.fps.player.gun = 'smg'; store.round = Math.min(PLAYER.most.round, (store.round ?? 0) + 60)
      return void run.events.push({ type: 'chest', kind: 'smg' })
    }
    // What is inside depends on the chest, not on luck, so going back changes nothing.
    const n = [...o.id].reduce((a, c) => (a * 31 + c.charCodeAt(0)) >>> 0, 7), kinds = ['roll', 'medkit', 'wallet', ...guns.includes('pump') ? ['shells'] : [], ...guns.includes('smg') ? ['rounds'] : []]
    const kind = store.medkit ? kinds[n % kinds.length] : 'medkit'
    gain(run, kind)
    run.events.push({ type: 'chest', kind })
  } else if (o.kind === 'search') {
    const body = run.bodies.find(b => 'body-' + b.id === o.id), found = pockets(run, body)
    run.bodies = run.bodies.filter(b => b !== body)
    for (const kind of found) gain(run, kind)
    run.events.push({ type: 'search', found })
  } else if (o.kind === 'talk') {
    // The words go with the event, because what Dana says next depends on the step.
    const { name, says, shop = null } = people(run).find(w => w.id === o.id)
    run.events.push({ type: 'talk', id: o.id, name, says, shop })
    if (o.id === 'dana' && run.step === 0) { run.step = 1; store.cash += 30 }
    if (o.id === 'dana' && run.step === 4) run.over = 'won'
  }
}

/** Pays for the job. Ray still has to drive home, and may look around first. */
function finish(run) {
  const job = jobOf(run)
  run.job.done = true
  run.jobs++
  run.fps.player.ammo.cash += job.pay
  run.events.push({ type: 'job', name: job.goal, pay: job.pay })
}
/** Forgets a finished job, and everything that was noted about its place. */
function drop(run) {
  if (!run.job?.done) return
  const { id } = jobOf(run), other = key => !key.startsWith(id)
  for (const list of ['beaten', 'cleared', 'opened']) run[list] = run[list].filter(other)
  run.job = null; run.away = false
}
/** Says yes to a call. One job at a time; another one replaces it. */
function take(run, index) {
  const job = ringing(run)[index]
  if (!job || run.over || offer(run)?.kind !== 'phone') return
  if (run.job) { run.job.done = true; drop(run) }
  run.job = { seed: job.seed, sort: job.sort, danger: job.danger, done: false }
  run.events.push({ type: 'taken', name: job.goal })
}
/** What a thing costs now. */
export const priceOf = (run, item, id) => item.price + (item.dearer ? item.dearer * run[id] : 0)
/** Why a thing cannot be bought now, or ''. */
export function cannotBuy(run, shop, id) {
  const item = Object.hasOwn(SHOPS, shop) && Object.hasOwn(SHOPS[shop].stock, id) && SHOPS[shop].stock[id], p = run.fps.player
  if (!item || !people(run).some(w => w.shop === shop)) return 'Not here'
  if (item.once && (run[id] || p.guns.includes(item.gun))) return 'Yours'
  if (item.most && run[id] >= item.most) return 'Nothing left to improve'
  if (item.needs && !p.guns.includes(item.needs)) return item.needs === 'pump' ? 'Needs the shotgun' : 'Needs the gun'
  if (item.store && !item.once && (p.ammo[item.store] ?? 0) >= PLAYER.most[item.store]) return 'You carry enough'
  if (id === 'meal' && p.hp >= worldOf(run).player.hp) return 'You feel fine'
  return (p.ammo.cash ?? 0) < priceOf(run, item, id) ? 'Not enough money' : ''
}
function buy(run, shop, id) {
  if (cannotBuy(run, shop, id)) return
  const item = SHOPS[shop].stock[id], p = run.fps.player
  p.ammo.cash -= priceOf(run, item, id)
  if (item.store) p.ammo[item.store] = Math.min(PLAYER.most[item.store], (p.ammo[item.store] ?? 0) + item.gives)
  if (item.gun && !p.guns.includes(item.gun)) { p.guns.push(item.gun); if (item.once) p.gun = item.gun }
  if (['vest', 'quick', 'shoes'].includes(id)) run[id] = true
  if (id === 'vest') p.hp += VEST
  if (item.most) run[id]++
  if (id === 'meal') p.hp = worldOf(run).player.hp
  run.events.push({ type: 'bought', id })
}

/** How many of a store can go into the locker now, or `back` out of it. Only at the video rental. */
export const fits = (run, id, back) => nameAt(run) !== 'Video Rental' || run.away || !Object.hasOwn(LOCKER, id) ? 0
  : Math.max(0, back ? Math.min(run.locker[id] ?? 0, PLAYER.most[id] - (run.fps.player.ammo[id] ?? 0)) : Math.min(run.fps.player.ammo[id] ?? 0, LOCKER[id] - (run.locker[id] ?? 0)))
function stow(run, id, back) {
  const n = fits(run, id, back) * (back ? 1 : -1), store = run.fps.player.ammo
  if (!n) return
  store[id] = (store[id] ?? 0) + n; run.locker[id] = (run.locker[id] ?? 0) - n
}
function heal(run) {
  const p = run.fps.player, full = worldOf(run).player.hp
  if (!(p.ammo.medkit > 0) || p.hp >= full) return
  p.ammo.medkit--; p.hp = Math.min(full, p.hp + MEDKIT); run.events.push({ type: 'heal' })
}

/** One tick. `input` is what `fps.step` takes, with `use` and `heal` beside it. */
export function advance(run, input) {
  run.events = []
  if (run.over) return
  run.t++
  if (run.wait) {
    run.fps.events = []
    if (!--run.wait) wake(run)
    return
  }
  const world = worldOf(run), s = run.fps, p = s.player
  if (input.heal) heal(run)
  const fighting = trouble(run)
  fps.step(world, s, input)
  let died = false
  for (const e of [...s.events]) {
    if (e.type === 'die') { died = true; continue }
    if (e.type === 'phase' && e.kind === 'subject') for (const kind of HELPERS) { const at = fps.hiddenSpot(world, s, 4, 12); if (at) fps.addFoe(world, s, kind, at.x, at.y, true) }
    if (e.type === 'break') fell(run, s.foes.find(f => f.id === e.foe))
  }
  // Those who fell stay until somebody has searched them, so a long fight does not fill the save.
  if (s.foes.length > 14) s.foes = s.foes.filter(f => f.mode !== 'broken' || run.bodies.some(b => b.id === f.id))
  if (fighting && !trouble(run)) clear(run)
  if (died) { run.falls++; run.wait = KNOCKED; return }
  if (input.use) use(run)
}
/** What follows when a foe goes down. */
function fell(run, foe) {
  const s = run.fps, job = onJob(run)
  if (foe.id < 100) run.beaten.push(`${here(run)}/${foe.id - 1}`)
  run.stopped++
  run.bodies.push({ id: foe.id, kind: foe.kind, x: foe.x, y: foe.y })
  const boss = job ? jobOf(run).job === 'hunt' && !run.job.done && foe.kind === SORTS[run.job.sort].boss && run.at.level === jobs.heart(jobOf(run), regionOf(run)).level && run.at.door === jobs.heart(jobOf(run), regionOf(run)).door && foe.id === gang(run).length : foe.kind === 'captain' || foe.kind === 'subject'
  if (!boss) return
  // Without the one in charge the rest run for it.
  s.foes = s.foes.filter(f => f.mode === 'broken'); s.shots = []; s.marks = []
  if (job) finish(run)
  else if (foe.kind === 'captain') { run.step = 2; run.events.push({ type: 'card', pay: pay(run, 'City Hall') }) }
  else { run.step = 4; run.events.push({ type: 'subject' }) }
}
function clear(run) {
  const name = nameAt(run), id = here(run)
  run.cleared.push(id)
  if (onJob(run)) {
    const job = jobOf(run), { door, level } = jobs.heart(job, regionOf(run))
    if (job.job === 'clear' && !run.job.done && Array.from({ length: level + 1 }, (_, l) => `${door}/${l}`).every(id => run.cleared.includes(id))) finish(run)
    else if (!run.job.done) run.events.push({ type: 'floor', name })
  } else if (name === 'street' || EXTRAS[name]) {
    const what = name === 'street' ? 'street' + run.ambush : name
    if (name === 'street') run.ambush = 0
    run.events.push({ type: 'clear', name, pay: pay(run, what) })
  } else if (!run.events.some(e => e.type === 'card' || e.type === 'subject')) run.events.push({ type: 'floor', name })
}

/** What to do next: the words, and where on this map to go for it (null when it is not a place). */
export function goal(run) {
  const things = thingsHere(run), job = jobOf(run), region = regionOf(run), way = t => t ? { x: t.x, y: t.y } : null, find = kind => things.find(t => t.kind === kind), stairs = up => things.find(t => t.kind === 'stairs' && t.to > run.at.level === up), out = find('out') ?? stairs(false)
  if (onJob(run)) {
    if (run.job.done) return { text: 'Job done. Drive home', ...way(run.at.door === null ? find('ride') : out) }
    const heart = jobs.heart(job, region)
    const stay = run.at.door === heart.door && (run.at.level === heart.level || job.job === 'clear' && !run.cleared.includes(here(run)))
    return { text: job.goal, ...way(stay ? find('case') : places.nextStep(region, run.at, heart)) }
  }
  if (job) return { text: job.goal + '. Take the van', ...way(run.at.door === null ? vanSpot : out) }
  const { goal: text, at } = STEPS[run.step]
  if (run.at.door === null) return { text, ...way(at === 'phone' ? PHONE : doorNamed(at).spot) }
  if (nameAt(run) !== at) return { text, ...way(out) }
  if (at === 'Video Rental') return { text, ...way(people(run)[0]) }
  return { text, ...way(at === 'Sewer' ? SWITCH : run.at.level === 0 ? stairs(true) : null) }
}
/** Places that wait for the player and are not part of the story. */
export const extras = run => run.step < 1 ? [] : Object.keys(EXTRAS).filter(name => !run.cleared.includes(`${doorNamed(name).id}/0`))
export const clock = ticks => Math.floor(ticks / 3600) + ':' + String(Math.floor(ticks / 60) % 60).padStart(2, '0')
/** One to three stars: the story, then both extras, then no more than three falls. */
export const stars = run => 1 + (extras(run).length ? 0 : 1) + (run.falls <= 3 ? 1 : 0)

// ---- The save ----
const whole = (n, max = 1e9) => Number.isSafeInteger(n) && n >= 0 && n <= max
const check = (ok, what) => { if (!ok) throw Error('Broken save: ' + what) }
export function newRun(mode, seed, free = false) {
  const run = { mode, seed, t: 0, at: null, fps: null, step: 0, vest: false, quick: false, shoes: false, work: 0, locker: {}, bodies: [], ambush: 0, beaten: [], cleared: [], opened: [], falls: 0, stopped: 0, moves: 0, jobs: 0, tries: 0, job: null, away: false, wait: 0, over: null, events: [] }
  arrive(run, home.start)
  // Straight to the pay phone: the city is quiet, and Ray has a little to start with.
  if (free) {
    run.step = 5
    run.cleared = Object.entries(GANGS).flatMap(([name, floors]) => floors.map((_, l) => `${doorNamed(name)?.id ?? name}/${l}`))
    Object.assign(run.fps.player.ammo, { cash: 30, medkit: 1, shell: 12 })
    run.fps.player.guns = ['nailer', 'pump']
    arrive(run, { door: null, level: 0, x: PHONE.x, y: PHONE.y + 1, turn: 2 })
  }
  return run
}
/** Turns the whole numbers of a `go` command into an input. Whole numbers keep recordings small. */
export const readInput = ([x, y, turn, look, bits, gun, aid]) => ({ x: x / 100, y: y / 100, turn: turn / 1e4, look: look / 1e4, fire: !!(bits & 1), reload: !!(bits & 2), use: !!(bits & 4), heal: !!(bits & 8), run: !!(bits & 16), crouch: !!(bits & 32), dodge: !!(bits & 64), kick: !!(bits & 128), prone: !!(bits & 256), gun: GUN_LIST[gun], aid: AIM_HELP[aid]?.[1] ?? 0 })

function checkRun(r) {
  check(r && Object.hasOwn(MODES, r.mode) && whole(r.seed, 2 ** 32) && [r.t, r.falls, r.stopped, r.moves, r.jobs, r.tries].every(n => whole(n)) && whole(r.step, STEPS.length - 1) && whole(r.wait, KNOCKED) && whole(r.work, SHOPS.Arcade.stock.work.most), 'run')
  check(r.locker && Object.entries(r.locker).every(([id, n]) => Object.hasOwn(LOCKER, id) && whole(n, LOCKER[id])), 'locker')
  check([r.vest, r.quick, r.shoes, r.away].every(b => typeof b === 'boolean') && [0, 2, 3].includes(r.ambush) && [null, 'won'].includes(r.over) && Array.isArray(r.events), 'run')
  check(Array.isArray(r.bodies) && r.bodies.length < 60 && r.bodies.every(b => b && whole(b.id) && Object.hasOwn(DROPS, b.kind) && Number.isFinite(b.x) && Number.isFinite(b.y)), 'bodies')
  check([r.beaten, r.cleared, r.opened].every(l => Array.isArray(l) && l.length < 500 && l.every(id => typeof id === 'string' && id.length < 60)), 'lists')
  if (r.job !== null) check(jobs.valid(r.job) && typeof r.job.done === 'boolean', 'job')
  check(!r.away || SORTS[r.job?.sort]?.town, 'away')
  const region = regionOf(r)
  check(r.at && whole(r.at.level, 9) && (r.at.door === null ? r.at.level === 0 : places.doorOf(region, r.at.door)?.place && r.at.level < places.placeAt(region, r.at.door).levels), 'place')
  fps.checkState(worldOf(r), r.fps)
  check(r.fps.player.hp > 0 || r.wait || r.over, 'health')
}
export const night = {
  // `best` holds the fastest finish for each way to play.
  init: seed => ({ seed: seed >>> 0, games: 0, best: {}, run: null }),
  step(s, commands) {
    for (const { type, args } of commands) {
      if (type === 'start' && args && Object.hasOwn(MODES, args.mode)) { s.games++; s.run = newRun(args.mode, (s.seed + s.games * 104729) >>> 0, args.free === true) }
      // After the story the van keeps running.
      if (type === 'stay' && s.run?.over) { s.run.over = null; s.run.step = 5; s.run.events = [] }
      if (type === 'take' && s.run && !s.run.wait && args) { s.run.events = []; s.run.fps.events = []; take(s.run, args.index) }
      if (type === 'erase') s = night.init(s.seed)
      if (type === 'buy' && s.run && !s.run.over && !s.run.wait && args) { s.run.events = []; s.run.fps.events = []; buy(s.run, args.shop, args.id) }
      // The pack and the locker. The clock stands still while they are open.
      if (['hold', 'heal', 'stow'].includes(type) && s.run && !s.run.over && !s.run.wait && args) {
        const p = s.run.fps.player
        s.run.events = []; s.run.fps.events = []
        if (type === 'hold' && p.guns.includes(args.gun)) { p.gun = args.gun; p.reload = 0 }
        if (type === 'heal') heal(s.run)
        if (type === 'stow') stow(s.run, args.id, args.back === true)
      }
      if (type === 'go' && s.run && !s.run.over && Array.isArray(args) && args.length === 7 && args.every(Number.isSafeInteger)) {
        const { aid, ...input } = readInput(args)
        s.run.fps.player.aid = aid
        advance(s.run, input)
        if (s.run.over) s.best[s.run.mode] = Math.min(s.best[s.run.mode] ?? Infinity, s.run.t)
      }
    }
    return s
  },
  encode: s => s,
  project: s => s,
  decode(s) {
    check(s && whole(s.seed, 2 ** 32) && whole(s.games) && s.best && Object.entries(s.best).every(([mode, t]) => Object.hasOwn(MODES, mode) && whole(t)), 'progress')
    // Saves from before there was a locker, or a body to search. The roll was kept in another place then.
    if (s.run) { s.run.locker ??= {}; s.run.bodies ??= []; for (const old of ['roll', 'rest', 'rx', 'ry']) delete s.run[old] }
    if (s.run) try { resettle(s.run) } catch { /* Broken in another way, and the check says how. */ }
    if (s.run !== null) checkRun(s.run)
    return s
  },
}
