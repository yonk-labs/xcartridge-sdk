# What is in the kit

An engine such as Phaser or three.js gives you a picture. This kit gives you the game behind it. Each module below is a problem that comes
back in game after game, solved once, tested, and free of any engine. Take one or take all of them.

This is the short tour. The 44 modules hold almost 500 functions, and each one does more than fits in a line here.

- [Every game needs these](#every-game-needs-these)
- [Rules for your kind of game](#rules-for-your-kind-of-game)
- [Worlds and people](#worlds-and-people)
- [Ways to find out if it is good](#ways-to-find-out-if-it-is-good)
- [Help for you and your coding agent](#help-for-you-and-your-coding-agent)
- [What is not in it](#what-is-not-in-it)

The full list is in the [API reference](api.md).

## Every game needs these

| You need | What the kit does | Module | Guide |
| --- | --- | --- | --- |
| A clock | Runs your rules in steps: in real time, by turn, by move, by calendar or on the minute. Pauses for real. Deals luck that can be repeated from a number | `runtime` | [Concepts](concepts.md) |
| Progress that is safe | Saves in the browser, keeps older copies, repairs a damaged save, upgrades an old one, and copes with two open tabs | `storage` | [Saving](saving.md) |
| Buttons | One table of actions for keyboard, mouse, touch and gamepad. Players can change them, and every hint names the right button | `input` | [Input](screens-input-sound.md) |
| Screens | Choice lists, meters, step-by-step playback, and a button that asks "are you sure?" without falling for a double click | `ui` | [Screens](screens-input-sound.md) |
| Sound that works on phones | Music that changes with the action, sounds that make room for each other, and a start that iPhones allow | `audio` | [Sound](screens-input-sound.md) |
| A picture that stays smooth | Lowers the sharpness when a device cannot keep up, fills in between steps, and draws nothing when nothing changed | `render-canvas` | [Frame cost](screens-input-sound.md#frame-cost) |
| First lessons | Shows the next thing to learn once, and remembers it | `onboarding` | [Onboarding](rpg-and-progression.md#onboarding-and-awards) |
| Awards | Counts toward an award and gives it once | `achievements` | [Onboarding](rpg-and-progression.md#onboarding-and-awards) |
| Daily and weekly events | The same challenge for everybody on the same day, and a table of best scores | `liveops` | [Events](sports-and-cards.md#daily-and-weekly-events) |
| A way to hear from players | A play log that a player can copy to you, a file that replays their game, and a feedback form. Nothing is sent on its own | `debug`, `feedback`, `diagnostics`, `analytics` | [Play log](testing-and-balance.md#record-a-real-play-session) |
| A release | A build label, an update that waits for a save, and a list of what is still missing | `release` | [Shipping](shipping.md) |
| The words they all share | The types for commands, saves and the manifest | `contracts` | [Concepts](concepts.md) |

## Rules for your kind of game

These are the rules of play, ready to use. You bring the numbers, the art and the idea.

| Your game | You do not have to write | Modules | See it in |
| --- | --- | --- | --- |
| Match-3 and tile puzzles | Matches, falling tiles, special tiles, crates and walls, a board that always has a move, undo, hints, and a search for the winning route | `match3`, `puzzle-board` | Glass Garden, Moon Lock, Switch Yard |
| Platformer | Running and jumping in fixed steps, with the small mercies that make a jump feel fair: a moment after the edge, and a press that came early | `platformer` | Sky Post |
| Shooter, first or third person | Walls, sight, doors, guns, dodge, duck, kick, and foes that find you, warn you and take turns | `fps` | Clockwork Cellar, Signal Station, Dry Creek, Sublevel |
| Tower defense and waves | Lanes, leaks, targets a tower can really hit, and waves that react to your defense and announce what is new | `tower-defense`, `waves` | Reed Watch, Star Drift |
| Real-time strategy | Gathering, building, power, training, research, fog, aircraft, squads that find their way, and an enemy commander with three levels who plays by your rules | `rts` | Supply Line, Supply Line 2D |
| Tactics on a grid | Reach, paths, lines of sight, circles and rings, and zones a foe controls | `tactics` | Stone Pass, Lantern Company |
| Fights of any kind | Damage, armor, cover, flanking, abilities with cooldowns, poison and stun, combos, and battles of whole armies | `combat` | Alley Kings, Ember Road, Brass Ring |
| RPG | A pack with weight and shapes, gear with parts, crafting, loot tables, classes, skills, levels and perks | `inventory`, `equipment`, `loot`, `characters`, `progression` | Ember Road |
| Pack, shop and crafting screens | One look for all of them: your hero, drag and drop, compare, buy, sell, store and craft. Works with a finger, a mouse and a gamepad | `rpg-ui` | Ember Road, Dry Creek, Lantern Company |
| Missions and stories | Straight and branching quests as data, a journal, places that change, and a checker that finds dead ends | `quests` | Ember Road |
| Tycoon and management | Prices that hold until you accept, rent and wages by the day, routes, fleets and trade, travel on a map of towns, orders that take time, and borders | `economy`, `logistics` | Freight Line, Cobble Row |
| City builder | Building on a grid with undo, roads, power, services, demand, happiness and people who move in or out | `city` | Canal Ward, Cobble Row |
| Strategy with rival powers | Nations that plan, trade, make war and make peace, and a map of the story | `world` | Island Compact, Last Beacon |
| Cards | Draw, energy, discard, and a check that a deck is legal | `deck` | Storm Deck |
| Sports league | Fixtures, tables, playoffs, drafts, trades, contracts, a salary cap, injuries, morale and records over many seasons | `sports` | Harbor League |
| Rivals at the right level | Opponents that grow with the campaign, not with the player's luck or gear | `opponents` | [The guide](action-and-strategy.md#opponents-that-scale) |

## Worlds and people

You can have a town to walk in before you have drawn anything.

| You want | What the kit does | Module | Guide |
| --- | --- | --- | --- |
| A town, a harbor, a factory, an army base | Builds it from a number, in sixteen eras from castles to the future, with a real inside behind the doors | `places` | [Cities and interiors](places.md) |
| Dungeons, caves, shops, jails, labs | The same call makes the rooms, the way down, and jobs that open a new place each time | `places` | [Cities and interiors](places.md) |
| To see it in 3D | Draws those places with three.js, in low, medium and high quality, natural, drawn like a comic, or in black, white and red | `places-view` | [Cities and interiors](places.md) |
| People in it | Townspeople, gangs, police, zombies and skeletons that suit the era. They walk, talk, sit, fight and fall | `people`, `people-mainstreet` | [People](people.md) |
| A dog, a cat or a dragon | They walk, run, bite and fall by the same numbers as people, and the dragon flies and breathes fire | `people`, `people-fire` | [Animals](people.md#animals) |
| Tanks, trains and aircraft | Tanks, armed cars, 26 guns, steam vehicles, trains on a track and 19 aircraft: they drive, fly, aim, fire and burn out by plain numbers | `vehicles`, `vehicles-view` | [Tanks, trains and aircraft](vehicles.md) |
| Characters for a 2D game | Turns any of them into sprite sheets, and shows sprites in a 3D world | `sprite-maker`, `sprites` | [Sprite sheets](people.md#sprite-sheets-for-2d-games) |

## Ways to find out if it is good

Most kits stop when the game runs. This is where we lost the most time in real games, so it is where this kit has the most to give. The rules
need no screen, so a scripted player can finish your game a hundred times while you get coffee.

| It tells you | With | Module |
| --- | --- | --- |
| Which way of playing wins too often, or never | Several scripted players on the same luck | `testkit` |
| If easy is easy and hard is hard | Win rates against a target, with the margin of error | `opponents`, `testkit` |
| Where the game drags | The longest stretch with nothing new, no reward or no rest | `progression` |
| If every quest can be finished | A walk through every branch, one at a time | `quests` |
| If every door, chest and corner of a made town can be reached | A walk over every street and floor | `places` |
| What a player really did | A recording that plays their game again, step by step | `debug` |

[Which check do I need?](testing-and-balance.md#which-check-do-i-need) has the full list.

## Help for you and your coding agent

- **[Best practices](best-practices.md)** for each kind of game: what players expect, what went wrong for us, and what to check.
- **A game to start from.** `new` copies any sample into a folder of your own, ready to play. See [Samples](samples.md).
- **Guides for a coding agent.** `guide` takes it from an idea to a finished game: planning, building, story and dialogue, quests, pacing.
  A person makes the decisions, and the agent writes them down.
- **An audit.** `audit` reads your game and says which parts of the kit it uses, and which it wrote again by hand.
- **Pages to look around in.** `maps` shows every town and room, `people` shows everybody who can live there, and `vehicles` lets you drive every tank. Each gives you the code to copy.

See [Command line](command-line.md).

## What is not in it

- **A drawing engine.** Use Phaser, three.js, PixiJS or plain canvas. [They fit together](engines.md).
- **Online multiplayer.** It is in development and experimental, and not in this release.
- **Accounts or a server.** The rules run the same everywhere, which helps if you build one.
- **A visual editor.** Levels and stories are data in your own files.
