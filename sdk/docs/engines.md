# Phaser, three.js and other engines

The SDK adds to your engine. It does not replace it. Phaser, three.js and others draw and move things, and do it well. The SDK decides
what happens in the game, and never draws. So your rules, saves and tests stay the same, whatever puts the picture on the page.

**See it:** the `engines` sample, Bee Line, is one game drawn by Phaser 4 and by three.js. A button switches between them in the
middle of a round, or shows both at once.

```sh
npx xcartridge new my-game --starter engines
```

## Who does what

| Xcartridge | Your engine |
| --- | --- |
| Rules, in fixed ticks | Sprites, models, cameras, light |
| Saves, pause, replay | Particles, tweens, shaders |
| Buttons that players can change | Its own input, if you prefer it |
| Scripted players and balance tests | Nothing: they run without a screen |

Three habits keep the two apart:

1. **The rules import no engine.** Positions are plain numbers, in meters or squares, not sprites.
2. **The engine only reads.** It gets the state, and draws it. A choice of the player goes to the rules as a command.
3. **Effects come from news.** The rules write down what happened, such as `{ id: 12, type: 'sting' }`. The engine shakes the camera
   when it sees a new `id`. A sound works the same way.

## The rules

These are the rules for both examples below: a dot that moves and turns around at the walls. Save them as `rules.js`. They run as they
are, with no page at all.

```js
import { createRuntime } from '@xcartridge/runtime'

const manifest = { id: 'dot', version: '1.0.0', saveVersion: 1, scheduler: 'fixed', tickHz: 30,
  renderer: 'webgl', offline: false, budgets: { initialJsKB: 700, maxDpr: 2 } }
const rules = {
  init: () => ({ x: 0, speed: 0 }),
  step(dot, commands, dt) {
    for (const { type, args } of commands) if (type === 'push') dot.speed = args
    dot.x += dot.speed * dt
    if (Math.abs(dot.x) > 4) { dot.x = 4 * Math.sign(dot.x); dot.speed *= -1 }
    return dot
  },
  project: dot => dot, encode: dot => dot, decode: dot => dot,
}
export const game = createRuntime(manifest, rules, 1)

game.enqueue({ tick: 1, seq: 0, type: 'push', args: 3 })
for (let i = 0; i < 30; i++) game.step()
console.log(game.view().x.toFixed(1)) // => 3.0
```

## With Phaser

Let the scene drive the clock. `update` gives the time to `game.frame`, which runs as many ticks as are due. `alpha` says how far you
are between two ticks, so the picture is smooth on a fast screen.

```js no-run
import * as Phaser from 'phaser'
import { game } from './rules.js'

class Field extends Phaser.Scene {
  create() {
    this.before = this.now = game.view()
    this.dot = this.add.circle(0, 180, 20, 0xffc62e)
    this.input.on('pointerdown', () => { this.push = 3 })
  }
  update(time) {
    const ran = game.frame(time, tick => {
      this.before = game.view()
      if (this.push) game.enqueue({ tick, seq: 0, type: 'push', args: this.push })
      this.push = 0
    })
    if (ran) this.now = game.view()
    this.dot.x = 320 + 64 * Phaser.Math.Linear(this.before.x, this.now.x, game.alpha)
  }
}
new Phaser.Game({ width: 640, height: 360, scene: Field, parent: 'stage' })
```

- **Physics:** do not let Arcade or Matter move things that the rules move. Use them for sparks and debris that change nothing. When
  physics decides who wins, it goes in the rules: see [below](#with-a-physics-library).
- **Scenes:** pause the rules with `game.pause()` when you leave the scene, and call `game.resume()` when you come back.

## With three.js

There is no scene clock, so use the page's own.

```js no-run
import * as THREE from 'three'
import { game } from './rules.js'

const renderer = new THREE.WebGLRenderer(), scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(45, 640 / 360)
renderer.setSize(640, 360); document.querySelector('#stage').append(renderer.domElement); camera.position.z = 10
const dot = new THREE.Mesh(new THREE.SphereGeometry(0.4), new THREE.MeshBasicMaterial({ color: '#ffc62e' })); scene.add(dot)

let before = game.view(), now = before, push = 0
addEventListener('pointerdown', () => { push = 3 })
renderer.setAnimationLoop(time => {
  const ran = game.frame(time, tick => {
    before = game.view()
    if (push) game.enqueue({ tick, seq: 0, type: 'push', args: push })
    push = 0
  })
  if (ran) now = game.view()
  dot.position.x = THREE.MathUtils.lerp(before.x, now.x, game.alpha)
  renderer.render(scene, camera)
})
```

More on 3D: [light, few draw calls and a lost graphics chip](action-and-strategy.md#in-3d-with-threejs), and [towns and rooms](places.md), whose
`places-view` module draws with three.js. Without it, a town is plain grids that Phaser can draw too.

## With a physics library

**See it:** the `physics` sample, Last Straw. A scarecrow fires pumpkins at the crows in eight sheds. [Planck](https://github.com/piqnt/planck.js)
moves every plank and crate. The rules decide what counts as a hit, a break or a win.

```sh
npx xcartridge new my-game --starter physics
```

A physics world that decides the game brings three problems. This is how the sample solves them.

**Saving in the middle of a crash.** A physics world is not plain data, so it does not fit in a save. The state holds how everything lay
before the shot, the shot, and how many ticks ago it was fired:

```js no-run
const state = {
  pieces: [{ k: 'crate', x: 13, y: 0.5, a: 0, hurt: 0 }],
  shot: { kind: 'pumpkin', angle: 200, power: 600, t: 47, tap: null },
}
```

Loading builds the world again, fires the same shot and runs 47 ticks. A whole shot takes about 15 milliseconds on a desktop
computer, and 40 at the most, so nobody notices.

**The same crash on every device.** Browsers round `Math.sin`, `Math.cos` and `Math.atan2` differently, in the last digit. In a falling
stack that is enough: the same shot ended differently in Chromium and in Firefox. The sample's copy of Planck has its own versions, made
of plus and times only, and ends the same in Node, Chromium, Firefox and WebKit. `tools/sdk/planck.mjs` makes that copy. Rapier
[promises the same result](https://rapier.rs/docs/user_guides/javascript/determinism) without changes, for a bigger download.

**Levels that can be won.** A solver fires at each shed until every crow is gone, and stores the shots. The tests fire them again, so a
change to a weight or a level that breaks one shows up at once. It keeps the answer that still works when the aim is a little off.
A finger is never exact, and an answer that needs an exact finger is not an answer.

## Good to know

- **Characters for Phaser:** the [people page](people.md) makes sprite sheets with a list that Phaser loads.
- **SVG pictures:** give the file a `width` and a `height`. Without them three.js gets a picture of size zero, and the surface stays black.
- **Sharpness:** `resolutionController` works for both. In Phaser, pass the new size to `game.scale.resize`.
- **Two engines on one page** is only for showing. Each needs its own download, memory and graphics context.
- **Other engines:** PixiJS, Babylon.js, PlayCanvas and plain canvas or HTML use the same three lines: `frame`, `view`, `alpha`. We test
  Phaser 4.3 and three.js 0.187.
