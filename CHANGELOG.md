# Changelog

Versions are alpha. Anything can change between them.

## 2.0.0-alpha.43

### Added

- **Trains:** six steam engines and four cars. `makeTrack`, `makeTrain`, `stepTrain` and `uncouple` of `vehicles` run them round every bend, and
  `vehicles.rails(track)` of `vehicles-view` draws the rails. Each car is a vehicle, and the armoured one has a gun at both ends.
- **Six steam vehicles:** a tricycle, a carriage, an omnibus with two decks, a land ship with a gun, a walker on six legs, and an airship that
  flies as high as `high` of its orders says.
- `logistics`: a map of towns. `makeRoads`, `sendTo` and `travel` move armies and envoys along the roads, `lands` and `borders` draw whose land
  is where, and `commission` and `passTime` run orders that are paid now and take effect later.
- `sprite-maker`: `flash: true` puts the flash and the smoke of a gun in the pictures.
- Two sounds of steam, for 135 in all.

### Changed

- The vehicles page holds 190 MB of art instead of 150.

## 2.0.0-alpha.42

### Changed

- `rts`: the Hard commander runs six squads of engineers instead of seven and decides every three seconds instead of two. In Supply Line
  players won four to five times less often on two of the three maps than on the third. Now it is about as hard on each. Easy and Normal play as before.

### Fixed

- `rts`: a commander that chose a building site its engineers could not get to built nothing else for the rest of the battle. Now it builds only where they can
  walk or cut their way to, and sells a site that somebody has shut off.

## 2.0.0-alpha.41

### Changed

- `rts`: whoever shoots can be seen by the other side for four seconds. Rockets reach further than most buildings see, so a base could be shot at by
  somebody who never showed up.
- `rts`: engineers cut their way through trees when nothing else leads to where they have to go, and take another tree or rock when they cannot walk to
  the one they were sent to. `wayTo` has a `cut` option for it.
- Supply Line: in Hold the oil three raids come for the refinery instead of two, each with rockets. Building it and then only watching used to win.

### Fixed

- `rts`: squads stood still behind their own people, sometimes for more than three minutes. Now they slip past each other after a second and a half. The other side
  still blocks the way.
- `rts`: engineers tried again and again to reach a tree, a rock or a building site nobody can get to. A site like that now says so once, with the
  event `refused`, and they go back to work.

## 2.0.0-alpha.40

### Added

- `fps`: horses. `mount` and `dismount` put the player in the saddle and back on foot. The stick becomes the reins, looking and shooting stay free, and
  a gallop can throw whoever stands in the way aside. `horseRoom` says whether a horse fits somewhere.
- `fps`: the foe role `ride`, riders who gallop past, fire and come again. They keep to open ground, and `wideSpot` finds some for them.
- Dry Creek: a horse of your own once the saloon is quiet, which waits where you left it and comes along on the coach. Riders come as a second wave in the
  ambush and in contracts on a street. Games saved before this go on as they were.

## 2.0.0-alpha.39

### Added

- `people`: horses, riders, dinosaurs and mechs, 55 in all. They come by name with `make({ animal })` and move by the same numbers as everybody.
  Riders shoot, slash or charge with a lance at a gallop, take every weapon that people do, and get on and off their horse. A mech has four to
  eight hardpoints for 24 weapons of its own: `loadout` in `make`, `person.arm(weapon, hardpoint)`, `person.muzzle(hardpoint)` and `people.modules()`.
- `people.animals()` also tells the `kind`, the height, the weapon and the hardpoints of each.
- `people`: two eras, `muhi` (Hungary in 1241) and `waterloo` (1815), two more outfits for the west, nine ready-made people and 21 weapons.
- `vehicles`: five guns of 1815 with their crews: `fr6`, `fr12`, `uk9`, `ukhowitzer` and `pr6`.
- The people page shows all of them, with a choice of weapon for each rider and each hardpoint.

### Changed

- `people.animals()` lists 60 instead of five once all art is copied. Filter by `kind: 'animal'` for the dogs, the cats and the dragon.
- A bow is drawn back and looses an arrow with `swing`, also on foot.

### Fixed

- Supply Line: on a small phone without a narrow font, the numbers at the top ran over the edge. They now go on a second line.

## 2.0.0-alpha.38

Added:

- **`createSaveQueue`** writes saves one after the other, and **`createSaveSession`** looks after a whole slot: older versions, damaged saves, checkpoints and a second tab.
- **`restoreCheckpoint`** puts an earlier save back. Harbor League and Ember Road offer it as "Earlier saves".
- **Replays** in Harbor League, Stone Pass and both Supply Lines: record a session, then look at it on a timeline. `reviewReport` does the work.
- **Two missions in Supply Line,** orders to follow another squad, and a 2D picture for computers without WebGL 2.
- **The four town games start sooner.** They load art when you get there, and Settings downloads the rest for offline play.
- `sharedView` and `enqueueNext` in `runtime`, `menuAnimation` in `render-canvas`, `quoteBuild`, `reinforce` and `finishBattle` in `rts`, `countOf` and using up items by name in `inventory`, either-or skills in `skillTree`.
- `xcartridge new --rts --with-baker` adds the tools that turn 3D models into sprites.

Changed:

- `places-view`, `vehicles-view` and `sprite-maker` now need `places`, `vehicles`, and `people` with `sprites` beside them, and are smaller for it. Install those too.
- `transactBatch` adds one revision for a batch, and not one for each step.

Fixed:

- With a gamepad, a stick held through a pause no longer walks the player on the first frame after it.
- A key that a player changed in an older version can no longer stop a game from starting when a new action is added.
- Ember Road: a stone in a weapon can be swapped with a full bag.
- Stone Pass: "Drive Back" also pushes a foe that is two tiles away, as its text says.
- Reed Watch: a pest can no longer appear past the end of its path.
- Supply Line: a building needs living engineers, and a command post aims from its middle.

## 2.0.0-alpha.37

Fixed:

- In Supply Line, more than 999 of anything cut off the Pause button on a small phone. Large numbers are now short: 1.2k, 12k.

## 2.0.0-alpha.36

Added:

- **`rts`, the rules of a real-time strategy battle:** squads, gathering, 14 buildings, 12 pieces of research, power, an army limit, fog of war, helicopters and
  bombers, and an enemy commander with three levels who plays by the same rules. Engineers fell trees and level slopes before they build.
- **Supply Line,** a sample game in 3D made with it: `xcartridge new my-game --starter rts`. **Supply Line 2D** is the same game, flat, in 3 MB: `--starter rts-2d`.
- **`photoBooth` and `packPictures`** in `sprite-maker` photograph 3D models and cut them out, shadow included, for a 2D game.
- **A guide to all of it:** `sdk/docs/real-time-strategy.md`.
- **Helicopters and planes:** 19 aircraft in `vehicles` and `vehicles-view`. `makeAircraft`, `stepAircraft`, `fireAircraft`, `release` and `downed` fly them by plain numbers.
  The picture has turning rotors, folding wheels, jet flames and a wreck, and can also follow numbers of your own. On the vehicles page you can fly them.
- **Six more ground vehicles:** jeep, half-track, Avenger, TOW tripod, hover tank and hover scout.
- **Roads and bridges:** `buildAt` lays a `road` and puts a `bridge` across water.
- **`shapeAt`** moves the ground of open land, to level a place for a building.
- **`mapPointer`** tells about a right click with `order`, and about a finger that holds still with `hold`, so one finger can move the map and still draw a box.
- **`people.army`** draws hundreds of soldiers who look the same, in every style, with outline and shadow.
- **21 guns,** from a medieval bombard to HIMARS, in `vehicles` and `vehicles-view`. They shoot in an arc, fold up, and get crews with `picture.crew(people)`.
- **Guided missiles:** `fireMissile`, `homeShot` and `release(jet, 'missiles')`.
- **British, Soviet and Cold War soldiers,** 34 more weapons and eleven moves for gun crews.
- **Sounds** of weapons and vehicles, all CC0: `xcartridge sound-art`.
- **Sprite events:** a sprite or billboard tells `strike` and `finished`. `sheets.split` names moves that span several images.
- **`billboardCrowd`** in `sprites` draws a whole crowd of sprites together in a 3D scene: 2 draw calls for 300 of them with shadows, and not 600.
- **The play log** tells when the screen shows `undefined`, `NaN` or `[object Object]`.
- **`controls.back(play, event)`** goes back from a menu to a shooter, and starts the game once the mouse aims again.
- **Dungeons to order:** `floors`, `rooms`, `locks`, `secret`, `traps` and `enemies` in a place ask, and `entrance` to turn a building round.
- **`interact`** takes keys, springs traps and finds secret doors. **`eventsUsed`** and **`restoreEvents`** keep that in a save.
- **`journey`** finds a way across floors and up to a catwalk.
- **`readPlace`** reads a level from the interior builder's editor, and `withPlace` takes its floors.
- **`markers: 'fitted'`** puts bed and chest markers on their furniture. Without it every map stays as it was.

Fixed:

- In the four samples with a gun, going back from the menu with P, Escape or Enter left the player unable to turn until they clicked.
- `audit` counts `createBindings` and `shooterControls` as input.
- Two people on the catwalk of a factory can see each other. `canSee` said no before.
- A room whose pictures failed to load can be shown again.
- Gear on animated characters stays in place in saved sheets, and big characters are no longer cut off.
- `people.dispose()` also gives back the shapes of weapons and hats. It now returns a promise, and waits for people who are still on their way.
- A stream of fire sends only its new flames to the graphics chip, and not all 3,000 each time.

Changed:

- The vehicle art in the SDK grew from 21 MB to 150 MB, and the people art to 360 MB. A game holds only what it copies.
- Cloth and skin pictures of people load with the first outfit, not before.
- Locked and unfound doors are closed to `walkable`, `walkWay`, `floorAt`, `shooterMap` and `textMap`.
- Big caves and lamps are built faster, with the same result.

## 2.0.0-alpha.35

Added:

- **Buildings a game can place one at a time.** `buildAt` puts up barracks, a tent, a command post, a motor pool, a factory, a refinery, a lab, a power plant, a castle keep, a
  tower, a turret, a gate, walls, fences or sandbags, on open land, a battlefield or free grass in a town. Each has three styles, 16 team colours and building stages.
- **`canPlaceAt`** says whether one fits, **`updateAt`** finishes, captures or opens it, **`builtAt`** says where it stands and where its units come out, and **`buildSize`** how
  much room it takes. `destroyAt` leaves a wreck, or the ground from before.
- **`view.redraw(squares, true)`** lets what was destroyed fall apart. A pillbox leaves broken walls over a crater.
- **`bases: 'large'`** in `makeRegion` gives each start of open land more level ground.
- **On the map page:** a tap that builds. **Copy code** includes what was built.

Changed:

- `canSee` on open land knows what `buildAt` put there.
- The four city games may have 50 KB more script. The models of the buildings are 17 KB when compressed.

## 2.0.0-alpha.34

Added:

- **Open land:** `setting: 'openland'` in `makeRegion` is a natural map with nothing built on it, for strategy, survival and city-building games. `hills` gives it
  plateaus, a gentle roll or steep hills. It can be `alien`, with giant mushrooms, crystals and glowing water, and `giant` or `vast`, up to 408 by 294 squares.
- **`destroyAt`** blows up or clears away what stands on a square, in any setting, and keeps the map, the doors and the parked cars right.
- **`canBuildAt`** says whether a building fits on a spot.
- **`view.redraw`** shows what was destroyed without moving the camera. It draws only the parts of the map that were hit.
- **On the map page:** open land, and a tap that blows things up, clears them away or says whether a house fits. **Copy code** includes the hits.
- **`TILE.CLIFF` and `TILE.FORD`.** `textMap` shows a cliff as `=`.

Fixed:

- **The Update button always appears on a slow phone.** It stayed away for a whole visit when the browser found the new version before the game had started.
- **Nobody appears out of nowhere after a fight** in Dry Creek and Sublevel. The barkeep and the arcade's owner hide behind their counter from the start and get up when it is quiet.
  Guests and clerks are there when you come back.
- **Land and water past the edge of a drawn map** are drawn like the map itself.

Changed:

- The four city games may have 20 KB more script. The town generator and its picture grew by 11 KB.

## 2.0.0-alpha.33

Added:

- **`stations: 'kerb'`** in `makeRegion` parks police cars and fire engines at paved streets too, and never two where they block a road. It is the better choice for a new
  game, so the map page uses it. Without it every map stays as it was.

Fixed:

- **Sunlit roofs were almost black** in towns at Medium and High. They show their colour now, and flat ground still has no stripes. Maps and saves are the same.

## 2.0.0-alpha.32

Added:

- **Battlefields, forests and jungles** as a `setting` of a town in `places`: hills, trenches with ramps, watchtowers, bunkers, trails, huts, and caves you
  walk right through. A battlefield has one to three bunkers and towers on each side. `flooding` puts water in the trenches, and `waterAt` says how deep.
- **Ground that goes up and down.** `groundAt` gives its height, `floorAt` follows it, `vault` is a jump into or out of a trench, and `canSee` looks over
  hills and not through them.
- **Slopes in `fps`:** `slopes` in a map holds the corner heights of each cell. Players and foes walk up and down them, and shots stop at the ground.
  `shooterMap` fills it in. A map without it plays exactly as before.
- **Open halls:** `warehouses: true` opens the warehouses and factories of an industrial district, so you walk from yard to yard without loading.
- **The catwalks of a town** can be climbed: those of open halls, and the one of the map that is one large factory.
- **On the map page:** the new places, few or many trees and ruins, open halls, flooded trenches, and jumping with E or the space bar.
- **Tanks and armed cars:** `vehicles` drives, aims and fires a Sherman, a Panther, a T-72, an Abrams, a Bradley, a BMP-2 or a Humvee by plain numbers that fit in a save.
  `vehicles-view` draws them, with tracks that roll, smoke, fire and a turret that flies off. `xcartridge vehicles` makes a page to drive them, and `vehicle-art` copies them
  into a game. See [Tanks and armed cars](sdk/docs/vehicles.md).
- **Animals:** a German shepherd, a bulldog, two cats, and a dragon that flies. `people.make({ animal: 'bulldog' })` walks, runs, bites, flinches and falls by the
  same numbers as people. `people.animals()` lists what else each can do. They come only by name, never in a crowd or a gang.
- **`people-fire`,** a small module that draws a stream of flames in one draw call, for the dragon's breath or a flamethrower.
- **38 more ready-made people:** four cyborgs, 13 people of the wasteland, six werewolves, three reapers, three soldiers of today and nine German, Japanese
  and American soldiers of the 1940s. That makes 122.
- **19 weapons of the 1940s,** such as the M1 Garand, the MP 40, the bazooka and the Panzerfaust.
- **Better cloth** in the style `regular`: folds at elbows and knees, seams, hems, and threads you see from close by. It costs one to three milliseconds a
  frame for thirty people. The drawn styles do not use it.
- **Two made-up cartoon faces** for the style `toon`: `toon: 'sitcom'` or `toon: 'wacky'` in `make`.
- **Two scythes,** and four moves for monsters: `monster-slam`, `monster-swipes`, `monster-bite` and `monster-roar`.
- **`people.readyMade('werewolf')`** lists only those with that tag, and `people.attacks` also takes the name of somebody ready-made, a monster or an animal.
- **Ultra, a fourth quality for people,** with about 30,000 triangles for one person. It suits a hero, a boss or a portrait.
- **A mix of qualities:** `quality: { all: 'low', hero: 'ultra' }` in `loadPeople` and `setQuality`, and `quality: 'hero'` in `make`. The four city samples
  draw their hero and last boss finer than the street.
- **`people-art west ./art west-sheriff:ultra`** brings the finer shape of one person, for about 0.7 MB. `ultra` brings it for everybody.
- **The people page** shows the animals and the new people, plays their moves with the fire, and makes sprite sheets of them.

Changed:

- **A town only loads the surfaces it shows,** and vehicles and textures are packed smaller, so places appear sooner.
- **Fallen werewolves lie flat,** and no longer keep their legs in the air.
- **Monsters with empty hands strike in their own way** when `swing` goes up: a slam, a swipe or a scratch, where it was a punch. `people-art` brings that move.
  An art folder from before keeps the punch until you run `people-art` again.
- **`SOURCES.txt` names the 58 people, nine weapons and five animals** whose shapes and pictures may not be used to train AI models.
- The four city samples may use 40 KB more script, because towns, cloth and faces do more.

Fixed:

- **Crooked houses** (`exaggerate` in a style) stopped every town with a factory, a harbor or an army building from being drawn.
- **Some people held a weapon through their own arm or leg** for good, when they arrived while the way round it was still being worked out.
- **Moves that belong to one ready-made person,** such as `penguin_walk` of the goose, were not found with a path such as `./art/people/`.

## 2.0.0-alpha.31

Added:

- **Foes that use cover.** Give a foe in `fps` a `cover`, and it runs to something low, kneels behind it, comes up to shoot with its usual warning, and goes
  down again. It leaves when you get round the side, when a charge lands close by, and after a while. A near miss keeps it down. Dry Creek's gunmen and
  Sublevel's guards and grenadiers do it. Those who run at you don't.
- **Lying down.** `prone` in the player of `fps`: the lowest, slowest and steadiest way to shoot, and hard to hit from far away. Getting up takes half a
  second, so it is no answer to somebody who runs at you. Z, D-pad left, or Lie on the touch screen, next to Duck. The player can change all three.
- **You can see that you are covered.** `coverNow` answers it for the screen, the sounds and the foes with one line of sight. `stanceSign` shows the
  stance and a shield, a green bow under the sight says that something low hides you, and a shield marks a foe behind cover.
- **People can duck, lie, crawl and shoot from the ground:** `duck`, `prone` and `shins` in `person.move`, with every body and weapon.
- **Shields on the squares** of Stone Pass and Lantern Company: half a shield for 20% cover, a full one for 40%. In Lantern Company, whoever has low cover
  kneels behind it.
- **`view.follow` takes `low` and `nearest`,** for a camera behind somebody who kneels or lies.
- **`updateButton` in `release`:** a button on the title screen when a newer version is waiting. It stores the game first, and does not switch when that fails. All 16
  full samples have it. A tab that comes back into view also looks for a new version.
- **`shotBlocked` in `fps`:** the crate that hides you also stops your shot, and the sign says so.

Changed:

- **Firing over a crate on your knees shows your head for a moment** in Dry Creek and Sublevel. Before, you could shoot and nobody could hit back.
- **Those who throw** in these two games also throw at a player who hides behind something low.
- **Gunmen and guards warn for longer and wait longer between shots,** because in cover they live longer.

Fixed:

- **Stone Pass said "Cover 20% on one side" for foes with blades,** who ignore cover. Both tactics games now say from whom a square protects, how much, and
  that a shot at somebody in the open does 1 more.
- **A failed save was hidden while playing** in Reed Watch, Stone Pass, Storm Deck and Sky Post. It is on the screen now. In Glass Garden a failed save counted as done.
- **Reed Watch did not save a map in progress for about half of all players.** Closing the page in the middle of a map lost that map, and nothing said so. Finished maps were
  kept. Now it saves for everybody.

A game that uses none of the new settings plays exactly as before, and older saves still open.

## 2.0.0-alpha.30

Added:

- **Factories you can walk in.** Tall halls with machines and a catwalk that you climb with `floorAt`, behind the doors of industrial towns, as a job with
  `withPlace`, or as one large hall for two teams with `setting: 'factory'`. Sublevel has jobs in them. See [Factories](sdk/docs/places.md#factories).
- **Noir,** an art style that prints streets, rooms and people in black, white and crimson, with one more ink if you like. All four walkable-town samples
  have it under Art style. `view.inked` keeps foes red and everybody else not.
- **A thunderstorm** as the light over a town, with lightning only when you ask for it.
- **People can wear things:** 20 hats and 20 extras that fit anybody, 16 everyday people of the 1950s to today, and 24 odd weapons. `people.fighters` deals
  random gangs from them.
- **Each weapon strikes in its own way.** A knife stabs and a hammer comes down. Copy the art again with `people-art` to get it: an old folder goes on as before.

Changed:

- Six hair and clothing parts whose licence was unclear are gone. 48 outfits have other parts in their place, so some people look a little different.
- Somebody with a weapon keeps it out of their own body and the floor. The game works that out between frames, once for each body and weapon, so loading takes no longer.
- `people-art` counts hats and extras in, and a weapon in the copied list names only the attacks that came along.
- Twenty of the new people have a limit of their own: use them freely, but do not train AI models with them. See
  [Licences](sdk/docs/people.md#licences).

Fixed:

- **One command that crashed the rules could end a game for good.** It stayed in line and in the save, so the game crashed again on every try and after every
  reload. Now it is dropped, the error reaches you once, and a save that is already stuck comes free.
- **A debug report keeps the moves that led to a crash** when the game goes on afterwards. They are a recording of their own, before the latest one.
- **Lantern Company got stuck on skills that need no target.** With Guard chosen, a tap on a foe left a grey "Choose a target". Now it is an attack, and a tap
  on a friend or a free square works as usual too. With Cleave chosen, a tap on a foe it reaches means Cleave.

## 2.0.0-alpha.29

Fixed:

- **The four walkable-town samples took about twice as long to load as they had to.** People came in one after another, and the town waited for the last of
  them. `people.prepare` gets a whole cast ready together behind a loading screen, and the town loads at the same time.
- **An art style picked while one of these games was still loading** was kept, but not drawn until the next start.
- **Last Straw ignored a pumpkin that landed on a crow.** A crow left only when it touched the ground. Now a hit counts too.
- **Aiming in Last Straw is steadier.** The pull is drawn on the screen, the angle no longer jumps when the drag turns too far, pushing works like
  pulling, and the last shot leaves a trail to aim the next one from. The second level has one more pumpkin, because it was harder than the third and fourth.
- [Best practices](sdk/docs/best-practices.md) and [What is in the kit](sdk/docs/components.md) say that they are a selection.

## 2.0.0-alpha.28

Added:

- **Bee Line, the `engines` sample:** one game drawn by Phaser 4, by three.js, or by both at once. Switch in the middle of a round.
- **Last Straw, the `physics` sample:** fire pumpkins at the crows in eight sheds. Real physics that can be saved in the middle of a crash,
  and ends the same on every device. A solver proves that every level can be won.
- **[What is in the kit](sdk/docs/components.md):** a walk through all 44 modules, what each one saves you, and a game that shows it.
- **[Best practices for each kind of game](sdk/docs/best-practices.md):** what players expect, what went wrong in our own games, and what to check.
- **Which check do I need?** and a test suite for your game, at the top of [Testing and balance](sdk/docs/testing-and-balance.md).
- **A guide for [Phaser, three.js and other engines](sdk/docs/engines.md).** Its code runs on both engines in the browser tests.

Fixed:

- **3D games stuttered on sharp screens.** `resolutionController` made the picture sharper for as long as frames were on time, until the
  graphics chip could not keep up, and each step stopped the game for a moment. `pixels` is now the most it draws, not only where it starts.
  A few late frames after a door no longer cost sharpness, and a step up that does not last is tried again later and later.
  High quality in the four walkable-town samples draws up to twice the pixels.
  A device that had to come down also stays down when its window grows and shrinks again.
- Dry Creek: a body beside the barkeep could not be searched, because the button only offered the shop.
- The first time somebody of each skin was tinted, by a street light or a blow, the game stopped for about 0.1 seconds while a shader was built.
  Everybody shares one now.

## 2.0.0-alpha.27

New:

- `places` builds seeded towns in sixteen eras, seven of them drawn like a comic or a cartoon, with a real inside behind each door, and ways down to dungeons, caves and sewers.
  It covers going in and out, things with ids for a save, and maps for the shooter and turn-based rules. See `docs/places.md`.
  `withPlace` adds a dungeon of the day, and `makeRound` gives people somewhere to go.
- `places-view` draws those towns and rooms with three.js, on phones too.
- Low, medium and high quality, which a settings menu can change while the game runs.
- Harbors, factory districts, army camps and bases, on woodland, desert or jungle ground, with a command room, a supply room, a hospital and
  a missile silo inside. Large modern towns have sports courts.
- `street` and `alley` towns are long narrow maps for two teams, and `playerStarts` finds fair starts for up to 16 players on any map.
- `makeJobs` makes a board of contracts that each build a level of their own, from a cave to one long street with the gang at the far end, `nextStep` points the way to a goal, and `shopRounds` and
  `streetRounds` give shops customers and streets people.
- A style changes how all of it looks, as plain data: sky, haze, light, any surface, lamps, rooms by kind and your own models. Eight are
  ready to use: comic, cel, toon, snow, dust, ashes, toxic and candy. `exaggerate` makes the houses crooked.
- `xcartridge maps` makes a page to look at towns, walk in them, tune the style and copy the code. `xcartridge art` copies one era's art into a game.
- `beltOf`, `clear`, `open` and `view.setLight` make an alley ready for a game seen from the side.
- `people` fills a street with animated people from an era, a role and a seed: 154 outfits, 68 ready-made characters with zombies, skeletons and demons,
  and three drawing styles. A crowd reuses outfits in other colours, and a person saves as plain data. `xcartridge people-art` copies one era. See `docs/people.md`.
- `people-mainstreet` adds the 36 cartoon townsfolk and 24 monsters of the `mainstreet` era, drawn in code.
- **Sprite sheets for 2D games.** `xcartridge people` makes a page to look at everybody and save them as sprites with any moves, from up to
  8 sides. The small `sprites` module plays them on a canvas or stands them in a 3D scene, and the zip has lists for Phaser and PixiJS.
- Four full samples: `city-fps` (Dry Creek), `city-tps` (Sublevel) and `city-tactics` (Lantern Company) in walkable towns, and
  `city-brawler` (Alley Kings), a fight through back alleys. Each has a drawn look of its own, and a setting that changes the art style
  and the quality in the middle of a game.
- `input.onPress` runs a button while another finger holds a stick. Browsers send no click for a second finger.
- **The same buttons in every game.** `input.createBindings` gives a game its keys, mouse buttons and gamepad buttons from one list of
  standard actions: E or Enter opens, talks and picks up, B or I is the bag, Escape or P pauses. `openControls` is a ready screen where a player
  changes any of them, and how looking and touch buttons feel. `listen` makes menu, card and map games playable on a gamepad, and
  hints name the button the player really has. All samples use it.
- **Pack, storage, shop and crafting screens.** `rpg-ui.itemScreen` draws them from plain data: your character with what they wear, bags, chests,
  shops as a counter, a catalog or a rack, recipes, and a bench to try things on. Drag with a mouse or a finger, or use keys or a gamepad. It compares a thing with
  the worn one and says why something does not work. The rules stay yours, or come from the `inventory` module.
- `fps.mapMoved` tells a shooter that an update changed the map under a save, so the player starts at the way in and keeps everything.
- 96 painted item icons, and `xcartridge item-art` to copy the ones a game needs.
- The commands that copy art never replace a file you made yourself, and running `people-art` again adds to what the folder has.
- `people.portrait` shows a live person on such a screen, and `createEffects` in `places-view` draws shots, blows, sparks and dust.
- `input.shooterControls` gives a first or third-person game its mouse, keys, touch sticks and gamepad in one call. The four shooter
  samples use it, so their `controls.js` is gone.
- **Run, duck, dodge and kick** are part of the `fps` rules, and all four shooter samples have them on the same buttons: Shift, C, Space and X.
  In Dry Creek and Sublevel you search the fallen for what they had.
- **People sit on their chairs.** `thingsIn` says who sits, how high and which way, and `person.move({ sit })` and `({ kneel })` bend the legs to fit.
  Nobody is placed inside a stove or a wardrobe any more.
- `view.prepare()` gets the graphics chip ready behind the curtain, so entering a building does not stop the game.
- In Alley Kings a tag shows what a button would do with the thing on the ground, food stays until somebody needs it, and a hurt player finds some after a fight.
- **Lantern Company has levels.** A won fight gives everybody XP, each level brings a point, and every class has eight talents, one of them a new
  skill. The talents open by themselves after the fight. They are a plain `catalog` on the item screen, kept by `skillTree`.
- Item screens give a list more room on a phone, and start at the top when you go to another person.
- A follow camera right behind a door you just came through looks past that door.
- `mapPointer` no longer reports that the mouse has left when a finger lifts, which undid what the finger had just tapped.
- `input.noFling` is for areas a finger drags across, such as a look area. `mapPointer` includes it.
- `view.follow` is a whole third-person camera: over the shoulder, closer in tight rooms, and nothing between it and the player.

Changed:

- A few keys of the samples moved to the standard ones. In Storm Deck the turn ends with T and the draw pile is G. In Reed Watch
  Backspace or G sells. The looking speed of Signal Station and Clockwork Cellar goes back to normal once.
- `fps` foes can take turns to attack (`turns` in the world) and vary their pauses (`spread`), so a group no longer fires as one.

Fixed:

- When another tab took over the save while a shop was open or a place was loading, the walkable-town samples went on without saving. They stop now.
- In `fps`, Reload did nothing when it was pressed right after a shot. Now it always starts.
- On phones, Signal Station and Clockwork Cellar could not change guns, open the map or pause while walking, and two thumbs on
  two buttons zoomed the page. Sky Post could not pause while running.
- In Chromium, a button tapped right after a quick drag did nothing. This affected both shooters, Storm Deck and every map that uses
  `mapPointer`. A touch on a `mapPointer` area no longer makes a click or mouse events there, so read pointer events.

## 2.0.0-alpha.26

Fixed:

- The packed `@xcartridge/progression` module left out its pacing code and could not be imported. `npm run build`
  failed in alpha.24 and alpha.25.
- Reed Watch, Storm Deck and Cobble Row cut off a few button labels on devices with a wide default font.

Also: the README says how the sample art was made.

## 2.0.0-alpha.25

- `xcartridge pacing` prints a short report that starts with a count for each finding. `--json` gives every number.
- A moment can carry a `note`. Each finding now names its first and last moment and repeats their notes.
- The pacing guide lists every limit, and says when a reward counts as a gain.
- `--help` works after any command.

## 2.0.0-alpha.24

New:

- `auditPacing` in `progression` reads a playthrough moment by moment and names the stretches that drag, crowd or
  lose the player. `pacingChart` prints it. `xcartridge pacing moments.json` runs both.
- `xcartridge guide pacing` is the method: which routes to play, how to guess seconds, what to do about a finding.

Fixed:

- Ember Road: a player who never crafted lost to the last boss four or five times in a row. It now starts
  each new try with 30 percent less health instead of 20. Other foes are unchanged.

## 2.0.0-alpha.23

New:

- `quests` runs story quests as step graphs: lines, branches, leads in any order, several ways to finish a
  step, deadlines and quest items. A save holds only the path taken, so added steps reach old saves.
  `checkQuests` walks every route and names the shortest way into a trap. `journal` and `finish` are unchanged.
- `storyMap` in `world` holds tile maps whose people, doors and floor follow the story. `checkPlaces` finds
  a step whose place is missing, not there yet or walled off.
- `party` in `combat` runs turn-based party fights: foes show their plans, and a preview is always the real number.
- `xcartridge guide quests` helps a coding agent design and build missions.
- Ember Road, the `rpg` sample, is a full game now. Its old saves held a small demo, so it starts fresh.
- Rules can say `not`.

## 2.0.0-alpha.22

New:

- `xcartridge guide story` prints a dialogue and story coach for a coding agent. It writes scenes,
  finds plot holes by reading in play order, and fixes lines that anyone could say. Its notes live
  in `STORY.md`, which `new` now leaves alone.
- `fps` holds the rules of a first-person shooter: text maps with floor heights, doors and
  keys, guns, aim help, four foe roles with a visible wind-up, bosses, pickups and an
  automap. It draws nothing, so a flat and a 3D view can share it.
- Clockwork Cellar, the `retro-fps` sample, is a full game: four floors, three tools, four
  machines and a boss, drawn by a raycaster on a 2D canvas. Mouse, keys, touch and gamepad.
- Signal Station, the `fps` sample, is the same kind of game in 3D: three levels with ledges and
  drops, three tools, four drones and a boss with three plates. It brings its own small copy of
  three.js (MIT, license included), so it still needs no build step.
- `audioBus().stream` puts an `<audio>` track on a bus. iPhones ignore `element.volume`, so a
  music slider did nothing there.
- `frame(now, beforeTick, speed)` fast-forwards, and stops between two ticks when you pause.
- `shuffle(rng, list)` is exported from `runtime`.

Fixed:

- A slow sound device, such as Bluetooth or HDMI, froze the whole page on the first tap for as
  long as it took to wake. `unlock()` now opens the sound in the background, where
  the browser allows it.
- `sw.js` answers requests for part of a file, which Safari sends for sound and video.

## 2.0.0-alpha.21

Fixed:

- Four samples stopped at a blank page when a save no longer fit their rules, for example
  after you changed what a game keeps. They now ask, start again and keep the old save.
- Copy in the play log works on pages opened over plain http.
- `xcartridge new` no longer refuses a sample for its total size.
- Four samples had no sound on phones. They started it on `pointerdown`, which touch does
  not allow. Use `pointerup`, `click` or `keydown`.
- An update could never be applied while the game was open. Copy the new `sw.js` and use
  `watchUpdates`.
- `resolutionController` left games blurred for good on 30 and 50 Hz screens, such as a
  phone saving power.
- Tidepool stopped where a page may not use gamepads, and saw only the first slot.
- A pause could not be ended with a gamepad. `mountScene` now resumes on Start.
- `xcartridge audit` finds a page in `ui/` as well as in the main folder.
- `patch` closed a `<details>` fold the player had opened.
- `streamRng` throws on a missing label. Before, every missing label gave the same stream.
- A double click on Retreat, Restart or Erase in a sample answered its own question.

New:

- `watchUpdates` offers a waiting build to the player and switches to it.
- `connectedPad` finds the gamepad in use, or null.
- `audioBus().load` plays sound files, with a fallback format and a retry after a failure.
- The play log counts frames over 50 ms by scene, for short stutters.
- `askFirst` for buttons that ask before they act.
- `flush()` also returns `pressed`: each action once per press, for menus and turns.
- `startOver` puts a fresh game over a save your rules refuse. It throws if another tab has
  saved since the page loaded.
- Six samples are full games now, with art and sound: Sky Post, Harbor League, Stone Pass,
  Reed Watch, Storm Deck and Cobble Row. A save from the old demos starts fresh.

## 2.0.0-alpha.20

Fixed:

- During a deploy, `sw.js` could save old and new files together and keep them until the
  next release. Copy the new `sw.js`, set its cache name and files, and run
  `xcartridge stamp <game>` before each deploy.

New:

- A game guide for coding agents: from an idea to a plan, a playable game and a live
  address. Run `xcartridge guide`. `xcartridge plan <id>` starts a plan you can stop and resume.
- Log and debug modes. Open a game with `?log` for a readable play log, or `?debug` for a
  file that replays the session with `replayReport`. The player copies or exports it.
  Nothing is sent. All samples have it. See the testing guide.
- `runtime.watch` calls you just before each tick with the commands it applies.
- `xcartridge stamp` sets the build ID, so nobody has to edit the cache name by hand.
- Cobble Row, the `management` sample, asks more of you. Each gate now brings its own crowd
  and the goal is 1500 coins. Before, three stalls and waiting won 98 markets in 100.
- `mapPointer` handles tap, drag, pinch and wheel on a map or board.
- `exportSave` and `importSave` for a save file the player keeps.
- `stackLabel` keeps names and damage numbers from covering each other.

## 2.0.0-alpha.19

Fixes found in finished games.

Fixed:

- `sw.js` stores plain copies of redirected pages. On hosts that redirect
  `/index.html` to `/`, opening that address failed on the second visit. Copy the new
  `sw.js` into an existing game and change its cache name.
- Space and Enter act in the game after a mouse click on a button.
- Crafting no longer uses up an upgraded item.
- A damaged save no longer stops every later save. The starters and samples now load
  with `loadOrRepair`. Before, they played on without saving, on every visit.
- One long stall no longer lowers the canvas resolution.
- The sound guide unlocked audio once. It now does so on every tap.

Added:

- `patch` refreshes a panel without losing taps, focus or typed text.
- `snapshot()` throws when the game's own `decode` refuses the state. A game with a
  strict `decode` may now report a save it could never have loaded. Catch errors around
  every `snapshot()` call and show "Could not save".
- `mountScene` keeps drawing after one frame throws.
- `loadOrRepair` restores the newest good checkpoint or backup, or clears the slot.
  `recover` accepts null to clear it, and `older()` lists what it can go back to.
- `playback` stops loading, resizing or leaving a scene from freezing its animations.
- `streamRng` gives each purpose its own random numbers.
- `sightClear` for sight and shots on a tile grid.
- Item `lock` and `unlock`, and `eligible` on awards.
- `conceal` keeps secrets out of a forecast.
- Sound levels and `fade`.
- `autoResume` can be a function, and `select` can check which choice was on screen.
- `audit` reports `${...}` left in plain quotes.

## 2.0.0-alpha.18

Added:

- Match-3 board shapes, crates, cargo, seek tiles and special combos. All are
  off unless you ask.
- `findRoute`, `routeWins` and `tuneDifficulty` to prove and tune seeded puzzles.
- `autoResume` and `dirty` options for `mountScene`.
- The `xcartridge` command, an API reference and tests that run the guide
  examples.
- `management` and `puzzle-levels` sample games.

Changed:

- Packages are now `@xcartridge/*`. Imports from the older package names must change.
- Saves now default to a database named `xcartridge/<game id>`. A released game
  must pass its old name to `openSlot` as `{ database }`, or players start over.
- Match credits count removed tiles, tiles turned into specials and board
  obstacles separately.
- Escape closes an open dialog before it pauses the game.

## 2.0.0-alpha.16

Added:

- Calendar `decide` and `forecast`, and a time budget for `drain`.
- Rolling save checkpoints.
- `accrue` for exact daily shares.
- Walking distance, drag construction and undo in `city`.
- Prepared audio clips, idle frame skipping and tap to paint timing.

All are opt in. The save format is unchanged.

Changed:

- There is no total size limit. `firstPlayableKB` is optional.

## 2.0.0-alpha.15

Added:

- `sessionPulse`: one summary row per play session, collected in memory. Your
  game decides whether to send it.
