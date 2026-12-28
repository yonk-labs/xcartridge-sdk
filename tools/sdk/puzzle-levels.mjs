// Builds the level data for the puzzle-levels sample.
//   node tools/sdk/puzzle-levels.mjs            write levels.js
//   node tools/sdk/puzzle-levels.mjs --report   also print win rates for two pilots
// Change a shape, goal or seed below, run it, and commit the new levels.js.
import { mkdtempSync, rmSync, writeFileSync, cpSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'
import 'tsx'

const root = fileURLToPath(new URL('../../', import.meta.url))
const source = join(root, 'sdk/examples-puzzle-levels')
const { sdkBundle } = await import('../../sdk/cli/components.ts')
const { findRoute } = await import('../../sdk/puzzle-board/index.ts')
const { tuneDifficulty } = await import('../../sdk/testkit/index.ts')
const { makeRng } = await import('../../sdk/runtime/index.ts')

// The rules run against the same bundle a scaffolded game gets.
const work = mkdtempSync(join(tmpdir(), 'levels-'))
writeFileSync(join(work, 'sdk.js'), sdkBundle(join(root, 'sdk'), ['match3', 'puzzle-board', 'runtime']))
writeFileSync(join(work, 'package.json'), '{"type":"module"}')
cpSync(join(source, 'rules.js'), join(work, 'rules.js'))
const rules = await import(pathToFileURL(join(work, 'rules.js')))

// `target` is the share of casual players who should pass. It falls as levels go on.
const plans = [
  { name: 'Seed Tray', seed: 11, target: 0.95, goals: { leaf: 18, berry: 18 },
    rows: ['......', '......', '......', '......', '......', '......'] },
  { name: 'Round Bed', seed: 24, target: 0.9, goals: { sun: 20, dew: 20 },
    rows: ['#....#', '......', '......', '......', '......', '#....#'] },
  { name: 'First Frost', seed: 37, target: 0.85, goals: { ice: 6, bloom: 10 },
    rows: ['.......', '.......', '.......', '..ii...', '.......', 'ii...ii', 'i.....i'] },
  { name: 'Two by Two', seed: 41, target: 0.8, squares: true, goals: { special: 4, leaf: 14 },
    rows: ['.......', '.......', '.......', '...#...', '.......', '.......', '.......'] },
  { name: 'Potting Day', seed: 53, target: 0.75, squares: true, goals: { pot: 2, berry: 14 },
    rows: ['.o...o.', '.......', '.......', '.......', '.......', '.......', '#.....#'] },
  { name: 'Sun Trap', seed: 61, target: 0.72, squares: true, combos: true, goals: { special: 6, sun: 20 },
    rows: ['##...##', '#.....#', '.......', '.......', '.......', '#.....#', '##...##'] },
  { name: 'Cold Frame', seed: 75, target: 0.68, squares: true, combos: true, goals: { ice: 10, dew: 16 },
    rows: ['.......', '.ii.ii.', '.i...i.', '.......', '.i...i.', '.ii.ii.', '.......'] },
  { name: 'Root Cellar', seed: 82, target: 0.64, squares: true, goals: { pot: 2, ice: 6 },
    rows: ['o..o..o', '.......', '.......', '.#...#.', '.......', '.ii.ii.', '.i...i.'] },
  { name: 'Split Terrace', seed: 97, target: 0.6, squares: true, combos: true, goals: { bloom: 18, leaf: 18, special: 5 },
    rows: ['...#...', '...#...', '.......', '.......', '.......', '...#...', '...#...'] },
  { name: 'Midwinter', seed: 103, target: 0.55, squares: true, combos: true, goals: { pot: 2, ice: 8, sun: 16, special: 4 },
    rows: ['#o...o#', '.......', '.......', '..i.i..', '.......', 'ii...ii', '#i...i#'] },
]

// A casual player: often takes the swap that fills the most right now, otherwise any swap.
// Returns how many swaps the level took, or Infinity if `limit` was not enough.
function casual(level, random, care, limit) {
  let play = rules.deal({ ...level, moves: limit })
  for (let used = 0; ; used++) {
    if (rules.won(level, play)) return used
    if (!play.moves) return Infinity
    const moves = rules.legal(play)
    let next = null
    if (random() < care) {
      let most = -1
      for (const move of moves) {
        const tried = rules.apply(level, play, move)
        if (tried && rules.progress(level, tried) > most) { most = rules.progress(level, tried); next = tried }
      }
    } else next = rules.apply(level, play, moves[Math.floor(random() * moves.length)])
    play = next
  }
}

const report = process.argv.includes('--report')
const levels = plans.map(({ target, ...plan }, index) => {
  // Every trial plays this level's own deal. Only the player changes between trials.
  // The player ignores the move limit, so play each trial once and reuse it for every limit.
  const needed = Array.from({ length: 40 }, (_, trial) => casual(plan, makeRng(1000 * index + trial + 1), 0.6, 34))
  const tuned = tuneDifficulty(Array.from({ length: 27 }, (_, i) => i + 8), target, needed.length,
    (moves, trial) => needed[trial] <= moves)
  let moves = tuned.best.setting
  const level = { ...plan, moves }
  const found = findRoute(rules.deal({ ...level, moves: 40 }), {
    ...rules.routeRules(level),
    moves: rules.legal,
    key: p => p.rng + ':' + p.board.cells.map(t => t.kind + (t.special ?? '')).join() + JSON.stringify(p.got),
    score: p => rules.progress(level, p),
    width: 60, depth: 40,
  })
  if (!found.solved) throw Error('No route for ' + plan.name + '. Change its seed or goals.')
  // The tuned count must leave room for the proof.
  level.moves = Math.max(moves, found.path.length)
  level.route = found.path
  if (report) {
    const rate = care => {
      let wins = 0
      for (let trial = 0; trial < 100; trial++) wins += casual(level, makeRng(50000 + 100 * index + trial), care, level.moves) <= level.moves
      return wins + '%'
    }
    console.log(`${index + 1} ${plan.name}: ${level.moves} moves, route ${found.path.length}, sensible ${rate(0.6)}, careless ${rate(0)}`)
  }
  return level
})
rmSync(work, { recursive: true, force: true })
writeFileSync(join(source, 'levels.js'),
  '// Made by tools/sdk/puzzle-levels.mjs. Do not edit by hand.\n' +
  'export default [\n' + levels.map(l => '  ' + JSON.stringify(l)).join(',\n') + '\n]\n')
console.log('Wrote ' + levels.length + ' levels')
