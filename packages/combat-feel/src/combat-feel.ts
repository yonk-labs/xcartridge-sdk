// packages/combat-feel: pure, deterministic, FIXED-STEP (1 tick = 1 frame) hit resolution for
// brawlers and beat-em-ups. No wall clock, no rng, no DOM.
//
// It covers launch, gravity, a juggle limit, float hits, one wall bounce and one hit on a downed
// target (OTG) per combo, one hit per target per swing, a depth band, and invulnerability after
// being hit or while dodging.
// Hitstop and shake are not here: events carry hitstopFrames for your effects layer.

/** Axis-aligned box. x is relative to the owner's x and assumes facing +1
 *  (mirrored when facing is -1); y is height above ground (up positive);
 *  (x, y) is the box's near-bottom corner. */
// Fixed-step hit, juggle and invulnerability rules for brawlers.
export type Box = { x: number; y: number; w: number; h: number }

export type Move = {
  id: string
  startup: number
  active: number
  recovery: number
  /** Frames are 1-based after the first stepFighter: startup frames 1..startup, active frames
   *  startup+1..startup+active. One box per ACTIVE frame; if shorter than `active`, the last box repeats. */
  hitboxes: Box[]
  damage: number
  /** Frames of stun for a grounded, non-launch hit. */
  hitstun: number
  /** Horizontal knockback, px/frame, away from the attacker. */
  knockback: number
  /** Launch speed (px/frame, up). Present => this move launches/juggles. */
  launch?: number
  /** Launched victim may bounce once off a wall. */
  bounce?: boolean
  /** May hit a downed (lying) target — at most once per combo. */
  otg?: boolean
  /** Depth tolerance override (belt-scroller). Defaults to cfg.depthTol. */
  depthTol?: number
  /** 'light' | 'heavy' picks the hitstop tier. Default 'light'. */
  weight?: 'light' | 'heavy'
  /** Move ids this move may cancel into AFTER it has connected. */
  chains?: string[]
}

export type FState = 'idle' | 'hitstun' | 'air' | 'down' | 'getup' | 'dead'

export type Attack = {
  move: Move
  frame: number
  /** ids already struck by THIS swing (one hit per swing per target). */
  hit: string[]
  connected: boolean
}

export type Fighter = {
  id: string
  team: string
  x: number
  /** belt depth (the y of a belt-scroller) */
  y: number
  /** height above ground; > 0 = airborne */
  z: number
  vx: number
  vz: number
  facing: 1 | -1
  /** Hurtbox, same convention as hitboxes. */
  hurtbox: Box
  hp: number
  state: FState
  stateT: number
  /** i-frames remaining; > 0 blocks all hits. */
  invuln: number
  /** i-frames granted to this fighter when it takes a hit (0 = none). */
  hitInvuln: number
  /** juggle hits taken this combo */
  jug: number
  /** hits taken since last returning to idle */
  comboHits: number
  juggleLocked: boolean
  bounceOk: boolean
  bounced: boolean
  otgUsed: boolean
  attack: Attack | null
}

export type CombatConfig = {
  /** px/frame^2 (1500 px/s^2 at 60 Hz = 0.4167) */
  gravity: number
  /** juggle hits allowed before forced knockdown */
  juggleLimit: number
  /** hits (from 1) that still lift the victim */
  floatHits: number
  /** minimum up-speed on a float hit (e.g. 260 px/s) */
  floatVz: number
  /** max up-speed once capped (e.g. -200 px/s) */
  dropVz: number
  /** wall bounce: min |vx| to bounce, rebound factor, rebound up-speed */
  bounceMinVx: number
  bounceFactor: number
  bounceVz: number
  /** per-frame horizontal damping while airborne */
  airDrag: number
  /** default depth band */
  depthTol: number
  /** hits in one stun-chain before a forced knockdown (grounded anti-infinite) */
  comboCap: number
  /** hitstun lost per previous hit in the chain (stun decay) */
  stunDecay: number
  /** up-speed of a forced (non-launch) knockdown */
  knockdownVz: number
  downFrames: number
  getupFrames: number
  /** i-frames granted on getup */
  getupInvuln: number
  /** hitstop frames per tier */
  hitstop: { hit: number; heavy: number; ko: number }
  left: number
  right: number
}

export const DEFAULT_COMBAT_CONFIG: CombatConfig = {
  gravity: 1500 / 3600,
  juggleLimit: 6,
  floatHits: 3,
  floatVz: 260 / 60,
  dropVz: -200 / 60,
  bounceMinVx: 150 / 60,
  bounceFactor: 0.6,
  bounceVz: 180 / 60,
  airDrag: 0.985,
  depthTol: 54,
  comboCap: 10,
  stunDecay: 1,
  knockdownVz: 3,
  downFrames: 40,
  getupFrames: 20,
  getupInvuln: 30,
  hitstop: { hit: 4, heavy: 8, ko: 22 },
  left: 0,
  right: 1000,
}

export type HitEvent = {
  attacker: string
  defender: string
  move: string
  damage: number
  /** what happened to the defender */
  result: 'hitstun' | 'launch' | 'juggle' | 'knockdown' | 'otg' | 'ko'
  /** frames to feed your hitstop effect (frames * 1000/60 ms) */
  hitstopFrames: number
  /** juggle hit number (1-based) when the defender was airborne, else 0 */
  jug: number
}

export type WallBounceEvent = { kind: 'wall-bounce'; id: string }

export const createFighter = (p: Partial<Fighter> & { id: string; team: string }): Fighter => ({
  x: 0, y: 0, z: 0, vx: 0, vz: 0, facing: 1,
  hurtbox: { x: -12, y: 0, w: 24, h: 60 },
  hp: 100, state: 'idle', stateT: 0, invuln: 0, hitInvuln: 0,
  jug: 0, comboHits: 0, juggleLocked: false, bounceOk: false, bounced: false,
  otgUsed: false, attack: null,
  ...p,
})

/** World-space rectangle of a box for a fighter. */
const worldBox = (f: Fighter, b: Box): { x0: number; x1: number; y0: number; y1: number } => {
  const x0 = f.facing === 1 ? f.x + b.x : f.x - b.x - b.w
  return { x0, x1: x0 + b.w, y0: f.z + b.y, y1: f.z + b.y + b.h }
}

const overlap = (a: ReturnType<typeof worldBox>, b: ReturnType<typeof worldBox>): boolean =>
  a.x0 < b.x1 && b.x0 < a.x1 && a.y0 < b.y1 && b.y0 < a.y1

export const isActive = (a: Attack): boolean =>
  a.frame > a.move.startup && a.frame <= a.move.startup + a.move.active

export const attackBox = (a: Attack): Box | null => {
  if (!isActive(a)) return null
  const i = a.frame - a.move.startup - 1
  return a.move.hitboxes[Math.min(i, a.move.hitboxes.length - 1)] ?? null
}

const canAct = (f: Fighter): boolean => f.state === 'idle'

/** Begin a swing. Returns false if the fighter can't act or is mid-attack. */
export const startAttack = (f: Fighter, move: Move): boolean => {
  if (!canAct(f) || f.attack) return false
  f.attack = { move, frame: 0, hit: [], connected: false }
  return true
}

/** Attacker-side chain cancel: only AFTER the swing connected, only into an
 *  id listed in the current move's `chains`, only from active/recovery. */
export const tryChain = (f: Fighter, next: Move): boolean => {
  const a = f.attack
  if (!a || !a.connected || !a.move.chains?.includes(next.id)) return false
  if (!isActive(a) && a.frame <= a.move.startup) return false
  f.attack = { move: next, frame: 0, hit: [], connected: false }
  return true
}

const landOrDown = (f: Fighter, cfg: CombatConfig): void => {
  f.z = 0
  f.vz = 0
  f.vx *= 0.3
  f.bounceOk = false
  f.state = f.hp <= 0 ? 'dead' : 'down'
  f.stateT = 0
  f.attack = null
}

const knockdown = (f: Fighter, cfg: CombatConfig): void => {
  f.state = 'air'
  f.stateT = 0
  f.z = Math.max(f.z, 0.01)
  f.vz = Math.max(f.vz, cfg.knockdownVz)
  f.juggleLocked = true // a forced knockdown is never re-launchable
  f.attack = null
}

/**
 * Resolve one frame of hits. Mutates defenders; returns events in
 * deterministic (attacker order, defender order) sequence. Call once per
 * frame AFTER advancing attacks (stepFighter) and BEFORE the next step.
 */
export const resolveHits = (
  attackers: Fighter[],
  defenders: Fighter[],
  cfg: CombatConfig = DEFAULT_COMBAT_CONFIG,
): HitEvent[] => {
  const events: HitEvent[] = []
  for (const atk of attackers) {
    const a = atk.attack
    if (!a) continue
    const box = attackBox(a)
    if (!box) continue
    const wb = worldBox(atk, box)
    const tol = a.move.depthTol ?? cfg.depthTol
    for (const def of defenders) {
      if (def.id === atk.id || def.team === atk.team) continue
      if (def.state === 'dead' || def.invuln > 0) continue
      if (a.hit.includes(def.id)) continue // one hit per swing per target
      if (Math.abs(atk.y - def.y) > tol) continue // belt depth band
      const lying = def.state === 'down'
      if (lying && (!a.move.otg || def.otgUsed)) continue
      if (def.state === 'getup') continue
      if (!overlap(wb, worldBox(def, def.hurtbox))) continue
      a.hit.push(def.id)
      a.connected = true
      events.push(applyHit(atk, def, a.move, cfg))
    }
  }
  return events
}

const applyHit = (atk: Fighter, def: Fighter, mv: Move, cfg: CombatConfig): HitEvent => {
  def.hp -= mv.damage
  def.comboHits++
  def.invuln = Math.max(def.invuln, def.hitInvuln)
  def.attack = null // being hit interrupts the victim's swing
  const dir = atk.facing
  let result: HitEvent['result'] = 'hitstun'
  let jug = 0
  if (def.state === 'down') {
    def.otgUsed = true // one OTG per combo
    result = 'otg'
  } else if (def.state === 'air' || def.z > 0) {
    jug = Math.min(cfg.juggleLimit, def.jug + 1)
    def.jug = jug
    def.vx = dir * mv.knockback
    if (jug >= cfg.juggleLimit) {
      def.vz = Math.min(def.vz, cfg.dropVz) // cap: drop now
      def.juggleLocked = true
    } else if (!def.juggleLocked && jug <= cfg.floatHits) {
      def.vz = Math.max(def.vz, cfg.floatVz, mv.launch ?? 0)
    }
    if (mv.bounce && !def.bounced) def.bounceOk = true
    result = 'juggle'
  } else {
    def.vx = dir * mv.knockback
    if (mv.launch !== undefined) {
      def.state = 'air'
      def.stateT = 0
      def.z = Math.max(def.z, 1)
      def.vz = mv.launch
      def.jug = 0
      def.bounced = false
      def.juggleLocked = false
      def.bounceOk = !!mv.bounce
      result = 'launch'
    } else if (def.comboHits >= cfg.comboCap) {
      knockdown(def, cfg)
      result = 'knockdown'
    } else {
      def.state = 'hitstun'
      def.stateT = Math.max(1, mv.hitstun - cfg.stunDecay * (def.comboHits - 1))
    }
  }
  if (def.hp <= 0 && result !== 'launch' && result !== 'juggle') {
    // a lethal grounded hit becomes a launched KO so the body lands & stays dead
    knockdown(def, cfg)
  }
  const ko = def.hp <= 0
  if (ko) result = 'ko'
  const hitstopFrames = ko ? cfg.hitstop.ko : mv.weight === 'heavy' ? cfg.hitstop.heavy : cfg.hitstop.hit
  return { attacker: atk.id, defender: def.id, move: mv.id, damage: mv.damage, result, hitstopFrames, jug }
}

/**
 * Advance one fighter by one frame: attack timeline, i-frames, hitstun, airborne physics (gravity,
 * drag, single wall bounce), down and getup. Returns wall-bounce events so you can add shake or
 * hitstop (3 to 4 frames works well).
 */
export const stepFighter = (f: Fighter, cfg: CombatConfig = DEFAULT_COMBAT_CONFIG): WallBounceEvent[] => {
  const out: WallBounceEvent[] = []
  if (f.invuln > 0) f.invuln--
  if (f.state !== 'hitstun') f.stateT++ // in hitstun stateT is the REMAINING stun
  if (f.attack) {
    f.attack.frame++
    const m = f.attack.move
    if (f.attack.frame > m.startup + m.active + m.recovery) f.attack = null
  }
  switch (f.state) {
    case 'hitstun':
      f.x += f.vx
      f.vx *= 0.8
      if (--f.stateT <= 0) toIdle(f)
      break
    case 'air': {
      f.vz -= cfg.gravity
      f.z += f.vz
      f.x += f.vx
      f.vx *= cfg.airDrag
      if ((f.x <= cfg.left || f.x >= cfg.right) && Math.abs(f.vx) > cfg.bounceMinVx) {
        if (f.bounceOk && !f.bounced) {
          f.bounced = true
          f.vx = -f.vx * cfg.bounceFactor
          f.vz = Math.max(f.vz, cfg.bounceVz)
          out.push({ kind: 'wall-bounce', id: f.id })
        } else f.vx = 0
      }
      f.x = Math.max(cfg.left, Math.min(cfg.right, f.x))
      if (f.z <= 0) landOrDown(f, cfg)
      break
    }
    case 'down':
      if (f.stateT >= cfg.downFrames) {
        f.state = 'getup'
        f.stateT = 0
        f.invuln = Math.max(f.invuln, cfg.getupInvuln)
      }
      break
    case 'getup':
      if (f.stateT >= cfg.getupFrames) {
        toIdle(f)
        f.jug = 0
        f.otgUsed = false
        f.juggleLocked = false
        f.bounced = false
      }
      break
    default:
  }
  return out
}

const toIdle = (f: Fighter): void => {
  f.state = 'idle'
  f.stateT = 0
  f.comboHits = 0
}
