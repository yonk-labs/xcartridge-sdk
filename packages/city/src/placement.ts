// Placement rules, the city builder's main verb. Multi-tile rectangular footprints anchored at
// their MIN corner. Validity is WHOLE-FOOTPRINT (every cell in bounds, free and terrain-OK): a
// footprint that clips one road or water tile is rejected as a whole, never clipped. Adjacency rules
// (touchRoad) are per kind. Bulldozing any tile of a footprint removes the whole building and
// refunds per policy.
//
// State is plain serializable data (flat arrays and a building list), no classes. Terrain is a
// per-cell number tag; what is buildable is the game's call, injected as a predicate, so this
// package never hardcodes "water".

import { type Cell, inBounds, key as cellKey } from '../../strategy-core/src/grid.js'

export type ZoneLetter = 'R' | 'C' | 'I'

export type BuildingDef = {
  kind: string
  /** Footprint dimensions in tiles, extending +x/+y from the anchor. */
  w: number
  h: number
  cost: number
  /** RCI grouping for demand meters; omit for civic/utility buildings. */
  zone?: ZoneLetter
  /** Adjacency rule: some footprint cell must be 4-adjacent to a road. */
  touchRoad?: boolean
  maxLevel?: number
  /** Housing capacity per building level (R). */
  housingPerLevel?: number
  /** Jobs provided per building level (C/I). */
  jobsPerLevel?: number
  /**
   * Civic service: coverage radius (manhattan) AND per-tick capacity. Radius alone would serve an
   * overloaded station's whole neighborhood.
   */
  service?: { radius: number; capacity: number }
  /** Utility plant: power injected into the adjacent road network. */
  powerOutput?: number
  /** Power drawn per building level. */
  powerDemandPerLevel?: number
}

export type Building = {
  id: number
  kind: string
  anchor: Cell
  w: number
  h: number
  level: number
}

export type CityGrid = {
  w: number
  h: number
  /** Terrain tag per cell; buildability decided by the injected predicate. */
  terrain: number[]
  /** Road layer — roads coexist with zoning but block building footprints. */
  roads: boolean[]
  /** Building id per occupied cell, -1 when free. Satellites point at the same
   *  id as the anchor, so a multi-tile building is never double-counted and
   *  bulldoze from any tile finds the whole building. */
  occupant: number[]
  buildings: Building[]
  nextId: number
}

/** Returns the array index of a cell. */
export const idx = (g: { w: number }, c: Cell): number => c.y * g.w + c.x

/** Returns an empty city grid of the given size and optional terrain. */
export const newGrid = (w: number, h: number, terrain?: number[]): CityGrid => {
  if (w <= 0 || h <= 0) throw new RangeError('grid dimensions must be positive')
  const n = w * h
  if (terrain && terrain.length !== n) throw new RangeError('terrain length must be w*h')
  return {
    w,
    h,
    terrain: terrain ? [...terrain] : new Array<number>(n).fill(0),
    roads: new Array<boolean>(n).fill(false),
    occupant: new Array<number>(n).fill(-1),
    buildings: [],
    nextId: 1,
  }
}

/** Returns a copy of the grid that can be changed without affecting the original. */
export const cloneGrid = (g: CityGrid): CityGrid => ({
  ...g,
  terrain: [...g.terrain],
  roads: [...g.roads],
  occupant: [...g.occupant],
  buildings: g.buildings.map((b) => ({ ...b, anchor: { ...b.anchor } })),
})

/** Every cell of a footprint anchored at `at`, min-corner convention. */
export const footprintCells = (def: { w: number; h: number }, at: Cell): Cell[] => {
  const out: Cell[] = []
  for (let y = at.y; y < at.y + def.h; y++)
    for (let x = at.x; x < at.x + def.w; x++) out.push({ x, y })
  return out
}

export type PlacementFailure =
  | 'out-of-bounds'
  | 'occupied'
  | 'terrain'
  | 'no-road-access'

export type PlacementCheck = { ok: true } | { ok: false; reason: PlacementFailure; cell?: Cell }

/**
 * Whole-footprint validity: all cells in bounds, free of buildings and roads, and terrain-OK, then
 * the adjacency rule. The first bad cell rejects the whole footprint; there is no partial
 * placement.
 */
export const canPlace = (
  g: CityGrid,
  def: BuildingDef,
  at: Cell,
  terrainOk: (terrain: number) => boolean = () => true,
): PlacementCheck => {
  const cells = footprintCells(def, at)
  for (const c of cells) {
    if (!inBounds(c, g.w, g.h)) return { ok: false, reason: 'out-of-bounds', cell: c }
    const i = idx(g, c)
    if (g.occupant[i] !== -1 || g.roads[i]) return { ok: false, reason: 'occupied', cell: c }
    if (!terrainOk(g.terrain[i])) return { ok: false, reason: 'terrain', cell: c }
  }
  if (def.touchRoad) {
    const seen = new Set<string>(cells.map(cellKey))
    const touches = cells.some((c) =>
      [
        { x: c.x + 1, y: c.y },
        { x: c.x - 1, y: c.y },
        { x: c.x, y: c.y + 1 },
        { x: c.x, y: c.y - 1 },
      ].some((n) => !seen.has(cellKey(n)) && inBounds(n, g.w, g.h) && g.roads[idx(g, n)]),
    )
    if (!touches) return { ok: false, reason: 'no-road-access' }
  }
  return { ok: true }
}

/** Place a building, charging `def.cost` from nothing — treasury is the game's
 *  ledger (compose with strategy-core ledger); this returns the new grid and
 *  the placed building, or the failure reason unchanged-state. */
export const place = (
  g: CityGrid,
  def: BuildingDef,
  at: Cell,
  terrainOk?: (terrain: number) => boolean,
): { grid: CityGrid; building?: Building; error?: PlacementFailure } => {
  const check = canPlace(g, def, at, terrainOk)
  if (!check.ok) return { grid: g, error: check.reason }
  const grid = cloneGrid(g)
  const building: Building = {
    id: grid.nextId,
    kind: def.kind,
    anchor: { ...at },
    w: def.w,
    h: def.h,
    level: 1,
  }
  grid.nextId++
  for (const c of footprintCells(def, at)) grid.occupant[idx(grid, c)] = building.id
  grid.buildings.push(building)
  return { grid, building }
}

/** Set/clear a road tile. Roads are their own layer: they conduct utilities
 *  and satisfy touchRoad, but block footprints (canPlace rejects overlap). */
export const setRoad = (g: CityGrid, at: Cell, has: boolean): CityGrid => {
  if (!inBounds(at, g.w, g.h)) return g
  const grid = cloneGrid(g)
  grid.roads[idx(grid, at)] = has
  return grid
}

/** Returns the building occupying a cell, or undefined. */
export const buildingAt = (g: CityGrid, at: Cell): Building | undefined => {
  if (!inBounds(at, g.w, g.h)) return undefined
  const id = g.occupant[idx(g, at)]
  return id === -1 ? undefined : g.buildings.find((b) => b.id === id)
}

/**
 * Bulldozing any tile of a footprint removes the WHOLE building. Refund =
 * floor(cost * refundPct / 100). The policy is the caller's, so partial, full and no refund are one
 * parameter. Bulldozing an empty tile is a no-op with refund 0.
 */
export const bulldoze = (
  g: CityGrid,
  at: Cell,
  defOf: (kind: string) => BuildingDef | undefined,
  refundPct: number,
): { grid: CityGrid; removed?: Building; refund: number } => {
  const target = buildingAt(g, at)
  if (!target) return { grid: g, refund: 0 }
  const grid = cloneGrid(g)
  for (let i = 0; i < grid.occupant.length; i++)
    if (grid.occupant[i] === target.id) grid.occupant[i] = -1
  grid.buildings = grid.buildings.filter((b) => b.id !== target.id)
  const def = defOf(target.kind)
  const refund = def ? Math.floor((def.cost * refundPct) / 100) : 0
  return { grid, removed: target, refund }
}
