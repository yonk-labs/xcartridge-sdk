// Plays sprite sheets of people, on a 2D canvas or standing in a three.js scene. The people page and `sprite-maker` make the sheets.
import { Sprites as PlainSprites, makeBillboard } from './player.js'

/** What `sprites.json` holds. Every picture is `[image, x, y, width, height, left, top]`, and `left, top` is its corner seen from the feet. */
export type SpriteData = {
  height: number; pixelsPerMetre: number; tilt: number; images: string[]; directions: string[]; mirror?: Record<string, string>
  moves: Record<string, { label: string; seconds: number; fps: number; loop: boolean; frames: Record<string, number[][]>; [more: string]: unknown }>
}
export type SpritePicture = { image: any; page: number; x: number; y: number; w: number; h: number; left: number; top: number; flip: boolean }
/** Somebody made of pictures. */
export type SpriteActor = {
  readonly move: string; readonly direction: string; readonly done: boolean; time: number
  /** Starts a move, or goes on with it. A move that does not repeat stays on its last picture, or goes on with `then`. */
  play(move: string, how?: { then?: string | null; speed?: number; again?: boolean }): SpriteActor
  update(seconds: number): void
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
  dispose(): void; [more: string]: any
}
const made = new WeakMap<object, unknown>()
/** Gives the class that stands sprites up in a three.js scene: `new Billboard(sprites, 'walk')`. `Billboard.free(sprites)` lets go of the pictures. */
export function billboards(THREE: any) {
  if (!made.has(THREE)) made.set(THREE, makeBillboard({ THREE, player: { Sprites: PlainSprites } }))
  return made.get(THREE) as { new(sprites: SpriteSet, move?: string, how?: { shadow?: boolean }): Billboard; free(sprites: SpriteSet): void }
}
