import { readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { pathToFileURL } from 'node:url'
import { beforeAll, expect, test, vi } from 'vitest'
import { sdkCommand } from '../cli/main.js'
import { createRuntime } from '../runtime/index.js'
import * as places from '../places/index.js'
// @ts-expect-error plain JavaScript, shared with the browser playthrough
import { player } from '../../tools/sdk/playthroughs/city-tactics.mjs'
import { tmpTestDir } from './tmp-test-dir.js'

vi.setConfig({ testTimeout: 60_000, hookTimeout: 60_000 }) // Whole games are played here.

let R: any, F: any, W: any, D: any, Q: any, G: any, kit: any, manifest: any
beforeAll(async () => {
  const dir = join(tmpTestDir('sdk-lantern-'), 'game')
  sdkCommand(['new', 'lantern-check', dir, '--starter', 'city-tactics'], process.cwd())
  writeFileSync(join(dir, 'package.json'), '{"type":"module"}')
  manifest = JSON.parse(readFileSync(join(dir, 'game.manifest.json'), 'utf8'))
  ;[R, F, W, D, Q, G] = await Promise.all(['rules', 'fight', 'world', 'data', 'quests', 'goods'].map(f => import(pathToFileURL(join(dir, f + '.js')).href)))
  kit = { R, F, W, D }
})
const send = (s: any, type: string, args: unknown = {}) => R.company.step(s, [{ type, args }])
const begin = (seed = 1, mode = 'normal', free = false) => send(R.company.init(seed), 'start', { mode, free })
const copy = (s: any) => JSON.parse(JSON.stringify(s))
/** Plays on until `until`, and hands every state to `each`. */
function play(s: any, until: (r: any) => boolean, style = 'sensible', each?: (s: any, next: any) => void) {
  const memo = {}
  for (let i = 0; i < 200000; i++) {
    if (until(s.run)) return s
    const next = player(kit, s.run, memo, style)
    if (!next) break
    each?.(s, next)
    s = send(s, next.type, next.args)
  }
  throw Error('Stuck: ' + JSON.stringify([s.run.at, s.run.step, s.run.falls, R.goal(s.run)]))
}
const inFight = (name: string) => (r: any) => !!r.fight && !r.fight.result && W.nameAt(r) === name
const foes = (s: any) => F.up(s.run, 'foe'), heroes = (s: any) => F.up(s.run, 'hero')

test('every place of the story is there and can be walked to, on every floor', () => {
  expect(places.checkRegion(W.home)).toEqual([])
  const streets = places.reachable(W.home.map, W.home.start.x, W.home.start.y)
  for (const name of Object.keys(D.DOORS)) {
    const door = W.doorOf(name)
    expect(door.place, name).toBeTruthy()
    expect(streets.has(F.cellOf(W.home.map, door.spot.x, door.spot.y)), name).toBe(true)
  }
  // Everyone the story names stands on a floor the squad can reach.
  for (const mode of Object.keys(D.MODES)) for (const [name, step] of [['hideout', 2], ['watch', 2], ['crypt', 4]] as const) D.GANGS[name].forEach((bands: any[], level: number) => {
    const run = Object.assign(R.newRun(mode, 5), { step }), id = W.doorOf(name).id
    const spot = (level ? places.takeExit(W.home, { door: id, level: level - 1, x: 0, y: 0, turn: 0 }, level) : places.enterPlace(W.home, id))!
    R.arrive(run, spot)
    const there = [...run.foes, ...run.fight ? run.fight.units.filter((u: any) => u.side === 'foe') : []], field = F.flood(W.mapOf(run), [F.cellOf(W.mapOf(run), spot.x, spot.y)])
    expect([mode, name, level, there.length]).toEqual([mode, name, level, bands.reduce((n, b) => n + b.kinds.length + (D.MODES[mode].more ? b.more.length : 0), 0)])
    expect(there.every((f: any) => field[f.cell] < Infinity)).toBe(true)
  })
})

test('a sensible player finishes on Normal, the same inputs give the same game, and what is shown is what happens', () => {
  let shown = 0
  const check = (s: any, next: any) => {
    if (next.type !== 'act' || !D.SKILLS[next.args.skill].damage && !D.SKILLS[next.args.skill].attack) return
    const u = F.unit(s.run, next.args.id), told = F.victims(s.run, u, next.args.skill, next.args.to), before = new Map(s.run.fight.units.map((u: any) => [u.id, u.hp]))
    const after = send(copy(s), next.type, next.args), events = after.run.events
    for (const h of told) {
      const hit = events.find((e: any) => e.type === 'hit' && e.id === h.id), missed = events.some((e: any) => e.type === 'miss' && e.id === h.id)
      expect(!!hit || missed, 'every one it named is hit or missed').toBe(true)
      if (hit) expect([hit.damage, hit.left]).toEqual([h.damage, Math.max(0, (before.get(h.id) as number) - h.damage)])
      if (h.chance === 100) expect(missed).toBe(false)
      shown++
    }
    expect(events.filter((e: any) => e.type === 'hit' && e.by === u.id && !told.some((h: any) => h.id === e.id)), 'nobody else is hurt by it').toEqual([])
  }
  const one = play(begin(3), r => r.over === 'won', 'sensible', check), two = play(begin(3), r => r.over === 'won')
  expect(one).toEqual(two)
  expect(one.run.falls).toBeLessThan(3)
  expect(shown).toBeGreaterThan(40)
  expect(one.best.normal).toBe(one.run.t)
  // And on: the same squad takes quests from the board.
  const on = send(one, 'stay')
  expect([on.run.over, on.run.step]).toEqual([null, 6])
})

test('the odds that are shown are the odds that are rolled', () => {
  const s = play(begin(3), inFight('hideout')), rolls: Record<number, [number, number]> = {}
  for (let i = 0; i < 700; i++) {
    const c = copy(s), u = heroes(c).find((u: any) => u.kind === 'archer') ?? heroes(c)[0], foe = foes(c)[0], map = W.mapOf(c.run)
    // Put the archer where the foe can be seen, with some cover or none.
    const spots = [...F.flood(map, [foe.cell]).keys()].filter((q: number) => F.open(map, q) && !F.unitAt(c.run, q) && F.inReach(map, q, foe.cell, u.reach) && F.gap(map, q, foe.cell) > 2)
    u.cell = spots[i % spots.length]; c.run.rng = i * 7919
    const { chance } = F.odds(c.run, u, foe)
    send(c, 'act', { id: u.id, skill: 'strike', to: foe.cell })
    const r = rolls[chance] ??= [0, 0]
    r[0]++; if (c.run.events.some((e: any) => e.type === 'hit' && e.id === foe.id)) r[1]++
  }
  const big = Object.entries(rolls).filter(([, [n]]) => n > 80)
  expect(big.length).toBeGreaterThan(0)
  for (const [chance, [n, hit]] of big) expect(Math.abs(hit / n * 100 - +chance), chance + '%').toBeLessThan(13)
})

test('a won fight brings xp to everybody, a level brings one point, and only what can be learned is learned', () => {
  const won = play(begin(3), r => r.won === 1), felled = 6
  expect(won.run.heroes.map((h: any) => [h.xp, F.levelOf(h)])).toEqual(won.run.heroes.map(() => [felled, 1]))
  const [knight] = won.run.heroes
  expect(F.choices(knight)).toEqual(['hardshove', 'stout'])
  // Not of this class, not yet, not real, and nothing twice or without a point.
  for (const talent of ['slippery', 'ironskin', '__proto__', undefined]) expect(send(copy(won), 'learn', { id: 'h1', talent }).run.heroes).toEqual(won.run.heroes)
  const s = send(copy(won), 'learn', { id: 'h1', talent: 'stout' }), hp = F.maxHp(won.run, knight)
  expect([s.run.heroes[0].talents, F.maxHp(s.run, s.run.heroes[0]), s.run.heroes[0].hp - knight.hp, F.choices(s.run.heroes[0])]).toEqual([['stout'], hp + 3, 3, []])
  expect(send(copy(s), 'learn', { id: 'h1', talent: 'hardshove' }).run.heroes).toEqual(s.run.heroes)
  // Whoever is hired later is as far as the squad, with the same choices open.
  const hired = send(Object.assign(copy(begin(1, 'normal', true)), {}), 'part', { id: 'h2' }).run
  expect(hired.heroes.every((h: any) => F.levelOf(h) === 2 && F.choices(h).length === 4)).toBe(true)
  const late = begin(1, 'normal', true); late.run.heroes.length = 1; late.run.heroes[0].xp = 50
  R.arrive(late.run, places.enterPlace(W.home, W.doorOf('inn').id))
  const scout = send(late, 'buy', { shop: 'inn', id: 'scout' }).run.heroes[1]
  expect([scout.xp, scout.talents, F.choices(scout).length]).toEqual([50, [], 6])
  // A save from before there were levels.
  const old = copy(won); for (const h of old.run.heroes) { delete h.xp; delete h.talents }
  expect(R.company.decode(old).run.heroes.map((h: any) => [h.talents, F.levelOf(h)])).toEqual(won.run.heroes.map(() => [[], 1]))
  // Also in the middle of a fight, which then goes on to its end.
  const mid = copy(play(begin(3), inFight('hideout'))); for (const h of [...mid.run.heroes, ...mid.run.fight.units]) for (const key of ['xp', 'talents', 'again']) delete h[key]
  expect(play(R.company.decode(mid), r => r.won === 1 || r.falls === 1).run.fight).toBe(null)
  for (const talents of [['slippery'], ['stout', 'stout'], ['stout', 'hardshove'], 'stout', [7]]) { const bad = copy(won); bad.run.heroes[0].talents = talents; expect(() => R.company.decode(bad)).toThrow(/^Broken save: heroes/) }
})

test('every talent does what its words say', () => {
  // One hero with one talent on open ground, foes around them. Nothing here depends on luck: what never misses, or the odds.
  const fight = (kind: string, talents: string[], foes: [number, number, string?][] = [[1, 0]], more: any = {}) => {
    const s = begin(1, 'normal', true), run = s.run, map = W.home.map, c0 = [...map.tiles.keys()].flatMap((y: number) => map.tiles[y].map((_: any, x: number) => y * map.width + x)).find((c: number) => [...Array(17 * 9).keys()].every(i => F.open(map, c + (i % 17) - 8 + (Math.floor(i / 17) - 4) * map.width)))
    const cell = (x: number, y: number) => c0 + x + y * map.width, hero = { id: 'h1', kind, name: 'Test', hp: 5, back: 0, kills: 0, xp: 76, talents }
    Object.assign(run, { at: { door: null, level: 0 }, foes: [], heroes: [hero], arms: 0, fight: { round: 1, units: [], waves: [], hold: 0, fetch: false, undo: [], result: null, nextId: 1 } })
    const u = Object.assign(F.newHero(run, hero, c0), more), them = foes.map(([x, y, k], i) => F.newFoe(run, k ?? 'brute', cell(x, y), 'f' + i))
    run.fight.units = [u, ...them]
    return { run, u, them, cell, c0 }
  }
  const odds = (kind: string, talents: string[], skill = 'strike', at: [number, number, string?] = [1, 0]) => { const { run, u, them } = fight(kind, talents, [at]); return F.odds(run, u, them[0], skill) }
  const use = (f: any, skill: string, to = f.c0) => { F.useSkill(f.run, f.u, skill, to); return f }
  const cd = (kind: string, talents: string[], skill: string, to?: [number, number]) => { const f = fight(kind, talents); use(f, skill, to && f.cell(...to)); return f.u.cd[skill] }
  const done = new Set<string>(), t = (id: string, ...pairs: [unknown, unknown][]) => { done.add(id); for (const [got, want] of pairs) expect([id, got]).toEqual([id, want]) }
  const plain = (kind: string) => fight(kind, []).u, with_ = (kind: string, id: string) => fight(kind, [id]).u

  t('hardshove', [odds('knight', ['hardshove'], 'shove').damage, 3], [(() => { const f = fight('knight', ['hardshove'], [[1, 0]], { aim: 100 }); use(f, 'shove', f.cell(1, 0)); return f.them[0].cell - f.c0 })(), 4])
  t('stout', [with_('knight', 'stout').max, plain('knight').max + 3]); t('warmsoup', [with_('healer', 'warmsoup').max, plain('healer').max + 3])
  t('cleave', [F.skillsOf(with_('knight', 'cleave')).includes('cleave'), true], [(() => { const f = fight('knight', ['cleave'], [[1, 0], [-1, 1], [2, 0]]); return F.victims(f.run, f.u, 'cleave', f.c0).map((v: any) => v.id) })(), ['f0', 'f1']])
  t('widewall', [cd('knight', ['widewall'], 'wall'), 2], [F.skillOf(with_('knight', 'widewall'), 'wall').area, 2])
  for (const [kind, id] of [['knight', 'heavyhand'], ['archer', 'broadheads'], ['healer', 'burninglight'], ['scout', 'sharpedge']]) t(id, [with_(kind, id).damage, plain(kind).damage + 1])
  for (const [kind, id] of [['knight', 'longstride'], ['archer', 'lightfeet'], ['scout', 'quickfeet']]) t(id, [with_(kind, id).move, plain(kind).move + 1])
  t('ironskin', [(() => { const f = fight('knight', ['ironskin']); return F.odds(f.run, f.them[0], f.u).damage })(), 4])
  const passes = (talents: string[]) => { const f = fight('knight', talents, [[2, 0, 'thug'], [-2, 0, 'thug']], { guard: 2 }); for (const [x, foe] of [[1, f.them[0]], [-1, f.them[1]]] as const) F.walk(f.run, foe, [foe.cell, f.cell(x, 0)]); return f.run.events.filter((e: any) => e.type === 'swing').length }
  t('readyblade', [passes(['readyblade']), 2], [passes([]), 1])
  t('quickpin', [cd('archer', ['quickpin'], 'pin', [1, 0]), 1])
  t('steadyeye', [with_('archer', 'steadyeye').aim, plain('archer').aim + 8])
  t('twinshot', [(() => { const f = fight('archer', ['twinshot'], [[3, 0]], { aim: 200 }); use(f, 'twin', f.cell(3, 0)); return f.them[0].max - f.them[0].hp })(), 6])
  t('widerain', [(() => { const f = fight('archer', ['widerain'], [[4, 0], [6, 0], [7, 0]]); return F.victims(f.run, f.u, 'rain', f.cell(4, 0)).length })(), 2])
  t('bodkins', [odds('archer', ['bodkins'], 'strike', [3, 0, 'bones']).damage - odds('archer', [], 'strike', [3, 0, 'bones']).damage, 1])
  t('hardrain', [F.skillOf(with_('archer', 'hardrain'), 'rain').damage, 3])
  t('kindhands', [(() => { const f = fight('healer', ['kindhands'], [[5, 0]], { hp: 1, max: 20 }); use(f, 'mend'); return f.u.hp })(), 10])
  t('brightwick', [odds('healer', ['brightwick'], 'flare').damage, 3])
  t('prayer', [(() => { const f = fight('healer', ['prayer'], [[5, 0]], { hp: 1 }), friend = F.newHero(f.run, { id: 'h9', kind: 'scout', hp: 2, talents: [] }, f.cell(2, 1)); f.run.fight.units.push(friend); use(f, 'prayer'); return [f.u.hp, friend.hp] })(), [5, 6]])
  t('farlight', [F.rangeOf(with_('healer', 'farlight'), 'mend'), 8], [cd('healer', ['farlight'], 'mend'), 1])
  t('shelter', [use(fight('healer', ['shelter'], [[5, 0]]), 'mend').u.wall, true], [use(fight('healer', [], [[5, 0]]), 'mend').u.wall, false])
  t('secondlamp', [cd('healer', ['secondlamp'], 'flare'), 2])
  t('longthrow', [F.rangeOf(with_('scout', 'longthrow'), 'knife'), 7], [F.skillOf(with_('scout', 'longthrow'), 'knife').damage, 4])
  t('slippery', [(() => { const chance = (l: string[]) => { const f = fight('scout', l); return F.odds(f.run, f.them[0], f.u).chance }; return chance([]) - chance(['slippery']) })(), 10])
  t('smoke', [use(fight('scout', ['smoke'], [[1, 1], [2, 0], [4, 0]]), 'smoke').them.map((f: any) => f.dazed), [true, true, false]], [use(fight('scout', ['smoke']), 'smoke').u.ap, 2])
  t('backstab', [(() => { const hit = (l: string[]) => { const f = fight('scout', l); f.run.fight.units.push(F.newHero(f.run, { id: 'h9', kind: 'knight', hp: 5, talents: [] }, f.cell(1, 1))); return F.odds(f.run, f.u, f.them[0]).damage }; return [hit([]), hit(['backstab'])] })(), [5, 7]])
  const fells = (l: string[]) => { const f = fight('scout', l, [[1, 0], [0, 1]], { aim: 200, ap: 1 }); for (const foe of f.them) foe.hp = 1; use(f, 'strike', f.cell(1, 0)); const once = [f.u.hit, f.u.ap]; if (!f.u.hit) use(f, 'strike', f.cell(0, 1)); return [once, [f.u.hit, f.u.ap]] }
  t('lastcut', [fells(['lastcut']), [[false, 1], [true, 0]]], [fells([])[0], [true, 0]])
  t('secondwind', [cd('scout', ['secondwind'], 'dash'), 2])
  expect([...done].sort()).toEqual(Object.keys(D.TALENTS).sort())
})

test('foes do what the tags said when nobody moves', () => {
  let checked = 0
  for (const seed of [1, 2, 3, 4, 5]) {
    const s = play(begin(seed), inFight('hideout')), [first] = F.forecast(s.run).filter((p: any) => p.does === 'attack')
    if (!first) continue
    const c = send(copy(s), 'end'), did = c.run.events.find((e: any) => e.type === 'swing' && e.id === first.id)
    if (!did) continue
    const hit = c.run.events.find((e: any) => (e.type === 'hit' || e.type === 'miss') && e.id === first.target)
    expect(hit).toBeTruthy()
    if (hit.type === 'hit') expect(hit.damage).toBeLessThanOrEqual(first.damage)
    checked++
  }
  expect(checked).toBeGreaterThan(1)
})

test('a lost fight costs money and never the game', () => {
  // The poorest captain alone against the first house, again and again.
  let s = play(begin(2), r => r.step === 2 && r.at.door === null, 'nearest')
  s.run.heroes.length = 1; s.run.coins = 0
  for (let i = 0; i < 4; i++) {
    const { spot, id } = W.doorOf('hideout')
    s = send(s, 'walk', { ...spot, id })
    for (let t = 0; t < 6000 && !s.run.fight; t++) { const c = s.run.way.length || s.run.then ? { type: 'go', args: [0, 0] } : player(kit, { ...s.run, heroes: s.run.heroes }, { hires: [] }, 'nearest'); s = send(s, c!.type, c!.args) }
    s = send(send(s, 'flee'), 'next')
    expect(s.run.fight).toBe(null)
    expect(s.run.heroes[0].hp).toBeGreaterThan(0)
    expect(s.run.coins).toBeGreaterThanOrEqual(0)
    // Help can always be had at the inn, with or without money.
    s.run.at = { door: W.doorOf('inn').id, level: 0 }
    R.arrive(s.run, places.enterPlace(W.home, W.doorOf('inn').id))
    s = send(s, 'buy', { shop: 'inn', id: 'archer' }); s = send(s, 'buy', { shop: 'inn', id: 'healer' })
    expect(s.run.heroes.length, 'hired after loss ' + i).toBe(3)
    s.run.heroes.length = 1; s.run.coins = 0
    R.arrive(s.run, W.home.start)
  }
})

test('playing badly loses more, and even hitting whoever is closest gets there in the end', () => {
  const falls = (style: string, seeds: number[], mode = 'normal') => seeds.map(seed => play(begin(seed, mode), r => r.over === 'won', style).run.falls)
  const sum = (l: number[]) => l.reduce((a, b) => a + b, 0) / l.length
  const good = falls('sensible', [1, 2, 4]), rash = falls('careless', [1, 2, 4]), dull = falls('nearest', [1])
  expect(sum(good)).toBeLessThanOrEqual(2)
  expect(sum(rash)).toBeGreaterThan(sum(good) + 1)
  expect(dull[0]).toBeGreaterThan(sum(rash) + 2)
})

test('the guild board builds places that can be walked and won, from three small numbers', () => {
  const run = R.newRun('normal', 3, true)
  const sorts = Object.keys(Q.SORTS)
  for (let i = 0; i < 63; i++) {
    const quest = { seed: 500 + i * 7919, sort: sorts[i % sorts.length], danger: 1 + i % 5, done: false, found: false }
    Object.assign(run, { quest, away: !!Q.SORTS[quest.sort].town })
    const job = W.jobOf(run), region = W.regionOf(run), heart = Q.heartOf(job, region), label = JSON.stringify(quest)
    for (const at of [...run.away && heart.door !== null ? [{ door: null, level: 0 }] : [], ...Array.from({ length: heart.level + 1 }, (_, level) => ({ door: heart.door, level }))]) {
      const spot = at.door === null ? region.start : at.level ? places.takeExit(region, { door: at.door, level: at.level - 1, x: 0, y: 0, turn: 0 }, at.level) : places.enterPlace(region, at.door)
      Object.assign(run, { fight: null, foes: [], beaten: [] })
      R.arrive(run, spot)
      const map = W.mapOf(run), to = at.door === heart.door && at.level === heart.level ? heart : at.door === null ? places.doorOf(region, heart.door)!.spot : at.level < heart.level ? places.thingsIn(region, at).find((t: any) => t.to === at.level + 1)! : heart
      expect(places.walkWay(map, spot, to).length, label).toBeGreaterThan(0)
      const there = run.foes.length + (run.fight ? run.fight.units.filter((u: any) => u.side === 'foe').length : 0)
      expect([label, there]).toEqual([label, Q.bandsOf(job, region, at).reduce((n: number, b: any) => n + b.kinds.length, 0)])
    }
  }
  // Six quests in a row with one squad, each harder than the one before.
  const s = play(begin(7, 'normal', true), r => r.quests >= 6)
  expect(s.run.falls).toBeLessThan(6)
})

test('a save goes on from the same moment, also in the middle of a fight, and a broken one is refused', () => {
  for (const until of [(r: any) => r.t > 300, inFight('hideout'), inFight('crypt')]) {
    const s = play(begin(3), until), game = createRuntime(manifest, R.company, 7, undefined as any)
    expect(R.company.decode(copy(R.company.encode(s)))).toEqual(s)
    expect(game.snapshot(1).state).toBeTruthy()
    const a = play(copy(s), r => r.won > s.run.won || r.falls > s.run.falls), b = play(R.company.decode(copy(s)), r => r.won > s.run.won || r.falls > s.run.falls)
    expect(a).toEqual(b)
  }
  const s = play(begin(3), inFight('hideout')), broken = (change: (s: any) => void) => { const c = copy(s); change(c); return () => R.company.decode(c) }
  for (const change of [
    (c: any) => { c.games = 'many' }, (c: any) => { c.best = { normal: -1 } }, (c: any) => { c.run.mode = 'toString' }, (c: any) => { c.run.coins = -5 }, (c: any) => { c.run.potion = 99 },
    (c: any) => { c.run.heroes = [] }, (c: any) => { c.run.heroes[0].hp = 999 }, (c: any) => { c.run.heroes[1].id = 'h1' }, (c: any) => { c.run.at = { door: 'nowhere', level: 0 } }, (c: any) => { c.run.at.level = 7 },
    (c: any) => { c.run.lead.x = -5 }, (c: any) => { c.run.fight.units[0].cell = -1 }, (c: any) => { c.run.fight.units[1].cell = c.run.fight.units[0].cell },
    (c: any) => { c.run.fight.units[0].hp = 1e6 }, (c: any) => { c.run.fight.units.at(-1).kind = 'constructor' }, (c: any) => { c.run.quest = { seed: 1, sort: 'moon', danger: 1, done: false, found: false } }, (c: any) => { c.run.away = true },
  ]) expect(broken(change), change.toString()).toThrow(/^Broken save/)
  // A newer version may have other walls. Then the squad stands at the way in again, with all it had, and the foes are back where they wait.
  for (const change of [(c: any) => { c.run.lead.x = 0.5; c.run.lead.y = 0.5 }, (c: any) => { c.run.seen = '01' }, (c: any) => { c.run.fight.units[0].cell = 0 }]) {
    const c = copy(s); c.run.coins = 77; change(c)
    const { run } = R.company.decode(c), way = places.enterPlace(W.home, s.run.at.door)!
    expect([run.at, run.coins, run.heroes.length, run.lead.x, run.lead.y]).toEqual([{ door: s.run.at.door, level: 0 }, 77, s.run.heroes.length, way.x, way.y]); expect(run.foes.length).toBeGreaterThan(0)
  }
})

test('a wrong command changes nothing', () => {
  const s = play(begin(3), inFight('hideout')), foe = foes(s)[0], mine = heroes(s)[0]
  for (const [type, args] of [['move', { id: foe.id, to: mine.cell }], ['move', { id: mine.id, to: 0 }], ['move', { id: mine.id, to: foe.cell }], ['act', { id: mine.id, skill: 'rain', to: foe.cell }], ['act', { id: mine.id, skill: '__proto__', to: foe.cell }],
    ['act', { id: 'nobody', skill: 'strike', to: foe.cell }], ['buy', { shop: 'inn', id: 'bed' }], ['take', { index: 1 }], ['home', {}], ['walk', { x: 5, y: 5 }], ['next', {}], ['drink', { id: 'h1' }], ['part', { id: 'h2' }], ['nonsense', {}], ['act', null]] as const) {
    const c = send(copy(s), type, args)
    expect({ ...c.run, events: [] }, type).toEqual({ ...copy(s).run, events: [] })
  }
})

test('the pack only shows in a fight, and outside it a potion goes to the hero who is shown', () => {
  const pack = { what: 'pack', who: 'h1' }, drink = { thing: 'potion', from: 'bag', to: 'hero' }
  const fight = play(begin(3), inFight('hideout'))
  for (const wish of [drink, { thing: 'potion', from: 'bag', do: 'drink' }, { thing: 'arms', from: 'shop', to: 'bag' }]) expect(G.commandFor(fight.run, pack, wish)).toBe('Not in a fight')
  expect(G.goodsView(fight.run, pack, null).panes[1].things.every((t: any) => !t.uses)).toBe(true)

  const run = R.newRun('normal', 3, true), second = run.heroes[1], full = G.commandFor(run, { what: 'pack', who: second.id }, drink)
  expect(full).toBe(second.name + ' feels fine')
  second.hp = 1
  expect(G.commandFor(run, { what: 'pack', who: second.id }, drink)).toEqual(['drink', { id: second.id }])
  expect(G.commandFor(run, { what: 'pack', who: second.id }, { ...drink, to: 'shop' })).toBe('Nobody buys here')
  expect(G.commandFor(run, pack, { thing: 'arms', from: 'hero', to: 'bag' })).toBe('It stays with the company')
})
test('of two foes who fell on one square only one is raised at a time, so the game can always be saved', () => {
  // In a game from seed 5 two foes fall on one square of the crypt, and the bone captain calls them back.
  play(begin(5), r => { if (r.fight) { const cells = F.up(r).map((u: any) => u.cell); expect(new Set(cells).size, 'one to a square').toBe(cells.length) } return r.over === 'won' })
})

test('a shield on a square means what the bows would really do there: harder to hit, and never for blades', () => {
  let seen = 0, bare = 0
  play(begin(3), r => r.over === 'won', 'sensible', s => {
    if (!s.run.fight || s.run.fight.result || seen > 400) return
    for (const u of heroes(s)) {
      const home = u.cell
      for (const c of F.reach(s.run, u).stops) {
        const { all, safe, cover } = F.shelter(s.run, c)
        expect(all.every((f: any) => f.reach > 2)).toBe(true)
        u.cell = c
        const hard = all.map((f: any) => F.odds(s.run, f, u, 'strike', f.cell).why).filter((why: string[]) => !why.some(w => w.includes('too close'))).map((why: string[]) => Number(/-(\d+)% behind/.exec(why.join())?.[1] ?? 0))
        u.cell = home
        if (hard.length < all.length || !all.length) continue
        expect([safe, cover]).toEqual([hard.filter(Boolean).length, Math.min(...hard)])
        cover ? seen++ : bare++
      }
    }
  })
  expect([seen > 50, bare > 50]).toEqual([true, true])
})
