export type Injury = { kind: string; gamesRemaining: number; severity: number }
export type PlayerHealth = { condition: number; injury: Injury | null }
const nonnegative = (n: number) => Number.isFinite(n) && n >= 0
function validate(health: PlayerHealth) {
  if (!nonnegative(health.condition) || health.condition > 100 || health.injury && (!health.injury.kind || !Number.isSafeInteger(health.injury.gamesRemaining) || health.injury.gamesRemaining < 1 || !nonnegative(health.injury.severity) || health.injury.severity > 1)) throw new Error('Invalid player health')
}
/** Returns an uninjured player's health at the given condition. */
export function createHealth(condition = 100): PlayerHealth {
  const health = { condition, injury: null }
  validate(health); return health
}
/** Returns health with condition reduced by the minutes played. */
export function applyWorkload(health: PlayerHealth, minutes: number, options: { fatiguePerMinute?: number } = {}): PlayerHealth {
  validate(health)
  const fatigue = options.fatiguePerMinute ?? 0.25
  if (!nonnegative(minutes) || !nonnegative(fatigue)) throw new Error('Invalid workload')
  return { condition: Math.max(0, health.condition - minutes * fatigue), injury: health.injury ? { ...health.injury } : null }
}
/** Returns health with the given injury set. */
export function injurePlayer(health: PlayerHealth, injury: Injury): PlayerHealth {
  validate(health)
  const next = { condition: health.condition, injury: { ...injury } }
  validate(next); return next
}
/** Offdays recover condition. Only actual missed fixtures advance games-missed
 * injury duration. Call once per world command, for human and CPU alike. */
export function advanceHealth(health: PlayerHealth, options: { restDays: number; gamesMissed: number; recoveryPerDay?: number }): PlayerHealth {
  validate(health)
  const recovery = options.recoveryPerDay ?? 10
  if (![options.restDays, options.gamesMissed].every(n => Number.isSafeInteger(n) && n >= 0) || !nonnegative(recovery)) throw new Error('Invalid health recovery')
  const remaining = (health.injury?.gamesRemaining ?? 0) - options.gamesMissed
  return { condition: Math.min(100, health.condition + options.restDays * recovery), injury: health.injury && remaining > 0 ? { ...health.injury, gamesRemaining: remaining } : null }
}
/** Injury makes a member unavailable; fatigue is a bounded performance factor. */
export function healthFactor(health: PlayerHealth, floor = 0.7): number {
  validate(health)
  if (!nonnegative(floor) || floor > 1) throw new Error('Invalid health factor floor')
  return health.injury ? 0 : floor + (1 - floor) * health.condition / 100
}
