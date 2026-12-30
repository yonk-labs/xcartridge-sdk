# Plan

Ten phases. Each has a goal, questions to draw on, and a finish line. The questions are
examples. Ask the ones that matter for this game. Write the answers under the heading with
the same name in `SPEC.md`.

## idea

**Goal:** one sentence that says what the player does and why it matters.

- What is the game about? What made you think of it?
- If someone watched over your shoulder for ten seconds, what would they see?

For a game that exists: what works, what hurts, and what should be different after this?

**Finish line:** one sentence the person agrees with. "A puzzle game" is not enough. "You
arrange lanterns to guide lost boats home" is.

## fun

**Goal:** the reason to play it again. This is the phase that decides the rest.

- What does the player do, over and over?
- What are they choosing between? What do they give up?
- What should they feel: clever, tense, proud, calm, greedy?
- Why is the 50th time still fun? What is different from the 5th?

Keep asking why until the answer is a feeling or a real choice, not a feature. If one
choice is always best, there is no choice yet.

**Finish line:** the loop in three to five steps, the feeling, and what keeps changing.

## player

**Goal:** who plays, on what, and for how long.

- Who is it for? Name one real person if you can.
- Phone, computer or both? With one hand, on a bus, on a sofa?
- How long is one sitting? Can they stop in the middle?

**Finish line:** one person, one main device, one session length. If it is for phones,
write "upright phone first" here. It changes every screen.

## done

**Goal:** 3 to 6 checks that someone else could watch and answer yes or no.

- How would we know the first version works?
- What must a new player manage without help?

"It is fun" is not a check. "A new player finishes night 1 without asking anything" is.
So is "three testers start a second game on their own".

**Finish line:** each check names who does what, and what counts as a pass.

## similar

**Goal:** know what players will expect, and what this game does differently.

- Which games is it close to? What do you love or hate in them?

Look them up if you can. Find two or three. For each: what players take for granted, one
thing they complain about, and where you read it.

**Finish line:** a short list of things players will expect, each marked yes, later or no,
and one sentence on what is different here. "Better" is not a difference.

## rules

**Goal:** rules clear enough to play on paper.

- How do you win? How do you lose? Can you see it coming?
- What is scarce? What stops the player from doing everything?
- What gets harder, and what does the player get to meet it?
- How often should a new player win?

Then ask what this kind of game needs:

| Kind | Settle first |
|---|---|
| Management | What one turn or day is, what runs short, what moves without the player |
| Puzzle | What makes a level hard, whether every level can be solved, hints and undo |
| Cards | What a run is, the energy rule, where variety comes from |
| Strategy | How you win, how long a game is, what the rivals want |
| Tactics | Map size, squad size, whether the result of an attack shows before you commit |
| Action | What hurts you, how you see it coming, what a hit feels like |
| Role playing | What grows, what carries over after a loss, where gear comes from |
| Sports | What a season is, what ends a career, what you decide during a match |

Play three turns with the person in text, with real numbers. It finds holes faster than
questions do.

**Finish line:** start, turn, win, loss, what is scarce and what grows, with first numbers
and target win rates for a new and a practiced player.

## scope

**Goal:** the smallest version that is a real game, and the order to build it in.

List every feature so far. Mark each one:

- **first**: a check in `done` fails without it
- **later**: good, but the first version works without it
- **no**: and why, so nobody adds it again

Then write the build steps. Each step ends with something the person can play. Step 1 is
the loop from `fun`, start to win or loss, with simple shapes.

Cut features to make the first version small. Do not cut the quality or the amount of
content that a check needs, and do not set a limit on the size of the game.

**Finish line:** the three lists, and 3 to 8 build steps. Each says what the person can do
when it is finished.

## feel

**Goal:** what it looks, sounds and handles like.

- What does it look like? Name a picture, a film or a place.
- What does the player hear?
- What do they press or tap? Is every control big enough for a thumb?
- Which screens are there? What is always visible?
- What happens in the first minute? How does the player learn without reading?

Find out what can make art here: existing files, the tools you have, or drawing with code.
Pick one style and keep it. Simple shapes in one style beat mixed art.

Does anyone speak, or is there a story? Then settle the first two parts of
`{{sdk}} guide story` now: whose story it is, and the notes in `STORY.md`. Missions or quests? Agree on
their shape with the first two parts of `{{sdk}} guide quests`.

**Finish line:** a few lines each on look, sound, controls and screens, and the first
minute written as steps.

## parts

**Goal:** what to reuse and what to write.

- `{{sdk}} starters` lists the samples. Pick the closest by what the player does,
  not by theme.
- `{{sdk}} components` lists the ready-made parts.
- For a walkable town, houses to enter, a dungeon or a cave: `{{sdk}} maps <folder>` makes a page to pick one with
  the person. It hands out the code.
- For a game drawn with Phaser, three.js or another engine: the SDK never draws, so they fit together. `sdk/docs/engines.md` has
  the few lines that connect them, and `{{sdk}} new <folder> --starter engines` a sample with both. For things that fall, stack and break, start from `--starter physics`.
- For a game that is not on this SDK: keep its engine. List only the parts that would
  replace something weak, one at a time, and let the person choose.

Decide what a save holds: what must still be there after the player closes the tab.

**Finish line:** the sample (or "stays as it is"), the parts to use and for what, what the
game writes itself, and what a save holds.

## reactions

**Goal:** hear the objections before you build.

Read `SPEC.md` as three people. Let each one say what would make them stop playing:

1. **A newcomer** who does not know this kind of game.
2. **A fan** of the games in `similar`.
3. **A phone player** with one hand free and two minutes. If the game is only for
   computers, use someone on a small laptop with no mouse.

Be specific: which minute, which screen. Do not be polite.

**Finish line:** each objection is fixed in the plan, or put off with a reason. Then show the
person the first version in a few lines and ask whether to build it.
