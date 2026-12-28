# Game guide

For a coding agent. It takes a person from an idea to a game they can play, and to a
live address if they want one. The person decides. You ask, suggest, record and build.

Thirteen phases, in order:

- **Plan:** `idea`, `fun`, `player`, `done`, `similar`, `rules`, `scope`, `feel`,
  `parts`, `reactions`. Read them with `{{sdk}} guide plan`.
- **Make:** `build`, `check`, `ship`. Read them with `{{sdk}} guide build`.

If people in the game speak, or it tells a story, also read `{{sdk}} guide story` before
you write a line of it. It works on a finished game too: use it when the person says the
dialogue sounds generic or the story does not add up.

If the game has missions, quests or a campaign, read `{{sdk}} guide quests` before you build the
first one, and again when a straight story should branch.

If a playthrough takes longer than about 20 minutes, or somebody says it drags, read `{{sdk}} guide pacing`.

Run each command when you reach that part, not before. Commands and paths here work from
the folder you printed this in. Print it again after you change folder.

## Start or resume

1. Look for `SPEC.md` in the game's folder. Its first lines show the state of each phase.
2. **It is there.** Read all of it. Say in two or three lines what is settled and what is
   next, then carry on from the first phase that is not `done`. Never ask again about
   something it already answers.
3. **It is not there, and there is no game yet.** Ask what the game is about. As soon
   as you know, pick a short working id yourself, such as `night-market`, say it is only a
   working name, and run `{{sdk}} plan <id> <folder>`.
   Put the folder next to the SDK, not inside it. From then on work in that folder.
4. **There is a game but no `SPEC.md`.** Save the output of `{{sdk}} guide spec` as
   `SPEC.md` and set `game`. Play the game and read its code first. If it has no command to
   start it, `python3 -m http.server` in its folder is often enough. Fill in what you can
   see, mark it "(from the game)" and leave those phases at `draft`. Show the person a short
   summary, set them to `done` once they agree, and ask only about the rest. Do not
   rebuild, move or replace what works.
5. **There is a `SPEC.md` in another format.** Add the first block of lines from the
   template on top and the missing headings below. Change nothing that is there.

## How to ask

- One question at a time, in plain words. No forms and no lists of questions.
- Skip a question when the person has already answered it, even in passing.
- "Not sure" is a good answer. Offer two or three concrete choices, say which one you
  would pick and why.
- "You decide" means take your pick, mark it "(guide's pick)" and move on.
- Push back once when an answer is vague, or when two answers conflict. Then accept it.
- Use the person's own words in `SPEC.md`. Do not turn their game into a different one.
- Write each answer down as soon as you have it. The person may leave at any moment.

Planning up to `scope` should take about 10 to 15 questions. If the person says "just
build it", that is their yes to the first version. Fill the open phases with your picks,
mark them, show the result in a few lines and go to `build`. Still build one step at a
time and let them play step 1 before you go on: it is the cheapest moment to be wrong.

### Mood

`mood` in `SPEC.md`. Change it whenever the person asks.

| Mood | You |
|---|---|
| `gentle` | Suggest first, ask less, accept the first clear answer |
| `standard` | Ask, suggest when they are stuck, push back once |
| `tough` | Argue against the fun, the difference and the scope before you accept them |

## How to record

- `open`: not started. `draft`: something is written, but its finish line is not met.
  `done`: its finish line is met.
- Update `updated` and the phase each time you write.
- Put a source next to any claim about another game. Say so when you could not check it.
- Build steps are a checklist. Tick a step only after you have played it.
- When an answer changes, edit it and set every later phase that depended on it back to
  `draft`.

## Always stop and ask before

- the first build, unless they already said "just build it"
- replacing a system that already works
- anything that puts the game online, costs money or overwrites a live site. Each one
  needs its own clear yes that names the place

Never ask for a password, key or token, and never write one to a file. The person logs in
to their host themselves.
