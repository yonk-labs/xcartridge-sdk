import type { Player } from './types.js'
export type ScoutingReport = { playerId: string; rating: number; potential: number; uncertainty: number; observations: number }

/** The engine knows truth; UI and CPU consume their own club's reports. Accuracy
 * represents investment, observations represent visits. Errors are bounded and
 * injected RNG is the only randomness. A report is a retained observation, not a
 * getter that rerolls every time the screen is opened. */
export function scoutPlayer(player: Player, rng: () => number, options: { accuracy: number; maxError?: number; prior?: ScoutingReport }): ScoutingReport {
  const { accuracy, prior, maxError = 20 } = options
  if (!Number.isFinite(accuracy) || accuracy < 0 || accuracy > 1 || !Number.isFinite(maxError) || maxError < 0 || !Number.isFinite(player.rating) || !Number.isFinite(player.potential)) throw new Error('Invalid scouting parameters')
  if (prior && (prior.playerId !== player.id || !Number.isSafeInteger(prior.observations) || prior.observations < 1)) throw new Error('Invalid prior scouting report')
  const observations = (prior?.observations ?? 0) + 1
  const uncertainty = maxError * (1 - accuracy) / Math.sqrt(observations)
  const estimate = (truth: number) => Math.max(0, Math.min(100, Math.round(truth + (rng() * 2 - 1) * uncertainty)))
  return { playerId: player.id, rating: estimate(player.rating), potential: estimate(player.potential), uncertainty, observations }
}
