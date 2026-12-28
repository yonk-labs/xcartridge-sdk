import { readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { pathToFileURL } from 'node:url'
import { beforeAll, expect, test } from 'vitest'
import { sdkCommand } from '../cli/main.js'
import { createRuntime } from '../runtime/index.js'
// @ts-expect-error plain JavaScript, shared with the browser playthrough
import { beginner } from '../../tools/sdk/playthroughs/platformer.mjs'
import { tmpTestDir } from './tmp-test-dir.js'

let R: any, manifest: any
beforeAll(async () => {
  const dir = join(tmpTestDir('sdk-sky-'), 'game')
  sdkCommand(['new', 'sky-check', dir, '--starter', 'platformer'], process.cwd())
  writeFileSync(join(dir, 'package.json'), '{"type":"module"}')
  manifest = JSON.parse(readFileSync(join(dir, 'game.manifest.json'), 'utf8'))
  R = await import(pathToFileURL(join(dir, 'rules.js')).href)
})
// One finished run per route with all three stamps, as "keys x ticks". Found by a search over the same rules.
const routes: string[] = JSON.parse(readFileSync(new URL('./fixtures/sky-routes.json', import.meta.url), 'utf8'))
const tape = (text: string) => text.split(' ').flatMap(part => { const [keys, ticks] = part.split('x').map(Number); return Array(ticks).fill(keys) as number[] })
const foes = (run: any) => R.MAPS[run.level].foes.map((f: any) => ({ kind: f.kind, ...R.foeAt(f, run.t) }))
const play = (level: number, keys: (run: any) => number, limit = 60 * 120) => {
  const run = R.startRun(level)
  while (!run.done && run.t < limit) R.advance(run, keys(run))
  return run
}

test('every route can be finished with all three stamps, well inside the target time', () => {
  routes.forEach((text, level) => {
    const keys = tape(text), run = play(level, r => keys[r.t] ?? 0)
    expect([level, run.done, run.me.collected.length, run.deaths]).toEqual([level, true, 3, 0])
    const spare = R.LEVELS[level].target * 60 / run.t
    expect(spare).toBeGreaterThan(1.3)
    expect(spare).toBeLessThan(2.6)
  })
})

test('maps are whole: even rows, one start, one mailbox, three stamps, footing under what needs it', () => {
  for (const [i, level] of R.LEVELS.entries()) {
    const map = R.MAPS[i]
    expect(new Set(level.map.map((r: string) => r.length)).size).toBe(1)
    expect(map.spawn && map.exit && map.stamps.length === 3).toBe(true)
    for (const thing of [map.spawn, map.exit, ...map.posts, ...map.springs]) expect('#=').toContain(map.at(thing.col, thing.row + 1))
    for (const foe of map.foes) if (foe.kind === 'hedgehog') expect(foe.to - foe.from).toBeGreaterThan(1)
    expect(level.map.join('')).toMatch(/^[.#=^~wSM*Lohcz]+$/)
  }
})

test('no thorn patch needs a perfect jump', () => {
  // Run at each patch and jump at every possible moment, short, middle or long. A 4 tick window once ended a real player's game.
  let patches = 0
  R.LEVELS.forEach((l: any, level: number) => l.map.forEach((text: string, row: number) => {
    // Thorns and mushrooms with at most one bare tile between them are one patch. Route 3 has a plank over its long one.
    for (const m of text.matchAll(/\^(?:\.?[\^o])*/g)) {
      const col = m.index, end = col + m[0].length - 1
      if (l.map.slice(row - 2, row).some((r: string) => r.slice(col - 1, end).includes('='))) continue
      patches++
      let from = col, ok = 0
      while (col - from < 7 && '#='.includes(l.map[row + 1][from - 1]) && text[from - 1] !== '#') from--
      const clears = (at: number, hold: number) => {
        const run = R.startRun(level)
        run.gone = R.MAPS[level].foes.map((_: unknown, i: number) => i)
        run.me.body.x = from * 20 + 2; run.me.body.y = row * 20 + 2
        for (let t = 0; t < 260 && !run.deaths; t++) {
          R.advance(run, 2 | (t >= at && t < at + hold ? 4 : 0))
          if (run.me.body.grounded && run.me.body.x > (end + 1) * 20) return true
        }
        return false
      }
      for (let at = 0; at < 90; at++) if ([6, 12, 26].some(hold => clears(at, hold))) ok++
      expect(ok, `route ${level + 1}, column ${col}: ${m[0]}`).toBeGreaterThanOrEqual(12)
    }
  }))
  expect(patches).toBeGreaterThan(8)
})

test('a beginner who only runs right and jumps at trouble gets through the first route, and not through the last', () => {
  const first = play(0, r => beginner(r, R.MAPS[0], foes(r)))
  expect(first.done).toBe(true)
  expect(first.deaths).toBeLessThan(6)
  expect(play(7, r => beginner(r, R.MAPS[7], foes(r))).done).toBe(false)
})

test('standing still delivers nothing, and holding right alone never gets there', () => {
  R.LEVELS.forEach((_: unknown, level: number) => {
    const still = play(level, () => 0, 1800)
    expect([still.done, still.deaths]).toEqual([false, 0])
    expect(play(level, () => 2, 3600).done).toBe(false)
  })
})

test('a fall costs time, not stamps, and starts again at the lantern', () => {
  const keys = tape(routes[0]), run = R.startRun(0)
  while (run.post < 0) R.advance(run, keys[run.t] ?? 0)
  const stamps = [...run.me.collected]
  while (!run.deaths) R.advance(run, 2)
  while (!run.events.includes('respawn')) R.advance(run, 0)
  expect(run.me.collected).toEqual(expect.arrayContaining(stamps))
  expect(Math.floor(run.me.body.x / 20)).toBe(R.MAPS[0].posts[0].col)
})

test('a balloon carries its rider, and a storm warns before it strikes', () => {
  const run = R.startRun(3), deck = R.LEVELS[3].balloons[0]
  while (run.t !== 305) R.advance(run, 0)
  while (run.ride < 0 && run.t < 900) R.advance(run, run.me.body.x < deck.col * 20 + 20 ? 2 : 0)
  expect(run.ride).toBe(0)
  for (let i = 0; i < 20; i++) R.advance(run, 0)
  const from = run.me.body.x - R.balloonAt(deck, run.t).x
  for (let i = 0; i < 60; i++) R.advance(run, 0)
  expect(run.ride).toBe(0)
  expect(run.me.body.x - R.balloonAt(deck, run.t).x).toBeCloseTo(from, 3)
  const storm = R.MAPS[6].foes.find((f: any) => f.kind === 'storm')
  const states = Array.from({ length: 300 }, (_, t) => R.foeAt(storm, t).state)
  states.forEach((s, i) => { if (s === 'strike' && states[i - 1] !== 'strike' && i > 36) expect(states.slice(i - 30, i).every(x => x === 'warn')).toBe(true) })
})

test('a save in mid air goes on to the same finish, and broken saves are refused', () => {
  const keys = tape(routes[4]), run = createRuntime(manifest, R.sky, 7)
  const send = (r: typeof run, type: string, args: unknown = null) => { r.enqueue({ tick: r.tick + 1, seq: 0, type, args }); r.step() }
  ;(run.view() as any).open = 7
  const base = run.snapshot(1)
  const open = createRuntime(manifest, R.sky, 7, { ...base, state: { ...(base.state as object), open: 7 } })
  open.resume()
  send(open, 'start', 4)
  for (let i = 0; i < 400; i++) send(open, 'keys', keys[i])
  const saved = JSON.parse(JSON.stringify(open.snapshot(2))), copy = createRuntime(manifest, R.sky, 7, saved)
  copy.resume()
  for (const r of [open, copy]) for (let i = 400; i < keys.length; i++) send(r, 'keys', keys[i])
  expect(copy.view()).toEqual(open.view())
  expect((copy.view() as any).last).toMatchObject({ level: 4, stamps: 3, record: true })
  for (const spoil of [(s: any) => { s.open = 9 }, (s: any) => { s.best.pop() }, (s: any) => { s.run.level = 8 }, (s: any) => { s.run.me.body.x = null }, (s: any) => { s.run.me.collected = [5] }, (s: any) => { s.run.post = 4 }, (s: any) => { delete s.run.puffs }]) {
    const bad = structuredClone(saved.state)
    spoil(bad)
    expect(() => R.sky.decode(bad)).toThrow(/Broken save/)
  }
})

test('a save from the old one screen demo starts fresh instead of crashing', () => {
  const old = { gameId: manifest.id, saveVersion: 1, revision: 9, seed: 103, tick: 500, pending: [], backlog: 0, state: { body: { x: 30, y: 162 }, t: 500, status: 'alive', collected: [], events: [] } }
  const run = createRuntime(manifest, R.sky, 103, old as any)
  expect(run.view()).toEqual(R.sky.init())
  expect(run.snapshot(10).saveVersion).toBe(2)
})

test('routes open one at a time and a slower run never lowers a best', () => {
  let s = R.sky.init()
  const send = (type: string, args: unknown = null) => { s = R.sky.step(s, [{ type, args }]) }
  send('start', 1)
  expect(s.run).toBeNull()
  const deliver = () => { send('start', 0); for (const k of tape(routes[0])) send('keys', k) }
  deliver()
  const best = structuredClone(s.best[0])
  expect([s.open, R.stars(0, s.best[0])]).toEqual([1, 3])
  // The same run after ten seconds of waiting is slower and collects fewer stamps.
  send('start', 0); for (let i = 0; i < 600; i++) send('keys', 0)
  while (!s.run.done && s.run.t < 7200) send('keys', beginner(s.run, R.MAPS[0], foes(s.run)))
  expect(s.last.record).toBe(false)
  expect(s.best[0]).toEqual(best)
  send('erase')
  expect(s).toEqual(R.sky.init())
})
