// @ts-nocheck
// Plays whole years on Cobble Row with scripted traders, so "fair" is a number and not a hope.
import { readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { pathToFileURL } from 'node:url'
import { beforeAll, expect, test } from 'vitest'
import { sdkCommand } from '../cli/main.js'
import { makeRng } from '../runtime/index.js'
import { tmpTestDir } from './tmp-test-dir.js'

let R, D, T, V, A, S, sdk, market, manifest
beforeAll(async () => {
  const dir = join(tmpTestDir('sdk-market-'), 'game')
  sdkCommand(['new', 'market-check', dir, '--starter', 'management'], process.cwd())
  writeFileSync(join(dir, 'package.json'), '{"type":"module"}')
  ;[R, D, T, V, A, S, sdk] = await Promise.all(['rules.js', 'data.js', 'town.js', 'rivals.js', 'advice.js', 'screens.js', 'sdk.js'].map(file => import(pathToFileURL(join(dir, file)).href)))
  market = R.market
  manifest = JSON.parse(readFileSync(join(dir, 'game.manifest.json'), 'utf8'))
})

const act = (s, type, args = {}) => {
  if (!market.legal(s, { type, args })) return false
  market.step(s, [{ type, args }])
  return true
}
const begin = (seed = 1, level = 'normal') => { const s = market.init(seed); act(s, 'begin', { level }); return s }
const choices = s => D.EVENTS.find(e => e.id === s.event.id).choices.length
// A pilot decides once a week, before the week runs. Without a view on visitors it takes the free answer, which is last.
function year(level, seed, pilot) {
  const s = begin(seed, level), memo = {}
  while (!s.result) {
    if (s.event) { if (!act(s, 'answer', { pick: pilot.event?.(s) ?? choices(s) - 1 })) act(s, 'answer', { pick: choices(s) - 1 }); continue }
    if (s.day % 7 === 0) pilot.week?.(s, memo)
    if (!s.event) market.step(s, [])
  }
  return s
}

// ---- Pilots ----
const spare = s => 40 + T.yours(s).length * 25
const settled = { week(s) { for (const [pitch, trade] of [[0, 'bread'], [1, 'cheese'], [2, 'tea'], [3, 'flower']]) act(s, 'open', { pitch, trade }) } }
// Any legal thing, every week.
const careless = random => ({
  event: s => Math.floor(random() * choices(s)),
  week(s) { const list = A.options(s).filter(c => market.legal(s, c)); if (list.length) market.step(s, [list[Math.floor(random() * list.length)]]) },
})
// A list worked through in order, waiting for the coins. It never looks at the street again.
const fixed = list => ({ week(s, memo) {
  for (memo.i ??= 0; memo.i < list.length; memo.i++) {
    const [type, args] = list[memo.i], why = R.whyNot(s, { type, args })
    if (why.startsWith('Needs') || !why && s.cash - R.costOf(s, { type, args }) < spare(s)) return
    if (!why) market.step(s, [{ type, args }])
  }
} })
// The best list a hill climb of a few thousand years found on these rules (tuned on other seeds than the test uses).
const FOUND = 'price 2 -1, price 3 -1, price 8 1, open 0 cheese, price 7 1, open 2 fish, build north, open 6 bread, price 9 1, upgrade 8, open 1 tea, open 3 book, open 7 toy, build south, open 8 flower, open 9 tin, open 4 toy, build gate, upgrade 2, build well 1, build stones, deed 0, build linden 0, upgrade 0, upgrade 3, upgrade 9, upgrade 1, build puppets 2, upgrade 6, price 1 1, deed 1, price 0 1, deed 2, build lamps, upgrade 4, deed 8, deed 3, upgrade 2, deed 7, deed 6, deed 4, price 6 1, house 0, house 1, house 2, deed 9, upgrade 7, house 5, house 3, price 4 1, house 4'
const found = () => FOUND.split(', ').map(line => { const [type, a, b] = line.split(' ')
  return [type, type === 'open' ? { pitch: +a, trade: b } : type === 'price' ? { pitch: +a, price: +b } : type === 'build' ? { what: a, ...(b && { spot: +b }) } : type === 'house' ? { house: +a } : { pitch: +a }] })

// What an answer is worth to somebody who counts, coins against mood and crowds.
function value(s, pick) {
  const income = Math.max(100, A.weekNet(s) + 300), rents = T.yours(s).reduce((n, x) => n + R.rentOf(s, x.pitch), 0) / 4
  const of = a => (a.cash ?? 0) + (a.mood ?? 0) * income * 0.03 + (a.crowd ? (a.crowd[0] - 1) * a.crowd[1] * income : 0) + (a.rent ? (1 - a.rent[0]) * a.rent[1] * rents : 0) +
    (a.trade ? (a.trade[0] - 1) * a.trade[1] * income * 0.25 : 0) + (a.weeks ?? 0) * 12 - (a.rival?.[1] ?? 0) * 0.5 + (a.delay ? 60 : 0) + (a.lose ? 80 : 0)
  const a = R.eventChoice(s, pick)
  return a.odds ? a.odds[0] * of(a.odds[1]) + (1 - a.odds[0]) * of(a.odds[2]) : of(a)
}
const best = (list, score) => list.reduce((a, b) => a === undefined || score(b) > score(a) ? b : a, undefined)
// A sensible player: answers each rival plan, keeps a few coins back, compares what choices bring and buys with the rest.
const reacting = (only) => ({
  event: s => best(Array.from({ length: choices(s) }, (_, i) => i).filter(pick => market.legal(s, { type: 'answer', args: { pick } })), pick => value(s, pick)),
  week(s) {
    const week = T.weekOf(s), left = D.YEAR - week
    const go = (type, args) => { if (act(s, type, args)) (s.did ??= []).push(args.trade ?? args.what ?? type) }
    for (const [who, { plan }] of Object.entries(s.rivals)) if (plan) {
      const cost = V.settleCost(s, who)
      if (plan.kind === 'undercut' && plan.due <= week + 1) go('price', { pitch: plan.pitch, price: -1 })
      if (plan.kind === 'poach' && s.mood < 70 && s.cash > cost + spare(s)) go('settle', { who })
      if (plan.kind === 'outbid' && plan.due <= week + 1) { go('deed', { pitch: plan.pitch }); if (!s.deeds.includes(plan.pitch)) go('settle', { who }) }
      if (plan.kind === 'take' && s.cash > cost + 400) go('settle', { who })
    }
    if (left < 2) return
    if (week % 3 === 0) for (const { pitch, price: was } of T.yours(s)) {
      const weeks = Math.min(4, left), now = A.standing(s, weeks), scored = [-1, 0, 1].map(price => [price, price === was ? 0 : A.gain(s, { type: 'price', args: { pitch, price } }, weeks, now)])
      const [price, coins] = best(scored, x => x[1])
      if (coins > 30) go('price', { pitch, price })
    }
    for (let i = 0; i < 2; i++) {
      const crowd = p => T.stepsTo(s, p.id).reduce((n, steps, gate) => n + (gate && !s.built.gate ? 0 : T.passing(s, steps)), 0)
      const pitches = T.PITCHES.filter(p => T.reachable(s, p.id) && !T.shopAt(s, p.id)).sort((a, b) => crowd(b) - crowd(a)).slice(0, 2)
      const list = [...pitches.flatMap(p => Object.keys(D.TRADES).filter(t => !only || t === only).map(trade => ({ type: 'open', args: { pitch: p.id, trade } }))), ...T.yours(s).map(x => ({ type: 'upgrade', args: { pitch: x.pitch } })),
        ...Object.keys(D.PROJECTS).flatMap(what => D.PROJECTS[what].spot ? T.SPOTS.map((_, spot) => ({ type: 'build', args: { what, spot } })) : [{ type: 'build', args: { what } }])]
      const short = Math.min(8, left), long = Math.min(14, left), now = { [short]: A.standing(s, short), [long]: A.standing(s, long) }
      let pick
      for (const c of list) {
        if (R.whyNot(s, c)) continue
        const price = R.costOf(s, c), cost = price - R.keeps(s, c), weeks = c.type === 'build' ? long : short
        if (s.cash - price < spare(s)) continue
        const coins = T.LANES[c.args.what] ? A.laneGain(s, c.args.what, weeks) : A.gain(s, c, weeks, now[weeks]), rate = (coins - cost) / (price + 60) / weeks
        if (coins > cost * 1.1 + 15 && (!pick || rate > pick.rate)) pick = { ...c, rate }
      }
      if (!pick) break
      go(pick.type, pick.args)
    }
    if (s.cash > 500 && A.gain(s, { type: 'crier', args: {} }, 1) > R.crierCost(s) * 1.1) go('crier', {})
    for (let house = 0; house < D.HOUSES.length; house++) if (s.cash > D.HOUSES[house].cost + 600) go('house', { house })
    for (const { pitch } of T.yours(s).sort((a, b) => T.PITCHES[b.pitch].rent - T.PITCHES[a.pitch].rent)) if (s.cash > R.deedPrice(s, pitch) + 600) go('deed', { pitch })
  },
})
const rate = (level, make, seeds = 100) => {
  const years = Array.from({ length: seeds }, (_, i) => year(level, i + 1, make(i + 1)))
  return { won: years.filter(s => s.result.rank === 1), share: Math.round(years.filter(s => s.result.rank === 1).length / seeds * 100), broke: years.filter(s => s.result.broke).length }
}

// ---- Balance ----
test('lazy, one-track and careless years lose, over 100 seeds', () => {
  const lines = {}
  for (const [name, make, seeds = 100] of [['do nothing', () => ({})], ['four stalls, then wait', () => settled], ['careless', seed => careless(makeRng(seed * 7919))], ['found list', () => fixed(found())]]) lines[name] = rate('normal', make, seeds)
  console.log('normal: ' + Object.entries(lines).map(([name, r]) => `${name} wins ${r.share}%, broke ${r.broke}`).join('; '))
  expect(lines['do nothing'].share).toBe(0)
  expect(lines['four stalls, then wait'].share).toBe(0)
  expect(lines.careless.share).toBeLessThan(5)
  expect(lines['found list'].share).toBeLessThan(75)
}, 60000)

test('one trade only never wins', () => {
  const shares = Object.keys(D.TRADES).map(only => [only, rate('normal', () => reacting(only), 13).share])
  console.log('normal, one trade only: ' + shares.map(x => x.join(' ')).join(', '))
  for (const [only, share] of shares) expect(share, only).toBe(0)
}, 60000)

test.each([['easy', 78, 94], ['normal', 50, 70], ['hard', 15, 35]])('a sensible player who reacts: %s', (level, low, high) => {
  const { share, won, broke } = rate(level, () => reacting())
  const used = {}
  for (const s of won) for (const what of new Set(s.did)) used[what] = (used[what] ?? 0) + 1
  console.log(`${level}: reacting wins ${share}%, broke ${broke}; in the wins: ${Object.entries(used).map(x => x.join(' ')).join(', ')}`)
  expect(share).toBeGreaterThanOrEqual(low)
  expect(share).toBeLessThanOrEqual(high)
  // Every trade and every improvement has a place in a winning year.
  for (const what of [...Object.keys(D.TRADES), ...Object.keys(D.PROJECTS)]) expect(used[what], what).toBeGreaterThan(0)
}, 60000)

// ---- What the player is told ----
const start = (state, seed = 1) => sdk.runtime.createRuntime(manifest, market, seed, state && { gameId: manifest.id, saveVersion: 2, seed, tick: 0, pending: [], backlog: 0, revision: 1, state })
const play = (game, days) => { game.resume(); game.schedule(days); while (game.backlog) game.drain(100); return game.view() }

test('a forecast is what then happens, and days wait for decisions', () => {
  const game = start(); game.resume()
  expect(game.decide('begin', { level: 'normal' })).toBe(true)
  const c = { type: 'open', args: { pitch: 0, trade: 'bread' } }, promised = game.forecast(7, c), alone = game.forecast(7)
  expect(game.view().day).toBe(0)
  expect(game.decide(c.type, c.args)).toBe(true)
  expect(game.view().day).toBe(0)
  const then = play(game, 7)
  expect(then.day).toBe(7)
  expect(then.cash).toBe(promised.cash)
  expect(then.cash).not.toBe(alone.cash)
})

test('a forecast hides later weather, fashion, plans and visitors', () => {
  const s = begin(3), known = market.conceal(structuredClone(s))
  expect(known.weather.slice(0, 2)).toEqual(s.weather.slice(0, 2))
  expect(new Set(known.weather.slice(2))).toEqual(new Set(['cloud']))
  expect(known.fashion.map(Boolean)).toEqual([true, true, false, false])
  for (let i = 0; i < 140; i++) market.step(known, [])
  expect(known.event).toBe(null)
  expect(Object.values(known.rivals).every(r => !r.plan)).toBe(true)
})

test('rent split by accrue adds up to the month, and the books add up to the cash', () => {
  const s = begin(4); act(s, 'open', { pitch: 0, trade: 'bread' })
  let before = s.cash, rent = 0
  for (let week = 0; week < 4; week++) {
    while (s.day < week * 7 + 7) { if (s.event) act(s, 'answer', { pick: choices(s) - 1 }); before = s.day % 7 ? before : s.cash - s.other; market.step(s, []) }
    const r = s.report
    expect(s.cash).toBe(before + r.took - r.rent - r.wages + r.let + r.other)
    rent += r.rent
  }
  expect(rent).toBe(R.rentOf(s, 0))
})

test('each rival plan is announced two weeks ahead, and each written answer works', () => {
  const seen = {}
  for (let seed = 1; seed < 30; seed++) {
    const s = begin(seed), told = {}
    while (!s.result) {
      if (s.event) { act(s, 'answer', { pick: choices(s) - 1 }); continue }
      if (s.day % 7 === 0) {
        s.cash = 50000
        for (const pitch of [0, 1, 2]) act(s, 'open', { pitch, trade: ['bread', 'tea', 'tin'][pitch] })
        for (const x of T.yours(s)) act(s, 'upgrade', { pitch: x.pitch })
        for (const [who, { plan }] of Object.entries(s.rivals)) if (plan) {
          const key = who + plan.due; told[key] ??= T.weekOf(s); seen[plan.kind] = s
          if (told[key] === T.weekOf(s)) expect(plan.due - told[key]).toBe(2)
          expect(V.planText(s, who)).toBeTruthy(); expect(V.answerText(plan)).toBeTruthy()
          if (plan.due !== T.weekOf(s) + 1) continue
          // Play the week twice from here: once after the answer, once without it.
          const run = answer => { const c = structuredClone(s); answer?.(c); while (c.day % 7 || c.day === s.day) market.step(c, []); return c }
          if (plan.kind === 'outbid') {
            expect(T.shopAt(run(), plan.pitch).owner).toBe(who)
            expect(T.shopAt(run(c => act(c, 'deed', { pitch: plan.pitch })), plan.pitch).owner).toBe('you')
          }
          if (plan.kind === 'poach' && s.mood < 60) {
            const level = T.shopAt(s, plan.pitch).level
            expect(T.shopAt(run(), plan.pitch).level).toBe(level - 1)
            expect(T.shopAt(run(c => act(c, 'settle', { who })), plan.pitch).level).toBe(level)
          }
          if (plan.kind === 'undercut') {
            const coins = price => T.trade(run(c => act(c, 'price', { pitch: plan.pitch, price }))).find(r => r.pitch === plan.pitch).why.find(([w]) => w.includes('undercut'))
            expect(coins(1)[1]).toBeLessThan(coins(-1)[1])
          }
          if (plan.kind === 'house') expect(run(c => act(c, 'house', { house: plan.house })).houses[plan.house]).toBe('you')
        }
      }
      if (!s.event) market.step(s, [])
    }
  }
  expect(Object.keys(seen).sort()).toEqual(['grow', 'house', 'outbid', 'poach', 'take', 'undercut'])
}, 120000)

test('visitors: at least 12, all come, the last answer is free, and the words match what happens', () => {
  expect(D.EVENTS.length).toBeGreaterThanOrEqual(12)
  expect(new Set(D.EVENTS.map(e => e.who)).size).toBe(6)
  const met = new Set()
  for (let seed = 1; seed < 60 && met.size < D.EVENTS.length; seed++) year('easy', seed, { ...reacting('bread'), week(s) { s.cash = Math.max(s.cash, 3000); settled.week(s); act(s, 'build', { what: 'gate' }) }, event(s) {
    met.add(s.event.id)
    for (let pick = 0; pick < choices(s); pick++) {
      const told = R.eventChoice(s, pick), c = structuredClone(s)
      expect(S.words(s, told)).not.toMatch(/undefined|NaN/)
      if (pick === choices(s) - 1) expect(R.costOf(s, { type: 'answer', args: { pick } })).toBe(0)
      act(c, 'answer', { pick })
      expect(c.event).toBe(null)
      if (!told.odds) { expect(c.cash - s.cash).toBe(told.cash ?? 0); expect(c.mood - s.mood).toBeCloseTo(Math.max(0, Math.min(100, s.mood + (told.mood ?? 0))) - s.mood) }
    }
    return choices(s) - 1
  } })
  expect([...met].sort()).toEqual(D.EVENTS.map(e => e.id).sort())
}, 120000)

test('the weekly suggestion is allowed, affordable and pays when it is taken', () => {
  let measured = 0
  for (let seed = 1; seed <= 6; seed++) {
    const s = begin(seed)
    while (T.weekOf(s) < 40 && !s.result) {
      if (s.event) { act(s, 'answer', { pick: choices(s) - 1 }); continue }
      if (s.day % 7 === 0) {
        const idea = A.suggest(s)
        if (idea) {
          expect(R.whyNot(s, idea)).toBe('')
          // The same weeks with and without it. A lane only pays with a stall on it, so that one is not measured.
          if (!T.LANES[idea.args.what] && T.weekOf(s) % 2 === 0) {
            const run = c => { const x = market.conceal(structuredClone(s)); if (c) market.step(x, [c]); while (x.day < s.day + idea.weeks * 7) market.step(x, []); return R.worth(x) }
            measured++
            expect(run(idea) - run()).toBe(idea.coins)
            expect(idea.coins).toBeGreaterThan(0)
          }
          market.step(s, [idea])
        }
      }
      if (!s.event) market.step(s, [])
    }
  }
  expect(measured).toBeGreaterThan(20)
}, 120000)

test('neighbours, weather, weekends and walking distance change trade as the cards say', () => {
  const s = begin(5); s.cash = 9000
  for (const [pitch, trade] of [[0, 'cheese'], [1, 'book'], [2, 'fish']]) act(s, 'open', { pitch, trade })
  const row = (state, pitch, day = 0) => T.trade(state, day).find(r => r.pitch === pitch)
  const alone = row(s, 0).customers, near = structuredClone(s)
  act(near, 'close', { pitch: 1 }); act(near, 'open', { pitch: 1, trade: 'bread' })
  expect(D.NEIGHBOURS).toBeTruthy()
  expect(row(near, 0).why.length).toBeGreaterThan(0)
  expect(row(near, 0).customers).toBeGreaterThanOrEqual(alone)
  // Farther from the gate, fewer pass.
  expect(T.passing(s, 1)).toBeGreaterThan(T.passing(s, 5))
  expect(T.reachable(s, 6)).toBe(false)
  act(s, 'build', { what: 'north' })
  expect(T.reachable(s, 6)).toBe(true)
  // Lamps, the well and the rest each move the crowd or the mood.
  for (const what of Object.keys(D.PROJECTS)) {
    const c = begin(5); c.cash = 9000
    const was = [JSON.stringify(T.crowd(c, 5)), T.moodGoal(c).to, T.PITCHES.filter(p => T.reachable(c, p.id)).length]
    expect(act(c, 'build', { what, spot: 1 }), what).toBe(true)
    expect([JSON.stringify(T.crowd(c, 5)), T.moodGoal(c).to, T.PITCHES.filter(p => T.reachable(c, p.id)).length], what).not.toEqual(was)
  }
})

// ---- Saves ----
test('a saved year goes on exactly as the unbroken one', () => {
  const pilot = () => reacting(), a = begin(9), b = begin(9)
  const go = (s, until) => { const p = pilot(); while (s.day < until && !s.result) { if (s.event) act(s, 'answer', { pick: p.event(s) }); else { if (s.day % 7 === 0) p.week(s, {}); if (!s.event) market.step(s, []) } } return s }
  go(a, 210)
  const back = market.decode(JSON.parse(JSON.stringify(market.encode(go(b, 101)))), 2)
  expect(go(back, 210)).toEqual(a)
})

test('version 1 starts fresh, and a broken save is refused', () => {
  expect(market.decode({ day: 9, cash: 5, grid: {} }, 1).phase).toBe('new')
  const good = begin(2)
  expect(market.decode(good, 2)).toEqual(good)
  for (const bad of [null, {}, { ...good, level: 'godly' }, { ...good, cash: 'lots' }, { ...good, shops: { 1: { trade: 'gold' } } }, { ...good, rivals: {} }]) expect(() => market.decode(bad, 2)).toThrow()
})

test('after the year the street goes on, and debts end it in two weeks', () => {
  const s = year('easy', 3, reacting())
  expect(s.day).toBe(D.LAST_DAY)
  expect(act(s, 'open', { pitch: 0, trade: 'bread' })).toBe(false)
  expect(act(s, 'stay')).toBe(true)
  while (s.day < D.LAST_DAY + 70 && !s.result) { if (s.event) act(s, 'answer', { pick: choices(s) - 1 }); else market.step(s, []) }
  expect(s.day).toBe(D.LAST_DAY + 70)
  const poor = begin(1); act(poor, 'open', { pitch: 0, trade: 'bread' }); poor.cash = -900
  const until = day => { while (poor.day < day) market.step(poor, []) }
  until(7); expect(poor.owing).toBe(true); expect(poor.result).toBe(null)
  poor.event = null; until(14); expect(poor.result.broke).toBe(true)
})

test('asking for advice never changes the market it looks at', () => {
  const s = begin(5), pilot = careless(makeRng(5))
  let asked = 0
  while (!s.result) {
    const before = JSON.stringify(s)
    if (!s.event) { A.suggest(s); asked++; expect(JSON.stringify(s)).toBe(before) }
    if (s.event) act(s, 'answer', { pick: choices(s) - 1 })
    else { if (s.day % 14 === 0) pilot.week(s); if (!s.event) for (let i = 0; i < 7 && !s.event && !s.result; i++) market.step(s, []) }
  }
  expect(asked).toBeGreaterThan(5)
})
