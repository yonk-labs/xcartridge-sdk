import { beforeAll, describe, expect, it } from 'vitest'
import { readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { pathToFileURL } from 'node:url'
import { sdkCommand } from '../cli/main.js'
import { createRuntime } from '../runtime/index.js'
import { tmpTestDir } from './tmp-test-dir.js'

// The game is plain JavaScript, so the test plays the packaged sample through its own rules.
let R: any, M: any, D: any, P: any, manifest: any
const FAIR = ['gulls', 'waves', 'lights', 'pines']

beforeAll(async () => {
  const dir = join(tmpTestDir('sdk-league-'), 'game')
  sdkCommand(['new', 'league-check', dir, '--starter', 'sports-sim'], process.cwd())
  writeFileSync(join(dir, 'package.json'), '{"type":"module"}')
  const load = (file: string) => import(/* @vite-ignore */ pathToFileURL(join(dir, file)).href)
  ;[R, M, D, P] = await Promise.all(['rules.js', 'match.js', 'data.js', 'players.js'].map(load))
  manifest = JSON.parse(readFileSync(join(dir, 'game.manifest.json'), 'utf8'))
})

const go = (s: any, type: string, args: any = null) => {
  if (R.why(s, { type, args })) return false
  R.league.step(s, [{ type, args }])
  return true
}
const begin = (seed: number, club: string) => { const s = R.league.init(seed); go(s, 'club', club); return s }

// ---- Scripted managers ----
type Bot = { day(s: any): void, summer(s: any): void }
const bestPlan = (own: any, other: any) => {
  let best: any
  for (const attack in D.ATTACKS) for (const defense in D.DEFENSES) {
    const v = M.outlook(own, other, attack, other.defense).points - M.outlook(other, own, other.attack, defense).points - (D.ATTACKS[attack].tire + D.DEFENSES[defense].tire - 2) * 0.1
    if (!best || v > best.v) best = { v, attack, defense }
  }
  return best
}
const assistant = (s: any) => { go(s, 'assist') }
/** Skips every game and lets the assistant do everything. */
const auto: Bot = { day(s) { go(s, 'sim', 1) }, summer: assistant }
/** Same plan every game with the best five. */
const fixed = (attack: string, defense: string): Bot => ({
  day(s) { go(s, 'auto'); go(s, 'plan', { attack, defense, rotation: 'even' }); go(s, 'tip') ? go(s, 'finish') : go(s, 'sim', 1) }, summer: assistant,
})
/** Reads the screen: rests tired men, answers the rival's habits, coaches the breaks, scouts, keeps good contracts. */
const sensible: Bot = {
  day(s) {
    if (!R.myGame(s)) return void go(s, 'sim', 1)
    for (const p of R.team(s).players) if (p.health.condition < 50 && s.phase === 'season') go(s, 'rest', p.id)
    go(s, 'auto')
    const legs = s.lineup.starters.reduce((n: number, id: string) => n + R.find(s, id).health.condition, 0) / 5, { own, other } = R.preview(s), plan = bestPlan(own, other)
    go(s, 'plan', { attack: plan.attack, defense: plan.defense, rotation: legs < 70 ? 'deep' : legs > 88 ? 'short' : 'even' })
    go(s, 'tip')
    while (s.live) {
      const m = s.live, us = m.sides.findIndex((x: any) => x.club === s.club)
      if (m.halt === 'break') { const { attack, defense } = bestPlan(m.sides[us], m.sides[1 - us]); go(s, 'coach', { attack, defense }); go(s, 'go') }
      else if (m.halt === 'last') go(s, 'shot', M.bestShot(m))
      else { if (m.momentum * (us ? 1 : -1) > 6) go(s, 'timeout'); go(s, 'play') }
    }
  },
  summer(s) {
    if (s.phase === 'contracts') for (const p of R.expiring(s).sort((a: any, b: any) => b.rating - a.rating)) {
      if (p.rating >= 55 || p.potential >= 66) for (const years of p.age < 28 ? [3, 2, 1] : [1]) if (R.extension(s, p, years) <= P.pay(p.rating) * 1.25 + 2 && go(s, 'extend', { id: p.id, years })) break
    }
    if (s.phase === 'draft') {
      for (const p of s.draft.pool.slice(0, 4)) go(s, 'scout', p.id)
      go(s, 'open')
      const seen = (p: any) => s.draft.reports[p.id].potential * 0.65 + s.draft.reports[p.id].rating * 0.35
      while (R.onClock(s)) go(s, 'draft', [...s.draft.pool].sort((a, b) => seen(b) - seen(a))[0].id)
    }
    if (s.phase === 'market') {
      if (s.day >= 2) for (const p of [...s.league.freeAgents].sort((a, b) => b.rating - a.rating)) if (p.rating >= 58 && p.age < 33 && R.team(s).players.length < 11) go(s, 'sign', { id: p.id, years: p.age < 27 ? 3 : 1 })
      go(s, 'assist')
    }
  },
}
/** Starts the worst five, runs and presses all night, and ignores the summer. */
const careless: Bot = {
  day(s) {
    if (!R.myGame(s)) return void go(s, 'sim', 1)
    const worst = [...R.team(s).players].filter(R.fit).sort((a, b) => a.rating - b.rating).slice(0, 5).map(p => p.id)
    for (const id of worst) if (!s.lineup.starters.includes(id)) go(s, 'swap', [s.lineup.starters.find((x: string) => !worst.includes(x)), id])
    go(s, 'plan', { attack: 'run', defense: 'press', rotation: 'short' })
    go(s, 'tip'); go(s, 'finish')
  },
  summer(s) { if (s.phase === 'draft') { go(s, 'open'); while (R.onClock(s)) go(s, 'draft', s.draft.pool.at(-1).id) } },
}
/** Tries every one for one and two for one trade it can, and takes whatever makes its best eight better. */
const eight = (men: any[]) => [...men].sort((a, b) => b.rating - a.rating).slice(0, 8).reduce((n, p, i) => n + p.rating * [1, 1, 1, 0.95, 0.9, 0.55, 0.45, 0.3][i], 0)
let deals: { gave: number, got: number }[] = []
function wheelAndDeal(s: any, most: number) {
  for (let n = 0; n < most && R.tradesOpen(s); n++) {
    const mine = R.team(s).players, base = eight(mine), worth = new Map<string, number>()
    const value = (k: string) => { if (!worth.has(k)) worth.set(k, R.assetWorth(s, k)); return worth.get(k)! }
    const gives: any[][] = [...mine.map((p: any) => [p]), ...mine.flatMap((p: any, i: number) => mine.slice(i + 1).map((q: any) => [p, q]))]
    let best: any = null
    for (const club of D.CLUB_IDS) if (club !== s.club) for (const t of R.team(s, club).players) for (const g of gives) {
      const gain = eight([...mine.filter((p: any) => !g.includes(p)), t]) - base
      if (gain < (best?.gain ?? 2)) continue
      const give = g.map(p => p.id), gave = give.reduce((n, k) => n + value(k), 0)
      if (gave >= value(t.id) && R.tradeReply(s, club, give, [t.id]).ok) best = { gain, club, give, get: [t.id], gave, got: value(t.id) }
    }
    if (!best || !go(s, 'trade', { club: best.club, give: best.give, get: best.get })) return
    deals.push(best)
  }
}
const trader: Bot = { day(s) { wheelAndDeal(s, 2); auto.day(s) }, summer(s) { if (s.phase === 'market') wheelAndDeal(s, 3); auto.summer(s) } }

function season(s: any, bot: Bot) { for (let n = 0; s.phase === 'season' || s.phase === 'playoffs'; n++) { bot.day(s); expect(n).toBeLessThan(60) } }
function summer(s: any, bot: Bot) {
  go(s, 'next')
  for (let n = 0; s.phase !== 'season' && s.phase !== 'over'; n++) { bot.summer(s); if (!go(s, 'next')) go(s, 'assist'); expect(n).toBeLessThan(20) }
}
/** Plays whole careers. `safe` keeps the job so a long run can be measured. */
function career(seed: number, club: string, bot: Bot, years: number, { safe = true, each = (_: any) => {} } = {}) {
  const s = begin(seed, club)
  for (let y = 0; y < years; y++) {
    if (y) summer(s, bot)
    if (s.phase === 'over') break
    each(s)
    season(s, bot)
    if (safe) s.trust = Math.max(1, s.trust)
  }
  return s
}
const mean = (list: number[]) => list.reduce((a, b) => a + b, 0) / list.length
const wins = (bot: Bot, seeds: number, years: number, from = 1) =>
  mean(Array.from({ length: seeds }, (_, i) => mean(career(from + i, FAIR[i % 4], bot, years).history.map((h: any) => h.wins))))

function legal(s: any) {
  for (const club of D.CLUB_IDS) {
    const { players, contracts } = R.team(s, club)
    expect(players.length).toBeGreaterThanOrEqual(D.ROSTER.min)
    expect(players.length).toBeLessThanOrEqual(D.ROSTER.max)
    expect(new Set(players.map((p: any) => p.face)).size).toBe(players.length)
    expect(new Set(R.bestFive(players)).size).toBe(5)
    for (const position of 'GWB') expect(players.some((p: any) => p.position === position)).toBe(true)
    for (const p of players) expect(contracts.filter((c: any) => c.playerId === p.id && !c.released)).toHaveLength(1)
  }
  const everyone = [...D.CLUB_IDS.flatMap((c: string) => R.team(s, c).players), ...s.league.freeAgents].map(p => p.id)
  expect(new Set(everyone).size).toBe(everyone.length)
}

// Whole seasons take a few seconds, more on a busy machine.
describe('Harbor League', { timeout: 60_000 }, () => {
  it('rewards good managers and punishes careless ones', () => {
    const plain = wins(auto, 12, 3), good = wins(sensible, 12, 3), bad = wins(careless, 8, 2)
    console.log('wins of 14', { plain, good, bad })
    expect(plain).toBeGreaterThan(5.5); expect(plain).toBeLessThan(8.5) // average is 7
    expect(good).toBeGreaterThan(plain + 1)
    expect(bad).toBeLessThan(plain - 2.5)
    // And carelessness ends the job.
    expect(career(5, 'waves', careless, 6, { safe: false }).phase).toBe('over')
  })

  it('has no plan that wins every game', () => {
    const found: Record<string, number> = {}
    for (const a in D.ATTACKS) for (const d in D.DEFENSES) found[a + '/' + d] = wins(fixed(a, d), 4, 1, 40)
    console.log('fixed plans', found)
    expect(Math.max(...Object.values(found))).toBeLessThan(9.8)
    // Three attacks have a defense that beats them. Moving the ball is safe against all four and best against none.
    const s = begin(3, 'gulls'), { own, other } = R.preview(s), points = (a: string, d: string) => M.outlook(own, other, a, d).points, defenses = Object.keys(D.DEFENSES)
    for (const [attack, answer] of [['inside', 'paint'], ['deep', 'chase'], ['run', 'press']]) expect([...defenses].sort((a, b) => points(attack, a) - points(attack, b))[0]).toBe(answer)
    const spread = (a: string) => Math.max(...defenses.map(d => points(a, d))) - Math.min(...defenses.map(d => points(a, d)))
    for (const a of ['inside', 'deep', 'run']) expect(spread(a)).toBeGreaterThan(spread('motion'))
    // So the best attack depends on the defense in front of you.
    expect(new Set(defenses.map(d => Object.keys(D.ATTACKS).sort((a, b) => points(b, d) - points(a, d))[0])).size).toBeGreaterThan(1)
  })

  it('does not let trades print value', () => {
    deals = []
    const dealing = wins(trader, 6, 2, 60), plain = wins(auto, 6, 2, 60)
    console.log('trader', { dealing, plain, deals: deals.length })
    expect(deals.length).toBeGreaterThan(5)
    // By the league's own numbers you always pay more than you get.
    for (const d of deals) expect(d.gave).toBeGreaterThan(d.got)
    expect(dealing).toBeLessThan(plain + 4)
    // A refusal says why, and each deal makes the next one dearer.
    const s = begin(9, 'gulls'), star = [...R.team(s, 'orcas').players].sort((a, b) => b.rating - a.rating)[0], last = [...R.team(s).players].sort((a, b) => a.rating - b.rating)[0]
    const first = R.tradeReply(s, 'orcas', [last.id], [star.id])
    expect(first.ok).toBe(false)
    expect(first.text).toContain(star.name)
    s.deals = 4
    expect(R.tradeReply(s, 'orcas', [last.id], [star.id]).wanted).toBeGreaterThan(first.wanted)
    expect(go(s, 'trade', { club: 'orcas', give: [last.id], get: [star.id] })).toBe(false)
    expect(go(s, 'trade', { club: 'orcas', give: [last.id, last.id], get: [star.id] })).toBe(false)
  })

  it('stays healthy for 12 seasons', () => {
    const start: number[] = [], end: number[] = []
    const level = (s: any) => mean(D.CLUB_IDS.flatMap((c: string) => R.team(s, c).players).map((p: any) => p.rating).sort((a: number, b: number) => b - a).slice(0, 64))
    for (const seed of [1, 2, 3]) {
      const s = career(seed, FAIR[seed], seed === 2 ? sensible : auto, 12, { each(s) { legal(s); (s.history.length ? end : start).push(level(s)); if (s.history.length && s.history.length < 11) end.pop() } })
      expect(s.history).toHaveLength(12)
      expect(new Set(s.history.map((h: any) => h.champion)).size).toBeGreaterThan(2)
      expect(JSON.stringify(s).length).toBeLessThan(150_000)
    }
    console.log('league level', { start: mean(start), end: mean(end) })
    expect(Math.abs(mean(end) - mean(start))).toBeLessThan(4)
  })

  it('plays the same game from the same seed, and after a reload in the middle', () => {
    const plays = (stopAt: number) => {
      let game = createRuntime<any, any>(manifest, R.league, 77)
      const send = (type: string, args: any = null) => { game.enqueue({ tick: game.tick + 1, seq: 0, type, args }); expect(game.step()).toBe(true) }
      send('club', 'waves'); send('tip')
      for (let n = 0; game.view().live; n++) {
        if (n === stopAt) {
          game = createRuntime<any, any>(manifest, R.league, 0, JSON.parse(JSON.stringify(game.snapshot(1))))
          game.resume()
        }
        const { halt } = game.view().live
        if (halt === 'break') { send('coach', { attack: 'run', defense: 'paint' }); send('go') }
        else if (halt === 'last') send('shot', M.bestShot(game.view().live))
        else send('play')
      }
      return game.view()
    }
    const whole = plays(-1)
    expect(whole.report.over).toBe(true)
    expect(plays(-1)).toEqual(whole)
    for (const at of [1, 37, 90]) expect(plays(at)).toEqual(whole)
  })

  it('gives the same score live, sped up or skipped', () => {
    const live = begin(12, 'pines'), quick = begin(12, 'pines')
    go(live, 'tip'); go(quick, 'tip')
    while (live.live) { if (live.live.halt === 'break') go(live, 'go'); else if (live.live.halt === 'last') go(live, 'shot', M.bestShot(live.live)); else go(live, 'play') }
    go(quick, 'finish')
    expect(quick.results).toEqual(live.results)
  })

  it('trains skills during the season, for a price in energy', () => {
    const plain = begin(8, 'gulls'), work = begin(8, 'gulls'), [young] = [...R.team(work).players].sort((a, b) => a.age - b.age)
    expect(go(work, 'practice', 'juggling')).toBe(false)
    expect(go(work, 'train', { id: young.id, skill: 'luck' })).toBe(false)
    expect(go(work, 'practice', 'def')).toBe(true)
    const men = R.team(work).players.slice(0, 3).map((p: any) => p.id)
    expect([go(work, 'train', { id: men[0], skill: 'out' }), go(work, 'train', { id: men[1], skill: 'sta' }), go(work, 'train', { id: men[2], skill: 'in' })]).toEqual([true, true, false])
    go(work, 'train', { id: men[1], skill: 'sta' }) // the same tap again stops it
    expect(Object.keys(work.practice.men)).toEqual([men[0]])
    const before = R.find(work, men[0]).skills.out
    // One day costs energy, a season brings skill.
    go(plain, 'sim', 1); go(work, 'sim', 1)
    const legs = (s: any) => mean(R.team(s).players.map((p: any) => p.health.condition))
    expect(legs(work)).toBeLessThan(legs(plain) - 1)
    go(plain, 'sim', null); go(work, 'sim', null)
    expect(R.find(work, men[0]).skills.out).toBeGreaterThan(before)
    expect(work.gained[men[0]].out).toBeGreaterThan(0)
    expect(plain.gained).toEqual({})
    for (const p of R.team(work).players) expect(p.rating).toBe(P.rate(p))
    expect(R.league.decode(JSON.parse(JSON.stringify(work)))).toEqual(work)
    // A save from before training still opens.
    const older = JSON.parse(JSON.stringify(plain)); delete older.practice; delete older.work; delete older.gained; older.train = 'someone'
    expect(R.league.decode(older).practice).toEqual({ drill: 'rest', men: {} })
    const broken = structuredClone(work); broken.practice.drill = 'nap'
    expect(() => R.league.decode(broken)).toThrow()
  })

  it('makes training a help and not an answer', () => {
    const trained = (drill: string): Bot => ({ ...sensible, day(s) {
      if (s.practice.drill !== drill) go(s, 'practice', drill)
      if (!Object.keys(s.practice.men).length) for (const p of [...R.team(s).players].sort((a, b) => P.learns(b, 'def') * (b.potential - b.rating) - P.learns(a, 'def') * (a.potential - a.rating)).slice(0, 2)) go(s, 'train', { id: p.id, skill: 'def' })
      sensible.day(s)
    } })
    const never = wins(sensible, 8, 3, 30), extra = wins(trained('rest'), 8, 3, 30), always = wins(trained('def'), 8, 3, 30)
    console.log('training', { never, extra, always })
    expect(extra).toBeGreaterThan(never - 0.6)
    expect(always).toBeGreaterThan(never - 1.2)
    expect(Math.max(extra, always)).toBeLessThan(never + 2)
  })

  it('lets you change players, and keeps your five until the break', () => {
    const s = begin(12, 'pines')
    go(s, 'tip'); go(s, 'play')
    const m = s.live, us = m.sides.findIndex((x: any) => x.club === 'pines'), me = m.sides[us]
    const ids = () => me.floor.map((i: number) => me.squad[i].id), bench = me.squad.filter((p: any) => !ids().includes(p.id))
    const out = me.squad[me.floor.find((i: number) => me.squad[i].position === 'W')].id, on = bench.find((p: any) => p.position === 'W')?.id ?? bench[0].id
    expect(go(s, 'sub', { out: on, on: out })).toBe(false)
    expect(go(s, 'sub', { out, on: 'ghost' })).toBe(false)
    expect(go(s, 'sub')).toBe(false)
    expect(go(s, 'sub', { out, on })).toBe(true)
    const five = [...ids()].sort()
    expect(five).toContain(on); expect(five).not.toContain(out)
    expect(R.league.decode(JSON.parse(JSON.stringify(s)))).toEqual(s)
    while (!m.halt) { expect([...ids()].sort()).toEqual(five); go(s, 'play') }
    // The assistant takes over at the break, unless you change someone there.
    expect(me.mine).toBe(false)
    const [w] = ids().filter((id: string) => me.squad.find((p: any) => p.id === id).position === 'W')
    const next = me.squad.find((p: any) => !ids().includes(p.id) && !M.cannotSwap(m, us, w, p.id)).id
    go(s, 'sub', { out: w, on: next }); go(s, 'go'); go(s, 'play')
    expect(ids()).toContain(next)
    // There is always a Guard and a Big.
    for (const role of 'GB') {
      const men = () => ids().map((id: string) => me.squad.find((p: any) => p.id === id)).filter((p: any) => p.position === role)
      for (let n = 0; n < 5; n++) for (const p of men()) for (const q of me.squad) if (q.position !== role) go(s, 'sub', { out: p.id, on: q.id })
      expect(men()).toHaveLength(1)
    }
    go(s, 'finish')
    expect(s.live).toBeNull()
    expect(s.report.over).toBe(true)
  })

  it('makes changing players by hand worth a little, not a title', () => {
    // Every few trips, the best five by rating and legs.
    const hands: Bot = { ...sensible, day(s) {
      if (!R.myGame(s)) return void go(s, 'sim', 1)
      go(s, 'auto'); go(s, 'tip')
      while (s.live) {
        const m = s.live, us = m.sides.findIndex((x: any) => x.club === s.club), me = m.sides[us], worth = (p: any) => p.rating * M.energy(p.condition)
        if (m.halt !== 'last' && m.trip % 5 === 0) for (let n = 0; n < 5; n++) {
          const floor = me.floor.map((i: number) => me.squad[i]).sort((a: any, b: any) => worth(a) - worth(b)), bench = me.squad.filter((p: any) => !floor.includes(p)).sort((a: any, b: any) => worth(b) - worth(a))
          if (!floor.some((a: any) => bench.some((b: any) => worth(b) > worth(a) + 1 && go(s, 'sub', { out: a.id, on: b.id })))) break
        }
        if (m.halt === 'break') { const { attack, defense } = bestPlan(me, m.sides[1 - us]); go(s, 'coach', { attack, defense }); go(s, 'go') }
        else if (m.halt === 'last') go(s, 'shot', M.bestShot(m)); else go(s, 'play')
      }
    } }
    const byHand = wins(hands, 8, 2, 20), good = wins(sensible, 8, 2, 20)
    console.log('changes by hand', { byHand, good })
    expect(byHand).toBeLessThan(good + 1.5)
    expect(byHand).toBeGreaterThan(good - 2.5)
  })

  it('keeps a save whole in every phase and refuses a broken one', () => {
    const s = begin(4, 'lights'), phases = new Set<string>()
    const same = () => { phases.add(s.phase); expect(R.league.decode(JSON.parse(JSON.stringify(R.league.encode(s))))).toEqual(s) }
    expect(R.league.decode(R.league.init(4))).toEqual(R.league.init(4))
    same(); go(s, 'tip'); go(s, 'play'); same(); go(s, 'finish'); same()
    go(s, 'sim', null); same(); go(s, 'sim', null); same()
    while (s.phase !== 'season') { same(); auto.summer(s); same(); go(s, 'next') }
    same()
    expect([...phases].sort()).toEqual(['contracts', 'draft', 'market', 'playoffs', 'review', 'season'])
    const breaks: ((x: any) => void)[] = [
      x => { x.phase = 'party' }, x => { x.club = 'nobody' }, x => { x.trust = 500 }, x => { x.league.teams.gulls.players.pop(); x.league.teams.gulls = null },
      x => { x.league.teams.lights.players[0].rating = 99 }, x => { x.league.teams.lights.players[0].id = x.league.teams.lights.players[1].id },
      x => { x.league.teams.lights.contracts = [] }, x => { x.lineup.starters[0] = 'ghost' }, x => { x.lineup.attack = 'teleport' }, x => { delete x.news }, x => { x.titles = null },
    ]
    for (const hurt of breaks) { const x = structuredClone(s); hurt(x); expect(() => R.league.decode(x), String(hurt)).toThrow() }
    for (const junk of [null, 4, 'x', [], {}]) expect(() => R.league.decode(junk)).toThrow()
  })

  it('opens the save an older demo left as a new league', () => {
    const old = { round: 3, health: [{ condition: 80 }], lineup: [0, 1], results: [], seed: 103, last: 'Opening day' }
    expect(manifest.saveVersion).toBe(2)
    const blank = createRuntime<any, any>(manifest, R.league, 1).snapshot(1)
    const game = createRuntime<any, any>(manifest, R.league, 1, { ...blank, saveVersion: 1, tick: 40, state: old })
    expect(game.view()).toEqual(R.league.init(103))
    expect(() => createRuntime(manifest, R.league, 1, { ...blank, state: old })).toThrow()
  })

  it('teaches a first lineup change and only offers help that works', () => {
    const s = begin(6, 'gulls')
    expect(s.guide).toBe('lineup')
    expect(s.lineup.starters).not.toEqual(R.bestFive(R.team(s).players))
    let helped = 0
    for (const target of R.team(s, 'pines').players) {
      const give = R.sweetener(s, 'pines', [target.id])
      if (!give) continue
      helped++
      expect(R.tradeReply(s, 'pines', give, [target.id]).ok).toBe(true)
    }
    expect(helped).toBeGreaterThan(3)
  })
})
