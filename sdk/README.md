# Xcartridge SDK

Browser game building blocks in TypeScript: a deterministic runtime, safe saves,
input, sound, and packages for puzzle, management, RPG, action and sports games.
You bring the drawing and the rules.

Each package is an ES module named `@xcartridge/<name>`, with type
declarations. The status is alpha, and nothing is on npm yet.

```js
import { emptyInventory, transact } from '@xcartridge/inventory'

const rules = { capacity: 4, catalog: { ore: { name: 'Ore', stack: 5 } } }
const result = transact(rules, emptyInventory(), { type: 'grant', key: 'ore', count: 3 })
console.log(result.ok, result.state.items[0].count) // => true 3
```

The guides are in `sdk/docs` in the SDK repository and in `docs` in the release
archive. Start with `getting-started.md`. `api.md` lists every export.

License: Apache-2.0.
