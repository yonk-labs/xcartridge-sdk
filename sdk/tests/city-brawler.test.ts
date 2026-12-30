import { readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { pathToFileURL } from 'node:url'
import { beforeAll, expect, test, vi } from 'vitest'
import { sdkCommand } from '../cli/main.js'
import { createRuntime } from '../runtime/index.js'
import * as places from '../places/index.js'
// @ts-expect-error plain JavaScript, shared with the browser playthrough
import { SHOPPING, SKILLS, player } from '../../tools/sdk/playthroughs/city-brawler.mjs'
import { tmpTestDir } from './tmp-test-dir.js'

vi.setConfig({ testTimeout: 60_000, hookTimeout: 60_000 }) // Whole games are played here.

let R: any, D: any, manifest: any
beforeAll(async () => {
  const dir = join(tmpTestDir('sdk-alley-'), 'game')
  sdkCommand(['new', 'alley-check', dir, '--starter', 'city-brawler'], process.cwd())
  writeFileSync(join(dir, 'package.json'), '{"type":"module"}')
  manifest = JSON.parse(readFileSync(join(dir, 'game.manifest.json'), 'utf8'))
  ;[R, D] = await Promise.all(['rules.js', 'data.js'].map(file => import(pathToFileURL(join(dir, file)).href)))
})
const S = 40, send = (s: any, type: string, args: unknown = null) => R.brawl.step(s, [{ type, args }])
const begin = (seed = 1, mode = 'normal', shift = false) => send(R.brawl.init(seed), 'start', { mode, shift })
const PUNCH = 1, KICK = 2, JUMP = 4, GRAB = 8, SPIN = 16
/** Goes on for some ticks. The buttons are pressed in the first one. Returns everything that happened. */
const go = (s: any, ticks = 1, bits = 0, x = 0, y = 0) => { const events: any[] = []; for (let i = 0; i < ticks; i++) { send(s, 'go', [x, y, i ? 0 : bits]); events.push(...s.run.events) } return events }
/** The first fight of an alley, with only these thugs in it, the first one right in front of Dee and none of them in a hurry. */
function ring(kinds: string[], { gap = 28, mode = 'normal' } = {}) {
  const s = begin(1, mode), r = s.run, p = R.placeOf(r), x = p.stops[0], c = p.belt[x]
  Object.assign(r.hero, { x: x * S, y: (c.top + c.end) / 2 * S, facing: 1, invuln: 0 })
  while (!r.lock) go(s)
  r.boxes = []; r.items = []; r.wave = 1; r.foes = r.foes.slice(0, 1)
  while (r.foes.length < kinds.length) r.foes.push(structuredClone({ ...r.foes[0], id: 'f' + (90 + r.foes.length) }))
  kinds.forEach((kind, i) => Object.assign(r.foes[i], { kind, hp: D.FOES[kind].hp, full: D.FOES[kind].hp, poise: D.FOES[kind].poise ?? 0, x: r.hero.x + gap + i * 60, y: r.hero.y, facing: -1, state: 'idle', attack: null, invuln: 0, wait: 600, in: 0 }))
  return s
}
const hits = (events: any[], by?: string) => events.filter(e => e.type === 'hit' && (!by || e.by === by))
function story(mode: string, skill: string, seed: number) {
  let s = begin(seed, mode), falls = 0
  const act = player(R, SKILLS[skill], seed)
  for (let i = 0; i < 250_000 && s.run.over !== 'won'; i++) {
    if (s.run.over) { falls += s.run.tally.falls; for (const id of SHOPPING) s = send(s, 'buy', { id }); s = send(s, 'next') }
    s = send(s, 'go', act(s.run))
  }
  return { s, falls: falls + s.run.tally.falls }
}

test('a fair player walks Dee home, and the same inputs give the same game', () => {
  const { s, falls } = story('normal', 'fair', 1)
  expect(s.run.over).toBe('won')
  expect(s.run.ranks).toHaveLength(5)
  expect(s.best.normal).toEqual(s.run.ranks)
  expect(s.run.t / 3600).toBeGreaterThan(8); expect(s.run.t / 3600).toBeLessThan(20)
  expect(falls).toBeLessThan(8)
  expect(story('normal', 'fair', 1).s).toEqual(s)
  const late = send(s, 'next')
  expect([late.run.shift, late.run.over]).toEqual([1, null])
})

test('skill counts: hammering Punch gets you home, but with many more falls', () => {
  const falls = (skill: string) => [2, 3, 4].reduce((sum, seed) => sum + story('normal', skill, seed).falls, 0)
  const masher = falls('masher'), good = falls('good')
  expect(masher - good, `${masher} against ${good}`).toBeGreaterThan(9)
})

test('every fight can be walked to, and every random alley works', () => {
  const walk = (run: any) => {
    const { belt, stops, region } = R.placeOf(run), clear = (x: number, y: number) => R.canStand(run, x, y)
    expect(places.checkRegion(region)).toEqual([])
    expect([...stops].sort((a: number, b: number) => a - b)).toEqual(stops)
    // Somebody as wide as Dee gets from the start to the last fight.
    const seen = new Set<string>(), open = [[Math.round(run.hero.x / 8), Math.round(run.hero.y / 8)]]
    let far = 0
    while (open.length) { const [a, b] = open.pop()!, key = a + ' ' + b; if (seen.has(key) || !clear(a * 8, b * 8)) continue; seen.add(key); far = Math.max(far, a * 8 / S); open.push([a + 1, b], [a - 1, b], [a, b + 1], [a, b - 1]) }
    expect(far).toBeGreaterThan(stops.at(-1))
    for (const x of stops) expect(belt[x].end - belt[x].top).toBeGreaterThan(5)
  }
  let s = begin()
  for (let i = 0; i < 5; i++) { walk(s.run); s.run.over = i < 4 ? 'alley' : 'won'; s = send(s, 'next') }
  for (let seed = 1; seed < 40; seed++) walk(begin(seed * 131, 'normal', true).run)
})

test('the third King is in a bar, behind a door that is really there', () => {
  const s = begin()
  Object.assign(s.run, { over: 'alley', alley: 1 }); send(s, 'next')
  const r = s.run, p = R.placeOf(r)
  expect(R.alleyOf(r).room.name).toBe('The Last Drop')
  r.stop = 3; Object.assign(r.hero, { x: p.stops[3] * S, y: (p.belt[p.stops[3]].top + 1) * S })
  expect(R.goal(r)).toBe('Go into The Last Drop')
  const events = go(s, 3)
  expect([r.inside, r.foes.map((f: any) => f.kind), events.some(e => e.type === 'enter')]).toEqual([true, ['moose'], true])
  expect(R.canStand(r, r.hero.x, r.hero.y)).toBe(true)
})

test('three punches chain and lift, a kick at the end sends them flying, and an early press counts', () => {
  const s = ring(['punk']), foe = s.run.foes[0]
  foe.hp = 200
  const events = [...go(s, 9, PUNCH), ...go(s, 12, PUNCH), ...go(s, 20, PUNCH)]
  expect(hits(events, 'dee').map(e => e.move)).toEqual(['jab', 'cross', 'upper'])
  expect(foe.state).toBe('air')
  const t = ring(['punk']); t.run.foes[0].hp = 200
  expect(hits([...go(t, 9, PUNCH), ...go(t, 12, PUNCH), ...go(t, 20, KICK)], 'dee').map(e => e.move)).toEqual(['jab', 'cross', 'round'])
  expect(t.run.foes[0].x).toBeGreaterThan(t.run.hero.x + 60)
})

test('a lid stops a punch and not a kick, and a bruiser stands until his footing is gone', () => {
  const s = ring(['lid']), lid = s.run.foes[0], hp = lid.hp
  expect(go(s, 14, PUNCH).map(e => e.type)).toContain('block')
  expect(lid.hp).toBe(hp)
  const k = ring(['lid'])
  expect(go(k, 30, KICK).map(e => e.type)).toContain('broken')
  expect(k.run.foes[0].hp).toBeLessThan(hp)
  const t = ring(['bruiser']), big = t.run.foes[0]
  go(t, 14, PUNCH)
  expect([big.state, big.hp < big.full]).toEqual(['idle', true])
  let events: any[] = []
  for (let i = 0; i < 12 && !events.some(e => e.type === 'stagger'); i++) { big.x = t.run.hero.x + 28; events = go(t, 16, PUNCH) }
  expect(events.some(e => e.type === 'stagger')).toBe(true)
})

test('a held thug takes knees, and a thrown one knocks others down and breaks on walls', () => {
  const s = ring(['punk', 'punk'], { gap: 26 }), [a, b] = s.run.foes
  a.hp = b.hp = 60; b.x = a.x + 90
  go(s, 2, GRAB)
  expect(s.run.hold?.id).toBe(a.id)
  expect(hits(go(s, 22, PUNCH)).map(e => e.move)).toEqual(['knee'])
  const events = go(s, 60, GRAB)
  expect(events.map(e => e.type)).toContain('throw')
  expect(hits(events).some(e => e.move === 'thug' && e.who === b.id)).toBe(true)
  expect(s.run.hold).toBe(null)
  // Heavy ones and Kings cannot be taken until they are worn out.
  const t = ring(['moose'], { gap: 26 })
  expect(R.inReach(t.run)).toBe(null)
  t.run.foes[0].tired = 60
  expect(R.inReach(t.run)?.kind).toBe('moose')
})

test('a charge can be stepped out of, and the wall is his problem', () => {
  const s = ring(['bruiser'], { gap: 150 }), r = s.run, big = r.foes[0]
  big.bull = { t: 40, dir: -1, hit: [] }
  r.hero.y -= 70 // aside, once he has made up his mind
  const events = go(s, 90)
  expect(hits(events).filter(e => e.who === 'dee')).toEqual([])
  expect(big.x).toBeLessThan(r.hero.x)
  const t = ring(['bruiser'], { gap: 150 }); t.run.foes[0].bull = { t: 40, dir: -1, hit: [] }
  expect(hits(go(t, 60)).some(e => e.who === 'dee' && e.move === 'bull')).toBe(true)
})

test('a charge that ends at a wall leaves him dizzy, and then even Moose can be thrown', () => {
  const s = begin(); Object.assign(s.run, { over: 'alley', alley: 1 }); send(s, 'next')
  const r = s.run, p = R.placeOf(r)
  r.stop = 3; Object.assign(r.hero, { x: p.stops[3] * S, y: (p.belt[p.stops[3]].top + 1) * S }); go(s, 3)
  const moose = r.foes[0]
  Object.assign(moose, { state: 'idle', x: r.hero.x - 90, y: r.hero.y, z: 0, bull: { t: 40, dir: -1, hit: [] } })
  const events: any[] = []
  for (let i = 0; i < 200 && moose.bull; i++) events.push(...go(s))
  expect(events.map(e => e.type)).toContain('crash')
  expect(moose.tired).toBeGreaterThan(60)
})

test('nobody ends up out of reach: not in a wall, and not outside the ring', () => {
  const s = ring(['punk', 'punk']), r = s.run, [a, b] = r.foes, { lock } = r
  while (a.y > 0 && R.canStand(r, a.x, a.y)) a.y -= 4
  a.y -= 12; expect([a.y > 0, R.canStand(r, a.x, a.y)]).toEqual([true, false])
  Object.assign(b, { state: 'air', z: 30, vz: 1, vx: 9, x: lock.r * S - 6 })
  go(s, 90)
  for (const f of [a, b]) expect([f.id, R.canStand(r, f.x, f.y), f.x > lock.l * S, f.x < lock.r * S]).toEqual([f.id, true, true, true])
})

test('a bottle lands in its ring and nowhere else, and a jump clears the stamp of the King', () => {
  const throwAt = (dodge: number) => { const s = ring(['bottler'], { gap: 200 }), f = s.run.foes[0]; f.lob = { what: 'bottle', t: 1 }; go(s, 2); s.run.hero.y += dodge; return hits(go(s, 60)).some(e => e.who === 'dee') }
  expect([throwAt(0), throwAt(-60)]).toEqual([true, false])
  const stamp = (jump: boolean) => { const s = ring(['king'], { gap: 120 }); s.run.shots = [{ kind: 'quake', team: 'foe', x: s.run.hero.x + 120, y: s.run.hero.y, z: 0, vx: 0, vy: 0, vz: 0, t: 0, far: 10, hit: [] }]; go(s, 16); return hits(go(s, 30, jump ? JUMP : 0)).some(e => e.who === 'dee') }
  expect([stamp(false), stamp(true)]).toEqual([true, false])
})

test('standing still is punished, only a few attack at once, and every blow shows first', () => {
  for (const mode of ['easy', 'normal', 'hard']) {
    const s = ring(['punk', 'punk', 'blade', 'lid', 'punk'], { mode }), r = s.run
    r.foes.forEach((f: any) => { f.wait = 1 })
    let most = 0, unseen = 0
    const warned = new Set<string>()
    for (let i = 0; i < 5000 && !r.wait; i++) { for (const e of go(s)) { if (e.type === 'warn') warned.add(e.who); if (e.type === 'hit' && e.who === 'dee' && !warned.has(e.by)) unseen++ } most = Math.max(most, r.foes.filter((f: any) => f.attack).length) }
    expect([mode, r.wait > 0, unseen]).toEqual([mode, true, 0])
    expect(most).toBeLessThanOrEqual(D.MODES[mode].crowd)
  }
})

test('a fall starts the fight again, on Hard the alley, and a second wind saves you once', () => {
  const fall = (mode: string, has = {}) => { const s = begin(1, mode), r = s.run; r.has = has; r.saved = 'wind' in has; r.stop = 2; r.hero.hp = 0; go(s, 131); return r }
  const normal = fall('normal'), hard = fall('hard'), saved = fall('normal', { wind: 1 })
  expect([normal.stop, normal.hero.hp, normal.tally.falls]).toEqual([2, 100, 1])
  expect([hard.stop, hard.tally.falls]).toEqual([0, 1])
  expect([saved.tally.falls, saved.saved, saved.hero.hp > 0]).toEqual([0, false, true])
})

test('the diner sells what it shows, once, for money, and there is never enough for all of it', () => {
  const s = begin()
  expect(send(s, 'buy', { id: 'boots' }).run.has).toEqual({}) // not in the middle of an alley
  Object.assign(s.run, { over: 'alley', cash: 100 })
  expect([R.cannotBuy(s.run, 'wind'), R.cannotBuy(s.run, 'boots'), R.cannotBuy(s.run, 'cake')]).toEqual(['Not enough money', '', 'Not on the menu'])
  send(s, 'buy', { id: 'boots' })
  expect([s.run.has.boots, s.run.cash, R.cannotBuy(s.run, 'boots')]).toEqual([1, 100 - D.MENU.boots.price, 'Yours'])
  const all = Object.values<any>(D.MENU).reduce((sum, m) => sum + m.price * m.most, 0)
  const pay = D.ALLEYS.slice(0, 4).flatMap((a: any) => a.fights.flat(2)).reduce((sum: number, k: string) => sum + D.FOES[k].pay, 0)
  expect(pay).toBeLessThan(all * 0.65)
})

test('a full bar is a Spin, and it clears both sides', () => {
  const s = ring(['punk', 'punk']), r = s.run, [a, b] = r.foes
  b.x = r.hero.x - 34; a.hp = b.hp = 90
  go(s, 3, SPIN)
  expect(r.hero.attack).toBe(null) // not yet
  r.heat = 100
  const struck = hits(go(s, 25, SPIN), 'dee').map(e => e.who)
  expect(new Set(struck)).toEqual(new Set([a.id, b.id]))
  expect([a.x > r.hero.x, b.x < r.hero.x]).toEqual([true, true])
})

test('what lies on the ground can be used: Grab or Punch takes a weapon from a step away, and food waits until it is needed', () => {
  for (const button of [GRAB, PUNCH]) {
    const s = ring(['punk'], { gap: 300 }), r = s.run
    r.items = [{ kind: 'spanner', uses: 6, x: r.hero.x + 40, y: r.hero.y + 24, t: 20 }]
    expect(R.useful(r)).toMatchObject({ kind: 'spanner', does: 'take' })
    go(s, 2, button); expect(r.weapon?.kind).toBe('spanner'); expect(r.items).toEqual([])
  }
  // When it says a crate can be broken, a punch from right there breaks it.
  let told = 0
  for (let far = 20; far < 90; far += 5) for (const deep of [0, 12, 25, 35]) {
    const s = begin(), r = s.run, all = r.boxes.length; Object.assign(r.boxes[0], { x: r.hero.x + far, y: r.hero.y + deep })
    if (R.useful(r)?.does !== 'break') continue
    told++; go(s, 30, PUNCH); expect(r.boxes.length, `${far}, ${deep}`).toBe(all - 1)
  }
  expect(told).toBeGreaterThan(8)
  // With somebody to hit in front, Punch is a punch.
  const busy = ring(['punk'], { gap: 40 }); busy.run.items = [{ kind: 'spanner', uses: 6, x: busy.run.hero.x, y: busy.run.hero.y, t: 20 }]
  go(busy, 2, PUNCH); expect(busy.run.weapon).toBe(null)
  const s = ring(['punk'], { gap: 300 }), r = s.run; r.foes[0].wait = 1e6; r.foes[0].hp = 1e6
  r.items = [{ kind: 'whole-ham', x: r.hero.x, y: r.hero.y, t: 20 }]
  for (let i = 0; i < 4000; i++) { r.hero.hp = 100; r.foes[0].attack = null; r.foes[0].x = r.hero.x + 300; go(s) }
  expect(r.items.map((i: any) => i.kind)).toContain('whole-ham'); expect(R.useful(r)).toMatchObject({ kind: 'whole-ham', does: 'full' })
  r.hero.hp = 40; go(s, 2); expect(r.hero.hp).toBe(100)
})
test('somebody who is hurt finds food after a fight, somebody who is not finds none, and a bruiser drops what he carried', () => {
  const after = (hp: number) => { const s = ring(['punk']), r = s.run; r.hero.hp = hp; r.wave = 9; r.foes[0].hp = 0; go(s, 3); return r.items.filter((i: any) => D.FOOD[i.kind]).map((i: any) => i.kind) }
  expect([after(100), after(55), after(20)]).toEqual([[], ['apple'], ['pie']])
  const s = ring(['bruiser', 'punk']); s.run.foes[0].hp = 0; go(s, 2)
  expect(s.run.items.filter((i: any) => D.WEAPONS[i.kind])).toHaveLength(1)
})
test('a save opens in the middle of a fight, and a wrong one is refused with a reason', () => {
  const run = createRuntime(manifest, R.brawl, 5), act = player(R, SKILLS.good, 5)
  const cmd = (type: string, args: unknown) => { run.enqueue({ tick: run.tick + 1, seq: 0, type, args } as any); run.step() }
  cmd('start', { mode: 'normal' })
  while (!(run.view() as any).run.foes.some((f: any) => f.attack)) cmd('go', act((run.view() as any).run))
  const snapshot = JSON.parse(JSON.stringify(run.snapshot(1))), again = createRuntime(manifest, R.brawl, 5, snapshot)
  again.resume()
  for (const game of [run, again]) for (let i = 0; i < 300; i++) { game.enqueue({ tick: game.tick + 1, seq: 0, type: 'go', args: [i % 90 < 45 ? 100 : -100, 0, i % 12 ? 0 : 1] } as any); game.step() }
  expect(again.view()).toEqual(run.view())
  const broken = (change: (s: any) => void) => { const s = R.brawl.encode(structuredClone(snapshot.state)); change(s); return () => R.brawl.decode(s) }
  expect(broken(() => {})).not.toThrow()
  expect(broken(s => { s.run.mode = 'toString' })).toThrow('Broken save: run')
  expect(broken(s => { s.run.hero.x = -50 })).toThrow('Broken save: people')
  expect(broken(s => { s.run.has.cake = 1 })).toThrow('Broken save: what Dee has')
  expect(broken(s => { s.run.foes[0].kind = 'dragon' })).toThrow('Broken save: gang')
  expect(broken(s => { s.best = { normal: ['S'] } })).toThrow('Broken save: progress')
  // A wall that moved in an update: the alley starts again, with what Dee bought.
  const now = snapshot.state.run, { open, map } = R.groundOf(now), row = open.findIndex((r: boolean[]) => r.includes(false)), wall = { x: (open[row].indexOf(false) + 0.5) * S, y: (row + 0.5) * S }
  expect(places.walkable(map, wall.x / S, wall.y / S)).toBe(false)
  const load = (change: (r: any) => void) => { const s = R.brawl.encode(structuredClone(snapshot.state)); change(s.run); return R.brawl.decode(s).run }
  const again2 = load(r => { Object.assign(r.hero, wall); r.cash = 33; r.has.arm = 1 }), fresh = begin(5).run
  expect([again2.alley, again2.cash, again2.has.arm, again2.stop, again2.foes.length, again2.hero.x]).toEqual([now.alley, 33, 1, 0, 0, fresh.hero.x])
  // At the diner the alley is won already. It must not be walked again, or its rank would count twice and the save would break at the end.
  const diner = load(r => { Object.assign(r, { over: 'alley', ranks: ['A'], foes: [] }); Object.assign(r.hero, wall) })
  expect([diner.over, diner.alley, diner.ranks, R.canStand(diner, diner.hero.x, diner.hero.y)]).toEqual(['alley', 0, ['A'], true])
  // A thug in a wall steps out, and the fight goes on.
  const on = load(r => { Object.assign(r.foes[0], wall) })
  expect([on.stop, on.wave, on.foes.length, on.hero.x, R.canStand(on, on.foes[0].x, on.foes[0].y)]).toEqual([now.stop, now.wave, now.foes.length, now.hero.x, true])
})
