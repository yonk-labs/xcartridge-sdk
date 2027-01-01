# Xcartridge SDK

Xcartridge SDK is a set of TypeScript building blocks for browser games: a
deterministic runtime, safe local saves, input, sound, and packages for puzzle,
management, RPG, action and sports games. You bring the drawing and the rules.

![Thirteen of the full sample games on a phone-sized screen: a sky platformer, a basketball manager, a squad tactics battle, a party RPG, a marsh tower defense, a sea card game, a market street, a retro shooter, a 3D shooter, three games in walkable towns: a western shooter, a neon city at night and a medieval squad game, and a brawler in a back alley](media/samples.webp)

## A game in 20 lines

```js
import { createRuntime } from '@xcartridge/runtime'

const manifest = { id: 'tap-race', version: '1.0.0', saveVersion: 1, scheduler: 'move',
  renderer: 'dom', offline: false, budgets: { initialJsKB: 100, maxDpr: 2 } }
const rules = {
  init: () => 0,
  step: taps => taps + 1,
  legal: taps => taps < 3,
  project: taps => taps, encode: taps => taps, decode: taps => taps,
}
const game = createRuntime(manifest, rules, 1)
function tap() {
  game.enqueue({ tick: game.tick + 1, seq: 0, type: 'tap', args: null })
  game.step()
  return game.view() < 3 ? game.view() + ' of 3' : 'You win'
}

console.log(tap()) // => 1 of 3
console.log(tap()) // => 2 of 3
console.log(tap()) // => You win
```

[Getting started](sdk/docs/getting-started.md) turns this idea into a page you
can play.

## Start from an idea

Have a coding agent? Clone this repository, open the agent in it and say what you want:

> I want to make a game about running a night market.

It reads [the game guide](sdk/guide/GUIDE.md), asks one question at a time, writes the
plan to `SPEC.md`, builds the game in small steps you can play, checks it and helps you put
it online. You can stop at any point and continue later, or start with a game you
already have.

Games with characters get [a dialogue and story coach](sdk/guide/story.md) too. Ask the agent to
write a scene, find the plot holes or fix lines that sound generic. Missions, quests and branching
stories have [their own page](sdk/guide/quests.md), and a checker that walks every route.

## Play a sample in three commands

You need Node (we use 24; `package.json` asks for 22 or newer) and Python 3 for
the local server.

```sh
npm install
npx xcartridge new my-game --starter puzzle
python3 -m http.server 8080 --bind 127.0.0.1 --directory my-game
```

Open http://127.0.0.1:8080.

## What is included

- A runtime with five schedulers, pause and replay
- IndexedDB saves with revision checks, one-time reward claims and recovery
- Buttons, pause screens, keys, touch, gamepads and Web Audio
- Game packages: match-3, puzzle search, economy, logistics, city, world,
  inventory, progression, loot, quests, combat, tactics, platformer, fps, tower
  defense, waves, deck and sports
- Test helpers, a command line tool and sample games

Each package is an ES module with type declarations.

## Use it with Phaser or three.js

The SDK is not a replacement for Phaser or three.js. It adds the part they leave to you: what happens in the game. So it works with the
engine you already use. Bee Line shows
it: one round, drawn by Phaser on the left and by three.js on the right, at the same time.

[![Bee Line in Phaser and in three.js, side by side](media/bee-line.webp)](sdk/docs/engines.md)

```bash
npx xcartridge new my-game --starter engines
```

[Phaser, three.js and other engines](sdk/docs/engines.md) shows the few lines that connect them,
and how to put a physics library in the rules.

## Sample games

Fourteen are full games with art and sound:

| Starter | Game | Shows |
| --- | --- | --- |
| `platformer` | Sky Post | Eight islands of running and jumping |
| `physics` | Last Straw | Pumpkins, a catapult and eight sheds that really fall over |
| `sports-sim` | Harbor League | A basketball club over many seasons |
| `tactics` | Stone Pass | A squad campaign of eight battles |
| `tower-defense` | Reed Watch | Five marsh maps, towers with upgrade choices and a boss |
| `retro-fps` | Clockwork Cellar | A first-person shooter over four floors |
| `fps` | Signal Station | A first-person shooter in 3D with three.js, up an ice station |
| `city-fps` | Dry Creek | A western town in 3D with a real inside behind each door, first person |
| `city-tps` | Sublevel | A 1990s city at night, over the shoulder, with new places on call |
| `city-tactics` | Lantern Company | A medieval town to walk in, and turn-based fights in its streets and crypts |
| `city-brawler` | Alley Kings | A side-on brawler through back alleys drawn like a cartoon |
| `rts` | Supply Line | A real-time strategy battle in 3D: gather, build, research, attack |
| `rts-2d` | Supply Line 2D | The same battle, flat, with sprites made from the 3D models |
| `deck-builder` | Storm Deck | A card voyage over three seas |
| `rpg` | Ember Road | A party RPG with three story lines, four classes and crafting |
| `management` | Cobble Row | A year on a market street |

The rest are small and show how one kind of game fits together:

| Starter | Game | Shows |
| --- | --- | --- |
| `engines` | Bee Line | One game drawn by Phaser, by three.js, or by both at once |
| `tidepool` | Tidepool | Action, puzzle and trading scenes |
| `puzzle` | Moon Lock | Toggle puzzle with undo and hints |
| `routing-puzzle` | Switch Yard | Track rotation |
| `puzzle-levels` | Glass Garden | Match-3 levels with stored winning routes |
| `match3-combat` | Signal Guard | Match-3 against a clock |
| `survivor` | Star Drift | Swarms and upgrades |
| `fighter` | Brass Ring | Timed strikes and guard |
| `rts-survival` | Last Beacon | Production and raids |
| `transport-tycoon` | Freight Line | Vehicles and demand |
| `city-builder` | Canal Ward | Roads and buildings |
| `grand-strategy` | Island Compact | Alliances and deadlines |
| `investigation` | Night Wire | Limited leads |

See [Samples](sdk/docs/samples.md). The pictures in most full games were made with an AI image generator.

## When not to use it

- You want a renderer, physics, scenes or a level editor. Use a game engine for those, and [add this SDK to it](sdk/docs/engines.md).
- You need multiplayer today. It is in development and experimental, and not in this release.
- You need accounts, cloud saves or a server.
- You need a stable API today.
- Your game must keep working where IndexedDB is blocked and still save.

## Status

Alpha (2.0.0-alpha). Names and behavior can change between versions. Packages
are not on npm: you build tarballs from this repository. We have not tested the
SDK on physical phones. Do that before you ship.

## Documentation

- [Getting started](sdk/docs/getting-started.md)
- [What is in the kit](sdk/docs/components.md): every part, what it saves you, and a game that uses it
- [Best practices for each kind of game](sdk/docs/best-practices.md): what players expect, and what went wrong for us
- [Guide index](sdk/docs/README.md)
- [API reference](sdk/docs/api.md)
- [Troubleshooting](sdk/docs/troubleshooting.md)
- [Contributing](CONTRIBUTING.md), [Security](SECURITY.md),
  [Code of conduct](CODE_OF_CONDUCT.md), [Changelog](CHANGELOG.md)

## License

Apache-2.0. See `LICENSE` and `NOTICE`. Some characters have terms of their own, for their skeletons or for AI training:
see [People](sdk/docs/people.md#licences).
