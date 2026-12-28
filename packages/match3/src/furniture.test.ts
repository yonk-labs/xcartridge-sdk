import { expect, test } from 'vitest'
import { makeRng } from '../../common/src/rng.js'
import { CARGO, CRATE, WALL, adjacent, createBoard, findMatches, legalMoves, resolve, trySwap, type Board, type Special, type Tile } from './match3.js'

const KEY: Record<string, number> = { '#': WALL, v: CARGO, o: CRATE }
const mk = (rows: string[], specials: Record<number, Special> = {}, extra: Partial<Board> = {}): Board => {
  const cells: Tile[] = [...rows.join('')].map((c, i) => ({ id: i + 1, kind: KEY[c] ?? 'ABCDEF'.indexOf(c), special: specials[i] ?? null }))
  return { w: rows[0].length, h: rows.length, kinds: [0, 1, 2, 3, 4], cells, nextId: cells.length + 1, ...extra }
}
const kinds = (b: Board, k: number) => b.cells.flatMap((t, i) => (t.kind === k ? [i] : []))

test('walls stay put, crates break beside a match, and every cell stays filled', () => {
  const b = mk(['#ABCD#', 'BCDAAB', 'CDooBC', 'DABBAD', 'ABCDBC', '#CDAC#'])
  const r = trySwap(b, 13, 14, makeRng(1)) // a crate cannot be dragged
  expect(r.valid).toBe(false)
  for (let seed = 1; seed < 200; seed++) {
    const layout = [...'#.vv.#' + '......' + '.oooo.' + '......' + 'o....o' + '#....#'].map((c) => KEY[c] ?? 0)
    const g = createBoard(6, 6, 5, makeRng(seed), { layout, squares: true, combos: true }), rng = makeRng(seed + 1), walls = kinds(g, WALL)
    for (let k = 0; k < 25; k++) {
      const moves = legalMoves(g); expect(moves.length).toBeGreaterThan(0)
      const [x, y] = moves[Math.floor(rng() * moves.length)], crates = kinds(g, CRATE).length, res = trySwap(g, x, y, rng)
      expect(res.valid).toBe(true); expect(findMatches(g)).toEqual([]); expect(kinds(g, WALL)).toEqual(walls)
      expect(new Set(g.cells.map((t) => t.id)).size).toBe(36); expect(g.cells.every(Boolean)).toBe(true)
      const broke = res.frames.flatMap((f) => f.removed).filter((q) => q.tile.kind === CRATE).length
      expect(crates - kinds(g, CRATE).length).toBe(broke)
    }
  }
}, 20_000)
test('cargo falls, is never cleared by a special, and leaves at the bottom', () => {
  const b = mk(['ABCDE', 'BCvEA', 'CDAAB', 'DEBCA', 'EABCD'], { 13: 'line-v' })
  b.cells[7].kind = CARGO
  const layout = Array(25).fill(0); layout[2] = CARGO
  let out = 0
  for (let seed = 1; seed < 60; seed++) {
    const g = createBoard(5, 5, 4, makeRng(seed), { layout }), rng = makeRng(seed)
    for (let k = 0; k < 40 && kinds(g, CARGO).length; k++) {
      const m = legalMoves(g), r = trySwap(g, ...m[Math.floor(rng() * m.length)], rng)
      for (const f of r.frames) for (const q of f.removed) if (q.tile.kind === CARGO) { out++; expect(q.index).toBeGreaterThanOrEqual(20) }
    }
  }
  expect(out).toBeGreaterThan(20)
})
test('a square leaves a seek, and a fired seek flies where it is aimed', () => {
  const b = mk(['ABCDE', 'CAADB', 'DABCA', 'EBCDC', 'CDEBD'], {}, { squares: true })
  b.cells[12].kind = 1; b.cells[11].kind = 0; b.cells[17].kind = 0 // swap 12<->17 completes 6,7,11,12
  const r = trySwap(b, 17, 12, makeRng(3))
  expect(r.valid).toBe(true); expect(r.frames[0].created[0]).toMatchObject({ index: 12, tile: { special: 'seek' } })
  const c = mk(['ABCDE', 'CDEAB', 'AABAC', 'DECBD', 'BCDEA'], { 11: 'seek' })
  const s = trySwap(c, 12, 13, makeRng(2), { aim: () => 24 })
  expect(s.frames[0].triggered[0]).toEqual({ index: 11, special: 'seek', to: 24 })
  expect(s.frames[0].removed.map((q) => q.index)).toContain(24)
})
test('two specials combine only when the board allows it', () => {
  const rows = ['ABCDE', 'BCDEA', 'CDEAB', 'DEABC', 'EABCD'], sp: Record<number, Special> = { 11: 'line-h', 12: 'line-v' }
  expect(trySwap(mk(rows, sp), 11, 12, makeRng(1)).valid).toBe(false)
  const count = (x: Special, y: Special) => { const b = mk(rows, { 11: x, 12: y }, { combos: true }); return trySwap(b, 11, 12, makeRng(1)).frames[0].removed.length }
  expect(count('line-h', 'line-v')).toBe(9)
  expect(count('line-h', 'blast')).toBe(21)
  expect(count('blast', 'blast')).toBe(25)
  expect(count('wild', 'wild')).toBe(25)
  expect(count('wild', 'line-h')).toBeGreaterThan(12)
  expect(count('seek', 'seek')).toBeGreaterThanOrEqual(8)
  expect(adjacent(mk(rows), 11, 12)).toBe(true)
})
test('clear removes a chosen cell and settles the board', () => {
  const b = mk(['ABCDE', 'BCoEA', 'CDEAB', 'DEABC', 'EABCD'])
  const r = resolve(b, makeRng(1), [-1, -1], { clear: [7] })
  expect(r.frames[0].removed.map((q) => q.index)).toContain(7); expect(kinds(b, CRATE)).toEqual([])
})
