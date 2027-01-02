# Samples

Each sample is a small game you can play and take apart. From the SDK
repository:

```sh
npx xcartridge new my-game --starter tactics
python3 -m http.server 8080 --bind 127.0.0.1 --directory my-game
```

Open http://127.0.0.1:8080. Then edit the files in `my-game`. `npm run samples`
checks them all in headless Chromium. `npx xcartridge starters` lists the packages
each one bundles.

## Features to try

- In **Harbor League** and **Ember Road**, choose **Earlier saves** on the title screen after playing. Pick a dated run, review what changes, then cancel or restore. The current run moves to the archive.
- In **Stone Pass**, **Harbor League** or either **Supply Line**, open **Replays** on the title screen and choose **Record this session**. After a battle or match, **Review game** opens a timeline with game statistics. Export the replay before reloading.
- In **Last Beacon**, choose **Guide first raid** before buying a unit. Queue a guard, move the spare defender north, then start the clock. The queue shows cumulative time until each unit arrives. A guard finishing at the instant of the raid counts toward defense.
- In **Reed Watch**, watch the wave countdown and the cheapest upgrade for an existing tower. The hint shows the spot number, price or shortage. An upgrade takes effect immediately. The clock uses game seconds, so triple speed shortens the time available to act.
- In **Dry Creek**, **Sublevel**, **Lantern Company** and **Alley Kings**, visited areas are cached as you play. Choose **Settings → Download full game for offline play** before heading somewhere without a connection.

## Full games

Start here to see what a finished game looks like. Each has a title screen, teaching,
art, sound, settings, saves and a test that plays it with scripted players.
The rules are in `rules.js`, apart from the screen.

| Starter | Game | What you do | Read it for |
| --- | --- | --- | --- |
| `platformer` | Sky Post | Carry mail over eight islands, with three stars on each | Fixed step movement, text maps, touch buttons, a solver that proves every level |
| `physics` | Last Straw | Knock down eight sheds with a catapult and some pumpkins | [Physics in the rules](engines.md#with-a-physics-library): a save in the middle of a crash, the same crash on every device, a stored winning shot per level |
| `sports-sim` | Harbor League | Run a basketball club: games, trades, draft and contracts | A long season sim, a live match, trade logic, balance over many careers |
| `tactics` | Stone Pass | Lead a squad through eight battles | Turn based rules, honest previews, undo, foes that explain themselves |
| `tower-defense` | Reed Watch | Defend a marsh village on five maps | Lanes, waves, targeting, upgrade choices, a boss with phases |
| `rts` | Supply Line | Gather, build a base, research and beat an enemy commander, in 3D | The `rts` rules, hundreds of soldiers in few draw calls, ground that gets levelled, fog, orders for a finger and a mouse |
| `rts-2d` | Supply Line 2D | The same game, flat | Sprites photographed from the 3D models, one set of rules with two pictures, a 3 MB game that needs no 3D graphics |
| `deck-builder` | Storm Deck | Sail three seas with a deck you build | Card effects, foes that show their next move, a branching map, relics |
| `retro-fps` | Clockwork Cellar | Fight through four floors of an old clock factory, first person | A raycaster on a 2D canvas, mouse, touch and gamepad looking, lamps that save, a map solver |
| `fps` | Signal Station | Climb through an ice station to its mast, first person in 3D | three.js with few draw calls, ledges and drops, baked lamp light, shaders built while loading, a lost graphics chip |
| `city-fps` | Dry Creek | Win back a western town, in and out of its houses, first person in 3D, inked like a comic | A walkable town with an inside behind each door, shops with customers, a pack and a locker, contracts in places made from a seed, showdowns on one long street, a horse to ride and bandits on horseback, running, ducking, dodging and kicking |
| `city-tps` | Sublevel | Search a 1990s city for what got out of a sealed lab, over the shoulder, drawn as a soft cartoon | A follow camera, a dodge roll with the shared rules, a locker and three kinds of shop, callouts to sewers, labs and roadblocks |
| `city-tactics` | Lantern Company | Hire a squad, walk a medieval town and fight turn by turn in its streets and crypts, drawn like a storybook | One map for walking and for fighting, a quest guild, a pack with a page for each hero, XP and talents, rooms that stay dark until you see them |
| `city-brawler` | Alley Kings | Fight through five back alleys, seen from the side, with fists, bins and frying pans | Fights with a warning before each blow, holds and throws, alleys from two eras made from a seed, poses without motion files |
| `rpg` | Ember Road | Lead a party through three story lines, each opening a new floor | Quests as data, maps that change with the story, party fights with honest previews, classes, crafting |
| `management` | Cobble Row | Run a market street for a year | A calendar, forecasts with the real rules, rivals, events, restore points |

## Small samples

One screen each. They share `shell.js`, which handles the clock, saves, pause and
restart. The rules are in `game.js`.

| Starter | Game | You do | Change first |
| --- | --- | --- | --- |
| `puzzle` | Moon Lock | Light nine moons, with undo and hints | The toggle rule |
| `routing-puzzle` | Switch Yard | Rotate track to connect two points | Tiles and ports |
| `match3-combat` | Signal Guard | Match to strike, shield and heal against raids | Match effects and raid timing |
| `survivor` | Star Drift | Survive 30 seconds and pick upgrades | Enemy timing and upgrades |
| `fighter` | Brass Ring | Jab, chain and guard | Timing and hit windows |
| `rts-survival` | Last Beacon | Queue units and hold two fronts | Costs and raids |
| `transport-tycoon` | Freight Line | Assign vehicles to routes | Vehicles and demand |
| `city-builder` | Canal Ward | Build homes and mills beside roads | Terrain and costs |
| `grand-strategy` | Island Compact | Win over three neighbors in time | Deadlines and income |
| `investigation` | Night Wire | Check records and name the thief | Records and profiles |

## Samples with their own screen

Small games with their own `index.html`, `game.js` and styles.

| Starter | Game | What it shows |
| --- | --- | --- |
| `tidepool` | Tidepool | Three scenes in one page (steering, a puzzle, a port), a web worker hint, sound, separate save slots |
| `engines` | Bee Line | One round drawn by Phaser, by three.js, or by both at once. The rules import neither. See [the guide](engines.md) |
| `puzzle-levels` | Glass Garden | Ten match-3 levels with a move limit, ice, pots and holes, rules in `rules.js` and a stored winning route per level |

`tidepool` is the default when you leave out `--starter`.

## What a generated folder holds

| File | Purpose |
| --- | --- |
| `index.html`, `style.css` | The page |
| `game.js` | The game you edit |
| `rules.js`, `art/` | The rules and pictures, in the full games |
| `sdk.js` | The bundled SDK. Do not edit it. |
| `game.manifest.json` | ID, version, scheduler and budgets |
| `sw.js` | Offline cache |
| `AGENTS.md`, `CLAUDE.md` | Rules for coding agents |

`game.js` imports from `./sdk.js` by namespace, such as `runtime` and `storage`.
To add a package, bundle a second file with `npx xcartridge bundle` and import
it, and add that file to `sw.js`.

The shared shell is meant for samples. It uses a fixed seed and saves after each
action. Write your own for a real game, starting from
[Getting started](getting-started.md).
