import { readFileSync, readdirSync } from 'node:fs'
import { join } from 'node:path'
import { writeInto } from './write.js'

const source = (sdk: string) => join(sdk, 'rpg-ui/icons')
/** The item icons a game names, or all of them. */
export function iconFiles(sdk: string, wanted = ''): (readonly [string, Buffer])[] {
  const all = readdirSync(source(sdk)).filter(f => f.endsWith('.webp')).map(f => f.slice(0, -5)), names = wanted.split(',').filter(Boolean), lost = names.find(n => !all.includes(n))
  if (lost) throw Error(`No icon is called ${lost}. There are ${all.join(', ')}`)
  return (names.length ? names : all).map(n => [n + '.webp', readFileSync(join(source(sdk), n + '.webp'))] as const)
}
/** Copies them into a game. */
export function writeIcons(sdk: string, folder: string, wanted = '') {
  const files = iconFiles(sdk, wanted), { target, bytes } = writeInto(folder, files)
  return { target, icons: files.map(([f]) => f.slice(0, -5)), bytes }
}
