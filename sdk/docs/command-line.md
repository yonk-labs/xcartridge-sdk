# Command line

Run these from the SDK repository after `npm install`. `npx xcartridge` with no
arguments prints the usage line. Output is JSON, except for `guide`.

The SDK is not on npm. Outside the repository, `npx` would look for a package
on the public registry, so use `node <path to the repository>/sdk/cli/bin.mjs`
there instead.

| Command | What it does |
| --- | --- |
| `npx xcartridge guide [plan\|build\|story\|quests\|pacing\|spec]` | Print the game guide for a coding agent, or one part of it. |
| `npx xcartridge plan <id> [folder]` | Make a folder with an empty plan, before there is a game. |
| `npx xcartridge starters` | List the sample games and the packages each uses. |
| `npx xcartridge new <id> [folder] [--starter name]` | Write a new game. The default sample is `tidepool`. |
| `npx xcartridge components [package]` | List packages, namespaces, dependencies and exports. |
| `npx xcartridge bundle <new.mjs> <list>` | Write one ES module with the chosen parts. |
| `npx xcartridge audit <game folder>` | Report whether a game uses the SDK for the clock, saves, input and audio. |
| `npx xcartridge stamp <game folder>` | Give the finished files a new build ID before a deploy. See [Shipping](shipping.md). |
| `npx xcartridge maps <folder>` | Make a page to look at towns and dungeons, walk in them and copy the code. See [Cities and interiors](places.md). |
| `npx xcartridge art <era> <folder> [look,...]` | Copy the pictures and models one era needs into a game. Add looks, surfaces or styles, such as `ice,snow`, or a style of your own in a `.json` file. `high` adds what High quality needs, `lush` grass and flowers, `comic`, `cel` or `toon` a drawn look. |
| `npx xcartridge people <folder>` | Write a page that shows every person, monster, weapon and move, and saves sprite sheets. See [People](people.md) |
| `npx xcartridge people-art <era> <folder> [name,...]` | Copy the people of one era into a game. Add outfits, ready-made people, hats or weapons by name, and `high` for High quality. See [People](people.md). |
| `npx xcartridge vehicles <folder>` | Write a page where you drive or fly every vehicle and aircraft, and copy the code. See [Tanks, armed cars and aircraft](vehicles.md). |
| `npx xcartridge sound-art <folder>` | Copy the sounds of weapons and vehicles into a game, with the list that says which belongs to what. |
| `npx xcartridge vehicle-art <folder> <name,...>` | Copy tanks, armed cars and aircraft into a game, whole and as a wreck. `t72:ultra` adds the finest shape of one. |
| `npx xcartridge item-art <folder> [name,...]` | Copy icons for items into a game: the ones you name, or all 96 |
| `npx xcartridge check <manifest.json>` | Validate a manifest. |
| `npx xcartridge progression <trace.json>` | Check level, cash and gear over a campaign. |
| `npx xcartridge pacing <moments.json>` | Find dead stretches in a playthrough. |
| `npx xcartridge difficulty <trials.json>` | Check easy, medium and hard win rates. |
| `npx xcartridge gate <runs.json> <game id> <build hash>` | Check device test records. |
| `npx xcartridge info` | Print the version and the package list. |

Exit codes: 0 for success, 1 when a check ran and failed, 2 for bad input or
usage.

## new

```sh
npx xcartridge new my-game --starter tactics
npx xcartridge new my-artist-copy --rts --with-baker  # Include the sprite baker and medium-detail models
npx xcartridge new quick-look
npx xcartridge new my-game-2 ../games/my-game-2 --tactics
```

The ID is lower case letters, digits and dashes, starting with a letter. The
folder defaults to the ID. It must not exist, or hold only a plan made by `plan`, which stays
as it is. `--tactics` is short for
`--starter tactics`. The new folder holds `index.html`, `game.js`, `style.css`,
`sdk.js`, `sw.js`, `game.manifest.json`, `AGENTS.md` (rules for coding agents)
and `CLAUDE.md`, plus `shell.js` or `hint.js` depending on the sample.

The generated `sdk.js` is minified. Game rules and screen files stay readable.
The offline installer caches up to six files at once. The smaller games show
an update button in the footer when paused or finished.

## bundle

```sh
npx xcartridge bundle game-kit.mjs inventory.emptyInventory,inventory.transact,ui.choiceList
npx xcartridge bundle systems.mjs sports,logistics,city
```

Name whole packages or single exports, separated by commas, with no spaces. The
target ends in `.js` or `.mjs` and must not exist. Import by namespace:
`import { inventory, ui } from './game-kit.mjs'`.

## audit

```sh
npx xcartridge audit my-game
```

The audit reads the scripts that `index.html` loads. It fails a game that drives
the browser API itself (`requestAnimationFrame`, `indexedDB` or `localStorage`,
gamepad or key up events, `AudioContext`) and never calls the matching SDK entry
point. Not using a feature is fine. It also lists older SDK versions and service
workers that delete caches without a prefix, and labels where `${...}` sits in plain
quotes, so the player would read the code. It reads source only: it cannot
judge gameplay, save safety or speed. It also cannot see through a bundler, so
audit a folder whose `index.html` loads your source, not a built file.

To keep your own system on purpose, put `sdk-exceptions.json` next to
`index.html`:

```json
{ "storage": "Live saves use our own database. Migration is planned for 1.0." }
```

The keys are `runtime`, `storage`, `input` and `audio`.

## Other scripts

| Script | What it does |
| --- | --- |
| `npm run build` | Pack every package into `dist/xcartridge-sdk` and test installing them. |
| `npm run samples` | Run the browser checks on every sample. |
| `npm run docs:api` | Regenerate the [API reference](api.md). |
| `npm test`, `npm run typecheck` | Test the SDK. |
