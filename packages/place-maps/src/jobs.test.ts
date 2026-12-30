import { describe, expect, it } from 'vitest'
import { dice, entryOf, farSquare, makeJobs, nextStep, openSquares, shoppersAt, shopRounds, streetRounds, walkersAt, wallSquares } from './jobs.js'
import { checkRegion, doorOf, makeRegion, mapAt, placeAt, takeExit, thingsIn, TILE, walkable, type Spot } from './places.js'

const home = makeRegion({ seed: 5, era: 'west', size: 'small' })
const jobs = makeJobs({
  sorts: {
    mine: { names: ['Lost Vein', 'Long Dark'], ask: () => ({ kind: 'dungeon', size: 'small' }) },
    den: { names: ['Old Post'], ask: d => ({ kind: d.pick(['hotel', 'office'] as const), size: 'medium', light: 'candle' }), floors: j => j.danger > 2 ? 2 : 1 },
    town: { names: ['Red Hollow'], ask: () => ({ setting: 'rural' }), town: true, inside: d => d.name === 'Bank' },
  },
  write: (job, d) => ({ goal: d.pick(['Clear', 'Search']) + ' ' + job.name, pay: 10 * job.danger }),
})

describe('jobs that make their own level', () => {
  it('builds the same job, place and heart from three saved values', () => {
    for (const saved of [{ seed: 9, sort: 'mine', danger: 1 }, { seed: 9, sort: 'den', danger: 4 }, { seed: 9, sort: 'town', danger: 2 }]) {
      const again = makeJobs({ sorts: { mine: { names: ['Lost Vein', 'Long Dark'], ask: () => ({ kind: 'dungeon', size: 'small' }) }, den: { names: ['Old Post'], ask: d => ({ kind: d.pick(['hotel', 'office'] as const), size: 'medium', light: 'candle' }), floors: j => j.danger > 2 ? 2 : 1 }, town: { names: ['Red Hollow'], ask: () => ({ setting: 'rural' }), town: true, inside: d => d.name === 'Bank' } }, write: (job, d) => ({ goal: d.pick(['Clear', 'Search']) + ' ' + job.name, pay: 10 * job.danger }) })
      const kept = JSON.parse(JSON.stringify(saved)), region = jobs.region(saved, home), other = again.region(kept, home)
      expect(again.job(kept)).toEqual(jobs.job(saved))
      expect(other.map.tiles).toEqual(region.map.tiles)
      expect(again.heart(kept, other)).toEqual(jobs.heart(saved, region))
      // Asked every frame, it is the same object, so a view does not build it again.
      expect(jobs.region(saved, home)).toBe(region)
    }
  })
  it('can always be walked to the heart, for many jobs in a row', () => {
    const seen = new Set<string>()
    for (let done = 0; done < 24; done++) for (const job of jobs.board(77, done)) {
      const region = jobs.region(job, home), heart = jobs.heart(job, region), map = placeAt(region, heart.door!, heart.level)
      seen.add(job.sort); expect(jobs.valid({ seed: job.seed, sort: job.sort, danger: job.danger })).toBe(true)
      expect(job.goal).toContain(job.name)
      expect(walkable(map, heart.x, heart.y), job.id).toBe(true)
      if (job.sort === 'den') expect(heart.level).toBeLessThan(job.danger > 2 ? 2 : 1)
      // Follow the marker from the street, one step at a time.
      let at: Spot = { ...region.start }
      for (let i = 0; i < 6 && !(at.door === heart.door && at.level === heart.level); i++) {
        const next = nextStep(region, at, heart)!, thing = thingsIn(region, at).find(t => t.x === next.x && t.y === next.y)!
        at = at.door === null ? entryOf(region, thing.id)! : takeExit(region, at, thing.to!)
      }
      expect([at.door, at.level]).toEqual([heart.door, heart.level])
      expect(nextStep(region, at, heart)).toEqual({ x: heart.x, y: heart.y })
    }
    expect(seen.size).toBe(3)
  })
  it('puts a goal that is outside at the far end of a street or an alley', () => {
    const fights = makeJobs({ sorts: { street: { names: ['Long Row'], ask: d => ({ setting: d.pick(['street', 'alley'] as const) }), town: true, outside: true } }, write: () => ({}) })
    for (let seed = 1; seed <= 12; seed++) {
      const saved = { seed, sort: 'street', danger: 1 }, region = fights.region(saved, home), heart = fights.heart(saved, region)
      expect([heart.door, heart.level, walkable(region.map, heart.x, heart.y)]).toEqual([null, 0, true])
      expect(Math.abs(heart.x - region.start.x), `seed ${seed}`).toBeGreaterThan(region.map.width * 0.6)
      expect(nextStep(region, region.start, heart)).toEqual({ x: heart.x, y: heart.y })
      // From inside a house, the marker leads out first.
      const door = region.doors.find(d => d.place)!, inside = entryOf(region, door.id)!, out = thingsIn(region, inside).find(t => t.to === 'out')!
      expect(nextStep(region, inside, heart)).toEqual({ x: out.x, y: out.y })
    }
  })
  it('changes the board after each job and gets harder, up to a limit', () => {
    const danger = Array.from({ length: 14 }, (_, n) => jobs.board(3, n).map(j => j.danger))
    expect(danger[0]).toEqual([1, 1, 2]); expect(danger[13]).toEqual([5, 5, 5])
    expect(new Set(Array.from({ length: 14 }, (_, n) => jobs.board(3, n)[0].id)).size).toBe(14)
    expect(jobs.board(3, 0, 5)).toHaveLength(5)
  })
  it.each([null, 7, {}, { seed: -1, sort: 'mine', danger: 1 }, { seed: 1.5, sort: 'mine', danger: 1 }, { seed: 1, sort: 'constructor', danger: 1 }, { seed: 1, sort: 'mine', danger: 6 }, { seed: 1, sort: 'mine', danger: 0 }])('refuses %j from a save', saved => { expect(jobs.valid(saved)).toBe(false) })
  it('names a sort that does not exist', () => { expect(() => jobs.job({ seed: 1, sort: 'moon', danger: 1 })).toThrow('Unknown sort of job: moon. Pick one of mine, den, town') })
  it('leads out of the wrong place first, floor by floor', () => {
    const region = jobs.region({ seed: 9, sort: 'mine', danger: 1 }, home), id = 'job-9-mine', below = thingsIn(region, { door: id, level: 1 })
    const up = below.find(t => t.to === 0)!, out = thingsIn(region, { door: id, level: 0 }).find(t => t.to === 'out')!, bank = home.doors.find(d => d.name === 'Bank')!
    expect(nextStep(region, { door: id, level: 1 }, { door: bank.id })).toEqual({ x: up.x, y: up.y })
    expect(nextStep(region, { door: id, level: 0 }, { door: null, x: 3, y: 4 })).toEqual({ x: out.x, y: out.y })
    expect(nextStep(region, { door: null, level: 0 }, { door: null, x: 3, y: 4 })).toEqual({ x: 3, y: 4 })
    expect(nextStep(region, { door: null, level: 0 }, { door: 'nowhere' })).toBeNull()
  })
  it('leaves the home region sound', () => { expect(checkRegion(jobs.region({ seed: 9, sort: 'den', danger: 4 }, home))).toEqual([]) })
})

describe('people with something to do', () => {
  const store = home.doors.find(d => d.name === 'General Store')!, map = placeAt(home, store.id), keeper = thingsIn(home, { door: store.id, level: 0 }).find(t => t.kind === 'keeper')!
  it('shop: they come in, browse, pay facing the keeper, and leave as somebody else comes', () => {
    const rounds = shopRounds(map, keeper), paid = new Set<string>(), visits = new Set<number>()
    expect(rounds).toHaveLength(2)
    for (let t = 0; t < 900; t += 0.5) {
      const now = shoppersAt(rounds, t)
      expect(new Set(now.map(s => s.id)).size).toBe(now.length)
      for (const s of now) {
        expect(walkable(map, s.x, s.y), `${s.x},${s.y}`).toBe(true); visits.add(s.visit)
        if (s.paying) { paid.add(s.id); expect(Math.cos(s.yaw! - Math.atan2(keeper.y - s.y, keeper.x - s.x))).toBeGreaterThan(0.99) }
        if (s.leaving) expect(paid.has(s.id) || t < rounds[0].long).toBe(true)
      }
    }
    expect(visits.size).toBeGreaterThan(8); expect(paid.size).toBeGreaterThan(8)
    expect(shopRounds(map, keeper, 4)).toHaveLength(4)
  })
  it('street: they walk from door to door and skip the ones they should', () => {
    const skip = doorOf(home, store.id)!, rounds = streetRounds(home, 8, d => d.id === skip.id)
    expect(rounds).toHaveLength(8)
    for (let t = 0; t < 300; t += 3) for (const w of walkersAt(rounds, t)) expect(walkable(home.map, w.x, w.y)).toBe(true)
    expect(rounds.flatMap(r => r.legs).some(l => l.stop >= 0 && l.way[0].x === skip.spot.x && l.way[0].y === skip.spot.y)).toBe(false)
    expect(streetRounds({ ...home, doors: [] })).toEqual([])
  })
})

it('never starts anyone inside a parked vehicle or on the closed edge of the map', () => {
  // Without care these seeds do: 29 has a car on the first square, and the free one next to it is on the edge.
  for (const era of ['nineties', 'modern', 'west'] as const) for (let seed = 24; seed < 34; seed++) {
    const { start, vehicles, map } = makeRegion({ seed, era, size: 'small', vehicles: 1 })
    expect(vehicles.every(v => { const c = Math.abs(Math.cos(v.turn)) > 0.5, w = (c ? v.long : v.wide) / 2, h = (c ? v.wide : v.long) / 2; return Math.abs(v.x - start.x) > w + 0.5 || Math.abs(v.y - start.y) > h + 0.5 }), era + seed).toBe(true)
    expect(start.x > 1 && start.y > 1 && start.x < map.width - 1 && start.y < map.height - 1 && walkable(map, start.x, start.y)).toBe(true)
  }
})

it('finds squares for a board and for a boss', () => {
  const at = home.doors.find(d => d.name === 'Sheriff')!, map = placeAt(home, at.id), from = { x: map.start.x + 0.5, y: map.start.y + 0.5 }
  const open = openSquares(map, from), walls = wallSquares(map, from)
  expect(open[0]).toEqual(from); expect(walls.length).toBeGreaterThan(3)
  for (const w of walls) expect([walkable(map, w.x, w.y), map.tiles[Math.floor(w.y) - 1][Math.floor(w.x)]]).toEqual([true, TILE.WALL])
  const near = farSquare(home.map, home.start, 10), far = farSquare(home.map, home.start, 90), away = (p: { x: number; y: number }) => Math.hypot(p.x - home.start.x, p.y - home.start.y)
  expect(away(near)).toBeLessThan(18); expect(away(far)).toBeGreaterThan(away(near))
  expect(walkable(mapAt(home, home.start), far.x, far.y)).toBe(true)
  expect([dice(4).next(), dice(4).next()]).toEqual([dice(4).next(), dice(4).next()])
})
