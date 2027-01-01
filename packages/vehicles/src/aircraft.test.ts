import { readFileSync } from 'node:fs'
import { expect, test } from 'vitest'
import { AIRCRAFT, downed, fireAircraft, makeAircraft, release, stepAircraft, type Aircraft, type AircraftField, type AircraftKind, type AircraftName, type AircraftOrders } from './aircraft.js'

const names = Object.keys(AIRCRAFT) as AircraftName[], DT = 1 / 60
const rotors = names.filter(n => AIRCRAFT[n].air === 'rotor'), planes = names.filter(n => AIRCRAFT[n].air === 'wing')
const run = (a: Aircraft, seconds: number, orders: AircraftOrders = {}, field: AircraftField = {}) => { let there = 0; for (let i = 0; i < Math.round(seconds / DT); i++) if (stepAircraft(a, orders, DT, field)) there++; return there }
const flying = (name: AircraftName, height = 60) => makeAircraft(name, { x: 0, y: 0, z: height })
const far = (a: Aircraft, x = 0, y = 0) => Math.hypot(a.x - x, a.y - y)

test('each one takes off from where it stands, climbs to the height it is told, and lands again', () => {
  for (const name of names) {
    const a = makeAircraft(name, { x: 0, y: 0 }), k: AircraftKind = AIRCRAFT[name]
    expect([a.rev, a.z, a.gear, a.pitch]).toEqual([0, 0, 1, k.sit])
    run(a, 2); expect([a.x, a.y, a.z], name).toEqual([0, 0, 0])
    run(a, 60, { height: 50 }); expect(Math.abs(a.z - 50), `${name} at ${a.z}`).toBeLessThan(3); expect([a.rev, a.gear]).toEqual([1, 0])
    run(a, 90, { height: 0 }); expect([a.above, a.gear, a.rise], name).toEqual([0, 1, 0]); expect(a.speed, name).toBeLessThan(0.1); expect(a.rev, name).toBe(0)
  }
})
test('it takes off on any screen, however low it is told to hover', () => {
  for (const rate of [30, 60, 144, 240]) for (const name of [...rotors, 'b17'] as AircraftName[]) for (const height of name === 'b17' ? [20] : [1, 3, 8]) {
    const a = makeAircraft(name, { x: 0, y: 0 }); for (let i = 0; i < 40 * rate; i++) stepAircraft(a, { height }, 1 / rate)
    expect(Math.abs(a.z - height), `${name} told ${height} at ${rate} steps a second is at ${a.z}`).toBeLessThan(height * 0.25)
  }
})
test('a helicopter hovers in place, climbing and after flying there', () => {
  for (const name of rotors) {
    const a = makeAircraft(name, { x: 3, y: 4 }); run(a, 20, { height: 20 })
    expect([a.x, a.y]).toEqual([3, 4]); const z = a.z; run(a, 10); expect([a.x, a.y], name).toEqual([3, 4]); expect(Math.abs(a.z - z)).toBeLessThan(0.01)
  }
})
test('a helicopter reaches a point anywhere around it and stays there', () => {
  for (const name of rotors) for (const [x, y] of [[200, 0], [-60, 80], [0, -30]]) {
    const a = flying(name, 20), go = { x, y }; let t = 0; while (t < 60 && !stepAircraft(a, { go }, DT)) t += DT
    expect(t, `${name} to ${x},${y}`).toBeLessThan(40); run(a, 20, { go }); expect(far(a, x, y) * a.unit, name).toBeLessThan(12); expect(Math.abs(a.speed)).toBeLessThan(2)
  }
})
test('a plane reaches a point, never stalls on the way, and comes round for a second pass', () => {
  for (const name of planes) {
    const k = AIRCRAFT[name], a = flying(name), go = { x: 700, y: 250 }
    let passes = 0, slowest = Infinity, away = 0
    for (let i = 0; i < 60 * 150 && passes < 2; i++) { if (stepAircraft(a, { go }, DT)) passes++; slowest = Math.min(slowest, a.speed * a.unit); if (passes === 1) away = Math.max(away, far(a, go.x, go.y)) }
    expect(passes, name).toBe(2); expect(slowest, name).toBeGreaterThanOrEqual(k.stall); expect(away).toBeGreaterThan(100); expect(Math.abs(a.z - 60)).toBeLessThan(8)
  }
})
test('it flies the way the sticks say: right is right, and a plane held back still does not stall', () => {
  for (const name of names) {
    const a = flying(name); run(a, 2, { turn: 1, drive: 1 }); expect(a.yaw, name).toBeGreaterThan(0.02); expect(a.bank, name).toBeGreaterThan(0.02)
    const slow = flying(name); run(slow, 40, { drive: -1 })
    if (AIRCRAFT[name].air === 'wing') expect(slow.speed * slow.unit, name).toBeGreaterThanOrEqual(AIRCRAFT[name].stall); else expect(slow.x, name).toBeLessThan(-20)
  }
  const a = flying('apache'); run(a, 3, { aside: 1 }); expect(a.y).toBeGreaterThan(2)
})
test('a gun under the nose turns to what it aims at, a fixed one takes what is just ahead, and the rounds get there', () => {
  const hits = (a: Aircraft, to: { x: number; y: number; z: number }) => {
    a.since = 99; const s = fireAircraft(a)!; let near = 1e9
    for (let i = 0; i < 6000; i++) { s.x += s.vx * DT / 20; s.y += s.vy * DT / 20; s.z += s.vz * DT / 20; s.vz -= s.fall * DT / 20; near = Math.min(near, Math.hypot(s.x - to.x, s.y - to.y, s.z - to.z)) }
    return near * a.unit
  }
  const heli = flying('apache', 30), side = { x: 80, y: 60, z: 1 }; for (let i = 0; i < 300; i++) stepAircraft(heli, { aim: side }, DT)
  expect(heli.turret).toBeGreaterThan(0.5); expect(hits(heli, side)).toBeLessThan(2.5)
  for (const name of planes.filter(n => n !== 'b17')) {
    const a = flying(name, 30), to = { x: 250, y: 3, z: 1 }; stepAircraft(a, { aim: to }, DT)
    // Those with guns far out in the wings miss to either side by that much.
    expect(hits(a, to), name).toBeLessThan(5)
    stepAircraft(a, { aim: { x: -50, y: 0, z: 1 } }, DT); expect([a.turret, a.gun]).toEqual([0, 0])
  }
  const bomber = flying('b17', 100), behind = { x: -150, y: 10, z: 130 }; for (let i = 0; i < 600; i++) stepAircraft(bomber, { aim: behind }, DT)
  expect(Math.abs(bomber.turret)).toBeGreaterThan(2.8); expect(hits(bomber, behind)).toBeLessThan(4)
})
test('guns keep their rate, rockets leave in turn, and bombs fall after the doors are open', () => {
  for (const name of names) {
    const k: AircraftKind = AIRCRAFT[name], a = flying(name, 100)
    let rounds = 0, rockets = 0, bombs = 0, first = -1
    for (let i = 0; i < 60 * 6; i++) { stepAircraft(a, {}, DT); if (fireAircraft(a)) rounds++; if (release(a, 'rockets')) rockets++; const b = release(a, 'bombs'); if (b) { bombs++; if (first < 0) first = i * DT; expect(b.vz).toBeLessThanOrEqual(a.rise + 1e-9); expect(Math.hypot(b.vx, b.vy)).toBeCloseTo(Math.hypot(a.speed, a.across), 4) } }
    expect(Math.abs(rounds - 6 / Math.max(DT, k.gun.reload)), name).toBeLessThanOrEqual(k.gun.reload < 2 * DT ? 140 : 3)
    if (k.rockets) expect(rockets).toBeGreaterThan(20); else expect(rockets).toBe(0)
    if (k.bombs) { expect(bombs, name).toBeGreaterThanOrEqual(k.bombs.many); expect(bombs).toBeLessThan(k.bombs.many * 5); if (k.bombs.doors) expect(first).toBeGreaterThan(0.5); else expect(first).toBe(0) } else expect(bombs).toBe(0)
  }
  const parked = makeAircraft('a10', { x: 0, y: 0 }); expect(release(parked, 'bombs')).toBe(null)
})
test('the same orders give the same numbers, also through a plain JSON save in mid air', () => {
  const orders = (t: number): AircraftOrders => t < 5 ? { height: 40, drive: 1, turn: 0.3, aim: { x: 60, y: 9 } } : t < 15 ? { go: { x: -200, y: 120 }, aim: null } : { drive: -0.6, turn: -0.5, height: 20 }
  for (const name of names) {
    const play = (save: boolean) => { let a = makeAircraft(name, { x: 1, y: 2, yaw: 0.3 }), shots = 0; for (let i = 0; i < 60 * 24; i++) { stepAircraft(a, orders(i * DT), DT); if (fireAircraft(a)) shots++; release(a, 'bombs'); if (i === 60 * 18) downed(a); if (save && i % 97 === 0) a = JSON.parse(JSON.stringify(a)) } return JSON.stringify([a, shots]) }
    expect(play(false), name).toBe(play(false)); expect(play(true), name).toBe(play(false))
  }
})
test('shot down it falls, and is a wreck where it hits the ground', () => {
  const groundAt = (x: number) => 2 + x * 0.001
  for (const name of names) {
    const a = makeAircraft(name, { x: 0, y: 0, z: 62 }, { groundAt }); run(a, 2, { height: 60, drive: 1 }, { groundAt }); const x = a.x
    downed(a); expect(a.wreck).toBe(null); run(a, 0.5, { drive: -1, turn: 1, height: 100 }, { groundAt })
    expect(a.z, name).toBeGreaterThan(20); expect([fireAircraft(a), release(a, 'rockets'), release(a, 'bombs')]).toEqual([null, null, null])
    let t = 0; while (a.wreck === null && t < 30) { stepAircraft(a, {}, DT, { groundAt }); t += DT }
    expect(a.wreck, name).toBe(0); expect(a.falling).toBe(null); expect(a.z).toBeCloseTo(groundAt(a.x), 9); expect(a.x, 'it goes on the way it went').toBeGreaterThan(x)
    const at = [a.x, a.y]; run(a, 3, { height: 50 }, { groundAt }); downed(a); expect([a.x, a.y]).toEqual(at); expect(a.wreck).toBeCloseTo(3, 6); expect(a.falling).toBe(null)
  }
  const parked = makeAircraft('hind', { x: 0, y: 0 }); downed(parked); run(parked, 0.1); expect(parked.wreck).not.toBe(null)
})
test('an unknown name says which there are', () => { expect(() => makeAircraft('ufo' as AircraftName, { x: 0, y: 0 })).toThrow('No aircraft is called ufo. There are hind, apache, spitfire') })
test('the numbers are still those of the builder, whose code draws them', () => {
  // The importer copies its table along with the picture. When it changes there, this says so, and `AIRCRAFT` needs the same.
  const code = readFileSync(new URL('./engine.ts', import.meta.url), 'utf8'), [table] = /var tracer = [^]*?\n {2}var AIRCRAFT = \{[^]*?\n {2}\};/.exec(code)!, theirs = new Function(`${table}; return AIRCRAFT`)(), D = Math.PI / 180, near = (n: number) => expect.closeTo(n, 9)
  expect(Object.keys(theirs)).toEqual(names)
  for (const name of names) {
    const { name: called, air, speed, back = 0, stall = 0, power, brake, steer, climb, reload, shot, rockets, bombs, muzzles } = theirs[name], mine: AircraftKind = AIRCRAFT[name]
    expect(mine, name).toMatchObject({ name: called, air, speed, back, stall, power, brake, climb, steer: near(steer * D), gun: { reload, shot: { speed: shot.speed, boom: shot.boom ?? 0 } } })
    if (muzzles) expect(mine.gun.muzzles.map(m => -m[0] || 0), name).toEqual(muzzles.map((m: number[]) => m[0]))
    expect(!!mine.rockets, name).toBe(!!rockets); expect(!!mine.bombs, name).toBe(!!bombs)
    if (rockets) expect(mine.rockets).toMatchObject({ reload: rockets.reload, shot: { boom: rockets.shot.boom } })
    if (bombs) expect(mine.bombs).toMatchObject({ many: bombs.many, reload: bombs.reload, shot: { boom: bombs.shot.boom } })
  }
})
