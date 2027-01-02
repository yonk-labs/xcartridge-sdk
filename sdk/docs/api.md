# API reference

Generated from the source for SDK 2.0.0-alpha.43 by `node tools/sdk/api-docs.mjs`. Do not edit by hand.
Full parameter types ship as `.d.ts` files with every package.

[contracts](#contracts) · [opponents](#opponents) · [onboarding](#onboarding) · [analytics](#analytics) · [feedback](#feedback) · [achievements](#achievements) · [liveops](#liveops) · [release](#release) · [runtime](#runtime) · [storage](#storage) · [input](#input) · [render-canvas](#render-canvas) · [diagnostics](#diagnostics) · [debug](#debug) · [ui](#ui) · [audio](#audio) · [economy](#economy) · [puzzle-board](#puzzle-board) · [progression](#progression) · [testkit](#testkit) · [inventory](#inventory) · [equipment](#equipment) · [characters](#characters) · [loot](#loot) · [combat](#combat) · [quests](#quests) · [rpg-ui](#rpg-ui) · [tactics](#tactics) · [platformer](#platformer) · [fps](#fps) · [tower-defense](#tower-defense) · [match3](#match3) · [sports](#sports) · [world](#world) · [places](#places) · [places-view](#places-view) · [people](#people) · [people-mainstreet](#people-mainstreet) · [people-fire](#people-fire) · [rts](#rts) · [vehicles](#vehicles) · [vehicles-view](#vehicles-view) · [sprites](#sprites) · [sprite-maker](#sprite-maker) · [city](#city) · [deck](#deck) · [waves](#waves) · [logistics](#logistics)

## contracts

`import { … } from '@xcartridge/contracts'`

| Export | What it does |
| --- | --- |
| `assertCommand(c)` | Throws unless the value is a well-formed command with a tick, sequence number, type and args. |
| `assertSnapshot(s, id)` | Throws unless the value is a well-formed snapshot for this game id, including any pending commands. |
| `ensure(condition, message)` | Throws an Error with `message` when `condition` is falsy, and narrows its type otherwise. |
| `isPlainData(v)` | True when JSON keeps every part of the value. |
| `natural(n)` | Returns true for a safe integer of zero or more. |
| `parseManifest(m)` | Validates a game manifest and returns a deep copy of it, or throws on the first invalid or unknown field. |
| `profiles` | The game profile names a manifest may declare. |

Types: `Command`, `Commit`, `GameModule`, `Manifest`, `Schedule`, `Snapshot`, `Storage`

## opponents

`import { … } from '@xcartridge/opponents'`

| Export | What it does |
| --- | --- |
| `assessDifficulty(trials, tolerance?, minSamples?, targets?)` | Supply one row per independently seeded attempt. |
| `difficulties` | Tier selection depends on campaign progress, never on the player's gear or win history. |
| `opponentCurve(tiers, levels)` | Validates tier and difficulty tables and returns a function that resolves one encounter's rank, stats and pressure from progress, difficulty and a roll. |
| `targetWins` | Target win rate for each difficulty. |

Types: `Difficulty`, `Kit`, `Pressure`, `Tier`, `WinTrial`

## onboarding

`import { … } from '@xcartridge/onboarding'`

| Export | What it does |
| --- | --- |
| `guide(steps)` | Returns helpers that give the next available lesson, mark one complete and validate saved progress. |

Types: `Lesson`

## analytics

`import { … } from '@xcartridge/analytics'`

| Export | What it does |
| --- | --- |
| `eventLog(names, keys, capacity?)` | Game chooses explicit dimensions. |
| `retention(visits, asOf, days?)` | Returns, for each day offset, how many users were old enough to measure and how many came back on that day. |
| `sessionPulse(id, clock?)` | One growing summary per play session. |

Types: `Fields`, `PulseRow`, `Sample`

## feedback

`import { … } from '@xcartridge/feedback'`

| Export | What it does |
| --- | --- |
| `feedback(kind, message, build, diagnostics?)` | Validates a bug or idea report and returns it with the message trimmed, or throws. |

## achievements

`import { … } from '@xcartridge/achievements'`

| Export | What it does |
| --- | --- |
| `achievements<T>(defs)` | Only the caller settles rewards. |

Types: `Award`

## liveops

`import { … } from '@xcartridge/liveops'`

| Export | What it does |
| --- | --- |
| `dayMs` | Milliseconds in one day. |
| `rotation<T>(pool, now, period?, epoch?)` | Monday 00:00 UTC. |
| `standings<T>(rows, limit?, friends?)` | Returns the leaderboard of each player's best score, highest first, optionally limited to friends. |

## release

`import { … } from '@xcartridge/release'`

| Export | What it does |
| --- | --- |
| `betaStatus(build, e, limit?)` | Total build size is reported, never judged. |
| `buildLabel(name, version, channel)` | Returns the build name, version and channel joined for display, or throws if one is blank. |
| `offlineButton(button)` | After registering a staged worker, wait briefly for first control and let the player download all remaining art. |
| `readinessChecks` | Names of the checks a release must pass. |
| `updateButton(options)` | A button for the title screen that appears when a newer version is waiting. |
| `watchUpdates(ready, path?)` | Registers `sw.js` and calls `ready(apply)` when a newer build is waiting, also one left waiting by the last visit. |

Types: `Evidence`

## runtime

`import { … } from '@xcartridge/runtime'` · needs `contracts`

| Export | What it does |
| --- | --- |
| `createRuntime<S, V>(manifest, game, seed, saved?)` | Creates a runtime for a game, new or restored from a snapshot, that queues commands, advances time, pauses and takes snapshots. |
| `latestJob()` | One gate per independent stream of replaceable requests. |
| `makeRng(seed)` | Snapshot state can be passed back as the seed to resume the next draw. |
| `replaceableWorker<T, U>(spawn, receive, failed)` | Expensive work is replaceable. |
| `shuffle<T>(rng, arr)` | A shuffled COPY (Fisher–Yates). |
| `streamRng(seed, labels)` | A separate stream for each purpose, such as `streamRng(seed, 'loot', day)`. |

Types: `PauseReason`

## storage

`import { … } from '@xcartridge/storage'` · needs `contracts`

| Export | What it does |
| --- | --- |
| `createSaveQueue(options)` | Serialize autosaves and combine requests made during a commit into one fresh snapshot. |
| `createSaveSession(options)` | Headless save lifecycle controller owning slot open/close, revision tracking, serialized writes, safe recovery states and checkpoint restoration, while leaving all UI and confirmation policy to the game. |
| `exportSave(slot)` | The save as text, for a file the player keeps. |
| `importSave(slot, text, read)` | Puts an exported save into the slot and returns it. |
| `loadOrRepair(slot, usable?)` | Loads a save. |
| `migrate(source, version, steps, validate)` | Run each version step on a detached copy. |
| `openSlot(gameId, slot?, factory?, options?)` | Opens one save slot in IndexedDB, with backup and optional checkpoints, and resolves to its load and save operations. |
| `restoreCheckpoint(slot, snapshot, revision, upgrade?)` | Restore a validated checkpoint only if the revision shown to the player is still current. |
| `startOver(slot, fresh, loaded)` | Puts a fresh game over a save your rules refuse, and returns its revision. |

Types: `SaveSessionOptions`, `SaveSessionStatus`, `SaveSlot`

## input

`import { … } from '@xcartridge/input'`

| Export | What it does |
| --- | --- |
| `STANDARD` | The same thing is on the same button in every game. |
| `bindInput(root, config, keys, active)` | Controls opt in via data-action. |
| `canBind(code)` | Keys nobody can give away: Escape leaves, digits pick from a row, and the browser keeps F-keys and Control for itself. |
| `class TapLatch` | Latches taps and held directions between fixed ticks and resolves them into one action per tick. |
| `connectedPad()` | The first gamepad in use, or null. |
| `controlsScreen(host, controls, has?)` | The screen where a player changes keys, mouse and pad buttons, and how looking around and touch feel. |
| `createBindings(options)` | Which action each key, mouse button and pad button is. |
| `decodeTape(text, maxTicks)` | Decodes a string from encodeTape back into per-tick input values, throwing on bad or overlong text. |
| `encodeTape(frames, maxTicks)` | Run-length encodes per-tick input values into a URL-safe string. |
| `listen(controls, options)` | Everything a menu, card or map game needs: `go` hears an action for each key, mouse button, wheel turn and pad button, and returns false when it did nothing with it. |
| `mapPointer(target, on, slop?)` | Tap, drag, pinch and wheel on a map or board, for mouse, touch and pen. |
| `moveFocus(x, y, root?)` | Moves the focus to the nearest button in a direction, for a pad or arrow keys. |
| `noFling(target)` | Put it on anything a finger drags across: a look area, a stick, a map. |
| `onPress(button, go)` | Runs `go` when a button is pressed, also while another finger holds a stick. |
| `openControls(controls, has?, title?)` | Opens the controls screen in a window over the game, with its own Done button. |
| `padNames(id?)` | The words on the buttons of a pad, which differ by maker. |
| `shooterControls(options)` | Mouse, keys, touch and gamepad for a first or third-person game, as one answer per tick. |
| `standardPad(deadZone?)` | Poll once per display frame. |
| `stick(dx, dy, radius, deadZone?)` | Converts a drag offset into an x and y direction of length 0 to 1, with a dead zone. |
| `touchStyle(controls, root?)` | Puts the player's choices for touch on the page: the class `lefty`, and `--touch` for the size of buttons. |
| `walkMenu(from, options?)` | Walks through the buttons of an open menu with a pad. |

Types: `Action`, `BindingsOptions`, `Bindings`, `ControlOptions`, `Point`, `ShooterControlsOptions`, `ShooterDevice`, `StandardAction`, `TickInput`

## render-canvas

`import { … } from '@xcartridge/render-canvas'`

| Export | What it does |
| --- | --- |
| `assetVariant(variants, targetWidth, origins, base)` | Picks the smallest allowed image variant at least as wide as the target, else the widest, and returns it with an absolute URL. |
| `frameObjective(player, target, min, max, targetInset?)` | Frame one screen axis in CSS pixels. |
| `idlePolicy(idleFps?)` | Skip identical frames. |
| `interpolate(a, b, alpha)` | Returns the value between `a` and `b` at `alpha`, clamped to 0..1. |
| `menuAnimation(fps?)` | Limit animation behind a menu while input still runs every frame. |
| `resolutionController(maxDpr?, windowSize?, options?)` | Change pixel cost only after a sustained trend, and rarely: a new size stops the game for a moment. |
| `stackLabel(taken, label, height)` | Moves a centred label up until it covers none already in `taken`, adds it there and returns its y. |
| `warmup<T>(items, prepare, signal, budgetMs?)` | Runs `prepare` on every item, yielding to the event loop whenever the time budget is used, until done or aborted. |

Types: `Variant`

## diagnostics

`import { … } from '@xcartridge/diagnostics'`

| Export | What it does |
| --- | --- |
| `afterPaint(startMs, done)` | Tap to visible result, unlike timing the handler. |
| `diagnostics(capacity?)` | Creates a fixed-size timing recorder whose export returns totals, p50, p95 and max for each metric. |

Types: `Metric`

## debug

`import { … } from '@xcartridge/debug'` · needs `contracts`, `diagnostics`, `runtime`

| Export | What it does |
| --- | --- |
| `createRecorder(options)` | Returns null unless recording is on. |
| `recordMode(id)` | Reads `?log`, `?debug`, `?log=off` or `?debug=off` from the address, remembers it, and returns the mode or null. |
| `recorderPanel(recorder, host?)` | Adds a small panel with Copy, Export and Clear. |
| `replayReport<S, V>(manifest, game, report, options?)` | Plays a debug report again with your rules and returns the runtime at the end, or at `until`. |
| `reviewReport<S, V, T>(manifest, game, report, build, describe)` | Replay a player export in isolation. |
| `setRecordMode(id, mode)` | Turns recording on or off for this browser. |

Types: `RecordMode`, `Recorder`, `Recording`, `Report`

## ui

`import { … } from '@xcartridge/ui'` · needs `runtime`

| Export | What it does |
| --- | --- |
| `askFirst(wait?)` | For a button that asks before it acts. |
| `choiceList(root, count, onSelect)` | Caller owns styling. |
| `escapeHtml(value)` | Escapes HTML special characters (`&`, `<`, `>`, `"`, `'`) so state or player text can be placed safely inside text nodes or quoted attributes passed to `patch()`. |
| `meter(node, interval?)` | Returns a function that writes text to a node at most once per interval and only when it changes. |
| `mountScene(runtime, controls, hooks, options?)` | Drives a runtime's render loop, pause overlay and visibility handling, and returns pause, resume and dispose. |
| `patch(root, html)` | Updates a panel to match `html` and keeps the elements already on screen, so a tap, focus, scroll or typed text survives a refresh. |
| `playback()` | Keeps scene building and event playback from tripping over each other. |
| `tileButtons(root, columns, rows, onSelect)` | Adds a grid of numbered buttons to `root` and returns the cells and a dispose function. |

Types: `ChoiceRow`

## audio

`import { … } from '@xcartridge/audio'`

| Export | What it does |
| --- | --- |
| `DEFAULT_AUDIO_MIX_CONFIG` | Default duck attack and release times and layer fade time, in milliseconds. |
| `addLayer(state, opts)` | Add an adaptive layer: `param` (0..1) drives the layer's gain — e.g. |
| `audioBus(maxVoices?)` | Call unlock from a gesture. |
| `createAudioMix(partial?)` | Fresh mixer state. |
| `duck(state, opts)` | Trigger a duck: "event → duck bus X by Y dB for T ms with attack/release". |
| `duckFactor(d)` | The duck's gain factor at its current envelope time. |
| `effectiveBusGain(state, bus)` | Effective gain of a bus this frame: fader × deepest active duck × the parent's FULLY effective gain (music/sfx/ui → master). |
| `playSfx(state, poolName, rng, opts?)` | Pick a variant from a pool and queue a one-shot `play` intent (drained by the next stepMix). |
| `registerPool(state, name, variants, strategy?)` | Register (or replace) an SFX variation pool. |
| `removeLayer(state, id)` | Remove an adaptive layer. |
| `setBusGain(state, bus, gain)` | Set a bus fader. |
| `setParam(state, name, value)` | Set a normalized parameter (clamped to 0..1) that adaptive layers read. |
| `stepMix(state, wallDtMs)` | Advance every envelope by `wallDtMs` milliseconds and return this frame's audio intents. |

Types: `AdaptiveLayer`, `AudioMixConfig`, `AudioMixIntent`, `AudioMixRng`, `AudioMixState`, `BusName`, `DuckOpts`, `Duck`, `PlayIntent`, `PlaySfxOpts`, `PoolStrategy`, `VariationPool`

## economy

`import { … } from '@xcartridge/economy'`

| Export | What it does |
| --- | --- |
| `accrue(total, periods, index)` | One period's share of a longer amount, such as day 3 of a weekly rent. |
| `amount(value)` | Returns the value if it is a safe integer, else throws. |
| `commitQuote<T>(source, quote, price, apply)` | Re-price at acceptance on a private draft. |
| `settlePeriod(cash, capacity, demand, price, expenses)` | Returns units sold, revenue, unmet demand, idle capacity and new cash for one trading period. |

Types: `Account`, `Quote`

## puzzle-board

`import { … } from '@xcartridge/puzzle-board'`

| Export | What it does |
| --- | --- |
| `editBoard<B>(source, expected, change, limit?)` | Applies a change to a copy of the board and returns the new journal, or null when the revision is stale or the change is refused. |
| `findRoute<B, A>(start, options)` | Beam search for boards too large for `nextHint`. |
| `nextHint<B, A>(start, options)` | Breadth-first search with a hard expansion budget, intended for a replaceable worker. |
| `routeWins<B, A>(start, path, rules)` | Replay stored routes in the test suite. |
| `traceRoute(tiles, width, ports, start, exit)` | Trace reciprocal links through two-port tiles. |
| `undoBoard<B>(source)` | Returns the journal with the previous board restored, or null when there is no history. |

Types: `Journal`

## progression

`import { … } from '@xcartridge/progression'` · needs `contracts`

| Export | What it does |
| --- | --- |
| `PACING` | Starting points. |
| `auditCampaign(options)` | Checks sampled campaign snapshots for early level cap, cash build-up and builds that stop changing, and returns the issues found. |
| `auditPacing(moments, limits?)` | Names the stretches of a playthrough that drag, crowd or lose the player. |
| `availablePerks(defs, taken, level)` | Perks takeable right now (not taken, level + prereqs met), in defs order. |
| `choice(id, offers, rerolls)` | Creates an open choice from distinct offers with a number of rerolls. |
| `claim<T>(slot, source, id, update)` | Settlement only becomes visible on a successful commit. |
| `develop(attrs, potential, age, cfg, rng?)` | One development step (a season, a year): attributes grow toward potential before peakAge, decline at/after it. |
| `discoveryBook()` | Returns an empty record of discoveries. |
| `experiments(defs)` | Validates two-event discovery rules and returns functions that record events and reset the recent ones between encounters. |
| `grantXp(state, amount, thresholds)` | Add xp, recompute level. |
| `levelOf(xp, thresholds)` | Level for a total-xp amount: the count of thresholds reached. |
| `mastery(value, thresholds)` | Returns the rank reached for a value and the next threshold, or null at the top. |
| `milestoneShop(defs)` | Creates a shop of progress-gated licences and returns functions to list them and to buy or refit one. |
| `pacingChart(report, width?)` | The playthrough as text: one line per chapter with a letter per slice of time, then the issues. |
| `perkModifiers(defs, taken)` | Taken perks as named modifier sources, in taken order — feed composeEffects. |
| `reroll(s, offers)` | Returns the choice with new offers and one reroll fewer, or null when already selected or out of rerolls. |
| `riskLadder(prizes)` | Creates a cash-out or continue ladder over the prizes and returns its start, check and step functions. |
| `select(s, id, shown?)` | Returns the choice with the offer selected, or null when already selected or not on offer. |
| `settleCounters<K>(previous, current)` | Calculate the unbanked increments within ONE continuing run. |
| `skillTree(defs)` | Levels and spendable points can follow different curves. |
| `takePerk(defs, taken, id, level)` | New taken list, or null when the perk isn't available (normal play). |

Types: `Arsenal`, `CampaignTrace`, `Choice`, `DevelopConfig`, `Discoveries`, `Experiment`, `License`, `Moment`, `PacingIssue`, `PacingLimits`, `PerkDef`, `PerkModifier`, `RiskRun`, `Skill`, `Tree`, `XpState`

## testkit

`import { … } from '@xcartridge/testkit'` · needs `contracts`, `runtime`

| Export | What it does |
| --- | --- |
| `comparePilots<T>(seeds, strategies, run)` | Measure identical seeds with one caller-supplied strategy change at a time. |
| `deviceMatrix(records, gameId, buildHash)` | Returns the problems in a set of device test records, including any required device and browser with no valid run. |
| `evidenceIssues(raw, gameId, buildHash)` | Validate the measured subset of the kit. |
| `replay<S, V>(m, game, seed, commands, ticks)` | Runs a game from a seed through the given commands and ticks and returns the final snapshot. |
| `targetObstructions(target, viewport, panels)` | Pass projected bounds and actual HUD rectangles in the same CSS coordinate system. |
| `tuneDifficulty<T>(settings, target, trials, play)` | Pick the setting whose win rate lands closest to the target. |

## inventory

`import { … } from '@xcartridge/inventory'`

| Export | What it does |
| --- | --- |
| `contents(s, place?)` | Returns the loose items in the bag or vault, leaving out equipped and attached ones. |
| `countOf(s, key, place?)` | Returns the total count of loose items with `key` in the bag, vault, or both (when `place` is omitted). |
| `emptyInventory(cash?, stock?)` | Returns a new inventory with the given cash and stock and no items. |
| `fitLoadout(rules, source, design, expected?)` | Resolve a design against today's owned items. |
| `packGrid(items, columns, saved?)` | Invalid and conflicting saved anchors fall back to first fit. |
| `sortedContents(rules, s, place?, by?)` | Reorder a view without changing ownership, serials or the save revision. |
| `transact(rules, source, action, expected?)` | Preview and commit share a detached transaction. |
| `transactBatch(rules, source, steps, expected?)` | Stage dismantling, crafting and equipment changes together. |
| `validateInventory(rules, s, checkCapacity?)` | Throws unless the inventory's ids, stacks, slots, attachments and capacity all obey the rules. |

Types: `Action`, `Bundle`, `Definition`, `Footprint`, `Inventory`, `Place`, `Rules`, `Stack`

## equipment

`import { … } from '@xcartridge/equipment'`

| Export | What it does |
| --- | --- |
| `buildCatalog(components)` | Build a fast-lookup catalog from a list of components. |
| `composeInstanceInto(component, target, maxStats)` | Compose a single instance's stats + tags into the running totals. |
| `craft(catalog, ownedTech, resources, componentId, at)` | Craft a component instance. |
| `derivedLoadout(loadout, catalog, baseStats, maxStats?, instancesById?)` | Compose all equipped instances into the unit's effective stats. |
| `equip(loadout, slots, catalog, slotId, instance)` | Equip an instance into a slot. |
| `mounts` | Typed, sized slots for fitting items, with a reason for every refusal. |
| `refit(loadout, inventory, slots, catalog, slotId, newInstance, instancesById)` | Refit a slot: unequip the current occupant(s) and equip a new instance. |
| `resolveInstances(loadout, instancesById)` | Helper: resolve equipped instance ids back to their component records. |
| `unequip(loadout, slotId)` | Unequip a slot — returns the instanceIds removed (the caller restores them to inventory). |

Types: `Catalog`, `ComponentInstance`, `ComponentStat`, `Component`, `CraftResult`, `EquipRefusal`, `Loadout`, `Slot`

## characters

`import { … } from '@xcartridge/characters'`

| Export | What it does |
| --- | --- |
| `acquire(state, id, defs)` | Add one source. |
| `activeBonuses(defs, state, bonuses)` | Bonuses whose tag threshold is met, in declaration order. |
| `applyMods<S>(base, mods, ctx?)` | Returns a copy of the stats with the active modifiers applied in the order set, add, mul, max. |
| `bonusModifiers(defs, state, bonuses)` | Active bonuses as modifier sources. |
| `buildModifiers(defs, state)` | Acquired sources as named modifier bundles, in acquisition order. |
| `canAcquire(state, id, defs)` | False once a source is at its maxStacks. |
| `composeEffects<S>(base, sources, opts?)` | Fold modifier sources onto `base` IN ORDER (each source sees the running result of the previous — so source order matters: a ×2 source then a +5 source gives (base×2)+5). |
| `derive(base, sources, caps?, prior?)` | Apply class, skill, equipment and temporary sources in caller order. |
| `emptyBuild()` | Returns a build with nothing acquired. |
| `offerChoices(pool, state, count, rng, opts?)` | Weighted sample WITHOUT replacement from `pool`, skipping anything already at its maxStacks. |
| `tagCounts(defs, state)` | Tag counts across ALL acquired sources regardless of kind — a fire card and a fire relic advance the same threshold. |
| `validateBonuses(defs, bonuses)` | Content check, not a hot path: run it in a test over your real pool. |

Types: `BuildSource`, `BuildState`, `ComposeResult`, `ModifierSource`, `Modifier`, `OfferOpts`, `Op`, `SetBonus`, `StatGroups`

## loot

`import { … } from '@xcartridge/loot'`

| Export | What it does |
| --- | --- |
| `assertValidLootConfig(config)` | Validate a LootConfig. |
| `makeLootRoller(config, source)` | Construct a loot roller with its own RNG stream. |
| `orderRarities(rarities)` | Order rarity tiers most-common-first (by `order`, then id for stability). |
| `parseLootConfig(input)` | Parse JSON into a LootConfig. |
| `recover<T>(s, pool, interval, draw)` | Draws one item with a rare-item pity counter and returns it with the new history, or null when the pool is exhausted. |

Types: `Affix`, `DropEntry`, `DropResult`, `DropTable`, `History`, `ItemBase`, `LootConfig`, `LootRollerSource`, `LootRoller`, `RarityTier`, `RolledAffix`, `RolledItem`

## combat

`import { … } from '@xcartridge/combat'`

| Export | What it does |
| --- | --- |
| `applyAbilityMods(def, sources)` | Fold modifier sources onto a def (cooldown/castTime/cost:<resource>), returning a NEW def — the input is never mutated. |
| `applyStatus(active, defs, id, stacks?)` | Apply n stacks of a status per its stack rule. |
| `canCast(state, def, resources)` | Pure gate. |
| `castProgress(state, defs)` | 0..1 windup progress while casting, else 0. |
| `channelDamage(atk, def, u)` | A `damage` function that PRESERVES the scalar balance curve (attack/defense, mods, cover) and merely scales it by the typed weapon-vs-armor matchup. |
| `combinedArms(members)` | Combined-arms multiplier for a force: **+35% for 2 distinct member ROLES present, +60% for 3+.** A force that is all one role, or has 1 member or none, gets 1.0 (no bonus). |
| `combos` | Fixed-step hit, juggle and invulnerability rules for brawlers. |
| `cover(amount)` | --- common modifier constructors (build the situational mods as data) ------- |
| `createCaster(defs)` | Fresh per-caster state; charged abilities start full. |
| `defaultDamage(atk, def)` | Default curve: attacker power mitigated by defense. |
| `entrench(amount)` | Returns a modifier that adds a flat amount of defense. |
| `flank(bonus)` | Returns a modifier that multiplies attack by one plus the bonus. |
| `hpScale(before, after)` | Remaining-strength fraction for counterScale: after.hp / before.hp (0 for a dead baseline). |
| `interrupt(state, defs, resources)` | A stagger/hit during the windup. |
| `modifiersOf(active, defs)` | Active statuses as named modifier sources — hand to composeEffects. |
| `party` | Public entry. |
| `resolveArmyEngagement(attackers, defenders, opts?)` | Resolve one combined-arms engagement between two small forces: 1. |
| `resolveAttack(attacker, defender, ctx?)` | One-directional strike: attacker hits defender. |
| `resolveBattle(attacker, defender, ctx?)` | A full exchange: attacker strikes; if the defender survives and `counter` isn't disabled, it strikes back with roles and mods swapped. |
| `resolveSalvo(weapons, armor?)` | Total damage from a loadout against an armor profile, rounded to a whole hit point. |
| `salvoDamage(_atk, _def, u)` | A `damage` function for resolveAttack/resolveBattle that uses the units' typed loadouts instead of the scalar attack/defense curve. |
| `startCast(state, def, resources)` | Begin a cast: gate, debit all costs, spend a charge, trigger the GCD group. |
| `supportFire(supporters, opts?)` | Support fire: the strongest `max` supporters (all, if omitted) each contribute `factor` × their `stat` (default attack), summed and rounded into ONE named 'support' source. |
| `survivalRoll(result, chance, rng)` | Survival from death: a destroyed defender gets one seeded chance to cling on at 1 hp. |
| `tick(state, defs, dt)` | Advance one tick of injected dt: cooldowns, GCD groups, charge regen, and the in-flight windup. |
| `tickStatuses(active, defs, phase)` | One turn boundary: statuses decaying at this phase lose a stack; 0 drops off. |
| `weaponCanTarget(weapon, domain, range?)` | Can this weapon engage `domain` at `range` at all? |
| `weaponEffectiveness(weapons, armor?, typed?)` | Matchup multiplier relative to the same loadout hitting an unprotected target: the 0–1.5 rock-paper-scissors knob a scalar damage curve can be scaled BY (see channelDamage). |
| `weaponsAtRange(weapons, range, rangeBonus?)` | The subset of a loadout that can still reach at `range`, with an optional flat `rangeBonus` (tech, elevation, a spotter). |

Types: `AbilityDef`, `AbilityEvent`, `AbilityModSource`, `AbilityModifier`, `ActiveStatus`, `ArmorClass`, `ArmorProfile`, `ArmyEngagementOpts`, `ArmyEngagementResult`, `ArmyMember`, `AttackContext`, `AttackResult`, `BattleResult`, `CastCheck`, `CastInProgress`, `CastReject`, `CasterState`, `DamageNature`, `DecayPhase`, `ExchangeScale`, `InterruptRefund`, `NatureVector`, `ResourceCost`, `ResourcePool`, `StackRule`, `StartResult`, `StatusDef`, `StatusModifier`, `TargetDomain`, `Unit`, `Weapon`

## quests

`import { … } from '@xcartridge/quests'`

| Export | What it does |
| --- | --- |
| `advanceQuests<R>(quests, log, game?)` | Starts `auto` quests and finishes every step or choice whose `when` is true, until nothing more changes. |
| `availableQuests<R>(quests, log, game?)` | Quests the player may start now. |
| `bothTake(step, choice?)` | What a step and one of its choices use up together. |
| `chain<R>(steps)` | Joins steps in the order written. |
| `checkQuests(quests, options?)` | Checks a list of quests: links, names, and that no route through any of them gets stuck. |
| `claim(missions, ctx, state, missionId)` | Claims a completed mission and returns its reward and new state, or a refusal reason. |
| `claimAll(missions, ctx, state)` | Claim every currently-claimable mission at once (the "claim all" button). |
| `claim_` | Claiming completed missions and collecting their rewards. |
| `config` | The mission list format and its validator. |
| `doneSteps<R>(quest, log)` | The steps of a quest the player has done, in order, with the answer given. |
| `emptyMissionsState()` | Returns mission state with nothing claimed. |
| `emptyQuestLog()` | Returns a log with no quest started. |
| `finish(quests, ctx, state, id)` | Claims an open quest and returns the new state and reward, or null when it cannot be claimed. |
| `finishStep<R>(quests, log, questId, stepId, choiceId?, game?)` | Finishes an open step, with the choice taken if it has choices. |
| `journal(quests, ctx, state)` | Returns the quests currently open to the player and which one is pinned. |
| `listMissions(missions, ctx, state)` | The list a /missions screen renders: every currently-offered mission + its live progress. |
| `meetsRequirement(req, ctx)` | Returns true when the current metrics and flags satisfy the requirement. |
| `missionProgress(mission, ctx, state)` | Returns a mission's current value, target, fraction and status. |
| `objectives` | Scenario objectives with deadlines and a single winner arbiter. |
| `openAfter<R>(quest, path)` | The steps of one quest that are open after a path. |
| `openSteps<R>(quests, log, game?)` | Every open step of every running quest, with what it still needs. |
| `outcome<R>(step, choice?)` | Where a finished step leads. |
| `progress` | Live progress and status for missions. |
| `questChart(quest)` | Draws a quest as a Mermaid flowchart, for your notes. |
| `questFacts(quests, log, game?)` | Everything a rule can ask about: your own flags and metrics, the flags quests have set, `item:<id>` counts, `started:<quest>`, `quest:<quest>` once it ended, and `quest:<quest>:<end>`. |
| `readQuestLog(value)` | Reads a saved log. |
| `requirement` | Declarative conditions over metrics and flags. |
| `startQuest(quests, log, id, game?)` | Starts a quest and returns the new log, or null when it is not available. |
| `stuckQuests(quests, log)` | Running quests with no open step. |
| `types` | Mission and reward data types and the empty state. |
| `unmet(req, facts)` | The parts of a rule that are not true yet, for "Needs: vault key". |
| `validateMissionsConfig(cfg)` | Checks a mission list and returns whether it is valid along with every error found. |

Types: `Bag`, `CheckOptions`, `ClaimResult`, `FinishResult`, `GateContext`, `Items`, `Journal`, `MissionGoal`, `MissionProgress`, `MissionStatus`, `Mission`, `MissionsConfig`, `MissionsState`, `OpenStep`, `ProgressContext`, `QuestChoice`, `QuestEffects`, `QuestEntry`, `QuestEvent`, `QuestGraph`, `QuestLog`, `QuestProblem`, `QuestReport`, `QuestStep`, `Quest`, `Requirement`, `Reward`

## rpg-ui

`import { … } from '@xcartridge/rpg-ui'` · needs `input`, `inventory`

| Export | What it does |
| --- | --- |
| `RARITY` | How rare a thing is, from plain to best. |
| `cannotFor(rules, state, wish)` | `cannot` for a game that keeps its goods in an `inventory`: it tries the wish on a copy. |
| `compareStats(before, after)` | Returns the stats that differ between two stat sets, with each change and a label. |
| `iconAt(folder)` | Backgrounds for icons that are files in one folder. |
| `itemScreen(host, options)` | Fills `host` with item screens. |
| `panel(root)` | Returns a render function that draws rows with action buttons under `root`, reusing nodes by row id. |
| `stepsFor(state, wish)` | What a wish means for an `inventory`: the steps for `transactBatch`. |
| `thingsIn(rules, state, place, look)` | The loose things of the pack or the storage, for a grid. |

Types: `Button`, `ItemScreenOptions`, `ItemView`, `Pane`, `Place`, `Recipe`, `Row`, `Thing`, `Wish`

## tactics

`import { … } from '@xcartridge/tactics'`

| Export | What it does |
| --- | --- |
| `blockOccupied<C>(occupied, keyOf, cost)` | Occupancy: wrap a moveCost so occupied cells cannot be entered at all. |
| `chebyshev(a, b)` | Steps under 8-way movement (a diagonal costs the same as an orthogonal). |
| `disc(center, radius, metric?)` | All cells within `radius` (filled), center first, then outward by ring. |
| `distAt(field, key)` | Read a distance field with this: a miss returns `Infinity`, never `undefined`. |
| `distanceField<C>(sources, neighbors, keyOf, opts?)` | Multi-source uniform-cost BFS distance field: key → hops to the NEAREST source. |
| `equals(a, b)` | Returns true when two cells have the same coordinates. |
| `euclidean(a, b)` | True straight-line distance. |
| `fromKey(k)` | Parse a key back to a cell. |
| `inBounds(c, width, height)` | Rectangle bounds check — the guard every grid consumer writes by hand otherwise. |
| `key(c)` | Returns the string form of a cell, for use as a map key. |
| `line(a, b)` | Bresenham line from `a` to `b`, inclusive of both ends. |
| `manhattan(a, b)` | Steps under 4-way movement. |
| `neighbors4(c)` | Returns the four orthogonal neighbors of a cell. |
| `neighbors8(c)` | Returns the eight neighbors of a cell, orthogonal ones first. |
| `pathTo<C>(reach, destKey)` | Reconstruct the key-path from start to dest, or [] if unreachable. |
| `reachable<C>(start, budget, neighbors, moveCost, keyOf, opts?)` | Returns every cell reachable within the movement budget, with its cost and previous step. |
| `ring(center, radius, metric?)` | Cells exactly `radius` away under the given metric. |
| `sightClear(from, to, blocks)` | True when nothing blocks the straight line between two cells, for sight and shots. |
| `spendMoves(moves, cost, eps?)` | Spend `cost` from a `moves` budget, clamping float dust to exactly 0. |
| `zocStops<C>(zone, keyOf)` | ZoC stops-predicate from a key set (typically every hex adjacent to an enemy). |

Types: `Cell`, `ReachOpts`, `Reach`

## platformer

`import { … } from '@xcartridge/platformer'`

| Export | What it does |
| --- | --- |
| `DEFAULT_CONFIG` | Tuned defaults for 60 Hz, 20px tiles and a 12x18 body. |
| `INPUT` | Input bitmask, one int per frame. |
| `cloneState(s)` | Returns a copy of the platformer state that can be advanced without changing the original. |
| `createState(world, cfg?)` | Body standing on the floor of the spawn cell, centred horizontally. |
| `makeConfig(over?)` | Returns the default platformer settings with your overrides applied. |
| `parseScript(str)` | "R60 RJ8 _20 D30": keys (L R J D, _ = nothing) + frame count, expanded to per-frame input ints. |
| `runTape(world, tape, cfg?)` | Run a whole tape (one input int per frame). |
| `step(world, s, input, cfg?)` | Advance one frame. |
| `traceHash(trace)` | FNV-1a over a trace's raw float bits (as text) — a cheap byte-identity check for replay tests. |

Types: `Body`, `PlatformerConfig`, `PlatformerState`, `PlatformerWorld`, `Status`, `StepEvent`, `TileKind`

## fps

`import { … } from '@xcartridge/fps'`

| Export | What it does |
| --- | --- |
| `SHIELD` | A shield, for `new Path2D(SHIELD)` on a canvas or a `<path>` in a view box of 24 by 24. |
| `addFoe(world, s, kind, x, y, awake?)` | Puts a foe on the map and returns it. |
| `aimHelp(world, s, aid?)` | The direction a shot takes after aim help. |
| `bearing(dx, dy)` | The angle of a step, from -PI to PI. |
| `calm(s, rest?)` | Clears what is already on its way: bolts, floor marks and started attacks, and holds every foe's next attack for `rest` ticks. |
| `checkState(world, value)` | Checks a saved state against the world it belongs to and returns it. |
| `clearLine(world, s, from, to)` | True when nothing solid is between two points. |
| `coverFrom(world, s, from)` | Is the player covered from this foe, or from any point? |
| `coverNow(world, s)` | The worst answer of all who are awake and shoot, for the screen: `open` as soon as one of them has a clear line. |
| `coverSpot(world, s, at, from, options)` | The nearest good place to hide from `from`: something low stands between, so that the height `down` is hidden there and the height `up` is not. |
| `createState(world, seed, carry?)` | A new game on a map. |
| `dismount(world, s)` | Gets the player off, on the left if there is room, and says where the horse stands now. |
| `explore(world)` | Walks a whole map the way a player can: through open floor, up steps, and through locked doors once their key is reached. |
| `eyes(world, p)` | Where the player's eyes are. |
| `facing(angle)` | The step of length 1 in the direction of an angle. |
| `floorAt(map, x, y)` | The height of the ground at a point. |
| `foeInCover(world, s, f)` | Whether a foe is down behind something low: the player sees where it would stand, but shots do not reach the middle of it. |
| `foeKind(world, foe)` | What a foe can do right now, with its phase applied. |
| `hiddenSpot(world, s, min?, max?)` | A free spot from `min` to `max` steps of walking away that the player cannot see, or null. |
| `horseRoom(world, s, at)` | Whether a horse has room to stand there. |
| `inMark(world, s, mark, body)` | True when the middle of a body is inside a floor mark, at about its height, with no wall between. |
| `lieRoom(world, s, yaw, at?)` | Where the legs of somebody who lies here with their eyes to `yaw` have the most room: how far to turn them from straight behind, and how far it is free that way, up to 2. |
| `makeMap(source)` | Reads a map from rows of text. |
| `makeWorld(world)` | Checks a game's data and puts it together. |
| `mapMoved(world, s)` | Whether the map has changed under a saved state: it has another size or other doors, or somebody stands in a wall now. |
| `mount(world, s, at)` | Puts the player on a horse that stands at `at`, whatever they did before. |
| `shotBlocked(world, s)` | Whether something low right in front stops the player's own shot, which would pass if they stood up. |
| `slide(world, s, b, dx, dy, radius)` | Moves a body and slides it along whatever it meets. |
| `solid(world, s, cell)` | True when a wall or a door that is not fully open fills the cell. |
| `stanceSign(document?)` | A small sign that shows how the player stands and whether they are covered. |
| `stature(world, p)` | How tall the player is now and how high the eyes are: less while kneeling, least while lying down, most on a horse. |
| `step(world, s, input?)` | Moves the game on by one tick. |
| `trace(world, s, from, to)` | Follows a straight line through walls, shut doors and floors, and says where it stops. |
| `turnTo(from, to)` | The shortest turn from one angle to another, from -PI to PI. |
| `walkField(world, s, x, y)` | Steps from every cell to the one at x, y, going round walls, shut doors and floors too high to climb. |
| `walkStep(world, s, field, x, y)` | The direction to walk from x, y down a `walkField`, or null when it is reached or there is no way. |
| `wideSpot(world, x, y, least?)` | The nearest place to x, y with room for a horse. |

Types: `FloorMark`, `FoeKind`, `FoeMode`, `Foe`, `FpsEvent`, `FpsInput`, `FpsMap`, `FpsState`, `Gun`, `Hit`, `ItemKind`, `Mark`, `Player`, `Point`, `Role`, `Shot`, `Stats`, `Thing`, `World`

## tower-defense

`import { … } from '@xcartridge/tower-defense'`

| Export | What it does |
| --- | --- |
| `makeLane(points)` | Compile once per polyline. |
| `selectTarget<T>(tower, enemies, policy, eligible?)` | First = least distance remaining, including across unequal-length lanes. |

Types: `LaneEnemy`, `LanePosition`, `Point`, `TargetPolicy`

## match3

`import { … } from '@xcartridge/match3'`

| Export | What it does |
| --- | --- |
| `CARGO` | Tile kind for cargo, which falls and swaps but is never cleared. |
| `CRATE` | Tile kind for a crate, which stays put until a match beside it or a special breaks it. |
| `WALL` | Tile kind for a hole in the board. |
| `adjacent(board, a, b)` | Returns true when two cell indices are on the board and orthogonally next to each other. |
| `cloneBoard(b)` | Deep-ish copy: tiles are copied so mutating the clone never touches the original. |
| `createBoard(w, h, kinds, rng, opts?)` | Fresh board with NO initial match and at least one legal move. |
| `credits(frames, effects)` | A group can overlap another group. |
| `findMatches(board)` | All straight runs of >= 3 same-kind tiles. |
| `hasLegalMove(board)` | Returns true when at least one swap would act. |
| `legalMoves(board)` | Every adjacent pair [a, b] (a < b) whose swap makes a match, or involves a wild. |
| `reshuffle(board, rng)` | Shuffle existing tiles in place until the board has no match and >= 1 legal move. |
| `resolve(board, rng, swapped?, opts?)` | Resolve every match on the board into cascade frames until stable, then reshuffle if the result is dead. |
| `trySwap(board, a, b, rng, opts?)` | Swap two adjacent cells; if it makes a match (or involves a wild) resolve the whole cascade, else undo. |

Types: `Aim`, `Board`, `CascadeFrame`, `Match`, `ResolveResult`, `Special`, `SwapResult`, `Tile`

## sports

`import { … } from '@xcartridge/sports'`

| Export | What it does |
| --- | --- |
| `EVENT_DELTAS` | Base deltas before diminishing-returns scaling. |
| `NEUTRAL` | Morale assumed for a player with no entry. |
| `addGameStats(book, playerId, game)` | Fold one game line into the season book. |
| `advanceHealth(health, options)` | Offdays recover condition. |
| `advanceSeason(state, options)` | Caller proves sport-specific completion (all fixtures, selections, etc.). |
| `advanceYear(league)` | Advance the league one year: age every player, expire contracts whose term ended, and move those players into the free-agent pool. |
| `ageFactor(age, opts?)` | Age curve: 1.0 at peak, sloping off symmetrically, floored at 0.2. |
| `applyMoraleEvent(state, playerId, event, scale?)` | Apply one event. |
| `applyTrade(league, offer, cfg, o?)` | Validates a trade and returns the new league state, or the reason it was refused. |
| `applyWorkload(health, minutes, options?)` | Returns health with condition reduced by the minutes played. |
| `assignLineup(members, slots)` | Maximum-cardinality bipartite assignment. |
| `awardRaces(book, awards, depth?)` | Award races: each award keyed to one counting stat (e.g. |
| `buildBracket(seeds)` | Returns the matches of a seeded single-elimination bracket with byes already advanced. |
| `buildDepthChart(members)` | Returns available member ids by position, best rating first, one entry per person. |
| `buildSchedule(participantIds, meetingsPerPair, opts?)` | Returns fixtures for every pair, the requested number of times, packed into rounds with balanced home and away. |
| `capRoom(contracts, year, cfg)` | Returns the cap minus the payroll of the given contracts for a year. |
| `championOf(bracket)` | The final's winner, or null while the bracket is unfinished. |
| `chooseDraftPlayer(room, score?)` | Queue first, then caller-supplied observed score (default current rating), ID tie break. |
| `contractOf(team, playerId, year)` | The active contract a team holds on a player in a given year, if any. |
| `createDraftRoom(teams, pool, options)` | Pool and positional supply must support the complete draft; rules never silently shrink. |
| `createHealth(condition?)` | Returns an uninjured player's health at the given condition. |
| `createSeason(year)` | Returns a new season in the preseason for the given year. |
| `createSeries(id, higherSeed, lowerSeed, options)` | Creates a best-of playoff series with its home-field pattern. |
| `currentDraftSlot(room)` | Returns the pick now on the clock, or null when none is left. |
| `dateFixtures(fixtures, options)` | Place each abstract round together on the earliest legal day. |
| `draftOrder(table)` | Classic draft order: the standings inverted, worst team picks first. |
| `draftPlayer(room, team, playerId, expectedSlotId)` | Expected slot ID is required: retrying a command cannot consume the next pick. |
| `editDraftQueue(room, team, ids)` | Replaces a team's draft queue and returns the new room, or the reason it was refused. |
| `emptyBook()` | Returns an empty stat book. |
| `flatMeetingCounts(timesPerPair)` | Every pair meets exactly `timesPerPair` times. |
| `freeAgentPool(league)` | Ids of everyone currently unsigned — the free-agency pool surface. |
| `generateRookieClass(rng, opts)` | A rookie class, best-first (sorted by potential, id-ascending tiebreak, so scouting the class is deterministic even before any rng touch). |
| `groupMeetingCounts(groupOf, sameGroup, differentGroup)` | Division/conference shape: pairs in the same group meet `sameGroup` times, pairs in different groups meet `differentGroup` times. |
| `healthFactor(health, floor?)` | Injury makes a member unavailable; fatigue is a bounded performance factor. |
| `injurePlayer(health, injury)` | Returns health with the given injury set. |
| `isActive(c, year)` | Contract covers years signingYear .. |
| `leagueLeaders(book, stat, n?)` | Top-N by a counting stat, ties broken by id ascending. |
| `lotteryOrder(rng, table, opts?)` | Lottery order: the worst `teams` are drawn weighted-without-replacement for the top picks; everyone below the lottery line keeps worst-first order. |
| `makeDraftPicks(teamIds, year, rounds)` | Every team's full slate of picks for a draft: `rounds` rounds × every team. |
| `mergeSeason(career, season)` | Fold a finished season into career totals. |
| `nextSeriesGame(series)` | Returns the next game of a series, or null once it is won. |
| `payroll(contracts, year)` | Total cap hit of a team's contracts in a given year. |
| `performanceModifier(chemistry, maxSwing?)` | The only place morale touches the sim: one bounded multiplier on player output. |
| `playRound(schedule, state, score, expected?)` | Score all fixtures or none. |
| `recordHolder(career, stat)` | All-time record holder for a stat: the career max, or null on an empty book. |
| `recordSeriesGame(series, expectedGameId, winner)` | Records a result and returns the updated series, or why the result was refused. |
| `releasePlayer(league, teamId, playerId)` | Guaranteed salary remains on the releasing team's books until expiry. |
| `reportWinner(bracket, round, slot, winner)` | Record a result; the winner advances to (round+1, slot>>1). |
| `rescheduleFixture(fixtures, id, day, options)` | Moves one fixture to a new day and returns the new list, or the reason it cannot move. |
| `respondToTrade(offer, league, profile, o?)` | Would the `to` team's CPU accept? |
| `rotateLineup(health, starters, rules)` | Returns new health for a squad, adding workload to starters and resting and recovering everyone else. |
| `roundRobin(teams, options?)` | Circle method: N−1 rounds for even fields, N for odd fields. |
| `scoutPlayer(player, rng, options)` | The engine knows truth; UI and CPU consume their own club's reports. |
| `seasonActionAllowed(state, action, options?)` | Deadline is exclusive: trading closes at that regular-season round. |
| `signContract(league, teamId, playerId, terms, cfg)` | Sign a player (from the free-agent pool or a rookie) to a team. |
| `table(participants, results, opts?)` | Returns the league table sorted by points and tiebreakers. |
| `teamChemistry(state, playerIds, weights?)` | Team chemistry: concave aggregate of roster morale (sqrt of the mean — lifting a miserable locker room pays big, polishing a happy one barely registers). |
| `transferDraftSlot(room, slotId, owner)` | Live-slot ownership is separate from immutable original slot identity. |
| `validateCalendar(fixtures, options)` | Returns the calendar problems, such as blackouts, double bookings and short rest. |
| `validateCapConfig(cfg)` | Throws when the salary cap, minimum salary or maximum contract length is invalid. |
| `validateRoster(members, rules)` | Checks a roster against the rules and returns the issues and position shortfalls. |
| `valuePick(pick, opts?)` | Rough asset value of a pick: early rounds are worth exponentially more. |
| `valuePlayer(player, contract, profile, opts?)` | One player's trade value for a GM persona. |
| `valueTrade(offer, league, profile, opts?)` | Net value of the offer for the team RECEIVING it (they gain `give`, lose `receive`). |

Types: `AwardStanding`, `BracketMatch`, `CalendarIssue`, `CalendarOptions`, `CapConfig`, `Contract`, `CountingStats`, `DatedFixture`, `DraftPick`, `DraftReject`, `DraftResult`, `DraftRoom`, `DraftSelection`, `DraftSlot`, `Fixture`, `GmProfile`, `Injury`, `LeaderEntry`, `LeagueProgress`, `LeagueState`, `LineupSlot`, `LotteryOpts`, `MatchResult`, `MeetingCountFn`, `MoraleEvent`, `MoraleState`, `PlayerHealth`, `Player`, `PlayoffSeries`, `RejectReason`, `Result`, `RookieClassOpts`, `RosterCheck`, `RosterIssue`, `RosterMember`, `RosterRules`, `ScoutingReport`, `SeasonAction`, `SeasonPhase`, `SeasonState`, `SeriesGame`, `StandingRow`, `StatBook`, `TableOpts`, `TableView`, `TeamState`, `Tiebreaker`, `TradeAsset`, `TradeOffer`, `TradeOptions`, `ValuationOpts`

## world

`import { … } from '@xcartridge/world'`

| Export | What it does |
| --- | --- |
| `DEFAULT_SOAK_BUDGET_MS` | Generous default: the gate exists to catch non-termination and pathological slowness (accidental O(n³) in a brain), not to benchmark. |
| `assertSoakTerminates(driver, cycles, opts?)` | Soak gate: N nations × M cycles must finish in bounded time with every nation getting a slot every cycle. |
| `atWar(world, a, b)` | Returns true when two different nations are at war. |
| `class WorldSimError` | Thrown by the soak gate. |
| `createRng(seed)` | Deterministic rng (mulberry32), inlined to keep this package dependency-free. |
| `createWorldDriver(world, opts)` | Creates a driver that runs cycles in which every nation gets one decision slot. |
| `declareFactionPeace(world, a, b)` | Declare peace faction-wise — the mirror of declareFactionWar. |
| `declareFactionWar(world, a, b)` | Declare war faction-wise: every member of `a` ends up at war with every member of `b` (each side a faction id or a lone nation id), both stance maps per pair. |
| `factionOf(world, nationId)` | Which faction a nation belongs to, or null (membership is exclusive). |
| `factionStanceToward(world, factionId, targetId)` | The faction's aggregated stance toward an outsider — deterministic precedence, most-hostile-wins: 'war' if ANY member is at war, 'ally' if ALL are allied, 'nap' if any has a pact, else 'peace'. |
| `factionsAtWar(world, a, b)` | Are two factions at war anywhere across their border? |
| `foundFaction(world, id, founderId)` | Found a faction. |
| `joinFaction(world, factionId, nationId, opts?)` | Membership rules: EXCLUSIVE (one faction per nation; use stance maps for looser cooperation) and the joiner must stand at `requireStance` (default 'ally') with EVERY current member. |
| `leaveFaction(world, nationId)` | Leave (or be expelled from) the faction. |
| `makeNation(id, over?)` | Returns a nation with empty agenda, stances and resources, then your overrides. |
| `makeWorld(nations)` | New world from a roster. |
| `production` | A production queue that spends a budget each turn and returns finished items. |
| `referenceApplier(world, actor, action)` | Apply a reference action to the working world. |
| `referenceBrain(ctx)` | The reference brain: sue for peace when war-weary and broke, prey on the outweighed when rich and aggressive, otherwise harvest. |
| `setStance(world, a, b, stance)` | Symmetric pairwise write — both stance maps, one verb. |
| `stanceBetween(world, a, b)` | Returns one nation's stance toward another, or peace when none is recorded. |
| `storyMap` | Public entry. |
| `warCount(world, id)` | Count wars a nation is currently fighting (test/soak convenience). |

Types: `ActionApplier`, `CycleResult`, `DecisionCtx`, `Emitted`, `FactionChange`, `FactionStanceChange`, `Faction`, `FoundFaction`, `Json`, `NationAction`, `NationBrain`, `Nation`, `ReferenceKind`, `SoakStats`, `Stance`, `WorldDriver`, `WorldEvent`, `WorldState`

## places

`import { … } from '@xcartridge/places'`

| Export | What it does |
| --- | --- |
| `ERAS` | Every era a town can have. |
| `FACTORY_ERAS` | The eras that have factories: as a `setting` of a town, and as a kind of place. |
| `PERSON` | Player sizes for the `fps` module at this scale: about 1.8 m tall, walking at a quick 4 m a second. |
| `PLACE_ARTS` | The ways to draw a place: `art` in a PlaceAsk or a style. |
| `PLACE_KINDS` | Every kind of place that can be behind a door or underground. |
| `PLACE_LIGHTS` | What can light a place instead of its era's lamps: `light` in a PlaceAsk. |
| `PLACE_LOOKS` | What a place can look like instead of its era: `look` in a PlaceAsk. |
| `TILE` | Tile numbers by name. |
| `TOWN_SHAPES` | Every choice of the town options, for a menu or a test that tries them all. |
| `TURN_YAW` | A turn as an angle for the shooter and the 3D view: `yaw: TURN_YAW[spot.turn]`. |
| `beltOf(region)` | The way through a street or an alley: for every column of the map the first row of the way and the first row past it. |
| `buildAt(region, x, y, kind, options?)` | Puts one building on the street or on open land, with its top left corner at x, y, and changes the region to match: walking, sight and what fits beside it. |
| `buildSize(kind, facing?)` | How many squares a kind of building takes, across and down. |
| `builtAt(region, x, y)` | The building that `buildAt` put on a square, or its wreck, in the squares of `region.map`. |
| `canBuildAt(region, x, y, w?, h?)` | True when a building of w by h squares can stand with its corner at x, y: on grass, nearly level, and not on a door or a way down. |
| `canPlaceAt(region, x, y, kind, facing?)` | True when `buildAt` can put this kind here: on level grass, clear of cars and doors, and with a free square in front of its own door. |
| `canSee(map, a, b)` | True when nothing between two squares blocks the view. |
| `checkRegion(region)` | Looks for anything wrong: a door nobody can stand at, a floor with no way on, a thing out of reach. |
| `destroyAt(region, x, y, how?)` | Destroys what stands on a square of the street, and changes the region to match: its map, its doors and its vehicles. |
| `dice(seed)` | The same numbers in the same order for the same seed: `next()` is from 0 to 1, `pick(list)` takes one of a list. |
| `doorBehind(door, player)` | Is the entrance behind the player? |
| `doorOf(region, id)` | The door with this id. |
| `enterPlace(region, doorId)` | Where you stand after going in through a door, or null when it is locked. |
| `entryOf(region, door, level?)` | The way in to a floor: the door for the first one, the stairs for the others. |
| `eventsUsed(region)` | Everything that was taken, opened, found or sprung behind the doors of a region, as short strings for a save. |
| `farSquare(map, from, steps?)` | One roomy square about `steps` steps away, for a boss, a prize or a last stand. |
| `floorAt(map, x, y, z?, radius?)` | How high the floor is for somebody at x, y who stands at height z now: the ground, a step of the stairs to a catwalk, or the catwalk. |
| `groundAt(map, x, y)` | How high the ground is at a point, in squares. |
| `interact(map, at, search?)` | Takes the key or springs the trap on the square where somebody has stepped. |
| `journey(region, from, to, blocked?)` | The shortest way between two squares behind one door, also up to a catwalk and across floors by the stairs. |
| `makeJobs<T>(options)` | A board of contracts, quests or calls. |
| `makeRegion(options?)` | Builds a town, the doors in it, and the ways underground. |
| `makeRound(map, stops, speed?)` | Plans a round for a shopper, a guard or a walker. |
| `mapAt(region, spot)` | The map someone at `spot` is walking on. |
| `nearestTo<T>(list, to)` | The one that is nearest to a point. |
| `nextStep(region, at, to)` | Where to go next on this map to get to `to`: its door, the way out, the stairs, or the goal itself. |
| `openSquares(map, from)` | Every square someone can walk to, as the middles of the squares, the shortest walk first. |
| `placeAt(region, doorId, level?)` | One floor of the place behind a door. |
| `playerStarts(region, at, count?)` | Starts for up to 16 players on the map someone at `at` is on, player 1 first. |
| `reachable(map, x, y, inside?)` | Every square that can be walked to from x, y, as `y * width + x`. |
| `readPlace(json)` | A place from the JSON of the interior builder's editor: one floor, or all of them. |
| `restoreEvents(region, used)` | Puts that back on a region you have just made again from a save. |
| `roundAt(round, seconds)` | Where someone on a round is at a moment. |
| `safeSpot(region, value)` | Checks a spot from a save. |
| `shapeAt(region, corners)` | Moves the ground of open land: each corner of the squares, as [x, y, height], goes to that height, in the units of `groundAt`. |
| `shooterMap(map, things)` | The same map for the `fps` module. |
| `shopRounds(map, keeper, count?)` | Rounds for the customers of a shop: in at the door, along the shelves, to the counter, and out. |
| `shoppersAt(rounds, seconds)` | The customers in the shop at this second. |
| `spread(map, from, count, least?)` | Squares to put foes, guards or prizes on, the nearest to `from` first. |
| `streetRounds(region, count?, skip?)` | Rounds for people on the street, from door to door. |
| `takeExit(region, spot, to)` | Where you stand after taking an exit: back on the street, or beside the matching stairs on another floor. |
| `textMap(map, area?)` | The same map as rows of letters, for turn-based and tile games: `#` blocks sight and steps, `o` is low cover, `=` a fence, bars or a cliff, `~` water, `+` a door, `.` open floor. |
| `thingsIn(region, spot)` | Everyone and everything that matters on a map: doors on the street, and inside the people, foes, loot, chests, stairs and the way out. |
| `updateAt(region, x, y, change)` | Changes the building on a square: how much of it is finished, whose it is, or whether a gate is open. |
| `vault(map, from, dx, dy)` | Where somebody lands who jumps down into a trench or climbs out of it, going the way dx, dy. |
| `vehicleAt(town, x, y)` | The vehicle on a square of the town generator's map, or null when there is none, or only a barrel or a crate. |
| `walkWay(map, from, to)` | The shortest walk between two squares, as points to pass, both ends included. |
| `walkable(map, x, y)` | True when someone can stand on the square at x, y. |
| `walkersAt(rounds, seconds)` | Where the people on the street are at this second. |
| `wallSquares(map, from)` | Squares in front of a wall that faces the room, the shortest walk first: for a notice board, a phone or a lever. |
| `waterAt(map, x, y)` | How deep the water in a trench or on open land is at a point, in squares, and 0 where it is dry. |
| `withPlace(region, extra)` | The same region with one more place in it, for a job, a quest or a dungeon of the day. |

Types: `BuildHow`, `Buildable`, `Building`, `Built`, `Dice`, `Door`, `Era`, `Heart`, `JobSort`, `Job`, `Jobs`, `PlaceArt`, `PlaceAsk`, `PlaceEra`, `PlaceEvent`, `PlaceKind`, `PlaceMap`, `PlaceSize`, `PlaceThing`, `Placed`, `PlayMap`, `RegionOptions`, `Region`, `Round`, `SavedJob`, `Shopper`, `Spot`, `Step`, `Town`, `Turn`, `Vehicle`

## places-view

`import { … } from '@xcartridge/places-view'` · needs `places`

| Export | What it does |
| --- | --- |
| `PLAIN_SURFACES` | Things without a picture of their own. |
| `ROOM_SURFACES` | Surfaces of rooms, caves and dungeons. |
| `STYLES` | Styles to start from. |
| `TOWN_SURFACES` | Surfaces of the street, by the name of their folder in the art. |
| `artOf(style)` | Which looks and surfaces a style needs from the art, on top of what its era has. |
| `checkStyle(style, options?)` | Throws when something in a style has no meaning, and says where. |
| `createEffects(options)` | Shots, sparks, smoke, dust and blood in one draw call, from pictures it paints itself. |
| `createPlaceView(host, options)` | Makes the view inside `host`, an element with a size. |
| `noirParts(options)` | The noir of a style in the words of the drawing code. |
| `roomParts(room, base)` | The same in the words of the drawing code. |
| `roomStyle(style, place)` | What a style says about one place: `all`, then its kind, then the name on its door. |

Types: `EffectOptions`, `Effects`, `Eye`, `FollowOptions`, `NoirInk`, `Paint`, `PlacePlants`, `PlaceQuality`, `PlaceSky`, `PlaceStyle`, `PlaceView`, `RoomStyle`, `SurfaceStyle`, `ViewOptions`

## people

`import { … } from '@xcartridge/people'`

| Export | What it does |
| --- | --- |
| `AIMS` | The move whose first moment is a gun held on its mark. |
| `armyPoses(options)` | The poses every army has. |
| `eraOf(era)` | The library's era for an era of `places`. |
| `loadPeople(options)` | Loads the people of one art folder. |
| `mixOf(m, stride, long?)` | Which moves make up one moment, how much of each, and how far through it is. |
| `movesFor(kind?)` | Which moves a person of this kind needs. |
| `portrait(options)` | Draws somebody on a canvas of your own, for a pack or a shop screen, with the renderer the game has already. |
| `styleOf(era, art?)` | How people are drawn in a place of this era, with this `art` in its style. |

Types: `AnimalAbout`, `AnimalKind`, `ArmyOptions`, `Army`, `CrowdWant`, `FighterWant`, `LiveMove`, `LivePerson`, `PeopleMix`, `PeopleNoir`, `PeopleOptions`, `PeopleQuality`, `PeopleStyle`, `People`, `Stride`, `Want`, `Who`

## people-mainstreet

`import { … } from '@xcartridge/people-mainstreet'`

| Export | What it does |
| --- | --- |
| `mainstreet(__given)` | The cartoon people of Main Street. |

## people-fire

`import { … } from '@xcartridge/people-fire'`

| Export | What it does |
| --- | --- |
| `flames(THREE)` | Gives the class for fire: `const Fire = flames(THREE), fire = new Fire()`, then `scene.add(fire)`. |

Types: `FireLook`, `Fire`

## rts

`import { … } from '@xcartridge/rts'`

| Export | What it does |
| --- | --- |
| `GROUND` | Terrain codes used in the map grid. |
| `HOUSES` | Building footprints, construction costs and capabilities by building kind. |
| `MINDS` | Decision intervals, army targets and tactics for each commander difficulty. |
| `RULES` | Shared battle settings including tick rate, starting forces, resource yields and army limits. |
| `SQUADS` | Training costs, combat stats and movement settings by squad kind. |
| `TECHS` | Four lines of three steps. |
| `away(r, x, y)` | Distance from a point to a rectangle, zero inside or on its edge. |
| `before(id)` | The step that has to come first, if any. |
| `decode(value, land)` | A battle from a save. |
| `encode(s)` | A detached snapshot of a battle, safe to retain as the simulation continues. |
| `finishBattle(s, winner)` | End a scenario once, emitting the same result as a fallen command post. |
| `freeNear(s, land, side, x, y, taken?, wide?)` | The nearest free square to a point, in rings around it. |
| `gridOf(s, land)` | What stands on each square now. |
| `groundwork(s, land, kind, x, y)` | What the ground here asks for first: seconds of work for one squad of engineers, and ore. |
| `gunOf(s, t)` | Weapon with range upgrades applied, or undefined for an unarmed unit or building. |
| `has(s, side, tech)` | Has the side finished researching this technology? |
| `inSight(s, land, side, t)` | Can this side currently see the squad or any cell of the building? |
| `landOf(region, starts, TILE)` | Makes the grid of a battle from `makeRegion({ setting: 'openland', bases: 'large' })`, its first two `playerStarts` and `TILE`. |
| `lineOf(x, y, to)` | The squares of a line from one square to another, along its longer side first. |
| `locked(s, side, kind)` | Why a building cannot be started at all yet, or null. |
| `makeBattle(land, options?)` | A new battle. |
| `menOf(q)` | How many people of a squad still stand. |
| `most(t)` | Maximum hit points for this squad or building. |
| `obey(s, land, options)` | Does what somebody asked, or says why not. |
| `powerOf(s, side)` | ---- What a side has ---- |
| `quoteBuild(s, land, side, kind, x, y, to?)` | Price a building or a line in placement order, skipping blocked or unaffordable sections. |
| `reinforce(s, land, side, kind, x, y)` | Bring a friendly squad onto open ground for a scenario, without counting it as trained. |
| `roomOf(s, side)` | Army capacity and usage, including squads that have started training. |
| `seenBy(s, land, side)` | What one side knows: its own, whoever of the other side is in sight, and the buildings it has seen. |
| `sightOf(s, t)` | Sight radius including optics upgrades and construction progress. |
| `squareOf(land, x, y)` | Return the flat cell index for a map point, clamping points outside the map to the nearest edge. |
| `step(s, land, commands?)` | Moves the battle on by one step of 1 / RULES.hz seconds, after doing what was asked. |
| `thing(s, id)` | Look up a squad or building by ID, returning undefined for zero or a missing ID. |
| `think(s, land, side)` | What the commander of a side wants now. |
| `unfit(s, land, side, kind, x, y)` | Why this building cannot stand with its top left corner here, or null when it can. |
| `unready(s, side, id)` | Why this cannot be looked into now, or null. |
| `untrained(s, side, house, kind)` | Why this cannot be trained there, or null. |
| `wayTo(s, land, side, x, y, to, options?)` | The way for one squad: the squares where it turns, last one at the end. |

Types: `Battle`, `Command`, `Goods`, `Gun`, `Happening`, `HouseKind`, `HouseSpec`, `House`, `Known`, `Land`, `Level`, `Mind`, `Order`, `Rect`, `Side`, `Skin`, `SquadKind`, `SquadSpec`, `Squad`, `TechId`, `TechSpec`

## vehicles

`import { … } from '@xcartridge/vehicles'`

| Export | What it does |
| --- | --- |
| `AIRCRAFT` | Every aircraft there is. |
| `VEHICLES` | Every vehicle there is, with real numbers, in the order of the line above. |
| `along(track, far)` | The point so many squares along the track. |
| `covers(v, x, y, room?)` | True for a point of the map under the vehicle, or within `room` squares of it: for people in its way, and for other vehicles. |
| `destroy(v, ago?)` | Knocks it out: the picture blows it up, throws the turret, and lets it burn for 25 seconds. |
| `downed(a)` | Hit for good: it falls, and is a wreck where it hits the ground. |
| `fire(v)` | Fires, and gives back what flies. |
| `fireAircraft(a)` | Fires the guns, and gives back the round. |
| `fireMissile(v)` | Sends a guided missile from a vehicle that has them: Bradley, BMP-2 and Avenger. |
| `homeShot(s, target, dt, unit?)` | One step of a missile, before you move it: it speeds up and turns after its target, as fast as it can. |
| `loaded(v)` | 0 just after a shot, 1 when the next one is in. |
| `makeAircraft(name, options, field?)` | A new aircraft. |
| `makeTrack(points, options?)` | A track through these points. |
| `makeTrain(kinds, track, options?)` | A train of these, coupled, with its front so many squares along the track: as far as it is long, unless you say more. |
| `makeVehicle(name, options, field?)` | A new vehicle. |
| `onTarget(v, target)` | True when the gun points at it, and can reach it. |
| `release(a, what)` | Lets one rocket or bomb go. |
| `repair(v)` | Whole again, and loaded. |
| `stepAircraft(a, orders, dt, field?)` | One step of the game for one aircraft. |
| `stepTrain(train, track, orders, dt)` | One step for the whole train. |
| `stepVehicle(v, orders, dt, field?)` | One step of the game for one vehicle, such as `dt = 1/60`. |
| `struck(v, from, to)` | How far along the way from one point to another it hits the vehicle, from 0 to 1. |
| `trainLength(kinds, unit?)` | How many squares a train is from end to end. |
| `uncouple(train, from, track)` | Uncouples from this car on, and gives the rear part its own train. |

Types: `AircraftField`, `AircraftKind`, `AircraftName`, `AircraftOrders`, `AircraftShot`, `Aircraft`, `Field`, `Guide`, `Orders`, `Point`, `Shot`, `Track`, `Train`, `VehicleKind`, `VehicleName`, `Vehicle`

## vehicles-view

`import { … } from '@xcartridge/vehicles-view'` · needs `vehicles`

| Export | What it does |
| --- | --- |
| `loadVehicles(options)` | Loads the list of one art folder. |

Types: `AircraftPose`, `Blasts`, `LiveVehicle`, `VehicleNoir`, `VehicleOptions`, `VehicleQuality`, `VehicleStyle`, `Vehicles`

## sprites

`import { … } from '@xcartridge/sprites'`

| Export | What it does |
| --- | --- |
| `Sprites` | Loads sprite sheets. |
| `billboardCrowd(THREE)` | A crowd of sprites for a three.js scene: `scene.add(crowd)`, then `crowd.spawn(sprites, 'walk')` for each. |
| `billboards(THREE)` | Gives the class that stands sprites up in a three.js scene: `new Billboard(sprites, 'walk')`. |

Types: `BillboardCrowd`, `Billboard`, `SpriteActor`, `SpriteData`, `SpriteEvent`, `SpriteListener`, `SpritePicture`, `SpriteSet`

## sprite-maker

`import { … } from '@xcartridge/sprite-maker'` · needs `people`, `sprites`

| Export | What it does |
| --- | --- |
| `makeSheets(people, want, options?)` | Draws somebody from every side. |
| `packPictures(pictures, wide?)` | Puts pictures on one image, each without its empty edges. |
| `photoBooth(options)` | Capture sprites from a three.js scene at a fixed angle for use in a 2D game. |
| `zipSheets(people, sheets, more?)` | One zip: the images, `sprites.json`, lists for Phaser and PixiJS, and how to use them. |

Types: `Area`, `Packed`, `Picture`, `SheetOptions`, `Sheets`

## city

`import { … } from '@xcartridge/city'`

| Export | What it does |
| --- | --- |
| `buildingAt(g, at)` | Returns the building occupying a cell, or undefined. |
| `buildingLoad(b)` | Load one building puts on a service: footprint area, charged once at the anchor. |
| `bulldoze(g, at, defOf, refundPct)` | Bulldozing any tile of a footprint removes the WHOLE building. |
| `canPlace(g, def, at, terrainOk?)` | Whole-footprint validity: all cells in bounds, free of buildings and roads, and terrain-OK, then the adjacency rule. |
| `cityHappiness(g, defs, ratiosFor, w?)` | City happiness 0..100: population-weighted mean of per-tile satisfaction. |
| `clamp01(v)` | Returns the value limited to 0..1. |
| `cloneGrid(g)` | Returns a copy of the grid that can be changed without affecting the original. |
| `computeDemand(s)` | City-wide R/C/I pressure, each -100..100: a base pull, corrected by shortage and surplus ratios, then clamped. |
| `connectedComponents(count, inGraph, neighbors)` | Label every connected component of the graph defined by `inGraph` + `neighbors`. |
| `construct(source, at, order, terrainOk?)` | A preview is a detached candidate. |
| `constructStroke(source, cells, order, terrainOk?)` | Build every tile of a drag or none of it. |
| `defaultMigration` | Default happiness thresholds and rate for migration. |
| `defaultNeedWeights` | Weights sum to 100. |
| `diminishing(ratio)` | Concave satisfaction: ratio 0 → 0, 0.25 → 0.5, 1 → 1. |
| `dragPath(from, to)` | The tiles a drag covers: across, then down. |
| `effectiveCoveragePct(g, result)` | City-wide effective coverage 0..100 for the demand meters: served load over total load. |
| `footprintCells(def, at)` | Every cell of a footprint anchored at `at`, min-corner convention. |
| `frontageDistance(g, dist, lot)` | Distance to the closest reachable road tile touching the footprint, or -1 when no entrance can reach it. |
| `idx(g, c)` | Returns the array index of a cell. |
| `migration(s, demand, tuning?)` | Net migration this tick (positive = arrivals, negative = departures). |
| `newGrid(w, h, terrain?)` | Returns an empty city grid of the given size and optional terrain. |
| `place(g, def, at, terrainOk?)` | Place a building, charging `def.cost` from nothing — treasury is the game's ledger (compose with strategy-core ledger); this returns the new grid and the placed building, or the failure reason unchanged-state. |
| `pressure(happiness, thresholds?)` | Growth or exodus pressure from happiness: >= 60 the city attracts, <= 40 it loses people, between them it holds. |
| `satisfaction(ratios, w?)` | Per-tile satisfaction 0..100: weighted sum of diminishing(need ratio). |
| `serviceCoverage(g, defs, serviceKind, demands?)` | Which buildings of service `kind` (a def with `service` set) serve which buildings, under radius AND capacity. |
| `serviceKinds(catalog)` | All service kinds present in a catalog, so callers can iterate without hardcoding police/fire/school/health. |
| `setRoad(g, at, has)` | Set/clear a road tile. |
| `solvePower(g, defs, conducts?)` | Solve power over the conductor graph. |
| `undoConstruction(current, before, after)` | Refund exactly what a construction spent and keep money earned since. |
| `walkingDistance(g, sources)` | Steps from the nearest source per cell, -1 where no road leads. |

Types: `BuildingDef`, `Building`, `CityGrid`, `Components`, `Construction`, `DemandStats`, `District`, `MigrationTuning`, `NeedRatios`, `NeedWeights`, `PlacementCheck`, `PlacementFailure`, `PowerResult`, `Rci`, `ServiceResult`, `ZoneLetter`

## deck

`import { … } from '@xcartridge/deck'`

| Export | What it does |
| --- | --- |
| `discardHand(state)` | End of turn: the whole hand goes to the discard pile. |
| `draw(state, n, rng, opts?)` | Draw up to n cards (top = END of draw array). |
| `gainEnergy(state, n)` | Gain (or, negative n, lose — floored at 0) energy. |
| `play(state, cardId, cost, opts?)` | Play a card from hand: spend energy, route it to discard (default) or exhaust. |
| `startCombat(deck, energy, rng)` | A fresh fight: the whole deck shuffled into the draw pile. |
| `validateDeck(cards, rules)` | Checks deck size and copy limits and returns whether it is valid along with any errors. |

Types: `DeckRules`, `DeckState`, `DeckValidation`

## waves

`import { … } from '@xcartridge/waves'`

| Export | What it does |
| --- | --- |
| `applyWavePlan(state, plan)` | Apply a wave plan to a `DirectorState`, returning the next state. |
| `createDirector(opts)` | Returns the initial wave director state and a tick function that plans the next wave or returns null. |
| `pickWave(state, defense, now, threatsById, specialistProbability, rng)` | Pick a wave plan. |
| `setPortent(state, threatId)` | Set a portent on a director state — used to telegraph an introduction one wave ahead. |

Types: `Axis`, `CreateDirectorOpts`, `DefenseSnapshot`, `DirectorState`, `ThreatKind`, `WavePlan`, `WaveSpec`

## logistics

`import { … } from '@xcartridge/logistics'` · needs `economy`

| Export | What it does |
| --- | --- |
| `borders<T>(land, ownerOf, options?)` | The lines between two owners, for a pen: each once, and none between two towns of the same owner. |
| `callOff<T>(errands, purse, errand)` | Calls one off and gives back what it cost. |
| `canPay(purse, cost)` | True when the purse has all of it. |
| `commission<T>(errands, purse, order, cost, time)` | Pays for an order and sends it on its way. |
| `convoy` | Units that either carry dependents or fight, never both. |
| `dispatchFleet(routes, models, assignments, period)` | Dispatch order determines priority. |
| `lands(towns, box)` | The land of each town, as its corners in order, inside a box. |
| `makeRoads(towns, links, far?)` | `links` are pairs of towns. |
| `passTime<T>(errands, purse, time, options?)` | Time goes by. |
| `quoteRoute(r, v, count, period)` | Quote each leg in integer periods and minor currency units. |
| `route(roads, from, to)` | The towns on the shortest way, without the first one. |
| `sendTo(roads, t, goal)` | Sends it somewhere, also while it is on the road: then it goes on or turns round, whichever is shorter, from the very spot where it is. |
| `travel(roads, t, far)` | Goes so far along its way, and gives back the towns it came to. |
| `traveller(at)` | Somebody in a town. |
| `wayLeft(roads, t)` | How far it still has to go. |
| `whereIs(options, t)` | Where it is on the map. |

Types: `Assignment`, `Corner`, `Errand`, `Roads`, `Route`, `Stock`, `Town`, `Traveller`, `Vehicle`
