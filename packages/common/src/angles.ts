// Deterministic angle and trig helpers shared by fps-core, rts-core and vehicles.
// Same inputs give the same numbers in every browser: no Math.sin or Math.atan2,
// because JS engines round those differently across platforms.

const PI = Math.PI, TAU = PI * 2

/** Deterministic sine approximation accurate for cross-browser simulation replays. */
export function sine(a: number) {
  a -= TAU * Math.floor(a / TAU + 0.5)
  if (a > PI / 2) a = PI - a
  else if (a < -PI / 2) a = -PI - a
  const s = a * a
  return a * (1 + s * (-1 / 6 + s * (1 / 120 + s * (-1 / 5040 + s * (1 / 362880 - s / 39916800)))))
}

/** The step of length 1 in the direction of an angle. */
export const facing = (angle: number) => ({ x: sine(angle + PI / 2), y: sine(angle) })

/** The angle of a step, from -PI to PI. */
export function bearing(dx: number, dy: number) {
  if (!dx && !dy) return 0
  const ax = Math.abs(dx), ay = Math.abs(dy)
  let r = Math.min(ax, ay) / Math.max(ax, ay)
  // Halving the angle twice keeps the short series exact enough.
  for (let i = 0; i < 2; i++) r = r / (1 + Math.sqrt(1 + r * r))
  const s = r * r
  let a = 4 * r * (1 + s * (-1 / 3 + s * (1 / 5 + s * (-1 / 7 + s / 9))))
  if (ay > ax) a = PI / 2 - a
  if (dx < 0) a = PI - a
  return dy < 0 ? -a : a
}

/** The shortest turn from one angle to another, from -PI to PI. */
export const turnTo = (from: number, to: number) => { const d = to - from; return d - TAU * Math.floor(d / TAU + 0.5) }
