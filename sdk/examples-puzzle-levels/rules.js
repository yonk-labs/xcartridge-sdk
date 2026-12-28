// Level rules. No DOM here: the game, the level generator and the route test all
// play through `apply`, so a stored route proves what the player is dealt.
import { match3, puzzleboard, runtime } from './sdk.js'

export const MATERIALS = ['leaf', 'berry', 'sun', 'dew', 'bloom']
const CODE = { '.': 0, '#': match3.WALL, i: match3.CRATE, o: match3.CARGO }

// A level's rows are drawn as text: # is a hole, i is an ice block, o is a clay pot.
export function deal(level) {
  const rng = runtime.makeRng(level.seed)
  const layout = [...level.rows.join('')].map(c => CODE[c])
  const board = match3.createBoard(level.rows[0].length, level.rows.length, MATERIALS.length, rng,
    { layout, squares: level.squares, combos: level.combos })
  return { board, rng: rng.state(), moves: level.moves, got: {} }
}

// A square leaves a seed that flies where it helps most: ice first, then a wanted material.
function aimFor(level, got) {
  return (board, used) => {
    const wanted = kind => (level.goals[MATERIALS[kind]] ?? 0) > (got[MATERIALS[kind]] ?? 0)
    const ice = board.cells.findIndex((t, i) => t.kind === match3.CRATE && !used.has(i))
    return ice >= 0 ? ice : board.cells.findIndex((t, i) => wanted(t.kind) && !used.has(i))
  }
}

// One swap. Returns the next position, or null if the swap does nothing.
export function apply(level, play, [a, b]) {
  if (play.moves < 1) return null
  const board = structuredClone(play.board)
  const rng = runtime.makeRng(play.rng)
  const swap = match3.trySwap(board, a, b, rng, { aim: aimFor(level, play.got) })
  if (!swap.valid) return null
  const got = { ...play.got }
  const add = (key, n) => { if (n) got[key] = (got[key] ?? 0) + n }
  // credits counts every piece once: removed, turned into a special, or furniture.
  for (const frame of match3.credits(swap.frames, MATERIALS)) {
    for (const [key, n] of Object.entries(frame.totals)) add(key, n)
    for (const [key, n] of Object.entries(frame.converted)) add(key, n)
    add('ice', frame.crates)
    add('pot', frame.cargo)
    add('special', frame.made)
  }
  return { board, rng: rng.state(), moves: play.moves - 1, got }
}

export const won = (level, play) => Object.entries(level.goals).every(([key, n]) => (play.got[key] ?? 0) >= n)

// How much of the order is filled, 0 and up. Pots and ice are worth more because they are harder.
export function progress(level, play) {
  let score = 0
  for (const [key, n] of Object.entries(level.goals)) {
    const weight = key === 'pot' ? 12 : key === 'ice' ? 4 : key === 'special' ? 5 : 1
    score += Math.min(n, play.got[key] ?? 0) * weight
  }
  // A pot nearer the floor is closer to home.
  if (level.goals.pot) play.board.cells.forEach((t, i) => { if (t.kind === match3.CARGO) score += Math.floor(i / play.board.w) })
  return score
}

export const legal = play => match3.legalMoves(play.board)
export const routeRules = level => ({ won: p => won(level, p), apply: (p, move) => apply(level, p, move) })
export const replayRoute = level => puzzleboard.routeWins(deal(level), level.route, routeRules(level))

// Follow the stored route while the player is still on it. Off the route, offer
// the swap that fills the most of the order now.
export function hint(level, play, history) {
  const used = history.length
  if (used < level.route.length && history.every((m, i) => m[0] === level.route[i][0] && m[1] === level.route[i][1]))
    return level.route[used]
  let best = null, most = -1
  for (const move of legal(play)) {
    const next = apply(level, play, move)
    if (next && progress(level, next) > most) { most = progress(level, next); best = move }
  }
  return best
}
