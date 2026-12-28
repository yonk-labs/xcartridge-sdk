// Walking distance over the road layer from any number of entrances, and the
// distance to a building's nearest frontage. Pure, deterministic, unit steps.

import { neighbors4, inBounds, type Cell } from '../../strategy-core/src/grid.js'
import { idx, type CityGrid } from './placement.js'

/** Steps from the nearest source per cell, -1 where no road leads. A source
 *  with no road under it is a closed entrance and contributes nothing. */
export const walkingDistance = (g: CityGrid, sources: readonly Cell[]): number[] => {
  const dist = new Array<number>(g.w * g.h).fill(-1)
  const queue: Cell[] = []
  const visit = (c: Cell, d: number) => {
    const i = idx(g, c)
    if (!g.roads[i] || dist[i] >= 0) return
    dist[i] = d
    queue.push(c)
  }
  for (const c of sources) {
    if (!Number.isInteger(c.x) || !Number.isInteger(c.y) || !inBounds(c, g.w, g.h)) throw new RangeError('source outside grid')
    visit(c, 0)
  }
  for (const c of queue)
    for (const n of neighbors4(c)) if (inBounds(n, g.w, g.h)) visit(n, dist[idx(g, c)] + 1)
  return dist
}

/** Distance to the closest reachable road tile touching the footprint, or -1
 *  when no entrance can reach it. */
export const frontageDistance = (
  g: CityGrid,
  dist: readonly number[],
  lot: { anchor: Cell; w: number; h: number },
): number => {
  let best = -1
  for (let y = lot.anchor.y; y < lot.anchor.y + lot.h; y++)
    for (let x = lot.anchor.x; x < lot.anchor.x + lot.w; x++)
      for (const n of neighbors4({ x, y })) {
        if (!inBounds(n, g.w, g.h)) continue
        const d = dist[idx(g, n)]
        if (d >= 0 && (best < 0 || d < best)) best = d
      }
  return best
}
