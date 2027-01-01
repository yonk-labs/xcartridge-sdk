import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs'
import { join } from 'node:path'
import { expect, test } from 'vitest'
import { sdkCommand } from '../cli/main.js'
import { ERAS, PLACE_LOOKS } from '../places/index.js'
import { checkStyle } from '../places-view/index.js'
import { tmpTestDir } from './tmp-test-dir.js'

const root = process.cwd(), art = 'packages/place-view/art'
const all = (dir: string) => readdirSync(dir, { recursive: true, withFileTypes: true }).filter(f => f.isFile()).map(f => join(f.parentPath, f.name).slice(dir.length + 1).replaceAll('\\', '/')).sort()

test('the list of art names files that exist, for every era, and leaves nothing out', () => {
  const { shared, eras, looks, drawn } = JSON.parse(readFileSync(join(art, 'eras.json'), 'utf8')) as { shared: string[]; eras: Record<string, string[]>; looks: Record<string, string[]>; drawn: Record<string, Record<string, string[]>> }
  expect([Object.keys(eras).sort(), Object.keys(drawn.toon).sort(), Object.keys(looks).sort()]).toEqual([[...ERAS].sort(), [...ERAS].sort(), [...PLACE_LOOKS].sort()])
  const named = new Set([...shared, ...Object.values(eras).flat(), ...Object.values(looks).flat(), ...Object.values(drawn).flatMap(d => Object.values(d).flat())])
  for (const file of named) expect(existsSync(join(art, file)), file).toBe(true)
  // What High asks for follows from the names, so the command knows it. All eras with everything is the whole folder.
  const dir = join(tmpTestDir('xc-all-art-'), 'art')
  for (const era of ERAS) sdkCommand(['art', era, dir, ['high', 'comic', 'cel', 'toon', ...PLACE_LOOKS].join()], root)
  expect(all(art).filter(f => f !== 'eras.json')).toEqual(all(dir))
})

test('`maps` writes a page that has everything it links to, and never over a folder', () => {
  const dir = join(tmpTestDir('xc-maps-'), 'table')
  sdkCommand(['maps', dir], root)
  const page = readFileSync(join(dir, 'index.html'), 'utf8'), script = readFileSync(join(dir, 'maps.js'), 'utf8')
  for (const [, file] of [...page.matchAll(/(?:src|href)="\.\/([^"]+)"/g), ...script.matchAll(/from '\.\/([^']+)'/g)]) expect(existsSync(join(dir, file)), file).toBe(true)
  // Every id the script asks for is on the page.
  for (const [, id] of script.matchAll(/\$\('([\w-]+)'\)/g)) expect(page, id).toContain(`id="${id}"`)
  expect(all(join(dir, 'art')).length).toBeGreaterThan(80)
  expect(() => sdkCommand(['maps', dir], root)).toThrow('already exists')
})

test('a city sample asks for the art of every look it offers, and keeps no copy of that art itself', async () => {
  const starters = JSON.parse(readFileSync('sdk/starters.json', 'utf8')) as Record<string, { art?: Record<string, string> }>, city = Object.entries(starters).filter(([name, s]) => s.art && name.startsWith('city-'))
  expect(city.length).toBe(4)
  for (const [name, { art: asked }] of city) {
    const { STYLES } = await import(`../examples-${name}/data.js`) as { STYLES: Record<string, [string, { art?: string }]> }
    for (const [label, style] of Object.values(STYLES)) {
      expect(checkStyle(style as never, { looks: PLACE_LOOKS }), name + label).toBe(style)
      for (const [era, more] of Object.entries(asked!)) if (style.art && style.art !== era) expect(more.split(','), `${name} ${era}`).toContain(style.art)
    }
    // Bodies of its own may be there. Places and people are copied from the SDK.
    if (existsSync(`sdk/examples-${name}/art`)) expect(readdirSync(`sdk/examples-${name}/art`).filter(f => f !== 'people'), name).toEqual([])
  }
})

test('`art` copies one era, which is a part of the whole', () => {
  const dir = join(tmpTestDir('xc-art-'), 'art'), done = sdkCommand(['art', 'west', dir], root) as { files: number; bytes: number }
  expect(all(dir).length).toBe(done.files)
  expect(done.bytes).toBeLessThan(all(art).reduce((sum, f) => sum + statSync(join(art, f)).size, 0) * 0.8)
  const icy = sdkCommand(['art', 'west', dir + '2', 'ice'], root) as { files: number }
  expect([icy.files > done.files, existsSync(join(dir + '2', 'library/ice/color.jpg')), existsSync(join(dir, 'library/ice/color.jpg'))]).toEqual([true, true, false])
  sdkCommand(['art', 'west', dir + '4', 'snow'], root)
  expect(['library/snow', 'library/ice'].map(f => existsSync(join(dir + '4', f, 'color.jpg')))).toEqual([true, true])
  // High comes with relief and full models, lush with grass only, and a drawn style with its drawings. What cel and toon lack is the comic's.
  sdkCommand(['art', 'west', dir + '5', 'high'], root); sdkCommand(['art', 'west', dir + '6', 'lush'], root); for (const [n, art] of [['7', 'comic'], ['8', 'cel'], ['9', 'toon']]) sdkCommand(['art', 'west', dir + n, art], root)
  expect(['5', '6', '7', '8', '9', ''].map(n => ['textures/dirt/normal.jpg', 'models/stagecoach.glb', 'textures/foliage/rough.jpg', 'comic/comic.json', 'cel/cel.json', 'toon/toon.json', 'textures/c_dirt/color.jpg', 'textures/e_planks/color.jpg', 'textures/t_planks/color.jpg'].map(f => +existsSync(join(dir + n, f))).join(''))).toEqual(['111000000', '001000000', '000100100', '000010110', '000001101', '000000000'])
  expect(() => sdkCommand(['art', 'west', dir + '3', 'cheese'], root)).toThrow('No look, surface or style called cheese')
  expect(() => sdkCommand(['art', 'space', dir], root)).toThrow('Choose an era from')
})
