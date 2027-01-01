// The little sums that the rules of vehicles and of aircraft share. Nothing here rounds differently from browser to browser.
import { facing } from '../../common/src/angles.js'

export const clamp = (v: number, low: number, high: number) => Math.min(high, Math.max(low, v)), num = (v: number | undefined) => Number.isFinite(v) ? v as number : 0
export const length = (x: number, y: number) => Math.sqrt(x * x + y * y)
/** How much of the way something eases in `dt`, whatever the length of a step. */
export const ease = (rate: number, dt: number) => { const x = rate * dt; return 1 - 1 / (1 + x + x * x / 2 + x * x * x / 6) }
/** How something lies: nose up, leaning to the right, and where it heads. */
type Lies = { tilt: number; roll: number; yaw: number }
type Three = [number, number, number]
/** From its own axes, right, up and ahead, to the map: x, y and z. */
export function outOf(v: Lies, right: number, up: number, ahead: number): Three {
  const t = facing(v.tilt), r = facing(v.roll), way = facing(v.yaw), side = right * r.x + up * r.y, high = up * r.x - right * r.y, on = ahead * t.x - high * t.y
  return [on * way.x - side * way.y, on * way.y + side * way.x, high * t.x + ahead * t.y]
}
/** And back: from the map to its own right, up and ahead. */
export function into(v: Lies, dx: number, dy: number, dz: number): Three {
  const t = facing(v.tilt), r = facing(v.roll), way = facing(v.yaw), on = dx * way.x + dy * way.y, side = dy * way.x - dx * way.y, high = dz * t.x - on * t.y
  return [side * r.x - high * r.y, side * r.y + high * r.x, on * t.x + dz * t.y]
}
