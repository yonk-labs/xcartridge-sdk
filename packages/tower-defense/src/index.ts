export type Point = { x: number; y: number }
export type LanePosition = Point & { distance: number; remaining: number; escaped: boolean }

/** Compile once per polyline. Measure travel in world units, independent of
 * waypoint spacing. Render and simulate using the same distance along the lane. */
export function makeLane(points: readonly Point[]) {
  if (points.length < 2) throw new Error('A lane needs a spawn and exit')
  const path = points.map(({ x, y }) => ({ x, y }))
  const ends = [0]
  for (let i = 1; i < path.length; i++) {
    const a = path[i - 1], b = path[i]
    const len = Math.hypot(b.x - a.x, b.y - a.y)
    const end = ends[i - 1] + len
    if (!Number.isFinite(end) || end <= ends[i - 1]) throw new Error('Invalid lane segment ' + i)
    ends.push(end)
  }
  const length = ends[ends.length - 1]
  function at(distance: number): LanePosition {
    if (!Number.isFinite(distance) || distance < 0) throw new Error('Invalid lane distance')
    if (distance >= length) return { ...path[path.length - 1], distance: length, remaining: 0, escaped: true }
    let lo = 0, hi = ends.length - 1
    while (lo + 1 < hi) {
      const mid = Math.floor((lo + hi) / 2)
      if (ends[mid] <= distance) lo = mid
      else hi = mid
    }
    const t = (distance - ends[lo]) / (ends[hi] - ends[lo])
    const a = path[lo], b = path[hi]
    return { x: a.x + t * (b.x - a.x), y: a.y + t * (b.y - a.y),
      distance, remaining: length - distance, escaped: false }
  }
  function advance(distance: number, travel: number) {
    if (!Number.isFinite(travel) || travel < 0 || distance < 0) throw new Error('Invalid lane movement')
    const position = at(distance + travel)
    return { ...position, leaked: distance < length && position.escaped }
  }
  return { length, at, advance }
}

export type LaneEnemy = LanePosition & { id: string; hp: number }
export type TargetPolicy = 'first' | 'last' | 'nearest' | 'strongest'

/** First = least distance remaining, including across unequal-length lanes.
 * Use a stable unique ID per enemy. Pass eligibility for stealth, air, LOS etc. */
export function selectTarget<T extends LaneEnemy>(
  tower: Point & { range: number }, enemies: readonly T[], policy: TargetPolicy,
  eligible: (enemy: T) => boolean = () => true,
): T | null {
  if (!Number.isFinite(tower.range) || tower.range < 0) throw new Error('Invalid tower range')
  let best: T | null = null
  let score = Infinity
  for (const e of enemies) {
    if (e.escaped || e.hp <= 0) continue
    const d = Math.hypot(tower.x - e.x, tower.y - e.y)
    if (d > tower.range || !eligible(e)) continue
    const value = policy === 'first' ? e.remaining : policy === 'last' ? -e.remaining :
      policy === 'strongest' ? -e.hp : d
    if (value < score || (value === score && best && e.id < best.id)) {
      score = value
      best = e
    }
  }
  return best
}
