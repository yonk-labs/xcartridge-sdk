// Plays sprite sheets of people, on a 2D canvas or standing in a three.js scene. The people page and `sprite-maker` make the sheets.
import { Sprites as PlainSprites, makeBillboard } from './player.js'

/** What `sprites.json` holds. Every picture is `[image, x, y, width, height, left, top]`, and `left, top` is its corner seen from the feet. */
export type SpriteData = {
  height: number; pixelsPerMetre: number; tilt: number; images: string[]; directions: string[]; mirror?: Record<string, string>
  moves: Record<string, { label: string; seconds: number; fps: number; loop: boolean; /** Seconds into the move when a blow or a shot lands. */ strike?: number | number[]; frames: Record<string, number[][]>; [more: string]: unknown }>
}
/** What a sprite tells: a `strike` when a blow or a shot of its move lands, and `finished` when a move that does not repeat is over.
 *  `time` is in seconds into `move`. It says nothing about where: your rules know who stands where. */
export type SpriteEvent = { type: 'strike' | 'finished'; actor: SpriteActor; move: string; time: number }
export type SpriteListener = (event: SpriteEvent) => void
export type SpritePicture = { image: any; page: number; x: number; y: number; w: number; h: number; left: number; top: number; flip: boolean }
/** Somebody made of pictures. */
export type SpriteActor = {
  readonly move: string; readonly direction: string; readonly done: boolean; time: number
  /** Starts a move, or goes on with it. A move that does not repeat stays on its last picture, or goes on with `then`. */
  play(move: string, how?: { then?: string | null; speed?: number; again?: boolean }): SpriteActor
  update(seconds: number): void
  /** Only time that goes forward tells anything, and a long step tells every strike it passed. */
  addEventListener(type: SpriteEvent['type'], listener: SpriteListener): void
  removeEventListener(type: SpriteEvent['type'], listener: SpriteListener): void
  /** The way they go on the screen, y down. Or in degrees: 0 faces us, 90 is to the right. */
  face(x: number, y: number): SpriteActor; turn(degrees: number): SpriteActor
  readonly picture: SpritePicture
  /** x and y are where the feet are. */
  draw(pen: CanvasRenderingContext2D, x: number, y: number, scale?: number): SpriteActor
}
/** The pictures of one person, for everybody who looks like them. */
export type SpriteSet = { readonly data: SpriteData; readonly images: any[]; spawn(move?: string): SpriteActor }
/** Loads sprite sheets. Then `spawn` gives somebody who plays them. */
export const Sprites = PlainSprites as unknown as {
  load(url: string): Promise<SpriteSet>
  /** Straight from `makeSheets`, with no files. */
  of(sheets: { data: SpriteData; images: Record<string, any> }): SpriteSet
  new(data: SpriteData, images: any[]): SpriteSet
}

/** Somebody made of pictures in a 3D scene, with the same position and heading as a 3D person. Two triangles and a round shadow each. */
export type Billboard = {
  position: any; rotation: any; readonly move: string; readonly done: boolean
  play(move: string, how?: { then?: string | null; speed?: number; again?: boolean }): Billboard
  update(seconds: number, camera: any): void
  /** The events of its actor. Listen here or on `actor`, not both, or one blow counts twice. */
  addEventListener(type: SpriteEvent['type'], listener: SpriteListener): void
  removeEventListener(type: SpriteEvent['type'], listener: SpriteListener): void
  dispose(): void; [more: string]: any
}
/** Many of them at once: the whole crowd takes about one draw call for each picture of a sheet, and one for all shadows. For a few, or for some that are mostly out of view, use them one by one. */
export type BillboardCrowd = {
  /** Somebody new in the crowd. Move and turn them as any other, but do not call their `update`, and keep them in the crowd. `dispose` takes them out. */
  spawn(sprites: SpriteSet, move?: string, how?: { shadow?: boolean }): Billboard
  /** Once each frame, for everybody. */
  update(seconds: number, camera: any): void
  dispose(): void; [more: string]: any
}
const made = new WeakMap<object, any>()
function classes(THREE: any) {
  if (!made.has(THREE)) made.set(THREE, makeBillboard({ THREE, player: { Sprites: PlainSprites } }))
  return made.get(THREE)
}
/** Gives the class that stands sprites up in a three.js scene: `new Billboard(sprites, 'walk')`. `Billboard.free(sprites)` lets go of the pictures. */
export function billboards(THREE: any) {
  return classes(THREE).Billboard as { new(sprites: SpriteSet, move?: string, how?: { shadow?: boolean }): Billboard; free(sprites: SpriteSet): void }
}
/** A crowd of sprites for a three.js scene: `scene.add(crowd)`, then `crowd.spawn(sprites, 'walk')` for each. */
export const billboardCrowd = (THREE: any): BillboardCrowd => new (classes(THREE).BillboardBatch)()
