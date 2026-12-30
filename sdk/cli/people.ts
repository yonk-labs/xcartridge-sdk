import { readFileSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { AIMS, eraOf, movesFor } from '../../packages/people/src/people.js'
import { isOurs, writeInto } from './write.js'

const source = (sdk: string) => join(sdk, '../packages/people/art')
type Entry = Record<string, any>
const only = (all: Record<string, Entry>, names: Iterable<string>) => Object.fromEntries([...names].map(n => [n, all[n]]))

/** What the people of one era need: every outfit of that era, and whatever `wanted` names on top: an outfit of another era,
 *  a ready-made person, a weapon, a hat or extra, a move, or `high` for what `quality: 'high'` asks for. Lists only name what is there.
 *  `before` is what a folder has already. Names the library no longer knows are left out of it. */
export function peopleFiles(sdk: string, era: string, wanted = '', before: string[] = []): (readonly [string, Buffer | string])[] {
  const from = source(sdk), json = (f: string) => JSON.parse(readFileSync(join(from, f), 'utf8'))
  const looks = json('people/people.json'), plugin = json('library/plugin.json'), made = json('weapons.json'), { moves, holds } = json('moves/moves.json')
  const eras = [...new Set(Object.values<Entry>(looks).map(l => l.era))], own = eraOf(era), asked = wanted.split(',').filter(Boolean), high = asked.includes('high')
  if (!eras.includes(own)) throw Error('Choose an era from ' + eras.join(', '))
  const has = Object.hasOwn, known = (n: string) => [looks, plugin.models, plugin.weapons, plugin.gear, made, moves].some(list => has(list, n)), names = [...new Set([...asked.filter(n => n !== 'high'), ...before.filter(known)])], lost = names.find(n => !known(n))
  if (lost) throw Error(`No outfit, ready-made person, weapon, hat, extra or move is called ${lost}. The people page shows them all: xcartridge people <folder>`)
  const pick = (list: object) => names.filter(n => has(list, n)), dressed = Object.keys(looks).filter(id => looks[id].era === own || names.includes(id))
  const models = only(plugin.models, pick(plugin.models)), arms = only(plugin.weapons, pick(plugin.weapons)), weapons = only(made, pick(made)), gear = only(plugin.gear, pick(plugin.gear))
  // The moves each hold needs, by the names the library gives them.
  // A weapon brings its own attack, and the usual one for how it is held, which a weapon of the game's own makes.
  const kinds: Entry[] = [{ hold: 'none' }, ...Object.values<Entry>({ ...arms, ...weapons })], used = new Set(kinds.flatMap(({ hold, attacks = holds[hold].attacks }) => movesFor(hold).map(m => m === 'aim' ? AIMS[hold] : m === 'attack' ? attacks[0] : holds[hold][m] ?? holds.none[m] ?? m).concat(holds[hold].attacks[0])).concat(pick(moves)))
  const fit = (list: Record<string, Entry>) => Object.fromEntries(Object.entries(list).map(([n, w]) => [n, w.attacks ? { ...w, attacks: w.attacks.filter((m: string) => used.has(m)) } : w]))
  const bodies = dressed.filter(id => looks[id].art !== 'mainstreet') // a cartoon is drawn in the game and has no files
  const levels = (f: string) => ['low', 'mid', ...high ? ['mid10'] : []].map(q => f.replace('{detail}', q)), pictures = (f: string) => [f + '.half.webp', ...high ? [f + '.webp'] : []]
  const files = new Set([
    ...bodies.flatMap(id => [...levels(`people/${looks[id].from ?? id}.{detail}.glb`), ...pictures('skin/' + looks[id].skin)]),
    ...['cloth/cloth', 'cloth/cloth_n', 'skin/parts', 'skin/stubble'].flatMap(pictures),
    ...Object.values<Entry>(models).flatMap(m => [...levels('library/' + m.file), ...m.clips ? ['library/' + m.clips.file] : []]), ...Object.values<Entry>({ ...arms, ...gear }).flatMap(w => levels('library/' + w.file)),
    ...[...used].map(m => moves[m].file), 'skin/parts.json', 'cloth/sheet.json', 'moves/rest.json', 'flat.js', 'SOURCES.txt', 'LICENSE.txt',
  ])
  return [
    ['people/people.json', JSON.stringify(only(looks, dressed))], ['weapons.json', JSON.stringify(fit(weapons))], ['moves/moves.json', JSON.stringify({ moves: only(moves, used), holds })],
    ['library/plugin.json', JSON.stringify({ ...plugin, models, weapons: fit(arms), gear })], ...[...files].map(f => [f, readFileSync(join(from, f))] as const),
  ]
}

/** Copies them into a game. A second run adds to what the first one brought. */
export function writePeople(sdk: string, era: string, folder: string, wanted = '') {
  const read = (file: string) => JSON.parse(readFileSync(join(resolve(folder), file), 'utf8'))
  const before = isOurs(resolve(folder), readFileSync(join(source(sdk), 'SOURCES.txt'))) ? [read('people/people.json'), read('weapons.json'), read('moves/moves.json').moves, read('library/plugin.json').models, read('library/plugin.json').weapons, read('library/plugin.json').gear].flatMap(list => Object.keys(list ?? {})) : []
  return { era, ...writeInto(folder, peopleFiles(sdk, era, wanted, before)) }
}
