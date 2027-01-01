import { existsSync, readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { pathToFileURL } from 'node:url'
import { beforeAll, expect, test, vi } from 'vitest'
import { sdkCommand } from '../cli/main.js'
import { createRuntime } from '../runtime/index.js'
import * as fps from '../fps/index.js'
import * as places from '../places/index.js'
// @ts-expect-error plain JavaScript, shared with the browser playthrough
import { keys, player } from '../../tools/sdk/playthroughs/city-tps.mjs'
import { tmpTestDir } from './tmp-test-dir.js'

vi.setConfig({ testTimeout: 60_000, hookTimeout: 60_000 }) // Whole games are played here.

let R: any, C: any, D: any, manifest: any, load: (file: string) => Promise<any>
beforeAll(async () => {
  const dir = join(tmpTestDir('sdk-sublevel-'), 'game')
  sdkCommand(['new', 'sublevel-check', dir, '--starter', 'city-tps'], process.cwd())
  writeFileSync(join(dir, 'package.json'), '{"type":"module"}')
  manifest = JSON.parse(readFileSync(join(dir, 'game.manifest.json'), 'utf8'))
  load = file => import(pathToFileURL(join(dir, file)).href)
  ;[R, C, D] = await Promise.all(['rules.js', 'pager.js', 'data.js'].map(load))
})
const send = (s: any, type: string, args: unknown = null) => R.night.step(s, [{ type, args }])
const begin = (seed = 1, mode = 'normal', free = false) => send(R.night.init(seed), 'start', { mode, free })
const STILL = [0, 0, 0, 0, 0, -1, 0], USE = [0, 0, 0, 0, 4, -1, 0], ROLL = [0, 100, 0, 0, 64, -1, 0]
/** What a scripted player does now, as the command the screen would send. */
function hand(s: any, memo: any, style?: string) {
  const o = player(fps, R, s.run, memo, style)
  return o.take !== null ? { type: 'take', args: { index: o.take } } : o.buy ? { type: 'buy', args: o.buy } : { type: 'go', args: keys(o, s.run.fps.player.yaw, R.GUN_LIST, 1) }
}
const play = (s: any, memo: any, until: (s: any) => boolean, most = 70000, style?: string) => { for (let i = 0; i < most && !until(s); i++) s = R.night.step(s, [hand(s, memo, style)]); return s }
const stand = (s: any, at: { x: number; y: number }) => { Object.assign(s.run.fps.player, { x: at.x, y: at.y }); return s }
/** Walks through a door by standing at it and pressing the button. */
const enter = (s: any, name: string) => send(stand(s, R.doorNamed(name).spot), 'go', USE)
const cash = (s: any) => s.run.fps.player.ammo.cash
const shotAt = (s: any, damage: number, off = 0.5) => { const p = s.run.fps.player; s.run.fps.shots = [{ x: p.x + off, y: p.y, z: 1, vx: -0.2, vy: 0, vz: 0, by: 'trooper', mine: false, damage, splash: 0, life: 60 }]; return s }

test('every place of the story can be walked to, and everyone it names is really there', () => {
  for (const name of ['Video Rental', 'Mall', 'Arcade', 'Coffee Shop', 'City Hall', 'Police', 'Sewer', 'Sealed Laboratory']) expect(R.doorNamed(name)?.place, name).toBeTruthy()
  expect(places.checkRegion(R.home)).toEqual([])
  const on = (map: any, p: any) => places.reachable(map, map.start.x, map.start.y).has(Math.floor(p.y) * map.width + Math.floor(p.x))
  const streets = places.reachable(R.home.map, R.home.start.x, R.home.start.y)
  for (const spot of [R.vanSpot, R.PHONE]) expect(streets.has(Math.floor(spot.y) * R.home.map.width + Math.floor(spot.x))).toBe(true)
  expect(on(places.placeAt(R.home, R.doorNamed('Sewer').id), R.SWITCH)).toBe(true)
  for (const [name, floors] of Object.entries<string[][]>(D.GANGS)) floors.forEach((gang, level) => {
    const door = R.doorNamed(name), map: any = places.mapAt(R.home, { door: door?.id ?? null, level })
    const from = door ? { x: map.start.x + 0.5, y: map.start.y + 0.5 } : R.doorNamed(name === 'street2' ? 'City Hall' : 'Sewer').spot
    expect([name, level, places.spread(map, from, gang.length, door ? 4.5 : 9).length]).toEqual([name, level, gang.length])
  })
})

/** One whole game by a practised player, and how often those who can hide shot from cover. Two tests look at it, so it is played once. */
let whole: { s: any; ticks: number; shots: number; hidden: number } | undefined
const practised = () => {
  if (whole) return { ...whole, s: structuredClone(whole.s) }
  let ticks = 0, shots = 0, hidden = 0, s = begin(1); const memo: any = { seed: 1 }
  for (; ticks < 70000 && !s.run.over; ticks++) {
    s = R.night.step(s, [hand(s, memo)])
    for (const e of s.run.fps.events) if (e.type === 'attack' && ['trooper', 'grenadier', 'captain'].includes(e.kind)) { shots++; if (s.run.fps.foes.find((f: any) => f.id === e.foe)?.spot) hidden++ }
  }
  whole = { s: structuredClone(s), ticks, shots, hidden }
  return { ...whole, s }
}

test('a practised player finishes on Normal, and the same inputs give the same game', () => {
  const { s } = practised()
  expect(s.run.over).toBe('won')
  expect(s.run.t / 3600).toBeGreaterThan(8); expect(s.run.t / 3600).toBeLessThan(18)
  expect(s.run.falls).toBeLessThanOrEqual(3)
  expect(R.stars(s.run)).toBe(3)
  expect(s.best.normal).toBe(s.run.t)
  const after = send(s, 'stay')
  expect([after.run.over, after.run.step, R.goal(after.run).text]).toEqual([null, 5, 'Take a job from the pay phone'])
  const tape = (n: number) => { let q = begin(9); const memo = { seed: 2 }; for (let i = 0; i < n; i++) q = R.night.step(q, [hand(q, memo)]); return q }
  expect(tape(4000)).toEqual(tape(4000))
}, 120000)

test('a roll is quick, nothing hurts at its start, walls stop it, and it needs a rest', () => {
  let s = begin(2), p = s.run.fps.player
  const from = { x: p.x, y: p.y }
  let walk = begin(2); for (let i = 0; i < D.ROLL.ticks; i++) walk = send(walk, 'go', [0, 100, 0, 0, 0, -1, 0])
  // A shot that lands early in the roll goes past. The same shot hurts a player who stands still, and late in the roll too.
  const hit = (at: number, roll: boolean) => { let q = begin(2); for (let i = 0; i <= at + 3; i++) { if (i === at) shotAt(q, 20); q = send(q, 'go', i === 0 && roll ? ROLL : STILL) } return q.run.fps.player.hp }
  expect([hit(1, false), hit(1, true), hit(D.ROLL.safe + 1, true)]).toEqual([80, 100, 80])
  s = send(s, 'go', ROLL)
  expect([s.run.fps.player.dash.left, s.run.fps.events[0].type]).toEqual([D.ROLL.ticks - 1, 'dodge'])
  for (let i = 1; i < D.ROLL.ticks; i++) s = send(s, 'go', ROLL)
  const far = (q: any) => Math.hypot(q.run.fps.player.x - from.x, q.run.fps.player.y - from.y)
  expect(far(s)).toBeGreaterThan(far(walk) * 1.3)
  // Holding the button does nothing until the rest is over. High-tops make that shorter.
  const pause = (q: any) => { let n = 0; while (!q.run.fps.player.dash.left) { q = send(q, 'go', ROLL); n++ } return n }
  const shod = structuredClone(s); shod.run.fps.player.dash.rest = D.ROLL.quick; shod.run.shoes = true
  expect([pause(s), pause(shod)]).toEqual([D.ROLL.rest, D.ROLL.quick])
  // Against a wall it ends at the wall.
  let w = enter(begin(3), 'Video Rental'); w.run.fps.player.yaw = Math.PI / 2
  for (let i = 0; i < 200; i++) w = send(w, 'go', ROLL)
  expect(() => fps.checkState(R.worldOf(w.run), w.run.fps)).not.toThrow()
})

test('standing still is punished: every kind of foe hits a player who does not move', () => {
  for (const kind of Object.keys(D.FOES)) {
    let s = begin(4); s.run.step = 1; s = enter(s, 'Police')
    const p = s.run.fps.player
    s.run.fps.foes = []
    const at = fps.hiddenSpot(R.worldOf(s.run), s.run.fps, 3, 9) ?? { x: p.x, y: p.y - 3 }
    fps.addFoe(R.worldOf(s.run), s.run.fps, kind, at.x, at.y, true)
    let hurt = false
    for (let i = 0; i < 60 * 12 && !hurt; i++) { s = send(s, 'go', STILL); hurt = s.run.fps.events.some((e: any) => e.type === 'hurt') || s.run.falls > 0 }
    expect([kind, hurt]).toEqual([kind, true])
  }
})

test('a fall costs a little and never undoes a win, so nobody gets stuck', () => {
  let s = begin(3); s.run.step = 1; s = enter(s, 'City Hall')
  const gang = s.run.fps.foes.length, id = `${s.run.at.door}/0/0`
  expect(gang).toBe(5)
  s.run.fps.player.ammo.cash = 12
  s.run.beaten.push(id)
  const knock = (q: any) => { q = send(shotAt(q, 999, 0.1), 'go', STILL); expect(q.run.wait).toBe(R.KNOCKED); return KNOCK(q) }, KNOCK = (q: any) => { while (q.run.wait) q = send(q, 'go', STILL); return q }
  s = knock(s)
  expect([s.run.falls, cash(s), s.run.fps.foes.length, s.run.fps.player.hp]).toEqual([1, 7, gang - 1, 100])
  const hits = [R.worldOf(s.run).foes.trooper.damage]
  for (let i = 0; i < 4; i++) { s = knock(s); hits.push(R.worldOf(s.run).foes.trooper.damage) }
  expect(hits[4]).toBeLessThan(hits[0] * 0.7)
  // On Hard they get back up, but not for ever.
  let h = begin(3, 'hard'); h.run.step = 1; h = enter(h, 'City Hall'); h.run.beaten.push(id); h = knock(h)
  expect(h.run.fps.foes.length).toBe(gang)
  h.run.tries = 4; h.run.beaten.push(id); h = knock(h)
  expect(h.run.fps.foes.length).toBe(gang - 1)
})

test('nobody appears out of nowhere when a fight ends indoors: Vic was behind his counter, and the clerks come back later', () => {
  const ids = (list: any[]) => list.map(w => w.id), over = (q: any) => !q.run.fps.foes.some((f: any) => f.mode !== 'broken')
  let s = begin(3); s.run.step = 3; s = enter(s, 'Arcade'); expect(s.run.fps.foes.length).toBeGreaterThan(0)
  expect([ids(R.people(s.run)), ids(R.hiding(s.run))]).toEqual([[], ['keeper']])
  s = play(s, { seed: 3 }, over); expect([R.nameAt(s.run), ids(R.people(s.run)), R.hiding(s.run)]).toEqual(['Arcade', ['keeper'], []])
  s = begin(3); s.run.step = 1; s = enter(s, 'City Hall'); s = play(s, { seed: 3 }, (q: any) => q.run.step === 2)
  expect([R.nameAt(s.run), over(s), ids(R.people(s.run)), R.hiding(s.run)]).toEqual(['City Hall', true, [], []])
  s.run.fps.foes = []; expect(ids(R.people(s.run)).length).toBeGreaterThan(0)
}, 60000)

test('shops sell what they show, refuse with a reason, and other people shop there too', () => {
  let s = begin(4); s.run.step = 1; s = enter(s, 'Mall')
  const keeper = R.people(s.run).find((w: any) => w.shop)
  s.run.fps.player.ammo.cash = 200
  for (const id of ['pump', 'vest', 'shoes']) s = send(s, 'buy', { shop: 'Mall', id })
  expect([s.run.fps.player.guns, cash(s), s.run.shoes, R.worldOf(s.run).player.hp, R.cannotBuy(s.run, 'Mall', 'pump'), R.cannotBuy(s.run, 'Mall', 'rounds')]).toEqual([['nailer', 'pump'], 60, true, 140, 'Yours', 'Needs the gun'])
  const kept = structuredClone(s.run.fps.player)
  for (const args of [{ shop: 'Mall', id: 'constructor' }, { shop: 'constructor', id: 'name' }, { shop: 'Arcade', id: 'quick' }, { shop: 'Mall', id: 'vest' }, {}, null, 7]) s = send(s, 'buy', args)
  expect(s.run.fps.player).toEqual(kept)
  const map = places.placeAt(R.home, s.run.at.door), said = new Set(), carried = new Set()
  for (let t = 0; t < 60 * 200; t += 10) {
    s.run.fps.t = t
    for (const w of R.people(s.run).filter((q: any) => q.yaw !== undefined)) {
      if (!places.walkable(map, w.x, w.y)) throw Error('A customer stands in a wall')
      // The picture deals out the crowd, and nobody in it wears what the keeper wears.
      if (!Number.isInteger(w.n) || w.look) throw Error('A customer is not from the crowd')
      if (w.pays) said.add(w.pays[0]); if (w.holds) carried.add(w.holds)
    }
  }
  expect([said.size > 2, carried.size > 2]).toEqual([true, true])
  s.run.fps.foes = [{ mode: 'walk' }]
  expect(R.people(s.run)).toEqual([])
})

test('every call is a place that works: same call, same level, and a way to its heart', () => {
  const kinds = new Set<string>()
  for (let seed = 0; seed < 30; seed++) for (const sort of Object.keys(C.SORTS)) {
    const whole = C.SORTS[sort].town
    if (whole && seed % 5) continue
    const danger = 1 + seed % 5, job = C.jobs.job({ seed: seed * 7919 + 3, sort, danger }), level = C.jobs.region(job, R.home, R.vanSpot), heart = C.jobs.heart(job, level)
    // `checkRegion` walks to the door, through every floor and to everything on it.
    expect(places.checkRegion(whole ? level : { ...level, doors: level.doors.slice(-1) }), job.goal).toEqual([])
    // A roadblock has its heart out on the street, at the other end.
    const map: any = places.mapAt(level, heart), from = heart.door === null ? level.start : { x: map.start.x + 0.5, y: map.start.y + 0.5 }, gang = C.gangOf(job, level, heart)
    // The same seed gives another place for every kind of job.
    if (!whole) expect([sort, map.kind]).toEqual([sort, job.ask.kind])
    expect(gang.length).toBeGreaterThan(1)
    expect(places.spread(map, from, gang.length, 4.5).length, job.goal + ' has room for all').toBe(gang.length)
    if (job.job === 'hunt') expect(gang.at(-1)).toBe(C.SORTS[sort].boss)
    expect(job.pay).toBeGreaterThan(30)
    kinds.add(sort + job.job)
  }
  expect(kinds.size).toBe(17)
}, 120000)

test('a job from the pay phone to the drive home, and the phone rings with others', () => {
  let s = begin(6, 'normal', true)
  expect([R.nameAt(s.run), s.run.fps.player.guns.length, R.offer(s.run).kind]).toEqual(['street', 2, 'phone'])
  expect(send(stand(structuredClone(s), R.home.start), 'take', { index: 0 }).run.job).toBe(null) // too far from the phone
  const first = R.ringing(s.run).map((j: any) => j.id)
  s = play(s, { seed: 6 }, q => q.run.jobs === 2 && !q.run.job)
  expect([s.run.jobs, s.run.job, s.run.away, R.nameAt(s.run)]).toEqual([2, null, false, 'street'])
  // Nothing about the finished places stays in the save.
  expect([...s.run.beaten, ...s.run.cleared, ...s.run.opened].filter((k: string) => k.startsWith('j'))).toEqual([])
  expect(R.ringing(s.run).map((j: any) => j.id)).not.toEqual(first)
}, 120000)

test('a save opens where it was, and a wrong one is refused with a reason', () => {
  const game = createRuntime(manifest, R.night, 5)
  const go = (type: string, args: unknown) => { game.enqueue({ tick: game.tick + 1, seq: 0, type, args }); game.step() }
  go('start', { mode: 'normal', free: true })
  const memo = { seed: 5 }
  // In the middle of a roll, in a fight, on a job.
  for (let i = 0; i < 9000 && !(R.onJob((game.view() as any).run) && (game.view() as any).run.fps.player.dash?.left); i++) { const c = hand(game.view(), memo); go(c.type, c.args) }
  expect((game.view() as any).run.fps.player.dash.left).toBeGreaterThan(0)
  const back = createRuntime(manifest, R.night, 1, JSON.parse(JSON.stringify(game.snapshot(1))))
  expect(back.view()).toEqual(game.view())
  const wrong: [string, (r: any) => void][] = [
    ['run', r => { r.mode = 'constructor' }], ['run', r => { r.step = 99 }], ['run', r => { r.work = 50 }], ['run', r => { r.away = 1 }], ['run', r => { r.ambush = 1 }], ['bodies', r => { r.bodies = [{ id: 1, kind: 'toString', x: 1, y: 1 }] }], ['lists', r => { r.beaten = [5] }],
    ['job', r => { r.job = { seed: 1, sort: 'toString', danger: 1, done: false } }], ['job', r => { r.job = { seed: 1, sort: 'sewer', danger: 9, done: false } }], ['away', r => { r.job = null; r.away = true }],
    ['place', r => { r.at = { door: 'nowhere', level: 0 } }], ['place', r => { r.at.level = 8 }], ['health', r => { r.fps.player.hp = 0 }],
  ]
  const good = begin(7, 'normal', true)
  expect(R.night.decode(structuredClone(good))).toEqual(good)
  for (const [what, spoil] of wrong) { const s = structuredClone(good); spoil(s.run); expect(() => R.night.decode(s), what).toThrow('Broken save: ' + what) }
  const broken = structuredClone(good); broken.run.fps.player.x = -5
  expect(() => R.night.decode(broken)).toThrow()
})
test('a wall that moved in an update takes nobody\'s game: the place starts again from its way in', () => {
  let s = begin(4); s.run.step = 2; s.run.fps.player.ammo.cash = 61; s = enter(s, 'Sewer')
  const at = places.enterPlace(R.home, R.doorNamed('Sewer').id)!, map = places.placeAt(R.home, at.door!), wall = { x: 0.5, y: 0.5 }
  // On open floor, with a shoulder in the wall beside it.
  const edge = places.wallSquares(map, map.start)[0], side = [[-1, 0], [1, 0], [0, -1], [0, 1]].find(([x, y]) => !places.walkable(map, edge.x + x, edge.y + y))!, shoulder = { x: Math.floor(edge.x) + 0.5 + side[0] * 0.45, y: Math.floor(edge.y) + 0.5 + side[1] * 0.45 }
  expect(places.walkable(map, wall.x, wall.y)).toBe(false)
  expect([s.run.at.door, s.run.fps.foes.length > 0]).toEqual([at.door, true])
  expect(R.night.decode(structuredClone(s))).toEqual(s)
  for (const change of [(r: any) => Object.assign(r.fps.player, wall), (r: any) => { r.fps.seen = '0' }, (r: any) => { r.fps.doors = [0, 0, 0, 0, 0, 0, 0] }, (r: any) => Object.assign(r.fps.foes[0], wall), (r: any) => Object.assign(r.fps.player, shoulder)]) {
    const c = structuredClone(s); change(c.run); const { run } = R.night.decode(c)
    expect([run.at, run.fps.player.x, run.fps.player.y, run.fps.player.ammo.cash]).toEqual([s.run.at, at.x, at.y, 61])
    expect(run.fps.foes.length).toBe(s.run.fps.foes.length); expect(run.fps.foes.every((f: any) => places.walkable(map, f.x, f.y))).toBe(true)
  }
  expect(() => R.night.decode({ ...structuredClone(s), run: { ...structuredClone(s.run), fps: null } })).toThrow()
})

test('the pack: first aid and another gun are commands the rules accept, or a reason', async () => {
  const G = await load('goods.js'), run = () => s.run, kit = () => run().fps.player
  let s = begin(4, 'normal', true)
  const wish = (w: any) => { const c = G.commandFor(run(), 'pack', w); if (typeof c !== 'string') s = send(s, ...c as [string, unknown]); return c }
  expect(wish({ thing: 'medkit', from: 'bag', do: 'heal' })).toMatch(/fine/)
  kit().hp = 20
  wish({ thing: 'medkit', from: 'bag', to: 'hero' })
  expect([kit().hp, kit().ammo.medkit, run().events[0].type]).toEqual([75, 0, 'heal'])
  s = send(s, 'heal', {})
  expect(kit().hp).toBe(75) // none left
  expect(kit().gun).toBe('nailer')
  wish({ thing: 'pump', from: 'bag', to: 'hero', place: 'hand' })
  expect(kit().gun).toBe('pump')
  s = send(s, 'hold', { gun: 'smg' })
  expect(kit().gun).toBe('pump') // not bought
  expect(wish({ thing: 'pump', from: 'bag', to: 'hero', place: 'body' })).toMatch(/not go/)
})

test('the locker at the video rental keeps first aid and ammunition, never more than fits', async () => {
  const G = await load('goods.js'), run = () => s.run, kit = () => run().fps.player
  let s = begin(4, 'normal', true)
  const wish = (from: string, to: string, thing = 'shell') => { const c = G.commandFor(run(), 'locker', { thing, from, to }); if (typeof c !== 'string') s = send(s, ...c as [string, unknown]); return c }
  // Not from the street.
  s = send(s, 'stow', { id: 'shell' })
  expect([kit().ammo.shell, run().locker.shell]).toEqual([12, undefined])
  s = enter(s, 'Video Rental')
  expect(R.offer(stand(structuredClone(s), R.SAFE).run).kind).toBe('locker')
  s = send(stand(s, R.SAFE), 'go', USE)
  expect(run().events[0].type).toBe('locker')
  kit().ammo.shell = 40; run().locker.shell = 100
  wish('bag', 'vault'); expect([kit().ammo.shell, run().locker.shell]).toEqual([20, 120])
  expect(wish('bag', 'vault')).toMatch(/full/)
  wish('vault', 'bag'); expect([kit().ammo.shell, run().locker.shell]).toEqual([40, 100])
  expect(wish('vault', 'bag')).toMatch(/carry more/)
  expect(wish('bag', 'vault', 'pump')).toMatch(/guns/)
  for (const args of [{ id: 'cash' }, { id: '__proto__' }, {}]) s = send(s, 'stow', args)
  expect([kit().ammo.cash, run().locker]).toEqual([30, { shell: 100 }])
  expect(R.night.decode(structuredClone(s)).run.locker).toEqual({ shell: 100 })
  s.run.locker.shell = 999
  expect(() => R.night.decode(s)).toThrow('Broken save: locker')
})

test('a save from before there was a locker opens with an empty one', () => {
  const old: any = begin(7, 'normal', true)
  delete old.run.locker
  expect(R.night.decode(old).run.locker).toEqual({})
})

test('whoever falls can be searched once, and a save from before that still opens', () => {
  let s = begin(1); s.run.step = 1; s.run.bodies = [{ id: 7, kind: 'trooper', x: s.run.fps.player.x, y: s.run.fps.player.y }]
  expect(R.offer(s.run)).toMatchObject({ kind: 'search', text: 'Search the body' })
  const had = JSON.stringify(s.run.fps.player.ammo)
  s = send(s, 'go', USE)
  expect(s.run.events.find((e: any) => e.type === 'search').found.length).toBeGreaterThan(0)
  expect([JSON.stringify(s.run.fps.player.ammo) !== had, s.run.bodies, R.offer(s.run)?.kind === 'search']).toEqual([true, [], false])
  const old = JSON.parse(JSON.stringify(s)); delete old.run.bodies; Object.assign(old.run, { roll: 3, rest: 9, rx: 0, ry: 1 })
  const { run } = R.night.decode(old)
  expect([run.bodies, 'roll' in run, 'rest' in run, 'rx' in run]).toEqual([[], false, false, false])
})
test('every item screen names real icons and keeps the shop prices and reasons', async () => {
  const G = await load('goods.js'), dir = join(import.meta.dirname, '../rpg-ui/icons')
  let s = begin(4); s.run.step = 1; s = enter(s, 'Mall')
  Object.assign(s.run.fps.player.ammo, { cash: 500, medkit: 1, shell: 8, round: 9, canister: 2 })
  Object.assign(s.run, { vest: true, shoes: true, quick: true, work: 2, locker: { round: 5 } })
  const named = new Set<string>()
  for (const what of ['pack', 'locker', ...Object.keys(D.SHOPS)]) for (const pane of G.goodsView(s.run, what, null).panes) for (const t of pane.things ?? pane.places.map((p: any) => p.thing).filter(Boolean)) named.add(/icons\/(.+)\.webp/.exec(t.icon)![1])
  for (const name of named) expect([name, existsSync(join(dir, name + '.webp'))]).toEqual([name, true])
  const shop = G.goodsView(s.run, 'Mall', null).panes[0]
  expect(shop.things.map((t: any) => [t.id, t.price, t.why])).toEqual(Object.entries<any>(D.SHOPS.Mall.stock).map(([id, i]) => [id, '$' + i.price, R.cannotBuy(s.run, 'Mall', id) || undefined]))
})

test('Z lies down, the button beside it kneels, and a save in the middle of a fight behind cover plays on the same', () => {
  let s = begin(4); const LIE = [0, 0, 0, 0, 256, -1, 0], KNEEL = [0, 0, 0, 0, 32, -1, 0], low = () => [!!s.run.fps.player.duck, !!s.run.fps.player.flat]
  const open = fps.lieRoom(R.worldOf(s.run), s.run.fps, s.run.fps.player.yaw).far; expect(open).toBeGreaterThan(1.1)
  s = send(s, 'go', LIE); expect(low()).toEqual([true, true])
  s = send(s, 'go', KNEEL); expect(low()).toEqual([true, false]); s = send(s, 'go', KNEEL); expect(low()).toEqual([false, false])
  const memo = { seed: 4 }, covered = (s: any) => s.run.fps.foes.some((f: any) => f.low === 1 && f.spot && f.sees)
  s = play(begin(4), memo, covered); expect(covered(s)).toBe(true)
  const saved = R.night.decode(JSON.parse(JSON.stringify(s))); expect(saved).toEqual(s)
  const on = (from: any, mind: any) => { let n = structuredClone(from); for (let i = 0; i < 400; i++) n = R.night.step(n, [hand(n, mind)]); return n }
  expect(on(saved, structuredClone(memo))).toEqual(on(s, structuredClone(memo)))
})

test('those who shoot fight from behind things, and kneeling or lying all the time is no way to win', () => {
  const { s, ticks, shots, hidden } = practised()
  expect(s.run.over).toBe('won'); expect(hidden / shots).toBeGreaterThan(0.25); expect(hidden / shots).toBeLessThan(0.75)
  for (const [bit, down] of [[32, 'duck'], [256, 'flat']] as const) {
    let low = begin(1); const memo: any = { seed: 1 }
    for (let i = 0; i < ticks && !low.run.over; i++) { const c = hand(low, memo); if (c.type === 'go') c.args[4] = c.args[4] & ~(32 | 64 | 16) | (low.run.fps.player[down] ? 0 : bit); low = R.night.step(low, [c]) }
    expect([down, low.run.over ?? 'still at it']).not.toEqual([down, 'won'])
  }
}, 120000)

test('facing Police from the Mall entrance identifies the offered door behind the player', () => {
  const mall = R.doorNamed('Mall'), police = R.doorNamed('Police')
  const { run } = stand(begin(), mall.spot), p = run.fps.player
  p.yaw = Math.atan2(police.spot.y - p.y, police.spot.x - p.x)
  expect(R.offer(run)).toMatchObject({ id: mall.id, text: 'Enter: Mall (behind you)' })
  p.yaw += Math.PI
  expect(R.offer(run)).toMatchObject({ id: mall.id, text: 'Enter: Mall' })
  expect(places.doorBehind(R.doorNamed('Sewer'), p)).toBe(false)
})
