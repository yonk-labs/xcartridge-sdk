import { readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { pathToFileURL } from 'node:url'
import { beforeAll, describe, expect, test, vi } from 'vitest'
import { sdkCommand } from '../cli/main.js'
import * as rts from '../rts/index.js'
// @ts-expect-error plain JavaScript, shared with the browser playthrough
import { beginner } from '../../tools/sdk/playthroughs/rts-head.mjs'
import { tmpTestDir } from './tmp-test-dir.js'

vi.setConfig({ testTimeout: 60_000, hookTimeout: 60_000 }) // Whole battles are fought here.

type Game = { dir: string; rules: any; land: any; data: any }
const games = {} as Record<'rts' | 'rts-2d', Game>
beforeAll(async () => {
  for (const starter of ['rts', 'rts-2d'] as const) {
    const dir = join(tmpTestDir('sdk-supply-'), 'game')
    sdkCommand(['new', 'supply-check', dir, '--starter', starter], process.cwd()); writeFileSync(join(dir, 'package.json'), '{"type":"module"}')
    const [rules, land, data] = await Promise.all(['rules', 'land', 'data'].map(f => import(pathToFileURL(join(dir, f + '.js')).href))); games[starter] = { dir, rules: rules.rules, land, data }
  }
})
const begin = (g: Game, map: number, level = 'easy', seed = 1) => g.rules.step(g.rules.init(seed), [{ type: 'begin', args: { map, seed, level } }])
const seeded = (n: number) => { n = n * 7919 + 13; return () => (n = n * 16807 % 2147483647) / 2147483647 }
/** A careful beginner, who does something every 1 to 4 seconds, until the battle is over. */
function play(g: Game, map: number, level: string, seed: number) {
  let s = begin(g, map, level, seed), next = 0; const head = beginner(rts), dice = seeded(seed), { land } = g.land.worldOf(s.ask)
  while (s.battle.won === null && s.battle.tick < 20 * 60 * 40) { let o = null; if (s.battle.tick >= next) { o = head(s.battle, land); next = s.battle.tick + (o ? 25 + dice() * 50 : 10) } s = g.rules.step(s, o ? [o] : []) }
  return s
}

describe('Supply Line, in 3D and flat', () => {
  test('a refinery is offered on a field with room, not on a nearer one that is blocked', async () => {
    const { oilNear, refineryOn } = await import(pathToFileURL(join(games.rts.dir, 'field.js')).href), s = begin(games.rts, 0), { land } = games.rts.land.worldOf(s.ask), b = structuredClone(s.battle)
    b.sides[0].seen.fill(2); const [x, y] = land.starts[0], first = oilNear(b, land, x, y), [i, j] = first
    expect(refineryOn(b, land, first, i, j)).toBeTruthy()
    // Barracks right beside the oil.
    b.houses.push({ ...structuredClone(b.houses[0]), id: 999, kind: 'barracks', x: i + 1, y: j - 3, w: rts.HOUSES.barracks.w, h: rts.HOUSES.barracks.h }, { ...structuredClone(b.houses[0]), id: 998, kind: 'barracks', x: i - 1 - rts.HOUSES.barracks.w, y: j - 3, w: rts.HOUSES.barracks.w, h: rts.HOUSES.barracks.h }); b.version++
    expect(refineryOn(b, land, first, i, j)).toBeUndefined()
    const next = oilNear(b, land, x, y); expect(next).not.toEqual(first); expect(refineryOn(b, land, next, ...next)).toBeTruthy()
  })
  test('the flat version has the same lands, so the same orders give the same battle', () => {
    for (const [map] of games.rts.data.MAPS.entries()) {
      const [a, b] = [games.rts, games['rts-2d']].map(g => g.land.worldOf({ map, seed: g.data.MAPS[map].seed }).land); expect([b.width, b.height, b.starts, b.oil]).toEqual([a.width, a.height, a.starts, a.oil])
      expect(Buffer.from(b.ground).equals(Buffer.from(a.ground)), 'ground of ' + map).toBe(true); expect([...b.heights], 'heights of ' + map).toEqual([...a.heights])
    }
    const [a, b] = [games.rts, games['rts-2d']].map(g => { let s = begin(g, 1, 'hard', 5); for (let i = 0; i < 2400; i++) s = g.rules.step(s, []); return g.rules.encode(s) }); expect(b).toEqual(a)
  })
  test('there is a photo of everybody and everything in every state', () => {
    const { dir, data } = games['rts-2d'], art = (n: string) => JSON.parse(readFileSync(join(dir, 'art', n), 'utf8')), things = art('things.json'), men = art('men.json'), motors = art('motors.json'), big = (f?: number[]) => !!f && f[2]! > 3 && f[3]! > 3
    for (const kind of Object.keys(rts.HOUSES)) { for (const side of [0, 1]) expect(big(things[`${kind}-${side}`]), kind).toBe(true); if (!['wall', 'sandbags', 'gate', 'airfield'].includes(kind)) expect(big(things[kind + '-gone']), kind).toBe(true) }
    for (const { terrain } of data.MAPS) for (const kind of ['tree', 'rock']) expect(big(things[`${kind}-${terrain}-0`]), kind + terrain).toBe(true)
    for (const kind of Object.keys(data.PEOPLE)) for (const side of [0, 1]) for (const [pose, n] of Object.entries(men.moves as Record<string, number>)) for (let d = 0; d < 5; d++) for (let k = 0; k < n; k++) expect(big(men.frames[`${kind}-${side}-${pose}-${d}-${k}`]), kind + pose).toBe(true)
    for (const kinds of data.VEHICLES) for (const [q, kind] of Object.entries(kinds as Record<string, string>)) for (let i = 0; i < 16; i++) { expect(big(motors.frames[`${kind}-${i}`]), kind).toBe(true); if (!(rts.SQUADS as any)[q].flies) expect(big(motors.frames[`${kind}-top-${i}`]), kind + ' turret').toBe(true) }
  })
  test('orders are taken while time stands still', () => {
    const g = games.rts; let s = begin(g, 0); const [q] = s.battle.squads.filter((q: any) => q.side === 0 && q.kind === 'rifles'), { tick } = s.battle
    s = g.rules.step(s, [{ type: 'hold' }, { type: 'charge', args: { ids: [q.id], x: q.x - 6, y: q.y + 4 } }]); expect(s.battle.tick).toBe(tick); expect(s.battle.squads.find((o: any) => o.id === q.id).order.do).toBe('charge')
  })
  test('a save in the middle goes on as if nothing happened, and a broken one is refused', () => {
    const g = games['rts-2d']; let a = begin(g, 2, 'normal', 9); for (let i = 0; i < 900; i++) a = g.rules.step(a, []); const save = JSON.parse(JSON.stringify(g.rules.encode(a))); let b = g.rules.decode(save); for (let i = 0; i < 900; i++) { a = g.rules.step(a, []); b = g.rules.step(b, []) }
    expect(g.rules.encode(b)).toEqual(g.rules.encode(a))
    for (const spoil of [(v: any) => { v.record.easy.won = -1 }, (v: any) => { v.ask.map = 7 }, (v: any) => { v.battle = null }, (v: any) => { v.battle.squads[0].x = 'left' }]) { const v = structuredClone(save); spoil(v); expect(() => g.rules.decode(v)).toThrow('Broken save') }
  })
  test('giving up counts as lost, once', () => { const g = games.rts; let s = begin(g, 0, 'hard'); s = g.rules.step(s, [{ type: 'yield' }]); s = g.rules.step(s, []); expect(s.record.hard).toEqual({ won: 0, lost: 1, best: 0 }) })
  // One land once gave the player nothing after minute five, and the average over many lands did not show it. So every map on the list is played by itself.
  test.each([0, 1, 2])('a careful beginner beats Easy on map %i', map => {
    const all = [3, 4, 5].map(seed => play(games.rts, map, 'easy', seed)); expect(all.filter(s => s.battle.won === 0).length).toBeGreaterThanOrEqual(2); expect(all[0].record.easy.won + all[0].record.easy.lost).toBe(1)
    for (const s of all) expect(s.battle.tick / 1200).toBeGreaterThan(5)
  })
})

test('beside a squad of yours, a finger means the ground when somebody waits for an order', async () => {
  const { picker } = await import(pathToFileURL(join(games.rts.dir, 'field.js')).href), b = { squads: [{ id: 1, side: 0, kind: 'engineers' }, { id: 2, side: 1, kind: 'engineers', x: 0, y: 0 }] }
  const units = new Map([[1, { x: 100, y: 100, z: 0 }], [2, { x: 200, y: 100, z: 0 }]]), { squadAt } = picker({ units, seenAt: () => 2, project: (x: number, y: number) => [x, y], scale: () => 10 })
  const at = (x: number, busy: boolean, touch = true) => squadAt(b, x, 100, touch, busy)?.id
  expect([at(130, false), at(130, true), at(110, true)]).toEqual([1, undefined, 1]); expect([at(172, true), at(172, false)], 'a foe stays easy to hit').toEqual([2, 2]); expect(at(130, false, false)).toBe(undefined)
})
