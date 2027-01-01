export * from '../../packages/place-maps/src/places.js'
export * from '../../packages/place-maps/src/jobs.js'

import type { Door } from '../../packages/place-maps/src/places.js'

/** Is the entrance behind the player? Use the door tile, since the activation spot
 *  can be right under the player's feet. Yaw is in radians from the positive x axis. */
export function doorBehind(door: Door, player: { x: number; y: number; yaw: number }) {
  if (door.hatch) return false
  const x = 2 * door.tile[0] + 1 - player.x, y = 2 * door.tile[1] + 1 - player.y
  return x * Math.cos(player.yaw) + y * Math.sin(player.yaw) < -0.01
}
