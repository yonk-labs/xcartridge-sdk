# Sports and cards

## Seasons

`sports` has schedules, standings, brackets, health, contracts, drafts, trades
and morale. Your game owns the scoring model and its random numbers.
`playRound` scores every fixture of the current round or none of them.

```js
import { roundRobin, playRound, table } from '@xcartridge/sports'

const teams = ['gulls', 'otters', 'moles', 'larks']
const schedule = roundRobin(teams)
let season = { round: 0, results: [] }
const score = match => ({ homeScore: match.home === 'gulls' ? 2 : 1, awayScore: match.away === 'gulls' ? 2 : 0 })

const next = playRound(schedule, season, score, 0)
console.log(next.round, next.played.length) // => 1 2
console.log(playRound(schedule, next, score, 0)) // => null
console.log(table(teams, next.results)[0].points) // => 3
```

Pass the round the player sees as the expected round, so a double tap does not
play two. Keep side effects out of the score function until the round succeeds.
Standings default to 3 points for a win and 1 for a draw.

## Fitness and playoffs

`rotateLineup` tires the starters and rests everyone else. An injured player
cannot start.

```js
import { createHealth, rotateLineup, healthFactor, buildBracket, reportWinner, championOf } from '@xcartridge/sports'

const squad = [createHealth(), createHealth(60)]
const after = rotateLineup(squad, [0], { minutes: 40, fatiguePerMinute: 0.5, restDays: 2, recoveryPerDay: 10 })
console.log(after[0].condition, after[1].condition, healthFactor(after[0])) // => 80 80 0.94

let cup = buildBracket(['gulls', 'otters'])
cup = reportWinner(cup, 0, 0, 'otters')
console.log(championOf(cup)) // => otters
```

Other parts: `createDraftRoom` and `draftPlayer`, `signContract` with a salary
cap, `respondToTrade`, `applyMoraleEvent` and `teamChemistry`, scouting and
season stats. See the [API reference](api.md#sports).

## Card games

`deck` moves card IDs between draw, hand, discard and exhaust piles and tracks
energy. It does not know what a card does. All functions return a new state.

```js
import { startCombat, draw, play, discardHand, validateDeck } from '@xcartridge/deck'
import { makeRng } from '@xcartridge/runtime'

const rng = makeRng(11)
const cards = ['strike', 'strike', 'strike', 'brace', 'brace']
let fight = startCombat(cards, 3, rng)
fight = draw(fight, 3, rng)
const card = fight.hand[0]
fight = play(fight, card, 1)
console.log(fight.hand.length, fight.discard.length, fight.energy) // => 2 1 2
console.log(play(fight, fight.hand[0], 9)) // => null

fight = draw(discardHand(fight), 5, rng)
console.log(fight.hand.length) // => 5
console.log(validateDeck(cards, { maxCopies: 2 }).errors[0]) // => 3 copies of "strike", max is 2
```

When the draw pile runs out, the discard pile is shuffled back in. Save the pile
state and the rng state together.

## Daily and weekly events

`liveops.rotation(pool, now)` picks the entry for the current week (Monday 00:00
UTC). `standings` keeps each player's best score. These run on the device and
trust what you give them. Verify scores yourself before you rank them.

```js
import { rotation, standings } from '@xcartridge/liveops'

const week = rotation(['mud', 'snow'], Date.UTC(2027, 0, 6))
console.log(new Date(week.start).getUTCDay(), week.end - week.start) // => 1 604800000
const top = standings([{ player: 'ann', score: 10 }, { player: 'bo', score: 30 }, { player: 'ann', score: 40 }])
console.log(top.map(r => r.player + ':' + r.score).join()) // => ann:40,bo:30
```

Keep the `id` of the event a run started in until the run ends.

## Samples

`sports-sim` and `deck-builder`. See [Samples](samples.md).
