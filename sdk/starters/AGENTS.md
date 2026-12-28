# Agent instructions

This game runs on the Xcartridge SDK. Build the game. Do not rebuild the SDK.

Run the commands below from this folder. If the SDK repository moves, update the
path. The SDK is not on npm, so never install a package called `xcartridge`.

| SDK owns | This game owns |
|---|---|
| Clock, pause and resume (`runtime.createRuntime`) | Rules, combat and AI |
| Saves (`storage.openSlot`) | What a save contains |
| Input processing (`input`) | What each control does |
| Audio mixing (`audio`) | Sounds and music |
| Transaction, skill tree and economy mechanics | Items, skills, prices and rewards |

If there is a `SPEC.md`, read it first. It holds the plan and shows which phase is next.
To continue it, or to plan a change, run `{{sdk}} guide` and follow what it prints.

## Always

- Run `{{sdk}} components` before writing infrastructure. Add what you need
  with `{{sdk}} bundle <new-file.mjs> <package[.export],...>`.
- Keep existing save formats readable. Bump `saveVersion` and migrate.
- Before calling work finished, run this in the game folder and paste its output:
  `{{sdk}} audit .`
- Before every deploy, add new files to the list in `sw.js` and run `{{sdk}} stamp .`
  as the last step.
- To test like a player, open the game with `?log`, play through the screen, and read
  `xcartridgeReport().text`. For a bug, use `?debug`, then replay the file with
  `debug.replayReport`. Add `recorder.scene` and `recorder.event` calls for new screens.
- Record missing or awkward SDK features in `SDK-GAPS.md` with the file and the
  workaround.
- Load art and audio by scene. `budgets` in the manifest covers what loads before
  play starts. It is not a cap on the game. Never cut or downgrade content to fit
  a total size.

## Ask first

- Replacing an SDK system with your own. If approved, record why in
  `sdk-exceptions.json`, for example `{"audio": "Needs positional audio the SDK lacks."}`.

## Never

- Edit a generated SDK bundle or paste SDK source into the game. Fix it in the
  SDK repository.
- Delete caches or storage that lack this game's id prefix.
