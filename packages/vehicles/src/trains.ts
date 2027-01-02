// A train on its track: an engine, and cars that follow it round every bend. Each car is a `Vehicle`, so it is drawn, aimed, fired, hit and
// knocked out like any other. Where the train is, is one number: how far along the track its front has come.
//
// The track is not part of a save. Make it from the same points again.
import { bearing, facing } from '../../common/src/angles.js'
import { clamp, length, num } from './turn.js'
import { makeVehicle, stepVehicle, VEHICLES, type Orders, type Vehicle, type VehicleName } from './vehicles.js'

type Spot = { x: number; y: number; z: number }
/** A line of points, with how far along each of them is. */
export type Track = { points: Spot[]; far: number[]; long: number; loop: boolean }
export type Train = {
  /** The first one is in front. */
  cars: Vehicle[]
  /** How far along the track the front of the train is, in squares, and squares a second. */
  at: number; speed: number
}

/** A track through these points. Corners are rounded, `bend` squares before and after each, or as far as there is room. The longest engine is 22
 *  metres in one piece, and its wheels leave the rails on anything tighter than the usual 30. `groundAt` lays it on the land. */
export function makeTrack(points: { x: number; y: number }[], { loop = false, bend = 30, groundAt }: { loop?: boolean; bend?: number; groundAt?: (x: number, y: number) => number } = {}): Track {
  const turns = points.filter((p, i) => !i || p.x !== points[i - 1].x || p.y !== points[i - 1].y), ends = turns.at(-1)
  if (loop && turns.length > 1 && ends!.x === turns[0].x && ends!.y === turns[0].y) turns.pop()
  if (turns.length < (loop ? 3 : 2)) throw Error(`A track needs ${loop ? 'three' : 'two'} points or more`)
  const line: { x: number; y: number }[] = [], n = turns.length, put = (x: number, y: number) => { const last = line.at(-1); if (!last || length(x - last.x, y - last.y) > 1e-6) line.push({ x, y }) }
  turns.forEach((p, i) => {
    if (!loop && (!i || i === n - 1)) return put(p.x, p.y)
    const a = turns[(i + n - 1) % n], b = turns[(i + 1) % n], la = length(a.x - p.x, a.y - p.y), lb = length(b.x - p.x, b.y - p.y), cut = Math.min(bend, la / 2, lb / 2)
    const from = { x: p.x + (a.x - p.x) * cut / la, y: p.y + (a.y - p.y) * cut / la }, to = { x: p.x + (b.x - p.x) * cut / lb, y: p.y + (b.y - p.y) * cut / lb }, parts = Math.max(1, Math.ceil(cut))
    for (let j = 0; j <= parts; j++) { const t = j / parts, u = 1 - t; put(u * u * from.x + 2 * u * t * p.x + t * t * to.x, u * u * from.y + 2 * u * t * p.y + t * t * to.y) }
  })
  if (loop) put(line[0].x, line[0].y)
  // On land, long straights follow it as well.
  const all: Spot[] = []
  line.forEach((p, i) => { const b = line[i + 1], parts = groundAt && b ? Math.ceil(length(b.x - p.x, b.y - p.y) / 2) : 1; for (let j = 0; j < parts; j++) { const x = b ? p.x + (b.x - p.x) * j / parts : p.x, y = b ? p.y + (b.y - p.y) * j / parts : p.y; all.push({ x, y, z: groundAt?.(x, y) ?? 0 }) } })
  const far = [0]; for (let i = 1; i < all.length; i++) far.push(far[i - 1] + length(length(all[i].x - all[i - 1].x, all[i].y - all[i - 1].y), all[i].z - all[i - 1].z))
  return { points: all, far, long: far.at(-1)!, loop }
}

/** The point so many squares along the track. Past an end it goes straight on, and on a loop round again. */
export function along(track: Track, far: number): Spot {
  const { points, far: f, long, loop } = track
  if (loop) far -= long * Math.floor(far / long)
  let low = 0, high = f.length - 2
  while (low < high) { const mid = (low + high + 1) >> 1; if (f[mid] <= far) low = mid; else high = mid - 1 }
  const a = points[low], b = points[low + 1], t = (far - f[low]) / (f[low + 1] - f[low])
  return { x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t, z: a.z + (b.z - a.z) * t }
}

/** How many squares a train is from end to end. */
export const trainLength = (kinds: VehicleName[], unit = 1.2) => kinds.reduce((n, k) => n + VEHICLES[k].size.front + VEHICLES[k].size.back, 0) / unit

/** Puts every car where it belongs. The first stands on the track with both ends of its wheels. Each of the others hangs on the coupler in front
 *  of it, with its rear wheels on the track, so there is never a gap between two cars, however tight the bend. */
function couple(train: Train, track: Track) {
  let front = train.at, hook: Spot | null = null
  for (const v of train.cars) {
    const { front: f, back: b } = VEHICLES[v.kind].size, m = 1 / v.unit, on = 0.7, a: Spot = hook ?? along(track, front - f * (1 - on) * m), c = along(track, front - (f + b * on) * m)
    const dx = a.x - c.x, dy = a.y - c.y, dz = a.z - c.z, far = Math.sqrt(dx * dx + dy * dy + dz * dz), x = dx / far, y = dy / far, z = dz / far
    const ahead = (hook ? f : f * on) * m
    v.x = a.x - x * ahead; v.y = a.y - y * ahead; v.z = a.z - z * ahead
    v.yaw = bearing(x, y); v.tilt = bearing(length(x, y), z); v.roll = 0
    hook = { x: v.x - x * b * m, y: v.y - y * b * m, z: v.z - z * b * m }
    front -= (f + b) * m
  }
}

/** A train of these, coupled, with its front so many squares along the track: as far as it is long, unless you say more. */
export function makeTrain(kinds: VehicleName[], track: Track, { at, unit = 1.2 }: { at?: number; unit?: number } = {}): Train {
  for (const k of kinds) if (!Object.hasOwn(VEHICLES, k) || !('rail' in VEHICLES[k])) throw Error(`${k} does not run on rails. There are ${Object.keys(VEHICLES).filter(n => 'rail' in VEHICLES[n as VehicleName]).join(', ')}`)
  const long = trainLength(kinds, unit)
  if (!kinds.length || long > track.long) throw Error(`The train is ${Math.ceil(long)} squares long, and the track ${Math.floor(track.long)}`)
  const train: Train = { cars: kinds.map(k => makeVehicle(k, { x: 0, y: 0, unit })), at: track.loop ? at ?? long : clamp(at ?? long, long, track.long), speed: 0 }
  couple(train, track)
  return train
}

/** One step for the whole train. `drive` is from -1 to 1, or `to` a place along the track, where its front stops: then this gives back true. When
 *  that is too close to stop, it rolls past and backs up. Its guns follow `aim`. Without a whole engine it rolls to a stop, and a wreck among the
 *  cars stops it as well. Trains do not see each other, so keep an engine from backing through cars it left behind. */
export function stepTrain(train: Train, track: Track, orders: Pick<Orders, 'drive' | 'aim'> & { to?: number | null }, dt: number): boolean {
  const { cars } = train, unit = cars[0].unit, m = 1 / unit, pulls = cars.find(v => VEHICLES[v.kind].speed && v.wreck === null), k = VEHICLES[(pulls ?? cars[0]).kind], whole = !!pulls && cars.every(v => v.wreck === null)
  const long = trainLength(cars.map(v => v.kind), unit), low = track.loop ? -Infinity : long, high = track.loop ? Infinity : track.long
  let drive = whole ? clamp(num(orders.drive), -1, 1) : 0, there = false, left = Infinity
  if (Number.isFinite(orders.to)) {
    left = clamp(orders.to!, low, high) - train.at
    // Round a loop it goes the way it faces, unless it has only just passed the place.
    if (track.loop) { left -= track.long * Math.floor(left / track.long); if (track.long - left < Math.min(track.long / 2, (k.speed * k.speed / 7.6 + 1) * m)) left -= track.long }
    there = Math.abs(left) < 0.01
    drive = !whole || there ? 0 : Math.sign(left) * Math.min(1, Math.sqrt(1.6 * k.brake * Math.abs(left) * unit) / (left > 0 ? k.speed : k.back) + 0.02)
  }
  const was = train.speed, want = (drive > 0 ? k.speed : k.back) * m * drive, rate = (Math.abs(want) < Math.abs(was) || want * was < 0 ? 3.8 : k.power) * m * dt
  train.speed += clamp(want - was, -rate, rate)
  let go = (was + train.speed) / 2 * dt
  // The last little bit at a walk. Whoever comes in faster rolls past.
  if (go * left >= 0 && Math.abs(go) > Math.abs(left) && Math.abs(was) < (6 * dt + 0.05 * k.speed) * m) { go = left; train.speed = 0 }
  const to = clamp(train.at + go, low, high); if (to !== train.at + go) { go = to - train.at; train.speed = 0 }
  // Round and round, the number stays small, so that it stays exact.
  train.at = track.loop ? to - track.long * Math.floor(to / track.long) : to
  // Only the train moves them.
  for (const v of cars) { v.speed = 0; stepVehicle(v, { aim: orders.aim }, dt); v.speed = train.speed; v.left += go; v.right += go }
  couple(train, track)
  return there && !train.speed
}

/** Uncouples from this car on, and gives the rear part its own train. It rolls on by itself and comes to a stop. Null when nothing is left to either. */
export function uncouple(train: Train, from: number, track: Track): Train | null {
  if (from < 1 || from >= train.cars.length) return null
  const long = trainLength(train.cars.slice(0, from).map(v => v.kind), train.cars[0].unit), first = train.cars[from], { x, y } = first, way = facing(first.yaw)
  const rear: Train = { cars: train.cars.splice(from), at: train.at - long, speed: train.speed }
  // In a bend, coupled cars stand a little further on than the track is long. It starts from where it stands.
  for (let i = 0; i < 3; i++) { couple(rear, track); rear.at += (x - first.x) * way.x + (y - first.y) * way.y }
  couple(rear, track)
  return rear
}
