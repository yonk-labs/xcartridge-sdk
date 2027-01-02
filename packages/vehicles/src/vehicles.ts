// Tanks, armed cars, hover tanks, artillery, steam vehicles and the cars of a train as rules with no screen: where each one is, how fast it goes, where its turret points and when it can fire.
//
// Units: x grows right and y grows down the map, in squares of `unit` metres. z grows up, in squares too. Angles are radians: 0 looks along +x
// and a positive turn goes right, for the turret as well. Speeds are per second. Those of `VEHICLES` are the real ones, in metres.
//
// The same calls give the same numbers in every browser: no clock, no Math.random, and no Math.sin, Math.hypot or Math.exp, because engines
// round those differently.
import { bearing, facing, turnTo } from '../../common/src/angles.js'
import { clamp, ease, into, length, num, outOf } from './turn.js'

const D = Math.PI / 180, FALL = 9.8, NEVER = 99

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
  /** How high it floats above the ground, and how soon it stops sliding in a bend: less slides more. */
  hover?: { high: number; slide: number }
  /** Where the rounds leave, right and up from the end of the barrel, in turn. */
  muzzles?: [number, number][]
  /** Where the turret turns: right, up and ahead of the middle. Then where the gun tilts, up and ahead of that, and how long it is from there. */
  mount: { right: number; up: number; ahead: number }; gun: { up: number; ahead: number; long: number }
  /** How far the gun turns to either side. Past that the whole gun is turned, if it can turn. Left out: all round. */
  arc?: number
  /** It shoots in an arc: how high it points at least when it has somewhere to shoot at. The shell is given the powder to come down there. */
  lob?: number
  /** Seconds to unfold before it can fire, and to fold up before it can drive. */
  deploy?: number
  /** A rocket launcher: how many it holds, the seconds until it is full again, and how far the rockets stray. */
  rounds?: number; refill?: number; scatter?: number
  /** Guided missiles, for `fireMissile`. `at`: the tubes, right, up and ahead of the turret, or of the gun when `onGun`. */
  missiles?: { at: [number, number, number][]; onGun?: boolean; reload: number; boom: number; guide: Guide }
  /** The shell itself steers: see `homeShot`. */
  guide?: Guide
  /** It has no gun: `fire` gives null, and nothing is on target. */
  unarmed?: boolean
  /** It runs on rails: only `stepTrain` moves it. */
  rail?: boolean
  /** A second gun at the other end, the same as the first but turned round. Each covers its own end and both sides. */
  twin?: boolean
  /** An airship: how fast it climbs and sinks. `high` of the orders says how high it goes. */
  climb?: number
}
/** How a missile steers: how fast it turns, in radians a second, how fast it gets, and how fast it speeds up, in metres. */
export type Guide = { turn: number; top: number; push: number }
const kind = (name: string, [speed, back, power, brake]: number[], steer: number | [number, number], [turn, lift, down, up]: number[], reload: number, auto: boolean, [fast, drop, boom]: number[], [front, rear, side, tall]: number[], track: number, [right, high, ahead]: number[], [raised, on, long]: number[], more: Pick<VehicleKind, 'hover' | 'muzzles' | 'arc' | 'lob' | 'deploy' | 'rounds' | 'refill' | 'scatter' | 'missiles' | 'guide' | 'unarmed' | 'rail' | 'twin' | 'climb'> = {}): VehicleKind =>
  ({ name, speed, back, power, brake, ...typeof steer === 'number' ? { steer: steer * D } : { steer: 0, wheels: { base: steer[0], lock: steer[1] * D } }, turn: turn * D, lift: lift * D, down: down * D, up: up * D, reload, auto, shot: { speed: fast, drop, boom }, size: { front, back: rear, side, tall }, track, mount: { right, up: high, ahead }, gun: { up: raised, ahead: on, long }, ...more })
const D2R = D, homing = (turn: number, top: number, push: number): Guide => ({ turn: turn * D2R, top, push })
const tubes = (at: [number, number, number][], reload: number, boom: number, guide = homing(75, 230, 190), onGun?: boolean): VehicleKind['missiles'] => ({ at, reload, boom, guide, onGun })
const engine = (name: string, size: number[], speed = 13) => kind(name, [speed, speed && 6, 2.2, 3.8], 0, [0, 0, 0, 0], 1, false, [0, 0, 0], size, 0.72, [0, 2, 0], [0, 0, 0], { unarmed: true, rail: true }), car = (name: string, size: number[]) => engine(name, size, 0)
/** Every vehicle there is, with real numbers, in the order of the line above. Speeds, turret and gun are the builder's, and the sizes were measured on the models. */
export const VEHICLES = {
  sherman: kind('Sherman M4A3', [11.6, 3, 2.4, 5], 32, [24, 9, -10, 25], 3.5, false, [110, 0.2, 1.5], [3.01, 3.03, 1.37, 2.9], 1.095, [0, 1.905, 0.3], [0.37, 0.66, 2.37]),
  panther: kind('Panther Ausf. G', [12.8, 3, 2.6, 5], 30, [18, 7, -8, 18], 4.5, false, [150, 0.15, 1.7], [3.58, 3.81, 1.68, 3], 1.29, [0, 1.94, 0.35], [0.37, 0.93, 3.96]),
  t72: kind('T-72', [16.7, 1.2, 2.8, 5], 32, [18, 6, -6, 14], 7, false, [170, 0.15, 1.9], [3.52, 3.8, 1.75, 2.2], 1.395, [0, 1.47, 0.3], [0.33, 0.98, 4.725]),
  m1a1: kind('M1A1 Abrams', [18.5, 11, 3.6, 6], 38, [40, 20, -10, 20], 6, false, [170, 0.15, 1.9], [3.95, 3.99, 1.92, 2.7], 1.42, [0, 1.5, 0.25], [0.36, 1.18, 4.405]),
  bradley: kind('M2 Bradley', [17, 4, 3, 6], 38, [60, 60, -9, 59], 0.3, true, [170, 0.1, 0.35], [3.34, 3.48, 1.67, 2.8], 1.33, [0.26, 1.95, -0.1], [0.3, 0.78, 2.055], { missiles: tubes([[-1.2, 0.52, 0.64], [-1.2, 0.32, 0.64]], 8, 2.4) }),
  bmp2: kind('BMP-2', [18, 3, 3.2, 6], 40, [30, 35, -5, 74], 0.2, true, [165, 0.1, 0.4], [3.4, 3.45, 1.55, 2.2], 1.275, [0, 1.53, -0.05], [0.2, 0.84, 2.305], { missiles: tubes([[0, 0.7, 0.46]], 10, 2.2) }),
  humvee: kind('Humvee with a .50', [27, 6, 4.2, 8], [3.3, 33], [110, 90, -20, 50], 0.12, true, [180, 0.1, 0], [2.55, 2.7, 1.36, 2.6], 0.91, [0, 1.83, -0.2], [0.4, 0.46, 1.175]),
  avenger: kind('Avenger', [24.5, 6, 3.6, 7.5], [3.3, 33], [100, 60, -4, 68], 0.07, true, [190, 0.1, 0], [2.55, 2.7, 1.36, 3], 0.91, [0, 1.2, -1.36], [1, 0, 1.115], { muzzles: [[0.66, -0.31]], missiles: tubes([0.1, -0.1].flatMap(y => [0.57, 0.75].flatMap((x): [number, number, number][] => [[-x, y, 0.82], [x, y, 0.82]])), 1.5, 1.7, homing(110, 300, 220), true) }),
  tow: kind('TOW on a tripod', [0, 0, 0, 1], 0, [45, 25, -20, 30], 9, false, [230, 0, 2.4], [1.1, 1.12, 1, 1.3], 0.7, [0, 0.74, 0], [0.27, 0, 1.1], { guide: homing(75, 230, 190) }),
  jeep: kind('Jeep with a .50', [28, 6, 4.5, 8], [2.03, 30], [120, 90, -20, 60], 0.12, true, [180, 0.1, 0], [1.71, 1.79, 0.85, 2], 0.62, [0, 0.56, -0.5], [1.3, 0.06, 1.175]),
  halftrack: kind('Sd.Kfz. 251 half-track', [14.6, 3, 2.8, 6], [3, 28], [110, 90, -12, 45], 0.07, true, [190, 0.1, 0], [3, 2.83, 1.08, 2.4], 0.8, [0, 1.75, 0.46], [0.24, 0.08, 0.785]),
  hovertank: kind('Hover tank', [21, 11, 5, 7], 48, [45, 30, -10, 24], 3, false, [300, 0, 1.8], [3.5, 3.76, 2.34, 2.9], 1.2, [0, 1.84, -0.35], [0.42, 1, 3.96], { hover: { high: 0.42, slide: 1.5 } }),
  skimmer: kind('Hover scout', [32, 14, 10, 11], 80, [130, 110, -14, 55], 0.13, true, [220, 0, 0], [3.05, 2.95, 2.42, 2.4], 1.2, [0, 1.61, -0.62], [0.26, 0.3, 1.53], { hover: { high: 0.45, slide: 1.1 }, muzzles: [[-0.5, 0], [0.5, 0]] }),
  // Guns that are towed stand where they are put. Their crews turn the ones that can turn.
  bombard: kind('Bombard', [0, 0, 1, 1], 4, [3, 3, -2, 14], 14, false, [75, 0.8, 0], [1.95, 3.251, 2.03, 1], 1.319, [0, 0.3, 0], [0.48, -0.6, 2.35], { arc: 2 * D }),
  culverin: kind('Field gun of the 1470s', [0, 0, 1, 1], 18, [6, 6, -6, 22], 9, false, [75, 0.8, 0], [0.716, 2.332, 1.432, 1.488], 0.931, [0, 1.1, 0.1], [0, 0, 1.3], { arc: 2 * D }),
  fr6: kind('French 6-pounder', [0, 0, 1, 1], 18, [6, 7, -6, 24], 7, false, [75, 0.8, 0], [0.705, 2.395, 1.393, 1.396], 0.905, [0, 1.125, 0.12], [0, 0, 1.04], { arc: 2 * D, lob: 19 * D }),
  fr12: kind('French 12-pounder', [0, 0, 1, 1], 18, [6, 7, -6, 24], 9, false, [75, 0.8, 0], [0.77, 2.645, 1.393, 1.525], 0.905, [0, 1.19, 0.12], [0, 0, 1.4], { arc: 2 * D, lob: 19 * D }),
  uk9: kind('British 9-pounder', [0, 0, 1, 1], 18, [6, 7, -6, 24], 8, false, [75, 0.8, 0], [0.745, 2.959, 1.402, 1.475], 0.911, [0, 1.165, 0.12], [0, 0, 1.18], { arc: 2 * D, lob: 19 * D }),
  ukhowitzer: kind('British 5½-inch howitzer', [0, 0, 1, 1], 18, [6, 7, -6, 46], 9, false, [65, 0.8, 1.2], [0.69, 2.959, 1.402, 1.346], 0.911, [0, 1.1, 0.12], [0, 0, 0.53], { arc: 2 * D, lob: 36 * D }),
  pr6: kind('Prussian 6-pounder', [0, 0, 1, 1], 18, [6, 7, -6, 24], 7, false, [75, 0.8, 0], [0.715, 2.395, 1.393, 1.416], 0.905, [0, 1.135, 0.12], [0, 0, 1.17], { arc: 2 * D, lob: 19 * D }),
  napoleon: kind('12-pounder Napoleon', [0, 0, 1, 1], 18, [6, 6, -6, 24], 8, false, [85, 0.6, 1], [0.725, 2.959, 1.402, 1.436], 0.911, [0, 1.145, 0.12], [0, 0, 1.02], { arc: 2 * D, lob: 20 * D }),
  parrott: kind('10-pounder Parrott rifle', [0, 0, 1, 1], 18, [6, 6, -6, 24], 8, false, [100, 0.4, 0.9], [0.725, 2.959, 1.402, 1.436], 0.911, [0, 1.145, 0.12], [0, 0, 1.16], { arc: 2 * D, lob: 20 * D }),
  m2a1: kind('M2A1 105 mm howitzer', [0, 0, 1, 1], 14, [12, 14, -5, 66], 5, false, [120, 0.2, 2], [1.18, 3.58, 2.415, 1.53], 1.57, [0, 0.66, 0], [0.4, -0.08, 1.57], { arc: 23 * D, lob: 46 * D }),
  qf25: kind('25-pounder', [0, 0, 1, 1], 45, [12, 14, -5, 45], 4, false, [120, 0.2, 1.7], [1.16, 2.856, 0.984, 1.639], 0.64, [0, 0.82, 0], [0.39, 0, 1.9], { arc: 4 * D, lob: 42 * D }),
  lefh18: kind('10.5 cm leFH 18', [0, 0, 1, 1], 13, [12, 13, -5, 42], 5, false, [120, 0.2, 2], [1.2, 3.226, 2.105, 1.714], 1.368, [0, 0.74, 0.04], [0.44, -0.1, 2.42], { arc: 28 * D, lob: 42 * D }),
  zis3: kind('ZiS-3 76 mm gun', [0, 0, 1, 1], 22, [18, 14, -5, 37], 3, false, [150, 0.2, 1.4], [0.91, 2.981, 1.825, 1.307], 1.186, [0, 0.56, 0.02], [0.32, -0.12, 2.65], { arc: 27 * D }),
  flak88: kind('8.8 cm Flak 36', [0, 0, 1, 1], 0, [30, 18, -3, 85], 3, false, [190, 0.15, 1.7], [2.553, 2.553, 2.369, 2.079], 1.54, [0, 1.02, 0], [0.62, -0.28, 3.95]),
  priest: kind('M7 Priest', [10.7, 3, 2.3, 5], 30, [12, 12, -5, 35], 5, false, [120, 0.2, 2], [3.009, 2.97, 1.36, 2.575], 1.09, [0.22, 1.5, 0.78], [0.46, 0, 1.75], { arc: 20 * D, lob: 35 * D }),
  wespe: kind('Wespe', [11, 3, 2.4, 5], 34, [12, 12, -5, 42], 5, false, [120, 0.2, 2], [2.41, 2.536, 1.12, 2.142], 0.85, [0, 1.42, -0.55], [0.44, -0.1, 2.42], { arc: 17 * D, lob: 40 * D }),
  katyusha: kind('BM-13 Katyusha', [19, 4, 3, 6], [3.9, 30], [9, 9, 8, 45], 0.4, true, [130, 0.3, 1.7], [3.17, 3.6, 1.09, 2.49], 0.82, [0, 0.99, -1.7], [1.12, -0.75, 3.9], { arc: 10 * D, lob: 38 * D, deploy: 1, rounds: 16, refill: 18, scatter: 0.06 }),
  d30: kind('D-30 122 mm howitzer', [0, 0, 1, 1], 0, [25, 14, -7, 70], 4.5, false, [120, 0.2, 2.2], [3.35, 1.749, 3.052, 1.41], 1.984, [0, 0.5, 0], [0.46, -0.12, 3.66], { lob: 46 * D }),
  m198: kind('M198 155 mm howitzer', [0, 0, 1, 1], 9, [12, 13, -5, 72], 7, false, [120, 0.2, 2.8], [1.89, 5.867, 3.114, 1.734], 2.024, [0, 0.8, 0.3], [0.52, -0.62, 5], { arc: 22 * D, lob: 48 * D }),
  m109: kind('M109 155 mm howitzer', [15.6, 3, 2.8, 5.5], 34, [20, 13, -3, 75], 6, false, [120, 0.2, 2.8], [3.2, 3.58, 1.645, 2.96], 1.375, [0, 1.64, -1.2], [0.42, 1.35, 5.35], { lob: 48 * D, deploy: 2 }),
  gvozdika: kind('2S1 Gvozdika', [16.7, 3, 3, 5.5], 36, [22, 14, -3, 70], 5.5, false, [120, 0.2, 2.2], [3.46, 3.755, 1.486, 2.35], 1.216, [0, 1.44, -1.15], [0.36, 0.86, 3.75], { lob: 46 * D }),
  grad: kind('BM-21 Grad', [21, 5, 3.2, 6], [4.2, 31], [18, 14, 0, 55], 0.3, true, [130, 0.3, 1.6], [3.618, 3.787, 1.2, 2.846], 0.93, [0, 1.5, -2.1], [0.62, -0.62, 1.95], { arc: 70 * D, lob: 45 * D, deploy: 1, rounds: 40, refill: 22, scatter: 0.07 }),
  m777: kind('M777 155 mm howitzer', [0, 0, 1, 1], 11, [14, 15, 0, 71], 6, false, [120, 0.2, 2.8], [2.72, 4.79, 2.38, 1.254], 1.547, [0, 0.42, -0.15], [0.4, -0.75, 5.35], { arc: 23 * D, lob: 48 * D }),
  pzh2000: kind('PzH 2000', [18.6, 5, 3.2, 6], 36, [28, 18, -2.5, 65], 3, false, [120, 0.2, 2.8], [4.05, 4.137, 1.85, 3.24], 1.58, [0, 1.72, -1.35], [0.5, 1.75, 7.35], { lob: 50 * D }),
  caesar: kind('CAESAR', [27, 5, 3.8, 7], [5.15, 32], [12, 15, 17, 66], 5, false, [120, 0.2, 2.8], [4.57, 4.7, 1.57, 2.977], 1.3, [0, 1.42, -2.75], [1.22, -0.1, 6.85], { arc: 17 * D, lob: 48 * D, deploy: 3 }),
  himars: kind('M142 HIMARS', [26, 5, 3.8, 7], [4.1, 32], [26, 16, 0, 60], 1.1, true, [130, 0.3, 3.4], [3.42, 3.537, 1.5, 2.84], 1.23, [0, 1.4, -1.75], [0.42, -1.2, 3.75], { lob: 50 * D, deploy: 1, rounds: 6, refill: 16, scatter: 0.012 }),
  // Steam, and with the speeds of a hundred years before the others.
  jackdaw: kind('Jackdaw steam tricycle', [14, 5.88, 3, 5], [1.94, 29], [0, 0, 0, 0], 1, false, [0, 0, 0], [1.73, 1.44, 0.79, 1.79], 0.656, [0, 1.33, 0], [0, 0, 0], { unarmed: true }),
  regent: kind('Regent steam carriage', [9, 3.78, 3, 5], [2.45, 29], [0, 0, 0, 0], 1, false, [0, 0, 0], [1.88, 1.97, 1.14, 3.18], 0.95, [0, 1.33, 0], [0, 0, 0], { unarmed: true }),
  giltbus: kind('Steam omnibus', [7, 2.94, 3, 5], [3.78, 29], [0, 0, 0, 0], 1, false, [0, 0, 0], [2.91, 3.26, 1.3, 4.1], 1, [0, 1.33, 0], [0, 0, 0], { unarmed: true }),
  brassfort: kind('Citadel land ship', [6, 2.52, 3, 5], [4.02, 29], [46, 29, -7, 33], 2.9, false, [98, 0.5, 1.9], [3.98, 3.08, 1.7, 4.44], 1.3, [0, 2.336, 0.494], [0.767, 0.886, 3.5]),
  scarab: kind('Scarab walker on six legs', [2.35, 0.987, 3, 5], 31, [0, 0, 0, 0], 1, false, [0, 0, 0], [2.34, 2.31, 2.5, 3.15], 1.5, [0, 1.33, 0], [0, 0, 0], { unarmed: true }),
  aerostat: kind('Aurora airship', [11, 4.62, 3, 5], 31, [0, 0, 0, 0], 1, false, [0, 0, 0], [6.05, 5.94, 2.98, 6.38], 1, [0, 1.33, 0], [0, 0, 0], { unarmed: true, climb: 2.5 }),
  // The railway. `makeTrain` couples them. The engines have their tender with them.
  pioneer: engine('Pioneer 0-2-2 of the 1820s', [2.7, 2.7, 1.33, 4.4]),
  upright: engine('Upright boiler 0-4-0 of the 1830s', [2.5, 2.5, 1.33, 4.79]),
  prairie: engine('Western 4-4-0 of the 1860s', [5.3, 11.81, 1.51, 4.47]),
  switcher: engine('Tank engine 0-6-0 of the 1880s', [4, 4, 1.51, 3.81]),
  consolidation: engine('Consolidation 2-8-0 of the 1890s', [6.2, 14.175, 1.51, 4.35]),
  pacific: engine('Pacific 4-6-2 of the 1900s', [6.9, 14.875, 1.51, 4.64]),
  coach: car('Passenger coach', [7.5, 7.5, 1.58, 4.3]),
  supply: car('Supply car', [5.7, 5.7, 1.47, 3.13]),
  warcar: kind('Armoured car with two guns', [0, 0, 2.2, 3.8], 0, [46, 24, -6, 31], 3, false, [100, 0.5, 1.65], [7, 7, 2.07, 3.97], 0.72, [0, 2.46, 3.61], [0.48, 0.807, 2.497], { rail: true, twin: true }),
  caboose: car('Caboose', [4.9, 4.9, 1.58, 4.75]),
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
  /** A gun that folds: from 0, ready for the road, to 1, ready to fire. Left out: 1. */
  set?: number
  /** A rocket launcher: rockets left. Left out: full. */
  rounds?: number
  /** Where a gun that shoots in an arc was last told to shoot. */
  mark?: Required<Point> | null
  /** Missiles so far, and seconds since the last one. */
  missiles?: number; sinceMissile?: number
  /** A car that backs up to reach a point beside it. */
  backing: boolean
  /** What floats goes on the way it went for a while: its speed on the map. */
  slide?: { x: number; y: number }
  /** An airship: how high it is over the ground, in squares. */
  up?: number
  /** The gun at the other end of an armoured car, with numbers as for the first. `rests`: the gun that cannot reach what they aim at. */
  twin?: { turret: number; gun: number; shots: number; since: number; rests?: 'first' | 'twin' }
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
  /** An airship: how many squares over the ground it should be. Left out, it stays at its height. */
  high?: number
}
/** A shot on its way: where it is and how fast it flies, in squares a second. Each step, move it and take `fall * dt` off `vz`. */
export type Shot = {
  x: number; y: number; z: number; vx: number; vy: number; vz: number; fall: number
  /** How big its blast is, for `boom` of `vehicles-view`. 0 for bullets, which do not go off. */
  boom: number
  /** A missile: give it to `homeShot` in every step, before you move it. */
  guide?: Guide
  kind: VehicleName
  /** Where the barrel begins, inside the turret. Look for walls and people from here on: the gun may reach over them already. */
  from: Required<Point>
}

type Three = [number, number, number]
const at = (v: Vehicle, p: Point): Three => into(v, p.x - v.x, p.y - v.y, (p.z ?? v.z + 1 / v.unit) - v.z).map(n => n * v.unit) as Three

/** A new vehicle. `unit` is how many metres a square has: 1.2 as in `places`, unless you say so. */
export function makeVehicle(name: VehicleName, { x, y, z = 0, yaw = 0, unit = 1.2 }: { x: number; y: number; z?: number; yaw?: number; unit?: number }, field: Field = {}): Vehicle {
  if (!Object.hasOwn(VEHICLES, name)) throw Error(`No vehicle is called ${name}. There are ${Object.keys(VEHICLES).join(', ')}`)
  const v: Vehicle = { kind: name, unit, x, y, z, yaw, tilt: 0, roll: 0, speed: 0, turning: 0, wheel: 0, left: 0, right: 0, dip: 0, turret: 0, gun: 0, shots: 0, since: NEVER, wreck: null, backing: false }
  if ((VEHICLES[name] as VehicleKind).twin) v.twin = { turret: Math.PI, gun: 0, shots: 0, since: NEVER }
  if ((VEHICLES[name] as VehicleKind).climb) v.up = 0
  settle(v, field, 1)
  return v
}

/** Lies on the slope under it. */
function settle(v: Vehicle, { groundAt }: Field, much: number) {
  if (!groundAt) return
  // An airship does not lean on anything. Once it is down it lies as any other.
  if (v.up) { v.z = groundAt(v.x, v.y) + v.up; v.tilt -= v.tilt * much; v.roll -= v.roll * much; return }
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
  // What floats is steered to where it will come to rest.
  const k: VehicleKind = VEHICLES[v.kind], on = k.hover ? 1 / k.hover.slide : 0, dx = to.x - v.x - (v.slide?.x ?? 0) * on, dy = to.y - v.y - (v.slide?.y ?? 0) * on, all = length(dx, dy) * v.unit, far = all - near * v.unit, off = turnTo(v.yaw, bearing(dx, dy))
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

/** Which way the turret and the gun should still go. `end` is -1 for the gun at the other end. */
function off(v: Vehicle, target: Point | null, now: { turret: number; gun: number } = v, end = 1) {
  if (!target) return { turret: turnTo(now.turret, end > 0 ? 0 : Math.PI), gun: -now.gun }
  const { mount, gun, shot, lob, muzzles = [[0, 0]] } = VEHICLES[v.kind] as VehicleKind, [side, raise] = [0, 1].map(i => muzzles.reduce((n, m) => n + m[i], 0) / muzzles.length)
  const [right, up, ahead] = at(v, target), x = ahead - mount.ahead * end, y = right - mount.right - side, far = length(x, y), flight = far / shot.speed
  const reach = Math.max(0.1, far - gun.ahead), rise = up - mount.up - gun.up - raise
  return { turret: turnTo(now.turret, bearing(x, y)), gun: (lob === undefined ? bearing(reach, rise + FALL * shot.drop * flight * flight / 2) : Math.max(lob, bearing(reach, rise) + 12 * D)) - now.gun }
}
/** Of two guns, the one that would have to shoot through the car to reach a point. */
function resting(v: Vehicle, target: Point): 'first' | 'twin' | undefined {
  const [right, , ahead] = at(v, target), { mount } = VEHICLES[v.kind], side = 0.55 * Math.abs(right)
  return ahead - mount.ahead < -side ? 'first' : ahead + mount.ahead > side ? 'twin' : undefined
}

/** Up or down, as fast as it can. Without a `groundAt` the ground is as high as it was. */
function lift(v: Vehicle, to: number, fast: number, dt: number, { groundAt }: Field) {
  const up = v.up!, far = fast / v.unit * dt
  v.up = up + clamp(to - up, -far, far)
  if (!groundAt) v.z += v.up - up
}

/** One step of the game for one vehicle, such as `dt = 1/60`. It changes the vehicle, and gives back true once it is where `to` sends it. */
export function stepVehicle(v: Vehicle, orders: Orders, dt: number, field: Field = {}): boolean {
  const k: VehicleKind = VEHICLES[v.kind], m = 1 / v.unit
  v.since += dt; if (v.twin) v.twin.since += dt
  if (v.sinceMissile !== undefined) v.sinceMissile += dt
  if (v.rounds === 0 && v.since >= k.refill!) delete v.rounds
  if (v.wreck !== null) { v.wreck += dt; if (v.up) lift(v, 0, 6, dt, field); settle(v, field, ease(9, dt)); return false }
  // What cannot move is not sent anywhere.
  const way = orders.to && k.speed && !k.rail ? steer(v, orders.to, Math.max(0.3, orders.near ?? 1)) : undefined
  let [drive, turn] = way ?? (way === null ? [0, 0] : [clamp(num(orders.drive), -1, 1), clamp(num(orders.turn), -1, 1)])
  if (!orders.to) v.backing = false
  if (!k.speed || k.rail) drive = 0
  // What folds up does so before it moves off, and unfolds when it stands.
  if (k.deploy && k.speed) {
    const going = drive !== 0 || turn !== 0 || v.speed !== 0, set = v.set ?? 1
    if (going || set < 1) v.set = clamp(set + (going ? -dt : dt) / k.deploy, 0, 1)
    if (going && v.set! > 0) drive = turn = 0
  }
  // Past what the gun can turn by itself, the whole of it is turned.
  if (k.arc !== undefined && k.steer && !drive && !turn && !way && orders.aim) { const past = off(v, orders.aim).turret + v.turret; if (Math.abs(past) > k.arc) turn = clamp(past / (6 * D), -1, 1) }

  const was = v.speed, swung = v.turning, want = (drive > 0 ? k.speed : k.back) * m * drive * (1 - 0.35 * Math.abs(turn)), rate = (Math.abs(want) < Math.abs(was) || want * was < 0 ? k.brake : k.power) * m * dt
  v.speed += clamp(want - was, -rate, rate)
  // Half of what changed in this step is what counts for the way it went. So long and short steps come to the same place.
  let gone = (was + v.speed) / 2, swing: number
  if (k.wheels) { v.wheel += clamp(turn * k.wheels.lock - v.wheel, -1.6 * dt, 1.6 * dt); const w = facing(v.wheel); swing = w.y / w.x / (k.wheels.base * m) * gone; v.turning = swing }
  else { v.turning += clamp(turn * k.steer - swung, -1.6 * dt, 1.6 * dt); swing = (swung + v.turning) / 2 }
  // What floats follows its nose only little by little.
  let slide = k.hover && { x: v.slide?.x ?? 0, y: v.slide?.y ?? 0 }
  const slid = slide && { ...slide }
  if (slide) {
    const nose = facing(v.yaw), much = ease(k.hover!.slide * (!want || Math.abs(v.speed) < Math.abs(was) ? 3 : 1), dt)
    slide.x += (nose.x * v.speed - slide.x) * much; slide.y += (nose.y * v.speed - slide.y) * much
    if (Math.abs(slide.x) + Math.abs(slide.y) < 1e-3) slide = { x: 0, y: 0 }
    v.slide = slide
  }
  if (gone || swing || slide?.x || slide?.y) {
    const spot = () => { const ahead = facing(v.yaw + swing * dt / 2), go = slide ? { x: (slid!.x + slide.x) / 2, y: (slid!.y + slide.y) / 2 } : { x: ahead.x * gone, y: ahead.y * gone }; return { x: v.x + go.x * dt, y: v.y + go.y * dt, yaw: turnTo(0, v.yaw + swing * dt) } }
    let next = spot()
    if (field.free) {
      const { free } = field, bad = (p: { x: number; y: number; yaw: number }) => stuck(v, free, p.x, p.y, p.yaw), n = bad(next)
      // Whoever stands in something already, because the map changed, may still drive out of it.
      if (n && n > bad(v)) {
        // It slides along a wall when it can, and a tank can still turn in front of one.
        for (const [a, b] of [[gone, 0], [0, k.wheels ? 0 : swing], [0, 0]]) { gone = a; swing = b; if (!a && slide) { slide = undefined; v.slide = { x: 0, y: 0 } } next = spot(); if (!bad(next)) break }
        if (!gone) v.speed = 0
        if (!swing) v.turning = 0
      }
    }
    Object.assign(v, next)
  }
  v.left += (gone + swing * k.track * m) * dt; v.right += (gone - swing * k.track * m) * dt
  if (k.climb && orders.high !== undefined) {
    // It does not come down into a house.
    const { up, z } = v, high = Math.max(0, num(orders.high)), bad = () => field.free && high < up! ? stuck(v, field.free, v.x, v.y, v.yaw) : 0, n = bad()
    lift(v, high, k.climb, dt, field); if (bad() > n) { v.up = up; v.z = z }
  }
  v.dip += (clamp((was - v.speed) / m / Math.max(dt, 1e-4) * 0.009, -0.05, 0.05) - v.dip) * ease(6, dt)
  settle(v, field, ease(9, dt))

  if (orders.aim !== undefined && !k.unarmed) {
    if (v.twin) {
      const { twin } = v; if (orders.aim) { const r = resting(v, orders.aim); if (r) twin.rests = r; else delete twin.rests } else delete twin.rests
      const o = off(v, twin.rests === 'twin' ? null : orders.aim, twin, -1)
      twin.turret = turnTo(0, twin.turret + clamp(o.turret, -k.turn * dt, k.turn * dt)); twin.gun = clamp(twin.gun + clamp(o.gun, -k.lift * dt, k.lift * dt), k.down, k.up)
    }
    const o = off(v, v.twin?.rests === 'first' ? null : orders.aim)
    v.turret = turnTo(0, v.turret + clamp(o.turret, -k.turn * dt, k.turn * dt)); v.gun = clamp(v.gun + clamp(o.gun, -k.lift * dt, k.lift * dt), k.down, k.up)
    if (k.arc !== undefined) v.turret = clamp(v.turret, -k.arc, k.arc)
    if (k.lob !== undefined) v.mark = orders.aim && { x: orders.aim.x, y: orders.aim.y, z: orders.aim.z ?? v.z + 1 / v.unit }
  }
  return way === null
}

/** True when the gun points at it, and can reach it. With two guns, when each that can shoot that way does. */
export function onTarget(v: Vehicle, target: Point) {
  const rest = v.twin && resting(v, target), all = [...rest === 'first' ? [] : [off(v, target)], ...v.twin && rest !== 'twin' ? [off(v, target, v.twin, -1)] : []]
  return v.wreck === null && !(VEHICLES[v.kind] as VehicleKind).unarmed && (v.set ?? 1) >= 1 && all.every(o => Math.abs(o.turret) < 0.6 * D && Math.abs(o.gun) < 0.6 * D)
}
/** 0 just after a shot, 1 when the next one is in. */
export const loaded = (v: Vehicle) => { const { twin } = v; return clamp((twin?.rests === 'first' ? twin.since : twin && !twin.rests ? Math.max(v.since, twin.since) : v.since) / VEHICLES[v.kind].reload, 0, 1) }

/** Fires, and gives back what flies. Null while it is loading, for a wreck, and for what has no gun. For an `auto` gun, call it in every step that
 *  the trigger is held. An armoured car of a train has two guns: call it until it gives null. */
export function fire(v: Vehicle): Shot | null {
  const { reload, mount, gun, shot } = VEHICLES[v.kind], { lob, rounds, scatter, guide, unarmed } = VEHICLES[v.kind] as VehicleKind, late = v.since - reload, { twin } = v
  if (unarmed) return null
  if (twin && v.wreck === null && twin.rests !== 'twin' && twin.since >= reload && (late < -1e-9 || twin.rests === 'first')) {
    // The same gun, seen from the other end.
    const back: Vehicle = { ...v, yaw: turnTo(0, v.yaw + Math.PI), tilt: -v.tilt, roll: -v.roll, turret: turnTo(Math.PI, twin.turret), gun: twin.gun, since: twin.since, twin: undefined }, s = fire(back)
    if (s) { twin.since = back.since; twin.shots++ }
    return s
  }
  if (twin?.rests === 'first' || v.wreck !== null || late < -1e-9 || (v.set ?? 1) < 1 || v.rounds === 0) return null
  if (rounds) v.rounds = (v.rounds ?? rounds) - 1
  // Held down, it keeps its rate of fire whatever the length of a step.
  v.since = late > 0 && late < 0.05 ? late : 0; const { muzzles } = VEHICLES[v.kind] as VehicleKind, [side, raise] = muzzles?.[v.shots % muzzles.length] ?? [0, 0]; v.shots++
  const t = facing(v.turret), g = facing(v.gun), reach = gun.ahead + gun.long * g.x
  const start = gun.ahead, [a, b, c] = outOf(v, mount.right + start * t.y + side * t.x, mount.up + gun.up + raise, mount.ahead + start * t.x - side * t.y)
  const [x, y, z] = outOf(v, mount.right + reach * t.y + side * t.x, mount.up + gun.up + gun.long * g.y + raise, mount.ahead + reach * t.x - side * t.y), [vx, vy, vz] = outOf(v, g.x * t.y, g.y, g.x * t.x), m = 1 / v.unit, fast = shot.speed * m
  const out: Shot = { x: v.x + x * m, y: v.y + y * m, z: v.z + z * m, vx: vx * fast, vy: vy * fast, vz: vz * fast, fall: FALL * shot.drop * m, boom: shot.boom, kind: v.kind, from: { x: v.x + a * m, y: v.y + b * m, z: v.z + c * m }, ...guide && { guide } }
  if (lob !== undefined && v.mark) {
    // The powder that brings it down on the mark, when the barrel points high enough for there to be one. Three times gravity, so a
    // shot across a game's map takes seconds and not half a minute.
    const flat = length(vx, vy), far = length(v.mark.x - out.x, v.mark.y - out.y) * v.unit, over = far * vz / flat - (v.mark.z - out.z) * v.unit
    if (over > 0.2 && far > 1) { const need = Math.sqrt(3 * FALL * far * far / (2 * flat * flat * over)) * m; Object.assign(out, { vx: vx * need, vy: vy * need, vz: vz * need, fall: 3 * FALL * m }) }
  }
  if (scatter) {
    // Stray, but the same every time: from the count of shots, not from chance.
    const stray = (n: number) => (v.shots * n % 1) * 2 - 1, side = stray(0.618034) * scatter, more = 1 + stray(0.754878) * scatter * 0.7, l = length(1, side), was = out.vx
    out.vx = (was - out.vy * side) / l * more; out.vy = (out.vy + was * side) / l * more; out.vz *= more
  }
  return out
}

/** Sends a guided missile from a vehicle that has them: Bradley, BMP-2 and Avenger. Point the turret at the enemy first, and steer it with
 *  `homeShot`. Null while the next one is not in. */
export function fireMissile(v: Vehicle): Shot | null {
  const k: VehicleKind = VEHICLES[v.kind], t = k.missiles
  if (!t || v.wreck !== null || (v.sinceMissile ?? NEVER) < t.reload - 1e-9) return null
  v.sinceMissile = 0
  const [side, up, ahead] = t.at[(v.missiles ?? 0) % t.at.length], yaw = facing(v.turret), g = facing(t.onGun ? v.gun : 0), reach = (t.onGun ? k.gun.ahead : 0) + ahead, high = k.mount.up + (t.onGun ? k.gun.up : 0) + up
  v.missiles = (v.missiles ?? 0) + 1
  const [a, b, c] = outOf(v, k.mount.right + reach * yaw.y + side * yaw.x, high + ahead * g.y, k.mount.ahead + reach * yaw.x - side * yaw.y), [vx, vy, vz] = outOf(v, g.x * yaw.y, g.y, g.x * yaw.x), m = 1 / v.unit, at = { x: v.x + a * m, y: v.y + b * m, z: v.z + c * m }
  return { ...at, vx: vx * 60 * m, vy: vy * 60 * m, vz: vz * 60 * m, fall: 0, boom: t.boom, guide: t.guide, kind: v.kind, from: at }
}

/** One step of a missile, before you move it: it speeds up and turns after its target, as fast as it can. `unit` as for the vehicle that sent it.
 *  Works on what `fire`, `fireMissile` and the aircraft give. Without `guide` it does nothing. */
export function homeShot(s: { x: number; y: number; z: number; vx: number; vy: number; vz: number; guide?: Guide }, target: Point | null, dt: number, unit = 1.2) {
  if (!s.guide) return
  const speed = Math.sqrt(s.vx * s.vx + s.vy * s.vy + s.vz * s.vz), next = Math.min(s.guide.top / unit, speed + s.guide.push / unit * dt)
  let x = s.vx / speed, y = s.vy / speed, z = s.vz / speed
  if (target) {
    const dx = target.x - s.x, dy = target.y - s.y, dz = (target.z ?? s.z) - s.z, far = Math.sqrt(dx * dx + dy * dy + dz * dz) || 1
    const tx = dx / far - x, ty = dy / far - y, tz = dz / far - z, off = Math.sqrt(tx * tx + ty * ty + tz * tz), part = off && Math.min(1, s.guide.turn * dt / off)
    x += tx * part; y += ty * part; z += tz * part
  }
  const l = next / (Math.sqrt(x * x + y * y + z * z) || 1)
  s.vx = x * l; s.vy = y * l; s.vz = z * l
}

/** Knocks it out: the picture blows it up, throws the turret, and lets it burn for 25 seconds. `ago` is for a wreck that was there before: 60 is a cold one. */
export function destroy(v: Vehicle, ago = 0) { if (v.wreck === null) Object.assign(v, { wreck: ago, speed: 0, turning: 0, dip: 0, slide: undefined }) }
/** Whole again, and loaded. */
export function repair(v: Vehicle) { v.wreck = null; v.since = NEVER; delete v.rounds; delete v.set; delete v.sinceMissile; if (v.twin) v.twin.since = NEVER }

/** True for a point of the map under the vehicle, or within `room` squares of it: for people in its way, and for other vehicles. An airship
 *  that is up covers nothing. */
export function covers(v: Vehicle, x: number, y: number, room = 0) {
  if (v.up && v.up * v.unit > 2.5) return false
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
