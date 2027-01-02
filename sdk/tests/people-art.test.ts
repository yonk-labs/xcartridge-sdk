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
test('an animal comes by name with its own moves, and no era brings one by itself', () => {
  const west = peopleFiles('sdk', 'west'), files = peopleFiles('sdk', 'west', 'german-shepherd'), names = files.map(([f]) => f), size = (l: typeof files) => l.reduce((n, [, data]) => n + data.length, 0)
  expect(west.filter(([f]) => f.startsWith('beasts'))).toEqual([]); expect(size(west)).toBeLessThan(5.9e6); expect(size(files) - size(west)).toBeLessThan(6e5)
  const { models } = json(files, 'beasts/plugin.json'); expect(Object.keys(models)).toEqual(['german-shepherd'])
  expect(names.filter(f => f.startsWith('beasts/')).sort()).toEqual(['beasts/plugin.json', `beasts/${models['german-shepherd'].clips.file}`, ...['low', 'mid'].map(q => `beasts/${models['german-shepherd'].file.replace('{detail}', q)}`)].sort())
  // The next run, for another era, keeps the dog.
  const dir = tmpTestDir('sdk-people-dog-'); writePeople('sdk', 'west', dir, 'german-shepherd'); writePeople('sdk', 'japan', dir, 'tabby-cat')
  expect(Object.keys(JSON.parse(readFileSync(join(dir, 'beasts/plugin.json'), 'utf8')).models).sort()).toEqual(['german-shepherd', 'tabby-cat'])
})
test('a rider brings the weapon in their hand without moves for somebody on foot, and a mech what is on its hardpoints', () => {
  const files = peopleFiles('sdk', 'west', 'painted-mounted-outlaw,mounted-knight'), names = files.map(([f]) => f), west = peopleFiles('sdk', 'west').map(([f]) => f)
  expect(Object.keys(json(files, 'weapons.json')).sort()).toEqual(['knight-lance', 'winchester'])
  expect(names.filter(f => f.startsWith('moves/') && !west.includes(f))).toEqual([]); expect(names.filter(f => f === 'beasts/animals/horse.moves.glb').length).toBe(1)
  const mech = peopleFiles('sdk', 'none', 'hound:ultra,mech-frost'), { models, weapons } = json(mech, 'beasts/plugin.json'), there = mech.map(([f]) => f)
  expect(Object.keys(models)).toEqual(['hound']); expect(Object.keys(weapons).sort()).toEqual(['mech-frost', 'mech-railgun', 'mech-rocket-rack'])
  for (const w of Object.values<any>(weapons)) { expect(Object.keys(w.tris)).toEqual(['low', 'mid', 'mid10', 'high']); for (const q of Object.keys(w.tris)) expect(there).toContain('beasts/' + w.file.replace('{detail}', q)) }
  // The next run keeps the weapons of the mech as well.
  const dir = tmpTestDir('sdk-people-mech-'); writePeople('sdk', 'none', dir, 'hound,mech-frost'); writePeople('sdk', 'west', dir)
  expect(Object.keys(JSON.parse(readFileSync(join(dir, 'beasts/plugin.json'), 'utf8')).weapons).sort()).toEqual(['mech-frost', 'mech-railgun', 'mech-rocket-rack'])
})
test('a monster brings its own first blow, and names the others only once they are there', () => {
  const wolf = (wanted: string) => { const files = peopleFiles('sdk', 'west', wanted), { attack } = json(files, 'library/plugin.json').models['werewolf-alpha'].moves, there = json(files, 'moves/moves.json').moves; for (const m of attack) { expect(there[m]).toBeTruthy(); expect(files.map(([f]) => f)).toContain(there[m].file) } return attack }
  expect(wolf('werewolf-alpha')).toEqual(['monster-swipes']); expect(wolf('werewolf-alpha,monster-bite')).toEqual(['monster-swipes', 'monster-bite'])
  expect(peopleFiles('sdk', 'west').map(([f]) => f).filter(f => /monster/.test(f))).toEqual([])
})
test('the command writes them with their licence, and names what it does not know', () => {
  const dir = tmpTestDir('sdk-people-'), said = writePeople('sdk', 'west', dir)
  expect(said.bytes).toBeGreaterThan(3e6); expect(readFileSync(join(dir, 'SOURCES.txt'), 'utf8')).toMatch(/Two licences/); expect(existsSync(join(dir, 'LICENSE.txt'))).toBe(true)
  expect(() => peopleFiles('sdk', 'atlantis')).toThrow('Choose an era'); expect(() => peopleFiles('sdk', 'west', 'nobody')).toThrow('nobody')
})
test('one more weapon later leaves full-size pictures as they were, and a slip in a name is told', () => {
  const dir = tmpTestDir('sdk-people-later-'), json = (f: string) => JSON.parse(readFileSync(join(dir, f), 'utf8')); writePeople('sdk', 'west', dir, 'high'); writePeople('sdk', 'japan', dir, 'knife')
  expect(json('cloth/sheet.json').full).toBe(true); for (const [id, l] of Object.entries<any>(json('people/people.json'))) expect(existsSync(join(dir, `people/${l.from ?? id}.mid10.glb`)), id).toBe(true)
  for (const slip of ['constructor', ':ultra', 'west-sheriff:toString']) expect(() => writePeople('sdk', 'west', tmpTestDir('sdk-people-slip-'), slip), slip).toThrow()
})
test('a second run adds to the folder, and what it had stays in the lists', () => {
  const dir = tmpTestDir('sdk-people-twice-'), looks = () => Object.keys(JSON.parse(readFileSync(join(dir, 'people/people.json'), 'utf8'))), ready = () => Object.keys(JSON.parse(readFileSync(join(dir, 'library/plugin.json'), 'utf8')).models)
  writePeople('sdk', 'west', dir, 'hazmat-zombie'); const west = looks()
  writePeople('sdk', 'japan', dir, 'high')
  expect(looks()).toEqual(expect.arrayContaining(west)); expect(looks().length).toBeGreaterThan(west.length); expect(ready()).toEqual(['hazmat-zombie'])
  // High is for all of them, also those of the first run.
  expect(existsSync(join(dir, 'people/west-cowboy.mid10.glb'))).toBe(true)
})
test('one person can be finer than the others, and the lists say who', () => {
  const files = peopleFiles('sdk', 'west', 'west-sheriff:ultra,hazmat-zombie:high,magnum-revolver:ultra,violet-blaster'), names = files.map(([f]) => f), looks = json(files, 'people/people.json'), { models, weapons } = json(files, 'library/plugin.json')
  const of = (id: string) => names.filter(f => f.startsWith(`people/${id}.`)).map(f => f.split('.')[1]), all = ['low', 'mid', 'mid10', 'high']
  expect([of('west-sheriff'), of('west-cowboy')]).toEqual([all, all.slice(0, 2)])
  const levels = (e: any) => all.filter(q => q in e.tris)
  expect([looks['west-sheriff'], looks['west-cowboy'], models['hazmat-zombie'], weapons['magnum-revolver'], weapons['violet-blaster']].map(e => levels(e).length)).toEqual([4, 2, 3, 4, 2])
  // The heavy pictures only come for everybody.
  const everybody = peopleFiles('sdk', 'west', 'ultra'), full = (l: typeof files) => [l.some(([f]) => f === 'cloth/cloth.webp'), l.some(([f]) => f === `skin/${looks['west-sheriff'].skin}.webp`), json(l, 'cloth/sheet.json').full]
  expect([full(files), full(everybody)]).toEqual([[false, false, false], [true, true, true]]); expect(everybody.map(([f]) => f)).toContain('people/west-cowboy.high.glb')
  const size = (l: typeof files) => l.reduce((n, [, data]) => n + data.length, 0); expect(size(peopleFiles('sdk', 'west', 'west-sheriff:ultra')) - size(peopleFiles('sdk', 'west'))).toBeLessThan(7e5)
  expect(() => peopleFiles('sdk', 'west', 'west-sheriff:best')).toThrow('after it :high or :ultra')
  // Whoever was fine stays fine after the next run.
  const dir = tmpTestDir('sdk-people-fine-'), look = (id: string) => JSON.parse(readFileSync(join(dir, 'people/people.json'), 'utf8'))[id]; writePeople('sdk', 'west', dir, 'west-sheriff:ultra'); writePeople('sdk', 'japan', dir)
  expect([levels(look('west-sheriff')).length, levels(look('west-cowboy')).length, levels(look('japan-ninja')).length]).toEqual([4, 2, 2])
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
