# Management games

Use the `calendar` scheduler. The player makes decisions, then days, weeks or
months pass.

## The calendar

- `decide(type, args)` runs your rules with one command. No period passes. It
  works while paused. It returns false if `legal` refuses.
- `schedule(n)` adds periods to a backlog. `drain(limit, budgetMs)` runs them.
  Call it each frame until `backlog` is 0.
- A passing period calls `step` with an empty command list. Charge daily costs
  only then.
- `forecast(n, choice)` runs your real rules on a copy and returns the
  projected view, or `null` if the choice is illegal.

```js
import { createRuntime } from '@xcartridge/runtime'
import { accrue } from '@xcartridge/economy'

const manifest = { id: 'stalls', version: '1.0.0', saveVersion: 1, scheduler: 'calendar',
  renderer: 'dom', offline: false, budgets: { initialJsKB: 100, maxDpr: 2 } }
const rules = {
  init: () => ({ day: 0, cash: 100, rent: 0 }),
  legal: (state, command) => command.type === 'lease' && state.cash >= 40,
  step(state, commands) {
    if (commands.length) return { ...state, cash: state.cash - 40, rent: state.rent + 70 }
    return { ...state, day: state.day + 1, cash: state.cash + accrue(state.rent, 7, state.day % 7) }
  },
  project: state => state, encode: state => state, decode: state => state,
}
const game = createRuntime(manifest, rules, 1)

console.log(game.forecast(7, { type: 'lease' }).cash, game.view().cash) // => 130 100
console.log(game.decide('lease'), game.view().day) // => true 0
game.schedule(7)
while (game.backlog) game.drain(3)
console.log(game.view().day, game.view().cash) // => 7 130
```

`forecast` includes seeded luck and hidden rival moves, because it runs the real
rules. Add `conceal(draft)` to your game module to remove secrets from the copy, such
as a rival's planned bluff. The real days still use them. A forecast costs
as much as the days it simulates, so call it when a choice changes, not every
frame.

`drain(3, 8)` runs at most three periods and also stops after about 8 ms. The
backlog is part of the save. `decide` and `forecast` throw if commands are
already queued. To stop at a report halfway through, call `drain(1)` in a loop.

## Money

Use integers in your smallest unit. `accrue(total, periods, index)` splits a
weekly or monthly amount by day with no rounding loss. End a lease early and the
later shares simply stop. `settlePeriod(cash, capacity, demand, price,
expenses)` reports sold, idle and unmet. `commitQuote` prices a purchase again
when the player accepts it, so a stale price cannot be paid.

```js
import { commitQuote, settlePeriod, accrue } from '@xcartridge/economy'

console.log([0, 1, 2].map(day => accrue(100, 3, day)).join()) // => 33,33,34
console.log(settlePeriod(50, 10, 7, 6, 12).cash) // => 80

const price = () => ({ id: 'boat', revision: 0, cost: 40, recurring: 2 })
const account = { revision: 0, cash: 60, assets: { boats: 1 } }
const bought = commitQuote(account, price(), price, assets => { assets.boats++; return true })
console.log(bought.ok, bought.account.cash, bought.account.assets.boats) // => true 20 2
console.log(commitQuote(account, { ...price(), cost: 30 }, price, () => true).reason) // => changed
```

## Routes and fleets

`logistics.dispatchFleet(routes, models, assignments, period)` settles vehicles
in order. A second vehicle on a route sees only the demand left by the first.
Idle vehicles still pay upkeep. Use the same call for the preview and the
result.

```js
import { dispatchFleet } from '@xcartridge/logistics'

const routes = [{ distance: 6, demand: 5, fare: 4, handling: 2 }]
const trucks = [{ capacity: 3, speed: 3, runningCost: 3, upkeep: 4 }]
const month = dispatchFleet(routes, trucks, [{ line: 0, model: 0 }, { line: 0, model: 0 }], 16)
console.log(month.profit, month.remaining[0]) // => 6 0
console.log(month.vehicles.map(v => v.sold).join()) // => 5,0
```

## A map of towns

`logistics` also moves armies, envoys and caravans along the roads between towns. A traveller is plain data for a save.

```js
import { borders, lands, makeRoads, sendTo, travel, traveller, wayLeft, whereIs } from '@xcartridge/logistics'

const towns = [{ x: 0, y: 0 }, { x: 10, y: 0 }, { x: 20, y: 0 }, { x: 10, y: 10 }]
const roads = makeRoads(towns, [[0, 1], [1, 2], [1, 3]])
const army = traveller(0), perDay = 4
sendTo(roads, army, 2)
console.log(Math.ceil(wayLeft(roads, army) / perDay)) // => 5
console.log(travel(roads, army, perDay).length, whereIs(roads, army).x) // => 0 4
sendTo(roads, army, 0) // new orders on the road: it turns round where it is
console.log(wayLeft(roads, army)) // => 4

const land = lands(towns, { x: -5, y: -5, w: 30, h: 20 })
console.log(borders(land, town => town < 2 ? 'red' : 'blue').length) // => 3
```

`travel` gives back the towns it came to, so that is where you look for a fight. `sendTo` is false when no road leads there. When a road is cut,
make the roads again without it: whoever was going that way takes another one, or stops in the last town. `lands` gives each town
the land that is nearest to it, and `borders` the lines where the owner changes. Work out the land once, and the borders when a town changes hands.

## Orders that take time

An envoy, a building or a shipment is paid for now and takes effect later. `commission` takes the price at once, so nobody spends it twice. On
arrival `valid` asks whether the order still makes sense. If not, all of the price comes back. If it does, `apply` is where your game carries it
out. The next order is only asked after that, so two that arrive together cannot both take the same plot.

```js
import { callOff, commission, passTime } from '@xcartridge/logistics'

const errands = [], purse = { food: 30 }
const envoy = commission(errands, purse, { kind: 'treaty', town: 4 }, { food: 20 }, 15)
console.log(purse.food, commission(errands, purse, { kind: 'mill' }, { food: 20 }, 5)) // => 10 null
const cut = { stalled: order => order.town === 4, valid: () => true }
passTime(errands, purse, 10, cut)
console.log(envoy.left) // => 15
console.log(passTime(errands, purse, 15, { valid: order => order.town !== 4 }).refused.length, purse.food) // => 1 30
console.log(callOff(errands, purse, envoy)) // => false
```

Let orders that make a side grow take time. When they work while the game is paused, a player can take the whole map without the clock moving.

## Building a town

`city` works on a square grid. `construct` places one road tile or building and
charges for it. A refusal returns the old grid and cash. `dragPath` gives the
tiles of a drag, `constructStroke` builds all of them or none, and
`undoConstruction` refunds exactly that stroke.

```js
import { newGrid, construct, constructStroke, dragPath, walkingDistance } from '@xcartridge/city'

let town = { grid: newGrid(5, 5), cash: 20 }
const road = { type: 'road', cost: 1 }
const stroke = constructStroke(town, dragPath({ x: 0, y: 2 }, { x: 4, y: 2 }), road)
console.log(stroke.ok, stroke.cost) // => true 5
town = stroke.state

const mill = { kind: 'mill', w: 2, h: 1, cost: 6, touchRoad: true }
const built = construct(town, { x: 0, y: 1 }, { type: 'building', def: mill })
console.log(built.ok, built.state.cash) // => true 9
console.log(construct(built.state, { x: 3, y: 4 }, { type: 'building', def: mill }).reason) // => no-road-access
console.log(walkingDistance(built.state.grid, [{ x: 0, y: 2 }])[14]) // => 4
```

The package also has power and service coverage (`solvePower`,
`serviceCoverage`), demand, happiness and migration functions. See the
[API reference](api.md#city).

## Rival powers

`world` runs many nations in a fixed order each cycle. You give a brain that
picks an action and an applier that carries it out. It also has factions,
stances and a build queue (`production`).

```js
import { makeNation, makeWorld, createWorldDriver } from '@xcartridge/world'

const world = makeWorld([makeNation('north', { resources: { grain: 0 } }), makeNation('south', { resources: { grain: 0 } })])
const driver = createWorldDriver(world, {
  brains: () => ({ kind: 'farm' }),
  apply: (draft, actor) => { draft.nations[actor].resources.grain += 2 },
})
const after = driver.runCycles(3).world
console.log(after.cycle, after.nations.north.resources.grain) // => 3 6
```

## Restore points

Long games deserve them. Open the slot with `{ keep: 3, every: 10 }`. See
[Saving](saving.md#restore-points-and-recovery).

## Samples

`transport-tycoon`, `city-builder`, `grand-strategy` and `management`. See
[Samples](samples.md).
