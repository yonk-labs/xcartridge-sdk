// Whose land is where: every town gets the land that is nearer to it than to any other, and a border runs only where the owner changes.
import type { Town } from './roads.js'

/** One corner of a town's land. `next` is the town on the other side of the edge from here to the following corner, or -1 at the end of the map. */
export type Corner = Town & { next: number }

/** The land of each town, as its corners in order, inside a box. Work it out once: it only changes when the towns do. */
export function lands(towns: readonly Town[], box: { x: number; y: number; w: number; h: number }): Corner[][] {
  const tiny = 1e-9 * (Math.abs(box.x) + Math.abs(box.y) + box.w + box.h)
  return towns.map((t, i) => {
    let ring: Corner[] = [{ x: box.x, y: box.y, next: -1 }, { x: box.x + box.w, y: box.y, next: -1 }, { x: box.x + box.w, y: box.y + box.h, next: -1 }, { x: box.x, y: box.y + box.h, next: -1 }]
    towns.forEach((o, j) => {
      const dx = o.x - t.x, dy = o.y - t.y; if (i === j) return
      if (!dx && !dy) throw Error(`Towns ${i} and ${j} are in the same place`)
      // More than 0 is nearer to the other town.
      const half = (o.x * o.x + o.y * o.y - t.x * t.x - t.y * t.y) / 2, over = (p: Town) => p.x * dx + p.y * dy - half
      if (!ring.some(p => over(p) > 0)) return
      const cut: Corner[] = []
      ring.forEach((p, k) => {
        const q = ring[(k + 1) % ring.length], a = over(p), b = over(q), part = a / (a - b), at = { x: p.x + (q.x - p.x) * part, y: p.y + (q.y - p.y) * part }
        if (a <= 0) { if (b > 0) cut.push(p, { ...at, next: j }); else cut.push(p) } else if (b <= 0) cut.push({ ...at, next: p.next })
      })
      ring = cut
    })
    // Where four towns stand in a square, two of them only touch. That is no border.
    return ring.filter((p, k) => { const q = ring[(k + 1) % ring.length]; return Math.abs(p.x - q.x) + Math.abs(p.y - q.y) > tiny })
  })
}

/** The lines between two owners, for a pen: each once, and none between two towns of the same owner. `edge: true` adds the end of the map. */
export function borders<T>(land: readonly Corner[][], ownerOf: (town: number) => T, { edge = false }: { edge?: boolean } = {}): { from: Town; to: Town; owners: [T, T | null] }[] {
  return land.flatMap((ring, i) => ring.flatMap((p, k) => {
    const mine = ownerOf(i), q = ring[(k + 1) % ring.length]
    if (p.next < 0 ? !edge : p.next < i || ownerOf(p.next) === mine) return []
    return [{ from: { x: p.x, y: p.y }, to: { x: q.x, y: q.y }, owners: [mine, p.next < 0 ? null : ownerOf(p.next)] as [T, T | null] }]
  }))
}
