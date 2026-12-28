# Getting started

This guide takes you from an empty folder to a small game that saves your
progress. The second half shows how to add the SDK to a game you already have.

**Using a coding agent?** Open it in the SDK repository and tell it what game you want. It
follows [the game guide](../guide/GUIDE.md) from idea to a live game. The rest of this
page is for doing it by hand.

You need Node 22 or newer (we develop on Node 24), npm, and a copy of the SDK
repository.

## 1. Build the packages

Run these in the SDK repository.

```sh
npm install
npm run build
```

`npm run build` writes one tarball per package to `dist/xcartridge-sdk`, plus
`SHA256SUMS`. It also installs them into a scratch project as a check. Nothing
is published to npm.

## 2. Make an empty game folder

Put it next to the repository. Change `../xcartridge-sdk` if your copy has a
different name.

```sh
mkdir my-game
cd my-game
npm init -y
npm install ../xcartridge-sdk/dist/xcartridge-sdk/*.tgz
npm install --save-dev esbuild
```

## 3. Add the page

Save this as `index.html`.

```html
<!doctype html>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>Night Lamps</title>
<style>
  #board { display: grid; gap: 8px; max-width: 300px }
  #board button { aspect-ratio: 1; font-size: 2rem }
</style>
<h1>Night Lamps</h1>
<p>Light all nine lamps. A tap flips a lamp and its neighbors.</p>
<div id="board"></div>
<p id="status" role="status"></p>
<script type="module" src="./app.js"></script>
```

## 4. Add the game

Save this as `game.js`. It has four parts: a manifest, the rules, saving and
drawing.

```js
import { createRuntime } from '@xcartridge/runtime'
import { loadOrRepair, openSlot } from '@xcartridge/storage'
import { tileButtons } from '@xcartridge/ui'

// 1. The manifest. "move" means time passes only when the player acts.
const manifest = {
  id: 'night-lamps', version: '0.1.0', saveVersion: 1,
  scheduler: 'move', renderer: 'dom', offline: false,
  budgets: { initialJsKB: 100, maxDpr: 2 },
}

// 2. The rules. No DOM here.
const flip = (lamps, at) => lamps.map((on, i) => {
  const distance = Math.abs(i % 3 - at % 3) + Math.abs(Math.floor(i / 3) - Math.floor(at / 3))
  return distance <= 1 ? !on : on
})
const rules = {
  init: () => ({ lamps: [0, 4, 7].reduce(flip, Array(9).fill(true)), moves: 0 }),
  legal: state => !state.lamps.every(Boolean),
  step: (state, [tap]) => ({ lamps: flip(state.lamps, tap.args), moves: state.moves + 1 }),
  project: state => state,
  encode: state => state,
  decode(raw, version) {
    if (version !== 1 || raw?.lamps?.length !== 9 || !Number.isSafeInteger(raw.moves)) throw Error('Invalid save')
    return raw
  },
}

// 3. Load the save, if there is one.
let slot, saved
try {
  slot = await openSlot(manifest.id)
  saved = (await loadOrRepair(slot)).snapshot
} catch (error) {
  console.warn('Playing without a save', error) // private mode can block storage
}
let revision = saved?.revision ?? 0
const game = createRuntime(manifest, rules, 1, saved ?? undefined)
game.resume() // a restored game starts paused

let writing = Promise.resolve()
function save() {
  let snapshot, refused
  try { snapshot = game.snapshot(0) } catch (error) { refused = error }
  writing = writing.then(async () => {
    if (refused) throw refused
    snapshot.revision = revision + 1
    const result = await slot.commit(snapshot, revision)
    if (result === 'ok') revision++
    else document.querySelector('#status').textContent = 'Saved in another tab. Reload.'
  }).catch(() => { document.querySelector('#status').textContent = 'Could not save' })
}

// 4. Draw, and turn taps into commands.
const board = tileButtons(document.querySelector('#board'), 3, 3, cell => {
  game.enqueue({ tick: game.tick + 1, seq: 0, type: 'tap', args: cell })
  if (game.step()) {
    draw()
    save()
  }
})
function draw() {
  const { lamps, moves } = game.view()
  board.cells.forEach((button, i) => {
    button.textContent = lamps[i] ? '●' : '○'
    button.setAttribute('aria-label', 'Lamp ' + (i + 1) + (lamps[i] ? ' on' : ' off'))
  })
  document.querySelector('#status').textContent = lamps.every(Boolean)
    ? 'All lit in ' + moves + ' moves'
    : 'Moves: ' + moves
}
draw()
```

## 5. Build and play

```sh
npx esbuild game.js --bundle --format=esm --outfile=app.js
python3 -m http.server 8080 --bind 127.0.0.1
```

Open http://127.0.0.1:8080. Tap a lamp, reload the page, and the board comes
back. Any static file server works. Opening `index.html` straight from disk does
not, because browsers block module scripts there.

## What you wrote

- `rules` owns the state. The runtime calls `step` and never looks inside.
- A tap becomes a command for the next tick. `step()` applies it.
- `view()` returns a copy, so drawing cannot change the state by accident.
- A save is a snapshot with a revision one higher than the last one.
- A failed save tells the player and does not block the next one.

[Concepts](concepts.md) explains each of these. [Saving](saving.md) covers
failures and upgrades. The page above has no restart button. Add one, or clear
the site data to start over.

## Start from a sample instead

In the SDK repository, this writes a playable game with offline caching, saves
and pause already wired.

```sh
npx xcartridge new my-puzzle --starter puzzle
python3 -m http.server 8080 --bind 127.0.0.1 --directory my-puzzle
```

Edit `my-puzzle/game.js`. See [Samples](samples.md) for the list.

## Add the SDK to a game you already have

You can take one system without changing your game loop.

### Option A: one bundled file

No package manager is needed in the game. Run this in the SDK repository and
point it at a new file inside your game.

```sh
npx xcartridge components inventory
npx xcartridge bundle ../my-old-game/game-kit.mjs inventory.emptyInventory,inventory.transact
```

The command refuses to overwrite a file. Each package is exposed under a
namespace, with dashes removed (`puzzle-board` becomes `puzzleboard`). In your
game:

```js no-run
import { inventory } from './game-kit.mjs'
```

The bundle has no type declarations. Regenerate it to upgrade. Do not edit it.

### Option B: tarballs

Install all of them, as in step 2. Or install the ones you want plus everything
they depend on: `storage` needs `contracts`, for example.
`npx xcartridge components <name>` lists the dependencies.

```js
import { emptyInventory, transact } from '@xcartridge/inventory'

const rules = { capacity: 4, catalog: { ore: { name: 'Ore', stack: 5 } } }
const result = transact(rules, emptyInventory(), { type: 'grant', key: 'ore', count: 3 })
console.log(result.ok, result.state.items[0].count) // => true 3
```

To check the tarballs before installing, run `sha256sum -c SHA256SUMS` inside
`dist/xcartridge-sdk`.

### If your game already has its own saves

Keep them until you have migrated. The SDK uses its own IndexedDB database,
named `xcartridge/<game id>`, and does not read your old data. See
[Saving](saving.md#move-an-existing-save-in).
