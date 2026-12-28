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
- **Foe roles** are `rush`, `shoot`, `lob` and `brute`. Each stands in `windup`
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
- **Saves:** the state is plain JSON. Call `checkState(world, saved)` in `decode`.
- **Retries:** call `calm(state)` on the copy you go back to. Otherwise the attack that
  was in the air at the checkpoint lands again.

The `retro-fps` sample shows how to draw it on a 2D canvas, and how to ask for the
mouse from a click, pause when it is lost and play on when the browser says no.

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
