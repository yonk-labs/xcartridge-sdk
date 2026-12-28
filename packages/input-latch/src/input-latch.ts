// Sub-tick tap latching for fixed-rate sims: input quantization with no dependencies.
//
// Three ways a tap gets lost, and how this class prevents each:
//   (a) A tap shorter than one tick falls between two ticks if input is polled once per tick.
//       Call tap() from the host's event handler, so a press and release inside one tick still
//       counts.
//   (b) Directions need latching too, not just buttons. Any configured action latches.
//   (c) A tap that arrives while a batch of catch-up ticks runs is wiped if the buffer is cleared
//       after the batch. beginBatch() takes and consumes the buffer in one step, later taps wait for
//       the next batch, and clear() cannot touch a snapshot. Never clear() at the end of a batch.
//
// Quantization rules:
//   - opposing direction keys cancel per axis (left+right = no move);
//   - at most ONE button per tick, chosen by the configured priority order;
//   - a tap lives for exactly one tick. If it loses the priority contest it is spent.

/** Direction-action pairs that cancel when both are active in the same tick. */
export type OppositePair = readonly [string, string]

export type LatchConfig = {
  /** Button actions in priority order — index 0 wins a contested tick. */
  priority: readonly string[]
  /** Direction pairs that cancel, e.g. [['left','right'],['up','down']]. */
  opposites?: readonly OppositePair[]
}

/** What one tick of input resolves to. */
export type TickInput = {
  /** The single button that commits this tick, or null. */
  button: string | null
  /** Direction actions active this tick after opposing cancellation. */
  move: string[]
  /** Every action pressed since the last flush. A held one is listed once, so use this for menus and turns. */
  pressed: string[]
}

/** A ready-made config: one button per tick, capture > ability > attack > drink. */
export const ACTION_LATCH: LatchConfig = {
  priority: ['capture', 'ability', 'attack', 'drink'],
  opposites: [
    ['left', 'right'],
    ['up', 'down'],
  ],
}

const resolve = (taps: Set<string>, held: Set<string>, config: LatchConfig): TickInput => {
  const active = new Set<string>([...taps, ...held])
  for (const [a, b] of config.opposites ?? []) {
    if (active.has(a) && active.has(b)) {
      active.delete(a)
      active.delete(b)
    }
  }
  const oppositeActions = new Set((config.opposites ?? []).flat())
  return {
    button: config.priority.find((action) => active.has(action)) ?? null,
    move: [...active].filter((action) => oppositeActions.has(action)),
    pressed: [...taps],
  }
}

/** A frozen view of the latch at batch start — immune to clear() on the live
 *  buffer, and to taps arriving while the batch runs (those are next batch's). */
export class LatchSnapshot {
  private consumed = false

  constructor(
    private readonly taps: Set<string>,
    private readonly held: Set<string>,
    private readonly config: LatchConfig,
  ) {}

  /**
   * Resolve and spend this batch's latched taps. A snapshot flushes once, so every step of the
   * batch sees the same tick. Call flush() on step 1 only.
   */
  flush(): TickInput {
    if (this.consumed) return { button: null, move: [], pressed: [] }
    this.consumed = true
    return resolve(this.taps, this.held, this.config)
  }
}

/** Latches taps and held directions between fixed ticks and resolves them into one action per tick. */
export class TapLatch {
  private readonly taps = new Set<string>()
  private readonly held = new Set<string>()

  constructor(private readonly config: LatchConfig) {}

  /**
   * Latch a tap. Call from the host's real input event handler, never from a per-tick poll, or
   * taps shorter than a tick are lost.
   */
  tap(action: string): void {
    this.taps.add(action)
  }

  /** Held state is separate from taps: it persists across ticks until lifted
   *  and participates in the same opposing-cancel / priority resolution. */
  setHeld(action: string, isHeld: boolean): void {
    if (isHeld) this.held.add(action)
    else this.held.delete(action)
  }

  /** Resolve one tick directly from the live buffer, spending its taps. Use
   *  for single-step ticking; use beginBatch() for multi-step catch-up. */
  flush(): TickInput {
    const out = resolve(this.taps, this.held, this.config)
    this.taps.clear()
    return out
  }

  /** Snapshot the latch for a timer batch: everything latched so far moves
   *  into the snapshot atomically. Taps arriving while the batch runs stay in
   *  the live buffer and are seen by the NEXT batch (failure mode (c) fix). */
  beginBatch(): LatchSnapshot {
    const snapshot = new LatchSnapshot(new Set(this.taps), new Set(this.held), this.config)
    this.taps.clear()
    return snapshot
  }

  /** Wipe pending taps in the LIVE buffer (e.g. on scene change or death).
   *  Snapshots already taken are unaffected — a mid-batch wipe cannot drop
   *  actions the batch has already latched. Held state is not touched. */
  clear(): void {
    this.taps.clear()
  }

  /** Wipe everything, held included (full input reset). */
  reset(): void {
    this.taps.clear()
    this.held.clear()
  }
}
