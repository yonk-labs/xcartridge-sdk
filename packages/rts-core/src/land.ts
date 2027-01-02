// The ground of a battle as a grid, what stands on it now, and the way across.
import { HOUSES } from './data.js'
import type { Battle, House } from './battle.js'

/** Terrain codes used in the map grid. */
export const GROUND = { shut: 0, open: 1, tree: 2, rock: 3, wet: 4 } as const
/** The map of a battle. It never changes: what is cut down or built is in the battle itself. One square is 2.4 metres. */
export type Land = {
  width: number; height: number
  /** One of GROUND for each square, row by row. People wade through `wet`, and nobody builds there. */
  ground: ArrayLike<number>
  /** Of each corner, in hundredths of a square: (width + 1) times (height + 1). */
  heights: ArrayLike<number>
  /** Where the two sides begin. */
  starts: [number, number][]
  /** The middle of each oil field. A refinery has to stand on one. */
  oil: [number, number][]
}
export type Rect = { x: number; y: number; w: number; h: number }
export type Grid = { version: number; code: Uint8Array; who: Int32Array }
// What is on a square: 0 nothing, 1 never free, 2 a tree, 3 a rock, 4 a building, 5 a wall or sandbags, 6 and 7 a gate of side 0 and 1.
const grids = new WeakMap<Battle, Grid>()

/** What stands on each square now. Worked out again when something was built, cut down or destroyed. */
export function gridOf(s: Battle, land: Land): Grid {
  const known = grids.get(s)
  if (known?.version === s.version) return known
  const n = land.width * land.height, grid: Grid = { version: s.version, code: new Uint8Array(n), who: new Int32Array(n) }
  for (let i = 0; i < n; i++) { const g = land.ground[i]; grid.code[i] = g === GROUND.open || g === GROUND.wet ? 0 : g === GROUND.shut ? 1 : s.left[i] === 0 ? 0 : g }
  for (const b of s.houses) for (let y = b.y; y < b.y + b.h; y++) for (let x = b.x; x < b.x + b.w; x++) {
    const i = y * land.width + x; grid.who[i] = b.id
    grid.code[i] = b.kind === 'gate' && b.done >= 1 && x > b.x && x < b.x + b.w - 1 ? 6 + b.side : HOUSES[b.kind].line || b.kind === 'gate' ? 5 : 4
  }
  grids.set(s, grid)
  return grid
}
export const open = (code: number, side: number) => code === 0 || code === 6 + side
/** Return the flat cell index for a map point, clamping points outside the map to the nearest edge. */
export const squareOf = (land: Land, x: number, y: number) => Math.max(0, Math.min(land.height - 1, Math.floor(y))) * land.width + Math.max(0, Math.min(land.width - 1, Math.floor(x)))
/** How far a point is from a building. 0 when it is inside. */
/** Math.hypot rounds differently from browser to browser. This does not. */
export const length = (x: number, y: number) => Math.sqrt(x * x + y * y)
/** Distance from a point to a rectangle, zero inside or on its edge. */
export const away = (r: Rect, x: number, y: number) => length(Math.max(r.x - x, 0, x - r.x - r.w), Math.max(r.y - y, 0, y - r.y - r.h))

const NEXT = [[1, 0, 10], [0, 1, 10], [-1, 0, 10], [0, -1, 10], [1, 1, 14], [-1, 1, 14], [-1, -1, 14], [1, -1, 14]] as const
// Work space, one size at a time. Nothing in it is read again after a search, so it never changes a result.
let size = 0, turn = 0, cost = new Int32Array(0), from = new Int32Array(0), mark = new Int32Array(0), shut = new Int32Array(0)
const heapF: number[] = [], heapI: number[] = []
const less = (a: number, b: number) => heapF[a]! < heapF[b]! || (heapF[a] === heapF[b] && heapI[a]! < heapI[b]!)
const swap = (a: number, b: number) => { const f = heapF[a]!, i = heapI[a]!; heapF[a] = heapF[b]!; heapI[a] = heapI[b]!; heapF[b] = f; heapI[b] = i }
function push(f: number, i: number) { heapF.push(f); heapI.push(i); for (let n = heapF.length - 1; n > 0;) { const p = (n - 1) >> 1; if (!less(n, p)) break; swap(n, p); n = p } }
function pop() {
  const top = heapI[0]!, f = heapF.pop()!, i = heapI.pop()!
  if (heapF.length) { heapF[0] = f; heapI[0] = i; for (let m = 0; ;) { const l = m * 2 + 1, r = l + 1; let k = m; if (l < heapF.length && less(l, k)) k = l; if (r < heapF.length && less(r, k)) k = r; if (k === m) break; swap(m, k); m = k } }
  return top
}

/** The way for one squad: the squares where it turns, last one at the end. It goes to the square of `to`, or right beside it when that is taken. When
 *  there is no way it goes as near as it can. `wide` is for vehicles, which do not fit through a gap of one square. `breach` goes straight
 *  through walls of the other side: whoever walks it has to shoot them down. `cut` goes through trees, which have to be felled on the way. */
export function wayTo(s: Battle, land: Land, side: number, x: number, y: number, to: Rect, { wide = false, breach = false, cut = false } = {}): number[] {
  const { width: W, height: H } = land, { code, who } = gridOf(s, land), n = W * H, start = squareOf(land, x, y)
  if (size !== n) { size = n; cost = new Int32Array(n); from = new Int32Array(n); mark = new Int32Array(n); shut = new Int32Array(n); turn = 0 }
  turn++; heapF.length = heapI.length = 0
  const enemy = (i: number) => breach && code[i]! >= 5 && sideOf(s, who[i]!) === 1 - side
  const plain = (i: number) => open(code[i]!, side) || enemy(i), tree = (i: number) => cut && code[i] === 2, free = (i: number) => plain(i) || tree(i)
  const tight = (cx: number, cy: number) => { const at = (i: number, j: number) => i < 0 || j < 0 || i >= W || j >= H || !free(j * W + i); return (at(cx - 1, cy) && at(cx + 1, cy)) || (at(cx, cy - 1) && at(cx, cy + 1)) }
  const goalFree = to.w <= 1 && to.h <= 1 && free(Math.floor(to.y) * W + Math.floor(to.x)), reach = goalFree ? 0 : 1
  const left = (cx: number, cy: number) => { const dx = Math.max(to.x - cx, 0, cx - to.x - to.w + 1), dy = Math.max(to.y - cy, 0, cy - to.y - to.h + 1), a = Math.max(dx, dy), b = Math.min(dx, dy); return Math.floor(a) * 10 + Math.floor(b) * 4 }
  mark[start] = turn; cost[start] = 0; from[start] = -1
  let best = start, bestLeft = left(start % W, Math.floor(start / W)), end = -1
  push(bestLeft, start)
  while (heapF.length) {
    const i = pop(); if (shut[i] === turn) continue; shut[i] = turn
    const cx = i % W, cy = (i - cx) / W, d = left(cx, cy)
    if (d < bestLeft) { bestLeft = d; best = i }
    if (cx >= to.x - reach && cx < to.x + to.w + reach && cy >= to.y - reach && cy < to.y + to.h + reach) { end = i; break }
    for (const [dx, dy, step] of NEXT) {
      const nx = cx + dx, ny = cy + dy; if (nx < 0 || ny < 0 || nx >= W || ny >= H) continue
      const j = ny * W + nx; if (shut[j] === turn || !free(j)) continue
      if (dx && dy && !(plain(cy * W + nx) && plain(ny * W + cx))) continue
      if (wide && tight(nx, ny) && j !== start) continue
      // A little away from walls and trees looks better and gets stuck less.
      let near = 0; if (nx > 0 && !free(j - 1)) near++; if (nx < W - 1 && !free(j + 1)) near++; if (ny > 0 && !free(j - W)) near++; if (ny < H - 1 && !free(j + W)) near++
      const c = cost[i]! + step + near * (wide ? 5 : 2) + (enemy(j) ? 120 : tree(j) ? 60 : 0)
      if (mark[j] === turn && c >= cost[j]!) continue
      mark[j] = turn; cost[j] = c; from[j] = i; push(c + left(nx, ny), j)
    }
  }
  const all: number[] = []; for (let i = end < 0 ? best : end; i !== start && i >= 0; i = from[i]!) all.push(i)
  all.reverse()
  // Leave out every square that can be reached in a straight line from the last turn.
  const out: number[] = []; let a = start
  for (let k = 0; k < all.length; k++) if (k === all.length - 1 || !clear(land, code, side, a, all[k + 1]!, wide) || enemy(all[k + 1]!) || enemy(all[k]!)) { out.push(all[k]!); a = all[k]! }
  return out
}
const sideOf = (s: Battle, id: number) => s.houses.find((b: House) => b.id === id)?.side
/** Whether a squad can go straight from one square to another. */
export function clear(land: Land, code: Uint8Array, side: number, a: number, b: number, wide: boolean) {
  if (a === b) return true
  const W = land.width, ax = a % W + 0.5, ay = Math.floor(a / W) + 0.5, bx = b % W + 0.5, by = Math.floor(b / W) + 0.5, far = length(bx - ax, by - ay), steps = Math.ceil(far * 2), r = wide ? 0.95 : 0.45, ux = (by - ay) / far * r, uy = (ax - bx) / far * r
  for (let k = 0; k <= steps; k++) { const x = ax + (bx - ax) * k / steps, y = ay + (by - ay) * k / steps; for (const m of [0, 1, -1]) if (!open(code[squareOf(land, x + ux * m, y + uy * m)]!, side)) return false }
  return true
}
/** The nearest free square to a point, in rings around it. */
export function freeNear(s: Battle, land: Land, side: number, x: number, y: number, taken?: Set<number>, wide = false): [number, number] {
  const { code } = gridOf(s, land), cx = Math.floor(x), cy = Math.floor(y), W = land.width, H = land.height, ok = (i: number, j: number) => i >= 0 && j >= 0 && i < W && j < H && open(code[j * W + i]!, side)
  for (let r = 0; r < 24; r++) {
    let best: [number, number] | null = null, least = Infinity
    for (let j = cy - r; j <= cy + r; j++) for (let i = cx - r; i <= cx + r; i++) {
      if (Math.max(Math.abs(i - cx), Math.abs(j - cy)) !== r || !ok(i, j) || taken?.has(j * W + i)) continue
      if (wide && ![[1, 0], [-1, 0], [0, 1], [0, -1]].every(([a, b]) => ok(i + a!, j + b!))) continue
      const d = (i + 0.5 - x) ** 2 + (j + 0.5 - y) ** 2; if (d < least) { least = d; best = [i + 0.5, j + 0.5] }
    }
    if (best) return best
  }
  return [cx + 0.5, cy + 0.5]
}

// ---- From a map of the `places` module ----
type OpenLand = { map: { width: number; height: number; tiles: number[][] }; town: { openland?: { heights: number[][] } } }
/** Makes the grid of a battle from `makeRegion({ setting: 'openland', bases: 'large' })`, its first two `playerStarts` and `TILE`. One square is two by
 *  two squares of the region. It finds places for oil as well: one near each start, and more in between. Do this before anything is built. */
export function landOf(region: OpenLand, starts: { x: number; y: number }[], TILE: Readonly<Record<string, number>>): Land {
  const { tiles } = region.map, W = region.map.width / 2, H = region.map.height / 2, high = region.town.openland?.heights
  if (!high) throw new Error("landOf needs a region with setting: 'openland'")
  const kinds = new Map([[TILE.GRASS, GROUND.open], [TILE.TREE, GROUND.tree], [TILE.RAMPART, GROUND.rock], [TILE.FORD, GROUND.wet]] as [number, number][]), ground: number[] = [], heights: number[] = []
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) ground.push(kinds.get(tiles[y * 2]![x * 2]!) ?? GROUND.shut)
  for (let y = 0; y <= H; y++) for (let x = 0; x <= W; x++) heights.push(Math.round(high[y]![x]! * 100))
  const land: Land = { width: W, height: H, ground, heights, starts: starts.slice(0, 2).map(p => [p.x >> 1, p.y >> 1]), oil: [] }
  // Where a refinery of 9 by 7 fits with a step of room round it. Engineers clear trees and level a slope for it.
  const level = (cx: number, cy: number) => {
    let low = Infinity, top = -Infinity
    if (cx < 6 || cy < 5 || cx > W - 7 || cy > H - 6) return false
    for (let y = cy - 3; y <= cy + 4; y++) for (let x = cx - 4; x <= cx + 5; x++) { const v = heights[y * (W + 1) + x]!; low = Math.min(low, v); top = Math.max(top, v) }
    if (top - low > 110) return false
    for (let y = cy - 3; y <= cy + 4; y++) for (let x = cx - 4; x <= cx + 4; x++) if (ground[y * W + x] !== GROUND.open && ground[y * W + x] !== GROUND.tree) return false
    return true
  }
  const spots: [number, number][] = []; for (let y = 5; y < H - 5; y++) for (let x = 6; x < W - 6; x++) if (level(x, y)) spots.push([x, y])
  const [a, b] = land.starts as [[number, number], [number, number]], far = (p: number[], q: number[]) => length(p[0]! - q[0]!, p[1]! - q[1]!), whole = far(a, b)
  const take = (score: (p: [number, number]) => number, room = 14) => {
    let best: [number, number] | null = null, least = Infinity
    for (const p of spots) { if (land.oil.some(o => far(o, p) < room) || far(a, p) < 9 || far(b, p) < 9) continue; const v = score(p); if (v < least) { least = v; best = p } }
    if (best) land.oil.push(best); return best
  }
  // The same way to walk for both: what one of them finds decides how far the other's is.
  const first = take(p => Math.abs(far(a, p) - 12) + Math.max(0, 1 - far(b, p) / whole) * 9); take(p => Math.abs(far(b, p) - (first ? far(a, first) : 12)) + Math.max(0, 1 - far(a, p) / whole) * 9)
  take(p => Math.abs(far(a, p) - far(b, p)) * 2 + far(a, p) * 0.3)
  const more = take(p => Math.abs(far(a, p) - whole * 0.42) + (far(b, p) < far(a, p) ? 50 : 0)); if (more) take(p => Math.abs(far(b, p) - far(a, more)) + (far(a, p) < far(b, p) ? 50 : 0))
  return land
}
