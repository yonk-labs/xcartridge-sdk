# Screens, input and sound

The SDK does not draw your game. It handles the parts around the drawing: pause,
buttons, keys, gamepads, sound and frame cost.

## Buttons and lists

`tileButtons(root, columns, rows, onSelect)` fills a grid with real buttons.
`choiceList(root, count, onSelect)` makes a summary line and a fixed set of
rows. Both keep the same nodes across updates, so focus and touch targets stay
put. You supply the CSS.

```html
<div id="shop"></div>
```

```js
import { choiceList } from '@xcartridge/ui'

let coins = 12
const menu = choiceList(document.querySelector('#shop'), 2, row => {
  if (row === 0) coins += 1
  else coins -= 10
  draw()
})
function draw() {
  menu.render(coins + ' coins', [
    { text: 'Sweep the floor' },
    { text: 'Buy a lantern (10)', disabled: coins < 10 },
  ])
}
draw()

const buttons = document.querySelectorAll('#shop button')
buttons[1].click()
console.log(coins, buttons[1].disabled) // => 2 true
menu.dispose() // call this when you leave the screen
```

For a board, give the root `display: grid`:
`tileButtons(root, 8, 8, cell => select(cell))`. It returns `cells` and
`dispose()`.

## Panels that refresh while you play

Setting `innerHTML` on a timer throws away every button in the panel. A tap in
progress is lost and keyboard focus jumps. `patch(root, html)` changes only what
differs and keeps the buttons that are still there.

```html
<div id="stock"></div>
```

```js
import { patch } from '@xcartridge/ui'

const stock = document.querySelector('#stock')
const draw = goods => patch(stock, goods.map(([id, price]) =>
  `<button data-key="${id}">${id} $${price}</button>`).join(''))

draw([['apples', 3], ['pears', 5]])
const pears = stock.querySelector('[data-key=pears]')
pears.focus()
draw([['pears', 6]])
console.log(document.activeElement === pears, pears.textContent) // => true pears $6
```

- Give rows that come, go or move a unique `data-key`.
- Listen for clicks on the root, not on each button.
- Put `data-keep` on a canvas, on anything else your own code draws into, and on a
  `<details>` or checkbox whose state only the player sets.
- A tap held on a row while that row moves can be lost. Sort when the player asks.
- Escape names and other text players type before you put them in the HTML.

- A `<details>` fold or a `<dialog>` stays open or closed as the player left it.

## Ask before a big step

"Retreat" that turns into "Yes, retreat" sits under the same pointer, so a double click
answers its own question. `askFirst()` ignores the second half of a double click.

```js
import { askFirst } from '@xcartridge/ui'

const sure = askFirst()
const retreat = () => sure.tap('retreat') ? 'battle lost' : 'Really retreat?'
console.log(retreat(), '|', retreat()) // => Really retreat? | Really retreat?
await new Promise(done => setTimeout(done, 520))
console.log(retreat()) // => battle lost
```

Call `clear()` when the player does something else. `asking` tells you which question to draw.

## Loading and animation

A scene that loads art and then plays events can freeze: the player acts during the
load, or a resize removes a sprite in the middle of its animation. `playback()` handles
both. `play` waits for the latest `show`, and a new `show`, `play` or `cut` ends the
running one, even if its animation never finishes.

```js
import { playback } from '@xcartridge/ui'

const stage = playback(), log = []
stage.show(async signal => {
  await Promise.resolve() // load art here
  if (!signal.aborted) log.push('built')
})
console.log(stage.busy, stage.playing) // => true false
console.log(await stage.play(() => { log.push('played') }), log.join()) // => true built,played
```

Refuse commands while `busy`. Call `cut()` when the player leaves the screen.

## Pause and resume

`mountScene(runtime, controls, hooks, options)` owns the animation frame loop
and pause. You give it a pause button, a resume button and an overlay. It pauses
on Escape, window blur and a hidden tab. A hidden tab also calls `checkpoint`.

| Hook | When |
| --- | --- |
| `renderFrame(time)` | Each frame while running. Call `runtime.frame(time)` here. |
| `release()` | On pause, resume and dispose. Drop held input. Required. |
| `suspend(paused)` | After pause or resume. Stop sound here. |
| `checkpoint()` | When the tab is hidden. |
| `dirty()` | Return false to skip that save when nothing changed. |
| `dispose()` | Once, from the host's `dispose()`. |

For a game with no clock, pass `{ autoResume: true }`. Coming back to the tab
then continues. A pause the player chose still waits for them. If only some
screens have a clock, pass a function: `{ autoResume: () => screen !== 'battle' }`. An open
`<dialog>` gets Escape first.

```html
<button id="pause">Pause</button>
<div id="overlay" hidden><button id="resume">Resume</button></div>
```

```js
import { createRuntime } from '@xcartridge/runtime'
import { mountScene } from '@xcartridge/ui'

const manifest = { id: 'drift', version: '1.0.0', saveVersion: 1, scheduler: 'fixed', tickHz: 30,
  renderer: 'canvas2d', offline: false, budgets: { initialJsKB: 100, maxDpr: 2 } }
const game = createRuntime(manifest, {
  init: () => 0, step: n => n + 1, project: n => n, encode: n => n, decode: n => n,
}, 1)
const $ = selector => document.querySelector(selector)
const host = mountScene(game, { pause: $('#pause'), resume: $('#resume'), overlay: $('#overlay') }, {
  renderFrame: time => game.frame(time),
  release() {},
})

$('#pause').click()
console.log(game.paused, $('#overlay').hidden) // => user false
$('#resume').click()
console.log(game.paused, $('#overlay').hidden) // => null true
host.dispose()
```

## The same buttons in every game

`createBindings` gives a game its controls. The same thing is on the same button in every game that uses it: E opens a door, B
opens the pack, M the map, Escape pauses. Players can change every key, mouse button and gamepad button, and hints follow.

```js
import { createBindings } from '@xcartridge/input'

const controls = createBindings({
  id: 'my-game', actions: ['up', 'down', 'left', 'right', 'use', 'bag', 'pause'],
  labels: { use: 'Open or talk' },
})
console.log(controls.text('{use} opens doors.')) // => E opens doors.
console.log(controls.text('{use} opens doors.', 'pad')) // => A opens doors.

controls.set('use', 'keys', 'KeyF', 'KeyE') // F instead of E. Without the last one it is added.
console.log(controls.text('{use} opens doors.')) // => F opens doors.
console.log(controls.actionOf(new KeyboardEvent('keydown', { code: 'KeyF' }))) // => use
```

| Action | Keys and mouse | Gamepad |
| --- | --- | --- |
| Walk | W A S D, arrows | Left stick |
| Look | Mouse, arrows | Right stick |
| `use`: open, talk, take, choose | E, Enter | A |
| `jump` | Space | A |
| `dodge` | Space | B |
| `run`, held | Shift | Press the left stick |
| `crouch`: kneel | C | D-pad down |
| `prone`: lie down | Z | D-pad left |
| `melee`: a kick or a blow up close | X, V | Press the right stick |
| `fire` | Left mouse, F | RT |
| `reload` | R | X |
| `heal` | H | D-pad up |
| `next`, `previous` | Q, mouse wheel | RB, LB |
| `punch`, `kick`, `grab`, `special` | J, K, L, I | X, Y, B, RB |
| `bag`, `map`, `journal`, `skills` | B, M, J, K | Y, Select |
| `cancel`, `undo`, `endTurn` | X, U, T | B, none, X |
| `pause` | Escape, P | Start |

- **Name only the actions your game has.** For one of your own, add it with `more`. Look at the table first.
- **Write hints with `text`**, never with a key in the words. `{use}` becomes the button the player has now, on the device they use.
- **Two actions of one game never share a button.** If both want A, the one you name first gets it and the other gets its next choice.
  When a player changes one, `set` says which action lost its button. Escape always pauses.
- **Changes stay on the device**, apart from the save.

**A screen to change them.** Put a Controls button in your settings:

```js no-run
import { openControls, touchStyle } from '@xcartridge/input'
touchStyle(controls)
settingsButton.onclick = () => openControls(controls, { look: true, touch: true })
```

`look` adds look speed and up and down swapped. `touch` adds the stick for the right thumb and larger buttons: `touchStyle` puts the
class `lefty` and the number `--touch` on the page for your CSS.

**Which reader to give it to:**

| Your game | Use |
| --- | --- |
| First or third person | `shooterControls({ ..., bindings: controls })` |
| Runs in ticks, such as a platformer | `bindInput(root, config, controls.keys, active)` and `pollPad(pad, controls.pad)` |
| Menus, cards, boards, maps | `listen(controls, { go(action, event) { ... } })` |

`listen` also walks a gamepad through the buttons on the page. A direction goes to your `go` first. Return `false` from it, and the
gamepad moves to the next button instead. While a dialog is open, B closes it. For the menus of the first two kinds, give `walkMenu` what your gamepad
reader returned. When a key opens another screen, check `event.defaultPrevented` in your own key listener, or that one press also
counts on the new screen.

## Keys and touch

`bindInput(root, config, keys, active)` maps key codes and `data-action`
elements to actions. A tap shorter than one tick still counts. Call `flush()`
once per tick. It returns `{ move, button }`: all active directions, and at most
one button chosen by your `priority` order. Opposite directions cancel.

A held button is in `button` on every tick, which suits a jump or a gun. For a menu or a
turn, use `pressed`: it lists each action once per press, or a held Enter ends a turn on
every frame. Also ignore a second End turn within about 300 ms, unless the player gave an
order in between.

```js no-run
// a fragment of a game loop
const input = bindInput(document.querySelector('#controls'),
  { priority: ['jump'], opposites: [['left', 'right']] },
  { ArrowLeft: 'left', ArrowRight: 'right', Space: 'jump' },
  () => !game.paused)

game.frame(now, tick => {
  const { move, button } = input.flush()
  game.enqueue({ tick, seq: 0, type: 'input', args: button ? [...move, button] : move })
})
```

In HTML, `<button data-action="jump">Jump</button>` is enough for touch. Add
`touch-action: none` in CSS so a hold does not scroll the page. Call `clear()`
on scene changes. `TapLatch` is the same logic without the DOM.

**Buttons during play.** A browser sends a click only when one finger is down. A
player who holds a stick with the left thumb gets nothing from a Pause or Reload
button that uses `onclick`. Use `onPress` for those:

```js no-run
import { onPress } from '@xcartridge/input'
onPress(document.querySelector('#pause'), () => game.pause())
```

**Areas a finger drags across**, such as a look area or your own stick, need `noFling`. Without it, a button
tapped within about 0.3 seconds of a quick drag does nothing in Chromium. `mapPointer` already includes it.

```js no-run
import { noFling } from '@xcartridge/input'
noFling(document.querySelector('#view'))
```

Also set `touch-action: none` on the whole play screen. Without it, two thumbs on
two buttons zoom the page.

```js
import { TapLatch } from '@xcartridge/input'

const latch = new TapLatch({ priority: ['jump'], opposites: [['left', 'right']] })
latch.tap('jump')
latch.setHeld('left', true)
latch.setHeld('right', true)
console.log(JSON.stringify(latch.flush())) // => {"button":"jump","move":[],"pressed":["jump"]}
latch.setHeld('right', false)
console.log(JSON.stringify(latch.flush())) // => {"button":null,"move":["left"],"pressed":[]}
```

`stick(dx, dy, radius)` turns a drag into a vector of length 0 to 1 with a dead
zone.

## Maps and boards

`mapPointer(canvas, handlers)` turns mouse, touch and pen into four actions: tap, pan,
zoom and your own drag. A press that slips less than 10 pixels is still a tap.

```html
<canvas id="map" width="300" height="200"></canvas>
```

```js no-run
import { mapPointer } from '@xcartridge/input'

const view = { x: 0, y: 0, scale: 1 }
const remove = mapPointer(document.querySelector('#map'), {
  tap: at => select((at.x - view.x) / view.scale, (at.y - view.y) / view.scale),
  pan(dx, dy) { view.x += dx; view.y += dy },
  zoom(factor, at) {
    const next = Math.min(3, Math.max(0.5, view.scale * factor))
    // Keep the point under the fingers where it is.
    view.x = at.x - (at.x - view.x) * next / view.scale
    view.y = at.y - (at.y - view.y) * next / view.scale
    view.scale = next
  },
  // With a mouse, a left drag draws a selection box. A finger still moves the map.
  grab: (from, event) => event.pointerType === 'mouse'
    ? (to, state) => {
        if (state === 'move') drawBox(from, to)
        else { hideBox(); if (state === 'drop') selectInside(from, to) }
      }
    : undefined,
})
```

Right and middle drags always move the map. Positions are CSS pixels from the canvas
corner. Only these handlers should move the view: a map that recentres when the player
picks something feels broken. Point at an off-screen target instead.

## Gamepads

There are two ways. `bindInput(...).pollPad(pad, buttons)` maps button numbers
to the same actions as your keys. `standardPad()` is for twin stick games: one
reader per player, polled once per frame with a standard mapping Gamepad or
`null`. `connectedPad()` gives you that: the first pad in use, in any slot. It returns null
when the page may not use gamepads, where the browser's own call throws and can stop your
game. `poll` returns `move`, `aim`, bit masks `held` and `pressed` (bit 0 is the
bottom face button) and a one-frame `disconnected` flag. After `clear()` it
waits for every control to return to neutral.

`mountScene` stops your frames on pause, and your polling with them. It watches the Start
button itself and resumes on a new press.

```js
import { standardPad, stick } from '@xcartridge/input'

const pad = standardPad()
const fake = (down) => ({ id: 'test', index: 0, connected: true, axes: [1, 0, 0, 0],
  buttons: [{ pressed: down, value: down ? 1 : 0 }] })
console.log(pad.poll(fake(true)).pressed, pad.poll(fake(true)).pressed) // => 1 0
console.log(pad.poll(null).disconnected) // => true
console.log(stick(50, 0, 50).x, stick(2, 0, 50).x) // => 1 0
```

## Sound

`audioBus(maxVoices)` wraps Web Audio. Browsers allow sound only after a player
gesture, so call `unlock()` inside a `click`, `pointerup` or `keydown` handler. A touch
`pointerdown` does not count, and the game stays silent on phones. Then `prepare(name, render)`
builds a sound once and `clip(name)` plays it. Building inside the tap handler
delays everything after it. `clip` returns false and stays silent if the sound
is not ready. Buses are `master`, `music`, `sfx` and `ui`.

```js
import { audioBus } from '@xcartridge/audio'

const bus = audioBus()
console.log(bus.clip('tap')) // => false
bus.gain('master', 0.5)

document.addEventListener('click', async () => {
  const context = await bus.unlock()
  bus.prepare('tap', ctx => {
    const buffer = ctx.createBuffer(1, 2205, 44100)
    const data = buffer.getChannelData(0)
    for (let i = 0; i < data.length; i++) data[i] = Math.sin(i / 8) * (1 - i / data.length)
    return buffer
  })
  bus.clip('tap', 'ui')
})
```

For sound files, `await bus.load('hit', ['hit.ogg', 'hit.mp3'])` after `unlock()`. It tries each
address in turn, because older iPhones cannot play Ogg. It returns false when none worked, and
a later call tries again.

Keep calling `unlock()` on later taps, as above. A phone can stop the sound for a
call, and only another tap may start it again. Remove the listener when you call
`dispose()`.

A Bluetooth or HDMI speaker can take seconds to wake. `unlock()` waits for it up to half a
second and never holds the page. After that the game plays on and the sound joins in. A game
shown inside another site's page can still freeze for that long, unless the site adds
`allow="speaker-selection"` to the frame.

For a long music file, use an `<audio>` element and hand it to the bus:

```js no-run
const song = new Audio('song.mp3')
song.loop = true
await bus.unlock()
bus.stream(song, 'music', 0.6)
await song.play()
bus.fade(song, 0.2, 0.5) // under speech
```

`suspend(true)` pauses it and `suspend(false)` goes on. Do not set `song.volume`. iPhones
ignore it. An `<audio>` element stays with its first bus, so make a new one for a new bus.
Change songs while playing, not while suspended, or the old one starts again too.

`play` and `clip` take a level from 0 to 1 as the last argument. `fade(source,
level, seconds)` moves a playing sound to a new level. Use it to dip music under
speech or to swap one track for another.

Call `suspend(true)` on pause and `dispose()` when you are done. The package
also exports a pure mixer (`createAudioMix`, `duck`, `addLayer`, `playSfx`)
for games that run their own audio output.

## Frame cost

- `resolutionController(maxDpr)` lowers the canvas pixel ratio when frames stay late, and tries a step up again later.
  Each step up that does not last makes the next try wait longer, because every change stops the game for a moment.
  It never goes above 2. If the lowest ratio is no faster, the screen itself is slow and the full ratio comes back.
  For a 3D game, `resolutionController(2, 45, { least: 0.75, pixels: 2.6e6 })` with `ratio(devicePixelRatio, innerWidth * innerHeight)` never
  draws more than about 2.6 million pixels, which a laptop can do, and may go under 1. Only a window so large that `least` needs more,
  such as a whole 4K screen, gets more. A window of 2000 by 1070 on a sharp screen has 7 million pixels otherwise.
  Add `slowFrames: 10` to take a step down after ten consecutive frames slower than 15 FPS.
  A single long stall still leaves the picture alone.
- `menuAnimation(20)` limits decorative draws while menu input stays responsive.
  Pass the frame time and reduced motion setting to `draw`. Call `invalidate()` when
  the canvas changes size, the title reopens or new art arrives.
- `stackLabel(taken, label, height)` moves a label up until it covers no other.
- `idlePolicy(idleFps)` tells you when to skip a frame that would look the same.
- `frameObjective(player, target, min, max)` keeps a target clear of your HUD,
  one screen axis at a time, in CSS pixels.
- `warmup(items, prepare, signal)` does setup work in small slices.
- `assetVariant` picks an image size from an allowed list of origins.

```js
import { idlePolicy, frameObjective } from '@xcartridge/render-canvas'

const due = idlePolicy(10)
console.log(due(0, true), due(16, false), due(20, false, true)) // => true false true
const view = frameObjective(100, 900, 0, 400)
console.log(view.offset, view.marker, view.clipped) // => -100 400 true
```

When `clipped` is true, draw an arrow at `marker`. Translate the scene by
`offset`.

## Accessibility

Use real buttons with labels. Give changing status text `role="status"`. Keep
touch targets at least 44 pixels. Honor `prefers-reduced-motion`. The SDK does
not do these for you beyond using real buttons.
