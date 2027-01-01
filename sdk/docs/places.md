# Cities and interiors

Four samples are built with this page: `city-fps`, `city-tps`, `city-tactics` and `city-brawler`. Look in their `rules.js`, and for the jobs in `contracts.js`, `pager.js` and `quests.js`.

`places` builds a town from a seed, with something real behind each door: shops, bars, homes, hotels, offices, libraries, laboratories and jails.
It also builds army camps, harbors and factories, and puts ways down to a dungeon, a cave or a sewer. It has no screen, so a shooter, a tactics game and an RPG can share it.

## Look before you code

```sh
npx xcartridge maps ./map-table
python3 -m http.server 8080 --bind 127.0.0.1 --directory map-table
```

The map table is a page with every option on it. Look at a town from above, walk in it, open its doors, then press **Copy code**. Tune the
colours under **Look and feel** and press **Copy style**. The address holds all of it, so a link shows somebody else the same thing.

## A town

```js
import { makeRegion, checkRegion } from '@xcartridge/places'

const region = makeRegion({ seed: 5, era: 'west', setting: 'town' })
console.log(region.map.width, region.map.height)                         // => 144 104
console.log(region.doors.filter(d => !d.hatch && d.name !== 'House').map(d => d.name).sort().join(', ')) // => Bank, Blacksmith, Fire Hall, General Store, Jail, Saloon, Sheriff
console.log(region.doors.filter(d => d.hatch).map(d => d.name).join(', ')) // => Abandoned Mine, Cave
console.log(checkRegion(region).length)                                  // => 0
```

- **The same options always give the same town.** Save the options, not the map.
- **A square is about 1.2 m** on the street and inside. `region.town` is the plan the 3D view draws, in squares twice that size.
- **`checkRegion`** walks every street and every floor. Run it in a test for the seeds your game uses. It takes too long for a frame.

| Option | Choices |
| --- | --- |
| `era` | `medieval`, `castle`, `japan`, `west`, `victorian`, `fifties`, `nineties`, `modern`, `future`, and seven that are drawn: `mainstreet` (a cartoon town of the 1950s with thirty shops of its own), `comic` (a city of the 1970s in ink), `comicmedieval`, `comicjapan`, `comicfuture`, `cel` (that city as a cartoon of the 1980s) and `toon` (the modern town in soft, bright colours) |
| `setting` | `rural`, `town`, `downtown`, `city`, `harbor`, `industrial`, an army's `camp` or `base`, and maps for a fight: a long `street` or `alley`, the hall of a `factory`, a `battlefield`, a `forest` and a `jungle`. `openland` has nothing built on it |
| `size` | `small`, `standard`, `large`, `huge`, and for `openland` also `giant` and `vast` |
| `type` | `village`, `crossroads`, `walled` |
| `terrain` | `woodland`, `desert`, `jungle`, and for `openland` also `alien`: the ground and what grows there. Left out, it suits the era |
| `hills` | `plateaus`, `rolling`, `hilly`: the shape of `openland` |
| `bases` | `large` gives each start of `openland` more level ground to build on |
| `water` | `none`, `river`, `canals`, `lake`, `coast` |
| `condition` | `intact`, `wartorn`. Ruins have no door: you walk in from the street |
| `civic` | `auto`, or a list of `church`, `court`, `police`, `fire` |
| `flooding` | `dry`, `mixed`, `wet`: how many trenches of a battlefield have water in them |
| `warehouses` | `true` opens the large halls of an `industrial` district, to walk through |
| `stations` | `'kerb'` parks police cars and fire engines at paved streets too. Best for a new game. It changes the map of a seed, so leave it out of a game that is out |
| `vehicles` | 0 to 1, the share of parked vehicles, carts and barrels to keep |
| `under` | What is underground. `[]` for nothing |
| `inside` | A function that changes or locks what is behind a door |

Churches, fire stations and a few landmarks have no inside yet, so their `place` is null and the door is locked.

### Harbors, factories, camps and bases

These four have no homes. Their doors lead to what fits: offices, a fish market, a mess hall, an infirmary, an armory, a command room.
Factories open in the eras that have them: see [below](#factories). Barracks stay locked, because there is no such room yet. So do warehouses, unless you ask for [open halls](#open-halls).

```js
import { makeRegion, placeAt } from '@xcartridge/places'

const base = makeRegion({ seed: 7, era: 'modern', setting: 'base', terrain: 'desert' })
const hq = base.doors.find(d => d.name === 'HQ')
console.log(placeAt(base, hq.id).name)                                   // => Command HQ
console.log(base.town.military.motor)                                    // => true
```

- **Any era works.** A western harbor has sailing ships and barrels, a modern one has containers under cranes. An older camp has tents and
  hay targets, and its command room is an office of its time.
- **Army rooms** are a kind of place, `military`, and always modern. The name picks the room: `Military Supply Room`, `Command HQ`,
  `Missile Launch Facility` or `Military Hospital`. Put one anywhere with `withPlace`.
- **Containers, tanks and army trucks** are cover, like cars. `region.vehicles` lists the trucks.
- **Large modern and 1990s towns** also get a basketball court and a baseball field: `region.town.parks`.

### Factories

A factory is one tall hall with machines, shelves and crates to hide behind, low rooms at the back, and a catwalk that goes round above it.

```js
import { makeRegion, placeAt, enterPlace, floorAt, canSee, FACTORY_ERAS } from '@xcartridge/places'

console.log(FACTORY_ERAS.join())                                         // => victorian,comic,modern,fifties,nineties,future,comicfuture,toon,cel
const works = makeRegion({ seed: 5, era: 'modern', setting: 'industrial' })
const gate = works.doors.find(d => d.name === 'Foundry')
const hall = placeAt(works, gate.id), up = hall.deck.stairs[0]           // the catwalk, and one way up to it

let me = { x: up.foot.x + 1, y: up.foot.y + 0.5, z: 0 }                  // at the foot of the stairs, which are two squares wide
for (let i = 0; i < 60; i++) {
  const z = floorAt(hall, me.x, me.y + 0.1, me.z)                        // null when nobody can stand there
  if (z !== null) me = { x: me.x, y: me.y + 0.1, z }
}
console.log(me.z === hall.deck.height)                                   // => true
console.log(canSee(hall, me, { x: me.x, y: me.y, z: 0 }))                // => false
```

- **On one floor** the hall is a whole map without its catwalk, so a game that knows one floor needs nothing new. `city-tps` plays in factories that way.
- **`floorAt`** is all it takes to climb: it gives the height of the ground, of a step or of the catwalk. `deck.spots` has good places for a guard and for loot up there.
- **As a job,** `withPlace` takes the kind `factory`. In an era without factories it throws, and names the eras that have them.
- **As a map of its own,** `makeRegion({ era: 'nineties', setting: 'factory' })` is one large hall with a loading bay at each end that stands open, for two teams.
  `spawns` has a start for each. `region.map.deck` is its catwalk.

### Open halls

With `warehouses: true` the warehouses, workshops and foundries of an `industrial` district have no door and no loading. The street runs in
at one end and out at the other, past shelves or machines. The large ones have a catwalk.

```js
import { makeRegion, floorAt } from '@xcartridge/places'

const yard = makeRegion({ seed: 5, era: 'modern', setting: 'industrial', warehouses: true })
console.log(yard.town.buildings.filter(b => b.hall).length > 1)          // => true
const { head, w } = yard.map.deck.stairs[0]                              // the top of the stairs
console.log(floorAt(yard.map, head.x + w / 2, head.y + 0.5, 6) === yard.map.deck.height) // => true
```

- **From above** their roofs hide everybody. Give `createPlaceView` an `open` that is false for a building with a `hall`, and the roof is gone.
- **In a game that is out,** leave the option as it was. It changes where people can walk.

### Battlefields, forests and jungles

These three have ground that goes up and down, and no doors: you walk into all that stands there.

- **A `battlefield`** has two lines of trenches with one to three bunkers and watchtowers each, sandbags, wire, craters and ruins between them.
- **A `forest` and a `jungle`** have winding trails, three huts, two caves you walk right through, and water to go round.

```js
import { makeRegion, groundAt, floorAt, vault, walkWay } from '@xcartridge/places'

const field = makeRegion({ seed: 5, era: 'modern', setting: 'battlefield' })
const me = { x: 71.5, y: 76.5, z: groundAt(field.map, 71.5, 76.5) }
console.log(field.doors.length, me.z)                                    // => 0 0
console.log(floorAt(field.map, me.x, me.y - 0.5, me.z))                  // => null

const down = vault(field.map, me, 0, -1)                                 // a jump over the edge
console.log(down.z < -1.8, vault(field.map, down, 0, 1).z === 0)         // => true true
console.log(walkWay(field.map, field.start, down).length > 1)            // => true
```

- **Heights are in squares,** as everywhere. `groundAt` is the height of the ground, and `floorAt` follows it in small steps.
- **`floorAt` is null at the bank of a trench.** Offer a jump there with `vault`, which gives the spot on the other side, or null when there is
  no bank. Every trench also has ramps, so `walkWay` always finds a way on foot.
- **`canSee`** knows the hills. A trench hides whoever is in it from the field, but not from a tower.
- **`shooterMap`** hands the hills to the shooter rules as `slopes`. Nothing else changes for the game.
- **`flooding`** puts water in the trenches, and `waterAt` says how deep it is at a point, in squares. Slow down whoever wades in it.
- **With a camera that looks down,** use `open` as above, or the huts and bunkers hide who is inside.

### Open land

`openland` is a natural map with nothing built on it, for a strategy, survival or city-building game. It has hills, cliffs, groves of trees, rocks and
the water you ask for. On `alien` ground the trees are giant mushrooms, the rocks are crystals, and the water glows.

```js
import { makeRegion, playerStarts, canBuildAt, waterAt, TILE } from '@xcartridge/places'

const land = makeRegion({ seed: 5, setting: 'openland', hills: 'plateaus', terrain: 'alien', water: 'river' })
const [home, ...others] = playerStarts(land, land.start)                 // 8 starts, and 4 on a small map
console.log(land.doors.length, others.length)                            // => 0 7
console.log(canBuildAt(land, home.x, home.y, 6, 4))                      // => true
land.map.tiles[home.y][home.x] = TILE.WALL                               // what you build is yours to keep
console.log(canBuildAt(land, home.x, home.y, 6, 4))                      // => false
```

- **Every start** is flat and clear, has wood and stone close by, and can walk to all the others.
- **A `CLIFF`** is too steep to walk or build on, and you see over it from high enough. A `FORD` is shallow water you can walk through.
- **`TREE` and `RAMPART`** are single trees and rocks, so somebody can chop one down: see below.
- **The largest maps** are 288 by 208 squares (`giant`) and 408 by 294 (`vast`). Making a vast one takes about half a second.
- **`canSee` knows the land** and what `buildAt` put on it. What you write in `map.tiles` yourself is yours to check.

### Putting up buildings, one at a time

`buildAt` puts a building on open land, on a battlefield or on free grass in a town. It blocks the way and the view at once, and the 3D view draws it.

```js
import { makeRegion, canPlaceAt, buildAt, updateAt, builtAt, destroyAt, buildSize } from '@xcartridge/places'

const ask = { seed: 6, setting: 'openland', bases: 'large' }, land = makeRegion(ask), log = [], does = { buildAt, updateAt, destroyAt }
const order = (call, ...rest) => { const squares = does[call](land, ...rest); if (squares.length) log.push([call, ...rest]); return squares }

// The free spot nearest to the start.
const { x: sx, y: sy } = land.start, spots = []
for (let y = -28; y <= 28; y += 2) for (let x = -28; x <= 28; x += 2) if (canPlaceAt(land, sx + x, sy + y, 'barracks')) spots.push([sx + x, sy + y])
const [x, y] = spots.sort((a, b) => Math.hypot(a[0] - sx, a[1] - sy) - Math.hypot(b[0] - sx, b[1] - sy))[0]

order('buildAt', x, y, 'barracks', { team: 1, stage: 0 })                // a building site, which blocks the way already
order('updateAt', x, y, { stage: 1 })                                    // finished
const { kind, w, h, exit } = builtAt(land, x, y)
console.log(kind, w, h, ...buildSize('barracks', 1))                     // => barracks 14 8 8 14
console.log(exit.turn)                                                   // => 0
// Units come out at `exit`, and look down the map.
order('destroyAt', x, y, 'blast')                                        // a wreck to walk over
order('destroyAt', x, y, 'bulldoze')                                     // and the ground is as it was

const loaded = makeRegion(ask)                                           // after loading: the same options, then the same calls
for (const [call, ...rest] of log) does[call](loaded, ...rest)
console.log(JSON.stringify(loaded) === JSON.stringify(land))             // => true
```

| Kind | Squares | Good to know |
| --- | --- | --- |
| `barracks` | 14 x 8 | |
| `tent` | 6 x 8 | The smallest with a door |
| `command` | 12 x 10 | |
| `motorpool` | 16 x 16 | People can walk in its yard |
| `factory` | 16 x 12 | |
| `refinery` | 18 x 14 | People can walk between the tanks |
| `lab`, `power` | 12 x 12, 14 x 12 | |
| `keep` | 14 x 14 | The tallest, with four towers |
| `turret`, `tower` | 4 x 4, 6 x 6 | No door |
| `gate` | 8 x 2 | `updateAt(land, x, y, { open: true })` opens it |
| `wall`, `fence`, `sandbags` | 2 x 2 | One piece, or a line with `to: [x, y]`. The only ones that stand on a slope. People see over sandbags and through a fence |

- **`x, y` is the top left corner,** and goes to an even square. For a tap, take off half of `buildSize`.
- **`facing` is where the door is:** 0 down the map, 1 right, 2 up, 3 left, like every other turn here.
- **An empty list means that nothing happened.** Take the money only when squares came back.
- **`style`** is `old`, `modern` or `future`, and follows the era when you leave it out. `team` is one of 16 colours. `seed: 0` is the model players know at once, and
  any other number changes details, never the size.
- **Look first that nobody stands there.** The map does not know your people.
- **Show each change** with `await view.redraw(squares)`, and a blast with `await view.redraw(squares, true)`: then the building falls apart. Give `stage` four or
  five steps, not one in every frame.
- **`TOWN_SHAPES.buildable`** has all the kinds, for a menu. `land.town.placed` lists what stands, in squares twice the size.
- **Hit points, guns, money and what a building makes** are up to your game. A building has no inside.

### Blowing things up, and clearing the ground

`destroyAt` destroys what stands on a square of the street, in any setting, and keeps the region right: walls, doors, parked cars and catwalks.

```js
import { makeRegion, destroyAt, canBuildAt, enterPlace } from '@xcartridge/places'

const ask = { seed: 5, era: 'west', setting: 'town' }, region = makeRegion(ask), hits = []
const hit = (x, y, how) => { hits.push([x, y, how]); return destroyAt(region, x, y, how) }

const door = region.doors.find(d => d.name === 'Saloon'), house = region.town.buildings[Number(door.id.slice(1))]
const x = house.x * 2 + 2, y = house.y * 2 + 2                           // the plan has squares twice the size
console.log(hit(x, y, 'blast').length === house.w * house.h)             // => true
console.log(enterPlace(region, door.id), canBuildAt(region, x, y, 4, 4)) // => null false
hit(x, y, 'bulldoze')                                                    // clears the rubble
console.log(canBuildAt(region, x, y, 4, 4))                              // => true

const loaded = makeRegion(ask)                                           // after loading: the same options, then the same hits
for (const h of hits) destroyAt(loaded, ...h)
console.log(JSON.stringify(loaded) === JSON.stringify(region))           // => true
```

| On the square | `'blast'` | `'bulldoze'` |
| --- | --- | --- |
| A building, a hut or a watchtower | All of it is rubble | All of it is grass |
| A building from `buildAt` | A wreck | The ground from before |
| A tree, a rock, a fence, a car | Rubble | Clean ground |
| Open ground, a road | A crater | Nothing |
| Rubble, a crater | Nothing | Clean ground |
| A bridge | Water | Water |
| Water, a cliff, a trench | Nothing | Nothing |

- **Save the options and the hits,** as above, in one list with what was built. A new game makes the region again, because `destroyAt` changes the one it gets.
- **It returns the squares that changed,** for the 3D view: `await view.redraw(squares)`. It draws only the parts that were hit, so it takes about one
  frame, and the camera stays where it is.
- **After loading, show the place first.** Then repeat the hits, and hand all their squares to one `redraw`. The other way round, a field can have
  another crop than before. That is only the picture: the map is the same.
- **In a shooter,** make the world again from `shooterMap(region.map, things)` after a hit.
- **What stays:** the hall of a `factory`, the cranes and cargo of a harbor, the hoops and nets of a park, and what a camp or a factory district has parked.
- **`view.redraw(squares, true)`** lets it come down in pieces.
- **Hit points and fire** are up to your game. So is whoever was inside: `safeSpot` puts somebody whose house is gone at the start of the town.

### A street or an alley to fight through

`street` and `alley` give one long corridor that bends every dozen squares or so, from a west end to an east end, with buildings on both sides.
A street is wide and has cars to hide behind. An alley is narrow, with bins and dumpsters.

```js
import { makeRegion, playerStarts } from '@xcartridge/places'

const alley = makeRegion({ seed: 5, era: 'nineties', setting: 'alley', size: 'small' })
console.log(alley.map.width > alley.map.height * 2)                      // => true
const { A, B } = alley.town.spawns                                       // four squares of the plan for a team at each end
console.log(A.length, B.length)                                          // => 4 4

const starts = playerStarts(alley, alley.start, 4)                       // or everyone for themselves: up to 16 spots, far apart
console.log(starts.length)                                               // => 4
```

- **`playerStarts`** works on any map, inside too. Player 1 is first, and the first N are the best N, so a game for three takes three.
- **`spawns` are squares of the plan,** twice the size of a square on the street: double them.
- **The two teams** never see each other from their first squares. No shot goes from one end of an alley to the other. On about one street
  in seven, one does.

## Going in and out

A `Spot` says where someone stands: which door they went through, which floor, and where. It is five plain values, made to be saved.

```js
import { makeRegion, enterPlace, takeExit, thingsIn, placeAt, safeSpot } from '@xcartridge/places'

const region = makeRegion({ seed: 5, era: 'west' })
const saloon = region.doors.find(d => d.name === 'Saloon')

let here = enterPlace(region, saloon.id)                  // null when it is locked
const room = placeAt(region, here.door, here.level)
console.log(room.kind, room.name, room.rooms[0].type)     // => restaurant Saloon dining
console.log(thingsIn(region, here).filter(t => t.kind === 'keeper').length) // => 1

here = takeExit(region, here, 'out')
console.log(here.x === saloon.spot.x && here.door === null) // => true

const mine = region.doors.find(d => d.name === 'Abandoned Mine')
const below = takeExit(region, enterPlace(region, mine.id), 1) // take the stairs to floor 1
console.log(below.level, safeSpot(region, JSON.parse(JSON.stringify(below))).level) // => 1 1
```

- **`thingsIn`** lists who and what is on a map. On the street: `door` and `hatch`. Inside: `keeper`, `customer`, `worker`,
  `guard`, `prisoner`, `bed`, `shooter`, `enemy`, `boss`, `loot`, `chest`, `stairs` and `out`. Your game decides what they do.
  Whoever has a `seat` is on a chair, a stool or a bench. Draw them sitting, or they stand inside it.
- **Remember what is done** with the ids. Keep a list such as `done: ['u0/0/chest-12-7']` in your save, and leave those out.
- **`turn`** in a spot says which way someone faces when they arrive. `TURN_YAW[here.turn]` is that as an angle, for `createState` and `view.look`.
- **`safeSpot`** checks a spot from a save. If the map has changed since, the player gets the way in and not a wall.

## In a shooter

```js
import { makeRegion, enterPlace, placeAt, shooterMap, thingsIn, PERSON } from '@xcartridge/places'
import { makeWorld, createState, step } from '@xcartridge/fps'

const region = makeRegion({ seed: 5, era: 'west' })
const here = enterPlace(region, 'u0')
const foes = thingsIn(region, here).filter(t => t.kind === 'enemy').map(t => ({ ...t, kind: 'bandit' }))

const world = makeWorld({
  map: shooterMap(placeAt(region, 'u0'), [{ kind: 'start', x: here.x, y: here.y }, ...foes]),
  guns: { revolver: { damage: 20, wait: 24, clip: 6, reload: 90 } },
  foes: { bandit: { role: 'shoot', hp: 40, damage: 8, speed: 0.03, radius: 0.3, tall: 1.5, range: 9, windup: 40, rest: 80, shotSpeed: 0.2 } },
  items: {}, player: { ...PERSON, guns: ['revolver'] },
})
const state = step(world, createState(world, 1), { y: 1 })
console.log(state.foes.length === foes.length, state.player.hp) // => true 100
```

Furniture, fences and water stop a walker and let a shot over. Make a new world each time the player changes maps, and carry health
and ammunition across with the last argument of `createState`.

## In a turn-based game

```js
import { makeRegion, textMap } from '@xcartridge/places'

const region = makeRegion({ seed: 5, era: 'medieval' })
const { x, y } = region.start
const rows = textMap(region.map, { x: x - 1, y: y - 6, w: 24, h: 12 })
console.log(rows.length, rows[0].length)     // => 12 24
```

`#` blocks sight and steps, `o` is low cover, `=` is a fence or bars, `~` is water, `+` is a door and `.` is open floor.

## In a game seen from the side

A brawler or a side-on shooter needs the way through an alley, and rooms with a clear floor.

```js
import { makeRegion, beltOf, withPlace, placeAt } from '@xcartridge/places'

const alley = makeRegion({ seed: 31, era: 'nineties', setting: 'alley', size: 'small' })
const way = beltOf(alley)                                                // one entry for each column of the map
const { top, end } = way[Math.floor(alley.start.x)]
console.log(way.length === alley.map.width, end - top)                   // => true 8

const bar = { kind: 'restaurant', name: 'Cocktail Bar', size: 'medium', seed: 1 }
const tables = place => placeAt(withPlace(alley, { id: 'bar', name: 'The Last Drop', place }), 'bar').props.filter(p => p.piece === 'table').length
console.log(tables(bar) > 0, tables({ ...bar, clear: ['table', 'chair'] })) // => true 0
```

- **`beltOf`** gives the first row of the way and the first row past it, so keep feet between `top` and `end`. At a bend both legs count, so
  check `map.solid` as well. It works for a `street` and an `alley`.
- **`clear`** leaves out furniture. Each of `placeAt(...).props` has the name of its `piece`.

In the picture, leave out the houses the camera would stand in, and look up the map from below the way:

```js no-run
const middle = house => { const { top, end } = way[Math.floor(house.x + house.w / 2)] ?? way[0]; return (top + end) / 2 }
const view = await createPlaceView(host, { THREE, GLTFLoader, art: './art/', open: house => house.y + house.h / 2 > middle(house) })
await view.show(alley, { door: null, level: 0 })
view.look({ x: hero.x, y: hero.y + 9, z: 4, yaw: -Math.PI / 2, pitch: -0.35 })
```

`city-brawler` does all of this, with fights that lock the camera, a bar behind a door and a new alley for every late shift.

## New places on demand

`withPlace` gives you a copy of the region with one more place in it. The streets stay the same. Keep the
seed in the save, and build the place again from it.

```js
import { makeRegion, withPlace, enterPlace, placeAt, spread } from '@xcartridge/places'

const home = makeRegion({ seed: 5, era: 'west' })
const job = { id: 'job-41', name: 'Lost Vein', place: { kind: 'dungeon', size: 'medium', seed: 41 } }
const region = withPlace(home, job)                      // one id for one job

const map = placeAt(region, 'job-41'), door = enterPlace(region, 'job-41')
const foes = spread(map, door, 6)                        // six far-apart squares, the nearest first
console.log(map.name, foes.length)                       // => Lost Vein 6
```

- `kind` is `shop`, `restaurant`, `home`, `hotel`, `office`, `library`, `lab`, `prison`, `factory`, `dungeon`, `sewer` or `cave`. `size` is `small`, `medium` or `large`.
- `look` gives it other walls, floors and rock: `lava`, `stone`, `sandstone`, `canyon`, `marble`, `obsidian`, `jade`, `ice`, `overgrown`,
  `rusted` or `derelict`. `light` gives it other lamps: `torch`, `lantern`, `neon`, `moonlight`, `crystal`, `toxic`, `alarm` and more, all
  in `PLACE_LIGHTS`. The map stays the same. A whole region can do this too, in the `inside` option.
- `art` draws one place, in any era: `comic`, `cel` or `toon`.
- The way out leads to `spot`, or to where the region starts if you leave it out.

## Keys, secret doors, traps and more floors

A place can be laid out to order. A dungeon takes `floors`, `rooms`, `locks`, `secret`, `traps` and `enemies`. A building takes
`entrance: 'W'`, `'N'` or `'E'`, which turns it round. The whole ask still goes in your save as a seed and a few numbers.

```js
import { makeRegion, withPlace, placeAt, journey, interact, walkable, eventsUsed, restoreEvents, safeSpot } from '@xcartridge/places'

const home = makeRegion({ seed: 40, era: 'modern', size: 'small' })
const vault = { id: 'vault', name: 'The Vault', place: { kind: 'dungeon', size: 'small', seed: 7, floors: 3, rooms: 5, locks: 2, traps: 4, enemies: 9, secret: true } }
const region = withPlace(home, vault)
const map = placeAt(region, 'vault'), key = map.events.find(e => e.type === 'key'), lock = map.events.find(e => e.type === 'lock')
const square = (x, y, level = 0) => ({ door: 'vault', level, x: x + 0.5, y: y + 0.5 })

console.log(walkable(map, lock.x, lock.y))                   // => false
const way = journey(region, square(...map.players[0]), square(key.x, key.y))
console.log(way.length > 1)                                  // => true
interact(map, way.at(-1))                                    // somebody got there: the key opens every lock on this floor
console.log(walkable(map, lock.x, lock.y))                   // => true

const save = eventsUsed(region)                              // a few short strings
const again = withPlace(makeRegion({ seed: 40, era: 'modern', size: 'small' }), vault)
restoreEvents(again, save)                                   // before `safeSpot`, or a player behind an open door is moved
console.log(walkable(placeAt(again, 'vault'), lock.x, lock.y)) // => true
```

- **Call `interact` once when somebody steps onto a square.** A key opens the locks of its floor. A trap springs once. It returns what
  changed, or null. Damage, inventory, sound and words are yours. To search for a secret door, call `interact(map, at, true)` beside it.
- **`journey`** finds a way inside one place, across floors and up to a catwalk. Each step has `level`, `x`, `y` and the floor height `z`.
  Call `takeExit` where the level changes. On the street, and on one floor, `walkWay` cuts corners and `journey` goes square by square.
- **`walkable`, `walkWay`, `floorAt`, `shooterMap` and `textMap`** treat a locked or unfound door as closed. Build a shooter's map again
  after `interact`. `thingsIn` and `spread` give the same answer whatever is open.
- **An ask that does not fit throws** and says why. `withPlace` builds every floor at once, so you hear of it before anybody goes in.
- **`markers: 'fitted'`** puts each bed and chest marker on its furniture, and never two people or prizes on one square. It moves markers,
  so use it in a new game. A place made with any option above has them fitted. Such a chest also has a `loot` marker: give one prize.
- **A level somebody edited** in the interior builder's editor is read with `readPlace(json)`, which checks the whole file and throws
  when something is wrong. `withPlace(region, { id, name, floors: readPlace(json) })` puts it behind a door. It needs all its floors.

## A board of contracts

`makeJobs` turns that into a guild, a pager or a sheriff's board: each job makes a level nobody has seen before. You list the kinds of
place and write the words. The save holds three values, and the same three always build the same job.

```js
import { makeRegion, makeJobs, nextStep, spread, enterPlace, placeAt } from '@xcartridge/places'

const home = makeRegion({ seed: 5, era: 'medieval' })
const jobs = makeJobs({
  sorts: {
    crypt: { names: ['Drybone Vault', 'The Nine Steps'], ask: () => ({ kind: 'dungeon', size: 'small' }), floors: job => job.danger > 2 ? 2 : 1 },
    cave: { names: ['Echo Cave', 'Bat Hollow'], ask: dice => ({ kind: 'cave', size: 'small', look: dice.pick([undefined, 'ice']) }) },
    village: { names: ['Mossend', 'Ashby'], ask: () => ({ setting: 'rural' }), town: true },      // a town of its own
  },
  write: (job, dice) => ({ goal: `${dice.pick(['Clear', 'Search'])} ${job.name}`, pay: 20 + job.danger * 12 }),
})

const [first] = jobs.board(77, 0)                        // three jobs for seed 77 with none done yet
const save = { seed: first.seed, sort: first.sort, danger: first.danger }
console.log(jobs.valid(save), jobs.job(save).goal === first.goal)          // => true true

const region = jobs.region(save, home)                   // home with one more place, or a new town
const heart = jobs.heart(save, region)                   // where the boss or the prize is: { door, level, x, y }
const foes = spread(placeAt(region, heart.door), enterPlace(region, heart.door), 3 + first.danger)
console.log(foes.length === 3 + first.danger, nextStep(region, region.start, heart) !== null)  // => true true
```

- **`board(seed, done)`** changes after each job, takes the sorts in turn, and gets harder every second job, up to `hardest`, 5 by default.
- **`region`** and **`heart`** may be asked every frame. They are built once and kept.
- **A fight from one end to the other:** give a sort `ask: () => ({ setting: 'street', size: 'small' })`, or `'alley'`, with `town: true` and
  `outside: true`. Its heart is out in the open at the far end, so `heart.door` is `null`: read the map with `mapAt(region, heart)`.
- **`nextStep(region, at, to)`** is the marker: the door, the way out, the stairs, or the goal itself. It works for any quest.
- **Check a job from a save with `valid`**, and treat a refusal like any other broken save.
- **Do not reorder a list of names or an `ask`** once players have saves. The dice would fall on something else.
- `contracts.js` in the `city-fps` sample is a whole board, with who waits on each floor, in 40 lines.

`wallSquares(map, from)` finds a place to hang the board, `farSquare(map, from, steps)` a roomy spot far in, and `openSquares` and `nearestTo`
anything else.

## People with something to do

Shoppers and people on the street follow rounds. Where they are depends only on the time, so a save needs nothing about them, and two
screens always agree.

```js
import { makeRegion, enterPlace, placeAt, thingsIn, shopRounds, shoppersAt, streetRounds, walkersAt } from '@xcartridge/places'

const region = makeRegion({ seed: 5, era: 'west' })
const store = region.doors.find(d => d.name === 'General Store')
const here = enterPlace(region, store.id), keeper = thingsIn(region, here).find(t => t.kind === 'keeper')

const rounds = shopRounds(placeAt(region, store.id), keeper)      // plan once: in, along the shelves, to the counter, and out
let sold = 0
for (let second = 0; second < 300; second++) for (const guest of shoppersAt(rounds, second)) if (guest.paying) sold++
console.log(rounds.length, sold > 0)                              // => 2 true

console.log(walkersAt(streetRounds(region, 6), 60).length)        // => 6
```

- **A shopper** has `x`, `y`, `yaw`, a `visit` number to pick a body, a coat and a line from, `paying` at the counter, and `leaving` with
  what they bought. `id` stays the same for one visit.
- **Someone of your own**, such as a guard or a cat: `makeRound(map, stops)` plans a walk between stops with a `wait` and something to
  `look` at, and `roundAt(round, seconds)` says where they are. It throws when a stop cannot be reached.
- **Planning takes a few milliseconds.** Do it when someone comes in, not every frame.

## Drawing it in 3D

`places-view` draws a region with [three.js](https://threejs.org). It needs a graphics chip. The table under `quality` says how much it draws.

```sh
npx xcartridge art west ./my-game/art            # one era
npx xcartridge art west ./my-game/art ice,lava   # and two looks for its caves
npx xcartridge art west ./my-game/art high,toon  # and what High quality and the toon style need
```

```js no-run
import * as THREE from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { createPlaceView } from '@xcartridge/places-view'

const view = await createPlaceView(document.querySelector('#view'), { THREE, GLTFLoader, art: './art/', quality: 'low' })
await view.show(region, here)                 // builds only when `here` is on another map
await view.prepare()                          // the graphics chip gets ready while the page goes on
view.look({ x: here.x, y: here.y, z: 1.4, yaw: 0, pitch: 0 })  // through someone's eyes
view.follow(player, yaw, { pitch, seconds })  // or over their shoulder
view.actors.add(myMesh)                       // your people and things, in the same squares, with y up
view.draw()                                   // once per frame
```

- **`art`** copies what one era needs, 2 to 5 MB. `high` adds 3 to 7 MB, and `comic`, `cel` or `toon` 2 to 3 MB each. Without it, `view.show` fails and names the missing file.
  Copy it again after an SDK update: a new version can draw more things.
- **Call `prepare` after `show`,** when everybody of the place is in `actors` and their files are there. It goes last: changing a light, the fog or a material afterwards makes the first picture build its shaders again. Without it the first picture of a new room
  does all that work at once, and the game stands still for up to a few seconds.
- **Show a curtain while both work.** It takes 0.1 to 0.6 s, and longer the first time. Pause the game clock, and let touches through the curtain
  (`pointer-events: none`), or a thumb that comes down behind it does nothing until it is lifted.
- **`follow`** is a whole third-person camera. It takes the shoulder with more room, comes closer in a tight one, stays under door frames,
  and cuts away what would hide the player. Call it every frame with the seconds since the last one. `distance` and `lens` set how far and
  how wide; an upright phone needs a wider lens, about 76.
  For somebody who kneels give `low`, how much lower the camera is, and for somebody who lies also `nearest: 0.5`. It returns where the camera is, so you can shake it with `look`.
- **Walking and looking:** `shooterControls` from `input` reads mouse, keys, touch and gamepad, for first and third person.
  See [Controls](action-and-strategy.md#controls).
- **`quality`** is `low`, `medium` or `high`. `await view.setQuality('low')` changes it while the game runs, for a settings menu.

  | | `low` | `medium` | `high` |
  | --- | --- | --- | --- |
  | For | Phones | Laptops | A desktop with a graphics card |
  | Shadows | None | Yes | Yes |
  | Surfaces | Colour | Colour | With relief and gloss |
  | Vehicles and shelves | Simple models | Simple models | Full models |
  | Grass and flowers | None | Simple | Lush |
  | Triangles in a standard modern town | 130,000 | 390,000 | 780,000 |
  | Triangles in a medium shop | 70,000 | 130,000 | 190,000 |
  | Art for the west | 2.7 MB | 2.7 MB | 6.4 MB |

- **`plants`** sets grass and flowers apart from the quality: `lush`, `simple` or `off`. Lush needs `lush` or `high` art.
- **`light`** is `day`, `sunset`, `night` or `storm`, which has dark clouds of its own. `await view.setLight('storm')` changes it over the streets later.
- **`lightning: true`** adds a flash now and then to a storm. It is off unless you ask, because bright flashes hurt some players: put a switch in
  your settings, and call `view.setLight('storm', false)` when they turn it off. A device that asks for less motion never gets it.
- **`doors`** lets your rules open the doors: `view.doors((x, y) => 0 to 1)`.

## Make it look like your game

A style is plain data. It never changes a map, so you can restyle a finished game, or keep a style in a JSON file. Start from one of
the nine in `STYLES`: `comic`, `cel`, `toon`, `noir`, `snow`, `dust`, `ashes`, `toxic` and `candy`.

```js
import { STYLES, checkStyle, artOf, roomStyle } from '@xcartridge/places-view'

const style = checkStyle({
  ...STYLES.snow,
  sky: ['#26304a', '#8a96b4'], haze: [20, 160],          // a dark sky, and little to see past 160 squares
  sun: { color: '#ffd0a0', power: 0.5, height: 12 },     // low, 12 degrees above the land
  surfaces: { ...STYLES.snow.surfaces, planks: '#a08878', brick: { use: 'stoneblock', paint: false } },
  rooms: {
    all: { lamp: { color: '#ffb060', power: 0.8 }, ambient: 0.35 },
    cave: { look: 'ice', light: 'crystal' },
    Saloon: { wall: ['redrock', '#ffffff'], floor: '#806050', cloth: ['#702020', '#204060'] },
  },
})
console.log(artOf(style).looks, artOf(style).surfaces)                // => [ 'ice' ] [ 'redrock', 'snow', 'stoneblock' ]
console.log(roomStyle(style, { kind: 'restaurant', name: 'Saloon' }).lamp) // => { color: '#ffb060', power: 0.8 }
```

The four city samples have **Art style** and **Quality** in their settings, and change both in the middle of a game: see `STYLES` in
their `data.js` and `dress` in `draw.js`. `NIGHT` in the `city-tps` sample is a neon night in eight values. Hand a style over with `createPlaceView(host, { ..., style })`. `await view.restyle(style)` changes it later, for a storm or a new chapter, in the
time a door takes.

| Part | What it does |
| --- | --- |
| `sky`, `haze`, `sun`, `shade`, `brightness` | The street's light. `power` multiplies what the time of day has |
| `art` | Draws streets and rooms, in any era: `comic` with ink and printed dots, `cel` as a cartoon of the 1980s with film grain, `toon` as a soft modern one. See below |
| `noir` | Prints the whole picture in black, white and crimson, over any `art`: `classic`, or with one more ink: `steel`, `neon`, `pulp`. See below |
| `exaggerate` | Cartoon houses that bulge, lean and wear tall crooked hats. `true` is all the way, a number from 0 to 1 is part of it. See below |
| `surfaces` | One surface wherever it is used: a `tint`, another surface with `use`, or your own picture with `image`. `paint: false` drops the colours houses and fields are painted in |
| `rooms` | Rooms by kind, by the name on the door, or `all`. The name goes first, then the kind. A `look` starts afresh |
| `models` | Your own `.glb` for a built-in vehicle or shelf, such as `{ sedan: './art/taxi.glb' }`. One mesh, one long, standing on y = 0. The rules keep the size of the original |

- **A drawn town** is a style, such as `{ art: 'toon' }`, or a whole era: `comic`, `comicmedieval`, `comicjapan`, `comicfuture`, `mainstreet`, `cel` and `toon` have
  drawn walls and colours of their own, and need no style. A style goes first, so `art: 'comic'` puts a `toon` town in ink. Cel and toon
  have the surfaces of a city, and borrow the rest, such as thatch, from the comic. On the street everything gets an outline, your people too. Inside, only the place does. Sky, sun, lamps, looks and tints still work, `brightness` does
  not. A drawn street has surfaces of its own, such as `c_grass`, `e_grass` or `t_grass`: `view.surfaces()` lists them, and a tint for `grass` does nothing there.
- **Noir** is a last step over everything, people too, so it needs no art of its own: `{ art: 'cel', noir: 'classic' }`. For more say,
  `noir: { ink: '#30c8a0', dots: true, grain: true }`. What is red stays red and the rest turns black or white, so red is how you point at things.
  `person.tint(...view.inked(view.lightAt(x, y), foe))` prints a foe in crimson and everybody else in black and white, and changes nothing in other styles.
  Warm light and red bricks print crimson too: use white lamps, and tint such a surface grey, as `city-brawler` does.
- **Crooked houses** fit any era and any `art`. Walls stay straight to head height, so doors, walking and the map do not change. A town
  costs about a quarter more triangles at 0.5 and half as many again at 1. Seen from above, 0.5 keeps tall roofs from hiding the street.
- **A shader change of your own**, through `onBeforeCompile`, works on drawn rooms as it does on the plain ones. Drawn rooms keep the
  chunks `project_vertex`, `clipping_planes_fragment` and `dithering_fragment`. The `city-tactics` sample cuts walls open and keeps unseen
  rooms dark that way.
- **`checkStyle`** names the part that is wrong. `createPlaceView` and `restyle` call it for you.
- **`view.surfaces()`** lists what is in the picture now, with the names a style uses.
- **Copy the art a style needs:** `npx xcartridge art medieval ./my-game/art snow`. It takes looks, surfaces, the ready styles and your own
  file, as in `./my-style.json`.
- **People and things of your own** are yours to colour: `person.tint(r, g, b)`, and any material on what you add to `view.actors`.
- **How it feels to move** is in your rules and camera: the `distance` and `lens` of `view.follow`, `view.camera.fov` in
  first person, and the speeds in your world's `player`.

## Shots, blows and dust

`createEffects` draws what a fight throws about, in one draw call and with no pictures to load. In a drawn town it is ink and flat colour,
elsewhere soft light and smoke.

```js no-run
import { createEffects } from '@xcartridge/places-view'

const fx = createEffects({ THREE, parent: view.actors, drawn: true })
fx.flash(person.muzzle(), way, 1)                 // fire at the end of a barrel, and smoke
fx.blow(at, way, { big: 0.6, colour: '#ffd21f' }) // a fist or a bullet that lands
fx.dust(at, 6); fx.pieces(at, ['#c08a4e'], 12)    // a fall, and a crate
fx.step(seconds, view.camera)                     // once a frame, last
```

| Once, when it happens | Every frame, while it lasts |
| --- | --- |
| `flash`, `tracer`, `impact`, `blow`, `dust`, `pieces`, `burst` | `bullet`, `glint` for an attack that is coming |

Places are `{ x, y, z }` with y up, in the units of `parent`. `restyle(drawn)` goes with a change of art style, `clear()` with a change of place.

## People that walk

Everybody on a street or in a fight comes from [`people`](people.md): their walk, their blows, and what they hold.
