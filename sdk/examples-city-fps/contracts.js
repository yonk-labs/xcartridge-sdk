// The contract board: every poster is a level that did not exist before. This file is the whole trick, made to be copied.
//
//   1. `SORTS` lists the kinds of place a job can be about, and what to ask the map builder for.
//   2. `jobs` turns three small values into a job, the place it is played in, and the spot it is all about.
//   3. `gangOf` says who waits on each floor. The rules put them on squares from `places.spread`.
//
// The save holds only the three values: seed, sort and danger. The same three always build the same level.
import { places } from './sdk.js'

export const SORTS = {
  mine: { label: 'Mine', names: ['Lost Vein', 'Widow Shaft', 'Copper Throat', 'The Long Dark', 'Miller\'s Folly'], ask: () => ({ kind: 'dungeon', size: 'small' }), extra: 25 },
  cave: { label: 'Cave', names: ['Coyote Hole', 'Dripping Rock', 'Bat Hollow', 'Echo Cave', 'Snake Cellar'], ask: d => ({ kind: 'cave', size: d.pick(['small', 'medium']) }), extra: 15 },
  hideout: { label: 'Hideout', names: ['Old Trading Post', 'Burnt Creek Hotel', 'Dead Man\'s Table', 'The Empty Bank', 'Fort Nowhere'], ask: d => ({ kind: d.pick(['hotel', 'office', 'restaurant', 'prison']), size: 'medium' }), extra: 0 },
  // One long street with a gang at the other end. The goal is `outside`, in the open.
  showdown: { label: 'Showdown', names: ['Gallows Street', 'Silver Row', 'Undertaker Lane', 'Railhead Street', 'Tin Cup Alley'], ask: d => ({ setting: d.pick(['street', 'street', 'alley']), size: 'small' }), town: true, outside: true, extra: 20 },
  // Not one place but a whole town, with streets, shops and homes of its own.
  town: { label: 'Town', names: ['Dusty Fork', 'Red Hollow', 'Salt Bend', 'Cold Spring', 'Two Pines', 'Lone Wheel'], ask: d => ({ setting: 'rural', type: d.pick(['village', 'crossroads']) }), town: true, inside: door => ['Saloon', 'Bank', 'Sheriff'].includes(door.name), extra: 30 },
}
const FIRST = ['Dusty', 'Silent', 'One-Eye', 'Lucky', 'Preacher', 'Copper', 'Slim', 'Mad'], LAST = ['Pike', 'Boone', 'Calder', 'Rusk', 'Tully', 'Voss', 'Maddox', 'Crane']

/** The whole board. `danger` runs from 1 to 5. */
export const jobs = places.makeJobs({ sorts: SORTS, write({ sort, danger, name }, d) {
  const leader = d.pick(FIRST) + ' ' + d.pick(LAST), job = SORTS[sort].town ? 'wanted' : d.pick(['clear', 'wanted', 'strongbox'])
  const goal = { clear: `Clear out ${name}`, wanted: SORTS[sort].outside ? `Face ${leader} at the far end of ${name}` : `Bring in ${leader}, last seen in ${name}`, strongbox: `Bring back the strongbox from ${name}` }[job]
  return { leader, job, goal, pay: 20 + danger * 15 + SORTS[sort].extra + (job === 'strongbox' ? 0 : 5) }
} })

/** Who waits on one floor, the one nearest to the way in first, and riders after everybody on foot. An empty list for a place that has nothing to do with it. */
export function gangOf(job, level, at) {
  const heart = jobs.heart(job, level), street = at.door === null
  if (street ? !SORTS[job.sort].town : at.door !== heart.door) return []
  const d = places.dice(job.seed + (street ? 99 : at.level) * 31), deep = at.door === heart.door && at.level === heart.level
  const floor = street ? null : places.placeAt(level, at.door, at.level), small = floor && floor.width * floor.height < 700
  const kinds = ['knife', 'gunman', 'gunman', 'knife', ...job.danger > 1 ? ['bomber'] : []], riders = street ? Math.ceil(job.danger / 2) : 0, count = (small ? 2 : 4) + job.danger * (small ? 1 : 2) - riders
  const list = Array.from({ length: count }, () => d.pick(kinds))
  if (job.danger > 2 && !deep || job.danger > 3) list.push('bruiser')
  if (deep && job.job === 'wanted') list.push('leader')
  return [...list, ...Array(riders).fill('rider')]
}
