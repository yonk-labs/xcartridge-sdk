# Changelog

Versions are alpha. Anything can change between them.

## 2.0.0-alpha.26

Fixed:

- The packed `@xcartridge/progression` module left out its pacing code and could not be imported. `npm run build`
  failed in alpha.24 and alpha.25.
- Reed Watch, Storm Deck and Cobble Row cut off a few button labels on devices with a wide default font.

Also: the README says how the sample art was made.

## 2.0.0-alpha.25

- `xcartridge pacing` prints a short report that starts with a count for each finding. `--json` gives every number.
- A moment can carry a `note`. Each finding now names its first and last moment and repeats their notes.
- The pacing guide lists every limit, and says when a reward counts as a gain.
- `--help` works after any command.

## 2.0.0-alpha.24

New:

- `auditPacing` in `progression` reads a playthrough moment by moment and names the stretches that drag, crowd or
  lose the player. `pacingChart` prints it. `xcartridge pacing moments.json` runs both.
- `xcartridge guide pacing` is the method: which routes to play, how to guess seconds, what to do about a finding.

Fixed:

- Ember Road: a player who never crafted lost to the last boss four or five times in a row. It now starts
  each new try with 30 percent less health instead of 20. Other foes are unchanged.

## 2.0.0-alpha.23

New:

- `quests` runs story quests as step graphs: lines, branches, leads in any order, several ways to finish a
  step, deadlines and quest items. A save holds only the path taken, so added steps reach old saves.
  `checkQuests` walks every route and names the shortest way into a trap. `journal` and `finish` are unchanged.
- `storyMap` in `world` holds tile maps whose people, doors and floor follow the story. `checkPlaces` finds
  a step whose place is missing, not there yet or walled off.
- `party` in `combat` runs turn-based party fights: foes show their plans, and a preview is always the real number.
- `xcartridge guide quests` helps a coding agent design and build missions.
- Ember Road, the `rpg` sample, is a full game now. Its old saves held a small demo, so it starts fresh.
- Rules can say `not`.

## 2.0.0-alpha.22

New:

- `xcartridge guide story` prints a dialogue and story coach for a coding agent. It writes scenes,
  finds plot holes by reading in play order, and fixes lines that anyone could say. Its notes live
  in `STORY.md`, which `new` now leaves alone.
- `fps` holds the rules of a first-person shooter: text maps with floor heights, doors and
  keys, guns, aim help, four foe roles with a visible wind-up, bosses, pickups and an
  automap. It draws nothing, so a flat and a 3D view can share it.
- Clockwork Cellar, the `retro-fps` sample, is a full game: four floors, three tools, four
  machines and a boss, drawn by a raycaster on a 2D canvas. Mouse, keys, touch and gamepad.
- Signal Station, the `fps` sample, is the same kind of game in 3D: three levels with ledges and
  drops, three tools, four drones and a boss with three plates. It brings its own small copy of
  three.js (MIT, license included), so it still needs no build step.
- `audioBus().stream` puts an `<audio>` track on a bus. iPhones ignore `element.volume`, so a
  music slider did nothing there.
- `frame(now, beforeTick, speed)` fast-forwards, and stops between two ticks when you pause.
- `shuffle(rng, list)` is exported from `runtime`.

Fixed:

- A slow sound device, such as Bluetooth or HDMI, froze the whole page on the first tap for as
  long as it took to wake. `unlock()` now opens the sound in the background, where
  the browser allows it.
- `sw.js` answers requests for part of a file, which Safari sends for sound and video.

## 2.0.0-alpha.21

Fixed:

- Four samples stopped at a blank page when a save no longer fit their rules, for example
  after you changed what a game keeps. They now ask, start again and keep the old save.
- Copy in the play log works on pages opened over plain http.
- `xcartridge new` no longer refuses a sample for its total size.
- Four samples had no sound on phones. They started it on `pointerdown`, which touch does
  not allow. Use `pointerup`, `click` or `keydown`.
- An update could never be applied while the game was open. Copy the new `sw.js` and use
  `watchUpdates`.
- `resolutionController` left games blurred for good on 30 and 50 Hz screens, such as a
  phone saving power.
- Tidepool stopped where a page may not use gamepads, and saw only the first slot.
- A pause could not be ended with a gamepad. `mountScene` now resumes on Start.
- `xcartridge audit` finds a page in `ui/` as well as in the main folder.
- `patch` closed a `<details>` fold the player had opened.
- `streamRng` throws on a missing label. Before, every missing label gave the same stream.
- A double click on Retreat, Restart or Erase in a sample answered its own question.

New:

- `watchUpdates` offers a waiting build to the player and switches to it.
- `connectedPad` finds the gamepad in use, or null.
- `audioBus().load` plays sound files, with a fallback format and a retry after a failure.
- The play log counts frames over 50 ms by scene, for short stutters.
- `askFirst` for buttons that ask before they act.
- `flush()` also returns `pressed`: each action once per press, for menus and turns.
- `startOver` puts a fresh game over a save your rules refuse. It throws if another tab has
  saved since the page loaded.
- Six samples are full games now, with art and sound: Sky Post, Harbor League, Stone Pass,
  Reed Watch, Storm Deck and Cobble Row. A save from the old demos starts fresh.

## 2.0.0-alpha.20

Fixed:

- During a deploy, `sw.js` could save old and new files together and keep them until the
  next release. Copy the new `sw.js`, set its cache name and files, and run
  `xcartridge stamp <game>` before each deploy.

New:

- A game guide for coding agents: from an idea to a plan, a playable game and a live
  address. Run `xcartridge guide`. `xcartridge plan <id>` starts a plan you can stop and resume.
- Log and debug modes. Open a game with `?log` for a readable play log, or `?debug` for a
  file that replays the session with `replayReport`. The player copies or exports it.
  Nothing is sent. All samples have it. See the testing guide.
- `runtime.watch` calls you just before each tick with the commands it applies.
- `xcartridge stamp` sets the build ID, so nobody has to edit the cache name by hand.
- Cobble Row, the `management` sample, asks more of you. Each gate now brings its own crowd
  and the goal is 1500 coins. Before, three stalls and waiting won 98 markets in 100.
- `mapPointer` handles tap, drag, pinch and wheel on a map or board.
- `exportSave` and `importSave` for a save file the player keeps.
- `stackLabel` keeps names and damage numbers from covering each other.

## 2.0.0-alpha.19

Fixes found in finished games.

Fixed:

- `sw.js` stores plain copies of redirected pages. On hosts that redirect
  `/index.html` to `/`, opening that address failed on the second visit. Copy the new
  `sw.js` into an existing game and change its cache name.
- Space and Enter act in the game after a mouse click on a button.
- Crafting no longer uses up an upgraded item.
- A damaged save no longer stops every later save. The starters and samples now load
  with `loadOrRepair`. Before, they played on without saving, on every visit.
- One long stall no longer lowers the canvas resolution.
- The sound guide unlocked audio once. It now does so on every tap.

Added:

- `patch` refreshes a panel without losing taps, focus or typed text.
- `snapshot()` throws when the game's own `decode` refuses the state. A game with a
  strict `decode` may now report a save it could never have loaded. Catch errors around
  every `snapshot()` call and show "Could not save".
- `mountScene` keeps drawing after one frame throws.
- `loadOrRepair` restores the newest good checkpoint or backup, or clears the slot.
  `recover` accepts null to clear it, and `older()` lists what it can go back to.
- `playback` stops loading, resizing or leaving a scene from freezing its animations.
- `streamRng` gives each purpose its own random numbers.
- `sightClear` for sight and shots on a tile grid.
- Item `lock` and `unlock`, and `eligible` on awards.
- `conceal` keeps secrets out of a forecast.
- Sound levels and `fade`.
- `autoResume` can be a function, and `select` can check which choice was on screen.
- `audit` reports `${...}` left in plain quotes.

## 2.0.0-alpha.18

Added:

- Match-3 board shapes, crates, cargo, seek tiles and special combos. All are
  off unless you ask.
- `findRoute`, `routeWins` and `tuneDifficulty` to prove and tune seeded puzzles.
- `autoResume` and `dirty` options for `mountScene`.
- The `xcartridge` command, an API reference and tests that run the guide
  examples.
- `management` and `puzzle-levels` sample games.

Changed:

- Packages are now `@xcartridge/*`. Imports from the older package names must change.
- Saves now default to a database named `xcartridge/<game id>`. A released game
  must pass its old name to `openSlot` as `{ database }`, or players start over.
- Match credits count removed tiles, tiles turned into specials and board
  obstacles separately.
- Escape closes an open dialog before it pauses the game.

## 2.0.0-alpha.16

Added:

- Calendar `decide` and `forecast`, and a time budget for `drain`.
- Rolling save checkpoints.
- `accrue` for exact daily shares.
- Walking distance, drag construction and undo in `city`.
- Prepared audio clips, idle frame skipping and tap to paint timing.

All are opt in. The save format is unchanged.

Changed:

- There is no total size limit. `firstPlayableKB` is optional.

## 2.0.0-alpha.15

Added:

- `sessionPulse`: one summary row per play session, collected in memory. Your
  game decides whether to send it.
