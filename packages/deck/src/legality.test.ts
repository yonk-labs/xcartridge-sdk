import { describe, expect, it } from 'vitest'
import { validateDeck } from './legality.js'

describe('validateDeck', () => {
  it('accepts a legal deck', () => {
    expect(validateDeck(['a', 'b', 'c'], { minSize: 3, maxSize: 5, maxCopies: 2 })).toEqual({ valid: true, errors: [] })
  })
  it('flags size violations', () => {
    expect(validateDeck(['a'], { minSize: 2 }).valid).toBe(false)
    expect(validateDeck(['a', 'b', 'c'], { maxSize: 2 }).valid).toBe(false)
  })
  it('flags too many copies, naming the card', () => {
    const r = validateDeck(['a', 'a', 'a', 'b'], { maxCopies: 2 })
    expect(r.valid).toBe(false)
    expect(r.errors.join()).toContain('"a"')
  })
  it('no rules → always valid', () => {
    expect(validateDeck(['a', 'a', 'a'], {}).valid).toBe(true)
  })
})
