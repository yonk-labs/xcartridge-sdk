// Objectives: typed per-side scenario objectives with deadlines, a single deadline arbiter, and
// winReason strings for an after-action report.
//
// Two construction rules prevent common scenario bugs:
//
//   - A deadline applies to every hold, capture and count objective. Without that, a side that starts
//     out owning the target wins on turn 1. A byTurn objective cannot be met before its deadline,
//     whatever the board looks like. HOLD and CAPTURE are separate types: capture kinds compare
//     against an injected ownership baseline, so what a side owned at scenario start can never count
//     as "captured".
//   - At clock expiry the attacker's other win objectives take priority over the deadline objective,
//     so a defender's timeout win must be a role:'win' kind:'survive' objective. Guide objectives
//     steer AI scoring (weight) but can never decide a game, because resolveObjectives narrows to
//     role:'win' by type before it reads anything.
//
// This package does not know what a "tile" is. Every board read is injected through
// ObjectiveQueries: who owns a target, who owned it at scenario start, how many holdings a side has
// and how many of those were captured during play. It works for hex cities, 4X planets, victory
// point sites and anything else.
//
// byTurn semantics: for tile and count kinds, byTurn is the turn the objective is judged at. It reads
// false before the deadline and evaluates ownership at or after it. `survive` is met when the turn
// reaches byTurn. `captureHQ` and `eliminate` are immediate and ignore byTurn.

// Scenario objectives with deadlines and a single winner arbiter.
export type Side = number

export type ObjectiveKind =
  | 'holdTile'
  | 'captureTile'
  | 'holdCount'
  | 'captureCount'
  | 'captureHQ'
  | 'eliminate'
  | 'survive'

type ObjectiveBase<K> = {
  id: string
  side: Side
  kind: ObjectiveKind
  /** Target key for the tile kinds (city id, hex key, planet id). */
  target?: K
  /** Threshold for the count kinds (default 1). */
  n?: number
  /** Deadline turn. Tile/count kinds are judged AT this turn (false before
   *  it); survive is met when the turn reaches it. */
  byTurn?: number
  /**
   * AI-scoring weight. Independent of role: a weight-12 guide objective outranks a weight-4 win
   * objective in the AI's eyes, it just can never end the game.
   */
  weight: number
  /** Human label; becomes the winReason string when this objective decides a game. */
  label: string
}

/** A WIN objective can terminate the game; resolveObjectives reads only these. */
export type WinObjective<K = string> = ObjectiveBase<K> & { role: 'win' }
/** A GUIDE objective steers AI scoring and after-action review. It can never
 *  terminate a game — the arbiter excludes it by type, not by convention. */
export type GuideObjective<K = string> = ObjectiveBase<K> & { role: 'guide' }
export type Objective<K = string> = WinObjective<K> | GuideObjective<K>

/** Type guard — the arbiter's "guides excluded by type" mechanism. */
export const isWinObjective = <K>(o: Objective<K>): o is WinObjective<K> => o.role === 'win'

/** Injected board reads — the game supplies these; this package stays tile-agnostic. */
export type ObjectiveQueries<State, K = string> = {
  /** Current turn/round, in the same units the scenario's byTurn values use. */
  turnOf: (s: State) => number
  /** Who owns target `k` NOW — a Side, or null (neutral / unowned). */
  ownerOf: (s: State, target: K) => Side | null
  /**
   * Who owned target `k` at SCENARIO START (the baseline). Capture kinds count only targets whose
   * ownership changed to the objective's side after this baseline, so initial ownership is never a
   * capture.
   */
  initialOwnerOf: (s: State, target: K) => Side | null
  /** How many countable holdings (cities, planets, VP sites) `side` holds now. */
  holdingCount: (s: State, side: Side) => number
  /** How many of `side`'s CURRENT holdings it did not hold at start — i.e.
   *  actually captured during play. captureCount reads this, never holdingCount. */
  capturedCount: (s: State, side: Side) => number
  /** Does any side opposing `side` still field anything? eliminate inverts it. */
  hasOpposition: (s: State, side: Side) => boolean
  /** Does `side` currently hold an HQ/capital belonging to an opposing side? */
  holdsOpponentHq: (s: State, side: Side) => boolean
}

/** Pure read-only evaluator: true iff objective `o` is satisfied in state `s`.
 *  byTurn-gated kinds return false before their deadline BY CONSTRUCTION. */
export const objectiveMet = <State, K>(
  s: State,
  o: Objective<K>,
  q: ObjectiveQueries<State, K>,
): boolean => {
  // This gate runs first for the tile and count kinds: "hold this city by turn 39" must read false
  // on turn 1, even for the side that starts with it.
  const beforeDeadline = o.byTurn != null && q.turnOf(s) < o.byTurn
  switch (o.kind) {
    case 'eliminate':
      return !q.hasOpposition(s, o.side)
    case 'captureHQ':
      return q.holdsOpponentHq(s, o.side)
    case 'holdTile':
    case 'captureTile': {
      if (beforeDeadline) return false
      if (o.target == null) return false
      if (q.ownerOf(s, o.target) !== o.side) return false
      // Hold vs capture: what you started with, you never captured. A recaptured
      // own-start tile doesn't count either (its baseline owner IS this side).
      return o.kind === 'holdTile' || q.initialOwnerOf(s, o.target) !== o.side
    }
    case 'holdCount':
    case 'captureCount': {
      if (beforeDeadline) return false
      const n = o.n ?? 1
      return o.kind === 'holdCount'
        ? q.holdingCount(s, o.side) >= n
        : q.capturedCount(s, o.side) >= n
    }
    case 'survive':
      return q.turnOf(s) >= (o.byTurn ?? Infinity)
  }
}

/**
 * Every objective currently met, optionally for one side. Feeds AI scoring and after-action
 * review, including guide objectives, which the arbiter excludes but the AI must still see.
 */
export const metObjectives = <State, K>(
  s: State,
  objectives: readonly Objective<K>[],
  q: ObjectiveQueries<State, K>,
  side?: Side,
): Objective<K>[] =>
  objectives.filter((o) => (side == null || o.side === side) && objectiveMet(s, o, q))

/** OR semantics: a side wins if ANY of its win objectives is met. */
export const anyWin = <State, K>(
  s: State,
  objectives: readonly Objective<K>[],
  q: ObjectiveQueries<State, K>,
  side: Side,
): boolean => objectives.some((o) => o.side === side && isWinObjective(o) && objectiveMet(s, o, q))

export type Resolution = {
  winner: Side
  /** Report-ready string: the label of the win objective that decided the game. */
  winReason: string
}

export type ResolveCtx<State, K = string> = ObjectiveQueries<State, K> & {
  /** Every side in the game, in deterministic tie-break order. */
  sides: readonly Side[]
  /**
   * Whose turn it is. THE TIE RULE: when several sides meet win conditions on the same evaluation,
   * the ACTING side wins; among non-acting sides, the earliest in `sides` order wins.
   */
  actingSide: Side
  /** Scenario clock limit. At expiry the authored deadline objective arbitrates. */
  turnLimit?: number
}

/**
 * THE single deadline arbiter. Returns { winner, winReason } once any win objective decides the
 * game, else null. Guide objectives are excluded up front by type guard: they steer the AI, they
 * never end games.
 *
 * Clock-expiry rule (turnLimit reached): if a win objective's byTurn IS the clock (`survive` first,
 * then any kind), that deadline arbitrates. Opponents with any met win objective take the game in
 * tie order (the attacker's other wins beat the defender's deadline hold, so give defenders a
 * 'survive' win plus a hold guide). Otherwise the deadline's side wins if that objective is met,
 * else the first opponent in tie order wins. Without a deadline objective the normal win scan still
 * applies at and after expiry.
 */
export const resolveObjectives = <State, K>(
  s: State,
  objectives: readonly Objective<K>[],
  ctx: ResolveCtx<State, K>,
): Resolution | null => {
  const wins = objectives.filter(isWinObjective)
  const order = [ctx.actingSide, ...ctx.sides.filter((x) => x !== ctx.actingSide)]
  const decidedBy = (side: Side): WinObjective<K> | undefined =>
    wins.find((o) => o.side === side && objectiveMet(s, o, ctx))

  if (ctx.turnLimit != null && ctx.turnOf(s) >= ctx.turnLimit) {
    const deadline =
      wins.find((o) => o.kind === 'survive' && o.byTurn === ctx.turnLimit) ??
      wins.find((o) => o.byTurn === ctx.turnLimit)
    if (deadline) {
      for (const side of order) {
        if (side === deadline.side) continue
        const met = decidedBy(side)
        if (met) return { winner: side, winReason: met.label }
      }
      if (objectiveMet(s, deadline, ctx)) return { winner: deadline.side, winReason: deadline.label }
      const fallback = order.find((side) => side !== deadline.side)
      if (fallback != null) {
        return { winner: fallback, winReason: `clock expired — ${deadline.label} unmet` }
      }
      return null
    }
  }

  for (const side of order) {
    const met = decidedBy(side)
    if (met) return { winner: side, winReason: met.label }
  }
  return null
}
