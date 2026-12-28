// Single-elimination playoff bracket with standard seeding (1 and 2 can only
// meet in the final) and free byes for non-power-of-2 fields.
// Single elimination only; double-elim/losers-bracket is the upgrade path
// if you need it.

export type BracketMatch = {
  round: number
  slot: number
  home: string | null
  away: string | null
  winner: string | null
}

/** Standard bracket order for a power-of-2 size: positions for seed indices (0-based). */
const seedOrder = (size: number): number[] => {
  let order = [0]
  while (order.length < size) {
    const n = order.length * 2
    order = order.flatMap(x => [x, n - 1 - x])
  }
  return order
}

/** Returns the matches of a seeded single-elimination bracket with byes already advanced. */
export const buildBracket = (seeds: string[]): BracketMatch[] => {
  if (seeds.length < 2) throw new Error('buildBracket: need at least 2 seeds')
  if (new Set(seeds).size !== seeds.length) throw new Error('buildBracket: duplicate seeds')
  let size = 1
  while (size < seeds.length) size *= 2
  const rounds = Math.log2(size)
  const matches: BracketMatch[] = []
  for (let r = 0; r < rounds; r++) {
    for (let s = 0; s < size / 2 ** (r + 1); s++) matches.push({ round: r, slot: s, home: null, away: null, winner: null })
  }
  const at = (r: number, s: number): BracketMatch => matches.find(m => m.round === r && m.slot === s)!
  // place seeds into round 0 by standard order; index >= seeds.length = bye
  const order = seedOrder(size)
  for (let pos = 0; pos < size; pos++) {
    const seed = order[pos] < seeds.length ? seeds[order[pos]] : null
    const m = at(0, pos >> 1)
    if (pos % 2 === 0) m.home = seed
    else m.away = seed
  }
  // resolve byes: sole participant advances, the round-0 match disappears
  const resolved: BracketMatch[] = []
  for (const m of matches) {
    if (m.round !== 0) {
      resolved.push(m)
      continue
    }
    const sole = m.home && !m.away ? m.home : m.away && !m.home ? m.away : null
    if (!sole) {
      if (m.home || m.away) resolved.push(m)
      continue // fully empty round-0 slot (can't happen with size >= seeds.length >= 2)
    }
    const parent = at(1, m.slot >> 1)
    if (m.slot % 2 === 0) parent.home = sole
    else parent.away = sole
  }
  return resolved
}

/** Record a result; the winner advances to (round+1, slot>>1). Immutable. */
export const reportWinner = (bracket: BracketMatch[], round: number, slot: number, winner: string): BracketMatch[] => {
  const match = bracket.find(m => m.round === round && m.slot === slot)
  if (!match) throw new Error(`reportWinner: no match at round ${round} slot ${slot}`)
  if (winner !== match.home && winner !== match.away) throw new Error(`reportWinner: "${winner}" is not in this match`)
  return bracket.map(m => {
    if (m === match) return { ...m, winner }
    if (m.round === round + 1 && m.slot === slot >> 1) {
      return slot % 2 === 0 ? { ...m, home: winner } : { ...m, away: winner }
    }
    return m
  })
}

/** The final's winner, or null while the bracket is unfinished. */
export const championOf = (bracket: BracketMatch[]): string | null => {
  const last = Math.max(...bracket.map(m => m.round))
  return bracket.find(m => m.round === last)?.winner ?? null
}
