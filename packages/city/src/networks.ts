// Utility networks per connected component (as in Micropolis's power flood). Roads and pipes are
// the conductive graph; producers inject supply into the component they touch; buildings draw from
// the component they touch. A component with NO producer carries nothing: a road network that never
// reaches a plant leaves its buildings unserved, however much power exists elsewhere.
//
// Supply vs demand is solved PER COMPONENT: an undersupplied component browns out proportionally
// instead of failing outright, and a healthy one is untouched by another's shortage.

import { neighbors4, inBounds } from '../../strategy-core/src/grid.js'
import { connectedComponents } from './components.js'
import { idx, type BuildingDef, type CityGrid } from './placement.js'

export type PowerResult = {
  /** Component id per cell (-1 = not a conductor). */
  compOf: number[]
  /** Per-component brownout factor 0..1: supply/demand, 1 when demand is 0. */
  factorByComp: number[]
  /** Per-component supply/demand totals. */
  supplyByComp: number[]
  demandByComp: number[]
  /** Power ratio available to the building on each cell (0 where unserved).
   *  Satellite cells inherit their anchor's ratio. */
  powerAt: number[]
}

/** Buildings touching conductors: a building draws from (or injects into) any
 *  conductor 4-adjacent to any of its footprint cells. A building with no
 *  adjacent conductor is off-grid by definition. */
const adjacentComps = (g: CityGrid, compOf: number[], b: { anchor: { x: number; y: number }; w: number; h: number }): Set<number> => {
  const out = new Set<number>()
  for (let y = b.anchor.y; y < b.anchor.y + b.h; y++)
    for (let x = b.anchor.x; x < b.anchor.x + b.w; x++)
      for (const n of neighbors4({ x, y })) {
        if (!inBounds(n, g.w, g.h)) continue
        const c = compOf[idx(g, n)]
        if (c !== -1) out.add(c)
      }
  return out
}

/** Solve power over the conductor graph. `conducts(i)` defaults to roads;
 *  pass a different predicate for pipes or a combined network. */
export const solvePower = (
  g: CityGrid,
  defs: (kind: string) => BuildingDef | undefined,
  conducts: (i: number) => boolean = (i) => g.roads[i],
): PowerResult => {
  const n = g.w * g.h
  const { compOf, compCount } = connectedComponents(n, conducts, (i) =>
    neighbors4({ x: i % g.w, y: Math.floor(i / g.w) })
      .filter((c) => inBounds(c, g.w, g.h))
      .map((c) => idx(g, c)),
  )
  const supplyByComp = new Array<number>(compCount).fill(0)
  const demandByComp = new Array<number>(compCount).fill(0)
  const factorByComp = new Array<number>(compCount).fill(1)
  const powerAt = new Array<number>(n).fill(0)

  // Producers inject; consumers draw. Both are per-component sums; a building
  // touching two components splits nothing — it injects/draws in each (rare,
  // and honest: it's physically connected to both).
  const ratioByBuilding = new Map<number, number>()
  for (const b of g.buildings) {
    if (b.level <= 0) continue
    const def = defs(b.kind)
    if (!def) continue
    const comps = adjacentComps(g, compOf, b)
    if (comps.size === 0) {
      ratioByBuilding.set(b.id, 0)
      continue
    }
    for (const c of comps) {
      supplyByComp[c] += def.powerOutput ?? 0
      demandByComp[c] += (def.powerDemandPerLevel ?? 0) * b.level
    }
  }
  for (let c = 0; c < compCount; c++)
    factorByComp[c] = demandByComp[c] <= 0 ? 1 : Math.min(1, supplyByComp[c] / demandByComp[c])

  for (const b of g.buildings) {
    if (b.level <= 0) continue
    if (!ratioByBuilding.has(b.id)) {
      const comps = [...adjacentComps(g, compOf, b)]
      // Worst component wins: a building spanning two grids can't average its
      // way out of a brownout.
      ratioByBuilding.set(b.id, Math.min(...comps.map((c) => factorByComp[c])))
    }
    const ratio = ratioByBuilding.get(b.id)!
    for (let y = b.anchor.y; y < b.anchor.y + b.h; y++)
      for (let x = b.anchor.x; x < b.anchor.x + b.w; x++) powerAt[idx(g, { x, y })] = ratio
  }
  return { compOf, factorByComp, supplyByComp, demandByComp, powerAt }
}
