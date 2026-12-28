// Match-3 board: pure, deterministic, rng injected (no Math.random, no module-level state).
//
// Covers generation without starting matches, legal-move detection by trial swap, cascades returned
// as frames, and reshuffle when no move is left. A 4-match makes a line special, a 5-match a wild
// that clears a kind, and an L or T shape a 3x3 blast.
//
// Cells are indexed row * w + col. Rows grow downward; gravity pulls toward higher rows.
import type { Rng } from '../../common/src/rng.js'

/** line-h clears its row, line-v its column, blast a 3x3, wild a whole kind. */
export type Special = 'line-h' | 'line-v' | 'blast' | 'wild' | 'seek' | null
/**
 * Tiles with a negative kind are board furniture. They never match and are never refilled.
 * WALL is a hole in the board. CRATE stays put until a match beside it or a special breaks it.
 * CARGO falls and can be swapped, nothing clears it, and it leaves when it reaches the bottom.
 */
/** Tile kind for a hole in the board. */
export const WALL = -1,
  /** Tile kind for cargo, which falls and swaps but is never cleared. */ CARGO = -2,
  /** Tile kind for a crate, which stays put until a match beside it or a special breaks it. */ CRATE = -3
export type Tile = { id: number; kind: number; special: Special }
export type Board = {
  w: number; h: number; kinds: number[]; cells: Tile[]; nextId: number
  /** 2x2 squares match too, and leave a `seek`. Off by default. */
  squares?: boolean
  /** Swapping two specials combines them. Off by default: only wild swaps are special then. */
  combos?: boolean
}
/** Where a `seek` flies: return a cell index not in `used`, or -1 for the first ordinary tile. */
export type Aim = (board: Board, used: ReadonlySet<number>) => number
export type Match = { cells: number[]; kind: number; horizontal: boolean; square?: boolean }

export type CascadeFrame = {
  step: number
  /** Matches found this step (empty for a pure wild-swap first step). */
  matches: Match[]
  /** Every cell cleared this step, ascending, with the tile that was there. */
  removed: { index: number; tile: Tile }[]
  /** Specials created in place of a cleared match (the tile stays on the board). */
  created: { index: number; tile: Tile }[]
  /** Existing specials that fired this step (chain reactions included). */
  triggered: { index: number; special: Exclude<Special, null>; to?: number }[]
  /** Surviving tiles that fell: id moved from `from` to `to`. */
  falls: { id: number; from: number; to: number }[]
  /** Fresh tiles dropped in from above, at their final index. */
  refills: { index: number; tile: Tile }[]
  /** Board contents after collapse + refill. */
  after: Tile[]
}

export type ResolveResult = { frames: CascadeFrame[]; cleared: number; combo: number; reshuffled: boolean }
export type SwapResult = { valid: boolean } & ResolveResult

const MAX_STEPS = 50

const kindList = (kinds: number | number[]): number[] =>
  typeof kinds === 'number' ? Array.from({ length: kinds }, (_, i) => i) : [...kinds]

const newTile = (board: Board, rng: Rng): Tile => ({
  id: board.nextId++,
  kind: board.kinds[Math.floor(rng() * board.kinds.length)],
  special: null,
})

const movable = (t: Tile): boolean => t.kind !== WALL && t.kind !== CRATE
/** Lowest cell of each column that is not a hole: where cargo leaves. */
const isExit = (b: Board, i: number): boolean => {
  for (let n = i + b.w; n < b.w * b.h; n += b.w) if (b.cells[n].kind !== WALL) return false
  return true
}
const landed = (b: Board): number[] => b.cells.flatMap((t, i) => (t.kind === CARGO && isExit(b, i) ? [i] : []))

/** Deep-ish copy: tiles are copied so mutating the clone never touches the original. */
export const cloneBoard = (b: Board): Board => ({ ...b, kinds: [...b.kinds], cells: b.cells.map((t) => ({ ...t })) })

/**
 * Fresh board with NO initial match and at least one legal move. `kinds` is a count or an
 * explicit kind list (>= 3 distinct). Throws if it cannot (tiny board + few kinds).
 * `layout` places furniture: WALL, CARGO or CRATE at a cell, 0 for an ordinary tile.
 */
export function createBoard(w: number, h: number, kinds: number | number[], rng: Rng, opts: { layout?: readonly number[]; squares?: boolean; combos?: boolean } = {}): Board {
  const ks = kindList(kinds)
  if (new Set(ks).size < 3) throw new Error('match3: need at least three distinct kinds')
  if (w < 3 || h < 3) throw new Error('match3: board must be at least 3x3')
  if (opts.layout && opts.layout.length !== w * h) throw new Error('match3: layout must cover the board')
  const board: Board = { w, h, kinds: ks, cells: [], nextId: 1, ...(opts.squares ? { squares: true } : {}), ...(opts.combos ? { combos: true } : {}) }
  for (let attempt = 0; attempt < 200; attempt++) {
    const cells: Tile[] = []
    for (let i = 0; i < w * h; i++) {
      if ((opts.layout?.[i] ?? 0) < 0) { cells.push({ id: board.nextId++, kind: opts.layout![i], special: null }); continue }
      const col = i % w
      const row = Math.floor(i / w)
      const bad = new Set<number>()
      if (col >= 2 && cells[i - 1].kind === cells[i - 2].kind) bad.add(cells[i - 1].kind)
      if (row >= 2 && cells[i - w].kind === cells[i - 2 * w].kind) bad.add(cells[i - w].kind)
      if (board.squares && col && row && cells[i - 1].kind === cells[i - w].kind && cells[i - 1].kind === cells[i - w - 1].kind) bad.add(cells[i - 1].kind)
      const ok = ks.filter((k) => !bad.has(k))
      cells.push({ id: board.nextId++, kind: ok[Math.floor(rng() * ok.length)], special: null })
    }
    board.cells = cells
    if (legalMoves(board).length) return board
  }
  throw new Error('match3: could not generate a playable board')
}

/** All straight runs of >= 3 same-kind tiles. Wild tiles never match. Overlapping runs both report. */
export function findMatches(board: Board): Match[] {
  const { w, h, cells } = board
  const out: Match[] = []
  const scan = (horizontal: boolean) => {
    const lanes = horizontal ? h : w
    const len = horizontal ? w : h
    for (let lane = 0; lane < lanes; lane++) {
      let run: number[] = []
      for (let p = 0; p <= len; p++) {
        const i = p === len ? -1 : horizontal ? lane * w + p : p * w + lane
        const t = i >= 0 ? cells[i] : null
        const cont = t && t.kind >= 0 && t.special !== 'wild' && run.length > 0 && cells[run[0]].kind === t.kind
        if (!cont) {
          if (run.length >= 3) out.push({ cells: run, kind: cells[run[0]].kind, horizontal })
          run = t && t.kind >= 0 && t.special !== 'wild' ? [i] : []
        } else run.push(i)
      }
    }
  }
  scan(true)
  scan(false)
  if (board.squares)
    for (let i = 0; i < w * (h - 1); i++) {
      const four = [i, i + 1, i + w, i + w + 1]
      if (i % w < w - 1 && four.every((c) => cells[c].kind === cells[i].kind && cells[c].kind >= 0 && cells[c].special !== 'wild')) out.push({ cells: four, kind: cells[i].kind, horizontal: true, square: true })
    }
  return out
}

/** Returns true when two cell indices are on the board and orthogonally next to each other. */
export const adjacent = (board: Board, a: number, b: number): boolean => {
  const n = board.w * board.h
  if (!Number.isInteger(a) || !Number.isInteger(b) || a < 0 || b < 0 || a >= n || b >= n) return false
  return Math.abs(Math.floor(a / board.w) - Math.floor(b / board.w)) + Math.abs((a % board.w) - (b % board.w)) === 1
}

const swapCells = (board: Board, a: number, b: number) => {
  const t = board.cells[a]
  board.cells[a] = board.cells[b]
  board.cells[b] = t
}

const isWild = (board: Board, i: number) => board.cells[i].special === 'wild'
/** Swaps that act without a match: a wild with any ordinary tile, or two specials when combos are on. */
const direct = (board: Board, a: number, b: number): boolean => {
  const [x, y] = [board.cells[a], board.cells[b]]
  return x.kind >= 0 && y.kind >= 0 && (x.special === 'wild' || y.special === 'wild' || (!!board.combos && !!x.special && !!y.special))
}

/** Every adjacent pair [a, b] (a < b) whose swap makes a match, or involves a wild. Board is left unchanged. */
export function legalMoves(board: Board): [number, number][] {
  const { w, h } = board
  const moves: [number, number][] = []
  for (let a = 0; a < w * h; a++) {
    for (const b of [a % w < w - 1 ? a + 1 : -1, a + w < w * h ? a + w : -1]) {
      if (b < 0) continue
      if (!movable(board.cells[a]) || !movable(board.cells[b])) continue
      if (direct(board, a, b)) { moves.push([a, b]); continue }
      swapCells(board, a, b)
      const hit = findMatches(board).some((m) => m.cells.includes(a) || m.cells.includes(b))
      swapCells(board, a, b)
      if (hit) moves.push([a, b])
    }
  }
  return moves
}

/** Returns true when at least one swap would act. */
export const hasLegalMove = (board: Board): boolean => legalMoves(board).length > 0

/**
 * Shuffle existing tiles in place until the board has no match and >= 1 legal move. Falls back to
 * regenerating from scratch (tile ids preserved as fresh) if shuffling cannot find one. Always
 * leaves a legal move.
 */
export function reshuffle(board: Board, rng: Rng): void {
  const spots = board.cells.flatMap((t, i) => (t.kind >= 0 ? [i] : [])) // furniture stays where it is
  for (let attempt = 0; attempt < 60; attempt++) {
    const cells = board.cells.map((t) => ({ ...t }))
    for (let n = spots.length - 1; n > 0; n--) {
      const i = spots[n]
      const j = spots[Math.floor(rng() * (n + 1))]
      const t = cells[i]
      cells[i] = cells[j]
      cells[j] = t
    }
    board.cells = cells
    if (findMatches(board).length === 0 && hasLegalMove(board)) return
  }
  const fresh = createBoard(board.w, board.h, board.kinds, rng, { layout: board.cells.map((t) => Math.min(0, t.kind)), squares: board.squares })
  board.cells = fresh.cells.map((t) => ({ ...t, id: board.nextId++ }))
}

/** Swap two adjacent cells; if it makes a match (or involves a wild) resolve the whole cascade, else undo. */
export function trySwap(board: Board, a: number, b: number, rng: Rng, opts: { aim?: Aim } = {}): SwapResult {
  const none: SwapResult = { valid: false, frames: [], cleared: 0, combo: 0, reshuffled: false }
  if (!adjacent(board, a, b) || !movable(board.cells[a]) || !movable(board.cells[b])) return none
  swapCells(board, a, b)
  if (!direct(board, a, b) && !findMatches(board).some((m) => m.cells.includes(a) || m.cells.includes(b))) {
    swapCells(board, a, b)
    return none
  }
  return { valid: true, ...resolve(board, rng, [a, b], opts) }
}

const groupsOf = (matches: Match[]): Match[][] => {
  const comps: Match[][] = []
  const used = new Set<number>()
  matches.forEach((m, i) => {
    if (used.has(i)) return
    const comp = [m]
    used.add(i)
    for (let k = 0; k < comp.length; k++)
      matches.forEach((o, j) => {
        if (!used.has(j) && o.cells.some((c) => comp[k].cells.includes(c))) { used.add(j); comp.push(o) }
      })
    comps.push(comp)
  })
  return comps
}

const patternCells = (board: Board, i: number, special: Exclude<Special, null>): number[] => {
  const { w, h, cells } = board
  const row = Math.floor(i / w)
  const col = i % w
  const hit = (n: number) => cells[n].kind >= 0 || cells[n].kind === CRATE
  const out: number[] = []
  for (let n = 0; n < w * h; n++) {
    const r = Math.floor(n / w)
    const c = n % w
    if (!hit(n)) continue
    if (special === 'line-h' && r === row) out.push(n)
    else if (special === 'line-v' && c === col) out.push(n)
    else if (special === 'blast' && Math.abs(r - row) <= 1 && Math.abs(c - col) <= 1) out.push(n)
    else if (special === 'seek' && Math.abs(r - row) + Math.abs(c - col) <= 1) out.push(n)
    else if (special === 'wild' && cells[n].kind === cells[i].kind) out.push(n)
  }
  return out
}

type Opening = { removed: Set<number>; fired: Set<number>; triggered: CascadeFrame['triggered'] }

/** What two swapped specials do together. `at` is where the dragged one landed. */
function combine(board: Board, at: number, from: number, send: (used: Set<number>) => number): Opening {
  const { w, h, cells } = board
  const removed = new Set<number>([at, from]), fired = new Set<number>([at, from]), triggered: CascadeFrame['triggered'] = []
  const pair = [cells[at].special!, cells[from].special!]
  const near = (i: number, reach: (dr: number, dc: number) => boolean) => {
    for (let n = 0; n < w * h; n++) if ((cells[n].kind >= 0 || cells[n].kind === CRATE) && reach(Math.abs(Math.floor(n / w) - Math.floor(i / w)), Math.abs((n % w) - (i % w)))) removed.add(n)
  }
  const fire = (index: number, special: Exclude<Special, null>, to?: number) => { triggered.push(to === undefined ? { index, special } : { index, special, to }) }
  if (pair[0] === 'wild' && pair[1] === 'wild') { fire(at, 'wild'); fire(from, 'wild'); near(at, () => true) } else if (pair.includes('wild')) {
    // Every tile of the partner's material becomes a copy of the partner, then all of them go off.
    const w0 = pair[0] === 'wild' ? at : from, other = w0 === at ? from : at, sp = cells[other].special!
    fire(w0, 'wild'); fired.delete(other)
    cells.forEach((t, i) => { if (i !== w0 && t.kind === cells[other].kind && t.special !== 'wild') { if (!t.special) cells[i] = { ...t, special: sp === 'line-h' && i % 2 ? 'line-v' : sp === 'line-v' && i % 2 ? 'line-h' : sp }; removed.add(i) } })
  } else if (pair.includes('seek')) {
    const other = pair[0] === 'seek' ? pair[1] : pair[0]
    near(at, (r, c) => r + c <= 1)
    for (let k = other === 'seek' ? 3 : 1; k > 0; k--) {
      const to = send(removed); if (to < 0) break
      removed.add(to); fire(at, 'seek', to)
      if (other !== 'seek') { fire(to, other); for (const c of patternCells(board, to, other)) removed.add(c) }
    }
  } else if (pair[0] === 'blast' && pair[1] === 'blast') { fire(at, 'blast'); fire(from, 'blast'); near(at, (r, c) => r <= 2 && c <= 2) } else if (pair.includes('blast')) { fire(at, 'line-h'); fire(at, 'line-v'); fire(at, 'blast'); near(at, (r, c) => r <= 1 || c <= 1) } else { fire(at, 'line-h'); fire(at, 'line-v'); near(at, (r, c) => !r || !c) }
  return { removed, fired, triggered }
}

/**
 * Resolve every match on the board into cascade frames until stable, then reshuffle if the result is
 * dead. `swapped` (the two cells just swapped) places created specials and fires a wild swap.
 * `clear` removes those cells first, for hammer-like boosters. `aim` steers `seek` specials.
 */
export function resolve(board: Board, rng: Rng, swapped: [number, number] = [-1, -1], opts: { aim?: Aim; clear?: readonly number[] } = {}): ResolveResult {
  const { w, h } = board
  const frames: CascadeFrame[] = []
  let cleared = 0
  let opening: Opening | null = null
  const [sa, sb] = swapped
  const send = (used: Set<number>): number => {
    const i = opts.aim?.(board, used) ?? -1
    return i >= 0 && !used.has(i) && (board.cells[i]?.kind >= 0 || board.cells[i]?.kind === CRATE) ? i : board.cells.findIndex((t, n) => t.kind >= 0 && !used.has(n))
  }
  if (opts.clear?.length) opening = { removed: new Set(opts.clear.filter((i) => board.cells[i].kind >= 0 || board.cells[i].kind === CRATE)), fired: new Set(), triggered: [] }
  else if (sa >= 0 && board.combos && board.cells[sa].special && board.cells[sb].special) opening = combine(board, sb, sa, send)
  else if (sa >= 0 && (isWild(board, sa) || isWild(board, sb)) && direct(board, sa, sb)) {
    const wildIdx = isWild(board, sa) ? sa : sb
    const other = wildIdx === sa ? sb : sa
    opening = { removed: new Set<number>([wildIdx]), fired: new Set([wildIdx]), triggered: [{ index: wildIdx, special: 'wild' }] }
    board.cells.forEach((t, i) => { if (t.kind >= 0 && (isWild(board, other) || t.kind === board.cells[other].kind)) opening!.removed.add(i) })
    opening.removed.add(other)
  }
  let matches = findMatches(board)
  let home = landed(board)
  for (let step = 0; step < MAX_STEPS && (matches.length || opening || home.length); step++) {
    const natural = new Set(matches.flatMap((m) => m.cells))
    const removed = new Set<number>(opening?.removed ?? natural)
    const triggered: CascadeFrame['triggered'] = opening?.triggered ?? []
    const fired = opening?.fired ?? new Set<number>()
    opening = null
    const protectedCells = new Set<number>()
    const created: CascadeFrame['created'] = []
    for (const comp of groupsOf(matches)) {
      const lines = comp.filter((m) => !m.square)
      const hasH = lines.some((m) => m.horizontal)
      const hasV = lines.some((m) => !m.horizontal)
      const longest = lines.reduce((a, m) => (m.cells.length > a.cells.length ? m : a), lines[0] ?? comp[0])
      let special: Special = null
      let origin = -1
      if (hasH && hasV) {
        const hs = lines.filter((m) => m.horizontal)
        const vs = lines.filter((m) => !m.horizontal)
        const shared = hs.flatMap((m) => m.cells).filter((c) => vs.some((v) => v.cells.includes(c)))
        if (shared.length) { special = 'blast'; origin = shared.includes(sa) ? sa : shared.includes(sb) ? sb : shared[0] }
      }
      if (!special && lines.length && longest.cells.length >= 4) {
        special = longest.cells.length >= 5 ? 'wild' : longest.horizontal ? 'line-h' : 'line-v'
        origin = longest.cells.includes(sb) ? sb : longest.cells.includes(sa) ? sa : longest.cells[Math.floor(longest.cells.length / 2)]
      }
      const block = !special && comp.find((m) => m.square)
      if (block) { special = 'seek'; origin = block.cells.includes(sb) ? sb : block.cells.includes(sa) ? sa : block.cells[0] }
      if (special && board.cells[origin].special === null) {
        const tile: Tile = { id: board.nextId++, kind: board.cells[origin].kind, special }
        protectedCells.add(origin)
        created.push({ index: origin, tile })
      }
    }
    // Chain reactions: any special inside the cleared set (not freshly created) fires.
    for (let more = true; more; ) {
      more = false
      for (const i of [...removed]) {
        const sp = board.cells[i].special
        if (!sp || fired.has(i) || protectedCells.has(i)) continue
        fired.add(i)
        more = true
        for (const c of patternCells(board, i, sp)) removed.add(c)
        const to = sp === 'seek' ? send(removed) : -1
        if (to >= 0) removed.add(to)
        triggered.push(to >= 0 ? { index: i, special: sp, to } : { index: i, special: sp })
      }
    }
    // A match breaks the crates beside it. Cargo that has landed leaves.
    board.cells.forEach((t, i) => { if (t.kind === CRATE && [...natural].some((n) => adjacent(board, n, i))) removed.add(i) })
    for (const i of home) removed.add(i)
    for (const p of protectedCells) removed.delete(p)
    const removedList = [...removed].sort((x, y) => x - y).map((index) => ({ index, tile: board.cells[index] }))
    const grid: (Tile | null)[] = board.cells.slice()
    for (const r of removedList) grid[r.index] = null
    for (const c of created) grid[c.index] = c.tile
    // collapse + refill, column by column, recording movement for animation
    const falls: CascadeFrame['falls'] = []
    const refills: CascadeFrame['refills'] = []
    for (let col = 0; col < w; col++) {
      // Walls and crates split a column: tiles above one rest on it, and new tiles drop in just below it.
      for (let foot = h - 1; foot >= 0; foot--) {
        const base = grid[foot * w + col]
        if (base && !movable(base)) continue
        let top = foot
        while (top > 0) { const t = grid[(top - 1) * w + col]; if (t && !movable(t)) break; top-- }
        const kept: { t: Tile; from: number }[] = []
        for (let row = foot; row >= top; row--) {
          const t = grid[row * w + col]
          if (t) kept.push({ t, from: row * w + col })
        }
        for (let row = foot, n = 0; row >= top; row--, n++) {
          const idx = row * w + col
          if (n < kept.length) {
            grid[idx] = kept[n].t
            if (kept[n].from !== idx) falls.push({ id: kept[n].t.id, from: kept[n].from, to: idx })
          } else {
            const t = newTile(board, rng)
            grid[idx] = t
            refills.push({ index: idx, tile: t })
          }
        }
        foot = top
      }
    }
    board.cells = grid as Tile[]
    cleared += removedList.length
    frames.push({
      step: step + 1,
      matches,
      removed: removedList,
      created,
      triggered,
      falls: falls.sort((a, b) => a.to - b.to),
      refills: refills.sort((a, b) => a.index - b.index),
      after: board.cells.map((t) => ({ ...t })),
    })
    matches = findMatches(board)
    home = landed(board)
  }
  let reshuffled = false
  if (findMatches(board).length || !hasLegalMove(board)) {
    reshuffle(board, rng)
    reshuffled = true
  }
  return { frames, cleared, combo: frames.length, reshuffled }
}
