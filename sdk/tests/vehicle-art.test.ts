// What `vehicle-art` copies: the vehicles a game asks for, and nothing else.
import { existsSync, mkdirSync, readFileSync, readdirSync, statSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { expect, test } from 'vitest'
import { VEHICLES } from '../../packages/vehicles/src/vehicles.js'
import { writeVehicles } from '../cli/vehicles.js'
import { tmpTestDir } from './tmp-test-dir.js'

const list = (dir: string) => JSON.parse(readFileSync(join(dir, 'vehicles.json'), 'utf8')), models = (dir: string) => readdirSync(dir).filter(f => f.endsWith('.glb')).sort()

test('a vehicle comes whole and as a wreck, at two levels, with its licence', () => {
  const dir = tmpTestDir('sdk-vehicles-'), { files, bytes } = writeVehicles('sdk', dir, 'sherman')
  expect(models(dir)).toEqual(['sherman-whole.low.glb', 'sherman-whole.mid.glb', 'sherman-wreck.low.glb', 'sherman-wreck.mid.glb']); expect(list(dir)).toEqual({ sherman: ['low', 'mid'] })
  for (const f of ['flat.js', 'SOURCES.txt', 'LICENSE.txt']) expect(existsSync(join(dir, f))).toBe(true)
  expect(files).toBe(8); expect(bytes).toBeLessThan(1.4e6)
})
test('the finest shape comes for one by name, and a second run adds and keeps', () => {
  const dir = tmpTestDir('sdk-vehicles-more-'); writeVehicles('sdk', dir, 't72:ultra'); expect(writeVehicles('sdk', dir, 'humvee,bmp2').vehicles).toEqual(['t72', 'bmp2', 'humvee'])
  expect(list(dir)).toEqual({ t72: ['low', 'mid', 'high'], bmp2: ['low', 'mid'], humvee: ['low', 'mid'] }); expect(models(dir).length).toBe(14)
  writeVehicles('sdk', dir, 'humvee,ultra'); expect(list(dir)).toEqual({ t72: ['low', 'mid', 'high'], bmp2: ['low', 'mid'], humvee: ['low', 'mid', 'high'] })
})
test('it says which names there are, and never writes over a file of the game', () => {
  const dir = tmpTestDir('sdk-vehicles-own-')
  for (const odd of ['tiger', 't72:high', 't72:ultra:x', 'constructor']) expect(() => writeVehicles('sdk', dir, odd)).toThrow('Choose from sherman, panther, t72, m1a1, bradley, bmp2, humvee')
  for (const none of ['', 'ultra']) expect(() => writeVehicles('sdk', dir, none)).toThrow('Name the vehicles you want')
  mkdirSync(dir, { recursive: true }); writeFileSync(join(dir, 'vehicles.json'), '{"mine":1}'); expect(() => writeVehicles('sdk', dir, 't72')).toThrow('not from this command'); expect(readdirSync(dir)).toEqual(['vehicles.json'])
})
test('every vehicle of the rules has its files, and they stay light', () => {
  const art = 'packages/vehicles/art', all = list(art); expect(Object.keys(all)).toEqual(Object.keys(VEHICLES))
  for (const [kind, levels] of Object.entries<string[]>(all)) for (const q of levels) for (const s of ['whole', 'wreck']) expect(statSync(join(art, `${kind}-${s}.${q}.glb`)).size).toBeLessThan({ low: 2e5, mid: 6e5, high: 1.4e6 }[q]!)
})
