/** Milliseconds in one day. */
export const dayMs = 86400000
// Monday 00:00 UTC. Retain the original period id while a run is in progress.
export function rotation<T>(
  pool: readonly T[],
  now: number,
  period = 7 * dayMs,
  epoch = -3 * dayMs,
) {
  if (
    !pool.length ||
    ![now, period, epoch].every(Number.isSafeInteger) ||
    period < 1
  )
    throw Error('Invalid schedule')
  const id = Math.floor((now - epoch) / period)
  const start = epoch + id * period
  const index = ((id % pool.length) + pool.length) % pool.length
  return { id, index, item: pool[index], start, end: start + period }
}
/** Returns the leaderboard of each player's best score, highest first, optionally limited to friends. */
export function standings<T extends { player: string; score: number }>(
  rows: readonly T[],
  limit = 20,
  friends?: readonly string[],
) {
  if (!Number.isSafeInteger(limit) || limit < 1) throw Error('Invalid limit')
  const best = new Map<string, T>()
  for (const row of rows) {
    if (!row.player || !Number.isSafeInteger(row.score) || row.score < 0)
      throw Error('Invalid result')
    if (friends && !friends.includes(row.player)) continue
    if ((best.get(row.player)?.score ?? -1) < row.score)
      best.set(row.player, row)
  }
  return [...best.values()]
    .sort((a, b) => b.score - a.score || a.player.localeCompare(b.player))
    .slice(0, limit)
}
