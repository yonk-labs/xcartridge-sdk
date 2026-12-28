// Presentation-only RNG and jitter helpers.
//
// The sim is pure and deterministic, and its only randomness source is its own RNG state.
// Presentation code (decorative terrain offsets, ambient animation, fog jitter, palette picks) must
// not call the sim RNG: that would change sim replays and leak gameplay randomness into drawing.
//
// `createPresentRng` returns a fresh mulberry32 ([0, 1)) generator bound to a presentation seed.
// `hash01`, `jitter` and `pickFrom` are pure helpers that never advance the sim.
//
// Every function is pure and this file imports nothing.

/** A presentation RNG: returns a number in `[0, 1)` each call. */
export type PresentRng = () => number

/** mulberry32 — small, fast, deterministic, NOT crypto-secure. Same shape as the
 *  sim RNG but explicitly decoupled: a present-rng instance must never be passed
 *  into a sim function. */
export const createPresentRng = (seed: number): PresentRng => {
  let s = (seed >>> 0) || 1
  return () => {
    s = (s + 0x6d2b79f5) | 0
    let t = s
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

/** Stable string→[0, 1) hash. Never advances any RNG; safe to call from
 *  presentation code without seeding anything. */
export const hash01 = (key: string): number => {
  let h = 2166136261
  for (let i = 0; i < key.length; i++) {
    h ^= key.charCodeAt(i)
    h = Math.imul(h, 16777619)
  }
  return ((h >>> 0) % 1000003) / 1000003
}

/** Symmetric jitter around `value` by `amount`, using the supplied present-rng.
 *  Output lies in `[value - amount, value + amount]`. `amount <= 0` → no-op. */
export const jitter = (value: number, amount: number, rng: PresentRng): number => {
  if (amount <= 0) return value
  return value + (rng() * 2 - 1) * amount
}

/**
 * Deterministic pick from a list keyed by `key`: same key and list give the same item. An empty
 * list throws.
 */
export const pickFrom = <T>(items: readonly T[], key: string): T => {
  if (items.length === 0) throw new Error('pickFrom: empty list')
  if (items.length === 1) return items[0]!
  return items[Math.floor(hash01(key) * items.length)]!
}

/** Round `value` to a presentation-friendly multiple of `step`. Convenience for
 *  snapping decorative offsets to a pixel grid. `step <= 0` → no-op. */
export const snap = (value: number, step: number): number => {
  if (step <= 0) return value
  return Math.round(value / step) * step
}
