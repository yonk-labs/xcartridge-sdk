# Puzzle games

Two packages help. `match3` is a match-3 board. `puzzle-board` has undo, hints,
route search and track tracing for any puzzle you write.

## Match-3

A board is plain data. All randomness comes from the `rng` you pass in. Cells
are numbered row by row: `row * width + column`.

```js
import { makeRng } from '@xcartridge/runtime'
import { createBoard, legalMoves, trySwap, credits } from '@xcartridge/match3'

const rng = makeRng(103)
const board = createBoard(6, 6, 5, rng)
const [a, b] = legalMoves(board)[0]
const swap = trySwap(board, a, b, rng)
console.log(swap.valid, swap.cleared >= 3, legalMoves(board).length > 0) // => true true true

const paid = credits(swap.frames, ['red', 'blue', 'green', 'gold', 'violet'])
const total = paid.reduce((sum, frame) => sum + Object.values(frame.totals).reduce((x, y) => x + y, 0), 0)
console.log(total === swap.cleared) // => true
```

- `trySwap` changes the board. An invalid swap leaves it as it was.
- `frames` lists each cascade step: matches, removed tiles, new specials, falls
  and refills. Animate from these.
- A new board has no ready match and at least one legal move. A dead board is
  reshuffled and `reshuffled` is true.
- Four in a row makes a line clearer. Five makes a wild. An L or T shape makes a
  3x3 blast.
- `credits(frames, effects)` counts each removed tile once, even when matches
  overlap. `effects[kind]` names what that kind is worth.
- Save the board and the rng's `state()` together.

### Shapes, obstacles and combos

All of these are off unless you ask. A `layout` puts `WALL`, `CRATE` or `CARGO`
in a cell, with `0` for an ordinary tile. Walls are holes. A crate breaks when a
match beside it clears. Cargo falls and leaves at the bottom. `squares` makes
2x2 matches leave a tile that flies to a target. `combos` makes swapping two
special tiles combine them.

```js
import { makeRng } from '@xcartridge/runtime'
import { createBoard, legalMoves, WALL, CRATE, CARGO } from '@xcartridge/match3'

const layout = Array(36).fill(0)
layout[0] = WALL
layout[2] = CARGO
layout[21] = CRATE
const board = createBoard(6, 6, 5, makeRng(7), { layout, squares: true, combos: true })
console.log(board.cells[0].kind, board.cells[2].kind, board.cells[21].kind) // => -1 -2 -3
console.log(legalMoves(board).length > 0) // => true
```

## Undo and hints

`editBoard` applies a change to a copy and remembers the old board. `nextHint`
searches breadth first with a hard limit. It returns `hint`, `complete`,
`exhausted` (no solution) or `unknown` (hit the limit). Keep money and claims
out of the undo journal.

```js
import { editBoard, undoBoard, nextHint } from '@xcartridge/puzzle-board'

const flip = (lights, i) => {
  for (const j of [i - 1, i, i + 1]) if (j >= 0 && j < 3) lights[j] ^= 1
  return lights
}
let journal = { board: [1, 0, 0], revision: 0, history: [] }
const hint = nextHint(journal.board, {
  key: b => b.join(''), moves: () => [0, 1, 2], won: b => b.every(Boolean), apply: flip, budget: 100,
})
console.log(hint.kind, hint.move) // => hint 2

journal = editBoard(journal, journal.revision, b => !!flip(b, hint.move))
console.log(journal.board.join('')) // => 111
journal = undoBoard(journal)
console.log(journal.board.join(''), journal.revision) // => 100 2
```

`editBoard` returns `null` when the revision is stale or your change returns
false. Run big searches in `runtime.replaceableWorker`.

## Prove a level can be won

`findRoute` is a beam search for boards too large for `nextHint`. Store the
route next to the level and replay it in your tests with `routeWins`. A rule
change that breaks a shipped level then fails there.

```js
import { findRoute, routeWins } from '@xcartridge/puzzle-board'

const rules = {
  won: n => n === 25,
  apply: (n, move) => (move === 'double' ? n * 2 : n + 3),
}
const { solved, path } = findRoute(2, {
  ...rules, key: String, moves: () => ['double', 'add'],
  score: n => -Math.abs(25 - n), width: 20, depth: 10,
})
console.log(solved, routeWins(2, path, rules)) // => true true
```

`solved: false` means no route was found within `width` and `depth`. It does
not prove there is none. `apply` must be repeatable: seed any refill from the
board itself. To give hints without leaking future refills, search a copy with a
different refill seed.

`testkit.tuneDifficulty(settings, target, trials, play)` picks the setting whose
win rate is closest to your target. See
[Testing and balance](testing-and-balance.md).

## Track puzzles

`traceRoute(tiles, width, ports, start, exit)` follows two-ended tiles. Ports
are 0 north, 1 east, 2 south and 3 west. `ports[tile]` names the two sides that
tile joins.

```js
import { traceRoute } from '@xcartridge/puzzle-board'

const ports = [[1, 3], [0, 2]] // straight across, straight down
const row = traceRoute([0, 0, 0], 3, ports, { cell: 0, port: 3 }, { cell: 2, port: 1 })
console.log(row.won, row.stop, row.path.size) // => true boundary 3
const broken = traceRoute([0, 1, 0], 3, ports, { cell: 0, port: 3 }, { cell: 2, port: 1 })
console.log(broken.won, broken.stop) // => false blocked
```

## Samples

`puzzle` (toggle board with hints), `routing-puzzle` (track) and
`match3-combat` (match-3 with a clock). See [Samples](samples.md).
