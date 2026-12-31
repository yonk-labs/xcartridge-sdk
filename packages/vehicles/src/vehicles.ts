// Tanks, and an armed car, as rules with no screen: where each one is, how fast it goes, where its turret points and when it can fire.
//
// Units: x grows right and y grows down the map, in squares of `unit` metres. z grows up, in squares too. Angles are radians: 0 looks along +x
// and a positive turn goes right, for the turret as well. Speeds are per second. Those of `VEHICLES` are the real ones, in metres.
//
// The same calls give the same numbers in every browser: no clock, no Math.random, and no Math.sin, Math.hypot or Math.exp, because engines
// round those differently.
import { bearing, facing, turnTo } from '../../fps-core/src/fps.js'

const D = Math.PI / 180, FALL = 9.8, NEVER = 99
const clamp = (v: number, low: number, high: number) => Math.min(high, Math.max(low, v)), num = (v: number | undefined) => Number.isFinite(v) ? v as number : 0
const length = (x: number, y: number) => Math.sqrt(x * x + y * y)
/** How much of the way something eases in `dt`, whatever the length of a step. */
const ease = (rate: number, dt: number) => { const x = rate * dt; return 1 - 1 / (1 + x + x * x / 2 + x * x * x / 6) }

/** What a vehicle can do, in metres, seconds and radians. */
export type VehicleKind = {
  name: string
  /** Top speed ahead and in reverse, how fast it picks up, and how hard it brakes. */
  speed: number; back: number; power: number; brake: number
  /** Tracks: how fast the hull turns, also on the spot. 0 for a car. */
  steer: number
  /** A car: how far its axles are apart, and how far the front wheels turn. */
  wheels?: { base: number; lock: number }
  /** How fast the turret turns and the gun rises, and how far the gun goes down and up. */
  turn: number; lift: number; down: number; up: number
  /** Seconds between two shots. `auto` goes on firing for as long as you call `fire`. */
  reload: number; auto: boolean
  /** How fast the shell flies, how much of gravity pulls at it, and how big its blast is. 0 for bullets, which do not go off. */
  shot: { speed: number; drop: number; boom: number }
  /** From its middle to its front, its back and either side, and how high it is. The barrel is not counted. */
  size: { front: number; back: number; side: number; tall: number }
  /** From its middle to the middle of either track. */
  track: number
  /** Where the turret turns: right, up and ahead of the middle. Then where the gun tilts, up and ahead of that, and how long it is from there. */
  mount: { right: number; up: number; ahead: number }; gun: { up: number; ahead: number; long: number }
}
const kind = (name: string, [speed, back, power, brake]: number[], steer: number | [number, number], [turn, lift, down, up]: number[], reload: number, auto: boolean, [fast, drop, boom]: number[], [front, rear, side, tall]: number[], track: number, [right, high, ahead]: number[], [raised, on, long]: number[]): VehicleKind =>
  ({ name, speed, back, power, brake, ...typeof steer === 'number' ? { steer: steer * D } : { steer: 0, wheels: { base: steer[0], lock: steer[1] * D } }, turn: turn * D, lift: lift * D, down: down * D, up: up * D, reload, auto, shot: { speed: fast, drop, boom }, size: { front, back: rear, side, tall }, track, mount: { right, up: high, ahead }, gun: { up: raised, ahead: on, long } })
/** Every vehicle there is, with real numbers, in the order of the line above. Speeds, turret and gun are the builder's, and the sizes were measured on the models. */
export const VEHICLES = {
  sherman: kind('Sherman M4A3', [11.6, 3, 2.4, 5], 32, [24, 9, -10, 25], 3.5, false, [110, 0.2, 1.5], [3.01, 3.03, 1.37, 2.9], 1.095, [0, 1.905, 0.3], [0.37, 0.66, 2.37]),
  panther: kind('Panther Ausf. G', [12.8, 3, 2.6, 5], 30, [18, 7, -8, 18], 4.5, false, [150, 0.15, 1.7], [3.58, 3.81, 1.68, 3], 1.29, [0, 1.94, 0.35], [0.37, 0.93, 3.96]),
  t72: kind('T-72', [16.7, 1.2, 2.8, 5], 32, [18, 6, -6, 14], 7, false, [170, 0.15, 1.9], [3.52, 3.8, 1.75, 2.2], 1.395, [0, 1.47, 0.3], [0.33, 0.98, 4.725]),
  m1a1: kind('M1A1 Abrams', [18.5, 11, 3.6, 6], 38, [40, 20, -10, 20], 6, false, [170, 0.15, 1.9], [3.95, 3.99, 1.92, 2.7], 1.42, [0, 1.5, 0.25], [0.36, 1.18, 4.405]),
  bradley: kind('M2 Bradley', [17, 4, 3, 6], 38, [60, 60, -9, 59], 0.3, true, [170, 0.1, 0.35], [3.34, 3.48, 1.67, 2.8], 1.33, [0.26, 1.95, -0.1], [0.3, 0.78, 2.055]),
  bmp2: kind('BMP-2', [18, 3, 3.2, 6], 40, [30, 35, -5, 74], 0.2, true, [165, 0.1, 0.4], [3.4, 3.45, 1.55, 2.2], 1.275, [0, 1.53, -0.05], [0.2, 0.84, 2.305]),
  humvee: kind('Humvee with a .50', [27, 6, 4.2, 8], [3.3, 33], [110, 90, -20, 50], 0.12, true, [180, 0.1, 0], [2.55, 2.7, 1.36, 2.6], 0.91, [0, 1.83, -0.2], [0.4, 0.46, 1.175]),
} satisfies Record<string, VehicleKind>
export type VehicleName = keyof typeof VEHICLES

/** One vehicle, as plain data for a save. The picture follows these numbers and keeps none of its own. */
export type Vehicle = {
  kind: VehicleName
  /** Metres in one square. */
  unit: number
  x: number; y: number; z: number; yaw: number
  /** How it lies on a slope: with its nose up, and leaning to the right. */
  tilt: number; roll: number
  /** Squares a second, less than 0 in reverse, and how fast it turns right. */
  speed: number; turning: number
  /** Where the front wheels of a car point, to the right of straight ahead. */
  wheel: number
  /** How far the left and the right track have rolled. */
  left: number; right: number
  /** How far the nose dips from braking, or rises from pulling away, on its springs. */
  dip: number
  /** Where the turret points, to the right of the hull, and how far the gun is raised. */
  turret: number; gun: number
  /** Shots so far, and seconds since the last one. */
  shots: number; since: number
  /** Seconds since it was knocked out, or null. */
  wreck: number | null
  /** A car that backs up to reach a point beside it. */
  backing: boolean
}
export type Point = { x: number; y: number; z?: number }
/** What it stands on. */
export type Field = {
  /** False where nothing can drive. It is asked for points all round the hull, less than half a square apart. */
  free?: (x: number, y: number, vehicle: Vehicle) => boolean
  /** How high the ground is, such as `groundAt` of `places`. Without it the ground is flat, at the height the vehicle has. */
  groundAt?: (x: number, y: number) => number
}
export type Orders = {
  /** Like two sticks: ahead or back, and right or left, from -1 to 1. Without them it brakes. */
  drive?: number; turn?: number
  /** Or a point to drive to, straight there. It stops within `near` squares, 1 unless you say so and never less than 0.3. A way round things is up to your game. */
  to?: Point | null; near?: number
  /** Where the gun should point. Without `z`, a metre over the ground it stands on. null turns it straight ahead, and left out it stays as it is. */
  aim?: Point | null
}
/** A shot on its way: where it is and how fast it flies, in squares a second. Each step, move it and take `fall * dt` off `vz`. */
export type Shot = {
  x: number; y: number; z: number; vx: number; vy: number; vz: number; fall: number
  /** How big its blast is, for `boom` of `vehicles-view`. 0 for bullets, which do not go off. */
  boom: number
  kind: VehicleName
  /** Where the barrel begins, inside the turret. Look for walls and people from here on: the gun may reach over them already. */
  from: Required<Point>
}

type Three = [number, number, number]
/** From the vehicle's own axes, right, up and ahead, to the map: x, y and z. */
function outOf(v: Vehicle, right: number, up: number, ahead: number): Three {
  const t = facing(v.tilt), r = facing(v.roll), way = facing(v.yaw), side = right * r.x + up * r.y, high = up * r.x - right * r.y, on = ahead * t.x - high * t.y
  return [on * way.x - side * way.y, on * way.y + side * way.x, high * t.x + ahead * t.y]
}
function into(v: Vehicle, dx: number, dy: number, dz: number): Three {
  const t = facing(v.tilt), r = facing(v.roll), way = facing(v.yaw), on = dx * way.x + dy * way.y, side = dy * way.x - dx * way.y, high = dz * t.x - on * t.y
  return [side * r.x - high * r.y, side * r.y + high * r.x, on * t.x + dz * t.y]
}
const at = (v: Vehicle, p: Point): Three => into(v, p.x - v.x, p.y - v.y, (p.z ?? v.z + 1 / v.unit) - v.z).map(n => n * v.unit) as Three

/** A new vehicle. `unit` is how many metres a square has: 1.2 as in `places`, unless you say so. */
export function makeVehicle(name: VehicleName, { x, y, z = 0, yaw = 0, unit = 1.2 }: { x: number; y: number; z?: number; yaw?: number; unit?: number }, field: Field = {}): Vehicle {
  if (!Object.hasOwn(VEHICLES, name)) throw Error(`No vehicle is called ${name}. There are ${Object.keys(VEHICLES).join(', ')}`)
  const v: Vehicle = { kind: name, unit, x, y, z, yaw, tilt: 0, roll: 0, speed: 0, turning: 0, wheel: 0, left: 0, right: 0, dip: 0, turret: 0, gun: 0, shots: 0, since: NEVER, wreck: null, backing: false }
  settle(v, field, 1)
  return v
}

/** Lies on the slope under it. */
function settle(v: Vehicle, { groundAt }: Field, much: number) {
  if (!groundAt) return
  const way = facing(v.yaw), L = 2.1 / v.unit, W = VEHICLES[v.kind].track / v.unit, ground = (ahead: number, right: number) => groundAt(v.x + way.x * ahead - way.y * right, v.y + way.y * ahead + way.x * right)
  const front = ground(L, 0), back = ground(-L, 0), left = ground(0, -W), right = ground(0, W)
  // On top of a ridge the middle carries it.
  v.z = Math.max((front + back + left + right) / 4, ground(0, 0))
  v.tilt += (bearing(2 * L, front - back) - v.tilt) * much; v.roll += (bearing(2 * W, left - right) - v.roll) * much
}

/** How many points round the hull stand somewhere they should not. */
function stuck(v: Vehicle, free: NonNullable<Field['free']>, x: number, y: number, yaw: number) {
  const { front, back, side } = VEHICLES[v.kind].size, way = facing(yaw), long = Math.ceil((front + back) / v.unit / 0.45), wide = Math.ceil(2 * side / v.unit / 0.45)
  const ask = (ahead: number, right: number) => free(x + (way.x * ahead - way.y * right) / v.unit, y + (way.y * ahead + way.x * right) / v.unit, v) ? 0 : 1
  let n = 0
  for (let i = 0; i <= long; i++) for (const s of [-side, side]) n += ask(-back + (front + back) * i / long, s)
  for (let i = 1; i < wide; i++) for (const s of [-back, front]) n += ask(s, -side + 2 * side * i / wide)
  return n
}

/** What a driver would do with the sticks to get to a point. Null once it is there. */
function steer(v: Vehicle, to: Point, near: number): [number, number] | null {
  const k: VehicleKind = VEHICLES[v.kind], dx = to.x - v.x, dy = to.y - v.y, all = length(dx, dy) * v.unit, far = all - near * v.unit, off = turnTo(v.yaw, bearing(dx, dy))
  if (far <= 0) return null
  // As fast as it can still stop from.
  const pace = Math.min(1, Math.sqrt(1.4 * k.brake * (far + 0.1)) / k.speed)
  if (!k.wheels) return [Math.max(0, 1 - Math.abs(off) / 0.5) * pace, clamp(off * 3, -1, 1)]
  // It cannot turn on the spot. What lies inside its turning circle it reaches by backing up first, a good bit further than it has to, or it would
  // go to and fro at the edge of that circle.
  const lock = facing(k.wheels.lock), R = 1.15 * k.wheels.base * lock.x / lock.y, way = facing(off), inside = (r: number) => length(Math.abs(all * way.y) - r, all * way.x) < r
  v.backing = inside(R) || v.backing && (inside(R * 1.6) || Math.abs(off) > 0.4)
  // Close behind it, it simply reverses to it.
  if (Math.abs(off) > 2.6 && all < 2 * R) return [-Math.min(1, pace * k.speed / k.back), clamp(turnTo(off, Math.PI) * 2.5, -1, 1)]
  return v.backing ? [-0.7, -Math.sign(off)] : [Math.max(0.3, 1 - Math.abs(off)) * pace, clamp(off * 2.5, -1, 1)]
}

/** Which way the turret and the gun should still go. */
function off(v: Vehicle, target: Point | null) {
  if (!target) return { turret: turnTo(v.turret, 0), gun: -v.gun }
  const { mount, gun, shot } = VEHICLES[v.kind], [right, up, ahead] = at(v, target), x = ahead - mount.ahead, y = right - mount.right, far = length(x, y), flight = far / shot.speed
  return { turret: turnTo(v.turret, bearing(x, y)), gun: bearing(Math.max(0.1, far - gun.ahead), up - mount.up - gun.up + FALL * shot.drop * flight * flight / 2) - v.gun }
}

/** One step of the game for one vehicle, such as `dt = 1/60`. It changes the vehicle, and gives back true once it is where `to` sends it. */
export function stepVehicle(v: Vehicle, orders: Orders, dt: number, field: Field = {}): boolean {
  const k: VehicleKind = VEHICLES[v.kind], m = 1 / v.unit
  v.since += dt
  if (v.wreck !== null) { v.wreck += dt; settle(v, field, ease(9, dt)); return false }
  const way = orders.to ? steer(v, orders.to, Math.max(0.3, orders.near ?? 1)) : undefined, [drive, turn] = way ?? (way === null ? [0, 0] : [clamp(num(orders.drive), -1, 1), clamp(num(orders.turn), -1, 1)])
  if (!orders.to) v.backing = false

  const was = v.speed, swung = v.turning, want = (drive > 0 ? k.speed : k.back) * m * drive * (1 - 0.35 * Math.abs(turn)), rate = (Math.abs(want) < Math.abs(was) || want * was < 0 ? k.brake : k.power) * m * dt
  v.speed += clamp(want - was, -rate, rate)
  // Half of what changed in this step is what counts for the way it went. So long and short steps come to the same place.
  let gone = (was + v.speed) / 2, swing: number
  if (k.wheels) { v.wheel += clamp(turn * k.wheels.lock - v.wheel, -1.6 * dt, 1.6 * dt); const w = facing(v.wheel); swing = w.y / w.x / (k.wheels.base * m) * gone; v.turning = swing }
  else { v.turning += clamp(turn * k.steer - swung, -1.6 * dt, 1.6 * dt); swing = (swung + v.turning) / 2 }
  if (gone || swing) {
    const spot = () => { const ahead = facing(v.yaw + swing * dt / 2); return { x: v.x + ahead.x * gone * dt, y: v.y + ahead.y * gone * dt, yaw: turnTo(0, v.yaw + swing * dt) } }
    let next = spot()
    if (field.free) {
      const { free } = field, bad = (p: { x: number; y: number; yaw: number }) => stuck(v, free, p.x, p.y, p.yaw), n = bad(next)
      // Whoever stands in something already, because the map changed, may still drive out of it.
      if (n && n > bad(v)) {
        // It slides along a wall when it can, and a tank can still turn in front of one.
        for (const [a, b] of [[gone, 0], [0, k.wheels ? 0 : swing], [0, 0]]) { gone = a; swing = b; next = spot(); if (!bad(next)) break }
        if (!gone) v.speed = 0
        if (!swing) v.turning = 0
      }
    }
    Object.assign(v, next)
  }
  v.left += (gone + swing * k.track * m) * dt; v.right += (gone - swing * k.track * m) * dt
  v.dip += (clamp((was - v.speed) / m / Math.max(dt, 1e-4) * 0.009, -0.05, 0.05) - v.dip) * ease(6, dt)
  settle(v, field, ease(9, dt))

  if (orders.aim !== undefined) {
    const o = off(v, orders.aim)
    v.turret = turnTo(0, v.turret + clamp(o.turret, -k.turn * dt, k.turn * dt)); v.gun = clamp(v.gun + clamp(o.gun, -k.lift * dt, k.lift * dt), k.down, k.up)
  }
  return way === null
}

/** True when the gun points at it, and can reach it. */
export function onTarget(v: Vehicle, target: Point) {
  const o = off(v, target)
  return v.wreck === null && Math.abs(o.turret) < 0.6 * D && Math.abs(o.gun) < 0.6 * D
}
/** 0 just after a shot, 1 when the next one is in. */
export const loaded = (v: Vehicle) => clamp(v.since / VEHICLES[v.kind].reload, 0, 1)

/** Fires, and gives back what flies. Null while it is loading, and for a wreck. For an `auto` gun, call it in every step that the trigger is held. */
export function fire(v: Vehicle): Shot | null {
  const { reload, mount, gun, shot } = VEHICLES[v.kind], late = v.since - reload
  if (v.wreck !== null || late < -1e-9) return null
  // Held down, it keeps its rate of fire whatever the length of a step.
  v.since = late > 0 && late < 0.05 ? late : 0; v.shots++
  const t = facing(v.turret), g = facing(v.gun), reach = gun.ahead + gun.long * g.x
  const start = gun.ahead, [a, b, c] = outOf(v, mount.right + start * t.y, mount.up + gun.up, mount.ahead + start * t.x)
  const [x, y, z] = outOf(v, mount.right + reach * t.y, mount.up + gun.up + gun.long * g.y, mount.ahead + reach * t.x), [vx, vy, vz] = outOf(v, g.x * t.y, g.y, g.x * t.x), m = 1 / v.unit, fast = shot.speed * m
  return { x: v.x + x * m, y: v.y + y * m, z: v.z + z * m, vx: vx * fast, vy: vy * fast, vz: vz * fast, fall: FALL * shot.drop * m, boom: shot.boom, kind: v.kind, from: { x: v.x + a * m, y: v.y + b * m, z: v.z + c * m } }
}

/** Knocks it out: the picture blows it up, throws the turret, and lets it burn for 25 seconds. `ago` is for a wreck that was there before: 60 is a cold one. */
export function destroy(v: Vehicle, ago = 0) { if (v.wreck === null) Object.assign(v, { wreck: ago, speed: 0, turning: 0, dip: 0 }) }
/** Whole again, and loaded. */
export function repair(v: Vehicle) { v.wreck = null; v.since = NEVER }

/** True for a point of the map under the vehicle, or within `room` squares of it: for people in its way, and for other vehicles. */
export function covers(v: Vehicle, x: number, y: number, room = 0) {
  const { front, back, side } = VEHICLES[v.kind].size, way = facing(v.yaw), dx = (x - v.x) * v.unit, dy = (y - v.y) * v.unit, ahead = dx * way.x + dy * way.y, r = room * v.unit
  return ahead < front + r && ahead > -back - r && Math.abs(dy * way.x - dx * way.y) < side + r
}
/** How far along the way from one point to another it hits the vehicle, from 0 to 1. Null for a miss. A fast shell passes several squares in one step,
 *  so ask with where it was and where it is. The vehicle counts as a box. */
export function struck(v: Vehicle, from: Required<Point>, to: Required<Point>): number | null {
  const { front, back, side, tall } = VEHICLES[v.kind].size, a = at(v, from), b = at(v, to), low = [-side, 0, -back], high = [side, tall, front]
  let first = 0, last = 1
  for (let i = 0; i < 3; i++) {
    const go = b[i] - a[i]
    if (Math.abs(go) < 1e-9) { if (a[i] < low[i] || a[i] > high[i]) return null; continue }
    const p = (low[i] - a[i]) / go, q = (high[i] - a[i]) / go
    first = Math.max(first, Math.min(p, q)); last = Math.min(last, Math.max(p, q))
  }
  return first <= last ? first : null
}
