// Connected components over an implicit graph: the generic half of "utility networks per connected
// component" (as in Micropolis's power flood). Cell-agnostic: the caller supplies the node predicate
// and neighbor function, so the same flood serves road graphs, pipe graphs or any other per-tile
// network. Pure, dependency-free, deterministic (row-major scan order gives stable component ids).

export type Components = {
  /** Component id per node, -1 where `inGraph` is false. Ids are 0..count-1,
   *  assigned in first-seen row/iteration order. */
  compOf: number[]
  /** How many distinct components were found. */
  compCount: number
  /** Node count per component id. */
  sizes: number[]
}

/** Label every connected component of the graph defined by `inGraph` +
 *  `neighbors`. `neighbors(i)` may return out-of-range or non-graph nodes —
 *  both are filtered here, so callers can be sloppy. */
export const connectedComponents = (
  count: number,
  inGraph: (i: number) => boolean,
  neighbors: (i: number) => number[],
): Components => {
  const compOf = new Array<number>(count).fill(-1)
  const sizes: number[] = []
  const queue: number[] = []
  for (let seed = 0; seed < count; seed++) {
    if (!inGraph(seed) || compOf[seed] !== -1) continue
    const id = sizes.length
    let size = 0
    compOf[seed] = id
    queue.length = 0
    queue.push(seed)
    for (let head = 0; head < queue.length; head++) {
      const cur = queue[head]
      size++
      for (const next of neighbors(cur)) {
        if (next < 0 || next >= count || !inGraph(next) || compOf[next] !== -1) continue
        compOf[next] = id
        queue.push(next)
      }
    }
    sizes.push(size)
  }
  return { compOf, compCount: sizes.length, sizes }
}
