// The game with no screen: one walk through Dry Creek, a 60th of a second at a time. Nothing here reads a clock or
// Math.random, so the same inputs always give the same game.
// The town, its doors and its rooms come from the SDK's `places`. Walking, shooting and foes come from `fps`.
import { fps, places } from './sdk.js'
import { gangOf, jobs, SORTS } from './contracts.js'
import { AIM_HELP, BILL, CHAT, CUSTOMERS, DROPS, EXTRAS, FOES, FOLKS, GANGS, GUNS, GUN_LIST, ITEMS, LOCKER, JUNE, KEEPERS, MODES, PAY, PLAYER, SHOPS, STEPS, STROLL, TONIC, TOWN, VEST } from './data.js'
export { AIM_HELP, BILL, EXTRAS, FOES, GUNS, GUN_LIST, ITEMS, MODES, SHOPS, STEPS, TONIC }

export const home = places.makeRegion(TOWN)
/** The one door with this name in Dry Creek. */
export const doorNamed = name => home.doors.find(d => d.name === name)
/** The coach that takes the sheriff to a job, and where to stand to get in. */
export const COACH = places.nearestTo(home.vehicles.filter(v => v.name === 'stagecoach'), doorNamed('Sheriff').spot)
export const coachSpot = { door: null, level: 0, turn: 2, ...places.nearestTo(places.openSquares(home.map, home.start), COACH) }
/** The job the sheriff has taken, with everything that follows from its three values. */
export const jobOf = run => run.job && jobs.job(run.job)
/** The region the player walks in: Dry Creek, Dry Creek with one more way out, or another town. */
export const regionOf = run => run.job && (run.away || !SORTS[run.job.sort].town) ? jobs.region(run.job, home, coachSpot) : home
export const nameAt = run => run.at.door === null ? 'street' : places.doorOf(regionOf(run), run.at.door).name
/** True where a contract is being done, and not in town. */
export const onJob = run => !!run.job && (run.away || run.at.door === jobOf(run).id)
const here = run => `${run.away ? jobOf(run).id + ':' : ''}${run.at.door ?? 'street'}/${run.at.level}`
export const posters = run => jobs.board(run.seed, run.jobs)
export const KNOCKED = 150
// Down, right, up, left, as the library numbers them.
/** Where the marker sits on the street for a named place. */
export const goalSpot = name => doorNamed(name).spot

// ---- Worlds: one map with everybody's numbers. Built when first needed and kept. ----
const worlds = new Map()
export function worldOf(run) {
  // Falling again and again in one place makes it a little kinder, so nobody is stuck. Hard waits longer with that.
  const mercy = Math.min(6, Math.max(0, run.tries - (run.mode === 'hard' ? 3 : 1)))
  // Each step of danger on a contract makes the gang a little tougher.
  const risk = onJob(run) ? run.job.danger - 1 : 0, hurt = MODES[run.mode].hurt * (1 - mercy * 0.14) * (1 + risk * 0.12), tough = MODES[run.mode].tough * (1 + risk * 0.1)
  const key = [run.mode, run.vest, run.quick, run.work, mercy, risk, here(run)].join()
  if (worlds.has(key)) return worlds.get(key)
  const region = regionOf(run), map = places.mapAt(region, run.at), stand = run.at.door === null ? region.start : { x: map.start.x + 0.5, y: map.start.y + 0.5 }
  const harder = kind => ({ ...kind, ...kind.damage && { damage: Math.round(kind.damage * hurt) }, ...kind.hp && { hp: Math.round(kind.hp * tough) } })
  const world = fps.makeWorld({
    turns: 14,
    map: places.shooterMap(map, [{ kind: 'start', x: stand.x, y: stand.y }]), items: ITEMS, player: { ...PLAYER, hp: PLAYER.hp + (run.vest ? VEST : 0) },
    guns: Object.fromEntries(Object.entries(GUNS).map(([id, g]) => [id, { ...g, damage: Math.round(g.damage * (1 + run.work * 0.08)), ...g.reload && run.quick && { reload: Math.round(g.reload / 2) } }])),
    foes: Object.fromEntries(Object.entries(FOES).map(([id, kind]) => [id, { ...harder(kind), ...kind.phases && { phases: kind.phases.map(harder) } }])),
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
/** The gang of the place the player is in, or none when the story has not brought them there. */
function gang(run) {
  const name = nameAt(run)
  if (run.cleared.includes(here(run))) return []
  if (onJob(run)) return run.job.done ? [] : gangOf(jobOf(run), regionOf(run), run.at)
  if (!GANGS[name]?.[run.at.level]) return []
  if (name === 'street') return run.ambush ? GANGS.street[0] : []
  if (name === 'Saloon' ? run.step !== 1 : name === 'Jail' ? run.step !== 2 : name === 'Abandoned Mine' ? run.step !== 3 : run.step < 2) return []
  return GANGS[name][run.at.level]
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
  const all = gang(run), list = all.filter(kind => FOES[kind].role !== 'ride'), least = run.at.door !== null ? 4.5 : run.away ? 14 : 9
  // On the street they come from around the corner. Inside they are where the room puts them.
  const squares = spread(run, spot.door === null ? run.away ? regionOf(run).start : spot : placeStart(run), list.length, least)
  // A tiny room may not have a square for everybody. The one who matters is last in the list, and always gets the farthest.
  list.splice(0, list.length - squares.length)
  squares.forEach((c, i) => {
    // With the leader down the job is done, so he is never one of those. In a save from before there were riders his place in the list was another.
    if (run.beaten.includes(`${here(run)}/${i}`) && list[i] !== 'leader') return
    const f = fps.addFoe(world, s, list[i], c.x, c.y, spot.door === null && !run.away)
    f.id = i + 1
    // Whoever comes in gets a moment to look around, and then one gun after the other.
    f.ready = FIRST + i * 32
  })
  s.nextId = all.length + 1
  sendRiders(run)
  hitch(run)
}

/** Riders come when no more than one is left on foot: all at once would be too many to keep an eye on. They come from around a corner,
 *  and only where there is room for a horse. */
function sendRiders(run) {
  const s = run.fps, world = worldOf(run), all = gang(run), feet = all.filter(kind => FOES[kind].role !== 'ride').length, { x, y } = s.player
  const due = all.slice(feet).map((kind, i) => ({ kind, id: feet + i + 1 })).filter(({ id }) => !s.foes.some(f => f.id === id) && !run.beaten.includes(`${here(run)}/${id - 1}`))
  if (!due.length || s.foes.filter(f => f.mode !== 'broken').length > 1) return
  const spots = [14, 18, 22, 26, 30, 34, 38].map(least => fps.wideSpot(world, x, y, least)).filter(Boolean), chest = at => ({ x: at.x, y: at.y, z: fps.floorAt(world.map, at.x, at.y) + 1.5 })
  const hidden = spots.filter(at => !fps.clearLine(world, s, chest({ x, y }), chest(at))), from = hidden.length ? hidden : spots.slice(-1)
  const came = from.length ? due.map(({ kind, id }, i) => {
    const at = from[i % from.length], f = fps.addFoe(world, s, kind, at.x, at.y, true)
    f.id = id
    f.ready = s.t + 60 + i * 90
    s.nextId = Math.max(s.nextId, id + 1)
  }) : []
  if (came.length) run.events.push({ type: 'riders', n: came.length })
}

// ---- The sheriff's horse ----
/** Where the horse stands on this map, or null: it comes with step 2, it waits outside, and nobody gets on a horse they sit on. */
export const horseOf = run => (run.step >= 2 && run.at.door === null && !run.fps.player.ride && run.horse) || null
/** The place `n` squares ahead of a horse. */
const along = (at, n) => { const way = fps.facing(at.yaw); return { ...at, x: at.x + way.x * n, y: at.y + way.y * n } }
/** Makes sure the horse stands somewhere on this street: where it was left, else by the office, or by the coach in another town. */
function hitch(run) {
  if (run.step < 2 || run.at.door !== null || run.fps.player.ride) return
  const world = worldOf(run), s = run.fps, p = s.player, home = run.away ? regionOf(run).start : goalSpot('Sheriff')
  // With its head to the longest free way.
  const face = at => {
    const free = yaw => { let n = 0; while (n < 9 && fps.horseRoom(world, s, along({ ...at, yaw }, n))) n++; return n }
    return { ...at, yaw: places.TURN_YAW.map(yaw => [free(yaw), yaw]).sort((a, b) => b[0] - a[0])[0][1] }
  }
  const left = run.horse && fps.horseRoom(world, s, run.horse) ? run.horse : null, usual = left ? null : fps.wideSpot(world, home.x, home.y, 2.5), at = left ?? (usual && face(usual))
  // Never on top of whoever comes out of a door: it takes a few steps ahead or back.
  const clear = at => [at, along(at, PLAYER.mount.nose)].every(q => (q.x - p.x) ** 2 + (q.y - p.y) ** 2 > 1.6)
  run.horse = at && ([0, -0.5, 0.5, -1, 1, -1.5, 1.5, -2, 2, -2.5, 2.5, -3, 3].map(n => along(at, n)).find(at => clear(at) && fps.horseRoom(world, s, at)) ?? at)
}
/** Gets off, and the horse waits there. False when there is no room. */
function getOff(run) {
  const at = fps.dismount(worldOf(run), run.fps)
  if (at) run.horse = at
  return !!at
}
/** Off the horse whether there is room or not, because the player is about to be somewhere else. */
function leaveHorse(run) {
  const p = run.fps.player
  if (!p.ride || getOff(run)) return
  run.horse = { x: p.x, y: p.y, yaw: p.ride.yaw }
  delete p.ride
}
/** A horse that stands there steers whoever walks into it round its side. It never holds them up, or a horse left in an alley would shut it. */
function roundHorse(run) {
  const at = horseOf(run), p = run.fps.player, { radius, nose } = PLAYER.mount, speed = Math.sqrt(p.vx * p.vx + p.vy * p.vy)
  if (!at || speed < 0.01) return
  const [far, x, y] = [at, along(at, nose)].map(q => [p.x - q.x, p.y - q.y]).map(([x, y]) => [Math.sqrt(x * x + y * y), x, y]).sort((a, b) => a[0] - b[0])[0]
  const much = Math.min(0.045, radius + PLAYER.radius - far) * (p.vx * y - p.vy * x < 0 ? -1 : 1) / speed
  if (far < radius + PLAYER.radius) fps.slide(worldOf(run), run.fps, p, -p.vy * much, p.vx * much, PLAYER.radius)
}
/** The horse walks when somebody is in front of it, and stops when they are close. */
function mindFolk(run, input) {
  const p = run.fps.player, way = fps.facing(p.ride.yaw)
  for (const w of people(run)) {
    const x = w.x - p.x, y = w.y - p.y, far = Math.sqrt(x * x + y * y)
    if (far < 3.5 && x * way.x + y * way.y > 0) input = { ...input, run: false, y: Math.min(input.y, far < 1.7 ? 0 : 0.4) }
  }
  return input
}
/** Ticks before the first of a gang may attack. */
const FIRST = 70
const placeStart = run => { const m = places.mapAt(regionOf(run), run.at); return { x: m.start.x + 0.5, y: m.start.y + 0.5 } }
/** Where this place begins: the street, the door, or the stairs somebody came down. */
function wayIn(run) {
  const { door, level } = run.at, region = regionOf(run), up = level && places.placeAt(region, door, level).exits.find(e => e.to === level - 1)
  return door === null ? run.away ? region.start : goalSpot('Sheriff') : up ? { door, level, x: up.stand.x + 0.5, y: up.stand.y + 0.5, turn: 0 } : places.enterPlace(region, door)
}
/** A newer version may have moved a wall onto somebody in an old save. Then this place starts again from its way in, and the pack stays. */
const resettle = run => { if (fps.mapMoved(worldOf(run), run.fps)) { leaveHorse(run); arrive(run, wayIn(run)) } else if (!run.horse || !fps.horseRoom(worldOf(run), run.fps, run.horse)) hitch(run) }
/** Wakes up where this place begins, patched up, for the price of the doctor. Those who were beaten stay beaten, so every
 *  fight can be won in the end. On Hard they get back up, until the eighth fall in one place. */
function wake(run) {
  const p = run.fps.player
  const back = run.mode === 'hard' && run.tries < 7
  if (back) run.beaten = run.beaten.filter(id => !id.startsWith(here(run) + '/'))
  p.ammo.cash = Math.max(0, p.ammo.cash - BILL)
  run.tries++
  leaveHorse(run)
  p.hp = worldOf(run).player.hp
  arrive(run, wayIn(run))
  run.events.push({ type: 'again', back })
}

// ---- People ----
// Customers and people on the street follow rounds of the map library. Where they are depends only on the time, so the
// save holds nothing about them. Planning takes a few milliseconds, so plans are kept.
const rounds = new Map()
const planned = (key, make) => { if (!rounds.has(key)) rounds.set(key, make()); return rounds.get(key) }
// `look` is an outfit of the people library, for those with a name. `n` is a place in the crowd: the picture has a list of townsfolk.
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
  return places.walkersAt(plan, run.fps.t / 60 + run.seed % 50).map((at, i) => ({ ...at, n: i, name: 'Townsfolk', reach: 1.6, says: [STROLL[i]] }))
}
function keeperOf(run) {
  const name = nameAt(run), { x, y } = places.thingsIn(regionOf(run), run.at).find(t => t.kind === 'keeper')
  return { id: 'keeper', look: { Saloon: 'west-banker', Blacksmith: 'west-prospector' }[name] ?? 'west-townswoman', name: name === 'Saloon' ? 'The barkeep' : name === 'Blacksmith' ? 'The smith' : 'The storekeeper', x, y, says: [KEEPERS[name]], shop: name }
}
/** The keeper of a shop with a fight in it: down behind the counter until it is over. */
export const hiding = run => SHOPS[nameAt(run)] && trouble(run) && run.at.door !== jobOf(run)?.id ? [keeperOf(run)] : []
/** Everyone who can be talked to on this map: id, look, place and what they say. Customers and walkers also have a yaw. */
export function people(run) {
  const name = nameAt(run), region = regionOf(run), door = places.doorOf(region, run.at.door)
  if (name === 'street' && !run.away && run.step >= 4 && !trouble(run)) return strollers(run)
  if (!door || trouble(run) || run.at.door === jobOf(run)?.id) return []
  const things = places.thingsIn(region, run.at), keeper = things.find(t => t.kind === 'keeper')
  if (name === 'Sheriff' && run.away) return keeper ? [{ id: 'local', look: 'west-sheriff', name: 'The town marshal', x: keeper.x, y: keeper.y, says: ['You came all the way from Dry Creek? For us?', 'Thank you, Sheriff.'] }] : []
  if (name === 'Sheriff') return [{ id: 'june', look: 'west-deputy', name: 'Deputy June', x: keeper.x, y: keeper.y, says: JUNE[run.step] }]
  if (SHOPS[name] && (name !== 'Saloon' || run.away || run.step > 1)) {
    // Guests come back when the player does. Nobody appears out of nowhere where there was a fight a moment ago.
    const quiet = !run.fps.foes.length
    const guests = name === 'Saloon' && quiet ? things.filter(t => t.kind === 'customer').slice(0, 3).map((t, i) => ({ id: 'guest' + i, look: ['west-cowboy', 'west-saloon-dancer', 'west-prospector'][i], name: 'A guest', x: t.x, y: t.y, seat: t.seat, says: [FOLKS.calm[i]] })) : []
    return [keeperOf(run), ...guests, ...CUSTOMERS[name] && quiet ? customers(run, name, keeper) : []]
  }
  if (door.place.kind !== 'home') return []
  const at = things.find(t => t.kind === 'customer'), n = Number(door.id.slice(1)), says = run.step > 1 && !run.away ? FOLKS.calm : FOLKS.scared.slice(0, run.away ? 1 : 9)
  return at ? [{ id: 'home', n, name: 'Townsfolk', x: at.x, y: at.y, seat: at.seat, says: [says[n % says.length]] }] : []
}

/** Doors, stairs, chests and the like on this map. */
export function thingsHere(run) {
  const all = places.thingsIn(regionOf(run), run.at), job = jobOf(run)
  // The contract board stands by a wall of the sheriff's office, a few steps from the door.
  if (nameAt(run) === 'Sheriff' && !run.away) all.push({ id: 'board', kind: 'board', ...BOARD }, { id: 'locker', kind: 'locker', ...SAFE })
  if (run.away && run.at.door === null) all.push({ id: 'ride-home', kind: 'ride', x: regionOf(run).start.x, y: regionOf(run).start.y })
  else if (run.at.door === null && SORTS[run.job?.sort]?.town) all.push({ id: 'ride-out', kind: 'ride', x: coachSpot.x, y: coachSpot.y })
  if (job?.job === 'strongbox' && !run.job.done && onJob(run)) {
    const heart = jobs.heart(job, regionOf(run))
    if (run.at.door === heart.door && run.at.level === heart.level) all.push({ id: 'strongbox', kind: 'strongbox', ...spread(run, placeStart(run), 1, 4.5)[0] })
  }
  return all
}
/** A square of the sheriff's office with a wall behind it. */
export const BOARD = (() => {
  const map = places.placeAt(home, doorNamed('Sheriff').id), door = { x: map.start.x + 0.5, y: map.start.y + 0.5 }
  return places.nearestTo(places.wallSquares(map, door).filter(c => Math.hypot(c.x - door.x, c.y - door.y) > 2), door)
})()
/** The sheriff's locker, by another wall: out of the way of the board, the desk and the door. */
export const SAFE = (() => {
  const door = doorNamed('Sheriff').id, map = places.placeAt(home, door), start = { x: map.start.x + 0.5, y: map.start.y + 0.5 }, desk = places.thingsIn(home, { door, level: 0 }).find(t => t.kind === 'keeper')
  return places.nearestTo(places.wallSquares(map, start).filter(c => [[BOARD, 3.5], [desk, 4], [start, 2]].every(([o, far]) => Math.hypot(c.x - o.x, c.y - o.y) > far)), start)
})()
/** What the player could do right here, nearest first, or null. */
export function offer(run) {
  if (run.wait || run.over) return null
  // From the saddle everything is a little further away.
  const p = run.fps.player, list = [], add = (o, near) => { const far = Math.hypot(o.x - p.x, o.y - p.y), reach = near + (p.ride ? 0.6 : 0); if (far < reach) list.push({ ...o, far: far / reach }) }
  const region = regionOf(run), job = jobOf(run), done = run.job?.done
  for (const t of thingsHere(run)) {
    if (t.kind === 'door' || t.kind === 'hatch') {
      const door = places.doorOf(region, t.id), heart = run.away && jobs.heart(job, region).door === t.id, busy = run.fps.foes.some(f => f.mode !== 'broken' && f.mode !== 'asleep')
      const shut = !door.place ? 'Locked' : run.away && t.kind === 'hatch' ? 'Not your business today' : door.name === 'Abandoned Mine' && run.step < 3 ? 'The mine gate is locked' : busy && !heart ? 'Not now. They are shooting at you' : ''
      const behind = t.id !== job?.id && places.doorBehind(door, p)
      add({ kind: 'enter', id: t.id, x: t.x, y: t.y, text: shut || (t.id === job?.id ? 'Ride out: ' : t.kind === 'hatch' ? 'Go down: ' : 'Enter: ') + (door.name === 'House' ? 'a home' : door.name) + (behind ? ' (behind you)' : ''), shut: !!shut }, 1.25)
    }
    if (t.kind === 'out') add({ kind: 'leave', id: t.id, to: 'out', x: t.x, y: t.y, text: run.at.door === job?.id ? done ? 'Ride home' : 'Ride home for now' : 'Go outside' }, 1.1)
    if (t.kind === 'stairs') add({ kind: 'leave', id: t.id, to: t.to, x: t.x, y: t.y, text: t.to > run.at.level ? 'Go deeper' : 'Go back up' }, 1.25)
    if (t.kind === 'board' && run.step > 0) add({ kind: 'board', id: t.id, x: t.x, y: t.y, text: 'Read the contract board' }, 1.7)
    if (t.kind === 'locker') add({ kind: 'locker', id: t.id, x: t.x, y: t.y, text: 'Open your locker' }, 1.5)
    if (t.kind === 'ride') add({ kind: 'ride', id: t.id, x: t.x, y: t.y, text: run.away ? done ? 'Ride home' : 'Ride home for now' : 'Ride out: ' + job.name }, 1.6)
    if (t.kind === 'strongbox') add({ kind: 'strongbox', id: t.id, x: t.x, y: t.y, text: 'Take the strongbox' }, 1.6)
    // Chests belong to the gang. The ones in people's homes and in the shops stay shut.
    if (t.kind === 'chest' && !run.opened.includes(t.id) && (run.at.door === job?.id || !run.away && ['Abandoned Mine', 'Cave', 'Jail'].includes(nameAt(run)))) add({ kind: 'chest', id: t.id, x: t.x, y: t.y, text: 'Open the chest' }, 1.5)
  }
  const horse = horseOf(run)
  if (horse) add({ kind: 'mount', id: 'horse', x: horse.x, y: horse.y, text: 'Get on your horse' }, 1.7)
  for (const b of run.bodies) add({ kind: 'search', id: 'body-' + b.id, x: b.x, y: b.y, text: 'Search the body' }, 1.5)
  // From the saddle there is always a way down, so nobody is talked to up there.
  if (!p.ride) for (const who of people(run)) add({ kind: 'talk', id: who.id, shop: !!who.shop, x: who.x, y: who.y, text: (who.shop ? 'Shop: ' : 'Talk: ') + who.name }, who.reach ?? 2.7)
  // The nearest one, but a chest or a body goes first: one press and it is done. Then the keeper, also when a customer stands closer.
  const first = o => o.kind === 'chest' || o.kind === 'search' ? 2 : o.shop ? 1 : 0
  const best = list.sort((a, b) => first(b) - first(a) || a.far - b.far)[0] ?? null
  return p.ride && (!best || best.shut) ? { kind: 'off', id: 'horse', x: p.x, y: p.y, far: 0, text: 'Get off' } : best
}

/** What a body has on it. It depends on who it was and where, not on luck, so nobody gains by trying again. */
export function pockets(run, { id, kind }) {
  const p = run.fps.player, n = (run.seed + run.moves * 31 + id * 7) % 9, more = n > 2 ? null : n === 0 ? 'tonic' : p.guns.includes('rifle') ? 'rounds' : p.guns.includes('shotgun') ? 'shells' : null
  return [DROPS[kind], ...more ? [more] : []]
}
function gain(run, kind) { const store = run.fps.player.ammo; for (const [k, v] of Object.entries(ITEMS[kind].ammo)) store[k] = Math.min(PLAYER.most[k], (store[k] ?? 0) + v) }
function use(run) {
  const o = offer(run), store = run.fps.player.ammo
  if (!o) return
  if (o.kind === 'enter') {
    if (o.shut) return void run.events.push({ type: 'shut', text: o.text })
    leaveHorse(run)
    arrive(run, places.enterPlace(regionOf(run), o.id))
    run.events.push({ type: 'enter', name: nameAt(run) })
  } else if (o.kind === 'leave') {
    const spot = places.takeExit(regionOf(run), { ...run.at, x: 0, y: 0, turn: 0 }, o.to), was = nameAt(run)
    // Harrow answers for the saloon as soon as the sheriff steps outside.
    if (spot.door === null && was === 'Saloon' && !run.away && run.step === 2 && !run.cleared.includes('street/0')) run.ambush = true
    if (spot.door === null && run.job && run.at.door === jobOf(run).id) { run.at = { door: null, level: 0 }; drop(run) }
    arrive(run, spot)
    run.events.push({ type: 'enter', name: nameAt(run) })
    if (run.ambush) run.events.push({ type: 'ambush' })
  } else if (o.kind === 'mount') {
    if (!fps.mount(worldOf(run), run.fps, run.horse)) run.events.push({ type: 'shut', text: 'No room to get on' })
  } else if (o.kind === 'off') {
    if (!getOff(run)) run.events.push({ type: 'shut', text: 'No room to get off here' })
  } else if (o.kind === 'ride') {
    const out = !run.away
    // It trots along behind the coach, and stands beside it on the other end.
    leaveHorse(run)
    run.horse = null
    run.at = { door: null, level: 0 }
    run.away = out
    if (!out) drop(run)
    arrive(run, out ? regionOf(run).start : coachSpot)
    run.events.push({ type: 'enter', name: out ? jobOf(run).name : 'street', ride: true })
  } else if (o.kind === 'strongbox') finish(run)
  else if (o.kind === 'board' || o.kind === 'locker') run.events.push({ type: o.kind })
  else if (o.kind === 'chest') {
    run.opened.push(o.id)
    // What is inside depends on the chest, not on luck, so going back changes nothing.
    const n = [...o.id].reduce((a, c) => (a * 31 + c.charCodeAt(0)) >>> 0, 7), kinds = ['purse', 'tonic', 'wallet', 'shells', 'rounds'].filter(k => (k !== 'shells' || run.fps.player.guns.includes('shotgun')) && (k !== 'rounds' || run.fps.player.guns.includes('rifle')))
    const kind = store.tonic ? kinds[n % kinds.length] : 'tonic'
    gain(run, kind)
    run.events.push({ type: 'chest', kind })
  } else if (o.kind === 'search') {
    if (run.fps.player.ride) getOff(run)
    const body = run.bodies.find(b => 'body-' + b.id === o.id), found = pockets(run, body)
    run.bodies = run.bodies.filter(b => b !== body)
    for (const kind of found) gain(run, kind)
    run.events.push({ type: 'search', found })
  } else if (o.kind === 'talk') {
    // The words go with the event, because what June says next depends on the step.
    const { name, says, shop = null } = people(run).find(w => w.id === o.id)
    run.events.push({ type: 'talk', id: o.id, name, says, shop })
    if (o.id === 'june' && run.step === 0) { run.step = 1; store.cash += 25 }
    if (o.id === 'june' && run.step === 4) run.over = 'won'
  }
}

/** Pays for the job. The sheriff still has to ride home, and may look around first. */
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
/** Takes a poster off the board. One job at a time; another one replaces it. */
function take(run, index) {
  const job = posters(run)[index]
  if (!job || run.over || offer(run)?.kind !== 'board') return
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
  if (item.needs && !p.guns.includes(item.needs)) return `Needs the ${item.needs}`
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
  if (id === 'vest') { run.vest = true; p.hp += VEST }
  if (id === 'quick') run.quick = true
  if (item.most) run[id]++
  if (id === 'meal') p.hp = worldOf(run).player.hp
  run.events.push({ type: 'bought', id })
}

/** How many of a store can go into the locker now, or `back` out of it. Only at the office. */
export const fits = (run, id, back) => nameAt(run) !== 'Sheriff' || run.away || !Object.hasOwn(LOCKER, id) ? 0
  : Math.max(0, back ? Math.min(run.locker[id] ?? 0, PLAYER.most[id] - (run.fps.player.ammo[id] ?? 0)) : Math.min(run.fps.player.ammo[id] ?? 0, LOCKER[id] - (run.locker[id] ?? 0)))
function stow(run, id, back) {
  const n = fits(run, id, back) * (back ? 1 : -1), store = run.fps.player.ammo
  if (!n) return
  store[id] = (store[id] ?? 0) + n; run.locker[id] = (run.locker[id] ?? 0) - n
}
function drink(run) {
  const p = run.fps.player, full = worldOf(run).player.hp
  if (!(p.ammo.tonic > 0) || p.hp >= full) return
  p.ammo.tonic--; p.hp = Math.min(full, p.hp + TONIC); run.events.push({ type: 'drink' })
}

/** One tick. `input` is what `fps.step` takes, with `use` and `drink` beside it. */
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
  if (input.drink) drink(run)
  const fighting = trouble(run)
  fps.step(world, s, p.ride ? mindFolk(run, input) : input)
  roundHorse(run)
  let died = false
  for (const e of [...s.events]) {
    if (e.type === 'die') { died = true; continue }
    if (e.type === 'break') {
      const f = s.foes.find(f => f.id === e.foe)
      run.beaten.push(`${here(run)}/${f.id - 1}`)
      run.stopped++
      run.bodies.push({ id: f.id, kind: f.kind, x: f.x, y: f.y })
      // Without him the rest run for it.
      if (f.kind === 'leader') { s.foes = s.foes.filter(o => o.mode === 'broken'); s.shots = []; s.marks = []; finish(run) }
      if (f.kind === 'harrow') { run.step = 4; s.foes = s.foes.filter(o => o.mode === 'broken'); s.shots = []; s.marks = []; run.events.push({ type: 'harrow' }) }
    }
  }
  if (s.events.some(e => e.type === 'break')) sendRiders(run)
  // Those who fell stay until somebody has searched them, so a long fight does not fill the save.
  if (s.foes.length > 14) s.foes = s.foes.filter(f => f.mode !== 'broken' || run.bodies.some(b => b.id === f.id))
  if (fighting && !trouble(run)) clear(run)
  if (died) { run.falls++; run.wait = KNOCKED; return }
  if (input.use) use(run)
}
function clear(run) {
  const name = nameAt(run)
  run.cleared.push(here(run))
  if (onJob(run)) {
    const job = jobOf(run), { door, level } = jobs.heart(job, regionOf(run))
    if (job.job === 'clear' && !run.job.done && Array.from({ length: level + 1 }, (_, l) => `${door}/${l}`).every(id => run.cleared.includes(id))) finish(run)
    else if (!run.job.done) run.events.push({ type: 'floor', name })
    return
  }
  // A place with floors pays once, when the last floor is quiet.
  if (GANGS[name].every((_, level) => run.cleared.includes(`${run.at.door ?? 'street'}/${level}`))) {
    run.fps.player.ammo.cash += PAY[name] ?? 0
    run.events.push({ type: 'clear', name, pay: PAY[name] ?? 0 })
    if (name === 'Saloon') run.step = 2
    if (name === 'Jail') run.step = 3
    if (name === 'street') run.ambush = false
  } else run.events.push({ type: 'floor', name })
}

/** What to do next: the words, and where on this map to go for it (null when it is not a place). */
export function goal(run) {
  const things = thingsHere(run), job = jobOf(run), region = regionOf(run), way = t => t ? { x: t.x, y: t.y } : null, out = things.find(t => t.kind === 'out') ?? things.find(t => t.kind === 'stairs' && t.to < run.at.level)
  if (onJob(run)) {
    if (run.job.done) return { text: 'Job done. Ride home', ...way(run.at.door === null ? things.find(t => t.kind === 'ride') : out) }
    const heart = jobs.heart(job, region)
    const stay = run.at.door === heart.door && (run.at.level === heart.level || job.job === 'clear' && !run.cleared.includes(here(run)))
    return { text: job.goal, ...way(stay ? things.find(t => t.kind === 'strongbox') : places.nextStep(region, run.at, heart)) }
  }
  if (job) return { text: job.goal + '. Take the coach', ...way(run.at.door === null ? coachSpot : out) }
  const { goal: text, at } = STEPS[run.step]
  if (run.at.door === null) return { text, ...way(doorNamed(at).spot) }
  if (nameAt(run) !== at) return { text, ...way(out) }
  if (at === 'Sheriff') return { text, ...way(run.step === 5 ? BOARD : people(run)[0]) }
  return { text, ...way(at === 'Abandoned Mine' && run.at.level === 0 ? things.find(t => t.kind === 'stairs') : null) }
}
/** Jobs that wait for the player and are not part of the main one. */
export const extras = run => run.step < 2 ? [] : Object.keys(EXTRAS).filter(name => !GANGS[name].every((_, l) => run.cleared.includes(`${doorNamed(name).id}/${l}`)))
export const clock = ticks => Math.floor(ticks / 3600) + ':' + String(Math.floor(ticks / 60) % 60).padStart(2, '0')
/** One to three stars: the job, then both extras, then no more than three falls. */
export const stars = run => 1 + (extras(run).length ? 0 : 1) + (run.falls <= 3 ? 1 : 0)

// ---- The save ----
const whole = (n, max = 1e9) => Number.isSafeInteger(n) && n >= 0 && n <= max
const check = (ok, what) => { if (!ok) throw Error('Broken save: ' + what) }
export function newRun(mode, seed, free = false) {
  const run = { mode, seed, t: 0, at: null, fps: null, step: 0, vest: false, quick: false, work: 0, locker: {}, bodies: [], ambush: false, beaten: [], cleared: [], opened: [], falls: 0, stopped: 0, moves: 0, jobs: 0, tries: 0, job: null, away: false, horse: null, wait: 0, over: null, events: [] }
  arrive(run, home.start)
  // Straight to the contract board: the town is quiet, and the sheriff has a little to start with.
  if (free) {
    run.step = 5
    run.cleared = Object.entries(GANGS).flatMap(([name, floors]) => floors.map((_, l) => `${name === 'street' ? 'street' : doorNamed(name).id}/${l}`))
    Object.assign(run.fps.player.ammo, { cash: 30, tonic: 1, shell: 12 })
    run.fps.player.guns = ['revolver', 'shotgun']; run.fps.player.clip.shotgun = 2
    arrive(run, places.enterPlace(home, doorNamed('Sheriff').id))
  }
  return run
}
/** Turns the whole numbers of a `go` command into an input. Whole numbers keep recordings small. */
export const readInput = ([x, y, turn, look, bits, gun, aid]) => ({ x: x / 100, y: y / 100, turn: turn / 1e4, look: look / 1e4, fire: !!(bits & 1), reload: !!(bits & 2), use: !!(bits & 4), drink: !!(bits & 8), run: !!(bits & 16), crouch: !!(bits & 32), dodge: !!(bits & 64), kick: !!(bits & 128), prone: !!(bits & 256), gun: GUN_LIST[gun], aid: AIM_HELP[aid]?.[1] ?? 0 })

function checkRun(r) {
  check(r && Object.hasOwn(MODES, r.mode) && whole(r.seed, 2 ** 32) && [r.t, r.falls, r.stopped, r.moves, r.jobs, r.tries].every(n => whole(n)) && whole(r.step, STEPS.length - 1) && whole(r.wait, KNOCKED) && whole(r.work, SHOPS.Blacksmith.stock.work.most), 'run')
  check([r.vest, r.quick, r.ambush, r.away].every(b => typeof b === 'boolean') && [null, 'won'].includes(r.over) && Array.isArray(r.events), 'run')
  check([r.beaten, r.cleared, r.opened].every(l => Array.isArray(l) && l.length < 500 && l.every(id => typeof id === 'string' && id.length < 60)), 'lists')
  check(r.locker && Object.entries(r.locker).every(([id, n]) => Object.hasOwn(LOCKER, id) && whole(n, LOCKER[id])), 'locker')
  check(Array.isArray(r.bodies) && r.bodies.length < 60 && r.bodies.every(b => b && whole(b.id) && Object.hasOwn(DROPS, b.kind) && Number.isFinite(b.x) && Number.isFinite(b.y)), 'bodies')
  check(r.horse === null || r.horse && [r.horse.x, r.horse.y, r.horse.yaw].every(Number.isFinite), 'horse')
  if (r.job !== null) check(jobs.valid(r.job) && typeof r.job.done === 'boolean', 'job')
  check(!r.away || SORTS[r.job?.sort]?.town, 'away')
  const region = regionOf(r)
  check(r.at && whole(r.at.level, 9) && (r.at.door === null ? r.at.level === 0 : places.doorOf(region, r.at.door)?.place && r.at.level < places.placeAt(region, r.at.door).levels), 'place')
  fps.checkState(worldOf(r), r.fps)
  check(r.fps.player.hp > 0 || r.wait || r.over, 'health')
}
export const town = {
  // `best` holds the fastest finish for each way to play.
  init: seed => ({ seed: seed >>> 0, games: 0, best: {}, run: null }),
  step(s, commands) {
    for (const { type, args } of commands) {
      if (type === 'start' && args && Object.hasOwn(MODES, args.mode)) { s.games++; s.run = newRun(args.mode, (s.seed + s.games * 104729) >>> 0, args.free === true) }
      // After the story the badge stays on.
      if (type === 'stay' && s.run?.over) { s.run.over = null; s.run.step = 5; s.run.events = [] }
      if (type === 'take' && s.run && !s.run.wait && args) { s.run.events = []; s.run.fps.events = []; take(s.run, args.index) }
      if (type === 'erase') s = town.init(s.seed)
      if (type === 'buy' && s.run && !s.run.over && !s.run.wait && args) { s.run.events = []; s.run.fps.events = []; buy(s.run, args.shop, args.id) }
      // The pack and the locker. The clock stands still while they are open.
      if (['hold', 'drink', 'stow'].includes(type) && s.run && !s.run.over && !s.run.wait && args) {
        const p = s.run.fps.player
        s.run.events = []; s.run.fps.events = []
        if (type === 'hold' && p.guns.includes(args.gun)) { p.gun = args.gun; p.reload = 0 }
        if (type === 'drink') drink(s.run)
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
    // Saves from before there was a locker, a body to search, or a horse.
    if (s.run) { s.run.locker ??= {}; s.run.bodies ??= []; s.run.horse ??= null }
    if (s.run) try { resettle(s.run) } catch { /* Broken in another way, and the check says how. */ }
    if (s.run !== null) checkRun(s.run)
    return s
  },
}
