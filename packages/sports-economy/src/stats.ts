// Stat accumulation — per-player per-season counting stats, rolled up to
// league leaders, award races, and career/all-time records. Pure folds over
// plain records; ties break by player id ascending (determinism).

/** Counting stats for one player: { points: 812, rebounds: 240, … }. */
export type CountingStats = Record<string, number>

/** playerId → counting stats, for one season or a whole career. */
export type StatBook = Record<string, CountingStats>

/** Returns an empty stat book. */
export const emptyBook = (): StatBook => ({})

/** Fold one game line into the season book. Returns a NEW book. */
export const addGameStats = (book: StatBook, playerId: string, game: CountingStats): StatBook => {
  const cur = book[playerId] ?? {}
  const next: CountingStats = { ...cur }
  for (const [k, v] of Object.entries(game)) next[k] = (cur[k] ?? 0) + v
  return { ...book, [playerId]: next }
}

export type LeaderEntry = { playerId: string; value: number; rank: number }

/** Top-N by a counting stat, ties broken by id ascending. rank is 1-based. */
export const leagueLeaders = (book: StatBook, stat: string, n = 10): LeaderEntry[] =>
  Object.entries(book)
    .map(([playerId, s]) => ({ playerId, value: s[stat] ?? 0 }))
    .sort((a, b) => b.value - a.value || (a.playerId < b.playerId ? -1 : 1))
    .slice(0, n)
    .map((e, i) => ({ ...e, rank: i + 1 }))

export type AwardStanding = { award: string; stat: string; leader: LeaderEntry | null; race: LeaderEntry[] }

/**
 * Award races: each award keyed to one counting stat (e.g. { mvp: 'points',
 * dpoy: 'steals' }). Returns the current leader + top-`depth` race per award,
 * in the input's key order.
 */
export const awardRaces = (book: StatBook, awards: Record<string, string>, depth = 3): AwardStanding[] =>
  Object.entries(awards).map(([award, stat]) => {
    const race = leagueLeaders(book, stat, depth)
    return { award, stat, leader: race[0] ?? null, race }
  })

/** Fold a finished season into career totals. Returns a NEW career book. */
export const mergeSeason = (career: StatBook, season: StatBook): StatBook => {
  let out = { ...career }
  for (const [playerId, stats] of Object.entries(season)) out = addGameStats(out, playerId, stats)
  return out
}

/** All-time record holder for a stat: the career max, or null on an empty book. */
export const recordHolder = (career: StatBook, stat: string): LeaderEntry | null =>
  leagueLeaders(career, stat, 1)[0] ?? null
