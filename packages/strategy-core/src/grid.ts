// Square-grid math for games on a tile grid (roguelikes, tactics grids, dungeon crawlers). Pure,
// dependency-free, coordinate math only.
// Pathfinding is not here: `pathfind.ts` is cell-agnostic and serves squares as happily as hexes;
// pass it `neighbors4`/`neighbors8` and `key`.
//
// The one decision a square grid forces that a hex grid does not: DIAGONALS. A hex grid has six
// equidistant neighbors. A square grid makes you choose, and the choice changes distance, movement
// and what "adjacent" means for combat. So both neighborhoods are first-class here and neither is
// the default; the game picks one and writes down why.
//
// Distance must match the neighborhood:
//   - 4-way movement: `manhattan` (you cannot cut a corner, so the diagonal costs 2)
//   - 8-way movement: `chebyshev` (a diagonal step costs the same as an orthogonal one)
// Using chebyshev with 4-way neighbors under-estimates every diagonal path, which looks like a
// pathfinder that gives up early and is hard to find.

export type Cell = { x: number; y: number }

/** Returns the string form of a cell, for use as a map key. */
export const key = (c: Cell): string => `${c.x},${c.y}`

/** Parse a key back to a cell. Inverse of `key`. */
export const fromKey = (k: string): Cell => {
  const i = k.indexOf(',')
  return { x: Number(k.slice(0, i)), y: Number(k.slice(i + 1)) }
}

/** Returns true when two cells have the same coordinates. */
export const equals = (a: Cell, b: Cell): boolean => a.x === b.x && a.y === b.y

/** Steps under 4-way movement. Pair with `neighbors4`. */
export const manhattan = (a: Cell, b: Cell): number => Math.abs(a.x - b.x) + Math.abs(a.y - b.y)

/** Steps under 8-way movement (a diagonal costs the same as an orthogonal). Pair with `neighbors8`. */
export const chebyshev = (a: Cell, b: Cell): number => Math.max(Math.abs(a.x - b.x), Math.abs(a.y - b.y))

/** True straight-line distance. For rendering and ranged falloff, NOT for step counting. */
export const euclidean = (a: Cell, b: Cell): number => Math.hypot(a.x - b.x, a.y - b.y)

// Orthogonals first, then diagonals — so `neighbors8` is `neighbors4` plus four, and a
// tie-breaking consumer that takes the first match prefers a straight step over a diagonal.
const ORTHO: Cell[] = [{ x: 1, y: 0 }, { x: -1, y: 0 }, { x: 0, y: 1 }, { x: 0, y: -1 }]
const DIAG: Cell[] = [{ x: 1, y: 1 }, { x: 1, y: -1 }, { x: -1, y: 1 }, { x: -1, y: -1 }]

/** Returns the four orthogonal neighbors of a cell. */
export const neighbors4 = (c: Cell): Cell[] => ORTHO.map((d) => ({ x: c.x + d.x, y: c.y + d.y }))
/** Returns the eight neighbors of a cell, orthogonal ones first. */
export const neighbors8 = (c: Cell): Cell[] => [...ORTHO, ...DIAG].map((d) => ({ x: c.x + d.x, y: c.y + d.y }))

/** Cells exactly `radius` away under the given metric. radius 0 = [center]. */
export const ring = (center: Cell, radius: number, metric: (a: Cell, b: Cell) => number = chebyshev): Cell[] => {
  if (radius <= 0) return [{ ...center }]
  const out: Cell[] = []
  for (let y = center.y - radius; y <= center.y + radius; y++)
    for (let x = center.x - radius; x <= center.x + radius; x++) {
      const c = { x, y }
      if (metric(center, c) === radius) out.push(c)
    }
  return out
}

/** All cells within `radius` (filled), center first, then outward by ring. */
export const disc = (center: Cell, radius: number, metric: (a: Cell, b: Cell) => number = chebyshev): Cell[] => {
  const out: Cell[] = [{ ...center }]
  for (let k = 1; k <= radius; k++) out.push(...ring(center, k, metric))
  return out
}

/**
 * Bresenham line from `a` to `b`, inclusive of both ends.
 *
 * Used for drawing thrown or fired paths. For line of sight use `sightClear`: a diagonal step here
 * slips between two walls that touch at a corner. Bresenham is NOT symmetric in
 * general: `line(a,b)` and `line(b,a)` can pass either side of a wall on some slopes. A game that
 * wants "if I can see you, you can see me" must use `sightClear` or shadowcasting.
 */
export const line = (a: Cell, b: Cell): Cell[] => {
  const out: Cell[] = []
  let { x, y } = a
  const dx = Math.abs(b.x - x)
  const dy = Math.abs(b.y - y)
  const sx = x < b.x ? 1 : -1
  const sy = y < b.y ? 1 : -1
  let err = dx - dy
  for (;;) {
    out.push({ x, y })
    if (x === b.x && y === b.y) return out
    const e2 = 2 * err
    if (e2 > -dy) { err -= dy; x += sx }
    if (e2 < dx) { err += dx; y += sy }
  }
}

/**
 * True when nothing blocks the straight line between two cells, for sight and shots. A whole number is
 * the middle of its tile, as everywhere in this module. For a pixel position pass
 * `x / tileSize - 0.5`. It visits every tile the line
 * crosses, both ends included, and a line through an exact corner needs both tiles beside it clear.
 * The answer is the same in both directions.
 */
export const sightClear = (from: Cell, to: Cell, blocks: (x: number, y: number) => boolean): boolean => {
  if (![from.x, from.y, to.x, to.y].every(Number.isFinite)) return false
  // Always walk the same way, so rounding cannot make the two directions disagree.
  const [p, q] = from.x < to.x || (from.x === to.x && from.y <= to.y) ? [from, to] : [to, from]
  const a = { x: p.x + 0.5, y: p.y + 0.5 }, b = { x: q.x + 0.5, y: q.y + 0.5 }
  const endX = Math.floor(b.x), endY = Math.floor(b.y), down = b.y > a.y
  let x = Math.floor(a.x), y = Math.floor(a.y)
  for (;;) {
    if (blocks(x, y)) return false
    if (x === endX && y === endY) return true
    const atX = x === endX ? Infinity : (x + 1 - a.x) / (b.x - a.x)
    const atY = y === endY ? Infinity : ((down ? y + 1 : y) - a.y) / (b.y - a.y)
    const nextY = down ? y + 1 : y - 1
    if (Math.abs(atX - atY) < 1e-9) {
      if (blocks(x + 1, y) || blocks(x, nextY)) return false
      x++
      y = nextY
    } else if (atX < atY) x++
    else y = nextY
  }
}

/** Rectangle bounds check — the guard every grid consumer writes by hand otherwise. */
export const inBounds = (c: Cell, width: number, height: number): boolean =>
  c.x >= 0 && c.y >= 0 && c.x < width && c.y < height
