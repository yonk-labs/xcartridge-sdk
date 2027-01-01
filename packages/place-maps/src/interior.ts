// @ts-nocheck
// Copied by tools/sdk/import-maps.mjs. Do not edit: change the original and copy it again.
import { T as t, WALKABLE as walkable, lineOfSight as sight } from './town.js';
const DIRS = [[0, 1], [1, 0], [0, -1], [-1, 0]]; // turn 0..3: which way the front of a piece faces

// name: [width, depth, class]. low blocks walking, tall blocks walking and sight, the rest block nothing.
const PIECES = {
  table: [1, 1, 'low'], longtable: [2, 1, 'low'], lowtable: [2, 1, 'low'], meeting: [4, 2, 'low'],
  chair: [1, 1, 'low'], stool: [1, 1, 'low'], bench: [2, 1, 'low'], booth: [2, 1, 'low'], sofa: [2, 1, 'low'], armchair: [1, 1, 'low'],
  counter: [2, 1, 'low'], bar: [2, 1, 'low'], desk: [2, 1, 'low'], reception: [2, 1, 'low'], workbench: [2, 1, 'low'], prep: [2, 1, 'low'],
  bed: [1, 2, 'low'], bigbed: [2, 2, 'low'], bunk: [1, 2, 'low'], toilet: [1, 1, 'low'], sink: [1, 1, 'low'], stove: [1, 1, 'low'], tub: [1, 2, 'low'],
  crate: [1, 1, 'low'], barrel: [1, 1, 'low'], sacks: [1, 1, 'low'], chest: [1, 1, 'low'], plant: [1, 1, 'low'], display: [1, 1, 'low'], produce: [2, 1, 'low'],
  anvil: [1, 1, 'low'], tyres: [1, 1, 'low'], barberchair: [1, 1, 'low'], piano: [2, 1, 'low'], hologram: [1, 1, 'low'], tv: [1, 1, 'low'],
  shelf: [2, 1, 'tall'], rack: [2, 1, 'tall'], bookcase: [2, 1, 'tall'], cratestack: [1, 1, 'tall'], wardrobe: [1, 1, 'tall'], cabinet: [1, 1, 'tall'], fridge: [1, 1, 'tall'],
  hearth: [2, 1, 'tall'], forge: [2, 1, 'tall'], screen: [2, 1, 'tall'], machine: [1, 1, 'tall'], arcade: [1, 1, 'tall'], jukebox: [1, 1, 'tall'], armour: [1, 1, 'tall'], mannequin: [1, 1, 'tall'],
  coffin: [1, 2, 'low'], altar: [2, 1, 'low'], throne: [1, 1, 'tall'], pillar: [1, 1, 'tall'], statue: [1, 1, 'tall'], campfire: [1, 1, 'low'], minecart: [2, 1, 'low'], console: [2, 1, 'low'], tank: [1, 1, 'tall'],
  readingtable: [2, 1, 'low'], catalogue: [1, 1, 'low'], globe: [1, 1, 'low'], bookcart: [1, 1, 'low'],
  labbench: [2, 1, 'low'], fumehood: [2, 1, 'tall'], skeleton: [1, 1, 'tall'], apparatus: [2, 2, 'tall'],
  couch: [2, 1, 'low'], recliner: [1, 1, 'low'], wingchair: [1, 1, 'low'], canopybed: [2, 2, 'low'], platformbed: [2, 2, 'low'], ironbed: [1, 2, 'low'], brassbed: [2, 2, 'low'], nightstand: [1, 1, 'low'], dresser: [2, 1, 'low'],
  cubicle: [2, 1, 'low'], standdesk: [2, 1, 'low'], execdesk: [2, 1, 'low'], serverrack: [1, 1, 'tall'],
  clothesrack: [2, 1, 'low'], roundrack: [1, 1, 'low'], foldtable: [1, 1, 'low'], clotheswall: [2, 1, 'tall'], fittingroom: [1, 1, 'tall'], records: [2, 1, 'low'],
  hazdrum: [1, 1, 'low'], teslacoil: [1, 1, 'tall'], roboarm: [1, 1, 'tall'], cryopod: [2, 1, 'low'], generator: [2, 1, 'low'],
  kitrack: [2, 1, 'tall'], fieldcase: [1, 1, 'low'], opsdisplay: [5, 1, 'tall'], maptable: [3, 2, 'low'],
  silo: [5, 5, 'tall'], hospitalbed: [1, 2, 'low'], medcart: [1, 1, 'low'], aisleline: [1, 1, 'flat'],
  press: [2, 2, 'tall'], vat: [2, 2, 'tall'], boiler: [3, 2, 'tall'], post: [1, 1, 'tall'], conveyor: [2, 1, 'low'], lathe: [2, 1, 'low'], pallet: [1, 1, 'low'], forklift: [1, 2, 'tall'],
  moviescreen: [5, 1, 'tall'], cinemaseat: [1, 1, 'low'],
  lane: [1, 1, 'low'], target: [1, 1, 'low'], lumber: [2, 1, 'low'], ladder: [1, 1, 'tall'],
  stalagmite: [1, 1, 'tall'], boulder: [1, 1, 'low'], crystal: [1, 1, 'low'], valve: [1, 1, 'low'],
  stairsup: [1, 2, 'stairs'], stairsdown: [1, 2, 'stairs'], catstairs: [2, 5, 'stairs'],
  rug: [3, 2, 'flat'], mat: [1, 1, 'flat'], cushion: [1, 1, 'flat'], bones: [1, 1, 'flat'], rubble: [1, 1, 'flat'], mushrooms: [1, 1, 'flat'], drain: [1, 1, 'flat'],
  sconce: [1, 1, 'wall'], banner: [1, 1, 'wall'], picture: [1, 1, 'wall'], 'window': [1, 1, 'wall'], mirror: [1, 1, 'wall'], neon: [1, 1, 'wall'], pipe: [1, 1, 'wall'], board: [1, 1, 'wall'],
  dishes: [1, 1, 'wall'], highwindow: [1, 1, 'wall'], rollerdoor: [1, 1, 'wall'], velvetrope: [2, 1, 'low'],
  lamp: [1, 1, 'ceiling'], highbay: [1, 1, 'ceiling'], crane: [1, 1, 'ceiling'],
};
const TILE = { low: t.COVER, tall: t.TREE };

// Building names per era, so random shops are a smithy in one town and a video rental in another.
const PLANTS = ['Foundry', 'Assembly', 'Workshop'];
const NAMES = {
  factory: { victorian: ['Ironworks', 'Workshop', 'Foundry'], fifties: ['Ironworks', ...PLANTS], seventies: PLANTS, nineties: PLANTS, modern: PLANTS, future: PLANTS }, // the town's names for its halls
  military: { modern: ['Military Supply Room', 'Command HQ', 'Missile Launch Facility', 'Military Hospital'] },
  shop: { medieval: ['Market', 'Smithy', 'General Store', 'Tailor'], castle: ['Market', 'Armory', 'Tailor'], japan: ['Market', 'Forge', 'General Store', 'Tailor'], west: ['General Store', 'Blacksmith', 'Barber', 'Outfitter'], victorian: ['Shop', 'Grocery', 'Foundry', 'Tailor'],
    modern: ['Market', 'Grocery', 'Garage', 'Weapons Shop', 'Hardware Store', 'Gun Range', 'Clothing Store'], fifties: ['Grocery', 'General Store', 'Barber', 'Gas Station', 'Clothing Store'], seventies: ['Grocery', 'Pharmacy', 'Pawn Shop', 'Record Store', 'Gas Station', 'Clothing Store'], nineties: ['Video Rental', 'Arcade', 'Mall', 'Grocery', 'Clothing Store'], future: ['Depot', 'Fabricator', 'Market', 'Outfitter'] },
  restaurant: { medieval: ['Tavern'], castle: ['Tavern'], japan: ['Teahouse'], west: ['Saloon'], victorian: ['Pub'], modern: ['Diner', 'Cocktail Bar'], fifties: ['Diner'], seventies: ['Diner', 'Cocktail Bar'], nineties: ['Coffee Shop', 'Diner'], future: ['Cantina'] },
  hotel: { medieval: ['Inn'], castle: ['Inn'], japan: ['Ryokan'], west: ['Boarding House'], fifties: ['Motel'], seventies: ['Motel'] },
  office: { medieval: ['Guild Hall'], castle: ['Steward\'s Office'], japan: ['Magistrate'], west: ['Bank'], victorian: ['Town Hall', 'Bank'], modern: ['Office', 'Bank'], future: ['Council'] },
  library: { medieval: ['Scriptorium'], castle: ['Castle Library'], japan: ['Scroll Hall'], west: ['Reading Room'], victorian: ['Library', 'Athenaeum'], modern: ['Public Library', 'University Library'], fifties: ['Public Library'], seventies: ['Public Library'], nineties: ['Public Library', 'School Library'], future: ['Data Archive'] },
  lab: { medieval: ['Alchemist'], castle: ['Court Alchemist'], japan: ['Apothecary'], west: ['Assay Office'], victorian: ['Laboratory'], modern: ['Research Laboratory', 'University Laboratory'], fifties: ['Atomic Laboratory'], seventies: ['Research Laboratory'], nineties: ['Research Laboratory', 'Genetics Laboratory'], future: ['Bio Laboratory'] },
  prison: { medieval: ['Watch House'], castle: ['Guardhouse'], japan: ['Guardhouse'], west: ['Jail'], future: ['Security'] },
  dungeon: { medieval: ['Crypt'], castle: ['Castle Dungeon'], japan: ['Shrine Vaults'], west: ['Abandoned Mine'], victorian: ['Catacombs'], modern: ['Bunker'], fifties: ['Fallout Shelter'], seventies: ['Bunker'], nineties: ['Sealed Laboratory'], future: ['Derelict Station'] },
};
// Use the town's signs verbatim in saved maps, and the corresponding trade when furnishing a room.
NAMES.shop.mainstreet = ['Bijou Theater', "Hank's Hardware", 'Pharmacy', 'General Store', "Sal's Barbershop", 'Spin City Records', "Gus's Gas", "Pip's Garage",
  'Florist', 'Clock Shop', 'Maple Books', 'Five & Dime', 'Gem Jewelers', "Rosa's Trading Post", 'Town Arcade', 'Hi-Fi Repair', 'Skyview Drive-In', 'Wonder Wheel', 'Maple Lanes', 'Clothing Store'];
NAMES.restaurant.mainstreet = ["Rita's Diner", 'Soda Pop', 'Bakery', 'Ice Cream'];
NAMES.office.mainstreet = ['WFM Radio', 'Maple Falls Bank', 'Post Office', 'Daily News', 'Maple Falls High'];
NAMES.hotel.mainstreet = ['Starlite Motel'];
NAMES.library.mainstreet = ['Library'];
NAMES.lab.mainstreet = ['Atomic Laboratory'];
NAMES.prison.mainstreet = ['Police Station'];
NAMES.dungeon.mainstreet = ['Fallout Shelter'];
const TRADES = {
  "Hank's Hardware": 'Hardware Store', "Sal's Barbershop": 'Barber', 'Spin City Records': 'Record Store', "Gus's Gas": 'Gas Station',
  "Pip's Garage": 'Garage', 'Town Arcade': 'Arcade', "Rosa's Trading Post": 'General Store', 'Hi-Fi Repair': 'Hardware Store',
  "Rita's Diner": 'Diner', 'Movie Theater': 'Bijou Theater',
};
const trade = (era, name) => era === 'mainstreet' && Object.hasOwn(TRADES, name) ? TRADES[name] : name;
const period = era => era === 'mainstreet' ? 'fifties' : era;
const KINDS = ['shop', 'restaurant', 'home', 'hotel', 'office', 'library', 'lab', 'prison', 'dungeon', 'sewer', 'cave', 'military', 'factory'];
const ERA_LIST = ['castle', 'medieval', 'japan', 'west', 'victorian', 'fifties', 'mainstreet', 'seventies', 'nineties', 'modern', 'future'];
// Width from-to, height from-to, floors from-to. (A prison's height follows from its cells.) A standard town map is 72x52,
// and one of its squares is two of these across: a large dungeon covers as much ground as a whole town.
const SIZES = {
  factory: { small: [23, 27, 19, 22], medium: [35, 42, 26, 31], large: [52, 62, 38, 45] },
  military: { small: [21, 23, 17, 19], medium: [29, 31, 23, 25], large: [39, 43, 29, 33] },
  shop: { small: [10, 13, 10, 12], medium: [17, 22, 14, 18], large: [30, 40, 24, 31] },
  restaurant: { small: [12, 14, 13, 14], medium: [18, 23, 16, 20], large: [30, 38, 24, 30] },
  home: { small: [10, 12, 9, 11], medium: [13, 17, 12, 15, 1, 2], large: [22, 28, 18, 20, 2, 2] },
  hotel: { small: [20, 24, 14, 16, 2, 2], medium: [28, 34, 18, 20, 2, 4], large: [46, 58, 20, 23, 3, 5] },
  office: { small: [19, 23, 16, 17], medium: [36, 44, 26, 31, 1, 3], large: [60, 74, 42, 50, 2, 4] },
  library: { small: [15, 19, 13, 16], medium: [28, 34, 22, 27, 1, 2], large: [46, 56, 32, 40, 2, 3] },
  lab: { small: [17, 21, 15, 17], medium: [36, 42, 26, 30, 1, 2], large: [56, 68, 40, 46, 2, 3] },
  prison: { small: [14, 20], medium: [28, 38], large: [58, 74] },
  dungeon: { small: [70, 74, 50, 54, 2, 2], medium: [100, 108, 72, 80, 3, 3], large: [140, 148, 100, 108, 3, 3] },
  sewer: { small: [46, 60, 34, 44], medium: [70, 84, 50, 60], large: [104, 120, 74, 86] },
  'Bijou Theater': { small: [12, 12, 16, 17], medium: [18, 22, 17, 19], large: [30, 36, 26, 30] },
  'Gun Range': { small: [10, 10, 15, 15], medium: [16, 18, 22, 22], large: [26, 30, 32, 38] }, // a shop with a layout of its own
  cave: { small: [46, 60, 36, 46, 1, 2], medium: [72, 84, 52, 60, 2, 2], large: [104, 120, 76, 88, 2, 3] },
};
const SIZE_LIST = ['small', 'medium', 'large'];
const PLAYERS = { small: 4, medium: 8, large: 16 }; // how many each size has room for
const ARTS = ['realistic', 'comic', 'cel', 'toon'];
// The size of this map. Floors of one building pass o.b, so they all come out the same.
const area = (o, d = o) => { const [a, b, c, e] = (byName(SIZES, o) || SIZES[o.kind])[o.size]; return [d.int(a, b), c && d.int(c, e)]; };

// What a shop sells: against the walls, in the aisles, and one-off extras.
// Anything a named place does its own way. Unknown names are fine: they only label the level.
const byName = (table, o) => o.kind === 'shop' && !KINDS.includes(o.name) && Object.hasOwn(table, o.name) ? table[o.name] : undefined;
const SMITH = { wall: ['rack', 'rack', 'shelf'], aisle: ['display', 'crate'], extra: ['forge', 'anvil', 'workbench', 'barrel', 'armour'] };
const FOOD = { wall: ['shelf'], aisle: ['produce', 'shelf', 'produce'], extra: ['barrel', 'sacks', 'crate', 'fridge'] };
const GOODS = { wall: ['shelf'], aisle: ['shelf', 'display', 'shelf'], extra: ['barrel', 'crate', 'plant', 'cabinet'] };
const CLOTHES = { wall: ['clotheswall', 'clotheswall', 'clotheswall', 'mannequin'], aisle: ['clothesrack', 'roundrack', 'clothesrack', 'foldtable'], extra: ['fittingroom', 'fittingroom', 'mannequin', 'mannequin', 'bench', 'plant'] };
const STOCK = {
  'Maple Books': { wall: ['bookcase'], aisle: ['bookcase', 'display'], extra: ['shelf', 'shelf', 'bookcart', 'armchair'] },
  Florist: { wall: ['shelf', 'shelf', 'plant'], aisle: ['plant', 'display'], extra: ['plant', 'plant', 'plant', 'shelf'] },
  Pharmacy: { wall: ['shelf'], aisle: ['shelf', 'display', 'shelf'], extra: ['fridge', 'cabinet', 'bench', 'plant'] },
  'Pawn Shop': { wall: ['rack', 'shelf', 'shelf'], aisle: ['display', 'shelf', 'display'], extra: ['tv', 'piano', 'jukebox', 'armour', 'mannequin', 'chest', 'cabinet'] },
  'Record Store': { wall: ['shelf', 'records'], aisle: ['records', 'records', 'display'], extra: ['jukebox', 'sofa', 'plant', 'records'] },
  'Clothing Store': CLOTHES, Tailor: CLOTHES, Outfitter: CLOTHES,
  Smithy: SMITH, Forge: SMITH, Blacksmith: SMITH, Foundry: { ...SMITH, extra: ['forge', 'anvil', 'machine', 'workbench', 'crate'] },
  Armory: { wall: ['rack'], aisle: ['armour', 'display'], extra: ['armour', 'anvil', 'chest', 'workbench'] },
  Market: FOOD, Grocery: FOOD,
  'General Store': { ...GOODS, extra: ['barrel', 'sacks', 'crate', 'barrel'] },
  Fabricator: { wall: ['machine', 'rack'], aisle: ['display', 'machine'], extra: ['hologram', 'workbench', 'crate'] },
  Depot: { wall: ['cratestack', 'shelf'], aisle: ['cratestack', 'crate', 'display'], extra: ['crate', 'hologram', 'machine'] },
  'Weapons Shop': { wall: ['rack', 'rack', 'shelf'], aisle: ['display', 'shelf'], extra: ['mannequin', 'mannequin', 'cabinet', 'workbench', 'target'] },
  'Hardware Store': { wall: ['shelf', 'rack'], aisle: ['shelf', 'shelf', 'shelf', 'display'], extra: ['workbench', 'ladder', 'lumber', 'lumber', 'sacks', 'barrel', 'ladder'] },
  Garage: { wall: ['rack', 'shelf'], aisle: ['tyres', 'display'], extra: ['workbench', 'tyres', 'machine', 'barrel'] },
  'Gas Station': { wall: ['shelf', 'fridge'], aisle: ['shelf', 'display'], extra: ['tyres', 'fridge', 'workbench'] },
  Barber: { wall: ['barberchair'], aisle: ['display'], extra: ['armchair', 'plant', 'cabinet', 'shelf', 'shelf'] },
  Arcade: { wall: ['arcade'], aisle: ['arcade'], extra: ['arcade', 'jukebox', 'display', 'stool'] },
  Mall: { wall: ['shelf', 'mannequin'], aisle: ['display', 'mannequin', 'shelf'], extra: ['plant', 'bench', 'mannequin'] },
};

const reading = o => o.era === 'japan' ? ['lowtable', 'cushion'] : ['readingtable', 'chair']; // where you sit with a book

function dice(...seeds) { // mulberry32 over mixed seeds
  let s = 0x9e3779b9;
  for (const v of seeds) for (const ch of String(v) + '|') s = Math.imul(s ^ ch.charCodeAt(0), 0x5bd1e995) ^ (s >>> 13);
  s >>>= 0;
  const rand = () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let v = Math.imul(s ^ (s >>> 15), s | 1);
    v ^= v + Math.imul(v ^ (v >>> 7), v | 61);
    return ((v ^ (v >>> 14)) >>> 0) / 4294967296;
  };
  const int = (a, b) => a + Math.floor(rand() * (b - a + 1));
  return { rand, int, chance: p => rand() < p, pick: list => list[Math.floor(rand() * list.length)],
    shuffle: list => { list = [...list]; for (let i = list.length - 1; i > 0; i--) { const j = int(0, i); [list[i], list[j]] = [list[j], list[i]]; } return list; } };
}

// A map being drawn. Everything starts as solid wall; layouts carve rooms, then furnish them.
function plan(W, H) {
  const tiles = Array.from({ length: H }, () => new Array(W).fill(t.WALL));
  const p = { W, H, tiles, rooms: [], props: [], exits: [], spots: [], start: null };
  const keep = new Set(), used = new Set(); // squares that stay clear; squares with a rug or wall piece
  let open = null;
  p.at = (x, y) => tiles[y]?.[x] ?? t.WALL;
  p.set = (x, y, v) => { if (x > 0 && y > 0 && x < W - 1 && y < H - 1) { tiles[y][x] = v; open = null; } }; // the count of open squares is stale now
  p.keep = (x, y) => keep.add(y * W + x);
  p.kept = (x, y) => keep.has(y * W + x);
  p.room = (type, x, y, w, h) => {
    for (let r = y; r < y + h; r++) for (let c = x; c < x + w; c++) p.set(c, r, t.FLOOR);
    const room = { type, x, y, w, h };
    p.rooms.push(room);
    return room;
  };
  p.wall = (x0, y0, x1, y1) => { for (let r = y0; r <= y1; r++) for (let c = x0; c <= x1; c++) p.set(c, r, t.WALL); };
  p.door = (x, y) => {
    tiles[y][x] = t.DOOR;
    open = null;
    for (const [i, j] of DIRS) p.keep(x + i, y + j);
  };
  // x,y reserve the same space for player placement as on older maps. Attach the
  // marker to the actual bed or chest once all player starts have been chosen.
  p.anchors = new Map();
  p.spot = (type, x, y, prop) => {
    const spot = { type, x, y };
    p.spots.push(spot);
    if (prop) p.anchors.set(spot, prop);
  };

  // Everything you can walk to from the start. Stairs and ways out end the walk: you can't be made to cross them.
  p.reach = () => {
    const seen = new Uint8Array(W * H), line = [p.start.y * W + p.start.x], ends = new Set(p.exits.map(e => e.y * W + e.x));
    seen[line[0]] = 1;
    for (let k = 0; k < line.length; k++) {
      const n = line[k], x = n % W, y = (n - x) / W;
      if (ends.has(n)) continue;
      for (const [i, j] of DIRS) {
        const m = n + j * W + i;
        if (!seen[m] && walkable.has(p.at(x + i, y + j))) { seen[m] = 1; line.push(m); }
      }
    }
    return { size: line.length, has: n => seen[n] === 1, line, drop(list) { for (const [c, r] of list) seen[r * W + c] = 0; this.size -= list.length; } };
  };
  // How many squares you can see along a direction.
  p.view = (x, y, turn) => {
    let n = 0;
    const [i, j] = DIRS[turn];
    while (n < 12 && ![t.WALL, t.TREE, t.DOOR].includes(p.at(x + i * (n + 1), y + j * (n + 1)))) n++;
    return n;
  };
  // Where you stand after arriving by an exit, facing in, with the first squares ahead kept clear.
  p.stand = (x, y, turn) => {
    if (p.view(x, y, turn) < 4) turn = [0, 1, 2, 3].reduce((a, b) => p.view(x, y, b) > p.view(x, y, a) ? b : a, turn);
    for (let n = 0; n <= 4; n++) p.keep(x + DIRS[turn][0] * n, y + DIRS[turn][1] * n);
    return { x, y, turn };
  };
  p.wayOut = (x, y, turn) => {
    tiles[y][x] = t.DOOR;
    const stand = p.stand(x + DIRS[turn][0], y + DIRS[turn][1], turn);
    p.exits.push({ x, y, to: 'out', stand });
    p.start = { ...stand };
    open = null;
  };
  // Stairs are two squares: you step on the front one; the flight fills the back one.
  p.stairs = (x, y, turn, to, up) => {
    const [i, j] = DIRS[turn], front = [x + i, y + j], step = [x + i * 2, y + j * 2];
    if ([[x, y], front, step].some(([a, b]) => p.at(a, b) !== t.FLOOR) || p.kept(x, y) || p.kept(...front)) return false;
    tiles[y][x] = up ? t.TREE : t.COVER;
    p.keep(...front);
    const stand = p.stand(...step, turn);
    p.exits.push({ x: front[0], y: front[1], to, up, stand });
    p.props.push({ piece: up ? 'stairsup' : 'stairsdown', x: Math.min(x, front[0]), y: Math.min(y, front[1]), w: i ? 2 : 1, h: j ? 2 : 1, turn });
    p.start ||= { ...stand };
    open = null;
    return true;
  };

  // Close off a block of open squares, unless that would cut anything off. True if it was done.
  p.block = (x, y, w, h, tile) => {
    const cells = [];
    for (let r = y; r < y + h; r++) for (let c = x; c < x + w; c++) cells.push([c, r]);
    open ??= p.reach();
    if (cells.some(([c, r]) => !open.has(r * W + c))) return false;
    // If the squares round the block still join up, nothing can be cut off, and there is no need to walk the whole map.
    const ring = [];
    for (let c = x - 1; c < x + w; c++) ring.push([c, y - 1]);
    for (let r = y - 1; r < y + h; r++) ring.push([x + w, r]);
    for (let c = x + w; c >= x; c--) ring.push([c, y + h]);
    for (let r = y + h; r >= y; r--) ring.push([x - 1, r]);
    const free = ring.map(([c, r]) => walkable.has(p.at(c, r))), gaps = free.filter((v, n) => v && !free[(n + 1) % free.length]).length;
    const simple = (gaps === 1 || free.every(Boolean)) && !p.exits.some(e => ring.some(([c, r]) => e.x === c && e.y === r))
      && ring.some(([c, r], n) => free[n] && (c >= x && c < x + w || r >= y && r < y + h));
    for (const [c, r] of cells) tiles[r][c] = tile;
    if (simple) { open.drop(cells); return true; }
    const seen = p.reach();
    if (seen.size !== open.size - cells.length || !cells.some(([c, r]) => DIRS.some(([i, j]) => seen.has((r + j) * W + c + i)))) {
      for (const [c, r] of cells) tiles[r][c] = t.FLOOR;
      return false;
    }
    open = seen;
    return true;
  };
  // Place a piece with its top-left corner at x, y. Returns null, changing nothing, if it doesn't fit or would cut anything off.
  p.put = (piece, x, y, turn = 0) => {
    const [w0, d0, kind] = PIECES[piece], [w, h] = turn % 2 ? [d0, w0] : [w0, d0], cells = [];
    for (let r = y; r < y + h; r++) for (let c = x; c < x + w; c++) cells.push([c, r]);
    if (cells.some(([c, r]) => p.at(c, r) !== t.FLOOR)) return null;
    const prop = { piece, x, y, w, h, turn };
    if (kind === 'wall') {
      const [i, j] = DIRS[turn], key = `${x},${y},${turn}`;
      if (p.at(x - i, y - j) !== t.WALL || used.has(key)) return null;
      used.add(key);
    } else if (kind === 'flat') {
      if (cells.some(([c, r]) => used.has(`${c},${r}`))) return null;
      cells.forEach(([c, r]) => used.add(`${c},${r}`));
    } else if (kind !== 'ceiling') {
      if (cells.some(([c, r]) => p.kept(c, r))) return null;
      if (!p.block(x, y, w, h, TILE[kind])) return null;
    }
    p.props.push(prop);
    return prop;
  };
  // Put a piece at a random place along a room's walls, facing in. sides: any of N E S W.
  p.against = (o, room, piece, sides = 'NESW') => {
    const [w0, d0] = PIECES[piece];
    for (let n = 0; n < 24; n++) {
      const side = o.pick([...sides]), turn = { N: 0, W: 1, S: 2, E: 3 }[side], [w, h] = turn % 2 ? [d0, w0] : [w0, d0];
      if (room.w < w || room.h < h) continue;
      const x = side === 'W' ? room.x : side === 'E' ? room.x + room.w - w : o.int(room.x, room.x + room.w - w);
      const y = side === 'N' ? room.y : side === 'S' ? room.y + room.h - h : o.int(room.y, room.y + room.h - h);
      const made = p.put(piece, x, y, turn);
      if (made) return made;
    }
    return null;
  };
  p.anywhere = (o, room, piece, tries = 24) => {
    for (let n = 0; n < tries; n++) {
      const made = p.put(piece, o.int(room.x, room.x + room.w - 1), o.int(room.y, room.y + room.h - 1), o.int(0, 3));
      if (made) return made;
    }
    return null;
  };
  // A table with seats round it. Seats that don't fit are left out.
  p.dine = (o, table, seat, x, y, sides = 4) => {
    const made = p.put(table, x, y);
    if (!made) return 0;
    let seats = 0;
    const spots = [];
    for (let c = 0; c < made.w; c++) spots.push([x + c, y - 1, 0], [x + c, y + 1, 2]);
    spots.push([x - 1, y, 1], [x + made.w, y, 3]);
    if (seat === 'bench') for (const [dy, turn] of [[-1, 0], [1, 2]]) seats += p.put('bench', x, y + dy, turn) ? 2 : 0;
    else for (const [c, r, turn] of sides < 4 ? spots.slice(-2) : spots) if (p.put(seat, c, r, turn)) { seats++; if (!p.spots.some(s => s.x === c && s.y === r)) p.spot('customer', c, r); }
    return seats;
  };
  return p;
}

// Lamps: a grid on the ceiling in buildings, or lights along the walls underground.
// Whether light gets from one square to another: only walls stop it.
function litFrom(tiles, a, b, x, y) {
  const n = Math.max(Math.abs(x - a), Math.abs(y - b)) * 2;
  for (let i = 1; i < n; i++) if (tiles[Math.round(b + (y - b) * i / n)][Math.round(a + (x - a) * i / n)] === t.WALL) return false;
  return true;
}
function light(p, o, underground) {
  if (!underground)
    for (const r of p.rooms) {
      const high = r.type === 'factory floor', piece = high ? 'highbay' : 'lamp', apart = high ? 7 : 5; // lamps high up light more floor
      const nx = Math.max(1, Math.round(r.w / apart)), ny = Math.max(1, Math.round(r.h / apart));
      for (let i = 0; i < nx; i++) for (let j = 0; j < ny; j++) {
        const x = Math.floor(r.x + (i + 0.5) * r.w / nx), y = Math.floor(r.y + (j + 0.5) * r.h / ny);
        if (p.at(x, y) !== t.WALL && !p.props.some(q => q.piece === piece && q.x === x && q.y === y)) p.props.push({ piece, x, y, w: 1, h: 1, turn: 0 });
      }
    }
  else {
    // A lamp is within seven squares only in its own bucket or a neighbouring one.
    // Keep the two full shuffles so the order and number of dice rolls stay the same.
    const cols = Math.ceil(p.W / 7) + 2, buckets = Array.from({ length: cols * (Math.ceil(p.H / 7) + 2) }, () => []);
    const bucket = (x, y) => (1 + Math.floor(y / 7)) * cols + 1 + Math.floor(x / 7);
    const add = (x, y) => buckets[bucket(x, y)].push([x, y]);
    const lit = (x, y, radius) => {
      const at = bucket(x, y);
      for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) {
        for (const [a, b] of buckets[at + j * cols + i])
          if ((a - x) ** 2 + (b - y) ** 2 < radius * radius && litFrom(p.tiles, a, b, x, y)) return true;
      }
      return false;
    };
    for (const q of p.props) if (q.piece === 'campfire') add(q.x, q.y);
    const cells = [];
    p.tiles.forEach((row, y) => row.forEach((v, x) => { if (v === t.FLOOR) cells.push([x, y]); }));
    for (const [x, y] of o.shuffle(cells)) {
      if (!DIRS.some(([i, j]) => p.at(x + i, y + j) === t.WALL) || lit(x, y, 5.5)) continue;
      for (let turn = 0; turn < 4; turn++) if (p.put('sconce', x, y, turn)) { add(x, y); break; }
    }
    for (const [x, y] of o.shuffle(cells)) if (!lit(x, y, 7) && p.put('campfire', x, y)) add(x, y); // too far from any wall
  }
}

// Modern military interiors. Reserve both sides of each doorway before putting equipment down.
function military(o) {
  const [width, H] = area(o), W = width | 1, mid = W >> 1, p = plan(W, H), scale = SIZE_LIST.indexOf(o.size);
  const door = (x, y, dx, dy) => {
    p.door(x, y);
    for (const side of [-2, 2]) p.keep(x + side * dx, y + side * dy);
  };
  const stock = (r, ...list) => {
    for (const piece of list) p.against(o, r, piece) || p.anywhere(o, r, piece);
  };
  const stripe = (x, from, to) => {
    for (let y = from; y <= to; y++) { p.keep(x, y); p.put('aisleline', x, y); }
  };
  const station = (x, y) => {
    if (p.put('console', x, y) && p.put('chair', x, y + 1, 2)) p.spot('worker', x, y + 1);
  };
  if (o.name === 'Military Hospital' || o.name === 'Military Supply Room') {
    const ward = o.name === 'Military Hospital', split = o.int(6 + scale, 7 + scale * 2);
    const hall = p.room(ward ? 'ward' : 'supply room', 1, split + 1, W - 2, H - split - 2);
    const wings = o.shuffle(ward ? ['surgery', 'pharmacy', 'triage'] : ['receiving', 'quartermaster']);
    for (let i = 0; i < wings.length; i++) {
      const x = 1 + Math.floor(i * (W - 1) / wings.length), end = Math.floor((i + 1) * (W - 1) / wings.length);
      const r = p.room(wings[i], x, 1, end - x, split - 1);
      door(x + (r.w >> 1), split, 0, 1);
    }
    p.wayOut(mid, H - 1, 2);
    for (let y = split + 1; y <= H - 2; y++) p.keep(mid, y);
    for (const side of [-1, 1]) stripe(mid + side, split + 1, H - 2);
    for (const r of p.rooms.slice(1)) {
      const x = r.x + (r.w >> 1);
      if (r.type === 'surgery') {
        p.put('hospitalbed', x, 2);
        p.put('medcart', x + 1, 2);
        stock(r, 'sink', 'cabinet', 'machine');
      } else if (r.type === 'triage') {
        p.put('hospitalbed', r.x, 1);
        stock(r, 'medcart', 'desk', 'chair', 'sink');
      } else if (r.type === 'pharmacy') {
        stock(r, 'medcart', 'cabinet', 'cabinet', 'fridge', 'sink', 'workbench');
      } else if (r.type === 'receiving') {
        stock(r, 'workbench', 'cratestack', 'kitrack', 'fieldcase', 'fieldcase', 'crate');
        for (let n = 0; n < r.w / 2; n++) p.anywhere(o, r, o.pick(['fieldcase', 'cratestack', 'crate']));
        p.spot('loot', x, 2);
      } else {
        stock(r, 'desk', 'chair', 'cabinet', 'kitrack', 'workbench', 'board');
        p.spot('guard', x, split - 1);
      }
      if (scale) stock(r, 'cabinet', ward ? 'medcart' : 'fieldcase', 'desk');
    }
    if (ward) {
      // Pairs of beds face the marked stretcher aisle. Each has space to stand alongside it.
      for (const side of [-1, 1]) {
        for (let y = split + 4; y <= H - 3; y += 3) {
          for (let d = 3; d < mid - 1; d += 5) {
            const x = mid + side * d - (side < 0 ? 1 : 0);
            if (p.put('hospitalbed', x, y, side < 0 ? 1 : 3)) {
              p.spot('patient', x, y);
              p.keep(x, y + 1);
              if (y === split + 4 || o.chance(0.65)) p.put('medcart', x + (side > 0 ? 1 : 0), y - 1, side < 0 ? 1 : 3);
            }
          }
        }
        p.put('reception', mid + (side < 0 ? -4 : 3), split + 2);
        p.keep(mid + side * 3, split + 1);
        p.spot('worker', mid + side * 3, split + 1);
      }
      stock(hall, 'medcart', 'sink', 'cabinet', 'bench');
    } else {
      for (const side of [-1, 1]) {
        for (let d = 3; d <= mid - 2; d += 3) {
          const x = mid + side * d;
          for (let y = split + 4; y <= H - 5; y += 3) p.put('kitrack', x, y, side < 0 ? 1 : 3);
          p.put('fieldcase', x, H - 3);
        }
        for (let x = 2; x < mid - 2; x += 2) p.put('kitrack', mid + (side < 0 ? -x - 1 : x), split + 1);
        p.put('workbench', mid + (side < 0 ? -5 : 4), H - 2, 2);
      }
      stock(hall, 'fieldcase', 'cratestack', 'fieldcase', 'crate');
      p.spot('loot', mid + 2, H - 3);
    }
  } else if (o.name === 'Missile Launch Facility') {
    const half = 4 + scale, bay = p.room('silo bay', mid - half, 1, 2 * half + 1, H - 2);
    const rooms = o.shuffle(['launch control', 'power plant']);
    for (const side of [-1, 1]) {
      const wall = mid + side * (half + 1), r = p.room(rooms.pop(), side < 0 ? 1 : wall + 1, 1, mid - half - 2, H - 2);
      for (const y of [o.int(3, 5), H - o.int(4, 6)]) door(wall, y, 1, 0);
      p.put('pipe', r.x, 1);
    }
    p.wayOut(mid, H - 1, 2);
    for (const side of [-1, 1]) stripe(mid + side * 3, 1, H - 2);
    const count = scale + 1;
    for (let i = 0; i < count; i++) {
      const y = count === 1 ? (H >> 1) - 3 : 2 + Math.floor(i * (H - 13) / (count - 1));
      if (!p.put('silo', mid - 2, y)) return null;
    }
    for (const r of p.rooms.slice(1)) {
      const x = r.x + (r.w >> 1);
      if (r.type === 'launch control') {
        p.put('opsdisplay', x - 2, 1);
        for (let y = 3; y < H - 3; y += 4) station(x - 1, y);
        stock(r, 'serverrack', 'serverrack', 'machine', 'cabinet');
      } else {
        for (let y = 2; y < H - 2; y += 3) for (let a = r.x + 1; a < r.x + r.w - 1; a += 4) p.put('generator', a, y);
        stock(r, 'workbench', 'machine', 'hazdrum', 'fieldcase', 'pipe', 'pipe');
      }
    }
    stock(bay, 'machine', 'pipe', 'pipe', 'sconce', 'sconce');
    p.spot('guard', mid - 2, H - 3);
  } else {
    // The briefing room and communications suite can be on either side of operations.
    const wing = o.int(6 + scale * 2, 7 + scale * 2), west = o.chance(0.5), wall = west ? wing + 1 : W - wing - 2;
    const split = (H >> 1) + o.int(-1, 1), x = west ? 1 : wall + 1;
    const ops = p.room('operations', west ? wall + 1 : 1, 1, W - wing - 3, H - 2);
    const radio = p.room('communications', x, 1, wing, split - 1), brief = p.room('briefing room', x, split + 1, wing, H - split - 2);
    const cx = ops.x + (ops.w >> 1);
    door(wall, split >> 1, 1, 0);
    door(wall, split + 2, 1, 0);
    p.wayOut(cx, H - 1, 2);
    p.put('opsdisplay', cx - 2, 1);
    p.put('maptable', cx - 1, 4 + scale);
    p.keep(cx, 3 + scale);
    p.spot('boss', cx, 3 + scale);
    for (const side of [-1, 1]) {
      for (let y = 4; y < H - 3; y += 4) for (let d = 3; d <= (ops.w >> 1) - 2; d += 4)
        station(cx + side * d - (side < 0 ? 1 : 0), y);
      p.put('serverrack', cx + side * 4, 1);
    }
    for (let a = x; a < x + wing; a++) p.put('serverrack', a, 1);
    station(x + (wing >> 1) - 1, 3);
    stock(radio, 'console', 'cabinet', 'machine');
    const bx = x + (wing >> 1) - 2, by = split + (brief.h >> 1);
    p.put('meeting', bx, by);
    for (let a = bx; a < bx + 4; a++) { p.put('chair', a, by - 1); p.put('chair', a, by + 2, 2); }
    stock(brief, 'board', 'cabinet', 'desk');
    stock(ops, 'serverrack', 'cabinet', 'desk', 'board');
    p.spot('guard', cx + 1, H - 2);
  }
  return p;
}

// A factory: one tall hall with a row of low rooms along the back. Their roof is a mezzanine, and catwalks run from it out over the floor.
// `p.deck` is that second layer. Its tiles are a map of their own: FLOOR on the mezzanine, BRIDGE on the catwalks, FENCE for the open air past the rail.
const RISE = 4, CLIMB = PIECES.catstairs[1]; // how high the deck is, and how many squares the stairs take to get there
const WORK = { Assembly: ['line', 'line', 'store', 'tools'], Workshop: ['tools', 'tools', 'line', 'store'], other: ['cast', 'cast', 'power', 'store', 'tools'] };
function factory(o) {
  const [W, H] = area(o), p = plan(W, H), scale = SIZE_LIST.indexOf(o.size), wall = scale ? 5 : 4, old = o.era === 'victorian';
  const hall = p.room('factory floor', 1, wall + 1, W - 2, H - wall - 2), types = o.shuffle(['works office', 'store room', 'break room', 'tool room'].slice(0, 2 + scale));
  types.forEach((type, i) => {
    const x = 1 + Math.floor(i * (W - 1) / types.length), end = Math.floor((i + 1) * (W - 1) / types.length), r = p.room(type, x, 1, end - x, wall - 1);
    p.door(o.int(r.x + 1, r.x + r.w - 2), wall);
  });
  // A wide aisle from the way in to the back, one along the rooms, and one across bigger halls. They stay clear.
  const aisle = o.int(Math.floor(W * 0.4), Math.floor(W * 0.6)), across = scale ? wall + 2 + Math.round((H - wall) * 0.45) : 0;
  p.wayOut(aisle, H - 1, 2);
  for (let y = wall + 1; y <= H - 2; y++) for (let x = aisle - 1; x <= aisle + 1; x++) { p.keep(x, y); if (x !== aisle && y > wall + 2) p.put('aisleline', x, y); }
  for (let x = 1; x <= W - 2; x++) { p.keep(x, wall + 1); if (across) p.keep(x, across); }
  const dock = aisle + (aisle < W / 2 ? 1 : -1) * o.int(5, Math.floor(W * 0.28)); // the loading door, with room in front
  for (let y = H - 4; y < H - 1; y++) for (let x = dock - 1; x < dock + 2; x++) p.keep(x, y);

  // The deck.
  const inside = (x, y) => x > 0 && y > 0 && x < W - 1 && y < H - 1, tiles = p.tiles.map((row, y) => row.map((_, x) => !inside(x, y) ? t.WALL : y <= wall ? t.FLOOR : t.FENCE)), over = (x, y) => walkable.has(tiles[y]?.[x]);
  const run = (x0, y0, x1, y1) => { for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) if (tiles[y][x] === t.FENCE) tiles[y][x] = t.BRIDGE; };
  const south = H - 2, east = W - 2, bridge = o.int(Math.round(H * 0.5), Math.round(H * 0.66)), spine = aisle < W / 2 ? o.int(aisle + 4, W - 9) : o.int(7, aisle - 5), shape = o.pick(scale ? ['ring', 'bridge', 'spine'] : ['bridge', 'corner']);
  if (shape === 'ring') { run(1, wall + 1, 2, south); run(east - 1, wall + 1, east, south); run(1, south - 1, east, south); if (scale > 1) run(1, bridge, east, bridge + 1); }
  if (shape === 'bridge') { run(1, wall + 1, 2, scale ? south - 4 : bridge + 1); run(east - 1, wall + 1, east, scale ? south - 4 : bridge + 1); run(1, bridge, east, bridge + 1); }
  if (shape === 'spine') { run(spine, wall + 1, spine + 1, south - 6); run(1, bridge, east, bridge + 1); if (scale > 1) run(1, bridge, 2, south); }
  if (shape === 'corner') { const x = o.chance(0.5) ? 1 : east - 1; run(x, wall + 1, x + 1, bridge + 1); run(1, bridge, east, bridge + 1); }

  // Two or more stairs, as far apart as they go, each straight out from an edge of a catwalk. Placed before the machines, and like furniture they may not cut anything off.
  const stairs = [], ways = [];
  for (let y = wall + 1; y < H - 1; y++) for (let x = 1; x < W - 1; x++) for (let turn = 0; turn < 4; turn++) {
    const [i, j] = DIRS[turn], lanes = [[x, y], [x + Math.abs(j), y + Math.abs(i)]];
    if (lanes.every(([a, b]) => over(a, b) && [1, 2, 3, 4, 5, 6, 7].every(n => { const c = a + i * n, d = b + j * n; return p.at(c, d) === t.FLOOR && (n > CLIMB || (tiles[d][c] === t.FENCE && !p.kept(c, d))); })))
      ways.push({ x: Math.min(...lanes.map(l => l[0] + (i < 0 ? -CLIMB : i))), y: Math.min(...lanes.map(l => l[1] + (j < 0 ? -CLIMB : j))), w: i ? CLIMB : 2, h: i ? 2 : CLIMB, turn, foot: { x: x + i * (CLIMB + 1), y: y + j * (CLIMB + 1) }, head: { x, y } });
  }
  const far = s => Math.min(...stairs.map(q => Math.hypot(q.foot.x - s.foot.x, q.foot.y - s.foot.y))), mixed = o.shuffle(ways);
  while (stairs.length < 2 + (scale > 1)) {
    if (stairs.length) mixed.sort((a, b) => far(b) - far(a));
    const s = mixed.find(s => p.block(s.x, s.y, s.w, s.h, t.COVER)); if (!s || far(s) < 5) break;
    const [i, j] = DIRS[s.turn]; for (const n of [0, 1]) for (const k of [0, 1]) p.keep(s.foot.x + i * n + Math.abs(j) * k, s.foot.y + j * n + Math.abs(i) * k);
    p.props.push({ piece: 'catstairs', x: s.x, y: s.y, w: s.w, h: s.h, turn: s.turn }); stairs.push(s);
  }
  if (stairs.length < 2) return null;
  const seen = new Set(), line = stairs.map(s => [s.head.x, s.head.y]);
  for (const [x, y] of line) if (over(x, y) && !seen.has(y * W + x)) { seen.add(y * W + x); for (const [i, j] of DIRS) line.push([x + i, y + j]); }
  if (tiles.some((row, y) => row.some((_, x) => over(x, y) && !seen.has(y * W + x)))) return null;
  for (let y = wall + 2; y < H - 1; y++) for (let x = 1; x < W - 1; x++) // posts under the open edges
    if (tiles[y][x] === t.BRIDGE && (x + y) % 5 === 0 && DIRS.some(([i, j]) => tiles[y + j][x + i] === t.FENCE)) p.put('post', x, y);

  // The control desk looks out over the hall. Stock and guards are up here too.
  const deck = p.deck = { height: RISE, tiles, stairs, props: [], spots: [] };
  const up = (piece, x, y, turn = 0) => { const [w, h, kind] = PIECES[piece]; for (let a = x; a < x + w; a++) tiles[y][a] = TILE[kind]; deck.props.push({ piece, x, y, w, h, turn }); };
  const desk = o.int(4, W - 7); up('console', desk, wall - 1); deck.spots.push({ type: 'guard', x: desk, y: wall - 2 });
  for (let x = 1 + o.int(0, 2); x < W - 2; x += o.int(1, 4)) up(o.pick(['cratestack', 'crate', 'crate', 'barrel', 'cabinet']), x, 1);
  const spare = o.shuffle([...seen].filter(n => tiles[Math.floor(n / W)][n % W] === t.BRIDGE)), top = tiles[1].findIndex(v => v === t.FLOOR);
  for (const n of spare) { if (deck.spots.length > 1 + scale) break; const x = n % W, y = Math.floor(n / W); if (deck.spots.every(s => Math.hypot(s.x - x, s.y - y) > 8)) deck.spots.push({ type: 'guard', x, y }); }
  deck.spots.push({ type: 'loot', x: Math.max(1, top), y: top < 0 ? 2 : 1 });

  // The work, in blocks between the aisles.
  const worker = (x, y) => { if (p.at(x, y) === t.FLOOR && !p.kept(x, y)) { p.keep(x, y); p.spot('worker', x, y); } };
  const does = {
    line(z) { // a belt with machines along the back and people along the front
      for (let y = z.y + 2; y < z.y + z.h - 1; y += 5) for (let x = z.x + 1; x + 1 < z.x + z.w - 1; x += 2) {
        if ((x - z.x) % 12 > 9 || !p.put('conveyor', x, y)) continue;
        if ((x - z.x) % 4 === 1) p.put(o.pick(['press', 'press', old ? 'boiler' : 'roboarm', 'machine']), x, y - 2) || p.put(['nineties', 'modern', 'future'].includes(o.era) ? 'roboarm' : 'machine', x, y - 1);
        else worker(x, y + 1);
      }
    },
    cast(z) { for (let y = z.y + 1; y < z.y + z.h - 1; y += 5) for (let x = z.x + 1; x < z.x + z.w - 1; x += 5) { p.put('vat', x, y); worker(x + o.int(0, 1), y + 2); for (const [a, b] of [[2, 0], [3, 0], [3, 1], [2, 3]]) if (o.chance(0.45)) p.put(o.pick(['pallet', 'pallet', 'anvil', 'barrel']), x + a, y + b); } },
    power(z) { for (let y = z.y + 1; y < z.y + z.h - 1; y += 4) for (let x = z.x + 1; x < z.x + z.w - 2; x += 5) { p.put(old || o.chance(0.5) ? 'boiler' : 'generator', x, y); if (o.chance(0.6)) p.put(o.pick(['valve', old ? 'barrel' : 'hazdrum', 'pallet']), x + 3, y + o.int(0, 1)); worker(x + 1, y + 2); } },
    tools(z) { for (let y = z.y + 1; y < z.y + z.h - 1; y += 3) for (let x = z.x + 1; x < z.x + z.w - 1; x += 3) { const made = p.put(o.pick(['lathe', 'lathe', 'workbench']), x, y); if (made && o.chance(0.5)) worker(x + o.int(0, 1), y + 1); else if (o.chance(0.3)) p.put('machine', x, y); } },
    store(z) { for (let y = z.y + 1; y < z.y + z.h - 1; y += 3) for (let x = z.x + 1; x < z.x + z.w - 1; x++) if ((x - z.x) % 6 && o.chance(0.85)) p.put(o.pick(['pallet', 'pallet', 'cratestack', 'crate']), x, y + (o.chance(0.15) ? 1 : 0)); if (!old) p.put('forklift', z.x + o.int(1, z.w - 2), z.y + o.int(1, z.h - 3), o.pick([0, 2])); },
  };
  const rows = across ? [[wall + 2, across - 1], [across + 1, H - 2]] : [[wall + 2, H - 2]], work = WORK[o.name] || WORK.other, zones = [];
  for (const [y0, y1] of rows) for (const [x0, x1] of [[1, aisle - 2], [aisle + 2, W - 2]]) {
    const n = Math.max(1, Math.round((x1 - x0) / 14)); // wide blocks are split, with a way through between
    for (let k = 0; k < n; k++) { const a = x0 + Math.round(k * (x1 - x0 + 1) / n), b = x0 + Math.round((k + 1) * (x1 - x0 + 1) / n); zones.push({ x: a, y: y0, w: b - a, h: y1 - y0 + 1 }); }
  }
  const jobs = [work[0], ...o.shuffle(work.slice(1))];
  o.shuffle(zones).forEach((z, i) => does[jobs[i % jobs.length]](z));
  for (let n = 0; n < 5 + scale * 6; n++) p.against(o, hall, o.pick(['workbench', 'cabinet', 'crate', old ? 'barrel' : 'hazdrum', 'pallet', 'valve', 'machine']));
  for (const r of p.rooms.slice(1)) {
    const list = { 'works office': ['desk', 'cabinet', 'cabinet', 'board', 'plant'], 'store room': ['cratestack', 'cratestack', 'crate', 'pallet', 'cabinet'], 'break room': ['sink', 'bench', 'cabinet', 'bench'], 'tool room': ['workbench', 'workbench', 'cabinet', 'machine', 'crate'] }[r.type];
    for (const piece of list) p.against(o, r, piece);
    if (r.type === 'works office') { const d = p.props.find(q => q.piece === 'desk'); if (d) for (const [i, j] of DIRS) if (p.put('chair', d.x + i, d.y + j, DIRS.findIndex(([a, b]) => a === -i && b === -j))) { p.spot('boss', d.x + i, d.y + j); break; } }
    if (r.type === 'break room') p.dine(o, 'table', 'chair', r.x + (r.w >> 1), r.y + 1);
    if (r.type === 'store room') p.spot('loot', r.x + (r.w >> 1), r.y + 1);
    decorate(p, o, r);
  }
  // Tall windows high on the outside walls, a loading door, pipes, and a crane that travels the length of the hall.
  for (const [i, turn, n0, n1] of [[1, 1, wall + 3, H - 3], [W - 2, 3, wall + 3, H - 3], [H - 2, 2, 3, W - 4]]) for (let n = n0; n <= n1; n += 3) p.props.push({ piece: 'highwindow', ...(turn === 2 ? { x: n, y: i } : { x: i, y: n }), w: 1, h: 1, turn });
  for (let n = 0; n < 2 + scale; n++) p.against(o, hall, 'pipe', 'WES');
  p.put('rollerdoor', dock, H - 2, 2);
  p.props.push({ piece: 'crane', x: 1, y: o.int(wall + 5, H - 6), w: W - 2, h: 1, turn: 0 });
  p.spot('guard', aisle, H - 4);
  return p;
}

const LAYOUTS = {
  military,
  factory,
  shop(o) {
    const [W, H] = area(o), p = plan(W, H), stock = byName(STOCK, o) || GOODS, big = o.size === 'large', more = big ? 3 : 1;
    const shop = p.room('shop', 1, 1, W - 2, H - 2), rear = o.size !== 'small' && o.chance(0.4);
    let cx, cy, back;
    if (o.size === 'small') { // one room, the counter across the back
      cx = o.int(2, W - 6); cy = 3;
      p.wayOut(o.int(3, W - 4), H - 1, 2);
      for (let n = 0; n < 2; n++) p.put('counter', cx + n * 2, cy);
      p.spot('keeper', cx + 1, cy - 1);
    } else if (rear) { // stock room across the back, counter in front of it
      p.wall(1, 4, W - 2, 4);
      back = { type: 'store room', x: 1, y: 1, w: W - 2, h: 3 };
      const units = big ? o.int(4, 5) : o.int(2, 3);
      cx = o.int(3, W - 4 - units * 2); cy = 7;
      p.wayOut(o.int(4, W - 5), H - 1, 2);
      p.door(o.int(cx, cx + units * 2 - 1), 4);
      for (let n = 0; n < units; n++) p.put('counter', cx + n * 2, cy);
      p.spot('keeper', cx + units, cy - 1);
    } else { // stock room in a back corner, counter below it
      const bw = big ? o.int(9, 12) : o.int(5, 6), bh = big ? o.int(5, 6) : o.int(3, 4), x0 = W - 1 - bw;
      p.wall(x0 - 1, 1, x0 - 1, bh + 1);
      p.wall(x0 - 1, bh + 1, W - 2, bh + 1);
      back = { type: 'store room', x: x0, y: 1, w: bw, h: bh };
      cx = W - 6; cy = bh + 4;
      p.wayOut(o.int(3, x0 - 3), H - 1, 2);
      p.door(o.int(x0 + 1, W - 3), bh + 1);
      for (let n = 0; n < 2; n++) p.put('counter', cx + n * 2, cy);
      p.spot('keeper', cx + 2, cy - 1);
    }
    if (back) p.rooms.push(back);
    const top = rear ? 5 : 1;
    for (let x = cx - 1; x < cx + 6; x++) { p.keep(x, cy + 1); p.keep(x, cy - 1); if (back) p.keep(x, cy - 2); } // room for the keeper and a queue
    p.keep(p.start.x, p.start.y);
    const floor = { x: 1, y: top, w: W - 2, h: H - 1 - top };
    p.put('mat', p.start.x, p.start.y);
    if (o.mainstreet && o.name === 'Hardware Store') p.put('rack', 1, top, 1);
    if (o.name === 'Barber') for (let y = top + 1; y < H - 3; y += 2) { if (p.put('barberchair', 2, y, 1)) p.put('mirror', 1, y, 1); }
    if (['Arcade', 'Mall', 'Video Rental', 'Record Store', 'Diner'].includes(o.name)) for (let n = 0; n < 3; n++) p.against(o, floor, 'neon', 'NW');
    // Aisles run away from the door, so you look down them when you walk in.
    for (let x = 4; x < W - 3; x += 3) {
      const piece = o.pick(stock.aisle), deep = PIECES[piece][0] === 2;
      for (let y = top + 2; y < H - 3; y += deep ? 2 : 1) {
        if (x > cx - 3 && y < cy + 2) continue;
        if (big && (y - top) % 9 > 6) continue; // aisles across the long rows
        if (!deep && (y - top) % 2) continue;
        p.put(piece, x, y, deep ? 1 : 0);
      }
    }
    for (const [side, from, to] of [['W', top, H - 3], ['N', 1, W - 3], ['E', cy + 2, H - 3]])
      for (let u = from; u <= to; ) {
        const piece = o.pick(stock.wall), wide = PIECES[piece][0];
        if (side === 'N') p.put(piece, u, top, 0);
        else p.put(piece, side === 'W' ? 1 : W - 2, u, side === 'W' ? 1 : 3);
        u += wide + (o.chance(0.15) ? 1 : 0);
      }
    for (let n = 0; n < 2 * more; n++) p.anywhere(o, floor, 'display', 60);
    for (let n = 0; n < more; n++) for (const piece of stock.extra) p.against(o, floor, piece);
    if (back) for (let n = 0; n < 2 * more; n++) p.against(o, back, 'shelf');
    if (back) for (let n = 0; n < 4 * more; n++) p.against(o, back, o.pick(['crate', 'barrel', 'cratestack', 'sacks']));
    decorate(p, o, shop);
    return p;
  },

  // The lobby has its own box office and concessions. Two doors lead to aisles beside the seats.
  'Bijou Theater'(o) {
    const [W, H] = area(o), p = plan(W, H), mid = W >> 1, wall = H - (o.size === 'large' ? 10 : 9);
    p.room('auditorium', 1, 1, W - 2, wall - 1);
    p.room('lobby', 1, wall + 1, W - 2, H - wall - 2);
    p.wayOut(mid, H - 1, 2);
    for (const x of [2, W - 3]) p.door(x, wall);
    p.put('moviescreen', mid - 2, 1);
    for (let y = 3; y < wall - 1; y += 2) {
      for (let x = 3; x < W - 3; x++) if (x !== mid && (x - mid) % 6 && p.put('cinemaseat', x, y, 2) && o.chance(0.2)) p.spot('customer', x, y);
      for (const [x, turn] of [[1, 1], [W - 2, 3]]) p.put('sconce', x, y, turn);
    }
    const half = Math.min(5, mid - 3);
    for (let x = mid - half; x < mid + half; x += 2) p.put('counter', x, wall + 2);
    p.spot('keeper', mid, wall + 1);
    for (const side of [-1, 1]) {
      p.put('picture', mid + side * (half - 1), wall + 1);
      p.put('velvetrope', mid + side * 2, wall + 4, 1);
      if (W > 20) for (let x = 4; x < mid - half - 2; x += 2) p.put('bench', side < 0 ? x : W - 2 - x, wall + 1);
    }
    for (const [x, turn] of [[1, 1], [W - 2, 3]]) {
      p.put('picture', x, wall + 2, turn);
      p.put('bench', x, H - 4, turn);
    }
    p.put('mat', mid, H - 2);
    return p;
  },

  // Lobby at the front, then a firing line of booths looking down the lanes at targets and a sandbag wall.
  'Gun Range'(o) {
    const [W, H] = area(o), p = plan(W, H), big = o.size === 'large', deep = { small: 3, medium: 5, large: 7 }[o.size], wy = H - 2 - deep, line = wy - 3;
    p.room('firing range', 1, 1, W - 2, wy - 1);
    const side = o.size === 'small' ? 0 : big ? 8 : 5, lw = W - 2 - (side && side + 1), lobby = p.room('lobby', 1, wy + 1, lw, deep);
    p.wayOut(o.int(6, lw - 1), H - 1, 2);
    p.keep(p.start.x, p.start.y);
    p.door(o.int(5, big ? lw >> 1 : lw - 1), wy);
    if (big) { const x = o.int(W >> 1, W - 4); p.door(x === W - 2 - side ? x - 1 : x, wy); }
    const armory = side && p.room('armory', W - 1 - side, wy + 1, side, deep);
    if (side) p.door(W - 2 - side, o.int(wy + 2, H - 3));
    // A large one has two bays with a wall between them. Each has a gap in the booths, to go down and change the targets.
    const mid = W >> 1, bays = big ? [[1, mid - 1], [mid + 1, W - 2]] : [[1, W - 2]];
    if (big) p.wall(mid, 1, mid, line);
    for (const [a, b] of bays) {
      const gap = o.chance(0.5) ? a : b;
      for (let y = 1; y <= line; y++) p.keep(gap, y);
      for (let x = a; x <= b; x++) if (x !== gap) {
        p.put('sacks', x, 1);
        let target = null;
        for (let n = 0; n < 12 && !target; n++) target = p.put('target', x, o.int(2, line - 3));
        if (!target || !p.put('lane', x, line)) return null; // no booth without something to shoot at
        if (o.chance(0.4) || x === (a + b >> 1)) p.spot('shooter', x, line + 1);
      }
    }
    for (let n = 0; n < W / 9; n++) p.against(o, { x: 1, y: line + 2, w: W - 2, h: 1 }, o.pick(['bench', 'bench', 'cabinet']), 'S');
    // The desk: guns to hire on the wall behind it.
    for (let y = wy + 1; y < H - 1; y++) p.keep(2, y);
    for (let y = wy + 1; y + 1 < H - 2; y += 2) { p.put('counter', 3, y, 1); p.put('rack', 1, y, 1); }
    p.spot('keeper', 2, wy + 1);
    p.put('mat', p.start.x, p.start.y);
    const front = { ...lobby, x: 5, w: lw - 4 };
    for (const q of ['shelf', 'bench', 'plant', ...(side ? ['display', 'sofa', 'cabinet', 'rack', 'mannequin'] : []), ...(big ? ['display', 'sofa', 'shelf', 'plant', 'armchair'] : [])]) q === 'display' ? p.anywhere(o, front, q, 60) : p.against(o, front, q, 'NES');
    if (side) for (const q of ['rack', 'rack', 'workbench', 'cabinet', 'crate', 'cratestack', ...(big ? ['rack', 'rack', 'crate', 'chest', 'shelf'] : [])]) p.against(o, armory, q);
    decorate(p, o, lobby);
    return p;
  },
  restaurant(o) {
    const [W, H] = area(o), big = o.size === 'large', kh = o.size === 'small' ? 3 : big ? 5 : o.int(3, 4), p = plan(W, H), y0 = kh + 2;
    const hall = p.room('dining', 1, y0, W - 2, H - 1 - y0), kitchen = p.room('kitchen', 1, 1, W - 2, kh);
    const units = o.size === 'small' ? 2 : big ? o.int(5, 7) : o.int(3, 4), bx = o.chance(0.5) ? 2 : W - 3 - units * 2, by = y0 + 1;
    p.wayOut(o.int(5, W - 6), H - 1, 2);
    p.door(o.int(bx + 1, bx + units * 2 - 2), kh + 1);
    p.keep(p.start.x, p.start.y);
    for (let n = 0; n < units; n++) p.put('bar', bx + n * 2, by);
    p.spot('keeper', bx + units, by - 1);
    if (o.era !== 'japan') for (let x = bx; x < bx + units * 2; x++) if ((x - bx) % 2 === 0 && p.put('stool', x, by + 1, 2)) p.spot('customer', x, by + 1);
    p.put('mat', p.start.x, p.start.y);
    const booths = ['fifties', 'seventies', 'nineties', 'modern'].includes(o.era), rustic = ['medieval', 'castle', 'west'].includes(o.era);
    let tables = 0;
    if (booths) // a booth is a bench either side of a table, along the wall
      for (const [side, x] of [['W', 1], ['E', W - 3]]) for (let y = y0 + 4; y + 2 < H - 1; y += 4)
        if (p.put('booth', x, y, 0) && p.put('longtable', x, y + 1)) { p.put('booth', x, y + 2, 2); tables++; p.spot('customer', x, y); }
    if (big) for (let y = y0 + 7; y < H - 3; y += 6) for (let x = 9; x < W - 8; x += 8) p.put(o.era === 'japan' ? 'screen' : 'pillar', x, y);
    for (let y = y0 + 4; y < H - 1; y += 3)
      for (let x = booths ? 5 : 2; x < W - (booths ? 5 : 2); x += o.era === 'japan' || rustic ? 5 : 4) {
        const seats = o.era === 'japan' ? p.dine(o, 'lowtable', 'cushion', x, y) : rustic && o.chance(0.6) ? p.dine(o, 'longtable', 'bench', x, y) : p.dine(o, 'table', 'chair', x, y, 4);
        if (seats) tables++;
      }
    p.tables = tables;
    for (let n = 0; n < (big ? 2 : 1); n++) for (const [piece, side] of [['stove', 'N'], ['stove', 'N'], ['sink', 'N'], ['fridge', 'EW'], ['shelf', 'N'], ['prep', 'N'], ['barrel', 'EW'], ['sacks', 'S']]) p.against(o, kitchen, piece, side);
    p.anywhere(o, kitchen, 'prep');
    const extra = { medieval: ['hearth', 'barrel', 'barrel'], castle: ['hearth', 'armour', 'barrel'], japan: ['screen', 'plant', 'screen'], west: ['piano', 'barrel', 'stove'], victorian: ['hearth', 'piano', 'plant'],
      modern: ['plant', 'plant'], fifties: ['jukebox', 'plant'], seventies: ['jukebox', 'arcade', 'plant'], nineties: ['arcade', 'jukebox', 'plant'], future: ['hologram', 'plant', 'machine'] }[o.era];
    for (let n = 0; n < (big ? 3 : 1); n++) for (const piece of extra) p.against(o, { ...hall, y: y0 + 3, h: hall.h - 3 }, piece);
    if (o.mainstreet) {
      // Keep the kitchen door clear. Shelves face the dining room, behind the counter.
      for (let x = bx - 1; x <= bx + units * 2; x++) if (Math.abs(x - bx - units) > 1) p.put('dishes', x, y0);
    }
    if (['fifties', 'seventies', 'nineties', 'future'].includes(o.era)) for (let n = 0; n < 3; n++) p.against(o, hall, 'neon', 'NEW');
    decorate(p, o, hall);
    return p;
  },

  home(o) {
    const [W, H] = area(o, o.b), p = plan(W, H), up = o.level > 0, big = o.size === 'large', low = o.era === 'japan';
    if (o.size === 'small') { // one room to live, cook and sleep in
      const room = p.room('living room', 1, 1, W - 2, H - 2);
      p.wayOut(o.int(3, W - 4), H - 1, 2);
      const bed = p.against(o, room, 'bed', 'N');
      if (bed) p.spot('bed', bed.x, bed.y);
      for (const q of ['stove', 'sink', 'cabinet']) p.against(o, room, q, 'NEW');
      p.dine(o, low ? 'lowtable' : 'table', low ? 'cushion' : 'chair', o.int(3, W - 5), o.int(4, 5));
      for (const q of ['hearth', 'chest', 'wardrobe', 'bookcase', 'plant']) p.against(o, room, q, 'WES');
      p.anywhere(o, room, 'rug');
      p.spot('customer', 1, H - 2);
      decorate(p, o, room);
      return p;
    }
    const bw = big ? o.b.int(6, 8) : o.b.int(4, 5), x0 = W - 1 - bw, main = p.room(up ? 'landing' : 'living room', 1, 1, x0 - 2, H - 2);
    // Rooms down the right-hand side: two, or three in a large house.
    const m = big ? o.b.int(6, 7) : o.b.int(5, H - 6), cuts = big ? [0, m, m + o.b.int(5, 6), H - 1] : [0, m, H - 1];
    const types = big ? (up ? ['bedroom', 'bedroom', 'bathroom'] : ['bedroom', 'bathroom', 'study']) : ['bedroom', up || H > 12 ? 'bedroom' : 'bathroom'];
    const side = types.map((type, n) => p.room(type, x0, cuts[n] + 1, bw, cuts[n + 1] - cuts[n] - 1)), bedroom = side[0];
    if (!up) p.wayOut(o.b.int(3, x0 - 4), H - 1, 2);
    if (o.levels > 1) p.stairs(1, 4, 0, up ? 0 : 1, !up);
    for (const r of side) p.door(x0 - 1, o.int(r.y + 1, r.y + r.h - 2));
    for (const r of side) {
      if (r.type === 'study') { for (const q of ['desk', 'bookcase', 'bookcase', 'armchair', 'rug', 'cabinet']) p.against(o, r, q); continue; }
      if (r.type === 'bathroom') { for (const q of ['tub', 'toilet', 'sink']) p.against(o, r, q, 'NES'); continue; }
      const big = r === bedroom && !up ? 'bigbed' : o.pick(['bed', 'bigbed']);
      const bed = p.against(o, r, big, 'N') || p.against(o, r, 'bed', 'NS');
      if (bed) p.spot('bed', r.x, r.y + 2, bed);
      for (const q of ['wardrobe', 'chest', 'cabinet', 'rug']) p.against(o, r, q);
    }
    if (up) for (const q of ['bookcase', 'desk', 'armchair', 'chest', 'plant', ...(big ? ['sofa', 'bookcase', 'armchair', 'plant', 'piano'] : [])]) p.against(o, main, q);
    else {
      for (const q of ['stove', 'sink', 'prep', 'cabinet', 'fridge']) p.against(o, main, q, 'N');
      p.dine(o, o.era === 'japan' ? 'lowtable' : 'table', o.era === 'japan' ? 'cushion' : 'chair', o.int(3, x0 - 4), 4);
      p.against(o, { ...main, y: 6, h: H - 7 }, 'hearth', 'WE');
      p.anywhere(o, { ...main, y: H - 6, h: 3 }, 'rug');
      for (const q of ['sofa', 'armchair', 'tv', 'bookcase', 'plant', 'chest', ...(big ? ['sofa', 'armchair', 'bookcase', 'plant', 'piano', 'cabinet'] : [])]) p.against(o, { ...main, y: 6, h: H - 7 }, q);
      if (big) { p.anywhere(o, { ...main, y: 7, h: H - 10 }, 'rug'); p.dine(o, low ? 'lowtable' : 'table', low ? 'cushion' : 'chair', o.int(4, x0 - 5), 10); }
      p.spot('customer', main.x + 1, main.y + 5);
    }
    decorate(p, o, main);
    return p;
  },

  hotel(o) {
    const [W, H] = area(o, o.b), p = plan(W, H), up = o.level > 0, big = o.size === 'large', dw = big ? 17 : 9, bx = W - dw - 2, ax = big ? bx - 13 : bx; // dw: how wide the dining room is. bx: the wall in front of it. ax: where the lobby ends
    if (!up) {
      const lobby = p.room('lobby', 1, 1, W - 2, H - 2), ow = o.size === 'small' ? 8 : o.int(8, 10);
      p.wall(1, 4, ow, 4);
      p.wall(ow + 1, 1, ow + 1, 4);
      const office = { type: 'back office', x: 1, y: 1, w: ow, h: 3 };
      p.rooms.push(office);
      const dine = { type: 'dining', x: W - 1 - dw, y: 6 + big, w: dw, h: H - 7 - big };
      const arch = (x, y, w, h) => { for (let r = y; r < y + h; r++) for (let c = x; c < x + w; c++) { p.set(c, r, t.FLOOR); p.keep(c, r); } };
      if (o.size !== 'small') { p.wall(bx, 6, bx, H - 2); arch(bx, o.int(9, H - 6), 1, 3); }
      if (big) { // a bar between the lobby and the dining room, and a hall along the top to the stairs
        p.wall(ax, 6, W - 2, 6); p.wall(ax, 6, ax, H - 2);
        arch(ax, o.int(9, H - 6), 1, 3); arch(ax + o.int(3, 8), 6, 2, 1); arch(bx + o.int(3, 6), 6, 2, 1); arch(bx + o.int(10, 13), 6, 2, 1);
      }
      p.wayOut(o.int(5, ax - 4), H - 1, 2);
      p.door(o.int(3, ow - 2), 4);
      climb(p, o, W);
      for (let n = 0; n < (big ? 5 : 3); n++) p.put('reception', 2 + n * 2, 7);
      p.spot('keeper', 4, 6);
      for (let x = 1; x < 9; x++) p.keep(x, 8);
      p.put('mat', p.start.x, p.start.y);
      for (let y = 8 + big; y < H - 2; y += 3) for (let x = W - dw; x < W - 2; x += 4) p.dine(o, o.era === 'japan' ? 'lowtable' : 'table', o.era === 'japan' ? 'cushion' : 'chair', x, y);
      const lounge = { x: 1, y: 9, w: ax - 1, h: H - 10 };
      p.against(o, lounge, 'hearth', 'W');
      p.put('rug', 3, H - 5); p.put('table', 4, H - 5);
      // Seating out in the open, and pillars to break up the floor.
      if (o.size !== 'small') for (let x = 11; x < ax - 1; x += 8) for (const y of [8, H - 4]) p.put(o.era === 'west' || o.era === 'japan' ? 'plant' : 'pillar', x, y);
      for (let x = 6; x < ax - 4; x += 9)
        if (o.era === 'japan') p.dine(o, 'lowtable', 'cushion', x, 11);
        else { p.put('rug', x, 10); p.put('table', x + 1, 11); p.put('sofa', x, 10); p.put('armchair', x + 3, 11, 3); p.put('armchair', x - 1, 11, 1); }
      for (const q of ['sofa', 'sofa', 'armchair', 'plant', 'plant', 'bookcase', 'sofa', { fifties: 'jukebox', seventies: 'jukebox', castle: 'armour', victorian: 'piano', west: 'piano', japan: 'screen', future: 'hologram' }[o.era] || 'plant']) p.against(o, lounge, q, 'WS');
      p.rooms.push(dine);
      if (big) {
        const bar = { type: 'bar', x: ax + 1, y: 7, w: 12, h: H - 8 };
        p.rooms.push(bar);
        for (let n = 0; n < 4; n++) { p.put('bar', ax + 3 + n * 2, H - 4); p.put('stool', ax + 3 + n * 2, H - 5, 0); }
        p.spot('keeper', ax + 6, H - 3);
        for (const y of [9, 13]) for (const x of [ax + 3, ax + 9]) if (y < H - 6) p.dine(o, o.era === 'japan' ? 'lowtable' : 'table', o.era === 'japan' ? 'cushion' : 'chair', x, y);
        for (const y of [11, H - 7]) p.put(o.era === 'japan' ? 'screen' : 'pillar', ax + 6, y);
        for (const q of ['sofa', 'armchair', 'shelf', { fifties: 'jukebox', seventies: 'jukebox', nineties: 'arcade', japan: 'screen', future: 'hologram' }[o.era] || 'piano', 'plant', 'barrel']) p.against(o, bar, q);
        decorate(p, o, bar);
      }
      for (const q of ['desk', 'cabinet', 'bookcase', 'chest']) p.against(o, office, q);
      decorate(p, o, lobby);
      return p;
    }
    const hy = Math.floor(H / 2) - 1, hall = p.room('hallway', 1, hy, W - 2, 2);
    p.room('landing', W - 7, 1, 6, hy - 1);
    climb(p, o, W);
    let n = 0;
    for (const [y, h, x1, doorY] of [[1, hy - 2, W - 9, hy - 1], [hy + 3, H - 4 - hy, W - 2, hy + 2]]) {
      const count = Math.floor((x1 + 1) / 6), wide = (x1 + 1) / count;
      for (let i = 0; i < count; i++) {
        const x = 1 + Math.round(i * wide), w = Math.round((i + 1) * wide) - Math.round(i * wide) - 1, r = p.room('guest room', x, y, w, h), top = y < hy;
        p.door(o.int(x + 1, x + w - 2), doorY);
        const bed = p.against(o, r, w >= 5 ? 'bigbed' : 'bed', top ? 'N' : 'S') || p.against(o, r, 'bed');
        if (bed || !o.tidy) p.spot('bed', x, y, bed);
        for (const q of ['wardrobe', 'desk', 'rug', 'chest', 'armchair', 'plant'].slice(0, o.int(3, 6))) p.against(o, r, q);
        decorate(p, o, r);
        n++;
      }
    }
    p.guest = n;
    for (let i = 0; i < 4; i++) p.against(o, hall, 'picture', 'NS');
    return p;
  },

  office(o) {
    if (o.size !== 'small') return offices(o);
    const [W, H] = area(o, o.b), p = plan(W, H), main = p.room('open office', 1, 6, W - 2, H - 7);
    p.room('waiting area', W - 7, 1, 6, 5);
    p.wayOut(o.int(5, W - 6), H - 1, 2);
    for (const r of across(p, o, W - 9, o.shuffle(['meeting room', 'private office']))) staff(p, o, r);
    const side = p.start.x < W / 2 ? 1 : -1, x = p.start.x + (side > 0 ? 3 : -4);
    p.put('reception', x, H - 4, 2);
    p.spot('keeper', x, H - 5);
    p.put('mat', p.start.x, p.start.y);
    for (const q of ['sofa', 'plant']) p.against(o, { type: '', x: W - 7, y: 1, w: 6, h: 4 }, q);
    staff(p, o, { type: 'open office', x: 1, y: 7, w: W - 2, h: 6 });
    decorate(p, o, main);
    return p;
  },

  // Stacks at the back, to look down and to hide behind; tables by the windows at the front. Floors above are mostly stacks.
  library(o) {
    const [W, H] = area(o, o.b), p = plan(W, H), up = o.level > 0, small = o.size === 'small', big = o.size === 'large', top = small ? 1 : 6;
    const hall = p.room(up ? 'stacks' : 'reading room', 1, top, W - 2, H - 1 - top), cut = top + Math.round(hall.h * (up ? 0.7 : 0.5)); // cut: where the stacks end
    if (!up) { // the desk stands beside the way in
      p.wayOut(o.int(5, W - 6), H - 1, 2);
      p.put('mat', p.start.x, p.start.y);
      const units = big ? 2 : 1, x = p.start.x < W / 2 ? p.start.x + 3 : p.start.x - 2 - units * 2;
      for (let c = x - 1; c <= x + units * 2; c++) { p.keep(c, H - 6); p.keep(c, H - 4); }
      for (let n = 0; n < units; n++) p.put('reception', x + n * 2, H - 5);
      p.spot('keeper', x + 1, H - 6);
    }
    if (o.levels > 1) p.room('stairwell', W - 7, 1, 6, 5);
    const x1 = o.levels > 1 ? W - 9 : W - 2, types = up ? ['study room', 'archive', 'study room', 'rare books'] : ['private office', 'study room', 'rare books', 'archive'];
    const side = small ? [] : across(p, o, x1, Array.from({ length: Math.round((x1 + 1) / 9) }, (_, i) => types[i % 4]));
    climb(p, o, W);
    for (let x = 1; x < W - 2; x += 2) p.put('bookcase', x, top, 0);
    for (let y = top + 1; y + 1 < cut; y += 2) { p.put('bookcase', 1, y, 1); p.put('bookcase', W - 2, y, 3); }
    const y0 = top + (small ? 2 : 3);
    for (let x = 4; x < W - 3; x += 3) for (let y = y0; y + 1 < cut; y += 2) if ((y - y0) % 8 < 6) p.put('bookcase', x, y, 1); // a way across every third case
    for (let y = cut + 2; y < H - 2; y += 4) {
      for (let x = 3; x < W - 4; x += 6) p.dine(o, ...reading(o), x, y);
      if (!small) for (let x = 12; x < W - 6; x += 12) p.put(o.era === 'japan' ? 'screen' : 'pillar', x, y); // cover between the tables
    }
    const front = { x: 1, y: cut + 1, w: W - 2, h: H - 2 - cut };
    if (!['modern', 'nineties', 'fifties', 'seventies', 'future', 'japan'].includes(o.era)) p.against(o, front, 'hearth', 'EW');
    for (let n = 0; n < (small ? 1 : big ? 4 : 2); n++) for (const q of ['catalogue', 'globe', 'armchair', 'bookcart', 'plant', 'sofa']) p.against(o, front, q, 'EWS');
    for (const r of side) { staff(p, o, r); decorate(p, o, r); }
    decorate(p, o, hall);
    return p;
  },

  // A small one is a workroom with a study and a store behind it. Bigger ones are laid out like an office block.
  lab(o) {
    if (o.size !== 'small') return offices(o);
    const [W, H] = area(o), p = plan(W, H), main = p.room('laboratory', 1, 6, W - 2, H - 7);
    p.wayOut(o.int(4, W - 5), H - 1, 2);
    p.put('mat', p.start.x, p.start.y);
    const x = p.start.x < W / 2 ? p.start.x + 3 : p.start.x - 4;
    for (let c = x - 1; c < x + 3; c++) p.keep(c, H - 4);
    p.put('reception', x, H - 3);
    p.spot('keeper', x, H - 4);
    for (const r of across(p, o, W - 2, o.shuffle(['private office', 'specimen store']))) { staff(p, o, r); decorate(p, o, r); }
    staff(p, o, main);
    decorate(p, o, main);
    return p;
  },

  prison(o) {
    const big = o.size !== 'small', [W] = area(o), fh = o.int(5, 6), both = big; // small: one row of cells and an office
    const block = both ? 12 : 8, H = block + fh + 3, p = plan(W, H), fy = block + 2;
    const front = p.room('front office', 1, fy, big ? o.int(12, 16) : W - 2, fh), walk = p.room('cell block', 1, 5, W - 2, both ? 4 : 4);
    p.wayOut(o.int(5, front.w - 4), H - 1, 2);
    // Cells: three deep, bars and a barred gate facing the walkway.
    const row = (y, barY) => {
      for (let x = 1; x + 2 < W - 1; x += 4) {
        const r = p.room('cell', x, y, 3, 3), gate = o.int(x, x + 2);
        for (let c = x; c < x + 3; c++) p.set(c, barY, t.FENCE);
        p.set(gate, barY, t.DOOR);
        p.keep(gate, barY + (y < barY ? -1 : 1)); p.keep(gate, barY + (y < barY ? 1 : -1));
        const side = gate === x ? 'E' : 'W';
        p.against(o, r, 'bunk', side) || p.against(o, r, 'bunk', 'EW');
        p.against(o, r, o.chance(0.7) ? 'toilet' : 'sink', y < barY ? 'N' : 'S');
        if (o.chance(0.25)) p.anywhere(o, r, 'bones');
        p.spot('prisoner', x + 1, y + 1);
      }
    };
    p.front = front;
    if (both) { // the lower row leaves a gap for the way through
      const gx = o.int(3, front.w - 2);
      p.room('passage', gx, 9, 1, block + 1 - 9 + 1);
      p.door(gx, block + 1);
      row(1, 4);
      for (let x = 1; x + 2 < W - 1; x += 4) if (gx < x - 1 || gx > x + 3) {
        const r = p.room('cell', x, 10, 3, 3), gate = o.int(x, x + 2);
        for (let c = x; c < x + 3; c++) p.set(c, 9, t.FENCE);
        p.set(gate, 9, t.DOOR);
        p.keep(gate, 10); p.keep(gate, 8);
        p.against(o, r, 'bunk', gate === x ? 'E' : 'W') || p.against(o, r, 'bunk', 'EW');
        p.against(o, r, 'toilet', 'S');
        p.spot('prisoner', x + 1, 11);
      }
      const store = p.room('guard room', front.w + 2, fy, o.size === 'large' ? o.int(8, 11) : W - 3 - front.w, fh);
      p.door(front.w + 1, o.int(fy + 1, fy + fh - 2)); // before furnishing: nothing can be placed where nobody can walk to
      if (o.size === 'large') {
        const x = store.x + store.w + 1, mess = p.room('mess hall', x, fy, W - 1 - x, fh);
        p.door(x - 1, o.int(fy + 1, fy + fh - 2));
        for (let c = x + 1; c < W - 5; c += 5) p.dine(o, 'longtable', 'bench', c, fy + 2);
        for (const q of ['stove', 'sink', 'prep', 'barrel', 'cabinet']) p.against(o, mess, q);
      }
      p.dine(o, 'table', 'chair', store.x + 3, store.y + 2);
      for (const q of ['rack', 'rack', 'cabinet', 'bench', 'bunk', 'bunk', 'chest']) p.against(o, store, q);
    } else {
      p.wall(1, 9, W - 2, 9);
      p.door(o.int(4, W - 5), 9);
      row(1, 4);
    }
    // The guard's desk stands in the walkway where it can see down the row.
    const desk = p.put('desk', W - 4, 6, 3) || p.put('desk', W - 3, 6, 3) || p.put('desk', 1, 6, 1);
    if (desk) p.spot('guard', o.tidy ? desk.x + 1 : W - 3, o.tidy ? desk.y : 6);
    for (let n = 0; n < 2; n++) p.put('reception', front.x + 1 + n * 2, fy + 1);
    p.spot('keeper', front.x + 2, fy);
    for (const q of ['rack', 'cabinet', 'bench', 'chest', 'board', 'desk']) p.against(o, front, q);
    p.put('mat', p.start.x, p.start.y);
    for (let n = 0; n < 3; n++) p.anywhere(o, walk, 'drain');
    return p;
  },

  // A maze of passages two squares wide, on a grid of four, with rooms and open caverns set into it.
  dungeon(o) {
    const [W, H] = area(o), p = plan(W, H), gw = Math.floor((W - 1) / 4), gh = Math.floor((H - 1) / 4), at = c => 2 + c * 4;
    const owner = Array.from({ length: gh }, () => new Array(gw).fill(null)), k = W * H / 3744; // k: against a small one
    const claim = (kind, cw, ch) => { // a free block of grid cells, with passage all round it
      for (let n = 0; n < 60; n++) {
        const x = o.int(0, gw - cw), y = o.int(0, gh - ch);
        let free = true;
        for (let r = Math.max(0, y - 1); r <= Math.min(gh - 1, y + ch) && free; r++) for (let c = Math.max(0, x - 1); c <= Math.min(gw - 1, x + cw); c++) if (owner[r][c]) { free = false; break; }
        if (!free) continue;
        const node = { kind, cx: x, cy: y, cw, ch, x: at(x), y: at(y), w: cw * 4 - 2, h: ch * 4 - 2, links: [] };
        for (let r = y; r < y + ch; r++) for (let c = x; c < x + cw; c++) owner[r][c] = node;
        return node;
      }
      return null;
    };
    const caves = [], rooms = [];
    for (let n = 0; n < Math.round(2.4 * k ** 0.8); n++) { const c = claim('cave', o.int(5, 8), o.int(4, 6)); if (c) caves.push(c); }
    for (let n = 0; n < (o.rooms ?? Math.round(9 * k ** 0.9)); n++) { const c = claim('room', o.int(2, 4), o.int(2, 3)); if (c) rooms.push(c); }
    if (caves.length < 2 || rooms.length < (o.rooms ?? 5)) return null;
    const nodes = [...caves, ...rooms];
    for (let y = 0; y < gh; y++) for (let x = 0; x < gw; x++) if (!owner[y][x]) nodes.push(owner[y][x] = { kind: 'maze', cx: x, cy: y, cw: 1, ch: 1, x: at(x), y: at(y), w: 2, h: 2, links: [] });

    // Every way from one node into a neighbour. Growing a tree over them makes the maze; a few more links make loops.
    const ways = a => {
      const list = [];
      for (let y = a.cy; y < a.cy + a.ch; y++) for (let x = a.cx; x < a.cx + a.cw; x++) for (const [i, j] of DIRS) { const b = owner[y + j]?.[x + i]; if (b && b !== a) list.push({ a, b, x, y, i, j }); }
      return list;
    };
    const link = e => { e.a.links.push(e); e.b.links.push(e); }, linked = (a, b) => a.links.some(e => e.a === b || e.b === b);
    const active = [o.pick(rooms)], seen = new Set(active);
    while (active.length) {
      const n = o.chance(0.8) ? active.length - 1 : o.int(0, active.length - 1), open = ways(active[n]).filter(e => !seen.has(e.b));
      if (!open.length) { active.splice(n, 1); continue; }
      const e = o.pick(open);
      link(e); seen.add(e.b); active.push(e.b);
    }
    for (const a of nodes) {
      const want = a.kind === 'maze' ? (a.links.length === 1 && o.chance(0.65) ? 2 : 0) : a.kind === 'cave' ? o.int(4, 6) : o.int(2, 3);
      for (const e of o.shuffle(ways(a))) { if (a.links.length >= want) break; if (!linked(a, e.b)) link(e); }
    }

    // The way in is a room at the bottom; the far end is the stairs down, or the lair.
    const entry = rooms.reduce((a, b) => b.y + b.h > a.y + a.h ? b : a), steps = new Map([[entry, 0]]), line = [entry];
    for (const a of line) for (const e of a.links) { const b = e.a === a ? e.b : e.a; if (!steps.has(b)) { steps.set(b, steps.get(a) + 1); line.push(b); } }
    const deepest = o.level === o.levels - 1, far = list => list.filter(r => r !== entry).reduce((a, b) => steps.get(b) > steps.get(a) ? b : a);
    const last = far(deepest ? [...caves, ...rooms] : rooms), loot = rooms.filter(r => r !== entry && r !== last).reduce((a, b) => b.links.length < a.links.length ? b : a);

    const kinds = Array.from({ length: Math.ceil(rooms.length / 8) }, () => o.shuffle(['guard room', 'crypt', 'store', 'shrine', 'quarters', 'crypt', 'store', 'pillared hall'])).flat();
    for (const r of rooms) Object.assign(r, { type: r === entry ? 'entrance' : r === loot ? 'treasury' : r === last ? (deepest ? 'boss lair' : 'stair hall') : kinds.pop() });
    for (const c of caves) { c.type = c === last ? 'boss lair' : 'cavern'; c.cells = hollow(o, c.w, c.h).map(([x, y]) => [x + c.x, y + c.y]); if (c.cells.length < c.w * c.h * 0.4) return null; }
    for (const r of rooms) p.room(r.type, r.x, r.y, r.w, r.h);
    for (const c of caves) for (const [x, y] of c.cells) p.set(x, y, t.FLOOR);
    for (const n of nodes) if (n.kind === 'maze') for (let k = 0; k < 4; k++) {
      const x = n.x + (k & 1), y = n.y + (k >> 1);
      p.set(x, y, t.FLOOR);
      if (n.links.length > 1) p.keep(x, y); // leave room for treasure at dead ends only
    }
    for (const { a, b, x, y, i, j } of new Set(nodes.flatMap(n => n.links))) {
      const x0 = at(x), y0 = at(y), narrow = a.kind === 'room' || b.kind === 'room', lane = o.int(0, 1); // rooms are entered one at a time
      const gap = (n, l) => i ? [i > 0 ? x0 + 1 + n : x0 - n, y0 + l] : [x0 + l, j > 0 ? y0 + 1 + n : y0 - n]; // n: 1 or 2 squares out from a
      // Leave a straight step into each room past the threshold, even without a door.
      // At maze dead ends only the near edge is needed, leaving the far edge for loot.
      const from = a.kind === 'room' ? -1 : 0, to = b.kind === 'room' ? 4 : 3;
      for (const l of narrow ? [lane] : [0, 1]) {
        for (const n of [1, 2]) p.set(...gap(n, l), t.FLOOR);
        for (let n = from; n <= to; n++) p.keep(...gap(n, l));
      }
      if (narrow && o.chance(0.6)) p.door(...gap(a.kind === 'room' ? 1 : 2, lane));
      for (const [cave, cx, cy] of [[a, x0, y0], [b, x0 + i * 4, y0 + j * 4]]) if (cave.kind === 'cave') { // dig on until it opens into the cavern
        let [u, v] = [cx, cy];
        const [gx, gy] = cave.cells.reduce((m, c) => Math.hypot(c[0] - cx, c[1] - cy) < Math.hypot(m[0] - cx, m[1] - cy) ? c : m);
        const dig = () => { for (let k = 0; k < 4; k++) { const c = u + (k & 1), r = v + (k >> 1); if (c >= cave.x && c < cave.x + cave.w && r >= cave.y && r < cave.y + cave.h) { p.set(c, r, t.FLOOR); p.keep(c, r); } } };
        for (dig(); u !== gx || v !== gy; dig()) if (Math.abs(gx - u) > Math.abs(gy - v)) u += Math.sign(gx - u); else v += Math.sign(gy - v);
      }
    }
    p.rooms = [...rooms, ...caves].map(({ type, kind, x, y, w, h }) => ({ type, x, y, w, h, ...(kind === 'cave' && { wild: true }) })); // wild: rough rock, high roof
    const climbs = (r, to, up) => { for (let n = 0; n < 60; n++) { const turn = o.int(0, 3), [i, j] = DIRS[turn]; if (p.stairs(i < 0 ? r.x + r.w - 1 : i > 0 ? r.x : o.int(r.x + 1, r.x + r.w - 2), j < 0 ? r.y + r.h - 1 : j > 0 ? r.y : o.int(r.y + 1, r.y + r.h - 2), turn, to, up)) return true; } return false; };
    if (!climbs(entry, o.level ? o.level - 1 : 'out', true)) return null;
    if (!deepest && !climbs(last, o.level + 1, false)) return null;
    p.roomTargets = [];
    for (const r of p.rooms) if (!keepRoutes(p, r)) return null;
    // Pillars, then what each room is for. Pieces draw differently per era: a coffin here is a cryo pod there.
    const set = { west: 'mine', modern: 'bunker', fifties: 'bunker', seventies: 'bunker', nineties: 'lab', future: 'lab' }[o.era] || 'stone';
    const FILL = {
      stone: { crypt: ['coffin', 'coffin', 'coffin', 'coffin', 'statue', 'bones', 'bones'], store: ['barrel', 'barrel', 'crate', 'crate', 'cratestack', 'sacks', 'shelf'], shrine: ['altar', 'statue', 'statue', 'pillar', 'pillar', 'rug'], quarters: ['bunk', 'bunk', 'chest', 'table', 'chair', 'bones'] },
      mine: { crypt: ['minecart', 'boulder', 'boulder', 'crate', 'rubble', 'rubble', 'bones'], store: ['crate', 'barrel', 'barrel', 'cratestack', 'cratestack', 'sacks'], shrine: ['minecart', 'crystal', 'crystal', 'boulder', 'rubble', 'rubble'], quarters: ['bunk', 'bunk', 'stove', 'table', 'chair', 'barrel'] },
      bunker: { crypt: ['machine', 'machine', 'tank', 'tank', 'console', 'drain'], store: ['shelf', 'shelf', 'crate', 'crate', 'cratestack', 'barrel', 'shelf'], shrine: ['console', 'console', 'desk', 'chair', 'board', 'machine'], quarters: ['bunk', 'bunk', 'bunk', 'wardrobe', 'table', 'chair'] },
      lab: { crypt: ['tank', 'tank', 'tank', 'tank', 'console', 'drain'], store: ['crate', 'cratestack', 'cratestack', 'shelf', 'shelf', 'machine'], shrine: ['hologram', 'console', 'console', 'machine', 'machine'], quarters: ['bunk', 'bunk', 'wardrobe', 'desk', 'chair', 'toilet'] },
    }[set];
    FILL['guard room'] = ['table', 'chair', 'chair', 'rack', 'rack', 'chest', 'barrel'];
    const rough = set === 'stone' || set === 'mine';
    for (const r of rooms) {
      const mx = r.x + (r.w >> 1), my = r.y + (r.h >> 1);
      if (r.type === 'pillared hall') {
        // Shift the grid if all its usual positions fall on reserved paths.
        const before = p.props.length;
        for (const offset of [1, 2, 0]) {
          for (let x = r.x + offset; x < r.x + r.w; x += 3) for (let y = r.y + offset; y < r.y + r.h; y += 3) p.put('pillar', x, y);
          if (p.props.length > before) break;
        }
        if (p.props.length === before) return null;
      } else if (r.w >= 8 && r.h >= 7 && set !== 'lab') for (const x of [r.x + 2, r.x + r.w - 3]) for (const y of [r.y + 2, r.y + r.h - 3]) p.put('pillar', x, y);
      if (r === loot) {
        for (let n = 0; n < 3; n++) {
          const chest = p.against(o, r, 'chest');
          if (chest) p.spot('loot', mx, my, chest);
        }
        p.anywhere(o, r, 'crate'); p.anywhere(o, r, 'bones');
      }
      if (r === last && deepest) { p.against(o, r, 'throne', 'NEW'); p.spot('boss', mx, my); p.against(o, r, 'chest'); p.anywhere(o, r, 'rug'); for (let n = 0; n < 3; n++) p.anywhere(o, r, 'bones'); }
      for (const q of FILL[r.type] || []) ['coffin', 'altar'].includes(q) ? p.anywhere(o, r, q) : p.against(o, r, q) || p.anywhere(o, r, q);
      if (![entry, loot].includes(r)) p.spot('enemy', mx, my);
      for (let n = 0; n < 2; n++) if (o.chance(0.6)) p.anywhere(o, r, rough ? 'rubble' : 'drain');
      if (o.chance(0.6)) p.against(o, r, set === 'stone' ? 'banner' : 'pipe');
    }
    // Caverns: pools, rock to take cover behind, and something living there.
    for (const c of caves) {
      pools(p, o, c.cells, 2);
      const size = c.cells.length / 100;
      for (const [q, n] of [['stalagmite', 4], ['boulder', 3], ['crystal', 1.5], ['mushrooms', 2], ['rubble', 3], ['bones', 1], [rough ? 'minecart' : 'cratestack', set === 'stone' ? 0 : 0.6]]) for (let m = 0; m < n * size; m++) p.anywhere(o, c, q, 8);
      const free = c.cells.filter(([x, y]) => p.at(x, y) === t.FLOOR);
      if (c === last) { p.spot('boss', ...o.pick(free)); p.anywhere(o, c, 'chest', 80); }
      for (let n = 0; n < 1 + size; n++) p.spot('enemy', ...o.pick(free));
    }
    // Dead ends are worth walking down, now and then. Something prowls the longer passages.
    for (const n of nodes) if (n.kind === 'maze') {
      if (n.links.length === 1) {
        const prop = p.anywhere(o, n, o.pick(['chest', 'chest', 'barrel', 'crate', 'bones', 'rubble', 'rubble']));
        if (prop?.piece === 'chest') p.spot('loot', n.x, n.y, prop);
      } else if (o.chance(0.2)) p.anywhere(o, n, rough ? o.pick(['bones', 'rubble', 'rubble']) : 'drain');
      if (steps.get(n) > 6 && o.chance(0.05)) p.spot('enemy', n.x, n.y);
    }
    return p;
  },

  sewer(o) {
    const [W, H] = area(o), p = plan(W, H), k = W * H / 2067;
    // Long straight channels, three wide, with a two-wide walkway each side.
    const spread = (from, to, n) => Array.from({ length: n }, (_, i) => Math.round(from + (to - from) * i / (n - 1)));
    const cols = spread(o.int(9, 14), o.int(W - 17, W - 12), Math.max(2, Math.floor(W / 24 + o.rand()))), rows = spread(o.int(9, 12), o.int(H - 14, H - 11), Math.max(2, Math.floor(H / 20)));
    const x0 = 3, x1 = W - 4, y0 = 3, y1 = H - 4, skip = o.int(0, 2); // one walkway stub is left out so no two maps feel alike
    for (const c of cols) p.room('channel', c - 2, y0, 7, y1 - y0 + 1);
    for (const r of rows) p.room('channel', x0, r - 2, x1 - x0 + 1, 7);
    for (const c of cols) for (let y = y0; y <= y1; y++) for (let i = 0; i < 3; i++) p.set(c + i, y, t.WATER);
    for (const r of rows) for (let x = x0; x <= x1; x++) for (let i = 0; i < 3; i++) p.set(x, r + i, t.WATER);
    for (const c of cols) for (const r of rows) for (let i = 0; i < 3; i++) { // planks round each junction
      for (const y of [r - 1, r + 3]) p.set(c + i, y, t.BRIDGE);
      for (const x of [c - 1, c + 3]) p.set(x, r + i, t.BRIDGE);
    }
    for (const c of cols) for (const y of [y0 + 1, y1 - 1]) for (let i = 0; i < 3; i++) p.set(c + i, y, t.BRIDGE);
    for (const r of rows) for (const x of [x0 + 1, x1 - 1]) for (let i = 0; i < 3; i++) p.set(x, r + i, t.BRIDGE);
    // Chambers in the blocks between channels, each with a door onto a walkway.
    const blocks = [], gaps = (list, from, to) => [[from, list[0] - 4], ...list.slice(1).map((c, i) => [list[i] + 6, c - 4]), [list[list.length - 1] + 6, to]];
    const gapsX = gaps(cols, x0, x1), gapsY = gaps(rows, y0, y1);
    gapsX.forEach(([a, b], i) => gapsY.forEach(([c, d], j) => { if (b - a >= 4 && d - c >= 3) blocks.push({ a, b, c, d, i, j }); }));
    if (blocks.length < 4) return null;
    const filler = ['rat nest', 'hideout', 'store', 'pump room', 'rat nest', 'hideout', 'store', 'cistern'];
    const jobs = ['entrance', 'outfall chamber', 'pump room', 'store', ...Array.from({ length: Math.ceil(blocks.length / 8) }, () => o.shuffle(filler)).flat()];
    const order = o.shuffle(blocks).sort((a, b) => (b.b - b.a) * (b.d - b.c) - (a.b - a.a) * (a.d - a.c));
    [order[0], order[1]] = [order[1], order[0]];
    order.forEach((k, n) => {
      if (n > 3 && n % 4 === skip) return;
      const w = Math.min(k.b - k.a + 1, o.int(6, 14)), h = Math.min(k.d - k.c + 1, o.int(5, 9)), left = k.i > 0, x = left ? k.a : k.b - w + 1, y = o.int(k.c, k.d - h + 1);
      const r = p.room(jobs[n], x, y, w, h), type = jobs[n], dy = o.int(y + 1, y + h - 2);
      p.door(left ? x - 1 : x + w, dy);
      r.done = () => {
        if (type === 'entrance') return;
        if (type === 'outfall chamber') { p.spot('boss', x + 1, y + 1); for (let n = 0; n < 2; n++) p.against(o, r, 'valve'); }
        const fill = { 'outfall chamber': ['pipe', 'pipe', 'chest', 'pillar', 'pillar', 'bones'], 'pump room': ['machine', 'machine', 'valve', 'valve', 'pipe', 'pipe', 'workbench'], store: ['crate', 'crate', 'barrel', 'cratestack', 'shelf', 'chest'], cistern: ['pillar', 'pillar', 'drain', 'valve'],
          'rat nest': ['bones', 'bones', 'rubble', 'sacks', 'mushrooms', 'mushrooms', 'barrel'], hideout: ['bunk', 'table', 'chair', 'chest', 'campfire', 'crate', 'rug'] }[type];
        let chest;
        for (const q of fill) {
          const prop = p.against(o, r, q) || p.anywhere(o, r, q);
          if (q === 'chest') chest = prop;
        }
        if (['store', 'hideout'].includes(type)) p.spot('loot', x + 1, y + 1, chest); else p.spot('enemy', x + 1, y + 1);
      };
    });
    const entry = p.rooms.find(r => r.type === 'entrance');
    let ok = false;
    for (let n = 0; n < 80 && !ok; n++) { const turn = o.int(0, 3), [i, j] = DIRS[turn]; ok = p.stairs(i < 0 ? entry.x + entry.w - 1 : i > 0 ? entry.x : o.int(entry.x + 1, entry.x + entry.w - 2), j < 0 ? entry.y + entry.h - 1 : j > 0 ? entry.y : o.int(entry.y + 1, entry.y + entry.h - 2), turn, 'out', true); }
    if (!ok) return null;
    const out = p.rooms.find(r => r.type === 'outfall chamber'); // a pool in the big chamber, wide enough to walk round
    if (out.w >= 7 && out.h >= 6) for (let y = out.y + 2; y < out.y + out.h - 2; y++) for (let x = out.x + 2; x < out.x + out.w - 2; x++) p.set(x, y, t.WATER);
    for (const r of p.rooms) if (r.done) { r.done(); delete r.done; }
    const all = { x: 2, y: 2, w: W - 4, h: H - 4 };
    for (let n = 0; n < 10 * k; n++) p.anywhere(o, all, o.pick(['bones', 'rubble', 'mushrooms', 'drain']));
    for (let n = 0; n < 12 * k; n++) p.against(o, o.pick(p.rooms), 'pipe');
    for (let n = 0; n < 4 * k; n++) p.anywhere(o, all, o.pick(['barrel', 'crate']));
    return p;
  },

  cave(o) {
    const [W, H] = area(o), p = plan(W, H), k = W * H / 2173;
    let rock = Array.from({ length: H }, (_, y) => Array.from({ length: W }, (_, x) => x < 2 || y < 2 || x > W - 3 || y > H - 3 || o.chance(0.455)));
    const near = (g, x, y, d = 1) => { let n = 0; for (let j = -d; j <= d; j++) for (let i = -d; i <= d; i++) if (g[y + j]?.[x + i] ?? true) n++; return n; };
    for (let n = 0; n < 5; n++) rock = rock.map((row, y) => row.map((_, x) => x < 2 || y < 2 || x > W - 3 || y > H - 3 || near(rock, x, y) >= 5 || (n < 2 && near(rock, x, y, 2) <= 2)));
    // Join separate caverns with winding tunnels, biggest first; specks are filled in.
    const group = () => {
      const seen = new Set(), out = [];
      for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (!rock[y][x] && !seen.has(y * W + x)) {
        const cells = [[x, y]];
        seen.add(y * W + x);
        for (let i = 0; i < cells.length; i++) for (const [a, b] of DIRS) { const c = cells[i][0] + a, r = cells[i][1] + b; if (rock[r]?.[c] === false && !seen.has(r * W + c)) { seen.add(r * W + c); cells.push([c, r]); } }
        out.push(cells);
      }
      return out.sort((a, b) => b.length - a.length);
    };
    const parts = group();
    if (parts.length === 0 || parts[0].length < 180) return null;
    // Only boundary points can be nearest. Use the original components, before
    // tunnels change their edges, and retain iteration order and hypot tie breaks.
    const boundary = cells => cells.filter(([x, y]) => DIRS.some(([i, j]) => rock[y + j][x + i]));
    const edges = parts.map(boundary);
    for (let k = 1; k < parts.length; k++) {
      const cells = parts[k];
      if (cells.length < 14) { for (const [x, y] of cells) rock[y][x] = true; continue; }
      let best;
      for (const a of edges[k]) for (const b of edges[0]) { const d = Math.hypot(a[0] - b[0], a[1] - b[1]); if (!best || d < best.d) best = { a, b, d }; }
      let [x, y] = best.a;
      while (x !== best.b[0] || y !== best.b[1]) {
        if (o.chance(0.5) && x !== best.b[0]) x += Math.sign(best.b[0] - x); else if (y !== best.b[1]) y += Math.sign(best.b[1] - y); else x += Math.sign(best.b[0] - x);
        rock[y][x] = false;
        if (o.chance(0.4) && x + 1 < W - 2) rock[y][x + 1] = false;
      }
    }
    const cells = group()[0];
    if (cells.length < Math.max(420, W * H * 0.2)) return null;
    for (const [x, y] of cells) p.set(x, y, t.FLOOR);
    const all = { x: 2, y: 2, w: W - 4, h: H - 4 };
    const climbs = (list, to, up) => list.some(([x, y]) => [2, 1, 3, 0].some(turn => { const [i, j] = DIRS[turn]; return p.at(x - i, y - j) === t.WALL && p.view(x + i * 2, y + j * 2, turn) >= 3 && p.stairs(x, y, turn, to, up); }));
    if (!climbs([...cells].sort((a, b) => b[1] - a[1]), o.level ? o.level - 1 : 'out', true)) return null;
    // Walking distance from the start: the far end is where the way down, or the lair, goes.
    const dist = new Map([[p.start.y * W + p.start.x, 0]]), line = [[p.start.x, p.start.y]];
    for (let i = 0; i < line.length; i++) for (const [a, b] of DIRS) { const x = line[i][0] + a, y = line[i][1] + b; if (p.at(x, y) === t.FLOOR && !dist.has(y * W + x)) { dist.set(y * W + x, dist.get(line[i][1] * W + line[i][0]) + 1); line.push([x, y]); } }
    const deep = [...line].reverse();
    if (o.level < o.levels - 1 && !climbs(deep.slice(0, 200), o.level + 1, false)) return null;
    const wet = pools(p, o, cells, Math.round(3 * k));
    if (wet < 6) return null;
    const [bx, by] = deep[0];
    p.rooms = [{ type: o.level ? 'deep cavern' : 'cavern', x: 1, y: 1, w: W - 2, h: H - 2 }];
    p.spot(o.level === o.levels - 1 ? 'boss' : 'enemy', bx, by);
    const chest = p.anywhere(o, { x: Math.max(1, bx - 4), y: Math.max(1, by - 4), w: 8, h: 8 }, 'chest', 80);
    if (chest) p.spot('loot', bx, by, chest);
    const old = ['medieval', 'castle', 'japan', 'west', 'victorian'].includes(o.era), camp = o.pick(line.slice(line.length >> 2, line.length >> 1));
    const near4 = { x: camp[0] - 2, y: camp[1] - 2, w: 5, h: 5 };
    for (const q of old ? ['campfire', 'crate', 'sacks', 'barrel'] : ['campfire', 'crate', 'crate', 'machine']) p.anywhere(o, near4, q, 60);
    for (let n = 0; n < 16 * k; n++) p.anywhere(o, all, 'stalagmite', 6);
    for (let n = 0; n < 9 * k; n++) p.anywhere(o, all, 'boulder', 6);
    for (let n = 0; n < 7 * k; n++) p.anywhere(o, all, 'crystal', 6);
    for (let n = 0; n < 26 * k; n++) p.anywhere(o, all, o.pick(['mushrooms', 'mushrooms', 'rubble', 'rubble', 'bones']), 6);
    if (o.era === 'west') for (let n = 0; n < 3; n++) p.anywhere(o, all, 'minecart', 20);
    for (let n = 0; n < 7 * k; n++) { const [x, y] = o.pick(line); if (Math.hypot(x - p.start.x, y - p.start.y) > 10) p.spot('enemy', x, y); }
    return p;
  },
};

// The maze can loop back to a room from outside. Reserve paths inside it too, so a prop or pool
// cannot seal off one of its approaches while leaving the whole map connected.
function keepRoutes(p, room) {
  const { x, y, w, h } = room, paths = new Map(), targets = [];
  const floor = (a, b) => p.at(a, b) === t.FLOOR && !p.exits.some(e => e.x === a && e.y === b);
  let centre, best = Infinity;
  for (let b = y; b < y + h; b++) for (let a = x; a < x + w; a++) {
    if (!floor(a, b)) continue;
    if (p.kept(a, b)) targets.push(b * p.W + a);
    if (a === x || b === y || a === x + w - 1 || b === y + h - 1) continue;
    const d = Math.abs(a - x - (w >> 1)) + Math.abs(b - y - (h >> 1));
    if (d < best) { best = d; centre = b * p.W + a; }
  }
  if (centre === undefined) return false;
  p.roomTargets.push(centre);
  paths.set(centre, null);
  for (const n of paths.keys()) for (const [i, j] of DIRS) {
    const a = n % p.W + i, b = Math.floor(n / p.W) + j, m = b * p.W + a;
    if (a >= x && a < x + w && b >= y && b < y + h && !paths.has(m) && floor(a, b)) paths.set(m, n);
  }
  for (let n of targets) {
    if (!paths.has(n)) return false;
    for (; n !== null; n = paths.get(n)) p.keep(n % p.W, Math.floor(n / p.W));
  }
  return true;
}

// An irregular hollow inside a w x h block of rock: the squares of its largest open part.
function hollow(o, w, h) {
  let rock = Array.from({ length: h }, () => Array.from({ length: w }, () => o.chance(0.4)));
  for (let n = 0; n < 4; n++) rock = rock.map((row, y) => row.map((_, x) => { let c = 0; for (let j = -1; j < 2; j++) for (let i = -1; i < 2; i++) c += rock[y + j]?.[x + i] ?? true; return c >= 5; }));
  let best = [];
  const seen = new Set();
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (!rock[y][x] && !seen.has(y * w + x)) {
    const cells = [[x, y]];
    seen.add(y * w + x);
    for (const [cx, cy] of cells) for (const [i, j] of DIRS) if (rock[cy + j]?.[cx + i] === false && !seen.has((cy + j) * w + cx + i)) { seen.add((cy + j) * w + cx + i); cells.push([cx + i, cy + j]); }
    if (cells.length > best.length) best = cells;
  }
  return best;
}

// Pools fill the open middles, a square at a time, never cutting anything off. Returns how many squares got wet.
function pools(p, o, cells, count) {
  const roomy = cells.filter(([x, y]) => { for (let j = -2; j <= 2; j++) for (let i = -2; i <= 2; i++) if (p.at(x + i, y + j) === t.WALL) return false; return true; });
  let wet = 0;
  for (let n = 0; n < count && roomy.length; n++) {
    const [px, py] = o.pick(roomy), rx = 1.5 + o.rand() * 2, ry = 1.2 + o.rand() * 1.6;
    for (const [x, y] of cells) if (((x - px) / rx) ** 2 + ((y - py) / ry) ** 2 < 1 && p.at(x, y) === t.FLOOR && !p.kept(x, y) && p.block(x, y, 1, 1, t.WATER)) wet++;
  }
  return wet;
}

// A strip of rooms along the top, from the left wall to x1, each with a door in the wall below it.
function across(p, o, x1, types) {
  const wide = (x1 + 1) / types.length;
  return types.map((type, i) => {
    const x = 1 + Math.round(i * wide), r = p.room(type, x, 1, Math.round((i + 1) * wide) - Math.round(i * wide) - 1, 4);
    p.door(o.int(r.x + 1, r.x + r.w - 2), 5);
    return r;
  });
}

// Furnishes one office, library or laboratory room for what it is used for.
function staff(p, o, r) {
  const electric = ['modern', 'nineties', 'fifties', 'seventies', 'future'].includes(o.era), { x, y, w, h, type } = r;
  if (type === 'meeting room') {
    const table = w >= 6 ? p.put('meeting', x + 1 + ((w - 6) >> 1), y + 1 + ((h - 4) >> 1)) : p.put('longtable', x + 1, y + 1);
    if (table) for (let c = table.x; c < table.x + table.w; c++) { p.put('chair', c, table.y - 1, 0); p.put('chair', c, table.y + table.h, 2); }
    p.against(o, r, 'board', 'NEW');
    if (w * h > 40) for (const q of ['cabinet', 'plant', 'bookcase']) p.against(o, r, q);
  } else if (type === 'private office') {
    if (p.put('desk', x + 1, y + 1, 0)) { p.put('chair', x + 1, y, 0); p.spot('boss', x + 1, y); }
    for (const q of ['bookcase', 'cabinet', 'plant', 'armchair']) p.against(o, r, q, 'EWN');
  } else if (type === 'break room' || type === 'canteen') {
    for (const q of ['sink', 'stove', 'fridge', 'prep', 'cabinet', 'machine', 'sofa', 'plant']) p.against(o, r, electric || q !== 'machine' ? q : 'barrel', w * h > 40 ? 'NEW' : 'NESW');
    for (let b = y + 2; b < y + h - 1; b += 3) for (let a = x + 2; a < x + w - 1; a += 4) p.dine(o, 'table', 'chair', a, b);
  } else if (type === 'archive') { // rows to look down, and to hide behind
    for (let a = x + 1; a < x + w - 1; a += 3) for (let b = y + 1; b < y + h - 2; b += 2) if ((b - y) % 8 < 6) p.put(o.pick(['bookcase', 'bookcase', 'shelf']), a, b, 1);
    for (const q of ['desk', 'cabinet', 'crate', 'crate']) p.against(o, r, q);
  } else if (type === 'laboratory') { // islands of benches back to back, stools on the outside
    const rows = Math.max(1, Math.floor(h / 5)), cols = Math.max(1, Math.floor((w - 2) / 6)), x0 = x + ((w - cols * 6 + 2) >> 1), y0 = y + ((h - rows * 5 + 1) >> 1) + 1; // set in the middle of the room
    for (let j = 0; j < rows; j++) for (let i = 0; i < cols * 2; i++) for (const [side, turn, out] of [[0, 0, -1], [1, 2, 2]]) {
      const a = x0 + (i >> 1) * 6 + (i & 1) * 2, b = y0 + j * 5, c = b + side, seat = b + out;
      if (p.put('labbench', a, c, turn)) { const at = a + o.int(0, 1); if (p.put('stool', at, seat, turn)) p.spot('worker', at, seat); }
    }
    for (let n = 0; n < Math.max(1, Math.round(w * h / 110)); n++) for (const q of ['fumehood', 'shelf', 'sink', 'board', 'cabinet', electric ? 'machine' : 'barrel', 'fumehood', n % 2 ? 'plant' : 'skeleton']) p.against(o, r, q);
  } else if (type === 'test chamber') { // one great machine in the middle, watched from the walls
    const cx = x + (w >> 1) - 1, cy = y + (h >> 1) - 1;
    p.put('apparatus', cx, cy);
    if (w >= 11) for (const c of [cx - 4, cx + 4]) p.put('apparatus', c, cy);
    if (w >= 7 && h >= 7) for (const a of [x + 1, x + w - 2]) for (const b of [y + 1, y + h - 2]) p.put(electric ? 'tank' : 'pillar', a, b);
    for (const q of electric ? ['console', 'console', 'machine', 'machine', 'cabinet'] : ['workbench', 'barrel', 'shelf', 'crate', 'cabinet']) p.against(o, r, q);
  } else if (type === 'specimen store') { // rows of jars, as in an archive
    for (let a = x + 1; a < x + w - 1; a += 3) for (let b = y + 1; b < y + h - 2; b += 2) if ((b - y) % 8 < 6) p.put(electric && o.chance(0.2) ? 'cabinet' : 'shelf', a, b, 1);
    for (const q of ['shelf', electric ? 'fridge' : 'chest', 'skeleton', 'crate', electric ? 'tank' : 'barrel']) p.against(o, r, q);
  } else if (type === 'study room') {
    p.dine(o, ...reading(o), x + ((w - 2) >> 1), y + 1);
    for (const q of ['bookcase', 'board', 'globe', 'plant']) p.against(o, r, q);
  } else if (type === 'rare books') {
    for (const q of ['bookcase', 'bookcase', 'display', 'chest', 'globe', 'bookcase']) p.against(o, r, q);
  } else if (type === 'server room') {
    for (let a = x + 1; a < x + w - 1; a += 3) for (let b = y + 1; b < y + h - 1; b++) if ((b - y) % 6 < 4) p.put('machine', a, b, 1);
    for (const q of ['console', 'console', 'desk']) p.against(o, r, q);
  } else if (type === 'store room') for (const q of ['shelf', 'shelf', 'crate', 'crate', 'cratestack', 'barrel', 'chest', 'shelf', 'sacks']) p.against(o, r, q);
  else { // open office: pairs of desks back to back, chairs on the outside, a gap to walk through every six
    let b = y + 1;
    for (; b < y + h - 2; b += 5) for (let a = x + 1; a < x + w - 2; a += 3) {
      if ((a - x) % 18 === 16) continue;
      if (p.put('desk', a, b + 1, 2)) { p.put('chair', a, b + 2, 2); p.spot('worker', a, b + 2); }
      if (p.put('desk', a, b, 0)) { p.put('chair', a, b - 1, 0); p.spot('worker', a, b - 1); }
    }
    if (b === y + h - 2) for (let a = x + 2; a < x + w - 2; a += 6) p.dine(o, 'table', 'chair', a, b); // room for a few tables under the last row
    for (const q of ['cabinet', 'cabinet', 'plant', 'plant', 'bookcase', 'machine']) p.against(o, r, electric || q !== 'machine' ? q : 'chest');
  }
}

// A floor of an office block or a laboratory: offices along the top, then corridors two wide splitting the rest into rooms.
function offices(o) {
  const [W, H] = area(o, o.b), p = plan(W, H), up = o.level > 0, lab = o.kind === 'lab', x1 = W - 9, blocks = [], electric = ['modern', 'nineties', 'fifties', 'seventies', 'future'].includes(o.era);
  p.room('corridor', 1, 6, W - 2, 2);
  p.room(o.levels > 1 ? 'stairwell' : 'waiting area', W - 7, 1, 6, 5);
  const tops = across(p, o, x1, Array.from({ length: Math.round((x1 + 1) / 8) }, (_, i) => i === 0 ? (lab ? 'specimen store' : 'meeting room') : i % 3 === 2 ? 'meeting room' : 'private office'));
  const split = (x, y, w, h, first) => { // the first cut runs down from the top corridor, so every later one joins up
    const cut = n => Math.round((n - 2) * (0.4 + 0.2 * o.rand())); // what is left after the corridor itself
    if (first || (w > 24 && w * 0.8 >= h)) { const c = x + cut(w); p.room('corridor', c, y, 2, h); split(x, y, c - x, h); split(c + 2, y, x + w - c - 2, h); }
    else if (h > 16) { const c = y + cut(h); p.room('corridor', x, c, w, 2); split(x, y, w, c - y); split(x, c + 2, w, y + h - c - 2); }
    else blocks.push({ x, y, w, h });
  };
  split(1, 8, W - 2, H - 9, true);
  // Each block gets walls where it meets a corridor; the building's own wall does the rest.
  for (const b of blocks) {
    const west = b.x > 1, east = b.x + b.w < W - 1, south = b.y + b.h < H - 1;
    Object.assign(b, { west, east, south, x: b.x + west, y: b.y + 1, w: b.w - west - east, h: b.h - 1 - south });
  }
  const lobby = up ? null : blocks.filter(b => !b.south && b.h >= 5).sort((a, b) => Math.abs(a.x + a.w / 2 - W / 2) - Math.abs(b.x + b.w / 2 - W / 2))[0];
  if (!up && !lobby) return null;
  const rest = blocks.filter(b => b !== lobby).sort((a, b) => b.w * b.h - a.w * a.h), desks = Math.ceil(rest.length / 2);
  const others = Array.from({ length: Math.ceil(rest.length / 5) }, () => lab ? ['test chamber', ...o.shuffle(['specimen store', electric ? 'server room' : 'store room', 'test chamber', 'canteen'])] : ['canteen', ...o.shuffle(['archive', electric ? 'server room' : 'store room', 'meeting room', 'break room'])]).flat();
  rest.forEach((b, i) => { b.type = i < desks ? (lab ? 'laboratory' : 'open office') : others[i - desks]; });
  if (lobby) lobby.type = 'lobby';
  for (const b of blocks) {
    const room = p.room(b.type, b.x, b.y, b.w, b.h), doors = o.shuffle([['N', true], ['W', b.west], ['E', b.east], ['S', b.south]].filter(d => d[1]).map(d => d[0]));
    if (b === lobby) for (let c = 0; c < 3; c++) p.set((b.x + (b.w >> 1)) - 1 + c, b.y - 1, t.FLOOR); // open to the corridor
    for (const d of doors.slice(0, 3)) if (b !== lobby || d !== 'N') { const c = o.int(b.x + 1, b.x + b.w - 2), q = o.int(b.y + 1, b.y + b.h - 2); p.door(...{ N: [c, b.y - 1], S: [c, b.y + b.h], W: [b.x - 1, q], E: [b.x + b.w, q] }[d]); }
    b.room = room;
  }
  if (lobby) p.wayOut(lobby.x + (lobby.w >> 1) + o.int(-1, 1), H - 1, 2);
  climb(p, o, W);
  if (o.levels === 1) for (const q of ['sofa', 'armchair', 'plant']) p.against(o, { x: W - 7, y: 1, w: 6, h: 4 }, q);
  for (const r of tops) { staff(p, o, r); decorate(p, o, r); }
  for (const b of blocks) {
    if (b !== lobby) staff(p, o, b.room);
    else {
      p.put('mat', p.start.x, p.start.y);
      for (const dx of [-5, -3, 3, 5]) p.put('reception', p.start.x + dx, H - 5, 2) && p.spot('keeper', p.start.x + dx, H - 6);
      for (const q of ['sofa', 'sofa', 'armchair', 'plant', 'plant', 'plant', 'rug']) p.against(o, b.room, q);
      if (b.w >= 12 && b.h >= 8) for (const x of [b.x + 2, b.x + b.w - 3]) p.put('pillar', x, b.y + 2);
    }
    decorate(p, o, b.room);
  }
  for (const r of p.rooms.filter(r => r.type === 'corridor')) for (let n = 0; n < (r.w + r.h) / 14; n++) p.against(o, r, o.pick(['plant', 'cabinet', 'bench', 'plant', 'picture']));
  return p;
}

// Stairs for buildings with floors. Flights alternate between two slots, so each one lines up with the floor above.
function climb(p, o, W) {
  if (o.level < o.levels - 1) p.stairs(W - 3 - (o.level % 2) * 3, 1, 0, o.level + 1, true);
  if (o.level > 0) p.stairs(W - 3 - ((o.level - 1) % 2) * 3, 1, 0, o.level - 1, false);
}

// Windows on outside walls, pictures and banners on the rest.
function decorate(p, o, room) {
  const outside = (x, y, turn) => { const [i, j] = DIRS[turn]; return x - i === 0 || y - j === 0 || x - i === p.W - 1 || y - j === p.H - 1; };
  const tall = (x, y) => p.at(x, y) !== t.FLOOR;
  for (let y = room.y; y < room.y + room.h; y++) for (let x = room.x; x < room.x + room.w; x++) for (let turn = 0; turn < 4; turn++) {
    const along = turn % 2 ? y : x;
    if (along % 4 !== 2 || !outside(x, y, turn) || tall(x, y)) continue;
    p.put('window', x, y, turn);
  }
  const art = ['medieval', 'castle'].includes(o.era) ? 'banner' : 'picture';
  for (let n = 0; n < Math.max(4, (room.w + room.h) / 6); n++) p.against(o, room, art);
}

// What every kind must have: [any of these pieces or spots, how many].
const NEEDS = {
  military: {
    'Military Supply Room': [[['fieldcase'], 2], [['kitrack'], 3], [['workbench'], 1]],
    'Command HQ': [[['opsdisplay'], 1], [['maptable'], 1], [['console'], 2], [['meeting'], 1]],
    'Missile Launch Facility': [[['silo'], 1], [['console'], 1], [['generator'], 1]],
    'Military Hospital': [[['hospitalbed'], 4], [['medcart'], 2], [['patient'], 2]],
  },
  'Bijou Theater': [[['counter'], 2], [['keeper'], 1], [['cinemaseat'], 4], [['moviescreen'], 1]],
  'Maple Books': [[['counter'], 1], [['bookcase'], 2], [['keeper'], 1]],
  'Gun Range': [[['counter'], 1], [['rack'], 1], [['lane'], 5], [['target'], 5], [['shooter'], 2], [['keeper'], 1]],
  shop: [[['counter'], 1], [['shelf', 'rack', 'machine', 'arcade', 'cratestack', 'fridge', 'clotheswall'], 2], [['display', 'clothesrack', 'roundrack', 'foldtable'], 1], [['keeper'], 1]],
  restaurant: [[['bar'], 1], [['table', 'longtable', 'lowtable'], 5], [['stove'], 1], [['keeper'], 1]],
  home: [[['bed', 'bigbed'], 1]],
  hotel: [[['sofa', 'armchair', 'bed', 'bigbed'], 2]],
  office: [[['desk'], 4], [['meeting', 'longtable'], 1], [['boss'], 1]],
  library: [[['bookcase'], 6], [['customer'], 2]],
  lab: [[['labbench'], 4], [['fumehood'], 1], [['worker'], 3]],
  prison: [[['bunk'], 3], [['guard'], 1], [['desk'], 1], [['prisoner'], 3]],
  dungeon: [[['chest'], 1], [['loot'], 1]],
  sewer: [[['valve'], 1], [['boss'], 1]],
  cave: [[['chest'], 1], [['campfire'], 1]],
  factory: [[['conveyor', 'press', 'vat', 'boiler', 'lathe', 'generator'], 4], [['worker'], 2], [['desk'], 1]],
};

// Player starts, the way the town lists them: player 1 at the way in, and each after that as far as possible from the
// ones before, so the first N are well spread for any number of players. Far means on foot, but nobody starts just behind a wall. No dice, so it never moves a seed's map.
function starts(p, open, n) {
  const W = p.W, area = W * p.H, passable = new Uint8Array(area);
  for (let y = 0; y < p.H; y++) for (let x = 0; x < W; x++) passable[y * W + x] = walkable.has(p.tiles[y][x]);
  for (const e of p.exits) passable[e.y * W + e.x] = 0; // all other edge squares are walls
  const steps = new Int32Array(area), line = new Int32Array(area), offsets = [W, 1, -W, -1];
  const gap = new Float64Array(open.length).fill(Infinity), out = [];
  for (let next = p.start; ;) {
    out.push([next.x, next.y]); if (out.length === n) return out;
    steps.fill(-1);
    line[0] = next.y * W + next.x; steps[line[0]] = 0;
    for (let k = 0, end = 1; k < end; k++) for (const offset of offsets) {
      const m = line[k] + offset;
      if (passable[m] && steps[m] < 0) { steps[m] = steps[line[k]] + 1; line[end++] = m; }
    }
    // Ties go to the first square in the original flood order.
    let best = 0;
    for (let i = 0; i < open.length; i++) {
      const c = open[i];
      gap[i] = Math.min(gap[i], steps[c.y * W + c.x], 2 * Math.hypot(c.x - next.x, c.y - next.y));
      if (gap[i] > gap[best]) best = i;
    }
    next = open[best];
  }
}

// Everything wrong with a finished plan; empty means it is good to use.
function faults(p, o) {
  const bad = [], seen = p.reach(), near = q => { for (let y = q.y; y < q.y + (q.h || 1); y++) for (let x = q.x; x < q.x + (q.w || 1); x++) if (seen.has(y * p.W + x) || DIRS.some(([i, j]) => seen.has((y + j) * p.W + x + i))) return true; return false; };
  p.tiles.forEach((row, y) => row.forEach((v, x) => { if (walkable.has(v) && !seen.has(y * p.W + x)) bad.push(`cut off ${x},${y}`); }));
  const needs = o.kind === 'military' ? NEEDS.military[o.name] : byName(NEEDS, o) || NEEDS[o.kind];
  for (let [names, count] of needs) {
    if (o.kind === 'restaurant' && o.size === 'small') count = Math.min(count, 2);
    const have = [...p.props.filter(q => names.includes(q.piece)), ...p.spots.filter(s => names.includes(s.type))];
    if (have.filter(near).length < count) bad.push(`only ${have.length} ${names[0]}`);
  }
  for (const e of p.exits) if (p.view(e.stand.x, e.stand.y, e.stand.turn) < 4) bad.push(`view from ${e.to}`);
  const want = [o.level === 0 && 'out', o.level > 0 && o.level - 1, o.level < o.levels - 1 && o.level + 1].filter(v => v !== false);
  for (const to of want) if (!p.exits.some(e => e.to === to)) bad.push(`no way to ${to}`);
  if (o.kind === 'home' && o.level === 0 && !p.props.some(z => z.piece === 'stove')) bad.push('no stove');
  if (o.kind === 'home' && o.level === 0 && !p.props.some(z => ['table', 'lowtable'].includes(z.piece))) bad.push('no table');
  if (o.kind === 'hotel' && o.level === 0 && !p.props.some(z => z.piece === 'reception')) bad.push('no desk');
  if (o.kind === 'hotel' && o.level > 0 && p.guest < 4) bad.push('too few rooms');
  if (['office', 'library', 'lab'].includes(o.kind) && o.level === 0 && !p.props.some(z => z.piece === 'reception')) bad.push('no reception');
  if (o.kind === 'dungeon' && o.level === o.levels - 1 && !p.spots.some(z => z.type === 'boss')) bad.push('no boss');
  return bad;
}

// Other makes of the same furniture, each as big and as tall as what it replaces. Swapped in once a floor is settled, so a
// seed keeps its rooms, its walls and where everyone stands. One make to a room; a shop mixes them.
const COSY = { sofa: ['sofa', 'couch'], armchair: ['armchair', 'recliner', 'wingchair'], bigbed: ['bigbed', 'canopybed', 'platformbed', 'brassbed'], bed: ['bed', 'ironbed'], chest: ['nightstand'] };
const MAKES = {
  home: COSY, hotel: COSY, office: { sofa: COSY.sofa }, library: { armchair: COSY.armchair, sofa: COSY.sofa },
  'guest room': { ...COSY, desk: ['desk', 'dresser'] }, study: { ...COSY, desk: ['execdesk'] }, 'private office': { desk: ['execdesk'], armchair: COSY.armchair },
  'open office': { desk: ['desk', 'cubicle', 'cubicle', 'standdesk'] }, 'server room': { machine: ['serverrack'] },
  'test chamber': { machine: ['machine', 'teslacoil', 'roboarm'], console: ['console', 'cryopod', 'generator'] }, 'specimen store': { crate: ['hazdrum'] },
  Mall: { shelf: ['clotheswall', 'clotheswall', 'shelf'], display: ['foldtable', 'roundrack', 'display'] },
};
const LATE = ['fifties', 'seventies', 'nineties', 'modern', 'future'], MADE = { // when each was made; the rest suit any time but feudal Japan, which has furniture of its own
  recliner: LATE, platformbed: LATE, canopybed: ['castle', 'medieval', 'victorian'], ironbed: ['west', 'victorian', 'fifties'], brassbed: ['west', 'victorian', 'fifties'], nightstand: ['west', 'victorian', ...LATE], dresser: ['west', 'victorian', ...LATE],
  cubicle: ['seventies', 'nineties', 'modern'], standdesk: ['modern', 'future'], serverrack: LATE, hazdrum: LATE, teslacoil: LATE, roboarm: ['nineties', 'modern', 'future'], cryopod: ['nineties', 'future'], generator: LATE,
};
function refit(p, o, d) {
  const chosen = {};
  for (const q of p.props) {
    const n = p.rooms.findIndex(r => q.x >= r.x && q.x < r.x + r.w && q.y >= r.y && q.y < r.y + r.h), makes = byName(MAKES, o) || MAKES[p.rooms[n]?.type] || MAKES[o.kind];
    const list = makes?.[q.piece]?.filter(v => v === q.piece || (MADE[v] ? MADE[v].includes(o.era) : o.era !== 'japan'));
    if (list?.length) q.piece = o.kind === 'shop' ? d.pick(list) : chosen[`${n} ${q.piece}`] ||= d.pick(list);
  }
}

const UNDERGROUND = ['prison', 'dungeon', 'sewer', 'cave'];
const known = (value, list) => { if (list.includes(value)) return value; if (value) console.warn(`interior: there is no "${value}"; use one of ${list.join(', ')}`); };
// A whole number, from a number or from any text such as 'door-12'.
const whole = seed => Number.isSafeInteger(Math.trunc(+seed)) && seed !== '' ? Math.trunc(+seed) : Math.floor(dice(seed).rand() * 1e9);

// kind, era, size and name (Blacksmith, Diner...) are optional: the seed picks what is left out.
// The town's own names for its drawn eras: comic, comicmedieval, comicfuture, cel (its 1980s cartoon, the same city as comic) and toon.
const drawnEra = era => /^comic/.test(era) ? [era.slice(5) || 'seventies', 'comic'] : era === 'cel' ? ['seventies', 'cel'] : era === 'toon' ? ['modern', 'toon'] : null;
const STANDING = ['enemy', 'guard', 'keeper', 'shooter'];
// Reserve spots and place players in the original order. Retry a crowded layout
// if it cannot fit everyone on distinct, reachable squares.
function placePlayers(p, kind, size, reached, all) {
  // Whoever stands, and loot outside a chest, moves off boulders, tables and stairs to the nearest open floor. Chairs and beds keep their spots.
  const W = p.W, key = c => c.y * W + c.x;
  const standing = s => STANDING.includes(s.type) || (s.type === 'boss' && UNDERGROUND.includes(kind));
  const stairs = new Set(), chests = new Set();
  for (const q of p.props) {
    if (q.piece === 'chest') chests.add(key(q));
    if (q.piece === 'stairsup' || q.piece === 'stairsdown')
      for (let y = q.y; y < q.y + q.h; y++) for (let x = q.x; x < q.x + q.w; x++) stairs.add(y * W + x);
  }
  const free = c => reached.has(key(c)) && p.at(c.x, c.y) !== t.DOOR && !stairs.has(key(c));
  const clear = all.filter(c => p.at(c.x, c.y) === t.FLOOR && free(c) && !p.exits.some(e => e.x === c.x && e.y === c.y));
  const move = (s, taken) => {
    let best, distance = Infinity;
    for (const c of clear) {
      if (taken.has(key(c)) || key(c) === key(p.start)) continue;
      const d = Math.hypot(c.x - s.x, c.y - s.y);
      if (d < distance) { distance = d; best = c; }
    }
    if (!best) return false;
    s.x = best.x; s.y = best.y;
    return true;
  };
  for (const s of p.spots) if ((standing(s) || (s.type === 'loot' && !chests.has(key(s)))) && !free(s)) {
    if (!move(s, new Set(p.spots.map(key)))) return null;
  }
  // Players stand on open floor: not in a doorway, on furniture, or where someone else is.
  const taken = new Set(p.spots.map(key));
  for (const q of p.props) if (!['flat', 'wall', 'ceiling'].includes(PIECES[q.piece][2])) for (let y = q.y; y < q.y + q.h; y++) for (let x = q.x; x < q.x + q.w; x++) taken.add(y * W + x);
  const open = clear.filter(c => !taken.has(key(c)) && key(c) !== key(p.start));
  if (open.length < PLAYERS[size] - 1) return null;
  const players = starts(p, open, PLAYERS[size]);

  // Leave the boss in place and move any extra occupants, without rolling
  // more dice or displacing a player. Beds and chests are already solid.
  for (const [s, prop] of p.anchors) { s.x = prop.x; s.y = prop.y; }
  const occupied = new Set(players.map(([x, y]) => y * W + x));
  const reserved = new Set([...occupied, ...p.spots.map(key)]);
  for (const s of p.spots) {
    if (occupied.has(key(s)) && (standing(s) || s.type === 'loot')) {
      if (!move(s, reserved)) return null;
      reserved.add(key(s));
    }
    occupied.add(key(s));
  }
  return players;
}

function releasedPlayers(p, kind, size, reached, all) {
  const W = p.W;
  const on = (s, names) => p.props.some(q => names.includes(q.piece) && s.x >= q.x && s.x < q.x + q.w && s.y >= q.y && s.y < q.y + q.h);
  const free = new Set(all.filter(c => p.at(c.x, c.y) !== t.DOOR && !on(c, ['stairsup', 'stairsdown'])).map(c => c.y * W + c.x));
  const clear = all.filter(c => p.at(c.x, c.y) === t.FLOOR && free.has(c.y * W + c.x) && !p.exits.some(e => e.x === c.x && e.y === c.y));
  for (const s of p.spots) if ((STANDING.includes(s.type) || (s.type === 'boss' && UNDERGROUND.includes(kind)) || (s.type === 'loot' && !on(s, ['chest']))) && !free.has(s.y * W + s.x)) {
    const taken = new Set(p.spots.map(q => q.y * W + q.x)), to = clear.filter(c => !taken.has(c.y * W + c.x)).reduce((a, c) => Math.hypot(c.x - s.x, c.y - s.y) < Math.hypot(a.x - s.x, a.y - s.y) ? c : a);
    s.x = to.x; s.y = to.y;
  }
  const taken = new Set(p.spots.map(s => s.y * W + s.x));
  for (const q of p.props) if (!['flat', 'wall', 'ceiling'].includes(PIECES[q.piece][2])) for (let y = q.y; y < q.y + q.h; y++) for (let x = q.x; x < q.x + q.w; x++) taken.add(y * W + x);
  return starts(p, clear.filter(c => !taken.has(c.y * W + c.x)), PLAYERS[size]);
}

function interior({ kind, era, size, seed = 1, level = 0, name, art, rooms, floors, tidy } = {}) {
  seed = whole(seed);
  if (drawnEra(era)) [era, art] = drawnEra(era);
  art = known(art, ARTS); // Drawing never changes the layout.
  const top = dice(seed, 'place'); // anything not asked for is picked from the seed
  const works = !era || Object.hasOwn(NAMES.factory, era), plant = works && Object.values(NAMES.factory).flat().includes(name); // there were no factories in the older eras
  const sold = Object.keys(NAMES).filter(k => k !== 'factory' && Object.values(NAMES[k]).flat().includes(trade(era, name))); // a name alone is enough to say what kind of place it is
  // Keep existing random seeds stable unless the caller specifically requests a modern place.
  kind = known(kind, KINDS) || (plant ? 'factory' : top.pick(sold.length ? sold : KINDS.filter(k => k === 'military' ? era === 'modern' : k !== 'factory' || (works && !name))));
  if (kind === 'military') era = 'modern';
  const all = kind === 'factory' ? ERA_LIST.filter(e => NAMES.factory[e]) : ERA_LIST, eras = all.filter(e => NAMES[kind]?.[e]?.includes(name)); // a named place belongs to its own eras
  era = known(era, all) || top.pick(eras.length ? eras : all);
  size = known(size, SIZE_LIST) || (kind === 'prison' && era === 'west' ? 'small' : top.pick(SIZE_LIST)); // a frontier jail is a small one
  if (era === 'mainstreet') art ||= 'comic';
  const base = period(era), b = dice(seed, kind, base, size), names = NAMES[kind]?.[era];
  if (!name && kind === 'shop') { // the last in each list is the clothing store. It came later and has dice of its own, so other shops stay what they were
    name = b.pick(names.slice(0, -1)); if (dice(seed, base, size, 'clothes').int(1, names.length) === 1) name = names.at(-1);
  }
  name ||= names ? b.pick(names) : kind[0].toUpperCase() + kind.slice(1);
  const [, , , , low = 1, high = 1] = SIZES[kind][size], levels = floors ?? b.int(low, high);
  if (floors !== undefined && (kind !== 'dungeon' || !Number.isInteger(floors) || floors < 1 || floors > 5))
    throw Error('Choose 1 to 5 dungeon floors');
  const maxRooms = { small: 7, medium: 12, large: 22 }[size];
  if (rooms !== undefined && (kind !== 'dungeon' || !Number.isInteger(rooms) || rooms < 5 || rooms > maxRooms))
    throw Error(`Choose 5 to ${maxRooms} built rooms for a ${size} dungeon`);
  level = Math.max(0, Math.min(levels - 1, Math.trunc(+level) || 0));
  for (let attempt = 0; attempt < 200; attempt++) {
    // o.b gives the same answers on every floor (building size, stairs); the rest differ per floor.
    const o = { ...dice(seed, kind, base, size, level, attempt), b: dice(seed, kind, base, size, 'building', attempt >> 4), kind, rooms, tidy, era: base, mainstreet: era === 'mainstreet', size, name: trade(era, name), level, levels };
    if (kind === 'military' && !names.includes(o.name)) o.name = 'Command HQ'; // custom labels use the HQ layout
    const p = (byName(LAYOUTS, o) || LAYOUTS[kind])(o);
    if (!p || !p.start || faults(p, o).length) continue;
    light(p, o, UNDERGROUND.includes(kind));
    if (kind === 'prison') light(p, o, false);
    refit(p, o, dice(seed, level, 'makes'));
    const W = p.W, near = (from, n) => { // the first n squares walking out from a point
      const seen = new Set([from.y * W + from.x]), line = [[from.x, from.y]], stands = () => line.filter(([x, y]) => p.at(x, y) !== t.DOOR);
      for (let i = 0; i < line.length && stands().length < n; i++) for (const [a, c] of DIRS) { const x = line[i][0] + a, y = line[i][1] + c; if (walkable.has(p.at(x, y)) && !p.exits.some(e => e.x === x && e.y === y) && !seen.has(y * W + x)) { seen.add(y * W + x); line.push([x, y]); } }
      return stands().slice(0, n);
    };
    // Check the finished dungeon, including floor lamps. Each room must be reachable beyond
    // its threshold from the actual start, without stepping through another floor's exit.
    const reached = p.reach();
    if (p.roomTargets && !p.roomTargets.every(reached.has)) continue;
    const all = reached.line.map(n => ({ x: n % W, y: Math.floor(n / W) })), far = all.filter(c => p.at(c.x, c.y) === t.FLOOR && !p.exits.some(e => e.x === c.x && e.y === c.y)).reduce((a, c) => Math.hypot(c.x - p.start.x, c.y - p.start.y) > Math.hypot(a.x - p.start.x, a.y - p.start.y) ? c : a, p.start);
    const players = (tidy ? placePlayers : releasedPlayers)(p, kind, size, reached, all);
    if (!players) continue;
    return { seed, era, kind, size, name, level, levels, attempt, underground: UNDERGROUND.includes(kind), width: W, height: p.H, tiles: p.tiles, buildings: [], rooms: p.rooms, props: p.props, exits: p.exits, spots: p.spots, start: p.start,
      spawns: { A: near(p.start, 4), B: near(far, 4) }, players, ...(p.deck && { deck: p.deck }), ...(ARTS.indexOf(art) > 0 && { art }) };
  }
  throw new Error(`no layout for ${kind}/${era}/${seed}/${level}`);
}

// Whether two people see each other: each is [x, y], or [x, y, true] on the deck. On one level this is the town's lineOfSight. Between levels
// the line slopes: walls stop it, so does tall furniture in its way, and so does the deck itself where the line passes through its floor.
const EYES = 1.3, TALL = 2.4;
function sees(map, a, b) {
  const { deck, width, height } = map;
  if ((a[2] || b[2]) && !deck) return false;
  for (const [x, y] of [a, b]) if (!Number.isFinite(x) || !Number.isFinite(y) || x < 0 || x >= width || y < 0 || y >= height) return false;
  // Use the containing squares, including with older town copies that expect integers.
  if (!Number.isInteger(a[0]) || !Number.isInteger(a[1])) a = [Math.floor(a[0]), Math.floor(a[1]), a[2]];
  if (!Number.isInteger(b[0]) || !Number.isInteger(b[1])) b = [Math.floor(b[0]), Math.floor(b[1]), b[2]];
  if (!!a[2] === !!b[2]) return sight(a[2] ? { tiles: deck.tiles, width, height } : map, a[0], a[1], b[0], b[1]);
  const [up, low] = a[2] ? [a, b] : [b, a], dx = low[0] - up[0], dy = low[1] - up[1], steps = Math.ceil(Math.hypot(dx, dy) * 4);
  for (let n = 1; n < steps; n++) {
    const f = n / steps, h = deck.height * (1 - f) + EYES, x = Math.floor(up[0] + 0.5 + dx * f), y = Math.floor(up[1] + 0.5 + dy * f), above = h > deck.height, v = (above ? deck : map).tiles[y][x];
    if (v === t.WALL || (!above && v === t.DOOR) || (v === t.TREE && h - (above ? deck.height : 0) < TALL && !(x === low[0] && y === low[1]))) return false;
    if (above && h - deck.height / steps <= deck.height && ![t.WALL, t.FENCE].includes(v)) return false; // here it goes through the floor
  }
  return steps > 0;
}

// The renderer and game metadata use the same door kinds and wall direction.
function doorFrame(map, x, y) {
  const out = map.exits.some(e => e.x === x && e.y === y && e.to === 'out');
  const bars = DIRS.some(([i, j]) => map.tiles[y + j]?.[x + i] === t.FENCE);
  const wide = [map.tiles[y][x - 1], map.tiles[y][x + 1]].every(v => v === t.WALL || v === t.FENCE || v === t.DOOR);
  return { kind: out ? 'out' : bars ? 'bars' : 'plain', axis: wide ? 'x' : 'y' };
}

const api = { interior, dice, sees, doorFrame, litFrom, PIECES, NAMES, KINDS, ERAS: ERA_LIST, SIZES: SIZE_LIST, ARTS, drawnEra, period, trade, DIRS };
const townRules = { T: t, WALKABLE: walkable };
const { path, navigation, bundle, journey, design, closed, interact } = (({ DIRS, PIECES, doorFrame, interior, dice }, { T, WALKABLE }) => {
  // Each layer occupies one contiguous range. Only a real flight joins the two.
  function board(map, blocked, all = false) {
    const { width: w, height: h, deck } = map, area = w * h, count = deck ? area * 2 : area;
    const key = (x, y, up = false) => x + y * w + (up ? area : 0);
    const point = n => n >= area ? [n % w, Math.floor((n - area) / w), true] : [n % w, Math.floor(n / w)];
    const cell = p => {
      if (!Array.isArray(p) || p.length > 3) return -1;
      const [x, y, up = false] = p;
      if (typeof up !== 'boolean' || !Number.isInteger(x) || !Number.isInteger(y) || x < 0 || y < 0 || x >= w || y >= h || (up && !deck)) return -1;
      return key(x, y, up);
    };
    const ends = new Set(map.exits.map(e => key(e.x, e.y))), flights = new Map(), stairs = [];
    const gates = new Set();
    if (!all) for (const e of map.events || []) if (isGate(e)) gates.add(key(e.x, e.y));
    const open = n => {
      if (n < 0 || n >= count || gates.has(n)) return false;
      const up = n >= area, x = n % w, y = Math.floor((n % area) / w);
      return WALKABLE.has((up ? deck : map).tiles[y][x]) && !blocked?.(x, y, up);
    };
    for (const s of deck?.stairs || []) {
      const [i, j] = DIRS[s.turn], lanes = [];
      for (let k = 0; k < (i ? s.h : s.w); k++) {
        const dx = Math.abs(j) * k, dy = Math.abs(i) * k;
        const foot = [s.foot.x + dx, s.foot.y + dy], head = [s.head.x + dx, s.head.y + dy, true];
        const a = cell(foot), b = cell(head);
        if (!open(a) || !open(b)) continue;
        for (const [from, to] of [[a, b], [b, a]]) {
          if (!flights.has(from)) flights.set(from, []);
          flights.get(from).push(to);
        }
        lanes.push({ foot, head });
      }
      stairs.push({ ...s, foot: { ...s.foot }, head: { ...s.head }, lanes });
    }
    function neighbours(n, visit) {
      const x = n % w, y = Math.floor((n % area) / w);
      if (y + 1 < h) visit(n + w);
      if (x + 1 < w) visit(n + 1);
      if (y) visit(n - w);
      if (x) visit(n - 1);
    }
    // Exits are destinations. Walking across one would change the floor.
    function search(start, goal = -1) {
      const previous = new Int32Array(count).fill(-1), distance = new Int32Array(count).fill(-1);
      const queue = new Int32Array(count);
      let end = 0, current = start;
      function visit(n) {
        if (distance[n] !== -1 || !open(n)) return;
        previous[n] = current;
        distance[n] = distance[current] + 1;
        queue[end++] = n;
      }
      if (open(start)) {
        distance[start] = 0;
        queue[end++] = start;
      }
      for (let k = 0; k < end; k++) {
        current = queue[k];
        if (current === goal) break;
        if (current !== start && ends.has(current)) continue;
        neighbours(current, visit);
        flights.get(current)?.forEach(visit);
      }
      return { previous, distance };
    }
    return { count, key, point, cell, open, ends, stairs, neighbours, search };
  }

  // Shortest four-way route including both endpoints. A flight costs one move.
  function path(map, from, to, { blocked } = {}) {
    const b = board(map, blocked), start = b.cell(from), goal = b.cell(to);
    if (start < 0 || goal < 0 || !b.open(goal)) return null;
    const { previous, distance } = b.search(start, goal);
    if (distance[goal] < 0) return null;
    const route = [];
    for (let n = goal; ; n = previous[n]) {
      route.push(b.point(n));
      if (n === start) return route.reverse();
    }
  }

  // A named rectangle may overlap another, contain walls or have separate
  // walkable parts. Flood those parts individually, including unnamed passages.
  function navigation(map) {
    const { count, key, point, cell, open, ends, stairs, neighbours, search } = board(map, null, true);
    const { distance } = search(key(map.start.x, map.start.y));
    const id = (type, q, up = false) => [map.level, up ? 'deck' : 'floor', type, q.x, q.y].join('/');
    const owner = new Int32Array(count).fill(-1), areas = [], at = new Array(count);
    const rooms = map.rooms.map((r, index) => {
      for (let y = r.y; y < r.y + r.h; y++) for (let x = r.x; x < r.x + r.w; x++) {
        const n = key(x, y), other = map.rooms[owner[n]];
        if (!other || r.w * r.h < other.w * other.h) owner[n] = index;
      }
      return { ...r, id: id('room', r) + '/' + r.w + 'x' + r.h, areas: [], distance: null };
    });
    const doors = [], doorAt = new Map();
    map.tiles.forEach((row, y) => row.forEach((v, x) => {
      if (v !== T.DOOR) return;
      const door = { id: id('door', { x, y }), x, y, ...doorFrame(map, x, y), areas: [] };
      if (map.events) door.closed = closed(map, x, y);
      doors.push(door);
      doorAt.set(key(x, y), door);
    }));
    // A door gets its own node. Games can lock it by excluding that node.
    for (let n = 0; n < count; n++) {
      if (at[n] || !open(n) || ends.has(n)) continue;
      const [x, y, up = false] = point(n), door = doorAt.get(n);
      const room = !door && rooms[owner[n]];
      const area = { id: id('area', { x, y }, up), room: room?.id || null, door: door?.id || null,
        up, entry: null, distance: null, links: [] };
      at[n] = area;
      areas.push(area);
      const line = [n];
      for (const m of line) {
        if (distance[m] >= 0 && (area.distance === null || distance[m] < area.distance)) {
          area.entry = point(m);
          area.distance = distance[m];
        }
        if (!door) neighbours(m, next => {
          if (at[next] || owner[next] !== owner[n] || doorAt.has(next) || ends.has(next) || !open(next)) return;
          at[next] = area;
          line.push(next);
        });
      }
      if (room) {
        room.areas.push(area.id);
        if (area.distance !== null && (room.distance === null || room.distance > area.distance)) room.distance = area.distance;
      }
    }
    const link = (a, b) => { if (a && b && a !== b && !a.links.includes(b.id)) a.links.push(b.id); };
    at.forEach((area, n) => neighbours(n, m => link(area, at[m])));
    for (const [n, door] of doorAt) {
      neighbours(n, m => { if (at[m] && !door.areas.includes(at[m].id)) door.areas.push(at[m].id); });
    }
    for (const s of stairs) {
      s.id = id('flight', s);
      for (const { foot, head } of s.lanes) {
        const a = at[cell(foot)], b = at[cell(head)];
        link(a, b); link(b, a);
      }
    }
    const exits = map.exits.map(e => ({ ...e, stand: { ...e.stand }, id: id('exit', e), area: at[key(e.stand.x, e.stand.y)]?.id || null,
      door: doorAt.get(key(e.x, e.y))?.id || null }));
    const props = [], spots = [];
    for (const layer of [map, map.deck]) {
      if (!layer) continue;
      const up = layer !== map, solid = new Map();
      for (const q of layer.props) {
        const type = PIECES[q.piece][2], approaches = new Set();
        const prop = { ...q, id: id('prop', q, up) + '/' + q.piece + '/' + q.turn, up, class: type, approaches: [] };
        const add = n => { if (at[n] && distance[n] >= 0) approaches.add(n); };
        for (let y = q.y; y < q.y + q.h; y++) for (let x = q.x; x < q.x + q.w; x++) {
          const n = key(x, y, up);
          if (type === 'low' || type === 'tall' || type === 'stairs') solid.set(n, prop);
          if (at[n]) add(n);
          else neighbours(n, add);
        }
        prop.approaches = [...approaches].sort((a, b) => distance[a] - distance[b]).map(point);
        props.push(prop);
      }
      for (const s of layer.spots) {
        const n = key(s.x, s.y, up), prop = solid.get(n);
        const target = at[n] && distance[n] >= 0 ? point(n) : prop?.approaches[0] || null;
        spots.push({ ...s, id: id('spot', s, up) + '/' + s.type, up, prop: prop?.id || null,
          room: rooms[owner[n]]?.id || null, target, distance: target ? distance[cell(target)] : null });
      }
    }
    return { version: 1, rooms, areas, doors, exits, stairs, props, spots };
  }
  // Each generated place has one pair of stairs between consecutive floors.
  // Taking a detour to another floor can only return through the same pair.
  function journey(game, from, to, { blocked } = {}) {
    const locate = p => Array.isArray(p) && Number.isInteger(p[0]) && game.floors.find(f => f.level === p[0]);
    let floor = locate(from);
    const goal = locate(to);
    if (!floor || !goal) return null;
    const route = [], step = Math.sign(goal.level - floor.level);
    let start = from.slice(1);
    for (;;) {
      const here = floor.level, next = here + step;
      const exit = floor !== goal && floor.exits.find(e => e.to === next);
      if (floor !== goal && !exit) return null;
      const segment = path(floor, start, exit ? [exit.x, exit.y] : to.slice(1),
        { blocked: blocked && ((...p) => blocked(...p, here)) });
      if (!segment) return null;
      for (const p of segment) route.push([here, ...p]);
      if (!exit) return route;
      floor = game.floors.find(f => f.level === next);
      const arrival = floor?.exits.find(e => e.to === here)?.stand;
      if (!arrival) return null;
      start = [arrival.x, arrival.y];
    }
  }

  // Rotate a newly generated building a quarter turn clockwise. Turn 0 faces down.
  function rotate(map) {
    const { width: w, height: h } = map;
    const grid = rows => Array.from({ length: w }, (_, y) => Array.from({ length: h }, (_, x) => rows[h - x - 1][y]));
    const spin = q => {
      [q.x, q.y] = [h - q.y - (q.h || 1), q.x];
      if (q.w) [q.w, q.h] = [q.h, q.w];
      if (q.turn !== undefined) q.turn = (q.turn + 3) % 4;
    };
    for (const layer of [map, map.deck]) if (layer) {
      layer.tiles = grid(layer.tiles);
      for (const q of [...layer.props, ...layer.spots]) spin(q);
    }
    for (const s of map.deck?.stairs || []) {
      spin(s);
      // The canonical lane is always the leftmost or topmost.
      const [i, j] = DIRS[s.turn];
      s.foot = { x: s.x + (i > 0 ? s.w : i), y: s.y + (j > 0 ? s.h : j) };
      s.head = { x: s.x + (i < 0 ? s.w : -i), y: s.y + (j < 0 ? s.h : -j) };
    }
    for (const r of map.rooms) spin(r);
    for (const e of map.exits) spin(e);
    for (const p of new Set([map.start, ...map.exits.map(e => e.stand)])) spin(p);
    for (const p of new Set([...map.players, ...map.spawns.A, ...map.spawns.B])) [p[0], p[1]] = [h - p[1] - 1, p[0]];
    map.width = h; map.height = w;
  }

  function design(options = {}) {
    const map = interior(options);
    const { entrance = 'S', locks = 0, secret = false, traps = 0, enemies } = options;
    const turns = 'SWNE'.indexOf(entrance);
    if (turns < 0 || entrance.length !== 1 || (turns && ['cave', 'dungeon', 'sewer'].includes(map.kind))) throw Error('Choose a building for a compass entrance');
    for (let i = 0; i < turns; i++) rotate(map);
    if (!locks && !secret && !traps && enemies === undefined) return map;
    if (map.kind !== 'dungeon') throw Error('Choose Dungeon for encounter controls');
    for (const [n, limit] of [[locks, 12], [traps, 100], [enemies ?? 0, 100]])
      if (!Number.isInteger(n) || n < 0 || n > limit) throw Error('Encounter count out of range');
    const events = map.events = [], width = map.width, index = (x, y) => x + y * width;
    const reserved = new Set(map.players.map(([x, y]) => index(x, y)));
    for (const e of map.exits) for (const q of [e, e.stand]) reserved.add(index(q.x, q.y));
    for (const p of map.props) if (PIECES[p.piece][2] === 'stairs')
      for (let x = p.x; x < p.x + p.w; x++) for (let y = p.y; y < p.y + p.h; y++) reserved.add(index(x, y));
    if (enemies !== undefined) map.spots = map.spots.filter(s => s.type !== 'enemy');
    for (const s of map.spots) reserved.add(index(s.x, s.y));
    const random = dice(map.seed, map.level, 'adventure');
    // Hide every threshold of one optional room. Never hide the only way to the next floor.
    if (secret) {
      for (const r of random.shuffle(map.rooms)) {
        if (r.wild || ['entrance', 'stair hall', 'boss lair'].includes(r.type)) continue;
        const gates = [];
        for (const [i, j] of DIRS) for (let k = 0; k < (i ? r.h : r.w); k++) {
          const x = r.x + (i ? i > 0 ? r.w : -1 : k), y = r.y + (j ? j > 0 ? r.h : -1 : k);
          if (WALKABLE.has(map.tiles[y][x]) && WALKABLE.has(map.tiles[y - j][x - i])) gates.push({ type: 'secret', x, y });
        }
        if (!gates.length || gates.some(g => reserved.has(index(g.x, g.y)))) continue;
        const b = board(map, (x, y) => gates.some(g => g.x === x && g.y === y));
        const { distance } = b.search(b.cell(map.players[0]));
        if (map.exits.some(e => distance[index(e.x, e.y)] < 0)) continue;
        r.secret = true;
        for (const g of gates) { map.tiles[g.y][g.x] = T.DOOR; events.push(g); reserved.add(index(g.x, g.y)); }
        break;
      }
      if (!events.length) throw Error('No optional room to hide on this floor. Try a different seed.');
    }
    const doors = [], free = [];
    map.tiles.forEach((row, y) => row.forEach((v, x) => {
      if (reserved.has(index(x, y))) return;
      if (v === T.DOOR) doors.push({ x, y });
      if (v === T.FLOOR) free.push({ x, y });
    }));
    if (doors.length < locks) throw Error('Too few doors for that many locks');
    for (const q of random.shuffle(doors).slice(0, locks)) events.push({ type: 'lock', ...q });
    const b = board(map), { distance } = b.search(b.cell(map.players[0]));
    const pool = random.shuffle(free);
    if (locks) {
      const i = pool.findIndex(q => distance[index(q.x, q.y)] > 1);
      if (i < 0) throw Error('No reachable key location');
      events.push({ type: 'key', ...pool.splice(i, 1)[0] });
    }
    if (pool.length < traps + (enemies || 0)) throw Error('Too few free squares');
    for (let i = 0; i < traps; i++) events.push({ type: 'trap', ...pool.pop() });
    for (let i = 0; i < enemies; i++) map.spots.push({ type: 'enemy', ...pool.pop() });
    return map;
  }

  const isGate = e => !e.used && (e.type === 'lock' || e.type === 'secret');
  function closed(map, x, y) {
    return !!map.events?.some(e => isGate(e) && e.x === x && e.y === y);
  }
  // Pickups and traps fire on entry. Deliberate searches reveal adjacent secret doors.
  function interact(map, at, search = false) {
    if (!map.events || !Array.isArray(at) || at[2]) return null;
    const [x, y] = at;
    if (!Number.isInteger(x) || !Number.isInteger(y) || !WALKABLE.has(map.tiles[y]?.[x]) || closed(map, x, y)) return null;
    const event = map.events.find(e => !e.used && (search ?
      e.type === 'secret' && Math.abs(e.x - x) + Math.abs(e.y - y) === 1 :
      ['key', 'trap'].includes(e.type) && e.x === x && e.y === y));
    if (!event) return null;
    event.used = true;
    if (event.type === 'key') for (const e of map.events) if (e.type === 'lock') e.used = true;
    if (map.navigation) map.navigation = navigation(map);
    return event;
  }

  // Replay the original options on every floor. Filling in random choices from
  // the first result would change how many rolls the generator makes.
  function bundle(options = {}) {
    const floors = [];
    do {
      const floor = design({ ...options, level: floors.length });
      for (const k of ['surface', 'light']) if (options[k] !== undefined) floor[k] = options[k];
      floor.navigation = navigation(floor);
      floors.push(floor);
    } while (floors.length < floors[0].levels);
    return { format: 'indoors', version: 1, tileNames: Object.keys(T), floors };
  }
  return { path, navigation, bundle, journey, design, closed, interact };
})(api, townRules);
const { readGame } = (({ KINDS, SIZES, ERAS, ARTS, PIECES, NAMES, navigation, path }, { T, WALKABLE }, looks) => {
  const tiles = new Set([T.WALL, T.FLOOR, T.DOOR, T.COVER, T.TREE, T.FENCE, T.WATER, T.BRIDGE]);
  const int = (n, min, max) => Number.isInteger(n) && n >= min && n <= max;
  const word = v => typeof v === 'string' && v.length > 0 && v.length <= 256 && !Object.hasOwn(Object.prototype, v);
  function check(ok, why) { if (!ok) throw Error(why); }
  function list(a, max, name) {
    check(Array.isArray(a) && a.length <= max, 'Invalid ' + name);
    return a;
  }
  function validate(m) {
    const { width: w, height: h, level, levels, kind, era } = m;
    check(int(w, 3, 192) && int(h, 3, 192), 'Invalid dimensions');
    check(int(levels, 1, 16) && int(level, 0, levels - 1), 'Invalid floor number');
    check(KINDS.includes(kind) && ERAS.includes(era) && SIZES.includes(m.size) && word(m.name) &&
      Number.isFinite(m.seed) && (kind !== 'factory' || Object.hasOwn(NAMES.factory, era)), 'Invalid place');
    check((m.art === undefined || ARTS.includes(m.art)) &&
      [m.surface, m.light].every((s, i) => s === undefined || s === '' || (word(s) && Object.hasOwn(i ? looks.LAMPS : looks.SURFACES, s))), 'Invalid art, surface or light');
    const point = q => q && int(q.x, 0, w - 1) && int(q.y, 0, h - 1);
    const rect = q => point(q) && int(q.w, 1, w - q.x) && int(q.h, 1, h - q.y);
    const stand = q => point(q) && int(q.turn, 0, 3) && WALKABLE.has(m.tiles[q.y][q.x]);
    const shape = (q, piece) => {
      if (!rect(q) || !int(q.turn, 0, 3) || !word(piece) || !Object.hasOwn(PIECES, piece)) return false;
      const [a, b] = PIECES[piece];
      return piece === 'crane' || (q.w === (q.turn % 2 ? b : a) && q.h === (q.turn % 2 ? a : b));
    };
    for (const layer of [m, ...(m.deck ? [m.deck] : [])]) {
      check(list(layer.tiles, h, 'rows').length === h && layer.tiles.every((row, y) =>
        Array.isArray(row) && row.length === w && row.every((v, x) => tiles.has(v) &&
          (x && y && x < w - 1 && y < h - 1 || v === T.WALL || v === T.DOOR))), 'Invalid tiles or open map edge');
      const occupied = new Set();
      for (const q of list(layer.props, 5000, 'props')) {
        check(shape(q, q.piece), 'Unknown or invalid prop');
        const type = PIECES[q.piece][2];
        if (type !== 'low' && type !== 'tall') continue;
        for (let y = q.y; y < q.y + q.h; y++) for (let x = q.x; x < q.x + q.w; x++) {
          check(!occupied.has(x + y * w) && layer.tiles[y][x] === (type === 'low' ? T.COVER : T.TREE), 'Furniture and collision disagree');
          occupied.add(x + y * w);
        }
      }
      for (const q of list(layer.spots, 2048, 'spots')) check(point(q) && word(q.type), 'Invalid spot');
    }
    check(!m.deck || typeof m.deck === 'object', 'Invalid deck');
    if (m.deck) {
      check(kind === 'factory' && m.deck.height === 4, 'Invalid deck');
      const parts = m.props.filter(p => p.piece === 'catstairs');
      check(parts.length && list(m.deck.stairs, 32, 'flights').length === parts.length, 'Missing stair');
      for (const s of m.deck.stairs) {
        check(shape(s, 'catstairs') && point(s.foot) && point(s.head) &&
          parts.some(q => q.turn === s.turn && q.x === s.x && q.y === s.y), 'Invalid stair');
        const [a, b] = s.turn % 2 ? ['x', 'y'] : ['y', 'x'];
        const sign = s.turn < 2 ? 1 : -1;
        check(s.foot[b] === s[b] && s.head[b] === s[b] && s.foot[a] - s.head[a] === 6 * sign &&
          Math.min(s.foot[a], s.head[a]) === s[a] - 1, 'Invalid flight endpoints');
      }
    }
    let area = 0;
    for (const r of list(m.rooms, 512, 'rooms')) {
      check(rect(r) && word(r.type) && (area += r.w * r.h) <= 8 * w * h, 'Invalid room');
      if (r.wild) check(r.x && r.y && r.x + r.w < w && r.y + r.h < h, 'Cavern on edge');
    }
    check(stand(m.start), 'Invalid start');
    for (const group of [m.players, m.spawns?.A, m.spawns?.B]) {
      check(list(group, 16, 'starts').length, 'Missing starts');
      for (const p of group) check(Array.isArray(p) && p.length === 2 && point({ x: p[0], y: p[1] }) &&
        WALKABLE.has(m.tiles[p[1]][p[0]]), 'Invalid spawn');
    }
    check(m.start.x === m.players[0][0] && m.start.y === m.players[0][1], 'Player 1 must match start');
    const ways = new Set();
    for (const e of list(m.exits, 3, 'exits')) {
      check(point(e) && WALKABLE.has(m.tiles[e.y][e.x]) && stand(e.stand) &&
        Math.abs(e.stand.x - e.x) + Math.abs(e.stand.y - e.y) === 1 &&
        !ways.has(e.to) && (e.to === 'out' ? !level : int(e.to, 0, levels - 1) && Math.abs(e.to - level) === 1), 'Invalid exit');
      ways.add(e.to);
    }
    check(ways.has(level ? level - 1 : 'out') && (level === levels - 1 || ways.has(level + 1)), 'Missing return exit');
    const used = new Set();
    check(m.events === undefined || (kind === 'dungeon' && Array.isArray(m.events)), 'Invalid events');
    for (const e of list(m.events ?? [], 256, 'events')) {
      const gate = ['lock', 'secret'].includes(e.type);
      check(point(e) && (gate || ['trap', 'key'].includes(e.type)) && m.tiles[e.y][e.x] === (gate ? T.DOOR : T.FLOOR)
        && !used.has(e.x + w * e.y) && (e.used === undefined || typeof e.used === 'boolean'), 'Invalid interaction');
      used.add(e.x + w * e.y);
    }
    if (m.events?.some(e => e.type === 'lock' && !e.used))
      check(m.events.some(e => e.type === 'key' && !e.used && path(m, m.players[0], [e.x, e.y])), 'Locked floor has no reachable key');
    for (const e of m.exits) check(path({ ...m, events: m.events?.filter(e => e.type !== 'lock') }, m.players[0], [e.x, e.y]), 'Unreachable exit');
    delete m.navigation;
    delete m.tileNames;
    const nav = navigation(m);
    check(nav.exits.every(e => e.area) && nav.areas.every(a => a.entry) && nav.stairs.every(s => s.lanes.length === 2), 'Disconnected floor or stair');
    const ids = Object.values(nav).filter(Array.isArray).flat().map(q => q.id);
    check(ids.length === new Set(ids).size, 'Duplicate navigation ID');
    m.navigation = nav;
    return m;
  }
  function readGame(input) {
    const text = typeof input === 'string' ? input : JSON.stringify(input);
    check(text && text.length <= 16 * 1024 * 1024, 'Expected at most 16 MB of JSON');
    const data = JSON.parse(text, (k, v) => {
      check(!['__proto__', 'constructor', 'prototype'].includes(k), 'Reserved property');
      return v;
    });
    check(data && typeof data === 'object', 'Expected an interior or bundle');
    if (data.tileNames) check(JSON.stringify(data.tileNames) === JSON.stringify(Object.keys(T)), 'Different tile dictionary');
    const single = !('floors' in data) && !('format' in data) && !('version' in data);
    check(single || (data.format === 'indoors' && data.version === 1), 'Unsupported file version');
    const floors = (single ? [data] : list(data.floors, 16, 'floors')).map(validate);
    check(single || (floors.length && floors.every((f, i) => f.level === i && f.levels === floors.length &&
      ['kind', 'size', 'seed', 'era'].every(k => f[k] === floors[0][k]))), 'Incomplete or mixed bundle');
    return { single, floors };
  }
  return { readGame };
})({ ...api, navigation, path }, townRules,
  { SURFACES: {"lava":true,"stone":true,"sandstone":true,"canyon":true,"marble":true,"obsidian":true,"jade":true,"ice":true,"overgrown":true,"rusted":true,"derelict":true}, LAMPS: {"torch":true,"candle":true,"lantern":true,"paper":true,"gas":true,"bulb":true,"fluorescent":true,"worklight":true,"daylight":true,"moonlight":true,"neon":true,"lava":true,"crystal":true,"toxic":true,"arcane":true,"alarm":true} });
export { interior, sees, litFrom, PIECES, NAMES, KINDS, ERA_LIST, SIZE_LIST, ARTS, drawnEra, period, trade, DIRS,
  doorFrame, path, navigation, bundle, journey, design, closed, interact, readGame };
