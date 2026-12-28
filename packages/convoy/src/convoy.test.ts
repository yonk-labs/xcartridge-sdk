import { expect, test } from 'vitest'
import {
  arm, capacity, combatants, costOfArming, create, disarm, freeRoom, hasRole,
  isOverloaded, lose, overBy, readout, roleStrength, shed, take, type Carrier,
} from './convoy.js'

// A refugee train: four wagons, each with a trade, carrying 300 people.
const wagons = (): Carrier[] => [
  { id: 'granary', role: 'food', capacity: 100, armed: false },
  { id: 'forge', role: 'smith', capacity: 80, armed: false },
  { id: 'infirmary', role: 'heal', capacity: 90, armed: false },
  { id: 'wain', role: 'food', capacity: 100, armed: false },
]
const column = () => create(wagons(), 300)

test('capacity is the sum of what is still carrying', () => {
  expect(capacity(column())).toBe(370)
  expect(freeRoom(column())).toBe(70)
  expect(isOverloaded(column())).toBe(false)
})

// The rule this package exists for.
test('arming a carrier subtracts it from the column', () => {
  const r = arm(column(), 'granary')
  expect(r.ok).toBe(true)
  if (!r.ok) return
  expect(capacity(r.convoy)).toBe(270) // 100 gone
  expect(combatants(r.convoy).map((u) => u.id)).toEqual(['granary'])
  expect(overBy(r.convoy)).toBe(30) // 300 people, 270 room
  expect(isOverloaded(r.convoy)).toBe(true)
})

test('an armed carrier provides no capability either', () => {
  const c = column()
  expect(roleStrength(c, 'food')).toBe(2)
  const r = arm(c, 'granary')
  if (!r.ok) throw new Error('setup')
  expect(roleStrength(r.convoy, 'food')).toBe(1) // the wain still hauls food
  expect(hasRole(r.convoy, 'food')).toBe(true)
  const r2 = arm(r.convoy, 'wain')
  if (!r2.ok) throw new Error('setup')
  expect(hasRole(r2.convoy, 'food')).toBe(false) // now nobody feeds the column
})

// The price is shown before it is charged.
test('costOfArming states the full price without charging it', () => {
  const c = column()
  const cost = costOfArming(c, 'infirmary')!
  expect(cost).toEqual({ capacityLost: 90, strandedAfter: 20, role: 'heal', lastOfRole: true })
  expect(capacity(c)).toBe(370) // nothing actually happened
})

test('losing your ONLY infirmary is flagged differently from losing one of several', () => {
  expect(costOfArming(column(), 'infirmary')!.lastOfRole).toBe(true)
  expect(costOfArming(column(), 'granary')!.lastOfRole).toBe(false) // the wain also hauls food
})

test('costOfArming is null for a unit that cannot be armed', () => {
  expect(costOfArming(column(), 'nonexistent')).toBeNull()
  const r = arm(column(), 'forge')
  if (!r.ok) throw new Error('setup')
  expect(costOfArming(r.convoy, 'forge')).toBeNull() // already armed
})

// Stranding people is the DECISION, not an error.
test('arming is allowed even when it strands people — that is the mechanic', () => {
  let c = create(wagons(), 370) // exactly full
  const r = arm(c, 'granary')
  expect(r.ok).toBe(true)
  if (!r.ok) return
  expect(r.cost.strandedAfter).toBe(100)
  expect(isOverloaded(r.convoy)).toBe(true) // the game now has to ask who gets left
})

test('arming refuses only for reasons that are actually errors, and says which', () => {
  const missing = arm(column(), 'ghost')
  expect(missing.ok).toBe(false)
  if (!missing.ok) expect(missing.reason).toMatch(/no unit called/)
  const first = arm(column(), 'forge')
  if (!first.ok) throw new Error('setup')
  const again = arm(first.convoy, 'forge')
  expect(again.ok).toBe(false)
  if (!again.ok) expect(again.reason).toMatch(/already armed/)
})

test('disarming puts a unit back to carrying', () => {
  const armed = arm(column(), 'granary')
  if (!armed.ok) throw new Error('setup')
  const back = disarm(armed.convoy, 'granary')
  expect(back.ok).toBe(true)
  if (!back.ok) return
  expect(capacity(back.convoy)).toBe(370)
  expect(overBy(back.convoy)).toBe(0)
  const notArmed = disarm(column(), 'granary')
  expect(notArmed.ok).toBe(false)
})

test('taking on survivors uses up free room', () => {
  const c = take(column(), 50)
  expect(c.dependents).toBe(350)
  expect(freeRoom(c)).toBe(20)
  expect(take(c, 100).dependents).toBe(450) // allowed; now overloaded
  expect(isOverloaded(take(c, 100))).toBe(true)
})

test('shedding leaves people behind, and cannot shed more than you carry', () => {
  const a = shed(column(), 40)
  expect(a.shed).toBe(40)
  expect(a.convoy.dependents).toBe(260)
  const b = shed(column(), 9999)
  expect(b.shed).toBe(300)
  expect(b.convoy.dependents).toBe(0)
  expect(shed(column(), -5).shed).toBe(0)
})

test('losing a carrier strands only the passengers the rest cannot absorb', () => {
  // 370 room, 300 carried. Losing the 80-capacity forge leaves 290 room for 300 people.
  const r = lose(column(), 'forge')
  expect(r.lost).toBe(10)
  expect(r.convoy.dependents).toBe(290)
  expect(r.convoy.carriers).toHaveLength(3)
})

test('losing a carrier with plenty of slack costs nobody', () => {
  const light = create(wagons(), 100)
  const r = lose(light, 'forge')
  expect(r.lost).toBe(0)
  expect(r.convoy.dependents).toBe(100)
})

test('losing an ARMED carrier costs no passengers — it was carrying none', () => {
  const armed = arm(create(wagons(), 260), 'forge')
  if (!armed.ok) throw new Error('setup')
  const r = lose(armed.convoy, 'forge')
  expect(r.lost).toBe(0)
})

test('losing a unit that does not exist is a no-op', () => {
  expect(lose(column(), 'ghost')).toEqual({ convoy: column(), lost: 0 })
})

test('the readout states the position plainly, overloaded or not', () => {
  expect(readout(column())).toBe('300 / 370 carried')
  const r = arm(column(), 'granary')
  if (!r.ok) throw new Error('setup')
  expect(readout(r.convoy)).toBe('300 / 270 — 30 with nowhere to go')
})

test('an empty column is valid and carries nobody', () => {
  const empty = create([], 0)
  expect(capacity(empty)).toBe(0)
  expect(isOverloaded(empty)).toBe(false)
  expect(readout(empty)).toBe('0 / 0 carried')
})

test('nothing mutates its input', () => {
  const c = column()
  const snapshot = JSON.stringify(c)
  arm(c, 'granary')
  take(c, 50)
  shed(c, 20)
  lose(c, 'forge')
  expect(JSON.stringify(c)).toBe(snapshot)
})
