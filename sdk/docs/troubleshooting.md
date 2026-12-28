# Troubleshooting

## The page is blank

- `file://` blocks module scripts. Serve the folder:
  `python3 -m http.server 8080 --bind 127.0.0.1`.
- Open the browser console and read the first error.
- A bare import such as `@xcartridge/runtime` does not load in a browser. Bundle
  it first, or use `xcartridge bundle`.

## Old files keep loading

On a deployed game the service worker serves its cache. Add new files to
the list in `sw.js` and run `npx xcartridge stamp <folder>` before you deploy. On `localhost` and `127.0.0.1` a reload
shows your edits. For any other local address, unregister the worker in the
browser's developer tools. See [Shipping](shipping.md#offline).

## Manifest errors

| Message | Fix |
| --- | --- |
| `Invalid game id` | Lower case letters, digits and dashes. Start with a letter. Two characters or more. |
| `Unknown manifest field` | Remove the extra key. |
| `Invalid version` | `version` is like `1.0.0` and `saveVersion` is a positive integer. |
| `Invalid profile` | Use a listed profile or remove it. |
| `Invalid renderer or offline flag` | `renderer` is `canvas2d`, `webgl` or `dom`. `offline` is a boolean. |
| `Invalid budgets` | `initialJsKB` is a positive integer and `maxDpr` is 1 to 3. |
| `Expected tickHz only` | A `fixed` game needs `tickHz` 20, 30 or 60 and no `tickMs`. |
| `Expected tickMs only` | A `timed-puzzle` needs `tickMs` from 1 to 10000. |
| `Invalid scheduler or unexpected clock` | `calendar`, `turn` and `move` take no `tickHz` or `tickMs`. |

## Runtime errors

| Message | Fix |
| --- | --- |
| `Command is in the past` | Queue for `runtime.tick + 1` or later. |
| `One command per decision` | `move` and `turn` take one command per tick. |
| `Duplicate command` | Give each command in a tick its own `seq`. |
| `Invalid command` | A command needs `tick` 1 or more, `seq`, a `type` and `args` (use `null`). |
| `Use schedule and drain` | `step()` does not work in a calendar game. |
| `Decisions need a calendar` | `decide` is only for the `calendar` scheduler. |
| `Commands already queued` | Drain them before `decide` or `forecast`. |
| `Newer save requires a newer game` | The save came from a later build. Do not overwrite it. |
| `Invalid or foreign snapshot` | The data is damaged or belongs to another game ID. See [recovery](saving.md#restore-points-and-recovery). |
| `Runtime disposed` | You called it after `dispose()`. |

Nothing happens in a new game from a save: it starts paused with reason
`restore`. Call `resume()`. A clock game also needs `frame` on every animation
frame, and the first call only sets the start time.

## Save errors

| Result or message | Meaning |
| --- | --- |
| `'conflict'` | Another write got there first. Reload the save. |
| `'duplicate'` | That claim ID was already used. |
| `Expected next revision` | `snapshot.revision` must be the expected revision plus 1. |
| `Save downgrade rejected` | An older `saveVersion` cannot replace a newer one. |
| `Invalid save namespace` | Check the game ID and slot name. |
| `Missing migration from N` | Add a step for that version. |
| `Invalid migrated state` | Your validator returned false. |
| `Newer save protected` | `recover` will not replace a newer save version. |

`openSlot` rejects when IndexedDB is blocked. Catch it and play without saving.
Sample games show `Session only` in that case, and `Stale tab · reload` after a
conflict.

## Screen errors

| Message | Fix |
| --- | --- |
| `Scene already mounted` | Call `mountScene` once per runtime. |
| `Invalid row count` | `choiceList` takes 1 to 1000 rows. |
| `Too many choices` | Render no more entries than the count you gave. |
| `Invalid board dimensions` | `tileButtons` takes positive sizes, 4096 cells at most. |
| `Audio disposed` | Make a new `audioBus`. |

No sound: call `unlock()` from a click or key press, then `prepare`. Check the
`master` gain and the phone's silent switch.

## Command line errors

| Message | Fix |
| --- | --- |
| `Usage: new <id> ...` | Check the arguments. |
| `SDK target already exists: ...` | Choose a new folder. |
| `Choose a starter from ...` | Use a name from that list. |
| `Invalid SDK component ...` | Use `package` or `package.export`. |
| `Unknown SDK package ...` | Run `npx xcartridge components`. |
| `Use an ESM .mjs or .js target` | Change the file name. |
| `EEXIST: file already exists` | `bundle` never overwrites. Pick a new name. |
| `No game source found in ...` | Point `audit` at the folder that holds the game. |
| `Write a real reason for the ... exception` | Use 15 characters or more. |

`npx xcartridge` not found, or `npx` offers to download it: run `npm install` in
the repository first, and run the command from there. Do not accept the
download. The SDK is not on npm. `node sdk/cli/bin.mjs` does the same job.

## match3

`match3: need at least three distinct kinds`, `match3: board must be at least
3x3` and `match3: layout must cover the board` describe bad arguments to
`createBoard`. `match3: could not generate a playable board` means the layout or
size leaves no legal move. Use more open cells.
