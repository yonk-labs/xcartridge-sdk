// One fight: cards, damage, lightning and the foes' turn. Pure rules: no clock, no screen, no Math.random.
// The SDK's deck module moves cards between piles. This file decides what they do.
import { deck, runtime } from './sdk.js'
import { CARDS, FOES, GROWTH, LEVELS, RULES } from './data.js'

export const spec = c => c.up ? { ...CARDS[c.card], ...CARDS[c.card].up } : CARDS[c.card]
export const cardById = (s, id) => s.deck.find(c => c.id === id) ?? s.f?.extra.find(c => c.id === id)
export const living = f => f.foes.filter(x => x.hp > 0)
export const foeByKey = (f, key) => f.foes.find(x => x.key === key)
export const has = (s, relic) => s.relics.includes(relic)
const moveKey = foe => { const { cycle, rage } = FOES[foe.id], list = foe.raging ? rage : cycle; return list[foe.at % list.length] }
export const moveOf = foe => FOES[foe.id].moves[moveKey(foe)]
const say = (s, type, more) => s.events.push({ type, ...more })

// Random numbers for this fight only. The state is saved, so a reload changes no draw.
function random(s, use) {
  const rng = runtime.makeRng(s.f.rng), result = use(rng)
  s.f.rng = rng.state()
  return result
}
const drawCards = (s, n) => { if (n > 0) s.f.piles = random(s, rng => deck.draw(s.f.piles, n, rng, { handLimit: RULES.limit })) }

// ---- Numbers. The screen and the rules both ask these, so a card always shows what it will really do. ----
export const furyOf = s => s.f.fury + (has(s, 'nail') && s.hull * 2 <= s.max ? 3 : 0)
export function costOf(s, c) {
  const { cost } = spec(c)
  return cost >= 2 && has(s, 'flag') && !s.f.flagged ? cost - 1 : cost
}
const loud = s => has(s, 'drum') && s.f.attacks % 5 === 4
const halved = (f, foe) => foe.faded || (FOES[foe.id].held && f.foes.some(x => x.id === 'arm' && x.hp > 0))
// One hit of a card. With no foe given it leaves out what belongs to the foe.
export function hitOf(s, c, op, foe) {
  const { f } = s, card = spec(c)
  const times = op.per === 'guard' ? f.guard : op.per === 'charge' ? f.charge : 1
  let n = op.hit * times + furyOf(s) + (card.cannon ? f.powder * RULES.powder : 0)
  if (loud(s)) n *= 2
  if (f.soak) n = Math.floor(n * RULES.soaked)
  if (foe?.crack) n = Math.floor(n * RULES.cracked)
  if (foe && halved(f, foe)) n = Math.floor(n / 2)
  return n
}
export function guardOf(s, op) {
  const grip = s.f.piles.hand.filter(id => cardById(s, id).card === 'grip').length * CARDS.grip.squeeze
  // The card being played counts too, so the number on it is the one you get.
  return Math.max(0, op.guard * (op.per === 'played' ? s.f.played + 1 : 1) - grip)
}
export function foeHit(s, foe, move = moveOf(foe)) {
  if (!move.hit) return 0
  let n = Math.round(move.hit * foe.grow) + foe.fury
  if (foe.soak) n = Math.floor(n * RULES.soaked)
  if (s.f.crack) n = Math.floor(n * RULES.cracked)
  return n
}

// ---- Starting ----
const newFoe = (s, id, key) => {
  const def = FOES[id], level = LEVELS[s.level], steps = def.boss || def.hard || id === 'arm' ? 0 : Math.max(0, s.sea - def.sea)
  const hp = Math.round(def.hp * GROWTH.hp ** steps * level.hp)
  return { key, id, hp, max: hp, guard: 0, fury: 0, crack: 0, soak: 0, at: 0, raging: false, faded: false, back: 0, grow: GROWTH.hit ** steps * level.hit }
}
export function startFight(s, ids, kind, rng) {
  s.f = { kind, rng: 0, turn: 0, piles: null, extra: [], nextKey: 0, foes: [], result: null, played: 0, attacks: 0, struck: false, flagged: false,
    guard: 0, powder: 0, charge: 0, barbs: 0, fury: 0, crack: 0, soak: 0, next: { draw: 0, energy: 0 }, powers: {}, did: {}, lost: 0 }
  const { f } = s
  for (const id of ids) f.foes.push(newFoe(s, id, 'f' + f.nextKey++))
  // Two of the same kind should not move in step.
  f.foes.forEach((foe, i) => { if (!FOES[foe.id].boss) foe.at = f.foes.slice(0, i).filter(x => x.id === foe.id).length })
  if (has(s, 'figurehead') && kind !== 'fight') for (const foe of f.foes) foe.crack = 3
  if (has(s, 'coral')) f.barbs = 2
  if (has(s, 'glass')) f.charge = 4
  if (has(s, 'lamp')) f.powder = 2
  f.piles = deck.startCombat(s.deck.map(c => c.id), 0, rng)
  f.rng = rng.state()
  newTurn(s)
}
function newTurn(s) {
  const { f } = s, p = f.powers
  f.turn++
  f.guard = p.keep ? f.guard : has(s, 'anchor') ? Math.min(8, f.guard) : 0
  f.piles = { ...f.piles, energy: RULES.energy + (p.bell ?? 0) + f.next.energy }
  f.powder += p.gunner ?? 0
  f.charge += p.harp ?? 0
  const extra = f.next.draw + (p.cat ?? 0)
  f.next = { draw: 0, energy: 0 }
  f.played = 0
  f.struck = f.flagged = false
  drawCards(s, RULES.hand + extra)
  say(s, 'turn', { turn: f.turn })
}

// ---- Damage ----
function hurtFoe(s, foe, n, { through = false, by = 'card' } = {}) {
  if (foe.hp <= 0 || s.f.result) return
  const { f } = s, blocked = through ? 0 : Math.min(foe.guard, n), damage = Math.min(foe.hp, n - blocked)
  foe.guard -= blocked
  foe.hp -= damage
  s.stats.best = Math.max(s.stats.best, damage)
  say(s, 'hit', { foe: foe.key, damage, blocked, by })
  if (foe.hp > 0) return
  s.stats.sunk++
  if (foe.id === 'arm') foe.back = 4
  say(s, 'sink', { foe: foe.key })
  // The arms are part of the kraken, and what the siren called leaves with her.
  if (FOES[foe.id].boss) for (const x of living(f)) { x.hp = 0; x.back = 0; say(s, 'sink', { foe: x.key }) }
  if (!living(f).length) f.result = 'won'
  else if (has(s, 'tooth')) { f.piles = deck.gainEnergy(f.piles, 1); drawCards(s, 1) }
}
// Hull only. Guard has already been taken off.
function loseHull(s, n, by) {
  if (n <= 0) return
  s.hull = Math.max(0, s.hull - n)
  s.f.lost += n
  if (s.hull) return
  const bottle = s.relics.indexOf('bottle')
  if (bottle >= 0 && !s.broken) { s.broken = true; s.hull = Math.min(18, s.max); say(s, 'bottle'); return }
  s.f.result = 'lost'
  s.f.by = by
}

// ---- Playing a card ----
export const needsFoe = c => spec(c).do.some(op => (op.hit || op.crack || op.soak) && !op.all)
// Why a card cannot be played now, in words. Empty when it can.
export function blockedBy(s, id) {
  const c = cardById(s, id), cost = costOf(s, c)
  if (cost === null) return 'This card cannot be played.'
  return cost > s.f.piles.energy ? `Needs ${cost} energy. You have ${s.f.piles.energy}.` : ''
}
export function playCard(s, id, to) {
  const { f } = s, c = cardById(s, id), card = spec(c), cost = costOf(s, c), foe = foeByKey(f, to)
  say(s, 'play', { id, card: c.card })
  // Numbers are read before the card leaves the hand, which is what the player saw.
  const guards = card.do.map(op => op.guard ? guardOf(s, op) : 0)
  if (card.cost >= 2) f.flagged = true
  f.piles = deck.play(f.piles, id, cost, { to: card.once || card.kind === 'power' ? 'exhaust' : 'discard' })
  card.do.forEach((op, i) => {
    if (f.result) return
    if (op.hit) for (let k = 0; k < (op.times ?? 1) && !f.result; k++) for (const x of op.all ? living(f) : [foe]) strike(s, c, op, x)
    if (guards[i]) { f.guard += guards[i]; say(s, 'guard', { n: guards[i] }) }
    if (op.crack || op.soak) for (const x of op.all ? living(f) : [foe]) if (x.hp > 0) { x.crack += op.crack ?? 0; x.soak += op.soak ?? 0; say(s, 'curse', { foe: x.key }) }
    for (const k of ['powder', 'charge', 'barbs', 'fury']) if (op[k]) { f[k] += op[k]; say(s, 'gain', { what: k, n: op[k] }) }
    if (op.power) f.powers[op.power] = (f.powers[op.power] ?? 0) + op.n
    if (op.next) f.next[op.next] += op.n
    if (op.energy) f.piles = deck.gainEnergy(f.piles, op.energy)
    if (op.draw) drawCards(s, op.draw)
    if (op.heal) s.hull = Math.min(s.max, s.hull + op.heal)
    if (op.coins) s.coins += op.coins
    if (op.redraw) { const n = f.piles.hand.length + op.redraw; f.piles = deck.discardHand(f.piles); drawCards(s, n) }
    if (op.clear) {
      const bad = f.piles.hand.filter(x => CARDS[cardById(s, x).card].kind === 'hazard')
      f.piles = { ...f.piles, hand: f.piles.hand.filter(x => !bad.includes(x)), exhaust: [...f.piles.exhaust, ...bad] }
    }
  })
  if (card.cannon) f.powder = has(s, 'lamp') ? Math.floor(f.powder / 2) : 0
  if (card.kind === 'attack') { f.attacks++; f.struck = true }
  f.did[card.kind] = true
  f.played++
  s.stats.cards++
  if (f.result) return
  if (f.played === 3 && has(s, 'feather')) drawCards(s, 1)
  if (f.powers.hands && f.played % 3 === 0) for (const x of living(f)) hurtFoe(s, x, f.powers.hands, { by: 'hands' })
}
function strike(s, c, op, foe) {
  if (foe.hp <= 0 || s.f.result) return
  const { barbs } = FOES[foe.id]
  hurtFoe(s, foe, hitOf(s, c, op, foe))
  if (barbs && !s.f.result) hurtShip(s, barbs, foe.key, 'sting')
}

// ---- The foes' turn ----
function hurtShip(s, n, foe, type = 'strike') {
  const blocked = Math.min(s.f.guard, n), damage = n - blocked
  s.f.guard -= blocked
  say(s, type, { foe, damage, blocked })
  loseHull(s, damage, foeByKey(s.f, foe)?.id)
  return damage
}
function act(s, foe) {
  const { f } = s, def = FOES[foe.id], move = moveOf(foe)
  if (!def.keeps) foe.guard = 0
  say(s, 'move', { foe: foe.key, name: move.name })
  let hurt = 0
  // The size of the hit is fixed when it starts, so what was shown is what lands.
  const n = foeHit(s, foe, move)
  for (let k = 0; move.hit && k < (move.times ?? 1) && foe.hp > 0 && !f.result; k++) {
    hurt += hurtShip(s, n, foe.key)
    if (f.barbs && !f.result) hurtFoe(s, foe, f.barbs, { by: 'barbs' })
  }
  if (f.result || foe.hp <= 0) return
  if (hurt && def.blood) foe.fury += def.blood
  if (hurt && move.steal) { const n = Math.min(s.coins, move.steal); s.coins -= n; if (n) say(s, 'steal', { n }) }
  if (move.guard) foe.guard += move.guard
  if (move.fury) foe.fury += move.fury
  if (move.heal) foe.hp = Math.min(foe.max, foe.hp + move.heal)
  if (move.soak) f.soak += move.soak
  if (move.crack) f.crack += move.crack
  for (let k = 0; k < (move.count ?? 0); k++) {
    if (move.call) { if (living(f).length < 4) f.foes.push(newFoe(s, move.call, 'f' + f.nextKey++)) }
    else {
      const id = 'x' + f.nextKey++
      f.extra.push({ id, card: move.hazard, up: false })
      f.piles = { ...f.piles, discard: [...f.piles.discard, id] }
    }
  }
}
export function endTurn(s) {
  const { f } = s
  s.stats.turns++
  f.did.end = true
  for (const id of f.piles.hand) if (!f.result) loseHull(s, CARDS[cardById(s, id).card].sting ?? 0, 'leak')
  if (f.result) return
  if (f.powers.watch) { f.guard += f.powers.watch; say(s, 'guard', { n: f.powers.watch }) }
  if (f.charge) {
    say(s, 'lightning', { n: f.charge })
    for (const foe of living(f)) if (!f.result) hurtFoe(s, foe, FOES[foe.id].held && halved(f, foe) ? Math.floor(f.charge / 2) : f.charge, { through: true, by: 'lightning' })
    if (!f.powers.eye) f.charge--
    if (f.result) return
  }
  if (f.soak) f.soak--
  f.piles = deck.discardHand(f.piles)
  if (!f.struck && has(s, 'boot')) f.next.energy++
  const cracked = f.crack > 0, acting = living(f)
  for (const foe of acting) {
    if (foe.hp > 0) act(s, foe)
    if (f.result) return
  }
  // A long fight gets worse for everybody, so no deck can wait for ever.
  if (f.turn >= RULES.squall) { const n = (f.turn - RULES.squall + 1) * 3; say(s, 'squall', { n }); loseHull(s, n, 'squall'); if (f.result) return }
  if (cracked) f.crack--
  for (const foe of f.foes) {
    if (foe.back && !--foe.back) { foe.hp = foe.max; foe.guard = foe.fury = foe.crack = foe.soak = 0; say(s, 'regrow', { foe: foe.key }); continue }
    if (foe.hp <= 0 || !acting.includes(foe)) continue
    foe.crack = Math.max(0, foe.crack - 1)
    foe.soak = Math.max(0, foe.soak - 1)
    if (FOES[foe.id].fades) foe.faded = !foe.faded
    if (FOES[foe.id].rage && !foe.raging && foe.hp * 2 <= foe.max) { foe.raging = true; foe.at = 0; say(s, 'rage', { foe: foe.key }) }
    else foe.at = (foe.at + 1) % 60
  }
  newTurn(s)
}

// ---- Looking ahead. Both run the real rules on a copy, so they cannot disagree with them. ----
// What ending the turn now would cost, per foe and in all.
export function forecast(s) {
  const copy = structuredClone(s)
  copy.events = []
  endTurn(copy)
  const foes = {}
  let guard = 0, hull = 0
  for (const e of copy.events) if (e.type === 'strike') {
    const x = foes[e.foe] ??= { hits: 0, damage: 0 }
    x.hits++; x.damage += e.damage; hull += e.damage; guard += e.blocked
  }
  return { foes, hull, guard, lost: copy.f.lost - s.f.lost, sinks: copy.f.result === 'lost', wins: copy.f.result === 'won', bottle: !!copy.broken && !s.broken, falls: s.f.foes.filter(x => x.hp > 0 && foeByKey(copy.f, x.key).hp <= 0).map(x => x.key) }
}
// What playing a card would do to every foe and to you.
export function preview(s, id, to) {
  const copy = structuredClone(s)
  copy.events = []
  playCard(copy, id, to)
  const foes = {}
  for (const x of s.f.foes) {
    const after = foeByKey(copy.f, x.key)
    if (x.hp > 0) foes[x.key] = { hp: after.hp, lost: x.hp - after.hp, guard: x.guard - after.guard, sinks: after.hp <= 0 }
  }
  return { foes, hull: s.hull - copy.hull, guard: copy.f.guard - s.f.guard }
}
