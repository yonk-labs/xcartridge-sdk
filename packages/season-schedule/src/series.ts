export type SeriesGame = { id: string; number: number; home: string; away: string }
export type PlayoffSeries = {
  id: string; higherSeed: string; lowerSeed: string; bestOf: number
  homePattern: ('higher' | 'lower')[]
  results: { gameId: string; winner: string }[]
  wins: Record<string, number>; winner: string | null
}

/** Creates a best-of playoff series with its home-field pattern. */
export function createSeries(id: string, higherSeed: string, lowerSeed: string, options: { bestOf: number; homePattern?: ('higher' | 'lower')[] }): PlayoffSeries {
  const n = options.bestOf
  if (!id || !higherSeed || !lowerSeed || higherSeed === lowerSeed || !Number.isSafeInteger(n) || n < 1 || n % 2 !== 1) throw new Error('Invalid best-of series')
  // Familiar 2-2-1-1-1 for seven; alternate (higher starts) for other sizes.
  const pattern = options.homePattern ?? (n === 7 ? ['higher', 'higher', 'lower', 'lower', 'higher', 'lower', 'higher'] : Array.from({ length: n }, (_, i) => i % 2 ? 'lower' : 'higher'))
  if (pattern.length !== n || pattern.some(p => p !== 'higher' && p !== 'lower')) throw new Error('Home pattern must cover every possible game')
  return { id, higherSeed, lowerSeed, bestOf: n, homePattern: [...pattern] as ('higher' | 'lower')[], results: [], wins: { [higherSeed]: 0, [lowerSeed]: 0 }, winner: null }
}

/** Returns the next game of a series, or null once it is won. */
export function nextSeriesGame(series: PlayoffSeries): SeriesGame | null {
  if (series.winner) return null
  const higher = series.homePattern[series.results.length] === 'higher'
  return { id: `${series.id}:${series.results.length + 1}`, number: series.results.length + 1, home: higher ? series.higherSeed : series.lowerSeed, away: higher ? series.lowerSeed : series.higherSeed }
}

/** Records a result and returns the updated series, or why the result was refused. */
export function recordSeriesGame(series: PlayoffSeries, expectedGameId: string, winner: string): { ok: true; value: PlayoffSeries } | { ok: false; reason: 'SERIES COMPLETE' | 'STALE SERIES GAME' | 'INVALID WINNER' } {
  const game = nextSeriesGame(series)
  if (!game) return { ok: false, reason: 'SERIES COMPLETE' }
  if (game.id !== expectedGameId) return { ok: false, reason: 'STALE SERIES GAME' }
  if (winner !== game.home && winner !== game.away) return { ok: false, reason: 'INVALID WINNER' }
  const next = structuredClone(series)
  next.results.push({ gameId: game.id, winner }); next.wins[winner]++
  if (next.wins[winner] >= (next.bestOf + 1) / 2) next.winner = winner
  return { ok: true, value: next }
}
