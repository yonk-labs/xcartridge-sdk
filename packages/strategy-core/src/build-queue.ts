// BuildQueue — turns-to-complete production. Each item has remaining/total
// work. `tick` spends a per-turn production budget down the queue, completing
// whatever finishes. Cancel-refunds via ledger.refund (not duplicated here).

// A production queue that spends a budget each turn and returns finished items.
export type QueueItem<T> = { item: T; left: number; total: number }

export const enqueue = <T>(q: QueueItem<T>[], item: T, turns: number): QueueItem<T>[] =>
  [...q, { item, left: turns, total: turns }]

/** Remove the queued item at `index` (immutable). Out-of-range index → the queue
 *  unchanged (same reference), so a stray UI index can't corrupt the queue. Refund of
 *  the cancelled item's spent work is the caller's job via `ledger.refund` — a queue
 *  doesn't know your economy. */
export const cancelAt = <T>(q: QueueItem<T>[], index: number): QueueItem<T>[] =>
  index < 0 || index >= q.length ? q : q.filter((_, i) => i !== index)

/** Move the item at `from` to position `to` (immutable), carrying its left/total state.
 *  Out-of-range or `from === to` → the queue unchanged (same reference). The queue still
 *  ticks front-first, so reordering re-prioritizes production. */
export const reorder = <T>(q: QueueItem<T>[], from: number, to: number): QueueItem<T>[] => {
  if (from < 0 || from >= q.length || to < 0 || to >= q.length || from === to) return q
  const copy = q.map((x) => ({ ...x }))
  const [moved] = copy.splice(from, 1)
  copy.splice(to, 0, moved)
  return copy
}

/**
 * Spend `speed` units of production across the queue, front to back.
 * Returns the new queue and any items completed this tick (in order).
 */
export const tick = <T>(q: QueueItem<T>[], speed = 1): { queue: QueueItem<T>[]; done: T[] } => {
  let queue = q.map(x => ({ ...x }))
  const done: T[] = []
  let budget = speed
  while (budget > 0 && queue.length > 0) {
    const head = queue[0]
    if (head.left <= budget) {
      budget -= head.left
      done.push(head.item)
      queue = queue.slice(1)
    } else {
      head.left -= budget
      budget = 0
    }
  }
  return { queue, done }
}
