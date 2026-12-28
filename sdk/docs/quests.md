# Quests and story maps

Story quests as plain data: straight lines, branches, leads in any order, several ways to finish a step,
and maps that change as the story does. For simple goals such as "win 3 fights", see
[RPG and progression](rpg-and-progression.md#loot-and-quests).

A coding agent can follow `npx xcartridge guide quests`, which covers design as well as code. In a game made with
`new`, import from `./sdk.js`: `import { quests, world, combat } from './sdk.js'`. If one is missing, make the
file again with `npx xcartridge bundle sdk.js <every part you use>`.

## A quest

A quest is a list of steps. `chain` joins them in order.

```js
import { advanceQuests, chain, emptyQuestLog, finishStep, openSteps } from '@xcartridge/quests'

const quests = [{ id: 'hearth', title: 'The cold hearth', auto: true, steps: chain([
  { id: 'ask', title: 'Ask at the inn', at: 'village/hesk' },
  { id: 'rats', title: 'Clear the cellar', at: 'cellar/rats', when: { flag: 'rats-beaten' } },
  { id: 'light', title: 'Light the hearth', at: 'cellar/hearth', sets: ['warm'], reward: { gold: 20 } },
]) }]

let { log } = advanceQuests(quests, emptyQuestLog())           // `auto` quests start here
console.log(openSteps(quests, log)[0].step.title)              // => Ask at the inn

log = finishStep(quests, log, 'hearth', 'ask').log             // the player did it
;({ log } = advanceQuests(quests, log, { flags: ['rats-beaten'] })) // the game says a fight was won
const last = finishStep(quests, log, 'hearth', 'light')
console.log(last.event.rewards[0].gold, last.event.end)        // => 20 done
```

- **`finishStep`** is for what the player does. It returns `{ ok: false, reason }` when the step is not open
  or something is missing.
- **`advanceQuests`** finishes every step whose `when` is true and starts `auto` quests. Call it after
  each change in your game, with your own flags and numbers. A step counts even if its `when` became
  true long before the step opened.
- **Rewards** come back once, in the event. Your game applies them.

## Rules

`needs` and `when` take a rule. The same rules work on quests, steps, choices, map things and floor patches.

| Rule | True when |
|---|---|
| `{ flag: 'warm' }` | the flag is set |
| `{ metric: 'day', gte: 5 }` | the number is 5 or more. Also `lte` and `eq` |
| `{ all: [a, b] }`, `{ any: [a, b] }` | every one, or at least one, is true |
| `{ not: a }` | `a` is not true |

## Branches

A step with `choices` waits for an answer. A choice can lead somewhere else, set flags, give quest items,
or end the quest.

```js
import { emptyQuestLog, finishStep, questFacts, startQuest } from '@xcartridge/quests'

const quests = [{ id: 'thief', title: 'The honest thief', steps: [
  { id: 'catch', title: 'Talk to the thief', choices: [
    { id: 'hand-over', label: 'Take him to the watch', next: ['watch'] },
    { id: 'let-go', label: 'Let him go', sets: ['thief-free'], end: 'spared' },
    { id: 'guess', label: 'You stole the bell', reply: 'A bell? Where would I put a bell?', retry: true },
  ] },
  { id: 'watch', title: 'Walk him to the gate', end: 'jailed' },
] }]
let log = startQuest(quests, emptyQuestLog(), 'thief')
console.log(finishStep(quests, log, 'thief', 'catch', 'guess').reply) // => A bell? Where would I put a bell?
log = finishStep(quests, log, 'thief', 'catch', 'let-go').log
console.log(log.ended.thief)                                          // => spared
console.log(questFacts(quests, log).flags.includes('thief-free'))     // => true
```

| You want | Write |
|---|---|
| Leads in any order that join | `next: ['a', 'b', 'c']`, then a step with `after: ['a', 'b', 'c']` |
| Two ways past one step | two choices with `when`: whichever comes true first is taken |
| A deadline | one choice with `when: { metric: 'day', gte: 5 }, end: 'too-late'` |
| A key or evidence | `gives: { key: 1 }`, later `takes: { key: 1 }` |
| A side job after chapter 1 | `needs: { flag: 'quest:chapter-1' }` on the quest |
| Something that only follows one ending | `needs: { flag: 'quest:thief:spared' }` |

`questFacts` gives rules everything they can ask about: your flags and numbers, flags set by quests,
`item:<id>`, `started:<quest>`, `quest:<quest>` and `quest:<quest>:<end>`. Use it for prices and dialogue too:
keep lines as `{ who, text, needs }` and show those whose rule is true with `unmet(line.needs, facts).length === 0`.

For a journal, `doneSteps(quest, log)` lists what was done and answered, and `openSteps` what is open. (`journal`
is for counting goals, not for these quests.)

## Saving

Save the log as it is and read it back with `readQuestLog`, which throws on anything else. It holds only
the path: which steps, which answers. Everything else is worked out again, so you can add steps, items
and rewards to a quest that players have already started. Never rename or remove a step or choice id
that shipped. `stuckQuests` lists quests in a save that no longer have an open step.

## Finding a trap before a player does

`checkQuests` walks every route. Here the key is only on one side of a fork:

```js
import { checkQuests } from '@xcartridge/quests'

const quests = [{ id: 'vault', title: 'The vault', auto: true, steps: [
  { id: 'ask', title: 'Ask for help', choices: [
    { id: 'nicely', next: ['open'], gives: { key: 1 } },
    { id: 'rudely', next: ['open'] },
  ] },
  { id: 'open', title: 'Open it', takes: { key: 1 }, end: 'done' },
] }]
const report = checkQuests(quests, { facts: [] })
console.log(report.ok, report.problems[0].code, report.problems[0].route.join(' > ')) // => false trap ask:rudely
```

List the flags and numbers your own game sets in `facts`. Then a misspelled name is an error, not a fight
that might happen. Add `places` to check every `at`. A step that leans on another quest gets a warning when one of that
quest's endings makes it impossible. `questChart(quest)` returns a Mermaid chart.

## Maps that change with the story

`storyMap` in `world` holds tile maps as rows of letters, with things on them. A thing or a patch of floor
can have `needs`, the same rule quests use. Nothing about the change is saved. Pass `questFacts(...)` to every function below.

| Field | On | Means |
|---|---|---|
| `walls` | map | the letters nobody can walk on |
| `id`, `kind`, `x`, `y` | thing | its name on this map, your own word for what it is, and its tile |
| `solid: true` | thing | blocks the way; the player uses it from the tile beside it |
| `clears: true` | thing | the player can remove it, such as a foe. `checkPlaces` looks past it |
| `to: { map: 'cellar', at: 'up' }` | thing | leads to the thing `up` on the map `cellar`. Give that one a `to` back |
| `patches: [{ x, y, rows, needs }]` | map | rows laid over the map from `x`, `y` while the rule is true. A space changes nothing |

```js
import { storyMap } from '@xcartridge/world'
import { chain } from '@xcartridge/quests'

const village = { id: 'village', walls: '#', rows: ['#######', '#..#..#', '#######'],
  things: [
    { id: 'hesk', kind: 'person', x: 1, y: 1, solid: true },
    { id: 'smith', kind: 'person', x: 5, y: 1, solid: true, needs: { flag: 'warm' } },
  ],
  patches: [{ x: 3, y: 1, rows: ['.'], needs: { flag: 'warm' } }] }
const now = { flags: ['warm'] }
console.log(storyMap.thingsNow(village, {}).length, storyMap.thingsNow(village, now).length) // => 1 2
console.log(storyMap.routeTo(village, now, { x: 2, y: 1 }, { x: 5, y: 1 }).length)           // => 2

const world = { maps: [village], start: { map: 'village', x: 2, y: 1 } }
const quests = [{ id: 'q', title: 'Q', auto: true, steps: chain([
  { id: 'meet', title: 'Meet the smith', at: 'village/smith' }, { id: 'tell', title: 'Tell Hesk', at: 'village/hesk', sets: ['warm'] }]) }]
console.log(storyMap.checkPlaces(world, quests, {}, { facts: [] })[0].message) // => village/smith is not there yet
```

`checkPlaces` plays the story on paper and looks at the maps at each step: is the thing the step points to
there, and can the player walk to it? With `facts`, the flags and numbers your game sets, it also names a map
rule that nothing can make true, which is usually a spelling mistake.

It takes quests in the order you list them and plays many times, each time giving the answers it gave least. It does
not try every mix of answers or every order of side jobs, so keep a scripted player in your tests.
`routeTo` walks one map. To go further, walk to the thing with `to`, move the player there, and ask again.

## Party fights

`party` in `combat` runs turn-based fights. Every foe's plan is known before the player acts, and
`preview` returns the numbers `act` will use.

```js
import { party } from '@xcartridge/combat'

const rules = {
  skills: { strike: { target: 'foe', damage: 1, kind: 'blade' }, flame: { target: 'foe', damage: 1, stat: 'power', kind: 'fire', cost: 2 } },
  statuses: [],
  foes: { rat: { moves: [{ skill: 'strike' }] } },
}
const stats = { maxHp: 40, maxFocus: 4, attack: 10, power: 20, defense: 10, speed: 10 }
const hero = party.makeFighter({ id: 'you', side: 'hero', kind: 'mage', stats, skills: ['strike', 'flame'] })
const rat = party.makeFighter({ id: 'rat', side: 'foe', kind: 'rat', stats: { ...stats, speed: 5 }, skills: ['strike'], weak: ['fire'], maxStagger: 2 })
const rng = () => 0.5 // use your runtime's rng
let { battle } = party.startBattle(rules, [hero, rat], rng)

console.log(party.foePlans(rules, battle)[0].effects[0].damage)            // => 5
console.log(party.preview(rules, battle, 'you', 'flame', 'rat')[0].damage) // => 20
;({ battle } = party.act(rules, battle, { skill: 'flame', target: 'rat' }, rng))
console.log(battle.fighters[1].hp, party.upNow(battle).id)                 // => 20 rat
;({ battle } = party.act(rules, battle, undefined, rng))                   // the rat does what it planned
console.log(battle.fighters[0].hp)                                         // => 35
```

- Hitting a foe where it is `weak` does half again as much and fills its stagger bar. A full bar costs it a turn.
- `skillBlocked` says why a button is grey. `{ pass: true }` ends a turn without a skill: offer it, or a hero with
  nothing to use is stuck. `canAct` checks a command before you accept it.
- Boss phases, taunts, wards, burns, stuns and raising the fallen are data too. See `BattleRules`.
- `readBattle` refuses a saved fight that these rules could not have made.
