// Standings: fold match results into a sorted league table. Configurable points and ordered
// tiebreakers, with id ascending as the final fallback so output is fully deterministic.

export type MatchResult = { home: string; away: string; homeScore: number; awayScore: number }
export type StandingRow = {
  id: string
  played: number
  wins: number
  draws: number
  losses: number
  scored: number
  conceded: number
  points: number
  /** trailing consecutive wins (+n) or losses (−n); 0 after a draw or no games. */
  streak: number
}
export type Tiebreaker = 'headToHead' | 'differential' | 'scored'
export type TableOpts = {
  points?: { win: number; draw: number; loss: number }
  tiebreakers?: Tiebreaker[]
}

const emptyRow = (id: string): StandingRow =>
  ({ id, played: 0, wins: 0, draws: 0, losses: 0, scored: 0, conceded: 0, points: 0, streak: 0 })

const fold = (participants: string[], results: MatchResult[], pts: { win: number; draw: number; loss: number }): Map<string, StandingRow> => {
  const rows = new Map(participants.map(id => [id, emptyRow(id)]))
  for (const r of results) {
    const home = rows.get(r.home)
    const away = rows.get(r.away)
    if (!home || !away) throw new Error(`standings: result names unknown participant "${!home ? r.home : r.away}"`)
    home.played++
    away.played++
    home.scored += r.homeScore
    home.conceded += r.awayScore
    away.scored += r.awayScore
    away.conceded += r.homeScore
    const homeWon = r.homeScore > r.awayScore
    const draw = r.homeScore === r.awayScore
    if (draw) {
      home.draws++
      away.draws++
      home.points += pts.draw
      away.points += pts.draw
      home.streak = 0
      away.streak = 0
    } else {
      const [w, l] = homeWon ? [home, away] : [away, home]
      w.wins++
      l.losses++
      w.points += pts.win
      l.points += pts.loss
      w.streak = w.streak > 0 ? w.streak + 1 : 1
      l.streak = l.streak < 0 ? l.streak - 1 : -1
    }
  }
  return rows
}

/** Returns the league table sorted by points and tiebreakers. */
export const table = (participants: string[], results: MatchResult[], opts: TableOpts = {}): StandingRow[] => {
  if (new Set(participants).size !== participants.length) throw new Error('standings: duplicate participant ids')
  const pts = opts.points ?? { win: 3, draw: 1, loss: 0 }
  const breakers = opts.tiebreakers ?? ['differential', 'scored']
  const rows = [...fold(participants, results, pts).values()]

  // head-to-head: points among the group tied on points, computed on demand
  const h2hPoints = (group: Set<string>): Map<string, number> => {
    const sub = results.filter(r => group.has(r.home) && group.has(r.away))
    const m = fold([...group], sub, pts)
    return new Map([...m.entries()].map(([id, row]) => [id, row.points]))
  }

  const compare = (a: StandingRow, b: StandingRow): number => {
    if (b.points !== a.points) return b.points - a.points
    for (const t of breakers) {
      if (t === 'differential') {
        const d = b.scored - b.conceded - (a.scored - a.conceded)
        if (d !== 0) return d
      } else if (t === 'scored') {
        if (b.scored !== a.scored) return b.scored - a.scored
      } else {
        const group = new Set(rows.filter(r => r.points === a.points).map(r => r.id))
        const h2h = h2hPoints(group)
        const d = (h2h.get(b.id) ?? 0) - (h2h.get(a.id) ?? 0)
        if (d !== 0) return d
      }
    }
    return a.id < b.id ? -1 : a.id > b.id ? 1 : 0
  }
  return rows.sort(compare)
}
