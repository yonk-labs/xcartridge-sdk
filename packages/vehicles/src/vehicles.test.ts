import { readFileSync } from 'node:fs'
import { expect, test } from 'vitest'
import { covers, destroy, fire, loaded, makeVehicle, onTarget, repair, stepVehicle, struck, VEHICLES, type Field, type Orders, type Vehicle, type VehicleName } from './vehicles.js'

// The guns come after the vehicles, and have tests of their own in artillery.test.ts.
const all = Object.keys(VEHICLES) as VehicleName[], names = all.slice(0, all.indexOf('bombard')), DT = 1 / 60
// The TOW stands on its tripod, and what floats slides, so not every test is for all of them.
const rolls = names.filter(n => VEHICLES[n].speed), grips = rolls.filter(n => !('hover' in VEHICLES[n])), cars = rolls.filter(n => 'wheels' in VEHICLES[n]), tracked = rolls.filter(n => !cars.includes(n))
const run = (v: Vehicle, seconds: number, orders: Orders, field: Field = {}, dt = DT) => { let there = false; for (let i = 0; i < Math.round(seconds / dt); i++) there = stepVehicle(v, orders, dt, field); return there }
const make = (name: VehicleName, more = {}) => makeVehicle(name, { x: 0, y: 0, ...more }), far = (v: Vehicle, x = 0, y = 0) => Math.hypot(v.x - x, v.y - y)

test('each one reaches its own top speed ahead and in reverse, straight on, in metres whatever a square is', () => {
  for (const name of rolls) for (const unit of [1, 1.2]) {
    const v = make(name, { unit, yaw: 0.7 }), k = VEHICLES[name]
    run(v, 12, { drive: 1 })
    expect(v.speed * unit).toBeCloseTo(k.speed, 6); expect(Math.atan2(v.y, v.x)).toBeCloseTo(0.7, 6)
    // Picking up speed evenly takes half of what it covers at full speed.
    if (grips.includes(name)) expect(far(v) * unit).toBeCloseTo(k.speed * 12 - k.speed ** 2 / k.power / 2, 1)
    if (grips.includes(name)) expect([v.left, v.right].map(d => d * unit)).toEqual([expect.closeTo(far(v) * unit, 6), expect.closeTo(far(v) * unit, 6)])
    run(v, 12, { drive: -1 }); expect(v.speed * unit).toBeCloseTo(-k.back, 6)
  }
})
test('it brakes in the distance its brakes need', () => {
  for (const name of grips) {
    const v = make(name, { unit: 1 }), k = VEHICLES[name]
    run(v, 12, { drive: 1 }); const from = v.x; run(v, 8, {})
    expect(v.speed).toBe(0); expect(v.x - from).toBeCloseTo(k.speed ** 2 / k.brake / 2, 0)
  }
})
test('a tank turns on the spot and right is right, and the car needs to roll for it', () => {
  for (const name of tracked) {
    const v = make(name); run(v, 2, { turn: 1 })
    expect(v.yaw).toBeGreaterThan(0.6); expect(far(v)).toBe(0); expect(v.left).toBeGreaterThan(0); expect(v.right).toBeCloseTo(-v.left, 9)
  }
  for (const name of cars) { const car = make(name); run(car, 2, { turn: 1 }); expect([car.yaw, far(car)], name).toEqual([0, 0]) }
  const car = make('humvee'); run(car, 2, { turn: 1 })
  expect(car.wheel).toBeCloseTo(VEHICLES.humvee.wheels!.lock, 6)
  run(car, 1, { drive: 1, turn: 1 }); expect(car.yaw).toBeGreaterThan(0.2); expect(car.y).toBeGreaterThan(0)
  // Backing up with the wheels to the right brings the nose to the left.
  const back = make('humvee'); run(back, 3, { drive: -1, turn: 1 }); expect(back.yaw).toBeLessThan(-0.3)
})
test('it gets to a point anywhere around it, and stands there', () => {
  for (const name of rolls) for (const away of [1.5, 4, 9, 30]) for (let i = 0; i < 24; i++) {
    const a = i * Math.PI / 12 + 0.03, to = { x: Math.cos(a) * away, y: Math.sin(a) * away }, v = make(name)
    let t = 0; while (t < 60 && !stepVehicle(v, { to }, DT)) t += DT
    expect(t, `${name} to ${i} at ${away}`).toBeLessThan(14)
    // What floats glides on a little.
    const floats = !grips.includes(name)
    run(v, floats ? 8 : 4, { to }); expect(v.speed, `${name} to ${i} at ${away}`).toBe(0); expect(far(v, to.x, to.y), name).toBeLessThan(floats ? 1.3 : 1.02)
  }
})
test('nothing gets into a wall, not with a corner either, and it can always turn away and leave', () => {
  const field = { free: (x: number, y: number) => x < 10 && y > -6 }, corners = (v: Vehicle) => { const { front, back, side } = VEHICLES[v.kind].size; return [front, -back].flatMap(a => [side, -side].map(b => [v.x + (Math.cos(v.yaw) * a - Math.sin(v.yaw) * b) / v.unit, v.y + (Math.sin(v.yaw) * a + Math.cos(v.yaw) * b) / v.unit])) }
  for (const name of rolls) {
    const v = make(name)
    let most = 0
    for (let i = 0; i < 2400; i++) { stepVehicle(v, { drive: 1, turn: Math.sin(i / 90) }, DT, field); most = Math.max(most, ...corners(v).flatMap(([x, y]) => [x - 10, -6 - y])) }
    expect(most, name).toBeLessThan(1e-6)
    const straight = make(name); run(straight, 6, { drive: 1 }, field)
    expect(straight.speed, name).toBeLessThan(0.1); expect(straight.x + VEHICLES[name].size.front / 1.2).toBeGreaterThan(9.5); if (grips.includes(name)) expect(straight.left).toBeCloseTo(straight.x, 6)
    run(straight, 6, { drive: -1 }, field); expect(straight.x).toBeLessThan(5)
  }
})
test('whoever stands in something, because the map changed, can drive out and not deeper in', () => {
  const v = make('sherman'), field = { free: (x: number) => x > -1 }
  run(v, 3, { drive: -1 }, field); expect(v.x).toBeGreaterThan(-0.4)
  run(v, 3, { drive: 1 }, field); expect(v.x).toBeGreaterThan(4)
})
test('two of them keep apart, each asked about the other', () => {
  const all = [make('t72'), makeVehicle('m1a1', { x: 20, y: 0.5, yaw: Math.PI })], field = { free: (x: number, y: number, v: Vehicle) => !all.some(o => o !== v && covers(o, x, y)) }
  for (let i = 0; i < 900; i++) for (const v of all) stepVehicle(v, { drive: 1 }, DT, field)
  expect(all[1].x - all[0].x).toBeGreaterThan((VEHICLES.t72.size.front + VEHICLES.m1a1.size.front) / 1.2 - 0.01); expect(all.map(v => v.speed < 0.1)).toEqual([true, true])
})
test('the turret turns the short way, no faster than it can, while the hull drives, and the gun stays within its limits', () => {
  for (const name of names) {
    const k = VEHICLES[name], v = make(name), aim = { x: -30, y: -8, z: 1.5 }
    let t = 0, most = 0
    while (t < 20 && !onTarget(v, aim)) { const was = v.turret; stepVehicle(v, { aim }, DT); most = Math.max(most, Math.abs(v.turret - was) / DT); t += DT }
    expect(most).toBeLessThan(k.turn * 1.0001); expect(v.turret, name).toBeLessThan(0)
    expect(t).toBeGreaterThan(Math.abs(v.turret) / k.turn - 0.1); expect(t).toBeLessThan(Math.max(Math.abs(v.turret) / k.turn, 2) + 0.2)
    for (let i = 0; i < 1800; i++) stepVehicle(v, { drive: 0.4, turn: 0.3, aim: { x: 60, y: 30, z: 1.5 } }, DT)
    expect(onTarget(v, { x: 60, y: 30, z: 1.5 }), name).toBe(true)
    // Out of reach, high above and right in front.
    run(v, 20, { aim: { x: v.x + Math.cos(v.yaw) * 6, y: v.y + Math.sin(v.yaw) * 6, z: 90 } }); expect(v.gun).toBeCloseTo(k.up, 9); expect(onTarget(v, { x: v.x + 1, y: v.y, z: 90 })).toBe(false)
    const { turret, gun } = v; run(v, 1, {}); expect([v.turret, v.gun]).toEqual([turret, gun]); run(v, 20, { aim: null }); expect([v.turret, v.gun]).toEqual([expect.closeTo(0, 9), expect.closeTo(0, 9)])
  }
})
test('a shot lands where the gun was aimed, also from a slope, and its line hits the box of a vehicle', () => {
  const field = { groundAt: (x: number, y: number) => 3 + 0.12 * x - 0.08 * y }
  for (const name of names) for (const slope of [{}, field] as Field[]) {
    const v = makeVehicle(name, { x: 0, y: 0, yaw: 0.4 }, slope), aim = { x: 34, y: 22, z: slope.groundAt ? slope.groundAt(34, 22) + 1 : 1 }
    run(v, 12, { aim }, slope); expect(onTarget(v, aim), name).toBe(true)
    const s = fire(v)!, foe = makeVehicle('t72', { x: aim.x, y: aim.y, z: aim.z - 1, yaw: 2 })
    let near = 99, hit: number | null = null
    for (let i = 0; i < 60 && (hit === null || near > 0.5); i++) { const from = { x: s.x, y: s.y, z: s.z }; for (let j = 0; j < 20; j++) { s.x += s.vx * DT / 20; s.y += s.vy * DT / 20; s.z += s.vz * DT / 20; s.vz -= s.fall * DT / 20; near = Math.min(near, Math.hypot(s.x - aim.x, s.y - aim.y, s.z - aim.z)) } hit ??= struck(foe, from, s) }
    expect(near, name).toBeLessThan(0.5); expect(hit).toBeGreaterThanOrEqual(0)
  }
  const t = make('sherman'); expect(struck(t, { x: -9, y: 0, z: 1 }, { x: 9, y: 0, z: 1 })).toBeCloseTo((9 - 3.03 / 1.2) / 18, 6)
  expect(struck(t, { x: -9, y: 0, z: 3 }, { x: 9, y: 0, z: 3 })).toBe(null); expect(struck(t, { x: -9, y: 2, z: 1 }, { x: 9, y: 2, z: 1 })).toBe(null)
  expect([covers(t, 2.4, 1), covers(t, 2.4, 1.3), covers(t, 2.4, 1.3, 0.3), covers(t, -2.6, 0)]).toEqual([true, false, true, false])
})
test('it lies on the slope under it, nose up when it climbs, and stands on it at once', () => {
  const groundAt = (x: number, y: number) => 0.2 * x + 0.1 * y, v = makeVehicle('sherman', { x: 5, y: 0 }, { groundAt })
  expect([v.z, v.tilt, v.roll]).toEqual([expect.closeTo(1, 9), expect.closeTo(Math.atan(0.2), 6), expect.closeTo(Math.atan(-0.1), 6)])
  run(v, 4, { drive: 1 }, { groundAt }); expect(v.z).toBeCloseTo(groundAt(v.x, v.y), 9)
})
test('it fires once, loads, and a fast gun keeps its rate whatever the length of a step', () => {
  for (const name of names) {
    const k = VEHICLES[name]
    expect(fire(make(name))).toMatchObject({ kind: name, boom: k.shot.boom })
    if (!k.auto) { const v = make(name); fire(v); expect([fire(v), loaded(v)]).toEqual([null, 0]); run(v, k.reload - 0.1, {}); expect(fire(v)).toBe(null); run(v, 0.2, {}); expect(loaded(v)).toBe(1); expect(fire(v)).not.toBe(null); continue }
    for (const dt of [1 / 30, 1 / 60, 1 / 144]) { const v = make(name); let n = 0; for (let t = 0; t < 12; t += dt) { if (fire(v)) n++; stepVehicle(v, {}, dt) } expect(Math.abs(n - 12 / k.reload), `${name} at ${dt}`).toBeLessThanOrEqual(2); expect(v.shots).toBe(n) }
  }
})
test('a wreck stands still and does not fire, and is as good as new after a repair', () => {
  const v = make('panther'); run(v, 4, { drive: 1, aim: { x: 0, y: 30 } }); const { x, turret } = v
  destroy(v); run(v, 3, { drive: 1, turn: 1, aim: null })
  expect([v.x, v.speed, v.turret]).toEqual([x, 0, turret]); expect(v.wreck).toBeCloseTo(3, 6); expect([fire(v), onTarget(v, { x: 0, y: 30 })]).toEqual([null, false])
  destroy(v); expect(v.wreck).toBeCloseTo(3, 6)
  repair(v); expect(v.wreck).toBe(null); expect(fire(v)).not.toBe(null)
  destroy(v, 60); expect(v.wreck).toBe(60)
})
test('a shot says where its barrel begins: inside the hull, and straight behind the muzzle', () => {
  for (const name of names) {
    const v = makeVehicle(name, { x: 4, y: -3, yaw: 0.7 }), aim = { x: 30, y: 12, z: 3 }; for (let i = 0; i < 900; i++) stepVehicle(v, { aim }, DT)
    const s = fire(v)!, [x, y, z] = [s.x - s.from.x, s.y - s.from.y, s.z - s.from.z], long = Math.hypot(x, y, z)
    expect(covers(v, s.from.x, s.from.y), name).toBe(true); expect((x * s.vx + y * s.vy + z * s.vz) / long / Math.hypot(s.vx, s.vy, s.vz), name).toBeGreaterThan(0.99999)
    // Somebody right in front of the hull stands under the barrel of a tank. From the muzzle on, the shot has passed them.
    expect(long * v.unit).toBeCloseTo(VEHICLES[name].gun.long, 5)
  }
})
test('a point is reached however close it has to come', () => {
  for (const name of rolls) for (const [x, y] of [[20, 0], [3, 5], [-6, 1], [0, 2.5]]) {
    const v = makeVehicle(name, { x: 0, y: 0 }); let t = 0; while (!stepVehicle(v, { to: { x, y }, near: 0 }, DT) && t < 60) t += DT
    expect(t, `${name} to ${x},${y}`).toBeLessThan(40)
  }
})
test('the same orders give the same numbers, also through a save in the middle, and longer steps end at nearly the same place', () => {
  const field = { free: (x: number, y: number) => Math.abs(x) < 40 && Math.abs(y) < 40 && !(x > 12 && x < 15 && y > 3), groundAt: (x: number, y: number) => 0.03 * x + 0.02 * y }
  const orders = (t: number): Orders => t < 3 ? { drive: 1, turn: 0.4, aim: { x: 30, y: 9 } } : t < 9 ? { to: { x: -15, y: 12 }, aim: null } : { drive: -0.6, turn: -0.5 }
  for (const name of names) {
    // What floats comes at a wall in a slide, and a step more or less decides which way it gets off it. So it is compared in the open.
    const at_ = grips.includes(name) || !rolls.includes(name) ? field : { groundAt: field.groundAt }
    const play = (save: boolean, dt = DT) => { let v = makeVehicle(name, { x: 1, y: 2, yaw: 0.3 }, at_), shots = 0; for (let i = 0; i < Math.round(14 / dt); i++) { stepVehicle(v, orders(i * dt), dt, at_); if (fire(v)) shots++; if (save && i % 97 === 0) v = JSON.parse(JSON.stringify(v)) } return { v, shots } }
    const one = play(false); expect(JSON.stringify(play(false))).toBe(JSON.stringify(one)); expect(JSON.stringify(play(true))).toBe(JSON.stringify(one))
    expect(far(play(false, 1 / 120).v, one.v.x, one.v.y), name).toBeLessThan(1)
  }
})
test('what floats slides on in a bend and after letting go, and the TOW only turns its launcher', () => {
  for (const name of ['hovertank', 'skimmer'] as const) {
    const v = make(name, { unit: 1 }); run(v, 8, { drive: 1 }); const k = VEHICLES[name]; run(v, 1, { drive: 1, turn: 1 })
    // Its nose is further round than the way it goes.
    expect(Math.atan2(v.slide!.y, v.slide!.x), name).toBeLessThan(v.yaw - 0.1)
    const from = make(name, { unit: 1 }); run(from, 8, { drive: 1 }); const x = from.x; run(from, 20, {}); expect(from.x - x).toBeGreaterThan(k.speed ** 2 / k.brake / 2 + 1); expect(from.slide).toEqual({ x: 0, y: 0 })
  }
  const tow = make('tow'); run(tow, 5, { drive: 1, turn: 1, to: { x: 30, y: 0 }, aim: { x: 0, y: 30 } }); expect([tow.x, tow.y, tow.yaw, onTarget(tow, { x: 0, y: 30 })]).toEqual([0, 0, 0, true])
})
test('an unknown name says which there are', () => { expect(() => make('tiger' as VehicleName)).toThrow('No vehicle is called tiger. There are sherman, panther, t72, m1a1, bradley, bmp2, humvee, avenger, tow, jeep, halftrack, hovertank, skimmer') })
test('the numbers are still those of the builder, whose code draws them', () => {
  // The importer copies its table along with the picture. When it changes there, this says so, and `VEHICLES` needs the same.
  const [table] = /var gun = [^]*?\n {2}var TANKS = \{[^]*?\n {2}\};/.exec(readFileSync(new URL('./engine.ts', import.meta.url), 'utf8'))!, theirs = new Function(`${table}; return TANKS`)(), D = Math.PI / 180, near = (n: number) => expect.closeTo(n, 9)
  expect(Object.keys(theirs)).toEqual(names)
  for (const name of names) {
    const { speed, back, power, brake, turn, lift, down, up, reload, auto = false, steer = 0, wheels, hover, shot } = theirs[name]
    expect((VEHICLES[name] as { hover?: object }).hover, name).toEqual(hover)
    expect(VEHICLES[name], name).toMatchObject({ speed, back, power, brake, reload, auto, turn: near(turn * D), lift: near(lift * D), down: near(down * D), up: near(up * D), shot: { speed: shot.speed, drop: shot.drop, boom: shot.boom ?? 0 }, ...wheels ? { steer: 0, wheels: { base: wheels.base, lock: near(wheels.lock * D) } } : { steer: near(steer * D) } })
  }
})
