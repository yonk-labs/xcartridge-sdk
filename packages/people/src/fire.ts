// A stream of fire, such as a dragon's breath or a flamethrower. three.js is handed in, never imported.
import { makeFire } from './flames.js'

type Point = { x: number; y: number; z: number }
/** Fire in a scene, in one draw call however much of it there is. It lights nothing and hits nothing: your rules do that. */
export type Fire = {
  /** Adds flames for this frame. They start at `from` and go along `way`, whose length is 1. `speed` and `size` are in units of your scene, and
   *  `life` is in seconds. Without a call the fire burns out. */
  blow(from: Point, way: Point, seconds: number, how?: { speed?: number; size?: number; life?: number; /** Flames in a second. */ rate?: number; /** How far they spread. */ wide?: number }): Fire
  /** Call this every frame. */
  update(seconds: number): Fire
  clear(): Fire; dispose(): void; visible: boolean; [more: string]: any
}
export type FireLook = {
  /** Flames with hard edges and an ink line, for people drawn as `comic`, `toon` or in noir. */
  flat?: boolean
  colour?: string; /** Hot, middle and cool, instead of three shades of `colour`. */ colours?: [string, string, string]; ink?: string
  /** How high the floor is. Flames spread over it. */
  ground?: number
}
const made = new WeakMap<object, unknown>()
/** Gives the class for fire: `const Fire = flames(THREE), fire = new Fire()`, then `scene.add(fire)`. */
export function flames(THREE: any) {
  if (!made.has(THREE)) made.set(THREE, makeFire({ THREE }))
  return made.get(THREE) as { new(look?: FireLook): Fire }
}
