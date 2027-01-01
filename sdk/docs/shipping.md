# Shipping

A game built with the SDK is static files. Any static host works. Use HTTPS:
service workers need it, except on localhost.

## Offline

Games made with `xcartridge new` include `sw.js`. It caches the named files under
a key made from the game ID and a hash of the build. It never forces an update
into a running session, and it only deletes caches with the same game prefix.

The four 3D town starters install their code first. On the first visit the
worker saves art when the scene requests it. A first visit to a new area,
outfit or style can still require a connection. Settings offers a full download
that fills in missing files, keeps completed files on interruption and checks
the stored list before reporting success. A later update downloads the entire
new build before it can replace a working one. Use `xcartridge stamp` to verify
asset integrity, including files fetched during play.

Many hosts redirect `/index.html` to `/` and `/terms.html` to `/terms`. Browsers
refuse to open a saved redirect as a page, so `sw.js` stores plain copies. If you
write your own worker, do the same or list `./` instead of `index.html`.

On `localhost` and `127.0.0.1` the worker asks the server first for everything.
On a real host town art uses its saved copy first. Stamp a new build after art edits.

Before every deploy, add any new file to the `files` list in `sw.js`. Then run this on
the finished files, as the last step:

```sh
npx xcartridge stamp my-game
```

It gives the build a new ID, which is what tells returning players there is an update.
It also writes a hash of each file into `sw.js`. While a deploy rolls out, a host can
serve old and new files together. The worker then refuses the mix, keeps the last good
copy and tries again on the next visit. `notOffline` in the output lists files that
players will not have offline.

The host must serve your code and art unchanged. If it minifies or rewrites scripts,
turn that off, or the offline copy never installs. It may add tags to HTML pages.

A new build waits until every tab of the game is closed. A reload does not switch to it, so
"reload to update" does nothing, and on a phone a tab can stay open for weeks. `updateButton` registers
`sw.js` and puts a button on your title screen when a newer build is waiting:

```js no-run
import { updateButton } from '@xcartridge/release'

updateButton({
  when: () => screen === 'title',
  save: async () => { await save(); return !dirty },
}).catch(() => note('Offline play unavailable'))
```

`save` returns true only when the game is stored, or when there is nothing to lose. If it returns false the
player keeps the old build and is told why. If yours only shows a note on failure, the update would throw that
progress away. Move or restyle the button with `.update-ready` in your own CSS.

For a button of your own, `watchUpdates(apply => ...)` tells you that a build is waiting. Save, then call
`apply()`. Both need the current `sw.js` from a sample: an older one ignores the request.

Offer it on the title or pause screen, never in the middle of a fight. Another open tab
gets the same call, because it still runs the old code.

If you skip `stamp`, returning players keep the old files. Never call
`skipWaiting` without the player's click. Keep cache deletion limited to your own prefix, because games on
the same site share cache storage.

`stamp` prints the build ID. Use it for `buildLabel` and device runs.

## License

The SDK and its samples are Apache-2.0. Your own code and art stay yours. When you
ship a game that contains SDK or sample code, ship a copy of `LICENSE` and
`NOTICE` with it, for example as files linked from your credits. Both are at the
root of the repository and inside every package. Minifying strips comments, so do
not rely on the line at the top of `sdk.js`.

## Size

The SDK sets no limit on the size of your game. `budgets.initialJsKB` and the
optional `budgets.firstPlayableKB` are your own compressed targets for what loads
before play starts. Nothing enforces them in your game. Load later levels, art
and audio by scene.

## Performance

Measure on real devices. `diagnostics` keeps bounded samples and gives p50, p95
and max. `afterPaint(event.timeStamp, done)` times a tap until the screen has
painted, including the wait before your handler ran.

```js
import { diagnostics, afterPaint } from '@xcartridge/diagnostics'

const metrics = diagnostics()
for (const ms of [8, 9, 10, 40]) metrics.sample('frame', ms)
console.log(metrics.export().frame.p95, metrics.export().frame.max) // => 40 40

document.addEventListener('pointerdown', event => {
  afterPaint(event.timeStamp, ms => metrics.sample('input', ms))
})
```

Cheap habits: prepare sounds ahead, skip identical frames with `idlePolicy`,
cap canvas resolution with `resolutionController`, and keep `project` small.

## Release evidence

`release.betaStatus(build, evidence)` lists what is still missing for a beta.
It wants 15 human testers, sustained 30 fps, input p95 of 100 ms or less, a 15
minute run, no lost saves and more. These are its thresholds, not a law. It only
reads the numbers you give it. It cannot tell who tested or how.

```js
import { betaStatus, buildLabel } from '@xcartridge/release'

const status = betaStatus('abc123', { build: 'abc123', players: 3, checks: { tests: 'test.log' } })
console.log(status.ready, status.gaps.includes('15 human testers'), status.gaps.includes('tests')) // => false true false
console.log(buildLabel('Night Lamps', '0.2.0', 'beta')) // => Night Lamps · 0.2.0 · beta
```

For device runs, `npx xcartridge gate runs.json <game id> <build hash>` reads a JSON
array. Each run needs `gameId`, `buildHash`, `device`, `os`, `browser`,
`temperature` (text), `physical: true`, `durationSeconds` (900 or more),
`quality` (`low`, `mid` or `high`), `criticalErrors: 0`, `pauseCount` (30 or
more), `pauseLostCount: 0`, `maxTicksPerFrame` (1 to 3), `saveRestorePassed:
true`, and `samples` and `counts` objects with `frameP95Ms`, `simP95Ms`,
`inputP95Ms` and `pauseP95Ms`. It needs passing runs on iOS Safari, Android
Chrome, desktop Chrome and desktop Firefox. Exit code 1 means something is
missing.

We have not tested the SDK on physical phones. Do that yourself before you rely
on it. Also check cold load, memory, offline, accessibility, sound and an
interrupted save.

## Analytics and privacy

The SDK packages make no network requests. They collect only what your code
records, in memory. If you send data anywhere, that is your code and your
responsibility. Ask for consent first and follow the law where your players are.

- `analytics.eventLog(names, keys)` keeps a bounded queue and drops keys you did
  not list. Acknowledge only accepted batches. Call `clear()` when the player
  opts out.
- `analytics.sessionPulse(id)` builds one summary row per play session.
- `analytics.retention(visits, asOf)` counts day 1 and day 7 returns. A day
  counts only after it is over in UTC. Use a random player ID, not a name or
  email.
- `?log` and `?debug` record on the player's own device and only when they turn it on.
  See [record a real play session](testing-and-balance.md#record-a-real-play-session).
- `feedback(kind, message, build, diagnostics)` checks a bug report or idea. Do
  not attach saves, profiles, URLs or error stacks.

```js
import { eventLog } from '@xcartridge/analytics'
import { feedback } from '@xcartridge/feedback'

const log = eventLog(['level_done'], ['level'])
log.record('level_done', { level: 3, email: 'someone' }, 1000)
console.log(JSON.stringify(log.read())) // => [{"event":"level_done","at":1000,"data":{"level":3}}]
console.log(feedback('bug', ' Button stuck ', '0.2.0').message) // => Button stuck
```

## Rolling back

Keep old builds. Never ship an older `saveVersion` over newer saves: the runtime
and storage refuse them. Roll back code only together with a reader for the saves
already written.
