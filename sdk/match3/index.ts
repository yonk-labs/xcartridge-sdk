export * from '../../packages/match3/src/match3.js'
import { CARGO, CRATE, type CascadeFrame } from '../../packages/match3/src/match3.js'

// A group can overlap another group. Only count a physical tile once per
// collapse and credit the resulting event exactly once on its scheduled tick.
// `totals` counts tiles that left the board. A four-match removes three and turns
// the fourth into a special: that one is in `converted`, so a recipe that wants
// all four adds both. `crates` and `cargo` count board furniture, never tiles.
export function credits(frames:readonly CascadeFrame[],effects:Record<number,string>) {
  const count = (list: CascadeFrame['removed']) => {
    const totals: Record<string,number> = Object.create(null)
    for (const {tile} of list) {
      const effect = effects[tile.kind]
      if (effect) totals[effect] = (totals[effect] ?? 0) + 1
    }
    return totals
  }
  return frames.map(({step,removed,created,triggered}) => {
    const furniture = (kind: number) => removed.filter(r => r.tile.kind === kind).length
    return {
      step, totals: count(removed), converted: count(created),
      chain: triggered.length, made: created.length,
      cleared: removed.filter(r => r.tile.kind >= 0).length,
      crates: furniture(CRATE), cargo: furniture(CARGO),
    }
  })
}
