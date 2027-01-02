import { expect, test } from 'vitest'
import { borders, callOff, commission, lands, makeRoads, passTime, route, sendTo, travel, traveller, wayLeft, whereIs, type Errand } from './index.js'

//  0 --10-- 1 --10-- 2
//           |         \
//           10         14.1
//           3 --10-- 4     5 (no road)
const towns = [[0, 0], [10, 0], [20, 0], [10, 10], [20, 10], [90, 90]].map(([x, y]) => ({ x, y })), roads = makeRoads(towns, [[0, 1], [1, 2], [1, 3], [3, 4], [1, 0]])

test('the shortest way, a town without a road, and roads that are no roads', () => {
  expect([route(roads, 0, 4), route(roads, 4, 0), route(roads, 2, 2), route(roads, 0, 5)]).toEqual([[1, 3, 4], [3, 1, 0], [], null])
  expect(route(makeRoads(towns, [[0, 1], [1, 2], [0, 2]], (a, b) => a + b === 2 ? 50 : 10), 0, 2)).toEqual([1, 2])
  expect(() => makeRoads(towns, [[0, 9]])).toThrow('no road from 0 to 9'); expect(() => makeRoads([{ x: 1, y: 1 }, { x: 1, y: 1 }], [[0, 1]])).toThrow('no length'); expect(() => route(roads, 0, 9)).toThrow('no such town')
})
test('it arrives when it said it would, and passes the towns on the way', () => {
  const t = traveller(0); expect(sendTo(roads, t, 4)).toBe(true); expect(wayLeft(roads, t)).toBe(30)
  expect(travel(roads, t, 7)).toEqual([]); expect(whereIs(roads, t)).toEqual({ x: 7, y: 0 }); expect(wayLeft(roads, t)).toBe(23); expect(travel(roads, t, 14)).toEqual([1, 3]); expect(whereIs(roads, t)).toEqual({ x: 11, y: 10 }); expect(travel(roads, t, 99)).toEqual([4]); expect(t).toEqual(traveller(4)); expect(travel(roads, t, 5)).toEqual([])
  // In steps of a tenth, which do not add up to 10 exactly.
  const slow = traveller(0); sendTo(roads, slow, 1); let n = 0; while (!travel(roads, slow, 0.1).length) n++; expect(n + 1).toBe(100)
})
test('new orders on the road: it goes on or turns round on the spot, and never jumps', () => {
  for (const gone of [3, 8]) for (const goal of [0, 1, 2, 4]) {
    const t = traveller(0); sendTo(roads, t, 2); travel(roads, t, gone); const was = whereIs(roads, t); expect(sendTo(roads, t, goal)).toBe(true)
    const now = whereIs(roads, t); expect(now.x).toBeCloseTo(was.x, 9); expect(now.y).toBeCloseTo(was.y, 9); expect(wayLeft(roads, t)).toBeCloseTo(goal ? 10 - gone + [0, 0, 10, 0, 20][goal] : gone, 9)
    const left = wayLeft(roads, t); expect(travel(roads, t, left - 0.01)).not.toContain(goal); expect(travel(roads, t, 0.02)).toEqual([goal])
  }
  const t = traveller(0); sendTo(roads, t, 2); travel(roads, t, 4); const before = JSON.stringify(t); expect(sendTo(roads, t, 5)).toBe(false); expect(JSON.stringify(t)).toBe(before)
  const saved = JSON.parse(before); travel(roads, t, 9); travel(makeRoads(towns, [[0, 1], [1, 2], [1, 3], [3, 4]]), saved, 9); expect(saved).toEqual(t)
})
test('an errand is paid for at once, waits while it is held up, and settles whatever happened to the purse', () => {
  const list: Errand<string>[] = [], purse = { food: 10, iron: 3 }; let cut = true
  expect(commission(list, purse, 'big', { food: 11 }, 1)).toBe(null); expect(commission(list, purse, 'gold', { gold: 1 }, 1)).toBe(null); expect([purse, list]).toEqual([{ food: 10, iron: 3 }, []])
  commission(list, purse, 'envoy', { food: 8, iron: 1 }, 3); expect(purse).toEqual({ food: 2, iron: 2 })
  const ask = { stalled: () => cut, valid: () => true }; passTime(list, purse, 5, ask); expect(list[0].left).toBe(3); cut = false; purse.food = 0
  expect(passTime(list, purse, 2, ask)).toEqual({ done: [], refused: [] }); expect(passTime(list, purse, 1, ask)).toEqual({ done: ['envoy'], refused: [] }); expect([purse, list]).toEqual([{ food: 0, iron: 2 }, []])
})
test('what cannot take effect any more gives back all of it, once', () => {
  const list: Errand<string>[] = [], purse: Record<string, number> = { food: 10 }, a = commission(list, purse, 'a', { food: 4 }, 2)!, b = commission(list, purse, 'b', { food: 5 }, 2)!
  expect(callOff(list, purse, a)).toBe(true); expect(callOff(list, purse, a)).toBe(false); expect(purse.food).toBe(5)
  expect(passTime(list, purse, 9, { valid: o => o !== 'b' })).toEqual({ done: [], refused: ['b'] }); expect([purse.food, list.length, callOff(list, purse, b)]).toEqual([10, 0, false])
  for (const bad of [-1, NaN, Infinity]) { expect(() => commission(list, purse, 'x', { food: bad }, 1)).toThrow(); expect(() => commission(list, purse, 'x', {}, bad)).toThrow() }
  expect(commission(list, purse, 'proto', { toString: 1 }, 1)).toBe(null)
})
test('the land is shared out without gaps, and a border runs only where the owner changes', () => {
  const box = { x: -5, y: -5, w: 40, h: 30 }, some = towns.slice(0, 5), all = lands(some, box), size = (ring: { x: number; y: number }[]) => Math.abs(ring.reduce((n, p, i) => { const q = ring[(i + 1) % ring.length]; return n + p.x * q.y - q.x * p.y }, 0)) / 2
  expect(all.reduce((n, r) => n + size(r), 0)).toBeCloseTo(1200, 6)
  // Every edge between two towns is there from both sides.
  all.forEach((ring, i) => ring.forEach((p, k) => { if (p.next < 0) return; const q = ring[(k + 1) % ring.length]; expect(all[p.next].some((a, j) => a.next === i && Math.hypot(a.x - q.x, a.y - q.y) < 1e-9 && Math.hypot(all[p.next][(j + 1) % all[p.next].length].x - p.x, all[p.next][(j + 1) % all[p.next].length].y - p.y) < 1e-9)).toBe(true) }))
  expect(borders(all, () => 'red')).toEqual([]); const two = borders(all, t => t < 2 ? 'red' : 'blue'); expect(two.length).toBeGreaterThan(1); expect(two.every(l => l.owners.join() === 'red,blue')).toBe(true)
  expect(borders(all, () => 'red', { edge: true }).reduce((n, l) => n + Math.hypot(l.from.x - l.to.x, l.from.y - l.to.y), 0)).toBeCloseTo(140, 6); expect(lands([towns[0]], box)[0].length).toBe(4)
})
test('orders that arrive together: one may call another off, and each sees what the one before it did', () => {
  const list: Errand<string>[] = [], purse = { gold: 30 }, [, b, c] = ['a', 'b', 'c'].map(o => commission(list, purse, o, { gold: 10 }, o === 'c' ? 50 : 1)!)
  expect(passTime(list, purse, 1, { valid: o => { if (o === 'a') callOff(list, purse, b); return true } })).toEqual({ done: ['a'], refused: [] }); expect([purse.gold, list]).toEqual([10, [c]])
  const plots = new Map<number, string>(), two: Errand<string>[] = [], money = { gold: 20 }; for (const o of ['red', 'blue']) commission(two, money, o, { gold: 10 }, 1)
  expect(passTime(two, money, 1, { valid: () => !plots.has(3), apply: o => { plots.set(3, o) } })).toEqual({ done: ['red'], refused: ['blue'] }); expect([money.gold, plots.get(3)]).toEqual([10, 'red'])
})
test('a road that is gone from a later map: it takes another way or stops in town, and whoever is on it can still leave it', () => {
  const ring = makeRoads(towns, [[0, 1], [1, 2], [1, 3], [3, 4], [2, 4]]), cut = makeRoads(towns, [[0, 1], [1, 3], [3, 4], [2, 4]]), none = makeRoads(towns, [[0, 1], [2, 4]])
  const a = traveller(0); sendTo(ring, a, 2); travel(ring, a, 5); const b = structuredClone(a); expect(Number.isFinite(wayLeft(cut, a))).toBe(true)
  expect(travel(cut, a, 99)).toEqual([1, 3, 4, 2]); expect(travel(none, b, 99)).toEqual([1]); expect(b).toEqual({ at: 1, path: [], gone: 0 })
  for (const goal of [0, 2, 4]) { const on = traveller(1); sendTo(ring, on, 2); travel(ring, on, 4); expect(whereIs(none, on)).toEqual({ x: 14, y: 0 }); expect(sendTo(none, on, goal)).toBe(true); expect(whereIs(none, on).x).toBeCloseTo(14, 9); expect(travel(none, on, 99).at(-1)).toBe(goal) }
  const far = makeRoads(towns, [[1, 2]], () => 50), slow = traveller(1); sendTo(far, slow, 2); travel(far, slow, 40); expect(whereIs(none, slow)).toEqual({ x: 20, y: 0 }); expect(travel(none, slow, 1)).toEqual([2])
})
test('two towns on one spot are named, and a big map has no borders without a length', () => {
  expect(() => lands([{ x: 1, y: 1 }, { x: 2, y: 1 }, { x: 1, y: 1 }], { x: 0, y: 0, w: 9, h: 9 })).toThrow('Towns 0 and 2 are in the same place')
  const grid = Array.from({ length: 36 }, (_, i) => ({ x: 1e5 + i % 6 * 10, y: 1e5 + Math.floor(i / 6) * 10 })); for (const l of borders(lands(grid, { x: 99990, y: 99990, w: 80, h: 80 }), t => t)) expect(Math.hypot(l.from.x - l.to.x, l.from.y - l.to.y)).toBeGreaterThan(1)
})
