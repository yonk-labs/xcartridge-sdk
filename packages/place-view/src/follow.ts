// The camera over the shoulder. It knows walls, tall furniture and tall vehicles, takes the shoulder with more room, stays under
// door frames, and never loses the one it follows: what still comes between the two is cut away.
import { groundAt, mapAt, TILE, walkable, type PlaceMap, type Region, type Spot } from '../../place-maps/src/places.js'
import type { Eye } from './view.js'

export type FollowOptions = {
  /** Up is more than 0. The camera moves less than the aim, so the ground stays in the picture. */
  pitch?: number
  /** How far behind, in small squares. */
  distance?: number
  /** Seconds since the last frame. */
  seconds?: number
  /** The angle of the lens. An upright phone needs more, about 76. */
  lens?: number
  /** How much lower the camera is, for somebody who kneels or lies. */
  low?: number
  /** How near it may come before it looks through the wall behind, 1.45. Over somebody who lies it can come to 0.5, so it stays in the room. */
  nearest?: number
}
const TALL = new Set(['stalagmite', 'stairsup', 'rack', 'bookcase', 'tank', 'wardrobe', 'shelf', 'mushrooms', 'arcade', 'fridge', 'cratestack', 'machine', 'cabinet', 'jukebox', 'pillar', 'van', 'semi', 'ambulance', 'firetruck'])
const LOW: number[] = [TILE.WATER, TILE.FENCE, TILE.COVER], NEAREST = 1.45
const mix = (a: number, b: number, t: number) => a + (b - a) * t, clamp = (v: number, low: number, high: number) => Math.max(low, Math.min(high, v))
// How far down and up it may see, and the lowest ceiling there is.
const FREE = Math.PI / 2, CEILING = 2.7

/** Says whether the camera would be in something at x, y. */
function solidIn(region: Region, at: Pick<Spot, 'door' | 'level'>): (x: number, y: number) => boolean {
  const map = mapAt(region, at), full = new Set<number>()
  const fill = (x0: number, y0: number, x1: number, y1: number) => { for (let y = Math.floor(y0); y < y1; y++) for (let x = Math.floor(x0); x < x1; x++) full.add(y * map.width + x) }
  map.tiles.forEach((row, y) => row.forEach((tile, x) => { if (!walkable(map, x, y) && !LOW.includes(tile)) full.add(y * map.width + x) }))
  if (at.door !== null) {
    for (const p of (map as PlaceMap).props) if (TALL.has(p.piece)) fill(p.x, p.y, p.x + p.w, p.y + p.h)
    // The way out never swings open. Whoever has just come in stands right before it, and it would hang between them and the camera.
    for (const e of (map as PlaceMap).exits) if (e.to === 'out') fill(e.x, e.y, e.x + 1, e.y + 1)
  }
  else for (const v of region.vehicles) if (TALL.has(v.name)) {
    const along = Math.abs(Math.cos(v.turn)) > 0.5, w = (along ? v.long : v.wide) / 2, h = (along ? v.wide : v.long) / 2
    fill(v.x - w, v.y - h, v.x + w, v.y + h)
  }
  return (x, y) => x <= 0 || y <= 0 || x >= map.width || y >= map.height || full.has(Math.floor(y) * map.width + Math.floor(x))
}

/** One camera for one view. `reset` is for a new map. With `still` it is the same map with something gone from it, and the camera stays where it is. */
export function makeFollow({ THREE, camera, renderer, look }: { THREE: any; camera: any; renderer: any; look: (eye: Eye) => void }) {
  const cam = { back: 3, side: 0.45, want: 0.45, top: 2.24, down: FREE, up: FREE, fresh: true }, cut = { normal: new THREE.Vector3(1, 0, 0), constant: 1e6 }
  let solid: ((x: number, y: number) => boolean) | null = null
  return {
    reset(still = false) { solid = null; if (still) return; cam.fresh = true; cam.down = cam.up = FREE; cut.constant = 1e6 },
    follow(region: Region, at: Pick<Spot, 'door' | 'level'>, who: { x: number; y: number; z?: number }, yaw: number, { pitch = 0, distance = 2.9, seconds = 1 / 60, lens = 62, low = 0, nearest = NEAREST }: FollowOptions = {}): Eye & { back: number } {
      // Always on once it is used and only moved: switching it on makes every material compile again, which would stop a fight.
      if (renderer.clippingPlanes[0] !== cut) renderer.clippingPlanes = [cut]
      const wall = solid ??= solidIn(region, at), map = mapAt(region, at), c = Math.cos(yaw), s = Math.sin(yaw), jump = cam.fresh, step = (rate: number) => jump ? 1 : Math.min(1, seconds * rate)
      // The right shoulder, unless the left one or the middle has clearly more room. It does not change its mind for a little.
      let beside = 0, room = 0, best = -1
      for (const side of [0.45, -0.45, 0]) {
        if (side && wall(who.x - s * side * 1.4, who.y + c * side * 1.4)) continue
        const ox = who.x - s * side, oy = who.y + c * side
        let r = 0
        while (r < distance && [-0.2, 0.2].every(o => !wall(ox - c * (r + 0.3) - s * o, oy - s * (r + 0.3) + c * o))) r += 0.1
        const worth = r + (side > 0 ? 0.3 : 0) + (side === cam.want ? 0.4 : 0)
        if (worth > best) { best = worth; beside = side; room = Math.max(r, Math.min(distance, nearest)) }
      }
      cam.want = beside
      // In at once, out slowly: a wall must not be between the two.
      cam.back = mix(cam.back, room, step(room < cam.back ? 26 : 4))
      cam.side = mix(cam.side, beside, step(7))
      // In a tight spot it rises and looks down, and sees wider.
      const tight = clamp((2.2 - cam.back) / 0.9, 0, 1), x = who.x - c * cam.back - s * cam.side, y = who.y - s * cam.back + c * cam.side
      // There is wall above a door, so with one near the camera or on the way it stays below the frame.
      const frame = (px: number, py: number) => map.tiles[Math.floor(py)]?.[Math.floor(px)] === TILE.DOOR
      let top = 2.24
      for (let i = -2; i < 10 && top > 2; i++) if ([-0.25, 0, 0.25].some(o => frame(mix(x, who.x, i / 10) - s * o, mix(y, who.y, i / 10) + c * o))) top = 1.76
      cam.top = mix(cam.top, top, step(top < cam.top ? 30 : 4))
      const z = clamp(1.74 + tight * 0.42 - Math.sin(clamp(pitch, -0.6, 0.22)) * cam.back - low, 0.35, at.door === null ? 99 : cam.top) + (who.z ?? 0), high = Math.max(z, groundAt(map, x, y) + 0.4) // not inside a hill
      // Three lines, to the middle and to both sides, in steps too small to jump over the corner of a wall.
      let hidden = false
      for (const o of [-0.22, 0, 0.22]) for (let i = 0; i < 24 && !hidden; i++) hidden = wall(mix(x, who.x - s * o, i / 24), mix(y, who.y + c * o, i / 24))
      // All that is behind the heels is cut away then, and indoors that is the floor and the ceiling too. So it sees no further down or up than they go.
      const left = hidden && at.door !== null, far = Math.max(0.1, cam.back - 0.24), tall = z - (who.z ?? 0)
      const down = left ? Math.atan2(tall, far) : FREE, up = left ? Math.atan2(CEILING - tall, far) : FREE
      cam.down = mix(cam.down, down, step(down < cam.down ? 26 : 4)); cam.up = mix(cam.up, up, step(up < cam.up ? 26 : 4))
      cam.fresh = false
      const half = Math.min((lens + tight * 14) * Math.PI / 360, (cam.down + cam.up) / 2)
      camera.fov = half * 360 / Math.PI
      const eye = { x, y, z: high, yaw, pitch: clamp(pitch - 0.1 - tight * 0.3, half - cam.down, cam.up - half) }
      look(eye)
      cut.normal.set(c, 0, s)
      cut.constant = hidden ? (0.24 - who.x * c - who.y * s) * (at.door === null ? 0.5 : 1) : 1e6
      return { ...eye, back: cam.back }
    },
  }
}
