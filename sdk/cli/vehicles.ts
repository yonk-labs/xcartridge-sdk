import { existsSync, readFileSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { page } from './maps.js'
import { isOurs, writeInto } from './write.js'

const source = (sdk: string) => join(sdk, '../packages/vehicles/art'), LIST = 'vehicles.json'

/** Copies vehicles into a game, whole and as a wreck, at the levels for Low and for Medium and High. `t72:ultra` brings the finest shape of that
 *  one too, and `ultra` of all. A second run adds to what the first one brought. */
export function writeVehicles(sdk: string, folder: string, wanted: string) {
  const target = resolve(folder), had = isOurs(target, readFileSync(join(source(sdk), 'SOURCES.txt'))) && existsSync(join(target, LIST)) ? JSON.parse(readFileSync(join(target, LIST), 'utf8')) : {}, files = vehicleFiles(sdk, wanted, had)
  return { vehicles: Object.keys(JSON.parse(String(files[0]![1]))), ...writeInto(folder, files) }
}
/** The files of those vehicles, the list first. `had` is the list a folder has already. */
export function vehicleFiles(sdk: string, wanted: string, had: Record<string, string[]> = {}, lowOnly = false): (readonly [string, string | Buffer])[] {
  const from = source(sdk), all: Record<string, string[]> = JSON.parse(readFileSync(join(from, LIST), 'utf8')), kinds = Object.keys(all), names = wanted.split(',').filter(Boolean)
  const asked = names.filter(n => n !== 'ultra').map(n => n.split(':')), odd = asked.find(([n, much, more]) => !kinds.includes(n) || (much ?? 'ultra') !== 'ultra' || more !== undefined)
  if (odd) throw Error(`There is no ${odd.join(':')}. Choose from ${kinds.join(', ')}. ${kinds[0]}:ultra brings the finest shape as well`)
  if (!asked.length) throw Error('Name the vehicles you want: ' + kinds.join(', '))
  const fine = (n: string) => names.includes('ultra') && asked.some(([a]) => a === n) || names.includes(n + ':ultra') || had[n]?.includes('high')
  const list = Object.fromEntries(kinds.filter(n => had[n] || asked.some(([a]) => a === n)).map(n => [n, lowOnly ? ['low'] : fine(n) ? all[n] : all[n].filter(q => q !== 'high')]))
  const files = [...Object.entries(list).flatMap(([n, levels]) => levels.flatMap(q => ['whole', 'wreck'].map(s => `${n}-${s}.${q}.glb`))), 'flat.js', 'SOURCES.txt', 'LICENSE.txt']
  return [[LIST, JSON.stringify(list)], ...files.map(f => [f, readFileSync(join(from, f))] as const)]
}

/** Writes the vehicles page into a new folder: drive each of them, and take the code with you. */
export const writeVehiclesPage = (sdk: string, folder: string) => page(sdk, folder, 'vehicles-page', ['index.html', 'vehicles.js'], source(sdk), ['vehicles', 'vehicles-view'])
