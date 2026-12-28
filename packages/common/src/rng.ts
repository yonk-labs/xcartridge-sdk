// Seeded RNG (mulberry32): a deterministic `() => number` in [0,1). Create it once and inject it
// into every function that takes an rng (pack opening, combat variance, match sims, AI softmax).
// Same seed gives an identical run, so replays are safe.

export type Rng = () => number

/** Snapshot state can be passed back as the seed to resume the next draw. */
export const makeRng = (seed: number): Rng & { state(): number } => {
  let a = seed >>> 0
  const next = () => {
    a = (a + 0x6d2b79f5) | 0
    let t = Math.imul(a ^ (a >>> 15), 1 | a)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
  return Object.assign(next, { state: () => a >>> 0 })
}

/** A separate stream for each purpose, such as `streamRng(seed, 'loot', day)`. Drawing more from one
 * stream, or adding a new one, never changes the others. Changing a list still changes what is
 * picked from it, so version the content behind shared seeds. Throws on a missing label, because every
 * missing one would give the same stream. */
export const streamRng = (seed: number, ...labels: (string | number)[]) => {
  for (const label of labels) if (typeof label !== 'string' && !Number.isFinite(label)) throw Error('Invalid stream label: ' + label)
  const text = JSON.stringify([seed, ...labels])
  let h = 2166136261
  for (let i = 0; i < text.length; i++) h = Math.imul(h ^ text.charCodeAt(i), 16777619)
  return makeRng(h)
}

/** Integer in [lo, hi] inclusive. */
export const randInt = (rng: Rng, lo: number, hi: number): number => lo + Math.floor(rng() * (hi - lo + 1))

/** True with probability p. */
export const chance = (rng: Rng, p: number): boolean => rng() < p

/** A uniform element from a non-empty array. */
export const pick = <T>(rng: Rng, arr: T[]): T => arr[Math.floor(rng() * arr.length)]

/** A shuffled COPY (Fisher–Yates). Deterministic for a given rng. */
export const shuffle = <T>(rng: Rng, arr: T[]): T[] => {
  const out = [...arr]
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1))
    ;[out[i], out[j]] = [out[j], out[i]]
  }
  return out
}
