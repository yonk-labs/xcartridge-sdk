// The voyage: the map of each sea, rewards, ports, camps, events and the end. fight.js holds the fighting.
// Every player choice is one command, so the same seed and commands always give the same voyage.
import { runtime } from './sdk.js'
import { CARDS, EVENTS, FOES, LEVELS, PRICES, RELICS, RULES, SEAS, STARTER, STOPS } from './data.js'
import { blockedBy, endTurn, foeByKey, has, needsFoe, playCard, spec, startFight } from './fight.js'

export const ROWS = 8, LANES = 4
// Each place has its own stream of random numbers. Reloading, or doing things in another order, changes no reward.
const stream = (s, what) => runtime.streamRng(s.seed, what, s.sea, s.row, s.lane ?? 0)
const pick = (rng, list) => list[Math.floor(rng() * list.length)]
const shuffled = (rng, list) => list.map(x => [rng(), x]).sort((a, b) => a[0] - b[0]).map(x => x[1])
const weighted = (rng, table) => {
  let at = rng() * Object.values(table).reduce((a, b) => a + b, 0)
  return Object.keys(table).find(k => (at -= table[k]) < 0)
}

// ---- The map: lines from the first row to the boss, never crossing. ----
const KINDS = [{ fight: 1 }, { fight: 6, event: 4 }, { fight: 4, event: 3, port: 3 }, { hard: 5, event: 2, fight: 3 }, { chest: 1 }, { fight: 4, hard: 2, event: 2, port: 2 }, { camp: 1 }]
function drawMap(s) {
  const rng = runtime.streamRng(s.seed, 'map', s.sea)
  for (;;) {
    const map = Array.from({ length: ROWS }, () => Array(LANES).fill(null)), starts = shuffled(rng, [0, 1, 2, 3])
    for (let line = 0; line < 4; line++) {
      let lane = starts[line % 3]
      for (let row = 0; row < ROWS - 1; row++) {
        const stop = map[row][lane] ??= { type: weighted(rng, KINDS[row]), to: [] }
        const crosses = to => to !== lane && map[row][to]?.to.includes(lane)
        const ways = [lane - 1, lane, lane + 1].filter(x => x >= 0 && x < LANES && !crosses(x))
        const to = row === ROWS - 2 ? 1 : pick(rng, ways)
        if (!stop.to.includes(to)) stop.to.push(to)
        lane = to
      }
    }
    map[ROWS - 1][1] = { type: 'boss', to: [] }
    const types = new Set(map.flat().map(x => x?.type))
    // Every sea offers at least one of each kind of stop.
    if (Object.keys(STOPS).every(k => types.has(k))) return map
  }
}
// The lanes of the next row you may sail to.
export function ahead(s) {
  if (s.phase !== 'map') return []
  const next = s.map[s.row + 1], here = s.row < 0 ? null : s.map[s.row][s.lane]
  return next.flatMap((stop, lane) => stop && (!here || has(s, 'map') || here.to.includes(lane)) ? [lane] : [])
}

// ---- Cards and relics ----
const addCard = (s, card, up = false) => s.deck.push({ id: 'c' + s.nextId++, card, up })
export const canUpgrade = c => !c.up && !!CARDS[c.card].up
const PLAYER = Object.keys(CARDS).filter(k => CARDS[k].rare)
function rollCards(s, rng, odds, n, plan) {
  const cards = []
  while (cards.length < n) {
    const rare = Number(weighted(rng, odds)), pool = PLAYER.filter(k => (plan ? CARDS[k].plan === plan : CARDS[k].rare === rare) && !cards.some(c => c.card === k))
    if (pool.length) cards.push({ card: pick(rng, pool), up: rng() < s.sea * 0.15 })
  }
  return cards
}
const rollRelics = (s, rng, n) => shuffled(rng, Object.keys(RELICS).filter(r => !s.relics.includes(r))).slice(0, n)
const heal = (s, n) => { const from = s.hull; s.hull = Math.min(s.max, s.hull + n); return s.hull - from }
export const campRepair = s => Math.min(s.max - s.hull, Math.round(s.max * (LEVELS[s.level].camp ?? 0.3)))

// ---- Arriving somewhere ----
function arrive(s) {
  const { type } = s.map[s.row][s.lane], sea = SEAS[s.sea]
  if (['fight', 'hard', 'boss'].includes(type)) {
    const rng = stream(s, 'foes')
    let ids = sea.boss
    if (type === 'hard') ids = pick(rng, sea.hard.filter(x => x.join() !== s.last))
    if (type === 'fight') ids = s.teach && !s.sea && !s.row ? sea.easy[0] : pick(rng, (s.row < 3 ? sea.easy : sea.fights).filter(x => x.join() !== s.last))
    s.last = ids.join()
    s.phase = 'fight'
    return startFight(s, ids, type, stream(s, 'fight'))
  }
  const rng = stream(s, 'stop')
  s.phase = type
  if (type === 'chest') {
    const relics = rollRelics(s, rng, 2)
    if (relics.length) s.offer = { relics }
    else { s.coins += 40; return moveOn(s) }
  }
  if (type === 'event') {
    if (s.seen.length === Object.keys(EVENTS).length) s.seen = []
    const id = pick(rng, Object.keys(EVENTS).filter(k => !s.seen.includes(k)))
    s.seen.push(id)
    s.offer = { event: id, result: null }
  }
  if (type === 'port') {
    const price = n => Math.round(n * (0.9 + rng() * 0.2) * (has(s, 'coins') ? 0.75 : 1))
    s.offer = {
      cards: rollCards(s, rng, { 1: 5, 2: 4, 3: 1 }, 6).map(c => ({ ...c, price: price(PRICES.card[CARDS[c.card].rare] * (c.up ? 1.25 : 1)), sold: false })),
      relics: rollRelics(s, rng, 2).map(id => ({ id, price: price(PRICES.relic), sold: false })), removed: false,
    }
  }
}
function moveOn(s) {
  s.offer = s.f = null
  s.phase = 'map'
  if (s.row < ROWS - 1) return
  if (s.sea === SEAS.length - 1) return finish(s, true)
  // The harbour after a boss puts the ship back in order.
  heal(s, s.max)
  s.sea++
  s.row = -1
  s.lane = null
  s.map = drawMap(s)
}
function finish(s, won) {
  s.phase = 'over'
  s.end = { won, by: won ? null : s.f.by, sea: s.sea, row: s.row }
}
function afterFight(s) {
  const { f } = s
  if (f.result === 'lost') return finish(s, false)
  if (!f.result) return
  const rng = stream(s, 'loot'), { kind } = f, wide = has(s, 'sextant')
  s.stats.fights++
  if (has(s, 'pearl')) heal(s, 5)
  const coins = { fight: 14, hard: 28, boss: 60 }[kind] + Math.floor(rng() * 9) + (has(s, 'coins') ? 8 : 0)
  s.coins += coins
  const last = kind === 'boss' && s.sea === SEAS.length - 1
  s.offer = { kind, coins, cards: last ? [] : rollCards(s, rng, kind === 'boss' ? { 3: 1 } : kind === 'hard' ? { 1: 3, 2: 5, 3: 2 } : { 1: 62, 2: 33, 3: 5 }, wide ? 4 : 3), relics: [], won: null }
  if (wide && s.offer.cards.length) s.offer.cards[0].up = true
  if (kind === 'hard') { const [id] = rollRelics(s, rng, 1); if (id) { s.relics.push(id); s.offer.won = id } }
  if (kind === 'boss' && !last) s.offer.relics = rollRelics(s, rng, 3)
  s.f = null
  s.phase = 'reward'
  if (last) moveOn(s)
}

// ---- Events ----
// Why a choice is closed, in words. Empty when it is open.
export function choiceBlocked(s, choice) {
  if ((choice.cost?.coins ?? 0) > s.coins) return `Needs ${choice.cost.coins} coins. You have ${s.coins}.`
  if ((choice.cost?.hull ?? 0) >= s.hull) return 'Your hull would not survive it.'
  if (choice.pick === 'upgrade' && !s.deck.some(canUpgrade)) return 'Every card is upgraded already.'
  if (choice.pick === 'remove' && s.deck.length <= 5) return 'Your deck cannot have fewer than 5 cards.'
  return ''
}
function choose(s, { i, id }) {
  const choice = EVENTS[s.offer.event].choices[i], rng = stream(s, 'luck'), result = []
  const take = (what, sign) => {
    if (what.coins) { s.coins += sign * what.coins; result.push(`${sign > 0 ? 'You get' : 'You pay'} ${what.coins} coins.`) }
    if (what.hull) { if (sign > 0) result.push(`You repair ${heal(s, what.hull)} hull.`); else { s.hull = Math.max(1, s.hull - what.hull); result.push(`You lose ${what.hull} hull.`) } }
    if (what.max) { s.max += what.max; s.hull += what.max; result.push(`Your hull can now hold ${s.max}.`) }
    if (what.card) { addCard(s, what.card); result.push(`${CARDS[what.card].name} joins your deck.`) }
    if (what.relic) { const [relic] = rollRelics(s, rng, 1); if (relic) { s.relics.push(relic); s.offer.won = relic; result.push(`You find ${RELICS[relic].name}. ${RELICS[relic].text}`) } }
  }
  if (choice.cost) take(choice.cost, -1)
  if (choice.pick) {
    const c = s.deck.find(x => x.id === id)
    if (choice.pick === 'upgrade') { c.up = true; result.push(`${CARDS[c.card].name} is upgraded.`) }
    else { s.deck = s.deck.filter(x => x !== c); result.push(`${CARDS[c.card].name} leaves your deck.`) }
  }
  const good = !choice.luck || rng() * 100 < choice.luck
  if (choice.luck) result.push(good ? 'Luck is with you.' : 'No luck today.')
  if (good) take(choice.gain ?? {}, 1)
  else if (choice.worse) take(choice.worse, -1)
  if (choice.offer) {
    s.offer = { kind: 'lesson', coins: 0, cards: rollCards(s, stream(s, 'loot'), { 1: 1 }, 3, choice.offer), relics: [], won: null }
    s.phase = 'reward'
  } else s.offer.result = result.join(' ') || 'You sail on.'
}

export const removePrice = s => Math.round((PRICES.remove + PRICES.removeStep * s.removed) * (has(s, 'coins') ? 0.75 : 1))
export const repairPrice = s => Math.round(PRICES.repair * (has(s, 'coins') ? 0.75 : 1))
const inDeck = (s, id) => s.deck.find(c => c.id === id)
const removable = (s, id) => !!inDeck(s, id) && s.deck.length > 5

// ---- Commands ----
const act = {
  begin: {
    ok: (s, a) => s.phase === 'new' && !!LEVELS[a?.level] && Number.isSafeInteger(a.seed) && a.seed >= 0 && a.seed < 2 ** 32,
    run(s, { level, seed, teach }) {
      Object.assign(s, { level, seed, teach: !!teach, phase: 'map' })
      for (const card of STARTER) addCard(s, card)
      if (LEVELS[level].mast) addCard(s, 'mast')
      s.map = drawMap(s)
    },
  },
  sail: { ok: (s, a) => ahead(s).includes(a?.lane), run(s, { lane }) { s.row++; s.lane = lane; arrive(s) } },
  play: {
    ok(s, a) {
      if (s.phase !== 'fight' || !s.f.piles.hand.includes(a?.id) || blockedBy(s, a.id)) return false
      return !needsFoe(inDeck(s, a.id) ?? s.f.extra.find(c => c.id === a.id)) || foeByKey(s.f, a.to)?.hp > 0
    },
    run(s, { id, to }) { playCard(s, id, to); afterFight(s) },
  },
  end: { ok: s => s.phase === 'fight', run(s) { endTurn(s); afterFight(s) } },
  // Reward and treasure. A boss has relics to pick from first, then a card.
  relic: {
    ok: (s, a) => ['reward', 'chest'].includes(s.phase) && s.offer.relics.includes(a?.id),
    run(s, { id }) { s.relics.push(id); s.offer.relics = []; if (s.phase === 'chest') moveOn(s); else s.offer.won = id },
  },
  take: {
    ok: (s, a) => s.phase === 'reward' && !s.offer.relics.length && (a?.i === null || !!s.offer.cards[a?.i]),
    run(s, { i }) { if (i !== null) addCard(s, s.offer.cards[i].card, s.offer.cards[i].up); moveOn(s) },
  },
  repair: { ok: s => s.phase === 'camp', run(s) { heal(s, campRepair(s)); moveOn(s) } },
  upgrade: { ok: (s, a) => s.phase === 'camp' && !!inDeck(s, a?.id) && canUpgrade(inDeck(s, a.id)), run(s, { id }) { inDeck(s, id).up = true; moveOn(s) } },
  buy: {
    ok(s, a) { const item = s.phase === 'port' && ['cards', 'relics'].includes(a?.what) && s.offer[a.what][a.i]; return !!item && !item.sold && item.price <= s.coins },
    run(s, { what, i }) {
      const item = s.offer[what][i]
      s.coins -= item.price
      item.sold = true
      if (what === 'cards') addCard(s, item.card, item.up); else s.relics.push(item.id)
    },
  },
  mend: { ok: s => s.phase === 'port' && s.coins >= repairPrice(s) && s.hull < s.max, run(s) { s.coins -= repairPrice(s); heal(s, PRICES.repairHull) } },
  remove: {
    ok: (s, a) => s.phase === 'port' && !s.offer.removed && s.coins >= removePrice(s) && removable(s, a?.id),
    run(s, { id }) { s.coins -= removePrice(s); s.removed++; s.offer.removed = true; s.deck = s.deck.filter(c => c.id !== id) },
  },
  choose: {
    ok(s, a) {
      const choice = s.phase === 'event' && !s.offer.result && EVENTS[s.offer.event].choices[a?.i]
      if (!choice || choiceBlocked(s, choice)) return false
      return !choice.pick || (choice.pick === 'upgrade' ? !!inDeck(s, a.id) && canUpgrade(inDeck(s, a.id)) : removable(s, a.id))
    },
    run: choose,
  },
  leave: { ok: s => s.phase === 'port' || (s.phase === 'event' && !!s.offer.result), run: moveOn },
}

// ---- Saves ----
const int = (n, lo, hi) => Number.isSafeInteger(n) && n >= lo && n <= hi
function check(s) {
  const need = (ok, what) => { if (!ok) throw Error('Unreadable Storm Deck save: ' + what) }
  const list = (v, ok) => Array.isArray(v) && v.every(ok), known = (table, id) => typeof id === 'string' && Object.hasOwn(table, id)
  const card = c => c && known(CARDS, c.card) && typeof c.up === 'boolean' && (!c.up || !!CARDS[c.card].up)
  const unique = v => new Set(v).size === v.length
  need(s && s.v === 2 && ['new', 'map', 'fight', 'reward', 'chest', 'camp', 'port', 'event', 'over'].includes(s.phase), 'phase')
  need(int(s.seed, 0, 2 ** 32 - 1) && int(s.level, 0, LEVELS.length - 1) && int(s.sea, 0, SEAS.length - 1) && int(s.row, -1, ROWS - 1) && (s.lane === null || int(s.lane, 0, LANES - 1)), 'place')
  need(int(s.max, 1, 999) && int(s.hull, s.phase === 'over' ? 0 : 1, s.max) && int(s.coins, 0, 1e6) && int(s.nextId, 0, 1e6) && int(s.removed, 0, 999) && typeof s.broken === 'boolean', 'numbers')
  need(list(s.deck, c => card(c) && typeof c.id === 'string') && unique(s.deck.map(c => c.id)), 'deck')
  need(list(s.relics, r => known(RELICS, r)) && unique(s.relics) && list(s.seen, k => known(EVENTS, k)) && list(s.events, e => typeof e?.type === 'string'), 'relics')
  need(s.stats && ['turns', 'cards', 'sunk', 'best', 'fights'].every(k => int(s.stats[k], 0, 1e7)), 'stats')
  if (s.phase === 'new') return
  need(s.deck.length > 0 && Array.isArray(s.map) && s.map.length === ROWS && s.map.every(row => Array.isArray(row) && row.length === LANES && row.every(x => x === null || (known(STOPS, x?.type) && list(x.to, n => int(n, 0, LANES - 1))))), 'map')
  need(s.row < 0 || !!s.map[s.row][s.lane], 'stop')
  need(s.phase !== 'map' || s.row < ROWS - 1, 'end of the sea')
  const o = s.offer
  if (s.phase === 'reward') need(o && list(o.cards, card) && list(o.relics, r => known(RELICS, r)) && int(o.coins, 0, 999) && (o.won === null || known(RELICS, o.won)), 'reward')
  if (s.phase === 'chest') need(o && list(o.relics, r => known(RELICS, r)) && o.relics.length > 0, 'chest')
  if (s.phase === 'event') need(o && known(EVENTS, o.event) && (o.result === null || typeof o.result === 'string'), 'event')
  if (s.phase === 'port') need(o && list(o.cards, c => card(c) && int(c.price, 0, 999)) && list(o.relics, r => known(RELICS, r?.id) && int(r.price, 0, 999)), 'port')
  if (s.phase === 'over') need(s.end && typeof s.end.won === 'boolean' && int(s.end.sea, 0, 2), 'end')
  if (s.phase !== 'fight') return
  const { f } = s, all = ['draw', 'hand', 'discard', 'exhaust'], count = n => int(n, 0, 1e5)
  need(f && f.result === null && ['fight', 'hard', 'boss'].includes(f.kind) && int(f.rng, 0, 2 ** 32 - 1) && int(f.turn, 1, 999), 'fight')
  need(['played', 'attacks', 'guard', 'powder', 'charge', 'barbs', 'fury', 'crack', 'soak', 'nextKey', 'lost'].every(k => count(f[k])) && count(f.next?.draw) && count(f.next?.energy) && f.did, 'fight numbers')
  need(f.powers && Object.entries(f.powers).every(([k, n]) => ['gunner', 'harp', 'eye', 'watch', 'keep', 'hands', 'cat', 'bell'].includes(k) && count(n)), 'powers')
  need(list(f.extra, c => card(c) && typeof c.id === 'string') && f.piles && all.every(k => Array.isArray(f.piles[k])) && count(f.piles.energy), 'piles')
  // Every card is in exactly one pile.
  const ids = [...s.deck, ...f.extra].map(c => c.id).sort()
  need(all.flatMap(k => f.piles[k]).sort().join() === ids.join(), 'cards')
  need(list(f.foes, x => x && known(FOES, x.id) && int(x.max, 1, 9999) && int(x.hp, 0, x.max) && ['guard', 'fury', 'crack', 'soak', 'at', 'back'].every(k => count(x[k])) && x.grow > 0 && x.grow < 9 &&
    typeof x.key === 'string' && typeof x.faded === 'boolean' && typeof x.raging === 'boolean' && (!x.raging || !!FOES[x.id].rage)) && f.foes.some(x => x.hp > 0) && unique(f.foes.map(x => x.key)), 'foes')
}

export const voyage = {
  init: seed => ({ v: 2, seed: seed >>> 0, phase: 'new', level: 0, teach: false, sea: 0, row: -1, lane: null, map: null, hull: RULES.hull, max: RULES.hull, coins: RULES.coins, deck: [], nextId: 1,
    relics: [], broken: false, removed: 0, seen: [], last: '', f: null, offer: null, end: null, stats: { turns: 0, cards: 0, sunk: 0, best: 0, fights: 0 }, events: [] }),
  legal: (s, { type, args }) => Object.hasOwn(act, type) && !!act[type].ok(s, args),
  step(s, commands) {
    for (const { type, args } of commands) { s.events = []; act[type].run(s, args) }
    return s
  },
  project: s => s,
  encode: s => s,
  // Never trust a save. A bad one throws here and is not offered to the player.
  // Version 1 was a three-fight demo with nothing to carry over, so it starts fresh.
  decode(raw, version = 2) {
    if (version < 2) return voyage.init(1)
    check(raw)
    return structuredClone(raw)
  },
}
export { spec }
