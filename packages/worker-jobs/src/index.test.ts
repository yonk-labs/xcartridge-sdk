import { expect, test } from 'vitest'
import { latestJob } from './index'

test('only the newest request can settle and only once', () => {
  const gate = latestJob()
  const first = gate.start(5)
  const second = gate.start(5)
  expect(gate.accept(first, 5)).toBe(false)
  expect(gate.accept(structuredClone(second), 5)).toBe(true)
  expect(gate.accept(second, 5)).toBe(false)
})

test('edits, cancellation and reset invalidate late replies', () => {
  const gate = latestJob()
  expect(gate.accept(gate.start(4), 5)).toBe(false)
  const cancelled = gate.start(5)
  gate.cancel()
  expect(gate.accept(cancelled, 5)).toBe(false)
  const current = gate.start(5)
  expect(gate.accept(cancelled, 5)).toBe(false)
  expect(gate.accept({ ...current, revision: 3 }, 3)).toBe(false)
})
