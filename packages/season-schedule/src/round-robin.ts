import type { Fixture } from './types.js'

/** Circle method: N−1 rounds for even fields, N for odd fields. Later legs
 * mirror venues. Use buildSchedule instead for arbitrary pair meeting counts. */
export function roundRobin(teams: readonly string[], options: { legs?: number; rng?: () => number } = {}): Fixture[] {
  const legs = options.legs ?? 1
  if (!Number.isSafeInteger(legs) || legs < 1) throw new Error('Round robin legs must be a positive integer')
  if (teams.some(t => !t) || new Set(teams).size !== teams.length) throw new Error('Duplicate or empty participant IDs')
  if (teams.length < 2) return []
  const ring: (string | null)[] = [...teams]
  if (options.rng) for (let i = ring.length - 1; i > 0; i--) {
    const j = Math.floor(options.rng() * (i + 1))
    ;[ring[i], ring[j]] = [ring[j], ring[i]]
  }
  // For odd fields keep the bye fixed; rotating a bye skews single-leg venues.
  if (ring.length % 2) ring.unshift(null)
  const base: Fixture[] = [], rounds = ring.length - 1
  for (let round = 0; round < rounds; round++) {
    for (let i = 0; i < ring.length / 2; i++) {
      const a = ring[i], b = ring[ring.length - 1 - i]
      if (a === null || b === null) continue
      const reverse = i === 0 ? round % 2 === 1 : i % 2 === 1
      base.push({ round, home: reverse ? b : a, away: reverse ? a : b })
    }
    ring.splice(1, 0, ring.pop()!)
  }
  return Array.from({ length: legs }, (_, leg) => base.map(f => ({ round: f.round + leg * rounds, home: leg % 2 ? f.away : f.home, away: leg % 2 ? f.home : f.away }))).flat()
}
