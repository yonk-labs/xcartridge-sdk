import { describe, it, expect } from 'vitest'
import { loadRoom } from '../../tile-room/src/tile-room.js'
import { createState, step, runTape, parseScript, traceHash, makeConfig, INPUT, type PlatformerState } from './platformer.js'

const cfg = makeConfig()
const J = INPUT.J

// A ledge: floor on the left, then a deep pit.
const LEDGE = loadRoom([
  '#.........#',
  '#.........#',
  '#.........#',
  '#.........#',
  '#.........#',
  '#.........#',
  '#P........#',
  '#####......',
  '#####......',
], { requireExit: false })

const run = (world: Parameters<typeof step>[0], s: PlatformerState, input: number, n: number) => { for (let i = 0; i < n; i++) step(world, s, input, cfg) }

function offLedge() {
  const s = createState(LEDGE, cfg)
  run(LEDGE, s, 0, 3) // settle onto floor
  expect(s.body.grounded).toBe(true)
  let guard = 0
  while (s.body.grounded && guard++ < 200) step(LEDGE, s, INPUT.R, cfg)
  expect(s.body.grounded).toBe(false)
  return s // first state where the body is airborne at the START of the next step
}

describe('coyote time', () => {
  const N = cfg.coyoteFrames
  // press jump on the k-th step that begins airborne (k = 1 is the very next step after leaving)
  const jumpOn = (k: number) => {
    const s = offLedge()
    for (let i = 1; i < k; i++) step(LEDGE, s, 0, cfg)
    step(LEDGE, s, J, cfg)
    return s.events.includes('jump')
  }
  it(`jump works ${N} frames after leaving the ledge`, () => {
    expect(jumpOn(1)).toBe(true)
    expect(jumpOn(N)).toBe(true)
  })
  it(`and not ${N + 1} frames after`, () => {
    expect(jumpOn(N + 1)).toBe(false)
  })
  it('coyote is a function of config', () => {
    const c2 = makeConfig({ coyoteFrames: 2 })
    const s = createState(LEDGE, c2)
    run(LEDGE, s, 0, 3)
    while (s.body.grounded) step(LEDGE, s, INPUT.R, c2)
    step(LEDGE, s, 0, c2); step(LEDGE, s, 0, c2)
    step(LEDGE, s, J, c2)
    expect(s.events).not.toContain('jump') // 3rd airborne step > 2
  })
})

describe('jump buffer', () => {
  // Drop from height onto the floor, noting the first step whose START is grounded.
  const FLOOR = loadRoom(['#.......#', '#.......#', '#.......#', '#.......#', '#.......#', '#.......#', '#P......#', '#########'], { requireExit: false })
  const M = cfg.jumpBufferFrames
  const landStep = () => {
    const s = createState(FLOOR, cfg)
    s.body.y = 0 // high in the air
    for (let i = 0; i < 200; i++) { step(FLOOR, s, 0, cfg); if (s.body.grounded) return i }
    throw new Error('never landed')
  }
  const jumpedWithPressAt = (pressStep: number) => {
    const s = createState(FLOOR, cfg)
    s.body.y = 0
    let jumped = false
    for (let i = 0; i < 200 && i < landStep() + 5; i++) {
      step(FLOOR, s, i === pressStep ? J : 0, cfg)
      if (s.events.includes('jump')) jumped = true
    }
    return jumped
  }
  it('a press up to buffer-length frames before landing fires on landing', () => {
    const L = landStep() // grounded at the end of step L; first grounded-start eval is L+1
    expect(jumpedWithPressAt(L + 1 - (M - 1))).toBe(true)
  })
  it('a press one frame earlier is forgotten', () => {
    const L = landStep()
    expect(jumpedWithPressAt(L + 1 - M)).toBe(false)
  })
  it('holding jump through the landing does not re-jump (needs a fresh press)', () => {
    const s = createState(FLOOR, cfg)
    s.body.y = 0
    let jumps = 0
    // held from frame 0: the only edge is frame 0, which is long expired by landing
    for (let i = 0; i < 100; i++) { step(FLOOR, s, J, cfg); if (s.events.includes('jump')) jumps++ }
    expect(jumps).toBe(0)
  })
})

describe('variable jump height', () => {
  const FLOOR = loadRoom(['#.......#', '#.......#', '#.......#', '#.......#', '#.......#', '#.......#', '#.......#', '#.......#', '#.......#', '#P......#', '#########'], { requireExit: false })
  const peak = (holdFrames: number) => {
    const s = createState(FLOOR, cfg)
    run(FLOOR, s, 0, 3)
    const floorY = s.body.y
    let top = floorY
    for (let i = 0; i < 80; i++) { step(FLOOR, s, i < holdFrames ? J : 0, cfg); top = Math.min(top, s.body.y) }
    return floorY - top
  }
  it('a tap is lower than a full hold, and a hold reaches the physical apex', () => {
    const tap = peak(1), full = peak(60)
    expect(tap).toBeGreaterThan(0)
    expect(full).toBeGreaterThan(tap + 5)
    // ballistic apex ~ v^2 / 2g (+ discrete-step slack)
    expect(full).toBeGreaterThan((cfg.jumpVel * cfg.jumpVel) / (2 * cfg.gravity) - 4)
  })
})

describe('one-way platforms and drop-through', () => {
  const W = loadRoom([
    '#.......#',
    '#.......#',
    '#.......#',
    '#.......#',
    '#.......#',
    '#..---..#',
    '#.......#',
    '#.P.....#',
    '#########',
  ], { requireExit: false })
  it('jump up through from below, land on top', () => {
    const s = createState(W, cfg)
    // move under the platform at col 4 (x centre ~ 4*20+10) then jump
    s.body.x = 4 * 20 + 4
    run(W, s, 0, 3)
    expect(s.body.y).toBe(8 * 20 - cfg.bodyH)
    let rose = false
    for (let i = 0; i < 120; i++) { step(W, s, i < 40 ? J : 0, cfg); if (s.body.y < 5 * 20 - cfg.bodyH) rose = true }
    expect(rose).toBe(true)
    expect(s.body.grounded).toBe(true)
    expect(s.body.y).toBe(5 * 20 - cfg.bodyH) // standing ON the one-way
  })
  it('DOWN + jump press drops through to the floor', () => {
    const s = createState(W, cfg)
    s.body.x = 4 * 20 + 4
    s.body.y = 5 * 20 - cfg.bodyH
    run(W, s, 0, 2)
    expect(s.body.grounded).toBe(true)
    step(W, s, INPUT.D | J, cfg)
    expect(s.events).toContain('drop')
    run(W, s, 0, 60)
    expect(s.body.y).toBe(8 * 20 - cfg.bodyH)
  })
  it('walking sideways into a one-way is not blocked', () => {
    const s = createState(W, cfg)
    s.body.x = 1 * 20 + 4
    s.body.y = 5 * 20 + 1 // inside the one-way row band, beside it
    s.body.vy = -0.3
    step(W, s, INPUT.R, cfg)
    expect(s.body.vx).toBeGreaterThan(0)
  })
})

describe('hazards, walls, exit, pickups', () => {
  const W = loadRoom([
    '##########',
    '#........#',
    '#........#',
    '#P.o..^.X#',
    '##########',
  ])
  it('walks into a wall and stops flush', () => {
    const s = createState(W, cfg)
    run(W, s, INPUT.L, 40)
    expect(s.body.x).toBe(20)
    expect(s.body.vx).toBe(0)
  })
  it('collects a pickup, then dies on the hazard', () => {
    const r = runTape(W, parseScript('R60'), cfg)
    expect(r.state.collected).toEqual([0])
    expect(r.state.status).toBe('dead')
    expect(r.state.cause).toBe('hazard')
  })
  it('jumping the spike reaches the exit', () => {
    const r = runTape(W, parseScript('R40 RJ30 R40'), cfg)
    expect(r.state.status).toBe('won')
  })
  it('falling out of the world kills', () => {
    const pit = loadRoom(['#P.#', '#..#', '#..#'], { requireExit: false })
    pit.tileAt = (c, r) => (r === 2 && c === 1 ? 'empty' : r >= 0 && r < 3 && c >= 0 && c < 4 ? (c === 0 || c === 3 ? 'solid' : 'empty') : c < 0 || c > 3 ? 'solid' : 'empty')
    const r = runTape(pit, new Array(200).fill(0), cfg)
    expect(r.state.status).toBe('dead')
    expect(r.state.cause).toBe('fall')
  })
  it('dead state is frozen', () => {
    const s = createState(W, cfg)
    run(W, s, INPUT.R, 60)
    const x = s.body.x
    run(W, s, INPUT.R, 10)
    expect(s.body.x).toBe(x)
  })
})

describe('determinism', () => {
  const W = loadRoom([
    '####################',
    '#..................#',
    '#..................#',
    '#.....---..........#',
    '#..................#',
    '#P...............X.#',
    '####################',
  ])
  const tape = parseScript('R20 RJ10 R10 J5 LJ12 _8 RJ30 R50 L10 RJ20 R60')
  it('same tape => identical trace (byte-for-byte), across clones and repeated runs', () => {
    const a = runTape(W, tape, cfg), b = runTape(W, tape, cfg)
    expect(JSON.stringify(a.trace)).toBe(JSON.stringify(b.trace))
    expect(traceHash(a.trace)).toBe(traceHash(b.trace))
    expect(JSON.stringify(a.state)).toBe(JSON.stringify(b.state))
  })
  it('different tape => different trace', () => {
    expect(traceHash(runTape(W, tape, cfg).trace)).not.toBe(traceHash(runTape(W, parseScript('R5 RJ9 R200'), cfg).trace))
  })
  it('parseScript rejects garbage', () => {
    expect(() => parseScript('Q5')).toThrow()
    expect(parseScript('RJ2 _1')).toEqual([6, 6, 0])
  })
})
