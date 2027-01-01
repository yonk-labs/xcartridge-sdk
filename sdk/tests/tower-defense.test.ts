// @ts-nocheck
// Plays whole games of the tower defense sample with scripted players, so "hard but fair" is a number and not a hope.
import { writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { pathToFileURL } from 'node:url'
import { beforeAll, expect, test } from 'vitest'
import { sdkCommand } from '../cli/main.js'
import { createRuntime, makeRng } from '../runtime/index.js'
import { tmpTestDir } from './tmp-test-dir.js'

let R, D, M, watch, manifest
beforeAll(async () => {
  const dir = join(tmpTestDir('sdk-reed-'), 'game')
  sdkCommand(['new', 'reed-check', dir, '--starter', 'tower-defense'], process.cwd())
  writeFileSync(join(dir, 'package.json'), '{"type":"module"}')
  const load = file => import(pathToFileURL(join(dir, file)).href)
  ;[R, D, M] = await Promise.all(['rules.js', 'data.js', 'maps.js'].map(load))
  watch = R.watch
  manifest = { id: 'reed-check', version: '0.1.0', saveVersion: 2, offline: true, renderer: 'canvas2d', budgets: { initialJsKB: 350, maxDpr: 2 }, scheduler: 'fixed', tickHz: 30 }
})

const HOLD = { type: 'hold', args: null }
const give = (s, type, args = null) => watch.legal(s, { type, args }) && (watch.step(s, [{ type, args }, HOLD]), true)
const fresh = (map, mode = 'normal', seed = 1) => {
  const s = watch.init(seed)
  s.best.forEach(b => { b.normal = 1 })
  expect(give(s, 'start', { map, mode })).toBe(true)
  return s
}
const ALL = ['bow', 'pot', 'heron', 'lamp']
// How much track a spot can reach.
const sight = (map, pad, range) => map.tracks.reduce((n, track) => {
  let k = 0
  for (let d = 0; d < track.length; d += 0.25) { const p = track.at(d); if (Math.hypot(p.x - pad.x, p.y - pad.y) <= range) k++ }
  return n + k / map.tracks.length
}, 0)

// Builds guards in the order of `kinds`, on spots that see a lot of track, and raises them when it can pay.
// slip: how often it picks a spot or a guard without thinking. finals: which last form it takes, else either.
function play(s, { kinds = ALL, finals = {}, seed = 1, slip = 0.15, early = false }) {
  const rng = makeRng(seed), run = s.run, map = M.MAPS[run.map]
  let step = 0, want = null
  const plan = () => {
    const free = map.pads.map((p, pad) => ({ ...p, pad })).filter(p => !run.towers.some(t => t.pad === p.pad))
    const raises = run.towers.filter(t => R.nextLevels(t).length).sort((a, b) => a.level - b.level || b.done - a.done)
    if (free.length && (run.towers.length < 4 || step++ % 3 === 0 || !raises.length)) {
      const kind = kinds[run.towers.length % kinds.length], range = D.TOWERS[kind].levels[0].range
      const scored = free.map(p => ({ p, v: sight(map, p, range) * (0.85 + rng() * 0.3) })).sort((a, b) => b.v - a.v)
      return ['build', { pad: (rng() < slip ? free[Math.floor(rng() * free.length)] : scored[0].p).pad, kind }]
    }
    const t = rng() < slip ? raises[Math.floor(rng() * raises.length)] : raises[0]
    return t && ['raise', { pad: t.pad, level: t.level === 0 ? 1 : finals[t.kind] ?? (rng() < 0.5 ? 2 : 3) }]
  }
  for (let i = 0; i < 40000 && !run.done; i++) {
    if (i % 15 === 0) {
      for (let k = 0; k < 6 && kinds.length; k++) { want ??= plan(); if (!want || !give(s, ...want)) break; want = null }
      if (R.canCall(run) && (run.wave === 0 ? i > 60 : early && !run.foes.length)) give(s, 'call')
    }
    watch.step(s, [])
  }
  expect(run.done).not.toBe(null)
  return { won: run.done === 'won', lives: run.lives, wave: run.wave, seconds: run.t / 30, coins: run.coins, run }
}
const many = (n, map, mode, how) => {
  const games = Array.from({ length: n }, (_, i) => play(fresh(map, mode, i + 1), { ...how, seed: i + 1 }))
  return { won: games.filter(g => g.won).length, lives: +(games.reduce((t, g) => t + g.lives, 0) / n).toFixed(1), wave: +(games.reduce((t, g) => t + g.wave, 0) / n).toFixed(1), games }
}

test('maps are sound: spots and plants keep clear of the track, all lanes end at one village', () => {
  expect(M.MAPS).toHaveLength(5)
  for (const map of M.MAPS) {
    expect(map.pads.length).toBeGreaterThanOrEqual(12)
    const gap = p => Math.min(...map.tracks.map(track => { let near = 9; for (let d = 0; d < track.length; d += 0.1) { const q = track.at(d); near = Math.min(near, Math.hypot(p.x - q.x, p.y - q.y)) } return near }))
    for (const pad of map.pads) { expect(gap(pad), map.name + JSON.stringify(pad)).toBeGreaterThan(0.85); expect(sight(map, pad, 2.3), map.name + JSON.stringify(pad)).toBeGreaterThan(0) }
    for (const prop of map.props) expect(gap(prop), map.name + JSON.stringify(prop)).toBeGreaterThan(0.7)
    const end = map.paths[0].at(-1)
    for (const path of map.paths) expect(path.at(-1)).toEqual(end)
    for (const wave of map.waves) for (const [kind, , , , lane = 0] of wave) { expect(D.FOES[kind]).toBeTruthy(); expect(map.lanes[lane]).toBeTruthy() }
  }
  // Every pest is met somewhere, and each map adds something.
  expect(new Set(M.MAPS.flatMap(m => m.waves.flat().map(g => g[0]))).size).toBe(7)
})

test('the preview is exactly what comes', () => {
  for (const [map, mode] of [[1, 'normal'], [4, 'hard'], [3, 'stand']]) {
    const s = fresh(map, mode, 9), seen = {}
    const told = R.preview(s.run)
    give(s, 'call')
    for (let i = 0; i < 1200 && s.run.queue.length; i++) { s.run.lives = 20; watch.step(s, []); for (const f of s.run.foes) if (f.kind !== 'tadpole') seen[f.kind] = { ...seen[f.kind], [f.id]: f.max } }
    for (const row of told) { expect(Object.keys(seen[row.kind]).length).toBe(row.count); expect(new Set(Object.values(seen[row.kind]))).toEqual(new Set([row.health])) }
    expect(Object.keys(seen).length).toBe(told.length)
  }
})

test('each guard does its job', () => {
  // One guard next to the track and one foe that walks past. Returns what the guard did to it.
  const duel = (kind, level, foe, more = 1) => {
    const s = fresh(0), run = s.run
    run.coins = 1e5
    give(s, 'build', { pad: 8, kind })
    for (const l of level ? level > 1 ? [1, level] : [1] : []) give(s, 'raise', { pad: 8, level: l })
    run.wave = 1; run.paid = 1; run.timer = 0
    run.queue = Array.from({ length: more }, (_, i) => ({ kind: foe, lane: 0, at: 5 + i * 8 }))
    let ticks = 0
    while (run.t < 3000 && (run.queue.length || run.foes.length) && !run.done) { watch.step(s, []); run.lives = 20; run.timer = 0; ticks++ }
    return { done: run.towers[0].done, chilled: run.towers[0].chilled, ticks }
  }
  expect(duel('pot', 0, 'moth').done).toBe(0)
  for (const kind of ['bow', 'heron', 'lamp']) expect(duel(kind, 0, 'moth').done).toBeGreaterThan(0)
  // Small arrows barely scratch a shell. A lamp does not care.
  expect(duel('bow', 0, 'snail').done).toBeLessThan(duel('lamp', 0, 'snail').done / 1.5)
  expect(duel('bow', 0, 'beetle').done).toBeGreaterThan(0)
  expect(duel('pot', 0, 'beetle', 8).done).toBeGreaterThan(duel('pot', 0, 'beetle').done * 2)
})

test('toads burst, shamans heal, and the king calls helpers twice', () => {
  const only = (map, kinds) => { const s = fresh(map); s.run.wave = 1; s.run.paid = 1; s.run.queue = kinds.map((kind, i) => ({ kind, lane: 0, at: 5 + i * 10 })); return s }
  let s = only(0, ['toad'])
  for (let i = 0; i < 40; i++) watch.step(s, [])
  s.run.coins = 1e5; give(s, 'build', { pad: 0, kind: 'bow' }); s.run.foes[0].hp = 0.5; s.run.foes[0].distance = 3
  for (let i = 0; i < 40; i++) watch.step(s, [])
  expect(s.run.foes.map(f => f.kind)).toEqual(Array(4).fill('tadpole'))
  s = only(0, ['beetle', 'shaman'])
  for (let i = 0; i < 40; i++) watch.step(s, [])
  s.run.foes[0].hp = 5
  for (let i = 0; i < 60; i++) watch.step(s, [])
  expect(s.run.foes[0].hp).toBeGreaterThan(5)
  s = only(4, ['king'])
  for (let i = 0; i < 40; i++) watch.step(s, [])
  const king = s.run.foes[0], before = s.run.foes.length
  const slowPace = king.moved
  king.hp = king.max * 0.6; watch.step(s, []); expect(s.run.foes.length).toBe(before + 10)
  king.hp = king.max * 0.3; watch.step(s, []); expect(s.run.foes.length).toBe(before + 20)
  watch.step(s, []); expect(king.moved).toBeGreaterThan(slowPace * 1.5); expect(s.run.foes.length).toBe(before + 20)
})

test('coins: refused when short, refunds, early call, and a hold stops the clock', () => {
  const s = fresh(1), { run } = s, start = run.coins
  expect(give(s, 'build', { pad: 0, kind: 'bow' })).toBe(true)
  expect(give(s, 'build', { pad: 0, kind: 'pot' })).toBe(false)
  expect(give(s, 'raise', { pad: 0, level: 2 })).toBe(false)
  expect(give(s, 'build', { pad: 99, kind: 'bow' })).toBe(false)
  expect(give(s, 'aim', { pad: 0, aim: 'constructor' })).toBe(false)
  expect(give(s, 'sell', { pad: 0 })).toBe(true)
  expect(run.coins).toBe(start - 60 + 42)
  run.coins = 10
  expect(give(s, 'build', { pad: 0, kind: 'bow' })).toBe(false)
  expect(run.t).toBe(0)
  give(s, 'call')
  expect(give(s, 'call')).toBe(false) // the first wave is still coming out
  while (run.queue.length) { run.lives = 20; watch.step(s, []) }
  const bonus = R.earlyCoins(run), coins = run.coins
  expect(bonus).toBe(D.BREAK)
  give(s, 'call')
  expect(run.coins).toBe(coins + bonus)
})

test('a save in the middle of a wave goes on exactly the same, and a replay matches', () => {
  const game = createRuntime(manifest, watch, 11), log = []
  const send = (type, args) => { const list = [{ tick: game.tick + 1, seq: 0, type, args }, { tick: game.tick + 1, seq: 1, type: 'hold', args: null }]; log.push(...list); list.forEach(c => game.enqueue(c)); game.step() }
  send('start', { map: 0, mode: 'normal' })
  send('build', { pad: 6, kind: 'bow' }); send('build', { pad: 8, kind: 'pot' }); send('call', null)
  for (let i = 0; i < 700; i++) game.step()
  const saved = game.snapshot(1)
  expect(saved.state.run.foes.length).toBeGreaterThan(0)
  const again = createRuntime(manifest, watch, 1, JSON.parse(JSON.stringify(saved)))
  again.resume()
  for (let i = 0; i < 1500; i++) { game.step(); again.step() }
  expect(again.view()).toEqual(game.view())
  const replay = createRuntime(manifest, watch, 11)
  log.forEach(c => replay.enqueue(c))
  while (replay.tick < game.tick) replay.step()
  expect(replay.view()).toEqual(game.view())
})

test('old saves start fresh and broken ones are refused', () => {
  expect(watch.decode({ lives: 3, gold: 20, wave: 1 }, 1).games).toBe(0)
  const s = fresh(2)
  give(s, 'build', { pad: 1, kind: 'pot' }); give(s, 'call')
  for (let i = 0; i < 300; i++) watch.step(s, [])
  expect(watch.decode(s, 2)).toEqual(s)
  const broken = change => { const copy = structuredClone(s); change(copy); return () => watch.decode(copy, 2) }
  for (const change of [x => { x.v = 3 }, x => { x.best = 'none' }, x => { x.met = ['ghost'] }, x => { x.run.map = 9 }, x => { x.run.coins = NaN }, x => { x.run.lives = 21 }, x => { x.run.foes[0].lane = 5 },
    x => { x.run.foes[0].distance = 1e6 }, x => { x.run.towers[0].level = 7 }, x => { x.run.towers.push(x.run.towers[0]) }, x => { x.run.towers[0].kind = 'toString' }, x => { x.run.queue = null }, x => { x.run.shots = [{}] }]) expect(broken(change)).toThrow()
})

test('winning opens the next map and the hard version', () => {
  const s = watch.init(1)
  expect(give(s, 'start', { map: 1, mode: 'normal' })).toBe(false)
  expect(give(s, 'start', { map: 0, mode: 'hard' })).toBe(false)
  give(s, 'start', { map: 0, mode: 'normal' })
  expect(play(s, {}).won).toBe(true)
  expect(s.best[0].normal).toBeGreaterThan(0)
  expect(R.isOpen(s, 1, 'normal') && R.isOpen(s, 0, 'hard')).toBe(true)
  expect(R.isOpen(s, 2, 'normal') || R.isOpen(s, 1, 'hard') || R.isOpen(s, 3, 'stand')).toBe(false)
})

test('balance: nothing loses, one trick loses, a mix wins with scars', () => {
  const table = {}
  for (const map of [0, 1, 2, 3, 4]) {
    const row = table[M.MAPS[map].name] = { mixed: many(8, map, 'normal', {}), 'mixed hard': many(6, map, 'hard', {}) }
    for (const mode of ['normal', 'hard']) expect(play(fresh(map, mode), { kinds: [] }).won).toBe(false)
    for (const kind of ALL) row[kind + ' only'] = many(4, map, 'normal', { kinds: [kind] })
  }
  console.log('Reed Watch balance: wins, average lives, average wave\n' + Object.entries(table).map(([name, row]) => name + ': ' + Object.entries(row).map(([who, r]) => `${who} ${r.won}/${r.games.length} (${r.lives}, w${r.wave})`).join('  ')).join('\n'))
  const rows = Object.values(table), sum = list => list.reduce((n, r) => n + r.won, 0)
  expect(sum(rows.map(r => r.mixed))).toBeGreaterThanOrEqual(32) // of 40
  for (const row of rows) expect(row.mixed.won).toBeGreaterThanOrEqual(4)
  expect(rows.some(r => r.mixed.games.some(g => g.won && g.lives < 20))).toBe(true)
  const hard = sum(rows.map(r => r['mixed hard']))
  expect(hard).toBeLessThan(28); expect(hard).toBeGreaterThan(10) // of 30
  // From the third map on, no single kind of guard is enough.
  for (const row of rows.slice(2)) for (const kind of ALL) expect(row[kind + ' only'].won, kind).toBeLessThanOrEqual(1)
}, 60000)

test('each final form is the better pick against something', () => {
  // The form with two plain bows beside it, against a long stream of one pest. More damage done by everybody is better.
  const line = {}, tough = M.MAPS[0].tough
  M.MAPS[0].tough = 3
  for (const kind of ALL) for (const foe of ['strider', 'snail', 'moth', 'toad', 'shaman', 'king']) {
    const total = [2, 3].map(form => {
      const s = fresh(0), { run } = s
      run.coins = 1e6
      give(s, 'build', { pad: 7, kind }); give(s, 'raise', { pad: 7, level: 1 }); give(s, 'raise', { pad: 7, level: form })
      for (const pad of [4, 8, 9]) { give(s, 'build', { pad, kind: 'bow' }); give(s, 'raise', { pad, level: 1 }) }
      run.wave = 8
      run.queue = Array.from({ length: foe === 'king' ? 1 : 60 }, (_, i) => ({ kind: foe, lane: 0, at: 5 + i * (foe === 'strider' ? 7 : 14) }))
      for (let t = 0; t < 9000 && !run.done; t++) { watch.step(s, []); run.lives = 20 }
      return run.towers.reduce((n, t) => n + t.done, 0)
    })
    ;(line[kind] ??= {})[foe] = +(total[0] / total[1]).toFixed(2)
  }
  M.MAPS[0].tough = tough
  console.log('First form against second form, damage ratio per pest\n' + Object.entries(line).map(([kind, row]) => `${D.TOWERS[kind].levels[2].name} / ${D.TOWERS[kind].levels[3].name}: ${JSON.stringify(row)}`).join('\n'))
  for (const kind of ALL) { const ratios = Object.values(line[kind]); expect(Math.max(...ratios), kind).toBeGreaterThan(1.03); expect(Math.min(...ratios), kind).toBeLessThan(0.97) }
}, 60000)

// Nothing was saved once for a seed above a billion, which is half of all players: the runtime does not write what the rules cannot open.
test('a game with any seed can be saved and opened again', () => {
  for (const seed of [0, 1, 1e9, 2 ** 31 - 1]) {
    const s = fresh(0, 'normal', seed)
    give(s, 'build', { pad: 6, kind: 'bow' }); give(s, 'call')
    for (let i = 0; i < 200; i++) watch.step(s, [])
    expect(watch.decode(JSON.parse(JSON.stringify(watch.encode(s))), 2), 'seed ' + seed).toEqual(s)
    const game = createRuntime(manifest, watch, seed)
    game.enqueue({ tick: 1, seq: 0, type: 'start', args: { map: 0, mode: 'normal' } }); game.step()
    expect(game.snapshot(1).state.run.map, 'seed ' + seed).toBe(0)
  }
})

test('upgrade guidance uses the legal price and the exact automatic wave tick', () => {
  const s = fresh(0), run = s.run
  expect(R.nextWaveSeconds(run)).toBeNull()
  expect(R.upgradePlan(run)).toBeNull()
  give(s, 'build', { pad: 6, kind: 'bow' })
  run.coins = 0
  const plan = R.upgradePlan(run)
  expect(plan.short).toBe(D.TOWERS.bow.levels[1].cost)
  expect(give(s, 'raise', plan)).toBe(false)
  run.coins = plan.cost
  expect(R.upgradePlan(run).short).toBe(0)
  expect(give(s, 'raise', plan)).toBe(true)
  expect(R.upgradePlan(run).cost).toBe(Math.min(...[2, 3].map(i => D.TOWERS.bow.levels[i].cost)))
  give(s, 'call')
  const seconds = R.nextWaveSeconds(run), shown = []
  while (run.wave === 1 && run.t < 3000 && !run.done) {
    shown.push(R.nextWaveSeconds(run))
    watch.step(s, [])
  }
  expect(run.wave).toBe(2)
  expect(seconds).toBe(Math.ceil(run.t / R.TICKS))
  expect(shown).toEqual(shown.map((_, tick) => Math.ceil((run.t - tick) / R.TICKS)))
})
