// Helicopters and aeroplanes as rules with no screen: taking off, flying, hovering, firing, falling and landing. view.ts draws them.
//
// Units are those of vehicles.ts: x grows right and y down the map, z up, all in squares of `unit` metres. Angles are radians: a positive turn and
// bank go right, and a positive pitch lifts the nose. The same calls give the same numbers in every browser.
import { bearing, facing, turnTo } from '../../common/src/angles.js'
import { clamp, ease, into, length, num, outOf } from './turn.js'
import type { Point, Shot } from './vehicles.js'

const D = Math.PI / 180, FALL = 9.8, NEVER = 99
const toward = (v: number, to: number, most: number) => v + clamp(to - v, -most, most)

type Three = [number, number, number]
/** What flies off: how fast in metres a second, how much of gravity pulls at it, and how big its blast is. 0 for bullets. */
type Flies = { speed: number; drop: number; boom: number }
/** What an aircraft can do, in metres, seconds and radians. Places on it are right, up and ahead of its middle. */
export type AircraftKind = {
  name: string
  /** A helicopter hovers. A plane has wings, and in the air it is never slower than `stall`. */
  air: 'rotor' | 'wing'
  /** Top speed, a helicopter's in reverse and sideways, how fast it picks up, and how hard it brakes. */
  speed: number; back: number; power: number; brake: number
  /** How fast it turns, and how fast it climbs. */
  steer: number; climb: number
  stall: number
  /** A tail-dragger: how far its nose is up on the ground, how far ahead of the middle its wheels are, and how hard a jet pulls out of a dive. */
  sit: number; foot: number; pull: number
  /** The gun turns round `at` and ends `long` further on. Rounds leave from `muzzles`, in turn, right, up and ahead of there. A turret or a gun under
   *  the nose turns by itself, `arc` to either side. A fixed one points ahead. */
  gun: { at: Three; long: number; muzzles: Three[]; reload: number; shot: Flies; turns?: { arc: number; down: number; up: number; turn: number; lift: number } }
  /** Rockets leave from `at`, in turn. */
  rockets?: { at: Three[]; reload: number; shot: Flies }
  /** `many` bombs fall one after another, `reload` seconds apart, and then there is a short wait. `doors` open first. */
  bombs?: { at: Three[]; many: number; reload: number; doors: boolean; shot: Flies }
  /** Guided missiles leave from `at`, in turn. Steer each with `homeShot` of `vehicles`. */
  missiles?: { at: Three[]; boom: number }
}

// The builder's x grows to the left.
const flip = (at: number[][]): Three[] => at.map(([x, y = 0, z = 0]) => [-x || 0, y, z])
const rockets = (at: number[][], reload: number, boom: number) => ({ at: flip(at), reload, shot: { speed: 130, drop: 0.08, boom } })
const bombs = (at: number[][], many: number, reload: number, boom: number, doors = false) => ({ at: flip(at), many, reload, doors, shot: { speed: 0, drop: 1, boom } })
/** A helicopter: speed, back, power, brake, then steer and climb. */
const missiles = (boom: number, ...at: [number, number, number][]) => ({ missiles: { at: at.flatMap(([x, y, z]): Three[] => [[-x, y, z], [x, y, z]]), boom } })
const rotor = (name: string, [speed, back, power, brake, steer, climb]: number[], gun: AircraftKind['gun'], more: Pick<AircraftKind, 'rockets' | 'bombs' | 'missiles'>): AircraftKind =>
  ({ name, air: 'rotor', speed, back, power, brake, steer: steer * D, climb, stall: 0, sit: 0, foot: 0, pull: 11, gun, ...more })
/** A plane: speed, stall, power, brake, steer and climb, then how it sits. */
const wing = (name: string, [speed, stall, power, brake, steer, climb]: number[], [sit, foot, pull = 11]: number[], gun: AircraftKind['gun'], more: Pick<AircraftKind, 'rockets' | 'bombs' | 'missiles'> = {}): AircraftKind =>
  ({ name, air: 'wing', speed, back: 0, power, brake, steer: steer * D, climb, stall, sit: sit * D, foot, pull, gun, ...more })
/** Guns that point ahead: where the barrel ends, and each muzzle from there. */
const fixed = (up: number, ahead: number, muzzles: number[][], reload: number, speed: number, boom = 0) => ({ at: [0, up, ahead] as Three, long: 0, muzzles: flip(muzzles), reload, shot: { speed, drop: 0.05, boom } })
const turret = (up: number, ahead: number, long: number, muzzles: number[][], reload: number, speed: number, boom: number, [arc, down, high, turn, lift]: number[]) =>
  ({ at: [0, up, ahead] as Three, long, muzzles: flip(muzzles), reload, shot: { speed, drop: 0.05, boom }, turns: { arc: arc * D, down: down * D, up: high * D, turn: turn * D, lift: lift * D } })

/** Every aircraft there is. The numbers are the builder's, and where its guns are was measured on the models. */
export const AIRCRAFT = {
  hind: rotor('Mi-24 Hind', [70, 14, 7, 9, 50, 10], turret(0.86, 5.84, 1, [[0]], 0.05, 320, 0, [60, -58, 18, 110, 80]), { rockets: rockets([[1.65, 1.28, 0.7], [-1.65, 1.28, 0.7], [2.45, 1.08, 0.7], [-2.45, 1.08, 0.7]], 0.16, 1.2) }),
  apache: rotor('AH-64 Apache', [72, 16, 8, 10, 60, 12], turret(0.82, 2.6, 1.61, [[0]], 0.1, 330, 0.3, [86, -60, 11, 160, 110]), { rockets: rockets([[2.25, 1.3, 0.7], [-2.25, 1.3, 0.7]], 0.2, 1.3) }),
  spitfire: wing('Spitfire Mk IX', [125, 38, 7, 6, 42, 20], [12.5, 0.75], fixed(2.42, 1.72, [[2.32, -0.676], [-2.32, -0.676]], 0.045, 520)),
  bf109: wing('Bf 109 G', [123, 40, 7.4, 6, 40, 21], [12.5, 0.85], fixed(2.32, 2.93, [[0, -0.47], [0.13, -0.03, -0.95], [-0.13, -0.03, -0.95]], 0.045, 520)),
  zero: wing('A6M Zero', [115, 33, 7, 6, 47, 19], [10.9, 0.6], fixed(2.32, 1.19, [[2.45, -0.68, 0.05], [0.16, -0.02, 0.92], [-2.45, -0.68, 0.05], [-0.16, -0.02, 0.92]], 0.045, 500)),
  b17: wing('B-17 Flying Fortress', [82, 42, 5.4, 4, 15, 8], [10.4, 1.55], turret(4.68, 3.25, 1.5, [[0.22], [-0.22]], 0.12, 480, 0, [180, -3, 82, 70, 60]), { bombs: bombs([[0.26, 2, 1.9], [-0.26, 2, 1.9], [0.26, 2, 0.4], [-0.26, 2, 0.4]], 8, 0.16, 2.6, true) }),
  a10: wing('A-10A Warthog', [105, 44, 8, 7, 36, 18], [0, 0], fixed(2.68, 8.42, [[0.06, -1.06]], 0.05, 560, 0.4), { rockets: rockets([[4.75, 1.35, 0.75], [-4.75, 1.35, 0.75]], 0.18, 1.3), bombs: bombs([[1.55, 1.05, -0.1], [-1.55, 1.05, -0.1]], 2, 0.1, 2.6), ...missiles(2.3, [3.75, 1.2, 0]) }),
  f35: wing('F-35A', [190, 60, 15, 13, 27, 46], [0, 0, 20], fixed(2.5, 3.03, [[1.05, 0.36]], 0.04, 620, 0.35), { bombs: bombs([[0.6, 1.2, 0.4], [-0.6, 1.2, 0.4]], 2, 0.07, 3.4, true), ...missiles(2.2, [0.6, 1.2, 0.4]) }),
  mig27: wing('MiG-27', [180, 58, 14, 12, 25, 40], [0, 0, 20], fixed(2.52, 4.55, [[0, -1.19]], 0.04, 600, 0.35), { rockets: rockets([[1.6, 1.68, 1.6], [-1.6, 1.68, 1.6]], 0.16, 1.2), bombs: bombs([[0.42, 1.12, 0.35], [-0.42, 1.12, 0.35]], 2, 0.07, 2.6), ...missiles(2.2, [0.96, 1.2, 2.3]) }),
  p51: wing('P-51D Mustang', [130, 40, 7.4, 6, 41, 21], [12, 0.66], fixed(2.42, 0.86, [[2.2, -0.83], [-2.42, -0.81], [2.64, -0.79], [-2.2, -0.83], [2.42, -0.81], [-2.64, -0.79]], 0.045, 520), { bombs: bombs([[3.1, 1.27, 0], [-3.1, 1.27, 0]], 2, 0.1, 2.4) }),
  p38: wing('P-38J Lightning', [128, 43, 7, 6, 36, 20], [0, 0], fixed(2.5, 3.96, [[0.13, -0.3], [-0.13, -0.3], [0.15, -0.43], [-0.15, -0.43], [0, -0.5]], 0.045, 520), { bombs: bombs([[1.25, 1.5, 0.1], [-1.25, 1.5, 0.1]], 2, 0.1, 2.4) }),
  fw190: wing('Fw 190 A-8', [127, 43, 7.6, 6, 42, 20], [12, 0.86], fixed(2.46, 1.35, [[0.8, -0.89], [-2.2, -0.77, 0.15], [-0.8, -0.89], [2.2, -0.77, 0.15]], 0.045, 520), { bombs: bombs([[0, 0.98, 0]], 1, 0.1, 2.4) }),
  f14: wing('F-14D Tomcat', [205, 54, 15, 13, 26, 46], [0, 0, 20], fixed(2.86, 8.52, [[0.46, -0.88]], 0.04, 620, 0.35), { bombs: bombs([[0.36, 1.6, 0.8], [-0.36, 1.6, -2]], 2, 0.07, 3), ...missiles(2.2, [2.35, 1.85, 0.6]) }),
  f16: wing('F-16C Fighting Falcon', [195, 57, 16, 13, 33, 50], [0, 0, 20], fixed(2.62, 3.22, [[0.63, -0.1]], 0.04, 620, 0.35), { bombs: bombs([[2.75, 1.68, -0.7], [-2.75, 1.68, -0.7]], 2, 0.07, 3), ...missiles(2, [4.86, 2.28, -1.55], [3.75, 1.93, -1.35]) }),
  f18: wing('F/A-18C Hornet', [188, 52, 15, 13, 31, 46], [0, 0, 20], fixed(2.66, 7.52, [[0, -0.22]], 0.04, 620, 0.35), { bombs: bombs([[2.9, 1.66, -0.1], [-2.9, 1.66, -0.1]], 2, 0.07, 3), ...missiles(2, [5.78, 2.2, -0.9]) }),
  su27: wing('Su-27 Flanker', [200, 55, 16, 13, 31, 50], [0, 0, 20], fixed(3.3, 5.02, [[-1.02, -0.22]], 0.04, 620, 0.35), { bombs: bombs([[0.42, 1.88, 0.6], [-0.42, 1.88, -2]], 2, 0.07, 3), ...missiles(2.2, [7.2, 2.88, -2.6], [5.4, 2.47, -1.6], [3.9, 2.34, -0.6]) }),
  su35: wing('Su-35S Flanker-E', [203, 52, 17, 13, 35, 52], [0, 0, 20], fixed(3.3, 5.02, [[-1.02, -0.22]], 0.04, 620, 0.35), { bombs: bombs([[0.42, 1.88, 0.6], [-0.42, 1.88, -2]], 2, 0.07, 3), ...missiles(2.2, [6.1, 2.52, -1.9], [5, 2.42, -1.3], [3.7, 2.36, -0.5]) }),
  mig31: wing('MiG-31 Foxhound', [215, 64, 16, 14, 26, 56], [0, 0, 20], fixed(3.16, 2.02, [[-1.84, -1.14]], 0.04, 620, 0.35), { bombs: bombs([[3.4, 2.33, 0.2], [-3.4, 2.33, 0.2]], 2, 0.07, 3), ...missiles(2.3, [5, 2.54, -0.9]) }),
  j20: wing('Chengdu J-20', [203, 58, 16, 13, 30, 50], [0, 0, 20], fixed(2.84, 5.42, [[-0.98, 0.02]], 0.04, 620, 0.35), { bombs: bombs([[0.45, 1.55, 1], [-0.45, 1.55, 1]], 2, 0.07, 3.4, true), ...missiles(2.2, [0.45, 1.55, 1]) }),
} satisfies Record<string, AircraftKind>
export type AircraftName = keyof typeof AIRCRAFT

/** One aircraft, as plain data for a save. The picture follows these numbers. */
export type Aircraft = {
  kind: AircraftName
  /** Metres in one square. */
  unit: number
  x: number; y: number; z: number; yaw: number; pitch: number; bank: number
  /** Squares a second: ahead, to the right (helicopters), and upwards. Then how fast it turns right. */
  speed: number; across: number; rise: number; turning: number
  /** How high above the ground it is, and how high it has been told to be, in squares. */
  above: number; height: number
  /** How fast the rotor or propeller turns, how far the wheels are down, and how far the bomb doors are open, each from 0 to 1. */
  rev: number; gear: number; doors: number
  /** Where a gun that turns points, to the right of the nose, and how far it is raised. For a fixed gun, where this round will go. */
  turret: number; gun: number
  /** Shots so far, and seconds since the last one. The same for rockets and bombs. */
  shots: number; since: number; rockets: number; sinceRocket: number; bombs: number; sinceBomb: number
  /** Missiles so far, and seconds since the last one. */
  missiles?: number; sinceMissile?: number
  /** Seconds the bomb doors stay open. */
  opening: number
  /** A plane that has passed its point flies on before it turns back. */
  out: boolean
  /** While it falls: how fast it goes over the map, and which way it spins. */
  falling: { x: number; y: number; spin: number } | null
  /** Seconds since it hit the ground as a wreck, or null. */
  wreck: number | null
}
export type AircraftField = {
  /** False where it cannot taxi or set down. Asked for its middle only, near the ground. */
  free?: (x: number, y: number, aircraft: Aircraft) => boolean
  /** How high the ground is. Without it the ground is flat at 0. */
  groundAt?: (x: number, y: number) => number
}
export type AircraftOrders = {
  /** A point to fly to. A helicopter stops there. A plane flies past it and comes round again. */
  go?: Point | null
  /** How near counts as there, in squares. Without it 8 metres for a helicopter and 30 for a plane. */
  near?: number
  /** How high to fly, in squares above the ground. 0 lands. Left out, it stays as it was told last. */
  height?: number
  /** Where the guns should point. A fixed gun only takes it when it is just ahead, so give it in every step. */
  aim?: Point | null
  /** Sticks, from -1 to 1: ahead or back (a plane: faster or slower), right or left, and a helicopter sideways. */
  drive?: number; turn?: number; aside?: number
}
/** A shot, rocket or bomb on its way. Move it as a `Shot` of a vehicle. */
export type AircraftShot = Omit<Shot, 'kind'> & { kind: AircraftName; weapon: 'gun' | 'rockets' | 'bombs' | 'missiles' }

/** A new aircraft. Above the ground it is already flying at that height, and on the ground it stands with its engine off. */
export function makeAircraft(name: AircraftName, { x, y, z, yaw = 0, unit = 1.2 }: { x: number; y: number; z?: number; yaw?: number; unit?: number }, field: AircraftField = {}): Aircraft {
  if (!Object.hasOwn(AIRCRAFT, name)) throw Error(`No aircraft is called ${name}. There are ${Object.keys(AIRCRAFT).join(', ')}`)
  const k: AircraftKind = AIRCRAFT[name], ground = field.groundAt?.(x, y) ?? 0, high = Math.max(0, (z ?? ground) - ground), up = high * unit > 0.05
  return { kind: name, unit, x, y, z: ground + high, yaw, pitch: up ? 0 : k.sit, bank: 0, speed: up && k.air === 'wing' ? 0.8 * k.speed / unit : 0, across: 0, rise: 0, turning: 0, above: high, height: high, rev: up ? 1 : 0, gear: high * unit > 5 ? 0 : 1, doors: 0, turret: 0, gun: 0, shots: 0, since: NEVER, rockets: 0, sinceRocket: NEVER, bombs: 0, sinceBomb: NEVER, opening: 0, out: false, falling: null, wreck: null }
}

/** The sticks that take it to a point, and whether it is there, or for a plane just passing. */
function steer(a: Aircraft, k: AircraftKind, to: Point, near: number | undefined): [number, number, boolean] {
  const dx = to.x - a.x, dy = to.y - a.y, far = length(dx, dy) * a.unit, within = near === undefined ? k.air === 'wing' ? 30 : 8 : near * a.unit, off = turnTo(a.yaw, bearing(dx, dy)), there = far <= within
  if (k.air === 'rotor') return there ? [0, 0, true] : [Math.max(0, 1 - Math.abs(off) / 0.5) * Math.min(1, Math.sqrt(1.4 * k.brake * (far - within + 0.1)) / k.speed), clamp(off * 3, -1, 1), false]
  const turn = clamp(off * 2.6, -1, 1)
  if (a.above * a.unit <= 0.05) return [there ? 0 : 1, turn, there]
  const round = a.speed * a.unit / k.steer
  // Past it, or inside the circle it flies, where it would go round for ever: straight on for a while, and then round.
  if (a.out && far > 2.5 * round + within) a.out = false
  if (a.out) return [1, 0, false]
  if (there || far < 2 * round * Math.abs(facing(off).y) - within) { a.out = true; return [1, 0, there] }
  return [Math.abs(off) > 0.3 ? 0.1 : 1, turn, false]
}

/** Where the gun should go to hit a point, from the nose: to the right and upwards. */
function sight(a: Aircraft, k: AircraftKind, target: Point): [number, number] {
  const [right, up, ahead] = into({ tilt: a.pitch, roll: a.bank, yaw: a.yaw }, target.x - a.x, target.y - a.y, (target.z ?? 1 / a.unit) - a.z).map(n => n * a.unit)
  const x = ahead - k.gun.at[2], y = right - k.gun.at[0], flat = length(x, y), flight = flat / k.gun.shot.speed
  return [bearing(x, y), bearing(Math.max(0.1, flat), up - k.gun.at[1] + FALL * k.gun.shot.drop * flight * flight / 2)]
}
function point(a: Aircraft, k: AircraftKind, target: Point | null | undefined, dt: number) {
  const turns = k.gun.turns
  if (!turns) {
    // Within a few degrees the rounds of a fixed gun go where they are wanted. It takes more below, so that a plane can strafe.
    const [yaw, pitch] = target ? sight(a, k, target) : [0, 0], takes = Math.abs(yaw) < 5 * D && pitch > -20 * D && pitch < 10 * D
    a.turret = takes ? yaw : 0; a.gun = takes ? pitch : 0
  } else if (target !== undefined) {
    const [yaw, pitch] = target ? sight(a, k, target) : [0, 0], want = clamp(yaw, -turns.arc, turns.arc)
    // A turret goes round the short way. A gun under the nose cannot go past behind.
    const by = turns.arc > 3 ? turnTo(a.turret, want) : want - a.turret
    a.turret = turnTo(0, a.turret + clamp(by, -turns.turn * dt, turns.turn * dt))
    a.gun = clamp(a.gun + clamp(pitch - a.gun, -turns.lift * dt, turns.lift * dt), turns.down, turns.up)
  }
}

/** One step of the game for one aircraft. It changes the aircraft, and gives back true once a helicopter is where `go` sends it, and for a plane
 *  in the step in which it passes the point. */
export function stepAircraft(a: Aircraft, orders: AircraftOrders, dt: number, field: AircraftField = {}): boolean {
  const k: AircraftKind = AIRCRAFT[a.kind], u = a.unit, plane = k.air === 'wing', ground = (x: number, y: number) => field.groundAt?.(x, y) ?? 0
  a.since += dt; a.sinceRocket += dt; a.sinceBomb += dt; if (a.sinceMissile !== undefined) a.sinceMissile += dt
  a.opening = Math.max(0, a.opening - dt); a.doors = toward(a.doors, a.opening > 0 ? 1 : 0, dt / 0.7)
  if (a.wreck !== null) { a.wreck += dt; return false }
  if (a.falling) { fall(a, k, dt, ground); return false }
  if (orders.height !== undefined) a.height = Math.max(0, num(orders.height))
  // In here: metres, and the builder's way of flying.
  const h = a.above * u, hold = a.height * u, air = h > 0.05
  const way = orders.go ? steer(a, k, orders.go, orders.near) : null
  if (!orders.go) a.out = false
  let [drive, turn] = way ?? [clamp(num(orders.drive), -1, 1), clamp(num(orders.turn), -1, 1)]
  const on = hold > 0 || air || plane && drive > 0
  a.rev = toward(a.rev, on ? 1 : 0, dt / (on ? 3.5 : 7))
  let speed = a.speed * u, rise = a.rise * u, across = a.across * u
  const was = speed
  if (!plane) {
    const up = a.rev > 0.95 && (hold > 0 || h > 0.02), free = up && h > 1.2
    if (!free) drive = turn = 0
    const aside = free && !way ? clamp(num(orders.aside), -1, 1) : 0, want = (drive > 0 ? k.speed : k.back) * drive, slower = Math.abs(want) < Math.abs(speed) || want * speed < 0
    speed = toward(speed, want, (slower ? k.brake : k.power) * dt); across = toward(across, aside * k.back, k.power * dt)
    a.turning = toward(a.turning, turn * k.steer, 1.8 * dt)
    let w = up ? clamp((hold - h) * 0.8, h < 4 ? -1.4 : -k.climb * 0.7, k.climb) : -2
    if (!hold) w = Math.min(w, -0.4)
    rise = h > 0 || w > 0 ? toward(rise, w, 5 * dt) : 0
    const k_ = ease(2.6, dt), sway = up && h > 0.3 ? 1 : 0
    a.pitch += (-sway * clamp(speed / k.speed * 0.2 + (speed - was) / Math.max(dt, 1e-4) * 0.022, -0.35, 0.42) - a.pitch) * k_
    a.bank += (sway * clamp(bearing(FALL, speed * a.turning) * 0.75 + across / k.back * 0.2, -0.7, 0.7) - a.bank) * k_
  } else {
    const land = hold <= 0, want = air ? land ? k.stall * 1.12 : k.stall * 1.3 + (k.speed - k.stall * 1.3) * (drive + 1) / 2 : hold > 0 && a.rev > 0.9 ? k.speed : Math.max(0, drive) * 11 * a.rev
    speed = toward(speed, want, (want < speed ? air ? k.brake * 0.8 : k.brake : k.power) * dt)
    const most = air ? k.steer * Math.min(1, speed / k.stall - 0.6) : 28 * D * Math.min(1, speed / 4)
    a.turning = toward(a.turning, turn * most, (air ? 0.9 : 1.5) * dt)
    const lift = air || hold > 0 && speed > k.stall * 1.08
    const w = !lift ? 0 : land ? h > 8 ? -Math.min(8, h * 0.25 + 2) : -Math.max(0.7, h * 0.3) : clamp((hold - h) * 0.5, -k.climb * 1.4, k.climb)
    rise = lift ? toward(rise, h < 12 && !land && air ? Math.max(w, 2) : w, k.pull * dt) : h > 0 ? -1 : 0
    const nose = lift ? bearing(Math.max(10, speed), rise) + (air ? 0.03 * k.stall / Math.max(k.stall, speed) : 0) : k.sit * (1 - clamp((speed - k.stall * 0.45) / (k.stall * 0.4), 0, 1))
    a.pitch += (nose - a.pitch) * ease(4, dt)
    a.bank += ((air ? clamp(bearing(FALL, speed * a.turning), -1.3, 1.3) : 0) - a.bank) * ease(5, dt)
  }
  a.yaw = turnTo(0, a.yaw + a.turning * dt)
  const along = plane ? Math.sqrt(Math.max(0, speed * speed - rise * rise)) : speed, nose = facing(a.yaw)
  const x = a.x + (nose.x * along - nose.y * across) * dt / u, y = a.y + (nose.y * along + nose.x * across) * dt / u
  if (field.free && h < 3 && !field.free(x, y, a)) speed = across = 0
  else { a.x = x; a.y = y }
  const floor = ground(a.x, a.y)
  // On the ground it goes with the ground. In the air it holds its height above it.
  a.z = Math.max(floor, (air || rise > 0 ? a.z : floor) + rise * dt / u)
  if (a.z === floor && rise < 0) rise = 0
  a.above = a.z - floor; a.speed = speed / u; a.rise = rise / u; a.across = across / u
  a.gear = toward(a.gear, a.above * u > 5 && hold > 0 ? 0 : 1, dt / 2.4)
  point(a, k, orders.aim, dt)
  return !!way?.[2]
}

function fall(a: Aircraft, k: AircraftKind, dt: number, ground: (x: number, y: number) => number) {
  const f = a.falling!, plane = k.air === 'wing', drag = 1 - ease(plane ? 0.05 : 0.35, dt), u = a.unit
  f.x *= drag; f.y *= drag
  a.rise = Math.max(a.rise - FALL * (plane ? 0.8 : 0.62) * dt / u, -(plane ? 60 : 26) / u)
  a.x += f.x * dt; a.y += f.y * dt; a.z += a.rise * dt; a.rev = toward(a.rev, 0.25, dt * 0.25); a.speed = length(f.x, f.y)
  if (plane) { a.bank = turnTo(0, a.bank + 1.6 * f.spin * dt); a.pitch = toward(a.pitch, bearing(Math.max(0.1, a.speed), a.rise), 0.8 * dt) }
  else { a.yaw = turnTo(0, a.yaw + 2.6 * f.spin * Math.min(1, Math.max(0, -a.rise * u) / 6 + 0.2) * dt); a.pitch = toward(a.pitch, -0.3, 0.3 * dt); a.bank = toward(a.bank, 0.25 * f.spin, 0.4 * dt) }
  const floor = ground(a.x, a.y)
  a.above = Math.max(0, a.z - floor)
  if (a.z > floor + 0.4 / u) return
  Object.assign(a, { z: floor, above: 0, pitch: 0, bank: 0, speed: 0, across: 0, rise: 0, turning: 0, rev: 0, height: 0, gear: 1, doors: 0, opening: 0, falling: null, wreck: 0 })
}

/** Hit for good: it falls, and is a wreck where it hits the ground. Call `stepAircraft` as before. */
export function downed(a: Aircraft) {
  if (a.wreck !== null || a.falling) return
  const nose = facing(a.yaw)
  a.falling = { x: nose.x * a.speed - nose.y * a.across, y: nose.y * a.speed + nose.x * a.across, spin: (a.shots + a.rockets + a.bombs) % 2 ? -1 : 1 }
  a.height = 0
}

/** A shot that leaves `from`, a place on the aircraft, towards `turret` and `gun` from the nose. */
function send(a: Aircraft, from: Three, turret: number, gun: number, { speed, drop, boom }: Flies, weapon: AircraftShot['weapon'], carry = 0): AircraftShot {
  const lies = { tilt: a.pitch, roll: a.bank, yaw: a.yaw }, m = 1 / a.unit, t = facing(turret), g = facing(gun), [x, y, z] = outOf(lies, ...from), [vx, vy, vz] = outOf(lies, g.x * t.y, g.y, g.x * t.x)
  const fast = speed * m + carry, at = { x: a.x + x * m, y: a.y + y * m, z: a.z + z * m }
  return { ...at, vx: vx * fast, vy: vy * fast, vz: vz * fast, fall: FALL * drop * m, boom, kind: a.kind, weapon, from: at }
}

/** Fires the guns, and gives back the round. Null between two rounds. Call it in every step that the trigger is held. */
export function fireAircraft(a: Aircraft): AircraftShot | null {
  const { gun }: AircraftKind = AIRCRAFT[a.kind], late = a.since - gun.reload
  if (a.wreck !== null || a.falling || late < -1e-9) return null
  a.since = late > 0 && late < 0.05 ? late : 0
  const [side, raise, on] = gun.muzzles[a.shots++ % gun.muzzles.length], t = facing(a.turret), g = facing(a.gun), reach = gun.long * g.x + on
  return send(a, [gun.at[0] + reach * t.y + side * t.x, gun.at[1] + gun.long * g.y + raise, gun.at[2] + reach * t.x - side * t.y], a.turret, a.gun, gun.shot, 'gun')
}

/** Lets one rocket or bomb go. Null when it has none, or not yet. Call it in every step that the button is held: bomb doors open first. */
export function release(a: Aircraft, what: 'rockets' | 'bombs' | 'missiles'): AircraftShot | null {
  const k: AircraftKind = AIRCRAFT[a.kind]
  if (a.wreck !== null || a.falling) return null
  if (what === 'missiles') {
    const t = k.missiles
    if (!t || (a.sinceMissile ?? NEVER) < 0.7 - 1e-9) return null
    a.sinceMissile = 0
    const n = a.missiles ?? 0
    a.missiles = n + 1
    return { ...send(a, t.at[n % t.at.length], 0, 0, { speed: 0, drop: 0, boom: t.boom }, 'missiles', Math.max(60 / a.unit, a.speed)), guide: { turn: 95 * D, top: 390, push: 250 } }
  }
  if (what === 'rockets') {
    const r = k.rockets
    if (!r || a.sinceRocket < r.reload - 1e-9) return null
    a.sinceRocket = 0
    return send(a, r.at[a.rockets++ % r.at.length], 0, -0.02, r.shot, 'rockets', Math.max(0, a.speed))
  }
  const b = k.bombs
  if (!b || a.above * a.unit <= 0.05) return null
  if (b.doors) { a.opening = 2; if (a.doors < 0.8) return null }
  // One stick after another.
  if (a.sinceBomb < (a.bombs && a.bombs % b.many === 0 ? 1.5 : b.reload) - 1e-9) return null
  a.sinceBomb = 0
  const nose = facing(a.yaw), [x, y, z] = outOf({ tilt: a.pitch, roll: a.bank, yaw: a.yaw }, ...b.at[a.bombs++ % b.at.length]), m = 1 / a.unit, at = { x: a.x + x * m, y: a.y + y * m, z: a.z + z * m }
  return { ...at, vx: nose.x * a.speed - nose.y * a.across, vy: nose.y * a.speed + nose.x * a.across, vz: a.rise, fall: FALL * m, boom: b.shot.boom, kind: a.kind, weapon: 'bombs', from: at }
}
