// The guns and the missiles, as a game uses them: lay on a point, fire, and see where it comes down.
import { readFileSync } from 'node:fs'
import { expect, test } from 'vitest'
import { AIRCRAFT, makeAircraft, release, stepAircraft, type AircraftName } from './aircraft.js'
import { fire, fireMissile, homeShot, makeVehicle, onTarget, stepVehicle, VEHICLES, type Orders, type Shot, type Vehicle, type VehicleKind, type VehicleName } from './vehicles.js'

const all = Object.keys(VEHICLES) as VehicleName[], guns = all.slice(all.indexOf('bombard'), all.indexOf('jackdaw')), DT = 1 / 60
const run = (v: Vehicle, seconds: number, orders: Orders = {}) => { for (let i = 0; i < Math.round(seconds / DT); i++) stepVehicle(v, orders, DT) }
/** Flies a shot, and says how near the point it came. */
const passes = (s: Shot, to: { x: number; y: number; z: number }) => { let near = 1e9; for (let i = 0; i < 6000 && s.z > -5; i++) { s.vz -= s.fall * DT / 2; s.x += s.vx * DT; s.y += s.vy * DT; s.z += s.vz * DT; s.vz -= s.fall * DT / 2; near = Math.min(near, Math.hypot(s.x - to.x, s.y - to.y, s.z - to.z)) } return near }

test('a gun that was sent somewhere turns to its target once it is there, and a towed one at once', () => {
  for (const name of guns) {
    const k: VehicleKind = VEHICLES[name]; if (k.arc === undefined || !k.steer) continue
    const v = makeVehicle(name, { x: 0, y: 0 }), aim = { x: 0, y: 60 }; run(v, 60, { to: { x: 0, y: 0 }, aim }); expect(onTarget(v, aim), name).toBe(true)
  }
})
test('every gun can be laid on a point ahead and comes down there, also when it shoots in an arc', () => {
  expect(guns.length).toBe(26)
  for (const name of guns) {
    const k: VehicleKind = VEHICLES[name], v = makeVehicle(name, { x: 0, y: 0 }), aim = { x: 60, y: 0, z: 1 }
    run(v, 15, { aim }); expect(onTarget(v, aim), name).toBe(true)
    if (k.lob) expect(v.gun, name).toBeGreaterThan(k.lob - 1e-6)
    const s = fire(v)!; expect(s, name).not.toBe(null)
    // Rockets stray.
    expect(passes(s, aim), name).toBeLessThan(k.scatter ? 6 : 1.5)
  }
})
test('a gun that cannot turn that far is turned as a whole, and one without wheels or tracks to turn stays within its arc', () => {
  const aim = { x: 0, y: 30, z: 1 }
  for (const name of guns) {
    const k: VehicleKind = VEHICLES[name], v = makeVehicle(name, { x: 0, y: 0 }); run(v, 40, { aim })
    if (k.arc !== undefined) expect(Math.abs(v.turret), name).toBeLessThanOrEqual(k.arc + 1e-9)
    if (k.arc === undefined || k.steer) expect(onTarget(v, aim), name).toBe(true); else expect(onTarget(v, aim), name).toBe(false)
  }
})
test('a launcher runs empty, fills again, and strays the same way every time', () => {
  const k = VEHICLES.himars, play = () => { const v = makeVehicle('himars', { x: 0, y: 0 }), shots: Shot[] = []; for (let i = 0; i < 60 * 12; i++) { stepVehicle(v, { aim: { x: 80, y: 0 } }, DT); const s = fire(v); if (s) shots.push(s) } return { v, shots } }
  const { v, shots } = play(); expect(shots.length).toBe(k.rounds); expect(v.rounds).toBe(0); expect(new Set(shots.map(s => s.vy)).size).toBe(k.rounds); expect(JSON.stringify(play().shots)).toBe(JSON.stringify(shots))
  run(v, k.refill!); expect(v.rounds).toBeUndefined(); expect(fire(v)).not.toBe(null)
})
test('what folds up is ready before it drives, and unfolds before it fires', () => {
  const v = makeVehicle('caesar', { x: 0, y: 0 }); run(v, 1, { drive: 1 }); expect([v.x, v.set! < 1]).toEqual([0, true]); expect(fire(v)).toBe(null)
  run(v, 5, { drive: 1 }); expect(v.set).toBe(0); expect(v.x).toBeGreaterThan(5)
  run(v, 15, {}); expect(v.set).toBe(1); expect(fire(v)).not.toBe(null)
  const towed = makeVehicle('m198', { x: 0, y: 0 }); run(towed, 2, { drive: 1 }); expect([towed.x, towed.set]).toEqual([0, undefined])
})
test('a missile turns after its target, also from the TOW, and each has its wait', () => {
  for (const name of ['bradley', 'bmp2', 'avenger', 'tow'] as const) {
    const v = makeVehicle(name, { x: 0, y: 0 }), target = { x: 120, y: 6, z: 2 }; run(v, 8, { aim: target })
    const s = (name === 'tow' ? fire(v) : fireMissile(v))!; expect(s.guide, name).toBeDefined(); if (name !== 'tow') { expect(fireMissile(v)).toBe(null); run(v, 11); expect(fireMissile(v)).not.toBe(null) }
    target.y = 16
    let near = 1e9; for (let i = 0; i < 300 && near > 1; i++) { homeShot(s, target, DT); s.x += s.vx * DT; s.y += s.vy * DT; s.z += s.vz * DT; near = Math.min(near, Math.hypot(s.x - target.x, s.y - target.y, s.z - target.z)) }
    expect(near, name).toBeLessThan(3)
  }
  expect(fireMissile(makeVehicle('sherman', { x: 0, y: 0 }))).toBe(null)
})
test('jets carry missiles, and they are steered the same way', () => {
  const jets = (Object.keys(AIRCRAFT) as AircraftName[]).filter(n => 'missiles' in AIRCRAFT[n]); expect(jets.length).toBe(10)
  for (const name of jets) {
    const a = makeAircraft(name, { x: 0, y: 0, z: 60 }), s = release(a, 'missiles')!; expect(s).toMatchObject({ weapon: 'missiles', fall: 0 }); expect(release(a, 'missiles')).toBe(null)
    for (let i = 0; i < 60; i++) stepAircraft(a, {}, DT); expect(release(a, 'missiles'), name).not.toBe(null)
    const target = { x: 400, y: 80, z: 0 }; let near = 1e9
    for (let i = 0; i < 600 && near > 3; i++) { homeShot(s, target, DT); s.x += s.vx * DT; s.y += s.vy * DT; s.z += s.vz * DT; near = Math.min(near, Math.hypot(s.x - target.x, s.y - target.y, s.z - target.z)) }
    expect(near, name).toBeLessThan(6)
  }
  expect(release(makeAircraft('spitfire', { x: 0, y: 0, z: 60 }), 'missiles')).toBe(null)
})
test('the guns are still those of the builder, whose code draws them', () => {
  const code = readFileSync(new URL('./engine.ts', import.meta.url), 'utf8'), [table] = /var WAR = [^]*?\n {2}var ARTILLERY = \{[^]*?\n {2}\};/.exec(code)!, theirs = new Function(`${table}; return ARTILLERY`)(), D = Math.PI / 180, near = (n: number) => expect.closeTo(n, 9)
  expect(Object.keys(theirs)).toEqual(guns)
  for (const name of guns) {
    const t = theirs[name], mine: VehicleKind = VEHICLES[name]
    expect(mine, name).toMatchObject({ name: t.name, speed: t.speed, reload: t.reload, auto: !!t.auto, turn: near(t.turn * D), lift: near(t.lift * D), down: near(t.down * D), up: near(t.up * D), shot: { speed: t.shot.speed, drop: t.shot.drop, boom: t.shot.boom ?? 0 } })
    expect([mine.rounds, mine.arc && near(mine.arc)], name).toEqual([t.rounds, t.arc ? near(t.arc * D) : undefined])
  }
})
