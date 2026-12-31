import { describe, it, expect } from 'vitest'
import {
  addFoe, aimHelp, bearing, calm, checkState, clearLine, createState, explore, eyes, facing, foeKind, hiddenSpot, inMark, makeMap, makeWorld,
  slide, solid, step, trace, turnTo, walkField, walkStep, type FoeKind, type FpsInput, type FpsState, type Gun, type World,
} from './fps.js'

const legend = {
  '#': { wall: 'brick' }, D: { door: 'oak' }, L: { door: 'iron', key: 'red' }, s: { thing: 'start' }, k: { thing: 'redkey' }, h: { thing: 'oil' }, a: { thing: 'nails' }, g: { thing: 'mortar' },
  r: { thing: 'rat' }, t: { thing: 'turret' }, l: { thing: 'lobber' }, b: { thing: 'bull' }, x: { thing: 'exit' },
}
const base = { hp: 30, damage: 7, speed: 0.03, radius: 0.3, tall: 0.6, windup: 20, rest: 40 }
const foes: Record<string, FoeKind> = {
  rat: { ...base, role: 'rush', range: 0.9 },
  turret: { ...base, role: 'shoot', range: 9, speed: 0, shotSpeed: 0.1 },
  lobber: { ...base, role: 'lob', range: 9, speed: 0, area: 1, flight: 50 },
  bull: { ...base, hp: 100, role: 'brute', range: 5, area: 0.5, shotSpeed: 0.15, damage: 20 },
}
const guns: Record<string, Gun> = {
  nailer: { damage: 10, wait: 10 },
  fan: { damage: 5, wait: 30, pellets: 6, spread: 0.2, range: 4, ammo: 'nails' },
  mortar: { damage: 25, wait: 30, speed: 0.2, splash: 1.2, ammo: 'nails' },
  clipper: { damage: 5, wait: 5, clip: 3, reload: 30, kick: 0.05 },
}
const items = { redkey: { key: 'red' }, oil: { heal: 20 }, nails: { ammo: { nails: 5 } }, mortar: { gun: 'mortar' } }
const worldOf = (rows: string[], more: { heights?: string[]; unit?: number; foes?: Record<string, FoeKind>; player?: object } = {}): World =>
  makeWorld({ map: makeMap({ rows, legend, heights: more.heights, unit: more.unit }), guns, foes: more.foes ?? foes, items, player: { most: { nails: 10 }, ...more.player } })
const run = (w: World, s: FpsState, n: number, input: FpsInput = {}) => { const seen: string[] = []; for (let i = 0; i < n; i++) { step(w, s, input); seen.push(...s.events.map(e => e.type)) } return seen }
const HALL = ['##########', '#s.......#', '##########']

describe('angles', () => {
  it('match the usual maths closely', () => {
    for (let a = -7; a < 7; a += 0.013) {
      const way = facing(a)
      expect(way.x).toBeCloseTo(Math.cos(a), 6)
      expect(way.y).toBeCloseTo(Math.sin(a), 6)
      expect(Math.abs(turnTo(bearing(way.x, way.y), a))).toBeLessThan(1e-6)
    }
    expect(turnTo(3, -3)).toBeCloseTo(Math.PI * 2 - 6, 9)
  })
})

describe('maps', () => {
  it('read walls, heights, doors and things', () => {
    const map = makeMap({ rows: ['####', '#sL#', '####'], legend, heights: ['0000', '0120', '0000'], unit: 0.5 })
    expect([map.width, map.height, map.floors[5], map.floors[6]]).toEqual([4, 3, 0.5, 1])
    expect(map.doors).toEqual([{ cell: 6, kind: 'iron', key: 'red' }])
    expect(map.things).toEqual([{ kind: 'start', x: 1.5, y: 1.5 }])
  })
  it('refuse what cannot be played', () => {
    const make = (rows: string[], heights?: string[]) => () => makeMap({ rows, legend, heights })
    expect(make(['###', '#s.', '###'])).toThrow(/outer wall/)
    expect(make(['###', '#?#', '###'])).toThrow(/Unknown map letter/)
    expect(make(['###', '#s#', '##'])).toThrow(/same length/)
    expect(make(['###', '#s#', '###'], ['000', '0z0', '000'])).toThrow(/Bad height/)
    expect(() => worldOf(['###', '#.#', '###'])).toThrow(/one start/)
    expect(() => makeWorld({ map: worldOf(HALL).map, guns: { a: { damage: 1, wait: 5, splash: 1 } }, foes, items })).toThrow(/gun a/)
  })
})

describe('moving', () => {
  it('slides along a wall instead of stopping', () => {
    const w = worldOf(HALL), s = createState(w, 1, { yaw: 0.6 })
    run(w, s, 60, { y: 1 })
    expect(s.player.x).toBeGreaterThan(3)
    expect(s.player.y).toBeLessThanOrEqual(2 - w.player.radius)
  })
  it('walks up a step, not up a ledge, and falls down again', () => {
    const go = (heights: string) => { const w = worldOf(HALL, { heights: ['0000000000', heights, '0000000000'] }), s = createState(w, 1); run(w, s, 80, { y: 1 }); return s.player }
    expect(go('0001111110').z).toBe(0.25)
    expect(go('0002222220')).toMatchObject({ z: 0 })
    expect(go('0002222220').x).toBeLessThan(3)
    const w = worldOf(HALL, { heights: ['0000000000', '0440000000', '0000000000'] }), s = createState(w, 1)
    let air = 0
    for (let i = 0; i < 100; i++) { step(w, s, { y: 1 }); if (s.player.z > 0 && s.player.z < 1) air++ }
    expect(air).toBeGreaterThan(5)
    expect(s.player.z).toBe(0)
  })
  it('is no faster at an angle', () => {
    const w = worldOf(['#######', '#s....#', '#.....#', '#.....#', '#.....#', '#######']), far = (input: FpsInput) => { const s = createState(w, 1); run(w, s, 40, input); return Math.hypot(s.player.x - 1.5, s.player.y - 1.5) }
    expect(far({ x: 1, y: 1 })).toBeCloseTo(far({ y: 1 }), 5)
  })
  it('never passes a wall in one big push', () => {
    const w = worldOf(HALL), body = { x: 1.5, y: 1.5, z: 0 }
    slide(w, createState(w, 1), body, 0, 5, 0.3)
    expect(body.y).toBeLessThan(1.71)
  })
})

describe('doors and keys', () => {
  it('a plain door opens at the player and blocks sight until it has', () => {
    const w = worldOf(['########', '#s.D..t#', '########']), s = createState(w, 1)
    run(w, s, 60)
    expect(s.foes[0].mode).toBe('asleep')
    expect(s.doors[0]).toBe(0)
    run(w, s, 30, { y: 1 })
    expect(s.doors[0]).toBeGreaterThan(0)
    expect(solid(w, s, w.map.doors[0].cell)).toBe(s.doors[0] < 1)
    run(w, s, 40)
    expect(s.doors[0]).toBe(1)
    expect(s.foes[0].mode).not.toBe('asleep')
  })
  it('a locked one says which key it wants, and opens with it', () => {
    const shut = worldOf(['########', '#s.L..x#', '########']), s = createState(shut, 1)
    expect(run(shut, s, 150, { y: 1 })).toContain('locked')
    expect(s.doors[0]).toBe(0)
    const open = worldOf(['########', '#skL..x#', '########']), o = createState(open, 1)
    run(open, o, 150, { y: 1 })
    expect(o.player.keys).toEqual(['red'])
    expect(o.player.x).toBeGreaterThan(5)
  })
})

describe('running, kneeling, dodging and kicking', () => {
  const moves = { run: 1.6, crouch: { tall: 0.4, eye: 0.35, speed: 0.5 }, dodge: { ticks: 16, safe: 10, speed: 0.12, rest: 30 }, kick: { damage: 6, reach: 0.7, push: 1.2, wait: 30 } }
  const long = (n: number) => ['#'.repeat(n), '#s' + '.'.repeat(n - 3) + '#', '#'.repeat(n)]
  const far = (input: FpsInput, player: object = moves, n = 60) => { const w = worldOf(long(24), { player }), s = createState(w, 1); run(w, s, n, input); return { s, w, x: s.player.x - 1.5 } }
  it('a game that names none of them plays as before', () => {
    const all = { y: 1, run: true, crouch: true, dodge: true, kick: true }
    expect(far(all, {}).s).toEqual(far({ y: 1 }, {}).s)
  })
  it('running is faster, only ahead, and firing stops it', () => {
    const walk = far({ y: 1 }).x
    expect(far({ y: 1, run: true }).x / walk).toBeCloseTo(1.6, 1)
    expect(far({ y: 1, run: true, fire: true }).x).toBeCloseTo(walk, 5)
    expect(far({ x: 1, run: true }).s.player.fast).toBe(false)
  })
  it('kneeling is slow and low, and running or dodging stands up again', () => {
    const w = worldOf(long(24), { player: moves }), s = createState(w, 1)
    run(w, s, 1, { crouch: true }); run(w, s, 20)
    expect([s.player.duck, s.player.low, eyes(w, s.player).z]).toEqual([true, 1, 0.35])
    const from = s.player.x; run(w, s, 60, { y: 1 })
    expect((s.player.x - from) / far({ y: 1 }).x).toBeCloseTo(0.5, 1)
    run(w, s, 20, { y: 1, run: true }); expect([s.player.duck, s.player.low]).toEqual([false, 0])
    run(w, s, 1, { crouch: true }); run(w, s, 1, { dodge: true }); expect(s.player.duck).toBe(false)
  })
  it('behind something low, a kneeling player is safe from shots and can still fire over it', () => {
    const hit = (duck: boolean) => {
      const w = worldOf(['########', '#s....t#', '########'], { heights: ['00000000', '00100000', '00000000'], unit: 0.32, foes: { ...foes, turret: { ...foes.turret, tall: 0.75, hp: 500 } }, player: { ...moves, tall: 0.75, eye: 0.6 } }), s = createState(w, 1)
      if (duck) run(w, s, 1, { crouch: true })
      run(w, s, 600, {}); const hp = s.player.hp
      s.player.aid = 0.2; const seen = run(w, s, 60, { fire: true })
      return [hp < 100, seen.includes('hit')]
    }
    expect([hit(false), hit(true)]).toEqual([[true, true], [false, true]])
  })
  it('a dodge goes the way the player walks, nothing hurts at its start, and it needs a rest', () => {
    const w = worldOf(['#######', '#.....#', '#..s..#', '#.....#', '#######'], { player: moves }), s = createState(w, 1), { x, y } = s.player
    expect(run(w, s, 1, { x: 1, dodge: true })).toContain('dodge')
    run(w, s, 15); expect(s.player.y - y).toBeGreaterThan(1); expect(s.player.x).toBeCloseTo(x, 5)
    expect(run(w, s, 29, { dodge: true })).not.toContain('dodge')
    // Standing still, it goes back.
    const at = s.player.x; expect(run(w, s, 3, { dodge: true })).toContain('dodge'); run(w, s, 16); expect(s.player.x).toBeLessThan(at - 0.5)
    const struck = (late: number) => {
      const w = worldOf(long(12), { player: moves }), s = createState(w, 1); run(w, s, 1, { dodge: true }); run(w, s, late - 1)
      s.shots.push({ x: s.player.x + 0.3, y: s.player.y, z: 0.3, vx: -0.1, vy: 0, vz: 0, by: 'turret', mine: false, damage: 7, splash: 0, life: 9 })
      const seen = run(w, s, 1); return [s.player.hp, seen.includes('dodged')]
    }
    expect([struck(9), struck(10)]).toEqual([[100, true], [93, false]])
  })
  it('a kick hurts who is close in front, throws them back and breaks off their attack, but never twice in a row', () => {
    const w = worldOf(long(12), { player: moves }), s = createState(w, 1), rat = addFoe(w, s, 'rat', 2.3, 1.5, true)
    rat.ready = 0; run(w, s, 5); expect(rat.mode).toBe('windup')
    run(w, s, 7, { kick: true }); expect([rat.hp, rat.mode]).toEqual([24, 'walk'])
    const from = rat.x; run(w, s, 20); expect(rat.x - from).toBeGreaterThan(0.6)
    expect(s.player.hp).toBe(100)
    rat.x = 2.3; rat.ready = 1e9; run(w, s, 12, { kick: true }); expect(rat.hp).toBe(18); expect(rat.push).toBeUndefined()
    // Not behind the player, not out of reach, and a brute goes on.
    const miss = createState(w, 1), back = addFoe(w, miss, 'rat', 2.9, 1.5, true); run(w, miss, 8, { kick: true, turn: 0 }); expect(back.hp).toBe(30)
    const wide = createState(w, 1), bull = addFoe(w, wide, 'bull', 2.4, 1.5, true); bull.ready = 0; run(w, wide, 5); expect(bull.mode).toBe('windup'); run(w, wide, 8, { kick: true }); expect([bull.hp, bull.mode]).toEqual([94, 'windup'])
  })
  it('a shot at somebody within reach always lands', () => {
    for (const near of [0.55, 0.7, 1]) for (const look of [0, 0.15, -0.3]) {
      const w = worldOf(long(12), { foes: { ...foes, rat: { ...foes.rat, tall: 0.75 } } }), s = createState(w, 1), rat = addFoe(w, s, 'rat', 1.5 + near, 1.5, true)
      s.player.pitch = look; run(w, s, 1, { fire: true }); expect(rat.hp, `${near} ${look}`).toBe(20)
    }
  })
  it('a save in the middle of any of them opens, and a wrong one is refused', () => {
    const w = worldOf(long(12), { player: moves }), s = createState(w, 1); addFoe(w, s, 'rat', 2.2, 1.5, true)
    for (let i = 0; i < 120; i++) { step(w, s, { y: i % 3 ? 1 : 0, run: i % 40 < 9, crouch: i % 31 === 0, dodge: i % 47 === 0, kick: i % 23 === 0 }); expect(checkState(w, JSON.parse(JSON.stringify(s)))).toEqual(s) }
    for (const bad of [{ low: 2 }, { duck: 1 }, { boot: 1e9 }, { dash: null }, { dash: { left: 99, safe: 0, rest: 0, x: 0, y: 0 } }]) expect(() => checkState(w, { ...s, player: { ...s.player, ...bad } })).toThrow(/Broken save/)
  })
})

describe('slopes', () => {
  // The same map with the corners of every cell written out. Flat ground has to play exactly as it does without them.
  const tilt = (w: World, corner: (x: number, y: number) => number): World => { const { width, height, floors } = w.map, slopes: number[] = []
    for (let y = 0; y < height; y++) for (let x = 0; x < width; x++) for (const [i, j] of [[0, 0], [0, 1], [1, 1], [1, 0]]) slopes.push(floors[y * width + x] + corner(x + i, y + j))
    return makeWorld({ ...w, map: { ...w.map, floors: floors.map((f, c) => f + (slopes[c * 4] - f + slopes[c * 4 + 2] - f) / 2), slopes } }) }
  const rows = ['############', '#s...#.....#', '#..........#', '#....r..t..#', '#..........#', '############']
  it('of nothing change nothing', () => {
    const flat = worldOf(rows, { heights: ['000000000000', '000000000000', '000011000000', '000012000000', '000000000000', '000000000000'] }), same = tilt(flat, () => 0), a = createState(flat, 4), b = createState(same, 4)
    for (let i = 0; i < 900; i++) { const input = { y: Math.sin(i / 40), x: Math.cos(i / 55), turn: Math.sin(i / 23) / 20, fire: i % 90 < 8 }; step(flat, a, input); step(same, b, input) }
    expect(b).toEqual(a)
  })
  it('are walked up and down without a hop, by players and by foes, and stop a level shot', () => {
    const w = tilt(worldOf(['##############', '#s..........r#', '##############'], { foes: { rat: { ...foes.rat, speed: 0.05 } } }), x => Math.max(0, 2 - Math.abs(x - 7) * 0.5)), s = createState(w, 1)
    expect(trace(w, s, { x: 1.5, y: 1.5, z: 1 }, { x: 12.5, y: 1.5, z: 1 })).toMatchObject({ what: 'floor', x: 5, z: 1 })
    expect(trace(w, s, { x: 1.5, y: 1.5, z: 2.1 }, { x: 12.5, y: 1.5, z: 2.1 }).what).toBeNull()
    let top = 0, air = 0
    const { state } = { state: s }; s.foes[0].mode = 'broken'
    for (let i = 0; i < 260 && state.player.x < 11; i++) { step(w, s, { y: 1 }); top = Math.max(top, s.player.z); if (s.player.vz) air++ }
    expect(s.player.x).toBeGreaterThan(10.9); expect(top).toBeCloseTo(2, 1); expect(air).toBe(0)
    // Back at the start, the rat comes over the hill.
    const t = createState(w, 1), high: number[] = []; t.foes[0].mode = 'walk'
    for (let i = 0; i < 600 && t.foes[0].x > 3; i++) { step(w, t); high.push(t.foes[0].z) }
    expect(Math.max(...high)).toBeCloseTo(2, 1); expect(t.foes[0].x).toBeLessThan(4)
  })
})

describe('sight and shots', () => {
  it('walls, shut doors and ledges stop a line, and it says where', () => {
    const w = worldOf(['########', '#s.D..t#', '#...#..#', '########'], { heights: ['00000000', '00000000', '00400000', '00000000'] }), s = createState(w, 1)
    expect(trace(w, s, { x: 1.5, y: 1.5, z: 0.5 }, { x: 6.5, y: 1.5, z: 0.5 })).toMatchObject({ what: 'door', x: 3 })
    s.doors[0] = 1
    expect(clearLine(w, s, { x: 1.5, y: 1.5, z: 0.5 }, { x: 6.5, y: 1.5, z: 0.5 })).toBe(true)
    expect(trace(w, s, { x: 1.5, y: 2.5, z: 1.5 }, { x: 6.5, y: 2.5, z: 1.5 })).toMatchObject({ what: 'wall', x: 4 })
    expect(trace(w, s, { x: 1.5, y: 2.5, z: 0.5 }, { x: 3.5, y: 2.5, z: 0.5 })).toMatchObject({ what: 'floor', x: 2 })
    expect(clearLine(w, s, { x: 1.5, y: 2.5, z: 1.2 }, { x: 3.5, y: 2.5, z: 1.2 })).toBe(true)
    expect(trace(w, s, { x: 1.5, y: 1.5, z: 1 }, { x: 3.5, y: 1.5, z: -1 })).toMatchObject({ what: 'floor', at: 0.5, x: 2.5 })
  })
  it('a level shot passes over a low foe on a lower floor, and hits when aimed down', () => {
    const w = worldOf(['#######', '#s...t#', '#######'], { heights: ['0000000', '0400000', '0000000'] })
    const fire = (pitch: number) => { const s = createState(w, 1); s.player.pitch = pitch; step(w, s, { fire: true }); return s.foes[0].hp }
    expect(fire(0)).toBe(30)
    expect(fire(-0.3)).toBe(20)
  })
  it('spread shots reach only so far, and one pull is one hit', () => {
    const near = worldOf(['#######', '#s.t..#', '#######']), far = worldOf(['##########', '#s.....t.#', '##########'])
    for (const [w, hits] of [[near, 1], [far, 0]] as const) {
      const s = createState(w, 1, { guns: ['fan'], gun: 'fan', ammo: { nails: 3 } })
      step(w, s, { fire: true })
      expect(s.events.filter(e => e.type === 'hit').length).toBe(hits)
      expect(s.player.ammo.nails).toBe(2)
    }
  })
  it('a flying shot bursts on a foe, reaches its neighbour, hurts the shooter less and stops at a wall', () => {
    const w = worldOf(['########', '#s...t.#', '#.##.t.#', '########'])
    const s = createState(w, 1, { guns: ['mortar'], gun: 'mortar', ammo: { nails: 3 } })
    expect(run(w, s, 30, {}).includes('burst')).toBe(false)
    step(w, s, { fire: true })
    expect(s.shots.length).toBe(1)
    const seen = run(w, s, 25)
    expect(seen.filter(e => e === 'hit').length).toBe(2)
    const wall = worldOf(['###', '#s#', '###']), me = createState(wall, 1, { guns: ['mortar'], gun: 'mortar', ammo: { nails: 1 } })
    step(wall, me, { fire: true }); run(wall, me, 20)
    expect(me.player.hp).toBe(100 - Math.ceil(25 / 3))
  })
  it('reloads when asked right after a shot, while the gun still waits', () => {
    const w = worldOf(HALL), s = createState(w, 1, { guns: ['clipper'], gun: 'clipper' })
    step(w, s, { fire: true }); expect(s.player.clip.clipper).toBe(2); expect(s.player.ready).toBeGreaterThan(s.t + 1)
    step(w, s, { reload: true }); step(w, s, {})
    expect(s.player.reload).toBeGreaterThan(0)
  })
  it('clips empty, reload by themselves, and firing without a break spreads', () => {
    const w = worldOf(HALL), s = createState(w, 1, { guns: ['clipper'], gun: 'clipper' })
    const seen = run(w, s, 16, { fire: true })
    expect(seen.filter(e => e === 'shot').length).toBe(3)
    expect(seen).toContain('reload')
    expect(s.player.kick).toBeGreaterThan(0.1)
    run(w, s, 45)
    expect([s.player.clip.clipper, s.player.kick]).toEqual([3, 0])
  })
  it('an empty gun says so and changes to one that works', () => {
    const w = worldOf(HALL), s = createState(w, 1, { guns: ['nailer', 'fan'], gun: 'fan' })
    step(w, s, { fire: true })
    expect([s.events[0].type, s.player.gun]).toEqual(['empty', 'nailer'])
  })
})

describe('aim help', () => {
  const w = worldOf(['#######', '#s...t#', '#.....#', '#######'])
  it('turns a near miss, leaves a far one, and is off at 0', () => {
    const fire = (yaw: number, aid: number, pitch = 0) => { const s = createState(w, 1, { yaw, aid }); s.player.pitch = pitch; step(w, s, { fire: true }); return s.foes[0].hp }
    expect(fire(0.15, 0)).toBe(30)
    expect(fire(0.15, 0.12)).toBe(20)
    expect(fire(0.4, 0.12)).toBe(30)
    expect(fire(0, 0.16, 0.15)).toBe(20)
    expect(fire(0, 0, 0.15)).toBe(30)
  })
  it('does not reach round a wall', () => {
    const wall = worldOf(['#######', '#s.#.t#', '#.....#', '#######']), s = createState(wall, 1, { aid: 1 })
    expect(aimHelp(wall, s).foe).toBe(0)
  })
})

describe('foes', () => {
  it('a rusher winds up in view before it hits, and stepping back avoids it', () => {
    const w = worldOf(HALL.map(r => r.replace('....', '..r.'))), s = createState(w, 1)
    let warned = -1
    while (s.player.hp === 100 && s.t < 600) { step(w, s); if (s.events.some(e => e.type === 'windup')) warned = s.t }
    expect(s.player.hp).toBe(93)
    expect(s.t - warned).toBeGreaterThanOrEqual(foes.rat.windup)
    const dodge = createState(w, 1, { yaw: 0 })
    dodge.player.x = 3.5
    for (let hits = 0; hits < 1 && dodge.t < 600; hits += +dodge.events.some(e => e.type === 'attack')) step(w, dodge, dodge.foes[0].mode === 'windup' ? { y: -1 } : {})
    expect(dodge.player.hp).toBe(100)
  })
  it('a group takes turns and keeps no time, and a replay is the same', () => {
    const rows = ['############', '#s.........#', '#......t...#', '#......t...#', '#......t...#', '############'], pair = { ...foes, turret: { ...foes.turret, windup: 38, rest: 62, damage: 0.01 } }
    const starts = (more: object, kind: object = {}) => {
      const w = makeWorld({ map: makeMap({ rows, legend }), guns, items, foes: { ...pair, turret: { ...pair.turret, ...kind } }, ...more }), s = createState(w, 1), out: [number, number][] = []
      for (let i = 0; i < 1500; i++) { step(w, s); for (const e of s.events) if (e.type === 'windup') out.push([s.t, e.foe!]) }
      return out
    }
    const closest = (list: [number, number][]) => Math.min(...list.slice(1).map(([t], i) => t - list[i][0]))
    expect(closest(starts({}))).toBe(0)
    const apart = starts({ turns: 14 }, { spread: 24 })
    expect(closest(apart)).toBeGreaterThanOrEqual(14)
    const gaps = apart.filter(([, id]) => id === apart[0][1]).map(([t]) => t).map((t, i, all) => t - all[i - 1]).slice(1)
    expect(new Set(gaps).size).toBeGreaterThan(3)
    expect(starts({ turns: 14 }, { spread: 24 })).toEqual(apart)
    expect(() => starts({ turns: -1 })).toThrow('turns'); expect(() => starts({}, { spread: -1 })).toThrow('foe')
  })
  it('a bolt can be sidestepped, and hits someone who stands still', () => {
    const w = worldOf(['##########', '#s......t#', '#........#', '##########']), still = createState(w, 1), quick = createState(w, 1)
    run(w, still, 220)
    expect(still.player.hp).toBeLessThan(100)
    for (let i = 0; i < 220; i++) step(w, quick, { x: Math.floor(i / 30) % 2 ? -1 : 1 })
    expect(quick.player.hp).toBeGreaterThan(still.player.hp)
  })
  it('a burst is marked first and hits exactly what it showed', () => {
    const w = worldOf(['###########', '#s......l.#', '#.........#', '#.........#', '#.........#', '###########'])
    for (const [away, hurt] of [[0.97, true], [1.03, false]] as const) {
      const s = createState(w, 1)
      while (!s.marks.length) step(w, s)
      const mark = s.marks[0]
      expect(mark.due - s.t).toBeGreaterThanOrEqual(foes.lobber.flight! - 1)
      s.player.x = mark.x + away; s.player.y = mark.y
      expect(inMark(w, s, mark, s.player)).toBe(hurt)
      while (s.marks.includes(mark) || s.marks.some(m => m.born === mark.born)) step(w, s)
      expect(s.player.hp < 100).toBe(hurt)
    }
  })
  it('a charge stays in its lane, ends at the wall, and misses who left it', () => {
    const w = worldOf(['##########', '#s...b...#', '#........#', '#........#', '##########'])
    const s = createState(w, 1)
    while (!s.marks.length) step(w, s)
    const lane = { ...s.marks[0] }
    expect(lane.kind).toBe('lane')
    expect(lane.x2).toBeGreaterThanOrEqual(1 + foes.bull.radius / 2 - 0.01)
    s.player.x = lane.x2 + 0.5; s.player.y = lane.y + lane.r + 0.05
    let strayed = 0, nearest = 9
    for (let i = 0; i < 120 && s.marks.length; i++) { step(w, s); nearest = Math.min(nearest, s.foes[0].x); strayed = Math.max(strayed, Math.abs(s.foes[0].y - lane.y)) }
    expect([s.player.hp, strayed < 0.01]).toEqual([100, true])
    expect(nearest).toBeGreaterThanOrEqual(1 + foes.bull.radius - 1e-6)
    const stay = createState(w, 1)
    run(w, stay, 150)
    expect(stay.player.hp).toBeLessThanOrEqual(80)
  })
  it('walls shield from a burst', () => {
    const w = worldOf(['######', '#s#..#', '#....#', '######']), s = createState(w, 1), mark = { x: 3.5, y: 1.5, z: 0, x2: 3.5, y2: 1.5, r: 3 }
    expect(inMark(w, s, mark, { x: 1.5, y: 1.5, z: 0 })).toBe(false)
    expect(inMark(w, s, mark, { x: 3.5, y: 2.5, z: 0 })).toBe(true)
  })
  it('wake at a shot they can hear, not through a shut door', () => {
    const w = worldOf(['#########', '#s.#..D.#', '#..#..#r#', '#.....#.#', '#r....###', '#########']), s = createState(w, 1, { yaw: 3 })
    for (const f of s.foes) f.yaw = 0
    const blind = { ...w, foes: { ...w.foes, rat: { ...w.foes.rat, sight: 0.5 } } }
    run(blind, s, 20)
    expect(s.foes.map(f => f.mode)).toEqual(['asleep', 'asleep'])
    step(blind, s, { fire: true })
    expect(s.foes.map(f => f.mode).sort()).toEqual(['asleep', 'walk'])
  })
  it('walk round walls to reach the player and never into each other', () => {
    const w = worldOf(['#########', '#s..#rr.#', '###.#.###', '###...###', '#########']), s = createState(w, 1)
    for (const f of s.foes) f.mode = 'walk'
    run(w, s, 400)
    expect(s.player.hp).toBeLessThan(100)
    expect(Math.hypot(s.foes[0].x - s.foes[1].x, s.foes[0].y - s.foes[1].y)).toBeGreaterThan(0.4)
  })
  it('climb only what the player could', () => {
    const heights = (n: string) => ['0000000000', '000' + n.repeat(6) + '0', '0000000000'], reach = (n: string) => {
      const w = worldOf(HALL.map(r => r.replace('....', '...r')), { heights: heights(n) }), s = createState(w, 1)
      return walkField(w, s, s.foes[0].x, s.foes[0].y)[w.map.width + 1]
    }
    expect([reach('1') > 0, reach('4')]).toEqual([true, -1])
  })
  it('a boss changes with its health', () => {
    const w = worldOf(HALL.map(r => r.replace('....', '...t')), { foes: { ...foes, turret: { ...foes.turret, phases: [{ below: 0.7, role: 'lob', area: 1, flight: 40 }, { below: 0.4, speed: 0.05 }] } } })
    const s = createState(w, 1), f = s.foes[0]
    expect(foeKind(w, f).role).toBe('shoot')
    expect(run(w, s, 5, { fire: true })).toContain('phase')
    expect([f.phase, foeKind(w, f).role, foeKind(w, f).speed]).toEqual([1, 'lob', 0])
    run(w, s, 5, { fire: true }); f.hp = 11
    while (f.phase < 2 && s.t < 200) step(w, s, { fire: true })
    expect(foeKind(w, f)).toMatchObject({ speed: 0.05, role: 'shoot' })
  })
  it('late arrivals come near and out of sight', () => {
    const w = worldOf(['###########', '#s........#', '#.#######.#', '#.........#', '###########']), s = createState(w, 5), field = walkField(w, s, s.player.x, s.player.y)
    for (let i = 0; i < 20; i++) {
      const spot = hiddenSpot(w, s, 3, 9)!, steps = field[Math.floor(spot.y) * 11 + Math.floor(spot.x)]
      expect(steps).toBeGreaterThanOrEqual(3); expect(steps).toBeLessThanOrEqual(9)
      expect(clearLine(w, s, eyes(w, s.player), { ...spot, z: 0.5 })).toBe(false)
    }
    addFoe(w, s, 'rat', 1.5, 3.5, true)
    expect(s.foes.at(-1)!.mode).toBe('walk')
  })
})

describe('things', () => {
  it('health waits until it is needed and stores have a top', () => {
    const w = worldOf(['######', '#sha.#', '######']), s = createState(w, 1, { ammo: { nails: 8 } })
    run(w, s, 60, { y: 1 })
    expect([s.items.map(i => i.kind), s.player.ammo.nails]).toEqual([['oil'], 10])
    s.player.hp = 50
    run(w, s, 60, { y: -1 })
    expect([s.items.length, s.player.hp]).toEqual([0, 70])
  })
  it('explore opens locked doors in the order the keys allow and lists what is out of reach', () => {
    expect(explore(worldOf(['########', '#sk.L.x#', '########']))).toMatchObject({ keys: ['red'], missed: [] })
    expect(explore(worldOf(['########', '#s..Lkx#', '########'])).missed.map(t => t.kind)).toEqual(['redkey', 'exit'])
    expect(explore(worldOf(['######', '#s..x#', '######'], { heights: ['000000', '000020', '000000'] })).missed.length).toBe(1)
  })
  it('the automap fills with what was looked at', () => {
    const w = worldOf(HALL), s = createState(w, 1)
    run(w, s, 20)
    expect([...s.seen.slice(11, 20)].every(c => c === '1')).toBe(true)
    const shut = worldOf(['########', '#s.D..x#', '########']), t = createState(shut, 1)
    run(shut, t, 20)
    expect(t.seen[8 + 3] + t.seen[8 + 4]).toBe('10')
  })
})

describe('state', () => {
  const w = worldOf(['############', '#s..r...t..#', '#..........#', '#.##D####..#', '#..l...b.a.#', '############'])
  // A made-up player that turns, walks and fires in a fixed pattern.
  const hands = (i: number): FpsInput => ({ x: i % 90 < 45 ? 1 : -1, y: i % 200 < 130 ? 1 : -0.5, turn: Math.floor(i / 40) % 3 ? 0.02 : -0.03, look: i % 50 < 25 ? 0.002 : -0.002, fire: i % 60 < 40 })
  it('the same seed and inputs give the same game, and a saved one goes on the same', () => {
    const start = () => createState(w, 42, { aid: 0.1, hp: 100 }), a = start(), b = start()
    for (let i = 0; i < 500; i++) { step(w, a, hands(i)); step(w, b, hands(i)) }
    expect(b).toEqual(a)
    const c = checkState(w, JSON.parse(JSON.stringify(a)))
    expect(c).toEqual(a)
    for (let i = 500; i < 1200; i++) { step(w, a, hands(i)); step(w, c, hands(i)) }
    expect(c).toEqual(a)
    const other = createState(w, 43, { aid: 0.1 })
    for (let i = 0; i < 1200; i++) step(w, other, { ...hands(i) })
    expect(other.rng).not.toBe(a.rng)
  })
  it('stops when the player is out of health', () => {
    const s = createState(w, 1)
    s.player.hp = 0
    const before = structuredClone(s)
    step(w, s, { y: 1, fire: true })
    expect(s).toEqual(before)
  })
  it('broken saves are refused', () => {
    const s = createState(w, 1)
    run(w, s, 260)
    const spoil: ((s: any) => void)[] = [x => { x.player.x = null }, x => { x.player.x = 0.5 }, x => { x.player.hp = 900 }, x => { x.player.gun = 'laser' }, x => { x.player.guns = [] }, x => { x.doors = [] }, x => { x.seen = 'abc' },
      x => { x.foes[0].kind = 'toString' }, x => { x.foes[0].hp = 0 }, x => { x.foes[0].mode = 'fly' }, x => { x.foes[1].y = 99 }, x => { x.items = [{ kind: 'gold', x: 1.5, y: 1.5 }] }, x => { x.shots = [{}] }, x => { x.marks = [{ kind: 'burst' }] }, x => { x.rng = -1 }]
    for (const change of spoil) { const bad = structuredClone(s); change(bad); expect(() => checkState(w, bad), String(change)).toThrow(/Broken save/) }
  })
  it('walkStep leads home from every cell', () => {
    const s = createState(w, 1)
    s.doors[0] = 1
    const field = walkField(w, s, 1.5, 1.5)
    field.forEach((n, cell) => {
      if (n <= 0) return
      const way = walkStep(w, s, field, cell % 12 + 0.5, Math.floor(cell / 12) + 0.5)!
      expect(Math.hypot(way.x, way.y)).toBeCloseTo(1, 6)
    })
    expect(walkStep(w, s, field, 1.5, 1.5)).toBeNull()
  })
})

describe('a charge into a corner', () => {
  it('hits once, stops at the player and leaves a way out', () => {
    const rows = ['########', '#s.....#', '#......#', '#......#', '########']
    for (let i = 0; i < 12; i++) {
      const w = worldOf(rows), s = createState(w, 1), p = s.player, bull = foes.bull
      p.x = 1 + w.player.radius + 0.02; p.y = p.x
      const f = addFoe(w, s, 'bull', 2.6 + (i % 4) * 0.5, 1.5 + Math.floor(i / 4) * 0.6)!, seen: string[] = []
      let nearest = 9
      while (seen.filter(e => e === 'windup').length < 2 && s.t < 600) { seen.push(...run(w, s, 1)); nearest = Math.min(nearest, Math.hypot(f.x - p.x, f.y - p.y)) }
      expect(seen.filter(e => e === 'hurt')).toHaveLength(1)
      expect(nearest).toBeGreaterThan(bull.radius + w.player.radius - 0.01)
      const from = { x: p.x, y: p.y }
      const out = [0, 1, 2, 3].map(q => { const c = structuredClone(s); c.player.yaw = q * Math.PI / 2; run(w, c, 30, { y: 1 }); return Math.hypot(c.player.x - from.x, c.player.y - from.y) })
      expect(Math.max(...out)).toBeGreaterThan(0.2)
    }
  })
})

describe('a ledge a whole cell high', () => {
  it('is no safe spot: foes above come down, and the player can still walk away', () => {
    const rows = ['##########', '#s.......#', '#........#', '##########'], heights = ['0000000000', '0000044440', '0000044440', '0000000000']
    for (const kind of ['rat', 'bull']) for (const gap of [0.27, 0.4, 0.6, 0.9]) {
      const w = worldOf(rows, { heights }), s = createState(w, 1), p = s.player
      p.x = 5 - gap; p.y = 1.5
      addFoe(w, s, kind, 6.2, 1.5, true)
      const seen = run(w, s, 900)
      expect(seen.includes('hurt'), `${kind} at ${gap}`).toBe(true)
      p.hp = 100
      const from = { x: p.x, y: p.y }
      const out = [0, 1, 2, 3].map(q => { const c = structuredClone(s); c.player.yaw = q * Math.PI / 2; run(w, c, 40, { y: 1 }); return Math.hypot(c.player.x - from.x, c.player.y - from.y) })
      expect(Math.max(...out), `${kind} at ${gap}`).toBeGreaterThan(0.2)
    }
  })
})

describe('saves that would freeze the game', () => {
  it('are refused', () => {
    const w = worldOf(HALL), s = createState(w, 1)
    expect(checkState(w, structuredClone(s))).toEqual(s)
    for (const spoil of [(p: any) => { p.x = 1.01; p.y = 1.01 }, (p: any) => { p.ready = 9999 }, (p: any) => { p.reload = 20 }, (p: any) => { p.guns = ['clipper']; p.gun = 'clipper'; p.clip.clipper = 1; p.reload = 9999 }]) {
      const bad = structuredClone(s)
      spoil(bad.player)
      expect(() => checkState(w, bad), spoil.toString()).toThrow()
    }
  })
})

describe('a state the rules just made', () => {
  it('can be loaded right after a dry shot', () => {
    const w = makeWorld({ map: makeMap({ rows: HALL, legend }), guns: { pop: { damage: 5, wait: 5, ammo: 'nails' } }, foes, items: {}, player: { most: { nails: 10 } } })
    const s = createState(w, 1)
    run(w, s, 1, { fire: true })
    expect(s.events.map(e => e.type)).toContain('empty')
    expect(checkState(w, structuredClone(s))).toEqual(s)
  })
})

describe('a retry', () => {
  it('does not replay the attack that was on its way at the checkpoint', () => {
    for (const kind of ['turret', 'lobber', 'bull', 'rat']) {
      const w = worldOf(HALL), s = createState(w, 1)
      addFoe(w, s, kind, kind === 'rat' ? 2.4 : 5.5, 1.5, true)
      const coming = () => kind === 'rat' ? s.foes[0].mode === 'windup' : kind === 'turret' ? s.shots.length > 0 : s.marks.length > 0
      for (let i = 0; i < 400 && !coming(); i++) step(w, s)
      expect(coming(), kind).toBe(true)
      const again = calm(structuredClone(s))
      expect(checkState(w, structuredClone(again))).toEqual(again)
      expect(run(w, again, 60), kind).not.toContain('hurt')
      expect(run(w, again, 900), kind).toContain('hurt')
    }
  })
})
