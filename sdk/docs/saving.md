# Saving

`@xcartridge/storage` keeps saves in IndexedDB. Each game gets a database named
`xcartridge/<game id>`. A slot is one save inside it. The default slot is `main`.

A game that already stores SDK saves under another database name must pass it, or
players start from nothing: `openSlot(id, 'main', indexedDB, { database: 'old/name' })`.

The rules:

- A new revision is exactly one above the stored revision.
- A write that loses a race returns `'conflict'` and changes nothing.
- A commit can carry claim IDs. A claim that was used before returns
  `'duplicate'` and changes nothing.
- An older `saveVersion` can never overwrite a newer one.
- Saves live on one device in one browser. There is no cloud sync. The browser
  can delete them, so say so to players who care.

## Save and load

```js
import { createRuntime } from '@xcartridge/runtime'
import { openSlot } from '@xcartridge/storage'

const manifest = { id: 'garden', version: '1.0.0', saveVersion: 1, scheduler: 'turn',
  renderer: 'dom', offline: false, budgets: { initialJsKB: 100, maxDpr: 2 } }
const rules = {
  init: () => ({ plants: 0 }),
  step: state => ({ plants: state.plants + 1 }),
  project: state => state, encode: state => state,
  decode(raw, version) {
    if (version !== 1 || !Number.isSafeInteger(raw?.plants)) throw Error('Invalid save')
    return raw
  },
}
const slot = await openSlot(manifest.id)
const game = createRuntime(manifest, rules, 3)
game.enqueue({ tick: 1, seq: 0, type: 'plant', args: null })
game.step()

console.log(await slot.commit(game.snapshot(1), 0)) // => ok
console.log(await slot.commit(game.snapshot(1), 0)) // => conflict

const restored = createRuntime(manifest, rules, 0, await slot.load())
console.log(restored.view().plants, restored.paused) // => 1 restore
slot.close()
```

The saved seed replaces the one you pass. Call `resume()` when the player is
ready.

## When to save

Call `createSaveQueue` once per open game and slot. [Getting started](getting-started.md)
shows a working example. Each completed action calls `saves.save()`. If the
previous write is still running, the queue takes one fresh snapshot after it
finishes. Advance your revision in `saved(next)`. Keep the runtime available
until the queue finishes, since it reads the latest state when a write begins.

Before closing a scene, await `saves.flush()`. It waits for a pending write,
retries a failed one and leaves an idle slot alone. A false result means the
write failed or another tab owns the newer revision. Show a retry action for
an error. When `saves.blocked` is true, invite the player to reload. If storage
is unavailable, tell the player that progress will last only for this visit.
For purchases with individual claim IDs use `slot.commit` directly. The queue
combines requests, so it suits snapshots where the latest state is sufficient.

A long real-time fight is not one action. Save when it starts, at each objective
and every few seconds, or a reload throws the whole fight away. A second choice on
the same screen needs its own save too.

`snapshot()` runs your `decode` on a copy and throws if it refuses, so a state you
could not load never replaces a good save. Show "Could not save" and keep the game
running. That includes a save made inside `renderFrame`. To find such states first, call `game.snapshot(0)` after every step of a bot
run. They tend to appear when a season or level ends and an old field is carried over.
Build the next one from `init`, not from a patched copy.

## Let players keep a copy

Browsers can clear a site's storage. A file is the player's own backup, and it moves a
save to another device.

```js
import { exportSave, importSave, openSlot } from '@xcartridge/storage'

const slot = await openSlot('garden-files')
await slot.commit({ gameId: 'garden-files', saveVersion: 1, revision: 1, seed: 1, tick: 0, state: { plants: 4 }, backlog: 0, pending: [] }, 0)
const text = await exportSave(slot)
const read = saved => {
  if (saved.saveVersion !== 1 || !(saved.state.plants >= 0)) throw Error('Invalid garden')
  return saved // or migrate(...) for an older version
}
console.log((await importSave(slot, text, read)).revision) // => 2
await importSave(slot, 'holiday.jpg', read).catch(error => console.log(error.message)) // => Not a save file
```

`exportSave` throws if the state holds a `Map`, a typed array or `Infinity`, because a text
file would lose them. Turn those into plain arrays and numbers in `encode`.

Offer the text as a download, and read an import with `file.text()`. Ask before you
import, because it replaces the current save. Then start the game again from the
returned snapshot. Claims stay used, as described under damaged saves.

## Large saves

One finished management game reached 84 MB with 1,000 shops. Saving and loading hurt
more than the simulation did:

- Do not pass a reviver to `JSON.parse`. It turned 0.25 seconds into 2.6.
- Cap history. Ninety days per shop was over a third of the file.
- `view()` copies what `project` returns, so return only what the screen shows.
- Time a save and a load at the largest size a player can reach.

Catch errors from `openSlot`. Some browsers and privacy modes block IndexedDB.
Tell the player the session will not be saved.

## Pay a reward once

Build a claim ID from the event, not from the revision. `progression.claim`
applies your change and records the ID in one transaction.

```js
import { openSlot } from '@xcartridge/storage'
import { claim } from '@xcartridge/progression'

const slot = await openSlot('garden', 'rewards')
const first = { gameId: 'garden', saveVersion: 1, revision: 1, seed: 1, tick: 0, state: { coins: 0 } }
await slot.commit(first, 0)

const pay = draft => ({ coins: draft.coins + 50 })
const paid = await claim(slot, await slot.load(), 'season-1/week-1', pay)
const again = await claim(slot, await slot.load(), 'season-1/week-1', pay)
console.log(paid.status, again.status, again.snapshot.state.coins) // => ok duplicate 50
slot.close()
```

This stops double payment on this device. It does not prove anything to a
server.

## Upgrade a save

When the shape changes, raise `saveVersion` in the manifest. `migrate` runs one
function per old version on a copy, checks the result and returns a snapshot at
the next revision. Commit it yourself.

```js
import { openSlot, migrate } from '@xcartridge/storage'

const slot = await openSlot('garden', 'upgrade')
await slot.commit({ gameId: 'garden', saveVersion: 1, revision: 1, seed: 1, tick: 0, state: { plants: 4 } }, 0)

const old = await slot.load()
const next = migrate(old, 2, { 1: state => ({ ...state, water: 10 }) },
  state => Number.isSafeInteger(state.water))
console.log(await slot.commit(next, old.revision)) // => ok
console.log((await slot.load()).state.water, (await slot.backup()).saveVersion) // => 10 1
slot.close()
```

Run the migration before `createRuntime`. The runtime passes the snapshot's
`saveVersion` to `decode`, so you can also upgrade inside `decode`. `backup()`
returns the last save written by the previous `saveVersion`.

A save from a newer build makes `createRuntime` throw
`Newer save requires a newer game`. Ask the player to update. Do not overwrite
it.

## Restore points and recovery

Checkpoints are off by default. `{ keep: 3, every: 10 }` holds up to three
earlier revisions at least ten commits apart. They use the same storage quota.

A damaged record blocks every later save until something replaces it. Load with
`loadOrRepair(slot, usable?)` and that is handled: it puts back the newest checkpoint
or backup that `usable` accepts, or clears the slot so a new game can save. The
damaged record stays in `archived()`. When `damaged` is true, tell the player.

```js
import { loadOrRepair, openSlot } from '@xcartridge/storage'

const slot = await openSlot('garden', 'main', indexedDB, { keep: 3, every: 10 })
const { snapshot, damaged } = await loadOrRepair(slot, s => s.state.plants >= 0) // or your decode
console.log(snapshot, damaged) // => null false
slot.close()
```

Clearing the slot also clears its claims, so the new game can earn its rewards.
Going back to an older save keeps them: a reward claimed after that save stays used.
If your state records what was claimed, commit again without the claim when you get
`'duplicate'`. The revision check still stops a second tab.

It only acts on a record that is not a valid snapshot. If your own `decode` rejects
a readable save, `createRuntime` throws and nothing is replaced, because the fault may
be in the new build. Catch it and ask the player. This happens as soon as you change
what a released game keeps, so raise `saveVersion` and read the old shape in `decode`.

```js
import { createRuntime } from '@xcartridge/runtime'
import { loadOrRepair, openSlot, startOver } from '@xcartridge/storage'

const manifest = { id: 'orchard', version: '1.0.0', saveVersion: 1, scheduler: 'move',
  renderer: 'dom', offline: false, budgets: { initialJsKB: 100, maxDpr: 2 } }
const rules = { init: () => ({ plants: 0 }), step: s => s, project: s => s, encode: s => s,
  decode(s) { if (!(s.plants >= 0)) throw Error('Bad save'); return s } }
const slot = await openSlot('orchard')
await slot.commit({ gameId: 'orchard', saveVersion: 1, revision: 1, seed: 1, tick: 0, state: { trees: 4 } }, 0)

const { snapshot } = await loadOrRepair(slot)
const playerAgrees = () => true // your own question, or confirm()
let game
try { game = createRuntime(manifest, rules, 1, snapshot ?? undefined) } catch (error) {
  if (!playerAgrees()) throw error
  game = createRuntime(manifest, rules, 1)
  console.log(await startOver(slot, game, snapshot.revision)) // => 2
}
console.log((await slot.archived()).state.trees) // => 4
slot.close()
```

`startOver` throws if another tab has saved since you loaded, so newer progress is never replaced.

`usable` is only asked about the older copies, never about a save that can be read. So offer
the player an older one before a fresh start. This finds the newest that still loads:

```js no-run
const works = s => { try { createRuntime(manifest, rules, 1, s); return true } catch { return false } }
const older = (await slot.older()).find(works)
if (older) await startOver(slot, createRuntime(manifest, rules, 1, older), snapshot.revision)
```

The old save stays in `archived()` until the next replacement. Reward claims stay used.
A save from a newer version is never replaced.

`load()` throws if the stored record is not a valid snapshot. `exportRaw()`
returns it unchecked. `recover(observed, replacement)` swaps in a good snapshot
only if the stored record still matches what you observed, and keeps the old one
for `archived()`.

```js
import { openSlot } from '@xcartridge/storage'

const slot = await openSlot('garden', 'recover', indexedDB, { keep: 3, every: 1 })
const at = (revision, plants) => ({ gameId: 'garden', saveVersion: 1, revision, seed: 1, tick: 0, state: { plants } })
await slot.commit(at(1, 5), 0)
await slot.commit(at(2, -999), 1) // a bug writes nonsense

const usable = snapshot => snapshot.state.plants >= 0
const observed = await slot.exportRaw()
const good = (await slot.checkpoints()).find(usable)
console.log(await slot.recover(observed, { ...good, revision: observed.revision + 1 })) // => ok
console.log((await slot.load()).state.plants, (await slot.archived()).state.plants) // => 5 -999
slot.close()
```

Ask the player before you do this, and tell them how far back they go. Claims
recorded after the checkpoint stay used, so a paid reward is not paid again. If
the damaged record has no numeric revision, use revision 1.

### Let a player choose an earlier save

The Harbor League and Ember Road samples share `checkpoints.js`. They add
`savedAt: Date.now()` to each saved snapshot outside the simulation. Existing
saves without that field show their revision and an unavailable date. The time
is a label. Only the revision decides whether a write may proceed.

Validate entries from `slot.checkpoints()` and `slot.archived()` with your
rules. Show the player the date and progress before asking for confirmation.
Keep the revision from when the picker opened. Finish outstanding saves first.
On confirmation call `restoreCheckpoint(slot, selected, revision)`. If it returns
`'conflict'`, ask the player to reload. On `'ok'`, reload the restored game.
The single archive now holds the displaced run. Restoring again replaces it.

## Several slots

Pass a slot name of up to 80 letters, digits, `_` or `-`:
`openSlot('garden', 'save-2')`. Claims are kept per slot.

## Move an existing save in

Read your old data, convert it, and commit it as revision 1 when `load()`
returns `null`. Keep the old data until players have run the new build. Test the
conversion with real old saves.
