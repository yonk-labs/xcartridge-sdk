// What `vehicle-art` copies: the vehicles a game asks for, and nothing else.
import { existsSync, mkdirSync, readFileSync, readdirSync, statSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { expect, test } from 'vitest'
import { AIRCRAFT } from '../../packages/vehicles/src/aircraft.js'
import { VEHICLES } from '../../packages/vehicles/src/vehicles.js'
import { writeSounds } from '../cli/people.js'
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
test('an aircraft comes like any vehicle', () => {
  const dir = tmpTestDir('sdk-vehicles-air-'); expect(writeVehicles('sdk', dir, 'apache').vehicles).toEqual(['apache']); expect(models(dir)).toEqual(['apache-whole.low.glb', 'apache-whole.mid.glb', 'apache-wreck.low.glb', 'apache-wreck.mid.glb'])
})
test('it says which names there are, and never writes over a file of the game', () => {
  const dir = tmpTestDir('sdk-vehicles-own-')
  for (const odd of ['tiger', 't72:high', 't72:ultra:x', 'constructor']) expect(() => writeVehicles('sdk', dir, odd)).toThrow('Choose from sherman, panther, t72, m1a1, bradley, bmp2, humvee')
  for (const none of ['', 'ultra']) expect(() => writeVehicles('sdk', dir, none)).toThrow('Name the vehicles you want')
  mkdirSync(dir, { recursive: true }); writeFileSync(join(dir, 'vehicles.json'), '{"mine":1}'); expect(() => writeVehicles('sdk', dir, 't72')).toThrow('not from this command'); expect(readdirSync(dir)).toEqual(['vehicles.json'])
})
test('every vehicle and aircraft of the rules has its files, and they stay light', () => {
  const art = 'packages/vehicles/art', all = list(art); expect(Object.keys(all)).toEqual([...Object.keys(VEHICLES), ...Object.keys(AIRCRAFT)])
  for (const [kind, levels] of Object.entries<string[]>(all)) for (const q of levels) for (const s of ['whole', 'wreck']) expect(statSync(join(art, `${kind}-${s}.${q}.glb`)).size).toBeLessThan({ low: 2e5, mid: 6.3e5, high: 1.5e6 }[q]!) // the wrecked Grad is the biggest
})
test('the sounds come with their list, and every vehicle, gun and aircraft has them', () => {
  const dir = tmpTestDir('sdk-sounds-'), { sounds, files } = writeSounds('sdk', dir), book = JSON.parse(readFileSync(join(dir, 'sounds.json'), 'utf8'))
  expect([sounds, files > 280, existsSync(join(dir, 'SOURCES.txt'))]).toEqual([133, true, true])
  expect([...Object.keys(VEHICLES), ...Object.keys(AIRCRAFT)].filter(k => !book.vehicles[k])).toEqual([])
  const names = Object.values<object>(book.vehicles).flatMap(v => Object.values(v)); expect(names.filter(n => typeof n === 'string' && !book.sounds[n])).toEqual([])
})
