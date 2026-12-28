import { expect, test } from 'vitest'
import {
  autoFit, emptySlots, fit, fits, installed, isEmpty, refusal, sizesAvailable,
  slotsFor, unfit, usage, wastedCapacity, type Fitting, type Loadout, type Slot,
} from './mounts.js'

// A warship: two light hardpoints, one heavy, plus a kinetic-only turret.
const SLOTS: Slot[] = [
  { id: 'light-a', size: 1 },
  { id: 'light-b', size: 1 },
  { id: 'heavy', size: 3 },
  { id: 'turret', size: 2, accepts: ['kinetic'] },
]
// A spellcaster, to prove the same seed serves a different fantasy.
const SPELL_SLOTS: Slot[] = [
  { id: 'lvl1-a', size: 1 }, { id: 'lvl1-b', size: 1 }, { id: 'lvl3', size: 3 },
]

const light: Fitting = { id: 'autocannon', size: 1, type: 'kinetic' }
const heavy: Fitting = { id: 'siege-lance', size: 3, type: 'energy' }
const beam: Fitting = { id: 'beam', size: 2, type: 'energy' }

test('a fitting goes in a slot of its own size', () => {
  expect(fits(light, SLOTS[0])).toBe(true)
  expect(fits(heavy, SLOTS[2])).toBe(true)
})

// Rule 1, and it is deliberately permissive.
test('a big slot accepts a small fitting — wasteful, legal, and the player s call', () => {
  expect(fits(light, { id: 'heavy', size: 3 })).toBe(true)
})

test('a small slot refuses a big fitting, and says why', () => {
  expect(fits(heavy, SLOTS[0])).toBe(false)
  expect(refusal(heavy, SLOTS[0])).toMatch(/size 3.*takes 1/)
})

test('a typed slot refuses the wrong type, and says why', () => {
  expect(fits(beam, SLOTS[3])).toBe(false) // energy into a kinetic turret
  expect(refusal(beam, SLOTS[3])).toMatch(/takes kinetic, not energy/)
  expect(fits(light, SLOTS[3])).toBe(true) // kinetic fits, size 1 <= 2
})

test('an untyped slot accepts anything that fits by size', () => {
  const untyped: Slot = { id: 'u', size: 2 }
  expect(fits(beam, untyped)).toBe(true)
  expect(fits({ id: 'x', size: 2 }, untyped)).toBe(true) // no type at all
})

test('a typed slot refuses an untyped fitting, and says why', () => {
  const bare: Fitting = { id: 'scrap', size: 1 }
  expect(fits(bare, SLOTS[3])).toBe(false)
  expect(refusal(bare, SLOTS[3])).toMatch(/no type/)
})

// Rule 2: every refusal names its cause.
test('fit refuses rather than silently doing nothing', () => {
  const r = fit({}, SLOTS, heavy, 'light-a')
  expect(r.ok).toBe(false)
  if (!r.ok) expect(r.reason).toBeTruthy()

  const missing = fit({}, SLOTS, light, 'nonexistent')
  expect(missing.ok).toBe(false)
  if (!missing.ok) expect(missing.reason).toMatch(/no mount called/)
})

test('a slot holds one thing at a time', () => {
  const first = fit({}, SLOTS, light, 'light-a')
  expect(first.ok).toBe(true)
  if (!first.ok) return
  const second = fit(first.loadout, SLOTS, { id: 'other', size: 1, type: 'kinetic' }, 'light-a')
  expect(second.ok).toBe(false)
  if (!second.ok) expect(second.reason).toMatch(/already holds autocannon/)
})

test('unfit clears a slot and is a no-op on an empty one', () => {
  const r = fit({}, SLOTS, light, 'light-a')
  if (!r.ok) throw new Error('setup')
  expect(isEmpty(r.loadout, 'light-a')).toBe(false)
  const cleared = unfit(r.loadout, 'light-a')
  expect(isEmpty(cleared, 'light-a')).toBe(true)
  expect(unfit(cleared, 'light-a')).toBe(cleared) // same reference, nothing happened
})

// The reason autoFit sorts smallest-first.
test('autoFit takes the TIGHTEST slot, saving the big one for something big', () => {
  const r = autoFit({}, SLOTS, light)
  expect(r.ok).toBe(true)
  if (!r.ok) return
  expect(r.loadout).toEqual({ 'light-a': 'autocannon' })
  // The heavy mount is still free for the heavy gun found two rooms later.
  const then = autoFit(r.loadout, SLOTS, heavy)
  expect(then.ok).toBe(true)
  if (then.ok) expect(then.loadout.heavy).toBe('siege-lance')
})

test('autoFit distinguishes "no room left" from "nothing aboard could ever mount this"', () => {
  const full: Loadout = { 'light-a': 'x', 'light-b': 'y', heavy: 'z', turret: 'w' }
  const noRoom = autoFit(full, SLOTS, light)
  expect(noRoom.ok).toBe(false)
  if (!noRoom.ok) expect(noRoom.reason).toMatch(/no free mount/)

  const colossal: Fitting = { id: 'spinal-gun', size: 9, type: 'kinetic' }
  const never = autoFit({}, SLOTS, colossal)
  expect(never.ok).toBe(false)
  if (!never.ok) expect(never.reason).toMatch(/nothing aboard mounts/)
})

test('slotsFor lists every legal home, smallest first', () => {
  expect(slotsFor({}, SLOTS, light).map((s) => s.id)).toEqual(['light-a', 'light-b', 'turret', 'heavy'])
  expect(slotsFor({}, SLOTS, heavy).map((s) => s.id)).toEqual(['heavy'])
})

test('usage and emptySlots drive the "3 / 4 hardpoints" readout', () => {
  const r = autoFit({}, SLOTS, light)
  if (!r.ok) throw new Error('setup')
  expect(usage(r.loadout, SLOTS)).toEqual({ used: 1, total: 4 })
  expect(emptySlots(r.loadout, SLOTS).map((s) => s.id)).toEqual(['light-b', 'heavy', 'turret'])
})

// Rule 1 has a cost; this is what makes it visible instead of a silent trap.
test('wastedCapacity surfaces the price of bolting a small gun to a big mount', () => {
  const loadout: Loadout = { heavy: 'autocannon' }
  expect(wastedCapacity(loadout, SLOTS, [light])).toBe(2) // size 3 mount, size 1 gun
  expect(wastedCapacity({ 'light-a': 'autocannon' }, SLOTS, [light])).toBe(0)
  expect(wastedCapacity({}, SLOTS, [light])).toBe(0)
})

test('sizesAvailable tells a shop what stock is worth offering', () => {
  expect(sizesAvailable(SLOTS)).toEqual([1, 2, 3])
})

test('installed lists what is fitted, in slot order', () => {
  const loadout: Loadout = { heavy: 'siege-lance', 'light-a': 'autocannon' }
  expect(installed(loadout, SLOTS)).toEqual(['autocannon', 'siege-lance'])
})

// The generalisation claim, exercised rather than asserted.
test('the same seed serves spell slots — a 3rd-level spell needs a 3rd-level slot', () => {
  const firebolt: Fitting = { id: 'firebolt', size: 1 }
  const meteor: Fitting = { id: 'meteor', size: 3 }
  expect(autoFit({}, SPELL_SLOTS, meteor).ok).toBe(true)
  const prepared = autoFit({}, SPELL_SLOTS, firebolt)
  expect(prepared.ok).toBe(true)
  if (prepared.ok) expect(prepared.loadout).toEqual({ 'lvl1-a': 'firebolt' }) // not the lvl3 slot
  // Upcasting a cantrip into a high slot is legal, and the waste is reported.
  const upcast = fit({}, SPELL_SLOTS, firebolt, 'lvl3')
  expect(upcast.ok).toBe(true)
  if (upcast.ok) expect(wastedCapacity(upcast.loadout, SPELL_SLOTS, [firebolt])).toBe(2)
})

test('nothing mutates its input', () => {
  const loadout: Loadout = { 'light-a': 'autocannon' }
  const snapshot = JSON.stringify(loadout)
  fit(loadout, SLOTS, heavy, 'heavy')
  unfit(loadout, 'light-a')
  autoFit(loadout, SLOTS, beam)
  expect(JSON.stringify(loadout)).toBe(snapshot)
})
