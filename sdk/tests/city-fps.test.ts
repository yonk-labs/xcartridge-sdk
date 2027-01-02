import { readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { pathToFileURL } from 'node:url'
import { beforeAll, expect, test, vi } from 'vitest'
import { sdkCommand } from '../cli/main.js'
import { createRuntime } from '../runtime/index.js'
import * as fps from '../fps/index.js'
import * as places from '../places/index.js'
// @ts-expect-error plain JavaScript, shared with the browser playthrough
import { keys, player } from '../../tools/sdk/playthroughs/city-fps.mjs'
import { tmpTestDir } from './tmp-test-dir.js'

vi.setConfig({ testTimeout: 60_000, hookTimeout: 60_000 }) // Whole games are played here.

let R: any, C: any, manifest: any, R_URL = ''
beforeAll(async () => {
  const dir = join(tmpTestDir('sdk-dry-creek-'), 'game')
  sdkCommand(['new', 'dry-creek-check', dir, '--starter', 'city-fps'], process.cwd())
  writeFileSync(join(dir, 'package.json'), '{"type":"module"}')
  manifest = JSON.parse(readFileSync(join(dir, 'game.manifest.json'), 'utf8'))
  R_URL = pathToFileURL(join(dir, 'rules.js')).href
  R = await import(R_URL)
  C = await import(pathToFileURL(join(dir, 'contracts.js')).href)
})
const send = (s: any, type: string, args: unknown = null) => R.town.step(s, [{ type, args }])
const begin = (seed = 1, mode = 'normal', free = false) => send(R.town.init(seed), 'start', { mode, free })
const STILL = [0, 0, 0, 0, 0, -1, 0], USE = [0, 0, 0, 0, 4, -1, 0]
const waiting = (s: any, ticks: number) => { for (let i = 0; i < ticks; i++) s = send(s, 'go', STILL); return s }
/** What a scripted player does now, as the command the screen would send. */
function hand(s: any, memo: any, style?: string) {
  const o = player(fps, R, s.run, memo, style)
  return o.take !== null ? { type: 'take', args: { index: o.take } } : o.buy ? { type: 'buy', args: o.buy } : { type: 'go', args: keys(o, s.run.fps.player.yaw, R.GUN_LIST, 1) }
}
const play = (s: any, memo: any, until: (s: any) => boolean, most = 60000, style?: string) => { for (let i = 0; i < most && !until(s); i++) s = R.town.step(s, [hand(s, memo, style)]); return s }
/** Puts the player somewhere in the current map. */
const stand = (s: any, at: { x: number; y: number }) => { Object.assign(s.run.fps.player, { x: at.x, y: at.y }); return s }
/** Walks through a door by standing at it and pressing the button. */
const enter = (s: any, name: string) => send(stand(s, R.doorNamed(name).spot), 'go', USE)
const leave = (s: any) => send(stand(s, R.thingsHere(s.run).find((t: any) => t.kind === 'out')), 'go', USE)
const cash = (s: any) => s.run.fps.player.ammo.cash

test('the town has every place of the story, and all of them can be walked to', () => {
  for (const name of ['Saloon', 'Bank', 'Blacksmith', 'General Store', 'Sheriff', 'Jail', 'Abandoned Mine', 'Cave']) expect(R.doorNamed(name)?.place, name).toBeTruthy()
  expect(places.checkRegion(R.home)).toEqual([])
  const streets = places.reachable(R.home.map, R.home.start.x, R.home.start.y), on = (map: any, seen: Set<number>, p: any) => seen.has(Math.floor(p.y) * map.width + Math.floor(p.x))
  expect(on(R.home.map, streets, R.coachSpot)).toBe(true)
  const office = places.placeAt(R.home, R.doorNamed('Sheriff').id)
  expect(on(office, places.reachable(office, office.start.x, office.start.y), R.BOARD)).toBe(true)
})

test('everyone the story names is really there, in every place and on every floor', async () => {
  const { GANGS } = await import(R_URL.replace('rules.js', 'data.js'))
  for (const [name, floors] of Object.entries<string[][]>(GANGS)) {
    if (name === 'street') continue
    floors.forEach((gang, level) => {
      const map = places.placeAt(R.home, R.doorNamed(name).id, level)
      expect([name, level, places.spread(map, { x: map.start.x + 0.5, y: map.start.y + 0.5 }, gang.length, 4.5).length]).toEqual([name, level, gang.length])
    })
  }
})

/** One whole game by a practised player, and how often those who can hide shot from cover. Two tests look at it, so it is played once. */
let whole: { s: any; ticks: number; shots: number; hidden: number } | undefined
const practised = () => {
  if (whole) return { ...whole, s: structuredClone(whole.s) }
  let ticks = 0, shots = 0, hidden = 0, s = begin(1); const memo: any = { seed: 1 }
  for (; ticks < 60000 && !s.run.over; ticks++) {
    s = R.town.step(s, [hand(s, memo)])
    for (const e of s.run.fps.events) if (e.type === 'attack' && ['gunman', 'leader'].includes(e.kind)) { shots++; if (s.run.fps.foes.find((f: any) => f.id === e.foe)?.spot) hidden++ }
  }
  whole = { s: structuredClone(s), ticks, shots, hidden }
  return { ...whole, s }
}

test('a practised player finishes on Normal, and the same inputs give the same game', () => {
  const { s } = practised()
  expect(s.run.over).toBe('won')
  expect(s.run.t / 3600).toBeGreaterThan(6); expect(s.run.t / 3600).toBeLessThan(16)
  expect(s.run.falls).toBeLessThanOrEqual(3)
  expect(R.stars(s.run)).toBeGreaterThanOrEqual(2)
  expect(s.best.normal).toBe(s.run.t)
  const after = send(s, 'stay')
  expect([after.run.over, after.run.step, R.goal(after.run).text]).toEqual([null, 5, 'Pick a job from the contract board'])
  // Two short runs with a tape of their own.
  const tape = (n: number) => { let q = begin(9); const memo = { seed: 2 }; for (let i = 0; i < n; i++) q = R.town.step(q, [hand(q, memo)]); return q }
  expect(tape(4000)).toEqual(tape(4000))
}, 120000)

test('a fall costs a little and never undoes a win, so nobody gets stuck', () => {
  let s = begin(3); s.run.step = 1; s = enter(s, 'Saloon')
  const gang = s.run.fps.foes.length
  expect(gang).toBe(5)
  s.run.fps.player.ammo.cash = 12
  s.run.beaten.push(`${s.run.at.door}/0/0`)
  const knock = (q: any) => { q.run.fps.shots = [{ x: q.run.fps.player.x, y: q.run.fps.player.y, z: 1, vx: 0.01, vy: 0, vz: 0, by: 'gunman', mine: false, damage: 999, splash: 0, life: 60 }]; q = send(q, 'go', STILL); expect(q.run.wait).toBe(R.KNOCKED); return waiting(q, R.KNOCKED) }
  s = knock(s)
  expect([s.run.wait, s.run.falls, cash(s), s.run.fps.foes.length, s.run.fps.player.hp]).toEqual([0, 1, 7, gang - 1, 100])
  // It gets kinder after more falls in one place.
  const hits = [R.worldOf(s.run).foes.gunman.damage]
  for (let i = 0; i < 4; i++) { s = knock(s); hits.push(R.worldOf(s.run).foes.gunman.damage) }
  expect(hits[4]).toBeLessThan(hits[0] * 0.7)
  expect(cash(s)).toBe(0)
  // On Hard they get back up.
  let h = begin(3, 'hard'); h.run.step = 1; h = enter(h, 'Saloon'); h.run.beaten.push(`${h.run.at.door}/0/0`); h = knock(h)
  expect(h.run.fps.foes.length).toBe(gang)
  // But not for ever: from the eighth fall in one place the beaten ones stay down.
  h.run.tries = 7; h.run.beaten.push(`${h.run.at.door}/0/0`); h = knock(h)
  expect(h.run.fps.foes.length).toBe(gang - 1)
})

test('shops sell what they show, and refuse with a reason', () => {
  let s = begin(4); s.run.step = 2; s.run.cleared.push(`${R.doorNamed('Saloon').id}/0`); s = enter(s, 'Blacksmith')
  const keeper = R.people(s.run).find((w: any) => w.shop)
  stand(s, { x: keeper.x, y: keeper.y + 2 })
  expect(R.cannotBuy(s.run, 'Blacksmith', 'shotgun')).toBe('Not enough money')
  s.run.fps.player.ammo.cash = 500
  s = send(s, 'buy', { shop: 'Blacksmith', id: 'shotgun' })
  expect([s.run.fps.player.guns, cash(s), R.cannotBuy(s.run, 'Blacksmith', 'shotgun')]).toEqual([['revolver', 'shotgun'], 460, 'Yours'])
  s = send(s, 'buy', { shop: 'Blacksmith', id: 'vest' })
  expect([s.run.fps.player.hp, R.worldOf(s.run).player.hp]).toEqual([140, 140])
  const before = R.worldOf(s.run).guns.revolver.damage
  s = send(send(s, 'buy', { shop: 'Blacksmith', id: 'work' }), 'buy', { shop: 'Blacksmith', id: 'work' })
  expect([cash(s), R.worldOf(s.run).guns.revolver.damage > before]).toEqual([460 - 55 - 60 - 105, true])
  // Nothing strange can be bought, and nothing from another shop.
  const kept = structuredClone(s.run.fps.player)
  for (const args of [{ shop: 'Blacksmith', id: 'constructor' }, { shop: 'constructor', id: 'name' }, { shop: 'General Store', id: 'tonic' }, { shop: 'Blacksmith', id: 'vest' }, {}, null, 7]) s = send(s, 'buy', args)
  expect(s.run.fps.player).toEqual(kept)
})

test('the pack and the locker: every choice is a command the rules accept, or a reason', async () => {
  const G = await import(R_URL.replace('rules.js', 'goods.js')), run = () => s.run, kit = () => run().fps.player
  let s = begin(3, 'normal', true)
  const wish = (what: string, w: any) => { const c = G.commandFor(run(), what, w); if (typeof c !== 'string') s = send(s, c[0], c[1]); return c }
  // A gun goes into the hand, and nothing else does.
  wish('pack', { thing: 'shotgun', from: 'bag', to: 'hero', place: 'hand' }); expect(kit().gun).toBe('shotgun')
  expect(wish('pack', { thing: 'shell', from: 'bag', to: 'hero', place: 'hand' })).toMatch(/no gun/)
  expect(wish('pack', { thing: 'rifle', from: 'bag', to: 'hero', place: 'hand' })).toMatch(/no gun/)
  // A tonic only when it helps.
  expect(wish('pack', { thing: 'tonic', from: 'bag', do: 'drink' })).toMatch(/fine/)
  kit().hp = 30; wish('pack', { thing: 'tonic', from: 'bag', to: 'hero' }); expect([kit().hp, kit().ammo.tonic]).toEqual([85, 0])
  // Into the locker and back, never more than fits on either side, and nothing is lost on the way.
  kit().ammo.shell = 40; run().locker.shell = 100
  wish('locker', { thing: 'shell', from: 'bag', to: 'vault' }); expect([kit().ammo.shell, run().locker.shell]).toEqual([20, 120])
  expect(wish('locker', { thing: 'shell', from: 'bag', to: 'vault' })).toMatch(/full/)
  wish('locker', { thing: 'shell', from: 'vault', to: 'bag' }); expect([kit().ammo.shell, run().locker.shell]).toEqual([40, 100])
  expect(wish('locker', { thing: 'shell', from: 'vault', to: 'bag' })).toMatch(/carry more/)
  expect(wish('locker', { thing: 'shotgun', from: 'bag', to: 'vault' })).toMatch(/guns/)
  // Only at the office, whatever is sent.
  const out = R.home.start; Object.assign(run().at, { door: null, level: 0 }); s = send(s, 'stow', { id: 'shell' }); expect([kit().ammo.shell, run().locker.shell, !!out]).toEqual([40, 100, true])
  for (const args of [{ id: 'cash' }, { id: '__proto__' }, {}]) s = send(s, 'stow', args)
  expect(kit().ammo.cash).toBe(30)
  // Every view names real icons, and an older save gets an empty locker.
  for (const what of ['pack', 'locker', 'General Store', 'Blacksmith', 'Saloon']) for (const pane of G.goodsView(run(), what, null).panes) for (const t of pane.things ?? pane.places.map((p: any) => p.thing).filter(Boolean)) {
    expect(readFileSync(new URL(/icons\/[\w-]+\.webp/.exec(t.icon)![0], R_URL.replace('rules.js', 'art/')))).toBeTruthy()
  }
  const old = structuredClone(begin()); delete old.run.locker; expect(R.town.decode(old).run.locker).toEqual({})
  old.run.locker = { shell: 999 }; expect(() => R.town.decode(old)).toThrow(/locker/)
})

test('run, crouch, dodge and kick reach the rules, and who comes in has a moment before the first shot', () => {
  const press = (bits: number, y = 100) => [0, y, 0, 0, bits, -1, 0], ahead = (bits: number) => { let s = begin(1); const from = { ...s.run.fps.player }; for (let i = 0; i < 40; i++) s = send(s, 'go', press(bits)); const p = s.run.fps.player; return Math.hypot(p.x - from.x, p.y - from.y) }
  expect(ahead(16) / ahead(0)).toBeGreaterThan(1.4)
  const low = send(begin(1), 'go', press(32, 0)); expect(low.run.fps.player.duck).toBe(true)
  const quick = send(begin(1), 'go', press(64, 0)); expect(quick.run.fps.player.dash.left).toBeGreaterThan(0)
  let s = send(begin(1), 'go', STILL); s.run.step = 1; s = enter(s, 'Saloon')
  let first = 0; const shots: number[] = []
  for (let i = 1; i < 400 && !s.run.wait; i++) { s = send(s, 'go', STILL); for (const e of s.run.fps.events) if (e.type === 'attack') { first ||= i; shots.push(i) } }
  expect(first).toBeGreaterThan(90)
  // Somebody who only stands there is still in trouble, but not at once.
  expect(shots.filter(t => t < 180).length).toBeLessThan(5)
  const near = s.run.fps.foes[0]; Object.assign(s.run, { wait: 0 }); Object.assign(s.run.fps.player, { hp: 100, x: near.x + 0.9, y: near.y, yaw: Math.PI, boot: undefined }); near.mode = 'walk'; const hp = near.hp
  s = JSON.parse(JSON.stringify(s)); for (let i = 0; i < 8; i++) s = send(s, 'go', press(i ? 0 : 128, 0))
  expect(s.run.fps.foes[0].hp).toBe(hp - 12)
})

test('whoever falls can be searched once, for what they had on them', () => {
  let s = send(begin(1), 'go', STILL); s.run.step = 1; s = enter(s, 'Saloon')
  const foe = s.run.fps.foes[0], had = cash(s); s.run.fps.foes = [foe]; foe.hp = 1; Object.assign(s.run.fps.player, { x: foe.x - 1, y: foe.y, yaw: 0 })
  for (let i = 0; i < 9; i++) s = send(s, 'go', [0, 0, 0, 0, i ? 0 : 128, -1, 0])
  expect([s.run.fps.foes[0].mode, s.run.bodies.length, s.run.fps.items]).toEqual(['broken', 1, []])
  Object.assign(s.run.fps.player, { x: s.run.bodies[0].x, y: s.run.bodies[0].y })
  expect(R.offer(s.run)).toMatchObject({ kind: 'search', text: 'Search the body' })
  s = send(s, 'go', USE)
  expect(s.run.events.find((e: any) => e.type === 'search').found[0]).toBe('coins')
  expect([cash(s) > had, s.run.bodies.length, R.offer(s.run)?.kind === 'search']).toEqual([true, 0, false])
  // A save from before this has no list of bodies.
  const old = JSON.parse(JSON.stringify(s)); delete old.run.bodies; expect(R.town.decode(old).run.bodies).toEqual([])
})

test('nobody appears out of nowhere when the saloon is quiet: the barkeep was behind his bar, and guests come back later', () => {
  let s = begin(3); s.run.step = 1; s = enter(s, 'Saloon')
  const ids = (list: any[]) => list.map(w => w.id), door = s.run.at.door, [hid] = R.hiding(s.run)
  expect([ids(R.people(s.run)), ids(R.hiding(s.run))]).toEqual([[], ['keeper']])
  s = play(s, { seed: 3 }, (q: any) => q.run.step === 2)
  expect([s.run.at.door, ids(R.people(s.run)), R.hiding(s.run)]).toEqual([door, ['keeper'], []])
  expect(R.people(s.run)[0]).toMatchObject({ x: hid.x, y: hid.y, look: hid.look })
  s.run.bodies = []; s = send(stand(s, R.thingsHere(s.run).find((t: any) => t.kind === 'out')), 'go', USE); expect(s.run.at.door).toBe(null)
  s.run.fps.foes = []; s = enter(s, 'Saloon')
  expect(ids(R.people(s.run))).toEqual(['keeper', 'guest0', 'guest1', 'guest2'])
}, 60000)

test('customers walk in, pay and leave, and only when it is safe', () => {
  let s = begin(5); s = enter(s, 'General Store')
  const map = places.placeAt(R.home, s.run.at.door), said = new Set(), carried = new Set()
  for (let t = 0; t < 60 * 200; t += 10) {
    s.run.fps.t = t
    for (const w of R.people(s.run).filter((w: any) => w.yaw !== undefined)) {
      if (!places.walkable(map, w.x, w.y)) throw Error('A customer stands in a wall')
      if (w.pays) said.add(w.pays[0]); if (w.holds) carried.add(w.holds)
    }
  }
  expect([said.size > 2, carried.size > 2]).toEqual([true, true])
  // Whoever stands beside the player at the counter does not take the button from the keeper.
  for (let t = 0; t < 60 * 200; t += 10) {
    s.run.fps.t = t
    const buyer = R.people(s.run).find((w: any) => w.pays)
    if (buyer) { stand(s, buyer); expect(R.offer(s.run)).toMatchObject({ id: 'keeper', shop: true }); break }
  }
  s.run.fps.foes = [{ mode: 'walk' }]
  expect(R.people(s.run)).toEqual([])
  // The street fills up once Harrow is gone.
  s = begin(5); expect(R.people(s.run)).toEqual([]); s.run.step = 4; expect(R.people(s.run).length).toBe(6)
})

test('every contract is a place that works: same poster, same level, and a way to its heart', () => {
  const kinds = new Set<string>()
  for (let seed = 0; seed < 30; seed++) for (const sort of Object.keys(C.SORTS)) {
    const danger = 1 + seed % 5, job = C.jobs.job({ seed: seed * 7919 + 3, sort, danger }), level = C.jobs.region(job, R.home, R.coachSpot), heart = C.jobs.heart(job, level)
    // A showdown has its heart out on the street, at the other end.
    const whole = C.SORTS[sort].town, map: any = places.mapAt(level, heart), at = heart.door === null ? level.start : { x: map.start.x + 0.5, y: map.start.y + 0.5 }
    // `checkRegion` walks to the door, through every floor and to everything on it.
    if (!whole || seed % 6 === 0) expect(places.checkRegion(whole ? level : { ...level, doors: level.doors.slice(-1) }), job.goal).toEqual([])
    const gang = C.gangOf(job, level, { door: heart.door, level: heart.level })
    expect(gang.length).toBeGreaterThan(1)
    // Jobs of another kind with the same seed must not share a level.
    if (!whole) expect(map.kind, job.id).toBe(job.ask.kind)
    // The one who matters is the last of those on foot. Riders come after him, and only on a street.
    expect(gang.filter((k: string) => k !== 'rider').at(-1) === 'leader', job.goal).toBe(job.job === 'wanted')
    expect(gang.filter((k: string) => k === 'rider').length).toBe(heart.door === null ? Math.ceil(danger / 2) : 0)
    expect(places.spread(map, at, 1, 4.5).length, job.goal + ' has room for the one who matters').toBe(1)
    expect(job.pay).toBeGreaterThan(30)
    kinds.add(sort + job.job)
  }
  expect(kinds.size).toBe(11)
}, 120000)

test('a contract from the board to the ride home, and the board moves on', () => {
  let s = begin(6, 'normal', true)
  expect([R.nameAt(s.run), s.run.fps.player.guns.length]).toEqual(['Sheriff', 2])
  expect(send(s, 'take', { index: 0 }).run.job).toBe(null) // too far from the board
  const first = R.posters(s.run).map((j: any) => j.id)
  s = play(s, { seed: 6 }, q => q.run.jobs === 2 && !q.run.job)
  expect([s.run.jobs, s.run.job, s.run.away, R.nameAt(s.run)]).toEqual([2, null, false, 'street'])
  // Nothing about the finished places stays in the save.
  expect([...s.run.beaten, ...s.run.cleared, ...s.run.opened].filter((k: string) => k.startsWith('c'))).toEqual([])
  expect(R.posters(s.run).map((j: any) => j.id)).not.toEqual(first)
  expect(cash(s)).toBeGreaterThan(0)
}, 120000)

test('a save opens where it was, and a wrong one is refused with a reason', () => {
  const game = createRuntime(manifest, R.town, 5)
  const go = (type: string, args: unknown) => { game.enqueue({ tick: game.tick + 1, seq: 0, type, args }); game.step() }
  go('start', { mode: 'normal', free: true })
  const memo = { seed: 5 }
  for (let i = 0; i < 9000 && !(game.view() as any).run.away; i++) { const c = hand(game.view(), memo); go(c.type, c.args) }
  const shot = JSON.parse(JSON.stringify(game.snapshot(1)))
  const back = createRuntime(manifest, R.town, 1, shot)
  expect(back.view()).toEqual(game.view())
  const wrong: [string, (r: any) => void][] = [
    ['run', r => { r.mode = 'constructor' }], ['run', r => { r.step = 99 }], ['run', r => { r.work = 50 }], ['run', r => { r.away = 1 }], ['lists', r => { r.beaten = [5] }],
    ['job', r => { r.job = { seed: 1, sort: 'toString', danger: 1, done: false } }], ['job', r => { r.job = { seed: 1, sort: 'mine', danger: 9, done: false } }], ['away', r => { r.job = null; r.away = true }],
    ['place', r => { r.at = { door: 'nowhere', level: 0 } }], ['place', r => { r.at.level = 8 }], ['place', r => { r.at = { door: null, level: 1 } }], ['health', r => { r.fps.player.hp = 0 }],
  ]
  const good = begin(7, 'normal', true)
  expect(R.town.decode(structuredClone(good))).toEqual(good)
  for (const [what, spoil] of wrong) { const s = structuredClone(good); spoil(s.run); expect(() => R.town.decode(s), what).toThrow('Broken save: ' + what) }
  const broken = structuredClone(good); broken.run.fps.player.x = -5
  expect(() => R.town.decode(broken)).toThrow()
})
test('a wall that moved in an update takes nobody\'s game: the place starts again from its way in', () => {
  let s = begin(4); s.run.step = 3; s.run.fps.player.ammo.cash = 61; s = enter(s, 'Abandoned Mine')
  const at = places.enterPlace(R.home, R.doorNamed('Abandoned Mine').id)!, map = places.placeAt(R.home, at.door!), wall = { x: 0.5, y: 0.5 }
  // On open floor, with a shoulder in the wall beside it.
  const edge = places.wallSquares(map, map.start)[0], side = [[-1, 0], [1, 0], [0, -1], [0, 1]].find(([x, y]) => !places.walkable(map, edge.x + x, edge.y + y))!, shoulder = { x: Math.floor(edge.x) + 0.5 + side[0] * 0.45, y: Math.floor(edge.y) + 0.5 + side[1] * 0.45 }
  expect(places.walkable(map, wall.x, wall.y)).toBe(false)
  expect([s.run.at.door, s.run.fps.foes.length > 0]).toEqual([at.door, true])
  expect(R.town.decode(structuredClone(s))).toEqual(s)
  for (const change of [(r: any) => Object.assign(r.fps.player, wall), (r: any) => { r.fps.seen = '0' }, (r: any) => { r.fps.doors = [0, 0, 0, 0, 0, 0, 0] }, (r: any) => Object.assign(r.fps.foes[0], wall), (r: any) => Object.assign(r.fps.player, shoulder)]) {
    const c = structuredClone(s); change(c.run); const { run } = R.town.decode(c)
    expect([run.at, run.fps.player.x, run.fps.player.y, run.fps.player.ammo.cash]).toEqual([s.run.at, at.x, at.y, 61])
    expect(run.fps.foes.length).toBe(s.run.fps.foes.length); expect(run.fps.foes.every((f: any) => places.walkable(map, f.x, f.y))).toBe(true)
  }
  expect(() => R.town.decode({ ...structuredClone(s), run: { ...structuredClone(s.run), fps: null } })).toThrow()
})

test('a body beside the barkeep can be searched from where you stand, and then the shop is there again', () => {
  const s = begin(3); s.run.step = 2; enter(s, 'Saloon'); s.run.fps.foes = []; s.run.fps.items = []
  const keeper = R.people(s.run).find((w: any) => w.shop)
  s.run.bodies = [{ id: 4, kind: 'knife', x: keeper.x + 0.15, y: keeper.y - 0.48 }]
  stand(s, { x: keeper.x + 0.1, y: keeper.y - 0.2 })
  expect(R.offer(s.run).kind).toBe('search')
  const after = send(s, 'go', USE)
  expect(after.run.bodies).toHaveLength(0)
  expect(R.offer(after.run).shop).toBe(true)
})

test('Z lies down, the button beside it kneels, and a save in the middle of a fight behind cover plays on the same', () => {
  let s = begin(4); const LIE = [0, 0, 0, 0, 256, -1, 0], KNEEL = [0, 0, 0, 0, 32, -1, 0], low = () => [!!s.run.fps.player.duck, !!s.run.fps.player.flat]
  const open = fps.lieRoom(R.worldOf(s.run), s.run.fps, s.run.fps.player.yaw).far; expect(open).toBeGreaterThan(1.1)
  s = send(s, 'go', LIE); expect(low()).toEqual([true, true])
  s = send(s, 'go', KNEEL); expect(low()).toEqual([true, false]); s = send(s, 'go', KNEEL); expect(low()).toEqual([false, false])
  const memo = { seed: 4 }, covered = (s: any) => s.run.fps.foes.some((f: any) => f.low === 1 && f.spot && f.sees)
  s = play(begin(4), memo, covered); expect(covered(s)).toBe(true)
  const saved = R.town.decode(JSON.parse(JSON.stringify(s))); expect(saved).toEqual(s)
  const on = (from: any, mind: any) => { let n = structuredClone(from); for (let i = 0; i < 400; i++) n = R.town.step(n, [hand(n, mind)]); return n }
  expect(on(saved, structuredClone(memo))).toEqual(on(s, structuredClone(memo)))
})

test('those who shoot fight from behind things, and kneeling or lying all the time is no way to win', () => {
  const { s, ticks, shots, hidden } = practised()
  expect(s.run.over).toBe('won'); expect(hidden / shots).toBeGreaterThan(0.25); expect(hidden / shots).toBeLessThan(0.75)
  for (const [bit, down] of [[32, 'duck'], [256, 'flat']] as const) {
    let low = begin(1); const memo: any = { seed: 1 }
    for (let i = 0; i < ticks && !low.run.over; i++) { const c = hand(low, memo); if (c.type === 'go') c.args[4] = c.args[4] & ~(32 | 64 | 16) | (low.run.fps.player[down] ? 0 : bit); low = R.town.step(low, [c]) }
    expect([down, low.run.over ?? 'still at it']).not.toEqual([down, 'won'])
  }
}, 120000)

// ---- On horseback ----
/** On the street with the saloon done and no ambush: the horse is there. */
const withHorse = (seed = 1) => { const s = begin(seed, 'normal', true); return leave(s) }
const saved = (s: any) => R.town.decode(JSON.parse(JSON.stringify(s)))
const at = (s: any, o: { x: number; y: number }) => Math.hypot(s.run.fps.player.x - o.x, s.run.fps.player.y - o.y)
/** Open ground in the main street, with four free squares on every side. */
const OPEN = () => { const s = withHorse(), w = R.worldOf(s.run), { map } = w; for (let c = map.width * 30; c < map.width * 44; c++) { const o = { x: c % map.width + 0.5, y: Math.floor(c / map.width) + 0.5 }; if (o.x > 5 && o.x < map.width - 5 && Array.from({ length: 81 }, (_, i) => c + (i % 9) - 4 + (Math.floor(i / 9) - 4) * map.width).every(k => !map.walls[k])) return o } throw Error('no open ground') }
const RIDE = [0, 100, 0, 0, 0, -1, 0], GALLOP = [0, 100, 0, 0, 16, -1, 0]
const go = (s: any, args: number[], ticks: number) => { for (let i = 0; i < ticks; i++) s = send(s, 'go', args); return s }

test('the horse comes with the quiet saloon, stands by the office, and is got on and off with the button for doors', () => {
  let s = begin(); expect([R.horseOf(s.run), s.run.horse]).toEqual([null, null])
  s = withHorse(); expect(at(s, s.run.horse)).toBeGreaterThan(1.3); expect(at(s, s.run.horse)).toBeLessThan(5); const { x, y } = OPEN(); s.run.horse = { x, y, yaw: 0 }
  s = send(stand(s, { x: x - 1.2, y }), 'go', STILL); expect(R.offer(s.run)).toMatchObject({ kind: 'mount', text: 'Get on your horse' })
  s = send(s, 'go', USE); expect(s.run.fps.player.ride).toBeTruthy(); expect([at(s, { x, y }), R.horseOf(s.run)]).toEqual([0, null])
  s = go(s, GALLOP, 30); expect(R.offer(saved(s).run)).toMatchObject({ kind: 'off', text: 'Get off' }); const was = { ...s.run.fps.player }
  s = send(s, 'go', USE); expect(s.run.fps.player.ride).toBeUndefined(); expect(at(s, s.run.horse)).toBeCloseTo(0.79, 1); expect(Math.hypot(s.run.horse.x - was.x, s.run.horse.y - was.y)).toBeLessThan(0.3)
})
test('a ride to a door: the horse waits outside, clear of whoever comes out, and stays there', () => {
  let s = withHorse(); s = send(stand(s, s.run.horse), 'go', USE); const shop = R.doorNamed('General Store').spot
  // As near to the door as a horse gets.
  const beside = Array.from({ length: 200 }, (_, i) => ({ x: shop.x + (i % 20 - 10) / 6, y: shop.y + (Math.floor(i / 20) - 5) / 3, yaw: 0 })).filter(q => fps.horseRoom(R.worldOf(s.run), s.run.fps, q)).sort((a, b) => Math.hypot(a.x - shop.x, a.y - shop.y) - Math.hypot(b.x - shop.x, b.y - shop.y))[0]
  Object.assign(s.run.fps.player, { x: beside.x, y: beside.y }); s.run.fps.player.ride.yaw = 0; expect(R.offer(s.run)).toMatchObject({ kind: 'enter', text: 'Enter: General Store' })
  s = send(s, 'go', USE); expect([R.nameAt(s.run), s.run.fps.player.ride, R.horseOf(s.run)]).toEqual(['General Store', undefined, null]); const left = { ...s.run.horse }; expect(Math.hypot(left.x - shop.x, left.y - shop.y)).toBeLessThan(2)
  s = saved(leave(s)); expect(R.nameAt(s.run)).toBe('street'); expect(at(s, s.run.horse)).toBeGreaterThan(1.2); expect(at(s, s.run.horse)).toBeLessThan(4); expect(fps.horseRoom(R.worldOf(s.run), s.run.fps, s.run.horse)).toBe(true)
  const there = { ...s.run.horse }; s = leave(enter(s, 'Bank')); expect(s.run.horse).toEqual(there)
})
test('the coach takes the horse along, and a fall leaves it where it was', () => {
  let s = withHorse(); s.run.job = { seed: 7922, sort: 'showdown', danger: 3, done: false }; s = send(stand(s, s.run.horse), 'go', USE); s = send(stand(s, R.coachSpot), 'go', USE)
  expect([s.run.away, s.run.fps.player.ride]).toEqual([true, undefined]); expect(at(s, s.run.horse)).toBeLessThan(5); expect(s.run.fps.foes.filter((f: any) => f.kind === 'rider').length).toBe(0)
  s = send(stand(s, s.run.horse), 'go', USE); s = go(s, RIDE, 50); s.run.fps.player.ride.pace = 0; const p = { ...s.run.fps.player }; s.run.fps.player.hp = 1; s.run.fps.shots = [{ x: p.x + 1, y: p.y, z: 1.6, vx: -0.2, vy: 0, vz: 0, by: 'gunman', mine: false, damage: 9, splash: 0, life: 50 }]
  s = go(s, STILL, 20); expect([s.run.falls, s.run.wait > 0]).toEqual([1, true]); s = saved(go(saved(s), STILL, R.KNOCKED)); expect([s.run.fps.player.ride, s.run.fps.player.hp]).toEqual([undefined, 100]); expect(Math.hypot(s.run.horse.x - p.x, s.run.horse.y - p.y)).toBeLessThan(2.5)
})
test('a horse that stands in the way never blocks it', () => {
  let s = withHorse(); const h = { ...OPEN(), yaw: 0 }; s.run.horse = h
  for (const [x, y, to] of [[h.x - 2, h.y, 0], [h.x + 2.5, h.y, Math.PI], [h.x + 0.4, h.y - 2, Math.PI / 2], [h.x, h.y + 2, -Math.PI / 2]]) { stand(s, { x, y }); s.run.fps.player.yaw = to; s = go(s, RIDE, 75); expect((s.run.fps.player.x - h.x) * Math.cos(to) + (s.run.fps.player.y - h.y) * Math.sin(to), `from ${x}, ${y}`).toBeGreaterThan(1) }
})
test('the horse walks behind townsfolk and never runs into them, and turns are still free', () => {
  let s = withHorse(); s = send(stand(s, s.run.horse), 'go', USE); const who = R.people(s.run)[0], p = s.run.fps.player
  Object.assign(p, { x: who.x - 3, y: who.y }); p.ride.yaw = p.yaw = 0; if (!fps.horseRoom(R.worldOf(s.run), s.run.fps, { x: p.x, y: p.y, yaw: 0 })) return
  let least = 9; for (let i = 0; i < 90; i++) { s = send(s, 'go', GALLOP); const w = R.people(s.run)[0]; if (w.x > s.run.fps.player.x) least = Math.min(least, at(s, w)) } expect(s.run.fps.player.ride.pace).toBeLessThan(0.05); expect(least).toBeGreaterThan(0.9)
})
test('the ambush: five on foot, then two riders from around a corner, and it ends when all seven are down', () => {
  const ambush = (seed = 3) => { const s = enter(begin(seed), 'Saloon'); s.run.step = 2; s.run.fps.foes = []; s.run.cleared = [`${R.doorNamed('Saloon').id}/0`]; return leave(s) }, riders = (s: any) => s.run.fps.foes.filter((f: any) => f.kind === 'rider')
  let s = ambush(); expect([s.run.ambush, s.run.fps.foes.length, riders(s).length]).toEqual([true, 5, 0])
  s = play(s, { seed: 3 }, q => riders(q).length > 0, 20000); expect(riders(s).map((f: any) => f.id)).toEqual([6, 7]); expect(s.run.fps.foes.filter((f: any) => f.kind !== 'rider' && f.mode !== 'broken').length).toBeLessThan(2)
  const p = s.run.fps.player, w = R.worldOf(s.run); for (const f of riders(s)) { expect(at(s, f)).toBeGreaterThan(13); expect(fps.clearLine(w, s.run.fps, { ...p, z: p.z + 1.5 }, { ...f, z: f.z + 1.5 })).toBe(false) }
  // A reload in between brings nobody twice.
  s = play(saved(s), { seed: 3 }, q => !q.run.ambush, 20000); expect([s.run.ambush, s.run.beaten.filter((k: string) => k.startsWith('street')).length, s.run.cleared.includes('street/0')]).toEqual([false, 7, true])
  // A save from before there were riders has seven on foot, three of them down. It ends with the seventh.
  const old = JSON.parse(JSON.stringify(ambush())); old.run.fps.foes = [3, 4, 5, 6].map((n, i) => ({ ...old.run.fps.foes[i], id: n + 1, hp: 1 })); old.run.fps.nextId = 8; old.run.beaten = ['street/0/0', 'street/0/1', 'street/0/2']; delete old.run.horse
  let o = R.town.decode(old); expect(o.run.horse).toBeTruthy()
  o = play(o, { seed: 3 }, q => !q.run.ambush, 9000); expect([o.run.ambush, riders(o).length, o.run.beaten.length]).toEqual([false, 0, 7])
})
test('a showdown from before there were riders can always be won: nobody who is down hides the one it is about', () => {
  for (const danger of [1, 2, 3, 4, 5]) { let s = withHorse(); s.run.job = { seed: 7922, sort: 'showdown', danger, done: false }; s = send(stand(s, R.coachSpot), 'go', USE); expect(s.run.away).toBe(true)
    // The old list was longer, so somebody else may have stood in the place the leader has now. Then the player falls.
    const foot = s.run.fps.foes.length; s.run.beaten.push(...Array.from({ length: foot + 2 }, (_, i) => `${R.jobOf(s.run).id}:street/0/${i}`)); s.run.fps.foes = s.run.fps.foes.slice(-1); s.run.fps.player.hp = 1
    const p = s.run.fps.player; s.run.fps.shots = [{ x: p.x + 1, y: p.y, z: p.z + 0.9, vx: -0.2, vy: 0, vz: 0, by: 'gunman', mine: false, damage: 9, splash: 0, life: 50 }]; s = go(s, STILL, 20); expect(s.run.wait).toBeGreaterThan(0); s = go(s, STILL, R.KNOCKED + 1)
    expect(s.run.fps.foes.map((f: any) => f.kind), 'danger ' + danger).toContain('leader') }
})
test('a door that stays shut in a fight never keeps anybody in the saddle', () => {
  let s = withHorse(); s = send(stand(s, s.run.horse), 'go', USE); const shop = R.doorNamed('General Store').spot; Object.assign(s.run.fps.player, { x: shop.x, y: shop.y }); fps.addFoe(R.worldOf(s.run), s.run.fps, 'gunman', shop.x + 6, shop.y, true)
  expect(R.offer(s.run).kind).toBe('off')
})
test('a save in the street opens with the horse just where it was left', () => {
  let s = withHorse(); const { x, y } = OPEN(); s.run.horse = { x, y, yaw: 0 }; s = send(stand(s, { x: x - 1.2, y }), 'go', USE); expect(s.run.fps.player.ride).toBeTruthy()
  s = send(go(s, STILL, 30), 'go', USE); expect(s.run.fps.player.ride).toBeUndefined(); expect(at(s, s.run.horse)).toBeLessThan(1.2); expect(R.town.decode(JSON.parse(JSON.stringify(s))).run.horse).toEqual(s.run.horse)
})
test('a save with a horse in a wall gets it back by the office, and a broken one is refused', () => {
  const s = withHorse(), lost = JSON.parse(JSON.stringify(s)); lost.run.horse = { x: 1, y: 1, yaw: 0 }; expect(R.town.decode(lost).run.horse).toEqual(s.run.horse)
  for (const horse of [{ x: 1 }, 5, { x: 1, y: NaN, yaw: 0 }]) expect(() => R.town.decode({ ...JSON.parse(JSON.stringify(s)), run: { ...JSON.parse(JSON.stringify(s.run)), horse, at: { door: R.doorNamed('Bank').id, level: 0 } } })).toThrow()
  const riding = send(stand(withHorse(), s.run.horse), 'go', USE); Object.assign(riding.run.fps.player, { x: 1, y: 1 }); const back = R.town.decode(JSON.parse(JSON.stringify(riding))); expect([back.run.fps.player.ride, !!back.run.horse]).toEqual([undefined, true])
})
