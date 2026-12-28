// Pathfinding: weighted reachability (Dijkstra). It behaves as BFS when every step costs 1, so the
// same function serves uniform movement and weighted terrain. You supply neighbors, per-step
// moveCost (return Infinity for impassable) and a key function. Cell-agnostic: works on hexes,
// squares or any graph.
//
// The frontier is a sorted array, O(n log n) per pop. That is fine for tactical maps with hundreds
// of cells; use a binary heap for thousands.

export type Reach<C> = Map<string, { cost: number; cell: C; prev: string | null }>

export type ReachOpts<C> = {
  /** Zone-of-control: entering a cell where this returns true ends movement —
   * the cell is in the result (a valid destination) but never expanded from.
   * The start cell is exempt (you may leave a ZoC you begin in). */
  stops?: (cell: C) => boolean
}

/** Returns every cell reachable within the movement budget, with its cost and previous step. */
export const reachable = <C>(
  start: C,
  budget: number,
  neighbors: (c: C) => C[],
  moveCost: (from: C, to: C) => number,
  keyOf: (c: C) => string,
  opts: ReachOpts<C> = {},
): Reach<C> => {
  const startKey = keyOf(start)
  const out: Reach<C> = new Map()
  out.set(startKey, { cost: 0, cell: start, prev: null })
  const frontier: { c: C; cost: number }[] = [{ c: start, cost: 0 }]
  while (frontier.length) {
    frontier.sort((a, b) => a.cost - b.cost)
    const cur = frontier.shift()!
    const curKey = keyOf(cur.c)
    if (cur.cost > (out.get(curKey)?.cost ?? Infinity)) continue
    if (curKey !== startKey && opts.stops?.(cur.c)) continue // ZoC: entered, movement ends here
    for (const n of neighbors(cur.c)) {
      const step = moveCost(cur.c, n)
      if (!isFinite(step)) continue
      const nc = cur.cost + step
      if (nc > budget) continue
      const k = keyOf(n)
      if (nc < (out.get(k)?.cost ?? Infinity)) {
        out.set(k, { cost: nc, cell: n, prev: curKey })
        frontier.push({ c: n, cost: nc })
      }
    }
  }
  return out
}

/** Reconstruct the key-path from start to dest, or [] if unreachable. */
export const pathTo = <C>(reach: Reach<C>, destKey: string): string[] => {
  if (!reach.has(destKey)) return []
  const path: string[] = []
  let k: string | null = destKey
  while (k) {
    path.unshift(k)
    k = reach.get(k)?.prev ?? null
  }
  return path
}

/** ZoC stops-predicate from a key set (typically every hex adjacent to an enemy). */
export const zocStops =
  <C>(zone: ReadonlySet<string>, keyOf: (c: C) => string) =>
  (c: C): boolean =>
    zone.has(keyOf(c))

/** Occupancy: wrap a moveCost so occupied cells cannot be entered at all. */
export const blockOccupied =
  <C>(occupied: ReadonlySet<string>, keyOf: (c: C) => string, cost: (from: C, to: C) => number) =>
  (from: C, to: C): number =>
    occupied.has(keyOf(to)) ? Infinity : cost(from, to)

/**
 * Multi-source uniform-cost BFS distance field: key → hops to the NEAREST source. O(cells reached)
 * to build, O(1) to query. Build it once per agent per turn, cache it and read it from score
 * functions; do not rebuild it per candidate action. `maxDist` limits which cells are created, so it
 * is safe on lazy or infinite worlds. Cell-agnostic like `reachable`.
 */
export const distanceField = <C>(
  sources: C[],
  neighbors: (c: C) => C[],
  keyOf: (c: C) => string,
  opts: { passable?: (c: C) => boolean; maxDist?: number } = {},
): Map<string, number> => {
  const dist = new Map<string, number>()
  const max = opts.maxDist ?? Infinity
  let frontier: C[] = []
  for (const s of sources) {
    const k = keyOf(s)
    if (!dist.has(k)) {
      dist.set(k, 0)
      frontier.push(s)
    }
  }
  let d = 0
  while (frontier.length && d < max) {
    const next: C[] = []
    for (const c of frontier) {
      for (const n of neighbors(c)) {
        if (opts.passable && !opts.passable(n)) continue
        const nk = keyOf(n)
        if (dist.has(nk)) continue
        dist.set(nk, d + 1)
        next.push(n)
      }
    }
    frontier = next
    d++
  }
  return dist
}

/**
 * Read a distance field with this: a miss returns `Infinity`, never `undefined`. Infinity is the
 * neutral value for `Math.min`; `undefined` would turn scores into NaN, and NaN loses every
 * comparison silently, so moves just stop being chosen.
 */
export const distAt = (field: Map<string, number>, key: string): number =>
  field.get(key) ?? Infinity

/**
 * Spend `cost` from a `moves` budget, clamping float dust to exactly 0. Fractional step costs (a
 * road at 1/3) do not sum to a clean integer in binary floating point, so three of them can leave
 * 1.1e-16, which passes a `moves > 0` check and lets a spent unit keep acting. Use this wherever
 * moves change, including when loading old saves that may carry the residue.
 */
export const spendMoves = (moves: number, cost: number, eps = 1e-9): number => {
  const remaining = moves - cost
  return Math.abs(remaining) < eps ? 0 : remaining
}
