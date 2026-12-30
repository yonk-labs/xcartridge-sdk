# People

`people` fills a street, a shop or a gang with animated people. You ask for an era, a role and a seed, and get somebody who suits the
place. They move by a few plain numbers, so your rules never deal with motion files. The four city samples get everybody from here:
townspeople, gangs, bosses and heroes.

## Look first

```sh
npx xcartridge people ./people-page
python3 -m http.server 8080 --bind 127.0.0.1 --directory people-page
```

The people page shows everybody: every era, role, outfit, monster, hat, weapon and move, alone or as a crowd. Press **Copy code** for the
command and the calls. It also makes [sprite sheets](#sprite-sheets-for-2d-games). The page holds all the art, about 150 MB, so keep it out of your game.

## Copy the art

```sh
npx xcartridge people-art west ./my-game/art/townspeople                          # every outfit of one era
npx xcartridge people-art west ./my-game/art/townspeople hazmat-zombie,revolver   # and more, by name
npx xcartridge people-art west ./my-game/art/townspeople high                     # and what High quality needs
```

Run it again to add more: it keeps what the folder has, and never replaces a file you made yourself.

An era is about 5 MB, for Low and Medium together. A phone on Low loads about 3 MB of it. `high` adds about 9 MB. After the era come outfits of
another era, ready-made people, weapons, hats and extras, moves such as `punch`, or `high`.

The eras are those of [`places`](places.md). `comicjapan` and the like dress for the time they show, and the plain `comic`, `cel` and `toon` cities
wear present-day clothes. There are also
`seventies`, `heroes` and `monsters`. [Main Street](#main-street) is different: its people are cartoons.

## A street full of people

```js no-run
import * as THREE from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { loadPeople, styleOf } from '@xcartridge/people'

const people = await loadPeople({ THREE, GLTFLoader, renderer: view.renderer, art: './art/townspeople/',
  style: styleOf(region.town.era, 'comic'), quality: 'low' })

// Twelve different people. The same words and seed always give the same twelve.
const crowd = people.dealt({ era: 'west', role: 'civilian', count: 12, seed: 4 }).map(who => people.make(who))
for (const person of crowd) view.actors.add(person.root)
await Promise.all(crowd.map(p => p.ready))

// Every frame, for each of them:
person.root.position.set(x, 0, y)
person.root.rotation.y = Math.PI / 2 - yaw
person.move({ time: seconds, walked: squaresWalked, pace: 1 })
```

- **`make` answers at once.** The person can be moved from the start and shows when the files are there. `person.ready` tells when, or
  which file is missing. New people arrive one at a time, so a street that fills up does not stutter.
- **`prepare` is for a loading screen.** `await people.prepare(cast.map(who => ({ who, moves: ['punch'] })))` gets a whole cast ready together, more
  than twice as fast, and `make` is quick for them afterwards. Let the town load at the same time: put both in one `Promise.all`.
- **`dealt`** picks a crowd. An outfit comes back when the era has no other left or everybody would need files of their own, and then in
  other colours, on another build and with another face. `repeats` says how often, 2 unless you change it. Police and soldiers keep the
  colours of their uniform.
- **A person for a save** is `person.who`: plain data. Hand it back to `make`. When an SDK update no longer has that outfit, somebody of
  the same era and role comes instead, if you asked with an era and a role.
- **Somebody with a name** is `people.make({ look: 'west-deputy', seed: 7 })`. `people.looks({ era: 'west', role: 'police' })` lists outfits.
- **Ready-made people** are finished characters, such as monsters: `people.make({ ready: 'hazmat-zombie' })`. Sixteen of them are everyday people of the 1950s to today, such as `seventies-flares` and `modern-puffer`.
- **Roles** are `civilian`, `police`, `soldier` and `thug`, and more in some eras: `people.roles('castle')`.

## Hats, extras and random fighters

Twenty hats and twenty extras fit anybody: a sheriff, a zombie, a goose. Name them for `people-art` like everything else.

```js no-run
const pirate = people.make({ look: 'west-sheriff', wears: ['hat-pirate', 'addon-tesla'] })
await pirate.dress(['hat-magician'])                     // something else on, and the rest off
console.log(await people.wears())                        // every one in the art folder: its name, and where it goes

const gang = await people.fighters({ count: 6, seed: 3 })   // a body, a hat, an extra and an odd weapon each
const six = gang.map(who => people.make(who))
```

- **One thing goes in each place:** the head, the back, an arm, a hand, a shoulder, the chest, the waist, the feet or the air beside them.
- **`fighters`** deals from what the art folder has, or from your own lists: `bodies`, `hats`, `extras`, `weapons`. An empty list gives nobody one.
  No part comes back before its list is used up, and the same seed deals the same gang.
- **They are in `person.who`,** so a save keeps what somebody wears.

## Moving

```js
import { mixOf } from '@xcartridge/people'

const walking = mixOf({ time: 0, walked: 0.65, pace: 1 }, { walk: 1.3, jog: 2.6 })
console.log(walking)                                  // => [ { name: 'walk', weight: 1, legs: 1, at: 0.5 } ]
const hitWhileWalking = mixOf({ time: 0, walked: 0, pace: 1, hurt: 0.25 }, { walk: 1.3, jog: 2.6 })
console.log(hitWhileWalking.map(m => m.name).join())  // => walk,hit
```

`move` takes `time`, `walked`, `pace`, `aim`, `up`, `swing`, `hurt`, `down`, `talk`, `glance`, `sit`, `kneel`, `duck`, `prone` and `shins`. The same numbers give the same pose, so a
replay looks the same. `walked` is the way they went, not the speed: with it, feet stay where they step.

| Number | From 0 to 1 |
| --- | --- |
| `pace` | 0 stands, 1 walks, 1.6 runs |
| `swing` | One blow or shot, from its start to its end. Leave it out, or -1, for none |
| `hurt` | 1 when hit, then down to 0 |
| `down` | Falls, and stays down at 1 |
| `talk`, `aim` | How much of it. `aim` needs a `weapon` |
| `kneel` | How far the knees are bent. The feet stay where they are, so it walks too |
| `duck` | Right down behind something low, with the back bent and the gun ready |
| `prone` | Lies on the ground. `aim` rests the gun on the elbows, and `walked` crawls. The head stays over the position, so the legs need 1.5 m behind it |
| `shins` | For somebody who lies: the lower legs are up, where a wall is close behind |

- **`sit: 0.47`** puts them on a seat that high, in metres, with the feet on the floor. `thingsIn` from `places` says which of its people sit,
  how high and which way: `seat.high` and `TURN_YAW[seat.turn]`. Turn only the head of somebody who sits, with `glance`.
- **A weapon** goes in the hand with `people.make({ ..., weapon: 'revolver' })`. The fingers close on it, and it brings the moves that fit it.
  `await person.arm('winchester')` changes it, and `arm(null)` empties the hand.
- **Each weapon strikes in its own way.** `swing` plays the move that suits it best: a knife stabs, a war hammer comes down. `await people.attacks('war-hammer')`
  lists what suits it. Name the others in `moves` and for `people-art`, and play them with `act`.
- **Odd weapons,** 24 of them, are for games that joke: a baguette, a stop sign, an angry gnome.
- **`aim: 1` with `up`** points the barrel straight ahead, `up` radians above level. The legs go on walking.
- **`person.muzzle()`** is where the barrel ends, or the point of a knife. Start the flash and the bullet there.
- **`hold(thing)`** hangs something of your own from the hand, such as a sack. **`wear(thing)`** puts it on the head.
- **`tint(r, g, b)`** is for one person: a flash when hit, or the light where they stand.
- **`people.make(who, { headless: true })`** leaves the head out, for a view through their own eyes: hang the person on the camera, and the
  hands hold the gun as everybody's do. `headless: 'legs'` leaves only the legs, for a kick: show it for as long as `kick` lasts.

## Main Street

The people of the `mainstreet` era are cartoons of the 1950s: big round heads, drawn faces, thick lines. There are 36 townsfolk and 24 monsters,
from a mailman to a lizard mailman. They are drawn in the game, so they need no files, and their code is a module of its own.

```js no-run
import { loadPeople } from '@xcartridge/people'
import { mainstreet } from '@xcartridge/people-mainstreet'

const people = await loadPeople({ THREE, GLTFLoader, renderer, art: './art/townspeople/', style: 'mainstreet', mainstreet })
const crowd = people.dealt({ era: 'mainstreet', role: 'civilian', count: 8, seed: 2 }).map(who => people.make(who))
const visitor = people.make({ era: 'mainstreet', role: 'monster', seed: 4 })
```

- **Monsters** come only when you ask for that role, or for one by name.
- **They stay cartoons** in every style. With the style `mainstreet`, ready-made people are drawn to match. Outfits of another era use `toon`.
- **The face is part of `person.who`,** so a save keeps it. Everybody moves by the same numbers and holds the same weapons.

## Blows, throws and falls

Name the moves you want when you make somebody, and copy them with `people-art`. Then `act` plays one, and `at` says how far through it is.

```js no-run
const boxer = people.make({ look: 'nineties-street-thug' }, { moves: ['punch', 'other-punch', 'kick', 'knockback'] })
boxer.move({ time, act: 'punch', at: 0.3 })               // the arm is out
boxer.move({ time, walked, pace: 1, act: 'punch', at: 0.02, upper: true })  // fists up, and the legs walk on
```

Let your rules decide when a blow lands, and make `at` reach that moment then. Draw back slowly before it, so that a player sees it coming.

| Move | Lands at | Move | Lands at |
| --- | --- | --- | --- |
| `punch`, `kick` | 0.30 | `sword-swing` | 0.55 |
| `kick-round`, `kick-spin` | 0.33 | `sword-stab` | 0.47 |
| `dagger-stab`, `axe-swing` | 0.35 | `overhead` | 0.45 |
| `hit` | 0.23 | `spear-stab` | 0.50 |

- **`other-`** before a name does it with the other hand: `other-punch`.
- **`knockback`** ends flat on the back, and `get-up` starts there. `moves/moves.json` in the art lists every move.
- **`person.crown(thing)`** puts a ring round the brow of anybody, over hair or hat. Model it round a ring of radius 1, with the face towards +z.
- **Things of your own to hold** go into `loadPeople({ weapons: { pan: { hold: 'one', grip: [0, 0.05], v, f } } })`: upright, with corners `v` in
  millimetres, faces `f` as `[colour, corner, corner, corner]`, and `grip` in metres.
- **A body of your own** is `people.make({ file: './art/hero.glb' })`. Its skeleton needs the usual names, such as Mixamo's. It gets every move
  and weapon.

`createEffects` of [`places-view`](places.md#shots-blows-and-dust) draws the flash, the sparks and the dust.

## Somebody on a pack or shop screen

`portrait` draws a person on a canvas of your own, with the renderer the game already has. Make a person for it alone, because a person
can stand in one place only.

```js no-run
import { portrait } from '@xcartridge/people'
const canvas = document.createElement('canvas'), at = portrait({ THREE, renderer, canvas, back: '#3b2c20' })
const me = people.make({ look: 'west-sheriff', weapon: 'shotgun' })
// Each frame while the screen is open:
me.move({ time: seconds, aim: 0.3 })
at.draw(me, Math.sin(seconds / 3) * 0.2)
```

Give the canvas to the `hero` pane of an [item screen](rpg-and-progression.md#pack-storage-shops-and-crafting-screens).

## Sprite sheets for 2D games

Anybody here can be a sprite, with any of their moves, seen from 8, 4, 2 or 1 sides. Pick somebody on the people page, press **Make sheets**, then
**Save as zip**. The zip holds the pictures, `sprites.json`, lists for Phaser and PixiJS, and how to use them.

Play them with `sprites`, a small module without three.js:

```js no-run
import { Sprites } from '@xcartridge/sprites'

const deputy = await Sprites.load('./art/deputy/sprites.json')    // once for everybody who looks like this
const p = deputy.spawn('walk')
p.face(dx, dy)                                                    // the way they go on the screen
p.update(seconds)
p.draw(pen, x, y)                                                 // x and y are where the feet are
```

- **`p.play('attack', { again: true, then: 'idle' })`** strikes once and goes back to standing. `p.done` says when a move that does not repeat is over.
- **Scale:** everybody is drawn to the same scale, so a child comes out smaller. Pick the height of a grown-up in pixels.
- **In a 3D scene,** `const Billboard = billboards(THREE)` stands them up: `new Billboard(deputy, 'walk')` has a position and a heading like a
  3D person, and costs two triangles. Call `update(seconds, camera)` each frame.
- **From code:** `makeSheets(people, who, { moves, directions, height, tilt })` and `zipSheets` of `sprite-maker` do what the page does, in the browser.
- **The licences go along:** the zip has `SOURCES.txt`. Sprites of a Meshy character are pictures of that character with its moves, so ship them with it.

## Looks and quality

`people.restyle('toon')` and `await people.setQuality('high')` change everybody while the game runs. `styleOf(era, art)` gives the style that
goes with a town. The styles are `regular`, `comic`, `toon` and `mainstreet`. A cel town uses `toon`.

A place in [noir](places.md#make-it-look-like-your-game) prints the people in it by itself. In a scene of your own, `noir: 'steel'` in `loadPeople` or
`people.restyle('comic', 'steel')` prints each of them, and `makeSheets` takes `noir` for sprites.

| | `low` | `medium` | `high` |
| --- | --- | --- | --- |
| Triangles for one person | 2,000 | 5,000 | 10,000 |
| Pictures | Small | Small | Full size |

A person is one draw call in every style, and two with a weapon. `people.dispose()` gives back everything.

## Licences

Two licences cover these people, and both let you ship them in a game.

- **Shapes and pictures** are free for any use (CC0), with one exception: the 16 people of the group Civilians, the goose, the frog, bigfoot and
  the fridge. Use, change, share and sell those as you like, but do not train AI models with them.
- **Skeletons and moves of 37 ready-made people** are Meshy's, such as those of the skeletons, zombies, robots and the goose. Each has a `licence`
  line in `library/plugin.json` that says so. You can use them with their own character,
  changed or not, in games and in packs of characters. Do not offer the skeletons or moves on their own, and do not put them on
  characters that were not made with Meshy. [Meshy explains it here](https://help.meshy.ai/en/articles/900000394-animation-library-motion-and-ai-identifiers-what-your-license-covers).

`people-art` copies `SOURCES.txt` next to the art. Keep it there.
