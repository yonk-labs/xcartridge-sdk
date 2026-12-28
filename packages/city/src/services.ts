// Civic services: coverage radius AND per-tick capacity, never radius alone. A building that is
// close to an overloaded station is NOT served. It is served only if it is inside a station's radius
// and that station still has spare capacity when its load arrives.
//
// Assignment is explicit and deterministic: buildings are visited in id order, each charged to its
// nearest station (ties: lowest station id) that can still carry the load. Each building is simply
// served or not, so a house next to a full fire station correctly reads as unserved.

import { manhattan } from '../../strategy-core/src/grid.js'
import { idx, type BuildingDef, type CityGrid } from './placement.js'

export type ServiceResult = {
  /** True per cell for buildings that ARE served (satellite cells inherit the
   *  anchor's verdict so the whole footprint lights up together). */
  served: boolean[]
  /** Load currently carried per station building id. */
  loadByStation: Record<number, number>
  /** Load units that wanted service but found no spare capacity in radius. */
  unservedLoad: number
}

/**
 * Load one building puts on a service: footprint area, charged once at the anchor. Level 0 (not yet
 * developed) puts no load.
 */
export const buildingLoad = (b: { w: number; h: number; level: number }): number =>
  b.level <= 0 ? 0 : Math.max(1, b.w * b.h)

/** Which buildings of service `kind` (a def with `service` set) serve which
 *  buildings, under radius AND capacity. `demands` filters candidate loads;
 *  default: every developed building demands every service. */
export const serviceCoverage = (
  g: CityGrid,
  defs: (kind: string) => BuildingDef | undefined,
  serviceKind: string,
  demands: (b: { kind: string; level: number }) => boolean = () => true,
): ServiceResult => {
  const served = new Array<boolean>(g.w * g.h).fill(false)
  const loadByStation: Record<number, number> = {}
  let unservedLoad = 0

  const stations = g.buildings.filter((b) => {
    const def = defs(b.kind)
    return b.level > 0 && def?.service !== undefined && def.kind === serviceKind
  })
  const loads = g.buildings
    .filter((b) => b.level > 0 && demands(b))
    .sort((a, b) => a.id - b.id) // id order = placement order: first built, first served

  for (const load of loads) {
    const weight = buildingLoad(load)
    const candidates = stations
      .map((s) => ({ s, d: manhattan(load.anchor, s.anchor), def: defs(s.kind)! }))
      .filter(({ d, def }) => d <= def.service!.radius)
      .sort((a, b) => a.d - b.d || a.s.id - b.s.id)
    const taker = candidates.find(
      ({ s, def }) => (loadByStation[s.id] ?? 0) + weight <= def.service!.capacity,
    )
    if (!taker) {
      unservedLoad += weight
      continue
    }
    loadByStation[taker.s.id] = (loadByStation[taker.s.id] ?? 0) + weight
    for (let y = load.anchor.y; y < load.anchor.y + load.h; y++)
      for (let x = load.anchor.x; x < load.anchor.x + load.w; x++) served[idx(g, { x, y })] = true
  }
  return { served, loadByStation, unservedLoad }
}

/**
 * City-wide effective coverage 0..100 for the demand meters: served load over total load. A city
 * with nothing to serve reads 100.
 */
export const effectiveCoveragePct = (g: CityGrid, result: ServiceResult): number => {
  const total = g.buildings.reduce((sum, b) => sum + buildingLoad(b), 0)
  if (total === 0) return 100
  return Math.trunc(((total - result.unservedLoad) * 100) / total)
}

/** All service kinds present in a catalog, so callers can iterate without
 *  hardcoding police/fire/school/health. */
export const serviceKinds = (catalog: BuildingDef[]): string[] =>
  catalog.filter((d) => d.service !== undefined).map((d) => d.kind)
