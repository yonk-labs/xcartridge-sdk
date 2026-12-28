/**
 * Calculate the unbanked increments within ONE continuing run. Both snapshots must include the same
 * monotone counters. Save the returned checkpoint and the credited totals in the same transaction.
 */
export function settleCounters<K extends string>(
  previous: Readonly<Record<K, number>> | null,
  current: Readonly<Record<K, number>>,
) {
  const keys = Object.keys(current) as K[]
  if (!keys.length || (previous && Object.keys(previous).length !== keys.length))
    throw new Error('Expected a consistent set of run counters')
  const delta: Record<K, number> = { ...current }
  for (const key of keys) {
    const before = previous === null ? 0 : previous[key]
    const after = current[key]
    if (!Number.isSafeInteger(before) || before < 0 || !Number.isSafeInteger(after) || after < before)
      throw new Error('Invalid or decreasing run counter: ' + key)
    delta[key] = after - before
  }
  return { delta, checkpoint: { ...current } }
}
