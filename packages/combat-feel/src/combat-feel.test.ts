// Game feel written as invariants: juggle cap, float hits, one wall bounce, one OTG, one hit per
// swing, depth band, invulnerability after a hit, and hitstop tiers.
import { describe, it, expect } from 'vitest'
import {
  DEFAULT_COMBAT_CONFIG as CFG,
  createFighter,
  startAttack,
  tryChain,
  resolveHits,
  stepFighter,
  type Fighter,
  type Move,
  type HitEvent,
} from './combat-feel.js'

const jab: Move = {
  id: 'jab', startup: 2, active: 3, recovery: 4,
  hitboxes: [{ x: 10, y: 10, w: 40, h: 20 }],
  damage: 5, hitstun: 12, knockback: 1.5, chains: ['cross'],
}
const cross: Move = { ...jab, id: 'cross', damage: 8, chains: [] }
const launcher: Move = { ...jab, id: 'launcher', damage: 10, launch: 6, bounce: true, weight: 'heavy' }
const OTG: Move = { ...jab, id: 'stomp', otg: true }

const pair = (dx = 30, dy = 0) => {
  const a = createFighter({ id: 'p1', team: 'hero', x: 100, y: 50 })
  const d = createFighter({ id: 'e1', team: 'foe', x: 100 + dx, y: 50 + dy, hp: 10000 })
  return { a, d }
}
const frame = (a: Fighter, d: Fighter): HitEvent[] => {
  stepFighter(a); stepFighter(d)
  return resolveHits([a], [d])
}
const swingUntilHit = (a: Fighter, d: Fighter, mv: Move): HitEvent[] => {
  startAttack(a, mv)
  for (let i = 0; i < 20; i++) {
    const ev = frame(a, d)
    if (ev.length) return ev
  }
  return []
}

describe('hitbox/hurtbox', () => {
  it('hits only during the active window', () => {
    const { a, d } = pair()
    startAttack(a, jab)
    const hitFrames: number[] = []
    for (let f = 1; f <= 12; f++) if (frame(a, d).length) hitFrames.push(f)
    expect(hitFrames).toEqual([jab.startup + 1])
  })
  it('facing -1 mirrors the hitbox', () => {
    const a = createFighter({ id: 'p1', team: 'hero', x: 100, y: 0, facing: -1 })
    const d = createFighter({ id: 'e1', team: 'foe', x: 70, y: 0 })
    expect(swingUntilHit(a, d, jab)).toHaveLength(1)
    const behind = createFighter({ id: 'e2', team: 'foe', x: 130, y: 0 })
    const a2 = createFighter({ id: 'p2', team: 'hero', x: 100, y: 0, facing: -1 })
    expect(swingUntilHit(a2, behind, jab)).toHaveLength(0)
  })
  it('out of reach misses', () => {
    const { a, d } = pair(200)
    expect(swingUntilHit(a, d, jab)).toHaveLength(0)
  })
  it('no friendly fire', () => {
    const a = createFighter({ id: 'p1', team: 'hero', x: 100, y: 0 })
    const ally = createFighter({ id: 'p2', team: 'hero', x: 130, y: 0 })
    expect(swingUntilHit(a, ally, jab)).toHaveLength(0)
  })
})

describe('one hit per swing per target', () => {
  it('a 3-frame active window overlapping the whole time lands exactly once', () => {
    const { a, d } = pair()
    d.hitInvuln = 0
    startAttack(a, jab)
    let n = 0
    for (let f = 0; f < 15; f++) n += frame(a, d).length
    expect(n).toBe(1)
  })
  it('a new swing may hit the same target again', () => {
    const { a, d } = pair()
    let n = 0
    startAttack(a, jab)
    for (let f = 0; f < 12; f++) n += frame(a, d).length
    startAttack(a, jab)
    for (let f = 0; f < 12; f++) n += frame(a, d).length
    expect(n).toBe(2)
  })
})

describe('belt-scroller depth band', () => {
  it('hits within tolerance, misses beyond (default 54)', () => {
    const near = pair(30, CFG.depthTol)
    expect(swingUntilHit(near.a, near.d, jab)).toHaveLength(1)
    const far = pair(30, CFG.depthTol + 1)
    expect(swingUntilHit(far.a, far.d, jab)).toHaveLength(0)
  })
  it('per-move depthTol overrides', () => {
    const { a, d } = pair(30, 20)
    expect(swingUntilHit(a, d, { ...jab, depthTol: 10 })).toHaveLength(0)
  })
})

describe('invulnerability frames', () => {
  it('i-frames block hits; hitInvuln protects after being hit', () => {
    const { a, d } = pair()
    d.invuln = 100
    expect(swingUntilHit(a, d, jab)).toHaveLength(0)
    const p = pair()
    p.d.hitInvuln = 30
    expect(swingUntilHit(p.a, p.d, jab)).toHaveLength(1)
    // new swing inside the i-frame window whiffs
    let n = 0
    startAttack(p.a, jab)
    for (let f = 0; f < 10; f++) n += frame(p.a, p.d).length
    expect(n).toBe(0)
  })
  it('getup grants i-frames and a downed fighter cannot be hit without otg', () => {
    const { a, d } = pair()
    d.state = 'down'; d.stateT = 0
    expect(swingUntilHit(a, d, jab)).toHaveLength(0)
    const g = createFighter({ id: 'g', team: 'foe', state: 'down' })
    for (let i = 0; i < CFG.downFrames; i++) stepFighter(g)
    expect(g.state).toBe('getup')
    expect(g.invuln).toBeGreaterThan(0)
    const b = pair()
    b.d.state = 'getup'
    expect(swingUntilHit(b.a, b.d, jab)).toHaveLength(0)
  })
})

describe('juggle', () => {
  it('launch lifts with gravity, lands, goes down, then getup resets caps', () => {
    const { a, d } = pair()
    const [ev] = swingUntilHit(a, d, launcher)
    expect(ev.result).toBe('launch')
    expect(ev.hitstopFrames).toBe(CFG.hitstop.heavy)
    expect(d.state).toBe('air')
    let peak = 0
    for (let i = 0; i < 200 && d.state === 'air'; i++) { stepFighter(d); peak = Math.max(peak, d.z) }
    expect(peak).toBeGreaterThan(10)
    expect(d.state).toBe('down')
    expect(d.z).toBe(0)
    d.jug = 4; d.otgUsed = true
    for (let i = 0; i < CFG.downFrames + CFG.getupFrames; i++) stepFighter(d)
    expect(d.state).toBe('idle')
    expect(d.jug).toBe(0)
    expect(d.otgUsed).toBe(false)
  })
  it('first floatHits juggle hits push upward; hit at the cap forces a drop', () => {
    const { a, d } = pair()
    swingUntilHit(a, d, launcher)
    for (let i = 0; i < 4; i++) stepFighter(d)
    for (let k = 1; k <= CFG.juggleLimit; k++) {
      d.vz = 0.5 // pretend we're near the apex each time
      d.z = Math.max(d.z, 20)
      a.attack = null; d.invuln = 0
      startAttack(a, jab)
      let ev: HitEvent[] = []
      for (let i = 0; i < 6 && !ev.length; i++) { a.x = d.x - 30; ev = resolveHits([a], [d]); if (!ev.length) stepFighter(a) }
      expect(ev[0].jug).toBe(k)
      if (k <= CFG.floatHits) expect(d.vz).toBeGreaterThanOrEqual(CFG.floatVz)
      if (k === CFG.juggleLimit) { expect(d.vz).toBeLessThanOrEqual(CFG.dropVz); expect(d.juggleLocked).toBe(true) }
    }
  })
  it('wall bounce happens at most once', () => {
    const d = createFighter({ id: 'e', team: 'foe', x: 5, z: 5, vz: 8, vx: -6, state: 'air', bounceOk: true })
    const events: number[] = []
    for (let i = 0; i < 300; i++) {
      if (d.state !== 'air') break
      const e = stepFighter(d, { ...CFG, left: 0, right: 1000 })
      events.push(e.length)
      if (d.bounced && d.vx < 0) d.vx = -6 // fling it into the wall again after the first bounce
    }
    expect(events.reduce((s, n) => s + n, 0)).toBe(1)
  })
  it('without bounceOk a wall just stops the slide', () => {
    const d = createFighter({ id: 'e', team: 'foe', x: 5, z: 5, vz: 8, vx: -6, state: 'air', bounceOk: false })
    let b = 0
    for (let i = 0; i < 100 && d.state === 'air'; i++) b += stepFighter(d).length
    expect(b).toBe(0)
    expect(d.x).toBe(0)
  })
  it('OTG hits a downed target once per combo', () => {
    const { a, d } = pair()
    d.state = 'down'
    expect(swingUntilHit(a, d, OTG)).toHaveLength(1)
    expect(d.state).toBe('down')
    expect(swingUntilHit(a, d, OTG)).toHaveLength(0)
  })
})

describe('anti-infinite guarantees (property tests)', () => {
  // tiny deterministic LCG; test-local, not part of the package
  const lcg = (seed: number) => () => ((seed = (seed * 1664525 + 1013904223) >>> 0) / 4294967296)
  const arsenal: Move[] = [
    jab, cross, launcher,
    { ...jab, id: 'rising', launch: 9, active: 2 },
    { ...jab, id: 'slam', launch: 3, knockback: 6, bounce: true },
    { ...jab, id: 'multi', active: 8, damage: 1, hitboxes: [{ x: 0, y: 0, w: 80, h: 90 }] },
    { ...jab, id: 'noactive-gap', startup: 0, recovery: 0 },
  ]

  it('INFINITE COMBO IMPOSSIBLE: any attack sequence on a juggled enemy ends in knockdown within the cap', () => {
    for (let seed = 1; seed <= 200; seed++) {
      const rnd = lcg(seed)
      const a = createFighter({ id: 'p', team: 'h', x: 100, y: 0 })
      const d = createFighter({ id: 'e', team: 'f', x: 130, y: 0, hp: 1e9 })
      swingUntilHit(a, d, launcher) // juggled
      expect(d.state).toBe('air')
      let airHits = 0
      let frames = 0
      while (d.state === 'air' && frames < 2000) {
        frames++
        // attacker input: random move choice, random re-position, every frame
        if (!a.attack || rnd() < 0.3) { a.attack = null; startAttack(a, arsenal[Math.floor(rnd() * arsenal.length)]) }
        a.x = d.x - 30 + Math.floor(rnd() * 20) - 10
        a.y = d.y
        a.facing = 1
        d.invuln = 0
        stepFighter(a); stepFighter(d)
        for (const ev of resolveHits([a], [d])) {
          if (ev.jug > 0) airHits++
          expect(ev.jug).toBeLessThanOrEqual(CFG.juggleLimit)
        }
        expect(d.jug).toBeLessThanOrEqual(CFG.juggleLimit)
      }
      expect(d.state).toBe('down') // ended in knockdown, not 2000 frames of air
      expect(frames).toBeLessThan(600)
      expect(airHits).toBeLessThanOrEqual(CFG.juggleLimit * 8) // multi-hit swings are per-swing, so bounded by swings in the air
    }
  })

  it('once locked, vertical speed never increases again', () => {
    for (let seed = 1; seed <= 100; seed++) {
      const rnd = lcg(seed * 7)
      const a = createFighter({ id: 'p', team: 'h', x: 100, y: 0 })
      const d = createFighter({ id: 'e', team: 'f', x: 130, y: 0, hp: 1e9 })
      swingUntilHit(a, d, launcher)
      let prevVz: number | null = null
      for (let i = 0; i < 1000 && d.state === 'air'; i++) {
        if (!a.attack) startAttack(a, arsenal[Math.floor(rnd() * arsenal.length)])
        a.x = d.x - 30; d.invuln = 0
        stepFighter(a); stepFighter(d)
        const before = d.vz
        resolveHits([a], [d])
        if (d.juggleLocked) {
          expect(d.vz).toBeLessThanOrEqual(Math.max(before, CFG.dropVz))
          if (prevVz !== null) expect(d.vz).toBeLessThanOrEqual(prevVz + 1e-9)
          prevVz = d.vz
        }
      }
      expect(d.state).toBe('down')
    }
  })

  it('grounded stun-lock is capped: hits without the victim ever recovering never exceed comboCap', () => {
    const fast: Move = { ...jab, id: 'fast', startup: 0, active: 1, recovery: 0, hitstun: 30 }
    const a = createFighter({ id: 'p', team: 'h', x: 100, y: 0 })
    const d = createFighter({ id: 'e', team: 'f', x: 130, y: 0, hp: 1e9 })
    let chain = 0
    let maxChain = 0
    let knockedDown = false
    for (let i = 0; i < 2000; i++) {
      if (!a.attack) startAttack(a, fast)
      d.x = 130 // pinned in the corner
      stepFighter(a); stepFighter(d)
      if (d.state === 'idle') chain = 0
      const evs = resolveHits([a], [d])
      chain += evs.filter((e) => e.result === 'hitstun' || e.result === 'knockdown').length // grounded stun hits only
      maxChain = Math.max(maxChain, chain)
      if (evs.some((e) => e.result === 'knockdown')) { knockedDown = true; expect(d.juggleLocked).toBe(true) }
    }
    expect(knockedDown).toBe(true)
    expect(maxChain).toBeLessThanOrEqual(CFG.comboCap)
  })

  it('stun decays along the chain', () => {
    const { a, d } = pair()
    const stuns: number[] = []
    for (let k = 0; k < 3; k++) {
      a.attack = null; d.invuln = 0
      swingUntilHit(a, d, jab)
      stuns.push(d.stateT)
    }
    expect(stuns[1]).toBeLessThan(stuns[0])
    expect(stuns[2]).toBeLessThan(stuns[1])
  })
})

describe('attacker-side chaining', () => {
  it('cancels only after connect and only into listed moves', () => {
    const { a, d } = pair()
    startAttack(a, jab)
    for (let i = 0; i <= jab.startup; i++) frame(a, d) // reaches first active frame, connects
    expect(tryChain(a, launcher)).toBe(false) // not in chains
    expect(tryChain(a, cross)).toBe(true)
    expect(a.attack?.move.id).toBe('cross')
    // whiff: no chain
    const w = pair(300)
    startAttack(w.a, jab)
    for (let i = 0; i < 4; i++) frame(w.a, w.d)
    expect(tryChain(w.a, cross)).toBe(false)
  })
})

describe('hitstop tiers (frames for your effects layer)', () => {
  it('light 4, heavy 8, KO 22', () => {
    const a1 = pair(); expect(swingUntilHit(a1.a, a1.d, jab)[0].hitstopFrames).toBe(4)
    const a2 = pair(); expect(swingUntilHit(a2.a, a2.d, { ...jab, weight: 'heavy' })[0].hitstopFrames).toBe(8)
    const a3 = pair(); a3.d.hp = 1
    const ev = swingUntilHit(a3.a, a3.d, jab)[0]
    expect(ev.result).toBe('ko')
    expect(ev.hitstopFrames).toBe(22)
  })
  it('a KO body lands dead, not up', () => {
    const a3 = pair(); a3.d.hp = 1
    swingUntilHit(a3.a, a3.d, jab)
    for (let i = 0; i < 100; i++) stepFighter(a3.d)
    expect(a3.d.state).toBe('dead')
    expect(a3.d.z).toBe(0)
  })
})

describe('determinism', () => {
  it('same script => identical JSON state and events; state is plain JSON', () => {
    const run = () => {
      const a = createFighter({ id: 'p', team: 'h', x: 100 })
      const d = createFighter({ id: 'e', team: 'f', x: 130, hp: 500 })
      const log: unknown[] = []
      swingUntilHit(a, d, launcher)
      for (let i = 0; i < 120; i++) {
        if (!a.attack) startAttack(a, i % 3 ? jab : cross)
        a.x = d.x - 30
        d.invuln = 0
        log.push(stepFighter(a), stepFighter(d), resolveHits([a], [d]))
      }
      return JSON.stringify({ a, d, log })
    }
    expect(run()).toBe(run())
    expect(JSON.parse(run())).toBeTruthy()
  })
})
