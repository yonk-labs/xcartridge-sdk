import { createHash } from 'node:crypto'
import { describe, expect, it } from 'vitest'
import { createState, explore, makeWorld, step, trace, walkField, walkStep, bearing, type FpsState, type World } from '../../fps-core/src/fps.js'
import { readFileSync } from 'node:fs'
import { interior } from './interior.js'
import { T } from './town.js'
import { PLACE_ARTS, TURN_YAW, beltOf, buildAt, buildSize, builtAt, canBuildAt, canPlaceAt, destroyAt, updateAt, vehicleAt, ERAS, FACTORY_ERAS, PERSON, PLACE_LIGHTS, PLACE_LOOKS, TILE, TOWN_SHAPES, canSee, checkRegion, doorOf, enterPlace, floorAt, makeRegion, makeRound, mapAt, placeAt, playerStarts, reachable, roundAt, safeSpot, shooterMap, spread, takeExit, textMap, thingsIn, walkWay, eventsUsed, interact, journey, readPlace, restoreEvents, type PlaceAsk, walkable, withPlace, type RegionOptions, type Spot, groundAt, vault, waterAt, shapeAt } from './places.js'

const gun = { pop: { damage: 10, wait: 20 } }
const shooter = (map: Parameters<typeof shooterMap>[0], at: { x: number; y: number }) => makeWorld({ map: shooterMap(map, [{ kind: 'start', x: at.x, y: at.y }]), guns: gun, foes: {}, items: {}, player: { ...PERSON, guns: ['pop'] } })
/** Walks there with the real shooter rules, the way a player would. Returns the ticks it took, or -1. */
function walkTo(world: World, s: FpsState, to: { x: number; y: number }, most = 6000) {
  for (let t = 0; t < most; t++) {
    if (Math.hypot(s.player.x - to.x, s.player.y - to.y) < 0.6) return t
    const dir = walkStep(world, s, walkField(world, s, to.x, to.y), s.player.x, s.player.y) ?? { x: to.x - s.player.x, y: to.y - s.player.y }
    // A door ahead has no way through until it opens, and it opens for someone who walks up to it.
    Object.assign(s, step(world, s, { y: 1, turn: bearing(dir.x, dir.y) - s.player.yaw }))
  }
  return -1
}

const YARDS = ['harbor', 'industrial', 'camp', 'base', 'factory'], WILD = ['battlefield', 'forest', 'jungle', 'openland'] as const
describe('a region', () => {
  it('is the same every time for the same seed, and another place for another seed', () => {
    const a = makeRegion({ seed: 5, era: 'west' })
    expect(makeRegion({ seed: 5, era: 'west' })).toEqual(a)
    expect(makeRegion({ seed: 6, era: 'west' }).map).not.toEqual(a.map)
    expect(placeAt(a, 'u0')).toEqual(placeAt(makeRegion({ seed: 5, era: 'west' }), 'u0'))
  })
  it.each(ERAS)('has doors that work, in every %s town', era => {
    TOWN_SHAPES.settings.forEach((setting, i) => {
      if (setting === 'factory' && !FACTORY_ERAS.includes(era)) return
      const r = makeRegion({ seed: 11 + i, era, setting: setting as RegionOptions['setting'], water: TOWN_SHAPES.waters[i + 1] as RegionOptions['water'], size: i % 2 ? 'small' : 'standard' })
      expect(checkRegion(r)).toEqual([])
      if (WILD.some(w => w === setting)) return expect([r.doors, r.vehicles]).toEqual([[], []]) // all that stands there is walked into
      expect(r.doors.length).toBeGreaterThanOrEqual(r.town.buildings.length + 2)
      // A harbor or a camp has no homes, and the few lots of a small Main Street are all shops.
      for (const kind of ['dungeon', 'cave', ...YARDS.includes(setting) ? [] : ['shop', ...era === 'mainstreet' ? [] : ['home']]]) expect(r.doors.some(d => d.place?.kind === kind), `${era} ${setting} ${kind}`).toBe(true)
    })
  })
  it.each(YARDS)('builds a %s that works, whatever is asked of it', setting => {
    const { types, terrains, sizes } = TOWN_SHAPES, rooms = new Set<string>()
    let n = YARDS.indexOf(setting) * 40
    for (const era of setting === 'factory' ? FACTORY_ERAS : ERAS) for (const condition of ['intact', 'wartorn'] as const) {
      n++
      const r = makeRegion({ seed: 40 + n, era, setting: setting as RegionOptions['setting'], condition, type: types[n % types.length] as RegionOptions['type'], terrain: terrains[n % 3] as RegionOptions['terrain'], size: sizes[n % 3] as RegionOptions['size'], density: (['low', 'medium', 'high'] as const)[n % 3] })
      expect(checkRegion(r), `${era} ${setting} ${40 + n}`).toEqual([])
      if (setting !== 'factory') expect(r.town.terrain).toBe(terrains[n % 3]) // the land outside a hall is a yard
      for (const d of r.doors) if (d.place) rooms.add(d.place.kind)
      // Whoever fights here starts on free ground, and the army's trucks are in the way.
      for (const s of playerStarts(r, r.start)) expect(walkable(r.map, s.x, s.y)).toBe(true)
      for (const v of r.vehicles) expect(walkable(r.map, v.x, v.y), `${era} ${setting} ${v.name}`).toBe(false)
    }
    expect([...rooms]).toEqual(expect.arrayContaining({ harbor: ['office', 'shop'], industrial: ['office', 'factory'], factory: ['dungeon'], camp: ['military', 'office'], base: ['military', 'office', 'restaurant'] }[setting]!))
  }, 120000)
  it('gives an army the rooms of its time', () => {
    const base = makeRegion({ seed: 7, era: 'modern', setting: 'base', terrain: 'desert' }), hq = base.doors.find(d => d.name === 'HQ')!
    expect(placeAt(base, hq.id)).toMatchObject({ kind: 'military', name: 'Command HQ', era: 'modern' })
    expect(new Set(base.vehicles.map(v => v.name)).size).toBeGreaterThan(1)
    // An older army has an office there, in its own time.
    const old = makeRegion({ seed: 7, era: 'west', setting: 'base' })
    expect(placeAt(old, old.doors.find(d => d.name === 'HQ')!.id)).toMatchObject({ kind: 'office', era: 'west' })
    expect(placeAt(old, old.doors.find(d => d.name === 'Armory')!.id)).toMatchObject({ kind: 'shop', name: 'Armory', era: 'west' })
    expect(() => makeRegion({ setting: 'camp', terrain: 'moon' as never })).toThrow(/Unknown terrain: moon/)
  })
  it('gives Main Street its own shops, and lots without a roof that you can see across', () => {
    const seen = new Map<string, string>()
    for (let seed = 1; seed < 9; seed++) {
      const r = makeRegion({ seed, era: 'mainstreet', setting: 'downtown', size: 'large', water: 'none' })
      for (const d of r.doors) if (r.town.buildings.some(b => b.landmark && !b.civic && b.name === d.name)) seen.set(d.name, d.place?.kind ?? 'locked')
      const lot = r.town.buildings.find(b => b.name === 'Skyview Drive-In')
      if (lot) expect([r.map.tiles[lot.y * 2 + 2][lot.x * 2 + 2], walkable(r.map, lot.x * 2 + 2, lot.y * 2 + 2)]).toEqual([TILE.FENCE, false])
    }
    expect(seen.size).toBeGreaterThan(20)
    expect([...seen].filter(([, kind]) => kind === 'locked')).toEqual([])
    const r = makeRegion({ seed: 1, era: 'mainstreet', setting: 'downtown', size: 'large' }), bijou = r.doors.find(d => d.name === 'Bijou Theater')!, map = placeAt(r, bijou.id)
    expect([map.era, map.art, map.props.some(p => p.piece === 'moviescreen')]).toEqual(['mainstreet', 'comic', true])
  })
  it('puts sports courts in large towns of today, with posts to walk round', () => {
    const kinds = new Set<string>()
    for (let seed = 1; seed < 7; seed++) {
      const r = makeRegion({ seed, era: 'modern', setting: 'town', size: 'large' })
      expect(checkRegion(r)).toEqual([])
      for (const p of r.town.parks!) {
        kinds.add(p.kind)
        const cells = Array.from({ length: p.w * p.h * 4 }, (_, i) => r.map.tiles[p.y * 2 + Math.floor(i / (p.w * 2))][p.x * 2 + i % (p.w * 2)]), posts = cells.filter(t => t === TILE.COVER).length
        expect(posts, `${seed} ${p.kind}`).toBeLessThan(30)
        if (p.kind === 'basketball') expect(posts).toBe(2)
      }
    }
    expect([...kinds].sort()).toEqual(['baseball', 'basketball'])
  })
  it('leaves ruins open to the street and gives them no door', () => {
    const r = makeRegion({ seed: 3, era: 'fifties', condition: 'wartorn' }), ruins = r.town.buildings.flatMap((b, i) => b.ruined ? [{ b, id: 'b' + i }] : [])
    expect(ruins.length).toBeGreaterThan(3)
    const streets = reachable(r.map, r.start.x, r.start.y)
    for (const { b, id } of ruins) {
      expect(doorOf(r, id)).toBeUndefined()
      expect([...streets].some(c => { const x = c % r.map.width >> 1, y = Math.floor(c / r.map.width) >> 1; return x > b.x && x < b.x + b.w - 1 && y > b.y && y < b.y + b.h - 1 }), b.name + id).toBe(true)
    }
    expect(checkRegion(r)).toEqual([])
  })
  it('lets a game change or lock what is behind a door', () => {
    const r = makeRegion({ seed: 5, era: 'west', under: [], inside: (b, ask) => b.name === 'Bank' ? null : b.name === 'Saloon' ? { kind: 'restaurant', size: 'large', seed: 1, name: 'Saloon' } : ask })
    expect(r.doors.some(d => d.hatch)).toBe(false)
    expect(enterPlace(r, r.doors.find(d => d.name === 'Bank')!.id)).toBeNull()
    expect(placeAt(r, r.doors.find(d => d.name === 'Saloon')!.id).size).toBe('large')
  })
})

describe('parked vehicles', () => {
  it('stop you along their whole length, and never shut a door in', () => {
    for (const [era, setting, size] of [['nineties', 'city', 'standard'], ['west', 'town', 'standard'], ['fifties', 'downtown', 'small']] as const) {
      const r = makeRegion({ seed: 3, era, setting, size }), long = r.vehicles.filter(v => v.long > 3)
      expect(long.length).toBeGreaterThan(3)
      const stopped = long.filter(v => { const a = Math.abs(Math.cos(v.turn)) > 0.5, d = v.long / 2 - 0.4; return [-d, d].every(o => !walkable(r.map, v.x + (a ? o : 0), v.y + (a ? 0 : o))) })
      expect(stopped.length / long.length, era).toBeGreaterThan(0.85)
      expect(checkRegion(r)).toEqual([])
    }
  })
  it('thin out when a game asks for fewer', () => {
    const count = (vehicles: number) => makeRegion({ seed: 3, era: 'nineties', setting: 'city', vehicles }).vehicles.length
    expect(count(0.5)).toBeLessThan(count(1) * 0.7)
    expect(count(0)).toBeLessThan(6)
  })
})

describe('streets and alleys', () => {
  it.each(['street', 'alley'] as const)('a %s is long and narrow, bends, and can be walked from end to end', setting => {
    ERAS.forEach((era, i) => {
      const r = makeRegion({ seed: 40 + i, era, setting, size: i % 2 ? 'small' : 'standard', water: TOWN_SHAPES.waters[i % 5] as RegionOptions['water'], condition: i % 3 ? 'intact' : 'wartorn' }), { width: w, height: h } = r.map
      expect(w / h, era).toBeGreaterThan(1.8)
      const seen = [...reachable(r.map, r.start.x, r.start.y)], across = seen.map(c => c % w)
      expect(Math.min(...across), era).toBeLessThan(4)
      expect(Math.max(...across), era).toBeGreaterThan(w - 5)
      // Nobody can shoot down the whole of it, unless the war has opened the walls.
      if (i % 3 === 0) return
      const [west, east] = [seen.filter(c => c % w < 4), seen.filter(c => c % w > w - 5)].map(l => l.map(c => ({ x: c % w, y: Math.floor(c / w) })))
      expect(west.some(a => east.some(b => canSee(r.map, a, b))), era).toBe(false)
    })
  })
  it('hides the teams from each other, keeps every nook open, and lets no car reach into a wall', () => {
    for (const setting of ['street', 'alley'] as const) for (const size of ['small', 'standard', 'large'] as const) for (let seed = 1; seed <= 24; seed++) {
      const r = makeRegion({ seed, era: (['modern', 'comic', 'comicfuture', 'medieval'] as const)[seed % 4], setting, size, water: TOWN_SHAPES.waters[seed % 5] as RegionOptions['water'] }), { town, map } = r, id = `${setting} ${size} ${seed}`
      expect(town.spawns.A.some(([a, b]) => town.spawns.B.some(([c, d]) => canSee(map, { x: a * 2, y: b * 2 }, { x: c * 2, y: d * 2 }))), id).toBe(false)
      const open = reachable(map, r.start.x, r.start.y)
      town.tiles.forEach((row, y) => row.forEach((t, x) => { if (t === T.PATH) expect([0, 1, 2, 3].some(k => open.has((y * 2 + (k >> 1)) * map.width + x * 2 + k % 2)), `${id}: nook ${x},${y}`).toBe(true) }))
      for (const v of r.vehicles) {
        const c = Math.abs(Math.cos(v.turn)), s = Math.abs(Math.sin(v.turn)), w = (v.long * c + v.wide * s) / 2, h = (v.long * s + v.wide * c) / 2
        for (let y = Math.floor(v.y - h + 0.3); y <= v.y + h - 0.3; y++) for (let x = Math.floor(v.x - w + 0.3); x <= v.x + w - 0.3; x++) expect(town.tiles[y >> 1]?.[x >> 1], `${id}: ${v.name} in a wall at ${x},${y}`).not.toBe(T.WALL)
      }
    }
  })
  it('an alley has bins for cover where a street has cars', () => {
    const cars = (setting: 'street' | 'alley') => makeRegion({ seed: 2, era: 'nineties', setting, civic: [] }).vehicles.length
    expect(cars('street')).toBeGreaterThan(5)
    expect(cars('alley')).toBe(0)
  })
})

describe('drawn towns', () => {
  it('have the streets of their own era, and rooms in ink behind the doors', () => {
    for (const base of ['medieval', 'future'] as const) {
      const plain = makeRegion({ seed: 9, era: base }), ink = makeRegion({ seed: 9, era: `comic${base}` })
      expect(ink.map).toEqual(plain.map)
      expect(ink.vehicles).toEqual(plain.vehicles)
      expect(ink.doors).toEqual(plain.doors)
      expect(placeAt(ink, 'b0')).toEqual({ ...placeAt(plain, 'b0'), art: 'comic' })
    }
    const city = makeRegion({ seed: 9, era: 'comic' })
    expect(city.vehicles.length).toBeGreaterThan(5)
    expect(city.doors.filter(d => ['Diner', 'Pharmacy', 'Pawn Shop'].includes(d.name)).map(d => placeAt(city, d.id)).map(m => m.era + m.art)).toEqual(Array(3).fill('seventiescomic'))
  })
  it('come as a cartoon and in soft colours too, with the streets of the city they are drawn from', () => {
    for (const [era, base, room, art] of [['cel', 'comic', 'seventies', 'cel'], ['toon', 'modern', 'modern', 'toon']] as const) for (const setting of ['downtown', 'alley'] as const) {
      const drawn = makeRegion({ seed: 4, era, setting }), plain = makeRegion({ seed: 4, era: base, setting })
      expect([drawn.map, drawn.vehicles, drawn.doors]).toEqual([plain.map, plain.vehicles, plain.doors])
      expect(drawn.town.era).toBe(era)
      const door = drawn.doors.find(d => d.place)!.id
      expect(placeAt(drawn, door)).toEqual({ ...placeAt(plain, door), era: room, art })
    }
  })
  it('let one place in any town be drawn', () => {
    const r = withPlace(makeRegion({ seed: 5, era: 'west' }), { id: 'x', name: 'Dream', place: { kind: 'cave', size: 'small', seed: 1, art: 'comic' } })
    expect(placeAt(r, 'x').art).toBe('comic')
    expect(PLACE_ARTS).toEqual(['comic', 'cel', 'toon'])
    expect(() => withPlace(r, { id: 'y', name: 'Y', place: { kind: 'cave', size: 'small', seed: 1, art: 'oil' as 'comic' } })).toThrow('art')
  })
})

describe('libraries and laboratories', () => {
  it('open behind a door in every era, on every floor', () => {
    for (const era of ERAS) {
      let r = makeRegion({ seed: 5, era, size: 'small', under: [], inside: () => null })
      for (const kind of ['library', 'lab'] as const) for (const size of ['small', 'medium', 'large'] as const) r = withPlace(r, { id: kind + size, name: kind, place: { kind, size, seed: 8 } })
      expect(checkRegion(r), era).toEqual([])
    }
    const old = makeRegion({ seed: 5, era: 'victorian' }), door = old.doors.find(d => d.name === 'Library')!
    expect(placeAt(old, door.id).kind).toBe('library')
  })
})

describe('player starts', () => {
  it('have no corner that only the outermost squares lead to, which a shooter closes', () => {
    for (const era of ['west', 'medieval', 'nineties'] as const) for (const setting of ['rural', 'town', 'street'] as const) for (let seed = 1; seed <= 10; seed++) {
      const { map, start, doors } = makeRegion({ seed, era, setting, size: 'small' }), inside = reachable(map, start.x, start.y, true), at = `${era} ${setting} ${seed}`
      const edge = (c: number) => { const x = c % map.width, y = Math.floor(c / map.width); return !x || !y || x === map.width - 1 || y === map.height - 1 }
      expect([...reachable(map, start.x, start.y)].filter(c => !edge(c) && !inside.has(c)), at).toEqual([])
      expect(doors.filter(d => !inside.has(Math.floor(d.spot.y) * map.width + Math.floor(d.spot.x))), at).toEqual([])
      if (seed > 1) continue
      // More than there are roomy squares, so it has to take the narrow ones too.
      const many = spread(map, start, map.width * map.height, 0)
      expect([many.length, many.filter(c => edge(Math.floor(c.y) * map.width + Math.floor(c.x))).length], at).toEqual([inside.size, 0])
    }
  })
  it('are the same with fewer vehicles, and never in one', () => {
    for (let seed = 1; seed <= 20; seed++) for (const setting of ['rural', 'town', 'downtown'] as const) {
      const ask = { seed, era: 'medieval', setting } as const, all = makeRegion(ask), few = makeRegion({ ...ask, vehicles: 0.1 })
      expect(few.town.players, `${setting} ${seed}`).toEqual(all.town.players)
      for (const [x, y] of all.town.players) for (const v of all.vehicles) {
        const dx = x * 2 + 1 - v.x, dy = y * 2 + 1 - v.y, along = Math.abs(dx * Math.cos(v.turn) + dy * Math.sin(v.turn)), aside = Math.abs(dy * Math.cos(v.turn) - dx * Math.sin(v.turn))
        expect(along < v.long / 2 && aside < v.wide / 2, `${setting} ${seed}: player in a ${v.name}`).toBe(false)
      }
    }
  })
  const apart = (l: { x: number; y: number }[]) => Math.min(...l.flatMap((a, i) => l.slice(0, i).map(b => Math.hypot(a.x - b.x, a.y - b.y))))
  it('are 16 free squares in a town that anybody can walk between', () => {
    ERAS.forEach((era, i) => TOWN_SHAPES.settings.forEach((setting, k) => {
      if (setting === 'factory' && !FACTORY_ERAS.includes(era)) return
      const r = makeRegion({ seed: i * 7 + k, era, setting: setting as RegionOptions['setting'], size: 'small', condition: k % 2 ? 'wartorn' : 'intact' }), starts = playerStarts(r, r.start), seen = reachable(r.map, r.start.x, r.start.y)
      const many = setting === 'openland' ? 4 : 16 // a small one
      expect(starts.length).toBe(many)
      expect(new Set(starts.map(s => s.x + ' ' + s.y)).size, era + setting).toBe(many)
      for (const s of starts) expect(safeSpot(r, s), era + setting).toEqual(s)
      for (const s of starts) expect([-1, 0].every(a => [-1, 0].every(b => seen.has((s.y + b) * r.map.width + s.x + a))), era + setting).toBe(true)
      expect(playerStarts(r, r.start, 3)).toEqual(starts.slice(0, 3))
      expect(apart(starts.slice(0, 4))).toBeGreaterThan(r.map.height / 5)
    }))
  }, 20_000) // Exhaustive fixture matrix on shared CI workers.
  it('begin at the way in when they are inside', () => {
    const r = makeRegion({ seed: 5, era: 'west' }), saloon = r.doors.find(d => d.name === 'Saloon')!, inside = enterPlace(r, saloon.id)!, starts = playerStarts(r, inside)
    expect(starts[0]).toEqual(inside)
    expect(starts.length).toBeGreaterThanOrEqual(4)
    for (const s of starts) expect(safeSpot(r, s)).toEqual(s)
  })
})

describe('going in and out', () => {
  const r = makeRegion({ seed: 5, era: 'medieval' })
  it('puts you back in front of the same door', () => {
    for (const d of r.doors.filter(d => d.place)) {
      const inside = enterPlace(r, d.id)!
      expect(walkable(mapAt(r, inside), inside.x, inside.y)).toBe(true)
      expect(takeExit(r, inside, 'out')).toEqual(d.spot)
    }
  })
  it('puts you beside the stairs you came by, on every floor', () => {
    const down = takeExit(r, enterPlace(r, 'u0')!, 1), up = takeExit(r, down, 0)
    const stairs = (s: Spot, to: number) => placeAt(r, 'u0', s.level).exits.find(e => e.to === to)!.stand
    expect([down.level, down.x, down.y]).toEqual([1, stairs(down, 0).x + 0.5, stairs(down, 0).y + 0.5])
    expect([up.level, up.x, up.y]).toEqual([0, stairs(up, 1).x + 0.5, stairs(up, 1).y + 0.5])
    expect(() => takeExit(r, up, 5)).toThrow('No way')
  })
  it('names every thing once, the same way each time', () => {
    for (const d of r.doors.filter(d => d.place)) for (let level = 0; level < placeAt(r, d.id).levels; level++) {
      const ids = thingsIn(r, { door: d.id, level }).map(t => t.id)
      expect(new Set(ids).size).toBe(ids.length)
      expect(thingsIn(makeRegion({ seed: 5, era: 'medieval' }), { door: d.id, level }).map(t => t.id)).toEqual(ids)
    }
  })
  it('says who sits, and puts nobody inside a stove', () => {
    const odd: string[] = [], sat = new Set<number>()
    for (const era of ERAS) {
      const r = makeRegion({ seed: 22, era, size: 'small' })
      for (const d of r.doors.filter(d => d.place)) for (const t of thingsIn(r, { door: d.id, level: 0 })) {
        if (!['keeper', 'customer', 'worker', 'guard', 'prisoner'].includes(t.kind)) continue
        const map = placeAt(r, d.id), under = map.props.find(p => t.x > p.x && t.y > p.y && t.x < p.x + p.w && t.y < p.y + p.h)?.piece
        if (t.seat) { sat.add(t.seat.high); if (!/chair|stool|bench|booth|sofa|couch|recliner|cushion|cinemaseat/.test(under ?? '')) odd.push(`${era} ${d.id} sits on ${under}`) } else if (!walkable(map, t.x, t.y)) odd.push(`${era} ${d.id} ${t.kind} in ${under}`)
      }
    }
    expect(odd).toEqual([])
    expect([...sat]).toEqual(expect.arrayContaining([0.47, 0.74]))
  })
  it('never leaves a loaded game in a wall', () => {
    const good = enterPlace(r, 'u0')!
    expect(safeSpot(r, JSON.parse(JSON.stringify(good)))).toEqual(good)
    expect(safeSpot(r, { ...good, x: 0.5, y: 0.5 })).toEqual(good)
    expect(safeSpot(r, { ...good, level: 9 })).toEqual(good)
    const locked = r.doors.find(d => !d.place)!
    for (const odd of [null, 7, {}, { ...good, door: 'gone' }, { ...good, door: locked.id }, { ...good, x: NaN }, { ...good, turn: 8 }, { ...r.start, x: -4 }]) expect(safeSpot(r, odd)).toEqual(r.start)
  })
})

describe('the same map in other rules', () => {
  const r = makeRegion({ seed: 5, era: 'west' })
  it('can be walked in the shooter, from the street to the shop counter and back out', () => {
    const shop = r.doors.find(d => d.place?.kind === 'shop')!, street = shooter(r.map, r.start), out = createState(street, 1)
    expect(walkTo(street, out, shop.spot)).toBeGreaterThan(0)
    const spot = enterPlace(r, shop.id)!, room = shooter(placeAt(r, shop.id), spot), s = createState(room, 1), things = thingsIn(r, spot)
    const keeper = things.find(t => t.kind === 'keeper')!
    let near = { x: 0, y: 0, d: 99 }
    explore(room).cells.forEach((ok, c) => { const x = c % room.map.width + 0.5, y = Math.floor(c / room.map.width) + 0.5, d = Math.hypot(x - keeper.x, y - keeper.y); if (ok && d < near.d) near = { x, y, d } })
    expect(near.d).toBeLessThan(3)
    expect(walkTo(room, s, near)).toBeGreaterThan(0)
    expect(walkTo(room, s, things.find(t => t.kind === 'out')!)).toBeGreaterThan(0)
  })
  it('lets the shooter reach every open square of a mine, through its doors', () => {
    const map = placeAt(r, 'u0'), world = shooter(map, enterPlace(r, 'u0')!), cells = explore(world).cells
    const missed = [...reachable(map, map.start.x, map.start.y)].filter(c => !cells[c] && c % map.width && c % map.width < map.width - 1)
    expect(missed).toEqual([])
  })
  it('reads as letters, whole or in part', () => {
    const rows = textMap(r.map)
    expect([rows.length, rows[0].length]).toEqual([r.map.height, r.map.width])
    rows.forEach((row, y) => [...row].forEach((c, x) => { if ('.+'.includes(c) !== walkable(r.map, x, y)) throw Error(`${x},${y}`) }))
    expect(textMap(r.map, { x: 10, y: 4, w: 6, h: 3 })).toEqual(rows.slice(4, 7).map(row => row.slice(10, 16)))
    expect(textMap(r.map, { x: -1, y: 0, w: 2, h: 1 })[0][0]).toBe('#')
  })
  it('sees over a table and not through a wall', () => {
    const map = { width: 5, height: 1, tiles: [[TILE.FLOOR, TILE.COVER, TILE.FLOOR, TILE.WALL, TILE.FLOOR]] }
    expect([canSee(map, { x: 0, y: 0 }, { x: 2, y: 0 }), canSee(map, { x: 0, y: 0 }, { x: 4, y: 0 })]).toEqual([true, false])
  })
})

describe('the catwalk of a factory', () => {
  it('stands only in the eras that have factories, and says so', () => {
    const west = makeRegion({ seed: 3, era: 'west' })
    expect(() => withPlace(west, { id: 'works', name: 'Works', place: { kind: 'factory', size: 'small', seed: 1 } })).toThrow('west has no factories')
    expect(() => makeRegion({ era: 'japan', setting: 'factory' })).toThrow('japan has no factories')
  })
  const r = withPlace(makeRegion({ seed: 3, era: 'nineties' }), { id: 'works', name: 'Works', place: { kind: 'factory', size: 'medium', seed: 4 } }), map = placeAt(r, 'works'), deck = map.deck!
  /** Every spot somebody can get to from the way in, in quarter steps, with the height they stand at. */
  const roam = () => {
    const seen = new Map<string, { x: number; y: number; z: number }>(), open = [{ x: map.start.x + 0.5, y: map.start.y + 0.5, z: 0 }]
    for (const at of open) for (const [dx, dy] of [[0.25, 0], [-0.25, 0], [0, 0.25], [0, -0.25]]) {
      const x = at.x + dx, y = at.y + dy, z = floorAt(map, x, y, at.z), key = [x, y, z! > 1].join()
      if (z !== null && !seen.has(key)) { const next = { x, y, z }; seen.set(key, next); open.push(next) }
    }
    return [...seen.values()]
  }
  it('is reached by its stairs and by nothing else, and holds whoever is on it', () => {
    const all = roam(), up = all.filter(s => s.z === deck.height), on = (s: { x: number; y: number }) => deck.stairs.some(t => s.x >= t.x && s.x < t.x + t.w && s.y >= t.y && s.y < t.y + t.h)
    for (const s of deck.spots) expect(up.some(u => Math.floor(u.x) === s.x && Math.floor(u.y) === s.y), `${s.type} ${s.x},${s.y}`).toBe(true)
    // Between the floor and the catwalk there are only steps, and nobody leaves the edge of the catwalk.
    expect(all.filter(s => s.z > 0 && s.z < deck.height).every(on)).toBe(true)
    expect(up.every(s => on(s) || walkable({ ...map, tiles: deck.tiles }, s.x, s.y))).toBe(true)
    // A room without one has only its ground.
    expect(floorAt(placeAt(r, 'u0'), placeAt(r, 'u0').start.x + 0.5, placeAt(r, 'u0').start.y + 0.5, 4)).toBe(0)
  })
  it('sees the floor of the hall, and hides nobody who is seen from there', () => {
    const guard = deck.spots.find(s => s.type === 'guard')!, a = { x: guard.x + 0.5, y: guard.y + 0.5, z: deck.height }, floor = thingsIn(r, enterPlace(r, 'works')!)
    const seen = floor.filter(t => canSee(map, a, t))
    expect(seen.length).toBeGreaterThan(0)
    for (const t of floor) expect(canSee(map, t, a)).toBe(seen.includes(t))
  })
})

describe('open halls', () => {
  const ask = { seed: 5, era: 'modern', setting: 'industrial' } as const, r = makeRegion({ ...ask, warehouses: true }), halls = r.town.buildings.filter(b => b.hall)
  it('are walked through from yard to yard, have no door, and leave everything else as it was', () => {
    const shut = makeRegion(ask), yards = reachable(r.map, r.start.x, r.start.y)
    expect(halls.length).toBeGreaterThan(1)
    expect([checkRegion(r), shut.town.buildings.some(b => b.hall), shut.map.deck]).toEqual([[], false, undefined])
    for (const b of halls) {
      expect([shut.doors.some(d => d.id === 'b' + r.town.buildings.indexOf(b)), r.doors.some(d => d.id === 'b' + r.town.buildings.indexOf(b))]).toEqual([true, false])
      const { x, w } = b.hall!.bay, aisle = (y: number) => yards.has((y * 2 + 1) * r.map.width + (x + (w >> 1)) * 2 + 1)
      for (let y = b.y - 1; y <= b.y + b.h; y++) expect(aisle(y), `${b.name} row ${y}`).toBe(true)
    }
    expect(r.doors.filter(d => !d.hatch).map(d => d.id)).toEqual(shut.doors.filter(d => !d.hatch && !halls.some(b => d.id === 'b' + r.town.buildings.indexOf(b))).map(d => d.id))
  })
  it.each([['a hall of a district', r], ['a factory of its own', makeRegion({ seed: 5, era: 'modern', setting: 'factory' })]] as const)('let you climb the catwalk of %s, from the foot of the stairs to the top', (_, r) => {
    const deck = r.map.deck!, s = deck.stairs[0], down = s.turn ? -1 : 1, me = { x: s.foot.x + s.w / 2, y: s.foot.y + 0.5, z: 0 }
    expect([s.foot.y - s.head.y, floorAt(r.map, s.head.x + s.w / 2, s.head.y + 0.5, deck.height)]).toEqual([down * (s.h + 1), deck.height])
    for (let i = 0; i < s.h * 4 + 8; i++) { const z = floorAt(r.map, me.x, me.y - down * 0.25, me.z); expect(z).not.toBeNull(); me.y -= down * 0.25; me.z = z! }
    expect(me.z).toBe(deck.height)
    expect(floorAt(r.map, me.x, me.y, 0, 0)).toBe(walkable(r.map, me.x, me.y) ? 0 : null) // the same square, on the ground
  })
})

describe('ground with hills', () => {
  const field = makeRegion({ seed: 5, era: 'modern', setting: 'battlefield' }), town = field.town, land = town.battlefield!, trenches = Object.keys(land.trenches as object).map(Number).map(c => ({ x: c % town.width, y: Math.floor(c / town.width) }))
  const middle = (b: { x: number; y: number; w: number; h: number }) => ({ x: b.x * 2 + b.w, y: b.y * 2 + b.h }), deep = trenches.filter(t => groundAt(field.map, t.x * 2 + 1, t.y * 2 + 1) < -1.8).map(t => ({ x: t.x * 2 + 1, y: t.y * 2 + 1 }))
  /** Walks a way with `floorAt` alone, in steps of a sixth of a square. */
  const stroll = (map: typeof field.map, way: { x: number; y: number }[]) => { let steepest = 0, last = groundAt(map, way[0].x, way[0].y)
    for (let i = 1; i < way.length; i++) for (let k = 1; k <= 6; k++) { const z = floorAt(map, way[i - 1].x + (way[i].x - way[i - 1].x) * k / 6, way[i - 1].y + (way[i].y - way[i - 1].y) * k / 6, last, 0.2); if (z === null) return -1; steepest = Math.max(steepest, Math.abs(z - last)); last = z }
    return steepest }

  it.each(WILD)('is the same every time, and every place in a %s can be walked to without climbing a bank', setting => {
    for (const [seed, size, more] of [[1, 'small', {}], [2, 'standard', { water: 'river', flooding: 'mixed' }], [3, 'large', { water: 'canals', flooding: 'wet', density: 'high' }], [4, 'standard', { water: 'lake', density: 'low' }]] as const) {
      const ask = { seed, size, setting, era: 'nineties', ...more } as const, r = makeRegion(ask), starts = playerStarts(r, r.start)
      expect(makeRegion(ask)).toEqual(r)
      expect(checkRegion(r)).toEqual([])
      const inside = r.town.buildings.filter(b => !b.ruined).map(middle), up = (r.town.battlefield?.towers ?? []).map(middle)
      // One to three bunkers and towers on each side, as many on one as on the other.
      if (setting === 'battlefield') for (const n of [inside.length, up.length]) expect([2, 4, 6]).toContain(n)
      else expect(inside.length).toBe(setting === 'openland' ? 0 : 5)
      for (const to of [...inside, ...up, ...starts.slice(1), ...spread(r.map, r.start, 6)]) {
        const way = walkWay(r.map, r.start, to), steep = stroll(r.map, way)
        expect(way.length, `${setting} ${seed} to ${to.x},${to.y}`).toBeGreaterThan(1)
        expect(steep, `${setting} ${seed} to ${to.x},${to.y}`).toBeGreaterThanOrEqual(0); expect(steep).toBeLessThan(0.4)
      }
      for (const t of up) expect(groundAt(r.map, t.x, t.y)).toBeCloseTo(5.6)
      const { heights } = (r.town.battlefield ?? r.town.wilderness ?? r.town.openland)!
      expect(Math.max(...heights.flat())).toBeGreaterThan(1)
    }
  })
  it('has caves you walk right through', () => {
    const r = makeRegion({ seed: 5, setting: 'forest' }), caves = r.town.buildings.filter(b => b.kind === 'cave')
    expect(caves.length).toBe(2)
    for (const { door: [x, y], exit } of caves) { const way = walkWay(r.map, { x: x * 2 + 1, y: y * 2 + 3 }, { x: exit![0] * 2 + 1, y: exit![1] * 2 - 1 }); expect(way.length).toBeLessThan(24); expect(stroll(r.map, way)).toBeGreaterThanOrEqual(0) }
  })
  it('stops you at the bank of a trench, and a jump takes you in and out again', () => {
    let jumps = 0
    for (const at of deep) {
      const lip = { x: at.x, y: at.y - 2 }
      if (!walkable(field.map, lip.x, lip.y) || Math.abs(groundAt(field.map, lip.x, lip.y)) > 0.3) continue // the next piece of trench, or a wall
      expect(floorAt(field.map, at.x, at.y - 1)).toBeNull()
      const out = vault(field.map, at, 0, -1)!, back = vault(field.map, out, 0, 1)!
      expect(out.z).toBeGreaterThan(-0.3); expect(out.y).toBeLessThan(at.y - 1)
      expect(back.z).toBeCloseTo(-1.84); jumps++
    }
    expect(jumps).toBeGreaterThan(20)
    // A steep hill is no bank, and a town has none.
    const hill = land.hills[0], side = { x: hill.x * 2, y: (hill.y + hill.ry * 0.5) * 2 }
    expect([vault(field.map, side, 0, -1), vault(field.map, side, 0, 1), vault(makeRegion({ seed: 5 }).map, { x: 40, y: 40 }, 1, 0)]).toEqual([null, null, null])
  })
  it('hides whoever is in a trench from the field, and not from a tower', () => {
    const tower = middle(land.towers[0]), open = spread(field.map, field.start, 40).filter(p => Math.abs(groundAt(field.map, p.x, p.y)) < 0.4)
    const near = deep.filter(t => Math.hypot(t.x - tower.x, t.y - tower.y) < 14), seen = (from: { x: number; y: number }) => near.filter(t => canSee(field.map, from, t)).length
    // From its rail, and just as well from the middle of the deck.
    const rail = { x: tower.x, y: tower.y + (deep[0].y > tower.y ? 2 : -2) }
    expect(near.length).toBeGreaterThan(5); expect(seen(rail)).toBeGreaterThan(near.length * 0.5); expect(seen(tower)).toBeGreaterThan(near.length * 0.5)
    // Only somebody at the end of a trench looks along it.
    const pairs = open.flatMap(f => near.filter(t => Math.abs(f.y - t.y) > 6).map(t => canSee(field.map, f, t)))
    expect(pairs.length).toBeGreaterThan(200); expect(pairs.filter(Boolean).length).toBeLessThan(pairs.length * 0.05)
    for (const f of open.slice(0, 8)) for (const g of open.slice(8, 16)) expect(canSee(field.map, f, g)).toBe(canSee(field.map, g, f))
  })
  it('says how deep the water in a trench is, and that the rest is dry', () => {
    const depths = (flooding: 'dry' | 'mixed' | 'wet') => { const r = makeRegion({ seed: 5, era: 'modern', setting: 'battlefield', flooding }), all = Object.keys(r.town.battlefield!.trenches as object).map(Number).map(c => ({ x: (c % r.town.width) * 2 + 1, y: Math.floor(c / r.town.width) * 2 + 1 })), half = r.map.height / 2
      expect(waterAt(r.map, r.start.x, r.start.y)).toBe(0)
      return [all.filter(t => t.y < half), all.filter(t => t.y >= half)].map(l => Math.max(...l.map(t => waterAt(r.map, t.x, t.y)))) }
    expect(depths('dry')).toEqual([0, 0]); const [north, south] = depths('mixed'); expect(north).toBe(0); expect(south).toBeGreaterThan(0.3); expect(south).toBeLessThan(1.5); expect(Math.min(...depths('wet'))).toBeGreaterThan(0.3)
    expect(waterAt(makeRegion({ seed: 5, era: 'west', setting: 'town', size: 'small' }).map, 9, 9)).toBe(0)
  })
  it('is played by the shooter with its hills: everything is in reach, and nobody hops down a slope or shoots through the ground', () => {
    const tower = middle(land.towers[0]), stops = [deep[Math.floor(deep.length / 2)], tower, middle(town.buildings[1])], things = stops.map(s => ({ kind: 'flag', ...s }))
    const world = makeWorld({ map: shooterMap(field.map, [{ kind: 'start', x: field.start.x, y: field.start.y }, ...things]), guns: gun, foes: {}, items: { flag: { heal: 1 } }, player: { ...PERSON, guns: ['pop'] } }), s = createState(world, 1)
    expect(explore(world).missed).toEqual([])
    let hops = 0
    for (const to of stops) {
      for (let t = 0; ; t++) {
        const p = s.player
        if (Math.hypot(p.x - to.x, p.y - to.y) < 0.5) break
        expect(t, `on the way to ${to.x},${to.y}`).toBeLessThan(5000)
        const dir = walkStep(world, s, walkField(world, s, to.x, to.y), p.x, p.y) ?? { x: to.x - p.x, y: to.y - p.y }, stood = !p.vz
        Object.assign(s, step(world, s, { y: 1, turn: bearing(dir.x, dir.y) - p.yaw }))
        // The short way into a trench is over its edge. Anywhere else the feet stay on the ground.
        if (stood && s.player.vz && groundAt(field.map, s.player.x, s.player.y) > s.player.z - 0.6) hops++
      }
      expect(s.player.z).toBeCloseTo(groundAt(field.map, s.player.x, s.player.y), 1)
    }
    expect(hops).toBe(0)
    // Every trench, tower and room of other maps too.
    for (const [seed, setting] of [[2, 'battlefield'], [3, 'battlefield'], [4, 'forest'], [6, 'jungle']] as const) {
      const r = makeRegion({ seed, setting, era: 'nineties', size: 'small', water: 'river', flooding: 'mixed' }), all = [...r.town.buildings.filter(b => !b.ruined), ...r.town.battlefield?.towers ?? []].map(middle)
      const w = makeWorld({ map: shooterMap(r.map, [{ kind: 'start', x: r.start.x, y: r.start.y }, ...all.map(a => ({ kind: 'flag', ...a }))]), guns: gun, foes: {}, items: { flag: { heal: 1 } }, player: { ...PERSON, guns: ['pop'] } })
      expect(explore(w).missed, `${setting} ${seed}`).toEqual([])
    }
    // From one side of the hill to the other, at the height of a chest.
    const hill = land.hills[0], [a, b] = [-1, 1].map(k => { const x = Math.max(2, hill.x * 2 + k * hill.rx * 0.9), y = hill.y * 2; return { x, y, z: groundAt(field.map, x, y) + 1 } })
    expect(trace(world, s, a, b).what).toBe('floor')
    const hit = trace(world, s, a, b); expect(hit.z).toBeCloseTo(groundAt(field.map, hit.x, hit.y), 3)
    expect(trace(world, s, { ...a, z: 12 }, { ...b, z: 12 }).what).toBeNull()
  })
})

describe('places made to order', () => {
  const r = makeRegion({ seed: 5, era: 'west' })
  it('adds a dungeon of the day that works like any other door, and leaves the region alone', () => {
    const more = withPlace(r, { id: 'job-1', name: 'Lost Vein', place: { kind: 'dungeon', size: 'small', seed: 77 }, hatch: true })
    expect([more.doors.length, doorOf(r, 'job-1'), more.town]).toEqual([r.doors.length + 1, undefined, r.town])
    expect(checkRegion({ ...more, doors: more.doors.slice(-1) })).toEqual([])
    const inside = enterPlace(more, 'job-1')!
    expect(takeExit(more, inside, 'out')).toMatchObject({ door: null, x: r.start.x, y: r.start.y })
    expect(placeAt(more, 'job-1')).toEqual(placeAt(withPlace(makeRegion({ seed: 5, era: 'west' }), { id: 'job-1', name: 'Lost Vein', place: { kind: 'dungeon', size: 'small', seed: 77 } }), 'job-1'))
    expect(placeAt(more, 'job-1').name).toBe('Lost Vein')
  })
  it('says what is wrong with an ask', () => {
    expect(() => withPlace(r, { id: 'b0', name: 'x', place: { kind: 'cave', size: 'small', seed: 1 } })).toThrow('already has a door b0')
    expect(() => withPlace(r, { id: 'new', name: 'x', place: { kind: 'castle' as 'cave', size: 'small', seed: 1 } })).toThrow('Unknown place: castle')
    expect(() => withPlace(r, { id: 'new', name: 'x', place: { kind: 'cave', size: 'small', seed: 1, look: 'cheese' } })).toThrow('Unknown look: cheese. Pick one of lava')
    expect(() => withPlace(r, { id: 'new', name: 'x', place: { kind: 'cave', size: 'small', seed: 1, light: 'sun' } })).toThrow('Unknown light: sun')
    expect(() => makeRegion({ setting: 'village' as 'town' })).toThrow('Unknown setting: village. Pick one of rural')
    expect(() => makeRegion({ era: 'space' as 'west' })).toThrow('Unknown era: space')
  })
  it('lets you arrive with the room in front of you', () => {
    for (const door of r.doors.filter(d => d.place)) for (const spot of [enterPlace(r, door.id)!, takeExit(r, enterPlace(r, door.id)!, 'out')]) {
      const yaw = TURN_YAW[spot.turn], ahead = (d: number) => walkable(mapAt(r, spot), spot.x + Math.cos(yaw) * d, spot.y + Math.sin(yaw) * d)
      expect(ahead(1) && (!ahead(-2) || door.hatch), `${door.name} ${JSON.stringify(spot)}`).toBe(true)
    }
  })
  it('can look like ice without becoming another map, and knows every look and light the picture has', () => {
    const cave = { kind: 'cave', size: 'small', seed: 3 } as const, more = withPlace(withPlace(r, { id: 'a', name: 'A', place: cave }), { id: 'b', name: 'A', place: { ...cave, look: 'ice', light: 'crystal' } })
    const { look, light, ...plain } = placeAt(more, 'b'), { look: none, light: dark, ...same } = placeAt(more, 'a')
    expect([look, light, none, dark]).toEqual(['ice', 'crystal', undefined, undefined])
    expect(plain).toEqual(same)
    const drawn = readFileSync(new URL('../../place-view/src/engine.ts', import.meta.url), 'utf8')
    const names = (list: string) => [...drawn.split(`const ${list} = {\n`)[1].split('\n};')[0].matchAll(/^  (\w+):/gm)].map(m => m[1])
    expect([names('SURFACES'), names('LAMPS')]).toEqual([PLACE_LOOKS, PLACE_LIGHTS])
  })
  it('spreads foes over open floor, away from the way in and from each other', () => {
    for (const id of ['u0', 'b0', 'u1']) {
      const map = placeAt(r, id), from = { x: map.start.x + 0.5, y: map.start.y + 0.5 }, spots = spread(map, from, 6, 4), seen = reachable(map, from.x, from.y), far = (a: any, b: any) => Math.hypot(a.x - b.x, a.y - b.y)
      expect(spots).toEqual(spread(map, from, 6, 4))
      for (const s of spots) expect([seen.has(Math.floor(s.y) * map.width + Math.floor(s.x)), far(s, from) >= 4]).toEqual([true, true])
      expect(spots.map(s => far(s, from))).toEqual(spots.map(s => far(s, from)).sort((a, b) => a - b))
      expect(Math.min(...spots.flatMap((a, i) => spots.slice(i + 1).map(b => far(a, b))))).toBeGreaterThan(1.4)
    }
    // A saloon full of tables still has a place for everyone who was asked for.
    for (const d of r.doors.filter(d => d.place?.kind === 'shop')) {
      const map = placeAt(r, d.id), from = { x: map.start.x + 0.5, y: map.start.y + 0.5 }, spots = spread(map, from, 5, 4)
      expect([d.name, spots.length, new Set(spots.map(s => `${s.x},${s.y}`)).size]).toEqual([d.name, 5, 5])
    }
    expect(spread({ width: 3, height: 3, tiles: Array.from({ length: 3 }, () => [TILE.FLOOR, TILE.FLOOR, TILE.FLOOR]) }, { x: 1.5, y: 1.5 }, 5)).toEqual([])
  })
})

describe('people who walk about', () => {
  const r = makeRegion({ seed: 5, era: 'west' }), doors = r.doors.filter(d => !d.hatch)
  it('walk the shortest way, on free squares, and never through a corner', () => {
    const way = walkWay(r.map, doors[0].spot, doors[4].spot)
    expect([way[0], way.at(-1)]).toEqual([doors[0].spot, doors[4].spot].map(({ x, y }) => ({ x, y })))
    way.slice(1).forEach((b, i) => {
      const a = way[i]
      expect(walkable(r.map, b.x, b.y) && walkable(r.map, a.x, b.y) && walkable(r.map, b.x, a.y)).toBe(true)
      expect(Math.hypot(a.x - b.x, a.y - b.y)).toBeLessThan(2.2)
    })
    expect(walkWay(r.map, doors[0].spot, { x: 0, y: -4 })).toEqual([])
    expect(walkWay(r.map, doors[0].spot, doors[0].spot).length).toBe(1)
  })
  it('follow a round that needs only the time: wait, walk on, and start again', () => {
    const [a, b] = [doors[0].spot, doors[4].spot], round = makeRound(r.map, [{ x: a.x, y: a.y, wait: 3, look: { x: a.x + 1, y: a.y } }, { x: b.x, y: b.y, wait: 2 }], 1.2)
    expect(roundAt(round, 1)).toEqual({ x: a.x, y: a.y, yaw: 0, stop: 0, round: 0 })
    expect(roundAt(round, round.long + 1)).toEqual({ x: a.x, y: a.y, yaw: 0, stop: 0, round: 1 })
    let last = roundAt(round, 0), stops = new Set([0])
    for (let t = 0.1; t < round.long * 1.5; t += 0.1) {
      const now = roundAt(round, t)
      expect(Math.hypot(now.x - last.x, now.y - last.y)).toBeLessThanOrEqual(0.121)
      expect(walkable(r.map, now.x, now.y)).toBe(true)
      stops.add(now.stop); last = now
    }
    expect([...stops].sort()).toEqual([-1, 0, 1])
    expect(() => makeRound(r.map, [{ x: a.x, y: a.y, wait: 1 }, { x: 0, y: -3, wait: 1 }])).toThrow('cannot get from')
  })
})

describe('repairs of the builders', () => {
  it('no keeper of a library shares a square with a customer, and every door of a gun range opens on a floor', () => {
    for (const size of ['medium', 'large'] as const) for (let seed = 1; seed <= 40; seed++) {
      const library = (interior as any)({ kind: 'library', era: 'japan', size, seed }), keeper = library.spots.find((s: any) => s.type === 'keeper')
      expect(library.spots.filter((s: any) => s.x === keeper.x && s.y === keeper.y).map((s: any) => s.type), `library ${size} ${seed}`).toEqual(['keeper'])
      const { tiles } = (interior as any)({ kind: 'shop', name: 'Gun Range', era: 'modern', size, seed })
      const wall = (x: number, y: number) => tiles[y]?.[x] === undefined || tiles[y][x] === T.WALL
      tiles.forEach((row: number[], y: number) => row.forEach((t, x) => { if (t === T.DOOR) expect(!wall(x - 1, y) && !wall(x + 1, y) || !wall(x, y - 1) && !wall(x, y + 1) || y === tiles.length - 1, `range ${size} ${seed}: door ${x},${y}`).toBe(true) }))
    }
  })
})

describe('for a game seen from the side', () => {
  it('there is a way through every column of an alley and a street, and only of those', () => {
    for (const setting of ['alley', 'street'] as const) for (let seed = 1; seed < 7; seed++) {
      const region = makeRegion({ seed, era: 'nineties', setting, size: 'small' }), belt = beltOf(region), free = reachable(region.map, region.start.x, region.start.y)
      expect(belt).toHaveLength(region.map.width)
      belt.slice(4, -4).forEach(({ top, end }, i) => { let open = 0; for (let y = top; y < end; y++) if (free.has(y * region.map.width + i + 4)) open++; expect([setting, seed, i, open > 1]).toEqual([setting, seed, i, true]) })
    }
    expect(() => beltOf(makeRegion({ seed: 1, era: 'nineties' }))).toThrow('Only a street or an alley')
  })
  it('a room can leave furniture out, and stands otherwise as it did', () => {
    const ask = { kind: 'restaurant', name: 'Bar', size: 'medium', seed: 1 } as const, home = makeRegion({ seed: 1, era: 'nineties', setting: 'alley' })
    const [full, bare] = [ask, { ...ask, clear: ['table', 'chair'] }].map(place => placeAt(withPlace(home, { id: 'x', name: 'Bar', place }), 'x')!), kept = full.props.filter(p => !['table', 'chair'].includes(p.piece))
    expect(kept.length).toBeLessThan(full.props.length)
    expect(bare.props).toEqual(kept)
    expect(reachable(bare, bare.start.x, bare.start.y).size).toBeGreaterThan(reachable(full, full.start.x, full.start.y).size)
  })
})

describe('maps that are out', () => {
  // A game saves the seed and not the map. These are fingerprints of maps in 0.6.30. When one changes, players find another town in their save: put what is new behind an option.
  const PRINTS: Record<string, string> = {
    'rural modern': '08b570eb', 'rural west': '0b64d08e', 'rural cel': 'f027c93e', 'town modern': '8c852744', 'town west': 'e76a28d3',
    'town cel': '56d9b867', 'harbor modern': 'd04399e5', 'harbor west': '6b721f3a', 'harbor cel': 'd04399e5', 'industrial modern': '206c3a23',
    'industrial west': '1b3f7853', 'industrial cel': '206c3a23', 'factory modern': 'c76cf779', 'factory cel': 'c76cf779', 'camp modern': '1a279e74',
    'camp west': 'a570c877', 'camp cel': '5744396d', 'base modern': 'bbc0a369', 'base west': '1e805392', 'base cel': '417863cf',
    'battlefield modern': 'a2ad430b', 'battlefield west': 'a2ad430b', 'battlefield cel': 'a2ad430b', 'forest modern': 'b55e0ee3',
    'forest west': 'b55e0ee3', 'forest cel': 'b55e0ee3', 'jungle modern': '4906132a', 'jungle west': '4906132a', 'jungle cel': '4906132a',
    'downtown modern': '4f28cfd4', 'downtown west': 'c47f505d', 'downtown cel': '7e25ca00', 'city modern': '4f28cfd4', 'city west': 'c47f505d',
    'city cel': '7e25ca00', 'street modern': '1bd84edc', 'street west': '4dab712a', 'street cel': 'b54c3e1a', 'alley modern': '95b1cb36',
    'alley west': 'd340d0cf', 'alley cel': '212154be',
  }
  it('stay as they are, whatever the builders learn', () => {
    const now = Object.fromEntries(Object.keys(PRINTS).map(name => { const [setting, era] = name.split(' ') as [any, any], r = makeRegion({ seed: 40, era, setting, size: 'small', civic: ['police', 'fire'] })
      return [name, createHash('sha256').update(JSON.stringify([r.map.tiles, r.doors.map(d => [d.id, d.name]), r.start])).digest('hex').slice(0, 8)] }))
    expect(now).toEqual(PRINTS)
  })
  it('keeps every room as released, unless a game asks for fitted markers', () => {
    // A game names what it has claimed by the square of a marker. This is the fingerprint of the rooms in 0.6.33.
    const print = (markers?: 'fitted') => { const hash = createHash('sha256')
      for (const era of ['medieval', 'west', 'modern', 'future'] as const) { const region = makeRegion({ seed: 40, era, size: 'small', under: [] })
        for (const kind of ['home', 'hotel', 'prison', 'dungeon', 'sewer', 'cave'] as const) for (let seed = 1; seed <= 6; seed++) {
          const r = withPlace(region, { id: 'x', name: 'X', place: { kind, size: 'medium', seed, markers } })
          for (let level = 0; level < placeAt(r, 'x').levels; level++) { const m = placeAt(r, 'x', level); hash.update(JSON.stringify([m.tiles, m.spots, m.players, m.props])) }
        } }
      return hash.digest('hex').slice(0, 8) }
    expect(print()).toBe('712c681e')
    expect(print('fitted')).not.toBe('712c681e')
  }, 20_000) // Exhaustive fixture matrix on shared CI workers.
  it('get their police car at a paved street only when a game asks for it', () => {
    let moved = 0
    for (let seed = 1; seed <= 12; seed++) { const ask = { seed, era: 'nineties', setting: 'downtown', size: 'small', civic: ['police', 'fire'] } as RegionOptions, r = makeRegion({ ...ask, stations: 'kerb' }); expect(checkRegion(r)).toEqual([]); if (JSON.stringify(r.map.tiles) !== JSON.stringify(makeRegion(ask).map.tiles)) moved++ }
    expect(moved).toBeGreaterThan(3)
  })
})

describe('open land', () => {
  it('comes in every shape and size, with starts that reach each other and nothing built', () => {
    for (const [n, size] of TOWN_SHAPES.openland.sizes.entries()) {
      const i = n % 3, hills = TOWN_SHAPES.openland.hills[i], r = makeRegion({ seed: 11 + i, setting: 'openland', size, hills, terrain: TOWN_SHAPES.openland.terrains[i + 1], water: (['river', 'lake', 'coast'] as const)[i] } as RegionOptions)
      expect([r.doors.length, r.town.buildings.length, r.vehicles.length]).toEqual([0, 0, 0])
      const seen = reachable(r.map, r.start.x, r.start.y), starts = playerStarts(r, r.start)
      expect(starts.length).toBe(size === 'small' ? 4 : 8)
      for (const s of starts) { expect(seen.has(Math.floor(s.y) * r.map.width + Math.floor(s.x)), `${size} ${hills}`).toBe(true); expect(canBuildAt(r, s.x, s.y, 4, 4), `${size} ${hills}`).toBe(true) }
      expect(checkRegion(r)).toEqual([])
    }
    expect([makeRegion({ setting: 'openland', size: 'vast' }).map].map(m => [m.width, m.height])).toEqual([[408, 294]])
  })
  it('moves the ground of open land, and says which squares changed', () => {
    const r = makeRegion({ seed: 11, setting: 'openland', size: 'small', terrain: 'desert' }), at = (x: number, y: number) => groundAt(r.map, x, y), far = at(60, 60)
    const level = [[40, 30], [42, 30], [40, 32], [42, 32]].map(([x, y]) => [x!, y!, 1.5] as [number, number, number])
    expect(shapeAt(r, level)).toHaveLength(9) // the square itself and the eight round it
    expect([at(40.5, 30.5), at(41, 31), at(41.5, 31.5)].map(v => +v.toFixed(3))).toEqual([1.5, 1.5, 1.5])
    expect(at(60, 60)).toBe(far)
    expect(shapeAt(r, [[1e6, 2, 1], [40, 30, NaN]])).toEqual([])
    expect(shapeAt(makeRegion({ seed: 1 }), level)).toEqual([]) // a town has no ground to move
  })
  it('keeps its own sizes and its alien ground to itself', () => {
    expect(() => makeRegion({ setting: 'town', size: 'giant' })).toThrow('Unknown size: giant. Pick one of small')
    expect(() => makeRegion({ setting: 'forest', terrain: 'alien' })).toThrow('Unknown terrain')
    expect(() => makeRegion({ setting: 'openland', hills: 'flat' as 'hilly' })).toThrow('Unknown hills')
  })
  it('has cliffs you see over and fords you wade through', () => {
    const r = makeRegion({ seed: 4, setting: 'openland', water: 'river' }), find = (tile: number) => { const y = r.map.tiles.findIndex(row => row.includes(tile)); return { x: r.map.tiles[y].indexOf(tile), y } }
    const cliff = find(TILE.CLIFF), ford = find(TILE.FORD), water = find(TILE.WATER)
    expect([cliff, ford, water].map(c => walkable(r.map, c.x, c.y))).toEqual([false, true, false])
    expect([cliff, ford, water].map(c => textMap(r.map, { ...c, w: 1, h: 1 })[0])).toEqual(['=', '.', '~'])
    expect(waterAt(r.map, ford.x, ford.y)).toBeGreaterThan(0); expect(waterAt(r.map, water.x, water.y)).toBeGreaterThan(waterAt(r.map, ford.x, ford.y) - 0.01); expect(waterAt(r.map, r.start.x, r.start.y)).toBe(0)
  })
})

describe('destroying things', () => {
  const dice = (seed: number) => () => (seed = (seed * 1103515245 + 12345) % 2147483648) / 2147483648
  /** Hits a region in many places, and gives the calls. */
  const raze = (r: ReturnType<typeof makeRegion>, seed: number, n = 40) => { const rand = dice(seed), calls: [number, number, 'blast' | 'bulldoze'][] = []
    for (let k = 0; k < n; k++) { const car = r.vehicles[Math.floor(rand() * r.vehicles.length)], end = car && [Math.cos(car.turn) * car.long, Math.sin(car.turn) * car.long]
      // Anywhere, on the end of a car, or on the ground right beside that end.
      const at = k % 4 > 1 || !car ? [rand() * r.map.width, rand() * r.map.height] : k % 4 ? [car.x + end[0] * 0.4 - Math.sin(car.turn) * 1.2, car.y + end[1] * 0.4 + Math.cos(car.turn) * 1.2] : [car.x + end[0] * 0.4, car.y + end[1] * 0.4]
      const call = [at[0], at[1], k % 3 ? 'blast' : 'bulldoze'] as [number, number, 'blast' | 'bulldoze']; calls.push(call)
      const over = r.map.tiles.flatMap((row, y) => row.flatMap((tile, x) => tile === TILE.COVER && r.town.tiles[y >> 1][x >> 1] !== TILE.COVER ? [[x, y]] : [])), cars = [...r.vehicles]
      destroyAt(r, ...call)
      if (cars.every((v, i) => v === r.vehicles[i])) expect(over.filter(([x, y]) => r.map.tiles[y][x] !== TILE.COVER), 'a car that still stands is still in the way').toEqual([]) }
    return calls }
  it('leaves a map, doors and cars that fit what still stands', () => {
    let gone = 0, wrecks = 0
    for (const [i, setting] of (['town', 'downtown', 'city', 'street', 'alley', 'harbor', 'industrial', 'base', 'battlefield', 'openland'] as const).entries()) for (const [k, era] of (['modern', 'nineties', 'west', 'mainstreet', 'medieval', 'future'] as const).entries()) {
      const r = makeRegion({ seed: i * 6 + k, era, setting, warehouses: k === 0 }), doors = r.doors.length, cars = r.vehicles.length, name = `${era} ${setting}`
      raze(r, i * 100 + k + 1)
      gone += doors - r.doors.length; wrecks += cars - r.vehicles.length
      const { town, map } = r, land = !!map.land, closed = (x: number, y: number) => !land && town.buildings.some(b => !b.ruined && !b.gone && !b.hall && x >= b.x && x < b.x + b.w && y >= b.y && y < b.y + b.h)
      const odd = map.tiles.flatMap((row, y) => row.flatMap((tile, x) => {
        const own = town.tiles[y >> 1][x >> 1]
        if (closed(x >> 1, y >> 1)) return tile === TILE.WALL || tile === TILE.FENCE ? [] : [`${x},${y} in a house`]
        if (tile === own) return []
        // Only a car, a hoop or a net may cover ground that is something else.
        return tile === TILE.COVER && (town.parks?.length || r.vehicles.some(v => Math.hypot(v.x - x - 0.5, v.y - y - 0.5) < v.long / 2 + 1)) ? [] : [`${x},${y} is ${tile} on ${own}`]
      }))
      expect(odd, name).toEqual([])
      expect(r.vehicles, name).toEqual(town.tiles.flatMap((row, y) => row.flatMap((_, x) => vehicleAt(town, x, y) ?? [])))
      for (const d of r.doors) if (d.id[0] === 'b') expect(town.buildings[Number(d.id.slice(1))].ruined || town.buildings[Number(d.id.slice(1))].gone, name).toBeFalsy()
      expect(!!map.deck, name).toBe(town.buildings.some(b => b.hall?.walkways.length))
    }
    expect(gone).toBeGreaterThan(50); expect(wrecks).toBeGreaterThan(50)
  })
  it('comes out the same when the calls are repeated, and nothing is left over for a new game', () => {
    const ask = { seed: 21, era: 'nineties', setting: 'downtown' } as const, r = makeRegion(ask), calls = raze(r, 5), again = makeRegion(ask), whole = JSON.stringify(again)
    expect(whole).not.toBe(JSON.stringify(r))
    for (const c of calls) destroyAt(again, ...c)
    expect(JSON.stringify(again)).toBe(JSON.stringify(r))
    expect(JSON.stringify(makeRegion(ask))).toBe(whole)
  })
  it('leaves the hoops and nets of a park, which are always in the picture', () => {
    const r = [1, 2, 3, 4, 5, 6].map(seed => makeRegion({ seed, era: 'modern', setting: 'town', size: 'large' })).find(r => r.town.parks?.length)!, posts = r.town.parks!.flatMap(p => Array.from({ length: p.w * p.h * 4 }, (_, i) => [p.x * 2 + i % (p.w * 2), p.y * 2 + Math.floor(i / (p.w * 2))]))
      .filter(([x, y]) => r.map.tiles[y][x] === TILE.COVER && r.town.tiles[y >> 1][x >> 1] !== TILE.COVER)
    expect(posts.length).toBeGreaterThan(1)
    for (const [x, y] of posts) { destroyAt(r, x, y); expect([r.map.tiles[y][x], r.town.tiles[y >> 1][x >> 1]]).toEqual([TILE.COVER, TILE.CRATER]) }
  })
  it('builds one building at a time, clear of cars and doors, and takes it away without a trace', () => {
    const KINDS = ['barracks', 'tent', 'command', 'motorpool', 'factory', 'refinery', 'lab', 'power', 'turret', 'tower', 'keep', 'gate', 'wall', 'fence', 'sandbags'] as const
    let put = 0, refused = 0
    for (const ask of [{ setting: 'openland', size: 'large', seed: 3 }, { setting: 'town', era: 'modern', size: 'large', seed: 4 }, { setting: 'battlefield', seed: 5 }] as const) {
      const r = makeRegion(ask), before = JSON.stringify([r.map.tiles, r.town.tiles, r.doors]), calls: Parameters<typeof buildAt> extends [unknown, ...infer A] ? A[] : never = []
      let n = 0
      for (let y = 1; y < r.map.height; y += 5) for (let x = 1; x < r.map.width; x += 7) {
        const kind = KINDS[n++ % KINDS.length], facing = (n % 4) as 0 | 1 | 2 | 3, was = r.map.tiles.map(row => [...row]), fits = canPlaceAt(r, x, y, kind, facing), squares = buildAt(r, x, y, kind, { facing, team: n % 8, seed: n })
        expect(squares.length > 0, `${ask.setting} ${kind} ${x},${y}`).toBe(fits)
        if (!fits) { refused++; expect(r.map.tiles).toEqual(was); continue }
        put++; calls.push([x, y, kind, { facing, team: n % 8, seed: n }])
        for (const [i, j] of squares) for (const [u, v] of [[0, 0], [1, 0], [0, 1], [1, 1]]) {
          expect(was[j * 2 + v][i * 2 + u]).toBe(TILE.GRASS); expect(r.map.tiles[j * 2 + v][i * 2 + u]).toBe(r.town.tiles[j][i])
          for (const d of r.doors) expect(Math.floor(d.spot.x) === i * 2 + u && Math.floor(d.spot.y) === j * 2 + v, 'on a way out').toBe(false)
        }
      }
      const again = makeRegion(ask); for (const c of calls) buildAt(again, ...c)
      expect(JSON.stringify(again)).toBe(JSON.stringify(r))
      for (const b of [...r.town.placed!]) expect(destroyAt(r, b.x * 2, b.y * 2, 'bulldoze').length).toBe(b.w * b.h)
      expect(JSON.stringify([r.map.tiles, r.town.tiles, r.doors])).toBe(before)
    }
    expect(put).toBeGreaterThan(100); expect(refused).toBeGreaterThan(100)
    const r = makeRegion({ setting: 'openland', seed: 3 }), g = r.start, at = Array.from({ length: 400 }, (_, n) => [g.x - 20 + (n % 20) * 2, g.y - 20 + Math.floor(n / 20) * 2] as const).find(([x, y]) => canPlaceAt(r, x, y, 'gate'))!
    buildAt(r, ...at, 'gate'); const mid = [at[0] + 2, at[1]] as const
    expect(walkable(r.map, ...mid)).toBe(false); expect(updateAt(r, ...mid, { open: true }).length).toBe(4); expect(walkable(r.map, ...mid)).toBe(true)
    expect(buildAt(r, -4, 2, 'tent')).toEqual([]); expect(updateAt(r, 0, 0, { stage: 1 })).toEqual([])
  }, 20_000) // Exhaustive fixture matrix on shared CI workers.
  it('tells where a building stands, which way it faces and where its units come out', () => {
    const r = makeRegion({ setting: 'openland', size: 'large', bases: 'large', seed: 3 }), STEP = [[0, 1], [1, 0], [0, -1], [-1, 0]]
    for (const facing of [0, 1, 2, 3] as const) {
      const [w, h] = buildSize('barracks', facing); expect([w, h]).toEqual(facing % 2 ? [8, 14] : [14, 8])
      const at = playerStarts(r, r.start).flatMap(s => Array.from({ length: 625 }, (_, n) => [s.x - 25 + (n % 25) * 2, s.y - 25 + Math.floor(n / 25) * 2] as const)).find(([x, y]) => canPlaceAt(r, x, y, 'barracks', facing))!
      expect(buildAt(r, ...at, 'barracks', { facing, team: 2, stage: 0.5 }).length * 4).toBe(w * h)
      const b = builtAt(r, at[0] + 4, at[1] + 4)!, out = b.exit!
      expect(b).toMatchObject({ kind: 'barracks', x: at[0] & ~1, y: at[1] & ~1, w, h, facing, team: 2, stage: 0.5 })
      // The way out is free, right in front of the wall, and leads away from it.
      const [dx, dy] = STEP[facing]; expect(out.turn).toBe(facing); expect(walkable(r.map, out.x, out.y)).toBe(true); expect(walkable(r.map, out.x - dx * 2, out.y - dy * 2)).toBe(false)
      expect(canBuildAt(r, out.x - 1, out.y - 1, 2, 2)).toBe(false)
      const side = [{ x: b.x - 1, y: b.y + h / 2 }, { x: b.x + w + 1, y: b.y + h / 2 }] as const; expect(canSee(r.map, ...side)).toBe(false)
      destroyAt(r, ...at); expect(builtAt(r, ...at)).toMatchObject({ ruined: true }); expect(updateAt(r, ...at, { team: 1 })).toEqual([])
      destroyAt(r, ...at, 'bulldoze'); expect(builtAt(r, ...at)).toBe(null)
    }
    // More level ground around each start is what `bases` is for.
    const room = (bases?: 'large') => [1, 2, 3, 4].map(seed => { const land = makeRegion({ setting: 'openland', seed, bases }), s = land.start; let n = 0; for (let y = -24; y < 24; y += 2) for (let x = -24; x < 24; x += 2) n += +canPlaceAt(land, s.x + x, s.y + y, 'factory'); return n }).reduce((a, b) => a + b)
    expect(room('large')).toBeGreaterThan(room() * 1.5)
    expect(() => makeRegion({ setting: 'openland', bases: 'huge' as never })).toThrow(/bases/)
  })
  it('keeps the size of every kind, because a save repeats the calls', () => {
    expect(Object.fromEntries(TOWN_SHAPES.buildable.map(k => [k, buildSize(k).join('x')]))).toEqual({ barracks: '14x8', tent: '6x8', command: '12x10', motorpool: '16x16', factory: '16x12', refinery: '18x14', lab: '12x12', power: '14x12',
      turret: '4x4', tower: '6x6', keep: '14x14', gate: '8x2', wall: '2x2', fence: '2x2', sandbags: '2x2', road: '2x2', bridge: '2x2' })
    const flat = () => { const r = makeRegion({ setting: 'openland', size: 'small', seed: 1 }); for (const rows of [r.town.tiles, r.map.tiles]) for (const row of rows) row.fill(TILE.GRASS); for (const row of r.town.openland!.heights) row.fill(0); return r }
    const doors = Object.fromEntries(TOWN_SHAPES.buildable.filter(k => k !== 'bridge').map(k => { // a bridge needs water
      const r = flat(); buildAt(r, 20, 20, k); const b = builtAt(r, 20, 20)!; return [k, b.exit ? [b.exit.x - 20, b.exit.y - 20].join() : '-'] }))
    expect(doors).toEqual({ barracks: '7,9', tent: '3,9', command: '5,11', motorpool: '7,7', factory: '11,13', refinery: '3,15', lab: '5,13', power: '9,13', turret: '-', tower: '-', keep: '7,15', gate: '-', wall: '-', fence: '-', sandbags: '-', road: '-' })
  })
  it('asks what fits quickly, because a computer player asks thousands of times', () => {
    const r = makeRegion({ setting: 'openland', size: 'vast', seed: 3 }), t = performance.now()
    for (let n = 0; n < 5000; n++) canPlaceAt(r, 20 + (n % 100) * 3, 20 + Math.floor(n / 100) * 4, 'barracks')
    expect(performance.now() - t).toBeLessThan(2000) // about 40 ms alone. Reading the whole map for each took 11 seconds
  })
  it('takes a house with its door, and its ground can be built on once it is cleared', () => {
    const r = makeRegion({ seed: 5, era: 'west' }), door = r.doors.find(d => d.name === 'Saloon')!, house = r.town.buildings[Number(door.id.slice(1))], at = [house.x * 2 + 2, house.y * 2 + 2] as const
    expect(canBuildAt(r, ...at, 4, 4)).toBe(false)
    expect(destroyAt(r, ...at).length).toBe(house.w * house.h)
    expect(enterPlace(r, door.id)).toBe(null); expect(walkable(r.map, ...at)).toBe(true); expect(canBuildAt(r, ...at, 4, 4)).toBe(false)
    expect(safeSpot(r, { door: door.id, level: 0, x: 3, y: 3, turn: 0 })).toEqual(r.start)
    destroyAt(r, ...at, 'bulldoze')
    expect(canBuildAt(r, ...at, 4, 4)).toBe(true)
    r.map.tiles[at[1]][at[0]] = TILE.WALL // the game builds there
    expect(canBuildAt(r, ...at, 4, 4)).toBe(false)
    expect([canBuildAt(r, -1, 0), canBuildAt(r, NaN, 0), canBuildAt(r, 4, 4, 0, 1)]).toEqual([false, false, false])
    expect([destroyAt(r, -5, 2), destroyAt(r, NaN, NaN), destroyAt(r, 1e6, 1e6)]).toEqual([[], [], []])
    const mine = r.doors.find(d => d.hatch)!
    expect(canBuildAt(r, mine.spot.x - 1, mine.spot.y - 1, 2, 2), 'on the way down').toBe(false)
  })
})

describe('a dungeon with locks, secrets and traps', () => {
  const home = makeRegion({ seed: 40, era: 'modern', size: 'small', under: [] })
  const ask: PlaceAsk = { kind: 'dungeon', size: 'small', seed: 7, floors: 3, rooms: 5, enemies: 9, locks: 2, traps: 4, secret: true }
  const make = () => withPlace(home, { id: 'x', name: 'Vault', place: ask })
  const at = (x: number, y: number, level = 0) => ({ door: 'x', level, x: x + 0.5, y: y + 0.5 })
  const beside = (map: ReturnType<typeof placeAt>, e: { x: number; y: number }) => [[0, 1], [1, 0], [0, -1], [-1, 0]].map(([a, b]) => ({ x: e.x + a + 0.5, y: e.y + b + 0.5 })).filter(p => walkable(map, p.x, p.y))
  it('has what was asked for on every floor, and keeps it behind closed doors', () => {
    const r = make()
    expect(checkRegion(r)).toEqual([])
    for (let level = 0; level < 3; level++) {
      const map = placeAt(r, 'x', level)
      expect([map.levels, map.spots.filter(s => s.type === 'enemy').length]).toEqual([3, 9])
      expect(map.events!.filter(e => e.type === 'lock').length).toBe(2)
      expect(map.events!.filter(e => e.type === 'trap').length).toBe(4)
      expect(map.rooms.filter(room => room.secret).length).toBe(1)
    }
  })
  it('stops you at a locked door until the key is taken', () => {
    const r = make(), map = placeAt(r, 'x'), lock = map.events!.find(e => e.type === 'lock')!, key = map.events!.find(e => e.type === 'key')!
    const things = thingsIn(r, { door: 'x', level: 0 }), spots = spread(map, map.start, 9)
    expect(walkable(map, lock.x, lock.y)).toBe(false)
    expect(journey(r, at(...map.players[0]), at(lock.x, lock.y))).toEqual([])
    expect(textMap(map, { x: lock.x, y: lock.y, w: 1, h: 1 })).toEqual(['#'])
    expect(interact(map, at(key.x, key.y))).toBe(key)
    expect(walkable(map, lock.x, lock.y)).toBe(true)
    expect(walkWay(map, map.start, at(lock.x, lock.y)).length).toBeGreaterThan(0)
    expect([thingsIn(r, { door: 'x', level: 0 }), spread(map, map.start, 9)]).toEqual([things, spots]) // nothing moves when a door opens
  })
  it('hides a room until somebody searches beside its wall', () => {
    const r = make(), map = placeAt(r, 'x')
    interact(map, at(map.events!.find(e => e.type === 'key')!.x, map.events!.find(e => e.type === 'key')!.y))
    const [door, from] = map.events!.filter(e => e.type === 'secret').flatMap(e => beside(map, e).map(p => [e, p] as const))[0]
    expect(walkable(map, door.x, door.y)).toBe(false)
    expect(interact(map, from)).toBeNull() // walking past finds nothing
    expect(interact(map, from, true)).toBe(door)
    expect(walkable(map, door.x, door.y)).toBe(true)
  })
  it('springs a trap once', () => {
    const map = placeAt(make(), 'x'), trap = map.events!.find(e => e.type === 'trap')!
    expect(interact(map, at(trap.x, trap.y))).toBe(trap)
    expect(interact(map, at(trap.x, trap.y))).toBeNull()
  })
  it('walks a route over three floors by the stairs', () => {
    const r = make(), ends = [0, 2].map(level => { const map = placeAt(r, 'x', level), key = map.events!.find(e => e.type === 'key')!; interact(map, at(key.x, key.y, level)); return at(...map.players[0], level) })
    interact(placeAt(r, 'x', 1), at(placeAt(r, 'x', 1).events!.find(e => e.type === 'key')!.x, placeAt(r, 'x', 1).events!.find(e => e.type === 'key')!.y, 1))
    const way = journey(r, ends[0], ends[1])
    expect([way[0].level, way[way.length - 1].level]).toEqual([0, 2])
    way.slice(1).forEach((step, i) => {
      const last = way[i]
      if (step.level === last.level) expect(Math.abs(step.x - last.x) + Math.abs(step.y - last.y)).toBe(1)
      else expect(takeExit(r, { ...last, turn: 0 }, step.level)).toMatchObject({ level: step.level, x: step.x, y: step.y })
    })
  })
  it('comes back from a save as it was left', () => {
    const r = make(), map = placeAt(r, 'x', 1), key = map.events!.find(e => e.type === 'key')!, trap = map.events!.find(e => e.type === 'trap')!
    interact(map, at(key.x, key.y, 1)); interact(map, at(trap.x, trap.y, 1))
    const save = JSON.parse(JSON.stringify(eventsUsed(r))), again = make()
    expect(save.length).toBe(4) // the key, its two locks and the trap
    expect(eventsUsed(again)).toEqual([])
    restoreEvents(again, save)
    expect(eventsUsed(again)).toEqual(save)
    expect(placeAt(again, 'x', 1)).toEqual(map)
    expect(placeAt(withPlace(again, { id: 'y', name: 'Y', place: { kind: 'shop', size: 'small', seed: 1 } }), 'x', 1)).toBe(placeAt(again, 'x', 1))
    expect(() => restoreEvents(again, ['x/1/door/1/1'])).toThrow('Not a list')
    expect(() => restoreEvents(again, 'x')).toThrow('Not a list')
  })
  it('is read from an edited file, and a broken file is refused', () => {
    const r = make(), floors = [0, 1, 2].map(level => ({ ...placeAt(r, 'x', level), surface: 'ice' }))
    const file = JSON.stringify({ format: 'indoors', version: 1, floors })
    const read = withPlace(home, { id: 'f', name: 'From a file', floors: readPlace(file) })
    expect([placeAt(read, 'f', 2).tiles, placeAt(read, 'f').look]).toEqual([placeAt(r, 'x', 2).tiles, 'ice'])
    expect(checkRegion(read)).toEqual([])
    expect(() => placeAt(read, 'f', 3)).toThrow('has no floor 3')
    expect(() => readPlace('{')).toThrow()
    expect(() => readPlace('{"floors":[]}')).toThrow('Unsupported file version')
    expect(() => readPlace(file.replace('"version":1', '"version":2'))).toThrow('Unsupported file version')
    expect(() => readPlace(JSON.stringify({ ...floors[0], tiles: [[1]] }))).toThrow('Invalid')
    const upper = readPlace(JSON.stringify(floors[2])) // one upper floor reads, but cannot be played alone
    expect(upper[0].level).toBe(2)
    expect(() => withPlace(home, { id: 'f', name: 'F', floors: upper })).toThrow('all its floors')
  })
  it('says what is wrong with an ask', () => {
    for (const [more, says] of [[{ kind: 'shop', locks: 1 }, 'Only a dungeon'], [{ floors: 6 }, 'from 1 to 5'], [{ rooms: 8 }, 'from 5 to 7'], [{ entrance: 'N' }, 'no entrance'], [{ markers: 'x' }, 'Unknown markers']] as [object, string][])
      expect(() => withPlace(home, { id: 'x', name: 'X', place: { ...ask, secret: undefined, ...more } as PlaceAsk })).toThrow(says)
  })
})

describe('a route up to the catwalk', () => {
  it('is 59 moves to the first guard, on either lane of the stairs, however the building is turned', () => {
    const home = makeRegion({ seed: 40, era: 'modern', size: 'small', under: [] })
    for (const entrance of [undefined, 'W', 'N', 'E'] as const) {
      const r = withPlace(home, { id: 'x', name: 'Plant', place: { kind: 'factory', size: 'medium', seed: 7, entrance } }), map = placeAt(r, 'x'), deck = map.deck!
      const from = { door: 'x', level: 0, x: map.players[0][0] + 0.5, y: map.players[0][1] + 0.5 }, guard = deck.spots.find(s => s.type === 'guard')!
      const up = { door: 'x', level: 0, x: guard.x + 0.5, y: guard.y + 0.5, z: deck.height }
      expect(journey(r, from, up).length - 1).toBe(59)
      expect(journey(r, up, from).length - 1).toBe(59)
      const flight = deck.stairs[0], [dx, dy] = flight.turn % 2 ? [0, 1] : [1, 0]
      for (const lane of [0, 1]) {
        const foot = { ...from, x: flight.foot.x + dx * lane + 0.5, y: flight.foot.y + dy * lane + 0.5 }, head = { ...up, x: flight.head.x + dx * lane + 0.5, y: flight.head.y + dy * lane + 0.5 }
        for (const [a, b] of [[foot, head], [head, foot]]) expect(journey(r, a, b).length).toBe(2)
      }
    }
  })
})
