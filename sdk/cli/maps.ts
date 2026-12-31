import { copyFileSync, cpSync, existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs'
import { basename, dirname, join, resolve } from 'node:path'
import { sdkBundle, sdkHeader } from './components.js'
import { writeInto } from './write.js'
import { artOf, checkStyle, ROOM_SURFACES, STYLES, TOWN_SURFACES } from '../../packages/place-view/src/style.js'

type EraArt = { shared: string[]; eras: Record<string, string[]>; looks: Record<string, string[]>; drawn: Record<string, Record<string, string[]>> }
const source = (sdk: string) => join(sdk, '../packages/place-view/art')
const listOf = (sdk: string): EraArt => JSON.parse(readFileSync(join(source(sdk), 'eras.json'), 'utf8'))
function copy(from: string, to: string, files: string[]) {
  for (const file of files) { mkdirSync(dirname(join(to, file)), { recursive: true }); copyFileSync(join(from, file), join(to, file)) }
}

/** Writes the map table into a new folder: a page to look at towns, walk in them, and copy the code. */
export const writeMaps = (sdk: string, folder: string) => page(sdk, folder, 'maps', ['index.html', 'maps.js'], source(sdk), ['places', 'places-view', 'input'])
/** Writes the people page into a new folder: everybody in the library, their moves, and sprite sheets to save. */
export const writePeoplePage = (sdk: string, folder: string) => page(sdk, folder, 'people-page', ['index.html', 'people.js'], join(sdk, '../packages/people/art'), ['people', 'people-mainstreet', 'people-fire', 'sprites', 'sprite-maker'])
export function page(sdk: string, folder: string, from: string, own: string[], art: string, modules: string[]) {
  const target = resolve(folder)
  if (existsSync(target)) throw Error('Folder already exists: ' + target)
  mkdirSync(target, { recursive: true })
  copy(join(sdk, from), target, own); copy(join(sdk, 'maps'), target, ['style.css'])
  copy(join(sdk, 'examples-city-fps'), target, ['three.js', 'three.LICENSE.txt'])
  cpSync(art, join(target, 'art'), { recursive: true, filter: file => basename(file) !== 'eras.json' })
  writeFileSync(join(target, 'sdk.js'), sdkHeader(sdk, modules) + sdkBundle(sdk, modules))
  return { target, files: readdirSync(target, { recursive: true, withFileTypes: true }).filter(f => f.isFile()).length, next: `Serve ${target} with any web server and open it` }
}

/** Copies what one era needs to be drawn into a game, so the game carries no other era. `wanted` adds looks, surfaces and
 *  styles, such as 'ice,snow'. A name that ends in .json is a file with a style of your own. `high` adds what `quality: 'high'`
 *  asks for and `lush` the grass and flowers alone. */
export function writeArt(sdk: string, era: string, folder: string, wanted = '') {
  return { era, ...writeInto(folder, artFiles(sdk, era, wanted)) }
}
/** The same files with what is in them, for a new game that is written in one go. */
export const artFiles = (sdk: string, era: string, wanted = '') => artList(sdk, era, wanted).map(file => [file, readFileSync(join(source(sdk), file))] as const)
function artList(sdk: string, era: string, wanted: string) {
  const { shared, eras, looks, drawn } = listOf(sdk), has = (file: string) => existsSync(join(source(sdk), file)), asked = wanted.split(',').filter(Boolean)
  const high = asked.includes('high'), lush = high || asked.includes('lush'), extra = asked.filter(name => name !== 'high' && name !== 'lush')
  if (!Object.hasOwn(eras, era)) throw Error('Choose an era from ' + Object.keys(eras).join(', '))
  const surface = (name: string) => ROOM_SURFACES.includes(name) ? ['color', 'glow'].map(f => `library/${name}/${f}.jpg`).filter(has) : [`textures/${name}/color.jpg`]
  const need = extra.flatMap(name => {
    const style = name.endsWith('.json') ? checkStyle(JSON.parse(readFileSync(name, 'utf8'))) : Object.hasOwn(STYLES, name) ? STYLES[name] : null
    const parts = style ? artOf(style) : { looks: [], surfaces: [] }, all = [...ROOM_SURFACES, ...TOWN_SURFACES]
    if (!style && !Object.hasOwn(looks, name) && !all.includes(name)) throw Error(`No look, surface or style called ${name}. Looks: ${Object.keys(looks).join(', ')}. Styles: ${Object.keys(STYLES).join(', ')}. Also: high, lush`)
    return [...(style?.art ? drawn[style.art][era] : []), ...[name, ...parts.looks].flatMap(n => Object.hasOwn(looks, n) ? looks[n] : []), ...[name, ...parts.surfaces].filter(n => all.includes(n)).flatMap(surface)]
  })
  const maps = (file: string) => ['normal', 'rough', 'orm'].map(f => file.replace(/color\.jpg$/, f + '.jpg')).filter(f => f !== file && has(f))
  const plain = [...shared, ...eras[era], ...need, ...(lush ? ['textures/foliage/color.jpg'] : [])]
  return [...new Set([...plain, ...(high ? plain.flatMap(f => f.startsWith('models/low/') ? f.replace('low/', '') : maps(f)) : lush ? maps('textures/foliage/color.jpg') : []), 'SOURCES.txt', 'LICENSE.txt'])]
}
