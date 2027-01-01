import { assertCommand, assertSnapshot, ensure, natural, parseManifest } from '../contracts/index.js'
import type { Manifest, Command, GameModule, Snapshot } from '../contracts/index.js'
export { makeRng, shuffle, streamRng } from '../../packages/common/src/rng.js'
export { latestJob } from '../../packages/worker-jobs/src/index.js'

export type PauseReason = 'user' | 'hidden' | 'scene' | 'blur' | 'restore'
/** Creates a runtime for a game, new or restored from a snapshot, that queues commands, advances time, pauses and takes snapshots. */
export function createRuntime<S,V>(manifest: Manifest, game: GameModule<S,V>, seed: number, saved?: Snapshot) {
  const m = parseManifest(manifest)
  if (saved) {
    assertSnapshot(saved, m.id)
    ensure(saved.saveVersion <= m.saveVersion, 'Newer save requires a newer game')
    seed = saved.seed
  }
  ensure(natural(seed), 'Invalid seed')
  const mode = m.scheduler ?? 'fixed'
  const stepMs = m.tickHz ? 1000 / m.tickHz : m.tickMs ?? 0
  let state = saved ? game.decode(structuredClone(saved.state), saved.saveVersion) : game.init(seed)
  let tick = saved?.tick ?? 0
  let backlog = saved?.backlog ?? 0
  ensure(!backlog || mode === 'calendar', 'Unexpected backlog')
  const pending = new Map<number, Map<number, Command>>()
  let paused: PauseReason | null = saved ? 'restore' : null
  let disposed = false
  let last: number | undefined
  let elapsed = 0
  let droppedMs = 0
  let generation = 0
  let cachedView: { generation: number; value: V } | undefined
  const live = () => ensure(!disposed, 'Runtime disposed')
  let watcher: ((tick: number, commands: readonly Command[]) => void) | undefined
  function enqueue(command: Command) {
    live()
    assertCommand(command)
    ensure(command.tick > tick, 'Command is in the past')
    const batch = pending.get(command.tick) ?? new Map<number, Command>()
    if (mode === 'turn' || mode === 'move') ensure(!batch.size, 'One command per decision')
    ensure(!batch.has(command.seq), 'Duplicate command')
    batch.set(command.seq, structuredClone(command))
    pending.set(command.tick, batch)
  }
  /** Queues a command using the next unused sequence number for `atTick` (defaults to `tick + 1`), safe even after restoring saved pending commands. */
  function enqueueNext(type: string, args: unknown = null, atTick = tick + 1): Command {
    live()
    const batch = pending.get(atTick)
    let seq = 0
    if (batch) for (const key of batch.keys()) if (key >= seq) seq = key + 1
    const command: Command = { tick: atTick, seq, type, args }
    enqueue(command)
    return command
  }
  for (const command of saved?.pending ?? []) enqueue(command)
  function batchAt(at: number, current: S, clone = false) {
    const raw = [...(pending.get(at)?.values() ?? [])].sort((a,b) => a.seq - b.seq)
    const batch = clone ? structuredClone(raw) : raw
    return game.legal ? batch.filter(c => game.legal!(current, c)) : batch
  }
  function advance() {
    let commands: Command[]
    // Off the queue before the rules see them. If they throw, the game goes on without these commands, now and after a reload.
    try { commands = batchAt(tick + 1, state) } finally { pending.delete(tick + 1) }
    if ((mode === 'move' || mode === 'turn') && !commands.length) return false
    watcher?.(tick + 1, commands)
    generation++
    cachedView = undefined
    state = game.step(state, commands, stepMs / 1000)
    tick++
    return true
  }
  function pause(reason: PauseReason = 'user') {
    live()
    paused = reason
    elapsed = 0
    last = undefined
  }
  function resume() {
    live()
    paused = null
  }
  function schedule(periods: number) {
    live()
    ensure(mode === 'calendar' && natural(periods) && natural(backlog + periods), 'Invalid calendar request')
    backlog += periods
  }
  // Every calendar period survives yielding, including across save/restore.
  // A budget always lets one period through, then yields the rest to a later frame.
  function drain(limit = 3, budgetMs = Infinity, clock: () => number = () => performance.now()) {
    live()
    ensure(mode === 'calendar' && natural(limit) && limit <= 1000 && budgetMs >= 0, 'Invalid calendar batch')
    const start = budgetMs === Infinity ? 0 : clock()
    let steps = 0
    while (!paused && backlog && steps < limit) {
      if (steps && budgetMs !== Infinity && clock() - start >= budgetMs) break
      advance()
      backlog--
      steps++
    }
    return steps
  }
  function decision(type: string, args: unknown): Command {
    ensure(mode === 'calendar', 'Decisions need a calendar')
    ensure(!pending.size, 'Commands already queued')
    const command = { tick: tick + 1, seq: 0, type, args: structuredClone(args) }
    assertCommand(command)
    return command
  }
  // One player decision between calendar periods. It takes a tick, so replays
  // stay ordered, but leaves the backlog and pause state alone. The game sees a
  // nonempty batch for a decision and an empty batch for a passing period.
  function decide(type: string, args: unknown = null) {
    live()
    const command = decision(type, args)
    if (game.legal && !game.legal(state, command)) return false
    // Never queued, so rules that throw leave no command to fire on a later day.
    watcher?.(command.tick, [command])
    generation++
    cachedView = undefined
    state = game.step(state, [command], 0)
    tick++
    return true
  }
  // Runs the real rules on a detached copy, so a preview cannot disagree with
  // the result. Null means the decision is illegal. This includes seeded luck:
  // show the player only what your design allows them to know, or drop it in `conceal`.
  function forecast(periods: number, choice?: { type: string; args?: unknown }): V | null {
    live()
    ensure(mode === 'calendar' && natural(periods) && periods <= 1000, 'Invalid forecast')
    let draft = game.decode(structuredClone(game.encode(state)), m.saveVersion)
    if (game.conceal) draft = game.conceal(draft)
    let at = tick
    if (choice) {
      const command = decision(choice.type, choice.args ?? null)
      if (game.legal && !game.legal(draft, command)) return null
      draft = game.step(draft, [command], 0)
      at++
    }
    for (let i = 0; i < periods; i++) draft = game.step(draft, batchAt(++at, draft, true), 0)
    return structuredClone(game.project(draft))
  }
  /** `speed` fast-forwards. A pause from beforeTick, afterTick or a rule stops it between two ticks, so nothing runs past a report. */
  function frame(nowMs: number, beforeTick?: (tick: number) => void, speed = 1, afterTick?: (tick: number) => void) {
    live()
    ensure(speed > 0 && speed <= 16, 'Speed must be above 0 and at most 16')
    ensure(Number.isFinite(nowMs), 'Invalid timestamp')
    if (paused) return 0
    if (mode === 'calendar') return drain()
    if (!stepMs) return 0
    const delta = Math.max(0, nowMs - (last ?? nowMs))
    last = Math.max(nowMs, last ?? nowMs)
    elapsed += Math.min(delta, 100) * speed
    droppedMs += Math.max(0, delta - 100) * speed
    const due = Math.floor((elapsed + 1e-8) / stepMs)
    const steps = Math.min(due, Math.ceil(3 * speed))
    const initialTick = tick
    droppedMs += (due - steps) * stepMs
    elapsed = Math.max(0, elapsed - due * stepMs)
    for (let i = 0; i < steps && !paused; i++) {
      beforeTick?.(tick + 1)
      if (!paused && advance()) afterTick?.(tick)
    }
    return tick - initialTick
  }
  function snapshot(revision: number): Snapshot {
    live()
    ensure(natural(revision), 'Invalid revision')
    const saved = structuredClone({ gameId: m.id, saveVersion: m.saveVersion, revision, seed, tick,
      state: game.encode(state), backlog, pending: [...pending.values()].flatMap(batch => [...batch.values()]) })
    // Writing a save the game cannot load would replace a good one. decode throws here instead.
    game.decode(structuredClone(saved.state), m.saveVersion)
    return saved
  }
  return {
    enqueue, enqueueNext, pause, resume, schedule, drain, decide, forecast, frame, snapshot,
    /** Calls `listener` just before each tick runs, with the commands it applies. One listener at a time; null removes it. */
    watch(listener: ((tick: number, commands: readonly Command[]) => void) | null) { watcher = listener ?? undefined },
    step() { live(); ensure(mode !== 'calendar','Use schedule and drain'); return !paused && advance() },
    get tick() { return tick }, get paused() { return paused }, get backlog() { return backlog },
    get droppedMs() { return droppedMs }, get alpha() { return stepMs ? elapsed / stepMs : 0 },
    view() { live(); return structuredClone(game.project(state)) },
    /** Returns a detached projection cached until the next state change. Callers must treat the returned value (including nested arrays/buffers) as read-only. */
    sharedView(): Readonly<V> {
      live()
      if (!cachedView || cachedView.generation !== generation) {
        cachedView = { generation, value: structuredClone(game.project(state)) }
      }
      return cachedView.value
    },
    dispose() { disposed = true; pending.clear(); cachedView = undefined; paused = 'scene' },
  }
}

// Expensive work is replaceable. Terminate the previous job even on scene teardown.
export function replaceableWorker<T,U>(spawn: () => Worker, receive: (data: U) => void, failed: (error: unknown) => void) {
  let worker: Worker | undefined
  let disposed = false
  function cancel() { worker?.terminate(); worker = undefined }
  return {
    run(data: T) {
      ensure(!disposed, 'Worker disposed')
      cancel()
      try {
        const current = worker = spawn()
        current.onmessage = e => { if (worker === current) { cancel(); receive(e.data) } }
        current.onerror = e => { if (worker === current) { cancel(); failed(e) } }
        current.onmessageerror = e => { if (worker === current) { cancel(); failed(e) } }
        current.postMessage(data)
      } catch (error) { cancel(); failed(error) }
    },
    cancel, dispose() { disposed = true; cancel() },
  }
}
