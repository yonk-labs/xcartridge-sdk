# Action and strategy

For real time games use the `fixed` scheduler. For turn based tactics use
`turn`. These packages are pure functions. You draw the results.

## Platformer

`platformer` is a fixed step controller: one `step` is one 60 Hz frame. Use
`tickHz: 60`. It has coyote time, jump buffering, variable jump height and
one-way platforms. Input is a bit mask `INPUT.L`, `R`, `J`, `D`. Your level is
an object with `tileAt(col, row)` returning `empty`, `solid`, `oneway` or
`hazard`.

```js
import { createState, step, runTape, parseScript, INPUT } from '@xcartridge/platformer'

const level = {
  width: 20, height: 6, spawn: { col: 1, row: 4 }, exit: { col: 8, row: 4 },
  tileAt: (col, row) => (row === 5 ? 'solid' : 'empty'),
}
const state = createState(level)
for (let frame = 0; frame < 30; frame++) step(level, state, INPUT.R)
console.log(state.status, state.body.x > 40) // => alive true

console.log(runTape(level, parseScript('R90')).state.status) // => won
```

`step` changes the state in place, so clone it with `cloneState` inside runtime
rules. Speeds above one tile per frame are not supported. `runTape` with a
script is a good level test.

## First-person shooter

`fps` holds the rules of a shooter seen through the player's eyes. It draws
nothing. One `step` is one 60 Hz tick, and a flat raycaster or a 3D scene can
show the same state. A cell is 1 wide, `x` goes right, `y` goes down the text and
`z` goes up. Angle 0 looks along `x`, and a positive turn goes right.

```js
import { makeMap, makeWorld, createState, explore, step } from '@xcartridge/fps'

const map = makeMap({
  rows: ['#########', '#s..D..r#', '#########'],
  legend: { '#': { wall: 'brick' }, D: { door: 'oak' }, s: { thing: 'start' }, r: { thing: 'rat' } },
})
const world = makeWorld({
  map, items: {},
  guns: { nailer: { damage: 10, wait: 12, clip: 8, reload: 60 } },
  foes: { rat: { role: 'rush', hp: 20, damage: 5, speed: 0.03, radius: 0.25, tall: 0.6, range: 0.8, windup: 24, rest: 40 } },
})
console.log(explore(world).missed.length) // => 0

const state = createState(world, 7), heard = new Set()
for (let tick = 0; tick < 240; tick++) {
  step(world, state, { y: tick < 60 ? 1 : 0, fire: true })
  for (const event of state.events) heard.add(event.type)
}
console.log(state.foes[0].mode, heard.has('door'), heard.has('reload')) // => broken true true
```

- **Input** is `{ x, y, turn, look, fire, reload, gun }`. `x` and `y` run from -1
  to 1. `turn` and `look` are radians for this tick.
- **`step` changes the state in place.** Read `state.events` after every step,
  also when two run in one frame.
- **Five moves are ready.** Give the `player` of `makeWorld` the ones your game has, and send them in the input:

  | In `player` | In the input | What it does |
  | --- | --- | --- |
  | `run: 1.5` | `run`, held | That much faster, straight ahead. Not while firing |
  | `crouch: { tall, eye, speed }` | `crouch`, one tick | Lower and slower until pressed again. Low furniture hides you, shots spread less, and sleeping foes notice you later |
  | `prone: { tall, eye, speed, rise }` | `prone`, one tick | Lies down. Slowest, steadiest and hardest to hit from far away. `rise` ticks to get up on the knees, and no dodge, run or kick before that |
  | `dodge: { ticks, safe, speed, rest }` | `dodge`, one tick | A quick dash the way you walk. Nothing hurts during the first `safe` ticks |
  | `kick: { damage, reach, push, wait }` | `kick`, one tick | Lands after 6 ticks, pushes a foe away and breaks off its attack. A `brute` does not move |

  `stature(world, player)` is how tall the player is now, and where the eyes are: put the camera there. The events are `dodge`, `dodged` when something
  went past, and `kick`.
- **Foe roles** are `rush`, `shoot`, `lob`, `brute` and `ride`, on horseback. Each stands in `windup`
  before it hits. Show that. A boss is a foe with `phases`.
- **`state.marks`** are the areas a burst or a charge will hit. Draw them from the
  tick they appear. Someone who leaves in time is never hit.
- **Shots check height.** Give floor heights with `heights`, rows of digits as
  large as the map. Leave it out for a flat game.
- **Aim help** is an angle in `state.player.aid`. The sample uses 0.05 for a mouse
  and 0.12 for touch. Let the player turn it off.
- **`explore`** walks the map with the keys it finds and lists what cannot be
  reached. Test every level with it.
- **`hiddenSpot`** finds a place near the player and out of sight, for foes that
  arrive late.
- **Saves:** the state is plain JSON. Call `checkState(world, saved)` in `decode`. If an update may change your maps, ask `mapMoved(world, saved)` first and put the player at the way in, so a moved wall never costs anybody their game.
- **Retries:** call `calm(state)` on the copy you go back to. Otherwise the attack that
  was in the air at the checkpoint lands again.

### Cover

Low things hide a player who kneels, and somebody who kneels can fire over them. Without a price that is a wall in one direction: nobody can hit back.
Three settings make it a fight. Leave them out and nothing changes.

```js
import { addFoe, coverNow, createState, foeInCover, makeMap, makeWorld, step } from '@xcartridge/fps'

const rows = ['##############', '#s...........#', '#............#', '#............#', '##############']
const heights = ['00000000000000', '00006000060000', '00006000060000', '00006000060000', '00000000000000']
const world = makeWorld({
  map: makeMap({ rows, heights, unit: 0.1, legend: { '#': { wall: 'brick' }, s: { thing: 'start' } } }), items: {},
  guns: { nailer: { damage: 10, wait: 12 } },
  player: { tall: 1.5, eye: 1.4, crouch: { tall: 0.95, eye: 0.82, speed: 0.5, peek: 40 }, prone: { tall: 0.36, eye: 0.3, speed: 0.2, rise: 30 } },
  foes: { guard: { role: 'shoot', hp: 60, damage: 10, speed: 0.04, radius: 0.3, tall: 1.5, range: 14, keep: 7, windup: 40, rest: 60, shotSpeed: 0.2, cover: { tall: 0.9, stay: 480 } } },
})
const state = createState(world, 7), guard = addFoe(world, state, 'guard', 11.5, 2.5, true)
state.player.x = 3.5
state.player.y = 2.5
let hidden = false
for (let tick = 0; tick < 300; tick++) { step(world, state, { crouch: tick === 200 }); hidden ||= foeInCover(world, state, guard) }
console.log(hidden, coverNow(world, state)) // => true low
```

| Setting | What it does |
| --- | --- |
| `cover: { tall, stay }` on a foe that shoots or lobs | It runs to something low, stays down behind it, comes up with its usual warning, fires and goes down. It leaves when the player gets round the side, when a burst lands close by, and after `stay` ticks. A near miss keeps it down for a moment, with the event `pin` |
| `peek` in `crouch` | Firing shows the player's head for that many ticks, and foes aim at it |
| `over: true` on a foe that lobs | Throws at a player it cannot see behind something low, so no place is good forever |
| `sway` on a foe that shoots | Its shots stray up and down a little. Somebody standing is hit all the same, somebody lying far away is often missed. A shot at somebody covered always goes into what covers them |
| `long` in `prone` | The room the legs need, for games that show the player from outside. Without it the player only kneels, with the event `cramped`. `lieRoom` says which way the legs fit |

- **One answer for everything:** `coverNow(world, state)` is `'open'`, `'low'`, `'wall'` or `null`. Foes see and shoot along the same line, so what the
  screen says is what happens. `coverFrom` asks about one foe or one point, and `foeInCover` says that a foe is down behind something.
- **Show it.** `stanceSign()` from `fps` is a small sign with the stance and a shield. Call `sign.show(state, coverNow(world, state), shotBlocked(world, state))`
  ten times a second. The last one says that the crate that hides you also stops your shot. Put
  a mark over a foe for whom `foeInCover` is true, or players shoot the crate and think the game is broken.
- **Give a foe in cover a longer `windup`,** and make it longer than `peek`. It is the time the foe is up and can be hit, and the time the player has to get
  their head down again. Fire in between, duck when they aim: that is the rhythm.
- **Not everybody should hide.** Shooters do, runners and brutes don't. Two who hide and one who runs in is a fight. Five who hide is a siege.

### On horseback

A horse you can ride and riders who come at you, for any game with streets or open ground. The stick becomes the reins. Looking and shooting stay free,
so the player can ride one way and fire the other.

```js
import { addFoe, createState, dismount, makeMap, makeWorld, mount, step, wideSpot } from '@xcartridge/fps'

const rows = ['#'.repeat(40), ...Array.from({ length: 12 }, (_, y) => '#' + (y === 6 ? 's' : '.') + '.'.repeat(37) + '#'), '#'.repeat(40)]
const world = makeWorld({
  map: makeMap({ rows, legend: { '#': { wall: 'brick' }, s: { thing: 'start' } } }), items: {},
  guns: { revolver: { damage: 17, wait: 20 } },
  player: { tall: 1.5, eye: 1.4, mount: { speed: 0.1, run: 1.55, gain: 0.0035, turn: 0.035, tall: 2.05, eye: 1.98, radius: 0.42, nose: 0.8, ram: { damage: 15, push: 1.5 } } },
  foes: { outrider: { role: 'ride', hp: 34, damage: 10, speed: 0.125, turn: 0.045, radius: 0.42, tall: 2.05, range: 14, keep: 2.6, windup: 48, rest: 84, shotSpeed: 0.21 } },
})
const state = createState(world, 7), horse = { x: 4, y: 7, yaw: 0 }
mount(world, state, horse)
for (let tick = 0; tick < 120; tick++) step(world, state, { y: 1, run: true })
console.log(state.player.x > 15) // => true
const left = dismount(world, state) // where the horse stands now: keep it in your save
console.log(left.x > 15) // => true
const far = wideSpot(world, state.player.x, state.player.y, 14)
addFoe(world, state, 'outrider', far.x, far.y, true)
```

| Setting | What it does |
| --- | --- |
| `mount` in `player` | `speed` at a trot, `run` for a gallop, `gain` per tick until it gets there, `turn` per tick. `tall` and `eye` are those of the rider. `nose` is how far the chest is ahead of the saddle |
| `ram` in `mount` | Whoever on foot is ridden into at a gallop is hurt and thrown aside, with the event `ram`. Without it the horse stops at people |
| `role: 'ride'` on a foe | Gallops past at the distance `keep`, fires on the way, turns round and comes again. `turn` is how tightly it turns |

- **You keep the horse.** The rules know a horse only while somebody sits on it. Where it waits is yours to save and to draw. `horseRoom(world, state, at)`
  says whether it fits there, and `mount` returns false when it does not.
- **Nobody hurts a horse.** Only the rider can be hit. Let the horse run off when they fall.
- **Riders need room:** three cells of flat, open ground across. They never leave it, so an alley is safe from them. `wideSpot` finds the nearest such
  place, or one at least so far away, and returns null where a map has none.
- **A horse that stands around must never block the way.** Steer walkers round it. In a narrow street a solid horse shuts the player in.
- **Let riders come late.** Two of them beside a whole gang were too much for beginners in our tests, however weakly they shot: they draw the fire, and
  everybody else lives longer. As a second wave, in the place of two on foot, they left the difficulty where it was.
- **A warning helps.** Play hooves before a rider can be seen.
- **Turning makes some people queasy.** Turn the view with the horse at a steady pace, keep the bobbing small, and leave it out with reduced motion.

### Controls

`shooterControls` from the `input` module reads mouse, keys, touch and gamepad and
gives one answer per tick: a list of whole numbers that fits in a replay. It works
over the shoulder too.

```js no-run
import { shooterControls } from '@xcartridge/input'

const controls = shooterControls({
  field: $('view'), knob: $('stick'), fire: $('fire'), // the picture, the thumb stick, the fire button
  active: () => screen === 'play',
  settings,                                            // { speed: 1, invert: false }, read on every move
  guns: ['pistol', 'shotgun'],                         // in the order of the number keys
  bindings,                                            // from `createBindings`: which button does what
  actions: ['use', 'run', 'dodge'], early: { dodge: 9 }, // a dodge pressed 9 ticks too early still counts
  on: { lost: pause, toggle: what => what === 'map' ? showMap() : pause() },
})

// Every tick:
const [x, y, turn, look, buttons, gun] = controls.tick(player.guns, player.gun)
step(world, state, { x: x / 100, y: y / 100, turn: turn / 1e4, look: look / 1e4, fire: !!(buttons & 1), reload: !!(buttons & 2), gun: guns[gun] })
if (buttons & 4) use()  // actions are 4, 8, 16 and so on
```

- **`run` counts for as long as it is held.** With a thumb it starts when the stick is pushed well past its ring, and the knob gets the class `run`.
- **Ready to use:** WASD and arrows, F fires, R reloads, Q takes the next gun, M or Tab opens the map. On a gamepad the right trigger
  fires, X reloads, the shoulder buttons change guns, Y opens the map and Start pauses. `keys` and `pad` add to these or replace them.
- **Call `poll()` every frame,** also in menus. It returns the gamepad buttons a menu needs.
- **Call `clear()` and `release()`** when a menu opens.
- **Go back with `controls.back(play, event)`** from every way out of a menu: the button, Escape, P and Enter. It calls `play` once the mouse is
  aiming again. A browser refuses the mouse for about a second after Escape gave it back. A game that starts its clock without waiting leaves the
  player in a fight and unable to turn. With thumbs, keys only or a gamepad it calls `play` at once.
- **When the browser will not give the mouse,** `on.device('drag')` says so. Tell the player that dragging looks around.
- **Buttons on the screen** call `press('use')` or `choose(1)`. Wire them with `onPress`, so they work while the other thumb walks.

The `retro-fps` sample shows how to draw the rules on a 2D canvas.

### In 3D with three.js

The `fps` sample shows the same rules with three.js and real heights. It carries
its own small copy, `three.js`, with the license in `three.LICENSE.txt`.

```js no-run
// Rules to scene: x stays, height z becomes y, and y becomes z.
camera.rotation.order = 'YXZ'
camera.position.set(player.x, player.z + world.player.eye, player.y)
camera.rotation.set(player.pitch, -player.yaw - Math.PI / 2, 0)
drone.rotation.y = -foe.yaw // for a model that looks along +x
```

- **Heights:** a step up to `player.step` is walked up. Anything higher is a ledge:
  it can be jumped down and shot over, not climbed. Check with `walkField` that
  every place a player can fall to has a way on.
- **There is no ceiling** in the rules. Leave the sky open, or draw a roof that no
  shot can reach.
- **Few draw calls:** use one `InstancedMesh` for each kind of wall, floor and foe.
  The sample needs about 30 calls. Set `frustumCulled` to false on those that move.
- **No stutter in a fight:** make every material while loading, put one copy of
  each mesh in the scene, then call `renderer.compile(scene, camera)` and render
  once. Give a material to instanced or to plain meshes, not to both.
- **Marks on uneven floor:** the sample draws `state.marks` in the floor material, so
  they follow every step.
- **Lost graphics:** stop `webglcontextlost` with `preventDefault()`, pause, and warm up
  again on `webglcontextrestored`, after three.js has handled that event itself (a
  `setTimeout` is enough). If the renderer cannot start, say what is missing.

## Tower defense and waves

`makeLane(points)` turns a path into distances. `selectTarget` picks `first`,
`last`, `nearest` or `strongest`.

```js
import { makeLane, selectTarget } from '@xcartridge/tower-defense'

const lane = makeLane([{ x: 0, y: 0 }, { x: 10, y: 0 }, { x: 10, y: 10 }])
const enemies = [{ id: 'a', hp: 5, ...lane.at(4) }, { id: 'b', hp: 9, ...lane.at(14) }]
const tower = { x: 8, y: 2, range: 10 }
console.log(lane.length, selectTarget(tower, enemies, 'first').id) // => 20 b
console.log(lane.advance(18, 5).leaked) // => true
```

`waves` picks which threat comes next from the weakest part of the player's
defense. A new threat is refused (`null`) until you announce it with
`setPortent`, one wave ahead.

```js
import { createDirector, setPortent, applyWavePlan } from '@xcartridge/waves'
import { makeRng } from '@xcartridge/runtime'

const director = createDirector({
  threats: [{ id: 'flyers', counters: ['air'] }], waves: [], cadence: 100, rng: makeRng(5),
})
const defense = { axes: { air: 0.1, ground: 0.9 }, at: 100 }
console.log(director.tick(director.state, defense)) // => null

const ready = setPortent(director.state, 'flyers')
const plan = director.tick(ready, defense)
console.log(plan.threatId, plan.isIntroduction) // => flyers true
const state = applyWavePlan(ready, plan)
console.log(director.tick(state, { ...defense, at: 150 })) // => null
```

The last line is `null` because waves are at least `cadence` ticks apart. Save
the director state. Save your rng state too.

## Tactics on a grid

`tactics` has square grid cells, distances, lines, weighted reach and paths.
`sightClear(from, to, blocks)` is the test for sight and shots. Checking points
along the line, or walking `line`, lets shots through wall corners. Whole numbers are
tile middles, so pass cells as they are. For a pixel position pass `x / tileSize - 0.5`.
Pick 4-way (`neighbors4`, `manhattan`) or 8-way (`neighbors8`, `chebyshev`) and
keep them together.

```js
import { reachable, pathTo, neighbors4, inBounds, key } from '@xcartridge/tactics'

const walls = new Set(['1,0', '1,1'])
const reach = reachable({ x: 0, y: 0 }, 6,
  cell => neighbors4(cell).filter(c => inBounds(c, 4, 3)),
  (from, to) => (walls.has(key(to)) ? Infinity : 1),
  key)
console.log(reach.has('2,0'), reach.get('2,0').cost) // => true 6
console.log(pathTo(reach, '2,0').join(' ')) // => 0,0 0,1 0,2 1,2 2,2 2,1 2,0
```

`zocStops` ends movement next to an enemy. `blockOccupied` stops units entering
taken cells. `line` is not symmetric, so check both directions if sight must be
mutual.

## Combat

`combat` has abilities, status effects and two-sided strikes.

```js
import { createCaster, startCast, tick, resolveAttack } from '@xcartridge/combat'

const fireball = { id: 'fireball', cooldown: 4, castTime: 1, resourceCosts: [{ resource: 'mana', amount: 30 }] }
const caster = createCaster([fireball])
const pool = { mana: 40 }
console.log(startCast(caster, fireball, pool).ok, pool.mana) // => true 10
console.log(tick(caster, [fireball], 1)[0].type) // => cast
console.log(startCast(caster, fireball, pool).reason) // => ON COOLDOWN

const knight = { hp: 20, stats: { attack: 8, defense: 2 } }
const raider = { hp: 12, stats: { attack: 3, defense: 2 } }
const hit = resolveAttack(knight, raider)
console.log(hit.damage, hit.defender.hp) // => 6 6
```

`startCast` and `tick` change the caster and the resource pool in place.

## Opponents that scale

`opponents.opponentCurve(tiers, levels)` sets enemy rank and gear by campaign
progress and difficulty. It never looks at the player's gear or win record. Tiers
start at 0.

```js
import { opponentCurve } from '@xcartridge/opponents'

const plain = { health: 1, equipment: [], skills: [] }
const guard = { health: 1.5, equipment: ['plate'], skills: [] }
const same = { health: 1, damage: 1, frequency: 1, promotion: 1 }
const spawn = opponentCurve(
  [{ at: 0, boss: guard, veteran: plain, elite: guard, veteranShare: 0, eliteShare: 0 },
   { at: 10, boss: guard, veteran: guard, elite: guard, veteranShare: 0.2, eliteShare: 0.1 }],
  { easy: { ...same, damage: 0.8 }, medium: same, hard: { ...same, health: 1.2 } })

console.log(spawn(0, 'medium', 0.05).rank, spawn(12, 'medium', 0.05).rank) // => regular elite
console.log(spawn(12, 'easy', 'boss').damage) // => 0.8
```

Pass a roll from your own rng, at least 0 and below 1. Save the rank and gear
with the enemy. Measure the result as described in
[Testing and balance](testing-and-balance.md).

## Replays

`input.encodeTape(frames, maxTicks)` packs per-tick input numbers (0 to 8191)
into a short string for a challenge link. Re-run the game from a clean state to
get the score. Put the rules version and seed next to it. A replay is fine for
friendly play. It cannot prove that a person made the inputs.

```js
import { encodeTape, decodeTape } from '@xcartridge/input'

const tape = encodeTape([2, 2, 2, 6, 6, 0], 900)
console.log(tape.length, decodeTape(tape, 900).join()) // => 9 2,2,2,6,6,0
```

## Samples

`platformer`, `retro-fps`, `fps`, `tower-defense`, `tactics`, `survivor`,
`fighter` and `rts-survival`. See [Samples](samples.md).
