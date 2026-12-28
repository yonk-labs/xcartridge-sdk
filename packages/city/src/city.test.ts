// End to end: one small deterministic city, ticked by composing every module in this package
// (place, solvePower, serviceCoverage, cityHappiness, computeDemand, migration). A serviced, powered
// city grows to its housing limit; an unpowered one stalls; an unserviced, unpowered one empties
// out. Same inputs give the same trajectory.
import { describe, expect, it } from 'vitest'
import { cityHappiness } from './needs.js'
import { computeDemand, migration } from './demand.js'
import { effectiveCoveragePct, serviceCoverage } from './services.js'
import { solvePower } from './networks.js'
import { idx, newGrid, place, setRoad, type BuildingDef, type CityGrid } from './placement.js'

const DEFS: Record<string, BuildingDef> = {
  house: { kind: 'house', w: 2, h: 2, cost: 100, zone: 'R', touchRoad: true, housingPerLevel: 8, powerDemandPerLevel: 2 },
  shop: { kind: 'shop', w: 2, h: 1, cost: 80, zone: 'C', touchRoad: true, jobsPerLevel: 6, powerDemandPerLevel: 2 },
  plant: { kind: 'plant', w: 2, h: 2, cost: 500, powerOutput: 40 },
  fire: { kind: 'fire', w: 1, h: 1, cost: 120, powerDemandPerLevel: 1, service: { radius: 8, capacity: 8 } },
}
const defOf = (kind: string): BuildingDef | undefined => DEFS[kind]

/** 8×8 toy city: one road spine, a house (8 housing), a shop (6 jobs), a fire
 *  station, and — only when `powered` — a plant feeding the road network. */
const buildCity = (powered: boolean, fireStation = true): CityGrid => {
  let g = newGrid(8, 8)
  for (let x = 0; x <= 6; x++) g = setRoad(g, { x, y: 1 }, true)
  if (powered) g = place(g, DEFS.plant, { x: 0, y: 2 }).grid!
  g = place(g, DEFS.house, { x: 2, y: 2 }).grid!
  g = place(g, DEFS.shop, { x: 5, y: 2 }).grid!
  if (fireStation) g = place(g, DEFS.fire, { x: 0, y: 0 }).grid!
  return g
}

const capacities = (g: CityGrid): { housing: number; jobs: number } => {
  let housing = 0
  let jobs = 0
  for (const b of g.buildings) {
    const def = defOf(b.kind)!
    housing += (def.housingPerLevel ?? 0) * b.level
    jobs += (def.jobsPerLevel ?? 0) * b.level
  }
  return { housing, jobs }
}

const tick = (g: CityGrid, population: number): { population: number; happiness: number } => {
  const power = solvePower(g, defOf)
  const fire = serviceCoverage(g, defOf, 'fire', (b) => b.kind === 'house' || b.kind === 'shop')
  const coverage = effectiveCoveragePct(g, fire)
  const { housing, jobs } = capacities(g)
  const workforce = Math.trunc(population / 2)
  // Roads carry power AND water in this toy; a real game solves two networks.
  const ratiosFor = (id: number) => {
    const b = g.buildings.find((x) => x.id === id)!
    const p = power.powerAt[idx(g, b.anchor)]
    return {
      power: p,
      water: p,
      services: fire.served[idx(g, b.anchor)] ? 1 : 0,
      jobs: Math.min(1, jobs / Math.max(1, workforce)),
    }
  }
  const happiness = cityHappiness(g, defOf, ratiosFor)
  const demand = computeDemand({
    population, housingCapacity: housing, jobCapacity: jobs,
    workforce, serviceCoveragePct: coverage, happiness,
  })
  const net = migration({ population, housingCapacity: housing, jobCapacity: jobs, workforce, serviceCoveragePct: coverage, happiness }, demand)
  return { population: Math.max(0, Math.min(population + net, housing)), happiness }
}

const run = (g: CityGrid, ticks: number): Array<{ population: number; happiness: number }> => {
  const out: Array<{ population: number; happiness: number }> = []
  let population = 4 // one founding household, under the 8-unit roof
  for (let t = 0; t < ticks; t++) {
    const step = tick(g, population)
    out.push(step)
    population = step.population
  }
  return out
}

describe('a small deterministic city, end to end', () => {
  it('powered and serviced: demand-gated growth up to the housing limit, then it holds', () => {
    const g = buildCity(true)
    // The utilities truth underneath the growth, once, up front:
    const power = solvePower(g, defOf)
    expect(power.powerAt[idx(g, { x: 2, y: 2 })]).toBe(1) // house fully powered
    expect(power.supplyByComp[power.compOf[idx(g, { x: 0, y: 1 })]]).toBe(40)
    const fire = serviceCoverage(g, defOf, 'fire', (b) => b.kind === 'house' || b.kind === 'shop')
    expect(fire.unservedLoad).toBe(0)

    const traj = run(g, 6)
    expect(traj.map((s) => s.population)).toEqual([6, 8, 8, 8, 8, 8])
    expect(traj.every((s) => s.happiness === 100)).toBe(true)
    expect(capacities(g).housing).toBe(8) // growth stopped AT capacity, not past it
  })

  it('no plant: same roads, same homes, same jobs — but the dark city attracts nobody', () => {
    const traj = run(buildCity(false), 6)
    expect(traj.map((s) => s.population)).toEqual([4, 4, 4, 4, 4, 4]) // holds
    expect(traj.every((s) => s.happiness === 50)).toBe(true) // utilities dark, services+jobs fine
  })

  it('no plant and no station: misery compounds and the town empties to zero', () => {
    const traj = run(buildCity(false, false), 8)
    expect(traj.map((s) => s.population)).toEqual([3, 2, 1, 0, 0, 0, 0, 0])
    expect(traj[0].happiness).toBe(25) // only the jobs need is met
  })

  it('deterministic: the same constructed city ticks to the identical trajectory, twice', () => {
    expect(run(buildCity(true), 10)).toEqual(run(buildCity(true), 10))
    expect(run(buildCity(false, false), 10)).toEqual(run(buildCity(false, false), 10))
  })
})
