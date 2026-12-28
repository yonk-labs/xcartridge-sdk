// ASCII string-row level format. A level is `string[]`, one string per row, one glyph per tile.
//
// Hand-written level strings fail silently in two ways: a row one char short (the last column is
// void) and a mistyped glyph (becomes empty air). This reports ALL problems in one pass, so an
// author fixes a whole level per run, not one glyph per run.
//
// Pure data: no DOM, no rng, no I/O.

export type TileKind = 'empty' | 'solid' | 'oneway' | 'hazard'
/** A glyph is a tile kind, a marker (spawn/exit/pickup/anything), or both. Markers sit on empty air unless `tile` says otherwise. */
export type GlyphDef = { tile?: TileKind; marker?: string }
export type Legend = Record<string, GlyphDef>
export type Cell = { col: number; row: number }

export const DEFAULT_LEGEND: Legend = {
  '.': { tile: 'empty' },
  ' ': { tile: 'empty' },
  '#': { tile: 'solid' },
  '-': { tile: 'oneway' },
  '^': { tile: 'hazard' },
  P: { marker: 'spawn' },
  X: { marker: 'exit' },
  o: { marker: 'pickup' },
}

export type RoomIssueCode =
  | 'no-rows' | 'row-length' | 'row-count' | 'unknown-glyph'
  | 'missing-spawn' | 'missing-exit' | 'multiple-spawn' | 'multiple-exit'

export type RoomIssue = { code: RoomIssueCode; message: string; row?: number; col?: number }

export type Room = {
  name: string
  width: number
  height: number
  /** Row-major, row * width + col. */
  tiles: TileKind[]
  /** marker name -> every cell carrying it, in reading order. */
  markers: Record<string, Cell[]>
  spawn: Cell
  exit: Cell
  pickups: Cell[]
  /**
   * Tile at a cell. Out of bounds: left/right are SOLID (walls of the world), above the top is
   * EMPTY (you may jump out of view), below the bottom is EMPTY (a pit — the caller decides what
   * falling out means).
   */
  tileAt(col: number, row: number): TileKind
}

export type LoadOpts = {
  name?: string
  /** Merged over DEFAULT_LEGEND. */
  legend?: Legend
  /** If set, every row must be exactly this wide and the room exactly this tall. */
  width?: number
  height?: number
  /** Default true. Turn off for non-goal rooms (title screens, arenas). */
  requireSpawn?: boolean
  requireExit?: boolean
}

export class RoomError extends Error {
  constructor(readonly room: string, readonly issues: RoomIssue[]) {
    super(`room ${room}: ${issues.length} problem(s)\n` + issues.map((i) => `  - ${i.message}`).join('\n'))
    this.name = 'RoomError'
  }
}

const where = (name: string, row: number, col?: number) => `room ${name} row ${row}${col === undefined ? '' : ` col ${col}`}`

/** Every problem with a level, without throwing. Empty array = valid. */
export function validateRoom(rows: readonly string[], opts: LoadOpts = {}): RoomIssue[] {
  const name = opts.name ?? '?'
  const legend = { ...DEFAULT_LEGEND, ...opts.legend }
  const issues: RoomIssue[] = []
  if (rows.length === 0) return [{ code: 'no-rows', message: `room ${name}: no rows` }]
  const width = opts.width ?? rows[0].length
  if (opts.height !== undefined && rows.length !== opts.height)
    issues.push({ code: 'row-count', message: `room ${name}: ${rows.length} rows, expected ${opts.height}` })
  let spawns = 0
  let exits = 0
  rows.forEach((line, row) => {
    if (line.length !== width)
      issues.push({ code: 'row-length', row, message: `${where(name, row)}: ${line.length} cols, expected ${width}` })
    for (let col = 0; col < line.length; col++) {
      const g = legend[line[col]]
      if (!g) {
        issues.push({ code: 'unknown-glyph', row, col, message: `${where(name, row, col)}: unknown glyph ${JSON.stringify(line[col])}` })
        continue
      }
      if (g.marker === 'spawn') spawns++
      if (g.marker === 'exit') exits++
    }
  })
  if ((opts.requireSpawn ?? true) && spawns === 0) issues.push({ code: 'missing-spawn', message: `room ${name}: no spawn` })
  if ((opts.requireExit ?? true) && exits === 0) issues.push({ code: 'missing-exit', message: `room ${name}: no exit` })
  if (spawns > 1) issues.push({ code: 'multiple-spawn', message: `room ${name}: ${spawns} spawns, expected 1` })
  if (exits > 1) issues.push({ code: 'multiple-exit', message: `room ${name}: ${exits} exits, expected 1` })
  return issues
}

/** Parse + validate. Throws RoomError carrying every issue. */
export function loadRoom(rows: readonly string[], opts: LoadOpts = {}): Room {
  const issues = validateRoom(rows, opts)
  const name = opts.name ?? '?'
  if (issues.length) throw new RoomError(name, issues)
  const legend = { ...DEFAULT_LEGEND, ...opts.legend }
  const width = rows[0].length
  const height = rows.length
  const tiles: TileKind[] = []
  const markers: Record<string, Cell[]> = {}
  for (let row = 0; row < height; row++)
    for (let col = 0; col < width; col++) {
      const g = legend[rows[row][col]]
      tiles.push(g.tile ?? 'empty')
      if (g.marker) (markers[g.marker] ??= []).push({ col, row })
    }
  const tileAt = (col: number, row: number): TileKind =>
    col < 0 || col >= width ? 'solid' : row < 0 || row >= height ? 'empty' : tiles[row * width + col]
  return {
    name, width, height, tiles, markers,
    spawn: markers.spawn?.[0] ?? { col: 0, row: 0 },
    exit: markers.exit?.[0] ?? { col: 0, row: 0 },
    pickups: markers.pickup ?? [],
    tileAt,
  }
}
