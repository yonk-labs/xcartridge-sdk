// @ts-nocheck
// Plays whole voyages of the card sample with scripted captains, so "hard but fair" is a number and not a hope.
import { writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { pathToFileURL } from 'node:url'
import { beforeAll, expect, test } from 'vitest'
import { sdkCommand } from '../cli/main.js'
import { makeRng } from '../runtime/index.js'
import { tmpTestDir } from './tmp-test-dir.js'

let R, F, D, W, voyage
beforeAll(async () => {
  const dir = join(tmpTestDir('sdk-deck-'), 'game')
  sdkCommand(['new', 'deck-check', dir, '--starter', 'deck-builder'], process.cwd())
  writeFileSync(join(dir, 'package.json'), '{"type":"module"}')
  const load = file => import(pathToFileURL(join(dir, file)).href)
  ;[R, F, D, W] = await Promise.all(['rules.js', 'fight.js', 'data.js', 'words.js'].map(load))
  voyage = R.voyage
})

const play = (s, type, args = null) => {
  if (!voyage.legal(s, { type, args })) return false
  voyage.step(s, [{ type, args }])
  return true
}
const pick = (random, list) => list[Math.floor(random() * list.length)]
const spec = (s, id) => F.spec(F.cardById(s, id))
const playable = s => s.f.piles.hand.filter(id => !F.blockedBy(s, id))
const aims = (s, id) => F.needsFoe(F.cardById(s, id)) ? F.living(s.f).map(x => x.key) : [undefined]

// ---- Fighters ----
const incoming = s => F.living(s.f).reduce((n, foe) => n + F.foeHit(s, foe) * (F.moveOf(foe).times ?? 1), 0)
// Blocks what is coming, finishes what it can, and sets up its plan while there is time.
function sensibleTurn(s) {
  for (let guard = 0; guard < 80 && s.phase === 'fight'; guard++) {
    const { f } = s, foes = F.living(f), left = foes.reduce((n, x) => n + x.hp + x.guard, 0), turnsLeft = Math.min(6, Math.max(1, left / 18))
    const danger = incoming(s), need = Math.max(0, danger - f.guard - (f.powers.watch ?? 0)), scared = need >= s.hull ? 4 : s.hull < s.max * 0.35 ? 2.7 : 2
    const hand = f.piles.hand.map(id => spec(s, id)), cannons = hand.filter(c => c.cannon).length
    let best = null
    for (const id of playable(s)) for (const to of aims(s, id)) {
      const c = F.cardById(s, id), card = F.spec(c), cost = F.costOf(s, c)
      let v = card.kind === 'hazard' ? (c.card === 'leak' ? 2.4 : 0.4) : 0
      for (const op of card.do) {
        if (op.hit) for (const foe of op.all ? foes : [F.foeByKey(f, to)]) {
          const n = F.hitOf(s, c, op, foe) * (op.times ?? 1), real = Math.max(0, Math.min(n - foe.guard, foe.hp)), kills = n - foe.guard >= foe.hp
          const head = f.foes.some(x => x.id === 'arm' && x.hp > 0) && foe.id === 'kraken'
          v += real * (head ? 0.7 : 1) + Math.min(n, foe.guard) * 0.35 + (kills ? 4 + Math.min(need, F.foeHit(s, foe) * (F.moveOf(foe).times ?? 1)) * scared : 0) - (D.FOES[foe.id].barbs ?? 0) * (op.times ?? 1)
          v += foe.hp < foe.max ? 0.5 : 0
          if (card.cannon && f.powder && hand.some(x => x.do.some(o => o.powder)) && !kills) v -= 3
        }
        if (op.guard) { const n = F.guardOf(s, op); v += Math.min(n, need) * scared + Math.max(0, n - need) * (f.powers.keep ? 0.6 : hand.some(x => x.do[0]?.per === 'guard') ? 0.7 : 0.05) }
        if (op.powder) v += op.powder * 3 * (cannons ? 0.95 : 0.6) * (s.deck.some(x => F.spec(x).cannon) ? 1 : 0)
        if (op.charge) v += Math.min(op.charge * turnsLeft * 0.8, left / foes.length) * (1 + (foes.length - 1) * 0.7)
        if (op.barbs) v += op.barbs * turnsLeft * 1.3 * foes.length
        if (op.fury) v += op.fury * turnsLeft * 2.2
        if (op.crack) v += Math.min(op.crack, turnsLeft) * 4.5 * (op.all ? foes.length * 0.7 : 1)
        if (op.soak) v += Math.min(need, F.foeHit(s, F.foeByKey(f, to) ?? foes[0]) * 0.25) * scared + 1.5
        if (op.draw) v += op.draw * 3.6
        if (op.energy) v += op.energy * 4
        if (op.next) v += op.n * 3
        if (op.heal) v += Math.min(op.heal, s.max - s.hull) * 1.1
        if (op.coins) v += 2
        if (op.redraw) v += f.piles.energy ? 5 - f.piles.hand.length * 0.9 : 0
        if (op.power) v += { gunner: 5, harp: 5, eye: 2 + f.charge * 0.7, watch: 4, keep: 3, hands: 2.5, cat: 4, bell: 5 }[op.power] * Math.min(4, turnsLeft)
      }
      const rate = v / Math.max(cost, 0.6)
      if (v > 0.8 && rate > (best?.rate ?? 0)) best = { rate, id, to }
    }
    if (!best) break
    if (!play(s, 'play', best)) throw Error('refused')
  }
  play(s, 'end')
}
// The biggest attack at the nearest foe, always. Never blocks while it can hit.
function greedyTurn(s) {
  while (s.phase === 'fight') {
    const hits = playable(s).filter(id => spec(s, id).kind === 'attack').sort((a, b) => F.hitOf(s, F.cardById(s, b), spec(s, b).do[0]) - F.hitOf(s, F.cardById(s, a), spec(s, a).do[0]))
    const id = hits[0] ?? playable(s).find(x => spec(s, x).kind !== 'hazard')
    if (!id) break
    play(s, 'play', { id, to: aims(s, id)[0] })
  }
  play(s, 'end')
}
const randomTurn = random => s => {
  while (s.phase === 'fight' && random() > 0.12) {
    const ids = playable(s)
    if (!ids.length) break
    const id = pick(random, ids)
    play(s, 'play', { id, to: pick(random, aims(s, id)) })
  }
  play(s, 'end')
}

// ---- Captains: where to sail and what to take ----
const WORTH = { barrel: 6, arrow: 4, chain: 5, broadside: 8, gunner: 7, clouds: 7, lantern: 6, bolt: 6, orb: 6, harp: 9, eye: 7, knot: 5, anchor: 6, ram: 5, shell: 7, watch: 7, plates: 8,
  gull: 4, sails: 3, hook: 6, knives: 5, wheel: 6, dice: 3, hands: 7, harpoon: 6, breaker: 5, rope: 7, net: 5, pump: 5, beam: 6, patch: 4, chart: 6, compass: 6, glass: 6, rum: 8, cache: 5, tidal: 8, cat: 9, bell: 9 }
function sensible(plan) {
  const mine = {}
  const worth = (s, c) => {
    const def = D.CARDS[c.card], have = s.deck.filter(x => x.card === c.card).length
    const lean = plan ?? Object.keys(D.PLANS).sort((a, b) => (mine[b] ?? 0) - (mine[a] ?? 0))[0]
    return (WORTH[c.card] ?? 0) + (c.up ? 1.5 : 0) + (def.plan === lean ? (plan ? 4 : 2) : def.plan ? -1.5 : 0) - have * (def.kind === 'power' ? 3 : 1.5) - Math.max(0, s.deck.length - 17) * 0.7
  }
  const upgradeFirst = s => s.deck.filter(R.canUpgrade).sort((a, b) => (worth(s, b) + (b.card === 'deckgun' ? 5 : 0)) - (worth(s, a) + (a.card === 'deckgun' ? 5 : 0)))[0]?.id
  const worst = s => (s.deck.find(c => c.card === 'mast') ?? s.deck.find(c => c.card === 'cutlass' && !c.up) ?? s.deck.find(c => c.card === 'brace') ?? s.deck[0]).id
  return {
    turn: sensibleTurn,
    move(s) {
      const health = s.hull / s.max, o = s.offer
      if (s.phase === 'map') {
        const value = { fight: health > 0.35 ? 5 : 1, hard: health > 0.7 ? 7 : -3, camp: 4, port: s.coins > 110 ? 7 : 2, event: 4.5, chest: 5, boss: 0 }
        return play(s, 'sail', { lane: R.ahead(s).sort((a, b) => value[s.map[s.row + 1][b].type] - value[s.map[s.row + 1][a].type])[0] })
      }
      if (s.phase === 'chest' || o?.relics?.length && s.phase === 'reward') return play(s, 'relic', { id: o.relics[0] })
      if (s.phase === 'reward') {
        const i = o.cards.map((c, i) => i).sort((a, b) => worth(s, o.cards[b]) - worth(s, o.cards[a]))[0]
        const take = i !== undefined && worth(s, o.cards[i]) > 4
        if (take) { const p = D.CARDS[o.cards[i].card].plan; if (p) mine[p] = (mine[p] ?? 0) + 1 }
        return play(s, 'take', { i: take ? i : null })
      }
      if (s.phase === 'camp') return health < 0.65 || !play(s, 'upgrade', { id: upgradeFirst(s) }) ? play(s, 'repair') : true
      if (s.phase === 'port') {
        if (play(s, 'remove', { id: worst(s) })) return true
        for (let i = 0; i < 2; i++) if (play(s, 'buy', { what: 'relics', i })) return true
        const i = o.cards.findIndex(c => !c.sold && c.price <= s.coins && worth(s, c) > 7)
        if (i >= 0) return play(s, 'buy', { what: 'cards', i })
        if (health < 0.6 && play(s, 'mend')) return true
        return play(s, 'leave')
      }
      if (o.result) return play(s, 'leave')
      const choices = D.EVENTS[o.event].choices
      for (const i of health < 0.45 ? choices.map((_, i) => i).reverse() : choices.map((_, i) => i)) {
        const want = o.event === 'teachers' ? Math.max(0, Object.keys(D.PLANS).indexOf(plan ?? 'powder')) : i
        if (play(s, 'choose', { i: want, id: choices[want].pick === 'remove' ? worst(s) : upgradeFirst(s) })) return true
      }
      return play(s, 'choose', { i: choices.length - 1 })
    },
  }
}
// Any legal thing at all.
const careless = (random, turn = randomTurn(random)) => ({ turn, move(s) {
  const o = s.offer, id = pick(random, s.deck).id
  const all = [...R.ahead(s).map(lane => ['sail', { lane }]), ...(o?.relics ?? []).map(id => ['relic', { id }]), ...(o?.cards ?? []).map((_, i) => ['take', { i }]), ['take', { i: null }], ['repair'], ['upgrade', { id }], ['mend'], ['leave'],
    ...[0, 1, 2, 3].map(i => ['choose', { i, id }]), ...[0, 1, 2].map(i => ['buy', { what: 'cards', i }])].filter(([type, args]) => voyage.legal(s, { type, args: args ?? null }))
  return play(s, ...pick(random, all))
} })

const longest = { turn: 0, fight: 0 }
function run(seed, level, captain, watch) {
  const s = voyage.init(1)
  play(s, 'begin', { level, seed })
  for (let guard = 0; s.phase !== 'over'; guard++) {
    if (guard > 2000) throw Error('This voyage never ends: ' + seed)
    if (s.phase === 'fight') { const { turn } = s.f, before = s.stats.cards; captain.turn(s); longest.fight = Math.max(longest.fight, turn); longest.turn = Math.max(longest.turn, s.stats.cards - before) }
    else if (!captain.move(s)) throw Error('Stuck in ' + s.phase + ' ' + JSON.stringify([s.offer, s.hull, s.deck, s.coins]))
    if (guard % 7 === 0) voyage.decode(s)
    watch?.(s)
  }
  return s
}
const wins = (n, level, captain, first = 1) => {
  const ends = {}, runs = []
  for (let seed = first; seed < first + n; seed++) {
    const s = run(seed, level, captain(seed))
    runs.push(s)
    const at = s.end.won ? 'won' : `${s.end.sea}/${s.end.row} ${s.end.by}`
    ends[at] = (ends[at] ?? 0) + 1
  }
  return { rate: runs.filter(s => s.end.won).length / n, ends, runs }
}

const share = (runs, ok) => runs.filter(ok).length / runs.length
let normal
test('a sensible captain wins about half of the voyages, a greedy one rarely, a careless one never', () => {
  normal = wins(200, 0, () => sensible())
  const greedy = wins(200, 0, () => ({ ...sensible(), turn: greedyTurn })), random = wins(200, 0, seed => careless(makeRng(seed))), idle = wins(20, 0, seed => careless(makeRng(seed), s => play(s, 'end')))
  console.log('200 voyages each. sensible', normal.rate, 'greedy', greedy.rate, 'random', random.rate, 'idle', idle.rate, 'past boss 1', share(normal.runs, s => s.end.won || s.end.sea > 0), 'greedy past boss 1', share(greedy.runs, s => s.end.sea > 0))
  console.log('lost to', normal.ends)
  expect(normal.rate).toBeGreaterThanOrEqual(0.35)
  expect(normal.rate).toBeLessThanOrEqual(0.6)
  expect(greedy.rate).toBeLessThan(0.1)
  expect(random.rate).toBeLessThan(0.02)
  expect(idle.rate).toBe(0)
}, 60000)

test('each plan can win, and each level is harder than the last', () => {
  const plans = Object.fromEntries(Object.keys(D.PLANS).map(p => [p, wins(100, 0, () => sensible(p), 500).rate])), levels = D.LEVELS.map((_, i) => wins(100, i, () => sensible(), 900).rate)
  console.log('plans', plans, 'levels', levels)
  for (const p in plans) expect(plans[p], p).toBeGreaterThan(0.2)
  expect(Math.max(...Object.values(plans)) - Math.min(...Object.values(plans))).toBeLessThan(0.3)
  expect(levels[3]).toBeGreaterThan(0)
  expect(levels[3]).toBeLessThan(levels[1])
  expect(levels[1]).toBeLessThan(levels[0] + 0.03)
}, 60000)

test('no card and no relic decides the voyage alone', () => {
  // Only voyages that reached the last sea, or late finds would look like winners by themselves.
  const far = normal.runs.concat(wins(300, 0, () => sensible(), 2000).runs).filter(s => s.end.sea === 2), base = share(far, s => s.end.won)
  const rates = list => { const table = {}; for (const s of far) for (const id of new Set(list(s))) { const x = table[id] ??= [0, 0]; x[0]++; x[1] += s.end.won } return Object.entries(table).map(([k, [n, w]]) => [k, n, +(w / n).toFixed(2)]).sort((a, b) => b[2] - a[2]) }
  const cards = rates(s => s.deck.map(c => c.card)), relics = rates(s => s.relics)
  console.log(far.length + ' voyages in the last sea, won', base.toFixed(2), '\ncards', cards.map(x => x.join(' ')).join(', '), '\nrelics', relics.map(x => x.join(' ')).join(', '))
  for (const [id, n, rate] of [...cards, ...relics]) if (n >= 30) expect(rate - base, id).toBeLessThan(0.25)
  // Everything turns up somewhere.
  expect(cards.map(x => x[0]).filter(k => !D.CARDS[k].sting).length).toBeGreaterThan(38)
  expect(relics.length).toBe(16)
}, 60000)

test('no fight is lost before it starts', () => {
  // Decks as they were when a sensible captain sailed into each fight, played again with other shuffles.
  const entries = {}, every = []
  wins(60, 0, () => { const c = sensible(); return { turn: c.turn, move(s) { const ok = c.move(s); if (s.phase === 'fight') { const copy = structuredClone(s); (entries[s.sea + ' ' + s.last] ??= []).push(copy); every.push(copy) } return ok } } }, 3000)
  const again = (state, tries) => {
    for (let k = 1; k <= tries; k++) {
      const s = structuredClone(state)
      F.startFight(s, state.f.foes.map(x => x.id), state.f.kind, makeRng(k * 77))
      while (s.phase === 'fight') sensibleTurn(s)
      if (s.phase !== 'over' || s.end.won) return true
    }
    return false
  }
  const all = D.SEAS.flatMap((sea, i) => [...sea.easy, ...sea.fights, ...sea.hard, sea.boss].map(ids => i + ' ' + ids.join()))
  for (const key of all) {
    const list = entries[key]
    if (!list) continue
    expect(list.slice(0, 5).some(s => again({ ...structuredClone(s), hull: s.max }, 6)), key).toBe(true)
  }
  // From the hull they really had, over every fight of those voyages.
  const doomed = every.filter(s => s.hull >= s.max * 0.5 && !again(s, 12))
  console.log('kinds of fight met', Object.keys(entries).length, 'of', all.length, '. Entered with half the hull or more:', every.filter(s => s.hull >= s.max * 0.5).length, ', never won by the simple bot in 12 shuffles:', doomed.length, doomed.map(s => s.last))
  expect(Object.keys(entries).length).toBeGreaterThan(all.length * 0.85)
  // The bot follows simple rules. Where it lost each time, more shuffles or a player who tries many orders each turn must find a way.
  const wild = randomTurn(makeRng(11)), search = state => {
    const s = structuredClone(state), worth = x => x.phase === 'over' && !x.end.won ? -1e9 : x.phase !== 'fight' ? 1e9 : x.hull * 1.5 - F.living(x.f).reduce((n, foe) => n + foe.hp, 0)
    while (s.phase === 'fight') {
      let best = null
      for (let k = 0; k < 60; k++) {
        const t = structuredClone(s)
        k ? wild(t) : sensibleTurn(t)
        if (!best || worth(t) > worth(best)) best = t
      }
      Object.assign(s, best)
    }
    return s.phase !== 'over' || s.end.won
  }
  expect(doomed.filter(s => !again(s, 300) && !search(s)).map(s => s.last)).toEqual([])
}, 60000)

test('no turn and no fight can go on for ever', () => {
  // A card that draws costs energy or works once a fight, and energy comes back only from cards that work once.
  for (const id of Object.keys(D.CARDS)) for (const up of [false, true]) {
    const c = F.spec({ card: id, up }), gives = k => c.do.some(op => op[k])
    if ((gives('draw') || gives('redraw')) && c.kind !== 'power') expect(c.once || c.cost >= 1, id).toBe(true)
    if (gives('energy')) expect(c.once, id).toBe(true)
  }
  // The worst decks we can think of: tiny, free, full of draw, every relic.
  const random = makeRng(5), spin = Object.keys(D.CARDS).filter(k => D.CARDS[k].rare && (F.spec({ card: k, up: true }).cost === 0 || F.spec({ card: k, up: true }).do.some(op => op.draw || op.energy || op.redraw || op.power || op.next)))
  let most = 0, longestFight = 0
  for (let n = 0; n < 400; n++) {
    const s = voyage.init(n)
    play(s, 'begin', { level: 0, seed: n })
    Object.assign(s, { sea: 2, row: 7, lane: 1, phase: 'fight', max: 400, hull: 400, relics: Object.keys(D.RELICS) })
    s.deck = Array.from({ length: 5 + n % 14 }, (_, i) => ({ id: 'c' + i, card: pick(random, spin), up: true }))
    F.startFight(s, pick(random, [['turtle'], ['arm', 'kraken', 'arm'], ['gulls', 'gulls', 'gulls'], ['old']]), 'fight', makeRng(n))
    while (s.phase === 'fight') {
      let cards = 0
      const { turn } = s.f
      for (let id; s.phase === 'fight' && (id = playable(s).sort((a, b) => F.costOf(s, F.cardById(s, a)) - F.costOf(s, F.cardById(s, b)))[0]); cards++) { play(s, 'play', { id, to: aims(s, id)[0] }); if (cards > 200) throw Error('endless turn') }
      most = Math.max(most, cards); longestFight = Math.max(longestFight, turn)
      play(s, 'end')
    }
  }
  console.log('most cards in one turn', most, ', longest fight', longestFight, 'turns. Normal voyages:', longest)
  expect(most).toBeLessThan(45)
  expect(longestFight).toBeLessThan(40)
})

test('what the screen promises is what happens', () => {
  const random = makeRng(8)
  for (let seed = 1; seed <= 40; seed++) run(seed, seed % 4, careless(random, s => {
    for (let n = 0; n < 12 && s.phase === 'fight'; n++) {
      const ids = playable(s)
      if (!ids.length || random() < 0.1) break
      const id = pick(random, ids), to = pick(random, aims(s, id)), seen = F.preview(s, id, to), { hull } = s, before = structuredClone(s.f.foes)
      play(s, 'play', { id, to })
      if (s.phase !== 'fight') return
      for (const x of before) if (x.hp > 0) expect(x.hp - F.foeByKey(s.f, x.key).hp).toBe(seen.foes[x.key].lost)
      expect(hull - s.hull).toBe(seen.hull)
    }
    const cast = F.forecast(s), { hull } = s
    for (const foe of F.living(s.f)) if (cast.foes[foe.key]?.hits && !foe.crack) expect(W.intent(s, foe).long).toContain('hits for ' + F.foeHit(s, foe))
    play(s, 'end')
    if (cast.bottle) expect(s.broken).toBe(true)
    else if (s.phase === 'fight') expect(hull - s.hull).toBe(cast.lost)
    expect(cast.sinks).toBe(s.phase === 'over' && !s.end.won)
  }))
  // The text of every card is made from its effects and has no holes.
  for (const card of Object.keys(D.CARDS)) for (const up of [false, true]) expect(W.cardText({ card, up })).not.toMatch(/undefined|NaN|\u2014/)
})

test('a reload changes no reward, and neither does the way a fight was played', () => {
  const start = () => { const s = voyage.init(1); play(s, 'begin', { level: 0, seed: 77 }); play(s, 'sail', { lane: R.ahead(s)[0] }); return s }
  const a = start(), b = start()
  while (a.phase === 'fight') sensibleTurn(a)
  while (b.phase === 'fight') greedyTurn(b)
  expect([a.phase, b.phase]).toEqual(['reward', 'reward'])
  expect(b.offer).toEqual(a.offer)
  const whole = run(21, 1, sensible())
  let s = voyage.init(1)
  play(s, 'begin', { level: 1, seed: 21 })
  const captain = sensible()
  while (s.phase !== 'over') { s.phase === 'fight' ? captain.turn(s) : captain.move(s); s = voyage.decode(JSON.parse(JSON.stringify(s))) }
  expect(s).toEqual(whole)
})

test('every sea can be sailed, and every event leaves a poor and battered ship a way out', () => {
  for (let seed = 1; seed <= 150; seed++) {
    const s = voyage.init(1)
    play(s, 'begin', { level: 0, seed })
    const reach = new Set(s.map[0].flatMap((x, lane) => x ? [lane] : []))
    let lanes = reach
    for (let row = 0; row < R.ROWS; row++) {
      const here = s.map[row].flatMap((x, lane) => x ? [lane] : [])
      expect([...lanes].sort()).toEqual(here)
      lanes = new Set(here.flatMap(lane => s.map[row][lane].to))
    }
    expect(new Set(s.map.flat().filter(Boolean).map(x => x.type)).size).toBe(7)
  }
  for (const event of Object.keys(D.EVENTS)) {
    const s = voyage.init(1)
    play(s, 'begin', { level: 0, seed: 3 })
    Object.assign(s, { row: 1, lane: s.map[1].findIndex(Boolean), phase: 'event', coins: 0, hull: 1, offer: { event, result: null } })
    s.deck = s.deck.slice(0, 5).map(c => ({ ...c, up: true }))
    voyage.decode(s)
    expect(D.EVENTS[event].choices.some((_, i) => voyage.legal(s, { type: 'choose', args: { i } })), event).toBe(true)
    // Each choice, with everything it needs, leads on.
    D.EVENTS[event].choices.forEach((c, i) => {
      const t = voyage.init(1)
      play(t, 'begin', { level: 0, seed: 3 })
      Object.assign(t, { row: 1, lane: t.map[1].findIndex(Boolean), phase: 'event', coins: 200, offer: { event, result: null } })
      expect(play(t, 'choose', { i, id: 'c1' }), event + i).toBe(true)
      voyage.decode(t)
      expect(play(t, t.phase === 'reward' ? 'take' : 'leave', t.phase === 'reward' ? { i: 0 } : null)).toBe(true)
      expect(t.phase).toBe('map')
    })
  }
})

test('every relic does what it says', () => {
  const fight = (relics, more = {}, ids = ['turtle']) => {
    const s = voyage.init(1)
    play(s, 'begin', { level: 0, seed: 5 })
    Object.assign(s, { row: 0, lane: s.map[0].findIndex(Boolean), phase: 'fight', relics, ...more })
    F.startFight(s, ids, more.kind ?? 'fight', makeRng(4))
    return s
  }
  const give = (s, card) => { const id = 'c' + s.nextId++; s.deck.push({ id, card, up: false }); s.f.piles.hand.push(id); return id }
  const cast = (s, card) => play(s, 'play', { id: give(s, card), to: F.living(s.f)[0].key })
  let s = fight(['anchor']); s.f.guard = 50; play(s, 'end'); expect(s.f.guard).toBe(8)
  s = fight(['boot']); play(s, 'end'); expect(s.f.piles.energy).toBe(4)
  s = fight(['bottle'], { hull: 1 }, ['shark']); play(s, 'end'); expect([s.phase, s.broken, s.hull]).toEqual(['fight', true, 18])
  expect(fight(['coral']).f.barbs).toBe(2); expect(fight(['glass']).f.charge).toBe(4); expect(fight(['lamp']).f.powder).toBe(2)
  s = fight(['lamp']); s.f.powder = 6; cast(s, 'deckgun'); expect(s.f.powder).toBe(3)
  s = fight(['drum']); s.f.attacks = 4; let hp = s.f.foes[0].hp; cast(s, 'cutlass'); expect(hp - s.f.foes[0].hp).toBe(12)
  s = fight(['feather']); s.f.piles.energy = 9; s.f.played = 2; let hand = s.f.piles.hand.length; cast(s, 'brace'); expect(s.f.piles.hand.length).toBe(hand + 1)
  expect(fight(['figurehead'], { kind: 'hard' }).f.foes[0].crack).toBe(3)
  s = fight(['flag']); cast(s, 'deckgun'); expect(s.f.piles.energy).toBe(2); s.f.piles.energy = 3; cast(s, 'deckgun'); expect(s.f.piles.energy).toBe(1)
  s = fight(['nail'], { hull: 10 }); hp = s.f.foes[0].hp; cast(s, 'cutlass'); expect(hp - s.f.foes[0].hp).toBe(9)
  s = fight(['tooth'], {}, ['gulls', 'gulls']); s.f.foes[0].hp = 1; hand = s.f.piles.hand.length; cast(s, 'cutlass'); expect([s.f.piles.energy, s.f.piles.hand.length]).toEqual([3, hand + 1])
  s = fight(['pearl', 'coins', 'sextant'], { hull: 20 }, ['gulls']); s.f.foes[0].hp = 1; cast(s, 'cutlass'); expect(s.hull).toBe(25); expect(s.offer.cards.length).toBe(4); expect(s.offer.cards[0].up).toBe(true); expect(s.offer.coins).toBeGreaterThanOrEqual(22)
  s = voyage.init(1); play(s, 'begin', { level: 0, seed: 5 }); play(s, 'sail', { lane: R.ahead(s)[0] }); s.f.foes.forEach(x => { x.hp = 1; x.guard = 0 }); while (s.phase === 'fight') sensibleTurn(s); play(s, 'take', { i: null })
  s.relics = ['map']; expect(R.ahead(s).length).toBe(s.map[1].filter(Boolean).length)
})

test('the kraken: half damage while an arm is up, arms grow back, and all sink together', () => {
  const s = voyage.init(1)
  play(s, 'begin', { level: 0, seed: 5 })
  Object.assign(s, { sea: 2, row: 7, lane: 1, phase: 'fight', max: 900, hull: 900 })
  F.startFight(s, ['arm', 'kraken', 'arm'], 'boss', makeRng(1))
  const cut = { card: 'cutlass', up: false }, [left, head, right] = s.f.foes
  expect(F.hitOf(s, cut, { hit: 6 }, head)).toBe(3)
  left.hp = right.hp = 0; left.back = right.back = 4
  expect(F.hitOf(s, cut, { hit: 6 }, head)).toBe(6)
  for (let i = 0; i < 4; i++) play(s, 'end')
  expect(F.foeByKey(s.f, left.key).hp).toBe(left.max)
  F.foeByKey(s.f, head.key).hp = 1
  F.foeByKey(s.f, head.key).guard = 0
  s.f.charge = 9
  play(s, 'end')
  expect([s.phase, s.end.won]).toEqual(['over', true])
  voyage.decode(s)
})

test('a save comes back whole, a broken one is refused, and the old sample starts fresh', () => {
  const s = voyage.init(1)
  play(s, 'begin', { level: 0, seed: 5 })
  play(s, 'sail', { lane: R.ahead(s)[0] })
  expect(voyage.decode(JSON.parse(JSON.stringify(s)))).toEqual(s)
  const broken = [x => { x.phase = 'nowhere' }, x => { x.hull = 0 }, x => { x.hull = 999 }, x => { x.coins = NaN }, x => { x.level = 9 }, x => { x.seed = -1 }, x => { x.deck = 'none' }, x => { x.deck[0].card = '__proto__' }, x => { x.deck[1].id = x.deck[0].id },
    x => { x.relics = ['moon'] }, x => { x.relics = ['map', 'map'] }, x => { x.map.pop() }, x => { x.map[0][0] = { type: 'moon', to: [] } }, x => { x.f = null }, x => { x.f.piles.hand.pop() }, x => { x.f.piles.hand.push('zz') }, x => { x.f.foes[0].id = 'dragon' }, x => { x.f.foes.forEach(foe => { foe.hp = 0 }) },
    x => { x.f.foes = [] }, x => { x.f.powers = { moon: 1 } }, x => { x.f.rng = 'x' }, x => { x.f.powder = -1 }, x => { x.v = 1 }, x => { x.phase = 'reward' }, x => { x.phase = 'port' }, x => { x.phase = 'over' }]
  broken.forEach((spoil, i) => { const copy = structuredClone(s); spoil(copy); expect(() => voyage.decode(copy), 'broken save ' + i).toThrow() })
  for (const nothing of [null, undefined, 7, 'x', [], {}]) expect(() => voyage.decode(nothing)).toThrow()
  const old = { pack: ['Gust', 'Brace'], seed: 103, hp: 36, turn: 0, room: 0, enemy: 14 }
  expect(voyage.decode(old, 1)).toEqual(voyage.init(1))
  expect(() => voyage.decode(old, 2)).toThrow()
})
