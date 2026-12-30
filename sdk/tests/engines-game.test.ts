import { readFileSync, readdirSync } from 'node:fs'
import { join } from 'node:path'
import { pathToFileURL } from 'node:url'
import { expect, test } from 'vitest'
import { createRuntime } from '../runtime/index.js'
import { sdkCommand } from '../cli/main.js'
import { tmpTestDir } from './tmp-test-dir.js'
// @ts-expect-error A plain script of the browser tests.
import { pilot as fly } from '../../tools/sdk/playthroughs/engines.mjs'
const dir = join(tmpTestDir('sdk-engines-'), 'bee')
sdkCommand(['new', 'bee', dir, '--starter', 'engines'], process.cwd())
const { garden, look, worth, speed, starsFor, STARS, ROUND, HIVE, FULL, W, H } = await import(/* @vite-ignore */ pathToFileURL(join(dir, 'rules.js')).href) as any

const manifest = { id: 'bee-line', version: '0.1.0', saveVersion: 1, renderer: 'webgl', scheduler: 'fixed', tickHz: 30, profile: 'action', offline: true, budgets: { initialJsKB: 700, maxDpr: 2 } } as const
const pilot = (carry: number, careful: boolean) => (s: any): number[] => fly(s, look, HIVE, carry, careful)
const round = (seed: number, fly: (s: any) => number[]) => {
  let s = garden.step(garden.init(null, seed), [{ type: 'start' }])
  while (s.on) s = garden.step(s, [{ type: 'fly', args: fly(s) }])
  return s
}
const mean = (fly: (s: any) => number[]) => { let sum = 0; for (let i = 1; i <= 40; i++) sum += round(i * 97, fly).score; return sum / 40 }

test('a bigger load is worth more and flies slower', () => {
  expect([1, 2, 3, 6].map(worth)).toEqual([10, 30, 60, 210])
  expect(speed(2)).toBeGreaterThan(3.3); expect(speed(3)).toBeLessThan(3.3)
})

test('waiting earns nothing, and how much you carry is a real choice', () => {
  const [wait, one, blind, best] = [mean(() => [0, 0]), mean(pilot(1, true)), mean(pilot(6, false)), mean(pilot(4, true))]
  expect(wait).toBe(0)
  expect(blind).toBeLessThan(one)            // Filling up without looking is the worst plan,
  expect(best).toBeGreaterThan(one * 1.5)    // and a good load with an eye on the wasps the best.
  expect(starsFor(blind)).toBe(0); expect(starsFor(one)).toBe(1); expect(starsFor(best)).toBe(2)
  expect(STARS[2]).toBeLessThan(Math.max(...Array.from({ length: 40 }, (_, i) => round((i + 1) * 97, pilot(4, true)).score)))
})

/** The game as the page runs it: one command for each tick. */
const play = (ticks: number, saved?: any, seed = 7) => {
  const run = createRuntime<any, any>(manifest, garden, seed, saved)
  run.resume()
  if (!saved) { run.enqueue({ tick: 1, seq: 0, type: 'start', args: null }); run.step() }
  for (let i = 0; i < ticks; i++) { run.enqueue({ tick: run.tick + 1, seq: 0, type: 'fly', args: pilot(4, true)(run.view()) }); run.step() }
  return run
}

test('drawing cannot change a round: with or without pictures, and through a save, it ends the same', () => {
  const whole = play(900).view(), half = play(450)
  expect(half.view().score).toBeGreaterThan(0)
  const seen = createRuntime<any, any>(manifest, garden, 7)
  seen.enqueue({ tick: 1, seq: 0, type: 'start', args: null }); seen.step()
  for (let i = 0; i < 900; i++) {
    const before = seen.view()
    seen.enqueue({ tick: seen.tick + 1, seq: 0, type: 'fly', args: pilot(4, true)(before) }); seen.step()
    const picture = look(before, seen.view(), 0.5); picture.bee.x = 99; picture.flowers.length = 0 // An engine that misbehaves.
  }
  expect(seen.view()).toEqual(whole)
  expect(play(450, JSON.parse(JSON.stringify(half.snapshot(1)))).view()).toEqual(whole)
})

test('the rules know no engine, and each engine is only in its own file', () => {
  const code = Object.fromEntries(readdirSync(dir).filter(f => f.endsWith('.js')).map(f => [f, readFileSync(join(dir, f), 'utf8')]))
  expect([...code['rules.js'].matchAll(/from '(.*?)'/g)].map(m => m[1])).toEqual(['./sdk.js'])
  expect(code['rules.js']).not.toMatch(/import\(|document|window|requestAnimationFrame|Phaser|THREE/)
  const uses = (file: string) => Object.keys(code).filter(f => f !== 'sw.js' && new RegExp(`from '\\./${file}'`).test(code[f]))
  expect([uses('phaser.js'), uses('three.js')]).toEqual([['draw-phaser.js'], ['draw-three.js']])
  for (const f of ['draw-phaser.js', 'draw-three.js']) expect(code[f], f).not.toMatch(/sdk\.js|enqueue|createRuntime/)
})

test('the picture moves between two ticks, stays in the garden and survives a new round', () => {
  const run = play(200), before = run.view()
  run.enqueue({ tick: run.tick + 1, seq: 0, type: 'fly', args: [8, 0] }); run.step()
  const [a, m, b] = [0, 0.5, 1].map(t => look(before, run.view(), t))
  expect(m.bee.x).toBeCloseTo((a.bee.x + b.bee.x) / 2)
  for (const p of [b.bee, ...b.wasps, ...b.flowers]) expect(p.x >= 0 && p.x <= W && p.y >= 0 && p.y <= H).toBe(true)
  const fresh = garden.step(structuredClone(run.view()), [{ type: 'start' }])
  expect(look(run.view(), fresh, 0).bee).toMatchObject({ x: HIVE.x, load: 0 }) // It does not slide home from the last round.
})

test('a full bee takes no more, a sting costs the load, and nonsense is refused', () => {
  const s = garden.step(garden.init(null, 3), [{ type: 'start' }])
  const at = look(s, s, 1).flowers[0]
  const full = garden.step({ ...structuredClone(s), bee: { ...s.bee, x: at.x, y: at.y, load: FULL } }, [{ type: 'fly', args: [0, 0] }])
  expect(full.bee.load).toBe(FULL)
  const hit = structuredClone(s); Object.assign(hit.bee, { x: 3, y: 4.8, load: 5 }); Object.assign(hit.wasps[0], { x: 3.2, y: 4.8, chase: 40 })
  const after = garden.step(hit, [{ type: 'fly', args: [0, 0] }])
  expect([after.bee.load, after.bee.stung, after.score]).toEqual([0, 30, 0])
  for (const args of [[9, 0], [0.5, 0], ['8', 0], null, [NaN, 0]]) expect(garden.step(structuredClone(s), [{ type: 'fly', args }]).t).toBe(0)
  for (const broken of [null, { ...s, bee: null }, { ...s, t: ROUND + 1 }, { ...s, wasps: s.wasps.map((w: any) => ({ ...w, tx: null })) }, { ...s, flowers: s.flowers.map(() => ({})) }, { ...s, bee: { ...s.bee, x: NaN } }]) expect(() => garden.decode(broken)).toThrow('Broken save')
})

test('a save from before a new flower or wasp keeps the records and ends that round', () => {
  const s = garden.step(garden.init(null, 5), [{ type: 'start' }]), old = { ...structuredClone(s), best: 480, rounds: 3, told: 40, flowers: s.flowers.slice(1) }
  const now = garden.decode(old)
  expect([now.on, now.best, now.rounds, now.told, now.flowers.length]).toEqual([false, 480, 3, 40, s.flowers.length])
  expect(garden.step(now, [{ type: 'start' }]).on).toBe(true)
  expect(garden.decode(structuredClone(s))).toEqual(s)
})
