// Where a battle takes place. This version has no map builder, so its lands come ready-made from lands.js, the same as in the 3D version.
import { LANDS } from './lands.js'
import { MAPS } from './data.js'

export const GAME = { name: 'Supply Line 2D', endless: false, looks: false }
export const askOf = ({ map }) => MAPS[map ?? 0]
const read = LANDS.map(l => ({ ...l, ground: Uint8Array.from(l.ground, Number), heights: Int16Array.from(l.heights.split(' '), Number) }))
let worlds = []
export const worldOf = ({ map }) => worlds[map ?? 0] ??= { index: map ?? 0, land: read[map ?? 0] }
/** For a second battle on the same land, which has to look untouched again. */
export const forget = () => { worlds = [] }
