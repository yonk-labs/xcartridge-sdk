# Tanks and armed cars

`vehicles` drives, aims and fires a tank by plain numbers. `vehicles-view` draws it: tracks that roll, a turret that turns, smoke, fire and a wreck.
There are seven, with their real speeds, turrets and guns.

| Name | | Top speed | Turret turns | Loads in |
| --- | --- | --- | --- | --- |
| `sherman` | Sherman M4A3 | 42 km/h | 24° a second | 3.5 seconds |
| `panther` | Panther Ausf. G | 46 km/h | 18° | 4.5 |
| `t72` | T-72 | 60 km/h | 18° | 7 |
| `m1a1` | M1A1 Abrams | 67 km/h | 40° | 6 |
| `bradley` | M2 Bradley | 61 km/h | 60° | Fires three shells a second |
| `bmp2` | BMP-2 | 65 km/h | 30° | Fires five shells a second |
| `humvee` | Humvee with a machine gun | 97 km/h | 110° | Fires eight bullets a second |

## Look first

```sh
npx xcartridge vehicles ./vehicles-page
python3 -m http.server 8080 --bind 127.0.0.1 --directory vehicles-page
```

Drive any of them against another one that fires back, with keys and mouse or on a phone. **Copy code** gives you the command and the calls. The page holds all
the art, 21 MB, so keep it out of your game.

## Copy the art

```sh
npx xcartridge vehicle-art ./my-game/art/vehicles sherman,panther    # whole and as a wreck
npx xcartridge vehicle-art ./my-game/art/vehicles t72:ultra          # and its finest shape
```

Run it again to add more: it keeps what the folder has, and never replaces a file you made yourself. One vehicle is about 1.1 MB, for Low and Medium together. A phone
on Low loads about 0.3 MB of it. `:ultra` adds about 2 MB.

## Drive and fire

This part needs no screen, so a test or a scripted player can fight a whole battle.

```js
import { fire, makeVehicle, onTarget, stepVehicle } from '@xcartridge/vehicles'

const tank = makeVehicle('sherman', { x: 10, y: 8 })
const target = { x: 40, y: 20 }
let seconds = 0
while (!onTarget(tank, target)) {
  stepVehicle(tank, { drive: 0.5, aim: target }, 1 / 60)     // half speed ahead, and the turret turns meanwhile
  seconds += 1 / 60
}
const shot = fire(tank)
console.log(seconds.toFixed(1), tank.speed.toFixed(1))       // => 0.9 1.8
console.log(shot.boom, fire(tank))                           // => 1.5 null
```

- **The numbers are those of [`places`](places.md) and `fps`.** `x` goes right and `y` down the map, in squares of 1.2 metres, and a `yaw` of 0 looks right. For squares
  of another size, give `makeVehicle` a `unit`, in metres.
- **A vehicle is plain data.** Keep it in your save as it is. The same orders give the same drive in every browser.
- **`drive` and `turn`** are like two sticks, from -1 to 1. A tank turns on the spot. The Humvee steers with its front wheels, so it has to roll. Without orders it brakes.
- **`aim`** is a point. Without `z` it is a metre above the ground the vehicle stands on. `null` turns the turret straight ahead, and when you leave `aim` out it stays as it is.
  `onTarget` says when the gun points there. A gun only goes so far down and up, so something right in front of a tank is safe from it.
- **`fire`** gives back the shot, or `null` while it loads. For a gun that goes on firing, call it in every step the trigger is held. `loaded(tank)` goes from 0 to 1.

### Send it somewhere

```js
import { covers, makeVehicle, stepVehicle } from '@xcartridge/vehicles'

const all = [makeVehicle('humvee', { x: 5, y: 5 }), makeVehicle('t72', { x: 30, y: 6 })]
const wall = (x, y) => x > 14 && x < 16 && y < 4
const field = { free: (x, y, me) => !wall(x, y) && !all.some(other => other !== me && covers(other, x, y)) }

let seconds = 0
while (!stepVehicle(all[0], { to: { x: 24, y: 12 } }, 1 / 60, field)) seconds += 1 / 60
console.log(seconds.toFixed(1))                              // => 4.2
```

- **`to`** drives straight to a point and stops within `near` squares of it, 1 unless you say so. `stepVehicle` gives back `true` once it is there. The Humvee
  backs up first when the point is close beside it. A way round houses is up to you: give it one corner after another.
- **`free`** is asked all round the hull. Say no for walls, water, and other vehicles with `covers`. It slides along what it cannot enter, and a tank can still turn there.
- **`groundAt`** lets it climb and lean on hills. It does not slow down or slide on them.
- **On a map of `places`:** `{ free: (x, y) => walkable(map, x, y), groundAt: (x, y) => groundAt(map, x, y) }`. It then drives into a trench as well. If that should stop
  it, say no where the ground drops.

### Hits

```js
import { destroy, fire, makeVehicle, repair, stepVehicle, struck } from '@xcartridge/vehicles'

const me = makeVehicle('panther', { x: 0, y: 0 }), foe = makeVehicle('t72', { x: 25, y: 0, yaw: 1.5 })
for (let i = 0; i < 60; i++) stepVehicle(me, { aim: { x: 25, y: 0 } }, 1 / 60)
const shot = fire(me)
let was = shot.from                                          // the barrel counts too
for (let i = 0; i < 60 && foe.wreck === null; i++) {
  shot.x += shot.vx / 60; shot.y += shot.vy / 60; shot.z += shot.vz / 60; shot.vz -= shot.fall / 60
  if (struck(foe, was, shot) !== null) destroy(foe)
  was = { x: shot.x, y: shot.y, z: shot.z }
}
console.log(foe.wreck, fire(foe))                            // => 0 null
repair(foe)
console.log(foe.wreck)                                       // => null
```

A shell passes two squares in one step, so `struck` takes where it was and where it is. Look for walls along the same line. Start at `shot.from`,
inside the turret: a gun is up to three squares longer than its hull, and would shoot through a wall it reaches over. How much a hit hurts is your rule. `covers(tank, x, y, 0.4)` tells
whether somebody stands in its way.

## Show it

```js no-run
import * as THREE from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { loadVehicles } from '@xcartridge/vehicles-view'

const vehicles = await loadVehicles({ THREE, GLTFLoader, renderer: view.renderer, art: './art/vehicles/', style: 'comic', quality: 'low' })
const picture = vehicles.make('sherman')
view.actors.add(picture.root)
const blasts = vehicles.blasts()
view.actors.add(blasts.root)

// Every frame:
picture.move(tank, seconds)
blasts.update(seconds)
// Where a shell lands. Here y is up, as in three.js:
blasts.boom({ x: shot.x, y: shot.z, z: shot.y }, shot.boom)
```

- **`make` answers at once.** The vehicle shows when its files are there, and `picture.ready` tells when, or which file is missing.
- **`move` puts it in its place** and turns everything. The same numbers give the same picture, down to the links of the tracks, so a loaded save looks the same.
- **Shots, dust and fire come by themselves.** One more in `shots` gives a flash. A `wreck` explodes, throws its turret and burns for 25 seconds. `destroy(tank, 60)`
  makes one that is cold from the start. `repair` makes it whole.
- **`picture.muzzle()`** is where the barrel ends in the scene. The shot from `fire` starts there too, but for the springs, which only move the picture.
- **A gunner** can stand in the Humvee: `picture.seat.add(person.root)`, and each frame `person.move({ time, act: 'pistol-aim', at: 0 })` puts their hands on the gun. Name
  `pistol-aim` for `people-art` and in `moves`. See [People](people.md).
- **`make('t72', { wreck: false })`** loads half as much, for one that nobody can knock out.

`vehicles.restyle('toon')` and `await vehicles.setQuality('high')` change all of them while the game runs. The styles are those of people: `regular`, `comic`, `toon` and
`mainstreet`, which looks like `toon` here. A place in noir prints them by itself. In a scene of your own, `noir: 'steel'` does it. `vehicles.dispose()` gives everything back.

| | `low` | `medium`, `high` | `ultra` |
| --- | --- | --- | --- |
| Triangles for a tank | 5,000 to 6,500 | 14,000 to 21,000 | 28,000 to 37,000 |
| Good for | A phone, or a whole platoon | Most games | One that fills the screen |

A whole one takes five draw calls and a wreck four. A level the folder does not have becomes the best one it has.

## Licences

The vehicles are free for any use (CC0). They were built in code from real measurements, and carry no party symbols and no unit badges. `vehicle-art` copies `SOURCES.txt` and
the licence of the drawing code (MIT) next to the art. Keep them there.
