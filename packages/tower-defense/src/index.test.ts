import { expect, test } from 'vitest'
import { makeLane, selectTarget } from './index.js'

const lane = makeLane([{ x: 0, y: 0 }, { x: 3, y: 0 }, { x: 3, y: 4 }])
const tower = { x: 3, y: 0, range: 3 }
test('crosses corners without shortening travel, charges one leak on exact or overshot exit', () => {
  expect(lane.length).toBe(7)
  expect(lane.advance(1, 4)).toMatchObject({ x: 3, y: 2, remaining: 2, leaked: false })
  for (const travel of [2, 99]) {
    const end = lane.advance(5, travel)
    expect(end).toMatchObject({ x: 3, y: 4, distance: 7, leaked: true })
    expect(lane.advance(end.distance, 1).leaked).toBe(false)
  }
  expect(() => makeLane([tower, tower])).toThrow()
  expect(() => lane.advance(3, -1)).toThrow()
})

test('priorities compare different lanes by distance to exit and respect coverage and eligibility', () => {
  const short = makeLane([{ x: 3, y: 2 }, { x: 3, y: 3 }])
  const a = { ...lane.at(3), id: 'a', hp: 2 }
  const b = { ...short.at(0.5), id: 'b', hp: 1 }
  const c = { ...lane.at(0), id: 'c', hp: 9 }
  const rows = [a, b, c, { ...lane.at(6.01), id: 'out', hp: 100 },
    { ...a, id: 'dead', hp: 0 }, { ...short.at(1), id: 'gone', hp: 100 }]
  expect(selectTarget(tower, rows, 'first')).toBe(b)
  expect(selectTarget(tower, rows, 'last')).toBe(c)
  expect(selectTarget(tower, rows, 'strongest')).toBe(c)
  expect(selectTarget(tower, rows, 'nearest')).toBe(a)
  expect(selectTarget(tower, rows, 'first', e => e !== b)).toBe(a)
  expect(selectTarget(tower, rows, 'nearest', () => false)).toBeNull()
  const twin = { ...a, id: 'z' }
  for (const pair of [[a, twin], [twin, a]]) expect(selectTarget(tower, pair, 'nearest')).toBe(a)
})
