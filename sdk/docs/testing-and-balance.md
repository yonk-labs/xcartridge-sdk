# Testing and balance

Rules with no DOM are easy to test. Run thousands of games in Node, then confirm
with real people.

## Which check do I need?

| Your question | The check | What you get |
| --- | --- | --- |
| Do my rules give the same game twice? | [`replay`](#replay) | A bug you can repeat from a number and a list of moves |
| Can this level be won at all? | [`findRoute`](puzzle-games.md#prove-a-level-can-be-won) | The winning moves, to keep and to test again |
| Does one way of playing always win? | [`comparePilots`](#compare-strategies-on-the-same-seeds) | Wins of several scripted players on the same luck |
| Is easy easy, and hard hard? | [`tuneDifficulty`, `assessDifficulty`](#check-difficulty) | Win rates against your target, with the margin of error |
| Is one stage too easy, or a wall? | [`auditCampaign`](#check-campaign-pacing) | The stages that stand out |
| Where does it drag? | [`auditPacing`](#check-a-playthrough-for-dead-stretches) | The longest stretch with no reward, nothing new or no rest |
| Can every quest be finished? | [`checkQuests`](quests.md#finding-a-trap-before-a-player-does) | Dead ends, and the shortest way into each |
| Can every door and corner be reached? | [`checkRegion`](places.md#a-town) | The squares of a made town that nobody can get to |
| Does a panel cover something the player needs? | [`targetObstructions`](#check-the-screen) | What is hidden, at which screen size |
| What did a real player do? | [`?log`](#record-a-real-play-session) and [`?debug`](#replay-a-debug-file) | Their session as text, and their game played again |
| Does it work on a real screen? | [Browser checks](#browser-checks) | A game played from the title to the end with real taps |
| Did I write something the kit already has? | [`audit`](command-line.md) | A list of the parts you use and the parts you could |

## A test suite for your game

These seven, in this order. The first three take minutes to write and catch the most.

1. **The same seed and moves give the same game.** [Replay](#replay) one short game twice.
2. **A save comes back the same,** in the middle of everything: a fight, a shop, a shot in the air. Keep one save of each version you release,
   and open them all.
3. **Every level or quest can be finished.** Store the winning moves, and play them in a test.
4. **Simple players get the results you expect.** One who does nothing, one who plays well with human hands, and one who skips your best idea.
   See [Pilots that find bad designs](#pilots-that-find-bad-designs).
5. **Each difficulty is near its target.** Use at least 100 games for each, and other seeds than the ones you tuned with.
6. **A scripted player finishes the game in a browser,** at 390 by 844 and 844 by 390, with taps and not with function calls.
7. **A person plays it,** and you read the log. The first six cannot tell you if it is fun.

Break a rule on purpose now and then, and see which test notices. If none does, that is the next test to write.

Each full sample has the rule tests in `sdk/tests/` and the browser player in `tools/sdk/playthroughs/`. Copy from the one closest to your game.

## Replay

`testkit.replay(manifest, rules, seed, commands, ticks)` runs from a fresh start
and returns the final snapshot. Use it to reproduce a bug from a seed and a
command list, and to check that two runs match. It throws on a missing or illegal
move in `move` and `turn` games.

```js
import { replay } from '@xcartridge/testkit'

const manifest = { id: 'dice', version: '1.0.0', saveVersion: 1, scheduler: 'turn',
  renderer: 'dom', offline: false, budgets: { initialJsKB: 100, maxDpr: 2 } }
const rules = {
  init: seed => ({ seed, total: 0 }),
  step: (s, [c]) => ({ ...s, total: s.total + c.args }),
  project: s => s, encode: s => s, decode: s => s,
}
const commands = [{ tick: 1, seq: 0, type: 'roll', args: 3 }, { tick: 2, seq: 0, type: 'roll', args: 4 }]
const a = replay(manifest, rules, 9, commands, 2)
const b = replay(manifest, rules, 9, commands, 2)
console.log(a.state.total, JSON.stringify(a) === JSON.stringify(b)) // => 7 true
```

## Record a real play session

Open any sample or new game with `?log` or `?debug` on the end of the address.
Play, then pause. A small panel offers **Copy**, **Export** and **Clear**, with a
box for a note. The SDK never sends the report. The player copies it or saves the
file, and passes it on themselves.

| | `?log` | `?debug` |
|---|---|---|
| For | Testers and players | You, chasing a bug |
| Records | Time in each scene, your events, errors, waits of 15 seconds or more, taps on disabled buttons, freezes, words such as `undefined` on the screen, and tap and frame times | The same, plus the starting save and every command |
| Export gives | A text file | A JSON file that replays the session |

The mode stays on in that browser until you open the game with `?log=off` or
`?debug=off`, which also deletes the recording. While it is off, nothing is recorded
or stored. Keys are counted, but the log never says which ones. Button labels are in the log, so a
label built from something the player typed is too. A debug file does
hold the player's save and every command, so tell people that before you ask for one.

Games made with `new` already have this. To add it to another game:

```js no-run
import { createRecorder, recorderPanel } from '@xcartridge/debug'

const recorder = createRecorder({ id: manifest.id, build: manifest.version }) // null when off
recorder?.attach(game)            // the runtime. Call again after you replace it
if (recorder) recorderPanel(recorder)

recorder?.scene('fight', { stage: 2 })    // the screen the player is in now
recorder?.event('ship lost', { hull: 0 }) // one line in the log
```

If your code catches an error, pass it on with `recorder?.error(error)`. Uncaught ones are
noted already.

Name your scenes. "Shop 0:04, fight 6:12" tells you where the time went. The panel
floats at the bottom left while the game is paused. If your game has no pause,
pass an element: `recorderPanel(recorder, element)`. Do the same if your pause screen is a
`<dialog>` opened with `showModal()`, and pass an element inside it. Nothing outside an open
modal dialog can be tapped.

## Replay a debug file

`replayReport` starts from the recorded save and runs the same commands through your
rules. `matches` is true when it ends in the state the player had. If the rules threw,
`error` holds the message and the runtime stops at the tick before.

```js
import { createRuntime } from '@xcartridge/runtime'
import { createRecorder, replayReport, setRecordMode } from '@xcartridge/debug'

const manifest = { id: 'dice-log', version: '1.0.0', saveVersion: 1, scheduler: 'turn',
  renderer: 'dom', offline: false, budgets: { initialJsKB: 100, maxDpr: 2 } }
const rules = {
  init: () => ({ total: 0 }),
  step: (s, [c]) => { if (c.args > 6) throw Error('Bad die'); return { total: s.total + c.args } },
  project: s => s, encode: s => s, decode: s => s,
}
setRecordMode('dice-log', 'debug') // the same as opening the page with ?debug
const recorder = createRecorder({ id: manifest.id, build: manifest.version })
const game = createRuntime(manifest, rules, 9)
recorder.attach(game)
const roll = args => { game.enqueue({ tick: game.tick + 1, seq: 0, type: 'roll', args }); game.step() }
roll(4)
roll(5)
const file = JSON.stringify(recorder.report('Total looks wrong'))
try { roll(9) } catch {}

const good = replayReport(manifest, rules, JSON.parse(file))
console.log(good.runtime.view().total, good.matches) // => 9 true
const bad = replayReport(manifest, rules, recorder.report())
console.log(bad.error, bad.runtime.view().total) // => Bad die 9
```

- `{ until: 40 }` stops early, so you can step up to the bug.
- A report holds up to three recordings: from before a reload or restart, up to a crash the game went on after,
  and the latest. The default is the latest. `{ which: 0 }` picks the first.
- A report carries the build that `stamp` wrote into the page, or the version you passed if
  there is none. Pass `{ build }` with the build you are running, and `otherBuild` tells you
  when they differ.
- Use the rules from the build that made the file. If `matches` is false on the same build, the rules
  read something outside the state, such as `Math.random` or the clock, or threw after
  changing part of the state.
- Browsers and Node can give `Math.sin`, `Math.atan2` and similar slightly different last
  digits. `matches` ignores that, but in a long game it can grow into a real difference. If
  only Node disagrees, replay the file in the browser it came from.
- The save must be plain data. Commands need plain `args` for the same reason.
- Very long sessions keep the latest moves and start from a newer save.

### Player replays

The sports, tactics and both real-time strategy samples use
`createRecorder({ id, build, session: true })` when a player asks to record.
This mode keeps the recording in memory. Stopping or reloading clears it.
The export includes the starting save and commands. It omits browser details
and diagnostic text. A player can open a file locally without starting a recording.

`reviewReport(manifest, rules, report, build, describe)` checks the game and
build before running the rules. It compares the final state and tick against
the recording and returns up to 61 samples. The `describe(view)` callback
chooses what each point should display. The samples use a module worker so
replaying cannot share a live map or write to the current slot. This timeline
summarizes the simulation. It contains no video or audio.

The viewer accepts files up to 8 MiB and limits work to 100,000 ticks and
200,000 commands. Very long sessions can start at a later checkpoint. Run
`xcartridge stamp` after edits so incompatible releases have distinct build IDs.

## Let a play-testing agent read it

With either mode on, `xcartridgeReport()` in the page returns the report, and
`xcartridgeReport().text` is the readable log. Have the agent play through the screen
the way a person does, then compare the log with what it says it felt: long waits,
taps on disabled buttons and scenes that took far longer than planned.

## Compare strategies on the same seeds

`comparePilots` runs each strategy on each seed and keeps the raw samples, so an
average cannot hide one bad seed. `tuneDifficulty` picks the setting closest to a
target win rate.

```js
import { comparePilots, tuneDifficulty } from '@xcartridge/testkit'

const play = (seed, policy) => ({ wins: Number(policy === 'careful' || seed % 2 === 0), turns: seed })
const rows = comparePilots([1, 2, 3, 4], ['rush', 'careful'], play)
console.log(rows.map(r => r.strategy + ' ' + r.mean.wins).join(', ')) // => rush 0.5, careful 1

const { best } = tuneDifficulty([2, 4, 8], 0.25, 40, (walls, trial) => trial % walls === 0)
console.log(best.setting, best.winRate) // => 4 0.25
```

Deal the player's real luck in `play`. An average over other luck can hide a
level that is nearly impossible. Pick the setting on one set of seeds and confirm it
on others. Tune again whenever the bot gets better at reading the screen.

## Check difficulty

`assessDifficulty(trials)` takes one row per seeded first attempt with `easy`,
`medium` and `hard` results. By default it wants at least 100 rows and win rates
of 80, 60 and 20 percent, within five points. It reports a 95 percent interval
for each. Count every loss and timeout.

```js
import { assessDifficulty } from '@xcartridge/opponents'

const trials = Array.from({ length: 100 }, (_, i) => ({ id: 'seed-' + i, easy: i < 80, medium: i < 60, hard: i < 20 }))
const report = assessDifficulty(trials)
console.log(report.metricGate, report.rows.map(r => r.rate).join()) // => true 0.8,0.6,0.2
```

Fix the bot's skill and the meaning of a win before you tune. Check again with
seeds you did not tune on. Never change a live fight to hit a number. A bot's win
rate is not a person's.

From the command line: `npx xcartridge difficulty trials.json`.

## Check campaign pacing

`progression.auditCampaign` reads what one playthrough had at sample missions:
level, cash and the build fielded. It flags a level cap reached before 70
percent, no new option in a slot after 60 percent, money piling up above your
reserve late on, gaps of more than a quarter of the campaign and a missing final
mission. A flag asks you to look. It does not decide.

```js
import { auditCampaign } from '@xcartridge/progression'

const report = auditCampaign({ length: 12, cap: 10, reserve: 100, samples: [
  { mission: 1, level: 1, cash: 0, build: { weapon: 'dart' } },
  { mission: 3, level: 10, cash: 40, build: { weapon: 'dart' } },
  { mission: 8, level: 10, cash: 300, build: { weapon: 'dart' } },
  { mission: 12, level: 10, cash: 900, build: { weapon: 'dart' } },
] })
console.log(report.issues.join()) // => sparse-samples,early-cap,growing-surplus,stale:weapon
```

From the command line: `npx xcartridge progression trace.json`. It exits 1 when
there are findings.

## Check a playthrough for dead stretches

`progression.auditPacing` reads one playthrough as a list of moments, in order, and
names the stretches that drag: a slow start, long walks and texts, no goal on the
screen, no gain, nothing new, the same thing over and over, no rest between close
fights, a wall of losses, a chapter far off the median, and a closest fight that comes
too early. `seconds` is a person's time, never the script's.

```js
import { auditPacing } from '@xcartridge/progression'

const report = auditPacing([
  { kind: 'talk', seconds: 30, goal: 'Find the key' },
  { kind: 'fight', seconds: 60, goal: 'Find the key', fresh: 'rat', gain: true },
  { kind: 'walk', seconds: 90, goal: 'Go home' },
  { kind: 'fight', seconds: 900, goal: null, fresh: 'rat' },
])
console.log(report.issues.map(i => i.type).join()) // => long-walk,no-gain,nothing-new,same-thing,no-goal
console.log(report.unchecked.join()) // => tense,chapter
```

`unchecked` lists what your moments do not record, so silence is never a pass. Set
your own limits with the second argument. `pacingChart(report)` prints a line per
chapter. From the command line: `npx xcartridge pacing moments.json`, which exits 1 when
there are findings. `npx xcartridge guide pacing` is the whole method: which routes to
play, how to guess seconds, and what to do about a finding.

## Pilots that find bad designs

Five scripted players found faults that a win rate alone did not:

- **Repeats the easiest win.** In one campaign, a single opening mission replayed
  12 times unlocked every region.
- **Skips the main verb.** Enemies offered to surrender in 99 of 100 opening fights,
  so players never saw boarding.
- **Follows your own advice.** Give the game one `nextStep()` function that feeds
  every hint, and let a pilot finish the campaign by obeying it.
- **Does nothing.** Ending every turn won 72% of one game's survival fights. A pilot
  that always tries to fight cannot notice this.
- **Keeps losing.** Check that a losing streak has a floor the player can climb from.

Count how often each cap is hit. A limit that binds on most days makes the choices
under it pointless. A difficulty check needs a lower limit as well as an upper one:
"wins at most 60%" also passes at zero.

## Check names in plain JavaScript

A missing import only fails when a player opens that panel. TypeScript finds it
without any types:

```bash
npx -p typescript tsc --allowJs --checkJs --noEmit --target esnext --module esnext \
  --moduleResolution bundler --lib esnext,dom src/app.js | grep -E "TS2304|TS2552|TS18004"
```

No output means every name is declared.

## Check the screen

`testkit.targetObstructions` tells you which HUD panels cover something the
player must see. Pass rectangles in CSS pixels. Hidden panels should be left
out.

```js
import { targetObstructions } from '@xcartridge/testkit'

const box = (left, top, right, bottom) => ({ left, top, right, bottom })
console.log(targetObstructions(box(10, 10, 40, 40), box(0, 0, 390, 844),
  { health: box(0, 0, 120, 30), jump: box(300, 780, 380, 830) }).join()) // => health
```

## Browser checks

`npm run samples` opens every sample game in headless Chromium at portrait and
landscape phone sizes. It writes screenshots to `dist/xcartridge-sdk/browser`. Set
`CHROMIUM_PATH` to use your own Chromium. Install one with
`npx playwright-core install chromium`.

Use `npm run samples -- --keep-going` to run the remaining checks after a failure
and list failures at the end. Each starter writes its own JSON report on success.
The final batch also checks recordings and the TypeScript sample.

For a shorter run on software graphics, add `--city-check`. This replaces the
four 3D town journeys with movement or inventory, pause and offline restore checks.
Run one with `node tools/sdk/browser.mjs --city-fps --city-check`. Set
`SDK_DPR=1` to draw at standard density or `SDK_WIDTH=844` for landscape only.

Use `node tools/sdk/browser.mjs --sports-sim --review-check` to test recording,
file playback and checkpoint conflicts. The same switch works with `--tactics`,
`--rts` and `--rts-2d` for replay, and `--rpg` for checkpoints. The shorter
town checks also interrupt and resume a full offline download.

Headless desktop Chromium is not a phone. Device evidence is covered in
[Shipping](shipping.md#release-evidence).

## Test the SDK itself

In the SDK repository: `npm run typecheck` and `npm test`. The tests also run
every JavaScript example in these guides.
