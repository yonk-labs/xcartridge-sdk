# People

`people` fills a street, a shop or a gang with animated people. You ask for an era, a role and a seed, and get somebody who suits the
place. They move by a few plain numbers, so your rules never deal with motion files. The four city samples get everybody from here:
townspeople, gangs, bosses and heroes.

## Look first

```sh
npx xcartridge people ./people-page
python3 -m http.server 8080 --bind 127.0.0.1 --directory people-page
```

The people page shows everybody: every era, role, outfit, monster, animal, hat, weapon and move, alone or as a crowd. Press **Copy code** for the
command and the calls. It also makes [sprite sheets](#sprite-sheets-for-2d-games). The page holds all the art, about 360 MB, so keep it out of your game.

## Copy the art

```sh
npx xcartridge people-art west ./my-game/art/townspeople                          # every outfit of one era
npx xcartridge people-art west ./my-game/art/townspeople hazmat-zombie,revolver   # and more, by name
npx xcartridge people-art west ./my-game/art/townspeople west-sheriff:ultra       # one person in the finest detail
npx xcartridge people-art west ./my-game/art/townspeople high                     # everybody in high detail
```

Run it again to add more: it keeps what the folder has, and never replaces a file you made yourself.

An era is about 5 MB, for Low and Medium together. A phone on Low loads about 3 MB of it. `high` adds about 9 MB and `ultra` about 14. For
[one person](#a-mix-of-levels) `:ultra` adds about 0.7 MB. After the era come outfits of another era, ready-made people, [animals](#animals),
[horses, riders, dinosaurs and mechs](#horses-riders-dinosaurs-and-mechs), weapons, hats and extras, moves such as `punch`, or `high` and `ultra`. Somebody ready-made
adds about 0.3 MB, or up to 1.1 with moves of their own, and an animal about 0.5 MB.

The eras are those of [`places`](places.md). `comicjapan` and the like dress for the time they show, and the plain `comic`, `cel` and `toon` cities
wear present-day clothes. There are also
`seventies`, `heroes` and `monsters`, and two battlefields: `muhi` is Hungary in 1241, with Mongols, knights and villagers, and `waterloo` is 1815, with
the French, British, Prussian and Dutch lines. [Main Street](#main-street) is different: its people are cartoons.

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
- **Ready-made people** are 134 finished characters: `people.make({ ready: 'hazmat-zombie' })`. They come only by name, so no werewolf walks into
  a western street by itself. `await people.readyMade('werewolf')` lists those in your art folder with a tag. Tags are `hero`, `soldier`, `police`, `thug`,
  `civilian`, `cyborg`, `robot`, `wasteland`, `mutant`, `monsters`, `werewolf`, `zombie`, `skeleton`, `demon`, `undead` and `creature`, and eras such as `fifties`.
- **Roles** are `civilian`, `police`, `soldier` and `thug`, and more in some eras: `people.roles('castle')`.

## An army

A living person costs the processor time in every frame, so a street has about thirty. For a battle, draw everybody who looks the same together:

```js no-run
const riflemen = await people.army({ ready: 'german-rifleman', weapon: 'kar98k' }, { room: 300 })
view.actors.add(riflemen.root)

// Every frame:
riflemen.clear()
for (const s of soldiers) riflemen.add(s.x, 0, s.y, Math.PI / 2 - s.yaw, s.moving ? 'walk' : 'aim', s.walked)
riflemen.show()
```

- **The poses** are `stand`, `aim`, `duck`, `prone`, `walk`, `run`, `advance` with the gun up, `attack` and `fall`. For the three that walk, the last number is
  how far they have come. For the others it is how far through the pose they are, 0 to 1, so `add(x, 0, y, turn, 'fall', 1)` is somebody on the ground.
- **More poses:** `poses: { cheer: [{ time: 0, act: 'cheer', at: 0 }, { time: 0, act: 'cheer', at: 0.5 }] }, moves: ['cheer']`. Each is a list of moments for `move`.
- **A color for a team or a hit** is one more argument with `r`, `g` and `b`, such as a `THREE.Color`. Two teams can share an army.
- **It looks like the living one** in every style, with its outline and its shadow. The poses change in steps, and nobody turns their head. Use
  `make` for whoever comes close to the camera, and the army for the rest.
- **Use `low` or `medium`.** An army keeps every pose as a shape of its own, about 40 of them, and the style and level it was made with. After `restyle` or
  `setQuality` make a new one and call `dispose` on the old one.
- **Decide who really fights.** Let the dozen soldiers near the player aim and hit. The others can fire at nothing in particular. Nobody sees the
  difference, and the player is not shot by forty people at once.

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
- **Monsters have blows of their own.** With empty hands, `swing` is a slam of a werewolf, a swipe of a reaper or the scratch of a zombie, not a punch.
  `await people.attacks('werewolf-alpha')` lists them, the first one first.
- **Odd weapons,** 24 of them, are for games that joke: a baguette, a stop sign, an angry gnome.
- **`aim: 1` with `up`** points the barrel straight ahead, `up` radians above level. The legs go on walking.
- **`person.muzzle()`** is where the barrel ends, or the point of a knife. Start the flash and the bullet there.
- **`hold(thing)`** hangs something of your own from the hand, such as a sack. **`wear(thing)`** puts it on the head.
- **`tint(r, g, b)`** is for one person: a flash when hit, or the light where they stand.
- **`people.make(who, { headless: true })`** leaves the head out, for a view through their own eyes: hang the person on the camera, and the
  hands hold the gun as everybody's do. `headless: 'legs'` leaves only the legs, for a kick: show it for as long as `kick` lasts.

## Animals

A German shepherd, a bulldog, two cats, and a dragon that flies and breathes fire. Name them for `people-art`, like a weapon. They come only when you ask
for one by name: no crowd, role or random gang ever has one in it.

```js no-run
const dog = people.make({ animal: 'german-shepherd' }, { moves: ['sit', 'bark'] })
dog.move({ time, walked, pace: 1.6 })                       // it runs
dog.move({ time, walked, pace: 1, swing: 0.45 })            // it bites. Add upper: true to an act, and it walks on meanwhile
dog.move({ time, act: 'sit', at: time / 1.67 % 1 })
console.log(await people.animals())                         // every one in the art folder, with its moves: how long, and when a blow lands
```

They move by the same numbers as people, and `hurt`, `down`, `talk` and `glance` work too. A dog barks for `talk`.

| Animal | Walks, runs at, in squares a second | `swing` | Lands at | More moves |
| --- | --- | --- | --- | --- |
| `german-shepherd`, `bulldog` | 0.5, 2.5 and 0.4, 2 | `bite` | 0.45 | `sit`, `sleep`, `bark`, `howl`, `sneak`, `jump`, `swim`, `fetch`, `play-bow` |
| `tabby-cat`, `longhair-cat` | 0.3, 1 | `bite` | 0.50 | The same. `bark` is a meow |
| `ember-dragon` | 0.8, and it does not run | `attack` | 0.57 | `claw` 0.47, `slam` 0.52, `fire-breath`, `roar`, `take-off`, `fly-flap`, `fly-glide`, `land` |

- **Speeds** are those at which the legs look natural. Faster is fine: the paws keep up with `walked`.
- **They hold and wear nothing.** `sit` with a height, `kneel`, `duck`, `prone` and `aim` are for people.
- **The dragon is 3 m high,** and 7 m wide with its wings open. `take-off` ends 2.3 m over the floor, `fly-flap` and `fly-glide` stay there, and `land` comes
  down again. To fly higher, lift `root.position.y`.
- **Sprite sheets** of an animal work like those of a person. The fire is not in them.

A dragon breathes fire with `people-fire`, a small module of its own. It draws a stream of flames in one draw call, and works for a flamethrower too.

```js no-run
import { flames } from '@xcartridge/people-fire'
const Fire = flames(THREE), fire = new Fire({ flat: style === 'comic' })      // flat has hard edges and an ink line
scene.add(fire)
// Every frame, `at` goes from 0 to 1 in 3.1 seconds:
dragon.move({ time, act: 'fire-breath', at })
if (at > 0.1 && at < 0.4) fire.blow(dragon.muzzle(), way, seconds)            // from the mouth, along a direction of length 1
fire.update(seconds)
```

The fire hits nobody. Your rules say who stands in it.

## Horses, riders, dinosaurs and mechs

They come by name as the animals do, and move by the same numbers. A horse and its rider are one body: you place it, turn it and save it as one.

```sh
npx xcartridge people-art west ./my-game/art/townspeople painted-mounted-sheriff,mounted-knight,tyrannosaurus,kestrel
```

```js no-run
const rider = people.make({ animal: 'painted-mounted-sheriff' }, { moves: ['mount', 'dismount', 'gallop-attack'] })
rider.move({ time, walked, pace: 1.6 })                     // at a gallop
rider.move({ time, walked, pace: 1.6, swing: 0.4 })         // and fires without breaking step
rider.muzzle()                                              // the end of the revolver. Of a lance or a sword, its tip
await rider.arm('cavalry-sabre')                            // or null, for empty hands

const mech = people.make({ animal: 'kestrel', loadout: ['mech-prism', null, 'mech-siege-gun', 'mech-frost'] })
await mech.arm('mech-railgun', 1)                           // another weapon on its second hardpoint
mech.muzzle(1)                                              // where that one fires from
```

| Kind | Names | Strikes with |
| --- | --- | --- |
| 12 horses | `bay-horse`, `gray-horse`, `chestnut-horse`, `black-horse`, and with a saddle `painted-horse-` and `buckskin`, `bay`, `coal`, `pinto`, `chestnut`, `black`, `charger`, `dun` | `rear` |
| 9 painted riders | `painted-mounted-` and `sheriff`, `cowboy`, `outlaw`, `plains`, `union`, `continental`, `redcoat`, `knight`, `mongol` | What they hold |
| 17 more riders | `mounted-sheriff`, `mounted-cowboy`, `mounted-drover`, `mounted-native-american-archer`, `mounted-native-american-guide`, `mounted-knight`, `mongolian-horse-archer`, `union-cavalry`, `confederate-cavalry`, `continental-cavalry`, `redcoat-cavalry`, four of `muhi` and two of `waterloo` | What they hold |
| 9 dinosaurs | `tyrannosaurus`, `raptor`, `carnotaurus`, `ceratosaurus`, `allosaurus`, `spinosaurus`, `triceratops`, `longneck`, `pteranodon` | `bite`, `gore`, `sweep`, or `dive` from the air |
| 8 mechs | `red-guard`, `blue-sentinel`, `iron-heavy`, `kestrel`, `rampart`, `bastion`, and on four legs `hound`, `siege-walker` | `fire`, `volley`, `bash` |

- **`people.animals()` says the rest:** the `kind` of each, its height, its moves and when a blow lands, the `weapon` of a rider and the `hardpoints` of a mech.
- **Riders take every weapon that people do,** and keep their own when you name none. `gallop-attack`, `trot-attack` and
  `walk-attack` are whole rounds of a charge, for an army or a sprite sheet.
- **`mount` and `dismount`** start and end with the rider on the ground beside the horse. To walk off, hide the rider there and show a `painted-horse-`
  and a person in their place.
- **`people.modules()`** lists the 24 weapons for mechs. Any of them fits any hardpoint. Your rules say what each does: the picture shows no shot.
- **They are tall.** A rider is 2.5 m high, a mech up to 5.3 m and `longneck` too, so none of them fits through a door.
- **A rider adds 0.4 to 0.6 MB, a dinosaur about 0.4 MB and a mech 0.4 to 1.3 MB,** for Low and Medium together.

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
| `monster-slam` | 0.44 | `monster-swipes` | 0.25 and 0.49 |
| `monster-bite` | 0.31 | `monster-roar` | Never. It takes 2.7 seconds |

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

## Soldiers and their guns

There are British, Soviet and German soldiers of the Cold War and before, next to the American ones:
`british-rifleman`, `british-paratrooper`, `british-desert-gunner`, `soviet-rifleman`, `soviet-winter-gunner`, `soviet-sniper`,
`us-infantryman-1968`, `us-infantryman-1985`, `soviet-motor-rifleman-1975`, `soviet-paratrooper-1984`, `british-infantryman-1982` and
`west-german-1985`. Name them for `people-art`, at any quality.

The new weapons are `enfield`, `sten`, `bren`, `mosin`, `mosinpu`, `ppsh`, `dp27`, `akm`, `ak74`, `ak74m`, `ak12`, `sks`, `svd`, `m16a1`,
`m16a2`, `m4a1`, `hk416`, `scarh`, `m40`, `m107`, `mk22`, `fal`, `l85a1`, `l96`, `lw21`, `g3a3`, `gr1`, `aug`, `famas`, `qbz95`, `stinger`, `igla`,
`zkzm` and `phasr`. `stinger` and `igla` are held and fired like a long gun. Nothing steers after them: that is for your rules.

The crews of the [guns](vehicles.md#artillery) use the moves `kneel`, `kneel-work`, `stoop-work`, `sit`, `shell-carry`, `shell-load`,
`shell-take`, `ram`, `lanyard-ready`, `lanyard` and `cover-ears`. You can give them to anybody.

## Sounds

`npx xcartridge sound-art ./my-game/art/sounds` copies the sounds of weapons and vehicles, about 4 MB, with `sounds.json`. It says which
sounds belong to what. Play them with your own audio code.

```js no-run
const book = await (await fetch('./art/sounds/sounds.json')).json()
book.weapons['mosin']                 // the name of a sound, or { use, hit, reload }
book.vehicles.sherman                 // { idle, move, tracks, turret, fire, reload, destroyed }
book.sounds['tank-gun']               // { files: [...], gain, near, far, from }
```

A sound has several files. Take one at random each time. All of them are CC0, and `SOURCES.txt` in the folder says where they come from.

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
- **Events:** `p.addEventListener('strike', e => ...)` fires when the blow or shot of a move lands, so your rules can act at that moment.
  `'finished'` fires when a move that does not repeat is over. A `Billboard` has the same two. `e.move` and `e.time` say which and when.
- **Scale:** everybody is drawn to the same scale, so a child comes out smaller. Pick the height of a grown-up in pixels.
- **In a 3D scene,** `const Billboard = billboards(THREE)` stands them up: `new Billboard(deputy, 'walk')` has a position and a heading like a
  3D person, and costs two triangles. Call `update(seconds, camera)` each frame.
- **For a crowd,** `const crowd = billboardCrowd(THREE)` draws them together: `crowd.spawn(deputy, 'walk')` gives a `Billboard`, and one
  `crowd.update(seconds, camera)` moves everybody. 300 of them with shadows take 2 draw calls and not 600.
- **From code:** `makeSheets(people, who, { moves, directions, height, tilt })` and `zipSheets` of `sprite-maker` do what the page does, in the browser. To make many, call them one after another. `sheets.split` names moves whose pictures are on more than one image.
- **A gun's flash:** `flash: true` puts the flash and the smoke of a shot in the pictures. Leave it out when your game draws its own.
- **The licences go along:** the zip has `SOURCES.txt`. Sprites of a Meshy character are pictures of that character with its moves, so ship them with it.

## Looks and quality

`people.restyle('toon')` and `await people.setQuality('high')` change everybody while the game runs. `styleOf(era, art)` gives the style that
goes with a town. The styles are `regular`, `comic`, `toon` and `mainstreet`. A cel town uses `toon`.

A toon keeps its own face, painted flat. `toon: 'sitcom'` or `toon: 'wacky'` in `make` or `dealt` gives it a made-up one, like a television cartoon for
grown-ups. Every seed gets another, and `person.who` keeps it for a save. `{ face: 'wacky', nose: 'long' }` chooses a part of it. This is for outfits, and
not for ready-made people.

A place in [noir](places.md#make-it-look-like-your-game) prints the people in it by itself. In a scene of your own, `noir: 'steel'` in `loadPeople` or
`people.restyle('comic', 'steel')` prints each of them, and `makeSheets` takes `noir` for sprites.

| | `low` | `medium` | `high` | `ultra` |
| --- | --- | --- | --- | --- |
| Triangles for one person | 2,000 | 5,000 | 10,000 | 30,000 |
| Good for | A crowd on a phone | A crowd | People you talk to | The hero, a boss, a portrait |

A level the folder does not have becomes the best one it has.

### A mix of levels

Thirty people at `ultra` are 900,000 triangles, more than a whole city. So give each group its own level:

```js no-run
const people = await loadPeople({ THREE, GLTFLoader, renderer, quality: { all: 'low', hero: 'ultra', gang: 'medium' } })
const ray = people.make({ look: 'west-sheriff', quality: 'hero' })
const thug = people.make({ look: 'west-bandit', quality: 'gang' })
const passer = people.make({ look: 'west-farmer' })          // Like `all`.
await people.setQuality({ all: 'medium', hero: 'ultra', gang: 'high' })   // From the settings. Only those who change are made again.
```

- **The names are yours.** `quality` can also be a level, such as `quality: 'ultra'`. It then stays the same whatever the settings say.
- **Copy only what you need:** `west-sheriff:ultra` brings the finer shape of one person, and works for ready-made people, animals, weapons, hats and
  extras too.
- **Full-size pictures of cloth and skin** come with `high` or `ultra` for everybody. They are heavy and hardly show, so one person does not bring them.
- **The city samples do this.** The hero and the last boss are finer than the street.

A person is one draw call in every style, and two with a weapon. `await people.dispose()` gives back everything.

## Licences

Two licences cover these people, and both let you ship them in a game.

- **Shapes and pictures** are free for any use (CC0), except those of 79 people, nine weapons and 36 animals, riders and mechs that `SOURCES.txt` names. Among them are everyday
  people of the 1950s to today, the soldiers of the 1940s and of the Cold War, everybody of the wasteland, the werewolves, the reapers, the dinosaurs, and every horse and rider whose name begins with `painted`. Use, change, share and sell
  those as you like, but do not train AI models with them.
- **Skeletons and moves of 37 ready-made people** are Meshy's, such as those of the skeletons, zombies, robots and the goose. Each has a `licence`
  line in `library/plugin.json` that names Meshy. You can use them with their own character, changed or not, in games and in packs of characters. Do
  not offer the skeletons or moves on their own, and do not put them on characters that were not made with Meshy. The skeletons and moves of everybody
  else, and of the animals, are free (CC0). [Meshy explains it here](https://help.meshy.ai/en/articles/900000394-animation-library-motion-and-ai-identifiers-what-your-license-covers).

`people-art` copies `SOURCES.txt` next to the art. Keep it there.
