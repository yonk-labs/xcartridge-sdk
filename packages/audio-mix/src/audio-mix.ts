// packages/audio-mix: the mixer layer as a pure state machine. Audio output needs a real device,
// but mixer logic (buses, ducking, variation, adaptive layers) is pure and can be tested.
//
// DESIGN AND PITFALL LIST ADAPTED FROM: the `disciplines/audio-design` skill
// in awesome-gamedev-agent-skills (Apache-2.0, Copyright 2026 Abhishek Barali
// and the awesome-gamedev-agent-skills contributors, see that repo's NOTICE).
// Its bus/duck/variation/adaptive-layer model and pitfall list are encoded
// here, and every pitfall has a test in audio-mix.test.ts that names it.
// The pure state machine and the tests are this project's own.
//
// The contract: explicit wall dt in, serializable audio intents out. The package never opens an
// AudioContext, loads a buffer or touches a gain node; the engine binds intents. All state is plain
// JSON, because a mixer that breaks replays desyncs every replay or spectator feature. The rng is
// injected per pick (`() => number`, see packages/present-rng) and consumed only inside playSfx,
// never during stepMix, so the same event trace and seed give byte-identical intents.
//
// Pitfalls this design prevents (audio-design skill):
//   - Ducking is an ENVELOPE (attack ramp in, hold, release ramp out), never an
//     instant volume snap, which clicks and pumps audibly.
//   - Concurrent ducks on one bus take the DEEPEST factor. Multiplying them lets two sidechain
//     sources stack until the mix disappears.
//   - Variation pools never repeat the same variant twice in a row when N > 1, because identical
//     samples back to back tire the ear.
//   - The rng draw happens at pick time only, so frame-rate changes never reshuffle the sequence.
//   - Finished ducks are removed, and layer gain lands exactly on its target.

/** Injected randomness, the same rule as packages/present-rng. Never Math.random. */
export type AudioMixRng = () => number

/** The four fixed buses. music/sfx/ui chain into master; master is the root. */
export type BusName = 'master' | 'music' | 'sfx' | 'ui'

/** Tunables. Durations are milliseconds (the unit the game feeds stepMix). */
export type AudioMixConfig = {
  /** Default attack ramp for a duck when the call omits one. A 0ms attack
   * clicks; 10ms is the inaudible-snap floor. */
  defaultDuckAttackMs: number
  /** Default release ramp when omitted. Release is the audible half of a duck
   * — too short pumps, 250ms reads as a natural swell back. */
  defaultDuckReleaseMs: number
  /** Default fade for adaptive layers when the layer omits one. 0 = track the
   * parameter instantly. */
  defaultLayerFadeMs: number
}

/** Default duck attack and release times and layer fade time, in milliseconds. */
export const DEFAULT_AUDIO_MIX_CONFIG: AudioMixConfig = {
  defaultDuckAttackMs: 10,
  defaultDuckReleaseMs: 250,
  defaultLayerFadeMs: 0,
}

/** One live duck on a bus. Plain data; factor is recomputed from elapsedMs
 * every frame (the envelope is a pure function of time — no hidden state). */
export type Duck = {
  id: number
  bus: BusName
  /** Duck depth in dB, clamped ≤ 0 (a "duck" that boosts is not a duck). */
  amountDb: number
  attackMs: number
  holdMs: number
  releaseMs: number
  /** Envelope time, ms. Advanced by WALL dt only. */
  elapsedMs: number
}

/** How a variation pool picks. 'round-robin' cycles deterministically (never
 * repeats by construction); 'random' draws from the injected rng and shifts
 * off a repeat. */
export type PoolStrategy = 'round-robin' | 'random'

export type VariationPool = {
  variants: string[]
  strategy: PoolStrategy
  /** Index of the last-picked variant, -1 before the first pick. Drives the
   * never-repeat-twice policy AND the round-robin cursor. */
  lastIndex: number
}

/** An adaptive layer: `param` (0..1, set via setParam) drives this layer's
 * gain — e.g. crowd excitement 0..1 drives a crowd-noise layer. */
export type AdaptiveLayer = {
  id: string
  bus: BusName
  /** Name of the parameter that drives the gain. Unset param reads as 0. */
  param: string
  /** ms to move from current to target gain on a param change. 0 = instant. */
  fadeMs: number
  /** Current gain 0..1. Advances by dt inside stepMix only. */
  current: number
}

/** All state. Plain serializable JSON — round-trips through
 * JSON.parse(JSON.stringify(...)) losslessly; a mixer that breaks replays is
 * worse than no mixer. */
export type AudioMixState = {
  version: 1
  config: AudioMixConfig
  /** User-set bus gains 0..1 (the mixer's faders). Ducks never write here —
   * duck gain is derived per frame, so a duck can never permanently bury a
   * fader position. */
  busGain: Record<BusName, number>
  /** Active ducks, in trigger order. Expired ducks are REMOVED (no zombies). */
  ducks: Duck[]
  nextDuckId: number
  pools: Record<string, VariationPool>
  layers: Record<string, AdaptiveLayer>
  /** Normalized parameters 0..1 driving adaptive layers. */
  params: Record<string, number>
  /** One-shot play intents queued by playSfx, drained FIFO by the next
   * stepMix. One-shot so the engine plays a variant exactly once. */
  pending: PlayIntent[]
}

/** A one-shot "play this variant" intent. The engine binds it to a buffer
 * source on the named bus; this package never sees audio data. */
export type PlayIntent = {
  kind: 'play'
  pool: string
  variant: string
  bus: BusName
  gain: number
}

/** Audio intents, emitted by `stepMix`. The engine binds them; this package
 * never touches an AudioContext. Order is deterministic: queued plays (FIFO),
 * then bus-gain for every bus (sorted by name), then layer-gain for every
 * layer (sorted by id). */
export type AudioMixIntent =
  | PlayIntent
  | { kind: 'bus-gain'; bus: BusName; gain: number; duckGain: number }
  | { kind: 'layer-gain'; layer: string; bus: BusName; gain: number }

const BUS_NAMES: BusName[] = ['master', 'music', 'sfx', 'ui']

/** master has no parent; every other bus chains into master. */
const BUS_PARENT: Record<BusName, BusName | null> = {
  master: null,
  music: 'master',
  sfx: 'master',
  ui: 'master',
}

const clamp01 = (v: number): number => Math.min(1, Math.max(0, v))

/** Fresh mixer state. No seed, no tables — randomness enters only through the
 * rng passed to playSfx. */
export const createAudioMix = (partial: Partial<AudioMixConfig> = {}): AudioMixState => ({
  version: 1,
  config: { ...DEFAULT_AUDIO_MIX_CONFIG, ...partial },
  busGain: { master: 1, music: 1, sfx: 1, ui: 1 },
  ducks: [],
  nextDuckId: 1,
  pools: {},
  layers: {},
  params: {},
  pending: [],
})

/** Set a bus fader. Clamped to [0, 1] — gains above 1 clip, below 0 are
 * nonsense; both are caller bugs, clamped here so they can't poison the mix. */
export const setBusGain = (state: AudioMixState, bus: BusName, gain: number): void => {
  state.busGain[bus] = clamp01(gain)
}

export type DuckOpts = {
  bus: BusName
  /** Duck depth in dB (≤ 0). -12 dB ≈ gain 0.25 — the classic voice-over
   * sidechain depth. Positive values are clamped to 0 (no boost via duck). */
  amountDb: number
  /** How long the duck holds at full depth, ms. */
  holdMs: number
  /** Ramp-in time; defaults to config.defaultDuckAttackMs. */
  attackMs?: number
  /** Ramp-out time; defaults to config.defaultDuckReleaseMs. */
  releaseMs?: number
}

/** Trigger a duck: "event → duck bus X by Y dB for T ms with attack/release".
 * The duck lives as data in state; its gain factor is a pure function of its
 * envelope time, recomputed every frame by stepMix. Concurrent ducks on one
 * bus take the DEEPEST factor — they never multiply to silence. */
export const duck = (state: AudioMixState, opts: DuckOpts): Duck => {
  const c = state.config
  const d: Duck = {
    id: state.nextDuckId++,
    bus: opts.bus,
    amountDb: Math.min(0, opts.amountDb),
    attackMs: Math.max(0, opts.attackMs ?? c.defaultDuckAttackMs),
    holdMs: Math.max(0, opts.holdMs),
    releaseMs: Math.max(0, opts.releaseMs ?? c.defaultDuckReleaseMs),
    elapsedMs: 0,
  }
  // A duck with a zero-length envelope does nothing at all — reject the
  // no-op so it can't sit in state forever.
  if (d.attackMs + d.holdMs + d.releaseMs > 0) state.ducks.push(d)
  return d
}

/** The duck's gain factor at its current envelope time. Pure function of
 * (elapsedMs, envelope): attack ramps 1 → target, hold pins target, release
 * ramps target → 1. Linear in GAIN (not dB) — a dB-linear ramp sounds like
 * two stages; gain-linear with a musical depth is the standard sidechain
 * shape. */
export const duckFactor = (d: Duck): number => {
  const target = Math.pow(10, d.amountDb / 20)
  const attackEnd = d.attackMs
  const holdEnd = attackEnd + d.holdMs
  const t = d.elapsedMs
  if (t < attackEnd) return 1 + (target - 1) * (t / d.attackMs)
  if (t < holdEnd) return target
  if (d.releaseMs === 0) return 1
  const rel = Math.min(1, (t - holdEnd) / d.releaseMs)
  return target + (1 - target) * rel
}

/** Effective gain of a bus this frame: fader × deepest active duck × the
 * parent's FULLY effective gain (music/sfx/ui → master). Ducking master
 * therefore ducks the whole subtree — ducking a bus in a real engine ducks
 * everything routed through it. duckGain is reported separately (this bus's
 * own ducks only) so the engine can show duck meters without reverse-
 * engineering the fader. */
export const effectiveBusGain = (
  state: AudioMixState,
  bus: BusName,
): { gain: number; duckGain: number } => {
  let duckGain = 1
  for (const d of state.ducks) {
    if (d.bus === bus) duckGain = Math.min(duckGain, duckFactor(d))
  }
  const parent = BUS_PARENT[bus]
  const parentGain = parent === null ? 1 : effectiveBusGain(state, parent).gain
  return { gain: state.busGain[bus] * duckGain * parentGain, duckGain }
}

/** Register (or replace) an SFX variation pool. variants.length must be ≥ 1 —
 * an empty pool can never answer a pick. */
export const registerPool = (
  state: AudioMixState,
  name: string,
  variants: string[],
  strategy: PoolStrategy = 'round-robin',
): void => {
  if (variants.length === 0) throw new Error(`registerPool: pool '${name}' has no variants`)
  state.pools[name] = { variants: [...variants], strategy, lastIndex: -1 }
}

export type PlaySfxOpts = {
  /** Bus the engine routes the sample to. Default 'sfx'. */
  bus?: BusName
  /** Per-play gain multiplier 0..1 (clamped). */
  gain?: number
}

/** Pick a variant from a pool and queue a one-shot `play` intent (drained by
 * the next stepMix). THE ONLY rng consumer in the package — the draw happens
 * here, at pick time, never during the per-frame step, so frame-rate changes
 * never reshuffle the sequence.
 *
 * NEVER-REPEAT-TWICE POLICY (both strategies, when N > 1):
 *   - round-robin: index = (last + 1) % N — cannot repeat by construction.
 *   - random: one draw, `floor(rng() * N)`; if it lands on the last index the
 *     pick shifts one forward (deterministic, still exactly ONE draw per pick).
 * With N === 1 the single variant always plays (the policy needs an
 * alternative to avoid a repeat). */
export const playSfx = (
  state: AudioMixState,
  poolName: string,
  rng: AudioMixRng,
  opts: PlaySfxOpts = {},
): PlayIntent => {
  const pool = state.pools[poolName]
  if (!pool) throw new Error(`playSfx: unknown pool '${poolName}'`)
  const n = pool.variants.length
  let index: number
  if (pool.strategy === 'round-robin') {
    index = (((pool.lastIndex + 1) % n) + n) % n
  } else {
    index = Math.min(n - 1, Math.floor(rng() * n))
    if (n > 1 && index === pool.lastIndex) index = (index + 1) % n
  }
  pool.lastIndex = index
  const intent: PlayIntent = {
    kind: 'play',
    pool: poolName,
    variant: pool.variants[index]!,
    bus: opts.bus ?? 'sfx',
    gain: clamp01(opts.gain ?? 1),
  }
  state.pending.push(intent)
  return intent
}

/** Add an adaptive layer: `param` (0..1) drives the layer's gain — e.g.
 * setParam(mix, 'excitement', 0.8) swells the crowd-noise layer to 0.8.
 * fadeMs smooths the move (0 = track instantly). */
export const addLayer = (
  state: AudioMixState,
  opts: { id: string; bus: BusName; param: string; fadeMs?: number },
): void => {
  state.layers[opts.id] = {
    id: opts.id,
    bus: opts.bus,
    param: opts.param,
    fadeMs: Math.max(0, opts.fadeMs ?? state.config.defaultLayerFadeMs),
    current: 0,
  }
}

/** Remove an adaptive layer. Its layer-gain intents stop from the next step. */
export const removeLayer = (state: AudioMixState, id: string): void => {
  delete state.layers[id]
}

/** Set a normalized parameter (clamped to 0..1) that adaptive layers read.
 * Parameters are normalized by contract: layers map them straight to gain. */
export const setParam = (state: AudioMixState, name: string, value: number): void => {
  state.params[name] = clamp01(value)
}

/**
 * Advance every envelope by `wallDtMs` milliseconds and return this frame's audio intents.
 * Call once per frame:
 *
 *   const intents = stepMix(mix, wallDtMs)
 *   for (const i of intents) audioEngine.bind(i) // gain nodes / one-shots
 *
 * The step draws no rng and reads no clock, so the same event trace and dt sequence replay
 * byte-identical intents. dt = 0 advances nothing. `bus-gain` and `layer-gain` intents are
 * emitted every frame, even at rest, so the engine never leaves a stale gain on a node.
 */
export const stepMix = (state: AudioMixState, wallDtMs: number): AudioMixIntent[] => {
  if (wallDtMs < 0) throw new Error(`stepMix: negative dt ${wallDtMs}`)
  const dt = wallDtMs

  // 1. Ducks: advance envelope time, REMOVE expired ones (a finished duck is
  //    back at factor 1 by definition — keeping it would be a zombie).
  const stillActive: Duck[] = []
  for (const d of state.ducks) {
    d.elapsedMs += dt
    if (d.elapsedMs < d.attackMs + d.holdMs + d.releaseMs) stillActive.push(d)
  }
  state.ducks = stillActive

  // 2. Adaptive layers: move current gain toward the parameter, linearly over
  //    fadeMs, snapping EXACTLY onto the target (no asymptotic residue).
  for (const id of Object.keys(state.layers)) {
    const l = state.layers[id]!
    const target = clamp01(state.params[l.param] ?? 0)
    if (l.fadeMs === 0) {
      l.current = target
    } else if (l.current !== target) {
      const step = dt / l.fadeMs
      l.current =
        l.current < target
          ? Math.min(target, l.current + step)
          : Math.max(target, l.current - step)
    }
  }

  // 3. Intents out — deterministic order.
  const intents: AudioMixIntent[] = []
  intents.push(...state.pending)
  state.pending = [] // one-shot: a queued play is emitted exactly once

  for (const bus of [...BUS_NAMES].sort()) {
    const { gain, duckGain } = effectiveBusGain(state, bus)
    intents.push({ kind: 'bus-gain', bus, gain, duckGain })
  }
  for (const id of Object.keys(state.layers).sort()) {
    const l = state.layers[id]!
    intents.push({ kind: 'layer-gain', layer: id, bus: l.bus, gain: l.current })
  }
  return intents
}
