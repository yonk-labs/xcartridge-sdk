// The quest guild: every notice on the board is a place that did not exist before. This file is the whole trick, made to
// be copied into your own game.
//
//   1. `SORTS` lists the kinds of place a quest can be about, and what to ask the map builder for.
//   2. `jobs` turns three small values into a quest, and into the place to walk through.
//   3. `heartOf` finds the square it is all about, and `bandsOf` says who waits on each floor and where.
//
// The save holds only the three values: seed, sort and danger. The same three always build the same place.
import { places } from './sdk.js'

// Every second crypt or cave has other walls. That changes the picture, never the map.
const walls = (seed, other) => { const look = places.dice(seed + 9).pick([undefined, other]); return look && { look } }
const BONES = ['bones', 'bonebow', 'bones', 'spear', 'bonebow', 'bones'], HOODS = ['thug', 'bowman', 'thug', 'brute', 'bowman', 'thug']
const deeper = job => job.danger > 2 ? 2 : 1
/** What to ask the map builder for, who lives there, and what the walk is worth. */
export const SORTS = {
  crypt: { label: 'Crypt', names: ['Saint Olla\'s Rest', 'The Nine Steps', 'Drybone Vault', 'The Cold Choir', 'Widow\'s Vault'], ask: (d, { seed }) => ({ kind: 'dungeon', size: 'small', ...walls(seed, 'overgrown') }), floors: deeper, foes: BONES, boss: 'spear', extra: 10 },
  cave: { label: 'Cave', names: ['Badger Hole', 'Echo Cave', 'The Wet Throat', 'Smuggler\'s Cave', 'Bat Hollow'], ask: (d, { seed }) => ({ kind: 'cave', size: 'small', ...walls(seed, 'ice') }), floors: deeper, foes: HOODS, boss: 'chief', extra: 10 },
  house: { label: 'Hideout', names: ['The Broken Wheel', 'Crow House', 'The Last Candle', 'Tanner\'s Hall', 'The Blind Goose'], ask: d => ({ kind: d.pick(['hotel', 'office', 'restaurant', 'prison']), size: 'medium' }), floors: deeper, foes: HOODS, boss: 'chief', extra: 0 },
  workshop: { label: 'Alchemist', names: ['The Violet Retort', 'Old Fenn\'s Workshop', 'The Smoking Kettle', 'The Glass Cellar'], ask: d => ({ kind: 'lab', size: d.pick(['small', 'medium']) }), floors: () => 1, foes: BONES, boss: 'spear', extra: 5 },
  library: { label: 'Library', names: ['The Chained Library', 'Abbot\'s Reading Room', 'The Quiet Hall'], ask: () => ({ kind: 'library', size: 'medium' }), floors: deeper, foes: HOODS, boss: 'chief', extra: 0 },
  // One street from end to end, with whoever holds it at the far end. The goal is `outside`, in the open.
  street: { label: 'Street', names: ['Tanner\'s Row', 'Candle Street', 'Gallows Lane', 'Ropemaker Street'], ask: d => ({ setting: d.pick(['street', 'alley']), size: 'small', under: [] }), town: true, outside: true, floors: () => 1, foes: HOODS, boss: 'chief', extra: 10 },
  // Not one place but a whole village, with streets, shops and homes of its own.
  village: { label: 'Village', names: ['Lower Wick', 'Ashby', 'Mossend', 'Tern Mill', 'Hollow Green', 'Pike Ford'], ask: d => ({ setting: 'rural', type: d.pick(['village', 'crossroads']), under: [] }), town: true, floors: () => 1, inside: door => ['hotel', 'office'].includes(door.place?.kind), foes: HOODS, boss: 'chief', extra: 15 },
}
const WHO = ['a miller\'s son', 'the piper', 'two monks', 'a lost cook', 'the ferry woman', 'a map maker'], WHAT = ['silver bell', 'guild ledger', 'saint\'s lantern', 'blue chalice', 'mayor\'s chain']
export const HOLD = 5 // rounds to hold a lantern

/** Every quest there can be. `danger` runs from 1 to 5. */
export const jobs = places.makeJobs({ sorts: SORTS, write({ sort, danger, name }, d) {
  const job = d.pick(['clear', 'rescue', 'fetch', 'hold']), who = d.pick(WHO), what = d.pick(WHAT)
  const goal = { clear: `Clear ${name}`, rescue: `Bring back ${who} from ${name}`, fetch: `Fetch the ${what} from ${name}`, hold: `Light the lantern in ${name} and hold it for ${HOLD} turns` }[job]
  // One quest at a time, so its place can always have the same id.
  return { id: 'quest', job, goal, who, what, pay: 20 + danger * 12 + SORTS[sort].extra }
} })
/** The square the quest is about: a roomy one, far enough in to be a walk and near enough to be a short one. */
export const heartOf = (quest, region) => jobs.heart(quest, region, 42)

/** Who waits on one floor: a list of bands, each with a square and its foes. An empty list for a place that is not part of it. */
export function bandsOf(quest, region, at) {
  const heart = heartOf(quest, region), street = at.door === null, { foes, boss } = SORTS[quest.sort], d = places.dice(quest.seed + (street ? 99 : at.level) * 31), { danger } = quest
  if (street ? !SORTS[quest.sort].town : at.door !== heart.door || at.level > heart.level) return []
  const some = count => { const first = Math.floor(d.next() * 3); return Array.from({ length: count }, (_, i) => foes[(first + i) % foes.length]) }
  const from = street ? region.start : places.entryOf(region, at.door, at.level), map = places.mapAt(region, at)
  const to = street ? heart.door === null ? heart : places.doorOf(region, heart.door).spot : at.level < heart.level ? places.thingsIn(region, at).find(t => t.to === at.level + 1) : heart
  const way = places.walkWay(map, from, to), along = part => way[Math.floor((way.length - 1) * part)]
  const patrol = { ...along(0.5), kinds: some(2 + Math.ceil(danger / 2)) }
  if (at.door !== heart.door || at.level < heart.level) return [patrol]
  // Lighting a lantern or lifting a treasure calls more of them, so fewer wait beside it.
  const main = { ...heart, kinds: some((quest.job === 'fetch' || quest.job === 'hold' ? 1 : 3) + Math.ceil(danger * 0.8)) }
  if (danger > 2) main.kinds[0] = boss
  return way.length > 26 ? [patrol, main] : [main]
}
/** Those who come when the treasure is lifted or the lantern is lit: rounds and foes. */
export function wavesOf(quest) {
  const { foes } = SORTS[quest.sort], d = places.dice(quest.seed + 777), some = count => Array.from({ length: count }, () => d.pick(foes)), many = 1 + Math.ceil(quest.danger / 2)
  return quest.job === 'hold' ? [{ round: 1, kinds: some(many) }, { round: 2, kinds: some(many) }, { round: 4, kinds: some(many) }] : [{ round: 1, kinds: some(many + 1) }]
}
