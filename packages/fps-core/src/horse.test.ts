import { expect, test } from 'vitest'
import { addFoe, bearing, checkState, createState, dismount, eyes, horseRoom, makeMap, makeWorld, mapMoved, mount, solid, step, turnTo, wideSpot, type FpsInput, type FpsState, type World } from './fps.js'

const len = (x: number, y: number) => Math.sqrt(x * x + y * y), copy = <T,>(v: T): T => JSON.parse(JSON.stringify(v))
/** A field of 40 by 24 with a thick wall across the lower part and an alley of one cell through it. */
const field = (w = 40, h = 24) => Array.from({ length: h }, (_, y) => Array.from({ length: w }, (_, x) => !x || !y || x === w - 1 || y === h - 1 || y > 15 && y < 20 && x !== 20 ? '#' : x === 10 && y === 8 ? 'S' : '.').join(''))
const horse = { speed: 0.1, run: 1.55, gain: 0.0035, turn: 0.035, tall: 2.05, eye: 1.96, radius: 0.42, nose: 0.8, ram: { damage: 15, push: 1.5 } }
const world = (rows = field(), player = {}): World => makeWorld({
  map: makeMap({ rows, legend: { '#': { wall: 'brick' }, S: { thing: 'start' } } }), items: {}, turns: 10,
  guns: { pistol: { damage: 10, wait: 10, range: 30 } },
  foes: { knife: { role: 'rush', hp: 30, damage: 9, speed: 0.05, radius: 0.3, tall: 1.5, range: 1.1, windup: 20, rest: 30 }, amos: { role: 'brute', hp: 90, damage: 20, speed: 0.03, radius: 0.38, tall: 1.6, range: 6, windup: 40, rest: 60, shotSpeed: 0.2, area: 0.5 },
    rider: { role: 'ride', hp: 30, damage: 10, speed: 0.125, turn: 0.045, radius: 0.45, tall: 2.1, range: 15, sight: 25, keep: 2.6, windup: 40, rest: 60, shotSpeed: 0.2 } },
  player: { hp: 100, speed: 0.06, radius: 0.27, tall: 1.5, eye: 1.4, run: 1.5, crouch: { tall: 0.9, eye: 0.8, speed: 0.5 }, dodge: { ticks: 16, safe: 10, speed: 0.15, rest: 40 }, kick: { damage: 10, reach: 1, push: 1.5, wait: 30 }, mount: horse, ...player },
})
const up = (w = world(), at = { x: 10, y: 8, yaw: 0 }) => { const s = createState(w, 7); expect(mount(w, s, at)).toBe(true); return { w, s } }
const run = (w: World, s: FpsState, n: number, input: FpsInput = {}, each?: () => void) => { for (let i = 0; i < n; i++) { step(w, s, input); each?.() } }

test('a horse trots, gallops, is faster than a runner, and stops', () => {
  const { w, s } = up(); run(w, s, 60, { y: 1 }); expect(s.player.ride!.pace).toBeCloseTo(0.1); expect(s.player.fast).toBe(false)
  run(w, s, 30, { y: 1, run: true }); expect(s.player.ride!.pace).toBeCloseTo(0.155); expect(s.player.fast).toBe(true); expect(s.player.y).toBeCloseTo(8)
  run(w, s, 20, { y: -1 }); expect(Math.abs(s.player.ride!.pace)).toBeLessThan(0.03); const { x } = s.player; run(w, s, 60); run(w, s, 30); expect(Math.abs(s.player.x - x)).toBeLessThan(0.6)
  expect(s.player.ride!.pace).toBe(0); expect(checkState(w, copy(s))).toEqual(s)
})
test('the eyes are high, looking is free, and the view turns with the horse', () => {
  const { w, s } = up(); expect(eyes(w, s.player).z).toBeCloseTo(1.96)
  run(w, s, 1, { turn: 0.0001 }); s.player.yaw = 0; run(w, s, 10, { y: 1, turn: 0.1 }); expect(s.player.yaw).toBeCloseTo(1); expect(s.player.ride!.yaw).toBe(0); expect(s.player.y).toBeCloseTo(8)
  run(w, s, 20, { y: 1, x: 1 }); const { yaw } = s.player.ride!; expect(yaw).toBeGreaterThan(0.4); expect(s.player.yaw).toBeCloseTo(1 + yaw); expect(s.player.y).toBeGreaterThan(8)
})
test('no part of a horse is ever in a wall, whatever the reins do', () => {
  const { w, s } = up(); let n = 1
  const luck = () => (n = Math.imul(n, 1664525) + 1013904223 >>> 0) / 2 ** 32; let input: FpsInput = {}, far = 0, was = { ...s.player }
  for (let i = 0; i < 9000; i++) {
    if (!(i % 40)) input = { x: luck() * 2 - 1, y: luck() * 1.6 - 0.5, run: luck() > 0.4 }
    step(w, s, input); const p = s.player, a = p.ride!.yaw
    for (const [ahead, r] of [[0, 0.42], [0.8, 0.3]]) for (let k = 0; k < 8; k++) { const x = p.x + Math.cos(a) * ahead + Math.cos(k) * (r - 0.01), y = p.y + Math.sin(a) * ahead + Math.sin(k) * (r - 0.01); if (solid(w, s, Math.floor(y) * 40 + Math.floor(x))) throw Error(`In a wall at ${s.t}`) }
    far += len(p.x - was.x, p.y - was.y); was = { ...p }
  }
  expect(far).toBeGreaterThan(300)
})
test('a horse that is ridden at a wall turns along it', () => {
  const { w, s } = up(world(), { x: 30, y: 8, yaw: 0.2 }); run(w, s, 400, { y: 1 }); const at = { ...s.player }; run(w, s, 60, { y: 1 }); expect(len(s.player.x - at.x, s.player.y - at.y)).toBeGreaterThan(1.5)
})
test('getting off: on the left, on the other side beside a wall, and not at all where there is no room', () => {
  const { w, s } = up(); expect(dismount(w, s)).toEqual({ x: 10, y: 8, yaw: 0 }); expect([s.player.x, +(8 - s.player.y).toFixed(2), s.player.ride]).toEqual([10, 0.79, undefined]); expect(dismount(w, s)).toBe(null)
  const wall = up(world(), { x: 10, y: 1.5, yaw: 0 }); dismount(wall.w, wall.s); expect(wall.s.player.y).toBeGreaterThan(2)
  const alley = up(world(), { x: 20.5, y: 17.5, yaw: Math.PI / 2 }); expect(dismount(alley.w, alley.s)).not.toBe(null); expect(alley.s.player.x).toBeCloseTo(20.5)
  const box = world(['####', '#S.#', '####']), b = createState(box, 1); if (mount(box, b, { x: 1.5, y: 1.5, yaw: 0 })) expect(dismount(box, b)).toBe(null)
  const tight = createState(w, 1); expect(mount(w, tight, { x: 1.3, y: 5, yaw: Math.PI })).toBe(false); expect(tight.player.ride).toBeUndefined()
})
test('in the saddle nobody kneels, dodges or kicks, and every gun works', () => {
  const { w, s } = up(); const seen = new Set<string>(); run(w, s, 40, { y: 1, crouch: true, dodge: true, kick: true, fire: true, run: true }, () => s.events.forEach(e => seen.add(e.type)))
  expect([...seen]).toEqual(['shot', 'spark']); expect([s.player.duck, s.player.low, s.player.dash, s.player.boot]).toEqual([undefined, undefined, undefined, undefined])
  const low = createState(w, 1); run(w, low, 20, { crouch: false }); step(w, low, { crouch: true }); run(w, low, 20); mount(w, low, { x: 10, y: 8, yaw: 0 }); expect(eyes(w, low.player).z).toBeCloseTo(1.96); dismount(w, low); run(w, low, 1); expect(eyes(w, low.player).z).toBeCloseTo(1.4)
})
test('a fast horse throws a man aside once, a slow one stops, and a big one stops it', () => {
  const at = (kind: string, pace: number) => { const { w, s } = up(); const f = addFoe(w, s, kind, 20, 8.1, true); f.ready = 1e6; s.player.ride!.pace = pace; let rams = 0; for (let i = 0; i < 80; i++) { f.ready = 1e6; step(w, s, { y: pace / 0.1, run: pace > 0.1 }); rams += s.events.filter(e => e.type === 'ram').length } return { f, rams, s } }
  const fast = at('knife', 0.15); expect([fast.rams, fast.f.hp]).toEqual([1, 15]); expect(fast.s.player.x).toBeGreaterThan(20); expect(fast.f.y).toBeGreaterThan(8.5)
  const big = at('amos', 0.15); expect([big.rams, big.f.hp]).toEqual([0, 90]); expect(big.s.player.x).toBeLessThan(big.f.x)
})
test('a shot can hit the rider and never the horse', () => {
  const at = (z: number) => { const { w, s } = up(); s.shots.push({ x: 12, y: 8, z, vx: -0.2, vy: 0, vz: 0, by: 'knife', mine: false, damage: 10, splash: 0, life: 60 }); run(w, s, 30); return s.player.hp }
  expect([at(0.6), at(1.5)]).toEqual([100, 90])
})
test('riders pass the player at a distance, shoot, and come again, and never leave the wide ground', () => {
  for (const seed of [1, 2, 3, 4]) {
    const w = world(), s = createState(w, seed); Object.assign(s.player, { x: 20, y: 8, hp: 100 }); const f = addFoe(w, s, 'rider', 36, 8, true); let passes = 0, near = false, shots = 0, least = 99, still = 0, was = { x: f.x, y: f.y }
    run(w, s, 3600, {}, () => {
      s.player.hp = 100; const far = len(f.x - 20, f.y - 8); least = Math.min(least, far); if (far < 5 && !near) passes++; near = far < 5 || near && far < 7; shots += s.events.filter(e => e.type === 'attack').length
      expect(f.y).toBeLessThan(15.5); still = len(f.x - was.x, f.y - was.y) < 0.01 ? still + 1 : 0; was = { x: f.x, y: f.y }; expect(still).toBeLessThan(90)
    })
    expect(passes, `seed ${seed}`).toBeGreaterThan(5); expect(shots).toBeGreaterThan(8); expect(least).toBeGreaterThan(0.9); expect(checkState(w, copy(s))).toEqual(s)
  }
})
test('a rider shoots to the front, never over the shoulder', () => {
  const w = world(), s = createState(w, 3); Object.assign(s.player, { x: 20, y: 8 }); const f = addFoe(w, s, 'rider', 36, 8, true)
  run(w, s, 3000, {}, () => { s.player.hp = 100; if (s.events.some(e => e.type === 'attack')) expect(Math.abs(turnTo(f.yaw, bearing(20 - f.x, 8 - f.y)))).toBeLessThan(1.3) })
})
test('nobody is ridden at in an alley, and the rider keeps moving', () => {
  const w = world(), s = createState(w, 5); Object.assign(s.player, { x: 20.5, y: 18 }); const f = addFoe(w, s, 'rider', 30, 5, true); let least = 99, way = 0, was = { x: f.x, y: f.y }
  run(w, s, 2400, {}, () => { s.player.hp = 100; least = Math.min(least, len(f.x - 20.5, f.y - 18)); way += len(f.x - was.x, f.y - was.y); was = { x: f.x, y: f.y } }); expect(least).toBeGreaterThan(2.5); expect(way).toBeGreaterThan(120)
})
test('a rider starts on wide ground, is beaten like anybody, and is not kicked off', () => {
  const w = world(), s = createState(w, 5), f = addFoe(w, s, 'rider', 20.5, 17.5, true); expect(f.y).toBeLessThan(15); expect(wideSpot(w, 20.5, 17.5, 9)!.y).toBeLessThan(10)
  Object.assign(s.player, { x: f.x - 1, y: f.y, yaw: 0 }); step(w, s, { kick: true }); run(w, s, 6); expect(f.push).toBeUndefined()
  let broke = 0; for (let i = 0; i < 2000 && !broke; i++) { const p = s.player; p.hp = 100; step(w, s, { turn: turnTo(p.yaw, bearing(f.x - p.x, f.y - p.y)), look: -p.pitch - 0.05, fire: true }); broke += s.events.filter(e => e.type === 'break').length } expect(broke).toBe(1); expect(f.mode).toBe('broken')
})
test('a map with no wide ground leaves a rider where it is, without an error', () => {
  const w = world(['######', '#S...#', '######']), s = createState(w, 5); addFoe(w, s, 'rider', 3.5, 1.5, true); expect(() => run(w, s, 300)).not.toThrow(); expect(wideSpot(w, 1, 1)).toBe(null)
})
test('a save made in the saddle comes back, and a broken one is refused', () => {
  const { w, s } = up(); addFoe(w, s, 'rider', 30, 6, true); run(w, s, 200, { y: 1, x: 0.3, run: true }); const saved = copy(s); expect(checkState(w, copy(saved))).toEqual(s); expect(mapMoved(w, saved)).toBe(false)
  const a = copy(saved), b = copy(saved); run(w, a, 300, { y: 1 }); run(w, b, 300, { y: 1 }); expect(a).toEqual(b)
  for (const bad of [{ yaw: 0 }, { yaw: 0, pace: 9 }, { yaw: NaN, pace: 0 }, 3]) expect(() => checkState(w, { ...saved, player: { ...saved.player, ride: bad } })).toThrow('riding')
  expect(() => checkState(makeWorld({ ...w, player: { ...w.player, mount: undefined } }), saved)).toThrow('riding')
})
test('wrong numbers for a horse are refused', () => {
  for (const bad of [{ radius: 0.6 }, { speed: 0 }, { run: 0.5 }, { eye: 3 }, { nose: 0 }]) expect(() => world(field(), { mount: { ...horse, ...bad } })).toThrow('player mount')
  const w = world(); expect(() => makeWorld({ ...w, foes: { rider: { ...w.foes.rider, turn: 0 } } })).toThrow('foe rider')
})
test('getting on turns the view to the front within half a second, unless the player looks around', () => {
  const w = world(), s = createState(w, 1); s.player.yaw = 2; mount(w, s, { x: 10, y: 8, yaw: -1 }); run(w, s, 10); expect(s.player.yaw).toBeLessThan(1.9); run(w, s, 20); expect(s.player.yaw).toBeCloseTo(-1)
  const b = createState(w, 1); b.player.yaw = 2; mount(w, b, { x: 10, y: 8, yaw: -1 }); run(w, b, 1, { turn: 0.1 }); run(w, b, 40); expect(b.player.yaw).toBeCloseTo(2.1)
})
test('only the rider can be hit: a shot at the legs of the horse goes past', () => {
  const at = (look: number, aid = 0) => { const w = world(), s = createState(w, 1); const f = addFoe(w, s, 'rider', 14, 8, true); Object.assign(f, { x: 14, y: 8.5, ready: 1e6 }); s.player.aid = aid; step(w, s, { fire: true, look }); return f.hp }
  expect([at(0.03), at(-0.25), at(-0.2, 0.09)]).toEqual([20, 30, 20])
})
test('a horse that backs over an edge is not stuck', () => {
  const rows = field(), heights = rows.map(r => [...r].map((_, x) => x > 14 ? '2' : '0').join('')), w = makeWorld({ ...world(), map: makeMap({ rows, heights, unit: 0.25, legend: { '#': { wall: 'brick' }, S: { thing: 'start' } } }) })
  const s = createState(w, 1); expect(mount(w, s, { x: 16, y: 8, yaw: 0 })).toBe(true); run(w, s, 400, { y: -1 }); expect(s.player.x).toBeLessThan(13.5); expect(s.player.z).toBeCloseTo(0); run(w, s, 60, { x: 1, y: 1 }); expect(s.player.ride!.yaw).toBeGreaterThan(0.5); expect(checkState(w, copy(s))).toEqual(s)
})
test('a wall that a new version put through the horse is noticed', () => {
  const { s } = up(), w = world(field().map((r, y) => y === 8 ? r.slice(0, 11) + '#' + r.slice(12) : r)); expect(mapMoved(w, s)).toBe(true); expect(horseRoom(w, s, { x: 10, y: 8, yaw: 0 })).toBe(false); expect(horseRoom(w, s, { x: 10, y: 5, yaw: 0 })).toBe(true)
})
test('a horse can be turned right round anywhere it has room, also with its nose against a wall or in a corner', () => {
  const w = world()
  for (const [x, y] of [[1.5, 8], [38.5, 8], [20, 1.5], [20, 15.5], [1.5, 1.5], [38.4, 1.6], [38.4, 15.4], [12, 21.5], [30, 20.6]]) for (let k = 0; k < 8; k++) for (const rein of [1, -1]) for (const pace of [0, 0.25, 1]) {
    const s = createState(w, 1); if (!mount(w, s, { x, y, yaw: k * Math.PI / 4 })) continue
    let round = 0, was = s.player.ride!.yaw; run(w, s, 260, { x: rein, y: pace }, () => { round += turnTo(was, s.player.ride!.yaw); was = s.player.ride!.yaw })
    expect(round * rein, `${x}, ${y}, heading ${k}, rein ${rein}, pace ${pace}`).toBeGreaterThan(Math.PI * 1.2)
  }
})
test('a horse that catches the corner of a house steps round it, whatever the reins do', () => {
  const rows = Array.from({ length: 24 }, (_, y) => Array.from({ length: 24 }, (_, x) => !x || !y || x === 23 || y === 23 || x > 8 && x < 14 && y > 8 && y < 14 ? '#' : x === 4 && y === 20 ? 'S' : '.').join('')), w = world(rows)
  for (const off of [0.1, 0.3, 0.5, 0.7]) for (const rein of [-0.25, 0, 0.25]) for (const [x, y, yaw] of [[14 + 0.42 - off, 20, -Math.PI / 2], [9 - 0.42 + off, 20, -Math.PI / 2], [3, 9 - 0.42 + off, 0], [20, 14 + 0.42 - off, Math.PI]]) {
    const s = createState(w, 1); expect(mount(w, s, { x, y, yaw })).toBe(true); run(w, s, 60 * 4, { y: 1, x: rein }); const p = s.player; expect(len(p.x - x, p.y - y), `${x}, ${y}, ${rein}`).toBeGreaterThan(5)
  }
})
test('a horse is only got on where it fits, and never off the map', () => {
  const w = world(), s = createState(w, 1), was = JSON.stringify(s)
  for (const at of [{ x: -5, y: -5, yaw: 0 }, { x: 900, y: 8, yaw: 0 }, { x: NaN, y: 8, yaw: 0 }, { x: 20, y: 8, yaw: NaN }]) expect(mount(w, s, at)).toBe(false)
  expect(JSON.stringify(s)).toBe(was)
})
test('a rider on a map without room for a horse does not fill the save', () => {
  const rows = Array.from({ length: 12 }, (_, y) => Array.from({ length: 24 }, (_, x) => !x || !y || x === 23 || y === 11 || y % 3 === 0 && x > 2 ? '#' : x === 1 && y === 1 ? 'S' : '.').join('')), w = world(rows), s = createState(w, 1)
  addFoe(w, s, 'rider', 20.5, 7.5, true); run(w, s, 60 * 10); const size = JSON.stringify(s).length; run(w, s, 60 * 30); expect(JSON.stringify(s).length).toBeLessThan(size + 500)
})
