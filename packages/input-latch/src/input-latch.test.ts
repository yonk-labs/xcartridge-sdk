// Tests for the three ways a tap gets lost in a fixed-rate sim: a tap between ticks, an unlatched
// direction, and a tap wiped during a batch. Each title names the failure and each body reproduces
// it.

import { describe, it, expect } from 'vitest'
import { TapLatch, ACTION_LATCH } from './input-latch.js'

const latch = () => new TapLatch(ACTION_LATCH)

describe('sub-tick capture', () => {
  it('a tap landing BETWEEN ticks is not lost: it fires on the next tick', () => {
    const l = latch()
    // Tick 1 runs with no input...
    expect(l.flush()).toMatchObject({ button: null, move: [] })
    // ...then a press+release arrives entirely inside the tick interval. A
    // polled read would see "not held" at both tick boundaries and lose it.
    // The event-path latch keeps it.
    l.tap('attack')
    expect(l.flush()).toMatchObject({ button: 'attack', move: [] })
    // ...for exactly one tick: one tap is one tick of action, then spent.
    expect(l.flush()).toMatchObject({ button: null, move: [] })
  })

  it('direction taps latch too, not just buttons', () => {
    const l = latch()
    l.tap('up')
    expect(l.flush()).toMatchObject({ button: null, move: ['up'] })
    expect(l.flush().move).toEqual([])
  })
})

describe('mid-batch safety', () => {
  it('a mid-batch wipe cannot drop already-latched priority actions', () => {
    const l = latch()
    l.tap('capture')
    l.tap('attack')
    const batch = l.beginBatch() // snapshot at batch start
    l.clear() // a wipe that would drop queued input
    expect(batch.flush()).toMatchObject({ button: 'capture', move: [] })
  })

  it('a tap arriving DURING the batch is seen by the next batch, not wiped', () => {
    const l = latch()
    l.tap('attack')
    const batch1 = l.beginBatch()
    // A handler reacting to a signal taps mid-batch.
    l.tap('ability')
    expect(batch1.flush().button).toBe('attack') // batch 1 sees only its snapshot
    const batch2 = l.beginBatch()
    expect(batch2.flush().button).toBe('ability') // the mid-batch tap survived
  })

  it('a snapshot flushes once: every batch step sees the same single tick', () => {
    const l = latch()
    l.tap('drink')
    const batch = l.beginBatch()
    expect(batch.flush().button).toBe('drink')
    expect(batch.flush()).toMatchObject({ button: null, move: [] }) // steps 2..n: spent
  })
})

describe('quantization rules', () => {
  it('opposing keys (left+right) cancel', () => {
    const l = latch()
    l.tap('left')
    l.tap('right')
    expect(l.flush().move).toEqual([])
    // Same for held state: both down = no move; lift one and the other drives.
    l.setHeld('left', true)
    l.setHeld('right', true)
    expect(l.flush().move).toEqual([])
    l.setHeld('right', false)
    expect(l.flush().move).toEqual(['left'])
  })

  it('attack+drink on the same tick commits only the higher-priority action', () => {
    const l = latch()
    l.tap('drink')
    l.tap('attack')
    expect(l.flush()).toMatchObject({ button: 'attack', move: [] })
    // The shadowed tap is SPENT, not deferred — one button per tick, period.
    expect(l.flush().button).toBeNull()
  })

  it('priority order end to end: capture > ability > attack > drink', () => {
    const l = latch()
    l.tap('drink')
    l.tap('attack')
    l.tap('ability')
    l.tap('capture')
    expect(l.flush().button).toBe('capture')
    // Held buttons compete with taps under the same priority.
    l.setHeld('drink', true)
    l.tap('ability')
    expect(l.flush().button).toBe('ability')
    expect(l.flush().button).toBe('drink') // held persists after taps spend
  })
})

describe('wipes', () => {
  it('clear() wipes pending taps but leaves held state; reset() wipes both', () => {
    const l = latch()
    l.tap('attack')
    l.setHeld('up', true)
    l.clear()
    expect(l.flush()).toMatchObject({ button: null, move: ['up'] })
    l.reset()
    expect(l.flush()).toMatchObject({ button: null, move: [] })
  })

  it('lists a press once, however long it is held and whichever button wins', () => {
    const l = new TapLatch({ priority: ['fire', 'enter'] })
    l.setHeld('fire', true)
    l.tap('fire')
    expect(l.flush().pressed).toEqual(['fire'])
    l.tap('enter')
    // The held button still wins the tick, so only `pressed` shows the new one.
    expect(l.flush()).toEqual({ button: 'fire', move: [], pressed: ['enter'] })
    expect(l.flush().pressed).toEqual([])
    l.tap('enter')
    const batch = l.beginBatch()
    expect(batch.flush().pressed).toEqual(['enter'])
    expect(batch.flush().pressed).toEqual([])
  })
})
