import { describe, expect, it } from 'vitest'
import { GROUND, HOUSES, RULES, SQUADS, TECHS, decode, encode, finishBattle, reinforce, groundwork, quoteBuild, locked, makeBattle, obey, powerOf, roomOf, seenBy, step, unfit, wayTo } from './index.js'
import type { Battle, HouseKind, Land, Squad, SquadKind } from './index.js'

// A field of 60 by 44 with a wood and a rock beside each start, and a ridge of rock across the middle with one gap.
function field({ ridge = false, hill = false } = {}): Land {
  const width = 60, height = 44, ground = new Array(width * height).fill(GROUND.open), heights = new Array((width + 1) * (height + 1)).fill(0), put = (x: number, y: number, w: number, h: number, k: number) => { for (let j = y; j < y + h; j++) for (let i = x; i < x + w; i++) ground[j * width + i] = k }
  put(3, 18, 5, 5, GROUND.tree); put(16, 3, 2, 2, GROUND.rock); put(52, 20, 5, 5, GROUND.tree); put(42, 38, 2, 2, GROUND.rock)
  if (ridge) { put(29, 0, 2, height, GROUND.shut); put(29, 20, 2, 3, GROUND.open) }
  if (hill) for (let y = 10; y <= 20; y++) for (let x = 20; x <= 30; x++) heights[y * (width + 1) + x] = (x - 20) * 12
  return { width, height, ground, heights, starts: [[8, 8], [51, 35]], oil: [[24, 8], [35, 35]] }
}
const run = (s: Battle, land: Land, seconds: number, until: () => boolean = () => false) => { for (let i = 0; i < seconds * RULES.hz && !until(); i++) step(s, land) }
const alone = (land: Land, more = {}) => { const s = makeBattle(land, { minds: [null, null], ...more }); Object.assign(s.sides[0]!, { wood: 9999, ore: 9999, fuel: 9999 }); return s }
const crew = (s: Battle, side = 0) => s.squads.filter(q => q.side === side && q.kind === 'engineers').map(q => q.id)
const put = (s: Battle, land: Land, side: number, kind: SquadKind, x: number, y: number) => { const q: Squad = { id: s.next++, side, kind, x, y, yaw: 0, aim: 0, hp: SQUADS[kind].hp, order: { do: 'stand' }, post: [x, y], way: [], goal: -1, target: 0, since: 999, hurt: 999, high: SQUADS[kind].flies ? 1 : 0, carries: null, trade: -1, moving: false, stuck: 0 }; s.squads.push(q); return q }
const house = (s: Battle, land: Land, side: number, kind: HouseKind, x: number, y: number) => { const { w, h, hp } = HOUSES[kind], b = { id: s.next++, side, kind, x, y, w, h, hp, done: 1, queue: [], rally: null, aim: 0, since: 999, target: 0, hurt: 999, rough: 0 }; s.houses.push(b); s.version++; return b }

describe('a battle', () => {
  it('starts with a command post, engineers and one squad of rifles on both sides', () => {
    const s = makeBattle(field())
    expect(s.houses.map(b => [b.side, b.kind])).toEqual([[0, 'command'], [1, 'command']])
    expect(s.squads.filter(q => q.side === 0).map(q => q.kind)).toEqual(RULES.startSquads)
  })
  it('gives the same battle for the same orders, also through a save in the middle', () => {
    const land = field({ ridge: true }), a = makeBattle(land, { seed: 7, minds: ['hard', 'normal'] }), b = makeBattle(land, { seed: 7, minds: ['hard', 'normal'] })
    run(a, land, 240); run(b, land, 97)
    const c = decode(JSON.parse(JSON.stringify(encode(b))), land)
    run(c, land, 143)
    expect(encode(c)).toEqual(encode(a))
  })
  it('refuses a save that is not of this battle', () => {
    const land = field(), good = JSON.parse(JSON.stringify(encode(makeBattle(land))))
    expect(() => decode(good, land)).not.toThrow()
    for (const spoil of [(v: any) => { v.squads[0].kind = 'dragon' }, (v: any) => { v.squads[0].x = null }, (v: any) => { v.sides[0].wood = -5 }, (v: any) => { v.sides[0].seen = 'a5' }, (v: any) => { v.houses[0].w = 99 }, (v: any) => { delete v.sides }, (v: any) => { delete v.sides[0].count }, (v: any) => { v.sides[1].known = [{ id: 1, kind: 'moon' }] }, (v: any) => { v.squads[0].carries = { kind: 'wood', n: '5' } }, (v: any) => { v.squads[0].yaw = null }, (v: any) => { v.squads[0].way = ['x'] }, (v: any) => { v.squads[0].order = { do: 'go' } }, (v: any) => { v.squads[1].id = v.squads[0].id }, (v: any) => { v.houses = v.houses.filter((b: any) => b.side === 0) }, (v: any) => { v.sides[1].mind.level = 'god' }, (v: any) => { v.sides[0].study = { id: 'moon', left: 5 } }, (v: any) => { v.houses[0].queue = [{ kind: 'rifles' }] }]) { const v = structuredClone(good); spoil(v); expect(() => decode(v, land)).toThrow('Broken save') }
    expect(() => decode(null, land)).toThrow('Broken save')
  })
})

describe('gathering and building', () => {
  it('brings wood and ore home, uses up a tree and goes on to the next', () => {
    const land = field(), s = alone(land), [a, b] = crew(s), wood = s.sides[0]!.wood, ore = s.sides[0]!.ore, at = 18 * land.width + 5
    obey(s, land, { side: 0, type: 'gather', args: { ids: [a], at } }); obey(s, land, { side: 0, type: 'gather', args: { ids: [b], at: 3 * land.width + 16 } })
    run(s, land, 120)
    expect(s.sides[0]!.wood).toBeGreaterThan(wood + RULES.load * 3); expect(s.sides[0]!.ore).toBeGreaterThan(ore + RULES.load * 3)
    expect(s.left[at]).toBe(0); expect(s.squads.find(q => q.id === a)!.order.do).toBe('gather')
  })
  it('builds with engineers, faster with two, and they go back to work', () => {
    const land = field(), time = (n: number) => { const s = alone(land), ids = crew(s).slice(0, n); ids.forEach(id => { s.squads.find(q => q.id === id)!.trade = 18 * land.width + 5 }); expect(obey(s, land, { side: 0, type: 'build', args: { ids, kind: 'power', x: 8, y: 11 } })).toBe(null); run(s, land, 90, () => s.houses.some(b => b.kind === 'power' && b.done >= 1)); const tick = s.tick; run(s, land, 0.1); expect(powerOf(s, 0).made).toBe(10); expect(s.squads.find(q => q.id === ids[0])!.order.do).toBe('gather'); return tick }
    expect(time(2)).toBeLessThan(time(1) * 0.7)
  })
  it('an engineer who gets no nearer than the corner builds from there', () => {
    const land = field(), s = alone(land), id = crew(s)[0]!, q = s.squads.find(o => o.id === id)!; s.sides[0]!.seen.fill(1)
    expect(obey(s, land, { side: 0, type: 'build', args: { ids: [id], kind: 'power', x: 20, y: 20 } })).toBeNull()
    const site = s.houses.at(-1)!; Object.assign(q, { x: 18.9, y: 18.9, way: [], goal: Math.floor(20 + site.h / 2) * land.width + Math.floor(20 + site.w / 2) })
    run(s, land, 3); expect(site.done).toBeGreaterThan(0)
  })
  it('answers nonsense without doing anything', () => {
    const land = field(), s = alone(land), before = JSON.stringify(encode(s)), post = s.houses[0]!.id
    for (const c of [{ type: 'go' }, { type: 'cancel', args: { id: post, n: 'length' } }, { type: 'build', args: { ids: crew(s), kind: 'wall', x: 20, y: 20, to: [] } }, { type: 'build', args: { kind: 'toString', x: 1, y: 1 } }, { type: 'dance', args: {} }]) expect(typeof obey(s, land, { side: 0, ...c } as any)).toBe('string')
    expect(JSON.stringify(encode(s))).toBe(before)
    expect(() => makeBattle(land, { seed: 0.5 })).toThrow('whole number')
  })
  it('a builder that is pushed aside comes back', () => {
    const land = field(), s = alone(land), [a] = crew(s); obey(s, land, { side: 0, type: 'build', args: { ids: [a], kind: 'barracks', x: 14, y: 10 } })
    expect(s.houses.length).toBe(2) // it needs power first
    house(s, land, 0, 'power', 1, 26); obey(s, land, { side: 0, type: 'build', args: { ids: [a], kind: 'barracks', x: 14, y: 10 } })
    const b = s.houses.at(-1)!; run(s, land, 60, () => b.done > 0.3); const q = s.squads.find(o => o.id === a)!; q.x += 4; q.y += 3
    run(s, land, 40); expect(b.done).toBe(1)
  })
  it('clears trees and levels a slope first, for time and ore', () => {
    const land = field({ hill: true }), s = alone(land), [a] = crew(s); s.sides[0]!.seen.fill(1)
    expect(groundwork(s, land, 'tent', 12, 12)).toMatchObject({ time: 0, ore: 0, trees: [], corners: [] })
    const wood = groundwork(s, land, 'tent', 4, 18); expect(wood.trees.length).toBeGreaterThan(8); expect(wood.ore).toBe(0)
    expect(unfit(s, land, 0, 'power', 22, 11)).toBe(null)
    const slope = groundwork(s, land, 'power', 22, 11), ore = s.sides[0]!.ore; expect(slope.ore).toBeGreaterThan(20); expect(slope.time).toBeGreaterThan(5)
    expect(obey(s, land, { side: 0, type: 'build', args: { ids: [a], kind: 'power', x: 22, y: 11 } })).toBe(null)
    expect(s.sides[0]!.ore).toBe(ore - HOUSES.power.cost.ore! - slope.ore)
    let graded: unknown = null; run(s, land, 200, () => { graded ??= s.events.find(e => e.is === 'graded'); return s.houses.at(-1)!.done >= 1 })
    expect(graded).toMatchObject({ corners: slope.corners }); expect(groundwork(s, land, 'power', 22, 11).ore).toBe(0)
    expect(obey(s, land, { side: 0, type: 'build', args: { ids: [a], kind: 'tent', x: 4, y: 18 } })).toBe(null); run(s, land, 200, () => s.houses.at(-1)!.done >= 1)
    expect(s.left[18 * land.width + 4]).toBe(0)
  })
  it('leaves a tree that somebody built over for the next one', () => {
    const land = field(), s = alone(land), [a, b] = crew(s), at = 18 * land.width + 5; s.sides[0]!.seen.fill(1)
    obey(s, land, { side: 0, type: 'gather', args: { ids: [a], at } }); obey(s, land, { side: 0, type: 'build', args: { ids: [b], kind: 'tent', x: 4, y: 17 } })
    run(s, land, 90, () => s.houses.at(-1)!.done >= 1); const wood = s.sides[0]!.wood, q = s.squads.find(q => q.id === a)!; expect(s.left[at]).toBe(0)
    run(s, land, 60); expect(s.sides[0]!.wood).toBeGreaterThan(wood + RULES.load); expect((q.order as { at: number }).at).not.toBe(at)
  })
  it('says why something cannot be built', () => {
    const land = field(), s = makeBattle(land, { minds: [null, null] }); for (let i = 0; i < 30 * land.width; i++) if (i % land.width < 30) s.sides[0]!.seen[i] = 1
    expect(locked(s, 0, 'barracks')).toBe('Needs a power plant'); expect(unfit(s, land, 0, 'refinery', 12, 12)).toBe('It has to stand on an oil field')
    expect(unfit(s, land, 0, 'tent', 50, 30)).toBe('Nobody has been there yet'); expect(unfit(s, land, 0, 'tent', 6, 6)).toBe('Something is in the way'); expect(unfit(s, land, 0, 'tent', 15, 2)).toBe('Rocks are in the way')
    s.sides[0]!.wood = 30; expect(locked(s, 0, 'tent')).toBe('Needs 50 more wood')
  })
  it('trains within the army limit, gives money back, and slows down without power', () => {
    const land = field(), s = alone(land), b = house(s, land, 0, 'barracks', 14, 10); house(s, land, 0, 'power', 1, 26)
    const wood = s.sides[0]!.wood; expect(obey(s, land, { side: 0, type: 'train', args: { id: b.id, kind: 'rifles' } })).toBe(null); expect(s.sides[0]!.wood).toBe(wood - 90)
    obey(s, land, { side: 0, type: 'cancel', args: { id: b.id, n: 0 } }); expect(s.sides[0]!.wood).toBe(wood)
    const took = () => { const t = s.tick, n = s.squads.length; obey(s, land, { side: 0, type: 'train', args: { id: b.id, kind: 'rifles' } }); run(s, land, 60, () => s.squads.length > n); return s.tick - t }
    const quick = took(); s.houses = s.houses.filter(h => h.kind !== 'power'); s.version++; expect(took()).toBeGreaterThan(quick * 1.8)
    for (let i = 0; i < 5; i++) obey(s, land, { side: 0, type: 'train', args: { id: b.id, kind: 'rifles' } }); run(s, land, 200); expect(roomOf(s, 0).used).toBeLessThanOrEqual(roomOf(s, 0).all)
  })
  it('does research one at a time, in order', () => {
    const land = field(), s = alone(land); house(s, land, 0, 'lab', 14, 10); house(s, land, 0, 'power', 1, 26)
    expect(obey(s, land, { side: 0, type: 'study', args: { tech: 'quick' } })).toBe('Needs better tools'); expect(obey(s, land, { side: 0, type: 'study', args: { tech: 'tools' } })).toBe(null)
    expect(obey(s, land, { side: 0, type: 'study', args: { tech: 'optics' } })).toBe('Busy with better tools'); run(s, land, TECHS.tools.time + 1); expect(s.sides[0]!.techs).toEqual(['tools'])
  })
})

describe('moving and fighting', () => {
  it('finds the gap in a ridge, and a wall is no way through', () => {
    const land = field({ ridge: true }), s = alone(land), way = wayTo(s, land, 0, 10, 40, { x: 50, y: 5, w: 1, h: 1 })
    expect(way.at(-1)).toBe(5 * land.width + 50); expect(way.length).toBeLessThan(12)
    for (let y = 20; y < 23; y++) house(s, land, 1, 'wall', 29, y)
    expect(wayTo(s, land, 0, 10, 40, { x: 50, y: 5, w: 1, h: 1 }).at(-1)! % land.width).toBeLessThan(29)
    const q = put(s, land, 0, 'tank', 20.5, 21.5); obey(s, land, { side: 0, type: 'charge', args: { ids: [q.id], x: 40, y: 21 } }); run(s, land, 90, () => q.x > 34)
    expect(q.x).toBeGreaterThan(34); expect(s.houses.filter(b => b.kind === 'wall').length).toBeLessThan(3)
  })
  it('a group arrives together and nobody stands in somebody else', () => {
    const land = field({ ridge: true }), s = alone(land), ids: number[] = []; for (let i = 0; i < 12; i++) ids.push(put(s, land, 0, i % 3 ? 'rifles' : 'tank', 12 + i % 4 * 2.5, 24 + Math.floor(i / 4) * 2.6).id)
    obey(s, land, { side: 0, type: 'go', args: { ids, x: 45, y: 12 } }); run(s, land, 70)
    const all = s.squads.filter(q => ids.includes(q.id)); for (const q of all) { expect(Math.hypot(q.x - 45, q.y - 12)).toBeLessThan(11); expect(q.order.do).toBe('stand') }
    for (const a of all) for (const b of all) if (a.id < b.id) expect(Math.hypot(a.x - b.x, a.y - b.y)).toBeGreaterThan((SQUADS[a.kind].size + SQUADS[b.kind].size) * 0.7)
  })
  // Who should win for the same price, both ways round.
  const duel = (a: SquadKind, n: number, b: SquadKind, m: number) => { const land = field(); let wins = 0; for (let seed = 1; seed <= 6; seed++) { const s = makeBattle(land, { seed, minds: [null, null] }); s.squads = []; s.sides.forEach(p => p.seen.fill(2)); const ids: number[][] = [[], []]; for (const [side, kind, k] of [[0, a, n], [1, b, m]] as const) for (let i = 0; i < k; i++) ids[side]!.push(put(s, land, side, kind, side ? 36 : 24, 18 + i * 2.4).id); obey(s, land, { side: 0, type: 'charge', args: { ids: ids[0], x: 36, y: 20 } }); obey(s, land, { side: 1, type: 'charge', args: { ids: ids[1], x: 24, y: 20 } }); run(s, land, 90, () => !s.squads.some(q => q.side === 0) || !s.squads.some(q => q.side === 1)); if (s.squads.length && !s.squads.some(q => q.side === 1)) wins++ } return wins }
  it('rifles beat rockets, rockets beat tanks, tanks beat rifles', () => {
    expect(duel('rifles', 4, 'rockets', 3)).toBeGreaterThanOrEqual(5); expect(duel('rockets', 4, 'tank', 2)).toBeGreaterThanOrEqual(5); expect(duel('tank', 2, 'rifles', 5)).toBeGreaterThanOrEqual(5)
    expect(duel('heli', 1, 'tank', 1)).toBe(6); expect(duel('rockets', 3, 'heli', 1)).toBeGreaterThanOrEqual(5); expect(duel('heavy', 1, 'tank', 1)).toBe(6)
  })
  it('soldiers behind sandbags last longer', () => {
    const last = (bags: boolean) => { const land = field(), s = makeBattle(land, { minds: [null, null] }); s.squads = []; s.sides.forEach(p => p.seen.fill(2)); const a = put(s, land, 0, 'rifles', 25, 20.5); a.order = { do: 'hold' }; if (bags) for (let y = 18; y < 24; y++) house(s, land, 0, 'sandbags', 26, y); const b = put(s, land, 1, 'rifles', 31, 20.5); b.order = { do: 'hold' }; a.since = -1e9; run(s, land, 60, () => a.hp <= 0); return s.tick }
    expect(last(true)).toBeGreaterThan(last(false) * 1.4)
  })
  it('a bomber flies out, bombs, comes home and loads before it can go again', () => {
    const land = field(), s = alone(land); house(s, land, 0, 'power', 1, 26); const pad = house(s, land, 0, 'airfield', 14, 10); s.sides[0]!.seen.fill(2)
    const p = put(s, land, 0, 'plane', 16, 13), tent = house(s, land, 1, 'tent', 40, 20); p.high = 0
    obey(s, land, { side: 0, type: 'attack', args: { ids: [p.id], id: tent.id } }); run(s, land, 20, () => p.since < 5); expect(tent.hp).toBeLessThan(HOUSES.tent.hp * 0.5); expect(p.high).toBe(1)
    run(s, land, 30, () => p.order.do === 'stand' && p.high === 0); expect(p.x).toBeGreaterThan(pad.x); expect(p.x).toBeLessThan(pad.x + pad.w)
    const loaded = s.tick; obey(s, land, { side: 0, type: 'attack', args: { ids: [p.id], id: s.houses.find(b => b.side === 1)!.id } }); run(s, land, 5); expect(p.high).toBe(0); run(s, land, 40, () => p.high > 0); expect(s.tick - loaded).toBeGreaterThan(8 * RULES.hz)
  })
  it('a bomber has one load: new orders in the air bring no new bombs', () => {
    for (const pad of [true, false]) {
      const land = field(), s = alone(land), post = s.houses.find(b => b.side === 1)!, bomber = put(s, land, 0, 'plane', 40, 30); put(s, land, 0, 'rifles', 44, 30); if (pad) house(s, land, 0, 'airfield', 14, 20)
      let bombs = 0, last = -1
      for (let i = 0; i < 20 * RULES.hz; i++) { if (i % 10 === 0) obey(s, land, { side: 0, type: 'attack', args: { ids: [bomber.id], id: post.id } }); step(s, land); for (const e of s.events) if (e.tick > last && e.is === 'shot' && e.look === 'bomb') bombs++; last = s.tick }
      expect(bombs).toBe(1)
    }
  })
  it('nobody is followed through the fog', () => {
    const land = field(), s = alone(land), mine = put(s, land, 0, 'rifles', 20, 30), foe = put(s, land, 1, 'rifles', 50, 8), hit = () => obey(s, land, { side: 0, type: 'attack', args: { ids: [mine.id], id: foe.id } })
    expect(hit()).toBe('Nothing to attack')
    foe.x = 24; foe.y = 30; run(s, land, 1); expect(hit()).toBeNull(); foe.x = 50; foe.y = 8; run(s, land, 1)
    expect(mine.order.do).toBe('charge')
  })
  it('sees only what is near, and remembers buildings', () => {
    const land = field(), s = alone(land), v = seenBy(s, land, 0); expect(v.foes).toEqual([]); expect(v.known).toEqual([])
    const scout = put(s, land, 0, 'heli', 45, 30); run(s, land, 1); expect(seenBy(s, land, 0).known.map(b => b.kind)).toContain('command'); expect(seenBy(s, land, 0).foes.length).toBeGreaterThan(0)
    scout.hp = 0; run(s, land, 1); expect(seenBy(s, land, 0).foes).toEqual([]); expect(seenBy(s, land, 0).known.length).toBe(1)
  })
  it('ends when a command post falls', () => {
    const land = field(), s = alone(land); s.houses.find(b => b.side === 1)!.hp = 0; step(s, land); expect(s.won).toBe(0); const t = s.squads.map(q => q.x); step(s, land); expect(s.squads.map(q => q.x)).toEqual(t)
  })
})

describe('orders, results and scenario support', () => {
  it('requires living friendly engineers and refunds grading only before work starts', () => {
    const land = field({ hill: true }), s = alone(land), me = s.sides[0]!, [dead, live] = crew(s)
    me.seen.fill(1)
    s.squads.find(q => q.id === dead)!.hp = 0
    const build = (ids: number[], kind = 'power') => obey(s, land, { side: 0, type: 'build', args: { ids, kind, x: 22, y: 11, to: [26, 11] } })
    const start = encode(s)
    for (const ids of [[], [999], [dead!], crew(s, 1), [s.squads[3]!.id]]) {
      expect(build(ids)).toMatch(/engineers/)
      expect(build(ids, 'wall')).toMatch(/engineers/)
    }
    expect(encode(s)).toEqual(start)
    const extra = groundwork(s, land, 'power', 22, 11).ore
    const cost = extra + HOUSES.power.cost.ore!
    me.ore = cost - 1
    expect(build([live!])).toMatch(/ore/)
    expect(s.houses.length).toBe(2)
    me.ore++
    expect(build([live!])).toBeNull()
    expect(me.ore).toBe(0)
    const sell = () => obey(s, land, { side: 0, type: 'sell', args: { id: s.houses.at(-1)!.id } })
    expect(sell()).toBeNull()
    expect(me.ore).toBe(cost)
    expect(build([live!])).toBeNull()
    run(s, land, 40, () => !s.houses.at(-1)!.deposit)
    expect(s.houses.at(-1)!.rough).toBeGreaterThan(0)
    expect(sell()).toBeNull()
    expect(me.ore).toBe(cost - extra)
  })
  it('quotes the exact affordable sections of a wall and charges once', () => {
    const land = field(), s = alone(land), me = s.sides[0]!
    me.seen.fill(2); me.ore = 29
    const quote = quoteBuild(s, land, 0, 'wall', 15, 3, [20, 3])
    expect(quote.sites.filter(t => t.ok).map(t => t.x)).toEqual([15, 18])
    expect(quote.total.ore).toBe(20)
    expect(me.ore).toBe(29)
    const cmd = { side: 0, type: 'build', args: { ids: crew(s), kind: 'wall', x: 15, y: 3, to: [20, 3] } }
    expect(obey(s, land, cmd)).toBeNull()
    expect(me.ore).toBe(9)
    expect(s.houses.filter(h => h.kind === 'wall').map(h => h.x)).toEqual([15, 18])
    step(s, land, [cmd])
    expect(s.events).toContainEqual(expect.objectContaining({ is: 'refused', command: 'build', reason: 'Needs 1 more ore' }))
  })
  it('detaches snapshots, migrates old counts and stops on the first result', () => {
    const land = field(), s = alone(land), old = encode(s)
    expect(obey(s, land, { side: 0, type: 'train', args: { id: s.houses[0]!.id, kind: 'engineers' } })).toBeNull()
    run(s, land, 11)
    expect(old.houses[0]!.queue).toHaveLength(0)
    expect(old.sides[0]!.count.trained).toBe(0)
    expect(s.sides[0]!.count.trained).toBe(1)
    const legacy = JSON.parse(JSON.stringify(encode(s)))
    delete legacy.sides[0].count.trained
    expect(decode(legacy, land).sides[0]!.count.trained).toBe(1)
    finishBattle(s, 0)
    const end = encode(s)
    finishBattle(s, 1); run(s, land, 8)
    expect(s.events.filter(e => e.is === 'over')).toEqual([{ is: 'over', won: 0, tick: end.tick }])
    expect(encode(s)).toEqual(end)
    expect(reinforce(s, land, 0, 'rifles', 10, 20)).toBeNull()
  })
  it('follows a friendly escort, then waits if the escort dies', () => {
    const land = field(), s = alone(land), leader = s.squads[3]!
    const q = reinforce(s, land, 0, 'engineers', 25, 13)!
    expect(s.sides[0]!.count.trained).toBe(0)
    const follow = (id: number) => obey(s, land, { side: 0, type: 'follow', args: { ids: [q.id], id } })
    expect(follow(q.id)).toBeTruthy()
    expect(follow(s.squads.at(-2)!.id)).toBeTruthy()
    expect(follow(leader.id)).toBeNull()
    run(s, land, 20)
    expect(Math.hypot(q.x - leader.x, q.y - leader.y)).toBeLessThan(4)
    leader.hp = 0; step(s, land)
    expect(q.order.do).toBe('stand')
  })
})
