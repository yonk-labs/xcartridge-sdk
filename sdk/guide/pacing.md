# Pacing check

For a coding agent that finds where a game drags, crowds or loses the player. The function is
`auditPacing` in `{{docs}}testing-and-balance.md`. Quests that get stuck are for `{{sdk}} guide quests`,
win rates for `{{sdk}} difficulty`.

**Totals hide pacing.** A ten hour game can be fine on average and have twenty dead minutes in hour
three. So write down the playthrough in order, one moment after the other, and look for stretches.

| The person says | Do these parts |
|---|---|
| "Check the pacing", "is it boring?" | `routes`, `record`, `read`, `people` |
| "This part drags", "it feels like a grind" | `record`, `read`, `fix` |
| "How long is my game?" | `routes`, `record`, `people` |
| "I fixed it, is it better?" | `record`, `read` |

Asked only to check? Then change nothing in the game.

## routes

Use the scripted player the game's tests already have. No such player? Build one first. It may only do
what a person can do on the screen. Play at least two routes, because each hides what the other shows:

- **Straight:** only the main goal. Shows the shortest game, and walls where the player is too weak.
- **Everything:** every side job. Shows the longest game, and a level cap reached too early.

Two or three seeds for each. If the game has several ways to solve a problem, one route for each way.
On **everything**, take each side job when the game first offers it, as a keen player would. Then findings about its order
depend on your order, so trust only those that also show on other seeds.

A test player that skips powers, items or tricks is weaker than a person. Say which it skips: `tense` and `wall` are
then too high, and an easy game is even easier.

## record

After each command, add one moment:

| Field | Write |
|---|---|
| `kind` | `walk`, `wait`, `talk`, `menu`, `fight`, `puzzle`, or your own word |
| `seconds` | What it takes a **person**, never how long the script ran |
| `chapter` | The level, act or place it was played in. Read it **before** the command, or the last boss counts for the next chapter |
| `goal` | What the screen tells the player to do. `null` when it says nothing. Leave it out where the card is hidden, as in a fight |
| `gain` | `true` for something they can use: a level, gear, a recipe. Not for the tenth of the same thing. See below |
| `fresh` | The name of a foe, place, rule, tool or person. Only the first time counts |
| `tense` | For fights: the share of health lost at the worst point, 0 to 1 |
| `lost` | The name of the fight or puzzle, when it was lost |
| `note` | Your name for the spot, such as the room. Findings repeat it, so you can find the place again |

**A gain must change play.** Before you write `true`, compare what the next fight or room reads before and after the
reward. In one game 14 of 19 level-ups changed no number in the fights, though each got a banner. Such a reward is itself a finding.

One fight is one moment, not one for each turn. Is much of a turn-based fight walking? Then count moves against
hits, and record what is walked after the last foe fell as `walk`. Take `goal` from the function that draws the goal card.
Leave out what the game does not have: the report lists it under `unchecked`, so nothing passes by accident. A field you do record goes on every moment it applies to.

**Seconds.** Measure them, in this order: a person's `?log`, the game's own animation times, a guess.
Good first guesses: reading 0.3 a word and 1 for the tap, walking the real step time, 5 to 10 for each decision
in a turn-based fight, 2 for a menu tap. Write your guesses at the top of the report. Never use the
clock inside the game's world.

Save the list as `moments.json` and run `{{sdk}} pacing moments.json`. To set limits, save
`{ "moments": [...], "limits": { "gain": 900 } }`. All times are in seconds, and each
limit is the most that is still fine:

| Limit | Default | For |
|---|---|---|
| `start` | 90 | `slow-start` |
| `walk`, `talk`, `goal` | 60 | `long-walk`, `long-talk`, `no-goal` |
| `gain` | 600 | `no-gain` |
| `fresh` | 900 | `nothing-new` |
| `same` | 480 | `same-thing` |
| `strain` | 300 | `no-rest` |
| `chapter` | 2 times the median | `long-chapter`, `short-chapter` |
| `losses` | 3 | `wall` |

The report starts with a count for each finding. Add `--json` for every number.

## read

**First check the test player.** Sort the fights by length and look at the longest. A fight ten times the
usual length is nearly always a script that walks in circles. Fix it, or the report is about the script.

Then go to each finding in the running game and look: save the scripted player's state just before it, load that save in a browser and play the stretch. A finding is a place to look, not a verdict.

| Finding | Means | It is fine when |
|---|---|---|
| `slow-start` | Too long before the player first does something | |
| `long-walk`, `long-talk` | Nothing to decide for too long | It is the ending |
| `no-goal` | The screen names nothing to do. Look after the last quest too | The game is about exploring |
| `no-gain` | Too long without anything to use | |
| `nothing-new` | Too long since a new foe, place or rule | The player is mastering something hard |
| `same-thing` | One kind of play, over and over | It is the point of the game, and people agree |
| `no-rest` | Close fights without a break | It is the finale |
| `wall` | Many losses in a row at one place | |
| `early-peak` | The closest fight comes early, and none in the last quarter is nearly as close | A later one is hard in another way |
| `long-chapter`, `short-chapter` | Twice or half the usual length. The first and last may be short | It was planned |

Change a limit only for the whole game and write down why. Never raise it to make one finding go away.
Findings on both routes come first.

## fix

Cheapest first. Do one, record again, and compare the same seconds.

1. **Move** what is there: a reward, a new foe or a scene from a crowded stretch into the empty one.
2. **Cut** a repeated fight, a second trip through the same rooms, a text nobody needs yet.
3. **Shorten:** a way back that opens, "walk there", a waypoint, faster walking where it is safe.
4. **Say** what to do next, also after the last goal.
5. **Add** something new. Last, because it makes the game longer.

A number changed to fix pacing changes the balance too. Run the balance tests again.

## people

A script never reads slowly, gets lost or gets bored. It cannot tell you that the game is fun, or how
long it is. Say "about 3 hours, from a script" and not "3 hours".

Ask three people who have not seen the game to play with `?log` on the address. Do not help. Compare the
time in each scene and every wait of 15 seconds or more with your moments, and put their numbers in your seconds.

**Report:** the routes and seeds, your guesses for seconds, the findings with place and time, what you saw
there, what was not recorded, and what only a person can answer.
