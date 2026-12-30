import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { pathToFileURL } from 'node:url'
import { expect, test } from 'vitest'
import { createRuntime } from '../runtime/index.js'
import { sdkCommand } from '../cli/main.js'
import { tmpTestDir } from './tmp-test-dir.js'
const dir = join(tmpTestDir('sdk-physics-'), 'farm')
sdkCommand(['new', 'farm', dir, '--starter', 'physics'], process.cwd())
const load = (f: string) => import(/* @vite-ignore */ pathToFileURL(join(dir, f)).href) as Promise<any>
const [{ farm, bird, launch, KINDS, LONGEST }, { LEVELS }, { path, aimOf }, exact] = await Promise.all(['rules.js', 'levels.js', 'draw.js', 'planck.js'].map(load))

const open = (level: number) => farm.step({ ...farm.init(), open: LEVELS.length - 1 }, [{ type: 'start', args: level }])
const fire = (s: any, [angle, power]: number[]) => farm.step(structuredClone(s), [{ type: 'fire', args: [angle, power] }])
const finish = (s: any, tap?: number) => { while (s.shot) s = farm.step(s, tap && s.shot.t === tap ? [{ type: 'tap', args: null }] : []); return s }

test.each(LEVELS.map((l: any, i: number) => [l.name, i]))('%s can be won: its stored answer still works', (...[, i]: any[]) => {
  let s = open(i as number)
  for (const [angle, power, tap] of LEVELS[i as number].answer) s = finish(fire(s, [angle, power]), tap)
  expect(s.end).toBe('won')
  expect(s.best[i as number]).toBe(Math.min(3, 1 + LEVELS[i as number].shots.length - LEVELS[i as number].answer.length))
})

test('every shed stands by itself, and no crow leaves before it is hit', () => {
  for (let i = 0; i < LEVELS.length; i++) {
    const before = open(i)
    let after = before
    for (let shot = 0; shot < 2; shot++) after = finish(fire(after, [850, 0])) // Almost straight up: it comes down beside the catapult and touches nothing.
    expect(after.pieces.length, LEVELS[i].name).toBe(before.pieces.length)
    after.pieces.forEach((p: any, n: number) => expect(Math.hypot(p.x - before.pieces[n].x, p.y - before.pieces[n].y), LEVELS[i].name + ' ' + p.k).toBeLessThan(0.1))
  }
})

test('a save in the middle of any shot goes on exactly as if nobody had left', () => {
  const manifest = JSON.parse(readFileSync(join(dir, 'game.manifest.json'), 'utf8'))
  const go = (run: any, n: number) => { for (let i = 0; i < n; i++) run.step(); return run }
  const begin = () => { const run = createRuntime<any, any>(manifest, farm, 1); run.enqueue({ tick: 1, seq: 0, type: 'start', args: 0 }); run.enqueue({ tick: 1, seq: 1, type: 'fire', args: LEVELS[0].answer[0] }); return go(run, 1) }
  const whole = go(begin(), 400).view()
  for (const at of [1, 47, 90, 180]) {
    const half = go(begin(), at), saved = JSON.parse(JSON.stringify(half.snapshot(1))), next = createRuntime<any, any>(manifest, farm, 1, saved)
    expect(next.view()).toEqual(half.view())
    next.resume(); expect(go(next, 400 - at).view()).toEqual(whole)
  }
})

test('a pumpkin on the head of a crow counts', () => {
  // The owner's own four shots in the Hay Loft, from a play log. The last one came down on the head of a crow, and nothing happened.
  let s = open(1)
  for (const aim of [[421, 310], [382, 424], [312, 493]]) s = finish(fire(s, aim))
  expect(s.pieces.filter((p: any) => bird(p.k)).length).toBe(1)
  expect(finish(fire(s, [451, 348])).end).toBe('won')
  // In the open: the shot rolls into both. The crow goes, the king needs a beating.
  const field = { ...open(1), pieces: [{ k: 'crow', x: 13, y: 0.4, a: 0, hurt: 0 }, { k: 'king', x: 17, y: 0.62, a: 0, hurt: 0 }] }
  expect(finish(fire(field, [100, 200])).pieces.map((p: any) => p.k)).toEqual(['king'])
})

test('the aim follows the drag without a jump, whichever way it is drawn', () => {
  expect(aimOf(10, 10, 190)).toBeNull()
  expect(aimOf(100, 60, 190)).toEqual({ angle: 310, power: 487 })
  expect(aimOf(-100, -60, 190)).toEqual(aimOf(100, 60, 190)) // Pushed forward instead of pulled back.
  // Half a turn around the start, a degree at a time: from too flat over the whole range to too steep.
  const turn = Array.from({ length: 170 }, (_, i) => aimOf(100 * Math.cos((i - 40) * Math.PI / 180), 100 * Math.sin((i - 40) * Math.PI / 180), 190).angle)
  expect(turn[0]).toBe(0); expect(turn[169]).toBe(850)
  turn.slice(1).forEach((a, i) => expect(a - turn[i]).toBeGreaterThanOrEqual(0)); turn.slice(1).forEach((a, i) => expect(a - turn[i]).toBeLessThanOrEqual(11))
})

test('the dots of the aiming line are where the pumpkin really flies', () => {
  let s = fire(open(4), [600, 700])
  const dots = path(600, 700, 48, 1)
  for (let t = 1; t <= 48; t++) { const p = s.shot && farm.project(s).things.at(-1); expect(Math.hypot(p.x - dots[t - 1].x, p.y - dots[t - 1].y), 'tick ' + t).toBeLessThan(0.02); s = farm.step(s, []) }
  expect(launch(0, 1000).vx).toBeGreaterThan(launch(0, 0).vx)
})

test('the physics uses no math that browsers round differently', () => {
  expect(readFileSync(join(dir, 'planck.js'), 'utf8')).not.toMatch(/Math\.(sin|cos|tan|atan2?|asin|acos|pow|exp|log|hypot)\b/)
  expect(readFileSync(join(dir, 'rules.js'), 'utf8')).not.toMatch(/Math\.(sin|cos|tan|atan2?|pow|exp|log|hypot|random)| \*\* /)
  for (let i = -900; i < 900; i++) { const x = i * 0.037; expect(exact.sin(x)).toBeCloseTo(Math.sin(x), 12); expect(exact.cos(x)).toBeCloseTo(Math.cos(x), 12) }
})

test('melons burst once, kegs blow up, a wild shot ends, and nonsense is refused', () => {
  const melons = LEVELS.findIndex((l: any) => l.shots[0] === 'm')
  let s = fire(open(melons), [450, 500]); for (let i = 0; i < 20; i++) s = farm.step(s, [])
  s = farm.step(s, [{ type: 'tap', args: null }]); expect(farm.project(s).things.filter((o: any) => o.k === 'slice')).toHaveLength(3)
  s = farm.step(s, [{ type: 'tap', args: null }]); expect(s.news.filter((n: any) => n.type === 'burst')).toHaveLength(1)
  const powder = LEVELS.findIndex((l: any) => l.name === 'The Powder Store'), seen = new Set()
  let k = fire(open(powder), [50, 800]); while (k.shot) { k = farm.step(k, []); k.news.forEach((n: any) => seen.add(n.type)) } expect(seen.has('boom')).toBe(true)
  let n = 0, far = fire(open(0), [450, 1000]); while (far.shot && n < 2000) { far = farm.step(far, []); n++ } expect(far.shot).toBeNull(); expect(far.pieces.every((p: any) => KINDS[p.k] && !['pumpkin', 'melon', 'slice'].includes(p.k))).toBe(true)
  for (const args of [[-1, 0], [0, 1001], [1.5, 0], null, ['1', 0]]) expect(farm.step(open(0), [{ type: 'fire', args }]).shot).toBeNull()
  const good = open(0)
  for (const broken of [null, { ...good, level: 99 }, { ...good, left: 'px' }, { ...good, pieces: [{ k: 'constructor', x: 0, y: 0, a: 0, hurt: 0 }] }, { ...good, pieces: [{ ...good.pieces[0], x: NaN }] }, { ...good, shot: { kind: 'pumpkin', angle: 1, power: 1, t: 1e9, tap: null } }]) expect(() => farm.decode(broken)).toThrow('Broken save')
})

test('a save from before a new level still opens, and numbers that break the physics do not', () => {
  const done = { ...farm.init(), open: LEVELS.length - 2, best: LEVELS.slice(1).map(() => 2) } // The game had one level less, and all were won.
  const now = farm.decode(structuredClone(done))
  expect(now.best).toEqual([...LEVELS.slice(1).map(() => 2), 0]); expect(now.open).toBe(LEVELS.length - 1)
  const good = open(0)
  for (const wild of [{ a: 1e308 }, { x: -1e9 }, { y: 1e300 }, { hurt: 1e20 }]) expect(() => farm.decode({ ...good, pieces: [{ ...good.pieces[0], ...wild }] })).toThrow('Broken save')
})
