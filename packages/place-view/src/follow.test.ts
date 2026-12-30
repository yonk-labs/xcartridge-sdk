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

test('over somebody low the camera is lower, over somebody who lies it is nearer, and neither shows what is cut away', () => {
  const region = makeRegion({ era: 'nineties', size: 'small', seed: 7 }), door = region.doors.find(d => d.place)!, at = { door: door.id, level: 0 }, map = mapAt(region, at)
  const see = (who: { x: number; y: number }, yaw: number, more: object) => {
    const camera = { fov: 0 }, renderer = { clippingPlanes: [] as any[] }, f = makeFollow({ THREE, camera, renderer, look: () => {} })
    let eye: any; for (let i = 0; i < 90; i++) eye = f.follow(region, at, who, yaw, { lens: 76, seconds: 1 / 60, ...more })
    const cut = renderer.clippingPlanes[0].constant < 1e5, heels = (who.x - eye.x) * Math.cos(yaw) + (who.y - eye.y) * Math.sin(yaw) - 0.24
    if (cut) expect(eye.z / Math.tan(-eye.pitch + camera.fov / 2 * Math.PI / 180), `${who.x},${who.y} yaw ${yaw}`).toBeGreaterThan(heels - 0.03)
    return { z: eye.z, cut }
  }
  let kneeling = 0, lying = 0, lower = 0
  for (let y = 1; y < map.height - 1; y++) for (let x = 1; x < map.width - 1; x++) if (map.tiles[y][x] === TILE.FLOOR) for (const yaw of [0, 0.8, 1.57, 2.4, 3.14, 4.71]) {
    const who = { x: x + 0.5, y: y + 0.5 }, drop = see(who, yaw, {}).z - see(who, yaw, { low: 0.4 }).z
    // By as much as was asked, but where a door frame or the ceiling already keeps it down.
    expect(drop).toBeGreaterThan(-1e-9); lower += +(Math.abs(drop - 0.4) < 1e-6)
    kneeling += +see(who, yaw, { low: 0.4 }).cut; lying += +see(who, yaw, { low: 0.8, nearest: 0.5 }).cut
  }
  expect(lower).toBeGreaterThan(100); expect(lying).toBeGreaterThan(0); expect(lying).toBeLessThan(kneeling / 3)
})
