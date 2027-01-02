// Towns you can walk, and what is behind each door. Rules only: nothing here draws.
// A square is about 1.2 m everywhere, the scale of the interiors. The town generator works in squares twice that size,
// so `region.map` is its town with every square split in four. Every position below is in small squares.
import { CIVIC, ERAS as TOWN_ERAS, HILLS, LANDSCAPES, LAND_AREA, SIZE_AREA, SETTINGS as TOWN_SETTINGS, T, TERRAINS, TYPES, WALKABLE, WATERS as TOWN_WATERS, baseEra, build as raise, BUILDABLE, buildSize as sizeOf, canBuild, destroy, fieldCorners, generate, groundHeight, lineOfSight, placedAt, update } from './town.js'
import { ARTS, KINDS, NAMES as PLACE_NAMES, closed, design, drawnEra, interact as act, interior, journey as route, readGame, sees } from './interior.js'
import { MILITARY, MOTORED, PROPS, SERVICE, SHAPE, VEHICLES } from './vehicles.js'

/** The last seven are drawn, not painted: `comic` is a city of the 1970s in ink and `cel` the same city as a cartoon of the 1980s, `toon` is the
 *  modern town, and `comicmedieval`, `comicjapan` and `comicfuture` are those towns in ink. Streets and names are those of the plain era.
 *  `mainstreet` is a cheerful small town of the 1950s with shops, signs and people of its own. */
export type Era = 'medieval' | 'castle' | 'japan' | 'west' | 'victorian' | 'fifties' | 'nineties' | 'modern' | 'future' | 'comic' | 'comicmedieval' | 'comicjapan' | 'comicfuture' | 'cel' | 'toon' | 'mainstreet'
/** How a place is drawn: with ink and printed dots, as a television cartoon, or as a soft modern one. */
export type PlaceArt = 'comic' | 'cel' | 'toon'
/** The era of a room. Behind the doors of a `comic` or `cel` town it is the seventies. */
export type PlaceEra = Exclude<Era, 'comic' | 'comicmedieval' | 'comicjapan' | 'comicfuture' | 'cel' | 'toon'> | 'seventies'
/** `military` is a supply room, a command HQ, a missile silo or a hospital, by `name`. It is modern in every town.
 *  `factory` is one tall hall with machines, low rooms at the back, and a catwalk over it. Only the FACTORY_ERAS have them. */
export type PlaceKind = 'shop' | 'restaurant' | 'home' | 'hotel' | 'office' | 'library' | 'lab' | 'prison' | 'dungeon' | 'sewer' | 'cave' | 'military' | 'factory'
export type PlaceSize = 'small' | 'medium' | 'large'
/** What to build behind a door. The same ask always gives the same place. */
export type PlaceAsk = {
  kind: PlaceKind; size: PlaceSize; seed: number; name?: string
  /** Other walls, floors and rock than the era's own, one of PLACE_LOOKS. It changes the picture, not the map. */
  look?: string
  /** Other lamps than the era's own, one of PLACE_LIGHTS. */
  light?: string
  /** Drawn, not painted. Every place in a drawn town is, without asking. It changes the picture, not the map. */
  art?: PlaceArt
  /** Furniture to leave out, by piece: `['table', 'chair']` turns a bar into an arena. `placeAt(...).props` lists the pieces. */
  clear?: string[]
  /** The side the way in is on. The whole building turns, every floor together. Not for a dungeon, a sewer or a cave. */
  entrance?: 'S' | 'W' | 'N' | 'E'
  /** Dungeon only: floors, 1 to 5. */
  floors?: number
  /** Dungeon only: built rooms on each floor, besides the caverns. From 5 to 7 when small, 12 when medium, 22 when large. */
  rooms?: number
  /** Dungeon only: locked doors on each floor, 0 to 12, with one key that can be reached and opens them all. */
  locks?: number
  /** Dungeon only: one room on each floor is hidden until somebody searches beside its wall. */
  secret?: boolean
  /** Dungeon only: pressure plates on each floor, 0 to 100. */
  traps?: number
  /** Dungeon only: ordinary enemies on each floor, 0 to 100. Bosses come on top. */
  enemies?: number
  /** `fitted` puts each bed and chest marker on its furniture, and never two people or prizes on one square. It moves markers, so it is for a
   *  new game. A place made with any of the seven above is fitted already. */
  markers?: 'loose' | 'fitted'
}
/** A key, a locked door, a secret door or a pressure plate of a dungeon. `used` once it is taken, opened, found or stepped on. */
export type PlaceEvent = { type: 'key' | 'lock' | 'secret' | 'trap'; x: number; y: number; used?: boolean }
/** One square of a journey: its middle, and how high the floor is. */
export type Step = { door: string; level: number; x: number; y: number; z: number }
/** Which way someone faces: 0 down the map, 1 right, 2 up, 3 left. */
export type Turn = 0 | 1 | 2 | 3
/** A turn as an angle for the shooter and the 3D view: `yaw: TURN_YAW[spot.turn]`. */
export const TURN_YAW = [Math.PI / 2, 0, -Math.PI / 2, Math.PI]
/** Where someone stands: the street when `door` is null, or a floor of the place behind that door. Plain values, made to be saved. */
export type Spot = { door: string | null; level: number; x: number; y: number; turn: Turn }
export type Building = { name: string; landmark: boolean; civic?: string; kind?: string; x: number; y: number; w: number; h: number; floors: number; door: [number, number]; ruined?: boolean
  /** Cleared away by `destroyAt`. It stays in the list, because how a house looks depends on its place there. Skip it. */
  gone?: boolean; yard?: boolean; parking?: [number, number]
  /** The second way out of a cave in a forest. */
  exit?: [number, number]
  /** A factory hall or warehouse that stands open, from the option `warehouses`: its machines, and a catwalk when it is large enough. */
  hall?: Catwalk & { bay: { x: number; w: number }; [more: string]: unknown } }
type Box = { x: number; y: number; w: number; h: number }
/** How the town generator lists a catwalk, in large squares. */
type Catwalk = { height: number; walkways: Box[]; stairs: (Box & { up: 1 | -1 })[] }
/** What the town generator gives, in its own large squares. The 3D view draws this. */
export type Town = { seed: number; era: Era; setting: string; size: string; condition: string; width: number; height: number; tiles: number[][]; buildings: Building[]; spawns: { A: [number, number][]; B: [number, number][] }; players: [number, number][]; lot: { x: number; y: number; w: number; h: number } | null
  terrain?: string
  /** A basketball court and a baseball field, in large and huge modern and 1990s towns. */
  parks?: { kind: string; x: number; y: number; w: number; h: number }[]
  /** What stands in a camp or base, a harbor, or a factory district. The view draws from it. */
  military?: { gate: [number, number]; motor: boolean; vehicles: { name: string; x: number; y: number }[]; [more: string]: unknown }
  industrial?: { modern: boolean; vehicles: { name: string; x: number; y: number }[]; [more: string]: unknown }
  harbor?: { shore: number; road: number; modern: boolean; piers: { x: number; y: number; w: number; h: number }[]; [more: string]: unknown }
  /** One large hall with a loading bay at each end, for the setting `factory`. It has a catwalk. */
  factory?: Catwalk & { left: number; right: number; front: number; back: number; bay: number; opening: number; [more: string]: unknown }
  /** What a battlefield is made of. Heights are in large squares. `groundAt` reads them for you. */
  battlefield?: { flooding: string; wet: Record<number, number>; heights: number[][]; hills: { x: number; y: number; rx: number; ry: number; peak: number }[]; towers: { x: number; y: number; w: number; h: number; height: number }[]; sandbags: [number, number][]; [more: string]: unknown }
  /** The ground of a forest or a jungle, and its rocks. */
  wilderness?: { heights: number[][]; outcrops: { x: number; y: number; r: number }[] }
  /** Hills, cliffs and water of `openland`, where nothing is built. */
  openland?: { heights: number[][]; wet: number[] | Record<number, number> }
  /** What stood on each square that `destroyAt` changed, by `x,y`. It is not there until something is destroyed. */
  before?: Record<string, number>
  /** What `buildAt` put on the map. It is not there until something is built. */
  placed?: Placed[]
  /** The floor height under each of those squares. */
  pads?: Record<string, number | null> }
/** What `buildAt` can build. A `wall`, `fence`, `sandbags` or `road` is one large square, or a line with `to`. A `bridge` starts from any square of the
 *  water and goes across by itself, from land to land: facing 0 or 2 is north to south, 1 or 3 is west to east. */
export type Buildable = 'barracks' | 'tent' | 'command' | 'motorpool' | 'factory' | 'refinery' | 'lab' | 'power' | 'turret' | 'tower' | 'keep' | 'gate' | 'wall' | 'fence' | 'sandbags' | 'road' | 'bridge'
/** `facing` is where its front with the door is. `team` is one of 16 colours, 0 to 15. `seed` 0 is the standard model, any other number a variation.
 *  `stage` is how much is finished, 0 to 1. `style` follows the era when it is left out. `to` is where a line of wall, fence or sandbags ends. */
export type BuildHow = { facing?: Turn; team?: number | null; seed?: number; style?: 'old' | 'modern' | 'future'; stage?: number; to?: [number, number] }
/** A building as the town generator keeps it, in its large squares and with its own turns. `builtAt` gives it in the squares of the map. */
export type Placed = { kind: Buildable; x: number; y: number; w: number; h: number; turn: number; style: string; seed: number; team: number | null; stage: number; door?: [number, number]; exit?: [number, number]; open?: boolean; ruined?: boolean }
/** A building on the map. `exit` is where its units come out, facing away from the door. Turrets, towers, gates and walls have none. */
export type Built = Omit<Placed, 'turn' | 'door' | 'exit'> & { facing: Turn; exit?: Spot }
/** Any map a player walks on. `tiles[y][x]` is one of `TILE`. */
export type PlayMap = { width: number; height: number; tiles: number[][]
  /** Only when the ground has hills: the town it belongs to, which knows how high they are. `groundAt`, `floorAt`, `canSee` and `shooterMap` read it. */
  land?: Town
  /** The catwalk of a factory: a second floor over `tiles`, `height` squares up. A game that only knows one floor can leave it out,
   *  because the ground is a whole map without it. `floorAt` and `canSee` know both. */
  deck?: { height: number; tiles: number[][]; stairs: { x: number; y: number; w: number; h: number; turn: Turn; foot: { x: number; y: number }; head: { x: number; y: number } }[]; props: { piece: string; x: number; y: number; w: number; h: number; turn: Turn }[]; spots: { type: string; x: number; y: number }[] } }
/** The inside of a place, one floor of it. */
export type PlaceMap = PlayMap & {
  seed: number; era: PlaceEra; kind: PlaceKind; size: PlaceSize; name: string; level: number; levels: number; underground: boolean
  rooms: { type: string; x: number; y: number; w: number; h: number; secret?: boolean }[]
  /** Only in a dungeon made with `locks`, `secret`, `traps` or `enemies`, or read from a file that has them. `interact` changes them. */
  events?: PlaceEvent[]
  props: { piece: string; x: number; y: number; w: number; h: number; turn: Turn }[]
  exits: { x: number; y: number; to: 'out' | number; stand: { x: number; y: number; turn: Turn } }[]
  spots: { type: string; x: number; y: number }[]
  look?: string; light?: string; art?: PlaceArt
  start: { x: number; y: number; turn: Turn }
  /** Where players start, the first on `start`. `playerStarts` gives them as spots. */
  players: [number, number][]
}
export type Door = {
  id: string; name: string
  /** Where you stand on the street in front of it, facing away from it. */
  spot: Spot
  /** What is inside, or null when it stays locked. */
  place: PlaceAsk | null
  /** A way down in open ground, not a door in a wall. */
  hatch: boolean
  /** Its square on the town generator's own map, for drawing. */
  tile: [number, number]
}
/** A parked vehicle: its middle and size in small squares, and its angle in radians. */
export type Vehicle = { name: string; tile: [number, number]; x: number; y: number; long: number; wide: number; turn: number }
export type Region = { town: Town; map: PlayMap; doors: Door[]; vehicles: Vehicle[]; start: Spot }
export type RegionOptions = {
  seed?: number; era?: Era
  /** `street` and `alley` are long and narrow, to fight through from one end to the other. Their size is their length. */
  setting?: 'rural' | 'town' | 'downtown' | 'city' | 'street' | 'alley'
    /** A harbor with piers and ships, a factory district with stacked containers, an army camp with tents, or a walled army base. */
    | 'harbor' | 'industrial' | 'camp' | 'base'
    /** The hall of a factory as a map of its own, with two open loading bays to come in by. It has no doors. For the FACTORY_ERAS. */
    | 'factory'
    /** Two trench lines with pillboxes and lookout towers, and hills, ruins and shell holes between them. It is always in ruins, and has no doors: everything is walked into. */
    | 'battlefield'
    /** Trails over uneven ground between three open huts and two caves you walk through. No doors here either. `density` is how thick the trees stand. */
    | 'forest' | 'jungle'
    /** Hills, cliffs, trees, rocks and water with nothing built on them, to build on yourself. No doors. A small one has 4 player starts, the others 8. */
    | 'openland'
  /** Shallow water in the trenches of a battlefield: in none, in the southern line, or in both. You can wade through it. */
  flooding?: 'dry' | 'mixed' | 'wet'
  /** Opens the large halls of a factory district, so you walk through them from yard to yard. They have no door then. */
  warehouses?: boolean
  /** Where police cars and fire engines wait. `grass`, the usual, finds some of them no place in a paved street. `kerb` parks them there too, and never two where
   *  they block a road. It is the better choice for a new game. It moves things in a map, so a game that is out already keeps what it has. */
  stations?: 'grass' | 'kerb'
  /** The ground around a harbor, a factory district, a camp, a base or a battlefield. It changes the picture and how thick the trees stand.
   *  `alien` is for `openland` only: giant mushrooms, crystals and glowing water. */
  terrain?: 'woodland' | 'desert' | 'jungle' | 'alien'
  /** The shape of `openland`: flat steps with ramps between them, a gentle roll, or steep hills. */
  hills?: 'plateaus' | 'rolling' | 'hilly'
  /** `large` gives each start of `openland` more level ground, for a game with bases. There can be fewer starts, but never fewer than two. */
  bases?: 'normal' | 'large'
  /** `giant` and `vast` are for `openland` only: 288 by 208 and 408 by 294 squares. */
  size?: 'small' | 'standard' | 'large' | 'huge' | 'giant' | 'vast'
  type?: 'village' | 'crossroads' | 'walled'; density?: 'low' | 'medium' | 'high'
  water?: 'none' | 'river' | 'canals' | 'lake' | 'coast'; condition?: 'intact' | 'wartorn'
  /** Church, courthouse, police and fire station. 'auto' lets the seed choose. */
  civic?: 'auto' | ('church' | 'court' | 'police' | 'fire')[]
  neighborhoods?: boolean
  /** The share of parked vehicles, carts and barrels to keep, 0 to 1. Fewer is faster to draw. */
  vehicles?: number
  /** The ways underground. By default a dungeon and a cave, and a sewer in the eras that have them. None on a battlefield or in a forest. */
  under?: PlaceKind[]
  /** Changes what is behind a door. Return the ask to use, or null to lock it. */
  inside?: (building: Building, ask: PlaceAsk | null) => PlaceAsk | null
}
/** Someone or something on a map. The id stays the same for the same seed, so a save can list the ones that are done. */
export type PlaceThing = { id: string; kind: string; x: number; y: number; to?: 'out' | number
  /** For somebody whose place is a chair, a stool or a bench: the way it faces and how high it is in metres. Draw them sitting,
   *  as with `person.move({ sit: seat.high })`, or they stand inside it. */
  seat?: { turn: Turn; high: number } }

/** Tile numbers by name. */
export const TILE: Readonly<Record<'GRASS' | 'ROAD' | 'PATH' | 'FLOOR' | 'WALL' | 'DOOR' | 'TREE' | 'WATER' | 'BRIDGE' | 'PLAZA' | 'FIELD' | 'FENCE' | 'COVER' | 'RAMPART' | 'RUBBLE' | 'CRATER' | 'CLIFF' | 'FORD', number>> = T
/** Every era a town can have. */
export const ERAS = Object.keys(TOWN_ERAS) as Era[]
/** Every kind of place that can be behind a door or underground. */
export const PLACE_KINDS = KINDS as PlaceKind[]
/** The ways to draw a place: `art` in a PlaceAsk or a style. */
export const PLACE_ARTS = (ARTS as string[]).slice(1) as PlaceArt[] // the first is 'realistic', which a map leaves out
/** What a place can look like instead of its era: `look` in a PlaceAsk. */
export const PLACE_LOOKS = ['lava', 'stone', 'sandstone', 'canyon', 'marble', 'obsidian', 'jade', 'ice', 'overgrown', 'rusted', 'derelict']
/** What can light a place instead of its era's lamps: `light` in a PlaceAsk. */
export const PLACE_LIGHTS = ['torch', 'candle', 'lantern', 'paper', 'gas', 'bulb', 'fluorescent', 'worklight', 'daylight', 'moonlight', 'neon', 'lava', 'crystal', 'toxic', 'arcane', 'alarm']
/** Every choice of the town options, for a menu or a test that tries them all. */
export const TOWN_SHAPES = { settings: Object.keys(TOWN_SETTINGS), sizes: Object.keys(SIZE_AREA), types: TYPES as string[], terrains: TERRAINS as string[], waters: TOWN_WATERS as string[], floodings: ['dry', 'mixed', 'wet'], civic: Object.keys(CIVIC),
  /** What `buildAt` can build. */
  buildable: Object.keys(BUILDABLE) as Buildable[],
  /** `openland` has more of these. */
  openland: { bases: ['normal', 'large'], hills: HILLS as string[], terrains: LANDSCAPES as string[], sizes: Object.keys(LAND_AREA) } }

const NAMES = PLACE_NAMES as Partial<Record<PlaceKind, Partial<Record<PlaceEra, string[]>>>>
const build = interior as unknown as (ask: PlaceAsk & { era: Era; level: number }) => PlaceMap, lay = generate as unknown as (ask: object) => Town
const DIRS = [[0, 1], [1, 0], [0, -1], [-1, 0]] as const
const SEWERS: PlaceEra[] = ['victorian', 'fifties', 'mainstreet', 'seventies', 'nineties', 'modern', 'future']
/** The era behind the doors of a town. */
const roomEra = (era: Era): PlaceEra => (drawnEra(era)?.[0] ?? era) as PlaceEra
/** The eras that have factories: as a `setting` of a town, and as a kind of place. The others are too old, or have only shops. */
export const FACTORY_ERAS = ERAS.filter(era => NAMES.factory?.[roomEra(era)])
const needsFactories = (era: Era) => { if (!FACTORY_ERAS.includes(era)) throw Error(`The era ${era} has no factories. Pick one of ${FACTORY_ERAS.join(', ')}`) }

// A locked door, or a secret one that nobody has found.
const shut = (map: PlayMap, x: number, y: number): boolean => !!(map as PlaceMap).events?.length && closed(map, Math.floor(x), Math.floor(y))
// The same map with those open. Who and what is there must not depend on how far a player has got.
const opened = <M extends PlayMap>(map: M): M => (map as PlayMap as PlaceMap).events?.length ? { ...map, events: undefined } : map
/** True when someone can stand on the square at x, y. */
export const walkable = (map: PlayMap, x: number, y: number): boolean => WALKABLE.has(map.tiles[Math.floor(y)]?.[Math.floor(x)]) && !shut(map, x, y)
/** True when nothing between two squares blocks the view. It reads the same both ways. A shut door blocks it. `z` is how high somebody
 *  stands, for a map with a catwalk. */
export const canSee = (map: PlayMap, a: { x: number; y: number; z?: number }, b: { x: number; y: number; z?: number }): boolean => {
  const [p, q] = [a, b].map(({ x, y, z = 0 }) => [Math.floor(x), Math.floor(y), !!map.deck && z > 1] as const)
  if (map.land) return lineOfSight(map.land, p[0] >> 1, p[1] >> 1, q[0] >> 1, q[1] >> 1)
  return p[2] || q[2] ? sees(map, p, q) : lineOfSight(map, p[0], p[1], q[0], q[1])
}
/** How high the ground is at a point, in squares. It is 0 everywhere but on a battlefield, in a forest or jungle, and on open land. Put whoever stands there on it. */
export const groundAt = (map: PlayMap, x: number, y: number): number => map.land ? groundHeight(map.land, clamp(x, 0, map.width - 1e-6) / 2, clamp(y, 0, map.height - 1e-6) / 2) * 2 : 0
/** How deep the water in a trench or on open land is at a point, in squares, and 0 where it is dry. Slow down whoever wades. */
export const waterAt = (map: PlayMap, x: number, y: number): number => ((map.land?.battlefield ?? map.land?.openland)?.wet[(y >> 1) * map.land!.width + (x >> 1)] ?? 0) * 2
const clamp = (v: number, low: number, high: number) => Math.max(low, Math.min(high, v))
/** The heights at the corners of one square, going round from the lowest x and y by the highest y. A large square is two halves, tilted
 *  each its own way, and both run through the middle of its four quarters or along their edges, so nothing is lost. */
function cornersOf(map: PlayMap, x: number, y: number): number[] {
  const [a, b, c, d] = fieldCorners(map.land, x >> 1, y >> 1) as number[], i = (x & 1) / 2, j = (y & 1) / 2
  return [[i, j], [i, j + 0.5], [i + 0.5, j + 0.5], [i + 0.5, j]].map(([u, v]) => 2 * (a * (1 - Math.max(u, v)) + c * Math.min(u, v) + (u > v ? d * (u - v) : b * (v - u))))
}
/** What somebody on foot takes in one step up or down. More than that is a bank. */
const BANK = 0.64
/** Whether you can walk from a square to the one beside it, a step of a, b away, as far as the ground goes. */
function level(map: PlayMap, x: number, y: number, a: number, b: number): boolean {
  if (!map.land) return true
  const p = cornersOf(map, x, y), q = cornersOf(map, x + a, y + b), [i, j, k, l] = a > 0 ? [3, 0, 2, 1] : a ? [0, 3, 1, 2] : b > 0 ? [1, 0, 2, 3] : [0, 1, 3, 2]
  return Math.abs(p[i] - q[j]) <= BANK && Math.abs(p[k] - q[l]) <= BANK
}
/** How high the floor is for somebody at x, y who stands at height z now: the ground, a step of the stairs to a catwalk, or the catwalk.
 *  Null when they do not fit there. Everything is in squares, and `radius` is how wide they are. Try a step with it, and keep the height:
 *  `const next = floorAt(map, x, y, me.z); if (next !== null) Object.assign(me, { x, y, z: next })`. On ground with hills it follows
 *  the ground, and is null across the bank of a trench: see `vault`. */
export function floorAt(map: PlayMap, x: number, y: number, z = 0, radius = 0.27): number | null {
  const { deck } = map
  if (map.land) {
    const here = groundAt(map, x, y)
    return [-radius, radius].every(i => [-radius, radius].every(j => walkable(map, x + i, y + j) && Math.abs(groundAt(map, x + i, y + j) - here) <= BANK)) ? here : null
  }
  const at = (px: number, py: number) => {
    const s = deck?.stairs.find(s => px >= s.x && px < s.x + s.w && py >= s.y && py < s.y + s.h)
    if (!deck || !s) return deck && z >= 1 ? z > deck.height - 1 && walkable({ ...map, tiles: deck.tiles }, px, py) ? deck.height : null : walkable(map, px, py) ? 0 : null
    // `turn` is the way the lowest step faces. Between the handrails there is room for one who stays off the edge.
    const [a, b] = DIRS[s.turn], along = (u: number, v: number) => (u - s.x - s.w / 2) * a + (v - s.y - s.h / 2) * b, up = (0.5 - along(px, py) / Math.max(s.w, s.h)) * deck.height
    const aside = Math.abs((x - s.x - s.w / 2) * b - (y - s.y - s.h / 2) * a)
    return Math.abs(up - z) < 1 && aside <= Math.min(s.w, s.h) / 2 - radius + 1e-6 ? up : null
  }
  return [-radius, radius].every(i => [-radius, radius].every(j => at(x + i, y + j) !== null)) ? at(x, y) : null
}

/** Where somebody lands who jumps down into a trench or climbs out of it, going the way dx, dy. Null when there is no bank in front of them. */
export function vault(map: PlayMap, from: { x: number; y: number }, dx: number, dy: number): { x: number; y: number; z: number } | null {
  if (!map.land) return null
  const [a, b] = Math.abs(dx) > Math.abs(dy) ? [Math.sign(dx), 0] : [0, Math.sign(dy)], here = groundAt(map, from.x, from.y)
  let bank = false
  for (let far = 0.1; far <= 1.6; far += 0.1) {
    const x = from.x + a * far, y = from.y + b * far, z = floorAt(map, x, y)
    if (!walkable(map, x, y)) return null
    // A steep hill is not a bank: nothing stops you there. And nobody jumps up a tower or off it.
    if (z === null) bank = true
    else if (bank) return Math.abs(z - here) > BANK && Math.abs(z - here) < 2.7 ? { x, y, z } : null
  }
  return null
}

/** Every square that can be walked to from x, y, as `y * width + x`. With `inside` it keeps off the outermost squares, which `shooterMap` closes. */
export function reachable(map: PlayMap, x: number, y: number, inside = false): Set<number> {
  const seen = new Set<number>()
  if (!walkable(map, x, y)) return seen
  const line = [Math.floor(y) * map.width + Math.floor(x)]
  seen.add(line[0])
  for (let i = 0; i < line.length; i++) for (const [a, b] of DIRS) {
    const nx = line[i] % map.width + a, ny = Math.floor(line[i] / map.width) + b, next = ny * map.width + nx
    if (inside && (nx < 1 || ny < 1 || nx > map.width - 2 || ny > map.height - 2)) continue
    if (nx >= 0 && nx < map.width && !seen.has(next) && walkable(map, nx, ny) && level(map, line[i] % map.width, Math.floor(line[i] / map.width), a, b)) { seen.add(next); line.push(next) }
  }
  return seen
}

type Point = { x: number; y: number }
/** The shortest walk between two squares, as points to pass, both ends included. Empty when there is no way. */
export function walkWay(map: PlayMap, from: Point, to: Point): Point[] {
  const at = (p: Point) => Math.floor(p.y) * map.width + Math.floor(p.x), start = at(from), end = at(to), came = new Map<number, number>([[end, end]]), line = [end]
  if (!walkable(map, from.x, from.y) || !walkable(map, to.x, to.y)) return []
  const way = (x: number, y: number, a: number, b: number): boolean => a && b ? way(x, y, a, 0) && way(x, y, 0, b) && way(x + a, y, 0, b) && way(x, y + b, a, 0) : level(map, x, y, a, b)
  for (let i = 0; i < line.length && !came.has(start); i++) {
    const x = line[i] % map.width, y = Math.floor(line[i] / map.width)
    // Straight steps first, so a way only cuts a corner when both squares beside it are free.
    for (const [a, b] of [...DIRS, [1, 1], [1, -1], [-1, 1], [-1, -1]]) {
      const next = (y + b) * map.width + x + a
      if (came.has(next) || !walkable(map, x + a, y + b) || a && b && !(walkable(map, x + a, y) && walkable(map, x, y + b)) || !way(x, y, a, b)) continue
      came.set(next, line[i]); line.push(next)
    }
  }
  if (!came.has(start)) return []
  const points: Point[] = [{ x: from.x, y: from.y }]
  for (let c = start; c !== end;) { c = came.get(c)!; points.push(c === end ? { x: to.x, y: to.y } : { x: c % map.width + 0.5, y: Math.floor(c / map.width) + 0.5 }) }
  return points
}
/** A walk that repeats: go to each stop, stand there `wait` seconds facing `look`, go on, and start again. */
export type Round = { long: number; legs: { from: number; to: number; way: Point[]; far: number[]; stop: number; yaw: number | null }[] }
/** Plans a round for a shopper, a guard or a walker. `speed` is in squares a second. It throws when a stop cannot be reached. */
export function makeRound(map: PlayMap, stops: (Point & { wait: number; look?: Point })[], speed = 1.1): Round {
  const legs: Round['legs'] = []
  let time = 0
  stops.forEach((stop, i) => {
    const next = stops[(i + 1) % stops.length], way = walkWay(map, stop, next)
    if (!way.length) throw Error(`A round cannot get from ${stop.x},${stop.y} to ${next.x},${next.y}`)
    const far = [0]
    for (let k = 1; k < way.length; k++) { const x = way[k].x - way[k - 1].x, y = way[k].y - way[k - 1].y; far.push(far[k - 1] + Math.sqrt(x * x + y * y)) }
    legs.push({ from: time, to: time + stop.wait, way: [way[0]], far: [0], stop: i, yaw: stop.look ? Math.atan2(stop.look.y - stop.y, stop.look.x - stop.x) : null })
    time += stop.wait
    legs.push({ from: time, to: time + far[far.length - 1] / speed, way, far, stop: -1, yaw: null })
    time += far[far.length - 1] / speed
  })
  return { long: time, legs }
}
/** The way through a street or an alley: for every column of the map the first row of the way and the first row past it. At a bend
 *  both legs count. Nooks beside the way do not. */
export function beltOf(region: Region): { top: number; end: number }[] {
  const { town, map } = region
  if (!['street', 'alley'].includes(town.setting)) throw Error('Only a street or an alley has one way through')
  const way = new Set([T.ROAD, T.COVER, T.BRIDGE, T.PLAZA, T.RUBBLE, T.CRATER] as number[])
  return Array.from({ length: map.width }, (_, x) => {
    const rows = map.tiles.map((row, y) => way.has(row[x]) ? y : -1).filter(y => y >= 0)
    return { top: rows[0], end: rows[rows.length - 1] + 1 }
  })
}
/** Where someone on a round is at a moment. It needs only the time, so a save does not have to hold it. `stop` is the
 *  number of the stop they stand at, or -1 on the way. `round` counts how often they have been round. */
export function roundAt(round: Round, seconds: number): Point & { yaw: number | null; stop: number; round: number } {
  const time = ((seconds % round.long) + round.long) % round.long, leg = round.legs.find(l => time < l.to) ?? round.legs[round.legs.length - 1], times = Math.floor(seconds / round.long)
  if (leg.stop >= 0 || leg.way.length < 2) return { ...leg.way[0], yaw: leg.yaw, stop: Math.max(0, leg.stop), round: times }
  const gone = (time - leg.from) / (leg.to - leg.from) * leg.far[leg.far.length - 1], k = Math.max(1, leg.far.findIndex(f => f >= gone)), a = leg.way[k - 1], b = leg.way[k], part = (gone - leg.far[k - 1]) / (leg.far[k] - leg.far[k - 1] || 1)
  return { x: a.x + (b.x - a.x) * part, y: a.y + (b.y - a.y) * part, yaw: Math.atan2(b.y - a.y, b.x - a.x), stop: -1, round: times }
}

/** Length, height and width of the vehicles that are drawn without a model, in large squares. */
const OWN: Record<string, number[]> = { truck: [3.1, 1.6, 1.26], tank: [2.8, 1.4, 1.52] }
/** The vehicle on a square of the town generator's map, or null when there is none, or only a barrel or a crate. */
export function vehicleAt(town: Town, x: number, y: number): Vehicle | null {
  const at = (x: number, y: number) => town.tiles[y]?.[x], lot = town.lot, war = town.condition === 'wartorn', era = baseEra(town.era), motors = MOTORED.test(era)
  // The army and the freight yards park by a list, always along the map's height.
  const parked = town.military?.vehicles.find(v => v.x === x && v.y === y) ?? town.industrial?.vehicles.find(v => v.x === x && v.y + 1 === y)
  if (parked) {
    const own = OWN[parked.name], [length, , width] = own ?? (SHAPE as Record<string, number[]>)[parked.name], times = own ? 2 : (PROPS as Record<string, number[]>)[parked.name][0] / (SHAPE as Record<string, number[]>)[parked.name][1] * 2
    return { name: parked.name, tile: [x, y], x: x * 2 + 1, y: y * 2 + 1, long: length * times, wide: width * times, turn: -Math.PI / 2 }
  }
  if (at(x, y) !== T.COVER || town.military || town.industrial || town.harbor || town.factory || town.battlefield) return null // the rest there is crates, sandbags and stairs
  const noise = (n: number) => { const v = Math.sin(x * 127.1 + y * 311.7 + n * 74.7 + town.seed) * 43758.5453; return v - Math.floor(v) }
  const station = town.buildings.find(b => b.parking?.[0] === x && b.parking[1] === y)
  if (!station && (town.setting === 'alley' || !motors && noise(3) >= 0.45)) return null // an alley has bins and crates
  const lengthOf = (name: string) => (PROPS as Record<string, number[]>)[name][0] / (SHAPE as Record<string, number[]>)[name][1]
  const parking = !!lot && x >= lot.x && x < lot.x + lot.w && y >= lot.y && y < lot.y + lot.h
  let list = (station ? (SERVICE as Record<string, string[]>)[station.civic!] : war && motors && noise(2) < 0.4 ? MILITARY : (VEHICLES as Record<string, string[]>)[town.era] ?? (VEHICLES as Record<string, string[]>)[era])
  if (parking) list = list.filter(n => lengthOf(n) <= 2.2) // nothing longer than a stall
  if (town.setting === 'street') list = list.filter(n => lengthOf(n) < 4) // a long truck would reach into a wall where the street bends
  // It points the way the road runs.
  const road = (tile: number) => tile === T.ROAD || tile === T.BRIDGE || tile === T.COVER
  const stood = (i: number, j: number) => town.before?.[`${i},${j}`] ?? at(i, j) // the road as it was, or a car turns when the one beside it goes
  const across = road(stood(x - 1, y)) && road(stood(x + 1, y)) || !(road(stood(x, y - 1)) && road(stood(x, y + 1))) && noise(4) < 0.5
  const name = list[Math.floor(noise(5) * list.length)], [long, , wide] = (SHAPE as Record<string, number[]>)[name], size = lengthOf(name) * 2
  return { name, tile: [x, y], x: x * 2 + 1, y: y * 2 + 1, long: long * size, wide: wide * size, turn: (parking || !across ? Math.PI / 2 : 0) + (noise(7) < 0.5 ? Math.PI : 0) }
}

// Buildings of a camp, a base, a harbor or a factory district that are not named in the lists of the rooms. The army's own rooms are modern.
const ARMY: Record<string, string> = { HQ: 'Command HQ', Command: 'Command HQ', Signals: 'Command HQ', Infirmary: 'Military Hospital', Stores: 'Military Supply Room', Armory: 'Military Supply Room', Supply: 'Military Supply Room' }
const WORK: Record<string, PlaceKind> = { HQ: 'office', Command: 'office', 'Harbor office': 'office', Customs: 'office', Office: 'office', 'Fish market': 'shop', Chandlery: 'shop', 'Mess hall': 'restaurant', Armory: 'shop', Stores: 'shop', Supply: 'shop' }
/** Lots of Main Street without a roof: a drive-in and a fair. */
const OPEN_LOTS = new Set(['Skyview Drive-In', 'Wonder Wheel'])
/** What a building most likely holds, from its name, its job and its footprint. */
function guess(town: Town, b: Building, seed: number): PlaceAsk | null {
  // The town calls its halls factories, also a shipyard. A 'Foundry' among the shops is a shop.
  const plant = b.kind === 'factory' && FACTORY_ERAS.includes(town.era) ? 'factory' as const : undefined
  const named = plant ?? PLACE_KINDS.find(k => NAMES[k]?.[roomEra(town.era)]?.includes(b.name))
  const kind = named ?? (b.name === 'House' ? 'home' : b.civic === 'police' || b.name === 'Sheriff' ? 'prison' : b.civic === 'court' || /\b(Hall|Council)$/.test(b.name) && b.civic !== 'fire' ? 'office' : (town.military || town.harbor || town.industrial) && Object.hasOwn(WORK, b.name) ? WORK[b.name] : null)
  if (town.military && ['modern', 'nineties', 'future'].includes(roomEra(town.era)) && Object.hasOwn(ARMY, b.name)) return { kind: 'military', size: b.w * b.h < 60 ? 'small' : 'medium', seed, name: ARMY[b.name] }
  if (!kind) return null
  return { kind, size: b.w * b.h < 36 ? 'small' : 'medium', seed, ...(b.name === 'House' ? {} : { name: b.name }) }
}

/** The catwalks of the halls of a town as one second floor: walls where the town has them, air you can see through, and the walkways. */
function deckOf(town: Town, shut: number[][]): Pick<PlayMap, 'deck'> {
  const halls = [town.factory, ...town.buildings.map(b => b.hall)].filter(h => h?.walkways.length) as Catwalk[]
  if (!halls.length) return {}
  const tiles = shut.map(row => row.map(t => t === T.WALL ? T.WALL : T.FENCE))
  for (const w of halls.flatMap(h => h.walkways)) for (let y = w.y; y < w.y + w.h; y++) tiles[y].fill(T.FLOOR, w.x, w.x + w.w)
  const stairs = halls.flatMap(h => h.stairs).map(s => {
    const x = s.x * 2, y = s.y * 2, h = s.h * 2, ends = [{ x, y: y + h }, { x, y: y - 1 }], [foot, head] = s.up < 0 ? ends : ends.reverse()
    return { x, y, w: s.w * 2, h, turn: (s.up < 0 ? 0 : 2) as Turn, foot, head }
  })
  return { deck: { height: halls[0].height * 2, tiles: tiles.flatMap(row => { const wide = row.flatMap(t => [t, t]); return [wide, [...wide]] }), stairs, props: [], spots: [] } }
}

const isLand = (town: Town) => !!(town.battlefield || town.wilderness || town.openland)
// Ruins, open halls, and all that stands on a battlefield or in a forest are walked into from outside. The rest is closed, and has a door.
const walkIn = (town: Town, b: Building) => isLand(town) || !!b.ruined || !!b.gone || !!b.hall
/** The squares of a town with its closed buildings filled in. */
function shutOf(town: Town): number[][] {
  const shut = town.tiles.map(row => [...row])
  for (const b of town.buildings) if (!walkIn(town, b)) for (let y = b.y; y < b.y + b.h; y++) for (let x = b.x; x < b.x + b.w; x++) shut[y][x] = town.era === 'mainstreet' && OPEN_LOTS.has(b.name) ? T.FENCE : T.WALL
  return shut
}
/** How far a vehicle reaches from its middle, along the map and down it. */
const half = (v: Vehicle) => { const along = Math.abs(Math.cos(v.turn)) > 0.5; return [(along ? v.long : v.wide) / 2, (along ? v.wide : v.long) / 2] }
const near = (x: number, y: number, s: Spot) => Math.hypot(x + 0.5 - s.x, y + 0.5 - s.y) < 1.8

/** Builds a town, the doors in it, and the ways underground. The same options always give the same region. */
export function makeRegion(options: RegionOptions = {}): Region {
  const { under, inside, ...ask } = options, more = options.setting === 'openland' ? TOWN_SHAPES.openland : TOWN_SHAPES
  for (const [name, list] of [['era', ERAS], ['setting', TOWN_SHAPES.settings], ['size', more.sizes], ['terrain', more.terrains], ['hills', TOWN_SHAPES.openland.hills], ['bases', TOWN_SHAPES.openland.bases], ['flooding', TOWN_SHAPES.floodings]] as [keyof RegionOptions, string[]][])
    if (options[name] !== undefined && !list.includes(options[name] as string)) throw Error(`Unknown ${name}: ${options[name]}. Pick one of ${list.join(', ')}`)
  const town = lay({ civic: 'auto', ...ask })
  if (options.setting === 'factory') needsFactories(town.era)
  const land = isLand(town), shut = shutOf(town)
  const coarse = { width: town.width, height: town.height, tiles: shut }
  const map = { width: town.width * 2, height: town.height * 2, tiles: shut.flatMap(row => { const wide = row.flatMap(t => [t, t]); return [wide, [...wide]] }), ...(land && { land: town }), ...deckOf(town, shut) }
  const [sx, sy] = town.spawns.A[0], open = reachable(coarse, sx, sy)
  const street = (x: number, y: number, turn: Turn): Spot => ({ door: null, level: 0, x: x * 2 + 1, y: y * 2 + 1, turn })
  const doors: Door[] = [], seedOf = (n: number) => (Math.imul(town.seed + 1, 7919) + n * 104729) >>> 0

  town.buildings.forEach((b, i) => {
    if (walkIn(town, b)) return
    const [x, y] = b.door, turn = DIRS.findIndex(([a, c]) => { const nx = x + a, ny = y + c; return nx < b.x || ny < b.y || nx >= b.x + b.w || ny >= b.y + b.h }) as Turn
    const [a, c] = DIRS[turn], place = guess(town, b, seedOf(i))
    if (!open.has((y + c) * town.width + x + a)) return
    doors.push({ id: 'b' + i, name: b.name, spot: street(x + a, y + c, turn), place: inside ? inside(b, place) : place, hatch: false, tile: [x, y] })
  })

  // A way down needs room all round it, so it never stands in a street's only lane or in front of a door.
  const cx = town.width / 2, cy = town.height / 2, taken: [number, number][] = [...doors.map(d => d.tile), [sx, sy]]
  const roomy = (x: number, y: number, by: number) => [-1, 0, 1].every(j => [-1, 0, 1].every(i => open.has((y + j) * town.width + x + i) && x + i > 0 && x + i < town.width - 1))
    && taken.every(([a, b]) => Math.max(Math.abs(a - x), Math.abs(b - y)) > by)
  ;(under ?? (land ? [] : ['dungeon', 'cave', ...(SEWERS.includes(roomEra(town.era)) ? ['sewer' as const] : [])])).forEach((kind, i) => {
    let best: { x: number; y: number; score: number } | undefined
    for (const by of [2, 1]) if (!best) shut.forEach((row, y) => row.forEach((tile, x) => {
      const paved = tile === T.ROAD || tile === T.PLAZA
      if (!roomy(x, y, by)) return
      const far = Math.hypot((x - cx) / cx, (y - cy) / cy), apart = Math.min(...taken.slice(doors.length + 1).map(([a, b]) => Math.hypot(a - x, b - y)), 20) / 20
      // A manhole is in a street near the middle. A mine or a cave is out on open ground, away from the others.
      const score = kind === 'sewer' ? +paved * 2 - far : +!paved * 2 + far + apart
      if (!best || score > best.score) best = { x, y, score }
    }))
    if (!best) return
    const id = 'u' + i, name = NAMES[kind]?.[roomEra(town.era)]?.[0] ?? kind[0].toUpperCase() + kind.slice(1)
    taken.push([best.x, best.y])
    doors.push({ id, name, spot: street(best.x, best.y, 0), place: { kind, size: 'small', seed: seedOf(1000 + i), name }, hatch: true, tile: [best.x, best.y] })
  })

  // A vehicle is longer than its own square, so the ones it reaches are in the way too. One that would cut off a door or a corner gives way.
  // Nobody starts under a parked car: then the nearest square clear of them all will do. Not on the edge, which a shooter closes.
  const vehicles = town.tiles.flatMap((row, y) => row.flatMap((_, x) => vehicleAt(town, x, y) ?? []))
  const clear = (s: Spot) => vehicles.every(v => { const [w, h] = half(v); return Math.abs(s.x - v.x) > w + 0.7 || Math.abs(s.y - v.y) > h + 0.7 })
  const first = street(sx, sy, 1), start = clear(first) ? first : [...open].map(c => [c % town.width, Math.floor(c / town.width)]).filter(([x, y]) => x > 0 && y > 0 && x < town.width - 1 && y < town.height - 1).map(([x, y]) => street(x, y, 1)).filter(clear).sort((a, b) => Math.hypot(a.x - first.x, a.y - first.y) - Math.hypot(b.x - first.x, b.y - first.y))[0] ?? first
  const extra = new Map<Vehicle, number[]>()
  for (const v of vehicles) {
    const [w, h] = half(v), cells: number[] = []
    for (let j = Math.floor(v.y - h); j < v.y + h; j++) for (let i = Math.floor(v.x - w); i < v.x + w; i++)
      if (Math.abs(i + 0.5 - v.x) < w + 0.2 && Math.abs(j + 0.5 - v.y) < h + 0.2 && walkable(map, i, j) && ![start, ...doors.map(d => d.spot)].some(s => near(i, j, s))) cells.push(j * map.width + i)
    extra.set(v, cells)
  }
  // The posts of a hoop and the net behind home plate. They are thinner than a square, and like a car they give way when they close something off.
  for (const p of town.parks ?? []) {
    const flip = p.h > p.w, w = Math.max(p.w, p.h) - 0.64, h = Math.min(p.w, p.h) - 0.64, reach = w / 8 + 1.05, cells = new Set<number>()
    const post = (u: number, v: number) => { const [x, y] = flip ? [p.x + 0.32 + h - v, p.y + 0.32 + u] : [p.x + 0.32 + u, p.y + 0.32 + v]; if (walkable(map, x * 2, y * 2)) cells.add(Math.floor(y * 2) * map.width + Math.floor(x * 2)) }
    if (p.kind === 'basketball') { post(0.16, h / 2); post(w - 0.16, h / 2) }
    else for (let d = 0.67; d <= reach; d += 0.25) { post(0.16, h - d); post(d, h - 0.16) }
    extra.set({ name: p.kind, tile: [p.x, p.y], x: p.x * 2 + p.w, y: p.y * 2 + p.h, long: 0, wide: 0, turn: 0 }, [...cells].filter(c => ![start, ...doors.map(d => d.spot)].some(s => near(c % map.width, Math.floor(c / map.width), s))))
  }
  const kept = new Map([...extra].flatMap(([, cells]) => cells.map(c => [c, map.tiles[Math.floor(c / map.width)][c % map.width]] as const)))
  const put = (cells: number[], tile?: number) => cells.forEach(c => { map.tiles[Math.floor(c / map.width)][c % map.width] = tile ?? kept.get(c)! })
  for (const cells of extra.values()) put(cells, T.COVER)
  for (;;) {
    const seen = reachable(map, start.x, start.y, true), corner = [...reachable(map, start.x, start.y)].map(c => ({ x: c % map.width, y: Math.floor(c / map.width) })).find(c => c.x && c.y && c.x < map.width - 1 && c.y < map.height - 1 && !seen.has(c.y * map.width + c.x))
    const cut = doors.find(d => !seen.has(Math.floor(d.spot.y) * map.width + Math.floor(d.spot.x)))?.spot ?? corner
    const closest = cut && [...extra.keys()].sort((a, b) => Math.hypot(a.x - cut.x, a.y - cut.y) - Math.hypot(b.x - cut.x, b.y - cut.y))[0]
    if (!closest) break
    put(extra.get(closest)!)
    extra.delete(closest)
  }
  return { town, map, doors, vehicles, start }
}

/** Destroys what stands on a square of the street, and changes the region to match: its map, its doors and its vehicles. `blast` leaves rubble, or
 *  a crater in open ground. `bulldoze` leaves clean ground, also where there was rubble. A building or a watchtower goes whole. Water, cliffs and
 *  trenches stay, and so do the hall of a `factory`, the cranes and cargo of a harbor, the hoops and nets of a park,
 *  and what a camp or a factory district has parked.
 *  It returns the squares that changed on the town generator's own map, for `redraw` of the 3D view: none when nothing happened.
 *  A save keeps the options and the list of calls. Make the region again and repeat them. */
export function destroyAt(region: Region, x: number, y: number, how: 'blast' | 'bulldoze' = 'blast'): [number, number][] {
  const { town, map, doors, vehicles } = region, was = new Map<number, number>()
  const body = (v: Vehicle) => {
    const [w, h] = half(v), cells: number[] = []
    for (let j = Math.max(0, Math.floor(v.y - h)); j < Math.min(map.height, v.y + h); j++) for (let i = Math.max(0, Math.floor(v.x - w)); i < Math.min(map.width, v.x + w); i++)
      if (Math.abs(i + 0.5 - v.x) < w + 0.2 && Math.abs(j + 0.5 - v.y) < h + 0.2) cells.push(j * map.width + i)
    return cells
  }
  const at = (c: number) => map.tiles[Math.floor(c / map.width)][c % map.width]
  const put = (c: number, tile: number) => { if (!was.has(c)) was.set(c, at(c)); map.tiles[Math.floor(c / map.width)][c % map.width] = tile }
  const plain = (c: number) => put(c, town.tiles[Math.floor(c / map.width) >> 1][(c % map.width) >> 1])
  // A car is longer than its own square, so a hit on its bonnet is a hit on the car.
  const hit = Math.floor(y) * map.width + Math.floor(x), car = map.tiles[Math.floor(y)]?.[Math.floor(x)] === T.COVER && vehicles.find(v => body(v).includes(hit))
  const [a, b] = car ? car.tile : [Math.floor(x / 2), Math.floor(y / 2)], four = (i: number, j: number) => [0, 1, map.width, map.width + 1].map(c => j * 2 * map.width + i * 2 + c)
  // The posts of a hoop and a net are in the picture for good.
  const posts = town.parks?.length && town.tiles[b]?.[a] !== undefined && town.tiles[b][a] !== T.COVER ? four(a, b).filter(c => at(c) === T.COVER && !vehicles.some(v => body(v).includes(c))) : []
  const changed = (destroy as (...ask: unknown[]) => [number, number][])(town, a, b, how)
  if (!changed.length) return changed
  for (const v of [...vehicles]) if (!vehicleAt(town, ...v.tile)) {
    for (const c of body(v)) if (at(c) === T.COVER) plain(c)
    vehicles.splice(vehicles.indexOf(v), 1)
  }
  for (const [i, j] of changed) four(i, j).forEach(plain)
  for (const c of posts) put(c, T.COVER)
  town.buildings.forEach((b, i) => { const n = b.ruined || b.gone ? doors.findIndex(d => d.id === 'b' + i) : -1; if (n >= 0) doors.splice(n, 1) })
  // What reached over those squares and still stands covers them again.
  for (const v of vehicles) for (const c of body(v)) if (was.get(c) === T.COVER && walkable(map, c % map.width, Math.floor(c / map.width))) put(c, T.COVER)
  if (map.deck) { delete map.deck; Object.assign(map, deckOf(town, shutOf(town))) } // the hall it was in may be gone
  return changed
}
// The generator counts a quarter turn the other way round.
const turned = (facing: Turn) => (4 - facing) % 4
/** How many squares a kind of building takes, across and down. A turn to the side swaps the two. */
export const buildSize = (kind: Buildable, facing: Turn = 0): [number, number] => (sizeOf as (kind: string, turn: number) => [number, number])(kind, turned(facing)).map(n => n * 2) as [number, number]
// Asks the generator, in large squares, while the ones only this region knows to be taken do not look like grass: a car that reaches over them, or a way out.
// A road and a bridge may end at a door.
function asking<A>({ town, map, doors }: Region, [x, y]: number[], [w, h]: number[], kind: Buildable, ask: () => A): A {
  const held: number[][] = []
  for (let j = Math.max(0, y - 1); j <= Math.min(town.height - 1, y + h); j++) for (let i = Math.max(0, x - 1); i <= Math.min(town.width - 1, x + w); i++) if (town.tiles[j][i] === T.GRASS && ([0, 1].some(v => [0, 1].some(u => map.tiles[j * 2 + v][i * 2 + u] !== T.GRASS))
    || (kind !== 'road' && kind !== 'bridge' && doors.some(({ spot }) => spot.x > i * 2 - 1 && spot.x < i * 2 + 3 && spot.y > j * 2 - 1 && spot.y < j * 2 + 3)))) held.push([i, j])
  for (const [i, j] of held) town.tiles[j][i] = T.COVER
  try { return ask() } finally { for (const [i, j] of held) town.tiles[j][i] = T.GRASS }
}
const settle = ({ town, map }: Region, squares: [number, number][]) => { for (const [i, j] of squares) for (const v of [0, 1]) for (const u of [0, 1]) map.tiles[j * 2 + v][i * 2 + u] = town.tiles[j][i]; return squares }
const large = (n: number) => Math.floor(n / 2)
/** Puts one building on the street or on open land, with its top left corner at x, y, and changes the region to match: walking, sight and what fits
 *  beside it. The corner goes to the nearest even square to the left and up. It returns the squares that changed, for `redraw` of the 3D view: none
 *  when it does not fit. It knows nothing of your people, so look first that nobody stands there. A save keeps the list of calls, in one list with
 *  those of `updateAt` and `destroyAt`. */
export function buildAt(region: Region, x: number, y: number, kind: Buildable, { facing = 0, to, ...how }: BuildHow = {}): [number, number][] {
  const a = [large(x), large(y)], b = to?.map(large), corner = a.map((n, k) => Math.min(n, b?.[k] ?? n)), size = b ? a.map((n, k) => Math.abs(b[k] - n) + 1) : buildSize(kind, facing).map(large)
  return settle(region, asking(region, corner, size, kind, () => (raise as (...ask: unknown[]) => [number, number][])(region.town, ...a, kind, { ...how, turn: turned(facing), ...(b && { to: b }) })))
}
/** Changes the building on a square: how much of it is finished, whose it is, or whether a gate is open. It returns its squares for `redraw`, and none
 *  when there is no building or only its wreck. */
export function updateAt(region: Region, x: number, y: number, change: { stage?: number; team?: number | null; open?: boolean }): [number, number][] {
  return settle(region, (update as (...ask: unknown[]) => [number, number][])(region.town, large(x), large(y), change))
}
/** Moves the ground of open land: each corner of the squares, as [x, y, height], goes to that height, in the units of `groundAt`. Corners are at even
 *  numbers. Clear the trees with `destroyAt` first if they should go. It returns the squares that changed, for `redraw`. Buildings do not move with it, so level the
 *  ground before you build. */
export function shapeAt(region: Region, corners: [number, number, number][]): [number, number][] {
  const land = (region.town as Town & { openland?: { heights: number[][] } }).openland, changed = new Map<number, [number, number]>()
  if (!land) return []
  for (const [x, y, z] of corners) {
    const i = large(x), j = large(y); if (land.heights[j]?.[i] === undefined || !Number.isFinite(z)) continue
    land.heights[j][i] = z / 2
    for (const [a, b] of [[i - 1, j - 1], [i, j - 1], [i - 1, j], [i, j]] as [number, number][]) if (a >= 0 && b >= 0 && a < region.town.width && b < region.town.height) changed.set(b * region.town.width + a, [a, b])
  }
  return [...changed.values()]
}
/** True when `buildAt` can put this kind here: on level grass, clear of cars and doors, and with a free square in front of its own door. */
export const canPlaceAt = (region: Region, x: number, y: number, kind: Buildable, facing: Turn = 0): boolean =>
  asking(region, [large(x), large(y)], buildSize(kind, facing).map(large), kind, () => (canBuild as (...ask: unknown[]) => boolean)(region.town, large(x), large(y), kind, turned(facing)))
/** The building that `buildAt` put on a square, or its wreck, in the squares of `region.map`. It is a copy: change the building with `updateAt`. */
export function builtAt(region: Region, x: number, y: number): Built | null {
  const b = (placedAt as (...ask: unknown[]) => Placed | undefined)(region.town, large(x), large(y))
  if (!b) return null
  const { turn, exit, door: _, ...rest } = b, facing = turned(turn as Turn) as Turn
  return { ...rest, x: b.x * 2, y: b.y * 2, w: b.w * 2, h: b.h * 2, facing, ...(exit && { exit: { door: null, level: 0, x: exit[0] * 2 + 1, y: exit[1] * 2 + 1, turn: facing } }) }
}
/** True when a building of w by h squares can stand with its corner at x, y: on grass, nearly level, and not on a door or a way down. It reads
 *  the map as it is now, so rubble has to be cleared first with `destroyAt`. Put what you build in `region.map.tiles` yourself, as `TILE.WALL`. */
export function canBuildAt(region: Region, x: number, y: number, w = 1, h = 1): boolean {
  const { town, map, doors } = region, i = Math.floor(x), j = Math.floor(y), a = Math.floor(i / 2), b = Math.floor(j / 2)
  if (!(w >= 1 && h >= 1) || doors.some(({ spot }) => spot.x > i - 1 && spot.x < i + w + 1 && spot.y > j - 1 && spot.y < j + h + 1)) return false
  for (let v = j; v < j + h; v++) for (let u = i; u < i + w; u++) if (map.tiles[v]?.[u] !== T.GRASS) return false
  return canBuild(town, a, b, Math.ceil((i + w) / 2) - a, Math.ceil((j + h) / 2) - b) as boolean
}

/** The door with this id. */
export const doorOf = (region: Region, id: string | null): Door | undefined => region.doors.find(d => d.id === id)

// Built when first asked for, and kept as non-enumerable symbols on the door so what a player has unlocked
// stays consistent even across separately bundled copies of @xcartridge/places and @xcartridge/places-view.
const BUILT_KEY = Symbol.for('xcartridge.places.built')
const FROM_FILE_KEY = Symbol.for('xcartridge.places.fromFile')
type DoorMeta = Door & { [BUILT_KEY]?: Map<number, PlaceMap>; [FROM_FILE_KEY]?: true }
// A game may freeze its data. Then the notes about a door are kept beside it.
const beside = new WeakMap<Door, DoorMeta>()
const notes = (door: DoorMeta): DoorMeta => {
  if (Object.isExtensible(door)) return door
  if (!beside.has(door)) beside.set(door, { [BUILT_KEY]: door[BUILT_KEY], [FROM_FILE_KEY]: door[FROM_FILE_KEY] } as DoorMeta)
  return beside.get(door)!
}
const built = {
  get: (door: Door) => notes(door)[BUILT_KEY],
  set: (door: Door, map: Map<number, PlaceMap>) => { Object.defineProperty(notes(door), BUILT_KEY, { value: map, writable: true, configurable: true }) },
}
const fromFile = {
  has: (door: Door) => !!notes(door)[FROM_FILE_KEY],
  add: (door: Door) => { Object.defineProperty(notes(door), FROM_FILE_KEY, { value: true, writable: true, configurable: true }) },
}
const cachedThings = new WeakMap<PlaceMap, Map<string, PlaceThing[]>>()
const AUTHORED = ['entrance', 'floors', 'rooms', 'locks', 'secret', 'traps', 'enemies'] as const
const authored = (ask: PlaceAsk) => AUTHORED.some(k => ask[k] !== undefined)
function checkAsk(ask: PlaceAsk): void {
  const { kind, size, entrance, secret, markers } = ask
  if (markers !== undefined && markers !== 'loose' && markers !== 'fitted') throw Error(`Unknown markers: ${markers}. Pick one of loose, fitted`)
  if (entrance !== undefined && !['S', 'W', 'N', 'E'].includes(entrance)) throw Error(`Unknown entrance: ${entrance}. Pick one of S, W, N, E`)
  if (entrance !== undefined && entrance !== 'S' && ['dungeon', 'sewer', 'cave'].includes(kind)) throw Error(`A ${kind} has no entrance to turn`)
  if (kind !== 'dungeon') for (const name of AUTHORED.slice(1)) if (ask[name] !== undefined) throw Error(`Only a dungeon takes ${name}`)
  if (secret !== undefined && typeof secret !== 'boolean') throw Error(`secret is true or false, not ${secret}`)
  for (const [name, min, max] of [['floors', 1, 5], ['rooms', 5, { small: 7, medium: 12, large: 22 }[size]], ['locks', 0, 12], ['traps', 0, 100], ['enemies', 0, 100]] as const)
    if (ask[name] !== undefined && !(Number.isInteger(ask[name]) && ask[name]! >= min && ask[name]! <= max)) throw Error(`${name} is a whole number from ${min} to ${max}, not ${ask[name]}`)
}
/** One floor of the place behind a door. Throws when the door is locked or unknown, or when what it asks for does not fit. */
export function placeAt(region: Region, doorId: string, level = 0): PlaceMap {
  const door = doorOf(region, doorId), place = door?.place
  if (!door || !place) throw Error(`Nothing is behind door ${doorId}`)
  let known = built.get(door)
  if (!known) built.set(door, known = new Map())
  let map = known.get(level)
  if (!map) {
    if (fromFile.has(door)) throw Error(`The place behind door ${doorId} has no floor ${level}`)
    checkAsk(place)
    if (place.kind === 'factory') needsFactories(region.town.era)
    const make = authored(place) ? design as unknown as typeof build : build
    map = { ...make({ ...place, era: region.town.era, level, ...((place.markers ?? (authored(place) ? 'fitted' : 'loose')) === 'fitted' && { tidy: true }) }), look: place.look, light: place.light } as PlaceMap
    if (place.clear) map = cleared(map, place.clear)
    known.set(level, map)
  }
  return map
}
/** The same room without some of its furniture. Where a piece stood is floor, unless another one stands there too. */
function cleared(map: PlaceMap, pieces: string[]): PlaceMap {
  const goes = (p: PlaceMap['props'][number]) => pieces.includes(p.piece), props = map.props.filter(p => !goes(p)), tiles = map.tiles.map(row => [...row])
  const covers = (x: number, y: number) => props.some(p => x >= p.x && y >= p.y && x < p.x + p.w && y < p.y + p.h)
  for (const p of map.props.filter(goes)) for (let y = p.y; y < p.y + p.h; y++) for (let x = p.x; x < p.x + p.w; x++) if (!covers(x, y) && (tiles[y][x] === T.COVER || tiles[y][x] === T.TREE)) tiles[y][x] = T.FLOOR
  return { ...map, props, tiles }
}
/** The same region with one more place in it, for a job, a quest or a dungeon of the day. The same ask always builds the
 *  same place, so a save only needs the ask. `spot` is where you stand to go in; by default the region's own start.
 *  With `hatch` the view draws a way down there. In place of an ask, `floors` takes a place from a file, from `readPlace`. */
export function withPlace(region: Region, extra: { id: string; name: string; spot?: Spot; hatch?: boolean } & ({ place: PlaceAsk; floors?: undefined } | { floors: PlaceMap[]; place?: undefined })): Region {
  const { id, name, floors, spot = region.start, hatch = false } = extra
  if (doorOf(region, id)) throw Error(`This region already has a door ${id}`)
  if (floors && !(floors.length && floors.length === floors[0].levels && floors.every((f, i) => f.level === i))) throw Error('A place needs all its floors, the lowest number first')
  const place: PlaceAsk = floors ? { kind: floors[0].kind, size: floors[0].size, seed: floors[0].seed } : extra.place!
  for (const [what, value, all] of [['place', place.kind, KINDS], ['look', place.look, PLACE_LOOKS], ['light', place.light, PLACE_LIGHTS], ['art', place.art, PLACE_ARTS]] as [string, string | undefined, string[]][])
    if (value !== undefined && !all.includes(value)) throw Error(`Unknown ${what}: ${value}. Pick one of ${all.join(', ')}`)
  if (place.kind === 'factory' && !floors) needsFactories(region.town.era)
  checkAsk(place)
  const door: Door = { id, name, spot: { ...spot }, place: { ...place, name: place.name ?? floors?.[0].name ?? name }, hatch, tile: [Math.floor(spot.x / 2), Math.floor(spot.y / 2)] }
  const next = { ...region, doors: [...region.doors, door] }
  if (floors) { fromFile.add(door); built.set(door, new Map(structuredClone(floors).map((f, i) => [i, f]))) }
  // What does not fit on an upper floor is said now, not when a player gets there.
  else if (authored(place)) for (let level = 0; level < placeAt(next, id).levels; level++) placeAt(next, id, level)
  return next
}

/** A place from the JSON of the interior builder's editor: one floor, or all of them. It checks the whole file and throws when
 *  something is wrong. Give the floors to `withPlace` to play them. */
export function readPlace(json: string | object): PlaceMap[] {
  const { floors } = (readGame as (input: unknown) => { floors: (PlaceMap & { navigation?: unknown; surface?: string })[] })(json)
  return floors.map(({ navigation: _, surface, look: own, ...floor }) => {
    const look = surface || own
    if (look !== undefined && !PLACE_LOOKS.includes(look)) throw Error(`Unknown look: ${look}. Pick one of ${PLACE_LOOKS.join(', ')}`)
    return { ...floor, ...(look && { look }) }
  })
}
/** Takes the key or springs the trap on the square where somebody has stepped. With `search` it finds a secret door beside them
 *  instead. It changes the map and returns what changed, or null. The game gives the reward or the damage. */
export function interact(map: PlaceMap, at: { x: number; y: number; z?: number }, search = false): PlaceEvent | null {
  return (at.z ?? 0) > 1 ? null : (act as (...ask: unknown[]) => PlaceEvent | null)(map, [Math.floor(at.x), Math.floor(at.y)], search)
}
/** Everything that was taken, opened, found or sprung behind the doors of a region, as short strings for a save. */
export const eventsUsed = (region: Region): string[] => region.doors.flatMap(d => [...built.get(d) ?? []].flatMap(([level, map]) =>
  (map.events ?? []).filter(e => e.used).map(e => `${d.id}/${level}/${e.type}/${e.x}/${e.y}`))).sort()
/** Puts that back on a region you have just made again from a save. Do it before `safeSpot`. It throws on a list that is not one,
 *  and passes over what the maps no longer have. */
export function restoreEvents(region: Region, used: unknown): void {
  const parts = Array.isArray(used) && used.length <= 1e5 ? used.map(u => typeof u === 'string' ? /^(.+)\/(\d+)\/(key|lock|secret|trap)\/(\d+)\/(\d+)$/.exec(u) : null) : [null]
  if (parts.some(p => !p)) throw Error('Not a list of used events')
  for (const [, id, level, type, x, y] of parts as RegExpExecArray[]) {
    if (!doorOf(region, id)?.place || +level >= placeAt(region, id).levels) continue
    const event = placeAt(region, id, +level).events?.find(e => e.type === type && e.x === +x && e.y === +y)
    if (event) event.used = true
  }
}
/** The shortest way between two squares behind one door, also up to a catwalk and across floors by the stairs. Both ends are
 *  included, and it is empty when there is no way. Call `takeExit` where the floor changes. Locked and unfound doors are in the
 *  way. `blocked` adds more, such as somebody who stands there; never block where the walk starts. */
export function journey(region: Region, from: Pick<Spot, 'door' | 'level' | 'x' | 'y'> & { z?: number }, to: Pick<Spot, 'door' | 'level' | 'x' | 'y'> & { z?: number },
  blocked?: (x: number, y: number, level: number, up: boolean) => boolean): Step[] {
  const door = from.door
  if (door === null || to.door !== door) throw Error('A journey stays behind one door. Use walkWay on the street')
  const floors = Array.from({ length: placeAt(region, door).levels }, (_, level) => placeAt(region, door, level))
  const end = (s: typeof from) => [s.level, Math.floor(s.x), Math.floor(s.y), (s.z ?? 0) > 1]
  const way = (route as (...ask: unknown[]) => [number, number, number, boolean?][] | null)({ floors }, end(from), end(to),
    { blocked: blocked && ((x: number, y: number, up: boolean, level: number) => blocked(x, y, level, up)) })
  return (way ?? []).map(([level, x, y, up]) => ({ door, level, x: x + 0.5, y: y + 0.5, z: up ? floors[level].deck!.height : 0 }))
}
/** Squares to put foes, guards or prizes on, the nearest to `from` first. Each has open floor all around, stands at least
 *  `least` away from `from`, and is as far as it can be from the others. The same map always gives the same squares. */
export function spread(map: PlayMap, from: { x: number; y: number }, count: number, least = 4): { x: number; y: number }[] {
  map = opened(map)
  const far = [...reachable(map, from.x, from.y, true)].map(c => ({ x: c % map.width + 0.5, y: Math.floor(c / map.width) + 0.5 }))
    .filter(c => Math.hypot(c.x - from.x, c.y - from.y) >= least)
  // Squares with room all around come first. A room full of tables has few, so then a free square on each side will do, or any.
  const roomy = (most: number) => far.filter(c => [-1, 0, 1].every(dy => [-1, 0, 1].every(dx => Math.abs(dx) + Math.abs(dy) > most || walkable(map, c.x + dx, c.y + dy))))
  const open = [2, 1, 0].map(roomy).find((list, i) => i === 2 || list.length >= count)!
  // How far each square is from the door and from everyone placed so far.
  const room = open.map(c => Math.hypot(c.x - from.x, c.y - from.y) * 0.9), out: { x: number; y: number }[] = []
  while (out.length < Math.min(count, open.length)) {
    let best = 0
    for (let i = 1; i < room.length; i++) if (room[i] > room[best]) best = i
    out.push(open[best])
    for (let i = 0; i < room.length; i++) room[i] = Math.min(room[i], Math.hypot(open[i].x - open[best].x, open[i].y - open[best].y))
  }
  return out.sort((a, b) => Math.hypot(a.x - from.x, a.y - from.y) - Math.hypot(b.x - from.x, b.y - from.y))
}
/** The map someone at `spot` is walking on. */
export const mapAt = (region: Region, spot: Pick<Spot, 'door' | 'level'>): PlayMap => spot.door === null ? region.map : placeAt(region, spot.door, spot.level)

const inPlace = (door: string, level: number, at: { x: number; y: number; turn: Turn }): Spot => ({ door, level, x: at.x + 0.5, y: at.y + 0.5, turn: at.turn })
/** Where you stand after going in through a door, or null when it is locked. */
export function enterPlace(region: Region, doorId: string): Spot | null {
  return doorOf(region, doorId)?.place ? inPlace(doorId, 0, placeAt(region, doorId).start) : null
}
/** Where you stand after taking an exit: back on the street, or beside the matching stairs on another floor. */
export function takeExit(region: Region, spot: Spot, to: 'out' | number): Spot {
  if (spot.door === null || !placeAt(region, spot.door, spot.level).exits.some(e => e.to === to)) throw Error(`No way to ${to} from here`)
  if (to === 'out') return { ...doorOf(region, spot.door)!.spot }
  const next = placeAt(region, spot.door, to)
  return inPlace(spot.door, to, next.exits.find(e => e.to === spot.level)?.stand ?? next.start)
}
/** Starts for up to 16 players on the map someone at `at` is on, player 1 first. They are as far apart as they can be for any
 *  number, so a game for three uses the first three. A small place has room for 4 and a medium one for 8. */
export function playerStarts(region: Region, at: Pick<Spot, 'door' | 'level'>, count = 16): Spot[] {
  const map = mapAt(region, at), facing = (x: number, y: number): Turn => { const a = map.width / 2 - x, b = map.height / 2 - y; return Math.abs(a) > Math.abs(b) ? (a > 0 ? 1 : 3) : b > 0 ? 0 : 2 }
  if (at.door !== null) {
    const { players, start } = map as PlaceMap
    return players.slice(0, count).map(([x, y], i) => inPlace(at.door!, at.level, { x, y, turn: i ? facing(x, y) : start.turn }))
  }
  // A parked car can reach over a start. Then the nearest square of the street that is free will do.
  const { town } = region, open = reachable(map, region.start.x, region.start.y), free: [number, number][] = []
  for (let y = 1; y < town.height - 1; y++) for (let x = 1; x < town.width - 1; x++) if ([0, 1].every(j => [0, 1].every(i => open.has((y * 2 + j) * map.width + x * 2 + i)))) free.push([x, y])
  return town.players.slice(0, count).map(([a, b]) => {
    const far = ([x, y]: [number, number]) => Math.hypot(x - a, y - b), [x, y] = free.splice(free.reduce((best, c, i) => far(c) < far(free[best]) ? i : best, 0), 1)[0]
    return { door: null, level: 0, x: x * 2 + 1, y: y * 2 + 1, turn: facing(x * 2 + 1, y * 2 + 1) }
  })
}
/** Checks a spot from a save. One that is no longer a place to stand becomes the way in, or the start of the town. */
export function safeSpot(region: Region, value: unknown): Spot {
  const s = value as Spot, whole = !!s && typeof s === 'object' && [s.x, s.y].every(Number.isFinite) && [0, 1, 2, 3].includes(s.turn) && Number.isInteger(s.level) && s.level >= 0
  const door = whole && s.door !== null ? doorOf(region, s.door) : undefined
  if (!whole || (s.door !== null && !door?.place)) return { ...region.start }
  if (door && s.level >= placeAt(region, door.id).levels) return enterPlace(region, door.id)!
  if (walkable(mapAt(region, s), s.x, s.y)) return { door: s.door, level: s.level, x: s.x, y: s.y, turn: s.turn }
  return door ? enterPlace(region, door.id)! : { ...region.start }
}

/** Close enough to talk over a counter, open a chest or be seen: two squares. */
const nearby = (map: PlayMap, seen: Set<number>, at: { x: number; y: number }) => [-2, -1, 0, 1, 2].some(j => [-2, -1, 0, 1, 2].some(i => {
  const x = Math.floor(at.x) + i, y = Math.floor(at.y) + j
  return x >= 0 && x < map.width && seen.has(y * map.width + x)
}))

const SEATS: Record<string, number> = { chair: 0.47, stool: 0.74, bench: 0.48, booth: 0.46, sofa: 0.54, armchair: 0.53, couch: 0.5, recliner: 0.5, wingchair: 0.53, barberchair: 0.58, cushion: 0.11, cinemaseat: 0.52 }
const FOLK = new Set(['keeper', 'customer', 'worker', 'guard', 'prisoner'])
/** The squares around one, the nearest first. */
const RING = [-2, -1, 0, 1, 2].flatMap(a => [-2, -1, 0, 1, 2].map(b => [a, b])).filter(([a, b]) => a || b).sort((p, q) => Math.hypot(p[0], p[1]) - Math.hypot(q[0], q[1]))
/** Everyone and everything that matters on a map: doors on the street, and inside the people, foes, loot, chests, stairs and
 *  the way out. Kinds inside: keeper, customer, worker, guard, prisoner, patient (in a hospital bed), bed, shooter, enemy, boss, loot, chest, stairs, out. */
export function thingsIn(region: Region, spot: Pick<Spot, 'door' | 'level'>): PlaceThing[] {
  if (spot.door === null) return region.doors.map(d => ({ id: d.id, kind: d.hatch ? 'hatch' : 'door', x: d.spot.x, y: d.spot.y }))
  const raw = placeAt(region, spot.door, spot.level), at = `${spot.door}/${spot.level}/`
  let byKey = cachedThings.get(raw)
  let list = byKey?.get(at)
  if (!list) {
    const map = opened(raw), seen = reachable(map, map.start.x, map.start.y)
    const all: PlaceThing[] = [
      ...map.spots.map(s => {
        const here = { x: s.x + 0.5, y: s.y + 0.5 }, seat = map.props.find(p => Object.hasOwn(SEATS, p.piece) && s.x >= p.x && s.y >= p.y && s.x < p.x + p.w && s.y < p.y + p.h)
        // The generator puts furniture on some of the places it keeps for people. They stand on the nearest free square then.
        const free = !seat && FOLK.has(s.type) && !walkable(map, here.x, here.y) ? RING.map(([a, b]) => ({ x: here.x + a, y: here.y + b })).find(c => walkable(map, c.x, c.y) && !map.exits.some(e => Math.floor(c.x) === e.stand.x && Math.floor(c.y) === e.stand.y)) : null
        return { id: `${at}${s.type}-${s.x}-${s.y}`, kind: s.type, ...free ?? here, ...seat && { seat: { turn: seat.turn as Turn, high: SEATS[seat.piece] } } }
      }),
      ...map.props.filter(p => p.piece === 'chest').map(p => ({ id: `${at}chest-${p.x}-${p.y}`, kind: 'chest', x: p.x + 0.5, y: p.y + 0.5 })),
      ...map.exits.map(e => ({ id: `${at}to-${e.to}`, kind: e.to === 'out' ? 'out' : 'stairs', x: e.stand.x + 0.5, y: e.stand.y + 0.5, to: e.to })),
    ]
    // The generator may name a spot twice, or put one where nobody can get to it.
    const seenIds = new Set<string>()
    list = all.filter(t => { if (seenIds.has(t.id)) return false; seenIds.add(t.id); return nearby(map, seen, t) })
    if (!byKey) cachedThings.set(raw, byKey = new Map())
    byKey.set(at, list)
  }
  return list.map(t => t.seat ? { ...t, seat: { ...t.seat } } : { ...t })
}

/** Looks for anything wrong: a door nobody can stand at, a floor with no way on, a thing out of reach. Empty means none.
 *  It builds every floor of every place, so use it in a test and not in the game. */
export function checkRegion(region: Region): string[] {
  const bad: string[] = [], streets = reachable(region.map, region.start.x, region.start.y)
  if (!streets.size) bad.push('nobody can stand at the start')
  const key = (map: PlayMap, x: number, y: number) => Math.floor(y) * map.width + Math.floor(x)
  for (const d of region.doors) {
    if (!streets.has(key(region.map, d.spot.x, d.spot.y))) bad.push(`${d.name} (${d.id}) cannot be reached`)
    if (!d.place) continue
    for (let level = 0; level < placeAt(region, d.id).levels; level++) {
      const map = opened(placeAt(region, d.id, level)), from = level ? takeExit(region, { ...enterPlace(region, d.id)!, level: level - 1 }, level) : enterPlace(region, d.id)!
      const seen = reachable(map, from.x, from.y), things = thingsIn(region, { door: d.id, level })
      if (!seen.size) bad.push(`nobody can stand where they arrive in ${d.name}, floor ${level}`)
      for (const t of things) if (!nearby(map, seen, t)) bad.push(`${t.id} in ${d.name} is out of reach`)
      for (const to of [level ? level - 1 : 'out', ...(level < map.levels - 1 ? [level + 1] : [])]) if (!things.some(t => t.to === to)) bad.push(`${d.name}, floor ${level} has no way to ${to}`)
    }
  }
  return bad
}

/** Low things and drops you cannot walk over, but can see and shoot over. Higher than the 0.3 step of the `fps` module. */
const LOW = 0.6
/** The same map for the `fps` module. Furniture, fences and water are floor too high to climb, so shots pass over them. Hills and trenches come along,
 *  and what stands on them has open doorways.
 *  `things` must hold one `start`. Use the people sizes of `PERSON`, because these squares are 1.2 m. */
export function shooterMap(map: PlayMap, things: { kind: string; x: number; y: number }[]) {
  const walls: string[] = [], floors: number[] = [], slopes: number[] = [], doors: { cell: number; kind: string; key: string }[] = []
  map.tiles.forEach((row, y) => row.forEach((tile, x) => {
    const edge = !x || !y || x === map.width - 1 || y === map.height - 1
    const solid = tile === T.WALL || tile === T.TREE || tile === T.RAMPART || shut(map, x, y) // build it again after `interact`
    walls.push(solid ? 'wall' : edge ? 'edge' : '')
    const low = !solid && !WALKABLE.has(tile) ? LOW : 0
    if (map.land) {
      const c = cornersOf(map, x, y).map(h => h + low)
      slopes.push(...c); floors.push((c[0] + c[2]) / 2)
    } else floors.push(low)
    if (tile === T.DOOR && !edge && !map.land) doors.push({ cell: y * map.width + x, kind: 'door', key: '' })
  }))
  return { width: map.width, height: map.height, walls, floors, ...(map.land && { slopes }), doors, things: things.map(t => ({ kind: t.kind, x: t.x, y: t.y })) }
}
/** Player sizes for the `fps` module at this scale: about 1.8 m tall, walking at a quick 4 m a second. */
export const PERSON = { radius: 0.27, tall: 1.5, eye: 1.44, step: 0.3, speed: 0.056 }

/** The same map as rows of letters, for turn-based and tile games: `#` blocks sight and steps, `o` is low cover, `=` a fence,
 *  bars or a cliff, `~` water, `+` a door, `.` open floor. Give `area` to cut out a part, such as one street for a fight. */
export function textMap(map: PlayMap, area: { x: number; y: number; w: number; h: number } = { x: 0, y: 0, w: map.width, h: map.height }): string[] {
  const letter = (tile: number | undefined) => tile === undefined || tile === T.WALL || tile === T.TREE || tile === T.RAMPART ? '#'
    : tile === T.COVER ? 'o' : tile === T.FENCE || tile === T.CLIFF ? '=' : tile === T.WATER ? '~' : tile === T.DOOR ? '+' : '.'
  return Array.from({ length: area.h }, (_, j) => Array.from({ length: area.w }, (_, i) => shut(map, area.x + i, area.y + j) ? '#' : letter(map.tiles[area.y + j]?.[area.x + i])).join(''))
}
