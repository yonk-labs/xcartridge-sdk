# Quest and mission builder

For a coding agent that adds missions, quests, cases, contracts or a campaign to a game. It covers
straight lines and branches. The words people say come from `{{sdk}} guide story`. The code is in
`{{docs}}quests.md`.

Three ideas decide everything here:

1. **A quest is data.** Steps and where they lead. No quest gets its own code.
2. **Save the path, not the result.** Which steps were done, and which answer was given. Open steps,
   flags, items and what stands on a map are worked out from it. Then a quest you add to next month
   also works in the save a player made today.
3. **One function says what is open.** The goal card, the journal, the marker and "walk there" all read
   `openSteps`. A second copy of that rule goes wrong the first time a quest branches.

| The person says | Do these parts |
|---|---|
| "Add missions", "I need quests" | `pick`, `shape`, `write`, `place`, `check`, `show` |
| "Make this quest branch" | `shape`, `write`, `check`, `change` |
| "Players get stuck", "nobody knows where to go" | `check`, `show` |
| "Add a chapter to a released game" | `shape`, `place`, `change`, `check` |

## pick

| The player should | Use | In |
|---|---|---|
| Reach a number: win 3 fights, own 5 shops | `journal`, `finish` | `quests` |
| Follow a story with steps and answers | `advanceQuests`, `finishStep` | `quests` |
| Meet a chance event with a follow-up | event chains | `events` |
| Choose the next battle on a map | `campaign` | `campaign` |

One game can use several. Do not write "win 3 fights" as three story steps.

## shape

Agree on the shape before any words. Write one line for each quest in the plan: what the player wants,
what is in the way, and **what is different in the world afterwards**. Nothing different? Cut it.

| Shape | Looks like | Good for |
|---|---|---|
| Line | a → b → c | The main story, teaching |
| Leads that join | a → (b, c, d in any order) → e | Investigations, "three seals" |
| Fork and join | a → b or c → d | A choice that changes how, not whether |
| Fork to an ending | a → b (ends) or c (ends) | Choices the game remembers |
| Two ways through | the step ends when the guard is beaten *or* asleep | Fighters and talkers in one quest |
| Clock | the step also ends, badly, after three nights | Pressure. Say the limit up front |

- **Start with a line.** Branch where the person can say what each side costs. A fork whose sides end the
  same way is a line with extra typing.
- **A branch must be heard later.** Set a flag, and name the place that reads it: a face, a price, a
  missing person, a line in the ending. No reader? Then it is not a branch.
- **The main story never waits for a side job**, and a choice never closes the main story.
- **Each line of story should open something**: a floor, a tool, a person. And it should add something new
  to two places the player already knows. That is cheaper than a new map and makes old ones worth a visit.
- Count the steps. 4 to 8 is a main quest, 2 to 5 a side job. More than 10 is two quests.

## write

Get the functions with `{{sdk}} bundle`, as `{{docs}}quests.md` says at the top. Rules are listed there too.

Use `chain([...])` for a line and `next` for the rest. For each step:

- **Title:** what to do, as the player would say it. "Ring the bell", not "Bell sequence complete".
- **Hint:** where, in words that work without a marker.
- **`at`:** the name of a thing on a map, never coordinates. Furniture moves; names do not.
- **`needs`** is what must be true to do it. **`when`** makes it finish by itself: a foe fell, a place was reached.
- Steps the player can do early must count when they did. `when` does that. An event listener does not.
- Two ways to clear one step: two choices with `when`, each with its own flag, so the game can say later which it was.
- A wrong answer is a `retry` choice with a reply that teaches. It costs nothing and changes nothing.
- Evidence and keys are quest items (`gives`, `takes`). They are not in the bag, so they cannot be sold,
  crafted away or refused by a full one.
- Say what a choice does before it is taken, if it does something the player can count.
- Ids are saved. Never rename one that shipped, and do not hide meaning in them, such as difficulty.

## place

Give a person, chest, door or patch of floor a `needs` rule on the map. Do not switch it on from quest
code. After every quest, read the map list and answer: what is new in an old place, and who mentions it?
Nobody mentions it? Players will not go back. Mark a new thing until it is visited.

Found and home are two facts. A rescued person is `found` in the cave, and `home` once the party has left it.

## check

Put this in the game's tests before you write the second quest:

1. `checkQuests(quests, { facts, places })` walks every route. It finds a route that cannot be finished, a
   step nothing leads to, and a flag that is misspelled. It prints the shortest way to the trap.
   List your game's own flags in `facts`, or it cannot tell a typing mistake from a fight.
2. `checkPlaces(world, quests, {}, { facts })` plays the story and looks at the maps: is the thing each step
   points to there, and can it be walked to, at that moment? It also names map rules nothing can make true.
3. A scripted player that finishes each main quest **through the same commands the buttons send**. A test that
   moves the hero and sets the flag proves the wiring, not the walk.
4. Save and load at every step of one full run, then compare.

Print `questChart(quest)` for the person. A picture of the fork settles arguments that text does not.

## show

- One goal card: quest, step, and what stands in the way. Tapping it does something.
- Several leads open? Show all of them. After a fork, offer the side the player did not take first.
- The journal shows steps done (`doneSteps`) and steps open (`openSteps`). Not "???" and not a count of steps to come.
- A closed quest stays readable, with the answer the player gave.
- For a riddle or an order to find, show the hint and no marker. A marker gives it away or points wrong.
  Say so when one part is right: "one of three".
- Say it out loud when a step closes, also when it was done early or out of order.
- After a story ends, name what changed and where.

## change

A quest that players already have:

- **Add** steps, items and rewards freely. The path in old saves stays true, and items appear for steps already done.
- **Never** rename or remove a step or an answer that shipped. Keep it, and lead past it.
- A quest that ended stays ended. New chapters are new quests that `need` the old one.
- The story makes a job pointless? Keep its id and change its words and reward. Do not delete it.
- Load the oldest save you have and call `stuckQuests`. It must be empty.

**Finish line:** both checks are clean, a scripted player finished every ending, someone read the journal
halfway through a branch, and each quest left something new in a place the player already knew.
