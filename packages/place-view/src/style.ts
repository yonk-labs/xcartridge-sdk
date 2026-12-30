// How a region looks, as plain data. A game can keep it as JSON, and the map table can write it.
// Nothing here changes a map: the same seed gives the same streets, doors and rooms in every style.
import type { PlaceArt } from '../../place-maps/src/places.js'

/** Surfaces of the street, by the name of their folder in the art. They are used inside, too. Those that start with `c_`, `e_` or `t_` are drawn, for comic, cel and toon towns. */
export const TOWN_SURFACES = ['ashlar', 'asphalt', 'boards', 'brick', 'c_asphalt', 'c_bluebrick', 'c_castle', 'c_cedar', 'c_cobble', 'c_copper', 'c_dirt', 'c_field', 'c_grass', 'c_hexpave', 'c_hull', 'c_kawara', 'c_limestone', 'c_mint', 'c_navy', 'c_oak', 'c_ochre', 'c_pave', 'c_planks', 'c_plaster', 'c_redbrick', 'c_road', 'c_sand', 'c_shikkui', 'c_shingle', 'c_slate', 'c_solar', 'c_steel', 'c_tar', 'c_teal', 'c_thatch', 'c_water', 'ceramic', 'cobble', 'composite', 'concrete', 'copper', 'corrugated', 'dirt', 'e_asphalt', 'e_bluebrick', 'e_grass', 'e_limestone', 'e_ochre', 'e_pave', 'e_planks', 'e_redbrick', 'e_shingle', 'e_steel', 'e_tar', 'e_water', 'foliage', 'graphite', 'grass', 'greenwall', 'hex', 'metal', 'paving', 'planks', 'plaster', 'redbrick', 'rubble', 'slate', 'slats', 'soil', 'solar', 'stone', 't_asphalt', 't_bluebrick', 't_grass', 't_limestone', 't_ochre', 't_pave', 't_planks', 't_redbrick', 't_shingle', 't_steel', 't_tar', 't_water', 'thatch', 'tile', 'timber']
/** Surfaces of rooms, caves and dungeons. */
export const ROOM_SURFACES = ['basalt', 'blackmarble', 'bluerock', 'carpet', 'chessmarble', 'chipped', 'cinder', 'darkboards', 'dirtytile', 'drystone', 'embers', 'glacier', 'gravel', 'herringbone', 'hexplate', 'ice', 'jade', 'lava', 'lavacrust', 'marble', 'mosaic', 'moss', 'mosspaving', 'mossrock', 'mosswall', 'mud', 'oak', 'obsidian', 'oldplanks', 'panelceiling', 'parquet', 'peeling', 'pine', 'redonyx', 'redrock', 'rock', 'rust', 'rustgrate', 'rustplate', 'sand', 'sandstone', 'sandstrata', 'sandtile', 'setts', 'smalltile', 'smooth', 'snow', 'steel', 'stoneblock', 'stonewall', 'strata', 'tatami', 'travertine', 'wallpaper', 'whitetile']
/** Things without a picture of their own. They only take a tint. */
export const PLAIN_SURFACES = ['paint', 'leaf', 'water', 'glass', 'lamp', 'smoke', 'fire']

export type SurfaceStyle = {
  /** Multiplies the colours that are there. '#ffffff' leaves them alone. */
  tint?: string
  /** Shows another surface in its place: a name from TOWN_SURFACES or ROOM_SURFACES. */
  use?: string
  /** Shows your own picture in its place. It must repeat without a seam. */
  image?: string
  /** How large the pattern is. 2 is twice as large. */
  zoom?: number
  /** false leaves out the colours each house and field is painted in, so snow stays white. */
  paint?: boolean
}
/** A surface and its colour, or only another colour for the surface that is there. */
export type Paint = string | [surface: string, tint: string]
export type RoomStyle = {
  /** Where to start: one of PLACE_LOOKS and one of PLACE_LIGHTS. What a door asks for itself goes first. */
  look?: string; light?: string
  /** `lower` is the lower half of a wall. null leaves it out. */
  wall?: Paint; lower?: Paint | null; floor?: Paint; ceiling?: Paint; trim?: Paint | null
  /** What furniture is made of. */
  wood?: Paint; metal?: Paint; cloth?: string[]; rug?: string[]
  /** The colour of the lamps and how strong they are. 1 is as they were. */
  lamp?: { color?: string; power?: number }
  /** Light where no lamp reaches, 0 to 1. Homes have 0.5, caves 0.3. */
  ambient?: number
}
/** The inks beside black, white and crimson. `classic` has none, `steel` a grey blue, `neon` a bright blue and `pulp` a yellow. */
export type NoirInk = 'classic' | 'steel' | 'neon' | 'pulp'
export type PlaceStyle = {
  /** The top of the sky and the horizon. Haze takes the colour of the horizon. */
  sky?: [top: string, horizon: string]
  /** Where haze starts on the street and where it hides everything, in small squares. */
  haze?: [from: number, to: number]
  /** `power` multiplies, `height` is in degrees above the land. */
  sun?: { color?: string; power?: number; height?: number }
  /** Light in the shade: from the sky, and thrown back by the ground. */
  shade?: { sky?: string; ground?: string; power?: number }
  /** Draws streets and rooms, in any era: `comic` with ink and printed dots, `cel` as a television cartoon of the 1980s, `toon` as a soft modern one. The drawn
   *  eras need no style for it. Copy the art with `xcartridge art <era> <folder> comic`, or the other name. */
  art?: PlaceArt
  /** Prints the whole picture in black, white and crimson, streets and rooms, over any art. The people in it are printed too, and what is
   *  red stays red: give a foe, a door mark or a pickup a red tint to make it stand out. It needs no art of its own. `ink` is one more ink,
   *  by name or as your own '#rrggbb'. `dots` (on) shades with printed dots, `grain` (off) is rough paper. */
  noir?: NoirInk | { ink?: NoirInk | `#${string}`; dots?: boolean; grain?: boolean }
  /** Cartoon houses: bellies, leans, twists and tall crooked roofs. Walls stay straight to head height, so doors, walking and the rules do not change.
   *  `true` is all the way, a number from 0 to 1 is part of it. From above, 0.5 keeps roofs from hiding the street. */
  exaggerate?: boolean | number
  /** How bright the whole picture is, inside and out. A drawn picture does not change with it. */
  brightness?: number
  /** Changes a surface wherever it is used. A string is a tint. */
  surfaces?: Record<string, string | SurfaceStyle>
  /** Rooms, by kind ('shop', 'cave'), by the name on the door ('Saloon'), or 'all'. The name goes first, then the kind. */
  rooms?: Record<string, RoomStyle>
  /** Your own .glb file in place of a built-in vehicle or shelf, by its name in the art's models/low folder. */
  models?: Record<string, string>
}

/** Styles to start from. They show what a style can do, so change them. */
export const STYLES: Record<string, PlaceStyle> = {
  comic: { art: 'comic' },
  cel: { art: 'cel' },
  toon: { art: 'toon' },
  noir: { noir: 'classic' },
  snow: {
    sky: ['#8fa6bf', '#dfe7ee'], haze: [60, 300], sun: { color: '#fff1dc', power: 0.75, height: 22 }, shade: { sky: '#dce9ff', ground: '#a8b4c4', power: 1.5 },
    surfaces: { ...Object.fromEntries(['grass', 'dirt', 'soil', 'thatch', 'slate', 'tile'].map(n => [n, { use: 'snow', paint: false }])), leaf: { tint: '#e6eef6', paint: false }, cobble: '#d4dfec', asphalt: '#c8d4e2', paving: '#d8e2ee', water: '#c0e4f4' },
    rooms: { cave: { look: 'ice', light: 'crystal' } },
  },
  dust: {
    sky: ['#a8683c', '#d89a5c'], haze: [8, 90], sun: { color: '#ffb066', power: 0.55, height: 34 }, shade: { sky: '#e8b078', ground: '#8a5c38', power: 1.3 },
    surfaces: { grass: { use: 'sand', paint: false }, leaf: '#b88c50', water: '#b07c48' }, rooms: { all: { ambient: 0.4, lamp: { color: '#ffb070', power: 0.9 } } },
  },
  ashes: {
    sky: ['#3a3432', '#8c6450'], haze: [14, 150], sun: { color: '#ff9a68', power: 0.5, height: 14 }, shade: { sky: '#a0989c', ground: '#3c302a', power: 1.2 },
    surfaces: { grass: { use: 'gravel', paint: false, tint: '#8c8078' }, leaf: '#4c3e34', water: '#4a4238', paint: '#a89c94', plaster: '#a8988c' },
    rooms: { all: { look: 'derelict', lamp: { power: 0.75 }, ambient: 0.25 }, cave: { look: 'lava' } },
  },
  toxic: {
    sky: ['#1c2a18', '#7c9c3c'], haze: [10, 120], sun: { color: '#d8ff8c', power: 0.6, height: 30 }, shade: { sky: '#b4d880', ground: '#3c4c20', power: 1.1 },
    surfaces: { water: '#68ff30', leaf: '#8a9c30', grass: '#a8b850' }, rooms: { all: { ambient: 0.35 }, sewer: { light: 'toxic' }, dungeon: { look: 'rusted', light: 'toxic' }, cave: { light: 'toxic' } },
  },
  candy: {
    sky: ['#7cc8f4', '#ffd8ec'], sun: { color: '#fff4e4', power: 1.05 }, shade: { sky: '#ffe4f8', ground: '#c8a8d8', power: 1.5 }, brightness: 1.1,
    surfaces: { grass: { use: 'snow', paint: false, tint: '#78d890' }, leaf: { tint: '#ff88c4', paint: false }, tile: { use: 'smooth', paint: false, tint: '#ff8cb8' }, slate: { use: 'smooth', paint: false, tint: '#a890f0' }, thatch: { use: 'smooth', paint: false, tint: '#ffd870' }, water: '#70d8ff' },
    rooms: { all: { wall: ['wallpaper', '#ffd4e8'], lower: ['paint', '#a8e4f0'], ceiling: ['wallpaper', '#fff8e8'], lamp: { color: '#fff0d8', power: 1.15 } }, cave: { look: 'jade' }, dungeon: { look: 'marble' }, sewer: { look: 'jade' }, prison: { look: 'marble' } },
  },
}

const COLOUR = /^#[0-9a-f]{6}$/i, INKS: NoirInk[] = ['classic', 'steel', 'neon', 'pulp']
/** Throws when something in a style has no meaning, and says where. Use it on a style that came from a file. */
export function checkStyle(style: PlaceStyle, { looks = [], lights = [], kinds = [] }: { looks?: string[]; lights?: string[]; kinds?: string[] } = {}): PlaceStyle {
  const bad = (where: string, why: string) => { throw Error(`Style: ${where} ${why}`) }
  const pictures = [...TOWN_SURFACES, ...ROOM_SURFACES], all = [...pictures, ...PLAIN_SURFACES]
  const keys = (where: string, it: unknown, known: string[]) => {
    if (typeof it !== 'object' || it === null || Array.isArray(it)) bad(where, 'must be an object')
    for (const k of Object.keys(it as object)) if (!known.includes(k)) bad(where, `has no ${k}. It takes ${known.join(', ')}`)
  }
  const colour = (where: string, it: unknown) => { if (it !== undefined && !(typeof it === 'string' && COLOUR.test(it))) bad(where, `must be a colour like #a0b1c2, not ${JSON.stringify(it)}`) }
  const number = (where: string, it: unknown, low: number, high: number) => { if (it !== undefined && !(typeof it === 'number' && it >= low && it <= high)) bad(where, `must be a number from ${low} to ${high}, not ${JSON.stringify(it)}`) }
  const oneOf = (where: string, it: unknown, list: string[]) => { if (it !== undefined && list.length && !list.includes(it as string)) bad(where, `cannot be ${JSON.stringify(it)}. Pick one of ${list.join(', ')}`) }
  const pair = (where: string, it: unknown) => { if (it !== undefined && !(Array.isArray(it) && it.length === 2)) bad(where, 'must be a pair') }
  keys('it', style, ['sky', 'haze', 'sun', 'shade', 'brightness', 'art', 'noir', 'exaggerate', 'surfaces', 'rooms', 'models'])
  oneOf('art', style.art, ['comic', 'cel', 'toon'])
  if (typeof style.noir === 'string') oneOf('noir', style.noir, INKS)
  else if (style.noir !== undefined) {
    keys('noir', style.noir, ['ink', 'dots', 'grain'])
    if (style.noir.ink?.[0] === '#') colour('noir.ink', style.noir.ink); else oneOf('noir.ink', style.noir.ink, INKS)
    for (const part of ['dots', 'grain'] as const) if (style.noir[part] !== undefined && typeof style.noir[part] !== 'boolean') bad('noir.' + part, 'must be true or false')
  }
  if (style.exaggerate !== undefined && typeof style.exaggerate !== 'boolean' && !(typeof style.exaggerate === 'number' && style.exaggerate >= 0 && style.exaggerate <= 1)) bad('exaggerate', 'must be true, false or a number from 0 to 1')
  pair('sky', style.sky); style.sky?.forEach((c, i) => colour(`sky[${i}]`, c))
  pair('haze', style.haze)
  if (style.haze) { number('haze[0]', style.haze[0], 0, 5000); number('haze[1]', style.haze[1], 4, 5000); if (style.haze[1] <= style.haze[0]) bad('haze', 'must end after it starts') }
  if (style.sun) { keys('sun', style.sun, ['color', 'power', 'height']); colour('sun.color', style.sun.color); number('sun.power', style.sun.power, 0, 5); number('sun.height', style.sun.height, 3, 88) }
  if (style.shade) { keys('shade', style.shade, ['sky', 'ground', 'power']); colour('shade.sky', style.shade.sky); colour('shade.ground', style.shade.ground); number('shade.power', style.shade.power, 0, 5) }
  number('brightness', style.brightness, 0.1, 4)
  if (style.surfaces) keys('surfaces', style.surfaces, all)
  for (const [name, it] of Object.entries(style.surfaces ?? {})) {
    const where = 'surfaces.' + name
    if (typeof it === 'string') { colour(where, it); continue }
    keys(where, it, ['tint', 'use', 'image', 'zoom', 'paint']); colour(where + '.tint', it.tint); oneOf(where + '.use', it.use, pictures); number(where + '.zoom', it.zoom, 0.05, 50)
    if (PLAIN_SURFACES.includes(name) && (it.use || it.image)) bad(where, 'has no picture to replace. Give it a tint')
  }
  if (style.rooms && kinds.length) for (const k of Object.keys(style.rooms)) if (/^[a-z]/.test(k) && k !== 'all' && !kinds.includes(k)) bad('rooms', `knows no kind called ${k}. Pick one of ${kinds.join(', ')}, all, or the name on a door`)
  for (const [name, it] of Object.entries(style.rooms ?? {})) {
    const where = 'rooms.' + name
    keys(where, it, ['look', 'light', 'wall', 'lower', 'floor', 'ceiling', 'trim', 'wood', 'metal', 'cloth', 'rug', 'lamp', 'ambient'])
    oneOf(where + '.look', it.look, looks); oneOf(where + '.light', it.light, lights); number(where + '.ambient', it.ambient, 0, 1)
    for (const part of ['wall', 'lower', 'floor', 'ceiling', 'trim', 'wood', 'metal'] as const) {
      const p = it[part]
      if (p === undefined || p === null) continue
      if (Array.isArray(p)) { pair(`${where}.${part}`, p); oneOf(`${where}.${part}`, p[0], [...pictures, 'paint']); colour(`${where}.${part}`, p[1]) } else colour(`${where}.${part}`, p)
    }
    for (const part of ['cloth', 'rug'] as const) it[part]?.forEach((c, i) => colour(`${where}.${part}[${i}]`, c))
    if (it.lamp) { keys(where + '.lamp', it.lamp, ['color', 'power']); colour(where + '.lamp.color', it.lamp.color); number(where + '.lamp.power', it.lamp.power, 0, 5) }
  }
  return style
}

/** Which looks and surfaces a style needs from the art, on top of what its era has. */
export function artOf(style: PlaceStyle): { looks: string[]; surfaces: string[] } {
  const looks = new Set<string>(), surfaces = new Set<string>()
  for (const it of Object.values(style.surfaces ?? {})) if (typeof it !== 'string' && it.use) surfaces.add(it.use)
  for (const it of Object.values(style.rooms ?? {})) {
    if (it.look) looks.add(it.look)
    for (const p of [it.wall, it.lower, it.floor, it.ceiling, it.trim, it.wood, it.metal]) if (Array.isArray(p) && p[0] !== 'paint') surfaces.add(p[0])
  }
  return { looks: [...looks].sort(), surfaces: [...surfaces].sort() }
}

/** What a style says about one place: `all`, then its kind, then the name on its door. A look starts afresh: walls and floors that
 *  were said before it are forgotten, so a cave with a look of its own does not get the wallpaper of `all`. */
export function roomStyle(style: PlaceStyle, place: { kind: string; name: string }): RoomStyle {
  const at = (key: string) => style.rooms && Object.hasOwn(style.rooms, key) ? style.rooms[key] : undefined, list = [at('all'), at(place.kind), at(place.name)]
  const room = {} as RoomStyle
  for (const r of list) {
    if (r?.look) for (const part of ['wall', 'lower', 'floor', 'ceiling', 'trim'] as const) delete room[part]
    Object.assign(room, r, { lamp: { ...room.lamp, ...r?.lamp } })
  }
  return room
}
/** The noir of a style in the words of the drawing code. */
export function noirParts({ noir }: PlaceStyle): { name?: string; accent?: string; dots?: boolean; grain?: boolean } {
  if (!noir) return {}
  const { ink = 'classic', dots = true, grain = false } = typeof noir === 'string' ? { ink: noir } : noir
  return { name: ink[0] === '#' ? 'custom' : ink, accent: ink, dots, grain }
}
/** The same in the words of the drawing code. `base` is the look it starts from. */
export function roomParts(room: RoomStyle, base: any): Record<string, unknown> {
  const own: Record<string, unknown> = {}
  for (const [part, name] of [['wall', 'wall'], ['lower', 'dado'], ['floor', 'floor'], ['ceiling', 'ceil'], ['trim', 'trim'], ['wood', 'wood'], ['metal', 'metal']] as const) {
    const p = room[part]
    if (p === null) own[name] = null
    else if (Array.isArray(p)) own[name] = p
    else if (p !== undefined && base[name]) own[name] = [base[name][0], p]
  }
  if (own.wall) own.stone = own.wall // Pillars and arches follow the wall.
  if (room.cloth) own.cloth = [0, 1, 2].map(i => room.cloth![i % room.cloth!.length])
  if (room.rug) own.rug = [0, 1].map(i => room.rug![i % room.rug!.length])
  if (room.lamp?.color) Object.assign(own, { light: room.lamp.color, second: null, flame: null })
  if (room.lamp?.power !== undefined) own.power = base.power * room.lamp.power
  if (room.ambient !== undefined) own.ambient = room.ambient
  return own
}
