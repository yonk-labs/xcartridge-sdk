import { describe, it, expect } from 'vitest'
import { addFoe, checkState, coverFrom, coverNow, coverSpot, createState, eyes, foeInCover, lieRoom, makeMap, makeWorld, shotBlocked, stature, step, type Foe, type FoeKind, type FpsInput, type FpsState, type World } from './fps.js'

// A room of 20 by 11 with crates and a counter. A height of 6 is 0.6: low enough to fire over, too high to climb.
const ROOM = [
  '####################',
  '#..................#',
  '#............6.....#',
  '#..................#',
  '#.....6......6.....#',
  '#s....6............#',
  '#.....6......6.....#',
  '#..................#',
  '#.........66.......#',
  '#..................#',
  '####################',
]
const man = { hp: 60, damage: 10, speed: 0.04, radius: 0.3, tall: 1.5, range: 15, keep: 9, windup: 36, rest: 60, sight: 20 }
const FOES: Record<string, FoeKind> = {
  gunman: { ...man, role: 'shoot', shotSpeed: 0.2, cover: { tall: 0.8, stay: 600 } },
  plain: { ...man, role: 'shoot', shotSpeed: 0.2 },
  shaky: { ...man, role: 'shoot', shotSpeed: 0.2, sway: 0.06, speed: 0 },
  lobber: { ...man, role: 'lob', area: 1, flight: 50, speed: 0, over: true },
  level: { ...man, role: 'lob', area: 1, flight: 50, speed: 0 },
}
const PLAYER = { tall: 1.5, eye: 1.4, radius: 0.27, run: 1.5, crouch: { tall: 0.95, eye: 0.82, speed: 0.5, peek: 40 }, prone: { tall: 0.36, eye: 0.3, speed: 0.2, rise: 30 }, dodge: { ticks: 16, safe: 10, speed: 0.15, rest: 30 }, kick: { damage: 5, reach: 1, push: 1, wait: 30 } }
const world = (rows = ROOM, player: object = PLAYER): World => makeWorld({
  map: makeMap({ rows: rows.map(r => r.replace(/6/g, '.')), heights: rows.map(r => r.replace(/[^6]/g, '0')), unit: 0.1, legend: { '#': { wall: 'brick' }, s: { thing: 'start' } } }),
  guns: { gun: { damage: 10, wait: 12, spread: 0.05 }, bomb: { damage: 30, wait: 30, speed: 0.2, splash: 1.5 } }, items: {}, foes: FOES, player: { ...player, guns: ['gun', 'bomb'] } })
const run = (w: World, s: FpsState, n: number, input: FpsInput = {}) => { const seen: string[] = []; for (let i = 0; i < n; i++) { step(w, s, input); seen.push(...s.events.map(e => e.type)) } return seen }
/** The player at x, y with one foe who is awake. */
const scene = (kind: string, foe: [number, number], at: [number, number] = [1.5, 5.5], w = world()) => { const s = createState(w, 1); Object.assign(s.player, { x: at[0], y: at[1] }); return { w, s, f: addFoe(w, s, kind, ...foe, true) } }
const until = (w: World, s: FpsState, test: () => unknown, most = 1500, input: FpsInput = {}) => { for (let i = 0; i < most; i++) { if (test()) return i; step(w, s, input); s.player.hp = 100 } return -1 }
/** A foe who is down behind the crate it picked. */
const settled = () => { const all = scene('gunman', [15.5, 5.5]); expect(until(all.w, all.s, () => all.f.low === 1 && all.f.mode === 'walk')).toBeGreaterThan(0); return all }

describe('lying down', () => {
  it('is lowest and slowest, and getting up takes a moment', () => {
    const w = world(), s = createState(w, 1), pace = () => { const x = s.player.x; run(w, s, 30, { y: 1 }); const far = s.player.x - x; s.player.x = 1.5; return far }
    const walk = pace(); run(w, s, 1, { crouch: true }); run(w, s, 20); const kneel = pace()
    run(w, s, 1, { prone: true }); run(w, s, 30); const crawl = pace()
    expect([s.player.flat, s.player.low]).toEqual([true, 2]); expect(stature(w, s.player).tall).toBeCloseTo(0.36, 9)
    expect(kneel / walk).toBeCloseTo(0.5, 1); expect(crawl / walk).toBeLessThan(0.25)
    run(w, s, 1, { prone: true }); expect(until(w, s, () => s.player.low === 0)).toBeGreaterThan(30)
    // Kneel goes up to the knees only, and running gets up.
    run(w, s, 1, { prone: true }); run(w, s, 40); run(w, s, 1, { crouch: true }); run(w, s, 60); expect([s.player.flat, s.player.low]).toEqual([false, 1])
    run(w, s, 1, { prone: true }); run(w, s, 40); expect(until(w, s, () => s.player.fast, 200, { y: 1, run: true })).toBeGreaterThan(20)
  })
  it('is no answer to somebody close: no dodge and no kick from the ground', () => {
    const w = world(), s = createState(w, 1); run(w, s, 1, { prone: true }); run(w, s, 40)
    expect(run(w, s, 1, { dodge: true, kick: true })).toEqual([]); expect(s.player.flat).toBe(false)
    const from = s.t; while (!run(w, s, 1, { dodge: true }).includes('dodge')) expect(s.t).toBeLessThan(from + 99)
    expect(s.t - from).toBeGreaterThan(25)
  })
  it('with a length it needs room for the legs, behind or to a side, and only kneels where there is none', () => {
    const w = world(ROOM, { ...PLAYER, prone: { ...PLAYER.prone, long: 1.1 } }), s = createState(w, 1), lie = (x: number, y: number, yaw: number) => { Object.assign(s.player, { x, y, yaw, flat: false, duck: false, low: 0 }); const seen = run(w, s, 1, { prone: true }); return [!!s.player.flat, !!s.player.duck, seen.includes('cramped')] }
    expect(lie(5.5, 2.5, 0)).toEqual([true, true, false]); expect(lieRoom(w, s, 0).turn).toBe(0); expect(lieRoom(w, s, 0).far).toBeCloseTo(2, 5)
    expect(lie(1.3, 5.5, 0)).toEqual([false, true, true]); expect(lie(1.3, 5.5, 1)).toEqual([true, true, false]); expect(Math.abs(lieRoom(w, s, 1).turn)).toBeGreaterThan(0.3)
  })
  it('needs a player who can kneel', () => { expect(() => world(ROOM, { prone: PLAYER.prone })).toThrow(/player prone/) })
  it('shots spread less with every step down', () => {
    const wide = (press: FpsInput[]) => { const w = world(), s = createState(w, 1); for (const p of press) { run(w, s, 1, p); run(w, s, 40) } let most = 0; for (let i = 0; i < 40; i++) { step(w, s, { fire: true }); for (const e of s.events) if (e.type === 'spark') most = Math.max(most, Math.abs(e.y - s.player.y)); s.player.ready = 0 } return most }
    const [stand, kneel, lie] = [wide([]), wide([{ crouch: true }]), wide([{ prone: true }])]; expect(kneel).toBeLessThan(stand * 0.8); expect(lie).toBeLessThan(kneel * 0.6)
  })
  it('far shots that stray go past somebody low, close ones do not, and standing up is always hit', () => {
    const hits = (away: number, press?: FpsInput) => {
      const { w, s } = scene('shaky', [1.5 + away, 9.5], [1.5, 9.5]); if (press) run(w, s, 1, press)
      run(w, s, 40); let shot = 0, hurt = 0
      for (let i = 0; i < 6000; i++) { step(w, s, {}); s.player.hp = 100; for (const e of s.events) { if (e.type === 'attack') shot++; if (e.type === 'hurt') hurt++ } }
      return hurt / shot
    }
    expect(hits(10)).toBeGreaterThan(0.95); expect(hits(10, { prone: true })).toBeLessThan(0.5); expect(hits(2, { prone: true })).toBeGreaterThan(0.95)
  })
})

describe('am I covered?', () => {
  it('says what stands between: nothing, something low, or a wall', () => {
    const { w, s, f } = scene('plain', [11.5, 5.5], [5.3, 5.5]), at = () => coverFrom(w, s, f)
    expect(at()).toBe('open'); run(w, s, 1, { crouch: true }); f.x = 11.5; f.y = 5.5; s.player.low = 1; expect(at()).toBe('low')
    f.x = 5.5; f.y = 1.5; expect(at()).toBe('open')
    expect(coverFrom(w, s, { x: -3, y: 5.5, z: 1 })).toBe('wall')
  })
  it('the worst of all counts, of those who are awake and shoot', () => {
    const { w, s, f } = scene('plain', [11.5, 5.5], [5.3, 5.5]); s.player.duck = true; s.player.low = 1
    expect(coverNow(w, s)).toBe('low'); const o = addFoe(w, s, 'plain', 5.5, 1.5, true); expect(coverNow(w, s)).toBe('open')
    o.mode = 'asleep'; expect(coverNow(w, s)).toBe('low'); f.mode = 'broken'; addFoe(w, s, 'lobber', 5.5, 1.5, true); expect(coverNow(w, s)).toBeNull()
  })
  it('is the line that foes see and shoot by', () => {
    const { w, s, f } = scene('plain', [12.5, 5.5], [5.7, 5.5]); w.foes.plain = { ...FOES.plain, speed: 0 }
    run(w, s, 1, { crouch: true }); run(w, s, 12); const hp = s.player.hp
    run(w, s, 400); expect([f.sees, s.player.hp]).toEqual([false, hp])
    run(w, s, 1, { crouch: true }); run(w, s, 300); expect(s.player.hp).toBeLessThan(hp)
  })
  it('firing over cover shows the head for a moment', () => {
    const { w, s, f } = scene('plain', [12.5, 5.5], [5.7, 5.5]); w.foes.plain = { ...FOES.plain, speed: 0 }
    run(w, s, 1, { crouch: true }); run(w, s, 12); expect(coverFrom(w, s, f)).toBe('low')
    run(w, s, 1, { fire: true }); expect(coverFrom(w, s, f)).toBe('open')
    run(w, s, 41); expect(coverFrom(w, s, f)).toBe('low')
    // Lying down nothing shows, but nothing can be hit from there either.
    run(w, s, 1, { prone: true }); run(w, s, 40); run(w, s, 1, { fire: true }); expect(coverFrom(w, s, f)).toBe('low')
  })
  it('a lobber with `over` throws at somebody who waits behind a crate, and another does not', () => {
    const marks = (kind: string) => { const { w, s } = scene(kind, [12.5, 5.5], [5.7, 5.5]); run(w, s, 1, { crouch: true }); s.foes[0].ready = 40; let n = 0; for (let i = 0; i < 400; i++) { step(w, s, {}); n += s.events.filter(e => e.type === 'attack').length } return n }
    expect(marks('lobber')).toBeGreaterThan(1); expect(marks('level')).toBe(0)
  })
  it('is no lie: whoever goes down while a foe warns is not hit through cover', () => {
    // Seen standing, then down before the shot goes off. It strays up and down, but not over the crate.
    let shots = 0, hurt = 0
    for (let seed = 1; seed <= 30; seed++) {
      const w = world(), s = createState(w, seed); Object.assign(s.player, { x: 5.6, y: 5.5 }); addFoe(w, s, 'shaky', 12.5, 5.5, true)
      until(w, s, () => s.foes[0].mode === 'windup'); step(w, s, { crouch: true }); run(w, s, 20)
      expect(coverFrom(w, s, s.foes[0])).toBe('low')
      for (let i = 0; i < 90; i++) { step(w, s, {}); for (const e of s.events) { shots += +(e.type === 'attack'); hurt += +(e.type === 'hurt') } }
    }
    expect(shots).toBe(30); expect(hurt).toBe(0)
  })
})

describe('foes in cover', () => {
  it('goes behind something low, stays down, and comes up to shoot with the usual warning', () => {
    const { w, s, f } = settled()
    expect(foeInCover(w, s, f)).toBe(true); s.player.x = -2; expect(foeInCover(w, s, f)).toBe(false); s.player.x = 1.5
    expect(coverSpot(w, s, f, eyes(w, s.player), { down: 0.4, up: 0.75, steps: 1 })).not.toBeNull()
    const rounds: number[] = []; let up = 0
    for (let i = 0; i < 1000 && rounds.length < 3; i++) {
      step(w, s, {}); s.player.hp = 100
      if (s.events.some(e => e.type === 'windup')) up = s.t
      if (s.events.some(e => e.type === 'attack')) { expect([f.low, s.t - up]).toEqual([0, 36]); rounds.push(s.t) }
    }
    // A rhythm one can read: down for the rest, up for the warning.
    expect(rounds.length).toBe(3); expect(rounds[2] - rounds[1]).toBeLessThan(130)
  })
  it('cannot be hit in the body while it is down, and can be while it is up', () => {
    const { w, s, f } = settled(), at = () => { s.player.yaw = Math.atan2(f.y - s.player.y, f.x - s.player.x); s.player.pitch = Math.atan2(f.z + 0.4 - 1.4, f.x - s.player.x); s.player.ready = 0; w.guns.gun.spread = 0 }
    at(); const { hp } = f; run(w, s, 1, { fire: true }); expect(f.hp).toBe(hp)
    f.shy = 1e9; f.ready = 0; until(w, s, () => f.low === 0); s.player.pitch = Math.atan2(f.z + 0.9 - 1.4, f.x - s.player.x); s.player.ready = 0; run(w, s, 1, { fire: true }); expect(f.hp).toBe(hp - 10)
  })
  it('leaves when the player comes round the side, a moment later', () => {
    const { w, s, f } = settled(), was = { ...f.spot! }
    Object.assign(s.player, { x: f.x + 0.5, y: f.y > 5 ? 1.5 : 9.5 }); const n = until(w, s, () => f.spot?.x !== was.x || f.spot?.y !== was.y)
    expect(n).toBeGreaterThan(15); expect(n).toBeLessThan(120)
  })
  it('a near miss keeps it down, but not again and again', () => {
    const { w, s, f } = settled(); w.guns.gun.spread = 0
    const press = () => { s.player.yaw = Math.atan2(f.y - s.player.y, f.x - s.player.x); s.player.pitch = Math.atan2(1.1 - 1.4, f.x - s.player.x); s.player.ready = 0; return run(w, s, 1, { fire: true }) }
    f.ready = s.t; until(w, s, () => f.mode === 'windup'); f.low = 1
    expect(press()).toContain('pin'); expect([f.mode, f.ready - s.t > 40]).toEqual(['walk', true])
    expect(press()).not.toContain('pin'); s.t += 200; expect(press()).toContain('pin')
  })
  it('a burst close by drives it out', () => {
    const { w, s, f } = settled(); s.shots.push({ x: f.x + 0.6, y: f.y, z: 0.2, vx: 0, vy: 0, vz: -0.2, by: 'bomb', mine: true, damage: 5, splash: 1.5, life: 9 })
    run(w, s, 2); expect(f.spot).toBeUndefined(); expect(f.hp).toBe(55)
  })
  it('does not stay for ever, does not take the place it left, and two never share one', () => {
    const { w, s, f } = settled(), first = { x: f.spot!.x, y: f.spot!.y }, o = addFoe(w, s, 'gunman', 15.5, 3.5, true), near = (a: { x: number; y: number }, b: { x: number; y: number }) => Math.hypot(a.x - b.x, a.y - b.y) < 1
    expect(until(w, s, () => f.spot && !near(f.spot, first), 1500)).toBeGreaterThan(0)
    for (let i = 0; i < 2000; i++) { step(w, s, {}); s.player.hp = 100; if (f.spot && o.spot) expect(near(f.spot, o.spot)).toBe(false) }
  })
  it('says when something low stops the shot of the player, and only then', () => {
    const { w, s } = scene('plain', [15.5, 5.5], [5.4, 5.5]), p = s.player, pose = (low: number, flat: boolean, yaw = 0, pitch = 0) => { Object.assign(p, { low, duck: low > 0, flat, yaw, pitch }); return shotBlocked(w, s) }
    expect([pose(0, false), pose(1, false), pose(2, true)], 'standing and kneeling fire over the crate').toEqual([false, false, true])
    expect(pose(2, true, Math.PI), 'the other way is free').toBe(false)
    expect(pose(2, true, Math.PI, -0.4), 'the ground is not in the way').toBe(false)
    p.x = 1.4; expect(pose(2, true, Math.PI), 'a wall stops everybody').toBe(false)
  })
  it('one that never does it never does it', () => { const { w, s, f } = scene('plain', [15.5, 5.5]); until(w, s, () => false, 900); expect([f.spot, f.low]).toEqual([undefined, undefined]) })
  it('a save at any moment opens and goes on the same, and a broken one is refused', () => {
    const { w, s } = scene('gunman', [15.5, 5.5]); addFoe(w, s, 'lobber', 16.5, 8.5, true)
    for (let i = 0; i < 900; i++) { step(w, s, { fire: i % 90 < 9, crouch: i % 131 === 0, prone: i % 173 === 0, y: i % 5 ? 0 : 1 }); if (i % 7 === 0) expect(checkState(w, JSON.parse(JSON.stringify(s)))).toEqual(s); s.player.hp = 100 }
    const foe = (bad: Partial<Foe>) => ({ ...s, foes: s.foes.map(f => ({ ...f, ...bad })) })
    for (const bad of [foe({ low: 2 }), foe({ spot: { x: -4, y: 2, until: 3 } }), foe({ spot: null as never }), foe({ wary: NaN }), { ...s, player: { ...s.player, low: 3 } }, { ...s, player: { ...s.player, flat: 1 } }]) expect(() => checkState(w, bad)).toThrow(/Broken save/)
  })
  it('goes round a friend who is down, not through them', () => {
    // The crates stand in a row, two apart. One is taken, and the way to the next one leads past it.
    const { w, s, f } = settled(), late = addFoe(w, s, 'gunman', f.x, f.y + 2, true), y = f.y - 2
    late.spot = { x: f.x, y, until: s.t + 900 }; f.spot!.until = s.t + 900; f.ready = late.ready = s.t + 900
    let near = 9; until(w, s, () => { near = Math.min(near, Math.hypot(late.x - f.x, late.y - f.y)); return late.low === 1 }, 300)
    expect(late.y).toBeCloseTo(y, 0); expect(near).toBeGreaterThan(0.3)
  })
})
