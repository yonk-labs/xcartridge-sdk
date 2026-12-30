import { expect, test } from 'vitest'
import { TILE, makeRegion, mapAt } from '../../place-maps/src/places.js'
import { makeFollow } from './follow.js'

/** All the camera needs of three.js. */
const THREE = { Vector3: class { constructor(public x = 0, public y = 0, public z = 0) {} set(x: number, y: number, z: number) { Object.assign(this, { x, y, z }); return this } } }

// With a wall close behind the player, all that is behind their heels is cut away, the floor and the ceiling too. The picture must end before that.
test('the camera indoors never sees past the floor and the ceiling that are left', () => {
  const region = makeRegion({ era: 'nineties', size: 'small', seed: 7 }), door = region.doors.find(d => d.place)!, at = { door: door.id, level: 0 }, map = mapAt(region, at)
  let tight = 0
  for (const lens of [62, 76]) for (let y = 1; y < map.height - 1; y++) for (let x = 1; x < map.width - 1; x++) if (map.tiles[y][x] === TILE.FLOOR) for (const yaw of [0, 1.57, 3.14, 4.71]) {
    const camera = { fov: 0 }, renderer = { clippingPlanes: [] as any[] }, eyes: any[] = [], f = makeFollow({ THREE, camera, renderer, look: e => eyes.push(e) }), who = { x: x + 0.5, y: y + 0.5 }
    for (let i = 0; i < 90; i++) f.follow(region, at, who, yaw, { lens, seconds: 1 / 60, pitch: -0.3 })
    if (renderer.clippingPlanes[0].constant > 1e5) continue
    tight++
    const eye = eyes.at(-1), low = -eye.pitch + camera.fov / 2 * Math.PI / 180, floor = eye.z / Math.tan(low), heels = (who.x - eye.x) * Math.cos(yaw) + (who.y - eye.y) * Math.sin(yaw) - 0.24
    expect(floor, `${x},${y} yaw ${yaw} lens ${lens}`).toBeGreaterThan(heels - 0.03)
    const high = eye.pitch + camera.fov / 2 * Math.PI / 180
    if (high > 0) expect((2.7 - eye.z) / Math.tan(high), `${x},${y} yaw ${yaw} lens ${lens}, ceiling`).toBeGreaterThan(heels - 0.03)
    expect(camera.fov).toBeGreaterThan(55)
  }
  expect(tight).toBeGreaterThan(20)
})
