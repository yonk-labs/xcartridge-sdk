// Steam on the road and on rails: cars that follow round a bend, a car with two guns, and an airship.
import { readFileSync } from 'node:fs'
import { expect, test } from 'vitest'
import { along, makeTrack, makeTrain, stepTrain, trainLength, uncouple, type Train } from './trains.js'
import { covers, destroy, fire, loaded, makeVehicle, onTarget, repair, stepVehicle, struck, VEHICLES, type Field, type Orders, type Vehicle, type VehicleKind, type VehicleName } from './vehicles.js'

const DT = 1 / 60, names = Object.keys(VEHICLES) as VehicleName[], rail = names.filter(n => 'rail' in VEHICLES[n]), road = names.slice(names.indexOf('jackdaw'), names.indexOf('pioneer'))
const run = (v: Vehicle, seconds: number, orders: Orders, field: Field = {}) => { let there = false; for (let i = 0; i < Math.round(seconds / DT); i++) there = stepVehicle(v, orders, DT, field); return there }
const ride = (t: Train, track: ReturnType<typeof makeTrack>, seconds: number, orders: Parameters<typeof stepTrain>[2]) => { let there = false; for (let i = 0; i < Math.round(seconds / DT); i++) there = stepTrain(t, track, orders, DT); return there }
const gap = (a: Vehicle, b: Vehicle) => { const A = VEHICLES[a.kind].size.back / a.unit, B = VEHICLES[b.kind].size.front / b.unit; return Math.hypot(a.x - Math.cos(a.yaw) * A - b.x - Math.cos(b.yaw) * B, a.y - Math.sin(a.yaw) * A - b.y - Math.sin(b.yaw) * B) }
const loop = makeTrack([{ x: 0, y: 0 }, { x: 120, y: 0 }, { x: 120, y: 80 }, { x: 0, y: 80 }], { loop: true }), line = makeTrack([{ x: 0, y: 0 }, { x: 200, y: 0 }])

test('the numbers are the builder\'s', () => {
  const code = readFileSync(new URL('./engine.ts', import.meta.url), 'utf8')
  const read = (maker: string, list: string) => { const [table] = new RegExp(`var ${maker} = [^]*?\\n {2}var ${list} = \\{[^]*?\\n {2}\\};`).exec(code)!; return new Function(`${table}; return ${list}`)() }
  const near = (a: number, b: number) => expect(a).toBeCloseTo(b, 6), D = Math.PI / 180, steam = read('vehicle', 'STEAM'), trains = read('rolling', 'TRAINS')
  expect([Object.keys(steam), Object.keys(trains)]).toEqual([road, rail])
  for (const [name, t] of Object.entries<any>({ ...steam, ...trains })) {
    const k: VehicleKind = VEHICLES[name as VehicleName], armed = !!t.armed
    expect([!k.unarmed, !!k.rail, !!k.climb], name).toEqual([armed, !!t.rail, !!t.dirigible])
    if (k.speed) { near(k.speed, t.speed); near(k.power, t.power); near(k.brake, t.brake); near(k.back, t.back) } else expect(t.engine).toBe(false)
    if (t.wheels) { near(k.wheels!.base, t.wheels.base); near(k.wheels!.lock, t.wheels.lock * D) } else near(k.steer, t.steer * D)
    if (armed) { near(k.turn, t.turn * D); near(k.lift, t.lift * D); near(k.up, t.up * D); near(k.down, t.down * D); near(k.reload, t.reload); near(k.shot.speed, t.shot.speed); near(k.shot.drop, t.shot.drop); near(k.shot.boom, t.shot.boom) }
  }
})
test('a track goes through its straights, rounds its corners, and is as long as it says', () => {
  expect(line.long).toBe(200); expect(along(line, 50)).toEqual({ x: 50, y: 0, z: 0 })
  expect(loop.long).toBeGreaterThan(340); expect(loop.long).toBeLessThan(400); expect(along(loop, loop.long + 5)).toEqual({ x: expect.closeTo(along(loop, 5).x, 9), y: expect.closeTo(along(loop, 5).y, 9), z: 0 })
  for (const t of [loop, makeTrack([{ x: 0, y: 0 }, { x: 40, y: 0 }, { x: 60, y: 30 }, { x: 60, y: 90 }])]) for (let i = 2; i < t.points.length; i++) { const [a, b, c] = t.points.slice(i - 2), turn = Math.atan2(c.y - b.y, c.x - b.x) - Math.atan2(b.y - a.y, b.x - a.x); expect(Math.abs(Math.atan2(Math.sin(turn), Math.cos(turn)))).toBeLessThan(0.25) }
  expect(() => makeTrack([{ x: 1, y: 1 }, { x: 1, y: 1 }])).toThrow('two points'); expect(() => makeTrack([{ x: 0, y: 0 }, { x: 9, y: 0 }], { loop: true })).toThrow('three points')
  // The same start and end given twice, and a loop on land.
  expect(makeTrack([{ x: 0, y: 0 }, { x: 120, y: 0 }, { x: 120, y: 80 }, { x: 0, y: 80 }, { x: 0, y: 0 }], { loop: true })).toEqual(loop)
  const hill = makeTrack([{ x: 0, y: 0 }, { x: 100, y: 0 }], { groundAt: x => x * 0.1 }); expect(hill.long).toBeCloseTo(100 * Math.sqrt(1.01), 9); expect(along(hill, 30.5)).toEqual({ x: expect.closeTo(30.5 / Math.sqrt(1.01), 9), y: 0, z: expect.closeTo(3.05 / Math.sqrt(1.01), 9) })
})
test('the cars stay coupled and on the track, all the way round the loop', () => {
  const rails = Array.from({ length: Math.ceil(loop.long * 2) }, (_, i) => along(loop, i / 2))
  for (const unit of [1, 1.2]) {
    const t = makeTrain(['pacific', 'coach', 'warcar', 'supply', 'caboose'], loop, { unit }); let most = 0, off = 0
    for (let i = 0; i < 60 * 60; i++) {
      stepTrain(t, loop, { drive: 1 }, DT); for (let j = 1; j < t.cars.length; j++) most = Math.max(most, gap(t.cars[j - 1], t.cars[j]))
      if (i % 20 === 0) for (const v of t.cars) off = Math.max(off, Math.min(...rails.map(p => Math.hypot(p.x - v.x, p.y - v.y))))
    }
    expect(t.speed * unit).toBeCloseTo(VEHICLES.pacific.speed, 6); expect(t.cars[0].left).toBeGreaterThan(loop.long); expect(t.at).toBeLessThan(loop.long)
    expect(most).toBeLessThan(1e-4); expect(off * unit, 'middle of a car off the rails, in metres').toBeLessThan(1.3)
    expect(t.cars.map(v => v.left)).toEqual(t.cars.map(() => t.cars[0].left))
  }
  const straight = makeTrain(['switcher', 'coach'], line); ride(straight, line, 5, { drive: 1 }); expect(gap(straight.cars[0], straight.cars[1])).toBeLessThan(1e-9)
})
test('it stops where it is sent, at the end of the line, and after its engine is lost', () => {
  const kinds: VehicleName[] = ['prairie', 'coach'], long = trainLength(kinds), t = makeTrain(kinds, line); expect(t.at).toBeCloseTo(long, 9); expect(t.cars[1].x - VEHICLES.coach.size.back / 1.2).toBeCloseTo(0, 6)
  let n = 0; while (!stepTrain(t, line, { to: 150 }, DT) && n < 9000) n++
  expect(n * DT).toBeLessThan(40); expect([t.at, t.speed]).toEqual([expect.closeTo(150, 1), 0])
  n = 0; while (!stepTrain(t, line, { to: 40 }, DT) && n < 9000) n++; expect(n * DT).toBeLessThan(60); expect(t.at).toBeCloseTo(40, 1)
  ride(t, line, 60, { drive: 1 }); expect([t.at, t.speed]).toEqual([200, 0]); ride(t, line, 90, { drive: -1 }); expect([t.at, t.speed]).toEqual([expect.closeTo(long, 9), 0])
  const round = makeTrain(['pacific'], loop, { at: 100 }); n = 0; while (!stepTrain(round, loop, { to: 60 }, DT) && n < 9000) n++; expect(round.at).toBeCloseTo(60, 1); expect(round.cars[0].left).toBeGreaterThan(300)
  ride(t, line, 8, { drive: 1 }); expect(t.speed).toBeGreaterThan(5); destroy(t.cars[0]); ride(t, line, 8, { drive: 1 }); expect(t.speed).toBe(0); expect(t.cars[0].wreck).toBeCloseTo(8, 6)
  repair(t.cars[0]); ride(t, line, 3, { drive: 1 }); expect(t.speed).toBeGreaterThan(2)
  expect(() => makeTrain(['sherman'], line)).toThrow('does not run on rails. There are pioneer'); expect(() => makeTrain(Array(20).fill('coach'), line)).toThrow('squares long')
})
test('the rear part rolls on by itself after it is uncoupled, and nothing else moves a car', () => {
  const t = makeTrain(['switcher', 'coach', 'caboose'], line); ride(t, line, 5, { drive: 1 }); const was = t.cars.map(v => v.x), rear = uncouple(t, 1, line)!
  expect([t.cars.length, rear.cars.length]).toEqual([1, 2]); stepTrain(rear, line, { drive: 1 }, 0); expect(rear.cars.map(v => v.x)).toEqual(was.slice(1).map(x => expect.closeTo(x, 9)))
  ride(rear, line, 9, { drive: 1 }); ride(t, line, 9, { drive: 1 }); expect(rear.speed).toBe(0); expect(rear.cars[0].x).toBeGreaterThan(was[1]); expect(t.cars[0].x - rear.cars[0].x).toBeGreaterThan(20)
  expect([uncouple(t, 0, line), uncouple(t, 1, line)]).toEqual([null, null])
  const car = makeVehicle('pacific', { x: 3, y: 4 }); run(car, 3, { drive: 1, turn: 1 }); run(car, 3, { to: { x: 30, y: 4 } }); expect([car.x, car.y, car.yaw]).toEqual([3, 4, 0])
})
test('an armoured car covers both sides with two guns, and either end with one', () => {
  const shots = (aim: { x: number; y: number; z: number }) => {
    const t = makeTrain(['warcar'], line, { at: 100 }), v = t.cars[0]; for (let i = 0; i < 900; i++) stepTrain(t, line, { aim }, DT)
    expect(onTarget(v, aim)).toBe(true); const all = [fire(v), fire(v), fire(v)]; expect(all[2]).toBe(null); ride(t, line, 2.9, { aim }); expect(fire(v)).toBe(null); ride(t, line, 0.2, { aim }); expect(!!fire(v)).toBe(true)
    const flown = all.filter(s => s !== null); for (const s of flown) { let near = 1e9; for (let i = 0; i < 400; i++) { s.x += s.vx * DT / 4; s.y += s.vy * DT / 4; s.z += s.vz * DT / 4; s.vz -= s.fall * DT / 4; near = Math.min(near, Math.hypot(s.x - aim.x, s.y - aim.y, s.z - aim.z)) } expect(near).toBeLessThan(0.6) }
    return flown.map(s => Math.sign(s.from.x - v.x))
  }
  expect(shots({ x: 94, y: 40, z: 1 })).toEqual([1, -1]); expect(shots({ x: 94, y: -40, z: 1 })).toEqual([1, -1]); expect(shots({ x: 170, y: 2, z: 1 })).toEqual([1]); expect(shots({ x: 10, y: -2, z: 1 })).toEqual([-1])
  const v = makeVehicle('warcar', { x: 0, y: 0 }); destroy(v); expect(fire(v)).toBe(null)
  // Through a save, and with the guns back at rest.
  const a = makeVehicle('warcar', { x: 0, y: 0 }); run(a, 2, { aim: { x: 5, y: 30 } }); const b = JSON.parse(JSON.stringify(a)); run(a, 2, { aim: { x: -50, y: 3 } }); run(b, 2, { aim: { x: -50, y: 3 } }); expect(b).toEqual(a)
  run(a, 9, { aim: null }); expect([a.turret, Math.abs(a.twin!.turret), a.twin!.rests]).toEqual([expect.closeTo(0, 6), expect.closeTo(Math.PI, 6), undefined])
})
test('what runs on steam drives, and only the land ship fires', () => {
  for (const name of road) {
    const v = makeVehicle(name, { x: 0, y: 0 }); run(v, 12, { drive: 1, aim: { x: 90, y: 20 } }); expect(v.speed * 1.2, name).toBeCloseTo(VEHICLES[name].speed, 6)
    const aim = { x: v.x + 30, y: v.y + 20, z: 1 }; run(v, 8, { aim }); expect([onTarget(v, aim), !!fire(v)], name).toEqual(Array(2).fill(name === 'brassfort')); if (name !== 'brassfort') expect([v.turret, v.gun]).toEqual([0, 0])
    const to = { x: v.x - 25, y: v.y + 9 }; let t = 0; while (!stepVehicle(v, { to }, DT) && t < 60) t += DT; expect(t, name).toBeLessThan(40)
    expect(struck(v, { x: v.x - 20, y: v.y, z: v.z + 1 }, { x: v.x + 20, y: v.y, z: v.z + 1 }), name).not.toBe(null)
  }
  const walker = makeVehicle('scarab', { x: 0, y: 0 }); run(walker, 3, { turn: 1 }); expect(walker.yaw).toBeGreaterThan(1); expect([walker.x, walker.y]).toEqual([0, 0])
})
test('the airship climbs over the houses, follows the land, and comes down when it is hit', () => {
  const groundAt = (x: number) => 2 + 0.1 * x, high: Field = { groundAt, free: (x, _y, v) => x < 9 || (v.up ?? 0) > 6 }, v = makeVehicle('aerostat', { x: 0, y: 0 }, { groundAt })
  expect([v.up, v.z]).toEqual([0, 2]); run(v, 9, { drive: 1 }, high); expect(v.x).toBeLessThan(9); run(v, 4, { high: 8 }, high); expect([v.up, v.z]).toEqual([8, expect.closeTo(groundAt(v.x) + 8, 9)]); expect(v.tilt).toBeCloseTo(0, 3)
  run(v, 6, { drive: 1 }, high); expect(v.x).toBeGreaterThan(20); expect(v.z).toBeCloseTo(groundAt(v.x) + 8, 9); expect(covers(v, v.x, v.y)).toBe(false); expect(struck(v, { x: v.x, y: v.y - 9, z: v.z + 2 }, { x: v.x, y: v.y + 9, z: v.z + 2 })).not.toBe(null)
  destroy(v); run(v, 3, {}, high); expect([v.up, v.z]).toEqual([0, expect.closeTo(groundAt(v.x), 6)]); expect(covers(v, v.x, v.y)).toBe(true)
  const flat = makeVehicle('aerostat', { x: 0, y: 0, z: 3 }); run(flat, 9, { high: 5 }); expect(flat.z).toBeCloseTo(8, 9); run(flat, 9, { high: 0 }); expect(flat.z).toBeCloseTo(3, 9)
})
test('the wheels roll as far as the train goes, and it only leans when its speed changes', () => {
  const t = makeTrain(['pacific', 'coach'], loop, { at: 60 }); let gone = 0, was = t.at; for (let i = 0; i < 1800; i++) { stepTrain(t, loop, { drive: 1 }, DT); gone += (t.at - was + loop.long) % loop.long; was = t.at }
  for (const v of t.cars) { expect(v.left).toBeCloseTo(gone, 6); expect(v.right).toBeCloseTo(gone, 6); expect(Math.abs(v.dip)).toBeLessThan(1e-6) }
})
test('a stop it can no longer make: it rolls past and backs up, and never stands still at once', () => {
  for (const [track, at] of [[line, 90], [loop, 90], [loop, loop.long - 4]] as const) for (const ahead of [0, 2, 9]) for (const dt of [1 / 120, DT, 0.1]) {
    const t = makeTrain(['pacific', 'coach'], track, { at }); t.speed = VEHICLES.pacific.speed / 1.2; const to = track.loop ? (at + ahead) % track.long : at + ahead; let most = 0, n = 0, gone = 0, there = false
    while (!there && n * dt < 90) { const was = t.speed, x = t.cars[0].left; there = stepTrain(t, track, { to }, dt); most = Math.max(most, Math.abs(t.speed - was)); gone += Math.abs(t.cars[0].left - x); n++ }
    expect([there, t.at], `${ahead} ahead at ${dt}`).toEqual([true, expect.closeTo(to, 1)]); expect(gone).toBeLessThan(60); if (dt < 0.05) expect(most * 1.2, 'metres a second lost in one step').toBeLessThan(0.85)
  }
  const wreck = makeTrain(['pacific'], line, { at: 90 }); wreck.speed = 9; destroy(wreck.cars[0]); stepTrain(wreck, line, { to: 90 }, DT); expect(wreck.speed).toBeGreaterThan(8)
})
test('no place to go is no order', () => {
  for (const to of [null, NaN, undefined, Infinity]) { const t = makeTrain(['pacific'], line, { at: 90 }); ride(t, line, 2, { to } as never); expect([t.at, t.speed]).toEqual([90, 0]) }
})
test('uncoupled cars stay where they are, in a bend and on a slope', () => {
  const hill = makeTrack([{ x: 0, y: 0 }, { x: 300, y: 0 }], { groundAt: x => x * 0.3 }); let most = 0, on = 0
  for (const [track, from] of [[loop, 0], [hill, 130]] as const) for (let at = from; at < from + 160; at += 7) for (const cut of [1, 4]) {
    const t = makeTrain(['pacific', 'coach', 'supply', 'warcar', 'coach', 'caboose'], track, { at }), was = t.cars.map(v => ({ ...v })), rear = uncouple(t, cut, track)!; stepTrain(rear, track, {}, 0)
    rear.cars.forEach((v, i) => { const b = was[cut + i]; most = Math.max(most, Math.hypot(v.x - b.x, v.y - b.y, v.z - b.z)); on = Math.max(on, Math.abs((v.x - b.x) * Math.cos(b.yaw) + (v.y - b.y) * Math.sin(b.yaw))) })
  }
  // Behind the longest engine in the tightest bend, the nose of the next car swings back over the rails.
  expect(on, 'along the track').toBeLessThan(0.1); expect(most).toBeLessThan(0.5)
})
test('both guns have to point at it before a car with two is on target, and it says when the next shot is in', () => {
  let shots = 0, stray = 0; const v = makeVehicle('warcar', { x: 0, y: 0 })
  for (let n = 0; n < 200; n++) {
    const a = n * 2.4, aim = { x: Math.cos(a) * 40, y: Math.sin(a) * 40, z: 1 }; for (let i = 0; i < 240 && !(onTarget(v, aim) && loaded(v) === 1); i++) stepVehicle(v, { aim }, DT)
    for (let s = fire(v); s; s = fire(v)) { shots++; const miss = Math.abs(Math.atan2(s.vy, s.vx) - Math.atan2(aim.y - s.from.y, aim.x - s.from.x)); if (Math.min(miss, 2 * Math.PI - miss) > 0.03) stray++ }
    expect(loaded(v), String(n)).toBeLessThan(1)
  }
  expect(shots).toBeGreaterThan(200); expect(stray).toBe(0)
})
test('an airship does not come down into a house', () => {
  const house = (x: number) => Math.abs(x - 20) < 6, field: Field = { free: (x, _y, v) => (v.up ?? 0) > 6 || !house(x) }, v = makeVehicle('aerostat', { x: 20, y: 0 }); v.up = 9; v.z = 9
  run(v, 9, { high: 0 }, field); expect(v.up).toBeGreaterThan(6); expect(v.up).toBeLessThan(6.2); expect(v.z).toBe(v.up)
  run(v, 20, { drive: 1, high: 0 }, field); expect(v.x).toBeGreaterThan(40); expect(v.up).toBe(0)
})
