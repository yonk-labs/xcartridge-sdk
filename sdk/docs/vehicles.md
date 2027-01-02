# Tanks, armed cars, artillery, trains and aircraft

`vehicles` drives, aims and fires a tank by plain numbers, and flies a helicopter or a plane. `vehicles-view` draws them: tracks that roll, turrets and rotors
that turn, smoke, fire and a wreck. There are 13 on the ground, with their real speeds, turrets and guns,
[26 guns](#artillery), [six that run on steam](#steam), [ten for the railway](#trains), and [19 that fly](#aircraft).

| Name | | Top speed | Turret turns | Loads in |
| --- | --- | --- | --- | --- |
| `sherman` | Sherman M4A3 | 42 km/h | 24° a second | 3.5 seconds |
| `panther` | Panther Ausf. G | 46 km/h | 18° | 4.5 |
| `t72` | T-72 | 60 km/h | 18° | 7 |
| `m1a1` | M1A1 Abrams | 67 km/h | 40° | 6 |
| `bradley` | M2 Bradley | 61 km/h | 60° | Fires three shells a second |
| `bmp2` | BMP-2 | 65 km/h | 30° | Fires five shells a second |
| `humvee` | Humvee with a machine gun | 97 km/h | 110° | Fires eight bullets a second |
| `jeep` | Jeep with a machine gun | 101 km/h | 120° | Fires eight bullets a second |
| `halftrack` | Sd.Kfz. 251 half-track | 53 km/h | 110° | Fires 14 bullets a second |
| `avenger` | Avenger air defence car | 88 km/h | 100° | Fires 14 bullets a second |
| `tow` | TOW on a tripod. It does not drive | 0 | 45° | 9 seconds |
| `hovertank` | Hover tank. It floats, and slides on when it turns | 76 km/h | 45° | 3 seconds |
| `skimmer` | Hover scout. It floats too | 115 km/h | 130° | Fires eight shots a second |

## Look first

```sh
npx xcartridge vehicles ./vehicles-page
python3 -m http.server 8080 --bind 127.0.0.1 --directory vehicles-page
```

Drive or fly any of them against another one that fires back, with keys and mouse or on a phone. **Copy code** gives you the command and the calls. The page holds all
the art, 190 MB, so keep it out of your game.

## Copy the art

```sh
npx xcartridge vehicle-art ./my-game/art/vehicles sherman,panther    # whole and as a wreck
npx xcartridge vehicle-art ./my-game/art/vehicles t72:ultra          # and its finest shape
npx xcartridge vehicle-art ./my-game/art/vehicles apache,spitfire    # aircraft come the same way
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
- **`drive` and `turn`** are like two sticks, from -1 to 1. A tank turns on the spot. What has wheels steers with the front ones, so it has to roll. Without orders it brakes.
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

## Artillery

The guns are vehicles too: `makeVehicle`, `stepVehicle`, `fire`, `destroy` and `vehicles.make` work on them.

| When | Names |
| --- | --- |
| Middle Ages | `bombard`, `culverin` |
| Waterloo, 1815 | `fr6`, `fr12`, `uk9`, `pr6`, and the howitzer `ukhowitzer` |
| American Civil War | `napoleon`, `parrott` |
| Second World War | `m2a1`, `qf25`, `lefh18`, `zis3`, `flak88`, and self-propelled `priest`, `wespe`, `katyusha` |
| Cold War | `d30`, `m198`, and self-propelled `m109`, `gvozdika`, `grad` |
| Today | `m777`, and self-propelled `pzh2000`, `caesar`, `himars` |

```js
import { fire, makeVehicle, onTarget, stepVehicle } from '@xcartridge/vehicles'

const gun = makeVehicle('m2a1', { x: 0, y: 0 }), aim = { x: 60, y: 8 }
let seconds = 0
while (!onTarget(gun, aim)) { stepVehicle(gun, { aim }, 1 / 60); seconds += 1 / 60 }
const shell = fire(gun)
console.log(Math.round(seconds), shell.boom, shell.vz > 0)     // => 3 2 true
```

- **Most shoot in an arc.** The barrel comes up, and the shell gets the speed that brings it down where you aimed. `zis3`, `flak88`,
  `bombard` and `culverin` shoot straight, as tanks do. Move the shot as any other, with `shot.fall`.
- **Towed guns do not drive.** To move one, change its `x` and `y`. `gun.set = 0` shows it folded, and it cannot fire until it is 1 again.
- **Guns that fold** (`katyusha`, `grad`, `m109`, `caesar`, `himars`) pack up before they drive and unfold before they fire.
- **Many guns only turn a little** to either side. Where they can, the whole gun is turned to the target. `katyusha`, `grad` and `caesar` cannot turn
  on the spot: drive them round with `to` first, or `onTarget` stays false.
- **Rocket launchers** (`katyusha`, `grad`, `himars`) run empty, then load again by themselves. `gun.rounds` says how many are left.

### Crews

```js no-run
const people = await loadPeople({ THREE, GLTFLoader, renderer, art: './art/people/' })
const picture = vehicles.make('m2a1')
await picture.crew(people)                       // they aim, bring the shells, fire and fall when the gun blows up
await picture.crew(people, [{ look: 'west-sheriff' }])      // or anybody, in the order of the posts
await picture.crew(null)                         // send them away
```

Copy the soldiers of the gun's time with `people-art`, for example `us-rifleman,us-marine,us-paratrooper` for `m2a1`, and these moves:
`kneel,kneel-work,stoop-work,sit,shell-carry,shell-load,shell-take,ram,lanyard-ready,lanyard,cover-ears,knockback,get-up`. Crews serve
`bombard`, `culverin`, `fr6`, `fr12`, `uk9`, `ukhowitzer`, `pr6`, `napoleon`, `parrott`, `m2a1`, `qf25`, `lefh18`, `zis3`, `flak88`, `d30`, `m198`, `m777`, `priest`, `wespe`,
`caesar` and `tow`. `picture.move` keeps them going.

## Missiles

`bradley`, `bmp2` and `avenger` send one with `fireMissile`. The `tow` missile goes with `fire`. Jets drop them with
`release(jet, 'missiles')`. A missile is a shot with `guide`. Give it its target in every step, with `homeShot`, before you move it.

```js
import { fire, homeShot, makeVehicle, stepVehicle } from '@xcartridge/vehicles'

const tow = makeVehicle('tow', { x: 0, y: 0 }), target = { x: 80, y: 0, z: 1 }
for (let i = 0; i < 120; i++) stepVehicle(tow, { aim: target }, 1 / 60)
const missile = fire(tow)
target.y = 4                                                     // it moved
let near = 99
for (let i = 0; i < 180 && near > 1; i++) {
  homeShot(missile, target, 1 / 60)
  missile.x += missile.vx / 60; missile.y += missile.vy / 60; missile.z += missile.vz / 60
  near = Math.hypot(missile.x - target.x, missile.y - target.y, missile.z - target.z)
}
console.log(near < 1.5)                                          // => true
```

For jets of another square size, give `homeShot` the `unit` as a fourth number.

## Steam

| Name | | Top speed |
| --- | --- | --- |
| `jackdaw` | A tricycle | 50 km/h |
| `regent` | A town carriage | 32 km/h |
| `giltbus` | An omnibus with two decks | 25 km/h |
| `brassfort` | The Citadel, a land ship with a gun on top | 22 km/h |
| `scarab` | A walker on six legs. It turns on the spot | 8 km/h |
| `aerostat` | The Aurora, an airship | 40 km/h |

They are vehicles like the others, and only `brassfort` has a gun: for the rest `fire` gives null. The chimneys smoke by themselves. The airship
takes one order more, how high it should be:

```js
import { covers, makeVehicle, stepVehicle } from '@xcartridge/vehicles'

const ship = makeVehicle('aerostat', { x: 0, y: 0 })
for (let i = 0; i < 600; i++) stepVehicle(ship, { high: 10, drive: 0.5 }, 1 / 60)
console.log(ship.up.toFixed(1), covers(ship, ship.x, ship.y))   // => 10.0 false
```

`up` is its height over the ground in squares, so your `free` can let it over the houses: `free: (x, y, v) => v.up > 6 || open(x, y)`. When it is
knocked out it comes down.

## Trains

Engines: `pioneer` of the 1820s, `upright`, `prairie`, `switcher`, `consolidation` and `pacific` of the 1900s. Cars: `coach`, `supply`, `caboose`, and
`warcar`, which is armoured.

```js
import { makeTrack, makeTrain, stepTrain, uncouple } from '@xcartridge/vehicles'

const track = makeTrack([{ x: 0, y: 0 }, { x: 120, y: 0 }, { x: 120, y: 90 }, { x: 0, y: 90 }], { loop: true })
const train = makeTrain(['pacific', 'coach', 'warcar', 'caboose'], track)
for (let i = 0; i < 600; i++) stepTrain(train, track, { drive: 1 }, 1 / 60)
console.log((train.speed * 1.2).toFixed(1), train.cars.length)  // => 13.0 4
let n = 0
while (!stepTrain(train, track, { to: 200 }, 1 / 60)) n++       // the next station
console.log(train.at.toFixed(0), train.speed)                   // => 200 0
```

- **The track** goes through your points and rounds the corners. `loop: true` closes it, and `groundAt` lays it on the land. It is not part of a save:
  make it from the same points again. Leave long engines the 30 squares before and after a corner that `bend` takes.
- **Every car is a vehicle.** `struck`, `covers`, `destroy` and `vehicles.make(car.kind)` work on `train.cars[2]` as on any other. The cars stay
  coupled round every bend, with no gap between them.
- **`to`** is a place along the track, in squares, and gives back true once the train stands there. When that is too close to stop, it rolls past
  and backs up. `drive` from -1 to 1 pulls by hand.
- **An armoured car has a gun at both ends.** Each covers its own end and both sides. `stepTrain(train, track, { aim }, dt)` points them, and you
  call `fire(car)` until it gives null.
- **When the engine or a car is knocked out,** the train rolls to a stop. `uncouple(train, 2, track)` takes off the cars from the third on and gives them
  back as a train of their own, which rolls on for a while.
- **Trains do not see each other.** An engine that backs up goes through cars it left behind, so check that yourself.
- **Sharp corners** need a longer way round. Past a right angle, give the track more points, or the cars swing off the rails.

`vehicles.rails(track)` of `vehicles-view` draws rails and sleepers in two draw calls. Add its `root` to the scene, and each car with `make` and `move`.

## Aircraft

| Kind | Names |
| --- | --- |
| Helicopters | `hind`, `apache` |
| Propeller planes | `spitfire`, `bf109`, `zero`, `p51`, `p38`, `fw190`, `b17` |
| Jets | `a10`, `f35`, `mig27`, `f14`, `f16`, `f18`, `su27`, `su35`, `mig31`, `j20` |

`AIRCRAFT` has the numbers of each: speed, stall, climb, turning, guns, rockets and bombs.

```js
import { downed, fireAircraft, makeAircraft, release, stepAircraft } from '@xcartridge/vehicles'

const heli = makeAircraft('apache', { x: 0, y: 0 })          // on the ground, the rotor still
let seconds = 0
while (!stepAircraft(heli, { go: { x: 80, y: 0 }, height: 15 }, 1 / 60)) seconds += 1 / 60
console.log(Math.round(seconds), Math.round(heli.above))     // => 11 15
console.log(fireAircraft(heli).weapon, release(heli, 'rockets').weapon, release(heli, 'bombs'))     // => gun rockets null

const jet = makeAircraft('f16', { x: 0, y: 40, z: 60 })      // z puts a plane in the air, flying
for (let i = 0; i < 600; i++) stepAircraft(jet, { go: { x: 100, y: 40 } }, 1 / 60)
console.log(jet.speed * jet.unit > 57, jet.wreck)            // => true null

downed(heli)
while (heli.wreck === null) stepAircraft(heli, {}, 1 / 60)
console.log(heli.above, fireAircraft(heli))                  // => 0 null
```

- **`height`** is how high to fly, in squares above the ground. 0 lands. A helicopter starts its rotor, climbs, hovers and sets down.
- **`go`** is a point. A helicopter stops there, and `stepAircraft` gives back `true`. A plane is never slower than its stall speed: it flies past and comes round again.
- **A plane takes off** from the ground when you give it a height. It needs a few hundred metres of clear ground.
- **Without a point, use the sticks:** `drive`, `turn`, and `aside` for a helicopter.
- **`aim`** turns the gun of a helicopter or the B-17. A fixed gun takes it only when the target is just ahead, so give it in every step.
- **`release`** lets go of `'rockets'`, `'bombs'` or `'missiles'`, or gives back `null`. Bomb doors open first, so call it until something comes.
- **`downed`** shoots it down. It falls, and is a wreck where it hits the ground.
- **Hits are your rule.** `struck` and `covers` are for what drives.

The picture is the same as for a tank. `vehicles.make('apache')` draws it, and `move` takes the aircraft. If your game moves things by its own rules, give
`move` plain numbers: `{ x, y, z, yaw, pitch, bank, rev, wreck }`. Those left out are 0, and `wreck` is null. `rev` is how fast the rotor turns, from 0 to 1: full speed when you leave it out. The wheels (`gear`)
fold up by themselves more than 5 metres over the ground.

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
- **A gunner** can stand in the Humvee, the jeep or the half-track: `picture.seat.add(person.root)`, and each frame `person.move({ time, act: 'pistol-aim', at: 0 })` puts their hands on the gun. Name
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

The vehicles, trains, guns and aircraft are free for any use (CC0). They were built in code from real measurements, and carry no party symbols and no unit badges. `vehicle-art` copies `SOURCES.txt` and
the licence of the drawing code (MIT) next to the art. Keep them there.
