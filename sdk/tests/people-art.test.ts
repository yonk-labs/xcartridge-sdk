// What `people-art` copies: all a game asks for, and nothing from another era.
import { existsSync, readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { expect, test } from 'vitest'
import { writeIcons } from '../cli/icons.js'
import { writeArt } from '../cli/maps.js'
import { peopleFiles, writePeople } from '../cli/people.js'
import { tmpTestDir } from './tmp-test-dir.js'

const json = (files: ReturnType<typeof peopleFiles>, name: string) => JSON.parse(String(files.find(([f]) => f === name)![1]))

test('an era brings its own people at two levels, and every file its lists name', () => {
  const files = peopleFiles('sdk', 'comicjapan'), names = files.map(([f]) => f), looks = json(files, 'people/people.json')
  expect(new Set(names).size).toBe(names.length)
  expect(Object.values<any>(looks).every(l => l.era === 'japan')).toBe(true)
  for (const [id, l] of Object.entries<any>(looks)) for (const q of ['low', 'mid']) expect(names).toContain(`people/${l.from ?? id}.${q}.glb`)
  for (const l of Object.values<any>(looks)) expect(names).toContain(`skin/${l.skin}.half.webp`)
  for (const m of Object.values<any>(json(files, 'moves/moves.json').moves)) expect(names).toContain(m.file)
  expect(names.filter(f => /mid10|\.webp$/.test(f) && !f.includes('.half.'))).toEqual([])
  expect(files.reduce((n, [, data]) => n + data.length, 0)).toBeLessThan(6e6)
  expect(json(files, 'library/plugin.json').models).toEqual({})
})
test('Main Street brings its people in a list, because they are drawn and have no files', () => {
  const files = peopleFiles('sdk', 'mainstreet'), names = files.map(([f]) => f)
  expect(Object.keys(json(files, 'people/people.json')).length).toBe(60)
  expect(names.filter(f => /^people\/.*glb$/.test(f))).toEqual([]); expect(names).toContain(json(files, 'moves/moves.json').moves.walk.file)
})
test('more comes by name: another outfit, somebody ready-made with their moves, a weapon with its moves, and High', () => {
  const files = peopleFiles('sdk', 'west', 'japan-ninja,hazmat-zombie,revolver,high'), names = files.map(([f]) => f)
  expect(names).toContain('people/west-cowboy.mid10.glb'); expect(names).toContain('cloth/cloth.webp')
  expect(Object.keys(json(files, 'people/people.json'))).toContain('japan-ninja')
  const { models } = json(files, 'library/plugin.json'); expect(Object.keys(models)).toEqual(['hazmat-zombie'])
  if (models['hazmat-zombie'].clips) expect(names).toContain('library/' + models['hazmat-zombie'].clips.file)
  expect(Object.keys(json(files, 'moves/moves.json').moves)).toEqual(expect.arrayContaining(['pistol-aim', 'pistol-fire', 'walk', 'punch']))
})
test('a weapon brings its attack and the one of its hold, and hats and extras come by name, alone', () => {
  const files = peopleFiles('sdk', 'west', 'knife,hat-pirate,addon-tesla'), names = files.map(([f]) => f), { gear } = json(files, 'library/plugin.json')
  expect(Object.keys(json(files, 'moves/moves.json').moves)).toEqual(expect.arrayContaining(['dagger-stab', 'sword-swing']))
  expect(Object.keys(gear)).toEqual(['hat-pirate', 'addon-tesla'])
  for (const g of Object.values<any>(gear)) for (const q of ['low', 'mid']) expect(names).toContain('library/' + g.file.replace('{detail}', q))
  expect(names.filter(f => f.includes('/gear/')).length).toBe(4)
})
test('a weapon names only the attacks that came along, and the others once they are asked for', () => {
  const attacks = (wanted: string) => json(peopleFiles('sdk', 'medieval', wanted), 'library/plugin.json').weapons['arming-sword'].attacks
  expect(attacks('arming-sword')).toEqual(['sword-swing']); expect(attacks('arming-sword,slash-combo')).toEqual(['sword-swing', 'slash-combo'])
})
test('the command writes them with their licence, and names what it does not know', () => {
  const dir = tmpTestDir('sdk-people-'), said = writePeople('sdk', 'west', dir)
  expect(said.bytes).toBeGreaterThan(3e6); expect(readFileSync(join(dir, 'SOURCES.txt'), 'utf8')).toMatch(/Two licences/); expect(existsSync(join(dir, 'LICENSE.txt'))).toBe(true)
  expect(() => peopleFiles('sdk', 'atlantis')).toThrow('Choose an era'); expect(() => peopleFiles('sdk', 'west', 'nobody')).toThrow('nobody')
})
test('a second run adds to the folder, and what it had stays in the lists', () => {
  const dir = tmpTestDir('sdk-people-twice-'), looks = () => Object.keys(JSON.parse(readFileSync(join(dir, 'people/people.json'), 'utf8'))), ready = () => Object.keys(JSON.parse(readFileSync(join(dir, 'library/plugin.json'), 'utf8')).models)
  writePeople('sdk', 'west', dir, 'hazmat-zombie'); const west = looks()
  writePeople('sdk', 'japan', dir, 'high')
  expect(looks()).toEqual(expect.arrayContaining(west)); expect(looks().length).toBeGreaterThan(west.length); expect(ready()).toEqual(['hazmat-zombie'])
  // High is for all of them, also those of the first run.
  expect(existsSync(join(dir, 'people/west-cowboy.mid10.glb'))).toBe(true)
})
test('no art command replaces a file that is not its own', () => {
  for (const [name, file, run] of [['town', 'LICENSE.txt', (d: string) => writeArt('sdk', 'west', d)], ['people', 'LICENSE.txt', (d: string) => writePeople('sdk', 'west', d)], ['icons', 'sword.webp', (d: string) => writeIcons('sdk', d, 'boots,sword')]] as const) {
    const dir = tmpTestDir(`sdk-mine-${name}-`); writeFileSync(join(dir, file), 'Mine. All rights reserved.')
    expect(() => run(dir), name).toThrow(`${file} is there already and is not from this command. Nothing was written`)
    expect(readFileSync(join(dir, file), 'utf8')).toBe('Mine. All rights reserved.'); expect(existsSync(join(dir, name === 'icons' ? 'boots.webp' : 'SOURCES.txt')), name).toBe(false)
  }
  // The same command again is fine, and so is one more icon. Towns and people keep apart, because each has a licence of its own.
  const dir = tmpTestDir('sdk-again-'); writeArt('sdk', 'west', dir); writeArt('sdk', 'japan', dir); expect(() => writePeople('sdk', 'west', dir)).toThrow('Choose another folder')
  const icons = tmpTestDir('sdk-icons-'); writeIcons('sdk', icons, 'sword'); expect(writeIcons('sdk', icons, 'sword,boots').icons).toEqual(['sword', 'boots'])
})
