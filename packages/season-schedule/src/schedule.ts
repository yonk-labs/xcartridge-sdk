// buildSchedule: expand pairs into oriented games, shuffle (if rng), then pack greedily into
// rounds. Greedy, so the round count is not provably minimal. Byes fall out of packing.

import { type Fixture, type MeetingCountFn } from './types.js'

type Game = { home: string; away: string }

/** Returns fixtures for every pair, the requested number of times, packed into rounds with balanced home and away. */
export const buildSchedule = (
  participantIds: string[],
  meetingsPerPair: MeetingCountFn,
  opts?: { rng?: () => number }
): Fixture[] => {
  if (new Set(participantIds).size !== participantIds.length) {
    throw new Error('buildSchedule: duplicate participant ids')
  }
  const rng = opts?.rng

  // 1. Expand and orient. Even portions split exactly. The odd leftover's home side goes to the team
  // with the lower home minus away differential (not the raw home count, which can leave the split
  // unbalanced), with rng breaking exact ties.
  const diff = new Map<string, number>()
  const games: Game[] = []
  for (let i = 0; i < participantIds.length; i++) {
    for (let j = i + 1; j < participantIds.length; j++) {
      const a = participantIds[i]
      const b = participantIds[j]
      const count = meetingsPerPair(a, b)
      if (!Number.isInteger(count) || count < 0) {
        throw new Error(`buildSchedule: meetingsPerPair("${a}", "${b}") must return a non-negative integer, got ${count}`)
      }
      const half = Math.floor(count / 2)
      for (let k = 0; k < half; k++) {
        games.push({ home: a, away: b }, { home: b, away: a })
      }
      if (count % 2 === 1) {
        const da = diff.get(a) ?? 0
        const db = diff.get(b) ?? 0
        const home = da < db ? a : db < da ? b : rng && rng() < 0.5 ? b : a
        const away = home === a ? b : a
        games.push({ home, away })
        diff.set(home, (diff.get(home) ?? 0) + 1)
        diff.set(away, (diff.get(away) ?? 0) - 1)
      }
    }
  }

  // 2. Shuffle (Fisher–Yates) only when an rng is injected; otherwise the
  // deterministic expansion order stands.
  if (rng) {
    for (let i = games.length - 1; i > 0; i--) {
      const j = Math.floor(rng() * (i + 1))
      ;[games[i], games[j]] = [games[j], games[i]]
    }
  }

  // 3. Pack rounds greedily. Each pass places every game whose two sides are
  // still free this round; a fresh round always accepts at least the first
  // remaining game, so this terminates. Unplaced participants = byes.
  const fixtures: Fixture[] = []
  let remaining = games
  for (let round = 0; remaining.length > 0; round++) {
    const busy = new Set<string>()
    const carried: Game[] = []
    for (const g of remaining) {
      if (busy.has(g.home) || busy.has(g.away)) {
        carried.push(g)
      } else {
        busy.add(g.home)
        busy.add(g.away)
        fixtures.push({ round, home: g.home, away: g.away })
      }
    }
    remaining = carried
  }
  return fixtures
}
