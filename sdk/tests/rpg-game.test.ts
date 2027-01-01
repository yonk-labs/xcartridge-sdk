// @ts-nocheck
// Plays the whole of the Ember Road sample with a scripted player, through the same commands as the screen, so
// "every class can finish it" and "crafting matters" are numbers and not hopes.
import { appendFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { pathToFileURL } from 'node:url'
import { beforeAll, describe, expect, test, vi } from 'vitest'
import { sdkCommand } from '../cli/main.js'
import { tmpTestDir } from './tmp-test-dir.js'

// Whole campaigns take a few seconds, and longer on a busy machine.
vi.setConfig({ testTimeout: 60_000 })
let R, D, Q, P, A, sdk, party, P0
beforeAll(async () => {
  const dir = join(tmpTestDir('sdk-ember-'), 'game')
  P0 = dir
  sdkCommand(['new', 'ember-check', dir, '--starter', 'rpg'], process.cwd())
  writeFileSync(join(dir, 'package.json'), '{"type":"module"}')
  ;[R, D, Q, P, A, sdk] = await Promise.all(['rules', 'data', 'quests', 'places', 'auto', 'sdk'].map(f => import(pathToFileURL(join(dir, f + '.js')).href)))
  party = R.party
})
const CLASSES = ['warden', 'strider', 'kindler', 'mender']
const reload = s => R.campaign.decode(JSON.parse(JSON.stringify(R.campaign.encode(s))), 2)

// ---- A scripted player. It reads only what the screen shows. ----
const LEARN = { warden: ['thick', 'crack', 'wall', 'heavy', 'rooted', 'sweep', 'bastion', 'bellBlow'], strider: ['steady', 'light', 'pin', 'adder', 'keen', 'smoke', 'heartshot', 'packHunt'],
  kindler: ['stoke', 'iceSkin', 'coldBlood', 'wildfire', 'bellows', 'sleet', 'sunfall', 'mirror'], mender: ['gentle', 'bramble', 'bitter', 'balm', 'hardy', 'raise', 'safeLight', 'lamplight'] }
const BODY = { warden: 'mail', strider: 'coat', kindler: 'robe', mender: 'robe' }
const attackOnly = s => { const { b } = s.fight, up = party.upNow(b), [strike] = up.skills, ids = party.skillTargets(R.BATTLE, b, up.id, strike); return { skill: strike, target: ids.sort((x, y) => health(b, x) - health(b, y))[0] } }
const health = (b, id) => b.fighters.find(f => f.id === id).hp
function play(cls, seed, { fight = 'sensible', bossFight = fight, craft = true, jobs = true, direct = false, ending = 'feed', thief = 'hand', onStep, max = 4000, tries = 8 } = {}) {
  const log = { steps: 0, fights: 0, wins: 0, bosses: {}, falls: [], turns: 0, stuck: null }
  let s = R.campaign.init(seed), lastShop = ''
  const can = (type, args = null) => R.campaign.legal(s, { type, args })
  const send = (type, args = null) => { if (!can(type, args)) return false; R.campaign.step(s, [{ type, args }]); log.steps++; s = onStep?.(s, type, args) ?? s; return true }
  const must = (type, args) => { if (!send(type, args)) throw Error(`refused ${type} ${JSON.stringify(args)} on ${s.map} ${s.x},${s.y}`) }
  const battle = () => {
    const foe = s.fight.foe, boss = !!P.thingOf(foe).boss, policy = boss ? bossFight : fight
    for (let i = 0; i < 400 && !s.fight.report; i++) { must('act', policy === 'attack' ? attackOnly(s) : A.suggest(s)); log.turns++ }
    const { result } = s.fight.report ?? { result: 'endless' }
    if (result === 'endless') throw Error('endless fight ' + foe)
    log.fights++; if (result === 'won') log.wins++; else log.falls.push(foe)
    if (boss) { log.bosses[foe] ??= []; log.bosses[foe].push(result) }
    if (log.falls.filter(f => f === foe).length >= tries) log.stuck = foe
    must('next')
    return result === 'won'
  }
  // Walk to a thing, through stairs, and through foes if there is no other way. False when it could not get there.
  const go = (path, { brave = true, home = false } = {}) => {
    for (let i = 0; i < 60; i++) {
      const leg = R.legTo(s, path)
      if (!leg || (!brave && leg.thing.kind === 'foe' && !leg.last)) return false
      if (leg.path.length) { must('walk', leg.path.at(-1)); }
      if (leg.last) return true
      must('use', { id: leg.thing.id })
      if (s.phase === 'battle' && !battle()) return false
      if (!home && weak()) return false
    }
    throw Error('lost on the way to ' + path)
  }
  const weak = () => s.party.reduce((n, p) => n + p.share, 0) / s.party.length < 0.6
  const REST = { village: ['village/hesk'], cellars: ['cellars/hearth', 'cellars/camp', 'village/hesk'], works: ['works/hearth', 'cellars/hearth'], deep: ['deep/camp', 'deep/aldous', 'works/hearth'], heart: ['deep/camp'] }
  const heal = () => {
    while (weak() && send('eat'));
    if (!weak()) return
    for (const path of REST[s.map]) { const t = P.thingOf(path); if (!t.rest || !R.holds(s, t.needs) || (t.rest !== true && !R.holds(s, t.rest))) continue; if (go(path, { home: true })) { must('rest', { id: path.split('/')[1] }); return } if (!weak()) return }
  }
  const grab = () => {
    for (const t of R.here(s)) {
      const path = s.map + '/' + t.id
      if ((t.loot && !R.isOpen(s, path)) || (t.gather && !R.isEmpty(s, path))) { const leg = R.legTo(s, path); if (leg?.last && leg.path.length < 25 && go(path, { brave: false })) must('use', { id: t.id }) }
    }
  }
  const main = c => (c === 'warden' || c === 'strider' ? 'attack' : 'power')
  const dress = () => {
    for (const { id } of s.party) for (const slot of Object.keys(D.SLOTS)) {
      const c = R.classOf(s, id), value = i => { const g = R.gives(i), w = { attack: main(c) === 'attack' ? 3 : 0, power: main(c) === 'power' ? 3 : 0.6, defense: 2, speed: 0.7, maxHp: 0.35, maxFocus: 1.5, regen: 4 }; return Object.entries(g).reduce((n, [k, v]) => n + v * (w[k] ?? 0), 0) }
      const best = s.bag.items.filter(i => i.place === 'bag' && !i.slot && D.ITEMS[i.key].slot === slot && R.canWear(s, id, i)).sort((a, b) => value(b) - value(a))[0], now = R.worn(s, id, slot)
      if (best && (!now || value(best) > value(now))) send('equip', { who: id, id: best.id })
    }
    for (const { id } of s.party) for (const node of LEARN[R.classOf(s, id)]) send('learn', { who: id, node })
  }
  const shop = () => {
    if (!go('village/maren', { home: true })) return
    const tiers = [['deep', 'heavy', 'cold'], [3, 2, 1]]
    for (const { id } of s.party) {
      const c = R.classOf(s, id), w = D.CLASSES[c].weapon, worn = slot => { const i = R.worn(s, id, slot); return i ? D.ITEMS[i.key].tier ?? 0 : 0 }
      if (craft) {
        for (const k of tiers[0]) if (D.ITEMS[w + '-' + k].tier > worn('weapon') && send('craft', { key: w + '-' + k })) { dress(); break }
        for (const n of tiers[1]) if (n > worn('body') && send('craft', { key: BODY[c] + '-' + n })) { dress(); break }
        for (const k of ['boots', 'amulet', 'miner-gloves']) if (!R.worn(s, id, D.ITEMS[k].slot)) { if (send('craft', { key: k })) dress() }
        for (const slot of ['weapon', 'body']) { const i = R.worn(s, id, slot); if (i && s.bag.cash > 60) send('upgrade', { id: i.id }) }
      }
    }
    if (craft && R.count(s, 'lantern') === 0 && R.holds(s, { flag: 'started:lantern' }) && !R.holds(s, { flag: 'quest:lantern' })) send('craft', { key: 'lantern' })
    if (go('village/hesk', { home: true })) { for (const [k, n] of [['red', 3], ['bandage', 2], ['bread', 2]]) while (R.count(s, k) < n && s.bag.cash > (craft ? 60 : 25) && send('buy', { key: k })); must('rest', { id: 'hesk' }) }
  }
  must('begin', { cls })
  for (let i = 0; i < max; i++) {
    if (log.stuck) break
    if (s.phase === 'over') break
    dress(); if (!direct) { heal(); grab() }
    // Back to the village when a line ends or a new tier of things can be made.
    const key = R.roadDone(s) + (R.holds(s, { flag: 'corin-free' }) ? 'a' : '') + (R.holds(s, { flag: 'bell-rung' }) ? 'b' : '') + (R.holds(s, { flag: 'did:warden:orchard' }) ? 'c' : '') + (R.holds(s, { flag: 'did:warden:camp' }) ? 'd' : '') + (R.holds(s, { flag: 'did:ember:choose' }) ? 'e' : '') + (log.falls.filter(f => P.thingOf(f).boss).length)
    if (!direct && key !== lastShop) { lastShop = key; shop(); continue }
    if (jobs) { const job = R.jobsNow(s)[0]; if (job && go(job.by)) { must('take', { quest: job.id }); continue } }
    const open = R.openNow(s).filter(o => jobs || o.quest.kind === 'road').filter(o => !(o.step.id === 'make' && !craft) && !(o.step.id === 'give' && o.missing.length))
    const o = open.find(x => x.quest.kind === 'job' && x.step.id !== 'make') ?? open.find(x => x.quest.kind === 'road')
    if (!o) break
    if (!go(o.step.at)) continue
    const t = R.beside(s).find(x => s.map + '/' + x.id === o.step.at)
    if (!t) continue
    if (o.step.when || o.step.choices?.some(c => c.when)) { must('use', { id: t.id }); if (s.phase === 'battle') battle(); continue }
    const pick = o.step.choices?.filter(c => !c.retry), want = { choose: ending, find: thief }[o.step.id]
    must('quest', { quest: o.quest.id, step: o.step.id, ...(pick && { choice: (pick.find(c => c.id === want) ?? pick[seed % pick.length]).id }) })
  }
  return { s, ...log, done: s.phase === 'over' }
}

// ---- What each story line adds to the places before it ----
const NEW = {
  forge: ['cellars/down', 'cellars/grette', 'cellars/camp', 'cellars/seam', 'cellars/stray'],
  bell: ['works/down', 'works/wheel', 'works/drifters', 'cellars/cistern', 'cellars/sunken', 'village/garden1', 'village/garden2', 'village/cauldron'],
  warden: ['deep/down', 'works/boat'],
  ember: ['heart/ember'],
}
const GROUND = { forge: ['cellars', 2, 13], bell: ['cellars', 18, 9], warden: ['deep', 24, 7] }
const isHere = (s, path) => R.here({ ...s, map: path.split('/')[0] }).some(t => t.id === path.split('/')[1])
const isFloor = (s, [map, x, y]) => P.walkableNow(P.placeOf(map), R.facts(s))({ x, y })

test('the quests and the places add up', () => {
  const places = P.PLACES.flatMap(p => p.things.map(t => p.id + '/' + t.id))
  const checked = sdk.quests.checkQuests(Q.QUESTS, { facts: R.GAME_FACTS, places })
  expect(checked.problems).toEqual([])
  expect(checked.ok).toBe(true)
  expect(sdk.world.storyMap.checkPlaces(P.WORLD, Q.QUESTS, {}, { facts: R.GAME_FACTS })).toEqual([])
  expect(Q.ROAD).toEqual(['forge', 'bell', 'warden', 'ember'])
})

const results = {}
describe.each(CLASSES)('%s', cls => {
  test.each([['feed', 'hand', 100], ['bank', 'free', 107]])('finishes all three lines and the ending %s', (ending, thief, seed) => {
    const lines = [], phases = new Set()
    let n = 0
    const r = play(cls, seed, { ending, thief, onStep(s, type) {
      const { flags } = R.facts(s)
      for (const line of Q.ROAD) {
        const closed = flags.includes('quest:' + line)
        if (closed && !lines.includes(line)) {
          lines.push(line)
          const back = reload(s)
          for (const path of NEW[line]) for (const state of [s, back]) expect(isHere(state, path), path + ' after ' + line).toBe(true)
          if (GROUND[line]) for (const state of [s, back]) expect(isFloor(state, GROUND[line])).toBe(true)
        }
        if (!closed) { for (const path of NEW[line]) expect(isHere(s, path), path + ' before ' + line).toBe(false); if (GROUND[line]) expect(isFloor(s, GROUND[line])).toBe(false) }
      }
      // The goal card and the journal read the same open steps.
      if (s.phase === 'map' && !s.ended) expect(R.openNow(s).map(o => o.step.id)).toContain(R.goal(s).step.id)
      // Every ninth step, and often in the middle of a fight, the game goes on from a reloaded save.
      if (++n % 9) return
      phases.add(s.phase + (s.fight?.report ? ' report' : ''))
      const back = reload(s)
      expect(back).toEqual(s)
      return back
    } })
    expect(r.stuck).toBe(null)
    expect(r.done).toBe(true)
    expect(lines).toEqual(Q.ROAD)
    expect(phases.has('map') && phases.has('battle')).toBe(true)
    expect(R.facts(r.s).flags).toContain('chose-' + ending)
    expect(R.epilogue(r.s).length).toBeGreaterThan(3)
    expect(r.steps).toBeGreaterThan(400)
    ;(results[cls] ??= []).push(r)
  })

  test('hitting only with Strike does not beat the second and third boss', () => {
    const late = ['works/eel', 'deep/duel', 'heart/drake']
    for (const seed of [100, 107]) {
      // Three tries: after three losses the last boss is nearly beaten already, and lets anybody past.
      const r = play(cls, seed, { bossFight: 'attack', tries: 3 })
      expect(r.done).toBe(false)
    }
    // Straight to the bosses with a party that got there by playing well.
    for (const boss of late.slice(0, 2)) {
      let tried = 0, won = 0
      play(cls, 100, { onStep(s, type) {
        if (type !== 'use' || s.fight?.foe !== boss || tried) return
        for (let i = 0; i < 6; i++) {
          const copy = { ...reload(s), rng: 1000 + i }
          for (let turn = 0; turn < 400 && !copy.fight.report; turn++) R.campaign.step(copy, [{ type: 'act', args: attackOnly(copy) }])
          tried++; won += copy.fight.report?.result === 'won'
        }
      } })
      expect(tried, boss).toBe(6)
      expect(won, boss).toBeLessThanOrEqual(1)
    }
  })
})

test('a sensible player wins most fights, sometimes falls, and no class is left behind', () => {
  const rate = {}, all = { fights: 0, wins: 0 }
  for (const cls of CLASSES) {
    const runs = [...results[cls], ...[114, 121, 128, 135].map((seed, i) => play(cls, seed, { ending: i % 2 ? 'bank' : 'feed' }))]
    const fights = runs.reduce((n, r) => n + r.fights, 0), wins = runs.reduce((n, r) => n + r.wins, 0)
    rate[cls] = wins / fights; all.fights += fights; all.wins += wins
    expect(runs.every(r => r.done), cls).toBe(true)
  }
  expect(all.wins / all.fights).toBeGreaterThan(0.85)
  expect(all.wins).toBeLessThan(all.fights)
  expect(Math.min(...Object.values(rate)) / Math.max(...Object.values(rate))).toBeGreaterThan(0.85)
})

test('a player who only follows the goal card gets through too, because whatever beat them stays hurt', () => {
  for (const cls of CLASSES) for (const seed of [100, 107]) {
    const r = play(cls, seed, { direct: true, craft: false, jobs: false, tries: 20 })
    expect(r.done, `${cls} ${seed} stuck on ${r.stuck}`).toBe(true)
    for (const foe of new Set(r.falls)) expect(r.falls.filter(f => f === foe).length, `${cls} ${seed} ${foe}`).toBeLessThanOrEqual(foe === 'heart/drake' ? 3 : 6)
    expect(r.s.hurt).toEqual({})
  }
  const s = R.campaign.init(3)
  expect(R.startsAt({ ...s, hurt: { 'works/eel': 2 } }, 'works/eel')).toBeCloseTo(0.6)
  expect([1, 2, 3, 4].map(n => R.startsAt({ ...s, hurt: { 'heart/drake': n } }, 'heart/drake').toFixed(1))).toEqual(['0.7', '0.4', '0.1', '0.1'])
  expect(R.startsAt(s, 'works/eel')).toBe(1)
  expect(() => R.campaign.decode({ ...s, hurt: { 'works/eel': 9 } }, 2)).toThrow(/hurt/)
})

test('never crafting is clearly harder', () => {
  let made = 0, bare = 0
  for (const cls of CLASSES) for (const seed of [100, 114]) { made += play(cls, seed).turns; bare += play(cls, seed, { craft: false }).turns }
  expect(bare / made).toBeGreaterThan(1.4)
})

test('nothing the story needs can be lost, and a full bag never refuses a reward', () => {
  const story = Object.keys(D.ITEMS).filter(k => D.ITEMS[k].protected)
  play('mender', 100, { onStep(s) {
    if (s.phase !== 'map') return
    for (const i of s.bag.items) if (story.includes(i.key)) for (const type of ['sell', 'salvage']) expect(R.campaign.legal(s, { type, args: { id: i.id } }), type + ' ' + i.key).toBe(false)
  } })
  // The step that hands something over still works when there is no room: it goes to the chest at the inn.
  let paid = 0
  play('warden', 100, { onStep(s, type, args) {
    if (s.phase !== 'map' || paid > 5) return
    for (const o of R.openNow(s)) {
      const reward = o.step.reward?.items ?? {}, full = reload(s)
      if (!Object.keys(reward).length || o.step.choices || o.step.when || !R.campaign.legal(s, { type: 'quest', args: { quest: o.quest.id, step: o.step.id } })) continue
      while (full.bag.items.filter(i => i.place === 'bag' && !i.slot).length < 20) full.bag.items.push({ id: ++full.bag.serial, key: 'boots', count: 1, place: 'bag', rank: 0, durability: 0, parts: [] })
      R.campaign.step(full, [{ type: 'quest', args: { quest: o.quest.id, step: o.step.id } }])
      for (const [k, n] of Object.entries(reward)) expect(R.count(full, k)).toBeGreaterThanOrEqual(R.count(s, k) + n)
      reload(full)
      paid++
    }
  } })
  expect(paid).toBeGreaterThan(0)
})

test('the fight screen has a place for everybody, and every award says what it is for', () => {
  for (const p of P.PLACES) for (const t of p.things) if (t.foes) expect(D.SPOTS.foe[t.foes.length - 1]?.length, `${p.id}/${t.id}`).toBe(t.foes.length)
  expect(D.SPOTS.hero[Object.keys(D.FRIENDS).length].length).toBe(1 + Object.keys(D.FRIENDS).length)
  for (const a of R.awardRows(R.campaign.init(1))) expect(a.text, a.id).toBeTruthy()
})

test('food comes out of the bag before the chest at the inn', () => {
  const s = R.campaign.init(1); R.campaign.step(s, [{ type: 'begin', args: { cls: 'warden' } }])
  s.bag.items = s.bag.items.filter(i => i.key !== 'bread')
  for (const [place, count] of [['vault', 3], ['bag', 2]]) s.bag.items.push({ id: ++s.bag.serial, key: 'bread', count, place, rank: 0, durability: 0, parts: [] })
  s.party[0].share = 0.5
  R.campaign.step(s, [{ type: 'eat', args: {} }])
  expect([R.count(s, 'bread', 'bag'), R.count(s, 'bread', 'vault')]).toEqual([1, 3])
})

test('a stone in a weapon can be swapped with a full bag', () => {
  const s = R.campaign.init(1), step = c => R.campaign.step(s, [c]), id = key => s.bag.items.findLast(i => i.key === key && !s.bag.items.some(x => x.parts.includes(i.id))).id
  const give = key => { const r = sdk.inventory.transact(D.BAG, s.bag, { type: 'grant', key, count: 1 }); expect(r.ok).toBe(true); s.bag = r.state }
  step({ type: 'begin', args: { cls: 'warden' } }); const key = Object.keys(D.ITEMS).find(k => D.ITEMS[k].slot === 'weapon' && D.ITEMS[k].sockets?.length && D.ITEMS[k].weapon === D.CLASSES.warden.weapon); give(key); const weapon = id(key); step({ type: 'equip', args: { who: 'hero', id: weapon } })
  give('stone-fire'); step({ type: 'fit', args: { id: weapon, part: id('stone-fire') } }); give('stone-frost'); while (sdk.inventory.contents(s.bag, 'bag').length < D.BAG.capacity) give(key)
  const swap = { type: 'fit', args: { id: weapon, part: id('stone-frost') } }; expect(R.campaign.legal(s, swap)).toBe(true); step(swap)
  expect(s.bag.items.find(i => i.id === s.bag.items.find(x => x.id === weapon).parts[0]).key).toBe('stone-frost'); expect(sdk.inventory.contents(s.bag, 'bag').length).toBe(D.BAG.capacity)
})
test('falling costs a few coins and teaches something', () => {
  let checked = 0, before
  play('warden', 107, { bossFight: 'attack', tries: 1, onStep(s, type) {
    if (s.fight?.report?.result === 'lost') before = structuredClone(s)
    if (type !== 'next' || !before) return
    expect(s.bag).toEqual(before.bag);  expect(s.log).toEqual(before.log)
    expect(before.fight.report.xp).toBeGreaterThan(0)
    expect(before.fight.report.coin).toBeGreaterThanOrEqual(-25)
    expect(s.party.every(p => p.share === 1)).toBe(true)
    expect(s.map + '/').toBe(s.camp.split('/')[0] + '/')
    before = null; checked++
  } })
  expect(checked).toBeGreaterThan(0)
})

test('a broken save is refused and an old one starts fresh', () => {
  let map, fight
  play('kindler', 100, { onStep(s) { if (s.phase === 'map' && s.party.length === 3) map ??= structuredClone(s); if (s.phase === 'battle' && s.party.length === 3 && !s.fight.report) fight ??= structuredClone(s) } })
  expect(reload(map)).toEqual(map); expect(reload(fight)).toEqual(fight)
  const broken = {
    'no party': s => { s.party = [] }, 'someone who is not here': s => { s.party[1].id = 'pim' }, 'too much health': s => { s.party[0].share = 3 },
    'skills nobody earned': s => { s.party[0].taken = D.TREE.filter(n => n.owner === 'kindler').map(n => n.id) }, 'inside a wall': s => { s.x = 0; s.y = 0 },
    'an unknown place': s => { s.map = 'moon' }, 'a flag from nowhere': s => { s.flags.push('rich') }, 'an unknown item': s => { s.bag.items[0].key = 'crown' },
    'negative coins': s => { s.bag.cash = -5 }, 'a step out of order': s => { s.log.paths.ember = [{ step: 'choose', choice: 'feed' }] }, 'an unknown step': s => { s.log.paths.forge[0].step = 'zzz' },
    'no quest log': s => { delete s.log }, 'a class that is not one': s => { s.cls = 'king' }, 'experience as text': s => { s.xp = '900' }, 'a camp without a bed': s => { s.camp = 'village/pim' },
  }
  for (const [name, spoil] of Object.entries(broken)) { const s = structuredClone(map); spoil(s); expect(() => reload(s), name).toThrow() }
  const inFight = {
    'a foe with too much health': s => { s.fight.b.fighters.at(-1).hp = 99999 }, 'a missing foe': s => { s.fight.b.fighters.pop() }, 'no fight at all': s => { s.fight = null },
    'a win nobody saw': s => { s.fight.report = { result: 'won', xp: 999, coin: 999, items: {}, from: 1, to: 9 } },
  }
  for (const [name, spoil] of Object.entries(inFight)) { const s = structuredClone(fight); spoil(s); expect(() => reload(s), name).toThrow() }
  for (const junk of [null, 5, [], {}, { v: 9 }]) expect(() => R.campaign.decode(junk, 2)).toThrow()
  expect(R.campaign.decode({ gold: 39 }, 1).phase).toBe('new')
})

// Seconds: 0.135 a tile and never more than 14 tiles' worth, as on the map, 6 a turn in a fight, reading at 200 words a minute plus a tap for each line, 2 for a menu tap.
// Walks are measured in a straight line, so the real ones are a little longer.
function moments(cls, seed, options = {}) {
  const out = [], had = new Set(), words = lines => (lines ?? []).reduce((n, [, text]) => n + text.split(/\s+/).length * 0.3 + 1, 0)
  let last = { map: 'village', x: 0, y: 0, level: 1, chapter: Q.ROAD[0] }, turns = 0, low = 1, foe
  const run = play(cls, seed, { ...options, onStep(s, type, args) {
    const level = R.levelOf(s), found = s.bag.items.map(i => i.key).filter(k => !had.has(k))
    found.forEach(k => had.add(k))
    const goal = s.phase === 'map' && !s.ended ? R.goal(s)?.step?.title ?? null : undefined
    const put = (kind, seconds, more = {}) => out.push({ kind, seconds, chapter: last.chapter, gain: level > last.level || found.length > 0, ...(goal !== undefined && { goal }), ...more })
    if (s.phase === 'battle') {
      const mine = s.fight.b.fighters.filter(f => f.side === s.fight.b.fighters[0].side)
      if (type === 'act') turns++; else { turns = 0; low = 1; foe = s.fight.foe }
      low = Math.min(low, mine.reduce((n, f) => n + Math.max(0, f.hp), 0) / mine.reduce((n, f) => n + f.stats.maxHp, 0))
      if (s.fight.report && type === 'act') {
        const foes = P.thingOf(foe).foes
        foes.slice(1).forEach(f => put('fight', 0, { fresh: 'foe ' + f }))
        put('fight', turns * 6, { fresh: 'foe ' + foes[0], tense: Math.min(1, Math.max(0, 1 - low)), ...(s.fight.report.result !== 'won' && { lost: foe }) })
      }
    } else if (type === 'walk') put('walk', Math.min(14, Math.abs(s.x - last.x) + Math.abs(s.y - last.y)) * 0.135)
    else if (type === 'quest') { const step = Q.QUESTS.find(q => q.id === args.quest).steps.find(x => x.id === args.step), pick = step.choices?.find(c => c.id === args.choice); put('talk', words(step.say) + words(pick?.then) + words(step.then), { fresh: 'scene ' + args.quest + ' ' + args.step }) }
    else if (type !== 'next' && type !== 'begin') put('menu', 2, s.map !== last.map ? { fresh: 'place ' + s.map } : {})
    last = { map: s.map, x: s.x, y: s.y, level, chapter: Q.ROAD[R.roadDone(s)] ?? last.chapter }
  } })
  return { run, moments: out }
}
// Known and left alone: the third line is the longest one, a party that crafts and rests has its closest fight early on,
// and a party that never crafts gains little in the third line.
const KNOWN = { everything: ['early-peak', 'long-chapter'], straight: ['early-peak', 'long-chapter', 'no-gain', 'nothing-new', 'no-rest', 'same-thing'] }
test('no class has a dead stretch, on the short route or the long one', () => {
  const { auditPacing, pacingChart } = sdk.progression
  for (const cls of CLASSES) for (const [route, options] of [['everything', {}], ['straight', { direct: true, craft: false, jobs: false, tries: 20 }]]) {
    const { run, moments: list } = moments(cls, 100, options), report = auditPacing(list)
    expect(run.done).toBe(true)
    if (process.env.PACING) appendFileSync(process.env.PACING, `${cls} ${route} ${JSON.stringify(report.longest)}\n${pacingChart(report, 40)}\n`)
    expect(report.unchecked).toEqual([])
    expect(report.issues.map(i => i.type).filter(t => !KNOWN[route].includes(t)), cls + ' ' + route).toEqual([])
  }
})

describe('the item screens', () => {
  let G
  // art.js loads its pictures as soon as it is read, and node has none.
  beforeAll(async () => {
    vi.stubGlobal('Image', class { decode() { return Promise.resolve() } })
    vi.stubGlobal('document', { createElement: () => ({ getContext: () => ({ drawImage() {} }) }) })
    G = await import(pathToFileURL(join(P0, 'goods.js')).href)
  })
  // The player beside the thing, with one of everything, late enough for all of it to work.
  function standing(id) {
    let late
    play('kindler', 3, { onStep: s => { if (!late && s.phase === 'map' && s.party.length === 3 && R.levelOf(s) >= 6) late = structuredClone(s); return s } })
    const s = structuredClone(late), [map, thing] = id.split('/')
    const spot = P.placeOf(map).things.find(t => t.id === thing)
    Object.assign(s, { map, x: spot.x, y: spot.y + 1 }); s.bag.cash = 500
    if (process.env.EMBER) writeFileSync(process.env.EMBER + '/' + thing + '.json', JSON.stringify(R.campaign.encode(s)))
    return s
  }
  const views = [['bag', 'village/hesk'], ['shop', 'village/hesk', 'hesk'], ['craft', 'village/maren'], ['craft', 'village/cauldron'], ['chest', 'village/hesk']]
  test.each(views)('%s at %s offers only what the rules allow', (name, at, shop) => {
    const s = standing(at), sheet = { name, who: 'hero', shop }, view = G.goodsView(s, sheet), before = JSON.stringify(s)
    expect(view.panes.length).toBeGreaterThan(0)
    let asked = 0, allowed = 0
    for (const from of view.panes) for (const thing of [...(from.things ?? []), ...(from.recipes ?? []), ...(Array.isArray(from.places) ? from.places : []).map(x => x.thing).filter(Boolean)]) {
      const wishes = [{ do: 'craft' }, ...(thing.uses ?? []).map(u => ({ do: u.id })), ...view.panes.flatMap(to => Array.isArray(to.places) ? to.places.map(x => ({ to: to.id, place: x.id })) : [{ to: to.id }])]
      for (const wish of from.recipes ? wishes.slice(0, 1) : wishes.slice(1)) {
        const c = G.commandFor(s, sheet, { thing: thing.id, from: from.id, ...wish }); asked++
        if (typeof c === 'string') { expect(c, JSON.stringify(wish)).not.toBe(''); continue }
        allowed++; expect(R.campaign.legal(s, { type: c[0], args: c[1] }), JSON.stringify([thing.id, wish, c])).toBe(true)
      }
      if (thing.uses) for (const u of thing.uses) expect(typeof G.commandFor(s, sheet, { thing: thing.id, from: from.id, do: u.id }), u.id).toBe('object')
      expect(thing.name && thing.icon, JSON.stringify(thing)).toBeTruthy()
    }
    expect(asked > 0 && (allowed > 0 || at === 'village/cauldron'), `${asked} asked, ${allowed} allowed`).toBe(true)
    expect(JSON.stringify(s), 'looking changes nothing').toBe(before)
  })
  test('the cauldron finds its recipes in any order, and wastes nothing on a wrong mix', () => {
    const s = standing('village/cauldron'), sheet = { name: 'craft', who: 'hero' }, id = key => s.bag.items.find(i => i.key === key && i.place === 'bag')?.id
    for (const key of ['herb', 'tallow', 'ore']) if (!id(key)) s.bag.items.push({ id: s.bag.next = (s.bag.next ?? 900) + 1, key, count: 9, rank: 0, parts: [], place: 'bag' })
    const mix = (...keys) => G.commandFor(s, sheet, { from: 'bench', do: 'mix', parts: keys.map(id) })
    expect(mix('tallow', 'herb', 'herb')).toEqual(['craft', { key: 'red' }])
    expect(mix('herb', 'ore', 'herb')).toEqual(['craft', { key: 'blue' }])
    expect(mix('ore', 'ore', 'herb')).toMatch(/does nothing/)
  })
})
