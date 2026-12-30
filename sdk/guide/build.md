# Build, check and ship

These three phases use the Xcartridge SDK. If the game has its own engine and build, keep
them, and use its own commands and tests wherever this page names an SDK command.

## build

**Goal:** one small playable step at a time.

**First, once:** ask the person for a yes to the first version. Then, from the game folder:

```sh
{{sdk}} new <id> . --starter <name>
```

It fills a folder that holds only the plan (`SPEC.md`, `STORY.md`, `AGENTS.md`, `CLAUDE.md`)
and leaves those files alone. Read `AGENTS.md`. Run the sample before you change it:

```sh
python3 -m http.server 8080 --bind 127.0.0.1
```

Any free port works. Then make the sample yours:

- Yours to change or replace: `game.js`, `index.html`, `style.css`, and `shell.js` or any other
  file the sample brought. `shell.js` is only the samples' shared screen. When you drop a
  file, take it out of the list in `sw.js`.
- Never edit `sdk.js`. For other parts, delete it and make it again with
  `{{sdk}} bundle sdk.js <part,part,...>`. Its first line lists the parts it has now.
- Keep the shared controls: `createBindings` in `{{docs}}screens-input-sound.md`. A thing other games have stays on the button it has
  there, hints ask it for their key names, and the menu has its Controls screen.
- A pack, chest, shop or workbench is `itemScreen` in `{{docs}}rpg-and-progression.md`. Do not draw your own list of buttons.
- No sample may be close. Then take the one with the same kind of clock and controls,
  for its wiring only.

**Then, for each step in `SPEC.md`:**

1. Say what the person will be able to do at the end of it.
2. Write the rules first, without any screen code, and a test for them. Then the screen.
3. Play it yourself in a browser at phone size, through the screen, from a fresh start.
   Read the console.
4. Fix what you find. Tick the step.
5. Tell the person the address, what to try and what you are unsure about. Ask what felt
   wrong. Their answer comes before the next step.

Remove what is left of the sample as you go: its rules, words and art. If a step
grows past what was planned, stop and ask whether it belongs in `scope`.

**Finish line:** every step is ticked and the person has played the last one.

## check

**Goal:** find out whether it works and whether it is any good. Those are two questions.

| Check | How |
|---|---|
| Rules | The game's own tests pass |
| SDK use | `{{sdk}} audit .` |
| Balance | Let a simple bot play a few hundred games with different seeds. Compare with the win rates in `rules`. Also try a bot that does nothing and one that repeats a single move. Neither should do well |
| Screen | Play a whole game at phone size, upright, and once on a wide screen. Win once and lose once |
| Story | If people speak: the `cold read` part of `{{sdk}} guide story`, in play order |
| Quests | If there are any: the `check` part of `{{sdk}} guide quests`. Every ending finished by a scripted player |
| Pacing | Longer than about 20 minutes? `{{sdk}} guide pacing`. Look at every finding in the running game |
| Breaks | Pause, reload in the middle, close and reopen, go offline, turn sound off |
| A person | Someone who has not seen it plays it. Do not help. Watch |

For the screen and person checks, open the game with `?log` on the end of the address. When
they pause, **Copy** gives a readable log of where the time went, what they tapped and
where they got stuck. With `?debug`, **Export** gives a file that replays the session. Nothing
is sent. They pass it on themselves. As an agent, read `xcartridgeReport().text` in the page.

Then go through `done` in `SPEC.md`. Write pass or fail next to each check, with
what you saw. You cannot pass a check that needs a person. Leave it open and say so.

**Finish line:** every `done` check has a result, and the person has decided what to do
about each failure.

## ship

**Goal:** a live game that can be updated and rolled back. Skip this if the person only
wants it on their own computer, and write that down.

The game is a folder of plain files. Any host that serves static files over HTTPS works.
Read `{{docs}}shipping.md` first.

1. **Ask where.** If they have a host, use it. If not, explain what a static host is and
   let them choose. They create the account and log in. Never ask for a password, key or
   token.
2. **Add new files** to the list in `sw.js`, then run `{{sdk}} stamp .` last, after
   every other change.
3. **Copy only the game** to a separate folder and publish that one. Leave out `SPEC.md`,
   `STORY.md`, `AGENTS.md`, `CLAUDE.md`, tests, notes and anything that starts with a dot.
   Do include the SDK's `LICENSE` and `NOTICE`.
4. **Ask for a clear yes** that names the place: "Publish the game to <address>?"
   If something is already live there, say what will be replaced and keep a copy of it.
   Buying a name, paying for anything and replacing a live site each need their own yes.
5. **Publish, then look.** Open the live address on a phone if you can. Play a minute.
   Reload and check that the save is still there. Open it a second time and check that
   it still loads.
6. **Write down** in `SPEC.md`: the address, how to update, how to go back to the version
   before, and the date.

After the first release, a player may have a save. Read the page on
saving (`{{docs}}saving.md`) before you change what a save holds.

**Finish line:** the live game was played and reloaded, and `SPEC.md` says how to update it
and how to go back.
