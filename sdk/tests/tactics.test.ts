// @ts-nocheck
// Plays whole campaigns of the tactics sample with scripted squads, so "hard but fair" is a number and not a hope.
import { writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { pathToFileURL } from 'node:url'
import { beforeAll, expect, test } from 'vitest'
import { sdkCommand } from '../cli/main.js'
import { makeRng } from '../runtime/index.js'
import { tmpTestDir } from './tmp-test-dir.js'

let R, B, D, M, campaign
beforeAll(async () => {
  const dir = join(tmpTestDir('sdk-pass-'), 'game')
  sdkCommand(['new', 'pass-check', dir, '--starter', 'tactics'], process.cwd())
  writeFileSync(join(dir, 'package.json'), '{"type":"module"}')
  const load = file => import(pathToFileURL(join(dir, file)).href)
  ;[R, B, D, M] = await Promise.all(['rules.js', 'battle.js', 'data.js', 'maps.js'].map(load))
  campaign = R.campaign
})

const play = (s, type, args = null) => {
  if (!campaign.legal(s, { type, args })) return false
  campaign.step(s, [{ type, args }])
  return true
}
const stats = { skills: {}, perks: {}, kills: {}, squad: {} }
const count = (bag, k, n = 1) => { bag[k] = (bag[k] ?? 0) + n }

// How much a foe could hurt each tile next turn, from where the foes stand now.
function threat(b) {
  const map = Array(b.w * b.h).fill(0)
  for (const f of B.fighters(b, 'foe')) {
    if (f.numb || f.kind === 'golem') continue
    const stops = B.reach(b, f).stops
    for (let c = 0; c < map.length; c++) {
      if (B.blocked(b, c)) continue
      let best = 0
      for (const from of stops) if (B.inReach(b, f, 'strike', from, c)) {
        const cover = f.range > 1 && !f.magic ? B.coverAt(b, c, from) : 0
        best = Math.max(best, (f.aim - cover) / 100 * (f.damage + (f.range > 1 && !f.magic && !cover)))
        if (f.range === 1) break
      }
      map[c] += best
    }
  }
  for (const m of b.marks) for (const c of m.cells) map[c] += m.damage * 1.5
  return map
}
const goalField = s => {
  const { b } = s, map = M.MAPS[b.map], all = b.land.map((_, i) => i)
  let sources
  if (map.goal === 'escort') { const cart = B.living(b).find(u => u.kind === 'cart'); sources = [cart.cell] }
  else if (map.goal === 'hold') sources = [B.living(b).find(u => u.kind === 'shrine').cell]
  else if (map.goal === 'reach') sources = all.filter(c => b.land[c] === 'E')
  else if (map.goal === 'break') sources = B.living(b, 'foe').filter(B.isThing).map(u => u.cell)
  else sources = (goal => goal.length ? goal : B.fighters(b, 'foe'))(map.goal === 'slay' ? B.living(b, 'foe').filter(u => u.kind === 'fire') : []).map(u => u.cell)
  const dist = Array(all.length).fill(99); let front = sources; front.forEach(c => dist[c] = 0)
  for (let d = 1; front.length; d++) { const next = []; for (const c of front) for (const n of B.near(b, c)) if (dist[n] === 99 && !B.blocked(b, n)) { dist[n] = d; next.push(n) } front = next }
  return dist
}
const worth = (b, u, vs) => vs.reduce((n, v) => {
  const t = B.unit(b, v.id), p = v.chance / 100
  if (t.side === 'hero') return n - p * v.damage * 2
  const goal = M.MAPS[b.map].goal, scale = B.isThing(t) ? (goal === 'break' ? 0.9 : goal === 'slay' ? 1.1 : 0) : t.kind === 'warlord' ? 1.3 : t.kind === 'shaman' || t.kind === 'crossbow' ? 1.2 : 1
  return n + p * (Math.min(v.damage, t.hp) * scale + (v.damage >= t.hp ? 5 * scale : 0) + (B.isThing(t) ? 0 : 1.5 * (1 - t.hp / t.max)))
}, 0)

// Cover, focus fire, abilities and the goal.
function sensible(s, care = 1) {
  const ban = s.ban ?? new Set()
  for (let guard = 0; guard < 40 && s.phase === 'battle' && !s.b.result; guard++) {
    const { b } = s, risk = threat(b), field = goalField(s), goal = M.MAPS[b.map].goal
    const urgent = goal === 'reach' || (goal === 'break') ? 0.9 : goal === 'escort' ? 0.8 : goal === 'hold' ? 0.7 : 0.35
    const ground = (u, c) => -risk[c] * care * (risk[c] >= u.hp ? 1.2 : 0.55) * (u.kind === 'guard' ? 0.6 : 1) -
      (goal === 'escort' || goal === 'hold' ? Math.max(0, field[c] - 2) : field[c]) * urgent + (b.land[c] === '^' ? 0.4 : 0)
    let best = null
    const offer = (score, cmds) => { if (score > (best?.score ?? 0.05)) best = { score, cmds } }
    for (const u of B.fighters(b, 'hero')) {
      if (!u.actions && !u.cd) continue
      const here = ground(u, u.cell), r = u.actions ? B.reach(b, u).stops : [u.cell]
      const skills = ['strike', ...B.skillsOf(u)].filter(k => !ban.has(k) && !B.ready(u, k))
      for (const c of new Set([u.cell, ...r])) {
        const moved = c !== u.cell, at = ground(u, c) - here
        if (moved && !(u.actions > 0)) continue
        if (moved && B.watchers(b, u, [u.cell, c]).length) { if (u.hp < 5) continue }
        const move = moved ? [['move', { id: u.id, to: c }]] : []
        if (moved) offer(at - 0.1 - (u.attacked || u.actions > 1 ? 0 : 0.5), move)
        if (moved && u.actions < 2) continue
        for (const skill of skills) {
          const def = D.SKILLS[skill]
          if (!def.attack || def.at === 'self') continue
          for (const to of B.targets(b, u, skill, c)) {
            let v = worth(b, u, B.victims(b, u, skill, to, c)) + (skill === 'shove' ? 1 : skill === 'frost' || skill === 'pin' ? 1.5 : 0) - (def.cd ? 0.7 : 0)
            if (v > 0.8) offer(v + 1 + at * 0.6, [...move, ['use', { id: u.id, skill, to }]])
          }
        }
      }
      for (const skill of skills) {
        const use = (score, to = u.cell) => offer(score, [['use', { id: u.id, skill, to }]])
        const nearFoe = B.fighters(b, 'foe').filter(f => B.inReach(b, u, 'strike', u.cell, f.cell)).length
        if (skill === 'heal') for (const c of B.targets(b, u, skill)) { const t = B.unitAt(b, c); use((t.max - t.hp >= 4 ? Math.min(5, t.max - t.hp) + (t.hp < 5 ? 2 : 0) : 0), c) }
        if (skill === 'ward') for (const c of B.targets(b, u, skill)) use(risk[c] > 2 ? 1 + risk[c] * 0.4 : 0, c)
        if (skill === 'brace' && u.actions === 1) use(risk[u.cell] * 0.25)
        if (skill === 'bulwark') use(B.fighters(b, 'hero').filter(h => B.steps(b, h.cell, u.cell) <= 1).reduce((n, h) => n + risk[h.cell] * 0.35, 0))
        if (skill === 'watch' && u.actions === 1 && (u.attacked || !nearFoe)) use(B.fighters(b, 'foe').length ? 2.2 : 0)
        if (skill === 'dash' && !u.actions && !u.attacked) use(2)
        if (skill === 'dash' && u.actions === 1 && !u.attacked) use(1.5)
        if (skill === 'cry') { const n = B.fighters(b, 'hero').filter(h => B.steps(b, h.cell, u.cell) <= 2 && !h.attacked && h.actions).length; use(n > 1 && B.fighters(b, 'foe').some(f => B.steps(b, f.cell, u.cell) < 5) ? n * 0.9 : 0) }
        if (skill === 'rally') for (const c of B.targets(b, u, skill)) { const t = B.unitAt(b, c); if (t.attacked && !t.actions) { let v = 0; for (const x of B.targets(b, t, 'strike')) v = Math.max(v, worth(b, t, B.victims(b, t, 'strike', x))); use(v * 0.8, c) } }
        if (skill === 'build' && risk[u.cell] > 1) for (const c of B.targets(b, u, skill)) {
          const side = B.fighters(b, 'foe').filter(f => f.range > 1 && !f.magic && B.coverAt(b, u.cell, f.cell) < 20 && B.near(b, u.cell).includes(c) && Math.sign(f.cell % b.w - u.cell % b.w) * 1 + Math.sign(Math.floor(f.cell / b.w) - Math.floor(u.cell / b.w)) * b.w === c - u.cell).length
          use(side * 1.2 + (field[c] < field[u.cell] ? 0.7 : 0), c)
        }
        if (skill === 'trap') for (const c of B.targets(b, u, skill)) use(!B.isThing(u) && field[c] < field[u.cell] && B.near(b, c).some(n => B.unitAt(b, n)?.side === 'hero') ? 1.3 : 0.2, c)
      }
    }
    if (!best) break
    for (const [type, args] of best.cmds) { if (!play(s, type, args)) break; if (type === 'use') count(stats.skills, args.skill) }
  }
  play(s, 'end')
}

// Runs at the nearest foe and swings. No cover, no abilities, no thought for the goal.
function charge(s) {
  for (const id of s.b.units.filter(u => u.side === 'hero' && !B.isThing(u)).map(u => u.id)) for (let i = 0; i < 3 && s.b && !s.b.result; i++) {
    const { b } = s, u = B.unit(b, id)
    if (u.hp <= 0) break
    const goal = M.MAPS[b.map].goal, cart = B.living(b).find(x => x.kind === 'cart'), exits = b.land.flatMap((g, c) => g === 'E' ? [c] : [])
    const foes = B.living(b, 'foe').sort((x, y) => B.steps(b, x.cell, u.cell) - B.steps(b, y.cell, u.cell)), t = foes[0]
    if (!t && goal !== 'escort') break
    const hit = foes.find(f => play(s, 'use', { id, skill: 'strike', to: f.cell }))
    if (hit) continue
    if (u.attacked) break
    const field = goalless(b, goal === 'escort' ? cart.cell : goal === 'reach' ? exits[i % exits.length] : t.cell), to = B.reach(b, u).stops.sort((x, y) => field[x] - field[y])[0]
    if (!play(s, 'move', { id, to })) break
  }
  play(s, 'end')
}
const goalless = (b, cell) => {
  const dist = Array(b.land.length).fill(99); let front = [cell]; dist[cell] = 0
  for (let d = 1; front.length; d++) { const next = []; for (const c of front) for (const n of B.near(b, c)) if (dist[n] === 99 && !B.blocked(b, n)) { dist[n] = d; next.push(n) } front = next }
  return dist
}
const idle = s => play(s, 'end')

function camp(s, pick, { smart, only }) {
  const stage = M.STAGES[s.stage]
  if (stage.length > 1) play(s, 'way', { to: stage[pick(2)] })
  for (const h of R.alive(s)) while (R.canPromote(h)) { const perk = D.CLASSES[h.id].perks[h.rank][pick(2)]; play(s, 'promote', { id: h.id, perk }); count(stats.perks, perk) }
  if (smart) {
    const hurt = h => h.hurt / R.maxHp(h)
    const size = R.squadSize(s), best = R.alive(s).filter(h => !only || h.id === only).sort((x, y) => (hurt(x) > 0.5) - (hurt(y) > 0.5) || x.battles - y.battles || hurt(x) - hurt(y)).slice(0, size).map(h => h.id)
    for (const id of [...s.squad]) if (!best.includes(id)) play(s, 'squad', { id })
    for (const id of best) if (!s.squad.includes(id)) play(s, 'squad', { id })
    for (const id of [...s.squad]) if (!best.includes(id)) play(s, 'squad', { id })
    for (const h of R.alive(s).filter(h => s.squad.includes(h.id)).sort((x, y) => hurt(y) - hurt(x))) if (h.hurt > 2) play(s, 'buy', { item: 'bandage', id: h.id })
    if (s.supplies >= 5 && s.banners === 0) play(s, 'buy', { item: 'banner' })
    if (s.supplies >= 4) play(s, 'buy', { item: 'whet' })
    if (s.supplies >= 3) play(s, 'buy', { item: 'meal' })
    if (s.supplies >= 4) play(s, 'buy', { item: 'drill', id: s.squad.find(id => s.heroes.find(h => h.id === id).xp < 130) })
  }
  if (only) for (const id of [...s.squad]) if (id !== only) play(s, 'squad', { id })
  for (const id of s.squad) count(stats.squad, id)
  play(s, 'deploy')
}
function run(seed, level, turn, { smart = true, only, ban, from } = {}) {
  let s = campaign.init(seed)
  const random = makeRng(seed * 7919), pick = k => Math.floor(random() * k), lost = {}, won = {}
  play(s, 'begin', { level })
  if (from) s = from(s)
  if (ban) Object.defineProperty(s, 'ban', { value: new Set(ban) })
  for (let guard = 0; s.phase !== 'over'; guard++) {
    if (guard > 900) throw Error('This campaign never ends: ' + level + ' ' + seed)
    if (s.phase === 'camp') camp(s, pick, { smart, only })
    else if (s.phase === 'report') play(s, 'next')
    else if (s.b.result) {
      count(s.b.result === 'won' ? won : lost, s.b.map)
      play(s, 'next')
      for (const h of s.report.heroes) count(stats.kills, h.id, h.kills ?? 0)
    } else {
      const { round } = s.b
      turn(s)
      // Every turn of every campaign can be saved.
      campaign.decode(s)
      // The foes' turn always ends: with a result, or with the next round.
      if (!s.b.result && s.b.round !== round + 1) throw Error('The turn did not end on ' + s.b.map)
    }
  }
  return { s, won, lost, win: s.report.won }
}
const wins = (n, level, turn, options, first = 1) => {
  let total = 0
  const lost = {}, won = {}
  for (let seed = first; seed < first + n; seed++) {
    const game = run(seed, level, turn, options)
    total += +game.win
    for (const map in game.won) count(won, map, game.won[map])
    for (const map in game.lost) count(lost, map, game.lost[map])
  }
  return { rate: total / n, won, lost }
}
// Straight to the camp before one battle, with everybody recruited and promoted once.
const at = (stage, way = null) => s => {
  Object.assign(s, { phase: 'camp', b: null, stage, way, supplies: 6, heroes: Object.keys(D.CLASSES).map((id, i) => ({ id, xp: 60, rank: 1, perks: [D.CLASSES[id].perks[0][i % 2]], hurt: 0, dead: false, kills: 0, battles: 0 })) })
  s.squad = s.heroes.slice(0, R.squadSize(s)).map(h => h.id)
  return campaign.decode(s)
}
const everyMap = () => M.STAGES.flatMap((maps, stage) => maps.map(map => ({ map, stage })))
const battleOn = (map, stage, level = 'normal', seed = 5) => {
  const s = campaign.init(seed)
  play(s, 'begin', { level })
  const ready = at(stage, M.STAGES[stage].length > 1 ? map : null)(s)
  play(ready, 'deploy')
  expect(ready.b.map).toBe(map)
  return ready
}

test('careful play wins on Normal, charging in does not, and doing nothing never does', () => {
  const easy = wins(12, 'easy', sensible), normal = wins(30, 'normal', sensible), hard = wins(20, 'hard', sensible)
  console.log('sensible', { easy: easy.rate, normal: normal.rate, hard: hard.rate }, 'lost on', { ...normal.lost }, { ...hard.lost })
  expect(easy.rate).toBeGreaterThanOrEqual(0.9)
  expect(normal.rate).toBeGreaterThanOrEqual(0.65)
  expect(normal.rate).toBeLessThan(1)
  expect(hard.rate).toBeLessThan(0.45)
  expect(hard.rate).toBeLessThan(normal.rate)
  const rush = wins(30, 'normal', charge, { smart: false }).rate
  console.log('charge', rush)
  expect(rush).toBeLessThan(0.2)
  for (const level of ['easy', 'normal', 'hard']) expect(wins(5, level, idle).rate).toBe(0)

  // Everything in the box got used on the way.
  expect(Object.keys(stats.skills).sort()).toEqual(Object.keys(D.SKILLS).sort())
  expect(Object.keys(stats.perks).sort()).toEqual(Object.keys(D.PERKS).sort())
  for (const id of Object.keys(D.CLASSES)) { expect(stats.squad[id]).toBeGreaterThan(20); expect(stats.kills[id]).toBeGreaterThan(5) }
}, 60000)

test('every battle can be won and can be lost', () => {
  for (const { map, stage } of everyMap()) {
    const outcome = turn => {
      const results = new Set()
      for (let seed = 1; seed <= 6; seed++) {
        const s = battleOn(map, stage, 'normal', seed)
        while (!s.b.result) turn(s)
        results.add(s.b.result)
        if (turn === sensible && results.has('won')) break
      }
      return [...results]
    }
    expect(outcome(sensible), map).toContain('won')
    expect(outcome(idle), map).toEqual(['lost'])
  }
}, 60000)

test('no single hero and no single ability wins alone', () => {
  for (const id of Object.keys(D.CLASSES)) expect(wins(2, 'normal', sensible, { only: id, from: at(3) }).rate, id).toBe(0)
  const others = Object.keys(D.SKILLS).filter(k => k !== 'strike'), only = k => wins(12, 'normal', sensible, { ban: others.filter(x => x !== k) }).rate
  const all = wins(12, 'normal', sensible).rate, plain = only('none'), blast = only('blast')
  console.log('all abilities', all, 'attacks only', plain, 'attacks and Blast', blast)
  expect(plain).toBeLessThan(0.5)
  expect(blast).toBeLessThan(all)
}, 60000)

test('foes start and goals stand where heroes can get to them', () => {
  for (const { map, stage } of everyMap()) {
    // Hard has every extra foe.
    const { b } = battleOn(map, stage, 'hard'), start = B.fighters(b, 'hero')[0].cell, seen = new Set([start])
    for (const c of seen) for (const n of B.near(b, c)) if (!B.blocked(b, n)) seen.add(n)
    const goals = [...B.living(b).map(u => u.cell), ...b.waves.map(w => w.cell), ...b.land.flatMap((g, c) => g === 'E' ? [c] : [])]
    for (const c of goals) expect(seen.has(c), `${map}: tile ${c}`).toBe(true)
    if (M.MAPS[map].goal === 'reach' || M.MAPS[map].goal === 'escort') expect(b.land).toContain('E')
  }
})

test('sight and reach are the same both ways, and the preview is what happens', () => {
  for (const { map, stage } of everyMap()) {
    const { b } = battleOn(map, stage), size = b.w * b.h
    for (let a = 0; a < size; a++) for (let c = 0; c < size; c++) {
      b.props = b.props.slice(0, a === c ? size : undefined)
      if (B.sight(b, a, c) !== B.sight(b, c, a)) throw Error(`${map}: ${a} and ${c}`)
    }
  }
  // Over many seeds the shown chance is the real one, and a hit does the damage shown.
  let hits = 0, shown = 0
  for (let seed = 1; seed <= 400; seed++) {
    const s = battleOn('low-road', 0, 'normal', seed), u = B.fighters(s.b, 'hero').find(x => x.kind === 'archer'), foe = B.fighters(s.b, 'foe')[0]
    u.cell = B.near(s.b, foe.cell).find(c => !B.blocked(s.b, c) && !B.unitAt(s.b, c))
    const { chance, damage } = B.odds(s.b, u, foe), hp = foe.hp
    expect(play(s, 'use', { id: u.id, skill: 'strike', to: foe.cell })).toBe(true)
    if (foe.hp < hp) { hits++; expect(hp - foe.hp).toBe(Math.min(hp, damage)) }
    shown = chance / 100
  }
  expect(Math.abs(hits / 400 - shown)).toBeLessThan(0.07)
})

test('random taps never break the rules or the save', () => {
  for (let seed = 1; seed <= 30; seed++) {
    const { map, stage } = everyMap()[seed % 10], random = makeRng(seed), pick = list => list[Math.floor(random() * list.length)]
    let s = battleOn(map, stage, pick(['easy', 'normal', 'hard']), seed)
    for (let i = 0; i < 120 && !s.b.result; i++) {
      const u = pick(B.fighters(s.b, 'hero')), skill = pick(['strike', ...B.skillsOf(u)]), aims = B.targets(s.b, u, skill)
      const choice = pick([['move', { id: u.id, to: pick(B.reach(s.b, u).stops) }], ['use', { id: u.id, skill, to: pick(aims.length ? aims : [0]) }], ['undo'], ['end']])
      if (!play(s, ...choice)) continue
      expect(s.events.length).toBeLessThan(200)
      s = campaign.decode(JSON.parse(JSON.stringify(s)))
    }
  }
})

test('a foe never arrives inside something built on its tile', () => {
  const s = battleOn('supply-cart', 1), wave = s.b.waves[0]
  s.b.props = s.b.props.with(wave.cell, 'crates')
  s.b.round = wave.round - 1
  play(s, 'end')
  expect(s.events.some(e => e.type === 'spawn')).toBe(true)
  expect(() => campaign.decode(s)).not.toThrow()
})

test('winning the last battle ends the campaign', () => {
  const s = battleOn('warlord', 7)
  s.b.result = 'won'
  play(s, 'next')
  expect([s.phase, s.stage, s.report.last, R.nextMap(s)]).toEqual(['report', 8, true, null])
  play(s, 'next')
  expect(campaign.decode(s).phase).toBe('over')
})

test('undo gives a move back, until something was revealed', () => {
  const s = battleOn('low-road', 0), before = structuredClone(s.b), u = B.fighters(s.b, 'hero')[0], [to] = B.reach(s.b, u).stops.filter(c => c !== u.cell)
  expect(play(s, 'move', { id: u.id, to })).toBe(true)
  expect(play(s, 'undo')).toBe(true)
  expect(s.b.units).toEqual(before.units)
  expect(play(s, 'undo')).toBe(false)
  play(s, 'move', { id: u.id, to })
  play(s, 'use', { id: u.id, skill: 'brace', to: u.cell })
  const other = B.fighters(s.b, 'hero')[1], foe = B.fighters(s.b, 'foe')[0]
  other.cell = B.near(s.b, foe.cell).find(c => !B.blocked(s.b, c) && !B.unitAt(s.b, c))
  play(s, 'use', { id: other.id, skill: 'strike', to: foe.cell })
  expect(play(s, 'undo'), 'a roll was seen').toBe(false)
})

test('the same seed and choices give the same battle, and a reload changes no roll', () => {
  const a = campaign.init(99)
  play(a, 'begin', { level: 'normal' })
  let b = structuredClone(a)
  for (let i = 0; i < 6 && !a.b?.result; i++) {
    sensible(a)
    b = campaign.decode(JSON.parse(JSON.stringify(b)), 2)
    sensible(b)
    expect(b).toEqual(a)
  }
  expect(run(3, 'hard', sensible).s).toEqual(run(3, 'hard', sensible).s)
})

test('a fall is forever on Hard and only a wound on Normal', () => {
  for (const [level, dead] of [['normal', false], ['hard', true]]) {
    const s = battleOn('low-road', 0, level), u = B.fighters(s.b, 'hero')[0]
    u.hp = 0
    B.fighters(s.b, 'hero')[0].hp = 3
    s.b.result = 'won'
    play(s, 'next')
    expect(s.heroes.find(h => h.id === u.id).dead).toBe(dead)
    expect(s.heroes.find(h => h.id === u.id).hurt).toBeGreaterThan(0)
    expect(s.heroes.some(h => h.id !== u.id && h.hurt > 0 && !h.dead), 'wounds carry over').toBe(true)
    play(s, 'next')
    if (dead) expect(play(s, 'squad', { id: u.id })).toBe(false)
  }
})

test('a save comes back whole, a broken one is refused, and the old sample starts fresh', () => {
  const s = battleOn('shrine', 3)
  sensible(s)
  expect(campaign.decode(JSON.parse(JSON.stringify(s)))).toEqual(s)
  const broken = [
    x => { x.phase = 'nowhere' }, x => { x.level = 'godlike' }, x => { x.rng = -1 }, x => { x.supplies = NaN }, x => { x.heroes = 'none' }, x => { x.heroes[0].id = '__proto__' },
    x => { x.heroes[0].perks = ['ward', 'ward'] }, x => { x.heroes.push(x.heroes[0]) }, x => { x.b = null }, x => { x.b.map = 'moon' }, x => { x.b.units[0].cell = 999 }, x => { x.b.units[0].hp = 1000 },
    x => { x.b.units[1].cell = x.b.units[0].cell; x.b.units[1].hp = x.b.units[0].hp = 1 }, x => { x.b.land.pop() }, x => { x.b.waves = [{ round: 2, kind: 'dragon', cell: 1 }] }, x => { x.b.marks = [null] },
  ]
  broken.forEach((spoil, i) => {
    const copy = structuredClone(s)
    spoil(copy)
    expect(() => campaign.decode(copy), 'broken save ' + i).toThrow()
  })
  for (const nothing of [null, undefined, 7, 'x', [], {}]) expect(() => campaign.decode(nothing)).toThrow()
  const old = { grid: { width: 6, height: 5 }, units: [], turn: 'player', round: 3, result: null }
  expect(campaign.decode(old, 1)).toEqual(campaign.init(1))
  expect(() => campaign.decode(old, 2)).toThrow()
})

test('a shield on a tile means cover from those who shoot, as the odds have it, and blades do not count', () => {
  const s = campaign.init(1); play(s, 'begin', { level: 'normal' })
  const { b } = s, u = B.living(b, 'hero').find(h => h.kind === 'archer'), bow = B.living(b, 'foe').find(f => f.kind === 'crossbow'), home = u.cell
  let safe = 0, bare = 0
  for (const c of b.land.keys()) {
    if (B.blocked(b, c) || B.unitAt(b, c) && c !== home) continue
    const at = B.shelter(b, c); u.cell = c
    if (at.all.length) { expect(at.all).toEqual([bow]); expect(at.cover).toBe(Number(/-(\d+)% (high )?cover/.exec(B.odds(b, bow, u, 'strike', bow.cell).why.join())?.[1] ?? 0)); at.cover ? safe++ : bare++ }
    u.cell = home
  }
  expect([safe > 1, bare > 10]).toEqual([true, true])
  bow.hp = 0; expect(B.shelter(b, home)).toEqual({ all: [], safe: 0, cover: 0 })
})
