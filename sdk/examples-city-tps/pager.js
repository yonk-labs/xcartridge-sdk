// The pay phone: every call is a level that did not exist before. This file is the whole trick, made to be copied.
//
//   1. `SORTS` lists the kinds of place a job can be about, and what to ask the map builder for.
//   2. `jobs` turns three small values into a job, the place it is played in, and the spot it is all about.
//   3. `gangOf` says who waits on each floor. The rules put them on squares from `places.spread`.
//
// The save holds only the three values: seed, sort and danger. The same three always build the same level.
import { places } from './sdk.js'

// Other walls and other lamps make another place of the same plan. `{}` is how the 1990s look.
const WORN = [{}, { look: 'rusted', light: 'toxic' }, { look: 'derelict', light: 'bulb' }], RAIDED = [{}, { light: 'alarm' }, { look: 'derelict', light: 'alarm' }]
/** `gang` is who can wait there, `boss` is who a hunt is for. */
export const SORTS = {
  sewer: { label: 'Sewer', names: ['Canal Street drain', 'Pump Station 9', 'Old Mill tunnels', 'Overflow Six'], ask: d => ({ kind: 'sewer', size: 'small', ...d.pick(WORN) }), extra: 25, gang: ['mutant', 'mutant', 'spitter'], boss: 'hulk' },
  office: { label: 'Office', names: ['Unit 12, Harbor Plaza', 'The ninth floor', 'Payroll and Records', 'Suite 404'], ask: d => ({ kind: 'office', size: d.pick(['small', 'medium']), ...d.pick(RAIDED) }), extra: 10, gang: ['trooper', 'trooper', 'grenadier'], boss: 'captain' },
  shop: { label: 'Back room', names: ['Big Lou\'s Carpets', 'Discount Tapes', 'Planet Pets', 'The Shoe Barn'], ask: d => ({ kind: 'shop', size: 'large', ...d.pick([{}, { light: 'neon' }, { look: 'derelict', light: 'toxic' }]) }), extra: 0, gang: ['mutant', 'trooper', 'spitter', 'mutant'], boss: 'hulk' },
  lab: { label: 'Laboratory', names: ['Harbor Bio, wing C', 'The cold room', 'Sample storage', 'Doctor Vane\'s lab'], ask: d => ({ kind: 'lab', size: d.pick(['small', 'medium']), ...d.pick(RAIDED) }), extra: 20, gang: ['mutant', 'spitter', 'trooper', 'mutant'], boss: 'hulk' },
  // One tall hall with machines for cover. The catwalks are for looks: here everybody stays on the floor.
  factory: { label: 'Factory', names: ['The night press', 'Bottling hall 3', 'Mill Road works', 'The pump foundry'], ask: d => ({ kind: 'factory', size: d.pick(['small', 'medium']), ...d.pick(RAIDED) }), extra: 20, gang: ['trooper', 'grenadier', 'trooper', 'mutant'], boss: 'hulk' },
  // One long street or back alley with a gang at the other end. The goal is `outside`, in the open.
  block: { label: 'Roadblock', names: ['Quay Street', 'Sixth and Mill', 'Depot Alley', 'Market Cut'], ask: d => ({ setting: d.pick(['street', 'alley']), size: 'small' }), town: true, outside: true, extra: 15, gang: ['trooper', 'trooper', 'grenadier'], boss: 'captain' },
  // Not one place but a whole district, with streets, shops and homes of its own.
  district: { label: 'District', names: ['Eastgate', 'Cannery Row', 'Lower Dock', 'Glass Hill', 'North Yard'], ask: d => ({ setting: d.pick(['town', 'rural', 'downtown']) }), town: true, inside: door => ['City Hall', 'Mall', 'Arcade'].includes(door.name), extra: 30, gang: ['trooper', 'mutant', 'trooper', 'spitter'], boss: 'captain' },
}

/** Every call there can be. `danger` runs from 1 to 5. */
export const jobs = places.makeJobs({ sorts: SORTS, write({ sort, danger, name }, d) {
  const kind = SORTS[sort], boss = kind.boss === 'hulk' ? 'the hulk' : 'the guard captain', job = kind.town ? 'hunt' : d.pick(['clear', 'hunt', 'case'])
  const goal = { clear: `Clear out ${name}`, hunt: kind.outside ? `Get past ${name} and stop ${boss}` : `Stop ${boss} in ${name}`, case: `Bring back the sample case from ${name}` }[job]
  return { job, goal, pay: 20 + danger * 15 + kind.extra + (job === 'case' ? 0 : 5) }
} })

/** Who waits on one floor, the one nearest to the way in first. An empty list for a place that has nothing to do with it. */
export function gangOf(job, level, at) {
  const heart = jobs.heart(job, level), street = at.door === null, { gang, boss } = SORTS[job.sort]
  if (street ? !SORTS[job.sort].town : at.door !== heart.door) return []
  const d = places.dice(job.seed + (street ? 99 : at.level) * 31), deep = at.door === heart.door && at.level === heart.level
  const floor = street ? null : places.placeAt(level, at.door, at.level), small = floor && floor.width * floor.height < 700
  const list = Array.from({ length: (small ? 2 : 4) + job.danger * (small ? 1 : 2) }, () => d.pick(gang))
  if (job.danger > 2 && !deep || job.danger > 3) list.push('hulk')
  if (deep && job.job === 'hunt') list.push(boss)
  return list
}
