// Makes sprite sheets from people, in the browser. A page for making art uses this. A game only needs `sprites`.
import type { People, PeopleNoir, PeopleStyle, Want, Who } from './people.js'
import type { SpriteData } from './sprites.js'
import { makeSheets as maker } from './sheets.js'

export type SheetOptions = {
  /** Names of the library's moves. idle, walk and attack unless you say more. */
  moves?: string[]
  directions?: 8 | 4 | 2 | 1
  /** How many pixels tall a grown-up of 1.8 m is, 16 to 512. Everybody is drawn to that scale, so a child comes out smaller. */
  height?: number
  /** How far the camera looks down, in degrees: 0 from the side, 30 for most games seen from above, 55 steep. */
  tilt?: number
  /** Degrees that left and right are turned towards us, for a side-scroller. */
  toward?: number
  /** Leaves out the left-hand directions. The player draws the right-hand ones flipped. */
  mirror?: boolean
  fps?: number
  /** The most pictures one move may have. */
  most?: number
  shadow?: boolean
  /** The flash and the smoke of a gun go in the pictures. Without it your game draws them, at the `strike` of the move. */
  flash?: boolean
  /** `packed` fits them on as few images as it can. `grid` makes one image a move and one row a direction, with cells all alike. */
  layout?: 'packed' | 'grid'
  type?: 'png' | 'webp'
  style?: PeopleStyle
  noir?: PeopleNoir | null
}
export type Sheets = {
  images: Record<string, HTMLCanvasElement>; data: SpriteData
  /** Pictures that did not fit. Always empty, or something is wrong. */
  cut: string[]
  /** `move/direction` whose pictures are on more than one image. The players cope. A list for another engine must load every image. */
  split: string[]
}
const makers = new WeakMap<object, any>(), of = (people: People) => { let m = makers.get(people); if (!m) makers.set(people, m = maker(people.kit)); return m }

/** Draws somebody from every side. The moves must be in the art folder: `people-art` copies the ones you name. */
export async function makeSheets(people: People, want: Want | Who, { style, noir, flash = false, ...options }: SheetOptions = {}): Promise<Sheets> {
  const figure = await people.figure(want, style, noir)
  try { return await of(people).sheets(people.kit.renderer, figure, { ...options, vfx: flash }) } finally { figure.dispose() }
}
/** One zip: the images, `sprites.json`, lists for Phaser and PixiJS, and how to use them. `more` adds files, as text or bytes. */
export const zipSheets = (people: People, sheets: Sheets, more: Record<string, Uint8Array> = {}): Promise<Blob> => of(people).pack(sheets, more)
export { packPictures, photoBooth, type Area, type Packed, type Picture } from './booth.js'
