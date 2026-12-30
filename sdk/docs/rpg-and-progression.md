# RPG and progression

These packages keep items, skills, loot and quests as plain data. Keep all of it
in one save so a reward and its record commit together. See
[Saving](saving.md#pay-a-reward-once).

## Items

`inventory.transact(rules, inventory, action, expectedRevision)` returns a new
inventory, or `ok: false` with a reason and the original. Actions are `grant`,
`buy`, `craft`, `store`, `withdraw`, `sell`, `salvage`, `equip`, `unequip`,
`upgrade`, `repair`, `lock`, `unlock`, `attach`, `detach` and `wear`.

```js
import { emptyInventory, transact, fitLoadout } from '@xcartridge/inventory'

const rules = {
  capacity: 8,
  catalog: {
    ore: { name: 'Ore', stack: 20 },
    blade: { name: 'Blade', slots: ['hand'], recipe: { ore: 3 } },
  },
}
let bag = transact(rules, emptyInventory(), { type: 'grant', key: 'ore', count: 5 }).state
bag = transact(rules, bag, { type: 'craft', key: 'blade' }).state
console.log(bag.items.map(i => i.key + ' x' + i.count).join(', ')) // => ore x2, blade x1

const fit = fitLoadout(rules, bag, { hand: 'blade' }, bag.revision)
console.log(fit.ok, fit.state.items[1].slot) // => true hand
console.log(transact(rules, bag, { type: 'craft', key: 'blade' }).reason) // => Missing ingredient
```

- Only your own reward code should `grant`. Overflow from a grant goes to the
  vault. If your game has no vault screen, set `vaultCapacity: 0`.
- Purchases, crafting and withdrawals must fit directly.
- Crafting never uses an upgraded or locked item. Locked items cannot be sold or
  salvaged. Lock anything the player has promised to someone.
- Pass the revision the player saw, so a double tap cannot act twice.
- A broken item stays in its slot until removed. Leave its bonuses out in your
  rules.
- `transactBatch` applies several actions or none. Check `ok` before you settle
  any outside price.
- `fitLoadout` applies a saved preset. Slots you omit stay. `null` empties a
  slot. Check weight or power limits on the result before you keep it.

## Pack, storage, shops and crafting screens

`itemScreen` draws them, in the way players know: the character with what they wear, the pack as a grid, icons, and a card that compares
a thing with what is worn. Players drag with a mouse or a finger, or choose a thing and press a button. A keyboard and a gamepad work too.

```js no-run
import { cannotFor, iconAt, itemScreen, stepsFor, thingsIn } from '@xcartridge/rpg-ui'
import { transactBatch } from '@xcartridge/inventory'

const icon = iconAt('./art/icons/')
const about = item => ({ icon: icon(item.key), text: WORDS[item.key], stats: STATS[item.key] })
const screen = itemScreen(document.querySelector('#pack'), {
  skin: 'wood',
  cannot: wish => cannotFor(rules, state, wish),
  ask(wish) {
    const done = transactBatch(rules, state, stepsFor(state, wish))
    if (done.ok) state = done.state
    draw()
  },
  close: () => game.resume(),
})
function draw() {
  screen.draw({ title: 'Your pack', money: '$' + state.cash, panes: [
    { id: 'hero', type: 'hero', name: 'Mara', art: portraitCanvas, places: [{ id: 'hand', name: 'Hand', thing: worn('hand') }] },
    { id: 'bag', type: 'grid', name: 'Pack', size: 20, things: thingsIn(rules, state, 'bag', about) },
    { id: 'vault', type: 'grid', name: 'Chest at home', size: 30, things: thingsIn(rules, state, 'vault', about) },
  ] })
}
```

A screen is a list of panes. These are the usual ones:

| Screen | Panes |
| --- | --- |
| Pack | `hero`, `grid` |
| Storage at home | `hero`, `grid`, `grid` |
| Shop with a counter | `grid` with the id `shop`, `grid` |
| Shop with large cards | `rack` with the id `shop` |
| Shop with tabs, and your character trying things | `catalog` with the id `shop`, `hero` |
| Talents or skills of a hero | `hero`, and a `catalog` whose things have `uses: [{ id: 'learn', label: 'Learn' }]` while they can be learned |
| Crafting from a list | `recipes`, `grid` |
| Crafting by trying | `bench`, `grid` |

- **The screen changes nothing.** `cannot` says why something is not allowed, or null. `ask` gets what the player wants.
- **Three ids have a meaning:** `bag`, `vault` and `shop`. They decide the words, such as Store, Take, Buy and Sell.
- **Without an `inventory`,** hand over plain lists and read the wish yourself: `{ thing, from, to, place, do }`. Dry Creek does this in `goods.js`.
- **The skins** are `wood`, `steel` and `ink`. Each is a few CSS variables, such as `--back`, `--main` and `--round`, that you can set on `.items`.
- **The character** is any element. For a live 3D one, use `portrait` from [people](people.md).
- **Icons:** 96 come with the SDK, in one style. `npx xcartridge item-art ./art/icons sword,tonic,iron` copies the ones you name.

## Skills and levels

```js
import { grantXp, skillTree } from '@xcartridge/progression'

const gain = grantXp({ xp: 0, level: 0 }, 120, [50, 100, 200])
const hero = gain.state
console.log(hero.level, gain.leveledUp) // => 2 true

const tree = skillTree([
  { id: 'dash', mods: [], cost: 1 },
  { id: 'blink', mods: [], cost: 2, requires: ['dash'] },
])
let pilot = { owner: 'pilot', level: hero.level, earned: 3, taken: [] }
console.log(tree.learn(pilot, 'blink')) // => null
pilot = tree.learn(pilot, 'dash')
console.log(tree.available(pilot).join(), tree.points(pilot)) // => blink 2
console.log(tree.points(tree.respec(pilot))) // => 3
```

`progression` also has `choice`, `reroll` and `select` for saved level-up offers,
`milestoneShop` for unlocks tied to progress, `experiments` and `mastery` for
combat discoveries, and `riskLadder` for cash-out-or-continue runs.

```js
import { riskLadder } from '@xcartridge/progression'

const ladder = riskLadder([30, 60, 120])
let run = ladder.start()
run = ladder.step(run, run.cleared, 'win').run
console.log(run.pot, run.phase) // => 30 deciding
const banked = ladder.step(run, run.cleared, 'bank')
console.log(banked.payout, banked.run.phase) // => 30 banked
console.log(ladder.step(banked.run, 0, 'win')) // => null
```

Store the returned run and the payout in one revision.

## Stats

`characters.derive(base, sources, caps, prior)` applies class, skill and gear
modifiers in order, caps them, and keeps the same share of health. Modifier
operations are `set`, `add`, `mul` and `max`.

```js
import { derive } from '@xcartridge/characters'

const out = derive({ maxHp: 100, power: 10 },
  [{ source: 'helm', mods: [{ stat: 'maxHp', op: 'add', value: 50 }] },
   { source: 'rage', mods: [{ stat: 'power', op: 'mul', value: 3 }] }],
  { power: 25 }, { hp: 50, maxHp: 100 })
console.log(out.stats.maxHp, out.stats.power, out.hp) // => 150 25 75
```

`characters` also offers build choices with `offerChoices`, set bonuses and tag
counts. `equipment` has slots, mounts and crafting of parts. `combat` has
abilities with cooldowns, status effects and damage.

## Loot and quests

`loot.recover(history, pool, interval, draw)` picks an item with a guarantee: by
the `interval`-th try a rare one is forced, and unique items do not repeat.
`draw` is a number from 0 up to 1 from your rng. Save the returned history only
when the player really receives the item.

```js
import { recover } from '@xcartridge/loot'
import { journal, finish } from '@xcartridge/quests'

const pool = [{ id: 'coin', rare: false }, { id: 'crown', rare: true, unique: true }]
const drop = recover({ misses: 2, unique: [] }, pool, 3, 0.1)
console.log(drop.item.id, drop.state.unique.join()) // => crown crown

const quests = [{ id: 'rats', label: 'Clear the cellar',
  goal: { kind: 'counter', counterKey: 'rats', target: 3 }, reward: { resources: { gold: 5 } } }]
const context = { counters: { rats: 3 } }
let log = { claimedIds: [] }
console.log(journal(quests, context, log).pinned) // => rats
const done = finish(quests, context, log, 'rats')
console.log(done.reward.resources.gold, finish(quests, context, done.state, 'rats')) // => 5 null
```

This is for goals you can count. For stories with steps and branches, see [Quests and story maps](quests.md).

Quests can list `after` (prerequisites) and `exclusiveGroup` (branches). Your
game counts the events and applies the reward.

`loot` also has a weighted roller with rarity tiers and random affixes
(`makeLootRoller`). `rpg-ui` renders keyed panels that keep keyboard focus and
shows stat differences with `compareStats`.

## Onboarding and awards

`onboarding.guide(steps)` tracks which lessons the player has done.
`achievements(defs)` reports newly earned IDs. Give an award `eligible: state =>
false` in free play to show its progress without handing it out.

## Samples

`rpg` (items, skills, quests) and `deck-builder`. See [Samples](samples.md).
