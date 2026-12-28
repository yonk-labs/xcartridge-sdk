// Citizen needs, satisfaction, happiness, then growth or exodus pressure.
//
// Returns diminish on purpose. A need met by a flat utility (nothing changes until stock hits zero)
// gives the sim no gradient: a city at 10% supply reads the same as one at 90% until everyone
// starves at once. So every need maps its met ratio through a CONCAVE curve, sqrt(clamp01(ratio)):
// the first unit of supply matters most and every partial shortage is visible.

import { type BuildingDef, type CityGrid } from './placement.js'

/** Returns the value limited to 0..1. */
export const clamp01 = (v: number): number => (v < 0 ? 0 : v > 1 ? 1 : v)

/** Concave satisfaction: ratio 0 → 0, 0.25 → 0.5, 1 → 1. Over-supply (>1)
 *  buys nothing — surplus capacity is insurance, not happiness. */
export const diminishing = (ratio: number): number => Math.sqrt(clamp01(ratio))

/** The needs a tile can feel. Each is a met-RATIO (0..1+), not a boolean:
 *  power/water come from the utility network's per-cell factor, services from
 *  serviceCoverage (served = 1, else 0 — already capacity-true), jobs from the
 *  city-wide jobs/workforce ratio (a city aggregate every tile shares). */
export type NeedRatios = {
  power: number
  water: number
  services: number
  jobs: number
}

export type NeedWeights = { power: number; water: number; services: number; jobs: number }

/** Weights sum to 100. */
export const defaultNeedWeights: NeedWeights = { power: 30, water: 20, services: 25, jobs: 25 }

/** Per-tile satisfaction 0..100: weighted sum of diminishing(need ratio). */
export const satisfaction = (ratios: NeedRatios, w: NeedWeights = defaultNeedWeights): number =>
  diminishing(ratios.power) * w.power +
  diminishing(ratios.water) * w.water +
  diminishing(ratios.services) * w.services +
  diminishing(ratios.jobs) * w.jobs

/** City happiness 0..100: population-weighted mean of per-tile satisfaction.
 *  Population is spread evenly over residential anchors (level = households);
 *  a city with no developed housing reads its aggregate ratios directly. */
export const cityHappiness = (
  g: CityGrid,
  defs: (kind: string) => BuildingDef | undefined,
  ratiosFor: (buildingId: number) => NeedRatios,
  w: NeedWeights = defaultNeedWeights,
): number => {
  const homes = g.buildings.filter((b) => b.level > 0 && defs(b.kind)?.housingPerLevel)
  if (homes.length === 0) return Math.round(satisfaction(ratiosFor(-1), w))
  let totalWeight = 0
  let total = 0
  for (const h of homes) {
    const weight = h.level * Math.max(1, h.w * h.h)
    total += satisfaction(ratiosFor(h.id), w) * weight
    totalWeight += weight
  }
  return Math.round(total / totalWeight)
}

/**
 * Growth or exodus pressure from happiness: >= 60 the city attracts, <= 40 it loses people, between
 * them it holds. A three-way read so callers don't repeat the thresholds.
 */
export const pressure = (
  happiness: number,
  thresholds: { growth: number; decline: number } = { growth: 60, decline: 40 },
): 'growth' | 'hold' | 'exodus' =>
  happiness >= thresholds.growth ? 'growth' : happiness <= thresholds.decline ? 'exodus' : 'hold'
