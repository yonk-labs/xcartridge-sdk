# Concepts

The runtime is a small state machine. You give it rules. It decides when they
run, and it keeps the record needed to save and replay them.

## State and rules

A game is an object with five functions, plus one optional one.

| Function | Job |
| --- | --- |
| `init(seed)` | Make a new state. |
| `step(state, commands, dtSeconds)` | Apply one tick and return the state. |
| `project(state)` | Pick what the screen needs. |
| `encode(state)` | Turn state into data that can be saved. |
| `decode(raw, saveVersion)` | Check saved data and turn it back into state. Throw if it is wrong. |
| `legal(state, command)` | Optional. Return false to drop a command. |

`step` may change the state in place or return a new one. `view()` always
returns a copy of `project(state)`, so keep that projection small. The state and
command arguments must survive `structuredClone`.

## Manifest

`createRuntime` checks the manifest and throws on unknown fields.

| Field | Rule |
| --- | --- |
| `id` | Lower case letters, digits and dashes. Starts with a letter, two characters or more. |
| `version` | Three numbers, such as `1.0.0`. |
| `saveVersion` | A positive integer. Raise it when the save shape changes. |
| `scheduler` | One of the five below. Leaving it out means `fixed`. |
| `tickHz` or `tickMs` | Only for the clock schedulers. |
| `renderer` | `canvas2d`, `webgl` or `dom`. A label. The SDK does not render for you: see [engines](engines.md). |
| `offline` | `true` or `false`. A label. |
| `profile` | Optional. One of `casual`, `puzzle`, `city-tycoon`, `career-franchise`, `action`, `strategy`, `adventure`, `fleet`. |
| `budgets` | `initialJsKB`, `maxDpr` (1 to 3) and optional `firstPlayableKB`. |

## Commands and ticks

All player input reaches the rules as a command: `{tick, seq, type, args}`.
Ticks start at 1. `seq` starts at 0 and orders commands within one tick. Queue a
command for `runtime.tick + 1` or later. A command for a past tick throws.

If your rules throw on a command, the error reaches you once and the game goes on without that command. It is not in the next save either. Check a
command in `legal`, so a bad one never gets as far as `step`, which may have changed half the state by the time it throws.

```js
import { createRuntime } from '@xcartridge/runtime'

const manifest = { id: 'counter', version: '1.0.0', saveVersion: 1, scheduler: 'move',
  renderer: 'dom', offline: false, budgets: { initialJsKB: 100, maxDpr: 2 } }
const rules = {
  init: () => 0,
  legal: (total, command) => command.args > 0,
  step: (total, [command]) => total + command.args,
  project: total => total, encode: total => total, decode: total => total,
}
const game = createRuntime(manifest, rules, 7)

game.enqueue({ tick: 1, seq: 0, type: 'add', args: 5 })
console.log(game.step(), game.view()) // => true 5
game.enqueue({ tick: 2, seq: 0, type: 'add', args: -1 })
console.log(game.step(), game.view(), game.tick) // => false 5 1
```

A rejected command uses no time.

## The five schedulers

| Scheduler | Time passes when | You call | Use it for |
| --- | --- | --- | --- |
| `fixed` | The clock runs, at `tickHz` 20, 30 or 60 | `frame(now, beforeTick)` | Action, platformers, tower defense |
| `timed-puzzle` | The clock runs, every `tickMs` (1 to 10000) | `frame(now, beforeTick)` | Falling pieces, countdown boards |
| `move` | The player makes a move | `enqueue`, `step()` | Puzzles |
| `turn` | The player ends a decision | `enqueue`, `step()` | Tactics, card games |
| `calendar` | You schedule periods | `decide`, `schedule`, `drain` | Management and tycoon games |

`move` and `turn` behave the same in the runtime. Both take one command per
tick. Pick the name that fits your game.

How to choose:

- Does something happen while the player does nothing? Use a clock scheduler.
  Use `timed-puzzle` if the step is slow or uneven, such as 250 ms.
- Does the player fill in days, weeks or months? Use `calendar`.
- Otherwise use `move` or `turn`.

## Clock games

Call `frame` once per animation frame with its timestamp. The runtime steps the
rules as many times as are due. It counts at most 100 ms of elapsed time and
runs at most three ticks per call. Time it throws away adds up in `droppedMs`,
so a slow device plays slower and does not spiral. `alpha` is how far you are
between ticks, for smooth drawing.

`beforeTick(tick)` is the place to queue input for that tick.

```js
import { createRuntime } from '@xcartridge/runtime'

const manifest = { id: 'runner', version: '1.0.0', saveVersion: 1, scheduler: 'fixed', tickHz: 20,
  renderer: 'canvas2d', offline: false, budgets: { initialJsKB: 100, maxDpr: 2 } }
const rules = {
  init: () => ({ x: 0 }),
  step: (state, commands, dt) => ({ x: state.x + (commands[0]?.args ?? 0) * 100 * dt }),
  project: state => state, encode: state => state, decode: state => state,
}
const game = createRuntime(manifest, rules, 1)
const steer = tick => game.enqueue({ tick, seq: 0, type: 'steer', args: 1 })

game.frame(0, steer) // the first call only sets the start time
console.log(game.frame(100, steer), game.view().x) // => 2 10
console.log(game.frame(1100, steer), game.droppedMs) // => 2 900
```

For a fast-forward button, pass a speed: `game.frame(now, steer, 4)`. It runs the same ticks,
only sooner. A pause stops it between two ticks. Do not call `step()` in a loop for this,
because that runs past a report or an alarm.

In a browser, pass the `requestAnimationFrame` timestamp. `ui.mountScene` can
run that loop for you. See [Screens, input and sound](screens-input-sound.md).

## Calendar games

A decision uses one tick but no calendar period. A period calls `step` with an
empty command list. See [Management games](management-games.md).

## Pause reasons

`runtime.paused` is `null` or one of these.

| Reason | Meaning |
| --- | --- |
| `user` | The player paused. This is the default for `pause()`. |
| `hidden` | The tab or app went to the background. |
| `blur` | The window lost focus. |
| `scene` | Your game left the screen, or the runtime was disposed. |
| `restore` | The runtime was created from a save. |

While paused, `frame` and `drain` do nothing and `step` returns false. `enqueue`
still accepts commands, so throw away held input yourself. `decide` also works
while paused, so a player can plan with the clock stopped. Call `resume()` to
continue.

If your `frame` callback can open a menu that pauses the game, check
`game.paused` before you enqueue. That tick will not run, and its command would
stay behind and clash with the next one.

## Determinism

The same seed, the same rules and the same commands give the same state, as
long as your rules keep to these:

- Do not read `Math.random`, `Date.now` or the DOM inside `step`.
- Use `makeRng(seed)` and keep its `state()` number in your game state.
- Use `streamRng(seed, 'loot', day)` to give each purpose its own numbers. A new
  purpose, or more draws for one, then leaves the others alone. Changing a list still
  changes what old seeds pick from it, so keep the old list for shared challenges.
- Do not keep game data in variables outside the state.

```js
import { makeRng } from '@xcartridge/runtime'

const first = makeRng(42)
const a = first()
const saved = first.state()
const b = first()
console.log(makeRng(42)() === a, makeRng(saved)() === b) // => true true
```

Floating point math can differ between JavaScript engines for functions such as
`Math.sin`. Prefer integers for money and for anything you compare across
devices. `testkit.replay` runs a command list from scratch. See
[Testing and balance](testing-and-balance.md), and for physics
[a library that gives the same crash everywhere](engines.md#with-a-physics-library).

## Heavy work

`replaceableWorker` from `runtime` runs one web worker job at a time and kills
the old one when a new job starts. `latestJob` tags requests so you can ignore a
late reply.
