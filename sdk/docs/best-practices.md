# Best practices for each kind of game

Here are the ones that cost us the most. They are a selection from more than 200 notes we took while building real games, and the numbers are from
those games. Many more are built into the kit itself: its rules, its checks, its samples and [the guide for coding agents](../guide/GUIDE.md).

Each part says what players expect, some of what we learned, what to check, and which sample to start from.

- [Every game](#every-game)
- [Phones](#phones)
- [Match-3 and puzzles](#match-3-and-puzzles)
- [Platformers](#platformers)
- [Shooters](#shooters)
- [Brawlers and fighting games](#brawlers-and-fighting-games)
- [Tower defense and survival](#tower-defense-and-survival)
- [Real-time strategy](#real-time-strategy)
- [Tactics](#tactics)
- [Management and tycoon](#management-and-tycoon)
- [City builders](#city-builders)
- [Strategy](#strategy)
- [RPGs, quests and stories](#rpgs-quests-and-stories)
- [Card games and runs](#card-games-and-runs)
- [Sports](#sports)
- [Physics](#physics)
- [Made-up places and 3D](#made-up-places-and-3d)

## Every game

**Does it work?**

- **Green tests are not a good game.** After 64 clean simulated games, one look at the screen found a crash with four foes and the word
  "undefined" in a list. Open every kind of screen once, and look.
- **Test with a player who has human hands.** Our scripted match-3 player moved every 2.5 seconds. A person moved every 4.9. Every difficulty
  number was wrong.
- **Test the player who only follows the arrow.** They never rest, craft or shop. In one RPG they lost 11 to 26 fights a game and often
  never finished.
- **Test the player who skips your best idea.** If they win, the idea is decoration.

**Is it fair and alive?**

- **Look at each stage, not at the whole campaign.** A healthy total can hide a stage nobody can lose.
- **A level-up must change a number in the fight.** In one game 14 of 19 levels changed nothing that players could notice.
- **Look for the longest stretch with nothing new.** Averages hide it.
- **Look at what the losers had left.** If they could have paid for the fix, make it easier to find. The numbers may be fine.
- **Show what a choice does before it is made, with the same code that will do it.** A second formula for the preview always drifts away.
- **Say why not.** A button that does nothing looks broken. "Too far" or "Not enough coins" does not.

**Will players keep their progress?**

- **Never wipe a save you cannot read.** Keep it, say so, and let the player decide.
- **Save what the player did, not what it gave them.** Then a new reward or a new quest does not break old saves.
- **Try old saves in every place, not on the first street.** One of our updates refused 1 save in 12, all of them inside a dungeon with new walls.
- **Refer to things by an id, never by their title.** Otherwise fixing a typo breaks saves.
- **Autosave by the time since the last save,** not whenever a counter divides evenly. At four times the speed one game jumped over that moment for ever.
- **A screen that works on a copy** hides it from every limit. One game allowed two convoys and sent three. Count the copy too.

**Is a press what the player meant?**

- **One press does one thing.** The key that opened a screen also closed it. The second half of a double click confirmed a question the player
  had not read. Ignore a confirm for half a second.
- **Keep a press that came a moment too early.** A jump, a reload or a dodge should start as soon as it can.
- **Use the same buttons in all your games.** Two of ours opened a door with different keys, and players noticed at once.

## Phones

- **A second finger sends no click.** Weapon and pause buttons did nothing while players walked. `onPress` listens for both.
- **Two thumbs on two buttons zoom the page.** `touchStyle` stops that for the whole play screen.
- **`vh` counts the space behind Safari's toolbars.** Size with `dvh`, or the button at the bottom is gone.
- **Sound starts when a finger lifts, not when it lands.** And older iPhones cannot play Ogg files, so ship an MP3 too.
- **Do not let a new button appear under a resting thumb.** It takes the touch that was meant for the stick.
- **One row that scrolls can make the whole page wider.** Write the column as `minmax(0, 1fr)`, and test with a full list.

## Match-3 and puzzles

**Players expect** a board that always has a move, a clear goal, undo or a retry that costs nothing, and hints when they are stuck.

**Some of what we learned**

- **Pay for the match the player chose, not for luck.** Random swaps cleared nine or more tiles 27% of the time through falling tiles, and 4%
  through the match itself. Big rewards for a big number reward doing anything fast.
- **"No answer found" is not "no answer".** When a search gives up, raise its limit or simplify the level. Ship only levels that were solved.
- **Look for a cheaper way to win, too.** The solution you designed is not always the shortest.
- **Measure before you set a limit.** A jackpot we guessed fired 160 times a run. Log what happens first, then pick the number.
- **Draw the falling tiles the rules give you.** A screen that works them out again shows a different game.
- **Say if a curse is on the tile or on the square.** It decides what a swap does.

**Check** that every level has a stored winning route, and that the tests still win with it.

**Start from** `puzzle-levels`, `match3-combat`, `puzzle` or `routing-puzzle`. **Read** [Puzzle games](puzzle-games.md).

## Platformers

**Players expect** the same jump every time, a moment of grace after the edge, a checkpoint before the hard part, and a quick retry.

**Some of what we learned**

- **Move in fixed steps.** Otherwise a fast phone jumps higher than a slow one.
- **Let a solver finish every level.** It finds the gap that is one pixel too wide before a player does.
- **Let go of every button when the window loses focus.** Otherwise the hero runs off a cliff after a notification.
- **Watching a replay must not give a medal or replace a save.** Both happened.

**Check** a level with a recorded run, so a change to the jump that breaks it shows up at once.

**Start from** `platformer`. **Read** [Platformer](action-and-strategy.md#platformer).

## Shooters

**Players expect** foes that warn before they hit, a way to see where a shot came from, aim help on touch and gamepad, and to run, duck, dodge
and reload with the usual keys. Where there are crates, they expect foes to use them too.

**Some of what we learned**

- **A group that wakes together fires together.** Every bandit in our saloon shot at the same moment. Give each a pause of its own.
- **Give every blow a warning.** A hit that nobody could see coming is not hard, only unfair.
- **A foe that needs a clear line can stand still forever** behind a table. Give it a clock, and let it move when time is up.
- **Clear the air at a checkpoint.** A save in the middle of a shot can kill the player again at once.
- **Lock the last foe out of corners nobody can reach.** One town in twenty had a gunman asleep in one.
- **Cover that works in one direction is a hole in the rules.** A kneeling player could fire over a crate and nobody could hit back. Now firing shows the head.
- **Say who is covered.** A shield on the player's sign and over a foe behind a crate. Without them, a shot that hits the crate looks like a bug.
- **Prepare the graphics before the fight.** A new monster's first appearance stopped the picture for a moment. So did the first use of the signs on top.
- **A target you can hit from the start is not a mission.** Look for a clear line from the first steps to every target. Somebody who never moves has to lose.
- **Show whether an order works.** Firing, blocked, reloading or pinned, beside each member of the squad.
- **Leave time to shoot back.** Fire that pins somebody needs a break after it, or one gun wins every fight.
- **In a big battle, a few fight and many look like it.** See [An army](people.md#an-army).

**Check** with a player that needs a moment to react, misses a little, and never uses the dodge. And with one who kneels or lies all the time: that must
lose to playing well.

**Start from** `retro-fps`, `fps`, `city-fps` or `city-tps`. **Read** [First-person shooter](action-and-strategy.md#first-person-shooter).

## Brawlers and fighting games

**Players expect** hits they can feel, combos that are easy to start, a crowd that does not all attack at once, and a rival who can be read.

**Some of what we learned**

- **Nobody may end up out of reach in a locked fight.** One alley in ten had a thug behind a bin, and the fight could not end.
- **A stun needs a break after it.** Without one, the first hit wins the fight.
- **No fighter may beat all the others.** Let them all fight each other many times, and look at the worst row.
- **Use recorded moves.** Poses made in code look stiff however long you tune them.
- **Judge a timed press when the finger goes down.** A click arrives about 90 milliseconds later.

**Check** the length of each fight. One very long fight is often two fighters who cannot reach each other.

**Start from** `city-brawler` or `fighter`. **Read** [Combat](action-and-strategy.md#combat).

## Tower defense and survival

**Players expect** to see where the next wave comes from and what it is, a pause, the range of each tower before they buy it, and a final wave
that feels like one.

**Some of what we learned**

- **Pick a target the tower can hit.** Our nearest guard aimed at a flyer it could not reach, and stood idle while the wave walked past.
- **Pressure must be where the player is fighting.** A battle can be won with half of it spent waiting.
- **New enemies replace others, they do not join them.** Otherwise every new idea also makes the wave larger.
- **A kind first wave can hide an important button.** Tell the player before the first loss, not after it.
- **Teach at reading speed.** A lesson tuned on a quick test player was won 11 times in 40 by a slow reader.
- **Winning seven maps one by one is not a campaign.** Played in order, with what was left over, the same player got through five.

**Check** the same waves with towers that never upgrade, and with a player who builds one kind only.

**Start from** `tower-defense`, `survivor` or `rts-survival`. **Read** [Tower defense and waves](action-and-strategy.md#tower-defense-and-waves).

## Real-time strategy

**Players expect** to select with a tap or a box, orders that are followed at once, a map with fog, an enemy who builds a base of their own, and to know why
a button is grey.

**Some of what we learned**

- **Tap squads, not soldiers.** Twenty squads work with a finger. A hundred soldiers do not.
- **Orders while time stands still** make the game playable on a phone, and for slower hands.
- **Look at each map by itself.** Our player won half of all battles on random lands, and none on one of the three maps we shipped.
- **Check that it is still a tree.** Our engineers went on chopping where a building now stood, and brought home nothing for the rest of the game.
- **The enemy pays the same prices and scouts too.** Change how well it thinks for each level, never what it gets for free.
- **Never clear trees by hand.** Whoever places a building on top of them wants them gone.
- **A panel must not change its size while somebody taps it.** The button moves away from under the finger.

**Check** that two commanders end every battle, with no squad stuck behind a wall.

**Start from** `rts` or `rts-2d`. **Read** [Real-time strategy](real-time-strategy.md).

## Tactics

**Players expect** the odds and the damage before they attack, the reach of every foe, an undo for a move, and losses that are their own fault.

**Some of what we learned**

- **Show what the whole turn costs, not only one attack.** Run the real rules on a copy, up to the foes' answer.
- **"What if they stood there?" moves the whole party.** A copy of one hero left a ghost on the old square, and the rules counted it as a friend.
- **Show cover before the move, and from whom.** A shield on each square that protects, half or full. "Cover 20%" alone did not say against which foe, and
  it was wrong for foes with blades.
- **Test each restriction by itself.** One dungeon was won 84% of the time with armor and guns, and 9% with blades only.
- **Let the squad grow after the very first fight.** A squad that wins and does not grow feels unfinished.
- **A tap must work on the picture, the name and the ring.** People tap what they see.

**Check** that the forecast and the result are the same, over many real fights.

**Start from** `tactics` or `city-tactics`. **Read** [Tactics on a grid](action-and-strategy.md#tactics-on-a-grid).

## Management and tycoon

**Players expect** to see why money came and went, time they can stop and speed up, a next step that is always worth saving for, and rivals
who play by the same rules.

**Some of what we learned**

- **Follow each good to somebody who buys it.** Research raised our supply while the customers stayed in the first era, so growth made nothing.
- **A contest for the richest rewards doing nothing.** Money put to work counts against you. Score what the player did.
- **A goal that ignores investments can be bought.** Run one player who only hoards and one who only invests, and see who wins.
- **Fast forward must stop before the last safe decision,** not after it.
- **Forecast with the rules that will settle the month.** Then the forecast is right by design.
- **Growth takes game time.** One player took 45 towns while the game was paused, and then nothing was scarce. See [orders that take time](management-games.md#orders-that-take-time).
- **Turn a route around and look at the price.** Ours cost more in one direction, and nobody could say why.

**Check** three simple players on the same luck: one who saves, one who spends, one who copies the hint.

**Start from** `management` or `transport-tycoon`. **Read** [Management games](management-games.md).

## City builders

**Players expect** a preview before they build, roads that matter, people who come and go for a reason, and colors on the map that show what is
missing. Without those colors the player is guessing.

**Some of what we learned**

- **People should decide to move in.** The player makes room and gives reasons. The city grows by itself.
- **Services need a reach and a limit.** A fire station that covers everything is only a price.
- **Give undo for a whole stroke,** not for one square at a time. And never let undo take back money that was earned in between.
- **Moving the map is the player's job.** Selecting, building and closing a panel never move the camera.

**Check** a town that grows for many years. Look for the year in which nothing changed any more.

**Start from** `city-builder`. **Read** [Building a town](management-games.md#building-a-town).

## Strategy

**Players expect** rivals who want something, a reason for each war and each peace, a clock they can stop, and warnings for what matters.

**Some of what we learned**

- **Count real changes, not activity.** One of our worlds was busy for 29 decades without moving a single border.
- **A rival who repeats the same defeat is not alive.** Remember what failed, wait, and try again only when something has changed.
- **Only show what the player could know.** A warning or a grayed-out button can give away a secret.
- **Play each rival against itself.** In one game the side that moved first won 75 to 95% of the time, so every level was easier than its label.
- **Leaving a fight costs as much as losing it.** In one siege, not showing up kept the wall at 200, and losing took it down to 36.

**Check** a game that runs without the player for a long time. Something should have happened in every period.

**Start from** `grand-strategy`. **Read** [Rival powers](management-games.md#rival-powers).

## RPGs, quests and stories

**Players expect** loot that makes them think, a journal that knows what is next, places that remember what they did, and skills they can feel.

**Some of what we learned**

- **Let a scripted player finish the story.** Random play never gets through a quest. Print the fights, the falls and the time for each floor.
- **Check one branch at a time.** Two answers that lead to the same step passed a check of everything at once, and locked every real player.
- **Only one function knows the next step.** The arrow, the journal and the map all ask it.
- **A full bag must not block a story reward.** Put it in storage, and say so.
- **A marker must point at the thing, at that moment.** A finished map proves nothing about the step that is open now.
- **Whatever beat the player stays hurt.** It frees somebody who is stuck, and a careful player never notices.
- **Take it apart and you get back what you put in.** And an offer you closed is the same offer when you come back.

**Check** every route with `checkQuests`, then a player who only follows the arrow.

**Start from** `rpg` or `city-tactics`. **Read** [Quests and story maps](quests.md), and [RPG and progression](rpg-and-progression.md).

## Card games and runs

**Players expect** to pick one of three, combinations they discover, risks with a price on them, and a run that ends fast enough to start again.

**Some of what we learned**

- **Test with the deck a player really holds.** Ours was tested with the starter deck, which nobody still has in the fourth mission.
- **A great-looking card can still be a bad buy.** Play the same runs with it, without it, and with something cheap instead.
- **Ban the core idea and the player must lose.** In one game a weak free hit let a player who never cast a spell win two runs in six.
- **Deal, do not roll.** Fair dice feel broken when somebody rolls again. A shuffled deck of results feels right.
- **An empty deck is a real choice.** Do not treat it as a missing one.
- **Keep the rules of a run that is going on.** After an update the same number can make a different map.

**Check** each choice by how often it is taken and how often it wins.

**Start from** `deck-builder`. **Read** [Card games](sports-and-cards.md#card-games).

## Sports

**Players expect** both halves: the match and the season. And clubs that draft, trade and grow old by the same rules as theirs.

**Some of what we learned**

- **Run sixty seasons, not one.** A small league ran out of players, slowly, and a one-season test could not see it.
- **Build each season new, and copy over what should stay.** Patching the old one gave saves that would not load.
- **A new level curve must not slow down old careers.** Move their counter to where their level now starts.
- **Offer three speeds:** play it, watch it, or only see the score. They must give the same kind of result.

**Check** the average strength and the size of the squads every ten years.

**Start from** `sports-sim`. **Read** [Sports and cards](sports-and-cards.md).

## Physics

**Players expect** that the same shot does the same thing, and that a level can be won without luck.

**Some of what we learned**

- **Browsers round some math differently.** The same crash ended differently in two of them, until we replaced those functions.
- **Save the shot, not the crash.** Loading fires it again.
- **An answer that needs an exact finger is not an answer.** Keep the one that still works when the aim is a little off.

**Check** that a shot that touches nothing moves nothing.

**Start from** `physics`. **Read** [With a physics library](engines.md#with-a-physics-library).

## Made-up places and 3D

- **Try 40 seeds, not three.** Three were lucky. On one street in four the two teams could see each other from the start.
- **Ask for five foes and count them.** A small room had space for three, and nobody noticed.
- **The first square can hold a car.** In 19 of 378 towns the player started inside one.
- **Test with a player who walks around things.** One who walks straight gets stuck behind a bin, and hides the real dead ends.
- **Measure at the window people really have.** A large window on a sharp screen has four times the pixels of your test.
- **A place for a person can be a seat.** Ask if they sit there, or they stand in the chair.

**Check** each seed you ship with `checkRegion`. **Read** [Cities and interiors](places.md) and [People](people.md).
