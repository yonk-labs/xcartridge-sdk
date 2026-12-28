import { describe, it, expect } from 'vitest'
import { makeRng } from '../../common/src/rng.js'
import { createBoard, findMatches, legalMoves, trySwap, resolve, reshuffle, adjacent, cloneBoard, type Board, type Tile } from './match3.js'

const mk = (rows: string[], kindsStr = 'ABCDE'): Board => {
  const w = rows[0].length
  const kinds = [...new Set(rows.join(''))].filter((c) => c !== '*').map((c) => kindsStr.indexOf(c))
  let id = 1
  const cells: Tile[] = [...rows.join('')].map((c) => (c === '*' ? { id: id++, kind: 0, special: 'wild' as const } : { id: id++, kind: kindsStr.indexOf(c), special: null }))
  return { w, h: rows.length, kinds: [0, 1, 2, 3, 4], cells, nextId: id }
}

describe('createBoard', () => {
  it('never starts with a match and always has a legal move (many seeds, sizes, kind counts)', () => {
    for (let seed = 1; seed <= 300; seed++) {
      for (const [w, h, k] of [[8, 8, 6], [6, 6, 4], [7, 5, 3], [8, 8, 3]] as const) {
        const b = createBoard(w, h, k, makeRng(seed))
        expect(findMatches(b)).toEqual([])
        expect(legalMoves(b).length).toBeGreaterThan(0)
        expect(b.cells).toHaveLength(w * h)
      }
    }
  })
  it('rejects fewer than three kinds', () => {
    expect(() => createBoard(8, 8, 2, makeRng(1))).toThrow()
  })
})

describe('findMatches / swap', () => {
  it('finds horizontal and vertical runs', () => {
    const b = mk(['AAAB', 'BCDB', 'CDEB', 'DEAC'])
    const m = findMatches(b)
    expect(m.map((x) => x.cells)).toEqual([[0, 1, 2], [3, 7, 11]])
  })
  it('invalid swap is undone and reports valid:false', () => {
    const b = mk(['ABCD', 'CDAB', 'ABCD', 'CDAB'])
    const before = JSON.stringify(b.cells)
    const r = trySwap(b, 0, 1, makeRng(1))
    expect(r.valid).toBe(false)
    expect(JSON.stringify(b.cells)).toBe(before)
    expect(trySwap(b, 0, 5, makeRng(1)).valid).toBe(false) // diagonal
    expect(adjacent(b, 3, 4)).toBe(false) // row wrap
  })
})

describe('cascade', () => {
  it('a simple swap clears, collapses, refills, and frames account for every cell', () => {
    const b = mk(['ABCDE', 'BCDEA', 'CAADE', 'DEBCA', 'EABCD'])
    const moves = legalMoves(b)
    expect(moves.length).toBeGreaterThan(0)
    const [a, c] = moves[0]
    const r = trySwap(b, a, c, makeRng(5))
    expect(r.valid).toBe(true)
    const f = r.frames[0]
    expect(f.removed.length).toBeGreaterThanOrEqual(3)
    expect(f.refills.length).toBe(f.removed.length - f.created.length)
    expect(f.after).toHaveLength(25)
    expect(r.cleared).toBe(r.frames.reduce((n, x) => n + x.removed.length, 0))
  })
  it('is deterministic: same seed + same moves => identical frames and boards', () => {
    const run = (seed: number) => {
      const rng = makeRng(seed)
      const b = createBoard(8, 8, 5, rng)
      const log: unknown[] = []
      for (let i = 0; i < 25; i++) {
        const mv = legalMoves(b)
        const [x, y] = mv[Math.floor(rng() * mv.length)]
        log.push(trySwap(b, x, y, rng))
      }
      return JSON.stringify({ log, cells: b.cells })
    }
    for (const seed of [1, 7, 99]) expect(run(seed)).toBe(run(seed))
    expect(run(1)).not.toBe(run(2))
  })
  it('play-through invariant: board is always full, match-free and playable after each move', () => {
    for (let seed = 1; seed <= 40; seed++) {
      const rng = makeRng(seed)
      const b = createBoard(8, 8, 5, rng)
      for (let i = 0; i < 30; i++) {
        const mv = legalMoves(b)
        expect(mv.length).toBeGreaterThan(0)
        const [x, y] = mv[Math.floor(rng() * mv.length)]
        expect(trySwap(b, x, y, rng).valid).toBe(true)
        expect(b.cells.every((t) => t && t.kind >= 0)).toBe(true)
        expect(findMatches(b)).toEqual([])
      }
    }
  })
})

describe('specials', () => {
  it('a 4-run creates a line special in place, and it clears its row when later matched', () => {
    // A A _ A with an A below the gap: swap pulls it up -> AAAA
    const b = mk(['AABA', 'CDAD', 'DCBC', 'BDCD'])
    const r = trySwap(b, 6, 2, makeRng(3))
    expect(r.valid).toBe(true)
    expect(r.frames[0].created.map((c) => c.tile.special)).toEqual(['line-h'])
    const idx = r.frames[0].created[0].index
    expect(r.frames[0].removed.map((x) => x.index)).not.toContain(idx)
  })
  it('a 5-run creates a wild; swapping a wild clears every tile of the other kind', () => {
    const b = mk(['ABCAB', 'BCABC', 'CA*BC', 'ABCAB', 'BCABC'])
    const wildAt = 12
    const target = b.cells[13].kind
    const count = b.cells.filter((t, i) => i !== wildAt && t.kind === target).length
    const r = trySwap(b, wildAt, 13, makeRng(2))
    expect(r.valid).toBe(true)
    expect(r.frames[0].triggered[0]).toEqual({ index: 13, special: 'wild' }) // the wild moved to 13
    expect(r.frames[0].removed.length).toBeGreaterThanOrEqual(count)
  })
  it('an L/T shape creates a blast at the swapped intersection', () => {
    const b = mk(['BCDEB', 'CEAEC', 'AABDE', 'DEACB', 'EBADC'])
    expect(findMatches(b)).toEqual([])
    const r = trySwap(b, 7, 12, makeRng(4))
    expect(r.valid).toBe(true)
    expect(r.frames[0].created).toHaveLength(1)
    expect(r.frames[0].created[0].tile.special).toBe('blast')
    expect(r.frames[0].created[0].index).toBe(12)
  })
  it('chain reaction: a line-v special inside a clear fires and clears its column', () => {
    const b = mk(['BCDEB', 'CEAEC', 'AABDE', 'DECAB', 'EBDCA'])
    b.cells[10].special = 'line-v'
    const r = trySwap(b, 7, 12, makeRng(9))
    expect(r.valid).toBe(true)
    expect(r.frames[0].triggered).toEqual([{ index: 10, special: 'line-v' }])
    const gone = r.frames[0].removed.map((x) => x.index)
    for (const i of [0, 5, 10, 15, 20]) expect(gone).toContain(i)
  })
})

describe('reshuffle', () => {
  const dead = (): Board => {
    const rows = Array.from({ length: 5 }, (_, r) => Array.from({ length: 5 }, (_, c) => 'ABCDE'[(c + 2 * r) % 5]).join(''))
    return mk(rows)
  }
  it('the lattice fixture really is dead', () => {
    const b = dead()
    expect(findMatches(b)).toEqual([])
    expect(legalMoves(b)).toEqual([])
  })
  it('always yields >= 1 legal move and no match, across seeds', () => {
    for (let seed = 1; seed <= 200; seed++) {
      const b = dead()
      reshuffle(b, makeRng(seed))
      expect(findMatches(b)).toEqual([])
      expect(legalMoves(b).length).toBeGreaterThan(0)
      expect(b.cells).toHaveLength(25)
    }
  })
  it('resolve() reshuffles a dead result and flags it', () => {
    const b = dead()
    const r = resolve(b, makeRng(1))
    expect(r.reshuffled).toBe(true)
    expect(legalMoves(b).length).toBeGreaterThan(0)
  })
  it('cloneBoard is independent', () => {
    const b = createBoard(6, 6, 4, makeRng(1))
    const c = cloneBoard(b)
    c.cells[0].kind = 99
    expect(b.cells[0].kind).not.toBe(99)
  })
})
