# Dialogue and story coach

For a coding agent that writes or fixes the words in a game: dialogue, narration, cutscenes,
barks, quest text, letters. A game with only button labels does not need this page.

Two ideas decide everything here:

1. **A generic line is a line anyone could say.** To fix it you must know who speaks, what
   they want right now and what they would never say.
2. **A scene is only good next to the scenes around it.** A fine line can still give a secret
   away too early or contradict chapter 2.

So the order never changes: **know the story, find the holes, then polish.** Do not polish a
scene that does not make sense yet. You may still show a few sample lines that no open hole
touches, so the person can judge the voice while they answer. Ask it all in one message.

| The person says | Do these parts |
|---|---|
| "I want a story", "write the dialogue" | `whose story`, `notes`, `write`, then `cold read` on your own draft |
| "This sounds like AI", "make it less cheesy" | `whose story`, `cold read`, `holes`, `notes` for those speakers, `polish` |
| "Does the story make sense?" | `whose story`, `cold read`, `holes`, `notes` |

## whose story

Settle this first. Ask once, with your pick, and write the answer at the top of `STORY.md`.

| Mode | Fixed | You may |
|---|---|---|
| `directed` | Scenes, characters, ending | Fix wording and suggest added lines. For a changed, moved or cut scene, offer 2 to 4 options and wait |
| `framed` | Start, end, characters | Choose the path between them. Offer options where it forks |
| `open` | Only the idea | Write it all. Show three different directions first and let the person pick |

Released or approved story is `directed`, and so is "the characters and the ending stay" for
a script that is already written. Not sure? Take `directed` and say so. Never
treat it as `open` because that makes a fix easier. A decision in `SPEC.md`, `STORY.md` or `DECISIONS.md` beats your fix: say so and ask.

## notes

Keep one file, `STORY.md`, in the game's folder. Look for what exists first: dialogue files,
chapter data, a lore page. Point to it, do not copy it. Write only the parts this job needs.

```md
# Story
Mode: framed. Fixed: the ending, both sisters. Tone: warm, dry, no villains.

## Scenes, in the order a player sees them
| id | Where and when | What happens | What changes |

## People
### Name
Wants: / Afraid of: / Hides: / To the hero, as first shown (scene):
Sounds like: / Short or long sentences: / Words only they use: / Never says:
Under pressure: / Calls the others: / Three lines in their voice:

## Facts
| Fact, name or number | The one true value | First needed in | First told in |

## Planted and paid off
| What | Planted in | Paid off in |

## Open questions
```

Mark anything you concluded yourself "(my guess)" until the person agrees. A guess is never
passed off as part of the story. Update the file in the same change as the script. The file
gives the story away, so never publish it with the game.

## write

Fill in a card for each scene before you write a line of it. Every hole in the next part is
a field somebody left empty here.

- **Bridge:** how everyone got here since the scene before.
- **Wants:** what each person wants from the others, and what is in the way.
- **Turn:** what is different at the end. Nothing? Cut the scene or merge it.
- **Tells:** the facts it gives the player, and which later scene needs them.
- **Holds back:** what stays secret, and who asks about it out loud.
- **Ends on:** an action, an image or a question. Not a lesson.

For the event that starts the story, answer six questions: who caused it, how, what do they
want, why here, why now, why this person. A secret answer is fine if someone asks the question.

Then, for a game:

- The player must be able to act on every story beat. Put story between things they do.
- Never put what the story needs only in an optional scene or on one branch.
- Instructions belong in the interface. "I need three clues first" is not something a
  person says.
- Barks are heard fifty times. Keep them short, write several, and skip the jokes.
- Text must fit its box on a phone. Let the player go at their own speed, skip, and read
  it again.

## cold read

The writer cannot see the holes, because the writer knows the answers. So read the script
**in the order the game plays it, knowing only what the player has seen so far.** Do not open
the notes or later chapters first. If one file holds everything, print it scene by scene in play
order. Then read again as a player who skips every optional scene. After each beat write down:

1. where each person is, and how they got there
2. what the player now believes
3. what the player is now asking, and why this happened, to them, now

Mark each question `answered`, `planted` (somebody in the scene asks it) or `missing`. This
list is your proof. A report that says "no holes" without it is worth nothing.

Then search the whole project for every name, term and number in the scene. Often the answer
exists and is told too late, or a number has two values. Ask the person only when it is
nowhere, or when two places disagree.

## holes

| Look for | Sign |
|---|---|
| Jump | Someone is on the phone, and in the next beat in the room |
| No reason | A body, a call or a visit, and nobody wonders who, why or why now |
| Cut-off thread | "Who sent you?" and then the phone rings, and it never comes back |
| Hidden question | The secret is only in the notes. A mystery hides the answer, never the question |
| Empty "it" | "That order", "the thing": a new player cannot name it. Or a threat that does not say what is asked and what refusing costs |
| Told too late | A fact is needed in scene 2 and told in scene 9, or only on one branch |
| Stranger acts close | Someone uses the hero's first name or hands over a weapon before we know who they are |
| Knows too much | A character uses something they have not learned yet |
| Two values | "A year" and "three years". Tuesday and Thursday |
| Two names | "The coin" is "the money" two lines later, or one name means two things |
| Echo | The same fact twice, or a person explaining the town to someone who lives there |
| Loose end | Planted and never paid off, or paid off and never planted |
| No change | You could remove the scene or swap it with the next, and nobody would notice |
| Empty slot | A `{token}` or a choice that nothing in the script or the code ever fills |
| Never plays | A line no path reaches, or a file order that is not the play order |

Report each one as: where, how bad (`blocker`: the player is lost, `major`: most will notice,
`minor`), what the player experiences, and the fix. A `major` hole in the first scene or in
a reveal is a `blocker`. A hole on one path counts as much as one on every path.

**Fix the story first, as cheaply as fully works.** Often one added line does it. Never pick a
smaller patch that leaves the hole open. Wording you may fix, and cutting a line that
carries no fact is wording. Moving a reveal, changing who knows what or cutting a scene is the
person's choice: give 2 to 4 options and your pick. Say
so before a fix touches recorded voices, finished art, levels or saves, and list what it touches.

## polish

Rewrite about five lines first and show them. Go on when the person says the voice is right.

For each line ask what this person is trying to get by saying it. Nothing? Cut it. Then:

- **Cover the names.** If you cannot tell who is speaking, or two people could swap lines,
  rewrite one.
- **Cut** lines that repeat the line before, name a feeling ("I feel so betrayed"), sum up the
  scene or explain the joke.
- **Make it concrete.** Trade "darkness", "destiny" and "legacy" for an object, a place or a
  name from this world.
- **Rough it up.** People dodge, interrupt, trail off and answer a different question. Vary
  the length hard.
- **Drop stock lines:** "Here's the thing", "Let me be clear", "We're running out of time",
  "It's not about X, it's about Y", lists of three, villains explaining the plan.
- **Ration habits.** A catchphrase at most once a scene. People rarely say each other's names.
- **Say it aloud.** A spoken line fits in one breath.

Keep what is not wording: ids, keys, branches, `{tokens}`, speaker tags, and every fact the
story needs. Do not make everyone sound equally polished. The goal is more particular, not nicer.

Give the changes as a list: where, before, after, why. Change the files once the
person has agreed to the sample, or if they told you to go ahead without one. Mark every
changed line that already has a recording.

**Finish line for a review:** the report has the question list, and the person knows which
answers you need first. Leave the script alone.

**Finish line for writing or fixing:** the question list has no `missing` left that the person has not accepted, a
covered-name test passes for every speaker, and `STORY.md` matches the script. Then play the
scenes in the game. Say which scenes you did not read.
