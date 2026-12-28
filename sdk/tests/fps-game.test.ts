import { readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { pathToFileURL } from 'node:url'
import { beforeAll, expect, test } from 'vitest'
import { sdkCommand } from '../cli/main.js'
import { createRuntime } from '../runtime/index.js'
import * as fps from '../fps/index.js'
// @ts-expect-error plain JavaScript, shared with the browser playthrough
import { keys, player } from '../../tools/sdk/playthroughs/fps.mjs'
import { tmpTestDir } from './tmp-test-dir.js'

let R: any, manifest: any
beforeAll(async () => {
  const dir = join(tmpTestDir('sdk-signal-'), 'game')
  sdkCommand(['new', 'signal-check', dir, '--starter', 'fps'], process.cwd())
  writeFileSync(join(dir, 'package.json'), '{"type":"module"}')
  manifest = JSON.parse(readFileSync(join(dir, 'game.manifest.json'), 'utf8'))
  R = await import(pathToFileURL(join(dir, 'rules.js')).href)
})
const send = (s: any, type: string, args: unknown = null) => R.station.step(s, [{ type, args }])
const begin = (seed = 1, level = 0, mode = 'normal') => send({ ...R.station.init(seed), open: 2 }, 'start', { level, mode })
const STILL = [0, 0, 0, 0, 0, -1, 0]
const waiting = (s: any, ticks: number) => { for (let i = 0; i < ticks; i++) s = send(s, 'go', STILL); return s }
/** What a scripted player does now, as the command the screen would send. Aim help is Some. */
const hand = (s: any, memo: any, style?: string) => keys(player(fps, R.worldOf(s.run), s.run.fps, memo, style), s.run.fps.player.yaw, R.TOOL_LIST, 1)
/** From the first level to the end. Lost means out of packs, and more than 15 minutes on a level counts as lost too. */
function campaign(seed: number, style: string, mode = 'normal') {
  let s = begin(seed, 0, mode)
  const memo = { seed }
  for (;;) {
    while (!s.run.over && s.run.t < 54000) s = send(s, 'go', style === 'nothing' ? STILL : hand(s, memo, style))
    if (s.run.over !== 'won') return { won: false, level: s.run.level, stuck: !s.run.over, t: s.run.t }
    if (s.run.level === 2) return { won: true, level: 3, stuck: false, t: s.run.t }
    s = send(s, 'next')
  }
}
/** Puts the player on a place of the map, at the height of its floor. */
const stand = (s: any, x: number, y: number) => { const { map } = R.worldOf(s.run); Object.assign(s.run.fps.player, { x, y, z: map.floors[Math.floor(y) * map.width + Math.floor(x)], vz: 0 }); return s }
const thing = (s: any, kind: string) => R.worldOf(s.run).map.things.find((t: any) => t.kind === kind)
const quiet = (s: any) => { s.run.fps.foes = []; return s }

test('every level can be walked from the start to the exit, with every key, pickup and foe in reach', () => {
  R.LEVELS.forEach((level: any, i: number) => {
    const world: fps.World = R.WORLDS.normal[i], { map } = world, found = fps.explore(world), at = (t: any) => Math.floor(t.y) * map.width + Math.floor(t.x)
    expect([level.name, found.missed]).toEqual([level.name, []])
    expect(new Set(level.map.map((r: string) => r.length)).size).toBe(1)
    const locks = new Set(map.doors.map(d => d.key).filter(Boolean))
    expect([...found.keys].sort()).toEqual([...locks].sort())
    const start = map.things.find(t => t.kind === 'start')!, end = map.things.find(t => t.kind === (i < 2 ? 'exit' : 'array'))!
    expect(found.cells[at(end)]).toBe(true)
    // The locks matter: without a card the lift of level 2 cannot be reached.
    const shut = fps.walkField(world, { doors: map.doors.map(d => d.key ? 0 : 1) }, end.x, end.y)
    expect(shut[at(start)] === -1).toBe(i === 1)
    // Nobody can jump down to a place with no way on.
    const open = fps.walkField(world, { doors: map.doors.map(() => 1) }, end.x, end.y)
    expect(found.cells.flatMap((stood, cell) => stood && open[cell] < 0 ? [cell] : [])).toEqual([])
    // Lamps hang on walls, and there are few enough of everything for the picture.
    const walled = (t: any) => [1, -1, map.width, -map.width].some(d => map.walls[at(t) + d])
    expect(map.things.filter(t => t.kind === 'light').every(walled)).toBe(true)
    expect(Math.max(map.width, map.height)).toBeLessThanOrEqual(32)
    // Ledges: places to jump down from that cannot be climbed.
    const ledges = found.cells.filter((stood, c) => stood && [1, -1, map.width, -map.width].some(d => found.cells[c + d] && map.floors[c] - map.floors[c + d] > 1))
    expect(ledges.length, level.name).toBeGreaterThan(5)
    expect(map.things.some(t => t.kind === 'heater')).toBe(true)
    // Every hint in the texts has a place, and the other way round.
    expect(map.things.filter(t => t.kind.startsWith('hint')).map(t => t.kind).sort()).toEqual(Object.keys(level.hints).sort())
  })
  // Three tools and four foes, a boss last, each met somewhere.
  const kinds = new Set(R.WORLDS.normal.flatMap((w: any) => w.map.things.map((t: any) => t.kind)))
  for (const kind of ['arc', 'flare', 'mite', 'welder', 'mortar', 'hauler', 'array']) expect(kinds).toContain(kind)
})

test('a decent player wins about two times in three on normal', () => {
  const runs = Array.from({ length: 60 }, (_, i) => campaign(i + 1, 'decent')), won = runs.filter(r => r.won).length / runs.length
  console.log(`decent, normal: ${Math.round(won * 100)}% of ${runs.length}, lost on levels ${runs.filter(r => !r.won).map(r => r.level + 1)}`)
  expect(runs.filter(r => r.stuck)).toEqual([])
  expect(won).toBeGreaterThanOrEqual(0.6)
  expect(won).toBeLessThanOrEqual(0.75)
}, 120000)

test('holding fire does clearly worse, doing nothing always loses, and gentle is gentler than hard', () => {
  const rate = (style: string, mode: string, n: number) => Array.from({ length: n }, (_, i) => campaign(i + 1, style, mode)).filter(r => r.won).length / n
  const hold = rate('hold', 'normal', 24), nothing = [1, 2, 3, 4, 5].flatMap(seed => Object.keys(R.MODES).map(mode => campaign(seed, 'nothing', mode)))
  const gentle = rate('decent', 'gentle', 12), hard = rate('decent', 'hard', 40)
  console.log({ hold, gentle, hard, nothing: nothing.filter(r => r.won).length })
  expect(hold).toBeLessThan(0.3)
  expect(nothing.every(r => !r.won && !r.stuck && r.level === 0)).toBe(true)
  expect(gentle).toBeGreaterThan(0.85)
  expect(hard).toBeLessThan(0.45)
}, 120000)

test('a heater is where a broken player comes back, with one heat pack less', () => {
  let s = quiet(begin())
  const heater = thing(s, 'heater')
  s.run.fps.player.hp = 40
  s = waiting(stand(s, heater.x, heater.y), 1)
  expect(s.run.events).toContain('heater')
  // What happens after the heater is undone, but the clock is not turned back.
  s = waiting(stand(s, heater.x + 0.5, heater.y), 200)
  s.run.fps.items = []
  s.run.fps.player.hp = 0.001
  s.run.fps.marks.push({ kind: 'burst', x: s.run.fps.player.x, y: s.run.fps.player.y, z: s.run.fps.player.z, x2: s.run.fps.player.x, y2: s.run.fps.player.y, r: 1, born: 0, due: s.run.fps.t + 1, damage: 50, foe: 0, hit: false, from: { x: 1, y: 1, z: 0 } })
  s = waiting(s, 3)
  expect([s.run.falls, s.run.fps.player.hp, s.run.wait > 0]).toEqual([1, 0, true])
  s = waiting(s, 100)
  expect([s.run.packs, s.run.over, s.run.fps.player.hp]).toEqual([1, null, 60])
  expect(Math.hypot(s.run.fps.player.x - heater.x, s.run.fps.player.y - heater.y)).toBeLessThan(0.01)
  expect(s.run.fps.items.length).toBeGreaterThan(0)
  expect(s.run.t).toBeGreaterThan(300)
})

test('the last heat pack gone ends the run, and trying again starts the level whole', () => {
  let s = begin()
  s.run.packs = 0; s.run.wait = 2; s.run.fps.player.hp = 0
  s = waiting(s, 2)
  expect([s.run.over, s.open, s.run.packs]).toEqual(['lost', 2, 0])
  const seed = s.run.seed
  s = send(s, 'next')
  expect(s.run.over).toBe('lost')
  s = send(s, 'retry')
  expect([s.run.over, s.run.packs, s.run.t, s.run.fps.player.hp, s.run.seed]).toEqual([null, 2, 0, 100, seed + 1])
})

test('taking a key brings Mites from out of sight, more of them on hard', () => {
  const seen = Object.keys(R.MODES).map(mode => {
    let s = quiet(begin(3, 1, mode))
    const key = s.run.fps.items.find((i: any) => i.kind === 'orange')
    // The way there leads through open doors.
    s.run.fps.doors = s.run.fps.doors.map(() => 1)
    s = waiting(stand(s, key.x, key.y), 1)
    expect(s.run.fps.player.keys).toEqual(['orange'])
    expect(s.run.events).toContain('alarm')
    for (const f of s.run.fps.foes) expect(fps.clearLine(R.worldOf(s.run), s.run.fps, fps.eyes(R.worldOf(s.run), s.run.fps.player), { x: f.x, y: f.y, z: f.z + 0.4 })).toBe(false)
    return s.run.fps.foes.length
  })
  expect(seen).toEqual([1, 2, 3])
})

test('the lift ends a level, and tools, stores and heat packs go up with the player', () => {
  let s = quiet(begin())
  const exit = thing(s, 'exit')
  Object.assign(s.run.fps.player, { hp: 30, guns: ['bolt', 'arc'], gun: 'arc', ammo: { cells: 9, flares: 1 } })
  s.run.packs = 1; s.open = 0
  s = waiting(stand(s, exit.x, exit.y), 1)
  expect([s.run.over, s.open, s.best[0]]).toEqual(['won', 1, { normal: s.run.t }])
  const t = s.run.t
  s = waiting(s, 5)
  expect(s.run.t).toBe(t)
  s = send(s, 'next')
  expect([s.run.level, s.run.packs, s.run.over]).toEqual([1, 1, null])
  expect(s.run.fps.player).toMatchObject({ hp: 70, gun: 'arc', ammo: { cells: 9, flares: 1 }, keys: [] })
  // A slower run never lowers a best.
  const again = quiet(send(s, 'start', { level: 0, mode: 'normal' }))
  const slow = waiting(stand(waiting(again, 30), exit.x, exit.y), 1)
  expect(slow.run.over).toBe('won')
  expect(slow.best[0].normal).toBe(t)
})

test('the last level ends when the Array stops, and only then', () => {
  let s = begin(1, 2)
  const boss = s.run.fps.foes.find((f: any) => f.kind === 'array')
  s.run.fps.foes = [boss]
  s = waiting(s, 1)
  expect(s.run.over).toBeNull()
  // A phase calls for help.
  s = stand(s, boss.x - 2, boss.y)
  Object.assign(s.run.fps.player, { yaw: 0, hp: 100 })
  s.run.fps.foes[0].mode = 'walk'; s.run.fps.foes[0].hp = R.DRONES.array.hp * 0.66 + 1
  s = send(s, 'go', [0, 0, 0, 0, 1, 0, 2])
  expect(s.run.events).toContain('alarm')
  s.run.fps.foes[0].hp = 1; s.run.fps.player.next = 0
  for (let i = 0; i < 40 && !s.run.over; i++) s = send(s, 'go', [0, 0, 0, 0, 1, 0, 2])
  expect([s.run.over, s.won, s.open]).toEqual(['won', ['normal'], 2])
})

test('shots check height: a level one passes under a Welder on the walkway, an aimed one hits it', () => {
  const shoot = (pitch: number) => {
    let t = begin()
    t.run.fps.foes = t.run.fps.foes.filter((f: any) => f.kind === 'welder').slice(0, 1)
    const foe = t.run.fps.foes[0]
    t = stand(t, foe.x, 8.5)
    Object.assign(t.run.fps.player, { yaw: -Math.PI / 2, pitch })
    foe.ready = 1e6
    t = send(t, 'go', [0, 0, 0, 0, 1, 0, 0])
    return t.run.fps.foes[0].hp
  }
  expect(shoot(0)).toBe(R.DRONES.welder.hp)
  expect(shoot(Math.atan2(1.5 + 0.42 - 0.55, 6))).toBe(R.DRONES.welder.hp - 10)
})

test('someone who stands still is found after forty seconds', () => {
  let s = begin()
  s = waiting(s, R.IDLE - 1)
  const asleep = s.run.fps.foes.filter((f: any) => f.mode === 'asleep').length
  expect(asleep).toBeGreaterThan(0)
  s = waiting(s, 1)
  expect(s.run.events).toContain('found')
  expect(s.run.fps.foes.every((f: any) => f.mode !== 'asleep')).toBe(true)
  // One small step in time starts the count again.
  let t = waiting(send(waiting(begin(), R.IDLE - 5), 'go', [100, 0, 0, 0, 0, -1, 0]), 100)
  expect(t.run.idle).toBe(100)
})

test('a save in the middle of a level goes on to the same end, tick for tick', () => {
  const run = createRuntime(manifest, R.station, 7), memo = { seed: 4 }
  const order = (r: typeof run, type: string, args: unknown) => { r.enqueue({ tick: r.tick + 1, seq: 0, type, args } as any); r.step() }
  run.resume()
  order(run, 'start', { level: 0, mode: 'normal' })
  const go = () => { const args = hand(run.view(), memo); order(run, 'go', args); return args }
  // Past the heater and with somebody awake, so there is something to keep.
  while (!((run.view() as any).run.heater >= 0 && (run.view() as any).run.fps.foes.some((f: any) => f.mode === 'walk'))) go()
  const saved = JSON.parse(JSON.stringify(run.snapshot(2))), copy = createRuntime(manifest, R.station, 1, saved)
  expect(saved.state.run.back.items).toBeDefined()
  copy.resume()
  for (let i = 0; i < 2400; i++) order(copy, 'go', go())
  expect(copy.snapshot(3)).toEqual(run.snapshot(3))
})

test('broken saves are refused and nonsense commands do nothing', () => {
  const s = waiting(begin(2), 30)
  expect(R.station.decode(structuredClone(s))).toEqual(s)
  for (const spoil of [(s: any) => { s.open = 9 }, (s: any) => { s.best.pop() }, (s: any) => { s.best[0].easy = 4 }, (s: any) => { s.won = ['x'] }, (s: any) => { s.run.mode = 'toString' }, (s: any) => { s.run.level = 3 },
    (s: any) => { s.run.packs = 3 }, (s: any) => { s.run.heater = 0 }, (s: any) => { s.run.over = 'yes' }, (s: any) => { s.run.wait = 101 }, (s: any) => { s.run.back = null }, (s: any) => { s.run.fps.player.x = null }, (s: any) => { s.run.fps.player.x = 0.5 }, (s: any) => { delete s.run.fps.foes }]) {
    const bad = structuredClone(s)
    spoil(bad)
    expect(() => R.station.decode(bad), spoil.toString()).toThrow()
  }
  const same = JSON.stringify(s)
  for (const [type, args] of [['start', { level: 7, mode: 'normal' }], ['start', { level: 0, mode: 'constructor' }], ['start', null], ['go', null], ['go', [1, 2]], ['go', [NaN, 0, 0, 0, 0, 0, 0]], ['next', null], ['dance', 1]] as const) expect(JSON.stringify(send(structuredClone(s), type, args))).toBe(same)
  // Numbers far out of range are no faster than a full stick.
  const fast = send(structuredClone(s), 'go', [9e9, 9e9, 0, 0, 0, 99, 99]), p = fast.run.fps.player, was = s.run.fps.player
  expect(Math.hypot(p.x - was.x, p.y - was.y)).toBeLessThan(0.07)
  expect(send(s, 'erase')).toEqual(R.station.init(s.seed))
})

test('the texts are plain: no long dashes, and hints stay short', () => {
  const texts = R.LEVELS.flatMap((f: any) => [f.name, f.goal, ...Object.values(f.hints)]).concat(Object.values(R.TOOLS).map((t: any) => t.note), Object.values(R.MODES).map((m: any) => m.note))
  for (const text of texts) { expect(text).not.toMatch(/[\u2013\u2014]/); expect(text.length).toBeLessThan(100) }
})

test('stopping the boss with your last breath still wins', () => {
  const s = begin(1, 2), f = s.run.fps.foes.find((f: any) => f.kind === 'array'), p = s.run.fps.player
  // Both are one hit from the end, side by side, inside the same burst.
  Object.assign(f, { x: p.x + 0.8, y: p.y, z: p.z, hp: 1, mode: 'walk', ready: 1e6 })
  p.hp = 1
  const gun = Object.keys(R.TOOLS).find(k => R.TOOLS[k].splash)!
  s.run.fps.shots.push({ x: p.x + 0.4, y: p.y, z: p.z + 0.4, vx: 0, vy: 0, vz: 0, by: gun, mine: true, damage: 50, splash: 1.5, life: 1 })
  const after = waiting(s, 3)
  expect([after.run.fps.player.hp, after.run.over]).toEqual([0, 'won'])
})

test('a save with no health left and nothing under way is refused', () => {
  const s = waiting(begin(2), 30)
  for (const which of ['fps', 'back']) { const bad = structuredClone(s); bad.run[which].player.hp = 0; expect(() => R.station.decode(bad)).toThrow() }
})
