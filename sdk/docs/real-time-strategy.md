# Real-time strategy

`rts` has the rules of a battle between two bases: gathering, building, power,
training, research, fog of war, aircraft, and an enemy commander who plays by
the same rules as you. It draws nothing. Two samples show one game drawn in
two ways:

```sh
npx xcartridge new my-war --starter rts      # 3D, with three.js
npx xcartridge new my-war --starter rts-2d   # The same game, flat
```

Both starters offer skirmishes and two linked field missions. In **Lost patrol**,
send rifles to the gold ring and lead the engineers home. In **Hold the oil**,
defend the first completed refinery for three minutes. Three raids come for it,
and the last one is the biggest, so whoever only watches loses. Selling it also
loses the mission. Destroying the enemy command post wins either mission. Mission
progress is saved separately from skirmish results. Tap the objective to
centre the view. Speed is also in Menu on narrow screens.

The 3D starter switches to a local 2D renderer if WebGL 2 is unavailable.
Choose **Graphics · 2D** on the title screen to use it on slower devices.
It uses baked terrain for the three standard maps and draws generated land
from the same height grid. Both renderers use the same save slot in this build.
The standalone flat starter still ships only the three standard maps.

## A battle in a few lines

`places` makes the land, `landOf` turns it into the grid the rules use, and
`step` moves the battle on by one twentieth of a second.

```js
import { makeRegion, playerStarts, TILE } from '@xcartridge/places'
import { landOf, makeBattle, step, thing } from '@xcartridge/rts'

const region = makeRegion({ seed: 18, era: 'modern', setting: 'openland', terrain: 'desert', size: 'large', bases: 'large', hills: 'rolling' })
const land = landOf(region, playerStarts(region, region.start, 2), TILE)

const battle = makeBattle(land, { seed: 1, minds: [null, 'normal'] })   // You, and a commander
const rifles = battle.squads.find(q => q.side === 0 && q.kind === 'rifles')
step(battle, land, [{ side: 0, type: 'charge', args: { ids: [rifles.id], x: rifles.x + 8, y: rifles.y } }])
const from = rifles.x
for (let i = 0; i < 100; i++) step(battle, land)

console.log(battle.tick, thing(battle, rifles.id).x > from) // => 101 true
console.log(battle.won) // => null
```

`minds` says who plays each side: `null` for a person, or `'easy'`,
`'normal'` or `'hard'`. With two commanders the battle plays itself, which is
how to test your numbers. `step` changes the battle in place, so give it the
state of a [runtime](concepts.md) with `tickHz: 20`. `battle.won` is the side
that won, or `null`.

The land never changes. A save needs only the seed of the land and the battle:

```js
import { makeRegion, playerStarts, TILE } from '@xcartridge/places'
import { decode, encode, landOf, makeBattle, step } from '@xcartridge/rts'

const region = makeRegion({ seed: 18, era: 'modern', setting: 'openland', terrain: 'desert', size: 'large', bases: 'large', hills: 'rolling' })
const land = landOf(region, playerStarts(region, region.start, 2), TILE)
const battle = makeBattle(land, { seed: 1 })
for (let i = 0; i < 200; i++) step(battle, land)

const again = decode(JSON.parse(JSON.stringify(encode(battle))), land)   // It throws when the save is broken
for (const b of [battle, again]) for (let i = 0; i < 200; i++) step(b, land)
console.log(JSON.stringify(encode(again)) === JSON.stringify(encode(battle))) // => true
```

## Orders

An order is `{ side, type, args }`. The commander sends the same ones, so it
cannot do anything a player cannot.

| Type | Args | What happens |
| --- | --- | --- |
| `go` | `ids`, `x`, `y` | They walk there and do not look round |
| `charge` | `ids`, `x`, `y` | They fight whatever they meet on the way |
| `follow` | `ids`, `id` | Follow another friendly squad and wait if it dies |
| `attack` | `ids`, `id` | They go after one target. A bomber drops its bombs on it |
| `stop`, `hold`, `retreat` | `ids` | Stand, stand and never chase, or go home |
| `gather` | `ids`, `at` | Engineers fetch wood or ore from square `at`, and carry on with the next one |
| `build` | `ids`, `kind`, `x`, `y`, and `to` for a line of walls | Requires a living friendly engineer. A wall line can build only the affordable, valid sections |
| `help` | `ids`, `id` | Engineers finish or repair a building |
| `train`, `cancel`, `rally` | `id` and `kind`, `n`, or `x` and `y` | For a building that trains |
| `study` | `tech` | Research, one at a time |
| `sell` | `id` | Half the base price back on completion, full base price during construction. Grading ore is refundable until work starts |

`obey(battle, land, order)` carries out one order at once, also while time
stands still, and returns `null` or the reason why not in plain words. Show
that text. `unfit`, `locked`, `untrained` and `unready` give the same reasons
before the player taps, so a grey button can say why it is grey. A rejected
command passed to `step` emits a `refused` event with the side, command name
and reason. Use `quoteBuild(battle, land, side, kind, x, y, to)` for a preview
with grading included. Read `total`, `count`, `why` and each site's `ok`.
The optional endpoint `to` is an array of two coordinates for walls and
sandbags. Check for a living crew separately. The Move only action always targets ground. Right-click cancels
an armed action on the field or minimap.

`encode` captures a detached snapshot. `count.made` includes the starting
force and reinforcements. Use `count.trained` for completed production.
Loading older saves subtracts the opening force to recover this counter.

```js
import { makeRegion, playerStarts, TILE } from '@xcartridge/places'
import { landOf, locked, makeBattle, obey, unready } from '@xcartridge/rts'

const region = makeRegion({ seed: 18, era: 'modern', setting: 'openland', terrain: 'desert', size: 'large', bases: 'large', hills: 'rolling' })
const land = landOf(region, playerStarts(region, region.start, 2), TILE)
const battle = makeBattle(land, { seed: 1 })
const camp = battle.houses.find(b => b.side === 0)

console.log(obey(battle, land, { side: 0, type: 'train', args: { id: camp.id, kind: 'engineers' } })) // => null
console.log(typeof locked(battle, 0, 'motorpool'), typeof unready(battle, 0, 'tools')) // => string string
```

## What is in it

- **Squads, not single soldiers.** Six riflemen are one thing to tap, so about
  20 squads a side are easy to lead with a finger. `menOf` says how many of
  them still stand.
- **Every unit has something it fears.** Rifles beat rockets, rockets beat
  tanks and aircraft, tanks beat rifles, cars and buildings.
- **Wood and ore run out,** so the fight has to move. Fuel comes from a
  refinery and does not.
- **Engineers prepare the ground.** Trees under a new building are felled, and
  a slope is levelled, for time and a little ore.
  `groundwork` tells the price before the player says yes.
- **Buildings:** 14 kinds, with power, an army limit, walls in lines and gates.
- **Research:** 12 pieces in four lines of three.
- **Fog:** `seenBy(battle, land, side)` is all a side may know. Draw that, and
  nothing else. Whoever shoots gives away where they are for four seconds.
- **Getting there:** squads slip past their own people when a gap is full, and
  never past the enemy. Engineers cut through trees when nothing else leads to
  the place. A building site nobody can reach sends one `refused` event.

`SQUADS`, `HOUSES`, `TECHS` and `RULES` hold every number. `MINDS` holds the
three commanders: how often they decide, how large an army they wait for, and
whether they raid, pull back and learn from what beat them. A level changes how
well it thinks. It never gets free goods and never sees through the fog. The
`seed` of the battle picks its character: steady, tanks first, or many soldiers.

Set `battle.sides[1].mind.style` to 0 for balanced, 1 for armour or 2 for
infantry when that side has a commander. Leave it unset for seeded selection.
Append `?seed=5` to the starter URL to repeat a skirmish opening. The result
screen shows the seed. Rematch keeps both seed and tactics.

## Scenario objectives

See `missions.js` in either starter. `reinforce(battle, land, side, kind, x, y)`
returns the arriving squad or `null` if a nearby spawn is unavailable.
The scenario sets the cost and population policy. The second mission uses
two scripted waves in addition to the regular commander. Save the target ID
and start tick with the game, then check them after each simulation step.
`finishBattle(battle, winner)` accepts side 0 or 1, emits one `over` event
and freezes the battle clock. The first result stands.

## Draw it

`battle.events` lists what happened in the last two seconds: shots, wrecks,
buildings that rose or fell, trees that were cut. Each has a `tick`, so skip
what you have drawn already. Turn the rest into smoke, sound and pictures. The rest you read from `battle.squads` and `battle.houses`.

- **In 3D:** `buildAt`, `updateAt`, `destroyAt` and `shapeAt` of `places` put
  the buildings on the land and level it, `people.army` draws hundreds of
  soldiers, and `vehicles-view` the tanks and aircraft. See `draw.js` in the
  `rts` sample.
- **Flat:** photograph those models once and draw the pictures. The next part
  shows how.

## Make 2D sprites from your 3D models

`photoBooth` in `sprite-maker` takes pictures of anything in a three.js scene
and cuts it out, shadow included. `packPictures` puts them on one image.

```js no-run
import { photoBooth, packPictures } from '@xcartridge/sprite-maker'

const booth = photoBooth({ THREE, renderer, scene, pixels: 24, tilt: 48 })
const area = { x: -4, y: -4, w: 8, h: 8, up: 5 }
const empty = booth.shoot(area)
scene.add(barn)
const pictures = { barn: booth.cut(booth.shoot(area), empty) }
const { image, frames } = packPictures(pictures)     // A canvas, and where each picture is on it
```

- **`cut(after, before)`** compares two pictures of the same area, so it finds
  the thing and its shadow on any ground.
- **`round(turns)`** pictures something from all sides, for a tank or a turret.
- **`at(x, y, z)`** is where a spot lands on the picture. Use the same sum in
  the 2D game and everything stands in the right place.
- **`print(area)`** makes one large picture of the ground. This is why the flat
  sample has three maps and not an endless number of them.

Run `npx xcartridge new my-art --rts --with-baker` to include `bake.html`
and the medium-detail models for authoring. The baker captures the ground,
buildings in two colours, ruins, trees, soldiers and vehicles. The default
playable build uses the low-detail unit meshes at every graphics setting.

## One finger and a mouse

`mapPointer` of `input` has what a strategy game needs: `tap` to choose or
order, `order` for the right mouse button, and `hold` for a finger that rests,
so that one finger can move the map and still draw a box around squads.

## Test it

- **Let two commanders fight.** Hard has to beat Normal, and Normal has to beat
  Easy, on every land you ship.
- **Play each map by itself.** An average over many lands hid one of ours where
  the player ran out of ore after five minutes.
- **Test with a crowd.** A few scripted players measure lucky timing: with ours, a
  commander with five squads of engineers looked ten times as easy as one with
  six. Give every battle another player, with their own pace, army size and order
  of building, and play at least 64 on each map. Ours give an order every one and
  a half to four seconds. They beat Easy nineteen times in twenty, Normal two
  times in three and Hard about one time in four.
- **Keep some battles back.** Choose the numbers with one set of seeds and check
  them with seeds you have not looked at.
- **Do the same thing with an old save, with time standing still, and with
  everything selected.** That is where orders get lost.
