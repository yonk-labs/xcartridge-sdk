// Where a battle takes place. The map module makes the land from a seed, so a save keeps the seed and not the land.
import { places, rts } from './sdk.js'
import { MAPS, TERRAINS } from './data.js'

/** What somebody asked for: one of MAPS, or a seed for a new land. */
export const askOf = ({ map, seed }) => map === null ? { seed, terrain: TERRAINS[seed % TERRAINS.length] } : MAPS[map]
/** What this version of the game is called and can do: lands that are not on the list, and how fine the picture is. */
export const GAME = { name: 'Supply Line', endless: true, looks: true, flat: () => import('./flat.js') }
const known = new Map()
/** The region for the picture and the grid for the rules. The picture builds and digs in the region. The grid never changes. */
export function worldOf(ask) {
  const { seed, terrain } = askOf(ask), key = seed + terrain + ask.map
  if (!known.has(key)) {
    const region = places.makeRegion({ seed, terrain, era: 'modern', setting: 'openland', size: 'large', bases: 'large', hills: 'rolling' })
    known.clear(); known.set(key, { region, index: ask.map, terrain, land: rts.landOf(region, places.playerStarts(region, region.start, 2), places.TILE) })
  }
  return known.get(key)
}
/** For a second battle on the same land, which has to look untouched again. */
export const forget = () => known.clear()
