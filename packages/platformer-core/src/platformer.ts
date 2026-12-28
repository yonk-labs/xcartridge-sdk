// Fixed-step kinematic platformer controller. One call to `step` = one 1/60 s frame.
//
// Deterministic by construction: only + - * / comparisons and Math.floor/min/max, no rng, no clock.
// The same world, input tape and config produce the same trace on any machine, so recorded runs can
// replay as ghosts.
//
// Units are logic pixels, y grows downward. Tiles are `cfg.tileSize` square. Speeds above
// tileSize per frame are unsupported (the collision sweep is per-tile, not swept).
//
// Feel rules:
//   coyote time       jump still allowed `coyoteFrames` frames after leaving ground
//   jump buffer       a press is remembered `jumpBufferFrames` frames and fires on landing
//   variable height   releasing jump while still rising clamps vy to `jumpCut`
//   one-way           lands from above only (previous bottom must be at/above the tile top)
//   drop-through      DOWN + jump press while standing on a one-way falls through it

export type TileKind = 'empty' | 'solid' | 'oneway' | 'hazard'

/** What the controller needs from a level. The Room type in packages/tile-room satisfies it. */
export type PlatformerWorld = {
  width: number
  height: number
  tileAt(col: number, row: number): TileKind
  spawn: { col: number; row: number }
  exit?: { col: number; row: number }
  pickups?: { col: number; row: number }[]
}

export type PlatformerConfig = {
  tileSize: number
  bodyW: number
  bodyH: number
  runSpeed: number
  groundAccel: number
  airAccel: number
  gravity: number
  maxFall: number
  /** Initial jump velocity (negative = up). */
  jumpVel: number
  /** vy is clamped to this when jump is released while rising (negative). */
  jumpCut: number
  coyoteFrames: number
  jumpBufferFrames: number
  /** Frames one-way tiles are ignored after a drop-through. */
  dropFrames: number
  /** Pixels below the bottom row at which the body counts as fallen out of the world. */
  fallMargin: number
  /** Hazard overlap is shrunk by this many px on each side (0 = any overlap kills). */
  hazardInset: number
}

// Tuned defaults for 60 Hz, 20px tiles and a 12x18 body.
export const DEFAULT_CONFIG: PlatformerConfig = {
  tileSize: 20, bodyW: 12, bodyH: 18,
  runSpeed: 2, groundAccel: 0.5, airAccel: 0.35,
  gravity: 0.32, maxFall: 7, jumpVel: -6.4, jumpCut: -2.5,
  coyoteFrames: 6, jumpBufferFrames: 6, dropFrames: 8,
  fallMargin: 40, hazardInset: 0,
}

/** Returns the default platformer settings with your overrides applied. */
export const makeConfig = (over: Partial<PlatformerConfig> = {}): PlatformerConfig => ({ ...DEFAULT_CONFIG, ...over })

/** Input bitmask, one int per frame. */
export const INPUT = { L: 1, R: 2, J: 4, D: 8 } as const

export type StepEvent = 'jump' | 'land' | 'drop' | 'pickup' | 'die' | 'win'
export type Status = 'alive' | 'dead' | 'won'

export type Body = {
  x: number; y: number; vx: number; vy: number
  grounded: boolean
  /** Remaining coyote credit; refilled while grounded. */
  coyote: number
  /** Remaining buffered-press credit. */
  jumpBuf: number
  jumping: boolean
  /** Jump bit of the previous frame's input (edge detection). */
  prevJump: boolean
  dropT: number
  face: 1 | -1
}

/** Plain JSON-able data: serialise, hash, or cloneState it freely. */
export type PlatformerState = {
  body: Body
  t: number
  status: Status
  cause?: 'hazard' | 'fall'
  /** Indices into world.pickups already collected. */
  collected: number[]
  /** Events from the most recent step only. */
  events: StepEvent[]
}

const EPS = 0.001
const sign = (v: number) => (v > 0 ? 1 : v < 0 ? -1 : 0)
const toward = (v: number, tgt: number, a: number) => (v < tgt ? Math.min(v + a, tgt) : Math.max(v - a, tgt))

/** Body standing on the floor of the spawn cell, centred horizontally. */
export function createState(world: PlatformerWorld, cfg: PlatformerConfig = DEFAULT_CONFIG): PlatformerState {
  const T = cfg.tileSize
  return {
    body: {
      x: world.spawn.col * T + (T - cfg.bodyW) / 2, y: (world.spawn.row + 1) * T - cfg.bodyH,
      vx: 0, vy: 0, grounded: false, coyote: 0, jumpBuf: 0, jumping: false, prevJump: false, dropT: 0, face: 1,
    },
    t: 0, status: 'alive', collected: [], events: [],
  }
}

/** Returns a copy of the platformer state that can be advanced without changing the original. */
export const cloneState = (s: PlatformerState): PlatformerState => ({
  ...s, body: { ...s.body }, collected: [...s.collected], events: [...s.events],
})

const blocksSide = (world: PlatformerWorld, c: number, r: number) => world.tileAt(c, r) === 'solid'

function moveX(world: PlatformerWorld, b: Body, cfg: PlatformerConfig) {
  const T = cfg.tileSize
  if (!b.vx) return
  const r0 = Math.floor(b.y / T)
  const r1 = Math.floor((b.y + cfg.bodyH - EPS) / T)
  if (b.vx > 0) {
    const c0 = Math.floor((b.x + cfg.bodyW - EPS) / T)
    b.x += b.vx
    const c1 = Math.floor((b.x + cfg.bodyW - EPS) / T)
    for (let c = c0 + 1; c <= c1; c++)
      for (let r = r0; r <= r1; r++) if (blocksSide(world, c, r)) { b.x = c * T - cfg.bodyW; b.vx = 0; return }
  } else {
    const c0 = Math.floor(b.x / T)
    b.x += b.vx
    const c1 = Math.floor(b.x / T)
    for (let c = c0 - 1; c >= c1; c--)
      for (let r = r0; r <= r1; r++) if (blocksSide(world, c, r)) { b.x = (c + 1) * T; b.vx = 0; return }
  }
}

function moveY(world: PlatformerWorld, b: Body, cfg: PlatformerConfig, ev: StepEvent[]) {
  const T = cfg.tileSize
  const prevBottom = b.y + cfg.bodyH
  const top = b.y
  const wasGrounded = b.grounded
  b.y += b.vy
  b.grounded = false
  const c0 = Math.floor(b.x / T)
  const c1 = Math.floor((b.x + cfg.bodyW - EPS) / T)
  if (b.vy > 0) {
    const r0 = Math.floor((prevBottom - EPS) / T)
    const r1 = Math.floor((b.y + cfg.bodyH - EPS) / T)
    for (let r = r0 + 1; r <= r1; r++)
      for (let c = c0; c <= c1; c++) {
        const k = world.tileAt(c, r)
        const lands = k === 'solid' || (k === 'oneway' && b.dropT === 0 && prevBottom <= r * T + EPS)
        if (lands) {
          const fall = b.vy
          b.y = r * T - cfg.bodyH
          b.vy = 0
          b.grounded = true
          b.jumping = false
          if (!wasGrounded && fall > 2.5) ev.push('land')
          return
        }
      }
  } else if (b.vy < 0) {
    const r0 = Math.floor(top / T)
    const r1 = Math.floor(b.y / T)
    for (let r = r0 - 1; r >= r1; r--)
      for (let c = c0; c <= c1; c++)
        if (world.tileAt(c, r) === 'solid') { b.y = (r + 1) * T; b.vy = 0; b.jumping = false; return }
  }
}

/** Is the body standing with ONLY one-way tiles under its feet (so DOWN+jump may drop through)? */
function onOneWayOnly(world: PlatformerWorld, b: Body, cfg: PlatformerConfig): boolean {
  const T = cfg.tileSize
  const r = Math.floor((b.y + cfg.bodyH + EPS) / T)
  let one = false
  for (let c = Math.floor(b.x / T); c <= Math.floor((b.x + cfg.bodyW - EPS) / T); c++) {
    const k = world.tileAt(c, r)
    if (k === 'solid') return false
    if (k === 'oneway') one = true
  }
  return one
}

const overlapsCell = (b: Body, cfg: PlatformerConfig, col: number, row: number, inset = 0) => {
  const T = cfg.tileSize
  return b.x < (col + 1) * T - inset && b.x + cfg.bodyW > col * T + inset && b.y < (row + 1) * T - inset && b.y + cfg.bodyH > row * T + inset
}

/** Advance one frame. Mutates `s` in place (use cloneState to branch). No-op once dead or won. */
export function step(world: PlatformerWorld, s: PlatformerState, input: number, cfg: PlatformerConfig = DEFAULT_CONFIG): PlatformerState {
  s.events.length = 0
  if (s.status !== 'alive') return s
  const b = s.body
  const ev = s.events
  const jumpHeld = (input & INPUT.J) !== 0
  const pressed = jumpHeld && !b.prevJump
  const down = (input & INPUT.D) !== 0
  const want = ((input & INPUT.R) !== 0 ? 1 : 0) - ((input & INPUT.L) !== 0 ? 1 : 0)
  if (want) b.face = want > 0 ? 1 : -1
  b.vx = toward(b.vx, want * cfg.runSpeed, b.grounded ? cfg.groundAccel : cfg.airAccel)

  if (b.dropT > 0) b.dropT--
  if (pressed) b.jumpBuf = cfg.jumpBufferFrames
  else if (b.jumpBuf > 0) b.jumpBuf--
  if (b.grounded) b.coyote = cfg.coyoteFrames

  if (pressed && down && b.grounded && onOneWayOnly(world, b, cfg)) {
    b.dropT = cfg.dropFrames; b.jumpBuf = 0; b.grounded = false; b.coyote = 0
    ev.push('drop')
  } else if (b.jumpBuf > 0 && b.coyote > 0) {
    b.vy = cfg.jumpVel; b.jumpBuf = 0; b.coyote = 0; b.grounded = false; b.jumping = true
    ev.push('jump')
  } else if (!b.grounded && b.coyote > 0) b.coyote--
  if (!jumpHeld && b.jumping && b.vy < cfg.jumpCut) b.vy = cfg.jumpCut
  b.prevJump = jumpHeld
  b.vy = Math.min(b.vy + cfg.gravity, cfg.maxFall)
  if (b.vy >= 0) b.jumping = false

  moveX(world, b, cfg)
  moveY(world, b, cfg, ev)

  const T = cfg.tileSize
  const die = (cause: 'hazard' | 'fall') => { s.status = 'dead'; s.cause = cause; ev.push('die') }
  const r0 = Math.floor(b.y / T), r1 = Math.floor((b.y + cfg.bodyH - EPS) / T)
  const c0 = Math.floor(b.x / T), c1 = Math.floor((b.x + cfg.bodyW - EPS) / T)
  for (let r = r0; r <= r1 && s.status === 'alive'; r++)
    for (let c = c0; c <= c1; c++)
      if (world.tileAt(c, r) === 'hazard' && overlapsCell(b, cfg, c, r, cfg.hazardInset)) { die('hazard'); break }
  if (s.status === 'alive' && b.y > world.height * T + cfg.fallMargin) die('fall')
  if (s.status === 'alive') {
    (world.pickups ?? []).forEach((p, i) => {
      if (!s.collected.includes(i) && overlapsCell(b, cfg, p.col, p.row)) { s.collected.push(i); ev.push('pickup') }
    })
    if (world.exit && overlapsCell(b, cfg, world.exit.col, world.exit.row)) { s.status = 'won'; ev.push('win') }
  }
  s.t++
  return s
}

/** Run a whole tape (one input int per frame). Returns the final state and the per-frame trace of [x, y]. */
export function runTape(world: PlatformerWorld, tape: readonly number[], cfg: PlatformerConfig = DEFAULT_CONFIG) {
  const s = createState(world, cfg)
  const trace: [number, number][] = []
  for (const inp of tape) {
    step(world, s, inp, cfg)
    trace.push([s.body.x, s.body.y])
    if (s.status !== 'alive') break
  }
  return { state: s, trace }
}

/** "R60 RJ8 _20 D30": keys (L R J D, _ = nothing) + frame count, expanded to per-frame input ints. */
export function parseScript(str: string): number[] {
  const out: number[] = []
  for (const tok of str.trim().split(/\s+/)) {
    if (!tok) continue
    const m = /^([LRJD_]+)(\d+)$/.exec(tok)
    if (!m) throw new Error(`bad script token ${tok}`)
    let bits = 0
    for (const ch of m[1]) bits |= ch === '_' ? 0 : INPUT[ch as 'L' | 'R' | 'J' | 'D']
    for (let i = 0; i < Number(m[2]); i++) out.push(bits)
  }
  return out
}

/** FNV-1a over a trace's raw float bits (as text) — a cheap byte-identity check for replay tests. */
export function traceHash(trace: readonly [number, number][]): string {
  let h = 0x811c9dc5
  for (const [x, y] of trace)
    for (const ch of `${x},${y};`) { h ^= ch.charCodeAt(0); h = Math.imul(h, 0x01000193) >>> 0 }
  return h.toString(16)
}
