// Every test names the rule or pitfall it covers. Source: the `disciplines/audio-design` skill in
// awesome-gamedev-agent-skills (Apache-2.0, Copyright 2026 Abhishek Barali and contributors: buses,
// ducking envelopes, variation pools, adaptive layers). Also covered: envelopes shape correctly over
// dt, pools never repeat back to back when N>1, layer gains track their parameter deterministically,
// and intents are serializable.

import { describe, it, expect } from 'vitest'
import {
  createAudioMix,
  setBusGain,
  duck,
  duckFactor,
  effectiveBusGain,
  registerPool,
  playSfx,
  addLayer,
  removeLayer,
  setParam,
  stepMix,
  type AudioMixIntent,
  type AudioMixState,
  type BusName,
} from './audio-mix.js'

const busGain = (intents: AudioMixIntent[], bus: BusName) =>
  intents.find((i) => i.kind === 'bus-gain' && i.bus === bus) as Extract<
    AudioMixIntent,
    { kind: 'bus-gain' }
  >

const layerGain = (intents: AudioMixIntent[], layer: string) =>
  intents.find((i) => i.kind === 'layer-gain' && i.layer === layer) as Extract<
    AudioMixIntent,
    { kind: 'layer-gain' }
  >

const playIntents = (intents: AudioMixIntent[]) =>
  intents.filter((i) => i.kind === 'play') as Extract<AudioMixIntent, { kind: 'play' }>[]

/** Step `ms` in 16ms frames, collecting every intent. */
const run = (state: AudioMixState, ms: number): AudioMixIntent[][] => {
  const frames: AudioMixIntent[][] = []
  for (let t = 0; t < ms; t += 16) frames.push(stepMix(state, Math.min(16, ms - t)))
  return frames
}

/** mulberry32, the same generator other packages inline. */
const seededRng = (seed: number) => {
  let s = (seed >>> 0) || 1
  return () => {
    s = (s + 0x6d2b79f5) | 0
    let t = s
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

const DB_MINUS_12 = Math.pow(10, -12 / 20) // ≈ 0.2512 — classic sidechain depth

describe('ducking envelopes (attack/release shape over dt)', () => {
  it('ramps 1 → target over attack, holds, ramps target → 1 over release', () => {
    // audio-design: a duck is an ENVELOPE. Pin the exact shape against wall
    // dt: attack 100ms, hold 200ms, release 100ms, depth -12 dB.
    const m = createAudioMix({ defaultDuckAttackMs: 0, defaultDuckReleaseMs: 0 })
    duck(m, { bus: 'music', amountDb: -12, holdMs: 200, attackMs: 100, releaseMs: 100 })

    // t=0: attack hasn't started — factor exactly 1 (no click, no instant dip).
    expect(busGain(stepMix(m, 0), 'music').duckGain).toBe(1)

    // t=50: halfway through the attack — linear in GAIN, midway 1 → target.
    expect(busGain(stepMix(m, 50), 'music').duckGain).toBeCloseTo((1 + DB_MINUS_12) / 2, 10)

    // t=100: attack complete — pinned at target for the whole hold window.
    expect(busGain(stepMix(m, 50), 'music').duckGain).toBeCloseTo(DB_MINUS_12, 10)
    expect(busGain(stepMix(m, 100), 'music').duckGain).toBeCloseTo(DB_MINUS_12, 10)
    expect(busGain(stepMix(m, 100), 'music').duckGain).toBeCloseTo(DB_MINUS_12, 10) // t=300, hold end

    // Release: halfway back at t=350, fully restored once t reaches 400.
    expect(busGain(stepMix(m, 50), 'music').duckGain).toBeCloseTo((DB_MINUS_12 + 1) / 2, 10)
    expect(busGain(stepMix(m, 50), 'music').duckGain).toBe(1)
  })

  it('duck depth is in dB — -12 dB is gain ≈ 0.251, not 0.12', () => {
    // audio-design quotes duck depth in dB; a naive "0.12 gain" reading of
    // "-12" is 20× too shallow. The conversion is 10^(dB/20).
    const m = createAudioMix()
    const d = duck(m, { bus: 'music', amountDb: -12, holdMs: 100, attackMs: 0, releaseMs: 0 })
    expect(duckFactor(d)).toBeCloseTo(DB_MINUS_12, 10)
  })

  it('a positive amountDb is clamped to 0 — a duck never boosts', () => {
    const m = createAudioMix()
    const d = duck(m, { bus: 'sfx', amountDb: +6, holdMs: 100, attackMs: 0, releaseMs: 0 })
    expect(d.amountDb).toBe(0)
    expect(busGain(stepMix(m, 0), 'sfx').duckGain).toBe(1)
  })

  it('concurrent ducks on one bus take the DEEPEST factor — never multiply to silence', () => {
    // PITFALL (audio-design): two sidechain sources stacking multiplicatively
    // bury the bus (voice + explosion ducking music → music at 6%). Policy:
    // min() of active factors.
    const m = createAudioMix()
    duck(m, { bus: 'music', amountDb: -12, holdMs: 500, attackMs: 0, releaseMs: 0 })
    duck(m, { bus: 'music', amountDb: -6, holdMs: 500, attackMs: 0, releaseMs: 0 })
    expect(busGain(stepMix(m, 0), 'music').duckGain).toBeCloseTo(DB_MINUS_12, 10)
  })

  it('ducks are REMOVED on expiry — no zombie ducks holding the bus down', () => {
    // PITFALL (audio-design): a duck that never releases (or leaves residue)
    // permanently buries the bus. Expired ducks leave state entirely.
    const m = createAudioMix()
    duck(m, { bus: 'music', amountDb: -12, holdMs: 50, attackMs: 0, releaseMs: 0 })
    run(m, 100)
    expect(m.ducks).toEqual([])
    expect(busGain(stepMix(m, 0), 'music').duckGain).toBe(1)
  })

  it('a zero-length envelope is rejected — no no-op ducks parked in state', () => {
    const m = createAudioMix()
    duck(m, { bus: 'music', amountDb: -12, holdMs: 0, attackMs: 0, releaseMs: 0 })
    expect(m.ducks).toEqual([])
  })

  it('ducking master ducks the whole subtree (music/sfx/ui route through it)', () => {
    // Bus routing rule: a duck on a bus ducks everything chained through it.
    const m = createAudioMix()
    duck(m, { bus: 'master', amountDb: -12, holdMs: 100, attackMs: 0, releaseMs: 0 })
    const intents = stepMix(m, 0)
    expect(busGain(intents, 'master').gain).toBeCloseTo(DB_MINUS_12, 10)
    expect(busGain(intents, 'music').gain).toBeCloseTo(DB_MINUS_12, 10)
    expect(busGain(intents, 'music').duckGain).toBe(1) // music's OWN meter stays clean
  })
})

describe('bus gain chains', () => {
  it('effective gain is fader × duck × parent chain — master fader scales children', () => {
    const m = createAudioMix()
    setBusGain(m, 'master', 0.5)
    setBusGain(m, 'music', 0.8)
    expect(effectiveBusGain(m, 'music').gain).toBeCloseTo(0.4, 10)
    expect(effectiveBusGain(m, 'master').gain).toBeCloseTo(0.5, 10)
  })

  it('faders clamp to [0, 1] — a >1 gain is a caller bug, not headroom', () => {
    const m = createAudioMix()
    setBusGain(m, 'sfx', 1.5)
    expect(m.busGain.sfx).toBe(1)
    setBusGain(m, 'sfx', -0.2)
    expect(m.busGain.sfx).toBe(0)
  })

  it('bus-gain intents are emitted EVERY frame for all four buses, sorted by name', () => {
    // The engine binds unconditionally and never leaves a stale gain on a node.
    const m = createAudioMix()
    const buses = stepMix(m, 16)
      .filter((i) => i.kind === 'bus-gain')
      .map((i) => (i as { bus: string }).bus)
    expect(buses).toEqual(['master', 'music', 'sfx', 'ui'])
  })
})

describe('variation pools (never repeats consecutively when N>1)', () => {
  it('round-robin cycles deterministically and cannot repeat by construction', () => {
    const m = createAudioMix()
    registerPool(m, 'footstep', ['fs1', 'fs2', 'fs3'])
    const rng = seededRng(1) // round-robin must not draw at all
    const picks = Array.from({ length: 7 }, () => playSfx(m, 'footstep', rng).variant)
    expect(picks).toEqual(['fs1', 'fs2', 'fs3', 'fs1', 'fs2', 'fs3', 'fs1'])
  })

  it('random strategy never repeats even when rng keeps drawing the same index', () => {
    // PITFALL (audio-design): machine-gun identical samples cause repetition
    // ear-fatigue. Adversarial pin: an rng that ALWAYS returns 0 must still
    // alternate (shift-one-forward policy), never repeat.
    const m = createAudioMix()
    registerPool(m, 'laser', ['l1', 'l2', 'l3'], 'random')
    const zero = () => 0
    const picks = Array.from({ length: 8 }, () => playSfx(m, 'laser', zero).variant)
    expect(picks).toEqual(['l1', 'l2', 'l1', 'l2', 'l1', 'l2', 'l1', 'l2'])
    for (let i = 1; i < picks.length; i++) expect(picks[i]).not.toBe(picks[i - 1])
  })

  it('random strategy with a real seed never repeats consecutively across 200 picks', () => {
    const m = createAudioMix()
    registerPool(m, 'hit', ['h1', 'h2', 'h3', 'h4'], 'random')
    const rng = seededRng(99)
    let last = ''
    for (let i = 0; i < 200; i++) {
      const v = playSfx(m, 'hit', rng).variant
      expect(v).not.toBe(last)
      last = v
    }
  })

  it('a one-variant pool MAY repeat — never-repeat needs an alternative (N>1 rule)', () => {
    const m = createAudioMix()
    registerPool(m, 'ui-click', ['click'], 'random')
    const rng = seededRng(1)
    expect(playSfx(m, 'ui-click', rng).variant).toBe('click')
    expect(playSfx(m, 'ui-click', rng).variant).toBe('click')
  })

  it('rng is consumed ONLY at pick time — exactly one draw per random pick, zero in stepMix', () => {
    // PITFALL (audio-design / present-rng): randomness in the per-frame step
    // reshuffles with frame rate. Structural pin: stepMix takes no rng at all;
    // a counting rng proves picks draw once and frames draw never.
    let draws = 0
    const counting = () => {
      draws++
      return 0.7
    }
    const m = createAudioMix()
    registerPool(m, 'hit', ['h1', 'h2', 'h3'], 'random')
    registerPool(m, 'rr', ['a', 'b'], 'round-robin')
    playSfx(m, 'hit', counting)
    playSfx(m, 'hit', counting)
    playSfx(m, 'rr', counting)
    expect(draws).toBe(2) // one per random pick; round-robin draws nothing
    run(m, 500)
    expect(draws).toBe(2)
  })

  it('play intents are ONE-SHOT — queued once, drained once, never re-emitted', () => {
    // The engine binds a play intent to a buffer source; re-emitting it every
    // frame would retrigger the sample at 60Hz.
    const m = createAudioMix()
    registerPool(m, 'footstep', ['fs1', 'fs2'])
    playSfx(m, 'footstep', seededRng(1), { gain: 0.8 })
    const first = playIntents(stepMix(m, 16))
    expect(first).toEqual([
      { kind: 'play', pool: 'footstep', variant: 'fs1', bus: 'sfx', gain: 0.8 },
    ])
    expect(playIntents(stepMix(m, 16))).toEqual([]) // drained
  })

  it('unknown pools throw and empty pools cannot be registered', () => {
    const m = createAudioMix()
    expect(() => playSfx(m, 'nope', seededRng(1))).toThrow(/unknown pool/)
    expect(() => registerPool(m, 'empty', [])).toThrow(/no variants/)
  })
})

describe('adaptive layers (gains track the parameter deterministically)', () => {
  it('an instant layer (fadeMs 0) snaps exactly to the parameter value', () => {
    const m = createAudioMix()
    addLayer(m, { id: 'crowd', bus: 'music', param: 'excitement' })
    expect(layerGain(stepMix(m, 0), 'crowd').gain).toBe(0) // unset param reads as 0
    setParam(m, 'excitement', 0.7)
    expect(layerGain(stepMix(m, 16), 'crowd').gain).toBe(0.7)
    setParam(m, 'excitement', 0)
    expect(layerGain(stepMix(m, 16), 'crowd').gain).toBe(0)
  })

  it('a fading layer moves linearly over fadeMs and lands EXACTLY on target', () => {
    // audio-design: adaptive layers crossfade, they don't snap. But the fade
    // must terminate exactly — asymptotic approach leaves permanent residue.
    const m = createAudioMix()
    addLayer(m, { id: 'crowd', bus: 'music', param: 'excitement', fadeMs: 100 })
    setParam(m, 'excitement', 1)
    expect(layerGain(stepMix(m, 50), 'crowd').gain).toBeCloseTo(0.5, 10)
    expect(layerGain(stepMix(m, 50), 'crowd').gain).toBe(1) // exact, not 0.9999

    setParam(m, 'excitement', 0.25) // fade back down: 1 → 0.25 over 100ms
    expect(layerGain(stepMix(m, 50), 'crowd').gain).toBeCloseTo(0.5, 10)
    expect(layerGain(stepMix(m, 50), 'crowd').gain).toBe(0.25)
  })

  it('params clamp to [0, 1] — layers map normalized params straight to gain', () => {
    const m = createAudioMix()
    setParam(m, 'heat', 2.5)
    expect(m.params['heat']).toBe(1)
    setParam(m, 'heat', -1)
    expect(m.params['heat']).toBe(0)
  })

  it('same param trace → byte-identical layer gains across two mixers', () => {
    const trace = (m: AudioMixState) => {
      addLayer(m, { id: 'crowd', bus: 'music', param: 'excitement', fadeMs: 120 })
      setParam(m, 'excitement', 0.9)
      run(m, 60)
      setParam(m, 'excitement', 0.2)
      return run(m, 200).map((f) => layerGain(f, 'crowd').gain)
    }
    expect(trace(createAudioMix())).toEqual(trace(createAudioMix()))
  })

  it('removed layers stop emitting from the next frame', () => {
    const m = createAudioMix()
    addLayer(m, { id: 'crowd', bus: 'music', param: 'excitement' })
    removeLayer(m, 'crowd')
    expect(stepMix(m, 16).some((i) => i.kind === 'layer-gain')).toBe(false)
  })
})

describe('determinism / serializability (the whole constraint)', () => {
  it('state and intents round-trip through JSON and replay byte-identical', () => {
    // Intents must be serializable. Build a busy mid-flight state (live ducks, fading layer, queued
    // play, pool history), serialize, clone, and keep stepping both.
    const build = () => {
      const m = createAudioMix()
      const rng = seededRng(7)
      setBusGain(m, 'music', 0.8)
      duck(m, { bus: 'music', amountDb: -9, holdMs: 300, attackMs: 80, releaseMs: 200 })
      registerPool(m, 'hit', ['h1', 'h2', 'h3'], 'random')
      playSfx(m, 'hit', rng)
      addLayer(m, { id: 'crowd', bus: 'music', param: 'excitement', fadeMs: 150 })
      setParam(m, 'excitement', 0.6)
      run(m, 100)
      playSfx(m, 'hit', rng) // leave one queued in pending
      return m
    }
    const original = build()
    const cloned: AudioMixState = JSON.parse(JSON.stringify(original))
    expect(cloned).toEqual(original) // no functions, no undefined, no Dates

    const a = run(original, 600)
    const b = run(cloned, 600)
    expect(a).toEqual(b) // replay-identical intents from the round-tripped state
    expect(JSON.stringify(a)).toBe(JSON.stringify(b)) // byte-identical, not just deep-equal
  })

  it('dt = 0 advances nothing (explicit dt in, intents out)', () => {
    const m = createAudioMix()
    duck(m, { bus: 'music', amountDb: -12, holdMs: 100, attackMs: 50, releaseMs: 50 })
    addLayer(m, { id: 'crowd', bus: 'music', param: 'excitement', fadeMs: 100 })
    setParam(m, 'excitement', 1)
    stepMix(m, 0) // settle pending-free
    const before = JSON.stringify(m)
    stepMix(m, 0)
    expect(JSON.stringify(m)).toBe(before)
  })

  it('rejects negative dt rather than running envelopes backwards', () => {
    const m = createAudioMix()
    expect(() => stepMix(m, -1)).toThrow(/negative dt/)
  })
})
